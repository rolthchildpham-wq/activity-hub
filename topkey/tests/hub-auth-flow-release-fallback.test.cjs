'use strict';
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const assert=require('node:assert/strict');

const source=fs.readFileSync(path.join(__dirname,'../hub-auth-flow.js'),'utf8');
function setup({build='release-1',health=null}={}){
  let click;
  const values=new Map();
  const anchor={getAttribute(name){return name==='href'?'./sports/vnext/index.html?sport=football':''}};
  const banner={id:'topkey-release-health',className:'panel hidden',style:{},innerHTML:'',classList:{remove(){},add(){}},append(){},scrollIntoView(){}};
  const document={
    readyState:'complete',
    addEventListener(type,fn){if(type==='click')click=fn},
    getElementById(id){return id==='topkey-release-health'?banner:null},
    createElement(){return {...banner}},
    querySelector(){return {prepend(){}}},
    body:{prepend(){}}
  };
  const location={href:'https://example.test/index.html',assigned:'',assign(url){this.assigned=url}};
  const sessionStorage={setItem(k,v){values.set(k,v)},removeItem(k){values.delete(k)},getItem(k){return values.get(k)||null}};
  const window={TopkeyRelease:build?{cacheTag:build}:null,TopkeyReleaseHealth:health};
  const context={window,document,location,sessionStorage,URL,URLSearchParams,Date,Math,crypto:{randomUUID:()=> 'test-ticket'},console};
  vm.runInNewContext(source,context);
  return {click,anchor,location,values,banner};
}
async function press(ctx){
  const event={prevented:false,preventDefault(){this.prevented=true},stopPropagation(){},target:{closest(selector){return selector==='a.sport'?ctx.anchor:null}}};
  await ctx.click(event);
  return event;
}
(async()=>{
  const noHealth=setup();
  const event=await press(noHealth);
  assert.equal(event.prevented,true);
  assert.ok(noHealth.location.assigned,'missing release-coordinator must not silently swallow sport navigation');
  const target=new URL(noHealth.location.assigned);
  assert.equal(target.searchParams.get('entry'),'hub');
  assert.equal(target.searchParams.get('sport'),'football');
  assert.equal(target.searchParams.get('v'),'release-1');
  assert.ok(noHealth.values.has('topkey_hub_session_v86'));

  const mismatch=setup({health:{ready:Promise.resolve(),canLaunch:()=>false,state:{status:'MISMATCH',errors:[]}}});
  await press(mismatch);
  assert.equal(mismatch.location.assigned,'','a confirmed release mismatch must remain blocked');

  const missingBuild=setup({build:''});
  await press(missingBuild);
  assert.equal(missingBuild.location.assigned,'','missing release runtime must not bypass the entry guard');
  console.log('HUB_AUTH_RELEASE_FALLBACK 3/3 PASS');
})().catch(error=>{console.error(error);process.exitCode=1});
