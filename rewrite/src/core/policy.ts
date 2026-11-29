import type {Actor} from "./domain";
export type Permission="event.read"|"event.write"|"score.write"|"settings.write"|"report.export";
const policy:Record<Actor["role"],Permission[]>={admin:["event.read","event.write","score.write","settings.write","report.export"],umpire:["event.read","score.write"],viewer:["event.read"]};
const inScope=(actor:Actor,scope:string)=>actor.scopes.includes("*")||actor.scopes.includes(scope);
export function authorize(actor:Actor,permission:Permission,scope?:string){
 return policy[actor.role].includes(permission)&&(!scope||inScope(actor,scope));
}
export function permissionsFor(actor:Actor,scope:string):Permission[]{
 return inScope(actor,scope)?[...policy[actor.role]]:[];
}
