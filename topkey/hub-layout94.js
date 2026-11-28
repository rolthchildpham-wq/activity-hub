(()=>{'use strict';
const AUTH_ROOT='topkey_badminton_vnext_2026';
const HEADER_KEY='topkey_hub_header_collapsed_v120';
const mobileHeader=window.matchMedia?.('(max-width:650px)');
let headerToggle=null;
function compact(){const cards=document.querySelector('.cards'),exec=document.querySelector('#executive-dashboard');if(!cards||!exec)return;cards.classList.add('compact-sports');if(cards.nextElementSibling!==exec)exec.parentNode.insertBefore(cards,exec);const p=new URLSearchParams(location.search);if(p.get('reason')==='select-sport'){let n=cards.querySelector('.sport-picker-note');if(!n){n=document.createElement('div');n.className='sport-picker-note';cards.prepend(n)}n.textContent='ℹ️ Phiên chọn môn cũ đã hết hạn. Chọn lại môn để tiếp tục.';document.querySelectorAll('main.wrap>section.panel').forEach(x=>{if(/Hãy chọn môn từ Hub/.test(x.textContent||''))x.remove()})}}
function applyAppearance(v={}){const a=v.hubAppearance||v;const title=String(a.title||'').trim(),eyebrow=String(a.eyebrow||'').trim(),bg=String(a.background||'').trim();const h=document.querySelector('.brand-title h1'),e=document.querySelector('.brand-title .eyebrow');if(h&&title)h.textContent=title;if(e&&eyebrow)e.textContent=eyebrow;if(bg){document.body.style.setProperty('--hub-bg-image',`url(${JSON.stringify(bg)})`);document.body.classList.add('hub-custom-bg')}else document.body.classList.remove('hub-custom-bg')}
function canReadHubAppearance(profile={}) {
 const role=String(profile.role||'').toUpperCase();
 const modules=profile.permissions?.modules||{};
 const details=profile.permissions?.details||{};
 const modulePermission=modules.systemAdmin;
 const detailPermission=details['systemAdmin:access'];
 return role==='ADMIN'||[modulePermission,detailPermission].some(value=>value==='view'||value==='edit');
}
async function loadAppearanceForUser(user) {
 if(!user?.uid||!window.firebase)return;
 try {
  const db=firebase.database();
  const profileSnapshot=await db.ref(`${AUTH_ROOT}/users/${user.uid}`).once('value');
  if(!canReadHubAppearance(profileSnapshot.val()||{}))return;
  const appearanceSnapshot=await db.ref(`${AUTH_ROOT}/associationDashboard/hubAppearance`).once('value');
  applyAppearance(appearanceSnapshot.val()||{});
 } catch(e) {
  const code=String(e?.code||'').toLowerCase();
  const message=String(e?.message||'').toLowerCase();
  if(code!=='permission_denied'&&!message.includes('permission_denied'))console.warn('Hub appearance',e?.message||e);
 }
}
function loadAppearance(){
 if(!window.firebase||!firebase.auth)return;
 firebase.auth().onAuthStateChanged(user=>{if(user)void loadAppearanceForUser(user)});
}
function setHeaderCollapsed(value,{persist=true}={}){
 const header=document.querySelector('.top');if(!header)return false;
 const collapsed=!!mobileHeader?.matches&&!!value;
 header.classList.toggle('hub-header-collapsed',collapsed);
 if(headerToggle){headerToggle.setAttribute('aria-expanded',String(!collapsed));headerToggle.textContent=collapsed?'＋':'−';headerToggle.title=collapsed?'Mở rộng phần đầu trang':'Thu gọn phần đầu trang'}
 if(persist&&mobileHeader?.matches)try{localStorage.setItem(HEADER_KEY,collapsed?'1':'0')}catch{}
 return collapsed;
}
function setupHeaderToggle(){
 const header=document.querySelector('.top');if(!header)return;
 if(!headerToggle){headerToggle=document.createElement('button');headerToggle.type='button';headerToggle.className='hub-header-toggle';headerToggle.setAttribute('aria-label','Thu gọn hoặc mở rộng phần đầu trang');headerToggle.addEventListener('click',()=>setHeaderCollapsed(!header.classList.contains('hub-header-collapsed')));header.append(headerToggle)}
 let stored=null;try{stored=localStorage.getItem(HEADER_KEY)}catch{}
 setHeaderCollapsed(mobileHeader?.matches&&stored!=='0',{persist:false});
 mobileHeader?.addEventListener?.('change',event=>setHeaderCollapsed(event.matches&&stored!=='0',{persist:false}));
}
function boot(){setupHeaderToggle();compact();loadAppearance();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.TopkeyHubLayout94={compact,applyAppearance,setHeaderCollapsed};
})();
