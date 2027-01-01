#force build

# Trò Chơi

Website liệt kê các game HTML, bấm vào là chơi ngay trên trình duyệt.

```
Game/
├── index.html      ← trang chủ (danh sách game)
├── favicon.svg
├── build.mjs       ← quét thư mục game, tạo games.js và thư mục dist/
├── games.js        ← tự sinh, đừng sửa tay
└── sinh-ton/       ← mỗi game là một thư mục
    ├── index.html  ← bắt buộc
    ├── cover.jpg   ← tuỳ chọn: ảnh bìa (tỉ lệ 16:10 đẹp nhất)
    └── game.json   ← tuỳ chọn: mô tả, thể loại…
```

## Thêm game mới

1. Tạo thư mục mới, ví dụ `xep-hinh/`, đặt `index.html` của game vào. Tên thư mục chính là đường dẫn: `ten-mien.com/xep-hinh/`. Nên dùng chữ thường, không dấu, nối bằng dấu `-`.
2. (Tuỳ chọn) Thêm `cover.jpg` / `cover.png` / `cover.webp` làm ảnh bìa. Nếu không có, website tự tạo ảnh bìa từ tên game.
3. (Tuỳ chọn) Thêm `game.json`:
   ```json
   {
     "description": "Mô tả ngắn hiện trên thẻ game",
     "tags": ["Giải đố"],
     "icon": "🧩",
     "order": 1
   }
   ```
   Các trường đều không bắt buộc:
   - `title`: tên game. Mặc định lấy từ thẻ `<title>`.
   - `description`: mô tả. Mặc định lấy từ `<meta name="description">`.
   - `tags`: thể loại. Khi có từ 4 game trở lên, trang chủ hiện ô tìm kiếm và nút lọc theo thể loại.
   - `icon`: emoji hoặc chữ hiện trên ảnh bìa tự tạo.
   - `color`: màu nền ảnh bìa tự tạo.
   - `order`: số nhỏ đứng trước. Game không có `order` xếp theo tên.
   - `hidden: true`: ẩn khỏi danh sách nhưng vẫn chơi được qua đường dẫn.
4. Đẩy lên GitHub. Cloudflare tự build lại và game mới xuất hiện sau khoảng 1 phút.

## Xem thử trên máy

```bash
node build.mjs
```

```bash
python3 -m http.server 8787 --directory dist
```

Rồi mở http://localhost:8787. Hoặc mở thẳng file `index.html` bằng trình duyệt (sau khi đã chạy `node build.mjs`).

## Đưa lên Cloudflare (qua GitHub)

**Cách đang chạy:** game.endfa.vn là một **Cloudflare Worker tên `game`** (Workers Builds, nối với repo GitHub này), không phải dự án Pages.

| Mục trong Settings → Build | Giá trị               |
| -------------------------- | --------------------- |
| Build command              | `node build.mjs`      |
| Deploy command             | `npx wrangler deploy` |
| Root directory             | `/`                   |

File [`wrangler.jsonc`](wrangler.jsonc) bảo `wrangler` chỉ đưa thư mục `dist/` lên web. Thiếu file này, `wrangler` sẽ tự đoán và đưa **cả thư mục gốc** lên: lộ mã nguồn `_src/`, đồng thời mất thẻ og, sitemap, `_headers` và mã Web Analytics. Trường `name` trong file phải trùng tên Worker trên dashboard.

**Cách cũ (Cloudflare Pages), chỉ dùng khi dựng lại từ đầu:**

1. Tạo repo mới trên GitHub (có thể để Private), rồi đẩy thư mục này lên:
   ```bash
   git init && git add . && git commit -m "Website Trò Chơi"
   ```
   ```bash
   git branch -M main && git remote add origin https://github.com/<tài-khoản>/<tên-repo>.git && git push -u origin main
   ```
