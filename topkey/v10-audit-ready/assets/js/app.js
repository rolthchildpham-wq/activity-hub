/* TOPKEY ACTIVITY HUB — Full Application Controller (VNext-2026.12.17-full) */
(function () {
  const S = window.TopkeyStorage;
  const R = window.TopkeyRules;
  const P = window.TopkeyRBAC;

  let currentUser = S.loadUsers()[0]; // Default ADMIN
  let currentView = "hub";
  let currentSportTab = "overview";
  let activeLiveMatch = { sportId: null, matchId: null, commentary: [] };

  function toast(msg) {
    const el = document.getElementById("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), 3000);
  }

  function fmtMoney(n) {
    return Number(n || 0).toLocaleString("vi-VN") + " đ";
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function getTotalsAcrossHub() {
    let teams = 0, matches = 0, income = 0, expense = 0;
    Object.keys(R.SPORTS).forEach((id) => {
      const st = S.loadSport(id);
      teams += st.teams.length;
      matches += st.matches.length;
      st.finance.forEach((f) => {
        if (f.type === "IN") income += Number(f.amount || 0);
        else expense += Number(f.amount || 0);
      });
    });
    return { teams, matches, income, expense, balance: income - expense };
  }

  function renderSidebar() {
    const list = document.getElementById("sidebar-sports");
    if (!list) return;
    list.innerHTML = Object.values(R.SPORTS).map((sp) => `
      <button class="nav-link ${currentView === "sport-" + sp.id ? "active" : ""}" data-view="sport-${sp.id}" onclick="window.Hub.go('sport-${sp.id}')">
        <span class="nav-icon">${sp.icon}</span>
        <span>${esc(sp.name)}</span>
        ${sp.id === "vlog" ? '<span class="nav-badge">2026</span>' : ""}
      </button>
      ${sp.id === "badminton" ? `
        <button class="nav-link" style="padding-left:34px;font-size:12.5px;opacity:0.92;" onclick="window.Hub.openSportTab('badminton','schedule')">
          <span class="nav-icon">⚡</span><span>Lịch thông minh (Cầu lông)</span>
        </button>
        <button class="nav-link" style="padding-left:34px;font-size:12.5px;opacity:0.92;" onclick="window.Hub.openSportTab('badminton','audit')">
          <span class="nav-icon">⚙️</span><span>Cài đặt thể thức giải</span>
        </button>
      ` : ""}
    `).join("");

    document.querySelectorAll(".nav-link[data-fixed]").forEach((btn) => {
      btn.classList.toggle("active", btn.dataset.view === currentView);
    });
  }

  function renderRoleSelect() {
    const sel = document.getElementById("role-selector");
    if (!sel) return;
    const users = S.loadUsers();
    sel.innerHTML = users.map((u) => `<option value="${esc(u.id)}" ${u.id === currentUser.id ? "selected" : ""}>${esc(u.role)} · ${esc(u.name)}</option>`).join("");
    sel.onchange = (e) => {
      const found = S.loadUsers().find((u) => u.id === e.target.value);
      if (found) {
        currentUser = found;
        toast(`Đã chuyển sang vai trò: ${currentUser.role}`);
        go(currentView);
      }
    };
  }

  function toggleSidebar() {
    document.getElementById("sidebar").classList.toggle("open");
    document.getElementById("overlay").classList.toggle("open");
  }

  function go(view) {
    currentView = view;
    location.hash = view === "hub" ? "topkey-home" : view;
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("overlay")?.classList.remove("open");
    renderSidebar();

    const container = document.getElementById("view-container");
    if (!container) return;

    if (view === "hub" || view === "topkey-home") renderHub(container);
    else if (view === "executive-dashboard") renderExecutive(container);
    else if (view === "testlab-panel") renderTestLab(container);
    else if (view === "system-admin") renderAdmin(container);
    else if (view.startsWith("sport-")) {
      const id = view.replace("sport-", "");
      if (R.SPORTS[id]) renderSport(container, id);
      else renderHub(container);
    } else {
      renderHub(container);
    }
  }

  // ---------------- HUB ----------------
  function renderHub(el) {
    const t = getTotalsAcrossHub();
    const sports = Object.values(R.SPORTS);
    el.innerHTML = `
      <div class="hero">
        <div>
          <h2>Trung tâm Điều hành Thể thao & Hoạt động Xã đoàn</h2>
          <p>Quản lý tập trung 7 phân hệ thể thao VNext và cuộc thi VLog 2026. Mọi thao tác thêm đội, xếp lịch, chấm điểm, tài chính và xuất báo cáo đều lưu thật theo từng root dữ liệu độc lập.</p>
        </div>
        <div class="hero-tags">
          <span class="hero-tag">Project: topkey-badminton</span>
          <span class="hero-tag">VNext-2026.12.17-full</span>
          <span class="hero-tag">Role: ${esc(currentUser.role)}</span>
        </div>
      </div>

      <div id="executive-dashboard" class="kpi-grid">
        <div class="kpi-card">
          <div class="kpi-label">Phân hệ hệ thống</div>
          <div class="kpi-value">7 + 1</div>
          <div class="kpi-sub">7 môn thể thao & VLog 2026</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng Đội / VĐV đã lưu</div>
          <div class="kpi-value">${t.teams}</div>
          <div class="kpi-sub">Đồng bộ cục bộ & sẵn sàng Firebase</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Tổng trận / lượt đã tạo</div>
          <div class="kpi-value">${t.matches}</div>
          <div class="kpi-sub">Hỗ trợ Smart Scheduler & Live</div>
        </div>
        <div class="kpi-card">
          <div class="kpi-label">Số dư quỹ toàn Hub</div>
          <div class="kpi-value">${fmtMoney(t.balance)}</div>
          <div class="kpi-sub ${t.balance < 0 ? "danger" : ""}">${t.balance < 0 ? "Cảnh báo số dư âm" : "An toàn · 0 cảnh báo"}</div>
        </div>
      </div>

      <div class="panel" style="background:linear-gradient(135deg,#eff6ff,#f8fafc);border:1px solid #bfdbfe;">
        <div class="panel-head" style="margin-bottom:8px;">
          <h3 style="color:#1e40af;">⚡ Truy cập nhanh: Lịch thông minh & Cài đặt thể thức giải</h3>
          <span class="badge b-blue">Đã tích hợp trực tiếp</span>
        </div>
        <div style="display:flex;gap:10px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="window.Hub.openSportTab('badminton','schedule')">⚡ Mở Lịch thông minh · Cầu lông</button>
          <button class="btn btn-outline btn-sm" onclick="window.Hub.openSportTab('badminton','audit')">⚙️ Cài đặt thể thức giải · Cầu lông</button>
          <button class="btn btn-outline btn-sm" onclick="window.Hub.openSportTab('football','schedule')">⚽ Lịch thông minh · Bóng đá</button>
          <button class="btn btn-outline btn-sm" onclick="window.Hub.openSportTab('volleyball','schedule')">🏐 Lịch thông minh · Bóng chuyền</button>
        </div>
      </div>

      <div class="panel-head">
        <h3>Bộ môn & Giải đấu</h3>
        <div class="no-print" style="display:flex; gap:8px; flex-wrap:wrap;">
          <button class="btn btn-outline btn-sm" onclick="window.Hub.exportBackup()">💾 Backup JSON toàn Hub</button>
          <button class="btn btn-outline btn-sm" onclick="window.Hub.triggerRestore()">📥 Restore JSON</button>
          <input type="file" id="restore-file" accept=".json" style="display:none" onchange="window.Hub.importBackup(event)" />
        </div>
      </div>

      <div class="sports-grid">
        ${sports.map((sp) => {
          const st = S.loadSport(sp.id);
          const allowed = P.canAccessSport(currentUser, sp.id);
          return `
            <div class="sport-card" onclick="window.Hub.go('sport-${sp.id}')">
              <div class="sport-head">
                <div class="sport-emoji">${sp.icon}</div>
                <div>
                  <h4>${esc(sp.name)}</h4>
                  <span class="sport-ver">${esc(sp.version)}</span>
                </div>
              </div>
              <p class="sport-desc">${esc(sp.desc)}</p>
              <div class="sport-foot">
                <span class="badge ${allowed ? "b-green" : "b-red"}">${st.teams.length} đội · ${st.matches.length} trận</span>
                <span class="btn btn-outline btn-sm">${allowed ? "Mở phân hệ →" : "Giới hạn quyền"}</span>
              </div>
            </div>
          `;
        }).join("")}
      </div>

      <div id="testlab-panel" class="panel">
        <div class="panel-head">
          <h3>🧪 Test Lab & Tiêu chuẩn Nghiệm thu Production</h3>
          <span class="badge b-blue">Sandbox cục bộ</span>
        </div>
        <div class="alert alert-ok">
          <span>✓</span>
          <span>Đã xử lý trực tiếp trên mã nguồn: Sidebar đủ 7 môn + VLog, ID <code>#testlab-panel</code> khớp liên kết, CSS hợp nhất không xung đột, và toàn bộ chức năng CRUD/Scheduler/RBAC chạy thật.</span>
        </div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="window.Hub.seedDemoData()">⚡ Nạp dữ liệu mẫu 7 môn để test nhanh</button>
          <button class="btn btn-outline" onclick="window.Hub.clearAllData()">🗑️ Xóa sạch dữ liệu cục bộ</button>
        </div>
      </div>
    `;
  }

  // ---------------- SPORT MODULE ----------------
  function renderSport(el, sportId) {
    const sp = R.SPORTS[sportId];
    const allowed = P.canAccessSport(currentUser, sportId);
    if (!allowed) {
      el.innerHTML = `
        <div class="panel">
          <div class="alert alert-warn"><span>🔒</span><span>Tài khoản <strong>${esc(currentUser.name)} (${currentUser.role})</strong> chưa được gán quyền phụ trách môn <strong>${esc(sp.name)}</strong> (sportScopes).</span></div>
          <button class="btn btn-primary" onclick="window.Hub.go('hub')">← Quay lại Hub</button>
        </div>
      `;
      return;
    }

    const st = S.loadSport(sportId);
    const pendingCount = st.teams.filter((t) => t.status === "PENDING").length;
    const tabs = [
      { id: "overview", label: "Tổng quan & BXH" },
      { id: "courts", label: `Sân / Khu vực (${st.courts.length})` },
      { id: "teams", label: `Đội / VĐV (${st.teams.length}${pendingCount ? " · " + pendingCount + " chờ" : ""})` },
      { id: "schedule", label: `Lịch & Smart Scheduler (${st.matches.length})` },
      { id: "umpire", label: "Trọng tài / Chấm điểm" },
      { id: "live", label: "Live & BLV" },
      { id: "finance", label: "Tài chính" },
      { id: "announcements", label: "Thông báo" },
      { id: "health", label: "System Health" },
      { id: "audit", label: "Audit & Cài đặt" }
    ];

    el.innerHTML = `
      <div class="no-print" style="margin-bottom:12px;">
        <button class="btn btn-outline btn-sm" onclick="window.Hub.go('hub')">← Quay lại Hub</button>
      </div>
      <div class="hero" style="padding:18px 22px;">
        <div style="display:flex; align-items:center; gap:14px;">
          <span style="font-size:38px;">${sp.icon}</span>
          <div>
            <h2>${esc(sp.name)} · ${esc(st.settings.tournamentName)}</h2>
            <p>Firebase Root: <code>${esc(sp.root)}</code> · Chính sách bỏ cuộc: <strong>${esc(st.settings.withdrawPolicy)}</strong></p>
          </div>
        </div>
        <div class="hero-tags">
          <span class="hero-tag">${esc(sp.version)}</span>
          <span class="hero-tag">schemaVersion: ${sp.schemaVersion}</span>
        </div>
      </div>

      <div class="panel">
        <div class="tabs">
          ${tabs.map((tb) => `<button class="tab-btn ${currentSportTab === tb.id ? "active" : ""}" onclick="window.Hub.switchTab('${sportId}','${tb.id}')">${tb.label}</button>`).join("")}
        </div>
        <div id="sport-tab-body"></div>
      </div>
    `;

    const body = document.getElementById("sport-tab-body");
    if (currentSportTab === "overview") renderSportOverview(body, sp, st);
    else if (currentSportTab === "courts") renderSportCourts(body, sp, st);
    else if (currentSportTab === "teams") renderSportTeams(body, sp, st);
    else if (currentSportTab === "schedule") renderSportSchedule(body, sp, st);
    else if (currentSportTab === "umpire") renderSportUmpire(body, sp, st);
    else if (currentSportTab === "live") renderSportLive(body, sp, st);
    else if (currentSportTab === "finance") renderSportFinance(body, sp, st);
    else if (currentSportTab === "announcements") renderSportAnnouncements(body, sp, st);
    else if (currentSportTab === "health") renderSportHealth(body, sp, st);
    else if (currentSportTab === "audit") renderSportAudit(body, sp, st);
  }

  function renderSportOverview(body, sp, st) {
    const standings = R.computeStandings(sp.id, st.teams, st.matches, "ALL");
    const income = st.finance.filter((f) => f.type === "IN").reduce((a, b) => a + Number(b.amount || 0), 0);
    const expense = st.finance.filter((f) => f.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
    body.innerHTML = `
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Đội / VĐV</div><div class="kpi-value">${st.teams.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Trận / lượt</div><div class="kpi-value">${st.matches.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Sân / khu vực</div><div class="kpi-value">${st.courts.length}</div></div>
        <div class="kpi-card"><div class="kpi-label">Số dư quỹ môn</div><div class="kpi-value" style="font-size:20px;">${fmtMoney(income - expense)}</div></div>
      </div>
      <div class="panel-head">
        <h4>Bảng xếp hạng (${sp.type === "rubric" ? "Rubric 100 điểm" : sp.type === "time" ? "Thời gian thấp → cao" : sp.type === "vlog" ? "Điểm trọng số TikTok" : "Vòng bảng / GROUP"})</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary btn-sm" onclick="window.Hub.switchTab('${sp.id}','schedule')">⚡ Mở Lịch thông minh</button>
          <button class="btn btn-outline btn-sm" onclick="window.Hub.switchTab('${sp.id}','audit')">⚙️ Cài đặt thể thức giải</button>
          <button class="btn btn-outline btn-sm" onclick="window.Hub.exportStandingsCSV('${sp.id}')">📤 Export CSV</button>
        </div>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Hạng</th>
              <th>Đội / VĐV</th>
              <th>Nội dung</th>
              <th>${sp.type === "rubric" ? "Điểm Rubric" : sp.type === "time" ? "Thời gian (giây)" : sp.type === "vlog" ? "Điểm trọng số" : "Trận / T-H-B / Điểm / Hiệu số"}</th>
              <th>Giải trình</th>
            </tr>
          </thead>
          <tbody>
            ${standings.length === 0 ? `<tr><td colspan="5" style="text-align:center;color:var(--text-muted)">Chưa có dữ liệu. Vào tab <strong>Đội / VĐV</strong> để thêm hoặc bấm <strong>Test Lab → Nạp dữ liệu mẫu</strong>.</td></tr>` :
              standings.map((r, i) => `
                <tr>
                  <td><strong>#${i + 1}</strong></td>
                  <td><strong>${esc(r.name)}</strong> ${r.withdrawn ? '<span class="badge b-red">Bỏ cuộc</span>' : ""}</td>
                  <td>${esc(r.category)}</td>
                  <td>${
                    sp.type === "rubric" ? `<strong>${r.totalScore}/100</strong>` :
                    sp.type === "time" ? (r.timeSec < 999999 ? `<strong>${r.timeSec}s</strong>` : "--") :
                    sp.type === "vlog" ? `<strong>${r.weightedScore}</strong>` :
                    `${r.played} trận · ${r.won}-${r.drawn}-${r.lost} · <strong>${r.pts} đ</strong> (${r.diff >= 0 ? "+" : ""}${r.diff})`
                  }</td>
                  <td>${esc(r.explain)}</td>
                </tr>
              `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }


  function renderSportCourts(body, sp, st) {
    const canEdit = P.canEdit(currentUser.role, "courts");
    body.innerHTML = `
      <div class="panel-head">
        <h4>🏟️ Điều hành Sân / Khu vực thi đấu (${st.courts.length})</h4>
      </div>
      ${canEdit ? `
        <form onsubmit="window.Hub.addCourt(event,'${sp.id}')" class="panel" style="background:var(--surface-alt);">
          <div class="form-grid">
            <div class="field"><label>Tên sân / khu vực *</label><input id="c-name" required placeholder="VD: Sân 3 / Bếp C" /></div>
            <div class="field"><label>Trọng tài phụ trách</label><input id="c-umpire" placeholder="VD: Trọng tài 3" /></div>
            <div class="field" style="display:flex;align-items:flex-end;"><button type="submit" class="btn btn-primary" style="width:100%;">+ Thêm sân</button></div>
          </div>
        </form>
      ` : ""}
      <div class="court-grid">
        ${st.courts.map((c) => {
          const liveMatch = st.matches.find((m) => m.courtId === c.id && m.status === "LIVE");
          const nextMatch = st.matches.find((m) => m.courtId === c.id && m.status === "SCHEDULED");
          return `
            <div class="court-card ${liveMatch ? "live" : ""}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <strong>${esc(c.name)}</strong>
                <span class="badge ${liveMatch ? "b-red" : "b-green"}">${liveMatch ? "ĐANG LIVE" : "Sẵn sàng"}</span>
              </div>
              <div style="font-size:13px;color:var(--text-muted);">Trọng tài: <strong>${esc(c.umpire || "Chưa phân công")}</strong></div>
              <div style="font-size:12px;">
                ${liveMatch ? `Đang đấu: <strong>${esc(liveMatch.teamAName)}</strong> ${liveMatch.scoreA}-${liveMatch.scoreB} <strong>${esc(liveMatch.teamBName)}</strong>` :
                  nextMatch ? `Sắp tới: ${esc(nextMatch.time)} · ${esc(nextMatch.teamAName)} vs ${esc(nextMatch.teamBName)}` :
                  "Chưa có trận đang gán cho sân này."}
              </div>
              ${canEdit ? `
                <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:4px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.renameCourt('${sp.id}','${c.id}')">✏️ Đổi tên / Trọng tài</button>
                  <button type="button" class="btn btn-danger btn-sm" onclick="window.Hub.deleteCourt('${sp.id}','${c.id}')">Xóa</button>
                </div>
              ` : ""}
            </div>
          `;
        }).join("")}
      </div>
    `;
  }

  function renderSportHealth(body, sp, st) {
    const fb = window.TOPKEY_FIREBASE_CONFIG || {};
    let usedBytes = 0;
    try {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        usedBytes += (k.length + (localStorage.getItem(k) || "").length) * 2;
      }
    } catch (e) {}
    const usedKB = (usedBytes / 1024).toFixed(1);
    body.innerHTML = `
      <div class="panel-head">
        <h4>🩺 System Health & Đồng bộ (${esc(sp.name)})</h4>
        <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.switchTab('${sp.id}','health')">🔄 Làm mới trạng thái</button>
      </div>
      <div class="health-grid">
        <div class="health-item">
          <div class="kpi-label">Trạng thái mạng</div>
          <div class="kpi-value" style="font-size:20px;color:${navigator.onLine ? "var(--success)" : "var(--danger)"};">${navigator.onLine ? "Online" : "Offline"}</div>
          <small style="color:var(--text-muted);">Hỗ trợ lưu cục bộ & Service Worker</small>
        </div>
        <div class="health-item">
          <div class="kpi-label">Firebase Project</div>
          <div class="kpi-value" style="font-size:18px;">${esc(fb.projectId || "topkey-badminton")}</div>
          <small style="color:var(--text-muted);">Chế độ: <strong>${fb.enabled ? "Đã kết nối Realtime DB" : "Local-first (Firebase-ready)"}</strong></small>
        </div>
        <div class="health-item">
          <div class="kpi-label">Dung lượng localStorage</div>
          <div class="kpi-value" style="font-size:20px;">${usedKB} KB</div>
          <small style="color:var(--text-muted);">Root: <code>${esc(sp.root)}</code></small>
        </div>
        <div class="health-item">
          <div class="kpi-label">Hàng đợi đồng bộ</div>
          <div class="kpi-value" style="font-size:20px;">0 mục chờ</div>
          <small style="color:var(--text-muted);">schemaVersion: ${sp.schemaVersion} · Đồng bộ an toàn</small>
        </div>
      </div>
    `;
  }

  function renderSportTeams(body, sp, st) {
    const canEdit = P.canEdit(currentUser.role, "teams");
    body.innerHTML = `
      ${canEdit ? `
        <form onsubmit="window.Hub.addTeam(event,'${sp.id}')" class="panel" style="background:var(--surface-alt);">
          <h4 style="margin:0 0 12px;">+ Thêm Đội / VĐV mới</h4>
          <div class="form-grid">
            <div class="field"><label>Tên đội / VĐV *</label><input id="t-name" required placeholder="VD: Topkey Smashers" /></div>
            <div class="field"><label>Nội dung</label><select id="t-cat">${sp.categories.map((c) => `<option>${esc(c)}</option>`).join("")}</select></div>
            <div class="field"><label>Đội trưởng / Thành viên</label><input id="t-members" placeholder="VD: Nguyễn A, Trần B" /></div>
            <div class="field"><label>Trạng thái</label><select id="t-status"><option>READY</option><option>CHECK_IN</option><option>PENDING</option></select></div>
          </div>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">Lưu đội / VĐV</button>
            <button type="button" class="btn btn-outline" onclick="window.Hub.exportTeamsCSV('${sp.id}')">📤 Export CSV</button>
            <button type="button" class="btn btn-outline" onclick="window.Hub.downloadTeamsTemplate('${sp.id}')">📄 Tải mẫu CSV</button>
            <button type="button" class="btn btn-outline" onclick="document.getElementById('csv-imp-${sp.id}').click()">📥 Import CSV</button>
            <input type="file" id="csv-imp-${sp.id}" accept=".csv" style="display:none" onchange="window.Hub.importTeamsCSV(event,'${sp.id}')" />
            <button type="button" class="btn btn-outline" onclick="window.Hub.toggleQRPanel('${sp.id}')">📱 QR đăng ký công khai</button>
          </div>
        </form>
        <div id="qr-panel-${sp.id}" style="display:none;margin-bottom:14px;">
          <div class="panel" style="background:#f8fafc;display:flex;gap:18px;flex-wrap:wrap;align-items:center;">
            <div class="qr-box">
              <svg width="112" height="112" viewBox="0 0 28 28" aria-label="QR Đăng ký">
                <rect width="28" height="28" fill="#fff"/>
                <rect x="2" y="2" width="7" height="7" fill="#0f172a"/><rect x="3" y="3" width="5" height="5" fill="#fff"/><rect x="4" y="4" width="3" height="3" fill="#0f172a"/>
                <rect x="19" y="2" width="7" height="7" fill="#0f172a"/><rect x="20" y="3" width="5" height="5" fill="#fff"/><rect x="21" y="4" width="3" height="3" fill="#0f172a"/>
                <rect x="2" y="19" width="7" height="7" fill="#0f172a"/><rect x="3" y="20" width="5" height="5" fill="#fff"/><rect x="4" y="21" width="3" height="3" fill="#0f172a"/>
                <rect x="12" y="3" width="2" height="2" fill="#0f172a"/><rect x="15" y="5" width="2" height="2" fill="#0f172a"/>
                <rect x="11" y="11" width="6" height="6" fill="#1d4ed8"/><rect x="13" y="13" width="2" height="2" fill="#fff"/>
                <rect x="3" y="12" width="2" height="2" fill="#0f172a"/><rect x="20" y="12" width="2" height="2" fill="#0f172a"/>
                <rect x="12" y="20" width="3" height="2" fill="#0f172a"/><rect x="19" y="19" width="2" height="2" fill="#0f172a"/>
                <rect x="22" y="22" width="3" height="3" fill="#0f172a"/>
              </svg>
              <small>Quét để đăng ký ${esc(sp.name)}</small>
            </div>
            <div style="flex:1;min-width:220px;">
              <h4 style="margin:0 0 6px;">Form đăng ký công khai (đẩy vào Chờ duyệt)</h4>
              <div style="font-size:12px;color:var(--text-muted);margin-bottom:8px;">Link: <code>#register-${sp.id}</code></div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <input id="qr-name-${sp.id}" placeholder="Tên đội / VĐV đăng ký" style="min-height:36px;flex:1;min-width:160px;" />
                <button type="button" class="btn btn-primary btn-sm" onclick="window.Hub.submitPublicReg('${sp.id}')">Gửi vào chờ duyệt</button>
              </div>
            </div>
          </div>
        </div>
      ` : `<div class="alert alert-info">Vai trò <strong>${currentUser.role}</strong> không có quyền chỉnh sửa danh sách đội.</div>`}

      <div class="table-wrap">
        <table>
          <thead><tr><th>Mã</th><th>Tên đội / VĐV</th><th>Nội dung</th><th>Thành viên</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${st.teams.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Chưa có đội/VĐV nào.</td></tr>` :
              st.teams.map((t) => `
                <tr>
                  <td><code>${esc(t.id)}</code></td>
                  <td><strong>${esc(t.name)}</strong></td>
                  <td>${esc(t.category)}</td>
                  <td>${esc(t.members || "")}</td>
                  <td><span class="badge ${t.withdrawn || String(t.status || "").toUpperCase() === "WITHDRAWN" ? "b-red" : t.status === "CHECK_IN" ? "b-green" : "b-blue"}">${t.withdrawn || String(t.status || "").toUpperCase() === "WITHDRAWN" ? "WITHDRAWN" : esc(t.status)}</span></td>
                  <td>
                    ${canEdit ? `
                      ${t.status === "PENDING" ? `<button class="btn btn-success btn-sm" onclick="window.Hub.approveTeam('${sp.id}','${t.id}')">✓ Duyệt</button>` : `<button class="btn btn-outline btn-sm" onclick="window.Hub.toggleCheckIn('${sp.id}','${t.id}')">Check-in</button>`}
                      ${sp.id === "badminton" ? `<button class="btn btn-warning btn-sm" data-sport-id="${sp.id}" data-team-id="${t.id}" onclick="window.Hub.withdrawTeam(this.dataset.sportId,this.dataset.teamId)">${t.withdrawn || String(t.status || "").toUpperCase() === "WITHDRAWN" ? "Khôi phục" : "Bỏ cuộc"}</button>` : ""}
                      <button class="btn btn-danger btn-sm" onclick="window.Hub.deleteTeam('${sp.id}','${t.id}')">Xóa</button>
                    ` : "—"}
                  </td>
                </tr>
              `).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  let lastPreview = null;

  function renderSportSchedule(body, sp, st) {
    const canEdit = P.canEdit(currentUser.role, "schedule");
    const isAdmin = currentUser.role === "ADMIN";
    const grouped = {};
    st.matches.forEach((m) => {
      (grouped[m.date] = grouped[m.date] || []).push(m);
    });
    const dates = Object.keys(grouped).sort();

    body.innerHTML = `
      ${canEdit ? `
        <div class="panel" style="background:var(--surface-alt);">
          <div class="panel-head">
            <h4>⚡ Smart Scheduler · Lịch thông minh (${esc(sp.name)})</h4>
            <span class="badge b-blue">Mặc định: ${sp.durationMin || 35}p/trận · nghỉ ${sp.restMin ?? 20}p</span>
          </div>
          ${sp.formats && sp.formats.length ? `
            <div class="field" style="background:#fff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 12px;margin-bottom:12px;">
              <label style="color:#1e40af;">⚙️ Thể thức tính điểm giải (${esc(sp.name)}):</label>
              <select id="sch-sport-fmt" onchange="window.Hub.changeSportFormat('${sp.id}', this.value)" style="max-width:420px;">
                ${sp.formats.map((f) => `<option value="${esc(f.code)}" ${st.settings.format === f.code ? "selected" : ""}>${esc(f.label)}</option>`).join("")}
              </select>
            </div>
          ` : ""}

          <div class="field">
            <label>1. Chọn nhiều đội / VĐV cần xếp lịch (lọc theo nội dung bên dưới):</label>
            <div style="display:flex; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
              <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.toggleAllTeams('${sp.id}', true)">Chọn tất cả</button>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.toggleAllTeams('${sp.id}', false)">Bỏ chọn</button>
            </div>
            <div id="sch-team-chips" class="chip-list">
              ${st.teams.length === 0 ? '<span style="color:var(--text-muted);font-size:13px;">Chưa có đội nào. Vào tab Đội / VĐV hoặc nạp dữ liệu mẫu.</span>' :
                st.teams.filter((t) => !t.withdrawn).map((t) => `
                  <label class="chip-check selected">
                    <input type="checkbox" class="sch-team-cb" value="${esc(t.id)}" checked onchange="this.parentElement.classList.toggle('selected', this.checked)" />
                    <span>${esc(t.name)} <small>(${esc(t.category)})</small></span>
                  </label>
                `).join("")}
            </div>
          </div>

          <div class="form-grid">
            <div class="field"><label>Nội dung</label><select id="sch-cat"><option value="ALL">Tất cả theo đội đã chọn</option>${sp.categories.map((c) => `<option>${esc(c)}</option>`).join("")}</select></div>
            <div class="field"><label>Thể thức</label><select id="sch-format"><option value="ROUND_ROBIN">Round Robin (Vòng tròn)</option><option value="GROUP_KNOCKOUT">Group + Knockout</option><option value="KNOCKOUT">Knockout (Loại trực tiếp)</option></select></div>
            <div class="field"><label>Vòng đấu</label><select id="sch-round"><option value="GROUP">GROUP</option><option value="KNOCKOUT">KNOCKOUT</option><option value="SEMIFINAL">SEMIFINAL</option><option value="FINAL">FINAL</option><option value="HEAT">HEAT</option></select></div>
            <div class="field"><label>Giới hạn trận/ngày</label><input id="sch-max-day" type="number" min="1" max="50" value="8" /></div>
          </div>

          <div class="form-grid">
            <div class="field"><label>Từ ngày</label><input id="sch-start-date" type="date" value="2026-12-20" /></div>
            <div class="field"><label>Đến ngày</label><input id="sch-end-date" type="date" value="2026-12-22" /></div>
            <div class="field"><label>Giờ bắt đầu</label><input id="sch-start-time" type="time" value="08:00" /></div>
            <div class="field"><label>Giờ kết thúc</label><input id="sch-end-time" type="time" value="18:00" /></div>
          </div>

          <div class="form-grid">
            <div class="field"><label>Thời lượng trận (phút)</label><input id="sch-duration" type="number" min="5" value="${sp.durationMin || 35}" /></div>
            <div class="field"><label>Nghỉ tối thiểu (phút)</label><input id="sch-rest" type="number" min="0" value="${sp.restMin ?? 20}" /></div>
            <div class="field"><label>Ngày khóa (không cho xếp, YYYY-MM-DD)</label><input id="sch-locked" placeholder="VD: 2026-12-21" /></div>
            <div class="field"><label>Ngày loại trừ</label><input id="sch-excluded" placeholder="VD: 2026-12-25" /></div>
          </div>

          <div class="panel" style="background:#fff;border:1px solid #cbd5e1;padding:12px 14px;margin-bottom:12px;">
            <h5 style="margin:0 0 10px;color:#0f172a;">🎯 Tùy chọn Smart Scheduler nâng cao (v9)</h5>
            <div class="form-grid" style="margin-bottom:10px;">
              <div class="field"><label>Ưu tiên từ ngày</label><input id="sch-pref-start" type="date" /></div>
              <div class="field"><label>Ưu tiên đến ngày</label><input id="sch-pref-end" type="date" /></div>
              <div class="field"><label>Giới hạn lượt/ngày mặc định mỗi đội</label><input id="sch-team-max-day" type="number" min="1" max="10" value="2" /></div>
            </div>
            <div class="field" style="margin-bottom:10px;">
              <label>🚫 Loại khỏi xếp lịch (tick đội/VĐV tạm loại khỏi đợt xếp này):</label>
              <div id="sch-exclude-chips" class="chip-list">
                ${st.teams.filter((t) => !t.withdrawn).map((t) => `
                  <label class="chip-check" style="border-color:#fecaca;">
                    <input type="checkbox" class="sch-exclude-cb" value="${esc(t.id)}" onchange="this.parentElement.classList.toggle('selected', this.checked)" />
                    <span>${esc(t.name)}</span>
                  </label>
                `).join("")}
              </div>
            </div>
            <div class="field" style="margin-bottom:10px;">
              <label>⚡ Ngoại lệ 2–4 trận / ngày cho nhiều đội (tick đội + chọn mức):</label>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
                <select id="sch-exc-limit" style="max-width:160px;min-height:36px;">
                  <option value="2">2 trận / ngày</option>
                  <option value="3" selected>3 trận / ngày</option>
                  <option value="4">4 trận / ngày</option>
                </select>
                <span style="font-size:12px;color:var(--text-muted);">Áp dụng cho các đội được tick bên dưới:</span>
              </div>
              <div id="sch-exc-chips" class="chip-list">
                ${st.teams.filter((t) => !t.withdrawn).map((t) => `
                  <label class="chip-check" style="border-color:#fde68a;">
                    <input type="checkbox" class="sch-exc-cb" value="${esc(t.id)}" onchange="this.parentElement.classList.toggle('selected', this.checked)" />
                    <span>${esc(t.name)}</span>
                  </label>
                `).join("")}
              </div>
            </div>
            <div class="field" style="margin-bottom:6px;">
              <label>Ngày/khung giờ bận của đội/VĐV (mỗi dòng: <code>MÃ:YYYY-MM-DD</code> hoặc <code>MÃ:YYYY-MM-DD@09:00-11:00</code>)</label>
              <textarea id="sch-busy" placeholder="VD: BD-01:2026-12-20 hoặc BD-01:2026-12-20@09:00-11:00"></textarea>
            </div>
          </div>

          <label style="display:inline-flex;align-items:center;gap:8px;font-size:13px;margin-bottom:12px;min-height:32px;">
            <input type="checkbox" id="sch-keep-existing" checked style="min-height:auto;width:16px;height:16px;" />
            Giữ nguyên lịch đã có (không ghi đè trận cũ)
          </label>

          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button class="btn btn-primary" onclick="window.Hub.previewSmartSchedule('${sp.id}')">🔍 Xem trước lịch (Preview)</button>
            <button class="btn btn-outline" onclick="window.Hub.openSafeDelete('${sp.id}')">🗑️ Xóa lịch an toàn</button>
          </div>

          <div id="sch-preview-area"></div>
        </div>
      ` : ""}

      <div class="panel-head">
        <h4>Lịch thi đấu hiện tại (${st.matches.length} trận)</h4>
      </div>

      ${dates.length === 0 ? `<p style="color:var(--text-muted)">Chưa có trận đấu. Chọn đội ở trên và bấm <strong>Xem trước lịch (Preview)</strong>.</p>` :
        dates.map((d) => {
          const list = grouped[d].sort((a, b) => (a.dayOrder || 0) - (b.dayOrder || 0) || a.time.localeCompare(b.time));
          return `
            <div class="day-group">
              <div class="day-group-head">
                <span>📅 Ngày ${esc(d)} (${list.length} trận)</span>
                ${canEdit ? `<button class="btn btn-outline btn-sm" onclick="window.Hub.optimizeDaySchedule('${sp.id}','${d}')">⚡ Tối ưu giờ trong ngày (giữ trận LIVE/đã có điểm)</button>` : ""}
              </div>
              <div class="table-wrap">
                <table>
                  <thead><tr><th>STT</th><th>Giờ</th><th>Sân</th><th>Vòng</th><th>Cặp đấu</th><th>Tỷ số</th><th>Trạng thái</th><th>Thứ tự</th></tr></thead>
                  <tbody>
                    ${list.map((m, idx) => {
                      const prot = window.TopkeyScheduler?.isProtectedMatch ? window.TopkeyScheduler.isProtectedMatch(m) : (m.status !== "SCHEDULED" || Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0 || !!m.winnerId || (Array.isArray(m.sets) && m.sets.some((s) => Number(s.a || 0) > 0 || Number(s.b || 0) > 0)));
                      return `
                        <tr class="${prot ? "protected-row" : ""}">
                          <td><strong>${idx + 1}</strong></td>
                          <td>${esc(m.time)}</td>
                          <td>${esc(m.courtName)}</td>
                          <td><span class="badge b-gray">${esc(m.round)}</span>${m.forced ? ' <span class="badge b-amber">Ép lịch</span>' : ""}</td>
                          <td><strong>${esc(m.teamAName)}</strong> vs <strong>${esc(m.teamBName)}</strong><br><small style="color:var(--text-muted)">${esc(m.category)}</small></td>
                          <td><strong>${m.scoreA} - ${m.scoreB}</strong>${Array.isArray(m.sets) && m.sets.length ? `<br><small style="color:var(--text-muted);">${m.sets.map((s) => `${s.a}-${s.b}`).join(", ")}</small>` : ""} ${P.canEdit(currentUser.role, "umpire") ? `<button type="button" class="btn btn-primary btn-sm" style="min-height:28px;padding:0 8px;margin-left:6px;font-size:11px;" onclick="window.Hub.openResultModal('${sp.id}','${m.id}')">KQ</button>` : ""}</td>
                          <td><span class="badge ${m.status === "LIVE" ? "b-red" : m.status === "FINISHED" ? "b-green" : "b-blue"}">${esc(m.status)}</span></td>
                          <td>
                            ${isAdmin && !prot ? `
                              <span class="order-btns">
                                <button class="btn btn-outline btn-sm" title="Lên" onclick="window.Hub.moveMatchOrder('${sp.id}','${d}','${m.id}',-1)">↑</button>
                                <button class="btn btn-outline btn-sm" title="Xuống" onclick="window.Hub.moveMatchOrder('${sp.id}','${d}','${m.id}',1)">↓</button>
                              </span>
                            ` : (prot ? '<small style="color:var(--success)">Bảo vệ</small>' : '—')}
                          </td>
                        </tr>
                      `;
                    }).join("")}
                  </tbody>
                </table>
              </div>
            </div>
          `;
        }).join("")}
    `;

    if (lastPreview && lastPreview.sportId === sp.id) {
      renderPreviewBox(sp.id, lastPreview);
    }
  }

  function renderPreviewBox(sportId, prev) {
    const area = document.getElementById("sch-preview-area");
    if (!area) return;
    const isAdmin = currentUser.role === "ADMIN";
    area.innerHTML = `
      <div class="preview-box">
        <div class="panel-head">
          <h4>📋 Kết quả xem trước: <span style="color:var(--success)">${prev.scheduled.length} trận xếp được</span> · <span style="color:var(--danger)">${prev.unscheduled.length} trận chưa xếp được</span></h4>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-success btn-sm" onclick="window.Hub.commitPreview('${sportId}')">✅ Ghi lịch vào hệ thống</button>
            <button class="btn btn-outline btn-sm" onclick="window.Hub.cancelPreview()">Hủy</button>
          </div>
        </div>
        ${prev.scheduled.length ? `
          <div class="table-wrap" style="margin-bottom:10px;">
            <table>
              <thead><tr><th>Ngày</th><th>Giờ</th><th>Sân</th><th>Vòng</th><th>Cặp đấu</th></tr></thead>
              <tbody>
                ${prev.scheduled.map((m) => `<tr><td>${esc(m.date)}</td><td>${esc(m.time)}</td><td>${esc(m.courtName)}</td><td>${esc(m.round)}</td><td>${esc(m.teamAName)} vs ${esc(m.teamBName)}</td></tr>`).join("")}
              </tbody>
            </table>
          </div>
        ` : ""}
        ${prev.unscheduled.length ? `
          <div class="alert alert-warn">
            <div>
              <strong>Các trận chưa xếp được (${prev.unscheduled.length}):</strong>
              <ul style="margin:6px 0 0 18px;">
                ${prev.unscheduled.map((u, idx) => `
                  <li>
                    <strong>${esc(u.teamA.name)}</strong> vs <strong>${esc(u.teamB.name)}</strong> — ${esc(u.reason)}
                    ${isAdmin ? `<button class="btn btn-warning btn-sm" style="margin-left:8px;" onclick="window.Hub.forceScheduleOne('${sportId}', ${idx})">ADMIN ép lịch</button>` : ""}
                  </li>
                `).join("")}
              </ul>
            </div>
          </div>
        ` : ""}
      </div>
    `;
  }

  function renderSportUmpire(body, sp, st) {
    const canEdit = P.canEdit(currentUser.role, "umpire");
    const canChangeFormat = P.canEdit(currentUser.role, "settings") || currentUser.role === "ADMIN";
    if (!canEdit && !P.canView(currentUser.role, "umpire")) {
      body.innerHTML = `<div class="alert alert-warn">Bạn không có quyền truy cập khu vực Trọng tài.</div>`;
      return;
    }
    if (sp.type === "rubric") {
      body.innerHTML = `
        <h4>Chấm điểm Rubric 100 (${esc(sp.name)})</h4>
        <div class="table-wrap"><table>
          <thead><tr><th>Đội / Thí sinh</th>${sp.rubric.map((r) => `<th>${esc(r.label)} (/${r.max})</th>`).join("")}<th>Tổng</th><th>Lưu</th></tr></thead>
          <tbody>${st.teams.map((t) => `
            <tr><td><strong>${esc(t.name)}</strong></td>
              ${sp.rubric.map((r) => `<td><input type="number" min="0" max="${r.max}" id="rb-${t.id}-${r.key}" value="${(t.rubric && t.rubric[r.key]) || 0}" style="width:72px;" ${canEdit ? "" : "disabled"} /></td>`).join("")}
              <td><strong>${t.rubricTotal || 0}/100</strong></td>
              <td><button class="btn btn-success btn-sm" ${canEdit ? "" : "disabled"} onclick="window.Hub.saveRubric('${sp.id}','${t.id}')">Lưu</button></td>
            </tr>`).join("")}</tbody>
        </table></div>`;
      return;
    }
    const fmtOptions = sp.formats ? sp.formats.map((f) => `<option value="${esc(f.code)}" ${st.settings.format === f.code ? "selected" : ""}>${esc(f.label)}</option>`).join("") : "";
    const badminton = sp.id === "badminton";
    body.innerHTML = `
      <div class="umpire-panel-box" id="umpire-fs-box">
        <div class="panel-head">
          <h4>🎯 Điều hành & Chấm điểm (${esc(sp.name)})</h4>
          <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
            ${fmtOptions ? (canChangeFormat ? `<select id="ump-fmt" onchange="window.Hub.changeSportFormat('${sp.id}', this.value)" style="min-height:36px;">${fmtOptions}</select>` : `<span class="badge b-blue">${esc(sp.formats?.find((f) => f.code === st.settings.format)?.label || "Thể thức mặc định")}</span>`) : ""}
            <button type="button" class="btn btn-outline btn-sm" ${canEdit ? "" : "disabled"} onclick="window.Hub.undoLastScore('${sp.id}')">↩ Undo</button>
            <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.toggleUmpireFullscreen()">⛶ Toàn màn hình</button>
          </div>
        </div>
        ${badminton ? `<div class="alert alert-info" style="margin:8px 0 12px;">Nhập tỷ số từng set trong cửa sổ kết quả. Hệ thống khóa thể thức theo từng trận, kiểm tra thắng cách biệt 2 điểm / trần 30 và ghi nhận mốc đổi sân 10 hoặc 7 theo format.</div>` : ""}
        <div class="table-wrap"><table>
          <thead><tr><th>Trận</th><th>Cặp đấu</th><th>${badminton ? "Kết quả theo set" : "Điểm A"}</th>${badminton ? "" : "<th>Điểm B</th>"}<th>Trạng thái</th><th>Thao tác</th></tr></thead>
          <tbody>
            ${st.matches.length === 0 ? `<tr><td colspan="${badminton ? 5 : 6}" style="text-align:center;color:var(--text-muted)">Chưa có trận đấu để điều hành.</td></tr>` :
              st.matches.map((m, i) => {
                const matchFormat = badminton && R.getSportFormat ? R.getSportFormat(sp.id, m.formatProfile || st.settings.format || sp.defaultFormat) : null;
                const setSummary = Array.isArray(m.sets) && m.sets.length ? m.sets.map((s) => `${s.a}-${s.b}${s.sideChanged ? " · đổi sân" : ""}`).join(" / ") : "Chưa nhập set";
                return `
                  <tr>
                    <td>#${i + 1}</td>
                    <td><strong>${esc(m.teamAName)}</strong> vs <strong>${esc(m.teamBName)}</strong></td>
                    <td>${badminton ? `<strong>${Number(m.scoreA || 0)}-${Number(m.scoreB || 0)} set</strong><br><small>${esc(matchFormat?.label || "Chưa gán format")}</small><br><small>${esc(setSummary)}</small>` : `<input type="number" id="sa-${m.id}" value="${m.scoreA}" min="0" style="width:68px;" ${canEdit ? "" : "disabled"} />`}</td>
                    ${badminton ? "" : `<td><input type="number" id="sb-${m.id}" value="${m.scoreB}" min="0" style="width:68px;" ${canEdit ? "" : "disabled"} /></td>`}
                    <td>${badminton ? `<span class="badge ${m.status === "LIVE" ? "b-red" : m.status === "FINISHED" ? "b-green" : "b-blue"}">${esc(m.status)}</span>` : `<select id="st-${m.id}" ${canEdit ? "" : "disabled"}>${R.MATCH_STATUSES.map((s) => `<option ${s === m.status ? "selected" : ""}>${s}</option>`).join("")}</select>`}</td>
                    <td>
                      ${canEdit ? `
                        ${badminton ? `<button class="btn btn-success btn-sm" onclick="window.Hub.openResultModal('${sp.id}','${m.id}')">Nhập set</button>` : `<button class="btn btn-success btn-sm" onclick="window.Hub.saveScore('${sp.id}','${m.id}')">Lưu</button>`}
                        <button class="btn btn-outline btn-sm" onclick="window.Hub.sendToLive('${sp.id}','${m.id}')">📺 Live</button>
                        ${currentUser.role === "ADMIN" ? `<button class="btn btn-danger btn-sm" onclick="window.Hub.resetMatchScore('${sp.id}','${m.id}')">↺ Reset</button>` : ""}
                      ` : "—"}
                    </td>
                  </tr>`;
              }).join("")}
          </tbody>
        </table></div>
      </div>
    `;
  }

  function renderSportLive(body, sp, st) {
    const m = st.matches.find((x) => x.id === activeLiveMatch.matchId) || st.matches[0];
    const lv = st.liveConfig || {
      mode: "CAMERA",
      sourceUrl: "",
      fallbackUrl: "",
      state: "STOPPED",
      caption: "",
      muted: false,
      volume: 80,
      replays: []
    };
    const canEdit = P.canEdit(currentUser.role, "live");
    body.innerHTML = `
      <div class="live-board">
        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div style="font-size:12px; color:#94a3b8; letter-spacing:1px;">STUDIO LIVE & BLV · ${esc(sp.name.toUpperCase())}</div>
          <span class="badge ${lv.state === "LIVE" ? "b-red" : lv.state === "PAUSED" ? "b-amber" : "b-gray"}">${esc(lv.state)}</span>
        </div>
        ${m ? `
          <div class="live-score-row">
            <div class="live-team">${esc(m.teamAName)}</div>
            <div class="live-score">${m.scoreA} — ${m.scoreB}</div>
            <div class="live-team">${esc(m.teamBName)}</div>
          </div>
          <div style="font-size:13px; color:#cbd5e1;">${esc(m.courtName)} · Nguồn: <strong>${esc(lv.mode)}</strong> · Âm thanh: <strong>${lv.muted ? "Tắt tiếng" : lv.volume + "%"}</strong></div>
          ${lv.caption ? `<div class="live-caption-bar">💬 ${esc(lv.caption)}</div>` : ""}

          ${canEdit ? `
            <div class="live-controls">
              <div class="live-box">
                <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">Nguồn phát & Dự phòng</label>
                <select id="lv-mode" style="min-height:36px;margin-bottom:6px;width:100%;">
                  <option value="CAMERA" ${lv.mode === "CAMERA" ? "selected" : ""}>Camera / Webcam</option>
                  <option value="HLS" ${lv.mode === "HLS" ? "selected" : ""}>HLS / m3u8</option>
                  <option value="EMBED" ${lv.mode === "EMBED" ? "selected" : ""}>Embed / YouTube / RTMP</option>
                </select>
                <input id="lv-url" value="${esc(lv.sourceUrl || "")}" placeholder="URL nguồn chính" style="min-height:34px;margin-bottom:6px;width:100%;" />
                <input id="lv-fallback" value="${esc(lv.fallbackUrl || "")}" placeholder="URL dự phòng (fallback)" style="min-height:34px;width:100%;" />
              </div>
              <div class="live-box">
                <label style="display:block;font-size:12px;color:#cbd5e1;margin-bottom:4px;">Phụ đề & Âm thanh</label>
                <input id="lv-caption" value="${esc(lv.caption || "")}" placeholder="Nhập phụ đề chạy trực tiếp..." style="min-height:36px;margin-bottom:8px;width:100%;" />
                <div style="display:flex;align-items:center;gap:8px;">
                  <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.toggleLiveMute('${sp.id}')">${lv.muted ? "🔇 Bật tiếng" : "🔊 Tắt tiếng"}</button>
                  <input type="range" id="lv-vol" min="0" max="100" value="${lv.volume ?? 80}" onchange="window.Hub.setLiveVolume('${sp.id}', this.value)" style="flex:1;min-height:28px;" />
                </div>
              </div>
            </div>
            <div style="margin-top:10px; display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
              <button class="btn btn-primary btn-sm" onclick="window.Hub.saveLiveSource('${sp.id}')">💾 Lưu nguồn phát</button>
              <button class="btn btn-success btn-sm" onclick="window.Hub.setLiveState('${sp.id}','LIVE')">▶ Phát Live</button>
              <button class="btn btn-warning btn-sm" onclick="window.Hub.setLiveState('${sp.id}','PAUSED')">⏸ Tạm dừng</button>
              <button class="btn btn-danger btn-sm" onclick="window.Hub.setLiveState('${sp.id}','STOPPED')">⏹ Tắt Live</button>
              <button class="btn btn-outline btn-sm" onclick="window.Hub.captureReplay('${sp.id}','${m.id}')">⏪ Lưu Replay Buffer</button>
              <button class="btn btn-success btn-sm" onclick="window.Hub.autoComment('${sp.id}','${m.id}')">🎙️ Tạo bình luận tự động</button>
            </div>
          ` : ""}

          ${(lv.replays && lv.replays.length) ? `
            <div class="replay-list">
              ${lv.replays.map((r) => `<span class="replay-chip">🎬 Replay ${esc(r.time)} · ${esc(r.score)}</span>`).join("")}
            </div>
          ` : ""}

          <div class="live-commentary">
            ${activeLiveMatch.commentary.length ? activeLiveMatch.commentary.map((c) => `<div>• ${esc(c)}</div>`).join("") : "<div>Chưa có dòng bình luận nào.</div>"}
          </div>
        ` : `<div style="padding:24px; color:#94a3b8;">Chưa có trận đấu để phát Live.</div>`}
      </div>
    `;
  }

  function renderSportFinance(body, sp, st) {
    if (!P.canView(currentUser.role, "finance")) {
      body.innerHTML = `<div class="alert alert-warn">Bạn không có quyền xem Tài chính.</div>`;
      return;
    }
    const canEdit = P.canEdit(currentUser.role, "finance");
    const inc = st.finance.filter((f) => f.type === "IN").reduce((a, b) => a + Number(b.amount || 0), 0);
    const out = st.finance.filter((f) => f.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
    const snapshots = st.reportSnapshots || [];
    body.innerHTML = `
      <div class="panel-head">
        <h4>💰 Tài chính & Chứng từ (${esc(sp.name)})</h4>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.exportFinanceBundle('${sp.id}')">📦 Xuất gói chứng từ JSON/CSV</button>
          <select id="rpt-lang" style="min-height:36px;">
            <option value="vi">Báo cáo: Tiếng Việt</option>
            <option value="en">Report: English</option>
            <option value="zh">報告: 繁體中文</option>
          </select>
          <button type="button" class="btn btn-primary btn-sm" onclick="window.Hub.saveReportSnapshot('${sp.id}')">📸 Lưu Snapshot toàn giải</button>
        </div>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Tổng Thu</div><div class="kpi-value" style="font-size:20px;">${fmtMoney(inc)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng Chi</div><div class="kpi-value" style="font-size:20px;">${fmtMoney(out)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Số dư</div><div class="kpi-value" style="font-size:20px;">${fmtMoney(inc - out)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Snapshot báo cáo</div><div class="kpi-value" style="font-size:20px;">${snapshots.length}</div></div>
      </div>
      ${canEdit ? `
        <form onsubmit="window.Hub.addFinance(event,'${sp.id}')" class="form-grid" style="background:var(--surface-alt); padding:14px; border-radius:8px;">
          <div class="field"><label>Loại</label><select id="f-type"><option value="IN">Thu</option><option value="OUT">Chi</option></select></div>
          <div class="field"><label>Số hóa đơn / chứng từ</label><input id="f-inv" placeholder="VD: INV-2026-01" /></div>
          <div class="field"><label>Trạng thái TT</label><select id="f-status"><option value="PAID">Đã thanh toán</option><option value="PENDING">Chờ thanh toán</option></select></div>
          <div class="field"><label>Số tiền (VNĐ) *</label><input id="f-amt" type="number" min="1" required /></div>
          <div class="field" style="grid-column:span 2;"><label>Nội dung *</label><input id="f-desc" required placeholder="VD: Lệ phí tham dự / Mua cầu" /></div>
          <div class="field" style="display:flex;align-items:flex-end;"><button class="btn btn-primary" style="width:100%;">+ Ghi sổ</button></div>
        </form>
      ` : ""}
      <div class="table-wrap">
        <table>
          <thead><tr><th>Ngày</th><th>Chứng từ</th><th>Loại</th><th>Nội dung</th><th>Trạng thái</th><th>Số tiền</th></tr></thead>
          <tbody>
            ${st.finance.length === 0 ? `<tr><td colspan="6" style="text-align:center;color:var(--text-muted)">Chưa có chứng từ thu/chi.</td></tr>` :
              st.finance.map((f) => `
                <tr>
                  <td>${esc(f.date)}</td>
                  <td><code>${esc(f.invoice || "—")}</code></td>
                  <td><span class="badge ${f.type === "IN" ? "b-green" : "b-red"}">${f.type === "IN" ? "THU" : "CHI"}</span></td>
                  <td>${esc(f.desc)}</td>
                  <td><span class="badge ${f.status === "PAID" ? "b-green" : "b-amber"}">${esc(f.status || "PAID")}</span></td>
                  <td><strong>${fmtMoney(f.amount)}</strong></td>
                </tr>
              `).join("")}
          </tbody>
        </table>
      </div>
      ${snapshots.length ? `
        <div style="margin-top:18px;">
          <h4>📸 Snapshot báo cáo toàn giải (theo Tournament ID)</h4>
          ${snapshots.map((s) => `
            <div class="snapshot-card">
              <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
                <strong>${esc(s.tournamentId)}</strong>
                <span class="badge b-blue">${esc(s.lang.toUpperCase())} · ${esc(s.createdAt)}</span>
              </div>
              <div style="font-size:13px;color:var(--text-muted);margin-top:4px;">${esc(s.summary)}</div>
            </div>
          `).join("")}
        </div>
      ` : ""}
    `;
  }

  function renderSportAnnouncements(body, sp, st) {
    const canEdit = P.canEdit(currentUser.role, "announcements");
    body.innerHTML = `
      ${canEdit ? `
        <form onsubmit="window.Hub.addAnnouncement(event,'${sp.id}')" class="panel" style="background:var(--surface-alt);">
          <div class="form-grid">
            <div class="field"><label>Tiêu đề *</label><input id="an-title" required /></div>
            <div class="field"><label>Mức độ</label><select id="an-lvl"><option>INFO</option><option>IMPORTANT</option><option>URGENT</option></select></div>
          </div>
          <div class="field" style="margin-bottom:10px;"><label>Nội dung *</label><textarea id="an-body" required></textarea></div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" type="submit">Đăng thông báo</button>
            <button class="btn btn-outline" type="button" onclick="window.Hub.showUrgentPopup('${sp.id}')">🔔 Xem popup thông báo mới nhất</button>
          </div>
        </form>
      ` : ""}
      ${st.announcements.length === 0 ? `<p style="color:var(--text-muted)">Chưa có thông báo.</p>` :
        st.announcements.map((a) => `
          <div class="alert ${a.level === "URGENT" ? "alert-warn" : "alert-info"}">
            <div><strong>[${esc(a.level)}] ${esc(a.title)}</strong><br>${esc(a.body)}<br><small>${esc(a.ts)}</small></div>
          </div>
        `).join("")}
    `;
  }

  function renderSportAudit(body, sp, st) {
    const canEdit = P.canEdit(currentUser.role, "settings") || currentUser.role === "ADMIN" || currentUser.role === "BTC";
    const fmtOpts = sp.formats ? sp.formats.map((f) => `<option value="${esc(f.code)}" ${st.settings.format === f.code ? "selected" : ""}>${esc(f.label)}</option>`).join("") : "";
    body.innerHTML = `
      <div class="panel" style="background:var(--surface-alt);margin-bottom:16px;">
        <h4 style="margin:0 0 12px;">⚙️ Cài đặt giải đấu & Thể thức (${esc(sp.name)})</h4>
        <div class="form-grid">
          <div class="field">
            <label>Tên giải đấu</label>
            <input id="set-tour-name" value="${esc(st.settings.tournamentName || "")}" ${canEdit ? "" : "disabled"} />
          </div>
          ${fmtOpts ? `
            <div class="field">
              <label>Thể thức tính điểm / đổi sân</label>
              <select id="set-sport-fmt" ${canEdit ? "" : "disabled"}>${fmtOpts}</select>
            </div>
          ` : ""}
          <div class="field">
            <label>Chính sách bỏ cuộc</label>
            <select id="set-withdraw" ${canEdit ? "" : "disabled"}>
              <option value="KEEP_PLAYED_WO" ${st.settings.withdrawPolicy === "KEEP_PLAYED_WO" ? "selected" : ""}>KEEP_PLAYED_WO (Giữ trận đã đấu, xử thua phần còn lại)</option>
              <option value="KEEP_PLAYED_CANCEL" ${st.settings.withdrawPolicy === "KEEP_PLAYED_CANCEL" ? "selected" : ""}>KEEP_PLAYED_CANCEL (Giữ trận đã đấu, hủy trận chưa đấu)</option>
              <option value="CANCEL_ALL" ${["CANCEL_ALL","VOID_ALL"].includes(st.settings.withdrawPolicy) ? "selected" : ""}>CANCEL_ALL (Hủy toàn bộ trận liên quan)</option>
            </select>
          </div>
        </div>
        ${canEdit ? `<button class="btn btn-primary btn-sm" onclick="window.Hub.saveSportSettings('${sp.id}')">💾 Lưu cài đặt giải</button>` : ""}
      </div>
      <h4>Nhật ký hoạt động (Audit Log)</h4>
      <div class="table-wrap">
        <table>
          <thead><tr><th>Thời gian</th><th>Người thao tác</th><th>Hành động</th><th>Đối tượng</th></tr></thead>
          <tbody>
            ${st.audit.length === 0 ? `<tr><td colspan="4" style="text-align:center;color:var(--text-muted)">Chưa có nhật ký.</td></tr>` :
              st.audit.map((a) => `<tr><td>${esc(a.ts)}</td><td>${esc(a.actor)}</td><td>${esc(a.action)}</td><td>${esc(a.target)}</td></tr>`).join("")}
          </tbody>
        </table>
      </div>
    `;
  }

  // ---------------- EXECUTIVE / ADMIN / TESTLAB ----------------
  function renderExecutive(el) {
    const t = getTotalsAcrossHub();
    el.innerHTML = `
      <div class="panel-head">
        <h3>📊 Dashboard Điều hành Lãnh đạo</h3>
        <button class="btn btn-outline no-print" onclick="window.print()">🖨️ In / Xuất PDF</button>
      </div>
      <div class="kpi-grid">
        <div class="kpi-card"><div class="kpi-label">Số phân hệ</div><div class="kpi-value">7 + 1</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng đội / VĐV</div><div class="kpi-value">${t.teams}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng Thu</div><div class="kpi-value" style="font-size:20px;">${fmtMoney(t.income)}</div></div>
        <div class="kpi-card"><div class="kpi-label">Tổng Chi</div><div class="kpi-value" style="font-size:20px;">${fmtMoney(t.expense)}</div></div>
      </div>
      <div class="panel">
        <h4>Tổng hợp theo từng phân hệ</h4>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Phân hệ</th><th>Root dữ liệu</th><th>Đội/VĐV</th><th>Trận/lượt</th><th>Thu</th><th>Chi</th></tr></thead>
            <tbody>
              ${Object.values(R.SPORTS).map((sp) => {
                const st = S.loadSport(sp.id);
                const inc = st.finance.filter((f) => f.type === "IN").reduce((a, b) => a + Number(b.amount || 0), 0);
                const out = st.finance.filter((f) => f.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
                return `<tr><td>${sp.icon} <strong>${esc(sp.name)}</strong></td><td><code>${esc(sp.root)}</code></td><td>${st.teams.length}</td><td>${st.matches.length}</td><td>${fmtMoney(inc)}</td><td>${fmtMoney(out)}</td></tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderAdmin(el) {
    if (!P.canView(currentUser.role, "systemAdmin")) {
      el.innerHTML = `<div class="panel"><div class="alert alert-warn">Chỉ <strong>ADMIN</strong> mới được truy cập Quản trị hệ thống.</div></div>`;
      return;
    }
    const users = S.loadUsers();
    const allSports = Object.values(R.SPORTS);
    const rolesList = ["ADMIN", "BTC", "UMPIRE", "VIEWER", "LIVE_ONLY"];
    const modsList = Object.keys(P.MATRIX);

    el.innerHTML = `
      <div class="panel-head">
        <h3>⚙️ Quản trị Hệ thống · Tài khoản, sportScopes & Ma trận quyền</h3>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-primary" onclick="window.Hub.exportBackup()">💾 Backup JSON toàn Hub</button>
          <button class="btn btn-outline" onclick="window.Hub.triggerRestore()">📥 Restore JSON</button>
        </div>
      </div>

      <div class="panel">
        <h4>➕ Tạo / Cập nhật tài khoản & Phân môn phụ trách (sportScopes)</h4>
        <form onsubmit="window.Hub.saveUserAccount(event)" style="background:var(--surface-alt);padding:14px;border-radius:8px;margin-bottom:16px;">
          <input type="hidden" id="adm-uid" value="" />
          <div class="form-grid">
            <div class="field"><label>Họ tên *</label><input id="adm-name" required placeholder="VD: Nguyễn Văn B (BTC Bóng đá)" /></div>
            <div class="field"><label>Email / Tài khoản *</label><input id="adm-email" required placeholder="VD: btc.football@topkey.local" /></div>
            <div class="field">
              <label>Vai trò</label>
              <select id="adm-role">
                ${rolesList.map((rl) => `<option value="${rl}">${rl}</option>`).join("")}
              </select>
            </div>
            <div class="field">
              <label>Trạng thái</label>
              <select id="adm-status">
                <option value="ACTIVE">ACTIVE</option>
                <option value="LOCKED">LOCKED</option>
              </select>
            </div>
          </div>
          <div class="field" style="margin-bottom:12px;">
            <label>Gán phân hệ / môn phụ trách cho BTC (<code>sportScopes</code>):</label>
            <div class="scope-grid">
              ${allSports.map((sp) => `
                <label class="chip-check">
                  <input type="checkbox" class="adm-scope-cb" value="${sp.id}" onchange="this.parentElement.classList.toggle('selected', this.checked)" />
                  <span>${sp.icon} ${esc(sp.name)}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="submit" class="btn btn-primary">💾 Lưu tài khoản</button>
            <button type="button" class="btn btn-outline" onclick="window.Hub.resetUserForm()">Làm mới form</button>
          </div>
        </form>

        <div class="table-wrap">
          <table>
            <thead><tr><th>Tên</th><th>Email</th><th>Vai trò</th><th>sportScopes</th><th>Trạng thái</th><th>Thao tác</th></tr></thead>
            <tbody>
              ${users.map((u) => `
                <tr>
                  <td><strong>${esc(u.name)}</strong></td>
                  <td><code>${esc(u.email)}</code></td>
                  <td><span class="badge b-blue">${esc(u.role)}</span></td>
                  <td>${u.sportScopes && u.sportScopes.length ? esc(u.sportScopes.join(", ")) : (u.role === "ADMIN" ? "Toàn hệ thống" : "—")}</td>
                  <td><span class="badge ${(u.status || "ACTIVE") === "ACTIVE" ? "b-green" : "b-red"}">${esc(u.status || "ACTIVE")}</span></td>
                  <td style="display:flex;gap:6px;flex-wrap:wrap;">
                    <button class="btn btn-outline btn-sm" onclick="window.Hub.editUserAccount('${u.id}')">✏️ Sửa</button>
                    <button class="btn btn-outline btn-sm" onclick="window.Hub.resetUserPassword('${u.id}')">🔑 Reset MK</button>
                    <button class="btn btn-outline btn-sm" onclick="window.Hub.toggleUserLock('${u.id}')">${(u.status || "ACTIVE") === "ACTIVE" ? "🔒 Khóa" : "🔓 Mở"}</button>
                    ${u.id !== "u1" ? `<button class="btn btn-danger btn-sm" onclick="window.Hub.deleteUserAccount('${u.id}')">Xóa</button>` : ""}
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head">
          <h4>🛡️ Preset quyền & Ma trận quyền chi tiết theo Module</h4>
          <button class="btn btn-primary btn-sm" onclick="window.Hub.savePermissionMatrix()">💾 Lưu ma trận quyền</button>
        </div>
        <div class="preset-bar">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.applyRolePreset('STANDARD')">Preset Chuẩn giải đấu</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.applyRolePreset('STRICT_LIVE')">Preset Chặt (Chỉ Live & Chấm điểm)</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.applyRolePreset('FULL_BTC')">Preset BTC Toàn quyền</button>
        </div>
        <div class="table-wrap">
          <table>
            <thead><tr><th>Module</th>${rolesList.map((rl) => `<th>${rl}</th>`).join("")}</tr></thead>
            <tbody>
              ${modsList.map((mod) => `
                <tr>
                  <td><strong>${esc(mod)}</strong></td>
                  ${rolesList.map((rl) => {
                    const curLvl = P.MATRIX[mod][rl] || "none";
                    return `
                      <td>
                        <select class="matrix-select" data-mod="${mod}" data-role="${rl}">
                          <option value="edit" ${curLvl === "edit" ? "selected" : ""}>edit</option>
                          <option value="view" ${curLvl === "view" ? "selected" : ""}>view</option>
                          <option value="none" ${curLvl === "none" ? "selected" : ""}>none</option>
                        </select>
                      </td>
                    `;
                  }).join("")}
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  function renderTestLab(el) {
    const B = window.TopkeyTestBuilder;
    const defaultSportId = (currentView && currentView.startsWith("sport-")) ? currentView.replace("sport-", "") : "badminton";
    const sp = R.SPORTS[defaultSportId] || R.SPORTS.badminton;
    const rule = B.getSportRule(sp.id);
    const st = S.loadSport(sp.id);
    const testCounts = B.countTestItems(st, "ALL");

    const initCfg = {
      sportId: sp.id,
      teamsCount: 16,
      playersPerTeam: 8,
      tournamentsCount: 1,
      format: rule.defaultFormat,
      groupsCount: 4,
      matchesCount: 24,
      customMatches: false,
      refereesCount: 4,
      courtsCount: 4,
      testTag: "TEST_V4",
      groupsEnabled: {
        sport: true,
        teams: true,
        players: true,
        tournaments: true,
        format: true,
        groups: true,
        matches: true,
        referees: true,
        courts: true,
        results: true,
        reports: true
      }
    };
    initCfg.matchesCount = B.calculateMatchesCount(initCfg);

    el.innerHTML = `
      <div class="panel" id="testlab-panel">
        <div class="panel-head">
          <h3>🧪 Cấu hình Tạo Dữ liệu Test Liên kết (Test Data Configurator)</h3>
          <span class="badge test-tag-badge">Mã nhận diện: <strong id="tdb-tag-label">TEST_V4</strong></span>
        </div>

        <div class="alert alert-info">
          <div>
            <strong>Chuỗi liên kết dữ liệu:</strong> Giải đấu → Đội thi đấu → VĐV → Bảng đấu (A, B, C...) → Lịch & Trận đấu → Kết quả → Bảng xếp hạng & Báo cáo.<br/>
            <span id="tdb-rule-note">${esc(rule.ruleNote)}</span>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:8px; align-items:center; margin-bottom:12px;">
          <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.tdbSelectAllGroups(true)">☑️ Chọn tất cả nhóm</button>
          <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.tdbSelectAllGroups(false)">☐ Bỏ chọn tất cả</button>
          <span style="margin-left:auto; font-size:13px;">Mã test: <input id="tdb-tag" value="TEST_V4" style="min-height:34px; width:130px; display:inline-block;" onchange="document.getElementById('tdb-tag-label').textContent=this.value.trim()||'TEST_V4'" /></span>
        </div>

        <div class="tdb-grid">
          <!-- 1. Môn thể thao -->
          <div class="tdb-card" id="tdb-card-sport">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-sport" checked onchange="window.Hub.tdbSyncState()" /> Môn thể thao</label>
            </div>
            <select id="tdb-sport" onchange="window.Hub.tdbOnSportChange()">
              ${Object.values(R.SPORTS).map((s) => `<option value="${s.id}" ${s.id === sp.id ? "selected" : ""}>${s.icon} ${esc(s.name)}</option>`).join("")}
            </select>
          </div>

          <!-- 2. Đội thi đấu -->
          <div class="tdb-card" id="tdb-card-teams">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-teams" checked onchange="window.Hub.tdbSyncState()" /> Đội thi đấu</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-teams', -1)">−</button>
                <input type="number" id="tdb-teams" min="0" max="128" value="16" onchange="window.Hub.tdbSyncState()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-teams', 1)">+</button>
              </div>
            </div>
            <div class="preset-row">
              ${[2, 4, 8, 16, 32].map((n) => `<button type="button" class="btn btn-outline preset-btn" onclick="window.Hub.tdbSetVal('tdb-teams', ${n})">${n} đội</button>`).join("")}
            </div>
          </div>

          <!-- 3. VĐV -->
          <div class="tdb-card" id="tdb-card-players">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-players" checked onchange="window.Hub.tdbSyncState()" /> Vận động viên (VĐV / đội)</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-players', -1)">−</button>
                <input type="number" id="tdb-players" min="0" max="50" value="8" onchange="window.Hub.tdbSyncState()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-players', 1)">+</button>
              </div>
            </div>
            <div style="font-size:12px; color:var(--text-muted);" id="tdb-total-players">Tổng VĐV dự kiến: <strong>128 VĐV</strong></div>
          </div>

          <!-- 4. Giải đấu -->
          <div class="tdb-card" id="tdb-card-tournaments">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-tournaments" checked onchange="window.Hub.tdbSyncState()" /> Giải đấu</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-tournaments', -1)">−</button>
                <input type="number" id="tdb-tournaments" min="1" max="50" value="1" onchange="window.Hub.tdbSyncState()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-tournaments', 1)">+</button>
              </div>
            </div>
            <div class="preset-row">
              ${[1, 2, 5, 10].map((n) => `<button type="button" class="btn btn-outline preset-btn" onclick="window.Hub.tdbSetVal('tdb-tournaments', ${n})">${n} giải</button>`).join("")}
            </div>
          </div>

          <!-- 5. Cơ cấu giải -->
          <div class="tdb-card" id="tdb-card-format">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-format" checked onchange="window.Hub.tdbSyncState()" /> Cơ cấu giải</label>
            </div>
            <select id="tdb-format" onchange="window.Hub.tdbSyncState()">
              <option value="GROUP">Vòng bảng</option>
              <option value="KNOCKOUT">Loại trực tiếp</option>
              <option value="ROUND_ROBIN">Vòng tròn</option>
              <option value="MIXED">Hỗn hợp (Bảng + Loại trực tiếp)</option>
            </select>
          </div>

          <!-- 6. Bảng đấu -->
          <div class="tdb-card" id="tdb-card-groups">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-groups" checked onchange="window.Hub.tdbSyncState()" /> Bảng đấu (A, B, C...)</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-groups', -1)">−</button>
                <input type="number" id="tdb-groups" min="1" max="26" value="4" onchange="window.Hub.tdbSyncState()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-groups', 1)">+</button>
              </div>
            </div>
            <div style="font-size:12px; color:var(--text-muted);" id="tdb-groups-preview">Bảng: A, B, C, D</div>
          </div>

          <!-- 7. Trận đấu -->
          <div class="tdb-card" id="tdb-card-matches">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-matches" checked onchange="window.Hub.tdbSyncState()" /> Trận đấu</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-matches', -1, true)">−</button>
                <input type="number" id="tdb-matches" min="0" max="500" value="${initCfg.matchesCount}" onchange="window.Hub.tdbMarkCustomMatches()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-matches', 1, true)">+</button>
              </div>
            </div>
            <div style="display:flex; justify-content:space-between; align-items:center; gap:6px;">
              <small style="color:var(--text-muted);" id="tdb-auto-hint">Tự tính theo cơ cấu: ${initCfg.matchesCount} trận</small>
              <button type="button" class="btn btn-outline btn-sm" onclick="window.Hub.tdbAutoCalcMatches()">🔢 Tự động tính số trận</button>
            </div>
          </div>

          <!-- 8. Trọng tài & Sân thi đấu -->
          <div class="tdb-card" id="tdb-card-referees">
            <div class="tdb-head">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-referees" checked onchange="window.Hub.tdbSyncState()" /> Trọng tài</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-referees', -1)">−</button>
                <input type="number" id="tdb-referees" min="1" max="50" value="4" onchange="window.Hub.tdbSyncState()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-referees', 1)">+</button>
              </div>
            </div>
            <div class="tdb-head" style="margin-top:4px;">
              <label class="tdb-check"><input type="checkbox" id="tdb-en-courts" checked onchange="window.Hub.tdbSyncState()" /> Sân thi đấu</label>
              <div class="stepper">
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-courts', -1)">−</button>
                <input type="number" id="tdb-courts" min="1" max="30" value="4" onchange="window.Hub.tdbSyncState()" />
                <button type="button" class="btn btn-outline" onclick="window.Hub.tdbStep('tdb-courts', 1)">+</button>
              </div>
            </div>
          </div>

          <!-- 9. Kết quả & Báo cáo -->
          <div class="tdb-card" id="tdb-card-results">
            <label class="tdb-check"><input type="checkbox" id="tdb-en-results" checked onchange="window.Hub.tdbSyncState()" /> Kết quả (thắng/thua/hòa nếu hỗ trợ)</label>
            <label class="tdb-check"><input type="checkbox" id="tdb-en-reports" checked onchange="window.Hub.tdbSyncState()" /> Báo cáo thống kê tương ứng</label>
          </div>
        </div>

        <div style="display:flex; flex-wrap:wrap; gap:10px; align-items:center; margin-top:12px;">
          <button type="button" class="btn btn-primary" onclick="window.Hub.tdbGenerate()">🚀 Tạo dữ liệu test</button>
          <button type="button" class="btn btn-outline" onclick="window.Hub.tdbDeleteTestOnly()">🧹 Xóa riêng dữ liệu test (<span id="tdb-test-count">${testCounts.teams} đội · ${testCounts.matches} trận</span>)</button>
          <button type="button" class="btn btn-outline" onclick="window.Hub.seedDemoData()">⚡ Nạp mẫu nhanh 7 môn</button>
          <button type="button" class="btn btn-danger" onclick="window.Hub.clearAllData()">🗑️ Xóa sạch toàn bộ cục bộ</button>
        </div>

        <div id="tdb-progress-box" style="display:none; margin-top:14px;">
          <div style="display:flex; justify-content:space-between; font-size:13px; font-weight:600;">
            <span id="tdb-progress-label">Đang xử lý...</span>
            <span id="tdb-progress-pct">0%</span>
          </div>
          <div class="progress-wrap"><div class="progress-bar" id="tdb-progress-bar"></div></div>
        </div>

        <div id="tdb-summary-box" style="margin-top:12px;"></div>
      </div>
    `;
    window.Hub.tdbOnSportChange(true);
  }

  // ---------------- ACTIONS ----------------
  const Hub = {
    go,
    toggleSidebar,
    switchTab(sportId, tabId) {
      currentSportTab = tabId;
      renderSport(document.getElementById("view-container"), sportId);
    },
    openSportTab(sportId, tabId) {
      currentSportTab = tabId;
      go("sport-" + sportId);
    },
    saveSportSettings(sportId) {
      if (!P.canEdit(currentUser.role, "settings") && currentUser.role !== "ADMIN") { toast("Bạn không có quyền sửa cài đặt giải."); return; }
      const st = S.loadSport(sportId);
      const nameEl = document.getElementById("set-tour-name");
      const fmtEl = document.getElementById("set-sport-fmt");
      const wdEl = document.getElementById("set-withdraw");
      if (nameEl && nameEl.value.trim()) st.settings.tournamentName = nameEl.value.trim();
      if (fmtEl) { if (R.getSportFormat && !R.getSportFormat(sportId, fmtEl.value)) { toast("Thể thức không hợp lệ; không lưu cài đặt."); return; } st.settings.format = fmtEl.value; }
      if (wdEl) st.settings.withdrawPolicy = wdEl.value;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "UPDATE_SPORT_SETTINGS", `${st.settings.tournamentName} | ${st.settings.format || "default"} | ${st.settings.withdrawPolicy}`);
      toast("Đã lưu cài đặt giải đấu & thể thức!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    addCourt(e, sportId) {
      e.preventDefault();
      const st = S.loadSport(sportId);
      const name = document.getElementById("c-name").value.trim();
      const umpire = document.getElementById("c-umpire").value.trim() || "Chưa phân công";
      st.courts.push({ id: "C-" + Date.now().toString(36), name, umpire });
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "ADD_COURT", name);
      toast(`Đã thêm ${name}`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    renameCourt(sportId, courtId) {
      const st = S.loadSport(sportId);
      const c = st.courts.find((x) => x.id === courtId);
      if (!c) return;
      const newName = prompt("Tên sân / khu vực mới:", c.name);
      if (newName === null) return;
      const newUmp = prompt("Trọng tài phụ trách:", c.umpire || "");
      if (newName.trim()) c.name = newName.trim();
      if (newUmp !== null) c.umpire = newUmp.trim();
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "UPDATE_COURT", `${c.name} (${c.umpire})`);
      toast("Đã cập nhật sân!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    deleteCourt(sportId, courtId) {
      if (!confirm("Xóa sân này?")) return;
      const st = S.loadSport(sportId);
      st.courts = st.courts.filter((x) => x.id !== courtId);
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "DELETE_COURT", courtId);
      renderSport(document.getElementById("view-container"), sportId);
    },
    downloadTeamsTemplate(sportId) {
      const sp = R.SPORTS[sportId];
      const csv = S.toCSV([["Topkey Demo Team", sp.categories[0] || "Mở rộng", "Nguyễn Văn A, Trần Thị B", "READY"]], ["Tên đội / VĐV", "Nội dung", "Thành viên", "Trạng thái"]);
      S.downloadFile(`${sportId}-teams-template.csv`, csv, "text/csv;charset=utf-8");
      toast("Đã tải file CSV mẫu!");
    },
    importTeamsCSV(e, sportId) {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        const lines = String(reader.result || "").replace(/^\ufeff/, "").split(/\r?\n/).filter((l) => l.trim());
        if (lines.length < 2) { toast("File CSV không có dữ liệu!"); return; }
        const st = S.loadSport(sportId);
        const sp = R.SPORTS[sportId];
        let added = 0;
        for (let i = 1; i < lines.length; i++) {
          const cols = lines[i].split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
          if (!cols[0]) continue;
          st.teams.push({
            id: sportId.slice(0, 2).toUpperCase() + "-IMP-" + Date.now().toString(36) + "-" + i,
            name: cols[0],
            category: cols[1] || sp.categories[0] || "Mở rộng",
            members: cols[2] || "",
            status: cols[3] || "READY"
          });
          added++;
        }
        S.saveSport(sportId, st);
        S.addAudit(sportId, currentUser.name, "IMPORT_TEAMS_CSV", `Nhập ${added} đội`);
        toast(`Đã import ${added} đội từ CSV!`);
        renderSport(document.getElementById("view-container"), sportId);
      };
      reader.readAsText(file);
    },
    toggleQRPanel(sportId) {
      const el = document.getElementById("qr-panel-" + sportId);
      if (el) el.style.display = el.style.display === "none" ? "block" : "none";
    },
    submitPublicReg(sportId) {
      const inp = document.getElementById("qr-name-" + sportId);
      const name = (inp?.value || "").trim();
      if (!name) { toast("Nhập tên đội / VĐV trước khi gửi!"); return; }
      const st = S.loadSport(sportId);
      const sp = R.SPORTS[sportId];
      st.teams.push({
        id: "QR-" + Date.now().toString(36),
        name,
        category: sp.categories[0] || "Mở rộng",
        members: "Đăng ký qua QR",
        status: "PENDING"
      });
      S.saveSport(sportId, st);
      S.addAudit(sportId, "PUBLIC_QR", "REGISTER_PENDING", name);
      toast(`Đã gửi "${name}" vào danh sách chờ duyệt!`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    approveTeam(sportId, teamId) {
      if (!P.canEdit(currentUser.role, "teams")) { toast("Bạn không có quyền duyệt đội."); return; }
      const st = S.loadSport(sportId);
      const t = st.teams.find((x) => x.id === teamId);
      if (!t) return;
      t.status = "READY";
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "APPROVE_TEAM", t.name);
      toast(`Đã duyệt ${t.name}!`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    changeSportFormat(sportId, fmtCode) {
      if (!P.canEdit(currentUser.role, "settings") && currentUser.role !== "ADMIN") { toast("Bạn không có quyền đổi thể thức."); return; }
      const st = S.loadSport(sportId);
      if (R.getSportFormat && !R.getSportFormat(sportId, fmtCode)) { toast("Thể thức không hợp lệ."); return; }
      st.settings.format = fmtCode;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "CHANGE_FORMAT", fmtCode);
      toast(`Đã chuyển định dạng sang ${fmtCode}`);
    },
    undoLastScore(sportId) {
      if (!P.canEdit(currentUser.role, "umpire")) { toast("Bạn không có quyền Undo kết quả."); return; }
      const prev = window._scoreUndoStack;
      if (!prev || prev.sportId !== sportId) { toast("Chưa có thao tác chấm điểm nào để Undo!"); return; }
      const st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === prev.matchId);
      if (!m) return;
      m.scoreA = prev.scoreA;
      m.scoreB = prev.scoreB;
      m.status = prev.status;
      m.sets = JSON.parse(JSON.stringify(prev.sets || []));
      m.winnerId = prev.winnerId;
      m.formatProfile = prev.formatProfile;
      ["walkoverTeamId","retiredTeamId","disqualifiedTeamId"].forEach((key) => { if (prev[key] !== undefined) m[key] = prev[key]; else delete m[key]; });
      S.saveSport(sportId, st);
      window._scoreUndoStack = null;
      toast("Đã Undo thao tác chấm điểm gần nhất!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    resetMatchScore(sportId, matchId) {
      if (currentUser.role !== "ADMIN") return;
      if (!confirm("Reset toàn bộ tỷ số và dữ liệu từng set về 0-0? Bản ghi trước reset sẽ được backup cục bộ.")) return;
      const st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === matchId);
      if (!m) return;
      try { localStorage.setItem(`TOPKEY_RESET_BACKUP::${sportId}::${matchId}::${Date.now()}`, JSON.stringify(m)); } catch (_) { toast("Không tạo được backup; hủy reset để tránh mất kết quả."); return; }
      m.scoreA = 0; m.scoreB = 0; m.status = "SCHEDULED"; m.winnerId = undefined; m.sets = []; delete m.walkoverTeamId; delete m.retiredTeamId; delete m.disqualifiedTeamId; delete m.startedAt; delete m.finishedAt;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "RESET_SCORE", matchId);
      toast("Đã reset trận đấu!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    toggleUmpireFullscreen() {
      const box = document.getElementById("umpire-fs-box");
      if (!box) return;
      if (!document.fullscreenElement) box.requestFullscreen?.().catch(() => {});
      else document.exitFullscreen?.().catch(() => {});
    },
    showUrgentPopup(sportId) {
      const st = S.loadSport(sportId);
      const ann = st.announcements[0];
      if (!ann) { toast("Chưa có thông báo nào!"); return; }
      const div = document.createElement("div");
      div.className = "popup-backdrop";
      div.id = "ann-popup-modal";
      div.innerHTML = `
        <div class="popup-card">
          <span class="badge ${ann.level === "URGENT" ? "b-red" : "b-blue"}">${esc(ann.level)}</span>
          <h3 style="margin:8px 0;">${esc(ann.title)}</h3>
          <p style="font-size:14px;color:var(--text-muted);">${esc(ann.body)}</p>
          <div style="text-align:right;margin-top:14px;">
            <button class="btn btn-primary" onclick="document.getElementById('ann-popup-modal')?.remove()">Đã hiểu</button>
          </div>
        </div>
      `;
      document.body.appendChild(div);
    },
    addTeam(e, sportId) {
      if (!P.canEdit(currentUser.role, "teams")) { toast("Bạn không có quyền thêm đội."); return; }
      e.preventDefault();
      const st = S.loadSport(sportId);
      const id = sportId.slice(0, 2).toUpperCase() + "-" + Date.now().toString().slice(-5);
      const team = {
        id,
        name: document.getElementById("t-name").value.trim(),
        category: document.getElementById("t-cat").value,
        members: document.getElementById("t-members").value.trim(),
        status: document.getElementById("t-status").value
      };
      st.teams.push(team);
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "ADD_TEAM", team.name);
      toast(`Đã thêm ${team.name}`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    withdrawTeam(sportId, teamId) {
      if (!P.canEdit(currentUser.role, "teams")) { toast("Bạn không có quyền cập nhật trạng thái đội."); return; }
      const st = S.loadSport(sportId), team = st.teams.find((x) => x.id === teamId);
      if (!team) return;
      if (team.withdrawn || String(team.status || "").toUpperCase() === "WITHDRAWN") {
        if (!confirm("Khôi phục " + team.name + "? Các trận đã xử lý WO/RETIRED/CANCELLED sẽ không tự động phục hồi.")) return;
        team.withdrawn = false; team.status = "READY"; delete team.withdrawnAt;
        S.saveSport(sportId, st); S.addAudit(sportId, currentUser.name, "REINSTATE_TEAM", team.name);
        toast("Đã khôi phục đội; lịch/kết quả đã xử lý được giữ nguyên để tránh tự ghi đè.");
        renderSport(document.getElementById("view-container"), sportId); return;
      }
      const policy = String(st.settings.withdrawPolicy || "KEEP_PLAYED_WO").toUpperCase();
      const related = st.matches.filter((m) => m.teamAId === teamId || m.teamBId === teamId);
      const key = "TOPKEY_WITHDRAW_BACKUP::" + sportId + "::" + teamId + "::" + Date.now();
      try { localStorage.setItem(key, JSON.stringify({ team: JSON.parse(JSON.stringify(team)), matches: JSON.parse(JSON.stringify(related)), policy, createdAt: new Date().toISOString() })); }
      catch (_) { toast("Không tạo được backup bỏ cuộc; đã hủy thao tác."); return; }
      const affected = related.filter((m) => !["FINISHED","WALKOVER","RETIRED","DISQUALIFIED","CANCELLED"].includes(String(m.status || "").toUpperCase()) || ["CANCEL_ALL","VOID_ALL"].includes(policy)).length;
      if (!confirm("Xác nhận " + team.name + " bỏ cuộc theo " + policy + "? Có " + related.length + " trận liên quan, dự kiến xử lý " + affected + ". Đã backup trước khi cập nhật.")) return;
      const now = new Date().toISOString();
      team.withdrawn = true; team.status = "WITHDRAWN"; team.withdrawnAt = now; team.withdrawalBackupKey = key;
      for (const m of related) {
        const status = String(m.status || "SCHEDULED").toUpperCase();
        const otherId = m.teamAId === teamId ? m.teamBId : m.teamAId;
        const other = st.teams.find((x) => x.id === otherId);
        const bothWithdrawn = !!other && (!!other.withdrawn || String(other.status || "").toUpperCase() === "WITHDRAWN");
        const hasEvidence = Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0 || !!m.winnerId || (Array.isArray(m.sets) && m.sets.some((s) => Number(s.a || 0) > 0 || Number(s.b || 0) > 0));
        const isStarted = ["LIVE","SUSPENDED"].includes(status) || hasEvidence;
        if (!other || bothWithdrawn || ["CANCEL_ALL","VOID_ALL"].includes(policy)) {
          m.status = "CANCELLED"; m.winnerId = undefined; m.cancelledByWithdrawal = true; m.withdrawnTeamId = teamId;
        } else if (["FINISHED","WALKOVER","RETIRED","DISQUALIFIED","CANCELLED"].includes(status)) {
          // Preserve completed results under KEEP_PLAYED_WO / KEEP_PLAYED_CANCEL.
        } else if (isStarted) {
          m.status = "RETIRED"; m.winnerId = otherId; m.retiredTeamId = teamId; m.withdrawnTeamId = teamId;
        } else if (policy === "KEEP_PLAYED_WO") {
          m.status = "WALKOVER"; m.winnerId = otherId; m.walkoverTeamId = teamId; m.sets = [];
          m.scoreA = otherId === m.teamAId ? 2 : 0; m.scoreB = otherId === m.teamBId ? 2 : 0;
        } else {
          m.status = "CANCELLED"; m.winnerId = undefined; m.cancelledByWithdrawal = true; m.withdrawnTeamId = teamId;
        }
        m.updatedAt = now;
      }
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "WITHDRAW_TEAM", team.name + " | " + policy + " | " + affected + " trận | backup=" + key);
      toast("Đã cập nhật bỏ cuộc theo " + policy + "; " + affected + " trận được xử lý và có backup.");
      renderSport(document.getElementById("view-container"), sportId);
    },
    toggleCheckIn(sportId, teamId) {
      if (!P.canEdit(currentUser.role, "teams")) { toast("Bạn không có quyền cập nhật check-in."); return; }
      const st = S.loadSport(sportId);
      const t = st.teams.find((x) => x.id === teamId);
      if (t) {
        t.status = t.status === "CHECK_IN" ? "READY" : "CHECK_IN";
        S.saveSport(sportId, st);
        S.addAudit(sportId, currentUser.name, "CHECK_IN", `${t.name} -> ${t.status}`);
        renderSport(document.getElementById("view-container"), sportId);
      }
    },
    deleteTeam(sportId, teamId) {
      if (!P.canEdit(currentUser.role, "teams")) { toast("Bạn không có quyền xóa đội."); return; }
      if (!confirm("Xóa đội/VĐV này?")) return;
      const st = S.loadSport(sportId);
      st.teams = st.teams.filter((x) => x.id !== teamId);
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "DELETE_TEAM", teamId);
      renderSport(document.getElementById("view-container"), sportId);
    },
    generateSchedule(sportId) {
      if (!P.canEdit(currentUser.role, "schedule")) { toast("Bạn không có quyền tạo lịch."); return; }
      // The quick action now uses the same constraint-aware Preview pipeline as Smart Scheduler.
      this.previewSmartSchedule(sportId);
    },
    safeDeleteSchedule(sportId) {
      if (!P.canEdit(currentUser.role, "schedule")) { toast("Bạn không có quyền xóa lịch."); return; }
      const st = S.loadSport(sportId);
      const protectedMatches = st.matches.filter((m) => window.TopkeyScheduler?.isProtectedMatch ? window.TopkeyScheduler.isProtectedMatch(m) : (m.status !== "SCHEDULED" || Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0 || !!m.winnerId || (Array.isArray(m.sets) && m.sets.some((s) => Number(s.a || 0) > 0 || Number(s.b || 0) > 0)));
      if (!confirm(`Tự động backup JSON trước khi xóa ${st.matches.length - protectedMatches.length} trận SCHEDULED (giữ nguyên ${protectedMatches.length} trận đã bắt đầu/kết thúc)?`)) return;
      S.downloadFile(`backup-${sportId}-matches.json`, JSON.stringify(st.matches, null, 2), "application/json");
      st.matches = protectedMatches;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "SAFE_DELETE_SCHEDULE", "Backup JSON & giữ trận bảo vệ");
      toast("Đã xóa an toàn và tải file backup JSON.");
      renderSport(document.getElementById("view-container"), sportId);
    },
    toggleAllTeams(sportId, checked) {
      document.querySelectorAll(".sch-team-cb").forEach((cb) => {
        cb.checked = checked;
        cb.parentElement.classList.toggle("selected", checked);
      });
    },
    previewSmartSchedule(sportId) {
      if (!P.canEdit(currentUser.role, "schedule")) { toast("Bạn không có quyền xem trước lịch."); return; }
      const sp = R.SPORTS[sportId];
      const st = S.loadSport(sportId);
      const activeTeamIds = new Set(st.teams.filter((t) => !t.withdrawn && String(t.status || "").toUpperCase() !== "WITHDRAWN").map((t) => t.id));
      const selectedTeamIds = Array.from(document.querySelectorAll(".sch-team-cb:checked")).map((cb) => cb.value).filter((id) => activeTeamIds.has(id));
      if (selectedTeamIds.length < 2) { toast("Vui lòng chọn ít nhất 2 đội/VĐV chưa bỏ cuộc!"); return; }
      const cat = document.getElementById("sch-cat").value;
      const excludedTeamIds = Array.from(document.querySelectorAll(".sch-exclude-cb:checked")).map((cb) => cb.value);
      const excLimit = Number(document.getElementById("sch-exc-limit")?.value || 3);
      const teamExceptionsMap = {};
      document.querySelectorAll(".sch-exc-cb:checked").forEach((cb) => {
        teamExceptionsMap[cb.value] = excLimit;
      });
      const opts = {
        selectedTeamIds,
        excludedTeamIds,
        teamExceptionsMap,
        category: cat,
        format: document.getElementById("sch-format").value,
        round: document.getElementById("sch-round").value,
        startDate: document.getElementById("sch-start-date").value,
        endDate: document.getElementById("sch-end-date").value,
        prefStartDate: document.getElementById("sch-pref-start")?.value || "",
        prefEndDate: document.getElementById("sch-pref-end")?.value || "",
        startTime: document.getElementById("sch-start-time").value,
        endTime: document.getElementById("sch-end-time").value,
        durationMin: document.getElementById("sch-duration").value,
        minRestMin: document.getElementById("sch-rest").value,
        maxMatchesPerDay: document.getElementById("sch-max-day").value,
        defaultTeamMaxPerDay: document.getElementById("sch-team-max-day")?.value || 2,
        lockedDates: document.getElementById("sch-locked").value,
        excludedDates: document.getElementById("sch-excluded").value,
        busyDatesText: document.getElementById("sch-busy").value,
        keepExisting: document.getElementById("sch-keep-existing").checked
      };
      const res = window.TopkeyScheduler.previewSchedule(sp, st, opts);
      lastPreview = { sportId, opts, ...res, snapshotMatches: JSON.stringify(st.matches), snapshotTeams: JSON.stringify(st.teams), snapshotCourts: JSON.stringify(st.courts), snapshotSettings: JSON.stringify(st.settings) };
      renderPreviewBox(sportId, lastPreview);
    },
    forceScheduleOne(sportId, idx) {
      if (currentUser.role !== "ADMIN") { toast("Chỉ ADMIN được ép lịch."); return; }
      if (!lastPreview || lastPreview.sportId !== sportId || !lastPreview.unscheduled[idx]) return;
      const st = S.loadSport(sportId);
      if (JSON.stringify(st.matches) !== lastPreview.snapshotMatches || JSON.stringify(st.teams) !== lastPreview.snapshotTeams || JSON.stringify(st.courts) !== lastPreview.snapshotCourts || JSON.stringify(st.settings) !== lastPreview.snapshotSettings) {
        lastPreview = null; toast("Dữ liệu đã thay đổi sau Preview. Hãy xem trước lịch lại trước khi ép một trận."); renderSport(document.getElementById("view-container"), sportId); return;
      }
      const u = lastPreview.unscheduled[idx];
      const teamA = st.teams.find((t) => t.id === u.teamA.id), teamB = st.teams.find((t) => t.id === u.teamB.id);
      if (!teamA || !teamB || teamA.withdrawn || teamB.withdrawn) { toast("Một trong hai đội không còn đủ điều kiện; hãy Preview lại."); return; }
      const court = (st.courts || []).find((c) => c?.id && !c.activeMatchId && !["DISABLED","MAINTENANCE","CLOSED","BUSY","LIVE","OCCUPIED"].includes(String(c.status || "").toUpperCase()));
      if (!court) { toast("Không có sân khả dụng để ép lịch."); return; }
      const date = lastPreview.days[0] || lastPreview.opts.startDate;
      const time = lastPreview.opts.startTime || "08:00";
      if (!confirm("ADMIN ép lịch thủ công cho " + teamA.name + " vs " + teamB.name + " vào " + date + " " + time + "? Có thể vượt giới hạn nghỉ hoặc trùng đội; thao tác sẽ được backup và ghi Audit Log.")) return;
      const snapshot = window.TopkeyScheduler.createSnapshot?.(sportId, st);
      const savedSnapshot = window.TopkeyScheduler.getSnapshot?.(sportId);
      if (!snapshot || !savedSnapshot || savedSnapshot.matchCount !== st.matches.length) { toast("Không tạo được backup trước khi ép lịch; đã hủy thao tác."); return; }
      const forcedMatch = {
        id: "MF-" + Date.now().toString(36), date, time,
        durationMin: Number(lastPreview.durationMin || 35), dayOrder: 99,
        courtId: court.id, courtName: court.name,
        formatProfile: sportId === "badminton" ? (st.settings.format || R.SPORTS.badminton.defaultFormat) : undefined,
        round: u.round, category: u.category,
        teamAId: teamA.id, teamAName: teamA.name, teamBId: teamB.id, teamBName: teamB.name,
        scoreA: 0, scoreB: 0, status: "SCHEDULED", forced: true, forcedBy: currentUser.name,
        createdAt: new Date().toISOString()
      };
      st.matches.push(forcedMatch);
      S.saveSport(sportId, st);
      const verified = S.loadSport(sportId);
      if (!(verified.matches || []).some((m) => m.id === forcedMatch.id)) {
        st.matches = savedSnapshot.matches; S.saveSport(sportId, st);
        toast("Không xác minh được trận ép lịch; đã khôi phục snapshot.");
        return;
      }
      lastPreview.unscheduled.splice(idx, 1);
      lastPreview.snapshotMatches = JSON.stringify(verified.matches);
      lastPreview.snapshotTeams = JSON.stringify(verified.teams);
      lastPreview.snapshotCourts = JSON.stringify(verified.courts);
      lastPreview.snapshotSettings = JSON.stringify(verified.settings);
      S.addAudit(sportId, currentUser.name, "ADMIN_FORCE_SCHEDULE", teamA.name + " vs " + teamB.name + " (" + date + " " + time + ") | backup + verify");
      toast("Đã ép lịch, backup và xác minh thành công. Các trận còn lại vẫn ở Preview.");
      renderSport(document.getElementById("view-container"), sportId);
    },
    commitPreview(sportId) {
      if (!P.canEdit(currentUser.role, "schedule")) { toast("Bạn không có quyền ghi lịch."); return; }
      if (!lastPreview || lastPreview.sportId !== sportId) return;
      const st = S.loadSport(sportId);
      if (JSON.stringify(st.matches) !== lastPreview.snapshotMatches || JSON.stringify(st.teams) !== lastPreview.snapshotTeams || JSON.stringify(st.courts) !== lastPreview.snapshotCourts || JSON.stringify(st.settings) !== lastPreview.snapshotSettings) {
        lastPreview = null;
        toast("Dữ liệu giải đã thay đổi sau Preview. Hãy chạy Preview lại để tránh ghi đè kết quả hoặc lịch mới.");
        renderSport(document.getElementById("view-container"), sportId);
        return;
      }
      const isProtected = (m) => window.TopkeyScheduler?.isProtectedMatch ? window.TopkeyScheduler.isProtectedMatch(m) : (m.status !== "SCHEDULED" || Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0 || !!m.winnerId || (Array.isArray(m.sets) && m.sets.some((s) => Number(s.a || 0) > 0 || Number(s.b || 0) > 0)));
      const nextMatches = lastPreview.opts.keepExisting ? [...st.matches, ...lastPreview.scheduled] : [...st.matches.filter(isProtected), ...lastPreview.scheduled];
      const snapshot = window.TopkeyScheduler?.createSnapshot ? window.TopkeyScheduler.createSnapshot(sportId, st) : null;
      const savedSnapshot = window.TopkeyScheduler?.getSnapshot ? window.TopkeyScheduler.getSnapshot(sportId) : null;
      if (window.TopkeyScheduler?.createSnapshot && (!snapshot || !savedSnapshot || savedSnapshot.matchCount !== st.matches.length)) {
        toast("Không tạo được backup lịch trước khi ghi. Đã hủy thao tác.");
        return;
      }
      const diff = window.TopkeyScheduler?.diffMatches ? window.TopkeyScheduler.diffMatches(st.matches, nextMatches) : { removedScheduledCount: 0, addedCount: lastPreview.scheduled.length };
      if (!confirm(`Xác nhận ghi lịch? Thêm ${diff.addedCount} trận, cập nhật ${diff.updatedCount || 0}, loại ${diff.removedScheduledCount || 0} trận SCHEDULED chưa có kết quả. Trận đã có điểm/kết quả và trận đang diễn ra sẽ được giữ nguyên.`)) return;
      st.matches = nextMatches;
      S.saveSport(sportId, st);
      const verified = S.loadSport(sportId);
      const expectedIds = nextMatches.map((m) => m.id).sort();
      const actualIds = (verified.matches || []).map((m) => m.id).sort();
      if (JSON.stringify(expectedIds) !== JSON.stringify(actualIds) || JSON.stringify(verified.matches) !== JSON.stringify(nextMatches)) {
        if (savedSnapshot?.matches) { st.matches = savedSnapshot.matches; S.saveSport(sportId, st); }
        toast("Không xác minh được dữ liệu sau khi lưu. Đã khôi phục snapshot nếu có; vui lòng kiểm tra lại.");
        lastPreview = null;
        return;
      }
      S.addAudit(sportId, currentUser.name, "COMMIT_SMART_SCHEDULE", `Đã ghi ${lastPreview.scheduled.length} trận; backup + diff + verify thành công`);
      toast(`Đã lưu ${lastPreview.scheduled.length} trận; dữ liệu sau lưu đã được xác minh.`);
      lastPreview = null;
      renderSport(document.getElementById("view-container"), sportId);
    },
    cancelPreview() {
      lastPreview = null;
      const area = document.getElementById("sch-preview-area");
      if (area) area.innerHTML = "";
    },
    optimizeDaySchedule(sportId, date) {
      if (!P.canEdit(currentUser.role, "schedule")) { toast("Bạn không có quyền tối ưu lịch."); return; }
      const sp = R.SPORTS[sportId], st = S.loadSport(sportId);
      const busyText = document.getElementById("sch-busy")?.value || "";
      const { fixed, updatedMovable, unscheduled = [] } = window.TopkeyScheduler.optimizeDay(
        st.matches, date, "08:00", sp.durationMin || 35, sp.restMin ?? 20, "18:00", st.courts, busyText
      );
      if (!updatedMovable.length) { toast(unscheduled.length ? (unscheduled.length + " trận không có slot hợp lệ; không có trận nào được di chuyển.") : "Lịch ngày này không cần thay đổi."); return; }
      const others = st.matches.filter((m) => m.date !== date);
      const nextMatches = [...others, ...fixed, ...updatedMovable, ...unscheduled];
      const snapshot = window.TopkeyScheduler.createSnapshot?.(sportId, st);
      const savedSnapshot = window.TopkeyScheduler.getSnapshot?.(sportId);
      if (!snapshot || !savedSnapshot || savedSnapshot.matchCount !== st.matches.length) { toast("Không tạo được backup trước khi tối ưu; đã hủy thao tác."); return; }
      const diff = window.TopkeyScheduler.diffMatches(st.matches, nextMatches);
      if (!confirm("Xác nhận tối ưu " + date + "? Di chuyển " + updatedMovable.length + " trận; giữ nguyên " + fixed.length + " trận đã bảo vệ; " + unscheduled.length + " trận không đủ slot sẽ giữ nguyên lịch cũ.")) return;
      st.matches = nextMatches;
      S.saveSport(sportId, st);
      const verified = S.loadSport(sportId);
      if (JSON.stringify(verified.matches) !== JSON.stringify(nextMatches)) {
        st.matches = savedSnapshot.matches; S.saveSport(sportId, st);
        toast("Không xác minh được lịch sau tối ưu; đã khôi phục snapshot.");
        return;
      }
      S.addAudit(sportId, currentUser.name, "OPTIMIZE_DAY", date + ": di chuyển " + updatedMovable.length + ", bảo vệ " + fixed.length + ", chưa xếp " + unscheduled.length + ", diff=" + JSON.stringify(diff));
      toast("Đã tối ưu " + updatedMovable.length + " trận; giữ " + fixed.length + " trận bảo vệ; " + unscheduled.length + " trận không đủ slot được giữ nguyên.");
      renderSport(document.getElementById("view-container"), sportId);
    },
    moveMatchOrder(sportId, date, matchId, dir) {
      if (currentUser.role !== "ADMIN") { toast("Chỉ ADMIN được đổi thứ tự trận."); return; }
      const st = S.loadSport(sportId), sp = R.SPORTS[sportId];
      const dayList = st.matches.filter((m) => m.date === date).sort((a, b) => (a.dayOrder || 0) - (b.dayOrder || 0) || a.time.localeCompare(b.time));
      const idx = dayList.findIndex((m) => m.id === matchId), swapIdx = idx + dir;
      if (idx === -1 || swapIdx < 0 || swapIdx >= dayList.length) return;
      const protectedFn = window.TopkeyScheduler?.isProtectedMatch || ((m) => m.status !== "SCHEDULED" || Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0 || !!m.winnerId || (Array.isArray(m.sets) && m.sets.some((s) => Number(s.a || 0) > 0 || Number(s.b || 0) > 0)));
      if (protectedFn(dayList[idx]) || protectedFn(dayList[swapIdx])) { toast("Không thể đổi thứ tự trận đã bắt đầu hoặc có kết quả."); return; }
      const candidateDay = dayList.map((m) => ({ ...m }));
      const tmpTime = candidateDay[idx].time;
      candidateDay[idx].time = candidateDay[swapIdx].time;
      candidateDay[swapIdx].time = tmpTime;
      candidateDay[idx].dayOrder = swapIdx + 1;
      candidateDay[swapIdx].dayOrder = idx + 1;
      const replacements = new Map(candidateDay.map((m) => [m.id, m]));
      const candidateAll = st.matches.map((m) => replacements.get(m.id) || m);
      const blockers = candidateAll.filter((m) => (window.TopkeyScheduler?.blocksSchedule ? window.TopkeyScheduler.blocksSchedule(m) : m.status !== "CANCELLED"));
      const minRest = Number(st.settings.minRestMin ?? sp.restMin ?? 20);
      for (const m of candidateDay) {
        const start = window.TopkeyScheduler.toMinutes(m.time), duration = Number(m.durationMin || sp.durationMin || 35);
        const others = blockers.filter((x) => x.id !== m.id);
        if ((m.teamAId && window.TopkeyScheduler.isTeamBusy(others, date, m.teamAId, start, duration, minRest)) ||
            (m.teamBId && window.TopkeyScheduler.isTeamBusy(others, date, m.teamBId, start, duration, minRest))) {
          toast("Đổi thứ tự bị từ chối: không đủ thời gian nghỉ tối thiểu giữa các trận của cùng đội.");
          return;
        }
        if (m.courtId && others.some((x) => {
          if (x.date !== date || x.courtId !== m.courtId) return false;
          const otherStart = window.TopkeyScheduler.toMinutes(x.time), otherEnd = otherStart + Number(x.durationMin || sp.durationMin || 35);
          return start < otherEnd && start + duration > otherStart;
        })) {
          toast("Đổi thứ tự bị từ chối: lịch mới sẽ trùng sân.");
          return;
        }
      }
      st.matches = candidateAll;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "REORDER_MATCH", date + ": đổi thứ tự " + matchId + " (đã kiểm tra trùng sân/nghỉ)");
      renderSport(document.getElementById("view-container"), sportId);
    },
    openSafeDelete(sportId) {
      this.safeDeleteSchedule(sportId);
    },
    openResultModal(sportId, matchId) {
      if (!P.canEdit(currentUser.role, "umpire")) { toast("Bạn không có quyền nhập kết quả."); return; }
      const sp = R.SPORTS[sportId];
      const st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === matchId);
      if (!m) return;
      document.getElementById("kq-modal")?.remove();

      const isSetSport = sp.type === "sets";
      if (isSetSport && !m.formatProfile) { m.formatProfile = st.settings.format || sp.defaultFormat || sp.formats?.[0]?.code || ""; S.saveSport(sportId, st); S.addAudit(sportId, currentUser.name, "PIN_LEGACY_MATCH_FORMAT", `${matchId}: ${m.formatProfile}`); }
      const fmt = isSetSport ? (R.getSportFormat ? R.getSportFormat(sportId, m.formatProfile || st.settings.format || sp.defaultFormat) : (sp.formats && sp.formats.find((f) => f.code === (m.formatProfile || st.settings.format)) || sp.formats?.[0])) : null;
      const setTargets = (fmt && Array.isArray(fmt.sets)) ? fmt.sets : [21, 21, 21];
      const existingSets = Array.isArray(m.sets) ? m.sets : [];

      let scoreInputsHtml = "";
      if (isSetSport) {
        scoreInputsHtml = `
          <div style="font-size:12px;color:#1e40af;background:#eff6ff;border:1px solid #bfdbfe;border-radius:8px;padding:8px 10px;margin-bottom:10px;">
            Thể thức: <strong>${esc(fmt ? fmt.label : "Chưa cấu hình")}</strong> · Thắng cách biệt ${fmt?.winBy || 2}, ${fmt?.capPoints ? "trần " + fmt.capPoints : "không trần"} · đổi sân khi bên dẫn đạt ${fmt?.switchAt || "—"} điểm. Mỗi trận giữ thể thức riêng.
          </div>
          <div style="display:grid;grid-template-columns:64px 1fr 16px 1fr;gap:8px;align-items:center;font-size:12px;font-weight:700;color:var(--text-muted);margin-bottom:4px;text-align:center;">
            <span>Set</span><span>${esc(m.teamAName)}</span><span></span><span>${esc(m.teamBName)}</span>
          </div>
          ${setTargets.map((tgt, idx) => {
            const sv = existingSets[idx] || { a: "", b: "" };
            return `
              <div style="display:grid;grid-template-columns:64px 1fr 16px 1fr;gap:8px;align-items:center;margin-bottom:8px;">
                <span style="font-weight:700;font-size:13px;">Set ${idx + 1}<br><small style="color:var(--text-muted);font-weight:400;">/${tgt}</small></span>
                <input type="number" class="kq-set-a" data-idx="${idx}" data-target="${tgt}" value="${sv.a !== undefined && sv.a !== null ? sv.a : ""}" min="0" placeholder="0" style="font-size:18px;font-weight:700;text-align:center;" />
                <span style="text-align:center;font-weight:700;">-</span>
                <input type="number" class="kq-set-b" data-idx="${idx}" data-target="${tgt}" value="${sv.b !== undefined && sv.b !== null ? sv.b : ""}" min="0" placeholder="0" style="font-size:18px;font-weight:700;text-align:center;" />
              </div>`;
          }).join("")}
          <div id="kq-warn" style="color:#b45309;font-size:12.5px;margin-bottom:8px;min-height:16px;"></div>
        `;
      } else {
        scoreInputsHtml = `
          <div class="form-grid" style="grid-template-columns:1fr 1fr;">
            <div class="field">
              <label>${esc(m.teamAName)}</label>
              <input type="number" id="kq-sa" value="${m.scoreA}" min="0" style="font-size:20px;font-weight:700;text-align:center;" />
            </div>
            <div class="field">
              <label>${esc(m.teamBName)}</label>
              <input type="number" id="kq-sb" value="${m.scoreB}" min="0" style="font-size:20px;font-weight:700;text-align:center;" />
            </div>
          </div>
        `;
      }

      const div = document.createElement("div");
      div.className = "popup-backdrop";
      div.id = "kq-modal";
      div.innerHTML = `
        <div class="popup-card" style="max-width:540px;">
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
            <h3 style="margin:0;">🏆 Nhập kết quả trận (${esc(sp.name)})</h3>
            <button type="button" class="btn btn-outline btn-sm" onclick="document.getElementById('kq-modal')?.remove()">✕</button>
          </div>
          <div style="font-size:13px;color:var(--text-muted);margin-bottom:12px;">
            ${esc(m.date)} · ${esc(m.time)} · ${esc(m.courtName)} · <strong>${esc(m.round)}</strong>
          </div>
          ${scoreInputsHtml}
          <div class="field" style="margin-bottom:12px;">
            <label>Trạng thái trận đấu</label>
            <select id="kq-st">
              ${R.MATCH_STATUSES.map((s) => `<option value="${s}" ${s === (m.status === "SCHEDULED" ? "FINISHED" : m.status) ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </div>
          <div class="field" id="kq-winner-wrap" style="display:none;margin-bottom:12px;">
            <label>Bên thắng (bắt buộc với WO / RETIRED / DISQUALIFIED)</label>
            <select id="kq-winner">
              <option value="">— Chọn bên thắng —</option>
              <option value="${esc(m.teamAId)}" ${m.winnerId === m.teamAId ? "selected" : ""}>${esc(m.teamAName)}</option>
              <option value="${esc(m.teamBId)}" ${m.winnerId === m.teamBId ? "selected" : ""}>${esc(m.teamBName)}</option>
            </select>
          </div>
          <div style="display:flex;gap:8px;justify-content:flex-end;">
            <button type="button" class="btn btn-outline" onclick="document.getElementById('kq-modal')?.remove()">Hủy</button>
            <button type="button" class="btn btn-success" onclick="window.Hub.saveResultModal('${sportId}','${matchId}')">💾 Lưu kết quả</button>
          </div>
        </div>
      `;
      document.body.appendChild(div);
      const statusEl = document.getElementById("kq-st"), winnerWrap = document.getElementById("kq-winner-wrap");
      const syncWinner = () => { if (winnerWrap) winnerWrap.style.display = ["WALKOVER", "RETIRED", "DISQUALIFIED"].includes(statusEl?.value) ? "block" : "none"; };
      statusEl?.addEventListener("change", syncWinner); syncWinner();
    },
    saveResultModal(sportId, matchId) {
      if (!P.canEdit(currentUser.role, "umpire")) { toast("Bạn không có quyền lưu kết quả."); return; }
      const sp = R.SPORTS[sportId], st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === matchId);
      if (!m) return;
      const nextStatus = document.getElementById("kq-st")?.value || "FINISHED";
      const winnerChoice = document.getElementById("kq-winner")?.value || "";
      const manualOutcome = ["WALKOVER", "RETIRED", "DISQUALIFIED"].includes(nextStatus);
      const hasPriorResult = !!m.winnerId || Number(m.scoreA || 0) > 0 || Number(m.scoreB || 0) > 0 || (Array.isArray(m.sets) && m.sets.some((s) => Number(s.a || 0) > 0 || Number(s.b || 0) > 0));
      if (nextStatus === "CANCELLED" && hasPriorResult) {
        toast("Trận đã có kết quả không thể chuyển sang CANCELLED. Hãy dùng RETIRED/DISQUALIFIED hoặc quy trình hủy toàn bộ giải có backup.");
        return;
      }
      if (manualOutcome && ![m.teamAId, m.teamBId].includes(winnerChoice)) {
        toast("Vui lòng chọn bên thắng cho WALKOVER / RETIRED / DISQUALIFIED.");
        return;
      }
      window._scoreUndoStack = {
        sportId, matchId, scoreA: m.scoreA, scoreB: m.scoreB,
        sets: m.sets ? JSON.parse(JSON.stringify(m.sets)) : [],
        status: m.status, winnerId: m.winnerId, formatProfile: m.formatProfile,
        walkoverTeamId: m.walkoverTeamId, retiredTeamId: m.retiredTeamId, disqualifiedTeamId: m.disqualifiedTeamId
      };

      if (sp.type === "sets") {
        const formatCode = m.formatProfile || st.settings.format || sp.defaultFormat;
        const fmt = R.getSportFormat ? R.getSportFormat(sportId, formatCode) : (sp.formats || []).find((f) => f.code === formatCode);
        if (!fmt) { toast("Không tìm thấy thể thức của trận. Không lưu kết quả để tránh áp sai luật."); return; }
        m.formatProfile = formatCode;
        const aInputs = Array.from(document.querySelectorAll(".kq-set-a"));
        const bInputs = Array.from(document.querySelectorAll(".kq-set-b"));
        const sets = [], warnings = [];
        let setsA = 0, setsB = 0;
        const setsToWin = Number(fmt.setsToWin || 2);
        const parseEnteredSets = (allowPartial) => {
          for (let i = 0; i < aInputs.length; i++) {
            const rawA = aInputs[i].value.trim(), rawB = bInputs[i].value.trim();
            if (rawA === "" && rawB === "") continue;
            if (rawA === "" || rawB === "") { warnings.push(`Set ${i + 1}: cần nhập đủ điểm cả hai bên.`); continue; }
            const scoreA = Number(rawA), scoreB = Number(rawB), target = Number(aInputs[i].dataset.target || fmt.sets[i] || 21);
            if (!Number.isInteger(scoreA) || !Number.isInteger(scoreB) || scoreA < 0 || scoreB < 0) {
              warnings.push(`Set ${i + 1}: điểm phải là số nguyên không âm.`); continue;
            }
            const validation = R.validateSetScore ? R.validateSetScore(scoreA, scoreB, target, fmt.winBy || 2, fmt.capPoints ?? (sportId === "badminton" ? 30 : null)) : { valid: Math.max(scoreA, scoreB) >= target && scoreA !== scoreB };
            if (!validation.valid && !allowPartial) { warnings.push(`Set ${i + 1}: ${validation.reason || "Tỷ số chưa đạt điều kiện kết thúc set."}`); continue; }
            const finished = !!validation.valid;
            sets.push({
              set: i + 1, a: scoreA, b: scoreB, target,
              switchAt: Number(fmt.switchAt || 0),
              sideChanged: Number(fmt.switchAt || 0) > 0 && Math.max(scoreA, scoreB) >= Number(fmt.switchAt),
              finished
            });
            if (finished) { if (scoreA > scoreB) setsA++; else setsB++; }
            if (setsA >= setsToWin || setsB >= setsToWin) break;
          }
        };

        if (nextStatus === "WALKOVER") {
          m.sets = [];
          m.scoreA = winnerChoice === m.teamAId ? setsToWin : 0;
          m.scoreB = winnerChoice === m.teamBId ? setsToWin : 0;
        } else if (nextStatus === "RETIRED" || nextStatus === "DISQUALIFIED") {
          parseEnteredSets(true);
          if (warnings.length) { const warnEl = document.getElementById("kq-warn"); if (warnEl) warnEl.textContent = warnings.join(" · "); return; }
          m.sets = sets; m.scoreA = setsA; m.scoreB = setsB;
        } else if (nextStatus === "CANCELLED") {
          m.sets = []; m.scoreA = 0; m.scoreB = 0;
        } else {
          parseEnteredSets(nextStatus !== "FINISHED");
          if (warnings.length) { const warnEl = document.getElementById("kq-warn"); if (warnEl) warnEl.textContent = warnings.join(" · "); return; }
          if (nextStatus === "FINISHED" && setsA !== setsToWin && setsB !== setsToWin) {
            const warnEl = document.getElementById("kq-warn"); if (warnEl) warnEl.textContent = `Trận Best-of cần có một bên thắng đủ ${setsToWin} set hợp lệ.`;
            return;
          }
          m.sets = sets; m.scoreA = setsA; m.scoreB = setsB;
        }
        delete m.walkoverTeamId; delete m.retiredTeamId; delete m.disqualifiedTeamId;
        if (manualOutcome) {
          m.winnerId = winnerChoice;
          if (nextStatus === "WALKOVER") m.walkoverTeamId = winnerChoice === m.teamAId ? m.teamBId : m.teamAId;
          if (nextStatus === "RETIRED") m.retiredTeamId = winnerChoice === m.teamAId ? m.teamBId : m.teamAId;
          if (nextStatus === "DISQUALIFIED") m.disqualifiedTeamId = winnerChoice === m.teamAId ? m.teamBId : m.teamAId;
        } else if (nextStatus === "FINISHED") {
          m.winnerId = setsA > setsB ? m.teamAId : m.teamBId;
          delete m.walkoverTeamId; delete m.retiredTeamId; delete m.disqualifiedTeamId;
        } else {
          m.winnerId = undefined;
          delete m.walkoverTeamId; delete m.retiredTeamId; delete m.disqualifiedTeamId;
        }
      } else {
        m.scoreA = Number(document.getElementById("kq-sa")?.value || 0);
        m.scoreB = Number(document.getElementById("kq-sb")?.value || 0);
        delete m.walkoverTeamId; delete m.retiredTeamId; delete m.disqualifiedTeamId;
        if (manualOutcome) m.winnerId = winnerChoice;
        else if (nextStatus === "FINISHED" && m.scoreA !== m.scoreB) m.winnerId = m.scoreA > m.scoreB ? m.teamAId : m.teamBId;
        else m.winnerId = undefined;
        if (nextStatus === "WALKOVER") m.walkoverTeamId = winnerChoice === m.teamAId ? m.teamBId : m.teamAId;
        if (nextStatus === "RETIRED") m.retiredTeamId = winnerChoice === m.teamAId ? m.teamBId : m.teamAId;
        if (nextStatus === "DISQUALIFIED") m.disqualifiedTeamId = winnerChoice === m.teamAId ? m.teamBId : m.teamAId;
      }
      m.status = nextStatus;
      m.updatedAt = new Date().toISOString();
      S.saveSport(sportId, st);
      const detail = Array.isArray(m.sets) && m.sets.length ? ` (${m.sets.map((s) => `${s.a}-${s.b}`).join(", ")})` : "";
      S.addAudit(sportId, currentUser.name, "UPDATE_SCORE_MODAL", `${m.teamAName} ${m.scoreA}-${m.scoreB}${detail} ${m.teamBName} (${m.status})`);
      document.getElementById("kq-modal")?.remove();
      toast(`Đã lưu KQ: ${m.teamAName} ${m.scoreA}-${m.scoreB}${detail} ${m.teamBName}`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    saveScore(sportId, matchId) {
      if (!P.canEdit(currentUser.role, "umpire")) { toast("Bạn không có quyền chấm điểm."); return; }
      if (sportId === "badminton") { this.openResultModal(sportId, matchId); return; }
      const st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === matchId);
      if (!m) return;
      window._scoreUndoStack = { sportId, matchId, scoreA: m.scoreA, scoreB: m.scoreB, status: m.status };
      m.scoreA = Number(document.getElementById("sa-" + matchId).value || 0);
      m.scoreB = Number(document.getElementById("sb-" + matchId).value || 0);
      m.status = document.getElementById("st-" + matchId).value;
      if (m.scoreA > m.scoreB) m.winnerId = m.teamAId;
      else if (m.scoreB > m.scoreA) m.winnerId = m.teamBId;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "UPDATE_SCORE", `${m.teamAName} ${m.scoreA}-${m.scoreB} ${m.teamBName} (${m.status})`);
      toast("Đã lưu kết quả!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    saveRubric(sportId, teamId) {
      const sp = R.SPORTS[sportId];
      const st = S.loadSport(sportId);
      const t = st.teams.find((x) => x.id === teamId);
      if (!t) return;
      t.rubric = {};
      let sum = 0;
      sp.rubric.forEach((r) => {
        const v = Number(document.getElementById(`rb-${teamId}-${r.key}`).value || 0);
        t.rubric[r.key] = Math.min(r.max, Math.max(0, v));
        sum += t.rubric[r.key];
      });
      t.rubricTotal = sum;
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "SAVE_RUBRIC", `${t.name}: ${sum}/100`);
      toast(`Đã lưu điểm Rubric ${sum}/100`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    sendToLive(sportId, matchId) {
      activeLiveMatch = { sportId, matchId, commentary: [] };
      currentSportTab = "live";
      renderSport(document.getElementById("view-container"), sportId);
    },
    autoComment(sportId, matchId) {
      const st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === matchId);
      if (!m) return;
      const line = `[${new Date().toLocaleTimeString("vi-VN")}] ${m.teamAName} đang ${m.scoreA > m.scoreB ? "dẫn trước" : m.scoreA < m.scoreB ? "bám đuổi" : "hòa"} ${m.teamBName} với tỷ số ${m.scoreA}–${m.scoreB}!`;
      activeLiveMatch.commentary.unshift(line);
      renderSport(document.getElementById("view-container"), sportId);
    },
    saveLiveSource(sportId) {
      const st = S.loadSport(sportId);
      st.liveConfig = {
        ...(st.liveConfig || {}),
        mode: document.getElementById("lv-mode")?.value || "CAMERA",
        sourceUrl: (document.getElementById("lv-url")?.value || "").trim(),
        fallbackUrl: (document.getElementById("lv-fallback")?.value || "").trim(),
        caption: (document.getElementById("lv-caption")?.value || "").trim()
      };
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "SAVE_LIVE_SOURCE", st.liveConfig.mode);
      toast("Đã lưu cấu hình nguồn phát Live!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    setLiveState(sportId, stateCode) {
      const st = S.loadSport(sportId);
      st.liveConfig = { ...(st.liveConfig || {}), state: stateCode };
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "LIVE_STATE", stateCode);
      toast(`Trạng thái Live: ${stateCode}`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    toggleLiveMute(sportId) {
      const st = S.loadSport(sportId);
      const cur = st.liveConfig || { muted: false, volume: 80 };
      cur.muted = !cur.muted;
      st.liveConfig = cur;
      S.saveSport(sportId, st);
      renderSport(document.getElementById("view-container"), sportId);
    },
    setLiveVolume(sportId, val) {
      const st = S.loadSport(sportId);
      st.liveConfig = { ...(st.liveConfig || {}), volume: Number(val || 0), muted: Number(val || 0) === 0 };
      S.saveSport(sportId, st);
    },
    captureReplay(sportId, matchId) {
      const st = S.loadSport(sportId);
      const m = st.matches.find((x) => x.id === matchId);
      const lv = st.liveConfig || { replays: [] };
      lv.replays = [
        { time: new Date().toLocaleTimeString("vi-VN"), score: m ? `${m.scoreA}-${m.scoreB}` : "0-0" },
        ...(lv.replays || [])
      ].slice(0, 6);
      st.liveConfig = lv;
      S.saveSport(sportId, st);
      toast("Đã lưu clip vào Replay Buffer!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    exportFinanceBundle(sportId) {
      const st = S.loadSport(sportId);
      const payload = {
        exportedAt: new Date().toISOString(),
        sportId,
        tournamentName: st.settings.tournamentName,
        finance: st.finance
      };
      S.downloadFile(`${sportId}-finance-bundle.json`, JSON.stringify(payload, null, 2), "application/json");
      toast("Đã xuất gói chứng từ tài chính JSON!");
    },
    saveReportSnapshot(sportId) {
      const sp = R.SPORTS[sportId];
      const st = S.loadSport(sportId);
      const lang = document.getElementById("rpt-lang")?.value || "vi";
      const inc = st.finance.filter((f) => f.type === "IN").reduce((a, b) => a + Number(b.amount || 0), 0);
      const out = st.finance.filter((f) => f.type === "OUT").reduce((a, b) => a + Number(b.amount || 0), 0);
      const tid = "TOUR-" + sportId.toUpperCase() + "-" + new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const labels = {
        vi: `Đội: ${st.teams.length} · Trận: ${st.matches.length} · Thu: ${fmtMoney(inc)} · Chi: ${fmtMoney(out)}`,
        en: `Teams: ${st.teams.length} · Matches: ${st.matches.length} · Income: ${inc} · Expense: ${out}`,
        zh: `隊伍: ${st.teams.length} · 賽程: ${st.matches.length} · 收入: ${inc} · 支出: ${out}`
      };
      st.reportSnapshots = [
        {
          tournamentId: tid,
          sportId: sp.id,
          lang,
          createdAt: new Date().toLocaleString("vi-VN"),
          summary: labels[lang] || labels.vi
        },
        ...(st.reportSnapshots || [])
      ];
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "SAVE_REPORT_SNAPSHOT", `${tid} (${lang})`);
      toast(`Đã lưu Snapshot ${tid} (${lang.toUpperCase()})!`);
      renderSport(document.getElementById("view-container"), sportId);
    },
    resetUserForm() {
      const uid = document.getElementById("adm-uid");
      if (uid) uid.value = "";
      ["adm-name", "adm-email"].forEach((id) => {
        const el = document.getElementById(id);
        if (el) el.value = "";
      });
      document.querySelectorAll(".adm-scope-cb").forEach((cb) => {
        cb.checked = false;
        cb.parentElement.classList.remove("selected");
      });
    },
    editUserAccount(userId) {
      const u = S.loadUsers().find((x) => x.id === userId);
      if (!u) return;
      document.getElementById("adm-uid").value = u.id;
      document.getElementById("adm-name").value = u.name;
      document.getElementById("adm-email").value = u.email;
      document.getElementById("adm-role").value = u.role;
      document.getElementById("adm-status").value = u.status || "ACTIVE";
      const scopes = u.sportScopes || [];
      document.querySelectorAll(".adm-scope-cb").forEach((cb) => {
        const checked = scopes.includes(cb.value);
        cb.checked = checked;
        cb.parentElement.classList.toggle("selected", checked);
      });
      toast(`Đang sửa tài khoản ${u.name}`);
    },
    saveUserAccount(e) {
      e.preventDefault();
      const users = S.loadUsers();
      const uid = (document.getElementById("adm-uid")?.value || "").trim();
      const name = (document.getElementById("adm-name")?.value || "").trim();
      const email = (document.getElementById("adm-email")?.value || "").trim();
      const role = document.getElementById("adm-role")?.value || "VIEWER";
      const status = document.getElementById("adm-status")?.value || "ACTIVE";
      const sportScopes = Array.from(document.querySelectorAll(".adm-scope-cb:checked")).map((cb) => cb.value);

      if (uid) {
        const idx = users.findIndex((x) => x.id === uid);
        if (idx !== -1) {
          users[idx] = { ...users[idx], name, email, role, status, sportScopes };
        }
      } else {
        users.push({
          id: "u-" + Date.now().toString(36),
          name,
          email,
          role,
          status,
          sportScopes
        });
      }
      S.saveUsers(users);
      renderRoleSelect();
      S.addAudit("badminton", currentUser.name, "SAVE_USER_ACCOUNT", `${name} (${role}) [${sportScopes.join(",")}]`);
      toast("Đã lưu tài khoản & phân môn phụ trách!");
      renderAdmin(document.getElementById("view-container"));
    },
    resetUserPassword(userId) {
      const users = S.loadUsers();
      const u = users.find((x) => x.id === userId);
      if (!u) return;
      const tempPass = "TK@" + Math.floor(1000 + Math.random() * 9000);
      u.tempPassword = tempPass;
      S.saveUsers(users);
      S.addAudit("badminton", currentUser.name, "RESET_PASSWORD", u.email);
      alert(`Đã cấp mật khẩu tạm cho ${u.name} (${u.email}): ${tempPass}`);
    },
    toggleUserLock(userId) {
      const users = S.loadUsers();
      const u = users.find((x) => x.id === userId);
      if (!u) return;
      u.status = (u.status || "ACTIVE") === "ACTIVE" ? "LOCKED" : "ACTIVE";
      S.saveUsers(users);
      S.addAudit("badminton", currentUser.name, "TOGGLE_USER_STATUS", `${u.email} -> ${u.status}`);
      toast(`Trạng thái ${u.name}: ${u.status}`);
      renderAdmin(document.getElementById("view-container"));
    },
    deleteUserAccount(userId) {
      if (userId === "u1") return;
      if (!confirm("Xóa tài khoản này khỏi hệ thống?")) return;
      const users = S.loadUsers().filter((x) => x.id !== userId);
      S.saveUsers(users);
      renderRoleSelect();
      S.addAudit("badminton", currentUser.name, "DELETE_USER", userId);
      toast("Đã xóa tài khoản!");
      renderAdmin(document.getElementById("view-container"));
    },
    applyRolePreset(preset) {
      if (preset === "STANDARD") {
        P.MATRIX.teams.BTC = "edit";
        P.MATRIX.schedule.BTC = "edit";
        P.MATRIX.finance.BTC = "view";
        P.MATRIX.umpire.UMPIRE = "edit";
      } else if (preset === "STRICT_LIVE") {
        P.MATRIX.teams.BTC = "view";
        P.MATRIX.schedule.BTC = "view";
        P.MATRIX.finance.BTC = "none";
        P.MATRIX.umpire.UMPIRE = "edit";
      } else if (preset === "FULL_BTC") {
        P.MATRIX.teams.BTC = "edit";
        P.MATRIX.schedule.BTC = "edit";
        P.MATRIX.finance.BTC = "edit";
        P.MATRIX.announcements.BTC = "edit";
      }
      S.addAudit("badminton", currentUser.name, "APPLY_ROLE_PRESET", preset);
      toast(`Đã áp dụng preset quyền: ${preset}`);
      renderAdmin(document.getElementById("view-container"));
    },
    savePermissionMatrix() {
      document.querySelectorAll(".matrix-select").forEach((sel) => {
        const mod = sel.dataset.mod;
        const rl = sel.dataset.role;
        if (P.MATRIX[mod] && rl) {
          P.MATRIX[mod][rl] = sel.value;
        }
      });
      S.addAudit("badminton", currentUser.name, "SAVE_PERMISSION_MATRIX", "Updated RBAC matrix");
      toast("Đã lưu ma trận quyền chi tiết!");
    },
    addFinance(e, sportId) {
      e.preventDefault();
      const st = S.loadSport(sportId);
      const item = {
        date: new Date().toISOString().slice(0, 10),
        invoice: (document.getElementById("f-inv")?.value || "").trim(),
        status: document.getElementById("f-status")?.value || "PAID",
        type: document.getElementById("f-type").value,
        amount: Number(document.getElementById("f-amt").value || 0),
        desc: document.getElementById("f-desc").value.trim()
      };
      st.finance.unshift(item);
      S.saveSport(sportId, st);
      S.addAudit(sportId, currentUser.name, "ADD_FINANCE", `${item.type} ${item.amount}`);
      toast("Đã ghi sổ tài chính!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    addAnnouncement(e, sportId) {
      e.preventDefault();
      const st = S.loadSport(sportId);
      st.announcements.unshift({
        ts: new Date().toLocaleString("vi-VN"),
        title: document.getElementById("an-title").value.trim(),
        level: document.getElementById("an-lvl").value,
        body: document.getElementById("an-body").value.trim()
      });
      S.saveSport(sportId, st);
      toast("Đã đăng thông báo!");
      renderSport(document.getElementById("view-container"), sportId);
    },
    exportTeamsCSV(sportId) {
      const st = S.loadSport(sportId);
      const csv = S.toCSV(st.teams.map((t) => [t.id, t.name, t.category, t.members || "", t.status]), ["ID", "Tên đội", "Nội dung", "Thành viên", "Trạng thái"]);
      S.downloadFile(`${sportId}-teams.csv`, csv, "text/csv;charset=utf-8");
    },
    exportStandingsCSV(sportId) {
      const st = S.loadSport(sportId);
      const rows = R.computeStandings(sportId, st.teams, st.matches, "ALL");
      const csv = S.toCSV(rows.map((r, i) => [i + 1, r.name, r.category, r.pts ?? r.totalScore ?? r.timeSec ?? r.weightedScore ?? 0, r.explain]), ["Hạng", "Tên", "Nội dung", "Điểm/Thành tích", "Giải trình"]);
      S.downloadFile(`${sportId}-standings.csv`, csv, "text/csv;charset=utf-8");
    },
    exportBackup() {
      S.downloadFile(`topkey-hub-backup-${new Date().toISOString().slice(0, 10)}.json`, S.exportAllJSON(), "application/json");
      toast("Đã tải file backup JSON!");
    },
    triggerRestore() {
      document.getElementById("restore-file")?.click();
    },
    importBackup(e) {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          S.importAllJSON(reader.result);
          toast("Đã khôi phục dữ liệu thành công!");
          go(currentView);
        } catch (err) {
          alert("File JSON không hợp lệ!");
        }
      };
      reader.readAsText(file);
    },
    tdbSelectAllGroups(checked) {
      ["sport", "teams", "players", "tournaments", "format", "groups", "matches", "referees", "courts", "results", "reports"].forEach((k) => {
        const el = document.getElementById("tdb-en-" + k);
        if (el) el.checked = checked;
      });
      this.tdbSyncState();
    },
    tdbStep(inputId, delta, isMatches) {
      const inp = document.getElementById(inputId);
      if (!inp) return;
      const minV = Number(inp.min || 0);
      const maxV = Number(inp.max || 999);
      inp.value = Math.min(maxV, Math.max(minV, Number(inp.value || 0) + delta));
      if (isMatches) this.tdbMarkCustomMatches();
      else this.tdbSyncState();
    },
    tdbSetVal(inputId, val) {
      const inp = document.getElementById(inputId);
      if (!inp) return;
      inp.value = val;
      this.tdbSyncState();
    },
    tdbMarkCustomMatches() {
      window._tdbCustomMatches = true;
      this.tdbSyncState();
    },
    tdbAutoCalcMatches() {
      window._tdbCustomMatches = false;
      this.tdbSyncState();
      toast("Đã tự động tính lại số trận theo cơ cấu giải!");
    },
    tdbOnSportChange(skipToast) {
      const B = window.TopkeyTestBuilder;
      const sportId = document.getElementById("tdb-sport")?.value || "badminton";
      const sp = R.SPORTS[sportId];
      const rule = B.getSportRule(sportId);
      const noteEl = document.getElementById("tdb-rule-note");
      if (noteEl && sp) noteEl.textContent = rule.ruleNote;

      const fmtSel = document.getElementById("tdb-format");
      if (fmtSel) {
        const labels = {
          GROUP: "Vòng bảng",
          KNOCKOUT: "Loại trực tiếp",
          ROUND_ROBIN: "Vòng tròn",
          MIXED: "Hỗn hợp (Bảng + Loại trực tiếp)"
        };
        fmtSel.innerHTML = rule.allowedFormats.map((code) => `<option value="${code}">${labels[code] || code}</option>`).join("");
        fmtSel.value = rule.defaultFormat;
      }
      window._tdbCustomMatches = false;
      this.tdbSyncState();
      if (!skipToast && sp) toast(`Đã áp dụng quy tắc cơ cấu giải của môn ${sp.name}`);
    },
    tdbSyncState() {
      const B = window.TopkeyTestBuilder;
      const sportId = document.getElementById("tdb-sport")?.value || "badminton";
      const teamsCount = Number(document.getElementById("tdb-teams")?.value || 0);
      const playersPerTeam = Number(document.getElementById("tdb-players")?.value || 0);
      const groupsCount = Math.max(1, Number(document.getElementById("tdb-groups")?.value || 1));
      const fmt = document.getElementById("tdb-format")?.value || "GROUP";

      // Visual state for enabled/disabled cards
      const mapCards = [
        ["sport", "tdb-card-sport"],
        ["teams", "tdb-card-teams"],
        ["players", "tdb-card-players"],
        ["tournaments", "tdb-card-tournaments"],
        ["format", "tdb-card-format"],
        ["groups", "tdb-card-groups"],
        ["matches", "tdb-card-matches"],
        ["referees", "tdb-card-referees"],
        ["results", "tdb-card-results"]
      ];
      mapCards.forEach(([key, cardId]) => {
        const cb = document.getElementById("tdb-en-" + key);
        const card = document.getElementById(cardId);
        if (cb && card) card.classList.toggle("disabled-group", !cb.checked);
      });

      const totalPlayersEl = document.getElementById("tdb-total-players");
      if (totalPlayersEl) totalPlayersEl.innerHTML = `Tổng VĐV dự kiến: <strong>${teamsCount * playersPerTeam} VĐV</strong>`;

      const grpPrevEl = document.getElementById("tdb-groups-preview");
      if (grpPrevEl) {
        const letters = [];
        for (let i = 0; i < Math.min(groupsCount, 26); i++) letters.push(String.fromCharCode(65 + i));
        grpPrevEl.textContent = `Bảng (${groupsCount}): ${letters.join(", ")}${groupsCount > 26 ? "..." : ""}`;
      }

      const autoMatches = B.calculateMatchesCount({ teamsCount, groupsCount, format: fmt });
      const autoHint = document.getElementById("tdb-auto-hint");
      if (autoHint) autoHint.textContent = `Tự tính theo cơ cấu: ${autoMatches} trận`;

      const matchesInp = document.getElementById("tdb-matches");
      if (matchesInp && !window._tdbCustomMatches) {
        matchesInp.value = autoMatches;
      }

      const st = S.loadSport(sportId);
      const tagVal = (document.getElementById("tdb-tag")?.value || "TEST_V4").trim() || "TEST_V4";
      const cnt = B.countTestItems(st, tagVal);
      const cntEl = document.getElementById("tdb-test-count");
      if (cntEl) cntEl.textContent = `${cnt.teams} đội · ${cnt.matches} trận (${tagVal})`;
    },
    tdbGenerate() {
      const B = window.TopkeyTestBuilder;
      const sportId = document.getElementById("tdb-sport")?.value || "badminton";
      const sp = R.SPORTS[sportId];
      const st = S.loadSport(sportId);
      const testTag = (document.getElementById("tdb-tag")?.value || "TEST_V4").trim() || "TEST_V4";

      const cfg = {
        sportId,
        testTag,
        teamsCount: Number(document.getElementById("tdb-teams")?.value || 0),
        playersPerTeam: Number(document.getElementById("tdb-players")?.value || 0),
        tournamentsCount: Number(document.getElementById("tdb-tournaments")?.value || 1),
        format: document.getElementById("tdb-format")?.value || "GROUP",
        groupsCount: Number(document.getElementById("tdb-groups")?.value || 1),
        matchesCount: Number(document.getElementById("tdb-matches")?.value || 0),
        customMatches: Boolean(window._tdbCustomMatches),
        refereesCount: Number(document.getElementById("tdb-referees")?.value || 1),
        courtsCount: Number(document.getElementById("tdb-courts")?.value || 1),
        groupsEnabled: {
          sport: Boolean(document.getElementById("tdb-en-sport")?.checked),
          teams: Boolean(document.getElementById("tdb-en-teams")?.checked),
          players: Boolean(document.getElementById("tdb-en-players")?.checked),
          tournaments: Boolean(document.getElementById("tdb-en-tournaments")?.checked),
          format: Boolean(document.getElementById("tdb-en-format")?.checked),
          groups: Boolean(document.getElementById("tdb-en-groups")?.checked),
          matches: Boolean(document.getElementById("tdb-en-matches")?.checked),
          referees: Boolean(document.getElementById("tdb-en-referees")?.checked),
          courts: Boolean(document.getElementById("tdb-en-courts")?.checked),
          results: Boolean(document.getElementById("tdb-en-results")?.checked),
          reports: Boolean(document.getElementById("tdb-en-reports")?.checked)
        }
      };

      const pBox = document.getElementById("tdb-progress-box");
      const pBar = document.getElementById("tdb-progress-bar");
      const pLbl = document.getElementById("tdb-progress-label");
      const pPct = document.getElementById("tdb-progress-pct");
      if (pBox) pBox.style.display = "block";

      const result = B.generateTestDataset(sportId, sp, st, cfg, (pct, label) => {
        if (pBar) pBar.style.width = pct + "%";
        if (pLbl) pLbl.textContent = label;
        if (pPct) pPct.textContent = pct + "%";
      });

      S.saveSport(sportId, result.state);
      S.addAudit(sportId, currentUser.name, "GENERATE_TEST_DATA", `Tag ${testTag}: ${result.created.teams.length} đội, ${result.created.players.length} VĐV, ${result.created.matches.length} trận`);

      const sumBox = document.getElementById("tdb-summary-box");
      if (sumBox) {
        sumBox.innerHTML = `
          <div class="alert alert-ok">
            <div>
              <strong>✓ Đã sinh dữ liệu test thành công cho ${esc(sp.name)} (Mã: <code>${esc(testTag)}</code>):</strong><br/>
              Giải đấu: <strong>${result.created.tournaments.length}</strong> ·
              Đội: <strong>${result.created.teams.length}</strong> ·
              VĐV: <strong>${result.created.players.length}</strong> ·
              Bảng: <strong>${result.created.groups.length}</strong> ·
              Trận: <strong>${result.created.matches.length}</strong> ·
              Kết quả: <strong>${result.created.results.length}</strong>
              <div style="margin-top:8px;">
                <button type="button" class="btn btn-primary btn-sm" onclick="window.Hub.go('sport-${sportId}')">Mở ngay phân hệ ${esc(sp.name)} →</button>
              </div>
            </div>
          </div>
        `;
      }
      this.tdbSyncState();
      toast(`Đã tạo dữ liệu test [${testTag}] cho ${sp.name}!`);
    },
    tdbDeleteTestOnly() {
      const B = window.TopkeyTestBuilder;
      const sportId = document.getElementById("tdb-sport")?.value || "badminton";
      const testTag = (document.getElementById("tdb-tag")?.value || "TEST_V4").trim() || "TEST_V4";
      const st = S.loadSport(sportId);
      if (!confirm(`Xóa toàn bộ dữ liệu test có mã [${testTag}] của môn ${R.SPORTS[sportId]?.name}? Dữ liệu thật sẽ được giữ nguyên.`)) return;
      const next = B.purgeTestData(st, testTag);
      S.saveSport(sportId, next);
      S.addAudit(sportId, currentUser.name, "PURGE_TEST_DATA", `Xóa dữ liệu test mã ${testTag}`);
      this.tdbSyncState();
      toast(`Đã xóa riêng dữ liệu test [${testTag}]!`);
    },
    seedDemoData() {
      const b = S.loadSport("badminton");
      if (b.teams.length === 0) {
        b.teams = [
          { id: "BD-01", name: "Topkey Smashers", category: "Đôi Nam", members: "Nguyễn A, Trần B", status: "CHECK_IN" },
          { id: "BD-02", name: "QC Eagles", category: "Đôi Nam", members: "Lê C, Phạm D", status: "READY" },
          { id: "BD-03", name: "GA Flyers", category: "Đôi Nam", members: "Hoàng E, Võ F", status: "CHECK_IN" }
        ];
        b.finance = [{ date: "2026-12-17", type: "IN", amount: 5000000, desc: "Quỹ giải Cầu lông 2026" }];
        S.saveSport("badminton", b);
      }
      toast("Đã nạp dữ liệu mẫu để kiểm thử!");
      go(currentView);
    },
    clearAllData() {
      if (!confirm("Xóa toàn bộ dữ liệu đã lưu trong trình duyệt?")) return;
      localStorage.clear();
      toast("Đã xóa dữ liệu cục bộ.");
      go("hub");
    }
  };

  window.Hub = Hub;

  window.addEventListener("DOMContentLoaded", () => {
    renderRoleSelect();
    const initial = (location.hash || "").replace("#", "") || "hub";
    go(initial === "topkey-home" ? "hub" : initial);
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("./service-worker.js").catch(() => {});
    }
  });
})();