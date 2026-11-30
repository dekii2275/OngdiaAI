# Giai đoạn 2 — Hợp nhất kiến trúc (engine chung, một trang, build có hash) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 5 chương chạy trên **một engine dùng chung**, trong **một ứng dụng một trang** có:
- menu chọn chương có khóa/mở,
- chế độ giáo viên,
- màn cài đặt (đồ họa, cỡ chữ, tốc độ chữ, hiệu ứng),
- bản build có tên file kèm hash để cache dài hạn.

Mỗi chương chỉ còn là dữ liệu + vài handler riêng.

**Architecture:**
- **Strangler** (thay dần từng phần, game luôn chơi được sau mỗi task):
  1. Viết engine dạng ES module gốc của trình duyệt (`<script type="module">`, chưa cần bundler) trong `web/src/`.
  2. Chuyển lần lượt Chương 3 (thí điểm) → 4 → 5 → 2 → 1. Mỗi chương có checklist tương đương tính năng cũ.
  3. Gộp thành SPA với router hash.
  4. Cuối cùng mới thêm Vite để đóng gói, hash và sinh danh sách precache cho service worker.
- Code cũ (`game.js`, `chapter0X.js`) chỉ bị xóa ở task cuối.

**Tech Stack:**
- ES modules, DOM + Canvas.
- `node:test` (import ESM bằng `await import()`).
- devDependency mới: `linkedom` (DOM giả cho unit test engine), `vite` (task cuối). Ghim phiên bản chính xác (không dùng `^`), chọn bản ổn định đã phát hành ≥ 2 tuần tại thời điểm làm.

**Spec:** [Docs/reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md](../../reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md) — mục 4 và "Giai đoạn 2".

**Phụ thuộc:** Giai đoạn 0 và 1 đã merge. Engine dùng lại:
- `AssetPath`, `FxQuality`, `MobileControls`, `InputAdapter`, `SpotUI`, `OngdiaApi`, `RadioAI`, `OfflineFallback`, `VoiceTTS`, `VoiceInput`.
- Các module này vẫn là IIFE gắn vào `window`; engine đọc chúng qua `globalThis`. Chưa chuyển sang ESM trong giai đoạn này.

## Global Constraints

- Sau **mỗi** task: `npm test`, `npm run test:layout`, `npm run test:budget` đều PASS, và cả 5 chương chơi được từ đầu đến cuối.
- Khóa lưu mới: `'ongdia.save.v2'`. Khóa cũ phải được đọc và chuyển đổi (migrate) một lần, **không xóa** khóa cũ:
  - `'ongdia.scene1.v1'`, `'ongdia.chapter02.v2'`, `'ongdia.chapter03.v1'`, `'ongdia.chapter04.v1'`, `'ongdia.chapter05.v1'`.
- Mã chương: `'ch01'..'ch05'`. Route: `#/`, `#/ch01`..`#/ch05`, `#/settings`, `#/teacher`.
- Mặc định chỉ `ch01` mở khóa. Hoàn thành chương N mở chương N+1.
- `TEACHER_PIN` mặc định `'2468'` trong `web/src/config.js`. Ghi rõ trong README: **đây không phải bảo mật**, chỉ tránh học sinh vô tình bấm.
- Cài đặt và giá trị:

| Cài đặt | Giá trị | Mặc định |
|---|---|---|
| `fx` | `'auto'|'low'|'high'` | `'auto'` |
| `textScale` | `0.9|1|1.15` | `1` |
| `textSpeed` (ms/ký tự) | `'slow'` 40, `'normal'` 25, `'instant'` 0 | `'normal'` |
| `effects` | boolean | `true` |
| `sound` | boolean | `false` |
| `voice` | boolean | `false` |

