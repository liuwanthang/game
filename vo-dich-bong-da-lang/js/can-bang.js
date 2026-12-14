/* =====================================================================
 * VÔ ĐỊCH BÓNG ĐÁ LÀNG — KHỐI HẰNG SỐ CÂN BẰNG
 * ---------------------------------------------------------------------
 * Mọi con số ảnh hưởng tới độ khó, tốc độ, tiền thưởng… đều nằm ở đây.
 * Muốn chỉnh game dễ/khó hơn: sửa file này rồi tải lại trang.
 * Tất cả file khác dùng chung đối tượng toàn cục VD (window.VD).
 * ===================================================================== */
(function (VD) {
  'use strict';

  VD.CAN_BANG = {
    /* ---------- Thời lượng trận ---------- */
    PHUT_MOI_HIEP_MAC_DINH: 3,       // phút thật mỗi hiệp (cài đặt cho phép 2/3/4)
    THOI_GIAN_AN_MUNG: 2.6,          // giây ăn mừng bàn thắng
    THOI_GIAN_DAT_BONG: 0.8,         // giây dừng khi đá phạt, ném biên, phạt góc

    /* ---------- Kích thước sân (mét) — sân 7 người ---------- */
    SAN_DAI: 64,
    SAN_RONG: 40,
    KHUNG_THANH_RONG: 6,
    KHUNG_THANH_CAO: 2.2,
    VONG_CAM_DAI: 12,                // chiều sâu vòng cấm tính từ đường biên ngang
    VONG_CAM_RONG: 24,
    CHAM_PHAT_DEN: 9,                // chấm phạt đền cách khung thành 9m

    /* ---------- Cầu thủ ---------- */
    TOC_DO_CO_BAN: 5.0,              // m/s khi chỉ số Tốc độ = 0
    TOC_DO_THEO_CHI_SO: 2.6,         // cộng thêm khi Tốc độ = 100
    HE_SO_TANG_TOC: 1.32,            // nhân khi giữ nút Tăng tốc
    HE_SO_DAN_BONG: 0.9,             // chạy chậm hơn khi đang dẫn bóng (cộng theo Rê bóng)
    TIEU_HAO_TANG_TOC: 11,           // thể lực mất mỗi giây khi tăng tốc
    HOI_THE_LUC: 4,                  // thể lực hồi mỗi giây khi không tăng tốc
    BAN_KINH_NHAN_BONG: 0.95,
    LAC_NGUOI_THOI_GIAN: 0.45,       // giây được bảo vệ + bứt tốc sau khi đổi hướng gắt lúc dẫn bóng
    LAC_NGUOI_TANG_TOC: 1.22,
    LAC_NGUOI_HOI: 1.1,              // giây chờ trước khi lắc tiếp        // m, khoảng cách để khống chế bóng lăn
    CHAM_THAN_CUOP_BONG: 0.75,       // xác suất/giây cướp bóng khi áp sát người dẫn bóng (nhân theo Thủ – Rê)

    /* ---------- Bóng ---------- */
    TRONG_LUC: 20,                   // m/s² (cao hơn thực tế một chút cho nhanh gọn)
    MA_SAT_LAN: 1.05,                // hệ số giảm tốc khi bóng lăn trên cỏ
    MA_SAT_KHONG_KHI: 0.12,
    DO_NAY: 0.45,
    LUC_SUT_MIN: 15,                 // m/s, sút nhẹ nhất
    LUC_SUT_MAX: 31,                 // m/s, sút căng nhất
    THOI_GIAN_SAC_SUT: 0.85,         // giây giữ nút Sút để đạt lực tối đa
    THOI_GIAN_SAC_CHUYEN: 0.75,      // giây giữ nút Chuyền/Chọc khe/Bổng để đầy thanh lực
    SAI_SO_SUT: 0.12,                // rad, sai số góc khi chỉ số Sút = 0
    SAI_SO_CHUYEN: 0.16,
    HO_TRO_NGAM_CACH_COT: 0.6,       // hỗ trợ ngắm: không bấm hướng thì sút cách cột trống hơn 0,6m             // rad, sai số góc khi chỉ số Chuyền = 0

    /* ---------- Thủ môn ---------- */
    TM_TOC_DO_BAY: 3.0,              // m/s cơ bản khi bay người
    TM_TOC_DO_THEO_THU: 0.02,        // cộng thêm theo chỉ số Thủ
    TM_TAM_VOI: 0.55,                // m, tầm với cơ bản
    TM_TAM_VOI_THEO_THU: 0.005,
    TM_PHAN_XA_NGUOI: 0.18,          // giây phản xạ thủ môn đội người chơi

    /* ---------- AI đối thủ ----------
     * Mỗi trận có một "sức mạnh AI" s từ 0 (rất yếu) tới 1 (rất mạnh).
     * Mọi thông số AI nội suy tuyến tính giữa AI_YEU và AI_MANH theo s. */
    AI_YEU: {
      phanXa: 0.62,        // giây giữa hai lần ra quyết định (chuyền, sút, tắc bóng)
      tocDoNhan: 0.80,     // nhân tốc độ chạy
      tranhBong: 0.10,     // xác suất thử tắc bóng mỗi lần ra quyết định khi áp sát
      camCuop: 0.25,       // nhân xác suất cướp bóng khi chạm thân
      saiSoChuyen: 0.30,   // rad sai số chuyền cộng thêm
      saiSoSut: 0.28,      // rad sai số sút cộng thêm
      tamSut: 11,          // m, khoảng cách bắt đầu tính chuyện sút
      soNguoiPressing: 1,  // số cầu thủ lao vào áp sát
      kem: 0.15,           // mức bám người của hậu vệ (0..1)
      tmPhanXa: 0.42,      // giây phản xạ thủ môn
      tmTocDo: 0.7,        // nhân tốc độ bay người thủ môn
      tangTocAI: 0.15      // xác suất chạy nước rút
    },
    AI_MANH: {
      phanXa: 0.16,
      tocDoNhan: 1.04,
      tranhBong: 0.55,
      camCuop: 1.05,
      saiSoChuyen: 0.02,
      saiSoSut: 0.03,
      tamSut: 23,
      soNguoiPressing: 2,
      kem: 0.75,
      tmPhanXa: 0.17,
      tmTocDo: 1.0,
      tangTocAI: 0.75
    },
    // Sức mạnh AI của đồng đội người chơi (chỉ ảnh hưởng chạy chỗ, phản xạ thủ môn đội nhà...)
    AI_DONG_DOI: 0.55,
    KEM_DONG_DOI: 0.7,               // mức kèm người của đồng đội người chơi (0..1)
    // Mức chạy chỗ thông minh của đội máy = [cơ bản, cộng theo s]; đồng đội người chơi luôn dùng 100%
    CHAY_CHO_AI: [0.12, 0.5],

    /* ---------- Đường cong độ khó ----------
     * ~10 phút đầu (trận làm quen + 2 trận đầu Hạng Xã) rất dễ.
     * Từ trận thứ 3 của Hạng Xã, độ khó nhảy lên rõ rệt rồi tăng đều.
     * Mỗi hạng: s đi từ 'tu' (vòng 1) tới 'den' (vòng cuối). */
    S_TRAN_LAM_QUEN: 0.0,
    S_TRAN_DAU: [0.03, 0.10],          // 2 trận đầu tiên của sự nghiệp
    S_THEO_HANG: [
      { tu: 0.42, den: 0.55 },         // Hạng Xã
      { tu: 0.58, den: 0.70 },         // Hạng Huyện
      { tu: 0.72, den: 0.84 },         // Hạng Tỉnh
      { tu: 0.86, den: 1.00 }          // Vô địch Quốc gia
    ],
    S_CONG_MOI_MUA_DINH: 0.04,         // các mùa sau khi đã ở hạng cao nhất, AI mạnh thêm
    S_CUP_CONG: 0.04,                  // cúp khó hơn giải một chút
    // Hệ số theo mức khó người chơi chọn: s_thuc = s * nhan + cong
    DO_KHO: {
      de:    { nhan: 0.62, cong: 0.00, ten: 'Dễ' },
      thuong:{ nhan: 1.00, cong: 0.00, ten: 'Thường' },
      kho:   { nhan: 1.00, cong: 0.14, ten: 'Khó' }
    },
    S_TOI_DA: 1.15,

    /* ---------- Sức mạnh các đội AI (chỉ số tổng trung bình) ---------- */
    CHI_SO_DOI_THEO_HANG: [
      [36, 50],   // Hạng Xã
      [49, 61],   // Hạng Huyện
      [60, 72],   // Hạng Tỉnh
      [71, 85]    // Quốc gia
    ],
    CHI_SO_DOI_NGUOI_BAN_DAU: [33, 43],
    SO_CAU_THU_MOI_DOI: 9,
    SO_CAU_THU_TOI_DA: 12,

    /* ---------- Tiền & thưởng ---------- */
    TIEN_BAN_DAU: 600,
    THUONG_THANG: [170, 310, 520, 850],   // theo hạng
    HE_SO_HOA: 0.45,
    HE_SO_THUA: 0.2,
    THUONG_MOI_BAN: [20, 32, 50, 75],
    HE_SO_MO_PHONG: 0.8,                  // mô phỏng nhanh chỉ nhận 80% tiền thưởng
    THUONG_CUOI_MUA: [500, 900, 1500, 2500], // thưởng theo hạng, nhân thêm theo thứ hạng
    THUONG_VO_DICH_CUP: [600, 1000, 1700, 2800],
    DIEM_TAP_MOI_TRAN: 3,
    THUONG_THU_THACH: [45, 75, 120, 190],  // xu cho mỗi thử thách trận hoàn thành (theo hạng)
    THUONG_DU_3_THU_THACH: 0.5,             // hoàn thành cả 3: thưởng thêm 50%
    DIEM_TAP_THANG: 2,

    /* ---------- Chuyển nhượng & luyện tập ---------- */
    // Giá cầu thủ = GIA_CO_BAN * 2^((chỉ số tổng - 30) / GIA_BUOC)
    GIA_CO_BAN: 110,
    GIA_BUOC: 8,
    HE_SO_BAN: 0.6,                       // bán lại được 60% giá
    SO_CAU_THU_CHO: 10,                   // số cầu thủ trên chợ mỗi đợt
    LUYEN_TAP_DIEM: 4,                    // điểm tập mỗi lần tập
    LUYEN_TAP_TIEN: [40, 70, 110, 160],   // tiền mỗi lần tập theo hạng
    LUYEN_TAP_TANG: [1, 3],               // tăng ngẫu nhiên 1..3 điểm (sân tập cấp cao +1)

    /* ---------- Cơ sở vật chất (5 cấp) ---------- */
    CO_SO_GIA: [400, 900, 1800, 3200, 5200],
    KHAN_DAI_THUONG: 0.15,               // +15% tiền thưởng mỗi cấp khán đài
    Y_TE_HOI_THE_LUC: 0.18,              // +18% hồi thể lực trong trận mỗi cấp
    SAN_TAP_TIET_KIEM: 0.12              // -12% chi phí luyện tập mỗi cấp
  };
})(globalThis.VD = globalThis.VD || {});
