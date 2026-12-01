import {beforeEach,describe,expect,it,vi} from "vitest";
import {FirebaseEventRepository} from "./firebase-event-repository";
import type {Event} from "./domain";
const db={tag:"db"};
const refMock=vi.fn((_db:unknown,path:string)=>({path}));
const setMock=vi.fn(async (_reference:unknown,_value:unknown)=>{});
const removeMock=vi.fn(async (_reference:unknown)=>{});
vi.mock("firebase/database",()=>({
  ref:(database:unknown,path:string)=>refMock(database,path),
  set:(reference:unknown,value:unknown)=>setMock(reference,value),
  remove:(reference:unknown)=>removeMock(reference)
}));
const event:Event={id:"e1",title:"Cup",module:"badminton",startDate:"2026-12-01",endDate:"2026-12-02",status:"draft",participants:[],matches:[]};
const mapper={collection:(scope:string)=>`staging/${scope}/events`,item:(scope:string,id:string)=>`staging/${scope}/events/${id}`};
describe("FirebaseEventRepository safety and CRUD",()=>{
 const read=vi.fn(async(_scope:string):Promise<unknown[]>=>[event]);
 const repository=()=>new FirebaseEventRepository(db as never,mapper,"tenant-a",read);
 beforeEach(()=>{vi.clearAllMocks();read.mockResolvedValue([event]);});
 it("lists only the constructor-bound scope",async()=>{
  await expect(repository().list("tenant-a")).resolves.toEqual([event]);
  expect(read).toHaveBeenCalledWith("tenant-a");
  await expect(repository().list("tenant-b")).rejects.toThrow("SCOPE_MISMATCH");
  expect(read).toHaveBeenCalledTimes(1);
 });
 it("uses the trusted projection reader for list and get",async()=>{
  const projected=vi.fn(async()=>[event]);
  const repo=new FirebaseEventRepository(db as never,mapper,"tenant-a",projected);
  await expect(repo.list("tenant-a")).resolves.toEqual([event]);
  await expect(repo.get("e1")).resolves.toEqual(event);
  expect(projected).toHaveBeenCalledTimes(2);
 });
 it("reads a scoped event from the projection",async()=>{
  await expect(repository().get("e1")).resolves.toEqual(event);
  expect(read).toHaveBeenCalledWith("tenant-a");
  expect(refMock).not.toHaveBeenCalled();
 });
 it("filters malformed projection rows",async()=>{
  read.mockResolvedValueOnce([event,{...event,module:"unknown"},null]);
  await expect(repository().list("tenant-a")).resolves.toEqual([event]);
  read.mockResolvedValueOnce([{...event,id:"different"}]);
  await expect(repository().get("e1")).resolves.toBeNull();
 });
 it("returns null when the requested event does not exist",async()=>{
  read.mockResolvedValueOnce([]);
  await expect(repository().get("missing")).resolves.toBeNull();
 });
 it("creates, updates and removes using the mapped item path",async()=>{
  const repo=repository();await repo.create(event);await repo.update("e1",{title:"Updated"});await repo.remove("e1");
  expect(setMock).toHaveBeenCalledWith({path:"staging/tenant-a/events/e1"},event);
  expect(setMock).toHaveBeenCalledWith({path:"staging/tenant-a/events/e1/title"},"Updated");
  expect(removeMock).toHaveBeenCalledWith({path:"staging/tenant-a/events/e1"});
 });
 it("rejects path traversal and slash-bearing IDs before any write",async()=>{
  const bad=new FirebaseEventRepository(db as never,{collection:()=>"staging/../root",item:()=>"bad"},"tenant-a",read);
  await expect(bad.list("tenant-a")).rejects.toThrow("INVALID_FIREBASE_PATH");
  await expect(repository().create({...event,id:"nested/id"})).rejects.toThrow("INVALID_EVENT_ID");
  expect(setMock).not.toHaveBeenCalled();
 });
 it("rejects attempts to mutate an event ID",async()=>{
  await expect(repository().update("e1",{id:"e2"})).rejects.toThrow("EVENT_ID_IMMUTABLE");
 });
 it("rejects empty scope and unsafe event IDs",async()=>{
  expect(()=>new FirebaseEventRepository(db as never,mapper," ",read)).toThrow("INVALID_SCOPE");
  expect(()=>new FirebaseEventRepository(db as never,mapper,"tenant/a",read)).toThrow("INVALID_SCOPE");
  await expect(repository().get("a/b")).rejects.toThrow("INVALID_EVENT_ID");
  await expect(repository().get("bad#key")).rejects.toThrow("INVALID_EVENT_ID");
 });
});