2. Vào [dash.cloudflare.com](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → chọn tab **Pages** → **Connect to Git** (nếu màn hình mặc định là Workers, tìm dòng _"Looking to deploy Pages? Get started"_).
3. Chọn repo vừa tạo, cấu hình build:
   | Mục | Giá trị |
   |---|---|
   | Framework preset | `None` |
   | Build command | `node build.mjs` |
   | Build output directory | `dist` |
4. **Save and Deploy**. Website sẽ có địa chỉ dạng `ten-du-an.pages.dev`. Muốn dùng tên miền riêng: vào dự án → **Custom domains**.

**Các lần sau:** chỉ cần `git add . && git commit -m "Thêm game X" && git push`. Cloudflare tự deploy.

## Ảnh chia sẻ, thẻ og và sitemap

Khi dán link lên Facebook, Zalo hay Messenger, các trang này lấy ảnh và tiêu đề từ thẻ `og:*`. `build.mjs` tự gắn các thẻ này vào trang chủ và từng game trong `dist/`, không sửa file gốc của game. Thẻ nào game đã tự khai báo thì giữ nguyên.

- **Ảnh chia sẻ:** `og.jpg` (1200×630) trong thư mục game và ở thư mục gốc. Nếu chưa có thì build dùng ảnh bìa.
- **Tạo hoặc làm lại ảnh** (máy Mac có Google Chrome). Chạy sau khi thêm game hoặc đổi ảnh bìa:
  ```bash
  node _tools/make-og.mjs
  ```
  Chỉ làm lại một game: `node _tools/make-og.mjs quan-pho-pho-co`. Muốn đổi nhãn cam trên ảnh thì thêm `"ogBadge": "Cho bé 7–12 tuổi"` vào `game.json`. Tên game bị ngắt dòng xấu thì thêm `"ogTitle": "Vô Địch\nBóng Đá Làng"` (`\n` là chỗ xuống dòng).
- Build cũng tạo `sitemap.xml` và `robots.txt` (khi chưa có `robots.txt` riêng). Đổi tên miền bằng biến môi trường `SITE_URL`.
- **Link lọc theo thể loại** để gửi cho từng nhóm người chơi: `/#tre-em`, `/#gia-dinh`, `/#nhap-vai`, `/#chien-thuat`… (tên thể loại viết không dấu, nối bằng `-`).
- **Thống kê:** `build.mjs` gắn mã Cloudflare **Web Analytics** vào trang chủ và mọi trang game (token ở biến `CF_BEACON_TOKEN`; build với `CF_BEACON_TOKEN=` để tắt khi thử trên máy). Công cụ này không dùng cookie, không thu thập dữ liệu cá nhân. Xem số liệu ở Cloudflare → Analytics & Logs → Web Analytics. Đừng bật thêm chế độ tự gắn (automatic setup) cho cùng tên miền, kẻo đếm lượt xem hai lần.

## Lưu ý

- Mỗi file tối đa 25 MB, cả website tối đa 20.000 file (giới hạn của Cloudflare Pages).
- Game nên dùng đường dẫn tương đối (`img/a.png`, không dùng `/img/a.png`) để chạy đúng trong thư mục con.
- Các game cùng tên miền nên dùng chung `localStorage`. Đặt khoá lưu có tiền tố riêng cho từng game (như `dts_` của Sinh Tồn) để không ghi đè nhau.
- Thư mục bắt đầu bằng `.` hoặc `_`, cùng `dist/`, `node_modules/`, `functions/`, không được tính là game.
- Game có file `_headers` riêng (viết đường dẫn như khi game nằm ở gốc, ví dụ `/sw.js`) thì build tự gộp vào `_headers` chung, vì Cloudflare chỉ đọc file ở thư mục gốc. Quy tắc chỉ ghi `Cache-Control: no-cache` được bỏ qua vì trùng với mặc định của Cloudflare (file `_headers` chung chỉ được tối đa 100 quy tắc). Các file `README.md`, `game.json`, `_headers` trong thư mục game không được đưa lên web.
  -trigger build
