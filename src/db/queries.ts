import { and, desc, eq, inArray, sql } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  customers,
  orderItems,
  orders,
  productOptions,
  products,
  profiles,
  SelectedOptionSnapshot,
  storeSettings,
} from './schema.ts';
import {
  aggregateRevenueByPeriod,
  calculateItemLineTotal,
  calculateOrderTotals,
  generateOrderCode,
  isValidOrderStatusTransition,
  isValidVietnamesePhone,
  normalizeVietnamesePhone,
  OrderStatus,
  PaymentMethod,
  slugifyVietnamese,
} from '../lib/commerce.ts';
import { bankTransferReady, cartChanged, OrderInputError, toTrackedOrder } from '../lib/orders.ts';
import { ensureSeeded } from './seed.ts';

function wrapDbError(context: string, error: unknown): never {
  console.error(`[DB Error - ${context}]:`, error);
  throw new Error(`Lỗi hệ thống khi xử lý dữ liệu (${context}). Vui lòng thử lại.`, {
    cause: error,
  });
}

const CATALOG_CACHE_TTL_MS = 30_000;
let catalogCache: {
  data: {
    settings: typeof storeSettings.$inferSelect | null;
    categories: Array<typeof categories.$inferSelect>;
    products: Array<
      typeof products.$inferSelect & {
        options: Array<typeof productOptions.$inferSelect>;
      }
    >;
  };
  expiresAt: number;
} | null = null;

export function invalidateCatalogCache(): void {
  catalogCache = null;
}

export async function getStoreSettings() {
  try {
    await ensureSeeded();
    const rows = await db.select().from(storeSettings).limit(1);
    return rows[0] ?? null;
  } catch (error) {
    wrapDbError('getStoreSettings', error);
  }
}

export async function updateStoreSettings(input: {
  brandName: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  address: string;
  hotline: string;
  zaloUrl: string;
  facebookUrl: string;
  googleMapsUrl: string;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  defaultShippingFee: number;
  freeShippingThreshold: number;
}) {
  try {
    await ensureSeeded();
    const existing = await db.select().from(storeSettings).limit(1);
    if (!existing[0]) {
      const [created] = await db.insert(storeSettings).values(input).returning();
      invalidateCatalogCache();
      return created;
    }
    const [updated] = await db
      .update(storeSettings)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(storeSettings.id, existing[0].id))
      .returning();
    invalidateCatalogCache();
    return updated;
  } catch (error) {
    wrapDbError('updateStoreSettings', error);
  }
}

export async function getPublicCatalog() {
  try {
    if (catalogCache && Date.now() < catalogCache.expiresAt) {
      return catalogCache.data;
    }

    await ensureSeeded();
    const [cats, prods, opts, settingsRows] = await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.isActive, true))
        .orderBy(categories.sortOrder, categories.id),
      db
        .select()
        .from(products)
        .where(eq(products.isAvailable, true))
        .orderBy(products.sortOrder, products.id),
      db
        .select()
        .from(productOptions)
        .where(eq(productOptions.isAvailable, true))
        .orderBy(productOptions.id),
      db.select().from(storeSettings).limit(1),
    ]);

    const optionsByProduct = new Map<number, typeof opts>();
    for (const opt of opts) {
      const list = optionsByProduct.get(opt.productId) ?? [];
      list.push(opt);
      optionsByProduct.set(opt.productId, list);
    }

    // A category that is switched off takes its dishes off the menu too.
    const activeIds = new Set(cats.map((c) => c.id));
    const enrichedProducts = prods.filter((p) => activeIds.has(p.categoryId)).map((p) => ({
      ...p,
      options: optionsByProduct.get(p.id) ?? [],
    }));

    const result = {
      settings: settingsRows[0] ?? null,
      categories: cats,
      products: enrichedProducts,
    };
    catalogCache = {
      data: result,
      expiresAt: Date.now() + CATALOG_CACHE_TTL_MS,
    };
    return result;
  } catch (error) {
    wrapDbError('getPublicCatalog', error);
  }
}

