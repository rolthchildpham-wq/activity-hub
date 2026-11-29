# Production MCP gate diagnostics — 2026-11-29

## Goal
Resolve the post-merge production gate failure without masking real deployment defects or bypassing production authentication.

## Evidence / current state
- Activity Command PR #184 is merged into `main`.
- Chrome DevTools MCP run `46227543204`:
  - official pinned MCP build and persistent MCP client: PASS
  - Hub desktop/mobile and Activity Command interactions: PASS
  - seven-sport UI matrix and Badminton Test Lab local fixture: PASS
  - full Node regression: 868 PASS, 0 FAIL, 1 DEFERRED
  - production gate: FAIL
- The live EdgeOne app presents the login form and reports the H218 release cache tag.
- Production Test Lab smoke test attempted to access authenticated VNext runtime without a production admin session. This must be recorded as `DEFERRED_AUTH_REQUIRED`, not as a false runtime defect and not as a successful Test Lab run.
- H252 contrast runtime global was absent in the live browser despite the expected script marker being present in production HTML. Add script/resource diagnostics; keep this condition a hard failure until the cause is known.

## ECC / Superpowers / FSD impact map
- ECC: research-first, isolate failure causes, TDD contract, security review, full regression and evidence.
- Superpowers: document the debug plan, add regression assertions before changing the gate, verify the observed state.
- FSD: production authentication state, protected feature availability, failure/deferred states, browser integration and observability.
- Touched: `.github/workflows/topkey-chrome-devtools-mcp.yml`, `topkey/tests/production-mcp-gate-contract.test.cjs`.
- No product UI, Firebase schema/rules, auth/session behavior, role permissions, tournament data, sport engines or deployment secrets are changed.

## Safety constraints
- Never inject production credentials or bypass the production login screen.
- Do not change Firebase roots, schema, rules or stored records.
- Keep the H252 runtime check strict; diagnostic output must not turn a missing runtime into PASS.
- Test Lab production execution is deferred only when the real login screen is visible and protected modules are unavailable. Local MCP Test Lab remains mandatory and already verifies IndexedDB v3 and export behavior.

## TDD / acceptance
1. Add a contract test asserting the production gate emits the H252 script/resource diagnostic and only defers Test Lab for an actual login gate.
2. Run the focused contract test and full Node suite.
3. Run official Chrome DevTools MCP in GitHub Actions; no CLI/Playwright/direct CDP browser substitute.
4. Inspect script URL, resource timing, app shell, login state and runtime global in the production MCP evidence.
5. Fix root cause if H252 script failed to execute; use Plan 2 isolated runtime/script-loading fix, then Plan 3 cache-safe clean asset rebuild only if Plan 1 cannot explain the evidence.
6. Re-run all gates; do not claim production PASS while the runtime check fails.
