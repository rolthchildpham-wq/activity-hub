/* TOPKEY Storage Layer — Isolated root per sport (localStorage + Firebase-ready adapter) */
window.TopkeyStorage = (function () {
  const PREFIX = "TOPKEY_HUB_VNEXT::";

  function defaultSportState(sportId) {
    const sport = window.TopkeyRules.SPORTS[sportId];
    return {
      schemaVersion: sport.schemaVersion,
      root: sport.root,
      updatedAt: new Date().toISOString(),
      settings: {
        tournamentName: `Giải ${sport.name} TOPKEY 2026`,
        withdrawPolicy: "KEEP_PLAYED_WO",
        format: sport.defaultFormat || ""
      },
      courts: [
        { id: "C1", name: sportId === "cooking" ? "Khu bếp A" : sportId === "handmade" ? "Khu trưng bày A" : "Sân 1", umpire: "Trọng tài 1" },
        { id: "C2", name: sportId === "cooking" ? "Khu bếp B" : sportId === "handmade" ? "Khu trưng bày B" : "Sân 2", umpire: "Trọng tài 2" }
      ],
      teams: [],
      matches: [],
      finance: [],
      announcements: [],
      audit: []
    };
  }

  function loadSport(sportId) {
    const sport = window.TopkeyRules.SPORTS[sportId];
    const raw = localStorage.getItem(PREFIX + sport.root);
    if (!raw) {
      const init = defaultSportState(sportId);
      saveSport(sportId, init);
      return init;
    }
    try {
      return JSON.parse(raw);
    } catch (e) {
      return defaultSportState(sportId);
    }
  }

  function saveSport(sportId, data) {
    const sport = window.TopkeyRules.SPORTS[sportId];
    data.updatedAt = new Date().toISOString();
    localStorage.setItem(PREFIX + sport.root, JSON.stringify(data));
  }

  function addAudit(sportId, actor, action, target) {
    const st = loadSport(sportId);
    st.audit.unshift({
      ts: new Date().toISOString(),
      actor: actor || "ADMIN",
      action,
      target
    });
    st.audit = st.audit.slice(0, 200);
    saveSport(sportId, st);
  }

  function loadUsers() {
    const raw = localStorage.getItem(PREFIX + "topkey_badminton_vnext_2026/users");
    if (raw) return JSON.parse(raw);
    const seed = [
      { id: "u1", name: "Admin Hệ thống", email: "admin@topkey.local", role: "ADMIN", status: "ACTIVE", sportScopes: [] },
      { id: "u2", name: "BTC Cầu lông", email: "btc.badminton@topkey.local", role: "BTC", status: "ACTIVE", sportScopes: ["badminton"] },
      { id: "u3", name: "Trọng tài 1", email: "umpire1@topkey.local", role: "UMPIRE", status: "ACTIVE", sportScopes: [] },
      { id: "u4", name: "Khách / Lãnh đạo", email: "viewer@topkey.local", role: "VIEWER", status: "ACTIVE", sportScopes: [] },
      { id: "u5", name: "Màn hình Live", email: "live@topkey.local", role: "LIVE_ONLY", status: "ACTIVE", sportScopes: [] }
    ];
    localStorage.setItem(PREFIX + "topkey_badminton_vnext_2026/users", JSON.stringify(seed));
    return seed;
  }

  function saveUsers(users) {
    localStorage.setItem(PREFIX + "topkey_badminton_vnext_2026/users", JSON.stringify(users));
  }

  function exportAllJSON() {
    const dump = {
      exportedAt: new Date().toISOString(),
      version: "VNext-2026.12.17-full",
      users: loadUsers(),
      sports: {}
    };
    Object.keys(window.TopkeyRules.SPORTS).forEach((id) => {
      dump.sports[id] = loadSport(id);
    });
    return JSON.stringify(dump, null, 2);
  }

  function importAllJSON(jsonStr) {
    const parsed = JSON.parse(jsonStr);
    if (parsed.users) saveUsers(parsed.users);
    if (parsed.sports) {
      Object.keys(parsed.sports).forEach((id) => {
        if (window.TopkeyRules.SPORTS[id]) saveSport(id, parsed.sports[id]);
      });
    }
  }

  function downloadFile(filename, content, mime) {
    const blob = new Blob([content], { type: mime || "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function toCSV(rows, headers) {
    const esc = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const lines = [headers.map(esc).join(",")];
    rows.forEach((r) => lines.push(r.map(esc).join(",")));
    return "\uFEFF" + lines.join("\r\n");
  }

  return { loadSport, saveSport, addAudit, loadUsers, saveUsers, exportAllJSON, importAllJSON, downloadFile, toCSV };
})();
