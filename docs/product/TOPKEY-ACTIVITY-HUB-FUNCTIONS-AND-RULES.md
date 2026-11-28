# TOPKEY Activity Hub — Danh mục chức năng và quy tắc vận hành

- **Ngày lập:** 2026-11-28
- **Repository:** `rolthchildpham-wq/activity-hub`
- **Phạm vi:** Sports Hub dùng chung và 7 môn trong VNext.
- **Mục đích:** Tài liệu nghiệp vụ/kiểm thử để đối chiếu chức năng, rule, phân quyền và dữ liệu.
- **Nguồn:** mã nguồn `topkey/sports/vnext`, cấu hình/runtime hiện hành, tài liệu kiến trúc và tiêu chuẩn QA trong repository.
- **Lưu ý quan trọng:** Đây là inventory theo mã nguồn/tài liệu đã kiểm tra, không phải tuyên bố rằng mọi tính năng đều đang hoạt động hoàn hảo trên Production. Trạng thái xác nhận thực tế phải được ghi bằng bằng chứng Chrome DevTools MCP và dữ liệu test cô lập.

## 1. Phạm vi hệ thống

Sports Hub có một shell điều hướng và workspace dùng chung cho 7 môn:

1. Bóng đá — `football`
2. Cầu lông — `badminton`
3. Bóng chuyền — `volleyball`
4. Chạy bộ — `running`
5. Handmade/DIY — `handmade`
6. Đá cầu — `shuttle`
7. Nấu ăn — `cooking`

**Vlog** là module riêng, không thuộc 7 sport roots của VNext. Không được tự ý gộp Vlog vào các root dữ liệu thể thao.

Điểm vào vận hành chuẩn hiện tại: `topkey/sports/vnext/index.html?sport=<sport-key>`.

## 2. Hub tổng — chức năng dùng chung

### 2.1 Danh mục môn và workspace
- Hiển thị danh mục 7 môn thể thao.
- Chuyển môn bằng sport key; giữ đúng ngữ cảnh môn khi tải workspace.
- Dùng chung header, navigation, page frame, component và responsive behavior.
- Mỗi thao tác điều hướng chỉ hiển thị **một workspace/page đang hoạt động**; không để nội dung trang cũ chồng lên trang mới.
- Hỗ trợ URL, query/hash, deep link, Back/Forward và public routes theo hợp đồng hiện tại.
- Badminton phải ở trong shared VNext workspace; không được coi trang legacy độc lập là tích hợp hoàn tất.

### 2.2 Đăng nhập và phiên
- Firebase Authentication bằng email/mật khẩu.
- Dùng chung tài khoản, UID, session và quy trình profile/role hiện có.
- Hiển thị người dùng đang đăng nhập.
- Đăng xuất và kết thúc session.
- Có luồng thử tải/kiểm tra lại profile/quyền khi xác thực thành công nhưng profile chưa sẵn sàng.
- Không hard-code mật khẩu hoặc bí mật trong HTML/client.
- Màn hình spectator/public có thể truy cập theo route công khai được phép, không cần giả lập đăng nhập quản trị.

### 2.3 Dashboard / Tổng quan
- KPI tổng số đội/đối tượng tham gia.
- KPI đã check-in.
- KPI phiên/trận đang Live.
- KPI đã hoàn tất.
- Thông báo mới nhất.
- Bảng xếp hạng nhanh.
- Các chỉ số phải lấy từ dữ liệu đúng sport root và đúng filter; không trộn dữ liệu môn khác.
- Trạng thái rỗng phải có nội dung giải thích, không để card trống/không nhãn.

### 2.4 Điều hành / Control Center
- Tổng quan khu thi đấu và phiên đang chạy.
- Quản lý sân/khu vực thi đấu: thêm, xem và quản lý danh sách.
- Hiển thị trạng thái vận hành theo môn và cấu hình giải.
- Các hành động điều hành phải kiểm tra quyền trước khi thực hiện.

