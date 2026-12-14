'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const policy = require('../central-permission-policy.js');

const profile = (overrides = {}) => ({
  uid: 'uid-test-1',
  email: 'bacph.eng@gmail.com',
  role: 'TEST_ADMIN',
  active: true,
  accessPolicy: { grants: [] },
  ...overrides
});
const request = (overrides = {}) => ({
  uid: 'uid-test-1',
  profile: profile(),
  environment: 'test',
  sportKey: 'football',
  resource: 'participants',
  action: 'view',
  ...overrides
});
const grant = (overrides = {}) => ({
  effect: 'allow',
  environment: 'test',
  sportKey: 'football',
  resource: 'participants',
  actions: ['view'],
  ...overrides
});

test('fails closed when UID does not match the profile or profile is inactive', () => {
  assert.equal(policy.evaluate(request({ uid: 'different-uid' })).allowed, false);
  assert.equal(policy.evaluate(request({ profile: profile({ active: false }) })).allowed, false);
  assert.equal(policy.evaluate(request({ profile: profile({ disabled: true }) })).allowed, false);
});

test('fails closed for locked, blocked and suspended profile states', () => {
  for (const patch of [{ locked: true }, { enabled: false }, { isActive: false }, { status: 'SUSPENDED' }, { status: 'BLOCKED' }]) {
    assert.equal(policy.evaluate(request({ profile: profile(patch) })).allowed, false);
  }
});

test('fails closed for missing or unknown environment and incomplete request', () => {
  assert.equal(policy.evaluate(request({ environment: '' })).allowed, false);
  assert.equal(policy.evaluate(request({ environment: 'preview' })).allowed, false);
  assert.equal(policy.evaluate(request({ action: '' })).allowed, false);
});

test('requires an explicit exact environment, sport, resource and action grant in test', () => {
  const p = profile({ accessPolicy: { grants: [grant()] } });
  assert.equal(policy.evaluate(request({ profile: p })).allowed, true);
  assert.equal(policy.evaluate(request({ profile: p, sportKey: 'badminton' })).allowed, false);
  assert.equal(policy.evaluate(request({ profile: p, resource: 'finance' })).allowed, false);
  assert.equal(policy.evaluate(request({ profile: p, action: 'edit' })).allowed, false);
  assert.equal(policy.evaluate(request({ profile: p, environment: 'production' })).allowed, false);
});

test('configured policy denies every ungranted resource by default', () => {
  const p = profile({ accessPolicy: { grants: [grant({ resource: 'schedule' })] } });
  assert.equal(policy.evaluate(request({ profile: p, resource: 'finance' })).allowed, false);
});

test('explicit deny overrides a matching allow', () => {
  const p = profile({ accessPolicy: { grants: [
    grant(),
    grant({ effect: 'deny' })
  ] } });
  const result = policy.evaluate(request({ profile: p }));
  assert.equal(result.allowed, false);
  assert.equal(result.reason, 'explicit-deny');
});

test('role preset grants are scoped and cannot cross sports', () => {
  const result = policy.evaluate(request({
    rolePolicies: { TEST_ADMIN: { grants: [grant({ sportKey: 'volleyball' })] } }
  }));
  assert.equal(result.allowed, false);
  const allowed = policy.evaluate(request({
    sportKey: 'volleyball',
    rolePolicies: { TEST_ADMIN: { grants: [grant({ sportKey: 'volleyball' })] } }
  }));
  assert.equal(allowed.allowed, true);
});

test('view does not imply export for a finance-scoped legacy role', () => {
  const btc = profile({
    role: 'BTC',
    sportScopes: ['football'],
    permissions: { modules: { finance: 'view' }, details: {} }
  });
  assert.equal(policy.evaluate(request({ profile: btc, environment: 'production', resource: 'finance', action: 'view' })).allowed, true);
  assert.equal(policy.evaluate(request({ profile: btc, environment: 'production', resource: 'finance', action: 'export' })).allowed, false);
});

test('legacy permission compatibility is sport-scoped and production-only', () => {
  const legacy = profile({
    role: 'BTC',
    sportScopes: ['football'],
    permissions: { modules: { teams: 'edit' }, details: {} }
  });
  assert.equal(policy.evaluate(request({ profile: legacy, environment: 'production', action: 'edit' })).allowed, true);
  assert.equal(policy.evaluate(request({ profile: legacy, environment: 'production', sportKey: 'badminton', action: 'edit' })).allowed, false);
  assert.equal(policy.evaluate(request({ profile: legacy, environment: 'test', action: 'edit' })).allowed, false);
});

test('explicit deny can restrict a legacy ADMIN permission decision', () => {
  const admin = profile({
    role: 'ADMIN',
    accessPolicy: { grants: [grant({ effect: 'deny', environment: 'production' })] }
  });
  assert.equal(policy.evaluate(request({ profile: admin, environment: 'production' })).allowed, false);
});

test('test-only ADMIN grants never authorize production', () => {
  const admin = profile({
    role: 'ADMIN',
    accessPolicy: { grants: [grant({ environment: 'test' })] }
  });
  assert.equal(policy.evaluate(request({ profile: admin, environment: 'test' })).allowed, true);
  assert.equal(policy.evaluate(request({ profile: admin, environment: 'production' })).allowed, false);
});

test('legacy ADMIN compatibility does not grant a test-environment bypass', () => {
  const admin = profile({ role: 'ADMIN' });
  assert.equal(policy.evaluate(request({ profile: admin, environment: 'production', sportKey: '' })).allowed, true);
  assert.equal(policy.evaluate(request({ profile: admin, environment: 'test', sportKey: '' })).allowed, false);
});

test('email alone never grants access and all seven canonical sport keys are explicit', () => {
  const noUid = profile({ uid: '' });
  assert.equal(policy.evaluate(request({ profile: noUid })).allowed, false);
  assert.deepEqual([...policy.sportKeys], [
    'football', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking', 'badminton'
  ]);
  assert.equal(policy.evaluate(request({ sportKey: 'vlog' })).allowed, false);
});