- Trang cũ `chapter0X.html` được giữ dưới dạng trang chuyển hướng tới `index.html#/ch0X`, để link cũ vẫn chạy.
- Không thêm dependency runtime cho trình duyệt.
- `Docs/` cần `git add -f`. Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Người chơi đang chơi dở ở bản cũ** cập nhật lên bản mới phải tiếp tục đúng chỗ (cảnh, manh mối, câu đố đã giải, gấu bông Chương 1) → test migrate từ fixture thật của từng khóa cũ (Task 1).
2. **Trình duyệt chặn `localStorage`** (chế độ ẩn danh Safari cũ, iframe) vẫn chơi được trong phiên, không lỗi trắng màn hình → test store fallback bộ nhớ (Task 1).
3. **Chuyển chương liên tục qua router** không làm chồng vòng `requestAnimationFrame`, listener bàn phím hay âm thanh của chương trước → test `unmount` dọn sạch (Task 2, Task 8).
4. **Mở link cũ** `chapter03.html?continue=1` hoặc bookmark → tới đúng chương, đúng tiến trình → test trang chuyển hướng (Task 8).
5. **Gọi AI chậm hoặc lỗi giữa lúc chuyển cảnh** không ghi kết quả vào cảnh sai → handler nhận `AbortSignal` từ `api.signal`, hủy khi rời cảnh (Task 2, test trong Task 3).

---

### Task 1: Store lưu tiến trình thống nhất + migrate khóa cũ

**Files:**
- Create: `web/src/engine/store.js`, `tests/engine/store.test.mjs`, `tests/fixtures/legacy-saves/*.json` (chụp từ trình duyệt đang chơi dở mỗi chương)
- Modify: `package.json`
  - script `"test": "node --test tests/*.test.cjs tests/**/*.test.mjs"`
  - devDependency `linkedom` (ghim bản)

**Interfaces:**
- Produces (ESM):
  - `export function createStore({ storage = globalThis.localStorage, key = 'ongdia.save.v2' } = {}): Store`
  - Kiểu `Store`:
    - `get(): SaveData`
    - `update(fn: (draft: SaveData) => void): SaveData`: ghi ngay.
    - `chapter(id: ChapterId): object` (trả `{}` nếu chưa có)
    - `setChapter(id, partial: object): void`: merge nông.
    - `unlock(id): void`, `isUnlocked(id): boolean`
    - `settings(): Settings`, `setSettings(partial): void`
    - `onChange(cb: (data: SaveData) => void): () => void`
    - `reset(): void`
  - `SaveData = { version: 2, currentChapter: ChapterId, unlocked: ChapterId[], chapters: Record<ChapterId, object>, settings: Settings, teacher: boolean, telemetry: object[] }`
  - `export function migrateLegacy(storage): Partial<SaveData>`:
    - Đặt object cũ đã parse vào `chapters.chXX.legacy`.
    - Mở khóa mọi chương có dữ liệu, cộng thêm chương kế tiếp nếu dữ liệu có cờ hoàn thành. Tên cờ: đọc trong từng `chapter0X.js` (ví dụ `finished`, `completed`) và liệt kê trong code.
  - Khi `storage` ném lỗi hoặc `undefined`: dùng `Map` trong bộ nhớ, `get()` vẫn chạy.

- [ ] **Step 1: Viết test thất bại:**
  - `test('Store mới có giá trị mặc định đúng')`: `unlocked` deepEqual `['ch01']`; `settings` deepEqual bảng mặc định.
  - `test('update ghi xuống storage và gọi onChange')`
  - `test('JSON hỏng thì về mặc định, không ném lỗi')`
  - `test('storage ném lỗi thì dùng bộ nhớ trong')`: storage giả có mọi method `throw`.
  - `test('migrate giữ nguyên tiến trình từng chương cũ')`: với mỗi fixture, `store.chapter('chXX').legacy` deepEqual object gốc và `isUnlocked('chXX') === true`.
  - `test('migrate không xóa khóa cũ')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL các test store.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(engine): unified save store with legacy migration`

### Task 2: Lõi engine — hội thoại, modal, cảnh, câu đố, mưa, vòng đời

