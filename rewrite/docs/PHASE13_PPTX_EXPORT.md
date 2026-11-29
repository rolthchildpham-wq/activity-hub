# Phase 13 follow-up — Editable PPTX export

## Export path
- The browser loads the H112 OOXML population engine and JSZip.
- Vite serves the seven canonical module templates from `reference-assets/ppt/report-templates` in development and copies them byte-for-byte into `dist/report-templates` for production.
- The export adapter converts the normalized `EventReport` tables into the engine's legacy-neutral presentation model.
- The engine validates the original PPTX package and required nine-slide source structure, populates editable text, inserts a locally uploaded cover image when supplied, applies selected sections, appends overflow pages, and downloads a PPTX.
- Source template files are read-only; no source PPTX is rewritten.

## Module data
- Badminton: group standings and match scores.
- Volleyball / football: team standings and fixtures/results.
- Running: runner result rows, including non-finishers.
- Shuttle: every attempt, including invalid attempts.
- Cooking / handmade: rubric totals and criterion scores.

## Known export limits
- Output preserves the selected sport template's native page orientation and styling. The report studio's preview orientation, accent color, footer and uploaded logo are not yet applied to the PPTX package.
- Cover image embedding currently supports a local image data URL; arbitrary remote image URLs are preview-only.
- Uploads and report drafts are browser-session state, not cloud-persisted.
- Sections without corresponding source data remain empty or are omitted; no fabricated scores, prizes, photos or financial figures are generated.
- The PPTX remains editable because text is written into the template's OOXML text shapes.

## Safety
- No production Firebase data, rules, credentials or deployment are touched.
- Canonical templates remain unmodified.
- Export fails closed when a required module aggregate is unavailable or the template package is incompatible.
