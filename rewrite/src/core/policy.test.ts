import {describe,it,expect} from "vitest";import {authorize} from "./policy";import type {Actor} from "./domain";
describe("policy",()=>{const viewer:Actor={uid:"v",role:"viewer",scopes:["e1"]};const umpire:Actor={uid:"u",role:"umpire",scopes:["e1"]};const admin:Actor={uid:"a",role:"admin",scopes:["*"]};
it("viewer is read only",()=>{expect(authorize(viewer,"event.read","e1")).toBe(true);expect(authorize(viewer,"score.write","e1")).toBe(false)});
it("umpire can score but not administer",()=>{expect(authorize(umpire,"score.write","e1")).toBe(true);expect(authorize(umpire,"settings.write","e1")).toBe(false)});
it("admin manages scoped operations",()=>expect(authorize(admin,"settings.write","e1")).toBe(true));});