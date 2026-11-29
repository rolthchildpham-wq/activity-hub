import type {Event} from "../../core/domain";
declare global { interface Window { TopkeyPptxTemplateH112?: { build: (report: Record<string, unknown>, options: Record<string, unknown>) => Promise<{blob: Blob; stats: {slides:number;bytes:number;photos:number}}>; download: (blob: Blob, name: string) => void; }; } }
import {buildEventReport,type EventReport,type ReportTable} from "../../core/report-data";
import {createReportDesign,toggleReportSection,validateReportDesign,type ReportDesign,type ReportSectionId} from "../../core/report-design";
const esc=(s:string)=>s.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const drafts=new Map<string,ReportDesign>();
const activePages=new Map<string,ReportSectionId>();
const sectionCopy:Record<ReportSectionId,string>={cover:"Báo cáo tổng kết sự kiện",overview:"Tổng quan chương trình",photos:"Khoảnh khắc nổi bật",results:"Kết quả và thành tích",standings:"Bảng xếp hạng",schedule:"Lịch trình và lịch thi đấu",judging:"Đánh giá chuyên môn",comments:"Nhận xét và tổng kết",appendix:"Phụ lục dữ liệu"};
function reportTableMarkup(t:ReportTable):string{const columns=`grid-template-columns:repeat(${Math.max(1,t.columns.length)},minmax(0,1fr))`;return `<h2>${esc(t.title)}</h2><div class="report-data-table"><div style="${columns}">${t.columns.map(x=>`<b>${esc(x)}</b>`).join("")}</div>${t.rows.length?t.rows.map(row=>`<div style="${columns}">${row.map(cell=>`<span>${esc(String(cell??"—"))}</span>`).join("")}</div>`).join(""):`<p>Chưa có dữ liệu.</p>`}</div>`;}
function pageMarkup(id:ReportSectionId,d:ReportDesign,event:Event):string{
 let report:EventReport|undefined;try{report=buildEventReport(event);}catch(error){if(!(error instanceof Error)||error.message!=="REPORT_DATA_NOT_READY")throw error;}
 const summary=report?.summary??{participantCount:event.participants.length,matchCount:event.matches.length,completedCount:event.matches.filter(m=>m.status==="completed").length};
 const counts=`<div class="report-kpis"><div><b>${summary.participantCount}</b><small>Người tham gia / đội</small></div><div><b>${summary.matchCount}</b><small>Trận / lượt</small></div><div><b>${summary.completedCount}</b><small>Đã ghi nhận</small></div></div>`;
 const unavailable=`<div class="report-photo-empty">Chưa có dữ liệu chuyên môn cho module này. Hoàn tất cấu hình và nhập kết quả trong workspace trước khi lập báo cáo.</div>`;
 let body="";
 switch(id){
 case "cover":body=`<div class="preview-cover-copy"><span>${esc(d.organization)}</span><h1>${esc(d.title)}</h1><h2>${esc(d.subtitle)}</h2><p>${esc(event.startDate)} — ${esc(event.endDate)}</p></div>${d.coverImage?`<img class="preview-hero" src="${esc(d.coverImage)}" alt="Ảnh bìa">`:"<div class='preview-hero-placeholder'>ẢNH SỰ KIỆN</div>"}${d.logoImage?`<img class="preview-logo" src="${esc(d.logoImage)}" alt="Logo">`:""}`;
 break;
 case "overview":body=`<h1>${sectionCopy[id]}</h1><p>${esc(report?.title??event.title)} · ${esc(event.module.toUpperCase())}</p>${counts}<p>Thời gian tổ chức: ${esc(event.startDate)} đến ${esc(event.endDate)}. Trạng thái: ${esc(event.status)}.</p>`;
 break;
 case "photos":body=`<h1>${sectionCopy[id]}</h1><div class="report-photo-empty">Chưa có ảnh sự kiện được đính kèm.<small>Thêm ảnh bìa ở bảng cấu hình hoặc tải ảnh để lưu vào bản thiết kế hiện tại.</small></div>`;
 break;
 case "results":body=`<h1>${sectionCopy[id]}</h1>${report?.tables.length?report.tables.map(reportTableMarkup).join(""):unavailable}`;
 break;
 case "standings":{const standings=report?.tables.filter(t=>/bảng|xếp hạng/i.test(t.title))??[];body=`<h1>${sectionCopy[id]}</h1>${standings.length?standings.map(reportTableMarkup).join(""):unavailable}`;break;}
 break;
 case "schedule":{const schedules=report?.tables.filter(t=>/lịch|kết quả trận/i.test(t.title))??[];body=`<h1>${sectionCopy[id]}</h1>${schedules.length?schedules.map(reportTableMarkup).join(""):unavailable}`;break;}
 break;
 case "judging":{const judging=report?.tables.filter(t=>/chấm|tiêu chí/i.test(t.title))??[];body=`<h1>${sectionCopy[id]}</h1>${judging.length?judging.map(reportTableMarkup).join(""):unavailable}`;break;}
 break;
 case "comments":body=`<h1>${sectionCopy[id]}</h1><p>${esc(event.title)}</p><div class="report-photo-empty">Chưa có nhận xét tổng kết được lưu.</div>`;
 break;
 case "appendix":body=`<h1>${sectionCopy[id]}</h1><p>Mã sự kiện: ${esc(event.id)}</p><p>Module: ${esc(event.module)} · Trạng thái: ${esc(event.status)}</p><p>Ngày tổ chức: ${esc(event.startDate)} — ${esc(event.endDate)}</p>`;
 }
 return `<article class="preview-slide preview-page" style="--report-accent:${esc(d.accent)};--report-orientation:${d.orientation}">${body}<footer>${esc(d.footer)} <span>${sectionCopy[id]}</span></footer></article>`;
}

