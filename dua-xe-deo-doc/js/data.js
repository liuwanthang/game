/* =========================================================================
 * ĐUA XE ĐÈO DỐC — DỮ LIỆU & CÂN BẰNG
 * File này chỉ chứa số liệu, không có logic. Muốn chỉnh độ khó, tiền thưởng,
 * giá xe… thì sửa ở đây. Mọi file khác đọc từ biến toàn cục DX.
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});

  /* ---------------------------------------------------------------------
   * 1. KHỐI HẰNG SỐ CÂN BẰNG (chỉnh độ khó ở đây)
   * Đơn vị: khoảng cách = điểm ảnh thế giới (xe dài ~44), thời gian = giây.
   * Hiệu năng (perf) 1.0 = xe khởi đầu "Cúc Đỏ" chưa nâng cấp.
   * ------------------------------------------------------------------- */
  DX.CB = {
    // --- Đường cong độ khó ---
    EASY_STAGES: 3,             // 3 chặng đầu (~10 phút) là giai đoạn làm quen
    LAPS_EASY: 2,               // số vòng ở các chặng làm quen
    LAPS: 3,                    // số vòng các chặng còn lại
    AI_PERF_EASY: [0.80, 0.88], // hiệu năng AI chặng 1 → chặng 3 (yếu hơn xe bạn rõ rệt)
    AI_PERF_HARD: [1.08, 1.66], // chặng 4 → chặng 30: nhảy vọt ở chặng 4 rồi tăng dần
    AI_PERF_CURVE: 0.85,        // số mũ đường cong (<1: tăng nhanh ở đầu giai đoạn khó)
    AI_SKILL_EASY: 0.84,        // AI vào cua thận trọng (phanh sớm) ở giai đoạn dễ
    AI_SKILL_HARD: [0.95, 1.0], // giai đoạn khó: AI vào cua sát giới hạn
    AI_SPREAD: 0.07,            // chênh lệch hiệu năng giữa AI mạnh nhất và yếu nhất
    AI_NITRO: [0.15, 0.85],     // xác suất AI dùng nitro trên đoạn thẳng (chặng 1 → 30)
    AI_MISTAKE: [0.6, 0.12],    // mức "lái ẩu" của AI (chặng 1 → 30), 0 = hoàn hảo
    RUBBER_BEHIND: 0.035,       // AI bị bỏ xa được tăng tốc tối đa 3.5%
    RUBBER_AHEAD: 0.03,         // AI dẫn quá xa bị giảm tối đa 3%

    // Mức độ khó người chơi chọn (đổi trong Cài đặt bất cứ lúc nào)
    DIFF: {
      de:    { name: 'Dễ',    ai: 0.90, reward: 0.85, rubber: 1.6 },
      thuong:{ name: 'Thường',ai: 1.00, reward: 1.00, rubber: 1.0 },
      kho:   { name: 'Khó',   ai: 1.04, reward: 1.30, rubber: 0.0 },
    },

    // --- Vật lý xe ---
    STEER_MULT: 0.85,           // hệ số tốc độ bẻ lái chung (nhỏ hơn = rẽ chậm, dễ điều khiển hơn)
    DRAG: 0.18,                 // lực cản lăn (tỉ lệ/giây)
    BRAKE: 620,                 // gia tốc phanh
    REVERSE_MAX: 0.25,          // tốc độ lùi tối đa (tỉ lệ tốc độ tối đa)
    DRIFT_GRIP: 0.32,           // độ bám ngang khi drift (tỉ lệ)
    DRIFT_STEER: 1.2,           // tăng tốc độ bẻ lái khi drift
    DRIFT_DECEL: 0.12,          // drift làm giảm tốc (tỉ lệ/giây)
    DRIFT_NITRO: 0.55,          // nitro nhận được mỗi giây drift (giây nitro)
    SLIDE_NITRO: 0.12,          // nitro nhận thêm khi trượt ngang mạnh
    NITRO_TOP: 0.26,            // nitro tăng tốc độ tối đa 26%
    NITRO_ACC: 0.9,             // nitro tăng gia tốc 90%
    NITRO_START: 0.35,          // tỉ lệ bình nitro đầy sẵn khi xuất phát
    OFFROAD_GRIP: 0.75,         // độ bám ngoài đường
    WALL_MARGIN: 58,            // bề rộng vùng đệm ngoài lề tới rào chắn
    WALL_KEEP: 0.62,            // giữ lại bao nhiêu tốc độ khi đâm rào (thân xe nâng thêm)
    CAR_RADIUS: 17,             // bán kính va chạm xe
    BOOST_PAD: 170,             // tốc độ cộng thêm khi đi qua mũi tên tăng tốc
    STUCK_TIME: 3.0,            // kẹt quá lâu thì tự đưa xe về đường

    // --- Mặt đường đặc biệt ---
    HAZARD: {
      oil:  { grip: 0.18, top: 1.0,  spin: 1.8 }, // vũng dầu: trơn, xoay xe
      sand: { grip: 0.8,  top: 0.6,  spin: 0 },   // cát: chậm hẳn
      ice:  { grip: 0.22, top: 1.0,  spin: 0.6 }, // băng: trơn
      water:{ grip: 0.6,  top: 0.75, spin: 0.3 }, // vũng nước: chậm và hơi trơn
    },

    // --- Kinh tế ---
    REWARD_BASE: 1100,          // tiền thắng chặng 1
    REWARD_GROWTH: 1.12,        // mỗi chặng sau thưởng nhiều hơn 12%
    REWARD_POS: [1, 0.7, 0.5, 0.36, 0.26, 0.18, 0.12, 0.08], // theo thứ hạng 1 → 8
    FIRST_WIN_BONUS: 1.0,       // lần đầu về nhất được thêm 100% thưởng
    COIN_VALUE: 0.012,          // mỗi đồng xu trên đường = 1.2% thưởng thắng chặng
    CUP_BONUS: 4,               // thắng cả 6 chặng của một giải: thưởng thêm 4 lần thưởng chặng cuối
    TT_REWARD: [0.3, 0.5, 0.8], // đua tính giờ: thưởng lần đầu đạt Đồng/Bạc/Vàng (× thưởng chặng)
    TT_MEDAL: [1.16, 1.08, 1.0],// mốc thời gian Đồng/Bạc/Vàng so với thời gian chuẩn
    TT_REF_PERF: 1.04,          // thời gian chuẩn = xe AI có hiệu năng (AI chặng × hệ số này) chạy một mình

    // Nâng cấp: giá cấp l = BASE × GROWTH^l × (1 + TIER × thứ tự xe)
    UP_MAX: 10,
    UP_GROWTH: 1.40,
    UP_TIER: 0.42,
    // Sao cần để mở giải 2..5 (tối đa 90 sao)
    CUP_STARS: [0, 10, 26, 44, 62],
    CLEAN_WALL_HITS: 2,         // ★★★ = về nhất và đâm rào không quá số lần này
  };

  /* 2. CÁC BỘ PHẬN NÂNG CẤP (mỗi cấp cộng thêm phần trăm) */
  DX.PARTS = [
    { id: 'dc',    name: 'Động cơ',  icon: '⚙️', cost: 230, desc: 'Tốc độ tối đa +2.5%/cấp' },
    { id: 'hs',    name: 'Hộp số',   icon: '🔧', cost: 190, desc: 'Tăng tốc +5%/cấp' },
    { id: 'lop',   name: 'Lốp',      icon: '🛞', cost: 170, desc: 'Độ bám +4%, bẻ lái +1.5%/cấp' },
    { id: 'nitro', name: 'Nitro',    icon: '🔥', cost: 150, desc: 'Bình nitro +8%, nạp nhanh +5%/cấp' },
    { id: 'than',  name: 'Thân xe',  icon: '🛡️', cost: 120, desc: 'Ít mất tốc khi va chạm, đi đường xấu tốt hơn' },
  ];
  DX.PART_BONUS = { dc: 0.025, hs: 0.05, lop: 0.04, lopSteer: 0.015, nitro: 0.08, nitroFill: 0.05, than: 0.03 };

  /* 3. TÁM CHIẾC XE
   * top: tốc độ tối đa, acc: gia tốc, grip: độ bám ngang, steer: tốc độ bẻ lái (rad/s),
   * nitro: dung tích bình (giây), off: tốc độ giữ được ngoài đường, mass: khối lượng,
   * price: giá, cup: cần mở giải thứ mấy (0 = có sẵn) mới được mua. */
  DX.CARS = [
    { id: 'cuc',  name: 'Cúc Đỏ',          shape: 'hatch',  top: 400, acc: 250, grip: 6.0, steer: 2.70, nitro: 2.0, off: 0.55, mass: 1.00, price: 0,     cup: 0, color: '#e8453c' },
    { id: 'may',  name: 'Sedan Mây',       shape: 'sedan',  top: 425, acc: 265, grip: 6.0, steer: 2.60, nitro: 2.2, off: 0.55, mass: 1.10, price: 2500,  cup: 0, color: '#4f8fe8' },
    { id: 'trau', name: 'Bán Tải Trâu',    shape: 'pickup', top: 435, acc: 258, grip: 5.7, steer: 2.45, nitro: 2.4, off: 0.74, mass: 1.45, price: 6000,  cup: 1, color: '#7a8a3a' },
    { id: 'gio',  name: 'Coupe Gió',       shape: 'coupe',  top: 462, acc: 292, grip: 6.4, steer: 2.75, nitro: 2.4, off: 0.50, mass: 1.00, price: 12000, cup: 1, color: '#2bb5a0' },
    { id: 'bun',  name: 'Rally Bùn',       shape: 'rally',  top: 474, acc: 302, grip: 7.2, steer: 2.90, nitro: 2.6, off: 0.76, mass: 1.10, price: 22000, cup: 2, color: '#f2a33a' },
    { id: 'lua',  name: 'Thể Thao Lửa',    shape: 'sport',  top: 502, acc: 322, grip: 6.8, steer: 2.80, nitro: 2.8, off: 0.50, mass: 1.05, price: 38000, cup: 3, color: '#ff5a1f' },
    { id: 'sam',  name: 'Siêu Xe Sấm',     shape: 'super',  top: 532, acc: 346, grip: 7.0, steer: 2.85, nitro: 3.0, off: 0.50, mass: 1.10, price: 60000, cup: 3, color: '#ffd23f' },
    { id: 'rong', name: 'Huyền Thoại Rồng',shape: 'legend', top: 562, acc: 372, grip: 7.4, steer: 2.95, nitro: 3.4, off: 0.60, mass: 1.20, price: 95000, cup: 4, color: '#9b5cff' },
  ];
  // Màu sơn có thể đổi miễn phí trong garage
  DX.PAINTS = ['#e8453c', '#4f8fe8', '#2bb5a0', '#f2a33a', '#ffd23f', '#9b5cff', '#ff6fb5', '#f4f4f4', '#2a2a2a', '#7a8a3a'];

  /* 4. NĂM GIẢI ĐẤU (mỗi giải 6 chặng)
   * Thông số đường: width = nửa bề rộng mặt đường, len = chu vi trung bình,
   * twist = độ ngoằn ngoèo (0..1), grip = hệ số bám chung (tuyết trơn hơn),
   * hazard = loại mặt đường đặc biệt xuất hiện trên đường. */
  DX.CUPS = [
    { id: 'deo',   name: 'Giải Đèo Núi',   icon: '⛰️', desc: 'Đèo quanh co giữa rừng thông. Đường rộng, dễ làm quen.',
      theme: 'deo',   width: [96, 86],  len: [9000, 12500], twist: [0.15, 0.45], grip: 1.0,  hazard: null },
    { id: 'bien',  name: 'Giải Ven Biển',  icon: '🌊', desc: 'Đường ven biển nhiều cua gắt, có vũng nước sau mưa.',
      theme: 'bien',  width: [88, 80],  len: [11500, 14500], twist: [0.35, 0.6],  grip: 1.0,  hazard: 'water' },
    { id: 'pho',   name: 'Giải Phố Đêm',   icon: '🌃', desc: 'Phố đêm hẹp, vũng dầu trơn trượt dưới ánh đèn.',
      theme: 'pho',   width: [80, 74],  len: [12500, 15500], twist: [0.45, 0.7],  grip: 1.0,  hazard: 'oil' },
    { id: 'samac', name: 'Giải Đồi Cát',   icon: '🏜️', desc: 'Đồi cát nắng gắt, bãi cát lấn ra mặt đường.',
      theme: 'samac', width: [80, 72],  len: [13500, 16500],twist: [0.5, 0.78],  grip: 0.95, hazard: 'sand' },
    { id: 'tuyet', name: 'Giải Núi Tuyết', icon: '❄️', desc: 'Đèo tuyết trơn, mảng băng khắp nơi. Chặng cuối cực khó.',
      theme: 'tuyet', width: [78, 70],  len: [14500, 18000],twist: [0.6, 0.9],   grip: 0.86, hazard: 'ice' },
  ];

  // Tên chặng (6 chặng / giải)
  DX.STAGE_NAMES = [
    ['Dốc Thông Xanh', 'Cua Tay Áo', 'Thác Bạc', 'Đỉnh Mây Mù', 'Vực Đá Đỏ', 'Đèo Mã Phi'],
    ['Bãi Dừa', 'Mũi Hải Đăng', 'Ghềnh Đá', 'Cầu Cảng', 'Vịnh Gió', 'Đèo Hải Vân'],
    ['Phố Cổ', 'Chợ Đêm', 'Cầu Sắt', 'Bến Cảng Đêm', 'Đại Lộ Đèn Neon', 'Vòng Xoay Trung Tâm'],
    ['Đồi Cát Trắng', 'Đồi Cát Đỏ', 'Ốc Đảo', 'Hẻm Gió Cát', 'Lòng Hồ Cạn', 'Bão Cát Mũi Né'],
    ['Rừng Thông Tuyết', 'Hồ Đóng Băng', 'Thung Lũng Sương', 'Đèo Ô Quy Hồ', 'Đỉnh Fansipan', 'Vua Đèo Tuyết'],
  ];

  // Tên các tay đua AI
  DX.AI_NAMES = ['Tuấn Gió', 'Lan Tốc Độ', 'Hùng Phanh Muộn', 'Mai Drift', 'Bảo Nitro', 'Thảo Cua Gắt',
    'Dũng Đèo', 'Vy Sấm Sét', 'Khoa Bánh Xe', 'Ngọc Lốp Mòn', 'Phát Bốc Đầu', 'Trang Về Đích'];

  /* 5. GIAO DIỆN TỪNG VÙNG (màu nền, đồ trang trí) */
  DX.THEMES = {
    deo:   { bg: '#4f8a3c', bg2: '#5c9a46', runoff: '#8a9a62', wall: '#3a2a1e', road: '#55585c', line: '#f3e6a2', curb: '#d33', deco: ['pine', 'pine', 'tree', 'rock'], night: false },
    bien:  { bg: '#e6d39a', bg2: '#d9c486', runoff: '#efe0b0', wall: '#6b5a40', road: '#5a5d61', line: '#ffffff', curb: '#1f7ae0', deco: ['palm', 'palm', 'rock', 'hut'], night: false, sea: '#2f8fd0' },
    pho:   { bg: '#23262d', bg2: '#2b2f37', runoff: '#3a3e46', wall: '#e0b020', road: '#3c3f46', line: '#ffd23f', curb: '#e0b020', deco: ['house', 'house', 'lamp', 'tree'], night: true },
    samac: { bg: '#e0a95e', bg2: '#d39a50', runoff: '#ecc286', wall: '#7a4a24', road: '#6a625a', line: '#ffffff', curb: '#c0392b', deco: ['cactus', 'dune', 'rock', 'cactus'], night: false },
    tuyet: { bg: '#e8eef5', bg2: '#d6e1ec', runoff: '#c9d6e3', wall: '#4a5a70', road: '#5d6670', line: '#9fe0ff', curb: '#d33', deco: ['snowpine', 'snowpine', 'rock', 'snowman'], night: false, snow: true },
  };
})(typeof window !== 'undefined' ? window : globalThis);
