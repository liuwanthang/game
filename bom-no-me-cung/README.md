# Bom Nổ Mê Cung

Game đặt bom trong mê cung (kiểu Bomberman) cho bé 4–6 tuổi, chơi tay hoàn toàn. Viết bằng JavaScript thuần, nhân vật và quái vẽ bằng Canvas 2D, âm thanh tạo bằng Web Audio, không dùng thư viện ngoài.

## Cách chơi

- **Phiêu lưu**: đi qua 8 thế giới × 8 màn (màn 8 là trùm). Đặt bom phá thùng, nhặt đồ, hạ hết quái để **Cổng Cầu Vồng** 🌈 mở rồi chạy vào cổng.
- **Sao mỗi màn**: ⭐ qua màn · ⭐ không mất tim · ⭐ nhanh hơn thời gian chuẩn của thế giới. Tổng 192 ⭐.
- **Xu 🪙**: hạ quái, nhặt túi xu trong thùng, sao mới, qua màn lần đầu, hạ trùm. Thua vẫn giữ xu đã nhặt.
- **Cửa hàng**: nâng cấp vĩnh viễn (thêm bom, lửa xa hơn, chạy nhanh, thêm tim; mỗi loại 3 bậc) và mua 6 nhân vật (Bé Bom, Mèo Cam, Thỏ Hồng, Ếch Xanh, Gấu Nâu, Robot Bạc), mỗi nhân vật có điểm mạnh riêng.
- **Đấu Bot**: đấu với 1–3 bot (Dễ / Vừa / Khó), thắng được thưởng xu.
- **Đấu Đôi**: 2 người chung một máy (thêm được 0–2 bot). Trên điện thoại/máy tính bảng màn dọc, người 2 dùng bộ nút phía trên (đã xoay ngược); màn ngang thì mỗi người một bên.
- **Chế độ Dễ** (Cài đặt): +2 tim, quái chậm 20%, trùm ít máu hơn 30%, bom của bé không làm bé đau. Game tự gợi ý bật khi bé thua một màn 3 lần.

### Điều khiển

| | Điện thoại / máy tính bảng | Bàn phím |
|---|---|---|
| Đi | D-pad (bấm và trượt ngón tay) | Mũi tên hoặc W A S D |
| Đặt bom | Nút 💣 | Space, Enter, J |
| Kích nổ (khi có Bom Bấm Nút) | Nút 💥 | X hoặc K |
| Tạm dừng | Nút ⏸ | P hoặc Esc |
| Đấu Đôi | Người 1: bộ nút trái/dưới · Người 2: bộ nút phải/trên | Người 1: W A S D + F (bom), G (nổ) · Người 2: mũi tên + Enter (bom), Shift phải (nổ) |

Ở các màn hình menu, bấm Enter/Space để chọn nút chính (Bắt đầu, Màn tiếp, Thử lại…).

## Nội dung

- **8 thế giới**: Đồng Cỏ Xanh, Bãi Biển Vui, Rừng Nấm, Sa Mạc Nắng (có ô cát lún làm chậm), Xứ Tuyết, Núi Lửa, Lâu Đài Kẹo, Vũ Trụ Sao (có cổng dịch chuyển).
- **16 loại quái**: Chấm Xanh, Bóng Bay, Cua Con (chỉ đi ngang), Sứa Hồng (xuyên thùng), Nấm Lùn (tách đôi), Ốc Sên (2 máu, đuổi theo), Rắn Cát, Bọ Hung (lao tới), Chim Cánh Cụt, Người Tuyết (ném tuyết, 3 máu), Đốm Lửa, Người Đá (3 máu), Kẹo Dẻo (dịch chuyển), Ma Kẹo, Người Sao Hoả, UFO Tí Hon. Một số quái ở thế giới sau biết né vùng bom.
- **8 trùm**: Vua Chấm Xanh (gọi quân), Cua Khổng Lồ (lao), Nấm Mẹ (sinh nấm), Bọ Cạp Vàng (đặt bom), Người Tuyết Khổng Lồ (ném tuyết 4 hướng), Rồng Lửa Con (phun lửa cả hàng/cột, có cảnh báo đỏ), Phù Thuỷ Kẹo (biến mất, gọi ma), Đĩa Bay Mẹ (đủ mọi chiêu). Dưới 50% máu trùm nổi giận: nhanh hơn, ra chiêu dày hơn.
- **12 vật phẩm** trong thùng: Thêm Bom 💣, Lửa To 🔥, Giày Nhanh 👟, Trái Tim ❤️, Khiên 🛡️, Đá Bom 🦶, Bom Xuyên 💥, Đồng Hồ ⏰, Bom Bấm Nút 🔴, Nam Châm 🧲, Lửa Vàng 🌟, Túi Xu To 💰 (mở dần theo thế giới).
- **Sổ Quái** ghi lại quái và trùm đã gặp.

