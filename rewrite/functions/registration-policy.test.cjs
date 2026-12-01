'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizePublicRegistration, applyPublicRegistration } = require('./registration-policy.cjs');

const event = {
  id: 'event-1', module: 'badminton', status: 'active',
  competitionOps: {
    version: 1, sport: 'badminton', registrationToken: 'ABCD1234EFGH',
    rules: { publicRegistration: true }, registrations: [], audit: []
  }
};
const input = {
  scope: 'club-a', eventId: 'event-1', token: 'abcd1234efgh',
  kind: 'team', name: 'Team Alpha', contact: 'captain@example.com',
  members: ['Player One', 'Player Two']
};

test('normalizes public registration and validates tenant/event/token inputs', () => {
  assert.deepEqual(normalizePublicRegistration(input), {
    ...input, token: 'ABCD1234EFGH'
  });
  const spaced = normalizePublicRegistration({ ...input, name: '  Team   Alpha  ', contact: ' captain   @example.com ', members: [' Player   One ', ' Player Two '] });
  assert.equal(spaced.name, 'Team Alpha');
  assert.equal(spaced.contact, 'captain @example.com');
  assert.deepEqual(spaced.members, ['Player One', 'Player Two']);
  for (const bad of [
    { ...input, scope: '../prod' }, { ...input, eventId: '../event' },
    { ...input, token: 'wrong' }, { ...input, kind: 'admin' },
    { ...input, name: 'x' }, { ...input, members: ['Same', ' same '] },
    { ...input, members: [] }
  ]) assert.throws(() => normalizePublicRegistration(bad));
});

test('creates pending registration and audit entry only for an active public event', () => {
  const normalized = normalizePublicRegistration(input);
  const next = applyPublicRegistration(event, normalized, {
    id: 'reg-1', code: 'REG-ABC123', createdAt: '2026-11-30T00:00:00.000Z'
  });
  assert.equal(next.competitionOps.registrations[0].status, 'pending');
  assert.equal(next.competitionOps.registrations[0].members.length, 2);
  assert.equal(next.competitionOps.audit[0].action, 'registration:submitted');
  assert.equal(event.competitionOps.registrations.length, 0);
});

test('rejects closed, disabled, wrong-token, and duplicate registrations', () => {
  const normalized = normalizePublicRegistration(input);
  assert.throws(() => applyPublicRegistration({ ...event, status: 'draft' }, normalized, {}), /REGISTRATION_CLOSED/);
  assert.throws(() => applyPublicRegistration({
    ...event, competitionOps: { ...event.competitionOps, rules: { publicRegistration: false } }
  }, normalized, {}), /PUBLIC_REGISTRATION_DISABLED/);
  assert.throws(() => applyPublicRegistration(event, { ...normalized, token: 'WRONGTOKEN' }, {}), /INVALID_TOKEN/);
  const registered = applyPublicRegistration(event, normalized, {
    id: 'reg-1', code: 'REG-ABC123', createdAt: '2026-11-30T00:00:00.000Z'
  });
  assert.throws(() => applyPublicRegistration(registered, normalized, {
    id: 'reg-2', code: 'REG-DEF456', createdAt: '2026-11-30T00:01:00.000Z'
  }), /DUPLICATE_REGISTRATION/);
});

test('enforces registration capacity atomically and ignores rejected entries', () => {
  const normalized = normalizePublicRegistration(input);
  const full = { ...event, competitionOps: { ...event.competitionOps, rules: { ...event.competitionOps.rules, maxRegistrations: 1 }, registrations: [{ id: 'old', status: 'approved' }] } };
  assert.throws(() => applyPublicRegistration(full, normalized, {}), /REGISTRATION_CAPACITY_REACHED/);
  const rejectedOnly = { ...full, competitionOps: { ...full.competitionOps, registrations: [{ id: 'old', status: 'rejected' }] } };
  const next = applyPublicRegistration(rejectedOnly, normalized, { id: 'new', code: 'REG-NEW123', createdAt: '2026-12-01T00:00:00.000Z' });
  assert.equal(next.competitionOps.registrations.length, 2);
  assert.throws(() => applyPublicRegistration({ ...event, competitionOps: { ...event.competitionOps, rules: { ...event.competitionOps.rules, maxRegistrations: 0 } } }, normalized, {}), /INVALID_REGISTRATION_CAPACITY/);
});

test('individual registration allows at most one member and team requires members', () => {
  assert.throws(() => normalizePublicRegistration({ ...input, kind: 'individual', members: ['A', 'B'] }));
  assert.throws(() => normalizePublicRegistration({ ...input, members: [] }));
});
