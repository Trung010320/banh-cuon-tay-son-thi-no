import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolveRole } from './roles';

const owner = { email: 'Chu.Quan@example.com', emailVerified: true };
const other = { email: 'nguoi.khac@example.com', emailVerified: true };

test('only a verified email in ADMIN_EMAIL is an admin', () => {
  assert.equal(resolveRole('customer', owner, ' chu.quan@example.com '), 'admin');
  assert.equal(resolveRole('customer', owner, 'a@example.com, chu.quan@example.com'), 'admin');
  assert.equal(resolveRole('customer', { ...owner, emailVerified: false }, 'chu.quan@example.com'), 'customer');
  assert.equal(resolveRole('customer', other, 'chu.quan@example.com'), 'customer');
});

test('an empty setting makes nobody an admin, and an old stored admin loses the role', () => {
  assert.equal(resolveRole('customer', owner, undefined), 'customer');
  assert.equal(resolveRole('customer', { email: '', emailVerified: true }, ''), 'customer');
  assert.equal(resolveRole('admin', other, 'chu.quan@example.com'), 'customer');
  assert.equal(resolveRole('staff', other, 'chu.quan@example.com'), 'staff');
});
