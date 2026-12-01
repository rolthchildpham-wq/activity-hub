'use strict';

const SCOPE_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/;
const EVENT_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;
const TOKEN_PATTERN = /^[A-Z0-9]{8,32}$/;

function normalizePublicRegistration(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('INVALID_ARGUMENT');
  const scope = typeof data.scope === 'string' ? data.scope.trim() : '';
  const eventId = typeof data.eventId === 'string' ? data.eventId.trim() : '';
  const token = typeof data.token === 'string' ? data.token.trim().toUpperCase() : '';
  const kind = data.kind;
  const name = typeof data.name === 'string' ? data.name.trim().replace(/\s+/g, ' ') : '';
  const contact = typeof data.contact === 'string' ? data.contact.trim().replace(/\s+/g, ' ') : '';
  if (!SCOPE_PATTERN.test(scope)) throw new Error('INVALID_SCOPE');
  if (!EVENT_PATTERN.test(eventId)) throw new Error('INVALID_EVENT');
  if (!TOKEN_PATTERN.test(token)) throw new Error('INVALID_TOKEN');
  if (!['team', 'individual'].includes(kind)) throw new Error('INVALID_KIND');
  if (name.length < 2 || name.length > 100) throw new Error('INVALID_NAME');
  if (contact.length < 5 || contact.length > 160) throw new Error('INVALID_CONTACT');
  if (!Array.isArray(data.members) || data.members.length > 100) throw new Error('INVALID_MEMBERS');
  const members = data.members.map(value => typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : '');
  if (members.some(value => value.length < 2 || value.length > 100)) throw new Error('INVALID_MEMBER');
  const normalizedMembers = members.map(value => value.toLocaleLowerCase());
  if (new Set(normalizedMembers).size !== normalizedMembers.length) throw new Error('DUPLICATE_MEMBER');
  if (kind === 'individual' && members.length > 1) throw new Error('INDIVIDUAL_MEMBER_LIMIT');
  if (kind === 'team' && members.length < 1) throw new Error('TEAM_MEMBERS_REQUIRED');
  return { scope, eventId, token, kind, name, contact, members };
}

function applyPublicRegistration(event, input, metadata, expectedToken = event?.competitionOps?.registrationToken) {
  if (!event || typeof event !== 'object') throw new Error('EVENT_NOT_FOUND');
  if (event.status !== 'active') throw new Error('REGISTRATION_CLOSED');
  if (event.competitionOps?.rosterFrozenAt) throw new Error('ROSTER_FROZEN');
  const ops = event.competitionOps;
  if (!ops || ops.version !== 1 || ops.sport !== event.module) throw new Error('OPERATIONS_NOT_CONFIGURED');
  if (ops.rules?.publicRegistration !== true) throw new Error('PUBLIC_REGISTRATION_DISABLED');
  if (typeof expectedToken !== 'string' || expectedToken !== input.token) throw new Error('INVALID_TOKEN');
  const registrations = Array.isArray(ops.registrations) ? ops.registrations : [];
  const capacity = Number.isInteger(ops.rules?.maxRegistrations) ? ops.rules.maxRegistrations : 500;
  if (capacity < 1 || capacity > 5000) throw new Error('INVALID_REGISTRATION_CAPACITY');
  const activeRegistrations = registrations.filter(row => row && row.status !== 'rejected').length;
  if (activeRegistrations >= capacity) throw new Error('REGISTRATION_CAPACITY_REACHED');
  const nameKey = input.name.toLocaleLowerCase();
  const contactKey = input.contact.toLocaleLowerCase();
  const duplicate = registrations.some(row => row && row.status !== 'rejected' &&
    (String(row.name || '').trim().toLocaleLowerCase() === nameKey ||
     String(row.contact || '').trim().toLocaleLowerCase() === contactKey));
  if (duplicate) throw new Error('DUPLICATE_REGISTRATION');
  const registration = {
    id: metadata.id,
    code: metadata.code,
    kind: input.kind,
    name: input.name,
    contact: input.contact,
    members: input.members,
    status: 'pending',
    createdAt: metadata.createdAt
  };
  return {
    ...event,
    competitionOps: {
      ...ops,
      registrations: [registration, ...registrations],
      audit: [{
        id: metadata.id,
        at: metadata.createdAt,
        actor: 'public-registration',
        action: 'registration:submitted',
        target: registration.code
      }, ...(Array.isArray(ops.audit) ? ops.audit : [])].slice(0, 500)
    }
  };
}

module.exports = { normalizePublicRegistration, applyPublicRegistration };
