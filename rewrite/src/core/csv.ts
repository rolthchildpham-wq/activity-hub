import type { Event } from "./domain";
import type { Standing } from "./activity-engine";
const cell=(v:unknown)=>{const s=String(v??"");return /[",\n\r]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
export function standingsCsv(event:Pick<Event,"title"|"module">,rows:Standing[]):string{
 const lines:unknown[][]=[["Sự kiện",event.title],["Module",event.module],[],["Hạng","Mã","Tên","Trận","Thắng","Hòa","Thua","Điểm","Ghi","Thủng"]];
 rows.forEach((r,i)=>lines.push([i+1,r.participantId,r.name,r.played,r.won,r.drawn,r.lost,r.points,r.for,r.against]));
 return "\uFEFF"+lines.map(row=>row.map(cell).join(",")).join("\r\n");
}