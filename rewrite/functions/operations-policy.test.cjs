'use strict';
const test=require('node:test'),assert=require('node:assert/strict');const{normalizeOperationsCommand,canOperate,applyOperationsCommand}=require('./operations-policy.cjs');
const event={competitionOps:{version:1,sport:'football',rules:{format:'round_robin',pointsWin:3,pointsDraw:1,pointsLoss:0,maxMatchesPerDay:2,minRestMinutes:60,registrationFee:0,publicRegistration:false},registrations:[{id:'a',status:'approved'},{id:'b',status:'approved'},{id:'c',status:'approved'}],fixtures:[],referees:[],ledger:[],audit:[]}},scheduleEvent={competitionOps:{...event.competitionOps,rosterFrozenAt:'2026-11-29T00:00:00Z'}},meta={id:'a1',at:'2026-11-30T00:00:00Z',actorUid:'u1'};
test('validates scope, event and actions',()=>{assert.equal(normalizeOperationsCommand({scope:'club-1',eventId:'event-1',action:'schedule'}).action,'schedule');for(const x of [{scope:'../prod',eventId:'e',action:'score'},{scope:'club',eventId:'e',action:'delete'}])assert.throws(()=>normalizeOperationsCommand(x));});
test('enforces active role by operation',()=>{assert.equal(canOperate({active:true,role:'admin'},'ledger_entry'),true);assert.equal(canOperate({active:true,role:'organizer'},'schedule'),true);assert.equal(canOperate({active:true,role:'umpire'},'score'),true);assert.equal(canOperate({active:true,role:'organizer'},'ledger_entry'),false);assert.equal(canOperate({active:false,role:'admin'},'score'),false);});
test('creates schedule only for approved entrants and checks duplicate slots',()=>{const slots=[8,10,12].map(h=>({startsAt:'2026-12-01T'+String(h).padStart(2,'0')+':00:00Z',court:'A'}));const n=applyOperationsCommand(scheduleEvent,{action:'schedule',payload:{slots}},meta);assert.equal(n.competitionOps.fixtures.length,3);assert.equal(n.competitionOps.audit[0].action,'operations:schedule');assert.throws(()=>applyOperationsCommand(scheduleEvent,{action:'schedule',payload:{slots:[slots[0],slots[0],slots[2]]}},meta),/COURT_TIME_CONFLICT/);});
test('live score transitions scheduled to live to completed',()=>{const e={competitionOps:{...event.competitionOps,fixtures:[{id:'f1',status:'scheduled',scoreHome:0,scoreAway:0}]}};const live=applyOperationsCommand(e,{action:'score',payload:{fixtureId:'f1',scoreHome:2,scoreAway:1}},meta);assert.equal(live.competitionOps.fixtures[0].status,'live');const done=applyOperationsCommand(live,{action:'close_fixture',payload:{fixtureId:'f1'}},meta);assert.equal(done.competitionOps.fixtures[0].status,'completed');assert.throws(()=>applyOperationsCommand(done,{action:'score',payload:{fixtureId:'f1',scoreHome:3,scoreAway:1}},meta));});
test('prevents referee double booking and validates ledger',()=>{const e={competitionOps:{...event.competitionOps,referees:[{id:'r1',active:true,sports:['football']}],fixtures:[{id:'f1',startsAt:'2026-12-01T08:00:00Z',endsAt:'2026-12-01T09:00:00Z',refereeIds:[]},{id:'f2',startsAt:'2026-12-01T08:30:00Z',endsAt:'2026-12-01T09:30:00Z',refereeIds:['r1']}]}};assert.throws(()=>applyOperationsCommand(e,{action:'assign_referees',payload:{fixtureId:'f1',refereeIds:['r1']}},meta),/REFEREE_TIME_CONFLICT/);const n=applyOperationsCommand(event,{action:'ledger_entry',payload:{type:'income',category:'fee',description:'team fee',amount:1000}},meta);assert.equal(n.competitionOps.ledger[0].amount,1000);assert.throws(()=>applyOperationsCommand(event,{action:'ledger_entry',payload:{type:'income',category:'fee',description:'bad',amount:-1}},meta));});
test('supports refunds, adjustments and ledger reconciliation with finance-only access',()=>{
 assert.equal(canOperate({active:true,role:'admin'},'reconcile_ledger'),true);
 assert.equal(canOperate({active:true,role:'organizer'},'reconcile_ledger'),false);
 let e=applyOperationsCommand(event,{action:'ledger_entry',payload:{type:'refund',category:'registration',description:'Refund team fee',amount:2500,reference:'RF-1'}},meta);
 e=applyOperationsCommand(e,{action:'ledger_entry',payload:{type:'adjustment',category:'correction',description:'Balance correction',amount:500}},meta);
 const ids=e.competitionOps.ledger.map(x=>x.id);
 const reconciled=applyOperationsCommand(e,{action:'reconcile_ledger',payload:{entryIds:ids}},meta);
 assert.equal(reconciled.competitionOps.ledger.every(x=>x.reconciled===true),true);
 assert.throws(()=>applyOperationsCommand(e,{action:'reconcile_ledger',payload:{entryIds:['missing']}},meta),/INVALID_RECONCILIATION/);
});
test('validates competition rules',()=>{assert.equal(applyOperationsCommand(event,{action:'update_rules',payload:{pointsWin:5}},meta).competitionOps.rules.pointsWin,5);assert.throws(()=>applyOperationsCommand(event,{action:'update_rules',payload:{pointsWin:999}},meta));});
test('freezes roster only after every registration is resolved',()=>{const open={competitionOps:{...event.competitionOps,registrations:[...event.competitionOps.registrations,{id:'pending',status:'pending'}]}};assert.throws(()=>applyOperationsCommand(open,{action:'freeze_roster',payload:{}},meta),/ROSTER_HAS_UNRESOLVED_REGISTRATIONS/);const frozen=applyOperationsCommand(event,{action:'freeze_roster',payload:{}},meta);assert.equal(frozen.competitionOps.rosterFrozenAt,meta.at);assert.throws(()=>applyOperationsCommand(frozen,{action:'freeze_roster',payload:{}},meta),/ROSTER_ALREADY_FROZEN/);});

