'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),html=fs.readFileSync(path.join(root,'index.html'),'utf8'),css=fs.readFileSync(path.join(root,'hub-overview-h141.css'),'utf8'),deploy=fs.readFileSync(path.join(root,'..','.github/workflows/topkey-firebase-production-deploy.yml'),'utf8');
assert.match(html,/hub-overview-h141\.css\?v=h141-20261229/);assert.match(html,/class="hub-overview-frame"/);assert.match(html,/class="hub-overview-metrics"/);
for(const t of ['>08</span>','>07</span>','>01</span>','font-size:38px!important','min-height:158px!important','grid-template-columns:repeat(4,minmax(0,1fr))!important','grid-template-columns:repeat(2,minmax(0,1fr))!important'])assert(css.includes(t),'Missing H141 visual contract: '+t);
assert(deploy.includes('cp topkey/hub-overview-h141.css "$CLEAN_V12_PUBLIC/hub-overview-h141.css"'));assert(deploy.includes('hub-overview-h141.css?v=h141-20261229'));assert(deploy.includes('live-hub-overview-h141.css'));
console.log('PASS H141: enlarged sport icons, desktop sport tile backgrounds and compact system overview frame with verified Firebase asset overlay');
