/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — data.js
 * Dữ liệu game: KHỐI CÂN BẰNG (đầu file), món ăn, trạm nấu, quán,
 * khách, nâng cấp, trang trí, phụ bếp, nhiệm vụ.
 * File này KHÔNG đụng tới DOM nên chạy được cả trong Node (để test).
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = (G.QP = G.QP || {});

  /* ===================================================================
   * 1. KHỐI HẰNG SỐ CÂN BẰNG — chỉnh độ khó ở đây
   * -------------------------------------------------------------------
   * Mỗi ca có "độ khó" d từ 0 (rất dễ) tới 1 (rất khó), tính bởi
   * QP.difficulty(). Các thông số bên dưới được nội suy theo d.
   * =================================================================== */
  const BALANCE = {
    TOTAL_SHIFTS: 60,        // 5 quán × 12 ca
    SHIFTS_PER_LOC: 12,
    EASY_SHIFTS: 5,          // 5 ca đầu (~10–12 phút) rất dễ để làm quen
    EASY_MAX_D: 0.12,        // độ khó tối đa trong giai đoạn dễ
    HARD_START_D: 0.42,      // ca thứ 6 nhảy lên mức này → thấy khó hơn rõ rệt
    CURVE_POWER: 0.85,       // độ cong của đường độ khó sau giai đoạn dễ
    LOC_RELIEF: 0.08,        // đầu mỗi quán mới dễ thở hơn một chút
    BOSS_BUMP: 0.07,         // ca 12 của mỗi quán (ca "trùm") khó hơn

    // Thời lượng ca (giây): [ca dễ nhất, ca khó nhất]
    SHIFT_TIME: [95, 165],
    // Thời gian chờ tối đa của khách (giây, đầy 5 tim) theo độ khó
    PATIENCE: [48, 15],
    // Khoảng cách giữa 2 khách (giây) [min, max] khi d=0 và khi d=1
    SPAWN_GAP_EASY: [8, 11],
    SPAWN_GAP_HARD: [2.4, 3.6],
    // Số món tối đa trong 1 lần gọi theo mốc độ khó
    ITEMS_MAX_AT: [[0, 1], [0.08, 2], [0.5, 3]],

    PATIENCE_REFILL: 0.15,   // mỗi món mang tới, khách hồi lại 15% kiên nhẫn
    TIP_RATE: 0.6,           // tiền boa tối đa = 60% hoá đơn × hệ số khách
    COMBO_WINDOW: 4.5,       // phục vụ xong khách kế tiếp trong 4.5s → combo
    COMBO_BONUS: 3,          // tiền thưởng combo = 3 × combo × (quán+1)
    WALK_TIME: 1.5,          // giây để khách đi từ cửa tới quầy

    START_SLOTS: 2,          // mỗi trạm có 2 chỗ, nâng cấp lên 3
    FAST1: 0.82,             // "Nấu nhanh": thời gian nấu × 0.82
    FAST2: 0.66,             // "Siêu tốc": thời gian nấu × 0.66
    WARM_MULT: 1.7,          // "Giữ ấm": thời gian trước khi cháy × 1.7
    HELPER_BA_MULT: 2.2,     // Bác Ba canh bếp: thời gian cháy × 2.2

    // Mục tiêu tiền của ca = tiền trung bình của "người chơi giỏi" ảo × tỉ lệ
    // (xem QP.shiftTargets trong logic.js). Phản xạ càng nhỏ → mục tiêu càng cao.
    CAL_REACTION: 0.65,      // giây giữa 2 lần chạm của người chơi ảo
    CAL_RUNS: 6,             // số lần chơi thử để lấy trung bình
    STAR_RATIO_EASY: [0.3, 0.5, 0.7],   // 5 ca đầu: dễ lấy sao
    STAR_RATIO: [0.55, 0.75, 0.92],     // từ ca 6: 3★ cần chơi gần như người giỏi

    // Số sao cần có để mở từng quán (cùng với việc qua ca 12 quán trước)
    STAR_GATE: [0, 22, 50, 80, 110],

    ENDLESS_LIVES: 5,        // Vô tận: để 5 khách bỏ về là hết
    ENDLESS_RAMP: 240,       // Vô tận: sau 240 giây đạt độ khó tối đa
    ENDLESS_COIN_RATE: 0.5,  // Vô tận: nhận 50% số tiền kiếm được
    ENDLESS_OVERDRIVE: 300,  // Vô tận: sau mốc tối đa, khoảng cách khách và kiên nhẫn giảm dần theo thời gian (300s)…
    ENDLESS_MIN_GAP: 0.4,    // …nhưng không dưới 40%
    ENDLESS_MAX_EARN: 5000,  // Vô tận: nhận tối đa 5.000 xu mỗi lượt

    HELPER_TI_TICK: 1.1,     // Phụ bếp Tí: cứ 1.1s bắt đầu nấu 1 món còn thiếu
    HELPER_MAI_TICK: 2.4,    // Chị Mai: cứ 2.4s mang 1 đồ uống có sẵn cho khách
    HELPER_CUN_DELAY: 0.8,   // Cún Vàng: dọn đồ cháy sau 0.8s

    HINT_IDLE: 2.5,          // giây không thao tác thì hiện bàn tay gợi ý
  };
  QP.BALANCE = BALANCE;

  /* Đường độ khó: g = số thứ tự ca toàn game (0..59), i = ca trong quán (0..11) */
  QP.difficulty = function (g) {
    const B = BALANCE;
    const i = g % B.SHIFTS_PER_LOC;
    if (g < B.EASY_SHIFTS) return (B.EASY_MAX_D * g) / (B.EASY_SHIFTS - 1);
    const p = (g - B.EASY_SHIFTS) / (B.TOTAL_SHIFTS - 1 - B.EASY_SHIFTS);
    let d = B.HARD_START_D + (1 - B.HARD_START_D) * Math.pow(p, B.CURVE_POWER);
    if (g >= B.SHIFTS_PER_LOC) d -= B.LOC_RELIEF * (1 - i / (B.SHIFTS_PER_LOC - 1));
    if (i === B.SHIFTS_PER_LOC - 1) d += B.BOSS_BUMP;
    return Math.max(0, Math.min(1, d));
  };

  /* ===================================================================
   * 2. TOPPING (đồ thêm vào món)
   * =================================================================== */
  QP.TOPPINGS = {
    bo:      { name: 'Thịt bò' },
    ga:      { name: 'Thịt gà' },
    hanh:    { name: 'Hành lá' },
    pate:    { name: 'Pa tê' },
    trung:   { name: 'Trứng ốp' },
    dauxanh: { name: 'Đậu xanh' },
    thach:   { name: 'Thạch' },
    cotdua:  { name: 'Nước cốt dừa' },
    tom:     { name: 'Tôm' },
    xaxiu:   { name: 'Xá xíu' },
    rau:     { name: 'Rau thơm' },
    trungop: { name: 'Trứng ốp' },
    bi:      { name: 'Bì' },
    xoai:    { name: 'Xoài' },
    boa:     { name: 'Bơ' },
    dau:     { name: 'Dâu' },
  };

  /* ===================================================================
   * 3. TRẠM NẤU — chạm trạm để nấu phần "nền", rồi chạm topping để thêm
   * cook: giây nấu, burn: giây sau khi chín sẽ cháy (0 = không cháy)
   * =================================================================== */
  QP.STATIONS = {
    pho:    { name: 'Nồi phở',        cook: 3.0, burn: 0,   tops: ['bo', 'ga', 'hanh'] },
    banhmi: { name: 'Lò bánh mì',     cook: 3.2, burn: 5.5, tops: ['pate', 'trung'] },
    caphe:  { name: 'Phin cà phê',    cook: 2.6, burn: 0,   tops: [] },
    che:    { name: 'Tủ chè',         cook: 2.2, burn: 0,   tops: ['dauxanh', 'thach', 'cotdua'] },
    xeo:    { name: 'Chảo bánh xèo',  cook: 3.8, burn: 5.0, tops: ['tom'] },
    mia:    { name: 'Máy ép mía',     cook: 2.0, burn: 0,   tops: [] },
    mi:     { name: 'Nồi mì Quảng',   cook: 3.0, burn: 0,   tops: ['tom', 'xaxiu', 'rau'] },
    bao:    { name: 'Xửng bánh bao',  cook: 4.2, burn: 0,   tops: [] },
    suon:   { name: 'Bếp nướng sườn', cook: 4.0, burn: 4.5, tops: ['trungop', 'bi'] },
    sinhto: { name: 'Máy xay sinh tố', cook: 2.5, burn: 0,  tops: ['xoai', 'boa', 'dau'] },
  };

  /* Nguồn có sẵn: chạm là mang thẳng cho khách (đồ uống, tráng miệng) */
  QP.SOURCES = {
    trada:    { name: 'Trà đá' },
    trachanh: { name: 'Trà chanh' },
    flan:     { name: 'Bánh flan' },
  };

  /* ===================================================================
   * 4. 25 MÓN ĂN — base: trạm nấu hoặc nguồn, tops: topping cần có
   * price: giá bán (xu)
   * =================================================================== */
  QP.DISHES = {
    trada:        { name: 'Trà đá',             base: 'trada',    tops: [],                           price: 6 },
    pho_bo:       { name: 'Phở bò',             base: 'pho',      tops: ['bo'],                       price: 15 },
    pho_ga:       { name: 'Phở gà',             base: 'pho',      tops: ['ga'],                       price: 15 },
    pho_bh:       { name: 'Phở bò hành',        base: 'pho',      tops: ['bo', 'hanh'],               price: 21 },
    pho_gh:       { name: 'Phở gà hành',        base: 'pho',      tops: ['ga', 'hanh'],               price: 21 },
    bm_pate:      { name: 'Bánh mì pa tê',      base: 'banhmi',   tops: ['pate'],                     price: 13 },
    bm_trung:     { name: 'Bánh mì trứng',      base: 'banhmi',   tops: ['trung'],                    price: 13 },
    bm_tc:        { name: 'Bánh mì thập cẩm',   base: 'banhmi',   tops: ['pate', 'trung'],            price: 20 },
    caphe:        { name: 'Cà phê sữa đá',      base: 'caphe',    tops: [],                           price: 11 },
    che_dx:       { name: 'Chè đậu xanh',       base: 'che',      tops: ['dauxanh'],                  price: 13 },
    che_thach:    { name: 'Chè thạch dừa',      base: 'che',      tops: ['thach', 'cotdua'],          price: 19 },
    che_tc:       { name: 'Chè thập cẩm',       base: 'che',      tops: ['dauxanh', 'thach', 'cotdua'], price: 26 },
    xeo_tom:      { name: 'Bánh xèo tôm',       base: 'xeo',      tops: ['tom'],                      price: 22 },
    nuocmia:      { name: 'Nước mía',           base: 'mia',      tops: [],                           price: 9 },
    mi_quang:     { name: 'Mì Quảng',           base: 'mi',       tops: ['tom', 'rau'],               price: 24 },
    cao_lau:      { name: 'Cao lầu',            base: 'mi',       tops: ['xaxiu', 'rau'],             price: 24 },
    banhbao:      { name: 'Bánh bao',           base: 'bao',      tops: [],                           price: 15 },
    trachanh:     { name: 'Trà chanh',          base: 'trachanh', tops: [],                           price: 8 },
    comtam_suon:  { name: 'Cơm tấm sườn',       base: 'suon',     tops: [],                           price: 20 },
    comtam_trung: { name: 'Cơm tấm sườn trứng', base: 'suon',     tops: ['trungop'],                  price: 27 },
    comtam_db:    { name: 'Cơm tấm đặc biệt',   base: 'suon',     tops: ['trungop', 'bi'],            price: 34 },
    st_xoai:      { name: 'Sinh tố xoài',       base: 'sinhto',   tops: ['xoai'],                     price: 16 },
    st_bo:        { name: 'Sinh tố bơ',         base: 'sinhto',   tops: ['boa'],                      price: 16 },
    st_dau:       { name: 'Sinh tố dâu',        base: 'sinhto',   tops: ['dau'],                      price: 16 },
    flan:         { name: 'Bánh flan',          base: 'flan',     tops: [],                           price: 12 },
  };

  /* ===================================================================
   * 5. 5 QUÁN — mỗi quán 12 ca. menu: món được mở ở ca thứ "from" (0..11)
   * seats: số chỗ khách đứng ở quầy
   * =================================================================== */
  QP.LOCATIONS = [
    {
      id: 'ganh', name: 'Gánh Hàng Rong', sub: 'Góc phố Bờ Hồ, Hà Nội',
      theme: 'ganh', seats: 3,
      stations: ['pho'], sources: ['trada'],
      menu: [['pho_bo', 0], ['trada', 1], ['pho_ga', 2], ['pho_bh', 5], ['pho_gh', 8]],
    },
    {
      id: 'phoco', name: 'Quán Phố Cổ', sub: 'Hàng Bạc, Hà Nội',
      theme: 'phoco', seats: 4,
      stations: ['pho', 'banhmi', 'caphe'], sources: ['trada'],
      menu: [['pho_bo', 0], ['bm_pate', 0], ['trada', 0], ['caphe', 1], ['bm_trung', 3],
             ['pho_ga', 4], ['bm_tc', 6], ['pho_bh', 8]],
    },
    {
      id: 'benthanh', name: 'Sạp Chợ Bến Thành', sub: 'Quận 1, Sài Gòn',
      theme: 'benthanh', seats: 4,
      stations: ['banhmi', 'che', 'xeo', 'mia'], sources: [],
      menu: [['bm_pate', 0], ['che_dx', 0], ['nuocmia', 0], ['xeo_tom', 1], ['bm_trung', 2],
             ['che_thach', 4], ['bm_tc', 6], ['che_tc', 8]],
    },
    {
      id: 'hoian', name: 'Quán Đèn Lồng Hội An', sub: 'Phố cổ Hội An',
      theme: 'hoian', seats: 5,
      stations: ['mi', 'bao', 'che', 'caphe'], sources: ['trachanh'],
      menu: [['mi_quang', 0], ['trachanh', 0], ['banhbao', 1], ['cao_lau', 2], ['caphe', 3],
             ['che_dx', 5], ['che_thach', 7], ['che_tc', 9]],
    },
    {
      id: 'saigon', name: 'Nhà Hàng Sân Thượng', sub: 'Sài Gòn về đêm',
      theme: 'saigon', seats: 5,
      stations: ['suon', 'sinhto', 'pho', 'caphe'], sources: ['flan', 'trachanh'],
      menu: [['comtam_suon', 0], ['flan', 0], ['st_xoai', 0], ['comtam_trung', 1], ['st_bo', 3],
             ['trachanh', 4], ['comtam_db', 5], ['st_dau', 6], ['pho_bo', 8], ['pho_bh', 9], ['caphe', 10]],
    },
  ];

  /* ===================================================================
   * 6. 8 KIỂU KHÁCH
   * pat: hệ số kiên nhẫn, tip: hệ số tiền boa, items: cộng/trừ số món,
   * speed: tốc độ đi, from: [quán, ca] bắt đầu xuất hiện, w: tỉ lệ gặp
   * =================================================================== */
  QP.CUSTOMERS = {
    normal:  { name: 'Anh khách quen',    pat: 1.0,  tip: 1.0, items: 0,  speed: 1.0, from: [0, 0], w: 5 },
    granny:  { name: 'Bà cụ hiền lành',   pat: 1.35, tip: 1.5, items: -1, speed: 0.65, from: [0, 0], w: 2 },
    student: { name: 'Cậu học sinh',      pat: 0.78, tip: 0.6, items: -1, speed: 1.3, from: [0, 3], w: 3 },
    worker:  { name: 'Chú công nhân',     pat: 1.0,  tip: 0.9, items: 1,  speed: 0.9, from: [0, 6], w: 2 },
    office:  { name: 'Chị văn phòng',     pat: 0.85, tip: 1.3, items: 0,  speed: 1.1, from: [1, 0], w: 3 },
    tourist: { name: 'Khách du lịch',     pat: 1.1,  tip: 2.0, items: 1,  speed: 0.9, from: [2, 0], w: 2 },
    shipper: { name: 'Anh giao hàng',     pat: 0.7,  tip: 1.2, items: 1,  speed: 1.4, from: [2, 4], w: 2 },
    critic:  { name: 'Vua Đầu Bếp',       pat: 0.65, tip: 3.0, items: 9,  speed: 0.8, from: [3, 0], w: 0.6 },
  };

  /* ===================================================================
   * 7. NÂNG CẤP BẾP (dùng chung cho mọi quán)
   * =================================================================== */
  const STATION_PRICE = { pho: 1, banhmi: 2, caphe: 2, che: 3.2, xeo: 3.2, mia: 3, mi: 5, bao: 5, suon: 8, sinhto: 8 };
  QP.UPGRADES = [];
  for (const sid of Object.keys(QP.STATIONS)) {
    const k = STATION_PRICE[sid];
    QP.UPGRADES.push({ id: sid + '_slot', station: sid, kind: 'slot', name: 'Thêm chỗ nấu', desc: 'Nấu cùng lúc 3 phần thay vì 2', cost: Math.round(260 * k) });
    QP.UPGRADES.push({ id: sid + '_fast1', station: sid, kind: 'fast1', name: 'Nấu nhanh', desc: 'Món chín nhanh hơn 18%', cost: Math.round(380 * k) });
    QP.UPGRADES.push({ id: sid + '_fast2', station: sid, kind: 'fast2', name: 'Siêu tốc', desc: 'Món chín nhanh hơn 34%', cost: Math.round(900 * k), need: sid + '_fast1' });
    if (QP.STATIONS[sid].burn) {
      QP.UPGRADES.push({ id: sid + '_warm', station: sid, kind: 'warm', name: 'Giữ ấm', desc: 'Món chín lâu cháy hơn 70%', cost: Math.round(330 * k) });
    }
  }

  /* ===================================================================
   * 8. TRANG TRÍ — mỗi quán 3 món. pat: +% kiên nhẫn, tip: +% tiền boa
   * kind: kiểu hình vẽ (lantern, plant, painting, fan, flowers, lights...)
   * =================================================================== */
  QP.DECOS = [
    { id: 'd0a', loc: 0, kind: 'stool',    name: 'Ghế nhựa đỏ',      pat: 0.08, tip: 0,    cost: 180 },
    { id: 'd0b', loc: 0, kind: 'radio',    name: 'Đài radio cũ',     pat: 0.05, tip: 0.08, cost: 320 },
    { id: 'd0c', loc: 0, kind: 'plant',    name: 'Chậu cây xanh',    pat: 0.07, tip: 0.05, cost: 450 },
    { id: 'd1a', loc: 1, kind: 'lantern',  name: 'Đèn lồng đỏ',      pat: 0.06, tip: 0.08, cost: 600 },
    { id: 'd1b', loc: 1, kind: 'painting', name: 'Tranh Đông Hồ',    pat: 0.08, tip: 0.05, cost: 850 },
    { id: 'd1c', loc: 1, kind: 'fan',      name: 'Quạt trần',        pat: 0.1,  tip: 0,    cost: 1100 },
    { id: 'd2a', loc: 2, kind: 'flowers',  name: 'Lẵng hoa tươi',    pat: 0.07, tip: 0.06, cost: 1300 },
    { id: 'd2b', loc: 2, kind: 'awning',   name: 'Mái che sọc',      pat: 0.09, tip: 0.04, cost: 1600 },
    { id: 'd2c', loc: 2, kind: 'cat',      name: 'Mèo thần tài',     pat: 0.03, tip: 0.15, cost: 2000 },
    { id: 'd3a', loc: 3, kind: 'lantern',  name: 'Dây đèn lồng',     pat: 0.07, tip: 0.08, cost: 2400 },
    { id: 'd3b', loc: 3, kind: 'plant',    name: 'Giàn hoa giấy',    pat: 0.09, tip: 0.05, cost: 2800 },
    { id: 'd3c', loc: 3, kind: 'painting', name: 'Tranh phố Hội',    pat: 0.06, tip: 0.1,  cost: 3300 },
    { id: 'd4a', loc: 4, kind: 'lights',   name: 'Dây đèn lấp lánh', pat: 0.08, tip: 0.08, cost: 3800 },
    { id: 'd4b', loc: 4, kind: 'flowers',  name: 'Bình hoa sen',     pat: 0.08, tip: 0.06, cost: 4400 },
    { id: 'd4c', loc: 4, kind: 'piano',    name: 'Đàn piano',        pat: 0.1,  tip: 0.12, cost: 5200 },
  ];

  /* ===================================================================
   * 9. PHỤ BẾP TỰ ĐỘNG — mở khoá dần theo quán
   * =================================================================== */
  QP.HELPERS = [
    { id: 'cun', name: 'Cún Vàng',     loc: 1, cost: 500,  desc: 'Tự dọn món bị cháy vào thùng rác' },
    { id: 'ti',  name: 'Phụ bếp Tí',   loc: 2, cost: 1800, desc: 'Tự bắt đầu nấu phần nền khách đang cần' },
    { id: 'mai', name: 'Chị Mai',      loc: 3, cost: 3200, desc: 'Tự mang đồ uống, tráng miệng có sẵn cho khách' },
    { id: 'ba',  name: 'Bác Ba',       loc: 4, cost: 4500, desc: 'Canh bếp: món nướng lâu cháy gấp đôi' },
  ];

  /* ===================================================================
   * 10. 30 NHIỆM VỤ — stat: chỉ số theo dõi, n: mốc, reward: xu thưởng
   * =================================================================== */
  QP.QUESTS = [
    { id: 'q1',  text: 'Phục vụ 10 khách',            stat: 'served',   n: 10,    reward: 50 },
    { id: 'q2',  text: 'Phục vụ 50 khách',            stat: 'served',   n: 50,    reward: 150 },
    { id: 'q3',  text: 'Phục vụ 150 khách',           stat: 'served',   n: 150,   reward: 400 },
    { id: 'q4',  text: 'Phục vụ 400 khách',           stat: 'served',   n: 400,   reward: 900 },
    { id: 'q5',  text: 'Phục vụ 1000 khách',          stat: 'served',   n: 1000,  reward: 2500 },
    { id: 'q6',  text: 'Kiếm tổng 1.000 xu',          stat: 'earned',   n: 1000,  reward: 100 },
    { id: 'q7',  text: 'Kiếm tổng 10.000 xu',         stat: 'earned',   n: 10000, reward: 600 },
    { id: 'q8',  text: 'Kiếm tổng 50.000 xu',         stat: 'earned',   n: 50000, reward: 2000 },
    { id: 'q9',  text: 'Đạt 10 sao',                  stat: 'stars',    n: 10,    reward: 150 },
    { id: 'q10', text: 'Đạt 40 sao',                  stat: 'stars',    n: 40,    reward: 500 },
    { id: 'q11', text: 'Đạt 90 sao',                  stat: 'stars',    n: 90,    reward: 1500 },
    { id: 'q12', text: 'Đạt 150 sao',                 stat: 'stars',    n: 150,   reward: 4000 },
    { id: 'q13', text: 'Combo 3 khách liền',          stat: 'maxCombo', n: 3,     reward: 80 },
    { id: 'q14', text: 'Combo 6 khách liền',          stat: 'maxCombo', n: 6,     reward: 300 },
    { id: 'q15', text: 'Combo 10 khách liền',         stat: 'maxCombo', n: 10,    reward: 1200 },
    { id: 'q16', text: 'Ca hoàn hảo (không ai bỏ về)', stat: 'perfect', n: 1,     reward: 120 },
    { id: 'q17', text: '10 ca hoàn hảo',              stat: 'perfect',  n: 10,    reward: 800 },
    { id: 'q18', text: 'Mua 3 nâng cấp bếp',          stat: 'upgrades', n: 3,     reward: 150 },
    { id: 'q19', text: 'Mua 12 nâng cấp bếp',         stat: 'upgrades', n: 12,    reward: 900 },
    { id: 'q20', text: 'Mua 6 món trang trí',         stat: 'decos',    n: 6,     reward: 700 },
    { id: 'q21', text: 'Thuê 2 phụ bếp',              stat: 'helpers',  n: 2,     reward: 900 },
    { id: 'q22', text: 'Bán 100 bát phở',             stat: 'pho',      n: 100,   reward: 500 },
    { id: 'q23', text: 'Bán 60 ổ bánh mì',            stat: 'banhmi',   n: 60,    reward: 500 },
    { id: 'q24', text: 'Bán 60 cốc chè',              stat: 'che',      n: 60,    reward: 700 },
    { id: 'q25', text: 'Bán 50 đĩa cơm tấm',          stat: 'suon',     n: 50,    reward: 1200 },
    { id: 'q26', text: 'Làm vui lòng 5 Vua Đầu Bếp',  stat: 'critic',   n: 5,     reward: 1500 },
    { id: 'q27', text: 'Mở Quán Phố Cổ',              stat: 'locs',     n: 2,     reward: 200 },
    { id: 'q28', text: 'Mở Sạp Chợ Bến Thành',        stat: 'locs',     n: 3,     reward: 600 },
    { id: 'q29', text: 'Mở Quán Đèn Lồng Hội An',     stat: 'locs',     n: 4,     reward: 1200 },
    { id: 'q30', text: 'Vô tận: phục vụ 40 khách 1 lần', stat: 'endlessBest', n: 40, reward: 2000 },
  ];
})(typeof window !== 'undefined' ? window : globalThis);
