# LOCK TF IN — macOS Desktop App

Ứng dụng lên kế hoạch cá nhân trên **macOS (Tauri v2 / Rust + React/TypeScript)** với dữ liệu đồng bộ **100% Online qua Supabase Cloud**.

- **Trang chủ 2 khối:**
  1. **Lịch & To-do ngày:** Dải lịch 7 ngày thu gọn (mở rộng ra lịch tháng khi cần) + danh sách **Task từ Dự án** và **Việc riêng trong ngày** (chỉ tồn tại trong ngày đó).
  2. **Tiến độ các Dự án:** Dự án xuyên nhiều tháng $\to$ **Giai đoạn** có mốc `[start_date, end_date]` $\to$ **Task nhỏ** đặt vào ngày trong giai đoạn + bộ rule cân chỉnh giai đoạn (`Ripple Shift` / `Absorb`).
- **Tiện ích macOS:** Menu Bar Tray Icon, ẩn về Dock khi đóng cửa sổ, phím tắt `⌘K` thêm nhanh task, thông báo desktop theo giờ hẹn.

## Chạy & đóng gói trên Mac

```bash
# Chạy chế độ phát triển trên macOS
npm run tauri dev

# Đóng gói thành LOCK TF IN.app & .dmg
npm run tauri build
```

## Cấu hình Supabase

Tạo `.env` từ `.env.example` với `VITE_SUPABASE_URL` và `VITE_SUPABASE_PUBLISHABLE_KEY`. Schema Postgres nằm trong `supabase/migrations/20261207000001_init_planner.sql`.
