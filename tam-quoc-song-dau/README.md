# Tam Quốc Song Đấu

Phiêu lưu hành động kiểu **Tam Quốc Vô Song** (chém hàng trăm lính, chiếm đồn) kết hợp **đối kháng 1–1 kiểu Mortal Kombat / Tekken** mỗi khi gặp tướng địch. Đồ hoạ vẽ hoàn toàn bằng Canvas 2D theo phong cách *Đấu Trường Sinh Tồn*, không dùng ảnh hay thư viện ngoài. Dành cho người chơi 12+ (máu bắn nhẹ, đòn kết liễu kiểu điện ảnh).

**Nội dung:** 15 trận chiến dịch (Trác Quận → Hán Trung) với 14 trận hình khác nhau · 20 chiến lợi phẩm riêng của tướng địch · 8 tướng Thục chơi được, mỗi tướng 6 chiêu + 1 tuyệt kỹ (48 chiêu) · 20 tướng địch có bộ chiêu riêng · 10 loại lính · 8 kiểu bản đồ · 8 bảo vật · rèn vũ khí/giáp/ngựa · độ khó Ác chiến · Đấu trường 10 trận liên tiếp. Ước lượng ~6 giờ chơi (2 giờ/ngày × 3 ngày).

## Cách chơi

**Chiến trường** — hạ *Đội trưởng*, dẹp sạch lính trong đồn rồi đứng trong đồn 4 giây để chiếm. Chiếm hết đồn + hạ các tướng canh đồn thì cổng bản doanh mở. Đến gần tướng địch để vào đối kháng.
- Di chuyển: WASD / mũi tên / cần gạt · Đánh: J (giữ để đánh liên tục) · Nặng: K · Lướt: L · Chiêu: U I O P hoặc 1–4 · Vô Song: Space · Auto: T
- **Auto** tự đánh lính, chiếm đồn, nhặt đồ và dừng trước tướng địch. Chạm điều khiển thì tạm điều khiển tay.

**Đối kháng** — thắng 2 hiệp là hạ tướng. Thua thì về chiến trường còn 35% máu, có thể quay lại đánh tiếp.
- ← → đi · ↑ nhảy · ↓ ngồi · J nhẹ · K nặng · giữ L đỡ · U I O P chiêu (hoặc ↓→J, ↓←J, ↓→K, ↓←K) · Space tuyệt kỹ
- Combo: J J J · J J K (hất tung) · ↓K quét ngã. Đòn thấp phải ngồi đỡ, đòn trên (nhảy chém, mưa sét/tên) phải đứng đỡ.
- Hạ gục ở hiệp cuối → bấm Space để **Kết Liễu** (thêm vàng).

**Trận hình:** mỗi trận có bố cục riêng (`form` trong `TQ.BATTLES`, khuôn mẫu ở `js/maps.js`): Nhất Tự, Hạc Dực, Trường Xà (hẻm núi uốn khúc), Phong Thỉ (tường ải 2 cổng), Thành Trì (thành 4 cổng), Thuỷ Thành (sông vòng quanh bản doanh), Ngũ Quan (4 lớp tường), Phục Kích (bị vây giữa rừng), Cầu Độc Mộc, Trường Giang, Thành Hào, Sơn Đỉnh (đường núi zigzag), Liên Doanh, Bát Quái. Mỗi lần đánh bản đồ được lật ngang/dọc ngẫu nhiên và xê dịch nên vị trí xuất phát, đồn, bản doanh luôn khác nhưng vẫn giữ thế trận. Game tự kiểm tra mọi đồn đều đi tới được. Sàn đối kháng cũng có cảnh nền riêng theo địa hình (cổng ải, thành đêm, sông có thuyền, đồi cát, rừng cháy, núi tuyết…).

**Chiến lợi phẩm:** hạ tướng địch lần đầu chắc chắn rơi đồ riêng (`TQ.LOOT` trong `js/data.js`), hạ lại có 40% nâng đồ lên cấp 2–3. Đấu trường có 25% rơi đồ. Đeo tối đa 2 món (tab *Chiến lợi phẩm* trong Doanh trại).

