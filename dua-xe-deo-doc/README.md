# Đua Xe Đèo Dốc

Game đua xe góc nhìn từ trên xuống, có **30 chặng / 5 giải**: Đèo Núi, Ven Biển, Phố Đêm, Đồi Cát, Núi Tuyết. Có **8 xe**, mỗi xe 5 bộ phận × 10 cấp nâng cấp, chế độ **đua tính giờ** với huy chương cho từng chặng. Xe, đường và cây cối đều vẽ bằng Canvas 2D, không dùng ảnh, thư viện hay file âm thanh nào.

## Cách chơi

- Về top 3 để mở chặng tiếp theo. Gom sao để mở giải mới (10 / 26 / 44 / 62 sao).
- ⭐ về top 3 · ⭐⭐ về nhất · ⭐⭐⭐ về nhất và đâm rào không quá 2 lần.
- Thua vẫn được tiền theo thứ hạng. Đua lại chặng cũ để kiếm tiền, rồi vào **Garage** để nâng cấp hoặc mua xe mới.
- **Drift** ở khúc cua để nạp nitro, đi qua mũi tên vàng để tăng tốc, nhặt xu để có thêm tiền.
- Mặt đường đặc biệt: vũng nước (Ven Biển), vũng dầu (Phố Đêm), bãi cát (Đồi Cát), mảng băng (Núi Tuyết).
- **Độ khó** Dễ / Thường / Khó đổi được bất cứ lúc nào trong Cài đặt. Ngoài ra còn có tuỳ chọn *tự động ga*, *chấm gợi ý phanh* và *camera xoay theo xe*.

| | Máy tính | Điện thoại |
|---|---|---|
| Lái | ← → / A D | Nút ◀ ▶ |
| Ga | ↑ / W | Nút GA (hoặc bật Tự động ga) |
| Phanh, lùi | ↓ / S | Nút PHANH |
| Drift | Space / Z | Nút DRIFT |
| Nitro | Shift / N / X | Nút NITRO |
| Tạm dừng | Esc / P | Nút ⏸ |

Tiến trình tự lưu trong `localStorage`, khoá `dxdd_save`. Thời gian chuẩn của chế độ tính giờ được lưu đệm ở khoá `dxdd_ref`.

## Cấu trúc file

| File | Nội dung |
|---|---|
| `index.html` | Khung trang, nút cảm ứng, nạp script |
| `style.css` | Giao diện menu, nút cảm ứng, co giãn điện thoại / máy tính |
| `js/data.js` | **Khối hằng số cân bằng `DX.CB`**, 8 xe, 5 bộ phận nâng cấp, 5 giải, tên chặng, màu từng vùng |
| `js/track.js` | Sinh 30 đường đua từ hạt giống cố định, kiểm tra đường không tự cắt, đặt mũi tên tăng tốc, xu, vũng dầu/cát/băng, cây cối |
| `js/sim.js` | Logic thuần: chỉ số xe, vật lý (bám đường, drift, nitro, rào chắn, va chạm), AI lái xe, vòng/hạng, tiền thưởng, thời gian huy chương |
| `js/render.js` | Vẽ xe, đường, trang trí, hiệu ứng khói/vệt lốp, bản đồ nhỏ, HUD |
| `js/input.js` | Bàn phím và nút cảm ứng (nhiều ngón) |
| `js/audio.js` | Âm thanh tạo bằng WebAudio |
| `js/ui.js` | Các màn hình menu: giải đấu, chặng, garage, tính giờ, cài đặt, kết quả |
| `game.js` | Luồng chính: lưu tiến trình, bắt đầu/kết thúc cuộc đua, camera, vòng lặp khung hình |

## Chỉnh độ khó

Mọi thông số nằm trong khối `DX.CB` ở đầu `js/data.js`:

- `EASY_STAGES` (= 3): giai đoạn làm quen (khoảng 10 phút đầu), đối thủ chỉ có `AI_PERF_EASY` = 0,80 → 0,88 sức mạnh xe khởi đầu, đua 2 vòng.
- Từ chặng 4, đối thủ nhảy lên `AI_PERF_HARD[0]` = 1,08 rồi tăng dần tới 1,66 ở chặng 30 (`AI_PERF_CURVE` chỉnh độ cong). Muốn về nhất cần xe mạnh hơn đối thủ khoảng 6%, nên phải đua lại kiếm tiền và nâng cấp.
- `AI_SKILL_*`, `AI_MISTAKE`, `AI_NITRO`: độ khéo vào cua, mức lái ẩu, tần suất dùng nitro của AI.
- `RUBBER_*`: mức ép AI bám đuổi người chơi. `DIFF`: hệ số của các mức Dễ / Thường / Khó.
- Vật lý: `DRAG`, `BRAKE`, `DRIFT_*`, `NITRO_*`, `WALL_*`, `HAZARD`.
- Kinh tế: `REWARD_*`, `FIRST_WIN_BONUS`, `COIN_VALUE`, `CUP_BONUS`, `TT_*`, `UP_*`. Giá xe ở `DX.CARS`, giá gốc nâng cấp ở `DX.PARTS`.
- Đường đua: `width`, `len`, `twist` của từng giải trong `DX.CUPS`.

## Kiểm thử bằng Node

Script nằm ở `_src/dua-xe-deo-doc/test/` (thư mục `_src` không được đưa lên web). Chạy từ thư mục `Game`:

```bash
node _src/dua-xe-deo-doc/test/tracks.cjs    # sinh và kiểm tra 30 đường đua
node _src/dua-xe-deo-doc/test/balance.cjs   # đường cong độ khó: máy lái thử với xe mạnh/yếu hơn AI
node _src/dua-xe-deo-doc/test/economy.cjs   # mô phỏng tiền thưởng, số lần đua cần để phá đảo (≈ 4 giờ ở mức Thường)
```
