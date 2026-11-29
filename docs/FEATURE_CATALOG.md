# TOPKEY Activity Hub — Danh mục chức năng

> **Mục đích:** Lưu trữ tập trung phạm vi chức năng của TOPKEY Activity Hub để quản lý, bảo trì, kiểm thử hồi quy và đối chiếu khi phát triển.
>
> **Loại tài liệu:** Feature catalog (danh mục chức năng), không phải đặc tả API hoặc bằng chứng rằng mọi chức năng đang hoạt động trên production.
> **Nguyên tắc cập nhật:** Chỉ đổi trạng thái sau khi đối chiếu mã nguồn, quyền truy cập, dữ liệu thật và kết quả kiểm thử. Không suy diễn PASS từ việc có tài liệu hoặc có giao diện.

- Sản phẩm: TOPKEY Activity Hub
- Repository sản phẩm: `rolthchildpham-wq/activity-hub`
- Production: https://topkey-activity-management.edgeone.dev/
- Ngày khởi tạo: 2026-11-29
- Trạng thái tài liệu: Baseline; cần cập nhật theo từng lần audit/release.

## 1. Quy ước trạng thái

| Trạng thái | Ý nghĩa |
|---|---|
| Đã xác minh | Đã kiểm tra mã nguồn và có bằng chứng test phù hợp |
| Có trong phạm vi | Là chức năng thuộc phạm vi sản phẩm; chưa đủ bằng chứng xác nhận production |
| Đang phát triển | Đang triển khai hoặc sửa lỗi |
| Cần kiểm thử | Có code/UI nhưng chưa có bằng chứng kiểm thử đầy đủ |
| Không áp dụng | Không thuộc module hoặc vai trò đang xét |

**Lưu ý:** Các mục bên dưới là danh mục phạm vi và yêu cầu nghiệp vụ đã ghi nhận. Không gắn nhãn “Đã xác minh” nếu chưa có link workflow/evidence cụ thể.

## 2. Nền tảng Hub dùng chung

| ID | Nhóm | Chức năng cần quản lý | Trạng thái ban đầu |
|---|---|---|---|
| HUB-001 | Điều hướng | Một Hub thống nhất để truy cập các hoạt động/thể thao | Có trong phạm vi |
| HUB-002 | Danh mục | Hiển thị danh mục hoạt động; chọn một mục để mở đúng workspace | Có trong phạm vi |
| HUB-003 | Dashboard | Tổng quan hoạt động, giải đang diễn ra, lịch và kết quả | Có trong phạm vi |
| HUB-004 | Tìm kiếm | Tìm kiếm theo nội dung/ngữ cảnh của màn hình hiện tại | Có trong phạm vi |
| HUB-005 | Responsive | Bố cục desktop/tablet/mobile; thao tác cảm ứng thuận tiện | Cần kiểm thử |
| HUB-006 | Trạng thái giao diện | Loading, empty, error, permission denied và retry | Cần kiểm thử |
| HUB-007 | Accessibility | Focus rõ ràng, tương phản, nhãn điều khiển, reduced motion | Cần kiểm thử |
| HUB-008 | Hiệu năng | Tải tài nguyên hợp lý, tránh render/lặp request không cần thiết | Cần kiểm thử |

## 3. Quản lý hoạt động và giải đấu

| ID | Nhóm | Chức năng cần quản lý | Trạng thái ban đầu |
|---|---|---|---|
| ACT-001 | Hoạt động | Tạo, xem, cập nhật và quản lý thông tin hoạt động | Có trong phạm vi |
| ACT-002 | Danh sách | Lọc, tìm kiếm, sắp xếp và xem trạng thái hoạt động | Có trong phạm vi |
| ACT-003 | Giải đấu | Quản lý giải, nội dung thi đấu và trạng thái giải | Có trong phạm vi |
| ACT-004 | Lịch | Xem lịch thi đấu theo ngày và bộ lọc | Có trong phạm vi |
| ACT-005 | Kết quả | Lưu và hiển thị kết quả trận/hoạt động | Có trong phạm vi |
| ACT-006 | Báo cáo | Tổng hợp số liệu và xuất báo cáo theo module | Có trong phạm vi |
| ACT-007 | Tệp báo cáo | Dùng mẫu báo cáo tương ứng từng loại hoạt động | Có trong phạm vi |

## 4. Các module thể thao/hoạt động

Danh sách dưới đây được lập theo phạm vi module và bộ mẫu báo cáo hiện có trong repository. Tên module, route, adapter và trạng thái triển khai thực tế phải được đối chiếu với mã nguồn trước khi sửa.

