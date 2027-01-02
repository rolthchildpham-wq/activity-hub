---
name: TOPKEY Sports Hub Dark
colors:
  background: "#0B132B"
  surface: "#1C2541"
  surfaceRaised: "#243253"
  accent: "#39FF14"
  textPrimary: "#FFFFFF"
  textSecondary: "#CBD5E1"
  border: "#34415F"
typography:
  title:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
    fontSize: "28px"
    fontWeight: 700
  body:
    fontFamily: "Inter, Segoe UI, Arial, sans-serif"
    fontSize: "14px"
    fontWeight: 400
spacing:
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "32px"
rounded:
  sm: "8px"
  md: "12px"
---

# TOPKEY Sports Hub — design contract

## Visual allocation
- 60% deep navy canvas and navigation: `#0B132B`.
- 30% content surfaces and cards: `#1C2541`; use `#243253` for nested controls and table headers.
- 10% action accent: neon green `#39FF14`; use navy text on neon controls for contrast.
- Primary text is `#FFFFFF`; secondary copy is `#CBD5E1`.
- No decorative gradients, random accent colors, excessive borders, or nested card stacks.

## Interaction and hierarchy
- Each screen has one clear task heading and one primary CTA.
- Operational data, score, standings and actions outrank descriptions and decorative labels.
- Preserve all sport-specific content and existing user data. Do not change Firebase, auth, roles, sport scope, routes, tournament rules or records for visual work.
- Use inline outline SVG icons (24px, 1.5px stroke, currentColor); never replace user-entered names or data with icon mappings.
- Use 8px spacing increments, 8–12px radii, minimum 44px interactive targets and visible keyboard focus.
- Respect reduced motion. Motion is functional feedback only; avoid scroll-jacking and animation that delays sport workflows.
- Keep mobile layouts single-column where forms/tables need it, prevent horizontal page overflow, and keep primary actions visible.

## Component policy
- Reuse existing vanilla HTML/CSS/JS components. React Bits, Canvas UI and GSAP are references only unless the app adopts their runtime intentionally; do not add React/WebGL/GSAP payloads to the current vanilla Hub just for decoration.
- Motion should be rare and short. Prefer CSS transitions; use GSAP only for a verified interaction that cannot be expressed simply and accessibly.
- Design references: Google Labs DESIGN.md format; VoltAgent awesome-design-md for pattern study; UI UX Pro Max for sports dashboard heuristics; Impeccable, Taste Skill and Hallmark for anti-template critique and visual QA.