export async function getProductBySlug(slug: string) {
  try {
    await ensureSeeded();
    const [product] = await db
      .select()
      .from(products)
      .where(eq(products.slug, slug))
      .limit(1);
    if (!product) return null;

    const [cat, opts] = await Promise.all([
      db
        .select()
        .from(categories)
        .where(eq(categories.id, product.categoryId))
        .limit(1),
      db
        .select()
        .from(productOptions)
        .where(and(eq(productOptions.productId, product.id), eq(productOptions.isAvailable, true)))
        .orderBy(productOptions.id),
    ]);
    if (!cat[0]?.isActive) return null;

    return {
      ...product,
      category: cat[0] ?? null,
      options: opts,
    };
  } catch (error) {
    wrapDbError('getProductBySlug', error);
  }
}

export interface CreateOrderInput {
  customerName: string;
  customerPhone: string;
  deliveryAddress: string;
  orderNote?: string;
  paymentMethod: PaymentMethod;
  /** The total the customer saw: a different one is sent back for them to confirm. */
  expectedTotal?: number;
  items: Array<{
    productId: number;
    quantity: number;
    optionIds: number[];
    itemNote?: string;
  }>;
}

export async function createOrderServerAuthoritative(input: CreateOrderInput) {
  const normalizedPhone = normalizeVietnamesePhone(input.customerPhone);
  if (!isValidVietnamesePhone(normalizedPhone)) {
    throw new OrderInputError('Số điện thoại không hợp lệ. Vui lòng nhập số di động Việt Nam 10 chữ số.');
  }
  if (!input.items || input.items.length === 0) {
    throw new OrderInputError('Giỏ hàng đang trống. Vui lòng chọn ít nhất 1 món.');
  }

  try {
    await ensureSeeded();

    return await db.transaction(async (tx) => {
      const settingsRows = await tx.select().from(storeSettings).limit(1);
      const settings = settingsRows[0];
      const defaultShippingFee = settings?.defaultShippingFee ?? 15000;
      const freeShippingThreshold = settings?.freeShippingThreshold ?? 200000;

      if (input.paymentMethod === 'bank_transfer' && !bankTransferReady(settings)) {
        throw new OrderInputError(
          'Quán chưa có đủ thông tin chuyển khoản. Vui lòng chọn thanh toán tiền mặt khi nhận hàng.',
        );
      }

      const productIds = [...new Set(input.items.map((i) => i.productId))];
      const dbProducts = await tx
        .select()
        .from(products)
        .where(inArray(products.id, productIds));
      const productMap = new Map(dbProducts.map((p) => [p.id, p]));
      const activeCategories = await tx
        .select({ id: categories.id })
        .from(categories)
        .where(eq(categories.isActive, true));
      const activeCategoryIds = new Set(activeCategories.map((c) => c.id));

      const allOptionIds = [
        ...new Set(input.items.flatMap((i) => i.optionIds || [])),
      ];
      const dbOptions =
        allOptionIds.length > 0
          ? await tx
              .select()
              .from(productOptions)
              .where(inArray(productOptions.id, allOptionIds))
          : [];
      const optionMap = new Map(dbOptions.map((o) => [o.id, o]));

      const preparedItems: Array<{
        productId: number;
        productNameSnapshot: string;
        unitPriceSnapshot: number;
        quantity: number;
        selectedOptionsJson: SelectedOptionSnapshot[];
        itemNote: string;
        lineTotal: number;
      }> = [];

      for (const reqItem of input.items) {
        const dbProd = productMap.get(reqItem.productId);
        if (!dbProd || !dbProd.isAvailable || !activeCategoryIds.has(dbProd.categoryId)) {
          throw cartChanged(
            dbProd ? `Món "${dbProd.name}" vừa tạm ngưng bán.` : 'Một món trong giỏ không còn bán.',
          );
        }

        const uniqueOptionIds = [...new Set(reqItem.optionIds || [])];
        const selectedSnapshots: SelectedOptionSnapshot[] = [];
        for (const optId of uniqueOptionIds) {
          const dbOpt = optionMap.get(optId);
          if (!dbOpt || dbOpt.productId !== dbProd.id || !dbOpt.isAvailable) {
            throw cartChanged(`Một phần thêm của món "${dbProd.name}" không còn bán.`);
          }
          selectedSnapshots.push({
            optionId: dbOpt.id,
            groupName: dbOpt.groupName,
            name: dbOpt.name,
            extraPrice: dbOpt.extraPrice,
          });
        }

        const lineTotal = calculateItemLineTotal(
          dbProd.price,
          selectedSnapshots.map((s) => s.extraPrice),
          reqItem.quantity,
        );

        preparedItems.push({
          productId: dbProd.id,
          productNameSnapshot: dbProd.name,
          unitPriceSnapshot: dbProd.price,
          quantity: reqItem.quantity,
          selectedOptionsJson: selectedSnapshots,
          itemNote: (reqItem.itemNote || '').trim().slice(0, 200),
          lineTotal,
        });
      }

      const totals = calculateOrderTotals(
        preparedItems.map((i) => i.lineTotal),
        defaultShippingFee,
        freeShippingThreshold,
      );
      if (input.expectedTotal !== undefined && input.expectedTotal !== totals.totalAmount) {
        throw cartChanged('Giá món hoặc phí giao hàng vừa thay đổi.');
      }

      const [customer] = await tx
        .insert(customers)
        .values({
          fullName: input.customerName.trim(),
          phone: normalizedPhone,
          defaultAddress: input.deliveryAddress.trim(),
        })
        .onConflictDoUpdate({
          target: customers.phone,
          set: {
            fullName: input.customerName.trim(),
            defaultAddress: input.deliveryAddress.trim(),
            updatedAt: new Date(),
          },
        })
        .returning();

      const orderCode = generateOrderCode(new Date());

      const [createdOrder] = await tx
        .insert(orders)
        .values({
          orderCode,
          customerId: customer.id,
          customerName: input.customerName.trim(),
          customerPhone: normalizedPhone,
          deliveryAddress: input.deliveryAddress.trim(),
          orderNote: (input.orderNote || '').trim().slice(0, 500),
          paymentMethod: input.paymentMethod,
          status: 'pending',
          subtotal: totals.subtotal,
          shippingFee: totals.shippingFee,
          totalAmount: totals.totalAmount,
          branchId: 'main',
        })
        .returning();

      const insertedItems = await tx
        .insert(orderItems)
        .values(
          preparedItems.map((item) => ({
            orderId: createdOrder.id,
            ...item,
          })),
        )
        .returning();

      return {
        ...createdOrder,
        items: insertedItems,
      };
    });
  } catch (error) {
    if (error instanceof OrderInputError) {
      // The customer's next look at the menu has to show what this check just saw.
      if (error.code) invalidateCatalogCache();
      throw error;
    }
    wrapDbError('createOrderServerAuthoritative', error);
  }
}

