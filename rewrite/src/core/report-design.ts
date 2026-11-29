import type {SportModule} from "./domain";

export type ReportSectionId="cover"|"overview"|"photos"|"results"|"standings"|"schedule"|"judging"|"comments"|"appendix";
export interface ReportSection {id:ReportSectionId;label:string;enabled:boolean}
export interface ReportDesign {module:SportModule;title:string;subtitle:string;organization:string;accent:string;coverImage?:string;logoImage?:string;sections:ReportSection[];footer:string;orientation:"landscape"|"portrait"}
const sectionLabels:Record<ReportSectionId,string>={cover:"Trang bìa",overview:"Tổng quan",photos:"Hình ảnh sự kiện",results:"Kết quả / thành tích",standings:"Bảng xếp hạng",schedule:"Lịch thi đấu",judging:"Tiêu chí & điểm giám khảo",comments:"Nhận xét / tổng kết",appendix:"Phụ lục"};
const defaults:ReportSectionId[]=["cover","overview","photos","results","standings","schedule","judging","comments","appendix"];
export function createReportDesign(module:SportModule,eventTitle:string):ReportDesign{
 const enabledFor:ReportSectionId[] = module==="cooking"||module==="handmade"?["cover","overview","photos","judging","results","comments"]:module==="running"||module==="shuttle"?["cover","overview","photos","results","standings","comments"]:["cover","overview","photos","schedule","results","standings","comments"];
 return {module,title:"BÁO CÁO TỔNG KẾT",subtitle:eventTitle,organization:"Đơn vị tổ chức",accent:"#234b3b",sections:defaults.map(id=>({id,label:sectionLabels[id],enabled:enabledFor.includes(id)})),footer:"TOPKEY ACTIVITY HUB",orientation:"landscape"};
}
export function updateReportDesign(design:ReportDesign,patch:Partial<ReportDesign>):ReportDesign{return {...design,...patch,sections:patch.sections??design.sections};}
export function toggleReportSection(design:ReportDesign,id:ReportSectionId,enabled:boolean):ReportDesign{return {...design,sections:design.sections.map(s=>s.id===id?{...s,enabled}:s)};}
export function validateReportDesign(design:ReportDesign):string[]{
 const errors:string[]=[];if(!design.title.trim())errors.push("Tiêu đề báo cáo không được để trống.");if(!design.subtitle.trim())errors.push("Tên sự kiện không được để trống.");if(!design.sections.some(s=>s.enabled))errors.push("Phải chọn ít nhất một trang.");if(design.coverImage&&!(/^https?:\/\//i.test(design.coverImage)||/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(design.coverImage)))errors.push("Ảnh bìa phải là URL HTTP(S).");if(design.logoImage&&!(/^https?:\/\//i.test(design.logoImage)||/^data:image\/(png|jpeg|jpg|webp|gif);base64,/i.test(design.logoImage)))errors.push("Logo phải là URL HTTP(S).");return errors;
}
export function reportSectionOrder(design:ReportDesign):ReportSectionId[]{return design.sections.filter(s=>s.enabled).map(s=>s.id);}
