'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { rateLimitKey, applyRateLimit, WINDOW_MS, MAX_ATTEMPTS } = require('./registration-rate-limit.cjs');

test('stores only a deterministic hash of a valid network address', () => {
  const key = rateLimitKey('203.0.113.7');
  assert.match(key, /^[a-f0-9]{40}$/);
  assert.equal(key, rateLimitKey('203.0.113.7'));
  assert.notEqual(key, '203.0.113.7');
  assert.equal(rateLimitKey('2001:DB8::1'), rateLimitKey('2001:db8::1'));
});

test('fails closed when client address is unavailable or malformed', () => {
  assert.throws(() => rateLimitKey(undefined), /CLIENT_IP_UNAVAILABLE/);
  assert.throws(() => rateLimitKey(''), /CLIENT_IP_UNAVAILABLE/);
  assert.throws(() => rateLimitKey('unknown'), /CLIENT_IP_INVALID/);
  assert.throws(() => rateLimitKey('x'.repeat(129)), /CLIENT_IP_UNAVAILABLE/);
});

test('allows five attempts and rejects the sixth in a ten-minute window', () => {
  const now = 1_800_000_000_000;
  let state = null;
  for (let i = 0; i < MAX_ATTEMPTS; i += 1) {
    state = applyRateLimit(state, now + i);
    assert.ok(state);
    assert.equal(state.count, i + 1);
  }
  assert.equal(applyRateLimit(state, now + 5), null);
  assert.equal(state.expiresAt, now + WINDOW_MS);
});

test('resets after the fixed window expires', () => {
  const now = 1_800_000_000_000;
  const full = { windowStartedAt: now, count: 5, expiresAt: now + WINDOW_MS };
  assert.deepEqual(applyRateLimit(full, now + WINDOW_MS), {
    windowStartedAt: now + WINDOW_MS,
    count: 1,
    expiresAt: now + 2 * WINDOW_MS
  });
});

test('rejects invalid policy parameters and ignores malformed prior counters', () => {
  assert.equal(applyRateLimit(null, NaN), null);
  assert.equal(applyRateLimit(null, 100, 0), null);
  assert.equal(applyRateLimit(null, 100, 5, 0), null);
  assert.equal(applyRateLimit({ windowStartedAt: 100, count: -1 }, 101).count, 1);
});
