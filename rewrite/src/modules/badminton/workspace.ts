import type { Event } from "../../core/domain";
import {
  createKnockoutRound, createTournament, recordTournamentResult,
  scheduleTournamentMatches, tournamentReportCsv, tournamentStandings,
  type Tournament, type TournamentConfig
} from "./tournament";
import { FORMATS, type FormatId } from "./rules";

type SaveTournament = (tournament: Tournament) => Promise<void>;
const esc = (value: string) => value.replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]!));
const formatLabels: Record<FormatId,string> = {
  "21-21-21-change10":"21-21-21 · đổi sân set 3 tại 10",
  "21-21-15-change7":"21-21-15 · đổi sân set 3 tại 7",
  "15-15-15-change7":"15-15-15 · đổi sân set 3 tại 7"
};
const formatLabel = (id: Tournament["format"]) => id === "round-robin" ? "Vòng tròn" : id === "single-elimination" ? "Loại trực tiếp" : "Vòng bảng + loại trực tiếp";

export function renderBadmintonWorkspace(event: Event, canManage: boolean): string {
  const tournament = event.badmintonTournament;
  if (!tournament) return `
    <section class="badminton-workspace">
      <div class="section-head"><div><div class="eyebrow">BADMINTON TOURNAMENT</div><h2>Thiết lập giải đấu</h2></div><span class="pill">Chưa khởi tạo</span></div>
      <form id="badminton-create" class="badminton-form">
        <label>Tên giải<input name="title" required maxlength="100" value="${esc(event.title)}"></label>
        <div class="date-row">
          <label>Thể thức<select name="format"><option value="round-robin">Vòng tròn</option><option value="single-elimination">Loại trực tiếp</option><option value="group-knockout">Vòng bảng + loại trực tiếp</option></select></label>
          <label>Luật tính điểm<select name="matchFormat">${Object.entries(formatLabels).map(([key,value])=>`<option value="${key}">${value}</option>`).join("")}</select></label>
        </div>
        <label>Số bảng (chỉ dùng với vòng bảng + loại trực tiếp)<input name="groupCount" type="number" min="2" max="16" value="2"></label>
        <label>VĐV / đội — mỗi dòng: mã | tên | hạt giống (không bắt buộc)<textarea name="entrants" rows="6" required placeholder="A01 | Nguyễn Văn A | 1&#10;A02 | Trần Văn B | 2&#10;A03 | Lê Văn C | 3"></textarea></label>
        <div class="dialog-actions"><button class="primary" type="submit" ${canManage?"":"disabled"}>Tạo giải và bốc lịch</button></div>
        ${canManage?"":'<p class="form-hint">Bạn chỉ có quyền xem; cần Admin để thiết lập giải đấu.</p>'}
      </form>
    </section>`;
  const standings = tournament.groups.map(group => {
    const rows = tournamentStandings(tournament, group.id);
    return `<div class="table-wrap"><h3>${esc(group.name)}</h3><table><thead><tr><th>#</th><th>VĐV / Đội</th><th>Trận</th><th>Thắng</th><th>Thua</th><th>Điểm</th><th>Hiệu số set</th></tr></thead><tbody>${rows.map(row=>`<tr><td>${row.rank}</td><td>${esc(row.name)}</td><td>${row.played}</td><td>${row.won}</td><td>${row.lost}</td><td>${row.matchPoints}</td><td>${row.setsFor-row.setsAgainst}</td></tr>`).join("")}</tbody></table></div>`;
  }).join("");
  const matches = tournament.matches.map(match => {
    const a = tournament.entrants.find(item=>item.id===match.entrantIds[0])?.name ?? match.entrantIds[0];
    const b = tournament.entrants.find(item=>item.id===match.entrantIds[1])?.name ?? match.entrantIds[1];
    return `<article class="badminton-match"><div class="badminton-match-head"><strong>${esc(a)} <span>vs</span> ${esc(b)}</strong><span class="pill ${match.status==="completed"?"completed":"active"}">${match.status==="completed"?"Đã chốt":"Chờ thi đấu"}</span></div><small>Vòng ${match.round} · ${match.stage==="group"?"Vòng bảng":"Loại trực tiếp"} ${match.groupId? "· "+esc(match.groupId):""} · ${match.scheduledAt?new Date(match.scheduledAt).toLocaleString("vi-VN")+" · Sân "+esc(match.court??""):"Chưa xếp lịch"}</small>
    ${match.result?`<p class="match-score">${match.result.sets.map(set=>set.a+"–"+set.b).join(" / ")}</p>`:canManage?`<form class="badminton-result" data-match="${esc(match.id)}"><label>Set 1<input name="a1" type="number" min="0" max="26" required></label><label>Set 1<input name="b1" type="number" min="0" max="26" required></label><label>Set 2<input name="a2" type="number" min="0" max="26" required></label><label>Set 2<input name="b2" type="number" min="0" max="26" required></label><label>Set 3 A<input name="a3" type="number" min="0" max="26" placeholder="—"></label><label>Set 3 B<input name="b3" type="number" min="0" max="26" placeholder="—"></label><button class="quiet" type="submit">Lưu tỷ số</button></form>`:""}
    </article>`;
  }).join("");
  return `
    <section class="badminton-workspace">
      <div class="section-head"><div><div class="eyebrow">BADMINTON TOURNAMENT</div><h2>${esc(tournament.title)}</h2><p class="workspace-subtitle">${formatLabel(tournament.format)} · ${tournament.entrants.length} VĐV/đội · ${tournament.matches.length} trận</p></div><button class="quiet" id="badminton-export" type="button">Xuất CSV ↓</button></div>
      <div class="badminton-stats"><article><span>VĐV / ĐỘI</span><b>${tournament.entrants.length}</b></article><article><span>TỔNG TRẬN</span><b>${tournament.matches.length}</b></article><article><span>ĐÃ CHỐT</span><b>${tournament.matches.filter(m=>m.status==="completed").length}</b></article><article><span>MIỄN VÒNG</span><b>${tournament.byeAdvancers.length}</b></article></div>
      <div class="badminton-section"><div class="section-head"><div><h3>Lịch thi đấu</h3><p class="workspace-subtitle">Nhập lịch theo từng dòng: YYYY-MM-DDTHH:mm:ssZ | tên sân</p></div></div>
        ${canManage?'<form id="badminton-schedule" class="badminton-form"><label>Khung giờ và sân<textarea name="slots" rows="3" placeholder="2026-12-01T08:00:00Z | Sân 1&#10;2026-12-01T09:00:00Z | Sân 1"></textarea></label><div class="date-row"><label>Nghỉ tối thiểu (phút)<input name="restMinutes" type="number" min="0" value="30"></label><label>Trận tối đa/ngày<input name="maxMatchesPerDay" type="number" min="1" value="12"></label></div><button class="quiet" type="submit">Tự động xếp sân và giờ</button></form>':""}
        <div class="badminton-match-list">${matches||'<p class="form-hint">Chưa có trận trong nhánh hiện tại.</p>'}</div>
      </div>
      <div class="badminton-section"><div class="section-head"><div><h3>Bảng xếp hạng</h3><p class="workspace-subtitle">2 điểm/trận thắng · ưu tiên hiệu số set rồi hiệu số điểm</p></div></div>${standings}</div>
      ${tournament.format!=="round-robin"&&canManage?'<div class="badminton-section"><h3>Tạo vòng loại trực tiếp</h3><form id="badminton-knockout" class="badminton-form"><label>Mã VĐV/đội đủ điều kiện — mỗi dòng một mã<textarea name="qualifiers" rows="3" placeholder="A01&#10;A02&#10;A03"></textarea></label><label>Số vòng<input name="round" type="number" min="1" value="2"></label><button class="quiet" type="submit">Tạo cặp đấu tiếp theo</button></form></div>':""}
    </section>`;
}

