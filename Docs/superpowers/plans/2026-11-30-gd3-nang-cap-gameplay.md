# Giai đoạn 3 — Nâng cấp gameplay (tương tác trực quan, hậu quả, sao, đo lường) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến chuỗi "đọc thoại → trắc nghiệm" thành trò chơi có quyết định thật. Cụ thể:
- Chạm tìm dấu hiệu trên ảnh, kéo-thả, chuẩn bị ba lô, chọn nhanh có thời gian, chọn đường trên bản đồ.
- Chọn sai thấy hậu quả và lời giải thích.
- Gợi ý 3 tầng, chấm sao, kết cục theo kết quả.
- Số liệu cho giáo viên.

Làm thí điểm ở Chương 3, playtest với học sinh rồi mới nhân rộng.

**Architecture:**
- Mọi cơ chế mới là **puzzle kind** đăng ký vào `puzzle-host` của engine (Giai đoạn 2), cùng giao diện `mount(el, puzzle, ctx)`.
- Logic chấm điểm, va chạm, kiểm tra ba lô và tuyến đường là **hàm thuần** để test bằng `node:test`. Phần hiển thị kiểm tra bằng audit bố cục.
- Nội dung câu đố nằm trong `web/src/chapters/chXX/data.js`. Mọi thay đổi nội dung giáo dục **phải qua bước duyệt của bạn/giáo viên** trước khi merge.

**Tech Stack:** Engine ES module (Giai đoạn 2), Pointer Events, CSS animation, Canvas khi cần. `node:test` + `linkedom`. Không thêm dependency mới.

**Spec:** [Docs/reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md](../../reports/2026-11-30-bao-cao-hien-trang-va-huong-phat-trien.md) — mục 5 và "Giai đoạn 3".

**Phụ thuộc:** Giai đoạn 2 đã merge: `registerPuzzleKind`, `createPuzzleHost` trả `{ solved, attempts, hintTier }`, `Store`, `ChapterApi`, `FxQuality`, `settings`.

## Global Constraints

- **Mọi thao tác câu đố làm được bằng một ngón tay**, không dùng `<select>`, không cần bàn phím. Có phương án bàn phím cho desktop (Tab/Enter/phím số).
- Mỗi câu đố có `hints: [string, string, string]`:
  - Tầng 1: hướng suy nghĩ, **không** chứa nguyên văn nhãn lựa chọn nào, không chứa `→`.
  - Tầng 2: gợi ý cụ thể.
  - Tầng 3: đáp án.
- Mỗi câu đố có `fail: { kind: 'landslide'|'flood'|'rockfall'|'slip'|'cold'|'smoke', explain: string }`, nội dung hiện khi chọn sai.
- **Điểm câu đố** `puzzleScore({ attempts, hintTier })`:
  - **3** nếu `attempts === 1 && hintTier <= 1`.
  - **2** nếu `attempts <= 2 && hintTier <= 2`.
  - **1** nếu không thuộc hai trường hợp trên.
