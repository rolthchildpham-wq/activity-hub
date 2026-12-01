import type{Actor,Role}from"./domain";
export type Permission="event.read"|"event.write"|"score.write"|"settings.write"|"report.export"|"registration.submit"|"registration.review"|"schedule.write"|"referee.write"|"finance.write"|"checkin.write"|"admin.manage";
const policy:Record<Role,Permission[]>={
 admin:["event.read","event.write","score.write","settings.write","report.export","registration.submit","registration.review","schedule.write","referee.write","finance.write","checkin.write","admin.manage"],
 organizer:["event.read","event.write","settings.write","report.export","registration.submit","registration.review","schedule.write","referee.write","checkin.write"],
 umpire:["event.read","score.write"],
 team_manager:["event.read","registration.submit"],
 viewer:["event.read"]
};
export function roleForScope(actor:Actor,scope?:string):Role{
 return scope&&actor.memberships?.[scope] ? actor.memberships[scope] : actor.role;
}
export function authorize(actor:Actor,permission:Permission,scope?:string){
 const role=roleForScope(actor,scope);
 const inScope=!scope||actor.memberships ? (!scope||actor.memberships?.[scope]!==undefined) : (actor.scopes.includes("*")||actor.scopes.includes(scope));
 return policy[role].includes(permission)&&inScope;
}
export function permissionsFor(actor:Actor,scope:string):Permission[]{
 const role=roleForScope(actor,scope);
 return authorize(actor,"event.read",scope)?[...policy[role]]:[];
}
