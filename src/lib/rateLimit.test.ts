import test from 'node:test';
import assert from 'node:assert/strict';
import { SlidingWindowLimiter } from './rateLimit';

test('SlidingWindowLimiter allows up to maxRequests and blocks excess until window expires', () => {
  const limiter = new SlidingWindowLimiter(10_000, 3);
  const t0 = 1_000_000;

  assert.equal(limiter.check('ip-1', t0).allowed, true);
  assert.equal(limiter.check('ip-1', t0 + 1000).allowed, true);
  const third = limiter.check('ip-1', t0 + 2000);
  assert.equal(third.allowed, true);
  assert.equal(third.remaining, 0);

  const blocked = limiter.check('ip-1', t0 + 3000);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSeconds, 7);

  // Separate client key is unaffected
  assert.equal(limiter.check('ip-2', t0 + 3000).allowed, true);

  // After window expires, requests are allowed again
  assert.equal(limiter.check('ip-1', t0 + 10_001).allowed, true);
});