### 2.5 Đội, VĐV và check-in
- Thêm và quản lý đội hoặc cá nhân tùy domain mode của môn.
- Quản lý thành viên, đơn vị/bộ phận và nội dung đăng ký.
- Tạo link/QR đăng ký công khai.
- Người tham gia gửi đăng ký; BTC duyệt trước khi đưa vào danh sách chính thức.
- Tra cứu check-in theo tên/mã.
- Ghi nhận trạng thái check-in.
- Danh sách đăng ký chờ duyệt.
- Tải mẫu CSV, import CSV và export CSV.
- Kiểm tra dữ liệu đầu vào, mã trùng, trường bắt buộc và nội dung hợp lệ.
- Không tự xóa hoặc ghi đè hồ sơ hiện có khi import lỗi.

### 2.6 Lịch thi đấu và bảng xếp hạng
- Tạo trận/lượt thủ công.
- Chọn đối tượng A/B (hoặc một đối tượng cho nội dung cá nhân), nội dung, giai đoạn, ngày, giờ và sân/khu.
- Sinh lịch vòng tròn/lịch còn thiếu.
- Import/export lịch CSV.
- Xem lịch, lọc theo ngày/nội dung/trạng thái theo cấu hình môn.
- Xem bảng xếp hạng/standings và kết quả.
- Xóa lịch thông minh phải có xác nhận, phạm vi rõ ràng và bảo toàn các trận đã diễn ra theo rule.

### 2.7 Smart Scheduler
- Thiết lập khoảng ngày từ–đến, giờ bắt đầu và thời lượng mỗi lượt.
- Giới hạn tổng số lượt/trận tối đa mỗi ngày.
- Chọn có tính Chủ Nhật hay không.
- Chế độ sắp xếp lại trong khoảng ngày.
- Xem trước (preview) trước khi áp dụng.
- Ngày khóa: loại trừ ngày hoặc giữ nguyên lịch theo rule.
- Ngày bận: áp dụng cho nhiều đội/VĐV đã chọn.
- Ưu tiên theo khoảng ngày cho nhiều đội/VĐV.
- Giới hạn số lượt mỗi ngày theo đối tượng.
- Tính tổng tải ngày trên toàn bộ nội dung khi rule cấu hình yêu cầu giới hạn chung; không đếm tách từng nội dung để vượt ngưỡng tổng.
- Kéo thả/chọn nhiều đối tượng phải áp dụng đầy đủ tất cả mục được chọn, không chỉ mục đầu tiên.
- Khi reschedule, bảo toàn ngày ngoài phạm vi, ngày khóa và các trận đã diễn ra; chỉ thay đổi lịch chưa thi đấu trong phạm vi được phép.
- Không áp dụng thay đổi trước khi người dùng xác nhận preview.

### 2.8 Trọng tài / Official
- Khu vực nghiệp vụ dành cho trọng tài theo môn.
- Xem trận/phiên được phân công.
- Nhập và cập nhật kết quả theo engine của môn.
- Undo/khôi phục thao tác nếu engine hỗ trợ.
- Chuyển set/hiệp/lượt hoặc kết thúc trận theo rule.
- Phải lưu kết quả vào đúng sport root và đồng bộ standings/results/history.
- Truy cập trực tiếp tab Trọng tài theo role UMPIRE khi được phép; không buộc đi qua màn hình tổng quan không cần thiết.
- Mọi hành động ghi điểm phải xác thực role/permission phía logic, không chỉ ẩn nút.

### 2.9 Live, bình luận viên và spectator
- Quản lý trạng thái Live.
- Hiển thị điểm/kết quả công khai theo cấu hình.
- Hỗ trợ luồng bình luận/BLV ở các môn có cấu hình.
- Hỗ trợ link spectator/public và share link.
- Giữ query/hash và route công khai.
- Overlay/scoreboard phải co giãn theo màn hình; không che nội dung hoặc vượt viewport.
- Chỉ công khai dữ liệu được phép; không lộ thông tin tài khoản/nội bộ.

### 2.10 Tài chính
- Khu vực quản lý tài chính của giải/môn.
- Theo dõi các khoản thu/chi và tổng hợp theo các trường dữ liệu hiện hành.
- Quyền xem/sửa phải phân biệt theo role/permission.
- Không giả định mọi môn đều có nghiệp vụ tài chính giống nhau; dùng dữ liệu và cấu hình thực tế.

### 2.11 Thông báo
- Tạo/quản lý thông báo theo quyền.
- Hiển thị thông báo mới nhất trên dashboard.
- Nội dung và phạm vi phát hành phải rõ ràng.
- Public view chỉ nhận thông báo được phép công khai.

