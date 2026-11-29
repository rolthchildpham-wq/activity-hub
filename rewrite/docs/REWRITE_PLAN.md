# Rewrite Plan

1. Inventory the existing application files, modules, Firebase paths, role policy, runtime loader, workflows, tests and assets.
2. Map uploaded feature catalog and HTML reference to the live module architecture and user journeys.
3. Define module boundaries and data adapters preserving IDs, data paths and schema compatibility.
4. Implement in small test-first increments with rollback-ready commits.
5. Validate rules/auth in Firebase emulator or isolated staging with positive and negative tests.
6. Run Chrome DevTools QA: responsive, console/network, interaction, performance and regression.
7. Configure CI and deployment gates; stage and promote only with verified credentials and release checks.

Modules: badminton, volleyball, football, running, shuttlecock, cooking, handmade; shared hub/navigation, activities, tournaments, schedule, results, rankings, finance/reporting and role management.

Badminton tournament lifecycle is implemented and browser-verified. Volleyball and football team competition lifecycles are implemented and browser-verified in Phase 10. Phase 11 adds running results, shuttle attempts, weighted cooking/handmade judging, standings and CSV export; CI, regression and full Chrome DevTools MCP gates PASS on PR #199.

Badminton scheduling must preserve completed matches and existing data; limits and schedule constraints are tested across the whole activity/day and each team.

Deployment and live rules changes are not authorized by this scaffold.
