import type {Actor} from "./domain";

/** Capability names are enforced by services, never inferred from hidden UI controls. */
export type Permission =
  | "event.read"
  | "event.write"
  | "participant.write"
  | "schedule.write"
  | "score.write"
  | "report.read"
  | "report.export"
  | "settings.write";

const policy: Record<Actor["role"], readonly Permission[]> = {
  admin: ["event.read","event.write","participant.write","schedule.write","score.write","report.read","report.export","settings.write"],
  umpire: ["event.read","score.write","report.read"],
  viewer: ["event.read","report.read"]
};

export function authorize(actor: Actor, permission: Permission, scope?: string): boolean {
  if (!policy[actor.role].includes(permission)) return false;
  if (scope === undefined) return true;
  return actor.scopes.includes("*") || actor.scopes.includes(scope);
}

export function permissionsFor(role: Actor["role"]): readonly Permission[] {
  return policy[role];
}
