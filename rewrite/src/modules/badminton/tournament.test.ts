import { describe, expect, it } from "vitest";
import {
  createKnockoutRound, createTournament, recordTournamentResult,
  scheduleTournamentMatches, tournamentReport, tournamentReportCsv, tournamentStandings
} from "./tournament";
import type { TournamentConfig } from "./tournament";

const entrants = [
  { id: "a", name: 'Alpha, "A"', seed: 1 },
  { id: "b", name: "Beta", seed: 2 },
  { id: "c", name: "Gamma", seed: 3 },
  { id: "d", name: "Delta", seed: 4 }
];
const config = (overrides: Partial<TournamentConfig> = {}): TournamentConfig => ({
  id: "cup-2026", title: "TOPKEY Cup", format: "round-robin",
  matchFormat: "21-21-21-change10", entrants, ...overrides
});
const winA = [{ a: 21, b: 10 }, { a: 21, b: 12 }];

describe("badminton tournament lifecycle", () => {
  it("creates a complete round-robin schedule exactly once per pair", () => {
    const tournament = createTournament(config());
    expect(tournament.matches).toHaveLength(6);
    expect(new Set(tournament.matches.map(m => [...m.entrantIds].sort().join("|"))).size).toBe(6);
    expect(tournament.groups[0].entrantIds).toEqual(["a", "b", "c", "d"]);
  });

  it("creates balanced seeded groups and group fixtures", () => {
    const tournament = createTournament(config({ format: "group-knockout", groupCount: 2 }));
    expect(tournament.groups.map(group => group.entrantIds.length)).toEqual([2, 2]);
    expect(tournament.matches).toHaveLength(2);
    expect(tournament.matches.every(match => match.stage === "group")).toBe(true);
  });

  it("creates first-round fixtures and records byes for a non-power-of-two draw", () => {
    const tournament = createTournament(config({ format: "single-elimination", entrants: entrants.slice(0, 3) }));
    expect(tournament.byeAdvancers).toEqual(["a"]);
    expect(tournament.matches).toHaveLength(1);
    expect(tournament.matches[0].entrantIds).toEqual(["b", "c"]);
  });

  it("rejects duplicate entrants and invalid group counts", () => {
    expect(() => createTournament(config({ entrants: [entrants[0], entrants[0]] }))).toThrow();
    expect(() => createTournament(config({ format: "group-knockout", groupCount: 1 }))).toThrow();
  });

  it("records only valid completed badminton results and prevents overwrites", () => {
    const tournament = createTournament(config());
    const match = tournament.matches[0];
    const done = recordTournamentResult(tournament, match.id, winA);
    expect(done.matches[0].result?.winner).toBe(0);
    expect(done.matches[0].status).toBe("completed");
    expect(() => recordTournamentResult(done, match.id, winA)).toThrow();
    expect(() => recordTournamentResult(tournament, match.id, [{ a: 21, b: 21 }])).toThrow();
  });

  it("ranks group standings by match points, set difference and point difference", () => {
    let tournament = createTournament(config());
    tournament = recordTournamentResult(tournament, tournament.matches[0].id, winA);
    tournament = recordTournamentResult(tournament, tournament.matches[1].id, [{ a: 10, b: 21 }, { a: 12, b: 21 }]);
    const rows = tournamentStandings(tournament);
    expect(rows[0].entrantId).toBe("a");
    expect(rows[0].matchPoints).toBe(2);
    expect(rows[0].played).toBe(1);
    expect(rows[1].matchPoints).toBe(2);
  });

  it("schedules all matches without court conflicts and respects player rest", () => {
    const tournament = createTournament(config({ entrants: entrants.slice(0, 3) }));
    const slots = [
      { startsAt: "2026-12-01T08:00:00.000Z", court: "1" },
      { startsAt: "2026-12-01T09:00:00.000Z", court: "1" },
      { startsAt: "2026-12-01T10:00:00.000Z", court: "1" }
    ];
    const scheduled = scheduleTournamentMatches(tournament, slots, { restMinutes: 30 });
    expect(scheduled.matches.every(match => Boolean(match.scheduledAt && match.court))).toBe(true);
    expect(new Set(scheduled.matches.map(match => match.scheduledAt + "|" + match.court)).size).toBe(3);
  });

  it("fails closed when slots cannot satisfy rest or court capacity", () => {
    const tournament = createTournament(config({ entrants: entrants.slice(0, 3) }));
    expect(() => scheduleTournamentMatches(tournament, [
      { startsAt: "2026-12-01T08:00:00.000Z", court: "1" },
      { startsAt: "2026-12-01T08:05:00.000Z", court: "1" }
    ], { restMinutes: 30 })).toThrow();
  });

  it("creates knockout rounds with deterministic byes", () => {
    const tournament = createTournament(config());
    const next = createKnockoutRound(tournament, ["a", "b", "c"], 2);
    expect(next.byeAdvancers).toEqual(["a"]);
    expect(next.matches).toHaveLength(1);
    expect(next.matches[0].entrantIds).toEqual(["b", "c"]);
  });

  it("exports a report with match results, standings and escaped CSV", () => {
    let tournament = createTournament(config());
    tournament = recordTournamentResult(tournament, tournament.matches[0].id, winA);
    const report = tournamentReport(tournament);
    expect(report.matches[0].score).toBe("21-10, 21-12");
    expect(report.standings[0].rows).toHaveLength(4);
    expect(tournamentReportCsv(tournament)).toContain('"Alpha, ""A"""');
    expect(tournamentReportCsv(tournament).charCodeAt(0)).toBe(0xfeff);
  });
});
