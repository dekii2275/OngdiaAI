# Báo cáo hiện trạng & hướng phát triển — Game "Cơn Mưa Lớn" (OngdiaAI)

**Ngày đánh giá:** 30/11/2026
**Nhánh:** `feat/2D-chapters-enhanced` (commit `413d8f4`)
**Mục tiêu sản phẩm:** chơi được trên web ở cả điện thoại và máy tính.
**Cách đánh giá:** chạy game thật trên trình duyệt ở kích thước điện thoại (390×780 dọc và 800×370 ngang), đo dung lượng tải bằng Performance API, đọc mã nguồn (HTML/CSS/JS, server, service worker), chạy bộ test (`npm test`: 198/198 pass).

---

## 1. Tóm tắt

| # | Vấn đề bạn gặp | Nguyên nhân gốc (đã xác minh) | Mức độ |
|---|---|---|---|
| 1 | Chèn lấn hình trên điện thoại | Hai bộ nút điều khiển hiện cùng lúc; UI (thoại, HUD, nút) đặt `position:absolute/fixed` **đè lên** khung cảnh tỉ lệ cố định; banner "xoay ngang" che tiêu đề; mỗi chương một bộ CSS với breakpoint khác nhau | **Nghiêm trọng** |
| 2 | Lag, không thấy hình | Chương 1 tải **24,5 MB** chỉ để vào màn đầu (Chương 2: 14,4 MB). Ảnh PNG 1,5–3,3 MB/ảnh, độ phân giải gấp 5–10 lần kích thước hiển thị. Server không nén, không cache | **Nghiêm trọng** |
| 3 | Chức năng chưa hoàn thiện | 5 chương là 5 "game" riêng (5 file JS 50–66 KB, code lặp lại) nên tính năng mới vá không đều giữa các chương | Cao |
| 4 | Màn chơi chưa hấp dẫn | Vòng lặp chỉ là "bấm điểm nóng → đọc thoại → câu đố trắc nghiệm". Chỉ có 2 dạng câu đố; gợi ý nói thẳng đáp án; trả lời sai không có hậu quả | Cao |

**Ba việc có tác động lớn nhất, làm được ngay (1–3 ngày):**
1. Nén và thu nhỏ ảnh (PNG → WebP, đúng kích thước): ước tính **24,5 MB → khoảng 1–2 MB** mỗi chương.
2. Bỏ bộ nút điều khiển trùng lặp; chỉ hiện D-pad khi đang ở cảnh di chuyển và khi thiết bị có màn hình cảm ứng.
3. Đưa game lên hosting tĩnh có HTTPS + CDN + nén (Cloudflare Pages/Netlify/Vercel), API chạy riêng.

---

## 2. Vấn đề 1 — Chèn lấn giao diện trên điện thoại

### 2.1 Bằng chứng (ảnh chụp lúc đánh giá)

| Chương 1 — màn chào (dọc) | Chương 1 — đang chơi (dọc) | Chương 3 — màn chào (dọc) |
|---|---|---|
| ![](img/m01-ch01-title-portrait.jpg) | ![](img/m02-ch01-play-portrait.jpg) | ![](img/m03-ch03-title-portrait.jpg) |

**Chương 3 — đang chơi (ngang 800×370):**

![](img/m04-ch03-play-landscape.jpg)

