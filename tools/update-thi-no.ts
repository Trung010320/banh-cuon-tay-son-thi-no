// npm run data:thi-no
// Brings a database that was seeded before December 2026 up to the shop's own facts (src/db/thi-no-data.ts):
// the name Thị Nở, the phone number, bánh cuốn priced by the roll and the "Đặc Sản Xứ Nẫu" menu of chả and nem.
// It uses the SQL_* settings from .env, like the server. It changes only what still holds the old sample value,
// so anything already edited in the admin is left alone, and it can be run more than once.
import 'dotenv/config';
import { eq } from 'drizzle-orm';
import { closePool, db } from '../src/db/index.ts';
import { categories, products, storeSettings } from '../src/db/schema.ts';
import {
  THI_NO_BANH_CUON,
  THI_NO_SETTINGS,
  THI_NO_SPECIALTIES,
  THI_NO_SPECIALTY_CATEGORY,
} from '../src/db/thi-no-data.ts';

// The values the old seed wrote: a field is updated only while it still holds one of these.
const OLD_SETTINGS: Record<keyof typeof THI_NO_SETTINGS, string[]> = {
  brandName: ['Kido Tây Sơn'],
  tagline: ['Chuẩn vị Bình Định · Cuốn tươi mỗi ngày'],
  heroTitle: ['Kido Tây Sơn – Bánh Cuốn Đậm Đà Đất Võ'],
  heroSubtitle: [
    'Bánh tráng gạo nhúng dẻo thơm, thịt nướng than hoa, chả lụa, nem chua cùng nước chấm đậu phộng rang béo bùi. Đặt món nhanh, giao nóng tận tay.',
  ],
  hotline: ['0900 000 000', ''],
};
const OLD_BANH_CUON_PRICES: Record<string, number> = {
  'banh-cuon-tay-son-truyen-thong': 45000,
  'banh-cuon-tay-son-dac-biet': 65000,
};

const changes: string[] = [];

const [settings] = await db.select().from(storeSettings).limit(1);
if (settings) {
  const patch: Partial<typeof THI_NO_SETTINGS> = {};
  for (const key of Object.keys(THI_NO_SETTINGS) as (keyof typeof THI_NO_SETTINGS)[]) {
    if (OLD_SETTINGS[key].includes(settings[key] ?? '')) patch[key] = THI_NO_SETTINGS[key];
  }
  if (Object.keys(patch).length) {
    await db.update(storeSettings).set(patch).where(eq(storeSettings.id, settings.id));
    changes.push(`settings: ${Object.keys(patch).join(', ')}`);
  }
}

for (const item of THI_NO_BANH_CUON) {
  const [row] = await db.select().from(products).where(eq(products.slug, item.slug)).limit(1);
  if (row && row.price === OLD_BANH_CUON_PRICES[item.slug] && row.isSample) {
    await db
      .update(products)
      .set({ name: item.name, description: item.description, price: item.price, isSample: false, updatedAt: new Date() })
      .where(eq(products.id, row.id));
    changes.push(`${item.slug}: ${item.price}đ a roll`);
  }
}

let [category] = await db
  .select()
  .from(categories)
  .where(eq(categories.slug, THI_NO_SPECIALTY_CATEGORY.slug))
  .limit(1);
if (!category) {
  [category] = await db.insert(categories).values({ ...THI_NO_SPECIALTY_CATEGORY, isActive: true }).returning();
  changes.push(`category ${category.slug}`);
} else if (category.description === 'Chả và nem Bình Định, bán theo ký hoặc theo chục.') {
  // the wording of the first draft of this update
  await db
    .update(categories)
    .set({ description: THI_NO_SPECIALTY_CATEGORY.description })
    .where(eq(categories.id, category.id));
  changes.push(`category ${category.slug}: description`);
}

for (const item of THI_NO_SPECIALTIES) {
  const [row] = await db.select({ id: products.id }).from(products).where(eq(products.slug, item.slug)).limit(1);
  if (!row) {
    await db.insert(products).values({ ...item, categoryId: category.id });
    changes.push(`product ${item.slug}`);
  }
}

console.log(changes.length ? `Updated:\n- ${changes.join('\n- ')}` : 'Nothing to update: the data is already current.');
console.log('Restart the server (or wait a minute) so the menu cache picks this up.');
await closePool();
