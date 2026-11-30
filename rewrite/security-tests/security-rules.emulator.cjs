'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

const rules = fs.readFileSync(path.join(__dirname, 'database.rules.json'), 'utf8');
const projectId = 'demo-activity-hub-security';
const ops = {
  version: 1, sport: 'badminton', registrationToken: 'ABCD1234EFGH',
  rules: { format: 'round_robin', pointsWin: 3, pointsDraw: 1, pointsLoss: 0, maxMatchesPerDay: 2, minRestMinutes: 60, registrationFee: 0, publicRegistration: false },
  registrations: [], referees: [], fixtures: [], ledger: [], audit: []
};
const event = { id: 'event-001', title: 'Staging Cup', module: 'badminton', startDate: '2026-12-01', endDate: '2026-12-02', status: 'draft', participants: [], matches: [], competitionOps: ops };

async function main() {
  const env = await initializeTestEnvironment({ projectId, database: { rules, host: '127.0.0.1', port: 9000 } });
  const pathFor = (scope, suffix = '') => `activity_hub_staging/${scope}/${suffix}`;
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.database();
      await db.ref(pathFor('club-a', 'members')).set({
        admin: { role: 'admin', active: true }, organizer: { role: 'organizer', active: true },
        umpire: { role: 'umpire', active: true }, team_manager: { role: 'team_manager', active: true },
        viewer: { role: 'viewer', active: true }, disabled: { role: 'admin', active: false }
      });
      await db.ref(pathFor('club-b', 'members')).set({ otherClubAdmin: { role: 'admin', active: true } });
      await db.ref(pathFor('club-a', 'events/event-existing')).set(event);
    });
    const anon = env.unauthenticatedContext().database();
    const admin = env.authenticatedContext('admin').database();
    const organizer = env.authenticatedContext('organizer').database();
    const umpire = env.authenticatedContext('umpire').database();
    const manager = env.authenticatedContext('team_manager').database();
    const viewer = env.authenticatedContext('viewer').database();
    const disabled = env.authenticatedContext('disabled').database();
    const outsider = env.authenticatedContext('otherClubAdmin').database();

    await assertFails(anon.ref(pathFor('club-a', 'events')).once('value'));
    await assertFails(anon.ref(pathFor('club-a', 'events/event-anon')).set(event));
    await assertFails(outsider.ref(pathFor('club-a', 'events')).once('value'));
    await assertFails(outsider.ref(pathFor('club-a', 'events/event-cross-tenant')).set({ ...event, id: 'event-cross-tenant' }));
    await assertFails(disabled.ref(pathFor('club-a', 'events')).once('value'));

    for (const db of [admin, organizer, umpire, manager, viewer]) await assertSucceeds(db.ref(pathFor('club-a', 'events')).once('value'));
    await assertSucceeds(admin.ref(pathFor('club-a', 'events/event-admin')).set({ ...event, id: 'event-admin' }));
    await assertSucceeds(admin.ref(pathFor('club-a', 'events/event-admin')).update({ title: 'Updated staging cup' }));
    await assertSucceeds(admin.ref(pathFor('club-a', 'events/event-admin')).remove());
    for (const [db, uid] of [[organizer, 'organizer'], [umpire, 'umpire'], [manager, 'team_manager'], [viewer, 'viewer']]) {
      await assertFails(db.ref(pathFor('club-a', `events/event-${uid}`)).set({ ...event, id: `event-${uid}` }));
    }

    await assertFails(admin.ref(pathFor('club-a', 'members/admin')).set({ role: 'viewer', active: true }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-wrong-id')).set({ ...event, id: 'different-id' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-bad-module')).set({ ...event, id: 'event-bad-module', module: 'unknown' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-bad-status')).set({ ...event, id: 'event-bad-status', status: 'deleted' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-no-title')).set({ ...event, id: 'event-no-title', title: '' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-bad-ops')).set({ ...event, id: 'event-bad-ops', competitionOps: { ...ops, version: 2 } }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-sport-mismatch')).set({ ...event, id: 'event-sport-mismatch', competitionOps: { ...ops, sport: 'football' } }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-token-short')).set({ ...event, id: 'event-token-short', competitionOps: { ...ops, registrationToken: 'short' } }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-bad-format')).set({ ...event, id: 'event-bad-format', competitionOps: { ...ops, rules: { ...ops.rules, format: 'unknown' } } }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-missing-rules')).set({ ...event, id: 'event-missing-rules', competitionOps: { ...ops, rules: { format: 'round_robin' } } }));

    console.log('PASS Activity Hub staging Firebase Rules: membership, tenant isolation, admin-only writes, event schema and competitionOps validation');
  } finally { await env.cleanup(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
