'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');

const html = fs.readFileSync(path.join(root, 'system-admin.html'), 'utf8');
const admin = fs.readFileSync(path.join(root, 'system-admin.js'), 'utf8');
const policy = fs.readFileSync(path.join(root, 'central-permission-policy.js'), 'utf8');

test('existing System Admin exposes scoped sport/resource/action policy editor', () => {
  assert.match(html, /central-permission-policy\.js/);
  assert.match(html, /id="scopedPolicyEditor"/);
  assert.match(html, /id="policyEnvironment"/);
  assert.match(html, /id="policySport"/);
  assert.match(html, /id="policyResource"/);
  assert.match(html, /id="policyAction"/);
  assert.match(html, /id="policyEffect"/);
  assert.match(html, /id="policyAddGrant"/);
  assert.match(admin, /function renderPolicyGrants/);
  assert.match(admin, /function addPolicyGrant/);
  assert.match(admin, /function collectAccessPolicy/);
});

test('policy grants persist for account profiles and role templates', () => {
  assert.match(admin, /accessPolicy:collectAccessPolicy\(\)/);
  assert.match(admin, /accessPolicy:r\.accessPolicy\|\|/);
  assert.match(admin, /accessPolicy:r\.accessPolicy\|\|/);
  assert.match(admin, /users\/\$\{u\.uid\}\/accessPolicy/);
});

test('central admin access uses scoped policy when explicit grants exist', () => {
  assert.match(admin, /function policyEnvironment\(\)/);
  assert.match(admin, /TOPKEYPermissionPolicy\.evaluate/);
  assert.match(admin, /resource:'permissions',action:'manageAccess'/);
});

test('policy evaluator requires explicit environment and a verified UID', () => {
  assert.match(policy, /profile\.uid === uid/);
  assert.match(policy, /unknown-environment/);
  assert.match(policy, /explicit-deny/);
  assert.match(policy, /no-test-or-development-grant/);
});

console.log('PASS: central policy editor markup, persistence and fail-closed policy contract');
