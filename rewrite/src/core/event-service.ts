import type {Actor,Event} from "./domain";
import {authorize} from "./policy";
import type {EventRepository} from "./repository";
import {required,isoDate} from "./validation";
import {defaultOps} from "../modules/competition-operations/operations";
export class EventService{
 constructor(private repo:EventRepository){}
 async list(actor:Actor,scope:string){
  if(!authorize(actor,"event.read",scope))throw new Error("PERMISSION_DENIED");
  return this.repo.list(scope);
 }
 async create(actor:Actor,scope:string,event:Event){
  if(!authorize(actor,"event.write",scope))throw new Error("PERMISSION_DENIED");
  required(event.id,"Mã hoạt động");required(event.title,"Tên hoạt động");
  isoDate(event.startDate);isoDate(event.endDate);
  if(event.endDate<event.startDate)throw new Error("Ngày kết thúc trước ngày bắt đầu");
  await this.repo.create({...event,competitionOps:event.competitionOps??defaultOps(event.module)});
 }
 async update(actor:Actor,scope:string,id:string,patch:Partial<Event>){
  if(!authorize(actor,"event.write",scope))throw new Error("PERMISSION_DENIED");
  if(patch.id!==undefined&&patch.id!==id)throw new Error("EVENT_ID_IMMUTABLE");
  await this.repo.update(id,patch);
 }
 async remove(actor:Actor,scope:string,id:string){
  if(!authorize(actor,"event.write",scope))throw new Error("PERMISSION_DENIED");
  await this.repo.remove(id);
 }
}
