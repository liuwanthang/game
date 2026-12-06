/* =====================================================================
   NGƯ ÔNG SÔNG NƯỚC — DỮ LIỆU GAME
   ---------------------------------------------------------------------
   File này gồm 2 phần:
   1) BAL  : KHỐI HẰNG SỐ CÂN BẰNG (độ khó, tốc độ, kinh tế). Muốn chỉnh
             game dễ/khó hơn thì sửa ở đây trước.
   2) Nội dung: vùng câu, 66 loài cá, cần câu, mồi, phương tiện, phụ kiện,
             nhiệm vụ.
   Tất cả gắn vào biến toàn cục NGO (dùng chung cho các file khác).
   ===================================================================== */
var NGO = (typeof globalThis !== 'undefined' ? globalThis : window).NGO = {};

/* ---------------------------------------------------------------------
   1) KHỐI HẰNG SỐ CÂN BẰNG
   Ghi chú: "lực cá" (power) chia cho "độ bền dây" (strength của cần)
   ra tỉ lệ r. r càng lớn thì cá càng khó kéo:
     r ≤ 0.6  : rất dễ (10 phút đầu ở Bến Sông Quê)
     r ≈ 1.0  : khó vừa, phải nhả dây đúng lúc
     r ≥ 1.4  : rất khó, gần như phải nâng cấp cần mới kéo được
   --------------------------------------------------------------------- */
NGO.BAL = {
  // ---- Thả câu ----
  CAST_CHARGE_SPEED: 0.9,     // tốc độ thanh lực ném chạy qua lại (vòng/giây)
  CAST_MIN_DIST: 0.18,        // ném yếu nhất = 18% chiều ngang mặt nước
  CAST_MAX_DIST: 0.95,        // ném mạnh nhất = 95% chiều ngang mặt nước
  SINK_TIME_TO_BOTTOM: 3.2,   // số giây để lưỡi câu chìm tới đáy (mọi vùng)

  // ---- Cá cắn câu ----
  FISH_PER_ZONE: 8,           // số cá bơi cùng lúc trong nước
  ATTRACT_RADIUS: 0.3,        // bán kính cá nhìn thấy mồi (tỉ lệ khung nước)
  NIBBLE_MIN: 1, NIBBLE_MAX: 3,     // số lần cá "rỉa mồi" trước khi cắn thật
  NIBBLE_GAP: [0.6, 1.4],     // khoảng cách giữa các lần rỉa (giây)
  BITE_WINDOW_BASE: 0.8,      // thời gian (giây) để bấm "Giật!" khi cá cắn thật
  BITE_WINDOW_ZONE_CUT: 0.06, // mỗi vùng xa hơn, thời gian bấm giảm 6%
  BITE_WINDOW_RARE_CUT: 0.07, // mỗi bậc hiếm, thời gian bấm giảm 7%
  BITE_WINDOW_EASY_BONUS: 0.8,// cộng thêm cho cá vùng 1 (dễ làm quen)
  RARE_SPAWN_MULT: 1,         // nhân tỉ lệ ra cá hiếm (bùa may mắn tăng thêm)
  RARITY_WEIGHT: { 1: 60, 2: 28, 3: 10, 4: 3 }, // trọng số xuất hiện theo độ hiếm
  LEGEND_CHANCE: 0.12,        // xác suất mỗi lượt sinh cá là cá huyền thoại (khi đủ điều kiện)

  // ---- Kéo cá (thanh căng dây) ----
  // Khi giữ nút, căng dây tiến dần tới mức: HOLD_BASE + HOLD_PER_R × r × (hệ số pha).
  // Mức này > 100 nghĩa là giữ mãi sẽ đứt dây, phải thả nút đúng lúc.
  HOLD_BASE: 20,
  HOLD_PER_R: 85,
  TENSION_RESPONSE: 0.8,      // căng dây đuổi theo mức trên nhanh cỡ nào (càng lớn càng gắt)
  TENSION_DROP: 60,           // căng dây giảm mỗi giây khi thả nút
  TENSION_SNAP: 100,          // vượt mức này thì đứt dây (chỉ mất cá, không mất đồ)
  DART_KICK: 28,              // cú giật bất ngờ của cá khỏe (cộng thẳng vào căng dây)
  RUN_SPEED: 2.6,             // tốc độ cá kéo dây chạy ra (m/giây × r) khi thả nút
  REEL_THRASH_PENALTY: 0.65,  // khi cá vùng vẫy, tốc độ cuốn dây giảm 65%
  SLACK_ESCAPE_TIME: 4.0,     // dây chùng quá lâu (giây) thì cá tuột lưỡi
  STAMINA_BASE: 4,            // sức bền cá (giây kéo căng) = BASE + power × PER_POWER
  STAMINA_PER_POWER: 0.09,
  STAMINA_DRAIN_RUN: 0.35,    // cá mất sức khi đang kéo dây chạy ra
  THRASH_MIN: 0.8, THRASH_MAX: 2.0,   // thời gian một đợt vùng vẫy (giây)
  CALM_MIN: 1.2, CALM_MAX: 3.2,       // thời gian một đợt bơi êm (giây)
  PHASE_MULT: { calm: 0.45, thrash: 1.0, tired: 0.15 },

  // ---- Thời gian, thời tiết ----
  DAY_LENGTH_SEC: 480,        // 1 ngày trong game = 8 phút thật
  WEATHER_WEIGHT: { sun: 44, cloud: 26, rain: 20, storm: 10 },

  // ---- Kinh tế ----
  SIZE_PRICE_MIN: 0.6,        // cá nhỏ nhất bán 60% giá gốc
  SIZE_PRICE_MAX: 1.4,        // cá to nhất bán 140% giá gốc
  FIRST_CATCH_BONUS: 2,       // lần đầu câu được loài mới: thưởng thêm 2 × giá
  RECORD_FRAC: 0.9,           // cá dài ≥ 90% kích thước tối đa = "Kỷ lục" (vương miện)
  STORM_PRICE_MULT: 1.25,     // câu trong bão: cá bán đắt hơn 25%

  // ---- Lưu game ----
  SAVE_KEY: 'nosn_save_v1',   // tiền tố "nosn_" riêng cho game này
  AUTOSAVE_SEC: 10
};