Quan sát được:
- **Hai D-pad chồng lên nhau ở Chương 1**: bộ nút cũ `#touch-controls` vẫn nằm trong [index.html:92](../../web/index.html), và bộ mới `MobileControls` được gắn thêm bằng [game.js:810](../../web/js/game.js). Các mũi tên cũ và mới đè lên nhau.
- **D-pad và nút "CHỌN" hiện cả ở màn chào và lúc đọc thoại**: chúng che chữ, che link "Phân đoạn Sau Cơn Mưa", che nút "Tiếp tục". Ở chế độ ngang, D-pad đè lên chân dung nhân vật và hộp thoại.
- **Banner "Xoay ngang màn hình"** là `position: fixed; top: 0` nên che thanh tiêu đề và chữ "Cơn Mưa" ([mobile-layout.css](../../web/mobile-layout.css)). Banner hiện lại mỗi phiên. Nhưng khi xoay ngang thì giao diện còn vỡ nặng hơn, tức là banner hướng người chơi vào trạng thái tệ hơn.
- **Thanh tiêu đề Chương 3 bị tràn ngang**: các nút "Âm thanh: tắt", "Giọng đọc: bật" bị cắt.
- **Nhãn điểm nóng chồng nhau** ở màn hình nhỏ ("Tiến vào Vùng Nứt Đất" đè lên "Bộ đàm").
- Chữ "09:00" mờ phía sau nội dung màn chào (lớp hiệu ứng chưa được ẩn).

### 2.2 Nguyên nhân kỹ thuật

1. **Mô hình bố cục "mọi thứ nằm trên ảnh nền"**: `.stage` có tỉ lệ cố định (`aspect-ratio: 16/10`; ở ≤650px đổi thành `3/4` + `min-height: 510px`), và `.world` cố định rộng 750px. Hộp thoại (`min-height: 120–150px`), HUD, panel, điểm nóng đều `position: absolute` **bên trong** stage. Khi màn hình thấp (điện thoại xoay ngang, stage chỉ còn khoảng 220px cao: `calc(100svh - 150px)`), các lớp này bắt buộc phải chồng lên nhau.
2. **Điều khiển cảm ứng `position: fixed` nằm ngoài luồng bố cục** ([mobile-controls.css](../../web/mobile-controls.css)): D-pad 140×140px luôn đè lên nội dung, không có vùng dành riêng.
3. **Mỗi chương một bộ CSS riêng, breakpoint không thống nhất**: 650 / 700 / 760 / 768 / 840 / 1000px rải trong 11 file CSS. Sau đó [mobile-layout.css](../../web/mobile-layout.css) vá chồng lên bằng nhiều `!important`. Sửa một chỗ dễ làm vỡ chỗ khác.
4. **Chữ quá nhỏ**: có cỡ chữ 4px, 5px, 6–8px (nhãn poster, eyebrow, safe-card). Trên điện thoại gần như không đọc được.
5. **Tích hợp không đồng đều**: Chương 1 có 2 bộ nút, Chương 2 chỉ có bộ nút cũ, Chương 3–5 có bộ nút mới.
6. **Bộ test không bắt được lỗi giao diện**: 198 test đều là unit test Node (kiểm tra dữ liệu, chuỗi, cấu trúc HTML). Chưa có test chụp màn hình hay kiểm tra chồng lấn ở kích thước điện thoại. Vì vậy test "100% pass" nhưng giao diện vẫn vỡ.

---

## 3. Vấn đề 2 — Tải dữ liệu nặng, lag, không thấy hình

### 3.1 Số đo thực tế (lần tải đầu, chưa cache)

| Trang | Số request | Dung lượng tải |
|---|---|---|
| Chương 1 (`index.html`) — vào đến màn đầu tiên | 37 | **24,5 MB** |
| Chương 2 (`chapter02.html`) — màn chào | 26 | **14,4 MB** |
| Chương 3 (`chapter03.html`) — màn chào | 25 | 5,4 MB |

Toàn bộ thư mục `web/` nặng **68 MB**, trong đó ảnh PNG chiếm **53,7 MB**.

Thời gian tải ước tính cho riêng Chương 1:
- 4G vùng núi (khoảng 5 Mbps): khoảng **40 giây**.
- 3G hoặc sóng yếu (khoảng 1 Mbps): **hơn 3 phút**.

Trong thời gian đó người chơi chỉ thấy màn hình trống, đúng với hiện tượng "không thấy hình".

### 3.2 Các file nặng nhất và mức lãng phí

