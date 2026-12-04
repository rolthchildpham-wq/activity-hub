# TOPKEY — chuyển Hosting sang Firebase

## Nguyên tắc an toàn

- Firebase Hosting được thêm vào cấu hình hiện tại trong `topkey/firebase.json`.
- Project ID đã được xác nhận từ Firebase Console: `topkey-activity-management`.
- Không thay đổi Firebase Authentication, Realtime Database, dữ liệu, Storage hoặc quyền truy cập.
- Không deploy Rules trong quá trình chuyển Hosting. Chỉ chạy lệnh `--only hosting`.
- Không đặt service-account key hoặc token vào repository.

## Chuẩn bị

1. Cài Node.js LTS và Firebase CLI: `npm install -g firebase-tools`.
2. Đăng nhập: `firebase login`.
3. Từ thư mục `topkey/`, xác nhận project đang chọn: `firebase use` và `firebase projects:list`.
4. Cấu hình `.firebaserc` đã trỏ alias `default` tới `topkey-activity-management`. Không tạo project mới.

## Kiểm tra trước deploy

Từ thư mục repository:

```bash
cd topkey
firebase --version
firebase projects:list
firebase hosting:channel:deploy migration-preview --project topkey-activity-management
```

Preview channel chỉ tạo bản xem trước Hosting; không thay đổi database hoặc rules. Kiểm tra đăng nhập, tải CSS/JS, các trang thể thao, admin và các luồng đọc/ghi bằng tài khoản có quyền phù hợp.

## Deploy Hosting production

Chỉ sau khi preview đạt kiểm thử:

```bash
firebase deploy --only hosting --project topkey-activity-management
```

**Không dùng** `firebase deploy` trần hoặc `firebase deploy --only database,storage` trong đợt chuyển này.

## Domain và Authentication

- Firebase Hosting cấp domain `topkey-activity-management.web.app` và `topkey-activity-management.firebaseapp.com`.
- Khi cần domain riêng, thêm domain trong Firebase Hosting và làm theo bản ghi DNS mà Firebase cung cấp; không tự đoán IP/CNAME.
- Thêm domain Hosting thực tế vào Authentication → Settings → Authorized domains trước khi kiểm thử đăng nhập trên domain đó.
- Giữ domain EdgeOne cũ trong Authorized domains trong giai đoạn chuyển tiếp; chỉ gỡ khi đã xác nhận không còn sử dụng.

## Phạm vi tệp công khai

Hosting public root là thư mục `topkey/`. Cấu hình hiện tại loại trừ các tệp Firebase rules/config, tài liệu Markdown, tệp ẩn, node_modules và một số báo cáo/test JSON. **Chưa xác minh đầy đủ danh sách tệp public**; cần rà soát toàn bộ nội dung được Firebase CLI đưa vào gói Hosting trước khi deploy production, để tránh công khai nhầm dữ liệu nội bộ.

## Rollback

Giữ EdgeOne project/domain và bản deploy cuối cùng nguyên trạng trong giai đoạn thử nghiệm. Nếu Hosting mới lỗi, quay domain về EdgeOne theo DNS/điều phối domain hiện hành; không xóa Firebase Hosting site hoặc dữ liệu backend.

## Giới hạn hiện tại

Đã cấu hình Project ID hiện hữu trong `topkey/.firebaserc`. Chưa chạy Firebase CLI preview hoặc deploy production vì phiên làm việc này chưa có Firebase CLI login/credential. Deploy thật cần người vận hành đăng nhập Firebase CLI và kiểm tra preview trước.
