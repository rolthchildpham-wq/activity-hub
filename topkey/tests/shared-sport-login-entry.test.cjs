'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const hub = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const badmintonLegacy = fs.readFileSync(path.join(root, 'sports/badminton/index.html'), 'utf8');
const sharedEntry = './sports/vnext/index.html';

for (const sport of ['badminton', 'football', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking']) {
  assert.ok(hub.includes('href="' + sharedEntry + '?sport=' + sport), 'Hub must open ' + sport + ' through the single VNext entry');
}
assert.ok(hub.includes('href="./sports/diy-vlog/index.html"'), 'Vlog remains its own contest workspace');
assert.match(badmintonLegacy, /\.\.\/vnext\/index\.html/, 'Legacy Badminton URL must redirect into shared VNext');
assert.match(badmintonLegacy, /query\.set\(['"]sport['"],\s*['"]badminton['"]\)/, 'Legacy redirect must pin the badminton sport key');
assert.match(badmintonLegacy, /target\.search\s*=\s*query\.toString\(\)/, 'Legacy redirect must preserve existing query parameters');
assert.match(badmintonLegacy, /target\.hash\s*=\s*location\.hash/, 'Legacy redirect must preserve public-route hashes');
const legacyWorker = fs.readFileSync(path.join(root, 'sports/badminton/sw.js'), 'utf8');
assert.match(legacyWorker, /topkey-badminton-legacy-redirect-v1/, 'legacy worker cache must rotate away from the old app');
assert.doesNotMatch(legacyWorker, /topkey-shared-auth|h97-vnext|admin-core|firebase-auth-compat/i, 'legacy worker must never cache the old login stack');
assert.doesNotMatch(badmintonLegacy, /topkey-shared-auth|h97-vnext|firebase-auth-compat|login-form/i, 'Legacy page must not boot a second/old login stack');
console.log('PASS: all seven sports use the shared VNext entry; legacy Badminton URL redirects without losing query/hash; Vlog remains separate.');
