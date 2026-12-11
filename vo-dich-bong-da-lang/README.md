# Vô Địch Bóng Đá Làng ⚽

Bóng đá 7 người, góc nhìn như truyền hình trực tiếp (camera ngang theo đường biên dọc). Dẫn dắt đội bóng làng leo từ **Hạng Xã → Hạng Huyện → Hạng Tỉnh → Vô Địch Quốc Gia**. Mỗi mùa 14 vòng (8 đội đá vòng tròn 2 lượt), top 2 lên hạng, 2 đội cuối xuống hạng. Xen giữa là **Cúp Làng Quê** (tứ kết sau vòng 4, bán kết sau vòng 8, chung kết sau vòng 12).

## Cách chơi

Nút xếp hình thoi như tay cầm máy chơi game: **dưới** Chuyền, **trái** Sút, **trên** Chọc khe, **phải** Chuyền bổng. Mọi cú chuyền/sút đều **giữ nút để lấy lực, thả ra để thực hiện** (chạm nhẹ = chuyền cho người gần, giữ lâu = chuyền xa, căng). Vòng nét đứt trên sân báo trước ai sẽ nhận bóng; người nhận tự chạy ra đón.

| | Máy tính | Điện thoại | Tay cầm |
|---|---|---|---|
| Di chuyển | Mũi tên / WASD | Kéo ở nửa trái màn hình | Cần trái |
| Chuyền sệt / Áp sát (giữ) | K | Nút dưới | A |
| Sút / Xoạc | J | Nút trái | X |
| Chọc khe / Gọi đồng đội áp sát (giữ) | I | Nút trên | Y |
| Chuyền bổng, tạt / Đổi người | L (đổi người: cả Q) | Nút phải | B (đổi người: cả LB) |
| Tăng tốc | Shift / Space | Nút Tăng tốc | RB / RT |
| Tạm dừng | P / Esc | Nút ⏸ | |

Hằng số thanh lực: `THOI_GIAN_SAC_CHUYEN`, `THOI_GIAN_SAC_SUT` trong `js/can-bang.js`.

**Chạy chỗ & phối hợp tự động** (`tinhChayCho` trong `js/tran-dau.js`): khi đội có bóng, mỗi ~0,4 giây các cầu thủ không cầm bóng được giao vai theo vị trí bóng — chạy cánh xa (bóng bên phải thì tiền đạo dạt sang trái), chạy chéo sau lưng hậu vệ, chiếm cột gần/cột xa khi bóng ở gần biên ngang, hỗ trợ phía trước/phía sau, chồng biên, giữ lưới — rồi tự tìm chỗ trống quanh đó. Người vừa chuyền tự chạy tiếp để bật tường. Người có dấu » trên đầu đang chạy chỗ. Bên phòng ngự có kèm người theo phân công (`tinhKemNguoi`). Đội máy chạy chỗ nhiều hay ít theo `CHAY_CHO_AI`, đồng đội người chơi kèm người theo `KEM_DONG_DOI`. Giữa các trận: mua/bán cầu thủ, luyện tập, nâng cấp sân tập, khán đài, phòng y tế, nhận thưởng nhiệm vụ. Trận nào ngại đá thì bấm **Mô phỏng nhanh** (nhận 80% thưởng).

## Nội dung

- 32 đội (31 đội máy + đội của bạn), ~290 cầu thủ có tên, 5 chỉ số: Tốc độ, Sút, Chuyền, Rê bóng, Phòng thủ
- 4 hạng đấu + cúp, 6 sân (bãi cỏ đầu làng, sân xã, sân huyện, SVĐ tỉnh ban đêm, SVĐ Quốc Gia, sân ven biển), có trận mưa
- 5 sơ đồ (2-3-1, 3-2-1, 2-2-2, 3-1-2, 1-3-2 mở ở Hạng Huyện)
- Ném biên, phạt góc, phát bóng, đá phạt, phạt đền, cột dọc, xà ngang
- 28 nhiệm vụ, 3 cơ sở × 5 cấp, 3 mức khó
- Ước tính ~6 giờ chơi để lên tới Quốc gia và tranh chức vô địch (có thể chơi tiếp các mùa sau, đối thủ mạnh dần)

## Độ khó

- Trận giao hữu làm quen + 2 vòng đầu Hạng Xã: đối thủ rất yếu (khoảng 10–15 phút đầu).
- Từ vòng 3 Hạng Xã: đối thủ khôn hẳn lên, sau đó tăng đều theo vòng và theo hạng.
- Các mùa sau khi đã ở Quốc gia: đối thủ tiếp tục mạnh thêm.

## Cấu trúc file

```
vo-dich-bong-da-lang/
├── index.html          trang chính
├── style.css           giao diện
├── game.json           thông tin cho trang danh sách game
└── js/
    ├── can-bang.js     ★ KHỐI HẰNG SỐ CÂN BẰNG (tốc độ, thủ môn, AI, đường cong độ khó, tiền thưởng…)
    ├── du-lieu.js      tên cầu thủ, 31 đội, 6 sân, sơ đồ, áo đấu, nhiệm vụ
    ├── tran-dau.js     lõi trận đấu: vật lý bóng, AI, luật (không vẽ, chạy được trong node)
    ├── su-nghiep.js    mùa giải, lịch, bảng xếp hạng, cúp, lên/xuống hạng, chợ, luyện tập
    ├── am-thanh-luu.js âm thanh tự tạo bằng Web Audio + lưu localStorage
    ├── ve.js           vẽ góc nhìn truyền hình bằng Canvas 2D, HUD, radar
    ├── dieu-khien.js   bàn phím, cảm ứng, tay cầm
    ├── giao-dien.js    các màn hình HTML (trụ sở, đội hình, chuyển nhượng…)
    └── main.js         vòng lặp, bắt đầu/kết thúc trận, xử lý nút bấm
```

**Chỉnh độ khó:** mở `js/can-bang.js`. Quan trọng nhất là `AI_YEU` / `AI_MANH` (AI nội suy giữa hai mức này theo sức mạnh `s` 0..1), `S_TRAN_DAU`, `S_THEO_HANG` (đường cong độ khó) và `DO_KHO` (hệ số cho Dễ/Thường/Khó). Thủ môn: các hằng `TM_*`.

## Lưu

Khoá `localStorage`: `vdbd_suNghiep` (sự nghiệp) và `vdbd_caiDat` (cài đặt).
