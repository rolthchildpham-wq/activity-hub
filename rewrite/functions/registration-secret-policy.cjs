'use strict';

const crypto = require('crypto');
const { applyPublicRegistration } = require('./registration-policy.cjs');

const ROLES = new Set(['admin', 'organizer']);
const TOKEN = /^[A-Z0-9]{8,32}$/;

function validTenant(tenant) {
  return tenant && typeof tenant === 'object' && !Array.isArray(tenant);
}

function applyRegistrationSecretProvision(tenant, uid, eventId, createToken = () => crypto.randomBytes(8).toString('hex').toUpperCase()) {
  if (!validTenant(tenant)) throw new Error('TENANT_NOT_FOUND');
  const member = tenant.members?.[uid];
  if (member?.active !== true || !ROLES.has(member.role)) throw new Error('TENANT_PERMISSION_REVOKED');
  const event = tenant.events?.[eventId];
  if (!event || !event.competitionOps || event.competitionOps.version !== 1) throw new Error('EVENT_NOT_FOUND');
  const secrets = tenant.registrationSecrets && typeof tenant.registrationSecrets === 'object'
    ? tenant.registrationSecrets : {};
  const legacy = event.competitionOps.registrationToken;
  const existing = secrets[eventId]?.token;
  const token = typeof existing === 'string' && TOKEN.test(existing)
    ? existing
    : typeof legacy === 'string' && TOKEN.test(legacy) ? legacy : createToken();
  if (!TOKEN.test(token)) throw new Error('INVALID_GENERATED_TOKEN');
  const nextOps = { ...event.competitionOps };
  delete nextOps.registrationToken;
  return {
    ...tenant,
    events: { ...tenant.events, [eventId]: { ...event, competitionOps: nextOps } },
    registrationSecrets: { ...secrets, [eventId]: { token, updatedAt: Date.now() } }
  };
}

function applyTenantPublicRegistration(tenant, input, metadata) {
  if (!validTenant(tenant)) throw new Error('TENANT_NOT_FOUND');
  const event = tenant.events?.[input.eventId];
  if (!event) throw new Error('EVENT_NOT_FOUND');
  const secret = tenant.registrationSecrets?.[input.eventId]?.token;
  const legacy = event.competitionOps?.registrationToken;
  const token = typeof secret === 'string' ? secret : legacy;
  if (typeof token !== 'string' || token !== input.token) throw new Error('INVALID_TOKEN');
  const nextEvent = applyPublicRegistration(event, input, metadata, token);
  const nextOps = { ...nextEvent.competitionOps };
  delete nextOps.registrationToken;
  const secrets = tenant.registrationSecrets && typeof tenant.registrationSecrets === 'object'
    ? tenant.registrationSecrets : {};
  return {
    ...tenant,
    events: { ...tenant.events, [input.eventId]: { ...nextEvent, competitionOps: nextOps } },
    registrationSecrets: {
      ...secrets,
      [input.eventId]: secrets[input.eventId] || { token, updatedAt: Date.now() }
    }
  };
}

function applyAllRegistrationSecretMigrations(tenant, uid) {
  if (!validTenant(tenant)) throw new Error('TENANT_NOT_FOUND');
  const member = tenant.members?.[uid];
  if (member?.active !== true || !ROLES.has(member.role)) throw new Error('TENANT_PERMISSION_REVOKED');
  const events = tenant.events && typeof tenant.events === 'object' && !Array.isArray(tenant.events)
    ? tenant.events : {};
  let next = tenant;
  for (const [eventId, event] of Object.entries(events)) {
    if (event?.competitionOps?.version === 1 &&
        (Object.prototype.hasOwnProperty.call(event.competitionOps, 'registrationToken') ||
         !next.registrationSecrets?.[eventId]?.token)) {
      next = applyRegistrationSecretProvision(next, uid, eventId);
    }
  }
  return next;
}

module.exports = { applyRegistrationSecretProvision, applyTenantPublicRegistration, applyAllRegistrationSecretMigrations };
