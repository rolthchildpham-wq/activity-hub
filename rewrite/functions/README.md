# Trusted Activity Hub Functions

Deploy these functions only to a dedicated Activity Hub staging Firebase project.
They write only under `activity_hub_staging/<scope>`; they do not touch legacy
TOPKEY/Vlog roots or production data.

## Tenant membership

`setTenantMember({ scope, uid, role, active })` requires Firebase Authentication,
App Check, and a matching active admin membership record in the requested tenant.
The tenant membership record is authoritative; global Firebase custom claims are
not used for authorization. A protected per-user tenant index under
`activity_hub_staging/userTenants/<uid>` lets the client discover assigned scopes;
RTDB rules allow a user to read only their own index and membership records.
The client then loads each live membership to resolve that tenant's role. This
supports users with different roles across tenants and immediate access revocation.
The callable prevents self-change and removal of the final active tenant admin,
and emits an audit record.

For an existing staging database, backfill the discovery index before switching
the client over: set `FIREBASE_DATABASE_URL` to the dedicated staging database
and `ACTIVITY_HUB_TENANT_SCOPES` to the complete comma-separated tenant list.
Run `node backfill-tenant-index.cjs` first (dry-run), review the reported
membership count, then rerun with `--apply`. The script reads only the listed
`members` nodes under `activity_hub_staging`; it never scans event data or
writes to production roots.

The first active admin for a tenant must be provisioned through a trusted,
out-of-band Firebase Admin SDK process after verifying the tenant owner. Never
bootstrap the first admin from a public client or an unauthenticated callable.

## Public registration

`submitPublicRegistration({ scope, eventId, token, kind, name, contact, members })`
is callable without a Firebase user session but requires Firebase App Check.
The event must be active, have matching `competitionOps` version/sport data,
and explicitly enable public registration. The per-event registration token
must match. Inputs are normalized and bounded, duplicate name/contact entries
are rejected, and the registration is appended transactionally with status
`pending` and an audit record. Review/approval remains an authenticated
organizer/admin operation; this endpoint cannot approve registrations.

App Check is an abuse-reduction control, not a substitute for operational
monitoring or additional rate limiting at a public edge/API gateway.

## Setup and deployment

1. Create a dedicated staging Firebase project and configure the Realtime
   Database URL for the Admin SDK runtime.
2. Deploy the canonical rules from `../database.rules.json` only after staging
   backup and review.
3. Enable Firebase App Check for the web app and callable Functions.
4. Install dependencies here with `npm install --no-audit --no-fund`.
5. Run `npm test` and the security Emulator suite.
6. Deploy from this directory with the Firebase CLI to the staging project
   after setting the project explicitly.

Do not deploy these functions to the production TOPKEY/Vlog Firebase project.

## Trusted competition operations

Authenticated clients call `manageCompetitionOperations({scope,eventId,action,payload})`
with App Check. The server checks active tenant membership and action-specific
roles: admins manage finance and all operations, organizers manage schedules,
rules and referees, and umpires update/close live fixtures. Each operation is
a Realtime Database transaction on the event record under
`activity_hub_staging`, with a bounded audit entry committed atomically.

Supported actions: `schedule` (approved entrants, court/time uniqueness,
team rest windows and daily caps), `score`, `close_fixture`,
`add_referee`, `assign_referees` (sport eligibility and double-booking),
`ledger_entry` (positive integer amounts), `update_rules`, and `check_in` (approved registrations only; admin/organizer; App Check and audit).
These callable functions are staging-only; production TOPKEY/Vlog roots are
not read or written.
