# QA Gate

| Gate | Status |
|---|---|
| Inventory all live source/modules | Pending — full feature parity audit remains open |
| Feature catalog and exemplar mapping | Registered; implementation traceability in progress |
| Unit/integration coverage | Phase 9 badminton and Phase 10 team-sport domain tests added; full feature parity pending |
| Firebase Emulator rules tests | PASS — Phase 7 isolated staging matrix |
| Role/permission tests | Partial — service policy and Emulator matrix covered; full route matrix pending |
| Badminton tournament domain | Implemented — seeded draws, round robin/groups, knockout byes, scoring lock, schedule constraints, standings and CSV report |
| Badminton event workspace | Implemented; Chrome DevTools MCP desktop/mobile end-to-end gate PASS in Phase 9 |
| Volleyball / football domain | Implemented — round-robin fixtures, sport-specific scoring, immutable results, schedule constraints and standings |
| Volleyball / football event workspaces | Implemented in Phase 10; awaiting CI and Chrome DevTools MCP verification |
| Responsive Chrome DevTools checks | Phase 9 badminton PASS; Phase 10 team-sport checks pending |
| Regression screenshots/evidence | Phase 9 evidence uploaded; Phase 10 evidence pending |
| CI pass | Verify on Phase 10 PR head |
| Staging deploy / rollback readiness | Blocked — requires dedicated staging project and credentials |
| Production promotion | Blocked until all above verified and explicitly approved |
