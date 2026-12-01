'use strict';

const VALID_ROLES = new Set(['admin', 'organizer', 'umpire', 'team_manager', 'viewer']);

function projectTenantMembers(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return [];
  return Object.entries(value)
    .filter(([uid, member]) =>
      /^[A-Za-z0-9_-]{1,128}$/.test(uid) &&
      member && typeof member === 'object' && !Array.isArray(member) &&
      VALID_ROLES.has(member.role) && typeof member.active === 'boolean'
    )
    .map(([uid, member]) => ({
      uid,
      role: member.role,
      active: member.active,
      updatedAt: Number.isFinite(member.updatedAt) ? member.updatedAt : null
    }))
    .sort((a, b) => a.uid.localeCompare(b.uid));
}

module.exports = { projectTenantMembers };
