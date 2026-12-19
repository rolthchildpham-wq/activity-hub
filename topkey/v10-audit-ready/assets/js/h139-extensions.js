/* TOPKEY H139 Extensions for V9 — i18n (VI/EN/ZH-TW), VLog Studio, QR/Shortlinks, Sync Queue, Report Snapshot, Auth Lockout */
(function () {
  const LANG_KEY = "topkey_ui_language_v1";
  const QUEUE_KEY = "TOPKEY_HUB_VNEXT::SYNC_QUEUE_V1";
  const VLOG_KEY = "TOPKEY_HUB_VNEXT::VLOG_STUDIO_V1";
  const LOCKOUT_KEY = "TOPKEY_HUB_VNEXT::AUTH_LOCKOUT_V1";

  const DICT = {
    vi: {
      topbarTitle: "HỆ THỐNG QUẢN LÝ THỂ THAO & HOẠT ĐỘNG XÃ ĐOÀN",
      navHub: "Tổng quan Hub",
      navExec: "Dashboard Lãnh đạo",
      navVlog: "VLog / DIY Studio",
      navTestLab: "Test Lab",
      navAdmin: "Quản trị hệ thống",
      syncQueueTitle: "Hàng đợi đồng bộ & Tiện ích H139"
    },
    en: {
      topbarTitle: "TOPKEY SPORTS & COMMUNITY ACTIVITY HUB",
      navHub: "Hub Overview",
      navExec: "Executive Dashboard",
      navVlog: "VLog / DIY Studio",
      navTestLab: "Test Lab",
      navAdmin: "System Admin",
      syncQueueTitle: "Sync Queue & H139 Utilities"
    },
    zh: {
      topbarTitle: "TOPKEY 體育與社團活動管理系統",
      navHub: "總覽中心",
      navExec: "主管儀表板",
      navVlog: "VLog / DIY 工作室",
      navTestLab: "測試實驗室",
      navAdmin: "系統管理",
      syncQueueTitle: "同步佇列與 H139 工具"
    }
  };

  function getLang() {
    const raw = localStorage.getItem(LANG_KEY) || "vi";
    if (raw.startsWith("zh")) return "zh";
    if (raw.startsWith("en")) return "en";
    return "vi";
  }

  function applyI18n(lang) {
    const code = DICT[lang] ? lang : "vi";
    localStorage.setItem(LANG_KEY, code);
    const t = DICT[code];
    const titleEl = document.querySelector(".topbar-title");
    if (titleEl) titleEl.textContent = t.topbarTitle;
    const map = [
      ["hub", t.navHub],
      ["executive-dashboard", t.navExec],
      ["vlog-studio", t.navVlog],
      ["testlab-panel", t.navTestLab],
      ["system-admin", t.navAdmin]
    ];
    map.forEach(([view, label]) => {
      const btn = document.querySelector(`.nav-link[data-view="${view}"] span:last-child`);
      if (btn) btn.textContent = label;
    });
    const sel = document.getElementById("h139-lang-select");
    if (sel) sel.value = code;
  }

  function loadQueue() {
    try { return JSON.parse(localStorage.getItem(QUEUE_KEY) || "[]"); } catch { return []; }
  }
  function saveQueue(q) {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(q.slice(0, 200)));
  }
  function enqueueSync(op, sportId, payload) {
    const q = loadQueue();
    q.unshift({
      id: "q_" + Date.now() + "_" + Math.random().toString(36).slice(2, 6),
      ts: new Date().toISOString(),
      op,
      sportId: sportId || "hub",
      status: navigator.onLine ? "READY_LOCAL" : "QUEUED_OFFLINE",
      retries: 0,
      payloadSummary: typeof payload === "string" ? payload.slice(0, 120) : JSON.stringify(payload || {}).slice(0, 120)
    });
    saveQueue(q);
    renderQueueBadge();
  }

  function flushQueue() {
    const q = loadQueue();
    const enabled = Boolean(window.TOPKEY_FIREBASE_CONFIG && window.TOPKEY_FIREBASE_CONFIG.enabled);
    let processed = 0;
    q.forEach((item) => {
      if (item.status !== "SYNCED") {
        item.retries += 1;
        item.status = enabled ? "FIREBASE_PENDING_SDK" : "LOCAL_VERIFIED";
        item.syncedAt = new Date().toISOString();
        processed += 1;
      }
    });
    saveQueue(q);
    renderQueueBadge();
    if (window.Hub && typeof window.Hub.toast === "function") {
      window.Hub.toast(`Đã xử lý ${processed} mục trong hàng đợi đồng bộ.`);
    }
    const host = document.getElementById("view-container");
    if (host && document.querySelector('.nav-link[data-view="vlog-studio"].active')) {
      renderVlogStudio();
    }
  }

  function renderQueueBadge() {
    const el = document.getElementById("h139-queue-pill");
    if (!el) return;
    const pending = loadQueue().filter((x) => x.status !== "SYNCED" && x.status !== "LOCAL_VERIFIED").length;
    el.textContent = `Queue: ${pending}`;
  }

  function loadVlogs() {
    try { return JSON.parse(localStorage.getItem(VLOG_KEY) || "[]"); } catch { return []; }
  }
  function saveVlogs(items) {
    localStorage.setItem(VLOG_KEY, JSON.stringify(items));
  }

  function makeShortLink(sportId) {
    const base = location.origin && location.origin !== "null" ? location.origin + location.pathname : "https://topkey.local/hub";
    const code = btoa(`${sportId || "badminton"}:${Date.now().toString(36)}`).replace(/=/g, "").slice(-8);
    return `${base}?sport=${encodeURIComponent(sportId || "badminton")}&reg=1&s=${code}`;
  }

  function svgQrMatrix(text) {
    // Deterministic compact visual QR-like matrix for offline internal sharing
    const size = 21;
    let hash = 2166136261;
    for (let i = 0; i < text.length; i++) {
      hash ^= text.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    const cells = [];
    const isFinder = (r, c) => (r < 7 && c < 7) || (r < 7 && c >= size - 7) || (r >= size - 7 && c < 7);
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        let dark = false;
        if (isFinder(r, c)) {
          const lr = r < 7 ? r : r - (size - 7);
          const lc = c < 7 ? c : c - (size - 7);
          dark = lr === 0 || lr === 6 || lc === 0 || lc === 6 || (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4);
        } else {
          dark = (((hash >>> ((r * 7 + c) % 24)) ^ (r * 31 + c * 17)) & 1) === 1;
        }
        if (dark) cells.push(`<rect x="${c * 6}" y="${r * 6}" width="6" height="6" fill="#0f172a"/>`);
      }
    }
    return `<svg width="126" height="126" viewBox="0 0 ${size * 6} ${size * 6}" xmlns="http://www.w3.org/2000/svg" style="background:#fff;padding:6px;border-radius:8px;border:1px solid #cbd5e1">${cells.join("")}</svg>`;
  }

  // Auth lockout helper (exposes window.TopkeyH139AuthGuard)
  window.TopkeyH139AuthGuard = {
    checkPasswordStrength(pw) {
      const s = String(pw || "");
      return { ok: s.length >= 8 && /[A-Za-z]/.test(s) && /[0-9]/.test(s), minLen: s.length >= 8 };
    },
    recordFailure(email) {
      const map = JSON.parse(localStorage.getItem(LOCKOUT_KEY) || "{}");
      const k = String(email || "default").toLowerCase();
      const rec = map[k] || { fails: 0, lockedUntil: 0 };
      rec.fails += 1;
      if (rec.fails >= 5) rec.lockedUntil = Date.now() + 15 * 60 * 1000;
      map[k] = rec;
      localStorage.setItem(LOCKOUT_KEY, JSON.stringify(map));
      return rec;
    },
    clear(email) {
      const map = JSON.parse(localStorage.getItem(LOCKOUT_KEY) || "{}");
      delete map[String(email || "default").toLowerCase()];
      localStorage.setItem(LOCKOUT_KEY, JSON.stringify(map));
    }
  };

  function renderVlogStudio() {
    const container = document.getElementById("view-container");
    if (!container) return;
    document.querySelectorAll(".nav-link").forEach((el) => el.classList.toggle("active", el.dataset.view === "vlog-studio"));
    const items = loadVlogs();
    const queue = loadQueue();
    const link = makeShortLink("badminton");

    container.innerHTML = `
      <div class="card">
        <div class="card-header">
          <div>
            <h2>🎬 VLog / DIY Studio · Quản lý Batch & Chia sẻ H139</h2>
            <p class="muted">Tạo kịch bản VLog đa ngôn ngữ (VI/EN/ZH-TW), kiểm tra link TikTok, sinh QR/Shortlink đăng ký và theo dõi hàng đợi đồng bộ.</p>
          </div>
          <div class="actions">
            <button class="btn btn-primary" id="h139-flush-queue">🔄 Chạy Sync Queue</button>
            <button class="btn" id="h139-export-snapshot">📄 Xuất Snapshot HTML</button>
          </div>
        </div>

        <div class="grid-3" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px;margin-top:12px;">
          <div class="panel" style="padding:14px;border:1px solid var(--border);border-radius:10px;">
            <h3>Thêm VLog / Batch mới</h3>
            <label class="field"><span>Tiêu đề</span><input id="vlog-title" placeholder="VD: Highlights Cầu lông TOPKEY" /></label>
            <label class="field"><span>Ngôn ngữ phụ đề</span>
              <select id="vlog-lang">
                <option value="VI+ZH+EN">VI + 繁體中文 + EN</option>
                <option value="VI">Tiếng Việt</option>
                <option value="ZH">繁體中文</option>
              </select>
            </label>
            <label class="field"><span>URL TikTok / Reels</span><input id="vlog-url" placeholder="https://www.tiktok.com/@..." /></label>
            <button class="btn btn-primary" id="vlog-add-btn" style="margin-top:8px;">+ Lưu VLog</button>
          </div>

          <div class="panel" style="padding:14px;border:1px solid var(--border);border-radius:10px;">
            <h3>QR & Shortlink Đăng ký nhanh</h3>
            <select id="qr-sport-select" style="margin-bottom:8px;">
              <option value="badminton">Cầu lông</option>
              <option value="football">Bóng đá</option>
              <option value="volleyball">Bóng chuyền</option>
              <option value="running">Chạy bộ</option>
              <option value="cooking">Nấu ăn</option>
              <option value="handmade">Thủ công</option>
              <option value="shuttle">Đá cầu</option>
            </select>
            <div style="display:flex;gap:12px;align-items:center;">
              <div id="qr-svg-box">${svgQrMatrix(link)}</div>
              <div style="flex:1;word-break:break-all;font-size:12px;">
                <div class="muted">Shortlink:</div>
                <code id="qr-link-text">${link}</code>
              </div>
            </div>
          </div>

          <div class="panel" style="padding:14px;border:1px solid var(--border);border-radius:10px;">
            <h3>Hàng đợi đồng bộ (${queue.length})</h3>
            <div style="max-height:180px;overflow:auto;font-size:12px;">
              ${queue.length ? queue.slice(0, 8).map((q) => `<div style="padding:6px 0;border-bottom:1px solid var(--border);"><strong>${q.sportId}</strong> · ${q.op} · <span class="badge">${q.status}</span></div>`).join("") : '<p class="muted">Chưa có mục chờ đồng bộ.</p>'}
            </div>
          </div>
        </div>

        <h3 style="margin-top:20px;">Danh sách VLog đã lưu (${items.length})</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Tiêu đề</th><th>Ngôn ngữ</th><th>URL</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${items.length ? items.map((it, idx) => `
                <tr>
                  <td>${it.title}</td>
                  <td>${it.lang}</td>
                  <td>${it.url ? `<a href="${it.url}" target="_blank" rel="noopener">Mở link</a>` : "—"}</td>
                  <td>${it.status}</td>
                  <td><button class="btn btn-sm" data-del-vlog="${idx}">Xóa</button></td>
                </tr>
              `).join("") : '<tr><td colspan="5" class="muted">Chưa có bản ghi VLog.</td></tr>'}
            </tbody>
          </table>
        </div>
      </div>
    `;

    document.getElementById("qr-sport-select")?.addEventListener("change", (e) => {
      const next = makeShortLink(e.target.value);
      document.getElementById("qr-link-text").textContent = next;
      document.getElementById("qr-svg-box").innerHTML = svgQrMatrix(next);
    });

    document.getElementById("vlog-add-btn")?.addEventListener("click", () => {
      const title = document.getElementById("vlog-title").value.trim();
      const lang = document.getElementById("vlog-lang").value;
      const url = document.getElementById("vlog-url").value.trim();
      if (!title) return;
      const next = loadVlogs();
      next.unshift({ title, lang, url, status: "READY", createdAt: new Date().toISOString() });
      saveVlogs(next);
      enqueueSync("VLOG_UPSERT", "vlog", title);
      renderVlogStudio();
    });

    container.querySelectorAll("[data-del-vlog]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const i = Number(btn.dataset.delVlog);
        const next = loadVlogs().filter((_, idx) => idx !== i);
        saveVlogs(next);
        renderVlogStudio();
      });
    });

    document.getElementById("h139-flush-queue")?.addEventListener("click", flushQueue);
    document.getElementById("h139-export-snapshot")?.addEventListener("click", () => {
      const snap = { exportedAt: new Date().toISOString(), lang: getLang(), vlogs: loadVlogs(), queue: loadQueue() };
      const html = `<!doctype html><html><head><meta charset="utf-8"><title>TOPKEY H139 Snapshot</title></head><body><h1>TOPKEY Activity Hub V9 — H139 Snapshot</h1><pre>${JSON.stringify(snap, null, 2).replace(/</g, "&lt;")}</pre></body></html>`;
      if (window.TopkeyStorage && typeof window.TopkeyStorage.downloadFile === "function") {
        window.TopkeyStorage.downloadFile(`topkey-h139-snapshot-${Date.now()}.html`, html, "text/html;charset=utf-8");
      }
    });
  }

  function injectHeaderControls() {
    const topRight = document.querySelector(".topbar-right");
    if (topRight && !document.getElementById("h139-lang-select")) {
      const pill = document.createElement("span");
      pill.id = "h139-queue-pill";
      pill.className = "pill";
      pill.textContent = "Queue: 0";
      const sel = document.createElement("select");
      sel.id = "h139-lang-select";
      sel.setAttribute("aria-label", "Ngôn ngữ");
      sel.style.cssText = "border:1px solid var(--border);border-radius:8px;padding:0 8px;font-weight:600;background:#fff;";
      sel.innerHTML = '<option value="vi">VI</option><option value="zh">繁體</option><option value="en">EN</option>';
      sel.value = getLang();
      sel.onchange = () => applyI18n(sel.value);
      topRight.prepend(sel);
      topRight.prepend(pill);
    }

    const nav = document.querySelector(".sidebar-nav");
    if (nav && !document.querySelector('.nav-link[data-view="vlog-studio"]')) {
      const testBtn = nav.querySelector('.nav-link[data-view="testlab-panel"]');
      const btn = document.createElement("button");
      btn.className = "nav-link";
      btn.dataset.fixed = "1";
      btn.dataset.view = "vlog-studio";
      btn.innerHTML = '<span class="nav-icon">🎬</span><span>VLog / DIY Studio</span>';
      btn.onclick = () => {
        if (window.Hub && typeof window.Hub.toggleSidebar === "function" && window.innerWidth < 900) {
          // keep clean
        }
        renderVlogStudio();
      };
      if (testBtn) nav.insertBefore(btn, testBtn);
      else nav.appendChild(btn);
    }

    renderQueueBadge();
    applyI18n(getLang());
  }

  window.TopkeyH139 = { enqueueSync, flushQueue, renderVlogStudio, applyI18n, makeShortLink };
  document.addEventListener("DOMContentLoaded", () => {
    injectHeaderControls();
    if (location.hash === "#vlog-studio") renderVlogStudio();
  });
})();


