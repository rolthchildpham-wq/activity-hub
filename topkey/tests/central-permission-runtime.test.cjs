'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

test('architecture documents have clean EOF for release diff checks', () => {
  for (const name of ['TOPKEY-HUB-REBUILD-CENTRAL-PERMISSIONS.md', 'TOPKEY-HUB-FEATURE-INVENTORY-2026-12-14.md', 'TOPKEY-TEST-ADMIN-SETUP.md']) {
    const doc = fs.readFileSync(path.resolve(root, '..', 'docs', 'architecture', name), 'utf8');
    assert.equal(doc, doc.trimEnd() + '\n', name + ' must end with exactly one newline');
  }
});

test('test emulator bootstrap is inert off localhost and requires an explicit local flag', () => {
  const source = fs.readFileSync(path.join(root, 'topkey-test-emulator-boot.js'), 'utf8');
  const remote = { window: {}, location: { hostname: 'topkey-activity-management.web.app', search: '?topkey-emulator=1' }, URLSearchParams };
  vm.runInNewContext(source, remote);
  assert.equal(remote.window.__TOPKEY_TEST_EMULATOR_REQUESTED, undefined);
  const local = { window: {}, location: { hostname: '127.0.0.1', search: '?topkey-emulator=1' }, URLSearchParams };
  vm.runInNewContext(source, local);
  assert.equal(local.window.__TOPKEY_TEST_EMULATOR_REQUESTED, true);
  assert.equal(local.window.__TOPKEY_POLICY_ENVIRONMENT, undefined, 'environment is not trusted before Firebase project verification');
  assert.equal(typeof local.window.__TOPKEY_CONNECT_TEST_EMULATORS, 'function');
});

test('emulator bootstrap fails closed when a production Firebase app was initialized first', () => {
  const app = { options: { projectId: 'topkey-badminton' } };
  const firebase = { apps: [app], app: () => app, initializeApp: () => { throw new Error('must not initialize'); } };
  const sandbox = {
    window: { firebase }, firebase,
    location: { hostname: 'localhost', search: '?topkey-emulator=1' },
    URLSearchParams, console: { error() {} }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'topkey-test-emulator-boot.js'), 'utf8'), sandbox);
  assert.equal(sandbox.window.__TOPKEY_TEST_EMULATOR_BLOCKED, true);
  assert.equal(sandbox.window.__TOPKEY_TEST_EMULATOR_REQUESTED, false);
  assert.equal(sandbox.window.__TOPKEY_POLICY_ENVIRONMENT, undefined);
});

test('emulator bootstrap enables emulator policy only after verifying demo project and connecting services', () => {
  const app = { options: { projectId: 'demo-topkey-test' } };
  const connected = [];
  const firebase = {
    apps: [app], app: () => app,
    initializeApp: () => { throw new Error('unexpected new default app'); },
    database: target => ({ useEmulator: (host, port) => connected.push(['database', target, host, port]) }),
    auth: target => ({ useEmulator: (url, options) => connected.push(['auth', target, url, options]) })
  };
  const sandbox = {
    window: { firebase }, firebase,
    location: { hostname: '127.0.0.1', search: '?topkey-emulator=1' },
    URLSearchParams, console: { error() {} }
  };
  vm.runInNewContext(fs.readFileSync(path.join(root, 'topkey-test-emulator-boot.js'), 'utf8'), sandbox);
  assert.equal(sandbox.window.__TOPKEY_POLICY_ENVIRONMENT, 'emulator');
  assert.equal(sandbox.window.__TOPKEY_TEST_EMULATOR_BLOCKED, false);
  assert.equal(connected.length, 2);
  const secondary = { options: { projectId: 'demo-topkey-test' } };
  assert.equal(sandbox.window.__TOPKEY_CONNECT_TEST_EMULATORS_FOR_APP(secondary), true);
  assert.equal(connected.length, 4);
});

test('System Admin refuses emulator test-user creation unless default Auth and Database are both demo project', () => {
  const source = fs.readFileSync(path.join(root, 'system-admin.js'), 'utf8');
  assert.match(source, /defaultApp\.options\?\.projectId!=='demo-topkey-test'/);
  assert.match(source, /db\?\.app\?\.options\?\.projectId!=='demo-topkey-test'/);
  assert.match(source, /__TOPKEY_TEST_EMULATOR_BLOCKED===true/);
});

