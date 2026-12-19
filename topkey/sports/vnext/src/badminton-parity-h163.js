(()=> {
'use strict';
const T=window.Topkey,App=T?.App,U=T?.U,S=T?.SPORT;
if(!T||!App||!U||!S||S.key!=='badminton'||window.__TOPKEY_BADMINTON_PARITY_H163__)return;
const VERSION='2026.12.19-badminton-rules-scheduler-parity-h163';
const DEFAULT_PROFILE='';
const PROFILES=Object.freeze({
 BEST_OF_3_21_SWITCH_10:Object.freeze({points:[21,21,21],switchAt:[10,10,10],label:'Cả 3 set 21 điểm · đổi sân ở 10'}),
 SETS_21_21_15_SWITCH_7:Object.freeze({points:[21,21,15],switchAt:[7,7,7],label:'Set 1–2: 21 điểm · set 3: 15 điểm · đổi sân ở 7'}),
 BEST_OF_3_15_SWITCH_7:Object.freeze({points:[15,15,15],switchAt:[7,7,7],label:'Cả 3 set 15 điểm · đổi sân ở 7'})
});
const COUNTED=new Set(['FINISHED','WALKOVER','RETIRED','DISQUALIFIED']);
const GROUP=new Set(['GROUP','ROUND_ROBIN','LEAGUE','VONG_BANG','VÒNG BẢNG']);
const num=v=>Number.isFinite(Number(v))?Number(v):0;
const norm=v=>String(v||'').trim().toUpperCase();
const clone=v=>U.clone?U.clone(v):JSON.parse(JSON.stringify(v??null));
async function auditSafely(...args){try{await T.Data.audit(...args);return true}catch(error){console.warn('H163 audit write failed',error);return false}}
const pairKey=(a,b)=>[String(a||''),String(b||'')].sort().join('|');
async function readAllPages(path){
 if(!T.Data?.readPage)throw new Error('Data runtime chưa hỗ trợ đọc phân trang an toàn.');
 const rows={};let cursor=null,pages=0;
 do{const page=await T.Data.readPage(path,{orderBy:'key',size:200,cursor});for(const item of (page?.items||[]))rows[item.key]=item.value;cursor=page?.nextCursor||null;if(++pages>1000)throw new Error('Dữ liệu '+path+' vượt giới hạn phân trang an toàn.')}while(cursor);
 return rows;
}
const canonicalCategory=value=>{const raw=String(value||'').trim().toUpperCase().replace(/[\s-]+/g,'_');return({MEN:'DOI_NAM',WOMEN:'DOI_NU',MIX:'DOI_NAM_NU',MIXED:'DOI_NAM_NU',MEN_DOUBLES:'DOI_NAM',WOMEN_DOUBLES:'DOI_NU',MIX_DOUBLES:'DOI_NAM_NU',MIXED_DOUBLES:'DOI_NAM_NU',MEN_SINGLES:'DON_NAM',SINGLES_MEN:'DON_NAM',WOMEN_SINGLES:'DON_NU',SINGLES_WOMEN:'DON_NU'})[raw]||raw};
const teamCategory=t=>canonicalCategory(t?.category||t?.gender||t?.division||S.categories?.[0]||'OPEN');
const categoryLabel=key=>({DON_NAM:'Đơn Nam',DON_NU:'Đơn Nữ',DOI_NAM:'Đôi Nam',DOI_NU:'Đôi Nữ',DOI_NAM_NU:'Đôi Nam – Nữ'})[key]||key;
const groupMatch=m=>GROUP.has(norm(m?.stage||'GROUP'));
function profileFor(key){return PROFILES[key]||null}
function profileRules(key,base={}){const p=profileFor(key);if(!p)return {...base};return {...base,bestOf:3,points:p.points[0],decidingPoints:p.points[2],winBy:num(base.winBy)||2,cap:num(base.cap)||30,formatProfile:key}}
function isSetWon(a,b,key,index,rules={}){const p=profileFor(key);if(!p)return false;const target=num(p.points[Math.min(2,Math.max(0,Number(index)||0))])||21,cap=num(rules.cap)||30,by=num(rules.winBy)||2;return (Math.max(a,b)>=target&&Math.abs(a-b)>=by)||(Math.max(a,b)>=cap&&a!==b)}
function shouldSwitchEnds(set,before,after,key,index){const p=profileFor(key);if(!p||set?.sideSwapped)return false;const target=num(p.switchAt[Math.min(2,Math.max(0,Number(index)||0))]);if(!target)return false;return num(after?.a)>=target||num(after?.b)>=target}
function ensurePositions(s){s.positions=s.positions||{};for(const side of ['A','B']){const p=s.positions[side]||(s.positions[side]={p1:'right',p2:'left'});if(!['right','left'].includes(p.p1)||!['right','left'].includes(p.p2)||p.p1===p.p2){p.p1='right';p.p2='left'}}return s.positions}
function playerAt(s,side,pos='right',teams={}){ensurePositions(s);const id=side==='B'?s.teamBId:s.teamAId,team=teams[id]||{};if(!isDoublesMatch(null,s)||!String(team.p2||'').trim())return 'p1';return s.positions[side].p1===pos?'p1':'p2'}
function initialServiceState(match,side='A',player='p1',teams={}){const s={matchId:match.id,teamAId:match.teamAId,teamBId:match.teamBId,category:canonicalCategory(match.category||''),sets:[{a:0,b:0,finished:false}],setIndex:0,serverSide:side,serverPlayer:player,positions:{A:{p1:player==='p1'?'right':'left',p2:player==='p1'?'left':'right'},B:{p1:'right',p2:'left'}},openingServerSelected:true,openingServerSetIndex:0,openingServerSideSet1:side,openingServerPlayerSet1:player,openingServers:{},started:false,finished:false,history:[]};s.openingServers['0']=openingSnapshot(s,0,teams,'REFEREE_SELECTION',false);return s}
function applyRallyService(state,side,delta,teams={}){const s=clone(state);ensurePositions(s);const set=s.sets?.[s.setIndex];if(!set)throw new Error('Missing active set');const before={serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions)};const key=side==='B'?'b':'a';set[key]=Math.max(0,num(set[key])+num(delta));if(num(delta)>0){if(s.serverSide===side){const team=teams[side==='B'?s.teamBId:s.teamAId]||{};if(isDoublesMatch(null,s)&&String(team.p2||'').trim()){const p=s.positions[side];[p.p1,p.p2]=[p.p2,p.p1]}}else{s.serverSide=side;const score=num(set[key]),wanted=score%2===0?'right':'left';s.serverPlayer=playerAt(s,side,wanted,teams)}}return {state:s,before,after:{serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions)}}}
function openingForSet(state,index,teams={}){const anchor=state.openingServerSideSet1||state.serverSide,side=Number(index)%2===0?anchor:(anchor==='A'?'B':'A');return {side,player:playerAt(state,side,'right',teams)}}
function openingSnapshot(state,index,teams={},source='AUTO',locked=true){const side=state.serverSide,player=state.serverPlayer,id=side==='B'?state.teamBId:state.teamAId,team=teams[id]||{};return {setIndex:Number(index)||0,side,player,playerName:String(team[player]||''),teamId:id||'',teamName:String(team.name||''),positions:clone(state.positions),sideSwapped:!!state.sideSwapped,selectedAt:Date.now(),source,locked:!!locked}}

