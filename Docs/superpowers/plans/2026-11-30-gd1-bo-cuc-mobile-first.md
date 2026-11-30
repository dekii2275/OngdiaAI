# Giai đoạn 1 — Bố cục mobile-first (cảnh + bảng tương tác) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Không còn phần tử tương tác nào chồng lên nhau, tràn ngang hay chữ < 12px ở 5 kích thước màn hình chuẩn, cho cả 5 chương và 3 trạng thái (màn chào, đang chơi, mở câu đố). Lỗi chèn lấn được kiểm tra tự động để không quay lại.

**Architecture:**
- Thay mô hình "mọi thứ đè lên ảnh nền" bằng lưới 3 vùng `header / scene / console`:
  - Điện thoại dọc: cảnh ở trên, console (nhiệm vụ, hội thoại, danh sách việc có thể làm, D-pad) ở dưới, không chồng lên cảnh.
  - Điện thoại ngang: cảnh bên trái, console bên phải.
  - Desktop lớn (≥1025px rộng và ≥700px cao): giữ giao diện hội thoại đè đáy cảnh như hiện nay.
- CSS dùng chung qua `web/css/tokens.css` + `web/css/shell.css`. File CSS từng chương chỉ còn phần riêng (ảnh, màu, hiệu ứng).
- Kiểm tra bố cục bằng script CDP chạy trong Chrome headless (không thêm dependency).

**Tech Stack:** HTML/CSS (Grid, `clamp()`, container query không bắt buộc), JS IIFE hiện có, Chrome headless qua `tests/helpers/cdp.cjs` (tạo ở Giai đoạn 0, Task 9).

**Spec:** [Docs/reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md](../../reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md) — mục 2 và "Giai đoạn 1".

**Phụ thuộc:** Giai đoạn 0 đã merge (`MobileControls.setContext`, `AssetPath`, `FxQuality`, `tests/helpers/cdp.cjs`).

## Global Constraints

- 5 viewport chuẩn: **360×640, 390×844, 844×390, 768×1024, 1366×768**.
- Breakpoint (chỉ dùng đúng các mốc này):

| Tên | Điều kiện |
|---|---|
| `sm` | `(max-width: 600px)` |
| `md` | `(min-width: 601px) and (max-width: 1024px)` |
| `lg` | `(min-width: 1025px)` |
| `phone-landscape` | `(orientation: landscape) and (max-height: 500px)` |

- Chạm tối thiểu **44×44 px** cho `button` và điểm nóng trên `sm`, `md`, `phone-landscape`.
- Cỡ chữ hiển thị (computed) ≥ **12px** ở mọi viewport.
- Không dùng `!important` trong `tokens.css`, `shell.css`, `spot-ui.css`. Khi một chương chuyển sang shell mới, xóa các `!important` liên quan trong `mobile-layout.css`.
- Không thêm dependency npm.
- Giữ nguyên bản sắc hình ảnh desktop (màu, font, chất liệu khung) ở `lg`.
- `Docs/` cần `git add -f`. Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Bàn phím ảo mở khi gõ vào bộ đàm/khảo hạch** trên điện thoại dọc: ô nhập và nút gửi vẫn nhìn thấy, console không đẩy cảnh ra ngoài → audit trạng thái `modal` có focus textarea (Task 7).
2. **Tai thỏ/thanh điều hướng iPhone** (`safe-area-inset`): nút cuối console không bị che → shell dùng `env(safe-area-inset-*)`, kiểm tra trong audit bằng viewport 390×844 (Task 2).
3. **Hội thoại rất dài** (câu thoại AI trả về nhiều dòng): console cuộn bên trong, không làm tràn trang → fixture thoại dài trong audit (Task 3).
4. **Điểm nóng nằm sát nhau** trong dữ liệu (ví dụ `crack_zone`): marker không chồng nhau sau khi điều chỉnh → test `spreadMarkers` (Task 6).
5. **Xoay máy giữa chừng** (dọc ↔ ngang) khi đang mở câu đố: bố cục đổi, không mất trạng thái câu đố → audit có bước đổi viewport khi đang ở trạng thái `modal` (Task 8).

