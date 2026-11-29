import{beforeEach,describe,it,expect,vi}from"vitest";
import type{Auth}from"firebase/auth";
const mocks=vi.hoisted(()=>({onAuthStateChanged:vi.fn(),signInWithEmailAndPassword:vi.fn(),signOut:vi.fn()}));
vi.mock("firebase/auth",()=>mocks);
import{FirebaseAuthPort}from"./firebase-auth";
type UserStub={uid:string;getIdTokenResult:()=>Promise<{claims:Record<string,unknown>}>};
let authCallback:((user:UserStub|null)=>void)|undefined;
const unsubscribe=vi.fn();
describe("FirebaseAuthPort",()=>{
 beforeEach(()=>{
  vi.clearAllMocks();
  authCallback=undefined;
  mocks.onAuthStateChanged.mockImplementation((_auth:unknown,callback:(user:UserStub|null)=>void)=>{authCallback=callback;return unsubscribe;});
  mocks.signInWithEmailAndPassword.mockResolvedValue(undefined);
  mocks.signOut.mockResolvedValue(undefined);
 });
 it("restores and publishes a verified role session",async()=>{
  const port=new FirebaseAuthPort({} as Auth);
  expect(port.current()).toEqual({actor:null,loading:true});
  const listener=vi.fn();port.subscribe(listener);
  authCallback?.({uid:"user-1",getIdTokenResult:async()=>({claims:{role:"umpire",scopes:["event-1"]}})});
  await Promise.resolve();await Promise.resolve();
  expect(port.current()).toEqual({actor:{uid:"user-1",role:"umpire",scopes:["event-1"]},loading:false,error:undefined});
  expect(listener).toHaveBeenLastCalledWith(port.current());
  port.dispose();expect(unsubscribe).toHaveBeenCalledOnce();
 });
 it("does not let a stale token lookup restore a signed-out user",async()=>{
  const port=new FirebaseAuthPort({} as Auth);
  let resolveToken!:(value:{claims:Record<string,unknown>})=>void;
  const pending=new Promise<{claims:Record<string,unknown>}>(resolve=>{resolveToken=resolve;});
  authCallback?.({uid:"old-user",getIdTokenResult:()=>pending});
  authCallback?.(null);
  resolveToken({claims:{role:"admin",scopes:["*"]}});
  await Promise.resolve();await Promise.resolve();
  expect(port.current()).toEqual({actor:null,loading:false});
  port.dispose();
 });
 it("rejects empty credentials and delegates sign in/sign out",async()=>{
  const port=new FirebaseAuthPort({} as Auth);
  await expect(port.signIn(" ","")).rejects.toThrow("AUTH_CREDENTIALS_REQUIRED");
  await port.signIn(" user@example.com ","secret");
  await port.signOut();
  expect(mocks.signInWithEmailAndPassword).toHaveBeenCalledWith(expect.anything(),"user@example.com","secret");
  expect(mocks.signOut).toHaveBeenCalledOnce();
  port.dispose();
 });
});
