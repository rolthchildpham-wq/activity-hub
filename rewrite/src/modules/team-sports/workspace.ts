import type { Event } from "../../core/domain";
import { vNextSportProfile } from "../sport-profiles";
import {
  createTeamCompetition, recordFootballResult, recordVolleyballResult,
  scheduleTeamMatches, teamStandings, type TeamSportCompetition
} from "./competition";

type SaveCompetition=(competition:TeamSportCompetition)=>Promise<void>;
const esc=(value:string)=>value.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));

export function renderTeamSportWorkspace(event:Event,canManage:boolean):string{
 const competition=event.teamCompetition;
 const profile=vNextSportProfile(event.module as "football"|"volleyball");
 if(!competition)return `<section class="team-workspace">
  <div class="section-head"><div><div class="eyebrow">${esc(profile.title)}</div><h2>Thiết lập giải ${esc(profile.name.toLocaleLowerCase("vi"))}</h2></div><span class="pill">Chưa khởi tạo</span></div>
  <form id="team-create" class="team-form">
   <label>Tên giải<input name="title" required maxlength="100" value="${esc(event.title)}"></label>
   <label>${esc(profile.participantLabel)} — mỗi dòng: mã | tên | hạt giống<textarea name="teams" rows="5" required placeholder="A | Đội A | 1&#10;B | Đội B | 2&#10;C | Đội C | 3"></textarea></label><p class="form-hint">Danh mục: ${profile.categories.map(esc).join(" · ")} · ${profile.formats.map(esc).join(" / ")}</p>
   <button class="primary" type="submit" ${canManage?"":"disabled"}>Tạo giải và bốc lịch vòng tròn</button>
   ${canManage?"":'<p class="form-hint">Bạn chỉ có quyền xem.</p>'}
  </form></section>`;
 const standings=teamStandings(competition);
 const matches=competition.matches.map(match=>{
  const home=competition.teams.find(t=>t.id===match.homeTeamId)?.name??match.homeTeamId;
  const away=competition.teams.find(t=>t.id===match.awayTeamId)?.name??match.awayTeamId;
  const score=match.score?(competition.sport==="volleyball"?(match.score.sets?.map(s=>s.home+"-"+s.away).join(" / ")??""):match.score.home+"-"+match.score.away):"";
  return `<article class="team-match" data-team-match data-search="${esc((home+" "+away+" "+(match.court??"")).toLowerCase())}" data-status="${match.status}" data-date="${match.scheduledAt?match.scheduledAt.slice(0,10):""}"><div class="team-match-head"><strong>${esc(home)} <span>vs</span> ${esc(away)}</strong><span class="pill ${match.status}">${match.status==="completed"?"Đã chốt":"Chờ thi đấu"}</span></div>
  <small>Vòng ${match.round} · ${match.scheduledAt?new Date(match.scheduledAt).toLocaleString("vi-VN")+" · "+esc(match.court??""):"Chưa xếp lịch"}</small>
  ${match.status==="completed"?'<p class="team-score">'+esc(score)+'</p>':canManage?competition.sport==="football"?`<form class="team-result" data-match="${esc(match.id)}"><label>Bàn đội A<input name="home" type="number" min="0" max="99" required></label><label>Bàn đội B<input name="away" type="number" min="0" max="99" required></label><button class="quiet">Lưu tỷ số</button></form>`:`<form class="team-result volleyball-result" data-match="${esc(match.id)}">${[1,2,3,4,5].map(i=>`<label>Set ${i} A<input name="h${i}" type="number" min="0" max="45" ${i<=3?"required":""}></label><label>Set ${i} B<input name="a${i}" type="number" min="0" max="45" ${i<=3?"required":""}></label>`).join("")}<button class="quiet">Lưu tỷ số set</button></form>`:""}
  </article>`;
 }).join("");
 return `<section class="team-workspace">
  <div class="section-head"><div><div class="eyebrow">${esc(profile.title)}</div><h2>${esc(competition.title)}</h2><p class="workspace-subtitle">${competition.teams.length} đội · ${competition.matches.length} trận · ${competition.sport==="volleyball"?"Bóng chuyền":"Bóng đá"}</p></div><button class="quiet" id="team-export">Xuất CSV ↓</button></div>
  <div class="team-stats"><article><span>ĐỘI</span><b>${competition.teams.length}</b></article><article><span>TỔNG TRẬN</span><b>${competition.matches.length}</b></article><article><span>ĐÃ CHỐT</span><b>${competition.matches.filter(m=>m.status==="completed").length}</b></article><article><span>VÒNG</span><b>${Math.max(...competition.matches.map(m=>m.round),0)}</b></article></div>
  ${canManage?'<div class="team-section"><h3>Xếp lịch tự động</h3><form id="team-schedule" class="team-form"><label>Khung giờ — mỗi dòng: YYYY-MM-DDTHH:mm:ssZ | tên sân<textarea name="slots" rows="3" placeholder="2026-12-01T08:00:00Z | Sân 1&#10;2026-12-01T09:00:00Z | Sân 2"></textarea></label><div class="date-row"><label>Nghỉ tối thiểu (phút)<input name="rest" type="number" min="0" value="${profile.rules.minRestMinutes}"></label><label>Trận tối đa/ngày<input name="cap" type="number" min="1" value="12"></label></div><button class="quiet">Tự động xếp sân và giờ</button></form></div>':""}
  <div class="team-section"><h3>Lịch và kết quả</h3><div class="date-row team-match-filters"><label>Tìm đội / sân<input id="team-match-search" type="search" placeholder="Nhập tên đội hoặc sân"></label><label>Trạng thái<select id="team-match-status"><option value="all">Tất cả</option><option value="scheduled">Chờ thi đấu</option><option value="completed">Đã chốt</option></select></label><label>Ngày thi đấu<input id="team-match-date" type="date"></label></div><p id="team-match-count" class="form-hint" aria-live="polite"></p><div class="team-match-list">${matches}</div><p id="team-match-empty" class="form-hint" hidden>Không có trận phù hợp bộ lọc.</p></div>
  <div class="team-section"><div class="section-head"><h3>Bảng xếp hạng</h3><button class="quiet" id="team-standings-export">Xuất bảng xếp hạng CSV ↓</button></div><div class="table-wrap"><table><thead><tr><th>#</th><th>Đội</th><th>Trận</th><th>Thắng</th><th>Hòa</th><th>Thua</th><th>HS</th><th>Điểm</th></tr></thead><tbody>${standings.map(r=>`<tr><td>${r.rank}</td><td>${esc(r.name)}</td><td>${r.played}</td><td>${r.won}</td><td>${r.drawn}</td><td>${r.lost}</td><td>${r.difference}</td><td>${r.points}</td></tr>`).join("")}</tbody></table></div></div>
 </section>`;
}

