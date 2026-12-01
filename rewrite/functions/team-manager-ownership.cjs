'use strict';

const SCOPE = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const EVENT = /^[A-Za-z0-9_-]{1,128}$/;
const UID = /^[A-Za-z0-9_-]{1,128}$/;

function normalizeOwnershipRequest(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('INVALID_ARGUMENT');
  const scope = typeof data.scope === 'string' ? data.scope.trim() : '';
  const eventId = typeof data.eventId === 'string' ? data.eventId.trim() : '';
  const uid = typeof data.uid === 'string' ? data.uid.trim() : '';
  const registrationIds = data.registrationIds;
  if (!SCOPE.test(scope)) throw new Error('INVALID_SCOPE');
  if (!EVENT.test(eventId)) throw new Error('INVALID_EVENT');
  if (!UID.test(uid)) throw new Error('INVALID_UID');
  if (!Array.isArray(registrationIds) || registrationIds.length > 100 ||
      registrationIds.some(id => typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,128}$/.test(id)) ||
      new Set(registrationIds).size !== registrationIds.length) throw new Error('INVALID_REGISTRATION_IDS');
  return { scope, eventId, uid, registrationIds: [...registrationIds] };
}

function applyTeamManagerOwnership(tenant, request, actorUid, now = Date.now()) {
  if (!tenant || typeof tenant !== 'object') throw new Error('TENANT_NOT_FOUND');
  const caller = tenant.members?.[actorUid];
  if (caller?.active !== true || caller.role !== 'admin') throw new Error('CALLER_NOT_ACTIVE_ADMIN');
  if (request.uid === actorUid) throw new Error('SELF_ASSIGNMENT_DENIED');
  const manager = tenant.members?.[request.uid];
  if (manager?.active !== true || manager.role !== 'team_manager') throw new Error('TARGET_NOT_ACTIVE_TEAM_MANAGER');
  const event = tenant.events?.[request.eventId];
  if (!event || event.id !== request.eventId) throw new Error('EVENT_NOT_FOUND');
  const registrations = event.competitionOps?.registrations;
  if (!Array.isArray(registrations)) throw new Error('REGISTRATIONS_NOT_FOUND');
  const approved = new Set(registrations.filter(row => row?.status === 'approved').map(row => row.id));
  if (request.registrationIds.some(id => !approved.has(id))) throw new Error('REGISTRATION_NOT_APPROVED');
  const members = { ...tenant.members };
  const assignments = manager.registrationIdsByEvent && typeof manager.registrationIdsByEvent === 'object' && !Array.isArray(manager.registrationIdsByEvent) ? { ...manager.registrationIdsByEvent } : {};
  const previous = Array.isArray(assignments[request.eventId]) ? assignments[request.eventId] : [];
  const next = new Set(previous);
  for (const row of registrations) {
    if (request.registrationIds.includes(row.id)) next.add(row.id);
    else if (previous.includes(row.id)) next.delete(row.id);
  }
  assignments[request.eventId] = [...next];
  members[request.uid] = { ...manager, registrationIdsByEvent: assignments, updatedAt: now };
  const audit = { ...(tenant.audit || {}) };
  return { ...tenant, members, audit };
}

module.exports = { normalizeOwnershipRequest, applyTeamManagerOwnership };