---

### Task 1: Thêm `data-qa` + script audit bố cục (chạy đỏ trước)

**Files:**
- Create: `tests/layout-audit-browser.cjs`, `tests/helpers/layout-audit.js` (hàm chạy trong trang)
- Modify:
  - `package.json`: script `"test:layout": "node tests/layout-audit-browser.cjs"`
  - `web/index.html`, `web/chapter02–05.html`, `web/sau-con-mua.html`: thêm `data-qa`
  - Chỗ render điểm nóng (`chapter03.js:~125` và tương đương ở Chương 2, 4, 5; `game.js` cho hotspot Chương 1): gắn `data-qa="spot"` và `data-kind="<type>"`

**Interfaces:**
- Consumes: `launchChrome`, `startServer` từ `tests/helpers/cdp.cjs`.
- Produces:
  - Thuộc tính `data-qa`: `start` (nút bắt đầu), `dialogue` (khung hội thoại), `modal` (lớp modal/overlay), `spot` (điểm nóng, kèm `data-kind`).
  - `auditPage(): { overlaps: Array<{a: string, b: string, area: number}>, overflowX: boolean, smallText: Array<{text: string, size: number}>, smallTargets: Array<{el: string, w: number, h: number}>, offscreen: string[] }`, định nghĩa trong `layout-audit.js`, chạy bằng `Runtime.evaluate`. Quy tắc:
    - Phần tử tương tác: `button, a[href], input, textarea, select, [data-qa=spot]` đang hiển thị. Loại trừ `[hidden]`, `aria-hidden="true"`, `visibility:hidden`, `pointer-events:none`, kích thước 0.
    - `overlaps`: mọi cặp không lồng nhau có diện tích giao > 16 px².
    - `overflowX`: `document.scrollingElement.scrollWidth > innerWidth + 1`.
    - `smallText`: text node hiển thị có computed `font-size` < 12.
    - `smallTargets`: chỉ khi `innerWidth ≤ 1024` hoặc `innerHeight ≤ 500`; `button` và `[data-qa=spot]` có cạnh < 44.
    - `offscreen`: phần tử tương tác có rect vượt khỏi `[0, innerWidth]`.
    - Nhãn phần tử: `tag#id.class[data-qa]` rút gọn.
- Quy trình `layout-audit-browser.cjs`:
  - Tham số `--page <tên>` (lặp được) để chạy một phần.
  - Trang: `index`, `chapter02–05`, `sau-con-mua`. Mỗi trang × mỗi viewport (`mobile:true`, touch bật khi rộng ≤ 1024):
    - `title`: sau load + 2 s.
    - `play`: bấm `[data-qa=start]`, chờ 2,5 s. Nếu có `[data-qa=dialogue]` hiển thị thì audit luôn trạng thái đó.
    - `modal`: bấm `[data-qa=spot][data-kind=puzzle]` đầu tiên đang hiển thị, chờ 1 s. Bỏ qua nếu không có.
  - Chụp ảnh vào `output/qa/layout/<page>-<w>x<h>-<state>.png`.
  - In bảng vi phạm; exit 1 nếu có.

- [ ] **Step 1:** Viết `layout-audit.js`, `layout-audit-browser.cjs`; thêm `data-qa` vào HTML/JS.
- [ ] **Step 2: Chạy để ghi nhận hiện trạng.**
  - Run: `npm run test:layout`
  - Expected: FAIL, liệt kê chồng lấn ở `index` (D-pad, hội thoại) và `chapter03` (header, điểm nóng). Lưu output vào `output/qa/layout/baseline.txt`.
- [ ] **Step 3:** Run `npm test`. Expected: PASS (chỉ thêm thuộc tính).
- [ ] **Step 4: Commit** `test(layout): browser layout audit across 5 viewports and 3 states`

### Task 2: Design tokens + lưới shell dùng chung

