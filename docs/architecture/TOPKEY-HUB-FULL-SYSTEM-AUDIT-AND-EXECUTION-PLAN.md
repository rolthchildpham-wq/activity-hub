# TOPKEY Activity Hub — Full-System Audit and Execution Plan

**Audit baseline:** PR #331, commit `aa9fe2d67bb1d41bb97a371fb77cee003c900a32`  
**Status:** Draft / audit in progress. No merge, production deploy, Firebase Rules change, schema migration, or production account mutation is authorized by this document.

## Executive finding

The current PR is a central-permission foundation, not a completed Hub rebuild. Its 32/32 policy/runtime unit tests pass, but that is not system acceptance. The official Chrome DevTools MCP run failed after the Firebase Preview navigation because the MCP DOM evaluation timed out. The earlier “7/7” result only proves that the unauthenticated login shell and form handlers rendered; it does not prove a successful sign-in or any authenticated feature workflow.

The audit found four cross-cutting blockers:

1. Detailed `accessPolicy` decisions are evaluated in client code but are absent from Realtime Database and Storage Rules.
2. Several active VNext and System Admin write paths still bypass the detailed action matrix.
3. The shared sport account-creation helper can create a secondary Firebase app with the production config during a local emulator test; it does not connect that secondary app to the Auth Emulator.
4. The repository release manifests still advertise H123 / cache tag `u122h123-20261111`, despite December 2026 code changes. The PR's preview therefore reports an old release as healthy, and existing browser/CDN caches may continue using the old bundle URL.

## 1. Repository inventory

| Area | Inventory |
|---|---:|
| Canonical sport keys | 7: badminton, football, volleyball, running, handmade, shuttle, cooking |
| Shared VNext source modules | 61 JavaScript files |
| Legacy badminton source modules | 115 JavaScript files |
| Badminton feature registry | 60 entries |
| Existing TOPKEY test files | 105 |
| CSS files under `topkey/` | 151 |
| Hub stylesheet links in `topkey/index.html` | 17 |
| VNext stylesheet links in `topkey/sports/vnext/index.html` | 31 |
| Firebase RTDB `.write` rule expressions | 284 across all configured roots |

The root `AGENTS.md` calls the browser matrix “all six sports” and combines “shuttle/badminton” in its prose, while the canonical platform/config and application routing define seven separate sport keys. All new acceptance tests must explicitly cover all seven keys. VLog remains a separate app and is not one of the seven sports.

## 2. Evidence from the current PR

### CI and browser

- Current commit has 14 workflow runs: 13 success, 1 failure.
- The package audit reports 32 passing policy/runtime tests and 0 failures.
- Official Chrome DevTools MCP built and completed its handshake.
- EdgeOne browser evidence reports the login form visible, fields ready, login handler bound, and boot promise resolved for each sport. It did not submit credentials, establish an authenticated session, enter the dashboard, or exercise sport functions.
- All seven EdgeOne sport routes generated a browser console error from `POST /api/topkey-translate` returning HTTP 401.
- Firebase Hosting Preview served `i18n/H115_TRANSLATIONS.json` successfully after the Hosting ignore correction, but `favicon.ico` and `POST /api/topkey-translate` returned 404.
- The Firebase Preview browser test navigated to football, then the MCP `evaluate_script` call timed out. No DOM result or post-navigation screenshot was captured for that route. This is a failed browser gate, not a pass.
- The EdgeOne screenshot shows only the unauthenticated login card, not an authenticated workspace. The console also reports 66 unlabeled controls/fields in the inspected page context.

### Release and cache consistency

The checked-in files still report:

- `topkey/release.json`: H123, generated 2026-11-11, cache tag `u122h123-20261111`.
- `topkey/sports/vnext/build.json`: H123 / same cache tag.
- `topkey/sports/badminton/build.json`: H123 / same cache tag.

The Firebase Preview release probe reports H123 and `status: OK` because its release files agree with each other. That status does not mean the December changes are represented in the release manifest. The H97 bundle is loaded through a cache-tagged URL; the release/cache tag must be advanced with the integrated code so clients cannot reuse an older bundle under the H123 URL.