- **Sao chương** `chapterStars(scores)` = `Math.round(trung bình)`, kẹp [1, 3]; mảng rỗng → 3.
- **Kết cục:** 3 sao → `'all_safe'`, 2 → `'minor_injury'`, 1 → `'await_rescue'`.
- Thời gian `timed-choice` mặc định **10 giây**. Cài đặt `timedChallenges: 'normal'|'relaxed'`, mặc định `'normal'`; `'relaxed'` nhân đôi thời gian. Đồng hồ dừng khi tab ẩn hoặc modal khác mở.
- Mỗi câu thoại ≤ **120 ký tự**. Mỗi khung hội thoại ≤ 2 câu liên tiếp của cùng một người nói.
- Hoạt cảnh hậu quả ≤ **2,5 giây**. Khi `FxQuality.level() === 'low'` hoặc `effects === false` thì dùng ảnh tĩnh + chữ.
- Telemetry **chỉ lưu trên máy** (trong store, tối đa **2000** sự kiện, bỏ cũ nhất). Không gửi đi đâu; xuất file khi giáo viên bấm. Không ghi tên hay nội dung học sinh gõ.
- Toàn bộ test của Giai đoạn 0–2 vẫn PASS. `Docs/` cần `git add -f`. Commit kết thúc bằng `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. **Chạm vào mép vùng mục tiêu** trên ảnh co giãn (ảnh `-m.webp` trên điện thoại, ảnh desktop trên máy tính): tọa độ phần trăm phải trúng như nhau ở mọi kích thước → test `hitTest` theo % và test ánh xạ pixel → % trong `hazard-spot` (Task 3).
2. **Kéo-thả bị trình duyệt hiểu thành cuộn trang** trên điện thoại → `touch-action: none` trên phần kéo; luôn có phương án "chạm để đặt" (Task 4).
3. **Người chơi bấm liên tục để dò đáp án** vẫn nhận sao thấp và thấy hậu quả, không thể spam qua → test `attempts` tăng mỗi lần nộp sai, nút nộp khóa trong lúc hoạt cảnh (Task 1, Task 4).
4. **Hết giờ ở `timed-choice` trong lúc tab bị ẩn** (học sinh chuyển app) không được tính là chọn nguy hiểm → test tạm dừng đồng hồ khi `visibilitychange` (Task 6).
5. **Học sinh khiếm thị nhẹ / dùng trình đọc màn hình** vẫn hoàn thành `hazard-spot` → có danh sách mục tiêu dạng nút ẩn, dùng được khi bật `prefers-reduced-motion` hoặc trình đọc màn hình; kiểm tra bằng `aria-label` trong test (Task 3).

---

### Task 1: Chấm điểm, kết cục và vòng thử lại có hậu quả

**Files:**
- Create: `web/src/engine/scoring.js`, `web/src/engine/consequence.js`, `web/src/engine/consequence.css`, `tests/engine/scoring.test.mjs`, `tests/engine/consequence.test.mjs`
- Modify:
  - `web/src/engine/puzzle-host.js`: sai → `playConsequence(puzzle.fail)` → cho làm lại; khóa nút nộp trong lúc phát.
  - `web/src/engine/index.js`: màn kết chương hiện sao và kết cục.
  - Dữ liệu 5 chương: thêm trường `fail` cho mọi câu đố hiện có; nội dung `explain` lấy từ ý trong `hint` hiện tại, viết lại thành câu giải thích.

**Interfaces:**
- **`scoring.js`**:
  - `export function puzzleScore({ attempts: number, hintTier: 0|1|2|3 }): 1|2|3`
  - `export function chapterStars(scores: number[]): 1|2|3`
  - `export function outcomeFor(stars: 1|2|3): 'all_safe'|'minor_injury'|'await_rescue'`
- **`consequence.js`**: `export function playConsequence(host: HTMLElement, fail: { kind, explain, npc?: [string, string] }, { life }): Promise<void>`
  - Phủ lớp hoạt cảnh theo `kind` (CSS keyframes ≤ 2,5 s), sau đó hiện thẻ giải thích với nút "Thử lại".
  - Resolve khi bấm "Thử lại".
  - Chế độ low/effects off: không có keyframes, hiện thẻ ngay.
- `ChapterState` thêm `scores: Record<puzzleId, 1|2|3>`.
- `ChapterDef` thêm `endings: Record<'all_safe'|'minor_injury'|'await_rescue', { title: string, html: string }>`.

- [ ] **Step 1: Viết test thất bại:**
  - `test('puzzleScore theo bảng quy tắc')`:
    - `{1,0}` → 3; `{1,1}` → 3; `{1,2}` → 2; `{2,0}` → 2; `{2,2}` → 2; `{3,0}` → 1; `{1,3}` → 1.
  - `test('chapterStars làm tròn và kẹp')`: `[3,3,2]` → 3; `[2,1,1]` → 1; `[3,1]` → 2; `[]` → 3.
  - `test('outcomeFor ánh xạ đúng')`
  - `test('Nộp sai thì phát hậu quả, tăng attempts và khóa nút nộp tới khi Thử lại')`: `linkedom`.
  - `test('Effects tắt thì không có lớp hoạt cảnh')`
  - `test('Mọi câu đố của 5 chương có fail.kind hợp lệ và fail.explain không rỗng')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement**, viết trường `fail` cho mọi câu đố hiện có, viết `endings` cho 5 chương.
