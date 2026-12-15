'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..', '..');
const source = fs.readFileSync(path.join(root, 'topkey/topkey-platform-core.js'), 'utf8');
const laneArg = process.argv.find(value => value.startsWith('--lane='));
const lanesArg = process.argv.find(value => value.startsWith('--lanes='));
const lane = laneArg ? Number(laneArg.split('=')[1]) : 0;
const lanes = lanesArg ? Number(lanesArg.split('=')[1]) : 1;
assert.ok(Number.isInteger(lane) && lane >= 0 && lane < lanes, 'lane must be within the configured matrix');
assert.ok(Number.isInteger(lanes) && lanes > 0 && lanes <= 32, 'lanes must be between 1 and 32');

const window = {addEventListener() {}, location: {search: '', pathname: '/'}};
const context = {
  window, console, URLSearchParams, Object, Promise, Date, String, Number, Math,
  Array, Map, Set, Error, JSON, RegExp, encodeURIComponent, decodeURIComponent,
  setTimeout, clearTimeout
};
vm.runInNewContext(source, context, {filename: 'topkey-platform-core.js'});
const policy = window.TopkeyPlatform?.policy;
assert.ok(policy, 'the real shared TOPKEY platform policy must load');

const sports = ['badminton', 'football', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking'];
const roles = ['ADMIN', 'BTC', 'UMPIRE', 'VIEWER', 'LIVE_ONLY', 'UNKNOWN'];
const scopes = ['', ...sports, 'cau long', 'cầu lông', '🏸 cau long', 'not-a-sport'];
const states = [
  {name: 'active', profile: {active: true}},
  {name: 'inactive', profile: {active: false}},
  {name: 'disabled', profile: {disabled: true}},
  {name: 'locked', profile: {locked: true}},
  {name: 'disabled-flag', profile: {enabled: false}},
  {name: 'suspended', profile: {status: 'SUSPENDED'}}
];
const aliases = new Map([['cau long', 'badminton'], ['cầu lông', 'badminton'], ['🏸 cau long', 'badminton']]);
const expectedTabs = {
  ADMIN: ['overview','control','teams','schedule','umpire','live','finance','announcements','audit','health','settings'],
  BTC: ['overview','control','teams','schedule','umpire','live','finance','announcements','audit','health','settings'],
  UMPIRE: ['overview','control','umpire','live','health'],
  VIEWER: ['overview','schedule','live'],
  LIVE_ONLY: ['live']
};
const cases = [];
for (const sport of sports) {
  for (const role of roles) {
    for (const scope of scopes) {
      for (const state of states) cases.push({sport, role, scope, state});
    }
  }
}
const assigned = cases.filter((_, index) => index % lanes === lane);
let checked = 0;
for (const item of assigned) {
  const profile = {...item.state.profile, role: item.role};
  if (item.scope) profile.sportScope = item.scope;
  const blocked = item.state.name !== 'active';
  const normalizedRole = item.role === 'UNKNOWN' ? 'VIEWER' : item.role;
  const normalizedScope = aliases.get(item.scope) || item.scope;
  const expected = blocked ? false :
    normalizedRole === 'ADMIN' ? true :
    normalizedRole === 'BTC' ? Boolean(normalizedScope) && normalizedScope === item.sport :
    !normalizedScope || normalizedScope === item.sport;
  assert.equal(policy.canAccess(profile, item.sport), expected,
    'access mismatch: ' + JSON.stringify({...item, expected}));
  assert.equal(policy.isBlocked(profile), blocked,
    'blocked-state mismatch: ' + JSON.stringify(item));
  checked++;
}
for (const [role, tabs] of Object.entries(expectedTabs)) {
  assert.deepEqual(Array.from(policy.tabs(role)), tabs, role + ' tab contract');
  for (const tab of new Set([...tabs, 'unknown-tab'])) {
    assert.equal(policy.canTab(role, tab), tabs.includes(tab), role + ' tab ' + tab);
  }
}
assert.equal(policy.normalizeRole('UNKNOWN'), 'VIEWER');
assert.equal(policy.normalizeSport('Cầu lông'), 'badminton');
assert.equal(policy.normalizeSport('🏸 cau long'), 'badminton');
console.log('PASS lane ' + lane + '/' + lanes + ': ' + checked + ' of ' + cases.length +
  ' real-code sport × role × scope × account-state cases; shared tab and alias contracts verified.');
