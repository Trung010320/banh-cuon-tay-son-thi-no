import test from 'node:test';
import assert from 'node:assert/strict';
import {
  aggregateRevenueByPeriod,
  calculateItemLineTotal,
  calculateOrderTotals,
  generateOrderCode,
  isValidOrderStatusTransition,
  isValidVietnamesePhone,
  normalizeVietnamesePhone,
  slugifyVietnamese,
} from './commerce';

test('Vietnamese phone normalization and validation', () => {
  assert.equal(normalizeVietnamesePhone('+84 905 123 456'), '0905123456');
  assert.equal(normalizeVietnamesePhone('84-912-345-678'), '0912345678');
  assert.equal(isValidVietnamesePhone('0905123456'), true);
  assert.equal(isValidVietnamesePhone('+84 388 111 222'), true);
  assert.equal(isValidVietnamesePhone('012345'), false);
  assert.equal(isValidVietnamesePhone('0241234567'), false);
});

test('Item line total and order totals calculation', () => {
  const item1 = calculateItemLineTotal(45000, [10000, 5000], 2);
  assert.equal(item1, 120000);

  const item2 = calculateItemLineTotal(35000, [], 1);
  assert.equal(item2, 35000);

  const withShipping = calculateOrderTotals([item1, item2], 15000, 200000);
  assert.equal(withShipping.subtotal, 155000);
  assert.equal(withShipping.shippingFee, 15000);
  assert.equal(withShipping.totalAmount, 170000);
  assert.equal(withShipping.qualifiesForFreeShipping, false);

  const freeShipping = calculateOrderTotals([220000], 15000, 200000);
  assert.equal(freeShipping.shippingFee, 0);
  assert.equal(freeShipping.totalAmount, 220000);
  assert.equal(freeShipping.qualifiesForFreeShipping, true);
});

test('Order status transitions follow business workflow', () => {
  assert.equal(isValidOrderStatusTransition('pending', 'confirmed'), true);
  assert.equal(isValidOrderStatusTransition('preparing', 'delivering'), true);
  assert.equal(isValidOrderStatusTransition('completed', 'cancelled'), false);
  assert.equal(isValidOrderStatusTransition('cancelled', 'pending'), false);
});

test('Slugify Vietnamese strings and order code generation', () => {
  assert.equal(
    slugifyVietnamese('Bánh Cuốn Tây Sơn Đặc Biệt'),
    'banh-cuon-tay-son-dac-biet',
  );
  const code = generateOrderCode(new Date(2026, 10, 15), 'AB12');
  assert.equal(code, 'BCTS-261115-AB12');
});

test('Aggregate revenue excludes cancelled orders and buckets day/week/month', () => {
  const now = new Date(2026, 10, 15, 14, 0, 0); // Sunday Nov 15, 2026
  const stats = aggregateRevenueByPeriod(
    [
      { status: 'completed', totalAmount: 100000, createdAt: new Date(2026, 10, 15, 9, 0) },
      { status: 'preparing', totalAmount: 50000, createdAt: new Date(2026, 10, 12, 11, 0) },
      { status: 'completed', totalAmount: 80000, createdAt: new Date(2026, 10, 2, 10, 0) },
      { status: 'cancelled', totalAmount: 99000, createdAt: new Date(2026, 10, 15, 10, 0) },
    ],
    now,
  );
  assert.equal(stats.todayRevenue, 100000);
  assert.equal(stats.weekRevenue, 150000);
  assert.equal(stats.monthRevenue, 230000);
  assert.equal(stats.totalOrders, 4);
  assert.equal(stats.completedCount, 2);
  assert.equal(stats.cancelledCount, 1);
});
