/* Retired Badminton entry: never cache or resurrect the legacy login application. */
const CACHE='topkey-badminton-legacy-redirect-v1';
const SHELL=['./index.html'];
self.addEventListener('install',event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(SHELL))));
self.addEventListener('activate',event=>event.waitUntil(Promise.all([
 caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('topkey-')&&(key.includes('badminton-shell')||key==='topkey-badminton-legacy-redirect-v1-old')).map(key=>caches.delete(key)))),
 self.clients.claim()
])));
async function networkFirst(request){
 const cache=await caches.open(CACHE);
 try{
  const response=await fetch(request,{cache:'no-store'});
  if(response.ok)cache.put(request,response.clone()).catch(()=>{});
  return response;
 }catch{
  return await cache.match(request)||await cache.match('./index.html')||Response.error();
 }
}
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET')return;
 const url=new URL(request.url);
 if(url.origin!==self.location.origin)return;
 event.respondWith(networkFirst(request));
});
