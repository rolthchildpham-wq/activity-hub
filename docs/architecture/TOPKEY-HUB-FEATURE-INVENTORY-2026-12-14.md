# TOPKEY Hub and Sport Feature Inventory — 2026-12-14

Baseline: main at eb24e1d13bb1c23fefc0c3ff38efbdf466651505. Source inspection only; this is not a claim that all workflows have passed browser QA.

## 1. Confirmed topology

| Area | Current entry | Implementation / notes |
|---|---|---|
| Sports Hub | topkey/index.html | Static Hub shell, styles, dashboard and navigation scripts. Eight tiles: seven sport workspaces plus VLog 2026. |
| Shared sport runtime | topkey/sports/vnext/index.html?sport=<key> | One HTML shell and shared VNext runtime for seven sport keys. |
| VLog | topkey/sports/diy-vlog/index.html | Separate application; keep its working auth integration independent. |
| Central administration | topkey/system-admin.html + system-admin.js | Existing account, roles, detailed permissions, backup/restore, firewall, Hub appearance and club config. Extend this; do not build a competing admin page. |
| Password self-service | topkey/change-password.html | Existing shared account flow. |

Evidence includes topkey/index.html, topkey/sports/vnext/index.html, topkey/sports/badminton/index.html, topkey/system-admin.html, system-admin.js and shared-sport-login-entry.test.cjs.

## 2. Hub inventory

| Feature | Current evidence | Required preservation / QA |
|---|---|---|
| Brand / hero / overview | Hub header, logo, title, intro, CTA | Responsive header and hero; keyboard/focus checks. |
| Sport catalogue | Seven links to shared VNext; separate VLog tile | Click all seven sport routes and VLog; verify return-to-Hub and deep links. |
| Executive dashboard | executive-dashboard.js, executive-sport-insights.js, sport-dashboard-h201.js | Verify every KPI's data source, empty/error states and cross-sport aggregation. |
| Production Fixture Test Lab | Hub testlab panel and VNext testlab modules | Must remain sandbox-only; prove no writes to main_2026; cleanup test data. |
| Password self-service | change-password.html | Verify authenticated password change and reset flows. |
| System settings | system-admin.html | One authoritative admin entry; no duplicate per-sport account management. |
| Hub appearance | system-admin.js | Preview, save, reset and image size/type validation. |
| Organization / club config | system-admin.js, club-planning.js | Inventory persisted fields and organization scope. |
| Theme / navigation / i18n | Multiple Hub CSS layers, navigation-h146.js, topkey-dynamic-i18n.js | Establish style ownership and visual baseline before replacing overrides. |

## 3. Shared VNext feature inventory

The current VNext navigation exposes these workspaces:
- Overview: KPIs, latest announcements and quick standings.
- Control: operations, venues/courts and assignments.
- Teams: participants, QR registration, pending approvals, check-in, CSV import/export.
- Schedule: event/match schedule, smart scheduling, results and standings.
- Umpire: referee/judge workspace and scoring.
- Live: live sessions, commentary, public routes and streaming integrations.
- Finance.
- Announcements.
- Audit.
- Health.
- Settings.

The VNext source tree currently contains 61 JavaScript files. It includes config, Firebase, auth, app, IndexedDB, utilities, performance runtime, schedule helpers, roster recovery, dashboard truth, live state/publisher/studio, commentary/audio, WebRTC, YouTube/Twitch, referee fullscreen and public viewer modules. Source order and responsibilities must be mapped before consolidation.

| Domain | Core responsibilities | Required QA |
|---|---|---|
| Auth/session | Firebase Auth, shared login, profile load, sport scope, session expiry/logout | All seven routes; active/disabled/missing profile; expired session; retry; sign-out; public-viewer behavior. |
| Overview | KPIs, announcement preview, standings summary | Correct sport root; empty/slow/error states; no cross-sport leakage. |
| Operations | Venue/court/area management and assignments | Create/edit/delete under allowed roles; unauthorized writes denied. |
| Participants | Teams/athletes/entries, categories, QR, approvals, check-in, CSV | Sport-specific participant shapes, duplicates, invalid CSV, approve/reject and audit. |
| Schedule/results | Event generation, smart scheduler, dates, venues/lanes/kitchens, results, standings | Sport-specific format invariants, conflict checks, result persistence/read-back. |
| Officials | Referee/judge assignment, scoring/time/rubric input | Correct ownership and scope; direct URL access denied when unauthorized. |
| Live/public | Live session, commentary, spectator route, sharing, WebRTC/stream | Public no-login route, session gate, audio gesture, selected court/event, viewer isolation. |
| Finance | Fees, expenses, payments and reports | View/edit/export separated; unauthorized finance access denied. |
| Announcements | Create/publish/view | Role/sport scope checks and public visibility policy. |
| Audit/Health | Activity history and runtime health | Audit read policy; no secrets in diagnostics. |
| Settings | Tournament and sport business configuration | Sport-scoped config only; no global user/role admin inside a sport. |

