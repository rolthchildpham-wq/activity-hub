#!/usr/bin/env python3
"""Generate a deterministic Understand-Anything-style knowledge pack for TOPKEY V12."""
import collections, json, os, re, shutil, zipfile
from pathlib import Path, PurePosixPath

ARCHIVE = Path("TOPKEY-Activity-Hub-c79049c-VN-Clean-v12.zip")
DIST = Path("dist")
WORK = Path(".ua-work")
CODE_EXT = {".js",".mjs",".cjs",".ts",".tsx",".jsx",".html",".css",".json",".yml",".yaml",".rules"}
SKIP_PARTS = {"node_modules",".git",".firebase","dist","coverage",".cache"}

def safe_extract(zf, root):
    for info in zf.infolist():
        p = PurePosixPath(info.filename)
        if p.is_absolute() or ".." in p.parts:
            raise RuntimeError("Unsafe archive path: " + info.filename)
        target = root.joinpath(*p.parts)
        if info.is_dir():
            target.mkdir(parents=True, exist_ok=True)
        else:
            target.parent.mkdir(parents=True, exist_ok=True)
            with zf.open(info) as src, target.open("wb") as dst:
                shutil.copyfileobj(src, dst)

def layer_for(path):
    p = path.lower()
    rules = [
        ("Hub / Navigation", ("hub","index","navigation","shell","route")),
        ("Authentication / Authorization", ("auth","login","session","role","permission","identity")),
        ("Firebase / Data", ("firebase","database","firestore","storage","rules","config")),
        ("Sport Operations", ("sport","badminton","football","volleyball","basketball","vlog")),
        ("Tournament / Scheduling", ("tournament","match","schedule","score","ranking","standings","referee","court")),
        ("UI / Styles / Assets", (".css","component","theme","style","icon","asset")),
        ("CI/CD / Quality", (".github","workflow","test","spec","audit","script")),
    ]
    for label, keys in rules:
        if any(k in p for k in keys): return label
    return "Shared / Utilities"

def module_for(path):
    parts = Path(path).parts
    return "/".join(parts[:2]) if len(parts) > 1 else (parts[0] if parts else ".")

def read_text(path):
    try:
        if path.stat().st_size > 2_000_000: return ""
        return path.read_text("utf-8")
    except (UnicodeDecodeError, OSError):
        return ""

def relpath(path, root):
    return path.relative_to(root).as_posix()

def resolve_local(src_file, raw, all_paths):
    raw = raw.split("#",1)[0].split("?",1)[0].strip()
    if not raw or raw.startswith(("http://","https://","//","data:","mailto:","javascript:","#")):
        return None
    base = PurePosixPath(src_file).parent / raw
    norm = PurePosixPath(os.path.normpath(str(base)))
    candidates = [norm.as_posix()]
    if not norm.suffix:
        candidates += [norm.as_posix()+e for e in (".js",".mjs",".css",".json",".html")]
        candidates += [(norm / "index.html").as_posix()]
    return next((c for c in candidates if c in all_paths), None)