### 2.12 Audit, Health và Cài đặt
- **Audit:** lịch sử thao tác/sự kiện kiểm toán theo dữ liệu hiện hành.
- **Health:** trạng thái runtime/đồng bộ/kết nối và các tín hiệu sức khỏe được triển khai.
- **Cài đặt:** cấu hình giải/môn, vận hành và các tùy chọn được phân quyền.
- Không hiển thị bí mật, token hoặc dữ liệu nhạy cảm trong audit/log.
- Thẻ/section thu gọn phải giữ tên nhận diện; mặc định mở, chỉ thu gọn nhóm thực sự cần thiết; không tự thu gọn toàn bộ dashboard.

## 3. Quy tắc riêng theo từng môn

> Domain mode và RTDB root bên dưới là ranh giới dữ liệu/engine hiện được tài liệu kiến trúc xác định. Các giá trị điểm, tie-break, thời lượng, loại sân hoặc rubric chi tiết phải lấy từ `topkey/sports/vnext/src/config.js` và engine tương ứng tại runtime; không tự tạo giá trị thay thế.

### 3.1 Bóng đá — Football
- **Data root:** `topkey_football_vnext_2026`
- **Domain mode:** `score`
- Quản lý đội, thành viên, nội dung/nhóm thi đấu và sân.
- Tạo trận, lịch, giai đoạn và kết quả.
- Engine ghi nhận điểm số theo cấu hình bóng đá.
- Bảng xếp hạng/standings theo quy tắc giải.
- Bảo toàn phân loại đội, hạng mục và quy mô đội/sân theo cấu hình bóng đá.
- Trọng tài/điều hành cập nhật kết quả qua workflow được cấp quyền.
- Live và spectator hiển thị kết quả được phép.
- **Không được dùng rule set/điểm số cầu lông hoặc bóng chuyền thay cho bóng đá.**

### 3.2 Cầu lông — Badminton
- **Data root:** `topkey_badminton_vnext_2026`
- **Domain mode:** `sets + legacy adapter`
- Bắt buộc chạy trong shared VNext workspace bằng `sport=badminton`.
- Giữ nguyên engine cầu lông hiện hữu thông qua adapter; không tạo nhánh app độc lập.
- Quản lý giải, đội/cặp, VĐV, nội dung đơn/đôi và lịch.
- Hỗ trợ 3 profile thể thức đã được yêu cầu:
  1. Cả 3 set đến 21 điểm; set 3 đổi sân khi đạt 10.
  2. Set 1–2 đến 21 điểm, set 3 đến 15 điểm; đổi sân set 3 khi đạt 7.
  3. Cả 3 set đến 15 điểm; đổi sân khi đạt 7.
- Trọng tài ghi điểm theo set; kiểm tra kết thúc set/trận và chuyển set.
- Hỗ trợ Undo, lịch sử và lưu kết quả vào đúng root.
- Hỗ trợ màn hình trọng tài, fullscreen, Live scoreboard/overlay và bình luận vui/BLV nếu bật.
- Score overlay phải tùy chỉnh/đáp ứng kích thước thiết bị.
- Hỗ trợ spectator/public result theo route cũ.
- Không đổi `SCHEMA_VERSION = 3` chỉ vì số release/runtime thay đổi; schema version là data contract, không phải version ứng dụng.
- Không được để người dùng bị đưa sang một standalone legacy page rồi coi là shared workspace.

### 3.3 Bóng chuyền — Volleyball
- **Data root:** `topkey_volleyball_vnext_2026`
- **Domain mode:** `sets`
- Quản lý đội, thành viên, nhóm/nội dung và lịch thi đấu.
- Bảo toàn phân nhóm A/B.
- Bảo toàn thể thức best-of-five theo cấu hình giải.
- Ghi điểm theo set; xác định set thắng và kết quả trận.
- Bảo toàn luật tie-break/xếp hạng theo cấu hình hiện hành; không thay bằng thứ tự tên đội hoặc số trận đơn giản.
- Cập nhật bảng xếp hạng theo kết quả hợp lệ.
- Trọng tài thao tác theo workflow set-based.
- Live/spectator hiển thị set/điểm hiện hành.
- **Không được gộp bảng nhóm A/B hoặc thay rule best-of-five bằng luật môn khác.**

