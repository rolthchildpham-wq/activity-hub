import "./ui.css";
import {createFirebaseAuthPort} from "./core/firebase-client";

type ModuleKey = "badminton"|"volleyball"|"football"|"running"|"shuttle"|"cooking"|"handmade";
type EventStatus = "draft"|"active"|"completed";
type HubEvent = { id:string; title:string; module:ModuleKey; startDate:string; endDate:string; status:EventStatus; createdAt:string };
const modules:{id:ModuleKey;name:string;description:string;icon:string}[]=[
 {id:"badminton",name:"Cầu lông",description:"Thể thức, vòng đấu, lịch sân, nhập điểm và bảng xếp hạng.",icon:"羽"},
 {id:"volleyball",name:"Bóng chuyền",description:"Đội, lịch trận, điểm set, kết quả và thứ hạng.",icon:"VB"},
 {id:"football",name:"Bóng đá",description:"Danh sách đội, vòng đấu, tỷ số và bảng điểm.",icon:"FC"},
 {id:"running",name:"Chạy bộ",description:"Vận động viên, cự ly, thời gian và thành tích.",icon:"RUN"},
 {id:"shuttle",name:"Đá cầu / Shuttle",description:"Nội dung thi, người tham gia và kết quả.",icon:"SH"},
 {id:"cooking",name:"Nấu ăn",description:"Đội thi, tiêu chí chấm, điểm và tổng kết.",icon:"CK"},
 {id:"handmade",name:"Handmade",description:"Hạng mục, rubric đánh giá và kết quả.",icon:"HM"}
];
const app=document.querySelector<HTMLDivElement>("#app");
if(!app) throw new Error("Missing #app");
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
let events:HubEvent[]=[];
let selected:ModuleKey|"all"="all";
let query="";
const today=()=>new Date().toISOString().slice(0,10);
const statusLabel=(s:EventStatus)=>s==="draft"?"Bản nháp":s==="active"?"Đang diễn ra":"Đã kết thúc";
const authPort=createFirebaseAuthPort();
let authSession=authPort?.current()??{actor:null,loading:false,error:"Firebase Auth chưa được cấu hình. Đăng nhập đang tắt."};
let authActionError="";
function render(){
 const visible=events.filter(e=>(selected==="all"||e.module===selected)&&((e.title+" "+modules.find(m=>m.id===e.module)?.name).toLowerCase().includes(query.toLowerCase())));
 const authMarkup=!authPort?'<strong>Firebase Auth chưa cấu hình</strong><span>Thêm biến VITE_FIREBASE_* để bật đăng nhập.</span>':authSession.loading?'<strong>Đang khôi phục phiên đăng nhập…</strong>':authSession.actor?'<strong>Đã xác thực</strong><span>'+esc(authSession.actor.uid)+' · '+authSession.actor.role+'</span><button class="quiet" id="sign-out" type="button">Đăng xuất</button>':'<form id="auth-form"><label>Email<input name="email" type="email" autocomplete="username" required placeholder="you@example.com"></label><label>Mật khẩu<input name="password" type="password" autocomplete="current-password" required></label><button class="primary" type="submit">Đăng nhập</button></form>';
 app!.innerHTML=`
 <div class="app-shell">
  <aside class="sidebar"><a class="wordmark" href="#" aria-label="TOPKEY Activity Hub">TOPKEY<span> / HUB</span></a><div class="side-label">WORKSPACE</div><button class="nav-item ${selected==="all"?"active":""}" data-filter="all">◫ <span>Tổng quan</span></button><div class="side-label">MODULE</div>${modules.map(m=>`<button class="nav-item ${selected===m.id?"active":""}" data-filter="${m.id}"><span class="nav-icon">${m.icon}</span><span>${m.name}</span></button>`).join("")}<div class="side-foot">INDEPENDENT REWRITE<br><span>vNext · Phase 4</span></div></aside>
  <main class="main">
   <header class="header"><div><div class="eyebrow">TOPKEY ACTIVITY OPERATING SYSTEM</div><h1>${selected==="all"?"Không gian hoạt động":modules.find(m=>m.id===selected)?.name}</h1><p>Quản lý sự kiện và hoạt động tập trung.</p></div><div class="header-mark">TK<span>●</span></div></header>
   <section class="auth-panel" aria-label="Phiên đăng nhập"><div class="auth-copy"><div class="eyebrow">IDENTITY & SESSION</div><strong>Danh tính người dùng</strong><small>${authSession.error?esc(authSession.error):"Phiên xác thực được quản lý bởi Firebase Authentication."}</small></div><div class="auth-controls">${authMarkup}${authActionError?'<span class="auth-error">'+esc(authActionError)+'</span>':""}</div></section>
   <section class="notice"><strong>Chế độ workspace thử nghiệm</strong><span>Đăng nhập Firebase (nếu đã cấu hình) chỉ xác thực danh tính. Dữ liệu sự kiện vẫn ở bộ nhớ phiên, chưa ghi Firebase hoặc production.</span></section>
   <section class="metrics"><article><span>TỔNG SỰ KIỆN</span><b>${events.length}</b></article><article><span>ĐANG DIỄN RA</span><b>${events.filter(e=>e.status==="active").length}</b></article><article><span>BẢN NHÁP</span><b>${events.filter(e=>e.status==="draft").length}</b></article><article><span>MODULE</span><b>07</b></article></section>
   <section class="section-head"><div><div class="eyebrow">EVENT MANAGEMENT</div><h2>Sự kiện của bạn</h2></div><button class="primary" id="new-event">＋ Tạo sự kiện</button></section>
   <div class="filters"><input id="search" placeholder="Tìm sự kiện hoặc module…" aria-label="Tìm sự kiện" value="${esc(query)}"><select id="module-filter" aria-label="Lọc module"><option value="all">Tất cả module</option>${modules.map(m=>`<option value="${m.id}" ${selected===m.id?"selected":""}>${m.name}</option>`).join("")}</select></div>
   <section id="event-list" class="event-list">${visible.length?visible.map(e=>`<article class="event-card"><div class="event-symbol">${modules.find(m=>m.id===e.module)?.icon}</div><div class="event-info"><div class="event-meta">${modules.find(m=>m.id===e.module)?.name} <span class="pill ${e.status}">${statusLabel(e.status)}</span></div><h3>${esc(e.title)}</h3><p>${e.startDate} — ${e.endDate}</p></div><div class="event-actions"><button class="quiet" data-status="${e.id}">${e.status==="draft"?"Kích hoạt":e.status==="active"?"Kết thúc":"Mở lại"}</button><button class="quiet danger" data-delete="${e.id}" aria-label="Xóa ${esc(e.title)}">Xóa</button></div></article>`).join(""):`<div class="empty"><div class="empty-icon">＋</div><h3>${query?"Không tìm thấy sự kiện":"Chưa có sự kiện nào"}</h3><p>${query?"Thử từ khóa khác hoặc đổi bộ lọc.":"Tạo sự kiện đầu tiên để bắt đầu quản lý hoạt động."}</p><button class="primary" id="empty-create">Tạo sự kiện</button></div>`}</section>
   <section class="section-head module-heading"><div><div class="eyebrow">SEVEN SPECIALIZED WORKSPACES</div><h2>Chọn module hoạt động</h2></div></section>
   <section class="module-grid">${modules.map((m,i)=>`<button class="module-card" data-open="${m.id}"><span class="module-index">0${i+1} / MODULE</span><span class="module-icon">${m.icon}</span><strong>${m.name}</strong><small>${m.description}</small><span class="module-link">Mở workspace ↗</span></button>`).join("")}</section>
   <footer>TOPKEY ACTIVITY HUB · REWRITE vNEXT <span>Không ghi dữ liệu production</span></footer>
  </main>
 </div>
 <dialog id="event-dialog"><form id="event-form"><div class="dialog-top"><div><div class="eyebrow">NEW ACTIVITY</div><h2>Tạo sự kiện</h2></div><button type="button" class="close" id="close-dialog" aria-label="Đóng">×</button></div><label>Tên sự kiện<input name="title" required maxlength="100" placeholder="Ví dụ: Giải cầu lông TOPKEY 2026"></label><label>Module<select name="module" required>${modules.map(m=>`<option value="${m.id}" ${selected===m.id?"selected":""}>${m.name}</option>`).join("")}</select></label><div class="date-row"><label>Ngày bắt đầu<input name="startDate" type="date" required value="${today()}"></label><label>Ngày kết thúc<input name="endDate" type="date" required value="${today()}"></label></div><div class="dialog-actions"><button type="button" class="quiet" id="cancel-dialog">Hủy</button><button class="primary" type="submit">Tạo bản nháp</button></div><p class="form-hint">Sự kiện được tạo ở trạng thái bản nháp trong phiên thử nghiệm.</p></form></dialog>`;
 const dialog=document.querySelector<HTMLDialogElement>("#event-dialog")!;
 const open=()=>dialog.showModal();
 document.querySelector("#new-event")?.addEventListener("click",open);
 document.querySelector("#empty-create")?.addEventListener("click",open);
 document.querySelector("#close-dialog")?.addEventListener("click",()=>dialog.close());
 document.querySelector("#cancel-dialog")?.addEventListener("click",()=>dialog.close());
 document.querySelector<HTMLFormElement>("#event-form")!.addEventListener("submit",e=>{
  e.preventDefault();const f=new FormData(e.currentTarget as HTMLFormElement);
  const title=String(f.get("title")||"").trim(),startDate=String(f.get("startDate")),endDate=String(f.get("endDate"));
  if(!title||!startDate||!endDate||endDate<startDate){alert("Vui lòng nhập tên và khoảng ngày hợp lệ.");return;}
  events.unshift({id:crypto.randomUUID(),title,module:f.get("module") as ModuleKey,startDate,endDate,status:"draft",createdAt:new Date().toISOString()});query="";selected="all";dialog.close();render();
 });
 document.querySelector<HTMLInputElement>("#search")!.addEventListener("input",e=>{query=(e.target as HTMLInputElement).value;const pos=(e.target as HTMLInputElement).selectionStart;render();const input=document.querySelector<HTMLInputElement>("#search")!;input.focus();input.setSelectionRange(pos,pos);});
 document.querySelector<HTMLSelectElement>("#module-filter")!.addEventListener("change",e=>{selected=(e.target as HTMLSelectElement).value as ModuleKey|"all";render();});
 document.querySelectorAll<HTMLElement>("[data-filter]").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.filter as ModuleKey|"all";query="";render();}));
 document.querySelectorAll<HTMLElement>("[data-open]").forEach(b=>b.addEventListener("click",()=>{selected=b.dataset.open as ModuleKey;query="";render();window.scrollTo({top:0,behavior:"smooth"});}));
 document.querySelectorAll<HTMLElement>("[data-delete]").forEach(b=>b.addEventListener("click",()=>{if(confirm("Xóa sự kiện thử nghiệm này?")){events=events.filter(e=>e.id!==b.dataset.delete);render();}}));
 document.querySelectorAll<HTMLElement>("[data-status]").forEach(b=>b.addEventListener("click",()=>{events=events.map(e=>e.id===b.dataset.status?{...e,status:e.status==="draft"?"active":e.status==="active"?"completed":"active"}:e);render();}));
 document.querySelector<HTMLFormElement>("#auth-form")?.addEventListener("submit",async e=>{
  e.preventDefault();if(!authPort)return;const form=new FormData(e.currentTarget as HTMLFormElement);
  authActionError="";try{await authPort.signIn(String(form.get("email")||""),String(form.get("password")||""));}catch(error){authActionError=error instanceof Error?error.message:"Đăng nhập thất bại";}render();
 });
 document.querySelector("#sign-out")?.addEventListener("click",async()=>{if(!authPort)return;authActionError="";try{await authPort.signOut();}catch(error){authActionError=error instanceof Error?error.message:"Đăng xuất thất bại";}render();});
}
authPort?.subscribe(session=>{authSession=session;render();});
render();
