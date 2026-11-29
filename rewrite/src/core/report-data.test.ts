import {describe,it,expect} from "vitest";
import type {Event} from "./domain";
import {buildEventReport} from "./report-data";
import {createTournament} from "../modules/badminton/tournament";
import {createTeamCompetition} from "../modules/team-sports/competition";
import {createActivityProgram,recordRunner,recordShuttleAttempt,recordJudging} from "../modules/activity-program/program";

const base=(module:Event["module"]):Event=>({id:"event-1",title:"TOPKEY Cup",module,startDate:"2026-12-01",endDate:"2026-12-02",status:"active",participants:[],matches:[]});
describe("event report data adapters",()=>{
 it("builds badminton standings and match tables without mutating the tournament",()=>{
  const event=base("badminton");event.badmintonTournament=createTournament({id:event.id,title:event.title,format:"round-robin",matchFormat:"21-21-21-change10",entrants:[{id:"a",name:"Alpha"},{id:"b",name:"Bravo"}]});
  const before=JSON.stringify(event.badmintonTournament);const report=buildEventReport(event,"2026-11-29T00:00:00.000Z");
  expect(report.module).toBe("badminton");expect(report.summary).toEqual({participantCount:2,matchCount:1,completedCount:0});expect(report.tables.map(t=>t.title)).toEqual(["Bảng A","Kết quả trận"]);expect(JSON.stringify(event.badmintonTournament)).toBe(before);
 });
 it.each(["volleyball","football"] as const)("builds %s team tables",module=>{
  const event=base(module);event.teamCompetition=createTeamCompetition({id:event.id,title:event.title,sport:module,teams:[{id:"a",name:"Alpha"},{id:"b",name:"Bravo"}]});
  const report=buildEventReport(event);expect(report.summary.participantCount).toBe(2);expect(report.tables).toHaveLength(2);expect(report.tables[0].rows[0][2]).toBe("Alpha");
 });
 it("exports running outcomes including non-finishers",()=>{
  const event=base("running");let p=createActivityProgram({eventId:event.id,module:"running",title:"Run",participants:[{id:"a",name:"Alpha",bib:"001"},{id:"b",name:"Bravo",bib:"002"}]});
  p=recordRunner(p,{participantId:"a",bib:"001",status:"finished",elapsedMs:90000});p=recordRunner(p,{participantId:"b",bib:"002",status:"dnf",elapsedMs:0});event.activityProgram=p;
  const report=buildEventReport(event);expect(report.summary.completedCount).toBe(2);expect(report.tables[0].rows).toEqual([["Alpha","001","finished",90000],["Bravo","002","dnf",""]]);
 });
 it("exports every shuttle attempt including invalid attempts",()=>{
  const event=base("shuttle");let p=createActivityProgram({eventId:event.id,module:"shuttle",title:"Shuttle",participants:[{id:"a",name:"Alpha"}]});
  p=recordShuttleAttempt(p,{participantId:"a",attempt:1,count:30,valid:true});p=recordShuttleAttempt(p,{participantId:"a",attempt:2,count:35,valid:false});event.activityProgram=p;
  const report=buildEventReport(event);expect(report.summary.completedCount).toBe(2);expect(report.tables[0].rows).toEqual([["Alpha",1,30,"Hợp lệ"],["Alpha",2,35,"Không hợp lệ"]]);
 });
 it.each(["cooking","handmade"] as const)("exports %s rubric scores",module=>{
  const event=base(module);let p=createActivityProgram({eventId:event.id,module,title:"Judged",participants:[{id:"a",name:"Alpha"}],criteria:[{id:"taste",label:"Hương vị",weight:1,max:10}]});
  p=recordJudging(p,"a",[{criterionId:"taste",score:8}]);event.activityProgram=p;
  const report=buildEventReport(event);expect(report.tables[0].columns).toEqual(["Người/đội","Tổng điểm","Hương vị"]);expect(report.tables[0].rows).toEqual([["Alpha",80,8]]);
 });
 it("fails closed when a module has no corresponding report aggregate",()=>{
  expect(()=>buildEventReport(base("badminton"))).toThrow("REPORT_DATA_NOT_READY");
  expect(()=>buildEventReport(base("football"))).toThrow("REPORT_DATA_NOT_READY");
  expect(()=>buildEventReport(base("running"))).toThrow("REPORT_DATA_NOT_READY");
 });
});
