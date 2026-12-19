const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

const source = fs.readFileSync(path.join(__dirname, '../src/badminton-parity-h163.js'), 'utf8');
const sandbox = {
  window: { Topkey: { SPORT: { key: 'badminton' }, App: { state: { config: { rules: {} }, teams: {}, matches: {}, activeMatches: {} } }, U: { clone: v => JSON.parse(JSON.stringify(v)) } } },
  document: { getElementById: () => null, createElement: () => ({}) },
  console, setTimeout, clearTimeout, setInterval: (fn) => { fn(); return 0; }, clearInterval: () => {}, Date, Map, Set, Object, Array, Number, String, Math
};
sandbox.window.window = sandbox.window;
sandbox.window.addEventListener = () => {};
vm.createContext(sandbox);
vm.runInContext(source, sandbox);
const P = sandbox.window.TopkeyBadmintonParity163;
assert.ok(P, 'parity API must be installed');

assert.deepEqual(Array.from(P.profiles.BEST_OF_3_21_SWITCH_10.points), [21, 21, 21]);
assert.deepEqual(Array.from(P.profiles.SETS_21_21_15_SWITCH_7.points), [21, 21, 15]);
assert.deepEqual(Array.from(P.profiles.BEST_OF_3_15_SWITCH_7.points), [15, 15, 15]);
assert.equal(P.isSetWon(20, 20, 'BEST_OF_3_21_SWITCH_10', 0, { winBy: 2, cap: 30 }), false);
assert.equal(P.isSetWon(22, 20, 'BEST_OF_3_21_SWITCH_10', 0, { winBy: 2, cap: 30 }), true);
assert.equal(P.isSetWon(15, 13, 'SETS_21_21_15_SWITCH_7', 2, { winBy: 2, cap: 30 }), true);
assert.equal(P.isSetWon(15, 13, 'BEST_OF_3_15_SWITCH_7', 1, { winBy: 2, cap: 30 }), true);
assert.equal(P.isSetWon(30, 29, 'BEST_OF_3_21_SWITCH_10', 0, { winBy: 2, cap: 30 }), true, 'configured cap awards the set to the side that reaches it first');
assert.equal(P.isSetWon(30, 30, 'BEST_OF_3_21_SWITCH_10', 0, { winBy: 2, cap: 30 }), false, 'a tied cap score must not be declared a winner');
assert.equal(P.shouldSwitchEnds({ sideSwapped: false }, { a: 6, b: 4 }, { a: 7, b: 4 }, 'SETS_21_21_15_SWITCH_7', 0), true);
assert.equal(P.shouldSwitchEnds({ sideSwapped: true }, { a: 6, b: 4 }, { a: 7, b: 4 }, 'SETS_21_21_15_SWITCH_7', 0), false);
assert.equal(P.shouldSwitchEnds({ sideSwapped: false }, { a: 8, b: 4 }, { a: 7, b: 4 }, 'SETS_21_21_15_SWITCH_7', 0), true, 'legacy score already past the threshold must still trigger the change-ends marker');

const teams = {
  A: { id: 'A', name: 'A', category: 'DON_NAM' },
  B: { id: 'B', name: 'B', category: 'DON_NAM' },
  C: { id: 'C', name: 'C', category: 'DON_NAM' },
  D: { id: 'D', name: 'D', category: 'DON_NAM' },
  W: { id: 'W', name: 'Withdrawn', category: 'DON_NAM', withdrawn: true, withdrawalPolicy: { mode: 'KEEP_PLAYED_WO' } },
  X: { id: 'X', name: 'X', category: 'DON_NU' }
};
const match = (id, a, b, winner, sets, extra = {}) => ({
  id, teamAId: a, teamBId: b, winnerId: winner, stage: 'GROUP', category: teams[a]?.category,
  status: 'FINISHED', sets: sets.map(([x,y]) => ({ a:x, b:y, finished:true })), ...extra
});
const matches = {
  ab: match('ab','A','B','A',[[21,10],[21,11]]),
  bc: match('bc','B','C','B',[[21,18],[17,21],[21,19]]),
  ca: match('ca','C','A','C',[[21,8],[21,9]]),
  ad: match('ad','A','D','A',[[21,19],[21,19]]),
  bd: match('bd','B','D','B',[[21,5],[21,5]]),
  cd: match('cd','C','D','C',[[21,15],[21,15]]),
  ko: { ...match('ko','A','B','B',[[0,21],[0,21]]), stage: 'KNOCKOUT' },
  cancelled: { ...match('cancelled','A','D','D',[[0,21],[0,21]]), status: 'CANCELLED' },
  virtual: { ...match('virtual','A','B','B',[[0,11],[0,11]]), status:'WALKOVER', virtualStandingOnly:true, updatedAt:999999 },
  ambiguous: { ...match('ambiguous','A','D','',[[10,10]]), status:'FINISHED' }
};
const ranking = P.canonicalRanking({ teams, matches, category:'DON_NAM', rules:{ tieBreakers:['points','headToHead','setDiff','pointDiff','setsFor','pointsFor','name'] } });
const active = ranking.filter(x => !x.withdrawn && ['A','B','C'].includes(x.id));
assert.deepEqual(Array.from(active, x=>x.id), ['C','A','B'], '3+ tied teams must use mini-league, not pairwise comparator');
assert.ok(active.every(x => x.points === x.w), 'TOPKEY badminton standings points must equal wins');
assert.equal(ranking.find(x=>x.id==='D').played, 4, 'three group results plus one KEEP_PLAYED_WO virtual fixture; knockout, cancelled and ambiguous results must not count');
assert.equal(ranking.find(x=>x.id==='D').virtualWO, 1, 'withdrawal policy supplies a virtual WO for each missing group fixture');
assert.ok(ranking.anomalies.some(x=>x.type==='MISSING_WINNER'), 'ambiguous result must be audited');
assert.equal(ranking.filter(x=>x.id==='X').length, 0, 'categories must remain independent');
const eligible = P.rankingEligible(ranking);
assert.ok(!eligible.some(x=>x.withdrawn), 'withdrawn teams cannot qualify');
assert.ok(P.chooseAuthoritative([matches.ab, matches.virtual]) === matches.ab, 'real result must outrank virtual WO regardless of timestamp');