| Loại ảnh | Ví dụ | Kích thước gốc | Dung lượng | Hiển thị thực tế trên điện thoại |
|---|---|---|---|---|
| Nền Chương 1 (ngoài trời) | `map/background + nhà.png` | — | **3,9 MB** | Lấy thẳng từ thư mục ảnh gốc `map/` |
| Nền Chương 2 (8 ảnh) | `chapter02/junction.png`… | 1672×941 | **3,0–3,3 MB/ảnh** | Khoảng 390px rộng |
| Nền lớp học / hành lang | `classroom.png`, `hallway.png` | 1536×1024 | 2,5 / 3,2 MB | Khoảng 390px rộng |
| Sprite nhân vật | `characters/*/idle.png`, `walk-*.png` | 1024×1536 | **1,4–1,7 MB/ảnh** | Cao khoảng 100–160px |
| Chân dung thoại | `characters/*/portrait.png` | 1254×1254 | **1,4–1,9 MB/ảnh** | **57×65px** |

Ngoài dung lượng mạng còn có **bộ nhớ RAM**:
- Mỗi ảnh 1024×1536 sau khi giải nén chiếm khoảng 6 MB RAM.
- Chương 1 nạp khoảng 14 ảnh lớn, tức **gần 90 MB RAM** chỉ cho ảnh.
- Trên Android tầm thấp (2–3 GB RAM), trình duyệt có thể tự tải lại tab hoặc không vẽ được ảnh.

Chương 1 còn tải trước sprite của **nhân vật chương khác** (Bác Mạnh, Trưởng làng Minh Anh) dù chưa cần.

### 3.3 Server và cache

- [server.js](../../server.js):
  - Không nén gzip/brotli.
  - Mọi file trả về `Cache-Control: no-cache` nhưng **không có ETag/Last-Modified**, nên mỗi lần mở lại trình duyệt phải tải lại toàn bộ (trừ khi service worker đã lưu).
  - Server chỉ lắng nghe `127.0.0.1`, không có HTTP/2. Phù hợp chạy thử trên máy, chưa phù hợp để phục vụ thật.
- [service-worker.js](../../web/service-worker.js):
  - Chỉ hoạt động trên **HTTPS** (hoặc localhost). Nếu mở qua `http://<IP-máy>:4173` trên điện thoại thì không có offline và không có cache.
  - Dùng cache-first cho cả HTML với tên cache cố định `v1`. Sau khi cập nhật game, máy đã cài sẽ **kẹt ở phiên bản cũ**.
  - Lưu mọi ảnh theo yêu cầu mà không giới hạn, có thể chiếm vài chục MB bộ nhớ máy.
  - App shell thiếu các file `chapter02–05.js`.
- Font dạng `.ttf` (khoảng 480 KB tổng), chưa chuyển `.woff2` và chưa cắt bớt (subset) cho tiếng Việt.
- Mỗi chương là một trang HTML riêng, nên chuyển chương là tải lại toàn bộ trang.

### 3.4 Hiệu năng khi chạy

- Hiệu ứng mưa (canvas) và vòng `requestAnimationFrame` chạy liên tục suốt chương, kể cả khi người chơi chỉ đang đọc thoại hoặc làm câu đố.
- Chương 1 có thêm vòng lặp nhân vật/camera chạy liên tục.
- Chưa có chế độ đồ họa thấp cho máy yếu.
- Kết hợp với ảnh rất lớn (mục 3.2), hậu quả là điện thoại nóng, tốn pin, giật khung hình.

---

## 4. Vấn đề 3 — Chức năng chưa hoàn thiện

1. **Kiến trúc phân mảnh**: [game.js](../../web/js/game.js) (64 KB), [chapter02.js](../../web/js/chapter02.js) (66 KB), [chapter03.js](../../web/js/chapter03.js), [chapter04.js](../../web/js/chapter04.js), [chapter05.js](../../web/js/chapter05.js) (khoảng 50 KB mỗi file). Mỗi file tự viết lại phần hiển thị cảnh, hội thoại, modal, lưu game, hiệu ứng mưa, điều khiển. Hệ quả:
   - Mỗi tính năng phải làm 5 lần và thường lệch nhau (ví dụ điều khiển cảm ứng ở mục 2.2).
   - Lỗi sửa ở chương này vẫn còn ở chương khác.
