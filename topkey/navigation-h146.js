/* H146: left rail and feature-tree navigation. Presentation only; no auth/data writes. */
(()=>{'use strict';
 if(window.TopkeyNavigationH146)return;
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
 const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
 const key='topkey_h146_nav_'+location.pathname.replace(/[^a-z0-9]/gi,'_');
 const mobile=()=>matchMedia('(max-width:700px)').matches;
 function nav(){
  const shell=$('#app-shell'),bar=$('.topbar>.brand',shell),menu=$('.topbar>.nav',shell);if(!shell||!bar||!menu)return;
  let btn=$('#tk146-nav-toggle',shell);if(!btn){btn=document.createElement('button');btn.type='button';btn.id='tk146-nav-toggle';btn.className='tk146-nav-toggle';btn.textContent='☰';btn.setAttribute('aria-controls','tk146-navigation');bar.append(btn)}
  menu.id='tk146-navigation';
  const set=(collapsed,save=true)=>{document.body.classList.toggle('tk146-nav-collapsed',!!collapsed);btn.setAttribute('aria-expanded',String(!collapsed));btn.setAttribute('aria-label',collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng');btn.title=collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng';btn.textContent=collapsed?'☰':'‹';menu.setAttribute('aria-label','Điều hướng các phân hệ');$$('[data-tab]',menu).forEach(x=>{x.title=x.textContent.trim();x.setAttribute('aria-label',x.textContent.trim())});if(save)store.set(key,collapsed?'1':'0')};
  if(!btn.dataset.bound){btn.addEventListener('click',()=>set(mobile()?document.body.classList.contains('tk146-nav-collapsed'):!document.body.classList.contains('tk146-nav-collapsed')));btn.dataset.bound='1'}
  set(mobile()?true:store.get(key)==='1',false);
  if(!menu.dataset.bound){menu.addEventListener('click',e=>{if(mobile()&&e.target.closest('[data-tab]'))set(true)});menu.dataset.bound='1'}
 }
 function tree(card){
  if($('.tk146-feature-tree',card))return;
  const headings=$$('h2,h3,h4',card).filter(h=>h!==$('h2,h3,h4',card));
  const labels=$$('label',card).filter(x=>x.textContent.trim());
  const actions=$$('button',card).filter(x=>!x.classList.contains('tk146-card-toggle')&&x.textContent.trim());
  const items=[];const seen=new Set();
  [...headings,...labels,...actions].forEach(el=>{const t=(el.textContent||'').trim().replace(/\s+/g,' ').slice(0,90);if(!t||seen.has(t)||el.closest('.tk146-feature-tree'))return;seen.add(t);if(!el.id)el.id='tk146-node-'+Math.random().toString(36).slice(2,10);items.push({el,t})});
  if(!items.length)return;
  const details=document.createElement('details');details.className='tk146-feature-tree';const summary=document.createElement('summary');summary.textContent='Cây tính năng trong thẻ ('+items.length+')';details.append(summary);
  const ul=document.createElement('ul');ul.className='tk146-tree-list';items.forEach(({el,t})=>{const li=document.createElement('li'),a=document.createElement('a');a.href='#'+el.id;a.textContent=t;a.addEventListener('click',e=>{e.preventDefault();el.scrollIntoView({behavior:'smooth',block:'center'});el.focus?.({preventScroll:true})});li.append(a);ul.append(li)});details.append(ul);
  const h=$('h2,h3,h4',card);if(h)h.insertAdjacentElement('afterend',details);else card.prepend(details);
 }
 function cards(){
  const root=$('#app-shell');if(!root)return;
  $$('.page .card:not(.kpi),.page .subcard',root).forEach((card,i)=>{
   if(card.dataset.tk146Card||card.closest('.modal,.court,.control-card,.login,#public-spectator,#public-register'))return;
   const h=$('h2,h3,h4',card);if(!h)return;
   card.dataset.tk146Card='1';const b=document.createElement('button');b.type='button';b.className='tk146-card-toggle';b.textContent='⌄ Thu gọn';b.setAttribute('aria-expanded','true');b.setAttribute('aria-label','Thu gọn thẻ '+h.textContent.trim());
   b.addEventListener('click',()=>{const folded=card.classList.toggle('tk146-card-folded');b.textContent=folded?'› Mở rộng':'⌄ Thu gọn';b.setAttribute('aria-expanded',String(!folded));b.setAttribute('aria-label',(folded?'Mở rộng':'Thu gọn')+' thẻ '+h.textContent.trim())});
   card.prepend(b);tree(card);
  });
 }
 function init(){nav();cards();const root=$('#app-shell');if(root&&typeof MutationObserver==='function'){let queued=false;new MutationObserver(()=>{if(queued)return;queued=true;queueMicrotask(()=>{queued=false;nav();cards()})}).observe(root,{childList:true,subtree:true})}}
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.TopkeyNavigationH146={init};
})();