import type {Actor} from "./domain";
export type Permission="event.read"|"event.write"|"score.write"|"settings.write"|"report.export";
const policy:Record<Actor["role"],Permission[]>={admin:["event.read","event.write","score.write","settings.write","report.export"],umpire:["event.read","score.write"],viewer:["event.read"]};
export function authorize(actor:Actor,permission:Permission,scope?:string){return policy[actor.role].includes(permission)&&(!scope||actor.scopes.includes(scope)||actor.scopes.includes("*"));}
