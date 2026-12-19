# TOPKEY Cầu lông — Audit & parity H163

Ngày audit: 19/12/2026  
Nhánh làm việc: `fix/badminton-rules-scheduler-audit-20261219`  
Phạm vi: rule giải cầu lông, chấm điểm, người phát cầu, set, bỏ cuộc/WO, BXH và Smart Scheduler.  
Nguồn nghiệp vụ: `BÁO CÁO TỔNG THỂ TOPKEY ACTIVITY HUB(1).docx`, `TOPKEY_H139_feature_inventory(2).xlsx`, `topkey/sports/badminton/FEATURE_REGISTRY.json`.

## 1. Phát hiện kiến trúc

- `topkey/sports/badminton/index.html` chuyển hướng sang VNext.
- `topkey/sports/vnext/production-loader.js` chỉ nạp 6 module từ nhóm `badmintonPerformance`: data runtime, hotfix122, fast-start, dashboard smooth, tab performance và sidebar collapse.
- Các module luật/chấm điểm chuyên biệt cũ như `scoring.js`, `upgrade63.js`–`upgrade69.js`, `upgrade87.js`, `upgrade113.js` không nằm trong nhóm nạp này. Không được giả định chúng đang chạy chỉ vì còn tồn tại trong repository.
- `FEATURE_REGISTRY.json` có 60 feature contracts ở build upgrade117. Chúng bao gồm cả chấm điểm, live/BLV, audio, replay, viewer, reset, performance và hardening. Không phải cả 60 contract đều thuộc phạm vi rule/scoring/scheduler của đợt H163.

Kết luận: cần port nghiệp vụ vào API VNext; không nạp trực tiếp hàng loạt script cũ vì chúng phụ thuộc API/DOM cũ.

## 2. Rule trận cầu lông

| Mã format | Set 1 | Set 2 | Set 3 | Đổi sân |
|---|---:|---:|---:|---:|
| `BEST_OF_3_21_SWITCH_10` | 21 | 21 | 21 | 10 |
| `SETS_21_21_15_SWITCH_7` | 21 | 21 | 15 | 7 |
| `BEST_OF_3_15_SWITCH_7` | 15 | 15 | 15 | 7 |

Đã tích hợp trong H163:
- Format lưu theo từng trận bằng `formatProfile`; có format mặc định của giải và lựa chọn riêng khi tạo trận. Trận cũ chưa có format phải được gán rõ trên màn trọng tài/Cài đặt trước khi bắt đầu; nút Start bị khóa cho tới khi lưu format thành công và đọc lại Firebase.
- Set thắng theo cách biệt 2; có điểm trần; điểm trần không được biến tỷ số hòa thành set thắng.
- Khi đã kết thúc set, khóa chấm thêm điểm.
- Đổi sân một lần tại ngưỡng của format và lưu dấu mốc.
- Tự mở Set 2 sau Set 1; chỉ mở Set 3 khi kết quả set là 1–1; không mở Set 4.
- Kết quả FINISHED yêu cầu một bên thắng đủ 2 set.

## 3. Người phát cầu và luân phiên phát

Đã port sang VNext:
- Trận mới không được bắt đầu trước khi trọng tài chọn người phát đầu.
- Chỉ chọn VĐV có tên trong đội; đơn yêu cầu VĐV 1, đôi yêu cầu đủ VĐV 1 và VĐV 2 của cả hai đội.
- Người phát đầu được đặt tại ô số 2/bên phải (sân chẵn).
- Khi bên đang phát thắng rally, hai VĐV đôi đổi vị trí và người phát tiếp tục phát.
- Khi bên nhận thắng rally, quyền phát chuyển sang bên đó; người phát được chọn theo vị trí phải/trái và điểm chẵn/lẻ.
- Set 1 → Set 2 → Set 3 luân phiên đội phát đầu A–B–A hoặc B–A–B; VĐV phát đầu của set mới là người đang ở ô phải.
- Lưu `openingServers` theo từng set, kèm side, player, tên VĐV/đội, vị trí và nguồn lựa chọn.
- Undo khôi phục trạng thái phát và vị trí trước rally; Reset set khôi phục đúng người phát đầu đã ghi sổ.
- Có dải lịch sử tỷ số từng set trên màn trọng tài.

Trận LIVE cũ thiếu sổ người phát đầu: không tự đoán người phát. Trận vẫn có thể tiếp tục chấm theo format, nhưng UI cảnh báo không thể tái dựng chính xác lịch sử luân phiên phát.

## 4. Ghi điểm và đồng bộ

- Điểm, event log và bình luận được ghi bằng một `queueMulti` trong H163.
- Khi chuyển set, set vừa kết thúc, phiên active mới, match mirror và event chuyển set được ghi cùng một batch.
- Mỗi lần ghi có timestamp, actor UID, format, điểm trước/sau và trạng thái phát.
- Không đổi Firebase project/root; chỉ bổ sung field nghiệp vụ vào record hiện hữu.

