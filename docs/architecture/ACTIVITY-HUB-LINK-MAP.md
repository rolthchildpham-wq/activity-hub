# Sơ đồ liên kết TOPKEY Activity Hub

> Bản đồ kiến trúc được lập từ mã nguồn nhánh `phase26-32-full-operations`, theo cách tiếp cận của [Floorplan](https://github.com/rolthchildpham-wq/floorplan) (map từ màn hình → request → backend → dữ liệu) và [Understand Anything](https://github.com/rolthchildpham-wq/Understand-Anything_-coding) (nhóm theo layer, module, quan hệ phụ thuộc và luồng nghiệp vụ).
>
> Đây là sơ đồ tĩnh có dẫn chiếu file nguồn, không phải kết quả chạy pipeline plugin cục bộ. Những đường nối chỉ được vẽ khi có bằng chứng trong mã; phần chưa nối được ghi rõ là khoảng trống.

## 1. Bản đồ tổng thể

```mermaid
flowchart TB
  U[Người dùng / BTC / Admin / Trọng tài / Viewer]
  B[Trình duyệt]
  subgraph LEGACY["TOPKEY hiện hữu — topkey/"]
    LH[topkey/index.html<br/>Hub legacy]
    LA[Auth + Hub guards<br/>hub-auth-flow.js<br/>topkey-shared-auth.js<br/>topkey-hub-guard-core.js]
    LW[Hub workspace / điều hướng<br/>hub-workspace-h240.js<br/>hub-workspace-nav-h231.js]
    LS[Sport dashboard + launch<br/>sport-dashboard-h201.js<br/>sport-management-launch.js]
    SP[Sports engines<br/>topkey/sports/]
    CF[Cloud Functions<br/>topkey/cloud-functions/]
    FR[Firebase rules + services<br/>firebase.database.rules.json<br/>topkey/services/]
    V[Vlog 2026 / direct-access<br/>phạm vi bảo toàn]
    LH --> LA --> LW --> LS --> SP
    SP <--> CF
    CF <--> FR
    LH -. "không sửa trong Phase 26–32" .-> V
  end

  subgraph REWRITE["Activity Hub rewrite vNext — rewrite/"]
    RI[index.html + src/main.ts]
    SHELL[Hub shell<br/>catalog / sidebar / dashboard / filters]
    CATALOG[Module catalog is currently declared in main.ts]
    REG[Separate metadata registry<br/>src/modules/registry.ts]
    CORE[Core domain + policy + validation<br/>event-service / repository]
    AUTH[Firebase Auth adapter<br/>firebase-auth.ts]
    ADAPTER[Firebase client + RTDB repository<br/>staging-config.ts]
    OPS[Competition Operations workspace<br/>QR / đăng ký / duyệt / lịch / trọng tài / live / tài chính]
    REPORT[Report Studio + report data/templates]
    RI --> SHELL
    SHELL --> CATALOG
    SHELL --> CORE
    SHELL --> OPS
    SHELL --> REPORT
    CORE --> AUTH
    CORE --> ADAPTER
    OPS -->|callable HTTPS + App Check| FN
    ADAPTER -->|scope/events| DB
  end

  subgraph SPORTS["Bảy module thể thao trong rewrite"]
    BAD[Badminton<br/>rules / scoring / tournament / workspace]
    TEAM[Football + Volleyball<br/>team-sports competition / scoring / workspace]
    RUN[Running<br/>time results / ranking]
    SHU[Shuttle / Đá cầu<br/>results]
    RUBRIC[Cooking + Handmade<br/>rubric / judging]
    SHELL --> BAD
    SHELL --> TEAM
    SHELL --> RUN
    SHELL --> SHU
    SHELL --> RUBRIC
    REG -. "metadata độc lập; main.ts hiện khai báo catalog riêng" .- CATALOG
  end

  subgraph SERVER["Backend staging — rewrite/functions/"]
    FN[Firebase callable functions<br/>setTenantMember<br/>submitPublicRegistration<br/>reviewPublicRegistration<br/>manageCompetitionOperations]
    DB[(Firebase RTDB<br/>activity_hub_staging/{scope}/...)]
    RULES[rewrite/database.rules.json<br/>tenant/scope rules]
    FN --> DB
    RULES -. "bảo vệ read/write" .-> DB
  end

  U --> B
  B --> LEGACY
  B --> REWRITE
  LEGACY -. "runtime độc lập; rewrite README nói không import legacy" .- REWRITE
```

## 2. Các luồng người dùng chính

### A. Mở Hub và chọn môn
1. Trình duyệt tải `rewrite/index.html`, khởi chạy `rewrite/src/main.ts`.
2. `main.ts` dựng shell, catalog bảy môn và dashboard.
3. `main.ts` tự khai báo catalog bảy môn. `src/modules/registry.ts` tồn tại như metadata riêng nhưng không được import trong `main.ts` ở source đang kiểm tra.
4. Workspace dispatch thực tế trong `main.ts`: cầu lông riêng; bóng đá/bóng chuyền dùng team-sports; chạy bộ/đá cầu/nấu ăn/handmade dùng activity-program.

### B. Xác thực và đọc/ghi sự kiện
1. `firebase-client.ts` chỉ khởi tạo Firebase khi đủ cấu hình web.
2. `firebase-auth.ts` khôi phục phiên và đọc role/scope từ token đã xác thực.
3. `EventService` kiểm tra quyền trước CRUD.
4. `FirebaseEventRepository` giới hạn một tenant scope và map đường dẫn vào root staging.
5. Cấu hình thiếu thì chạy demo trong bộ nhớ; đăng nhập thành công không đồng nghĩa dữ liệu đã được lưu.

Đường dẫn staging được tài liệu hóa: `<VITE_ACTIVITY_EVENTS_ROOT>/<tenant-scope>/events/<event-id>`. Rules staging trong `rewrite/database.rules.json` hiện dùng root `activity_hub_staging`. Không suy ra rằng legacy production Firebase đang được nối vào rewrite.

### C. Đăng ký công khai và vận hành giải
1. Trang đăng ký công khai được render bởi `competition-operations/public-registration.ts`.
2. Workspace tạo link/QR từ scope, event ID và registration token.
3. Gửi đăng ký qua callable `submitPublicRegistration`.
4. Admin/organizer duyệt qua `reviewPublicRegistration`.
5. Lệnh nghiệp vụ gửi qua `manageCompetitionOperations`; callable bật Firebase App Check và kiểm tra membership phía server.
6. Dữ liệu thao tác thuộc event staging, không phải dữ liệu sản xuất.

### D. Môn thể thao và kết quả
- **Cầu lông:** `modules/badminton/rules.ts`, `scoring.ts`, `tournament.ts`, `workspace.ts`.
- **Bóng đá / bóng chuyền:** `modules/team-sports/competition.ts`, `scoring.ts`, `workspace.ts`; hai module môn có `index.ts` riêng.
- **Chạy bộ / Đá cầu / Nấu ăn / Handmade:** cùng dùng `modules/activity-program/workspace.ts`; domain logic rẽ nhánh trong `modules/activity-program/program.ts`. Running gọi `running/results.ts`, Shuttle gọi `shuttle/results.ts`, Cooking/Handmade gọi `rubric/scoring.ts`.
- **Catalog:** `modules/registry.ts` có metadata môn, nhưng `main.ts` đang khai báo một catalog UI riêng và không import registry; đây là hai nguồn mô tả có nguy cơ lệch nhau.

## 3. Bảng liên kết theo layer

| Layer | Điểm vào / file tiêu biểu | Trách nhiệm | Trạng thái nhìn thấy từ source |
|---|---|---|---|
| Legacy UI | `topkey/index.html` | Hub hiện hữu, truy cập trực tiếp | Đang tồn tại; giữ nguyên |
| Legacy auth / navigation | `topkey/hub-auth-flow.js`, `hub-workspace-h240.js`, `hub-workspace-nav-h231.js` | Phiên, guard, điều hướng | Đang tồn tại; runtime riêng |
| Rewrite UI | `rewrite/src/main.ts` | Shell, dashboard, route query đăng ký, workspace | Có entrypoint |
| Module catalog | `rewrite/src/main.ts` dòng 25–33; `rewrite/src/modules/registry.ts` | Catalog UI và metadata môn | Hai khai báo riêng; registry chưa được main.ts import |
| Domain core | `rewrite/src/core/domain.ts`, `policy.ts`, `event-service.ts` | Event, Actor, quyền, validation | Có service/policy |
| Persistence | `firebase-client.ts`, `firebase-event-repository.ts`, `staging-config.ts` | Firebase Auth + RTDB staging | Có adapter; fail-closed khi thiếu config |
| Operations UI | `modules/competition-operations/workspace.ts` | QR, đăng ký, duyệt, lịch, trọng tài, live, finance UI | Có workspace; cần E2E xác minh từng hành động |
| Callable backend | `rewrite/functions/index.cjs` | Membership, registration, review, operations command | Có callable handlers |
| Reports | `modules/report-studio`, `core/report-data.ts`, `reports.ts` | Báo cáo và xuất | Có nhóm module |
| Security | `rewrite/database.rules.json`, `rewrite/security-tests/` | Quy tắc tenant staging và emulator tests | Có rules/test; không phải production rules |

## 4. Những ranh giới quan trọng

- **Legacy và rewrite là hai runtime riêng.** `rewrite/README.md` nói rõ rewrite không import legacy runtime/UI/scripts/state. Không vẽ mũi tên đồng bộ dữ liệu giữa hai hệ thống nếu chưa tìm thấy adapter thật.
- **Firebase Auth ≠ quyền dữ liệu.** Token/role ở client không thay thế RTDB Security Rules và kiểm tra membership ở callable.
- **Staging ≠ production.** Rewrite có fail-closed staging config. Không được thay root, deploy rules hoặc ghi dữ liệu production khi chưa có phê duyệt/migration plan.
- **Bảy môn không đồng nhất.** Bóng đá/bóng chuyền dùng team-sports core; cầu lông có tournament engine riêng; chạy bộ dùng thời gian; cooking/handmade cần rubric.
- **Vlog 2026 và direct-access** là vùng không chạm theo yêu cầu bảo toàn hiện có.

## 5. Khoảng trống cần kiểm chứng tiếp

1. Đồng bộ nguồn catalog: `main.ts` hard-code tên/description/icon bảy môn trong khi `modules/registry.ts` khai báo label/scoreKind/features riêng; chọn một nguồn chuẩn hoặc thêm test chống lệch.
2. Truy dấu đầy đủ schedule → court/slot collision → referee availability → live score → standings/bracket progression.
3. Xác minh rubric cooking/handmade có lưu điểm theo giám khảo, trọng số, tổng hợp và công bố kết quả.
4. Xác minh finance ledger, reconciliation, refund/adjustment và export từ dữ liệu bền vững.
5. Vẽ riêng từng screen-to-endpoint trace sau khi chạy Floorplan trên checkout/registration/live/finance surfaces.
6. Chạy Understand Anything để bổ sung graph file/function/call-site và domain flows; hiện chưa có `.ua/knowledge-graph.json` được xác nhận trong source branch.

## 6. Cách đọc sơ đồ

- Mũi tên liền: quan hệ gọi/import/đọc ghi có căn cứ trong source đã kiểm tra.
- Mũi tên nét đứt: ranh giới, quan hệ bảo toàn hoặc quan hệ chưa phải tích hợp runtime.
- Khối staging: chỉ dùng cho môi trường thử nghiệm được pin rõ ràng.
- Các trạng thái trong bảng mô tả sự hiện diện của source, không phải nghiệm thu end-to-end.
