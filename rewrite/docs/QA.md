# QA Gate

| Gate | Status |
|---|---|
| Inventory all live source/modules | Pending — full feature parity audit remains open |
| Feature catalog and exemplar mapping | Registered; implementation traceability in progress |
| Unit/integration coverage | Phase 9 badminton, Phase 10 team-sport and Phase 11 individual/judged activity domain tests added; full feature parity pending |
| Firebase Emulator rules tests | PASS — Phase 7 isolated staging matrix |
| Role/permission tests | Partial — service policy and Emulator matrix covered; full route matrix pending |
| Badminton tournament domain | Implemented — seeded draws, round robin/groups, knockout byes, scoring lock, schedule constraints, standings and CSV report |
| Badminton event workspace | Implemented; Chrome DevTools MCP desktop/mobile end-to-end gate PASS in Phase 9 |
| Volleyball / football domain | Implemented — round-robin fixtures, sport-specific scoring, immutable results, schedule constraints and standings |
| Volleyball / football event workspaces | Implemented; Phase 10 CI, regression and Chrome DevTools MCP desktop/mobile PASS |
| Running / shuttle / cooking / handmade workspaces | Implemented in Phase 11; awaiting CI and Chrome DevTools MCP verification\n| Responsive Chrome DevTools checks | Phase 9 badminton PASS; Phase 10 team-sport PASS; Phase 11 pending |
| Regression screenshots/evidence | Phase 9 and Phase 10 evidence uploaded; Phase 11 pending |
| CI pass | Phase 10 PASS; verify Phase 11 PR head |
| Staging deploy / rollback readiness | Blocked — requires dedicated staging project and credentials |
| Production promotion | Blocked until all above verified and explicitly approved |
