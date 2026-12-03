# Activity Hub staging Security Rules

This directory is an isolated Firebase Realtime Database ruleset for the new
Activity Hub workspace. It is deliberately separate from all legacy TOPKEY
Firebase configuration and production roots.

## Path contract

- `activity_hub_staging/<tenant-scope>/members/<firebase-uid>`
- `activity_hub_staging/<tenant-scope>/events/<event-id>`

Membership records are provisioned only by a trusted server/Admin SDK process.
Clients cannot read or write membership records. A member must have
`active: true` and one of the five supported application roles:
`admin`, `organizer`, `umpire`, `team_manager`, or `viewer`.

All active roles can read the current event records inside their own tenant
scope (see the security limitation below). Active admins can create, update,
and delete event records. Active organizers can create and edit event metadata,
but RTDB Rules require the existing `competitionOps` subtree to remain
unchanged; all competition operations must go through trusted callable
functions. Umpire, team-manager and viewer direct writes are denied. Client
policy is not an authorization boundary.

Event writes validate the path ID, non-empty title, supported module, ISO date
shape and supported status. Unauthenticated, inactive, unknown-role and
cross-scope users are denied. The rules do not authorize access to any legacy
root.

## Run locally

From this directory:

```sh
npm install --no-audit --no-fund
npm run test:emulator
```

The emulator uses project ID `demo-activity-hub-security` and binds only to
127.0.0.1:9000. Tests seed membership fixtures with rules disabled, then run
positive and negative authorization assertions against the actual Realtime
Database emulator.

## Production safety

Do not copy this file over `topkey/firebase.database.rules.json` and do not
deploy it to any existing Firebase project. Production rule migration remains
blocked pending backup, client/root inventory, compatibility review, staged
emulator validation and an approved rollback plan.


## Known security limitation — event read isolation

The current event collection read rule grants all five active roles access to
the full event object. That object still contains registration contact details,
member names, the public registration token, competition fixtures, audit
entries and the financial ledger. This is broader than the intended
role-specific data visibility. A follow-up data-model migration must separate
public event metadata from private registration PII, registration secrets,
finance and audit data, then add role-scoped read paths/callables before this
can be considered a complete privacy boundary. Do not treat the present
collection read rule as production-ready for sensitive personal or financial
data.
