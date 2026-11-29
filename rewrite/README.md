# TOPKEY Activity Hub — independent rewrite

This tree is a fresh implementation, intentionally not importing legacy runtime, UI, scripts or state.

## Dev
- npm install
- npm run dev
- npm test
- npm run build

## Implemented foundation
- Domain model, role-policy boundary and injected repository contract
- Responsive Hub shell for seven modules
- Event service and Firebase RTDB repository with tenant-bound paths
- Phase 7 isolated staging Firebase Security Rules and Emulator authorization matrix
- Phase 8 fail-closed staging event-persistence configuration gate
- Phase 9 badminton tournament engine and responsive event workspace; CI, regression and Chrome DevTools MCP desktop/mobile PASS
- Phase 10 volleyball and football round-robin, scoring, scheduling, standings and responsive event workspaces; CI, regression and Chrome DevTools MCP PASS
- Phase 11 running, shuttle, cooking and handmade lifecycle workspaces with result entry, weighted judging, standings and CSV export; CI, regression and Chrome DevTools MCP desktop/mobile PASS

## Roadmap
1. Core activity/event CRUD + authenticated Firebase adapter, emulator-first — implemented; staging activation remains environment-gated
2. Badminton complete event, scoring, scheduling, standings and report — implemented and browser verified
3. Volleyball / football match and score domains — implemented and browser verified
4. Running / shuttle / cooking / handmade evaluation flows — implemented and browser verified in Phase 11
5. Report templates, complete access matrix, feature parity audit and release pipeline — Phase 12

Production Firebase roots, credentials, rules deployment and production data writes remain out of scope. Event persistence is disabled unless the dedicated staging environment, isolated root and matching staging project pin are explicitly configured.
