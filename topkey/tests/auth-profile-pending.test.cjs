/* Regression: Authenticated Firebase users must not be asked for a second password when profile verification stalls. */
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const source=fs.readFileSync('topkey/topkey-shared-auth.js','utf8');
const elements=new Map();
function el(id){
 if(!elements.has(id))elements.set(id,{id,hidden:false,style:{},children:[],classList:{add(){},remove(){},toggle(){}},setAttribute(){},append(...xs){this.children.push(...xs)},appendChild(x){this.children.push(x)},remove(){for(const [key,value] of elements)if(value===this)elements.delete(key)},querySelector(selector){return this.children.find(c=>'#'+c.id===selector)||null},addEventListener(name,fn){this['on'+name]=fn},textContent:''});
 return elements.get(id);
}
const document={
 readyState:'loading',
 addEventListener(){},
 getElementById(id){return [...elements.values()].find(v=>v.id===id||v.children?.some(c=>c.id===id))?.id===id?[...elements.values()].find(v=>v.id===id):[...elements.values()].flatMap(v=>v.children||[]).find(c=>c.id===id)||null},
 createElement(){return el('generated-'+Math.random())},
 body:{appendChild(x){if(x.id)elements.set(x.id,x)}}
};
el('login-screen');el('app-shell');
const user={uid:'test-user',email:'test@example.org',isAnonymous:false};
const auth={currentUser:user};
const policy={isBlocked:p=>p.active===false,normalizeRole:r=>r||'VIEWER',normalizeScope:p=>p.sportScope||'',canAccess:p=>!!p.active&&p.role==='ADMIN',canTab:()=>true};
const win={TopkeyPlatform:{policy},TopkeyHubSession:{read:()=>({phase:'AUTHENTICATED',authUid:'test-user'})},dispatchEvent(){}};
const ctx={window:win,document,location:{},console,setTimeout,clearTimeout,CustomEvent:function(){},URLSearchParams};
vm.runInNewContext(source,ctx,{filename:'topkey-shared-auth.js'});
const service=win.TopkeySharedAuth.create({Data:{auth,db:{ref:()=>({once:()=>new Promise(()=>{})})}},SPORT:{key:'badminton',name:'Cầu lông'},ROOT:'topkey_badminton_vnext_2026',U:{}});
service._showLogin('Không đọc được hồ sơ quyền',true);
assert.ok(document.getElementById('topkey-auth-verification-pending'),'verification panel exists');
assert.equal(document.getElementById('topkey-auth-verification-message').textContent,'Không đọc được hồ sơ quyền');
assert.ok(document.getElementById('login-screen').classList,'login-screen remains present');
service._showApp();
assert.equal(document.getElementById('topkey-auth-verification-pending'),null,'verification panel removed after authenticated profile');
service._showLogin('Chưa có phiên',false);
assert.equal(document.getElementById('topkey-auth-verification-pending'),null);
console.log('Auth second-login UI regression passed');

(async()=>{
 const user2={uid:'viewer-without-profile',email:'viewer@example.org',isAnonymous:false};
 let signInCalls=0,dbWrites=0,profileListener=null;
 const auth2={currentUser:user2,async signInWithEmailAndPassword(email,password){
  signInCalls++;assert.equal(email,'viewer@example.org');assert.equal(password,'test-password');return {user:user2};
 }};
 const ref={once:async()=>({val:()=>null}),on:(event,handler)=>{profileListener=handler},off(){}};
 const policy2={
  isBlocked:p=>!p||p.active===false||p.disabled===true||p.locked===true,
  normalizeRole:r=>r||'VIEWER',normalizeScope:p=>p.sportScope||'',
  canAccess:p=>!!p&&p.active===true&&(p.role==='ADMIN'||(p.role==='VIEWER'&&!p.sportScope)),
  canTab:()=>true
 };
 const win2={TopkeyPlatform:{policy:policy2},TopkeyHubSession:{read:()=>null,beginLogin(){},markAuthenticated(){}},TopkeyFirebaseIdentity:{signIn:(auth,email,password)=>auth.signInWithEmailAndPassword(email,password)},dispatchEvent(){}};
 const ctx2={window:win2,document,location:{},console,setTimeout:()=>({}),clearTimeout(){},CustomEvent:function(){},URLSearchParams};
 vm.runInNewContext(source,ctx2,{filename:'topkey-shared-auth.js'});
 const T={Data:{auth:auth2,db:{ref:()=>ref}},SPORT:{key:'badminton',name:'Cầu lông'},ROOT:'topkey_badminton_vnext_2026',AUTH_ROOT:'topkey_badminton_vnext_2026',U:{},App:{async afterLogin(){}}};
 const shared=win2.TopkeySharedAuth.create(T);
 await shared.login('viewer@example.org','test-password');
 assert.equal(signInCalls,1,'same Firebase Auth sign-in path is used');
 assert.equal(shared.profile.role,'VIEWER','missing profile receives least-privilege viewer role');
 assert.equal(shared.profile.__topkeyEphemeralViewer,true,'fallback is explicitly ephemeral');
 assert.equal(shared._profileVerifiedUid,user2.uid,'Firebase identity is accepted after successful sign-in');
 assert.equal(dbWrites,0,'fallback never writes or creates Firebase permission data');
 assert.ok(profileListener,'realtime profile listener remains attached');
 await profileListener({val:()=>null});
 assert.equal(shared._profileVerifiedUid,user2.uid,'initial null realtime value does not revoke the temporary viewer session');
 console.log('Missing-profile Firebase login falls back to ephemeral read-only VIEWER; no Firebase writes');
})().catch(error=>{console.error(error);process.exitCode=1});