### 3.4 Chạy bộ — Running
- **Data root:** `topkey_running_vnext_2026`
- **Domain mode:** `time`
- Quản lý VĐV cá nhân và nội dung tiếp sức.
- Ghi nhận thời gian/kết quả theo mô hình timing.
- Bảo toàn loại entry cá nhân/relay và các trường thời gian.
- Xếp hạng theo kết quả timing hợp lệ; xử lý trạng thái chưa có kết quả/DNF nếu engine có hỗ trợ.
- Không chuyển dữ liệu thời gian thành điểm set.
- Public result chỉ hiển thị thông tin được phép.

### 3.5 Handmade / DIY
- **Data root:** `topkey_handmade_vnext_2026`
- **Domain mode:** `judged`
- Quản lý thí sinh/đội và bài dự thi theo nội dung.
- Gán/ghi nhận điểm từ giám khảo theo rubric.
- Bảo toàn tiêu chí, trọng số, thang điểm và workflow chấm được cấu hình.
- Tổng hợp điểm và xếp hạng theo engine judged.
- Có trạng thái chờ chấm/đã chấm/hoàn tất nếu được triển khai.
- Không dùng cơ chế cộng điểm trận/set thay cho rubric.

### 3.6 Đá cầu — Shuttlecock
- **Data root:** `topkey_shuttle_vnext_2026`
- **Domain mode:** `sets`
- Bảo toàn các hình thức cá nhân, đôi và đồng đội theo cấu hình.
- Quản lý nội dung, danh sách tham gia và lịch.
- Ghi điểm theo engine set-based của môn.
- Tổng hợp kết quả và bảng xếp hạng đúng hình thức thi đấu.
- Không dùng nhầm cấu hình cặp/đội cầu lông; hai môn có root và domain contract riêng.

### 3.7 Nấu ăn — Cooking
- **Data root:** `topkey_cooking_vnext_2026`
- **Domain mode:** `judged`
- Quản lý đội/thí sinh và nội dung dự thi.
- Ghi nhận chấm điểm bởi giám khảo.
- Bảo toàn rubric riêng của nấu ăn, tiêu chí, trọng số và thang điểm theo config.
- Tổng hợp điểm, kết quả và thứ hạng theo judged engine.
- Không áp dụng scoring theo set hoặc score trận.

## 4. Vai trò và phân quyền

Các role được chuẩn hóa trong hợp đồng hệ thống:

| Role | Mục tiêu sử dụng | Quy tắc bắt buộc |
|---|---|---|
| `ADMIN` | Quản trị hệ thống/giải | Toàn quyền theo permission contract; thao tác nhạy cảm vẫn phải audit |
| `BTC` | Ban tổ chức | Chỉ thao tác các nghiệp vụ được cấp; quản lý đăng ký, đội, lịch, vận hành theo permission |
| `UMPIRE` | Trọng tài | Vào thẳng khu trọng tài khi phù hợp; chỉ ghi nhận trận/phiên được phép |
| `VIEWER` | Người xem có tài khoản | Mặc định read-only; chỉ có ngoại lệ nếu permission được cấp rõ ràng |
| `LIVE_ONLY` | Tài khoản phục vụ Live | Chỉ truy cập tác vụ Live/hiển thị được cấp; không mở quyền quản trị |

### Quy tắc phân quyền
- Kiểm tra permission tại service/handler, không chỉ ẩn control bằng CSS.
- Role không tự động thay thế fine-grained permissions.
- Viewer mặc định xem được dữ liệu chi tiết trong phạm vi được cấp nhưng không sửa; ngoại lệ phải explicit.
- UMPIRE không được sửa cấu hình giải/tài chính nếu không có permission riêng.
- LIVE_ONLY không được sửa điểm hoặc dữ liệu giải ngoài quyền Live.
- Không được xóa/ghi đè profile, UID, role mapping khi thay UI.
- Kiểm tra cả trường hợp được phép và bị từ chối cho từng nhóm hành động.

## 5. Quy tắc dữ liệu và tích hợp

