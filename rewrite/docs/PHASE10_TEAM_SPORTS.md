# Phase 10 — Volleyball and football competition lifecycle

## Scope
- Round-robin fixtures for even and odd team counts (bye handling)
- Volleyball best-of-five set scoring, 25-point sets and 15-point deciding fifth set (win by two)
- Football goal scoring including draws
- Immutable completed match results
- Automatic court/time assignment with court collision, daily capacity and team rest checks
- Standings with sport-aware points, score difference and tie-break ordering
- Responsive event workspace for team registration, fixtures, scheduling, results, standings and CSV export
- Event aggregate persistence through the existing EventService; demo mode remains in-memory and Firebase remains staging-gated

## Verification
- Unit tests cover fixture uniqueness, odd-team byes, score validation, fifth-set rules, result locking, football draws, volleyball 3-2 points, standings and scheduling constraints
- CI typecheck/build/unit tests and regression suite required
- Chrome DevTools MCP end-to-end checks required for both sport workspaces at desktop and mobile sizes
- No production Firebase roots, credentials, rules or data touched
