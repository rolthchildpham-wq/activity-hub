# Trusted tenant membership function

Deploy this function only to a dedicated Activity Hub staging Firebase project.
It writes only to `activity_hub_staging/<scope>/members` and the corresponding
staging audit path. It does not touch legacy TOPKEY/Vlog roots.

## Callable contract

`setTenantMember({ scope, uid, role, active })` requires Firebase Authentication,
App Check, an admin custom claim scoped to the tenant, and a matching active
admin membership record in the Realtime Database. The target UID cannot equal
the caller UID. Roles are restricted to admin, organizer, umpire,
team_manager and viewer. A transaction prevents removal/demotion of the final
active tenant admin. Every committed change emits an audit record.

The function intentionally does not mint global custom claims for the target:
a user may belong to multiple tenants with different roles. The RTDB membership
record is the tenant-scoped authorization source used by the staging rules.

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

Do not deploy this function to the production TOPKEY/Vlog Firebase project.
