# Hướng dẫn triển khai lên Cloudflare (`workers.dev` / `pages.dev`)

Mã nguồn đã được cấu hình chạy trực tiếp bằng **`npx wrangler deploy`** trên **Cloudflare Workers & Pages** (tự chạy `npm run build` tạo thư mục `dist/` và chạy backend Edge qua `worker.ts`).

## Các bước triển khai

1. **Đẩy mã nguồn mới lên GitHub** (bấm nút **GitHub** trong công cụ).
2. Vào **Cloudflare Dashboard → Workers & Pages → `thanhsangdev1888` → Deployments → Retry build** (hoặc chờ tự động build lại).
   - **Build command**: để trống hoặc `npm run build` (file `wrangler.toml` đã tự gọi `npm run build`).
   - **Deploy command**: `npx wrangler deploy`.
3. Tạo KV nếu chưa có: **Storage & Databases → KV → Create a namespace** (ví dụ: `tra-cuu-cong-kv`).
4. Gắn KV vào Worker: **Settings → Bindings (hoặc Variables and Secrets) → Add → KV namespace**:
   - **Variable name**: `APP_KV` *(phải gõ đúng tên này)*
   - **KV namespace**: chọn KV vừa tạo
5. *(Tùy chọn)* Thêm Secret tên `OWNER_TOKEN` nếu muốn cố định mã Admin.
6. Bấm **Deploy** để áp dụng binding.
