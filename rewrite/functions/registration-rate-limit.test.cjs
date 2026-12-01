'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { rateLimitKey, applyRateLimit } = require('./registration-rate-limit.cjs');

test('stores only a deterministic hash of the network address', () => {
  const key = rateLimitKey('203.0.113.7');
  assert.match(key, /^[a-f0-9]{40}$/);
  assert.equal(key, rateLimitKey('203.0.113.7'));
  assert.notEqual(key, '203.0.113.7');
});

test('fails closed when client address is unavailable or malformed', () => {
  assert.throws(() => rateLimitKey(undefined), /CLIENT_IP_UNAVAILABLE/);
  assert.throws(() => rateLimitKey(''), /CLIENT_IP_UNAVAILABLE/);
  assert.throws(() => rateLimitKey('unknown'), /CLIENT_IP_INVALID/);
});

test('allows five attempts and rejects the sixth in a ten-minute window', () => {
  const now = 1_800_000_000_000;
  let state = null;
  for (let i = 0; i < 5; i += 1) {
    state = applyRateLimit(state, now + i);
    assert.ok(state);
    assert.equal(state.count, i + 1);
  }
  assert.equal(applyRateLimit(state, now + 5), null);
  assert.equal(state.expiresAt, now + 600_000);
});

test('resets after the fixed window expires', () => {
  const now = 1_800_000_000_000;
  const full = { windowStartedAt: now, count: 5, expiresAt: now + 600_000 };
  const next = applyRateLimit(full, now + 600_000);
  assert.deepEqual(next, {
    windowStartedAt: now + 600_000,
    count: 1,
    expiresAt: now + 1_200_000
  });
});
