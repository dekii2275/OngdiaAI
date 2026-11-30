# Giai đoạn 0 — Sửa nhanh hiệu năng & chèn lấn trên điện thoại — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Đưa dung lượng tải mỗi chương từ 5–25 MB xuống ≤ 2 MB, bỏ các lớp UI đè lên nhau trên điện thoại, và sẵn sàng deploy lên HTTPS.

**Architecture:**
- Giữ nguyên kiến trúc hiện tại (6 trang HTML, script IIFE cổ điển, `node:test`), chỉ thay tài nguyên và vá có trọng tâm.
- Ảnh được tạo lại bằng script Python (Pillow, đã có trên máy) thành WebP đúng kích thước. Ảnh gốc chuyển sang `art-source/`, không phục vụ cho người chơi.
- Điều khiển cảm ứng gom về một bộ `MobileControls`, hiện/ẩn theo "ngữ cảnh" màn chơi.
- Server thêm nén + ETag.
- Service worker đổi chiến lược cache.

**Tech Stack:** Node 22 (`node:http`, `node:zlib`, `node:test`), Python 3 + Pillow 10.2 + fontTools 4.44 + brotli, Chrome headless qua CDP (giống `tests/browser-smoke.cjs`).

**Spec:** [Docs/reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md](../../reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md) — mục 2, 3 và "Giai đoạn 0".

## Global Constraints

- **Không thêm dependency npm** trong giai đoạn này. Test dùng `node:test` và CDP thuần như repo đang làm.
- Mọi chuỗi giao diện và thông điệp test viết bằng tiếng Việt, theo phong cách các test hiện có.
- Ngân sách dung lượng:
  - Mỗi chương lần tải đầu ≤ **2 097 152 byte** (2 MB), đo ở 390×780.
  - Ảnh nền desktop ≤ **300 KB**.
  - Ảnh nền mobile (`-m.webp`) ≤ **120 KB**.
  - Sprite nhân vật ≤ **120 KB**.
  - Chân dung ≤ **40 KB**.
  - Bản đồ làng (`village-map.webp`) ≤ **450 KB**.
  - Font `.woff2` ≤ **60 KB** mỗi file.
- Cỡ chữ tối thiểu trong CSS: **12px**.
- Breakpoint "màn hẹp" cho biến thể ảnh mobile: `(max-width: 900px)`.
- 198 test hiện có phải tiếp tục pass. Test nào bị sửa có chủ đích phải nêu tên trong task tương ứng.
- `Docs/` bị `.gitignore`. File trong `Docs/` phải commit bằng `git add -f`.
- Commit theo dạng `feat(scope): ...` / `fix(scope): ...`, kết thúc bằng dòng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Ảnh có nền trong suốt** (sprite, chân dung) sau khi sang WebP phải giữ alpha, không bị viền đen hoặc trắng → test kiểm tra mode RGBA trong Task 1.
2. **Tên file tiếng Việt có dấu và dấu cách** (`map/background + nhà.png`) phải được đổi tên an toàn thành ASCII → test "không còn tham chiếu `map/`" trong Task 1.
3. **Người chơi đã cài service worker `v1`** phải nhận bản mới mà không cần xóa dữ liệu trình duyệt → test `activate` xóa cache cũ trong Task 6.
4. **Máy tính có màn hình cảm ứng** (laptop 2-in-1) dùng chuột vẫn không bị D-pad che → test `setContext` với `pointer: fine` trong Task 3.
5. **Client gửi `Accept-Encoding` rỗng hoặc lạ** vẫn phải nhận file không nén, đúng nội dung → test trong Task 5.

---

### Task 1: Pipeline ảnh WebP + ngân sách dung lượng

**Files:**
- Create: `tools/optimize_images.py`, `web/js/asset-path.js`, `tests/asset-budget.test.cjs`
- Move (`git mv`): mọi `web/assets/**/*.png` → `art-source/web-assets/**` (giữ cấu trúc). `map/background + nhà.png` giữ ở `map/` (ảnh gốc).
- Modify:
  - `web/js/characters.js:14-15` (đuôi `.webp`)
  - `web/js/chapter02.js:103` (`.png` → `.webp`, qua `AssetPath.bg`)
  - `web/js/chapter03.js:104`, `chapter04.js`, `chapter05.js` (dùng `AssetPath.bg`)
  - `web/styles.css`, `web/chapter02.css`, `chapter03–05.css` (url + override `-m.webp` trong `@media (max-width: 900px)`)
  - `web/chapter02–05.html` (thẻ `<img>` nhân vật)
  - `web/js/evacuation-map.js` (bản đồ)
  - `web/sau-con-mua.html`, `web/js/sau-con-mua-ui.js`
  - Mọi HTML: thêm `<script defer src="js/asset-path.js">` trước script chương.