export async function trackOrderPublic(orderCode: string, phoneLast4: string) {
  try {
    await ensureSeeded();
    const cleanCode = orderCode.trim().toUpperCase();
    const cleanLast4 = phoneLast4.replace(/\D/g, '').slice(-4);

    const [order] = await db
      .select()
      .from(orders)
      .where(eq(orders.orderCode, cleanCode))
      .limit(1);

    // One answer for both cases, so the lookup never confirms that a code exists.
    if (!order || cleanLast4.length !== 4 || !order.customerPhone.endsWith(cleanLast4)) {
      return {
        found: false as const,
        error: 'Không tìm thấy đơn hàng. Vui lòng kiểm tra lại mã đơn và 4 số cuối điện thoại.',
      };
    }

    const items = await db
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, order.id))
      .orderBy(orderItems.id);

    return {
      found: true as const,
      order: toTrackedOrder({ ...order, items }),
    };
  } catch (error) {
    wrapDbError('trackOrderPublic', error);
  }
}

export async function getOrCreateProfile(
  uid: string,
  email: string,
  displayName: string,
) {
  try {
    const existing = await db
      .select()
      .from(profiles)
      .where(eq(profiles.uid, uid))
      .limit(1);

    if (existing[0]) {
      return existing[0];
    }

    const normalizedEmail = email.trim().toLowerCase();
    const [created] = await db
      .insert(profiles)
      .values({
        uid,
        email: normalizedEmail,
        displayName,
        role: 'customer', // who is an admin is decided on every request: src/lib/roles.ts
      })
      .onConflictDoUpdate({
        target: profiles.uid,
        set: {
          email: normalizedEmail,
          displayName,
        },
      })
      .returning();

    return created;
  } catch (error) {
    wrapDbError('getOrCreateProfile', error);
  }
}

