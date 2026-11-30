'use strict';

function applyTenantEventMutation(tenant, uid, eventId, authorize, mutate) {
  if (!tenant || typeof tenant !== 'object' || Array.isArray(tenant)) throw new Error('TENANT_NOT_FOUND');
  const member = tenant.members && tenant.members[uid];
  if (!authorize(member)) throw new Error('TENANT_PERMISSION_REVOKED');
  const events = tenant.events && typeof tenant.events === 'object' && !Array.isArray(tenant.events)
    ? tenant.events : {};
  const nextEvent = mutate(events[eventId]);
  return { ...tenant, events: { ...events, [eventId]: nextEvent } };
}

module.exports = { applyTenantEventMutation };
