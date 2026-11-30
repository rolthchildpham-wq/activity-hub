'use strict';
const SCOPE_PATTERN=/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const EVENT_PATTERN=/^[A-Za-z0-9_-]{1,128}$/;
const ID_PATTERN=/^[A-Za-z0-9_-]{1,128}$/;
const REVIEW_STATUSES=new Set(['approved','rejected','needs_info']);
function normalizeReviewRequest(data){
 if(!data||typeof data!=='object'||Array.isArray(data))throw new Error('INVALID_ARGUMENT');
 const scope=typeof data.scope==='string'?data.scope.trim():'';
 const eventId=typeof data.eventId==='string'?data.eventId.trim():'';
 const registrationId=typeof data.registrationId==='string'?data.registrationId.trim():'';
 const status=typeof data.status==='string'?data.status.trim():'';
 const note=typeof data.note==='string'?data.note.trim().replace(/\s+/g,' '):'';
 if(!SCOPE_PATTERN.test(scope))throw new Error('INVALID_SCOPE');
 if(!EVENT_PATTERN.test(eventId))throw new Error('INVALID_EVENT');
 if(!ID_PATTERN.test(registrationId))throw new Error('INVALID_REGISTRATION');
 if(!REVIEW_STATUSES.has(status))throw new Error('INVALID_STATUS');
 if(note.length>500)throw new Error('NOTE_TOO_LONG');
 if(status==='needs_info'&&note.length<3)throw new Error('NOTE_REQUIRED');
 return {scope,eventId,registrationId,status,note};
}
function canReviewRegistration(member){return member?.active===true&&['admin','organizer'].includes(member.role);}
function applyRegistrationReview(event,request,metadata){
 if(!event||typeof event!=='object')throw new Error('EVENT_NOT_FOUND');
 const ops=event.competitionOps;
 if(!ops||ops.version!==1||!Array.isArray(ops.registrations))throw new Error('OPERATIONS_NOT_CONFIGURED');
 const current=ops.registrations.find(row=>row&&row.id===request.registrationId);
 if(!current)throw new Error('REGISTRATION_NOT_FOUND');
 if(!['pending','needs_info'].includes(current.status))throw new Error('REGISTRATION_ALREADY_FINAL');
 if(request.status==='needs_info'&&request.note.length<3)throw new Error('NOTE_REQUIRED');
 const reviewed={...current,status:request.status,reviewNote:request.note||'',reviewedAt:metadata.at,reviewedBy:metadata.actorUid};
 return {...event,competitionOps:{...ops,registrations:ops.registrations.map(row=>row?.id===request.registrationId?reviewed:row),audit:[{id:metadata.id,at:metadata.at,actor:metadata.actorUid,action:'registration:'+request.status,target:current.code||current.id,note:request.note||''},...(Array.isArray(ops.audit)?ops.audit:[])].slice(0,500)}};
}
module.exports={normalizeReviewRequest,canReviewRegistration,applyRegistrationReview};
