import { describe, expect, it } from "vitest";
import { activityCsv, activityStandings, createActivityProgram, recordJudging, recordRunner, recordShuttleAttempt, updateRunnerResult, updateShuttleAttempt } from "./program";

const people=[{id:"a",name:"Alpha",bib:"01"},{id:"b",name:"Bravo",bib:"02"}];
describe("individual activity programs",()=>{
 it("validates participant identity and unique bibs",()=>{
  expect(()=>createActivityProgram({eventId:"e",module:"running",title:"Run",participants:[people[0],{...people[1],bib:"01"}]})).toThrow(/bib/i);
 });
 it("persists running distance, timing method and race stage configuration",()=>{
  const p=createActivityProgram({eventId:"e",module:"running",title:"Run",participants:people,runningConfig:{distance:"5K",timingMethod:"CHIP_TIME",stage:"FINAL"}});
  expect(p.runningConfig).toEqual({distance:"5K",timingMethod:"CHIP_TIME",stage:"FINAL"});
  expect(()=>createActivityProgram({eventId:"e",module:"running",title:"Run",participants:people,runningConfig:{distance:"42K" as "3K",timingMethod:"CHIP_TIME",stage:"FINAL"}})).toThrow(/cấu hình/i);
 });
 it("records and ranks running finishers while retaining DNF",()=>{
  let p=createActivityProgram({eventId:"e",module:"running",title:"Run",participants:people});
  p=recordRunner(p,{participantId:"a",bib:"01",elapsedMs:900,status:"finished"});
  p=recordRunner(p,{participantId:"b",bib:"02",elapsedMs:0,status:"dnf"});
  expect(activityStandings(p).map(x=>x.participantId)).toEqual(["a","b"]);
  expect(activityStandings(p)[1].result).toBe("DNF");
  expect(()=>recordRunner(p,{participantId:"a",bib:"01",elapsedMs:800,status:"finished"})).toThrow(/đã được ghi/i);
 });
 it("allows an authorized workflow to correct an existing running time or status",()=>{
  let p=createActivityProgram({eventId:"e",module:"running",title:"Run",participants:people});
  p=recordRunner(p,{participantId:"a",bib:"01",elapsedMs:900,status:"finished"});
  p=updateRunnerResult(p,{participantId:"a",bib:"01",elapsedMs:850,status:"finished"});
  expect(p.runnerResults).toHaveLength(1);
  expect(p.runnerResults[0].elapsedMs).toBe(850);
  p=updateRunnerResult(p,{participantId:"a",bib:"01",elapsedMs:1,status:"dnf"});
  expect(p.runnerResults).toHaveLength(1);
  expect(p.runnerResults[0].status).toBe("dnf");
  expect(()=>updateRunnerResult(p,{participantId:"missing",bib:"99",elapsedMs:500,status:"finished"})).toThrow(/không tồn tại/i);
 });
 it("uses only valid best shuttle attempts and rejects duplicate attempt numbers",()=>{
  let p=createActivityProgram({eventId:"e",module:"shuttle",title:"Shuttle",participants:people});
  p=recordShuttleAttempt(p,{participantId:"a",attempt:1,count:30,valid:true});
  p=recordShuttleAttempt(p,{participantId:"a",attempt:2,count:40,valid:false});
  p=recordShuttleAttempt(p,{participantId:"b",attempt:1,count:35,valid:true});
  expect(activityStandings(p)[0].participantId).toBe("b");
  expect(()=>recordShuttleAttempt(p,{participantId:"a",attempt:1,count:50,valid:true})).toThrow();
  expect(()=>recordShuttleAttempt(p,{participantId:"a",attempt:3,count:100001,valid:true})).toThrow();
 });
 it("updates a shuttle attempt in place, including invalidating or clearing its count",()=>{
  let p=createActivityProgram({eventId:"e",module:"shuttle",title:"Shuttle",participants:people});
  p=recordShuttleAttempt(p,{participantId:"a",attempt:1,count:30,valid:true});
  p=recordShuttleAttempt(p,{participantId:"a",attempt:2,count:35,valid:true});
  p=updateShuttleAttempt(p,{participantId:"a",attempt:1,count:null,valid:false});
  expect(p.attempts).toHaveLength(2);
  expect(p.attempts[0]).toMatchObject({participantId:"a",attempt:1,count:null,valid:false});
  expect(activityStandings(p)[0]).toMatchObject({participantId:"a",result:"35"});
  expect(()=>updateShuttleAttempt(p,{participantId:"b",attempt:1,count:10,valid:true})).toThrow(/không tồn tại/i);
  expect(()=>updateShuttleAttempt(p,{participantId:"missing",attempt:1,count:10,valid:true})).toThrow(/không tồn tại/i);
  expect(()=>updateShuttleAttempt(p,{participantId:"a",attempt:1,count:100001,valid:true})).toThrow();
 });
 it("persists only valid VNext shuttle category, stage and format configuration",()=>{
  const configured=createActivityProgram({eventId:"e",module:"shuttle",title:"Shuttle",participants:people,shuttleConfig:{category:"DOI_NAM_NU",stage:"FINAL",format:"KNOCKOUT"}});
  expect(configured.shuttleConfig).toEqual({category:"DOI_NAM_NU",stage:"FINAL",format:"KNOCKOUT"});
  expect(()=>createActivityProgram({eventId:"e",module:"shuttle",title:"Shuttle",participants:people,shuttleConfig:{category:"UNKNOWN",stage:"FINAL",format:"KNOCKOUT"}})).toThrow(/hạng mục/i);
  expect(()=>createActivityProgram({eventId:"e",module:"shuttle",title:"Shuttle",participants:people,shuttleConfig:{category:"DON_NAM",stage:"UNKNOWN",format:"KNOCKOUT"}})).toThrow(/vòng thi/i);
  expect(()=>createActivityProgram({eventId:"e",module:"shuttle",title:"Shuttle",participants:people,shuttleConfig:{category:"DON_NAM",stage:"FINAL",format:"UNKNOWN"}})).toThrow(/thể thức/i);
  const running=createActivityProgram({eventId:"e",module:"running",title:"Run",participants:people});
  expect(running.shuttleConfig).toBeUndefined();
 });
 it("scores cooking and handmade with weighted rubrics and locks judged results",()=>{
  const criteria=[{id:"taste",label:"Taste",weight:2,max:10},{id:"look",label:"Look",weight:1,max:10}];
  let p=createActivityProgram({eventId:"e",module:"cooking",title:"Cook",participants:people,criteria});
  p=recordJudging(p,"a",[{criterionId:"taste",score:10},{criterionId:"look",score:5}]);
  p=recordJudging(p,"b",[{criterionId:"taste",score:8},{criterionId:"look",score:8}]);
  expect(activityStandings(p)[0].participantId).toBe("a");
  expect(()=>recordJudging(p,"a",[{criterionId:"taste",score:1},{criterionId:"look",score:1}])).toThrow(/khóa/i);
  expect(activityCsv(p)).toContain("Alpha");
 });
 it("scores VNext default Handmade and Cooking rubrics to a normalized 100-point scale",()=>{
  const handmade=createActivityProgram({eventId:"e",module:"handmade",title:"Craft",participants:people});
  const fullHandmade=recordJudging(handmade,"a",handmade.criteria.map(c=>({criterionId:c.id,score:10})));
  expect(fullHandmade.judgedResults[0].total).toBe(100);
  const cooking=createActivityProgram({eventId:"e",module:"cooking",title:"Cook",participants:people});
  const fullCooking=recordJudging(cooking,"a",cooking.criteria.map(c=>({criterionId:c.id,score:10})));
  expect(fullCooking.judgedResults[0].total).toBe(100);
 });
 it("rejects invalid rubric setup and missing criteria marks",()=>{
  const handmade=createActivityProgram({eventId:"e",module:"handmade",title:"Craft",participants:people});
  expect(handmade.criteria.map(c=>c.weight)).toEqual([30,30,20,20]);
  expect(handmade.criteria.reduce((sum,c)=>sum+c.weight,0)).toBe(100);
  const cooking=createActivityProgram({eventId:"e",module:"cooking",title:"Cook",participants:people});
  expect(cooking.criteria.map(c=>c.weight)).toEqual([25,25,50]);
  expect(cooking.criteria.reduce((sum,c)=>sum+c.weight,0)).toBe(100);
  expect(()=>recordJudging(handmade,"a",[])).toThrow();
 });
});
