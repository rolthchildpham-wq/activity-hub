'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('production MCP gate diagnoses contrast script execution separately from HTTP availability', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '../../.github/workflows/topkey-chrome-devtools-mcp.yml'), 'utf8');
  assert.match(workflow, /H252 runtime not loaded on live EdgeOne: /);
  for (const field of ['scriptPresent', 'scriptSrc', 'resource', 'appShell', 'loginVisible', 'runtimeKeys']) {
    assert.ok(workflow.includes(field), 'diagnostic must capture ' + field);
  }
});

test('production Test Lab gate defers only when the real login gate blocks protected modules', () => {
  const workflow = fs.readFileSync(path.join(__dirname, '../../.github/workflows/topkey-chrome-devtools-mcp.yml'), 'utf8');
  assert.match(workflow, /status:"DEFERRED_AUTH_REQUIRED"/);
  assert.match(workflow, /Production Test Lab requires an authenticated admin session/);
  assert.match(workflow, /NO_AUTH_BYPASS/);
  assert.match(workflow, /Production VNext core unavailable outside the expected login gate/);
});
