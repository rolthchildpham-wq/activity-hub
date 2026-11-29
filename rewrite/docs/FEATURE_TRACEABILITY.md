# Feature traceability

Source: uploaded FEATURE_CATALOG.md baseline 2026-11-29. Register only; no completion claims.

- HUB-001..008: unified navigation, catalog, dashboard, contextual search, responsive, loading/empty/error/permission/retry, accessibility, performance.
- ACT-001..007: activity CRUD, list filters/sort, tournament/content lifecycle, calendar, results, reports and preserved templates.
- MOD-BAD: tournament, participants/teams, schedule/matches/scoring/results/standings; three specified formats; reschedule only unplayed; cross-discipline daily match cap; per-team/day 2/3/4; date filters; groups A/B.
- MOD-VOL: teams, schedule/matches, set scores, results, standings.
- MOD-FOT: teams, schedule/matches, score, results, standings.
- MOD-RUN: running events, participants, timing/results, reports.
- MOD-SHU: jump rope/Shuttlecock; official display name requires source confirmation.
- MOD-COO/MOD-HAN: activities/contests, teams/participants, judging, reports. Phase 11 workspace/domain implemented; CI, regression and Chrome DevTools MCP full UI gates PASS on PR #199.
- MOD-RUN/MOD-SHU: Phase 11 domain/workspace implemented for bib-validated running times and DNF/DNS/DSQ, best valid shuttle attempts, standings and CSV export; CI, regression and Chrome DevTools MCP full UI gates PASS on PR #199.
- IAM-001..005: role model has unit coverage for Admin/Umpire/Viewer and scope isolation; Firebase Auth route/session parity remains pending.
- IAM-001..005: Admin, Umpire route, read-only Viewer, test data isolation, Firebase Auth/session.
- Integrity: preserve Firebase roots/schema/IDs, no reset/seed/second business datastore; enforce rules server-side.
- Reports: preserve reference-assets/ppt/report-templates/ originals.
- QA: role × viewport, emulator security, browser MCP, regression evidence, release gate.

All requirements remain unverified until implementation and linked test evidence exist.