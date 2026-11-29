import{boundedInt,required}from"../../core/validation";
export interface Criterion{id:string;label:string;weight:number;max:number}
export interface Mark{criterionId:string;score:number}
export function rubricTotal(criteria:Criterion[],marks:Mark[]){
 if(!criteria.length)throw Error("Chưa cấu hình tiêu chí");
 const ids=new Set<string>();let totalWeight=0,weightedRatio=0;
 for(const c of criteria){required(c.label,"Tên tiêu chí");if(ids.has(c.id))throw Error("Trùng tiêu chí");ids.add(c.id);boundedInt(c.weight,1,100,"Trọng số");boundedInt(c.max,1,100,"Điểm tối đa");totalWeight+=c.weight;}
 if(new Set(marks.map(m=>m.criterionId)).size!==marks.length)throw Error("Trùng điểm tiêu chí");
 for(const m of marks){const c=criteria.find(x=>x.id===m.criterionId);if(!c)throw Error("Tiêu chí không tồn tại");boundedInt(m.score,0,c.max,"Điểm");weightedRatio+=(m.score/c.max)*c.weight;}
 if(marks.length!==criteria.length)throw Error("Thiếu điểm");
 return Math.round((weightedRatio/totalWeight)*10000)/100;
}