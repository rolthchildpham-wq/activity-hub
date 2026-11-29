/** Persistence boundary. Concrete Firebase adapter is a later, separately reviewed layer. */
import type {Event} from "./domain";
export interface EventRepository {list(scope:string):Promise<Event[]>;get(id:string):Promise<Event|null>;create(event:Event):Promise<void>;update(id:string,patch:Partial<Event>):Promise<void>;remove(id:string):Promise<void>}
export class NotConfiguredRepository implements EventRepository{
 private unavailable():never{throw new Error("Persistence adapter chưa được cấu hình. Chưa thực hiện ghi dữ liệu.");}
 async list(_scope:string):Promise<Event[]>{return [];}async get(_id:string):Promise<Event|null>{return null;}
 async create(_event:Event):Promise<void>{this.unavailable();}async update(_id:string,_patch:Partial<Event>):Promise<void>{this.unavailable();}async remove(_id:string):Promise<void>{this.unavailable();}
}