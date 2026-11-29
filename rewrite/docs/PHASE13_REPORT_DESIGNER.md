# Phase 13 — Report Designer UX and configuration foundation

## UI direction
Use a responsive 3-column/stacked editor: left configuration panel, central 16:9 live preview, right/bottom page strip. On mobile stack configuration and preview; page strip horizontal-scroll.

## Customizable controls
- Tick pages/sections on or off (cover, overview, event photos, results, standings, schedule, judge rubric, comments/conclusion, appendix).
- Editable report title, event subtitle, organizer, footer; upload/replace cover image and logo; theme accent; portrait/landscape.
- Preview and eventual export should apply selection consistently. Do not silently omit mandatory source-data sections without an explicit disabled state.
- Seven modules have module-specific default page selections; cooking/handmade prioritize judging, running/shuttle prioritize performance and rank, team sports prioritize fixtures and standings.

## Report visual design
- Editorial/annual-report feel; whitespace, clear hierarchy, restrained green accent with editable accent color.
- Cover: title, event name/date, hero photo, organizer/logo.
- Overview: event summary and compact KPI cards.
- Results: module-specific tables/charts, meaningful pagination.
- Photo page: user-selected photos and captions; never fabricate photos.
- Footer: event name, page numbering and optional organization.

This phase implements configuration data model, validation and tests. Full PPTX population/export, image upload storage, preview rendering and fidelity review remain follow-on work; original PPTX assets must remain untouched.
