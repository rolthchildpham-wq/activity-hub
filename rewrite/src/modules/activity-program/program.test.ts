import { describe, expect, it } from "vitest";
import { activityCsv, activityStandings, createActivityProgram, recordJudging, recordRunner, recordShuttleAttempt, updateShuttleAttempt } from "./program";

const people=[{id:"a",name:"Alpha",bib:"01"},{id:"b",name:"Bravo",bib:"02"}];
describe("individual activity programs",()=>{
 it("validates participant identity and unique bibs",()=>{
  expect(()=>createActivityProgram({eventId:"e",module:"running",title:"Run",participants:[people[0],{...people[1],bib:"01"}]})).toThrow(/bib/i);
 });
 it("records and ranks running finishers while retaining DNF",()=>{
  let p=createActivityProgram({eventId:"e",module:"running",title:"Run",participants:people});
  p=recordRunner(p,{participantId:"a",bib:"01",elapsedMs:900,status:"finished"});
  p=recordRunner(p,{participantId:"b",bib:"02",elapsedMs:0,status:"dnf"});
  expect(activityStandings(p).map(x=>x.participantId)).toEqual(["a","b"]);
  expect(activityStandings(p)[1].result).toBe("DNF");
  expect(()=>recordRunner(p,{participantId:"a",bib:"01",elapsedMs:800,status:"finished"})).toThrow(/đã được ghi/i);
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
