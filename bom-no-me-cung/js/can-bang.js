// =====================================================================
//  BOM NỔ MÊ CUNG — KHỐI HẰNG SỐ CÂN BẰNG
//  Mọi con số ảnh hưởng tới độ khó đều nằm ở đây để dễ chỉnh.
//  Đơn vị: khoảng cách tính bằng "ô", thời gian tính bằng giây.
// =====================================================================
var CB = {
  // ---------------- Người chơi ----------------
  TIM_CO_BAN: 3,            // số tim lúc mới chơi
  TIM_TOI_DA: 8,
  TOC_DO_CO_BAN: 3.3,       // ô/giây
  TOC_DO_MOI_BAC: 0.45,     // mỗi đôi giày / mỗi bậc nâng cấp tốc độ
  TOC_DO_TOI_DA: 6.0,
  BOM_CO_BAN: 1,            // số bom đặt cùng lúc
  BOM_TOI_DA: 8,
  TAM_NO_CO_BAN: 2,         // tầm nổ (số ô mỗi hướng)
  TAM_NO_TOI_DA: 8,
  BAT_TU_SAU_KHI_TRUNG: 2.2,// giây nhấp nháy không bị đau sau khi trúng đòn
  KHIEN_GIAY: 10,           // vật phẩm Khiên
  DONG_HO_GIAY: 6,          // vật phẩm Đồng hồ: quái đứng im
  NAM_CHAM_TAM: 3.2,        // vật phẩm Nam châm: hút xu/vật phẩm trong bán kính
  VA_CHAM_QUAI: 0.56,       // khoảng cách tâm-tâm thì bị quái chạm

  // ---------------- Bom & lửa ----------------
  BOM_HEN_GIO: 2.4,         // thời gian từ lúc đặt tới lúc nổ
  BOM_DIEU_KHIEN_TOI_DA: 12,// bom điều khiển tự nổ sau chừng này giây
  LUA_TON_TAI: 0.55,        // lửa cháy bao lâu
  BOM_TRUOT_TOC_DO: 7,      // tốc độ bom bị đá

  // ---------------- Luật "bom của bé có làm bé đau không" ----------------
  // Thế giới 1–2 (25% đầu game): bom của mình KHÔNG làm mình đau → dễ làm quen.
  // Từ thế giới thứ 3 trở đi: bom của mình có làm đau → độ khó tăng rõ.
  BOM_MINH_GAY_DAU_TU_THE_GIOI: 3,

  // Chế độ Dễ (bật trong Cài đặt, dành cho bé nhỏ hoặc khi bé thấy quá khó)
  CHE_DO_DE: { timThem: 2, bomMinhKhongDau: true, tocQuai: 0.8, mauTrum: 0.7 },

  // ---------------- Từng thế giới (8 thế giới × 8 màn, màn 8 là trùm) ----------------
  // soQuai: [màn 1, màn 7] (các màn giữa nội suy)
  // toc: hệ số nhân tốc độ quái
  // gach: mật độ thùng phá được (0..1)
  // vatPham: số vật phẩm giấu trong thùng; xuGiau: số túi xu giấu
  // chuan: thời gian chuẩn (giây) để được ⭐ thứ 3
  // ne: tỉ lệ quái biết tránh vùng bom nổ (0 = không quái nào, 1 = tất cả)
  // khoiDong: số giây quái đứng yên lúc vào màn
  THE_GIOI: [
    { soQuai: [2, 4], toc: 0.70, gach: 0.42, vatPham: 6, xuGiau: 7,  chuan: 75,  ne: 0.00, khoiDong: 2.0 },
    { soQuai: [3, 5], toc: 0.80, gach: 0.46, vatPham: 6, xuGiau: 7,  chuan: 85,  ne: 0.00, khoiDong: 1.8 },
    // ---- mốc khó: từ đây bom của bé làm bé đau, quái nhanh hơn, đông hơn ----
    { soQuai: [4, 6], toc: 0.92, gach: 0.52, vatPham: 6, xuGiau: 8,  chuan: 100, ne: 0.25, khoiDong: 1.2 },
    { soQuai: [5, 7], toc: 1.00, gach: 0.55, vatPham: 6, xuGiau: 8,  chuan: 110, ne: 0.35, khoiDong: 1.0 },
    { soQuai: [5, 8], toc: 1.06, gach: 0.56, vatPham: 7, xuGiau: 9,  chuan: 120, ne: 0.45, khoiDong: 1.0 },
    { soQuai: [6, 8], toc: 1.08, gach: 0.58, vatPham: 7, xuGiau: 9,  chuan: 130, ne: 0.55, khoiDong: 0.8 },
    { soQuai: [5, 8], toc: 1.08, gach: 0.58, vatPham: 7, xuGiau: 10, chuan: 140, ne: 0.65, khoiDong: 0.8 },
    { soQuai: [5, 8], toc: 1.10, gach: 0.60, vatPham: 8, xuGiau: 10, chuan: 150, ne: 0.75, khoiDong: 0.6 }
  ],

  // ---------------- 16 loại quái ----------------
  // toc: ô/giây (trước khi nhân hệ số thế giới); mau: số lần phải nổ trúng
  // tam: tầm phát hiện để đuổi theo/lao tới; cd: giây hồi kỹ năng (ném, dịch chuyển)
  QUAI: {
    chamXanh:   { toc: 1.10, mau: 1 },
    bongBay:    { toc: 1.40, mau: 1 },
    cuaCon:     { toc: 1.90, mau: 1 },
    suaHong:    { toc: 1.20, mau: 1 },
    namLun:     { toc: 1.60, mau: 1 },
    namNho:     { toc: 1.80, mau: 1 },   // nấm con tách ra từ Nấm Lùn (không tính vào 16 loại)
    ocSen:      { toc: 1.00, mau: 2, tam: 4 },
    ranCat:     { toc: 2.00, mau: 1, tam: 6 },
    boHung:     { toc: 1.50, mau: 1, tam: 5 },
    chimCanhCut:{ toc: 1.60, mau: 1, tam: 5 },
    nguoiTuyet: { toc: 1.10, mau: 3, tam: 6, cd: 4.0 },
    domLua:     { toc: 1.90, mau: 1 },
    nguoiDa:    { toc: 1.30, mau: 3, tam: 8 },
    keoDeo:     { toc: 1.70, mau: 1, cd: 4.5 },
    maKeo:      { toc: 1.25, mau: 1, tam: 6 },
    nguoiSaoHoa:{ toc: 1.50, mau: 2, tam: 5, cd: 5 },
    ufoTiHon:   { toc: 1.90, mau: 2, tam: 5 }
  },
  HE_SO_LAO: 1.9,           // quái biết "lao" chạy nhanh gấp chừng này lần khi thấy bé
  TOC_LAO_TOI_DA: 3.6,      // nhưng không nhanh hơn chừng này ô/giây (để bé kịp né)
  LAO_CANH_BAO: 0.45,       // quái đứng rung (có dấu !) chừng này giây trước khi lao
  BAT_TU_LUC_VAO: 3.0,      // giây bé không bị đau lúc mới vào màn
  KHOI_DONG_TOI_THIEU: 1.5, // quái đứng yên ít nhất chừng này giây lúc vào màn
  DAN_TOC: 3.6,             // tốc độ cục tuyết / đạn của quái

  // ---------------- 8 trùm (thứ tự theo thế giới) ----------------
  // mau: số lần phải nổ trúng; cd: giây hồi kỹ năng; toiDaLinh: số quái con tối đa
  TRUM: [
    { mau: 5,  toc: 1.20, cd: 7.0, toiDaLinh: 3 },
    { mau: 6,  toc: 1.50, cd: 5.0, toiDaLinh: 0 },
    { mau: 8,  toc: 1.20, cd: 6.0, toiDaLinh: 4 },
    { mau: 9,  toc: 1.60, cd: 5.0, toiDaLinh: 0 },
    { mau: 10, toc: 1.30, cd: 3.6, toiDaLinh: 3 },
    { mau: 12, toc: 1.55, cd: 4.0, toiDaLinh: 0 },
    { mau: 13, toc: 1.55, cd: 4.5, toiDaLinh: 4 },
    { mau: 16, toc: 1.75, cd: 3.8, toiDaLinh: 4 }
  ],
  TRUM_BAT_TU: 1.2,         // giây không bị trúng tiếp sau mỗi lần trúng
  TRUM_NOI_GIAN: 0.5,       // khi còn dưới 50% máu: hồi chiêu nhân 0.7, tốc độ nhân 1.2
  CANH_BAO_LUA: 1.3,        // giây cảnh báo trước khi rồng phun lửa

  // ---------------- Xu (tiền) ----------------
  XU: {
    quai: 2,          // mỗi quái bị hạ
    tuiXu: 3,         // túi xu giấu trong thùng
    tuiXuLon: 20,     // vật phẩm "Túi xu to"
    sao: 12,          // mỗi ⭐ mới đạt được
    quaManLanDau: 15, // thưởng qua màn lần đầu (+ 5 × số thế giới)
    trum: 60          // hạ trùm lần đầu
  },

  // ---------------- Cửa hàng: giá từng bậc nâng cấp vĩnh viễn ----------------
  CUA_HANG: {
    bom:   [120, 380, 800],    // +1 bom mỗi bậc
    tamNo: [120, 400, 850],    // +1 tầm nổ mỗi bậc
    tocDo: [90, 250, 550],     // +1 bậc tốc độ
    tim:   [200, 520, 950]     // +1 tim mỗi bậc
  },
  GIA_NHAN_VAT: { beBom: 0, meoCam: 150, thoHong: 300, echXanh: 500, gauNau: 750, robotBac: 1100 },

  // ---------------- Tỉ lệ vật phẩm trong thùng (trọng số) ----------------
  // Thế giới đầu nhiều vật phẩm cơ bản, về sau có thêm đồ hiếm.
  TRONG_SO_VAT_PHAM: {
    bomThem: 10, luaThem: 10, giay: 6, tim: 4, khien: 3, daBom: 3,
    xuyenGach: 2, dongHo: 2, bomDieuKhien: 2, namCham: 2, sieuLua: 1, tuiXuLon: 2
  },

  // ---------------- Đấu Bot / Đấu Đôi ----------------
  DAU: {
    tim: 3,
    thoiGian: 150,     // giây, hết giờ ai còn nhiều tim hơn thì thắng
    gach: 0.62,
    vatPham: 16,
    kichThuoc: [13, 11],
    xuThang: 25,       // thưởng xu khi bé thắng bot
    // phanXa: giây giữa 2 lần bot suy nghĩ; sai: xác suất bot quên kiểm tra đường thoát
    bot: {
      de:   { phanXa: 0.55, sai: 0.20, hamBom: 0.35 },
      vua:  { phanXa: 0.30, sai: 0.07, hamBom: 0.6 },
      kho:  { phanXa: 0.14, sai: 0.00, hamBom: 0.9 }
    }
  }
};
