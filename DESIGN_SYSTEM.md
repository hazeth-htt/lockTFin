# LOCK TF IN — Design System & UI Redesign Prompt

> Phong cách tham chiếu: **Editorial Dark Canvas + Candy Gradient Bento + Tactile White Cards + Expressive Mascots** (từ giao diện mẫu).

---

## 1. Tinh thần thiết kế (Design DNA)

1. **Tương phản 3 lớp rõ rệt:**
   - **Nền chính (Canvas):** Đen than ấm lì (`#151414`), tạo chiều sâu tĩnh lặng để các khối nội dung bật lên.
   - **Thẻ thực thi hằng ngày (Task / Calendar Strip):** Trắng tinh khiết (`#FFFFFF`) hoặc xám ngọc (`#F2F2F5`) với chữ tối (`#161618`), tạo cảm giác sờ chạm vật lý (*tactile cards*) sạch sẽ, dễ quét nhanh.
   - **Thẻ tổng quan / Dự án (Bento Widgets):** Gradient kẹo ngọt rực rỡ (**Tím Lilac**, **Xanh Cobalt**, **Hồng Flamingo**, **Cam San hô**, **Xanh Mint**) kèm chữ trắng, biểu đồ cột bo tròn và linh vật hình khối mềm có đôi mắt biểu cảm.
2. **Nhịp điệu chữ (Editorial Serif + Clean Sans):**
   - Tiêu đề lớn, lời chào đầu ngày và con số thống kê dùng **Serif thanh lịch** (`Instrument Serif` / `Newsreader`) kết hợp **highlight pill màu pastel** chèn ngay giữa câu.
   - Toàn bộ nhãn nút, danh sách task, giờ giấc dùng **Geometric Sans** (`Plus Jakarta Sans` / `Inter`).
3. **Bo góc hào phóng (Soft Organic Geometry):**
   - Thẻ Bento & Lịch tháng: `24px–28px`
   - Thẻ To-do trắng: `18px–20px`
   - Thanh lịch 7 ngày: **Capsule dọc (`rounded-full`)** kết hợp badge tròn màu ở đầu.

---

## 2. Color Tokens

### A. Surfaces & Canvas
| Token | Hex / Value | Mục đích sử dụng |
| :--- | :--- | :--- |
| `--bg-canvas` | `#151414` | Nền chính toàn app macOS |
| `--bg-surface-dark` | `#1F1E1E` | Nền modal, popover, header phụ |
| `--bg-card-white` | `#FFFFFF` | Thẻ To-do ngày, container lịch tháng, capsule ngày |
| `--bg-card-muted` | `#ECECEF` | Capsule ngày trống / chưa có việc, nền track phụ |
| `--bg-glass` | `rgba(255, 255, 255, 0.78)` | Thanh điều khiển nổi (kèm `backdrop-filter: blur(20px)`) |
| `--border-subtle-dark` | `rgba(255, 255, 255, 0.09)` | Viền mảnh trên nền tối |
| `--border-subtle-light` | `rgba(20, 20, 22, 0.08)` | Viền mảnh trên nền thẻ trắng |

### B. Typography Colors
| Token | Value | Mục đích |
| :--- | :--- | :--- |
| `--text-on-dark` | `#FAFAFA` | Tiêu đề serif & text chính trên nền `#151414` |
| `--text-muted-dark` | `#9CA3AF` | Nhãn phụ trên nền tối (`Daily Routine`, `View all`) |
| `--text-on-white` | `#161618` | Tiêu đề task & số ngày trên thẻ trắng |
| `--text-muted-white` | `#71717A` | Tên dự án/giai đoạn phụ bên dưới tiêu đề task |
| `--text-on-gradient` | `#FFFFFF` | Text & metric trên thẻ Bento gradient |

### C. Candy Bento Gradients (ánh xạ 5 màu Dự án trong LOCK TF IN)
| Tên màu (`GoalColor`) | Gradient Background | Inline Pill Highlight |
| :--- | :--- | :--- |
| `violet` (Lilac) | `linear-gradient(155deg, #9F7AEA 0%, #D6BCFA 55%, #F3E8FF 100%)` | `#E0BBE4` (chữ `#FFFFFF` hoặc `#2D1B4E`) |
| `sky` (Cobalt) | `linear-gradient(155deg, #1D4ED8 0%, #3B82F6 60%, #93C5FD 100%)` | `#93C5FD` |
| `rose` (Flamingo) | `linear-gradient(155deg, #EC4899 0%, #F472B6 55%, #FBCFE8 100%)` | `#F9A8D4` |
| `amber` (Coral / Tangerine) | `linear-gradient(155deg, #F97316 0%, #FB923C 55%, #FED7AA 100%)` | `#FDBA74` |
| `emerald` (Mint) | `linear-gradient(155deg, #059669 0%, #34D399 60%, #A7F3D0 100%)` | `#6EE7B7` |

