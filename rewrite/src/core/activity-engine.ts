import type { Event, Match, Participant, SportModule } from "./domain";
export type Score =
 | {kind:"sets";sets:Array<[number,number]>}
 | {kind:"goals";home:number;away:number}
 | {kind:"time";milliseconds:number;penalties?:number}
 | {kind:"points";value:number;criteria?:Record<string,number>};
export interface ActivityDraft {id:string;title:string;module:SportModule;startDate:string;endDate:string;participants:Participant[]}
export interface Standing {participantId:string;name:string;played:number;won:number;drawn:number;lost:number;for:number;against:number;points:number}
const dateOk=(s:string)=>/^\d{4}-\d{2}-\d{2}$/.test(s)&&!Number.isNaN(Date.parse(s));
export function validateActivity(d:ActivityDraft):string[]{
 const e:string[]=[];if(!d.id.trim())e.push("Thiếu mã hoạt động.");if(!d.title.trim())e.push("Thiếu tên hoạt động.");
 if(!dateOk(d.startDate)||!dateOk(d.endDate)||d.startDate>d.endDate)e.push("Khoảng ngày không hợp lệ.");
 if(new Set(d.participants.map(p=>p.id)).size!==d.participants.length)e.push("Mã người tham gia bị trùng.");
 if(d.participants.some(p=>!p.id.trim()||!p.name.trim()))e.push("Người tham gia phải có mã và tên.");
 return e;
}
export function createActivity(d:ActivityDraft):Event{
 const errors=validateActivity(d);if(errors.length)throw new Error(errors.join(" "));
 return {...d,status:"draft",matches:[]};
}
export function recordScore(match:Match,score:Score,at=new Date().toISOString()):Match{
 if(match.status==="completed")throw new Error("Trận đã hoàn tất, không thể ghi đè kết quả.");
 if(score.kind==="sets"&&(!score.sets.length||score.sets.some(([a,b])=>a<0||b<0||a===b)))throw new Error("Điểm set không hợp lệ.");
 if(score.kind==="goals"&&(score.home<0||score.away<0))throw new Error("Tỷ số không hợp lệ.");
 if(score.kind==="time"&&score.milliseconds<=0)throw new Error("Thời gian phải lớn hơn 0.");
 if(score.kind==="points"&&(score.value<0||Object.values(score.criteria||{}).some(v=>v<0)))throw new Error("Điểm đánh giá không hợp lệ.");
 return {...match,score,status:"completed",completedAt:at};
}
export function standings(participants:Participant[],matches:Match[]):Standing[]{
 const rows=new Map(participants.map(p=>[p.id,{participantId:p.id,name:p.name,played:0,won:0,drawn:0,lost:0,for:0,against:0,points:0}]));
 for(const m of matches){if(m.status!=="completed"||!m.score)continue;const a=rows.get(m.participants[0].id),b=rows.get(m.participants[1].id);if(!a||!b)continue;
 let x:number,y:number;const s=m.score as Score;
 if(s.kind==="goals"){x=s.home;y=s.away;}else if(s.kind==="sets"){x=s.sets.filter(v=>v[0]>v[1]).length;y=s.sets.filter(v=>v[1]>v[0]).length;}else if(s.kind==="points"){x=s.value;y=0;}else{ x=s.milliseconds;y=0; }
 a.played++;b.played++;a.for+=x;b.for+=y;a.against+=y;b.against+=x;
 if(x>y){a.won++;a.points+=3;b.lost++;}else if(x<y){b.won++;b.points+=3;a.lost++;}else{a.drawn++;b.drawn++;a.points++;b.points++;}
 }
 return [...rows.values()].sort((a,b)=>b.points-a.points||(b.for-b.against)-(a.for-a.against)||b.for-a.for||a.name.localeCompare(b.name));
}
export function moduleScoreKind(module:SportModule):Score["kind"]{switch(module){case"football":return"goals";case"running":return"time";case"cooking":case"handmade":return"points";default:return"sets";}}
