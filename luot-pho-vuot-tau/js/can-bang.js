/* =====================================================================
   LƯỚT PHỐ VƯỢT TÀU — KHỐI HẰNG SỐ CÂN BẰNG
   Mọi con số ảnh hưởng tới độ khó nằm ở đây. Sửa xong chỉ cần tải lại trang.
   Tốc độ và độ khó riêng của từng vùng nằm trong LP.VUNG (file du-lieu.js).
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

LP.CB = {
  // ---------- Đường chạy và cử động của nhân vật ----------
  LAN_RONG: 2.6,          // khoảng cách giữa 2 làn (mét)
  TG_DOI_LAN: 0.15,       // thời gian đổi sang làn bên cạnh (giây)
  TRONG_LUC: 40,          // trọng lực (m/s²)
  V_NHAY: 13,             // vận tốc nhảy → cao khoảng 2,1 m
  GIAY_LO_XO: 1.5,        // Giày Lò Xo nhân vận tốc nhảy → cao khoảng 4,7 m (nhảy lên được nóc tàu)
  TG_LAN: 0.6,            // thời gian trượt người (giây)
  V_LAO_XUONG: -30,       // vuốt xuống khi đang ở trên không: lao xuống đất
  CAO_DUNG: 1.7,          // chiều cao nhân vật khi chạy (m)
  CAO_LAN: 0.8,           // chiều cao khi trượt (chui qua biển treo)
  NUA_RONG: 0.42,         // nửa bề ngang nhân vật
  NUA_SAU: 0.3,           // nửa bề dày nhân vật

  // ---------- Tàu và vật cản ----------
  TAU_CAO: 3.4,           // chiều cao nóc tàu
  TAU_NUA_RONG: 1.15,
  DOC_DAI: 7,             // chiều dài dốc leo lên nóc tàu
  TAU_DAI: [14, 34],      // chiều dài toa tàu (ngắn → dài theo độ khó)

  // ---------- Độ khó khi sinh vật cản (độ khó d chạy từ 0 → 1) ----------
  // Mỗi cặp [a, b]: giá trị khi d = 0 và khi d = 1.
  KHOANG_HANG: [1.6, 0.7],    // số giây giữa 2 hàng vật cản
  P_TAU: [0.2, 0.5],          // xác suất đặt tàu ở một làn
  P_VAT_CAN: [0.32, 0.42],    // xác suất đặt rào/thùng ở một làn
  P_TAU_CHAY: [0.0, 0.42],    // tỉ lệ tàu đang chạy ngược chiều (chỉ khi độ khó ≥ 0.3, tức từ Chợ Nổi)
  V_TAU_CHAY: [5, 14],        // tốc độ tàu chạy ngược (m/s)
  P_DOC: [0.5, 0.25],         // tỉ lệ tàu có dốc leo lên nóc
  P_LAN_AN_TOAN_CO_RAO: [0.12, 0.6], // làn trống vẫn có rào phải nhảy/trượt
  P_DOI_LAN: [0.3, 0.65],     // xác suất làn trống đổi chỗ (buộc đổi làn)
  P_BAY: [-0.4, 0.5],         // xác suất cho phép "bẫy" (âm = không có; bắt đầu từ độ khó ~0.45): làn bị kẹt (không sang được làn trống) vẫn có tàu/thùng chắn

  // ---------- Tăng tốc ----------
  TANG_THEM: 0.12,        // sau khi đạt vMax vẫn nhanh dần thêm tối đa 12%
  TANG_THEM_TG: 1200,     // ... trong khoảng 1200 giây
  MOC_TANG_TOC: 1.5,      // mỗi khi nhanh thêm 1,5 m/s thì báo "Tăng tốc!"

  // ---------- Chế độ Dễ ----------
  DE_TOC_DO: 0.82,        // chạy chậm hơn 18%
  DE_THUA: 1.2,           // vật cản thưa hơn 20%
  DE_HOI_SINH_FREE: 1,    // được hồi sinh miễn phí 1 lần mỗi lượt

  // ---------- Bị ngỗng đuổi ----------
  TG_NGONG_DUOI: 7,       // vấp lần 2 trong 7 giây này thì bị ngỗng bắt
  TG_BAT_TU: 1.6,         // giây không va chạm sau khi vỡ ván/khiên
  TG_BAT_TU_HOI_SINH: 2.5,

  // ---------- Vật phẩm trên đường ----------
  VP_MOI: [260, 430],     // cứ khoảng này (mét) có một vật phẩm hỗ trợ
  HOP_MOI: [700, 1150],   // hộp quà bí ẩn
  CHU_O: [250, 1000],     // chữ của Săn Chữ xuất hiện trong khoảng mét này
  XU_CACH: 2.3,           // khoảng cách giữa các đồng xu trong một hàng
  P_HANG_XU: 0.78,        // xác suất có hàng xu ở làn trống
  TAM_NAM_CHAM: 28,       // nam châm hút xu trong phạm vi (m)
  VAN_TG: 30,             // ván trượt dùng được 30 giây
  VAN_GIA_3: 300,         // giá 3 lượt ván
  TIM_GIA: 450,           // giá 1 tim
  HOI_SINH_TIM: [1, 2, 4, 8, 16], // số tim cần cho lần hồi sinh thứ 1, 2, 3...
  TIM_BAN_DAU: 2,
  VAN_BAN_DAU: 3,

  // ---------- Phần thưởng ----------
  HUY_CHUONG_M: [500, 1500, 3000],   // mốc huy chương đồng/bạc/vàng mỗi vùng
  HUY_CHUONG_XU: [100, 300, 800],
  SAN_CHU_XU: 600,                   // xong chữ trong ngày
  TRUM_XU: 1000,                     // hạ trùm lần đầu
  TRUM_XU_LAI: 250,                  // hạ lại trùm
  BO_NV_XU: [150, 260],              // xong một bộ 3 nhiệm vụ: 150 + 260 × số bộ đã xong (giới hạn 3000)
  HE_SO_MAX: 30,                     // hệ số điểm tối đa

  // ---------- Hiển thị ----------
  TAM_NHIN: 170,          // vẽ xa bao nhiêu mét
  SINH_TRUOC: 210,        // sinh vật cản trước mặt bao nhiêu mét
};

// Giá nâng cấp vật phẩm hỗ trợ cấp 1 → 10 (xu)
LP.GIA_NANG_CAP = [150, 300, 550, 900, 1400, 2000, 2800, 3800, 5000, 6500];

// Nội suy tuyến tính theo độ khó d (0 → 1)
LP.noiSuy = function (cap, d) { return cap[0] + (cap[1] - cap[0]) * Math.max(0, Math.min(1, d)); };