---

## 3. Typography Scale

* **Font Display (Serif):** `'Instrument Serif', 'Newsreader', Georgia, serif`
* **Font UI (Sans):** `'Plus Jakarta Sans', 'Inter', -apple-system, BlinkMacSystemFont, sans-serif`

| Role | Font | Size / Line-Height | Weight | Notes |
| :--- | :--- | :--- | :--- | :--- |
| `Hero Greeting` | Serif | `26px–32px` / `1.22` | `400` | Căn giữa hoặc trái, hỗ trợ inline highlight pill |
| `Bento Metric` | Serif | `28px–34px` / `1.05` | `400` | Số giờ, `%` tiến độ, tên trạng thái (`8h 24m`, `78%`) |
| `Section Title` | Sans | `15px–16px` / `1.3` | `600` | `To-do hôm nay`, `Tiến độ Dự án` |
| `Bento Title` | Sans | `15px` / `1.25` | `600` | Tiêu đề trên thẻ gradient |
| `Task Title` | Sans | `14px` / `1.35` | `600` | Trên thẻ trắng `#FFFFFF` |
| `Meta / Pill` | Sans | `11px–12px` / `1.2` | `500–600` | Ngày trên capsule, badge giờ `10:15` |

---

## 4. Layout, Spacing & Component Specs (Áp dụng cho LOCK TF IN)

### A. Hero Editorial Header (Mở đầu ngày)
* Hiển thị lời chào động theo ngữ cảnh:
  * *"Chào buổi sáng! Hôm nay bạn có `[4 việc dự án]` và `[2 dự án]` đang chạy."*
  * Các cụm trong ngoặc vuông bọc trong pill bo tròn `rounded-lg px-2 py-0.5` màu Coral (`#FDBA74`) và Lilac (`#D8B4FE`) giống hệt câu *"5 mindful moments / yourself"* trong ảnh mẫu.

### B. 7-Day Capsule Calendar Strip (Mặc định thu gọn)
* 7 cột đều nhau (`grid-cols-7 gap-2`).
* Mỗi ngày là **1 capsule dọc trắng (`rounded-full`, `bg-white`, padding `4px`)**:
  * **Nửa trên:** Hình tròn `36px–40px` mang màu Dự án chủ đạo trong ngày (kèm biểu tượng khuôn mặt/chấm trạng thái tối giản: vui/hoàn thành = xanh/hồng, đang chạy = cam/tím, quá hạn = xanh dương buồn/đỏ; ngày trống = xám `#E4E4E7` với dấu `-`).
  * **Nửa dưới:** Số ngày (`08`) và thứ (`T3`) chữ đen đậm `#161618`.
  * **Ngày đang chọn (`selectedDateKey`):** Viền phát sáng nhẹ hoặc vòng tròn nổi bật, scale `1.04`.
* Nút mở rộng **"Lịch tháng ▾"** mở ra **Card Trắng `rounded-[28px]`** hiển thị cả tháng (`T2`–`CN`) với các token mặt tròn đầy màu sắc giống ảnh phải của mẫu.

### C. Project Bento Grid (Khu vực Tiến độ Dự án)
* Thay cho các card tối đơn điệu, các **Dự án đang chạy** hiển thị dạng **Bento Grid 2 cột** với nền gradient rực rỡ (`rounded-[26px]`, `p-4`):
  * **Thẻ Dự án chính (Tall / Wide Card):** Tên dự án, mô tả giai đoạn hiện tại, mini progress bar hoặc linh vật đám mây/khối mềm mắt to (`● ●`) ở góc dưới phải tạo cảm giác thân thiện.
  * **Thẻ Chỉ số / Mật độ (Square Bento Card):** Biểu đồ cột mini bo tròn (`rounded-full`, cột đen `#18181B` trên nền trắng mờ `rgba(255,255,255,0.45)`) thể hiện khối lượng task theo ngày trong giai đoạn + con số Serif lớn (`78%` hoặc `4/6 task`).
  * Bấm vào thẻ Bento để mở chi tiết Giai đoạn / Thêm task / Cân chỉnh GĐ.

### D. Daily To-do White Cards (Khu vực Thực thi trong ngày)
* Nằm ngay dưới 7-Day Capsule Strip trên nền tối `#151414`:
  * Mỗi task là một **thẻ trắng `#FFFFFF` (`rounded-[20px]`, `px-3.5 py-3`)**:
    * **Trái:** Icon tròn `36px` (màu pastel theo Dự án, hoặc xanh sky cho Việc riêng hôm nay) — bấm trực tiếp để tick hoàn thành.
    * **Giữa:** Tiêu đề task chữ đen đậm (`#161618`) + dòng phụ xám (`#71717A`) ghi `Dự án · Giai đoạn` (hoặc `Việc riêng hôm nay`).
    * **Phải:** Pill giờ hẹn (`🕒 10:15` nền `#F4F4F5` chữ `#18181B`) + nút `•••` tối giản mở menu (*Đổi tên, MIT, Dời ngày, Xóa*).

