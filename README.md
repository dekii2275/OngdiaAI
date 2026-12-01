# Game Giải Đố Cốt Truyện 2D — Cơn Mưa Lớn & Sau Cơn Mưa (Trọn Vẹn 5 Chương)

**Bản web tối ưu cho điện thoại với cảnh, thoại và danh sách việc có thể làm tách riêng.**

Dự án giáo dục tương tác 2D trên nền Canvas & HTML5/CSS3 hiện đại, hướng dẫn học sinh và thanh thiếu niên kỹ năng sống còn, sơ tán phòng tránh lũ quét, sạt lở đất và cứu hộ khẩn cấp tại miền núi Việt Nam.

Chơi trực tiếp tại `http://localhost:4173`:
- **Chương 01:** Lớp 4B trong giờ ra chơi mưa lớn (`web/index.html`)
- **Chương 02:** Ba con đường sơ tán (`web/chapter02.html`)
- **Chương 03:** Vết nứt sườn đồi và báo cho người lớn (`web/chapter03.html`)
- **Chương 04:** Giúp Minh đi cùng cô và chọn lối vòng (`web/chapter04.html`)
- **Chương 05:** Điểm danh, nhận diện tình huống cần trợ giúp và nhận chứng nhận (`web/chapter05.html`)
- **Phân đoạn "Sau Cơn Mưa":** Hành trình sư phạm dành cho học sinh Lớp 3–5 (`web/sau-con-mua.html`)

---

## 🌟 Các Trụ Cột Nâng Cấp Kiến Trúc (Core Innovations)

### 1. 🎙️ Động Cơ Giọng Đọc Phân Vai Voice TTS (Voice TTS Engine)
Tích hợp Web Speech Synthesis API với cấu hình âm điệu (`pitch`) và tốc độ (`rate`) thiết kế riêng cho **6 nhân vật**, mang lại trải nghiệm thoại nhập vai sống động:
- **Cô giáo Thảo (`thao`):** Giọng ấm áp, điềm tĩnh, chuẩn mực nhà giáo (`rate: 0.95`, `pitch: 1.05`).
- **Bác Mạnh cựu chiến binh (`manh`):** Trầm ấm, dứt khoát, phong thái người lính can trường (`rate: 0.9`, `pitch: 0.8`).
- **Trưởng làng Minh Anh (`minh_anh`):** Uy nghiêm, rành rọt, chỉ đạo quyết đoán (`rate: 0.95`, `pitch: 0.9`).
- **Bạn Minh (`minh`):** Hơi hoảng loạn, gấp gáp, cảm xúc trẻ thơ (`rate: 1.05`, `pitch: 1.2`).
- **Bạn Duyên (`duyen`):** Nhỏ nhẹ, lo lắng, cần sự chở che (`rate: 1.0`, `pitch: 1.3`).
- **Nhân vật người chơi (`ban`):** Đĩnh đạc, rõ ràng, dũng cảm (`rate: 1.0`, `pitch: 1.0`).
- **Điều khiển trực quan:** Nút HUD toggle âm thanh `[🔊 Giọng đọc: BẬT/TẮT]` hiện diện xuyên suốt 5 chương, lưu trạng thái tự động vào `localStorage`.

### 2. ⚡ Hiệu Ứng Đồ Họa Cảm Xúc (Dynamic FX & Atmosphere)
Mỗi phân cảnh đều được tăng cường hiệu ứng thị giác điện ảnh CSS/Canvas:
- **Screen Shake (Rung Chấn Địa Chấn):** Rung lắc khung nhìn mạnh mẽ khi xảy ra tiếng nổ sườn đồi, đá tảng sạt trượt chặn lối hoặc đá lăn nguy hiểm.
- **Sunrise Glow (Rạng Đông Hy Vọng):** Vầng hào quang bình minh tỏa sáng ấm áp trên đỉnh đồi xua tan đêm mưa bão kinh hoàng.
- **Hearth Fire (Ngọn Lửa Sưởi Ấm):** Ánh lửa bập bùng sinh động bên trong Nhà văn hóa cộng đồng, lan tỏa hơi ấm và niềm tin cho các nạn nhân được cứu sống.

### 3. Chơi bằng cảm ứng hoặc bàn phím

Trên điện thoại, các nút thao tác nằm dưới cảnh khi chơi dọc và cạnh cảnh khi chơi ngang. Những số trên ảnh tương ứng với các nút quan sát. Trên máy tính, người chơi có thể bấm trực tiếp trong cảnh hoặc dùng các phím điều khiển hiện trong game.

