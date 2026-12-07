# TOPKEY Activity Hub — Agent Operating Rules

These rules are mandatory for every automated or human code change in this repository. The only product-code repository is `rolthchildpham-wq/activity-hub`.

## Required engineering methods (pinned references)

1. **ECC engineering discipline** — `rolthchildpham-wq/ECC` at `f3eb61ab75ce176b36f553cb0c8121a66346a695`: research first, map impact, write failing tests before fixes (red/green/refactor), security review, independent review, and attach evidence.
2. **Superpowers development workflow** — `obra/superpowers` at `22f0b463e7a5e579904dd6211a520321035526f7`: clarify scope, produce a concise design/spec, create an implementation plan, use test-driven development, split work into independently reviewable tasks, review each task, and verify the integrated result. Do not claim a skill/plugin is installed merely because its public repository is referenced.
3. **Frontend System Design checklist** — `devkodeio/frontend-system-design` at `ca56b546e5f12c408a2e75b2499264aacba99065`: user journeys, state/data flow, role and permission boundaries, component ownership, responsive layouts, accessibility, performance, API/storage, and unit/E2E tests.
4. **TOPKEY UI/CSS quality gate** — read `.github/TOPKEY-UI-DESIGN-QUALITY.md` before UI/CSS work. Preserve the established product design identity and dense workspace usability. Use scoped CSS, avoid cascade patch piles and broad selectors, check specificity/order/tokens, and test desktop + tablet + mobile.
5. **Security audit** — inspect changed code and dependencies for secrets, unsafe DOM/URL handling, injection/XSS, auth/session/authorization changes, Firebase rules/schema, CSP/security headers, external resources, and data exposure. Never weaken security to make a test pass.
6. **Real-browser verification** — use the official `ChromeDevTools/chrome-devtools-mcp` repository at pinned commit `8c43179464d368a6a3c7f8ce2ee024e1e736b795`, build it in CI, start it as an MCP server, connect an MCP client, and perform every browser action through MCP tools. No direct Chrome CLI, CDP, Playwright, or Puppeteer browser control in place of this gate.

## Parallel execution model — fast without code collisions

- Use parallel workers for **independent work packets**: source research, CSS inventory, security review, test design, accessibility review, performance review, and independent browser journeys.
- A worker must declare its owned files, task, acceptance tests, and output evidence before editing.
- Never allow two workers to edit the same file concurrently. Shared-file changes are serialized through one integration owner.
- One integration owner maintains the task graph, merges worker branches/patches, resolves conflicts, runs the full suite, and verifies the final commit.
- Fan out up to 1,000 **read-only audit/test cases** when useful (e.g. sport × role × viewport × route × workflow state), but cap simultaneous code-writing workers to a practical bounded pool (default 8; increase only when tasks are truly independent and CI capacity permits). Do not create 1,000 concurrent writers: that multiplies conflicts, duplicate work, and unreviewed changes rather than increasing delivery speed.
- Each worker reports: `PASS/FAIL/BLOCKED`, exact command or MCP tool, commit/file references, failure details, and artifact paths. No unsupported “PASS”.

## Protected invariants — approval required to change

- Firebase database/storage roots, schema, rules, indexes, and existing tournament/business records.
- Authentication, session lifecycle, Hub ticket/entry guards, role definitions, permission checks, and account recovery.
- Tournament/match/team/player IDs, public viewer routes, scoring history, and existing data migrations.
- Production hosting/domain/environment settings and secret handling.

A proposed protected change must include evidence of the defect, alternatives, data/security impact, migration and rollback plan, and explicit product-owner approval. Tests must never bypass auth or relax rules.

## Required delivery sequence

1. **Discover**: read this file, ECC guidance, UI/CSS gate, relevant Superpowers skills, and frontend system checklist; inspect the current implementation, history, routes, data contracts, and known failures.
2. **Specify**: define expected behavior, non-goals, affected files, risks, acceptance criteria, and rollback. Ask only if a protected decision is genuinely ambiguous.
3. **Baseline**: reproduce the bug; save failing test/evidence before editing.
4. **Implement**: smallest coherent change; TDD; no unrelated cleanup; no duplicate CSS override stacks.
5. **Audit in parallel**: unit/integration/regression, CSS cascade and responsive, accessibility, performance, dependency/supply-chain, security, and data/auth invariants.
6. **Real browser**: official Chrome DevTools MCP only. Test real Hub entry ticket and real app shell, all six sports (football, volleyball, running, handmade, shuttle/badminton, cooking), representative authenticated and public routes, and desktop/tablet/mobile. Click every affected tab/card/action; verify keyboard/focus, forms, loading/error states, console, network, and screenshots. Do not count a static DOM fixture or a diagnostic-only stripped page as proof that production works.
7. **Review**: independent review of diff and tests; check for accidental scope, security regressions, CSS leakage, missing cleanup, and flaky tests.
8. **Release**: merge/deploy only if every required gate is green on the exact commit to be released. If a gate is blocked, report it as BLOCKED, not PASS. Never deploy a known failing or unverified build.
9. **Evidence**: publish commit/PR, CI run links, test matrix, screenshots, console/network logs, security findings, known limitations, and deployment URL/version.

## Completion definition

A task is complete only when the acceptance criteria pass on the integrated commit, protected invariants are unchanged or explicitly approved, independent review is complete, real-browser evidence exists, and the release target is verified. A successful build alone is not completion.
