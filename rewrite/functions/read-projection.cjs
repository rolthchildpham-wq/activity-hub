'use strict';
const roles=new Set(['admin','organizer','umpire','team_manager','viewer']);
const participant=p=>({id:p.id,name:p.name,seed:p.seed});
const fixture=f=>({id:f.id,round:f.round,stage:f.stage,group:f.group,home:f.home,away:f.away,date:f.date,time:f.time,court:f.court,status:f.status,scoreHome:f.scoreHome,scoreAway:f.scoreAway,winnerId:f.winnerId,refereeIds:f.refereeIds||[]});
const registration=(r,contact=false)=>({id:r.id,name:r.name,kind:r.kind,status:r.status,members:r.members||[],...(contact?{contact:r.contact,notes:r.notes}:{})});
function projectEvent(event,role,ownedRegistrationIds=[]){
 if(!event||typeof event!=='object'||!roles.has(role))throw new Error('INVALID_PROJECTION');
 const base={id:event.id,title:event.title,module:event.module,startDate:event.startDate,endDate:event.endDate,status:event.status,participants:(event.participants||[]).map(participant),matches:event.matches||[]};
 const ops=event.competitionOps;if(!ops)return base;
 if(role==='admin'||role==='organizer'){
  const x={version:ops.version,sport:ops.sport,rules:ops.rules,fixtures:(ops.fixtures||[]).map(fixture),referees:(ops.referees||[]).map(r=>({id:r.id,name:r.name,sports:r.sports,active:r.active,availableFrom:r.availableFrom,availableTo:r.availableTo})),registrations:(ops.registrations||[]).map(r=>registration(r,true))};
  if(role==='admin')x.ledger=ops.ledger||[];
  return {...base,competitionOps:x};
 }
 if(role==='umpire')return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},fixtures:(ops.fixtures||[]).map(fixture),referees:(ops.referees||[]).map(r=>({id:r.id,name:r.name,sports:r.sports,active:r.active,availableFrom:r.availableFrom,availableTo:r.availableTo})),registrations:(ops.registrations||[]).map(r=>registration(r))}};
 if(role==='team_manager'){const owned=new Set(ownedRegistrationIds);return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},registrations:(ops.registrations||[]).filter(r=>owned.has(r.id)).map(r=>registration(r,true)),fixtures:(ops.fixtures||[]).filter(f=>owned.has(f.home)||owned.has(f.away)).map(fixture),referees:[]}};}
 return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},fixtures:(ops.fixtures||[]).filter(f=>f.status==='completed').map(fixture),registrations:(ops.registrations||[]).filter(r=>r.status==='approved').map(r=>registration(r)),referees:[]}};
}
module.exports={projectEvent};
