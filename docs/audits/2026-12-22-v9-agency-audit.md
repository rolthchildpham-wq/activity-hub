# TOPKEY Activity Hub — V9 Agency Agents Audit

**Date:** 2026-12-22  
**Repository:** `rolthchildpham-wq/activity-hub`  
**Release under review:** `TOPKEY_Activity_Hub_v11_2_RuleScoped_Sidebar_Full-v9.zip`  
**Production host:** `https://topkey-activity-management.web.app/`  
**Business specification:** `BÁO CÁO TỔNG THỂ TOPKEY ACTIVITY HUB(1).docx` (407 paragraphs, 14 tables)

## Executive decision

**V9 must not remain the production application in its current form.** The package is a local-first prototype, not the shared-auth, multi-user TOPKEY production system described by the business specification. Its desktop/mobile shell renders and has no horizontal overflow at the sampled breakpoints, but its Firebase configuration is disabled and its role picker is a local demo switch. Production deployment of this package at `/` bypasses the existing Hub → shared Firebase Auth → sport-scoped authorization flow.

The safe remediation is to keep the V9 package as a clearly labelled preview and keep the existing `topkey/` application (shared Firebase Auth, VNext sport modules, existing data roots) as Production. The V9 design can be ported into the authenticated Hub incrementally; it must not replace the real auth/data engine.

## Agency Agents and evidence

The audit applied the pinned Agency Agents role pack from upstream revision `b279797b8f4427a466657b6e051cc329c1374a5b`: Orchestrator, Minimal Change, Frontend Developer, UI Designer, Application Security, DevOps, Code Reviewer and Reality Checker.

