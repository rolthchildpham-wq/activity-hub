# TOPKEY central permission policy — Firebase Rules gap

**Status:** documented blocker; no production Rules or data were changed.

**Evidence checked:** repository branch `agents/topkey-hub-rebuild-central-permissions-20261214`, Firebase Realtime Database Rules at `topkey/firebase.database.rules.json`, Storage rules at `topkey/firebase.storage.rules`, and the central policy evaluator/editor.

## Current state

The shared VNext client now evaluates detailed grants by environment, sport, resource, action, and allow/deny effect. The served H97 bundle and late-loaded mutation extensions call the central client guard for the audited operations.

That does **not** make the policy a server-side security boundary yet.

The current Realtime Database Rules have seven sport roots and retain legacy authorization based on role, `sportAccess`, and `permissions/modules`. The rules do not reference the new `accessPolicy` field. The current number of scoped `.write` expressions under each root is:

| Sport root | Scoped write rules |
|---|---:|
| Badminton | 53 |
| Football | 36 |
| Volleyball | 36 |
| Running | 36 |
| Handmade | 39 |
| Shuttle | 36 |
| Cooking | 39 |

The roots are not globally writable; individual child paths have their own legacy conditions. However, those conditions do not distinguish every action represented by the new matrix. For example, a legacy module-level team edit grant is not equivalent to separate create/edit/delete/export decisions; schedule edits and score updates are also distinct in the client policy but are not consistently separated in the current Rules.

The profile location used by the sport roots is the shared `topkey_badminton_vnext_2026/users/{uid}` profile. The Storage Rules currently focus on authenticated UID ownership and file constraints for receipt uploads; they do not evaluate the new finance action grants.

## Consequence

- The central matrix controls the audited UI/runtime paths.
- A user who can issue direct Realtime Database requests may still be authorized by the legacy module/role conditions even when the detailed client policy would deny that action.
- The 30 passing policy/runtime tests validate client-side decisions and wiring. They do not prove direct Firebase writes are denied.
- Do not describe the detailed policy as fully secure or server-enforced until the Rules work below is completed.

## Proposed server-side migration — approval required

1. **Keep the current schema and legacy fields intact.** Do not move sport roots, user profiles, tournament IDs, or business records.
2. **Define a Rules-readable decision map.** Keep the human-editable `accessPolicy.grants` list, and, only after approval, add a normalized map keyed by sport/resource/action with explicit allow/deny decisions. The map must preserve deny-overrides-allow and default-deny semantics when a profile has an explicit policy.
3. **Retain a compatibility fallback.** Profiles without an explicit detailed policy continue to use the current legacy role/module rules during staged rollout. Explicitly configured profiles must not silently fall back for an unlisted action.
4. **Classify writes by resource and action.** Test create/update/delete on participants; schedule create/edit/delete separately from result scoring; venue edits separately from live stream changes and official assignment; finance create/approve/pay; announcement changes; restore; and registration approval. Multi-location writes must require every relevant action.
5. **Review Storage separately.** Decide whether receipt upload requires `finance:create` or `finance:edit`, and preserve UID ownership, size, and content-type constraints.
6. **Run an Emulator authorization matrix before any production Rules release.** Cover all seven sport roots, ADMIN/BTC/UMPIRE/VIEWER/custom roles, explicit allow, explicit deny, unlisted action, wrong sport, wrong UID, assigned umpire score flow, public registration, and direct REST/SDK writes that bypass the UI.
7. **Stage and observe.** Deploy additive Rules to a test project first; compare legacy and detailed decisions; do not remove compatibility paths until evidence shows existing accounts retain their intended access.

## Rollback

- Preserve the current Rules file and its commit SHA before a Rules release.
- Roll back by restoring the previous Rules file and redeploying only Realtime Database/Storage Rules.
- No business-data migration is required for the proposed first stage; any profile decision-map field is additive and must be ignored by legacy clients.
- Keep the client policy editor warning visible until the server-side Rules release and Emulator matrix have passed.

## Approval gate

No production Realtime Database Rules, Storage Rules, profile-schema migration, or custom-claims change is included in this PR. A separate explicit approval is required after the proposed matrix, compatibility behavior, and rollback are reviewed.
