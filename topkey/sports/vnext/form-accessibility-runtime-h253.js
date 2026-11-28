(()=>{'use strict';
if(window.TopkeyFormAccessibilityH253)return;
const CONTROL_SELECTOR='input:not([type="hidden"]),select,textarea';
let sequence=0,observer;
const rosterNames={name:'Họ tên cầu thủ',jersey:'Số áo cầu thủ',employeeId:'Mã số nhân viên cầu thủ',shirtSize:'Kích cỡ áo cầu thủ'};
const knownNames={
 'tk76-files':'Chọn hình ảnh đính kèm báo cáo',
 'tk76-final-title':'Tiêu đề mục hình ảnh cuối báo cáo',
 'tk79-files':'Chọn hình ảnh đính kèm báo cáo',
 'tk79-lang':'Ngôn ngữ báo cáo',
 'tk79-final-title':'Tiêu đề mục hình ảnh cuối báo cáo',
 'tk88j-code-count':'Số lượng mã giám khảo cần tạo',
 'tk88j-link':'Liên kết chấm điểm'
};
function visibleText(node){return String(node?.innerText||node?.textContent||'').replace(/\s+/g,' ').trim()}
function clean(value){return String(value||'').replace(/\s+/g,' ').replace(/[：:·•]+$/,'').trim().slice(0,120)}
function humanize(value){return clean(String(value||'').replace(/([a-z0-9])([A-Z])/g,'$1 $2').replace(/[_-]+/g,' '))}
function nearbyContext(control){
 const direct=control.previousElementSibling;
 if(direct&&/^(LABEL|LEGEND|SPAN|STRONG|B)$/i.test(direct.tagName)&&visibleText(direct))return clean(visibleText(direct));
 for(let node=control.parentElement,depth=0;node&&depth<6;node=node.parentElement,depth++){
  const label=node.querySelector?.(':scope > label,:scope > legend');
  if(label&&visibleText(label))return clean(visibleText(label));
  const heading=node.querySelector?.(':scope > h1,:scope > h2,:scope > h3,:scope > h4,:scope > h5,:scope > h6');
  if(heading&&visibleText(heading))return clean(visibleText(heading));
  const wrapper=node.matches?.('.field,.form-group,.form-row,.form-item,.control-group,.setting-row,.filter-group,[data-field-label]')?node:null;
  if(wrapper){
   const copy=wrapper.cloneNode(true);
   copy.querySelectorAll(CONTROL_SELECTOR+' ,button,svg').forEach(el=>el.remove());
   const text=clean(visibleText(copy));
   if(text)return text;
  }
  const prev=node.previousElementSibling;
  if(prev&&/^(LABEL|H[1-6]|LEGEND)$/i.test(prev.tagName)&&visibleText(prev))return clean(visibleText(prev));
 }
 const section=control.closest('section,.card,.panel,form');
 const heading=section?.querySelector('h1,h2,h3,h4,h5,h6,legend');
 return clean(visibleText(heading))||'';
}
function accessibleLabel(control){
 const id=control.id||'';
 if(knownNames[id])return knownNames[id];
 const roster=control.closest('.tk11-roster-row');
 const key=control.getAttribute('data-r');
 if(roster&&rosterNames[key])return rosterNames[key];
 const placeholder=control.getAttribute('placeholder');
 if(placeholder)return clean(placeholder);
 const title=control.getAttribute('title');
 if(title)return clean(title);
 const field=control.closest('.field');
 const fieldLabel=field?.querySelector(':scope > label');
 if(fieldLabel&&visibleText(fieldLabel))return clean(visibleText(fieldLabel));
 const upload=control.closest('.tk76-upload,.tk79-upload');
 const uploadTitle=upload?.querySelector('b');
 if(uploadTitle&&visibleText(uploadTitle))return clean(visibleText(uploadTitle)+' – chọn tệp');
 const parent=control.parentElement;
 const siblingLabel=parent?.querySelector(':scope > label');
 if(siblingLabel&&visibleText(siblingLabel))return clean(visibleText(siblingLabel));
 const context=nearbyContext(control);
 const identity=humanize(control.getAttribute('aria-label')||control.name||id);
 if(context&&identity&&context.toLowerCase()!==identity.toLowerCase())return context+' – '+identity;
 if(context)return context;
 if(identity)return identity;
 const container=control.closest('form,section,.card,.panel')||document.body;
 const peers=[...container.querySelectorAll(CONTROL_SELECTOR)].filter(el=>el.type!=='hidden');
 const ordinal=Math.max(1,peers.indexOf(control)+1);
 const titleText=clean(visibleText(container.querySelector('h1,h2,h3,h4,h5,h6,legend')))||
   clean(document.title)||'Biểu mẫu';
 const kind=control.tagName==='SELECT'?'danh sách lựa chọn':control.tagName==='TEXTAREA'?'nội dung nhập':'trường nhập';
 return titleText+' – '+kind+' '+ordinal;
}
function labelControl(control){
 if(control.labels?.length||control.hasAttribute('aria-label')||control.hasAttribute('aria-labelledby'))return false;
 const label=accessibleLabel(control);
 if(!label)return false;
 control.setAttribute('aria-label',label);
 return true;
}
function linkField(field){
 if(!field?.querySelectorAll)return 0;
 const labels=[...field.querySelectorAll('label')].filter(label=>!label.htmlFor&&!label.control&&!label.querySelector(CONTROL_SELECTOR));
 const controls=[...field.querySelectorAll(CONTROL_SELECTOR)].filter(control=>!control.closest('label'));
 if(labels.length===1&&controls.length===1&&!controls[0].labels?.length&&!controls[0].hasAttribute('aria-label')&&!controls[0].hasAttribute('aria-labelledby')){
  let id=controls[0].id;
  if(!id||document.getElementById(id)!==controls[0]){
   do{id='tk-h253-control-'+(++sequence)}while(document.getElementById(id));
   controls[0].id=id;
  }
  labels[0].htmlFor=id;
  return 1;
 }
 return 0;
}
function scan(node=document){
 if(node!==document&&node?.nodeType!==1)return 0;
 let changed=0;
 const controls=[];
 if(node.matches?.(CONTROL_SELECTOR))controls.push(node);
 node.querySelectorAll(CONTROL_SELECTOR).forEach(control=>controls.push(control));
 for(const control of controls)if(labelControl(control))changed++;
 if(node.matches?.('.field'))changed+=linkField(node);
 node.querySelectorAll('.field').forEach(field=>{changed+=linkField(field)});
 return changed;
}
function start(){
 scan(document);
 observer=new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes){
   if(node.nodeType!==1)continue;
   scan(node);
  }
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.TopkeyFormAccessibilityH253={version:'H253.1',scan};
})();