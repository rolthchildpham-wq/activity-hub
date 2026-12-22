#!/usr/bin/env python3
"""Verify the deployed TOPKEY Hub shell and its complete sport navigation."""
from pathlib import Path
import re
import sys

path = Path(sys.argv[1] if len(sys.argv) > 1 else "/tmp/topkey-live-index.html")
html = path.read_text(encoding="utf-8")
section = re.search(r'<section class="cards" id="topkey-sports">([\s\S]*?)</section>', html)
if not section:
    raise SystemExit("Live Hub sport-card section is missing")
cards = re.findall(r'<a class="sport(?: badminton)?" href=', section.group(1))
if len(cards) != 8:
    raise SystemExit(f"Expected 8 sport cards inside topkey-sports, found {len(cards)}")
sidebar = re.search(r'<aside class="tk-architect-sidebar"[\s\S]*?</aside>', html)
if not sidebar:
    raise SystemExit("Live Hub sidebar is missing")
for sport in ("badminton", "football", "volleyball", "running", "handmade", "shuttle", "cooking"):
    if "sport=" + sport not in sidebar.group(0):
        raise SystemExit("Live sidebar missing sport link: " + sport)
for label in ("VLog 2026", "Test Lab", "Quản trị hệ thống", "Đổi mật khẩu"):
    if label not in sidebar.group(0):
        raise SystemExit("Live sidebar missing destination: " + label)
if "Hub tổng quan công khai · phân hệ xác thực Firebase theo quyền" not in html:
    raise SystemExit("Live Hub authentication disclosure is missing")
print("PASS: 8 sport cards, 7 sport sidebar links, VLog, Test Lab, System Admin and password entry.")
