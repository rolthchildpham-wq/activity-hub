import{describe,it,expect}from"vitest";
import{actorFromClaims,requireActor}from"./auth";
describe("auth claims and session guards",()=>{
 it("accepts all explicitly supported roles and trims scopes",()=>{for(const role of ["admin","organizer","umpire","team_manager","viewer"])expect(actorFromClaims("u1",{role,scopes:[" event-a ","",4,"*"]})).toEqual({uid:"u1",role,scopes:["event-a","*"]});});
 it("rejects missing and unknown roles",()=>{expect(actorFromClaims("u1",{scopes:["*"]})).toBeNull();expect(actorFromClaims("u1",{role:"owner",scopes:["*"]})).toBeNull();});
 it("does not trust non-array scopes",()=>{expect(actorFromClaims("u1",{role:"viewer",scopes:"*"})).toEqual({uid:"u1",role:"viewer",scopes:[]});});
 it("blocks access while loading or unauthenticated",()=>{expect(()=>requireActor({actor:null,loading:true})).toThrow("AUTH_LOADING");expect(()=>requireActor({actor:null,loading:false})).toThrow("AUTH_REQUIRED");});
 it("returns the verified actor",()=>{const actor=actorFromClaims("u1",{role:"umpire",scopes:["event-a"]})!;expect(requireActor({actor,loading:false})).toBe(actor);});
});
