import{describe,it,expect}from"vitest";
import{parseEvent}from"./validation";
const valid={id:"evt-1",title:"Cup",module:"badminton",startDate:"2026-12-01",endDate:"2026-12-02",status:"draft",participants:[],matches:[]};
describe("parseEvent RTDB boundary",()=>{
 it("accepts a valid event record",()=>{expect(parseEvent(valid)).toEqual(valid);});
 it("rejects unknown modules and statuses",()=>{
  expect(parseEvent({...valid,module:"unknown"})).toBeNull();
  expect(parseEvent({...valid,status:"pending"})).toBeNull();
 });
 it("rejects invalid calendar dates and reversed ranges",()=>{
  expect(parseEvent({...valid,startDate:"2026-02-31"})).toBeNull();
  expect(parseEvent({...valid,endDate:"2026-11-30"})).toBeNull();
 });
 it("normalizes RTDB null and object collections",()=>{expect(parseEvent({...valid,participants:null,matches:{m1:{id:"m1"}}})).toMatchObject({participants:[],matches:[{id:"m1"}]});});
 it("rejects malformed identifiers and incomplete collections",()=>{
  expect(parseEvent({...valid,id:"tenant/event"})).toBeNull();
  expect(parseEvent({...valid,matches:"not-a-collection"})).toBeNull();
  expect(parseEvent(null)).toBeNull();
 });
});
