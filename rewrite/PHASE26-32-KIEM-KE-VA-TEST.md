# Kiểm kê mã nguồn và kế hoạch nghiệm thu Phase 26–32

Ngày kiểm kê: 2026-11-30
Nhánh: phase26-32-full-operations
PR tổng hợp: #226
Nguyên tắc: phân biệt mã nguồn hiện hữu với luồng đã tích hợp và đã kiểm thử; không đánh dấu hoàn thành chỉ vì có file hoặc UI.

## 1. Bảng kiểm kê theo chức năng

| Phạm vi | Mã nguồn đã tìm thấy trên main | Đánh giá từ kiểm kê | Việc cần xác minh/hoàn thiện |
|---|---|---|---|
| Phase 26 – nền tảng | `rewrite/functions/index.cjs`, các policy tests/workflows; core domain | Có backend/policy nền tảng; chưa chứng minh mọi callable đều tenant-scoped, App Check và audit theo transaction | Lập ma trận callable × role × tenant; kiểm tra RTDB rules, App Check bắt buộc, transaction và audit atomic |
| Phase 27 – đăng ký | `competition-operations/public-registration.ts`, `workspace.ts`; module cầu lông | Có form/backend và workspace; PR #226 bổ sung model/logic đăng ký và khóa danh sách | Test QR token, idempotency/chống gửi trùng, pending/needs_info/rejected/approved, khóa roster và từ chối sau khóa |
| Phase 28 – lịch | `badminton/tournament.ts`, `operations.ts` | Cầu lông có tournament module; operations có round-robin/time-trial/judged và nhánh groups/knockout chưa hoàn chỉnh | Kiểm thử odd/even entrants, bye, toàn bộ vòng knockout, vòng bảng → playoff, slot/sân, rest, daily cap, sửa lịch và rollback |
| Phase 29 – trọng tài | `operations.ts`, `competition-operations/workspace.ts` | Có model và phân công nền tảng | Test năng lực theo môn, thời gian khả dụng, khoảng giao nhau, đổi/hủy phân công và quyền |
| Phase 30 – live score | `badminton/scoring.ts`, `badminton/workspace.ts`, `operations.ts` | Có scoring cầu lông và score fixture tổng quát; chưa xác nhận realtime công khai và từng môn | Test state machine, quyền trọng tài, chốt/không sửa kết quả đã chốt, cập nhật standings và subscriber realtime |
| Phase 31 – tài chính | `operations.ts`, `competition-operations/workspace.ts` | Có ledger/hoàn/điều chỉnh/đối soát ở lõi PR; chưa xác nhận end-to-end | Test lệ phí, khoản phải thu, thu thủ công, chi, refund, adjustment, reconcile, báo cáo/CSV và số dư |
| Phase 32 – admin/audit | `functions/index.cjs`, policy tests, `operations.ts` | Có nền tảng role/audit; chưa có bằng chứng ma trận quyền đầy đủ hoặc báo cáo xuất dữ liệu | Test role × action × tenant, audit bất biến/đầy đủ, lọc và xuất dữ liệu, kiểm tra truy cập chéo tenant |

## 2. Kiểm kê 7 môn

| Môn | Các tệp hiện thấy trong `rewrite/src/modules` trên main | Trạng thái kiểm kê |
|---|---|---|
| Cầu lông | `badminton/rules.ts`, `scoring.ts`, `tournament.ts`, `workspace.ts` và tests | Có module nghiệp vụ chuyên biệt đáng kể; cần chạy test và xác minh tích hợp |
| Bóng đá | `football/index.ts` (54 bytes) | Chưa thấy module luật/lịch/tỷ số chuyên biệt trong thư mục môn |
| Bóng chuyền | `volleyball/index.ts` (56 bytes) | Chưa thấy module luật/lịch/tỷ số chuyên biệt trong thư mục môn |
| Chạy bộ | `running/results.ts` và test | Có kết quả cơ bản; cần kiểm tra đăng ký cự ly, chip/time-trial, thứ hạng và hiệu chỉnh |
| Đá cầu | `shuttle/results.ts` và test | Có kết quả cơ bản; cần kiểm tra luật thi đấu, lịch và scoring chuyên biệt |
| Nấu ăn | `cooking/index.ts` (94 bytes), dùng rubric chung | Chưa thấy workflow cuộc thi chuyên biệt trong thư mục môn |
| Handmade | `handmade/index.ts` (100 bytes), dùng rubric chung | Chưa thấy workflow cuộc thi chuyên biệt trong thư mục môn |

Lưu ý: “chưa thấy trong thư mục môn” không khẳng định không có code ở nơi khác; phải tìm toàn repo và truy vết nơi gọi trước khi kết luận xóa/viết lại.

## 3. Bộ kiểm thử bắt buộc trước nghiệm thu

1. Cài dependencies sạch và chạy lint/typecheck/unit/build.
2. Chạy test module hiện hữu của cả 7 môn; không bỏ qua test chỉ vì một module thiếu.
3. Integration test Firebase Emulator: Auth, RTDB rules, callable, App Check test mode, tenant isolation và audit.
4. E2E đăng ký → duyệt/yêu cầu bổ sung/từ chối → khóa roster → tạo lịch → phân công trọng tài → live/result → standings → finance/reconcile → report/export.
5. Ma trận đồng thời: nhiều đội, nhiều sân, nhiều trọng tài, nhiều vai trò; thử race condition/idempotency.
6. UI desktop/mobile: từng môn, từng vai trò, trạng thái loading/empty/error/success.
7. Chạy lại toàn bộ suite trên đúng SHA cuối cùng; lưu log/artifact. Ba phương án runner chỉ là dự phòng môi trường, không được phép biến một suite fail thành PASS bằng cách bỏ suite.

## 4. Điều kiện phát hành

- Chỉ dùng một PR tổng hợp #226; các commit kỹ thuật ở trong cùng PR.
- Chưa merge, chưa deploy production.
- Preview chỉ được công bố sau khi xác minh URL thật và smoke test.
- Giữ nguyên Vlog 2026 và cấu hình direct-access.
- Mỗi dòng trong bảng chỉ chuyển sang PASS khi có đường dẫn code + test cụ thể + kết quả trên SHA hiện tại.
