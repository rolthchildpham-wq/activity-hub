import { describe,it,expect } from "vitest";
import { rescheduleUnplayed } from "./rules";
import type { Match } from "../../core/domain";
const match=(id:string,date:string,status:"scheduled"|"completed",score?:unknown):Match=>({id,eventId:"e",module:"badminton",date,participants:[{id:"p1",name:"A"},{id:"p2",name:"B"}],status,score});
describe("badminton rescheduler",()=>{
 it("preserves completed matches and their dates/results",()=>{
  const done=match("1","2026-12-01","completed",[21,15]);
  const pending=match("2","2026-12-01","scheduled");
  const out=rescheduleUnplayed([done,pending],["2026-12-02"],{maxMatchesPerDay:20,maxPerParticipantPerDay:2});
  expect(out.find(x=>x.id==="1")).toEqual(done);
  expect(out.find(x=>x.id==="2")?.date).toBe("2026-12-02");
 });
 it("enforces participant daily limit",()=>{
  const a=match("1","x","scheduled"),b=match("2","x","scheduled"),c=match("3","x","scheduled");
  expect(()=>rescheduleUnplayed([a,b,c],["2026-12-02"],{maxMatchesPerDay:20,maxPerParticipantPerDay:2})).toThrow();
 });
});
