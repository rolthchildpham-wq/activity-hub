'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');

const rules = fs.readFileSync(path.join(__dirname, '..', 'database.rules.json'), 'utf8');
const projectId = 'demo-activity-hub-security';
const event = {
  id: 'event-001', title: 'Staging Cup', module: 'badminton',
  startDate: '2026-12-01', endDate: '2026-12-02', status: 'draft',
  participants: [], matches: [],
  competitionOps: {
    version: 1, sport: 'badminton', registrationToken: 'ABCD1234EFGH',
    rules: { format: 'round_robin', pointsWin: 3, pointsDraw: 1, pointsLoss: 0,
      maxMatchesPerDay: 2, minRestMinutes: 60, registrationFee: 0, publicRegistration: false },
    registrations: [], referees: [], fixtures: [], ledger: [], audit: []
  }
};

async function main() {
  const env = await initializeTestEnvironment({
    projectId, database: { rules, host: '127.0.0.1', port: 9000 }
  });
  const eventPath = (scope, id = 'event-existing') => `activity_hub_staging/${scope}/events/${id}`;
  try {
    await env.withSecurityRulesDisabled(async context => {
      await context.database().ref(eventPath('club-a')).set(event);
      await context.database().ref(eventPath('club-b')).set({ ...event, id: 'event-existing' });
    });

    const anon = env.unauthenticatedContext().database();
    const noClaims = env.authenticatedContext('no-claims').database();
    const wrongScope = env.authenticatedContext('wrong-scope', { role: 'admin', scope: 'club-b' }).database();
    const adminByScope = env.authenticatedContext('admin-a', { role: 'admin', scope: 'club-a' }).database();
    const adminByScopes = env.authenticatedContext('admin-multi', { role: 'admin', scopes: { 'club-a': true } }).database();
    const viewer = env.authenticatedContext('viewer', { role: 'viewer', scope: 'club-a' }).database();

    // The repository lists the collection, so the collection-level read grant is essential.
    await assertFails(anon.ref('activity_hub_staging/club-a/events').once('value'));
    await assertFails(noClaims.ref('activity_hub_staging/club-a/events').once('value'));
    await assertFails(wrongScope.ref('activity_hub_staging/club-a/events').once('value'));
    await assertFails(viewer.ref('activity_hub_staging/club-a/events').once('value'));
    await assertSucceeds(adminByScope.ref('activity_hub_staging/club-a/events').once('value'));
    await assertSucceeds(adminByScopes.ref('activity_hub_staging/club-a/events').once('value'));
    await assertSucceeds(adminByScope.ref(eventPath('club-a')).once('value'));
    await assertFails(wrongScope.ref(eventPath('club-a')).once('value'));

    await assertSucceeds(adminByScope.ref(eventPath('club-a', 'event-created')).set({ ...event, id: 'event-created' }));
    await assertFails(wrongScope.ref(eventPath('club-a', 'event-cross-tenant')).set({ ...event, id: 'event-cross-tenant' }));
    await assertFails(viewer.ref(eventPath('club-a', 'event-viewer-write')).set({ ...event, id: 'event-viewer-write' }));
    await assertFails(adminByScope.ref(eventPath('club-a', 'event-wrong-id')).set({ ...event, id: 'different-id' }));
    await assertFails(adminByScope.ref(eventPath('club-a', 'event-bad-ops')).set({
      ...event, id: 'event-bad-ops', competitionOps: { ...event.competitionOps, version: 2 }
    }));

    console.log('PASS production RTDB rules: collection reads, event reads/writes, custom claims, tenant isolation and competitionOps validation');
  } finally {
    await env.cleanup();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
