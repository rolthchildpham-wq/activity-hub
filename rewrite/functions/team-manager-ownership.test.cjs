'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeOwnershipRequest, applyTeamManagerOwnership } = require('./team-manager-ownership.cjs');

const tenant = () => ({
  members: {
    admin: { role: 'admin', active: true },
    manager: { role: 'team_manager', active: true, registrationIdsByEvent: { other: ['old'] } }
  },
  events: {
    cup: { id: 'cup', competitionOps: { registrations: [
      { id: 'r1', status: 'approved' }, { id: 'r2', status: 'pending' }, { id: 'old', status: 'approved' }
    ] } }
  }
});

test('normalizes bounded, unique registration ownership requests', () => {
  assert.deepEqual(normalizeOwnershipRequest({ scope: 'tenant_a', eventId: 'cup', uid: 'manager', registrationIds: ['r1'] }),
    { scope: 'tenant_a', eventId: 'cup', uid: 'manager', registrationIds: ['r1'] });
  assert.throws(() => normalizeOwnershipRequest({ scope: 'tenant_a', eventId: 'cup', uid: 'manager', registrationIds: ['r1', 'r1'] }), /INVALID_REGISTRATION_IDS/);
});

test('admin can assign approved registrations and removes previous event assignments', () => {
  const next = applyTeamManagerOwnership(tenant(), { eventId: 'cup', uid: 'manager', registrationIds: ['r1'] }, 'admin', 123);
  assert.deepEqual(next.members.manager.registrationIdsByEvent, { other: ['old'], cup: ['r1'] });
  assert.equal(next.members.manager.updatedAt, 123);
  assert.deepEqual(tenant().members.manager.registrationIdsByEvent, { other: ['old'] });
});

test('rejects inactive admin, wrong target role, and unapproved registration', () => {
  const request = { eventId: 'cup', uid: 'manager', registrationIds: ['r1'] };
  assert.throws(() => applyTeamManagerOwnership(tenant(), request, 'missing'), /CALLER_NOT_ACTIVE_ADMIN/);
  const wrongRole = tenant(); wrongRole.members.manager.role = 'viewer';
  assert.throws(() => applyTeamManagerOwnership(wrongRole, request, 'admin'), /TARGET_NOT_ACTIVE_TEAM_MANAGER/);
  assert.throws(() => applyTeamManagerOwnership(tenant(), { ...request, registrationIds: ['r2'] }, 'admin'), /REGISTRATION_NOT_APPROVED/);
});
