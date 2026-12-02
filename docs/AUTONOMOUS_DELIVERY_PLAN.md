# TOPKEY Unified Rewrite — Master Delivery Plan

**Status:** active backlog and release contract  
**Product target:** one production application built from `rewrite/`; `next-ui/` is an integration/reference source, not a second deployable product.  
**Automation rule:** every task below must be completed with code, tests and browser evidence before it is marked done. A green workflow alone does not establish product completion.

## Mandatory agent pipeline

Every PR/commit must follow the ordered repair contract in [`docs/AUTONOMOUS_AGENT_PIPELINE.md`](AUTONOMOUS_AGENT_PIPELINE.md): **OpenClaude → ECC → Security Audit Skill → Chrome DevTools MCP**. Any failed downstream gate returns its findings to OpenClaude and restarts the affected sequence. Merge remains blocked until evidence is attached for the exact SHA. Model-driven OpenClaude execution requires a configured provider secret; GitHub App credentials alone are not model credentials. A security audit without the skill-required sandbox is blocked/incomplete, never a pass.

## Non-negotiable delivery loop

1. Read this plan, `rewrite/docs/FEATURE_TRACEABILITY.md`, `rewrite/UNIFIED-REWRITE-INTEGRATION.md`, ECC policies and Security Audit Skill before changing product code.
2. Select the highest-priority incomplete task; create a scoped branch and PR. Do not skip a failed task to start unrelated feature work.
3. Run Rewrite tests, typecheck, production build, backend policy/security tests, archive/rules regression, Phase 26–32, Holistic Delivery Gate, Security Audit Skill and Chrome DevTools MCP.
4. On failure: capture complete logs and artifacts, identify root cause, apply only deterministic/repository-declared safe fixes automatically, then open a repair PR. For code-level diagnosis/generation, invoke the configured AI coding agent; never fabricate an AI repair if no provider credential/agent is configured.
5. Re-run every affected gate after each repair. Continue independent gates in parallel; one failure must not cancel unrelated evidence collection.
6. Merge only after required checks pass and product acceptance evidence is attached. Deploy the unified Rewrite build only from the approved main release path; then verify the live URL and smoke-test critical journeys.
7. Update this plan and traceability matrix in the same PR. Keep unresolved tasks open. Never auto-close or mark a task complete based only on a successful build.
8. Report each completed action through the PR/Issue thread and GitHub Actions summary. GitHub Actions cannot post a live message into this ChatGPT conversation; status is available in repository notifications and run links.

## Priority 0 — Repair current blockers

- [ ] **P0.1 Workspace launch crash:** reproduce the mobile error `Cannot read properties of undefined (reading 'trim')`; trace the exact workspace launch/input path; normalize untrusted optional values at the boundary; add regression tests for missing, null, whitespace and malformed values. Acceptance: every workspace opens on mobile and desktop without an alert or console exception.
- [ ] **P0.2 Workspace navigation:** ensure every visible module card and navigation item opens its correct Rewrite workspace, with working back/breadcrumb navigation, loading, empty, permission-denied and retry states.
- [ ] **P0.3 Full dashboard parity:** implement the supplied target composition responsively: TOPKEY brand/sidebar, top search/profile/notifications, activity overview, KPI cards, featured live match, today's schedule, activity/sport catalogue, latest results/rankings and mobile bottom navigation. Match the reference's information hierarchy and visual quality; do not substitute a generic module directory.
- [ ] **P0.4 Complete demo experience:** add an explicit, safe demo mode and a visible “Nạp dữ liệu demo” action. Seed coherent linked sample data for every native workspace: events, participants/teams, fixtures, completed/live matches, scores, standings, check-ins, finance, reports and judging. Include appropriate sport/activity imagery and thumbnails, avatars/logos where licensed or generated, and empty/error states. Acceptance: demo loads in one action, all dashboard widgets populate consistently, every card opens a populated workspace, and data is isolated from production tenants and never writes to production.
- [ ] **P0.5 Demo reset and safety:** repeatable seed/reset, deterministic IDs, clear demo banner, no collision with real data, no production destructive operation, and automated isolation tests.

