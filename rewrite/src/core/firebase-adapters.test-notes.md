# Firebase adapter verification matrix

Use an isolated Firebase Emulator project and synthetic records. Adapters require explicit path mapping; they do not guess or write legacy roots.

- Anonymous read/write denied unless an explicitly documented public read projection is configured.
- User A cannot read/write User B scope.
- Admin with exact scope can CRUD.
- Umpire can score assigned scope, cannot change settings/event metadata.
- Viewer can read; every write is denied.
- Revoked/disabled user denied after token refresh.
- Missing/invalid custom role denied by client and rules.
- Concurrent score updates use transactions/version checks before production enablement.
- Confirm legacy IDs and relationships through a read-only fixture export.

No rules deployment is part of this change.