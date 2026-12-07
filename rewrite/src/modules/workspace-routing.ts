import type { SportModule } from "../core/domain";

export type WorkspaceKind = "badminton" | "team" | "activity";

/** Maps each native sport module to the specialized Rewrite workspace that owns its operations. */
export function workspaceKindForModule(module: SportModule): WorkspaceKind {
  switch (module) {
    case "badminton": return "badminton";
    case "football":
    case "volleyball": return "team";
    case "running":
    case "shuttle":
    case "handmade":
    case "cooking": return "activity";
  }
}
