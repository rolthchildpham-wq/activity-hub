'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const vnext = fs.readFileSync(path.join(root, 'topkey/sports/vnext/index.html'), 'utf8');
const vlog = fs.readFileSync(path.join(root, 'topkey/sports/diy-vlog/index.html'), 'utf8');
const vnextHead = vnext.slice(0, vnext.indexOf('</head>'));


const sdk = [
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js',
  'https://www.gstatic.com/firebasejs/9.23.0/firebase-database-compat.js'
];
const positions = sdk.map(src => vnextHead.indexOf(src));
assert.ok(positions.every(position => position >= 0),
  'VNext must load Firebase App, Auth and Database SDKs in the document head before starting the shared platform');
assert.ok(positions[0] < positions[1] && positions[1] < positions[2],
  'VNext Firebase compat SDKs must load in dependency order: app → auth → database');

const platformPosition = vnextHead.indexOf('../../topkey-platform-core.js');
assert.ok(platformPosition > positions[2],
  'Firebase SDKs must be ready before TOPKEY platform bootstrap runs');
for (const src of sdk) {
  assert.equal(vnext.split(src).length - 1, 1, 'VNext must include exactly one SDK script tag: ' + src);
}
const vlogPositions = sdk.map(src => vlog.indexOf(src));
assert.ok(vlogPositions.every(position => position >= 0) &&
  vlogPositions[0] < vlogPositions[1] && vlogPositions[1] < vlogPositions[2],
  'VLog reference must retain the working Firebase SDK dependency order');
const vlogInitPosition = vlog.indexOf('firebase.initializeApp(cfg)');
assert.ok(vlogInitPosition > vlogPositions[2],
  'VLog initializes Firebase only after its App, Auth and Database SDKs load');
const identityPosition = vnextHead.indexOf('../../topkey-firebase-identity.js');
assert.ok(identityPosition > positions[2],
  'Shared Firebase identity adapter must load after the SDKs');
assert.ok(vnext.includes('window.TopkeyPlatform.startSport('),
  'All VNext sports must keep the shared platform startup path');
assert.ok(vnext.includes('window.__TOPKEY_SPORT_BOOT=controller.ready'),
  'VNext must keep the same login-shell readiness contract');

console.log('PASS: VNext loads the same Firebase compat SDK sequence as the working VLog before shared platform/auth startup.');
