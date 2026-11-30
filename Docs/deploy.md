# Hướng dẫn deploy (HTTPS)

Kiến trúc đề xuất: phần tĩnh (`web/`) lên Cloudflare Pages, API Node (`server.js`) lên Render. Các giá trị `<tên-dự-án>` và `<api-host>` là chỗ giữ chỗ, thay bằng giá trị thật của bạn. Bạn tự tạo tài khoản và tự nhập `GEMINI_API_KEY` trên dashboard, không đưa key vào repo.

## 1. Cloudflare Pages (phần tĩnh)

- Kết nối repo, nhánh phát hành.
- Build command: để trống (không cần build).
- Thư mục xuất bản (build output directory): `web`.
- Sau deploy, địa chỉ có dạng `https://<tên-dự-án>.pages.dev`. Pages tự bật HTTPS, CDN và nén.

## 2. Render (API Node)

- Loại dịch vụ: Web Service, runtime Node.
- Start command: `node server.js`.
- Biến môi trường:
  - `HOST=0.0.0.0` (để Render truy cập được cổng; mặc định server chỉ nghe localhost).
  - `GEMINI_API_KEY=<khóa của bạn>`.
  - `ALLOWED_ORIGIN=https://<tên-dự-án>.pages.dev` (CORS chỉ cho origin của trang tĩnh).
- Render cấp `PORT` tự động; địa chỉ API có dạng `https://<api-host>`.
- Lưu ý gói miễn phí: dịch vụ "ngủ" sau khoảng 15 phút không có request, lần gọi đầu tiên khởi động lại mất 30–60 giây. `offline-fallback.js` che khoảng chờ này bằng câu trả lời dự phòng. Muốn API luôn sẵn sàng thì dùng gói trả phí.

## 3. Trỏ web sang API

1. Mở `web/js/api-config.js`, sửa `var BASE = '';` thành `var BASE = 'https://<api-host>';` (không có dấu `/` ở cuối).
2. Tăng `VERSION` trong `web/service-worker.js` (hiện là `2026.12.3`) để người chơi đã cài service worker nhận bản mới.
3. Commit, push; Pages tự deploy lại.

Service worker bỏ qua mọi URL có `/api/` nên lời gọi API khác origin không bị cache.

## 4. Kiểm tra sau deploy (làm sau khi đã deploy)

- Lighthouse mobile từng chương, ghi điểm Performance (mục tiêu >= 85).
- Thử trên một Android tầm thấp và một iPhone: tải lần đầu, tắt mạng rồi chơi tiếp, bộ đàm AI khi mất mạng dùng fallback.
- Kiểm tra trong DevTools rằng các request `/api/...` đi tới `https://<api-host>` và không dính lỗi CORS.
