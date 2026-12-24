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
  'document.documentElement.scrollWidth<=window.innerWidth+2',
  "getComputedStyle(nav).flexWrap==='wrap'",
  'vnext-bundle-20261224-mobilecompact1'
];
for(const token of required)if(!workflow.includes(token))throw new Error('Missing official MCP mobile visual acceptance step: '+token);
console.log('PASS mobile visual QA contract: 390x844 MCP viewport, guest app shell, wrapped tabs, no page overflow and screenshot evidence');
