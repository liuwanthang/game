# Chiến Tuyến Ngàn Năm

Game chiến thuật đẩy đường (kiểu Age of War) cho bé 7–12 tuổi và gia đình. Hai thành đối diện trên một chiến tuyến: luyện quân, xây tháp, dùng phép để phá thành địch, đi qua 5 thời đại. Nhân vật, thành, hiệu ứng vẽ bằng Canvas 2D; nhạc nền và âm thanh tự tổng hợp bằng Web Audio. Không dùng thư viện ngoài.

## Cách chơi

- **Máy tính:** bấm nút quân hoặc phím `1`–`6` để luyện quân, `Q W E R` dùng phép, `T` mở bảng tháp, `M` Khai mỏ, `L` Luyện binh, `V` Tiến hoá (Sinh tồn), `A` bật/tắt Auto, `F` tốc độ x2, `Space`/`Esc` tạm dừng, `←` `→` hoặc kéo chuột để xem chiến trường, bấm vào bản đồ nhỏ để nhảy tới.
- **Điện thoại:** bảng nút nằm dưới chiến trường (không che quân), vuốt màn hình để xem, giữ lâu vào nút quân để xem thông tin. Xoay ngang để thấy rộng hơn; xoay dọc thì nút to hơn.
- **Khắc chế:** Bộ binh thắng Kỵ binh · Kỵ binh thắng Tầm xa và Công thành · Tầm xa thắng Bộ binh · Khiên chịu tên đạn · Công thành phá Khiên, Tinh anh và phá thành ×2,5.
- **Trùm:** khi trùm còn sống, thành địch có khiên không phá được.
- **Đợt tấn công lớn:** tiếng tù và báo hiệu địch kéo đến đông. Địch giàu dần theo thời gian, kéo dài trận là bất lợi.

## Nội dung

- 5 thời đại, mỗi thời đại 6 quân (Bộ binh, Tầm xa, Khiên, Kỵ binh, Công thành, Tinh anh) = 30 quân, 4 tháp × 3 cấp = 20 tháp, 1 trùm, 1 bản nhạc nền riêng.
- 40 trận chiến dịch (8 trận mỗi thời đại, trận 8 là trùm), một số trận ban đêm có lớp ánh sáng.
- 5 trùm: Vua Ma Mút, Người Khổng Lồ Đồng, Hắc Long Đại Tướng, Pháo Đài Di Động, Titan Vũ Trụ; mỗi trùm có chiêu riêng (dậm đất, đập sóng xung kích, gọi lính, pháo kích, tia laser).
- 10 trận thử thách: chỉ dùng gậy, giữ hang 4 phút, không tháp, nghèo khó, không phép, hai đại tướng, chớp nhoáng, đêm đen, đổ bộ, ba Titan.
- 12 phép mở dần (mang theo 3, Học Viện mở ô thứ 4).
- Trong trận: Khai Mỏ (vàng ×1,3/×1,6/×2), Luyện Binh (5 cấp, +15% mỗi cấp), xây/nâng/bán tháp.
- Học Viện: 12 nâng cấp vĩnh viễn (88 cấp) mua bằng 💎 ngọc.
- Sinh Tồn "Vượt Ngàn Năm": bắt đầu ở Đồ Đá, hạ địch lấy kinh nghiệm để tiến hoá; địch cũng tiến hoá theo thời gian. Mở sau khi hạ trùm 1.
- Auto: máy tự luyện quân, xây tháp, dùng phép (chơi kém hơn người chơi chăm chú). Độ khó Dễ / Thường / Khó ở Cài đặt.
- Tự lưu bằng `localStorage`, khoá `ctnn_save`.

## Độ khó (đo bằng `node tools/sim.js`)

- 12 trận đầu (30% chiến dịch, khoảng 10–20 phút đầu): địch ít tiền, yếu, không tháp, không khắc chế. Auto thắng ngay lần đầu, mỗi trận 1,5–4 phút.
- Từ trận 13: địch giàu hơn 60% rồi tăng dần, khoẻ hơn 25% rồi tăng dần, có 1–3 tháp, chọn quân khắc chế, dùng phép từ trận 21, gom quân đánh theo đợt. Ở độ khó Thường các trận nửa sau kéo dài 5–12 phút, các trận trùm thời 3–5 thường phải đánh lại và nâng cấp Học Viện.
- Ước tính (Auto, tốc độ x1, có đánh lại và cày ngọc khi thua): Thường ≈ 7,5 giờ cho chiến dịch, cộng 10 thử thách và Sinh tồn là hơn 9 giờ. Dễ ≈ 2 giờ chiến dịch.

## Cấu trúc file

```
chien-tuyen-ngan-nam/
├── index.html       khung HTML: chiến trường, bảng điều khiển, các màn hình menu
├── style.css        giao diện (bố cục ngang/dọc, nút, cửa sổ)
├── cover.jpg        ảnh bìa
├── js/
│   ├── data.js      ★ KHỐI CÂN BẰNG `CT.BAL` ở đầu file + dữ liệu thời đại, quân, tháp, phép, trận, Học Viện
│   ├── logic.js     mô phỏng trận (không cần canvas): quân, đạn, tháp, phép, trùm, AI địch, Auto
│   ├── audio.js     nhạc nền 6 bản (menu + 5 thời đại, viết bằng nốt ở `SONGS`) và hiệu ứng âm thanh
│   ├── draw.js      vẽ nhân vật, thú cưỡi, cỗ máy, trùm, chân dung nút
│   ├── scene.js     khung vẽ cảnh, hạt hiệu ứng, thanh máu
│   ├── scene-gfx.js nâng cấp đồ hoạ: nền 3 lớp thị sai, thành chi tiết, tháp, ánh sáng, bóng đổ, hạt bay theo vùng
│   ├── ui.js        lưu tiến trình, menu, bản đồ, Học Viện, bảng điều khiển trong trận, kết quả
│   └── main.js      vòng lặp, camera, điều khiển chuột/cảm ứng/bàn phím, HUD trên canvas
└── tools/
    ├── sim.js        mô phỏng cả chiến dịch bằng Auto để kiểm tra đường cong độ khó
    └── test-logic.js kiểm tra mọi lệnh, phép, tháp, trùm, thử thách, sinh tồn
```

Muốn chỉnh độ khó: sửa `CT.BAL` đầu `js/data.js` (`enemyIncome`, `enemyStat`, `EASY_END`, `BOSS_HP`, `DIFF`…) rồi chạy `node tools/sim.js thuong` để xem lại.
