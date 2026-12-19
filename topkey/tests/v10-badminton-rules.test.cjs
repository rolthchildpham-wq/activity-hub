const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.resolve(__dirname, "..", "v10-audit-ready", "assets", "js");
const local = new Map();
const context = {
  window: {},
  localStorage: {
    getItem: (key) => local.has(key) ? local.get(key) : null,
    setItem: (key, value) => local.set(key, String(value)),
    removeItem: (key) => local.delete(key)
  },
  Date, Math, Number, String, Object, Array, Set, Map, JSON, console
};
vm.createContext(context);
vm.runInContext(fs.readFileSync(path.join(root, "rule-engine.js"), "utf8"), context, { filename: "rule-engine.js" });
vm.runInContext(fs.readFileSync(path.join(root, "smart-scheduler.js"), "utf8"), context, { filename: "smart-scheduler.js" });

const R = context.window.TopkeyRules;
const Scheduler = context.window.TopkeyScheduler;
assert.ok(R && Scheduler, "V10 rule engine and scheduler must load");

const expectedFormats = [
  ["BEST_OF_3_21_SWITCH_10", [21, 21, 21], 10],
  ["SETS_21_21_15_SWITCH_7", [21, 21, 15], 7],
  ["BEST_OF_3_15_SWITCH_7", [15, 15, 15], 7]
];
for (const [code, targets, switchAt] of expectedFormats) {
  const format = R.getSportFormat("badminton", code);
  assert.ok(format, "format " + code + " must resolve");
  assert.deepEqual(Array.from(format.sets), targets);
  assert.equal(format.switchAt, switchAt);
  assert.equal(format.winBy, 2);
  assert.equal(format.capPoints, 30);
  assert.equal(format.setsToWin, 2);
}
assert.equal(R.validateSetScore(21, 19, 21, 2, 30).valid, true, "21-19 is a valid 21-point set");
assert.equal(R.validateSetScore(21, 20, 21, 2, 30).valid, false, "21-20 must not finish before cap");
assert.equal(R.validateSetScore(30, 29, 21, 2, 30).valid, true, "30-29 is valid at cap");
assert.equal(R.validateSetScore(30, 30, 21, 2, 30).valid, false, "30-30 cannot be a completed set");
assert.equal(R.validateSetScore(31, 29, 21, 2, 30).valid, false, "scores above cap must be rejected");
assert.equal(R.validateSetScore(15, 13, 15, 2, 30).valid, true, "15-13 is valid for the third-set profile");
assert.equal(R.validateSetScore(35, 33, 25, 2, null).valid, true, "other set sports without a cap must not inherit badminton cap 30");

