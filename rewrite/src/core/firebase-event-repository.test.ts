import {beforeEach,describe,expect,it,vi} from "vitest";
import {FirebaseEventRepository} from "./firebase-event-repository";
import type {Event} from "./domain";
const db={tag:"db"};
type SnapshotStub={val:()=>unknown;exists:()=>boolean};
const refMock=vi.fn((_db:unknown,path:string)=>({path}));
const getMock=vi.fn(async (_reference:unknown):Promise<SnapshotStub>=>({val:()=>null,exists:()=>false}));
const setMock=vi.fn(async (_reference:unknown,_value:unknown)=>{});
const removeMock=vi.fn(async (_reference:unknown)=>{});
vi.mock("firebase/database",()=>({
  ref:(database:unknown,path:string)=>refMock(database,path),
  get:(reference:unknown)=>getMock(reference),
  set:(reference:unknown,value:unknown)=>setMock(reference,value),
  remove:(reference:unknown)=>removeMock(reference)
}));
const event:Event={id:"e1",title:"Cup",module:"badminton",startDate:"2026-12-01",endDate:"2026-12-02",status:"draft",participants:[],matches:[]};
const mapper={collection:(scope:string)=>`staging/${scope}/events`,item:(scope:string,id:string)=>`staging/${scope}/events/${id}`};
describe("FirebaseEventRepository safety and CRUD",()=>{
 const repository=()=>new FirebaseEventRepository(db as never,mapper,"tenant-a");
 beforeEach(()=>{vi.clearAllMocks();getMock.mockResolvedValue({val:()=>({e1:event}),exists:()=>true});});
 it("lists only the constructor-bound scope",async()=>{
  await expect(repository().list("tenant-a")).resolves.toEqual([event]);
  expect(refMock).toHaveBeenCalledWith(db,"staging/tenant-a/events");
  await expect(repository().list("tenant-b")).rejects.toThrow("SCOPE_MISMATCH");
 });
 it("uses the trusted projection reader instead of a direct collection read",async()=>{
  const projected=new FirebaseEventRepository(db as never,mapper,"tenant-a",async()=>[event]);
  await expect(projected.list("tenant-a")).resolves.toEqual([event]);
  expect(getMock).not.toHaveBeenCalled();
  await expect(projected.get("e1")).resolves.toEqual(event);
  expect(getMock).not.toHaveBeenCalled();
 });
 it("reads a scoped event",async()=>{
  getMock.mockResolvedValueOnce({val:()=>({e1:event}),exists:()=>true});
  await expect(repository().get("e1")).resolves.toEqual(event);
  expect(refMock).toHaveBeenCalledWith(db,"staging/tenant-a/events/e1");
 });
 it("filters malformed or mismatched RTDB records before returning them",async()=>{
  getMock.mockResolvedValueOnce({val:()=>({e1:event,bad:{...event,id:"different"},invalid:{...event,module:"unknown"}}),exists:()=>true});
  await expect(repository().list("tenant-a")).resolves.toEqual([event]);
  getMock.mockResolvedValueOnce({val:()=>({...event,id:"different"}),exists:()=>true});
  await expect(repository().get("e1")).resolves.toBeNull();
 });
 it("returns null when the requested event does not exist",async()=>{
  getMock.mockResolvedValueOnce({val:()=>null,exists:()=>false});
  await expect(repository().get("missing")).resolves.toBeNull();
 });
 it("creates, updates and removes using the mapped item path",async()=>{
  const repo=repository();await repo.create(event);await repo.update("e1",{title:"Updated"});await repo.remove("e1");
  expect(setMock).toHaveBeenCalledWith({path:"staging/tenant-a/events/e1"},event);
  expect(setMock).toHaveBeenCalledWith({path:"staging/tenant-a/events/e1/title"},"Updated");
  expect(removeMock).toHaveBeenCalledWith({path:"staging/tenant-a/events/e1"});
 });
 it("rejects path traversal and slash-bearing IDs before any write",async()=>{
  const bad=new FirebaseEventRepository(db as never,{collection:()=>"staging/../root",item:()=>"bad"},"tenant-a");
  await expect(bad.list("tenant-a")).rejects.toThrow("INVALID_FIREBASE_PATH");
  await expect(repository().create({...event,id:"nested/id"})).rejects.toThrow("INVALID_EVENT_ID");
  expect(setMock).not.toHaveBeenCalled();
 });
 it("rejects attempts to mutate an event ID",async()=>{
  await expect(repository().update("e1",{id:"e2"})).rejects.toThrow("EVENT_ID_IMMUTABLE");
 });
 it("rejects empty scope and unsafe event IDs",async()=>{
  expect(()=>new FirebaseEventRepository(db as never,mapper," ")).toThrow("INVALID_SCOPE");
  expect(()=>new FirebaseEventRepository(db as never,mapper,"tenant/a")).toThrow("INVALID_SCOPE");
  await expect(repository().get("a/b")).rejects.toThrow("INVALID_EVENT_ID");
  await expect(repository().get("bad#key")).rejects.toThrow("INVALID_EVENT_ID");
 });
});