## Priority 1 — Complete Rewrite functional parity

- [ ] **P1.1 Activity Hub:** activity CRUD, filters/search/sort, date navigation, dashboard metrics, notifications, recent activity and responsive navigation.
- [ ] **P1.2 Badminton:** tournament setup, format/group management, participants, constraints, schedule generation, rescheduling only unplayed matches, scoring, results, standings and match history.
- [ ] **P1.3 Volleyball and football:** team/roster, fixtures, match lifecycle, set/goal scoring, standings, referee flow and history.
  - Football delivery slice: route the Football module to the unified Competition Operations workspace (registration/approval, roster freeze, fixtures, live scoring, referees, standings, check-in, finance, audit and role controls); seed a complete four-team demo league and generate the two semifinals plus final after group results are complete, and block knockout draws from advancing without a tiebreak. Remaining acceptance: browser verification across Admin/Umpire/Viewer and desktop/mobile, Firebase staging persistence and security rules.
- [ ] **P1.4 Running and shuttle/jump-rope:** registration, bib/attempt validation, timing, DNF/DNS/DSQ, best valid attempt, rankings and export.
- [ ] **P1.5 Cooking and Handmade:** contest setup, criteria and weighted judging, score validation, participant/team standings, evidence/media and reports.
- [ ] **P1.6 Shared workspace UX:** consistent workspace header, event selector, tabs, forms, tables, dialogs, responsive behavior, accessibility and error boundaries across all modules.
- [ ] **P1.7 Reports:** preserve original PPT templates; report designer, preview, data mapping, multi-page export and editable PPTX; enforce role/scope matrix.
- [ ] **P1.8 Role and identity:** Admin, Organizer, Umpire, Viewer; Firebase Auth/session parity, claims, tenant scope, invitation/membership and server-side authorization.

## Priority 2 — Legacy/Next UI integration and data continuity

- [ ] **P2.1 Legacy tournament snapshots:** tenant-scoped read adapter and reconciliation plan for legacy tournament data; explicit mapping, duplicate detection, dry-run and rollback; no cross-project write/import until reviewed.
- [ ] **P2.2 Check-in history:** migrate/reconcile historic `teams.checkedIn` records, preserve timestamps/actors, validate eligibility and provide audit evidence.
- [ ] **P2.3 Vlog handoff:** retain permission-safe external handoff until a reviewed native migration is approved; document ownership, links, data contract and failure/retry behavior.
- [ ] **P2.4 Next UI parity:** inventory every route/interaction from `next-ui/`; map each to Rewrite UI and backend contract; port only after tests and security review.
- [ ] **P2.5 Eight-sport catalogue truthfulness:** seven native modules plus Vlog explicitly marked external until implemented; no dead-end navigation or false native-module claims.
- [ ] **P2.6 Historical reports and templates:** reconcile legacy records without changing original source files or report templates.

## Priority 3 — Security, reliability and operations

- [ ] **P3.1 ECC policy:** enforce repository ECC policy for every PR/commit; attach evidence and fail closed when required policy checks are absent.
- [ ] **P3.2 Security Audit Skill:** run the repository security-audit-skill workflow on changed code and remediate findings; do not downgrade severity to get green.
- [ ] **P3.3 Firebase:** emulator-first rules tests, tenant isolation, App Check, callable authorization, rate limits, audit logs, backups and staging/production separation.
- [ ] **P3.4 Observability:** structured client/server errors, correlation IDs, actionable logs, privacy-safe telemetry and actionable alerts.
- [ ] **P3.5 Performance/accessibility:** mobile-first performance budgets, keyboard/screen-reader coverage, responsive viewport matrix and asset optimization.
- [ ] **P3.6 Release/rollback:** artifact provenance, deployment approval, smoke tests, rollback procedure and verified Firebase Hosting target.

