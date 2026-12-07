/** Normalize untrusted scope data before workspace selection or rendering. */
export function normalizeActorScopes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((scope): scope is string => typeof scope === "string")
    .map(scope => scope.trim())
    .filter(scope => Boolean(scope) && scope !== "*" && !scope.includes("/"));
}
