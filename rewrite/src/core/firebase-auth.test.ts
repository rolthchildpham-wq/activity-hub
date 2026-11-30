import{beforeEach,describe,it,expect,vi}from"vitest";
import type{Auth}from"firebase/auth";
import type{Database}from"firebase/database";
const mocks=vi.hoisted(()=>({onAuthStateChanged:vi.fn(),signInWithEmailAndPassword:vi.fn(),signOut:vi.fn(),get:vi.fn(),ref:vi.fn()}));
vi.mock("firebase/auth",()=>({onAuthStateChanged:mocks.onAuthStateChanged,signInWithEmailAndPassword:mocks.signInWithEmailAndPassword,signOut:mocks.signOut}));
vi.mock("firebase/database",()=>({get:mocks.get,ref:mocks.ref}));
import{FirebaseAuthPort}from"./firebase-auth";
type UserStub={uid:string;getIdTokenResult:()=>Promise<{claims:Record<string,unknown>}>};
let authCallback:((user:UserStub|null)=>void)|undefined;
const unsubscribe=vi.fn();
describe("FirebaseAuthPort",()=>{
 beforeEach(()=>{
  vi.clearAllMocks();authCallback=undefined;
  mocks.onAuthStateChanged.mockImplementation((_auth:unknown,callback:(user:UserStub|null)=>void)=>{authCallback=callback;return unsubscribe;});
  mocks.signInWithEmailAndPassword.mockResolvedValue(undefined);mocks.signOut.mockResolvedValue(undefined);
  mocks.ref.mockImplementation((_db:unknown,path:string)=>({path}));
  mocks.get.mockImplementation(async(reference:{path:string})=>({val:()=>reference.path.endsWith("/members/user-1")?{role:"umpire",active:true}:null}));
 });
 it("restores the user's live tenant membership, not a global role claim",async()=>{
  const port=new FirebaseAuthPort({} as Auth,{} as Database);
  expect(port.current()).toEqual({actor:null,loading:true});
  const listener=vi.fn();port.subscribe(listener);
  authCallback?.({uid:"user-1",getIdTokenResult:async()=>({claims:{activityHubScopes:["event-1"]}})});
  await Promise.resolve();await Promise.resolve();await Promise.resolve();
  expect(mocks.ref).toHaveBeenCalledWith(expect.anything(),"activity_hub_staging/event-1/members/user-1");
  expect(port.current()).toEqual({actor:{uid:"user-1",role:"umpire",scopes:["event-1"],memberships:{"event-1":"umpire"}},loading:false,error:undefined});
  expect(listener).toHaveBeenLastCalledWith(port.current());
  port.dispose();expect(unsubscribe).toHaveBeenCalledOnce();
 });
 it("does not restore an inactive tenant membership",async()=>{
  mocks.get.mockResolvedValue({val:()=>({role:"admin",active:false})});
  const port=new FirebaseAuthPort({} as Auth,{} as Database);
  authCallback?.({uid:"user-1",getIdTokenResult:async()=>({claims:{activityHubScopes:["event-1"]}})});
  await Promise.resolve();await Promise.resolve();await Promise.resolve();
  expect(port.current()).toEqual({actor:null,loading:false,error:"Tài khoản không có membership tenant đang hoạt động"});
  port.dispose();
 });
 it("does not let a stale token lookup restore a signed-out user",async()=>{
  const port=new FirebaseAuthPort({} as Auth,{} as Database);
  let resolveToken!:(value:{claims:Record<string,unknown>})=>void;
  const pending=new Promise<{claims:Record<string,unknown>}>(resolve=>{resolveToken=resolve;});
  authCallback?.({uid:"old-user",getIdTokenResult:()=>pending});
  authCallback?.(null);resolveToken({claims:{activityHubScopes:["event-1"]}});
  await Promise.resolve();await Promise.resolve();
  expect(port.current()).toEqual({actor:null,loading:false});port.dispose();
 });
 it("rejects empty credentials and delegates sign in/sign out",async()=>{
  const port=new FirebaseAuthPort({} as Auth,{} as Database);
  await expect(port.signIn(" ","")).rejects.toThrow("AUTH_CREDENTIALS_REQUIRED");
  await port.signIn(" user@example.com ","secret");await port.signOut();
  expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(),"user@example.com","secret");
  expect(mocks.signOut).toHaveBeenCalledOnce();port.dispose();
 });
});
