(()=>{'use strict';
const CFG={apiKey:'AIzaSyBSr7buP3bMf6HTg_YDWH_Xk5aNhyvfSRg',authDomain:'topkey-badminton.firebaseapp.com',databaseURL:'https://topkey-badminton-default-rtdb.asia-southeast1.firebasedatabase.app',projectId:'topkey-badminton',storageBucket:'topkey-badminton.firebasestorage.app',messagingSenderId:'907878800245',appId:'1:907878800245:web:aa77e4846656a0ba84913c'};
const AUTH_ROOT='topkey_badminton_vnext_2026';
const SPORTS={badminton:['🏸 Cầu lông','topkey_badminton_vnext_2026'],football:['⚽ Bóng đá','topkey_football_vnext_2026'],volleyball:['🏐 Bóng chuyền','topkey_volleyball_vnext_2026'],running:['🏃 Chạy bộ','topkey_running_vnext_2026'],handmade:['🧶 Handmade','topkey_handmade_vnext_2026'],shuttle:['🪶 Đá cầu','topkey_shuttle_vnext_2026'],cooking:['👨‍🍳 Nấu ăn','topkey_cooking_vnext_2026'],vlog:['📹 Vlog 2026','topkey_vlog2026']};
const BUILTIN=['ADMIN','BTC','UMPIRE','VIEWER','LIVE_ONLY'];
const MODULES={overview:['stats','top3'],control:['courts','assign'],teams:['add','registration','checkin','list'],schedule:['create','smart','delete','standings'],umpire:['view','score'],live:['view','configure','commentary'],finance:['view','edit','export'],announcements:['view','edit'],audit:['view'],health:['view'],settings:['config','appearance','finish'],publicLinks:['manage'],executiveDashboard:['view'],systemAdmin:['access'],vlog:['view','entries','weights','sync']};
const LABELS={overview:'Tổng quan / BXH',control:'Điều hành / Sân',teams:'Đội / VĐV / Check-in',schedule:'Lịch / Kết quả / BXH',umpire:'Trọng tài / Chấm điểm',live:'Live / BLV',finance:'Tài chính',announcements:'Thông báo',audit:'Audit',health:'Health',settings:'Cài đặt giải',publicLinks:'Liên kết & Chia sẻ',executiveDashboard:'Dashboard lãnh đạo',systemAdmin:'Quản trị hệ thống',vlog:'Quản trị Vlog 2026'};
const BASE={ADMIN:{},BTC:{overview:'view',control:'edit',teams:'edit',schedule:'edit',umpire:'view',live:'edit',finance:'view',announcements:'edit',audit:'view',health:'view',settings:'view',publicLinks:'edit',executiveDashboard:'view',systemAdmin:'none'},UMPIRE:{overview:'view',control:'edit',teams:'none',schedule:'view',umpire:'edit',live:'edit',finance:'none',announcements:'view',audit:'none',health:'view',settings:'none',publicLinks:'none',executiveDashboard:'none',systemAdmin:'none'},VIEWER:{overview:'view',control:'none',teams:'none',schedule:'view',umpire:'none',live:'view',finance:'none',announcements:'view',audit:'none',health:'none',settings:'none',publicLinks:'none',executiveDashboard:'none',systemAdmin:'none'},LIVE_ONLY:{live:'view'}};
const $=id=>document.getElementById(id), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let db,auth,me=null,mode='none',users={},roles={},selectedUid='',roleEditing='',editorTarget='',selectionVersion=0;
function level(v){return ['none','view','edit'].includes(v)?v:'none'}
function roleKey(v){return String(v||'').trim().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/Đ/g,'D').replace(/đ/g,'d').toUpperCase().replace(/[^A-Z0-9]+/g,'_').replace(/^_+|_+$/g,'').slice(0,40)}
function sportKey(v){const raw=String(v||'').trim().toLowerCase().replace(/đ/g,'d').normalize('NFD').replace(/[\u0300-\u036f]/g,'');const a={badminton:'badminton','cau long':'badminton','🏸 cau long':'badminton',football:'football','bong da':'football','⚽ bong da':'football',volleyball:'volleyball','bong chuyen':'volleyball','🏐 bong chuyen':'volleyball',running:'running','chay bo':'running','🏃 chay bo':'running',handmade:'handmade','diy':'handmade','diy / handmade':'handmade','🧶 diy / handmade':'handmade','🧶 handmade':'handmade',shuttle:'shuttle','da cau':'shuttle','🪶 da cau':'shuttle',cooking:'cooking','nau an':'cooking','👨‍🍳 nau an':'cooking'};return a[raw]||raw}
function defaults(role='VIEWER'){role=roleKey(role)||'VIEWER';let m={},d={};for(const k of Object.keys(MODULES)){let v=role==='ADMIN'?'edit':level(BASE[role]?.[k]||'none');m[k]=v;for(const x of MODULES[k])d[k+':'+x]=v}return{modules:m,details:d}}
function norm(raw,role='VIEWER'){let o=defaults(roles[role]?.baseRole||role);raw=raw||roles[role]?.permissions||{};for(const[k,v]of Object.entries(raw.modules||{}))if(k in MODULES){o.modules[k]=level(v);for(const detail of MODULES[k])o.details[k+':'+detail]=level(v)}for(const[k,v]of Object.entries(raw.details||{}))o.details[k]=level(v);return o}
function access(profile){if(!profile||profile.active===false||profile.disabled===true||profile.suspended===true)return'none';const r=roleKey(profile?.role);if(r==='ADMIN')return'edit';const p=profile?.permissions||{};const vals=[p.modules?.systemAdmin,p.details?.['systemAdmin:access']].map(x=>level(String(x||'').toLowerCase()));return vals.includes('edit')?'edit':vals.includes('view')?'view':'none'}
function toast(msg,err=false){let x=$('loginMsg');if(!x){alert(msg);return}x.textContent=msg;x.className='notice '+(err?'err':'okmsg');x.classList.remove('hidden')}
function setMode(){document.querySelectorAll('.edit-only').forEach(e=>e.disabled=mode!=='edit');}
function initSelects(){renderSportChecks('newSport',[]);renderSportChecks('editSport',[]);$('fwSport').innerHTML=Object.entries(SPORTS).map(([k,[n]])=>`<option value="${k}">${n}</option>`).join('');renderEditRoleOptions();}
function renderSportChecks(id,selected=[]){const box=$(id);if(!box)return;const values=new Set((Array.isArray(selected)?selected:[selected]).map(sportKey));box.innerHTML=Object.entries(SPORTS).map(([k,[label]])=>`<label class="sport-check"><input type="checkbox" value="${k}" ${values.has(k)?'checked':''}><span>${esc(label)}</span></label>`).join('')}
function getCheckedSports(id){return [...($(id)?.querySelectorAll('input[type=checkbox]:checked')||[])].map(x=>x.value)}
function primarySport(scopes){return scopes.includes('handmade')?'handmade':(scopes[0]||'')}
function scopesOf(u){const list=Array.isArray(u?.sportScopes)?u.sportScopes:[];const legacy=sportKey(u?.sportScope||u?.assignedSport||'');return [...new Set([...list.map(sportKey),...(legacy?[legacy]:[])].filter(k=>k in SPORTS))]}
async function loadProfile(user){const s=await db.ref(`${AUTH_ROOT}/users/${user.uid}`).once('value');return s.val()||{uid:user.uid,email:user.email,role:'VIEWER'}}
async function onUser(user){window.dispatchEvent(new CustomEvent('topkey:admin-auth',{detail:{admin:false}}));$('logout').classList.toggle('hidden',!user);if(!user){$('loginCard').classList.remove('hidden');$('app').classList.add('hidden');$('denied').classList.add('hidden');$('who').textContent='Chưa đăng nhập';return}me=await loadProfile(user);mode=access(me);$('who').textContent=`${me.displayName||me.email||user.email} · ${roleKey(me.role)} · ${mode==='edit'?'EDIT':mode==='view'?'VIEW':'NO ACCESS'}`;$('loginCard').classList.add('hidden');if(mode==='none'){$('denied').classList.remove('hidden');$('app').classList.add('hidden');return}$('denied').classList.add('hidden');$('app').classList.remove('hidden');setMode();window.dispatchEvent(new CustomEvent('topkey:admin-auth',{detail:{admin:mode==='edit'&&roleKey(me.role)==='ADMIN',uid:user.uid}}));await Promise.all([loadUsers(),loadRoles(),loadClubConfig(),loadHubAppearance()]);clearSelectedUser();}
async function loadUsers(){const s=await db.ref(`${AUTH_ROOT}/users`).once('value');users=Object.fromEntries(Object.entries(s.val()||{}).map(([uid,u])=>[uid,{...u,uid}]));renderUsers()}
async function loadRoles(){const s=await db.ref(`${AUTH_ROOT}/rolePresets`).once('value');roles=s.val()||{};renderRoles();renderRoleOptions()}
function renderRoleOptions(){for(const id of ['newRole']){const sel=$(id),cur=sel.value;sel.querySelectorAll('[data-custom]').forEach(o=>o.remove());for(const[k,r]of Object.entries(roles)){const o=document.createElement('option');o.value=k;o.textContent=`${r.name||k} (${k})`;o.dataset.custom='1';sel.appendChild(o)}if([...sel.options].some(o=>o.value===cur))sel.value=cur}renderEditRoleOptions()}
function renderEditRoleOptions(){const sel=$('editRole');if(!sel)return;const cur=sel.value,all=[...BUILTIN,...Object.keys(roles).filter(k=>!BUILTIN.includes(k))];sel.innerHTML=all.map(k=>`<option value="${esc(k)}">${esc(roles[k]?.name||k)}</option>`).join('');if([...sel.options].some(o=>o.value===cur))sel.value=cur}
function renderUsers(){$('users').innerHTML=Object.values(users).sort((a,b)=>String(a.displayName||a.email).localeCompare(String(b.displayName||b.email),'vi')).map(u=>{const scopes=scopesOf(u);return `<div class="user"><div><b>${esc(u.displayName||u.email)}</b><div class="muted">${esc(u.email)} · ${esc(u.role||'VIEWER')}${scopes.length?' · '+scopes.map(k=>esc(SPORTS[k]?.[0]||k)).join(' + '):''} · ${u.active===false?'DISABLED':'ACTIVE'}</div></div><div class="row"><button class="btn" data-reset="${esc(u.uid)}">Gửi reset mật khẩu</button><button class="btn" data-user="${esc(u.uid)}">Quyền</button></div></div>`}).join('');document.querySelectorAll('[data-user]').forEach(b=>b.onclick=()=>selectUser(b.dataset.user).catch(e=>toast('Không nạp được tài khoản: '+(e.message||e),true)));document.querySelectorAll('[data-reset]').forEach(b=>b.onclick=()=>sendResetPassword(b.dataset.reset))}
async function sendResetPassword(uid){const u=users[uid];if(!u?.email)return alert('Tài khoản chưa có email');if(mode!=='edit')return alert('Tài khoản chỉ có quyền xem Quản trị hệ thống.');if(!confirm('Gửi email đặt lại mật khẩu tới '+u.email+'?'))return;try{await auth.sendPasswordResetEmail(u.email);alert('Đã gửi email đặt lại mật khẩu tới '+u.email)}catch(e){alert('Không gửi được email reset: '+(e.message||e))}}
async function selectUser(uid){
 const version=++selectionVersion;
 selectedUid='';editorTarget='';$('selectedAccountEditor').classList.add('hidden');
 $('permEditor').textContent='Đang nạp tài khoản...';
 const snap=await db.ref(`${AUTH_ROOT}/users/${uid}`).once('value');
 if(version!==selectionVersion)return;
 const u=snap.val();if(!u){clearSelectedUser();throw new Error('Không tìm thấy hồ sơ tài khoản');}
 selectedUid=uid;roleEditing='';editorTarget='user';users[uid]={...u,uid};
 renderEditRoleOptions();
 const role=roleKey(u.role)||'VIEWER';
 if(![...$('editRole').options].some(x=>x.value===role)){
  const option=document.createElement('option');option.value=role;option.textContent=role;$('editRole').appendChild(option);
 }
 $('editDisplayName').value=u.displayName||'';$('editEmail').value=u.email||'';
 $('editRole').value=role;renderSportChecks('editSport',scopesOf(u));
 $('editActive').value=u.active===false?'false':'true';toggleEditSport();
 $('selectedUser').textContent=`${u.displayName||u.email} · ${u.role||'VIEWER'}`;
 $('selectedAccountState').textContent=`Đang sửa: ${u.displayName||u.email}`;
 $('selectedAccountHint').textContent=`UID: ${uid} · ${u.email||''}`;
 $('selectedAccountEditor').classList.remove('hidden');renderPerm(norm(u.permissions,role));
 $('selectedAccountEditor').scrollIntoView({behavior:'smooth',block:'start'});
}
function toggleEditSport(){const role=roleKey($('editRole')?.value),isBtc=(roles[role]?.baseRole||role)==='BTC';$('editSportWrap')?.classList.toggle('hidden',!isBtc);}
function toggleNewSport(){const role=roleKey($('newRole')?.value),isBtc=(roles[role]?.baseRole||role)==='BTC';$('newSportWrap')?.classList.toggle('hidden',!isBtc);}
function clearSelectedUser(){selectionVersion++;selectedUid='';editorTarget='';$('selectedUser').textContent='Chưa chọn tài khoản';$('selectedAccountState')&&($('selectedAccountState').textContent='Chưa chọn tài khoản');$('selectedAccountEditor')?.classList.add('hidden');$('permEditor').innerHTML='<div class="notice">Chọn một tài khoản ở mục <b>Tài khoản Firebase Auth dùng chung</b> để nạp toàn bộ cấu hình và quyền chỉnh sửa.</div>';}
function renderPerm(p){const box=$('permEditor');box.innerHTML=Object.keys(MODULES).map(m=>`<div class="perm-group"><div class="perm-head"><b>${esc(LABELS[m]||m)}</b><select data-mod="${m}">${opt(p.modules[m])}</select></div>${MODULES[m].map(d=>`<div class="perm-detail"><span>${esc(d)}</span><select data-det="${m}:${d}">${opt(p.details[m+':'+d])}</select></div>`).join('')}</div>`).join('');box.querySelectorAll('[data-mod]').forEach(s=>s.onchange=()=>{const v=s.value,m=s.dataset.mod;box.querySelectorAll(`[data-det^="${m}:"]`).forEach(x=>x.value=v)})}
function opt(v){return['none','view','edit'].map(x=>`<option value="${x}" ${x===level(v)?'selected':''}>${x==='none'?'Ẩn':x==='view'?'Chỉ xem':'Chỉnh sửa'}</option>`).join('')}
function collectPerm(){const raw=editorTarget==='user'?users[selectedUid]?.permissions:roles[roleEditing]?.permissions;let p={modules:{...raw?.modules},details:{...raw?.details}};$('permEditor').querySelectorAll('[data-mod]').forEach(x=>p.modules[x.dataset.mod]=x.value);$('permEditor').querySelectorAll('[data-det]').forEach(x=>p.details[x.dataset.det]=x.value);return p}
async function createUser(e){e.preventDefault();if(mode!=='edit')return;const f=new FormData(e.target),role=roleKey(f.get('role')),scopes=getCheckedSports('newSport'),sport=primarySport(scopes);if(role==='ADMIN'&&roleKey(me?.role)!=='ADMIN')return alert('Chỉ ADMIN hệ thống được tạo tài khoản ADMIN');if((roles[role]?.baseRole||role)==='BTC'&&!scopes.length)return alert('BTC phải được tích ít nhất một trang/môn phụ trách.');const name='sysadmin-'+Date.now(),app=firebase.initializeApp(CFG,name);try{const a=app.auth(),cred=await a.createUserWithEmailAndPassword(String(f.get('email')).trim(),String(f.get('password'))),profile={uid:cred.user.uid,email:String(f.get('email')).trim(),displayName:String(f.get('displayName')).trim(),role,active:true,createdAt:Date.now(),permissions:roles[role]?.permissions?norm(roles[role].permissions,roles[role].baseRole||'VIEWER'):defaults(role)};if((roles[role]?.baseRole||role)==='BTC'){profile.sportScopes=scopes;profile.sportAccess=Object.fromEntries(scopes.map(k=>[k,true]));profile.sportScope=profile.assignedSport=sport;}await db.ref(`${AUTH_ROOT}/users/${profile.uid}`).set(profile);await a.signOut();e.target.reset();await loadUsers();alert('Đã tạo tài khoản')}finally{await app.delete()}}
async function saveUserPerm(closeAfter=false){
 if(mode!=='edit'||!selectedUid||editorTarget!=='user')return alert('Chọn và nạp tài khoản trước khi lưu');
 const uid=selectedUid,version=selectionVersion,u=users[uid];
 if(roleKey(u?.role)==='ADMIN'&&roleKey(me?.role)!=='ADMIN')return alert('Chỉ ADMIN hệ thống được sửa quyền tài khoản ADMIN');
 const role=roleKey($('editRole').value)||'VIEWER',scopes=getCheckedSports('editSport'),sport=primarySport(scopes),isBtc=(roles[role]?.baseRole||role)==='BTC';
 if(role==='ADMIN'&&roleKey(me?.role)!=='ADMIN')return alert('Chỉ ADMIN hệ thống được gán vai trò ADMIN');
 if(isBtc&&!scopes.length)return alert('BTC phải được tích ít nhất một trang/môn phụ trách.');
 const after={displayName:$('editDisplayName').value.trim()||u.displayName||u.email,role,active:$('editActive').value!=='false',permissions:collectPerm(),updatedAt:Date.now(),updatedBy:auth.currentUser.uid,sportScopes:isBtc?scopes:null,sportAccess:isBtc?Object.fromEntries(scopes.map(k=>[k,true])):null,sportScope:isBtc?sport:null,assignedSport:isBtc?sport:null};
 await db.ref(`${AUTH_ROOT}/users/${uid}`).update(after);await loadUsers();
 if(version===selectionVersion){if(closeAfter)clearSelectedUser();else await selectUser(uid)}
 alert('Đã lưu toàn bộ cấu hình tài khoản');
}
function renderRoles(){const sel=$('roleSelect');sel.innerHTML='<option value="">-- Chọn role --</option>'+Object.entries(roles).map(([k,r])=>`<option value="${esc(k)}">${esc(r.name||k)} · ${esc(k)}</option>`).join('');$('roleList').innerHTML=Object.entries(roles).map(([k,r])=>`<div class="role-row"><span><b>${esc(r.name||k)}</b><div class="muted">${esc(r.description||'')}</div></span><span class="pill">${esc(k)}</span></div>`).join('')||'<div class="muted">Chưa có role tùy chỉnh.</div>'}
async function newRole(){if(mode!=='edit')return;let name=$('roleName').value.trim(),id=roleKey($('roleId').value||name),base=roleKey($('roleBase').value),desc=$('roleDesc').value.trim();if(!name||!id)return alert('Nhập tên role');if(BUILTIN.includes(id))return alert('Không ghi đè role hệ thống');let row={id,name,description:desc,baseRole:base,permissions:defaults(base),createdAt:roles[id]?.createdAt||Date.now(),updatedAt:Date.now(),updatedBy:auth.currentUser.uid};await db.ref(`${AUTH_ROOT}/rolePresets/${id}`).set(row);await loadRoles();$('roleSelect').value=id;clearSelectedUser();roleEditing=id;editorTarget='role';renderPerm(row.permissions);}
function loadRole(){let id=$('roleSelect').value,r=roles[id];if(!r)return;clearSelectedUser();roleEditing=id;editorTarget='role';renderPerm(norm(r.permissions,r.baseRole));$('roleName').value=r.name||id;$('roleId').value=id;$('roleDesc').value=r.description||'';$('roleBase').value=r.baseRole||'VIEWER';}
async function saveRole(){if(mode!=='edit'||!roleEditing||editorTarget!=='role')return alert('Nạp quyền role trước khi lưu');let r=roles[roleEditing];await db.ref(`${AUTH_ROOT}/rolePresets/${roleEditing}`).set({...r,permissions:collectPerm(),updatedAt:Date.now(),updatedBy:auth.currentUser.uid});await loadRoles();alert('Đã lưu quyền role')}
async function applyRole(){if(mode!=='edit'||!roleEditing)return alert('Chọn role');let r=roles[roleEditing],up={};for(const u of Object.values(users))if(roleKey(u.role)===roleEditing)up[`${AUTH_ROOT}/users/${u.uid}/permissions`]=norm(r.permissions,r.baseRole);if(!Object.keys(up).length)return alert('Không có tài khoản dùng role');if(confirm('Ghi đè quyền riêng của các tài khoản đang dùng role này?')){await db.ref().update(up);await loadUsers();alert('Đã áp dụng')}}
async function deleteRole(){if(mode!=='edit'||!roleEditing)return;for(const u of Object.values(users))if(roleKey(u.role)===roleEditing)return alert('Role đang được tài khoản sử dụng');if(confirm('Xóa role '+roleEditing+'?')){await db.ref(`${AUTH_ROOT}/rolePresets/${roleEditing}`).remove();roleEditing='';await loadRoles()}}
function download(name,obj){const b=new Blob([JSON.stringify(obj,null,2)],{type:'application/json'}),u=URL.createObjectURL(b),a=document.createElement('a');a.href=u;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
async function exportBackup(){const scope=$('backupScope').value,tid=$('backupTid').value.trim(),stamp=new Date().toISOString().replace(/[:.]/g,'-');let data;if(scope==='shared'){const keys=['users','rolePresets','security','tournamentIndex','associationDashboard'],vals=await Promise.all(keys.map(k=>db.ref(`${AUTH_ROOT}/${k}`).once('value'))),v=Object.fromEntries(keys.map((k,i)=>[k,vals[i].val()||{}]));data={type:'TOPKEY_SYSTEM_SHARED',exportedAt:Date.now(),data:v}}else{let root=SPORTS[scope][1];if(tid){const path=`${root}/tournaments/${tid}`,dataSnap=await db.ref(path).once('value');data={type:'TOPKEY_SPORT_BACKUP',sport:scope,tid,path,exportedAt:Date.now(),data:dataSnap.val()}}else{const [ts,ps]=await Promise.all([db.ref(`${root}/tournaments`).once('value'),db.ref(`${root}/clubPlan`).once('value')]);data={type:'TOPKEY_SPORT_BACKUP_V2',sport:scope,tid:null,root,exportedAt:Date.now(),data:{tournaments:ts.val()||{},clubPlan:ps.val()||null}}}}download(`TOPKEY_Backup_${scope}_${tid||'ALL'}_${stamp}.json`,data)}
async function importBackup(file){if(mode!=='edit'||!file)return;const j=JSON.parse(await file.text());if(!confirm(`RESTORE dữ liệu từ backup ${j.type||''}? Dữ liệu hiện tại có thể bị ghi đè.`))return;if(j.type==='TOPKEY_SYSTEM_SHARED'){const up={};for(const k of ['users','rolePresets','security','tournamentIndex','associationDashboard'])if(k in(j.data||{}))up[`${AUTH_ROOT}/${k}`]=j.data[k];await db.ref().update(up)}else if(j.type==='TOPKEY_SPORT_BACKUP_V2'&&j.root){const up={};up[`${j.root}/tournaments`]=j.data?.tournaments||{};up[`${j.root}/clubPlan`]=j.data?.clubPlan||null;await db.ref().update(up)}else if(j.path){await db.ref(j.path).set(j.data)}else throw new Error('Backup không hợp lệ');alert('Restore hoàn tất')}
async function fwLoad(){const sport=$('fwSport').value,tid=$('fwTid').value.trim()||'main_2026',root=SPORTS[sport][1];const [c,s]=await Promise.all([db.ref(`${root}/tournaments/${tid}/config/security`).once('value'),db.ref(`${AUTH_ROOT}/security/firewalls/${sport}/${tid}`).once('value')]);let v=c.val()||{};$('fwEnabled').checked=!!v.enabled;$('fwCopy').checked=!!v.copyProtection;$('fwMsg').textContent=`Đã nạp ${SPORTS[sport][0]} / ${tid}. ${s.exists()?'Đã có mật khẩu firewall.':'Chưa có mật khẩu firewall.'}`}
async function hashPw(password,salt,iterations=120000){const enc=new TextEncoder(),key=await crypto.subtle.importKey('raw',enc.encode(password),'PBKDF2',false,['deriveBits']),bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:enc.encode(salt),iterations,hash:'SHA-256'},key,256);return Array.from(new Uint8Array(bits),b=>b.toString(16).padStart(2,'0')).join('')}
async function fwSave(){if(mode!=='edit')return;const sport=$('fwSport').value,tid=$('fwTid').value.trim()||'main_2026',root=SPORTS[sport][1],cfgSnap=await db.ref(`${root}/tournaments/${tid}/config`).once('value'),cfg=cfgSnap.val()||{};cfg.security={...(cfg.security||{}),enabled:$('fwEnabled').checked,copyProtection:$('fwCopy').checked,updatedAt:Date.now()};let up={[`${root}/tournaments/${tid}/config`]:cfg},pw=$('fwPassword').value;if(pw){if(pw.length<8)return alert('Mật khẩu tối thiểu 8 ký tự');let salt=crypto.getRandomValues(new Uint32Array(4)).join('-'),iterations=120000,hash=await hashPw(pw,salt,iterations);up[`${AUTH_ROOT}/security/firewalls/${sport}/${tid}`]={salt,hash,iterations,updatedAt:Date.now(),updatedBy:auth.currentUser.uid}}await db.ref().update(up);$('fwPassword').value='';await fwLoad();alert('Đã lưu firewall')}

