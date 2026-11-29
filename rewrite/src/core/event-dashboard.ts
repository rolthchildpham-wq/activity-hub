import type {Event} from "./domain";

export type EventFilters={query?:string;module?:"all"|Event["module"];status?:"all"|Event["status"];from?:string;to?:string};

export function filterEvents(events:Event[],filters:EventFilters):Event[]{
 const query=(filters.query??"").trim().toLocaleLowerCase("vi");
 return events.filter(event=>{
  const matchesQuery=!query||(event.title+" "+event.module).toLocaleLowerCase("vi").includes(query);
  const matchesModule=!filters.module||filters.module==="all"||event.module===filters.module;
  const matchesStatus=!filters.status||filters.status==="all"||event.status===filters.status;
  const matchesFrom=!filters.from||event.endDate>=filters.from;
  const matchesTo=!filters.to||event.startDate<=filters.to;
  return matchesQuery&&matchesModule&&matchesStatus&&matchesFrom&&matchesTo;
 });
}

export function upcomingEvents(events:Event[],today:string,limit=4):Event[]{
 return events.filter(event=>event.status!=="completed"&&event.endDate>=today)
  .sort((a,b)=>a.startDate.localeCompare(b.startDate)||a.title.localeCompare(b.title,"vi"))
  .slice(0,Math.max(0,limit));
}

export function countEventStatuses(events:Event[]){
 return {total:events.length,active:events.filter(e=>e.status==="active").length,draft:events.filter(e=>e.status==="draft").length,completed:events.filter(e=>e.status==="completed").length};
}
