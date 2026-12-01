# Nông Trại Đồng Quê 🌾

Game nông trại kiểu Hay Day, chạy thẳng trên trình duyệt (máy tính và điện thoại), không cần thư viện ngoài.
Đồ hoạ 3D isometric vẽ bằng Canvas 2D (nhà, chuồng, máy có khối, bóng đổ, ngày đêm, mưa bão, lá rơi theo mùa); nhạc nền và mọi tiếng động tổng hợp bằng WebAudio, không dùng file âm thanh.

## Cách chơi
- **Ruộng:** chọn hạt ở thanh dưới, rồi chạm hoặc **kéo ngón tay/chuột qua các ô đất**. Mỗi lần chạm tự làm việc cần làm: gieo (kèm tưới) → tưới khi đất khô → thu hoạch khi chín → phun thuốc khi có sâu → dọn cây chết.
- **Vật nuôi** (6 loài): chạm vào chuồng để nhặt sản phẩm / cho ăn; chạm khi không có việc để mở bảng mua thêm, nới chuồng.
- **Máy chế biến** (8 máy, 22 món): chạm vào máy để chọn món, chạm lần nữa khi có bong bóng để lấy hàng.
- **Đơn hàng** của dân làng trả nhiều tiền + XP; **41 nhiệm vụ** cốt truyện; **30 cấp**.
- **Tự động hoá** mở dần: bù nhìn, vòi tưới, chó giữ nhà, người làm thuê, máy phun thuốc, đầu bếp.
- **Độ khó:** ~10 phút đầu rất dễ (không có hiểm hoạ, đơn hàng không hạn, hay mưa). Sau đó hiểm hoạ tăng dần trong 25 phút: sâu bệnh, quạ, cáo ban đêm, hạn hán, bão, đơn hàng có hạn chót; giá đất, vật nuôi, XP tăng theo cấp số nhân.
- Máy tính: phím 1–9 chọn hạt, mũi tên/WASD di chuyển, lăn chuột hoặc +/− để phóng to, O đơn hàng, Q nhiệm vụ, B xây dựng, M chợ, Esc đóng.
- Âm thanh: nút 🔊 trên thanh trạng thái bật/tắt nhanh; Menu có công tắc riêng cho nhạc nền và tiếng động.
- Game chỉ chạy khi đang mở trang. Tiến trình tự lưu trong `localStorage` với khoá `ntdq_save_v1` (cài đặt: `ntdq_settings`).

## Cấu trúc file
| File | Nội dung |
|---|---|
| `index.html` | Khung trang, thanh trạng thái, nút |
| `style.css` | Giao diện |
| `js/balance.js` | **Khối hằng số cân bằng** (tiền khởi đầu, thời gian ngày, mốc độ khó, tỉ lệ sâu/quạ/cáo, giá đất, XP lên cấp…) |
| `js/data.js` | Dữ liệu: 18 cây, 6 vật nuôi, 28 sản phẩm, 8 máy, 6 tự động hoá, dân làng, 41 nhiệm vụ |
| `js/logic.js` | Logic thuần (không dùng DOM, chạy được trong node để kiểm thử) |
| `js/icons.js` | Bộ ~100 icon 3D vẽ bằng Canvas lúc mở game: nông sản, sản phẩm, chân dung con vật & dân làng, máy, nút giao diện |
| `js/render.js` | Vẽ 3D isometric bằng Canvas 2D: phép chiếu, khối nhà, cây, vật nuôi, máy, thời tiết, ngày đêm, chọn vật thể khi chạm |
| `js/audio.js` | Âm thanh WebAudio: nhạc nền ngày/đêm, tiếng con vật, hiệu ứng, mưa, chim, dế (âm lượng ở khối `VOL`) |
| `js/ui.js` | Các bảng HTML: đơn hàng, nhiệm vụ, xây dựng, chợ, chuồng, máy, menu |
| `js/input.js` | Chuột, cảm ứng, chụm phóng to, bàn phím |
| `js/main.js` | Vòng lặp, lưu/tải, âm thanh |

Muốn chỉnh độ khó: sửa `js/balance.js` (ví dụ `EASY_TIME`, `RAMP_TIME`, `PEST_RATE`, `XP_BASE`, `XP_EXP`).
