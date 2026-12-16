// =====================================================================
//  ĐẢO HOANG SINH TỒN — KHỐI HẰNG SỐ CÂN BẰNG
//  Muốn game dễ/khó hơn, chỉnh các con số ở file này là đủ.
//  Đơn vị: khoảng cách tính bằng px (1 ô = 32px), thời gian tính bằng giây.
// =====================================================================
const CB = {
  O: 32,                 // cỡ một ô đất (px)
  CANH_DAO: 84,          // mỗi đảo là lưới 84 × 84 ô

  // ---------- Thời gian ----------
  GIAY_MOI_NGAY: 420,    // 7 phút ngoài đời = 1 ngày trong game
  BAT_DAU_CHANG_VANG: 0.62, // từ 62% ngày trời bắt đầu tối
  BAT_DAU_DEM: 0.70,     // 30% cuối ngày là đêm
  NGAY_MOI_MUA: 5,       // Xuân → Hạ → Thu → Đông, mỗi mùa 5 ngày

  // ---------- Người chơi ----------
  MAU_GOC: 100,
  TOC_DO: 125,           // px/giây
  BAN_KINH: 10,          // bán kính va chạm
  TAM_VOI: 46,           // tầm tay với để chặt cây, đập đá
  HOI_CHIEU_DANH: 0.42,  // giây giữa 2 lần vung tay
  SAT_THUONG_TAY: 5,     // đánh tay không

  // Đói & khát: giảm bao nhiêu điểm mỗi giây (trên thang 100)
  GIAM_NO: 100 / 520,
  GIAM_NUOC: 100 / 440,
  MAT_MAU_KHI_KIET: 1.6, // mất máu mỗi giây khi đói hoặc khát về 0
  HOI_MAU: 0.7,          // hồi máu mỗi giây khi no và đủ nước (> 50)
  MAT_MAU_DOC: 2.2,      // mất máu mỗi giây khi bị trúng độc
  THOI_GIAN_DOC: 7,
  MAT_MAU_NONG: 3,       // đứng sát dung nham mà không có Áo Chịu Nhiệt
  NHAN_KHAT_NUI_LUA: 2.2,// Đảo Núi Lửa nóng: khát nhanh gấp 2,2 lần nếu thiếu Áo Chịu Nhiệt
  NHAN_KHAT_MUA_HA: 1.35,// ban ngày mùa Hạ không đội mũ
  NHAN_DOI_DEM_DONG: 1.4,// đêm mùa Đông xa đống lửa
  UONG_HO: 25,           // uống nước ở hồ +25
  DUOC_CHAY: 150,        // một cây đuốc cháy 150 giây

  // ---------- Độ khó (nhân vào chỉ số quái & tốc độ đói khát) ----------
  DO_KHO: {
    de:    { ten: 'Dễ',    quaiMau: 0.7,  quaiDanh: 0.5,  giam: 0.65, matDo: 0,    trumMau: 0.7 },
    thuong:{ ten: 'Thường',quaiMau: 1,    quaiDanh: 1,    giam: 1,    matDo: 0.2,  trumMau: 1 },
    kho:   { ten: 'Khó',   quaiMau: 1.35, quaiDanh: 1.5,  giam: 1.25, matDo: 0.4,  trumMau: 1.35 },
  },

  // ---------- Đường cong độ khó theo đảo ----------
  // Đảo 1 (Bãi Cát) dễ để làm quen (~30% nội dung đầu, 30–45 phút).
  // Từ Đảo 2 quái máu dày và đánh đau gấp 3 trở lên → phải chế đồ, ăn uống đầy đủ.
  // Sói Bóng Đêm xuất hiện ở mọi đảo, chỉ số nhân theo hệ số này:
  HE_SO_DAO: [
    { mau: 1,   danh: 1   },
    { mau: 3.2, danh: 2.8 },
    { mau: 5.5, danh: 4.6 },
    { mau: 8.5, danh: 7   },
  ],
  SOI_TU_DEM: 2,          // đêm đầu tiên (≈ 5–10 phút đầu) chưa có sói
  QUAI_DEM_TOI_DA: [3, 6, 7, 8],   // số quái đêm tối đa cùng lúc trên mỗi đảo
  GIAY_SINH_QUAI_DEM: [14, 7, 6, 5],
  GIAY_HOI_QUAI: 25,      // quái ban ngày được bổ sung lại sau mỗi 25 giây
  TAM_PHAT_HIEN: 150,     // quái hung dữ thấy người chơi trong bán kính này
  GIAY_GONG_DON: 0.38,    // quái gồng trước khi cắn (để kịp né)

  // ---------- Trùm ----------
  BAN_KINH_SAN_TRUM: 6,   // ô; bước vào là trùm tỉnh dậy
  TRUM_HOI_LAI_KHI_XA: 16,// ô; chạy xa hơn thì trùm hồi đầy máu

  // ---------- Tài nguyên ----------
  MAT_DO_TAI_NGUYEN: 1,   // nhân mật độ cây, đá… trên bản đồ
  CHANCE_HAT_GIONG: 0.18, // nhổ cỏ có thể ra hạt giống
  NGAY_LON_CAY_TRONG: 1,  // hạt giống lớn sau 1 ngày

  // ---------- Câu cá ----------
  CHO_CA_CAN: [1.5, 4.2], // chờ cá cắn câu (giây)
  CUA_SO_GIAT: 0.9,       // có 0,9 giây để giật cần

  // ---------- Khác ----------
  GIAY_TU_LUU: 20,
  RUNG_MAN_HINH: 1,       // 0 = tắt rung màn hình
};