const teams = ["A", "B", "C", "D", "E", "W", "L"].map((id) => ({
  id, name: "Team " + id, category: "MEN", withdrawn: id === "W", status: id === "L" ? "WITHDRAWN" : "READY"
}));
function result(id, a, b, winner, status = "FINISHED", round = "GROUP") {
  const aWins = winner === a;
  const sets = status === "WALKOVER" ? [] : aWins
    ? [{ set: 1, a: 21, b: 10, finished: true }, { set: 2, a: 21, b: 11, finished: true }]
    : [{ set: 1, a: 10, b: 21, finished: true }, { set: 2, a: 11, b: 21, finished: true }];
  return {
    id, round, category: "MEN", teamAId: a, teamBId: b,
    scoreA: status === "WALKOVER" ? (aWins ? 2 : 0) : (aWins ? 2 : 0),
    scoreB: status === "WALKOVER" ? (aWins ? 0 : 2) : (aWins ? 0 : 2),
    status, winnerId: winner, sets, updatedAt: "2026-12-19T08:00:00.000Z",
    ...(status === "WALKOVER" ? { walkoverTeamId: aWins ? b : a } : {})
  };
}
R.SPORTS.badminton.winPts = 3;
R.SPORTS.badminton.lossPts = 0;
R.SPORTS.badminton.walkoverWinPts = 5;
const groupMatches = [
  result("ab-finished", "A", "B", "A"),
  result("ab-duplicate-wo", "A", "B", "A", "WALKOVER"),
  result("ac", "A", "C", "A"),
  result("bc", "B", "C", "B"),
  result("bd", "B", "D", "B"),
  result("cd", "C", "D", "C"),
  result("ce", "C", "E", "C"),
  result("de-wo", "D", "E", "D", "WALKOVER"),
  result("cancelled", "A", "W", "A", "CANCELLED"),
  result("knockout", "W", "B", "B", "FINISHED", "KNOCKOUT")
];
const standings = R.computeStandings("badminton", teams, groupMatches, "MEN");
const rank = Object.fromEntries(standings.map((row, index) => [row.id, index + 1]));
assert.ok(rank.A < rank.B && rank.B < rank.C, "three-way tie must resolve through mini-league head-to-head points");
assert.equal(standings.find((row) => row.id === "A").pts, 6, "duplicate pair must not double-count a finished win");
assert.equal(standings.find((row) => row.id === "D").pts, 5, "walkover winner must use configured walkoverWinPts");
assert.equal(standings.find((row) => row.id === "E").pts, 0, "lossPoints must be applied");
assert.equal(standings.at(-1).id, "W", "withdrawn teams must be placed after eligible teams");
assert.equal(standings.find((row) => row.id === "W").rankingEligible, false);
assert.equal(standings.find((row) => row.id === "L").rankingEligible, false, "legacy status-only WITHDRAWN teams must also be ineligible");
assert.ok(standings.anomalies.some((item) => item.type === "DUPLICATE_GROUP_PAIR"), "duplicate group pair must be surfaced for audit");
assert.equal(standings.find((row) => row.id === "W").played, 0, "CANCELLED and KNOCKOUT results must not count in group standings");

const scheduledTeams = ["A", "B", "C"].map((id) => ({ id, name: id, category: "MEN", withdrawn: false }));
const finishedAB = {
  id: "finished-ab", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C1",
  round: "GROUP", category: "MEN", teamAId: "A", teamBId: "B",
  scoreA: 2, scoreB: 0, status: "FINISHED", winnerId: "A",
  sets: [{ a: 21, b: 10, finished: true }, { a: 21, b: 11, finished: true }]
};
const oldUnplayedAC = {
  id: "old-ac", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C2",
  round: "GROUP", category: "MEN", teamAId: "A", teamBId: "C",
  scoreA: 0, scoreB: 0, status: "SCHEDULED", sets: []
};
const cancelledBC = {
  id: "cancelled-bc", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C1",
  round: "GROUP", category: "MEN", teamAId: "B", teamBId: "C",
  scoreA: 0, scoreB: 0, status: "CANCELLED", sets: []
};
assert.equal(Scheduler.isProtectedMatch({ status: "SCHEDULED", scoreA: 0, scoreB: 0, sets: [{ a: 21, b: 10, finished: true }] }), true);
assert.equal(Scheduler.isProtectedMatch({ status: "SCHEDULED", scoreA: 0, scoreB: 0, sets: [] }), false);
assert.equal(Scheduler.blocksSchedule({ status: "CANCELLED" }), false);
assert.equal(Scheduler.isProtectedMatch({ status: "CANCELLED" }), true, "cancelled fixtures remain in history");
assert.equal(Scheduler.isProtectedMatch({ status: "SCHEDULED", startedAt: "2026-12-20T08:00:00Z" }), true, "started fixtures must be protected even if status was not updated");
assert.equal(Scheduler.isProtectedMatch({ status: "SCHEDULED", forced: true }), true, "explicit admin-forced fixtures must survive a replace-preview commit");