export function bindBadmintonWorkspace(event: Event, canManage: boolean, save: SaveTournament): void {
  const create = document.querySelector<HTMLFormElement>("#badminton-create");
  create?.addEventListener("submit", async e => {
    e.preventDefault(); if (!canManage) return;
    const form = new FormData(create);
    const entrants = String(form.get("entrants")??"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>{
      const [id,name,seed] = line.split("|").map(value=>value.trim());
      return {id,name, ...(seed?{seed:Number(seed)}:{})};
    });
    const config: TournamentConfig = {
      id: event.id, title: String(form.get("title")??"").trim(),
      format: String(form.get("format")) as TournamentConfig["format"],
      matchFormat: String(form.get("matchFormat")) as FormatId, entrants,
      groupCount: Number(form.get("groupCount"))
    };
    try { await save(createTournament(config)); }
    catch(error) { alert(error instanceof Error?error.message:"Không thể tạo giải đấu."); }
  });
  document.querySelectorAll<HTMLFormElement>(".badminton-result").forEach(form=>form.addEventListener("submit",async e=>{
    e.preventDefault();if(!canManage)return;
    const data=new FormData(form),number=(key:string)=>Number(data.get(key));
    const sets=[{a:number("a1"),b:number("b1")},{a:number("a2"),b:number("b2")}];
    if(data.get("a3")!==""&&data.get("b3")!=="")sets.push({a:number("a3"),b:number("b3")});
    try{const current=event.badmintonTournament!;await save(recordTournamentResult(current,form.dataset.match!,sets));}
    catch(error){alert(error instanceof Error?error.message:"Không thể lưu tỷ số.");}
  }));
  document.querySelector<HTMLFormElement>("#badminton-schedule")?.addEventListener("submit",async e=>{
    e.preventDefault();if(!canManage)return;
    const form=new FormData(e.currentTarget as HTMLFormElement);
    const slots=String(form.get("slots")??"").split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(line=>{
      const [startsAt,court]=line.split("|").map(value=>value.trim());return {startsAt,court};
    });
    try{await save(scheduleTournamentMatches(event.badmintonTournament!,slots,{restMinutes:Number(form.get("restMinutes")),maxMatchesPerDay:Number(form.get("maxMatchesPerDay"))}));}
    catch(error){alert(error instanceof Error?error.message:"Không thể xếp lịch.");}
  });
  document.querySelector<HTMLFormElement>("#badminton-knockout")?.addEventListener("submit",async e=>{
    e.preventDefault();if(!canManage)return;
    const form=new FormData(e.currentTarget as HTMLFormElement);
    const qualifiers=String(form.get("qualifiers")??"").split(/\r?\n/).map(value=>value.trim()).filter(Boolean);
    try{const current=event.badmintonTournament!,next=createKnockoutRound(current,qualifiers,Number(form.get("round")));await save({...current,matches:[...current.matches,...next.matches],byeAdvancers:[...current.byeAdvancers,...next.byeAdvancers]});}
    catch(error){alert(error instanceof Error?error.message:"Không thể tạo vòng đấu.");}
  });
  document.querySelector("#badminton-export")?.addEventListener("click",()=>{
    const csv=tournamentReportCsv(event.badmintonTournament!);
    const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"}));
    const link=document.createElement("a");link.href=url;link.download=(event.badmintonTournament!.title.replace(/[^a-z0-9-_]+/gi,"-")||"badminton-tournament")+".csv";link.click();URL.revokeObjectURL(url);
  });
}