/* ---------------------------------------------------------------------
   2) NỘI DUNG
   --------------------------------------------------------------------- */

// Mồi câu: mua 1 lần là dùng mãi
NGO.BAITS = [
  { id: 'giun',     name: 'Giun đất',        icon: '🪱', price: 0,     desc: 'Mồi quen thuộc, cá sông rất thích.' },
  { id: 'cam',      name: 'Mồi cám',         icon: '🌾', price: 60,    desc: 'Cám thơm, cá chép, cá trắm, cá tra mê tít.' },
  { id: 'tom',      name: 'Tôm tép',         icon: '🦐', price: 300,   desc: 'Cá săn mồi và cá biển rất thích.' },
  { id: 'moigia',   name: 'Mồi giả lấp lánh', icon: '🪝', price: 2000,  desc: 'Mồi kim loại lấp lánh, dụ cá lóc, cá thu, cá ngừ.' },
  { id: 'muc',      name: 'Mực tươi',        icon: '🦑', price: 7000,  desc: 'Mồi to cho cá lớn ở biển và hồ sâu.' },
  { id: 'phatsang', name: 'Mồi phát sáng',   icon: '✨', price: 30000, desc: 'Phát sáng trong đêm, dụ mực và cá huyền thoại.' }
];

// Cần câu: strength = độ bền dây, reel = tốc độ cuốn (m/giây), line = chiều dài dây (m)
NGO.RODS = [
  { id: 0, name: 'Cần Tre',            strength: 10,  reel: 1.7, line: 18,  price: 0,      color: '#c9a25a' },
  { id: 1, name: 'Cần Trúc',           strength: 16,  reel: 1.9, line: 22,  price: 160,    color: '#a8b85a' },
  { id: 2, name: 'Cần Sợi Thuỷ Tinh',  strength: 26,  reel: 2.2, line: 30,  price: 800,    color: '#5ab0c9' },
  { id: 3, name: 'Cần Carbon',         strength: 40,  reel: 2.6, line: 40,  price: 3500,   color: '#444a55' },
  { id: 4, name: 'Cần Máy Đứng',       strength: 58,  reel: 3.0, line: 55,  price: 12000,  color: '#c95a5a' },
  { id: 5, name: 'Cần Biển Khơi',      strength: 80,  reel: 3.4, line: 75,  price: 40000,  color: '#2f6fd1' },
  { id: 6, name: 'Cần Titan',          strength: 105, reel: 3.9, line: 95,  price: 85000,  color: '#9aa6b5' },
  { id: 7, name: 'Cần Long Vương',     strength: 140, reel: 4.5, line: 120, price: 250000, color: '#e0b22e' }
];

