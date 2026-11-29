import type { Match } from "../../core/domain";
export type FormatId="21-21-21-change10"|"21-21-15-change7"|"15-15-15-change7";
export const FORMATS:Record<FormatId,{sets:[number,number,number];changeAt:number}>={
 "21-21-21-change10":{sets:[21,21,21],changeAt:10},
 "21-21-15-change7":{sets:[21,21,15],changeAt:7},
 "15-15-15-change7":{sets:[15,15,15],changeAt:7}
};
export interface ScheduleLimits { maxMatchesPerDay:number; maxPerParticipantPerDay:2|3|4 }
export function played(match:Match):boolean{return match.status==="completed"||Boolean(match.completedAt)||match.score!==undefined;}
/** Only scheduled matches are candidates. Completed or scored matches are immutable. */
export function rescheduleUnplayed(matches:Match[], dates:string[], limits:ScheduleLimits):Match[]{
 const fixed=matches.filter(played), candidates=matches.filter(m=>!played(m));
 const usedTotal=new Map<string,number>(), usedParticipant=new Map<string,number>();
 for(const m of fixed){const d=m.date;usedTotal.set(d,(usedTotal.get(d)||0)+1);for(const p of m.participants)usedParticipant.set(d+"|"+p.id,(usedParticipant.get(d+"|"+p.id)||0)+1);}
 const ordered=[...candidates].sort((a,b)=>a.id.localeCompare(b.id));
 const result:Match[]=[];
 for(const m of ordered){
  const day=dates.find(d=>(usedTotal.get(d)||0)<limits.maxMatchesPerDay && m.participants.every(p=>(usedParticipant.get(d+"|"+p.id)||0)<limits.maxPerParticipantPerDay));
  if(!day) throw new Error("Không đủ ngày/sân theo giới hạn lịch.");
  result.push({...m,date:day});
  usedTotal.set(day,(usedTotal.get(day)||0)+1);
  for(const p of m.participants)usedParticipant.set(day+"|"+p.id,(usedParticipant.get(day+"|"+p.id)||0)+1);
 }
 return [...fixed,...result].sort((a,b)=>a.date.localeCompare(b.date)||a.id.localeCompare(b.id));
}
