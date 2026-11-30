import{onAuthStateChanged,signInWithEmailAndPassword,signOut,type Auth}from"firebase/auth";
import{get,ref,type Database}from"firebase/database";
import type{AuthPort,AuthSession}from"./auth";
import{actorFromClaims,actorFromMemberships}from"./auth";
export class FirebaseAuthPort implements AuthPort{
 private session:AuthSession={actor:null,loading:true};
 private listeners=new Set<(session:AuthSession)=>void>();
 private revision=0;
 private unsubscribeAuth:()=>void;
 constructor(private auth:Auth,private db:Database,private root="activity_hub_staging"){
  this.unsubscribeAuth=onAuthStateChanged(auth,user=>{
   const revision=++this.revision;
   if(!user){this.publish({actor:null,loading:false});return;}
   void (async()=>{
    const token=await user.getIdTokenResult();
    const rawScopes=token.claims.activityHubScopes;
    if(Array.isArray(rawScopes)){
     const scopes=rawScopes.filter((value):value is string=>typeof value==="string"&&/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(value));
     const entries=await Promise.all(scopes.map(async scope=>{
      const snapshot=await get(ref(this.db,`${this.root}/${scope}/members/${user.uid}`));
      return [scope,snapshot.val()] as const;
     }));
     if(revision!==this.revision)return;
     const actor=actorFromMemberships(user.uid,Object.fromEntries(entries));
     this.publish({actor,loading:false,error:actor?undefined:"Tài khoản không có membership tenant đang hoạt động"});
     return;
    }
    // Temporary compatibility path for users not yet migrated to tenant claims.
    if(revision!==this.revision)return;
    const actor=actorFromClaims(user.uid,token.claims);
    this.publish({actor,loading:false,error:actor?undefined:"Tài khoản chưa được cấp membership tenant"});
   })().catch(error=>{
    if(revision!==this.revision)return;
    this.publish({actor:null,loading:false,error:error instanceof Error?error.message:"Không xác thực được membership"});
   });
  });
 }
 private publish(session:AuthSession){this.session=session;for(const listener of this.listeners)listener(session);}
 current(){return this.session;}
 subscribe(listener:(session:AuthSession)=>void){this.listeners.add(listener);listener(this.session);return()=>this.listeners.delete(listener);}
 async signIn(email:string,password:string){
  if(!email.trim()||!password)throw new Error("AUTH_CREDENTIALS_REQUIRED");
  await signInWithEmailAndPassword(this.auth,email.trim(),password);
 }
 async signOut(){await signOut(this.auth);}
 dispose(){this.revision++;this.unsubscribeAuth();this.listeners.clear();}
}
