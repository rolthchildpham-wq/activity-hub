'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { projectTenantMembers } = require('./tenant-member-projection.cjs');

test('projects only safe membership fields and excludes private or internal data', () => {
  const result = projectTenantMembers({
    userB: { role: 'team_manager', active: true, updatedAt: 123, email: 'private@example.com', registrationIdsByEvent: { e1: ['r1'] }, password: 'secret' },
    userA: { role: 'admin', active: false, updatedAt: 456, phone: '0900000000' },
    invalid: { role: 'owner', active: true },
    broken: null
  });
  assert.deepEqual(result, [
    { uid: 'userA', role: 'admin', active: false, updatedAt: 456 },
    { uid: 'userB', role: 'team_manager', active: true, updatedAt: 123 }
  ]);
  assert.equal(JSON.stringify(result).includes('private@example.com'), false);
  assert.equal(JSON.stringify(result).includes('registrationIdsByEvent'), false);
});

test('returns an empty list for malformed membership containers', () => {
  assert.deepEqual(projectTenantMembers(null), []);
  assert.deepEqual(projectTenantMembers([]), []);
  assert.deepEqual(projectTenantMembers('invalid'), []);
});

test('normalizes invalid timestamps to null and rejects unsafe uid keys', () => {
  assert.deepEqual(projectTenantMembers({
    'bad/uid': { role: 'viewer', active: true },
    valid_uid: { role: 'viewer', active: true, updatedAt: 'later' }
  }), [{ uid: 'valid_uid', role: 'viewer', active: true, updatedAt: null }]);
});
