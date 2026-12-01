'use strict';

const roles = new Set(['admin','organizer','umpire','team_manager','viewer']);
function projectEvent(event, role, ownedRegistrationIds = []) {
  if (!event || typeof event !== 'object' || !roles.has(role)) throw new Error('INVALID_PROJECTION');
  const base = { id:event.id,title:event.title,module:event.module,startDate:event.startDate,endDate:event.endDate,status:event.status,participants:event.participants||[],matches:event.matches||[] };
  const ops=event.competitionOps;
  if (!ops) return base;
  const fixtures=(ops.fixtures||[]).map(f=>({...f,refereeIds:role==='umpire'?f.refereeIds||[]:undefined}));
  if(role==='admin'||role==='organizer'){
    const safeOps={...ops,registrationToken:undefined,ledger:role==='admin'?ops.ledger||[]:undefined};
    return {...base,competitionOps:safeOps};
  }
  if(role==='umpire'){
    return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},fixtures,referees:(ops.referees||[]).map(r=>({id:r.id,name:r.name,sports:r.sports,active:r.active,availableFrom:r.availableFrom,availableTo:r.availableTo})),registrations:(ops.registrations||[]).map(r=>({id:r.id,name:r.name,kind:r.kind,status:r.status,members:r.members||[]}))}};
  }
  if(role==='team_manager'){
    const owned=new Set(ownedRegistrationIds);
    return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},registrations:(ops.registrations||[]).filter(r=>owned.has(r.id)).map(r=>({...r})),fixtures:fixtures.filter(f=>owned.has(f.home)||owned.has(f.away)),referees:[]}};
  }
  return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},fixtures:fixtures.filter(f=>f.status==='completed').map(f=>({id:f.id,round:f.round,stage:f.stage,group:f.group,home:f.home,away:f.away,status:f.status,scoreHome:f.scoreHome,scoreAway:f.scoreAway,winnerId:f.winnerId})),registrations:(ops.registrations||[]).filter(r=>r.status==='approved').map(r=>({id:r.id,name:r.name,kind:r.kind,status:r.status,members:r.members||[]}))}};
}
module.exports={projectEvent};
