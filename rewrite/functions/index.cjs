'use strict';

const { initializeApp, getApps } = require('firebase-admin/app');
const { getDatabase } = require('firebase-admin/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { normalizeMembershipRequest, canManageScope, applyMembershipChange } = require('./membership-policy.cjs');
const { applyTenantEventMutation } = require('./tenant-event-transaction.cjs');
const { normalizePublicRegistration } = require('./registration-policy.cjs');
const { applyRegistrationSecretProvision, applyTenantPublicRegistration, applyAllRegistrationSecretMigrations } = require('./registration-secret-policy.cjs');
const { rateLimitKey, applyRateLimit } = require('./registration-rate-limit.cjs');
const { collectExpiredRateLimitEntries } = require('./registration-rate-limit-cleanup.cjs');
const { normalizeOwnershipRequest, applyTeamManagerOwnership } = require('./team-manager-ownership.cjs');
const { projectTenantMembers } = require('./tenant-member-projection.cjs');

if (!getApps().length) initializeApp();

exports.readTenantEvents = require('./read-tenant-events.cjs').readTenantEvents;

// Rate-limit records are not automatically expired by Realtime Database.
// Remove expired hashed-IP counters daily; process bounded batches to avoid
// an unbounded fan-out of writes from a single scheduled invocation.
exports.cleanupRegistrationRateLimits = onSchedule('every 24 hours', async () => {
  const root = getDatabase().ref('activity_hub_staging/registrationRateLimits');
  const snapshot = await root.get();
  const expired = collectExpiredRateLimitEntries(snapshot.val());
  for (let offset = 0; offset < expired.length; offset += 200) {
    const batch = expired.slice(offset, offset + 200);
    await Promise.all(batch.map(({ scope, eventId, clientKey }) =>
      root.child(scope).child(eventId).child(clientKey).remove()
    ));
  }
  return { removed: expired.length };
});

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

  const transaction = await membersRef.transaction(current => {
    try {
      const currentCaller = current && current[request.auth.uid];
      if (!canManageScope(null, input.scope, currentCaller)) throw new Error('CALLER_NOT_ACTIVE_ADMIN');
      return applyMembershipChange(current, input, request.auth.uid);
    } catch {
      return; // Abort without changing membership.
    }
  }, undefined, false);

  if (!transaction.committed) {
    const latest = await membersRef.get();
    const latestCaller = latest.child(request.auth.uid).val();
    if (!canManageScope(null, input.scope, latestCaller)) {
      throw new HttpsError('permission-denied', 'Tenant admin membership is no longer active');
    }
    const target = latest.child(input.uid).val();
    if (input.uid === request.auth.uid) throw new HttpsError('permission-denied', 'Self membership changes are forbidden');
    if (target?.active === true && target?.role === 'admin' &&
        Object.entries(latest.val() || {}).filter(([uid, member]) => uid !== input.uid && member?.active === true && member?.role === 'admin').length === 0) {
      throw new HttpsError('failed-precondition', 'A tenant must retain at least one active admin');
    }
    throw new HttpsError('aborted', 'Membership changed concurrently; retry the operation');
  }

  // The per-user tenant index is for discovery only. Authorization always
  // checks the live membership record and is revoked by RTDB rules immediately.
  const tenantIndex = db.ref(`activity_hub_staging/userTenants/${input.uid}/${input.scope}`);
  if (input.active) await tenantIndex.set(true);
  else await tenantIndex.remove();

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


exports.listTenantMembers = onCall({ enforceAppCheck: true, timeoutSeconds: 20, memory: '256MiB' }, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  const scope = typeof request.data?.scope === 'string' ? request.data.scope.trim() : '';
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_-]{1,63}$/.test(scope)) {
    throw new HttpsError('invalid-argument', 'Tenant scope không hợp lệ');
  }
  const membersRef = getDatabase().ref(`activity_hub_staging/${scope}/members`);
  const callerRef = membersRef.child(request.auth.uid);
  const caller = await callerRef.get();
  if (!canManageScope(request.auth.token, scope, caller.val())) {
    throw new HttpsError('permission-denied', 'Tenant admin permission required');
  }
  const members = await membersRef.get();
  // Re-check live authority after reading the collection to close the
  // membership-revocation race before returning tenant membership data.
  const latestCaller = await callerRef.get();
  if (!canManageScope(null, scope, latestCaller.val())) {
    throw new HttpsError('permission-denied', 'Tenant admin membership is no longer active');
  }
  return projectTenantMembers(members.val());
});

