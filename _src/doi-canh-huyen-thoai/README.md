# Đôi Cánh Huyền Thoại

Tên cũ: MU Lite (đổi tháng 12/2026 để tránh trùng nhãn hiệu MU của Webzen; link /mu-lite/ tự chuyển sang /doi-canh-huyen-thoai/).
Game nhập vai hành động 2D cày cấp kiểu ngày xưa, chạy trên trình duyệt (máy tính và điện thoại), không cần server.
Viết bằng TypeScript, vẽ bằng Canvas 2D, không dùng thư viện ngoài.

## Tính năng bản 0.1

- 4 class: Chiến binh, Pháp sư, Cung thủ, Đấu sĩ (mở khi có nhân vật đạt cấp 150), mỗi class 3–4 skill, nâng skill đến cấp 20
- Cấp tối đa 400, cộng điểm Sức mạnh / Nhanh nhẹn / Thể lực / Năng lượng
- Thành Bình Minh (cửa hàng, thợ rèn, cổng dịch chuyển) và 8 map train theo cấp, mỗi map có quái tinh anh và boss
- Trang bị 9 ô, 4 độ hiếm, dòng chỉ số cộng thêm, đồ bộ; đồ mặc hiện trên nhân vật, đồ +7 phát sáng, +11 có hạt sáng
- Nâng cấp +1 đến +15 bằng Đá Cường hóa, Đá Linh hồn, Đá Hỗn mang, Đá Bảo hộ
- Auto train: phạm vi, chọn skill, ngưỡng uống bình, bộ lọc nhặt đồ, tự về thành bán đồ mua bình rồi quay lại
- Túi đồ sắp xếp theo mức tăng sức mạnh thực tế, đánh dấu món mạnh nhất cho từng ô, nút "Mặc đồ tốt nhất";
  auto bán đồ Thường nhưng giữ lại món mạnh hơn đồ đang mặc
- Bí Cảnh Thử Thách (`src/rift.ts`): map ẩn, quái và boss theo cấp người chơi, 3 độ khó, 3 đợt quái + boss trong 5 phút,
  hồi 15 phút hoặc dùng Chìa khóa Bí Cảnh; chỉ Bí Cảnh rơi đồ Huyền thoại (dòng chỉ số riêng)
- Lưu tự động bằng IndexedDB (giữ 2 bản), xuất/nhập file save, 3 ô nhân vật
- Cài như app (PWA), chơi được khi mất mạng

## Điều khiển

- Điện thoại: kéo ở nửa trái màn hình để đi, chạm quái để đánh, giữ nút Đánh để tự đánh quái gần nhất
- Máy tính: WASD / mũi tên để đi, bấm chuột để đi tới hoặc đánh, Space đánh, 1–4 skill, Q bình máu, E bình mana,
  Z bật Auto, F nhặt đồ, I túi, C nhân vật, K skill, O cài đặt auto, M bản đồ

## Build

```bash
npm install
npm run build      # biên dịch TypeScript và gộp vào dist/
npm run single     # (tùy chọn) tạo dist-single/index.html: 1 file chơi được ngay, không cần server
```

Mở thử trên máy: `npx serve dist` rồi vào http://localhost:3000 (service worker chỉ chạy qua https hoặc localhost).
Thêm `?debug` vào URL để mở biến `window.__dbg` phục vụ kiểm thử.

## Đưa lên trang tổng hợp game (thư mục Game)

Mã nguồn nằm ở `Game/_src/doi-canh-huyen-thoai/`, bản build nằm ở `Game/doi-canh-huyen-thoai/` (thư mục game mà `node build.mjs` của trang tổng hợp đọc).
Cloudflare chỉ chạy `node build.mjs` của trang tổng hợp, không biên dịch TypeScript, nên sau khi sửa code:

```bash
cd _src/doi-canh-huyen-thoai
npm install        # lần đầu
npm run hub        # build rồi chép bản build sang ../../doi-canh-huyen-thoai
```

Sau đó commit và push cả `doi-canh-huyen-thoai/` lẫn `_src/doi-canh-huyen-thoai/` như các game khác.

## Cấu trúc

| File | Nội dung |
| --- | --- |
| `src/data.ts` | Bảng dữ liệu: class, skill, map, quái, đồ, công thức. Thêm nội dung chủ yếu sửa ở đây |
| `src/stats.ts` | Tính chỉ số nhân vật, lên cấp |
| `src/items.ts` | Sinh đồ, túi đồ, mặc/tháo, nâng cấp |
| `src/world.ts` | Sinh map, vật trang trí, NPC, quái |
| `src/combat.ts` | Di chuyển, đánh, skill, AI quái, rơi đồ |
| `src/auto.ts` | Auto train |
| `src/rift.ts` | Bí Cảnh Thử Thách |
| `src/save.ts` | Lưu game (IndexedDB, localStorage dự phòng), xuất/nhập |
| `src/render.ts` | Vẽ map, nhân vật ghép lớp, quái, hiệu ứng |
| `src/ui.ts` | HUD, các bảng, màn chọn nhân vật |
| `src/input.ts` | Bàn phím, chuột, joystick cảm ứng |
| `src/main.ts` | Khởi động, vòng lặp |
| `public/` | index.html, CSS, manifest, service worker, icon, ảnh bìa, game.json, _headers |
| `scripts/` | Script build |
