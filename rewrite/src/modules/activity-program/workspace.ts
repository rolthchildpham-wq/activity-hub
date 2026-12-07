import type { Event } from "../../core/domain";
import { vNextSportProfile } from "../sport-profiles";
import { activityCsv, activityStandings, createActivityProgram, recordJudging, updateRunnerResult, recordShuttleAttempt, updateShuttleAttempt, type ActivityProgram } from "./program";

type SaveProgram=(program:ActivityProgram)=>Promise<void>;
const esc=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));

export function renderActivityWorkspace(event:Event,canManage:boolean):string {
 const program=event.activityProgram;
 const profile=vNextSportProfile(event.module as "running"|"shuttle"|"handmade"|"cooking");
 const label=profile.name;
 if(!program)return `<section class="activity-workspace">
  <div class="section-head"><div><div class="eyebrow">ACTIVITY WORKSPACE</div><h2>Thiết lập ${label}</h2></div><span class="pill">Chưa khởi tạo</span></div>
  <form id="activity-setup" class="activity-form">
   <label>Tên hoạt động<input name="title" required maxlength="100" value="${esc(event.title)}"></label>
    ${event.module==="running"?'<div class="activity-fields"><label>Cự ly<select name="distance">'+profile.categories.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("")+'</select></label><label>Tính giờ<select name="timingMethod"><option value="GUN_TIME">Gun time</option><option value="CHIP_TIME">Chip time</option></select></label><label>Vòng thi<select name="stage">'+profile.stages.map(c=>'<option value="'+esc(c)+'">'+esc(c)+'</option>').join("")+'</select></label></div>':""}
   ${event.module==="shuttle" ? '<div class="activity-fields"><label>Hạng mục<select name="shuttleCategory" required>'+profile.categories.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select></label><label>Vòng thi<select name="shuttleStage" required>'+profile.stages.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select></label><label>Thể thức<select name="shuttleFormat" required>'+profile.formats.map(x=>'<option value="'+esc(x)+'">'+esc(x)+'</option>').join("")+'</select></label></div>' : ""}
   <label>Người/đội tham gia — mỗi dòng: mã | tên${event.module==="running"?" | số bib":""}<textarea name="participants" rows="5" required placeholder="A | Nguyễn Văn A${event.module==="running"?" | 001":""}&#10;B | Nguyễn Văn B${event.module==="running"?" | 002":""}"></textarea></label>
   ${profile.rubric?'<div class="activity-rubric-preview"><strong>Rubric mặc định VNext</strong><ul>'+profile.rubric.map(c=>'<li>'+esc(c.label)+' — '+c.weight+'% (tối đa 10 điểm)</li>').join("")+'</ul></div>':""}
   <button class="primary" type="submit" ${canManage?"":"disabled"}>Tạo workspace</button>
   ${canManage?"":'<p class="form-hint">Bạn chỉ có quyền xem.</p>'}
  </form></section>`;
 const standings=activityStandings(program);
 const results=program.module==="running"?program.participants.map(p=>{const r=program.runnerResults.find(x=>x.participantId===p.id);return `<article class="activity-entry"><strong>${esc(p.name)} <small>Bib ${esc(p.bib??"")}</small></strong>${canManage?`<form class="activity-runner" data-id="${esc(p.id)}"><label>Trạng thái<select name="status">${["finished","dnf","dns","dsq"].map(status=>'<option value="'+status+'" '+(r?.status===status?"selected":"")+'>'+({finished:"Hoàn thành",dnf:"DNF",dns:"DNS",dsq:"DSQ"} as Record<string,string>)[status]+'</option>').join("")}</select></label><label>Thời gian (ms)<input name="elapsedMs" type="number" min="1" step="1" value="${r?.elapsedMs??1}"></label><button class="quiet">${r?"Cập nhật kết quả":"Ghi kết quả"}</button></form>`:r?'<span class="pill completed">'+(r.status==="finished"?r.elapsedMs+" ms":r.status.toUpperCase())+'</span>':'<span>Chưa có kết quả</span>'}</article>`;}).join(""):program.module==="shuttle"?`<form id="shuttle-attempt" class="activity-form"><label>Người tham gia<select name="participantId">${program.participants.map(p=>'<option value="'+esc(p.id)+'">'+esc(p.name)+'</option>').join("")}</select></label><div class="activity-fields"><label>Lượt<input name="attempt" type="number" min="1" max="20" value="1" required></label><label>Số lần<input name="count" type="number" min="0" max="100000" required></label><label><input name="valid" type="checkbox" checked> Lượt hợp lệ</label></div><button class="quiet" ${canManage?"":"disabled"}>Lưu lượt thi</button></form><div class="activity-entry-list">${program.attempts.map(a=>'<article class="activity-entry"><strong>'+esc(program.participants.find(p=>p.id===a.participantId)?.name??a.participantId)+'</strong><span>Lượt '+a.attempt+' · '+(a.count??"—")+' · '+(a.valid?"Hợp lệ":"Không hợp lệ")+'</span>'+(canManage?'<form class="shuttle-attempt-edit" data-participant-id="'+esc(a.participantId)+'" data-attempt="'+a.attempt+'"><label>Số lần<input name="count" type="number" min="0" max="100000" value="'+(a.count??"")+'"></label><label><input name="valid" type="checkbox" '+(a.valid?"checked":"")+'> Lượt hợp lệ</label><button class="quiet">Cập nhật lượt</button></form>':"")+'</article>').join("")}</div>`:program.participants.map(p=>{const r=program.judgedResults.find(x=>x.participantId===p.id);return `<article class="activity-entry"><strong>${esc(p.name)}</strong>${r?'<span class="pill completed">Đã chấm · '+r.total.toFixed(2)+'</span>':canManage?`<form class="activity-judge" data-id="${esc(p.id)}">${program.criteria.map(c=>'<label>'+esc(c.label)+' ('+c.weight+'%)<input type="number" name="'+esc(c.id)+'" min="0" max="'+c.max+'" step="0.01" required></label>').join("")}<button class="quiet">Chốt điểm</button></form>`:'<span>Chưa chấm</span>'}</article>`;}).join("");
 return `<section class="activity-workspace">
  <div class="section-head"><div><div class="eyebrow">ACTIVITY WORKSPACE</div><h2>${esc(program.title)}</h2><p class="workspace-subtitle">${program.participants.length} người/đội · ${label}${program.runningConfig?" · "+program.runningConfig.distance+" · "+(program.runningConfig.timingMethod==="GUN_TIME"?"Gun time":"Chip time")+" · "+program.runningConfig.stage:""}${program.shuttleConfig?" · "+program.shuttleConfig.category+" · "+program.shuttleConfig.stage+" · "+program.shuttleConfig.format:""}</p></div><button class="quiet" id="activity-export">Xuất CSV ↓</button></div>
  <div class="activity-stats"><article><span>THAM GIA</span><b>${program.participants.length}</b></article><article><span>ĐÃ GHI NHẬN</span><b>${program.module==="running"?program.runnerResults.length:program.module==="shuttle"?program.attempts.length:program.judgedResults.length}</b></article><article><span>XẾP HẠNG</span><b>${standings.length}</b></article></div>
  <div class="activity-section"><h3>${program.module==="running"?"Thành tích chạy":program.module==="shuttle"?"Các lượt thi":"Chấm điểm"}</h3><div class="activity-entry-list">${results}</div></div>
  <div class="activity-section"><h3>Bảng xếp hạng</h3><div class="table-wrap"><table><thead><tr><th>#</th><th>Người/đội</th><th>Kết quả</th><th>Điểm</th></tr></thead><tbody>${standings.map(r=>'<tr><td>'+(r.rank||'—')+'</td><td>'+esc(r.name)+'</td><td>'+esc(r.result)+'</td><td>'+ (Number.isFinite(r.score)?r.score:"—")+'</td></tr>').join("")}</tbody></table></div></div>
 </section>`;
}

