'use strict';

const { createHash } = require('node:crypto');

const WINDOW_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 5;

function rateLimitKey(clientIp) {
  if (typeof clientIp !== 'string' || !clientIp.trim() || clientIp.length > 128) {
    throw new Error('CLIENT_IP_UNAVAILABLE');
  }
  const normalized = clientIp.trim().toLowerCase();
  if (!/^[0-9a-f:.]+$/.test(normalized)) throw new Error('CLIENT_IP_INVALID');
  return createHash('sha256').update(normalized).digest('hex').slice(0, 40);
}

function applyRateLimit(current, now = Date.now(), maxAttempts = MAX_ATTEMPTS, windowMs = WINDOW_MS) {
  if (!Number.isFinite(now) || !Number.isInteger(maxAttempts) || maxAttempts < 1 ||
      !Number.isFinite(windowMs) || windowMs < 1) return null;

  const startedAt = Number(current?.windowStartedAt);
  const count = Number(current?.count);
  const activeWindow = Number.isFinite(startedAt) && Number.isInteger(count) &&
    count >= 0 && now >= startedAt && now < startedAt + windowMs;

  if (activeWindow && count >= maxAttempts) return null;
  const windowStartedAt = activeWindow ? startedAt : now;
  const nextCount = activeWindow ? count + 1 : 1;
  return {
    windowStartedAt,
    count: nextCount,
    expiresAt: windowStartedAt + windowMs
  };
}

module.exports = { rateLimitKey, applyRateLimit, WINDOW_MS, MAX_ATTEMPTS };
