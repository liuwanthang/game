# Quán Phở Phố Cổ

Game nấu ăn, chạy đua thời gian cho bé 7–12 tuổi. Mở quán từ gánh phở Bờ Hồ tới nhà hàng sân thượng Sài Gòn: nấu món, thêm topping, mang cho khách trước khi khách hết kiên nhẫn.

## Cách chơi

1. Chạm **bếp** (nồi phở, lò bánh mì…) để nấu phần nền. Mỗi bếp nấu được 2 phần cùng lúc (nâng cấp lên 3).
2. Khi món chín, chạm **khay topping** (thịt bò, trứng, đậu xanh…) để thêm vào.
3. Chạm **món đã xong** để mang cho khách đang gọi (ưu tiên khách sắp hết tim).
4. Đồ uống, tráng miệng có sẵn (trà đá, trà chanh, bánh flan): chạm là mang đi ngay.
5. Món nướng (bánh mì, bánh xèo, sườn) để lâu sẽ **cháy**: chạm món cháy để bỏ. Chạm thùng rác rồi chạm món để bỏ món làm sai.
6. Kiếm đủ xu để đạt 1–3 sao. Mở quán mới cần qua ca 12 của quán trước **và** đủ số sao.

Máy tính: dùng chuột; phím `1`–`4` nấu ở bếp tương ứng, `T` thùng rác, `P`/`Esc` tạm dừng. Điện thoại: chạm; chơi được cả màn hình dọc lẫn ngang.

## Nội dung

- 5 quán × 12 ca = 60 ca (ca 12 là "ca lớn"), 25 món, 10 loại bếp, 16 topping, 3 đồ có sẵn.
- 8 kiểu khách: anh khách quen, bà cụ, cậu học sinh, chú công nhân, chị văn phòng, khách du lịch, anh giao hàng, Vua Đầu Bếp.
- 33 nâng cấp bếp, 15 món trang trí, 4 phụ bếp tự động (Cún Vàng, Phụ bếp Tí, Chị Mai, Bác Ba).
- 30 nhiệm vụ có thưởng, chế độ Vô tận cho từng quán, combo phục vụ liên tục.
- Độ khó: 5 ca đầu (khoảng 10–12 phút) rất dễ, có bàn tay chỉ dẫn. Từ ca 6 khách đông hơn, gọi 2–3 món, ít kiên nhẫn hơn; các quán sau còn khó hơn.

## Cấu trúc file

```
quan-pho-pho-co/
├── index.html      ← trang game
├── style.css       ← giao diện các màn hình HTML
├── cover.jpg       ← ảnh bìa
├── game.json       ← thông tin cho trang chủ
└── js/
    ├── data.js     ← KHỐI CÂN BẰNG + dữ liệu món, bếp, quán, khách, cửa hàng, nhiệm vụ
    ├── logic.js    ← luật chơi (không dùng DOM, chạy được bằng Node để test)
    ├── save.js     ← lưu tiến trình (localStorage, khoá "qppc_save_v1")
    ├── art.js      ← mọi hình vẽ Canvas 2D: món ăn, bếp, nhân vật, phông nền, icon
    ├── render.js   ← bố cục màn chơi (ngang/dọc), vẽ cảnh, hiệu ứng, HUD
    ├── audio.js    ← âm thanh + nhạc nền tổng hợp bằng WebAudio
    ├── ui.js       ← màn hình HTML: bản đồ, chuẩn bị ca, kết quả, cửa hàng, nhiệm vụ
    └── main.js     ← vòng lặp, điều khiển, chuyển màn hình
```

## Chỉnh độ khó

Mở `js/data.js`, khối `BALANCE` ở đầu file:

- `EASY_SHIFTS`, `EASY_MAX_D`, `HARD_START_D`: giai đoạn dễ và mức nhảy độ khó ở ca 6.
- `SHIFT_TIME`, `PATIENCE`, `SPAWN_GAP_EASY`, `SPAWN_GAP_HARD`, `ITEMS_MAX_AT`: thời lượng ca, kiên nhẫn của khách, tốc độ khách đến, số món mỗi lần gọi.
- `STAR_RATIO`, `CAL_REACTION`: mục tiêu sao. Mục tiêu tự tính bằng cách cho một "người chơi giỏi" ảo chơi thử ca đó, nên đổi hằng số nào thì mục tiêu cũng tự khớp theo.
- `STAR_GATE`: số sao cần để mở từng quán.
- Giá món ở `QP.DISHES`, giá nâng cấp ở `STATION_PRICE`, `QP.DECOS`, `QP.HELPERS`.

Kiểm tra nhanh bằng Node (không cần trình duyệt):

```bash
node -e "require('./js/data.js');require('./js/logic.js');const Q=globalThis.QP;for(let l=0;l<5;l++)console.log(Q.LOCATIONS[l].name, Q.shiftTargets(l,0), Q.shiftTargets(l,11))"
```