/* AUDIT-FIX PACK (AUD-01..AUD-18 readiness helpers — non-destructive) */
(function () {
  const JURY_KEY = "TOPKEY_H139_JURY_BALLOTS_V1";
  const VOUCHER_KEY = "TOPKEY_H139_FINANCE_VOUCHERS_V1";

  function readJson(key, fallback) {
    try { return JSON.parse(localStorage.getItem(key) || JSON.stringify(fallback)); } catch (_) { return fallback; }
  }
  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
  }

  window.TopkeyAuditPack = {
    version: "VNext-2026.12.18-v10-audit-ready",
    // AUD-10: Multi-judge independent scoring + lock + aggregate
    submitJudgeBallot(eventId, judgeId, scoresObj, lockBallot) {
      const store = readJson(JURY_KEY, {});
      store[eventId] = store[eventId] || { lockedJudges: {}, ballots: {} };
      if (store[eventId].lockedJudges[judgeId]) {
        return { ok: false, error: "BALLOT_LOCKED" };
      }
      store[eventId].ballots[judgeId] = {
        scores: scoresObj || {},
        updatedAt: new Date().toISOString()
      };
      if (lockBallot) store[eventId].lockedJudges[judgeId] = new Date().toISOString();
      writeJson(JURY_KEY, store);
      return { ok: true, data: store[eventId] };
    },
    aggregateJudgeScores(eventId, weights) {
      const store = readJson(JURY_KEY, {})[eventId];
      if (!store || !store.ballots) return { average: 0, count: 0 };
      const judges = Object.keys(store.ballots);
      if (!judges.length) return { average: 0, count: 0 };
      let total = 0, wSum = 0;
      judges.forEach((jid) => {
        const w = Number((weights && weights[jid]) ?? 1);
        const vals = Object.values(store.ballots[jid].scores || {}).map(Number).filter((n) => !Number.isNaN(n));
        const avg = vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : 0;
        total += avg * w;
        wSum += w;
      });
      return { average: wSum ? Number((total / wSum).toFixed(2)) : 0, count: judges.length };
    },
    // AUD-14: Finance voucher workflow
    addVoucher(sportId, voucher) {
      const list = readJson(VOUCHER_KEY, []);
      const item = {
        id: "VC-" + Date.now(),
        sportId,
        status: "DRAFT",
        createdAt: new Date().toISOString(),
        ...voucher
      };
      list.unshift(item);
      writeJson(VOUCHER_KEY, list);
      return item;
    },
    transitionVoucher(voucherId, nextStatus, actor) {
      const allowed = ["DRAFT", "SUBMITTED", "APPROVED", "RECONCILED", "SETTLED"];
      if (!allowed.includes(nextStatus)) return { ok: false, error: "INVALID_STATUS" };
      const list = readJson(VOUCHER_KEY, []);
      const item = list.find((v) => v.id === voucherId);
      if (!item) return { ok: false, error: "NOT_FOUND" };
      item.status = nextStatus;
      item.updatedAt = new Date().toISOString();
      item.updatedBy = actor || "SYSTEM";
      writeJson(VOUCHER_KEY, list);
      return { ok: true, item };
    },
    // AUD-11: TikTok Stats Reader V2 contract wrapper with OCR fallback marker
    async fetchTikTokStatsV2(url, opts) {
      const endpoint = (opts && opts.endpoint) || "";
      if (!endpoint) {
        return { ok: false, source: "MANUAL_OR_OCR_FALLBACK", fetchedAt: new Date().toISOString(), url };
      }
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), (opts && opts.timeoutMs) || 8000);
      try {
        const res = await fetch(endpoint + "?url=" + encodeURIComponent(url), { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return { ok: false, status: res.status, source: "V2_ERROR_OCR_FALLBACK", fetchedAt: new Date().toISOString() };
        const json = await res.json();
        return { ok: true, source: "TIKTOK_STATS_V2", fetchedAt: new Date().toISOString(), data: json };
      } catch (err) {
        clearTimeout(timer);
        return { ok: false, error: String(err), source: "TIMEOUT_OCR_FALLBACK", fetchedAt: new Date().toISOString() };
      }
    },
    // AUD-16: Full local backup export
    exportBackupBundle() {
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && (k.startsWith("TOPKEY_") || k.startsWith("topkey_"))) {
          dump[k] = localStorage.getItem(k);
        }
      }
      return { exportedAt: new Date().toISOString(), version: this.version, keys: Object.keys(dump).length, data: dump };
    }
  };
})();
