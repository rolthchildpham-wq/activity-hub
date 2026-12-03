'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {applyTenantEventMutation}=require('./tenant-event-transaction.cjs');

test('checks live membership in the same tenant snapshot as the event mutation',()=>{
 const tenant={members:{admin:{role:'admin',active:true},organizer:{role:'organizer',active:true},revoked:{role:'organizer',active:false}},events:{e1:{id:'e1',value:1},e2:{id:'e2'}}};
 const next=applyTenantEventMutation(tenant,'organizer','e1',m=>m?.active===true&&['admin','organizer'].includes(m.role),event=>({...event,value:2}));
 assert.equal(next.events.e1.value,2);
 assert.equal(next.events.e2.id,'e2');
 assert.equal(tenant.events.e1.value,1);
 assert.throws(()=>applyTenantEventMutation(tenant,'revoked','e1',m=>m?.active===true&&['admin','organizer'].includes(m.role),event=>({...event,value:3})),/TENANT_PERMISSION_REVOKED/);
});

test('does not mutate or create an event when authorization fails',()=>{
 const tenant={members:{viewer:{role:'viewer',active:true}},events:{e1:{id:'e1'}}};
 assert.throws(()=>applyTenantEventMutation(tenant,'viewer','e1',m=>m?.active===true&&m.role==='admin',event=>({...event,secret:true})),/TENANT_PERMISSION_REVOKED/);
 assert.equal(tenant.events.e1.secret,undefined);
});