### 5.1 Firebase và data isolation
- Giữ nguyên Firebase project/config.
- Giữ nguyên 7 RTDB roots:
  - `topkey_football_vnext_2026`
  - `topkey_badminton_vnext_2026`
  - `topkey_volleyball_vnext_2026`
  - `topkey_running_vnext_2026`
  - `topkey_handmade_vnext_2026`
  - `topkey_shuttle_vnext_2026`
  - `topkey_cooking_vnext_2026`
- Tài liệu kiến trúc xác định adapter đọc các nhánh `config`, `teams`, `matches`, `activeMatches` theo root cho phép.
- Không đọc parent node nếu Firebase Rules chỉ cấp quyền child branches.
- Không trộn dữ liệu giữa các môn.
- Không đổi record IDs/tournament IDs hoặc schema nếu chưa có migration được duyệt.

### 5.2 Các loại dữ liệu cần bảo toàn
- Cấu hình giải/môn.
- Tournament IDs.
- Đội, thành viên, VĐV, nội dung/hạng mục.
- Sân/khu thi đấu.
- Lịch, ngày khóa, ngày bận, ưu tiên và giới hạn scheduler.
- Trận/phiên, score events, set/heat và kết quả.
- Standings, lịch sử, đăng ký, check-in.
- Live, spectator/public links.
- Tài chính, thông báo, audit.
- Offline queue và trạng thái đồng bộ.

### 5.3 Offline, backup và import/export
- Bảo toàn offline queue và hành vi reconnect hiện hữu.
- Import/export phải có xác nhận, validate schema và thông báo lỗi theo từng dòng/trường.
- Backup/restore phải có phạm vi, thời điểm, nguồn và cảnh báo ghi đè rõ ràng.
- Không chạy restore hoặc import dữ liệu thật trong UI test.
- Bản export dùng để thử nghiệm phải có tên/đích riêng, không ghi đè dữ liệu Production.

## 6. Quy tắc giao diện và trải nghiệm

- Một shared shell thống nhất cho cả 7 môn.
- Mỗi môn có identity, label, cấu hình và domain engine riêng.
- Dashboard có phân cấp rõ: tiêu đề, KPI, biểu đồ/bảng và chức năng; không biến mọi card thành accordion.
- Card/section thu gọn phải luôn giữ tiêu đề/tên định danh ở trạng thái đóng.
- Mặc định hiển thị nội dung quan trọng; chỉ thu gọn nhóm phụ có lý do.
- Không có khung trống chỉ còn nút “Mở rộng” mà không biết tên chức năng.
- Responsive tối thiểu tại 360, 390, 768 và 1440 px.
- Không tràn ngang, không chồng chữ/nút, không che nội dung bởi overlay.
- Normal text contrast mục tiêu WCAG AA 4.5:1.
- Có focus nhìn thấy được, accessible name/label, trạng thái disabled và thông báo lỗi rõ ràng.
- Ngôn ngữ giao diện cần kiểm tra tiếng Việt và tiếng Trung phồn thể.
- Không giữ nhiều lớp CSS cũ chồng lấn nếu đã chứng minh không còn caller; xóa chỉ sau khi tìm kiếm tham chiếu và regression.

## 7. Rule vận hành và luồng nghiệp vụ tổng quát

### 7.1 Vòng đời giải
1. Tạo/chọn cấu hình giải.
2. Cấu hình nội dung, hạng mục, đội/VĐV, sân/khu và rule môn.
3. Mở đăng ký/QR nếu bật.
4. BTC duyệt đăng ký và xác nhận danh sách.
5. Check-in.
6. Tạo lịch thủ công hoặc sinh lịch.
7. Xem preview và áp dụng Smart Scheduler.
8. Điều hành/trọng tài thực hiện trận/phiên/chấm thi.
9. Ghi nhận kết quả và xác nhận hoàn tất.
10. Cập nhật standings/results/history.
11. Công bố Live/public results theo quyền.
12. Tổng hợp báo cáo, audit và lưu trữ.

### 7.2 Quy tắc sửa lịch
- Không thay đổi trận đã diễn ra.
- Không thay đổi lịch ngoài phạm vi ngày được chọn.
- Tôn trọng ngày khóa.
- Tôn trọng ngày bận theo từng đội/VĐV.
- Tôn trọng ưu tiên theo khoảng ngày.
- Tôn trọng giới hạn lượt/ngày toàn giải và giới hạn theo đối tượng.
- Không để một đối tượng bị xếp chồng thời gian.
- Preview phải cho thấy thay đổi trước khi apply.
- Nếu không tìm được lịch hợp lệ, báo xung đột; không âm thầm bỏ trận.

