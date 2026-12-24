'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'vn-clean-ui.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'vn-clean-ui.js'), 'utf8');
const sports = ['football', 'badminton', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking'];

assert.match(html, /body class="[^"]*tk-bi-hub[^"]*"/);
assert.match(html, /vn-clean-ui\.css\?v=vn-v3-20261224/);
assert.match(html, /vn-clean-ui\.js\?v=vn-v3-20261224/);
assert.match(html, /class="tk-bi-hero"/);
assert.match(html, /id="executive-dashboard"/);
assert.match(html, /id="topkey-sports"/);
assert.ok(html.includes('class="tk-architect-sidebar"'), 'Hub navigation shell must remain present');

for (const sport of sports) {
  assert.ok(html.includes('sport=' + sport) || html.includes('sports/' + sport + '/index.html'),
    'Missing sport navigation: ' + sport);
}
for (const dep of ['hub-auth-flow.js', 'executive-dashboard.js', 'hub-layout94.js', 'topkey-dynamic-i18n.js']) {
  assert.ok(html.includes(dep), 'Preserve runtime dependency ' + dep);
}

for (const token of [
  '--vn-red: #D62828',
  '--vn-navy: #0B2545',
  '--vn-gold: #F59E0B',
  'var(--vn-sidebar)',
  '.tk-bi-hero',
  '.tk-bi-section-heading',
  '#topkey-sports',
  'grid-template-columns: repeat(2, minmax(0, 1fr))',
  '@media (max-width: 768px)'
]) {
  assert.ok(css.includes(token), 'Clean v3 theme is missing required token or layout rule: ' + token);
}
assert.ok(js.includes('tk-vn-focus-toggle'), 'Clean v3 focus-mode control must be wired');
assert.ok(js.includes('aria-expanded'), 'Focus-mode control must expose its expanded state');
assert.ok(js.includes('prefers-reduced-motion') || html.includes('prefers-reduced-motion'),
  'Hub should retain a reduced-motion accessibility contract in its active UI styles or markup');

console.log('TOPKEY Hub Clean v3: seven sport links, shared runtime dependencies, red/navy/gold tokens, responsive grid and focus control verified.');