- [ ] **Step 4:** Run `npm test && npm run test:layout`. Expected: PASS.
- [ ] **Step 5: Duyệt nội dung:** gửi bạn bảng `fail.explain` + `endings` của 5 chương (xuất bằng `node tools/export-content.mjs > output/content-review.md`; script nhỏ tạo trong task này). Chỉ commit nội dung sau khi bạn đồng ý.
- [ ] **Step 6: Commit** `feat(gameplay): consequence on failure, puzzle scores, chapter stars and endings`

### Task 2: Gợi ý 3 tầng

**Files:**
- Create: `web/src/engine/hints.js`, `tests/engine/hints.test.mjs`, `tests/content/hints-quality.test.mjs`
- Modify:
  - `web/src/engine/puzzle-host.js`: nút "Gợi ý" mở lần lượt tầng 1 → 2 → 3, lưu `hintTier`.
  - Dữ liệu 5 chương: `hint: string` → `hints: [string, string, string]`.

**Interfaces:**
- `export function createHints(hints: [string, string, string]): { next(): { tier: 1|2|3, text: string } | null, tier(): 0|1|2|3 }`
- Từ tầng 2 trở đi, nút ghi rõ "Gợi ý thêm (−1 sao tối đa)" để người chơi biết cái giá.

- [ ] **Step 1: Viết test thất bại:**
  - `test('Gợi ý mở theo thứ tự và dừng ở tầng 3')`
  - `test('Mọi câu đố có đúng 3 gợi ý không rỗng')`
  - `test('Gợi ý tầng 1 không lộ đáp án')`: với mọi câu đố, `hints[0]` không chứa nguyên văn (không phân biệt hoa thường) nhãn của bất kỳ `options` hoặc `targets` nào, và không chứa `→`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.** Viết lại gợi ý: tầng 3 lấy `hint` cũ; tầng 1 và 2 viết mới.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Duyệt nội dung** gợi ý cùng bạn (như Task 1, Step 5).
- [ ] **Step 6: Commit** `feat(gameplay): three-tier hints with star cost`

### Task 3: Kind `hazard-spot` — chạm tìm dấu hiệu nguy hiểm trên ảnh

**Files:**
- Create: `web/src/engine/puzzles/hazard-spot.js`, `hazard-spot.css`, `tests/engine/puzzles/hazard-spot.test.mjs`, `web/src/dev/pick-coords.js`

**Interfaces:**
- Dữ liệu: `{ kind: 'hazard-spot', image: string /* tên art */, prompt: string, need: number, targets: Spot[], decoys: Spot[], hints, fail }`.
  - `Spot = { id, x: number, y: number, r: number /* % chiều rộng ảnh */, label: string, explain: string }`.
- `export function toPercent(px: number, py: number, rect: { left, top, width, height }): { x: number, y: number }`
- `export function hitTest(spots: Spot[], x: number, y: number, aspect: number /* width/height */): string | null`
  - Khoảng cách tính theo % chiều rộng: `dy` được quy đổi bằng `aspect`.
  - Trả `id` gần nhất trong bán kính, hoặc `null`.
- Hành vi:
  - Chạm trúng target: đánh dấu vòng xanh + hiện `explain`.
  - Chạm trúng decoy: tính một lần sai, hiện `explain` vì sao không nguy hiểm, **không** phát hoạt cảnh lớn.
  - Chạm trượt: không tính.
  - Đủ `need` target → `ctx.submit(foundIds)`. `checkAnswer` trả true khi `foundIds` chứa đủ `need` target khác nhau.
- Trợ năng: dưới ảnh có nút "Liệt kê các điểm" mở danh sách nút (targets + decoys trộn theo thứ tự cố định), mỗi nút có `aria-label`.
- `pick-coords.js`: khi URL có `?pickcoords=1`, chạm lên ảnh câu đố in `{x, y}` (%) ra console và toast. Dùng để soạn dữ liệu.

- [ ] **Step 1: Viết test thất bại:**
  - `test('toPercent quy đổi đúng trên hai kích thước ảnh')`: rect 390×293 và 1280×960, cùng điểm tương đối → cùng %.
  - `test('hitTest trúng trong bán kính, trượt ngoài bán kính')`
  - `test('hitTest chọn mục gần nhất khi hai vùng giao nhau')`
  - `test('Chạm decoy tăng lỗi và hiện explain')`: `linkedom`.
  - `test('Có danh sách nút thay thế với aria-label')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** và `registerPuzzleKind('hazard-spot', …)`.
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(puzzles): hazard-spot tap-to-find puzzle kind`

