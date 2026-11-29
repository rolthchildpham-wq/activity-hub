import {beforeEach,describe,it,expect,vi} from "vitest";
import {EventService} from "./event-service";
import type {Event} from "./domain";
import type {EventRepository} from "./repository";
const event:Event={id:"evt",title:"Cup",module:"football",startDate:"2026-12-01",endDate:"2026-12-02",status:"draft",participants:[],matches:[]};
const repo:EventRepository={list:vi.fn(async()=>[event]),get:vi.fn(async()=>event),create:vi.fn(async()=>{}),update:vi.fn(async()=>{}),remove:vi.fn(async()=>{})};
describe("event service permission boundary",()=>{
 beforeEach(()=>vi.clearAllMocks());
 it("allows scoped admin create",async()=>{const s=new EventService(repo);await s.create({uid:"u",role:"admin",scopes:["evt"]},event);expect(repo.create).toHaveBeenCalledWith(event);});
 it("blocks viewer writes before repository mutation",async()=>{const s=new EventService(repo);await expect(s.create({uid:"v",role:"viewer",scopes:["*"]},event)).rejects.toThrow("PERMISSION_DENIED");expect(repo.create).not.toHaveBeenCalled();});
 it("blocks umpire event administration",async()=>{const s=new EventService(repo);await expect(s.remove({uid:"r",role:"umpire",scopes:["evt"]},"evt")).rejects.toThrow();expect(repo.remove).not.toHaveBeenCalled();});
 it("prevents changing an event identity",async()=>{const s=new EventService(repo);await expect(s.update({uid:"a",role:"admin",scopes:["evt"]},"evt",{id:"other"})).rejects.toThrow("EVENT_ID_IMMUTABLE");expect(repo.update).not.toHaveBeenCalled();});
 it("rejects reversed dates",async()=>{const s=new EventService(repo);await expect(s.create({uid:"a",role:"admin",scopes:["evt"]},{...event,endDate:"2026-11-30"})).rejects.toThrow("Ngày kết thúc");});
});