The captured EdgeOne probes also show inconsistent release metadata between routes: the football probe reports H123 while the other six sport probes report H218. This must be reconciled against the actual deployed files and service-worker/cache behavior before claiming EdgeOne and Firebase are synchronized.

## 3. Authorization coverage audit

### Server-side gap

- `topkey/firebase.database.rules.json` contains 284 write expressions and does not reference `accessPolicy`.
- `topkey/firebase.storage.rules` does not reference `accessPolicy`.
- Current Rules continue to authorize legacy role/module/sport-scope conditions. The new client evaluator cannot prevent a direct SDK/REST write that the legacy Rules still permit.
- Do not claim detailed permissions are server-enforced until a separate Rules design, compatibility plan, Emulator matrix, rollback plan, and explicit product-owner approval are complete.

### Known client/runtime write paths requiring a unified action map

The following are confirmed audit targets, not a claim that every path is currently exploitable. Some have legacy ADMIN or module checks; the issue is that they do not consistently consult the new resource/action matrix.

| Source | Write path / feature | Required policy decision |
|---|---|---|
| `topkey/sports/vnext/src/app.js` | `applyStream`, `stopLive` | `live:edit` |
| `topkey/sports/vnext/src/upgrade11.js` | Legacy CSV/team import via `queueMulti` | `participants:create` or a dedicated import action |
| `topkey/sports/vnext/src/upgrade17.js` | Scheduler fallback save | `schedule:edit` |
| `topkey/sports/vnext/src/upgrade27.js` | Umpire assignment override; custom role create/save/apply/delete | `officials:edit`, `roles:create/edit/apply/delete` |
| `topkey/sports/vnext/src/upgrade122-hotfix65.js` | Final report snapshot writes | `reports:publish` |
| `topkey/sports/vnext/src/upgrade122-hotfix67.js` | BTC/user profile update | `accounts:edit` and/or `permissions:manageAccess` |
| `topkey/sports/vnext/src/upgrade122-hotfix80.js` | Prize structure and report snapshot writes | Dedicated `prizes:edit` or approved settings action |
| `topkey/sports/vnext/src/upgrade122-hotfix86.js` | Quick result editor | `results:edit` |
| `topkey/sports/vnext/src/upgrade122-hotfix88-officials.js` | Official event metadata writes | `results:score` / approved official-event action |
| `topkey/sports/vnext/src/upgrade122-hotfix88-judging.js` | Judging config, QR/token rotation, judge codes, vote clearing | Dedicated judging actions |
| `topkey/sports/vnext/src/upgrade9.js` | Registration seed and scheduler fallback paths | Registration/schedule actions |
| `topkey/system-admin.js` | Account create/edit, role CRUD/apply/delete, backup/restore, firewall, association and Hub appearance writes | Separate account, role, backup/restore, security and configuration actions |
| `topkey/topkey-shared-auth.js` | Secondary account creation | `accounts:create` plus emulator-safe secondary-app setup |

Intentional public flows must remain separately classified and protected by their existing server-side constraints: public registration, public spectator/viewer, and public judging submission. Internal audit/health telemetry must also be classified separately rather than treated as ordinary business edits.

### Emulator safety

`topkey/system-admin.js` has an explicit demo-project check and connects secondary apps through the emulator helper in test mode. The shared VNext `T.Auth.createUser` path in `topkey/topkey-shared-auth.js` still initializes its secondary app with `T.FIREBASE_CONFIG` and does not call `__TOPKEY_CONNECT_TEST_EMULATORS_FOR_APP`. The platform's local `effectiveConfig` is not written back to `T.FIREBASE_CONFIG`. A local account-creation test through the sport workspace could therefore call production Auth while writing the profile to the emulator database. This path must fail closed or use the demo config and connect the secondary app before any test is run.

The test-admin setup script is emulator-only and has not provisioned a production user. Keep it that way. Do not create `bacph.eng@gmail.com` in production for test purposes.

## 4. Sport feature acceptance matrix

The shared VNext engine is not proof that all sport-specific functions work. The integrated acceptance suite must seed isolated fixtures in Firebase Emulator and exercise the real UI through the official Chrome DevTools MCP.