export function bindTeamSportWorkspace(event:Event,canManage:boolean,save:SaveCompetition):void{
 const profile=vNextSportProfile(event.module as "football"|"volleyball");
 const profileDuration=()=>Number(profile.rules.estimatedMatchMinutes)||60;
 document.querySelector<HTMLFormElement>("#team-create")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const form=new FormData(e.currentTarget as HTMLFormElement);
  const teams=String(form.get("teams")??"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const [id,name,seed]=line.split("|").map(x=>x.trim());return{id,name,...(seed?{seed:Number(seed)}:{})};});
  try{await save(createTeamCompetition({id:event.id,title:String(form.get("title")??""),sport:event.module as "football"|"volleyball",teams}));}
  catch(error){alert(error instanceof Error?error.message:"Không thể tạo giải.");}
 });
 document.querySelectorAll<HTMLFormElement>(".team-result").forEach(form=>form.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(form),id=form.dataset.match!;
  try{
   if(event.module==="football")await save(recordFootballResult(event.teamCompetition!,id,Number(data.get("home")),Number(data.get("away"))));
   else{const sets=[];for(let i=1;i<=5;i++){const h=data.get("h"+i),a=data.get("a"+i);if(h!==null&&a!==null&&h!==""&&a!=="")sets.push({home:Number(h),away:Number(a)});}await save(recordVolleyballResult(event.teamCompetition!,id,sets));}
  }catch(error){alert(error instanceof Error?error.message:"Không thể lưu tỷ số.");}
 }));
 document.querySelector<HTMLFormElement>("#team-schedule")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!canManage)return;const data=new FormData(e.currentTarget as HTMLFormElement);
  const slots=String(data.get("slots")??"").split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(line=>{const [startsAt,court]=line.split("|").map(x=>x.trim());return{startsAt,court};});
  try{await save(scheduleTeamMatches(event.teamCompetition!,slots,{restMinutes:Number(data.get("rest")),maxMatchesPerDay:Number(data.get("cap")),defaultDurationMinutes:Number(profileDuration())}));}
  catch(error){alert(error instanceof Error?error.message:"Không thể xếp lịch.");}
 });
 const applyMatchFilters=()=>{const search=(document.querySelector<HTMLInputElement>("#team-match-search")?.value??"").trim().toLocaleLowerCase("vi"),status=document.querySelector<HTMLSelectElement>("#team-match-status")?.value??"all",date=document.querySelector<HTMLInputElement>("#team-match-date")?.value??"";let visible=0;document.querySelectorAll<HTMLElement>("[data-team-match]").forEach(card=>{const matchesSearch=(card.dataset.search??"").includes(search),matchesStatus=status==="all"||card.dataset.status===status,matchesDate=!date||card.dataset.date===date,show=matchesSearch&&matchesStatus&&matchesDate;card.hidden=!show;if(show)visible++;});const count=document.querySelector<HTMLElement>("#team-match-count");if(count)count.textContent=`Hiển thị ${visible}/${event.teamCompetition!.matches.length} trận`;const empty=document.querySelector<HTMLElement>("#team-match-empty");if(empty)empty.hidden=visible!==0;};
 ["#team-match-search","#team-match-status","#team-match-date"].forEach(selector=>document.querySelector(selector)?.addEventListener("input",applyMatchFilters));
 document.querySelector("#team-match-status")?.addEventListener("change",applyMatchFilters);applyMatchFilters();
 const downloadCsv=(filename:string,rows:unknown[][])=>{const csv="\uFEFF"+rows.map(row=>row.map(v=>{const s=String(v??"");return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(",")).join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download=filename;a.click();URL.revokeObjectURL(url);};
 document.querySelector("#team-standings-export")?.addEventListener("click",()=>downloadCsv("team-standings.csv",[["Hạng","Đội","Trận","Thắng","Hòa","Thua","Ghi","Thủng","Hiệu số","Điểm"],...teamStandings(event.teamCompetition!).map(r=>[r.rank,r.name,r.played,r.won,r.drawn,r.lost,r.scored,r.conceded,r.difference,r.points])]));
 document.querySelector("#team-export")?.addEventListener("click",()=>{
  const rows=[["Vòng","Đội A","Đội B","Tỷ số","Sân","Thời gian","Trạng thái"],...event.teamCompetition!.matches.map(m=>[
   m.round,event.teamCompetition!.teams.find(t=>t.id===m.homeTeamId)?.name??m.homeTeamId,
   event.teamCompetition!.teams.find(t=>t.id===m.awayTeamId)?.name??m.awayTeamId,
   m.score?m.score.home+"-"+m.score.away:"",m.court??"",m.scheduledAt??"",m.status
  ])];
  const csv="\uFEFF"+rows.map(row=>row.map(v=>{const s=String(v??"");return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;}).join(",")).join("\r\n");
  const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));const a=document.createElement("a");a.href=url;a.download="team-competition.csv";a.click();URL.revokeObjectURL(url);
 });
}