export async function getAdminDashboardData() {
  try {
    await ensureSeeded();
    const [allOrders, allItems] = await Promise.all([
      db.select().from(orders).orderBy(desc(orders.createdAt)),
      db.select().from(orderItems),
    ]);

    const stats = aggregateRevenueByPeriod(allOrders, new Date());

    const salesByProduct = new Map<
      string,
      { name: string; quantity: number; revenue: number }
    >();
    const cancelledOrderIds = new Set(
      allOrders.filter((o) => o.status === 'cancelled').map((o) => o.id),
    );

    for (const item of allItems) {
      if (cancelledOrderIds.has(item.orderId)) continue;
      const cur = salesByProduct.get(item.productNameSnapshot) ?? {
        name: item.productNameSnapshot,
        quantity: 0,
        revenue: 0,
      };
      cur.quantity += item.quantity;
      cur.revenue += item.lineTotal;
      salesByProduct.set(item.productNameSnapshot, cur);
    }

    const topProducts = [...salesByProduct.values()]
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 5);

    const recentOrders = allOrders.slice(0, 8);

    return {
      stats,
      topProducts,
      recentOrders,
    };
  } catch (error) {
    wrapDbError('getAdminDashboardData', error);
  }
}

export async function listAdminOrders(statusFilter?: string) {
  try {
    await ensureSeeded();
    const orderList =
      statusFilter && statusFilter !== 'all'
        ? await db
            .select()
            .from(orders)
            .where(eq(orders.status, statusFilter))
            .orderBy(desc(orders.createdAt))
        : await db.select().from(orders).orderBy(desc(orders.createdAt));

    if (orderList.length === 0) return [];

    const ids = orderList.map((o) => o.id);
    const itemsList = await db
      .select()
      .from(orderItems)
      .where(inArray(orderItems.orderId, ids))
      .orderBy(orderItems.id);

    const itemsByOrder = new Map<number, typeof itemsList>();
    for (const item of itemsList) {
      const list = itemsByOrder.get(item.orderId) ?? [];
      list.push(item);
      itemsByOrder.set(item.orderId, list);
    }

    return orderList.map((o) => ({
      ...o,
      items: itemsByOrder.get(o.id) ?? [],
    }));
  } catch (error) {
    wrapDbError('listAdminOrders', error);
  }
}

export async function adminUpdateOrderStatus(orderId: number, newStatus: OrderStatus) {
  try {
    const [existing] = await db
      .select()
      .from(orders)
      .where(eq(orders.id, orderId))
      .limit(1);

    if (!existing) {
      throw new Error('Không tìm thấy đơn hàng.');
    }

    if (!isValidOrderStatusTransition(existing.status as OrderStatus, newStatus)) {
      throw new Error(
        `Không thể chuyển trạng thái từ "${existing.status}" sang "${newStatus}".`,
      );
    }

    const [updated] = await db
      .update(orders)
      .set({ status: newStatus, updatedAt: new Date() })
      .where(eq(orders.id, orderId))
      .returning();

    return updated;
  } catch (error) {
    if (error instanceof Error && (error.message.includes('Không') || error.message.includes('trạng thái'))) {
      throw error;
    }
    wrapDbError('adminUpdateOrderStatus', error);
  }
}