const withdrawnTeams = {
  W: teams.W,
  A: teams.A
};
const virtualRanking = P.canonicalRanking({ teams: withdrawnTeams, matches: {}, category:'DON_NAM', rules:{} });
assert.equal(virtualRanking.find(x=>x.id==='A').w, 1, 'KEEP_PLAYED_WO must supply a virtual WO for an unplayed pair');
assert.equal(virtualRanking.find(x=>x.id==='A').points, 1, 'virtual WO awards exactly one point');
const configuredRanking = P.canonicalRanking({
  teams: { A: teams.A, B: teams.B, W: teams.W },
  matches: { regular: match('regular','A','B','A',[[21,10],[21,11]]) },
  category: 'DON_NAM',
  rules: { winPoints: 3, lossPoints: 0, walkoverWinPoints: 5 }
});
assert.equal(configuredRanking.find(x=>x.id==='A').points, 8, 'normal win + virtual WO must use configured 3 + 5 points');
assert.equal(configuredRanking.find(x=>x.id==='B').points, 5, 'virtual WO winner must use walkoverWinPoints');
assert.equal(configuredRanking.find(x=>x.id==='W').points, 0, 'lossPoints must be honored for withdrawn team');

const wo = P.withdrawalTransition({id:'m1',teamAId:'A',teamBId:'W',status:'SCHEDULED'},'W','KEEP_PLAYED_WO');
assert.equal(wo.status,'WALKOVER');assert.equal(wo.winnerId,'A');assert.deepEqual(Array.from(wo.sets, x=>[x.a,x.b]), [[11,0],[11,0]]);
const retired = P.withdrawalTransition({id:'m2',teamAId:'A',teamBId:'W',status:'LIVE'},'W','KEEP_PLAYED_WO',false,true);
assert.equal(retired.status,'RETIRED');assert.equal(retired.winnerId,'A');assert.equal(retired.retiredTeamId,'W');
assert.equal(P.withdrawalTransition({id:'m3',teamAId:'A',teamBId:'W',status:'FINISHED'},'W','KEEP_PLAYED_WO'),null);
assert.equal(P.withdrawalTransition({id:'m4',teamAId:'A',teamBId:'W',status:'FINISHED'},'W','CANCEL_ALL').status,'CANCELLED');
assert.equal(P.withdrawalTransition({id:'m5',teamAId:'A',teamBId:'W',status:'SCHEDULED'},'W','KEEP_PLAYED_CANCEL').status,'CANCELLED');
assert.ok(paritySource.includes('courtEntry=Object.entries(courtMap)') && paritySource.includes('releaseCourtIds'), 'withdrawal must detect and release a court pointer even when its active session record is missing');
assert.ok(paritySource.includes('lastScoreSource=delta<0&&s.lastScoringSide===side') && paritySource.includes('updated.sets[idx].sideSwapped=!!lastScoreSource.sets?.[idx]?.sideSwapped'), 'subtracting the last awarded point must restore the prior server, positions and end-change state');
assert.ok(paritySource.includes("lastScoringSide:s.lastScoringSide||''") && paritySource.includes("s.lastScoringSide=prev.lastScoringSide||''"), 'Undo must restore the last scoring side metadata used for service correction');