**Interfaces:**
- Produces:
  - `window.AssetPath.bg(url: string): string`: trả `url` thay `.webp` bằng `-m.webp` khi `matchMedia('(max-width: 900px)').matches`, ngược lại trả nguyên `url`. Chạy được trong Node qua `module.exports`, không có `window.matchMedia` thì trả nguyên.
  - `window.AssetPath.prefetch(urls: string[]): void`: tải trước bằng `new Image()` trong `requestIdleCallback` (fallback `setTimeout(…, 1500)`), bỏ qua URL đã tải.
  - Quy ước tên: `X.webp` (desktop) và `X-m.webp` (mobile) cho mọi ảnh nền. Bản đồ làng: `web/assets/village-map.webp` + `village-map-m.webp`.

**Bảng kích thước đầu ra cho `optimize_images.py`:**

| Nhóm | Nguồn | Đầu ra | Chất lượng |
|---|---|---|---|
| Ảnh nền | `chapter02/*`, `classroom`, `hallway`, `chapter03–05/*`, `sau-con-mua/backgrounds/*`, `sau-con-mua/intro/*`, `sau-con-mua/cues/*` | rộng 1280 → `X.webp`; rộng 720 → `X-m.webp` | q=72 |
| Bản đồ làng | `map/background + nhà.png` | rộng 2048 → `village-map.webp`; rộng 1024 → `village-map-m.webp` | q=75 |
| Sprite | `characters/*/{idle,walk-1,walk-2,bear}`, `sau-con-mua/characters/*` | cao 480, giữ alpha | q=80 |
| Chân dung | `characters/*/portrait`, `sau-con-mua/portraits/*` | 256×256, giữ alpha | q=80 |

Script nhận `--src art-source/web-assets --map map --out web/assets`. Chạy lại nhiều lần cho cùng kết quả. Không phóng to ảnh nhỏ hơn kích thước đích.

- [ ] **Step 1: Viết test thất bại** `tests/asset-budget.test.cjs` gồm:
  - `test('Mọi ảnh được tham chiếu trong web/ là .webp và tồn tại')`:
    - Quét `web/**/*.{html,css,js}` bằng regex `assets\/[^'"\)\s]+\.(png|webp|jpg)`.
    - Bỏ qua chuỗi chứa `${`.
    - Assert đuôi `.webp` và file tồn tại.
  - `test('Ảnh nền mỗi cảnh chương 02–05 có đủ bản desktop và -m')`:
    - Với mỗi `Chapter0X.scenes[*].art` (require file `chapter0X-data.js`), assert tồn tại `web/assets/chapter0X/<art>.webp` và `<art>-m.webp`.
  - `test('Ảnh nằm trong ngân sách dung lượng')`: theo bảng Global Constraints. Phân nhóm theo đường dẫn: `/portrait` hoặc `/portraits/` → chân dung; `/characters/` → sprite; `village-map` → bản đồ; `-m.webp` → nền mobile; còn lại → nền desktop.
  - `test('Sprite và chân dung giữ kênh alpha')`: đọc header VP8X của WebP, assert bit alpha (byte 20, bit `0x10`) bật cho mọi file trong `characters/`, `portraits/`.
  - `test('Không còn tham chiếu tới thư mục map/ từ web')`: không file nào trong `web/` chứa `map/background` hoặc `../map/`.
  - `test('AssetPath.bg trả về biến thể -m trên màn hình hẹp')`:
    - `globalThis.matchMedia = () => ({ matches: true })` → `bg('assets/a.webp') === 'assets/a-m.webp'`.
    - `matches: false` → giữ nguyên.
- [ ] **Step 2: Chạy và xác nhận thất bại**
  - Run: `node --test tests/asset-budget.test.cjs`
  - Expected: FAIL (đuôi `.png`, thiếu `-m.webp`, thiếu `asset-path.js`).
