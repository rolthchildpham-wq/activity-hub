import {describe,expect,it} from "vitest";
import {activeLiveMatches,bracketRounds,buildSportsAnalytics,groupSchedule,headToHead,summarizeFinance,UNIFIED_SPORTS} from "./next-ui-parity";
describe("Next UI parity domain",()=>{
 it("retains eight sports and marks Vlog external",()=>{expect(UNIFIED_SPORTS.map(s=>s.key)).toEqual(["football","badminton","volleyball","running","handmade","vlog","shuttle","cooking"]);expect(UNIFIED_SPORTS.find(s=>s.key==="vlog")?.workspace).toBe("external-vlog");});
 it("groups schedule chronologically and retains unscheduled rows",()=>expect(groupSchedule({b:{date:"2026-12-02"},a:{date:"2026-12-01"},c:{}}).map(g=>g.date)).toEqual(["2026-12-01","2026-12-02","Chưa xếp ngày"]));
 it("orders bracket stages",()=>expect(bracketRounds({f:{stage:"FINAL"},s:{stage:"SF"},g:{stage:"GROUP"}}).map(g=>g.stage)).toEqual(["GROUP","SF","FINAL"]));
 it("deduplicates live matches",()=>expect(activeLiveMatches({m:{status:"LIVE"}},{a:{matchId:"m",started:true}})).toHaveLength(1));
 it("summarizes finance and flags requested amounts",()=>expect(summarizeFinance({a:{type:"INCOME",amount:100},b:{type:"EXPENSE",amount:40,status:"REQUESTED"}})).toEqual({income:100,expense:40,balance:60,requested:1}));
 it("analytics only uses completed scored matches with valid teams",()=>{const r=buildSportsAnalytics({m:{status:"FINISHED",teamAId:"a",teamBId:"b",scoreA:2,scoreB:1},l:{status:"LIVE",teamAId:"a",teamBId:"b",scoreA:3,scoreB:0}},{a:{name:"Alpha"},b:{name:"Beta"}});expect(r.scoredCompleted).toBe(1);expect(r.teamRecords[0]).toMatchObject({id:"a",played:1,won:1,winRate:100});expect(r.teamRecords[1]).toMatchObject({id:"b",played:1,lost:1});});
 it("compares head-to-head records in either team ordering",()=>{const result=headToHead({m1:{status:"FINISHED",teamAId:"a",teamBId:"b",scoreA:2,scoreB:1},m2:{status:"FINISHED",teamAId:"b",teamBId:"a",scoreA:3,scoreB:2},live:{status:"LIVE",teamAId:"a",teamBId:"b",scoreA:5,scoreB:0}},"a","b");expect(result).toEqual({meetings:2,a:{won:1,drawn:0,lost:1,pointsFor:4,pointsAgainst:4},b:{won:1,drawn:0,lost:1,pointsFor:4,pointsAgainst:4}});});
});