**Files:**
- Create:
  - `web/src/engine/dialogue.js`, `modal.js`, `scene-runner.js`, `puzzle-host.js`, `puzzles/sequence.js`, `puzzles/matching.js`, `fx/rain.js`, `lifecycle.js`
  - `tests/engine/*.test.mjs`

**Interfaces:**
- **`lifecycle.js`**: `export function createLifecycle(): { add(disposeFn: () => void): void, raf(cb: (t: number) => void): void /* tự dừng khi dispose */, listen(target, type, handler, opts?): void, signal: AbortSignal, dispose(): void }`. Mọi listener, rAF và fetch của một chương đều đi qua đây.
- **`dialogue.js`**: `export function createDialogue({ root: HTMLElement, tts?: { speak(speaker: string, text: string): void }, store: Store, life: Lifecycle }): { play(lines: Array<[speaker: string, text: string]>): Promise<void>, isOpen(): boolean }`
  - Gõ chữ theo `settings.textSpeed`; chạm khi đang gõ thì hiện hết câu, chạm lần nữa thì sang câu.
  - Khi mở gọi `MobileControls.setContext('dialogue')`; khi đóng trả lại ngữ cảnh trước đó.
  - DOM bên trong `root`: `[data-qa=dialogue]` gồm `.portrait img`, `.speaker`, `.line`, `button.next`.
- **`modal.js`**: `export function createModal({ root, life }): { open({ title: string, body: HTMLElement|string, onClose?: () => void }): void, close(): void, isOpen(): boolean }`
  - Mở: `FxQuality.setPaused(true)`, `MobileControls.setContext('modal')`, lớp `body.modal-open`.
  - Đóng thì làm ngược lại.
- **`puzzle-host.js`**:
  - `export function registerPuzzleKind(kind: string, impl: { mount(el: HTMLElement, puzzle: object, ctx: { submit(answer: unknown): void, life: Lifecycle }): void })`
  - `export function createPuzzleHost({ modal, checkAnswer: (id: string, answer: unknown) => boolean, puzzles: Record<string, object> }): { open(id: string): Promise<{ solved: boolean, attempts: number, hintTier: 0|1|2|3 }> }`
  - Kind có sẵn: `'sequence'`, `'matching'`, chuyển nguyên hành vi UI hiện tại của `chapter03.js:~640-710` (trong `matching` vẫn dùng `<select>`; Giai đoạn 3 thay).
- **`scene-runner.js`**: `export function createSceneRunner({ chapter: ChapterDef, store: Store, ui: { scene: HTMLElement, markers: HTMLElement, list: HTMLElement, caption: HTMLElement, objective: HTMLElement, progress: HTMLElement }, dialogue, modal, puzzles, life }): { start(): void, go(sceneId: string): void, activate(spotId: string): Promise<void>, state(): ChapterState }`
  - Ảnh nền: `AssetPath.bg(chapter.art(scene.art))`, tải trước cảnh trong `scene.links`.
  - Điểm nóng: `SpotUI.render`.
  - Handler mặc định:
    - `clue`: phát thoại, thêm `id` vào `state.clues`.
    - `exit`: kiểm `chapter.canExit(state, spot)`; nếu trả chuỗi thì hiện thoại chặn, nếu `true` thì `go(spot.to)`.
    - `puzzle`: `puzzles.open(spot.puzzle)`; giải được thì thêm vào `state.solved`.
  - Handler trong `chapter.handlers[type]` ghi đè mặc định.
  - Mọi thay đổi `state` được lưu qua `store.setChapter(chapter.id, state)`.
- **`ChapterDef`** (hợp đồng mọi chương phải theo):
  ```
  { id: ChapterId, title: string, intro: { eyebrow, title, html, startLabel },
    startScene: string, scenes: Record<string, Scene>, puzzles: Record<string, Puzzle>,
    checkAnswer(id, answer): boolean, art(name: string): string,
    initialState(): ChapterState, objective(state): string, progress(state): string,
    canExit(state, spot): true | string,
    handlers?: Record<string, (spot, api: ChapterApi) => Promise<void>>,
    minigames?: Record<string, (api: ChapterApi) => Promise<{ ok: boolean }>>,
    onComplete(state, api): Promise<void> }
  ```
  - `ChapterApi = { state(), save(partial), go(sceneId), say(lines), modal, puzzles, store, life, signal: AbortSignal /* hủy khi rời cảnh */, complete(): void, input: InputAdapter }`.
  - `ChapterState` tối thiểu `{ scene: string, clues: string[], solved: string[] }`, cộng trường riêng của chương.