// Phương tiện: mở khoá vùng câu
NGO.VEHICLES = [
  { id: 0, name: 'Đi bộ ra bến',  icon: '🚶', price: 0 },
  { id: 1, name: 'Thuyền thúng',  icon: '🛶', price: 300 },
  { id: 2, name: 'Xuồng ba lá',   icon: '🚣', price: 1800 },
  { id: 3, name: 'Ghe máy',       icon: '⛵', price: 9000 },
  { id: 4, name: 'Tàu đánh cá',   icon: '🚢', price: 40000 },
  { id: 5, name: 'Xe trượt tuyết', icon: '🛷', price: 110000 }
];

// Phụ kiện: mua 1 lần, tác dụng mãi mãi
NGO.GEAR = [
  { id: 'phao',  name: 'Phao nhạy',          icon: '🎈', price: 500,   desc: 'Thời gian bấm "Giật!" dài thêm 40%.' },
  { id: 'kinh',  name: 'Kính phân cực',      icon: '🕶️', price: 1000,  desc: 'Nhìn rõ tên cá dưới nước và biết nó thích mồi gì.' },
  { id: 'den',   name: 'Đèn câu đêm',        icon: '🏮', price: 4000,  desc: 'Ban đêm cá tìm tới mồi nhanh gấp rưỡi.' },
  { id: 'gang',  name: 'Găng tay chống trơn', icon: '🧤', price: 14000, desc: 'Căng dây tăng chậm hơn 15%.' },
  { id: 'bua',   name: 'Bùa may mắn',        icon: '🍀', price: 60000, desc: 'Cá hiếm xuất hiện nhiều gấp rưỡi.' }
];

// Vùng câu. depth = độ sâu (m), width = chiều ngang mặt nước nhìn thấy (m)
NGO.ZONES = [
  { id: 0, name: 'Bến Sông Quê',      vehicle: 0, depth: 6,  width: 20,
    water: ['#6fa37a', '#2f5a45'], bottom: '#6b5a3a', theme: 'song' },
  { id: 1, name: 'Đầm Sen',           vehicle: 1, depth: 5,  width: 20,
    water: ['#7fae6a', '#35593a'], bottom: '#4e4a2e', theme: 'sen' },
  { id: 2, name: 'Kênh Rạch Miền Tây', vehicle: 2, depth: 12, width: 26,
    water: ['#b39463', '#5e4a2c'], bottom: '#4a3a22', theme: 'mientay' },
  { id: 3, name: 'Vịnh Hạ Long',      vehicle: 3, depth: 25, width: 30,
    water: ['#3fb5a8', '#0f4a55'], bottom: '#c9b98a', theme: 'halong' },
  { id: 4, name: 'Biển Khơi',         vehicle: 4, depth: 60, width: 36,
    water: ['#2b7fcf', '#061f45'], bottom: '#2a3550', theme: 'bien' },
  { id: 5, name: 'Hồ Băng Trên Núi',  vehicle: 5, depth: 40, width: 30,
    water: ['#9fd6ee', '#123a5a'], bottom: '#56687a', theme: 'bang' }
];

/* Loài cá. Mỗi dòng:
   id, tên, vùng, độ hiếm(1-5), dài nhỏ nhất/lớn nhất (cm), giá gốc, lực, độ lì (0-1),
   tầng nước [từ, tới] (0 = mặt nước, 1 = đáy), giờ, thời tiết, mồi ưa thích,
   dáng (ca/dai/det/tron/muc/tom/map), màu thân, màu bụng, hoa văn (tron/soc/cham/vang/sang)
   Giờ: all | day | night | dawn (bình minh + hoàng hôn)
   Thời tiết: all | sun | rain (mưa hoặc bão) | storm */
