# Workspace persistence mode

The workspace has two explicit operating modes.

## Demo mode

Demo mode is the default whenever Firebase Web configuration, a Realtime Database URL, or `VITE_ACTIVITY_EVENTS_ROOT` is missing. Events remain in memory and disappear when the page session ends. The UI labels this mode and does not silently write to a database.

## Firebase RTDB mode

Persistence is enabled only when all of the following are true:

- Firebase Web App configuration is present in `.env.local`.
- `VITE_FIREBASE_DATABASE_URL` points to the intended staging Firebase project.
- `VITE_ACTIVITY_EVENTS_ROOT` is explicitly set to an approved staging root.
- A Firebase user has a verified ID token with at least one single-segment scope claim.
- The user selects a scope if more than one is granted.

The repository path shape is:

```text
<VITE_ACTIVITY_EVENTS_ROOT>/<tenant-scope>/events/<event-id>
```

The repository is constructed for one tenant scope. It rejects scope changes, slash-bearing tenant scopes, slash-bearing event IDs and path traversal. Snapshot data is validated before it enters the application; malformed records and key/ID mismatches are ignored.

## Event-management permissions

- **Admin:** read and manage events in an authorized scope.
- **Umpire:** read events; event metadata CRUD is denied. Scoring permissions are handled by the scoring services, not this workspace event form.
- **Viewer:** read events only.

The UI hides event CRUD controls for non-admin roles in Firebase mode. The EventService enforces the same policy independently of the UI.

## Security and production boundary

Client-side role checks are not a substitute for Firebase Realtime Database Security Rules. Rules must validate authenticated identity, role and tenant scope for every read/write. Never expose service-account credentials in Vite variables. Do not configure a legacy production root here.

Before any production activation, complete a backup, inventory all clients and existing data paths, test positive and negative rules in the Firebase Emulator, review migration/rollback and verify the final mapping with a read-only fixture export.


## Phase 7 — isolated staging rules

An independent ruleset and Firebase Emulator authorization suite live in
`security-tests/`. Its path contract is
`activity_hub_staging/<tenant-scope>/events/<event-id>`, with trusted,
server-provisioned membership records. Admin can manage event metadata;
umpire and viewer can read only; inactive and cross-tenant users are denied.
The staging suite is intentionally not wired to a production Firebase project
and must never replace the legacy TOPKEY rules file.