- **`fx/rain.js`**: `export function createRain(canvas: HTMLCanvasElement, { life }): { setIntensity(n: number): void }`. Số giọt nhân `FxQuality.rainDensity()`, dùng `life.raf`.
- **`mountChapter(def: ChapterDef, root: HTMLElement, { store }): { unmount(): void }`** trong `web/src/engine/index.js`: dựng DOM shell (đúng cấu trúc vùng của Giai đoạn 1, Task 3), tạo các thành phần trên và gắn intro. `unmount` gọi `life.dispose()` và xóa DOM.

- [ ] **Step 1: Viết test thất bại** (dùng `linkedom`, `FxQuality`/`MobileControls`/`SpotUI`/`AssetPath` giả trên `globalThis`):
  - `test('lifecycle.dispose hủy listener, rAF và abort signal')`
  - `test('dialogue phát lần lượt các câu và resolve khi hết')`
  - `test('dialogue chạm khi đang gõ thì hiện hết câu')`
  - `test('modal mở thì pause mưa và chuyển ngữ cảnh modal; đóng thì khôi phục')`
  - `test('puzzle-host đếm attempts và trả solved khi đúng')`
  - `test('scene-runner exit bị chặn khi canExit trả chuỗi')`
  - `test('scene-runner lưu state sau khi nhặt manh mối')`
  - `test('handler riêng của chương ghi đè handler mặc định')`
  - `test('rời cảnh thì api.signal bị abort')`
  - `test('unmount không để lại listener trên window')`: đếm bằng spy `addEventListener`/`removeEventListener`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(engine): dialogue, modal, scenes, puzzle host, rain and lifecycle`

### Task 3: Chương 3 chạy trên engine (thí điểm)

**Files:**
- Create:
  - `web/src/chapters/ch03/data.js` (chuyển nội dung `chapter03-data.js` + `chapter03-puzzles.js` sang ESM, không đổi nội dung)
  - `web/src/chapters/ch03/index.js` (`ChapterDef`)
  - `web/src/chapters/ch03/minigames/mudflow.js`
  - `web/src/chapters/ch03/main.js` (`mountChapter` vào `#app`)
  - `tests/chapters/ch03.test.mjs`
- Modify: `web/chapter03.html` (thay `<script>` chương cũ bằng `<script type="module" src="src/chapters/ch03/main.js">`, giữ các script IIFE dùng chung)

**Interfaces:**
- Consumes: Task 1, 2; `globalThis.RadioAI`, `OfflineFallback`, `OngdiaApi`.
- Produces: `export default ch03: ChapterDef`, kèm:
  - `handlers.radio_call`: mở bộ đàm, truyền `api.signal`.
  - `handlers.chapter_advance`: debrief AI, rồi `api.complete()` mở `ch04`.
  - `minigames.mudflow`.

**Checklist tương đương** (lấy từ `chapter03.js` cũ; mỗi mục phải có test hoặc bước kiểm tra tay):
- 4 cảnh với `links` đúng.
- Mọi manh mối phát đúng người nói.
- 4 câu đố giải được.
- Gọi bộ đàm (online và fallback offline).
- Mini-game bùn: điều khiển bằng D-pad và bàn phím.
- Rung màn hình theo `FxQuality.allowShake()`.
- Khảo hạch AI cuối chương.
- Chuyển sang Chương 4.
- Lưu và tiếp tục sau khi tải lại trang.
- Tiến trình cũ (`ongdia.chapter03.v1`) được mang sang.