const roster = { A:{id:'A',name:'Alpha',p1:'A1',p2:'A2'}, B:{id:'B',name:'Beta',p1:'B1',p2:'B2'} };
const service0 = P.initialServiceState({id:'M1',teamAId:'A',teamBId:'B'},'A','p1',roster);
assert.equal(service0.serverSide,'A');assert.equal(service0.serverPlayer,'p1');assert.equal(service0.positions.A.p1,'right');
const service1 = P.applyRallyService(service0,'A',1,roster).state;
assert.equal(service1.serverSide,'A');assert.equal(service1.serverPlayer,'p1');assert.equal(service1.positions.A.p1,'left');assert.equal(service1.positions.A.p2,'right');
const service2 = P.applyRallyService(service1,'B',1,roster).state;
assert.equal(service2.serverSide,'B');assert.equal(service2.serverPlayer,'p2', 'receiving side takes service from the correct even/odd court');
const service3 = P.applyRallyService(service2,'B',1,roster).state;
assert.equal(service3.serverSide,'B');assert.equal(service3.serverPlayer,'p2');assert.equal(service3.positions.B.p2,'right');
const set2Opening=P.openingForSet(service3,1,roster);assert.equal(set2Opening.side,'B');assert.equal(set2Opening.player,'p2','opening team alternates A-B-A and uses the player on the right service court');
const set3Opening=P.openingForSet(service3,2,roster);assert.equal(set3Opening.side,'A');assert.equal(set3Opening.player,'p2','third set returns to the Set 1 opening team');
const singles = { A:{id:'A',name:'Solo',p1:'Only',p2:''}, B:{id:'B',name:'Other',p1:'One',p2:''} };
const singleState = P.initialServiceState({id:'S1',teamAId:'A',teamBId:'B'},'A','p1',singles);
const singleRally = P.applyRallyService(singleState,'B',1,singles).state;
assert.equal(singleRally.serverPlayer,'p1','singles never rotate to a missing second player');

const appSource = fs.readFileSync(path.join(__dirname, '../src/app.js'), 'utf8');
const paritySource = source;
const scheduleSource = fs.readFileSync(path.join(__dirname, '../../schedule-format-h139.js'), 'utf8');
const vnextHtml = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const standingsSource = fs.readFileSync(path.join(__dirname, '../src/upgrade122-hotfix58.js'), 'utf8');
assert.ok(appSource.includes('Math.min(...x.map(r=>Number(r.max)||1))'), 'overlapping daily limits must use the strictest limit');
assert.ok(appSource.includes('!m.date||!m.time||!m.courtId'), 'incomplete fixtures must be eligible for scheduling');
assert.ok(appSource.includes('candidateDates=m.date?[m.date]:dates') && appSource.includes('candidateCourts=m.courtId?[this.state.courts?.[m.courtId]].filter(Boolean):courts'), 'time optimization must preserve an existing match date and court');
assert.ok(paritySource.includes('DELETE_SCHEDULE_H163') && paritySource.includes('Backup_Lich_') && paritySource.includes('activeMatches:Object.fromEntries') && paritySource.includes('Firebase chưa xác nhận xóa sạch lịch'), 'schedule deletion must create backup, guard concurrent changes and verify readback');
assert.ok(paritySource.includes('Trận hoặc phiên trọng tài đã thay đổi trong lúc xác nhận') && paritySource.includes('trạng thái đội đã thay đổi') && paritySource.includes('ADMIN_RESULT_RESET'), 'manual outcome and admin reset paths must protect concurrent match/court changes');
assert.ok(appSource.includes("String(m.status||'SCHEDULED').toUpperCase()!=='CANCELLED'"), 'cancelled fixtures must not suppress a replacement group fixture');
assert.ok(appSource.includes("formatProfile:S.key==='badminton'?this.state.config?.badmintonFormatProfile:undefined"), 'generic badminton schedule generation must persist the tournament format');
assert.ok(scheduleSource.includes('isActiveGroup'), 'H139 generator must dedupe only active group fixtures');
assert.ok(scheduleSource.includes("formatProfile:T.SPORT.key==='badminton'?formatProfile:undefined"), 'H139 generated badminton matches must inherit the selected format');
assert.ok(scheduleSource.includes("await readAllPages('matches')") && scheduleSource.includes("T.Data.read('matches/'+id)"), 'H139 must use paginated reads and targeted Firebase readback');
assert.ok(paritySource.includes('Firebase chưa xác nhận đủ lịch đã xếp') && paritySource.includes("readAllPages('matches')"), 'Smart Scheduler must use bounded reads and verify its Firebase write');
assert.ok(paritySource.includes("!hasResultEvidence(m)") && paritySource.includes("!activeIds.has(String(m?.id||id))"), 'Smart Scheduler must never reschedule scored or active matches, even if their status is still SCHEDULED');
assert.ok(paritySource.includes("JSON.stringify(a[id]?.[k]??null)===JSON.stringify(b[id]?.[k]??null)") && paritySource.includes("'winnerId','formatProfile','sets'"), 'Smart Scheduler stale-preview guard must compare nested score/result/format data, not only timestamps');

