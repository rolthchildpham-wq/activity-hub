'use strict';

// One-time staging-only backfill for the protected per-user tenant discovery index.
// Run with Application Default Credentials for the dedicated staging Firebase project.
// Dry-run by default; pass --apply only after reviewing the printed counts.
const { initializeApp, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');

const scopes = (process.env.ACTIVITY_HUB_TENANT_SCOPES || '')
  .split(',')
  .map(value => value.trim())
  .filter(Boolean);
const validScope = value => /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(value);

async function main() {
  if (!process.env.FIREBASE_DATABASE_URL) {
    throw new Error('FIREBASE_DATABASE_URL must point to the dedicated staging database');
  }
  if (!scopes.length || scopes.some(scope => !validScope(scope)) || new Set(scopes).size !== scopes.length) {
    throw new Error('Set ACTIVITY_HUB_TENANT_SCOPES to the complete comma-separated staging tenant list');
  }
  if (!getApps().length) initializeApp({ databaseURL: process.env.FIREBASE_DATABASE_URL });
  const db = getDatabase();
  const updates = {};
  let activeCount = 0;
  for (const scope of scopes) {
    const snapshot = await db.ref(`activity_hub_staging/${scope}/members`).get();
    const members = snapshot.val() || {};
    for (const [uid, member] of Object.entries(members)) {
      if (!/^[A-Za-z0-9_-]{1,128}$/.test(uid)) continue;
      if (member?.active === true && ['admin', 'organizer', 'umpire', 'team_manager', 'viewer'].includes(member.role)) {
        updates[`activity_hub_staging/userTenants/${uid}/${scope}`] = true;
        activeCount++;
      } else {
        updates[`activity_hub_staging/userTenants/${uid}/${scope}`] = null;
      }
    }
  }
  console.log(JSON.stringify({ mode: process.argv.includes('--apply') ? 'apply' : 'dry-run', scopes, activeMemberships: activeCount, indexPaths: Object.keys(updates).length }, null, 2));
  if (process.argv.includes('--apply') && Object.keys(updates).length) {
    await db.ref().update(updates);
    console.log('Tenant index backfill completed.');
  } else {
    console.log('No writes performed. Review scope list and rerun with --apply to write.');
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