let hubBgData='';
function hubPreview(v){const el=$('hubBgPreview'),bg=String(v||'').trim();if(!el)return;el.style.backgroundImage=bg?`linear-gradient(#07142688,#071426aa),url(${JSON.stringify(bg)})`:'';el.textContent=bg?'Ảnh nền hiện tại':'Chưa có ảnh nền tùy chỉnh'}
async function loadHubAppearance(){const snap=await db.ref(`${AUTH_ROOT}/associationDashboard/hubAppearance`).once('value'),a=snap.val()||{};$('hubEyebrow').value=a.eyebrow||'TOPKEY SPORTS HUB · VNEXT 2026';$('hubTitle').value=a.title||'HỆ THỐNG QUẢN LÝ THỂ THAO & HOẠT ĐỘNG XÃ ĐOÀN';$('hubBgUrl').value=a.background&&/^https?:/.test(a.background)?a.background:'';hubBgData=a.background&&!/^https?:/.test(a.background)?a.background:'';hubPreview(a.background||'');$('hubAppearanceMsg').textContent='Đã nạp cấu hình giao diện Hub.'}
function compressHubImage(file){return new Promise((resolve,reject)=>{const r=new FileReader();r.onerror=reject;r.onload=()=>{const im=new Image();im.onerror=reject;im.onload=()=>{const max=1600,scale=Math.min(1,max/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.round(im.width*scale);c.height=Math.round(im.height*scale);c.getContext('2d').drawImage(im,0,0,c.width,c.height);resolve(c.toDataURL('image/webp',.72))};im.src=r.result};r.readAsDataURL(file)})}
async function saveHubAppearance(){if(mode!=='edit')return alert('Tài khoản chỉ có quyền xem.');const background=($('hubBgUrl').value.trim()||hubBgData||'');const row={eyebrow:$('hubEyebrow').value.trim(),title:$('hubTitle').value.trim(),background,updatedAt:Date.now(),updatedBy:auth.currentUser.uid};await db.ref(`${AUTH_ROOT}/associationDashboard/hubAppearance`).set(row);hubPreview(background);$('hubAppearanceMsg').textContent='✓ Đã lưu. Hub sẽ áp dụng ở lần tải/cập nhật tiếp theo.'}
async function loadClubConfig(){
  if(mode==='none')return;
  const snap=await db.ref(`${AUTH_ROOT}/associationDashboard`).once('value');
  const meta=snap.val()||{};
  $('clubOrgName').value=meta.orgName||'Xã đoàn TOPKEY';
  $('clubConfigRows').innerHTML=Object.entries(SPORTS).map(([key,[name]])=>{
    const c=(meta.clubs||{})[key]||{};
    return `<div class="perm-group"><div class="perm-head"><b>${esc(name)}</b><span class="pill">${esc(key)}</span></div><div class="grid" style="margin-top:8px"><div class="field"><label>Tên CLB</label><input data-club="${key}" data-field="displayName" value="${esc(c.displayName||name+' Club')}"></div><div class="field"><label>Năm thành lập</label><input data-club="${key}" data-field="foundedYear" type="number" min="1900" max="2100" value="${esc(c.foundedYear||'')}"></div><div class="field"><label>Trưởng BTC / Phụ trách</label><input data-club="${key}" data-field="headOrganizer" value="${esc(c.headOrganizer||'')}"></div><div class="field"><label>Trạng thái</label><label class="row"><input data-club="${key}" data-field="active" type="checkbox" style="width:auto" ${c.active===false?'':'checked'}> Đang hoạt động</label></div></div></div>`
  }).join('');
  if(mode!=='edit'){$('clubOrgName').disabled=true;$('clubConfigRows').querySelectorAll('input').forEach(x=>x.disabled=true)}else $('clubOrgName').disabled=false;
  $('clubMsg').textContent='Đã nạp cấu hình CLB.';
}
async function saveClubConfig(){
  if(mode!=='edit')return alert('Tài khoản chỉ có quyền xem Quản trị hệ thống.');
  const clubs={};
  document.querySelectorAll('#clubConfigRows [data-club]').forEach(el=>{
    const k=el.dataset.club,f=el.dataset.field;clubs[k]??={};
    clubs[k][f]=el.type==='checkbox'?el.checked:(f==='foundedYear'?(el.value?Number(el.value):''):el.value.trim());
  });
  const orgName=$('clubOrgName').value.trim()||'Xã đoàn TOPKEY';
  await db.ref(`${AUTH_ROOT}/associationDashboard`).update({orgName,clubs,updatedAt:Date.now(),updatedBy:auth.currentUser.uid});
  $('clubMsg').textContent='✓ Đã lưu cấu hình xã đoàn & CLB. Dashboard Hub sẽ dùng cấu hình mới ở lần cập nhật tiếp theo.';
}


const TEST_PREFIX='__topkey_test_';
let lastTestUrl='';
function testSelected(){return [...document.querySelectorAll('#testDataOptions input:checked')].map(x=>x.value)}
function testEstimate(){
 const n=Math.max(2,Math.min(128,Number($('testTeams')?.value)||2)),g=Math.max(1,Math.min(n,Number($('testGroups')?.value)||1)),p=Math.max(1,Math.min(30,Number($('testPlayers')?.value)||1));
 const sizes=Array.from({length:g},(_,i)=>Math.ceil((n-i)/g)).filter(x=>x>0);
 const matches=sizes.reduce((sum,size)=>sum+size*(size-1)/2,0);
 const format=$('testFormat').value;
 const suffix=format==='round_robin_ko'?' + 2 trận bán kết (chung kết chờ kết quả)':format==='knockout'?' · nhánh loại trực tiếp mô phỏng':'';
 $('testDataPreview').textContent=`Dự kiến: ${n} đội · ${n*p} thành viên · ${format==='knockout'?Math.floor(n/2):matches} trận vòng đầu${suffix}. Chỉ tạo các nhóm đã tick.`;
}
function makeTestDataset({sport,tid,title,teamCount,playersPerTeam,groupCount,format,selected}){
 const now=Date.now(),day=n=>new Date(now+n*86400000).toISOString().slice(0,10),data={};
 const teams={},matches={},courts={},standings={},finance={},announcements={};
 const names=['Alpha','Bravo','Charlie','Delta','Echo','Foxtrot','Golf','Hotel','India','Juliet','Kilo','Lima','Mike','November','Oscar','Papa'];
 const ids=Array.from({length:teamCount},(_,i)=>'qa_team_'+String(i+1).padStart(3,'0'));
 if(selected.includes('teams')||selected.includes('matches')||selected.includes('standings')){
  ids.forEach((id,i)=>{
   const players=Array.from({length:playersPerTeam},(_,j)=>({id:`${id}_p${j+1}`,name:`QA VĐV ${i+1}-${j+1}`,number:j+1,dept:i%2?'Sản xuất':'Văn phòng',testLab:true}));
   const group=String.fromCharCode(65+(i%groupCount));
   teams[id]={id,code:`QA${String(i+1).padStart(3,'0')}`,name:`Đội ${names[i%names.length]} ${i+1}`,group,category:'OPEN',dept:i%2?'Sản xuất':'Văn phòng',p1:players[0]?.name||'',p2:players[1]?.name||'',players:selected.includes('players')?players:[],checkedIn:true,withdrawn:false,createdAt:now,testLab:true};
  });
 }
 if(selected.includes('tournament'))data.config={title,location:'TOPKEY QA Sandbox',tournamentStatus:'ACTIVE',publicMode:true,rulesLocked:false,rules:{bestOf:3,points:21,winBy:2,cap:30},format,groupCount,testLab:{enabled:true,build:'configurable-test-data-v1',tid,sport,createdAt:now,createdBy:auth.currentUser.uid,selected}};
 if(selected.includes('teams'))data.teams=teams;
 if(selected.includes('players')){if(!data.teams)data.teams=teams;data.config={...(data.config||{}),testLab:{...(data.config?.testLab||{}),playersPerTeam}}}
 if(selected.includes('courts')){for(let i=1;i<=Math.min(16,Math.max(2,Math.ceil(teamCount/4)));i++)courts['qa_court_'+i]={id:'qa_court_'+i,name:`Sân test ${i}`,status:'AVAILABLE',activeMatchId:'',testLab:true};data.courts=courts}
 if(selected.includes('matches')||selected.includes('results')){
  let seq=0;const groups=Array.from({length:groupCount},(_,g)=>ids.filter((_,i)=>i%groupCount===g));
  const add=(a,b,stage='GROUP',status='SCHEDULED')=>{const id='qa_match_'+String(++seq).padStart(4,'0'),finished=status==='FINISHED';matches[id]={id,code:`QA-${String(seq).padStart(3,'0')}`,teamAId:a,teamBId:b,category:'OPEN',stage,date:day(Math.floor((seq-1)/8)),time:`${String(8+Math.floor((seq-1)%8)).padStart(2,'0')}:00`,courtId:selected.includes('courts')?'qa_court_'+(1+((seq-1)%Math.max(1,Object.keys(courts).length))):'',status,sets:finished?[{a:21,b:15,finished:true},{a:21,b:18,finished:true}]:[],winnerId:finished?a:'',createdAt:now,testLab:true}}
  if(format==='knockout'){
   for(let i=0;i+1<ids.length;i+=2)add(ids[i],ids[i+1],'KNOCKOUT_R1',selected.includes('results')&&i===0?'FINISHED':'SCHEDULED');
  }else{
   groups.forEach(group=>{for(let i=0;i<group.length;i++)for(let j=i+1;j<group.length;j++)add(group[i],group[j],'GROUP',selected.includes('results')&&seq%3===0?'FINISHED':'SCHEDULED')});
   if(format==='round_robin_ko'&&groups.length>=2&&groups.every(g=>g.length>=2)){
    const q=[groups[0][0],groups[0][1],groups[1][0],groups[1][1]];
    add(q[0],q[3],'SEMIFINAL',selected.includes('results')?'FINISHED':'SCHEDULED');
    add(q[2],q[1],'SEMIFINAL','SCHEDULED');
   }
  }
  data.matches=matches;
 }
 if(selected.includes('standings')){
  ids.forEach((id,i)=>standings[id]={teamId:id,rank:i+1,played:0,wins:0,losses:0,setDiff:0,pointDiff:0,points:0,testLab:true});
  for(const match of Object.values(matches)){if(match.status!=='FINISHED')continue;const a=standings[match.teamAId],b=standings[match.teamBId];if(!a||!b)continue;a.played++;b.played++;a.wins++;b.losses++;a.points+=3;}
  Object.values(standings).sort((a,b)=>b.points-a.points||b.wins-a.wins).forEach((row,index)=>row.rank=index+1);
  data.standings=standings;
 }
 if(selected.includes('finance'))data.finance={qa_income:{id:'qa_income',seq:1,date:day(0),type:'INCOME',category:'Tài trợ test',amount:10000000,note:'Dữ liệu giả lập',status:'PAID',testLab:true},qa_expense:{id:'qa_expense',seq:2,date:day(0),type:'EXPENSE',category:'Chi phí test',amount:2500000,note:'Dữ liệu giả lập',status:'PAID',testLab:true}};
 if(selected.includes('announcements'))data.announcements={qa_notice:{id:'qa_notice',title:'Thông báo kiểm thử',body:`Dữ liệu giả lập cho ${title} · ${tid}`,level:'INFO',createdAt:now,author:'TOPKEY Test Lab',testLab:true}};
 data.testLab={enabled:true,tid,sport,build:'configurable-test-data-v1',createdAt:now,createdBy:auth.currentUser.uid,selected,counts:{teams:teamCount,players:selected.includes('players')?teamCount*playersPerTeam:0,matches:Object.keys(matches).length,courts:Object.keys(courts).length}};
 return data;
}
async function createTestData(){
 if(mode!=='edit'||roleKey(me?.role)!=='ADMIN')return alert('Chỉ ADMIN hệ thống được tạo dữ liệu test.');
 const sport=$('testSport').value,root=SPORTS[sport]?.[1];if(!root)return alert('Môn chưa có cấu hình dữ liệu.');
 const selected=testSelected();if(!selected.length)return alert('Chọn ít nhất một nhóm dữ liệu cần tạo.');
 const teamCount=Math.max(2,Math.min(128,Number($('testTeams').value)||2)),playersPerTeam=Math.max(1,Math.min(30,Number($('testPlayers').value)||1)),groupCount=Math.max(1,Math.min(teamCount,Number($('testGroups').value)||1)),format=$('testFormat').value,title=$('testTitle').value.trim()||'TOPKEY · Giải kiểm thử';
 if(format==='knockout'&&(teamCount&(teamCount-1))!==0)return alert('Với khung loại trực tiếp mô phỏng, số đội phải là lũy thừa của 2 (4, 8, 16, 32...).');
 if(format==='round_robin_ko'&&(groupCount<2||teamCount<4||Math.floor(teamCount/groupCount)<2))return alert('Vòng bảng + bán kết cần ít nhất 2 bảng và tối thiểu 2 đội mỗi bảng.');
 if((selected.includes('matches')||selected.includes('results')||selected.includes('standings'))&&!selected.includes('teams'))return alert('Để tạo lịch hoặc BXH, vui lòng tick thêm Đội / đơn vị.');
 if(selected.includes('players')&&!selected.includes('teams'))return alert('Để tạo VĐV, vui lòng tick thêm Đội / đơn vị.');
 const tid=TEST_PREFIX+sport+'_'+Date.now().toString(36),ref=db.ref(`${root}/tournaments/${tid}`);
 if(!confirm(`Tạo dữ liệu test riêng cho ${sport.toUpperCase()}?\nĐội: ${teamCount}\nThành viên/đội: ${playersPerTeam}\nSố bảng: ${groupCount}\nNhóm dữ liệu: ${selected.join(', ')}\n\nDữ liệu sẽ nằm trong namespace ${tid} và không ghi đè giải thật.`))return;
 $('testDataCreate').disabled=true;$('testDataStatus').textContent='Đang tạo dữ liệu test…';
 try{
  const payload=makeTestDataset({sport,tid,title,teamCount,playersPerTeam,groupCount,format,selected});
  await ref.transaction(current=>current===null?payload:undefined);
  const verify=(await ref.once('value')).val();if(!verify?.testLab?.enabled)throw new Error('Không xác minh được dữ liệu sau khi tạo.');
  lastTestUrl=`./sports/vnext/index.html?sport=${encodeURIComponent(sport)}&tid=${encodeURIComponent(tid)}&testlab=1`;
  $('testDataOpen').disabled=false;$('testDataStatus').textContent=`✓ Đã tạo và đọc xác minh. ID: ${tid} · ${payload.testLab.counts.teams} đội · ${payload.testLab.counts.players} thành viên · ${payload.testLab.counts.matches} trận. Nhóm: ${selected.join(', ')}.`;
  $('testDataOpen').onclick=()=>window.open(lastTestUrl,'_blank','noopener');
 }catch(e){$('testDataStatus').textContent='✕ Tạo dữ liệu thất bại: '+(e?.message||e);console.error('Test data builder',e)}
 finally{$('testDataCreate').disabled=false}
}

async function boot(){if(!firebase.apps.length)firebase.initializeApp(CFG);auth=firebase.auth();db=firebase.database();initSelects();$('loginForm').onsubmit=async e=>{e.preventDefault();try{await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);await auth.signInWithEmailAndPassword($('email').value.trim(),$('password').value)}catch(x){toast('Đăng nhập thất bại: '+x.message,true)}};$('logout').onclick=()=>auth.signOut();$('createUser').onsubmit=createUser;$('newRole').onchange=toggleNewSport;toggleNewSport();$('permSaveUser').onclick=()=>saveUserPerm(true).catch(e=>toast('Không lưu được quyền: '+(e.message||e),true));$('saveSelectedAccount').onclick=()=>saveUserPerm(true).catch(e=>toast('Không lưu được tài khoản: '+(e.message||e),true));$('clearSelectedUser').onclick=clearSelectedUser;$('editRole').onchange=toggleEditSport;$('roleNew').onclick=newRole;$('roleLoad').onclick=loadRole;$('roleSave').onclick=saveRole;$('roleApply').onclick=applyRole;$('roleDelete').onclick=deleteRole;$('roleSelect').onchange=()=>{if(editorTarget==='role'){editorTarget='';roleEditing='';$('permEditor').textContent='Bấm Nạp quyền để chỉnh sửa vai trò đã chọn.'}};$('testTeams').oninput=testEstimate;$('testPlayers').oninput=testEstimate;$('testGroups').oninput=testEstimate;$('testFormat').onchange=testEstimate;$('testDataCreate').onclick=()=>createTestData().catch(e=>{$('testDataStatus').textContent='✕ '+(e?.message||e)});$('testSelectAll').onchange=e=>document.querySelectorAll('#testDataOptions input').forEach(x=>x.checked=e.target.checked);document.querySelectorAll('#testDataOptions input').forEach(x=>x.onchange=()=>{$('testSelectAll').checked=[...document.querySelectorAll('#testDataOptions input')].every(x=>x.checked)});testEstimate();$('backupExport').onclick=exportBackup;$('backupImport').onchange=e=>importBackup(e.target.files[0]).catch(x=>alert(x.message));$('fwLoad').onclick=fwLoad;$('fwSave').onclick=fwSave;$('clubReload').onclick=()=>loadClubConfig().catch(x=>{$('clubMsg').textContent='Lỗi: '+x.message});$('clubSave').onclick=()=>saveClubConfig().catch(x=>{$('clubMsg').textContent='Lỗi: '+x.message});$('hubAppearanceLoad').onclick=()=>loadHubAppearance().catch(x=>{$('hubAppearanceMsg').textContent='Lỗi: '+x.message});$('hubAppearanceSave').onclick=()=>saveHubAppearance().catch(x=>{$('hubAppearanceMsg').textContent='Lỗi: '+x.message});$('hubBgClear').onclick=()=>{hubBgData='';$('hubBgUrl').value='';hubPreview('')};$('hubBgFile').onchange=async e=>{const f=e.target.files?.[0];if(!f)return;try{hubBgData=await compressHubImage(f);$('hubBgUrl').value='';hubPreview(hubBgData)}catch(x){alert('Không đọc được ảnh: '+x.message)}};auth.onAuthStateChanged(u=>onUser(u).catch(x=>{console.error(x);toast(x.message,true)}))}
boot();
})();