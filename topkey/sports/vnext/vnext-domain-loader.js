/* TOPKEY VNext modular domain loader.
 * Replaces the monolithic H97 payload with the original, ordered source modules.
 * It deliberately preserves classic-script execution order and all existing domain APIs.
 */
(()=>{'use strict';
 const W=window,D=document;
 if(W.__TOPKEY_VNEXT_DOMAIN_LOAD)return;
 const modules=["src/config.js","src/utils.js","src/idb.js","src/firebase.js","src/auth.js","src/app.js","src/core/performance-runtime.js","src/upgrade119.js","src/upgrade9.js","src/upgrade11.js","src/upgrade12.js","src/upgrade14.js","src/upgrade16.js","src/upgrade17.js","src/upgrade19.js","src/upgrade21.js","src/upgrade27.js","src/upgrade30.js","upgrade53.js","src/testlab122.js","src/upgrade121.js","src/upgrade122-hotfix58.js","src/upgrade122-hotfix59.js","src/upgrade122-hotfix60.js","src/upgrade122-hotfix61.js","src/upgrade122-hotfix63.js","src/upgrade122-hotfix64.js","src/upgrade122-hotfix65.js","src/upgrade122-hotfix66.js","src/upgrade122-hotfix67.js","src/upgrade122-hotfix76.js","src/upgrade122-hotfix80.js","src/upgrade122-hotfix68.js","src/upgrade122-hotfix85.js","src/upgrade122-hotfix86.js","src/upgrade122-hotfix88-judging.js","src/upgrade122-hotfix88-officials.js"];
 const version='vnext-modules-20261214';
 const urlFor=path=>'./'+path+'?v='+version;
 const timeoutMs=20000;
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
  // Warm all small module files concurrently, then execute them in the exact
  // concatenation order used by H97. Execution remains sequential and deterministic.
  const links=modules.map(path=>{
   const href=urlFor(path);
   if(!D.querySelector('link[data-topkey-domain-preload="'+href+'"]')){
    const link=D.createElement('link');link.rel='preload';link.as='script';link.href=href;
    link.dataset.topkeyDomainPreload=href;D.head.appendChild(link);
   }
   return href;
  });
  for(const src of links)await load(src);
  if(typeof W.TopkeyBootAdmin!=='function')throw new Error('VNext domain modules loaded but TopkeyBootAdmin is missing');
  W.__TOPKEY_VNEXT_DOMAIN_READY=true;
  return true;
 };
 W.__TOPKEY_VNEXT_DOMAIN_LOAD=run().catch(error=>{
  W.__TOPKEY_VNEXT_DOMAIN_ERROR=String(error?.message||error);
  W.__TOPKEY_VNEXT_DOMAIN_LOAD=null;
  throw error;
 });
})();