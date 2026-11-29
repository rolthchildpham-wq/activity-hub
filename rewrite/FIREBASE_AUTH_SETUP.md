# Firebase Authentication setup — Phase 4

This phase adds an optional Firebase Authentication session adapter. The UI remains in safe demo mode when Firebase configuration is absent.

## Configure a development build

1. Copy `.env.example` to `.env.local` inside `rewrite/`.
2. Fill the Firebase Web App values for a dedicated development/staging Firebase project.
3. Enable the Email/Password provider in Firebase Authentication.
4. Start with `npm run dev`.

The Vite `VITE_*` values are public browser configuration, not secrets. Never put service-account credentials, Admin SDK keys, database admin tokens or private keys in these variables.

## Custom claims

The adapter accepts only the roles `admin`, `umpire`, and `viewer` from the verified Firebase ID token custom claims. Optional `scopes` must be an array of strings; values are trimmed and empty scopes discarded. Unknown roles are rejected.

Assign and revoke custom claims only from a trusted server/Admin SDK process. Never allow a browser client to grant itself a role or scope.

## Security boundary

- Firebase Authentication establishes identity; it does not authorize Realtime Database access by itself.
- Realtime Database Security Rules must independently enforce role and scope for every read/write.
- No production database root, rules deployment, migration or data write is configured by this phase.
- Event workspace data remains in memory. Successful sign-in must not be interpreted as persistence being enabled.
- Test with an isolated Firebase project/emulator before connecting any production data.

## Session lifecycle

The adapter restores the Firebase session through `onAuthStateChanged`, validates the ID token claims, ignores stale asynchronous token results after a later auth-state change, and exposes `dispose()` for listener cleanup.

## Realtime Database adapter configuration (Phase 5)

The event repository factory is opt-in. Set `VITE_ACTIVITY_EVENTS_ROOT` to an explicitly approved staging root and pass a single-segment tenant scope to `createFirebaseEventRepository(scope)`. If Firebase configuration, the database URL, or the root is absent, the factory returns `null` and persistence remains disabled.

The service layer authorizes reads and writes against the tenant scope, not the event ID. The repository is constructed for exactly one scope and rejects attempts to switch scope or pass slash-bearing scope/event IDs. Do not set this root to any legacy production root until backup, inventory, emulator verification, rules review and rollback gates have been completed.
