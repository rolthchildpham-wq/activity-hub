(()=> {
'use strict';
const T=window.Topkey,App=T?.App,U=T?.U,S=T?.SPORT;
if(!T||!App||!U||!S||S.key!=='badminton'||window.__TOPKEY_BADMINTON_PARITY_H163__)return;
window.__TOPKEY_BADMINTON_PARITY_H163__=true;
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
const pairKey=(a,b)=>[String(a||''),String(b||'')].sort().join('|');
async function readAllPages(path){
 if(!T.Data?.readPage)throw new Error('Data runtime chưa hỗ trợ đọc phân trang an toàn.');
 const rows={};let cursor=null,pages=0;
 do{const page=await T.Data.readPage(path,{orderBy:'key',size:200,cursor});for(const item of (page?.items||[]))rows[item.key]=item.value;cursor=page?.nextCursor||null;if(++pages>1000)throw new Error('Dữ liệu '+path+' vượt giới hạn phân trang an toàn.')}while(cursor);
 return rows;
}
const teamCategory=t=>String(t?.category||S.categories?.[0]||'OPEN');
const groupMatch=m=>GROUP.has(norm(m?.stage||'GROUP'));
function profileFor(key){return PROFILES[key]||null}
function profileRules(key,base={}){const p=profileFor(key);if(!p)return {...base};return {...base,bestOf:3,points:p.points[0],decidingPoints:p.points[2],winBy:num(base.winBy)||2,cap:num(base.cap)||30,formatProfile:key}}
function isSetWon(a,b,key,index,rules={}){const p=profileFor(key);if(!p)return false;const target=num(p.points[Math.min(2,Math.max(0,Number(index)||0))])||21,cap=num(rules.cap)||30,by=num(rules.winBy)||2;return (Math.max(a,b)>=target&&Math.abs(a-b)>=by)||(Math.max(a,b)>=cap&&a!==b)}
function shouldSwitchEnds(set,before,after,key,index){const p=profileFor(key);if(!p||set?.sideSwapped)return false;const target=num(p.switchAt[Math.min(2,Math.max(0,Number(index)||0))]);if(!target)return false;return num(after?.a)>=target||num(after?.b)>=target}
function ensurePositions(s){s.positions=s.positions||{};for(const side of ['A','B']){const p=s.positions[side]||(s.positions[side]={p1:'right',p2:'left'});if(!['right','left'].includes(p.p1)||!['right','left'].includes(p.p2)||p.p1===p.p2){p.p1='right';p.p2='left'}}return s.positions}
function playerAt(s,side,pos='right',teams={}){ensurePositions(s);const id=side==='B'?s.teamBId:s.teamAId,team=teams[id]||{};if(!String(team.p2||'').trim())return 'p1';return s.positions[side].p1===pos?'p1':'p2'}
function initialServiceState(match,side='A',player='p1',teams={}){const s={matchId:match.id,teamAId:match.teamAId,teamBId:match.teamBId,sets:[{a:0,b:0,finished:false}],setIndex:0,serverSide:side,serverPlayer:player,positions:{A:{p1:player==='p1'?'right':'left',p2:player==='p1'?'left':'right'},B:{p1:'right',p2:'left'}},openingServerSelected:true,openingServerSetIndex:0,openingServerSideSet1:side,openingServerPlayerSet1:player,openingServers:{},started:false,finished:false,history:[]};s.openingServers['0']=openingSnapshot(s,0,teams,'REFEREE_SELECTION',false);return s}
function applyRallyService(state,side,delta,teams={}){const s=clone(state),set=s.sets?.[s.setIndex];if(!set)throw new Error('Missing active set');const before={serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions)};const key=side==='B'?'b':'a';set[key]=Math.max(0,num(set[key])+num(delta));if(num(delta)>0){if(s.serverSide===side){const team=teams[side==='B'?s.teamBId:s.teamAId]||{};if(String(team.p2||'').trim()){const p=s.positions[side];[p.p1,p.p2]=[p.p2,p.p1]}}else{s.serverSide=side;const score=num(set[key]),wanted=score%2===0?'right':'left';s.serverPlayer=playerAt(s,side,wanted,teams)}}return {state:s,before,after:{serverSide:s.serverSide,serverPlayer:s.serverPlayer,positions:clone(s.positions)}}}
function openingForSet(state,index,teams={}){const anchor=state.openingServerSideSet1||state.serverSide,side=Number(index)%2===0?anchor:(anchor==='A'?'B':'A');return {side,player:playerAt(state,side,'right',teams)}}
function openingSnapshot(state,index,teams={},source='AUTO',locked=true){const side=state.serverSide,player=state.serverPlayer,id=side==='B'?state.teamBId:state.teamAId,team=teams[id]||{};return {setIndex:Number(index)||0,side,player,playerName:String(team[player]||''),teamId:id||'',teamName:String(team.name||''),positions:clone(state.positions),selectedAt:Date.now(),source,locked:!!locked}}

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
  if(m.category&&String(m.category)!==A.category)anomalies.push({type:'CATEGORY_MATCH_MISMATCH',matchId:m.id,matchCategory:m.category,teamCategory:A.category});
  const winner=winnerOf(m,rules);if(winner!==m.teamAId&&winner!==m.teamBId){anomalies.push({type:'MISSING_WINNER',matchId:m.id,pair:k});continue}
  const sets=(m.sets?.length?m.sets:(norm(m.status)==='WALKOVER'?[{a:11,b:0,finished:true},{a:11,b:0,finished:true}]:[]));
  let pA=0,pB=0,sAf=0,sAa=0,sBf=0,sBa=0;
  for(const set of sets){const a=num(set.a),b=num(set.b);pA+=a;pB+=b;if(completeSet(set,m,rules)){if(a>b){sAf++;sBa++}else if(b>a){sBf++;sAa++}}}
  A.played++;B.played++;A.pointsFor+=pA;A.pointsAgainst+=pB;B.pointsFor+=pB;B.pointsAgainst+=pA;
  A.setsFor+=sAf;A.setsAgainst+=sAa;B.setsFor+=sBf;B.setsAgainst+=sBa;
  if(winner===m.teamAId){A.w++;B.l++}else{B.w++;A.l++}
  if(m.virtualStandingOnly){A.virtualWO++;B.virtualWO++}
  counted.push(m);
 }
 for(const r of Object.values(rows)){r.points=r.w;r.for=r.pointsFor;r.against=r.pointsAgainst;if(r.played!==r.w+r.l)anomalies.push({type:'PLAYED_WL_MISMATCH',teamId:r.id,played:r.played,w:r.w,l:r.l})}
 const teamStats=(group,source)=>{const ids=new Set(group.map(x=>x.id)),stats=Object.fromEntries(group.map(x=>[x.id,{points:0,setsFor:0,setsAgainst:0,pointsFor:0,pointsAgainst:0}]));for(const m of source){if(!ids.has(m.teamAId)||!ids.has(m.teamBId))continue;const w=winnerOf(m,rules),a=stats[m.teamAId],b=stats[m.teamBId];if(!a||!b)continue;if(w===m.teamAId)a.points++;else if(w===m.teamBId)b.points++;const sets=(m.sets?.length?m.sets:(m.virtualStandingOnly?[{a:11,b:0,finished:true},{a:11,b:0,finished:true}]:[]));for(const s of sets){const x=num(s.a),y=num(s.b);a.pointsFor+=x;a.pointsAgainst+=y;b.pointsFor+=y;b.pointsAgainst+=x;if(completeSet(s,m,rules)){if(x>y){a.setsFor++;b.setsAgainst++}else if(y>x){b.setsFor++;a.setsAgainst++}}}}return stats};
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
function rankingEligible(rows){const filtered=(rows||[]).filter(r=>!r.withdrawn);for(const k of ['anomalies','countedMatches','contributions','pairGroups','virtualFixtures'])if(rows&&rows[k]!==undefined)filtered[k]=rows[k];return filtered}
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
 e.preventDefault();const f=new FormData(e.target),a=f.get('teamAId'),b=f.get('teamBId'),format=(this.state.config?.rulesLocked&&Object.values(this.state.matches||{}).some(m=>m?.startedAt||['LIVE','FINISHED','WALKOVER','RETIRED','DISQUALIFIED'].includes(norm(m?.status)))?this.state.config?.badmintonFormatProfile:document.getElementById('tk163-match-format')?.value)||this.state.config?.badmintonFormatProfile||DEFAULT_PROFILE;
 if(!a)return U.toast('Chọn '+S.participantLabel,'err');if(!b||a===b)return U.toast('Chọn hai đối tượng khác nhau','err');if(!profileFor(format))return U.toast('Chọn định dạng trận cầu lông hợp lệ','err');
 const id=U.id('match'),row={id,code:this.nextCode('M',this.state.matches),teamAId:a,teamBId:b,category:f.get('category'),stage:f.get('stage'),date:f.get('date'),time:f.get('time'),courtId:f.get('courtId'),status:'SCHEDULED',sets:[],formatProfile:format,createdAt:Date.now()};
 await T.Data.queueSet('matches/'+id,row,{type:'MATCH_CREATE'});await T.Data.audit('CREATE','event',id,null,row);e.target.reset();const picker=document.getElementById('tk163-match-format');if(picker)picker.value=this.state.config?.badmintonFormatProfile||DEFAULT_PROFILE;
};
const baseMatchLabel=App.matchLabel?.bind(App);
if(baseMatchLabel)App.matchLabel=function(m){const label=baseMatchLabel(m),p=profileFor(m?.formatProfile||this.state.config?.badmintonFormatProfile);return p?label+' · '+p.label:label};
const baseInitial=App.initialActive?.bind(App);
if(baseInitial)App.initialActive=function(m,courtId){const s=baseInitial(m,courtId);const format=m?.formatProfile||this.state.config?.badmintonFormatProfile;if(format){s.formatProfile=format;s.ruleSnapshot={...T.DEFAULT_RULES,...this.state.config?.rules}}return s};
const baseIsSetWon=App.isSetWon?.bind(App);
if(baseIsSetWon)App.isSetWon=function(a,b){const s=this.state.activeMatches?.[this.currentCourt],m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile||this.state.config?.badmintonFormatProfile;if(!profileFor(key))return baseIsSetWon(a,b);return isSetWon(a,b,key,s?.setIndex,s?.ruleSnapshot||this.state.config?.rules||T.DEFAULT_RULES)};
const baseStart=App.startOfficial?.bind(App);
if(baseStart)App.startOfficial=async function(...args){const m=this.state.matches?.[this.selectedMatch],s=this.state.activeMatches?.[this.currentCourt];const format=m?.formatProfile||this.state.config?.badmintonFormatProfile;if(format&&s){m.formatProfile=format;this.state.matches[m.id]=m;s.formatProfile=format;s.ruleSnapshot={...T.DEFAULT_RULES,...this.state.config?.rules};this.state.activeMatches[this.currentCourt]=s}return baseStart(...args)};
const baseScore=App.score?.bind(App);
if(baseScore)App.score=async function(side,delta){
 const current=this.state.activeMatches?.[this.currentCourt],m=this.state.matches?.[current?.matchId],key=current?.formatProfile||m?.formatProfile;
 if(S.mode!=='sets'||!profileFor(key))return baseScore(side,delta);
 const s=clone(current),idx=Number(s.setIndex)||0,set=s.sets?.[idx];if(!s.started||s.finished||!set||set.finished)return U.toast('Set đã kết thúc hoặc phiên chưa bắt đầu. Hãy chuyển set trước khi chấm tiếp.','err');
 s.history=s.history||[];s.history.push(clone(s.sets));const before={a:num(set.a),b:num(set.b)},k=side==='A'?'a':'b',cap=num(s.ruleSnapshot?.cap||this.state.config?.rules?.cap||T.DEFAULT_RULES.cap)||30;
 set[k]=Math.max(0,Math.min(cap,num(set[k])+num(delta)));set.finished=isSetWon(set.a,set.b,key,idx,s.ruleSnapshot||this.state.config?.rules||T.DEFAULT_RULES);
 const changed=shouldSwitchEnds(set,before,{a:num(set.a),b:num(set.b)},key,idx);if(changed){set.sideSwapped=true;set.sideSwappedAt=Date.now()}
 s.updatedAt=Date.now();this.state.activeMatches[this.currentCourt]=s;
 await T.Data.queueSet('activeMatches/'+this.currentCourt,s,{type:'SCORE'});await this.logEvent('SCORE',{side,delta,formatProfile:key,sideChange:changed});if(changed)await this.logEvent('SIDE_CHANGE',{setIndex:idx,threshold:profileFor(key).switchAt[idx]});
 this.comment(this.commentaryForScore(s));this.renderOfficial();
};
const baseNextSet=App.nextSet?.bind(App);
if(baseNextSet)App.nextSet=async function(){
 const s=clone(this.state.activeMatches?.[this.currentCourt]),m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile;
 if(!profileFor(key))return baseNextSet();
 const current=s?.sets?.[s?.setIndex];if(!s?.started||!current?.finished)return U.toast('Set hiện tại chưa kết thúc','err');
 const wins=(s.sets||[]).reduce((out,set)=>{if(set.finished){if(num(set.a)>num(set.b))out.a++;else if(num(set.b)>num(set.a))out.b++}return out},{a:0,b:0});
 if(wins.a>=2||wins.b>=2||Number(s.setIndex)>=2)return this.endMatch();
 s.setIndex=Number(s.setIndex||0)+1;s.sets[s.setIndex]={a:0,b:0,finished:false};s.updatedAt=Date.now();this.state.activeMatches[this.currentCourt]=s;
 await T.Data.queueSet('activeMatches/'+this.currentCourt,s,{type:'NEXT_SET'});await this.logEvent('NEXT_SET',{setIndex:s.setIndex,formatProfile:key});this.renderOfficial();
};
const baseEndMatch=App.endMatch?.bind(App);
if(baseEndMatch)App.endMatch=async function(...args){const session=this.state.activeMatches?.[this.currentCourt],match=this.state.matches?.[session?.matchId];if(match&&session?.formatProfile){this.state.matches[match.id]={...match,formatProfile:session.formatProfile,setIndex:session.setIndex}}return baseEndMatch(...args)};
const baseRenderOfficial=App.renderOfficial?.bind(App);
if(baseRenderOfficial)App.renderOfficial=function(...args){const out=baseRenderOfficial(...args);const s=this.state.activeMatches?.[this.currentCourt],m=this.state.matches?.[s?.matchId],key=s?.formatProfile||m?.formatProfile||this.state.config?.badmintonFormatProfile,p=profileFor(key),box=document.getElementById('umpire-board');if(box&&S.key==='badminton'&&!p){let warning=box.querySelector('#tk163-legacy-format-warning');if(!warning){warning=document.createElement('p');warning.id='tk163-legacy-format-warning';warning.className='muted';warning.style.textAlign='center';box.appendChild(warning)}warning.textContent='Trận cũ chưa lưu format riêng · đang dùng luật chung cũ của giải. Các trận mới cần gán một trong ba format.'}if(box&&p){let note=box.querySelector('#tk163-format-note');if(!note){note=document.createElement('p');note.id='tk163-format-note';note.className='muted';note.style.textAlign='center';box.appendChild(note)}const set=s?.sets?.[s?.setIndex];note.textContent=p.label+(set?.sideSwapped?' · ĐÃ ĐỔI SÂN — hai bên đổi vị trí, điểm giữ nguyên':' · Đổi sân khi một bên đạt '+p.switchAt[s?.setIndex||0]+' điểm')}return out};
App.saveRules=async function(e){
 e.preventDefault();const f=new FormData(e.target),oldConfig=this.state.config||{},oldRules={...(oldConfig.rules||{})},nextRules={...oldRules};
 for(const [k,v] of f.entries())if(!['title','location','rulesLocked','badmintonFormatProfile'].includes(k)&&v!==''&&!Number.isNaN(Number(v)))nextRules[k]=Number(v);
 const format=document.getElementById('tk163-default-format')?.value||oldConfig.badmintonFormatProfile||'';
 const rulesChanged=JSON.stringify(oldRules)!==JSON.stringify(nextRules),formatChanged=format!==oldConfig.badmintonFormatProfile;
 const started=Object.values(this.state.matches||{}).some(m=>m?.startedAt||['LIVE','FINISHED','WALKOVER','RETIRED','DISQUALIFIED'].includes(norm(m?.status)))||Object.values(this.state.activeMatches||{}).some(Boolean);
 const lockWas=!!oldConfig.rulesLocked,lockNow=!!document.getElementById('rules-lock')?.checked;
 if(!profileFor(format)&&!(started&&lockWas&&!oldConfig.badmintonFormatProfile))return U.toast('Chọn một trong ba format cầu lông mặc định trước khi lưu cấu hình.','err');
 if(started&&(lockWas||lockNow)&&(rulesChanged||formatChanged))return U.toast('Luật và format đã khóa sau khi có trận bắt đầu. Muốn thay đổi phải mở khóa riêng trước; không đổi luật giữa giải.','err');
 const after={...oldConfig,title:f.get('title').trim()||S.title,location:f.get('location').trim(),rules:nextRules,rulesLocked:lockNow,badmintonFormatProfile:format,updatedAt:Date.now()};
 await T.Data.queueSet('config',after,{type:'CONFIG'});await T.Data.audit('UPDATE','config',S.key,oldConfig,after);this.state.config=after;
 const matchSelect=document.getElementById('tk163-match-format');if(matchSelect&&!matchSelect.disabled)matchSelect.value=format;
 U.toast('Đã lưu luật và format cầu lông mặc định.','ok');
};
const baseBuildPlan=App.buildSchedulePlan?.bind(App);
if(baseBuildPlan)App.buildSchedulePlan=function(){
 const original=this.state.matches||{},filtered=Object.fromEntries(Object.entries(original).filter(([,m])=>norm(m?.status)!=='CANCELLED'));
 this.state.matches=filtered;try{return baseBuildPlan()}finally{this.state.matches=original}
};
const baseAutoSchedule=App.autoSchedule?.bind(App);
if(baseAutoSchedule)App.autoSchedule=async function(){
 if(!T.Data?.connected)return U.toast('Firebase chưa kết nối; không áp dụng lịch offline.','err');
 await T.Data.flushQueue?.();
 const keys=['teams','matches','courts','activeMatches','config'],values=await Promise.all([readAllPages('teams'),readAllPages('matches'),T.Data.read('courts'),T.Data.read('activeMatches'),T.Data.read('config')]);
 const prior=Object.fromEntries(keys.map((k,i)=>[k,this.state[k]])),snapshot=Object.fromEntries(keys.map((k,i)=>[k,values[i]||prior[k]]));
 try{
  Object.assign(this.state,snapshot);
  const plan=this.buildSchedulePlan();this.renderSchedulePreview(plan);if(!plan.plan.length)return U.toast('Không có lịch cần xếp.','info');
  if(!await U.confirmDanger('Áp dụng Smart Scheduler',`Cập nhật ${plan.plan.length} trận; ${plan.unplaced.length} chưa xếp. Trận đã hủy, đang thi đấu hoặc đã có kết quả được bảo vệ.`,'XẾP LỊCH'))return;
  const [latestMatches,latestTeams,latestCourts,latestActive,latestConfig]=await Promise.all([readAllPages('matches'),readAllPages('teams'),T.Data.read('courts'),T.Data.read('activeMatches'),T.Data.read('config')]);
  const sameMap=(a,b,fields)=>{const ak=Object.keys(a||{}).sort(),bk=Object.keys(b||{}).sort();if(ak.join('|')!==bk.join('|'))return false;return ak.every(id=>fields.every(k=>(a[id]?.[k]??null)===(b[id]?.[k]??null)))};
  const originalMatches=snapshot.matches||{},originalTeams=snapshot.teams||{},originalCourts=snapshot.courts||{},originalActive=snapshot.activeMatches||{};
  if(!sameMap(originalMatches,latestMatches,['status','date','time','courtId','teamAId','teamBId','category','stage','updatedAt'])||!sameMap(originalTeams,latestTeams,['category','withdrawn','updatedAt'])||!sameMap(originalCourts,latestCourts||{},['status','activeMatchId','updatedAt'])||!sameMap(originalActive,latestActive||{},['matchId','started','updatedAt'])||JSON.stringify({scheduler:snapshot.config?.scheduler||{},rules:snapshot.config?.rules||{}})!==JSON.stringify({scheduler:latestConfig?.scheduler||{},rules:latestConfig?.rules||{}}))throw new Error('Dữ liệu lịch, đội, sân hoặc cấu hình đã thay đổi sau preview. Hãy tải lại và tạo preview mới.');
  const updates={};plan.plan.forEach(x=>updates[T.Data.path('matches/'+x.after.id)]=x.after);
  await T.Data.queueMulti(updates,{type:'SMART_SCHEDULE'});
  const savedRows=await Promise.all(plan.plan.map(x=>T.Data.read('matches/'+x.after.id))),saved=Object.fromEntries(plan.plan.map((x,i)=>[x.after.id,savedRows[i]])),failed=plan.plan.filter(x=>{const m=saved[x.after.id];return !m||m.date!==x.after.date||m.time!==x.after.time||m.courtId!==x.after.courtId||m.status!=='SCHEDULED'});
  if(failed.length)throw new Error('Firebase chưa xác nhận đủ lịch đã xếp: '+failed.map(x=>x.after.code).join(', '));
  await T.Data.audit('SMART_SCHEDULE','schedule','bulk',null,{count:plan.plan.length,unplaced:plan.unplaced.length,input:plan.input,verified:true});
  U.toast('Đã lưu và xác minh '+plan.plan.length+' lịch trên Firebase.','ok');
 }catch(e){U.toast(e?.message||String(e),'err')}
 finally{Object.assign(this.state,prior);this.renderScheduler?.();this.renderMatches?.()}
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
 if(!T.Data?.connected)throw new Error('Firebase chưa kết nối; không thể áp dụng chính sách bỏ cuộc an toàn.');
 await T.Data.flushQueue?.();
 const [teams,matches,activeMatches,courts]=await Promise.all([readAllPages('teams'),readAllPages('matches'),T.Data.read('activeMatches'),T.Data.read('courts')]);
 const teamMap=teams||app.state.teams||{},matchMap=matches||app.state.matches||{},activeMap=activeMatches||app.state.activeMatches||{},courtMap=courts||app.state.courts||{};
 const selected=new Set(ids),updates={},auditRows=[],now=Date.now();
 for(const id of ids){const t=teamMap[id];if(t)updates[T.Data.path('teams/'+id)]={...t,withdrawn:true,checkedIn:false,withdrawalPolicy:{mode,updatedAt:now},updatedAt:now}}
 for(const m of Object.values(matchMap)){
  if(!m?.id||(!selected.has(m.teamAId)&&!selected.has(m.teamBId)))continue;
  const a=teamMap[m.teamAId]||app.state.teams?.[m.teamAId],b=teamMap[m.teamBId]||app.state.teams?.[m.teamBId];
  const both=!!(a?.withdrawn||selected.has(m.teamAId))&&!!(b?.withdrawn||selected.has(m.teamBId));
  const withdrawnId=selected.has(m.teamAId)?m.teamAId:m.teamBId;
  const activeEntry=Object.entries(activeMap).find(([,session])=>session?.matchId===m.id),isActive=!!activeEntry,session=activeEntry?.[1];
  const source=session?{...m,sets:session.sets||m.sets||[],setIndex:session.setIndex,formatProfile:session.formatProfile||m.formatProfile,startedAt:session.startedAt||m.startedAt}:m;
  const next=withdrawalTransition(source,withdrawnId,mode,both,isActive);if(!next)continue;
  updates[T.Data.path('matches/'+m.id)]=next;auditRows.push({id:m.id,before:m,after:next});
  for(const [courtId,session] of Object.entries(activeMap)){if(session?.matchId!==m.id)continue;
   updates[T.Data.path('activeMatches/'+courtId)]=null;
   const court=courtMap[courtId];if(court)updates[T.Data.path('courts/'+courtId)]={...court,status:'AVAILABLE',activeMatchId:''};
   app.state.activeMatches[courtId]=null;if(court)app.state.courts[courtId]={...court,status:'AVAILABLE',activeMatchId:''};
  }
 }
 await T.Data.queueMulti(updates,{type:'WITHDRAW_APPLY',policy:mode});
 for(const id of ids){const before=teamMap[id],after=updates[T.Data.path('teams/'+id)];if(after)await T.Data.audit('WITHDRAW','participant',id,before,after)}
 for(const row of auditRows)await T.Data.audit('WITHDRAW_POLICY','match',row.id,row.before,row.after);
 app.state.teams={...app.state.teams,...Object.fromEntries(ids.filter(id=>updates[T.Data.path('teams/'+id)]).map(id=>[id,updates[T.Data.path('teams/'+id)]]))};
 for(const row of auditRows)app.state.matches[row.id]=row.after;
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
if(App){const baseRanking=App.ranking?.bind(App);App.ranking=function(arg){const category=typeof arg==='string'?arg:(arg?.category||null);return canonicalRanking({teams:this.state.teams,matches:this.state.matches,category,rules:this.state.config?.rules||T.DEFAULT_RULES})};App.rankingEligible=function(arg){const rows=this.ranking(arg);return rankingEligible(rows)};App.auditStandingTeam=function(id,category){const rows=this.ranking({category});return{team:rows.find(x=>x.id===id)||null,contributions:rows.contributions?.[id]||[],anomalies:rows.anomalies||[]}}}
})();