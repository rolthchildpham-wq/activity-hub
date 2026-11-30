'use strict';

const ROLES = new Set(['admin', 'organizer', 'umpire', 'team_manager', 'viewer']);
const SCOPE_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/;
const UID_PATTERN = /^[A-Za-z0-9_-]{1,128}$/;

function normalizeMembershipRequest(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('INVALID_ARGUMENT');
  const scope = typeof data.scope === 'string' ? data.scope.trim() : '';
  const uid = typeof data.uid === 'string' ? data.uid.trim() : '';
  const role = typeof data.role === 'string' ? data.role.trim() : '';
  if (!SCOPE_PATTERN.test(scope)) throw new Error('INVALID_SCOPE');
  if (!UID_PATTERN.test(uid)) throw new Error('INVALID_UID');
  if (!ROLES.has(role)) throw new Error('INVALID_ROLE');
  if (typeof data.active !== 'boolean') throw new Error('INVALID_ACTIVE');
  return { scope, uid, role, active: data.active };
}

function canManageScope(claims, scope, callerMembership) {
  if (!claims || claims.role !== 'admin') return false;
  const claimScopes = Array.isArray(claims.scopes) ? claims.scopes : [];
  const hasClaimScope = claims.scope === scope || claimScopes.includes(scope) || claimScopes.includes('*');
  return hasClaimScope && callerMembership?.active === true && callerMembership?.role === 'admin';
}

function applyMembershipChange(current, request, callerUid) {
  const members = current && typeof current === 'object' && !Array.isArray(current) ? { ...current } : {};
  if (request.uid === callerUid) throw new Error('SELF_MEMBERSHIP_CHANGE_DENIED');
  const existing = members[request.uid];
  if (request.role === 'admin' && existing?.role !== 'admin') {
    // Granting admin is allowed only to an already-authorized tenant admin.
  }
  const wasActiveAdmin = existing?.active === true && existing?.role === 'admin';
  const removesAdmin = wasActiveAdmin && (!request.active || request.role !== 'admin');
  if (removesAdmin) {
    const remainingAdmins = Object.entries(members).filter(([uid, member]) =>
      uid !== request.uid && member?.active === true && member?.role === 'admin'
    ).length;
    if (remainingAdmins === 0) throw new Error('LAST_ACTIVE_ADMIN');
  }
  members[request.uid] = { role: request.role, active: request.active, updatedAt: Date.now() };
  return members;
}

module.exports = { ROLES, normalizeMembershipRequest, canManageScope, applyMembershipChange };
