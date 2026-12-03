import{getApps,initializeApp,type FirebaseApp,type FirebaseOptions}from"firebase/app";
import{getAuth}from"firebase/auth";
import{getDatabase}from"firebase/database";
import{getFunctions,httpsCallable}from"firebase/functions";
import{initializeAppCheck,ReCaptchaV3Provider,type AppCheck}from"firebase/app-check";
import{FirebaseAuthPort}from"./firebase-auth";
import{FirebaseEventRepository}from"./firebase-event-repository";
import{resolveStagingEventStoreConfig,type ActivityHubRuntimeEnv}from"./staging-config";
const env=import.meta.env;let appCheck:AppCheck|null=null;
export function getConfiguredFirebaseApp():FirebaseApp|null{
 const config:FirebaseOptions={apiKey:env.VITE_FIREBASE_API_KEY,authDomain:env.VITE_FIREBASE_AUTH_DOMAIN,databaseURL:env.VITE_FIREBASE_DATABASE_URL,projectId:env.VITE_FIREBASE_PROJECT_ID,appId:env.VITE_FIREBASE_APP_ID};
 const required=[config.apiKey,config.authDomain,config.projectId,config.appId];
 if(required.some(value=>typeof value!=="string"||!value.trim()))return null;
 return getApps().find(candidate=>candidate.name==="topkey-activity-hub")??initializeApp(config,"topkey-activity-hub");
}
function ensureAppCheck(app:FirebaseApp):boolean{
 const siteKey=env.VITE_FIREBASE_APPCHECK_RECAPTCHA_SITE_KEY?.trim();
 if(!siteKey)return false;
 try{appCheck=appCheck??initializeAppCheck(app,{provider:new ReCaptchaV3Provider(siteKey),isTokenAutoRefreshEnabled:true});return true;}catch{return false;}
}
export function createFirebaseAuthPort():FirebaseAuthPort|null{
 const app=getConfiguredFirebaseApp();const staging=resolveStagingEventStoreConfig(env as unknown as ActivityHubRuntimeEnv);
 return app&&staging?new FirebaseAuthPort(getAuth(app),getDatabase(app),staging.root):null;
}
export function createFirebaseEventRepository(scope:string):FirebaseEventRepository|null{
 const app=getConfiguredFirebaseApp();const staging=resolveStagingEventStoreConfig(env as unknown as ActivityHubRuntimeEnv);
 if(!app||!staging||!scope.trim()||!ensureAppCheck(app))return null;
 const paths={collection:(tenant:string)=>`${staging.root}/${tenant}/events`,item:(tenant:string,id:string)=>`${staging.root}/${tenant}/events/${id}`};
 const read=async(tenant:string):Promise<unknown[]>=>{
  const callable=httpsCallable<{scope:string},unknown[]>(getFunctions(app), "readTenantEvents");
  const result=await callable({scope:tenant});return Array.isArray(result.data)?result.data:[];
 };
 return new FirebaseEventRepository(getDatabase(app),paths,scope,read);
}

export type TenantMemberInput={scope:string;uid:string;role:"admin"|"organizer"|"umpire"|"team_manager"|"viewer";active:boolean};
export async function setFirebaseTenantMember(input:TenantMemberInput):Promise<void>{
 const app=getConfiguredFirebaseApp();
 if(!app||!ensureAppCheck(app))throw new Error("FIREBASE_APPCHECK_REQUIRED");
 const call=httpsCallable<TenantMemberInput,{ok:boolean}>(getFunctions(app),"setTenantMember");
 await call(input);
}
export type TeamManagerAssignmentInput={scope:string;eventId:string;uid:string;registrationIds:string[]};
export async function assignFirebaseTeamManagerRegistrations(input:TeamManagerAssignmentInput):Promise<void>{
 const app=getConfiguredFirebaseApp();
 if(!app||!ensureAppCheck(app))throw new Error("FIREBASE_APPCHECK_REQUIRED");
 const call=httpsCallable<TeamManagerAssignmentInput,{ok:boolean}>(getFunctions(app),"assignTeamManagerRegistrations");
 await call(input);
}

export type TenantMemberRecord={uid:string;role:"admin"|"organizer"|"umpire"|"team_manager"|"viewer";active:boolean;updatedAt:number|null};
export async function listFirebaseTenantMembers(scope:string):Promise<TenantMemberRecord[]>{
 const app=getConfiguredFirebaseApp();
 if(!app||!ensureAppCheck(app))throw new Error("FIREBASE_APPCHECK_REQUIRED");
 const call=httpsCallable<{scope:string},TenantMemberRecord[]>(getFunctions(app),"listTenantMembers");
 const result=await call({scope});
 if(!Array.isArray(result.data))throw new Error("INVALID_TENANT_MEMBER_RESPONSE");
 return result.data.filter(member=>member&&typeof member.uid==="string"&&typeof member.active==="boolean");
}