## Priority 4 — Acceptance and production release

- [ ] **P4.1 Browser acceptance:** Chrome DevTools MCP on desktop and mobile for Hub, every native sport/activity, demo load/reset, workspace navigation, CRUD, scoring, check-in, reports and permissions.
- [ ] **P4.2 Visual acceptance:** compare live implementation against the supplied desktop/mobile dashboard reference; fix spacing, typography, hierarchy, images, responsive overflow and interaction defects.
- [ ] **P4.3 Data acceptance:** verify demo and staging fixtures, legacy migration dry-runs, tenant isolation and persistence/reload behavior.
- [ ] **P4.4 Release acceptance:** all mandatory checks pass on the exact merge SHA; deploy only the Rewrite artifact; verify production URL and critical journeys after deployment.
- [ ] **P4.5 Closeout:** update feature traceability, this plan, release notes and known limitations with links to PRs, tests, browser evidence and deployment run.

## Automation and credentials

### GitHub App credentials (for creating repair PRs)
Store these as repository Actions configuration, never in source files:
- Repository variable: `TOPKEY_AUTOMATION_APP_ID` — the numeric App ID (not the App name or Client ID).
- Repository secret: `TOPKEY_AUTOMATION_PRIVATE_KEY` — the complete PEM private key downloaded/generated for that GitHub App.

The GitHub App must be installed on `rolthchildpham-wq/activity-hub` and have repository permissions:
- Contents: Read and write
- Pull requests: Read and write
- Issues: Read and write
- Actions: Read
- Metadata: Read (automatic)

Subscribe the App/webhook only if a separate external service needs webhook events; GitHub Actions `workflow_run` does not require an App webhook.

### AI coding agent (genuine model-driven code repairs)
- The failure-repair workflow installs the official `@twigpine/openclaude` CLI on Node.js 24.22.1 and invokes it in non-interactive print mode against the failed same-repository PR revision.
- Configure `OPENAI_API_KEY` as a repository Actions secret. The workflow selects the OpenAI-compatible provider with `CLAUDE_CODE_USE_OPENAI=1` and `OPENAI_MODEL=gpt-4o`; the provider key is supplied only to the OpenClaude invocation step.
- OpenClaude is restricted to `Read, Edit, Glob, Grep` tools and `acceptEdits` permission mode. It receives no GitHub token and no shell/Bash tool. GitHub App credentials are minted in a separate later step, only for opening a draft repair PR.
- The workflow accepts only failed workflow runs associated with a PR from this same repository; fork PRs are deliberately excluded from privileged model/credential execution.
- After model edits, the workflow reruns Rewrite tests, typecheck and production build without exposing the provider key. It opens a draft repair PR when changes exist, even if validation still fails, so normal PR gates can report the remaining failures. It never auto-merges or deploys.
- GitHub App credentials only authorize GitHub operations; they do not provide model inference. Never put provider keys in workflow YAML, logs, issue bodies or commits.
- A successful workflow installation is not proof of successful inference. Verify the first real run's OpenClaude version, provider request, model response, generated diff, validation outcome and draft PR.

### Limits that must be reported honestly
- GitHub Actions can run while this chat is closed, but it cannot send a live message into this ChatGPT conversation using the repository workflow alone. Use GitHub Actions run notifications, PR comments and Issues for persistent status.
- A failed test does not imply a safe automatic code fix exists. If deterministic autofix cannot fix it, the workflow must open a repair issue with logs and leave the task blocked rather than claim success.
- Do not automatically merge/deploy a repair PR unless branch protection, required reviews, ECC, security, regression and release checks all enforce the same policy.

## Definition of done
A task is done only when its implementation is merged, its requirement is linked in `FEATURE_TRACEABILITY.md`, relevant unit/integration/security tests pass, Chrome DevTools MCP evidence covers the user journey, and any deployment is verified at the actual live URL.
