/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — KHỐI HẰNG SỐ CÂN BẰNG
   ---------------------------------------------------------------------
   Muốn game dễ hơn / khó hơn thì chỉnh ở file này.
   Mọi file khác đọc thông số từ biến CB.
   ===================================================================== */
var CB = {
  /* ---------- Bậc linh kiện ----------
     Linh kiện có 5 bậc (ứng với 5 giải đấu). Máu, sát thương của linh kiện
     được nhân với hệ số bậc. */
  HE_SO_BAC: [1, 1.7, 2.9, 4.9, 8.3],

  /* ---------- Nâng cấp linh kiện ---------- */
  NANG_CAP_TOI_DA: 10,      // cấp tối đa (+10)
  NANG_CAP_TANG: 0.12,      // mỗi cấp +12% máu / sát thương
  NANG_CAP_GIAP: 0.006,     // khung: mỗi cấp +0,6% giáp
  NANG_CAP_TOC_DO: 0.02,    // chân: mỗi cấp +2% tốc độ
  NANG_CAP_TAI: 0.03,       // chân & lõi: mỗi cấp +3% tải trọng
  NANG_CAP_CHI_MANG: 0.005, // đầu: mỗi cấp +0,5% chí mạng
  NANG_CAP_HOI_CHIEU: 0.03, // phụ kiện: mỗi cấp hồi chiêu nhanh hơn 3%
  GIA_NANG_CAP_GOC: 30,     // giá nâng cấp +0 → +1 (nhân hệ số bậc)
  GIA_NANG_CAP_TANG: 1.33,  // mỗi cấp sau đắt hơn 33%
  GIA_MUA_GOC: 160,         // giá mua linh kiện ở cửa hàng (nhân hệ số bậc)
  DOI_TRUNG_LAP: 0.4,       // nhặt được linh kiện đã có → đổi ra 40% giá mua

  /* ---------- Chỉ số chung của robot ---------- */
  MAU_NHAN: 1.9,            // nhân toàn bộ máu (đổi độ dài trận)
  CHI_MANG_NHAN: 1.8,       // đòn chí mạng x1,8
  KHAC_CHE_MANH: 1.3,       // vũ khí khắc hệ đối thủ: x1,3 sát thương
  KHAC_CHE_YEU: 0.8,        // vũ khí bị hệ đối thủ khắc: x0,8
  QUA_TAI_TOC_DO_MU: 1.5,   // quá tải trọng: tốc độ x (tải/khối lượng)^1,5
  QUA_TAI_HOI_CHIEU: 0.8,   // quá tải: vũ khí chậm thêm 80% phần vượt
  GIAP_TOI_DA: 0.45,        // giáp tối đa 45%

  /* ---------- Trận đấu ---------- */
  DAU_TRUONG_TRAI: 60,      // mép trái đấu trường (đơn vị thế giới)
  DAU_TRUONG_PHAI: 940,     // mép phải
  VI_TRI_DAU: [270, 730],   // chỗ đứng lúc bắt đầu
  GIAY_KICH_TINH: 60,       // sau 60 giây: sát thương tăng dần
  KICH_TINH_TANG: 0.05,     // +5% sát thương mỗi giây sau mốc kịch tính
  GIAY_TOI_DA: 120,         // hết 120 giây: ai còn nhiều % máu hơn thắng
  NANG_LUONG_TOI_DA: 100,
  NL_KHI_DANH: 30,          // năng lượng nhận khi gây sát thương (x tỉ lệ máu đối thủ)
  NL_KHI_BI_DANH: 25,       // năng lượng nhận khi bị đánh (x tỉ lệ máu mình)
  CHOANG_GIAY: 0.7,         // vũ khí Điện: thời gian choáng
  MIEN_CHOANG_GIAY: 1.6,    // sau khi hết choáng được miễn choáng một lúc
  CHAY_GIAY: 2,             // vũ khí Lửa: thời gian cháy
  CHAY_TI_LE: 0.35,         // sát thương cháy mỗi giây = 35% sát thương/giây của vũ khí
  CHAN_XICH_GIAP: 0.04,     // chân xích +4% giáp, không bị đẩy lùi

  /* ---------- Tuyệt chiêu (từ Lõi) — sát thương nhân sức mạnh lõi ---------- */
  ULT: {
    quatai:  { giay: 5, satThuong: 1.6, hoiChieu: 0.6 },   // Quá Tải: đánh mạnh + nhanh
    tenlua:  { so: 8, satThuong: 3.6 },                    // Mưa Tên Lửa: 8 quả
    emp:     { satThuong: 11, choang: 2.2 },               // Xung EMP: choáng dài
    hoiphuc: { tiLe: 0.2 },                                // Hồi Phục: hồi 20% máu
    sieupao: { satThuong: 28, nap: 0.8 },                  // Siêu Pháo: tia cực mạnh
    lachan:  { giay: 3, phanDon: 0.5 }                     // Lá Chắn Thép: bất tử 3 giây
  },

  /* ---------- Phụ kiện ---------- */
  PK: {
    khien:   { giay: 3, chan: 0.7 },        // chặn 70% sát thương
    sua:     { tiLe: 0.12 },                // hồi 12% máu
    min:     { satThuong: 16 },             // mìn nổ
    khoi:    { giay: 3, truot: 0.6 },       // đối thủ đánh trượt thêm 60%
    namcham: { choang: 0.5 },               // hút đối thủ lại gần
    phanluc: { batTu: 0.8, quangDuong: 260 },
    gai:     { giay: 4, phanDon: 0.6 },
    tangtoc: { giay: 4, hoiChieu: 0.5 }
  },

  /* ---------- Đối thủ trong 5 giải ----------
     Mỗi giải 8 đối thủ (người thứ 8 là trùm). Mỗi đối thủ: [cấp nâng cấp, hệ số sức mạnh].
     Hệ số nhân cả máu lẫn sát thương. Giải 1: 5 trận đầu rất dễ (khoảng 10 phút
     làm quen), từ trận 6 và các giải sau khó rõ rệt, phải nâng cấp & đổi chiến thuật. */
  DOI_THU: [
    [[0, 0.45], [0, 0.55], [0, 0.65], [0, 0.75], [0, 0.85], [1, 1.0], [2, 1.0], [3, 1.05]],
    [[0, 0.95], [1, 0.95], [1, 1.0], [2, 1.0], [3, 1.0], [4, 1.0], [5, 1.0], [6, 1.05]],
    [[1, 0.95], [2, 0.95], [2, 1.0], [3, 1.0], [4, 1.0], [5, 1.0], [6, 0.95], [7, 1.0]],
    [[1, 1.0], [2, 1.0], [3, 1.0], [4, 1.0], [5, 1.0], [6, 1.0], [7, 0.97], [8, 1.0]],
    [[2, 1.0], [3, 1.0], [4, 1.0], [5, 1.0], [6, 1.0], [7, 1.0], [8, 0.97], [10, 1.03]]
  ],

  /* ---------- Phần thưởng ---------- */
  OC_THANG_GOC: 65,         // ốc vít khi thắng (nhân hệ số bậc của giải)
  OC_TANG_MOI_DOI_THU: 0.1, // đối thủ sau thưởng nhiều hơn 10%
  OC_TRUM_NHAN: 2.5,        // thắng trùm x2,5
  OC_THUA_TI_LE: 0.4,       // thua vẫn được tối đa 40% (theo % máu đã đánh mất của đối thủ)
  OC_DAU_LAI_TI_LE: 0.5,    // đấu lại đối thủ đã thắng: 50%
  ROI_LK_DAU_LAI: 0.15,     // đấu lại: 15% rơi linh kiện
  SAO_MAU_CON: 0.5,         // sao thứ 2: còn ≥ 50% máu
  SAO_GIAY: 40,             // sao thứ 3: thắng trong 40 giây

  /* ---------- Leo hạng (mở sau khi hạ trùm giải 1) ---------- */
  LEO_HANG_MOI_BAC: 7,      // mỗi 7 hạng lên 1 bậc linh kiện
  LEO_HANG_HE_SO_GOC: 0.95,
  LEO_HANG_HE_SO_TANG: 0.035, // mỗi hạng trong cùng bậc mạnh thêm
  LEO_HANG_OC_NHAN: 1.3,    // thưởng leo hạng so với trận thường

  /* ---------- Năng lượng tối thiểu để máy tự dùng tuyệt chiêu hồi máu ---------- */
  AI_HOI_MAU_DUOI: 0.6      // AI dùng Hồi Phục khi máu dưới 60%
};
