'use strict';
const roles=new Set(['admin','organizer','umpire','team_manager','viewer']);
const participant=p=>({id:p.id,name:p.name,seed:p.seed});
const fixture=f=>({id:f.id,round:f.round,stage:f.stage,group:f.group,home:f.home,away:f.away,date:f.date,time:f.time,court:f.court,startsAt:f.startsAt,endsAt:f.endsAt,status:f.status,scoreHome:f.scoreHome,scoreAway:f.scoreAway,winnerId:f.winnerId,refereeIds:f.refereeIds||[]});
const registration=(r,contact=false)=>({id:r.id,code:r.code,name:r.name,kind:r.kind,status:r.status,members:r.members||[],createdAt:r.createdAt,...(contact?{contact:r.contact,notes:r.notes}:{})});
const moduleData=(event,role)=>{
 const full=role==='admin'||role==='organizer';
 const umpire=role==='umpire';
 const result={};
 if(full){
  for(const key of ['badmintonTournament','teamCompetition','activityProgram'])if(event[key]&&typeof event[key]==='object')result[key]=event[key];
 }else if(umpire){
  if(event.badmintonTournament)result.badmintonTournament={...event.badmintonTournament,entrants:(event.badmintonTournament.entrants||[]).map(participant),matches:event.badmintonTournament.matches||[]};
  if(event.teamCompetition)result.teamCompetition={...event.teamCompetition,teams:event.teamCompetition.teams||[],matches:event.teamCompetition.matches||[]};
  if(event.activityProgram)result.activityProgram={...event.activityProgram,participants:(event.activityProgram.participants||[]).map(p=>({id:p.id,name:p.name,bib:p.bib})),criteria:event.activityProgram.criteria||[],runnerResults:event.activityProgram.runnerResults||[],attempts:event.activityProgram.attempts||[],judgedResults:event.activityProgram.judgedResults||[]};
 }else if(role==='viewer'){
  if(event.badmintonTournament)result.badmintonTournament={...event.badmintonTournament,entrants:(event.badmintonTournament.entrants||[]).map(participant),matches:(event.badmintonTournament.matches||[]).filter(m=>m.status==='completed')};
  if(event.teamCompetition)result.teamCompetition={...event.teamCompetition,teams:event.teamCompetition.teams||[],matches:(event.teamCompetition.matches||[]).filter(m=>m.status==='completed')};
  if(event.activityProgram)result.activityProgram={...event.activityProgram,participants:(event.activityProgram.participants||[]).map(p=>({id:p.id,name:p.name,bib:p.bib})),runnerResults:event.activityProgram.runnerResults||[],attempts:event.activityProgram.attempts||[],judgedResults:event.activityProgram.judgedResults||[]};
 }
 return result;
};
function projectEvent(event,role,ownedRegistrationIds=[]){
 if(!event||typeof event!=='object'||!roles.has(role))throw new Error('INVALID_PROJECTION');
 const full=role==='admin'||role==='organizer';
 const base={id:event.id,title:event.title,module:event.module,startDate:event.startDate,endDate:event.endDate,status:event.status,participants:(event.participants||[]).map(participant),matches:role==='viewer'?(event.matches||[]).filter(m=>m.status==='completed'):(event.matches||[]),...moduleData(event,role)};
 const ops=event.competitionOps;if(!ops)return base;
 if(full){
  const x={version:ops.version,sport:ops.sport,rules:ops.rules,fixtures:(ops.fixtures||[]).map(fixture),referees:(ops.referees||[]).map(r=>({id:r.id,name:r.name,phone:r.phone,sports:r.sports,active:r.active,availableFrom:r.availableFrom,availableTo:r.availableTo})),registrations:(ops.registrations||[]).map(r=>registration(r,true))};
  if(role==='admin')x.ledger=ops.ledger||[];
  return {...base,competitionOps:x};
 }
 if(role==='umpire')return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},fixtures:(ops.fixtures||[]).map(fixture),referees:(ops.referees||[]).map(r=>({id:r.id,name:r.name,sports:r.sports,active:r.active,availableFrom:r.availableFrom,availableTo:r.availableTo})),registrations:(ops.registrations||[]).map(r=>registration(r))}};
 if(role==='team_manager'){const owned=new Set(ownedRegistrationIds);return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},registrations:(ops.registrations||[]).filter(r=>owned.has(r.id)).map(r=>registration(r,true)),fixtures:(ops.fixtures||[]).filter(f=>owned.has(f.home)||owned.has(f.away)).map(fixture),referees:[]}};}
 return {...base,competitionOps:{version:ops.version,sport:ops.sport,rules:{format:ops.rules?.format},fixtures:(ops.fixtures||[]).filter(f=>f.status==='completed').map(fixture),registrations:(ops.registrations||[]).filter(r=>r.status==='approved').map(r=>registration(r)),referees:[]}};
}
module.exports={projectEvent};
