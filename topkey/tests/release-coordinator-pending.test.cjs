'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const coordinatorSource = fs.readFileSync(path.join(root, 'release-coordinator.js'), 'utf8');
const hubFlowSource = fs.readFileSync(path.join(root, 'hub-auth-flow.js'), 'utf8');
const BUILD = { cacheTag: 'release-test', version: '1.0', releaseId: 'TEST' };
function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}
function setup(fetchImpl) {
  const listeners = [];
  const values = new Map();
  const card = {
    dataset: {}, style: {}, title: '',
    getAttribute(name) { return name === 'href' ? './sports/vnext/index.html?sport=football' : ''; },
    setAttribute(name, value) { this[name] = value; },
    removeAttribute(name) { delete this[name]; }
  };
  const banner = {
    className: 'panel hidden', style: {}, innerHTML: '', children: [],
    classList: { add() { banner.className += ' hidden'; }, remove() { banner.className = banner.className.replace(' hidden', ''); } },
    append(node) { this.children.push(node); },
    scrollIntoView() {}
  };
  const main = { prepend() {} };
  const document = {
    readyState: 'complete',
    addEventListener(type, fn) { if (type === 'click') listeners.push(fn); },
    getElementById(id) { return id === 'topkey-release-health' ? banner : null; },
    createElement() { return { className: '', style: {}, textContent: '', setAttribute() {}, append() {} }; },
    querySelector(selector) { return selector === 'main.wrap' ? main : null; },
    querySelectorAll(selector) { return selector === 'a.sport' ? [card] : []; }
  };
  const location = { href: 'https://example.test/index.html', assigned: '', assign(url) { this.assigned = url; } };
  const sessionStorage = { setItem(k, v) { values.set(k, v); }, removeItem(k) { values.delete(k); }, getItem(k) { return values.get(k) || null; } };
  const window = { TopkeyRelease: BUILD, addEventListener() {} };
  const context = {
    window, document, location, sessionStorage, URL, URLSearchParams, Date, Math, Promise,
    AbortController, setTimeout, clearTimeout, fetch: fetchImpl,
    crypto: { randomUUID: () => 'test-ticket' }, console
  };
  vm.runInNewContext(coordinatorSource, context, { filename: 'release-coordinator.js' });
  vm.runInNewContext(hubFlowSource, context, { filename: 'hub-auth-flow.js' });
  return { card, banner, listeners, location, values, health: window.TopkeyReleaseHealth };
}
const manifest = { cacheTag: BUILD.cacheTag, version: BUILD.version };
function clickEvent(card) {
  return {
    prevented: false, immediateStopped: false,
    target: { closest(selector) { return selector === 'a.sport' ? card : null; } },
    preventDefault() { this.prevented = true; }, stopPropagation() {},
    stopImmediatePropagation() { this.immediateStopped = true; }
  };
}
(async () => {
  const requests = [];
  const pending = setup(url => {
    const item = deferred();
    requests.push({ url: String(url), ...item });
    return item.promise;
  });
  assert.equal(pending.health.state.status, 'CHECKING');
  assert.equal(pending.card.dataset.releaseBlocked, '0', 'links must remain available while release manifests are being checked');
  assert.match(pending.banner.innerHTML, /Đang kiểm tra/i, 'checking state must be described accurately');
  const event = clickEvent(pending.card);
  const flow = pending.listeners.map(listener => listener(event));
  assert.equal(event.prevented, true, 'Hub flow should accept the first click and wait for release readiness');
  assert.equal(event.immediateStopped, false, 'release coordinator must not swallow the first sport click while checking');
  assert.equal(pending.location.assigned, '', 'navigation waits until release verification completes');
  for (const request of requests) request.resolve({ ok: true, json: async () => manifest });
  await Promise.all(flow.filter(value => value && typeof value.then === 'function'));
  assert.equal(pending.health.state.status, 'OK');
  assert.equal(pending.card.dataset.releaseBlocked, '0');
  const target = new URL(pending.location.assigned);
  assert.equal(target.searchParams.get('entry'), 'hub');
  assert.equal(target.searchParams.get('sport'), 'football');
  assert.equal(target.searchParams.get('hubTicket'), 'test-ticket');
  assert.ok(pending.values.has('topkey_hub_session_v86'));

  const mismatch = setup(async url => ({ ok: true, json: async () => String(url).includes('sports/vnext') ? { ...manifest, cacheTag: 'stale' } : manifest }));
  await mismatch.health.ready;
  assert.equal(mismatch.health.state.status, 'MISMATCH');
  assert.equal(mismatch.card.dataset.releaseBlocked, '1', 'confirmed release mismatch must remain blocked');
  const blockedEvent = clickEvent(mismatch.card);
  mismatch.listeners[0](blockedEvent);
  assert.equal(blockedEvent.prevented, true);
  assert.equal(blockedEvent.immediateStopped, true, 'confirmed mismatch must stop navigation before ticket creation');
  assert.equal(mismatch.location.assigned, '');
  console.log('RELEASE_COORDINATOR_PENDING 3/3 PASS');
})().catch(error => { console.error(error); process.exitCode = 1; });
