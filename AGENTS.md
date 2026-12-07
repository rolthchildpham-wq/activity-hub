# TOPKEY web engineering rules

These rules apply to every TOPKEY web change: feature work, UI changes, bug fixes, refactors, security changes, testing and release work.

## Source-of-truth boundaries

- TOPKEY Activity Hub (`rolthchildpham-wq/activity-hub`) is the only repository for TOPKEY product code.
- ECC (`rolthchildpham-wq/ECC`) is the engineering-discipline reference: research-first, impact analysis, TDD, security, review and evidence.
- Frontend System Design (`rolthchildpham-wq/frontend-system-design`) is a framework-agnostic design checklist: requirements, journeys, platform, state, roles, component boundaries, responsive UX, accessibility, performance and QA.
- Chrome DevTools MCP (`ChromeDevTools/chrome-devtools-mcp`) is the required real-browser inspection and interaction channel.
- Reference repositories provide practices and examples only. They do not authorize framework, runtime, architecture, routing, state, database or deployment migrations.

## Required delivery sequence

1. **Research first** — read this file and `.agents/skills/topkey-web-engineering/SKILL.md`; consult the relevant ECC guidance and FSD checklist. Inspect the real entrypoints, runtime ownership, routes, callers, APIs, persistence, permissions, styles, tests, cache/service-worker and deployment configuration.
2. **Impact map** — identify affected sports, routes, user roles, Firebase roots/paths, records, workflows, assets, cache keys and integrations. Record invariants and no-touch areas.
3. **Specify** — define user journeys, responsive states, accessibility expectations, acceptance criteria, failure states, telemetry/evidence and rollback before editing.
4. **Test first** — add a failing regression test (RED), implement the smallest coherent compatible patch (GREEN), then refactor. Do not split dependent changes into disconnected hotfixes or edit the same files concurrently.
5. **Implement safely** — keep presentation, domain logic, adapters and persistence boundaries explicit. Reuse existing TOPKEY patterns unless evidence demonstrates a defect.
6. **Review** — inspect the complete diff for correctness, auth, data integrity, role/permission bypass, security, accessibility, responsive layout, performance, cache and release impact.
7. **Verify** — run syntax/static checks, focused tests, repository regressions, emulator/security tests where relevant, then the required Chrome DevTools MCP browser matrix. MCP failure means browser verification is BLOCKED; never substitute a CLI, Playwright, Puppeteer, direct CDP or a screenshot-only shortcut.
8. **Release separately** — merge only after required checks pass and approval is given. Verify EdgeOne deployment and active build separately from merge/CI.
9. **Report evidence** — provide PR/commit, exact commands and outcomes, browser matrix coverage, artifact links, unresolved defects and deployment state. Label each item PASS, FAIL, BLOCKED or NOT TESTED.

## Safety and compatibility invariants

Unless the user explicitly authorizes a separately reviewed migration, preserve:

- Firebase project/configuration, each sport's existing RTDB root, schema and record IDs.
- Firebase Auth UID, sign-in/session handoff, profile loading and logout.
- ADMIN/BTC/UMPIRE/VIEWER/LIVE_ONLY semantics and fine-grained permissions.
- Tournament IDs, teams, members, categories, courts, schedules, scheduler constraints, score events, standings, results, match history, registrations, announcements, finance, audit and offline queues.
- Spectator, registration and judge URLs, query parameters, hashes and deep links.
- Existing sport-specific rules/scoring engines. A shared Sports Hub shell uses adapters; it does not collapse distinct sport engines or Firebase roots.
- Service-worker, static hosting and EdgeOne behavior.

Architecture/data migrations require current-state evidence, alternatives, compatibility plan, backup/dry-run, rollback and explicit approval before implementation.

## Sports Hub product boundary

One shared catalog, navigation, header and workspace frame is the target. Football, badminton, volleyball, running, handmade, shuttlecock and cooking retain their compatible domain engines and data contracts behind adapters. A card or redirect alone is not proof that a sport is integrated into the shared workspace.

## Required browser verification

