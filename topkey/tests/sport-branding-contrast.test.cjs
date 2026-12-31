'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const read = p => fs.readFileSync(path.join(root, p), 'utf8');

const hub = read('index.html');
const hubCss = read('ui-system/overrides-scoped.css');
const vnext = read('sports/vnext/index.html');
const vnextCss = read('sports/vnext/ui-system/overrides-scoped.css');
const darkTheme = read('sports/vnext/dark-theme-h204.css');
const workflow = fs.readFileSync(path.resolve(root, '../.github/workflows/topkey-firebase-production-deploy.yml'), 'utf8');

assert(hub.includes('hub-clean-light-h139.css?v=h139-20261229'));
assert(hub.includes('ui-system/overrides-scoped.css?v=contrast-20261230-r1'));
assert(hub.indexOf('ui-system/overrides-scoped.css?v=contrast-20261230-r1') > hub.indexOf('hub-clean-light-h139.css'));
assert(hubCss.includes('--tk-uipro-text: #17212f;'));
assert(hubCss.includes('--tk-uipro-muted: #475569;'));
assert(hubCss.includes('grid-template-columns: repeat(4, minmax(0, 1fr)) !important;'));
assert(hubCss.includes('grid-template-columns: repeat(2, minmax(0, 1fr)) !important;'));
assert(hubCss.includes(':focus-visible'));
assert(hubCss.includes('prefers-reduced-motion: reduce'));

assert(vnext.includes('ui-clean-h138.css?v=h138-clean-ui-20261228'));
assert(vnext.includes('ui-system/overrides-scoped.css?v=contrast-20261230-r1'));
assert(vnext.includes('dark-theme-h204.css?v=h205-design-system-20261231'));
assert(vnext.includes('sport-identities-h132.js?v=h205-outline-20261231'));
assert(vnext.indexOf('dark-theme-h204.css?v=h205-design-system-20261231') > vnext.indexOf('ui-system/overrides-scoped.css'));
assert(darkTheme.includes('--surface:#f4f6f8'));
assert(darkTheme.includes('--text-primary:#172533'));
assert(darkTheme.includes('--text-secondary:#5b6875'));
assert(darkTheme.includes('--accent:#a32632'));
assert(darkTheme.includes('color-scheme:light'));
assert(darkTheme.includes('backdrop-filter:blur(12px)'));
assert(darkTheme.includes('box-shadow:none'));
assert(darkTheme.includes('.tk-outline-icon'));
assert(darkTheme.includes('body :is(input,select,textarea'));
assert(vnext.indexOf('ui-system/overrides-scoped.css?v=contrast-20261230-r1') > vnext.indexOf('ui-clean-h138.css'));
assert(vnext.includes("get('sport')||'football'"));
for (const key of ['badminton','football','volleyball','running','handmade','shuttle','cooking']) {
  assert(vnext.includes(key + ":{label:"), 'Missing sport brand mapping: ' + key);
}
assert(vnext.includes("document.title='TOPKEY '+meta.label+' VNEXT 2026'"));
assert(vnext.includes("n.textContent='TOPKEY '+m.label+' VNEXT'"));
assert(vnext.includes('id="login-form"'));
assert(vnext.includes('firebase-auth-compat.js'));
assert(vnext.includes('topkey-shared-auth.js'));
assert(vnextCss.includes('.tk9-podium'));
assert(vnextCss.includes('color:#f8fafc!important'));
assert(vnextCss.includes('color:#0f172a!important'));
const sportIdentity = read('sports/vnext/sport-identities-h132.js');
assert(sportIdentity.includes('24px'));
assert(darkTheme.includes('stroke-width:1.5'));
assert(darkTheme.includes('stroke-linecap:round'));
assert(darkTheme.includes('stroke-linejoin:round'));
assert(sportIdentity.includes('Extended_Pictographic'));
assert(sportIdentity.includes('NodeFilter.SHOW_TEXT'));
assert(workflow.includes('node --check topkey/sports/vnext/sport-identities-h132.js'));
assert(workflow.includes('node --check "$FINAL_PUBLIC/sports/vnext/sport-identities-h132.js"'));

for (const token of [
  '# Keep the approved ZIP as the sport-workspace and data baseline.',
  '# Deploy the reviewed main-branch Hub shell so production cannot remain on stale ZIP HTML.',
  'cp topkey/index.html "$FINAL_PUBLIC/index.html"',
  'for asset in hub-design-v12.css hub-clean-light-h139.css; do',
  'for asset in executive-sport-insights.js collapsible-panels-h141.js vn-clean-ui.js; do',
  'cp topkey/sports/vnext/dark-theme-h204.css "$FINAL_PUBLIC/sports/vnext/dark-theme-h204.css"',
  'dark-theme-h204.css?v=h205-design-system-20261231',
  'sport-identities-h132.js?v=h205-outline-20261231',
  'cp topkey/sports/vnext/sport-identities-h132.js "$FINAL_PUBLIC/sports/vnext/sport-identities-h132.js"',
  'grep -Fq \'sport-identities-h132.js?v=h205-outline-20261231\' "$FINAL_PUBLIC/sports/vnext/index.html"',
  'grep -Fq \'dark-theme-h204.css?v=h205-design-system-20261231\' "$RUNNER_TEMP/live-vnext-index.html"',
  'grep -Fq \'sport-identities-h132.js?v=h205-outline-20261231\' "$RUNNER_TEMP/live-vnext-index.html"',
  'sports/vnext/dark-theme-h204.css sports/vnext/sport-identities-h132.js; do',
  'test -s "$FINAL_PUBLIC/sports/vnext/dark-theme-h204.css"',
  'for asset in upgrade53.js hub-compact-h130.js hub-layout94.js hub-auth-flow.js release-runtime.js release-coordinator.js release.json sw.js club-planning.js topkey-dynamic-i18n.js; do',
  'cp topkey/ui-system/overrides-scoped.css "$FINAL_PUBLIC/ui-system/overrides-scoped.css"',
  'node topkey/tests/sport-branding-contrast.test.cjs',
  'node --check "$FINAL_PUBLIC/sw.js"',
  'node --check "$FINAL_PUBLIC/club-planning.js"',
  'node --check "$FINAL_PUBLIC/topkey-dynamic-i18n.js"',
  '"https://topkey-activity-management.web.app/sports/vnext/index.html?sport=badminton&release=$GITHUB_SHA"',
  'firebase deploy --only hosting --project topkey-activity-management'
]) assert(workflow.includes(token), 'Deploy workflow missing: ' + token);

for (const token of [
  'cp topkey/sports/vnext/index.html "$FINAL_PUBLIC/sports/vnext/index.html"',
  'cp topkey/sports/vnext/ui-system/overrides-scoped.css "$FINAL_PUBLIC/sports/vnext/ui-system/overrides-scoped.css"',
  "'tk132-sport-prepaint'",
  "'tk132-login-brand'",
  "'tk132-app-brand'"
]) assert(!workflow.includes(token), 'ZIP-owned UI must not be replaced by repository overlay: ' + token);

assert(!/firebase deploy --only (database|firestore|storage)/.test(workflow));
console.log('PASS: Hub/VNext contrast, compact Hub spacing, sport query branding, Firebase auth preservation and Hosting-only deployment contract.');