- [ ] **Step 1: Viết test thất bại** `tests/chapters/ch03.test.mjs`:
  - `test('ch03 tuân thủ ChapterDef')`: có đủ khóa bắt buộc; mọi `spot.to` và `links` trỏ tới cảnh tồn tại; mọi `spot.puzzle` có trong `puzzles`.
  - `test('checkAnswer ch03 trùng kết quả với bản cũ')`: với mọi câu đố, đáp án đúng → `true`, một hoán vị sai → `false`, so với `require('../../web/js/chapter03-puzzles.js').correct`.
  - `test('radio_call dùng api.signal')`: handler gọi `fetch` với `signal`; abort trước khi resolve → không ghi state.
  - Chuyển các assertion trong `tests/subtask-2-*` và `tests/task-5-chapter03-enhancement.test.cjs` hiện đang kiểm tra **hành vi** sang module mới. Assertion chỉ kiểm chuỗi trong source cũ thì để lại cho đến Task 11.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test && npm run test:layout -- --page chapter03 && npm run test:budget`. Expected: PASS.
- [ ] **Step 5: Kiểm tra tay** toàn bộ checklist trên; đánh dấu từng mục trong mô tả commit.
- [ ] **Step 6: Commit** `refactor(ch03): run chapter 03 on shared engine`

### Task 4–7: Chuyển Chương 4, 5, 2, 1 lên engine

Mỗi chương là **một task riêng**, làm đúng các bước của Task 3: test thất bại → implement → `npm test` + `test:layout --page` + `test:budget` → kiểm tra tay checklist → commit `refactor(chXX): run chapter XX on shared engine`.

| Task | Chương | Handler/mini-game riêng phải chuyển | Checklist bổ sung |
|---|---|---|---|
| 4 | ch04 | `handlers.minh_chat` (thuyết phục Minh), `handlers.chapter_advance`, gọi `/api/tactical/bridge-blueprint`, `minigames.bridgeSway` (A/D giữ thăng bằng 33–67%, W/Space bước) | Thuyết phục thất bại rồi làm lại; cầu tre rơi khỏi vùng an toàn thì làm lại đoạn |
| 5 | ch05 | `handlers.gate_march` (`minigames.gateMarch`), `handlers.incident_dispatch`, `handlers.medical_triage` (3 ca), `handlers.cert_award` (lời khen AI lưu ở `state.certPraise`) | Thứ tự mở khóa theo `chapter05.js:57-67`; giấy chứng nhận hiện lại sau khi tải lại |
| 6 | ch02 | `handlers.decision`, `handlers.npc`, `handlers.cross` (`D.canCross`), `handlers.finale`, phím tắt `M` (bản đồ) và `J` (sổ tay), `minigames.steppingStones`, tranh luận với Duyên qua bộ đàm | Tiếp nối lựa chọn gấu bông và ba lô từ ch01 (`journey.js`) |
| 7 | ch01 | Cảnh `mode: 'walk'`: `engine/walker.js` (vẽ nhân vật canvas từ `characters.js`, camera từ `map-camera.js`, đi bằng chạm/D-pad/WASD); tủ khóa, bản đồ sơ tán (`evacuation-map.js`), luật an toàn, hành lang, đồng hồ "thời gian an toàn" | Thêm vào engine `scene.mode: 'walk'|'tap'` (mặc định `'tap'`) với test `walk mode di chuyển nhân vật theo InputAdapter` |

### Task 8: Ứng dụng một trang — router, menu chọn chương, chế độ giáo viên

**Files:**
- Create:
  - `web/src/app/router.js`, `web/src/app/menu.js`, `web/src/app/teacher.js`, `web/src/app/main.js`, `web/src/config.js`
  - `tests/app/*.test.mjs`
- Modify:
  - `web/index.html`: thành vỏ ứng dụng, `<div id="app">`, module `src/app/main.js`.
  - `web/chapter02–05.html`: thành trang chuyển hướng.
  - `web/service-worker.js`: app shell thêm `src/**`.

**Interfaces:**
- **`router.js`**:
  - `export function parseRoute(hash: string): { name: 'menu'|'chapter'|'settings'|'teacher', chapter?: ChapterId }`. Hash không hợp lệ → `menu`.
  - `export function startRouter(onRoute: (route) => void): () => void`
- **`main.js`**:
  - Route `chapter`: `await import(\`../chapters/${id}/index.js\`)`, rồi `mountChapter`.
  - Unmount chương cũ trước khi mount chương mới.
  - Chương chưa mở khóa (và `store.get().teacher === false`) → về menu, toast "Hoàn thành chương trước để mở".
- **`menu.js`**: `renderMenu(root, store)`: 5 thẻ chương (tên, ảnh `-m.webp`, trạng thái khóa / đang chơi / đã xong), nút "Tiếp tục" tới `currentChapter`, link "Phân đoạn Sau Cơn Mưa" (`sau-con-mua.html`, trang riêng), link cài đặt.
- **`teacher.js`**: nhập PIN → `store.update(d => { d.teacher = true })`; có nút tắt chế độ giáo viên. Khi bật: mọi chương mở khóa (không ghi đè `unlocked`).
- **Trang chuyển hướng** `chapter0X.html`: chỉ chứa `<script>location.replace('index.html#/ch0X')</script>`, link dự phòng và `manifest`. Tham số `?continue=1` cũ không cần xử lý riêng, vì tiến trình đã nằm trong store sau khi migrate.

- [ ] **Step 1: Viết test thất bại:**
  - `test('parseRoute nhận đủ route và về menu khi sai')`
  - `test('Hoàn thành ch03 mở khóa ch04')`: `api.complete()` → `store.isUnlocked('ch04')`.
  - `test('Chế độ giáo viên mở mọi chương mà không đổi unlocked')`
  - `test('Trang chương cũ chuyển hướng đúng')`: `chapter03.html` chứa `index.html#/ch03`.
  - `test('Chuyển ch03 → ch04 → ch03 không cộng dồn listener')`: `linkedom`, đếm listener trên `window`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** Cập nhật `tests/layout-audit-browser.cjs` để đi theo route (`index.html#/ch0X`) thay cho trang riêng.
- [ ] **Step 4:** Run `npm test && npm run test:layout && npm run test:budget`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(app): single-page shell with router, chapter menu and teacher mode`

### Task 9: Màn cài đặt

**Files:**
- Create: `web/src/app/settings.js`, `web/src/app/apply-settings.js`, `tests/app/settings.test.mjs`
- Modify: `web/js/fx-quality.js` (đọc `settings.fx` và `settings.effects` từ `ongdia.save.v2` nếu có, trước khóa `ongdia.fx` cũ)

**Interfaces:**
- `export function applySettings(doc: Document, settings: Settings): void`:
  - Đặt `--text-scale` trên `:root`.
  - `data-fx` trên `<html>` = `fx` đã giải (`auto` → theo `FxQuality.level()`).
  - `data-effects="off"` khi `effects === false` (CSS tắt rung và mưa).
- `renderSettings(root, store)`:
  - Các nhóm nút chọn (không dùng `<select>`), xem trước cỡ chữ ngay khi đổi.
  - Đổi bất kỳ mục nào → `store.setSettings` → `applySettings`.

- [ ] **Step 1: Viết test thất bại:**
  - `test('applySettings đặt --text-scale')`
  - `test('effects=false gắn data-effects=off')`
  - `test('FxQuality ưu tiên settings.fx trong save v2')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test && npm run test:layout`. Expected: PASS. Thêm `#/settings` vào audit.
- [ ] **Step 5: Commit** `feat(app): settings for graphics, text size, text speed and effects`

### Task 10: Build bằng Vite — hash tên file, cache dài hạn, precache tự sinh

**Files:**
- Create: `vite.config.mjs`, `tools/vite-sw-precache.mjs` (plugin), `tests/build.test.cjs`
- Modify:
  - `package.json`:
    - devDependency `vite` (ghim bản).
    - Script `"dev": "vite"` (root `web`, proxy `/api` → `http://127.0.0.1:4173`).
    - Script `"build": "vite build"`.
    - Script `"test:build": "node --test tests/build.test.cjs"`.
  - `server.js`:
    - `STATIC_ROOT` (mặc định `web`; production `dist`).
    - File khớp `/-[A-Za-z0-9_-]{8,}\.(js|css|webp|woff2)$/` → `Cache-Control: public, max-age=31536000, immutable`.
  - `web/service-worker.js`: thay danh sách tĩnh bằng `self.__PRECACHE__` và `self.__VERSION__`, plugin điền khi build.
  - `Docs/deploy.md`: Pages dùng build command `npm run build`, output `dist`.

**Interfaces:**
- `vite.config.mjs`:
  - `root: 'web'`, `base: './'`, `build.outDir: '../dist'`, `emptyOutDir: true`.
  - Input: `index.html`, `sau-con-mua.html`, 4 trang chuyển hướng.
  - Thư mục `web/assets/` và các IIFE dùng chung được đưa vào bundle hoặc copy nguyên. Ưu tiên import ESM, chuyển IIFE sang `web/public/js/` nếu cần giữ nguyên.
- Plugin `swPrecache()` (hook `generateBundle`/`writeBundle`):
  - Ghi vào `dist/service-worker.js`: `__VERSION__` = 10 ký tự đầu hash sha256 của danh sách file + kích thước; `__PRECACHE__` = file HTML, JS, CSS, font và ảnh `-m.webp` của menu.
  - Không precache ảnh desktop.

- [ ] **Step 1: Viết test thất bại** `tests/build.test.cjs` (chạy `vite build` qua `execFileSync`):
  - `test('Build tạo index.html và JS có hash')`
  - `test('service-worker trong dist không còn placeholder và có VERSION')`
  - `test('Hai lần build cùng nguồn cho cùng VERSION')`
- [ ] **Step 2:** Run `npm run test:build`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm run build && STATIC_ROOT=dist npm start` rồi `npm run test:layout && npm run test:budget` trên bản build. Expected: PASS.
- [ ] **Step 5: Commit** `build: vite bundling with hashed assets and generated precache`

### Task 11: Dọn mã cũ

> ⚠ **Cần bạn xác nhận khi duyệt plan:** xóa thư mục Unity rỗng `Assets/`, `Packages/`, `ProjectSettings/` và file trùng `result_2211` (giữ `result_2211.md`).

**Files:**
- Delete: `web/js/game.js`, `chapter02–05.js`, `chapter0X-data.js`, `chapter0X-puzzles.js` (đã chuyển sang `web/src/chapters/*`), các CSS chương chỉ còn luật trùng, `Assets/`, `Packages/`, `ProjectSettings/`, `result_2211`.
- Modify:
  - Các test cũ còn `require` file đã xóa: chuyển sang module mới, hoặc xóa nếu chỉ kiểm chuỗi trong source cũ. Liệt kê tên từng test bị xóa trong commit.
  - `README.md`: kiến trúc mới, lệnh `dev/build/test`, cách thêm chương mới bằng `ChapterDef`.
  - `.gitignore`: thêm `/dist/`.

- [ ] **Step 1:** Xóa và sửa test.
- [ ] **Step 2:** Run `npm test && npm run test:build && npm run test:layout && npm run test:budget`. Expected: PASS.
- [ ] **Step 3:** `git grep -n "chapter0[2-5]\.js\|game\.js"` → chỉ còn trong tài liệu lịch sử (`Docs/`).
- [ ] **Step 4: Commit** `chore: remove legacy per-chapter engines and empty Unity scaffolding`

---

**Ước lượng:** 3–4 tuần. Task 2 và Task 3 là trọng tâm: nếu hợp đồng `ChapterDef` sai, Task 4–7 sẽ phải làm lại, nên dừng duyệt sau Task 3.
