# Lâu Đài Ánh Trăng

Phiêu lưu khám phá kiểu metroidvania cho bé 7–12 tuổi và cả gia đình. Hiệp sĩ nhỏ **Nguyệt** đi qua 7 vùng của một lâu đài liền mạch (129 phòng), hạ 8 trùm để lấy 7 Mảnh Trăng và 6 năng lực mở lối, rồi vào Điện Ánh Trăng đánh Vua Bóng Đêm.

## Cách chơi

| Việc | Máy tính | Điện thoại |
|---|---|---|
| Đi | ← → hoặc A D | Cần điều hướng bên trái |
| Nhảy (giữ lâu nhảy cao) | Z, Space, J | ⬆ |
| Đánh · chém lên · chém xuống | X, K (+ giữ ↑ / ↓) | ⚔️ (đẩy cần lên/xuống) |
| Phép (tốn mana) · đổi phép | C, L · E | ✨ · nút phép góc trên |
| Lướt | Shift, O | 💨 (hiện khi đã có) |
| Đặc biệt: Hoá Sương / Móc Xích | V, U | ✦ (hiện khi đã có) |
| Tượng Trăng, Bà Mèo | ↑ | Đẩy cần lên |
| Thuốc · Bản đồ · Menu | Q · M · Esc | 🧪 · 🗺️ · ☰ |

- Chạm **Tượng Trăng** để hồi đầy máu và lưu; bấm ↑ ở tượng để dịch chuyển.
- Gục ngã thì tỉnh lại ở tượng gần nhất, không mất gì.
- Trên bản đồ, cửa màu đỏ là lối cần năng lực sẽ có sau.

## Nội dung

- 7 vùng + Điện Ánh Trăng: Sân Lâu Đài, Thư Viện Cổ, Hang Đá Ngầm, Hồ Ngầm, Vườn Treo, Tháp Đồng Hồ, Đỉnh Tháp Trăng.
- 129 phòng (đặt bằng hạt giống cố định nên ai chơi cũng cùng một lâu đài), 15 Tượng Trăng, 3 cửa hàng, 48 rương (11 phòng kho báu bị chặn bởi năng lực).
- 8 trùm, 24 loại quái, 30 trang bị (9 vũ khí, 8 áo giáp, 13 phụ kiện), 8 phép.
- 6 năng lực: Nhảy Đôi → Búa Sấm → Lướt → Bơi Lặn → Hoá Sương → Móc Xích.
- 12 Bình Sinh Lực, 8 Bình Ma Lực; nhiều phòng kho báu phải quay lại khi có năng lực mới.
- 3 mức Dễ / Thường / Khó. Thời lượng ước tính khoảng 6 giờ (2 giờ/ngày × 3 ngày).

**Độ khó:** Vùng 1–2 (khoảng 30% bản đồ đầu, ~10–20 phút) dễ để làm quen. Từ Vùng 3 (Hang Đá Ngầm) quái máu dày gấp ~3 lần, đánh đau gấp ~3 lần, đông hơn và có nhiều bẫy gai hơn.

## Đồ hoạ

Toàn bộ vẽ bằng Canvas 2D: tường sau theo chủ đề từng vùng (kệ sách, hang pha lê, bánh răng…), gạch có cạnh sáng/tối, ánh sáng động quanh hiệp sĩ, đuốc và phép, đom đóm/bụi/bọt nước/tuyết bay theo vùng, bóng đổ và tia lửa khi trúng đòn. Độ tối từng vùng chỉnh ở `DO_TOI_VUNG` đầu file `js/ve-dep.js`.

## Cấu trúc file

```
lau-dai-anh-trang/
├── index.html        trang game
├── style.css         giao diện HTML (menu, nút cảm ứng)
├── game.json         thông tin cho trang chủ
├── _headers          không lưu đệm index.html, css, js
└── js/
    ├── can-bang.js   ★ KHỐI HẰNG SỐ CÂN BẰNG (máu, sát thương, tốc độ, hệ số từng vùng, độ khó)
    ├── du-lieu.js    dữ liệu: vùng, năng lực, 24 quái, 8 trùm, 30 trang bị, 8 phép, rương, cửa hàng
    ├── the-gioi.js   tạo sơ đồ 129 phòng và bố cục bên trong từng phòng
    ├── logic.js      trạng thái game, vật lý ô gạch, chuyển phòng, vật phẩm, lên cấp
    ├── nguoi-choi.js hiệp sĩ: nhảy, lướt, móc xích, hoá sương, chém, phép
    ├── quai.js       quái, trùm và các chiêu, đạn, vật rơi
    ├── luu.js        lưu tiến trình (localStorage, khoá bắt đầu bằng "ldat_")
    ├── dieu-khien.js bàn phím và nút cảm ứng
    ├── ve.js         vẽ mọi thứ bằng Canvas 2D, HUD, bản đồ
    ├── ve-dep.js     đồ hoạ nâng cao: lớp nền vẽ sẵn, ánh sáng, đuốc, hạt môi trường, bóng đổ, tia lửa
    ├── am-thanh.js   tiếng động và nhạc nền tổng hợp bằng Web Audio
    ├── giao-dien.js  màn hình tiêu đề, menu, cửa hàng, tượng trăng
    └── main.js       vòng lặp chính
```

## Chỉnh cân bằng

Mở `js/can-bang.js`:

- `VUNG`: mỗi dòng là một vùng. `mau` và `cong` nhân với máu/sát thương gốc của quái, `matDo` là số quái mỗi ô bản đồ, `gai` là tỉ lệ bẫy gai.
- `TRUM_MAU`, `TRUM_CONG`: máu và sát thương của 8 trùm.
- `DO_KHO`: hệ số cho Dễ / Thường / Khó.
- `MAU_GOC`, `LEN_CAP_*`, `XP_CAP`: chỉ số và tốc độ lên cấp của hiệp sĩ.
- `HAT_GIONG`: đổi số này sẽ tạo một lâu đài khác (game tự kiểm tra để luôn chơi hết được).