- [ ] **Step 3: `git mv` ảnh PNG gốc sang `art-source/web-assets/`. Viết `tools/optimize_images.py` theo bảng trên rồi chạy.**
  - Run: `python tools/optimize_images.py --src art-source/web-assets --map map --out web/assets`
  - Expected: in ra bảng `file → kích thước KB`, không lỗi.
- [ ] **Step 4: Viết `web/js/asset-path.js`, cập nhật mọi tham chiếu ở danh sách Modify, thêm override `-m.webp` trong CSS.**
- [ ] **Step 5: Chạy test**
  - Run: `node --test tests/asset-budget.test.cjs && npm test`
  - Expected: PASS toàn bộ.
- [ ] **Step 6: Kiểm tra bằng mắt.**
  - Chạy `npm start`, mở 5 chương ở 390×780 và 1366×768.
  - Sprite không có viền, nền không vỡ khối, bản đồ Chương 1 phóng to vẫn đọc được chữ.
- [ ] **Step 7: Commit**
  - `git add tools/optimize_images.py web art-source tests/asset-budget.test.cjs`
  - `git commit -m "perf(assets): convert art to sized WebP with mobile variants"`

### Task 2: Chỉ tải nhân vật cần dùng + tải trước cảnh kế tiếp

**Files:**
- Modify: `web/js/characters.js`, `web/js/game.js:621-633`, `web/js/chapter02.js` (hàm render cảnh), `chapter03.js`, `chapter04.js`, `chapter05.js` (hàm render cảnh)
- Test: `tests/asset-budget.test.cjs` (thêm test)

**Interfaces:**
- Consumes: `AssetPath.bg`, `AssetPath.prefetch` (Task 1).
- Produces: `Characters.castFor(ids: string[]): Record<string, Character>`, trả tập con của `Characters.cast` theo khóa (`'boy'|'girl'|'teacher'|'chief'|'worker'`). Khóa không tồn tại thì bỏ qua.

- [ ] **Step 1: Viết test thất bại:**
  - `test('castFor chỉ trả nhân vật được yêu cầu')`: `Object.keys(castFor(['boy','girl','teacher']))` deepEqual `['boy','girl','teacher']`; `castFor(['nope'])` deepEqual `{}`.
  - `test('Chương 01 không nạp Bác Mạnh và Trưởng làng')`: source `game.js` chứa `castFor(['boy', 'girl', 'teacher'])`.
  - `test('Chương 02–05 tải trước ảnh cảnh liền kề')`: source mỗi `chapter0X.js` (X=2..5) chứa `AssetPath.prefetch(`.
- [ ] **Step 2:** Run `node --test tests/asset-budget.test.cjs`. Expected: FAIL 3 test mới.
- [ ] **Step 3: Implement.**
  - `castFor` trong `characters.js`.
  - `loadAssets()` của `game.js` dùng `castFor`.
  - Ở hàm render cảnh của Chương 2–5: gọi `AssetPath.prefetch(scene.links.map(id => AssetPath.bg(<url ảnh cảnh id>)))`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `perf(assets): load only chapter cast and prefetch linked scenes`

### Task 3: Một bộ điều khiển cảm ứng, hiện theo ngữ cảnh

**Files:**
- Modify:
  - `web/js/mobile-controls.js`
  - `web/index.html:92` (xóa `<nav id="touch-controls">`)
  - `web/js/game.js:793` (xóa binding `[data-move]`)
  - `web/chapter02.html` (xóa hàng nút `#touch` và `#interact` cũ)
  - `web/js/chapter02.js` (mount `MobileControls`, nối `InputAdapter.onActionChange` vào đúng hàm di chuyển/tương tác mà nút cũ đang gọi)
  - `web/js/game.js`, `chapter03.js`, `chapter04.js`, `chapter05.js` (gọi `setContext` ở các điểm chuyển trạng thái)
  - `web/chapter02.html` (thêm `input-adapter.js` nếu chưa có)
- Test: Create `tests/mobile-controls-context.test.cjs`. Sửa `tests/phase-2-touch-controls.test.cjs` nếu nó đang assert bộ nút cũ tồn tại; ghi rõ trong commit.