### 7.3 Quy tắc ghi điểm/kết quả
- Dùng engine riêng của môn (score, sets, time hoặc judged).
- Chỉ role/permission hợp lệ mới được ghi.
- Xác định rõ trạng thái trận/phiên trước khi cho phép sửa.
- Undo phải khôi phục đúng trạng thái trước đó và không làm lệch history.
- Kết quả hoàn tất phải cập nhật standings, history và public view theo cùng domain contract.
- Lỗi lưu phải hiển thị và không giả vờ đã lưu thành công.

## 8. Ma trận kiểm thử chức năng

### 8.1 Hub và vai trò
- [ ] Đăng nhập hợp lệ / sai mật khẩu / profile tải chậm / thử lại profile.
- [ ] Đăng xuất và session hết hạn.
- [ ] ADMIN: kiểm tra quyền được phép và các thao tác nhạy cảm/audit.
- [ ] BTC: quản lý đăng ký, đội, lịch và điều hành theo quyền.
- [ ] UMPIRE: vào thẳng khu trọng tài, chỉ thấy trận được phép.
- [ ] VIEWER: read-only; không có control ghi ngoài ngoại lệ.
- [ ] LIVE_ONLY: chỉ thao tác Live được cấp.
- [ ] Điều hướng 7 môn; mỗi lần chỉ một page active.
- [ ] Back/Forward, query/hash, deep link và public routes.
- [ ] Không lộ dữ liệu môn khác.

### 8.2 Đội và đăng ký
- [ ] Thêm/sửa đội hoặc VĐV.
- [ ] Thêm/sửa thành viên.
- [ ] QR/link đăng ký công khai.
- [ ] Duyệt/từ chối đăng ký.
- [ ] Check-in và tìm kiếm.
- [ ] CSV template/import/export; validate dữ liệu lỗi/trùng.
- [ ] Xác nhận không có ghi Production trong UI fixture.

### 8.3 Lịch và scheduler
- [ ] Tạo trận/lượt thủ công.
- [ ] Sinh vòng tròn/lịch còn thiếu.
- [ ] Import/export lịch.
- [ ] Lọc ngày/nội dung/trạng thái.
- [ ] Preview/apply scheduler.
- [ ] Ngày khóa, ngày bận, ưu tiên và multi-select.
- [ ] Tổng giới hạn/ngày trên tất cả nội dung.
- [ ] Giới hạn 2/3/4 lượt mỗi đội/ngày nếu cấu hình cung cấp.
- [ ] Giữ nguyên trận đã diễn ra và lịch ngoài phạm vi.
- [ ] Không xếp chồng giờ.

### 8.4 Theo môn
- [ ] Football: score engine, standings, categories/field rules.
- [ ] Badminton: 3 format profiles, đổi sân set 3, umpire, undo, fullscreen, Live overlay, commentary.
- [ ] Volleyball: nhóm A/B, best-of-five, tie-break và standings.
- [ ] Running: cá nhân/relay, timing và ranking.
- [ ] Handmade: rubric, judge workflow và tổng điểm.
- [ ] Shuttlecock: cá nhân/đôi/đồng đội, set engine.
- [ ] Cooking: rubric riêng, judge workflow và tổng điểm.

### 8.5 Live, báo cáo và dữ liệu
- [ ] Start/update/stop Live theo quyền.
- [ ] Public spectator và share links.
- [ ] Finance, announcements, audit, health, settings.
- [ ] Backup/export/restore trong môi trường cô lập.
- [ ] Offline queue/reconnect.
- [ ] Không thay đổi Firebase root/schema/UID/record IDs.

### 8.6 UI/quality
- [ ] Hub + từng môn tại 360/390/768/1440 px.
- [ ] Không tràn ngang/chồng chữ/che nút.
- [ ] Tên card luôn hiển thị khi thu gọn.
- [ ] Không tự thu gọn toàn bộ subcard.
- [ ] Accessible labels, focus, keyboard.
- [ ] WCAG AA contrast.
- [ ] Console errors và network failures.
- [ ] Ảnh chụp + DOM snapshot cho Hub và từng môn/tab.

