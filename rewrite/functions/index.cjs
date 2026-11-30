'use strict';

const { initializeApp, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { normalizeMembershipRequest, canManageScope, applyMembershipChange } = require('./membership-policy.cjs');
const { normalizePublicRegistration, applyPublicRegistration } = require('./registration-policy.cjs');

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


exports.submitPublicRegistration = onCall({ enforceAppCheck: true, timeoutSeconds: 20, memory: '256MiB' }, async request => {
  let input;
  try {
    input = normalizePublicRegistration(request.data);
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message);
  }

  const eventRef = getDatabase().ref(`activity_hub_staging/${input.scope}/events/${input.eventId}`);
  const metadata = {
    id: require('crypto').randomUUID(),
    code: 'REG-' + require('crypto').randomBytes(4).toString('hex').toUpperCase(),
    createdAt: new Date().toISOString()
  };
  let policyError = null;
  const transaction = await eventRef.transaction(current => {
    try {
      policyError = null;
      return applyPublicRegistration(current, input, metadata);
    } catch (error) {
      policyError = error;
      return;
    }
  }, undefined, false);

  if (!transaction.committed) {
    const code = policyError?.message || 'REGISTRATION_CONFLICT';
    const messages = {
      EVENT_NOT_FOUND: ['not-found', 'Không tìm thấy giải.'],
      REGISTRATION_CLOSED: ['failed-precondition', 'Giải chưa mở hoặc đã đóng đăng ký.'],
      OPERATIONS_NOT_CONFIGURED: ['failed-precondition', 'Giải chưa cấu hình đăng ký.'],
      PUBLIC_REGISTRATION_DISABLED: ['permission-denied', 'Giải không nhận đăng ký công khai.'],
      INVALID_TOKEN: ['permission-denied', 'Mã đăng ký không hợp lệ.'],
      DUPLICATE_REGISTRATION: ['already-exists', 'Tên đội/VĐV hoặc liên hệ đã đăng ký.']
    };
    const [status, message] = messages[code] || ['aborted', 'Dữ liệu vừa thay đổi; vui lòng thử lại.'];
    throw new HttpsError(status, message);
  }

  return { ok: true, registrationId: metadata.id, registrationCode: metadata.code, status: 'pending' };
});