const state = {
  teams: scheduledTeams,
  courts: [{ id: "C1", name: "Court 1" }, { id: "C2", name: "Court 2" }],
  matches: [finishedAB, oldUnplayedAC, cancelledBC],
  settings: { format: "BEST_OF_3_21_SWITCH_10" }
};
const opts = {
  selectedTeamIds: ["A", "B", "C"], excludedTeamIds: [], teamExceptionsMap: {},
  category: "MEN", format: "ROUND_ROBIN", round: "GROUP",
  startDate: "2026-12-20", endDate: "2026-12-20",
  startTime: "08:00", endTime: "18:00", durationMin: 60, minRestMin: 30,
  maxMatchesPerDay: 8, defaultTeamMaxPerDay: 2,
  lockedDates: "", excludedDates: "", busyDatesText: "", keepExisting: false
};
const preview = Scheduler.previewSchedule(R.SPORTS.badminton, state, opts);
assert.equal(preview.scheduled.length, 2, "the two remaining group pairings should be scheduled");
assert.ok(preview.scheduled.every((m) => m.formatProfile === "BEST_OF_3_21_SWITCH_10"), "new matches must pin their format");

const mixedCategoryState = {
  teams: [
    { id: "M1", name: "Men 1", category: "MEN" }, { id: "M2", name: "Men 2", category: "MEN" },
    { id: "W1", name: "Women 1", category: "WOMEN" }, { id: "W2", name: "Women 2", category: "WOMEN" }
  ],
  courts: [{ id: "C1" }, { id: "C2" }], matches: [], settings: { format: "BEST_OF_3_21_SWITCH_10" }
};
const mixedPreview = Scheduler.previewSchedule(R.SPORTS.badminton, mixedCategoryState, {
  ...opts, selectedTeamIds: ["M1","M2","W1","W2"], category: "ALL", startTime: "08:00",
  endTime: "12:00", durationMin: 60, minRestMin: 20, keepExisting: false
});
assert.equal(mixedPreview.scheduled.length, 2, "ALL category mode should schedule each category separately");
assert.deepEqual([...new Set(mixedPreview.scheduled.map((m) => m.category))].sort(), ["MEN","WOMEN"]);
assert.ok(mixedPreview.scheduled.every((m) => (m.teamAId.startsWith("M") && m.teamBId.startsWith("M")) || (m.teamAId.startsWith("W") && m.teamBId.startsWith("W"))), "men and women must never be paired together");

const busyWindowPreview = Scheduler.previewSchedule(R.SPORTS.badminton, {
  teams: [{ id: "A", name: "A", category: "MEN" }, { id: "B", name: "B", category: "MEN" }],
  courts: [{ id: "C1" }], matches: [], settings: { format: "BEST_OF_3_21_SWITCH_10" }
}, {
  ...opts, selectedTeamIds: ["A","B"], category: "MEN", startTime: "08:00", endTime: "12:00",
  durationMin: 60, minRestMin: 30, busyDatesText: "A:2026-12-20@08:00-09:30", keepExisting: false
});
assert.equal(busyWindowPreview.scheduled.length, 1);
assert.equal(busyWindowPreview.scheduled[0].time, "09:30", "participant busy-time range must block only the configured interval");

assert.ok(!preview.scheduled.some((m) => m.teamAId === "A" && m.teamBId === "B" || m.teamAId === "B" && m.teamBId === "A"), "finished pair must not be generated again");
for (let i = 0; i < preview.scheduled.length; i++) {
  for (let j = i + 1; j < preview.scheduled.length; j++) {
    const a = preview.scheduled[i], b = preview.scheduled[j];
    const startA = Scheduler.toMinutes(a.time), startB = Scheduler.toMinutes(b.time);
    const sameTeam = [a.teamAId, a.teamBId].some((id) => id === b.teamAId || id === b.teamBId);
    if (sameTeam) assert.ok(startA + a.durationMin + 30 <= startB || startB + b.durationMin + 30 <= startA, "same team must receive the configured rest interval");
  }
}

