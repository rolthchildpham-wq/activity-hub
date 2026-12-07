import { describe, expect, it } from "vitest";
import { workspaceKindForModule } from "./workspace-routing";

describe("workspace routing", () => {
  it.each([
    ["badminton", "badminton"],
    ["football", "team"],
    ["volleyball", "team"],
    ["running", "activity"],
    ["shuttle", "activity"],
    ["handmade", "activity"],
    ["cooking", "activity"]
  ] as const)("routes %s to its specialized workspace", (module, expected) => {
    expect(workspaceKindForModule(module)).toBe(expected);
  });
});
