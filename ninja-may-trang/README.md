# Ninja Mây Trắng

Platformer đi cảnh cho bé 6–10 tuổi. Ninja nhỏ chạy, nhảy 2 lần, ném phi tiêu qua 5 vùng đất. Hạ trùm để mở kỹ năng mới, rồi quay lại màn cũ tìm cuộn bí kíp bị khoá.

## Cách chơi

| Máy tính | Điện thoại | Việc |
|---|---|---|
| ← → / A D | ◀ ▶ (trượt ngón tay qua lại được) | Chạy |
| Z / Phím cách / ↑ | ⤒ | Nhảy, bấm thêm lần nữa trên không để nhảy 2 lần |
| X (giữ để ném liên tục) | ✦ | Ném phi tiêu |
| C | 💨 | Lướt (mở sau trùm 1), phá tường nứt |
| (chạm tường + nhảy) | (chạm tường + ⤒) | Bám tường (mở sau trùm 2) |
| X | ✦ | Phi tiêu nảy vàng (mở sau trùm 3), làm chuông vàng mở cổng |
| V | 👤 | Hoá bóng (mở sau trùm 4), đi xuyên tường tím |
| Esc / P | ⏸ | Tạm dừng |

- 5 vùng đất × 8 màn (màn 8 là trùm) + 5 màn bí mật = 45 màn, 135 cuộn bí kíp.
- Mỗi vùng đất cần 18/27 cuộn để mở màn bí mật.
- Chạm đèn lồng để lưu chỗ hồi sinh. Rơi xuống vực, gai hoặc dung nham chỉ mất 1 tim và quay về chỗ an toàn gần nhất. Hết tim thì hồi sinh ở đèn lồng.
- Xu dùng để mua nâng cấp (tim, phi tiêu xa, ném nhanh, nam châm) và trang phục. Xu nhặt được vẫn giữ lại kể cả khi thoát giữa chừng.
- Mỗi màn có huy hiệu ⚡ nếu qua dưới thời gian chuẩn.
- Tiến trình tự lưu trong `localStorage` với khoá `nmt_save`.

## Cấu trúc file

```
ninja-may-trang/
├── index.html      khung trang, nút cảm ứng
├── style.css       giao diện menu, nút, bảng
├── cover.jpg       ảnh bìa
└── js/
    ├── data.js     ★ KHỐI HẰNG SỐ CÂN BẰNG (NJ.CB), kỹ năng, thế giới, quái, trùm, cửa hàng, trang phục, chữ hướng dẫn
    ├── level.js    tạo màn từ các đoạn (khe vực, bệ, gai, lò xo, bẫy…) theo độ khó; hạt giống cố định
    ├── engine.js   logic: va chạm ô gạch, ninja, quái, đạn, bẫy, vật phẩm (không dùng canvas)
    ├── boss.js     5 trùm (máy trạng thái, giai đoạn 2 khi còn nửa máu)
    ├── render.js   vẽ mọi thứ bằng Canvas 2D
    ├── input.js    bàn phím + cảm ứng
    ├── audio.js    hiệu ứng âm thanh và nhạc nền tổng hợp bằng WebAudio
    ├── save.js     lưu / mở khoá
    ├── ui.js       màn tiêu đề, bản đồ, cửa hàng, kỹ năng, tạm dừng, kết quả
    └── main.js     vòng lặp, chuyển màn, xử lý sự kiện
```

## Chỉnh độ khó

Mọi con số nằm trong `NJ.CB` ở đầu `js/data.js`:

- `SO_MAN_DE` (12): số màn đầu dễ (30% đầu = Rừng Tre + 4 màn đầu Thành Cổ). Độ khó `d` đi từ `DK_DE` (0,05 → 0,25) rồi nhảy lên `DK_KHO` (0,45 → 1,0).
- Các cặp `[d=0, d=1]`: `DAI_MAN` (độ dài màn), `TI_LE_QUAI`, `QUAI_TOI_DA`, `TOC_QUAI`, `KHOANG_CP` (khoảng cách đèn lồng), `TIM_RAI`, `KHE_MAX` (khe vực rộng nhất), `BAY_NHIEU` (tỉ lệ đoạn nguy hiểm).
- Vật lý ninja: `TRONG_LUC`, `NHAY`, `NHAY_2`, `CHAY`… Nếu đổi lực nhảy, chạy lại bộ kiểm tra để chắc mọi màn vẫn qua được.
- Trùm: máu trong `NJ.TRUM`, nhân chung bằng `TRUM_MAU_NHAN`, `TRUM_TOC_NHAN`, hồi máu khi ninja thua `TRUM_HOI_KHI_THUA`.
- Giá đồ: `NJ.NANG_CAP`, `NJ.TRANG_PHUC`.

Màn được tạo bằng hạt giống cố định trong `NJ.taoMan`, nên đổi thông số độ khó sẽ đổi hình dạng màn (cuộn bí kíp đã lưu vẫn tính theo số thứ tự 0–2 của màn).
