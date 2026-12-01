'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { applyRegistrationSecretProvision, applyTenantPublicRegistration, applyAllRegistrationSecretMigrations } = require('./registration-secret-policy.cjs');

const tenant = {
  members: { admin: { active: true, role: 'admin' }, organizer: { active: true, role: 'organizer' }, viewer: { active: true, role: 'viewer' } },
  events: {
    legacy: { id: 'legacy', module: 'badminton', status: 'active', competitionOps: { version: 1, sport: 'badminton', registrationToken: 'LEGACY123456', rules: { publicRegistration: true }, registrations: [], audit: [] } },
    fresh: { id: 'fresh', module: 'badminton', status: 'active', competitionOps: { version: 1, sport: 'badminton', rules: { publicRegistration: true }, registrations: [], audit: [] } }
  }
};

test('migrates legacy token into tenant secret and removes it from event atomically', () => {
  const next = applyRegistrationSecretProvision(tenant, 'admin', 'legacy');
  assert.equal(next.registrationSecrets.legacy.token, 'LEGACY123456');
  assert.equal(next.events.legacy.competitionOps.registrationToken, undefined);
  assert.equal(tenant.events.legacy.competitionOps.registrationToken, 'LEGACY123456');
});

test('creates strong token once and reuses it for subsequent provisioning', () => {
  let generated = 0;
  const create = () => { generated++; return 'GENERATED123456'; };
  const first = applyRegistrationSecretProvision(tenant, 'organizer', 'fresh', create);
  const second = applyRegistrationSecretProvision(first, 'organizer', 'fresh', create);
  assert.equal(first.registrationSecrets.fresh.token, 'GENERATED123456');
  assert.equal(second.registrationSecrets.fresh.token, 'GENERATED123456');
  assert.equal(generated, 1);
});

test('only active admin and organizer may provision registration secrets', () => {
  assert.throws(() => applyRegistrationSecretProvision(tenant, 'viewer', 'legacy'), /TENANT_PERMISSION_REVOKED/);
  assert.throws(() => applyRegistrationSecretProvision(tenant, 'missing', 'legacy'), /TENANT_PERMISSION_REVOKED/);
  assert.throws(() => applyRegistrationSecretProvision(tenant, 'admin', 'missing'), /EVENT_NOT_FOUND/);
});

test('tenant-wide migration removes legacy token fields across events and leaves modern events unchanged', () => {
  const modern = { id: 'modern', module: 'badminton', status: 'active', competitionOps: { version: 1, sport: 'badminton', rules: {}, registrations: [] } };
  const mixed = { ...tenant, events: { ...tenant.events, modern } };
  const next = applyAllRegistrationSecretMigrations(mixed, 'admin');
  assert.equal(next.events.legacy.competitionOps.registrationToken, undefined);
  assert.equal(next.registrationSecrets.legacy.token, 'LEGACY123456');
  assert.equal(next.events.fresh.competitionOps.registrationToken, undefined);
  assert.equal(next.registrationSecrets.fresh, undefined);
  assert.equal(next.events.modern, modern);
  assert.throws(() => applyAllRegistrationSecretMigrations(mixed, 'viewer'), /TENANT_PERMISSION_REVOKED/);
});

test('public registration uses secret path, preserves capacity policy and strips legacy token', () => {
  const provisioned = applyRegistrationSecretProvision(tenant, 'admin', 'legacy');
  const input = { eventId: 'legacy', token: 'LEGACY123456', kind: 'team', name: 'Team Alpha', contact: 'captain@example.com', members: ['Player One'] };
  const next = applyTenantPublicRegistration(provisioned, input, { id: 'r1', code: 'REG-ABC123', createdAt: '2026-12-01T00:00:00.000Z' });
  assert.equal(next.events.legacy.competitionOps.registrations[0].id, 'r1');
  assert.equal(next.events.legacy.competitionOps.registrationToken, undefined);
  assert.equal(next.registrationSecrets.legacy.token, 'LEGACY123456');
  assert.throws(() => applyTenantPublicRegistration(provisioned, { ...input, token: 'WRONG123456' }, {}), /INVALID_TOKEN/);
});

test('public registration lazily migrates a legacy event token', () => {
  const input = { eventId: 'legacy', token: 'LEGACY123456', kind: 'team', name: 'Team Alpha', contact: 'captain@example.com', members: ['Player One'] };
  const next = applyTenantPublicRegistration(tenant, input, { id: 'r2', code: 'REG-DEF456', createdAt: '2026-12-01T00:00:00.000Z' });
  assert.equal(next.registrationSecrets.legacy.token, 'LEGACY123456');
  assert.equal(next.events.legacy.competitionOps.registrationToken, undefined);
});
