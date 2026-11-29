# Phase 15 — Competition operations control plane

Adds a shared event-scoped workspace for all seven modules: dashboard and standings, rules configuration, QR registration link generation, registration review queue, fixture generation with rest/day caps, referee directory and assignment, live score updates and match close, finance ledger, role capability matrix, audit trail and CSV export.

State is versioned on the existing event document and written through EventService/RTDB scope. Existing Admin/Umpire/Viewer identities map to restricted operations capabilities; no new Firebase claims are minted. QR encodes the event registration URL, but public unauthenticated submission, payment gateway, realtime fan-out/websocket delivery, and server-side RTDB rules for this new property remain integration/security gates. The UI must not be described as production-complete until those are implemented and tested.

The scheduler generates round-robin fixtures or first-round elimination pairs from approved registrations and rejects insufficient slots, minimum-rest violations and per-team daily-cap violations. Sport-specific score validation remains in existing sport modules.