## 4. Sport-specific configuration matrix

All seven sport keys use the shared VNext shell and separate configured data roots. These root names come from topkey/sports/vnext/src/config.js; do not rename or migrate them in this work.

| Sport | Existing data root | Mode / participant model | Invariants to preserve |
|---|---|---|---|
| Football | topkey_football_vnext_2026 | Score; team roster; men/women and 5/7/11-a-side | Round robin/group-knockout/knockout; win/draw/loss points; goal difference/head-to-head; rest-time and field-size rules. |
| Volleyball | topkey_volleyball_vnext_2026 | Sets; 6v6 team roster | Best-of-5; 25-point sets and 15-point deciding set; set/point tie-breaks; roster CSV recovery and registration audit. |
| Running | topkey_running_vnext_2026 | Time; individual or relay; 3K/5K/10K/4x400 | Mass start/time trial/heats-final; gun/chip timing; lane/area; time-based ranking. |
| DIY / Handmade | topkey_handmade_vnext_2026 | Judged; individual or team | Display/qualify/final; weighted creativity, craft, aesthetics and utility rubric. |
| Shuttlecock | topkey_shuttle_vnext_2026 | Sets; individual/pair/team | Singles/doubles/mixed/team; best-of-3 rally scoring; set/point tie-breaks. |
| Cooking | topkey_cooking_vnext_2026 | Judged; individual or team | Main/dessert/drink/team categories; heat/qualify/final; weighted hygiene/time, technique and taste rubric. |
| Badminton | topkey_badminton_vnext_2026 | Sets; individual/pair/team | Three approved formats: 21/21/21 switch at 10; 21/21/15 switch at 7; 15/15/15 switch at 7. Preserve referee console, set ledger, standings/withdrawal policy, Live and replay. |

Badminton is a VNext sport key, not a separate current production workspace. Its legacy route redirects to shared VNext. Its historical source tree has 115 JavaScript files and its FEATURE_REGISTRY.json has 60 entries. Those domain invariants must not be discarded because the entry point is shared.

## 5. Existing central administration capabilities

Observed sections in system-admin.html:
- Accounts: shared Firebase Auth account creation/listing, profile editing, active/disabled state, reset email, sport scope selection.
- Backup/Restore: shared administration root and per-sport/tournament export/restore.
- Database Firewall: sport and tournament selection, UI firewall/copy protection settings, Firebase Rules download.
- Custom roles: name/key/description/base role; load/save/apply/delete presets.
- Hub appearance: title/eyebrow/background settings.
- Organization and clubs: organization name and club records/config.
- Club planning admin: reserved/hidden planning workspace.
- Detailed permissions: module and detail dropdowns using none/view/edit.

Source facts from system-admin.js:
- Shared account profile root is topkey_badminton_vnext_2026/users/{uid}; role presets are under topkey_badminton_vnext_2026/rolePresets.
- Scope selector includes the seven sports and VLog.
- Current permission modules are a flat shared list: overview, control, teams, schedule, umpire, live, finance, announcements, audit, health, settings, publicLinks, executiveDashboard, systemAdmin and vlog.
- Most permissions use three levels: none/view/edit; changing a module cascades to its detail selectors.
- BTC accounts can have sportScopes and legacy fields sportScope, assignedSport and sportAccess.
- Custom role presets are global; applying a role can overwrite permissions for every account using that role.
- System-admin access is separately derived from ADMIN role or systemAdmin:access.

## 6. Current gaps

1. The editor does not model a complete sport × resource × action matrix. A global module/detail permission object is stored separately from sport scope.
2. none/view/edit is too coarse for create, edit, delete, approve, publish, score, export, manage access, backup, restore and security configuration.
3. Role templates and per-user overrides need explicit precedence and an effective-permission preview before save/apply.
4. Sport scope and module permission must be evaluated together at direct URL and database write boundaries; hiding a tab is not authorization.
5. Test Admin is not a current role or isolated environment fixture.
6. Backup/restore, firewall, accounts and role management are high-risk system actions and must be separated from ordinary sport settings.
7. VLog is a separate workspace and must retain its existing integration rather than being converted to a VNext sport.

## 7. Canonical permission contract to implement

Policy tuple:
principal UID + environment + organization scope + sport key + resource + action.

Suggested resources:
dashboard, participants, registration, checkin, venues, schedule, results, standings, officials, live, publicLinks, finance, announcements, reports, audit, health, sportSettings, accounts, roles, permissions, backup, restore, firewall, hubAppearance and organizationConfig.

Actions:
view, create, edit, delete, approve, publish, score, export, manageAccess, backup, restore and configureSecurity.

