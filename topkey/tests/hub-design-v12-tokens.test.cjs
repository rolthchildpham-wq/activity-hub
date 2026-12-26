'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const root=path.resolve(__dirname,'..');
const tokens=JSON.parse(fs.readFileSync(path.join(root,'hub-design-v12.tokens.json'),'utf8'));
const css=fs.readFileSync(path.join(root,'hub-design-v12.css'),'utf8');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const pwa=fs.readFileSync(path.join(root,'upgrade53.js'),'utf8');
const compact=fs.readFileSync(path.join(root,'hub-compact-h130.js'),'utf8');
const layout=fs.readFileSync(path.join(root,'hub-layout94.js'),'utf8');
for(const [name,source] of [['upgrade53.js',pwa],['hub-compact-h130.js',compact],['hub-layout94.js',layout]])new vm.Script(source,{filename:name});
const colors=Object.fromEntries(tokens.color.tokens.map(x=>[x.name,x.value.dark]));
for(const [name,value] of Object.entries(colors)){
  assert(css.includes('--'+name+': '+value+';'),'CSS token mismatch: '+name+' expected '+value);
}
function luminance(hex){
  const rgb=[0,2,4].map(i=>parseInt(hex.slice(1+i,3+i),16)/255);
  const linear=rgb.map(v=>v<=0.04045?v/12.92:Math.pow((v+0.055)/1.055,2.4));
  return 0.2126*linear[0]+0.7152*linear[1]+0.0722*linear[2];
}
function contrast(a,b){const pair=[luminance(a),luminance(b)].sort((x,y)=>y-x);return (pair[0]+0.05)/(pair[1]+0.05);}
assert(contrast('#ffffff',colors['hub-accent'])>=4.5,'White text on primary red must meet WCAG AA');
assert(contrast(colors['hub-muted'],colors['hub-surface'])>=4.5,'Muted text on raised surface must meet WCAG AA');
assert(contrast(colors['hub-accent-soft'],colors['hub-surface'])>=4.5,'Accent text on page background must meet WCAG AA');
assert(css.includes('.tk-side-icon svg'),'Hub sidebar must use SVG line icons');
assert(css.includes('position: fixed;')&&css.includes('height: 100vh;')&&css.includes('margin-left: 248px;'),'Desktop sidebar must be anchored beside header and content');
assert(css.includes('position: sticky;')&&css.includes('width: 100%'),'Tablet/mobile sidebar must return to the horizontal navigation rail');
assert(html.includes('id="topkey-sports"')&&html.includes('vn-clean-ui.js?v=vn-v3-20261224'),'Hub entry must retain the desktop sidebar focus toggle; CSS hides it on tablet/mobile');
assert(css.includes('text-decoration: none;'),'Hub navigation links must not fall back to browser underlines');
assert(!html.includes('vn-clean-ui.css'),'Hub must not load the competing global Vietnam theme stylesheet');
assert(!html.includes('vn-national-theme.js'),'Hub must not load duplicate focus-toggle scripts');
assert(!html.includes('#f59e0b')&&!html.includes('#b45309')&&!html.includes('#a7f3d0'),'Hub must not retain conflicting inline accent colors');
assert(css.includes('.testlab-panel')&&css.includes('#testlab-run'),'Test Lab must use neutral Hub components');
assert(css.includes('.hub-launch-panel')&&css.includes('.hub-panel-action'),'Password/Admin launch panels must use neutral Hub components');
assert(css.includes('.hub-header-toggle')&&css.includes('#tk-vn-focus-toggle')&&css.includes('#tk53-install'),'Dynamic Hub controls must use the V12 component styles');
assert(css.includes(':has(#executive-dashboard.hidden)'),'Dashboard navigation must follow the existing dashboard visibility permission gate');
assert(html.includes('id="system-admin-launch" class="panel hub-launch-panel hub-admin-only"'),'System Admin launch panel must use the existing ADMIN visibility gate');
assert((html.match(/class="hub-panel-icon"/g)||[]).length===2,'Password and Admin panels must use SVG icons');
assert(!/[\u{1F300}-\u{1FAFF}]/u.test(pwa),'PWA install control must not use emoji');
assert(!/[\u{1F300}-\u{1FAFF}]/u.test(compact),'Hub status must not use emoji');
assert(!/[\u{1F300}-\u{1FAFF}]/u.test(layout),'Hub layout notices must not use emoji');
assert(compact.includes('Hub công khai')&&compact.includes('Dữ liệu theo quyền')&&compact.includes("status.querySelector('#tk53-install')"),'Hub status must preserve install control and show useful states');
assert(layout.includes("replace(/\\s*&\\s*/g,' & ')"),'Dynamic Hub title must normalize spacing around ampersands');
assert(layout.includes("headerToggle.textContent=collapsed?'+':'−'"),'Mobile header toggle must use supported text glyphs');
assert(layout.includes("setAttribute('aria-label',collapsed?'Mở rộng phần đầu trang':'Thu gọn phần đầu trang')"),'Mobile header toggle must expose its current action to assistive technology');
assert(css.includes('scroll-snap-type: x proximity')&&css.includes('scrollbar-width: thin'),'Mobile sidebar rail must expose controlled horizontal scrolling');
assert(css.includes('flex-direction: row')&&css.includes('width: 100%')&&css.includes('margin-left: 0'),'Tablet navigation must remain a horizontal scroll rail above content');
assert(!css.includes('reserve a compact icon rail'),'Do not append a second tablet layout that conflicts with the horizontal rail');
assert(!/main\\.wrap\\s*\\{[^}]*margin-left:\\s*64px/s.test(css),'Tablet content must not be offset by the duplicate compact rail');
assert(!/(linear|radial)-gradient/i.test(css),'Hub chrome must not use gradients');
assert(!/transition\s*:\s*all/i.test(css),'Hub must not use transition-all');
assert(css.includes('prefers-reduced-motion'),'Hub must respect reduced motion');
for(const match of css.matchAll(/^\s*(padding|margin|gap|row-gap|column-gap)\s*:\s*([^;]+);/gm)){
  for(const value of [...match[2].matchAll(/(\d+(?:\.\d+)?)px/g)].map(x=>Number(x[1])))
    assert(value%4===0||value===2,'Hub spacing must follow the 4px grid (2px optical nudges allowed): '+match[0]);
}
assert(!/font-size:\s*10px/.test(css),'Visible Hub labels must not use 10px text');
assert(css.includes('grid-template-columns: repeat(4, minmax(0, 1fr))'),'Desktop card grid must be four columns');
assert(css.includes('grid-template-columns: repeat(3, minmax(0, 1fr))'),'Tablet card grid must be three columns');
assert(css.includes('grid-template-columns: repeat(2, minmax(0, 1fr))'),'Mobile card grid must be two columns');
const icons=[...html.matchAll(/<span class="tk-side-icon" aria-hidden="true">([\s\S]*?)<\/span>/g)].map(x=>x[1]);
assert.equal(icons.length,14,'All 13 sidebar navigation icons must remain');
assert(icons.every(x=>x.includes('<svg')),'Every sidebar icon must be inline SVG');
assert(!icons.some(x=>/[\u{1F300}-\u{1FAFF}]/u.test(x)),'Sidebar must not contain emoji icons');
const cards=[...html.matchAll(/<a class="sport(?: badminton)?"[^>]*>[\s\S]*?<h3>/g)];
assert.equal(cards.length,8,'Keep all 8 Hub sport/competition cards');
assert(html.includes('hub-design-v12.css')&&!html.includes('vn-clean-ui.css'),'Hub must have one authoritative visual stylesheet');
console.log('PASS TOPKEY Hub V12 tokens, WCAG contrast, SVG iconography, Unslop and responsive layout contracts');
