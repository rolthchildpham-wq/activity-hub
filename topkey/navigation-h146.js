/* H146: left rail and feature-tree navigation. Presentation only; no auth/data writes. */
(()=>{'use strict';
 if(window.TopkeyNavigationH146)return;
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
 const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
 const key='topkey_h146_nav_'+location.pathname.replace(/[^a-z0-9]/gi,'_');
 const mobile=()=>matchMedia('(max-width:700px)').matches;
 function makeTree(card,admin=false){
  const cls=admin?'tk146-admin-tree':'tk146-feature-tree';if($('.'+cls,card))return;
  const first=$('h2,h3,h4',card),items=[],seen=new Set();
  [...$$('h2,h3,h4',card).filter(x=>x!==first),...$$('label',card),...$$('button',card).filter(x=>!x.classList.contains('tk146-card-toggle')&&!x.classList.contains('tk146-admin-fold'))].forEach(el=>{
   const t=(el.textContent||'').trim().replace(/\s+/g,' ').slice(0,90);if(!t||seen.has(t)||el.closest('.'+cls))return;seen.add(t);
   if(!el.id)el.id='tk146-node-'+items.length+'-'+key.slice(-5);items.push({el,t});
  });
  if(!items.length)return;
  const d=document.createElement('details');d.className=cls;const s=document.createElement('summary');s.textContent='Cây tính năng trong thẻ ('+items.length+')';d.append(s);
  const ul=document.createElement('ul');items.forEach(({el,t})=>{const li=document.createElement('li'),a=document.createElement('a');a.href='#'+el.id;a.textContent=t;a.addEventListener('click',e=>{e.preventDefault();el.scrollIntoView({behavior:'smooth',block:'center'})});li.append(a);ul.append(li)});d.append(ul);
  if(first)first.insertAdjacentElement('afterend',d);else card.prepend(d);
 }
 function setupSportNav(){
  const shell=$('#app-shell'),bar=$('.topbar>.brand',shell),menu=$('.topbar>.nav',shell);if(!shell||!bar||!menu)return false;
  let btn=$('#tk146-nav-toggle',shell);if(!btn){btn=document.createElement('button');btn.type='button';btn.id='tk146-nav-toggle';btn.className='tk146-nav-toggle';bar.append(btn)}
  menu.id='tk146-navigation';
  const set=(collapsed,save=true)=>{document.body.classList.toggle('tk146-nav-collapsed',!!collapsed);btn.setAttribute('aria-expanded',String(!collapsed));btn.setAttribute('aria-label',collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng');btn.title=collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng';btn.textContent=collapsed?'☰':'‹';menu.setAttribute('aria-label','Điều hướng các phân hệ');$$('[data-tab]',menu).forEach(x=>{x.title=x.textContent.trim();x.setAttribute('aria-label',x.textContent.trim())});if(save)store.set(key,collapsed?'1':'0')};
  if(!btn.dataset.bound){btn.addEventListener('click',()=>set(!document.body.classList.contains('tk146-nav-collapsed')));btn.dataset.bound='1'}
  set(mobile()?true:store.get(key)==='1',false);
  if(!menu.dataset.bound){menu.addEventListener('click',e=>{if(mobile()&&e.target.closest('[data-tab]'))set(true)});menu.dataset.bound='1'}
  return true;
 }
 function setupAdminNav(){
  const menu=$('.section-nav'),top=$('.topin');if(!menu||!top)return false;
  let btn=$('#tk146-admin-toggle');if(!btn){btn=document.createElement('button');btn.type='button';btn.id='tk146-admin-toggle';btn.className='tk146-admin-toggle';btn.textContent='☰';btn.setAttribute('aria-controls','tk146-admin-navigation');top.append(btn)}
  menu.id='tk146-admin-navigation';
  const icons=['♙','↻','⇩','▣','⚑','▤','⚙','▦','♧'];
  $$('a',menu).forEach((a,i)=>{a.title=a.textContent.trim();a.setAttribute('aria-label',a.textContent.trim());a.dataset.icon=icons[i]||'›'});
  const set=(collapsed,save=true)=>{document.body.classList.toggle('tk146-admin-collapsed',!!collapsed);btn.textContent=collapsed?'☰':'‹';btn.title=collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng';btn.setAttribute('aria-expanded',String(!collapsed));if(save)store.set(key,collapsed?'1':'0')};
  if(!btn.dataset.bound){btn.addEventListener('click',()=>set(!document.body.classList.contains('tk146-admin-collapsed')));btn.dataset.bound='1'}
  set(mobile()?true:store.get(key)==='1',false);
  if(!menu.dataset.bound){menu.addEventListener('click',e=>{if(mobile()&&e.target.closest('a'))set(true)});menu.dataset.bound='1'}
  return true;
 }
 function setupCards(){
  const root=$('#app-shell');if(root){
   $$('.page .card:not(.kpi),.page .subcard',root).forEach(card=>{
    if(card.dataset.tk146Card||card.closest('.modal,.court,.control-card,.login,#public-spectator,#public-register'))return;
    const h=$('h2,h3,h4',card);if(!h)return;card.dataset.tk146Card='1';
    const b=document.createElement('button');b.type='button';b.className='tk146-card-toggle';b.textContent='⌄ Thu gọn';b.setAttribute('aria-expanded','true');
    b.addEventListener('click',()=>{const folded=card.classList.toggle('tk146-card-folded');b.textContent=folded?'› Mở rộng':'⌄ Thu gọn';b.setAttribute('aria-expanded',String(!folded))});card.prepend(b);makeTree(card,false);
   });return;
  }
  const wrap=$('main.wrap'),app=$('#app');if(!wrap||!app)return;
  $$(':scope > section.card',app).forEach(card=>{
   if(card.dataset.tk146Card||card.classList.contains('hidden'))return;
   const h=$('h2,h3,h4',card);if(!h)return;card.dataset.tk146Card='1';
   const b=document.createElement('button');b.type='button';b.className='tk146-admin-fold';b.textContent='⌄ Thu gọn';b.setAttribute('aria-expanded','true');
   b.addEventListener('click',()=>{const folded=card.classList.toggle('tk146-admin-folded');b.textContent=folded?'› Mở rộng':'⌄ Thu gọn';b.setAttribute('aria-expanded',String(!folded))});card.prepend(b);makeTree(card,true);
  });
 }
 function init(){setupSportNav();setupAdminNav();setupCards();const root=$('#app-shell')||$('#app')||$('main.wrap');if(root&&typeof MutationObserver==='function'){let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;setupSportNav();setupAdminNav();setupCards()})}).observe(root,{childList:true,subtree:true})}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.TopkeyNavigationH146={init};
})();