## Độ khó

| Mốc | Cảm giác |
|---|---|
| Thế giới 1–2 (16 màn đầu, 25% game, khoảng 20–30 phút với bé) | Rất dễ: quái chậm, ít, đứng yên 2 giây đầu màn, **bom của bé không làm bé đau**, luôn có 💣 và 🔥 trong thùng |
| Từ thế giới 3 | Khó rõ rệt: lửa bom của mình làm đau (có cảnh báo trước), quái nhanh và đông hơn, có quái đuổi theo, quái nhiều máu, quái né bom |
| Thế giới 5–8 | Khó: quái lao tới, xuyên thùng, dịch chuyển, ném đạn; trùm có phun lửa, đặt bom. Cần nâng cấp ở Cửa hàng |

Máy chơi thử (bot trong `js/bot.js`) qua thế giới 1–2 ngay lần đầu, chỉ mất vài tim. Từ thế giới 3 trở đi bot thua nhiều lần mỗi màn và cần nâng cấp mới qua được.

## Cấu trúc file

```
bom-no-me-cung/
├── index.html        trang game
├── style.css         giao diện menu, thanh trên cùng, nút cảm ứng
├── js/can-bang.js    ★ KHỐI HẰNG SỐ CÂN BẰNG (máu, tốc độ, số quái, trùm, xu, giá cửa hàng…)
├── js/du-lieu.js     dữ liệu: 8 thế giới, 16 quái, 8 trùm, 12 vật phẩm, 6 nhân vật, lời nhắc
├── js/ban-do.js      sinh bản đồ từng màn (cố định theo số màn) và đấu trường
├── js/logic.js       logic trận: di chuyển, bom, lửa, quái, trùm, vật phẩm, thắng/thua (chạy được trong node)
├── js/bot.js         bot cho Đấu Bot (cũng dùng để chạy thử độ khó)
├── js/luu.js         tiến trình, sao, xu, cửa hàng, lưu localStorage
├── js/ve.js          vẽ bằng Canvas 2D: nhân vật, quái, trùm, bom, lửa, ô bản đồ, hiệu ứng
├── js/am-thanh.js    âm thanh và nhạc nền tự tạo bằng Web Audio
├── js/giao-dien.js   các màn hình menu
├── js/main.js        vòng lặp, bố trí màn hình, phím & cảm ứng
├── game.json         thông tin cho trang chủ
└── _headers          Cache-Control: no-cache cho html/css/js
```

## Chỉnh độ khó

Mọi thông số nằm ở đầu file `js/can-bang.js` (biến `CB`):

- `THE_GIOI`: mỗi thế giới một dòng — số quái (màn đầu → màn 7), hệ số tốc độ quái, mật độ thùng, số vật phẩm, thời gian chuẩn cho ⭐3, tỉ lệ quái biết né bom, thời gian quái đứng yên đầu màn.
- `BOM_MINH_GAY_DAU_TU_THE_GIOI`: từ thế giới nào thì lửa bom của bé làm bé đau (mặc định 3).
- `QUAI`: tốc độ, máu, tầm phát hiện, hồi chiêu của từng loại quái. `HE_SO_LAO`, `TOC_LAO_TOI_DA`: tốc độ khi quái lao tới.
- `TRUM`: máu, tốc độ, hồi chiêu, số quân con tối đa của 8 trùm.
- `TIM_CO_BAN`, `BAT_TU_SAU_KHI_TRUNG`, `BAT_TU_LUC_VAO`, `BOM_HEN_GIO`…: chỉ số của bé và bom.
- `XU`, `CUA_HANG`, `GIA_NHAN_VAT`: tiền thưởng và giá.
- `CHE_DO_DE`: mức giảm độ khó của Chế độ Dễ.
- `DAU`: Đấu Bot / Đấu Đôi (tim, thời gian, độ giỏi của bot).

Tiến trình lưu trong `localStorage` với khoá `bnmc_hoso_v1`.
