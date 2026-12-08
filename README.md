# LOCK TF IN — Lịch Ngày & Quản Lý Dự Án Theo Giai Đoạn

App lên kế hoạch cá nhân chạy trên **Mac (Tauri v2 / Rust)** và **iPhone (Web App / PWA)** với Supabase đồng bộ thời gian thực & Web Push:

- **Trang chủ 2 khối:**
  1. **Lịch Tháng & To-do theo ngày** (mặc định mở Today): hiển thị song song **Task thuộc Dự án** và **Việc riêng chỉ tồn tại trong ngày**.
  2. **Tiến độ các Dự án:** Dự án xuyên nhiều tháng $\to$ các **Giai đoạn** có mốc `[start_date, end_date]` $\to$ các **Task nhỏ** đặt vào ngày trong giai đoạn.
- **Cân chỉnh Giai đoạn:** Khi task hoặc giai đoạn hết thời gian, hỗ trợ **Dời ngày** trong phạm vi giai đoạn hoặc **Cân chỉnh dây chuyền** (`Ripple Shift` / `Absorb`).

## 1. Chạy thử ngay trên Mac (Local Mode)

Chưa cần cấu hình Supabase vẫn dùng được ngay với dữ liệu lưu local:

```bash
# Chạy bản Web dev
npm run dev

# Hoặc mở cửa sổ Mac App (Tauri)
npm run tauri dev
```

## 2. Tự đóng gói thành file `.app` / `.dmg` trên Mac

```bash
npm run tauri build
```

File cài đặt nằm trong `src-tauri/target/release/bundle/macos/LOCK TF IN.app` và `src-tauri/target/release/bundle/dmg/`.

## 3. Kích hoạt Sync Mac ↔ iPhone & Thông báo Push

1. Tạo file `.env` từ `.env.example` và điền `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`.
2. Tạo cặp VAPID key cho Web Push:
   ```bash
   npx web-push generate-vapid-keys
   ```
   Điền `Public Key` vào `VITE_VAPID_PUBLIC_KEY` trong `.env`.
3. Chạy migration trong `supabase/migrations/20261207000001_init_planner.sql` trên Supabase project.
4. Deploy Edge Function `supabase/functions/send-push/index.ts` kèm 3 secrets: `VAPID_SUBJECT`, `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`.
5. Deploy bản web (`npm run build` / thư mục `dist/`) lên Vercel hoặc Cloudflare Pages, mở bằng Safari trên iPhone → **Add to Home Screen** → mở app từ màn hình chính → vào **Cài đặt** để đăng nhập và bấm **Bật Push máy này**.
