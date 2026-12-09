const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const source=fs.readFileSync(path.join(__dirname,'../sports/vnext/production-loader.js'),'utf8').replaceAll('yieldToBrowser(4000)','yieldToBrowser(0)');
const tick=()=>new Promise(r=>setTimeout(r,30));
(async()=>{
 for(const order of ['auth-first','core-first']){
  const dom=new JSDOM('<body></body>',{url:'https://test.invalid/sports/vnext/index.html?sport=badminton',runScripts:'outside-only'}),w=dom.window,loaded=[];
  w.__TOPKEY_ADMIN_READY=false;w.__TOPKEY_CORE_READY=false;
  // The production loader intentionally waits 4s between optional legacy scripts.
  // Advance its clock in this ordering test so it validates sequencing, not real idle time.
  let fakeNow=Date.now();w.Date.now=()=>fakeNow;
  w.requestIdleCallback=fn=>w.setTimeout(fn,0);
  const append=w.document.head.appendChild.bind(w.document.head);
  w.document.head.appendChild=node=>{const out=append(node);if(node.tagName==='SCRIPT'){loaded.push(node.dataset.topkeySrc);queueMicrotask(()=>node.onload?.())}return out};
  w.eval(source);
  const send=which=>{w[which==='auth'?'__TOPKEY_ADMIN_READY':'__TOPKEY_CORE_READY']=true;w.dispatchEvent(new w.Event(which==='auth'?'topkey:admin-ready':'topkey:core-ready'))};
  send(order==='auth-first'?'auth':'core');await tick();assert.equal(loaded.length,0,'runtime must wait for both core and verified auth: '+JSON.stringify({loaded,admin:w.__TOPKEY_ADMIN_READY,core:w.__TOPKEY_CORE_READY}));
  send(order==='auth-first'?'core':'auth');await tick();fakeNow+=5000;await w.TopkeyProductionLoader.loadRuntime();
  assert.equal(w.TopkeyProductionLoader.scope,'shared-vnext');
  assert.ok(w.TopkeyProductionLoader.featureSources.badmintonPerformance.length>0);
  assert.equal(loaded.length,w.TopkeyProductionLoader.runtimeSources.length);
  assert.equal(new Set(loaded).size,loaded.length,'modules installed once');
  send('auth');send('core');await tick();assert.equal(loaded.length,w.TopkeyProductionLoader.runtimeSources.length);
  dom.window.close();console.log('PASS runtime initialization',order);
 }
})().catch(e=>{console.error(e);process.exitCode=1});
