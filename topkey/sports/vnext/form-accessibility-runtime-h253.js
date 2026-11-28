(()=>{'use strict';
if(window.TopkeyFormAccessibilityH253)return;
const CONTROL_SELECTOR='input:not([type="hidden"]),select,textarea';
let sequence=0,observer;
function linkField(field){
 if(!field?.querySelectorAll)return false;
 const labels=[...field.querySelectorAll('label')].filter(label=>!label.htmlFor&&!label.control&&!label.querySelector(CONTROL_SELECTOR));
 const controls=[...field.querySelectorAll(CONTROL_SELECTOR)].filter(control=>!control.closest('label'));
 if(labels.length!==1||controls.length!==1)return false;
 const label=labels[0],control=controls[0];
 if(control.labels?.length||control.hasAttribute('aria-label')||control.hasAttribute('aria-labelledby'))return false;
 let id=control.id;
 if(!id||document.getElementById(id)!==control){
  do{id='tk-h253-control-'+(++sequence)}while(document.getElementById(id));
  control.id=id;
 }
 label.htmlFor=id;
 return true;
}
function scan(node=document){
 if(node!==document&&node?.nodeType!==1)return 0;
 let linked=0;
 if(node.matches?.('.field')&&linkField(node))linked++;
 node.querySelectorAll?.('.field').forEach(field=>{if(linkField(field))linked++});
 return linked;
}
function start(){
 scan(document);
 observer=new MutationObserver(records=>{
  for(const record of records)for(const node of record.addedNodes){
   if(node.nodeType!==1)continue;
   scan(node);
   const field=node.matches?.('.field')?node:node.closest?.('.field');
   if(field)linkField(field);
  }
 });
 observer.observe(document.documentElement,{childList:true,subtree:true});
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
window.TopkeyFormAccessibilityH253={version:'H253',scan};
})();