# Phi Đội Bầu Trời

Game bắn máy bay dọc màn hình (shoot 'em up) cho bé 7–12 tuổi. Máy bay **tự bắn**, người chơi chỉ cần bay né đạn, nhặt đồ, thả bom và dùng tuyệt chiêu.

## Cách chơi

| Máy tính | Điện thoại | Việc |
|---|---|---|
| Mũi tên / WASD, hoặc giữ chuột kéo | Đặt ngón tay ở bất kỳ đâu rồi kéo | Bay (máy bay luôn tự bắn) |
| X / phím cách | 💣 | Thả bom: xoá sạch đạn, gây sát thương mọi quái |
| Z / C / Shift | ✨ (vòng vàng đầy) | Dùng kỹ năng đặc biệt |
| P / Esc | ⏸ | Tạm dừng |

- Chỉ **chấm đỏ** giữa máy bay bị trúng đạn. Trúng đạn mất 1 tim, được bất tử 1,8 giây.
- Bắn **hộp xanh chữ P** để tăng sức mạnh (tối đa P5) trong màn.
- 5 vùng × 6 màn = **30 màn**: Biển Mây, Đại Dương, Sa Mạc, Núi Lửa, Vũ Trụ. Màn 3 mỗi vùng có **trùm phụ**, màn 6 có **trùm chính** (2–3 giai đoạn).
- Mỗi màn 3 sao: qua màn · hạ ≥75% quái · trúng đạn tối đa 1 lần.
- **6 máy bay** (mở bằng sao + xu), nâng mỗi chiếc tới cấp 10. **4 drone** mở khi hạ trùm phụ. **3 kỹ năng**: Bão Đạn, Khiên Thần (sau trùm 1), Đồng Hồ Chậm (sau trùm 2). **7 nâng cấp chung**.
- Qua màn 1-6 mở chế độ **Vô Tận**; phá đảo màn 5-6 mở chế độ **Anh Hùng** (30 màn khó hơn, nhiều xu hơn).
- **Nhiệm vụ hằng ngày** (3 cái/ngày) và **22 thành tích**, đều thưởng xu.
- Thua hay thoát giữa chừng vẫn giữ xu đã nhặt.
- Tiến trình tự lưu trong `localStorage` với khoá `pdbt_save`.

## Độ khó

- Màn 1–4 (~10 phút đầu): rất dễ, quái hầu như không bắn, có hướng dẫn trên màn hình.
- Từ màn 5: độ khó nhảy vọt (quái bắn nhiều, đợt quái chồng nhau), rồi tăng đều tới màn 30. Muốn qua các vùng sau cần nâng cấp máy bay/drone.

## Cấu trúc file

```
phi-doi-bau-troi/
├── index.html      khung trang, nút cảm ứng
├── style.css       giao diện menu, nút, bảng
├── cover.jpg       ảnh bìa
└── js/
    ├── data.js     ★ KHỐI HẰNG SỐ CÂN BẰNG (PD.CB) ở đầu file; máy bay, drone, kỹ năng, nâng cấp, quái, trùm, vùng, thành tích, nhiệm vụ
    ├── levels.js   đường cong độ khó, máu quái theo màn, sinh đợt quái (hạt giống cố định)
    ├── engine.js   logic trận: người chơi, vũ khí, drone, quái, chiêu trùm, đạn, va chạm, tính sao (không dùng canvas)
    ├── render.js   vẽ nền 5 vùng, máy bay, 12 loại quái, 10 trùm, đạn, HUD bằng Canvas 2D
    ├── input.js    bàn phím, chuột, cảm ứng (kéo tương đối)
    ├── audio.js    hiệu ứng và nhạc nền tổng hợp bằng WebAudio
    ├── save.js     lưu, thưởng sau trận, mở khoá, thành tích, nhiệm vụ hằng ngày, mua bán
    ├── ui.js       các màn hình menu
    └── main.js     co giãn màn hình, vòng lặp, bắt đầu/tạm dừng/kết thúc trận
```

## Chỉnh cân bằng

Mở `js/data.js`, sửa khối `PD.CB` ở đầu file. Thường dùng:

- `BASE_HEARTS`, `INVUL_TIME`, `HITBOX`: độ "dễ thở" của người chơi.
- `EASY_LEVELS`, `D_EASY_*`, `D_HARD_*`: đường cong độ khó (D) theo màn.
- `EB_SPEED`, `EB_SPEED_PER_D`, `FIRE_RATE_*`: tốc độ đạn và tần suất bắn của quái.
- `ENEMY_HP_GROWTH`, `HERO_*`: máu quái theo màn và chế độ Anh Hùng.
- `WAVES_BASE`, `WAVE_GAP_*`: độ dài màn.
- `DROP_*`, `CLEAR_COINS*`, `COIN_MULT`: rơi đồ và kinh tế.

Máu/chiêu của từng trùm ở `PD.BOSSES`, máu/kiểu bắn từng quái ở `PD.ENEMIES`, giá nâng cấp ở `PD.UPGRADES` và `costBase` của `PD.PLANES`.
