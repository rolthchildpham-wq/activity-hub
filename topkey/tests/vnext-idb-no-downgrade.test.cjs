'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('topkey/sports/vnext/src/idb.js', 'utf8');
const calls = [];
const existingDb = {
  version: 3,
  objectStoreNames: {contains: () => true},
  close() {}
};
const indexedDB = {
  open(name, version) {
    calls.push({name, version, argumentCount: arguments.length});
    const request = {result: existingDb};
    queueMicrotask(() => {
      if (version !== undefined && version < existingDb.version) {
        request.error = Object.assign(new Error('The requested version (1) is less than the existing version (3)'), {name: 'VersionError'});
        request.onerror?.();
      } else {
        request.onsuccess?.();
      }
    });
    return request;
  }
};
const window = {Topkey: {SPORT: {key: 'badminton'}}};
vm.runInNewContext(source, {window, indexedDB, setTimeout, clearTimeout, console, Promise});

(async () => {
  const db = await window.Topkey.idb.open();
  assert.equal(db.version, 3, 'VNext reuses the existing badminton IndexedDB version');
  assert.equal(calls.length, 1);
  assert.equal(calls[0].name, 'topkey_badminton_vnext');
  assert.equal(calls[0].argumentCount, 1, 'do not request a lower explicit IndexedDB version');
  assert.equal(calls[0].version, undefined);
  console.log('PASS: VNext IndexedDB opens existing version 3 without downgrade');
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
