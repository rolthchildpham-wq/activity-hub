/** Ported, framework-neutral domain utilities from next-ui. */
export const UNIFIED_SPORTS = [
{key:"football",name:"Bóng đá",icon:"⚽",workspace:"football"},
{key:"badminton",name:"Cầu lông",icon:"🏸",workspace:"badminton"},
{key:"volleyball",name:"Bóng chuyền",icon:"🏐",workspace:"volleyball"},
{key:"running",name:"Chạy bộ",icon:"🏃",workspace:"running"},
{key:"handmade",name:"DIY / Handmade",icon:"🎨",workspace:"handmade"},
{key:"vlog",name:"Vlog 2026",icon:"🎬",workspace:"external-vlog"},
{key:"shuttle",name:"Đá cầu",icon:"🪶",workspace:"shuttle"},
{key:"cooking",name:"Nấu ăn",icon:"🍳",workspace:"cooking"}
] as const;
export type UnifiedMatch={id?:string;code?:string;teamAId?:string;teamBId?:string;status?:string;stage?:string;category?:string;group?:string;groupId?:string;groupName?:string;date?:string;time?:string;courtName?:string;courtId?:string;court?:string;scoreA?:number;scoreB?:number};
export type UnifiedTeam={id?:string;name?:string;checkedIn?:boolean};
export type FinanceRecord={type?:"INCOME"|"EXPENSE"|"income"|"expense";amount?:number;status?:string;category?:string;note?:string;date?:string;createdAt?:number};
const completed=new Set(["FINISHED","WALKOVER","RETIRED","DISQUALIFIED"]);
const validObjects=<T>(records:Record<string,T>|null|undefined):Array<[string,T]>=>Object.entries(records??{}).filter((entry):entry is [string,T]=>!!entry[1]&&typeof entry[1]==="object");
export function activeLiveMatches(matches:Record<string,UnifiedMatch>|null|undefined,activeMatches:Record<string,{matchId?:string;started?:boolean;finished?:boolean}>|null|undefined={}){
 const ids=new Set<string>();
 for(const [id,match] of validObjects(matches))if(["LIVE","IN_PROGRESS"].includes(String(match.status??"").toUpperCase()))ids.add(id);
 for(const [,active] of validObjects(activeMatches)){if(!active.started||active.finished||!active.matchId)continue;const found=Object.entries(matches??{}).find(([id,match])=>id===active.matchId||match?.id===active.matchId);if(found)ids.add(found[0]);}
 return [...ids].map(id=>[id,(matches??{})[id]] as const);
}
export function groupSchedule(matches:Record<string,UnifiedMatch>|null|undefined){
 const rows=validObjects(matches).map(([id,match])=>({...match,id}));
 rows.sort((a,b)=>((a.date||"9999")+" "+(a.time||"")).localeCompare((b.date||"9999")+" "+(b.time||"")));
 const groups=new Map<string,typeof rows>();for(const row of rows){const key=row.date||"Chưa xếp ngày";if(!groups.has(key))groups.set(key,[]);groups.get(key)!.push(row);}
 return [...groups].map(([date,items])=>({date,matches:items}));
}
const stageOrder=["GROUP","ROUND_ROBIN","GROUP_STAGE","R64","R32","R16","QF","SF","F","FINAL"];
export function bracketRounds(matches:Record<string,UnifiedMatch>|null|undefined){
 const groups=new Map<string,{name:string;stage:string;matches:Array<UnifiedMatch&{id:string}>}>();
 for(const [id,match] of validObjects(matches)){const stage=String(match.stage||"Chưa phân vòng"),group=String(match.groupName||match.groupId||match.group||""),category=String(match.category||""),key=[category,stage,group].filter(Boolean).join(" · ");if(!groups.has(key))groups.set(key,{name:key,stage,matches:[]});groups.get(key)!.matches.push({...match,id});}
 for(const group of groups.values())group.matches.sort((a,b)=>(a.code||a.id).localeCompare(b.code||b.id));
 const rank=(stage:string)=>{const index=stageOrder.indexOf(stage.toUpperCase());return index<0?999:index;};
 return [...groups.values()].sort((a,b)=>rank(a.stage)-rank(b.stage)||a.name.localeCompare(b.name));
}
export function summarizeFinance(records:Record<string,FinanceRecord>|null|undefined){
 let income=0,expense=0,requested=0;
 for(const [,record] of validObjects(records)){if(!Number.isFinite(record.amount)||(record.amount as number)<0)continue;if(record.type==="INCOME"||record.type==="income")income+=record.amount as number;if(record.type==="EXPENSE"||record.type==="expense")expense+=record.amount as number;if(record.status==="REQUESTED")requested++;}
 return {income,expense,balance:income-expense,requested};
}
const dateKey=(value:unknown)=>{const raw=String(value??"").trim(),iso=raw.match(/^(\d{4}-\d{2}-\d{2})/);if(iso)return iso[1];const dmy=raw.match(/^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/);return dmy?dmy[3]+"-"+dmy[2].padStart(2,"0")+"-"+dmy[1].padStart(2,"0"):"Chưa có ngày";};
export function buildSportsAnalytics(matches:Record<string,UnifiedMatch>|null|undefined,teams:Record<string,UnifiedTeam>|null|undefined){
 const stats=new Map<string,{id:string;name:string;played:number;won:number;drawn:number;lost:number;pointsFor:number;pointsAgainst:number;winRate:number}>();
 for(const [id,team] of validObjects(teams))stats.set(id,{id,name:String(team.name||id),played:0,won:0,drawn:0,lost:0,pointsFor:0,pointsAgainst:0,winRate:0});
 const statuses=new Map<string,number>(),days=new Map<string,{date:string;total:number;completed:number;live:number}>();let scoredCompleted=0,totalPoints=0;
 for(const [,match] of validObjects(matches)){const status=String(match.status||"SCHEDULED").toUpperCase();statuses.set(status,(statuses.get(status)||0)+1);const date=dateKey(match.date),day=days.get(date)||{date,total:0,completed:0,live:0};day.total++;if(completed.has(status))day.completed++;if(status==="LIVE"||status==="IN_PROGRESS")day.live++;days.set(date,day);
  if(!completed.has(status)||!Number.isFinite(match.scoreA)||!Number.isFinite(match.scoreB))continue;const a=stats.get(match.teamAId||""),b=stats.get(match.teamBId||"");if(!a||!b)continue;const x=match.scoreA as number,y=match.scoreB as number;a.played++;b.played++;a.pointsFor+=x;a.pointsAgainst+=y;b.pointsFor+=y;b.pointsAgainst+=x;scoredCompleted++;totalPoints+=x+y;if(x>y){a.won++;b.lost++;}else if(y>x){b.won++;a.lost++;}else{a.drawn++;b.drawn++;}
 }
 const teamRecords=[...stats.values()].map(t=>({...t,winRate:t.played?Math.round(100*t.won/t.played):0})).sort((a,b)=>b.winRate-a.winRate||b.won-a.won||b.pointsFor-a.pointsFor||a.name.localeCompare(b.name));
 return {teams:stats.size,matches:validObjects(matches).length,scoredCompleted,totalPoints,teamRecords,activity:[...days.values()].sort((a,b)=>a.date.localeCompare(b.date)).slice(-14),statusDistribution:[...statuses.entries()].map(([status,count])=>({status,count}))};
}

