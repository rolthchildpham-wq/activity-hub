import {get,ref,set,remove,type Database} from "firebase/database";
import type {Event} from "./domain";
import {parseEvent} from "./validation";
import type {EventRepository} from "./repository";

/** Explicit mapping is mandatory: production roots are never guessed or defaulted. */
export interface EventPathMapper {
  collection(scope:string):string;
  item(scope:string,id:string):string;
}
const invalidKey=(value:string)=>[...value].some(ch=>".#$[]".includes(ch)||ch.charCodeAt(0)<32||ch.charCodeAt(0)===127);
const safePath=(value:string,label:string)=>{
  if(!value.trim()||value.startsWith("/")||value.endsWith("/")||value.split("/").some(p=>!p||p==="."||p===".."||invalidKey(p)))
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
    if(!id.trim()||id.includes("/")||invalidKey(id)) throw new Error("INVALID_EVENT_ID");
    return safePath(this.paths.item(this.scope,id),"item");
  }
  async list(scope:string):Promise<Event[]> {
    const snap=await get(ref(this.db,this.collection(scope)));
    const value=snap.val() as Record<string,unknown>|null;
    if(!value||typeof value!=="object"||Array.isArray(value))return [];
    return Object.entries(value).flatMap(([key,raw])=>{const event=parseEvent(raw);return event&&event.id===key?[event]:[];});
  }
  async get(id:string):Promise<Event|null> {
    const snap=await get(ref(this.db,this.item(id)));
    if(!snap.exists())return null;
    const event=parseEvent(snap.val());
    return event&&event.id===id?event:null;
  }
  async create(event:Event):Promise<void> {
    if(!event.id.trim()) throw new Error("INVALID_EVENT_ID");
    await set(ref(this.db,this.item(event.id)),event);
  }
  async update(id:string,patch:Partial<Event>):Promise<void> {
    if(patch.id!==undefined&&patch.id!==id) throw new Error("EVENT_ID_IMMUTABLE");
    const writes=Object.entries(patch).filter(([field])=>field!=="id");
    await Promise.all(writes.map(([field,value])=>set(ref(this.db, safePath(this.item(id)+"/"+field,"field")),value)));
  }
  async remove(id:string):Promise<void> {
    await remove(ref(this.db,this.item(id)));
  }
}
