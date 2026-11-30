# Trusted Activity Hub Functions

Deploy these functions only to a dedicated Activity Hub staging Firebase project.
They write only under `activity_hub_staging/<scope>`; they do not touch legacy
TOPKEY/Vlog roots or production data.

## Tenant membership

`setTenantMember({ scope, uid, role, active })` requires Firebase Authentication,
App Check, a tenant-scoped admin custom claim, and a matching active admin
membership record. It prevents self-change and removal of the final active
tenant admin, and emits an audit record.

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
2. Deploy the isolated rules in `../security-tests/database.rules.json` only
   after staging backup and review.
3. Enable Firebase App Check for the web app and callable Functions.
4. Install dependencies here with `npm install --no-audit --no-fund`.
5. Run `npm test`.
6. Deploy from this directory with the Firebase CLI to the staging project
   after setting the project explicitly.

Do not deploy these functions to the production TOPKEY/Vlog Firebase project.