### Task 4: Kind `drag-order` và `match-tap` (thay `sequence` / `matching` dùng `<select>`)

**Files:**
- Create: `web/src/engine/puzzles/drag-order.js`, `match-tap.js`, `drag.css`, `tests/engine/puzzles/drag-order.test.mjs`, `match-tap.test.mjs`
- Modify: `web/src/engine/puzzle-host.js` (alias: `'sequence'` → `drag-order`, `'matching'` → `match-tap`; xóa `puzzles/sequence.js`, `puzzles/matching.js`)

**Interfaces:**
- **`drag-order`**: dữ liệu giữ nguyên `{ options: [id, label][], answer: id[] }`.
  - Thao tác: kéo thẻ vào ô (Pointer Events, `touch-action: none` trên thẻ), **hoặc** chạm thẻ rồi chạm ô.
  - Chạm ô đã có thẻ thì trả thẻ về.
  - `export function placeCard(slots: (string|null)[], cardId: string, slotIndex: number): (string|null)[]` (thuần; thẻ đã ở ô khác thì chuyển sang ô mới).
- **`match-tap`**: dữ liệu giữ nguyên `{ rows: [id, label][], options: [id, label][], answer: Record<rowId, optionId> }`.
  - Thao tác: chạm hàng trái rồi chạm ô phải để nối; vẽ đường nối bằng SVG; chạm cặp đã nối để gỡ.
  - `export function pair(map: Record<string, string>, rowId: string, optionId: string): Record<string, string>` (thuần; một option chỉ nối một row).

- [ ] **Step 1: Viết test thất bại:**
  - `test('placeCard đặt, chuyển và trả thẻ đúng')`
  - `test('pair không cho một option nối hai hàng')`
  - `test('Nút nộp chỉ bật khi đủ ô')`
  - `test('Không còn thẻ select trong mọi câu đố')`: render mọi câu đố của 5 chương bằng `linkedom` → `querySelectorAll('select').length === 0`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test && npm run test:layout`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(puzzles): touch drag-order and tap-to-match replace select-based puzzles`

### Task 5: Kind `pack-bag` — chuẩn bị ba lô có giới hạn

**Files:**
- Create: `web/src/engine/puzzles/pack-bag.js`, `pack-bag.css`, `tests/engine/puzzles/pack-bag.test.mjs`

**Interfaces:**
- Dữ liệu: `{ kind: 'pack-bag', prompt, capacity: number, items: Array<{ id, label, icon: string, weight: number, tag: 'essential'|'useful'|'harmful', explain: string }>, hints, fail }`.
- `export function evaluateBag(items, chosenIds: string[], capacity: number): { pass: boolean, missing: string[] /* essential chưa chọn */, harmful: string[], overweight: boolean, weight: number }`
  - `pass` khi `missing` rỗng, `harmful` rỗng và `!overweight`.
- UI:
  - Lưới vật phẩm (chạm để cho vào / lấy ra), thanh trọng lượng có màu.
  - Khi nộp sai, liệt kê `explain` của từng vật thiếu hoặc có hại.

- [ ] **Step 1: Viết test thất bại:**
  - `test('evaluateBag đạt khi đủ thiết yếu, không có đồ hại, không quá tải')`
  - `test('evaluateBag báo thiếu, đồ hại và quá tải')`
  - `test('Thanh trọng lượng cập nhật khi chạm vật phẩm')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(puzzles): pack-bag capacity puzzle kind`

### Task 6: Kind `timed-choice` — quyết định nhanh có thời gian

**Files:**
- Create: `web/src/engine/puzzles/timed-choice.js`, `timed-choice.css`, `tests/engine/puzzles/timed-choice.test.mjs`
- Modify: `web/src/app/settings.js` (thêm `timedChallenges: 'normal'|'relaxed'`, mặc định `'normal'`; thêm vào bảng mặc định của store)

**Interfaces:**
- Dữ liệu: `{ kind: 'timed-choice', prompt, image?: string, seconds: number /* mặc định 10 */, options: Array<{ id, label, safety: 'safe'|'risky'|'danger', consequence: string }>, timeoutSafety: 'danger', hints, fail }`.
- `export function resolveChoice(options, chosenId: string | null, timeoutSafety): { safety, consequence: string }`: `null` (hết giờ) → `{ safety: timeoutSafety, consequence: 'Do dự quá lâu…' }`.
- `export function createCountdown({ seconds, now = () => performance.now(), onTick, onDone, life }): { pause(), resume(), remaining(): number }`
  - Tự `pause` khi `document.hidden` hoặc có modal khác mở; `resume` khi quay lại.
