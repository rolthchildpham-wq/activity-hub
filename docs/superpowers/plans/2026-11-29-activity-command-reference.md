# Activity Command — Integrated Read-Only Hub Plan

> **For agentic workers:** Apply ECC research-first and Superpowers TDD/debugging/verification practices. All product changes stay in Activity Hub. Browser QA must use the official Chrome DevTools MCP server only.

**Goal:** Bring the PR #183 Activity Command visual hierarchy into the existing TOPKEY Hub using real saved sport schedule data, without creating a parallel demo datastore.

**Architecture:** Keep the existing static Hub, Firebase authorization and sport-specific roots unchanged. Add a presentation-only Activity Command controller that consumes the existing executive dashboard snapshot and renders a filterable, read-only activity list. The existing tournament modules remain the only place for business writes.

**Tech Stack:** Existing vanilla JavaScript, CSS, Firebase compat runtime, Node built-in test runner, official Chrome DevTools MCP.

**Spec:** PR #183 `topkey_activity_command_qu_n_l_ho_t_ng_s_ki_n.html` at `b02d8677ed29e7a1f7e4d8a38bfcfd2239933663`; Activity Hub `AGENTS.md`; `docs/quality/TOPKEY-WEB-ENGINEERING-AND-FULL-UI-QA.md`.

## Global Constraints

- Preserve Firebase roots, schemas, Auth UID/session, role permissions, tournament IDs and saved records.
- Do not copy PR #183 seed records, localStorage persistence, or its simulated mobile frame.
- Do not introduce new Firebase paths or write APIs without a separately approved schema and migration plan.
- Keep all seven sport engines and their existing launch routes unchanged.
- Use responsive real layouts at 390×844, 768×1024, 1024×768 and 1440×1000.
- Normal text contrast target is WCAG AA 4.5:1; interactive targets are at least 44×44px.
- Chrome browser actions and evidence must use the pinned official Chrome DevTools MCP server through an MCP client; no Playwright/Puppeteer/direct CDP/CLI substitutes.

## Review Focus

- Missing/invalid schedule dates: exclude safely and do not fabricate dates.
- Unknown sports/statuses: retain readable labels and safe fallback navigation.
- Untrusted activity titles/labels: render with textContent, never raw HTML.
- Viewer/BTC/admin roles: preserve existing dashboard permission gate and keep this view read-only.
- Empty, loading, error and mobile states: communicate state without overflow or hidden labels.

## Scope Boundary

- The reference's generic create/edit form is intentionally deferred: current Hub data exposes tournament and match records, not a shared activity entity. Adding a new Firebase root/schema or write permission requires a separately approved data contract, authorization rules, migration/rollback plan and explicit approval.
- The Activity Command list includes only records with valid dates from the existing schedule snapshot; it does not invent missing event dates or owner/department fields.

## Impact Map

- UI: `topkey/index.html`, `topkey/retro-diner-theme.css` (existing consolidated stylesheet).
- Dashboard integration: `topkey/executive-dashboard.js`.
- New isolated presentation/model module: `topkey/activity-command-h260.js`.
- Regression: `topkey/tests/activity-command-h260.test.cjs`.
- No Firebase rules, root/schema, auth, tournament engine, scoring, finance writes, public links or deployment settings are to be changed.

## TDD Evidence

- RED confirmed at test-only commit `345bd340ee35c022d1f279811cad5573073a92eb`: the full regression run `46219221564` reported `not ok` for `topkey/tests/activity-command-h260.test.cjs` while the implementation module was absent from that commit.
- GREEN remains gated on the latest full Node regression run; do not mark complete until CI reports it.

## Tasks

### Task 1: Activity model and regression contract

- [x] Add tests for real schedule normalization, status derivation, sport/status/date/search filters, safe unknown values and no localStorage writes.
- [ ] Run the test and verify RED before implementation.
- [x] Implement pure model functions and DOM rendering in the isolated module.
- [ ] Run the test and verify GREEN.

### Task 2: Hub integration

- [x] Load the module before the executive dashboard renderer.
- [x] Mount the Activity Command view after each trusted dashboard render.
- [x] Add responsive styles, bounded 25-row pagination and 44px controls to the existing consolidated stylesheet without adding a third CSS request.
- [x] Preserve current sport launch links, permission gates, dashboard refresh and archive data source.

### Task 3: Full regression and review

- [ ] Run all relevant Hub navigation, route, responsive, dashboard, contrast, security and source regressions; collect all failures.
- [ ] Use three bounded recovery paths in order: (1) fix root cause in the component, (2) isolate conflicting selectors/component integration, (3) clean rebuild/cache-version update only when evidence points to stale assets.
- [ ] Review complete diff for XSS, permissions, data integrity, mobile overflow, accessibility and performance.

### Task 4: Real browser and release gates

- [ ] Build the official Chrome DevTools MCP server from pinned commit `8c43179464d368a6a3c7f8ce2ee024e1e736b795`.
- [ ] Use one persistent MCP client/server/browser session to operate Hub tabs, activity filters and sport links at required viewports; collect console/network and screenshots.
- [ ] Merge/deploy only after required checks pass and release is separately authorized.
