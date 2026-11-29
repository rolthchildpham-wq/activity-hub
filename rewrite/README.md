# TOPKEY Activity Hub — independent rewrite

This tree is a fresh implementation, intentionally not importing legacy runtime, UI, scripts or state.

## Dev
- npm install
- npm run dev
- npm test
- npm run build

## Implemented foundation
- Domain model and role-policy boundary
- Responsive Hub shell for seven modules
- Event service and Firebase RTDB repository with tenant-bound paths
- Phase 7 isolated staging Firebase Security Rules and Emulator authorization matrix
- Phase 8 fail-closed staging event-persistence configuration gate
- Phase 9 badminton tournament engine and responsive event workspace; Chrome DevTools MCP desktop/mobile gate PASS
- Phase 10 volleyball and football round-robin, scoring, scheduling, standings and responsive event workspaces; CI, regression and Chrome DevTools MCP PASS
- Phase 11 running, shuttle, cooking and handmade lifecycle workspaces with result entry, weighted judging, standings and CSV export; CI, regression and Chrome DevTools MCP full UI gates PASS on PR #199

## Roadmap
1. Core activity/event CRUD + authenticated Firebase adapter, emulator-first — foundation implemented; staging activation remains environment-gated
2. Badminton complete event, scoring, scheduling, standings and report — domain lifecycle engine and responsive event workspace implemented; browser QA PASS
3. Volleyball / football match and score domains — Phase 10 implementation and CI/regression/Chrome DevTools MCP verification PASS
4. Running / shuttle / cooking / handmade evaluation flows — Phase 11 implementation and CI/regression/Chrome DevTools MCP verification PASS
5. Report template registry, explicit role/scope matrix, report export integration, browser QA and release pipeline — Phase 12 in progress

Production Firebase roots, credentials, rules deployment and production data writes remain out of scope. Event persistence is disabled unless the dedicated staging environment, isolated root and matching staging project pin are explicitly configured.