export type HeadToHeadSummary={meetings:number;a:{won:number;drawn:number;lost:number;pointsFor:number;pointsAgainst:number};b:{won:number;drawn:number;lost:number;pointsFor:number;pointsAgainst:number}};
export function headToHead(matches:Record<string,UnifiedMatch>|null|undefined,teamAId:string,teamBId:string):HeadToHeadSummary{
 const result:HeadToHeadSummary={meetings:0,a:{won:0,drawn:0,lost:0,pointsFor:0,pointsAgainst:0},b:{won:0,drawn:0,lost:0,pointsFor:0,pointsAgainst:0}};
 if(!teamAId||!teamBId||teamAId===teamBId)return result;
 for(const [,match] of validObjects(matches)){
  if(!completed.has(String(match.status||"").toUpperCase())||!Number.isFinite(match.scoreA)||!Number.isFinite(match.scoreB))continue;
  const direct=match.teamAId===teamAId&&match.teamBId===teamBId,reverse=match.teamAId===teamBId&&match.teamBId===teamAId;
  if(!direct&&!reverse)continue;
  const a=direct?match.scoreA as number:match.scoreB as number,b=direct?match.scoreB as number:match.scoreA as number;
  result.meetings++;result.a.pointsFor+=a;result.a.pointsAgainst+=b;result.b.pointsFor+=b;result.b.pointsAgainst+=a;
  if(a>b){result.a.won++;result.b.lost++;}else if(b>a){result.b.won++;result.a.lost++;}else{result.a.drawn++;result.b.drawn++;}
 }
 return result;
}
