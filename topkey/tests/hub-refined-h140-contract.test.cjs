'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'hub-refined-h140.css'),'utf8');
const workflow=fs.readFileSync(path.join(root,'..','.github/workflows/topkey-firebase-production-deploy.yml'),'utf8');
assert.match(html,/hub-clean-light-h139\.css\?v=h139-20261229/,'Keep the approved H139 base theme');
assert.match(html,/hub-refined-h140\.css\?v=h140-20261229/,'Load H140 after H139 so responsive overrides win');
assert.match(html,/hub-overview-h141\.css\?v=h141-20261229/,'Load H141 sport cards and overview frame after H140');
for(const token of [
  '--h140-page:#e9eef3','--h140-surface:#ffffff','--h140-soft:#f4f7fa',
  'width:calc(100% - 220px)!important','margin-left:220px!important',
  'max-width:none!important','grid-template-columns:repeat(4,minmax(0,1fr))!important',
  'grid-template-columns:repeat(3,minmax(0,1fr))!important',
  'grid-template-columns:repeat(2,minmax(0,1fr))!important',
  'flex:0 0 108px!important','font-size:clamp(17px,1.15vw,20px)!important',
  '.exec-footer-note{','display:none!important','prefers-reduced-motion:reduce'
]) assert(css.includes(token),'H140 responsive design contract missing: '+token);
assert(!/linear-gradient|radial-gradient/i.test(css),'Use balanced solid surfaces, not gradients');
assert(!/transition\s*:\s*all/i.test(css),'Avoid transition-all');
assert(workflow.includes('"topkey/hub-refined-h140.css"'),'Deploy workflow must trigger on H140 CSS');
assert(workflow.includes('cp topkey/hub-refined-h140.css "$CLEAN_V12_PUBLIC/hub-refined-h140.css"'),'Deploy workflow must overlay reviewed H140 CSS');
assert(workflow.includes("grep -q 'hub-refined-h140.css?v=h140-20261229'"),'Deploy workflow must verify H140 entry link');
assert(workflow.includes('hub-refined-h140.css?release=$GITHUB_SHA'),'Deploy workflow must fetch live H140 CSS');
assert(workflow.includes('cmp "$CLEAN_V12_PUBLIC/hub-refined-h140.css" "$RUNNER_TEMP/live-hub-refined-h140.css"'),'Deploy workflow must byte-compare H140 CSS');
assert(workflow.includes('node topkey/tests/hub-overview-h141-contract.test.cjs'),'Deploy workflow must run H141 visual contract');
console.log('PASS H140/H141: full-width desktop frame, larger sport icons, compact overview panel, 4/3/2 responsive grid and Hosting asset verification');
