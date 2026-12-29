# Chiến Binh Biến Hình

Bắn súng nhìn từ trên xuống cho bé 7–12 tuổi và gia đình. Bạn là một chiến binh robot biến hình. Hạ địch để nạp **vạch cam**; khi vạch cam lên tới trên cùng, bạn hoá **Robot Khổng Lồ** và trùm của màn xuất hiện (trận chung kết của màn).

- **Phe Hộ Vệ**: có Lõi Sáng trong ngực, hồi sinh 1 lần mỗi màn.
- **Phe Hắc Giáp**: mạnh hơn 15% nhưng thỉnh thoảng bị Chúa Tể giật Xiềng Điều Khiển (bấm liên tục để phá). Ở trận chung kết, Chúa Tể khống chế, vô hiệu hoá rồi định tháo rời bạn; bạn phá xiềng, đánh bại hắn và trở thành Chúa Tể thật sự.
- Mỗi phe 10 màn + 1 trận chung kết, hồ sơ và nâng cấp riêng.

## Điều khiển

| | Máy tính | Điện thoại |
|---|---|---|
| Chạy | WASD / mũi tên | kéo nửa trái màn hình |
| Ngắm, bắn | chuột, giữ chuột trái | kéo nửa phải màn hình |
| Tự bắn | F | nút TỰ BẮN |
| Biến hình | Cách (Space) | nút 🔄 |
| Kỹ năng | Q, E | 2 nút kỹ năng |
| Phá xiềng | bấm phím liên tục | chạm liên tục |
| Tạm dừng | P / Esc | nút ❚❚ |

## Cấu trúc file

```
index.html     trang game
style.css      giao diện menu và nút cảm ứng
js/data.js     DỮ LIỆU + KHỐI HẰNG SỐ CÂN BẰNG (CB.BAL ở đầu file)
js/save.js     lưu localStorage (tiền tố cbbh_), chỉ số người chơi, mua nâng cấp
js/level.js    tạo bản đồ, va chạm, tìm đường
js/logic.js    logic trận: người chơi, quân địch, 6 trùm, vạch cam, khổng lồ (không dùng canvas)
js/render.js   vẽ Canvas 2D: robot, xe, địch, trùm, nền, ánh sáng, hạt (đồ hoạ Cao/Thấp)
js/hud.js      thanh máu, vạch cam, thanh trùm, thông báo
js/input.js    bàn phím, chuột, cần ảo cảm ứng
js/sound.js    âm thanh tự tổng hợp (WebAudio)
js/ui.js       menu: tiêu đề, chọn phe, bản đồ, Xưởng, kết quả, cài đặt
js/main.js     vòng lặp chính
cover.jpg      ảnh bìa
```

## Chỉnh độ khó

Mở `js/data.js`, sửa khối `CB.BAL`:

- `curve`: độ khó quái thường theo màn (3 màn đầu dễ, từ màn 4 tăng rõ).
- `dmgCurve`: sát thương của địch theo màn. `bossCurve`: máu trùm theo màn.
- `need`: lượng vạch cam cần để hoá khổng lồ (càng lớn màn càng dài).
- `spawnInterval`, `maxAliveBase`, `maxAlivePerCurve`: tốc độ và số lượng quái.
- `giantDuration`, `giantDmgMul`: sức mạnh Robot Khổng Lồ.
- `modes`: hệ số của 3 mức Dễ/Thường/Khó.
- Máu, sát thương, tốc độ từng loại địch ở `CB.ENEMIES`, từng trùm ở `CB.BOSSES`; giá nâng cấp ở `CB.UPGRADES`.
