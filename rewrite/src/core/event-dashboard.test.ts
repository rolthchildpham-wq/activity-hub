import {describe,it,expect} from "vitest";
import type {Event} from "./domain";
import {filterEvents,upcomingEvents,countEventStatuses} from "./event-dashboard";
const make=(id:string,module:Event["module"],status:Event["status"],startDate:string,endDate=startDate):Event=>({id,title:id,module,status,startDate,endDate,participants:[],matches:[]});
const rows=[make("Football cup","football","active","2026-12-02","2026-12-03"),make("Badminton","badminton","draft","2026-11-28"),make("Run day","running","completed","2026-11-01")];
describe("event dashboard selectors",()=>{
 it("combines text, module, status and inclusive date-overlap filters",()=>{
  expect(filterEvents(rows,{query:"FOOT",module:"football",status:"active",from:"2026-12-03",to:"2026-12-03"}).map(e=>e.id)).toEqual(["Football cup"]);
 });
 it("excludes events outside selected date window",()=>{
  expect(filterEvents(rows,{from:"2026-12-01",to:"2026-12-01"})).toEqual([]);
 });
 it("sorts upcoming non-completed events by start date and limits results",()=>{
  expect(upcomingEvents(rows,"2026-11-01",1).map(e=>e.id)).toEqual(["Badminton"]);
 });
 it("counts real event states without inventing totals",()=>{
  expect(countEventStatuses(rows)).toEqual({total:3,active:1,draft:1,completed:1});
 });
});
