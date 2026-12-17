const fs = require("node:fs");
const vm = require("node:vm");
const baseScheduler = {
  previewSchedule(sport, state, opts) {
    const chosen = state.teams.filter((t) => opts.selectedTeamIds.includes(t.id));
    const unscheduled = [];
    for (let i = 0; i < chosen.length; i++) {
      for (let j = i + 1; j < chosen.length; j++) {
        unscheduled.push({ teamA: chosen[i], teamB: chosen[j], category: "Đôi", round: "GROUP" });
      }
    }
    return { days: ["2026-12-20", "2026-12-21", "2026-12-22"], scheduled: [], unscheduled };
  }
};
const ctx = { window: { TopkeyScheduler: baseScheduler }, console };
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(process.argv[2], "utf8"), ctx);
const api = ctx.window.TopkeyScheduler;
const state = {
  teams: [
    { id: "A", name: "Alpha", members: "An, Bình" },
    { id: "B", name: "Beta", members: "Chi, Dũng" },
    { id: "C", name: "Gamma", members: "An, Hoa" }
  ],
  courts: [{ id: "C1", name: "Court 1" }, { id: "C2", name: "Court 2" }],
  matches: []
};
const sport = { durationMin: 30, restMin: 20 };
const opts = {
  selectedTeamIds: ["A", "B", "C"], format: "ROUND_ROBIN", category: "Đôi", round: "GROUP",
  startDate: "2026-12-20", endDate: "2026-12-22", startTime: "08:00", endTime: "12:00",
  durationMin: 30, minRestMin: 20, maxMatchesPerDay: 8, keepExisting: false,
  playerBusyText: "An:2026-12-20", teamDailyLimitsText: "A:2", priorityDatesText: "B:2026-12-21"
};
const result = api.previewSchedule(sport, state, opts);
if (!result.scheduled.length) throw new Error("expected at least one scheduled match");
if (result.scheduled.some((m) => m.date === "2026-12-20" &&
  (m.teamAId === "A" || m.teamBId === "A" || m.teamAId === "C" || m.teamBId === "C"))) {
  throw new Error("player busy rule failed");
}
for (const m of result.scheduled) {
  if (!m.courtId || !m.time) throw new Error("missing court/time");
}
console.log("PASS V4 H97 scheduler unit smoke:", result.scheduled.length, "scheduled;", result.unscheduled.length, "unscheduled");
