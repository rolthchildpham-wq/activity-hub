'use strict';

function collectExpiredRateLimitEntries(tree, now = Date.now()) {
  if (!tree || typeof tree !== 'object' || Array.isArray(tree) || !Number.isFinite(now)) return [];
  const expired = [];
  for (const [scope, events] of Object.entries(tree)) {
    if (!events || typeof events !== 'object' || Array.isArray(events)) continue;
    for (const [eventId, clients] of Object.entries(events)) {
      if (!clients || typeof clients !== 'object' || Array.isArray(clients)) continue;
      for (const [clientKey, record] of Object.entries(clients)) {
        const expiresAt = Number(record?.expiresAt);
        if (/^[A-Za-z0-9][A-Za-z0-9_-]{1,63}$/.test(scope) &&
            /^[A-Za-z0-9_-]{1,128}$/.test(eventId) &&
            /^[a-f0-9]{40}$/.test(clientKey) &&
            Number.isFinite(expiresAt) && expiresAt <= now) {
          expired.push({ scope, eventId, clientKey });
        }
      }
    }
  }
  return expired;
}

module.exports = { collectExpiredRateLimitEntries };
