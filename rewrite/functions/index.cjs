'use strict';

const { initializeApp, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { normalizeMembershipRequest, canManageScope, applyMembershipChange } = require('./membership-policy.cjs');

if (!getApps().length) initializeApp();

exports.setTenantMember = onCall({ enforceAppCheck: true, timeoutSeconds: 20, memory: '256MiB' }, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  let input;
  try {
    input = normalizeMembershipRequest(request.data);
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message);
  }

  const db = getDatabase();
  const membersRef = db.ref(`activity_hub_staging/${input.scope}/members`);
  const callerRef = membersRef.child(request.auth.uid);
  const [callerSnapshot] = await Promise.all([callerRef.get()]);
  if (!canManageScope(request.auth.token, input.scope, callerSnapshot.val())) {
    throw new HttpsError('permission-denied', 'Tenant admin permission required');
  }

  const targetRef = membersRef.child(input.uid);
  const transaction = await membersRef.transaction(current => {
    try {
      return applyMembershipChange(current, input, request.auth.uid);
    } catch {
      return; // Abort without changing membership.
    }
  }, undefined, false);

  if (!transaction.committed) {
    const latest = await membersRef.get();
    const target = latest.child(input.uid).val();
    if (input.uid === request.auth.uid) throw new HttpsError('permission-denied', 'Self membership changes are forbidden');
    if (target?.active === true && target?.role === 'admin' &&
        Object.entries(latest.val() || {}).filter(([uid, member]) => uid !== input.uid && member?.active === true && member?.role === 'admin').length === 0) {
      throw new HttpsError('failed-precondition', 'A tenant must retain at least one active admin');
    }
    throw new HttpsError('aborted', 'Membership changed concurrently; retry the operation');
  }

  const after = transaction.snapshot.child(input.uid).val();
  await db.ref(`activity_hub_staging/${input.scope}/audit`).push({
    action: 'tenant_member_upsert',
    actorUid: request.auth.uid,
    targetUid: input.uid,
    role: after.role,
    active: after.active,
    createdAt: Date.now()
  });
  return { ok: true, uid: input.uid, role: after.role, active: after.active };
});