| ID | Module | Chức năng cần lưu trữ |
|---|---|---|
| MOD-BAD | Cầu lông | Quản lý giải, vận động viên/đội, lịch, trận, nhập điểm, kết quả và bảng xếp hạng |
| MOD-VOL | Bóng chuyền | Quản lý đội, lịch/trận, điểm theo set, kết quả và bảng xếp hạng |
| MOD-FOT | Bóng đá | Quản lý đội, lịch/trận, tỷ số, kết quả và bảng xếp hạng |
| MOD-RUN | Chạy bộ | Quản lý hoạt động chạy, người tham gia, thành tích và báo cáo |
| MOD-SHU | Nhảy dây/Shuttlecock | Quản lý nội dung, người tham gia, kết quả và báo cáo; xác nhận tên hiển thị chính thức trong UI |
| MOD-COO | Nấu ăn | Quản lý hoạt động/cuộc thi, đội/người tham gia, đánh giá và báo cáo |
| MOD-HAN | Handmade/Thủ công | Quản lý hoạt động/cuộc thi, người tham gia, đánh giá và báo cáo |

### 4.1. Quy tắc riêng cần bảo toàn cho cầu lông

- Có ba cấu hình thể thức được yêu cầu:
  1. 3 set đến 21 điểm; set 3 đổi sân ở 10.
  2. Set 1–2 đến 21, set 3 đến 15; đổi sân ở 7.
  3. Cả 3 set đến 15; đổi sân ở 7.
- Lịch thông minh: chỉ xếp lại các trận chưa thi đấu; không thay đổi ngày đã đấu hoặc dữ liệu kết quả đã có.
- Giới hạn số trận/ngày phải tính tất cả nội dung; giới hạn số trận/đội/ngày có lựa chọn 2, 3 hoặc 4.
- Bộ lọc ngày thi đấu có chọn ngày cụ thể và lựa chọn tất cả.
- Khi trận kết thúc, người xem vẫn phải xem được điểm, người/đội thắng và bảng xếp hạng của cả hai bảng A/B theo cấu hình giải.
- Không tạo kho dữ liệu thứ hai hoặc tự ý chuyển dữ liệu sang nhánh/app cầu lông độc lập.

### 4.2. Quy tắc riêng cần bảo toàn cho bảng điểm

- Tên trận nằm giữa; hai bên trái/phải cân đối.
- Tên đội/người chơi cân bằng, dễ đọc trên sân.
- Không phát sinh cuộn ngang ở kích thước màn hình hỗ trợ.
- Nội dung bình luận trong bảng điểm phải còn hiển thị khi fullscreen nếu chức năng đó được bật.
- Sau khi trận kết thúc, chế độ người xem vẫn phải xem được kết quả cuối.

## 5. Tài khoản, vai trò và quyền

| ID | Vai trò/phạm vi | Quy tắc cần bảo toàn |
|---|---|---|
| IAM-001 | Admin | Quản lý cấu hình, hoạt động, giải và quyền theo phạm vi được cấp |
| IAM-002 | Trọng tài/Umpire | Đăng nhập đúng vai trò phải mở màn hình trọng tài, không chuyển nhầm sang Tổng quan |
| IAM-003 | Viewer/Xem | Mặc định chỉ xem; không được gọi thao tác ghi/sửa trái quyền |
| IAM-004 | Kiểm thử | Tài khoản/dữ liệu kiểm thử phải được phân biệt với dữ liệu nghiệp vụ thật |
| IAM-005 | Phiên đăng nhập | Bảo toàn Firebase Auth/session và luồng đăng nhập hiện hữu |

> Không thay đổi Firebase rules, auth/session, role mapping hoặc quyền ghi chỉ để làm UI hoạt động. Mọi thay đổi quyền phải có phân tích ảnh hưởng, test âm tính/dương tính và phương án rollback.

## 6. Dữ liệu và tính toàn vẹn

- Firebase là nguồn dữ liệu nghiệp vụ hiện hữu; phải giữ nguyên các root/schema đang được sử dụng.
- Bảo toàn ID giải đấu, ID trận, ID đội/người chơi và quan hệ dữ liệu.
- Không xóa, reset, seed đè hoặc tự động migrate dữ liệu production.
- Không dùng localStorage làm nguồn dữ liệu nghiệp vụ thứ hai.
- Mọi chức năng tạo/sửa/xóa phải kiểm tra quyền ở backend/rules, không chỉ ẩn nút ở frontend.
- Khi phát hiện lỗi version/schema, phải xác định nguyên nhân và phạm vi dữ liệu trước khi sửa; không hạ version hoặc xóa IndexedDB/Firebase data như cách xử lý mặc định.

