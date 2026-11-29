# Feature traceability

Source: docs/FEATURE_CATALOG.md baseline 2026-11-29. Register only; implementation and verification statuses must remain evidence-backed.

- HUB-001..008: unified navigation, catalog, dashboard, contextual search, responsive, loading/empty/error/permission/retry, accessibility, performance.
- ACT-001..007: activity CRUD, list filters/sort, tournament/content lifecycle, calendar, results, reports and preserved templates.
- MOD-BAD: tournament, participants/teams, schedule/matches/scoring/results/standings; three specified formats; reschedule only unplayed; cross-discipline daily match cap; per-team/day 2/3/4; date filters; groups A/B.
- MOD-VOL: teams, schedule/matches, set scores, results, standings.
- MOD-FOT: teams, schedule/matches, score, results, standings.
- MOD-RUN: running events, participants, timing/results, reports; Phase 11 lifecycle workspace implemented and CI/browser verified.
- MOD-SHU: jump rope/Shuttlecock; official display name requires source confirmation; Phase 11 lifecycle workspace implemented and CI/browser verified.
- MOD-COO/MOD-HAN: activities/contests, teams/participants, weighted judging and reports; Phase 11 lifecycle workspaces implemented and CI/browser verified.
- IAM-001..005: Admin, Umpire route, read-only Viewer, test data isolation, Firebase Auth/session. Phase 12 capability matrix unit tests added; UI and service-level parity audit remains active.
- ACT-006/007: reports and module-specific PPT templates remain Phase 12 work; original assets must not be modified.
- Integrity: preserve Firebase roots/schema/IDs, no reset/seed/second business datastore; enforce rules server-side.
- QA: role × viewport, emulator security, browser MCP, regression evidence, release gate.

A requirement is verified only when the implementation, service/rules enforcement and linked test evidence all exist.
