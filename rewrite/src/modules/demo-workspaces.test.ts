import { describe, expect, it } from "vitest";
import { createDemoWorkspaces, validateDemoWorkspaces } from "./demo-workspaces";

describe("deterministic demo workspaces", () => {
  it("creates all seven module workspaces with coherent linked records", () => {
    const events = createDemoWorkspaces();
    expect(events.map(event => event.module)).toEqual(["badminton","volleyball","football","running","shuttle","cooking","handmade"]);
    expect(validateDemoWorkspaces(events)).toEqual([]);
    expect(events.every(event => event.participants.length === 4 && event.matches.length === 2)).toBe(true);
    expect(events.find(event => event.module === "badminton")?.badmintonTournament?.matches.length).toBeGreaterThan(0);
    expect(events.find(event => event.module === "volleyball")?.teamCompetition?.matches.length).toBeGreaterThan(0);
    expect(events.find(event => event.module === "running")?.activityProgram?.runnerResults).toHaveLength(4);
    expect(events.find(event => event.module === "shuttle")?.activityProgram?.attempts).toHaveLength(4);
    expect(events.find(event => event.module === "cooking")?.activityProgram?.judgedResults).toHaveLength(4);
    expect(events.every(event => event.competitionOps?.registrations.length === 4)).toBe(true);
    const football = events.find(event => event.module === "football")?.competitionOps;
    expect(football?.fixtures).toHaveLength(6);
    expect(football?.fixtures.filter(fixture => fixture.status === "completed")).toHaveLength(1);
    expect(football?.fixtures.filter(fixture => fixture.status === "live")).toHaveLength(1);
    expect(football?.referees).toHaveLength(1);
    expect(football?.ledger).toHaveLength(1);
    expect(football?.audit[0].action).toBe("demo:seed");
  });
  it("is deterministic across invocations and creates isolated object graphs", () => {
    const first = createDemoWorkspaces();
    const second = createDemoWorkspaces();
    expect(first).toEqual(second);
    first[0].participants[0].name = "Mutated";
    expect(second[0].participants[0].name).toBe("An Nguyễn");
  });
});
