const fs=require('fs'),vm=require('vm'),assert=require('assert'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'../..','topkey-dynamic-i18n.js'),'utf8');
const callbacks={},nodes=[];
let lang='en',apiCalls=0;
const globalObj={TopkeyRelease:{cacheTag:'H115'}};
const parent={closest:()=>null};
const node=(text)=>{const n={nodeType:3,nodeValue:text,parentElement:parent,isConnected:true};nodes.push(n);return n;};
const body={nodeType:1};
const document={readyState:'complete',body,createTreeWalker(root){let i=0;return{nextNode(){return root===body?nodes[i++]||null:null;}};},addEventListener(k,fn){(callbacks[k]??=[]).push(fn);}};
const glossary={'Đăng nhập':{en:'Sign in',zh:'登录',vi:'Đăng nhập'}};
async function fakeFetch(url,opt){
  if(String(url).startsWith('/i18n/')) return {ok:true,json:async()=>glossary};
  if(url==='/api/topkey-translate'){apiCalls++;const payload=JSON.parse(opt.body);return {ok:true,json:async()=>({ok:true,translations:payload.segments.map(s=>payload.target.toUpperCase()+':'+s)})};}
  throw new Error('Unexpected URL '+url);
}
const context={window:globalObj,document,location:{hostname:'topkey-activity-management.web.app'},localStorage:{getItem:()=>lang},console,NodeFilter:{SHOW_TEXT:4},setTimeout,clearTimeout,fetch:fakeFetch,AbortController,MutationObserver:class{constructor(fn){this.cb=fn;}observe(){}disconnect(){}},CustomEvent:class{constructor(type,init){this.type=type;this.detail=init?.detail;}}};
globalObj.addEventListener=(event,fn)=>{(callbacks[event]??=[]).push(fn);};
globalObj.dispatchEvent=(event)=>{(callbacks[event.type]||[]).forEach(fn=>fn(event));};
vm.runInNewContext(src,context,{filename:'topkey-dynamic-i18n.js'});
const check=(name,truth)=>{assert.ok(truth,name);console.log('PASS',name);};
(async()=>{
  const athlete=node('Nguyễn Văn A'),label=node('Đăng nhập');
  await new Promise(r=>setTimeout(r,180));
  globalObj.TopkeyDynamicI18n.refresh();
  await new Promise(r=>setTimeout(r,450));
  check('Firebase host keeps unknown dynamic text unchanged',athlete.nodeValue==='Nguyễn Văn A');
  check('Firebase host uses bundled glossary',label.nodeValue==='Sign in');
  check('Firebase host never calls EdgeOne translation proxy',apiCalls===0);
  const raw=await globalObj.TopkeyDynamicI18n.translateRaw('Unlisted phrase','en');
  check('translateRaw gracefully falls back to source text',raw==='Unlisted phrase');
  check('translateRaw still avoids the unavailable API',apiCalls===0);
  check('provider reports offline glossary mode',globalObj.TopkeyDynamicI18n.getStatus().provider==='offline-glossary');
  console.log('TOTAL 6/6');
})().catch(e=>{console.error(e);process.exitCode=1;});