export async function listAdminCategories() {
  try {
    await ensureSeeded();
    return await db
      .select()
      .from(categories)
      .orderBy(categories.sortOrder, categories.id);
  } catch (error) {
    wrapDbError('listAdminCategories', error);
  }
}

export async function createAdminCategory(input: {
  name: string;
  description?: string;
  sortOrder?: number;
  isActive?: boolean;
}) {
  try {
    const baseSlug = slugifyVietnamese(input.name) || `danh-muc-${Date.now()}`;
    const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    const [created] = await db
      .insert(categories)
      .values({
        name: input.name.trim(),
        slug: baseSlug,
        description: (input.description || '').trim(),
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      })
      .onConflictDoNothing({ target: categories.slug })
      .returning();

    if (created) {
      invalidateCatalogCache();
      return created;
    }

    const [fallback] = await db
      .insert(categories)
      .values({
        name: input.name.trim(),
        slug,
        description: (input.description || '').trim(),
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      })
      .returning();
    invalidateCatalogCache();
    return fallback;
  } catch (error) {
    wrapDbError('createAdminCategory', error);
  }
}

export async function updateAdminCategory(
  id: number,
  input: { name: string; description?: string; sortOrder?: number; isActive?: boolean },
) {
  try {
    const [updated] = await db
      .update(categories)
      .set({
        name: input.name.trim(),
        description: (input.description || '').trim(),
        sortOrder: input.sortOrder ?? 0,
        isActive: input.isActive ?? true,
      })
      .where(eq(categories.id, id))
      .returning();
    invalidateCatalogCache();
    return updated ?? null;
  } catch (error) {
    wrapDbError('updateAdminCategory', error);
  }
}

export async function deleteAdminCategory(id: number) {
  try {
    const linked = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.categoryId, id))
      .limit(1);
    if (linked.length > 0) {
      throw new Error('Không thể xóa danh mục đang có sản phẩm. Hãy chuyển món sang danh mục khác trước.');
    }
    await db.delete(categories).where(eq(categories.id, id));
    invalidateCatalogCache();
  } catch (error) {
    if (error instanceof Error && error.message.includes('Không thể xóa')) {
      throw error;
    }
    wrapDbError('deleteAdminCategory', error);
  }
}

export async function listAdminProducts() {
  try {
    await ensureSeeded();
    const [prods, opts] = await Promise.all([
      db.select().from(products).orderBy(products.sortOrder, products.id),
      db.select().from(productOptions).orderBy(productOptions.id),
    ]);
    const optMap = new Map<number, typeof opts>();
    for (const o of opts) {
      const list = optMap.get(o.productId) ?? [];
      list.push(o);
      optMap.set(o.productId, list);
    }
    return prods.map((p) => ({
      ...p,
      options: optMap.get(p.id) ?? [],
    }));
  } catch (error) {
    wrapDbError('listAdminProducts', error);
  }
}

export async function createAdminProduct(input: {
  categoryId: number;
  name: string;
  description: string;
  ingredients: string;
  price: number;
  imageUrl: string;
  isFeatured: boolean;
  isBestSeller: boolean;
  isAvailable: boolean;
  sortOrder?: number;
  options?: Array<{ groupName: string; name: string; extraPrice: number }>;
}) {
  try {
    const baseSlug = slugifyVietnamese(input.name) || `mon-an-${Date.now()}`;
    const existingSlug = await db
      .select({ id: products.id })
      .from(products)
      .where(eq(products.slug, baseSlug))
      .limit(1);
    const finalSlug =
      existingSlug.length > 0
        ? `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`
        : baseSlug;

    return await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(products)
        .values({
          categoryId: input.categoryId,
          name: input.name.trim(),
          slug: finalSlug,
          description: input.description.trim(),
          ingredients: input.ingredients.trim(),
          price: Math.max(0, Math.round(input.price)),
          imageUrl: input.imageUrl.trim(),
          isFeatured: input.isFeatured,
          isBestSeller: input.isBestSeller,
          isAvailable: input.isAvailable,
          isSample: false,
          sortOrder: input.sortOrder ?? 0,
        })
        .returning();

      let insertedOpts: Array<typeof productOptions.$inferSelect> = [];
      if (input.options && input.options.length > 0) {
        insertedOpts = await tx
          .insert(productOptions)
          .values(
            input.options.map((o) => ({
              productId: created.id,
              groupName: o.groupName.trim() || 'Topping thêm',
              name: o.name.trim(),
              extraPrice: Math.max(0, Math.round(o.extraPrice)),
              isRequired: false,
              isAvailable: true,
            })),
          )
          .returning();
      }

      invalidateCatalogCache();
      return { ...created, options: insertedOpts };
    });
  } catch (error) {
    wrapDbError('createAdminProduct', error);
  }
}

