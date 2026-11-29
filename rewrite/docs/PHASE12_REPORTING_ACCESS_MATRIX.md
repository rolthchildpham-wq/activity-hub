# Phase 12 — Report template registry and role/scope matrix

## Scope
- Register the seven preserved PowerPoint report templates by Activity Hub module.
- Resolve a stable template descriptor (module, Vietnamese title, PPTX format and repository source path).
- Verify in tests that every registered template asset exists and the canonical shuttle template is selected.
- Make role permissions explicit and queryable for a tenant/event scope.
- Expand the access matrix tests for Admin, Umpire and Viewer, including cross-scope denial.
- Correct Phase 11 evidence and roadmap status after PR #199 completed all pre-merge gates.

## Access matrix
| Permission | Admin | Umpire | Viewer |
|---|---:|---:|---:|
| event.read | Yes, scoped | Yes, scoped | Yes, scoped |
| event.write | Yes, scoped | No | No |
| score.write | Yes, scoped | Yes, scoped | No |
| settings.write | Yes, scoped | No | No |
| report.export | Yes, scoped | No | No |

An actor must also hold the requested scope or the explicit wildcard scope. This application policy is not a replacement for Firebase RTDB Security Rules.

## Report template registry
The registry maps badminton, volleyball, football, running, shuttle, cooking and handmade to the original files in `reference-assets/ppt/report-templates/`. The original PPTX files are not modified.

## Verification boundary
This phase registers and validates template selection; it does not yet render populated PowerPoint reports or upload them to Firebase. CSV export remains the implemented data export. Production Firebase rules, credentials, data and deployment are unchanged.

## Required gates
- Vitest: template-to-asset existence, registry immutability, role × permission × scope matrix.
- TypeScript and production build.
- Full regression suite including Firebase Emulator authorization tests.
- Official Chrome DevTools MCP desktop/mobile regression gates on the exact PR head.
