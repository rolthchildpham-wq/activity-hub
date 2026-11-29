import type {Event,SportModule} from "./domain";
import {tournamentStandings} from "../modules/badminton/tournament";
import {teamStandings} from "../modules/team-sports/competition";
import {activityStandings} from "../modules/activity-program/program";

export type ReportCell=string|number|null;
export interface ReportTable {title:string;columns:string[];rows:ReportCell[][]}
export interface EventReport {
 eventId:string;title:string;module:SportModule;dateRange:{start:string;end:string};
 generatedAt:string;summary:{participantCount:number;matchCount:number;completedCount:number};
 tables:ReportTable[];
}
const table=(title:string,columns:string[],rows:ReportCell[][]):ReportTable=>({title,columns,rows});
const missing=()=>new Error("REPORT_DATA_NOT_READY");

export function buildEventReport(event:Event,generatedAt=new Date().toISOString()):EventReport{
 const tables:ReportTable[]=[];
 let participantCount=event.participants.length,matchCount=event.matches.length,completedCount=event.matches.filter(m=>m.status==="completed").length;
 if(event.module==="badminton"){
  const t=event.badmintonTournament;if(!t)throw missing();
  participantCount=t.entrants.length;matchCount=t.matches.length;completedCount=t.matches.filter(m=>m.status==="completed").length;
  for(const group of t.groups){const rows=tournamentStandings(t,group.id);tables.push(table(group.name,["Hạng","Mã","VĐV/Đội","Trận","Thắng","Thua","Điểm trận","Hiệu số set","Hiệu số điểm"],rows.map(r=>[r.rank,r.entrantId,r.name,r.played,r.won,r.lost,r.matchPoints,r.setsFor-r.setsAgainst,r.pointsFor-r.pointsAgainst])));}
  tables.push(table("Kết quả trận",["Vòng","Bảng","VĐV/Đội A","VĐV/Đội B","Tỷ số","Trạng thái","Thời gian","Sân"],t.matches.map(m=>[
   m.round,m.groupId??m.stage,t.entrants.find(e=>e.id===m.entrantIds[0])?.name??m.entrantIds[0],t.entrants.find(e=>e.id===m.entrantIds[1])?.name??m.entrantIds[1],
   m.result?.sets.map(s=>s.a+"-"+s.b).join(" / ")??"",m.status,m.scheduledAt??"",m.court??""
  ])));
 }else if(event.module==="volleyball"||event.module==="football"){
  const c=event.teamCompetition;if(!c)throw missing();
  participantCount=c.teams.length;matchCount=c.matches.length;completedCount=c.matches.filter(m=>m.status==="completed").length;
  tables.push(table("Bảng xếp hạng",["Hạng","Mã đội","Đội","Trận","Thắng","Hòa","Thua","Ghi","Thủng","Hiệu số","Điểm"],teamStandings(c).map(r=>[r.rank,r.teamId,r.name,r.played,r.won,r.drawn,r.lost,r.scored,r.conceded,r.difference,r.points])));
  tables.push(table("Lịch và kết quả",["Vòng","Đội nhà","Đội khách","Tỷ số","Trạng thái","Thời gian","Sân"],c.matches.map(m=>[
   m.round,c.teams.find(t=>t.id===m.homeTeamId)?.name??m.homeTeamId,c.teams.find(t=>t.id===m.awayTeamId)?.name??m.awayTeamId,
   m.score?(c.sport==="volleyball"?(m.score.sets?.map(s=>s.home+"-"+s.away).join(" / ")??""):m.score.home+"-"+m.score.away):"",m.status,m.scheduledAt??"",m.court??""
  ])));
 }else{
  const p=event.activityProgram;if(!p)throw missing();
  participantCount=p.participants.length;
  const standings=activityStandings(p);
  const detailRows:ReportCell[][]=[];
  if(p.module==="running"){
   completedCount=p.runnerResults.length;
   for(const r of p.runnerResults)detailRows.push([p.participants.find(x=>x.id===r.participantId)?.name??r.participantId,r.bib,r.status,r.status==="finished"?r.elapsedMs:""]);
   tables.push(table("Thành tích vận động viên",["Vận động viên","Bib","Trạng thái","Thời gian (ms)"],detailRows));
  }else if(p.module==="shuttle"){
   completedCount=p.attempts.length;
   for(const a of p.attempts)detailRows.push([p.participants.find(x=>x.id===a.participantId)?.name??a.participantId,a.attempt,a.count,a.valid?"Hợp lệ":"Không hợp lệ"]);
   tables.push(table("Các lượt thi",["Người tham gia","Lượt","Số lần","Tính hợp lệ"],detailRows));
  }else{
   completedCount=p.judgedResults.length;
   for(const r of p.judgedResults)detailRows.push([p.participants.find(x=>x.id===r.participantId)?.name??r.participantId,r.total,...r.marks.map(m=>m.score)]);
   tables.push(table("Kết quả chấm",["Người/đội","Tổng điểm",...p.criteria.map(c=>c.label)],detailRows));
  }
  tables.push(table("Bảng xếp hạng",["Hạng","Mã","Người/đội","Kết quả","Điểm"],standings.map(r=>[r.rank||"—",r.participantId,r.name,r.result,Number.isFinite(r.score)?r.score:"—"])));
 }
 return {eventId:event.id,title:event.activityProgram?.title??event.teamCompetition?.title??event.badmintonTournament?.title??event.title,module:event.module,dateRange:{start:event.startDate,end:event.endDate},generatedAt,summary:{participantCount,matchCount,completedCount},tables};
}
