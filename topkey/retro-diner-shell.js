/* TOPKEY Retro Diner shell adapter. Adds presentation-only chrome; does not touch domain data. */
(()=>{'use strict';
const ready=fn=>document.readyState==='loading'?document.addEventListener('DOMContentLoaded',fn,{once:true}):fn();
ready(()=>{
 const isHub=document.body.classList.contains('tk-bi-hub');
 const root=isHub?document.querySelector('main.wrap'):document.querySelector('#app-shell .shell');
 if(!root||root.querySelector('.tk-retro-topbar'))return;
 const top=document.createElement('div');top.className='tk-retro-topbar';
 const searchWrap=document.createElement('label');searchWrap.className='tk-rd-search';
 const search=document.createElement('input');search.type='search';search.setAttribute('aria-label','Tìm trong khu vực hiện tại');search.placeholder='Search overview...';searchWrap.append(search);
 const actions=document.createElement('div');actions.className='tk-rd-actions';
 const bell=document.createElement('button');bell.type='button';bell.className='tk-rd-action';bell.textContent='♢ Thông báo';bell.addEventListener('click',()=>{if(isHub){document.querySelector('.tk210-nav a[href="#system-admin-launch"]')?.click()}else document.querySelector('.nav [data-tab="announcements"]')?.click()});
 const quick=document.createElement('button');quick.type='button';quick.className='tk-rd-action primary';quick.textContent=isHub?'＋ Mở giải':'＋ Tạo mới';quick.addEventListener('click',()=>{if(isHub){document.querySelector('.tk210-nav a[href="#topkey-sports"]')?.click()}else{const target=document.querySelector('.nav [data-tab="teams"]');if(target&&!target.disabled)target.click();else document.querySelector('.nav [data-tab="schedule"]')?.click()}});
 actions.append(bell,quick);
 const toggle=document.createElement('button');toggle.type='button';toggle.className='tk-rd-hamburger';toggle.textContent='☰';toggle.setAttribute('aria-label','Thu gọn hoặc mở thanh điều hướng');toggle.setAttribute('aria-expanded','true');toggle.addEventListener('click',()=>{document.body.classList.toggle('tk-rd-sidebar-collapsed');toggle.setAttribute('aria-expanded',String(!document.body.classList.contains('tk-rd-sidebar-collapsed')))});
 const mark=document.createElement('span');mark.className='tk-rd-brandmark';mark.textContent='T';
 top.append(toggle,mark,searchWrap,actions);root.insertBefore(top,root.firstChild);
 const sidebar=isHub?document.querySelector('.top'):document.querySelector('#app-shell .topbar');
 if(sidebar&&!sidebar.querySelector('.tk-rd-venue')){const venue=document.createElement('section');venue.className='tk-rd-venue';venue.innerHTML='<strong>TOPKEY Sports Hub</strong><small>Trung tâm thể thao · Việt Nam</small><span class="tk-rd-open">● Đang hoạt động</span>';const nav=isHub?sidebar.querySelector('.tk210-nav'):sidebar.querySelector('.nav');if(nav)nav.parentNode.insertBefore(venue,nav)}
 const map={overview:'overview',control:'operations',teams:'teams',schedule:'calendar',umpire:'matches',live:'live',finance:'finance',announcements:'messages',audit:'audit',health:'health',settings:'settings'};
 const update=()=>{const active=document.querySelector('.nav [data-tab].active,.nav [data-tab][aria-current="page"]');const key=active?.dataset.tab||'overview';search.placeholder='Search '+(map[key]||'overview')+'...';search.value='';};
 if(!isHub){document.querySelector('.nav')?.addEventListener('click',e=>{if(e.target.closest('[data-tab]'))setTimeout(update,0)});update()}
 search.addEventListener('input',()=>{const q=search.value.trim().toLocaleLowerCase();const page=isHub?root:document.querySelector('.page:not(.hidden)');if(!page)return;page.querySelectorAll('.table-wrap tbody tr').forEach(row=>row.hidden=!!q&&!row.textContent.toLocaleLowerCase().includes(q));page.querySelectorAll('.card').forEach(card=>{if(card.querySelector('.card'))return;card.dataset.tkSearchHidden=String(!!q&&!card.textContent.toLocaleLowerCase().includes(q));card.hidden=card.dataset.tkSearchHidden==='true'});});
 if(isHub){document.querySelectorAll('.tk210-nav a').forEach(a=>a.title=a.textContent.trim())}
});
})();