## 7. Báo cáo và xuất dữ liệu

Các mẫu báo cáo được lưu trong `reference-assets/ppt/report-templates/`. Khi phát triển báo cáo:
- Giữ đúng mẫu theo module.
- Kiểm tra nội dung tiếng Việt, dấu, bố cục, biểu đồ/bảng và trang in.
- Kiểm tra file xuất mở được và dữ liệu khớp màn hình/nguồn dữ liệu.
- Không ghi đè mẫu gốc khi chưa có yêu cầu.

## 8. Quy trình thay đổi chức năng bắt buộc

1. **Nghiên cứu:** đọc ECC, Superpowers và Frontend System Design; tìm luồng hiện tại và test hiện có.
2. **Phân tích ảnh hưởng:** xác định module, route, role, state, Firebase paths/schema, dữ liệu và các module dùng chung.
3. **TDD:** thêm test tái hiện lỗi trước; xác nhận RED; sửa tối thiểu; xác nhận GREEN.
4. **Bảo mật:** kiểm tra quyền ở cả UI và backend/rules; không lộ dữ liệu ngoài quyền.
5. **UI/UX:** kiểm tra responsive, tương phản, accessibility, loading/empty/error và hiệu năng.
6. **Browser QA:** dùng Chrome DevTools MCP chính thức trong GitHub Actions; pin commit; build server từ repository chính thức; mọi thao tác Chrome phải qua MCP tools, không điều khiển Chrome trực tiếp bằng CLI.
7. **Regression:** chạy hết các module/luồng liên quan, thu thập toàn bộ lỗi rồi mới sửa; không dừng ở lỗi đầu tiên.
8. **Review và bằng chứng:** lưu workflow run, log, ảnh chụp, test report và commit/PR.
9. **Release:** chỉ merge/deploy khi các gate bắt buộc đạt; ghi rõ phần nào đã triển khai và phần nào còn pending.

## 9. Ma trận kiểm thử tối thiểu

| Nhóm | Desktop | Mobile | Admin | Umpire | Viewer |
|---|---:|---:|---:|---:|---:|
| Hub/navigation | ✓ | ✓ | ✓ | ✓ | ✓ |
| Dashboard & danh sách hoạt động | ✓ | ✓ | ✓ | Theo quyền | Xem |
| Lịch và giải đấu | ✓ | ✓ | ✓ | Theo quyền | Xem |
| Bảng điểm từng module | ✓ | ✓ | Theo quyền | ✓ | Xem |
| Kết quả & bảng xếp hạng | ✓ | ✓ | ✓ | Theo quyền | Xem |
| Báo cáo/xuất file | ✓ | ✓ | ✓ | Theo quyền | Theo quyền |

Dấu ✓ là phạm vi cần kiểm thử, không phải kết quả PASS.

## 10. Hồ sơ bằng chứng cho mỗi chức năng

Khi một mục được xác minh, bổ sung các trường sau vào bảng hoặc liên kết tới test report:
- Commit SHA / PR.
- Workflow run URL và job.
- Test case ID.
- Vai trò đã thử.
- Kích thước màn hình đã thử.
- Kết quả: PASS/FAIL/BLOCKED/DEFERRED.
- Ảnh/log bằng chứng.
- Ngày xác minh và người thực hiện.

## 11. Quy tắc cập nhật tài liệu

- Cập nhật file này cùng PR thay đổi chức năng.
- Không xóa ID cũ; nếu bỏ chức năng, đánh dấu deprecated và ghi lý do/phiên bản.
- Tách rõ yêu cầu nghiệp vụ, triển khai code và kết quả kiểm thử.
- Nếu chức năng được tách module hoặc đổi route, cập nhật liên kết và ma trận kiểm thử.
- Không ghi “đã hoàn thành” nếu chưa có bằng chứng thực tế.

## 12. Tài liệu liên quan

- `README.md`
- `topkey/CHANGELOG.md`
- `docs/FIREBASE_PRODUCTION_SECURITY_MIGRATION.md`
- `docs/H123_SCALE_SECURITY.md`
- `topkey/` — mã nguồn, test, báo cáo và tài liệu kỹ thuật theo phiên bản.
- `.github/workflows/` — các gate CI/CD và kiểm thử.

---
*File này là sổ đăng ký chức năng cấp sản phẩm. Mã nguồn, cấu hình runtime và dữ liệu production mới là căn cứ cuối cùng để xác nhận hành vi thực tế.*
