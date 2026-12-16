# Đảo Hoang Sinh Tồn

Game sinh tồn – chế tạo góc nhìn từ trên xuống cho bé 7–12 tuổi và cả gia đình. Bé **An** dạt vào đảo hoang: nhặt cành, chặt cây, đập đá, câu cá, nấu ăn, dựng lều qua đêm, rồi đóng thuyền vượt 4 hòn đảo, hạ 3 trùm và đóng **Bè Lớn** trở về nhà.

## Cách chơi

| Việc | Máy tính | Điện thoại |
|---|---|---|
| Đi lại | WASD / phím mũi tên | Kéo ở nửa trái màn hình |
| Hành động theo ngữ cảnh: đánh, chặt, đập, hái, uống, câu cá, ngủ, mở bàn | Space / J / Enter (giữ để làm liên tục) | Nút tròn lớn bên phải |
| Ăn món hợp nhất | E | 🍖 |
| Chế tạo · Túi đồ | C · I | 🔨 · 🎒 |
| Auto thu thập | R | 🤖 |
| Ném thuốc nổ · Ra khơi · Bản đồ lớn | G · B · M | 🧨 · ⛵ · chạm bản đồ nhỏ |
| Menu (âm thanh, đồ hoạ, lưu) | Esc | ☰ |

- Máu tự hồi khi no và đủ nước (trên 50). Uống ở hồ nước ngọt; có Bát Dừa/Bình Tre thì múc thêm Nước Sạch.
- Đồ sống ăn bị trừ máu → nướng ở Lửa Trại. Sói đêm sợ lửa trại.
- Ngủ trong Lều Lá khi trời tối để qua đêm và lưu chỗ hồi sinh.
- 4 mùa: Hạ khát nhanh nếu không đội mũ, Thu có mưa, Đông đêm đói nhanh nếu xa lửa và không mặc giáp da.
- Trùm có vòng đỏ báo trước đòn: chạy ra khỏi vòng để né. Chạy quá xa thì trùm về hang hồi máu.
- Auto: bé An tự đi chặt/đập/hái tài nguyên gần nhất mà đủ công cụ, tự ăn khi đói; gặp thú dữ thì dừng để người chơi tự đánh.

## Nội dung

- 4 đảo (lưới 84×84 ô, sinh từ hạt giống cố định): Bãi Cát → Rừng Rậm → Đầm Lầy → Núi Lửa. Mỗi đảo có đường mòn dẫn tới sân trùm và mũi tên vàng chỉ đường theo nhiệm vụ.
- 60 công thức chế tạo (công cụ 3 bậc, vũ khí cận chiến và cung/nỏ, giáp, mũ, giày, trang sức, 7 công trình, 4 thuyền, nấu ăn, luyện sắt).
- 15 loài thú/quái + 3 trùm (Khỉ Đột Chúa, Cá Sấu Chúa, Rồng Dung Nham) với nhiều chiêu có cảnh báo.
- 20 nhiệm vụ nối tiếp, ngày/đêm (7 phút một ngày), 4 mùa, mưa/tuyết, trồng khoai, câu cá có rương trôi dạt.
- Ước tính khoảng 5–6 giờ chơi (2 giờ/ngày × 3 ngày). Dễ / Thường / Khó.

**Độ khó:** Đảo Bãi Cát (khoảng 30–45 phút đầu) dễ để làm quen, đêm đầu tiên chưa có sói. Từ Đảo Rừng Rậm quái máu dày và đánh đau gấp khoảng 3 lần, Đầm Lầy có độc, Núi Lửa nóng (khát nhanh, đứng gần dung nham mất máu) và quái gấp 7–9 lần đảo đầu.

## Cấu trúc file

```
dao-hoang-sinh-ton/
├── index.html      khung trang + nút HUD/cảm ứng
├── style.css       giao diện
├── cover.jpg       ảnh bìa
└── js/
    ├── can-bang.js   ★ KHỐI HẰNG SỐ CÂN BẰNG (máu, đói khát, độ khó, hệ số quái theo đảo, sinh quái…)
    ├── du-lieu.js    vật phẩm, tài nguyên, 60 công thức, quái, đảo, 20 nhiệm vụ
    ├── the-gioi.js   sinh đảo (địa hình, hồ, đường mòn, sân trùm, rải tài nguyên)
    ├── logic.js      thời gian, sinh tồn, túi đồ, chế tạo, khai thác, câu cá, ngủ, ra khơi, nhiệm vụ, auto
    ├── quai.js       trí khôn quái, sát thương, chiêu trùm
    ├── luu.js        lưu localStorage (khoá "dhst_…")
    ├── dieu-khien.js bàn phím, cần điều hướng, nút cảm ứng
    ├── am-thanh.js   tiếng động Web Audio
    ├── ve.js         vẽ địa hình, cây đá, công trình, nhân vật, quái, bản đồ nhỏ
    ├── ve-dep.js     đồ hoạ nâng cao: ánh sáng, biển thị sai, bọt sóng, hạt bay, thời tiết, màn tiêu đề
    ├── giao-dien.js  HUD, bảng chế tạo, túi đồ, ra khơi, menu
    └── main.js       vòng lặp chính
```

Muốn chỉnh độ khó: sửa `js/can-bang.js` (ví dụ `HE_SO_DAO`, `DO_KHO`, `GIAM_NO`, `GIAM_NUOC`, `SOI_TU_DEM`). Chỉ số từng loài quái ở `QUAI` trong `js/du-lieu.js`. Đồ hoạ nâng cao có thể tắt trong Menu → "Đồ hoạ: Nhẹ" hoặc mở với `?dep=0`.
