import type{Actor,Role}from"./domain";
export interface AuthSession{actor:Actor|null;loading:boolean;error?:string}
export interface AuthPort{current():AuthSession;subscribe(listener:(s:AuthSession)=>void):()=>void;signIn(email:string,password:string):Promise<void>;signOut():Promise<void>;dispose?():void}
const roles:readonly Role[]=["admin","organizer","umpire","team_manager","viewer"];
export function actorFromClaims(uid:string,claims:Record<string,unknown>):Actor|null{
 const role=claims.role;
 if(typeof role!=="string"||!roles.includes(role as Role))return null;
 const scopes=Array.isArray(claims.scopes)?claims.scopes.filter((x):x is string=>typeof x==="string").map(x=>x.trim()).filter(Boolean):[];
 return{uid,role:role as Role,scopes};
}
export function requireActor(session:AuthSession):Actor{
 if(session.loading)throw Error("AUTH_LOADING");
 if(!session.actor)throw Error("AUTH_REQUIRED");
 return session.actor;
}