- Agency Agents Policy Gate: [run #8](https://github.com/rolthchildpham-wq/activity-hub/actions/runs/51076881723) — PASS.
- V9 production browser audit: [run #1](https://github.com/rolthchildpham-wq/activity-hub/actions/runs/51075819250) — PASS for the tested shell checks.
- Official Chrome DevTools MCP source pin: `ChromeDevTools/chrome-devtools-mcp@8c43179464d368a6a3c7f8ce2ee024e1e736b795`.
- MCP handshake and `tools/list`: PASS; 33 tools discovered.
- V9 archive safe extraction and JavaScript syntax checks: PASS.
- Evidence artifacts: `topkey-v9-agency-browser-evidence` and `topkey-v9-extracted-source` (30-day retention).

### Real browser viewport checks

| Viewport | Visible controls | Horizontal overflow | Result |
|---|---:|---|---|
| Desktop 1440 × 900 | 24 | No | PASS |
| Tablet 1024 × 900 | 25 | No | PASS |
| Tablet 768 × 1024 | 25 | No | PASS |
| Mobile 390 × 844 | 25 | No | PASS |

One browser console/network error was found: `/favicon.ico` returned 404. The mobile screenshot also shows the floating sidebar-focus toggle overlapping the left edge of the hero heading. The basic viewport gate did not test authenticated sport workflows or all business features.

## Findings

### P0 — Production architecture and authorization mismatch

1. V9 `assets/js/firebase-config.js` contains placeholder API/app values and `enabled: false`.
2. V9 `index.html` does not load the Firebase App/Auth/Database SDKs.
3. V9 `assets/js/storage.js` stores sport data in browser `localStorage` under `TOPKEY_HUB_VNEXT::`; it is not synchronized across users/devices.
4. V9 seeds local Admin/BTC/UMPIRE/VIEWER/LIVE_ONLY accounts and exposes a role selector that changes the current local profile. This is not authentication and cannot enforce production permissions.
5. The V9 package's Firebase Rules JSON is only an archive file and is not evidence that secure server-side rules are deployed. Its broad read grants must be reviewed before any future activation.

**Impact:** two users do not share the same tournament records; role changes in the browser are not security boundaries; the package cannot be accepted as a production multi-user application.

**Required action:** do not enable placeholder Firebase configuration or deploy this local-first package at the production root. Keep the existing Firebase project, shared Auth root, per-sport data roots, tournament IDs, schema versions and records unchanged.

### P1 — Match-engine correctness

1. `normalizeSport()` in `assets/js/v11-sport-ops.js` recognizes badminton, football, volleyball and table tennis only; other sport keys fall through to badminton. This can apply the wrong match engine to running, handmade, shuttle, cooking and VLog.
2. `computeScoreSummary()` defaults a missing WALKOVER/DISQUALIFIED winner to team A in some branches. RETIRED with a tied score can also fall through to A. A missing official winner must not be guessed.
3. The generic V11 ops panel models all sport types as match/set scoring, while the rule engine defines different modes: sets, goals, time, rubric and weighted VLog.
4. The V11 standings layer uses hard-coded win points and does not partition the result set by category/group before knockout synchronization. This risks combining MEN/WOMEN/MIX or different groups.
5. Conflict detection uses fixed 30-minute court and 20-minute team rest windows rather than the selected sport's `durationMin` and `restMin` rules.

**Required action:** keep sport-specific calculation in the VNext Rule Engine. Restrict any generic match-ops overlay to actual match sports; require an explicit winner for WO/RETIRED/DQ; apply configured set/goal rules; partition standings and knockout brackets by category and group; derive scheduling windows from each sport's rules.

### P1 — Local data safety and restore

1. V9 `clearAllData()` calls `localStorage.clear()`, which removes every key for the origin, not just TOPKEY sandbox keys.
2. The visible Test Lab action says it seeds seven sports, but `seedDemoData()` seeds only badminton.
3. The Hub hero claims operations are saved to independent data roots, while the active adapter is localStorage-only.
4. The local backup/restore path needs schema validation and a pre-restore backup before replacing any current state.

**Required action:** only remove explicitly namespaced sandbox keys; label the seed button accurately or seed all seven; label local-only storage honestly; validate import schema and create a recoverable backup before restore.

### P2 — UI, accessibility and release metadata

1. Mobile 390px has no horizontal overflow, but the floating sidebar-focus control overlaps the hero heading. The top bar title/role selector are truncated.
2. Browser requests `favicon.ico` and receives 404.
3. Release labels differ between the archive README, `release-manifest.json`, application comments and service worker cache version. These must be synchronized before a tagged release.
4. The V9 archive uses a single stylesheet; the two-stylesheet conflict described in the Word report applies to the existing Hub source and still requires a real computed-style review after the shared-auth Hub is restored.

## Changes already applied to the repository

1. Updated `topkey/index.html` Hub sidebar to include all seven sports, VLog 2026, Executive Dashboard, Test Lab, System Admin and password-change destination. Sport links use the existing `hub-auth-flow.js` session handoff.
2. Changed the Hub status disclosure from “Demo cục bộ” to “Hub tổng quan công khai · phân hệ xác thực Firebase theo quyền”.
3. Added a production deploy gate that requires all seven sport links, VLog, Test Lab, System Admin and password-change destinations.
4. Changed the V11.2 archive workflow so the local-first V9 package is extracted under `/v11-2-v2-preview/`, while Firebase Hosting public root remains `.` and serves the existing shared-auth `topkey/index.html` as Production.
5. Corrected the V11.2 workflow's Chrome MCP start URL so the browser client opens the deployed site rather than an unserved localhost port.

These changes do not modify Firebase Auth, Firebase Database Rules, Storage Rules, data roots, tournament IDs or production records.

## Acceptance still required before declaring Production complete

The successful V9 viewport audit is not full application acceptance. The following must still be evidenced on the restored shared-auth Production build:

- Hub → sport entry for all seven sports and VLog; verify correct sport key and shared-auth handoff.
- Login/logout, guest/viewer access, BTC sportScopes and UMPIRE/VIEWER/LIVE_ONLY restrictions.
- Per-sport workflows: team/athlete registration, check-in, schedule, results, standings and sport-specific scoring.
- Smart Scheduler: busy dates, rest/duration, court conflicts, date filters, per-team daily limits, locked dates and unplayed-only rescheduling.
- Live scoreboard, public Viewer, comments and announcer controls.
- Finance, audit trail, PDF/CSV reports, backup and restore with data reconciliation.
- Production cache/service-worker/release-manifest alignment and rollback evidence.

Do not use a successful static gate or a generic page render as proof that these workflows pass. No production data migration or Firebase Rules change is authorized by this audit.
