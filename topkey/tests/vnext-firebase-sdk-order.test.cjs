'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const vnext = fs.readFileSync(path.join(root, 'topkey/sports/vnext/index.html'), 'utf8');
const vlog = fs.readFileSync(path.join(root, 'topkey/sports/diy-vlog/index.html'), 'utf8');
const adapter = fs.readFileSync(path.join(root, 'topkey/sports/vnext/vnext-vlog-auth.js'), 'utf8');
const vnextHead = vnext.slice(0, vnext.indexOf('</head>'));
const externalScripts=[...vnext.matchAll(/<script\\b[^>]*\\bsrc=["'][^"']+["'][^>]*>/gi)].map(match=>match[0]);
assert.ok(externalScripts.length>=30,'VNext should keep its complete external script inventory');
assert.ok(externalScripts.every(tag=>/\\bdefer\\b/.test(tag)||/\\basync\\b/.test(tag)),
  'all external VNext scripts must be non-parser-blocking while preserving document order');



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
const adapterPosition = vnext.indexOf('./vnext-vlog-auth.js?v=vlog-auth-mobileparallel-20261224');
assert.ok(adapterPosition > identityPosition,
  'VNext must start the shared VLog auth adapter only after Firebase identity is available');
assert.ok(adapter.includes('await T.Auth.login(email,password)'),
  'VNext login must delegate to the same verified AuthService.login path as VLog');
assert.ok(!vnext.includes('h108-auth-guard.js'), 'legacy VNext login handler must not load');
assert.ok(vnext.includes('topkey-hub-guard-core.js') && vnext.includes('hub-entry-guard.js'), 'Hub entry ticket guard must remain on the VNext route');
assert.ok(vnext.includes('runtime-contract.js') && vnext.includes('production-loader.js'), 'shared runtime contract and optional feature loader must remain');
assert.ok(!vnext.includes('TopkeyPlatform.startSport('), 'legacy VNext platform startup must not race the VLog adapter');
const configPosition = vnext.indexOf('./src/config.js?v=shared-vnext-20261209');
const runtimeContractPosition = vnext.indexOf('./runtime-contract.js?v=shared-vnext-20261209');
const productionLoaderPosition = vnext.indexOf('./production-loader.js?v=shared-vnext-20261209');
assert.ok(configPosition < runtimeContractPosition && runtimeContractPosition < productionLoaderPosition && productionLoaderPosition < adapterPosition,
  'VNext runtime contract and feature loader must initialize before the VLog auth adapter');

console.log('PASS: VNext loads the same Firebase compat SDK sequence as the working VLog before shared platform/auth startup.');
