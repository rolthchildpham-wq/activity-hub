'use strict';
const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const {spawn} = require('node:child_process');

const serverPath = path.join(__dirname, 'vnext-static-test-server.mjs');
const profiles = ['minimal', 'sport', 'schedule', 'live', 'runtime', 'i18n', 'navigation', 'dashboard', 'all', 'all-minus-runtime', 'all-minus-sport', 'all-minus-schedule', 'all-minus-live', 'all-minus-i18n', 'all-minus-navigation', 'all-minus-dashboard'];
const required = [
  'firebase-app-compat.js',
  'firebase-auth-compat.js',
  'firebase-database-compat.js',
  'topkey-firebase-identity.js',
  'topkey-platform-core.js',
  'topkey-shared-auth.js',
  'h108-auth-guard.js'
];

async function freePort() {
  const server = net.createServer();
  await new Promise((resolve, reject) => {
    server.once('error', reject);
    server.listen(0, '127.0.0.1', resolve);
  });
  const port = server.address().port;
  await new Promise(resolve => server.close(resolve));
  return port;
}

async function waitForServer(url, child) {
  for (let attempt = 0; attempt < 60; attempt++) {
    if (child.exitCode !== null) throw new Error('diagnostic server exited before becoming ready');
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {}
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  throw new Error('diagnostic server did not become ready');
}

(async () => {
  const port = await freePort();
  const origin = 'http://127.0.0.1:' + port;
  const child = spawn(process.execPath, [serverPath], {
    env: {...process.env, PORT: String(port)},
    stdio: ['ignore', 'ignore', 'pipe']
  });
  let stderr = '';
  child.stderr.on('data', chunk => { stderr += chunk.toString(); });
  try {
    await waitForServer(origin + '/', child);
    for (const profile of profiles) {
      const url = origin + '/sports/vnext/index.html?sport=football&__qa_profile=' + profile;
      const response = await fetch(url);
      assert.equal(response.status, 200, profile + ' diagnostic response');
      assert.equal(response.headers.get('x-topkey-qa-profile'), profile);
      const html = await response.text();
      for (const asset of required) {
        assert.ok(html.includes(asset), profile + ' profile stripped required auth boot asset: ' + asset);
      }
      const excludedAssets = {
        'all-minus-runtime': ['runtime-contract.js', 'production-loader.js', 'qrcode.min.js'],
        'all-minus-sport': ['sport-identities-h132.js', 'testlab-preboot122-hotfix.js', 'runtime-lifecycle.js', 'webrtc-client-h154.js'],
        'all-minus-schedule': ['schedule-date-h134.js', 'schedule-delete-h138.js', 'roster-csv-recovery.js', 'volleyball-roster-registration-audit.js', 'schedule-format-h139.js'],
        'all-minus-live': ['live-state-h143.js', 'commentary-pronunciation-h152.js', 'smart-commentary-h153.js', 'live-publisher-h154.js', 'live-studio-h144.js', 'live-two-scroll-h155.js', 'fullscreen-referee-h156.js', 'youtube-live-h157.js', 'commentary-audio-h160.js', 'score-audio-auto-h162.js', 'twitch-mobile-live-h161.js', 'webrtc-client-h154.js'],
        'all-minus-i18n': ['topkey-dynamic-i18n.js'],
        'all-minus-navigation': ['navigation-h146.js'],
        'all-minus-dashboard': ['sport-dashboard-h201.js', 'dashboard-truth-h202.js']
      };
      for (const asset of excludedAssets[profile] || []) {
        assert.ok(!html.includes(asset), profile + ' profile unexpectedly retained excluded script: ' + asset);
      }
      const profileAssets = {
        runtime: ['runtime-contract.js', 'production-loader.js', 'qrcode.min.js'],
        i18n: ['topkey-dynamic-i18n.js'],
        navigation: ['navigation-h146.js'],
        dashboard: ['sport-dashboard-h201.js', 'dashboard-truth-h202.js']
      };
      for (const asset of profileAssets[profile] || []) {
        assert.ok(html.includes(asset), profile + ' profile stripped isolated script: ' + asset);
      }
      assert.ok(html.includes('window.TopkeyPlatform.startSport('), profile + ' profile stripped VNext boot entry');
      console.log('PASS profile ' + profile + ': Firebase SDK, identity adapter and shared VNext auth boot retained');
    }
    const production = await fetch(origin + '/sports/vnext/index.html');
    assert.equal(production.status, 200);
    assert.equal(production.headers.get('x-topkey-qa-profile'), null,
      'diagnostic profile transform must never apply to production-shaped requests');
    const productionHtml = await production.text();
    for (const asset of required) assert.ok(productionHtml.includes(asset), 'production response missing ' + asset);
    console.log('PASS production-shaped VNext response is not transformed');
  } catch (error) {
    if (stderr) process.stderr.write(stderr);
    throw error;
  } finally {
    child.kill('SIGTERM');
  }
})().catch(error => {
  process.stderr.write((error && error.stack) || String(error));
  process.exitCode = 1;
});
