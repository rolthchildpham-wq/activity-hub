# Independent rewrite implementation notes

**Principles:** domain-driven modular slices; tests for rules; policy checks separate from UI; persistence via injected repository; no import from legacy. Firebase emulator test-first, production read-only until explicit release gate. Existing report templates are treated as source assets and copied—not modified—only after inventory.

## Build order
- Platform shell, router, typed domains, auth boundary, scopes and repository contract
- Activity registry and CRUD lifecycle
- Tournament entities and participant registration
- Badminton rules, score UI, schedule constraints and A/B standings
- Volleyball set scoring; football score domain
- Running result/time and participant; shuttle result; cooking/handmade rubric scoring
- Report renderer/template adapters
- QA matrix, security and deployment gate

## Scope caveat
The initial scaffold does not yet implement full feature parity. Module buttons are shell placeholders. Rules and policy tests are first slice, not production verification.