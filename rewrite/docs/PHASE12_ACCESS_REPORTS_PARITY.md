# Phase 12 — access matrix, reporting and feature parity

## Goals
1. Complete Admin/Umpire/Viewer capability mapping and enforce permissions at service boundaries, not only in UI.
2. Audit each module route and workspace for role-correct controls, including read-only Viewer and score-only Umpire behavior.
3. Inventory every original PowerPoint report template and build module-specific report adapters without changing source assets.
4. Verify report data, Vietnamese text, pagination/layout, file integrity and consistency with source event data.
5. Complete feature-catalog traceability and Chrome DevTools MCP role × viewport regression.

## Initial capability contract
| Capability | Admin | Umpire | Viewer |
|---|---:|---:|---:|
| Read events/results/reports | Yes | Yes | Yes |
| Create/update/delete events | Yes | No | No |
| Manage participants and schedule | Yes | No | No |
| Record match/activity scores | Yes | Yes, scoped | No |
| Export reports | Yes | Pending policy confirmation | Pending policy confirmation |
| Change settings/roles | Yes | No | No |

This is the target contract for implementation and review, not a claim that all routes currently enforce it. Report export policy must be reconciled against the existing production behavior before finalizing.

## Safety
- Do not modify original files under reference-assets/ppt/report-templates/.
- Do not alter production Firebase rules, roots, credentials, data or deployment.
- Staging persistence remains fail-closed behind the Phase 8 environment/project/root guard.
- Merge only after CI, regression, Firebase Emulator and official Chrome DevTools MCP gates pass on the exact PR head.
