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
function visibleText(node){return String(node?.textContent||'').replace(/\\s+/g,' ').trim()}
function accessibleLabel(control){
 const id=control.id||'';
 if(knownNames[id])return knownNames[id];
 const roster=control.closest('.tk11-roster-row');
 const key=control.getAttribute('data-r');
 if(roster&&rosterNames[key])return rosterNames[key];
 const placeholder=control.getAttribute('placeholder');
 if(placeholder)return placeholder;
 const title=control.getAttribute('title');
 if(title)return title;
 const field=control.closest('.field');
 const fieldLabel=field?.querySelector(':scope > label');
 if(fieldLabel&&visibleText(fieldLabel))return visibleText(fieldLabel);
 const upload=control.closest('.tk76-upload,.tk79-upload');
 const uploadTitle=upload?.querySelector('b');
 if(uploadTitle&&visibleText(uploadTitle))return visibleText(uploadTitle)+' – chọn tệp';
 const parent=control.parentElement;
 const siblingLabel=parent?.querySelector(':scope > label');
 if(siblingLabel&&visibleText(siblingLabel))return visibleText(siblingLabel);
 return '';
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
window.TopkeyFormAccessibilityH253={version:'H253',scan};
})();