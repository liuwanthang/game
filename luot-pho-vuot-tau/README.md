# Lướt Phố Vượt Tàu

Game chạy vô tận 3 làn (kiểu Subway Surfers) cho bé 7–12 tuổi và cả gia đình, chơi tay hoàn toàn. Viết bằng JavaScript thuần, không dùng thư viện ngoài. Cảnh 3D phối cảnh, nhân vật, ngỗng và trùm đều vẽ bằng Canvas 2D. Âm thanh và nhạc nền kiểu thể thao (trống dồn, bass nảy, nhanh dần theo tốc độ chạy) tạo bằng Web Audio.

Chuyện kể: đàn ngỗng của bác Ba sổng chuồng, con ngỗng đầu đàn rượt Tí chạy khắp phố.

## Cách chơi

- Nhân vật tự chạy. **Đổi làn** để tránh tàu và thùng hàng, **nhảy** qua rào thấp, **trượt người** dưới biển báo treo. Rào sọc vàng đen thì nhảy hay trượt đều qua được.
- **Dốc vàng** trước đầu tàu: chạy lên để leo lên nóc tàu. Tàu bật đèn pha là tàu đang chạy ngược chiều.
- Va vào hông vật cản thì **vấp**: ngỗng đuổi sát trong 7 giây, vấp tiếp là bị bắt. Đâm thẳng thì ngã.
- **Ván trượt** 🛹 (chạm 2 lần hoặc phím B) dùng 30 giây và đỡ được 1 lần đâm. **Tim** ❤️ dùng để chạy tiếp sau khi ngã (1, 2, 4, 8… tim).
- **Hệ số điểm**: xong một bộ 3 nhiệm vụ thì hệ số +1 (tối đa ✖30) và có thể mở vùng mới.
- **Chế độ Dễ** (Cài đặt): chạy chậm hơn 18%, vật cản thưa hơn, được hồi sinh miễn phí 1 lần mỗi lượt.

| | Điện thoại | Máy tính |
|---|---|---|
| Đổi làn | Vuốt ← → | ← → hoặc A D |
| Nhảy | Vuốt ↑ | ↑, W hoặc Space |
| Trượt người (đang bay thì lao xuống) | Vuốt ↓ | ↓ hoặc S |
| Lướt ván | Chạm 2 lần hoặc nút 🛹 | B, E hoặc Shift |
| Tạm dừng | Nút ⏸ | P hoặc Esc |

Chuột kéo trên màn hình cũng tính là vuốt. Ở menu, Enter bấm nút chính.

## Nội dung

- **6 vùng**: Phố Cổ, Chợ Nổi, Ga Tàu, Công Trường, Ruộng Bậc Thang, Phố Đêm. Mỗi vùng có bầu trời, nhà cửa, màu tàu và nhạc nền riêng.
- **Không khí phố Việt**: nhà ống có ban công, cửa chớp xanh, bồn nước inox, phơi đồ; biển hiệu bia hơi, trà đá, phở, cafe đường tàu, bún chả…; biển vẫy, biển chữ A, ghế nhựa đỏ xanh, xe máy dựng vỉa hè; cột điện bê tông với dây điện chằng chịt vắt ngang đường ray. Phố Đêm có biển neon, Chợ Nổi có biển hủ tiếu, cà phê võng; Công Trường có hàng rào tôn khẩu hiệu; Ga Tàu có biển sân ga, ki-ốt nước mía.
- **3 trùm rượt đuổi**: Ngỗng Chúa (Chợ Nổi, mét 800), Chó Mực Khổng Lồ (Công Trường, mét 1100), Lân Khổng Lồ (Phố Đêm, mét 1400). Trùm ném đồ xuống làn, có vòng đỏ báo trước chỗ rơi. Trụ đủ 35/45/55 giây là thắng.
- **10 nhân vật**, mỗi người một điểm mạnh. Bống Rồng Con mở khi hạ cả 3 trùm.
- **8 ván trượt**: nhảy cao, lâu hơn, nhân đôi xu, nhảy 2 lần, hút xu, chịu 2 lần đâm…
- **6 vật phẩm hỗ trợ**, mỗi loại nâng cấp 10 cấp: Nam Châm, Giày Lò Xo, Diều Bay, Nhân Đôi Điểm, Khiên Bong Bóng, Gió Thần Tốc.
- **60 nhiệm vụ** (20 bộ). Sau bộ 20 là Siêu Thử Thách tự sinh, mục tiêu tăng dần.
- **Săn Chữ hằng ngày**: mỗi ngày một từ (Phố Cổ, Áo Dài, Nón Lá…), mỗi lượt nhặt 1 chữ.
- **Huy chương** đồng/bạc/vàng mỗi vùng ở mốc 500/1500/3000 m. Hộp quà bí ẩn, kỷ lục.
- Lượt đầu ở Phố Cổ có hướng dẫn: game dừng lại đúng chỗ cần vuốt và chờ bé làm.

