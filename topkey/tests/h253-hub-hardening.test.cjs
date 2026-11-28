'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const hubHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const vnextHtml = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
const layout = fs.readFileSync(path.join(root, 'hub-layout94.js'), 'utf8');
const rules = JSON.parse(fs.readFileSync(path.join(root, 'firebase.database.rules.json'), 'utf8'));

const iconTags = hubHtml.match(/<link\\b[^>]*>/gi) || [];
const iconTag = iconTags.find(tag => /\\brel=["']icon["']/i.test(tag));
assert.ok(iconTag, 'Hub document must declare a browser favicon, not only an apple-touch-icon');
const iconPath = iconTag.match(/\\bhref=["']([^"']+)["']/i)?.[1]?.split('?')[0].replace(/^\\.\\//, '');
assert.ok(iconPath, 'Favicon link must have a local href');
assert.ok(fs.existsSync(path.join(root, iconPath)), 'Hub favicon asset must exist: ' + iconPath);

const authForm = vnextHtml.match(/<form id="login-form"[\\s\\S]*?<\\/form>/)?.[0] || '';
assert.ok(authForm, 'VNext login form must exist');
for (const [id, label, name, autocomplete] of [
  ['login-email', 'Email', 'email', 'username'],
  ['login-password', 'Mật khẩu', 'password', 'current-password']
]) {
  assert.ok(authForm.includes('<label for="' + id + '">' + label + '</label>'), label + ' must have an explicitly associated label');
  assert.ok(authForm.includes('<input id="' + id + '" name="' + name + '"'), label + ' input must have a stable id and name');
  assert.ok(authForm.includes('autocomplete="' + autocomplete + '"'), label + ' input must retain its correct autocomplete purpose');
}

const appearanceRules = rules.rules.topkey_badminton_vnext_2026.associationDashboard['.read'];
assert.match(appearanceRules, /role').val\\(\\) === 'ADMIN'/, 'Appearance reads remain ADMIN-only or explicit system-admin permission');
for (const permission of [
  'permissions/modules/systemAdmin',
  'permissions/details/systemAdmin:access'
]) assert.ok(appearanceRules.includes(permission), 'Expected Firebase read permission missing: ' + permission);
assert.match(layout, /onAuthStateChanged/, 'Appearance must wait for Firebase auth state');
assert.match(layout, /users\\/\\$\\{user\\.uid\\}/, 'Appearance must inspect the caller\'s own user profile before reading admin-only data');
assert.match(layout, /canReadHubAppearance/, 'Appearance read must be gated by the same system-admin permission model');
assert.match(layout, /associationDashboard\\/hubAppearance/, 'Appearance path must remain unchanged');
console.log('H253 Hub favicon, Firebase appearance authorization and login accessibility contracts passed.');
