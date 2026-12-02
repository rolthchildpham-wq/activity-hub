import {describe,it,expect} from "vitest";import type {CompetitionOps} from "./operations";import {addLedgerEntry,addReferee,assertPermission,assignReferees,auditIntegrity,buildSchedule,closeFixture,defaultOps,financeSummary,generatePlayoff,register,reviewRegistration,standings,updateLiveScore} from "./operations";
const ready=():CompetitionOps=>{let o=defaultOps("football");o=register(o,{kind:"team",name:"Team A",contact:"contact-a",members:["A1"]});o=register(o,{kind:"team",name:"Team B",contact:"contact-b",members:["B1"]});o=reviewRegistration(o,o.registrations[0].id,"approved","admin");o=reviewRegistration(o,o.registrations[1].id,"approved","admin");return {...o,rosterFrozenAt:"2026-11-30T00:00:00Z",rosterFrozenBy:"admin"};};
const withThirdTeam=(o:CompetitionOps):CompetitionOps=>{const {rosterFrozenAt:_frozenAt,rosterFrozenBy:_frozenBy,...openRoster}=o;let next=register(openRoster,{kind:"team",name:"Team C",contact:"contact-c",members:["C1"]});next=reviewRegistration(next,next.registrations[0].id,"approved","admin");return {...next,rosterFrozenAt:"2026-11-30T00:00:00Z",rosterFrozenBy:"admin"};};
describe("competition operations",()=>{it("enforces registration capacity and normalizes team members",()=>{const base={...defaultOps("football"),rules:{...defaultOps("football").rules,maxRegistrations:1}};const first=register(base,{kind:"team",name:"Team A",contact:"contact-a",members:[" A1 "]});expect(first.registrations[0].members).toEqual(["A1"]);expect(()=>register(first,{kind:"team",name:"Team B",contact:"contact-b",members:["B1"]})).toThrow(/giới hạn/);});it("validates and deduplicates registrations",()=>{const o=defaultOps("football");expect(()=>register(o,{kind:"team",name:"",contact:"x",members:["X1"]})).toThrow();const n=register(o,{kind:"team",name:"Team A",contact:"contact-x",members:["A1"]});expect(()=>register(n,{kind:"team",name:"team a",contact:"contact-y",members:["A2"]})).toThrow();});it("builds fixtures from approved teams",()=>expect(buildSchedule(ready(),[{startsAt:"2026-12-01T08:00:00Z",court:"S1"}],"admin").fixtures).toHaveLength(1));it("scores, closes and calculates standings",()=>{let o=buildSchedule(ready(),[{startsAt:"2026-12-01T08:00:00Z",court:"S1"}],"admin");o=updateLiveScore(o,o.fixtures[0].id,2,1,"umpire");o=closeFixture(o,o.fixtures[0].id,"umpire");expect(standings(o)[0].points).toBe(3);});it("records finance and referees",()=>{let o=addReferee(ready(),{name:"Ref",phone:"123",sports:["football"],active:true},"admin");o=addLedgerEntry(o,{type:"income",category:"fee",description:"Entry",amount:100,paidAt:"2026-12-01"},"admin");expect(o.ledger).toHaveLength(1);expect(o.referees).toHaveLength(1);});it("calculates adjustments in both directions",()=>{let o=ready();o=addLedgerEntry(o,{type:"income",category:"fee",description:"Income",amount:1000,paidAt:"2026-12-01"},"admin");o=addLedgerEntry(o,{type:"adjustment",direction:"increase",category:"correction",description:"Increase",amount:200,paidAt:"2026-12-01"},"admin");o=addLedgerEntry(o,{type:"adjustment",direction:"decrease",category:"correction",description:"Decrease",amount:50,paidAt:"2026-12-01"},"admin");expect(financeSummary(o).balance).toBe(1150);expect(()=>addLedgerEntry(o,{type:"adjustment",category:"correction",description:"Missing direction",amount:20,paidAt:"2026-12-01"},"admin")).toThrow(/chiều điều chỉnh/);});it("rejects same-time team collisions even when rest is zero",()=>{const third=withThirdTeam(ready());const zeroRest={...third,rules:{...third.rules,minRestMinutes:0}};expect(()=>buildSchedule(zeroRest,[{startsAt:"2026-12-01T08:00:00Z",court:"S1"},{startsAt:"2026-12-01T08:00:00Z",court:"S2"},{startsAt:"2026-12-01T09:00:00Z",court:"S3"}],"admin")).toThrow(/thời gian nghỉ/);});it("rejects referee conflicts and mismatched sport eligibility",()=>{let o=withThirdTeam(ready());o={...o,rules:{...o.rules,minRestMinutes:0}};o=buildSchedule(o,[{startsAt:"2026-12-01T08:00:00Z",court:"S1"},{startsAt:"2026-12-01T09:00:00Z",court:"S2"},{startsAt:"2026-12-01T10:00:00Z",court:"S3"}],"admin");o={...o,fixtures:o.fixtures.map((f,i)=>i===1?{...f,startsAt:o.fixtures[0].startsAt}:f)};o=addReferee(o,{name:"Ref",phone:"123",sports:["football"],active:true},"admin");o=assignReferees(o,o.fixtures[0].id,[o.referees[0].id],"admin");expect(()=>assignReferees(o,o.fixtures[1].id,[o.referees[0].id],"admin")).toThrow(/đã được phân công/);const wrong=addReferee(o,{name:"Badminton",phone:"1",sports:["badminton"],active:true},"admin");expect(()=>assignReferees(wrong,o.fixtures[2].id,[wrong.referees[0].id],"admin")).toThrow(/không đúng môn/);});it("enforces role policy",()=>{expect(()=>assertPermission("viewer","finance")).toThrow();expect(()=>assertPermission("umpire","score")).not.toThrow();});it("restricts check-in to admin and organizer",()=>{expect(()=>assertPermission("admin","checkin")).not.toThrow();expect(()=>assertPermission("organizer","checkin")).not.toThrow();expect(()=>assertPermission("umpire","checkin")).toThrow();expect(()=>assertPermission("viewer","checkin")).toThrow();});
it("enforces referee availability windows and rejects invalid availability timestamps",()=>{let o=ready();o=buildSchedule(o,[{startsAt:"2026-12-01T08:00:00Z",endsAt:"2026-12-01T09:00:00Z",court:"S1"}],"admin");o=addReferee(o,{name:"Unavailable",phone:"123",sports:["football"],active:true,availableFrom:"2026-12-01T09:00:00Z",availableTo:"2026-12-01T12:00:00Z"},"admin");expect(()=>assignReferees(o,o.fixtures[0].id,[o.referees[0].id],"admin")).toThrow(/không khả dụng/);expect(()=>addReferee(o,{name:"Bad dates",phone:"123",sports:["football"],active:true,availableFrom:"not-a-date"},"admin")).toThrow(/không hợp lệ/);});});

