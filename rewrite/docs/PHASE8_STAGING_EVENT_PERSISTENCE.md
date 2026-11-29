# Phase 8 — fail-closed staging event persistence

## Goal
Connect the existing event repository to the Phase 7 isolated RTDB namespace without allowing a generic or production Firebase configuration to enable client-side event writes.

## Scope
- Require an explicit `VITE_ACTIVITY_HUB_ENV=staging` declaration.
- Require `VITE_ACTIVITY_EVENTS_ROOT=activity_hub_staging`; production roots and arbitrary roots are rejected.
- Require `VITE_ACTIVITY_HUB_STAGING_PROJECT_ID` to be separately declared and exactly match `VITE_FIREBASE_PROJECT_ID`.
- Require an HTTPS Realtime Database URL without embedded credentials.
- Keep tenant scope binding and event path validation in `FirebaseEventRepository`.
- Preserve server-side Firebase Security Rules as the authoritative authorization layer.
- Add focused tests for every positive and negative configuration case.

## Required environment
```sh
VITE_ACTIVITY_HUB_ENV=staging
VITE_ACTIVITY_EVENTS_ROOT=activity_hub_staging
VITE_FIREBASE_PROJECT_ID=<dedicated-staging-project-id>
VITE_ACTIVITY_HUB_STAGING_PROJECT_ID=<same-dedicated-staging-project-id>
VITE_FIREBASE_DATABASE_URL=https://<dedicated-staging-database>.firebasedatabase.app
```

Firebase Auth configuration remains separately required for sign-in. Never set the staging project pin to a production project. Do not deploy rules or write production data as part of this phase.

## Acceptance
- Missing staging declaration: persistence unavailable.
- Production environment: persistence unavailable.
- Any root other than `activity_hub_staging`: persistence unavailable.
- Missing or mismatched staging project pin: persistence unavailable.
- Non-HTTPS or malformed database URL: persistence unavailable.
- Valid dedicated staging configuration: repository can be constructed for the explicitly selected tenant scope.
- Unit tests, typecheck, production build, Firebase Emulator authorization matrix and full regression all pass.