| Sport | Mode / distinct behavior to verify |
|---|---|
| Badminton | All active entries in the 60-item feature registry; tournament lifecycle; roster/team management; schedule; three match-format profiles and court-change rules; referee scoring; winner highlighting and standings; reports/export |
| Football | Team roster; match scheduling; score/status; referee event log (cards, substitutions, periods, stoppage); live stream; standings and final report |
| Volleyball | Roster and CSV recovery; registration audit/approval; set scoring; timeout/substitution/sanction limits; schedule; standings and export |
| Running | Individual/relay participants; heats/qualifying/final; time-based result capture and ranking; schedule; report/export |
| Handmade | Judging rubric and weighted criteria; QR/public judge entry; judge-code mode; duplicate-vote protection; result ranking and report |
| Shuttle | Singles/doubles categories; set scoring and match rules; schedule; winner and standings; report/export |
| Cooking | Judging rubric and weighted criteria; QR/public judge entry; judge-code mode; duplicate-vote protection; result ranking and report |

Shared journeys to test in every sport: open from the real Hub ticket; authenticated login; role/sport-scope resolution; overview; participants; check-in/registration; schedule create/edit/delete; venue; result/score; live/official workflows where supported; finance; announcements; settings; backup/export; audit; logout and session restore.

## 5. Role and viewport matrix

Use the following matrix in Emulator; do not use production data for destructive tests:

- Roles: ADMIN, BTC scoped to one sport, UMPIRE/official, VIEWER, and a custom role with explicit allow and deny grants.
- Scope cases: same sport, different sport, all-sports grant, unlisted sport, inactive/locked account, mismatched UID, and explicit deny overriding allow.
- Viewports: 320, 390, 768, 1024, and 1440 pixels.
- Routes: Hub, each of seven sport entry routes, authenticated workspace, public viewer/spectator, public registration, and public judging where applicable.
- States: loading, empty, error, permission denied, success, offline/reconnect, expired Hub ticket, and logout/session restoration.

A full test run should cover at least 7 sports × 5 roles × 5 viewport widths for read/route and access-state assertions, then targeted write journeys for each sport/resource/action. Use bounded parallelism for independent read-only cases; do not run concurrent writers against the same Firebase fixture.

## 6. Required execution sequence

1. **Freeze:** keep PR #331 Draft; no merge or production deploy.
2. **Research/spec:** complete the write-path map, feature parity map, release/cache map, Firebase Rules compatibility analysis, and UI/CSS cascade inventory.
3. **Red tests:** add failing regression tests for secondary-app emulator safety, every uncovered write path, release-manifest/cache-tag consistency, translation fallback behavior, and the full browser login/workspace journeys.
4. **Implement coherently:** wire every relevant business mutation to a resource/action decision; preserve public flows and audit telemetry as explicit exceptions; fail closed for test Auth; regenerate the bundle from its source and bump all release/build/cache tags together.
5. **Parallel audit:** unit/integration, Firebase Emulator rules, auth/session invariants, security, CSS cascade, accessibility, performance, and feature parity.
6. **Official browser gate:** build the pinned Chrome DevTools MCP, use an Emulator-backed admin test account, submit real credentials, verify the authenticated Hub and every sport workspace, click all affected controls, and capture screenshots plus console/network evidence at desktop/tablet/mobile sizes. A login form rendering is not a login pass.
7. **Independent review:** review the integrated diff for missed writes, direct Firebase calls, schema drift, CSS leakage, unsafe test paths, and regressions.
8. **Release:** verify the exact Firebase Hosting preview commit and version. Only after user review and all gates pass may production deployment be proposed.

## 7. Protected invariants and approvals

Preserve Firebase project/root paths, existing schema versions, authentication/session lifecycle, Hub ticket/entry guards, role definitions, tournament IDs, and all existing business records. Do not migrate data or alter production RTDB/Storage Rules, custom claims, or security enforcement without a separate impact analysis, compatibility strategy, Emulator evidence, rollback plan, and explicit product-owner approval.

## 8. Completion criteria

The Hub rebuild is complete only when all seven sport workspaces and their distinct features pass the integrated acceptance matrix; every business write is accounted for; client and server authorization behavior is documented and tested; release metadata and cache tags are consistent; responsive/accessibility/performance checks pass; official MCP screenshots, console and network evidence exist; independent review is complete; and the user has reviewed the preview. A green unit-test count or successful static build alone is not completion.