- Đạt khi `safety === 'safe'`. `'risky'` tính 1 lần sai nhưng hiện consequence nhẹ (không có hoạt cảnh lớn).

- [ ] **Step 1: Viết test thất bại:**
  - `test('resolveChoice hết giờ trả timeoutSafety')`
  - `test('Đồng hồ dừng khi tab ẩn và chạy tiếp khi hiện')`: `now` giả + `visibilitychange` giả. Ẩn 30 s không làm hết giờ.
  - `test('relaxed nhân đôi thời gian')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(puzzles): timed-choice with pause-safe countdown and relaxed mode`

### Task 7: Kind `route-pick` — chọn đường trên bản đồ

**Files:**
- Create: `web/src/engine/puzzles/route-pick.js`, `route-pick.css`, `tests/engine/puzzles/route-pick.test.mjs`

**Interfaces:**
- Dữ liệu: `{ kind: 'route-pick', prompt, image: string, nodes: Array<{ id, x, y, label? }>, edges: Array<{ from, to, hazard: null|'flood'|'landslide'|'rockfall', explain?: string }>, start: string, goal: string, hints, fail }`.
- `export function evaluateRoute(edges, path: string[], start: string, goal: string): { pass: boolean, connected: boolean, hazards: Array<{ from, to, hazard, explain }> }`
  - Cạnh vô hướng.
  - `pass` khi đường đi bắt đầu ở `start`, kết thúc ở `goal`, mọi bước là cạnh tồn tại và không cạnh nào có `hazard`.
- UI:
  - Nút tròn 44px trên ảnh tại các node; chạm lần lượt để vẽ đường (SVG polyline); chạm node cuối để lùi một bước.
  - Nộp sai → hậu quả theo `hazard` đầu tiên trên đường đi.

- [ ] **Step 1: Viết test thất bại:**
  - `test('evaluateRoute đạt với đường an toàn')`
  - `test('evaluateRoute báo cạnh nguy hiểm')`
  - `test('evaluateRoute báo đường không liền mạch')`
  - `test('Chạm node cuối để lùi một bước')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(puzzles): route-pick map puzzle kind`

### Task 8: Chương 3 thí điểm — nội dung mới + thoại ngắn gọn

**Files:**
- Modify: `web/src/chapters/ch03/data.js`, `web/src/chapters/ch03/index.js`
- Create: `tests/content/ch03-content.test.mjs`, `tests/content/dialogue-length.test.mjs` (dùng chung cho mọi chương; ban đầu chỉ bật cho `ch03`)

**Bảng chuyển đổi câu đố Chương 3:**

| Câu đố | Kind mới | Nội dung (bản nháp; bạn duyệt ở Step 4) |
|---|---|---|
| `ridge_entry` | `drag-order` | Giữ 3 bước bộ đàm; viết lại `hints` 3 tầng |
| `crack_zone` | `hazard-spot` trên `crack_zone` | `need: 3`. Targets: vết nứt vòng cung, bụi tre nghiêng bật rễ, nước đục sủi tăm. 2 decoys: vũng nước mưa trong, tảng đá phủ rêu cũ. Tọa độ lấy bằng `?pickcoords=1` |
| `mudflow_bend` | `timed-choice` 10 s | Tình huống: nước đục cuộn qua khúc cua, không rõ sâu. Lựa chọn: lội qua ngay (`danger`), dùng cành cây dò rồi bám gờ đá cứng (`safe`), đứng chờ ngay mép nước (`risky`). Sau đó mini-game bùn như cũ |
| `boulder_pass` | `route-pick` trên `boulder_pass` | 5–6 node; cạnh đường chính dưới chân dốc có `rockfall`; tuyến men sống đá gốc an toàn |
| (mới, đầu chương) | `pack-bag` | Trước khi lên sườn đồi: chọn đồ trong ba lô sức chứa 6: đèn pin, còi, áo mưa, nước, gậy dò (thiết yếu); điện thoại (hữu ích); cặp sách nặng, đồ chơi (vô ích hoặc quá tải) |

