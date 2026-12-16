/* TOPKEY guest demo runtime.
 * All changes are isolated to this browser's localStorage; no Firebase Auth,
 * Realtime Database or Storage request is made in guest mode.
 */
(()=>{'use strict';
 const W=window,T=W.Topkey;
 if(!W.__TOPKEY_GUEST_MODE||!T?.Data)return;
 const data=T.Data;
 const key='topkey_guest_demo_v1_'+T.SPORT.key+'_'+String(data.tid||'main_2026').replace(/[^a-zA-Z0-9_-]/g,'_');
 const prefix=String(T.ROOT)+'/tournaments/'+String(data.tid||'main_2026')+'/';
 let tree={};
 try{tree=JSON.parse(localStorage.getItem(key)||'{}');if(!tree||typeof tree!=='object'||Array.isArray(tree))tree={}}catch{tree={}}
 const listeners=new Set();
 const parts=path=>String(path||'').replace(/^\/+|\/+$/g,'').split('/').filter(Boolean);
 const get=(path)=>parts(path).reduce((node,part)=>node&&typeof node==='object'?node[part]:undefined,tree);
 const set=(path,value)=>{
  const keys=parts(path);if(!keys.length)return;
  let node=tree;for(const part of keys.slice(0,-1)){if(!node[part]||typeof node[part]!=='object')node[part]={};node=node[part]}
  if(value===null)delete node[keys[keys.length-1]];else node[keys[keys.length-1]]=value;
 };
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(tree))}catch(error){throw new Error('Bộ nhớ demo của trình duyệt đã đầy: '+(error?.message||error))}};
 const notify=()=>{for(const item of [...listeners]){try{item.callback(get(item.path)||null)}catch(error){console.warn('Guest demo listener',error)}}};
 data.localMode=true;data.ready=true;data.connected=false;data.online=true;data.db=null;data.auth=null;
 data.init=async()=>data;
 data.path=path=>prefix+String(path||'').replace(/^\//,'');
 data.read=async path=>get(path)||null;
 data.listen=(path,callback)=>{const item={path:String(path||''),callback};listeners.add(item);callback(get(item.path)||null);return()=>listeners.delete(item)};
 data.listenAuthUsers=callback=>{callback({});return()=>{}};
 data.readPage=async(path,{orderBy='key',size=100,cursor=null}={})=>{const value=get(path)||{};let entries=Object.entries(value).map(([key,item])=>({key,value:item}));entries.sort((a,b)=>String(orderBy==='key'?a.key:a.value?.[orderBy]||'').localeCompare(String(orderBy==='key'?b.key:b.value?.[orderBy]||'')));if(cursor)entries=entries.filter(item=>String(orderBy==='key'?item.key:item.value?.[orderBy]||'')>String(orderBy==='key'?cursor.key:cursor.value||''));const count=Math.min(200,Math.max(1,Number(size)||100));const hasMore=entries.length>count;entries=entries.slice(0,count);const last=entries[entries.length-1];return{items:entries,hasMore,nextCursor:hasMore&&last?{key:last.key,value:orderBy==='key'?last.key:last.value?.[orderBy]??null}:null}};
 data.refreshQueueStats=async()=>{data.pending=0;T.App?.renderHealth();return 0};
 data.queueMulti=async updates=>{
  for(const [absolute,value] of Object.entries(updates||{})){
   const normalized=String(absolute).startsWith(prefix)?String(absolute).slice(prefix.length):String(absolute);
   set(normalized,value);
  }
  save();notify();return {status:'LOCAL_ONLY',updated:Object.keys(updates||{}).length};
 };
 data.queueSet=async(path,value)=>data.queueMulti({[data.path(path)]:value});
 data.flushQueue=()=>Promise.resolve();
 data.uploadReceipt=async()=>null;
 data.audit=async(action,entityType,entityId,before=null,after=null)=>{
  const id=T.U.id('audit');const row={id,action,entityType,entityId,uid:'guest-local',actor:'Chế độ demo',before,after,clientAt:Date.now(),sport:T.SPORT.key};
  return data.queueSet('audit/'+id,row);
 };
 const auth={
  user:{uid:'guest-local',email:'guest@local.invalid',isAnonymous:true},
  profile:{uid:'guest-local',email:'guest@local.invalid',displayName:'Khách · Demo cục bộ',role:'ADMIN',active:true},
  state:'GUEST_LOCAL',
  init:async()=>auth,
  role:()=> 'ADMIN',
  can:()=>true,
  canAction:()=>true,
  hasSportAccess:()=>true,
  logout:()=>{location.reload()},
  login:async()=>{throw new Error('Đăng nhập đã tắt trong chế độ demo.')}
 };
 T.Auth=auth;
 const hideSensitive=()=>{
  if(!document.getElementById('tk-guest-demo-banner')){const banner=document.createElement('div');banner.id='tk-guest-demo-banner';banner.textContent='CHẾ ĐỘ DEMO KHÔNG ĐĂNG NHẬP · Dữ liệu chỉ lưu trên thiết bị này, không đồng bộ Firebase';banner.style.cssText='position:sticky;top:0;z-index:9999;padding:9px 14px;background:#fef3c7;color:#78350f;text-align:center;font:700 12px/1.4 system-ui;border-bottom:1px solid #f59e0b';document.body.prepend(banner)}
  document.getElementById('login-screen')?.classList.add('hidden');
  const form=document.getElementById('user-form');
  form?.closest('.card')?.classList.add('tk-guest-hidden');
  document.querySelectorAll('[href*="change-password"],[href*="system-admin"]').forEach(el=>el.classList.add('tk-guest-hidden'));
  const settings=document.querySelector('#page-settings .grid.g2 .card:last-child');
  if(settings)settings.classList.add('tk-guest-hidden');
  const label=document.getElementById('user-label');if(label)label.textContent='Khách · Demo cục bộ';
  const reload=document.getElementById('logout-btn');if(reload)reload.textContent='Tải lại demo';
 };
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',hideSensitive,{once:true});else hideSensitive();
 const style=document.createElement('style');style.textContent='.tk-guest-hidden{display:none!important}#login-screen{display:none!important}#app-shell:not(.hidden){display:block}';document.head.appendChild(style);
 W.__TOPKEY_GUEST_LOCAL_STORAGE_KEY=key;
 W.__TOPKEY_GUEST_DATA_NOTICE='Dữ liệu chỉ lưu trên trình duyệt này; không đồng bộ Firebase.';
})();