- **Chương 1:** Quyết định có đi cùng cô ngay hay xem sơ đồ và thử khóa tủ trong lớp.
- **Chương 2:** Xem các dấu hiệu chính, so sánh ba lối và đi cùng đoàn qua Cầu Bắc đã được kiểm tra trong câu chuyện.
- **Chương 3:** Quan sát ảnh cận cảnh, nhận diện dấu hiệu và báo cho người lớn.
- **Chương 4:** Chọn cách giúp Minh, báo về cầu hỏng và đi theo lối vòng đã được kiểm tra trong câu chuyện.
- **Chương 5:** Xác nhận đủ người, nhận diện lúc cần báo người lớn và ôn nhanh để nhận chứng nhận.

### 4. Hội thoại và nhận xét tùy chọn

Luồng chơi chính dùng các lựa chọn có phản hồi trong game. Một số cảnh cho gửi thêm lời giải thích, nhắn qua bộ đàm hoặc soạn báo cáo để nhận phản hồi từ máy chủ. Nhận dạng giọng nói phụ thuộc vào khả năng hỗ trợ của trình duyệt.

### 5. 📜 Giấy Chứng Nhận Vinh Danh Cá Nhân Hóa (Personalized Certificate)
Sau phần ôn cuối Chương 5, game cấp chứng nhận và lưu lời khen (`certPraise`) cùng tiến trình trên trình duyệt để có thể mở lại.

---

## 🗺️ Tóm Tắt Trọn Vẹn 5 Chương Cốt Truyện

```
[Chương 1: Lớp 4B Trong Mưa Lớn]
       │
       ▼ (Bàn giao Handoff: Quyết định ba lô & gấu bông)
[Chương 2: Ba Con Đường Sơ Tán]
       │
       ▼ (Đánh giá dòng lũ & Vượt Cầu Bắc)
[Chương 3: Vết Nứt Sườn Đồi & Cứu Hộ Địa Chất]
       │
       ▼ (Bộ đàm AI kênh Trưởng làng & Can ngăn Bác Mạnh)
[Chương 4: Chia Cắt & Cứu Bạn Học]
       │
       ▼ (Giúp Minh đi cùng cô, báo cầu hỏng và chọn lối vòng)
[Chương 5: Đỉnh Đồi An Toàn & Tổng Kết Toàn Tuyến]
       │
       ▼ (Điểm danh, nhận diện tình huống cần giúp và ôn nhanh)
[CHỨNG NHẬN CHIẾN SĨ AN TOÀN PHÒNG CHỐNG THIÊN TAI]
```

---

## 🛠️ Hướng Dẫn Cài Đặt & Khởi Chạy

### 1. Cài Đặt Môi Trường
Yêu cầu: Node.js phiên bản $\ge 18.0.0$.
```powershell
# Cài đặt dependencies
npm install

# Cấu hình khóa API Google Gemini trong file .env (nếu có):
# GEMINI_API_KEY=your_actual_gemini_api_key
```

Các lựa chọn chính trong game hoạt động khi máy chủ AI chưa cấu hình hoặc không phản hồi.

### 2. Chạy Ứng Dụng
```powershell
npm start
```
Mở trình duyệt truy cập: `http://localhost:4173`

---

**Quy tắc phát hành:** tăng `VERSION` trong `web/service-worker.js` mỗi lần phát hành thay đổi trong `web/`, để người chơi nhận bản mới và cache cũ bị xóa.

## 🧪 Hệ Thống Kiểm Thử Tự Động Toàn Diện (Full Test Suite)

Dự án sở hữu bộ kiểm thử tự động toàn diện với **160+ bài kiểm thử** (Node.js Test Runner tiêu chuẩn), bao quát:
- Tính hợp lệ của cấu trúc dữ liệu hành trình 5 chương (`journey.js`).
- Động cơ TTS phân vai 6 nhân vật và điều khiển phát âm thanh.
- Tính chính xác của cả 4 Router Backend AI (Gemini Live & Fallback).
- Kiểm tra toàn vẹn tài sản đồ họa (ảnh chân dung nhân vật, hình nền 2D WebP).
- Luồng kiểm thử hồi quy tích hợp E2E từ Chương 1 đến Chương 5 (`tests/full-5-chapters-regression.test.cjs`).

Chạy lệnh kiểm thử:
```powershell
npm test
```
Các bài kiểm tra trên Chrome có thể chạy bằng `npm run test:browser` và `npm run test:chapter02` khi server đang chạy. `npm run test:budget` tự khởi động server cục bộ để đo tải mở đầu.
