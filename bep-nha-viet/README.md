# Bếp Nhà Việt

Game mô phỏng nấu ăn theo công thức thật: 50 món Việt (14 bữa sáng, 16 bữa trưa, 14 bữa tối, 6 ăn vặt & chè), 12 mâm cơm, thử thách Bếp trưởng mỗi ngày. Canvas 2D thuần, không thư viện ngoài.

## Cách chơi
- Chọn bữa → chọn món → **Vào bếp** (hoặc **Xem mẫu** để xem máy tự nấu).
- Làm lần lượt từng bước như nấu thật. Dòng trên là việc cần làm, dòng dưới chỉ cách thao tác:
  rửa (kéo qua lại), thái (vuốt dọc đúng vạch), chặt (chạm vạch), băm (chạm liên tục), đập (canh lực),
  ướp (chọn đúng lọ gia vị rồi kéo vòng), nêm/rót (giữ rồi thả đúng vùng xanh), phi/chiên (canh màu rồi bấm Lật/Xong),
  xào (kéo vòng liên tục, đừng để khét), ninh/kho (giữ ⏩ tua nhanh, xử lý sự cố), múc, rắc, cuốn (vuốt theo mũi tên).
- 💡 Gợi ý (trừ chút điểm), 🤖 Tự làm một bước (món đó tối đa 2 sao).
- Máy tính: chuột; Space = nút chính; mũi tên khi cuốn; H = gợi ý; Esc = tạm dừng.
- Đồng hồ bếp chạy theo **thời gian nấu thật** (tua nhanh), thẻ công thức ghi đủ định lượng để nấu ngoài đời.

## Cấu trúc file
| File | Nội dung |
|---|---|
| `index.html` | Khung trang, HUD, các màn hình |
| `style.css` | Giao diện (dọc/ngang, điện thoại/máy tính) |
| `js/config.js` | **Khối hằng số cân bằng `BAL`**, bảng nguyên liệu, dụng cụ |
| `js/recipes.js` | 50 công thức (hàm dựng bước `rua`, `thai`, `bam`, `phi`, `nau`…) và 12 mâm cơm |
| `js/steps.js` | Logic 17 thao tác + bộ máy chạy món (không vẽ, chạy được trong node) |
| `js/draw.js` | Vẽ căn bếp, nguyên liệu, nồi chảo, hạt hiệu ứng, ánh sáng, nhân vật |
| `js/stepdraw.js` | Vẽ cảnh động và lớp phủ riêng của từng thao tác |
| `js/game.js` | Camera, vòng lặp, thực đơn, HUD, kết quả, lưu, âm thanh, điều khiển |

## Cân bằng độ khó
Sửa `BAL` ở đầu `js/config.js`:
- `BAL.tiers[1..5]`: bậc 1 (15 món đầu, 30% nội dung) rất dễ; từ bậc 2 cửa sổ canh hẹp lại (`win`), lửa nhanh hơn (`spd`), thêm sự cố (`evt`), lọ gia vị gây nhiễu (`decoy`), phải đúng thứ tự (`strict`); bậc 3–4 ẩn vạch thái và vùng canh màu. Bậc 5 dùng cho Thử thách hôm nay.
- `BAL.unlock`: số sao mở bậc 2/3/4 (18/45/80).
- `BAL.star`: ngưỡng 2 và 3 sao; `BAL.weight`: trọng số từng thao tác khi tính điểm.
- Thông số từng thao tác: `wash`, `slice`, `mince`, `smash`, `pour`, `fry`, `stir`, `simmer`, `wait`…

Tiến trình lưu trong `localStorage` khoá `bnv_save`.
