/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — DỮ LIỆU & CÂN BẰNG
   File này chỉ chứa số liệu, không có logic vẽ. Chạy được cả trong
   trình duyệt lẫn node (dùng cho script mô phỏng cân bằng).
   ===================================================================== */
(function (CT) {
  'use strict';

  /* ===================================================================
     ★ KHỐI HẰNG SỐ CÂN BẰNG — muốn game dễ/khó hơn thì chỉnh ở đây ★
     =================================================================== */
  var BAL = CT.BAL = {
    // --- Chiến trường (đơn vị "thế giới", không phải pixel) ---
    WORLD_W: 2000,           // chiều dài chiến tuyến
    WORLD_H: 420,            // chiều cao khung nhìn
    GROUND_Y: 338,           // mặt đất (chân quân đứng)
    BASE_X: [110, 1890],     // tâm thành ta / thành địch
    BASE_FRONT: 64,          // từ tâm thành tới cổng thành (chỗ quân địch đánh vào)
    SPAWN_OFF: 50,           // quân sinh ra cách tâm thành bao xa
    LANES: [-10, 0, 10],     // 3 hàng quân theo chiều sâu

    // --- Kinh tế phía người chơi ---
    START_GOLD: 150,         // vàng khởi đầu
    PLAYER_INCOME: 6.5,      // vàng mỗi giây (thời Đồ Đá, nhân ERA_COST cho thời sau)
    KILL_GOLD: 0.55,         // hạ 1 quân địch được (giá quân × hệ số này) vàng
    QUEUE_MAX: 5,            // hàng chờ luyện quân tối đa
    MAX_UNITS: 40,           // mỗi phe tối đa 40 quân trên sân (giữ game mượt)
    MINE: [                  // nâng cấp "Khai Mỏ" trong trận (giá × ERA_COST)
      { cost: 90, mul: 1.3 },
      { cost: 190, mul: 1.6 },
      { cost: 340, mul: 2.0 }
    ],

    DRILL: { max: 5, cost: 120, grow: 1.7, per: 0.15 }, // "Luyện Binh" trong trận: +15% máu & sát thương quân mới mỗi cấp

    // --- Thành ---
    PLAYER_BASE_HP: 1600,    // máu thành ta (× ERA_POW)
    ENEMY_BASE_HP: 1000,     // máu thành địch trận đầu mỗi thời đại (× ERA_POW)
    ENEMY_BASE_HP_PER_K: 0.09, // +9% mỗi trận tiếp theo trong cùng thời đại
    TOWER_SLOTS: 2,          // số ô tháp ban đầu (Học Viện mở thêm tối đa 2)

    // --- Sức mạnh & giá theo thời đại (Đồ Đá → Tương Lai) ---
    ERA_POW: [1, 1.9, 3.4, 6, 10.5],   // nhân máu, sát thương
    ERA_COST: [1, 1.6, 2.4, 3.5, 5],   // nhân giá, thu nhập

    // --- Đường cong độ khó chiến dịch (i = số thứ tự trận 0..39) ---
    // 12 trận đầu (30% chiến dịch, ~10 phút đầu) rất dễ để làm quen.
    // Từ trận 13 trở đi địch giàu hơn, khoẻ hơn, có tháp, biết khắc chế.
    EASY_END: 12,
    enemyIncome: function (i) { return i < 12 ? 0.8 + 0.03 * i : 1.6 + (i - 12) * 0.03; },
    enemyStat: function (i) { return i < 12 ? 0.85 + 0.008 * i : 1.25 + (i - 12) * 0.03; },
    enemyTowers: function (i) { return i < 12 ? 0 : i < 22 ? 1 : i < 32 ? 2 : 3; },
    enemyCounterFrom: 12,    // từ trận này địch chọn quân khắc chế quân ta
    BIG_WAVE_FROM: 4,        // từ trận này có "Đợt tấn công lớn"
    BIG_WAVE_EVERY: 70,      // giây giữa 2 đợt lớn
    BIG_WAVE_FIRST: 55,      // đợt lớn đầu tiên
    BIG_WAVE_GOLD: 18,       // đợt lớn = thêm số giây thu nhập này
    GROUP: function (i) { return i < 4 ? 1 : Math.min(9, 2 + Math.floor(i / 5)); }, // địch gom đủ chừng này quân mới xuất kích
    GROUP_WAIT: 24,          // ...hoặc gom tối đa 24 giây
    ENEMY_RAMP_TIME: 300,    // trong 300 giây thu nhập địch tăng dần...
    ENEMY_RAMP_MAX: 0.6,     // ...tối đa +60% (đánh nhanh có lợi)
    ENEMY_RAMP_LATE: 0.5,    // sau đó cứ mỗi 300 giây thêm +50% (kéo dài là thua)
    ENEMY_TRAIN: 0.75,       // địch luyện quân nhanh hơn chút
    ENEMY_SPELL_FROM: 20,    // từ trận này địch dùng phép
    ENEMY_SPELL_EVERY: 50,
    PAR_TIME: function (k) { return 240 + k * 20; }, // giây để được sao "đánh nhanh"

    // --- Trùm ---
    BOSS_TIME: 40,           // giây trùm xuất trận
    BOSS_HP: 8,             // máu trùm = máu quân tinh anh × hệ số này
    BOSS_DMG: 1.0,           // sát thương trùm = tinh anh × hệ số này
    BOSS_ABILITY_EVERY: 9,   // giây giữa 2 lần tung chiêu
    BOSS_ENEMY_INCOME: 0.55, // trận trùm: quân thường của địch ít đi
    ENEMY_DRILL_GOLD: 5,     // địch dư vàng (≥ 5 lần giá quân tinh anh) thì luyện binh

    // --- Độ khó chọn ở Cài đặt ---
    DIFF: {
      de: { name: 'Dễ', enemy: 0.72, stat: 0.85, gems: 0.85 },
      thuong: { name: 'Thường', enemy: 1, stat: 1, gems: 1 },
      kho: { name: 'Khó', enemy: 1.2, stat: 1.15, gems: 1.4 }
    },

    // --- Phần thưởng ngọc (dùng ở Học Viện) ---
    gemsFirst: function (i) { return Math.round(18 + i * 2.6); },
    GEMS_STAR: 6,            // mỗi sao mới
    GEMS_REPLAY: 0.4,        // đánh lại trận đã thắng: 40% thưởng gốc
    GEMS_LOSE: 0.15,         // thua vẫn được chút ngọc an ủi

    // --- Chế độ Sinh Tồn "Vượt Ngàn Năm" ---
    SURV_ERA_EVERY: 170,     // địch lên thời đại mới mỗi 170 giây
    EVOLVE_XP: [700, 2300, 6000, 13000], // kinh nghiệm cần để ta tiến hoá
    SURV_INCOME: 0.55,       // thu nhập địch khởi đầu (× thu nhập ta)
    SURV_INCOME_GROW: 0.0045,// +0.45% mỗi giây
    SURV_STAT_GROW: 0.0012,  // máu/sát thương địch +0.12% mỗi giây
    SURV_BOSS_EVERY: 240,
    SURV_GEMS_PER: 20        // cứ 20 giây trụ được = 1 ngọc
  };

  /* =================== VAI TRÒ QUÂN (chỉ số gốc thời Đồ Đá) =================== */
  // cost: giá, hp: máu, dmg: sát thương, rate: giây/đòn, range: tầm đánh,
  // speed: tốc độ, train: giây luyện, r: bán kính thân
  CT.ROLES = {
    melee: { n: 'Bộ binh', cost: 20, hp: 100, dmg: 14, rate: 1.0, range: 22, speed: 40, train: 1.2, r: 10 },
    ranged: { n: 'Tầm xa', cost: 28, hp: 62, dmg: 10, rate: 1.25, range: 200, speed: 36, train: 1.4, r: 10, proj: true },
    tank: { n: 'Khiên', cost: 45, hp: 300, dmg: 9, rate: 1.3, range: 22, speed: 30, train: 2.0, r: 12, armor: 0.25 },
    cav: { n: 'Kỵ binh', cost: 55, hp: 170, dmg: 19, rate: 0.9, range: 26, speed: 78, train: 2.2, r: 17, charge: 2 },
    siege: { n: 'Công thành', cost: 90, hp: 130, dmg: 42, rate: 3.2, range: 300, speed: 24, train: 3.0, r: 18, splash: 55, vsBase: 2.5, proj: true },
    elite: { n: 'Tinh anh', cost: 150, hp: 540, dmg: 40, rate: 1.1, range: 30, speed: 34, train: 3.5, r: 22, splash: 34, armor: 0.15 }
  };
  // Khắc chế: COUNTER[kẻ đánh][kẻ bị đánh] = hệ số sát thương
  CT.COUNTER = {
    melee: { cav: 1.4 },
    ranged: { melee: 1.3, tank: 0.6 },
    cav: { ranged: 1.6, siege: 1.8 },
    siege: { tank: 1.6, elite: 1.5 },
    elite: { melee: 1.3, ranged: 1.2 },
    tank: { cav: 1.2 }
  };
  CT.ROLE_TIP = {
    melee: 'Rẻ, đứng đầu đỡ đòn. Khắc chế Kỵ binh.',
    ranged: 'Bắn từ xa sau lưng đồng đội. Mạnh với Bộ binh, yếu trước Khiên và Kỵ binh.',
    tank: 'Rất trâu, chịu tên đạn giỏi. Mạnh với Kỵ binh.',
    cav: 'Chạy rất nhanh, đòn đầu gấp đôi. Diệt Tầm xa và Công thành.',
    siege: 'Bắn rất xa, nổ lan, phá thành gấp 2,5 lần. Mạnh với Khiên, Tinh anh.',
    elite: 'Chiến binh mạnh nhất thời đại, đánh lan. Đắt nhưng đáng tiền.'
  };

  /* =================== 5 THỜI ĐẠI, 30 QUÂN, 20 THÁP, 5 TRÙM =================== */
  // look: t='h' người, 'm' cưỡi thú, 'v' cỗ máy/xe.
  CT.ERAS = [
    {
      name: 'Thời Đồ Đá', short: 'Đồ Đá', color: '#d9822b', icon: '🦴', theme: 'era0',
      intro: 'Bộ lạc bên núi lửa giành lấy thung lũng xanh.',
      units: [
        { n: 'Chiến Binh Gậy', role: 'melee', look: { t: 'h', skin: '#e8b07a', cloth: '#9a6a35', armor: 'fur', helm: 'wild', weapon: 'club' } },
        { n: 'Thợ Ném Đá', role: 'ranged', proj: 'stone', look: { t: 'h', skin: '#efbd8a', cloth: '#b5813f', armor: 'fur', helm: 'band', weapon: 'sling' } },
        { n: 'Khiên Mai Rùa', role: 'tank', look: { t: 'h', skin: '#d9a06c', cloth: '#7d5a2c', armor: 'fur', helm: 'skull', weapon: 'club', shield: 'shell' } },
        { n: 'Kỵ Sĩ Lợn Rừng', role: 'cav', look: { t: 'm', mount: 'boar', rider: { skin: '#e8b07a', cloth: '#8b5e2e', armor: 'fur', helm: 'band', weapon: 'spear' } } },
        { n: 'Máy Bắn Đá', role: 'siege', proj: 'boulder', look: { t: 'v', kind: 'catapult' } },
        { n: 'Kỵ Sĩ Ma Mút', role: 'elite', look: { t: 'm', mount: 'mammoth', rider: { skin: '#e0a571', cloth: '#6e4a22', armor: 'fur', helm: 'horns', weapon: 'axe' } } }
      ],
      towers: ['Chòi Ném Đá', 'Tảng Đá Lăn', 'Bẫy Nhựa Cây', 'Giáo Phóng'],
      boss: { n: 'Vua Ma Mút', kind: 'mammothKing', ability: 'stomp' }
    },
    {
      name: 'Thời Đồ Đồng', short: 'Đồ Đồng', color: '#d4a537', icon: '🏺', theme: 'era1',
      intro: 'Những vương quốc đúc đồng tranh nhau dòng sông sa mạc.',
      units: [
        { n: 'Lính Giáo Đồng', role: 'melee', look: { t: 'h', skin: '#d79b68', cloth: '#e9e1c7', armor: 'linen', helm: 'bronzeCap', weapon: 'spear' } },
        { n: 'Cung Thủ Đồng', role: 'ranged', proj: 'arrow', look: { t: 'h', skin: '#c98b5a', cloth: '#efe6cc', armor: 'linen', helm: 'headdress', weapon: 'bow' } },
        { n: 'Chiến Binh Khiên Tròn', role: 'tank', look: { t: 'h', skin: '#d79b68', cloth: '#b5532c', armor: 'bronze', helm: 'crest', weapon: 'spear', shield: 'round' } },
        { n: 'Chiến Xa', role: 'cav', look: { t: 'm', mount: 'chariot', rider: { skin: '#d79b68', cloth: '#e9e1c7', armor: 'bronze', helm: 'bronzeCap', weapon: 'spear' } } },
        { n: 'Nỏ Thần', role: 'siege', proj: 'bolt', look: { t: 'v', kind: 'ballista' } },
        { n: 'Dũng Sĩ Đồng', role: 'elite', look: { t: 'h', big: 1.45, skin: '#c98b5a', cloth: '#8e2f1f', armor: 'bronze', helm: 'crest', weapon: 'dblaxe' } }
      ],
      towers: ['Tháp Cung Đồng', 'Vạc Dầu Sôi', 'Lưới Đồng', 'Nỏ Xuyên Thành'],
      boss: { n: 'Người Khổng Lồ Đồng', kind: 'colossus', ability: 'slam' }
    },
    {
      name: 'Thời Phong Kiến', short: 'Phong Kiến', color: '#4fa35e', icon: '🏯', theme: 'era2',
      intro: 'Thành quách, kỵ binh và voi chiến trên đèo mây.',
      units: [
        { n: 'Kiếm Sĩ', role: 'melee', look: { t: 'h', skin: '#efc08e', cloth: '#5b6f8f', armor: 'lamellar', helm: 'conical', weapon: 'sword' } },
        { n: 'Nỏ Thủ', role: 'ranged', proj: 'bolt', look: { t: 'h', skin: '#efc08e', cloth: '#6f7d4a', armor: 'leather', helm: 'hat', weapon: 'crossbow' } },
        { n: 'Trọng Giáp', role: 'tank', look: { t: 'h', skin: '#e8b484', cloth: '#666c78', armor: 'plate', helm: 'greatHelm', weapon: 'mace', shield: 'tower' } },
        { n: 'Kỵ Binh', role: 'cav', look: { t: 'm', mount: 'horse', rider: { skin: '#efc08e', cloth: '#4a5c80', armor: 'lamellar', helm: 'plume', weapon: 'lance' } } },
        { n: 'Máy Bắn Đá Lớn', role: 'siege', proj: 'fireball', look: { t: 'v', kind: 'trebuchet' } },
        { n: 'Voi Chiến', role: 'elite', hpMul: 1.15, look: { t: 'm', mount: 'elephant', rider: { skin: '#efc08e', cloth: '#7a2f2f', armor: 'lamellar', helm: 'conical', weapon: 'glaive' } } }
      ],
      towers: ['Tháp Nỏ Liên Châu', 'Tháp Hoả Pháo', 'Tháp Khói Mê', 'Tháp Hoả Tiễn'],
      boss: { n: 'Hắc Long Đại Tướng', kind: 'general', ability: 'summon' }
    },
    {
      name: 'Thời Thuốc Súng', short: 'Thuốc Súng', color: '#8f8f9f', icon: '💣', theme: 'era3',
      intro: 'Khói súng, đại bác và những cỗ máy hơi nước đầu tiên.',
      units: [
        { n: 'Lính Lưỡi Lê', role: 'melee', look: { t: 'h', skin: '#efc08e', cloth: '#3d5c9a', armor: 'coat', helm: 'shako', weapon: 'bayonet' } },
        { n: 'Lính Hoả Mai', role: 'ranged', proj: 'bullet', dmgMul: 1.15, rateMul: 1.1, look: { t: 'h', skin: '#e8b484', cloth: '#2f7d5a', armor: 'coat', helm: 'tricorn', weapon: 'musket' } },
        { n: 'Lính Giáp Thép', role: 'tank', look: { t: 'h', skin: '#e8b484', cloth: '#7d7f88', armor: 'cuirass', helm: 'steelHelm', weapon: 'saber', shield: 'steel' } },
        { n: 'Kỵ Binh Súng', role: 'cav', look: { t: 'm', mount: 'horse', rider: { skin: '#efc08e', cloth: '#8a2f2f', armor: 'coat', helm: 'bicorn', weapon: 'saber' } } },
        { n: 'Đại Bác', role: 'siege', proj: 'shell', look: { t: 'v', kind: 'cannon' } },
        { n: 'Xe Hơi Nước', role: 'elite', proj: 'shell', look: { t: 'v', kind: 'steamTank' } }
      ],
      towers: ['Súng Máy Quay Tay', 'Tháp Đại Pháo', 'Tháp Hơi Lạnh', 'Tháp Súng Xuyên'],
      boss: { n: 'Pháo Đài Di Động', kind: 'fortress', ability: 'barrage' }
    },
    {
      name: 'Thời Tương Lai', short: 'Tương Lai', color: '#8a6bff', icon: '🚀', theme: 'era4',
      intro: 'Robot, tia laser và cỗ máy Titan giữa thành phố ánh sáng.',
      units: [
        { n: 'Lính Robot', role: 'melee', look: { t: 'h', robot: true, skin: '#c9d3e0', cloth: '#5c6b85', armor: 'robot', helm: 'robotHead', weapon: 'esword' } },
        { n: 'Xạ Thủ Laser', role: 'ranged', proj: 'laser', pierce: 2, look: { t: 'h', skin: '#efc08e', cloth: '#3a4a70', armor: 'suit', helm: 'visor', weapon: 'laser' } },
        { n: 'Robot Khiên', role: 'tank', look: { t: 'h', robot: true, big: 1.2, skin: '#aab6c6', cloth: '#4d5870', armor: 'robot', helm: 'robotHead', weapon: 'esword', shield: 'energy' } },
        { n: 'Mô-tô Bay', role: 'cav', look: { t: 'm', mount: 'hoverbike', rider: { skin: '#efc08e', cloth: '#2c3550', armor: 'suit', helm: 'visor', weapon: 'esword' } } },
        { n: 'Pháo Plasma', role: 'siege', proj: 'plasma', look: { t: 'v', kind: 'plasma' } },
        { n: 'Mech Titan', role: 'elite', look: { t: 'v', kind: 'mech' } }
      ],
      towers: ['Tháp Laser', 'Tháp Tên Lửa', 'Tháp Trường Băng', 'Tháp Tia Hạt'],
      boss: { n: 'Titan Vũ Trụ', kind: 'titan', ability: 'beam' }
    }
  ];

  /* =================== THÁP (4 kiểu, mỗi thời đại 1 phiên bản) =================== */
  CT.TOWER_TYPES = [
    { id: 'fast', n: 'Bắn nhanh', cost: 70, dmg: 9, rate: 0.55, range: 270, tip: 'Bắn liên tục 1 mục tiêu.' },
    { id: 'splash', n: 'Nổ lan', cost: 110, dmg: 24, rate: 2.2, range: 290, splash: 60, tip: 'Đạn nổ trúng cả đám.' },
    { id: 'slow', n: 'Làm chậm', cost: 90, dmg: 6, rate: 1.1, range: 250, splash: 45, slow: 2.2, tip: 'Làm địch chậm lại 45%.' },
    { id: 'pierce', n: 'Xuyên thấu', cost: 130, dmg: 28, rate: 2.6, range: 310, pierce: 4, tip: 'Tia xuyên qua 4 quân địch.' }
  ];
  CT.TOWER_LV_COST = [1, 0.8, 1.2];   // giá cấp 1, nâng lên cấp 2, cấp 3 (× giá gốc)
  CT.TOWER_LV_DMG = [1, 1.55, 2.2];   // sát thương theo cấp
  CT.TOWER_PROJ = [                   // kiểu đạn tháp theo thời đại
    ['stone', 'boulder', 'sap', 'spear'],
    ['arrow', 'oilpot', 'net', 'bolt'],
    ['bolt', 'fireball', 'smoke', 'rocket'],
    ['bullet', 'shell', 'ice', 'bullet'],
    ['laser', 'rocket', 'ice', 'beam']
  ];

  /* =================== 12 PHÉP THUẬT =================== */
  // unlock: chỉ số trận phải thắng để mở (-1 = có sẵn)
  CT.SPELLS = [
    { id: 'meteor', s: 'Thiên thạch', n: 'Mưa Thiên Thạch', icon: '☄️', cd: 40, unlock: -1, desc: '8 thiên thạch rơi vào tiền tuyến địch.' },
    { id: 'heal', s: 'Hồi sinh', n: 'Suối Hồi Sinh', icon: '💚', cd: 35, unlock: 1, desc: 'Hồi 45% máu cho toàn quân ta.' },
    { id: 'lightning', s: 'Sấm sét', n: 'Sấm Sét', icon: '⚡', cd: 32, unlock: 3, desc: 'Sét lan qua 6 quân địch và làm choáng.' },
    { id: 'rally', s: 'Trống trận', n: 'Trống Trận', icon: '🥁', cd: 45, unlock: 6, desc: 'Quân ta đánh mạnh và nhanh hơn trong 9 giây.' },
    { id: 'freeze', s: 'Băng giá', n: 'Băng Giá', icon: '❄️', cd: 50, unlock: 9, desc: 'Đóng băng toàn bộ quân địch 3 giây.' },
    { id: 'gold', s: 'Kho báu', n: 'Kho Báu Trời', icon: '💰', cd: 70, unlock: 12, desc: 'Nhận ngay một túi vàng lớn.' },
    { id: 'shield', s: 'Khiên thần', n: 'Khiên Thần', icon: '🛡️', cd: 60, unlock: 15, desc: 'Thành bất tử 7 giây, quân ta giảm nửa sát thương.' },
    { id: 'gust', s: 'Gió lốc', n: 'Gió Lốc', icon: '🌪️', cd: 40, unlock: 18, desc: 'Thổi lùi toàn bộ quân địch về sau.' },
    { id: 'summon', s: 'Hồn', n: 'Hồn Anh Hùng', icon: '👻', cd: 60, unlock: 22, desc: 'Gọi 4 hồn chiến binh chiến đấu 25 giây.' },
    { id: 'quake', s: 'Động đất', n: 'Động Đất', icon: '🌋', cd: 55, unlock: 26, desc: 'Rung chuyển mặt đất, địch choáng 2,5 giây.' },
    { id: 'arrows', s: 'Mưa tên', n: 'Mưa Tên', icon: '🏹', cd: 45, unlock: 30, desc: '30 mũi tên phủ kín nửa chiến trường.' },
    { id: 'orbital', s: 'Tia thần', n: 'Tia Thần', icon: '🔆', cd: 90, unlock: 35, desc: 'Tia sáng từ trời quét qua toàn bộ chiến trường.' }
  ];
  CT.SPELL_POWER = {                 // sức mạnh phép (× ERA_POW)
    meteor: 62, heal: 0.45, lightning: 85, rally: 9, freeze: 3, gold: 240,
    shield: 7, gust: 150, summon: 4, quake: 45, arrows: 26, orbital: 160
  };

  /* =================== HỌC VIỆN (nâng cấp vĩnh viễn bằng ngọc) =================== */
  CT.UPGRADES = [
    { id: 'wall', n: 'Tường Thành', icon: '🧱', max: 10, cost: 30, grow: 1.27, per: 0.1, desc: '+10% máu thành' },
    { id: 'treasury', n: 'Kho Bạc', icon: '🪙', max: 10, cost: 40, grow: 1.28, per: 0.07, desc: '+7% vàng mỗi giây' },
    { id: 'start', n: 'Lương Thảo', icon: '🌾', max: 8, cost: 25, grow: 1.27, per: 40, desc: '+40 vàng khởi đầu' },
    { id: 'armor', n: 'Giáp Trụ', icon: '🦺', max: 10, cost: 40, grow: 1.28, per: 0.06, desc: '+6% máu cho quân' },
    { id: 'forge', n: 'Lò Rèn', icon: '⚒️', max: 10, cost: 40, grow: 1.28, per: 0.06, desc: '+6% sát thương cho quân' },
    { id: 'barracks', n: 'Doanh Trại', icon: '⛺', max: 8, cost: 35, grow: 1.27, per: 0.06, desc: '-6% thời gian luyện quân' },
    { id: 'engineer', n: 'Kỹ Sư', icon: '🔧', max: 8, cost: 35, grow: 1.27, per: 0.09, desc: '+9% sát thương tháp' },
    { id: 'slots', n: 'Mở Ô Tháp', icon: '🏰', max: 2, cost: 120, grow: 2.2, per: 1, desc: '+1 ô xây tháp' },
    { id: 'mage', n: 'Pháp Sư', icon: '🔮', max: 8, cost: 35, grow: 1.27, per: 0.06, desc: '-6% thời gian hồi phép' },
    { id: 'spellslot', n: 'Ô Phép Thứ 4', icon: '📜', max: 1, cost: 260, grow: 1, per: 1, desc: 'Mang được 4 phép vào trận' },
    { id: 'loot', n: 'Chiến Lợi Phẩm', icon: '💎', max: 8, cost: 30, grow: 1.27, per: 0.1, desc: '+10% vàng khi hạ địch' },
    { id: 'march', n: 'Hành Quân', icon: '🥾', max: 5, cost: 40, grow: 1.32, per: 0.04, desc: '+4% tốc độ quân' }
  ];
  CT.upgCost = function (u, lv) { return Math.round(u.cost * Math.pow(u.grow, lv)); };
  // Gộp hiệu ứng các nâng cấp thành hệ số dùng trong trận
  CT.upgEffect = function (upg) {
    upg = upg || {};
    function lv(id) { return upg[id] || 0; }
    function per(id) { for (var i = 0; i < CT.UPGRADES.length; i++) if (CT.UPGRADES[i].id === id) return CT.UPGRADES[i].per; return 0; }
    return {
      baseHp: 1 + lv('wall') * per('wall'),
      income: 1 + lv('treasury') * per('treasury'),
      startGold: lv('start') * per('start'),
      hp: 1 + lv('armor') * per('armor'),
      dmg: 1 + lv('forge') * per('forge'),
      train: 1 - lv('barracks') * per('barracks'),
      towerDmg: 1 + lv('engineer') * per('engineer'),
      towerSlots: BAL.TOWER_SLOTS + lv('slots'),
      spellCd: 1 - lv('mage') * per('mage'),
      spellSlots: 3 + lv('spellslot'),
      killGold: 1 + lv('loot') * per('loot'),
      speed: 1 + lv('march') * per('march')
    };
  };

  /* =================== 40 TRẬN CHIẾN DỊCH =================== */
  var NAMES = [
    ['Bình Minh Bộ Lạc', 'Bờ Suối Đá', 'Rừng Dương Xỉ', 'Hang Gấu Xám', 'Đồng Cỏ Ma Mút', 'Núi Lửa Thức Giấc', 'Thung Lũng Xương', 'Vua Ma Mút'],
    ['Lò Đúc Đồng', 'Sa Mạc Cát Vàng', 'Ốc Đảo Chà Là', 'Kim Tự Tháp Bậc', 'Sông Lớn Mùa Lũ', 'Chợ Đồng Đỏ', 'Đền Mặt Trời', 'Người Khổng Lồ Đồng'],
    ['Làng Trúc', 'Đèo Mây', 'Bến Sông Sương', 'Thành Gỗ', 'Rừng Hoa Đào', 'Ải Bắc', 'Đêm Đuốc', 'Hắc Long Đại Tướng'],
    ['Cánh Đồng Cối Xay', 'Pháo Đài Biển', 'Cầu Đá Cổ', 'Mỏ Than', 'Thị Trấn Đồng Hồ', 'Đường Ray Đầu Tiên', 'Đêm Khói Súng', 'Pháo Đài Di Động'],
    ['Thành Phố Neon', 'Nhà Máy Robot', 'Cầu Ánh Sáng', 'Trạm Mặt Trăng', 'Sa Mạc Silicon', 'Tháp Lượng Tử', 'Cơn Bão Điện', 'Titan Vũ Trụ']
  ];
  var TIPS = [
    'Bấm vào quân ở thanh dưới để luyện. Quân tự tiến lên đánh.',
    'Thợ Ném Đá đứng sau Chiến Binh Gậy bắn rất an toàn.',
    'Xây Chòi Ném Đá trên thành để bảo vệ nhà.',
    'Kỵ Sĩ Lợn Rừng chạy nhanh, diệt Thợ Ném Đá của địch.',
    'Cẩn thận Đợt tấn công lớn! Giữ vàng dự phòng.',
    'Máy Bắn Đá phá thành cực mạnh.',
    'Khai Mỏ sớm để có nhiều vàng hơn về sau.',
    'Trùm xuất hiện! Hạ trùm mới phá được khiên thành địch.'
  ];
  // Trận nào chơi ban đêm / chạng vạng (độ tối 0..1, có lớp ánh sáng)
  var DARK = { 5: 0.35, 6: 0.25, 13: 0.2, 22: 0.45, 21: 0.15, 30: 0.55, 31: 0.3, 32: 0.4, 33: 0.45, 35: 0.35, 36: 0.4, 38: 0.5, 39: 0.45 };
  // Số loại quân được dùng: thời Đồ Đá mở dần từng con; các thời sau mở nhanh hơn
  function unitCount(e, k) {
    if (e === 0) return [2, 3, 4, 5, 5, 6, 6, 6][k];
    return 6;
  }
  CT.BATTLES = [];
  for (var e = 0; e < 5; e++) {
    for (var k = 0; k < 8; k++) {
      var i = e * 8 + k;
      CT.BATTLES.push({
        i: i, era: e, k: k, name: NAMES[e][k], boss: k === 7,
        dark: DARK[i] || (e === 4 ? 0.3 : 0),
        tip: e === 0 ? TIPS[k] : (k === 7 ? TIPS[7] : null),
        // số quân / kiểu tháp mở trong trận này
        units: unitCount(e, k),
        towers: e === 0 ? [0, 1, 1, 2, 2, 3, 4, 4][k] : 4,
        enemyUnits: Math.min(6, unitCount(e, k) + (i >= 12 ? 1 : 0))
      });
    }
  }

  /* =================== 10 TRẬN THỬ THÁCH (2 mỗi thời đại) =================== */
  // after: phải thắng trận này mới mở. base: lấy độ khó của trận này.
  CT.CHALLENGES = [
    { id: 'c0a', era: 0, after: 3, base: 6, n: 'Chỉ Có Gậy', desc: 'Chỉ được dùng Chiến Binh Gậy và Khiên Mai Rùa.', mods: { only: [0, 2] }, gems: 60 },
    { id: 'c0b', era: 0, after: 7, base: 8, n: 'Giữ Hang 4 Phút', desc: 'Địch đông gấp rưỡi. Trụ đủ 4 phút là thắng.', mods: { survive: 240, enemy: 1.5 }, gems: 80 },
    { id: 'c1a', era: 1, after: 11, base: 14, n: 'Không Tháp', desc: 'Không được xây tháp. Địch mạnh hơn.', mods: { noTowers: true, enemy: 1.15 }, gems: 100 },
    { id: 'c1b', era: 1, after: 15, base: 16, n: 'Nghèo Khó', desc: 'Thu nhập chỉ còn 60% nhưng vàng khởi đầu gấp đôi.', mods: { income: 0.6, startGold: 2 }, gems: 120 },
    { id: 'c2a', era: 2, after: 19, base: 21, n: 'Không Phép Thuật', desc: 'Không được mang phép vào trận.', mods: { noSpells: true, enemy: 1.0 }, gems: 140 },
    { id: 'c2b', era: 2, after: 23, base: 23, n: 'Hai Đại Tướng', desc: 'Hai trùm Hắc Long cùng xuất trận!', mods: { bosses: 2 }, gems: 170 },
    { id: 'c3a', era: 3, after: 27, base: 29, n: 'Chớp Nhoáng', desc: 'Phá thành địch trong 3 phút 30 giây.', mods: { timeLimit: 210 }, gems: 190 },
    { id: 'c3b', era: 3, after: 31, base: 31, n: 'Đêm Đen Kịt', desc: 'Trời tối đen, quân địch chạy nhanh hơn 30%.', mods: { dark: 0.8, enemySpeed: 1.3 }, gems: 210 },
    { id: 'c4a', era: 4, after: 35, base: 37, n: 'Cuộc Đổ Bộ', desc: 'Địch đông gấp đôi. Trụ đủ 5 phút là thắng.', mods: { survive: 300, enemy: 1.8 }, gems: 240 },
    { id: 'c4b', era: 4, after: 39, base: 39, n: 'Ba Titan', desc: 'Ba Titan Vũ Trụ lần lượt tấn công. Trận cuối cùng!', mods: { bosses: 3, enemy: 1.1 }, gems: 300 }
  ];

})(typeof window !== 'undefined' ? (window.CT = window.CT || {}) : (globalThis.CT = globalThis.CT || {}));