- Thoại: mọi câu ≤ 120 ký tự; thay từ nặng như "áp lực nước lỗ rỗng vượt ngưỡng" bằng "đất đã ngấm no nước, sắp trôi".
- Kết cục: `endings` 3 mức cho Chương 3 (đã tạo ở Task 1) được viết lại cho khớp nội dung mới.

- [ ] **Step 1: Viết test thất bại:**
  - `test('ch03 dùng đủ 5 kind mới')`: tập `kind` của `puzzles` ch03 ⊇ `{hazard-spot, drag-order, timed-choice, route-pick, pack-bag}`.
  - `test('Mọi câu thoại ch03 ≤ 120 ký tự')`
  - `test('Tọa độ hazard-spot và route-pick nằm trong [0,100]')`
  - `test('Mỗi route-pick có ít nhất một đường an toàn')`: BFS trên cạnh không `hazard` từ `start` tới `goal`.
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement** nội dung; lấy tọa độ bằng `?pickcoords=1`.
- [ ] **Step 4: Duyệt nội dung:** xuất `output/content-review-ch03.md` + ảnh chụp mỗi câu đố ở 390×844 và 1366×768. Bạn/giáo viên duyệt tính đúng đắn về an toàn thiên tai và ngôn ngữ phù hợp lứa tuổi. Sửa theo góp ý.
- [ ] **Step 5:** Run `npm test && npm run test:layout && npm run test:budget`. Expected: PASS.
- [ ] **Step 6: Commit** `feat(ch03): pilot new interactive puzzles and concise dialogue`

### Task 9: Telemetry trên máy + báo cáo cho giáo viên

**Files:**
- Create: `web/src/engine/telemetry.js`, `web/src/app/teacher-report.js`, `tests/engine/telemetry.test.mjs`
- Modify:
  - `puzzle-host.js`, `scene-runner.js`, `index.js`: phát sự kiện.
  - `web/src/app/router.js`: route `#/teacher/report`, chỉ khi `teacher === true`.

**Interfaces:**
- `export function createTelemetry(store: Store, { max = 2000, now = Date.now } = {}): { track(e: TelemetryEvent): void, events(): TelemetryEvent[], clear(): void }`
  - `TelemetryEvent = { t: number, type: 'scene_enter'|'puzzle_attempt'|'hint'|'puzzle_done'|'chapter_done', chapter: ChapterId, scene?: string, puzzle?: string, ok?: boolean, hintTier?: number, ms?: number, stars?: number }`
  - Lưu vào `store.telemetry`; vượt `max` thì bỏ sự kiện cũ nhất.
- `export function summarize(events): Record<ChapterId, { plays: number, completions: number, avgStars: number|null, puzzles: Record<puzzleId, { avgAttempts: number, hintRate: number, avgMs: number }>, dropOff: Record<sceneId, number> }>`
  - `dropOff`: số lượt có `scene_enter` cuối cùng tại cảnh đó mà không có `chapter_done` sau.
- `teacher-report.js`:
  - Bảng theo chương và câu đố.
  - Nút "Tải JSON" và "Tải CSV" (`Blob` + `a[download]`), "Xóa số liệu" (có hộp xác nhận).
  - Học lại từ `generateEducatorReport` trong `web/js/sau-con-mua-telemetry.js` để định dạng giống phần Sau Cơn Mưa.

- [ ] **Step 1: Viết test thất bại:**
  - `test('track giới hạn 2000 sự kiện, bỏ cũ nhất')`
  - `test('summarize tính avgAttempts, hintRate, avgStars')`: fixture 2 lượt chơi.
  - `test('summarize tính dropOff đúng cảnh')`
  - `test('Sự kiện không chứa văn bản người chơi nhập')`: mọi khóa thuộc danh sách trắng ở Interfaces.
  - `test('Route báo cáo chỉ mở khi ở chế độ giáo viên')`
