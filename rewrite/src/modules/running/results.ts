import{boundedInt,required}from"../../core/validation";
export interface RunnerResult{participantId:string;bib:string;elapsedMs:number;status:"finished"|"dnf"|"dns"|"dsq"}
export function validateRunnerResult(r:RunnerResult):RunnerResult{required(r.participantId,"Vận động viên");required(r.bib,"Số bib");if(r.status==="finished")boundedInt(r.elapsedMs,1,86_400_000,"Thời gian");return r;}
export function rankRunners(rows:RunnerResult[]){return rows.filter(r=>r.status==="finished").map(r=>validateRunnerResult(r)).sort((a,b)=>a.elapsedMs-b.elapsedMs).map((r,i)=>({...r,rank:i+1}));}