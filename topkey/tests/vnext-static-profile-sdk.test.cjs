'use strict';
const assert = require('node:assert/strict');
const net = require('node:net');
const path = require('node:path');
const {spawn} = require('node:child_process');

const serverPath = path.join(__dirname, 'vnext-static-test-server.mjs');
const profiles = ['minimal', 'sport', 'schedule', 'live', 'runtime', 'i18n', 'navigation', 'dashboard', 'all'];
const required = [
  'firebase-app-compat.js',
  'firebase-auth-compat.js',
  'firebase-database-compat.js',
  'topkey-firebase-identity.js',
  'topkey-platform-core.js',
  'topkey-hub-guard-core.js',
  'hub-entry-guard.js',
  'topkey-shared-auth.js',
  'runtime-contract.js',
  'production-loader.js',
  'vnext-vlog-auth.js'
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
      const profileAssets = {
        runtime: ['runtime-contract.js', 'production-loader.js', 'qrcode.min.js'],
        i18n: ['topkey-dynamic-i18n.js'],
        navigation: ['navigation-h146.js'],
        dashboard: ['sport-dashboard-h201.js', 'dashboard-truth-h202.js']
      };
      for (const asset of profileAssets[profile] || []) {
        assert.ok(html.includes(asset), profile + ' profile stripped isolated script: ' + asset);
      }
      assert.ok(html.includes('vnext-vlog-auth.js?v=vlog-auth-mobileparallel-20261224'), profile + ' profile stripped VLog-style VNext adapter');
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
