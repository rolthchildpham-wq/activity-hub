# Activity Hub staging Security Rules

This directory is an isolated Firebase Realtime Database ruleset for the new
Activity Hub workspace. It is deliberately separate from all legacy TOPKEY
Firebase configuration and production roots.

## Path contract

`activity_hub_staging/<tenant-scope>/members/<firebase-uid>`
`activity_hub_staging/<tenant-scope>/events/<event-id>`

Membership records are provisioned only by a trusted server/Admin SDK process.
Clients cannot read or write membership records. A member must have
`active: true` and one of `admin`, `umpire`, or `viewer` roles.

- Admin: read and create/update/delete event metadata within the member scope.
- Umpire: read event metadata; writes are denied.
- Viewer: read event metadata; writes are denied.
- Unauthenticated, inactive, unknown and cross-scope users: denied.

Event writes validate the path ID, non-empty title, supported module, ISO date
shape and supported status. The rules do not authorize access to any legacy
root. No production root, credentials, migration or deployment target is
configured here.

## Run locally

From this directory:

```sh
npm install --no-audit --no-fund
npm run test:emulator
```

The emulator uses project ID `demo-activity-hub-security` and binds only to
127.0.0.1:9000. The test suite seeds membership fixtures with rules disabled,
then runs positive and negative authorization assertions against the actual
Realtime Database emulator.

## Production safety

Do not copy this file over `topkey/firebase.database.rules.json` and do not
deploy it to any existing Firebase project. Production rule migration remains
blocked pending backup, client/root inventory, compatibility review, staged
emulator validation and an approved rollback plan.
