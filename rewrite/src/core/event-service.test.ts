import {beforeEach,describe,it,expect,vi} from "vitest";
import {EventService} from "./event-service";
import type {Event} from "./domain";
import type {EventRepository} from "./repository";
const event:Event={id:"evt",title:"Cup",module:"football",startDate:"2026-12-01",endDate:"2026-12-02",status:"draft",participants:[],matches:[]};
const repo:EventRepository={list:vi.fn(async()=>[event]),get:vi.fn(async()=>event),create:vi.fn(async()=>{}),update:vi.fn(async()=>{}),remove:vi.fn(async()=>{})};
const admin={uid:"admin-1",role:"admin" as const,scopes:["event-a"]};
describe("event service tenant-scope authorization",()=>{
 beforeEach(()=>vi.clearAllMocks());
 it("lists only a scope granted to the actor",async()=>{
  await expect(new EventService(repo).list({...admin},"event-a")).resolves.toEqual([event]);
  expect(repo.list).toHaveBeenCalledWith("event-a");
  await expect(new EventService(repo).list({...admin},"event-b")).rejects.toThrow("PERMISSION_DENIED");
 });
 it("creates an event within the authorized tenant scope",async()=>{
  await new EventService(repo).create({...admin},"event-a",event);
  expect(repo.create).toHaveBeenCalledWith({...event,competitionOps:expect.objectContaining({version:1,sport:"football"})});
 });
 it("does not confuse event IDs with tenant scopes",async()=>{
  await expect(new EventService(repo).create({...admin},"evt",event)).rejects.toThrow("PERMISSION_DENIED");
  expect(repo.create).not.toHaveBeenCalled();
 });
 it("blocks viewer and umpire event administration before mutation",async()=>{
  const service=new EventService(repo);
  await expect(service.create({uid:"v",role:"viewer",scopes:["*"]},"event-a",event)).rejects.toThrow("PERMISSION_DENIED");
  await expect(service.remove({uid:"u",role:"umpire",scopes:["event-a"]},"event-a","evt")).rejects.toThrow("PERMISSION_DENIED");
  expect(repo.create).not.toHaveBeenCalled();expect(repo.remove).not.toHaveBeenCalled();
 });
 it("updates and removes only after scope authorization",async()=>{
  const service=new EventService(repo);
  await service.update({...admin},"event-a","evt",{title:"Updated"});
  await service.remove({...admin},"event-a","evt");
  expect(repo.update).toHaveBeenCalledWith("evt",{title:"Updated"});
  expect(repo.remove).toHaveBeenCalledWith("evt");
  await expect(service.remove({...admin},"event-b","evt")).rejects.toThrow("PERMISSION_DENIED");
 });
 it("prevents changing event identity",async()=>{
  await expect(new EventService(repo).update({...admin},"event-a","evt",{id:"other"})).rejects.toThrow("EVENT_ID_IMMUTABLE");
  expect(repo.update).not.toHaveBeenCalled();
 });
 it("rejects reversed dates",async()=>{
  await expect(new EventService(repo).create({...admin},"event-a",{...event,endDate:"2026-11-30"})).rejects.toThrow("Ngày kết thúc");
 });
});
