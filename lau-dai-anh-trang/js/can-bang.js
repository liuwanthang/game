'use strict';
/* ==========================================================================
   LÂU ĐÀI ÁNH TRĂNG — KHỐI HẰNG SỐ CÂN BẰNG
   --------------------------------------------------------------------------
   Mọi con số ảnh hưởng tới độ khó đều nằm ở đây để dễ chỉnh.
   Mốc độ khó:
     • Vùng 1 (Sân Lâu Đài) + Vùng 2 (Thư Viện Cổ) ≈ 30% đầu bản đồ: DỄ, để làm quen.
     • Từ Vùng 3 (Hang Đá Ngầm) trở đi: quái máu dày, đánh đau, đông hơn → KHÓ rõ rệt.
   ========================================================================== */
const CB = {
  // ---------- Kích thước thế giới ----------
  O: 16,              // 1 ô gạch = 16 đơn vị
  O_NGANG: 30,        // 1 ô bản đồ rộng 30 ô gạch
  O_DOC: 17,          // ... cao 17 ô gạch
  NHIN_NGANG: 26,     // camera luôn nhìn thấy ít nhất 26 ô gạch theo chiều ngang
  NHIN_DOC: 15,       // ... và 15 ô gạch theo chiều dọc
  HAT_GIONG: 20261215,// hạt giống tạo bản đồ (đổi số này = bản đồ khác)
  SO_PHONG_VUNG: [17, 17, 17, 17, 17, 17, 17], // số phòng mỗi vùng (kể cả phòng đặc biệt)

  // ---------- Di chuyển của hiệp sĩ ----------
  TRONG_LUC: 1500,    // gia tốc rơi
  ROI_TOI_DA: 560,    // tốc độ rơi tối đa
  CHAY: 140,          // tốc độ chạy
  NHAY: 440,          // lực nhảy (≈ 4 ô gạch)
  NHAY_DOI: 400,      // lực nhảy lần 2 (cần Giày Mây)
  CAT_NHAY: 0.45,     // thả nút nhảy sớm → nhảy thấp hơn
  COYOTE: 0.1,        // vẫn nhảy được 0,1 giây sau khi rời mép
  NHO_NUT_NHAY: 0.12, // bấm nhảy sớm 0,12 giây trước khi chạm đất vẫn tính
  LUOT_TOC: 430, LUOT_TG: 0.22, LUOT_HOI: 0.45, // lướt: tốc độ, thời gian, hồi chiêu
  MOC_TAM: 230, MOC_TOC: 600,                    // móc xích: tầm với, tốc độ kéo
  SUONG_TG: 1.3, SUONG_HOI: 0.8,                 // hoá sương: thời gian, hồi chiêu
  NUOC_TRONG_LUC: 0.3, NUOC_CHAM: 0.6, BOI_TOC: 160, // dưới nước
  DAY_LEN_PHONG_TREN: 560, // cú đẩy khi chui lên lỗ trần sang phòng phía trên
  BAT_TU_KHI_TRUNG: 1.0,   // giây bất tử sau khi trúng đòn
  NAY_KHI_CHEM_XUONG: 380, // chém xuống trúng quái thì nảy lên

  // ---------- Chỉ số hiệp sĩ ----------
  MAU_GOC: 40, MANA_GOC: 20, CONG_GOC: 3, THU_GOC: 0,
  LEN_CAP_MAU: 5,     // +máu tối đa mỗi cấp
  LEN_CAP_CONG: 1.2,  // +công mỗi cấp
  LEN_CAP_THU: 0.5,   // +thủ mỗi cấp
  CAP_TOI_DA: 50,
  XP_CAP: function (cap) { return Math.floor(14 * Math.pow(cap, 1.6)); }, // XP cần để lên cấp kế
  BINH_SINH_LUC: 12,  // +máu tối đa mỗi Bình Sinh Lực
  BINH_MA_LUC: 6,     // +mana tối đa mỗi Bình Ma Lực
  THU_GIAM: 0.5,      // mỗi điểm thủ giảm 0,5 sát thương nhận
  HOI_MANA_GIAY: 0.7, // mana tự hồi mỗi giây
  THUOC_HOI: 0.5,     // 1 bình thuốc hồi 50% máu tối đa
  THUOC_TOI_DA: 5,
  THUOC_BAT_DAU: 2,
  CHI_MANG: 0.1,      // 10% đánh chí mạng ×1,5
  GAI_MAT_MAU: 0.12,  // chạm gai mất 12% máu tối đa rồi về chỗ đứng an toàn
  HOI_MAU_LEN_CAP: 0.3,

  // ---------- Từng vùng (nhân với chỉ số gốc của quái) ----------
  // mau: nhân máu quái • cong: nhân sát thương • matDo: số quái mỗi ô bản đồ
  // xp, xu: nhân phần thưởng • gai: tỉ lệ đặt bẫy gai • toc: nhân tốc độ quái • nghi: thời gian nghỉ giữa 2 lần bắn
  VUNG: [
    { mau: 0.8, cong: 0.7, matDo: 1.0, xp: 1,  xu: 1,  gai: 0.10, toc: 0.80, nghi: 1.5 }, // 1 Sân Lâu Đài — rất dễ
    { mau: 2.4, cong: 1.7, matDo: 1.5, xp: 3,  xu: 2,  gai: 0.30, toc: 0.90, nghi: 1.3 }, // 2 Thư Viện Cổ — dễ
    { mau: 7.5, cong: 5.0, matDo: 2.4, xp: 9,  xu: 4,  gai: 0.55, toc: 1.05, nghi: 1.0 }, // 3 Hang Đá Ngầm — KHÓ bắt đầu
    { mau: 12,  cong: 7.0, matDo: 2.6, xp: 16, xu: 7,  gai: 0.60, toc: 1.10, nghi: 0.95 },// 4 Hồ Ngầm
    { mau: 18,  cong: 9.5, matDo: 2.8, xp: 26, xu: 11, gai: 0.65, toc: 1.15, nghi: 0.9 }, // 5 Vườn Treo
    { mau: 25,  cong: 12.5,  matDo: 3.0, xp: 40, xu: 16, gai: 0.70, toc: 1.20, nghi: 0.85 },// 6 Tháp Đồng Hồ
    { mau: 33,  cong: 15.5,  matDo: 3.2, xp: 58, xu: 22, gai: 0.75, toc: 1.25, nghi: 0.8 }, // 7 Đỉnh Tháp Trăng
    { mau: 40,  cong: 18,  matDo: 0,   xp: 80, xu: 30, gai: 0,    toc: 1.30, nghi: 0.75 },// Điện Ánh Trăng (trận cuối)
  ],

  // ---------- Trùm ----------
  TRUM_MAU:  [150, 520, 1500, 2500, 3900, 5600, 7600, 11000], // máu 8 trùm
  TRUM_CONG: [6,   12,  26,   36,   48,   62,   76,   88],    // sát thương va chạm
  TRUM_NGHI: 1.25,      // nghỉ giữa 2 chiêu (giai đoạn 1)
  TRUM_NGHI_GD2: 0.75,  // ... khi trùm còn dưới 50% máu
  TRUM_DAN_NHAN: 0.8,   // đạn trùm gây bằng 80% sát thương va chạm

  // ---------- Độ khó chọn khi chơi mới ----------
  DO_KHO: {
    de:     { ten: 'Dễ',     nhan: 0.5, mauQuai: 0.7, toc: 0.85 },
    thuong: { ten: 'Thường', nhan: 1.0, mauQuai: 1.0, toc: 1.0 },
    kho:    { ten: 'Khó',    nhan: 1.4, mauQuai: 1.3, toc: 1.12 },
  },

  // ---------- Phần thưởng ----------
  TI_LE_ROI_DO: 0.03,   // quái thường rơi trang bị hiếm
  TI_LE_ROI_BONG: 0.18, // rơi quả cầu hồi máu/mana
  XU_RUONG: 60,         // rương xu = 60 × hệ số xu của vùng
  GIA_THUOC: [30, 120, 300], // giá bình thuốc ở 3 cửa hàng
};
