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


## Mandatory Agent Skills — always apply

This repository vendors reviewed Agent Skills under `.github/skills/`. Read the applicable `SKILL.md` before planning or editing; do not merely mention the skill. Apply these rules on every task:

- **Every UI design/redesign or visual polish:** `.github/skills/frontend-design/SKILL.md` first; create a brief design contract and critique the design before coding.
- **Every frontend component/page/layout/state change:** `.github/skills/frontend-ui-engineering/SKILL.md`; also consult its accessibility checklist. Design component boundaries, state ownership, loading/empty/error/disabled/success states, responsive behavior and keyboard accessibility before implementation.
- **Every React/Next.js task only when the project actually uses React/Next.js:** `.github/skills/vercel-react-best-practices/SKILL.md` and `REFERENCE.md`. Do not force React patterns into this repository's vanilla HTML/JS areas.
- **Every UI review/release audit:** `.github/skills/web-design-guidelines/SKILL.md` and `references/command.md`; report concrete file/line findings and fix before release.
- **Every web-app browser test:** `.github/skills/webapp-testing/SKILL.md` as supplemental test design guidance. TOPKEY's mandatory production browser gate remains the official pinned Chrome DevTools MCP in this repository's existing engineering standard; do not replace or weaken it with Playwright.
- **Whenever a task needs a new capability or skill:** use `.github/skills/find-skills/SKILL.md` to search skills.sh, verify upstream source, maintenance, install counts and license, inspect the complete skill and dependencies, and propose changes through a PR. Never execute unreviewed skill scripts.

### Always-on workflow

1. Identify the applicable skill(s) from the task; multiple skills may apply together.
2. Read their full instructions and required references before writing code.
3. Follow the existing TOPKEY ECC, frontend-system-design, security, data/auth invariants, and Chrome DevTools MCP gates. These skills supplement—not override—repository-specific rules.
4. Use the project's existing stack and test commands. Do not add frameworks, test runners, dependencies, or migrations just because a skill mentions them.
5. Include the skills applied, checks run, screenshots/logs, and any blocked checks in the PR evidence. Never claim a check passed without evidence.

Skill source URLs and revision metadata are recorded in `.github/skills/SKILLS-CATALOG.md`.


## Agency Agents — mandatory preflight before EVERY command/tool call

**Hard rule for GPT, Copilot, and any coding agent working in this repository:** before EACH individual shell command, GitHub API/MCP action, workflow dispatch, deployment action, or browser-test action, perform the Agency Agents preflight below. This is not a one-time setup step.

1. Read `.github/agency-agents/README.md` and the pinned `orchestration/agents-orchestrator.md` before the command.
2. Read the relevant specialist profile(s) for that exact command (frontend, UI, security, DevOps, QA/reality-checker, or code review). Always include `engineering/minimal-change-engineer.md` for implementation commands.
3. State internally/in the task plan which Agency Agent role is active and what it is responsible for. Then run only the command justified by the task.
4. If the next command changes task type or scope, repeat the preflight and load the newly relevant profile before that command. Do not rely on an earlier read when the task changes.
5. Treat these files as role instructions, not executable code. Never run shell snippets embedded in agent profiles without independent review. Do not claim to have spawned a separate agent unless the runtime actually supports it; otherwise perform the role-based review sequentially.
6. Agency Agents supplement and never override ECC, frontend-system-design, this repository's protected invariants, security policy, existing stack, or the official pinned Chrome DevTools MCP requirement.
7. If the preflight cannot be completed, stop before running the command and report BLOCKED with the missing profile/reason.

### Required role selection

- **Every task:** Agents Orchestrator + Minimal Change Engineer.
- **UI/frontend:** add UI Designer and Frontend Developer.
- **Auth, permissions, Firebase, user data, dependencies, or security-sensitive code:** add Application Security Engineer.
- **GitHub Actions, CI/CD, deployment, hosting:** add DevOps Automator.
- **Every implementation review:** add Code Reviewer.
- **Every release/acceptance decision:** add Reality Checker; require real evidence, not assumptions.

The repository CI job `Agency Agents Policy Gate` verifies that this mandatory policy and its pinned role pack remain present. A green policy gate verifies repository policy integrity; it does not by itself prove that a model actually loaded a profile for every command.
