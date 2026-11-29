import {expect,it} from "vitest";import {createReportDesign,toggleReportSection,validateReportDesign,reportSectionOrder} from "./report-design";
it("creates sensible defaults per activity",()=>{const d=createReportDesign("badminton","Giải 2026");expect(d.sections.find(s=>s.id==="standings")?.enabled).toBe(true);expect(d.orientation).toBe("landscape");});
it("allows toggling pages and ordering stays configured",()=>{let d=createReportDesign("cooking","Cuộc thi");d=toggleReportSection(d,"appendix",true);expect(reportSectionOrder(d)).toContain("appendix");});
it("validates title and images and requires a page",()=>{let d=createReportDesign("running","Race");d={...d,title:"",coverImage:"file://bad"};d.sections=d.sections.map(s=>({...s,enabled:false}));expect(validateReportDesign(d).length).toBeGreaterThanOrEqual(3);});

it("accepts safe local image data URLs produced by the upload control",()=>{const d=createReportDesign("running","Race");d.coverImage="data:image/png;base64,aGVsbG8=";d.logoImage="data:image/webp;base64,aGVsbG8=";expect(validateReportDesign(d)).toEqual([]);});
it("rejects unsupported local image schemes and non-image data URLs",()=>{const d=createReportDesign("running","Race");d.coverImage="data:text/html;base64,PHNjcmlwdD4=";d.logoImage="javascript:alert(1)";expect(validateReportDesign(d)).toHaveLength(2);});