exports.assignTeamManagerRegistrations = onCall({ enforceAppCheck: true, timeoutSeconds: 30, memory: '256MiB' }, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  let input;
  try { input = normalizeOwnershipRequest(request.data); }
  catch (error) { throw new HttpsError('invalid-argument', error.message); }
  const tenantRef = getDatabase().ref('activity_hub_staging/' + input.scope);
  let policyError = null;
  const result = await tenantRef.transaction(current => {
    try {
      policyError = null;
      return applyTeamManagerOwnership(current, input, request.auth.uid);
    } catch (error) {
      policyError = error;
      return;
    }
  }, undefined, false);
  if (!result.committed) {
    const code = policyError?.message || 'OWNERSHIP_CONFLICT';
    const errors = {
      CALLER_NOT_ACTIVE_ADMIN: ['permission-denied', 'Tenant admin permission required'],
      TARGET_NOT_ACTIVE_TEAM_MANAGER: ['failed-precondition', 'Tài khoản đích chưa là Team Manager đang hoạt động.'],
      SELF_ASSIGNMENT_DENIED: ['permission-denied', 'Không thể tự gán quyền sở hữu hồ sơ.'],
      EVENT_NOT_FOUND: ['not-found', 'Không tìm thấy giải.'],
      REGISTRATIONS_NOT_FOUND: ['failed-precondition', 'Giải chưa có hồ sơ đăng ký.'],
      REGISTRATION_NOT_APPROVED: ['failed-precondition', 'Chỉ được gán hồ sơ đã duyệt.']
    };
    const [status, message] = errors[code] || ['aborted', 'Không thể cập nhật quyền sở hữu; vui lòng tải lại.'];
    throw new HttpsError(status, message);
  }
  await tenantRef.child('audit').push({
    action: 'team_manager_registration_assignment',
    actorUid: request.auth.uid,
    targetUid: input.uid,
    eventId: input.eventId,
    registrationIds: input.registrationIds,
    createdAt: Date.now()
  });
  return { ok: true, uid: input.uid, registrationIds: input.registrationIds };
});

exports.getPublicRegistrationSecret = onCall({ enforceAppCheck: true, timeoutSeconds: 20, memory: '256MiB' }, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  const scope = typeof request.data?.scope === 'string' ? request.data.scope.trim() : '';
  const eventId = typeof request.data?.eventId === 'string' ? request.data.eventId.trim() : '';
  if (!/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(scope) || !/^[A-Za-z0-9_-]{1,128}$/.test(eventId)) {
    throw new HttpsError('invalid-argument', 'Tenant scope hoặc event ID không hợp lệ');
  }
  const tenantRef = getDatabase().ref('activity_hub_staging/' + scope);
  let policyError = null;
  const transaction = await tenantRef.transaction(current => {
    try {
      policyError = null;
      const migrated = applyAllRegistrationSecretMigrations(current, request.auth.uid);\n      return applyRegistrationSecretProvision(migrated, request.auth.uid, eventId);
    } catch (error) {
      policyError = error;
      return;
    }
  }, undefined, false);
  if (!transaction.committed) {
    const code = policyError?.message || 'REGISTRATION_SECRET_CONFLICT';
    const mapped = { TENANT_NOT_FOUND: ['not-found', 'Không tìm thấy tenant.'], TENANT_PERMISSION_REVOKED: ['permission-denied', 'Cần quyền admin hoặc organizer đang hoạt động.'], EVENT_NOT_FOUND: ['not-found', 'Không tìm thấy giải hoặc cấu hình nghiệp vụ.'] };
    const [status, message] = mapped[code] || ['aborted', 'Không thể cấp mã đăng ký; vui lòng thử lại.'];
    throw new HttpsError(status, message);
  }
  const token = transaction.snapshot.child('registrationSecrets').child(eventId).child('token').val();
  if (typeof token !== 'string') throw new HttpsError('internal', 'Không thể đọc mã đăng ký sau khi cấp.');
  return { token };
});

