/* H146: left rail and feature-tree navigation. Presentation only; no auth/data writes. */
(()=>{'use strict';
 if(window.TopkeyNavigationH146)return;
 const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
 const store={get(k){try{return localStorage.getItem(k)}catch{return null}},set(k,v){try{localStorage.setItem(k,v)}catch{}}};
 const MAX_TREE_ITEMS=24,MAX_TREE_CARDS=60;
 let cardSequence=0,observer=null,refreshPending=false;
 const key='topkey_h146_nav_'+location.pathname.replace(/[^a-z0-9]/gi,'_');
 const mobile=()=>matchMedia('(max-width:700px)').matches;
 function makeTree(card,admin=false){
  const cls=admin?'tk146-admin-tree':'tk146-feature-tree';if($('.'+cls,card))return;
  const cardId=card.dataset.tk146CardId||(card.dataset.tk146CardId='c'+(++cardSequence));
  const first=$('h2,h3,h4',card),items=[],seen=new Set();
  // Large live sport pages can contain hundreds of labels/buttons. Keep the
  // navigation outline deliberately bounded so enhancement never blocks boot.
  const candidates=card.querySelectorAll('h2,h3,h4,label,button');
  for(const el of candidates){
   if(items.length>=MAX_TREE_ITEMS)break;
   if(el===first||el.classList.contains('tk146-card-toggle')||el.classList.contains('tk146-admin-fold')||el.closest('.'+cls))continue;
   const t=(el.textContent||'').trim().replace(/\s+/g,' ').slice(0,90);
   if(!t||seen.has(t))continue;
   seen.add(t);
   if(!el.id||document.getElementById(el.id)!==el){
    let id='tk146-node-'+key.slice(-5)+'-'+cardId+'-'+items.length,n=1;
    while(document.getElementById(id))id='tk146-node-'+key.slice(-5)+'-'+cardId+'-'+items.length+'-'+(n++);
    el.id=id;
   }
   items.push({el,t});
  }
  if(!items.length)return;
  const d=document.createElement('details');d.className=cls;
  const s=document.createElement('summary');s.textContent='Cây tính năng trong thẻ ('+items.length+')';d.append(s);
  const ul=document.createElement('ul');ul.className='tk146-tree-list';
  for(const {el,t} of items){
   const li=document.createElement('li'),a=document.createElement('a');a.href='#'+el.id;a.textContent=t;
   a.addEventListener('click',e=>{e.preventDefault();el.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'})});
   li.append(a);ul.append(li);
  }
  d.append(ul);if(first)first.insertAdjacentElement('afterend',d);else card.prepend(d);
 }
 function setupSportNav(){
  const shell=$('#app-shell'),bar=$('.topbar>.brand',shell),menu=$('.topbar>.nav',shell);if(!shell||!bar||!menu)return false;
  let btn=$('#tk146-nav-toggle',shell);if(!btn){btn=document.createElement('button');btn.type='button';btn.id='tk146-nav-toggle';btn.className='tk146-nav-toggle';bar.append(btn)}
  menu.id='tk146-navigation';
  const set=(collapsed,save=true)=>{document.body.classList.toggle('tk146-nav-collapsed',!!collapsed);btn.setAttribute('aria-expanded',String(!collapsed));btn.setAttribute('aria-label',collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng');btn.title=collapsed?'Mở thanh điều hướng':'Thu gọn thanh điều hướng';btn.textContent=collapsed?'☰':'‹';menu.setAttribute('aria-label','Điều hướng các phân hệ');$$('[data-tab]',menu).forEach(x=>{x.title=x.textContent.trim();x.setAttribute('aria-label',x.textContent.trim())});if(save)store.set(key,collapsed?'1':'0')};
  if(!btn.dataset.bound){btn.addEventListener('click',()=>set(!document.body.classList.contains('tk146-nav-collapsed')));btn.dataset.bound='1'}
  set(mobile()?false:store.get(key)==='1',false);
  if(!menu.dataset.bound){menu.addEventListener('click',e=>{if(mobile()&&e.target.closest('[data-tab]')){const target=e.target.closest('[data-tab]');requestAnimationFrame(()=>target.scrollIntoView({block:'nearest',inline:'nearest'}));}});menu.dataset.bound='1'}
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
  set(mobile()?false:store.get(key)==='1',false);
  if(!menu.dataset.bound){menu.addEventListener('click',e=>{if(mobile()&&e.target.closest('a'))set(true)});menu.dataset.bound='1'}
  return true;
 }
 function setupCards(){
  const root=$('#app-shell');
  if(root){
   const cards=$$('.page .card:not(.kpi),.page .subcard',root).slice(0,MAX_TREE_CARDS);
   for(const card of cards){
    if(card.dataset.tk146Card||card.closest('.modal,.court,.control-card,.login,#public-spectator,#public-register'))continue;
    const h=$('h2,h3,h4',card);if(!h)continue;card.dataset.tk146Card='1';
    const b=document.createElement('button');b.type='button';b.className='tk146-card-toggle';b.textContent='⌄ Thu gọn';b.setAttribute('aria-expanded','true');
    b.addEventListener('click',()=>{const folded=card.classList.toggle('tk146-card-folded');b.textContent=folded?'› Mở rộng':'⌄ Thu gọn';b.setAttribute('aria-expanded',String(!folded))});
    card.prepend(b);makeTree(card,false);
   }
   return;
  }
  const wrap=$('main.wrap'),app=$('#app');if(!wrap||!app)return;
  $$(':scope > section.card',app).slice(0,MAX_TREE_CARDS).forEach(card=>{
   if(card.dataset.tk146Card||card.classList.contains('hidden'))return;
   const h=$('h2,h3,h4',card);if(!h)return;card.dataset.tk146Card='1';
   const b=document.createElement('button');b.type='button';b.className='tk146-admin-fold';b.textContent='⌄ Thu gọn';b.setAttribute('aria-expanded','true');
   b.addEventListener('click',()=>{const folded=card.classList.toggle('tk146-admin-folded');b.textContent=folded?'› Mở rộng':'⌄ Thu gọn';b.setAttribute('aria-expanded',String(!folded))});
   card.prepend(b);makeTree(card,true);
  });
 }
 function refresh(){
  if(refreshPending)return;refreshPending=true;
  requestAnimationFrame(()=>{
   refreshPending=false;
   // Ignore our own outline/toggle insertions. Only subsequent app mutations
   // should schedule another enhancement pass.
   if(observer)observer.disconnect();
   setupSportNav();setupAdminNav();setupCards();
   if(observer)observer.observe(observedRoot,{childList:true,subtree:true});
  });
 }
 let observedRoot=null;
 function init(){
  setupSportNav();setupAdminNav();setupCards();
  observedRoot=$('#app-shell')||$('#app')||$('main.wrap');
  if(observedRoot&&typeof MutationObserver==='function'){
   observer=new MutationObserver(refresh);observer.observe(observedRoot,{childList:true,subtree:true});
  }
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
 window.TopkeyNavigationH146={init,limits:{treeItems:MAX_TREE_ITEMS,treeCards:MAX_TREE_CARDS}};
})();