export async function updateAdminProduct(
  id: number,
  input: {
    categoryId: number;
    name: string;
    description: string;
    ingredients: string;
    price: number;
    imageUrl: string;
    isFeatured: boolean;
    isBestSeller: boolean;
    isAvailable: boolean;
    sortOrder?: number;
    options?: Array<{ groupName: string; name: string; extraPrice: number }>;
  },
) {
  try {
    return await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(products)
        .set({
          categoryId: input.categoryId,
          name: input.name.trim(),
          description: input.description.trim(),
          ingredients: input.ingredients.trim(),
          price: Math.max(0, Math.round(input.price)),
          imageUrl: input.imageUrl.trim(),
          isFeatured: input.isFeatured,
          isBestSeller: input.isBestSeller,
          isAvailable: input.isAvailable,
          isSample: false,
          sortOrder: input.sortOrder ?? 0,
          updatedAt: new Date(),
        })
        .where(eq(products.id, id))
        .returning();

      if (!updated) return null;

      if (input.options) {
        await tx.delete(productOptions).where(eq(productOptions.productId, id));
        if (input.options.length > 0) {
          await tx.insert(productOptions).values(
            input.options.map((o) => ({
              productId: id,
              groupName: o.groupName.trim() || 'Topping thêm',
              name: o.name.trim(),
              extraPrice: Math.max(0, Math.round(o.extraPrice)),
              isRequired: false,
              isAvailable: true,
            })),
          );
        }
      }

      const opts = await tx
        .select()
        .from(productOptions)
        .where(eq(productOptions.productId, id));

      invalidateCatalogCache();
      return { ...updated, options: opts };
    });
  } catch (error) {
    wrapDbError('updateAdminProduct', error);
  }
}

export async function deleteAdminProduct(id: number) {
  try {
    const used = await db
      .select({ id: orderItems.id })
      .from(orderItems)
      .where(eq(orderItems.productId, id))
      .limit(1);

    if (used.length > 0) {
      await db
        .update(products)
        .set({ isAvailable: false, updatedAt: new Date() })
        .where(eq(products.id, id));
      invalidateCatalogCache();
      return { softDeleted: true };
    }

    await db.delete(products).where(eq(products.id, id));
    invalidateCatalogCache();
    return { softDeleted: false };
  } catch (error) {
    wrapDbError('deleteAdminProduct', error);
  }
}

export async function listAdminCustomers() {
  try {
    await ensureSeeded();
    const rows = await db
      .select({
        id: customers.id,
        fullName: customers.fullName,
        phone: customers.phone,
        defaultAddress: customers.defaultAddress,
        createdAt: customers.createdAt,
        orderCount: sql<number>`count(${orders.id})::int`,
        totalSpent: sql<number>`coalesce(sum(case when ${orders.status} <> 'cancelled' then ${orders.totalAmount} else 0 end), 0)::int`,
        lastOrderAt: sql<Date | null>`max(${orders.createdAt})`,
      })
      .from(customers)
      .leftJoin(orders, eq(customers.id, orders.customerId))
      .groupBy(customers.id)
      .orderBy(desc(customers.updatedAt));

    return rows;
  } catch (error) {
    wrapDbError('listAdminCustomers', error);
  }
}
