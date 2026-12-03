import {describe,it,expect} from "vitest";
import {authorize,permissionsFor,roleForScope} from "./policy";
import type {Actor} from "./domain";
describe("role and scope access matrix",()=>{
 const actor=(role:Actor["role"],scopes=["e1"]):Actor=>({uid:role,role,scopes});
 it("keeps viewer read-only",()=>{const a=actor("viewer");expect(authorize(a,"event.read","e1")).toBe(true);for(const p of ["event.write","score.write","settings.write","report.export","registration.submit","finance.write"] as const)expect(authorize(a,p,"e1")).toBe(false);});
 it("limits umpire to scoring in assigned scope",()=>{const a=actor("umpire");expect(authorize(a,"score.write","e1")).toBe(true);expect(authorize(a,"score.write","e2")).toBe(false);expect(authorize(a,"settings.write","e1")).toBe(false);});
 it("gives organizer event and tournament operations but not finance/admin",()=>{const a=actor("organizer");for(const p of ["event.read","event.write","settings.write","registration.submit","registration.review","schedule.write","referee.write"] as const)expect(authorize(a,p,"e1")).toBe(true);for(const p of ["finance.write","admin.manage"] as const)expect(authorize(a,p,"e1")).toBe(false);});
 it("limits team managers to event read and registration submit",()=>{const a=actor("team_manager");expect(authorize(a,"event.read","e1")).toBe(true);expect(authorize(a,"registration.submit","e1")).toBe(true);expect(authorize(a,"registration.review","e1")).toBe(false);expect(authorize(a,"schedule.write","e1")).toBe(false);});
 it("gives admin all permissions only in explicit scope or wildcard",()=>{const a=actor("admin",["*"]);for(const p of ["event.read","event.write","score.write","settings.write","report.export","registration.submit","registration.review","schedule.write","referee.write","finance.write","admin.manage"] as const)expect(authorize(a,p,"e1")).toBe(true);expect(authorize(actor("admin"),"admin.manage","e2")).toBe(false);});
 it("resolves distinct roles independently for each tenant",()=>{const a:Actor={uid:"u1",role:"viewer",scopes:["club-a","club-b"],memberships:{"club-a":"admin","club-b":"umpire"}};expect(roleForScope(a,"club-a")).toBe("admin");expect(roleForScope(a,"club-b")).toBe("umpire");expect(authorize(a,"finance.write","club-a")).toBe(true);expect(authorize(a,"score.write","club-b")).toBe(true);expect(authorize(a,"finance.write","club-b")).toBe(false);expect(authorize(a,"event.read","club-c")).toBe(false);});
 it("returns no permissions outside scope",()=>{expect(permissionsFor(actor("organizer"),"e2")).toEqual([]);});
});
