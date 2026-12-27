import { test } from 'node:test';
import assert from 'node:assert/strict';
import { featuredDishes, normalizeQuery } from './storefront';
import type { Product } from '../types';

test('Vietnamese search works with diacritics, decomposed marks, đ and uppercase text', () => {
  for (const text of ['Bánh cuốn đặc biệt', 'BÁNH CUỐN ĐẶC BIỆT'.normalize('NFD'), 'BANH CUON DAC BIET']) {
    assert.equal(normalizeQuery(text), 'banh cuon dac biet');
  }
});

test('the galleries prefer available featured dishes, skip duplicate and empty photos, and preserve catalog order', () => {
  const meal = { imageUrl: 'banh.webp', isAvailable: true, isFeatured: false, sortOrder: 1 } as Product;
  const best = { ...meal, isFeatured: true, sortOrder: 3 };
  const other = { ...meal, imageUrl: 'cha.webp' };
  const products = [meal, other, best, { ...meal, imageUrl: '' }, { ...meal, imageUrl: 'tra.webp', isAvailable: false }];
  assert.deepEqual(featuredDishes(products), [best, other]);
  assert.equal(products[0], meal);
});
