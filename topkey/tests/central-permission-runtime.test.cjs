'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

test('shared platform honors every assigned sport scope without changing legacy single-sport profiles', () => {
  const source = fs.readFileSync(path.join(root, 'topkey-platform-core.js'), 'utf8');
  const sandbox = { window: {} };
  vm.runInNewContext(source, sandbox, { filename: 'topkey-platform-core.js' });
  const policy = sandbox.window.TopkeyPlatform.policy;
  const multi = { uid: 'u1', role: 'BTC', active: true, sportScopes: ['football', 'badminton'], sportScope: 'football' };
  assert.equal(policy.canAccess(multi, 'football'), true);
  assert.equal(policy.canAccess(multi, 'badminton'), true);
  assert.equal(policy.canAccess(multi, 'volleyball'), false);
  assert.deepEqual(Array.from(policy.normalizeScopes(multi)), ['football', 'badminton']);
  const legacy = { uid: 'u2', role: 'BTC', active: true, sportScope: 'badminton' };
  assert.equal(policy.canAccess(legacy, 'badminton'), true);
  assert.equal(policy.canAccess(legacy, 'football'), false);
  assert.equal(policy.canAccess({ ...multi, active: false }, 'football'), false);
});

test('core sport mutations are guarded by centralized action checks', () => {
  const app = fs.readFileSync(path.join(root, 'sports/vnext/src/app.js'), 'utf8');
  const guards = [
    /addTeam\(e\)\{e\.preventDefault\(\);if\(!this\.requireAction\('participants','create'\)\)return;/,
    /deleteTeam\(id\)\{if\(!this\.requireAction\('participants','delete'\)\)return;/,
    /approveRegistration\(id\)\{if\(!this\.requireAction\('registration','approve'\)\)return;/,
    /addMatch\(e\)\{e\.preventDefault\(\);if\(!this\.requireAction\('schedule','create'\)\)return;/,
    /addCourt\(e\)\{e\.preventDefault\(\);if\(!this\.requireAction\('venues','create'\)\)return;/,
    /score\(side,delta\)\{if\(!this\.requireAction\('results','score'\)\)return;/,
    /addFinance\(e\)\{e\.preventDefault\(\);if\(!this\.requireAction\('finance','create'\)\)return;/,
    /addAnnouncement\(e\)\{e\.preventDefault\(\);if\(!this\.requireAction\('announcements','create'\)\)return;/
  ];
  for (const pattern of guards) assert.match(app, pattern);
  assert.match(app, /requireAction\(resource,action\)/);
});

test('shared VNext auth loads the policy engine before runtime and uses scoped grants for tabs', () => {
  const html = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
  const auth = fs.readFileSync(path.join(root, 'topkey-shared-auth.js'), 'utf8');
  assert.ok(html.indexOf('central-permission-policy.js') < html.indexOf('topkey-platform-core.js'));
  assert.match(auth, /policyEnvironment\(\)/);
  assert.match(auth, /canAction\(resource,action,options=\{\}\)/);
  assert.match(auth, /this\.profile\?\.accessPolicy\?\.grants/);
  assert.match(auth, /accessPolicy:p\?\.accessPolicy\|\|\{\}/);
  assert.match(auth, /resources=\{overview:'dashboard'/);
});

console.log('PASS: shared VNext multi-sport scope and central policy integration');