**Interfaces:**
- Produces:
  - `MobileControls.setContext(ctx: 'title'|'browse'|'explore'|'dialogue'|'modal'|'minigame'): void`. Root hiện **chỉ khi** `isTouchDevice()` đúng **và** `ctx` là `'explore'` hoặc `'minigame'`. Mọi trường hợp ẩn đều gọi `InputAdapter.resetAll()`.
  - `MobileControls.isTouchDevice(): boolean` = `matchMedia('(pointer: coarse)').matches`.
  - Ngữ cảnh mặc định sau `mount()` là `'title'` (ẩn).
- Điểm gọi `setContext` mỗi chương:

| Thời điểm | Chương 1 | Chương 2–5 |
|---|---|---|
| Đang ở màn chào | `'title'` | `'title'` |
| Đi lại tự do | `'explore'` | — |
| Chạm điểm nóng để đi cảnh | — | `'browse'` |
| Đang có hộp thoại | `'dialogue'` | `'dialogue'` |
| Đang mở panel/modal | `'modal'` | `'modal'` |
| Mini-game WASD (cầu tre, bùn, đá bước, dẫn đoàn) | — | `'minigame'` |

- [ ] **Step 1: Viết test thất bại** `tests/mobile-controls-context.test.cjs`, dùng mock document giống `phase-2-touch-controls.test.cjs`:
  - `test('Sau mount, bộ điều khiển ẩn ở màn chào')`: `root.hidden === true`.
  - `test('Hiện khi explore trên thiết bị cảm ứng')`: `matchMedia` trả `matches: true` cho `(pointer: coarse)` → `setContext('explore')` → `hidden === false`.
  - `test('Ẩn khi explore nếu dùng chuột')`: `matches: false` → `hidden === true`.
  - `test('Ẩn và reset input khi mở hộp thoại')`: spy `InputAdapter.resetAll` được gọi 1 lần; `hidden === true`.
  - `test('Không còn bộ nút cảm ứng cũ')`: `index.html` không chứa `id="touch-controls"`; `chapter02.html` không chứa `id="touch"`; `game.js` không chứa `[data-move]`.
  - `test('Mọi chương gọi setContext')`: source `game.js`, `chapter02–05.js` đều chứa `MobileControls.setContext('title')` và `MobileControls.setContext('modal')`.
- [ ] **Step 2:** Run `node --test tests/mobile-controls-context.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement theo Interfaces và bảng điểm gọi.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Ghi tên test cũ đã sửa (nếu có).
- [ ] **Step 5: Kiểm tra bằng mắt** ở 390×780 (giả lập touch) cho Chương 1 và 3:
  - Màn chào không còn D-pad.
  - Chương 1 khi đi lại có đúng 1 D-pad.
  - Chương 3 chỉ có D-pad ở đoạn bùn.
- [ ] **Step 6: Commit** `fix(mobile): single context-aware touch control set across chapters`

### Task 4: Bỏ banner xoay ngang, sửa tràn thanh tiêu đề, sàn cỡ chữ 12px

**Files:**
- Modify:
  - `web/js/mobile-viewport.js`: xóa `checkOrientation`, `showOrientationReminder`, `dismissOrientationReminder`, `isPortrait`, hằng `BANNER_DISMISSED_KEY` và các lời gọi.
  - `web/mobile-layout.css`: xóa block `.orientation-reminder-banner`.
  - `web/chapter02–05.html`: bọc chữ nút header trong `<span class="label">`, thêm icon 📻 🔊 🗣.
  - `web/chapter02–05.css`: `@media (max-width: 760px) { .header-controls .label { display: none } }`, nút header tối thiểu 44×44.
  - Mọi `web/*.css`: nâng `font-size` < 12px lên 12px (giữ letter-spacing).
- Test: Create `tests/css-floor.test.cjs`. Sửa `tests/phase-1-responsive-shell.test.cjs` dòng 19–105: banner **không** được tạo.

**Interfaces:**
- Produces: `MobileViewport` chỉ còn `init`, `getViewportHeight`, `updateViewportHeight`, `bindVisualViewport`, `bindInputs`, `adjustForKeyboard`.

- [ ] **Step 1: Viết test thất bại:**
  - `test('Không có font-size px nhỏ hơn 12 trong CSS')`: quét mọi `web/**/*.css` bằng regex `font-size:\s*(\d+(?:\.\d+)?)px`, assert mọi giá trị ≥ 12. Thông báo lỗi liệt kê `file:giá trị`.
  - `test('Không còn banner xoay ngang')`: `mobile-viewport.js` không chứa `orientation-reminder-banner`; `mobile-layout.css` không chứa `.orientation-reminder-banner`.
  - `test('Nút header Chương 02–05 có nhãn ẩn được trên màn hẹp')`: mỗi `chapter0X.html` chứa `class="label"` trong `.header-controls`.
  - Sửa test cũ phase-1 cho khớp hành vi mới (assert `getElementById('orientation-reminder-banner') === null` sau `init()` ở portrait).
- [ ] **Step 2:** Run `node --test tests/css-floor.test.cjs tests/phase-1-responsive-shell.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Kiểm tra bằng mắt** Chương 3 ở 390×780: header không tràn, không bị cắt chữ.
- [ ] **Step 6: Commit** `fix(mobile): remove orientation banner, compact headers, 12px type floor`