describe("football groups and playoff progression",()=>{
 const readyFour=()=>{
  let o=defaultOps("football");
  for(const name of ["Team A","Team B","Team C","Team D"]){
   o=register(o,{kind:"team",name,contact:name,members:[name+" player"]});
   const registration=o.registrations[0];
   o=reviewRegistration(o,registration.id,"approved","admin");
  }
  return {...o,rosterFrozenAt:"2026-12-01T00:00:00Z",rosterFrozenBy:"admin",rules:{...o.rules,format:"groups_playoff" as const,groupCount:2,qualifiersPerGroup:2}};
 };
 const groupSlots=[
  {startsAt:"2026-12-01T08:00:00Z",endsAt:"2026-12-01T09:00:00Z",court:"S1"},
  {startsAt:"2026-12-01T09:30:00Z",endsAt:"2026-12-01T10:30:00Z",court:"S2"}
 ];
 const playoffSlots=[
  {startsAt:"2026-12-02T08:00:00Z",endsAt:"2026-12-02T09:30:00Z",court:"S1"},
  {startsAt:"2026-12-02T08:00:00Z",endsAt:"2026-12-02T09:30:00Z",court:"S2"},
  {startsAt:"2026-12-02T12:00:00Z",endsAt:"2026-12-02T13:30:00Z",court:"S1"}
 ];
 it("requires completed group fixtures before creating semifinals and final",()=>{
  const grouped=buildSchedule(readyFour(),groupSlots,"admin");
  expect(grouped.fixtures).toHaveLength(2);
  expect(()=>generatePlayoff(grouped,playoffSlots,"admin")).toThrow(/hoàn tất toàn bộ trận vòng bảng/);
 });
 it("creates cross-group semifinals and advances winners into the final",()=>{
  let grouped=buildSchedule(readyFour(),groupSlots,"admin");
  for(const fixture of [...grouped.fixtures]){
   grouped=updateLiveScore(grouped,fixture.id,2,0,"umpire");
   grouped=closeFixture(grouped,fixture.id,"umpire");
  }
  let bracket=generatePlayoff(grouped,playoffSlots,"admin");
  expect(bracket.fixtures.filter(f=>f.stage==="playoff")).toHaveLength(2);
  expect(bracket.fixtures.filter(f=>f.stage==="final")).toHaveLength(1);
  expect(auditIntegrity(bracket).ok).toBe(true);
  const semifinals=bracket.fixtures.filter(f=>f.stage==="playoff");
  const tiedSemi=updateLiveScore(bracket,semifinals[0].id,1,1,"umpire");
  expect(()=>closeFixture(tiedSemi,semifinals[0].id,"umpire")).toThrow(/luân lưu/);
  for(const [index,fixture] of semifinals.entries()){
   bracket=updateLiveScore(bracket,fixture.id,index===0?2:0,index===0?0:2,"umpire");
   bracket=closeFixture(bracket,fixture.id,"umpire");
  }
  const final=bracket.fixtures.find(f=>f.stage==="final")!;
  expect(final.home).not.toBe("");
  expect(final.away).not.toBe("");
  expect(final.home).not.toBe(final.away);
  expect(auditIntegrity(bracket).ok).toBe(true);
 });
});
