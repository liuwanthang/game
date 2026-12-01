/* =====================================================================
   NÔNG TRẠI ĐỒNG QUÊ — KHỐI HẰNG SỐ CÂN BẰNG
   ---------------------------------------------------------------------
   Mọi con số ảnh hưởng tới độ khó / tốc độ tiến trình nằm ở đây.
   Đơn vị thời gian: GIÂY thực (game chỉ chạy khi đang mở trang).

   Đường cong độ khó:
   - Giai đoạn dễ (EASY_TIME ≈ 10 phút đầu): không sâu bệnh, không quạ,
     không cáo, đơn hàng không hạn, trời hay mưa (tự tưới).
   - Sau đó "mức nguy hiểm" (hazard) tăng dần từ 0 → 1 trong RAMP_TIME:
     sâu bệnh, quạ, cáo, hạn hán, bão, đơn hàng có hạn chót ngắn dần.
   - Chi phí đất, vật nuôi, XP lên cấp tăng theo cấp số nhân.
   ===================================================================== */
window.NT = window.NT || {};

NT.BALANCE = {
  // ---- Khởi đầu ----
  START_COINS: 60,
  START_PLOTS: 6,            // số ô đất mở sẵn (tối đa 48)
  START_STORAGE: 50,         // sức chứa kho ban đầu
  START_ITEMS: { lua: 4, ngo: 2 },

  // ---- Thời gian trong game ----
  DAY_SECONDS: 240,          // 1 ngày trong game = 4 phút thực
  NIGHT_START: 0.78,         // phần trăm ngày bắt đầu đêm
  DAYS_PER_SEASON: 5,        // 4 mùa x 5 ngày = 80 phút / năm

  // ---- Đường cong độ khó ----
  EASY_TIME: 600,            // 10 phút đầu: rất dễ
  RAMP_TIME: 1500,           // sau 10 phút, nguy hiểm tăng đầy trong 25 phút
  LATE_LEVEL_FACTOR: 20,     // cấp càng cao sâu bệnh càng nhiều: x(1 + cấp/20)

  // ---- Đất & cây ----
  WET_TIME: 110,             // đất ướt giữ được bao lâu sau khi tưới
  WET_TIME_DROUGHT: 50,      // ...khi hạn hán
  OFF_SEASON_MULT: 0.5,      // cây trái mùa lớn chậm còn 50%
  CROP_YIELD: 2,             // thu hoạch 1 ô được 2 nông sản
  TREE_HARVESTS: 8,          // cây ăn trái cho thu hoạch 8 lần rồi thành gốc
  PLOT_COST_BASE: 25,        // giá ô đất thứ 7
  PLOT_COST_GROWTH: 1.15,    // mỗi ô sau đắt hơn 15%
  PLOTS_PER_LEVEL: 2,        // mỗi cấp được mở thêm tối đa 2 ô (6 + 2*cấp)
  MAX_PLOTS: 48,
  CLEAR_STUMP_COST: 20,

  // ---- Nguy hiểm ----
  PEST_RATE: 0.0011,         // xác suất/giây 1 ô cây bị sâu (khi hazard=1)
  PEST_KILL_TIME: 75,        // để sâu quá 75 giây thì cây héo chết
  PESTICIDE_COST: 4,         // tiền mỗi lần phun thuốc
  CROW_GRACE: 45,            // cây chín để quá 45 giây thì quạ có thể đến
  CROW_RATE: 0.006,          // xác suất/giây quạ ăn 1 ô chín (hazard=1)
  FOX_CHANCE: 0.55,          // xác suất có cáo mỗi đêm (hazard=1)
  WEATHER_EARLY: { nang: 0.45, mua: 0.55, han: 0, bao: 0 },
  WEATHER_LATE:  { nang: 0.42, mua: 0.18, han: 0.28, bao: 0.12 },
  STORM_DAMAGE: 0.18,        // bão phá hỏng ~18% cây đang trồng

  // ---- Kho ----
  STORAGE_STEP: 25,          // mỗi lần nâng kho +25 chỗ
  STORAGE_COST_BASE: 120,
  STORAGE_COST_GROWTH: 1.55,
  STORAGE_MAX_LEVEL: 14,

  // ---- Vật nuôi & máy ----
  PEN_START_CAP: 3,
  PEN_MAX_CAP: 6,
  PEN_UPGRADE_COST_MULT: 2.2, // giá nâng chuồng = giá chuồng x 2.2 x (lần nâng)
  ANIMAL_COST_GROWTH: 1.35,   // con thứ n đắt hơn 35%
  MACHINE_SLOTS_START: 2,
  MACHINE_SLOTS_MAX: 5,
  MACHINE_SLOT_COST: 0.8,     // giá mỗi ô hàng chờ = giá máy x 0.8 x (số lần nâng)

  // ---- Chợ & đơn hàng ----
  MARKET_SELL_MULT: 0.8,      // bán ở chợ = 80% giá gốc
  MARKET_BUY_FEED_MULT: 2.5,  // mua thức ăn ở chợ đắt gấp 2.5 lần
  ORDER_MULT_MIN: 1.35,       // tiền đơn hàng = giá gốc x 1.35..1.7
  ORDER_MULT_MAX: 1.7,
  ORDER_XP_MULT: 1.6,
  ORDER_SLOTS: [[1, 3], [5, 4], [10, 5], [16, 6]], // [cấp, số ô]
  ORDER_COOLDOWN: 25,         // sau khi giao/huỷ, 25 giây có đơn mới
  ORDER_DEADLINE_BASE: 420,   // hạn chót khi hazard vừa bật (giây)
  ORDER_DEADLINE_MIN: 210,    // hạn chót ngắn nhất khi hazard = 1
  ORDER_DEADLINE_PER_VALUE: 0.9, // cộng thêm giây theo giá trị đơn
  REP_START: 50,
  REP_ORDER_DONE: 2,
  REP_ORDER_FAIL: 6,
  REP_DISCARD: 2,

  // ---- Cấp độ ----
  MAX_LEVEL: 30,
  XP_BASE: 28,               // XP cần cho cấp L = XP_BASE * L^XP_EXP
  XP_EXP: 1.55,
  LEVEL_COIN_BONUS: 15,      // thưởng tiền khi lên cấp = 15 x cấp

  // ---- Tự động hoá ----
  AUTO_WATER_INTERVAL: 12,
  AUTO_SPRAY_INTERVAL: 10,
  WORKER_INTERVAL: 4,        // người làm thuê làm việc mỗi 4 giây
  COOK_INTERVAL: 6,

  // ---- Lưu ----
  SAVE_KEY: 'ntdq_save_v1',
  SETTINGS_KEY: 'ntdq_settings',
  AUTOSAVE_SECONDS: 10
};
