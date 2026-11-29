# Phase 9 — Badminton tournament lifecycle engine

## Delivered in this phase
- Validate tournament IDs, names, entrant IDs, member IDs, draw formats and group counts.
- Build deterministic round-robin fixtures without duplicate pairings.
- Build seeded group fixtures using snake distribution.
- Build single-elimination opening rounds with explicit bye advancers.
- Create later knockout rounds from a validated qualifier list, preserving deterministic byes.
- Record badminton set results through the existing score rules and lock completed matches against overwrite.
- Allocate matches to court/time slots while enforcing court uniqueness, daily match caps and configurable rest intervals for every team member (including doubles members).
- Calculate group standings from match points, set differential and point differential.
- Produce a structured report and UTF-8 BOM CSV export with escaped cells.
- Integrate a responsive tournament workspace into badminton events: create draws, assign courts/times, enter and lock scores, view standings, advance knockout qualifiers, and export CSV.
- Persist tournament state through the existing EventService update boundary; demo mode remains in-memory and Firebase mode remains staging-only.

## API
The public module surface is exported from `src/modules/badminton/index.ts`:
- `createTournament`
- `createKnockoutRound`
- `recordTournamentResult`
- `scheduleTournamentMatches`
- `tournamentStandings`
- `tournamentReport`
- `tournamentReportCsv`

## Safety and invariants
- Entrant identifiers are unique and restricted to Firebase-safe characters.
- A completed result cannot be overwritten through the lifecycle API.
- Scheduling never changes completed matches; already scheduled fixtures are treated as fixed.
- Doubles rest constraints apply to all declared member IDs, not only the team ID.
- Invalid or insufficient court/time slots fail without returning a partially scheduled tournament.
- No Firebase project, production data, security rules or deployment settings are modified.

## Remaining acceptance
- Integrate the lifecycle API into the badminton event editor and persist tournament changes through the authorized EventService path.
- Verify the complete create → draw → schedule → score → standings → report flow through Chrome DevTools MCP.
- Complete full regression, typecheck and production build on the Phase 9 PR before merge.
