'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeMembershipRequest, canManageScope, applyMembershipChange } = require('./membership-policy.cjs');

test('validates and normalizes tenant membership input', () => {
  assert.deepEqual(normalizeMembershipRequest({ scope: 'club-a', uid: 'firebase_uid-1', role: 'umpire', active: true }),
    { scope: 'club-a', uid: 'firebase_uid-1', role: 'umpire', active: true });
  for (const input of [
    { scope: '../prod', uid: 'u1', role: 'admin', active: true },
    { scope: 'club-a', uid: 'u1', role: 'root', active: true },
    { scope: 'club-a', uid: 'u1', role: 'viewer', active: 'true' }
  ]) assert.throws(() => normalizeMembershipRequest(input));
});

test('tenant membership is authoritative, independent of global custom claims', () => {
  assert.equal(canManageScope({}, 'club-a', { role: 'admin', active: true }), true);
  assert.equal(canManageScope({ role: 'viewer', scopes: [] }, 'club-a', { role: 'admin', active: true }), true);
  assert.equal(canManageScope({ role: 'admin', scopes: ['club-a'] }, 'club-a', { role: 'organizer', active: true }), false);
  assert.equal(canManageScope({ role: 'admin', scopes: ['club-a'] }, 'club-a', { role: 'admin', active: false }), false);
  assert.equal(canManageScope(null, 'club-a', { role: 'admin', active: true }), true);
});

test('prevents self-change and removal of the final active tenant admin', () => {
  const members = { admin1: { role: 'admin', active: true }, user2: { role: 'viewer', active: true } };
  assert.throws(() => applyMembershipChange(members, { uid: 'admin1', role: 'viewer', active: true }, 'admin1'), /SELF_MEMBERSHIP_CHANGE_DENIED/);
  assert.throws(() => applyMembershipChange(members, { uid: 'admin1', role: 'viewer', active: true }, 'other-admin'), /LAST_ACTIVE_ADMIN/);
  const next = applyMembershipChange({ ...members, admin2: { role: 'admin', active: true } },
    { uid: 'admin1', role: 'viewer', active: true }, 'admin2');
  assert.deepEqual(next.admin1, { role: 'viewer', active: true, updatedAt: next.admin1.updatedAt });
  assert.equal(next.admin2.role, 'admin');
});

test('membership updates never mutate caller-owned objects', () => {
  const original = { user1: { role: 'viewer', active: true } };
  applyMembershipChange(original, { uid: 'user2', role: 'umpire', active: true }, 'admin1');
  assert.equal(original.user2, undefined);
});
