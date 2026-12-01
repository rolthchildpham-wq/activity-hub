'use strict';
const { initializeApp, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { projectEvent } = require('./read-projection.cjs');
if (!getApps().length) initializeApp();
const allowed=new Set(['admin','organizer','umpire','team_manager','viewer']);
exports.readTenantEvents=onCall({enforceAppCheck:true,timeoutSeconds:20,memory:'256MiB'},async request=>{
 if(!request.auth)throw new HttpsError('unauthenticated','Authentication required');
 const scope=String(request.data?.scope||'');
 if(!scope||scope.includes('/')||scope.startsWith('.')||/[.#$\[\]]/.test(scope))throw new HttpsError('invalid-argument','Invalid tenant scope');
 const db=getDatabase(), uid=request.auth.uid;
 const snap=await db.ref('activity_hub_staging/'+scope).get();
 if(!snap.exists())throw new HttpsError('not-found','Tenant not found');
 const tenant=snap.val(), member=tenant?.members?.[uid];
 if(!member||member.active!==true||!allowed.has(member.role))throw new HttpsError('permission-denied','Active tenant membership required');
 const owned=Array.isArray(member.registrationIds)?member.registrationIds:[];
 const events=tenant.events&&typeof tenant.events==='object'?tenant.events:{};
 return Object.entries(events).flatMap(([id,event])=>{
  if(!event||event.id!==id)return [];
  try{return [projectEvent(event,member.role,owned)];}catch{return [];}
 });
});