function isGroupCounted(m){return !!m&&groupMatch(m)&&COUNTED.has(norm(m.status))}
function completeSet(s,m,rules={}){if(!s)return false;const status=norm(m?.status);if(status==='FINISHED'||status==='WALKOVER')return num(s.a)!==num(s.b);if(s.finished===true)return true;const key=m?.formatProfile;return key?isSetWon(num(s.a),num(s.b),key,Number(m?.liveSetIndex??m?.setIndex)||0,rules):false}
function winnerOf(m,rules={}){
 const a=String(m?.teamAId||''),b=String(m?.teamBId||'');
 if(m?.winnerId===a||m?.winnerId===b)return m.winnerId;
 const st=norm(m?.status),retired=m?.retiredTeamId||m?.disqualifiedTeamId||m?.walkoverTeamId||m?.withdrawnTeamId;
 if(retired===a)return b;if(retired===b)return a;
 let wa=0,wb=0;
 for(const set of (m?.sets||[])){if(!completeSet(set,m,rules))continue;if(num(set.a)>num(set.b))wa++;else if(num(set.b)>num(set.a))wb++}
 if(wa!==wb)return wa>wb?a:b;
 if(st==='RETIRED'||st==='DISQUALIFIED'||st==='WALKOVER')return '';
 return '';
}
function statusPriority(m){if(m?.virtualStandingOnly)return 0;switch(norm(m?.status)){case'FINISHED':return 500;case'RETIRED':return 400;case'DISQUALIFIED':return 350;case'WALKOVER':return 300;default:return 0}}
function timestamp(m){return num(m?.finishedAt||m?.updatedAt||m?.createdAt)}
function awardPoints(m,winner,rules={}){const configured=(key,fallback)=>rules?.[key]!==undefined&&rules?.[key]!==null&&Number.isFinite(Number(rules[key]))?Number(rules[key]):fallback;const win=configured('winPoints',1),loss=configured('lossPoints',0),walkover=configured('walkoverWinPoints',win),award=(norm(m?.status)==='WALKOVER'||!!m?.virtualStandingOnly)?walkover:win;return {a:winner===m?.teamAId?award:loss,b:winner===m?.teamBId?award:loss}}
function chooseAuthoritative(list,rules={}){const valid=(list||[]).filter(m=>isGroupCounted(m)&&winnerOf(m,rules));valid.sort((a,b)=>statusPriority(b)-statusPriority(a)||timestamp(b)-timestamp(a));return valid[0]||null}
function policyMode(t){const p=t?.withdrawalPolicy;return norm(typeof p==='string'?p:(p?.mode||''))||'KEEP_PLAYED_WO'}
function makeVirtualWO(active,withdrawn){return {id:'__h163_virtual_wo__'+pairKey(active.id,withdrawn.id).replace(/[^a-zA-Z0-9_-]/g,'_'),code:'WO*',stage:'GROUP',category:active.category,teamAId:active.id,teamBId:withdrawn.id,status:'WALKOVER',winnerId:active.id,sets:[{a:11,b:0,finished:true},{a:11,b:0,finished:true}],walkoverTeamId:withdrawn.id,withdrawalPolicy:'KEEP_PLAYED_WO',virtualStandingOnly:true,teamASnapshot:{...active},teamBSnapshot:{...withdrawn}}}
function canonicalRanking({teams={},matches={},category=null,rules={}}={}){
 const allTeams={...teams},anomalies=[],pairGroups=new Map(),selected=new Map(),rows={};
 const archived=rules.withdrawnTeamArchive||{};
 for(const [id,t] of Object.entries(archived))if(!allTeams[id])allTeams[id]={...t,id:t.id||id,withdrawn:true};
 for(const m of Object.values(matches||{}))for(const side of ['A','B']){const id=side==='A'?m?.teamAId:m?.teamBId,snap=side==='A'?m?.teamASnapshot:m?.teamBSnapshot;if(id&&!allTeams[id]&&snap)allTeams[id]={...snap,id,withdrawn:true}}
 const cat=category&&norm(category)!=='ALL'?String(category):null;
 for(const [id,t] of Object.entries(allTeams)){const c=teamCategory(t);if(cat&&c!==cat)continue;rows[id]={id,name:t.name||t.code||id,category:c,withdrawn:!!t.withdrawn,withdrawalPolicy:policyMode(t),eligible:!t.withdrawn,played:0,w:0,l:0,points:0,setsFor:0,setsAgainst:0,pointsFor:0,pointsAgainst:0,for:0,against:0,virtualWO:0}}
 for(const m of Object.values(matches||{})){if(!groupMatch(m)||!m?.teamAId||!m?.teamBId)continue;const k=pairKey(m.teamAId,m.teamBId),arr=pairGroups.get(k)||[];arr.push(m);pairGroups.set(k,arr);if(isGroupCounted(m)&&!winnerOf(m,rules))anomalies.push({type:'MISSING_WINNER',matchId:m.id,pair:k})}
 for(const [k,list] of pairGroups){const m=chooseAuthoritative(list,rules);if(m)selected.set(k,m)}
 const participants=Object.values(allTeams).filter(t=>!cat||teamCategory(t)===cat);
 for(let i=0;i<participants.length;i++)for(let j=i+1;j<participants.length;j++){
  const a=participants[i],b=participants[j];if(teamCategory(a)!==teamCategory(b))continue;
  const k=pairKey(a.id,b.id);if(selected.has(k))continue;
  const withdrawn=a.withdrawn?a:(b.withdrawn?b:null),active=!a.withdrawn?a:(!b.withdrawn?b:null);
  if(!withdrawn||!active||policyMode(withdrawn)!=='KEEP_PLAYED_WO')continue;
  const raw=pairGroups.get(k)||[];if(raw.some(x=>x.excludeFromStandings===true||x.manualNoStanding===true||norm(x.cancelReason)==='ADMIN_EXCLUDE_STANDINGS'))continue;
  selected.set(k,makeVirtualWO(active,withdrawn));
 }
 const counted=[];
 for(const [k,m] of selected){
  const A=rows[m.teamAId],B=rows[m.teamBId];if(!A||!B)continue;
  if(A.category!==B.category){anomalies.push({type:'CATEGORY_TEAM_MISMATCH',matchId:m.id,pair:k});continue}
  if(m.category&&canonicalCategory(m.category)!==A.category)anomalies.push({type:'CATEGORY_MATCH_MISMATCH',matchId:m.id,matchCategory:m.category,teamCategory:A.category});
  const winner=winnerOf(m,rules);if(winner!==m.teamAId&&winner!==m.teamBId){anomalies.push({type:'MISSING_WINNER',matchId:m.id,pair:k});continue}
  const sets=(m.sets?.length?m.sets:(norm(m.status)==='WALKOVER'?[{a:11,b:0,finished:true},{a:11,b:0,finished:true}]:[]));
  let pA=0,pB=0,sAf=0,sAa=0,sBf=0,sBa=0;
  for(const set of sets){const a=num(set.a),b=num(set.b);pA+=a;pB+=b;if(completeSet(set,m,rules)){if(a>b){sAf++;sBa++}else if(b>a){sBf++;sAa++}}}
  A.played++;B.played++;A.pointsFor+=pA;A.pointsAgainst+=pB;B.pointsFor+=pB;B.pointsAgainst+=pA;
  A.setsFor+=sAf;A.setsAgainst+=sAa;B.setsFor+=sBf;B.setsAgainst+=sBa;
  if(winner===m.teamAId){A.w++;B.l++}else{B.w++;A.l++}
  const awarded=awardPoints(m,winner,rules);A.points+=awarded.a;B.points+=awarded.b;
  if(m.virtualStandingOnly){A.virtualWO++;B.virtualWO++}
  counted.push(m);
 }
 for(const r of Object.values(rows)){r.for=r.pointsFor;r.against=r.pointsAgainst;if(r.played!==r.w+r.l)anomalies.push({type:'PLAYED_WL_MISMATCH',teamId:r.id,played:r.played,w:r.w,l:r.l})}
 const teamStats=(group,source)=>{const ids=new Set(group.map(x=>x.id)),stats=Object.fromEntries(group.map(x=>[x.id,{points:0,setsFor:0,setsAgainst:0,pointsFor:0,pointsAgainst:0}]));for(const m of source){if(!ids.has(m.teamAId)||!ids.has(m.teamBId))continue;const w=winnerOf(m,rules),a=stats[m.teamAId],b=stats[m.teamBId];if(!a||!b)continue;const awarded=awardPoints(m,w,rules);a.points+=awarded.a;b.points+=awarded.b;const sets=(m.sets?.length?m.sets:(m.virtualStandingOnly?[{a:11,b:0,finished:true},{a:11,b:0,finished:true}]:[]));for(const s of sets){const x=num(s.a),y=num(s.b);a.pointsFor+=x;a.pointsAgainst+=y;b.pointsFor+=y;b.pointsAgainst+=x;if(completeSet(s,m,rules)){if(x>y){a.setsFor++;b.setsAgainst++}else if(y>x){b.setsFor++;a.setsAgainst++}}}}return stats};
 const overall=(a,b)=>{for(const [x,y] of [[b.setsFor-b.setsAgainst,a.setsFor-a.setsAgainst],[b.pointsFor-b.pointsAgainst,a.pointsFor-a.pointsAgainst],[b.setsFor,a.setsFor],[b.pointsFor,a.pointsFor]])if(x!==y)return x-y;return String(a.name).localeCompare(String(b.name),'vi')};
 const rankRows=list=>{
  const byPoints=new Map();for(const r of list){const arr=byPoints.get(r.points)||[];arr.push(r);byPoints.set(r.points,arr)}
  const ordered=[];for(const pts of [...byPoints.keys()].sort((a,b)=>b-a)){const group=byPoints.get(pts);if(group.length===1){ordered.push(...group);continue}
   if(group.length===2){const a=group[0],b=group[1],direct=counted.filter(m=>pairKey(m.teamAId,m.teamBId)===pairKey(a.id,b.id)).sort((x,y)=>timestamp(y)-timestamp(x))[0],w=direct?winnerOf(direct,rules):'';if(w===a.id)ordered.push(a,b);else if(w===b.id)ordered.push(b,a);else ordered.push(...group.sort(overall));continue}
   const mini=teamStats(group,counted),tuple=r=>{const x=mini[r.id]||{};return [num(x.points),num(x.setsFor)-num(x.setsAgainst),num(x.pointsFor)-num(x.pointsAgainst)]};
   group.sort((a,b)=>{const x=tuple(a),y=tuple(b);for(let i=0;i<3;i++)if(x[i]!==y[i])return y[i]-x[i];return overall(a,b)});ordered.push(...group);
  }return ordered;
 };
 const activeRows=Object.values(rows).filter(r=>!r.withdrawn&&r.withdrawalPolicy!=='CANCEL_ALL');
 const withdrawnRows=Object.values(rows).filter(r=>r.withdrawn&&r.withdrawalPolicy!=='CANCEL_ALL');
 const final=[...rankRows(activeRows),...rankRows(withdrawnRows)];
 final.anomalies=anomalies;final.countedMatches=counted.length;final.contributions=Object.fromEntries(final.map(r=>[r.id,counted.filter(m=>m.teamAId===r.id||m.teamBId===r.id).map(m=>({matchId:m.id,status:m.status,winnerId:winnerOf(m,rules),virtual:!!m.virtualStandingOnly}))]));final.pairGroups=pairGroups;final.virtualFixtures=counted.filter(m=>m.virtualStandingOnly);return final;
}
function rankingEligible(rows){const filtered=(rows||[]).filter(r=>!r.withdrawn&&num(r.played)>0);for(const k of ['anomalies','countedMatches','contributions','pairGroups','virtualFixtures'])if(rows&&rows[k]!==undefined)filtered[k]=rows[k];return filtered}
function addFormatOptions(select,placeholderText){
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent=placeholderText;select.appendChild(placeholder);
 for(const [key,p] of Object.entries(PROFILES)){const option=document.createElement('option');option.value=key;option.textContent=p.label;select.appendChild(option)}
}
function installFormatPicker(){
 const config=App.state.config||{},started=Object.values(App.state.matches||{}).some(m=>m?.startedAt||['LIVE','FINISHED','WALKOVER','RETIRED','DISQUALIFIED'].includes(norm(m?.status)));
 const locked=!!config.rulesLocked&&started;
 const form=document.getElementById('match-form');
 if(form&&!document.getElementById('tk163-match-format')){
  const anchor=document.getElementById('match-category')?.closest('.field')||form.firstElementChild;
  const field=document.createElement('div');field.className='field';field.id='tk163-format-field';
  const label=document.createElement('label');label.textContent='Định dạng trận cầu lông';
  const select=document.createElement('select');select.id='tk163-match-format';select.name='formatProfile';select.required=true;addFormatOptions(select,'Chọn định dạng trận');
  select.value=config.badmintonFormatProfile||'';select.disabled=locked;field.append(label,select);
  if(anchor?.parentElement)anchor.parentElement.insertBefore(field,anchor.nextSibling);else form.prepend(field);
 }
 const rulesForm=document.getElementById('rules-form');
 if(rulesForm&&!document.getElementById('tk163-default-format')){
  const field=document.createElement('div');field.className='field';field.id='tk163-default-format-field';
  const label=document.createElement('label');label.textContent='Format cầu lông mặc định cho lịch mới';
  const select=document.createElement('select');select.id='tk163-default-format';select.name='badmintonFormatProfile';select.required=!locked||!!config.badmintonFormatProfile;addFormatOptions(select,'Chọn format mặc định');
  select.value=config.badmintonFormatProfile||'';select.disabled=locked;field.append(label,select);
  const lockLabel=document.getElementById('rules-lock')?.closest('label');
  if(lockLabel?.parentElement)lockLabel.parentElement.insertBefore(field,lockLabel);else rulesForm.appendChild(field);
  select.onchange=()=>{const matchSelect=document.getElementById('tk163-match-format');if(matchSelect&&!matchSelect.disabled)matchSelect.value=select.value};
 }
 const matchSelect=document.getElementById('tk163-match-format'),defaultSelect=document.getElementById('tk163-default-format');
 if(defaultSelect&&!defaultSelect.value)defaultSelect.value=config.badmintonFormatProfile||'';
 if(matchSelect&&!matchSelect.value)matchSelect.value=config.badmintonFormatProfile||'';
 if(matchSelect)matchSelect.disabled=locked;
 if(defaultSelect){defaultSelect.disabled=locked;defaultSelect.required=!locked||!!config.badmintonFormatProfile;}
}
const baseAddMatch=App.addMatch?.bind(App);
if(baseAddMatch)App.addMatch=async function(e){
 if(S.mode!=='sets')return baseAddMatch(e);
 e.preventDefault();const f=new FormData(e.target),a=f.get('teamAId'),b=f.get('teamBId'),format=(this.state.config?.rulesLocked&&Object.values(this.state.matches||{}).some(m=>m?.startedAt||['LIVE','FINISHED','WALKOVER','RETIRED','DISQUALIFIED'].includes(norm(m?.status)))?this.state.config?.badmintonFormatProfile:document.getElementById('tk163-match-format')?.value)||this.state.config?.badmintonFormatProfile||'';
 if(!a)return U.toast('Chọn '+S.participantLabel,'err');if(!b||a===b)return U.toast('Chọn hai đối tượng khác nhau','err');if(!profileFor(format))return U.toast('Chọn định dạng trận cầu lông hợp lệ','err');
 const id=U.id('match'),row={id,code:this.nextCode('M',this.state.matches),teamAId:a,teamBId:b,category:f.get('category'),stage:f.get('stage'),date:f.get('date'),time:f.get('time'),courtId:f.get('courtId'),status:'SCHEDULED',sets:[],formatProfile:format,createdAt:Date.now()};
 await T.Data.queueSet('matches/'+id,row,{type:'MATCH_CREATE'});const auditOk=await auditSafely('CREATE','event',id,null,row);e.target.reset();const picker=document.getElementById('tk163-match-format');if(picker)picker.value=this.state.config?.badmintonFormatProfile||'';if(!auditOk)U.toast('Trận đã lưu nhưng Audit chưa ghi được.','warn');
};
const baseGenerateSchedule=App.generateSchedule?.bind(App);
App.generateSchedule=async function(...args){
 if(S.key!=='badminton')return baseGenerateSchedule?.(...args);
 if(T.Auth?.role?.()!=='ADMIN'&&T.Auth?.role?.()!=='BTC')return U.toast('Bạn không có quyền tạo lịch cầu lông.','err');
 if(!T.Data?.connected||!T.Data?.db)return U.toast('Tạo lịch cầu lông cần Firebase CONNECTED.','err');
 const format=this.state.config?.badmintonFormatProfile;if(!profileFor(format))return U.toast('Chọn format cầu lông mặc định trong Cài đặt trước khi tạo lịch.','err');
 try{
  await T.Data.flushQueue?.();
  const [teams,matches]=await Promise.all([readAllPages('teams'),readAllPages('matches')]),teamRows=Object.values(teams||{}).filter(t=>t&&!t.withdrawn&&t.id&&(t.category||t.gender||t.division)),matchRows=Object.values(matches||{}),tournamentId=this.state.config?.tournamentId||'';
  if(teamRows.length<2)return U.toast('Cần ít nhất hai đội/VĐV còn hoạt động để tạo lịch.','info');
  const signatures=new Set(matchRows.filter(m=>['GROUP','ROUND_ROBIN','LEAGUE'].includes(String(m.stage||'GROUP').toUpperCase())&&norm(m.status)!=='CANCELLED').map(m=>[m.teamAId,m.teamBId].filter(Boolean).sort().join('|')+'|'+canonicalCategory(m.category)+'|'+(m.tournamentId||'')));
  const existingCodes=new Set(matchRows.map(m=>m.code).filter(Boolean)),updates={},created=[],categoryCounts={};let sequence=matchRows.length+1;
  for(let i=0;i<teamRows.length;i++)for(let j=i+1;j<teamRows.length;j++){
   const a=teamRows[i],b=teamRows[j];const category=teamCategory(a);if(category!==teamCategory(b))continue;
   const sig=[a.id,b.id].sort().join('|')+'|'+category+'|'+tournamentId;if(signatures.has(sig))continue;
   const id=U.id('match');let code;do{code='M'+String(sequence++).padStart(3,'0')}while(existingCodes.has(code));existingCodes.add(code);
   const now=Date.now(),row={id,code,teamAId:a.id,teamBId:b.id,category,stage:'GROUP',date:'',time:'',courtId:'',status:'SCHEDULED',sets:[],formatProfile:format,...(tournamentId?{tournamentId}:{}),createdAt:now,updatedAt:now,createdBy:T.Auth?.user?.uid||''};
   updates[T.Data.path('matches/'+id)]=row;created.push(row);signatures.add(sig);categoryCounts[category]=(categoryCounts[category]||0)+1;
  }
  if(!created.length)return U.toast('Không có cặp vòng bảng còn thiếu; không tạo lịch trùng.','info');
  const now=Date.now(),eventId=U.id('evt');updates[T.Data.path('events/general/'+eventId)]={id:eventId,type:'GENERATE_SCHEDULE',payload:{count:created.length,categoryCounts,formatProfile:format,tournamentId},uid:T.Auth?.user?.uid||'',at:now,sport:S.key};
  await T.Data.queueMulti(updates,{type:'GENERATE_BADMINTON_GROUP_SCHEDULE_H163'});
  const matchesAfter=await readAllPages('matches');
  const failed=created.filter(row=>{const saved=matchesAfter?.[row.id];return !saved||saved.teamAId!==row.teamAId||saved.teamBId!==row.teamBId||canonicalCategory(saved.category)!==row.category||saved.stage!=='GROUP'||saved.status!=='SCHEDULED'||saved.formatProfile!==format||(saved.tournamentId||'')!==tournamentId});
  if(failed.length)throw new Error('Firebase chưa xác minh đầy đủ '+failed.length+' trận mới hoặc format per-match.');
  this.state.matches=matchesAfter||{};const auditOk=await auditSafely('GENERATE','schedule','bulk',null,{added:created.length,categoryCounts,formatProfile:format,tournamentId,verified:true});
  this.renderMatches?.();this.renderScheduler?.();U.toast('Đã tạo và xác minh '+created.length+' trận vòng bảng; mỗi trận đã lưu format riêng.'+(auditOk?'':' · Audit phụ chưa ghi.'),auditOk?'ok':'warn');return created;
 }catch(error){console.error('Badminton round-robin generation failed',error);U.toast('Không tạo được lịch cầu lông: '+(error?.message||error),'err');return null}
};
const baseMatchLabel=App.matchLabel?.bind(App);
if(baseMatchLabel)App.matchLabel=function(m){const label=baseMatchLabel(m),p=profileFor(m?.formatProfile);if(p)return label+' · '+p.label;const status=norm(m?.status);return ['SCHEDULED','CHECK_IN','READY','CALLED','CALLED_TO_COURT'].includes(status)?label+' · ⚠ Chưa gán format':label+' · Legacy (chưa lưu format)'};
function sideTeamId(m,side){return side==='B'?m?.teamBId:m?.teamAId}
function isDoublesMatch(app,m){const c=canonicalCategory(m?.category||m?.type||m?.event||'');return c.startsWith('DOI_')}
function rosterReady(app,m){const doubles=isDoublesMatch(app,m);return ['A','B'].every(side=>{const t=app.state.teams?.[sideTeamId(m,side)];return !!String(t?.p1||'').trim()&&(!doubles||!!String(t?.p2||'').trim())})}

