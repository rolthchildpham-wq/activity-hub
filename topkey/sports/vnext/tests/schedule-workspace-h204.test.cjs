const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const css = fs.readFileSync(path.join(root, 'schedule-workspace-h204.css'), 'utf8');
const runtime = fs.readFileSync(path.join(root, 'src/dashboard-truth-h202.js'), 'utf8');
const bundle = fs.readFileSync(path.join(root, 'vnext.bundle.css'), 'utf8');

const required = [
  '#app-shell:not(.hidden) #page-schedule .scheduler-grid',
  'repeat(auto-fit, minmax(min(100%, 205px), 1fr))',
  '#app-shell:not(.hidden) #page-schedule .scheduler-rule-stack',
  'grid-template-columns: repeat(2, minmax(0, 1fr))',
  '@media (max-width: 900px)',
  '@media (max-width: 640px)',
  'focus-visible',
  'prefers-reduced-motion',
  'color-scheme: light'
];
for (const token of required) {
  if (!css.includes(token)) throw new Error('H204 stylesheet missing responsive/accessibility contract: ' + token);
}
if (!runtime.includes('vnext-bundle-20261224-schedule-h204')) {
  throw new Error('VNext runtime does not refresh the changed CSS bundle URL');
}
if (!runtime.includes('window.__TOPKEY_SCHEDULE_WORKSPACE_H204')) {
  throw new Error('H204 stylesheet cache-buster is not idempotent');
}
const marker = '/* Source: topkey/sports/vnext/schedule-workspace-h204.css */';
if (!bundle.includes(marker)) throw new Error('H204 stylesheet is not included in the served VNext bundle');
const bundledSource = bundle.slice(bundle.lastIndexOf(marker) + marker.length).trim();
if (bundledSource !== css.trim()) throw new Error('H204 source and bundled CSS differ');
for (const forbidden of ['firebase.database', 'queueSet(', 'Auth.login(', 'setRules(']) {
  if (css.includes(forbidden) || runtime.slice(runtime.indexOf('/* H204: rotate')).includes(forbidden)) {
    throw new Error('Presentation-only H204 change must not touch protected data/auth behavior: ' + forbidden);
  }
}
console.log('PASS: H204 source/bundle parity, responsive layout, focus, reduced motion and presentation-only cache refresh');