NGO.FISH = [];
(function () {
  function F(id, name, zone, rar, min, max, price, power, agi, d0, d1, time, weather, baits, shape, c1, c2, pat) {
    NGO.FISH.push({ id: id, name: name, zone: zone, rarity: rar, min: min, max: max, price: price,
      power: power, agility: agi, depth: [d0, d1], time: time, weather: weather, baits: baits,
      shape: shape, c1: c1, c2: c2, pattern: pat });
  }
  // ---------- Vùng 1: Bến Sông Quê (dễ, làm quen) ----------
  F('ro_dong',   'Cá rô đồng',   0, 1, 8, 18, 5, 3, 0.2, 0.2, 0.8, 'all', 'all', ['giun', 'cam'], 'ca', '#5c6b3a', '#c9c08a', 'soc');
  F('diec',      'Cá diếc',      0, 1, 8, 20, 6, 3, 0.2, 0.3, 0.9, 'all', 'all', ['giun', 'cam'], 'ca', '#a9a48a', '#e6e0c4', 'tron');
  F('muong',     'Cá mương',     0, 1, 10, 20, 5, 2, 0.3, 0.0, 0.4, 'day', 'all', ['cam', 'giun'], 'ca', '#b8c4c9', '#eef2f4', 'tron');
  F('bong',      'Cá bống',      0, 1, 6, 14, 4, 2, 0.1, 0.7, 1.0, 'all', 'all', ['giun'], 'ca', '#8a7552', '#d8c79a', 'cham');
  F('chach',     'Cá chạch',     0, 2, 10, 25, 14, 7, 0.4, 0.7, 1.0, 'all', 'rain', ['giun'], 'dai', '#7a6440', '#c9b07a', 'cham');
  F('tre',       'Cá trê',       0, 2, 20, 45, 16, 9, 0.3, 0.6, 1.0, 'night', 'all', ['giun', 'tom'], 'ca', '#3d3a36', '#8a857a', 'tron');
  F('chep',      'Cá chép',      0, 2, 25, 60, 20, 11, 0.3, 0.4, 1.0, 'all', 'all', ['cam'], 'ca', '#b8862e', '#f0d080', 'tron');
  F('tram_co',   'Cá trắm cỏ',   0, 2, 40, 90, 30, 15, 0.4, 0.2, 0.8, 'day', 'all', ['cam'], 'ca', '#5e6b4a', '#c8cfa8', 'tron');
  F('loc',       'Cá lóc',       0, 3, 30, 70, 50, 18, 0.6, 0.2, 0.9, 'all', 'all', ['tom', 'moigia'], 'ca', '#3a4a3a', '#a8b090', 'cham');
  F('luon',      'Lươn',         0, 3, 30, 70, 50, 14, 0.5, 0.7, 1.0, 'night', 'all', ['giun'], 'dai', '#6a5524', '#d4a84a', 'tron');
  F('l_chep_rong', 'Cá Chép Hoá Rồng', 0, 5, 100, 150, 1500, 46, 0.7, 0.3, 0.9, 'dawn', 'rain', ['cam'], 'ca', '#e04a1a', '#ffd24a', 'vang');

  // ---------- Vùng 2: Đầm Sen ----------
  F('ro_phi',    'Cá rô phi',    1, 1, 15, 30, 35, 12, 0.3, 0.2, 0.8, 'all', 'all', ['cam', 'giun'], 'ca', '#6a7a6a', '#d0d8c8', 'soc');
  F('me',        'Cá mè',        1, 1, 25, 50, 45, 14, 0.3, 0.0, 0.5, 'day', 'all', ['cam'], 'ca', '#9aa2a8', '#e8ecee', 'tron');
  F('sac_ran',   'Cá sặc rằn',   1, 1, 8, 18, 35, 8, 0.3, 0.1, 0.6, 'all', 'all', ['giun'], 'det', '#6a7050', '#d8d0a0', 'soc');
  F('troi',      'Cá trôi',      1, 1, 20, 45, 45, 14, 0.3, 0.3, 0.9, 'all', 'all', ['cam', 'giun'], 'ca', '#7a8a8a', '#d8e0e0', 'tron');
  F('keo',       'Cá kèo',       1, 1, 10, 20, 40, 8, 0.4, 0.7, 1.0, 'all', 'rain', ['giun'], 'dai', '#8a7a5a', '#d8c8a0', 'cham');
  F('lang',      'Cá lăng',      1, 2, 30, 70, 155, 29, 0.5, 0.6, 1.0, 'night', 'all', ['tom'], 'ca', '#6a6a72', '#c8c8d0', 'tron');
  F('that_lat',  'Cá thát lát',  1, 2, 20, 45, 130, 24, 0.4, 0.3, 0.8, 'all', 'all', ['tom'], 'det', '#8a8a7a', '#e0e0d0', 'cham');
  F('bong_tuong','Cá bống tượng',1, 2, 20, 40, 170, 22, 0.4, 0.7, 1.0, 'night', 'all', ['giun', 'tom'], 'ca', '#5a4a3a', '#b8a888', 'cham');
  F('koi',       'Cá chép koi',  1, 3, 30, 60, 290, 27, 0.4, 0.0, 0.5, 'day', 'sun', ['cam'], 'ca', '#f0f0e8', '#e04a2a', 'cham');
  F('tai_tuong', 'Cá tai tượng', 1, 3, 30, 55, 370, 32, 0.5, 0.3, 0.8, 'dawn', 'all', ['cam', 'tom'], 'det', '#6a6a5a', '#d0c8a8', 'soc');
  F('l_sen_ngoc','Cá Sen Ngọc',  1, 5, 80, 120, 5000, 58, 0.7, 0.2, 0.7, 'night', 'all', ['phatsang'], 'ca', '#4ad0a0', '#e0fff0', 'sang');

  // ---------- Vùng 3: Kênh Rạch Miền Tây (bắt đầu khó rõ) ----------
  F('linh',      'Cá linh',      2, 1, 8, 15, 85, 14, 0.4, 0.0, 0.5, 'all', 'rain', ['cam'], 'ca', '#c0c8d0', '#f4f8fa', 'tron');
  F('me_vinh',   'Cá mè vinh',   2, 1, 15, 30, 100, 18, 0.4, 0.1, 0.7, 'day', 'all', ['cam', 'giun'], 'det', '#b0b8a8', '#f0f0e0', 'tron');
  F('tra',       'Cá tra',       2, 1, 40, 90, 135, 32, 0.4, 0.4, 1.0, 'all', 'all', ['cam'], 'ca', '#7a828a', '#d8dde0', 'tron');
  F('basa',      'Cá basa',      2, 1, 40, 80, 150, 34, 0.4, 0.4, 1.0, 'all', 'all', ['cam', 'tom'], 'ca', '#8a929a', '#e8ecee', 'tron');
  F('tom_cang',  'Tôm càng xanh',2, 2, 15, 30, 320, 24, 0.6, 0.7, 1.0, 'night', 'all', ['giun', 'tom'], 'tom', '#3a6aa0', '#e0a040', 'tron');
  F('that_lat_cuom','Cá thát lát cườm',2, 2, 30, 60, 300, 35, 0.5, 0.3, 0.8, 'all', 'all', ['tom'], 'det', '#7a7a6a', '#e0e0c8', 'cham');
  F('bong_lau',  'Cá bông lau',  2, 2, 50, 100, 380, 45, 0.5, 0.5, 1.0, 'all', 'rain', ['tom'], 'ca', '#9aa0a0', '#e8eaea', 'tron');
  F('loc_bong',  'Cá lóc bông',  2, 2, 40, 90, 420, 43, 0.7, 0.2, 0.8, 'all', 'all', ['moigia', 'tom'], 'ca', '#3a4a40', '#c0c8a8', 'cham');
  F('chach_lau', 'Cá chạch lấu', 2, 3, 30, 60, 500, 38, 0.7, 0.8, 1.0, 'night', 'all', ['giun'], 'dai', '#5a4a30', '#e0a040', 'soc');
  F('ho',        'Cá hô',        2, 4, 80, 200, 1400, 67, 0.5, 0.6, 1.0, 'all', 'all', ['cam'], 'ca', '#6a7078', '#c8ccd0', 'tron');
  F('l_ho_chua', 'Cá Hô Chúa',   2, 5, 250, 350, 15000, 85, 0.8, 0.7, 1.0, 'all', 'storm', ['cam'], 'ca', '#4a5058', '#ffd24a', 'vang');

  // ---------- Vùng 4: Vịnh Hạ Long ----------
  F('nuc',       'Cá nục',       3, 1, 15, 25, 210, 28, 0.5, 0.0, 0.5, 'all', 'all', ['tom'], 'ca', '#4a6a8a', '#d8e4ee', 'tron');
  F('bac_ma',    'Cá bạc má',    3, 1, 15, 30, 250, 32, 0.5, 0.0, 0.5, 'all', 'all', ['tom'], 'ca', '#5a7a9a', '#e8eef4', 'cham');
  F('thu',       'Cá thu',       3, 1, 40, 90, 490, 56, 0.6, 0.1, 0.6, 'day', 'all', ['moigia'], 'ca', '#4a6a8a', '#e0e8f0', 'soc');
  F('chim',      'Cá chim',      3, 2, 25, 50, 970, 54, 0.5, 0.3, 0.8, 'all', 'all', ['tom'], 'det', '#a8b0b8', '#f0f4f8', 'tron');
  F('bon',       'Cá bơn',       3, 2, 20, 45, 830, 44, 0.4, 0.85, 1.0, 'all', 'all', ['tom'], 'det', '#8a7a5a', '#e8dcc0', 'cham');
  F('hong',      'Cá hồng',      3, 2, 30, 60, 1070, 60, 0.5, 0.5, 1.0, 'all', 'all', ['muc', 'tom'], 'ca', '#d04a3a', '#f8c0a8', 'tron');
  F('muc_ong',   'Mực ống',      3, 2, 20, 40, 790, 40, 0.7, 0.0, 0.6, 'night', 'all', ['phatsang', 'tom'], 'muc', '#e8b0a0', '#fff0e8', 'cham');
  F('song',      'Cá song',      3, 2, 30, 80, 1130, 68, 0.4, 0.7, 1.0, 'all', 'all', ['muc'], 'ca', '#7a6a4a', '#d8c8a0', 'cham');
  F('duoi',      'Cá đuối',      3, 3, 60, 150, 2500, 92, 0.5, 0.85, 1.0, 'all', 'all', ['muc'], 'det', '#6a6a7a', '#d8d8e0', 'cham');
  F('gio',       'Cá giò',       3, 3, 60, 150, 2800, 100, 0.7, 0.3, 0.9, 'all', 'sun', ['muc', 'moigia'], 'map', '#4a4a50', '#e0e0e0', 'soc');
  F('l_rong_vinh','Cá Rồng Vịnh Ngọc', 3, 5, 300, 400, 30000, 101, 0.8, 0.5, 1.0, 'night', 'rain', ['muc'], 'dai', '#2ad0c0', '#fff0a0', 'sang');

  // ---------- Vùng 5: Biển Khơi ----------
  F('chuon',     'Cá chuồn',     4, 1, 20, 40, 580, 54, 0.6, 0.0, 0.3, 'day', 'all', ['tom'], 'ca', '#3a6ab0', '#e0ecf8', 'tron');
  F('ngu',       'Cá ngừ',       4, 1, 60, 150, 1280, 92, 0.6, 0.1, 0.6, 'all', 'all', ['moigia'], 'ca', '#2a3a6a', '#d8e0f0', 'tron');
  F('noc',       'Cá nóc',       4, 2, 20, 40, 1590, 63, 0.4, 0.2, 0.8, 'all', 'all', ['tom'], 'tron', '#c8b060', '#f8f0d0', 'cham');
  F('muc_la',    'Mực lá',       4, 2, 30, 60, 1840, 84, 0.7, 0.1, 0.7, 'night', 'all', ['phatsang'], 'muc', '#d89a8a', '#fff0e8', 'cham');
  F('ngu_vay_vang','Cá ngừ vây vàng', 4, 2, 100, 200, 3800, 129, 0.6, 0.2, 0.7, 'all', 'all', ['moigia'], 'ca', '#1a2a5a', '#f0d040', 'tron');
  F('nham',      'Cá nhám',      4, 2, 80, 180, 2200, 113, 0.6, 0.5, 1.0, 'all', 'all', ['muc'], 'map', '#6a7a8a', '#d8e0e8', 'tron');
  F('mat_trang', 'Cá mặt trăng', 4, 3, 100, 250, 5000, 114, 0.3, 0.1, 0.6, 'day', 'sun', ['muc'], 'tron', '#a8b0b8', '#e8ecf0', 'tron');
  F('co',        'Cá cờ',        4, 3, 150, 300, 5800, 150, 0.8, 0.1, 0.6, 'day', 'all', ['moigia'], 'ca', '#2a4a9a', '#c0d8f0', 'soc');
  F('kiem',      'Cá kiếm',      4, 3, 150, 350, 7000, 166, 0.8, 0.5, 1.0, 'night', 'all', ['muc'], 'ca', '#3a3a5a', '#c8c8d8', 'tron');
  F('map_bua',   'Cá mập búa',   4, 4, 200, 400, 10400, 187, 0.7, 0.6, 1.0, 'all', 'storm', ['muc'], 'map', '#5a6a7a', '#e0e4e8', 'tron');
  F('l_muc_khong_lo', 'Mực Khổng Lồ', 4, 5, 600, 900, 60000, 140, 0.9, 0.8, 1.0, 'night', 'storm', ['phatsang'], 'muc', '#b03a3a', '#ffd0a0', 'sang');

  // ---------- Vùng 6: Hồ Băng Trên Núi (khó nhất) ----------
  F('ro_bang',   'Cá rô băng',   5, 1, 20, 40, 2400, 82, 0.5, 0.2, 0.7, 'all', 'all', ['giun', 'tom'], 'ca', '#6a8a5a', '#e8e0a0', 'soc');
  F('bang',      'Cá băng',      5, 1, 15, 30, 2200, 70, 0.5, 0.3, 0.9, 'all', 'all', ['tom'], 'dai', '#c8e8f8', '#ffffff', 'sang');
  F('hoi_van',   'Cá hồi vân',   5, 1, 30, 60, 2600, 92, 0.6, 0.1, 0.7, 'all', 'all', ['giun', 'moigia'], 'ca', '#7a8a6a', '#f0b0a0', 'cham');
  F('hoi',       'Cá hồi',       5, 1, 40, 80, 3200, 108, 0.7, 0.1, 0.7, 'day', 'all', ['moigia'], 'ca', '#8a9aa8', '#f0a080', 'cham');
  F('tuyet',     'Cá tuyết',     5, 2, 50, 100, 5800, 124, 0.5, 0.6, 1.0, 'all', 'all', ['muc'], 'ca', '#8a7a5a', '#e8e0c8', 'cham');
  F('cho',       'Cá chó',       5, 2, 60, 120, 6400, 138, 0.8, 0.2, 0.8, 'all', 'all', ['moigia'], 'dai', '#4a6a3a', '#d8e0a0', 'cham');
  F('hoi_bac_cuc','Cá hồi Bắc Cực', 5, 2, 50, 90, 7000, 130, 0.7, 0.3, 0.9, 'dawn', 'all', ['moigia', 'tom'], 'ca', '#3a5a6a', '#f07050', 'cham');
  F('tam',       'Cá tầm',       5, 3, 100, 250, 9600, 162, 0.6, 0.8, 1.0, 'all', 'all', ['tom', 'muc'], 'map', '#5a6068', '#d0d4d8', 'cham');
  F('chinh_bang','Cá chình băng',5, 3, 80, 160, 13900, 175, 0.8, 0.6, 1.0, 'night', 'all', ['muc'], 'dai', '#3a4a5a', '#a8c8e0', 'tron');
  F('tam_trang', 'Cá tầm trắng khổng lồ', 5, 4, 250, 450, 27700, 216, 0.7, 0.85, 1.0, 'all', 'storm', ['muc'], 'map', '#d8dce0', '#ffffff', 'tron');
  F('l_bach_long','Bạch Long Ngư', 5, 5, 400, 600, 100000, 158, 0.9, 0.7, 1.0, 'night', 'storm', ['phatsang'], 'dai', '#e8f4ff', '#80d0ff', 'sang');
})();

