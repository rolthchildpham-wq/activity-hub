# TOPKEY Activity Hub Rewrite

Safe rewrite work is isolated under this folder and branch `rewrite/activity-hub-vnext`; existing application files and production Firebase rules remain untouched. This scaffold is not yet the finished rewrite.

## Safety
- Existing live Firebase schema and identity remain source of truth.
- Never seed/reset production.
- Access enforcement must be rules/backend-backed, not UI-only.
- Stage and regression test before production promotion.

## UI prototype
`index.html`, `styles.css`, `app.js` are a standalone in-memory UI prototype. No Firebase writes, authentication or real permissions are implemented in this prototype.