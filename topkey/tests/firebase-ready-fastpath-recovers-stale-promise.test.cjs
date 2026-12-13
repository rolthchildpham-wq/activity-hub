'use strict';
// Regression guard for shared Firebase boot recovery across VNext sports; deploy remains blocked until all exact-commit gates pass; visual QA and auth QA run concurrently; preview channel deployment is exact-commit gated; desktop and mobile UI checks use independent viewport sizes; candidate branch runs both MCP gates on push; sport, schedule, and live bundles are isolated independently; preview gate now waits only on both required MCP audits and executes local policy tests; visual audit dismisses first-visit language selector and records exact mobile grid styles; mobile compact-sports specificity is covered by a CSS regression assertion.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.resolve(__dirname, '../topkey-platform-core.js'), 'utf8');
const window = {
  addEventListener() {},
  location: {search: '', pathname: '/sports/vnext/index.html'},
  firebase: {
    apps: [],
    initializeApp() { this.apps.push({name: '[DEFAULT]'}); }
  }
};
const document = {
  scripts: [],
  head: {append() {}},
  createElement() { return {dataset: {}, setAttribute() {}, remove() {}}; }
};
const context = {
  window, document, console, URLSearchParams, Object, Promise, Date, String,
  Number, Math, Array, Map, Set, Error, JSON, RegExp, encodeURIComponent,
  decodeURIComponent, setTimeout, clearTimeout
};
vm.runInNewContext(source, context, {filename: 'topkey-platform-core.js'});

(async () => {
  const config = {apiKey: 'test', databaseURL: 'https://example.invalid'};
  const stale = window.TopkeyPlatform.loadFirebase(config, {
    loadScript: () => new Promise(() => {})
  });
  assert.equal(window.TopkeyPlatform.state.firebasePromise != null, true,
    'first SDK attempt should be represented by a shared pending promise');

  // Simulate Firebase SDKs becoming available after an earlier loader attempt
  // has left its shared promise pending (e.g. an already-loaded static script).
  window.firebase.auth = () => ({});
  window.firebase.database = () => ({});
  const recovered = window.TopkeyPlatform.loadFirebase(config);
  const outcome = await Promise.race([
    recovered.then(() => 'resolved'),
    new Promise(resolve => setTimeout(() => resolve('pending'), 40))
  ]);
  assert.equal(outcome, 'resolved',
    'ready Firebase globals must supersede a stale pending loader promise');

  // The recovered fast path must also remain the shared promise for later callers.
  assert.equal(await window.TopkeyPlatform.loadFirebase(config).then(() => true), true);
  void stale;
  console.log('PASS: already-ready Firebase SDK globals recover VNext from a stale pending loader promise.');
})().catch(error => {
  process.stderr.write((error && error.stack) || String(error));
  process.exitCode = 1;
});