test('rejects invalid and duplicate court slots before creating fixtures',()=>{
 const base='2026-12-01T08:00:00Z';
 assert.throws(()=>applyOperationsCommand(scheduleEvent,{action:'schedule',payload:{slots:[{startsAt:'not-a-date',court:'A'},{startsAt:'2026-12-01T08:30:00Z',court:'B'},{startsAt:'2026-12-01T10:00:00Z',court:'C'}]}},meta),/INVALID_SLOT/);
 assert.throws(()=>applyOperationsCommand(scheduleEvent,{action:'schedule',payload:{slots:[{startsAt:base,court:'A'},{startsAt:'2026-12-01T08:59:00Z',court:'B'},{startsAt:'2026-12-01T10:00:00Z',court:'C'}]}},meta),/TEAM_REST_CONFLICT/);
});
test('rejects overlapping court intervals and referee availability conflicts',()=>{
 const slots=[{startsAt:'2026-12-03T08:00:00Z',endsAt:'2026-12-03T10:00:00Z',court:'A'},{startsAt:'2026-12-03T09:00:00Z',endsAt:'2026-12-03T10:00:00Z',court:'A'},{startsAt:'2026-12-03T11:00:00Z',endsAt:'2026-12-03T12:00:00Z',court:'B'}];
 assert.throws(()=>applyOperationsCommand(scheduleEvent,{action:'schedule',payload:{slots}},meta),/COURT_TIME_CONFLICT/);
 const e={competitionOps:{...event.competitionOps,referees:[{id:'r1',active:true,sports:['football'],availableFrom:'2026-12-03T09:00:00Z',availableTo:'2026-12-03T11:00:00Z'}],fixtures:[{id:'f1',startsAt:'2026-12-03T08:00:00Z',endsAt:'2026-12-03T10:00:00Z',refereeIds:[]}]}};
 assert.throws(()=>applyOperationsCommand(e,{action:'assign_referees',payload:{fixtureId:'f1',refereeIds:['r1']}},meta),/REFEREE_UNAVAILABLE/);
});
test('enforces daily match cap and refuses an undersized slot list',()=>{
 const e={competitionOps:{...scheduleEvent.competitionOps,registrations:[{id:'a',status:'approved'},{id:'b',status:'approved'},{id:'c',status:'approved'},{id:'d',status:'approved'}],rules:{...event.competitionOps.rules,maxMatchesPerDay:1,minRestMinutes:0}}};
 const slots=[8,9,10,11,12,13].map(h=>({startsAt:'2026-12-02T'+String(h).padStart(2,'0')+':00:00Z',court:'Court '+h}));
 assert.throws(()=>applyOperationsCommand(e,{action:'schedule',payload:{slots}},meta),/TEAM_DAILY_LIMIT/);
 assert.throws(()=>applyOperationsCommand(scheduleEvent,{action:'schedule',payload:{slots:slots.slice(0,2)}},meta),/INSUFFICIENT_SLOTS/);
});
test('rejects inactive, wrong-sport and overbooked referees',()=>{
 const e={competitionOps:{...event.competitionOps,referees:[{id:'inactive',active:false,sports:['football']},{id:'wrong',active:true,sports:['badminton']},{id:'ok',active:true,sports:['football']}],fixtures:[{id:'busy',startsAt:'2026-12-01T08:00:00Z',refereeIds:['ok']},{id:'target',startsAt:'2026-12-01T08:00:00Z',refereeIds:[]}]}};
 for(const id of ['inactive','wrong','ok']) assert.throws(()=>applyOperationsCommand(e,{action:'assign_referees',payload:{fixtureId:'target',refereeIds:[id]}},meta));
});
test('rejects malformed ledger amounts and invalid rule ranges',()=>{
 for(const amount of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1]) assert.throws(()=>applyOperationsCommand(event,{action:'ledger_entry',payload:{type:'expense',category:'ops',description:'cost',amount}},meta));
 assert.throws(()=>applyOperationsCommand(event,{action:'update_rules',payload:{minRestMinutes:1441}},meta));
 assert.throws(()=>applyOperationsCommand(event,{action:'update_rules',payload:{format:'unknown'}},meta));
});

