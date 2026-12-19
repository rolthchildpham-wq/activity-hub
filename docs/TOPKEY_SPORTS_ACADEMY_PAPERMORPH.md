# TOPKEY Sports Academy — Papermorph Integration Specification

Status: proposal / implementation plan  
Target repository: `rolthchildpham-wq/activity-hub`  
Branch: `feature/papermorph-sports-academy`  
Product boundary: TOPKEY Activity Hub only

## 1. Goal

Create a Vietnamese-first learning library inside TOPKEY Activity Hub. Each sport module gets structured courses with illustrated explanations, narrated lesson films, interactive diagrams, quick checks, chapter practice, captions, and saved learning progress.

Papermorph is the content-authoring and static-book engine. TOPKEY remains the application shell, identity provider, authorization authority, and system of record.

## 2. Verified Papermorph capabilities and constraints

Based on the upstream README and Skill documentation (reviewed 2026-12-16):

- Produces static web books; each book is a folder that can be hosted as static files.
- Lesson chapters combine narration, timed animated diagrams/scenes, quick checks, and chapter practice.
- Shared player supports pause/step, playback speed, captions, keyboard shortcuts, and per-book progress.
- Can export chapters to 1080p MP4 with SRT subtitles and package courses as SCORM.
- Requires Python 3, uv, ffmpeg, and Playwright browser installation for authoring/check workflows.
- Narration can use Edge TTS (online) or Kokoro (local); selected optional generation steps may require paid model/API keys.
- Papermorph's built-in progress is not a Firebase integration and does not provide TOPKEY account/role authorization. Do not treat local book progress as the authoritative TOPKEY learner record.
- The upstream project says its Skill creates books; bookshelf design, bookshelf registration, and hosting are separate tasks.

Upstream:
- https://github.com/DozenTwelve/Papermorph
- https://github.com/DozenTwelve/Papermorph/blob/main/README.md
- https://github.com/DozenTwelve/Papermorph/blob/main/.claude/skills/papermorph/SKILL.md

Installation command for an authoring workspace (not a production runtime dependency):

```bash
npx skills add DozenTwelve/Papermorph --skill papermorph --agent claude-code
# or
npx skills add DozenTwelve/Papermorph --skill papermorph --agent opencode
```

Do not execute unreviewed third-party scripts in production CI. Pin and review the upstream revision before vendoring/updating the Skill. Do not add Papermorph's Python/FFmpeg/model dependencies to the Hub runtime.

## 3. TOPKEY module coverage

The current Hub routes the following sports through the shared VNext workspace using the `sport` query parameter. Academy content must use these canonical keys and must not invent parallel module IDs.

| Canonical sport key | Hub label | Course tracks |
|---|---|---|
| `badminton` | Cầu lông | Player basics; rules and scoring; umpire/referee; tournament organizer; scheduler, standings and live operations |
| `football` | Bóng đá | Player basics; laws and positions; referee; formations and tactics; organizer and match operations |
| `volleyball` | Bóng chuyền | Player basics; rotation and positions; rules and scoring; referee; tournament operations |
| `running` | Chạy bộ | Participant guide; distance/timing; race operations; safety and event organizer |
| `handmade` | DIY / Handmade | Contestant guide; judging rubric; judge workflow; exhibition/event operations |
| `shuttle` | Đá cầu | Player basics; singles/doubles/mixed rules; set scoring; referee; tournament operations |
| `cooking` | Nấu ăn | Contestant guide; food safety; preparation workflow; judging rubric; event organizer |

VLog 2026 is a separate contest product, not a sport key in the VNext sport catalog. It can receive its own learning collection later, but is not silently folded into the seven-sport scope.

## 4. Learner experience

Entry point: a future **Học viện / Academy** item in the Hub navigation. The first release should be a read-only content integration and must preserve existing Hub and sport routes.

Learner journey:
1. Open Academy from the Hub.
2. See only courses allowed by existing TOPKEY identity and sport-scope permissions.
3. Choose a sport, audience track, and chapter.
4. Read/watch the lesson in Vietnamese, with captions and playback controls.
5. Complete in-lesson checks and chapter practice.
6. Return to the course outline and see completion/progress after the TOPKEY progress adapter is implemented.

Audience tracks:
- Cơ bản: participants and new users.
- Nghiệp vụ: referees, judges, organizers, coaches, and operational staff.
- Quản trị: authorized administrators and module managers.

Do not assume that every authenticated user may see administrator training. Apply existing role and sport-scope checks server-side / in the authoritative data layer, not only by hiding links.

## 5. Lesson format

Every chapter should include:
- Learning objectives and prerequisites.
- Short narration in natural Vietnamese; Vietnamese captions/transcript.
- Original illustrations, court/field diagrams, annotated UI walkthroughs, or step-by-step animations.
- Explicit terminology and rules; distinguish official rules from TOPKEY-specific operating procedures.
- One or more quick checks during the lesson.
- Chapter practice with answer explanations and deterministic grading where possible.
- Sources, rule edition/version, reviewer, and last-reviewed date.
- Mobile-first layout, keyboard-operable controls, visible focus, and reduced-motion support.

For operational UI lessons, screenshots must come from a safe test/demo environment with synthetic records. Never include real participant data, personal emails, credentials, tokens, private Firebase paths, or production admin screens containing sensitive information.

## 6. Content accuracy and governance