export function toLegacyReport(event:Event,report:EventReport,design:ReportDesign):Record<string,unknown>{
 const rankings:Record<string,unknown[]>={};
 for(const t of report.tables.filter(x=>x.columns[0]==="Hạng")){
  rankings[t.title]=t.rows.map(r=>({rank:r[0],name:r[2],played:r[3],w:r[4],d:event.module==="badminton"?0:r[5]??0,l:event.module==="badminton"?r[5]:r[6]??0,points:event.module==="badminton"?r[6]:r[10]??r[4]??0,for:r[7],against:r[8],bestTime:event.module==="running"?r[3]:undefined,score:event.module==="cooking"||event.module==="handmade"?r[4]:undefined}));
 }
 const matchTable=report.tables.find(t=>/kết quả trận|lịch và kết quả/i.test(t.title));
 const detail=report.tables.find(t=>/thành tích vận động viên|các lượt thi|kết quả chấm/i.test(t.title));
 const matches=matchTable?matchTable.rows.map(r=>event.module==="volleyball"||event.module==="football"?({category:String(r[0]??""),teamA:String(r[1]??""),teamB:String(r[2]??""),result:String(r[3]??""),status:String(r[4]??"").toLowerCase()==="completed"?"FINISHED":String(r[4]??""),date:String(r[5]??""),time:"",court:String(r[6]??"")}):({category:String(r[1]??""),teamA:String(r[2]??""),teamB:String(r[3]??""),result:String(r[4]??""),status:String(r[5]??"").toLowerCase()==="completed"?"FINISHED":String(r[5]??""),date:String(r[6]??""),time:"",court:String(r[7]??"")})):
 detail?detail.rows.map((r,i)=>({category:detail.title,teamA:String(r[0]??""),teamB:"",result:r.slice(1).map(String).join(" · "),status:"FINISHED",date:String(i+1),time:"",court:""})):[];
 const firstRank=Object.values(rankings).flat().slice(0,4);
 return {title:design.subtitle||report.title,sport:event.module,sportName:event.module.toUpperCase(),location:design.organization,generatedAt:report.generatedAt,summary:{teams:event.teamCompetition?.teams.length??0,participants:report.summary.participantCount,matches:report.summary.matchCount,categories:Object.keys(rankings).length},matches,rankings,top4:Object.fromEntries(Object.entries(rankings).map(([k,v])=>[k,v.slice(0,4)])),prizeStructure:[],mode:event.module==="running"?"time":event.module==="cooking"||event.module==="handmade"?"judged":"points",finance:{income:0,expense:0,balance:0,rows:[]},_top4:firstRank};
}
export function toLegacyPlan(d:ReportDesign):Record<string,unknown>{
 const enabled=(id:ReportSectionId)=>d.sections.find(s=>s.id===id)?.enabled===true;
 const plan:Record<string,unknown>={};
 const map:Record<string,ReportSectionId>={cover:"cover",summary:"overview",final:"photos",rankings:"standings",results:"results",thanks:"comments"};
 for(const [key,id] of Object.entries(map))plan[key]={enabled:enabled(id),title:d.sections.find(s=>s.id===id)?.label??"",custom:false,body:""};
 plan.prizes={enabled:false};plan.finance={enabled:false};plan.cover={...(plan.cover as object),title:d.title};plan.champions={enabled:false};plan.rankings={...(plan.rankings as object),enabled:enabled("standings")||enabled("judging")};
 if(enabled("schedule"))(plan.results as Record<string,unknown>).enabled=true;
 if(enabled("judging"))(plan.rankings as Record<string,unknown>).enabled=true;
 if(enabled("appendix"))(plan.summary as Record<string,unknown>).enabled=true;
 return plan;
}