exports.submitPublicRegistration = onCall({ enforceAppCheck: true, timeoutSeconds: 20, memory: '256MiB' }, async request => {
  let input;
  try {
    input = normalizePublicRegistration(request.data);
  } catch (error) {
    throw new HttpsError('invalid-argument', error.message);
  }

  const db = getDatabase();
  // Hash the network address; never persist raw client IP or contact details in the limiter.
  const clientIp = request.rawRequest?.ip;
  let ipKey;
  try { ipKey = rateLimitKey(clientIp); }
  catch { throw new HttpsError('failed-precondition', 'Không xác định được nguồn gửi đăng ký an toàn.'); }
  const limiterRef = db.ref(`activity_hub_staging/registrationRateLimits/${input.scope}/${input.eventId}/${ipKey}`);
  const limiter = await limiterRef.transaction(current => applyRateLimit(current), undefined, false);
  if (!limiter.committed) throw new HttpsError('resource-exhausted', 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau 10 phút.');
  const tenantRef = db.ref(`activity_hub_staging/${input.scope}`);
  const metadata = {
    id: require('crypto').randomUUID(),
    code: 'REG-' + require('crypto').randomBytes(4).toString('hex').toUpperCase(),
    createdAt: new Date().toISOString()
  };
  let policyError = null;
  const transaction = await tenantRef.transaction(current => {
    try {
      policyError = null;
      return applyTenantPublicRegistration(current, input, metadata);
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
      REGISTRATION_CAPACITY_REACHED: ['failed-precondition', 'Giải đã đủ sức chứa đăng ký.'],
      INVALID_REGISTRATION_CAPACITY: ['failed-precondition', 'Sức chứa đăng ký chưa được cấu hình hợp lệ.'],
      ROSTER_FROZEN: ['failed-precondition', 'Danh sách đăng ký đã khóa.'],
      INVALID_TOKEN: ['permission-denied', 'Mã đăng ký không hợp lệ.'],
      DUPLICATE_REGISTRATION: ['already-exists', 'Tên đội/VĐV hoặc liên hệ đã đăng ký.']
    };
    const [status, message] = messages[code] || ['aborted', 'Dữ liệu vừa thay đổi; vui lòng thử lại.'];
    throw new HttpsError(status, message);
  }

  return { ok: true, registrationId: metadata.id, registrationCode: metadata.code, status: 'pending' };
});


exports.reviewPublicRegistration = onCall({ enforceAppCheck: true, timeoutSeconds: 20, memory: '256MiB' }, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  const { normalizeReviewRequest, canReviewRegistration, applyRegistrationReview } = require('./review-policy.cjs');
  let input;
  try { input = normalizeReviewRequest(request.data); }
  catch (error) { throw new HttpsError('invalid-argument', error.message); }
  const db = getDatabase();
  // Membership and event are checked/mutated in one tenant-root transaction.
  // A separate membership read would allow a revoked organizer to race the write.
  const tenantRef = db.ref(`activity_hub_staging/${input.scope}`);
  const metadata = { id: require('crypto').randomUUID(), at: new Date().toISOString(), actorUid: request.auth.uid };
  let policyError = null;
  let authorizationDenied = false;
  const transaction = await tenantRef.transaction(current => {
    try {
      authorizationDenied = false;
      policyError = null;
      return applyTenantEventMutation(current, request.auth.uid, input.eventId, canReviewRegistration,
        event => applyRegistrationReview(event, input, metadata));
    } catch (error) {
      if (error?.message === 'TENANT_PERMISSION_REVOKED') authorizationDenied = true;
      else policyError = error;
      return;
    }
  }, undefined, false);
  if (authorizationDenied) throw new HttpsError('permission-denied', 'Active tenant admin or organizer role required');
  if (!transaction.committed) {
    const code = policyError?.message || 'REVIEW_CONFLICT';
    const errors = {
      EVENT_NOT_FOUND:['not-found','Không tìm thấy giải.'],
      OPERATIONS_NOT_CONFIGURED:['failed-precondition','Giải chưa cấu hình nghiệp vụ.'],
      REGISTRATION_NOT_FOUND:['not-found','Không tìm thấy hồ sơ đăng ký.'],
      REGISTRATION_ALREADY_FINAL:['failed-precondition','Hồ sơ đã được xử lý cuối cùng.'],
      NOTE_REQUIRED:['invalid-argument','Cần ghi rõ thông tin cần bổ sung.']
    };
    const [status,message] = errors[code] || ['aborted','Dữ liệu vừa thay đổi; vui lòng tải lại.'];
    throw new HttpsError(status,message);
  }
  return {ok:true,registrationId:input.registrationId,status:input.status};
});


exports.manageCompetitionOperations = onCall({ enforceAppCheck: true, timeoutSeconds: 30, memory: '256MiB' }, async request => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Authentication required');
  const { normalizeOperationsCommand, canOperate, applyOperationsCommand } = require('./operations-policy.cjs');
  let input;
  try { input = normalizeOperationsCommand(request.data); }
  catch (error) { throw new HttpsError('invalid-argument', error.message); }
  const db = getDatabase();
  // Resolve role and mutate event from the same tenant transaction snapshot.
  const tenantRef = db.ref(`activity_hub_staging/${input.scope}`);
  const meta = { id: require('crypto').randomUUID(), at: new Date().toISOString(), actorUid: request.auth.uid };
  let policyError = null;
  let authorizationDenied = false;
  const result = await tenantRef.transaction(current => {
    try {
      authorizationDenied = false;
      policyError = null;
      return applyTenantEventMutation(current, request.auth.uid, input.eventId,
        member => canOperate(member, input.action),
        event => applyOperationsCommand(event, input, meta));
    } catch (error) {
      if (error?.message === 'TENANT_PERMISSION_REVOKED') authorizationDenied = true;
      else policyError = error;
      return;
    }
  }, undefined, false);
  if (authorizationDenied) throw new HttpsError('permission-denied', 'Active tenant role cannot perform this operation');
  if (!result.committed) {
    const code = policyError?.message || 'OPERATIONS_CONFLICT';
    const mapped = { EVENT_NOT_FOUND:['not-found','Không tìm thấy giải.'], OPERATIONS_NOT_CONFIGURED:['failed-precondition','Giải chưa cấu hình nghiệp vụ.'], NOT_ENOUGH_APPROVED_ENTRIES:['failed-precondition','Cần ít nhất hai đội/VĐV được duyệt.'], COURT_TIME_CONFLICT:['already-exists','Sân bị trùng khung giờ.'], TEAM_REST_CONFLICT:['failed-precondition','Lịch vi phạm thời gian nghỉ.'], TEAM_DAILY_LIMIT:['failed-precondition','Vượt số trận tối đa trong ngày.'], INSUFFICIENT_SLOTS:['failed-precondition','Không đủ khung giờ.'], REFEREE_TIME_CONFLICT:['already-exists','Trọng tài đã có lịch trùng thời gian.'], REFEREE_UNAVAILABLE:['failed-precondition','Trọng tài không khả dụng trong khung giờ này.'], INVALID_FIXTURE_TIME:['invalid-argument','Thời gian trận đấu không hợp lệ.'], ROSTER_ALREADY_FROZEN:['failed-precondition','Danh sách đã được khóa trước đó.'], ROSTER_NOT_FROZEN:['failed-precondition','Phải khóa danh sách trước khi tạo lịch.'], ROSTER_HAS_UNRESOLVED_REGISTRATIONS:['failed-precondition','Còn hồ sơ chưa được duyệt hoặc xử lý.'], GROUP_STAGE_NOT_COMPLETE:['failed-precondition','Phải hoàn tất toàn bộ trận vòng bảng trước khi tạo playoff.'], PLAYOFF_ALREADY_GENERATED:['failed-precondition','Nhánh playoff đã được tạo.'], INVALID_GROUP_CONFIGURATION:['invalid-argument','Cấu hình hiện yêu cầu đúng hai bảng và hai suất đi tiếp mỗi bảng.'], PLAYOFF_TIE_REQUIRES_TIEBREAK:['failed-precondition','Trận playoff hòa cần xử lý tie-break trước khi chốt.'], NEXT_FIXTURE_NOT_FOUND:['failed-precondition','Không tìm thấy trận kế tiếp trong nhánh playoff.'] };
    const [status,message] = mapped[code] || ['invalid-argument',code];
    throw new HttpsError(status,message);
  }
  return { ok:true, action:input.action, eventId:input.eventId };
});
