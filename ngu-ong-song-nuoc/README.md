# Ngư Ông Sông Nước 🎣

Game câu cá cho bé 7–12 tuổi. Canvas 2D, JavaScript thuần, không thư viện ngoài. Tiến trình lưu trong `localStorage` với khoá `nosn_save_v1`.

## Cách chơi

- **Ném câu:** giữ nút 🎣 (hoặc phím Space, hoặc chạm giữ màn hình) để lấy lực, thả tay để ném.
- **Chọn độ sâu:** lưỡi câu chìm dần, bấm một lần để dừng ở độ sâu muốn câu.
- **Giật:** cá rỉa mồi (phao nhún, dấu `?`) thì chờ. Phao chìm hẳn và hiện dấu `!` thì bấm **GIẬT**. Giật sớm hay chậm cá đều bỏ đi.
- **Kéo cá:** giữ nút để cuốn dây, thả tay khi thanh căng dây chuyển đỏ. Dây đứt thì chỉ mất cá, không mất đồ. Dây chùng quá 4 giây cá sẽ tuột lưỡi. Cá vùng vẫy mạnh thì nên thả tay, cá mệt thì kéo nhanh.
- **Tiến trình:** bán cá (tự động) → mua cần câu, mồi, phương tiện, phụ kiện → đi vùng xa hơn. Câu đủ 10 loài thường của một vùng thì cá huyền thoại của vùng đó mới xuất hiện (cần đúng giờ, đúng thời tiết, đúng mồi).
- Nút **⏩ Chờ** nhảy tới mốc giờ tiếp theo (0h, 5h, 7h, 12h, 17h, 19h), thời tiết đổi theo.
- Phím tắt trên máy tính: Space/Enter câu · B mồi · M bản đồ · S cửa hàng · C bách khoa · Q nhiệm vụ · W chờ · Esc đóng.

## Nội dung

- 6 vùng: Bến Sông Quê, Đầm Sen, Kênh Rạch Miền Tây, Vịnh Hạ Long, Biển Khơi, Hồ Băng Trên Núi.
- 66 loài: 60 cá thường (4 bậc hiếm) + 6 cá huyền thoại. Có cá chỉ ra ban đêm, lúc bình minh hoặc hoàng hôn, khi mưa hoặc bão.
- 8 cần câu, 6 mồi, 5 phương tiện, 5 phụ kiện, 30 nhiệm vụ, bách khoa có cá kỷ lục 👑.
- Độ khó: khoảng 10 phút đầu cá rất yếu so với cần (dễ làm quen). Từ Đầm Sen trở đi cá khoẻ ngang hoặc hơn cần, phải canh nhả dây. Thời gian bấm "Giật!" ngắn dần theo vùng và độ hiếm.
- Thời lượng ước tính (mô phỏng): khoảng 5–6 giờ để mở hết vùng và mua Cần Long Vương, thêm vài giờ để săn đủ 66 loài.

## Cấu trúc file

```
ngu-ong-song-nuoc/
├── index.html      ← khung trang, thanh trên/dưới, màn mở đầu
├── style.css       ← giao diện (co giãn cho điện thoại dọc/ngang)
├── cover.jpg       ← ảnh bìa trên trang chủ
├── game.json       ← thông tin cho trang chủ
├── _headers        ← Cache-Control: no-cache
└── js/
    ├── data.js     ← KHỐI CÂN BẰNG (NGO.BAL) ở đầu file + toàn bộ dữ liệu: cá, cần, mồi, vùng, nhiệm vụ
    ├── logic.js    ← logic không phụ thuộc canvas: sinh cá, câu, kéo cá, kinh tế, nhiệm vụ, lưu
    ├── render.js   ← vẽ Canvas 2D: trời, cảnh nền, nước, cá, ông câu, hiệu ứng, thanh căng dây
    ├── audio.js    ← âm thanh tự tạo bằng Web Audio
    ├── ui.js       ← bảng HTML: bản đồ, cửa hàng, bách khoa, nhiệm vụ, cài đặt, thẻ cá
    └── main.js     ← khởi tạo, điều khiển (chạm/chuột/phím), vòng lặp
```

## Chỉnh độ khó

Mọi thông số cân bằng nằm trong `NGO.BAL` ở **đầu file `js/data.js`**:

- `HOLD_BASE`, `HOLD_PER_R`, `TENSION_RESPONSE`, `DART_KICK`, `TENSION_DROP`: độ gắt của thanh căng dây.
- `BITE_WINDOW_*`: thời gian được phép bấm "Giật!".
- `RUN_SPEED`, `SLACK_ESCAPE_TIME`, `STAMINA_*`: cá chạy dây, tuột lưỡi, sức bền cá.
- `RARITY_WEIGHT`, `LEGEND_CHANCE`: tỉ lệ ra cá hiếm và cá huyền thoại.
- `DAY_LENGTH_SEC`, `WEATHER_WEIGHT`: độ dài ngày đêm, tỉ lệ thời tiết.
- `SIZE_PRICE_*`, `FIRST_CATCH_BONUS`, `STORM_PRICE_MULT`: kinh tế.

Lực cá (`power`) và giá (`price`) của từng loài nằm trong bảng `NGO.FISH` cùng file. Giá đồ nằm ở `NGO.RODS`, `NGO.BAITS`, `NGO.VEHICLES`, `NGO.GEAR`.

Kiểm tra sau khi chỉnh (chạy trong thư mục `Game/`):

```bash
node _src/ngu-ong-song-nuoc/test/keo-ca.cjs     # tỉ lệ kéo được từng loài cá với từng cần
node _src/ngu-ong-song-nuoc/test/mo-phong.cjs   # mô phỏng chơi cả game, in mốc thời gian
```
