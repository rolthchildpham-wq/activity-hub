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
    version: 1, sport: 'badminton',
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
      await context.database().ref(eventPath('club-a')).set({ ...event, id: 'event-existing' });
      await context.database().ref(eventPath('club-b')).set({ ...event, id: 'event-existing' });
      await context.database().ref('activity_hub_staging/club-a/members').set({
        adminA: { role: 'admin', active: true },
        organizerA: { role: 'organizer', active: true },
        umpireA: { role: 'umpire', active: true },
        managerA: { role: 'team_manager', active: true },
        viewerA: { role: 'viewer', active: true },
        inactiveA: { role: 'admin', active: false }
      });
      await context.database().ref('activity_hub_staging/club-b/members/adminB').set({ role: 'admin', active: true });
      await context.database().ref('activity_hub_staging/userTenants/adminA').set({ 'club-a': true });
      await context.database().ref('activity_hub_staging/userTenants/adminB').set({ 'club-b': true });
    });

    const anon = env.unauthenticatedContext().database();
    const admin = env.authenticatedContext('adminA').database();
    const organizer = env.authenticatedContext('organizerA').database();
    const umpire = env.authenticatedContext('umpireA').database();
    const manager = env.authenticatedContext('managerA').database();
    const viewer = env.authenticatedContext('viewerA').database();
    const inactive = env.authenticatedContext('inactiveA').database();
    const crossTenant = env.authenticatedContext('adminB').database();

    // The tenant discovery index is readable only by its owner.
    await assertSucceeds(admin.ref('activity_hub_staging/userTenants/adminA').once('value'));
    await assertFails(admin.ref('activity_hub_staging/userTenants/adminB').once('value'));
    await assertFails(admin.ref('activity_hub_staging/userTenants').once('value'));
    // A signed-in user can fetch only their own membership row to hydrate the session.
    await assertSucceeds(admin.ref('activity_hub_staging/club-a/members/adminA').once('value'));
    await assertFails(admin.ref('activity_hub_staging/club-a/members/organizerA').once('value'));
    await assertFails(admin.ref('activity_hub_staging/club-a/members').once('value'));
    await assertFails(admin.ref('activity_hub_staging/club-b/members/adminB').once('value'));

    // Registration secrets are server-only and cannot be read or written by any client.
    for (const client of [anon, admin, organizer, umpire, manager, viewer, inactive, crossTenant]) {
      await assertFails(client.ref('activity_hub_staging/club-a/registrationSecrets').once('value'));
      await assertFails(client.ref('activity_hub_staging/club-a/registrationSecrets/event-existing/token').set('SECRET123456'));
    }
    await assertFails(admin.ref(eventPath('club-a', 'event-token-forbidden')).set({
      ...event, id: 'event-token-forbidden',
      competitionOps: { ...event.competitionOps, registrationToken: 'SECRET123456' }
    }));

    // Event data is never readable directly from RTDB. Authenticated clients
    // must use the App Check-enforced readTenantEvents callable projection.
    for (const client of [anon, admin, organizer, umpire, manager, viewer, inactive, crossTenant]) {
      await assertFails(client.ref('activity_hub_staging/club-a/events').once('value'));
    }
    await assertFails(crossTenant.ref('activity_hub_staging/club-b/events').once('value'));

    await assertSucceeds(admin.ref(eventPath('club-a', 'event-admin-created')).set({ ...event, id: 'event-admin-created' }));
    const organizerEvent = { ...event, id: 'event-organizer-created' };
    delete organizerEvent.competitionOps;
    await assertSucceeds(organizer.ref(eventPath('club-a', 'event-organizer-created')).set(organizerEvent));
    // Organizers may edit event metadata but must use trusted functions for competition operations.
    await assertSucceeds(organizer.ref(eventPath('club-a') + '/title').set('Organizer metadata update'));
    // RTDB evaluates each changed child in a parent update; a metadata-only patch remains allowed.
    await assertSucceeds(organizer.ref(eventPath('club-a')).update({ title: 'Parent metadata patch' }));
    await assertFails(organizer.ref(eventPath('club-a')).update({ competitionOps: { ...event.competitionOps, ledger: [{ id: 'forged-parent', amount: 9, type: 'income' }] } }));
    await assertFails(organizer.ref(eventPath('club-a')).set({ ...event, title: 'Organizer root overwrite' }));
    await assertFails(organizer.ref(eventPath('club-a') + '/competitionOps/ledger').set([{ id: 'forged', amount: 1, type: 'income' }]));
    await assertFails(organizer.ref(eventPath('club-a') + '/competitionOps').remove());
    await assertSucceeds(admin.ref(eventPath('club-a') + '/competitionOps/ledger').set([{ id: 'admin-entry', amount: 1, type: 'income' }]));
    for (const client of [umpire, manager, viewer, inactive, crossTenant]) {
      await assertFails(client.ref(eventPath('club-a', 'event-forbidden')).set({ ...event, id: 'event-forbidden' }));
    }
    await assertFails(admin.ref(eventPath('club-a', 'event-wrong-id')).set({ ...event, id: 'different-id' }));
    await assertFails(admin.ref(eventPath('club-a', 'event-bad-ops')).set({
      ...event, id: 'event-bad-ops', competitionOps: { ...event.competitionOps, version: 2 }
    }));

    console.log('PASS production RTDB rules: private event reads, tenant membership reads, role-based writes, inactive revocation, cross-tenant isolation and schema validation');
  } finally {
    await env.cleanup();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
