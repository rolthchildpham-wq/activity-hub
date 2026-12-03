'use strict';
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');

const root = path.resolve(__dirname, '..');
const hubHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const vnextHtml = fs.readFileSync(path.join(root, 'sports/vnext/index.html'), 'utf8');
const layout = fs.readFileSync(path.join(root, 'hub-layout94.js'), 'utf8');
const hubCss = fs.readFileSync(path.join(root, 'canva-ui-system.css'), 'utf8');
const rules = JSON.parse(fs.readFileSync(path.join(root, 'firebase.database.rules.json'), 'utf8'));
const bundle = fs.readFileSync(path.join(root, 'sports/vnext/h97-vnext.bundle.js'), 'utf8');
const formA11y = fs.readFileSync(path.join(root, 'sports/vnext/form-accessibility-runtime-h253.js'), 'utf8');

const iconTags = hubHtml.match(/<link\b[^>]*>/gi) || [];
const iconTag = iconTags.find(tag => tag.includes('rel="icon"') || tag.includes("rel='icon'"));
assert.ok(iconTag, 'Hub document must declare a browser favicon, not only an apple-touch-icon');
const iconPath = iconTag.match(/href=["']([^"']+)["']/i)?.[1]?.split('?')[0].replace(/^\.\//, '');
assert.ok(iconPath, 'Favicon link must have a local href');
assert.ok(fs.existsSync(path.join(root, iconPath)), 'Hub favicon asset must exist: ' + iconPath);

const authStart = vnextHtml.indexOf('<form id="login-form"');
const authEnd = vnextHtml.indexOf('</form>', authStart);
const authForm = authStart >= 0 && authEnd >= 0 ? vnextHtml.slice(authStart, authEnd + 7) : '';
assert.ok(authForm, 'VNext login form must exist');
for (const [id, label, name, autocomplete] of [
  ['login-email', 'Email', 'email', 'username'],
  ['login-password', 'Mật khẩu', 'password', 'current-password']
]) {
  assert.ok(authForm.includes('<label for="' + id + '">' + label + '</label>'), label + ' must have an explicitly associated label');
  assert.ok(authForm.includes('<input id="' + id + '" name="' + name + '"'), label + ' input must have a stable id and name');
  assert.ok(authForm.includes('autocomplete="' + autocomplete + '"'), label + ' input must retain its correct autocomplete purpose');
}
assert.ok(vnextHtml.includes('form-accessibility-runtime-h253.js'), 'Dynamic form-label association runtime must load on every sport workspace');
assert.ok(vnextHtml.includes('autocomplete="new-password"'), 'New account passwords must use new-password autocomplete');
assert.ok(vnextHtml.includes('aria-label="Tìm theo tên hoặc mã"'), 'Search input without visible label must expose an accessible name');
assert.ok(vnextHtml.includes('aria-labelledby="confirm-title"'), 'Confirmation input must use its visible dialog title as its accessible name');
assert.ok(vnextHtml.includes('<h2 id="confirm-title">Xác nhận</h2>'), 'Confirmation dialog title must provide a non-empty accessible name');

const appearanceRules = rules.rules.topkey_badminton_vnext_2026.associationDashboard['.read'];
assert.ok(appearanceRules.includes("role').val() === 'ADMIN'"), 'Appearance reads remain ADMIN-only or explicit system-admin permission');
for (const permission of ['permissions/modules/systemAdmin','permissions/details/systemAdmin:access']) assert.ok(appearanceRules.includes(permission), 'Expected Firebase read permission missing: ' + permission);
assert.ok(layout.includes('onAuthStateChanged'), 'Appearance must wait for Firebase auth state');
assert.ok(layout.includes('users/' + '$' + '{user.uid}'), 'Appearance must inspect the caller\'s own user profile before reading admin-only data');
assert.ok(layout.includes('canReadHubAppearance'), 'Appearance read must be gated by the same system-admin permission model');
assert.ok(layout.includes("String(profile.role||'')")&&!layout.includes("String(profile.role||'').toUpperCase()"), 'Client-side permission precheck must match Firebase exact role semantics');
assert.ok(layout.includes('associationDashboard/hubAppearance'), 'Appearance path must remain unchanged');
assert.ok(!layout.includes("cards.classList.add('compact-sports')"), 'Hub must not automatically collapse sport cards and hide their descriptions or open links');
assert.ok(layout.includes("localStorage.getItem(HEADER_KEY)==='1'"), 'Mobile Hub header must stay expanded by default; collapse only when explicitly saved');
assert.ok(!hubCss.includes('#topkey-sports .sport p,body.tk-bi-hub #topkey-sports .sport .badge,body.tk-bi-hub #topkey-sports .sport .open{display:none!important}'), 'Sport card descriptions, labels and open actions must remain visible');
assert.ok(hubCss.includes('body.tk-bi-hub .sport .open{display:inline-flex'), 'Sport cards must retain a visible open action');

assert.ok(formA11y.includes('MutationObserver'), 'Dynamic fields must be observed after insertion');
assert.ok(formA11y.includes('labels[0].htmlFor=id'), 'Unassociated labels must be linked to a unique control id');
assert.ok(formA11y.includes("querySelectorAll('.field')"), 'Only known field wrappers should be auto-associated');
for (const [id,label] of [
  ['tk76-files','Chọn hình ảnh đính kèm báo cáo'],
  ['tk76-final-title','Tiêu đề mục hình ảnh cuối báo cáo'],
  ['tk79-files','Chọn hình ảnh đính kèm báo cáo'],
  ['tk79-lang','Ngôn ngữ báo cáo'],
  ['tk79-final-title','Tiêu đề mục hình ảnh cuối báo cáo'],
  ['tk88j-code-count','Số lượng mã giám khảo cần tạo']
]) assert.ok(formA11y.includes("'" + id + "':'" + label + "'"), 'Dynamic control must receive a meaningful accessible name: ' + id);
assert.ok(formA11y.includes("rosterNames[key]"), 'Dynamically rendered roster controls must have names derived from their data-r purpose');
assert.ok(formA11y.includes("control.setAttribute('aria-label',label)"), 'Dynamic controls outside standard .field wrappers must be named');
assert.ok(formA11y.includes('node.querySelectorAll(CONTROL_SELECTOR)'), 'Mutation observer must scan dynamically inserted controls, not only .field wrappers');
assert.ok(formA11y.includes('function nearbyContext(control)'), 'Dynamically generated controls must inherit a meaningful label from their nearest field or section context');
assert.ok(formA11y.includes("const kind=control.tagName==='SELECT'"), 'Controls without author labels must receive a contextual fallback name rather than remain inaccessible');
assert.ok(bundle.includes('tk9-security-password-form') && bundle.includes('tk9-unlock-form'), 'Both firewall password fields must belong to real forms');
assert.ok(bundle.includes('autocomplete="new-password"') && bundle.includes('autocomplete="current-password"'), 'Firewall password autocomplete purposes must be explicit');
assert.ok(!bundle.includes('<summary><span class="tk9-perm-head"><span>\${esc(def.label)}</span><select data-perm-module'), 'Module selector must not be nested inside summary');
assert.ok(!bundle.includes('<summary><span class="tk9-perm-head"><span>🔗 Liên kết & Chia sẻ</span><select'), 'Public-links selector must not be nested inside summary');
assert.ok(!bundle.includes('<summary><span class="tk9-perm-head"><span>📊 Dashboard lãnh đạo</span><select'), 'Executive-dashboard selector must not be nested inside summary');
console.log('H253 favicon, Firebase authorization, dynamic form labels, password forms and summary semantics contracts passed.');