test('localhost emulator bootstrap is wired before Hub, System Admin and VNext Firebase startup', () => {
  const hub = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const admin = fs.readFileSync(path.join(root, 'system-admin.html'), 'utf8');
  const vnext = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
  assert.match(hub, /topkey-test-emulator-boot\.js/);
  assert.match(admin, /topkey-test-emulator-boot\.js/);
  assert.ok(vnext.indexOf('topkey-test-emulator-boot.js') < vnext.indexOf('topkey-platform-core.js'));
});

test('test admin setup script refuses production and requires local emulator credentials', () => {
  const setup = fs.readFileSync(path.resolve(root, '..', 'scripts', 'setup-topkey-test-admin.mjs'), 'utf8');
  assert.match(setup, /FIREBASE_AUTH_EMULATOR_HOST/);
  assert.match(setup, /FIREBASE_DATABASE_EMULATOR_HOST/);
  assert.match(setup, /projectId\.startsWith\('demo-'\)/);
  assert.match(setup, /TOPKEY_TEST_ADMIN_PASSWORD/);
  assert.match(setup, /environment: 'emulator'/);
  assert.match(setup, /productionChanged: false/);
});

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
  assert.ok(app.includes('requireAction(resource,action)'));
  const extraGuards = [
    "exportTeamsCSV(){if(!this.requireAction('participants','export'))return;",
    "async importMatchesCSV(file,input){if(!this.requireAction('schedule','create'))return;",
    "async importBackup(file){if(!this.requireAction('restore','restore'))return;",
    "async advanceFinance(id){if(!this.requireAction('finance','approve'))return;",
    "async exportFinanceZip(){if(!this.requireAction('finance','export'))return;",
    "async applyStream(){\n if(!this.requireAction('live','edit'))return;",
    "async stopLive(){if(!this.requireAction('live','edit'))return;",
    "async comment(text){if(!this.requireAction('live','edit'))return;",
    "async seedIfEmpty(){if(await T.Data.read('courts'))return;if(!this.requireAction('venues','create')||!this.requireAction('sportSettings','edit'))return;",
    "async ensureSchema(){try{const meta=await T.Data.read('meta');if(!meta&&T.Auth?.canAction?.('sportSettings','edit'))await"
  ];
  for (const snippet of extraGuards) assert.ok(app.includes(snippet), 'source missing guard: ' + snippet);
});

test('System Admin discloses the RTDB accessPolicy enforcement gap', () => {
  const html = fs.readFileSync(path.join(root, 'system-admin.html'), 'utf8');
  assert.ok(html.includes('Firebase Realtime Database Rules vẫn dùng quyền module/role cũ'));
  assert.ok(html.includes('chưa đọc'));
  assert.ok(html.includes('accessPolicy'));
});

test('served H97 bundle contains the same central permission guards as VNext source', () => {
  const bundle = fs.readFileSync(path.join(root, 'sports/vnext/h97-vnext.bundle.js'), 'utf8');
  const html = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sports/vnext/sw.js'), 'utf8');
  assert.ok(html.includes('h97-vnext.bundle.js'));
  for (const required of [
    'requireAction(resource,action)',
    "participants','create'",
    "participants','export'",
    "schedule','create'",
    "restore','restore'",
    "finance','approve'",
    "finance','export'",
    "live','edit'",
    "sportSettings','edit'"
  ]) assert.ok(bundle.includes(required), 'served bundle missing ' + required);
  assert.ok(sw.includes('central-permission-policy.js'));
  assert.ok(sw.includes('topkey-test-emulator-boot.js'));
});

test('late-loaded VNext mutation extensions honor centralized permission actions', () => {
  const read = name => fs.readFileSync(path.join(root, 'sports/vnext/src', name), 'utf8');
  const scheduleDate = read('schedule-date-h134.js');
  const scheduleDelete = read('schedule-delete-h138.js');
  const liveState = read('live-state-h143.js');
  const livePublisher = read('live-publisher-h154.js');
  const rosterCsv = read('roster-csv-recovery.js');
  const volleyballAudit = read('volleyball-roster-registration-audit.js');
  assert.ok(scheduleDate.includes('canAction?.("schedule","edit")'));
  assert.ok(scheduleDelete.includes("canAction?.('schedule','delete')"));
  assert.ok(liveState.includes("if(!this.requireAction?.('live','edit'))return;"));
  assert.ok(livePublisher.includes("if(select.value==='WEBRTC'&&!this.requireAction?.('live','edit'))return;"));
  assert.ok(rosterCsv.includes("if(!App.requireAction?.('participants','create'))return;"));
  assert.ok(volleyballAudit.includes("T?.Auth?.canAction?.('participants','edit')===true"));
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
