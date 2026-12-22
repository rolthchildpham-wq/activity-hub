#!/usr/bin/env python3
"""Apply production-safety and mobile-preview fixes to an extracted V9 archive."""
from pathlib import Path
import sys

root = Path(sys.argv[1]).resolve()
index = root / "index.html"
app = root / "assets/js/app.js"
css = root / "assets/css/styles.css"
for p in (index, app, css):
    if not p.is_file():
        raise SystemExit(f"Required V9 preview file missing: {p}")

def replace_once(text: str, old: str, new: str, label: str) -> str:
    count = text.count(old)
    if count != 1:
        raise SystemExit(f"Expected exactly one {label}; found {count}")
    return text.replace(old, new, 1)

h = index.read_text(encoding="utf-8")
icon = root.parent / "icons/topkey-192.png"
if not icon.is_file():
    raise SystemExit(f"Production Hub favicon missing: {icon}")
(root / "favicon.png").write_bytes(icon.read_bytes())
if 'class="v9-preview-banner"' not in h:
    h = replace_once(
        h, "</head>",
        '  <link rel="icon" type="image/png" href="./favicon.png" />\n</head>',
        "head close for preview favicon",
    )
    h = replace_once(
        h, "<body>",
        '<body>\n  <div class="v9-preview-banner" role="status"><strong>V11.2 PREVIEW · LOCAL-ONLY</strong> — Dữ liệu chỉ lưu trên trình duyệt này; chưa kết nối Firebase Auth/Database, không dùng dữ liệu hoặc tài khoản thật. <a href="https://topkey-activity-management.web.app/">Mở Hub Production</a></div>',
        "body start for preview warning",
    )
h = h.replace("● Lưu trữ cục bộ · Firebase-ready", "● PREVIEW · Chưa kết nối Firebase")
h = h.replace('<div class="topbar-title">HỆ THỐNG QUẢN LÝ THỂ THAO & HOẠT ĐỘNG XÃ ĐOÀN</div>', '<div class="topbar-title">TOPKEY HUB</div>')
h = h.replace('aria-label="Chọn tài khoản / vai trò"', 'aria-label="Chọn vai trò demo"')
index.write_text(h, encoding="utf-8")

j = app.read_text(encoding="utf-8")
j = replace_once(
    j,
    "Quản lý tập trung 7 phân hệ thể thao VNext và cuộc thi VLog 2026. Mọi thao tác thêm đội, xếp lịch, chấm điểm, tài chính và xuất báo cáo đều lưu thật theo từng root dữ liệu độc lập.",
    "Bản Preview local-only: dữ liệu demo chỉ lưu trên trình duyệt hiện tại; chưa đồng bộ Firebase và không thay thế phân hệ Production. Đăng nhập, phân quyền và dữ liệu thật phải thực hiện tại Hub/VNext Production.",
    "misleading local-only hero disclosure",
)
j = j.replace("Đồng bộ cục bộ & sẵn sàng Firebase", "Chỉ lưu cục bộ trên trình duyệt")
j = j.replace("${esc(u.role)} · ${esc(u.name)}", "${esc(u.role)} · Demo")
j = replace_once(
    j,
    '<span>Đã xử lý trực tiếp trên mã nguồn: Sidebar đủ 7 môn + VLog, ID <code>#testlab-panel</code> khớp liên kết, CSS hợp nhất không xung đột, và toàn bộ chức năng CRUD/Scheduler/RBAC chạy thật.</span>',
    '<span>Preview sandbox: Sidebar đủ 7 môn + VLog; CRUD/Scheduler/RBAC chỉ chạy trong trình duyệt này, chưa dùng Firebase Auth/Database và không thay thế Production.</span>',
    "misleading Test Lab claim",
)
j = j.replace("Nạp dữ liệu mẫu 7 môn để test nhanh", "Nạp dữ liệu mẫu Cầu lông (sandbox)")
j = j.replace("Nạp mẫu nhanh 7 môn", "Nạp mẫu nhanh Cầu lông (sandbox)")
j = j.replace('toast("Đã nạp dữ liệu mẫu để kiểm thử!");', 'toast("Đã nạp dữ liệu mẫu Cầu lông (sandbox)!");')
j = replace_once(
    j,
    "      localStorage.clear();",
    '''      // Clear only TOPKEY sandbox namespaces; preserve unrelated origin data.
      const keysToRemove = Object.keys(localStorage).filter((key) =>
        key.startsWith("TOPKEY_HUB_VNEXT::") || key === "TOPKEY_V11_SPORT_OPS_STATE_v1"
      );
      keysToRemove.forEach((key) => localStorage.removeItem(key));''',
    "global localStorage.clear call",
)
app.write_text(j, encoding="utf-8")

c = css.read_text(encoding="utf-8")
if ".v9-preview-banner" not in c:
    c += """\n\n/* Preview-only disclosure: never present this local sandbox as Production. */
.v9-preview-banner {
  position: relative; z-index: 10001; display: block; width: 100%;
  box-sizing: border-box; padding: 9px 14px; text-align: center;
  background: #fff4d6; color: #78350f; border-bottom: 1px solid #f59e0b;
  font-size: 12px; line-height: 1.45; font-weight: 600;
}
.v9-preview-banner strong { font-weight: 900; }
.v9-preview-banner a { color: #1d4ed8; text-decoration: underline; font-weight: 800; margin-left: 6px; }
@media (max-width: 768px) {
  /* The topbar already has a menu button; this floating control overlaps the hero. */
  .sidebar-focus-toggle { display: none !important; }
  .topbar-title { max-width: 100px !important; font-size: 0 !important; overflow: hidden !important; }
  .topbar-title::after { content: "TOPKEY HUB"; font-size: 12px; font-weight: 900; letter-spacing: .2px; }
  #role-selector { display: none !important; }
  .v9-preview-banner { padding: 8px 10px; font-size: 11px; }
}
"""
css.write_text(c, encoding="utf-8")

h = index.read_text(encoding="utf-8")
j = app.read_text(encoding="utf-8")
c = css.read_text(encoding="utf-8")
assert 'class="v9-preview-banner"' in h
assert (root / "favicon.png").is_file()
assert "PREVIEW · Chưa kết nối Firebase" in h
assert "lưu thật theo từng root dữ liệu độc lập" not in j
assert "localStorage.clear()" not in j
assert "TOPKEY_HUB_VNEXT::" in j
assert ".sidebar-focus-toggle { display: none !important; }" in c
assert "Nạp dữ liệu mẫu Cầu lông (sandbox)" in j
assert '<div class="topbar-title">TOPKEY HUB</div>' in h
assert "${esc(u.role)} · ${esc(u.name)}" not in j
assert "chạy thật" not in j
assert '.topbar-title::after { content: "TOPKEY HUB";' in c
assert "#role-selector { display: none !important; }" in c
print("PASS: V9 preview disclaimer, local-only wording, namespaced clear, seed label, favicon and mobile overlap fixes.")
