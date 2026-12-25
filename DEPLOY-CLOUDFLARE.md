# Hướng dẫn triển khai lên Cloudflare Pages (`pages.dev`)

Ứng dụng đã được cấu hình sẵn **Cloudflare Pages Functions** (`functions/`) và **KV** (`APP_KV`) để chạy đầy đủ mọi tính năng trên `*.pages.dev`: đăng nhập token, tạo/thu hồi link mời, chỉnh cổng **Không OK** đồng bộ nhiều người, cấu hình **Domain uy tín — cổng tổng duy nhất**, và khóa truy cập trực tiếp `/g/:slug`.

## Các bước triển khai (khoảng 2 phút)

1. **Đưa mã nguồn lên GitHub** (dùng nút **GitHub** trong công cụ).
2. Vào **Cloudflare Dashboard → Workers & Pages → Create → Pages → Connect to Git**, chọn repo vừa đẩy.
3. Điền cấu hình build:
   - **Framework preset**: `Vite`
   - **Build command**: `npm run build`
   - **Build output directory**: `dist`
4. Vào **Storage & Databases → KV → Create a namespace**, tạo một KV mới (ví dụ: `tra-cuu-cong-kv`).
5. Quay lại project Cloudflare Pages → **Settings → Functions → KV namespace bindings → Add binding**:
   - **Variable name**: `APP_KV` *(phải gõ đúng tên này)*
   - **KV namespace**: chọn KV vừa tạo
6. Bấm **Save** rồi **Retry deployment** (hoặc **Deployments → Retry**).
7. *(Tùy chọn)* Vào **Settings → Environment variables**, thêm bí mật `OWNER_TOKEN` nếu muốn cố định mã Admin từ bảng điều khiển Cloudflare.

## Lưu ý quan trọng
- **Không** kéo thả riêng thư mục `dist/` lên Pages nếu muốn dùng đăng nhập/đồng bộ dữ liệu, vì cách kéo thả thủ công sẽ bỏ qua thư mục `functions/`.
- Sau khi triển khai lần đầu bằng cách kết nối GitHub, mở link `https://<ten-du-an>.pages.dev`, tạo mã **Admin** mới (dữ liệu trên Cloudflare KV độc lập với bản xem thử cũ).
