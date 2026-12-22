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


## Agency Agents (pinned upstream roster)

- Upstream: https://github.com/msitarzewski/agency-agents
- Immutable upstream revision: `b279797b8f4427a466657b6e051cc329c1374a5b`
- License: MIT; copy of upstream `LICENSE` is at `.github/agency-agents/LICENSE`.
- Selected, reviewed role profiles are vendored under `.github/agency-agents/`; see its `README.md` and `manifest.json` for mapping and per-file upstream blob SHAs.
- Profiles are prompt/reference documents, not installed runtime plugins. No third-party installer or embedded shell script is run in CI.
