'use strict';
const { initializeApp, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { projectEvent } = require('./read-projection.cjs');
const { applyAllRegistrationSecretMigrations } = require('./registration-secret-policy.cjs');
if (!getApps().length) initializeApp();
const allowed=new Set(['admin','organizer','umpire','team_manager','viewer']);
const validScope=scope=>typeof scope==='string'&&/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(scope);
const activeMember=member=>Boolean(member&&member.active===true&&allowed.has(member.role));
exports.readTenantEvents=onCall({enforceAppCheck:true,timeoutSeconds:20,memory:'256MiB'},async request=>{
 if(!request.auth)throw new HttpsError('unauthenticated','Authentication required');
 const scope=request.data?.scope;
 if(!validScope(scope))throw new HttpsError('invalid-argument','Invalid tenant scope');
 const db=getDatabase(),uid=request.auth.uid;
 const memberRef=db.ref('activity_hub_staging/'+scope+'/members/'+uid);
 const memberSnap=await memberRef.get();
 const member=memberSnap.val();
 if(!activeMember(member))throw new HttpsError('permission-denied','Active tenant membership required');
 const eventsRef=db.ref('activity_hub_staging/'+scope+'/events');
 let eventsSnap=await eventsRef.get();
 if((member.role==='admin'||member.role==='organizer')&&eventsSnap.exists()){
  const legacyTokens=Object.values(eventsSnap.val()||{}).some(event=>typeof event?.competitionOps?.registrationToken==='string');
  if(legacyTokens){
   const tenantRef=db.ref('activity_hub_staging/'+scope);
   const migration=await tenantRef.transaction(current=>{
    try{return applyAllRegistrationSecretMigrations(current,uid);}catch{return;}
   },undefined,false);
   if(!migration.committed)throw new HttpsError('aborted','Không thể hoàn tất chuyển mã đăng ký sang vùng bảo mật; vui lòng tải lại.');
   eventsSnap=await eventsRef.get();
  }
 }
 const events=eventsSnap.val();
 // Re-check membership after the event read so a concurrent revocation
 // cannot knowingly authorize a response using a stale membership snapshot.
 const latestMember=(await memberRef.get()).val();
 if(!activeMember(latestMember)||latestMember.role!==member.role)
  throw new HttpsError('permission-denied','Tenant membership changed; reload required');
 return events&&typeof events==='object'?Object.entries(events).flatMap(([id,event])=>{
  if(!event||event.id!==id)return [];
  const owned=latestMember.role==='team_manager'&&latestMember.registrationIdsByEvent&&Array.isArray(latestMember.registrationIdsByEvent[id])?latestMember.registrationIdsByEvent[id]:[];
  try{return [projectEvent(event,latestMember.role,owned)];}catch{return [];}
 }):[];
});
