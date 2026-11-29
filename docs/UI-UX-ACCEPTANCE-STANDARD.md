# TOPKEY Sports Hub — UI/UX Acceptance Standard

**Status:** Mandatory acceptance criteria  
**Scope:** Dashboard, Activity List / Schedule, Create / Edit Forms, Responsive Mobile  
**Owner:** TOPKEY Activity Hub  
**Last updated:** 2026-11-29  
**Tracking:** https://github.com/rolthchildpham-wq/activity-hub/issues/181

This standard defines the minimum product quality gate. A page is not accepted because it merely renders or passes a screenshot check: its states, controls, data feedback, permissions, keyboard use, and responsive behavior must work.

## 1. Dashboard

- [ ] Visual hierarchy distinguishes primary KPIs, secondary metrics, active activities, upcoming alerts, recent schedule, and shortcuts.
- [ ] KPI values align consistently and use clear type scale/weight.
- [ ] Spacing balances information density and breathing room; no overloaded dashboard or disconnected blank regions.
- [ ] Shared design tokens control color, typography, borders, elevation, spacing, and radii.
- [ ] Depth is subtle and purposeful; avoid excessive blur, flat generic layouts, and low-contrast surfaces.
- [ ] Loading and synchronization states are visible and non-blocking where appropriate.
- [ ] Last-updated timestamp is visible for relevant data.
- [ ] Sync/network errors are actionable and do not silently leave stale data looking current.
- [ ] Empty states explain why there is no data and provide a relevant next action.
- [ ] Filter changes provide immediate feedback and preserve valid user context.

## 2. Activity List / Schedule

- [ ] Upcoming, in-progress, completed, and overdue states use consistent color + text label + icon; color is never the only signal.
- [ ] Each row/card prioritizes activity name, date/time and location, responsible unit/team, then status.
- [ ] Search is visible and filters by meaningful activity fields.
- [ ] Filters support date/time, status, and responsible unit/team.
- [ ] Filters apply immediately, expose active filter state, provide clear-all, and show result count.
- [ ] No-result state explains how to clear or change filters.
- [ ] Row/card actions have clear labels and adequate separation/touch targets.
- [ ] Destructive or consequential actions require confirmation and report success/failure.
- [ ] Hover, active, disabled, and keyboard focus states are distinct.

## 3. Create / Edit Forms

- [ ] Fields are grouped into general information, schedule, people/responsible unit, and notes/status.
- [ ] Every field has a persistent visible label; placeholder is supplementary only.
- [ ] Vietnamese labels, helper text, validation messages, and date/time formats render correctly.
- [ ] Required and optional fields are explicitly distinguished.
- [ ] Validation is shown next to the relevant field with a specific correction message.
- [ ] Invalid submission preserves all entered values and focuses the first invalid field.
- [ ] Save prevents duplicate submission while pending and exposes loading/success/error feedback.
- [ ] Cancel/back behavior protects unsaved input where appropriate.
- [ ] All controls are keyboard-operable with visible focus.
- [ ] Field height, spacing, and grouping support accurate use on touch screens.

## 4. Responsive / Mobile

Required viewport matrix:
- [ ] Phone: 390 × 844
- [ ] Tablet portrait: 768 × 1024
- [ ] Tablet/small desktop: 1024 × 768
- [ ] Desktop: 1440 × 1000

Requirements:
- [ ] No unintended page-level horizontal overflow; intentional table scrolling is confined to its table container.
- [ ] Cards and controls reflow without clipping, overlap, truncation of essential labels, or lost actions.
- [ ] Phone uses a readable single-column layout; tablet uses an appropriate two-column layout; desktop uses available width efficiently.
- [ ] Primary interactive targets are at least 44 × 44 CSS px where practical, with safe spacing.
- [ ] Normal text contrast is at least 4.5:1; large text and essential UI boundaries/states meet 3:1.
- [ ] Navigation and actions do not depend on hover and remain discoverable on touch devices.
- [ ] Keyboard focus-visible, logical tab order, semantic labels, and reduced-motion preferences are supported.
- [ ] Safe-area insets are respected for fixed mobile navigation/actions.
- [ ] Loading, empty, error, validation, and success states are checked at phone width.

## 5. Verification protocol

- Use the official `ChromeDevTools/chrome-devtools-mcp` repository, pinned to an immutable commit; install dependencies and build the MCP server from that checkout.
- Connect through an MCP client. All Chrome navigation, snapshots, screenshots, viewport changes, script evaluation, and UI interaction must go through MCP tools; do not use direct Chrome-control CLI commands.
- Run real interaction checks at all four viewports, including dashboard data states, activity search/filter/sort, create/edit/validation, keyboard navigation, touch targets, contrast, overflow, and loading/empty/error states.
- Collect all failures in one audit pass before fixing; do not stop at the first failure.
- Use fallback sequence: (1) direct root-cause fix; (2) isolate CSS/component regression; (3) clean rebuild of affected assets/fixtures. Rerun the complete relevant matrix after each applied fix.
- Preserve Firebase roots/schema, business records, auth/session, roles/permissions, and tournament IDs. No schema/data migration without evidence, rollback plan, and explicit approval.
- Attach screenshots, DOM snapshots, console/network findings, test output, and tested commit SHA to the PR.

## 6. Release gate

A change is **PASS** only when all required checks pass, all critical interactions work, no important content/action is missing at any required viewport, accessibility checks meet the thresholds above, and evidence is attached. No merge or production deployment while any mandatory gate is failing or unverified.