export function bindActivityWorkspace(event:Event,canManage:boolean,save:SaveProgram):void {
 const profile=vNextSportProfile(event.module as "running"|"shuttle"|"handmade"|"cooking");
 document.querySelector<HTMLFormElement>("#activity-setup")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(e.currentTarget as HTMLFormElement);
  const participants=String(data.get("participants")??"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const [id,name,bib]=line.split("|").map(x=>x.trim());return{id,name,...(bib?{bib}:{})};});
  const criteria=profile.rubric?.map(item=>({id:item.key,label:item.label,weight:item.weight,max:10}));
  const runningConfig=event.module==="running"?{distance:String(data.get("distance")) as "3K"|"5K"|"10K"|"RELAY_4X400",timingMethod:String(data.get("timingMethod")) as "GUN_TIME"|"CHIP_TIME",stage:String(data.get("stage")) as "HEAT"|"QUALIFY"|"FINAL"}:undefined;
  const shuttleConfig=event.module==="shuttle"?{category:String(data.get("shuttleCategory")??""),stage:String(data.get("shuttleStage")??""),format:String(data.get("shuttleFormat")??"")}:undefined;
  try{await save(createActivityProgram({eventId:event.id,module:event.module,title:String(data.get("title")??""),participants,criteria,runningConfig,shuttleConfig}));}catch(error){alert(error instanceof Error?error.message:"Không thể tạo hoạt động.");}
 });
 document.querySelectorAll<HTMLFormElement>(".activity-runner").forEach(form=>form.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(form),participant=event.activityProgram!.participants.find(p=>p.id===form.dataset.id)!;
  try{await save(updateRunnerResult(event.activityProgram!,{participantId:participant.id,bib:participant.bib??"",status:String(data.get("status")) as "finished"|"dnf"|"dns"|"dsq",elapsedMs:Number(data.get("elapsedMs"))}));}catch(error){alert(error instanceof Error?error.message:"Không thể ghi kết quả.");}
 }));
 document.querySelectorAll<HTMLFormElement>(".shuttle-attempt-edit").forEach(form=>form.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(form);
  const countValue=String(data.get("count")??"").trim();
  try{await save(updateShuttleAttempt(event.activityProgram!,{participantId:form.dataset.participantId!,attempt:Number(form.dataset.attempt),count:countValue===""?null:Number(countValue),valid:data.get("valid")==="on"}));}catch(error){alert(error instanceof Error?error.message:"Không thể cập nhật lượt thi.");}
 }));
 document.querySelector<HTMLFormElement>("#shuttle-attempt")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(e.currentTarget as HTMLFormElement);
  try{await save(recordShuttleAttempt(event.activityProgram!,{participantId:String(data.get("participantId")),attempt:Number(data.get("attempt")),count:Number(data.get("count")),valid:data.get("valid")==="on"}));}catch(error){alert(error instanceof Error?error.message:"Không thể lưu lượt thi.");}
 });
 document.querySelectorAll<HTMLFormElement>(".activity-judge").forEach(form=>form.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(form),marks=event.activityProgram!.criteria.map(c=>({criterionId:c.id,score:Number(data.get(c.id))}));
  try{await save(recordJudging(event.activityProgram!,form.dataset.id!,marks));}catch(error){alert(error instanceof Error?error.message:"Không thể chốt điểm.");}
 }));
 document.querySelector("#activity-export")?.addEventListener("click",()=>{
  const url=URL.createObjectURL(new Blob([activityCsv(event.activityProgram!)],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="activity-results.csv";a.click();URL.revokeObjectURL(url);
 });
}