### E. CSS Variables Reference (Tailwind v4 `@theme`)
```css
@import url('https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap');

:root {
  --font-display: 'Instrument Serif', Georgia, serif;
  --font-sans: 'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif;

  --bg-canvas: #151414;
  --bg-surface: #1f1e1e;
  --bg-card-white: #ffffff;
  --bg-card-muted: #ececef;

  --grad-violet: linear-gradient(155deg, #9f7aea 0%, #d6bcfa 55%, #f3e8ff 100%);
  --grad-sky: linear-gradient(155deg, #1d4ed8 0%, #3b82f6 60%, #93c5fd 100%);
  --grad-rose: linear-gradient(155deg, #ec4899 0%, #f472b6 55%, #fbcfe8 100%);
  --grad-amber: linear-gradient(155deg, #f97316 0%, #fb923c 55%, #fed7aa 100%);
  --grad-emerald: linear-gradient(155deg, #059669 0%, #34d399 60%, #a7f3d0 100%);
}
```

---

## 5. Prompt sẵn sàng để sử dụng lại

### Prompt A — Dùng cho AI Coding Agent (Redesign toàn bộ app LOCK TF IN)
```text
Hãy thiết kế lại toàn bộ giao diện (UI/UX) của app macOS LOCK TF IN dựa trên file DESIGN_SYSTEM.md, giữ nguyên toàn bộ logic dữ liệu Supabase Online, CalendarTodoPanel, ProjectsPanel, PhaseRebalanceModal, QuickAddModal và AuthGate.

Yêu cầu chi tiết về giao diện:
1. Nền chính toàn app dùng màu đen than ấm lì (#151414). Import Google Fonts `Instrument Serif` (cho lời chào, tiêu đề lớn, số metric trên thẻ Bento) và `Plus Jakarta Sans` (cho UI & danh sách task).
2. Đầu khu vực Ngày thêm Hero Greeting ngắn bằng font Serif có chèn inline highlight pill màu pastel (VD: số task hôm nay nền cam đào #FDBA74, số dự án đang chạy nền tím #D8B4FE).
3. Thay dải lịch 7 ngày hiện tại thành 7 vertical white capsules (`rounded-full`, nền trắng `#FFFFFF`), nửa trên là vòng tròn màu trạng thái/mascot SVG tối giản có mắt biểu cảm, nửa dưới là số ngày & thứ chữ đen; khi mở rộng thành Lịch tháng thì hiển thị trong thẻ trắng `rounded-[28px]` với các vòng tròn mặt màu sắc từng ngày.
4. Danh sách To-do trong ngày (cả Task Dự án lẫn Việc riêng hôm nay) chuyển sang các thẻ trắng `#FFFFFF` (`rounded-[20px]`) xếp dọc trên nền tối `#151414`, bên trái là icon tròn pastel, giữa là tiêu đề đen + dòng phụ xám, bên phải là pill giờ `HH:mm` và menu `•••` gọn gàng.
5. Phần Tiến độ các Dự án chuyển sang phong cách Candy Bento Cards (`rounded-[26px]`) dùng 5 dải gradient (Lilac, Cobalt, Flamingo, Tangerine, Mint) tương ứng `Project.color`, kèm biểu đồ cột bo tròn mini hiển thị mật độ công việc của Giai đoạn và linh vật hình khối mềm SVG có đôi mắt tròn biểu cảm.
6. Đảm bảo tất cả thao tác cũ (chọn ngày, dời ngày trong GĐ, cân chỉnh GĐ, sửa tên, thêm nhanh ⌘K, đăng nhập Supabase) hoạt động chính xác 100%, chạy `npm test` và `npm run build` không lỗi.
```

### Prompt B — Dùng để tạo Concept / Mockup / Mascot SVG đồng bộ
```text
Modern wellness-meets-productivity macOS & iOS app UI design system: warm matte charcoal background (#151414), editorial Instrument Serif headlines with inline pastel highlight pills (#FDBA74 peach, #D8B4FE lilac), crisp pure white tactile rounded task cards (#FFFFFF, 20px radius), vertical pill 7-day capsule calendar strip with cute minimalist circular face tokens in pink, cobalt blue, emerald green, and tangerine orange, glossy soft-3D gradient bento widget cards (lavender, electric blue, hot pink) featuring rounded vertical bar charts and friendly blob/cloud characters with expressive big googly eyes, floating frosted glass navigation pill, high-craft Apple-grade polish.
```