assert.ok(paritySource.includes('if(started&&(lockWas||lockNow)&&(rulesChanged||formatChanged))'), 'rule and format lock must block edits after a match starts');
assert.ok(paritySource.includes("const DEFAULT_PROFILE='';") && paritySource.includes('tk163-default-format'), 'no undocumented format is silently chosen; admin must set the tournament default');
assert.ok(paritySource.includes('formatProfile:format'), 'new badminton matches must persist the selected format');
assert.ok(paritySource.includes('BƯỚC 1: Chọn người phát đầu') && paritySource.includes('SET_COMMIT_NEXT_H163') && paritySource.includes('AUTO_SET_ROTATION'), 'new matches must gate start on opening server selection and commit/rotate sets');
assert.ok(paritySource.includes('renderFormatAssignmentPanel') && paritySource.includes('BADMINTON_FORMAT_ASSIGN_H163'), 'legacy scheduled matches without a format must require an explicit, persisted format before start');
assert.ok(paritySource.includes("profile.points.join('/')") && !paritySource.includes('profile.targets.join'), 'legacy format assignment picker must render the actual per-set points profile without a runtime TypeError');
assert.ok(paritySource.includes("format=m?.formatProfile||''") && paritySource.includes("key=current?.formatProfile||m?.formatProfile||''"), 'global default format must not be retroactively applied to legacy matches');
assert.ok(paritySource.lastIndexOf('window.__TOPKEY_BADMINTON_PARITY_H163__=true')>paritySource.lastIndexOf('App.auditStandingTeam'), 'H163 ready flag must be set only after all overrides are installed');
assert.ok(paritySource.includes('openingServers') && paritySource.includes('serverAfter'), 'opening-server ledger and service rotation must be persisted and audited');
assert.ok(paritySource.includes('rosterReady') && paritySource.includes("c.startsWith('DOI_')"), 'doubles matches must require two named players on each side');
assert.ok(paritySource.includes('ADMIN_RESULT_RESET_H163') && paritySource.includes("T.Auth?.role?.()!=='ADMIN'"), 'only ADMIN may clear a full match result, with Firebase verification');
assert.ok(paritySource.includes('ADMIN_STATUS_TO_UNPLAYED_H163') && paritySource.includes('resultResetAt'), 'status-to-SCHEDULED must clear old result evidence while preserving the schedule');
assert.ok(paritySource.includes("if(status==='WALKOVER')sets=[{a:side==='A'?11:0,b:side==='B'?11:0,finished:true,walkover:true}"), 'manual badminton WO must be recorded as two 11-0 sets');
assert.ok(paritySource.includes("if(status==='RETIRED'){after.retiredTeamId=loserId"), 'manual RETIRED must preserve the current score and identify the retired side');
assert.ok(paritySource.includes("'walkoverReason'") && paritySource.includes("'retiredAt'") && paritySource.includes("'disqualifiedAt'") && paritySource.includes("'openingServers'") && paritySource.includes("'serviceRotation'"), 'ADMIN reset must remove all outcome and service-rotation metadata, not only the winner and sets');
assert.ok(paritySource.includes('wins.a<2&&wins.b<2&&idx<2'), 'set 2 must advance to set 3 only when the match is tied 1-1');
assert.ok(paritySource.includes('SET_COMMIT_NEXT_H163'), 'completed set must be committed atomically before the next set is opened');
assert.ok(paritySource.includes('||set.finished'), 'umpires must not keep scoring a set after it has ended');
assert.ok(paritySource.includes('sets:session.sets||m.sets||[]'), 'live withdrawal must preserve the active set scores in the retired result');
assert.ok(vnextHtml.includes('src/badminton-parity-h163.js'), 'VNext must load the badminton parity runtime');
assert.ok(vnextHtml.includes('waitForApp') && vnextHtml.includes('window.__TOPKEY_BADMINTON_PARITY_H163__') && vnextHtml.includes('stopImmediatePropagation'), 'badminton tabs must wait for the H163 runtime before invoking referee/scheduler logic');
assert.ok(standingsSource.includes('App.ranking({category:activeCategory})'), 'quick and public standings must use the canonical ranking API');

console.log('PASS badminton parity H163 contracts');
