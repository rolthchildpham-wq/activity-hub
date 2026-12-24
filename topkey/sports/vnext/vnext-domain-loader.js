/* TOPKEY VNext modular domain loader.
 * Replaces the monolithic H97 payload with the original, ordered source modules.
 * It deliberately preserves classic-script execution order and all existing domain APIs.
 */
(()=>{'use strict';
 const W=window,D=document;
 if(W.__TOPKEY_VNEXT_DOMAIN_LOAD)return;
 const modules=["src/config.js","src/utils.js","src/idb.js","src/firebase.js","src/auth.js","src/guest-mode.js","src/app.js","src/core/performance-runtime.js","src/upgrade119.js","src/upgrade9.js","src/upgrade11.js","src/upgrade12.js","src/upgrade14.js","src/upgrade16.js","src/upgrade17.js","src/upgrade19.js","src/upgrade21.js","src/upgrade27.js","src/upgrade30.js","upgrade53.js","src/testlab122.js","src/upgrade121.js","src/upgrade122-hotfix58.js","src/upgrade122-hotfix59.js","src/upgrade122-hotfix60.js","src/upgrade122-hotfix61.js","src/upgrade122-hotfix63.js","src/upgrade122-hotfix64.js","src/upgrade122-hotfix65.js","src/upgrade122-hotfix66.js","src/upgrade122-hotfix67.js","src/upgrade122-hotfix76.js","src/upgrade122-hotfix80.js","src/upgrade122-hotfix68.js","src/upgrade122-hotfix85.js","src/upgrade122-hotfix86.js","src/upgrade122-hotfix88-judging.js","src/upgrade122-hotfix88-officials.js"];
 const version='vnext-modules-20261224-mobileparallel1';
 const urlFor=path=>'./'+path+'?v='+version;
 const timeoutMs=20000;
 const connection=W.navigator?.connection;
 const constrainedNetwork=!!connection?.saveData||/^(slow-2g|2g|3g)$/.test(String(connection?.effectiveType||''));
 const batchSize=modules.length;
 const startedAt=Date.now();
 const publishProgress=(loaded,total,path)=>{
  const at=Date.now();
  W.__TOPKEY_VNEXT_DOMAIN_PROGRESS={loaded,total,path,startedAt,at,elapsedMs:at-startedAt,batchSize};
  try{W.dispatchEvent(new CustomEvent('topkey:vnext-domain-progress',{detail:W.__TOPKEY_VNEXT_DOMAIN_PROGRESS}))}catch{}
 };
 const load=src=>new Promise((resolve,reject)=>{
  const script=D.createElement('script');
  let settled=false;
  const timer=setTimeout(()=>finish(false,new Error('Timeout loading VNext module: '+src)),timeoutMs);
  function finish(ok,error){
   if(settled)return;settled=true;clearTimeout(timer);
   script.onload=script.onerror=null;
   if(ok)resolve(src);else{script.remove();reject(error||new Error('Failed to load VNext module: '+src))}
  }
  script.async=false;script.dataset.topkeyDomainModule='1';script.src=src;
  script.onload=()=>finish(true);script.onerror=()=>finish(false,new Error('Failed to load VNext module: '+src));
  D.head.appendChild(script);
 });
 const run=async()=>{
  // Start every same-origin module request immediately. Dynamic classic scripts
  // with async=false execute in insertion order, so parallel fetching removes
  // serial batch barriers without changing the original dependency order.
  // The browser/network stack applies its own connection limits on mobile.
  let completed=0;
  publishProgress(0,modules.length,'');
  const requests=modules.map(path=>load(urlFor(path)).then(()=>{
   completed++;
   publishProgress(completed,modules.length,path);
   return path;
  }));
  await Promise.all(requests);
  if(typeof W.TopkeyBootAdmin!=='function')throw new Error('VNext domain modules loaded but TopkeyBootAdmin is missing');
  const completedAt=Date.now();
  W.__TOPKEY_VNEXT_DOMAIN_METRICS=Object.freeze({
   startedAt,completedAt,durationMs:completedAt-startedAt,
   moduleCount:modules.length,concurrency:modules.length,constrainedNetwork,
   effectiveType:String(connection?.effectiveType||'unknown'),
   saveData:!!connection?.saveData
  });
  W.__TOPKEY_VNEXT_DOMAIN_READY=true;
  return true;
 };
 W.__TOPKEY_VNEXT_DOMAIN_LOAD=run().catch(error=>{
  W.__TOPKEY_VNEXT_DOMAIN_ERROR=String(error?.message||error);
  W.__TOPKEY_VNEXT_DOMAIN_LOAD=null;
  throw error;
 });
})();