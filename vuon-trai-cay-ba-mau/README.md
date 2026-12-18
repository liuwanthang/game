# Vườn Trái Cây Ba Màu

Game ghép 3 cho cả gia đình. Bé **Na** giúp **bà Tư** sửa lại khu vườn cũ: mỗi màn thắng được ★, dùng ★ để sửa 40 món trang trí qua 5 khu vườn (Sân Trước Nhà → Ao Sen → Vườn Cây Ăn Trái → Nhà Kính Hoa → Chòi Đồi Hoàng Hôn).

## Cách chơi

| Việc | Máy tính | Điện thoại |
|---|---|---|
| Đổi chỗ 2 quả cạnh nhau | Kéo chuột, hoặc bấm quả này rồi quả bên cạnh | Vuốt quả sang bên, hoặc chạm 2 quả |
| Gợi ý | Phím H hoặc nút 💡 | Nút 💡 |
| Tạm dừng | Esc hoặc nút ⏸ | Nút ⏸ |
| Trợ giúp | Bấm nút 🔨 🧤 🧹 🪏 rồi bấm vào bàn | Như máy tính |

- Xếp 3 quả cùng loại thành hàng để phá. Đứng yên vài giây, hai quả gợi ý sẽ rung.
- Quả đặc biệt: 4 thẳng hàng → **quả sọc** (phá cả hàng/cột) · hình L/T → **bom hoa** · hình vuông 2×2 → **ong mật** (bay tới chỗ cần phá) · 5 thẳng hàng → **cầu vồng**. Đổi chỗ 2 quả đặc biệt với nhau để tạo tổ hợp.
- Vật cản (mở dần): băng (màn 3), thùng gỗ (8), dây leo (14), hạt dẻ (20), hộp quà (26), bùn lan (50), đá thần (65, chỉ vỡ bởi quả đặc biệt), quả hẹn giờ (80, phá trước khi về 0).
- Thắng sớm thì mỗi lượt dư thành một quả sọc nổ tung ("Vườn Bội Thu"), thêm điểm và xu.
- Hoa ✿ đánh giá theo điểm (1–3). Lần đầu qua màn +1 ★, lần đầu đạt 3 hoa thêm +1 ★.
- Xu 🪙 mua trợ giúp ở Cửa hàng, hoặc +5 lượt khi thua. Nhiệm vụ hằng ngày đổi mỗi ngày.
- Cài đặt có Dễ (+30% lượt) / Thường / Khó, bật/tắt âm thanh, xoá tiến trình.

## Độ khó

- Màn 1–45 (khoảng 30% đầu): 4–5 màu, nhiều lượt, bot thử thắng ~97–100%.
- Từ màn 46: thêm màu thứ 6 ở một số màn, vật cản dày hơn, lượt bớt dần; bot thắng ~65%. Mỗi màn chẵn chục (và đuôi 5 sau màn 90) là **Màn khó 🔥** (~47%).
- Số lượt mỗi màn được hiệu chỉnh bằng bot chơi thử (xem `js/hieu-chinh.js`).
- Ước tính khoảng 6 giờ chơi (2 giờ/ngày × 3 ngày).

## Cấu trúc file

```
vuon-trai-cay-ba-mau/
├── index.html          trang game
├── style.css           giao diện (HUD, hộp thoại, bố cục dọc/ngang)
└── js/
    ├── can-bang.js     ★ KHỐI HẰNG SỐ CÂN BẰNG: điểm, phần thưởng, giá, hệ số lượt Dễ/Thường/Khó, mốc màn dễ
    ├── du-lieu.js      trái cây, quả đặc biệt, vật cản, trợ giúp, 5 khu vườn + 40 món, nhiệm vụ hằng ngày
    ├── logic.js        logic bàn cờ ghép 3 (không dùng canvas, chạy được trong Node)
    ├── hieu-chinh.js   bảng số lượt + điểm mốc từng màn (tạo bằng bot, sửa tay được)
    ├── man-choi.js     bộ tạo 150 màn (hình bàn, mục tiêu, vật cản) và mẹo hướng dẫn
    ├── hinh-ve.js      vẽ trái cây, quả đặc biệt, vật cản bằng Canvas 2D (có cache)
    ├── canh-nen.js     cảnh nền 5 vùng: thị sai nhiều lớp, hạt bay, ánh sáng
    ├── khu-vuon.js     khu vườn: 40 món trang trí × 3 kiểu, bà Tư và bé Na
    ├── choi.js         điều khiển màn chơi: thao tác, hoạt ảnh, hiệu ứng, vẽ bàn cờ
    ├── giao-dien.js    HUD và các hộp thoại
    ├── am-thanh.js     âm thanh tổng hợp bằng Web Audio
    ├── luu.js          lưu localStorage (khoá `vtc_luu_v1`)
    └── main.js         khởi động, vòng lặp, chuyển màn hình, phần thưởng
```

Muốn chỉnh nhanh:
- Cả game dễ/khó hơn: `HE_SO_LUOT`, `HE_SO_LUOT_SAU_DE`, `GIAM_LUOT_THEO_TIEN_DO` trong `js/can-bang.js`.
- Một màn cụ thể: số đầu tiên của màn đó trong `js/hieu-chinh.js`.
- Giá trợ giúp, xu thưởng: `GIA`, `XU_QUA_MAN`, `XU_MOI_LUOT_DU` trong `js/can-bang.js`.
