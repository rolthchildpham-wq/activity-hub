# TOPKEY Engineering Execution & Audit Standard

**Applies to:** all future Activity Hub product changes, bug fixes, UI/CSS work, security work, and releases.

The enforceable agent contract is in the repository-root `AGENTS.md`. This document explains how to execute large parallel audits without turning them into conflicting code changes.

## Source-of-truth references

| Method | Pinned source | Application |
|---|---|---|
| ECC | [rolthchildpham-wq/ECC](https://github.com/rolthchildpham-wq/ECC/tree/f3eb61ab75ce176b36f553cb0c8121a66346a695) | Research, impact analysis, TDD, security, review, evidence |
| Superpowers | [obra/superpowers](https://github.com/obra/superpowers/tree/22f0b463e7a5e579904dd6211a520321035526f7) | Spec → plan → independent tasks → review → integration |
| Frontend System Design | [devkodeio/frontend-system-design](https://github.com/devkodeio/frontend-system-design/tree/ca56b546e5f12c408a2e75b2499264aacba99065) | Journey/state/roles/components/responsive/a11y/performance/testing |
| TOPKEY UI/CSS | [TOPKEY UI design quality gate](../../.github/TOPKEY-UI-DESIGN-QUALITY.md) | Product design constraints and visual acceptance |
| Chrome DevTools MCP | [official repository](https://github.com/ChromeDevTools/chrome-devtools-mcp/tree/8c43179464d368a6a3c7f8ce2ee024e1e736b795) | Real browser interactions and evidence |

The pins above make reviews reproducible. Upgrade pins only through a deliberate reviewed change.

## Parallel audit lanes

Independent lanes can run simultaneously; code integration remains serialized.

| Lane | Scope | Required output |
|---|---|---|
| A — Product behavior | User journeys, all sport workspaces, public/viewer flows | Journey matrix and regression results |
| B — CSS/UI | Cascade, duplicated overrides, tokens, contrast, breakpoints, overflow, labels | CSS inventory, before/after screenshots, responsive report |
| C — Frontend architecture | State ownership, component boundaries, route/data contracts | Dependency/impact map and architecture findings |
| D — Security | Auth/session/roles, Firebase rules, XSS/DOM sinks, URL validation, secrets, dependencies | Threat review, changed-file audit, protected-file diff |
| E — Accessibility | Semantics, keyboard, focus, contrast, reduced motion, labels | WCAG-oriented findings and keyboard evidence |
| F — Performance | Blocking scripts, long tasks, resource waterfall, CSS cost, FCP/LCP/CLS | Browser timings and bottleneck evidence |
| G — Automated tests | Unit, integration, contract, regression, edge cases | Reproducible commands and complete failure list |
| H — Real browser | Chrome DevTools MCP browser journeys and viewport coverage | Screenshots, DOM/accessibility snapshots, console/network logs |

### Concurrency policy

- Split audits into up to 1,000 independent **cases** (for example 6 sports × 5 roles × 4 viewport widths × route states) when the matrix is meaningful.
- Default maximum simultaneous code editors: 8. Increase only for disjoint files and available CI capacity.
- Read-only audits may fan out more widely; all writes to a shared file must be serialized.
- Every task has one owner, explicit file scope, acceptance criteria, timeout, and evidence destination.
- A single integrator owns shared files, merges, conflict resolution, full-suite execution, and final sign-off.
- Do not stop at the first failure: collect all independent failures, deduplicate by root cause, fix by priority, and rerun the full affected matrix.
- Do not hide failures with retries, broad allowlists, skipped assertions, test-only bypasses, or weaker security rules.

## CSS and UI acceptance

- Inspect the real page and current CSS cascade before editing.
- Map selectors, specificity, import order, tokens, component ownership, and media queries.
- Prefer removing/replacing obsolete rules over appending another override file.
- Scope styles to the owning component/workspace; avoid global selectors that leak into other sports.
- Preserve visible labels and usable navigation; do not over-collapse content.
- Test at 1440, 1024, 768, and 390 CSS px; assert no unintended horizontal scroll, clipped cards, overlap, hidden labels, or inaccessible controls.
- Verify focus-visible, keyboard navigation, contrast, reduced-motion, loading/empty/error states, and real data density.

## Security and data acceptance

- Review secrets, dependency changes, HTML/JS/CSS injection paths, unsafe `innerHTML`, URL schemes, postMessage/origin checks, storage, auth/session, role/permission checks, Firebase rules and data access.
- Diff protected files against the base commit and fail closed if an unapproved protected change exists.
- Test unauthenticated, viewer, umpire/referee, admin, and public access boundaries without impersonating production users or weakening policy.
- Never use production data for destructive tests. Use isolated test accounts/data and record cleanup.

## Chrome DevTools MCP acceptance

The CI job must clone the official repository at the exact pinned SHA, install dependencies, build the MCP server, start it using MCP transport, and connect a real MCP client. All navigation, click, typing, screenshot, DOM, accessibility, console, network, and performance inspection must be issued as MCP tool calls. No direct Chrome CLI or alternative browser automation may substitute for this evidence.

Test the full application, not only a reduced/diagnostic shell. Diagnostic variants may help isolate root causes but cannot satisfy release acceptance.

## Release gate

Release is blocked if any critical user journey fails, any auth/data invariant changes unexpectedly, a security finding is unresolved, a required browser artifact is missing, or the exact release commit has not passed its gates. Report `BLOCKED` with the missing evidence rather than claiming success.
