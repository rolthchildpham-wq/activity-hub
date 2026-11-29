import{onAuthStateChanged,signInWithEmailAndPassword,signOut,type Auth}from"firebase/auth";
import type{AuthPort,AuthSession}from"./auth";
import{actorFromClaims}from"./auth";
export class FirebaseAuthPort implements AuthPort{
 private session:AuthSession={actor:null,loading:true};
 private listeners=new Set<(session:AuthSession)=>void>();
 private revision=0;
 private unsubscribeAuth:()=>void;
 constructor(private auth:Auth){
  this.unsubscribeAuth=onAuthStateChanged(auth,user=>{
   const revision=++this.revision;
   if(!user){this.publish({actor:null,loading:false});return;}
   void user.getIdTokenResult().then(token=>{
    if(revision!==this.revision)return;
    const actor=actorFromClaims(user.uid,token.claims);
    this.publish({actor,loading:false,error:actor?undefined:"Tài khoản chưa được cấp role hợp lệ"});
   }).catch(error=>{
    if(revision!==this.revision)return;
    this.publish({actor:null,loading:false,error:error instanceof Error?error.message:"Không xác thực được phiên"});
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
