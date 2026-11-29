import {get,ref,set,update,remove,type Database} from "firebase/database";
import type {Event} from "./domain";
import type {EventRepository} from "./repository";

/** Explicit mapping is mandatory: production roots are never guessed or defaulted. */
export interface EventPathMapper {
  collection(scope:string):string;
  item(scope:string,id:string):string;
}
const safePath=(value:string,label:string)=>{
  if(!value.trim()||value.startsWith("/")||value.endsWith("/")||value.split("/").some(p=>!p||p==="."||p===".."))
    throw new Error("INVALID_FIREBASE_PATH:"+label);
  return value;
};
export class FirebaseEventRepository implements EventRepository {
  private readonly scope:string;
  constructor(private readonly db:Database,private readonly paths:EventPathMapper,scope:string) {
    if(!scope.trim()||scope.includes("/")) throw new Error("INVALID_SCOPE");
    this.scope=scope;
  }
  private collection(scope:string) {
    if(scope!==this.scope) throw new Error("SCOPE_MISMATCH");
    return safePath(this.paths.collection(this.scope),"collection");
  }
  private item(id:string) {
    if(!id.trim()||id.includes("/")) throw new Error("INVALID_EVENT_ID");
    return safePath(this.paths.item(this.scope,id),"item");
  }
  async list(scope:string):Promise<Event[]> {
    const snap=await get(ref(this.db,this.collection(scope)));
    const value=snap.val() as Record<string,Event>|null;
    return value?Object.values(value):[];
  }
  async get(id:string):Promise<Event|null> {
    const snap=await get(ref(this.db,this.item(id)));
    return snap.exists()?snap.val() as Event:null;
  }
  async create(event:Event):Promise<void> {
    if(!event.id.trim()) throw new Error("INVALID_EVENT_ID");
    await set(ref(this.db,this.item(event.id)),event);
  }
  async update(id:string,patch:Partial<Event>):Promise<void> {
    if(patch.id!==undefined&&patch.id!==id) throw new Error("EVENT_ID_IMMUTABLE");
    await update(ref(this.db,this.item(id)),patch);
  }
  async remove(id:string):Promise<void> {
    await remove(ref(this.db,this.item(id)));
  }
}