**Lối tắt nâng cấp:** nút *⚒ Doanh trại* ở màn Chiến dịch (chấm đỏ khi đủ vàng nâng cấp), ô *Rèn nhanh* trong màn chuẩn bị trận, nút *Doanh trại* ở màn kết quả; Doanh trại có nút quay lại đúng màn trước.

**Sao mỗi trận:** thắng · hạ đủ số lính · không thua đối kháng nào.

## Cấu trúc file

| File | Nội dung |
|---|---|
| `index.html` | Khung trang, HUD, nút cảm ứng, các màn hình menu |
| `style.css` | Giao diện, co giãn máy tính / điện thoại dọc / ngang |
| `js/balance.js` | **Khối hằng số cân bằng `TQ.CB`** (chỉnh độ khó ở đây) |
| `js/data.js` | Nguyên tố, 8 tướng + chiêu, 20 tướng địch, 10 loại lính, 15 trận, bản đồ, bảo vật |
| `js/core.js` | Tiện ích, chỉ số tướng, "tướng chuẩn" của trận, sát thương, chiến lợi phẩm, lưu (`tqsd_save`), âm thanh tự tổng hợp |
| `js/maps.js` | 14 khuôn trận hình, dựng bản đồ ngẫu nhiên giữ thế trận, tìm đường lưới cho AUTO |
| `js/field.js` | Logic chiến trường: bản đồ, đồn, lính, chiêu, auto (không vẽ, chạy được bằng Node) |
| `js/duel.js` | Logic đối kháng: đòn, combo, đỡ, tung hứng, chiêu, tuyệt kỹ, AI, hiệp (không vẽ) |
| `js/draw.js` | Vẽ nhân vật nhìn ngang/nhìn từ trên, vũ khí, chiến trường, sàn đấu, hiệu ứng |
| `js/ui.js` | Menu: chiến dịch, chuẩn bị, doanh trại, đấu trường, cài đặt |
| `js/main.js` | Vòng lặp, bàn phím, cần gạt, nút cảm ứng, chuyển cảnh, kết quả |
| `test/*.js` | Kiểm thử bằng Node / Playwright (không đưa lên web cũng được) |

## Chỉnh độ khó (`js/balance.js`)

Sức mạnh lính và tướng địch được tính theo **"tướng chuẩn" của trận** = tướng ở *cấp đề xuất* (`lv` trong `TQ.BATTLES`, `js/data.js`) với đồ rèn `REF_GEAR(bi)`.
- `SOLDIER_HITS[bi]`: số nhát đánh thường để hạ 1 lính giáo (trận 1–4: 1,1→1,7; từ trận 5: 2,6→3,8).
- `SOLDIER_HIT_PCT[bi]`: % máu tướng mất mỗi nhát lính (1%→1,6%, rồi 3%→5%).
- `SPAWN_EVERY`, `SPAWN_GROUP`, `FIELD_MAX_ENEMIES`: tốc độ và số lính sinh ra.
- `GENERAL_POWER[bi]`: sức mạnh tướng địch so với tướng chuẩn; `AI_LEVEL[bi]`: phản xạ, tỉ lệ đỡ, ra chiêu, hung hãn.
  Các số này được dò bằng `node test/calib.js 0.55` để người chơi trung bình thắng ~100% ở 4 trận đầu và ~55% từ trận 5.
- `DUEL_*`: máu khi đối kháng, sát thương đòn, đỡ, tung hứng, nộ, hồi chiêu.
- `LOOT_*`, `ARENA_LOOT_CHANCE`: số món đeo, tỉ lệ nâng cấp và hiệu quả mỗi cấp của chiến lợi phẩm.
- `HARD_*`: mức Ác chiến. `XP_*`, `GOLD_*`, `WPN_*`, `ARM_*`, `HORSE_*`: tiến trình.

## Kiểm thử

```bash
node test/sim.js duel    # tỉ lệ thắng đối kháng từng trận
node test/sim.js field   # chạy auto từng trận: thời gian, KO, máu thấp nhất
node test/sim.js camp    # mô phỏng cả chiến dịch (lâu)
node test/calib.js 0.55  # dò GENERAL_POWER cho tỉ lệ thắng mong muốn
node test/maps.js 0,4,7 3  # dựng mỗi trận hình 3 lần, chạy auto, báo nếu bị kẹt
```
