# Activity Hub — bản đồ tương tác từ màn hình đến mã nguồn

> **Bản đồ tương tác:** [Mở Activity Hub Architecture Map](./activity-hub-map.html) · [Knowledge graph JSON](./activity-hub-knowledge-graph.json) · [Sơ đồ tổng quan](./ACTIVITY-HUB-LINK-MAP.md)
>
> Được đối chiếu trực tiếp với source của nhánh `phase26-32-full-operations`. Bản đồ dùng cách phân rã của Floorplan (screen → module → request → handler → data) và cách nhóm graph của Understand Anything (file/function/domain/layer). Mỗi đường dẫn bên dưới mở trực tiếp file nguồn trên GitHub.
>
> **Giới hạn thực thi:** môi trường phiên này không thể clone GitHub bằng terminal (DNS/network bị chặn), nên chưa chạy được script `scan/build/describe` của Floorplan hay pipeline CLI `/understand` để tạo `.ua/knowledge-graph.json`. Tài liệu này là source-traced map được lập qua GitHub API, không giả làm output của hai CLI.

## 1. Bản đồ màn hình → mã nguồn

```mermaid
flowchart TB
  USER[Người dùng]
  MAIN[Hub shell<br/>main.ts]
  AUTH[Firebase Auth<br/>claims → Actor]
  EVENT[EventService<br/>authorize + validate]
  REPO[FirebaseEventRepository<br/>scope-bound paths]
  RTDB[(Firebase RTDB staging)]

  USER --> MAIN
  MAIN --> AUTH
  MAIN --> EVENT
  EVENT --> REPO --> RTDB

  MAIN --> BAD[Badminton workspace]
  MAIN --> TEAM[Football / Volleyball workspace]
  MAIN --> IND[Running / Shuttle / Cooking / Handmade workspace]
  MAIN --> OPS[Competition Operations]
  MAIN --> REPORT[Report Studio]

  BAD --> BCORE[badminton tournament / scoring / rules]
  TEAM --> TCORE[team-sports competition / scoring]
  IND --> ICORE[activity-program + sport result / rubric]
  OPS --> QR[QR + public registration]
  OPS --> SERVER[Firebase callable functions]
  QR --> SERVER
  SERVER --> POL[server policy modules]
  POL --> RTDB
  REPORT --> RDATA[report-data + report-design]
```

## 2. Các màn hình chính — bấm để mở source