// Tra cứu nhanh
NGO.FISH_BY_ID = {};
NGO.FISH.forEach(function (f) { NGO.FISH_BY_ID[f.id] = f; });
NGO.BAIT_BY_ID = {};
NGO.BAITS.forEach(function (b) { NGO.BAIT_BY_ID[b.id] = b; });

NGO.RARITY_NAME = { 1: 'Thường', 2: 'Khá hiếm', 3: 'Hiếm', 4: 'Rất hiếm', 5: 'Huyền thoại' };
NGO.RARITY_COLOR = { 1: '#b8c4cc', 2: '#6fd06f', 3: '#4aa8ff', 4: '#c070ff', 5: '#ffc83a' };      // trên nền tối
NGO.RARITY_DARK = { 1: '#5f6b74', 2: '#2f8a2f', 3: '#1f6fc0', 4: '#8a3ac0', 5: '#b07800' };       // trên nền sáng
NGO.TIME_NAME = { all: 'Mọi lúc', day: 'Ban ngày', night: 'Ban đêm', dawn: 'Bình minh, hoàng hôn' };
NGO.WEATHER_NAME = { all: 'Mọi thời tiết', sun: 'Trời nắng', rain: 'Trời mưa', storm: 'Trời bão' };
NGO.WEATHER_ICON = { sun: '☀️', cloud: '⛅', rain: '🌧️', storm: '⛈️' };