- Sport rules must be checked against the current official federation/organizer rulebook before publication. Record the governing body, edition/date, source URL, and reviewer.
- TOPKEY-specific workflows must be checked against the actual current Hub implementation. Do not invent buttons, permissions, or features.
- Label each statement as one of: official sport rule, TOPKEY operating procedure, recommended practice, or illustrative example.
- Do not reproduce copyrighted textbook pages or proprietary diagrams. Write original explanations and create original diagrams; check licenses for every external image/audio asset.
- Keep source PDFs, scanned pages, extracted text, private references, and authoring credentials outside the public static output and out of Git. Publish only approved original lesson output and properly licensed assets.
- Require a subject-matter review before a course is marked published.

## 7. Technical architecture

### Authoring
Papermorph runs in a separate, controlled authoring workspace. Each course is authored and reviewed as a static book. Keep the upstream Skill and its dependencies out of the browser runtime.

### Published content
Proposed path convention (final location to be confirmed after inspecting the hosting/release workflow):

```text
topkey/academy/
  index.html                 # Academy catalogue / entry
  catalog.json               # approved course metadata
  books/
    badminton-player/
    badminton-umpire/
    football-player/
    volleyball-player/
    running-participant/
    handmade-judge/
    shuttle-player/
    cooking-contestant/
```

Each book remains self-contained as required by Papermorph. Do not copy/edit generated engine files manually; follow the upstream engine-sync procedure when authoring books.

### TOPKEY integration
- Hub owns the Academy entry and course catalogue.
- Reuse the existing Firebase Auth session and existing Hub/sport authorization contracts.
- Add a narrow content manifest/adapter; do not create a second login.
- Book progress can initially remain local as a non-authoritative convenience. The later Firebase progress adapter must be separately specified, tested against existing Rules, and explicitly approved before any schema/rules change.
- Do not write learner scores/progress to existing tournament, match, finance, roster, or audit paths.
- Any progress record should use a dedicated, reviewed data contract and least-privilege rules. No migration is part of this proposal.

## 8. Phased delivery

### Phase 0 — Safe foundation (this PR)
- Document verified capabilities, scope, architecture, constraints, and acceptance criteria.
- No product UI, Firebase, auth, rules, data, or hosting changes.

### Phase 1 — Authoring pilot
- Install/review Papermorph in an isolated authoring workspace.
- Produce one pilot book: **Cầu lông — Hướng dẫn người chơi cơ bản**.
- Start with one short chapter for approval: court layout, equipment, service, rally, and scoring overview.
- Include original court diagram, Vietnamese narration/captions, two quick checks, and one end-of-chapter practice.
- Review the generated book in Chromium and Firefox; inspect narration timing, diagram correctness, mobile layout, keyboard controls, captions, and accessibility.
- Keep the book unpublished until the owner and a sport subject-matter reviewer approve it.

### Phase 2 — Academy catalogue integration
- Add a responsive Academy catalogue and course/book launcher in the existing Hub shell.
- Preserve current Hub navigation, sport routes, login, role checks, and visual design tokens.
- Initially expose only approved static books; do not add a new account system or progress writes.

### Phase 3 — Seven-sport expansion
- Create course outlines and approved chapters for the seven canonical sport keys.
- Prioritize operationally useful tracks: player/participant, referee/judge, organizer, and administrator where applicable.
- Add course versioning and review dates.

### Phase 4 — Progress integration (separate approval)
- Propose a dedicated learner-progress contract and Firebase Rules changes only after the static Academy is accepted.
- Include data minimization, retention, export/deletion, role boundaries, abuse prevention, and rollback.
- Do not proceed without explicit product-owner approval.

## 9. Acceptance criteria

- Academy opens from the existing authenticated Hub without a second login.
- Course visibility respects existing account and sport-scope permissions.
- Existing login, logout, sport selection, public viewer routes, match IDs, tournament records, Firebase roots/schema/Rules, and production hosting configuration are unchanged.
- A published lesson loads as a static book and works on desktop, tablet, and mobile.
- Narration, captions, playback controls, quick checks, and practice work without horizontal overflow.
- Keyboard users can operate the player and all interactive checks; reduced-motion preference is respected.
- No real personal or production data is embedded in static assets.
- Rule statements have traceable sources and version/review metadata.
- Browser evidence includes screenshots, console/network findings, and Chromium + Firefox checks.
- No release/deploy until the repository's required CI, security, and official Chrome DevTools MCP production-browser gates pass on the exact commit.

## 10. Non-goals

- Replacing or rewriting any sport engine.
- Changing Firebase Auth, user roles, permission model, App Check, Firebase Rules, database schema, data roots, or production records.
- Replacing the Hub's visual design or adding an independent Academy login.
- Automatically publishing generated content without subject-matter review.
- Treating Papermorph's local progress as the authoritative learner record.
- Deploying generated books before the hosting path and security review are approved.

## 11. References

- Papermorph README: https://github.com/DozenTwelve/Papermorph/blob/main/README.md
- Papermorph Skill: https://github.com/DozenTwelve/Papermorph/blob/main/.claude/skills/papermorph/SKILL.md
- Papermorph agent/repository guidance: https://github.com/DozenTwelve/Papermorph/blob/main/AGENTS.md
- TOPKEY engineering and protected-invariant rules: `/AGENTS.md`
- TOPKEY current Hub entry: `topkey/index.html`
- TOPKEY current shared sport workspace: `topkey/sports/vnext/index.html`
