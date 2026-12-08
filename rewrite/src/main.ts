import JSZip from "jszip";
Object.assign(window, { JSZip });
import "./ui.css";
import "./report-studio.css";
import "./competition-operations.css";
import {renderReportDesigner,bindReportDesigner} from "./modules/report-studio/workspace";
import {createFirebaseAuthPort,createFirebaseEventRepository,setFirebaseTenantMember,assignFirebaseTeamManagerRegistrations,listFirebaseTenantMembers} from "./core/firebase-client";
import {renderPublicRegistration} from "./modules/competition-operations/public-registration";
import {EventService} from "./core/event-service";
import {roleForScope} from "./core/policy";
import type {Event} from "./core/domain";
import {bindBadmintonWorkspace,renderBadmintonWorkspace} from "./modules/badminton/workspace";
import type {Tournament} from "./modules/badminton/tournament";
import {bindTeamSportWorkspace,renderTeamSportWorkspace} from "./modules/team-sports/workspace";
import type {TeamSportCompetition} from "./modules/team-sports/competition";
import {bindActivityWorkspace,renderActivityWorkspace} from "./modules/activity-program/workspace";
import type {ActivityProgram} from "./modules/activity-program/program";
import {filterEvents,upcomingEvents,countEventStatuses} from "./core/event-dashboard";
import {validateEventDraft} from "./core/event-form";
import {bindOperationsWorkspace,renderOperationsWorkspace} from "./modules/competition-operations/workspace";
import {defaultOps,type CompetitionOps} from "./modules/competition-operations/operations";
import {MODULES} from "./modules/registry";
import {workspaceKindForModule} from "./modules/workspace-routing";
import {createDemoWorkspaces,validateDemoWorkspaces} from "./modules/demo-workspaces";
import {normalizeActorScopes} from "./core/actor-scopes";