### Task 5: Server — nén, ETag/304, cache header, bỏ `/map/`, HOST, CORS

**Files:**
- Modify: `server.js`
- Test: Create `tests/server-delivery.test.cjs`

**Interfaces:**
- Produces:
  - Biến môi trường `HOST` (mặc định `'127.0.0.1'`) và `ALLOWED_ORIGIN` (mặc định rỗng, đọc lúc xử lý request).
  - `module.exports` thêm `serveStatic(req, res, filePath: string): void`, giữ `server`, `handleJsonPost`.
- Quy tắc:
  - ETag yếu `W/"<size>-<mtimeMs>"`. Khớp `If-None-Match` → 304, không body.
  - Nén các đuôi `.html .js .css .json .svg`:
    - `Accept-Encoding` có `br` → brotli.
    - Có `gzip` → gzip.
    - Còn lại (kể cả rỗng hoặc lạ) → không nén.
    - Luôn thêm `Vary: Accept-Encoding`.
  - `Cache-Control`: `.html` → `no-cache`; đuôi khác → `public, max-age=604800`.
  - Đường dẫn `/map/*` → 404 (xóa nhánh phục vụ `map/`).
  - Khi `ALLOWED_ORIGIN` có giá trị:
    - Mọi `/api/*` thêm `Access-Control-Allow-Origin: <giá trị>`.
    - `OPTIONS /api/*` → 204 với `Access-Control-Allow-Methods: POST, OPTIONS` và `Access-Control-Allow-Headers: Content-Type`.

- [ ] **Step 1: Viết test thất bại.** `server.listen(0)` trong `before`, `close` trong `after`.
  - `test('JS được nén gzip khi client hỗ trợ')`: header `accept-encoding: gzip` → `content-encoding === 'gzip'` và `zlib.gunzipSync(body)` bằng nội dung `web/js/game.js`.
  - `test('Ưu tiên brotli')`: `'br, gzip'` → `'br'`.
  - `test('Accept-Encoding lạ thì trả file không nén')`: `'compress'` → không có `content-encoding`, body bằng file gốc.
  - `test('ETag trả 304 khi không đổi')`: lần 1 lấy `etag`; lần 2 gửi `if-none-match` → status 304, body rỗng.
  - `test('Không phục vụ thư mục map/')`: `/map/background.png` → 404.
  - `test('Cache-Control đúng loại file')`: `/web/index.html` → `no-cache`; `/web/assets/chapter03/crack_zone.webp` → `public, max-age=604800`.
  - `test('CORS preflight cho API khi có ALLOWED_ORIGIN')`: đặt `process.env.ALLOWED_ORIGIN='https://example.test'` → `OPTIONS /api/radio/chat` → 204 và header allow-origin đúng.
