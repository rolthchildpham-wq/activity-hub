import type {SportModule} from "./domain";

export interface ReportTemplate {
 module:SportModule;
 title:string;
 format:"pptx";
 path:string;
}

const templates:Record<SportModule,ReportTemplate>={
 badminton:{module:"badminton",title:"Báo cáo cầu lông",format:"pptx",path:"reference-assets/ppt/report-templates/badminton-topkey-report.pptx"},
 volleyball:{module:"volleyball",title:"Báo cáo bóng chuyền",format:"pptx",path:"reference-assets/ppt/report-templates/volleyball-topkey-report.pptx"},
 football:{module:"football",title:"Báo cáo bóng đá",format:"pptx",path:"reference-assets/ppt/report-templates/football-topkey-report.pptx"},
 running:{module:"running",title:"Báo cáo chạy bộ",format:"pptx",path:"reference-assets/ppt/report-templates/running-topkey-report.pptx"},
 shuttle:{module:"shuttle",title:"Báo cáo nhảy dây / shuttle",format:"pptx",path:"reference-assets/ppt/report-templates/shuttle-topkey-report.pptx"},
 cooking:{module:"cooking",title:"Báo cáo nấu ăn",format:"pptx",path:"reference-assets/ppt/report-templates/cooking-topkey-report.pptx"},
 handmade:{module:"handmade",title:"Báo cáo handmade",format:"pptx",path:"reference-assets/ppt/report-templates/handmade-topkey-report.pptx"}
};

export const reportTemplateModules=Object.keys(templates) as SportModule[];
export function reportTemplateFor(module:SportModule):ReportTemplate{
 return {...templates[module]};
}
