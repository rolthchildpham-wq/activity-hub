# TOPKEY UI design quality gate

## Upstream design skill

Use **Taste Skill – design-taste-frontend** as the UI design/review method:
- Repository: https://github.com/Leonxlnx/taste-skill
- Skill: `skills/taste-skill/SKILL.md`
- Pinned upstream revision: `952435f63acece7d2fcb4b4d3c1786c1c43603e0`
- License: MIT (verify upstream license before copying bundled assets)

Taste Skill is a design reference and working method, not permission to replace TOPKEY's product architecture or blindly apply marketing-site layouts. Read its current skill instructions and the relevant references before each substantial UI redesign.

## TOPKEY-specific design constraints

1. Preserve the established dark navy Hub identity. Do not replace it with a new palette or light theme unless the product owner explicitly requests that.
2. Treat TOPKEY as a dense, multi-workspace management application, not a marketing landing page. Do not impose "one section per screen", oversized hero sections, decorative scroll scenes, or photography quotas on authenticated workspaces.
3. Improve visual hierarchy, typography, spacing, alignment, contrast, navigation, table density, forms, empty/loading/error states, and responsive behavior without removing product capabilities.
4. Reuse existing components, tokens, routes, auth flows, data contracts, permissions, and workspace behavior. Avoid duplicate CSS overrides and avoid global selectors that unintentionally restyle unrelated workspaces.
5. Prefer scoped design tokens and component-level styles. Keep focus-visible states, keyboard navigation, reduced-motion support, semantic controls, and readable contrast.
6. Do not add external scripts, remote fonts, image hosts, analytics, or runtime dependencies without security review. Do not weaken CSP, Firebase Rules, auth, authorization, CSRF protections, or security headers to make UI tests pass.
7. Keep user data and operational content intact. Never replace real workspace functionality with static mock dashboards or decorative placeholders.

## Required workflow for every UI/CSS change

### Taste Skill review
- Inspect the current Hub and representative workspace screens before proposing a design direction.
- Record the design system: color roles, typography scale, spacing rhythm, radii, borders/elevation, interaction states, and responsive breakpoints.
- Identify concrete defects with screenshots/evidence; propose a coherent system rather than isolated CSS patches.
- Apply changes incrementally and keep the navy theme.

### ECC engineering review
- Review affected components, shared styles, route dependencies, state/data flows, and existing tests.
- Check for CSS leakage, duplicated rules, dead styles, brittle selectors, regressions, and unnecessary dependencies.
- Run relevant unit, integration, and regression tests. Do not hide or skip failing tests.

### Security audit
- Review any changed HTML/JS/CSS for unsafe DOM injection, unsafe URL handling, exposed secrets, external resources, CSP implications, auth/permission regressions, and changes to Firebase Rules/security headers.
- UI changes must not change authorization decisions or expose private workspace data.

### Chrome DevTools MCP acceptance
Capture and inspect the Hub plus representative workspace screens at 1440, 1024, 768, and 390 CSS pixels.
Verify:
- computed navy theme and token consistency;
- no horizontal overflow, clipped controls, overlapping text, or inaccessible navigation;
- working menus, dialogs, tabs, forms, tables, and workspace actions;
- keyboard/focus behavior and reduced-motion behavior;
- no uncaught console exceptions, failed first-party requests, or unexpected 404s;
- screenshots/evidence for before/after and each responsive viewport.

## Release gate

A UI change is accepted only when Taste Skill review, ECC regression, Security Audit, and Chrome DevTools MCP checks all pass. Report any skipped check explicitly. Do not merge or deploy on a failed or unverified gate.
