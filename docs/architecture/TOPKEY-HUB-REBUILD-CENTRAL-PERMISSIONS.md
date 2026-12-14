# TOPKEY Hub Rebuild & Central Permission Control

Status: specification / implementation gate  
Target repository: `rolthchildpham-wq/activity-hub`  
Target branch: `agents/topkey-hub-rebuild-central-permissions-20261214`  
Production target: Firebase Hosting `topkey-activity-management.web.app`

## Product objective

Rebuild the TOPKEY Sports Hub as one coherent application shell and consolidate administration and fine-grained authorization into one System Settings workspace. Reconstruct and verify every existing Hub and sport capability; do not silently replace a feature with a placeholder or remove legacy behavior before parity evidence exists.

## Product areas

1. **Hub shell** — sign-in/session entry, overview, sport catalogue, global navigation, search, notifications/status, dashboard summaries, responsive layout, return-to-Hub navigation, public/viewer entry routes.
2. **Sport workspaces** — all seven current VNext sport keys: `football`, `volleyball`, `running`, `handmade`, `shuttle`, `cooking`, and `badminton`. Preserve each sport's own participant model, competition formats, schedules, scoring/judging, officials, live/public viewing, finance, reports, audit, and sport-specific rules.
3. **Central System Settings** — account directory, role templates/custom roles, per-sport grants, feature/action grants, organization/club configuration, audit trail, access review, and safe test-mode controls.
4. **Admin Test Setup** — a non-production test profile for `bacph.eng@gmail.com`, with explicit test-only scope and a visible environment banner. This is a configuration target, not permission to create a Firebase Auth user, change a Google password, or grant production super-admin access.

## Target authorization model

Use one policy contract and one enforcement path. UI visibility is not authorization.

- **Principal**: Firebase UID + verified email/profile; email is an account lookup attribute, never the sole authorization proof.
- **Role**: reusable named role (for example System Admin, Sport Admin, Organizer, Referee/Judge, Finance, Viewer, Test Admin).
- **Scope**: system, organization/club, or one sport key.
- **Resource/feature**: dashboard, participants, teams, events, schedule, courts/venues, scoring/results, standings, referee/judge, live/commentary, public links, finance, reports/export, audit, configuration, accounts, roles, permissions.
- **Action**: `view`, `create`, `edit`, `delete`, `approve`, `publish`, `score`, `export`, `manageAccess`, `restore`.
- **Decision**: deny by default; evaluate principal + role + scope + resource + action. System-wide grants must be explicit. A sport grant must not implicitly grant another sport.
- **Separation of duties**: view/export does not imply edit; referee scoring does not imply participant/account administration; finance access is independent; test roles never authorize production mutations.
- **Compatibility**: adapt existing role and permission data through a read/compatibility layer first. Do not change Firebase roots, schema, rules, auth/session, tournament IDs, or business records as part of this specification.

## Admin Test Setup acceptance

- Resolve the Firebase UID for the verified account `bacph.eng@gmail.com` only in a controlled test environment/emulator or approved test project.
- Create a test fixture/configuration that grants the intended test role only in that test environment.
- Do not store passwords, ID tokens, refresh tokens, service-account keys, or credentials in Git.
- Do not create or mutate a production Auth user or production database permission record without separate explicit approval.
- The UI must clearly identify Test Setup and must fail closed if the environment is production or cannot be verified.
- Provide a reset/cleanup procedure and audit the effective permissions before any test write.

## Required discovery before implementation

Create a feature inventory for the Hub and each of the seven sport keys. For every feature record: route/entry point, source owner, data roots read/written, current roles, actions, public/viewer behavior, offline behavior, tests, and known regressions. Use existing feature registries, regression contracts, upgrade notes, source modules, and current UI as evidence. Do not infer a feature from a card description alone.

Create a parity matrix: feature × sport × role × action × viewport × state. Include loading, empty, error, offline, signed-out, signed-in, public-viewer, and session-expired states.

## Implementation sequence

### Phase 0 — Baseline and architecture audit
- Freeze production changes and keep PR #329 unmerged until its independent login/browser failure is explained.
- Inventory routes, modules, stylesheets, scripts, feature flags, data roots, role checks, Firebase Rules, Service Workers, and existing tests.
- Reproduce the current Hub and each sport in official Chrome DevTools MCP.
- Record all baseline screenshots, DOM/accessibility snapshots, console/network evidence, and timings.
- Identify the smallest stable shared shell and sport adapter boundaries.

### Phase 1 — Hub shell
- Build a single navigation/layout shell with consistent responsive behavior and component ownership.
- Preserve every current Hub action and link; verify deep links and return navigation.
- Replace accumulated CSS overrides with scoped component styles only after cascade and visual baselines are recorded.
- Acceptance: no missing cards/actions; no horizontal overflow or clipped content at 1440/1024/768/390 CSS px; keyboard and focus checks pass.

### Phase 2 — Sport parity
- Reconstruct the seven sport workspaces behind a shared shell and explicit sport adapters.
- Maintain sport-specific business rules and participant terminology.
- Verify every feature against the inventory and regression contract; no placeholder-only completion.
- Acceptance: each sport's existing workflows and data contracts pass; cross-sport isolation is proven.

### Phase 3 — Central permissions
- Implement one policy evaluator and one central settings UI.
- Migrate/bridge existing permissions without changing protected data structures.
- Add deny-by-default tests for cross-sport access, role escalation, direct URL access, hidden controls, stale sessions, and unauthorized Firebase operations.
- Ensure UI gating and backend/Firebase enforcement agree; never rely on hiding a control.

### Phase 4 — Test Admin setup
- Add the test-only profile/fixture for `bacph.eng@gmail.com` after verified UID resolution in the test project.
- Confirm test grants across all seven sport scopes and central settings.
- Prove that the same identity receives no extra production privileges.
- Add cleanup/reset and audit evidence.

### Phase 5 — Integrated release gate
- Run all unit, integration, static, security, accessibility, responsive, data-contract, and regression tests.
- Use the official Chrome DevTools MCP pinned by repository policy for real Hub navigation and every sport journey.
- Capture console/network/screenshots and test each role's allowed and denied actions.
- Independent review and rollback plan required.
- Only after every gate passes: prepare an isolated Firebase preview. Production deployment requires explicit release approval.

## Definition of done

- Every inventoried Hub and sport feature is implemented and exercised; no unexplained omissions.
- All seven sport routes use the shared entry/session contract and retain sport isolation.
- Central permissions support per-sport, per-feature, per-action grants and deny by default.
- Test Admin setup is test-only and cannot mutate production.
- No protected Firebase roots, schema, Rules, identities, IDs, or production records changed without explicit approval.
- Official MCP browser evidence, complete CI results, security review, accessibility/responsive evidence, and rollback plan are attached.
- PR is mergeable with all required checks green; production is not changed as part of implementation until approved.
