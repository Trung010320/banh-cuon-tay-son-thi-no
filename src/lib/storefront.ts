import type { Product } from '../types';

export function normalizeQuery(value: string) {
  return value.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
}

/** A photo can be shared by several menu items. Show it once in the two galleries. */
export function featuredDishes(products: Product[]) {
  const seen = new Set<string>();
  return products.filter(p => p.imageUrl && p.isAvailable)
    .sort((a, b) => Number(b.isFeatured) - Number(a.isFeatured) || a.sortOrder - b.sortOrder)
    .filter(p => {
      if (seen.has(p.imageUrl)) return false;
      seen.add(p.imageUrl);
      return true;
    });
}