export function renderReportDesigner(event:Event):string{
 const d=drafts.get(event.id)??createReportDesign(event.module,event.title);drafts.set(event.id,d);
 const enabled=d.sections.filter(s=>s.enabled);const active=activePages.get(event.id)??enabled[0]?.id??"cover";activePages.set(event.id,active);
 return `<section class="report-designer"><header class="report-head"><div><div class="eyebrow">REPORT STUDIO · ${event.module.toUpperCase()}</div><h2>Thiết kế báo cáo</h2><p>Tuỳ chỉnh nội dung và xem trước từng trang với dữ liệu sự kiện hiện có.</p></div><button class="quiet" data-report-close>Đóng</button></header><div class="report-editor-grid"><aside class="report-config"><label>Tiêu đề báo cáo<input data-report-field="title" value="${esc(d.title)}"></label><label>Tên sự kiện / phụ đề<input data-report-field="subtitle" value="${esc(d.subtitle)}"></label><label>Đơn vị tổ chức<input data-report-field="organization" value="${esc(d.organization)}"></label><label>Ảnh bìa (URL)<input data-report-field="coverImage" value="${esc(d.coverImage??"")}" placeholder="https://..."></label><label>Tải ảnh bìa<input type="file" accept="image/*" data-report-upload></label><label>Logo (URL)<input data-report-field="logoImage" value="${esc(d.logoImage??"")}" placeholder="https://..."></label><label>Tải logo<input type="file" accept="image/*" data-report-upload-logo></label><label>Màu chủ đạo<input data-report-field="accent" type="color" value="${esc(d.accent)}"></label><label>Chân trang<input data-report-field="footer" value="${esc(d.footer)}"></label><label>Khổ giấy<select data-report-orientation><option value="landscape" ${d.orientation==="landscape"?"selected":""}>Ngang</option><option value="portrait" ${d.orientation==="portrait"?"selected":""}>Dọc</option></select></label><fieldset><legend>Trang báo cáo</legend>${d.sections.map(s=>`<label class="report-check"><input type="checkbox" data-report-section="${s.id}" ${s.enabled?"checked":""}> ${esc(s.label)}</label>`).join("")}</fieldset><button type="button" class="primary" data-report-export>Xuất PowerPoint (.pptx)</button><p class="report-hint">Ảnh tải lên chỉ nằm trong bản thiết kế hiện tại; chưa đồng bộ cloud. PPTX giữ khổ gốc của mẫu theo môn.</p></aside><div class="report-preview"><div class="preview-toolbar">XEM TRƯỚC · ${enabled.find(s=>s.id===active)?.label??"Trang"}</div><div data-report-page-preview>${pageMarkup(active,d,event)}</div><nav class="report-page-strip" aria-label="Các trang báo cáo">${enabled.map((s,i)=>`<button type="button" class="report-page-card ${s.id===active?"is-active":""}" data-report-page="${s.id}"><small>${String(i+1).padStart(2,"0")}</small><strong>${esc(s.label)}</strong></button>`).join("")}</nav><p class="report-hint">Đang xem ${enabled.length} trang được chọn · dữ liệu cập nhật theo sự kiện</p></div></div></section>`;
}
export function bindReportDesigner(root:HTMLElement,event:Event,onClose:()=>void):void{
 root.querySelector("[data-report-close]")?.addEventListener("click",onClose);
 const current=()=>drafts.get(event.id)??createReportDesign(event.module,event.title);
 const refresh=()=>{const d=current(),enabled=d.sections.filter(s=>s.enabled);let active=activePages.get(event.id)??enabled[0]?.id??"cover";if(!enabled.some(s=>s.id===active))active=enabled[0]?.id??"cover";activePages.set(event.id,active);const target=root.querySelector("[data-report-page-preview]");if(target)target.innerHTML=pageMarkup(active,d,event);root.querySelectorAll<HTMLElement>("[data-report-page]").forEach(el=>el.classList.toggle("is-active",el.dataset.reportPage===active));const toolbar=root.querySelector(".preview-toolbar");if(toolbar)toolbar.textContent="XEM TRƯỚC · "+(enabled.find(s=>s.id===active)?.label??"Trang");const strip=root.querySelector(".report-page-strip");if(strip)strip.innerHTML=enabled.map((s,i)=>`<button type="button" class="report-page-card ${s.id===active?"is-active":""}" data-report-page="${s.id}"><small>${String(i+1).padStart(2,"0")}</small><strong>${esc(s.label)}</strong></button>`).join("");bindPageButtons();};
 const bindPageButtons=()=>root.querySelectorAll<HTMLElement>("[data-report-page]").forEach(el=>el.addEventListener("click",()=>{activePages.set(event.id,el.dataset.reportPage as ReportSectionId);refresh();}));
 root.querySelectorAll<HTMLInputElement>("[data-report-field]").forEach(el=>el.addEventListener("input",()=>{const d=current(),key=el.dataset.reportField!,patch:Partial<ReportDesign>={};if(key==="accent")patch.accent=el.value;else (patch as Record<string,string>)[key]=el.value;drafts.set(event.id,{...d,...patch});refresh();}));
 root.querySelector("[data-report-orientation]")?.addEventListener("change",e=>{drafts.set(event.id,{...current(),orientation:(e.target as HTMLSelectElement).value as "landscape"|"portrait"});refresh();});
 root.querySelectorAll<HTMLInputElement>("[data-report-section]").forEach(el=>el.addEventListener("change",()=>{drafts.set(event.id,toggleReportSection(current(),el.dataset.reportSection as ReportSectionId,el.checked));refresh();}));
 root.querySelector<HTMLInputElement>("[data-report-upload]")?.addEventListener("change",e=>{const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;if(!file.type.startsWith("image/")){alert("Vui lòng chọn tệp hình ảnh.");return;}if(file.size>5*1024*1024){alert("Ảnh tối đa 5 MB.");return;}const reader=new FileReader();reader.onload=()=>{drafts.set(event.id,{...current(),coverImage:String(reader.result)});const field=root.querySelector<HTMLInputElement>('[data-report-field="coverImage"]');if(field)field.value="";refresh();};reader.readAsDataURL(file);});
 root.querySelector("[data-report-preview]")?.addEventListener("click",()=>{const errors=validateReportDesign(current());if(errors.length)alert(errors.join("\\n"));else refresh();});
 root.querySelector<HTMLInputElement>("[data-report-upload-logo]")?.addEventListener("change",e=>{const file=(e.target as HTMLInputElement).files?.[0];if(!file)return;if(!file.type.startsWith("image/")){alert("Vui lòng chọn tệp hình ảnh.");return;}if(file.size>5*1024*1024){alert("Ảnh tối đa 5 MB.");return;}const reader=new FileReader();reader.onload=()=>{drafts.set(event.id,{...current(),logoImage:String(reader.result)});refresh();};reader.readAsDataURL(file);});
 root.querySelector("[data-report-export]")?.addEventListener("click",async()=>{const design=current(),errors=validateReportDesign(design);if(errors.length){alert(errors.join("\\n"));return;}const engine=window.TopkeyPptxTemplateH112;if(!engine){alert("Chưa tải được bộ máy xuất PowerPoint.");return;}let report:EventReport;try{report=buildEventReport(event);}catch(error){alert(error instanceof Error&&error.message==="REPORT_DATA_NOT_READY"?"Chưa có dữ liệu chuyên môn để xuất báo cáo.":"Không thể chuẩn bị dữ liệu báo cáo.");return;}const button=root.querySelector<HTMLButtonElement>("[data-report-export]");if(button){button.disabled=true;button.textContent="Đang tạo PPTX…";}try{const images:Record<string,string>[]=[];if(design.coverImage?.startsWith("data:image/"))images.push({position:"cover",data:design.coverImage});const result=await engine.build(toLegacyReport(event,report,design),{sport:event.module,plan:toLegacyPlan(design),images});engine.download(result.blob,event.title+" - TOPKEY report");if(button)button.textContent="Đã tạo PPTX · "+result.stats.slides+" trang";}catch(error){alert(error instanceof Error?error.message:"Xuất PowerPoint thất bại.");if(button)button.textContent="Thử xuất lại PPTX";}finally{if(button)button.disabled=false;}});
 bindPageButtons();
}