Rules:
- Deny by default.
- Resolve verified Firebase UID and active profile; email alone is not identity or authorization.
- Resolve environment before permission evaluation; test grants never match production.
- Require explicit sport scope for every sport-scoped action.
- System-level access is separate and explicit.
- No implicit escalation from view to edit, export to view, or one sport to another.
- Keep a compatibility reader for existing profile shape until migration is separately approved.

## 8. Admin Test Setup — bacph.eng@gmail.com

This is a test-only fixture target, not an instruction to create a production account.
1. Select a dedicated Firebase Emulator or approved non-production project and verify its environment identity.
2. Resolve the account's Firebase UID inside that test Auth environment; never infer UID from email.
3. Grant a Test Admin role to that UID only in the test environment.
4. Scope the fixture to all seven sport workspaces and only the central settings needed for tests; keep production access absent.
5. Test both allowed and denied operations across all sports and sensitive system actions.
6. Provide fixture reset and audit record. Never store credentials or tokens in Git or test artifacts.

No Firebase user, role record, permission record or production data was created or changed by this inventory.

## 9. Integrated QA matrix

| Test group | Coverage |
|---|---|
| Hub routes | Hub → each of seven sports → Hub; Hub → VLog; password change; system admin. |
| Auth/session | Signed-out, valid, disabled, expired, missing profile, profile retry and logout. |
| Sport isolation | Each sport reads/writes only its configured root; cross-sport direct URL attempts denied. |
| Feature parity | Every VNext tab/workflow; badminton feature-registry invariants; Volleyball regression tests. |
| Permissions | System Admin, Sport Admin, Organizer/BTC, Referee/Judge, Finance, Viewer, Live-only and Test Admin; positive and negative actions. |
| Test environment | Test grants work in test; same UID has no production grant; production guard fails closed. |
| Responsive/accessibility | 1440, 1024, 768 and 390 CSS px; no overflow/clipped controls; keyboard, labels and contrast. |
| Runtime/network | Official Chrome DevTools MCP; console, failed/pending requests, Firebase calls, DOM readiness and screenshots. |
| Data safety | Backup/restore dry run, no schema/root/ID changes, unauthorized writes denied, rollback evidence. |

## 10. Implementation sequence

1. Keep PR #329 unmerged until its browser login-boot failure is root-caused.
2. Use this inventory as baseline and expand it from source/test contracts before changing business logic.
3. Design a backward-compatible central policy evaluator and test it independently.
4. Upgrade the existing System Admin editor to sport/resource/action matrix with effective-permission preview.
5. Add the Test Admin fixture behind an environment fail-closed guard.
6. Wire VNext feature UI and data operations to the shared evaluator.
7. Rebuild the Hub visual shell after feature routes and authorization contracts are stable.
8. Run official Chrome DevTools MCP journeys for all seven sports and VLog; no merge/deploy while any required journey is unverified.

## Source-tree counts observed

- Shared VNext source: 61 JavaScript files.
- Shared VNext tests: 6 files.
- Legacy badminton source: 115 JavaScript files.
- Badminton feature registry: 60 entries.
- Hub/admin supporting modules include Hub auth/guard, layout/navigation, executive dashboard/insights, sport dashboard, club planning, system admin, shared auth and copilot.
These are source counts, not test pass counts or proof of feature completeness.

## 11. Implementation progress on PR #331

The current branch now includes these first implementation increments:
- A standalone central permission evaluator with verified-UID matching, explicit environment/sport/resource/action grants, explicit deny precedence and default deny once a scoped policy is configured.
- Existing System Admin UI extended with a grant editor for environment, sport scope, resource, action and allow/deny; grants persist on user profiles and role presets.
- Shared VNext auth evaluates explicit grants for tab visibility. Key mutation workflows in VNext now call a common action guard before participant, registration, schedule, venue, scoring, finance, announcement, account, backup and settings writes.
- Shared sport access now honors all entries in sportScopes, not only the legacy primary sportScope field.
- Localhost-only Firebase Emulator bootstrap and an emulator-only setup/reset script for bacph.eng@gmail.com. The script requires a demo-* project, local Auth/Database Emulator endpoints and a password supplied locally.

### Not yet complete / release blockers

- These UI/client guards are not a replacement for Firebase Realtime Database Rules. Firebase Rules and server-side authorization have not been changed; do not treat the client policy as a security boundary.
- The mapping from every remaining legacy button, feature module and non-VNext route to canonical resources/actions still needs a full source audit. VLog remains a separate app.
- The emulator account has not been created from this ChatGPT session because no local emulator is running here. The script is ready for execution on the user's machine; it does not touch production.
- Official Chrome DevTools MCP must complete the real login and all seven sport journeys. Static/unit success is not a substitute for that browser evidence.
- The Hub visual shell and every sport workflow have not yet been fully rebuilt or proven at feature parity. PR #331 remains draft and must not be merged or deployed as a finished product.

