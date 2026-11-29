import {describe,it,expect} from "vitest";
import {validateEventDraft} from "./event-form";
describe("event draft validation",()=>{
 it("requires a non-empty trimmed title and both dates",()=>{
  expect(validateEventDraft({title:"   ",startDate:"",endDate:""})).toEqual({title:"Vui lòng nhập tên sự kiện.",startDate:"Vui lòng chọn ngày bắt đầu.",endDate:"Vui lòng chọn ngày kết thúc."});
 });
 it("rejects an end date before the start date",()=>{
  expect(validateEventDraft({title:"Cup",startDate:"2026-12-03",endDate:"2026-12-02"}).endDate).toContain("phải bằng hoặc sau");
 });
 it("accepts equal dates and trims valid titles",()=>{
  expect(validateEventDraft({title:" Cup ",startDate:"2026-12-03",endDate:"2026-12-03"})).toEqual({});
 });
});