## 5. WO, RETIRED, DISQUALIFIED và reset

- WALKOVER thủ công: lưu winner rõ ràng, 2 set thắng, mỗi set 11–0; chỉ áp dụng khi trận chưa bắt đầu.
- RETIRED: chỉ áp dụng khi trận đã bắt đầu; giữ nguyên set/tỷ số đang có và sổ người phát/luân phiên phát, lưu đội bỏ cuộc và đội thắng.
- WALKOVER: không kế thừa sổ người phát của một trận đã đấu; ghi riêng kết quả WO 2–0.
- DISQUALIFIED: lưu đội bị xử thua và winner rõ ràng; giữ lại lịch sử set.
- FINISHED không thể được đặt bằng dropdown nếu chưa có bên thắng đủ 2 set.
- Reset set: khôi phục set hiện tại về 0–0 và người phát đầu của set.
- Reset toàn trận: chỉ ADMIN; yêu cầu Firebase CONNECTED, xác nhận nguy hiểm, xóa toàn bộ set/winner/thời gian và sổ người phát/luân phiên phát, xóa phiên active, xác minh đọc lại Firebase; giữ nguyên ngày, giờ, sân, đội và format.
- Đưa trận có kết quả về SCHEDULED sẽ đi qua reset có kiểm soát, không chỉ đổi status.

## 6. BXH và bỏ cuộc

- Tách MEN/WOMEN/MIX theo nội dung; không cộng chéo.
- Chỉ GROUP/vòng tròn tính BXH; KNOCKOUT không cộng vào BXH vòng bảng.
- CANCELLED không được tính; không tự gán đội thắng khi thiếu winner hợp lệ.
- Hỗ trợ CANCEL_ALL, KEEP_PLAYED_WO và KEEP_PLAYED_CANCEL.
- KEEP_PLAYED_WO: giữ trận đã đấu, trận chưa đấu xử WO, trận LIVE xử RETIRED; hai bên cùng bỏ cuộc thì CANCELLED.
- KEEP_PLAYED_CANCEL: giữ trận đã đấu, trận chưa đấu CANCELLED, trận LIVE RETIRED.
- WALKOVER của cầu lông dùng 2–0 set, 11–0/11–0.
- Bỏ cuộc được cập nhật cùng batch với match, active match và sân; đọc danh sách theo trang; không đổi trạng thái giao diện trước khi Firebase commit thành công.
- Bảng xếp hạng loại đội bỏ cuộc khỏi Top 3/chọn vòng tiếp theo theo chính sách đã mô tả; tie-break tách nhóm và đối đầu/mini-league.

## 7. Smart Scheduler

Đã sửa các điểm:
- Lịch đã có ngày thì không tự chuyển sang ngày khác trong thao tác tối ưu giờ.
- Lịch đã có sân thì không tự chuyển sang sân khác.
- Trận có ngày ngoài khoảng lọc không bị kéo vào khoảng ngày mới.
- Ngày khóa không được xếp; trận có status bảo vệ không bị tự thay đổi.
- Giới hạn số trận/đội/ngày lấy theo giới hạn chặt nhất nếu nhiều rule cùng áp dụng.
- Có preview, kiểm tra dữ liệu thay đổi trước commit và đọc lại sau khi lưu.
- Xóa lịch tạo backup JSON trước xác nhận, gồm match, phiên trọng tài active và snapshot sân; mặc định bảo vệ trận đã bắt đầu/đã có kết quả; kiểm tra lại match, phiên active và trạng thái sân trước commit; đọc lại Firebase sau xóa.
- H139 schedule generator đọc dữ liệu theo trang, bỏ CANCELLED và tránh tạo trùng fixture.

## 8. Kiểm thử và giới hạn

Kiểm thử source:
- `topkey/sports/vnext/tests/badminton-parity-h163.test.cjs`: test format, điểm trần, cách biệt, đổi sân, service rotation, set alternation, ranking, withdrawal, scheduler invariants và result reset.
- CI unit workflow phải PASS trên commit cuối cùng trước khi merge.

Kiểm thử trình duyệt:
- `.github/workflows/badminton-chrome-devtools-mcp.yml` checkout repository chính thức `ChromeDevTools/chrome-devtools-mcp`, pin commit `8c43179464d368a6a3c7f8ce2ee024e1e736b795`, cài dependencies, build server, khởi chạy MCP protocol và thao tác browser qua MCP client.
- Fixture `tests/fixtures/badminton-rules.html` chạy luồng trọng tài, 3 set, luân phiên phát, side change, event/commentary atomic, reset ADMIN và WO.
- Workflow còn kiểm tra route public viewer, responsive 390×844, console/network và lưu screenshot/artifacts.
- Kết quả MCP chỉ được xác nhận PASS sau khi workflow cuối cùng hoàn tất; không dùng kết quả source test thay cho browser test.