test('rejects unsupported sport formats instead of silently scheduling as round robin',()=>{for(const sport of ['running','cooking','handmade']){const e={competitionOps:{...scheduleEvent.competitionOps,sport,rules:{...event.competitionOps.rules,format:sport==='running'?'time_trial':'judged'}}};assert.throws(()=>applyOperationsCommand(e,{action:'schedule',payload:{slots:[{startsAt:'2026-12-01T08:00:00Z',court:'A'},{startsAt:'2026-12-01T10:00:00Z',court:'B'}]}},meta),/FORMAT_NOT_IMPLEMENTED/);}const e={competitionOps:{...scheduleEvent.competitionOps,rules:{...scheduleEvent.competitionOps.rules,format:'groups_playoff'}}};assert.throws(()=>applyOperationsCommand(e,{action:'schedule',payload:{slots:[{startsAt:'2026-12-01T08:00:00Z',court:'A'},{startsAt:'2026-12-01T10:00:00Z',court:'B'},{startsAt:'2026-12-01T12:00:00Z',court:'C'}]}},meta),/GROUPS_PLAYOFF_REQUIRES_GROUP_CONFIGURATION/);});

test('requires a frozen roster before server-side schedule generation',()=>{const open={competitionOps:{...event.competitionOps,rosterFrozenAt:undefined}};assert.throws(()=>applyOperationsCommand(open,{action:'schedule',payload:{slots:[{startsAt:'2026-12-01T08:00:00Z',court:'A'},{startsAt:'2026-12-01T10:00:00Z',court:'B'},{startsAt:'2026-12-01T12:00:00Z',court:'C'}]}},meta),/ROSTER_NOT_FROZEN/);});