2. **Tiến trình và điều hướng**:
   - Màn chào Chương 1 có link đi thẳng tới mọi chương, nên bỏ qua được tiến trình.
   - Mỗi chương lưu `localStorage` riêng.
   - Chưa có menu chính, màn chọn chương có khóa/mở hay chế độ giáo viên thống nhất.
3. **Phụ thuộc nền tảng khi dùng trên điện thoại** (cần kiểm tra trên máy thật):
   - Giọng đọc TTS tiếng Việt phụ thuộc giọng có sẵn trên máy. Nhiều máy Android hoặc trình duyệt không có giọng `vi-VN`.
   - Nhận giọng nói (Web Speech API) không có trên Firefox, hạn chế trên iOS, và trên Chrome cần mạng, nên không chạy offline.
4. **AI**:
   - Cần server Node + khóa Gemini. Khi mất mạng, game chuyển sang luật dự phòng ([offline-fallback.js](../../web/js/offline-fallback.js)).
   - Timeout 8 giây là hợp lý, nhưng giao diện chờ trên điện thoại cần thể hiện rõ hơn.
   - Ô nhập tự do trên điện thoại khó dùng với học sinh nhỏ tuổi.
5. **Thiếu cài đặt cho thiết bị yếu**: chất lượng đồ họa, cỡ chữ, tốc độ chữ chạy, tắt hiệu ứng rung/mưa.
6. **Rác dự án**:
   - Thư mục Unity `Assets/`, `Packages/`, `ProjectSettings/` gần như rỗng (chỉ có `.gitkeep`).
   - Thư mục `map/` (20 MB ảnh gốc) đang được phục vụ trực tiếp cho người chơi.
   - Hai file trùng `result_2211` và `result_2211.md`.

---

## 5. Vấn đề 4 — Màn chơi chưa hấp dẫn, tương tác yếu

**Vòng lặp hiện tại:** chạm điểm nóng → đọc thoại → mở câu đố → chọn đáp án → sang cảnh. Đây là cấu trúc "bài trắc nghiệm có hình nền" hơn là một trò chơi.

Phân tích từ dữ liệu câu đố ([chapter03-puzzles.js](../../web/js/chapter03-puzzles.js) và các chương khác):
- **Chỉ có 2 dạng câu đố** cho 16 câu đố của Chương 2–5:
  - *Sắp xếp thứ tự 3 thẻ*.
  - *Ghép 3 cặp* bằng ô chọn `<select>` (rất khó thao tác trên điện thoại).
- **Gợi ý tiết lộ đáp án**. Ví dụ câu "Khởi động bộ đàm": gợi ý ghi đúng nguyên thứ tự *Bật nguồn → Chọn tần số → Báo cáo*.
- **Sai không có hậu quả**: chỉ hiện "thử lại", thử vô hạn, không ảnh hưởng điểm, kết cục hay câu chuyện ([chapter03.js:690](../../web/js/chapter03.js)). Người chơi có thể đoán bừa đến khi đúng, nên bài học không đọng lại.
- **Ít quyết định thực sự**:
  - Gần như không có lựa chọn rẽ nhánh dẫn tới kết quả khác.
  - Áp lực thời gian chỉ có ở Chương 1 ("thời gian an toàn").
- **Mini-game di chuyển (WASD, cầu tre)** là phần "game" nhất, nhưng trên điện thoại điều khiển bằng D-pad nhỏ, đè lên cảnh, nên trải nghiệm kém đúng ở chỗ đáng lẽ hấp dẫn nhất.
- **Văn bản dài, giọng văn nặng** ("chuẩn nghi thức quốc phòng", "áp lực nước lỗ rỗng vượt ngưỡng") so với đối tượng học sinh tiểu học / THCS.
- **Thiếu phản hồi cảm xúc**: không thấy hậu quả trực quan của lựa chọn sai (ví dụ cảnh đất sạt, nước dâng), ít âm thanh phản hồi khi chạm.

