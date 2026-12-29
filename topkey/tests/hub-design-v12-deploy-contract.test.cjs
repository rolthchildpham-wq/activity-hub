'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const workflow=fs.readFileSync(path.resolve(__dirname,'../../.github/workflows/topkey-firebase-production-deploy.yml'),'utf8');
const required=[
  '- "topkey/index.html"',
  '- "topkey/hub-design-v12.css"',
  '- "topkey/hub-clean-light-h139.css"',
  '- "topkey/upgrade53.js"',
  '- "topkey/hub-compact-h130.js"',
  '- "topkey/hub-layout94.js"',
  'cp topkey/index.html "$CLEAN_V12_PUBLIC/index.html"',
  'cp topkey/hub-design-v12.css "$CLEAN_V12_PUBLIC/hub-design-v12.css"',
  'cp topkey/hub-clean-light-h139.css "$CLEAN_V12_PUBLIC/hub-clean-light-h139.css"',
  'cp topkey/upgrade53.js "$CLEAN_V12_PUBLIC/upgrade53.js"',
  'cp topkey/hub-compact-h130.js "$CLEAN_V12_PUBLIC/hub-compact-h130.js"',
  'cp topkey/hub-layout94.js "$CLEAN_V12_PUBLIC/hub-layout94.js"',
  'node --check "$CLEAN_V12_PUBLIC/upgrade53.js"',
  'node --check "$CLEAN_V12_PUBLIC/hub-compact-h130.js"',
  'node --check "$CLEAN_V12_PUBLIC/hub-layout94.js"',
  "grep -q 'hub-design-v12.css?v=v12-navy-unslop-20261226-r4'",
  "grep -q 'hub-clean-light-h139.css?v=h139-20261229'",
  "grep -q 'upgrade53.js?v=v12-navy-unslop-20261226-r2'",
  "grep -q 'hub-compact-h130.js?v=v12-navy-unslop-20261226-r2'",
  "grep -q 'hub-layout94.js?v=v12-navy-unslop-20261226-r2'",
  'node topkey/tests/hub-design-v12-tokens.test.cjs',
  'cmp "$CLEAN_V12_PUBLIC/index.html"',
  'cmp "$CLEAN_V12_PUBLIC/hub-design-v12.css"',
  'cmp "$CLEAN_V12_PUBLIC/hub-clean-light-h139.css" "$RUNNER_TEMP/live-hub-clean-light-h139.css"',
  'for asset in upgrade53.js hub-compact-h130.js hub-layout94.js; do',
  'cmp "$CLEAN_V12_PUBLIC/$asset" "$RUNNER_TEMP/live-$asset"',
  'firebase deploy --only hosting'
];
for(const token of required)assert(workflow.includes(token),'Production deploy contract missing: '+token);
assert(!/firebase deploy --only (database|firestore|storage)/.test(workflow),'Production design release must deploy Hosting only');
console.log('PASS TOPKEY H139 deployment overlays reviewed Hub HTML/CSS and verifies production assets; Hosting-only');
