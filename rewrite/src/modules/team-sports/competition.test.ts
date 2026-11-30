import { describe, expect, it } from "vitest";
import {
  createTeamCompetition, recordFootballResult, recordVolleyballResult,
  scheduleTeamMatches, teamStandings
} from "./competition";

const teams = [
  {id:"A",name:"Alpha",seed:1},
  {id:"B",name:"Bravo",seed:2},
  {id:"C",name:"Charlie",seed:3},
  {id:"D",name:"Delta",seed:4}
];

describe("team sport competition",()=>{
  it("creates complete round-robin fixtures without self-play",()=>{
    const event=createTeamCompetition({id:"cup",title:"Cup",sport:"football",teams});
    expect(event.matches).toHaveLength(6);
    expect(new Set(event.matches.map(m=>[m.homeTeamId,m.awayTeamId].sort().join("-"))).size).toBe(6);
    expect(event.matches.every(m=>m.homeTeamId!==m.awayTeamId)).toBe(true);
  });

  it("supports odd team counts with a bye and no duplicate fixture",()=>{
    const event=createTeamCompetition({id:"cup",title:"Cup",sport:"volleyball",teams:teams.slice(0,3)});
    expect(event.matches).toHaveLength(3);
    expect(new Set(event.matches.map(m=>[m.homeTeamId,m.awayTeamId].sort().join("-"))).size).toBe(3);
  });

  it("records a volleyball match only after a valid best-of-five result",()=>{
    const event=createTeamCompetition({id:"vcup",title:"V Cup",sport:"volleyball",teams});
    const updated=recordVolleyballResult(event,event.matches[0].id,[
      {home:25,away:20},{home:22,away:25},{home:25,away:19},{home:25,away:18}
    ]);
    expect(updated.matches[0].score).toMatchObject({home:3,away:1});
    expect(updated.matches[0].status).toBe("completed");
    expect(()=>recordVolleyballResult(updated,updated.matches[0].id,[
      {home:25,away:20},{home:25,away:20},{home:25,away:20}
    ])).toThrow(/đã chốt/);
    expect(()=>recordVolleyballResult(event,event.matches[1].id,[{home:25,away:24}])).toThrow();
  });

  it("records football scores and permits draws",()=>{
    const event=createTeamCompetition({id:"fcup",title:"F Cup",sport:"football",teams});
    const updated=recordFootballResult(event,event.matches[0].id,2,2);
    expect(updated.matches[0].score).toEqual({home:2,away:2});
    expect(()=>recordFootballResult(updated,updated.matches[0].id,1,0)).toThrow(/đã chốt/);
    expect(()=>recordFootballResult(event,event.matches[1].id,100,0)).toThrow();
  });

  it("ranks football standings by points, goal difference and goals scored",()=>{
    let event=createTeamCompetition({id:"fcup",title:"F Cup",sport:"football",teams:teams.slice(0,3)});
    const ids=event.matches.map(m=>m.id);
    event=recordFootballResult(event,ids[0],2,0);
    event=recordFootballResult(event,ids[1],1,1);
    event=recordFootballResult(event,ids[2],0,3);
    const table=teamStandings(event);
    expect(table[0].teamId).toBe("B");
    expect(table.map(row=>row.rank)).toEqual([1,2,3]);
  });

  it("schedules every match while enforcing court collisions and team rest",()=>{
    const event=createTeamCompetition({id:"fcup",title:"F Cup",sport:"football",teams:teams.slice(0,3)});
    const slots=[
      {startsAt:"2026-12-01T08:00:00.000Z",court:"Court 1"},
      {startsAt:"2026-12-01T09:00:00.000Z",court:"Court 1"},
      {startsAt:"2026-12-01T10:00:00.000Z",court:"Court 1"}
    ];
    const scheduled=scheduleTeamMatches(event,slots,{restMinutes:0});
    expect(scheduled.matches.every(match=>match.scheduledAt&&match.court==="Court 1")).toBe(true);
    expect(()=>scheduleTeamMatches(event,[slots[0],slots[0]])).toThrow();
    expect(()=>scheduleTeamMatches(event,slots,{restMinutes:90})).toThrow();
  });

  it("rejects overlapping court reservations using match duration, not only identical start times",()=>{
    const event=createTeamCompetition({id:"fcup",title:"F Cup",sport:"football",teams:teams.slice(0,3)});
    const overlapping=[
      {startsAt:"2026-12-01T08:00:00.000Z",court:"Court 1",durationMinutes:90},
      {startsAt:"2026-12-01T08:30:00.000Z",court:"Court 1",durationMinutes:60},
      {startsAt:"2026-12-01T10:00:00.000Z",court:"Court 1",durationMinutes:60}
    ];
    expect(()=>scheduleTeamMatches(event,overlapping,{restMinutes:0})).toThrow(/Không đủ khung giờ/);
    const valid=scheduleTeamMatches(event,[overlapping[0],{...overlapping[1],startsAt:"2026-12-01T09:30:00.000Z"},{...overlapping[2],startsAt:"2026-12-01T10:30:00.000Z"}],{restMinutes:0});
    expect(valid.matches.every(match=>match.durationMinutes)).toBe(true);
  });

});

it("awards volleyball 2-1 standings points for a five-set win",()=>{
  let event=createTeamCompetition({id:"vcup",title:"V Cup",sport:"volleyball",teams:teams.slice(0,3)});
  event=recordVolleyballResult(event,event.matches[0].id,[
    {home:25,away:20},{home:22,away:25},{home:25,away:20},{home:20,away:25},{home:15,away:13}
  ]);
  const table=teamStandings(event);
  const winner=table.find(row=>row.teamId===event.matches[0].homeTeamId)!;
  const loser=table.find(row=>row.teamId===event.matches[0].awayTeamId)!;
  expect(winner.points).toBe(2);
  expect(loser.points).toBe(1);
});
