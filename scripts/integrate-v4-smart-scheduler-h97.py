#!/usr/bin/env python3
from pathlib import Path
import shutil, subprocess, sys

root = Path("topkey/v4-preview")
app_path = root / "assets/js/app.js"
html_path = root / "index.html"
scheduler_path = root / "assets/js/smart-scheduler-h97.js"
if not app_path.is_file() or not html_path.is_file():
    raise SystemExit("V4 source files missing after archive extraction")

app = app_path.read_text(encoding="utf-8")
html = html_path.read_text(encoding="utf-8")
busy_anchor = '<textarea id="sch-busy" placeholder="VD: BD-01:2026-12-20"></textarea>'
busy_replacement = busy_anchor + """
          <div class="form-grid">
            <div class="field"><label>Ưu tiên ngày cho đội (MÃ/TÊN:YYYY-MM-DD,...)</label><textarea id="sch-priority" placeholder="BD-01:2026-12-21,2026-12-22"></textarea></div>
            <div class="field"><label>Ngày bận theo tên VĐV (TÊN:YYYY-MM-DD,...)</label><textarea id="sch-player-busy" placeholder="Nguyễn Văn A:2026-12-20"></textarea></div>
            <div class="field"><label>Giới hạn đội/ngày (mặc định 1; ngoại lệ 2–4)</label><textarea id="sch-team-limits" placeholder="BD-01:2&#10;BD-02:2026-12-20..2026-12-22:3"></textarea></div>
          </div>
"""
if "id=\"sch-player-busy\"" not in app:
    if busy_anchor not in app:
        raise SystemExit("Cannot find V4 busy-date UI anchor; refusing to deploy partial integration")
    app = app.replace(busy_anchor, busy_replacement, 1)

opts_anchor = 'busyDatesText: document.getElementById("sch-busy").value,'
opts_replacement = opts_anchor + """
        priorityDatesText: document.getElementById("sch-priority")?.value || "",
        playerBusyText: document.getElementById("sch-player-busy")?.value || "",
        teamDailyLimitsText: document.getElementById("sch-team-limits")?.value || "",
"""
if "teamDailyLimitsText:" not in app:
    if opts_anchor not in app:
        raise SystemExit("Cannot find V4 scheduler options anchor; refusing to deploy partial integration")
    app = app.replace(opts_anchor, opts_replacement, 1)

script_anchor = '<script src="assets/js/smart-scheduler.js"></script>'
script_replacement = script_anchor + '\n<script src="assets/js/smart-scheduler-h97.js?v=v4-h97-tk9-20261217"></script>'
if "smart-scheduler-h97.js" not in html:
    if script_anchor not in html:
        raise SystemExit("Cannot find V4 scheduler script anchor; refusing to deploy partial integration")
    html = html.replace(script_anchor, script_replacement, 1)

shutil.copy2(Path("scripts/topkey-v4-smart-scheduler-h97.js"), scheduler_path)
app_path.write_text(app, encoding="utf-8")
html_path.write_text(html, encoding="utf-8")
for p in [app_path, scheduler_path]:
    subprocess.run(["node", "--check", str(p)], check=True)
subprocess.run(["node", "scripts/test-topkey-v4-smart-scheduler-h97.cjs", str(scheduler_path)], check=True)
if "smart-scheduler-h97.js" not in html or "teamDailyLimitsText:" not in app:
    raise SystemExit("V4 H97 integration verification failed")
print("PASS: V4 H97/TK9 scheduler integrated; V4 app and data layer preserved.")
