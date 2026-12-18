/* =====================================================================
 * VƯỜN TRÁI CÂY BA MÀU — KHỐI HẰNG SỐ CÂN BẰNG
 * ---------------------------------------------------------------------
 * Mọi con số ảnh hưởng tới độ khó, phần thưởng, giá cả đều nằm ở đây.
 * Muốn chỉnh game dễ/khó hơn thì sửa file này trước.
 * ===================================================================== */
(function (G) {
  'use strict';

  var CB = {
    // ---------- Độ khó tổng ----------
    // Khoảng 30% đầu (màn 1–45) là giai đoạn làm quen: nhiều lượt, ít màu.
    MAN_DE_TOI: 45,
    // Hệ số số lượt theo mức độ khó người chơi chọn trong Cài đặt.
    HE_SO_LUOT: { de: 1.3, thuong: 1.0, kho: 0.88 },
    // Sau màn 45: số lượt hiệu chỉnh × (0.97 − 0.07 × tiến độ) → màn cuối còn ×0.90
    HE_SO_LUOT_SAU_DE: 0.97,
    GIAM_LUOT_THEO_TIEN_DO: 0.07,
    // Lượt tối thiểu của bất kỳ màn nào (sau khi nhân hệ số).
    LUOT_TOI_THIEU: 10,

    // ---------- Điểm ----------
    DIEM_QUA: 60,            // mỗi quả bị phá
    DIEM_TAO_DAC_BIET: 120,  // tạo kẹo đặc biệt
    DIEM_VAT_CAN: 100,       // phá một lớp vật cản
    DIEM_HAT_VE_DICH: 1000,  // đưa hạt dẻ xuống đáy
    HE_SO_DAY_CHUYEN: 0.5,   // mỗi đợt rơi dây chuyền cộng thêm 50%
    DIEM_LUOT_THUA: 500,     // phần thưởng cuối màn cho mỗi lượt dư (kèm nổ sọc)

    // Ngưỡng hoa đánh giá (1★ = qua màn). 2★/3★ = hệ số × điểm mốc của màn.
    NGUONG_2_SAO: 1.6,
    NGUONG_3_SAO: 2.4,

    // ---------- Phần thưởng ----------
    SAO_QUA_MAN: 1,           // sao nhận khi qua màn lần đầu
    SAO_THUONG_3_HOA: 1,      // thêm 1 sao khi lần đầu đạt 3 hoa
    XU_QUA_MAN: 20,           // xu mỗi lần qua màn
    XU_MOI_LUOT_DU: 4,        // xu thêm cho mỗi lượt dư
    XU_BAT_DAU: 200,
    TRO_GIUP_TANG_KHI_MO: 3,  // số trợ giúp tặng khi trợ giúp mới mở khoá

    // ---------- Giá cửa hàng (xu) ----------
    GIA: { bua: 90, doiCho: 110, caoHang: 130, xengCot: 130, khoiDau: 150, themLuot: 160 },
    THEM_LUOT_SO: 5,          // số lượt mua thêm khi thua
    THEM_LUOT_TANG_GIA: 60,   // mỗi lần mua thêm trong cùng 1 màn, giá tăng

    // ---------- Vật cản ----------
    BUN_LAN_MOI_LUOT: 1,      // số ô bùn lan ra nếu lượt đó không phá được bùn nào
    HAT_TOI_DA_TREN_BAN: 2,   // số hạt dẻ tối đa cùng lúc trên bàn
    TI_LE_RA_HAT: 0.12,       // xác suất 1 ô mới sinh là hạt dẻ (khi còn hạt cần rơi)

    // ---------- Bàn cờ & hoạt ảnh ----------
    TOC_DO_ROI: 22,           // ô/giây² (gia tốc rơi)
    TOC_DO_ROI_TOI_DA: 16,    // ô/giây
    THOI_GIAN_DOI_CHO: 0.16,  // giây
    THOI_GIAN_NO: 0.22,       // giây — quả co lại khi bị phá
    GIAY_TU_GOI_Y: 6,         // đứng yên bao lâu thì nhấp nháy gợi ý
  };

  G.CB = CB;
})(typeof window !== 'undefined' ? (window.VTC = window.VTC || {}) : (global.VTC = global.VTC || {}));
