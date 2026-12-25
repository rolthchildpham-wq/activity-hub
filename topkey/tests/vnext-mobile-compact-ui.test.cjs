'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..','sports','vnext');
const source=fs.readFileSync(path.join(root,'dashboard-truth-h202.css'),'utf8');
const bundle=fs.readFileSync(path.join(root,'vnext.bundle.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const sw=fs.readFileSync(path.join(root,'sw.js'),'utf8');
const navigation=fs.readFileSync(path.resolve(__dirname,'../navigation-h146.css'),'utf8');
const palette=['--tk-navy:#101b32','--tk-red:#c92722','--tk-gold:#d6ad53','background:var(--tk-bg)','background:var(--tk-red)'];
for(const [name,css] of [['source',source],['production bundle',bundle]]){
  for(const token of palette)if(!css.includes(token))throw new Error(name+' is missing TOPKEY brand token '+token);
  if(!css.includes('background:var(--tk-red)!important'))throw new Error(name+' active navigation must use the brand red');
  if(!css.includes('background:#fff!important'))throw new Error(name+' cards and data surfaces must remain light for readability');
}
const marker='TOPKEY Mobile Compact System';
for(const [name,css] of [['source',source],['production bundle',bundle]]){
  if(!css.includes(marker))throw new Error(name+' is missing the compact mobile system');
  if(!css.includes('flex-wrap:wrap!important')||!css.includes('overflow:visible!important'))throw new Error(name+' mobile navigation must wrap instead of forcing horizontal scroll');
  if(!css.includes('min-width:0!important')||!css.includes('table-layout:fixed!important'))throw new Error(name+' mobile tables must fit the viewport');
  if(!css.includes('#matches-list td:nth-child(8):before')||!css.includes('#teams-list td:nth-child(9):before'))throw new Error(name+' must label all schedule and participant fields');
  if(!css.includes('grid-template-columns:repeat(2,minmax(0,1fr))!important'))throw new Error(name+' must use compact two-column mobile forms and cards');
}
if(!html.includes('vnext.bundle.css?v=vnext-bundle-20261225-mobilewrap1'))throw new Error('VNext production HTML must load the cache-busted compact CSS bundle');
if(!sw.includes("'./vnext.bundle.css?v=vnext-bundle-20261225-mobilewrap1'"))throw new Error('VNext service worker must precache the compact CSS bundle');
if(!sw.includes("'./vnext.bundle.css?v=vnext-bundle-20261225-mobilewrap1'"))throw new Error('VNext service worker must precache the fixed mobile CSS bundle');
if(!sw.includes("topkey-vnext-modules-20261225-mobilewrap1-shell"))throw new Error('VNext service worker must rotate the shell cache for mobile CSS');
const sportNavStart=bundle.lastIndexOf('html[data-tk-sport] body:not(.tk146-nav-collapsed) #app-shell .topbar>.nav');
if(sportNavStart<0)throw new Error('Production bundle is missing the sport-scoped mobile navigation override');
const sportNavBlock=bundle.slice(sportNavStart,bundle.indexOf('}',sportNavStart)+1);
if(!sportNavBlock.includes('flex-wrap:wrap!important')||!sportNavBlock.includes('overflow:visible!important')||sportNavBlock.includes('flex-wrap:nowrap!important'))throw new Error('Final production mobile navigation cascade must wrap tabs without horizontal scrolling');
const sourceNavStart=navigation.lastIndexOf('/* VNext mobile navigation: wrap feature tabs');
const sourceNavBlock=navigation.slice(sourceNavStart);
if(sourceNavStart<0||!sourceNavBlock.includes('flex-wrap:wrap!important')||!sourceNavBlock.includes('overflow:visible!important'))throw new Error('H146 source navigation must preserve wrapped VNext tabs');
console.log('PASS VNext compact mobile UI: wrapped tabs, readable no-horizontal-scroll tables, compact forms/cards; source and production bundle synchronized');
