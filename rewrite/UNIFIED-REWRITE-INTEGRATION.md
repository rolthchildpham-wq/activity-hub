# Unified Rewrite integration — PR #188 onward

## Release architecture
- `rewrite/` is the only application build and production deployment target.
- `next-ui/` is retained as an integration source inventory, not a second deployable application.
- Legacy TOPKEY/Vlog modules remain separately governed until their operational contracts and permissions are migrated and tested.
- Production Firebase Rules, tenant scopes, auth claims and data paths are not weakened to force compatibility.

## PR coverage
- #188–200: Rewrite foundation, auth/session, tenant persistence, seven activity domains, reporting and access matrix.
- #201: superseded by #200; no unique feature was accepted from this closed unmerged branch.
- #202–205: report pipeline, designer and editable PPTX export.
- #207–212: visual direction, dashboard UX, preview pipeline, operations workspaces and mobile fixes.
- #213–223: staging rules, scheduling integrity, role claims, membership provisioning, public registration and review/QR.
- #224–227: Phase 26–32 operations, integrity and security hardening.
- #228–230: Firebase deploy pipeline; #230 switches Hosting to `rewrite/dist`.
- #231: safe in-memory demo seed for seven Rewrite workspaces; included in this branch.

## Next UI integration inventory
`next-ui/` contains eight sports, read-only tournament snapshot routes, schedule, bracket, live overview, check-in, finance, history, referee hand-off and analytics. Its README states that write operations, sport-specific scoring, admin parity, public registration, complete finance, audit writes and Vlog operations remain on legacy operational modules.

## Ported in this slice
- Eight-sport catalogue, with Vlog marked `external-vlog` rather than falsely treated as a native Rewrite module.
- Framework-neutral helpers for live-match deduplication, schedule grouping, bracket grouping, legacy finance aggregation and sports analytics.
- Contract tests in `next-ui-parity.test.ts`.

## Release blockers
- Port Next UI schedule/bracket/analytics/finance/history/check-in/referee presentation into Rewrite's single shell and bind it to tenant-scoped EventService/CompetitionOps.
- Reconcile legacy tournament snapshots with Rewrite Event/CompetitionOps via explicit adapters and fixture tests; no direct cross-writing.
- Keep Vlog as a permission-preserving external handoff until a reviewed migration exists.
- Run Rewrite tests/typecheck/build, backend policy tests, security audit and Chrome DevTools desktop/mobile matrix on this branch.
- Deploy only after reviewed integration merges to `main`; never deploy an unverified branch to production.

## Safety boundary
No second static app or Firebase Hosting route is published. User-facing parity remains a release blocker until implemented and browser-verified.
