# Bé Lái Xe Công Trường

Game web cho bé 2 tuổi: lái máy xúc, máy cẩu, xe ben, xe trộn bê tông và xe lu trên công trường.
Không cần cài đặt, không có quảng cáo, chơi được cả khi mất mạng sau lần mở đầu tiên.

## Cách chơi
- Chạm nút xanh để bắt đầu, chọn bản đồ, rồi chạm vào một chiếc xe để chọn.
- Có 10 bản đồ: Công trường nhỏ, Đồng hoa, Bãi biển, Rừng xanh, Sa mạc, Xứ tuyết, Thành phố lớn, Núi đá, Hoàng hôn, Lâu đài cầu vồng.
  Thanh sao trên cùng cho biết còn bao nhiêu việc. Làm xong đủ việc (3 đến 7 việc, xe nào cũng được) thì cánh cửa mở, bé qua cửa sang bản đồ tiếp theo.
  Nút bản đồ (góc trái, dưới lọ sao) để chọn lại bản đồ đã mở.
- Chạm vào chỗ nào trên màn hình thì xe tự chạy tới đó. Mũi tên vàng chỉ chỗ xe cần làm việc.
- Bấm nút tròn màu vàng để xe làm việc: xúc đất, cẩu nhà, đổ cát, đổ bê tông. Xe lu chỉ cần lái qua đường gồ ghề.
- Mỗi việc xong được 1 ngôi sao. Đủ 5 sao thì xe được thêm một món đồ mới (6 lần nâng cấp mỗi xe), có màn hình khoe đồ mới:
  1. Bánh xe to (máy xúc: bánh xích mới)
  2. Dụng cụ mới: gầu xúc xanh to hơn, móc nam châm, thùng xe sọc vàng, bồn trộn chấm bi, trống lu có sao
  3. Màu sơn mới
  4. Đèn nháy trên nóc và đèn pha sáng
  5. Bánh xe vàng có gai
  6. Dụng cụ vàng và sọc cầu vồng
- Nút tròn trắng góc trái dưới để đổi xe.
- Chạm vào mèo, chim, chó, nón giao thông, mặt trời để xem trò vui.

## Dành cho bố mẹ
Giữ ngón tay 1,5 giây trên bánh răng góc phải trên để mở cài đặt: bật tắt âm thanh, giọng nói,
hẹn giờ chơi (5 đến 20 phút rồi các xe đi ngủ), mở khoá cả 10 bản đồ, xoá tiến trình.

Giọng nói dùng giọng tiếng Việt có sẵn trên máy (iPhone: giọng "Linh"; Android: Google tiếng Việt).
Nếu không nghe thấy giọng, vào cài đặt máy, thêm giọng đọc tiếng Việt.

## Đưa lên Cloudflare Pages
Cách 1, kéo thả (dễ nhất):
1. Vào dash.cloudflare.com, chọn Workers & Pages, Create, tab Pages, Upload assets.
2. Đặt tên dự án (ví dụ `be-lai-xe`), kéo cả thư mục này (hoặc file zip) vào, bấm Deploy.
3. Mở link `https://be-lai-xe.pages.dev` trên điện thoại.

Cách 2, dòng lệnh:
```
npx wrangler pages deploy . --project-name be-lai-xe
```

Trên điện thoại, mở link rồi chọn "Thêm vào màn hình chính" để chơi toàn màn hình như một app.
Mỗi lần sửa game, đổi `VERSION` trong `sw.js` để máy tải bản mới.

## Các file
- `index.html`: trang chính
- `game.js`: toàn bộ game (vẽ bằng Canvas, âm thanh Web Audio, giọng nói Web Speech)
- `sw.js`, `manifest.webmanifest`, `icon-*.png`: chơi offline và cài lên màn hình chính
- `_headers`: cấu hình cache cho Cloudflare Pages
