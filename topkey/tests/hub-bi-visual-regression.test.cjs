'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'hub-design-v12.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'vn-clean-ui.js'), 'utf8');
const tokens = JSON.parse(fs.readFileSync(path.join(root, 'hub-design-v12.tokens.json'), 'utf8'));
const sports = ['football', 'badminton', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking'];

assert.match(html, /body class="[^"]*tk-bi-hub[^"]*"/);
assert.match(html, /hub-design-v12\.css\?v=/);
assert.doesNotMatch(html, /vn-clean-ui\.css\?v=/, 'Hub must not load the competing global Clean UI theme');
assert.doesNotMatch(html, /vn-national-theme\.js/, 'Hub must not load duplicate focus-toggle scripts');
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
  '--hub-bg: #eef2f5',
  '--hub-surface: #ffffff',
  '--hub-text: #202b36',
  '--hub-secondary: #435363',
  '--hub-accent: #b83232',
  '.tk-bi-hero',
  '.tk-bi-section-heading',
  '#topkey-sports',
  'grid-template-columns: repeat(2, minmax(0, 1fr))',
  '@media (max-width: 700px)'
]) {
  assert.ok(css.includes(token), 'V12 neutral workspace theme is missing token or layout rule: ' + token);
}
assert.ok(css.includes('.testlab-panel') && css.includes('#testlab-run'), 'Test Lab must use the same component system');
assert.ok(css.includes('prefers-reduced-motion'), 'Hub must respect reduced motion');
assert.ok(js.includes('tk-vn-focus-toggle'), 'Focus-mode control must remain wired');
assert.ok(js.includes('aria-expanded'), 'Focus-mode control must expose its expanded state');
assert.equal(tokens.color.tokens.find(x => x.name === 'hub-bg')?.value.dark, '#eef2f5');

console.log('TOPKEY Hub V12 Unslop visual contract: navy shell, bright neutral workspace, seven sport links, shared runtime, readable tokens and responsive grid verified.');
