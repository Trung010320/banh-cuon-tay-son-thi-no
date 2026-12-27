/**
 * The shop's own facts, from the menu photographs it supplied (Images/, December 2026):
 * the name Thị Nở, the phone number, the price of bánh cuốn by the roll and the specialty menu
 * of chả and nem (both price lists merged; nem cục and nem chiếc are one item).
 * Used by seed.ts for a new database and by tools/update-thi-no.ts for one that already exists.
 * Nothing here is invented: an item whose unit the photographs do not give has no unit line.
 */

export const THI_NO_SETTINGS = {
  brandName: 'Thị Nở',
  tagline: 'Đặc sản Xứ Nẫu',
  heroTitle: 'Bánh cuốn Tây Sơn Thị Nở',
  heroSubtitle:
    'Bánh cuốn 20.000đ một cuốn, đặc biệt 25.000đ. Thêm chả và nem Bình Định bán theo ký.',
  hotline: '0947 877 389',
};

/** The two bánh cuốn, now priced by the roll (they keep their slugs, options and photographs). */
export const THI_NO_BANH_CUON = [
  {
    slug: 'banh-cuon-tay-son-truyen-thong',
    name: 'Bánh Cuốn Tây Sơn Truyền Thống',
    description:
      'Giá một cuốn. Bánh tráng gạo mềm dai cuốn thịt nướng, chả lụa, nem chua, trứng và rau sống.',
    price: 20000,
  },
  {
    slug: 'banh-cuon-tay-son-dac-biet',
    name: 'Bánh Cuốn Tây Sơn Đặc Biệt',
    description: 'Giá một cuốn. Nhiều nhân hơn cuốn truyền thống, thêm thịt nướng và chả ram.',
    price: 25000,
  },
];

export const THI_NO_SPECIALTY_CATEGORY = {
  name: 'Đặc Sản Xứ Nẫu',
  slug: 'dac-san-xu-nau',
  description: 'Bán theo ký hoặc theo chục, đặt chung đơn với bánh cuốn.',
  sortOrder: 5,
};

const img = (file: string) => `/src/assets/images/${file}.jpg`;

/** In the order the home page shows them: the photographed items first. */
export const THI_NO_SPECIALTIES = [
  { slug: 'cha-bo-binh-dinh', name: 'Chả Bò Bình Định', price: 120000, unit: '0.5 ký', imageUrl: img('cha_bo_binh_dinh') },
  { slug: 'cha-ot-xiem-xanh', name: 'Chả Ớt Xiêm Xanh', price: 105000, unit: '0.5 ký', imageUrl: img('cha_ot_xiem_xanh') },
  { slug: 'cha-the-heo', name: 'Chả Thẻ Heo', price: 57000, unit: '10 thẻ', imageUrl: img('cha_the_heo') },
  { slug: 'cha-ram-tom-dat', name: 'Chả Ram Tôm Đất', price: 85000, unit: '0.5 ký', imageUrl: img('cha_ram_tom_dat') },
  { slug: 'nem-chua', name: 'Nem Chua', price: 105000, unit: '0.5 ký', imageUrl: '' },
  { slug: 'cha-lua', name: 'Chả Lụa', price: 85000, unit: '0.5 ký', imageUrl: '' },
  { slug: 'cha-pha-bo', name: 'Chả Pha Bò', price: 90000, unit: '0.5 ký', imageUrl: '' },
  { slug: 'cha-ca', name: 'Chả Cá', price: 125000, unit: '1 ký', imageUrl: '' },
  { slug: 'nem-chiec', name: 'Nem Chiếc (Nem Cục)', price: 52000, unit: '10 cục', imageUrl: '' },
  { slug: 'cha-dam-bong', name: 'Chả Dăm Bông', price: 105000, unit: '', imageUrl: '' },
  { slug: 'cha-ram-gion', name: 'Chả Ram Giòn', price: 49000, unit: '', imageUrl: '' },
].map((item, index) => ({
  slug: item.slug,
  name: item.name,
  price: item.price,
  imageUrl: item.imageUrl,
  description: item.unit ? `Giá cho ${item.unit}.` : '',
  ingredients: '',
  isFeatured: false,
  isBestSeller: false,
  isAvailable: true,
  isSample: false,
  sortOrder: 20 + index,
}));

/** The specialty category's slug, for links to the filtered menu. */
export const SPECIALTY_SLUG = THI_NO_SPECIALTY_CATEGORY.slug;
