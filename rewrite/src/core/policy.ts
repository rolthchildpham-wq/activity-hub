import type {Actor} from "./domain";
export type Permission="event.read"|"event.write"|"score.write"|"settings.write"|"report.export"|"registration.submit"|"registration.review"|"schedule.write"|"referee.write"|"finance.write"|"admin.manage";
const policy:Record<Actor["role"],Permission[]>={
 admin:["event.read","event.write","score.write","settings.write","report.export","registration.submit","registration.review","schedule.write","referee.write","finance.write","admin.manage"],
 organizer:["event.read","event.write","settings.write","report.export","registration.submit","registration.review","schedule.write","referee.write"],
 umpire:["event.read","score.write"],
 team_manager:["event.read","registration.submit"],
 viewer:["event.read"]
};
const inScope=(actor:Actor,scope:string)=>actor.scopes.includes("*")||actor.scopes.includes(scope);
export function authorize(actor:Actor,permission:Permission,scope?:string){
 return policy[actor.role].includes(permission)&&(!scope||inScope(actor,scope));
}
export function permissionsFor(actor:Actor,scope:string):Permission[]{
 return inScope(actor,scope)?[...policy[actor.role]]:[];
}