**Files:**
- Create: `web/css/tokens.css`, `web/css/shell.css`, `tests/shell-css.test.cjs`
- Modify: 6 HTML: link `css/tokens.css`, `css/shell.css` **trước** CSS của chương

**Interfaces:**
- Produces:
  - **`tokens.css`** (`:root`):
    - Màu lấy từ palette hiện có trong `styles.css`/`chapter03.css`: `--gold`, `--cream`, `--ink`, `--panel`, `--line`, `--danger`, `--ok`.
    - Cỡ chữ: `--fs-xs: 12px`, `--fs-sm: clamp(13px, 1.6vw, 14px)`, `--fs-md: clamp(15px, 2vw, 17px)`, `--fs-lg: clamp(20px, 3vw, 26px)`, `--fs-xl: clamp(36px, 8vw, 72px)`.
    - `--text-scale: 1` (Giai đoạn 2 dùng); mọi `--fs-*` nhân với `var(--text-scale)` qua `calc()`.
    - `--tap: 44px`, `--gap: 12px`, `--radius: 6px`.
    - Comment đầu file ghi 4 breakpoint ở Global Constraints.
  - **`shell.css`**: lớp `.app` và thuộc tính `[data-region="header"|"scene"|"console"]`.
    - **Mặc định (`sm` dọc và `md`):**
      - `.app` là grid một cột, cao `var(--app-viewport-height, 100dvh)`.
      - Header cao 48px.
      - Scene cao `min(calc(100vw * 3 / 4), 55%)`, `overflow: hidden`, `position: relative`.
      - Console chiếm phần còn lại, `overflow-y: auto`, padding đáy `max(var(--gap), env(safe-area-inset-bottom))`.
    - **`phone-landscape`:**
      - Grid hai cột `minmax(0, 1fr) minmax(280px, 40%)`.
      - Header 40px trải hai cột.
      - Scene cột trái full cao; console cột phải cuộn.
    - **`lg` và `(min-height: 700px)`:**
      - Console nằm dưới scene với `max-height: 200px`.
      - Riêng `[data-region=console] [data-qa=dialogue]` được phép đặt `position:absolute` đè đáy scene (giữ giao diện desktop) qua lớp `.app--overlay-dialogue`.
    - `.console-controls` là vùng cố định cuối console, chứa D-pad.
    - Overlay toàn màn hình (`[data-qa=start]` cha, tức màn chào): `position: fixed; inset: 0`, phủ cả app.

- [ ] **Step 1: Viết test thất bại** `tests/shell-css.test.cjs`:
  - `test('tokens.css khai báo --tap: 44px và đủ 5 cỡ chữ')`
  - `test('shell.css có đúng 4 media query chuẩn')`: chứa nguyên văn 4 chuỗi điều kiện ở Global Constraints. Không có `@media` nào khác ngoài `prefers-reduced-motion`.
  - `test('Không dùng !important trong tokens/shell')`
  - `test('Console tôn trọng safe-area')`: `shell.css` chứa `env(safe-area-inset-bottom`.
- [ ] **Step 2:** Run `node --test tests/shell-css.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement** hai file CSS (chưa trang nào dùng `.app`, nên giao diện không đổi).
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(layout): shared tokens and three-region shell grid`

### Task 3: Chương 3 chuyển sang shell (chương thí điểm)

**Files:**
- Modify:
  - `web/chapter03.html`
    - `<main class="shell">` → `<main class="app shell">`, header thêm `data-region="header"`, `#stage` thêm `data-region="scene"`.
    - Tạo `<section data-region="console">` chứa (theo thứ tự): `#mission`, `#dialogue`, `<div id="action-list" class="console-actions">`, `<div id="console-controls" class="console-controls">`.
    - `#intro` giữ là overlay toàn màn hình.
  - `web/js/chapter03.js`: `MobileControls.mount($('console-controls'))`.
  - `web/mobile-controls.css`: `.console-controls .mobile-controls-root { position: static; height: auto; display: flex; justify-content: space-between; align-items: center }`; D-pad 132×132; nút hành động 64×64.
  - `web/chapter03.css`: xóa định vị `#mission`, `#dialogue`, `.header-controls` mà shell đã quản lý. Giữ ảnh, màu, hiệu ứng.
  - `web/mobile-layout.css`: xóa các luật `!important` cho `#dialogue`, `.radio-modal` không còn cần cho Chương 3 (kiểm lại các chương khác chưa chuyển vẫn đúng).
