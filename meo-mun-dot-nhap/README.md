# Mèo Mun Đột Nhập

Giải đố lén lút theo lượt cho bé 7–12 tuổi và gia đình. Mèo Mun phải lẻn vào lấy **cá lớn** rồi mang về ổ (hoặc chạy tới cửa sổ "RA") mà không bị kẻ canh phát hiện. Mỗi lần Mun đi 1 bước, mọi kẻ canh cũng đi 1 bước.

- 60 màn ở 5 khu: Nhà Bà Tư, Chợ Đêm, Bến Cá, Tàu Cá Đêm, Dinh Bá Hộ (màn 12, 24, 36, 48, 60 là màn trùm).
- 8 loại kẻ canh: Bác Bảo Vệ, Chú Gác Cổng, Chó Mực, Đèn Rọi, Thằng Tí, Ngỗng Trắng, Rô-bốt Hút Bụi, Trùm.
- 6 kỹ năng: Kêu Meo, Nhảy Xa, Gặm Dây, Đẩy Thùng, Lăn Len, Đứng Hình.
- 3 sao mỗi màn: về được ổ · lấy hết cá nhỏ · xong trong số lượt "par". Cá nhỏ dùng để mua mũ và gợi ý; 27 vòng cổ giấu trong các màn.
- Lùi bước không giới hạn, nút Gợi ý (1 lần miễn phí mỗi màn, sau đó 3 🐟) chỉ 3 bước tiếp theo.
- Màn 1–18 (30% đầu) dễ để làm quen; từ màn 19 khó rõ rệt (màn được chọn sao cho người chơi chỉ nhìn trước 1 lượt không qua được, từ màn 31 nhìn trước 2 lượt cũng không qua).

## Điều khiển

- **Máy tính:** mũi tên / WASD đi · Space chờ · M kêu meo · J rồi hướng = nhảy · Y rồi hướng = đặt len · P đứng hình · G gặm dây · Z lùi · R chơi lại · H gợi ý · Esc tạm dừng.
- **Điện thoại:** nút ảo (giữ để đi liên tục), chạm ô bên cạnh hoặc vuốt trên bản đồ. Xoay ngang: nút di chuyển bên trái, kỹ năng bên phải, không che bản đồ.

## Cấu trúc file

```
index.html      khung trang
style.css       giao diện, bố cục dọc/ngang
js/core.js      luật chơi + bộ giải A* (dùng cho Gợi ý). KHỐI HẰNG SỐ CÂN BẰNG `CFG` ở đầu file
js/data.js      tên khu, kẻ canh, kỹ năng, hướng dẫn, vòng cổ, mũ, phần thưởng (REWARD)
js/levels.js    60 màn (tự sinh, mỗi màn kèm lời giải đã kiểm tra)
js/render.js    vẽ Canvas 2D: nền dựng sẵn, ánh sáng ban đêm, hạt bay, nhân vật
js/audio.js     âm thanh tổng hợp bằng Web Audio
js/main.js      màn hình, điều khiển, lưu tiến trình (localStorage, khoá "mmdn_save_v1")
tools/          công cụ sinh & kiểm tra màn (chạy bằng node, không cần cho game)
```

## Chỉnh cân bằng

- Tầm nhìn, thời gian bị lạc hướng, giá gợi ý: `CFG` đầu `js/core.js`.
- Thưởng cá nhỏ cho sao: `REWARD` trong `js/data.js`. Giá mũ: `HATS`.
- Màn chơi: `tools/spec.cjs` (loại kẻ canh, kỹ năng, độ khó mục tiêu từng màn).
  Sinh lại: `node tools/gen.mjs <từ> <đến>` (xoá `tools/out/L<n>.json` trước) → `node tools/pack.mjs`.
- **Đổi `CFG` xong phải chạy `node tools/verify.mjs`** để chắc mọi màn vẫn giải được.