Use the official Chrome DevTools MCP repository as an MCP server and connect a real MCP client over stdio. All browser actions and evidence collection must be MCP `tools/call` requests in one persistent client/server/browser session. The detailed, mandatory protocol and test matrix are in `docs/quality/TOPKEY-WEB-ENGINEERING-AND-FULL-UI-QA.md`.

**Forbidden substitutes:** `chrome-devtools` CLI commands, the package's daemon CLI, direct CDP/WebSocket calls, Puppeteer, Playwright, Selenium, direct browser scripting, or treating static checks as real-browser verification. If MCP cannot initialize, list tools, create/select a page or execute a tool call, mark browser checks BLOCKED and fail the required CI gate. Do not report browser PASS.

## Visual and accessibility baseline

Use the approved TOPKEY design language: warm ivory canvas, white cards, deep navy navigation/primary actions, terracotta accents, readable high-contrast typography, compact utility bar and clear KPI/calendar/chart hierarchy. Support desktop, tablet and mobile without unintended horizontal overflow. Normal text targets WCAG AA contrast of at least 4.5:1.

## Completion and deployment

A passing unit test is not a passing UI test. A UI fixture is not proof of Firebase persistence. HTTP 200 is not proof of a successful user journey. A PR merge is not proof of EdgeOne deployment. Do not merge, deploy, change production data or claim success without the corresponding evidence and authorization.


## Ponytail coding discipline (adapted from rolthchildpham-wq/ponytail)

Apply this discipline to every code change, alongside—not instead of—the TOPKEY and ECC requirements above.

- **Read before editing:** inspect touched code, all callers, tests, fixtures, exports, configuration and real data flow. Map what can break, be lost or be exposed.
- **Smallest complete solution:** first check whether the feature is needed; reuse existing TOPKEY helpers, components, services and conventions; prefer platform/native capabilities and already-installed dependencies. Add no speculative options, wrappers, abstractions, dependencies or boilerplate without a demonstrated need.
- **Fix root causes:** for a bug, find every caller of the affected function and correct the shared cause rather than patching symptoms in individual callers.
- **Complete the change:** update every affected caller, test, fixture, export and configuration. Moved or ported code must retain its validation, authorization, error handling and data-integrity behavior.
- **Test risky logic:** every non-trivial branch, loop, parser, money/security path or data write gets a focused regression test that fails when the behavior breaks. Prefer one meaningful test over coverage for its own sake.
- **Keep code readable, not code-golfed:** shortest working diff wins only after scope and compatibility are understood. Do not compress code into cryptic one-liners.
- **No speculative architecture:** do not add an abstraction with one implementation, a pass-through wrapper, unused config or a “future-proof” layer unless the current requirement proves it necessary.
- **Shortcuts must be explicit:** when a known limitation is deliberately accepted, add a nearby comment in the form `shortcut: <the limit>, <when to upgrade>`. This does not excuse a known defect or a violated TOPKEY invariant.
- **Never cut:** trust-boundary validation, permission checks, tenant isolation, security, data-loss handling, accessibility, required observability, or anything explicitly requested.
- **Review beyond the diff:** trace affected flows and callers; check edge cases, concurrency/load, security, missing tests, performance and unnecessary code. Every finding must name a reproducible input or situation, its impact and the smallest effective fix.
- **Report honestly:** finish each coding task with what changed, tests/checks actually run, what was not checked, remaining risks and release/deployment state. Never infer browser, security or deployment PASS from unit tests or CI alone.

### Ponytail decision ladder

After understanding the task and tracing the flow, choose the first option that fully solves it:

1. Do not build it if it is not needed.
2. Reuse what already exists in this repository.
3. Use the existing project/platform capability.
4. Use an already-installed dependency.
5. Write the minimum new code that is clear, complete and tested.

Reference: `rolthchildpham-wq/ponytail` — `AGENTS.md`, `skills/ponytail/SKILL.md`, `skills/ponytail-review/SKILL.md`, and `skills/ponytail-audit/SKILL.md`. These are adapted as engineering guidance; they do not override TOPKEY architecture, security, QA or release gates.
