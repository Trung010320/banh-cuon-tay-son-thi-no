import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export interface SelectedOptionSnapshot {
  optionId: number;
  groupName: string;
  name: string;
  extraPrice: number;
}

export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  description: text('description').notNull().default(''),
  sortOrder: integer('sort_order').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const products = pgTable(
  'products',
  {
    id: serial('id').primaryKey(),
    categoryId: integer('category_id')
      .references(() => categories.id, { onDelete: 'restrict' })
      .notNull(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    description: text('description').notNull().default(''),
    ingredients: text('ingredients').notNull().default(''),
    price: integer('price').notNull(),
    imageUrl: text('image_url').notNull().default(''),
    isFeatured: boolean('is_featured').notNull().default(false),
    isBestSeller: boolean('is_best_seller').notNull().default(false),
    isAvailable: boolean('is_available').notNull().default(true),
    isSample: boolean('is_sample').notNull().default(false),
    sortOrder: integer('sort_order').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('products_category_idx').on(table.categoryId),
    index('products_available_idx').on(table.isAvailable),
  ],
);

export const productOptions = pgTable(
  'product_options',
  {
    id: serial('id').primaryKey(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'cascade' })
      .notNull(),
    groupName: text('group_name').notNull().default('Topping thêm'),
    name: text('name').notNull(),
    extraPrice: integer('extra_price').notNull().default(0),
    isRequired: boolean('is_required').notNull().default(false),
    isAvailable: boolean('is_available').notNull().default(true),
  },
  (table) => [index('product_options_product_idx').on(table.productId)],
);

export const customers = pgTable('customers', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull().unique(),
  defaultAddress: text('default_address').notNull().default(''),
  notes: text('notes').notNull().default(''),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const profiles = pgTable('profiles', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull().default(''),
  role: text('role').notNull().default('customer'), // 'admin' | 'staff' | 'customer'
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const orders = pgTable(
  'orders',
  {
    id: serial('id').primaryKey(),
    orderCode: text('order_code').notNull().unique(),
    customerId: integer('customer_id')
      .references(() => customers.id, { onDelete: 'restrict' })
      .notNull(),
    customerName: text('customer_name').notNull(),
    customerPhone: text('customer_phone').notNull(),
    deliveryAddress: text('delivery_address').notNull(),
    orderNote: text('order_note').notNull().default(''),
    paymentMethod: text('payment_method').notNull().default('cod'), // 'cod' | 'bank_transfer'
    status: text('status').notNull().default('pending'), // 'pending' | 'confirmed' | 'preparing' | 'delivering' | 'completed' | 'cancelled'
    subtotal: integer('subtotal').notNull(),
    shippingFee: integer('shipping_fee').notNull().default(0),
    totalAmount: integer('total_amount').notNull(),
    branchId: text('branch_id').notNull().default('main'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('orders_customer_idx').on(table.customerId),
    index('orders_status_idx').on(table.status),
    index('orders_created_at_idx').on(table.createdAt),
  ],
);

export const orderItems = pgTable(
  'order_items',
  {
    id: serial('id').primaryKey(),
    orderId: integer('order_id')
      .references(() => orders.id, { onDelete: 'cascade' })
      .notNull(),
    productId: integer('product_id')
      .references(() => products.id, { onDelete: 'restrict' })
      .notNull(),
    productNameSnapshot: text('product_name_snapshot').notNull(),
    unitPriceSnapshot: integer('unit_price_snapshot').notNull(),
    quantity: integer('quantity').notNull(),
    selectedOptionsJson: jsonb('selected_options_json')
      .$type<SelectedOptionSnapshot[]>()
      .notNull()
      .default([]),
    itemNote: text('item_note').notNull().default(''),
    lineTotal: integer('line_total').notNull(),
  },
  (table) => [
    index('order_items_order_idx').on(table.orderId),
    index('order_items_product_idx').on(table.productId),
  ],
);

export const storeSettings = pgTable('store_settings', {
  id: serial('id').primaryKey(),
  brandName: text('brand_name').notNull(),
  tagline: text('tagline').notNull(),
  heroTitle: text('hero_title').notNull(),
  heroSubtitle: text('hero_subtitle').notNull(),
  address: text('address').notNull(),
  hotline: text('hotline').notNull(),
  zaloUrl: text('zalo_url').notNull(),
  facebookUrl: text('facebook_url').notNull(),
  googleMapsUrl: text('google_maps_url').notNull(),
  bankName: text('bank_name').notNull(),
  bankAccountNumber: text('bank_account_number').notNull(),
  bankAccountHolder: text('bank_account_holder').notNull(),
  defaultShippingFee: integer('default_shipping_fee').notNull().default(15000),
  freeShippingThreshold: integer('free_shipping_threshold').notNull().default(200000),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const categoriesRelations = relations(categories, ({ many }) => ({
  products: many(products),
}));

export const productsRelations = relations(products, ({ one, many }) => ({
  category: one(categories, {
    fields: [products.categoryId],
    references: [categories.id],
  }),
  options: many(productOptions),
  orderItems: many(orderItems),
}));

export const productOptionsRelations = relations(productOptions, ({ one }) => ({
  product: one(products, {
    fields: [productOptions.productId],
    references: [products.id],
  }),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));
