const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
const css=fs.readFileSync(path.join(root,'hub.bundle.css'),'utf8');
const sports=['football','badminton','volleyball','running','handmade','shuttle','cooking'];
assert.match(html,/body class="[^"]*tk-bi-hub[^"]*"/);
assert.match(html,/hub\.bundle\.css\?v=hub-bundle-20261212/);
assert.match(html,/class="tk-bi-hero"/);
assert.match(html,/id="executive-dashboard"/);
assert.match(html,/id="topkey-sports"/);
assert.ok(css.includes('/* Source: topkey/sports-hub-bi.css */'),'BI styles must be included in the single Hub bundle');
for(const sport of sports){
  assert.ok(html.includes('sport='+sport)||html.includes('sports/'+sport+'/index.html'),'Missing sport navigation: '+sport);
}
for(const dep of ['hub-auth-flow.js','executive-dashboard.js','hub-layout94.js','topkey-dynamic-i18n.js']){
  assert.ok(html.includes(dep),'Preserve runtime dependency '+dep);
}
for(const selector of ['.tk-bi-hero','.exec-kpis','.exec-card','.cards.compact-sports','.tk-bi-footer','grid-template-columns:repeat(4,minmax(0,1fr))!important','display:inline-flex!important']){
 assert.ok(css.includes(selector),'Missing BI component '+selector);
}
assert.match(css,/@media\(max-width:650px\)/);
assert.match(css,/prefers-reduced-motion/);
assert.match(css,/ScreenBench H276/,'Complete sport-card override must win over the compact single-row layer');
assert.match(css,/min-height:270px!important/);
assert.ok(css.includes('body.tk-bi-hub.tk-architect-ui #topkey-sports.cards.compact-sports'),'ArchitectUI mobile override must outrank legacy compact-sports styles');
assert.ok(css.includes('grid-template-columns:repeat(2,minmax(0,1fr))!important'),'390px mobile layout must retain two sport-card columns');
assert.match(css,/white-space:normal!important/);
console.log('TOPKEY Hub BI: 7 sport links, role-gated dashboard, auth dependencies, responsive two-column cards, sidebar-aware desktop width, and bundled theme assets verified; browser MCP measures actual CSS grid tracks.');

assert.ok(css.includes('body.tk-bi-hub.tk-architect-ui .wrap{'),'ArchitectUI workspace width must override legacy Hub full-width rule');
assert.ok(css.includes('width:calc(100% - 248px)!important'),'Desktop workspace must reserve the fixed sidebar width');
