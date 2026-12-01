import { describe, expect, it } from "vitest";
import { normalizeActorScopes } from "./actor-scopes";

describe("normalizeActorScopes", () => {
  it("returns no scopes for missing or non-array session values", () => {
    expect(normalizeActorScopes(undefined)).toEqual([]);
    expect(normalizeActorScopes(null)).toEqual([]);
    expect(normalizeActorScopes("tenant-a")).toEqual([]);
    expect(normalizeActorScopes({ scope: "tenant-a" })).toEqual([]);
  });

  it("ignores null, undefined and malformed entries without throwing", () => {
    expect(normalizeActorScopes(["tenant-a", null, undefined, 42, {}, false])).toEqual(["tenant-a"]);
  });

  it("trims whitespace and excludes empty, wildcard and path-like scopes", () => {
    expect(normalizeActorScopes([" tenant-a ", " ", "", "*", "tenant/a", " tenant-b "])).toEqual(["tenant-a", "tenant-b"]);
  });
});