- Test: `tests/layout-audit-browser.cjs --page chapter03`

**Interfaces:**
- Consumes: `.app`, `[data-region]`, `.console-controls` (Task 2); `MobileControls.mount(container)`.
- Produces: mẫu DOM cho chương họ "shell" (Chương 2–5). Các task sau sao chép đúng thứ tự vùng này.

- [ ] **Step 1:** Run `npm run test:layout -- --page chapter03`. Expected: FAIL (baseline).
- [ ] **Step 2: Implement** thay đổi HTML/JS/CSS ở trên.
- [ ] **Step 3: Thêm fixture thoại dài.**
  - Khi URL có `?qa=longdialogue`, chương gọi hàm hiển thị thoại với một câu 600 ký tự.
  - Audit chạy thêm trạng thái `long-dialogue` cho trang có hỗ trợ.
  - Kỳ vọng: không `overflowX`, console cuộn trong.
- [ ] **Step 4:** Run `npm run test:layout -- --page chapter03`. Expected: PASS (0 vi phạm × 5 viewport × mọi trạng thái).
- [ ] **Step 5:** Run `npm test`. Expected: PASS. Mở ảnh trong `output/qa/layout/chapter03-*` để kiểm tra bằng mắt; desktop 1366×768 phải giống bản cũ.
- [ ] **Step 6: Commit** `feat(layout): chapter 03 on scene/console shell`

### Task 4: Chương 2, 4, 5 chuyển sang shell

**Files:**
- Modify:
  - `web/chapter02.html`, `chapter04.html`, `chapter05.html`, `web/js/chapter02.js`, `chapter04.js`, `chapter05.js`, `web/chapter02.css`, `chapter04.css`, `chapter05.css`: làm đúng mẫu Task 3.
  - Riêng Chương 2: hàng nút `Bản đồ M` / `Sổ tay J` / `Cài đặt` chuyển vào console thành một hàng `.console-tools`.

**Interfaces:**
- Consumes: mẫu DOM và CSS của Task 3.

- [ ] **Step 1:** Chuyển Chương 4. Run `npm run test:layout -- --page chapter04`. Expected: PASS. Commit `feat(layout): chapter 04 on shell`.
- [ ] **Step 2:** Chuyển Chương 5 (gồm modal y tế, điện báo, chứng nhận). Run `npm run test:layout -- --page chapter05`. Expected: PASS. Commit `feat(layout): chapter 05 on shell`.
- [ ] **Step 3:** Chuyển Chương 2. Run `npm run test:layout -- --page chapter02`. Expected: PASS. Commit `feat(layout): chapter 02 on shell`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.

### Task 5: Chương 1 chuyển sang shell

Chương 1 có DOM khác: `game-shell`, `world` rộng 750px có camera, nhân vật vẽ bằng canvas.

**Files:**
- Modify:
  - `web/index.html`:
    - `.game-shell` → thêm `app`; `.topbar` thêm `data-region="header"`; `#stage` thêm `data-region="scene"`.
    - Console chứa: `#hud` (objective-card và safe-card xếp ngang gọn), `#dialogue`, `.footer-actions` (Gợi ý / Sổ tay / Túi đồ), `#console-controls`.
    - `.bottom-bar` bỏ `.controls-help` trên `sm`.
  - `web/js/game.js`:
    - `MobileControls.mount($('console-controls'))`.
    - Ẩn `#world-caption` khi `#title-screen` đang hiện (sửa chữ "09:00" mờ phía sau màn chào).
    - Phép tính `halfViewport` (dòng ~721) dùng chiều rộng scene mới.
  - `web/styles.css`: xóa luật định vị `.hud`, `.dialogue`, `.bottom-bar`, `.touch-controls` trong 2 block `@media(max-width:650px)` mà shell đã thay; xóa `.stage{aspect-ratio:3/4;min-height:510px}`.
  - `web/evacuation-map.css`: bản đồ sơ tán trong modal theo mục modal sheet (Task 7).

