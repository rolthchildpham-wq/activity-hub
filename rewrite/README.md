# TOPKEY Activity Hub — independent rewrite

This tree is a fresh implementation, intentionally not importing legacy runtime, UI, scripts or state.

## Dev
- npm install
- npm run dev
- npm test
- npm run build

## Initial slices
- Domain model and role-policy boundary
- Badminton schedule protection algorithm and tests
- Responsive Hub shell for seven modules
- Explicit repository persistence boundary (no live Firebase writes)

## Roadmap
1. Core activity/event CRUD + authenticated Firebase adapter, emulator-first
2. Badminton complete event, scoring, scheduling, standings and report
3. Volleyball / football match and score domains
4. Running / shuttle / cooking / handmade evaluation flows
5. Report templates, access matrix, browser QA and release pipeline

No production deployment or database writes are enabled in this scaffold.