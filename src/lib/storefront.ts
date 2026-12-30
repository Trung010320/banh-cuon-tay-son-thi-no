import type { CartItem, Product } from '../types';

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

export function buildCartKey(productId: number, optionIds: number[], itemNote: string): string {
  const sortedOpts = [...optionIds].sort((a, b) => a - b).join(',');
  return `${productId}|${sortedOpts}|${itemNote.trim()}`;
}

/**
 * Brings the cart in line with the menu as it is now: current names and prices, dishes and add-ons that
 * are no longer sold taken out (and named in `removed`), lines that became the same joined.
 */
export function syncCart(cart: CartItem[], products: Product[]): { cart: CartItem[]; removed: string[] } {
  const next: CartItem[] = [];
  const removed: string[] = [];
  for (const item of cart) {
    const product = products.find((p) => p.id === item.productId && p.isAvailable);
    if (!product) {
      removed.push(item.name);
      continue;
    }
    const selectedOptions = item.selectedOptions.flatMap((option) => {
      const current = product.options.find((o) => o.id === option.optionId && o.isAvailable);
      if (!current) {
        removed.push(`${option.name} (${product.name})`);
        return [];
      }
      return [{ ...option, name: current.name, groupName: current.groupName, extraPrice: current.extraPrice }];
    });
    const cartKey = buildCartKey(product.id, selectedOptions.map((o) => o.optionId), item.itemNote);
    const same = next.find((i) => i.cartKey === cartKey);
    if (same) {
      same.quantity = Math.min(99, same.quantity + item.quantity);
    } else {
      next.push({ ...item, cartKey, selectedOptions, name: product.name, slug: product.slug, imageUrl: product.imageUrl, unitPrice: product.price });
    }
  }
  return { cart: next, removed };
}

/** An id for one order attempt. randomUUID needs https; the site is also tried over http on the shop's wifi. */
export function newRequestId(): string {
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}