- [ ] **Step 2:** Run `npm test`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4:** Run `npm test && npm run test:layout`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(teacher): on-device gameplay telemetry and report export`

### Task 10: Playtest vòng 1 (Chương 3)

**Files:**
- Create: `Docs/playtest/ch03-vong1.md` (kịch bản + biểu mẫu ghi chép), `Docs/playtest/ch03-vong1-ket-qua.md` (sau buổi test)

**Nội dung kịch bản:**
- 5–8 học sinh, dùng **điện thoại thật** của các em hoặc của trường.
- Chỉ dặn một câu "Hãy chơi Chương 3", không hướng dẫn thêm.
- Người quan sát ghi lại:
  - Chỗ bị kẹt quá 30 giây.
  - Câu đố phải hỏi người lớn.
  - Phản ứng khi thấy hậu quả.
- Sau khi chơi: 3 câu hỏi kiểm tra kiến thức an toàn (dấu hiệu sạt lở, xử lý khi gặp nước chảy xiết, chọn đường khi có đá lăn) + 2 câu cảm nhận ("Đoạn nào thích nhất?", "Đoạn nào chán/khó hiểu?").
- Xuất số liệu từ `#/teacher/report` của từng máy.

**Tiêu chí đạt để nhân rộng:**
- ≥ 80% học sinh hoàn thành chương không cần người lớn giúp.
- Thời gian chơi trung vị 8–15 phút.
- ≥ 70% trả lời đúng cả 3 câu kiến thức.
- Không câu đố nào có `avgAttempts` > 3.

- [ ] **Step 1:** Viết kịch bản và biểu mẫu; bạn duyệt.
- [ ] **Step 2:** Bạn tổ chức buổi playtest.
- [ ] **Step 3:** Tổng hợp kết quả + danh sách chỉnh sửa vào `ch03-vong1-ket-qua.md`. Nếu chưa đạt: sửa nội dung, lặp lại Task 8 Step 3–6 và playtest vòng 2.
- [ ] **Step 4: Commit** (`git add -f Docs/playtest`) `docs(playtest): chapter 03 round 1 protocol and findings`

### Task 11–14: Nhân rộng sang Chương 2, 4, 5, 1

**Chỉ bắt đầu khi Task 10 đạt tiêu chí.** Mỗi chương là **một task riêng**, làm đúng các bước của Task 8: test nội dung thất bại → nội dung → duyệt nội dung → `npm test` + `test:layout` + `test:budget` → commit `feat(chXX): interactive puzzles and concise dialogue`.

Bật `dialogue-length.test.mjs` cho chương đó trong cùng task.

| Task | Chương | Đề xuất chuyển đổi (bản nháp, duyệt trong task) |
|---|---|---|
| 11 | ch02 | `junction` → `route-pick` (3 con đường sơ tán trên bản đồ, tuyến gần nhất bị `flood`); `north` → `hazard-spot` (dấu hiệu tuyến dự phòng); `concrete` → `drag-order` (đội hình qua cầu); `gate` → `drag-order`; `highroad` → `route-pick` (nối mốc); thêm `timed-choice` khi nước tràn mặt cầu |
| 12 | ch04 | `village_outskirts` → `timed-choice` (gặp bùn lún); `isolation_post` → `timed-choice` (quay lại lấy đồ hay đi ngay → nguyên tắc tính mạng số 1); `bamboo_bridge` → `hazard-spot` (3 điểm dị thường của cầu, kết quả đưa vào phác đồ AI); `safe_ascent` → `drag-order` |
| 13 | ch05 | `summit_gate` → `drag-order`; `command_post` → `match-tap`; ca ngạt khí than (CO) trong y tế → `timed-choice` (mở cửa thông khí ngay); ca hạ thân nhiệt và vết thương → `drag-order`; `safe_hall` (bài tổng hợp) → chuỗi 5 câu, mỗi kind một câu |
| 14 | ch01 | Chuẩn bị rời lớp → `pack-bag` (gấu bông là lựa chọn cảm xúc: mang theo làm quá tải → `explain` nhẹ nhàng); nghe chuông báo động → `timed-choice`; giữ câu đố tủ khóa và bản đồ sơ tán hiện có, thêm `hints` 3 tầng |

---

**Ước lượng:**
- Task 1–9: 3–4 tuần, chưa tính thời gian bạn duyệt nội dung.
- Playtest: 1 tuần.
- Nhân rộng: khoảng 1 tuần/chương.

Nội dung giáo dục (tình huống, đáp án, giải thích) cần chuyên môn của bạn hoặc giáo viên. Phần code chỉ cung cấp khung để thể hiện.
