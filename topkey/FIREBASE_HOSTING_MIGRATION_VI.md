# TOPKEY — chuyển Hosting sang Firebase

## Nguyên tắc an toàn

- Firebase Hosting được thêm vào cấu hình hiện tại trong `topkey/firebase.json`.
- Không thay đổi Firebase Authentication, Realtime Database, dữ liệu, Storage hoặc quyền truy cập.
- Không deploy Rules trong quá trình chuyển Hosting. Chỉ chạy lệnh `--only hosting`.
- Không đặt service-account key hoặc token vào repository.

## Chuẩn bị

1. Cài Node.js LTS và Firebase CLI: `npm install -g firebase-tools`.
2. Đăng nhập: `firebase login`.
3. Xác định đúng Firebase project đang được ứng dụng sử dụng: chạy `firebase projects:list`, đối chiếu Project ID với Firebase web config đang có trong ứng dụng/console. Không chọn project mới và không đoán Project ID.
4. Sao lưu cấu hình hiện tại và xác nhận project ID trước khi deploy.

## Kiểm tra trước deploy

Từ thư mục repository:

```bash
cd topkey
firebase --version
firebase projects:list
firebase hosting:channel:deploy migration-preview --project YOUR_EXISTING_PROJECT_ID
```

Preview channel chỉ tạo bản xem trước Hosting; không thay đổi database hoặc rules. Kiểm tra đăng nhập, tải CSS/JS, các trang thể thao, admin và các luồng đọc/ghi bằng tài khoản có quyền phù hợp.

## Deploy Hosting production

Chỉ sau khi preview đạt kiểm thử và đã xác nhận chính xác project ID:

```bash
firebase deploy --only hosting --project YOUR_EXISTING_PROJECT_ID
```

**Không dùng** `firebase deploy` trần hoặc `firebase deploy --only database,storage` trong đợt chuyển này.

## Domain và Authentication

- Firebase Hosting cấp domain `PROJECT_ID.web.app` và `PROJECT_ID.firebaseapp.com`.
- Khi cần domain riêng, thêm domain trong Firebase Hosting và làm theo bản ghi DNS mà Firebase cung cấp; không tự đoán IP/CNAME.
- Thêm domain Hosting thực tế vào Authentication → Settings → Authorized domains trước khi kiểm thử đăng nhập trên domain đó.
- Giữ domain EdgeOne cũ trong Authorized domains trong giai đoạn chuyển tiếp; chỉ gỡ khi đã xác nhận không còn sử dụng.

## Phạm vi tệp công khai

Hosting public root là thư mục `topkey/`. Cấu hình loại trừ các tệp Firebase rules/config, tài liệu Markdown, tệp ẩn, node_modules và báo cáo/test JSON khỏi gói Hosting. Trước khi production, vẫn phải rà soát danh sách tệp public và kiểm tra các URL tải trực tiếp.

## Rollback

Giữ EdgeOne project/domain và bản deploy cuối cùng nguyên trạng trong giai đoạn thử nghiệm. Nếu Hosting mới lỗi, quay domain về EdgeOne theo DNS/điều phối domain hiện hành; không xóa Firebase Hosting site hoặc dữ liệu backend.

## Giới hạn hiện tại

Repository chưa chứa `.firebaserc` và chưa cấu hình Firebase Hosting project ID. Việc deploy thật cần người vận hành đăng nhập Firebase CLI và xác nhận đúng project hiện hữu. Không có credential nên không thể thực hiện deploy production từ workflow này.
