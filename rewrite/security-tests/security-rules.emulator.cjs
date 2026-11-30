'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

const rules = fs.readFileSync(path.join(__dirname, 'database.rules.json'), 'utf8');
const projectId = 'demo-activity-hub-security';
const event = { id: 'event-001', title: 'Staging Cup', module: 'badminton', startDate: '2026-12-01', endDate: '2026-12-02', status: 'draft', participants: [], matches: [] };

async function main() {
  const env = await initializeTestEnvironment({ projectId, database: { rules, host: '127.0.0.1', port: 9000 } });
  const pathFor = (scope, suffix = '') => `activity_hub_staging/${scope}/${suffix}`;
  try {
    await env.withSecurityRulesDisabled(async context => {
      const db = context.database();
      await db.ref(pathFor('club-a', 'members')).set({
        admin: { role: 'admin', active: true },
        organizer: { role: 'organizer', active: true },
        umpire: { role: 'umpire', active: true },
        team_manager: { role: 'team_manager', active: true },
        viewer: { role: 'viewer', active: true },
        disabled: { role: 'admin', active: false },
        invalidRole: { role: 'superuser', active: true }
      });
      await db.ref(pathFor('club-b', 'members')).set({ otherClubAdmin: { role: 'admin', active: true } });
      await db.ref(pathFor('club-a', 'events/event-existing')).set(event);
    });

    const db = uid => env.authenticatedContext(uid).database();
    const anon = env.unauthenticatedContext().database();
    const admin = db('admin');
    await assertFails(anon.ref(pathFor('club-a', 'events')).once('value'));
    await assertFails(anon.ref(pathFor('club-a', 'events/event-anon')).set(event));
    await assertFails(db('otherClubAdmin').ref(pathFor('club-a', 'events')).once('value'));
    await assertFails(db('otherClubAdmin').ref(pathFor('club-a', 'events/event-cross-tenant')).set(event));
    await assertFails(db('disabled').ref(pathFor('club-a', 'events')).once('value'));
    await assertFails(db('invalidRole').ref(pathFor('club-a', 'events')).once('value'));

    await assertSucceeds(admin.ref(pathFor('club-a', 'events')).once('value'));
    await assertSucceeds(admin.ref(pathFor('club-a', 'events/event-admin')).set({ ...event, id: 'event-admin' }));
    await assertSucceeds(admin.ref(pathFor('club-a', 'events/event-admin')).update({ title: 'Updated staging cup' }));
    await assertSucceeds(admin.ref(pathFor('club-a', 'events/event-admin')).remove());

    for (const role of ['organizer', 'umpire', 'team_manager', 'viewer']) {
      const member = db(role);
      await assertSucceeds(member.ref(pathFor('club-a', 'events')).once('value'));
      await assertFails(member.ref(pathFor('club-a', `events/event-denied-${role}`)).set({ ...event, id: `event-denied-${role}` }));
    }

    await assertFails(admin.ref(pathFor('club-a', 'members/admin')).set({ role: 'viewer', active: true }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-wrong-id')).set({ ...event, id: 'different-id' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-bad-module')).set({ ...event, id: 'event-bad-module', module: 'unknown' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-bad-status')).set({ ...event, id: 'event-bad-status', status: 'deleted' }));
    await assertFails(admin.ref(pathFor('club-a', 'events/event-no-title')).set({ ...event, id: 'event-no-title', title: '' }));
    console.log('PASS Activity Hub staging Firebase Rules: authorization and validation assertions');
  } finally { await env.cleanup(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
