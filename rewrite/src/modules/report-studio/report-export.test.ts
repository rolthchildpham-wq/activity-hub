import { describe, expect, it } from "vitest";
import type { Event } from "../../core/domain";
import { buildEventReport } from "../../core/report-data";
import { createReportDesign } from "../../core/report-design";
import { toLegacyPlan, toLegacyReport } from "./workspace";
import { createTournament } from "../badminton/tournament";
import { createTeamCompetition, recordFootballResult, recordVolleyballResult } from "../team-sports/competition";
import { createActivityProgram, recordJudging, recordRunner, recordShuttleAttempt } from "../activity-program/program";

const eventBase = (module: Event["module"]): Event => ({
  id: "report-export-test", title: "TOPKEY Test Cup", module,
  startDate: "2026-12-01", endDate: "2026-12-02", status: "active",
  participants: [], matches: []
});
const convert = (event: Event) => {
  const report = buildEventReport(event, "2026-11-29T00:00:00.000Z");
  return toLegacyReport(event, report, createReportDesign(event.module, event.title));
};

describe("PPTX export adapter", () => {
  it("maps badminton group standings and match model", () => {
    const event = eventBase("badminton");
    event.badmintonTournament = createTournament({
      id: event.id, title: event.title, format: "round-robin",
      matchFormat: "21-21-21-change10",
      entrants: [{ id: "a", name: "Alpha" }, { id: "b", name: "Bravo" }]
    });
    const output = convert(event) as { rankings: Record<string, Array<{name:string;w:number;l:number;points:number}>> };
    expect(output.rankings["Bảng A"][0]).toMatchObject({ name: "Alpha", w: 0, l: 0, points: 0 });
  });

  it.each(["volleyball", "football"] as const)("maps %s team rankings", module => {
    const event = eventBase(module);
    let competition = createTeamCompetition({
      id: event.id, title: event.title, sport: module,
      teams: [{ id: "a", name: "Alpha" }, { id: "b", name: "Bravo" }]
    });
    const matchId = competition.matches[0].id;
    competition = module === "football"
      ? recordFootballResult(competition, matchId, 2, 1)
      : recordVolleyballResult(competition, matchId, [{home:25,away:20},{home:25,away:21},{home:25,away:22}]);
    event.teamCompetition = competition;
    const output = convert(event) as { rankings: Record<string, Array<{name:string;points:number}>>; matches:Array<{teamA:string;teamB:string;result:string;status:string}> };
    expect(Object.values(output.rankings).flat()[0]).toMatchObject({ name: "Alpha" });
    expect(output.matches[0]).toMatchObject({teamA:"Alpha",teamB:"Bravo",result:module==="football"?"2-1":"25-20 / 25-21 / 25-22",status:"FINISHED"});
  });

  it("maps running time into the template rank model and retains DNF rows", () => {
    const event = eventBase("running");
    let program = createActivityProgram({
      eventId: event.id, module: "running", title: "Run",
      participants: [{ id: "a", name: "Alpha", bib: "001" }, { id: "b", name: "Bravo", bib: "002" }]
    });
    program = recordRunner(program, { participantId: "a", bib: "001", status: "finished", elapsedMs: 90000 });
    program = recordRunner(program, { participantId: "b", bib: "002", status: "dnf", elapsedMs: 0 });
    event.activityProgram = program;
    const output = convert(event) as { mode:string; rankings:Record<string,Array<{name:string;bestTime?:string}>>; matches:Array<{teamA:string;result:string}> };
    expect(output.mode).toBe("time");
    expect(output.rankings["Bảng xếp hạng"].some(row => row.name === "Alpha")).toBe(true);
    expect(output.matches).toHaveLength(2);
    expect(output.matches[1].teamA).toBe("Bravo");
  });

  it("maps shuttle attempts without dropping invalid attempts", () => {
    const event = eventBase("shuttle");
    let program = createActivityProgram({ eventId:event.id, module:"shuttle", title:"Shuttle", participants:[{id:"a",name:"Alpha"}] });
    program = recordShuttleAttempt(program, { participantId:"a", attempt:1, count:30, valid:true });
    program = recordShuttleAttempt(program, { participantId:"a", attempt:2, count:35, valid:false });
    event.activityProgram = program;
    const output = convert(event) as { matches:Array<{result:string}> };
    expect(output.matches).toHaveLength(2);
    expect(output.matches[1].result).toContain("Không hợp lệ");
  });

  it.each(["cooking", "handmade"] as const)("maps %s rubric totals into judged ranks", module => {
    const event = eventBase(module);
    let program = createActivityProgram({
      eventId:event.id, module, title:"Judged", participants:[{id:"a",name:"Alpha"}],
      criteria:[{id:"taste",label:"Hương vị",weight:1,max:10}]
    });
    program = recordJudging(program, "a", [{criterionId:"taste",score:8}]);
    event.activityProgram = program;
    const output = convert(event) as { mode:string; rankings:Record<string,Array<{name:string;score:number}>> };
    expect(output.mode).toBe("judged");
    expect(Object.values(output.rankings).flat()[0]).toMatchObject({name:"Alpha",score:80});
  });

  it("honors selected pages when building the template plan", () => {
    const design = createReportDesign("badminton", "Cup");
    const plan = toLegacyPlan(design) as Record<string,{enabled:boolean}>;
    expect(plan.cover.enabled).toBe(true);
    expect(plan.summary.enabled).toBe(true);
    expect(plan.results.enabled).toBe(true);
    expect(plan.finance.enabled).toBe(false);
    expect(plan.prizes.enabled).toBe(false);
  });
});