def main():
    if not ARCHIVE.exists(): raise SystemExit("Missing V12 archive: " + str(ARCHIVE))
    shutil.rmtree(WORK, ignore_errors=True); WORK.mkdir()
    with zipfile.ZipFile(ARCHIVE) as zf: safe_extract(zf, WORK)
    roots = [p for p in WORK.iterdir() if p.is_dir()]
    root = roots[0] if len(roots)==1 else WORK
    files = [p for p in root.rglob("*") if p.is_file() and not any(x in SKIP_PARTS for x in p.parts)]
    all_paths = {relpath(p,root) for p in files}
    nodes, edges = [], []
    ext_counts = collections.Counter(); layer_counts = collections.Counter(); folder_counts = collections.Counter()
    code_files, large_files = [], []; symbols_by_file = {}; text_by_file = {}
    for p in files:
        rp = relpath(p,root); ext = p.suffix.lower() or "[no extension]"
        ext_counts[ext] += 1; folder_counts[module_for(rp)] += 1
        layer = layer_for(rp); layer_counts[layer] += 1; size = p.stat().st_size
        if size > 200_000: large_files.append({"path":rp,"bytes":size})
        nodes.append({"id":"file:"+rp,"type":"file","label":p.name,"path":rp,"layer":layer,"module":module_for(rp),"bytes":size})
        if ext in CODE_EXT: code_files.append(rp)
        text = read_text(p); text_by_file[rp] = text; syms = []
        if ext in {".js",".mjs",".cjs",".ts",".tsx",".jsx"}:
            patterns = [
                (r"^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)", "function"),
                (r"^\s*(?:export\s+)?class\s+([A-Za-z_$][\w$]*)", "class"),
                (r"^\s*(?:export\s+)?(?:const|let|var)\s+([A-Za-z_$][\w$]*)\s*=", "binding"),
            ]
            for line_no,line in enumerate(text.splitlines(),1):
                for pat,typ in patterns:
                    m=re.search(pat,line)
                    if m:
                        syms.append({"name":m.group(1),"kind":typ,"line":line_no}); break
        elif ext == ".html":
            for line_no,line in enumerate(text.splitlines(),1):
                for name in re.findall(r"\bid=[\"']([^\"']+)",line):
                    syms.append({"name":"#"+name,"kind":"dom-id","line":line_no})
        symbols_by_file[rp] = syms
        for s in syms:
            sid="symbol:"+rp+"#"+s["name"]
            nodes.append({"id":sid,"type":"symbol","label":s["name"],"kind":s["kind"],"path":rp,"line":s["line"],"layer":layer})
            edges.append({"source":"file:"+rp,"target":sid,"type":"declares"})
    import_re = re.compile(r"""(?:from\s*|import\s*\(|require\s*\()\s*['"]([^'"]+)['"]""")
    for rp,text in text_by_file.items():
        if not text: continue
        refs=[]; ext=Path(rp).suffix.lower()
        if ext in {".js",".mjs",".cjs",".ts",".tsx",".jsx"}: refs += import_re.findall(text)
        elif ext == ".html":
            refs += re.findall(r"<script[^>]+src=[\"']([^\"']+)",text,re.I)
            refs += re.findall(r"<link[^>]+href=[\"']([^\"']+)",text,re.I)
            refs += re.findall(r"<iframe[^>]+src=[\"']([^\"']+)",text,re.I)
        elif ext == ".css":
            refs += re.findall(r"@import\s+(?:url\()?['\"]?([^'\"\)\s;]+)",text,re.I)
        seen=set()
        for ref in refs:
            target=resolve_local(rp,ref,all_paths)
            if target and target != rp and target not in seen:
                seen.add(target); edges.append({"source":"file:"+rp,"target":"file:"+target,"type":"depends_on","evidence":ref})
    def select(patterns):
        return sorted(p for p in all_paths if any(re.search(x,p,re.I) for x in patterns))
    domains = [
      {"id":"hub-entry","name":"Hub entry & sport navigation","files":select([r"(^|/)index\.html$",r"hub.*\.(js|ts)$",r"navigation|router|release-runtime|release-coordinator"])},
      {"id":"auth","name":"Authentication, sessions & permissions","files":select([r"auth|login|session|role|permission|identity|firebase.*config"])},
      {"id":"firebase-data","name":"Firebase configuration & data access","files":select([r"firebase|database|firestore|storage|\.rules$"])},
      {"id":"sport-modules","name":"Sport modules & adapters","files":select([r"sports/|badminton|football|volleyball|basketball|diy-vlog"])},
      {"id":"competition-ops","name":"Tournament, match, schedule & scoreboard operations","files":select([r"tournament|match|schedule|score|ranking|standings|referee|court"])},
      {"id":"delivery-quality","name":"CI/CD, tests & release controls","files":select([r"^\.github/|workflow|test|spec|audit|scripts/"])},
    ]
    markers=[]
    for rp,text in text_by_file.items():
        if not text: continue
        for label,pat in [
          ("HTML injection sink",r"\.innerHTML\s*="),("DOM replacement sink",r"\.outerHTML\s*="),
          ("dynamic code execution",r"\beval\s*\(|new\s+Function\s*\("),
          ("browser storage/session state",r"\blocalStorage\b|\bsessionStorage\b"),
          ("Firebase auth/session integration",r"onAuthStateChanged|signInWith|firebase\.auth"),
          ("Firebase rules/config reference",r"databaseURL|firebasestorage|\.rules"),
        ]:
            if re.search(pat,text): markers.append({"path":rp,"marker":label,"review_required":True})
    graph={"schema":"topkey-understand-anything-graph/v1","project":"TOPKEY Activity Hub V12","language":"vi","source_archive":ARCHIVE.name,
      "methodology":{"inspiration":"Egonex-AI/Understand-Anything README.vi-VN.md","structural":"deterministic file/symbol/dependency extraction","semantic":"path- and symbol-grounded domain grouping; requires human validation","note":"Không tự nhận là output nguyên bản của plugin hoặc tương thích dashboard chính thức."},
      "stats":{"files":len(files),"code_files":len(code_files),"nodes":len(nodes),"edges":len(edges),"symbols":sum(map(len,symbols_by_file.values()))},
      "nodes":nodes,"edges":edges,"domains":domains,"review_markers":markers}
    DIST.mkdir(exist_ok=True)
    (DIST/"knowledge-graph.json").write_text(json.dumps(graph,ensure_ascii=False,indent=2),encoding="utf-8")
    (DIST/"domain-map.json").write_text(json.dumps(domains,ensure_ascii=False,indent=2),encoding="utf-8")
    (DIST/"config.json").write_text(json.dumps({"language":"vi","project":"TOPKEY Activity Hub V12","source_archive":ARCHIVE.name,"generated_by":"scripts/understand_anything_v12.py"},ensure_ascii=False,indent=2),encoding="utf-8")
    def table(counter,n=30): return "\n".join("| "+str(k)+" | "+str(v)+" |" for k,v in counter.most_common(n))
    domain_text = "\n".join("### "+d["name"]+"\n"+("\n".join("- "+f for f in d["files"][:35]) if d["files"] else "- Chưa tìm thấy file khớp theo tên/đường dẫn.") for d in domains)
    report = f"""# BÁO CÁO HIỂU CODEBASE — TOPKEY ACTIVITY HUB V12

> Phương pháp tham chiếu: [Understand Anything — README tiếng Việt](https://github.com/rolthchildpham-wq/Understand-Anything_-coding/blob/main/READMEs/README.vi-VN.md). Báo cáo này là phân tích tĩnh tái lập được từ archive V12; không giả mạo kết quả LLM hay dashboard của plugin gốc.

## 1. Phạm vi và kết quả

- Nguồn: {ARCHIVE.name}
- Tổng file: **{len(files)}**
- File mã/cấu hình được rà: **{len(code_files)}**
- Nút đồ thị: **{len(nodes)}**; cạnh: **{len(edges)}**
- Hàm/lớp/binding/DOM id nhận diện: **{sum(map(len,symbols_by_file.values()))}**
- Ngôn ngữ báo cáo: Tiếng Việt
- Không sửa logic sản phẩm, Firebase schema, Auth, Rules hoặc dữ liệu; chỉ bổ sung .ua/ và tài liệu.

## 2. Bản đồ lớp kiến trúc

| Lớp | Số file |
|---|---:|
{table(layer_counts)}

## 3. Cấu trúc module

| Module / thư mục cấp 2 | Số file |
|---|---:|
{table(folder_counts)}

## 4. Loại file

| Phần mở rộng | Số file |
|---|---:|
{table(ext_counts)}

## 5. Miền nghiệp vụ và luồng cần theo dõi

{domain_text}

## 6. Hành trình hướng dẫn đề xuất

1. Entry → Hub: đọc HTML entry, script khởi tạo, release runtime/coordinator và handler chọn môn.
2. Sport selection → Auth: lần theo event handler, state môn đang chọn, session và nhánh phân quyền.
3. Auth → Workspace: theo dõi điểm chuyển từ đăng nhập sang workspace của môn.
4. Badminton operations: đọc adapter/màn hình cầu lông, model trận, lịch, điểm số, BXH và trọng tài.
5. Firebase data: xác định config, đường dẫn đọc/ghi, listener, Rules và quyền.
6. Release & CI: đọc workflow deploy, build root, cache tag, release manifest và test gate.

## 7. Phân tích phụ thuộc và vùng ảnh hưởng

- Cạnh depends_on được trích từ import/require, script/link/iframe HTML và CSS @import.
- Cạnh declares nối file với symbol nhận diện được.
- Khi sửa file, truy vấn ngược các file phụ thuộc và kiểm tra các luồng nghiệp vụ liên quan trước khi merge.
- File lớn hơn 200 KB: {len(large_files)}; xem large-files.json.

## 8. Điểm cần review bảo mật / ổn định

Các marker dưới đây chỉ là vị trí cần review, không tự động kết luận có lỗ hổng.

| Marker | Số vị trí |
|---|---:|
{table(collections.Counter(x["marker"] for x in markers))}

Xem review-markers.json. Ưu tiên xác minh DOM sink có nhận dữ liệu không tin cậy không; Firebase Rules có enforce quyền phía server không; auth state có được kiểm tra trước thao tác ghi không; local/session storage có chứa token hoặc dữ liệu nhạy cảm không.

## 9. Invariants phải giữ khi sửa V12

- Không đổi Firebase project/config, root/path dữ liệu, schema, Rules, Storage hoặc auth provider nếu chưa có bằng chứng, phương án tương thích, rollback và phê duyệt.
- Không làm mất session/role/permission, tournament IDs, match IDs hoặc business records.
- Không thay sport adapter bằng logic riêng rẽ làm lệch luồng Hub thống nhất.
- Không sửa hàng loạt chỉ dựa vào tên file; xác nhận call-site, data contract và tests.
- Theo ECC: impact analysis → test trước/sau → security review → code review → bằng chứng.

## 10. Giới hạn phân tích

Phân tích cấu trúc deterministic dựa trên nội dung archive. Nhận diện symbol/import dùng bộ trích xuất nhẹ, không phải Tree-sitter đầy đủ; cạnh gọi hàm động, runtime reflection và quan hệ ngữ nghĩa không thể suy ra chắc chắn. Domain map được nhóm từ đường dẫn/tên file và phải đối chiếu bằng kiểm thử thực tế. Chrome end-to-end không được tuyên bố PASS nếu không có Chrome DevTools MCP evidence.

## 11. Tệp đi kèm

- .ua/knowledge-graph.json — đồ thị file, symbol, dependency và domain.
- .ua/domain-map.json — nhóm miền nghiệp vụ.
- .ua/config.json — cấu hình ngôn ngữ/phạm vi.
- docs/UNDERSTAND_ANYTHING_V12.vi.md — báo cáo này.
- docs/UNDERSTAND_ANYTHING_V12_TOURS.vi.md — guided tours.
- .ua/review-markers.json, .ua/large-files.json — danh sách review.
"""
    (DIST/"UNDERSTAND_ANYTHING_V12.vi.md").write_text(report,encoding="utf-8")
    tours = "# HÀNH TRÌNH ĐỌC CODE — TOPKEY V12\n\n" + "\n".join(
        "## "+str(i)+". "+d["name"]+"\n"+("\n".join("- "+p for p in d["files"][:45]) if d["files"] else "- Chưa xác định file theo tên/đường dẫn.")+"\n"
        for i,d in enumerate(domains,1))
    (DIST/"UNDERSTAND_ANYTHING_V12_TOURS.vi.md").write_text(tours,encoding="utf-8")
    (DIST/"review-markers.json").write_text(json.dumps(markers,ensure_ascii=False,indent=2),encoding="utf-8")
    (DIST/"large-files.json").write_text(json.dumps(sorted(large_files,key=lambda x:-x["bytes"]),ensure_ascii=False,indent=2),encoding="utf-8")
    package_root = DIST/"package"; shutil.rmtree(package_root,ignore_errors=True); shutil.copytree(root,package_root)
    ua=package_root/".ua"; ua.mkdir(exist_ok=True)
    for name in ("knowledge-graph.json","domain-map.json","config.json","review-markers.json","large-files.json"):
        shutil.copy2(DIST/name,ua/name)
    docs=package_root/"docs"; docs.mkdir(exist_ok=True)
    shutil.copy2(DIST/"UNDERSTAND_ANYTHING_V12.vi.md",docs/"UNDERSTAND_ANYTHING_V12.vi.md")
    shutil.copy2(DIST/"UNDERSTAND_ANYTHING_V12_TOURS.vi.md",docs/"UNDERSTAND_ANYTHING_V12_TOURS.vi.md")
    package = DIST/"TOPKEY-Activity-Hub-V12-Understand-Anything-Full.zip"
    with zipfile.ZipFile(package,"w",zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        for p in package_root.rglob("*"):
            if p.is_file(): z.write(p,p.relative_to(package_root).as_posix())
    print(json.dumps({"files":len(files),"code_files":len(code_files),"nodes":len(nodes),"edges":len(edges),"symbols":sum(map(len,symbols_by_file.values())),"package":str(package),"package_bytes":package.stat().st_size},ensure_ascii=False))
if __name__=="__main__": main()
