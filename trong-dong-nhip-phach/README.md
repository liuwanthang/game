# Trống Đồng Nhịp Phách

Game âm nhạc nhịp điệu cho cả gia đình. Nốt rơi xuống 4 làn, gõ đúng lúc nốt chạm mặt trống đồng. Toàn bộ nhạc (sáo trúc, đàn bầu, đàn tranh, kèn bầu, trống, phách, mõ, chiêng) được sáng tác tự động và tổng hợp bằng WebAudio, không dùng file âm thanh hay ảnh có sẵn.

## Cách chơi

- **Máy tính:** phím `D` `F` `J` `K` (hoặc 4 phím mũi tên). `Esc`/`P` tạm dừng.
- **Điện thoại/máy tính bảng:** chạm vào làn, dùng nhiều ngón cùng lúc. Chơi được cả dọc lẫn ngang.
- **Nốt dài:** giữ tới hết đuôi. **Nốt đôi** (viền trắng): gõ 2 làn cùng lúc.
- Thanh **Hơi trống** giảm khi trượt, hết là thua bài. Gõ trúng sẽ hồi.
- Qua bài = 1 sao, hạng A = 2 sao, hạng S = 3 sao (mỗi mức Dễ/Thường/Khó tính riêng, tối đa 270 sao). Gom sao để mở vùng mới.
- **Đấu đôi:** 2 người chung một máy, mỗi người tự chọn mức. Người 1 `A S D F`, người 2 `J K L ;` hoặc phím mũi tên; trên màn cảm ứng mỗi người một nửa màn hình. Không ai bị thua giữa chừng.
- **Liên khúc:** 3 bài liền của một vùng ở mức Thường, Hơi trống không hồi giữa các bài.
- **Luyện tập:** chậm 75%, không thua, không tính điểm.
- **Cài đặt → Đo độ trễ:** dùng khi nghe bằng loa/tai nghe Bluetooth thấy nốt lệch nhạc.

## Nội dung

- 6 vùng × 5 bài = 30 bài, mỗi bài 1:20–2:15, 3 mức khó (cấp 1–15). Một lượt hết 3 mức ≈ 2 giờ 40 phút nhạc; tính cả chơi lại để lấy hạng S, Liên khúc và Đấu đôi ≈ 6 giờ.
- 30 nhiệm vụ, 21 món ở cửa hàng (6 mặt trống, 6 kiểu nốt, 5 hiệu ứng, 4 tiếng gõ), 6 Liên khúc.
- **Độ khó:** 9 bài đầu (Làng Quê và gần hết Chợ Phiên, khoảng 10–15 phút đầu) nốt thưa, trừ máu nhẹ. Từ bài 10 (*Đêm Lửa Bản Xa*) số nốt mỗi giây gần gấp đôi, có nốt móc kép, nốt đôi, mỗi lần trượt trừ máu gấp 2–3 lần; vùng Đại Ngàn và Đền Hùng ở mức Khó rất khó.

## Cấu trúc file

```
trong-dong-nhip-phach/
├── index.html      ← trang game
├── style.css       ← giao diện các màn hình HTML
├── cover.jpg       ← ảnh bìa
├── game.json       ← thông tin cho trang chủ
└── js/
    ├── data.js     ← KHỐI CÂN BẰNG (BALANCE) + vùng, 30 bài, cửa hàng, nhiệm vụ
    ├── music.js    ← sáng tác nhạc tự động từ thông số bài (có seed, không dùng DOM)
    ├── chart.js    ← tạo bản phổ nốt 4 làn theo nhạc và mức khó (không dùng DOM)
    ├── logic.js    ← chấm nốt, liên hoàn, máu, điểm, hạng, thưởng, mở khoá (không dùng DOM)
    ├── save.js     ← lưu tiến trình (localStorage, khoá "tdnp_save_v1")
    ├── audio.js    ← nhạc cụ tổng hợp WebAudio + bộ lên lịch phát nhạc (đối tượng Sound)
    ├── render.js   ← vẽ Canvas 2D: mặt trống đồng, nốt, phông nền 6 vùng, hiệu ứng, HUD
    ├── ui.js       ← màn hình HTML: trang chủ, hành trình, đấu đôi, liên khúc, nhiệm vụ, cửa hàng, cài đặt, kết quả
    └── main.js     ← vòng lặp, điều khiển phím/cảm ứng, tạm dừng, kết thúc bài
```

## Chỉnh cân bằng

Mọi thông số nằm trong khối `BALANCE` ở đầu `js/data.js`:

- `KNEE_SONG`: bài bắt đầu tăng độ khó (mặc định 9 = bài thứ 10).
- `NPS`: số nốt mỗi giây cho từng mức, nhóm đầu (`early`) và nhóm sau (`late`).
- `MIN_GAP_STEPS`, `MIN_GAP_SEC`, `JACK_MIN_SEC`: khoảng cách tối thiểu giữa các nốt.
- `HOLD_*`, `CHORD_RATE`: nốt giữ, nốt đôi.
- `WINDOWS`: cửa sổ chấm Hoàn hảo/Tốt/Được (giây).
- `HEAL`, `DRAIN`: hồi và trừ Hơi trống.
- `GRADES`, `COIN_*`, `REGION_STARS`: hạng, xu thưởng, số sao mở vùng.
- `SONG_SECONDS`, `TRAVEL_*`, `PRACTICE_RATE`, `MEDLEY_SONGS`.

Muốn đổi một bài: sửa `bpm`, `scale`, `lead`, `energy` trong mảng `SONGS`. Muốn có giai điệu khác hẳn: đổi `seed` của bài (đặt ngay sau mảng `SONGS`).
