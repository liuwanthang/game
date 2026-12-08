# Truyền Thuyết Thánh Gióng

Game phiêu lưu hành động góc nhìn từ trên xuống (kiểu Zelda cổ điển) cho bé 7–12 tuổi.
Cậu bé Gióng đi qua 6 vùng đất, vào 6 hang động giải đố, tìm 6 Mảnh Sắt Thần mang về lò rèn
để có Roi Sắt, Áo Giáp Sắt, Ngựa Sắt, rồi phá cổng Thành Giặc Ân hạ Tướng Giặc Ân.
Nội dung khoảng 6 giờ chơi (2 giờ/ngày × 3 ngày). Tiến trình tự lưu (localStorage, khoá `tg_`).

## Cách chơi
- **Máy tính:** Mũi tên/WASD đi · J/Space/Z đánh, nói chuyện, mở rương · K/X dùng bảo vật · L/Q đổi bảo vật · Esc menu · M bản đồ.
- **Điện thoại:** kéo nửa trái màn hình để đi · nút ⚔ đánh/nói chuyện · nút ĐỒ dùng bảo vật · nút ⇄ đổi bảo vật · ☰ menu.
- Đi thẳng vào cửa khoá để mở bằng chìa. Ngất đi thì hồi sinh ở đầu màn/lối vào hang, mất 10% tiền. Bình thuốc tự cứu khi hết máu.
- Menu → Hệ thống có nút "Về Làng Phù Đổng" / "Ra cửa hang".

## Thứ tự tiến trình
1. Hang Rừng Tre → **Nón Lá** (ném trúng công tắc ở xa) → hạ cầu sang Đồng Lúa
2. Miếu Đồng Lúa → **Đèn Dầu** (đốt bụi gai, thắp đuốc, soi hang tối) → vào Rừng Thẳm. Đủ 2 Mảnh Sắt → **Roi Sắt**
3. Hang Dơi → **Giày Cỏ** (nhảy qua vực) → sang Núi Đá Vôi, đập đá nứt bằng Roi Sắt
4. Mỏ Đá Vôi → **Găng Đồng** (nhấc tảng đá) → lên Hồ Tây. Đủ 4 mảnh → **Áo Giáp Sắt**
5. Thủy Cung Hồ Tây → **Phao Bầu** (bơi) → sang Núi Sóc
6. Đền Núi Sóc → đủ 6 mảnh → **Ngựa Sắt** → phá cổng Thành Giặc Ân, đánh trùm cuối

## Cấu trúc file
```
index.html     khung trang, nút cảm ứng
style.css      giao diện (thanh trạng thái, hộp thoại, menu, nút)
js/data.js     DỮ LIỆU & CÂN BẰNG: hằng số, bảo vật, quái, bản đồ thế giới, sơ đồ 7 hang, NPC, 12 nhiệm vụ
js/world.js    tạo màn ngoài trời và phòng trong hang từ dữ liệu
js/engine.js   logic: người chơi, 12 kiểu quái, đạn, nhặt đồ, cửa, rương, giải đố, chuyển màn, mục tiêu
js/boss.js     7 trùm
js/quests.js   hội thoại NPC, nhiệm vụ, cửa hàng, lò rèn
js/render.js   vẽ toàn bộ bằng Canvas 2D (không dùng ảnh)
js/input.js    bàn phím, cần ảo, nút cảm ứng
js/audio.js    âm thanh & nhạc nền bằng WebAudio
js/save.js     lưu / tải
js/ui.js       thanh trạng thái, hộp thoại, menu, bản đồ, màn hình chính, kết thúc
js/main.js     vòng lặp chính, co giãn màn hình
```

## Chỉnh độ khó
Khối `TG.BALANCE` ở đầu `js/data.js`:
- `TIER_HP / TIER_SPD / TIER_DMG / TIER_SHOOT`: máu, tốc độ, sát thương, tần suất bắn của quái theo bậc 1–7.
  Bậc 1–2 (Làng, Đồng Lúa, 2 hang đầu ≈ 30% game) dễ; từ bậc 3 (Rừng Thẳm) sát thương gấp đôi, quái biết bắn.
- `ROOM_ENEMIES / OW_ENEMIES`: số quái mỗi phòng hang / màn ngoài trời.
- `BOSS_HP / BOSS_DMG`: máu và sát thương 7 trùm.
- `START_HEARTS`, `PLAYER_SPEED`, `STAFF_DAMAGE`, giá tiền (`PRICE_*`), tỉ lệ rơi đồ (`DROP_*`).
Sửa bản đồ hang: mảng `map` trong `TG.DUNGEONS` (chú thích ký hiệu ngay trên khối đó).
