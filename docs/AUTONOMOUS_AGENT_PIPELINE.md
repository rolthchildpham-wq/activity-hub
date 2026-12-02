# TOPKEY Autonomous Agent Pipeline

**Applies to:** every PR and commit in `rolthchildpham-wq/activity-hub`, including the active Rewrite backlog in Issue #236.  
**Canonical product repository:** `rolthchildpham-wq/activity-hub`.

## Mandatory execution order

1. **OpenClaude — implementation and repair**
   - Source: https://github.com/rolthchildpham-wq/openclaude
   - Run against the exact PR head in an isolated repair worktree/branch.
   - Read Issue #236, this delivery plan, feature traceability, and all failed CI/browser artifacts.
   - Implement the highest-priority incomplete backlog item or fix the root cause of a failed gate. Do not make unrelated changes.
   - Produce a concise change summary, tests run, and unresolved questions. Never merge or deploy.

2. **ECC — engineering process and code review**
   - Source: https://github.com/rolthchildpham-wq/ECC
   - Apply the repo's ECC coding, planning, TDD, review, and verification policies to the OpenClaude patch.
   - Review architecture, scope, maintainability, regression coverage, and unsafe shortcuts.
   - Any blocking finding returns to OpenClaude; do not proceed as passed.

3. **Security Audit Skill — independent security audit**
   - Source: https://github.com/rolthchildpham-wq/security-audit-skill
   - Use `skills/security-audit/SKILL.md` and its six-phase workflow for a full audit when the scope calls for it; validate `findings.json` and `coverage-ledger.json` with the repository-provided validators.
   - Preserve `confirmed`, `needs_validation`, and `rejected` distinctions. Do not downgrade severity or treat missing evidence as a pass.
   - Run target-controlled code only in the OS-enforced sandbox required by the skill. If that sandbox is unavailable, record the audit as incomplete/blocked and do not claim a clean audit.

4. **Chrome DevTools MCP — browser acceptance**
   - Official MCP source: https://github.com/ChromeDevTools/chrome-devtools-mcp
   - Run the existing `TOPKEY Chrome DevTools MCP full UI verification` workflow against the same PR head SHA.
   - Verify desktop and mobile UI, navigation, demo workflows, and the affected user journeys. Save screenshots/snapshots/logs as CI artifacts.
   - A browser workflow for a different SHA is not evidence for the current patch.

5. **Feedback loop**
   - If ECC, Security Audit Skill, or Chrome DevTools MCP fails, attach its complete findings/logs to the repair request and return to **OpenClaude step 1**.
   - Repeat all affected gates after each repair; rerun the full four-stage sequence before merge when a repair changes code.
   - Continue until every required gate passes or a precise blocker (missing credential, unavailable sandbox, external dependency, or human decision) is recorded. Never turn a blocker into a pass.

## Merge and release policy

- Merge only the exact SHA that passed the required CI, ECC, security, and Chrome DevTools MCP gates and required human review.
- Do not auto-merge or deploy from the agent job.
- Keep the single unified Rewrite product and existing P0→P4 backlog order. No parallel product rewrite or unrelated PR fragmentation.
- Update Issue #236 and `docs/AUTONOMOUS_DELIVERY_PLAN.md` with evidence links as work completes.

## Required runtime configuration

OpenClaude is an LLM coding agent, not a deterministic formatter. GitHub App credentials do not provide model inference. Before unattended OpenClaude repair can execute, configure a supported provider credential as a GitHub Actions secret (for example `OPENAI_API_KEY`, plus `OPENAI_MODEL` / `OPENAI_BASE_URL` as appropriate) and pin the intended model/provider. Never store credentials in workflow YAML, source files, logs, PR comments, or artifacts.

The current repository already contains the Chrome DevTools MCP workflow and deterministic failure-reporting workflow. This document defines their required ordering and return-to-OpenClaude policy; it does not claim that model-driven execution, ECC runtime installation, the audit sandbox, or an external MCP service is configured until their corresponding CI jobs produce evidence.