### Hub tổng quan
- [`rewrite/src/main.ts` — imports, catalog được dựng từ MODULES registry](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/main.ts#L1-L30)
- [`modules/registry.ts` — nguồn chuẩn label, description, icon, scoreKind và features](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/registry.ts)
- [`main.ts` — auth panel, tenant scope, dashboard, event list, dòng 63–90](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/main.ts#L63-L90)
- [`main.ts` — sự kiện tạo mới, validate form và lưu, dòng 92–130](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/main.ts#L92-L130)
- [`main.ts` — bind từng workspace và lưu thay đổi, dòng 131–145](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/main.ts#L131-L145)
- [`event-dashboard.ts` — lọc, sự kiện sắp tới và bộ đếm](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/event-dashboard.ts)

### Xác thực và lưu dữ liệu
- [`firebase-auth.ts` — khôi phục phiên, đọc claims và dựng Actor](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/firebase-auth.ts#L1-L33)
- [`policy.ts` — ma trận quyền theo role và scope](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/policy.ts#L1-L17)
- [`event-service.ts` — quyền đọc/ghi và validation trước repository](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/event-service.ts#L1-L28)
- [`firebase-event-repository.ts` — giới hạn scope, kiểm tra path và CRUD RTDB](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/firebase-event-repository.ts#L1-L55)
- [`firebase-client.ts` — khởi tạo Firebase từ cấu hình môi trường](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/firebase-client.ts#L1-L25)
- [`database.rules.json` — RTDB staging rules](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/database.rules.json)

### Cầu lông
- [Workspace UI + event binding](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/badminton/workspace.ts#L1-L107)
- [Tournament engine](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/badminton/tournament.ts)
- [Scoring engine](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/badminton/scoring.ts)
- [Rules / format validation](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/badminton/rules.ts)
- [Module export](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/badminton/index.ts)

### Bóng đá và bóng chuyền
- [Workspace UI dùng chung cho hai môn](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/team-sports/workspace.ts#L1-L69)
- [Team competition model / fixture logic](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/team-sports/competition.ts)
- [Scoring logic dùng chung](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/team-sports/scoring.ts)
- [Football export](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/football/index.ts)
- [Volleyball export](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/volleyball/index.ts)

### Chạy bộ, đá cầu, nấu ăn và handmade
- [Workspace UI chung cho bốn môn](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/activity-program/workspace.ts#L1-L53)
- [ActivityProgram domain và xử lý kết quả](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/activity-program/program.ts#L1-L89)
- [Running result validation / ranking](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/running/results.ts)
- [Shuttle attempt summary](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/shuttle/results.ts)
- [Rubric criteria / weighted score](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/rubric/scoring.ts)
- [Cooking export sang rubric engine](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/cooking/index.ts)
- [Handmade export sang rubric engine](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/handmade/index.ts)
- [Running export](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/running/index.ts)
- [Shuttle export](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/shuttle/index.ts)

### Competition Operations — điều hành giải
- [Operations workspace UI, QR, các tab và handlers](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/competition-operations/workspace.ts#L1-L67)
- [Operations domain: đăng ký, duyệt, lịch, referee, live score, finance, standings, audit](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/competition-operations/operations.ts#L1-L38)
- [Public registration form và callable invocation](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/competition-operations/public-registration.ts#L1-L40)
- [Server callable entrypoints](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/index.cjs#L1-L161)
- [Registration validation + duplicate protection](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/registration-policy.cjs#L1-L73)
- [Review authorization + status transitions](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/review-policy.cjs#L1-L34)
- [Server operation authorization + transaction mutations](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/operations-policy.cjs#L1-L17)
- [Sport format policy](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/sport-format-policy.cjs)

### Report Studio
- [Report designer, sections, preview và export wiring](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/report-studio/workspace.ts)
- [Report data builder](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/report-data.ts)
- [Report design model](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/core/report-design.ts)
- [PPTX export](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/src/modules/report-studio/workspace.ts)

## 3. Bảy môn — thực tế source đang dùng chung những gì?

| Môn | Workspace được gọi trong `main.ts` | Engine / module thực tế |
|---|---|---|
| Cầu lông | `renderBadmintonWorkspace` / `bindBadmintonWorkspace` | Engine riêng: rules, scoring, tournament |
| Bóng đá | `renderTeamSportWorkspace` / `bindTeamSportWorkspace` | Team-sports engine; football scoring export |
| Bóng chuyền | `renderTeamSportWorkspace` / `bindTeamSportWorkspace` | Team-sports engine; volleyball scoring export |
| Chạy bộ | `renderActivityWorkspace` / `bindActivityWorkspace` | ActivityProgram + running time result/ranking |
| Đá cầu | `renderActivityWorkspace` / `bindActivityWorkspace` | ActivityProgram + shuttle attempts |
| Nấu ăn | `renderActivityWorkspace` / `bindActivityWorkspace` | ActivityProgram + rubric weighted judging |
| Handmade | `renderActivityWorkspace` / `bindActivityWorkspace` | ActivityProgram + rubric weighted judging |

**Điểm quan trọng:** Cooking/Handmade/Running/Shuttle không có bốn workspace UI độc lập. Source hiện gọi chung `activity-program/workspace.ts`, sau đó rẽ nhánh theo `event.module`. Tương tự Football/Volleyball dùng chung `team-sports/workspace.ts`. Registry là nguồn chuẩn metadata cho catalog; luồng render workspace thực tế được nối trong `main.ts`.

## 4. Luồng QR đăng ký — từ nút tới dữ liệu

1. Nút “Điều hành giải” trên event card chọn event và render `renderOperationsWorkspace`.
2. Tab “Đăng ký QR” dựng URL có `register=1`, scope, eventId và registration token; QR được tạo bằng package `qrcode`.
3. Trang public được điều hướng từ `main.ts` khi query `register=1`, rồi render `public-registration.ts`.
4. Form gọi callable `submitPublicRegistration` với App Check.
5. Server normalize input, transaction vào `activity_hub_staging/{scope}/events/{eventId}`, chống xung đột và trả registration code.
6. Organizer duyệt qua `reviewPublicRegistration`; server kiểm tra tenant membership trước transaction.

```mermaid
sequenceDiagram
  participant P as Người đăng ký
  participant UI as Public registration UI
  participant CF as Firebase callable
  participant DB as RTDB staging
  participant A as Admin / Organizer
  P->>UI: Mở link/QR
  UI->>CF: submitPublicRegistration + App Check
  CF->>DB: transaction hồ sơ đăng ký
  DB-->>CF: commit / conflict
  CF-->>P: mã đăng ký + trạng thái
  A->>CF: reviewPublicRegistration
  CF->>DB: kiểm tra member + transaction duyệt
  DB-->>A: trạng thái mới
```

## 5. Luồng vận hành giải — command path

| Tác vụ UI | Callable action | Kiểm tra phía server |
|---|---|---|
| Lưu thể thức | `update_rules` | Role schedule |
| Khóa roster | `freeze_roster` | Role schedule + hồ sơ chưa xử lý |
| Tạo lịch | `schedule` | Format, đủ người, sân/giờ, nghỉ, giới hạn ngày |
| Thêm trọng tài | `add_referee` | Role referee |
| Phân công trọng tài | `assign_referees` | Qualification/availability và xung đột |
| Live score | `score` | Role umpire |
| Chốt trận | `close_fixture` | Role umpire |
| Ghi sổ tài chính | `ledger_entry` | Admin finance |

Callable `manageCompetitionOperations` yêu cầu đăng nhập, đọc membership trong scope, kiểm tra action và dùng transaction để cập nhật event. Xem [handler](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/index.cjs#L137-L160) và [policy](https://github.com/rolthchildpham-wq/activity-hub/blob/phase26-32-full-operations/rewrite/functions/operations-policy.cjs#L1-L17).

## 6. Những điểm cần sửa/kiểm thử tiếp theo (phát hiện từ source, chưa phải kết quả runtime)

1. **Chưa có route riêng cho từng màn hình con.** Hub giữ state chọn workspace trong `main.ts`; cần E2E test chuyển module, reload, back/forward và mở trực tiếp public registration.
2. **Workspace chuyên môn và Competition Operations cùng lưu trong event object.** Cần test cập nhật đồng thời để tránh ghi đè `competitionOps`, `activityProgram`, `teamCompetition` hoặc `badmintonTournament`.
3. **Server command sau thành công gọi `window.location.reload()`.** Cần kiểm tra trải nghiệm sau từng thao tác và xác nhận event reload đúng scope.
4. **Public registration có callable riêng; thao tác admin có callable riêng.** Cần emulator test quyền chéo tenant, App Check thiếu/sai, duplicate submission, retry transaction.
5. **Report Studio hiện có placeholder nội dung khi dữ liệu chuyên môn chưa sẵn sàng; finance export trong legacy report mapping đang trả finance mặc định 0.** Không quảng cáo đó là báo cáo tài chính đã nối.
6. **Live view/realtime public subscription chưa được chứng minh bởi các source file trên.** Callable score write tồn tại không đồng nghĩa đã có realtime public listener.
7. **Chấm cooking/handmade hiện lưu marks và tổng điểm theo một judged result cho mỗi participant.** Chưa thấy model phân biệt nhiều giám khảo độc lập, tiêu chí đồng thuận hay khóa phiên chấm theo judge identity trong ActivityProgram.
8. **Floorplan/Understand Anything CLI chưa chạy trong phiên này** vì không thể clone source qua terminal; cần chạy trong checkout thực của PR để sinh `floorplan/index.html` và `.ua/knowledge-graph.json`, sau đó so sánh graph tự động với bản source-traced này.

## 7. Cách dùng bản đồ
- Chạm vào link file để mở source trực tiếp trên GitHub.
- Dùng mục 2 để lần theo màn hình, mục 4–5 để lần theo request và server handler.
- Khi sửa code, cập nhật các đường dẫn/luồng bị ảnh hưởng rồi chạy test tương ứng; không xem một file tồn tại là bằng chứng E2E đã pass.
