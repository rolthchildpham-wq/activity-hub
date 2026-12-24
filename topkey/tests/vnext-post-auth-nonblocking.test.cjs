'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

(async () => {
const root = process.cwd();
const source = fs.readFileSync(root + '/topkey/sports/vnext/src/upgrade9.js', 'utf8');
const bundle = fs.readFileSync(root + '/topkey/sports/vnext/h97-vnext.bundle.js', 'utf8');
const index = fs.readFileSync(root + '/topkey/sports/vnext/index.html', 'utf8');
const sw = fs.readFileSync(root + '/topkey/sports/vnext/sw.js', 'utf8');

assert.ok(source.includes('Promise.resolve(this.afterLogin()).catch'),'post-auth rendering failures must be caught without blocking login');
const afterMatch = source.match(/async afterLogin\(\)\{([\s\S]*?)\},\n renderAll\(/);
assert.ok(afterMatch, 'VNext post-auth hook exists');
const afterLogin = vm.runInNewContext('(async function(){' + afterMatch[1] + '})', {
  console: {warn() {}}
});
const events = [];
const app = {
  renderAll() { events.push('render'); },
  applyPermissionsDom() { events.push('permissions'); },
  ensureRegistrationToken() { events.push('registration'); return new Promise(() => {}); },
  loadArchives() { events.push('archives'); return new Promise(() => {}); },
  renderRegistrationQR() { events.push('qr'); }
};
const settled = await Promise.race([
  afterLogin.call(app).then(() => true),
  new Promise(resolve => setTimeout(() => resolve(false), 40))
]);
assert.equal(settled, true, 'ADMIN workspace hydration must not wait for registration token writes or archive reads');
await Promise.resolve();
await Promise.resolve();
assert.deepEqual(events, ['render', 'permissions', 'registration', 'archives'],
  'render the authorized workspace first, then start optional post-auth tasks');

const ensureMatch = source.match(/async ensureRegistrationToken\(\)\{([\s\S]*?)\},\n randomToken\(/);
assert.ok(ensureMatch, 'registration token initializer exists');
function makeEnsure(config, readError = null) {
  const writes = [];
  const reads = [];
  const state = {config: {title: 'local default'}};
  const T = {
    Auth: {role: () => 'ADMIN'},
    Data: {
      db: {},
      async read(path) {
        reads.push(path);
        if (readError) throw readError;
        return config;
      },
      async queueSet(...args) { writes.push(args); }
    }
  };
  const sandbox = {T, App: {state}, S: {name: 'Bóng đá'}, Date, Promise};
  const fn = vm.runInNewContext('(async function(){' + ensureMatch[1] + '})', sandbox);
  return {fn, writes, reads, state};
}

const existing = makeEnsure({
  title: 'Giải hiện tại',
  registration: {title: 'Đăng ký hiện tại', token: 'KEEP-THIS-TOKEN', enabled: false, deadline: '2027-01-01'}
});
await existing.fn.call({randomToken: () => 'MUST-NOT-REPLACE'});
assert.deepEqual(existing.reads, ['config'], 'read persisted tournament config before deciding whether to create a token');
assert.equal(existing.writes.length, 0, 'existing registration token must never be overwritten during login');
assert.equal(existing.state.config.registration.token, 'KEEP-THIS-TOKEN');
assert.equal(existing.state.config.registration.enabled, false);

const missing = makeEnsure({
  title: 'Giải hiện tại',
  registration: {title: 'Đăng ký hiện tại', enabled: false, deadline: '2027-01-01'}
});
await missing.fn.call({randomToken: () => 'NEW-TOKEN'});
assert.equal(missing.writes.length, 1, 'create a token only after confirming the persisted config has none');
assert.equal(missing.writes[0][0], 'config/registration');
assert.equal(missing.writes[0][1].token, 'NEW-TOKEN');
assert.equal(missing.writes[0][1].title, 'Đăng ký hiện tại');
assert.equal(missing.writes[0][1].enabled, false);
assert.equal(missing.state.config.registration.token, 'NEW-TOKEN');

const denied = makeEnsure(null, new Error('permission-denied'));
await assert.rejects(denied.fn.call({randomToken: () => 'SHOULD-NOT-WRITE'}), /permission-denied/);
assert.equal(denied.writes.length, 0, 'a failed config read must not trigger a speculative write');

const marker = '/* H97 module src/upgrade9.js */\n';
const start = bundle.indexOf(marker);
assert.notEqual(start, -1, 'compiled VNext bundle contains upgrade9 source');
const next = bundle.indexOf('\n/* H97 module ', start + marker.length);
const bundledModule = bundle.slice(start + marker.length, next < 0 ? bundle.length : next)
  .replace(/\n;\s*$/, '').trim();
assert.equal(bundledModule, source.trim(), 'compiled bundle must exactly match upgrade9 source');

const cacheTag = 'vnext-modules-20261224-mobileparallel1';
const asset = 'vnext-domain-loader.js?v=' + cacheTag;
const adapter = fs.readFileSync(root + '/topkey/sports/vnext/vnext-vlog-auth.js', 'utf8');
assert.ok(adapter.includes(asset), 'VLog auth adapter must request the cache-busted domain bundle');
assert.ok(sw.includes(asset), 'VNext service-worker shell must precache the cache-busted modular domain loader');
assert.ok(sw.includes("'./vnext-vlog-auth.js?v=vlog-auth-mobileparallel-20261224'"), 'VNext service-worker shell must precache the shared VLog auth adapter');
assert.ok(sw.includes("const CACHE='topkey-vnext-modules-20261224-mobileparallel1-shell'"), 'VNext service-worker cache key must invalidate the legacy login shell');
assert.ok(!sw.includes('h108-auth-guard.js'), 'service worker must not cache the legacy VNext login handler');
assert.ok(!sw.includes('h97-vnext.bundle.js?v=vlog-auth-mobileparallel-20261224'), 'service worker must not serve the legacy H97 bundle to the modular auth path');
assert.ok(sw.includes("'../../topkey-hub-guard-core.js?v=u122h123-20261111'"), 'service worker must cache the Hub ticket guard core');
assert.ok(sw.includes("'./hub-entry-guard.js?v=u122h123-20261111'"), 'service worker must cache the Hub entry guard');
assert.ok(sw.includes("'./runtime-contract.js?v=shared-vnext-20261209'"), 'service worker must cache the release contract');
assert.ok(sw.includes("'./production-loader.js?v=shared-vnext-20261209'"), 'service worker must cache optional feature loading');

console.log('PASS: VNext post-auth tasks are nonblocking, registration data is preserved, and the compiled bundle is cache-busted.');
})().catch(error => { console.error(error); process.exitCode = 1; });
