# Robot Đấu Trường

Game lắp ráp robot rồi cho robot tự chiến đấu, dành cho bé 7–12 tuổi và cả gia đình. Viết bằng JavaScript thuần, robot vẽ bằng Canvas 2D, âm thanh tạo bằng Web Audio, không dùng thư viện ngoài.

## Cách chơi

- **Xưởng**: lắp 7 ô gồm Khung, Chân, Tay trước, Tay sau (2 vũ khí), Lõi (tuyệt chiêu), Đầu, Phụ kiện. Nâng cấp từng linh kiện lên +10 bằng ốc vít 🔩.
- **Trận đấu**: robot tự di chuyển và tự đánh. Người chơi bấm ⚡ **Tuyệt chiêu** khi đầy năng lượng và 🧰 **Phụ kiện** khi đã hồi chiêu. Bật 🤖 **Auto** để máy tự bấm giúp, ⏩ để xem nhanh x2/x3.
  - Phím tắt: `Q`/`Space` tuyệt chiêu, `W` phụ kiện, `A` auto, `F` tốc độ, `P`/`Esc` tạm dừng.
- **Khắc hệ**: 🔥 Lửa → 🛡️ Thép → ⚡ Điện → 🔥 Lửa. Vũ khí khắc hệ khung đối thủ gây 130% sát thương, bị khắc chỉ còn 80%. Lửa gây cháy, Điện gây choáng.
- **Tải trọng**: tổng khối lượng phải không vượt tải của Chân + Lõi, nếu vượt robot sẽ chậm.
- **Nội dung**: 80 linh kiện ở 5 bậc, 5 giải đấu × 8 đối thủ (người thứ 8 là trùm), Leo Hạng không giới hạn (mở sau trùm giải 1), 20 nhiệm vụ, 3 sao mỗi trận (tổng 120 ⭐), 10 màu sơn mở bằng sao.
- Tiến trình tự lưu vào `localStorage` với khoá `rdt_save_v1`.

## Độ khó (mô phỏng bằng máy chơi tối ưu)

| Mốc | Thời gian ước tính |
|---|---|
| Giải 1, đối thủ 1–5: rất dễ, làm quen | ~5 phút |
| Đối thủ 6 trở đi: phải nâng cấp, đổi vũ khí theo hệ | từ ~10 phút |
| Hạ trùm giải 1 → mở Leo Hạng | ~15 phút |
| Hết giải 2 / 3 / 4 | ~1 giờ / ~1,5–2,5 giờ / ~3,5 giờ |
| Vô địch Siêu Cúp Vũ Trụ | 4–5 giờ (máy chơi tối ưu), người chơi thật ~6 giờ |

Sau khi vô địch vẫn còn 120 ⭐, nhiệm vụ lớn và Leo Hạng để chơi tiếp.

## Cấu trúc file

```
robot-dau-truong/
├── index.html          trang game
├── style.css           giao diện menu, nút trong trận
├── js/can-bang.js      ★ KHỐI HẰNG SỐ CÂN BẰNG (máu, sát thương, khắc hệ, đối thủ, thưởng…)
├── js/du-lieu.js       dữ liệu: hệ, 80 linh kiện, 5 giải 40 đối thủ, 20 nhiệm vụ, màu sơn
├── js/tien-trinh.js    tính chỉ số robot, thưởng, cửa hàng, nâng cấp, leo hạng, lưu
├── js/tran-dau.js      logic trận đấu (không vẽ, chạy được trong node)
├── js/ve.js            vẽ robot, đấu trường, hiệu ứng, thanh máu (Canvas 2D)
├── js/am-thanh.js      âm thanh tự tạo bằng Web Audio
├── js/giao-dien.js     các màn hình menu và hộp thoại
├── js/main.js          vòng lặp, vào/ra trận, điều khiển phím & cảm ứng
├── game.json           thông tin cho trang chủ
└── _headers            Cache-Control: no-cache cho html/css/js
```

## Chỉnh độ khó

Mọi thông số nằm trong `js/can-bang.js` (biến `CB`):

- `DOI_THU`: mỗi giải 8 đối thủ dạng `[cấp nâng cấp, hệ số sức mạnh]`. Giảm hệ số thì đối thủ yếu đi.
- `HE_SO_BAC`, `NANG_CAP_TANG`: sức mạnh theo bậc và theo cấp nâng cấp.
- `GIA_NANG_CAP_GOC`, `GIA_NANG_CAP_TANG`, `GIA_MUA_GOC`, `OC_THANG_GOC`: kinh tế. Tăng `OC_THANG_GOC` thì game nhanh hơn.
- `MAU_NHAN`: độ dài trận đấu. `KHAC_CHE_MANH` / `KHAC_CHE_YEU`: mức ảnh hưởng của khắc hệ.
- `ULT`, `PK`: sức mạnh tuyệt chiêu và phụ kiện.
