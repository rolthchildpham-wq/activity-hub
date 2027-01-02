'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.resolve(__dirname,'..'),css=fs.readFileSync(path.join(root,'ui-system/topkey-design-system.css'),'utf8'),js=fs.readFileSync(path.join(root,'hub-layout94.js'),'utf8'),html=fs.readFileSync(path.join(root,'index.html'),'utf8');
new vm.Script(js,{filename:'hub-layout94.js'});
for(const token of ['#0B132B','#1C2541','#243253','#39FF14','#FFFFFF','#CBD5E1'])assert(css.includes(token),'Missing palette '+token);
for(const token of ['repeat(4,minmax(0,1fr))','repeat(3,minmax(0,1fr))','repeat(2,minmax(0,1fr))','min-height:40px',':focus-visible','prefers-reduced-motion'])assert(css.includes(token),'Missing responsive/accessibility rule '+token);
assert(!/(linear|radial)-gradient/i.test(css));
assert(!/transition\s*:\s*all/i.test(css));
assert(css.includes('grid-template-areas:"head" "nav" "main"'),'Mobile layout must put navigation above content');
assert(html.includes('id="topkey-sports"'));
assert.equal((html.match(/<a class="sport(?: badminton)?"/g)||[]).length,8);
assert(html.includes('ui-system/topkey-design-system.css?v=20270102-r1'));
for(const legacy of ['hub-design-v12.css','hub-clean-light-h139.css','topkey-hub-minimal-v13','ui-system/overrides-scoped.css'])assert(!html.includes(legacy),'Legacy stylesheet remains: '+legacy);
for(const [fg,bg] of [['#FFFFFF','#0B132B'],['#CBD5E1','#0B132B'],['#0B132B','#39FF14'],['#CBD5E1','#1C2541']]){const lum=h=>{const a=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);return .2126*a[0]+.7152*a[1]+.0722*a[2]};const q=[lum(fg),lum(bg)].sort((a,b)=>b-a);assert((q[0]+.05)/(q[1]+.05)>=4.5,'WCAG AA contrast failure '+fg+' / '+bg)}
console.log('PASS canonical Hub UI: palette, density, responsive layout, contrast and accessibility');