- [ ] **Step 2:** Run `node --test tests/server-delivery.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement theo quy tắc.** Đọc file bằng `fs.stat` + `fs.readFile`. Nén bằng `zlib.brotliCompressSync` / `gzipSync` (file nhỏ nên chấp nhận đồng bộ).
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `perf(server): compression, etag, cache headers, cors and host config`

### Task 6: Service worker — phiên bản hóa và chiến lược theo loại tài nguyên

**Files:**
- Modify: `web/service-worker.js`
- Test: Create `tests/service-worker-strategy.test.cjs`. Sửa `tests/phase-4-pwa-offline.test.cjs` nếu đang assert chuỗi `ongdia-shell-v1`.

**Interfaces:**
- Produces (export qua `module.exports` khi chạy trong Node; chỉ gắn `self.addEventListener` khi `typeof self !== 'undefined' && self.addEventListener`):
  - `VERSION: string`, định dạng `YYYY.M.N` (khởi đầu `'2026.12.0'`). **Bắt buộc tăng mỗi lần phát hành thay đổi trong `web/`**. Ghi quy tắc này vào README.
  - `strategyFor(url: string, method: string, accept: string): 'bypass'|'network-first'|'stale-while-revalidate'`:
    - `method !== 'GET'` hoặc pathname chứa `/api/` → `'bypass'`.
    - `accept` chứa `text/html` hoặc pathname kết thúc `.html` hoặc `/` → `'network-first'`.
    - Còn lại → `'stale-while-revalidate'`.
  - `trimCache(cache: {keys(): Promise<Request[]>, delete(req): Promise<boolean>}, maxEntries = 150): Promise<void>`: xóa các key cũ nhất (đầu danh sách) đến khi còn `maxEntries`.
  - Tên cache: `ongdia-shell-${VERSION}`, `ongdia-assets-${VERSION}`. `activate` xóa mọi cache bắt đầu bằng `ongdia-` mà không phải hai tên trên.
  - `network-first` khi mất mạng → bản cache của chính URL; không có thì `./index.html`.
  - App shell bổ sung `chapter02–05.js`, `chapter0X-data.js`, `chapter0X-puzzles.js`, `chapter02–05.css`, `radio-ai.js`, `asset-path.js`.
  - **Không** liệt kê file chưa tồn tại: `cache.addAll` thất bại toàn bộ nếu thiếu một file. Task 7 tự thêm `.woff2` và bỏ `.ttf`; Task 8 tự thêm `fx-quality.js`, mỗi task tăng `VERSION`.
  - Thêm test `test('Mọi file trong app shell tồn tại trên đĩa')` (resolve tương đối từ `web/`). Test này phải xanh ở mọi task sau.

- [ ] **Step 1: Viết test thất bại:**
  - `test('strategyFor phân loại đúng')`, dạng bảng:
    - `('/api/radio/chat','POST','*/*')` → `bypass`
    - `('/web/chapter03.html','GET','text/html')` → `network-first`
    - `('/web/','GET','text/html')` → `network-first`
    - `('/web/assets/chapter03/crack_zone.webp','GET','image/webp')` → `stale-while-revalidate`
    - `('/web/js/game.js','GET','*/*')` → `stale-while-revalidate`
  - `test('trimCache giữ 150 mục mới nhất')`: fake cache 200 key `k0..k199` → còn `k50..k199`.
  - `test('activate xóa cache phiên bản cũ')`:
    - Chạy file trong `vm` với `self` giả (lưu listener), `caches.keys()` trả `['ongdia-shell-v1','ongdia-chapters-v1','ongdia-shell-<VERSION>','other-app']`.
    - Gọi listener `activate` → `caches.delete` được gọi đúng cho `ongdia-shell-v1`, `ongdia-chapters-v1`. **Không** gọi cho `other-app`.
  - `test('Mọi file trong app shell tồn tại trên đĩa')`.
- [ ] **Step 2:** Run `node --test tests/service-worker-strategy.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `fix(pwa): versioned caches, network-first html, bounded asset cache`

### Task 7: Font WOFF2 cắt theo bộ ký tự tiếng Việt

**Files:**
- Create: `tools/optimize_fonts.py`, `tests/fonts.test.cjs`
- Move (`git mv`): `web/assets/fonts/*.ttf` → `art-source/fonts/`
- Modify: `web/typography.css`, thẻ `<link rel="preload">` font trong 6 file HTML, `web/service-worker.js` (app shell: `.ttf` → `.woff2`, tăng `VERSION`)

**Interfaces:**
- Produces: `web/assets/fonts/BeVietnamPro-Regular.woff2`, `BeVietnamPro-SemiBold.woff2`, `Lora-Variable.woff2`.
- Dải unicode cho `pyftsubset`:
  `U+0000-00FF,U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB,U+2000-206F,U+2190-21FF`
- Tùy chọn: `--flavor=woff2 --layout-features='*'`.