const optimized = Scheduler.optimizeDay([
  { ...finishedAB, date: "2026-12-20", time: "09:00", courtId: "C1" },
  { id: "cd", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C1", teamAId: "C", teamBId: "D", status: "SCHEDULED", scoreA: 0, scoreB: 0 },
  { id: "ce", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C2", teamAId: "C", teamBId: "E", status: "SCHEDULED", scoreA: 0, scoreB: 0 },
  { id: "cancelled-de", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C1", teamAId: "D", teamBId: "E", status: "CANCELLED", scoreA: 0, scoreB: 0 }
], "2026-12-20", "08:00", 60, 30, "18:00", [{ id: "C1" }, { id: "C2" }]);
assert.equal(optimized.fixed.length, 2, "finished and cancelled rows remain protected from movement");
assert.equal(optimized.updatedMovable.length, 2, "unplayed rows should be optimized");
assert.equal(optimized.unscheduled.length, 0);
const cd = optimized.updatedMovable.find((m) => m.id === "cd");
const ce = optimized.updatedMovable.find((m) => m.id === "ce");
assert.equal(cd.time, "08:00", "cancelled row must not block the court");
assert.ok(Scheduler.toMinutes(ce.time) >= Scheduler.toMinutes(cd.time) + 60 + 30, "same participant must rest across different courts");

const overnight = Scheduler.optimizeDay([
  { id: "prev", date: "2026-12-19", time: "22:00", durationMin: 60, courtId: "C1", teamAId: "A", teamBId: "B", status: "FINISHED", scoreA: 2, scoreB: 0 },
  { id: "next", date: "2026-12-20", time: "08:00", durationMin: 60, courtId: "C1", teamAId: "A", teamBId: "C", status: "SCHEDULED", scoreA: 0, scoreB: 0 }
], "2026-12-20", "08:00", 60, 600, "18:00", [{ id: "C1" }]);
assert.ok(Scheduler.toMinutes(overnight.updatedMovable[0].time) >= 540, "minimum rest must also be enforced across midnight (23:00 to 09:00 = 10 hours)");

const appSource = fs.readFileSync(path.join(root, "app.js"), "utf8");
assert.ok(appSource.includes("m.formatProfile || st.settings.format"), "result modal must use each match's pinned format");
assert.ok(appSource.includes("winnerChoice") && appSource.includes("m.walkoverTeamId") && appSource.includes("m.retiredTeamId") && appSource.includes("m.disqualifiedTeamId"), "WO/RETIRED/DQ must persist an explicit winner and losing team");
assert.ok(appSource.includes("snapshotMatches") && appSource.includes("savedSnapshot?.matches"), "schedule commit must detect stale previews and have a rollback snapshot");
assert.ok(appSource.includes("ADMIN_FORCE_SCHEDULE") && appSource.includes("forcedBy"), "admin forced schedule must be audited and recorded");
assert.ok(appSource.includes("withdrawTeam(sportId, teamId)") && appSource.includes("TOPKEY_WITHDRAW_BACKUP"), "withdrawal must use a backed-up policy transition");
assert.ok(appSource.includes('const bothWithdrawn = !!other && (!!other.withdrawn || String(other.status || "").toUpperCase() === "WITHDRAWN");'), "legacy status-only withdrawn opponents must be treated as withdrawn");
assert.ok(appSource.includes("sideChanged") && appSource.includes("fmt.switchAt"), "set result must record the configured end-change threshold");
assert.ok(appSource.includes("Nhập set") && !appSource.includes('id="kq-strict"'), "umpire UI must use per-set result entry and not allow bypassing rule validation");
assert.ok(appSource.includes('P.canEdit(currentUser.role, "umpire")'), "result edits must respect umpire role permissions");
assert.ok(appSource.includes("moveMatchOrder(sportId, date, matchId, dir)") && appSource.includes("trùng sân") && appSource.includes("thời gian nghỉ tối thiểu"), "manual reorder must reject court and rest conflicts");
assert.ok(appSource.includes("KEEP_PLAYED_CANCEL") && appSource.includes("CANCEL_ALL"), "withdrawal policies must be selectable and applied");

console.log("V10 badminton rules/scheduler tests: PASS");