function sidePlayerName(app,s,side,player){const m=app.state.matches?.[s?.matchId],team=app.state.teams?.[sideTeamId(m,side)]||{};return String(team[player]||'').trim()}
function ensureServiceState(s,m){
 s.teamAId=m?.teamAId||s.teamAId;s.teamBId=m?.teamBId||s.teamBId;s.category=canonicalCategory(m?.category||s.category);
 ensurePositions(s);s.openingServers=s.openingServers||m?.openingServers||{};
 s.serverSide=s.serverSide||m?.serverSide||'A';s.serverPlayer=s.serverPlayer||m?.serverPlayer||'p1';
 s.openingServerSideSet1=s.openingServerSideSet1||m?.openingServerSideSet1||'';
 s.openingServerPlayerSet1=s.openingServerPlayerSet1||m?.openingServerPlayerSet1||'';
 if(!s.openingServerSelected)s.openingServerSelected=!!(s.openingServerSideSet1&&s.openingServerPlayerSet1);
 return s;
}
function scoreSnapshot(s){return {sets:clone(s.sets),serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions),sideSwapped:!!s.sideSwapped,finished:!!s.finished,winnerSide:s.winnerSide||'',lastScoringSide:s.lastScoringSide||''}}
function renderFormatAssignmentPanel(app,s,m,box){
 let panel=box.querySelector('#tk163-format-assignment');if(panel)return;
 const legacyCount=Object.values(app.state.matches||{}).filter(x=>['SCHEDULED','CHECK_IN','READY','CALLED','CALLED_TO_COURT','WARM_UP'].includes(norm(x?.status))&&!profileFor(x?.formatProfile)).length;
 panel=document.createElement('section');panel.className='tk163-service-panel';panel.id='tk163-format-assignment';
 const title=document.createElement('h3');title.textContent='Chọn luật chấm điểm cho trận';panel.appendChild(title);
 const note=document.createElement('p');note.textContent=m.formatProfile?'Format hiện tại đã lưu cho trận. Có thể đổi khi trận chưa bắt đầu; sau khi bắt đầu sẽ khóa format.':'Trận chưa lưu format riêng. Chọn một trong ba format trước khi bắt đầu; hệ thống không tự đoán luật.';panel.appendChild(note);
 const select=document.createElement('select');select.id='tk163-format-assign';select.setAttribute('aria-label','Format cầu lông');
 const placeholder=document.createElement('option');placeholder.value='';placeholder.textContent='— Chọn format —';select.appendChild(placeholder);
 for(const [key,profile] of Object.entries(PROFILES)){const option=document.createElement('option');option.value=key;option.textContent=profile.label+' · Set '+profile.points.join('/');select.appendChild(option)}
 const locked=!!app.state.config?.rulesLocked;note.textContent=m.formatProfile?(locked?'Format của trận đã khóa theo cài đặt giải.':'Format hiện tại đã lưu cho trận. Có thể đổi khi trận chưa bắt đầu.'):(locked&&!app.state.config?.badmintonFormatProfile?'Giải đang khóa nhưng chưa có format mặc định. ADMIN cần mở khóa, chọn format mặc định theo điều lệ đã duyệt, lưu rồi khóa lại. Hệ thống không tự gán format cho '+legacyCount+' lịch legacy.':locked?'Luật giải đang khóa; chỉ có thể gán format mặc định đã khóa.':'Trận chưa lưu format riêng. Chọn một trong ba format trước khi bắt đầu; hệ thống không tự đoán luật.');select.value=m.formatProfile||app.state.config?.badmintonFormatProfile||'';select.disabled=locked;const save=document.createElement('button');save.type='button';save.textContent=m.formatProfile?(locked?'Format đã khóa':'Cập nhật format trận'):'Lưu format cho trận';save.disabled=locked?!!m.formatProfile||!select.value:false;const start=document.getElementById('umpire-start');if(start&&!profileFor(m.formatProfile))start.disabled=true;save.addEventListener('click',()=>app.assignMatchFormat(select.value));
 panel.append(select,save);box.prepend(panel);
}
function renderServicePanel(app,s,m,key,p){
 const box=document.getElementById('umpire-board');if(!box||!p)return;
 let panel=box.querySelector('#tk163-service-panel');if(!panel){panel=document.createElement('section');panel.id='tk163-service-panel';panel.className='tk163-service-panel';panel.style.cssText='padding:12px;margin:10px 0;border:1px solid var(--border,#ddd);border-radius:12px';box.prepend(panel)}
 panel.replaceChildren();
 const heading=document.createElement('strong');heading.textContent='🏸 Người phát cầu / Luân phiên phát';panel.appendChild(heading);
 const info=document.createElement('p');info.className='muted';info.textContent='Người phát đầu đứng ô số 2 (ô chẵn / bên phải). Khi bên phát thắng rally, hai VĐV đôi đổi vị trí; khi bên nhận thắng, quyền phát chuyển sang bên đó.';panel.appendChild(info);
 const idx=Number(s.setIndex)||0,opening=s.openingServers?.[String(idx)],currentName=sidePlayerName(app,s,s.serverSide,s.serverPlayer);
 if(s.started){
  const active=document.createElement('p');active.className='tk163-server-current';active.textContent='ĐANG PHÁT: '+(s.serverSide==='B'?app.teamName(m.teamBId):app.teamName(m.teamAId))+' · '+(currentName||'Chưa xác định')+' · Set '+(idx+1);panel.appendChild(active);
  if(!s.openingServerSelected){const warning=document.createElement('p');warning.className='muted';warning.textContent='Cảnh báo: trận đang chạy nhưng chưa có sổ người phát đầu. Điểm vẫn được lưu, nhưng không thể khôi phục chính xác luân phiên phát của trận cũ.';panel.appendChild(warning)}
  if(opening){const ledger=document.createElement('small');ledger.className='muted';ledger.textContent='Mốc phát đầu set (không thay đổi): '+opening.playerName+' · '+opening.teamName;panel.appendChild(ledger)}
 }else if(idx>0&&s.autoOpeningServer){
  const auto=document.createElement('p');auto.textContent='Set '+(idx+1)+' · Tự luân phiên phát đầu: '+(s.serverSide==='B'?app.teamName(m.teamBId):app.teamName(m.teamAId))+' · '+(currentName||'VĐV');panel.appendChild(auto);
 }else{
  const prompt=document.createElement('p');prompt.textContent='BƯỚC 1: Chọn đội và VĐV phát đầu Set 1. Có thể đổi lựa chọn trước khi bấm Bắt đầu trận.';panel.appendChild(prompt);
  if(!rosterReady(app,m)){const missing=document.createElement('p');missing.className='muted';missing.textContent=isDoublesMatch(app,m)?'Thiếu danh sách VĐV: mỗi đội đôi phải có đủ VĐV 1 và VĐV 2.':'Thiếu VĐV 1 của một trong hai đội. Vào Đội/VĐV để bổ sung.';panel.appendChild(missing)}
  for(const side of ['A','B']){
   const teamId=sideTeamId(m,side),team=app.state.teams?.[teamId]||{},row=document.createElement('div');row.style.cssText='display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:6px 0';
   const label=document.createElement('span');label.textContent=(side==='A'?'A · ':'B · ')+(team.name||'Đội '+side)+': ';row.appendChild(label);
   for(const player of (isDoublesMatch(app,m)?['p1','p2']:['p1'])){
    const name=String(team[player]||'').trim();if(!name)continue;
    const btn=document.createElement('button');btn.type='button';btn.className='btn mini'+(s.openingServerSelected&&s.serverSide===side&&s.serverPlayer===player?' ok':'');btn.textContent=name+' · ô 2/chẵn';
    btn.disabled=!!s.started;btn.onclick=()=>app.selectOpeningServer(side,player);row.appendChild(btn);
   }
   panel.appendChild(row);
  }
  if(s.openingServerSelected){const selected=document.createElement('p');selected.className='muted';selected.textContent='Đã chọn: '+(s.serverSide==='B'?app.teamName(m.teamBId):app.teamName(m.teamAId))+' · '+(currentName||'VĐV')+'. Bấm Bắt đầu trận để mở quyền chấm điểm.';panel.appendChild(selected)}
 }
 const history=(s.sets||[]).slice(0,idx+(s.sets?.[idx]?.finished?1:0)).filter(x=>x?.finished);
 if(history.length){const strip=document.createElement('div');strip.className='tk163-set-history';strip.style.cssText='display:flex;gap:6px;flex-wrap:wrap;margin-top:8px';history.forEach((set,i)=>{const chip=document.createElement('span');chip.className='pill';chip.textContent='SET '+(i+1)+' · '+(set.a>set.b?app.teamName(m.teamAId):app.teamName(m.teamBId))+' '+set.a+'–'+set.b;strip.appendChild(chip)});panel.appendChild(strip)}
 const start=document.getElementById('umpire-start');if(start)start.disabled=!!s.started||!s.openingServerSelected;
 const current=s.sets?.[idx];for(const id of ['umpire-plus-a','umpire-minus-a','umpire-plus-b','umpire-minus-b']){const el=document.getElementById(id);if(el)el.disabled=!s.started||!!current?.finished}
 const next=document.getElementById('umpire-next-set');if(next)next.disabled=!s.started||!current?.finished||s.finished;
}
App.selectOpeningServer=async function(side,player){
 const current=this.state.activeMatches?.[this.currentCourt];if(!current)return U.toast('Chưa nạp trận để chọn người phát.','err');const s=clone(current),m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile||'';
 if(!s||!m||!profileFor(key))return U.toast('Trận chưa được gán format cầu lông.','err');
 if(!rosterReady(this,m))return U.toast(isDoublesMatch(this,m)?'Đội đôi phải khai báo đủ VĐV 1 và VĐV 2 ở cả hai đội.':'Mỗi đội phải khai báo VĐV 1 trước khi bắt đầu.','err');
 if(s.started||Number(s.setIndex)!==0||num(s.sets?.[0]?.a)!==0||num(s.sets?.[0]?.b)!==0)return U.toast('Chỉ được chọn người phát đầu trước khi bắt đầu Set 1.','err');
 const teamId=sideTeamId(m,side),team=this.state.teams?.[teamId],name=String(team?.[player]||'').trim();if(!['A','B'].includes(side)||!['p1','p2'].includes(player)||(!isDoublesMatch(this,m)&&player!=='p1')||!name)return U.toast('Chọn đúng VĐV đã khai báo trong nội dung đơn/đôi.','err');
 ensureServiceState(s,m);s.positions[side]=player==='p1'?{p1:'right',p2:'left'}:{p1:'left',p2:'right'};
 s.serverSide=side;s.serverPlayer=player;s.openingServerSelected=true;s.openingServerSetIndex=0;s.openingServerSideSet1=side;s.openingServerPlayerSet1=player;s.autoOpeningServer=false;
 s.openingServers['0']=openingSnapshot(s,0,this.state.teams,'REFEREE_SELECTION',false);s.updatedAt=Date.now();const eventId=U.id('evt'),event={id:eventId,type:'OPENING_SERVER_SELECT',payload:{matchId:s.matchId,side,player,playerName:name,evenCourt:true,openingServer:s.openingServers['0']},uid:T.Auth?.user?.uid||'',at:s.updatedAt,sport:S.key};await T.Data.queueMulti({[T.Data.path('activeMatches/'+this.currentCourt)]:s,[T.Data.path('events/'+this.currentCourt+'/'+eventId)]:event},{type:'OPENING_SERVER_SELECT_H163'});this.state.activeMatches[this.currentCourt]=s;this.renderOfficial();
};
const baseInitial=App.initialActive?.bind(App);
if(baseInitial)App.initialActive=function(m,courtId){
 const s=baseInitial(m,courtId),format=m?.formatProfile||'';
 if(format){s.formatProfile=format;s.ruleSnapshot={...T.DEFAULT_RULES,...this.state.config?.rules};ensureServiceState(s,m);
  if(m?.status==='LIVE'&&Array.isArray(m.sets)&&m.sets.length){s.sets=[...m.sets.map(x=>({...x})),{a:0,b:0,finished:false}];s.setIndex=m.sets.length;s.started=true;s.startedAt=m.startedAt||Date.now();s.serverSide=m.serverSide||s.serverSide;s.serverPlayer=m.serverPlayer||s.serverPlayer;s.positions=m.positions||s.positions;s.openingServers=m.openingServers||s.openingServers;s.sideSwapped=!!m.sideSwapped}
 }
 return s;
};
const baseIsSetWon=App.isSetWon?.bind(App);
if(baseIsSetWon)App.isSetWon=function(a,b){const s=this.state.activeMatches?.[this.currentCourt],m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile||'';if(!profileFor(key))return baseIsSetWon(a,b);return isSetWon(a,b,key,s?.setIndex,s?.ruleSnapshot||this.state.config?.rules||T.DEFAULT_RULES)};
App.assignMatchFormat=async function(format){
 if(!['ADMIN','BTC'].includes(T.Auth?.role?.()))return U.toast('Chỉ ADMIN/BTC được gán hoặc đổi format trận.','err');
 const current=this.state.activeMatches?.[this.currentCourt];if(!current)return U.toast('Chưa nạp trận để gán format.','err');
 const m=this.state.matches?.[current.matchId];if(!m)return U.toast('Không tìm thấy trận.','err');
 if(current.started||m.startedAt||norm(m.status)==='CANCELLED'||hasResultEvidence(m)||(m.sets||[]).length)return U.toast('Không thể đổi format cho trận đã hủy, đã bắt đầu hoặc có kết quả.','err');
 if(!T.Data?.connected||!T.Data?.db)return U.toast('Gán format cần Firebase CONNECTED để xác minh.','err');
 if(!profileFor(format))return U.toast('Format không hợp lệ.','err');const lockedFormat=m.formatProfile||this.state.config?.badmintonFormatProfile||'';if(this.state.config?.rulesLocked&&format!==lockedFormat)return U.toast('Luật giải đang khóa. Mở khóa trong Cài đặt trước khi đổi format của trận.','err');
 const now=Date.now(),after={...m,formatProfile:format,updatedAt:now},session=ensureServiceState(clone(current),after);session.formatProfile=format;session.updatedAt=now;
 const updates={};updates[T.Data.path('matches/'+m.id)]=after;updates[T.Data.path('activeMatches/'+this.currentCourt)]=session;
 await T.Data.queueMulti(updates,{type:'BADMINTON_FORMAT_ASSIGN_H163'});const [savedMatch,savedSession]=await Promise.all([T.Data.read('matches/'+m.id),T.Data.read('activeMatches/'+this.currentCourt)]);if(savedMatch?.formatProfile!==format||savedSession?.formatProfile!==format)throw new Error('Firebase chưa xác nhận format cho cả trận và phiên trọng tài.');this.state.matches[m.id]=savedMatch;this.state.activeMatches[this.currentCourt]=savedSession;
 const auditOk=await auditSafely('FORMAT_ASSIGN','match',m.id,m,savedMatch);document.getElementById('tk163-format-assignment')?.remove();this.renderOfficial();U.toast('Đã lưu format '+profileFor(format).label+' cho trận.'+(auditOk?'':' · Audit phụ chưa ghi.'),auditOk?'ok':'warn');return savedMatch;
};
const baseStart=App.startOfficial?.bind(App);
if(baseStart)App.startOfficial=async function(...args){
 const m=this.state.matches?.[this.selectedMatch],s=this.state.activeMatches?.[this.currentCourt],format=m?.formatProfile||'';
 if(!format)return U.toast('Trận chưa có format cầu lông. Hãy chọn format ở màn trọng tài hoặc Cài đặt giải trước khi bắt đầu.','err');
 if(!profileFor(format))return U.toast('Format cầu lông không hợp lệ. Hãy chọn lại format.','err');
 if(!s)return U.toast('Chưa nạp phiên trọng tài cho trận này. Hãy chọn lại trận và sân.','err');
 if(['CANCELLED','FINISHED','WALKOVER','RETIRED','DISQUALIFIED','SUSPENDED'].includes(norm(m?.status)))return U.toast('Trận đã hủy/kết thúc/đang tạm dừng; không thể Bắt đầu lại từ đây.','err');
 if(s){
  if(!rosterReady(this,m))return U.toast(isDoublesMatch(this,m)?'Đội đôi phải khai báo đủ VĐV 1 và VĐV 2 ở cả hai đội.':'Mỗi đội phải khai báo VĐV 1 trước khi bắt đầu.','err');
  ensureServiceState(s,m);if(!s.openingServerSelected||!sidePlayerName(this,s,s.serverSide,s.serverPlayer))return U.toast('BƯỚC 1: Chọn người phát đầu ở ô số 2/chẵn. Sau đó mới bấm Bắt đầu trận.','err');
  const snap=s.openingServers['0']||openingSnapshot(s,0,this.state.teams,'MATCH_START',true);s.openingServers['0']={...snap,locked:true,source:'MATCH_START'};s.openingServerSideSet1=s.serverSide;s.openingServerPlayerSet1=s.serverPlayer;s.formatProfile=format;s.ruleSnapshot={...T.DEFAULT_RULES,...this.state.config?.rules};
  m.formatProfile=format;m.openingServers=clone(s.openingServers);m.openingServerSideSet1=s.openingServerSideSet1;m.openingServerPlayerSet1=s.openingServerPlayerSet1;m.serverSide=s.serverSide;m.serverPlayer=s.serverPlayer;m.positions=clone(s.positions);this.state.matches[m.id]=m;this.state.activeMatches[this.currentCourt]=s;
 }
 let startResult,startError=null;try{startResult=await baseStart(...args)}catch(error){startError=error}
 try{
  const [savedMatch,savedSession,savedCourt]=await Promise.all([T.Data.read('matches/'+m.id),T.Data.read('activeMatches/'+this.currentCourt),T.Data.read('courts/'+this.currentCourt)]);
  if(norm(savedMatch?.status)!=='LIVE'||savedMatch?.formatProfile!==format||!savedSession?.started||!savedSession?.openingServers?.['0']?.locked||norm(savedCourt?.status)!=='LIVE'||savedCourt?.activeMatchId!==m.id)throw new Error('Firebase chưa xác nhận trận LIVE, sổ người phát và sân đang hoạt động.');
  this.state.matches[m.id]=savedMatch;this.state.activeMatches[this.currentCourt]=savedSession;this.state.courts[this.currentCourt]=savedCourt;this.renderOfficial();
  if(startError)U.toast('Trận đã được lưu LIVE; ghi Audit phụ gặp lỗi: '+(startError.message||startError),'warn');
  return startResult;
 }catch(error){U.toast('Không xác minh được phiên bắt đầu trên Firebase: '+(error.message||error),'err');if(startError)throw startError;return null}
};
const baseScore=App.score?.bind(App);
if(baseScore)App.score=async function(side,delta){
 const current=this.state.activeMatches?.[this.currentCourt],m=this.state.matches?.[current?.matchId],key=current?.formatProfile||m?.formatProfile||'';
 if(S.mode!=='sets'||!profileFor(key))return baseScore(side,delta);if(!current||!m)return U.toast('Chưa chọn trận để chấm điểm','err');
 const s=ensureServiceState(clone(current),m),idx=Number(s.setIndex)||0,set=s.sets?.[idx];if(!s.started||s.finished||!set||set.finished)return U.toast('Set đã kết thúc hoặc phiên chưa bắt đầu. Hãy chuyển set trước khi chấm tiếp.','err');
 const beforeService={serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions)},lastScoreSource=delta<0&&s.lastScoringSide===side&&s.history?.length?s.history[s.history.length-1]:null;s.history=s.history||[];s.history.push(scoreSnapshot(s));
 let result={state:s,before:beforeService,after:beforeService};if(s.openingServerSelected)result=applyRallyService(s,side,delta,this.state.teams);
 const updated=result.state,k=side==='A'?'a':'b',cap=num(updated.ruleSnapshot?.cap||this.state.config?.rules?.cap||T.DEFAULT_RULES.cap)||30;
 updated.sets[idx][k]=Math.max(0,Math.min(cap,num(updated.sets[idx][k])));if(delta>0)updated.lastScoringSide=side;else if(delta<0){if(lastScoreSource){updated.serverSide=lastScoreSource.serverSide;updated.serverPlayer=lastScoreSource.serverPlayer;updated.positions=clone(lastScoreSource.positions);updated.sideSwapped=!!lastScoreSource.sideSwapped;updated.sets[idx].sideSwapped=!!lastScoreSource.sets?.[idx]?.sideSwapped;updated.lastScoringSide=lastScoreSource.lastScoringSide||''}else updated.lastScoringSide=''}updated.sets[idx].finished=isSetWon(updated.sets[idx].a,updated.sets[idx].b,key,idx,updated.ruleSnapshot||this.state.config?.rules||T.DEFAULT_RULES);
 const changed=shouldSwitchEnds(updated.sets[idx],{a:num(set.a),b:num(set.b)},{a:num(updated.sets[idx].a),b:num(updated.sets[idx].b)},key,idx);if(changed){updated.sets[idx].sideSwapped=true;updated.sets[idx].sideSwappedAt=Date.now();updated.sideSwapped=!Boolean(updated.sideSwapped)}
 const wins=updated.sets.reduce((out,x)=>{if(x.finished){if(num(x.a)>num(x.b))out.a++;else if(num(x.b)>num(x.a))out.b++}return out},{a:0,b:0});
 if(wins.a>=2||wins.b>=2){updated.finished=true;updated.winnerSide=wins.a>=2?'A':'B'}
 const now=Date.now();updated.updatedAt=now;
 const eventId=U.id('evt'),commentaryId=U.id('cmt'),court=this.currentCourt||'general';
 const event={id:eventId,type:'SCORE',payload:{side,delta,formatProfile:key,setIndex:idx,score:{a:updated.sets[idx].a,b:updated.sets[idx].b},serverBefore:beforeService,serverAfter:{serverSide:updated.serverSide,serverPlayer:updated.serverPlayer,positions:clone(updated.positions)},openingServer:updated.openingServers?.[String(idx)]||null,sideChange:changed,sideChangeThreshold:changed?profileFor(key).switchAt[idx]:null},uid:T.Auth?.user?.uid||'',at:now,sport:S.key};
 const commentary={id:commentaryId,text:this.commentaryForScore(updated),at:now,courtId:court,matchId:updated.matchId};
 const updates={};updates[T.Data.path('activeMatches/'+court)]=updated;updates[T.Data.path('events/'+court+'/'+eventId)]=event;updates[T.Data.path('commentary/'+court+'/'+commentaryId)]=commentary;
 await T.Data.queueMulti(updates,{type:'SCORE_ATOMIC_H163',eventId,commentaryId});this.state.activeMatches[this.currentCourt]=updated;
 this.speakCommentary?.(commentary);this.renderCommentary?.();this.renderOfficial();
 if(delta>0&&updated.sets[idx].finished&&wins.a<2&&wins.b<2&&idx<2)await this.nextSet();
 else if(updated.sets[idx].finished&&(wins.a>=2||wins.b>=2))U.toast('Đã đủ 2 set thắng. Bấm “Kết thúc” để chốt kết quả và BXH.','ok');
};
const baseNextSet=App.nextSet?.bind(App);
if(baseNextSet)App.nextSet=async function(){
 const current=this.state.activeMatches?.[this.currentCourt];if(!current)return U.toast('Chưa nạp trận để chuyển set.','err');const s=clone(current),m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile;
 if(!profileFor(key)||!s?.openingServerSideSet1)return baseNextSet();if(!m)return U.toast('Không tìm thấy trận hiện tại.','err');
 const idx=Number(s.setIndex)||0,activeSet=s?.sets?.[idx];if(!s?.started||!activeSet?.finished)return U.toast('Set hiện tại chưa kết thúc','err');
 const wins=s.sets.reduce((out,x)=>{if(x.finished){if(num(x.a)>num(x.b))out.a++;else if(num(x.b)>num(x.a))out.b++}return out},{a:0,b:0});
 if(wins.a>=2||wins.b>=2||idx>=2)return U.toast('Đã đủ số set thắng hoặc đã kết thúc set 3. Bấm “Kết thúc” để chốt trận.','info');
 const nextIndex=idx+1,anchor=s.openingServerSideSet1,nextSide=nextIndex%2===0?anchor:(anchor==='A'?'B':'A');
 s.setIndex=nextIndex;s.sets[nextIndex]={a:0,b:0,finished:false};s.lastScoringSide='';s.sideSwapped=!Boolean(s.sideSwapped);s.serverSide=nextSide;s.serverPlayer=playerAt(s,nextSide,'right',this.state.teams);s.openingServerSelected=true;s.openingServerSetIndex=nextIndex;s.autoOpeningServer=true;s.history=[];
 s.openingServers=s.openingServers||{};s.openingServers[String(nextIndex)]=openingSnapshot(s,nextIndex,this.state.teams,'AUTO_SET_ROTATION',true);s.updatedAt=Date.now();s.version=(Number(s.version)||0)+1;
 const completed=s.sets.slice(0,nextIndex).map(x=>({...x})),after={...m,status:'LIVE',sets:completed,liveSetIndex:idx,formatProfile:key,openingServers:clone(s.openingServers),openingServerSideSet1:anchor,openingServerPlayerSet1:s.openingServerPlayerSet1,serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions),sideSwapped:s.sideSwapped,updatedAt:Date.now()};
 const eventId=U.id('evt'),event={id:eventId,type:'SET_COMMITTED_NEXT',matchId:m.id,courtId:this.currentCourt,completedSet:idx+1,score:{a:activeSet.a,b:activeSet.b},nextSet:nextIndex+1,nextOpeningSide:nextSide,nextOpeningPlayer:s.serverPlayer,sideSwapped:s.sideSwapped,actorUid:T.Auth?.user?.uid||'local',clientAt:Date.now()};
 const updates={};updates[T.Data.path('activeMatches/'+this.currentCourt)]=s;updates[T.Data.path('matches/'+m.id)]=after;updates[T.Data.path('events/'+this.currentCourt+'/'+eventId)]=event;
 await T.Data.queueMulti(updates,{type:'SET_COMMIT_NEXT_H163',eventId});this.state.activeMatches[this.currentCourt]=s;this.state.matches[m.id]=after;const auditOk=await auditSafely('SET_COMMIT','match',m.id,m,after);this.renderOfficial();this.renderLiveScore?.();if(!auditOk)U.toast('Đã chuyển set nhưng Audit phụ chưa ghi được.','warn');
 U.toast('Đã lưu Set '+(idx+1)+': '+activeSet.a+'–'+activeSet.b+' · Set '+(nextIndex+1)+' bắt đầu 0–0 · '+(nextSide==='B'?this.teamName(m.teamBId):this.teamName(m.teamAId))+' phát đầu.','ok');
};
const baseUndo=App.undo?.bind(App);
if(baseUndo)App.undo=async function(){
 const current=this.state.activeMatches?.[this.currentCourt];if(!current)return U.toast('Chưa nạp trận để Undo.','err');const m=this.state.matches?.[current?.matchId],key=current?.formatProfile||m?.formatProfile;if(!profileFor(key))return baseUndo();
 const s=clone(current);if(!s.history?.length)return U.toast('Không có bước để Undo','info');const prev=s.history.pop();
 s.sets=clone(prev.sets);s.serverSide=prev.serverSide;s.serverPlayer=prev.serverPlayer;s.positions=clone(prev.positions);s.sideSwapped=!!prev.sideSwapped;s.lastScoringSide=prev.lastScoringSide||'';s.finished=!!prev.finished;if(prev.winnerSide)s.winnerSide=prev.winnerSide;else delete s.winnerSide;
 s.updatedAt=Date.now();const eventId=U.id('evt'),event={id:eventId,type:'UNDO',payload:{matchId:s.matchId,serverSide:s.serverSide,serverPlayer:s.serverPlayer,restoredSet:s.sets?.[s.setIndex],restoredPositions:s.positions},uid:T.Auth?.user?.uid||'',at:s.updatedAt,sport:S.key};await T.Data.queueMulti({[T.Data.path('activeMatches/'+this.currentCourt)]:s,[T.Data.path('events/'+this.currentCourt+'/'+eventId)]:event},{type:'UNDO_H163'});this.state.activeMatches[this.currentCourt]=s;this.renderOfficial();
};
const RESULT_FIELDS=['winnerId','finishedAt','startedAt','liveSetIndex','setIndex','openingServers','serviceRotation','serviceLedger','serviceState','openingServerSelected','openingServerSetIndex','openingServerSideSet1','openingServerPlayerSet1','serverRotation','sideSwapped','manualResult','manualResultBy','actualFinishedAt','actualFinishedDate','actualFinishedTime','actualFinishedTimezoneOffset','actualFinishedBy','actualFinishSource','retiredTeamId','retiredAt','walkoverTeamId','walkoverReason','walkoverAt','disqualifiedTeamId','disqualifiedAt','cancelReason','withdrawnTeamId','withdrawnTeamIds','withdrawalOriginalStatus','withdrawalAppliedAt','withdrawalPolicy','resultReason','resultBy'];
function hasResultEvidence(m){return !!m&&((Array.isArray(m.sets)&&m.sets.length>0)||RESULT_FIELDS.some(k=>m[k]!==undefined&&m[k]!==null&&m[k]!=='')||['LIVE','SUSPENDED','FINISHED','WALKOVER','RETIRED','DISQUALIFIED'].includes(norm(m.status)))}
async function resetMatchResult(matchId,{source='ADMIN_RESULT_RESET_H163'}={}){
 if(T.Auth?.role?.()!=='ADMIN')return U.toast('Chỉ ADMIN được xóa kết quả trận.','err');
 const cached=App.state.matches?.[matchId];if(!cached)return U.toast('Không tìm thấy trận.','err');
 if(!T.Data?.connected||!T.Data?.db)return U.toast('Reset kết quả cần Firebase CONNECTED để ghi và xác minh.','err');
 try{
  await T.Data.flushQueue?.();
  const [m,activeDb,courtsDb,teamsDb]=await Promise.all([T.Data.read('matches/'+matchId),readAllPages('activeMatches'),T.Data.read('courts'),readAllPages('teams')]);
  const match=m||cached;if(!match)return U.toast('Không tìm thấy trận trên Firebase.','err');
  if(teamsDb?.[match.teamAId]?.withdrawn||teamsDb?.[match.teamBId]?.withdrawn)return U.toast('Trận có đội đã bỏ cuộc: hãy dùng chính sách bỏ cuộc, không reset kết quả trực tiếp.','err');
  const before=clone(match),hits=Object.entries(activeDb||{}).filter(([,session])=>session?.matchId===matchId),matchCourtId=match.courtId;
  if(matchCourtId&&courtsDb?.[matchCourtId]?.activeMatchId===matchId&&!hits.some(([courtId])=>courtId===matchCourtId))hits.push([matchCourtId,{matchId,started:true}]);
  if(!await U.confirmDanger('Xóa tỷ số & kết quả trận',`${match.code||matchId}: xóa toàn bộ set, đội thắng, thời gian bắt đầu/kết thúc và phiên chấm điểm treo. Ngày/giờ/sân đã xếp và format vẫn được giữ. Trận về CHƯA THI ĐẤU.`,'XÓA TỶ SỐ'))return null;
  const [matchNow,activeNow,courtsNow,teamsNow]=await Promise.all([T.Data.read('matches/'+matchId),readAllPages('activeMatches'),T.Data.read('courts'),readAllPages('teams')]);
  const same=(x,y,fields)=>fields.every(k=>JSON.stringify(x?.[k]??null)===JSON.stringify(y?.[k]??null));
  const sameMap=(x,y,fields)=>{const xk=Object.keys(x||{}).sort(),yk=Object.keys(y||{}).sort();return xk.join('|')===yk.join('|')&&xk.every(k=>same(x[k],y[k],fields))};
  const teamIds=[match.teamAId,match.teamBId].filter(Boolean);
  if(!same(match,matchNow,['status','updatedAt','sets','winnerId','startedAt','finishedAt','formatProfile','date','time','courtId'])||!sameMap(activeDb||{},activeNow||{},['matchId','started','updatedAt','sets','setIndex'])||!sameMap(courtsDb||{},courtsNow||{},['status','activeMatchId','updatedAt'])||teamIds.some(teamId=>!same(teamsDb?.[teamId],teamsNow?.[teamId],['withdrawn','updatedAt'])))throw new Error('Trận, phiên trọng tài, sân hoặc trạng thái đội đã thay đổi trong lúc xác nhận. Không reset để tránh ghi đè dữ liệu mới.');
  const now=Date.now(),after={...clone(match),status:'SCHEDULED',sets:[],updatedAt:now,resultResetAt:now,resultResetBy:T.Auth?.user?.uid||'local',resultResetVersion:VERSION};
  RESULT_FIELDS.forEach(k=>delete after[k]);
  const updates={},courtKey=matchCourtId||'general',eventId=U.id('evt');
  updates[T.Data.path('matches/'+matchId)]=after;
  updates[T.Data.path('events/'+courtKey+'/'+eventId)]={id:eventId,type:'ADMIN_RESULT_RESET',payload:{matchId,source,before:{status:match.status,winnerId:match.winnerId,sets:match.sets||[]},afterStatus:'SCHEDULED',preserved:{date:match.date||'',time:match.time||'',courtId:match.courtId||'',formatProfile:match.formatProfile||''}},uid:T.Auth?.user?.uid||'',at:now,sport:S.key};
  for(const [courtId] of hits){updates[T.Data.path('activeMatches/'+courtId)]=null;const court=courtsDb?.[courtId]||App.state.courts?.[courtId];if(court)updates[T.Data.path('courts/'+courtId)]={...court,status:'AVAILABLE',activeMatchId:'',updatedAt:now};}
  if(T.idb?.all&&T.idb?.del){
   const matchPath=T.Data.path('matches/'+matchId),activePrefix=T.Data.path('activeMatches').replace(/\/?$/,'/'),courtPrefix=T.Data.path('courts').replace(/\/?$/,'/');
   const queued=await T.idb.all('queue');
   for(const item of queued){const touches=Object.entries(item?.updates||{}).some(([path,value])=>path===matchPath||(path.startsWith(activePrefix)&&value?.matchId===matchId)||(path.startsWith(courtPrefix)&&value?.activeMatchId===matchId));if(touches)await T.idb.del('queue',item.id)}
  }
  await T.Data.queueMulti(updates,{type:'ADMIN_RESULT_RESET_H163'});
  const [verified,activeAfter,courtsAfter]=await Promise.all([T.Data.read('matches/'+matchId),readAllPages('activeMatches'),T.Data.read('courts')]);
  const badSets=Array.isArray(verified?.sets)?verified.sets.length>0:!!verified?.sets,badOutcome=RESULT_FIELDS.some(k=>verified?.[k]!==undefined&&verified?.[k]!==null&&verified?.[k]!=='');
  if(!verified||norm(verified.status)!=='SCHEDULED'||badSets||badOutcome)throw new Error('Firebase chưa xác nhận đã xóa sạch kết quả.');
  if(Object.values(activeAfter||{}).some(session=>session?.matchId===matchId)||Object.values(courtsAfter||{}).some(court=>court?.activeMatchId===matchId))throw new Error('Firebase chưa xác nhận đã giải phóng toàn bộ phiên chấm và sân.');
  const sessionChecks=await Promise.all(hits.map(async([courtId])=>({courtId,session:await T.Data.read('activeMatches/'+courtId),court:await T.Data.read('courts/'+courtId)})));
  if(sessionChecks.some(x=>x.session?.matchId===matchId||x.court?.activeMatchId===matchId||x.court&&String(x.court.status||'').toUpperCase()!=='AVAILABLE'))throw new Error('Firebase chưa xác nhận đã giải phóng phiên chấm và sân.');
  App.state.matches[matchId]=verified;App.state.activeMatches=activeAfter||{};App.state.courts={...(courtsAfter||{})};
  const auditOk=await auditSafely('ADMIN_RESULT_RESET','match',matchId,before,{...verified,source});
  App.renderAll?.();App.renderMatches?.();U.toast('Đã reset kết quả trên Firebase; lịch và sân được giữ nguyên.'+(auditOk?'':' · Audit phụ chưa ghi.'),auditOk?'ok':'warn');return verified;
 }catch(error){console.error('H163 admin reset failed',error);U.toast('Không reset được kết quả: '+(error?.message||error),'err');return null}
}
App.resetMatchResult=resetMatchResult;
const baseReset=App.resetScore?.bind(App);
if(baseReset)App.resetScore=async function(){
 const current=this.state.activeMatches?.[this.currentCourt];if(!current)return U.toast('Chưa nạp trận để reset.','err');const m=this.state.matches?.[current?.matchId],key=current?.formatProfile||m?.formatProfile;if(!profileFor(key))return baseReset();
 const s=clone(current),idx=Number(s.setIndex)||0,opening=s.openingServers?.[String(idx)];if(T.Auth?.role?.()==='ADMIN'){const scope=window.prompt('Phạm vi reset:\\n1 = Set hiện tại về 0–0\\n2 = Xóa kết quả toàn trận, giữ nguyên ngày/giờ/sân','1');if(scope==='2')return resetMatchResult(s.matchId,{source:'ADMIN_RESET_SCOPE_H163'});if(scope!=='1')return}if(!opening)return U.toast('Không có mốc người phát đầu của set để reset an toàn.','err');
 if(!await U.confirmDanger('Reset set hiện tại','Đưa set '+(idx+1)+' về 0–0 và khôi phục đúng người phát đầu đã ghi sổ.','RESET SET'))return;
 const beforeScore=clone(s.sets[idx]);s.sets[idx]={a:0,b:0,finished:false};s.lastScoringSide='';s.serverSide=opening.side;s.serverPlayer=opening.player;s.positions=clone(opening.positions||s.positions);s.sideSwapped=!!opening.sideSwapped;s.history=[];s.finished=false;delete s.winnerSide;s.updatedAt=Date.now();const eventId=U.id('evt'),event={id:eventId,type:'RESET_SET',payload:{matchId:s.matchId,setIndex:idx,beforeScore,afterScore:s.sets[idx],openingServer:opening},uid:T.Auth?.user?.uid||'',at:s.updatedAt,sport:S.key};
 await T.Data.queueMulti({[T.Data.path('activeMatches/'+this.currentCourt)]:s,[T.Data.path('events/'+this.currentCourt+'/'+eventId)]:event},{type:'RESET_SET_H163'});this.state.activeMatches[this.currentCourt]=s;this.renderOfficial();
};
const baseSetMatchStatus=App.setMatchStatus?.bind(App);
async function setManualOutcome(app,id,status){
 if(!T.Data?.connected||!T.Data?.db)return U.toast('Xử kết quả WO/RETIRED cần Firebase CONNECTED để lưu an toàn.','err');
 const [latestMatch,latestActive,latestCourts]=await Promise.all([T.Data.read('matches/'+id),readAllPages('activeMatches'),T.Data.read('courts')]);
 const m=latestMatch||app.state.matches?.[id];if(!m)return U.toast('Không tìm thấy trận.','err');if(norm(m.status)==='CANCELLED')return U.toast('Trận đã hủy; không thể xử WO/RETIRED/DISQUALIFIED trực tiếp.','err');
 app.state.matches[id]=m;app.state.activeMatches={...(app.state.activeMatches||{}),...(latestActive||{})};app.state.courts={...(app.state.courts||{}),...(latestCourts||{})};
 const activeEntry=Object.entries(latestActive||{}).find(([,session])=>session?.matchId===id),session=activeEntry?.[1],activeCourtId=activeEntry?.[0]||m.courtId||'general',hasActiveCourt=!!activeEntry||latestCourts?.[activeCourtId]?.activeMatchId===id,started=!!(m.startedAt||session?.started||hasActiveCourt||['LIVE','SUSPENDED'].includes(norm(m.status)));
 if(status==='WALKOVER'&&started)return U.toast('Trận đã bắt đầu. Hãy dùng RETIRED để bảo toàn tỷ số hiện tại.','err');
 if(status==='RETIRED'&&!started)return U.toast('Trận chưa bắt đầu. Hãy dùng WALKOVER hoặc chính sách bỏ cuộc.','err');
 const side=String(window.prompt('Bên thắng? Nhập A hoặc B','A')||'').trim().toUpperCase();if(!['A','B'].includes(side))return app.renderMatches?.();
 const winnerId=side==='B'?m.teamBId:m.teamAId,loserId=side==='B'?m.teamAId:m.teamBId,now=Date.now();
 if(!await U.confirmDanger(status==='WALKOVER'?'Xác nhận xử thắng WO':status==='RETIRED'?'Xác nhận trận bỏ cuộc':'Xác nhận xử thua',m.code||id,'XÁC NHẬN'))return null;
 const courtKey=activeCourtId,[matchNow,activeNow,courtNow]=await Promise.all([T.Data.read('matches/'+id),T.Data.read('activeMatches/'+courtKey),T.Data.read('courts/'+courtKey)]);
 const same=(a,b,fields)=>fields.every(k=>JSON.stringify(a?.[k]??null)===JSON.stringify(b?.[k]??null));
 if(!same(m,matchNow,['status','updatedAt','sets','startedAt','winnerId'])||(activeEntry&&!same(session,activeNow,['matchId','started','sets','setIndex','updatedAt']))||(!activeEntry&&activeNow?.matchId===id)||(hasActiveCourt&&!same(latestCourts?.[activeCourtId],courtNow,['status','activeMatchId','updatedAt'])))throw new Error('Trận hoặc phiên trọng tài đã thay đổi trong lúc xác nhận. Không ghi đè kết quả mới.');
 let sets=clone(session?.sets||m.sets||[]);
 if(status==='WALKOVER')sets=[{a:side==='A'?11:0,b:side==='B'?11:0,finished:true,walkover:true},{a:side==='A'?11:0,b:side==='B'?11:0,finished:true,walkover:true}];
 const after={...m,status,winnerId,sets,finishedAt:now,updatedAt:now};
 if(status==='WALKOVER'){for(const field of ['openingServers','serviceRotation','serviceLedger','serviceState','openingServerSelected','openingServerSetIndex','openingServerSideSet1','openingServerPlayerSet1','serverRotation','sideSwapped','setIndex','liveSetIndex'])delete after[field]}
 if(['RETIRED','DISQUALIFIED'].includes(status)){const ledger=session?.openingServers||m.openingServers,rotation=session?.serviceRotation||m.serviceRotation;if(ledger)after.openingServers=clone(ledger);if(rotation)after.serviceRotation=clone(rotation)}
 if(status==='WALKOVER'){after.walkoverTeamId=winnerId;after.walkoverAt=now;after.walkoverReason=String(window.prompt('Lý do WO (có thể để trống)','')||'').trim();delete after.retiredTeamId;delete after.retiredAt;delete after.disqualifiedTeamId;delete after.disqualifiedAt}
 if(status==='RETIRED'){after.retiredTeamId=loserId;after.retiredAt=now;after.liveSetIndex=session?.setIndex??m.liveSetIndex;delete after.walkoverTeamId;delete after.walkoverReason;delete after.walkoverAt;delete after.disqualifiedTeamId;delete after.disqualifiedAt}
 if(status==='DISQUALIFIED'){after.disqualifiedTeamId=loserId;after.disqualifiedAt=now;after.liveSetIndex=session?.setIndex??m.liveSetIndex;delete after.walkoverTeamId;delete after.walkoverReason;delete after.walkoverAt;delete after.retiredTeamId;delete after.retiredAt}
 const updates={},eventId=U.id('evt'),courtId=activeCourtId;updates[T.Data.path('matches/'+id)]=after;updates[T.Data.path('events/'+courtId+'/'+eventId)]={id:eventId,type:status,payload:{matchId:id,winnerId,loserId,sets,formatProfile:m.formatProfile||''},uid:T.Auth?.user?.uid||'',at:now,sport:S.key};
 if(hasActiveCourt){updates[T.Data.path('activeMatches/'+courtId)]=null;const court=latestCourts?.[courtId]||app.state.courts?.[courtId];if(court)updates[T.Data.path('courts/'+courtId)]={...court,status:'AVAILABLE',activeMatchId:'',updatedAt:now}}
 await T.Data.queueMulti(updates,{type:status+'_RESULT_H163'});
 const [savedMatch,activeAfter,courtAfter]=await Promise.all([T.Data.read('matches/'+id),T.Data.read('activeMatches/'+courtId),T.Data.read('courts/'+courtId)]);
 if(norm(savedMatch?.status)!==status||savedMatch?.winnerId!==winnerId||JSON.stringify(savedMatch?.sets||[])!==JSON.stringify(sets)||(activeAfter?.matchId===id)||(hasActiveCourt&&((courtAfter?.activeMatchId===id)||norm(courtAfter?.status)!=='AVAILABLE')))throw new Error('Firebase chưa xác nhận kết quả '+status+' và giải phóng sân/phiên trọng tài.');
 app.state.matches[id]=savedMatch;if(hasActiveCourt){app.state.activeMatches[courtId]=activeAfter||null;if(courtAfter)app.state.courts[courtId]=courtAfter}
 let auditOk=true;try{await T.Data.audit(status+'_RESULT','match',id,m,savedMatch)}catch(error){auditOk=false;console.warn('Manual badminton outcome audit write failed',error)}
 app.renderAll?.();app.renderMatches?.();app.renderStandings?.();
 U.toast((status==='WALKOVER'?'Đã lưu WO 2–0, mỗi set 11–0.':status==='RETIRED'?'Đã lưu RETIRED và giữ nguyên tỷ số các set.':'Đã lưu DISQUALIFIED với đội thắng được chỉ định.')+(auditOk?'':' Audit phụ chưa ghi được.'),auditOk?'ok':'warn');return savedMatch;
}
if(baseSetMatchStatus)App.setMatchStatus=async function(id,status){
 const m=this.state.matches?.[id],key=norm(status);
 if(m&&key==='SCHEDULED'&&hasResultEvidence(m))return resetMatchResult(id,{source:'ADMIN_STATUS_TO_UNPLAYED_H163'});
 if(m&&key==='FINISHED'){const wins=(m.sets||[]).reduce((out,x)=>{if(x?.finished){if(num(x.a)>num(x.b))out.a++;else if(num(x.b)>num(x.a))out.b++}return out},{a:0,b:0});if(Math.max(wins.a,wins.b)<2)return U.toast('Chưa có đội thắng đủ 2 set. Nếu bỏ cuộc hãy chọn RETIRED; nếu không có mặt hãy chọn WALKOVER.','err')}
 if(m&&['WALKOVER','RETIRED','DISQUALIFIED'].includes(key))return setManualOutcome(this,id,key);
 return baseSetMatchStatus(id,status);
};
const baseEndMatch=App.endMatch?.bind(App);
if(baseEndMatch)App.endMatch=async function(...args){
 const session=this.state.activeMatches?.[this.currentCourt],match=this.state.matches?.[session?.matchId],key=session?.formatProfile||match?.formatProfile;let expectedWinner=null;
 if(!match||!session||!profileFor(key))return baseEndMatch(...args);
 {
  const wins=session.sets.reduce((out,x)=>{if(x.finished){if(num(x.a)>num(x.b))out.a++;else if(num(x.b)>num(x.a))out.b++}return out},{a:0,b:0});
  if(!((wins.a===2&&wins.b<2)||(wins.b===2&&wins.a<2)))return U.toast('Chưa có đúng một đội thắng đủ 2 set. Không thể chốt FINISHED; nếu bỏ cuộc hãy dùng chính sách bỏ cuộc.','err');
  expectedWinner=this.setWinnerId({...match,sets:session.sets});if(!expectedWinner)return U.toast('Không xác định được đội thắng hợp lệ từ các set.','err');
  this.state.matches[match.id]={...match,formatProfile:key,setIndex:session.setIndex,openingServers:clone(session.openingServers||{}),openingServerSideSet1:session.openingServerSideSet1,openingServerPlayerSet1:session.openingServerPlayerSet1,serverSide:session.serverSide,serverPlayer:session.serverPlayer,positions:clone(session.positions),sideSwapped:session.sideSwapped};
 }
 let finishResult,finishError=null;try{finishResult=await baseEndMatch(...args)}catch(error){finishError=error}
 try{
  const [savedMatch,activeAfter,courtsAfter]=await Promise.all([T.Data.read('matches/'+match.id),T.Data.read('activeMatches/'+this.currentCourt),T.Data.read('courts/'+this.currentCourt)]);
  if(norm(savedMatch?.status)!=='FINISHED'&&!finishError)return null;
  if(norm(savedMatch?.status)!=='FINISHED'||!savedMatch?.winnerId||savedMatch.winnerId!==expectedWinner||!Array.isArray(savedMatch.sets)||savedMatch.sets.length<2||activeAfter?.matchId===match.id||courtsAfter?.activeMatchId===match.id||courtsAfter&&norm(courtsAfter.status)!=='AVAILABLE')throw new Error('Firebase chưa xác nhận kết quả FINISHED và giải phóng phiên trọng tài/sân.');
  this.state.matches[match.id]=savedMatch;this.state.activeMatches[this.currentCourt]=activeAfter||null;if(courtsAfter)this.state.courts[this.currentCourt]=courtsAfter;this.renderOfficial();
  if(finishError)U.toast('Kết quả đã lưu FINISHED; Audit phụ gặp lỗi: '+(finishError.message||finishError),'warn');
  return finishResult;
 }catch(error){U.toast('Không xác minh được kết quả sau khi kết thúc trận: '+(error.message||error),'err');if(finishError)throw finishError;return null}
};
const baseRenderOfficial=App.renderOfficial?.bind(App);
if(baseRenderOfficial)App.renderOfficial=function(...args){
 const out=baseRenderOfficial(...args),s=this.state.activeMatches?.[this.currentCourt],m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile||'',p=profileFor(key);
 const box=document.getElementById('umpire-board');if(box){if(S.key==='badminton'&&s&&m&&!s.started&&!m.startedAt&&!hasResultEvidence(m)&&norm(m.status)!=='CANCELLED'){if(['ADMIN','BTC'].includes(T.Auth?.role?.()))renderFormatAssignmentPanel(this,s,m,box);else{const start=document.getElementById('umpire-start');if(start)start.disabled=true;let warning=box.querySelector('#tk163-legacy-format-warning');if(!warning){warning=document.createElement('p');warning.id='tk163-legacy-format-warning';warning.className='muted';warning.style.textAlign='center';box.appendChild(warning)}warning.textContent='Trận chưa có format riêng. Vui lòng liên hệ ADMIN/BTC gán format trước khi trọng tài bắt đầu.'}}if(S.key==='badminton'&&!p&&(s?.started||m?.startedAt)){let warning=box.querySelector('#tk163-legacy-format-warning');if(!warning){warning=document.createElement('p');warning.id='tk163-legacy-format-warning';warning.className='muted';warning.style.textAlign='center';box.appendChild(warning)}warning.textContent='Trận cũ đang chạy nhưng chưa lưu format riêng · tiếp tục theo luật legacy; không thể tự đoán format hoặc người phát đầu.'}if(p&&s&&m){ensureServiceState(s,m);renderServicePanel(this,s,m,key,p);let note=box.querySelector('#tk163-format-note');if(!note){note=document.createElement('p');note.id='tk163-format-note';note.className='muted';note.style.textAlign='center';box.appendChild(note)}const set=s?.sets?.[s?.setIndex];note.textContent=p.label+(set?.sideSwapped?' · ĐÃ ĐỔI SÂN — hai bên đổi vị trí, điểm giữ nguyên':' · Đổi sân khi một bên đạt '+p.switchAt[s?.setIndex||0]+' điểm')}}
 return out;
};
App.saveRules=async function(e){
 e.preventDefault();const f=new FormData(e.target),oldConfig=this.state.config||{},oldRules={...(oldConfig.rules||{})},nextRules={...oldRules};
 for(const [k,v] of f.entries())if(!['title','location','rulesLocked','badmintonFormatProfile'].includes(k)&&v!==''&&!Number.isNaN(Number(v)))nextRules[k]=Number(v);
 const format=document.getElementById('tk163-default-format')?.value||oldConfig.badmintonFormatProfile||'';
 const rulesChanged=JSON.stringify(oldRules)!==JSON.stringify(nextRules),formatChanged=format!==oldConfig.badmintonFormatProfile;
 const started=Object.values(this.state.matches||{}).some(m=>m?.startedAt||['LIVE','FINISHED','WALKOVER','RETIRED','DISQUALIFIED'].includes(norm(m?.status)))||Object.values(this.state.activeMatches||{}).some(session=>session?.started||session?.startedAt||session?.finished||(session?.sets||[]).some(set=>set?.finished||num(set?.a)>0||num(set?.b)>0));
 const lockWas=!!oldConfig.rulesLocked,lockNow=!!document.getElementById('rules-lock')?.checked;
 if(!profileFor(format)&&!(started&&lockWas&&!oldConfig.badmintonFormatProfile))return U.toast('Chọn một trong ba format cầu lông mặc định trước khi lưu cấu hình.','err');
 if(started&&(lockWas||lockNow)&&(rulesChanged||formatChanged))return U.toast('Luật và format đã khóa sau khi có trận bắt đầu. Muốn thay đổi phải mở khóa riêng trước; không đổi luật giữa giải.','err');
 const after={...oldConfig,title:f.get('title').trim()||S.title,location:f.get('location').trim(),rules:nextRules,rulesLocked:lockNow,badmintonFormatProfile:format,updatedAt:Date.now()};
 await T.Data.queueSet('config',after,{type:'CONFIG'});const auditOk=await auditSafely('UPDATE','config',S.key,oldConfig,after);this.state.config=after;if(!auditOk)U.toast('Cài đặt đã lưu nhưng Audit phụ chưa ghi được.','warn');
 const matchSelect=document.getElementById('tk163-match-format');if(matchSelect&&!matchSelect.disabled)matchSelect.value=format;
 U.toast('Đã lưu luật và format cầu lông mặc định.'+(auditOk?'':' · Audit phụ chưa ghi.'),auditOk?'ok':'warn');
};
const baseBuildPlan=App.buildSchedulePlan?.bind(App);
if(baseBuildPlan)App.buildSchedulePlan=function(){
 const original=this.state.matches||{},activeIds=new Set(Object.values(this.state.activeMatches||{}).filter(Boolean).map(session=>String(session.matchId||'')));
 const filtered=Object.fromEntries(Object.entries(original).filter(([id,m])=>norm(m?.status)!=='CANCELLED'&&!hasResultEvidence(m)&&!activeIds.has(String(m?.id||id))));
 this.state.matches=filtered;try{return baseBuildPlan()}finally{this.state.matches=original}
};
const baseAutoSchedule=App.autoSchedule?.bind(App);
if(baseAutoSchedule)App.autoSchedule=async function(){
 if(!T.Data?.connected)return U.toast('Firebase chưa kết nối; không áp dụng lịch offline.','err');
 await T.Data.flushQueue?.();
 const keys=['teams','matches','courts','activeMatches','config'],values=await Promise.all([readAllPages('teams'),readAllPages('matches'),T.Data.read('courts'),readAllPages('activeMatches'),T.Data.read('config')]);
 const prior=Object.fromEntries(keys.map((k,i)=>[k,this.state[k]])),snapshot=Object.fromEntries(keys.map((k,i)=>[k,values[i]||prior[k]]));let committedMatches={};
 try{
  Object.assign(this.state,snapshot);
  const plan=this.buildSchedulePlan();this.renderSchedulePreview(plan);if(!plan.plan.length)return U.toast('Không có lịch cần xếp.','info');
  if(!await U.confirmDanger('Áp dụng Smart Scheduler',`Cập nhật ${plan.plan.length} trận; ${plan.unplaced.length} chưa xếp. Trận đã hủy, đang thi đấu hoặc đã có kết quả được bảo vệ.`,'XẾP LỊCH'))return;
  const [latestMatches,latestTeams,latestCourts,latestActive,latestConfig]=await Promise.all([readAllPages('matches'),readAllPages('teams'),T.Data.read('courts'),T.Data.read('activeMatches'),T.Data.read('config')]);
  const sameMap=(a,b,fields)=>{const ak=Object.keys(a||{}).sort(),bk=Object.keys(b||{}).sort();if(ak.join('|')!==bk.join('|'))return false;return ak.every(id=>fields.every(k=>JSON.stringify(a[id]?.[k]??null)===JSON.stringify(b[id]?.[k]??null)))};
  const originalMatches=snapshot.matches||{},originalTeams=snapshot.teams||{},originalCourts=snapshot.courts||{},originalActive=snapshot.activeMatches||{};
  if(!sameMap(originalMatches,latestMatches,['status','date','time','courtId','teamAId','teamBId','category','stage','updatedAt','startedAt','finishedAt','winnerId','formatProfile','sets'])||!sameMap(originalTeams,latestTeams,['name','p1','p2','category','withdrawn','updatedAt'])||!sameMap(originalCourts,latestCourts||{},['name','status','activeMatchId','updatedAt'])||!sameMap(originalActive,latestActive||{},['matchId','started','updatedAt','setIndex','sets','finished','winnerSide','serverSide','serverPlayer'])||JSON.stringify({scheduler:snapshot.config?.scheduler||{},rules:snapshot.config?.rules||{},badmintonFormatProfile:snapshot.config?.badmintonFormatProfile||'',rulesLocked:!!snapshot.config?.rulesLocked})!==JSON.stringify({scheduler:latestConfig?.scheduler||{},rules:latestConfig?.rules||{},badmintonFormatProfile:latestConfig?.badmintonFormatProfile||'',rulesLocked:!!latestConfig?.rulesLocked}))throw new Error('Dữ liệu lịch, đội, sân hoặc cấu hình đã thay đổi sau preview. Hãy tải lại và tạo preview mới.');
  const updates={};plan.plan.forEach(x=>updates[T.Data.path('matches/'+x.after.id)]=x.after);
  await T.Data.queueMulti(updates,{type:'SMART_SCHEDULE'});
  const savedRows=await Promise.all(plan.plan.map(x=>T.Data.read('matches/'+x.after.id))),saved=Object.fromEntries(plan.plan.map((x,i)=>[x.after.id,savedRows[i]])),failed=plan.plan.filter(x=>{const m=saved[x.after.id];return !m||m.date!==x.after.date||m.time!==x.after.time||m.courtId!==x.after.courtId||m.status!=='SCHEDULED'});
  if(failed.length)throw new Error('Firebase chưa xác nhận đủ lịch đã xếp: '+failed.map(x=>x.after.code).join(', '));
  committedMatches=saved;
  const auditOk=await auditSafely('SMART_SCHEDULE','schedule','bulk',null,{count:plan.plan.length,unplaced:plan.unplaced.length,input:plan.input,verified:true});if(!auditOk)U.toast('Lịch đã lưu và xác minh; Audit phụ chưa ghi được.','warn');
  U.toast('Đã lưu và xác minh '+plan.plan.length+' lịch trên Firebase.'+(auditOk?'':' · Audit phụ chưa ghi.'),auditOk?'ok':'warn');
 }catch(e){U.toast(e?.message||String(e),'err')}
 finally{Object.assign(this.state,prior);if(Object.keys(committedMatches).length)this.state.matches={...(prior.matches||{}),...committedMatches};this.renderScheduler?.();this.renderMatches?.()}
};
const baseExecuteDelete=App.executeDelete?.bind(App);
if(baseExecuteDelete)App.executeDelete=async function(){
 if(!T.Data?.connected)return U.toast('Firebase chưa kết nối; không xóa lịch offline.','err');
 await T.Data.flushQueue?.();
 const [matches,activeMatches,courts]=await Promise.all([readAllPages('matches'),readAllPages('activeMatches'),T.Data.read('courts')]);
 this.state.matches=matches||{};this.state.activeMatches=activeMatches||{};this.state.courts={...(courts||{})};
 try{
  const p=this.previewDelete(false);if(!p?.deletable?.length)return U.toast('Không có lịch phù hợp để xóa.','info');
  const deleteIds=new Set(p.deletable.map(m=>m.id)),backup={type:'TOPKEY_SCHEDULE_DELETE_BACKUP',sport:S.key,version:T.VERSION,exportedAt:new Date().toISOString(),scope:p,matches:p.deletable,activeMatches:Object.fromEntries(Object.entries(this.state.activeMatches||{}).filter(([,session])=>session&&deleteIds.has(session.matchId))),courts:Object.fromEntries(Object.entries(this.state.courts||{}).filter(([id])=>Object.keys(this.state.activeMatches||{}).some(courtId=>courtId===id&&deleteIds.has(this.state.activeMatches[courtId]?.matchId))))};
  U.download(`Topkey_${S.key}_Backup_Lich_${this.localDate()}.json`,new Blob([JSON.stringify(backup,null,2)],{type:'application/json'}));
  const phrase=p.allow&&p.protectedMatches.length?'XÓA CẢ KẾT QUẢ':'XÓA LỊCH';
  if(!await U.confirmDanger('Xóa lịch an toàn',`Xóa ${p.deletable.length}; giữ ${p.skipped.length}. Backup JSON đã được tạo.`,phrase))return;
  const ids=p.deletable.map(m=>m.id),latestMatches=await readAllPages('matches'),latestActive=await readAllPages('activeMatches'),latestCourts=await T.Data.read('courts')||{};
  const same=(a,b,fields)=>fields.every(k=>JSON.stringify(a?.[k]??null)===JSON.stringify(b?.[k]??null)),sameMap=(a,b,fields)=>{const ak=Object.keys(a||{}).sort(),bk=Object.keys(b||{}).sort();return ak.join('|')===bk.join('|')&&ak.every(id=>same(a[id],b[id],fields))};
  for(const m of p.candidates){const fresh=latestMatches?.[m.id];if(!fresh||!same(m,fresh,['status','date','time','courtId','startedAt','sets','winnerId','updatedAt','teamAId','teamBId','category','stage','tournamentId']))throw new Error('Trận '+(m.code||m.id)+' đã thay đổi sau preview. Không xóa; hãy tải lại và xem preview mới.')}
  if(!sameMap(activeMatches||{},latestActive||{},['matchId','started','updatedAt'])||!sameMap(courts||{},latestCourts||{},['status','activeMatchId','updatedAt']))throw new Error('Có phiên trọng tài hoặc trạng thái sân thay đổi sau preview. Không xóa lịch.');
  const updates={};ids.forEach(id=>updates[T.Data.path('matches/'+id)]=null);
  Object.entries(latestActive||{}).forEach(([courtId,session])=>{if(session&&ids.includes(session.matchId)){updates[T.Data.path('activeMatches/'+courtId)]=null;const court=latestCourts?.[courtId];if(court)updates[T.Data.path('courts/'+courtId)]={...court,status:'AVAILABLE',activeMatchId:'',updatedAt:Date.now()}}});
  await T.Data.queueMulti(updates,{type:'DELETE_SCHEDULE_H163'});
  const removed=await Promise.all(ids.map(id=>T.Data.read('matches/'+id))),activeAfter=await readAllPages('activeMatches'),courtsAfter=await T.Data.read('courts')||{};
  if(removed.some(Boolean)||Object.values(activeAfter||{}).some(x=>x&&ids.includes(x.matchId))||Object.values(courtsAfter).some(c=>c?.activeMatchId&&ids.includes(c.activeMatchId)))throw new Error('Firebase chưa xác nhận xóa sạch lịch/phiên trọng tài.');
  const auditOk=await auditSafely('DELETE_SCHEDULE','schedule','bulk',null,{ids,verified:true,backupCreated:true});
  this.state.matches={...latestMatches};ids.forEach(id=>delete this.state.matches[id]);this.state.activeMatches=activeAfter||{};this.state.courts={...this.state.courts,...courtsAfter};
  document.getElementById('schedule-delete-modal')?.classList.add('hidden');this.renderScheduler?.();this.renderMatches?.();U.toast('Đã xóa và xác minh '+ids.length+' lịch; backup JSON đã được tạo.'+(auditOk?'':' · Audit phụ chưa ghi.'),auditOk?'ok':'warn');
 }catch(error){U.toast(error?.message||String(error),'err')}
 finally{try{this.state.matches=await readAllPages('matches');this.state.activeMatches=await readAllPages('activeMatches');this.state.courts={...this.state.courts,...(await T.Data.read('courts')||{})}}catch(e){console.warn('Schedule delete readback refresh failed',e)}}
};
function withdrawalTransition(m,withdrawnId,mode,bothWithdrawn=false,isActive=false){
 const status=norm(m?.status),other=String(m?.teamAId)===String(withdrawnId)?m?.teamBId:m?.teamAId;
 if(mode==='CANCEL_ALL'||bothWithdrawn)return {...m,status:'CANCELLED',winnerId:'',withdrawalOriginalStatus:m.withdrawalOriginalStatus||status,withdrawalAppliedAt:Date.now(),withdrawalPolicy:mode,withdrawnTeamId:withdrawnId};
 if(['FINISHED','WALKOVER','RETIRED','DISQUALIFIED','CANCELLED'].includes(status))return null;
 if(isActive||['LIVE','SUSPENDED','INTERVAL','WARM_UP'].includes(status))return {...m,status:'RETIRED',winnerId:other||'',retiredTeamId:withdrawnId,withdrawalOriginalStatus:m.withdrawalOriginalStatus||status,withdrawalAppliedAt:Date.now(),withdrawalPolicy:mode,withdrawnTeamId:withdrawnId};
 if(mode==='KEEP_PLAYED_WO'){
  const withdrawnIsA=String(m.teamAId)===String(withdrawnId),sets=withdrawnIsA?[{a:0,b:11,finished:true},{a:0,b:11,finished:true}]:[{a:11,b:0,finished:true},{a:11,b:0,finished:true}];
  return {...m,status:'WALKOVER',winnerId:other||'',walkoverTeamId:withdrawnId,sets,finishedAt:Date.now(),withdrawalOriginalStatus:m.withdrawalOriginalStatus||status,withdrawalAppliedAt:Date.now(),withdrawalPolicy:mode,withdrawnTeamId:withdrawnId};
 }
 return {...m,status:'CANCELLED',winnerId:'',withdrawalOriginalStatus:m.withdrawalOriginalStatus||status,withdrawalAppliedAt:Date.now(),withdrawalPolicy:mode,withdrawnTeamId:withdrawnId};
}
async function applyWithdrawals(app,ids,mode){
 if(!T.Data?.connected||!T.Data?.db)throw new Error('Firebase chưa kết nối; không thể áp dụng chính sách bỏ cuộc an toàn.');
 await T.Data.flushQueue?.();
 const [teams,matches,activeMatches,courts]=await Promise.all([readAllPages('teams'),readAllPages('matches'),readAllPages('activeMatches'),T.Data.read('courts')||{}]);
 const teamMap=teams||{},matchMap=matches||{},activeMap=activeMatches||{},courtMap=courts||{};
 const selected=new Set(ids),updates={},auditRows=[],affectedCourts=[],now=Date.now();
 for(const id of ids){const t=teamMap[id];if(!t)throw new Error('Không tìm thấy đội '+id+' trên Firebase.');updates[T.Data.path('teams/'+id)]={...t,withdrawn:true,checkedIn:false,withdrawalPolicy:{mode,updatedAt:now},updatedAt:now}}
 for(const m of Object.values(matchMap)){
  if(!m?.id||(!selected.has(m.teamAId)&&!selected.has(m.teamBId)))continue;
  const a=teamMap[m.teamAId],b=teamMap[m.teamBId],both=!!(a?.withdrawn||selected.has(m.teamAId))&&!!(b?.withdrawn||selected.has(m.teamBId)),withdrawnId=selected.has(m.teamAId)?m.teamAId:m.teamBId;
  const activeEntry=Object.entries(activeMap).find(([,session])=>session?.matchId===m.id),courtEntry=Object.entries(courtMap).find(([,court])=>court?.activeMatchId===m.id),isActive=!!activeEntry||!!courtEntry,session=activeEntry?.[1];
  const source=session?{...m,sets:session.sets||m.sets||[],setIndex:session.setIndex,formatProfile:session.formatProfile||m.formatProfile,startedAt:session.startedAt||m.startedAt,openingServers:session.openingServers||m.openingServers,serviceRotation:session.serviceRotation||m.serviceRotation}:m;
  const next=withdrawalTransition(source,withdrawnId,mode,both,isActive);if(!next)continue;
  updates[T.Data.path('matches/'+m.id)]=next;auditRows.push({id:m.id,before:m,after:next});
  const releaseCourtIds=new Set(Object.entries(activeMap).filter(([,live])=>live?.matchId===m.id).map(([courtId])=>courtId));
  for(const [courtId,court] of Object.entries(courtMap))if(court?.activeMatchId===m.id)releaseCourtIds.add(courtId);
  for(const courtId of releaseCourtIds){
   if(activeMap[courtId]?.matchId===m.id)updates[T.Data.path('activeMatches/'+courtId)]=null;
   const court=courtMap[courtId],courtAfter=court?{...court,status:'AVAILABLE',activeMatchId:'',updatedAt:now}:null;
   if(courtAfter)updates[T.Data.path('courts/'+courtId)]=courtAfter;
   affectedCourts.push({courtId,courtAfter});
  }
 }
 const [teamsNow,matchesNow,activeNow,courtsNow]=await Promise.all([readAllPages('teams'),readAllPages('matches'),readAllPages('activeMatches'),T.Data.read('courts')||{}]);
 const same=(a,b,fields)=>fields.every(k=>JSON.stringify(a?.[k]??null)===JSON.stringify(b?.[k]??null));
 const sameMap=(a,b,fields)=>{const ak=Object.keys(a||{}).sort(),bk=Object.keys(b||{}).sort();return ak.join('|')===bk.join('|')&&ak.every(id=>same(a[id],b[id],fields))};
 if(!sameMap(teamMap,teamsNow||{},['withdrawn','updatedAt','withdrawalPolicy'])||!sameMap(matchMap,matchesNow||{},['status','updatedAt','sets','winnerId','startedAt','courtId','teamAId','teamBId','category','stage','formatProfile','tournamentId'])||!sameMap(activeMap,activeNow||{},['matchId','started','sets','setIndex','updatedAt'])||!sameMap(courtMap,courtsNow||{},['status','activeMatchId','updatedAt']))throw new Error('Dữ liệu đội/trận/phiên trọng tài/sân đã thay đổi. Hãy tải lại rồi áp dụng lại chính sách bỏ cuộc.');
 await T.Data.queueMulti(updates,{type:'WITHDRAW_APPLY',policy:mode});
 const [teamsAfter,matchesAfter,activeAfter,courtsAfter]=await Promise.all([readAllPages('teams'),readAllPages('matches'),readAllPages('activeMatches'),T.Data.read('courts')||{}]);
 const failedTeams=ids.filter(id=>!teamsAfter?.[id]?.withdrawn||teamsAfter[id]?.withdrawalPolicy?.mode!==mode),failedMatches=auditRows.filter(row=>{const saved=matchesAfter?.[row.id];return !saved||saved.status!==row.after.status||saved.winnerId!==row.after.winnerId||JSON.stringify(saved.sets||[])!==JSON.stringify(row.after.sets||[])}),affectedIds=new Set(auditRows.map(row=>row.id));
 if(failedTeams.length||failedMatches.length||Object.values(activeAfter||{}).some(session=>session&&affectedIds.has(session.matchId))||Object.values(courtsAfter||{}).some(court=>court?.activeMatchId&&affectedIds.has(court.activeMatchId))||affectedCourts.some(x=>x.courtAfter&&((activeAfter||{})[x.courtId]||norm(courtsAfter?.[x.courtId]?.status)!=='AVAILABLE')))throw new Error('Firebase chưa xác minh đầy đủ chính sách bỏ cuộc, kết quả hoặc giải phóng sân.');
 app.state.teams=teamsAfter||{};app.state.matches=matchesAfter||{};app.state.activeMatches=activeAfter||{};app.state.courts=courtsAfter||{};
 for(const id of ids){const before=teamMap[id],after=teamsAfter[id];try{await T.Data.audit('WITHDRAW','participant',id,before,after)}catch(e){console.warn('Withdrawal team audit write failed',e)}}
 for(const row of auditRows)try{await T.Data.audit('WITHDRAW_POLICY','match',row.id,row.before,matchesAfter[row.id])}catch(e){console.warn('Withdrawal match audit write failed',e)}
 app.renderTeams?.();app.renderMatches?.();app.renderScheduler?.();app.renderStandings?.();
 return {teams:ids.length,matches:auditRows.length,policy:mode};
}
function askWithdrawalPolicy(){
 const choice=window.prompt('Chính sách bỏ cuộc:\\n1 = KEEP_PLAYED_WO (mặc định)\\n2 = KEEP_PLAYED_CANCEL\\n3 = CANCEL_ALL','1');
 if(choice===null)return null;return choice==='2'?'KEEP_PLAYED_CANCEL':choice==='3'?'CANCEL_ALL':'KEEP_PLAYED_WO';
}
const baseToggleWithdraw=App.toggleWithdraw?.bind(App);
if(baseToggleWithdraw)App.toggleWithdraw=async function(id){
 const t=this.state.teams?.[id];if(!t)return;if(t.withdrawn){if(!window.confirm('Khôi phục tư cách tham gia. Kết quả WALKOVER/RETIRED/CANCELLED đã áp dụng sẽ không tự đảo ngược; cần kiểm tra và điều chỉnh lịch riêng. Tiếp tục?'))return;return baseToggleWithdraw(id)}
 const mode=askWithdrawalPolicy();if(!mode)return;
 try{await applyWithdrawals(this,[id],mode)}catch(e){U.toast(e?.message||String(e),'err')}
};
const baseBulkWithdraw=App.bulkWithdraw?.bind(App);
if(baseBulkWithdraw)App.bulkWithdraw=async function(){
 const ids=this.pickerIds('withdraw-team-grid').filter(id=>this.state.teams?.[id]&&!this.state.teams[id].withdrawn);if(!ids.length)return U.toast('Chưa chọn đội hợp lệ','err');
 const mode=askWithdrawalPolicy();if(!mode)return;
 try{const result=await applyWithdrawals(this,ids,mode);U.toast('Đã áp dụng '+result.policy+' cho '+result.teams+' đội và '+result.matches+' trận','ok')}catch(e){U.toast(e?.message||String(e),'err')}
};
function install(){installFormatPicker();if(!window.__TOPKEY_BADMINTON_PARITY_STAMPED__){window.__TOPKEY_BADMINTON_PARITY_STAMPED__=true;T.BADMINTON_PARITY_VERSION=VERSION;const badge=document.getElementById('tk-release-badge');if(badge)badge.dataset.badmintonParity=VERSION}}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',install,{once:true});else install();
window.addEventListener?.('topkey:admin-ready',install,{passive:true});window.addEventListener?.('topkey:core-ready',install,{passive:true});
let attempts=0;const retry=setInterval(()=>{install();if(document.getElementById('tk163-match-format')||++attempts>=40)clearInterval(retry)},250);
window.TopkeyBadmintonParity163={VERSION,profiles:PROFILES,profileFor,profileRules,isSetWon,shouldSwitchEnds,chooseAuthoritative,canonicalRanking,rankingEligible,isGroupCounted,withdrawalTransition,initialServiceState,applyRallyService,openingForSet,openingSnapshot};
if(App){
 const baseRanking=App.ranking?.bind(App);App.ranking=function(arg){const category=typeof arg==='string'?arg:(arg?.category||null);return canonicalRanking({teams:this.state.teams,matches:this.state.matches,category,rules:this.state.config?.rules||T.DEFAULT_RULES})};
 App.rankingEligible=function(arg){const rows=this.ranking(arg);return rankingEligible(rows)};
 App.auditStandingTeam=function(id,category){const rows=this.ranking({category});return{team:rows.find(x=>x.id===id)||null,contributions:rows.contributions?.[id]||[],anomalies:rows.anomalies||[]}};
 const baseRenderStandings=App.renderStandings?.bind(App);
 App.renderStandings=function(...args){
  if(S.key!=='badminton'||!baseRenderStandings)return baseRenderStandings?.(...args);
  const select=document.getElementById('ranking-category-filter'),head=document.getElementById('ranking-head'),box=document.getElementById('standings-list'),note=document.getElementById('ranking-tiebreaker-note');if(note)note.classList.remove('hidden');
  if(!head||!box)return baseRenderStandings(...args);
  if(select&&!select.dataset.h163Ready){select.replaceChildren();const all=document.createElement('option');all.value='ALL';all.textContent='Tất cả nội dung';select.appendChild(all);const categoryKeys=Array.from(new Set([...(S.categories||[]),...Object.values(this.state.teams||{}).map(teamCategory)])).map(canonicalCategory).filter(Boolean);for(const key of categoryKeys){const option=document.createElement('option');option.value=key;option.textContent=categoryLabel(key);select.appendChild(option)}select.value='ALL';select.dataset.h163Ready='1';select.addEventListener('change',()=>this.renderStandings())}
  if(select)select.classList.remove('hidden');
  const chosen=select?.value||'ALL',categories=chosen==='ALL'?Array.from(new Set([...(S.categories||[]),...Object.values(this.state.teams||{}).map(teamCategory)])).map(canonicalCategory).filter(Boolean):[canonicalCategory(chosen)];
  head.innerHTML='<tr><th>#</th><th>Đội</th><th>Trận</th><th>W–L</th><th>Set +/-</th><th>Điểm +/-</th><th>Trạng thái</th><th>Giải trình</th></tr>';box.replaceChildren();
  let count=0;
  for(const category of categories){
   const rows=this.ranking(category),eligible=rows.filter(r=>!r.withdrawn&&r.played>0),pending=rows.filter(r=>!r.withdrawn&&r.played===0),withdrawn=rows.filter(r=>r.withdrawn);
   if(!eligible.length&&!pending.length&&!withdrawn.length)continue;
   const group=document.createElement('tr'),cell=document.createElement('th');cell.colSpan=8;cell.textContent=categoryLabel(category);cell.style.cssText='text-align:left;background:var(--surface-2,#f1f5f9);padding:8px';group.appendChild(cell);box.appendChild(group);
   eligible.forEach((r,index)=>{const tr=document.createElement('tr'),diffSet=num(r.setsFor)-num(r.setsAgainst),diffPoint=num(r.pointsFor)-num(r.pointsAgainst),tied=eligible.filter(x=>num(x.points)===num(r.points)),previous=eligible[index-1],opponent=tied.find(x=>x.id!==r.id),direct=opponent?(rows.countedMatches||[]).find(m=>pairKey(m.teamAId,m.teamBId)===pairKey(r.id,opponent.id)):null;let reason=tied.length>2?'Mini-league: điểm → hiệu số set → hiệu số điểm':tied.length===2?(direct?(winnerOf(direct)===r.id?'Thắng đối đầu trực tiếp':'Xếp sau đối đầu trực tiếp'):'Hiệu số set/điểm'):index===0?'Nhiều trận thắng nhất':'Ít trận thắng hơn đội phía trên';const cells=[index+1,r.name,r.played,`${r.w}-${r.l}`,diffSet>0?'+'+diffSet:String(diffSet),diffPoint>0?'+'+diffPoint:String(diffPoint),r.virtualWO?'Đủ điều kiện · có WO':'Đủ điều kiện',reason];cells.forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td)});if(index<3){tr.style.fontWeight='700';tr.style.background=index===0?'rgba(250,204,21,.18)':index===1?'rgba(148,163,184,.14)':'rgba(180,83,9,.10)'}tr.title='Thứ hạng: số trận thắng; khi bằng nhau: đối đầu/mini-league → hiệu số set → hiệu số điểm → tên đội.';box.appendChild(tr);count++});
   pending.forEach(r=>{const tr=document.createElement('tr');['—',r.name,0,'0-0','0','0','Chưa thi đấu','Chưa có kết quả vòng bảng'].forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td)});box.appendChild(tr);count++});
   withdrawn.forEach(r=>{const tr=document.createElement('tr');tr.style.opacity='.68';['—',r.name,r.played,`${r.w}-${r.l}`,String(num(r.setsFor)-num(r.setsAgainst)),String(num(r.pointsFor)-num(r.pointsAgainst)),'Đã bỏ cuộc · không vào Top 3/vòng tiếp theo','Không đủ điều kiện xếp hạng/podium'].forEach(value=>{const td=document.createElement('td');td.textContent=String(value);tr.appendChild(td)});box.appendChild(tr);count++});
  }
  if(!count){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=8;td.textContent='Chưa có kết quả vòng bảng cho nội dung này.';tr.appendChild(td);box.appendChild(tr)}
 };
}
window.__TOPKEY_BADMINTON_PARITY_H163__=true;
})();