/* Nhiệm vụ dân làng (làm lần lượt, hiện 3 nhiệm vụ một lúc).
   type: catch (loài cụ thể) | zone (bất kỳ cá ở vùng) | kg (cá nặng ≥ kg) |
         night (câu ban đêm) | rarity (độ hiếm ≥) | codex (đủ bách khoa vùng) |
         buy (mua đồ) | record (cá kỷ lục) | legend (cá huyền thoại) */
NGO.QUESTS = [
  { who: 'Bà Tư',      text: 'Câu 3 con cá rô đồng nấu canh chua',      type: 'catch', fish: 'ro_dong', n: 3, reward: 30 },
  { who: 'Chú Ba',     text: 'Câu 5 con cá bất kỳ ở Bến Sông Quê',       type: 'zone', zone: 0, n: 5, reward: 40 },
  { who: 'Bé Na',      text: 'Mua Mồi cám ở cửa hàng',                   type: 'buy', item: 'bait:cam', n: 1, reward: 40 },
  { who: 'Ông Sáu',    text: 'Câu 1 con cá chép',                        type: 'catch', fish: 'chep', n: 1, reward: 60 },
  { who: 'Chú Ba',     text: 'Mua Cần Trúc',                             type: 'buy', item: 'rod:1', n: 1, reward: 60 },
  { who: 'Cô Hai',     text: 'Câu 2 con cá vào ban đêm',                 type: 'night', n: 2, reward: 80 },
  { who: 'Ông Sáu',    text: 'Mua Thuyền thúng để ra Đầm Sen',           type: 'buy', item: 'veh:1', n: 1, reward: 100 },
  { who: 'Bà Tư',      text: 'Câu 5 con cá ở Đầm Sen',                   type: 'zone', zone: 1, n: 5, reward: 120 },
  { who: 'Bé Tí',      text: 'Câu 1 con cá Hiếm trở lên',                type: 'rarity', r: 3, n: 1, reward: 200 },
  { who: 'Thầy giáo',  text: 'Câu đủ 10 loài cá ở Bến Sông Quê',          type: 'codex', zone: 0, n: 10, reward: 300 },
  { who: 'Chú Ba',     text: 'Câu 1 con cá nặng từ 3 kg',                type: 'kg', kg: 3, n: 1, reward: 300 },
  { who: 'Cô Hai',     text: 'Mua Xuồng ba lá đi Miền Tây',              type: 'buy', item: 'veh:2', n: 1, reward: 400 },
  { who: 'Anh Tám',    text: 'Câu 3 con cá tra hoặc cá basa',            type: 'catch', fish: ['tra', 'basa'], n: 3, reward: 400 },
  { who: 'Thầy giáo',  text: 'Câu đủ 10 loài cá ở Đầm Sen',              type: 'codex', zone: 1, n: 10, reward: 800 },
  { who: 'Anh Tám',    text: 'Câu 1 con cá hô',                          type: 'catch', fish: 'ho', n: 1, reward: 1200 },
  { who: 'Bé Na',      text: 'Câu 3 con cá đạt Kỷ lục 👑',                type: 'record', n: 3, reward: 1500 },
  { who: 'Ông Sáu',    text: 'Câu Cá Chép Hoá Rồng ở Bến Sông Quê',      type: 'legend', fish: 'l_chep_rong', n: 1, reward: 3000 },
  { who: 'Cô Hai',     text: 'Mua Ghe máy để ra Vịnh Hạ Long',           type: 'buy', item: 'veh:3', n: 1, reward: 2000 },
  { who: 'Chú Ba',     text: 'Câu 8 con cá ở Vịnh Hạ Long',              type: 'zone', zone: 3, n: 8, reward: 2500 },
  { who: 'Thầy giáo',  text: 'Câu đủ 10 loài cá ở Kênh Rạch Miền Tây',   type: 'codex', zone: 2, n: 10, reward: 4000 },
  { who: 'Bà Tư',      text: 'Câu 1 con cá nặng từ 30 kg',               type: 'kg', kg: 30, n: 1, reward: 4000 },
  { who: 'Ông Sáu',    text: 'Câu Cá Sen Ngọc ở Đầm Sen',                type: 'legend', fish: 'l_sen_ngoc', n: 1, reward: 6000 },
  { who: 'Anh Tám',    text: 'Mua Tàu đánh cá ra Biển Khơi',             type: 'buy', item: 'veh:4', n: 1, reward: 6000 },
  { who: 'Thầy giáo',  text: 'Câu đủ 10 loài cá ở Vịnh Hạ Long',         type: 'codex', zone: 3, n: 10, reward: 10000 },
  { who: 'Chú Ba',     text: 'Câu 1 con cá Rất hiếm',                    type: 'rarity', r: 4, n: 1, reward: 10000 },
  { who: 'Cô Hai',     text: 'Câu Cá Hô Chúa trong bão',                 type: 'legend', fish: 'l_ho_chua', n: 1, reward: 15000 },
  { who: 'Anh Tám',    text: 'Mua Xe trượt tuyết lên Hồ Băng',           type: 'buy', item: 'veh:5', n: 1, reward: 15000 },
  { who: 'Thầy giáo',  text: 'Câu đủ 10 loài cá ở Biển Khơi',            type: 'codex', zone: 4, n: 10, reward: 25000 },
  { who: 'Bé Tí',      text: 'Câu 1 con cá nặng từ 300 kg',              type: 'kg', kg: 300, n: 1, reward: 30000 },
  { who: 'Ông Sáu',    text: 'Câu đủ 66 loài, trở thành Ngư Ông huyền thoại', type: 'codex', zone: -1, n: 66, reward: 100000 }
];
