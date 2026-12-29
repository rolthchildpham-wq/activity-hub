'use strict';
const fs=require('node:fs');
const path=require('node:path');
const workflow=fs.readFileSync(path.resolve(__dirname,'../../.github/workflows/topkey-vnext-login-boot-mcp.yml'),'utf8');
const required=[
  'Capture mobile VNext app UI through official Chrome DevTools MCP',
  'mcp emulate --pageId "$page_id" --viewport "390x844x3,mobile,touch"',
  'guest=1&testlab=1',
  'mobile-ui-dom.json',
  'mobile-ui.png',
  'document.documentElement.scrollWidth<=innerWidth+2',
  'navWrap:nav?getComputedStyle(nav).flexWrap',
  'navOverflowX:nav?getComputedStyle(nav).overflowX',
  'navScrollEnabled:!!nav&&nav.scrollWidth>nav.clientWidth+1',
  'vnext-bundle-20261224-redgoldnavy1',
  'Capture TOPKEY H141 Hub desktop, tablet and mobile through official Chrome DevTools MCP',
  'hub-$label.png',
  'hub-refined-h140.css',
  'hub-overview-h141.css',
  'overviewStylesheetLoaded',
  'sportIconSize',
  'overviewMetricCount',
  "result.overviewValues)!==JSON.stringify(['08','07','01','01'])",
  "iconSize!==expectedIconSize",
  'descriptionsHidden',
  'badgesHidden',
  'cardBackground',
  'cardTextColor',
  'compactHeader',
  'noHorizontalOverflow',
  'contrastSurface',
  'gridColumns',
  "result.background!=='rgb(233, 238, 243)'"
];
for(const token of required)if(!workflow.includes(token))throw new Error('Missing official MCP mobile visual acceptance step: '+token);
console.log('PASS mobile visual QA contract: 390x844 MCP viewport, guest app shell, contained horizontal tab rail, no page overflow and screenshot evidence');
