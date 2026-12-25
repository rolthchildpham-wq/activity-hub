(()=>{'use strict';
const BUILD=window.TopkeyRelease?.cacheTag||'',KEY='topkey_hub_session_v86',LEGACY='topkey_hub_sport_ticket';
const SPORT_LABELS={badminton:'🏸 Cầu lông',football:'⚽ Bóng đá',volleyball:'🏐 Bóng chuyền',running:'🏃 Chạy bộ',handmade:'🧶 DIY / Handmade',shuttle:'🪶 Đá cầu',cooking:'👨‍🍳 Nấu ăn'};
function sportFromLink(a){const h=a.getAttribute('href')||'';if(h.includes('/badminton/'))return'badminton';try{return new URL(h,location.href).searchParams.get('sport')||''}catch{return''}}
function nonce(){try{return crypto.randomUUID()}catch{return 'tk_'+Date.now()+'_'+Math.random().toString(36).slice(2)}}
function currentUid(){try{const u=window.firebase?.auth?.().currentUser;return u&&!u.isAnonymous?String(u.uid||''):''}catch{return''}}
function makeSession(sport){const n=nonce(),now=Date.now(),uid=currentUid(),s={sport,nonce:n,createdAt:now,touchedAt:now,phase:uid?'AUTHENTICATED':'SELECTED',authUid:uid,authenticatedAt:uid?now:0,loginStartedAt:0,build:BUILD};try{sessionStorage.setItem(KEY,JSON.stringify(s));sessionStorage.setItem(LEGACY,JSON.stringify({sport,nonce:n,at:now,build:BUILD}));for(const x of Object.keys(SPORT_LABELS))sessionStorage.removeItem('topkey_require_fresh_login_'+x)}catch{}return s}
function targetFor(a,sport,s){const u=new URL(a.getAttribute('href')||'',location.href);u.searchParams.set('entry','hub');u.searchParams.set('hubTicket',s.nonce);u.searchParams.set('sport',sport);u.searchParams.delete('guest');u.searchParams.set('v',BUILD);u.searchParams.set('__topkey_build',BUILD);return u}
function showLaunchError(message){
 let el=document.getElementById('topkey-release-health');
 if(!el){el=document.createElement('section');el.id='topkey-release-health';el.className='panel';el.style.cssText='margin-bottom:18px;border-color:#ef4444';(document.querySelector('main.wrap')||document.body).prepend(el)}
 el.classList.remove('hidden');el.innerHTML='<b>⚠️ Không thể mở phân hệ</b>';const detail=document.createElement('div');detail.className='muted';detail.style.marginTop='6px';detail.textContent=message;el.append(detail);el.scrollIntoView?.({behavior:'smooth',block:'center'});
}
function boot(){
 let navigating=false;
 document.addEventListener('click',async e=>{const a=e.target?.closest?.('a.sport');if(!a)return;const sport=sportFromLink(a);if(!sport)return;e.preventDefault();e.stopPropagation();if(navigating)return;
  const health=window.TopkeyReleaseHealth;if(!BUILD){showLaunchError('Thiếu release-runtime.js. Cần đồng bộ lại gói Hosting trước khi đăng nhập.');return}
  try{
   if(health?.ready){try{await health.ready}catch(err){console.warn('TOPKEY release probe failed; route guard remains active',err)}}
   if(health&&typeof health.canLaunch==='function'&&!health.canLaunch(sport)){
    const state=health.state||{},probeFailed=Array.isArray(state.errors)&&state.errors.length>0;
    if(!probeFailed){document.getElementById('topkey-release-health')?.scrollIntoView({behavior:'smooth',block:'center'});return}
    console.warn('TOPKEY release manifests unavailable; continuing to the version-enforcing sport entry guard');
   }else if(!health){console.warn('TOPKEY release coordinator unavailable; continuing to the version-enforcing sport entry guard')}
   navigating=true;const s=makeSession(sport),u=targetFor(a,sport,s);location.assign(u.toString())
  }catch(err){navigating=false;showLaunchError('Không thể chuyển đến màn hình đăng nhập: '+String(err?.message||err));console.warn('TOPKEY Hub entry blocked',err)}
 },true);
 const p=new URLSearchParams(location.search);if(p.get('access')==='denied'){const sport=p.get('sport')||'',n=document.createElement('section');n.className='panel';n.style.cssText='margin-bottom:18px;border-color:#ef4444';n.innerHTML=`<b>⛔ Không được quyền truy cập ${SPORT_LABELS[sport]||'môn đã chọn'}</b><div class="muted" style="margin-top:5px">Hãy chọn môn khác hoặc đăng nhập bằng tài khoản đã được ADMIN cấp đúng quyền.</div>`;document.querySelector('main.wrap')?.prepend(n)}
 if(p.get('reason')==='select-sport')document.documentElement.dataset.selectSport='1'
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.TopkeyHubFlow={build:BUILD,makeSession};
})();
