import type { Event, Match, Participant, SportModule } from "../core/domain";
import { createTournament } from "./badminton/tournament";
import { createTeamCompetition } from "./team-sports/competition";
import { createActivityProgram } from "./activity-program/program";
import { defaultOps, type CompetitionOps, type Registration } from "./competition-operations/operations";
import type { Criterion } from "./rubric/scoring";

const DEMO_DATE = "2026-12-02";
const names = ["An Nguyễn", "Bình Trần", "Chi Lê", "Dũng Phạm"];
const participants = (module: SportModule): Participant[] => names.map((name, index) => ({
  id: `demo-${module}-p${index + 1}`, name, seed: index + 1
}));
const matches = (eventId: string, module: SportModule, people: Participant[]): Match[] => [
  { id: `${eventId}-m1`, eventId, module, date: DEMO_DATE, court: "Sân 1", participants: [people[0], people[1]], status: "completed", score: { home: 21, away: 18 }, completedAt: DEMO_DATE },
  { id: `${eventId}-m2`, eventId, module, date: DEMO_DATE, court: "Sân 2", participants: [people[2], people[3]], status: "scheduled" }
];
const criteria: Criterion[] = [
  { id: "quality", label: "Chất lượng", weight: 50, max: 10 },
  { id: "creativity", label: "Sáng tạo", weight: 30, max: 10 },
  { id: "presentation", label: "Trình bày", weight: 20, max: 10 }
];
function activity(module: "running"|"shuttle"|"cooking"|"handmade", eventId: string, people: Participant[]) {
  const inputPeople = people.map((p, index) => ({ id: p.id, name: p.name, ...(module === "running" ? { bib: String(101 + index) } : {}) }));
  const program = createActivityProgram({ eventId, module, title: `Demo ${module}`, participants: inputPeople, criteria: module === "cooking" || module === "handmade" ? criteria : [] });
  if (module === "running") {
    program.runnerResults = inputPeople.map((p, index) => ({ participantId: p.id, bib: p.bib!, elapsedMs: 900000 + index * 45000, status: "finished" as const }));
  } else if (module === "shuttle") {
    program.attempts = inputPeople.map((p, index) => ({ participantId: p.id, attempt: 1, count: 30 + index * 5, valid: true }));
  } else {
    program.judgedResults = inputPeople.map((p, index) => ({
      participantId: p.id,
      marks: criteria.map((c, ci) => ({ criterionId: c.id, score: Math.max(0, 9 - index - (ci === 2 ? 1 : 0)) })),
      total: Math.round((criteria.reduce((sum, c, ci) => sum + Math.max(0, 9 - index - (ci === 2 ? 1 : 0)) / c.max * c.weight, 0) / criteria.reduce((sum, c) => sum + c.weight, 0)) * 10000) / 100
    }));
  }
  return program;
}
function operations(module: SportModule, eventId: string, people: Participant[]): CompetitionOps {
  const base = defaultOps(module);
  const registrations: Registration[] = people.map((p, index) => ({
    id: `${eventId}-reg-${index + 1}`, code: `DEMO-${module.toUpperCase()}-${index + 1}`,
    kind: module === "volleyball" || module === "football" ? "team" : "individual",
    name: p.name, contact: `demo+${module}${index + 1}@example.test`,
    members: [p.name], status: "approved", createdAt: `${DEMO_DATE}T08:00:00.000Z`
  }));
  const fixtures = [{
    id: `${eventId}-ops-fixture-1`, round: 1, stage: (module === "running" ? "time_trial" : module === "cooking" || module === "handmade" ? "judged" : "league") as "time_trial"|"judged"|"league",
    home: registrations[0].id, away: module === "running" || module === "cooking" || module === "handmade" ? "" : registrations[1].id,
    court: "Khu A", startsAt: `${DEMO_DATE}T09:00:00.000Z`, endsAt: `${DEMO_DATE}T10:00:00.000Z`,
    status: "completed" as const, scoreHome: 21, scoreAway: 18, refereeIds: []
  }];
  return { ...base, registrations, fixtures, rosterFrozenAt: `${DEMO_DATE}T08:30:00.000Z`, rosterFrozenBy: "demo-seed" };
}
export function createDemoWorkspaces(): Event[] {
  const modules: SportModule[] = ["badminton", "volleyball", "football", "running", "shuttle", "cooking", "handmade"];
  return modules.map((module, index) => {
    const id = `demo-${module}`;
    const people = participants(module);
    const event: Event = {
      id, title: `Demo · ${module[0].toUpperCase() + module.slice(1)}`,
      module, startDate: DEMO_DATE, endDate: DEMO_DATE,
      status: index % 3 === 0 ? "completed" : "active",
      participants: people, matches: matches(id, module, people),
      competitionOps: operations(module, id, people)
    };
    if (module === "badminton") {
      event.badmintonTournament = createTournament({
        id: `${id}-tournament`, title: "Demo Badminton Open", format: "round-robin",
        matchFormat: "21-21-21-change10", entrants: people.map(p => ({ id: p.id, name: p.name, seed: p.seed }))
      }, `${DEMO_DATE}T08:00:00.000Z`);
    } else if (module === "volleyball" || module === "football") {
      event.teamCompetition = createTeamCompetition({
        id: `${id}-competition`, title: `Demo ${module} League`, sport: module,
        teams: people.map(p => ({ id: p.id, name: p.name, seed: p.seed }))
      }, `${DEMO_DATE}T08:00:00.000Z`);
    } else {
      event.activityProgram = activity(module, id, people);
    }
    return event;
  });
}
export function validateDemoWorkspaces(events: Event[]): string[] {
  const errors: string[] = [];
  const eventIds = new Set<string>();
  for (const event of events) {
    if (eventIds.has(event.id)) errors.push(`DUPLICATE_EVENT:${event.id}`);
    eventIds.add(event.id);
    const people = new Set(event.participants.map(p => p.id));
    if (event.participants.length < 2) errors.push(`EMPTY_PARTICIPANTS:${event.id}`);
    for (const match of event.matches) {
      if (match.eventId !== event.id) errors.push(`MATCH_EVENT_MISMATCH:${match.id}`);
      if (match.participants.some(p => !people.has(p.id))) errors.push(`ORPHAN_MATCH_PARTICIPANT:${match.id}`);
    }
    if (event.activityProgram && (event.activityProgram.eventId !== event.id || event.activityProgram.participants.some(p => !people.has(p.id)))) errors.push(`ACTIVITY_LINK_MISMATCH:${event.id}`);
    if (event.teamCompetition && event.teamCompetition.teams.some(t => !people.has(t.id))) errors.push(`TEAM_LINK_MISMATCH:${event.id}`);
    if (event.badmintonTournament && event.badmintonTournament.entrants.some(e => !people.has(e.id))) errors.push(`TOURNAMENT_LINK_MISMATCH:${event.id}`);
    if (event.competitionOps && event.competitionOps.fixtures.some(f => !event.competitionOps!.registrations.some(r => r.id === f.home) || (f.away && !event.competitionOps!.registrations.some(r => r.id === f.away)))) errors.push(`OPS_FIXTURE_ORPHAN:${event.id}`);
  }
  return errors;
}