---

## 6. Hướng phát triển — lộ trình đề xuất

### Giai đoạn 0 — Sửa nhanh, tác động lớn (1–3 ngày)

**Tối ưu ảnh (ưu tiên số 1):**
- Chuyển toàn bộ PNG sang **WebP** (hoặc AVIF), resize đúng nhu cầu:
  - Ảnh nền: 1280px (desktop) + 720px (điện thoại), chọn bằng `image-set()` / `srcset`.
  - Sprite nhân vật: cao khoảng 480px.
  - Chân dung: 256×256.
- Ước tính: mỗi chương còn **khoảng 1–2 MB**, toàn bộ game dưới 10 MB.
- Đưa ảnh nền Chương 1 vào `web/assets/` và ngừng phục vụ thư mục `map/`.
- Chỉ tải nhân vật của chương đang chơi; tải trước ảnh của **cảnh kế tiếp** khi rảnh.

**Sửa chèn lấn:**
- Xóa `#touch-controls` cũ ở [index.html](../../web/index.html), dùng một bộ `MobileControls` cho cả 5 chương.
- Chỉ hiện D-pad khi `(pointer: coarse)` **và** đang ở chế độ di chuyển tự do. Ẩn ở màn chào, khi đọc thoại, khi mở modal.
- Bỏ banner xoay ngang dạng `fixed` (hoặc biến thành thông báo nhỏ không che nội dung).
- Sửa tràn thanh tiêu đề Chương 3–5 (gộp các nút vào menu ⚙).
- Nâng cỡ chữ tối thiểu lên 12px.

**Hạ tầng:**
- Deploy phần tĩnh lên hosting có HTTPS + CDN + nén tự động.
- Gắn tên file kèm mã băm để cache dài hạn (`immutable`).
- Tách API AI thành serverless function hoặc server riêng.

**Service worker:**
- Đánh số phiên bản cache theo bản build.
- HTML dùng network-first; ảnh dùng cache-first có giới hạn.
- Precache theo từng chương khi người chơi vào chương đó.

**Font và vòng lặp:**
- Chuyển font sang `.woff2` và subset tiếng Việt.
- Tạm dừng hoặc giảm mật độ mưa khi đang mở thoại/modal.
- Thêm cờ "đồ họa thấp" để tắt mưa và rung màn hình trên máy yếu.

### Giai đoạn 1 — Bố cục mobile-first thật sự (1–2 tuần)

1. **Đổi mô hình bố cục thành 2 vùng thay vì "đè lên ảnh"**:
   - *Điện thoại dọc*: vùng cảnh ở trên (tỉ lệ 4:3 hoặc 1:1, có thể kéo ngang để xem), vùng tương tác ở dưới (thoại, lựa chọn, nút) **không chồng lên cảnh**.
   - *Điện thoại ngang / máy tính*: cảnh bên trái, bảng tương tác bên phải hoặc thoại thu gọn ở đáy.
   - D-pad nằm trong vùng tương tác, không `fixed` đè cảnh.
2. **Một hệ thống CSS dùng chung**: design tokens (màu, cỡ chữ `clamp()`, khoảng cách), 3 breakpoint thống nhất (≤600, 601–1024, >1024 px), loại bỏ `!important`.
3. **Điểm nóng thân thiện cảm ứng**:
   - Biểu tượng tròn ≥ 44px, nhãn chỉ hiện khi chạm.
   - Thêm danh sách "Việc có thể làm" ở vùng tương tác cho người khó nhìn ảnh.
