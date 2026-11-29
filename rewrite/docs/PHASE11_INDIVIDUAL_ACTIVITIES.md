# Phase 11 — Running, shuttle, cooking and handmade workspaces

## Scope
- Running participant registration with unique bibs, elapsed-time results, DNF/DNS/DSQ statuses and finisher ranking
- Shuttle/jump-rope attempt capture with attempt uniqueness, validity flags and best valid result
- Cooking and handmade weighted rubrics with required criteria, per-entry score validation and immutable submitted results
- Shared activity standings, participant summaries and UTF-8 CSV export
- Responsive workspaces integrated into the existing Event aggregate and EventService persistence
- Demo mode remains in-memory; Firebase remains behind the Phase 8 fail-closed staging guard

## Verification
- Domain tests cover participant/bib validation, running ranks and non-finishers, shuttle best-valid attempt and duplicate/range rejection, weighted judging, locked scores and CSV export
- CI typecheck/build/unit tests and regression suite required
- Chrome DevTools MCP end-to-end checks required for all four workspaces on desktop and mobile
- No production Firebase roots, credentials, rules or data touched
