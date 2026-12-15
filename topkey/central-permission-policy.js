(function (root) {
  'use strict';

  const SPORT_KEYS = Object.freeze([
    'football', 'volleyball', 'running', 'handmade', 'shuttle', 'cooking', 'badminton'
  ]);

  const RESOURCE_MODULE = Object.freeze({
    dashboard: 'overview',
    participants: 'teams',
    registration: 'teams',
    checkin: 'teams',
    venues: 'control',
    schedule: 'schedule',
    results: 'schedule',
    standings: 'schedule',
    officials: 'umpire',
    live: 'live',
    publicLinks: 'publicLinks',
    finance: 'finance',
    announcements: 'announcements',
    reports: 'audit',
    audit: 'audit',
    health: 'health',
    sportSettings: 'settings',
    accounts: 'systemAdmin',
    roles: 'systemAdmin',
    permissions: 'systemAdmin',
    backup: 'systemAdmin',
    restore: 'systemAdmin',
    firewall: 'systemAdmin',
    hubAppearance: 'systemAdmin',
    organizationConfig: 'systemAdmin'
  });

  const WRITE_ACTIONS = new Set([
    'create', 'edit', 'delete', 'approve', 'publish', 'score',
    'export', 'manageAccess', 'backup', 'restore', 'configureSecurity'
  ]);

  function result(allowed, reason, source) {
    return Object.freeze({ allowed, reason, source });
  }

  function activeProfile(profile, uid) {
    const status = String(profile?.status || '').toUpperCase();
    return Boolean(profile && uid && profile.uid === uid &&
      profile.active !== false && profile.disabled !== true &&
      profile.suspended !== true && profile.locked !== true &&
      profile.enabled !== false && profile.isActive !== false &&
      !['DISABLED', 'BLOCKED', 'SUSPENDED', 'INACTIVE'].includes(status));
  }

  function normalizeGrant(grant) {
    if (!grant || typeof grant !== 'object') return null;
    const actions = Array.isArray(grant.actions)
      ? grant.actions
      : (typeof grant.action === 'string' ? [grant.action] : []);
    return {
      effect: grant.effect === 'deny' ? 'deny' : grant.effect === 'allow' ? 'allow' : '',
      environment: typeof grant.environment === 'string' ? grant.environment : '',
      organizationId: typeof grant.organizationId === 'string' ? grant.organizationId : '',
      sportKey: typeof grant.sportKey === 'string' ? grant.sportKey : '',
      resource: typeof grant.resource === 'string' ? grant.resource : '',
      actions
    };
  }

  function grantMatches(grant, context) {
    const g = normalizeGrant(grant);
    if (!g || !g.effect || !g.environment || !g.resource) return false;
    if (g.environment !== context.environment) return false;
    if (g.organizationId && g.organizationId !== '*' &&
        g.organizationId !== (context.organizationId || '')) return false;
    if (g.sportKey && g.sportKey !== '*' &&
        g.sportKey !== (context.sportKey || '')) return false;
    if (!g.sportKey && context.sportKey) return false;
    if (!context.sportKey && g.sportKey) return false;
    if (g.resource !== '*' && g.resource !== context.resource) return false;
    return g.actions.includes('*') || g.actions.includes(context.action);
  }

  function legacyLevel(profile, sportKey, resource, action) {
    const module = resource === 'results' && action === 'score' ? 'umpire' : RESOURCE_MODULE[resource];
    if (!module) return 'none';
    const scopes = Array.isArray(profile.sportScopes) ? profile.sportScopes : [];
    const legacyScope = profile.sportScope || profile.assignedSport || '';
    const hasExplicitScopes = scopes.length > 0 || Boolean(legacyScope);
    const role = String(profile.role || '').toUpperCase();
    if (sportKey && hasExplicitScopes &&
        !scopes.includes(sportKey) && legacyScope !== sportKey) return 'none';
    if (sportKey && role === 'BTC' && !hasExplicitScopes) return 'none';
    const defaults = {
      BTC: { overview: 'view', control: 'edit', teams: 'edit', schedule: 'edit', umpire: 'view', live: 'edit', finance: 'view', announcements: 'edit', audit: 'view', health: 'view', settings: 'view', publicLinks: 'edit', executiveDashboard: 'view', systemAdmin: 'none' },
      UMPIRE: { overview: 'view', control: 'edit', teams: 'none', schedule: 'view', umpire: 'edit', live: 'edit', finance: 'none', announcements: 'view', audit: 'none', health: 'view', settings: 'none', publicLinks: 'none', executiveDashboard: 'none', systemAdmin: 'none' },
      VIEWER: { overview: 'view', control: 'none', teams: 'none', schedule: 'view', umpire: 'none', live: 'view', finance: 'none', announcements: 'view', audit: 'none', health: 'none', settings: 'none', publicLinks: 'none', executiveDashboard: 'none', systemAdmin: 'none' },
      LIVE_ONLY: { live: 'view' }
    };
    const permissions = profile.permissions || {};
    const moduleLevel = permissions.modules?.[module] ?? defaults[role]?.[module] ?? 'none';
    const detailKey = module + ':' + action;
    const detailLevel = permissions.details?.[detailKey];
    const rank = value => value === 'edit' ? 2 : value === 'view' ? 1 : 0;
    const needed = WRITE_ACTIONS.has(action) ? 2 : 1;
    return Math.max(rank(moduleLevel), rank(detailLevel)) >= needed
      ? (needed === 2 ? 'edit' : 'view')
      : 'none';
  }

  function evaluate(input) {
    const request = input && typeof input === 'object' ? input : {};
    const profile = request.profile;
    const context = {
      uid: request.uid || '',
      environment: request.environment || '',
      organizationId: request.organizationId || '',
      sportKey: request.sportKey || '',
      resource: request.resource || '',
      action: request.action || ''
    };

    if (!activeProfile(profile, context.uid)) {
      return result(false, 'inactive-or-unverified-principal', 'identity');
    }
    if (!['production', 'test', 'development', 'emulator'].includes(context.environment)) {
      return result(false, 'unknown-environment', 'environment');
    }
    if (!context.resource || !context.action) {
      return result(false, 'incomplete-policy-request', 'request');
    }
    if (context.sportKey && !SPORT_KEYS.includes(context.sportKey)) {
      return result(false, 'unknown-sport-scope', 'scope');
    }

    const role = String(profile.role || '').toUpperCase();
    const profileGrants = profile.accessPolicy && Array.isArray(profile.accessPolicy.grants)
      ? profile.accessPolicy.grants : [];
    const rolePolicy = request.rolePolicies && request.rolePolicies[role];
    const roleGrants = rolePolicy && Array.isArray(rolePolicy.grants) ? rolePolicy.grants : [];
    const grants = profileGrants.concat(roleGrants);
    const matched = grants.filter(grant => grantMatches(grant, context));
    if (matched.some(grant => normalizeGrant(grant).effect === 'deny')) {
      return result(false, 'explicit-deny', 'policy-grant');
    }
    if (matched.some(grant => normalizeGrant(grant).effect === 'allow')) {
      return result(true, 'explicit-allow', 'policy-grant');
    }
    if (grants.length > 0) {
      return result(false, 'no-matching-grant', 'default-deny');
    }
    if (role === 'ADMIN' && context.environment === 'production') {
      return result(true, 'legacy-system-admin', 'legacy-role');
    }

    if (context.environment !== 'production') {
      return result(false, 'no-test-or-development-grant', 'default-deny');
    }

    if (!context.sportKey && role !== 'ADMIN') {
      return result(false, 'system-scope-required', 'scope');
    }
    const level = legacyLevel(profile, context.sportKey, context.resource, context.action);
    if (level !== 'none') return result(true, 'legacy-permission-compatibility', 'legacy-permission');
    return result(false, 'no-matching-grant', 'default-deny');
  }

  const api = Object.freeze({
    version: 1,
    sportKeys: SPORT_KEYS,
    evaluate,
    grantMatches
  });

  root.TOPKEYPermissionPolicy = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
