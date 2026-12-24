/* VNext login adapter: use the same Firebase identity + verified profile service as VLog.
 * Replaces the legacy startSport/h108 login bootstrap while retaining the Hub ticket guard,
 * shared runtime loaders, sport policy and data roots.
 */
(()=>{'use strict';
 const W=window,doc=document;
 const hint=()=>doc.getElementById('topkey-auth-hint');
 const message=value=>{const el=hint();if(el)el.textContent=String(value||'')};
 const showLogin=()=>{doc.getElementById('login-screen')?.classList.remove('hidden');doc.getElementById('app-shell')?.classList.add('hidden')};
 const showError=error=>{
  const code=String(error?.code||'');
  const messages={
   'auth/invalid-credential':'Email hoặc mật khẩu không đúng.',
   'auth/wrong-password':'Email hoặc mật khẩu không đúng.',
   'auth/user-not-found':'Không tìm thấy tài khoản.',
   'auth/network-request-failed':'Không kết nối được Firebase. Kiểm tra mạng rồi thử lại.',
   'auth/too-many-requests':'Đăng nhập quá nhiều lần. Vui lòng thử lại sau.',
   'auth/unauthorized-domain':'Tên miền hiện tại chưa được cho phép trong Firebase Authentication.',
   'auth/permission-denied':'Firebase từ chối đọc hồ sơ quyền. Kiểm tra quyền đọc users/{uid} trong Rules.'
  };
  message(messages[code]||String(error?.message||error||'Không thể đăng nhập.'));
 };
 const loadScript=src=>new Promise((resolve,reject)=>{
  const existing=[...doc.scripts].find(s=>s.dataset?.vnextVlogCore==='1');
  if(existing?.dataset.loaded==='1')return resolve();
  const script=existing||doc.createElement('script');let settled=false;
  const finish=(ok,error)=>{if(settled)return;settled=true;script.onload=script.onerror=null;if(ok){script.dataset.loaded='1';resolve()}else{script.remove();reject(error||new Error('Không tải được VNext domain core'))}};
  script.dataset.vnextVlogCore='1';script.src=src;script.onload=()=>finish(true);script.onerror=()=>finish(false);
  if(!existing)doc.body.appendChild(script);
 });
 function tournamentId(sport){
  const key=sport==='badminton'?'topkey_vnext_tid':'topkey_'+sport+'_tid';
  const backup=sport==='badminton'?'topkey_vnext_prod_tid':key+'_prod';
  const query=new URLSearchParams(location.search);
  try{return query.get('tid')||localStorage.getItem(key)||localStorage.getItem(backup)||'main_2026'}catch{return query.get('tid')||'main_2026'}
 }
 function guardEarlySubmit(){
  const form=doc.getElementById('login-form');
  if(!form||form.dataset.vlogAuthPendingGuard)return;
  form.dataset.vlogAuthPendingGuard='1';
  form.addEventListener('submit',event=>{
   if(!form.dataset.vlogAuthBound){
    event.preventDefault();
    const status=hint();
    if(status)status.textContent='Đang khởi tạo đăng nhập an toàn. Vui lòng chờ một chút rồi thử lại.';
   }
  },true);
 }
 function bindLogin(T){
  const form=doc.getElementById('login-form'),button=form?.querySelector('button[type="submit"]');
  if(!form)return false;
  if(form.dataset.vlogAuthBound)return true;
  form.dataset.vlogAuthBound='1';
  form.addEventListener('submit',async event=>{
   event.preventDefault();
   if(button?.disabled)return;
   const email=String(form.elements.namedItem('email')?.value||'').trim();
   const password=String(form.elements.namedItem('password')?.value||'');
   if(!email||!password){message('Nhập đầy đủ email và mật khẩu.');return}
   if(button){button.disabled=true;button.textContent='Đang đăng nhập…'}
   message('Đang xác thực Firebase và kiểm tra quyền…');
   try{
    if(typeof T.Auth?.login!=='function')throw new Error('Dịch vụ xác thực VLog chưa khởi tạo xong. Vui lòng tải lại trang.');
    await T.Auth.login(email,password);
   }catch(error){showError(error)}
   finally{if(button){button.disabled=false;button.textContent='Đăng nhập an toàn'}}
  });
  return true;
 }
 async function initializeGuest(){
  guardEarlySubmit();
  W.__TOPKEY_GUEST_MODE=true;
  const T=W.Topkey;
  if(!T?.SPORT)throw new Error('Thiếu cấu hình môn thể thao.');
  W.__TOPKEY_VLOG_BOOT_STAGE='guest:domain';
  await loadScript('./vnext-domain-loader.js?v=guest-local-20261216');
  await W.__TOPKEY_VNEXT_DOMAIN_LOAD;
  if(typeof W.TopkeyBootAdmin!=='function')throw new Error('VNext domain boot function is unavailable.');
  await W.TopkeyBootAdmin();
  await T.Data.init();
  await T.App.afterLogin();
  W.__TOPKEY_CORE_READY=true;
  W.__TOPKEY_ADMIN_READY=true;
  doc.getElementById('login-screen')?.classList.add('hidden');
  doc.getElementById('app-shell')?.classList.remove('hidden');
  const label=doc.getElementById('user-label');if(label)label.textContent='Khách · Demo cục bộ';
  W.__TOPKEY_VLOG_BOOT_STAGE='guest-ready';
  W.__TOPKEY_GUEST_READY=true;
  W.__TOPKEY_VNEXT_BOOT=Promise.resolve(T);
  W.__TOPKEY_SPORT_BOOT=W.__TOPKEY_VNEXT_BOOT;
  W.__TOPKEY_ENSURE_CORE=async()=>T;
 }
 async function initialize(){
  guardEarlySubmit();
  if(W.__TOPKEY_GUEST_MODE===true){
   initializeGuest().catch(error=>{console.error('TOPKEY guest demo startup',error);message('Không khởi động được chế độ demo: '+String(error?.message||error));});
   return;
  }
  const T=W.Topkey;
  if(!T?.SPORT||!T.FIREBASE_CONFIG)throw new Error('Thiếu cấu hình môn thể thao hoặc Firebase.');
  W.__TOPKEY_VLOG_BOOT_STAGE='sport:entry-guard';
  const entryGuard=await Promise.resolve(W.entryGuardReady).catch(()=>false);
  W.__TOPKEY_VLOG_ENTRY_GUARD=entryGuard;
  if(!entryGuard?.ok||W.__TOPKEY_HUB_ENTRY_VALID!==true)throw new Error('Vé vào môn từ Hub không hợp lệ. Quay lại Hub và mở lại môn.');
  W.__TOPKEY_VLOG_BOOT_STAGE='sport:firebase';
  if(typeof W.TopkeyPlatform?.loadFirebase!=='function')throw new Error('TOPKEY Firebase loader chưa sẵn sàng.');
  const spectator=W.__TOPKEY_PUBLIC_ROUTE==='spectator';
  await W.TopkeyPlatform.loadFirebase(T.FIREBASE_CONFIG,{auth:!spectator});
  if(!W.firebase?.database||(!spectator&&!W.firebase?.auth))throw new Error('Firebase SDK chưa sẵn sàng.');
  const app=W.firebase.app(),auth=spectator?null:W.firebase.auth(),db=W.firebase.database();
  T.Data=T.Data||{__platformShell:true,app,db,auth,ready:true,tid:tournamentId(T.SPORT.key),ensureFirebase(){return this}};
  Object.assign(T.Data,{app,db,auth,ready:true,tid:T.Data.tid||tournamentId(T.SPORT.key),ensureFirebase(){return this}});
  if(spectator){
   W.__TOPKEY_VNEXT_BOOT=loadScript('./src/public-viewer-h137.js?v=h174-20261121');
   return;
  }
  // Load the ordered source modules instead of the 712 KB H97 concatenated bundle.
  // The modular loader preserves the original module order and public domain APIs.
  await loadScript('./vnext-domain-loader.js?v=vnext-modules-20261224-mobileparallel1');
  await W.__TOPKEY_VNEXT_DOMAIN_LOAD;
  if(typeof W.TopkeyBootAdmin!=='function')throw new Error('VNext domain boot function is unavailable.');
  await W.TopkeyBootAdmin();
  W.__TOPKEY_CORE_READY=true;
  W.dispatchEvent(new W.Event('topkey:core-ready'));
  if(typeof T.Auth?.init==='function')Promise.resolve(T.Auth.init()).catch(error=>console.warn('TOPKEY auth restore observer',error));
  // AuthService.init installs onAuthStateChanged synchronously; do not wait for
  // session restore before enabling the email/password form.
  if(!bindLogin(T))throw new Error('Không tìm thấy biểu mẫu đăng nhập VNext để gắn bộ xử lý VLog.');
  const ready=Promise.resolve(T);
  const controller={sport:T.SPORT.key,ready,auth:T.Auth,data:T.Data};
  W.__TOPKEY_VLOG_LOGIN_BOUND=true;
  W.__TOPKEY_VLOG_BOOT_CONTROLLER=controller;
  W.__TOPKEY_VLOG_BOOT_STAGE='vlog-auth-ready';
  W.__TOPKEY_SPORT_BOOT=ready;
  W.__TOPKEY_ENSURE_CORE=async()=>T;
  W.__TOPKEY_VNEXT_BOOT=ready;
  W.dispatchEvent(new CustomEvent('topkey:vlog-auth-ready',{detail:{sport:T.SPORT.key}}));
 }
 initialize().catch(error=>{
  console.error('TOPKEY VLog-style VNext startup',error);
  message('Không khởi động được hệ thống: '+String(error?.message||error));
  showLogin();
 });
})();
