# Rewrite Plan

1. Inventory the existing application files, modules, Firebase paths, role policy, runtime loader, workflows, tests and assets.
2. Map the uploaded feature catalog and HTML/PPT references to the live module architecture and user journeys.
3. Define module boundaries and data adapters preserving IDs, data paths and schema compatibility.
4. Implement in small test-first increments with rollback-ready commits.
5. Validate rules/auth in Firebase Emulator or isolated staging with positive and negative tests.
6. Run Chrome DevTools QA: responsive, console/network, interaction, performance and regression.
7. Configure CI and deployment gates; stage and promote only with verified credentials and release checks.

## Verified implementation
- Phase 7: isolated staging Firebase Security Rules and Emulator authorization matrix.
- Phase 8: fail-closed staging-only Firebase event persistence guard.
- Phase 9: badminton tournament lifecycle and responsive workspace; CI, regression and browser gates PASS.
- Phase 10: volleyball and football lifecycle workspaces; CI, regression and browser gates PASS.
- Phase 11: running, shuttle, cooking and handmade lifecycle workspaces; CI, regression and browser gates PASS.

## Phase 12 — active
- Complete role capability matrix and service-level authorization tests.
- Audit UI affordances and backend enforcement for Admin, Umpire and Viewer across every route/module.
- Inventory report templates without modifying originals; implement template-backed report adapters and verify output fidelity.
- Complete feature-catalog traceability, regression and desktop/mobile role matrix.
- Keep production Firebase changes and promotion out of scope absent explicit approval.

Modules: badminton, volleyball, football, running, shuttlecock, cooking, handmade; shared hub/navigation, activities, tournaments, schedule, results, rankings, finance/reporting and role management.

Deployment and live rules changes are not authorized by this scaffold.
