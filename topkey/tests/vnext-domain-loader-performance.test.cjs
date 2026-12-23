'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('topkey/sports/vnext/vnext-domain-loader.js','utf8');
const list=source.match(/const modules=(\[[\s\S]*?\]);/);
assert.ok(list,'VNext domain module list exists');
const modules=JSON.parse(list[1]);
assert.equal(modules.length,39,'all existing VNext modules must remain in the boot list');
assert.deepEqual(modules.slice(0,8),[
 'src/config.js','src/utils.js','src/idb.js','src/firebase.js',
 'src/auth.js','src/guest-mode.js','src/app.js','src/core/performance-runtime.js'
],'the existing critical module order must not change');
async function exercise(connection,expectedBatch){
 let inFlight=0,maxInFlight=0;
 const appended=[];
 const window={navigator:{connection},dispatchEvent(){}};
 const document={head:{appendChild(script){
   appended.push(script.src);inFlight++;maxInFlight=Math.max(maxInFlight,inFlight);
   assert.equal(script.async,false,'classic scripts must preserve ordered execution');
   const delay=appended.length%3;
   setTimeout(()=>{
    inFlight--;
    if(script.src.includes('/src/app.js?'))window.TopkeyBootAdmin=()=>Promise.resolve(true);
    script.onload?.();
   },delay);
 }},createElement(){return {dataset:{},remove(){}}}};
 class CustomEvent{constructor(type,init){this.type=type;this.detail=init?.detail}}
 vm.runInNewContext(source,{window,document,CustomEvent,setTimeout,clearTimeout,Promise,Date});
 await window.__TOPKEY_VNEXT_DOMAIN_LOAD;
 assert.equal(window.__TOPKEY_VNEXT_DOMAIN_READY,true,'domain boot must resolve');
 assert.equal(appended.length,modules.length,'no domain modules may be omitted');
 assert.deepEqual(appended,modules.map(path=>'./'+path+'?v=vnext-modules-20261223-faststart1'),
   'module URL and execution order must remain stable');
 assert.equal(maxInFlight,expectedBatch,'bounded concurrent loading must match network policy');
 assert.equal(window.__TOPKEY_VNEXT_DOMAIN_METRICS.moduleCount,modules.length);
 assert.equal(window.__TOPKEY_VNEXT_DOMAIN_METRICS.batchSize,expectedBatch);
 assert.equal(window.__TOPKEY_VNEXT_DOMAIN_PROGRESS.loaded,modules.length);
}
(async()=>{
 await exercise({effectiveType:'4g',saveData:false},8);
 await exercise({effectiveType:'3g',saveData:false},4);
 await exercise({effectiveType:'4g',saveData:true},4);
 console.log('PASS: VNext loads all 39 modules in original order, with 8 concurrent requests normally and 4 on constrained connections; timing evidence is exposed.');
})().catch(error=>{console.error(error);process.exitCode=1});
