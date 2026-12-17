# TOPKEY Agent Skills Catalog

These skills are vendored for repository-local GitHub Copilot/agent use under `.github/skills/`. They are documentation/workflow instructions, not executable plugins. Each source was inspected and copied from upstream. Review updates through pull requests; do not auto-run scripts from third-party skills.

| Skill | Upstream | Purpose | When required |
|---|---|---|---|
| find-skills | https://github.com/su-ron/find-skills/tree/3342b98161a9ffd6b5d1c12ac0e8637c404d3a4a | Discover and quality-check future skills | When extending agent capabilities |
| frontend-design | https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/frontend-design | Distinctive visual direction and design critique | Every UI design/redesign |
| vercel-react-best-practices | https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/react-best-practices | React/Next performance guidance (70 rules, compiled reference) | React/Next code only |
| web-design-guidelines | https://github.com/vercel-labs/agent-skills/tree/18e8440f8e9eebe072fe1617bf19af957e942a97/skills/web-design-guidelines | UI/accessibility/interaction review rules | Every UI review/release |
| webapp-testing | https://github.com/anthropics/skills/tree/c82f95bc9d46711013adb11f692bcd915f559ce0/skills/webapp-testing | Web application test planning and Playwright examples | Web testing, supplemental only |
| frontend-ui-engineering | https://github.com/addyosmani/agent-skills/tree/57d90c8b288b6d87787e6451f24af6e095ef4488/skills/frontend-ui-engineering | Component architecture, state, responsive UI and WCAG | Every frontend implementation |

## License and scope notes

- `frontend-design`: upstream includes its `LICENSE.txt`; preserve it with the skill.
- `webapp-testing`: upstream includes its `LICENSE.txt`; preserve it with the skill.
- `frontend-ui-engineering`: upstream is distributed under MIT; source revision is the repository's main branch snapshot at installation time.
- `vercel-react-best-practices`: upstream skill declares MIT.
- `web-design-guidelines`: upstream skill is a Vercel-maintained rules wrapper; retain source attribution and pinned reference snapshot.
- `find-skills`: discovery instructions from upstream; retain source attribution.

## Important TOPKEY compatibility rules

1. These skills supplement existing `AGENTS.md`, ECC, frontend-system-design, TOPKEY UI/CSS acceptance, and official Chrome DevTools MCP requirements. They never override them.
2. TOPKEY Activity Hub contains legacy/static HTML, CSS and JavaScript areas. React/Next rules apply only to code that is actually React/Next.
3. The `webapp-testing` skill mentions Playwright. It is supplemental only: TOPKEY's required real-browser acceptance remains the pinned official Chrome DevTools MCP workflow. Do not replace that workflow.
4. No skill may authorize changes to Firebase Auth, Rules, App Check, schema, roots, tournament IDs, or production records. Protected changes require the explicit owner approval specified in root `AGENTS.md`.
5. No install command is run in production CI. Skills are version-controlled repository instructions; no runtime dependency was added.


## Google Agent Skills (scope-checked upstream references)

Upstream repository: https://github.com/google/skills  
Pinned revision reviewed: `b1e44180e3f334c1df0124e1eefdba3dc6508ffd`  
License: Apache-2.0 (upstream repository).

| Upstream skill | Verified scope | TOPKEY use |
|---|---|---|
| `skills/cloud/firebase-basics/SKILL.md` | Firebase CLI installation/version, login, project selection, app config download. Explicitly excludes Firebase Hosting deploy and Firebase Auth. | Use only for those CLI setup tasks. Never cite it as the Hosting/Auth implementation guide. |
| `skills/cloud/google-cicd-deploy/SKILL.md` | One-off deployments to GCS, Cloud Run, or GKE. | Not applicable to the existing Firebase Hosting target. Do not substitute GCS/Cloud Run for Firebase Hosting. |
| `skills/cloud/google-cicd-pipeline-design/SKILL.md` | Google Cloud CI/CD architecture using Cloud Build, Developer Connect, Cloud Deploy and related GCP services. | Use only if a future task explicitly changes/designs that GCP pipeline architecture. It does not replace the current GitHub Actions + Firebase Hosting release pipeline. |

### Selection rules

- Search the Google Agent Skills catalogue for each Google-product task, then read the full matching skill and required references before acting.
- Match the skill's declared scope exactly. If no matching Google skill exists (including Firebase Hosting deployment in the reviewed catalogue), say so and use the official product documentation plus the existing TOPKEY implementation. Never force an adjacent skill.
- This is a source-reviewed skill reference, not a claim that Google's entire catalogue or a new runtime package has been installed. Do not add all Google skills or execute third-party scripts automatically.
- Apply the stop-the-line debugging protocol in root `AGENTS.md`; no skill can authorize speculative code changes or bypass TOPKEY release gates.
