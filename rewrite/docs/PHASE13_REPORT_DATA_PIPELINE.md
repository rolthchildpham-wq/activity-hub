# Phase 13 — module report data pipeline and role-aware workflows

## Implemented in this slice
- Add a normalized report model for all seven supported modules.
- Extract standings, match results, participant outcomes, shuttle attempts and judging rubric marks from the existing Event aggregate.
- Preserve non-finisher outcomes and invalid shuttle attempts in the report data.
- Fail closed when the module-specific aggregate is not initialized.
- Keep report extraction pure and non-mutating.

## Remaining acceptance work
- Render populated PPTX files using the original report-template layouts; source assets must remain unchanged.
- Validate output files, Vietnamese typography, page overflow, table pagination and data parity.
- Audit all workspace actions for Admin/Umpire/Viewer role semantics and tenant scope.
- Verify desktop/mobile role × module matrix with official Chrome DevTools MCP.
- Run CI, full regression and Firebase Emulator authorization tests on the exact PR head.

## Safety
- No production Firebase roots, credentials, rules, data or deployment changes.
- No original report-template assets modified.
- No claim of populated PPTX output until generated artifacts are opened and checked.
