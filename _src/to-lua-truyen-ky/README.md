# Tơ Lụa Truyền Kỳ

Game nhập vai hành động chơi đơn trên trình duyệt, lấy cảm hứng từ cơ chế Silkroad Online: train quái, rơi đồ, cường hoá, auto train, và ba nghề Thương nhân – Bảo tiêu – Đạo tặc dọc Con đường tơ lụa từ Trường An đến Côn Lôn.

Viết bằng JavaScript thuần + Canvas, **không dùng thư viện ngoài**. Toàn bộ hình vẽ bằng code, nên bản build chỉ là một file `dist/index.html` (~250 KB).

## Build và đưa lên web

Đây là mã nguồn. Bản chơi được nằm ở thư mục `to-lua-truyen-ky/` của trang tổng hợp (cùng cấp với `doi-canh-huyen-thoai/`).

- Sau khi sửa code trong `src/`, chạy `node build.js --hub` (cần Node.js 18 trở lên). Lệnh này tạo `dist/index.html` rồi chép sang `../../to-lua-truyen-ky/index.html`.
- Đẩy repo lên GitHub là Cloudflare Pages tự build lại trang tổng hợp. Game nằm ở `ten-mien/to-lua-truyen-ky/`.
- Muốn chơi thử trên máy: mở thẳng `dist/index.html` bằng trình duyệt.

## Lưu game

- Tự lưu vào trình duyệt (localStorage) mỗi 30 giây, khi đổi bản đồ, lên cấp, mua bán, và khi đóng tab. Mỗi ô nhân vật giữ 2 bản xoay vòng có checksum, hỏng một bản vẫn còn bản kia.
- Có 3 ô nhân vật. Nút **Sao lưu** (màn hình chính hoặc Cài đặt) tải về file `.srsave` hoặc cho sao chép mã lưu; nút **Nhập** nạp lại từ file hoặc mã dán vào.
- Dữ liệu lưu theo tên miền và dùng khoá có tiền tố `tlt_`, nên không đụng các game khác cùng trang. Xoá dữ liệu trình duyệt sẽ mất bản lưu, nên thỉnh thoảng hãy sao lưu.

## Điều khiển

| Phím | Tác dụng |
| --- | --- |
| Chuột trái | Đi tới, đánh quái, nói chuyện NPC, nhặt đồ |
| WASD / mũi tên | Di chuyển |
| 1–0, Shift+1–0 | Dùng skill/vật phẩm trên thanh phím |
| Space | Đánh quái gần nhất · Tab: đổi mục tiêu |
| Z | Bật/tắt Auto train |
| Bấm khung nhiệm vụ | Bật/tắt tự làm nhiệm vụ |
| C / I | Nhân vật & túi đồ · K: kỹ năng · L: nhiệm vụ · M: bản đồ · J: nghề |
| Esc | Đóng bảng / Cài đặt |

## Nội dung

- **Class**: ghép 1 hệ võ (Kiếm Khiên, Trường Thương, Cung Tiễn) với hệ khí công (Băng, Lôi, Hoả) bằng điểm tinh thông (2 điểm mỗi cấp, mỗi hệ tối đa bằng cấp nhân vật). Y Thuật mở bằng nhiệm vụ. 29 skill, mỗi skill 5 bậc nâng bằng SP.
- **Thế giới**: 3 thành (Trường An, Đôn Hoàng, Hòa Điền) và 9 bản đồ săn quái cấp 1–60. Có 27 loại quái, 6 tinh anh và 3 boss (Ma Rơm Vương, Tướng Quân Cát Bụi, Hắc Phong Giáo Chủ), cùng chuỗi 19 nhiệm vụ chính.
- **Trang bị**: 12 ô, hiện lên người nhân vật theo 6 bậc ngoại hình và 3 chất liệu giáp. Đồ có 4 độ hiếm, chất lượng 0–100%, dòng chỉ số phụ ngẫu nhiên, cường hoá +1 đến +10.
- **Nhiệm vụ**: bảng Nhiệm vụ (phím L) liệt kê đủ 19 nhiệm vụ kèm mục tiêu, phần thưởng và trạng thái. Bấm "Tự làm" (hoặc bấm vào khung nhiệm vụ góc phải) thì nhân vật tự làm: đi đến NPC nhận nhiệm vụ, đến đúng bãi quái và bật Auto train, xong thì tự về thành trả (dùng Phù Hồi Thành hoặc Dịch trạm khi đường xa). Nếu bật tuỳ chọn nối tiếp, game tự nhận nhiệm vụ kế tiếp, và khi chưa đủ cấp thì tự đi luyện ở bãi phù hợp. Bấm xuống đất hoặc di chuyển là dừng.
- **Auto train**: chọn skill theo thứ tự ưu tiên, tự uống bình, tự bật buff, lọc đồ nhặt. Khi hết bình thì dùng Phù Hồi Thành, bán đồ, mua bình rồi tự đi về chỗ train.
- **Buôn hàng** (cấp 20, sau khi hạ Ma Rơm Vương):
  - *Thương nhân*: mua thú thồ, mua đặc sản rồi chở sang thành khác bán. Đi đường sẽ bị đạo tặc phục kích; có thể thuê tiêu sư đi kèm.
  - *Bảo tiêu*: hộ tống xe hàng qua nhiều bản đồ, mỗi bản đồ có 2 đợt phục kích.
  - *Đạo tặc*: mua tin, phá xe buôn và mang hàng về Sào huyệt. Trên đường về sẽ bị bảo tiêu truy bắt, và mức truy nã tăng dần.
  - Sự kiện *Đại thương đoàn* diễn ra 30 phút một lần, nhân 1,5 phần thưởng trong 10 phút.

## Sửa nội dung

Mọi số liệu nằm trong `src/js/0*_data_*.js`:

- `01_data_items.js`: vật phẩm, độ hiếm, bình thuốc, thú thồ.
- `02_data_skills.js`: hệ tinh thông và skill.
- `03_data_monsters.js`: quái và công thức chỉ số.
- `04_data_world.js`: bản đồ, NPC, hàng hoá, chuỗi nhiệm vụ, đường EXP.

Sửa xong thì chạy `node build.js --hub`. Khi đổi cấu trúc dữ liệu lưu, hãy tăng `G.SAVE_VERSION` trong `10_save.js` và thêm bước chuyển đổi trong `G.migrate`, để người chơi cũ không phải chơi lại từ đầu.

## Cấu trúc

```
src/index.html, src/style.css     khung trang và giao diện
src/js/00_util.js                 tiện ích, RNG có seed
src/js/01–04_data_*.js            dữ liệu game
src/js/10_save.js                 lưu/đọc, xuất/nhập file
src/js/11_mapgen.js               sinh bản đồ theo seed
src/js/12_render_chars.js         vẽ nhân vật mặc đồ, quái, thú thồ
src/js/20–26_*.js                 chỉ số, chiến đấu, AI, đồ, buôn hàng, nhiệm vụ, auto
src/js/30_ui.js                   bảng giao diện
src/js/27_questpilot.js           dẫn đường và tự làm nhiệm vụ
src/js/40_game.js, 50_boot.js     vòng lặp, điều khiển, vẽ, khởi động
build.js                          gộp mọi thứ thành dist/index.html (--hub: chép sang trang tổng hợp)
```