4. **Kiểm thử giao diện tự động**:
   - Dùng Playwright chụp mỗi chương ở 360×640, 390×844, 844×390, 768×1024, 1366×768.
   - Viết script kiểm tra **hai phần tử tương tác không được giao nhau** (so bounding box).
   - Đưa vào `npm test` để lỗi chèn lấn không quay lại.
5. Đo bằng Lighthouse chế độ mobile (mạng 4G chậm) cho từng chương.

### Giai đoạn 2 — Hợp nhất kiến trúc (2–4 tuần)

1. **Một engine dùng chung**:
   - Các thành phần: Scene, Hotspot, Dialogue, Puzzle, Inventory, Save, Input, Audio, FX.
   - 5 chương chỉ còn là **dữ liệu** (JSON/JS data như `chapterXX-data.js` hiện có).
   - Ước tính bỏ được hơn 60% code lặp.
2. **Ứng dụng một trang (SPA)**: chuyển chương không tải lại trang; dùng Vite để đóng gói, băm tên file, tách code theo chương.
3. **Hệ thống tiến trình thống nhất**:
   - Một file lưu, màn chọn chương có khóa/mở.
   - **Chế độ giáo viên** mở toàn bộ chương và xem kết quả lớp.
4. **Cài đặt**: chất lượng đồ họa (tự hạ trên máy yếu dựa vào `navigator.deviceMemory`), cỡ chữ, tốc độ chữ, tắt hiệu ứng.
5. **Giữ hướng DOM + Canvas hiện tại** vì phù hợp game phiêu lưu điểm-chạm. Riêng các mini-game hành động (cầu tre, dẫn đoàn, mưa bùn) viết thành module canvas độc lập để tái dùng.

### Giai đoạn 3 — Nâng chất lượng gameplay (liên tục, song song)

1. **Câu đố "chạm vào thế giới" thay cho trắc nghiệm**:
   - *Tìm dấu hiệu nguy hiểm*: chạm trực tiếp lên vết nứt, cây nghiêng, nước đục trong ảnh (kiểu "tìm điểm khác").
   - *Chuẩn bị ba lô*: kéo-thả đồ vào ba lô có giới hạn trọng lượng (đèn pin, áo mưa, nước — bỏ lại gấu bông, tiền…).
   - *Chọn đường đi trên bản đồ*: vẽ tuyến sơ tán, hệ thống mô phỏng nước dâng theo thời gian.
   - *Ra quyết định có thời gian*: nước dâng hoặc đá lăn theo đồng hồ, chọn nhanh trong 5–10 giây.
   - Bỏ `<select>`; mọi thao tác đều chạm/kéo bằng một ngón tay.
2. **Hậu quả có ý nghĩa**:
   - Chọn sai: phát **cảnh minh họa hậu quả** ngắn (đất sạt, bạn bị kẹt), NPC phản ứng, rồi giải thích vì sao, sau đó cho làm lại.
   - Hệ thống **3 sao / thời gian an toàn** cho mỗi chương.
   - Kết thúc có mức độ: cả nhóm an toàn / có người bị thương nhẹ / phải chờ cứu hộ.
3. **Gợi ý 3 tầng**: gợi hướng → gợi ý cụ thể → đáp án. Mỗi tầng trừ sao. Không bao giờ ghi thẳng đáp án ở tầng 1.
4. **Nhịp chơi ngắn cho điện thoại**:
   - Mỗi cảnh ≤ 3 phút, gồm 1 tương tác chính và tối đa 1 tương tác phụ.
   - Thoại tối đa 2 dòng mỗi khung, rút gọn từ ngữ cho đúng lứa tuổi.
   - Có thể lưu giữa chừng bất cứ lúc nào.
5. **Phần thưởng và sưu tầm**: huy hiệu kỹ năng ("Nhận biết sạt lở", "Sơ cứu"), sổ tay kỹ năng mở dần, chứng nhận cuối khóa (đã có, giữ lại).
6. **AI có kiểm soát**:
   - Ưu tiên lựa chọn bằng nút; ô nhập tự do và giọng nói là tùy chọn.
   - AI dùng để NPC phản ứng tự nhiên với lựa chọn và chấm phần tự luận cuối chương.
   - Mọi luồng chính đều chơi được offline.
