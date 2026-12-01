# Binh Pháp Tam Quốc

Game chiến thuật theo lượt bối cảnh Tam Quốc. Bạn chỉ huy phe Lưu Bị qua **30 trận / 5 chương** (Khăn Vàng → Hán Trung) và **6 trận thử thách**. Có **12 tướng**, **6 binh chủng**, **20 mưu kế** và khoảng **40 vật phẩm**. Nhân vật và quái đều vẽ bằng Canvas 2D, không dùng ảnh hay thư viện ngoài.

## Cách chơi

- Chạm/click một tướng: ô **xanh** là nơi đi được, ô **đỏ** là tầm đánh. Chạm ô để đi rồi chọn *Tấn công*, *Mưu kế*, *Vật phẩm* hoặc *Chờ*. Chạm lại mục tiêu (hoặc bấm nút xác nhận) để ra đòn. *Huỷ* đưa tướng về chỗ cũ khi chưa hành động.
- **Auto lượt**: máy tự điều khiển các tướng chưa hành động rồi kết thúc lượt.
- **Vùng nguy hiểm** (⚠️): tô đỏ mọi ô quân địch có thể đánh tới. Chạm một quân địch để xem riêng tầm của nó.
- **Bàn phím**: mũi tên di chuyển con trỏ · Enter chọn · Esc huỷ · E kết thúc lượt · A auto · D vùng nguy hiểm.
- **Khắc chế**: Thương > Kỵ > Bộ, Cung, Mưu sĩ · Bộ > Thương · Võ sĩ > Cung, Mưu sĩ, Bộ · Cung > Võ sĩ (+35% sát thương).
- **Địa hình**: rừng, đồi, thành giúp tăng thủ; thành và làng hồi binh mỗi lượt; cung đứng trên đồi bắn xa thêm 1 ô; Hoả kế mạnh hơn ở rừng và trên thuyền.
- **Sao**: thắng · không tướng nào rút lui · thắng trong số lượt quy định.
- Cấp 15 được thăng chức. Thua trận vẫn giữ kinh nghiệm. Trận đã qua có thể đánh lại để luyện binh (30% vàng).
- Tiến trình tự lưu (khoá `bptq_save`), trận đang dở cũng được lưu (`bptq_battle`).

## Cấu trúc file

| File | Nội dung |
|---|---|
| `index.html` | Khung trang, nạp các script |
| `style.css` | Giao diện, co giãn điện thoại / máy tính |
| `game.js` | Luồng game: tiêu đề, chiến dịch, doanh trại, cửa hàng, chuẩn bị trận, điều khiển trận, hoạt ảnh, lưu |
| `js/data.js` | **Khối hằng số cân bằng `BP.CB`**, địa hình, binh chủng, mưu kế, vật phẩm, tướng, phe |
| `js/battles.js` | 36 trận: bản đồ ký tự, cấp địch, mục tiêu, viện binh, cốt truyện |
| `js/engine.js` | Logic thuần: tìm đường, sát thương, mưu kế, lượt, thắng/thua, AI (chạy được bằng Node) |
| `js/render.js` | Vẽ địa hình, nhân vật, hiệu ứng bằng Canvas 2D |

## Chỉnh độ khó

Mọi thông số nằm trong khối `BP.CB` ở đầu `js/data.js`:

- `EASY_BATTLES` (= 9, tức 30% đầu): giai đoạn làm quen. Hệ số địch `ENEMY_MULT_EASY_START → _END` (0,74 → 0,86).
- Từ trận 10: `ENEMY_MULT_HARD_START → _END` (1,0 → 1,06), cộng thêm `ENEMY_HP_EXTRA_HARD`. Quân địch chủ động xông lên, có viện binh.
- `BOSS_MULT`, `BOSS_HP`, `NAMED_*`: sức mạnh chủ tướng và tướng địch có tên.
- `DMG_K`, `MAG_K`, `COUNTER_MULT`, `ADV_MULT`, `HIT_*`, `CRIT_*`: công thức chiến đấu.
- `EXP_*`, `PROMOTE_LV`, `GOLD_*`: kinh nghiệm, thăng chức, tiền.
- Từng trận: sửa `lv`, `ai`, `rein`, `par`, `limit` trong `js/battles.js`.

## Kiểm thử bằng Node

Script kiểm thử nằm ở `_src/binh-phap-tam-quoc/test/` (thư mục `_src` không được đưa lên web). Chạy từ thư mục `Game`:

```bash
node _src/binh-phap-tam-quoc/test/validate.mjs   # kiểm tra 36 bản đồ (độ dài dòng, số ô xuất quân, đường đi)
node _src/binh-phap-tam-quoc/test/sim.mjs 1 4    # mô phỏng cả chiến dịch bằng AI, in tỉ lệ thắng từng trận
```