type ModuleKey = Event["module"];
type EventStatus = Event["status"];
type HubEvent = Event;
const modules:{id:ModuleKey;name:string;description:string;icon:string}[]=(Object.keys(MODULES) as ModuleKey[]).map(id=>({id,name:MODULES[id].label,description:MODULES[id].description,icon:MODULES[id].icon}));
const app=document.querySelector<HTMLDivElement>("#app");
if(!app)throw new Error("Missing #app");
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
let events:HubEvent[]=[];
let selected:ModuleKey|"all"="all";
let query="";
let statusFilter:EventStatus|"all"="all";
let dateFrom="";
let dateTo="";
let eventFormError="";
let eventSaving=false;
let selectedBadmintonEventId:string|null=null;
let selectedTeamEventId:string|null=null;
let selectedActivityEventId:string|null=null;
let selectedReportEventId:string|null=null;
let selectedOpsEventId:string|null=null;
const today=()=>new Date().toISOString().slice(0,10);
const statusLabel=(s:EventStatus)=>s==="draft"?"Bản nháp":s==="active"?"Đang diễn ra":"Đã kết thúc";
const authPort=createFirebaseAuthPort();
let authSession=authPort?.current()??{actor:null,loading:false,error:"Firebase Auth chưa được cấu hình. Đăng nhập đang tắt."};
let authActionError="";
let eventService:EventService|null=null;
let persistenceScope="";
let persistenceLoading=false;
let persistenceError="";
let persistenceMode:"demo"|"choose-scope"|"firebase"="demo";
let persistenceRevision=0;
const actorScopes=()=>normalizeActorScopes(authSession.actor?.scopes);
// Unauthenticated preview is an isolated in-memory demo. Never elevate an authenticated Firebase session.
const activeRole=()=>authSession.actor&&persistenceScope?roleForScope(authSession.actor,persistenceScope):"viewer";
const operationsRole=():string=>authPort?activeRole():"admin";
function render(){if(new URLSearchParams(location.search).get("register")==="1"){renderPublicRegistration(app!,new URLSearchParams(location.search));return;}
 const visible=filterEvents(events,{query,module:selected,status:statusFilter,from:dateFrom,to:dateTo});
 const counts=countEventStatuses(events);
 const upcoming=upcomingEvents(events,today(),4);
 const featured=events.find(e=>e.status==="active")??upcoming[0];
 const scopes=actorScopes();
 const canManageEvents=!authPort||(Boolean(eventService)&&(activeRole()==="admin"||activeRole()==="organizer"));
 const canDeleteEvents=!authPort||activeRole()==="admin";
 const canManageTenant=Boolean(authSession.actor&&persistenceMode==="firebase"&&activeRole()==="admin");
 const authMarkup=!authPort?'<strong>DEMO ADMIN · TOÀN QUYỀN</strong><span>Đang mở workspace ở chế độ demo; dữ liệu chỉ tồn tại trong phiên này.</span>':authSession.loading?'<strong>Đang khôi phục phiên đăng nhập…</strong>':authSession.actor?'<strong>Đã xác thực</strong><span>'+esc(authSession.actor.uid)+' · '+activeRole()+'</span><button class="quiet" id="sign-out" type="button">Đăng xuất</button>':'<form id="auth-form"><label>Email<input name="email" type="email" autocomplete="username" required placeholder="you@example.com"></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><button class="primary" type="submit">Đăng nhập</button></form>';
 const scopeMarkup=authSession.actor&&scopes.length>1?'<label class="scope-picker">TENANT SCOPE<select id="scope-select"><option value="">Chọn scope…</option>'+scopes.map(scope=>'<option value="'+esc(scope)+'" '+(persistenceScope===scope?"selected":"")+'>'+esc(scope)+'</option>').join("")+'</select></label>':"";
 const persistenceMessage=persistenceLoading?"Đang tải sự kiện từ Firebase RTDB…":persistenceMode==="firebase"?"Đang dùng Firebase RTDB · scope "+persistenceScope:persistenceMode==="choose-scope"?"Tài khoản có nhiều scope. Hãy chọn scope để mở dữ liệu.":persistenceError||"Chế độ demo: dữ liệu chỉ lưu trong bộ nhớ phiên, chưa ghi Firebase.";
 app!.innerHTML=`
 <div class="app-shell">
  <aside class="sidebar"><a class="wordmark" href="#" aria-label="TOPKEY Activity Hub">TOPKEY<span>Activity Hub</span></a><div class="side-label">WORKSPACE</div><button class="nav-item ${selected==="all"?"active":""}" data-filter="all">◫ <span>Tổng quan</span></button><div class="side-label">MODULE</div>${modules.map(m=>`<button class="nav-item ${selected===m.id?"active":""}" data-filter="${m.id}"><span class="nav-icon">${m.icon}</span><span>${m.name}</span></button>`).join("")}<div class="side-foot">SPORTS MANAGEMENT<br><span>Activity Hub · vNext</span></div></aside>
  <main class="main">
   <header class="header"><div><div class="eyebrow">TOPKEY  /  TRUNG TÂM ĐIỀU HÀNH</div>${selected!=="all"?'<button class="quiet" id="nav-back" type="button">← Tổng quan</button>':""}<h1>${selected==="all"?"Không gian hoạt động":modules.find(m=>m.id===selected)?.name}</h1><p>Theo dõi giải đấu, lịch hoạt động và kết quả của bạn.</p></div><div class="header-mark">TK<span>●</span></div></header>
   <section class="auth-panel" aria-label="Phiên đăng nhập"><div class="auth-copy"><div class="eyebrow">IDENTITY & SESSION</div><strong>Danh tính người dùng</strong><small>${!authPort?"Demo Admin đang bật. Firebase Auth tạm thời được bỏ qua; không có dữ liệu nào được ghi lên Firebase.":authSession.error?esc(authSession.error):"Phiên xác thực được quản lý bởi Firebase Authentication."}</small></div><div class="auth-controls">${authMarkup}${scopeMarkup}${authActionError?'<span class="auth-error">'+esc(authActionError)+'</span>':""}</div></section>
   <section class="tenant-admin" aria-label="Quản trị tenant" ${canManageTenant?'':'hidden'}>
    <div><div class="eyebrow">TENANT ADMINISTRATION</div><h2>Quản trị thành viên & phân quyền</h2><p>Chỉ Admin của tenant đang chọn mới được gọi các thao tác quản trị. Mỗi thay đổi được xác thực lại ở Cloud Functions.</p></div>
    <form id="tenant-member-form">
      <label>Firebase UID<input name="uid" required minlength="1" maxlength="128" autocomplete="off" placeholder="UID tài khoản đã đăng ký"></label>
      <label>Vai trò<select name="role"><option value="organizer">Organizer</option><option value="umpire">Umpire</option><option value="team_manager">Team Manager</option><option value="viewer">Viewer</option><option value="admin">Admin</option></select></label>
      <label class="inline-check"><input name="active" type="checkbox" checked> Thành viên đang hoạt động</label>
      <button class="primary" type="submit">Lưu quyền thành viên</button>
      <p id="tenant-member-result" role="status" aria-live="polite"></p>
    </form>
    <div class="tenant-members-panel">
      <div class="tenant-members-heading"><h3>Danh sách thành viên</h3><button class="quiet" id="refresh-tenant-members" type="button">Tải / làm mới</button></div>
      <p class="tenant-members-hint">Chỉ hiển thị UID, vai trò và trạng thái. Thông tin liên hệ và dữ liệu hồ sơ không được trả về từ API này.</p>
      <div id="tenant-members-list" aria-live="polite"><p>Nhấn “Tải / làm mới” để xem thành viên tenant.</p></div>
    </div>
    <form id="team-manager-assignment-form">
      <label>UID Team Manager<input name="uid" required maxlength="128" placeholder="UID thành viên có vai trò Team Manager"></label>
      <label>Event ID<input name="eventId" required maxlength="128" placeholder="ID sự kiện"></label>
      <label>Registration IDs đã duyệt<textarea name="registrationIds" required rows="3" placeholder="Mỗi ID một dòng hoặc phân cách bằng dấu phẩy"></textarea></label>
      <button class="primary" type="submit">Gán hồ sơ cho Team Manager</button>
      <p id="team-manager-result" role="status" aria-live="polite"></p>
    </form>
   </section>
   <section class="notice"><strong>${persistenceMode==="firebase"?"Firebase RTDB":"Workspace"}</strong><span>${esc(persistenceMessage)}. Quyền ghi sự kiện trong chế độ Firebase chỉ dành cho Admin; RTDB Security Rules vẫn là lớp bắt buộc.</span>${persistenceError?'<button class="quiet" id="retry-load" type="button">Thử tải lại</button>':""}</section>
   ${!authPort&&persistenceMode==="demo"&&events.length===0?'<section class="demo-seed-panel"><div><strong>Trải nghiệm nhanh 7 workspace</strong><p>Nạp dữ liệu minh họa vào bộ nhớ phiên để mở từng module. Dữ liệu demo không ghi Firebase và sẽ mất khi tải lại trang.</p></div><button class="primary" id="load-demo-workspaces" type="button">Nạp 7 workspace demo</button></section>':!authPort&&persistenceMode==="demo"&&events.length>0&&events.every(event=>event.id.startsWith("demo-"))?'<section class="demo-seed-panel"><div><strong>Đang dùng dữ liệu demo cô lập</strong><p>'+events.length+' workspace demo đang ở trong bộ nhớ phiên. Reset sẽ xóa dữ liệu demo hiện tại, không tác động Firebase.</p></div><button class="quiet" id="reset-demo-workspaces" type="button">Đặt lại dữ liệu demo</button></section>':""}
   <section class="metrics"><article><span>TỔNG SỰ KIỆN</span><b>${counts.total}</b></article><article><span>ĐANG DIỄN RA</span><b>${counts.active}</b></article><article><span>BẢN NHÁP</span><b>${counts.draft}</b></article><article><span>ĐÃ KẾT THÚC</span><b>${counts.completed}</b></article></section>
   <section class="featured-activity" aria-label="Hoạt động nổi bật"><div class="featured-copy"><div class="eyebrow">FEATURED ACTIVITY</div><h2>${featured?esc(featured.title):"Không gian sẵn sàng cho hoạt động mới"}</h2><p>${featured?`${modules.find(m=>m.id===featured.module)?.name??"Hoạt động"} · ${esc(featured.startDate)} · ${statusLabel(featured.status)}`:"Tạo sự kiện hoặc nạp dữ liệu demo để xem lịch, kết quả và workspace tại đây."}</p><div class="featured-actions">${featured?`<button class="primary" id="featured-open" type="button">Mở hoạt động ↗</button>`:""}<button class="quiet" id="featured-create" type="button">＋ Tạo sự kiện</button></div></div><div class="featured-art" aria-hidden="true"><span>TOPKEY</span><strong>PLAY<br>TOGETHER</strong><i>ACTIVITY HUB · 2026</i></div></section>
   <section class="upcoming-panel"><div class="upcoming-title"><div><div class="eyebrow">UP NEXT</div><h2>Lịch hoạt động gần nhất</h2></div><span>${upcoming.length} sự kiện</span></div>${upcoming.length?`<div class="upcoming-list">${upcoming.map(e=>`<article><span class="upcoming-date">${esc(e.startDate)}</span><div><strong>${esc(e.title)}</strong><small>${modules.find(m=>m.id===e.module)?.name} · ${statusLabel(e.status)}</small></div></article>`).join("")}</div>`:`<p class="upcoming-empty">Chưa có hoạt động sắp tới. Lịch sẽ xuất hiện khi có sự kiện thực tế.</p>`}</section>
   <section class="section-head"><div><div class="eyebrow">EVENT MANAGEMENT</div><h2>Sự kiện của bạn</h2></div>${canManageEvents?'<button class="primary" id="new-event">＋ Tạo sự kiện</button>':""}</section>
   <div class="filters"><input id="search" placeholder="Tìm sự kiện hoặc module…" aria-label="Tìm sự kiện" value="${esc(query)}"><select id="module-filter" aria-label="Lọc module"><option value="all">Tất cả module</option>${modules.map(m=>`<option value="${m.id}" ${selected===m.id?"selected":""}>${m.name}</option>`).join("")}</select><select id="status-filter" aria-label="Lọc trạng thái"><option value="all">Mọi trạng thái</option><option value="draft" ${statusFilter==="draft"?"selected":""}>Bản nháp</option><option value="active" ${statusFilter==="active"?"selected":""}>Đang diễn ra</option><option value="completed" ${statusFilter==="completed"?"selected":""}>Đã kết thúc</option></select><label class="date-filter">Từ ngày<input id="date-from" type="date" value="${dateFrom}"></label><label class="date-filter">Đến ngày<input id="date-to" type="date" value="${dateTo}"></label><button class="quiet" id="clear-filters" type="button">Xóa bộ lọc</button></div><div class="filter-summary" aria-live="polite">Hiển thị <strong>${visible.length}</strong> / ${events.length} sự kiện</div>
   <section id="event-list" class="event-list">${persistenceLoading?'<div class="empty"><h3>Đang tải dữ liệu…</h3></div>':visible.length?visible.map(e=>`<article class="event-card"><div class="event-symbol">${modules.find(m=>m.id===e.module)?.icon}</div><div class="event-info"><div class="event-meta">${modules.find(m=>m.id===e.module)?.name} <span class="pill ${e.status}">${statusLabel(e.status)}</span></div><h3>${esc(e.title)}</h3><p>${esc(e.startDate)} — ${esc(e.endDate)}</p></div>${e.module==="volleyball"?"":`<button class="quiet" data-ops-open="${e.id}">Điều hành giải</button>`}${e.module==="badminton"?`<button class="quiet" data-badminton-open="${e.id}">Mở workspace chuyên môn</button>`:workspaceKindForModule(e.module)==="team"?`<button class="quiet" data-team-open="${e.id}">Mở workspace chuyên môn</button>`:workspaceKindForModule(e.module)==="activity"?`<button class="quiet" data-activity-open="${e.id}">Mở workspace chuyên môn</button>`:""}<button class="quiet" data-report-open="${e.id}">Thiết kế báo cáo</button>${canManageEvents?`<div class="event-actions"><button class="quiet" data-status="${e.id}">${e.status==="draft"?"Kích hoạt":e.status==="active"?"Kết thúc":"Mở lại"}</button>${canDeleteEvents?`<button class="quiet danger" data-delete="${e.id}" aria-label="Xóa ${esc(e.title)}">Xóa</button>`:""}</div>`:""}</article>`).join(""):`<div class="empty"><div class="empty-icon">＋</div><h3>${query?"Không tìm thấy sự kiện":"Chưa có sự kiện nào"}</h3><p>${query?"Thử từ khóa khác hoặc đổi bộ lọc.":"Tạo sự kiện đầu tiên để bắt đầu quản lý hoạt động."}</p>${canManageEvents?'<button class="primary" id="empty-create">Tạo sự kiện</button>':""}</div>`}</section>
   ${selectedBadmintonEventId&&events.find(e=>e.id===selectedBadmintonEventId)?.module==="badminton"?renderBadmintonWorkspace(events.find(e=>e.id===selectedBadmintonEventId)!,canManageEvents):""}
   ${selectedTeamEventId&&events.find(e=>e.id===selectedTeamEventId)&&workspaceKindForModule(events.find(e=>e.id===selectedTeamEventId)!.module)==="team"?renderTeamSportWorkspace(events.find(e=>e.id===selectedTeamEventId)!,canManageEvents):""}
${selectedActivityEventId&&events.find(e=>e.id===selectedActivityEventId)&&workspaceKindForModule(events.find(e=>e.id===selectedActivityEventId)!.module)==="activity"?renderActivityWorkspace(events.find(e=>e.id===selectedActivityEventId)!,canManageEvents):""}
   ${selectedOpsEventId&&events.find(e=>e.id===selectedOpsEventId)?renderOperationsWorkspace(events.find(e=>e.id===selectedOpsEventId)!,events.find(e=>e.id===selectedOpsEventId)!.competitionOps??defaultOps(events.find(e=>e.id===selectedOpsEventId)!.module),operationsRole(),persistenceScope):""}
   ${selectedReportEventId&&events.find(e=>e.id===selectedReportEventId)?renderReportDesigner(events.find(e=>e.id===selectedReportEventId)!):""}
   <section class="section-head module-heading"><div><div class="eyebrow">SEVEN SPECIALIZED WORKSPACES</div><h2>Chọn module hoạt động</h2></div></section>
   <section class="module-grid h105-sport-cards" aria-label="Chọn Workspace theo môn thể thao">${([
    {id:"football",badge:"VNEXT · U122 · FULL PARITY",icon:"⚽",name:"Bóng đá",description:"Đội, check-in, lịch vòng tròn, Smart Scheduler, sân/trọng tài, chấm bàn thắng, BXH, Live, tài chính và audit.",open:"Mở Football VNext →"},
    {id:"badminton",badge:"U122 · H90 · BADMINTON CONSOLIDATED",icon:"🏸",name:"Cầu lông",description:"Nguyên gói Badminton VNext mới nhất: multi-court, trọng tài, nhập tỷ số nhanh tại lịch, chính sách đội bỏ cuộc/BXH, Smart Scheduler theo khung giờ VĐV, lọc nhanh màn trọng tài, STT trận theo ngày, Live/BLV và finance.",open:"Mở Badminton VNext →"},
    {id:"volleyball",badge:"VNEXT · U122 · FULL PARITY",icon:"🏐",name:"Bóng chuyền",description:"Best-of-5, set 25 điểm và set quyết định 15 điểm, sân/trọng tài, lịch thông minh, BXH, Live và vận hành giải.",open:"Mở Volleyball VNext →"},
    {id:"running",badge:"VNEXT · U122 · FULL PARITY",icon:"🏃",name:"Chạy bộ",description:"VĐV, cự ly, lượt chạy, làn/khu, nhập thời gian, xếp hạng thành tích, Smart Scheduler, QR đăng ký và Live.",open:"Mở Running VNext →"},
    {id:"handmade",badge:"VNEXT · U122 · FULL PARITY",icon:"🧶",name:"DIY / Handmade",description:"Thí sinh/đội, khu trưng bày, lượt chấm, điểm giám khảo, xếp hạng, lịch, đăng ký QR, tài chính và audit.",open:"Mở Handmade VNext →"},
    {id:"shuttle",badge:"VNEXT · U122 · FULL PARITY",icon:"🪶",name:"Đá cầu",description:"Đơn/đôi/mix, chấm set rally point, sân/trọng tài, BXH, Smart Scheduler nhiều đội, Live/BLV và finance.",open:"Mở Shuttlecock VNext →"},
    {id:"cooking",badge:"VNEXT · U122 · FULL PARITY",icon:"👨‍🍳",name:"Nấu ăn",description:"Đội thi, bếp/khu thi, lượt chấm, điểm giám khảo, lịch thông minh, QR đăng ký, Live, tài chính và audit.",open:"Mở Cooking VNext →"}
   ] as const).map((m,i)=>`<button type="button" class="sport h105-sport-card ${m.id}" data-open="${m.id}" aria-label="${m.open}"><span class="badge">${m.badge}</span><span class="emoji" aria-hidden="true">${m.icon}</span><h3>${m.name}</h3><p>${m.description}</p><span class="open">${m.open}</span></button>`).join("")}</section>
   <footer>TOPKEY ACTIVITY HUB <span>${persistenceMode==="firebase"?"Firebase RTDB · "+esc(persistenceScope):"Không ghi dữ liệu production"}</span></footer>
  </main>
 </div>
 <dialog id="event-dialog"><form id="event-form" aria-describedby="event-form-error"><div class="dialog-top"><div><div class="eyebrow">NEW ACTIVITY</div><h2>Tạo sự kiện</h2></div><button type="button" class="close" id="close-dialog" aria-label="Đóng">×</button></div><label>Tên sự kiện<input name="title" required maxlength="100" placeholder="Ví dụ: Giải cầu lông TOPKEY 2026"></label><label>Module<select name="module" required>${modules.map(m=>`<option value="${m.id}" ${selected===m.id?"selected":""}>${m.name}</option>`).join("")}</select></label><div class="date-row"><label>Ngày bắt đầu<input id="event-start-date" name="startDate" type="date" required value="${today()}"></label><label>Ngày kết thúc<input id="event-end-date" name="endDate" type="date" required min="${today()}" value="${today()}"></label></div><p class="form-error" id="event-form-error" role="alert" aria-live="assertive" tabindex="-1">${esc(eventFormError)}</p><div class="dialog-actions"><button type="button" class="quiet" id="cancel-dialog">Hủy</button><button class="primary" id="event-submit" type="submit" ${eventSaving?"disabled":""}>${eventSaving?"Đang lưu…":"Tạo bản nháp"}</button></div><p class="form-hint">${persistenceMode==="firebase"?"Sự kiện sẽ được lưu trong Firebase RTDB theo scope đã chọn.":"Sự kiện được tạo trong phiên demo."}</p></form></dialog>`;
 const dialog=document.querySelector<HTMLDialogElement>("#event-dialog");
 const open=()=>{eventFormError="";const form=document.querySelector<HTMLFormElement>("#event-form");form?.reset();const start=document.querySelector<HTMLInputElement>("#event-start-date");const end=document.querySelector<HTMLInputElement>("#event-end-date");if(start&&end){start.value=today();end.value=today();end.min=start.value;}const error=document.querySelector<HTMLElement>("#event-form-error");if(error)error.textContent="";dialog?.showModal();};
 document.querySelector("#nav-back")?.addEventListener("click",()=>{selected="all";clearWorkspaceSelection();render();window.scrollTo({top:0,behavior:"smooth"});});
document.querySelector("#retry-load")?.addEventListener("click",()=>{if(authSession.actor&&persistenceScope)void activateScope(persistenceScope);else{persistenceError="";render();}});
document.querySelector("#new-event")?.addEventListener("click",open);
 document.querySelector("#featured-create")?.addEventListener("click",open);
 document.querySelector("#featured-open")?.addEventListener("click",()=>{if(featured)launchModule(featured.module);});
 document.querySelector("#empty-create")?.addEventListener("click",open);
 document.querySelector("#close-dialog")?.addEventListener("click",()=>dialog?.close());
 document.querySelector("#cancel-dialog")?.addEventListener("click",()=>{eventFormError="";dialog?.close();});
 document.querySelector<HTMLInputElement>("#event-start-date")?.addEventListener("change",e=>{const start=e.currentTarget as HTMLInputElement;const end=document.querySelector<HTMLInputElement>("#event-end-date");if(end){end.min=start.value;if(end.value&&end.value<start.value){end.setCustomValidity("Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.");}else end.setCustomValidity("");}});
 document.querySelector<HTMLInputElement>("#event-end-date")?.addEventListener("change",e=>{const end=e.currentTarget as HTMLInputElement;end.setCustomValidity("");});
 document.querySelector<HTMLFormElement>("#event-form")?.addEventListener("submit",async e=>{
  e.preventDefault();if(eventSaving)return;const form=e.currentTarget as HTMLFormElement;const f=new FormData(form);
  const title=String(f.get("title")||""),startDate=String(f.get("startDate")),endDate=String(f.get("endDate"));
  const errors=validateEventDraft({title,startDate,endDate});const firstError=Object.keys(errors)[0] as keyof typeof errors|undefined;
  if(firstError){eventFormError=errors[firstError]||"Vui lòng kiểm tra lại thông tin.";const errorNode=document.querySelector<HTMLElement>("#event-form-error");if(errorNode)errorNode.textContent=eventFormError;const target=form.elements.namedItem(firstError) as HTMLElement|null;target?.setAttribute("aria-invalid","true");target?.focus();return;}
  form.querySelectorAll("[aria-invalid=true]").forEach(node=>node.removeAttribute("aria-invalid"));
  const module=f.get("module") as ModuleKey;const event:HubEvent={id:crypto.randomUUID(),title:title.trim(),module,startDate,endDate,status:"draft",participants:[],matches:[],competitionOps:defaultOps(module)};
  eventSaving=true;const submit=form.querySelector<HTMLButtonElement>("#event-submit");if(submit){submit.disabled=true;submit.textContent="Đang lưu…";}
  try{if(eventService&&authSession.actor&&persistenceScope){await eventService.create(authSession.actor,persistenceScope,event);await reloadEvents();}else{events.unshift(event);}}
  catch(error){persistenceError=error instanceof Error?error.message:"Không thể lưu sự kiện";eventFormError="Không thể lưu sự kiện. "+persistenceError+". Dữ liệu bạn đã nhập vẫn được giữ lại.";eventSaving=false;const errorNode=document.querySelector<HTMLElement>("#event-form-error");if(errorNode)errorNode.textContent=eventFormError;const retry=form.querySelector<HTMLButtonElement>("#event-submit");if(retry){retry.disabled=false;retry.textContent="Thử lưu lại";}errorNode?.focus();return;}
  eventSaving=false;eventFormError="";query="";selected="all";dialog?.close();render();
 });
 document.querySelector<HTMLSelectElement>("#scope-select")?.addEventListener("change",e=>{const scope=(e.target as HTMLSelectElement).value;if(scope)void activateScope(scope);});
 document.querySelector<HTMLInputElement>("#search")?.addEventListener("input",e=>{query=(e.target as HTMLInputElement).value;const pos=(e.target as HTMLInputElement).selectionStart;render();const input=document.querySelector<HTMLInputElement>("#search");input?.focus();input?.setSelectionRange(pos,pos);});
 document.querySelector<HTMLSelectElement>("#module-filter")?.addEventListener("change",e=>{selected=(e.target as HTMLSelectElement).value as ModuleKey|"all";render();});
 document.querySelector<HTMLSelectElement>("#status-filter")?.addEventListener("change",e=>{statusFilter=(e.target as HTMLSelectElement).value as EventStatus|"all";render();});
 document.querySelector<HTMLInputElement>("#date-from")?.addEventListener("change",e=>{dateFrom=(e.target as HTMLInputElement).value;render();});
 document.querySelector<HTMLInputElement>("#date-to")?.addEventListener("change",e=>{dateTo=(e.target as HTMLInputElement).value;render();});
 document.querySelector("#clear-filters")?.addEventListener("click",()=>{query="";selected="all";statusFilter="all";dateFrom="";dateTo="";render();});

 document.querySelector<HTMLButtonElement>("#load-demo-workspaces")?.addEventListener("click",()=>{
  if(authPort||persistenceMode!=="demo"||events.length)return;
  const demoEvents=createDemoWorkspaces();
  const integrityErrors=validateDemoWorkspaces(demoEvents);
  if(integrityErrors.length){persistenceError="Không thể nạp demo: "+integrityErrors.join(", ");render();return;}
  events=demoEvents;
  selected="all";query="";statusFilter="all";dateFrom="";dateTo="";
  render();
  document.querySelector("#event-list")?.scrollIntoView({behavior:"smooth",block:"start"});
 });
 document.querySelector<HTMLButtonElement>("#reset-demo-workspaces")?.addEventListener("click",()=>{
  const isIsolatedDemo=!authPort&&persistenceMode==="demo"&&events.length>0&&events.every(event=>event.id.startsWith("demo-"));
  if(!isIsolatedDemo)return;
  if(!window.confirm("Đặt lại toàn bộ dữ liệu demo trong phiên này? Dữ liệu Firebase và tenant thật không bị ảnh hưởng."))return;
  events=[];
  selected="all";query="";statusFilter="all";dateFrom="";dateTo="";
  eventFormError="";persistenceError="";
  selectedBadmintonEventId=null;selectedTeamEventId=null;selectedActivityEventId=null;selectedReportEventId=null;selectedOpsEventId=null;
  clearWorkspaceSelection();
  render();
  window.scrollTo({top:0,behavior:"smooth"});
 });
 document.querySelectorAll<HTMLElement>("[data-open]").forEach(b=>b.addEventListener("click",()=>launchModule(b.dataset.open as ModuleKey)));
document.querySelectorAll<HTMLElement>("[data-filter]").forEach(b=>b.addEventListener("click",()=>{const value=b.dataset.filter as ModuleKey|"all";if(value==="all"){selected="all";clearWorkspaceSelection();render();window.scrollTo({top:0,behavior:"smooth"});}else launchModule(value);}));
 document.querySelectorAll<HTMLElement>("[data-delete]").forEach(b=>b.addEventListener("click",()=>{if(confirm("Xóa sự kiện?"))void deleteEvent(b.dataset.delete||"");}));
 document.querySelectorAll<HTMLElement>("[data-status]").forEach(b=>b.addEventListener("click",()=>void changeStatus(b.dataset.status||"")));
 document.querySelectorAll<HTMLElement>("[data-badminton-open]").forEach(b=>b.addEventListener("click",()=>{clearWorkspaceSelection();selectedBadmintonEventId=b.dataset.badmintonOpen||null;selected="badminton";render();document.querySelector(".badminton-workspace")?.scrollIntoView({behavior:"smooth",block:"start"});}));
 document.querySelectorAll<HTMLElement>("[data-team-open]").forEach(b=>b.addEventListener("click",()=>{clearWorkspaceSelection();selectedTeamEventId=b.dataset.teamOpen||null;selected=events.find(e=>e.id===selectedTeamEventId)!.module;render();document.querySelector(".team-workspace")?.scrollIntoView({behavior:"smooth",block:"start"});}));
 document.querySelectorAll<HTMLElement>("[data-ops-open]").forEach(b=>b.addEventListener("click",()=>{clearWorkspaceSelection();selectedOpsEventId=b.dataset.opsOpen||null;const targetEvent=events.find(event=>event.id===selectedOpsEventId);if(targetEvent)selected=targetEvent.module;render();document.querySelector(".ops-workspace")?.scrollIntoView({behavior:"smooth",block:"start"});}));
 document.querySelectorAll<HTMLElement>("[data-report-open]").forEach(b=>b.addEventListener("click",()=>{clearWorkspaceSelection();selectedReportEventId=b.dataset.reportOpen||null;render();document.querySelector(".report-designer")?.scrollIntoView({behavior:"smooth",block:"start"});}));
 document.querySelectorAll<HTMLElement>("[data-activity-open]").forEach(b=>b.addEventListener("click",()=>{clearWorkspaceSelection();selectedActivityEventId=b.dataset.activityOpen||null;selected=events.find(e=>e.id===selectedActivityEventId)!.module;render();document.querySelector(".activity-workspace")?.scrollIntoView({behavior:"smooth",block:"start"});}));
 const selectedBadminton=events.find(e=>e.id===selectedBadmintonEventId);
 const selectedTeam=events.find(e=>e.id===selectedTeamEventId);
 const selectedActivity=events.find(e=>e.id===selectedActivityEventId);
 const selectedReport=events.find(e=>e.id===selectedReportEventId);
 const selectedOps=events.find(e=>e.id===selectedOpsEventId);
 if(selectedBadminton?.module==="badminton")bindBadmintonWorkspace(selectedBadminton,canManageEvents,async(tournament: Tournament)=>{const updated={...selectedBadminton,badmintonTournament:tournament};if(eventService&&authSession.actor&&persistenceScope){await eventService.update(authSession.actor,persistenceScope,selectedBadminton.id,{badmintonTournament:tournament});await reloadEvents();}else{events=events.map(item=>item.id===selectedBadminton.id?updated:item);}render();});
 if(selectedTeam&&workspaceKindForModule(selectedTeam.module)==="team")bindTeamSportWorkspace(selectedTeam,canManageEvents,async(competition:TeamSportCompetition)=>{const updated={...selectedTeam,teamCompetition:competition};if(eventService&&authSession.actor&&persistenceScope){await eventService.update(authSession.actor,persistenceScope,selectedTeam.id,{teamCompetition:competition});await reloadEvents();}else{events=events.map(item=>item.id===selectedTeam.id?updated:item);}render();});
 if(selectedActivity&&workspaceKindForModule(selectedActivity.module)==="activity")bindActivityWorkspace(selectedActivity,canManageEvents,async(program:ActivityProgram)=>{const updated={...selectedActivity,activityProgram:program};if(eventService&&authSession.actor&&persistenceScope){await eventService.update(authSession.actor,persistenceScope,selectedActivity.id,{activityProgram:program});await reloadEvents();}else{events=events.map(item=>item.id===selectedActivity.id?updated:item);}render();});
 if(selectedOps)bindOperationsWorkspace(selectedOps,selectedOps.competitionOps??defaultOps(selectedOps.module),operationsRole(),async(competitionOps:CompetitionOps)=>{const updated={...selectedOps,competitionOps};if(eventService&&authSession.actor&&persistenceScope){await eventService.update(authSession.actor,persistenceScope,selectedOps.id,{competitionOps});await reloadEvents();}else{events=events.map(item=>item.id===selectedOps.id?updated:item);}render();},persistenceScope);
 if(selectedReport)bindReportDesigner(document.querySelector(".report-designer")!,selectedReport,()=>{selectedReportEventId=null;render();});
 document.querySelector<HTMLFormElement>("#tenant-member-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget as HTMLFormElement;const data=new FormData(form);const result=document.querySelector<HTMLElement>("#tenant-member-result");if(!result)return;
  const uid=String(data.get("uid")||"").trim();const role=String(data.get("role")||"viewer") as "admin"|"organizer"|"umpire"|"team_manager"|"viewer";const active=data.get("active")==="on";
  result.textContent="Đang cập nhật membership…";
  try{if(!persistenceScope)throw new Error("TENANT_SCOPE_REQUIRED");await setFirebaseTenantMember({scope:persistenceScope,uid,role,active});result.textContent="Đã cập nhật membership. Thành viên cần đăng nhập lại để làm mới phiên và quyền.";form.reset();}catch(error){result.textContent="Không thể cập nhật: "+(error instanceof Error?error.message:"lỗi không xác định");}
 });
 const memberList=document.querySelector<HTMLElement>("#tenant-members-list");
 const refreshMembers=async()=>{
  if(!memberList)return;
  memberList.textContent="Đang tải danh sách thành viên…";
  try{
   if(!persistenceScope)throw new Error("TENANT_SCOPE_REQUIRED");
   const members=await listFirebaseTenantMembers(persistenceScope);
   if(!members.length){memberList.innerHTML='<p>Tenant chưa có thành viên nào.</p>';return;}
   memberList.innerHTML='<div class="tenant-member-table">'+members.map(member=>'<article class="tenant-member-row"><div><strong>'+esc(member.uid)+'</strong><small>'+esc(member.role)+' · '+(member.active?'Đang hoạt động':'Đã vô hiệu hóa')+'</small></div><button class="quiet" type="button" data-edit-member="'+esc(member.uid)+'" data-role="'+esc(member.role)+'" data-active="'+String(member.active)+'">Chỉnh sửa</button></article>').join('')+'</div>';
   memberList.querySelectorAll<HTMLButtonElement>("[data-edit-member]").forEach(button=>button.addEventListener("click",()=>{
    const form=document.querySelector<HTMLFormElement>("#tenant-member-form");if(!form)return;
    (form.elements.namedItem("uid") as HTMLInputElement).value=button.dataset.editMember||"";
    (form.elements.namedItem("role") as HTMLSelectElement).value=button.dataset.role||"viewer";
    (form.elements.namedItem("active") as HTMLInputElement).checked=button.dataset.active==="true";
    form.scrollIntoView({behavior:"smooth",block:"center"});
   }));
  }catch(error){memberList.textContent="Không tải được danh sách: "+(error instanceof Error?error.message:"lỗi không xác định");}
 };
 document.querySelector("#refresh-tenant-members")?.addEventListener("click",()=>void refreshMembers());
 if(canManageTenant)void refreshMembers();
 document.querySelector<HTMLFormElement>("#team-manager-assignment-form")?.addEventListener("submit",async e=>{
  e.preventDefault();const form=e.currentTarget as HTMLFormElement;const data=new FormData(form);const result=document.querySelector<HTMLElement>("#team-manager-result");if(!result)return;
  const uid=String(data.get("uid")||"").trim(),eventId=String(data.get("eventId")||"").trim();const registrationIds=String(data.get("registrationIds")||"").split(/[\r\n,]+/).map(value=>value.trim()).filter(Boolean);
  result.textContent="Đang phân công hồ sơ…";
  try{if(!persistenceScope)throw new Error("TENANT_SCOPE_REQUIRED");await assignFirebaseTeamManagerRegistrations({scope:persistenceScope,eventId,uid,registrationIds});result.textContent="Đã gán "+registrationIds.length+" hồ sơ cho Team Manager.";form.reset();}catch(error){result.textContent="Không thể phân công: "+(error instanceof Error?error.message:"lỗi không xác định");}
 });
 document.querySelector<HTMLFormElement>("#auth-form")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!authPort)return;const form=new FormData(e.currentTarget as HTMLFormElement);
  authActionError="";try{await authPort.signIn(String(form.get("email")||""),String(form.get("password")||""));}catch(error){authActionError=error instanceof Error?error.message:"Đăng nhập thất bại";}render();
 });
 document.querySelector("#sign-out")?.addEventListener("click",async()=>{if(!authPort)return;authActionError="";try{await authPort.signOut();}catch(error){authActionError=error instanceof Error?error.message:"Đăng xuất thất bại";}render();});
}
function clearWorkspaceSelection(){selectedBadmintonEventId=null;selectedTeamEventId=null;selectedActivityEventId=null;selectedReportEventId=null;selectedOpsEventId=null;}
function launchModule(module:ModuleKey){selected=module;query="";clearWorkspaceSelection();if(!events.some(e=>e.module===module)&&!authPort&&persistenceMode==="demo"){const seeded=createDemoWorkspaces();if(validateDemoWorkspaces(seeded).length===0)events=seeded;}const event=events.find(e=>e.module===module);if(event){const workspace=workspaceKindForModule(module);if(workspace==="badminton")selectedBadmintonEventId=event.id;else if(workspace==="team")selectedTeamEventId=event.id;else selectedActivityEventId=event.id;}render();window.scrollTo({top:0,behavior:"smooth"});const target=event?document.querySelector(workspaceKindForModule(module)==="badminton"?".badminton-workspace":workspaceKindForModule(module)==="team"?".team-workspace":".activity-workspace"):document.querySelector("#event-list");target?.scrollIntoView({behavior:"smooth",block:"start"});}
async function activateScope(scope:string){
 const actor=authSession.actor;if(!actor||(!actor.scopes.includes(scope)&&!actor.scopes.includes("*")))return;
 const revision=++persistenceRevision;persistenceScope=scope;persistenceLoading=true;persistenceError="";persistenceMode="demo";eventService=null;render();
 try{
  const repository=createFirebaseEventRepository(scope);
  if(!repository){persistenceLoading=false;persistenceScope="";persistenceError="Firebase RTDB chưa cấu hình. Đang giữ chế độ demo, không ghi dữ liệu.";render();return;}
  const service=new EventService(repository);eventService=service;
  const rows=await service.list(actor,scope);
  if(revision!==persistenceRevision)return;
  events=rows;persistenceMode="firebase";persistenceLoading=false;persistenceError="";
 }catch(error){if(revision!==persistenceRevision)return;events=[];persistenceLoading=false;persistenceError=error instanceof Error?error.message:"Không tải được dữ liệu RTDB";}
 render();
}
async function reloadEvents(){
 if(!eventService||!authSession.actor||!persistenceScope)return;
 try{events=await eventService.list(authSession.actor,persistenceScope);persistenceError="";}catch(error){persistenceError=error instanceof Error?error.message:"Không tải được dữ liệu RTDB";}
}
async function changeStatus(id:string){
 const event=events.find(item=>item.id===id);if(!event)return;
 const status:EventStatus=event.status==="draft"?"active":event.status==="active"?"completed":"active";
 try{if(eventService&&authSession.actor&&persistenceScope){await eventService.update(authSession.actor,persistenceScope,id,{status});await reloadEvents();}else{events=events.map(item=>item.id===id?{...item,status}:item);}}catch(error){persistenceError=error instanceof Error?error.message:"Không cập nhật được sự kiện";}
 render();
}
async function deleteEvent(id:string){
 try{if(eventService&&authSession.actor&&persistenceScope){await eventService.remove(authSession.actor,persistenceScope,id);await reloadEvents();}else{events=events.filter(item=>item.id!==id);}}catch(error){persistenceError=error instanceof Error?error.message:"Không xóa được sự kiện";}
 render();
}
function applyAuthSession(session:typeof authSession){
 authSession=session;
 if(session.loading){render();return;}
 if(!session.actor){persistenceRevision++;eventService=null;persistenceScope="";persistenceLoading=false;persistenceMode="demo";persistenceError="";render();return;}
 const scopes=actorScopes();
 if(persistenceScope&&scopes.includes(persistenceScope)){void activateScope(persistenceScope);return;}
 if(scopes.length===1){void activateScope(scopes[0]);return;}
 persistenceRevision++;eventService=null;persistenceScope="";persistenceLoading=false;events=[];persistenceMode=scopes.length>1?"choose-scope":"demo";persistenceError="";render();
}
authPort?.subscribe(session=>applyAuthSession(session));
render();