7. **Đo lường và playtest**:
   - Ghi telemetry: thời gian mỗi cảnh, số lần sai từng câu, nơi người chơi bỏ cuộc. Đưa lên dashboard giáo viên (đã có nền tảng ở `sau-con-mua-telemetry.js`).
   - Playtest với 5–8 học sinh mỗi vòng, trên **điện thoại thật** của các em.

---

## 7. Chỉ tiêu nghiệm thu đề xuất

| Chỉ tiêu | Hiện tại | Mục tiêu |
|---|---|---|
| Dung lượng tải lần đầu mỗi chương | 5,4 – 24,5 MB | **≤ 2 MB** |
| Thời gian thấy hình đầu tiên (LCP) trên 4G chậm | Ước tính hơn 30 giây (Chương 1) | **< 3 giây** |
| Lighthouse Performance (mobile) | Chưa đo | **≥ 85** |
| Phần tử tương tác chồng lấn ở 5 kích thước chuẩn | Có (xem ảnh) | **0**, kiểm tra tự động |
| Cỡ chữ nhỏ nhất | 4 px | ≥ 12 px |
| Chơi offline sau lần tải đầu (HTTPS) | Một phần | Toàn bộ luồng chính |
| Máy Android tầm thấp (3 GB RAM) | Lag, mất hình | Mượt, không tải lại tab |
| Số dạng tương tác/câu đố | 2 | ≥ 5 |

---

## 8. Việc nên làm ngay trong tuần này

1. Viết script chuyển đổi ảnh (dùng `sharp` hoặc `squoosh`): PNG → WebP đúng kích thước. Cập nhật đường dẫn trong CSS/JS. Đo lại dung lượng.
2. Gỡ bộ nút cảm ứng trùng lặp; ẩn D-pad ngoài chế độ di chuyển; bỏ banner xoay ngang dạng che phủ.
3. Thêm test Playwright chụp màn hình 5 kích thước cho 5 chương, kèm kiểm tra chồng lấn.
4. Deploy bản thử lên hosting HTTPS và kiểm tra trên 2–3 điện thoại thật (1 Android tầm thấp, 1 iPhone).
5. Chọn 1 chương (gợi ý: Chương 3) làm **chương mẫu** cho gameplay mới: 1 câu đố "tìm dấu hiệu trên ảnh" + hậu quả khi sai + gợi ý 3 tầng. Playtest trước khi nhân rộng.

---

## Phụ lục A — Số liệu đo

- Kích thước đo: điện thoại dọc 390×780, điện thoại ngang 800×370 (Chromium, giả lập kích thước). Chưa thử trên máy thật.
- Dung lượng: `performance.getEntriesByType('resource')` cộng `encodedBodySize`, tải lần đầu không cache.
- `npm test`: 198 pass / 0 fail (unit test Node; không bao gồm kiểm tra giao diện).
- Thư mục `web/`: 68 MB (PNG 53,7 MB, WebP 12,3 MB). Thư mục `map/`: 20 MB.

## Phụ lục B — File liên quan chính

- Bố cục: [styles.css](../../web/styles.css), [mobile-layout.css](../../web/mobile-layout.css), [mobile-controls.css](../../web/mobile-controls.css), `chapter02–05.css`
- Điều khiển: [mobile-controls.js](../../web/js/mobile-controls.js), [input-adapter.js](../../web/js/input-adapter.js), [mobile-viewport.js](../../web/js/mobile-viewport.js)
- Tải và cache: [server.js](../../server.js), [service-worker.js](../../web/service-worker.js)
- Logic chương: [game.js](../../web/js/game.js), `chapter02–05.js`, `chapter0X-data.js`, `chapter0X-puzzles.js`