Ước tính khoảng 6 giờ chơi (2 giờ/ngày × 3 ngày) để xong 20 bộ nhiệm vụ, mở hết vùng và hạ 3 trùm. Mua hết nhân vật, ván và nâng cấp tối đa thì lâu hơn.

## Độ khó

| Mốc | Cảm giác |
|---|---|
| Phố Cổ (khoảng 10–15 phút đầu, 2 bộ nhiệm vụ) | Dễ: 10 → 16 m/s (sau 1 phút đã 14,5 m/s), vật cản thưa, luôn có đường thoát, không có tàu chạy ngược |
| Chợ Nổi, Ga Tàu | Khó rõ rệt: 13 → 23,5 m/s, tàu chạy ngược chiều, Ga Tàu nhiều tàu, trùm đầu tiên |
| Công Trường, Ruộng Bậc Thang | Khó: 16 → 27 m/s, hàng vật cản dày, làn trống đổi chỗ liên tục, bắt đầu có "bẫy" |
| Phố Đêm | Rất khó: 18 → 29 m/s, nhiều "bẫy" (làn bị kẹt giữa tàu, phải đổi làn sớm), trùm Lân ném 2 làn cùng lúc |

Trong mỗi lượt, tốc độ tăng nhanh ở phút đầu (sau 1 phút đã đi được 75–85% quãng tăng tốc của vùng) rồi nhích dần thêm tới +12%. Mỗi lần nhanh thêm 1,5 m/s game báo "⚡ Tăng tốc!" và nhạc nền cũng dồn nhanh hơn. Mọi hàng vật cản luôn chừa ít nhất 1 làn đi được.

## Cấu trúc file

```
luot-pho-vuot-tau/
├── index.html
├── style.css           ← giao diện, HUD, menu
├── game.json, _headers, README.md
└── js/
    ├── can-bang.js     ← KHỐI HẰNG SỐ CÂN BẰNG (tốc độ, nhảy, xác suất vật cản, giá, thưởng)
    ├── du-lieu.js      ← 6 vùng (tốc độ và độ khó từng vùng), 3 trùm, nhân vật, ván, vật phẩm, 60 nhiệm vụ, Săn Chữ
    ├── luu.js          ← lưu localStorage (khoá "lpvt_luu_v1"), nhiệm vụ, Săn Chữ
    ├── the-gioi.js     ← logic một lượt: sinh đường, vật lý, va chạm, ngỗng, trùm (không cần canvas)
    ├── ve-nv.js        ← vẽ nhân vật, ván, diều, ngỗng, chó mực, lân
    ├── ve.js           ← vẽ cảnh 3D: trời, đường ray, tàu, rào, xu, hiệu ứng
    ├── ve-pho.js       ← phố Việt Nam hai bên: nhà ống, biển hiệu quán (bia hơi, trà đá, phở, cafe đường tàu…), ghế nhựa, xe máy, cột điện dây điện
    ├── am-thanh.js     ← tiếng động và nhạc nền (Web Audio)
    ├── dieu-khien.js   ← vuốt, chạm 2 lần, bàn phím
    ├── giao-dien.js    ← trang chủ, cửa hàng, nhiệm vụ, cài đặt, hồi sinh, kết quả, HUD
    └── main.js         ← vòng lặp, bắt đầu/kết thúc lượt, chốt phần thưởng
```

## Chỉnh cân bằng

- Cảm giác chung (nhảy, trọng lực, khoảng cách hàng vật cản, xác suất tàu, thời gian ngỗng đuổi, giá, thưởng): `LP.CB` ở đầu `js/can-bang.js`. Các cặp `[a, b]` là giá trị lúc dễ nhất và khó nhất.
- Tốc độ, độ khó, mét gặp trùm của từng vùng: `LP.VUNG` ở đầu `js/du-lieu.js` (`vDau`, `vMax`, `tgTang` = hằng số thời gian tăng tốc, `dDau`, `dCuoi`, `trumO`). Tăng tốc thêm sau vMax: `TANG_THEM` trong `js/can-bang.js`.
- Trùm: `LP.TRUM` (thời gian trụ, nhịp ném, số làn, thời gian phản ứng).
- Giá nâng cấp: `LP.GIA_NANG_CAP`. Thời lượng vật phẩm: `LP.VP` (`goc` + `buoc` × cấp).
- Mở console và gõ `LP.G.luu` để xem bản lưu.
