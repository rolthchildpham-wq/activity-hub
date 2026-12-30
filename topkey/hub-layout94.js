(()=>{'use strict';
const AUTH_ROOT='topkey_badminton_vnext_2026';
const HEADER_KEY='topkey_hub_header_collapsed_v120';
const mobileHeader=window.matchMedia?.('(max-width:650px)');
let headerToggle=null;
const SPORT_ICON_SHAPES=new Map([
 [String.fromCodePoint(0x1F3F8),[['path',{d:'M18.5 3.5c-5.7 0-10.3 4.6-10.3 10.3 0 2.1 1.7 3.7 3.7 3.7 5.7 0 10.3-4.6 10.3-10.3V3.5z'}],['path',{d:'M3 21 14 10M7 17l-2-5M11 13 9 8'}]]],
 [String.fromCodePoint(0x26BD),[['circle',{cx:'12',cy:'12',r:'9'}],['path',{d:'m12 7 3 2-1 4h-4l-1-4 3-2zM3.5 9.5l4.5-.5M16 9l4.5.5M9 13l-2 6M14 13l2 6'}]]],
 [String.fromCodePoint(0x1F3D0),[['circle',{cx:'12',cy:'12',r:'9'}],['path',{d:'M5 5c4 2 7 6 8 13M19 5c-4 2-7 6-8 13M3 12h18'}]]],
 [String.fromCodePoint(0x1F3C3),[['circle',{cx:'15',cy:'4',r:'2'}],['path',{d:'m13 8-3 4 4 2 2 6M10 12l-5 1M14 14l-5 6M12 8l5 2 3-2'}]]],
 [String.fromCodePoint(0x1F9F6),[['circle',{cx:'12',cy:'12',r:'8.5'}],['path',{d:'M6 8c4 0 8 8 12 8M6 16c4 0 8-8 12-8M9 5l6 14'}]]],
 [String.fromCodePoint(0x1F3AC),[['rect',{x:'3',y:'5',width:'18',height:'14',rx:'2'}],['path',{d:'m10 9 5 3-5 3zM7 5l2 3M15 5l2 3M7 19l2-3M15 19l2-3'}]]],
 [String.fromCodePoint(0x1FAB6),[['path',{d:'M20 4C12 3 6 8 5 15c-.3 2.5 1.5 4.5 4 4 7-1 12-7 11-15Z'}],['path',{d:'M4 21 16 9M8 17l-1-4M12 13l-1-4'}]]],
 [String.fromCodePoint(0x1F468,0x200D,0x1F373),[['path',{d:'M6 11a4 4 0 1 1 7-3 4 4 0 1 1 5 3v9H6z'}],['path',{d:'M6 15h12M9 20v-5'}]]]
]);
function normalizeSportIcons(){
 const nodes=document.querySelectorAll('#topkey-sports .sport .emoji');
 nodes.forEach(node=>{
  if(node.dataset.tkSvgIcon==='1')return;
  const shapes=SPORT_ICON_SHAPES.get(String(node.textContent||'').trim());
  if(!shapes)return;
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
  svg.setAttribute('viewBox','0 0 24 24');
  svg.setAttribute('class','tk-uipro-sport-icon');
  svg.setAttribute('aria-hidden','true');
  svg.setAttribute('focusable','false');
  shapes.forEach(([tag,attrs])=>{
   const shape=document.createElementNS('http://www.w3.org/2000/svg',tag);
   Object.entries(attrs).forEach(([key,value])=>shape.setAttribute(key,value));
   svg.appendChild(shape);
  });
  node.replaceChildren(svg);
  node.setAttribute('aria-hidden','true');
  node.dataset.tkSvgIcon='1';
 });
}
function compact(){const cards=document.querySelector('.cards'),exec=document.querySelector('#executive-dashboard');if(!cards||!exec)return;cards.classList.add('compact-sports');if(cards.nextElementSibling!==exec)exec.parentNode.insertBefore(cards,exec);const p=new URLSearchParams(location.search);if(p.get('reason')==='select-sport'){let n=cards.querySelector('.sport-picker-note');if(!n){n=document.createElement('div');n.className='sport-picker-note';cards.prepend(n)}n.textContent='Thông tin: phiên chọn môn cũ đã hết hạn. Chọn lại môn để tiếp tục.';document.querySelectorAll('main.wrap>section.panel').forEach(x=>{if(/Hãy chọn môn từ Hub/.test(x.textContent||''))x.remove()})}}
function applyAppearance(v={}){const a=v.hubAppearance||v;const title=String(a.title||'').trim().replace(/\s*&\s*/g,' & ').replace(/\s+/g,' '),eyebrow=String(a.eyebrow||'').trim(),bg=String(a.background||'').trim();const h=document.querySelector('.brand-title h1'),e=document.querySelector('.brand-title .eyebrow');if(h&&title)h.textContent=title;if(e&&eyebrow)e.textContent=eyebrow;if(bg){document.body.style.setProperty('--hub-bg-image',`url(${JSON.stringify(bg)})`);document.body.classList.add('hub-custom-bg')}else document.body.classList.remove('hub-custom-bg')}
async function loadAppearance(){if(!window.firebase)return;try{const db=firebase.database(),s=await db.ref(`${AUTH_ROOT}/associationDashboard/hubAppearance`).once('value');applyAppearance(s.val()||{})}catch(e){console.warn('Hub appearance',e?.message||e)}}
function setHeaderCollapsed(value,{persist=true}={}){
 const header=document.querySelector('.top');if(!header)return false;
 const collapsed=!!mobileHeader?.matches&&!!value;
 header.classList.toggle('hub-header-collapsed',collapsed);
 if(headerToggle){headerToggle.setAttribute('aria-expanded',String(!collapsed));headerToggle.textContent=collapsed?'+':'−';headerToggle.setAttribute('aria-label',collapsed?'Mở rộng phần đầu trang':'Thu gọn phần đầu trang');headerToggle.title=collapsed?'Mở rộng phần đầu trang':'Thu gọn phần đầu trang'}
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
function boot(){setupHeaderToggle();compact();normalizeSportIcons();loadAppearance();}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
window.TopkeyHubLayout94={compact,applyAppearance,setHeaderCollapsed};
})();
