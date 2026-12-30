import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bankTransferReady, maskAddress, maskName, maskPhone, RequestReplay, toTrackedOrder } from './orders';
import { newRequestId, syncCart } from './storefront';
import type { CartItem, OrderRecord, Product } from '../types';

test('bank transfer needs the bank, the number and the holder, none of them a placeholder', () => {
  const full = { bankName: 'Ngân hàng thử', bankAccountNumber: '000111', bankAccountHolder: 'NGUOI THU' };
  assert.equal(bankTransferReady(full), true);
  assert.equal(bankTransferReady({ ...full, bankAccountHolder: '[Tên chủ tài khoản]' }), false);
  assert.equal(bankTransferReady({ ...full, bankAccountNumber: ' ' }), false);
  assert.equal(bankTransferReady(null), false);
});

test('the public lookup masks contact details and leaves internal fields out', () => {
  assert.equal(maskName('Nguyễn Văn An'), '••• An');
  assert.equal(maskName('An'), 'A•••');
  assert.equal(maskPhone('0905123456'), '••• ••• 3456');
  assert.equal(maskAddress('Số 12, đường Thử, Phường 1, Quận 5'), '•••, Phường 1, Quận 5');
  assert.equal(maskAddress('12 đường Thử'), 'Địa chỉ đã được ẩn');
  const tracked = toTrackedOrder({
    orderCode: 'BCTS-1', status: 'pending', paymentMethod: 'cod', customerName: 'Nguyễn Văn An',
    customerPhone: '0905123456', deliveryAddress: '12 đường Thử', orderNote: 'Gọi 0905123456',
    customerId: 7, id: 9, branchId: 'main', subtotal: 1, shippingFee: 1, totalAmount: 2, items: [],
  } as unknown as OrderRecord);
  assert.doesNotMatch(JSON.stringify(tracked), /0905123|Nguyễn|đường Thử|customerId|orderNote/);
});

test('a repeated request runs once, a failed or expired one runs again', async () => {
  const replay = new RequestReplay<number>(1000);
  let runs = 0;
  const work = async () => ++runs;
  assert.deepEqual(await Promise.all([replay.run('a', work, 0), replay.run('a', work, 1)]), [1, 1]);
  assert.equal(await replay.run('b', work, 1), 2);
  assert.equal(await replay.run('a', work, 2000), 3);
  await assert.rejects(replay.run('c', async () => { throw new Error('mất kết nối'); }, 0));
  assert.equal(await replay.run('c', work, 1), 4);
  assert.notEqual(newRequestId(), newRequestId());
  assert.match(newRequestId(), /^[0-9a-f]{32}$/);
});

test('the cart follows the menu: new prices, sold-out dishes and add-ons out, equal lines joined', () => {
  const option = { id: 5, name: 'Thêm nem', groupName: 'Topping', extraPrice: 12000, isAvailable: true };
  const roll = { id: 1, name: 'Bánh', slug: 'banh', imageUrl: '', price: 22000, isAvailable: true, options: [option] };
  const line = (over: Partial<CartItem>) => ({
    cartKey: 'cũ', productId: 1, slug: 'banh', name: 'Bánh', imageUrl: '', unitPrice: 20000, quantity: 1, selectedOptions: [], itemNote: '', ...over,
  }) as CartItem;
  const picked = [{ optionId: 5, groupName: 'Topping', name: 'Thêm nem', extraPrice: 10000 }];

  const priced = syncCart([line({ selectedOptions: picked }), line({ productId: 2, name: 'Chả' })], [roll] as unknown as Product[]);
  assert.equal(priced.cart.length, 1);
  assert.equal(priced.cart[0].unitPrice, 22000);
  assert.equal(priced.cart[0].selectedOptions[0].extraPrice, 12000);
  assert.deepEqual(priced.removed, ['Chả']);

  const joined = syncCart([line({ quantity: 2 }), line({ selectedOptions: picked })], [{ ...roll, options: [] }] as unknown as Product[]);
  assert.equal(joined.cart.length, 1);
  assert.equal(joined.cart[0].quantity, 3);
  assert.deepEqual(joined.removed, ['Thêm nem (Bánh)']);
});