## 9. Quy trình kỹ thuật bắt buộc (ECC + FSD + Chrome DevTools MCP)

1. **Discover:** đọc entrypoints, routes, runtime, config, service, styles, data roots, auth, permission, cache và tests.
2. **Impact map:** liệt kê file, môn, role, route, dữ liệu, integrations và invariants bị ảnh hưởng.
3. **Specify:** user journeys, acceptance criteria, loading/empty/error/denied/responsive và rollback.
4. **TDD:** thêm test RED cho bug; sửa bounded patch; chứng minh GREEN; không tắt assertion.
5. **Review:** auth, security, data integrity, accessibility, responsive, performance và cache.
6. **Automated QA:** syntax/static, domain/unit, regression, Firebase Emulator/Security Rules và integration.
7. **Browser QA:** checkout repository chính thức `ChromeDevTools/chrome-devtools-mcp` tại commit/tag cố định; build server; chạy qua MCP stdio; kết nối MCP client; initialize + tools/list; mọi thao tác browser qua `client.callTool`.
8. **Evidence:** lưu MCP server SHA/version, MCP call log, screenshots, DOM snapshots, console/network, route/status và aggregate.
9. **Release:** chỉ merge/deploy khi gate cần thiết PASS và người dùng duyệt. Deploy hook accepted không đồng nghĩa deploy hoàn tất.
10. **Report:** phân loại PASS / FAIL / BLOCKED / NOT TESTED; không suy diễn.

### Những điều cấm trong kiểm thử
- Không dùng Chrome CLI, Puppeteer, Playwright hoặc CDP trực tiếp thay MCP cho browser verification bắt buộc.
- Không ghi dữ liệu thật trong fixture UI tests.
- Không dùng production credentials để mutate dữ liệu.
- Không thay Firebase roots/schema/auth/permissions chỉ để làm UI dễ hơn.
- Không gộp scoring engine các môn.
- Không đánh dấu PASS khi prerequisite MCP hoặc bằng chứng chưa có.

## 10. Trạng thái bằng chứng tại thời điểm lập tài liệu

| Hạng mục | Trạng thái |
|---|---|
| Danh mục 7 môn và data roots | Được xác định trong tài liệu kiến trúc |
| Shared VNext entry và các tab chính | Đã đối chiếu HTML entry |
| Các domain mode score/sets/time/judged | Được xác định trong tài liệu kiến trúc |
| Badminton 3 profile thể thức | Được ghi nhận theo yêu cầu nghiệp vụ hiện hành; cần đối chiếu config/engine runtime trước khi nghiệm thu |
| Chi tiết mọi scoring/tie-break/rubric | Cần trích trực tiếp config/engine từng môn; tài liệu này không tự bịa ngưỡng |
| Từng action của mọi role trên Production | Chưa được xác nhận đầy đủ bằng phiên đăng nhập thực tế |
| Visual parity với Canva | Chưa được xác nhận hoàn toàn; cần ảnh Canva chuẩn và screenshot Production cùng viewport |
| Firebase persistence cho toàn bộ workflow | Cần emulator/integration tests; fixture UI không chứng minh persistence |
| Production deployment từ PR hiện tại | Không được suy ra từ việc tạo file tài liệu |

## 11. Tài liệu nguồn trong repository

- `docs/architecture/SPORTS-HUB-UI-REBUILD-IMPACT-MAP.md`
- `docs/quality/TOPKEY-WEB-ENGINEERING-AND-FULL-UI-QA.md`
- `docs/quality/WEB-ENGINEERING-BASELINE-ECC-FSD.md`
- `topkey/sports/vnext/index.html`
- `topkey/sports/vnext/src/config.js` (nguồn cấu hình runtime có thẩm quyền cho sport roots, labels, categories, formats, scoring/rules và adapter)

---

**Quy ước cập nhật:** Khi phát hiện chức năng mới hoặc rule thay đổi, cập nhật tài liệu cùng PR thay đổi code. Với mỗi rule chi tiết, ghi rõ nguồn config/engine, test ID, role, fixture, kết quả và artifact kiểm chứng.