- [ ] **Step 1: Viết test thất bại:**
  - `test('typography.css chỉ dùng woff2 và font-display: swap')`
  - `test('Mỗi file woff2 ≤ 60 KB')`
  - `test('Preload font dùng type font/woff2')`: cả 6 HTML.
  - `test('App shell của service worker dùng woff2, không còn .ttf')`.
  - `test('Font giữ đủ ký tự tiếng Việt')`: dùng `python -c` qua `child_process.execFileSync` với fontTools, đọc cmap, assert có `ạ ằ ẫ ệ ố ữ ỹ đ Đ ơ ư`.
- [ ] **Step 2:** Run `node --test tests/fonts.test.cjs`. Expected: FAIL.
- [ ] **Step 3:** Viết và chạy `python tools/optimize_fonts.py --src art-source/fonts --out web/assets/fonts`. Cập nhật CSS và preload.
- [ ] **Step 4:** Run `npm test`. Expected: PASS. Mở Chương 1 kiểm tra dấu tiếng Việt hiển thị đúng.
- [ ] **Step 5: Commit** `perf(fonts): subset Vietnamese woff2 with swap`

### Task 8: Cờ chất lượng hiệu ứng + giảm vòng animation

**Files:**
- Create: `web/js/fx-quality.js`, `tests/fx-quality.test.cjs`
- Modify:
  - Vòng mưa trong `web/js/game.js`, `chapter02.js`, `chapter03.js:~880-905`, `chapter04.js`, `chapter05.js`
  - Hàm screen shake ở Chương 3–5
  - Hàm mở/đóng modal ở 5 chương
  - 6 HTML: thêm script `fx-quality.js`
  - `web/service-worker.js`: thêm `./js/fx-quality.js` vào app shell, tăng `VERSION`

**Interfaces:**
- Produces `window.FxQuality`:
  - `level(): 'low'|'high'`:
    - Ưu tiên `localStorage['ongdia.fx']` (`'low'|'high'`).
    - Nếu không có: `'low'` khi `navigator.deviceMemory <= 3` hoặc `matchMedia('(prefers-reduced-motion: reduce)').matches`.
    - Còn lại `'high'`. Lỗi `localStorage` thì bỏ qua.
  - `setPaused(paused: boolean): void`
  - `rainDensity(): number`: `0` khi đang pause; `0.3` khi `low`; `1` khi `high`.
  - `allowShake(): boolean` = `level() === 'high'`.
- Hành vi vòng mưa:
  - Số giọt = `Math.round(baseCount * rainDensity())`.
  - Khi `rainDensity() === 0`: xóa canvas, ngừng `requestAnimationFrame`, kiểm tra lại bằng `setTimeout(…, 500)`.
- Mở modal → `setPaused(true)`; đóng → `setPaused(false)`.

- [ ] **Step 1: Viết test thất bại:**
  - `test('level ưu tiên lựa chọn đã lưu')`
  - `test('Máy ≤3GB RAM là low')`
  - `test('prefers-reduced-motion là low')`
  - `test('rainDensity theo trạng thái')`: high=1, low=0.3, paused=0.
  - `test('Mọi chương dùng FxQuality cho mưa và rung')`: source 5 file chứa `FxQuality.rainDensity()`; Chương 3–5 chứa `FxQuality.allowShake()`.
- [ ] **Step 2:** Run `node --test tests/fx-quality.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `perf(fx): quality flag, pause rain under modals, skip shake on low-end`

### Task 9: Helper CDP dùng chung + test ngân sách tải trong trình duyệt

**Files:**
- Create: `tests/helpers/cdp.cjs`, `tests/budget-browser.cjs`
- Modify: `package.json` (script `"test:budget": "node tests/budget-browser.cjs"`)

**Interfaces:**
- Produces (Giai đoạn 1 dùng lại):
  - `launchChrome({ port = 9338 } = {}): Promise<{ send(method: string, params?: object): Promise<any>, on(event: string, cb: (params) => void): void, close(): Promise<void> }>`
  - Tách từ logic khởi động trong `tests/browser-smoke.cjs`: profile tạm trong `tmp/`, `--headless=new`, `CHROME_PATH`.
  - `startServer(): Promise<{ url: string, close(): Promise<void> }>`: chạy `server` từ `server.js` trên cổng 0.
- Quy trình đo của `budget-browser.cjs` cho mỗi trang (`index.html`, `chapter02–05.html`, `sau-con-mua.html`):
  1. `Network.enable`, `Network.clearBrowserCache`, `Network.setCacheDisabled {true}`.
  2. `Emulation.setDeviceMetricsOverride {width:390,height:780,deviceScaleFactor:2,mobile:true}`, `Emulation.setTouchEmulationEnabled {enabled:true}`.
  3. Navigate, chờ `Page.loadEventFired` + 3 s.
  4. Bấm `#start`, chờ 3 s.
  5. Cộng `encodedDataLength` từ `Network.loadingFinished`.
  6. In bảng; exit code 1 nếu trang nào vượt 2 097 152 byte.

