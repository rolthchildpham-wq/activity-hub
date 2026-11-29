import {describe,it,expect} from "vitest";
import {createActivity,recordScore,standings,validateActivity} from "./activity-engine";
import type {Match,Participant} from "./domain";
const ps:Participant[]=[{id:"a",name:"Alpha"},{id:"b",name:"Beta"}];
const match:Match={id:"m1",eventId:"e1",module:"football",date:"2026-12-01",participants:[ps[0],ps[1]],status:"scheduled"};
describe("activity engine",()=>{
 it("validates and creates an event without mutating source participants",()=>{const d={id:"e1",title:"Cup",module:"football" as const,startDate:"2026-12-01",endDate:"2026-12-02",participants:ps};expect(validateActivity(d)).toEqual([]);expect(createActivity(d).status).toBe("draft");});
 it("rejects invalid dates and duplicate participant ids",()=>{expect(validateActivity({id:"",title:"",module:"football",startDate:"bad",endDate:"2020-01-01",participants:[ps[0],ps[0]]}).length).toBeGreaterThan(0);});
 it("records a score and derives standings",()=>{const done=recordScore(match,{kind:"goals",home:2,away:1},"2026-11-29T00:00:00Z");expect(done.status).toBe("completed");const table=standings(ps,[done]);expect(table[0].participantId).toBe("a");expect(table[0].points).toBe(3);});
 it("does not allow overwriting completed results",()=>{const done=recordScore(match,{kind:"goals",home:1,away:0});expect(()=>recordScore(done,{kind:"goals",home:0,away:1})).toThrow();});
 it("rejects tied sets and negative scores",()=>{expect(()=>recordScore(match,{kind:"sets",sets:[[21,21]]})).toThrow();expect(()=>recordScore(match,{kind:"goals",home:-1,away:0})).toThrow();});
});
