'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const config = JSON.parse(fs.readFileSync(path.join(__dirname, '../firebase.json'), 'utf8'));
const ignores = config.hosting.ignore;
assert.ok(ignores.includes('H*_*.json'), 'root-level H-prefixed audit reports remain excluded from Hosting');
assert.ok(!ignores.includes('**/H*_*.json'), 'do not exclude nested runtime JSON assets by basename');
assert.ok(fs.existsSync(path.join(__dirname, '../i18n/H115_TRANSLATIONS.json')), 'H115 translation JSON exists');
assert.ok(fs.existsSync(path.join(__dirname, '../i18n/H111_TRANSLATIONS.json')), 'H111 translation JSON exists');
console.log('PASS: root-level H reports remain excluded while nested i18n translations are publishable.');
