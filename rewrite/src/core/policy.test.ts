import {describe,it,expect} from "vitest";
import {authorize,permissionsFor} from "./policy";
import type {Actor} from "./domain";

describe("role and scope access matrix",()=>{
 const viewer:Actor={uid:"v",role:"viewer",scopes:["e1"]};
 const umpire:Actor={uid:"u",role:"umpire",scopes:["e1"]};
 const admin:Actor={uid:"a",role:"admin",scopes:["*"]};

 it("viewer is read-only across event, score, settings and report actions",()=>{
  expect(authorize(viewer,"event.read","e1")).toBe(true);
  for(const permission of ["event.write","score.write","settings.write","report.export"] as const)
   expect(authorize(viewer,permission,"e1")).toBe(false);
 });
 it("umpire can score only inside assigned scope and cannot administer",()=>{
  expect(authorize(umpire,"event.read","e1")).toBe(true);
  expect(authorize(umpire,"score.write","e1")).toBe(true);
  for(const permission of ["event.write","settings.write","report.export"] as const)
   expect(authorize(umpire,permission,"e1")).toBe(false);
  expect(authorize(umpire,"score.write","e2")).toBe(false);
 });
 it("admin manages all operations only within explicit scope or wildcard",()=>{
  for(const permission of ["event.read","event.write","score.write","settings.write","report.export"] as const)
   expect(authorize(admin,permission,"e1")).toBe(true);
  expect(authorize({...admin,scopes:["e1"]},"settings.write","e2")).toBe(false);
 });
 it("exposes a deterministic role matrix for a requested scope",()=>{
  expect(permissionsFor(viewer,"e1")).toEqual(["event.read"]);
  expect(permissionsFor(umpire,"e1")).toEqual(["event.read","score.write"]);
  expect(permissionsFor(umpire,"e2")).toEqual([]);
 });
});
