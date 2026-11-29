import {describe,it,expect} from "vitest";
import {authorize,permissionsFor,type Permission} from "./policy";
import type {Actor,Role} from "./domain";

const actor=(role:Role,scopes:string[]=["event-a"]):Actor=>({uid:role,role,scopes});
const permissions:Permission[]=["event.read","event.write","participant.write","schedule.write","score.write","report.read","report.export","settings.write"];

describe("role capability matrix",()=>{
  it("grants only the documented Admin, Umpire and Viewer capabilities",()=>{
    const expected:Record<Role,Permission[]> = {
      admin:permissions,
      umpire:["event.read","score.write","report.read"],
      viewer:["event.read","report.read"]
    };
    for(const role of ["admin","umpire","viewer"] as const){
      expect([...permissionsFor(role)]).toEqual(expected[role]);
      for(const permission of permissions)
        expect(authorize(actor(role),permission)).toBe(expected[role].includes(permission));
    }
  });
  it("enforces tenant scope for every role, including wildcard grants",()=>{
    for(const role of ["admin","umpire","viewer"] as const){
      expect(authorize(actor(role), "event.read","event-a")).toBe(true);
      expect(authorize(actor(role), "event.read","event-b")).toBe(false);
      expect(authorize(actor(role,["*"]), "event.read","event-b")).toBe(true);
    }
  });
  it("does not allow an unscoped actor to access a scoped resource",()=>{
    expect(authorize(actor("admin",[]),"event.read","event-a")).toBe(false);
  });
  it("rejects unknown runtime permission strings safely",()=>{
    expect(authorize(actor("admin"),"root.delete" as Permission)).toBe(false);
  });
});
