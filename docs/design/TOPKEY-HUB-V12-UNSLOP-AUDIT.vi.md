# TOPKEY Hub V12 — Unslop audit và redline

## Audit nguồn trước chỉnh sửa
- Màu và bề mặt: nền xanh navy bão hòa, header/sidebar/card có nhiều sắc xanh gần nhau; chuyển về ramp ink/graphite xanh than ít bão hòa, chỉ giữ đỏ TOPKEY làm accent.
- Icon: sidebar dùng emoji và ký tự Unicode; thay bằng SVG line icon 18 px, stroke 1.6, cùng màu với vai trò chữ.
- Copy: nhãn release như FULL PARITY, H90, EdgeOne Ready và H117 chiếm chỗ trên Hub; bỏ khỏi màn hình chính, giữ chi tiết build trong trang Health/Audit.
- Card: mô tả quá dài, trộn Việt-Anh và quá nhiều tính năng; rút gọn thành câu mô tả nghiệp vụ, không bỏ route hay tính năng bên trong phân hệ.
- Header: bốn pill trạng thái cạnh tranh; giữ hai thông tin cần thiết là Hub công khai và dữ liệu theo quyền.
- Spacing: một số padding/gap 7, 10, 14 px lệch nhịp; chuẩn hóa về thang 4 px ở các vùng chính.
- Typography: heading và label uppercase; chuyển sentence case, giảm trọng lượng font, dùng hierarchy bằng cỡ chữ.
- Component: badge release và emoji card không giúp người dùng chọn môn; ẩn badge và icon emoji trên card.
- Motion: giữ transition màu/viền ngắn và prefers-reduced-motion; không thêm animation hoặc glow.
- Accessibility: màu chữ trắng trên nút đỏ cũ #d94b4b chỉ đạt khoảng 4,15:1; đổi accent thành #c23b3b, chữ trắng đạt trên 5:1.

## Hậu kiểm vòng hai — loại bỏ xung đột cascade
- Gỡ `vn-clean-ui.css` khỏi Hub vì stylesheet này khai báo lại toàn cục body, header, sidebar, hero, card, panel, button, tab, input và table; đồng thời gỡ script focus-toggle trùng lặp.
- Chuyển sang shell navy có kiểm soát (header/sidebar) và vùng làm việc sáng (canvas/card/panel/form), giữ đỏ TOPKEY cho CTA/selection và màu trạng thái chỉ dùng theo ngữ nghĩa.
- Chuẩn hóa Test Lab và liên kết động khỏi inline màu cam/xanh ngọc/xanh dương; chuyển sang class dùng token Hub.
- Tăng độ rõ chữ phụ bằng màu trung tính đậm hơn; kiểm thử tương phản trên bề mặt sáng.

## Hậu kiểm bằng ảnh MCP thật
- Ảnh desktop/mobile cho thấy hai panel cuối trang vẫn giữ inline border cyan/purple và CTA màu xanh/tím; đã bỏ inline styling, chuyển về surface/line/CTA trung tính.
- PWA install control và status/header được tạo lại bởi JavaScript runtime, không chịu tác động của thay đổi HTML tĩnh; đã cập nhật nguồn tạo button, giữ lại nút PWA khi status render lại, và bỏ emoji.
- Nút focus sidebar giữ chức năng trên desktop nhưng dùng màu/viền trung tính; nút thu gọn header chỉ hiển thị trên mobile và có trạng thái rõ.
- Tiêu đề Hub có thể được đọc từ Firebase; chuẩn hóa khoảng trắng quanh dấu & khi render, không ghi thay đổi về dữ liệu.
- Footer được rút gọn để bỏ chi tiết hạ tầng không cần thiết đối với người xem.

## Direction
- Product: Hub điều hành hoạt động thể thao TOPKEY cho ban tổ chức, quản trị viên, trọng tài và người xem.
- Character: kỷ luật, chính xác, gần gũi.
- World: phòng điều hành giải đấu, với bề mặt xanh than trung tính và dữ liệu vận hành rõ ràng.
- Moments: danh mục bộ môn và tình trạng vận hành; không thêm ảnh trang trí vào dashboard.
- Signature: vạch đỏ TOPKEY mảnh ở trạng thái đang chọn.

## Chín lượt chỉnh
1. Spacing — chuẩn hóa sidebar, header, card, section và khoảng cách theo lưới 4 px.
2. Color — giảm bão hòa nền navy, dùng bề mặt trung tính; đỏ TOPKEY chỉ dùng cho CTA/selection; chỉnh tương phản.
3. Icons — thay emoji và ký tự bằng SVG line icons đồng bộ 18 px.
4. Copy — rút gọn mô tả, dùng tiếng Việt nhất quán, bỏ release badge khỏi màn hình chính.
5. Type — sentence case, 400/500 weights, thang chữ gọn, giữ tối thiểu 11 px cho meta.
6. Layout — giữ 8 thẻ điều hướng, 4/3/2 cột theo desktop/tablet/mobile; sidebar chuyển thành thanh cuộn ngang ở tablet.
7. Details — radius 8/12/16 px, hairline, focus ring rõ; không dùng pill trang trí.
8. Visuals — không tạo ảnh stock/AI; dùng logo TOPKEY có sẵn và nội dung thật của sản phẩm.
9. Motion — chỉ chuyển màu/viền; tôn trọng prefers-reduced-motion.

## Kiểm tra còn phải đạt
- Chrome DevTools MCP chính thức: Hub desktop 1440, tablet 820, mobile 390; chụp ảnh và snapshot.
- Không tràn ngang; đủ 8 card và mọi link giữ nguyên.
- Chọn từng môn vẫn đến màn hình login chung VLog; không bypass Hub ticket/role gate.
- Không có lỗi console/network nghiêm trọng.
- Kiểm tra Auth/Rules/schema và business data không đổi.

## Attribution
Unslop by Damir Sokolovsky, licensed CC BY 4.0. Adapted method and checklist: https://github.com/rolthchildpham-wq/unslop
