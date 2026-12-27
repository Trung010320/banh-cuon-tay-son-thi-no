import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  categories,
  productOptions,
  products,
  storeSettings,
} from './schema.ts';
import {
  THI_NO_BANH_CUON,
  THI_NO_SETTINGS,
  THI_NO_SPECIALTIES,
  THI_NO_SPECIALTY_CATEGORY,
} from './thi-no-data.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeedIfEmpty().catch((err) => {
      seedPromise = null;
      throw err;
    });
  }
  return seedPromise;
}

async function runSeedIfEmpty(): Promise<void> {
  const existingSettings = await db.select({ value: count() }).from(storeSettings);
  if (Number(existingSettings[0]?.value ?? 0) === 0) {
    await db.insert(storeSettings).values({
      ...THI_NO_SETTINGS,
      address: '[Địa chỉ quán – Cập nhật trong Trang Quản Trị]',
      zaloUrl: 'https://zalo.me/',
      facebookUrl: 'https://web.facebook.com/KidoDragonfly',
      googleMapsUrl: 'https://maps.google.com/',
      bankName: '[Tên ngân hàng – Cập nhật trong Admin]',
      bankAccountNumber: '[Số tài khoản – Cập nhật trong Admin]',
      bankAccountHolder: '[Tên chủ tài khoản]',
      defaultShippingFee: 15000,
      freeShippingThreshold: 200000,
    });
  }

  const existingCategories = await db.select({ value: count() }).from(categories);
  if (Number(existingCategories[0]?.value ?? 0) > 0) {
    return;
  }

  const insertedCategories = await db
    .insert(categories)
    .values([
      {
        name: 'Bánh Cuốn Tây Sơn',
        slug: 'banh-cuon-tay-son',
        description: 'Cuốn tươi từ bánh tráng gạo Bình Định, rau sống sạch và nước chấm đậu phộng.',
        sortOrder: 1,
        isActive: true,
      },
      {
        name: 'Combo Bán Chạy',
        slug: 'combo-ban-chay',
        description: 'Phần ăn tiết kiệm cho dân văn phòng, sinh viên và gia đình.',
        sortOrder: 2,
        isActive: true,
      },
      {
        name: 'Món Ăn Kèm',
        slug: 'mon-an-kem',
        description: 'Chả ram giòn rụm, nem chua Bình Định, thịt nướng xiên thêm.',
        sortOrder: 3,
        isActive: true,
      },
      {
        name: 'Đồ Uống & Nước Chấm',
        slug: 'do-uong-nuoc-cham',
        description: 'Trà tắc mật ong giải nhiệt và nước chấm đậu phộng pha sẵn.',
        sortOrder: 4,
        isActive: true,
      },
      { ...THI_NO_SPECIALTY_CATEGORY, isActive: true },
    ])
    .returning();

  const catBySlug = new Map(insertedCategories.map((c) => [c.slug, c.id]));

  const insertedProducts = await db
    .insert(products)
    .values([
      {
        categoryId: catBySlug.get('banh-cuon-tay-son')!,
        name: THI_NO_BANH_CUON[0].name,
        slug: 'banh-cuon-tay-son-truyen-thong',
        description: THI_NO_BANH_CUON[0].description,
        ingredients:
          'Bánh tráng gạo Tây Sơn, thịt heo nướng than, chả lụa, nem chua, ram giòn, trứng vịt luộc, dưa leo, xoài xanh, rau thơm, nước chấm đậu phộng.',
        price: THI_NO_BANH_CUON[0].price,
        imageUrl: '/src/assets/images/banh_cuon_truyen_thong_1794756285868.jpg',
        isFeatured: true,
        isBestSeller: true,
        isAvailable: true,
        isSample: false,
        sortOrder: 1,
      },
      {
        categoryId: catBySlug.get('banh-cuon-tay-son')!,
        name: THI_NO_BANH_CUON[1].name,
        slug: 'banh-cuon-tay-son-dac-biet',
        description: THI_NO_BANH_CUON[1].description,
        ingredients:
          'Bánh tráng gạo nhúng, thịt xiên nướng gấp đôi, chả lụa, nem chua Bình Định, trứng luộc lòng đào, chả ram chiên giòn, rau sống tổng hợp.',
        price: THI_NO_BANH_CUON[1].price,
        imageUrl: '/src/assets/images/banh_cuon_dac_biet_1794756286716.jpg',
        isFeatured: true,
        isBestSeller: true,
        isAvailable: true,
        isSample: false,
        sortOrder: 2,
      },
      {
        categoryId: catBySlug.get('combo-ban-chay')!,
        name: 'Combo Văn Phòng No Nê (1 Người)',
        slug: 'combo-van-phong-no-ne',
        description:
          'Gồm 1 phần Bánh Cuốn Tây Sơn Truyền Thống + 2 cuốn Chả Ram giòn + 1 ly Trà Tắc mát lạnh.',
        ingredients:
          '2 cuốn bánh cuốn Tây Sơn, 2 chả ram Bình Định, 1 phần nước chấm đậu phộng, 1 ly trà tắc mật ong 500ml.',
        price: 69000,
        imageUrl: '/src/assets/images/banh_cuon_truyen_thong_1794756285868.jpg',
        isFeatured: true,
        isBestSeller: true,
        isAvailable: true,
        isSample: true,
        sortOrder: 3,
      },
      {
        categoryId: catBySlug.get('combo-ban-chay')!,
        name: 'Combo Gia Đình Sum Vầy (4–5 Người)',
        slug: 'combo-gia-dinh-sum-vay',
        description:
          'Mẹt bánh cuốn 8 cuốn cắt khoanh vừa ăn kèm đĩa chả ram, đồ chua, rau sống tươi và 4 chén nước chấm đậu phộng.',
        ingredients:
          '8 cuốn bánh cuốn Tây Sơn đầy đủ nhân, 6 cuốn chả ram tôm đất, mẹt rau sống & dưa xoài, đồ chua, 4 chén nước chấm đậu phộng + nước mắm tỏi ớt.',
        price: 215000,
        imageUrl: '/src/assets/images/combo_gia_dinh_1794756290303.jpg',
        isFeatured: true,
        isBestSeller: true,
        isAvailable: true,
        isSample: true,
        sortOrder: 4,
      },
      {
        categoryId: catBySlug.get('mon-an-kem')!,
        name: 'Đĩa Chả Ram & Nem Nướng Bình Định',
        slug: 'dia-cha-ram-nem-nuong-binh-dinh',
        description:
          'Chả ram chiên vàng giòn rụm ăn kèm nem chua, chả lụa và thịt nướng xiên đậm vị.',
        ingredients:
          '4 cuốn chả ram tôm thịt, 2 xiên thịt nướng, 2 thanh nem chua lá ổi, chả lụa cắt lát, đồ chua & nước chấm.',
        price: 55000,
        imageUrl: '/src/assets/images/cha_ram_nem_nuong_1794756291099.jpg',
        isFeatured: false,
        isBestSeller: false,
        isAvailable: true,
        isSample: true,
        sortOrder: 5,
      },
      {
        categoryId: catBySlug.get('do-uong-nuoc-cham')!,
        name: 'Trà Tắc Mật Ong Thanh Mát',
        slug: 'tra-tac-mat-ong-thanh-mat',
        description:
          'Trà lài ủ tươi pha cùng nước cốt tắc xanh và mật ong hoa rừng, giải ngấy hoàn hảo khi dùng kèm bánh cuốn.',
        ingredients: 'Trà lài, tắc tươi, mật ong nguyên chất, đá viên tinh khiết.',
        price: 18000,
        imageUrl: '/src/assets/images/tra_tac_nuoc_sam_1794756290940.jpg',
        isFeatured: false,
        isBestSeller: true,
        isAvailable: true,
        isSample: true,
        sortOrder: 6,
      },
      ...THI_NO_SPECIALTIES.map((item) => ({
        ...item,
        categoryId: catBySlug.get(THI_NO_SPECIALTY_CATEGORY.slug)!,
      })),
    ])
    .returning();

  const rollProducts = insertedProducts.filter((p) =>
    p.slug.startsWith('banh-cuon') || p.slug.startsWith('combo'),
  );

  const optionValues = rollProducts.flatMap((product) => [
    {
      productId: product.id,
      groupName: 'Topping thêm',
      name: 'Thêm xiên thịt nướng',
      extraPrice: 12000,
      isRequired: false,
      isAvailable: true,
    },
    {
      productId: product.id,
      groupName: 'Topping thêm',
      name: 'Thêm chả lụa Bình Định',
      extraPrice: 10000,
      isRequired: false,
      isAvailable: true,
    },
    {
      productId: product.id,
      groupName: 'Topping thêm',
      name: 'Thêm nem chua',
      extraPrice: 10000,
      isRequired: false,
      isAvailable: true,
    },
    {
      productId: product.id,
      groupName: 'Topping thêm',
      name: 'Thêm trứng vịt luộc',
      extraPrice: 7000,
      isRequired: false,
      isAvailable: true,
    },
    {
      productId: product.id,
      groupName: 'Nước chấm',
      name: 'Thêm chén nước chấm đậu phộng',
      extraPrice: 8000,
      isRequired: false,
      isAvailable: true,
    },
  ]);

  if (optionValues.length > 0) {
    await db.insert(productOptions).values(optionValues);
  }
}
