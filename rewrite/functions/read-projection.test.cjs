'use strict';
const test=require('node:test'); const assert=require('node:assert/strict');
const {projectEvent}=require('./read-projection.cjs');
const event={id:'e',title:'T',module:'football',startDate:'2026-01-01',endDate:'2026-01-02',status:'active',participants:[{id:'p',name:'Player',phone:'private'}],matches:[{id:'m1',status:'completed'},{id:'m2',status:'scheduled'}],teamCompetition:{id:'tc',teams:[{id:'a',name:'A'}],matches:[{id:'tm',status:'completed'},{id:'tn',status:'scheduled'}]},competitionOps:{version:1,sport:'football',registrationToken:'SECRET',rules:{format:'round_robin'},registrations:[{id:'a',name:'A',contact:'phoneA',members:['x'],status:'approved'},{id:'b',name:'B',contact:'phoneB',members:['y'],status:'pending'}],referees:[{id:'r',name:'Ref',phone:'secretphone',sports:['football'],active:true}],fixtures:[{id:'f',home:'a',away:'b',status:'completed',startsAt:'2026-01-01T10:00:00Z',endsAt:'2026-01-01T11:00:00Z',scoreHome:2,scoreAway:1,refereeIds:['r']}],ledger:[{amount:99,description:'secret'}],audit:[{action:'secret'}]}};
test('admin keeps operational data but excludes token and audit',()=>{const x=projectEvent(event,'admin');assert.equal(x.competitionOps.registrationToken,undefined);assert.equal(x.competitionOps.audit,undefined);assert.equal(x.competitionOps.ledger.length,1);assert.equal(x.teamCompetition.matches.length,2);assert.equal(x.competitionOps.fixtures[0].startsAt,'2026-01-01T10:00:00Z');assert.equal(x.competitionOps.referees[0].phone,'secretphone');});
test('organizer has module data but no token, ledger or audit',()=>{const x=projectEvent(event,'organizer');assert.equal(x.competitionOps.registrationToken,undefined);assert.equal(x.competitionOps.ledger,undefined);assert.equal(x.competitionOps.registrations[0].contact,'phoneA');assert.equal(x.competitionOps.audit,undefined);assert.ok(x.teamCompetition);});
test('umpire has no registration contacts, ledger, token or referee phone',()=>{const x=projectEvent(event,'umpire');assert.equal(x.competitionOps.registrationToken,undefined);assert.equal(x.competitionOps.ledger,undefined);assert.equal(x.competitionOps.registrations[0].contact,undefined);assert.equal(x.competitionOps.referees[0].phone,undefined);assert.ok(x.teamCompetition);});
test('team manager is limited to owned registrations and associated fixtures',()=>{const x=projectEvent(event,'team_manager',['a']);assert.deepEqual(x.competitionOps.registrations.map(r=>r.id),['a']);assert.equal(x.competitionOps.fixtures.length,1);assert.equal(x.competitionOps.registrations[0].contact,'phoneA');assert.equal(x.teamCompetition,undefined);});
test('viewer gets completed fixtures and approved registrations only',()=>{const x=projectEvent(event,'viewer');assert.equal(x.competitionOps.fixtures.length,1);assert.deepEqual(x.competitionOps.registrations.map(r=>r.id),['a']);assert.equal(x.competitionOps.ledger,undefined);assert.deepEqual(x.matches.map(m=>m.id),['m1']);assert.deepEqual(x.teamCompetition.matches.map(m=>m.id),['tm']);});

test('team manager ownership is isolated to the event being projected',()=>{
 const otherEvent={...event,id:'other',competitionOps:{...event.competitionOps,registrations:[{id:'a',name:'Different event record',contact:'other-phone',status:'approved'}],fixtures:[]}};
 const currentOwned=['a'];
 const current=projectEvent(event,'team_manager',currentOwned);
 const other=projectEvent(otherEvent,'team_manager',[]);
 assert.equal(current.competitionOps.registrations[0].contact,'phoneA');
 assert.deepEqual(other.competitionOps.registrations,[]);
});
