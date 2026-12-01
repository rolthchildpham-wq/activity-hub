'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { collectExpiredRateLimitEntries } = require('./registration-rate-limit-cleanup.cjs');

test('collects only expired rate-limit records with safe path segments', () => {
  const tree = {
    tenant_a: {
      event_1: {
        ['a'.repeat(40)]: { expiresAt: 99 },
        ['b'.repeat(40)]: { expiresAt: 101 },
        invalid: { expiresAt: 1 }
      }
    },
    '../escape': { event_1: { ['c'.repeat(40)]: { expiresAt: 1 } } }
  };
  assert.deepEqual(collectExpiredRateLimitEntries(tree, 100), [
    { scope: 'tenant_a', eventId: 'event_1', clientKey: 'a'.repeat(40) }
  ]);
});

test('handles empty or malformed snapshots safely', () => {
  assert.deepEqual(collectExpiredRateLimitEntries(null, 100), []);
  assert.deepEqual(collectExpiredRateLimitEntries([], 100), []);
  assert.deepEqual(collectExpiredRateLimitEntries({ tenant: null }, 100), []);
});