Chưa nghiệm thu trong đợt này:
- Đăng nhập tài khoản thật, Auth/Firebase Rules và phân quyền BTC/UMPIRE trên Production.
- Live camera/HLS/WebRTC, BLV audio, replay/AI replay và viewer trên điện thoại thật.
- Tài chính, chứng từ, PDF/CSV báo cáo toàn giải.
- Soak test dài giờ, đồng bộ nhiều thiết bị/trọng tài và mất mạng/khôi phục mạng.
- Full regression tất cả 60 feature contracts trong registry.

## 9. Bảo toàn dữ liệu

- Giữ nguyên Firebase project `topkey-badminton`.
- Giữ nguyên root cầu lông `topkey_badminton_vnext_2026`, Tournament ID và schema hiện hữu.
- Không xóa dữ liệu lịch/kết quả lịch sử; không tự gán format cho trận đã kết thúc.
- Các field H163 là bổ sung; reset kết quả là thao tác riêng, ADMIN-only, có audit và readback.
- Không thay đổi Auth, Firebase Rules hoặc quyền người dùng trong đợt này.

## 10. Điều kiện merge/deploy

1. Unit CI PASS trên commit cuối.
2. Official Chrome DevTools MCP workflow PASS; artifact có scenario JSON, screenshot desktop/mobile, console/network.
3. Review diff xác nhận không đổi Firebase roots/schema/Auth.
4. Chạy browser test trên preview của đúng commit.
5. Chỉ sau đó mới merge/deploy; post-deploy kiểm tra Production URL và dữ liệu thật.

## 11. Follow-up audit H164 — các lỗi phát hiện sau review

Review lại chính H163 đã phát hiện thêm ba điểm cần chặn trước merge:

1. **Điểm BXH theo cấu hình giải:** H163 trước follow-up gán `points = wins`, khiến `winPoints`, `lossPoints`, `walkoverWinPoints` trong cấu hình không có tác dụng. Đã sửa `canonicalRanking` và mini-league để dùng điểm thắng/thua/WO đã cấu hình; nếu dữ liệu cấu hình cũ không có các trường này thì fallback tương thích là 1 điểm thắng, 0 điểm thua.
2. **Smart Scheduler bảo vệ kết quả:** wrapper cũ chỉ loại `CANCELLED`. Một bản ghi còn `SCHEDULED` nhưng đã có set/điểm/winner hoặc có phiên trọng tài vẫn có thể lọt vào danh sách lập lịch. Đã loại mọi trận có result evidence và mọi match đang gắn với active session khỏi tập có thể xếp lại.
3. **Kiểm tra thay đổi sau Preview:** so sánh trước commit cũ chưa so sánh sâu mảng/object như `sets` và thiếu `winnerId`, `formatProfile`, `startedAt`, `setIndex`, cùng các trường đội/sân liên quan. Đã chuyển sang so sánh JSON cho các trường này và thêm format/rules lock vào snapshot cấu hình.

Regression bổ sung:
- Cấu hình `winPoints=3`, `lossPoints=0`, `walkoverWinPoints=5` phải cho điểm tổng hợp 8 (một trận thắng + một WO) và 5 (một WO).
- Scheduler phải loại trận có kết quả/phiên active dù status chưa đổi khỏi `SCHEDULED`.
- Stale-preview guard phải phát hiện thay đổi nested scores, winner và format.

**Trạng thái bằng chứng:** các thay đổi đã được commit vào nhánh PR #341; GitHub Actions unit, security và Chrome DevTools MCP đang Queued. Chưa tuyên bố PASS và chưa deploy Production cho tới khi các workflow cuối cùng có kết quả cùng artifacts.

### Review pass 2 — UI trọng tài, sửa điểm và giải phóng sân

4. **Format picker cho trận legacy:** panel gán format tham chiếu `profile.targets`, trong khi profile chỉ khai báo `points`; thao tác mở panel có thể phát sinh TypeError và không cho BTC gán format. Đã đổi sang `profile.points.join('/')` và thêm regression assertion.
5. **Trừ điểm cuối cùng:** nút trừ điểm trước đây chỉ giảm điểm nhưng giữ nguyên người phát/vị trí/đổi sân của rally vừa bị sửa. Đã ghi nhận `lastScoringSide` trong snapshot; khi trừ đúng điểm cuối cùng của bên vừa ghi, khôi phục trạng thái người phát, vị trí và đổi sân trước rally; Undo/Reset/Next Set đồng bộ metadata này.
6. **Đội bỏ cuộc khi sân còn con trỏ active:** xử lý bỏ cuộc trước đây chỉ giải phóng sân khi tìm thấy `activeMatches` session. Nếu session thiếu nhưng `courts.activeMatchId` vẫn trỏ vào trận, sân có thể bị khóa. Đã phát hiện cả session lẫn court pointer và giải phóng cả hai trong cùng batch Firebase; thêm regression assertion.

Các thay đổi review pass 2 đã được commit vào cùng nhánh PR #341. CI vẫn phải chạy trên commit cuối và browser acceptance vẫn chưa được xác nhận.
