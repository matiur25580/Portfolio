const test = require('node:test');
const assert = require('node:assert/strict');
const { BoundedAttemptLimiter } = require('../utils/bounded-attempt-limiter');

test('allows the configured number of attempts and then returns a retry delay', () => {
  const limiter = new BoundedAttemptLimiter({ windowMs: 60_000, maxAttempts: 2, maxTrackedKeys: 10 });
  assert.equal(limiter.consume('client-a', 1_000), 0);
  assert.equal(limiter.consume('client-a', 2_000), 0);
  assert.equal(limiter.consume('client-a', 3_000), 58);
  assert.equal(limiter.size, 1);
});

test('expires and replaces a key after its fixed window', () => {
  const limiter = new BoundedAttemptLimiter({ windowMs: 1_000, maxAttempts: 1, maxTrackedKeys: 2 });
  assert.equal(limiter.consume('client-a', 1_000), 0);
  assert.equal(limiter.consume('client-a', 1_500), 1);
  assert.equal(limiter.consume('client-a', 2_000), 0);
  assert.equal(limiter.size, 1);
});

test('prunes expired entries before admitting a new key at capacity', () => {
  const limiter = new BoundedAttemptLimiter({ windowMs: 1_000, maxAttempts: 2, maxTrackedKeys: 2 });
  assert.equal(limiter.consume('client-a', 1_000), 0);
  assert.equal(limiter.consume('client-b', 1_000), 0);
  assert.equal(limiter.consume('client-c', 2_000), 0);
  assert.equal(limiter.size, 1);
});

test('fails closed for new keys when the bounded store is full of active entries', () => {
  const limiter = new BoundedAttemptLimiter({ windowMs: 60_000, maxAttempts: 5, maxTrackedKeys: 2 });
  assert.equal(limiter.consume('client-a', 1_000), 0);
  assert.equal(limiter.consume('client-b', 1_000), 0);
  assert.equal(limiter.consume('client-c', 2_000), 59);
  assert.equal(limiter.size, 2);
  assert.equal(limiter.consume('client-a', 3_000), 0);
  assert.equal(limiter.size, 2);
});

test('clears an attempt counter after successful authentication', () => {
  const limiter = new BoundedAttemptLimiter({ windowMs: 60_000, maxAttempts: 2, maxTrackedKeys: 2 });
  assert.equal(limiter.consume('admin-ip', 1_000), 0);
  assert.equal(limiter.delete('admin-ip'), true);
  assert.equal(limiter.consume('admin-ip', 2_000), 0);
  assert.equal(limiter.size, 1);
});

test('rejects invalid configuration and keys', () => {
  assert.throws(() => new BoundedAttemptLimiter({ windowMs: 0, maxAttempts: 1, maxTrackedKeys: 1 }), /windowMs/);
  const limiter = new BoundedAttemptLimiter({ windowMs: 1000, maxAttempts: 1, maxTrackedKeys: 1 });
  assert.throws(() => limiter.consume(''), /key/);
});
