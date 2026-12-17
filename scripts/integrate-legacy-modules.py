#!/usr/bin/env python3
"""Integrate the preserved legacy badminton and VLog applications into the VNext Hub shell."""
from pathlib import Path

target = Path("topkey/vnext-preview/assets/js/app.js")
source = target.read_text(encoding="utf-8")
start = source.find("  function renderSport(el, sportId) {")
end = source.find("  function renderSportOverview(body, sp, st) {", start)
if start < 0 or end < 0:
    raise SystemExit("Could not locate renderSport function boundaries")
segment = source[start:end]
marker = "    const st = S.loadSport(sportId);"
if 'renderLegacyModule(el, sportId, sp)' not in segment:
    if segment.count(marker) != 1:
        raise SystemExit(f"Expected one state-load point inside renderSport, found {segment.count(marker)}")
    segment = segment.replace(marker, '''    if (sportId === "badminton" || sportId === "vlog") {
      renderLegacyModule(el, sportId, sp);
      return;
    }

''' + marker, 1)
source = source[:start] + segment + source[end:]

if "function renderLegacyModule(" not in source:
    anchor = "  function renderSportOverview(body, sp, st) {"
    legacy = r'''  // Keep mature sport engines authoritative; Hub supplies unified navigation.
  function renderLegacyModule(el, sportId, sp) {
    const isBadminton = sportId === "badminton";
    const title = isBadminton ? "Cầu lông · Engine hiện hữu" : "VLog · Hệ thống cũ";
    const src = isBadminton
      ? "../sports/vnext/index.html?sport=badminton&hubEmbed=1"
      : "../sports/diy-vlog/index.html?hubEmbed=1";
    const description = isBadminton
      ? "Giữ nguyên engine cầu lông schema v3, lịch thi đấu, chấm điểm, BXH, trọng tài, Live/BLV và dữ liệu Firebase hiện hữu."
      : "Mở nguyên phân hệ VLog cũ: quản lý bài dự thi, TikTok Stats Reader, tự động đọc số liệu, nhập CSV, đa ngôn ngữ và bảng xếp hạng.";
    el.innerHTML = \`
      <div class="no-print" style="margin-bottom:12px;">
        <button class="btn btn-outline btn-sm" onclick="window.Hub.go('hub')">← Quay lại Hub</button>
      </div>
      <div class="hero" style="padding:16px 20px;margin-bottom:12px;">
        <div style="min-width:0"><h2>\${sp.icon} \${title}</h2><p>\${description}</p></div>
        <div class="hero-tags">
          <span class="hero-tag">Tích hợp trong TOPKEY Hub</span>
          <a class="btn btn-primary btn-sm" href="\${src}" target="_blank" rel="noopener">Mở riêng ↗</a>
        </div>
      </div>
      <section class="panel" style="padding:8px;overflow:hidden">
        <iframe title="\${isBadminton ? "TOPKEY Cầu lông" : "TOPKEY VLog"}"
          src="\${src}" loading="eager" referrerpolicy="same-origin"
          allow="camera; microphone; autoplay; fullscreen; display-capture" allowfullscreen
          style="display:block;width:100%;height:calc(100vh - 210px);min-height:680px;border:0;border-radius:10px;background:#fff"></iframe>
      </section>
    \`;
  }

'''
    legacy = legacy.replace("\\`", "`").replace("\\${", "${")
    if source.count(anchor) != 1:
        raise SystemExit("Could not locate renderSportOverview insertion point")
    source = source.replace(anchor, legacy + anchor, 1)

target.write_text(source, encoding="utf-8")
print("Integrated badminton and legacy VLog routes into Hub.")
