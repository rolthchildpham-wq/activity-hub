'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..', '..');
const workflow = fs.readFileSync(path.join(root, '.github/workflows/deploy-topkey-auth-fix.yml'), 'utf8');
const firebase = JSON.parse(fs.readFileSync(path.join(root, 'topkey/firebase.json'), 'utf8'));
const firebaserc = JSON.parse(fs.readFileSync(path.join(root, 'topkey/.firebaserc'), 'utf8'));

assert.equal(firebaserc.projects?.default, 'topkey-activity-management', 'deploy only to the approved Hosting project');
assert.equal(firebase.hosting?.public, '.', 'keep the existing Hosting root');
assert.ok(firebase.hosting?.ignore?.includes('**/tests/**'), 'test fixtures must not be published');

assert.ok(workflow.includes('firebase deploy --only hosting --project topkey-activity-management --non-interactive'),
  'deploy Hosting only to the existing target');
assert.ok(!/firebase deploy[^\n]*(?:database|storage|firestore)/i.test(workflow),
  'never deploy Database, Storage or Firestore rules from this workflow');

for (const trigger of [
  'topkey/index.html',
  'topkey/vn-clean-ui.css',
  'topkey/vn-clean-ui.js',
  'topkey/sports/vnext/index.html',
  'topkey/sports/vnext/vnext.bundle.css',
  'topkey/topkey-shared-auth.js',
  'topkey/topkey-firebase-identity.js'
]) {
  assert.ok(workflow.includes('"' + trigger + '"'), 'missing deploy trigger: ' + trigger);
}

for (const evidence of [
  'sports/vnext/index.html',
  'sport=badminton',
  'vn-clean-ui.css?deploy=',
  'vn-clean-ui.js?deploy=',
  '--vn-red',
  'vnext.bundle.css?deploy=',
  'Source: topkey/sport-dashboard-h201.css',
  'matching.length !== 1'
]) {
  assert.ok(workflow.includes(evidence), 'missing Clean v3 post-deploy evidence check: ' + evidence);
}

assert.ok(!workflow.includes('hub.bundle.css?v=hub-bundle-20261212'),
  'Hub deployment verification must not require the retired legacy stylesheet bundle');
assert.ok(!workflow.includes('vnext.bundle.css?v=vnext-bundle-20261212'),
  'VNext deployment verification must not pin an obsolete cache tag');

console.log('PASS: Firebase Hosting-only target, protected rules boundary, Clean v3 theme assets, VNext bundle and live routes are verified.');
