/* =========================================================
   THỢ MỎ ĐÀO SÂU — DỮ LIỆU & CÂN BẰNG
   Mọi con số chỉnh độ khó nằm trong khối BAL ngay dưới đây.
   Đơn vị: "ô" = 1 ô đất (= 2 mét độ sâu), thời gian tính bằng giây.
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM || (G.TM = {});

  /* ---------------- KHỐI HẰNG SỐ CÂN BẰNG ---------------- */
  const BAL = {
    // Kích thước thế giới
    W: 32,                 // số cột
    LAYER_ROWS: 100,       // mỗi tầng 100 hàng = 200 m
    LAYERS: 5,             // 5 tầng => 1.000 m
    METERS_PER_ROW: 2,

    // Vật lý xe khoan
    GRAVITY: 22,           // ô/giây²
    MAX_FALL: 13,
    THRUST: 38,            // lực bay lên (phải lớn hơn GRAVITY)
    FLY_MAX: 6.5,          // tốc độ bay lên tối đa (nhân thêm theo động cơ)
    ACCEL: 30,
    FALL_SAFE: 11,         // rơi nhanh hơn mức này mới mất máu (bé 4–6 tuổi nên khá rộng)
    FALL_DMG: 1.5,         // máu mất cho mỗi đơn vị vận tốc vượt FALL_SAFE

    // Đào: thời gian đào (giây) ở mũi khoan cấp 1 theo độ cứng 1..6
    DIG_TIME: [0, 0.40, 0.66, 1.05, 1.45, 1.85, 2.3],
    // Cấp mũi khoan tối thiểu để đào được độ cứng 1..6
    DIG_REQ: [0, 1, 1, 2, 4, 5, 6],

    // Xăng tiêu hao (lít/giây) khi ở dưới lòng đất
    FUEL_IDLE: 0.05,
    FUEL_MOVE: 0.09,
    FUEL_FLY: 0.20,
    FUEL_DIG: 0.16,
    FUEL_LAYER_MUL: [1, 1.15, 1.3, 1.45, 1.6], // càng sâu xe càng hao xăng

    // Nhiệt độ: nhiệt = TEMP_BASE + mét * TEMP_PER_M. Vượt mức tản nhiệt thì mất máu.
    TEMP_BASE: 18,
    TEMP_PER_M: 0.13,
    HEAT_DMG: 0.05,        // máu/giây cho mỗi độ vượt quá

    // Bị thương
    INVULN: 1.1,           // giây bất tử sau khi trúng đòn
    KNOCKBACK: 6,
    HIT_COOLDOWN: 0.32,    // khoan trúng cùng 1 quái tối đa mỗi 0.32 giây

    // Ánh sáng (bán kính đèn pha tính bằng ô)
    LIGHT_R: 5.2,
    FLARE_R: 11,
    FLARE_TIME: 25,
    DARK: [0.0, 0.42, 0.56, 0.66, 0.72, 0.78], // độ tối mặt đất, tầng 1..5

    // Mật độ quặng theo tầng (tỉ lệ ô có quặng)
    ORE_DENSITY: [0.10, 0.10, 0.11, 0.11, 0.12],
    BOULDER_CHANCE: [0.006, 0.016, 0.02, 0.022, 0.026],
    GAS_CHANCE: [0, 0.012, 0.016, 0.02, 0.024],
    GAS_DMG: [0, 8, 12, 17, 22],
    BOULDER_DMG: [5, 9, 13, 18, 24],
    LAVA_DMG: 12,          // máu mất mỗi lần chạm dung nham (rồi bị bật lên)
    EASY_ROWS: 45,         // 90 m đầu: không quái, không đá rơi (10 phút đầu dễ)

    // Hang quái
    CAVES: [5, 7, 7, 7, 7],
    CAVE_MONSTERS: [[1, 2], [2, 3], [2, 3], [2, 4], [3, 4]], // tối thiểu, tối đa mỗi hang
    CHESTS_PER_LAYER: 3,
    CHEST_COINS: [40, 160, 420, 900, 1600],

    // Kinh tế
    START_COINS: 0,
    COST_GROWTH: 2.8,      // mỗi cấp nâng cấp đắt gấp ~2,8 lần cấp trước
    MONSTER_COIN_MUL: 1,
  };
  TM.BAL = BAL;

  /* ---------------- NÂNG CẤP (6 hạng mục × 8 cấp) ---------------- */
  // Giá cấp 2 = base, mỗi cấp sau nhân BAL.COST_GROWTH (làm tròn cho đẹp)
  function costs(base) {
    const out = [0];
    for (let i = 1; i < 8; i++) {
      let c = base * Math.pow(BAL.COST_GROWTH, i - 1);
      const r = c < 200 ? 5 : c < 2000 ? 50 : 500;
      out.push(Math.round(c / r) * r);
    }
    return out;
  }
  // cost[i] = giá để lên cấp i+1 (cost[0] = 0 vì cấp 1 có sẵn)
  TM.UPGRADES = [
    { key: 'drill', name: 'Mũi khoan', icon: '🔩', desc: 'Đào nhanh, đào được đá cứng, đánh quái đau',
      val: [1, 1.35, 1.8, 2.4, 3.1, 4.0, 5.2, 6.6],
      dmg: [3, 4, 6, 8, 11, 15, 20, 26],
      cost: costs(120) },
    { key: 'fuel', name: 'Bình xăng', icon: '⛽', desc: 'Đi được lâu hơn',
      val: [10, 15, 22, 31, 42, 56, 72, 90],
      cost: costs(90) },
    { key: 'hull', name: 'Thân xe', icon: '🛡️', desc: 'Nhiều máu hơn',
      val: [30, 42, 58, 78, 104, 136, 176, 226],
      cost: costs(100) },
    { key: 'cargo', name: 'Túi đựng', icon: '🎒', desc: 'Chứa nhiều quặng hơn',
      val: [5, 7, 9, 12, 15, 19, 24, 30],
      cost: costs(100) },
    { key: 'cooler', name: 'Quạt mát', icon: '❄️', desc: 'Chịu được nóng dưới sâu',
      val: [50, 62, 74, 86, 100, 114, 128, 145],
      cost: costs(110) },
    { key: 'engine', name: 'Động cơ', icon: '⚙️', desc: 'Chạy và bay nhanh hơn',
      val: [3.6, 4.2, 4.9, 5.6, 6.3, 7.0, 7.7, 8.4],
      cost: costs(90) },
  ];

  /* ---------------- VẬT PHẨM DÙNG NHANH ---------------- */
  TM.ITEMS = [
    { key: 'fuelcan', name: 'Can xăng', icon: '⛽', price: 25, desc: 'Đổ thêm nửa bình xăng' },
    { key: 'repair', name: 'Hộp sửa', icon: '🔧', price: 30, desc: 'Sửa xe, hồi nửa máu' },
    { key: 'bomb', name: 'Bom nhỏ', icon: '💣', price: 20, desc: 'Nổ tung 3×3 ô, đánh quái' },
    { key: 'tnt', name: 'Thuốc nổ to', icon: '🧨', price: 70, desc: 'Nổ tung 5×5 ô, rất mạnh' },
    { key: 'flare', name: 'Pháo sáng', icon: '🎆', price: 15, desc: 'Soi sáng rộng, thấy quặng' },
    { key: 'shield', name: 'Khiên bóng', icon: '🫧', price: 45, desc: '8 giây không bị đau' },
  ];
  TM.ITEM_MAX = 9;
  TM.ITEM_FX = { fuelcan: 0.5, repair: 0.5, bombR: 1, tntR: 2, bombDmg: 25, tntDmg: 70, shieldTime: 8, fuse: 1.3 };

  /* ---------------- TRANG PHỤC CHIBI ---------------- */
  TM.COSTUMES = [
    { key: 'ti', name: 'Bé Tí', helmet: '#ffcc33', suit: '#ff7a3d', car: '#3d8bff', car2: '#1f5fd1', skin: '#ffd9b8', hair: '#4a2a1a', unlock: 'free' },
    { key: 'na', name: 'Bé Na Thỏ', helmet: '#ff8fc8', suit: '#b06cff', car: '#ff6fa8', car2: '#d63f7f', skin: '#ffe0c8', hair: '#2b1a12', ears: 'bunny', unlock: 'boss1' },
    { key: 'bin', name: 'Bé Bin Khủng Long', helmet: '#5fd36b', suit: '#3aa64a', car: '#ffb63d', car2: '#e08a12', skin: '#ffd2ac', hair: '#3a2210', ears: 'dino', unlock: 'boss3' },
    { key: 'may', name: 'Bé Mây Phi Hành Gia', helmet: '#f2f6ff', suit: '#7fa7ff', car: '#9b7bff', car2: '#6b4fe0', skin: '#ffdcc0', hair: '#1d1d2e', ears: 'antenna', unlock: 'boss5' },
  ];

  /* ---------------- 20 LOẠI KHOÁNG ---------------- */
  // shape: lump (cục), gem (đá quý cắt), crystal (tinh thể), shell (hoá thạch), star
  TM.MINERALS = [
    { name: 'Than đá', layer: 0, value: 3, c1: '#4a4a58', c2: '#1d1d26', shape: 'lump', w: 10 },
    { name: 'Đồng', layer: 0, value: 6, c1: '#ff9a5c', c2: '#a8481c', shape: 'lump', w: 8 },
    { name: 'Sắt', layer: 0, value: 10, c1: '#d8d2c8', c2: '#7b6f66', shape: 'lump', w: 5 },
    { name: 'Hổ phách', layer: 0, value: 16, c1: '#ffc94a', c2: '#c56a00', shape: 'gem', w: 2.5 },
    { name: 'Bạc', layer: 1, value: 22, c1: '#f4f8ff', c2: '#8b97a8', shape: 'lump', w: 9 },
    { name: 'Thạch anh', layer: 1, value: 30, c1: '#ffffff', c2: '#b9c4ff', shape: 'crystal', w: 7 },
    { name: 'Ngọc bích', layer: 1, value: 40, c1: '#7ff0b0', c2: '#1d8a55', shape: 'gem', w: 4.5 },
    { name: 'Hoá thạch', layer: 1, value: 55, c1: '#fff0cc', c2: '#b8925a', shape: 'shell', w: 2.5 },
    { name: 'Vàng', layer: 2, value: 65, c1: '#ffe866', c2: '#d08a00', shape: 'lump', w: 9 },
    { name: 'Lục bảo', layer: 2, value: 80, c1: '#5dffa0', c2: '#0a8a44', shape: 'gem', w: 6.5 },
    { name: 'Thạch anh tím', layer: 2, value: 100, c1: '#d6a6ff', c2: '#7426d9', shape: 'crystal', w: 4.5 },
    { name: 'Lam ngọc', layer: 2, value: 125, c1: '#7fb2ff', c2: '#1b3fd1', shape: 'gem', w: 2.5 },
    { name: 'Hồng ngọc', layer: 3, value: 160, c1: '#ff7a96', c2: '#c4002e', shape: 'gem', w: 9 },
    { name: 'Hoàng ngọc', layer: 3, value: 200, c1: '#ffd27a', c2: '#e06a00', shape: 'crystal', w: 6.5 },
    { name: 'Ngọc lửa', layer: 3, value: 240, c1: '#ffb36b', c2: '#ff2d1a', shape: 'gem', w: 4.5 },
    { name: 'Ngọc đen', layer: 3, value: 300, c1: '#8a6fb5', c2: '#1a1026', shape: 'crystal', w: 2.5 },
    { name: 'Kim cương', layer: 4, value: 380, c1: '#ffffff', c2: '#7fe6ff', shape: 'gem', w: 9 },
    { name: 'Đá sao', layer: 4, value: 460, c1: '#fffbb0', c2: '#ffb800', shape: 'star', w: 6.5 },
    { name: 'Ngọc trăng', layer: 4, value: 560, c1: '#f0f4ff', c2: '#8f9cff', shape: 'crystal', w: 4.5 },
    { name: 'Ngọc cầu vồng', layer: 4, value: 700, c1: '#ff9cf0', c2: '#40c8ff', shape: 'rainbow', w: 2.5 },
  ];

  /* ---------------- 5 TẦNG ĐỊA CHẤT ---------------- */
  TM.LAYERS = [
    { name: 'Đất Nâu Đồng Cỏ', short: 'Đất Nâu', rock: ['#b77a45', '#8a5530', '#5e3a20'], rock2: ['#a36a3d', '#7a4826', '#4d2f19'],
      bg: ['#3b2618', '#2a1a10'], accent: '#ffd08a', mote: 'dust', monsters: ['worm'] },
    { name: 'Hang Đá Xám', short: 'Đá Xám', rock: ['#9aa1ad', '#6c7380', '#434955'], bg: ['#262a33', '#181b22'],
      accent: '#bfe3ff', mote: 'drip', monsters: ['worm', 'bat'] },
    { name: 'Hang Pha Lê', short: 'Pha Lê', rock: ['#7b7fc4', '#555aa0', '#353a73'], bg: ['#1d1d42', '#12122b'],
      accent: '#d6a6ff', mote: 'sparkle', monsters: ['bat', 'spider'] },
    { name: 'Hang Dung Nham', short: 'Dung Nham', rock: ['#a1503c', '#6e2f24', '#3f1914'], bg: ['#2e120d', '#1c0907'],
      accent: '#ff8a3d', mote: 'ember', monsters: ['spider', 'firebug'] },
    { name: 'Lõi Kỳ Diệu', short: 'Lõi', rock: ['#4fb3a9', '#2c7d86', '#174654'], bg: ['#0b2430', '#06141c'],
      accent: '#7ffcff', mote: 'firefly', monsters: ['firebug', 'ghost'] },
  ];

  /* ---------------- QUÁI VẬT & CHƯỚNG NGẠI (8 loại) ---------------- */
  // move: crawl (bò trên nền), fly (bay đuổi), hop (bò và nhảy)
  TM.MONSTERS = {
    worm: { name: 'Sâu Đất', hp: 7, dmg: 4, speed: 1.1, move: 'crawl', coin: 4, r: 0.42, color: '#ff9db0', color2: '#d9637a' },
    bat: { name: 'Dơi Hang', hp: 10, dmg: 7, speed: 2.4, move: 'fly', coin: 10, r: 0.4, color: '#8b6fd6', color2: '#5a3fa8', sight: 6 },
    spider: { name: 'Nhện Pha Lê', hp: 22, dmg: 11, speed: 2.2, move: 'hop', coin: 30, r: 0.45, color: '#7fd8ff', color2: '#3b8fd9' },
    firebug: { name: 'Bọ Lửa', hp: 40, dmg: 16, speed: 2.9, move: 'hop', coin: 70, r: 0.45, color: '#ff7a3d', color2: '#c43a12' },
    ghost: { name: 'Ma Đá', hp: 64, dmg: 21, speed: 2.1, move: 'fly', coin: 130, r: 0.5, color: '#b5fff6', color2: '#3fc2b8', sight: 7 },
  };
  TM.HAZARDS = [
    { name: 'Đá tảng rơi', icon: '🪨', desc: 'Đào phía dưới thì đá rơi xuống. Né nhé!' },
    { name: 'Túi khí', icon: '💨', desc: 'Đất có bong bóng tím sẽ nổ bụp khi đào.' },
    { name: 'Dung nham', icon: '🔥', desc: 'Nóng lắm! Đừng chạm vào.' },
  ];

  /* ---------------- 5 TRÙM ---------------- */
  TM.BOSSES = [
    { key: 'mole', name: 'Vua Chuột Chũi', hp: 160, dmg: 8, shot: 6, coin: 150, color: '#8a6a55', color2: '#5a3f2e', size: 1.5 },
    { key: 'spider', name: 'Nhện Đá Khổng Lồ', hp: 450, dmg: 13, shot: 10, coin: 700, color: '#8b93a3', color2: '#4a5060', size: 1.7 },
    { key: 'dragon', name: 'Rồng Pha Lê', hp: 900, dmg: 18, shot: 14, coin: 2200, color: '#b58cff', color2: '#6a3fd1', size: 1.6 },
    { key: 'crab', name: 'Cua Dung Nham', hp: 2400, dmg: 24, shot: 18, coin: 5000, color: '#ff6a3d', color2: '#b02a10', size: 1.9 },
    { key: 'golem', name: 'Người Đá Lõi', hp: 3600, dmg: 28, shot: 19, coin: 9000, color: '#5fc8c0', color2: '#2a7a80', size: 2.1 },
  ];

  /* ---------------- MỤC TIÊU GỢI Ý (cho bé biết làm gì tiếp) ---------------- */
  // type: depth (mét), sell (tổng quặng đã bán), upgrade (tổng cấp), boss (số trùm), mineral (số loại đã tìm)
  TM.GOALS = [
    { t: 'depth', n: 10, text: 'Đào xuống 10 m', icon: '⬇️', reward: 10 },
    { t: 'sell', n: 5, text: 'Mang 5 cục quặng về nhà bán', icon: '💰', reward: 15 },
    { t: 'upgrade', n: 1, text: 'Nâng cấp xe lần đầu', icon: '⬆️', reward: 20 },
    { t: 'depth', n: 50, text: 'Xuống tới 50 m', icon: '⬇️', reward: 25 },
    { t: 'mineral', n: 4, text: 'Tìm đủ 4 loại khoáng', icon: '💎', reward: 30 },
    { t: 'upgrade', n: 5, text: 'Nâng cấp 5 lần', icon: '⬆️', reward: 40 },
    { t: 'depth', n: 150, text: 'Xuống tới 150 m', icon: '⬇️', reward: 50 },
    { t: 'boss', n: 1, text: 'Đánh bại Vua Chuột Chũi (200 m)', icon: '👑', reward: 0 },
    { t: 'depth', n: 300, text: 'Xuống tới 300 m', icon: '⬇️', reward: 120 },
    { t: 'mineral', n: 8, text: 'Tìm đủ 8 loại khoáng', icon: '💎', reward: 150 },
    { t: 'boss', n: 2, text: 'Đánh bại Nhện Đá Khổng Lồ (400 m)', icon: '🕷️', reward: 0 },
    { t: 'upgrade', n: 18, text: 'Nâng cấp tổng cộng 18 lần', icon: '⬆️', reward: 300 },
    { t: 'mineral', n: 12, text: 'Tìm đủ 12 loại khoáng', icon: '💎', reward: 400 },
    { t: 'boss', n: 3, text: 'Đánh bại Rồng Pha Lê (600 m)', icon: '🐉', reward: 0 },
    { t: 'depth', n: 700, text: 'Xuống tới 700 m', icon: '⬇️', reward: 800 },
    { t: 'mineral', n: 16, text: 'Tìm đủ 16 loại khoáng', icon: '💎', reward: 1000 },
    { t: 'boss', n: 4, text: 'Đánh bại Cua Dung Nham (800 m)', icon: '🦀', reward: 0 },
    { t: 'upgrade', n: 32, text: 'Nâng cấp tổng cộng 32 lần', icon: '⬆️', reward: 1500 },
    { t: 'mineral', n: 20, text: 'Tìm đủ 20 loại khoáng', icon: '🌈', reward: 2000 },
    { t: 'boss', n: 5, text: 'Đánh bại Người Đá Lõi (1.000 m)', icon: '🗿', reward: 0 },
    { t: 'upgrade', n: 36, text: 'Nâng cấp tổng cộng 36 lần', icon: '🏆', reward: 0 },
  ];

  /* ---------------- MÃ Ô ĐẤT ---------------- */
  const T = {
    EMPTY: 0, GRASS: 1, DIRT: 2, CLAY: 3, STONE: 4, CRYS: 5, BASALT: 6, CORE: 7,
    BOULDER: 8, GAS: 9, LAVA: 10, SEAL: 11, BEDROCK: 12, CHEST: 13, STATION: 14,
    ORE: 20,   // 20..39: quặng k
    NUG: 40,   // 40..59: cục quặng rơi (nhặt được)
  };
  TM.T = T;
  // độ cứng của đá nền mỗi tầng
  TM.LAYER_HARD = [1, 3, 4, 5, 6];
  TM.LAYER_ROCK = [T.DIRT, T.STONE, T.CRYS, T.BASALT, T.CORE];
})(typeof window !== 'undefined' ? window : globalThis);
