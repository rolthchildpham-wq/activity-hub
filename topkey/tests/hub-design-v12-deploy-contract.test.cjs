'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const workflow=fs.readFileSync(path.resolve(__dirname,'../../.github/workflows/topkey-firebase-production-deploy.yml'),'utf8');
const required=[
  '- "topkey/index.html"',
  '- "topkey/hub-design-v12.css"',
  'cp topkey/index.html "$CLEAN_V12_PUBLIC/index.html"',
  'cp topkey/hub-design-v12.css "$CLEAN_V12_PUBLIC/hub-design-v12.css"',
  "grep -q 'hub-design-v12.css?v=v12-navy-unslop-20261225'",
  'node topkey/tests/hub-design-v12-tokens.test.cjs',
  'cmp "$CLEAN_V12_PUBLIC/index.html"',
  'cmp "$CLEAN_V12_PUBLIC/hub-design-v12.css"',
  'firebase deploy --only hosting'
];
for(const token of required)assert(workflow.includes(token),'Production deploy contract missing: '+token);
assert(!/firebase deploy --only (database|firestore|storage)/.test(workflow),'Production design release must deploy Hosting only');
console.log('PASS TOPKEY V12 deployment overlays reviewed Hub HTML/CSS and verifies both production files; Hosting-only');