**Interfaces:**
- Consumes: Task 2; `MobileControls.setContext('explore')` (Giai đoạn 0).

- [ ] **Step 1:** Run `npm run test:layout -- --page index`. Expected: FAIL (baseline).
- [ ] **Step 2: Implement.**
- [ ] **Step 3:** Run `npm run test:layout -- --page index`. Expected: PASS.
- [ ] **Step 4:** Run `npm test && npm run test:browser`. Expected: PASS. Nếu `browser-smoke.cjs` dựa vào vị trí cũ thì cập nhật selector và ghi trong commit.
- [ ] **Step 5: Kiểm tra tay** ở 390×844 (touch): đi lại bằng D-pad, camera đi theo nhân vật, chạm Duyên/tủ đồ vẫn tương tác được.
- [ ] **Step 6: Commit** `feat(layout): chapter 01 on shell with in-console hud and controls`

### Task 6: Điểm nóng thân thiện cảm ứng + danh sách "Việc có thể làm"

**Files:**
- Create: `web/js/spot-ui.js`, `web/css/spot-ui.css`, `tests/spot-ui.test.cjs`
- Modify:
  - Hàm render điểm nóng ở `chapter02–05.js` (ví dụ `chapter03.js:~110-140`): thay bằng `SpotUI`.
  - 5 HTML Chương 2–5 + `index.html`: thêm script/css.

**Interfaces:**
- Produces `window.SpotUI` (cũng `module.exports`). Kiểu `Spot = { id, label, x: number /*%*/, y: number /*%*/, type, sub? }` (đúng dữ liệu `chapter0X-data.js`):
  - `iconFor(type: string): string`: `clue` 🔍, `puzzle` ✦, `exit` ➜, `radio_call` 📻, `npc` và `minh_chat` 💬, `decision` ⚑, khác •.
  - `markerModels(spots: Spot[], isDone: (s) => boolean): Array<{ id, icon, label, sub, left: string, top: string, done: boolean, kind: string }>`.
  - `spreadMarkers(models, minDistPct = 7): models`: trả bản sao; mọi cặp marker có khoảng cách Euclid (theo %) < `minDistPct` thì đẩy marker sau xuống (hoặc lên nếu > 90%) cho đến khi đủ cách. `top` kẹp trong [6%, 92%].
  - `render(markersEl: HTMLElement, listEl: HTMLElement, spots: Spot[], opts: { isDone(s): boolean, onActivate(s): void }): void`
    - Marker là `button.spot-marker[data-qa=spot][data-kind]` tròn 44px, nhãn trong `span.spot-label`.
    - Danh sách là `ul.action-list > li > button` cao ≥ 44px, gồm icon + nhãn + `sub`; mục đã xong có lớp `.done`.
    - **Pointer `fine`:** hover hiện nhãn, click kích hoạt.
    - **Pointer `coarse`:** chạm lần 1 chọn marker (hiện nhãn, tô sáng mục tương ứng trong danh sách); chạm lần 2 hoặc chạm mục danh sách thì kích hoạt.

- [ ] **Step 1: Viết test thất bại** (chỉ hàm thuần):
  - `test('iconFor ánh xạ đúng loại')`
  - `test('markerModels giữ toạ độ phần trăm và trạng thái done')`
  - `test('spreadMarkers tách các marker quá gần')`: fixture từ `Chapter03.scenes.crack_zone.spots`. Sau khi xử lý, mọi cặp có khoảng cách ≥ 7 và mọi `top` trong [6, 92].
  - `test('Chương 02–05 dùng SpotUI.render')`: source 4 file chứa `SpotUI.render(`.
