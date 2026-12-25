# BÁO CÁO HIỂU CODEBASE — TOPKEY ACTIVITY HUB V12

> Phương pháp tham chiếu: [Understand Anything — README tiếng Việt](https://github.com/rolthchildpham-wq/Understand-Anything_-coding/blob/main/READMEs/README.vi-VN.md). Báo cáo này là phân tích tĩnh tái lập được từ archive V12; không giả mạo kết quả LLM hay dashboard của plugin gốc.

## 1. Phạm vi và kết quả

- Nguồn: TOPKEY-Activity-Hub-c79049c-VN-Clean-v12.zip
- Tổng file: **1267**
- File mã/cấu hình được rà: **895**
- Nút đồ thị: **45285**; cạnh: **44186**
- Hàm/lớp/binding/DOM id nhận diện: **44018**
- Ngôn ngữ báo cáo: Tiếng Việt
- Không sửa logic sản phẩm, Firebase schema, Auth, Rules hoặc dữ liệu; chỉ bổ sung .ua/ và tài liệu.

## 2. Bản đồ lớp kiến trúc

| Lớp | Số file |
|---|---:|
| Sport Operations | 594 |
| Shared / Utilities | 197 |
| CI/CD / Quality | 164 |
| Hub / Navigation | 120 |
| Authentication / Authorization | 78 |
| Tournament / Scheduling | 52 |
| Firebase / Data | 38 |
| UI / Styles / Assets | 24 |

## 3. Cấu trúc module

| Module / thư mục cấp 2 | Số file |
|---|---:|
| topkey/sports | 607 |
| topkey/tests | 189 |
| .github/workflows | 40 |
| .github/skills | 16 |
| topkey/docs | 15 |
| .github/agency-agents | 11 |
| topkey/services | 9 |
| topkey/assets | 8 |
| topkey/tools | 7 |
| topkey/h104-tests | 4 |
| topkey/vendor | 4 |
| topkey/edge-functions | 4 |
| topkey/h105-tools | 3 |
| topkey/cloud-functions | 2 |
| topkey/h104-tools | 2 |
| topkey/i18n | 2 |
| topkey/h105-tests | 2 |
| topkey/icons | 2 |
| README.md | 1 |
| .deploy-h139-inspection-trigger | 1 |
| .gitignore | 1 |
| AGENTS.md | 1 |
| .gitleaks.toml | 1 |
| .h139-regression-trigger | 1 |
| scripts/test_vlog_scan_full_errors.cjs | 1 |
| scripts/topkey-v4-smart-scheduler-h97.js | 1 |
| scripts/test_vlog_3language.cjs | 1 |
| scripts/test_vlog_retry_failed_once.cjs | 1 |
| scripts/test_vlog_hero_right_summary.cjs | 1 |
| scripts/verify-live-hub.py | 1 |

## 4. Loại file

| Phần mở rộng | Số file |
|---|---:|
| .js | 471 |
| .md | 261 |
| .css | 156 |
| .cjs | 115 |
| .json | 66 |
| .py | 60 |
| .html | 41 |
| .yml | 40 |
| [no extension] | 10 |
| .txt | 9 |
| .png | 9 |
| .svg | 7 |
| .mjs | 3 |
| .webmanifest | 3 |
| .ogg | 3 |
| .rules | 2 |
| .xlsx | 2 |
| .jpg | 2 |
| .toml | 1 |
| .trigger | 1 |
| .request | 1 |
| .license | 1 |
| .yaml | 1 |
| .example | 1 |
| .csv | 1 |

## 5. Miền nghiệp vụ và luồng cần theo dõi

### Hub entry & sport navigation
- .github/workflows/deploy-topkey-mobile-navigation.yml
- topkey/btc-scope-hub.js
- topkey/hub-auth-flow.js
- topkey/hub-compact-h130.js
- topkey/hub-layout93.js
- topkey/hub-layout94.js
- topkey/index.html
- topkey/l/index.html
- topkey/navigation-h146.css
- topkey/navigation-h146.js
- topkey/release-coordinator.js
- topkey/release-runtime.js
- topkey/sports/badminton/hub-entry-guard.js
- topkey/sports/badminton/index.html
- topkey/sports/diy-vlog/index.html
- topkey/sports/vnext/hub-entry-guard.js
- topkey/sports/vnext/index.html
- topkey/tests/h201-navigation-layout-contract.test.cjs
- topkey/tests/hub_admin_h93.js
- topkey/tests/hub_guard_h84.js
- topkey/tests/hub_guard_h85.js
- topkey/tests/hub_guard_h86.js
- topkey/tests/hub_guard_h87.js
- topkey/tests/hub_guard_h88.js
- topkey/tests/hub_guard_h92.js
- topkey/tests/hub_guard_h93.js
- topkey/topkey-hub-guard-core.js
### Authentication, sessions & permissions
- .github/workflows/deploy-topkey-auth-fix.yml
- .github/workflows/h136-qr-auth-shortlinks.yml
- .github/workflows/shared-sport-login-entry.yml
- .github/workflows/topkey-auth-p4.yml
- .github/workflows/topkey-auth-p5-cache.yml
- .github/workflows/topkey-badminton-auth-boot.yml
- .github/workflows/topkey-badminton-auth-overlay.yml
- .github/workflows/topkey-vnext-login-boot-mcp.yml
- scripts/test_vlog_permission_parity.cjs
- topkey/H108_AUTH_SECURITY_TEST.json
- topkey/H108_CHROMIUM_LOGIN_TEST.json
- topkey/H120_AUTH_SCORE_P1_REVIEW.md
- topkey/H120_AUTH_SCORE_TESTLAB_P2_REVIEW.md
- topkey/H120_BADMINTON_UNIFIED_AUTH_P3.md
- topkey/H97_LOGIN_ENCODING_EMERGENCY_FIX.md
- topkey/PATCH_REVIEW_LOGIN_OPTIMIZATION.md
- topkey/UPGRADE122_HOTFIX16_VERSION_AUTHORITY.md
- topkey/UPGRADE122_HOTFIX19_ADMIN_DAYTIME_ROLE_GUARD.md
- topkey/UPGRADE122_HOTFIX32_AUTH_READINESS.md
- topkey/UPGRADE122_HOTFIX41_AUTO_UPDATE_AUTHORITY.md
- topkey/UPGRADE122_HOTFIX45_CORE_STANDINGS_AUTHORITY.md
- topkey/UPGRADE122_HOTFIX49_VIEWER_PARITY_LOGIN_STABILITY.md
- topkey/UPGRADE122_HOTFIX50_AUTH_SESSION_NO_AUTORELOAD.md
- topkey/UPGRADE122_HOTFIX59_BTC_SYSTEM_ROLE.md
- topkey/UPGRADE122_HOTFIX60_PUBLIC_LINKS_PERMISSION_CARD.md
- topkey/UPGRADE122_HOTFIX61_PERMISSION_HARD_HIDE_AUTOLAYOUT.md
- topkey/UPGRADE122_HOTFIX71_HUB_AUTH_FLOW.md
- topkey/UPGRADE122_HOTFIX78_AUTH_REPORT_VENUE_FIX.md
- topkey/UPGRADE122_HOTFIX81_PDF_AUTH_HARDENING.md
- topkey/UPGRADE122_HOTFIX82_HUB_SESSION_GUARD.md
- topkey/UPGRADE122_HOTFIX84_SESSION_SAFE_UPDATE_AUTHORITY.md
- topkey/UPGRADE122_HOTFIX90_REFEREE_AUTH_STABILITY.md
- topkey/UPGRADE122_HOTFIX91_AUTH_I18N_PARITY.md
- topkey/UPGRADE91_PUBLIC_VIEWER_NO_LOGIN.md
- topkey/docs/superpowers/plans/2026-11-09-h119-unified-platform-auth.md
### Firebase configuration & data access
- .github/workflows/deploy-h139-vlog-firebase.yml
- .github/workflows/topkey-firebase-hosting-preview.yml
- .github/workflows/topkey-firebase-production-browser-diagnosis.yml
- .github/workflows/topkey-firebase-production-deploy.yml
- docs/FIREBASE_PRODUCTION_SECURITY_MIGRATION.md
- scripts/test_vlog_firebase_token.py
- topkey/.firebaserc
- topkey/FIREBASE_HOSTING_MIGRATION_VI.md
- topkey/firebase.database.rules.json
- topkey/firebase.json
- topkey/firebase.storage.rules
- topkey/firebase.vlog-emulator.json
- topkey/sports/badminton/UPGRADE102_FIREBASE_LATENCY.md
- topkey/sports/badminton/UPGRADE88_FIREBASE_RULES.md
- topkey/sports/badminton/firebase.database.rules.json
- topkey/sports/badminton/firebase.storage.rules
- topkey/sports/badminton/src/firebase.js
- topkey/sports/badminton/tests/upgrade102_firebase_latency_regression.js
- topkey/sports/badminton/tests/upgrade102_firebase_latency_vm.js
- topkey/sports/badminton/tests/upgrade111_lazy_storage_init_vm.js
- topkey/sports/badminton/tests/upgrade112_viewer_firebase_window_regression.js
- topkey/sports/vnext/src/firebase.js
- topkey/tests/firebase-hosting-deploy-contract.test.cjs
- topkey/tests/firebase-ready-fastpath-recovers-stale-promise.test.cjs
- topkey/tests/h115/dynamic_i18n_firebase_fallback.cjs
- topkey/tests/shared-firebase-identity.test.cjs
- topkey/tests/vlog-emulator.firebase.json
- topkey/tests/vnext-firebase-sdk-order.test.cjs
- topkey/topkey-firebase-identity.js
### Sport modules & adapters
- .github/workflows/topkey-badminton-auth-boot.yml
- .github/workflows/topkey-badminton-auth-overlay.yml
- scripts/triage_badminton_regressions.cjs
- topkey/AUDIT_BADMINTON_VNEXT_2026-11-17.md
- topkey/H120_BADMINTON_UNIFIED_AUTH_P3.md
- topkey/assets/backgrounds/badminton.svg
- topkey/assets/backgrounds/football.svg
- topkey/assets/backgrounds/volleyball.svg
- topkey/docs/BADMINTON_TOURNAMENT_LIFECYCLE_AUDIT_2026-11-17.md
- topkey/docs/VOLLEYBALL_REGISTRATION_SAVE_AUDIT_2026-11-17.md
- topkey/docs/VOLLEYBALL_ROSTER_RECOVERY_2026-11-17.md
- topkey/sports/badminton/ARCHITECTURE_DEBT.md
- topkey/sports/badminton/CONSOLIDATION_MAP.json
- topkey/sports/badminton/FEATURE_REGISTRY.json
- topkey/sports/badminton/HOTFIX33_ACCEPTANCE_REPORT.md
- topkey/sports/badminton/KET_QUA_KIEM_TRA.txt
- topkey/sports/badminton/PRODUCTION_ACCEPTANCE_REPORT.md
- topkey/sports/badminton/PRODUCTION_HARDENING_REPORT.md
- topkey/sports/badminton/README.md
- topkey/sports/badminton/REGRESSION_CONTRACT.json
- topkey/sports/badminton/SOURCE_UPGRADE_INDEX.json
- topkey/sports/badminton/TURN_SETUP.md
- topkey/sports/badminton/UPGRADE100_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE100_VIEWER_AUTO_LANDSCAPE.md
- topkey/sports/badminton/UPGRADE101_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE101_WEBRTC_SIGNALING_RESILIENCE.md
- topkey/sports/badminton/UPGRADE102_FIREBASE_LATENCY.md
- topkey/sports/badminton/UPGRADE102_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE103_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE103_RENDER_RUNTIME_STABILITY.md
- topkey/sports/badminton/UPGRADE105_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE106_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE107_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE108_FULL_AUDIT.md
- topkey/sports/badminton/UPGRADE109_FULL_AUDIT.md
### Tournament, match, schedule & scoreboard operations
- .github/workflows/topkey-v8-smart-scheduler-preview-deploy.yml
- scripts/integrate-v4-smart-scheduler-h97.py
- scripts/test-topkey-v4-smart-scheduler-h97.cjs
- scripts/topkey-v4-smart-scheduler-h97.js
- topkey/H104R1_SCHEDULE_LAYOUT_RELEASE_NOTES.md
- topkey/H120_AUTH_SCORE_P1_REVIEW.md
- topkey/H120_AUTH_SCORE_TESTLAB_P2_REVIEW.md
- topkey/UPGRADE120_FULL_TOURNAMENT_TESTLAB.md
- topkey/UPGRADE122_HOTFIX23_ADMIN_MATCH_ORDER.md
- topkey/UPGRADE122_HOTFIX38_WITHDRAWAL_STANDINGS_RULES.md
- topkey/UPGRADE122_HOTFIX3_REFEREE_FULLSCREEN_FUN_COMMENTARY.md
- topkey/UPGRADE122_HOTFIX40_HISTORICAL_MATCH_INTEGRITY.md
- topkey/UPGRADE122_HOTFIX44_STANDINGS_SINGLE_RESULT.md
- topkey/UPGRADE122_HOTFIX45_CORE_STANDINGS_AUTHORITY.md
- topkey/UPGRADE122_HOTFIX51_RANKING_EXPLAIN_REPORT.md
- topkey/UPGRADE122_HOTFIX52_RANKING_TOP4_FILENAME_RULE.md
- topkey/UPGRADE122_HOTFIX54_RANKING_REPORT_LANGUAGE.md
- topkey/UPGRADE122_HOTFIX55_RANKING_REPORT_CHINESE.md
- topkey/UPGRADE122_HOTFIX65_AUTO_FINAL_TOURNAMENT_REPORT.md
- topkey/UPGRADE122_HOTFIX87_SCHEDULE_GROUP_PARITY.md
- topkey/UPGRADE122_HOTFIX90_REFEREE_AUTH_STABILITY.md
- topkey/docs/BADMINTON_TOURNAMENT_LIFECYCLE_AUDIT_2026-11-17.md
- topkey/sports/badminton/UPGRADE122_HOTFIX48_RANKING_MINI_LEAGUE.md
- topkey/sports/badminton/UPGRADE122_HOTFIX53_RANKING_SIGNATURE_LOGO.md
- topkey/sports/badminton/UPGRADE98_VIEWER_LANDSCAPE_REFEREE.md
- topkey/sports/badminton/assets/audio/applause-match.ogg
- topkey/sports/badminton/h104r1-schedule.css
- topkey/sports/badminton/src/features/schedule/runtime.js
- topkey/sports/badminton/tests/h38_withdrawal_standings_test.js
- topkey/sports/badminton/tests/h44_standings_single_result_test.js
- topkey/sports/badminton/tests/h45_core_standings_authority_test.js
- topkey/sports/badminton/tests/h48_ranking_mini_league_test.js
- topkey/sports/badminton/tests/h51_ranking_explain_report_test.js
- topkey/sports/badminton/tests/h52_ranking_top4_filename_test.js
- topkey/sports/badminton/tests/h53_ranking_signature_logo_test.js
### CI/CD, tests & release controls
- .deploy-h139-inspection-trigger
- .github/TOPKEY-UI-DESIGN-QUALITY.md
- .github/agency-agents/LICENSE
- .github/agency-agents/README.md
- .github/agency-agents/design/ui-designer.md
- .github/agency-agents/engineering/code-reviewer.md
- .github/agency-agents/engineering/devops-automator.md
- .github/agency-agents/engineering/frontend-developer.md
- .github/agency-agents/engineering/minimal-change-engineer.md
- .github/agency-agents/manifest.json
- .github/agency-agents/orchestration/agents-orchestrator.md
- .github/agency-agents/security/application-security-engineer.md
- .github/agency-agents/testing/reality-checker.md
- .github/copilot-instructions.md
- .github/hosting-rollback.request
- .github/skills/SKILLS-CATALOG.md
- .github/skills/find-skills/SKILL.md
- .github/skills/frontend-design/LICENSE.txt
- .github/skills/frontend-design/SKILL.md
- .github/skills/frontend-ui-engineering/SKILL.md
- .github/skills/frontend-ui-engineering/references/accessibility-checklist.md
- .github/skills/vercel-react-best-practices/REFERENCE.md
- .github/skills/vercel-react-best-practices/SKILL.md
- .github/skills/web-design-guidelines/SKILL.md
- .github/skills/web-design-guidelines/references/command.md
- .github/skills/webapp-testing/LICENSE.txt
- .github/skills/webapp-testing/SKILL.md
- .github/skills/webapp-testing/examples/console_logging.py
- .github/skills/webapp-testing/examples/element_discovery.py
- .github/skills/webapp-testing/examples/static_html_automation.py
- .github/skills/webapp-testing/scripts/with_server.py
- .github/v9-production-deploy.trigger
- .github/workflows/agency-agents-policy.yml
- .github/workflows/deploy-h139-vlog-firebase.yml
- .github/workflows/deploy-topkey-auth-fix.yml

## 6. Hành trình hướng dẫn đề xuất

1. Entry → Hub: đọc HTML entry, script khởi tạo, release runtime/coordinator và handler chọn môn.
2. Sport selection → Auth: lần theo event handler, state môn đang chọn, session và nhánh phân quyền.
3. Auth → Workspace: theo dõi điểm chuyển từ đăng nhập sang workspace của môn.
4. Badminton operations: đọc adapter/màn hình cầu lông, model trận, lịch, điểm số, BXH và trọng tài.
5. Firebase data: xác định config, đường dẫn đọc/ghi, listener, Rules và quyền.
6. Release & CI: đọc workflow deploy, build root, cache tag, release manifest và test gate.

## 7. Phân tích phụ thuộc và vùng ảnh hưởng

- Cạnh depends_on được trích từ import/require, script/link/iframe HTML và CSS @import.
- Cạnh declares nối file với symbol nhận diện được.
- Khi sửa file, truy vấn ngược các file phụ thuộc và kiểm tra các luồng nghiệp vụ liên quan trước khi merge.
- File lớn hơn 200 KB: 17; xem large-files.json.

## 8. Điểm cần review bảo mật / ổn định

Các marker dưới đây chỉ là vị trí cần review, không tự động kết luận có lỗ hổng.

| Marker | Số vị trí |
|---|---:|
| browser storage/session state | 179 |
| HTML injection sink | 159 |
| Firebase rules/config reference | 153 |
| Firebase auth/session integration | 76 |
| dynamic code execution | 6 |

Xem review-markers.json. Ưu tiên xác minh DOM sink có nhận dữ liệu không tin cậy không; Firebase Rules có enforce quyền phía server không; auth state có được kiểm tra trước thao tác ghi không; local/session storage có chứa token hoặc dữ liệu nhạy cảm không.

## 9. Invariants phải giữ khi sửa V12

- Không đổi Firebase project/config, root/path dữ liệu, schema, Rules, Storage hoặc auth provider nếu chưa có bằng chứng, phương án tương thích, rollback và phê duyệt.
- Không làm mất session/role/permission, tournament IDs, match IDs hoặc business records.
- Không thay sport adapter bằng logic riêng rẽ làm lệch luồng Hub thống nhất.
- Không sửa hàng loạt chỉ dựa vào tên file; xác nhận call-site, data contract và tests.
- Theo ECC: impact analysis → test trước/sau → security review → code review → bằng chứng.

## 10. Giới hạn phân tích

Phân tích cấu trúc deterministic dựa trên nội dung archive. Nhận diện symbol/import dùng bộ trích xuất nhẹ, không phải Tree-sitter đầy đủ; cạnh gọi hàm động, runtime reflection và quan hệ ngữ nghĩa không thể suy ra chắc chắn. Domain map được nhóm từ đường dẫn/tên file và phải đối chiếu bằng kiểm thử thực tế. Chrome end-to-end không được tuyên bố PASS nếu không có Chrome DevTools MCP evidence.

## 11. Tệp đi kèm

- .ua/knowledge-graph.json — đồ thị file, symbol, dependency và domain.
- .ua/domain-map.json — nhóm miền nghiệp vụ.
- .ua/config.json — cấu hình ngôn ngữ/phạm vi.
- docs/UNDERSTAND_ANYTHING_V12.vi.md — báo cáo này.
- docs/UNDERSTAND_ANYTHING_V12_TOURS.vi.md — guided tours.
- .ua/review-markers.json, .ua/large-files.json — danh sách review.
