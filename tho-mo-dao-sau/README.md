# Thợ Mỏ Đào Sâu

Game đào mỏ cho bé 4–6 tuổi (kiểu Motherload). Bé lái xe khoan chibi đào xuống 1.000 m, gom đá quý về làng bán, nâng cấp xe và hạ 5 trùm. Đồ hoạ vẽ bằng Canvas 2D, không dùng thư viện ngoài.

## Cách chơi

- **Máy tính:** ← → đi và khoan ngang, ↓ khoan xuống, ↑ bay lên. Space đặt bom, H về nhà, 1–6 dùng đồ (1 can xăng, 2 hộp sửa, 3 bom, 4 thuốc nổ, 5 pháo sáng, 6 khiên), Esc tạm dừng.
- **Điện thoại:** cần điều khiển tròn bên trái, nút 🏠 Về nhà, 💣 Bom và hàng đồ dùng bên phải.
- Đầy túi, sắp hết xăng hay máu thì bấm 🏠: bóng bay đưa xe về làng, tự bán quặng, đổ xăng và sửa xe miễn phí. Hết xăng hay hết máu cũng chỉ được đưa về nhà, không mất gì.
- Mỗi 200 m có một trùm canh đá phong ấn. Hạ trùm sẽ mở đường xuống và mở thang máy tới tầng sau.

## Nội dung

- 5 tầng: Đất Nâu Đồng Cỏ, Hang Đá Xám, Hang Pha Lê, Hang Dung Nham, Lõi Kỳ Diệu (mỗi tầng 100 hàng ô = 200 m).
- 20 loại khoáng, 15 rương báu, sổ sưu tập.
- 6 nâng cấp × 8 cấp: Mũi khoan, Bình xăng, Thân xe, Túi đựng, Quạt mát, Động cơ.
- 6 đồ dùng: Can xăng, Hộp sửa, Bom nhỏ, Thuốc nổ to, Pháo sáng, Khiên bóng.
- 5 loại quái (Sâu Đất, Dơi Hang, Nhện Pha Lê, Bọ Lửa, Ma Đá) và 3 chướng ngại (đá tảng rơi, túi khí, dung nham).
- 5 trùm: Vua Chuột Chũi, Nhện Đá Khổng Lồ, Rồng Pha Lê, Cua Dung Nham, Người Đá Lõi. Máu trùm được giữ giữa các lần đánh, nên bé luôn tiến bộ.
- 4 trang phục: Bé Tí, Bé Na Thỏ (trùm 1), Bé Bin Khủng Long (trùm 3), Bé Mây Phi Hành Gia (trùm 5).
- 21 mục tiêu gợi ý có thưởng xu.

## Độ khó

- 90 m đầu (khoảng 10 phút đầu): đất mềm, không quái, không đá rơi.
- Bot mô phỏng (chơi giỏi, không nghỉ) hạ trùm cuối sau ~40–80 phút; bé 4–6 tuổi chơi chậm hơn khoảng 3 lần nên mất ~2,5–3 giờ, chưa kể sưu tập đủ 20 khoáng và nâng cấp 36 lần.
- Từ khoảng 100 m trở đi: sâu đất, đá tảng rơi. Sau trùm 1: đá cứng cần nâng mũi khoan, dơi, túi khí, nóng dần (cần Quạt mát), xăng hao nhanh hơn, giá nâng cấp tăng ~3,4 lần mỗi cấp.

## Cấu trúc file

```
tho-mo-dao-sau/
├── index.html      giao diện HTML (HUD, nút ảo, cửa hàng)
├── style.css       giao diện
├── cover.jpg       ảnh bìa
└── js/
    ├── data.js     ★ KHỐI CÂN BẰNG `BAL` ở đầu file + dữ liệu khoáng, nâng cấp, quái, trùm, mục tiêu
    ├── world.js    tạo bản đồ 32 × 500 ô theo hạt giống (hang, quặng, rương, phòng trùm)
    ├── logic.js    vật lý, đào, quái, vật phẩm, cửa hàng, lưu (không cần canvas)
    ├── bosses.js   hành vi 5 trùm
    ├── sprites.js  vẽ xe khoan + bé chibi, quái, trùm, đá quý
    ├── render.js   vẽ đất (cache từng chunk), nền thị sai, ánh sáng, hạt, làng
    ├── audio.js    âm thanh tổng hợp WebAudio
    └── ui.js       điều khiển, HUD, cửa hàng, vòng lặp chính
tools/sim.js        bot tự chơi bằng node để đo thời gian và độ khó: `node tools/sim.js . 123`
```

## Chỉnh độ khó

Mở `js/data.js`, sửa khối `BAL` ở đầu file: tiêu hao xăng (`FUEL_*`), nhiệt (`TEMP_*`, `HEAT_DMG`), sát thương (`GAS_DMG`, `BOULDER_DMG`, `LAVA_DMG`), mật độ quặng (`ORE_DENSITY`), số hang và quái (`CAVES`, `CAVE_MONSTERS`), giá nâng cấp (`COST_GROWTH` và số trong `costs(...)`), vùng dễ đầu game (`EASY_ROWS`). Máu và sát thương của quái/trùm nằm ở `TM.MONSTERS` và `TM.BOSSES` cùng file.

Tiến trình lưu trong `localStorage` với khoá `tmds_save`.