- [ ] **Step 2:** Run `node --test tests/spot-ui.test.cjs`. Expected: FAIL.
- [ ] **Step 3: Implement** và thay render ở 4 chương; Chương 1 dùng `.spot-marker` cho hotspot hiện có (không cần danh sách).
- [ ] **Step 4:** Run `npm test && npm run test:layout`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): touch-friendly spot markers with action list`

### Task 7: Modal dạng sheet trên màn nhỏ + bàn phím ảo

**Files:**
- Modify:
  - `web/css/shell.css`: thêm luật modal.
  - `web/radio-ai.css`, `web/voice-input.css`: bỏ định vị `fixed` riêng; dùng sheet chung.
  - `web/js/mobile-viewport.js` (`adjustForKeyboard`).
  - `tests/helpers/layout-audit.js`, `tests/layout-audit-browser.cjs`: thêm trạng thái `modal-typing`.

**Interfaces:**
- Produces quy tắc CSS cho `[data-qa=modal]` trên `sm`, `md`, `phone-landscape`:
  - `position: fixed; inset: 0`; panel cao tối đa `var(--app-viewport-height)`, cuộn bên trong.
  - Nút đóng `sticky` góc trên phải, 44×44.
  - Padding theo `safe-area`. `body` khóa cuộn khi modal mở (lớp `.modal-open`).
- Ô nhập trong modal: `font-size: 16px`; nút gửi nằm cùng hàng ô nhập, luôn trong vùng nhìn thấy khi bàn phím mở.
- Trạng thái audit `modal-typing`:
  - Mở modal có `textarea` (bộ đàm Chương 3: nút `#btn-radio`), focus `textarea`.
  - Giả lập bàn phím: `Emulation.setDeviceMetricsOverride` với chiều cao giảm 45%.
  - Assert nút gửi nằm trong viewport và không chồng lấn.

- [ ] **Step 1:** Thêm trạng thái `modal-typing` vào audit. Run `npm run test:layout -- --page chapter03`. Expected: FAIL.
- [ ] **Step 2: Implement.**
- [ ] **Step 3:** Run `npm run test:layout`. Expected: PASS mọi trang.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(ui): bottom-sheet modals and keyboard-safe inputs`

### Task 8: Xoay máy giữa chừng, nghiệm thu toàn bộ, kiểm tra trên máy thật

**Files:**
- Modify: `tests/layout-audit-browser.cjs` (bước xoay), `README.md` (mục "Kiểm thử giao diện")

- [ ] **Step 1: Thêm bước xoay vào audit.**
  - Ở trạng thái `modal`, đổi viewport 390×844 → 844×390 → 390×844.
  - Sau mỗi lần: audit, và assert phần tử `[data-qa=modal]` vẫn hiển thị (không mất trạng thái câu đố).
- [ ] **Step 2:** Run `npm run test:layout`. Expected: PASS toàn bộ 6 trang × 5 viewport × mọi trạng thái.
- [ ] **Step 3:** Run `npm test && npm run test:budget`. Expected: PASS (bố cục mới không làm tăng dung lượng quá 2 MB).
- [ ] **Step 4: Checklist máy thật** (bạn thực hiện hoặc xác nhận) trên 1 Android tầm thấp + 1 iPhone, cả dọc và ngang. Đánh dấu từng mục:
  - Màn chào đọc được hết, không bị che.
  - Đi lại ở Chương 1 bằng D-pad.
  - Giải một câu đố ở Chương 3.
  - Gửi một tin bộ đàm bằng bàn phím ảo.
  - Hoàn thành mini-game cầu tre Chương 4.
- [ ] **Step 5:** Cập nhật README: lệnh `npm run test:layout`, ý nghĩa 4 breakpoint, quy tắc 44px / 12px.
- [ ] **Step 6: Commit** `test(layout): rotation check and docs`

---

**Ước lượng:** 1–2 tuần. Task 3 (thí điểm) quyết định mẫu cho các chương sau, nên duyệt kỹ ảnh chụp của Task 3 trước khi làm Task 4–5.