- [ ] **Step 1:** Viết `cdp.cjs` + `budget-browser.cjs`. Chạy trên nhánh **trước** Task 1 (hoặc `git stash`) để xác nhận script bắt được vượt ngân sách.
  - Run: `npm run test:budget`
  - Expected: FAIL, Chương 1 khoảng 24 MB.
- [ ] **Step 2:** Chạy trên code đã qua Task 1–8. Run `npm run test:budget`. Expected: PASS, mọi trang ≤ 2 MB. Dán bảng kết quả vào commit message.
- [ ] **Step 3: Commit** `test(perf): browser transfer budget per chapter`

### Task 10: Cấu hình API base + chuẩn bị deploy HTTPS

> ⚠ **Cần bạn quyết định trước khi làm:** nơi host và tài khoản.
>
> Đề xuất:
> - **Cloudflare Pages** cho phần tĩnh: miễn phí, có CDN, nén tự động.
> - **Render** (hoặc Railway) cho API Node.
> - Gói miễn phí của Render "ngủ" sau 15 phút, khởi động lại 30–60 giây; offline-fallback sẽ che phần này. Muốn API luôn sẵn sàng thì cần gói trả phí.
>
> Bạn tự tạo tài khoản và nhập `GEMINI_API_KEY` trên dashboard.

**Files:**
- Create: `web/js/api-config.js`, `tests/api-config.test.cjs`, `Docs/deploy.md`
- Modify:
  - Mọi `fetch('/api/…')`: `chapter02.js:507,597,851`, `chapter03.js:303,406,736`, `chapter04.js:266,375,859`, `chapter05.js:570` và các chỗ khác trong `chapter05.js`, `radio-ai.js`, `sau-con-mua-*.js`
  - 6 HTML: thêm script `api-config.js` đầu tiên

**Interfaces:**
- Produces:
  - `window.OngdiaApi.base: string`: hằng trong file, mặc định `''` (cùng origin). Sửa khi deploy.
  - `window.OngdiaApi.url(path: string): string`: nối `base` và `path`, không nhân đôi `/`.

- [ ] **Step 1: Viết test thất bại:**
  - `test('url nối base và path đúng')`:
    - base `''` → `'/api/x'`.
    - base `'https://a.test/'` + `'/api/x'` → `'https://a.test/api/x'`.
  - `test('Không còn fetch tới đường dẫn /api tuyệt đối')`: không file nào trong `web/js` khớp `fetch\(\s*['"\`]\/api`.
- [ ] **Step 2:** Run `node --test tests/api-config.test.cjs`. Expected: FAIL.
- [ ] **Step 3:** Implement và thay toàn bộ lời gọi.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Viết `Docs/deploy.md`:**
  - Pages: thư mục xuất bản `web`, không cần build command.
  - Render: start command `node server.js`; env `HOST=0.0.0.0`, `GEMINI_API_KEY`, `ALLOWED_ORIGIN=https://<tên-dự-án>.pages.dev`.
  - Sửa `OngdiaApi.base`; tăng `VERSION` trong service worker.
- [ ] **Step 6: Commit** (`git add -f Docs/deploy.md`) `feat(deploy): configurable api base and deploy guide`
- [ ] **Step 7 (sau khi bạn deploy): Kiểm tra trên bản đã deploy.**
  - Lighthouse mobile từng chương, ghi điểm Performance (mục tiêu ≥ 85).
  - Thử trên 1 Android tầm thấp + 1 iPhone: tải lần đầu, tắt mạng rồi chơi tiếp, bộ đàm AI khi mất mạng dùng fallback.

---

**Ước lượng:** 2–3 ngày làm việc. Task 1, 3, 5 tác động lớn nhất. Task 10 phụ thuộc quyết định hosting của bạn.
