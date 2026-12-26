# TOPKEY Hub — Design System V12

## Định hướng
- Sản phẩm: Trung tâm điều hành hoạt động và thể thao TOPKEY cho ban tổ chức, quản trị viên, trọng tài và người xem.
- Tính cách: kỷ luật, chính xác, gần gũi.
- Thế giới: phòng điều hành giải đấu; nền xanh than trung tính, bảng điều khiển và trạng thái sân.
- Điểm nhấn: danh mục 7 môn thể thao và cuộc thi VLog; dữ liệu vận hành là nội dung chính.
- Dấu ấn: vạch đỏ TOPKEY mảnh ở trạng thái đang chọn, không dùng màu đỏ để trang trí tràn lan.

## Nguồn chuẩn
Token nằm trong topkey/hub-design-v12.tokens.json. CSS runtime trong topkey/hub-design-v12.css phải dùng cùng giá trị; kiểm thử topkey/tests/hub-design-v12-tokens.test.cjs phát hiện sai lệch.

## Màu sắc
| Token | Giá trị | Vai trò |
|---|---|---|
| hub-bg | #0d1722 | Nền chính xanh than trung tính |
| hub-surface | #141f2b | Card và panel |
| hub-raised | #1c2a37 | Hover và vùng nâng |
| hub-raised-2 | #263746 | Active |
| hub-line | #354554 | Viền mảnh |
| hub-text | #edf2f5 | Chữ chính |
| hub-secondary | #bdc8d1 | Chữ phụ |
| hub-muted | #98a6b2 | Meta và icon |
| hub-accent | #c23b3b | Đỏ TOPKEY cho CTA/selection |
| hub-accent-soft | #e68b8b | Chữ nhấn đỏ trên nền tối |
| hub-positive | #4cc38a | Trạng thái thành công |

Đỏ TOPKEY trên nút có chữ trắng đạt tương phản tối thiểu 4,5:1. Không dùng đỏ đậm làm chữ trên nền tối; dùng hub-accent-soft cho liên kết hoặc nhãn.

## Typography
- Font: Inter, sau đó fallback system-ui, Segoe UI.
- Tiêu đề trang: 20/28 px, weight 500.
- Tiêu đề section: 19/24 px, weight 500.
- Tiêu đề card: 16/22 px, weight 500.
- Nội dung: 13/20 px, weight 400.
- Điều hướng: 13/20 px, weight 400.
- Meta: 11/16 px, weight 400; không dùng cho nội dung cần đọc dài.
- Dùng sentence case; tránh uppercase tracking và weight 700–900.

## Spacing và hình học
- Theo lưới 4 px: 4, 8, 12, 16, 20, 24, 32, 40, 48, 64.
- Sidebar desktop 248 px; content fluid, max 1600 px.
- Card gap 12 px, padding 16 px, radius 12 px.
- Control radius 8 px; KPI radius 10 px; card radius 12 px; panel radius 16 px.
- Header tối thiểu 72 px; navigation item cao tối thiểu 36 px.

## Component
- Sidebar: icon SVG nét 1.6 px, 18 px, cùng màu vai trò chữ; không dùng emoji.
- Sport card: tên môn, mô tả ngắn, một hành động; bỏ badge release kỹ thuật và emoji trang trí.
- Header: hai trạng thái hữu ích và nút cài PWA; release/build metadata nằm ở trang Health/Audit.
- Dynamic controls: nút thu gọn header chỉ hiện trên mobile; nút focus sidebar chỉ hiện trên desktop; cả hai dùng cùng focus ring và bề mặt Hub.
- Launch panel: Đổi mật khẩu và Quản trị dùng panel trung tính, icon SVG, CTA cùng hệ thống; role gate giữ nguyên.
- Panel và KPI: nền trung tính, không glow, không gradient; số liệu lấy từ nguồn thật.
- Focus: outline 3 px màu hub-accent-soft, offset 2 px.

## Responsive
- Desktop: sidebar 248 px, danh mục 4 cột.
- Tablet ≤1180 px: danh mục 3 cột; sidebar chuyển thành thanh điều hướng ngang.
- Mobile ≤700 px: danh mục 2 cột; header xếp dọc; nội dung và nút không tràn ngang.
- Không ép bảng dữ liệu vào chiều rộng nhỏ; các workspace môn thể thao giữ chiến lược cuộn tab có kiểm soát riêng.

## Accessibility và motion
- Chữ nội dung đạt WCAG AA 4,5:1; icon/viền/focus tối thiểu 3:1 khi cần phân biệt.
- Icon trang trí aria-hidden; tên liên kết vẫn có text.
- Có :focus-visible và prefers-reduced-motion.
- Chỉ transition màu, nền, viền; không transition-all, glow, parallax hoặc pulse không mang nghĩa.

## Phạm vi và bảo toàn
- Design system này chỉ áp dụng Hub landing.
- Không thay đổi Firebase Auth, Rules, schema, role gate, session, route hoặc dữ liệu giải.
- CSS workspace của từng môn không bị ghi đè bởi hub-design-v12.css.

## Tham khảo
- baoyu-design: https://github.com/rolthchildpham-wq/baoyu-design — tham khảo cấu trúc token, brand book và quy tắc component; không sao chép editor/runtime.
- Unslop: https://github.com/rolthchildpham-wq/unslop — audit theo 9 pass và nguyên tắc giảm hiệu ứng trang trí.
- Unslop by Damir Sokolovsky, CC BY 4.0: https://github.com/rolthchildpham-wq/unslop
