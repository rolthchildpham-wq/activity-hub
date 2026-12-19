# TOPKEY Activity Hub — Bản V10 Audit-Ready (Đối chiếu báo cáo 18/12/2026)

## Đã hoàn thiện trong gói này (không phá vỡ schema/roots cũ)
- **Firebase Guard (`assets/js/firebase-config.js`)**: giữ `enabled: false` khi còn placeholder, khai báo đầy đủ mapping roots theo từng môn và `isConfigured`.
- **RBAC Persistence & Lock Guard (`assets/js/rbac.js`)**: lưu ma trận quyền & preset vào `localStorage`, thêm `filterActiveUsers()` loại tài khoản `LOCKED`, gắn cờ `serverEnforcementRequired = true`.
- **Scheduler Safety (`assets/js/smart-scheduler.js`)**: thêm `createSnapshot()`, `getSnapshot()`, `diffMatches()` để đối chiếu số trận thêm/sửa/xóa trước khi commit và rollback nhanh.
- **Audit Pack (`assets/js/h139-extensions.js`)**:
  - Chấm điểm nhiều giám khảo có khóa phiếu & tổng hợp trọng số (`submitJudgeBallot`, `aggregateJudgeScores`).
  - Quy trình chứng từ tài chính (`addVoucher`, `transitionVoucher`).
  - Wrapper TikTok Stats Reader V2 có timeout + OCR fallback (`fetchTikTokStatsV2`).
  - Xuất gói backup cấu hình/dữ liệu (`exportBackupBundle`).
- **Cache & Manifest (`index.html`, `service-worker.js`, `release-manifest.json`)**: đồng bộ phiên bản `VNext-2026.12.18-v10-audit-ready`.

## Hạng mục bắt buộc kiểm thử/cấu hình ngoài code (P0/P1 runtime)
1. Nạp credential Firebase thật + kiểm tra Rules/Auth trên môi trường staging (không tự sửa schema/Rules nếu chưa duyệt).
2. Chạy nghiệm thu Chrome DevTools MCP ở `390px`, `768px`, `1366px`, kiểm tra console/network và luồng chấm điểm theo từng môn.
