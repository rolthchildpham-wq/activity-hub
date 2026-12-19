/* TOPKEY RBAC Engine — 5 standard roles + per-module & BTC sportScopes */
window.TopkeyRBAC = (function () {
  const MATRIX = {
    overview:      { ADMIN: "edit", BTC: "view", UMPIRE: "view", VIEWER: "view", LIVE_ONLY: "none" },
    courts:        { ADMIN: "edit", BTC: "edit", UMPIRE: "edit", VIEWER: "none", LIVE_ONLY: "none" },
    teams:         { ADMIN: "edit", BTC: "edit", UMPIRE: "none", VIEWER: "none", LIVE_ONLY: "none" },
    schedule:      { ADMIN: "edit", BTC: "edit", UMPIRE: "view", VIEWER: "view", LIVE_ONLY: "none" },
    umpire:        { ADMIN: "edit", BTC: "view", UMPIRE: "edit", VIEWER: "none", LIVE_ONLY: "none" },
    live:          { ADMIN: "edit", BTC: "edit", UMPIRE: "edit", VIEWER: "view", LIVE_ONLY: "view" },
    finance:       { ADMIN: "edit", BTC: "view", UMPIRE: "none", VIEWER: "none", LIVE_ONLY: "none" },
    announcements: { ADMIN: "edit", BTC: "edit", UMPIRE: "view", VIEWER: "view", LIVE_ONLY: "none" },
    audit:         { ADMIN: "edit", BTC: "view", UMPIRE: "none", VIEWER: "none", LIVE_ONLY: "none" },
    settings:      { ADMIN: "edit", BTC: "view", UMPIRE: "none", VIEWER: "none", LIVE_ONLY: "none" },
    systemAdmin:   { ADMIN: "edit", BTC: "none", UMPIRE: "none", VIEWER: "none", LIVE_ONLY: "none" }
  };

  function level(role, mod) {
    return (MATRIX[mod] && MATRIX[mod][role]) || "none";
  }

  function canEdit(role, mod) {
    return level(role, mod) === "edit";
  }

  function canView(role, mod) {
    const l = level(role, mod);
    return l === "view" || l === "edit";
  }

  function canAccessSport(user, sportId) {
    if (!user) return false;
    if (user.role === "ADMIN" || user.role === "VIEWER" || user.role === "LIVE_ONLY" || user.role === "UMPIRE") return true;
    if (user.role === "BTC") {
      if (!Array.isArray(user.sportScopes) || user.sportScopes.length === 0) return false;
      return user.sportScopes.includes(sportId);
    }
    return false;
  }

  return { MATRIX, level, canEdit, canView, canAccessSport };
})();


(function () {
  if (!window.TopkeyRBAC) return;
  const MATRIX_KEY = "TOPKEY_HUB_VNEXT::RBAC_MATRIX_V1";
  const PRESET_KEY = "TOPKEY_HUB_VNEXT::RBAC_PRESETS_V1";
  const orig = window.TopkeyRBAC;
  try {
    const saved = JSON.parse(localStorage.getItem(MATRIX_KEY) || "null");
    if (saved && orig.MATRIX) {
      Object.keys(saved).forEach((mod) => {
        if (orig.MATRIX[mod]) orig.MATRIX[mod] = { ...orig.MATRIX[mod], ...saved[mod] };
      });
    }
  } catch (_) {}
  window.TopkeyRBAC.persistMatrix = function (matrixObj) {
    try { localStorage.setItem(MATRIX_KEY, JSON.stringify(matrixObj || orig.MATRIX)); } catch (_) {}
  };
  window.TopkeyRBAC.persistPresets = function (presetsObj) {
    try { localStorage.setItem(PRESET_KEY, JSON.stringify(presetsObj || {})); } catch (_) {}
  };
  window.TopkeyRBAC.filterActiveUsers = function (users) {
    return (users || []).filter((u) => u && String(u.status || "ACTIVE").toUpperCase() !== "LOCKED");
  };
  window.TopkeyRBAC.serverEnforcementRequired = true;
})();
