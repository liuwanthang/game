/* ==========================================================================
   PHI ĐỘI BẦU TRỜI — data.js
   Toàn bộ DỮ LIỆU và THÔNG SỐ CÂN BẰNG của game nằm ở file này.
   Muốn game dễ/khó hơn: chỉnh khối PD.CB ngay bên dưới.
   ========================================================================== */
var PD = globalThis.PD = globalThis.PD || {};

/* --------------------------------------------------------------------------
   ★ KHỐI HẰNG SỐ CÂN BẰNG (chỉnh ở đây)
   -------------------------------------------------------------------------- */
PD.CB = {
  // --- Khung chơi (đơn vị logic, tự co giãn theo màn hình) ---
  W: 360,               // chiều rộng vùng chơi
  H_MIN: 560,           // chiều cao tối thiểu (màn ngang)
  H_MAX: 760,           // chiều cao tối đa (điện thoại dọc dài)

  // --- Người chơi ---
  PLAYER_SPEED: 280,    // tốc độ bay bằng bàn phím (px/giây)
  DRAG_SENS: 1.15,      // độ nhạy khi kéo ngón tay / chuột
  HITBOX: 5,            // bán kính "tim" máy bay (chỉ trúng đạn khi đạn chạm chấm này)
  BASE_HEARTS: 5,       // số tim khởi đầu (trẻ em nên nhiều tim)
  INVUL_TIME: 1.8,      // giây bất tử sau khi trúng đạn
  HIT_CLEAR_RADIUS: 90, // xoá đạn địch quanh máy bay khi bị trúng (đỡ bị trúng liên tiếp)
  BASE_BOMBS: 2,        // số bom mỗi màn
  MAX_POWER: 5,         // cấp sức mạnh tối đa trong màn (nhặt chữ P)
  LEVEL_DMG_STEP: 0.15, // mỗi cấp máy bay +15% sát thương
  BOMB_DAMAGE: 26,      // sát thương bom lên quái (nhân hệ số máu màn)
  BOMB_BOSS_DAMAGE: 0.04, // bom trừ 4% máu tối đa của trùm
  SKILL_GAUGE: 100,     // thanh kỹ năng đặc biệt cần nạp
  SKILL_TIME: 6,        // giây hiệu lực kỹ năng

  // --- Đường cong độ khó (D) theo màn ---
  // 4 màn đầu (~10–12 phút) rất dễ: quái hầu như không bắn.
  // Từ màn 5 độ khó NHẢY lên rõ rệt rồi tăng đều tới màn 30.
  EASY_LEVELS: 4,
  D_EASY_START: 0.28, D_EASY_STEP: 0.05,   // màn 1–4: 0.28 → 0.43
  D_HARD_START: 0.85, D_HARD_STEP: 0.035,  // màn 5: 0.85 → màn 30: ~1.73
  D_MAX: 2.1,                              // trần độ khó (chế độ Anh Hùng)
  HERO_D_MULT: 1.12, HERO_D_ADD: 0.3,      // chế độ Anh Hùng: D*1.12 + 0.3
  ENEMY_HP_GROWTH: 0.085,  // máu quái +8.5% mỗi màn
  HERO_HP_MULT: 1.55,      // máu quái chế độ Anh Hùng
  ENDLESS_D_START: 0.45, ENDLESS_D_PER_MIN: 0.13, // Vô tận: độ khó tăng theo phút

  // --- Đạn địch ---
  EB_SPEED: 95,         // tốc độ đạn địch cơ bản (px/giây)
  EB_SPEED_PER_D: 55,   // + thêm theo độ khó
  FIRE_RATE_BASE: 0.55, // hệ số tốc độ bắn = BASE + PER_D * D
  FIRE_RATE_PER_D: 0.45,
  SAFE_FIRE_DIST: 95,   // quái không bắn khi quá gần máy bay (công bằng cho bé)

  // --- Nhịp màn chơi ---
  WAVES_BASE: 18,       // số đợt quái mỗi màn = BASE + chỉ số màn trong vùng + vùng
  WAVE_GAP_EASY: 5.2,   // giây giữa các đợt (dễ)
  WAVE_GAP_HARD: 3.8,   // giây giữa các đợt (khó)
  SCROLL_SPEED: 45,     // tốc độ cuộn nền

  // --- Rơi đồ ---
  DROP_COIN: 0.6,       // tỉ lệ quái rơi xu
  DROP_HEART: 0.02,     // tỉ lệ rơi tim (+ nâng cấp Tim may mắn)
  DROP_BOMB: 0.025,     // tỉ lệ rơi bom
  DROP_POWER: 0.015,    // tỉ lệ rơi P ngoài hộp tiếp tế
  MAGNET_BASE: 45,      // bán kính hút đồ cơ bản
  MAGNET_STEP: 28,      // + mỗi cấp Nam châm

  // --- Kinh tế ---
  COIN_MULT: 1.0,       // nhân toàn bộ xu nhặt được
  CLEAR_COINS: 50,      // thưởng qua màn = CLEAR_COINS + CLEAR_COINS_STEP * chỉ số màn
  CLEAR_COINS_STEP: 9,
  HERO_COIN_MULT: 1.6,  // chế độ Anh Hùng cho nhiều xu hơn
  NEW_STAR_COINS: 25,   // thưởng mỗi sao mới lần đầu
  PLANE_COST_POW: 1.5,  // giá nâng cấp máy bay = costBase * cấp^POW

  // --- Sao đánh giá màn ---
  STAR2_KILL_RATIO: 0.75, // ★★: hạ ≥75% quái
  STAR3_MAX_HITS: 1,      // ★★★: trúng đạn tối đa 1 lần
};

/* --------------------------------------------------------------------------
   MÁY BAY (6 chiếc)
   weapon: kiểu bắn; rate: phát/giây; dmg: sát thương mỗi viên; hp: tim cộng thêm
   -------------------------------------------------------------------------- */
PD.PLANES = [
  { id: 'chimse', name: 'Chim Sẻ', desc: 'Cân bằng. Đạn thẳng, càng mạnh càng nhiều tia.',
    weapon: 'twin', rate: 9, dmg: 1.0, hp: 0, speed: 1.0, shape: 'basic',
    c1: '#4fc3f7', c2: '#0277bd', c3: '#e1f5fe', unlock: { stars: 0, coins: 0 }, costBase: 40 },
  { id: 'daibang', name: 'Đại Bàng', desc: 'Bắn toả hình quạt, dễ trúng quái hai bên.',
    weapon: 'spread', rate: 6.5, dmg: 0.9, hp: 0, speed: 1.0, shape: 'swept',
    c1: '#ffb74d', c2: '#e65100', c3: '#fff3e0', unlock: { stars: 8, coins: 300 }, costBase: 50 },
  { id: 'tiachop', name: 'Tia Chớp', desc: 'Đạn xuyên cực nhanh, bay rất nhanh.',
    weapon: 'laser', rate: 13, dmg: 0.72, hp: 0, speed: 1.15, shape: 'needle',
    c1: '#fff176', c2: '#f9a825', c3: '#fffde7', unlock: { stars: 20, coins: 900 }, costBase: 65 },
  { id: 'ronglua', name: 'Rồng Lửa', desc: 'Kèm tên lửa tự tìm mục tiêu.',
    weapon: 'homing', rate: 8, dmg: 0.95, hp: 0, speed: 1.0, shape: 'delta',
    c1: '#ef5350', c2: '#8e0000', c3: '#ffebee', unlock: { stars: 35, coins: 1800 }, costBase: 90 },
  { id: 'cavoi', name: 'Cá Voi', desc: 'Pháo to sát thương cao, thêm 2 tim nhưng hơi chậm.',
    weapon: 'cannon', rate: 3.6, dmg: 3.2, hp: 2, speed: 0.86, shape: 'heavy',
    c1: '#80cbc4', c2: '#00695c', c3: '#e0f2f1', unlock: { stars: 50, coins: 3000 }, costBase: 120 },
  { id: 'phuonghoang', name: 'Phượng Hoàng', desc: 'Đạn lông vũ hai bên, hồi sinh 1 lần mỗi màn.',
    weapon: 'phoenix', rate: 10, dmg: 1.0, hp: 1, speed: 1.05, shape: 'phoenix', revive: true,
    c1: '#ce93d8', c2: '#6a1b9a', c3: '#fff59d', unlock: { stars: 70, coins: 5000 }, costBase: 170 },
];
PD.PLANE_MAX_LVL = 10;

/* --------------------------------------------------------------------------
   DRONE PHỤ TRỢ (4 loại) — mở khi hạ trùm phụ, nâng cấp tới cấp 5
   -------------------------------------------------------------------------- */
PD.DRONES = [
  { id: 'dan', name: 'Drone Đạn', icon: '🔹', desc: 'Bắn đạn thẳng cùng bạn.', unlockLevel: 2, color: '#81d4fa' },
  { id: 'tenlua', name: 'Drone Tên Lửa', icon: '🚀', desc: 'Phóng tên lửa tự tìm quái.', unlockLevel: 8, color: '#ff8a65' },
  { id: 'khien', name: 'Drone Khiên', icon: '🛡️', desc: 'Quả cầu bay vòng quanh, chặn đạn địch.', unlockLevel: 14, color: '#80cbc4' },
  { id: 'laser', name: 'Drone Laser', icon: '⚡', desc: 'Định kỳ bắn tia laser xuyên màn hình.', unlockLevel: 20, color: '#ea80fc' },
];
PD.DRONE_MAX_LVL = 5;
PD.DRONE_COST = [0, 150, 400, 900, 1600]; // giá lên cấp 2,3,4,5 (chỉ số = cấp hiện tại)

/* --------------------------------------------------------------------------
   KỸ NĂNG ĐẶC BIỆT (3 loại) — nạp thanh bằng cách hạ quái
   -------------------------------------------------------------------------- */
PD.SKILLS = [
  { id: 'bao', name: 'Bão Đạn', icon: '🔥', desc: 'Bắn nhanh gấp đôi và mạnh tối đa trong 6 giây.', unlockLevel: -1 },
  { id: 'khienthan', name: 'Khiên Thần', icon: '🛡️', desc: 'Bất tử 6 giây, khiên xoá đạn chạm vào.', unlockLevel: 5 },
  { id: 'dongho', name: 'Đồng Hồ Chậm', icon: '⏳', desc: 'Quái và đạn chậm lại còn 35% trong 6 giây.', unlockLevel: 11 },
];

/* --------------------------------------------------------------------------
   NÂNG CẤP CHUNG (mua bằng xu, dùng cho mọi máy bay)
   -------------------------------------------------------------------------- */
PD.UPGRADES = [
  { id: 'giap', name: 'Giáp Dày', icon: '❤️', desc: '+1 tim tối đa.', cost: [200, 500, 1000, 1800, 3000] },
  { id: 'bom', name: 'Kho Bom', icon: '💣', desc: '+1 bom mỗi màn.', cost: [250, 700, 1500] },
  { id: 'namcham', name: 'Nam Châm', icon: '🧲', desc: 'Hút xu và vật phẩm từ xa hơn.', cost: [100, 250, 500, 900, 1500] },
  { id: 'kynang', name: 'Nạp Kỹ Năng', icon: '✨', desc: 'Thanh kỹ năng đầy nhanh hơn 10%.', cost: [150, 400, 800, 1400, 2200] },
  { id: 'khoidau', name: 'Khởi Động Mạnh', icon: '💪', desc: 'Bắt đầu màn với thêm 1 cấp sức mạnh.', cost: [600, 2000] },
  { id: 'timmayman', name: 'Tim May Mắn', icon: '🍀', desc: 'Quái rơi tim thường xuyên hơn.', cost: [300, 800, 1600] },
  { id: 'khedrone', name: 'Khe Drone Thứ Hai', icon: '🛸', desc: 'Mang cùng lúc 2 drone.', cost: [1500], need: 'drone2' },
];

/* --------------------------------------------------------------------------
   QUÁI THƯỜNG (12 loại) + hộp tiếp tế
   hp: máu gốc; r: bán kính; mv: kiểu bay; fire: kiểu bắn (minD = độ khó tối thiểu mới bắt đầu bắn)
   gauge: nạp thanh kỹ năng khi hạ; coin: giá trị xu rơi; forms: đội hình hay dùng
   -------------------------------------------------------------------------- */
PD.ENEMIES = {
  ong:      { name: 'Ong Máy', hp: 2, r: 11, speed: 95, mv: 'down', score: 10, coin: 1, gauge: 3,
              forms: ['column', 'row', 'V', 'scatter'], count: [5, 8] },
  chim:     { name: 'Chim Sắt', hp: 4, r: 13, speed: 75, mv: 'sine', score: 20, coin: 1, gauge: 4,
              fire: { p: 'aim', n: 1, cd: 2.4, minD: 0.4 }, forms: ['column', 'sideL', 'sideR'], count: [4, 6] },
  tiemkich: { name: 'Tiêm Kích', hp: 5, r: 13, speed: 120, mv: 'dive', score: 25, coin: 2, gauge: 5,
              fire: { p: 'aim', n: 1, cd: 9, minD: 0.6 }, forms: ['row', 'V'], count: [3, 5] },
  khicau:   { name: 'Khí Cầu', hp: 22, r: 20, speed: 32, mv: 'stop', score: 60, coin: 6, gauge: 10, stay: 7,
              fire: { p: 'ring', n: 8, cd: 3.2, minD: 0.5 }, forms: ['single'], count: [1, 2] },
  phao:     { name: 'Tàu Pháo', hp: 16, r: 16, mv: 'scroll', score: 50, coin: 4, gauge: 8,
              fire: { p: 'aim', n: 3, spread: 0.28, cd: 2.6, minD: 0.35 }, forms: ['ground'], count: [2, 3] },
  min:      { name: 'Mìn Bay', hp: 6, r: 12, speed: 55, mv: 'down', score: 20, coin: 1, gauge: 4,
              deathRing: { n: 8, minD: 0.8 }, forms: ['scatter', 'row'], count: [4, 6] },
  diabay:   { name: 'Đĩa Bay', hp: 9, r: 14, speed: 80, mv: 'zigzag', score: 35, coin: 2, gauge: 6,
              fire: { p: 'fan', n: 3, spread: 0.6, cd: 2.6, minD: 0.5 }, forms: ['column', 'scatter'], count: [3, 5] },
  bo:       { name: 'Bọ Giáp', hp: 26, r: 16, speed: 45, mv: 'down', score: 60, coin: 4, gauge: 9,
              fire: { p: 'aim', n: 2, spread: 0.16, cd: 2.2, minD: 0.5 }, forms: ['row', 'single'], count: [2, 3] },
  nembom:   { name: 'Máy Bay Ném Bom', hp: 45, r: 24, speed: 30, mv: 'stop', score: 100, coin: 8, gauge: 14, stay: 8,
              fire: { p: 'rain', n: 5, cd: 2.4, minD: 0.5 }, forms: ['single'], count: [1, 2] },
  phaodai:  { name: 'Pháo Đài Bay', hp: 70, r: 26, speed: 28, mv: 'stop', score: 150, coin: 12, gauge: 18, stay: 9,
              fire: { p: 'spiral', n: 3, cd: 3.4, minD: 0.6 }, forms: ['single'], count: [1, 1] },
  sua:      { name: 'Sứa Plasma', hp: 12, r: 14, speed: 40, mv: 'blink', score: 45, coin: 3, gauge: 7, stay: 9,
              fire: { p: 'ring', n: 6, cd: 2.8, minD: 0.6 }, forms: ['scatter'], count: [2, 4] },
  thienthach: { name: 'Thiên Thạch', hp: 18, r: 19, speed: 60, mv: 'down', score: 40, coin: 2, gauge: 6,
              split: 'da', forms: ['scatter', 'single'], count: [2, 4] },
  // Mảnh thiên thạch (sinh ra khi thiên thạch vỡ, không tính vào 12 loại)
  da:       { name: 'Mảnh Đá', hp: 4, r: 10, speed: 90, mv: 'down', score: 10, coin: 1, gauge: 2, forms: [], count: [0, 0] },
  // Hộp tiếp tế: không bắn, luôn rơi chữ P (tăng sức mạnh)
  tiepte:   { name: 'Hộp Tiếp Tế', hp: 8, r: 15, speed: 60, mv: 'sine', score: 30, coin: 3, gauge: 5,
              drop: 'P', forms: ['single'], count: [1, 1] },
};

/* --------------------------------------------------------------------------
   TRÙM: 5 trùm chính (màn 6 mỗi vùng) + 5 trùm phụ (màn 3 mỗi vùng)
   phases: danh sách chiêu theo giai đoạn (giai đoạn mới khi mất đủ máu)
   -------------------------------------------------------------------------- */
PD.BOSSES = {
  m1: { name: 'Pháo Hạm Mây', hp: 650, r: 38, shape: 'gunship', c1: '#b0bec5', c2: '#455a64', c3: '#ffca28',
        phases: [['fan', 'ring', 'summon']] },
  b1: { name: 'Đại Bàng Thép', hp: 1500, r: 50, shape: 'eagle', c1: '#cfd8dc', c2: '#37474f', c3: '#ff5252',
        phases: [['fan', 'ring', 'fan', 'summon'], ['wall', 'fan', 'ring', 'burst']] },
  m2: { name: 'Tàu Ngầm Sắt', hp: 900, r: 40, shape: 'sub', c1: '#78909c', c2: '#263238', c3: '#4dd0e1',
        phases: [['burst', 'ring', 'wall']] },
  b2: { name: 'Thuyền Mẹ Bạch Tuộc', hp: 1900, r: 54, shape: 'octo', c1: '#9575cd', c2: '#311b92', c3: '#f48fb1',
        phases: [['spiral', 'fan', 'summon'], ['ring', 'laser', 'spiral', 'wall']] },
  m3: { name: 'Xe Tăng Bay', hp: 1150, r: 40, shape: 'tank', c1: '#d7b46a', c2: '#6d4c41', c3: '#ff7043',
        phases: [['burst', 'fan', 'rain']] },
  b3: { name: 'Bọ Cạp Cát', hp: 2400, r: 56, shape: 'scorpion', c1: '#ffb74d', c2: '#5d4037', c3: '#d50000',
        phases: [['fan', 'spiral', 'burst'], ['laser', 'rain', 'ring', 'wall'], ['spiral', 'laser', 'burst']] },
  m4: { name: 'Người Đá Lửa', hp: 1400, r: 42, shape: 'golem', c1: '#6d4c41', c2: '#3e2723', c3: '#ff9100',
        phases: [['rain', 'ring', 'laser']] },
  b4: { name: 'Rồng Dung Nham', hp: 2900, r: 58, shape: 'dragon', c1: '#e53935', c2: '#4a0d0d', c3: '#ffd54f',
        phases: [['rain', 'spiral', 'fan'], ['laser', 'wall', 'spiral'], ['ring', 'rain', 'laser', 'burst']] },
  m5: { name: 'Mắt Không Gian', hp: 1700, r: 42, shape: 'eye', c1: '#7e57c2', c2: '#1a0033', c3: '#00e5ff',
        phases: [['spiral', 'laser', 'ring']] },
  b5: { name: 'Pháo Đài Hắc Tinh', hp: 3500, r: 62, shape: 'fortress', c1: '#546e7a', c2: '#101820', c3: '#e040fb',
        phases: [['fan', 'ring', 'summon'], ['spiral', 'laser', 'wall'], ['rain', 'spiral', 'burst', 'laser']] },
};

/* --------------------------------------------------------------------------
   VÙNG ĐẤT (5 vùng × 6 màn = 30 màn). Màn 3 = trùm phụ, màn 6 = trùm chính.
   pool: các loại quái xuất hiện, kèm trọng số
   -------------------------------------------------------------------------- */
PD.REGIONS = [
  { id: 'may', name: 'Biển Mây', icon: '☁️', mini: 'm1', boss: 'b1',
    sky1: '#5ec8ff', sky2: '#c8ecff', music: 0,
    pool: { ong: 5, chim: 4, tiemkich: 3, khicau: 1 } },
  { id: 'bien', name: 'Đại Dương', icon: '🌊', mini: 'm2', boss: 'b2',
    sky1: '#0b5d8f', sky2: '#1490c4', music: 1,
    pool: { ong: 3, chim: 3, tiemkich: 3, phao: 3, min: 3, khicau: 1 } },
  { id: 'samac', name: 'Sa Mạc', icon: '🏜️', mini: 'm3', boss: 'b3',
    sky1: '#d9a85b', sky2: '#f0cf8a', music: 2,
    pool: { ong: 2, tiemkich: 3, phao: 3, diabay: 4, bo: 3, min: 2 } },
  { id: 'nuilua', name: 'Núi Lửa', icon: '🌋', mini: 'm4', boss: 'b4',
    sky1: '#2a1210', sky2: '#4a1f14', music: 3,
    pool: { tiemkich: 3, bo: 3, min: 3, nembom: 2, phaodai: 1, diabay: 2, phao: 2 } },
  { id: 'vutru', name: 'Vũ Trụ', icon: '🌌', mini: 'm5', boss: 'b5',
    sky1: '#05030f', sky2: '#1a1040', music: 4,
    pool: { ong: 2, diabay: 3, sua: 4, thienthach: 4, phaodai: 1, nembom: 1, tiemkich: 2 } },
];
PD.LEVELS_PER_REGION = 6;
PD.TOTAL_LEVELS = PD.REGIONS.length * PD.LEVELS_PER_REGION; // 30

/* --------------------------------------------------------------------------
   THÀNH TÍCH (mỗi cái thưởng xu)
   -------------------------------------------------------------------------- */
PD.ACHIEVEMENTS = [
  { id: 'win1', name: 'Cất Cánh!', desc: 'Hoàn thành màn đầu tiên', reward: 50 },
  { id: 'kill100', name: 'Thợ Săn Nhí', desc: 'Hạ 100 quái', reward: 80 },
  { id: 'kill1000', name: 'Phi Công Giỏi', desc: 'Hạ 1.000 quái', reward: 300 },
  { id: 'kill5000', name: 'Át Chủ Bài', desc: 'Hạ 5.000 quái', reward: 1000 },
  { id: 'mini1', name: 'Hạ Trùm Phụ', desc: 'Hạ trùm phụ đầu tiên', reward: 100 },
  { id: 'boss1', name: 'Hạ Trùm Lớn', desc: 'Hạ trùm Đại Bàng Thép', reward: 200 },
  { id: 'boss5', name: 'Anh Hùng Bầu Trời', desc: 'Hạ cả 5 trùm chính', reward: 1500 },
  { id: 'star30', name: 'Ngôi Sao Nhỏ', desc: 'Có 30 sao', reward: 200 },
  { id: 'star60', name: 'Chòm Sao', desc: 'Có 60 sao', reward: 500 },
  { id: 'star90', name: 'Dải Ngân Hà', desc: 'Đủ 90 sao chế độ Thường', reward: 1200 },
  { id: 'star150', name: 'Huyền Thoại', desc: 'Có 150 sao (tính cả Anh Hùng)', reward: 3000 },
  { id: 'nohit', name: 'Không Một Vết Xước', desc: 'Qua màn mà không trúng đạn', reward: 150 },
  { id: 'p5', name: 'Sức Mạnh Tối Đa', desc: 'Đạt sức mạnh cấp 5 trong một màn', reward: 80 },
  { id: 'plane3', name: 'Đội Bay Nhỏ', desc: 'Sở hữu 3 máy bay', reward: 300 },
  { id: 'plane6', name: 'Phi Đội Đầy Đủ', desc: 'Sở hữu cả 6 máy bay', reward: 2000 },
  { id: 'drone4', name: 'Kỹ Sư Drone', desc: 'Mở đủ 4 drone', reward: 600 },
  { id: 'lvl10', name: 'Thợ Máy Bậc Thầy', desc: 'Nâng 1 máy bay lên cấp 10', reward: 800 },
  { id: 'skill30', name: 'Tuyệt Chiêu', desc: 'Dùng kỹ năng đặc biệt 30 lần', reward: 250 },
  { id: 'endless3', name: 'Bền Bỉ', desc: 'Sống 3 phút ở chế độ Vô Tận', reward: 200 },
  { id: 'endless8', name: 'Không Thể Cản', desc: 'Sống 8 phút ở chế độ Vô Tận', reward: 800 },
  { id: 'hero1', name: 'Bước Vào Anh Hùng', desc: 'Qua 1 màn chế độ Anh Hùng', reward: 300 },
  { id: 'heroall', name: 'Bất Khả Chiến Bại', desc: 'Phá đảo chế độ Anh Hùng', reward: 5000 },
];

/* --------------------------------------------------------------------------
   NHIỆM VỤ HẰNG NGÀY (mỗi ngày bốc 3 cái)
   -------------------------------------------------------------------------- */
PD.DAILY = [
  { id: 'kill', name: 'Hạ {n} quái', n: 200, reward: 120 },
  { id: 'kill2', stat: 'kill', name: 'Hạ {n} quái', n: 400, reward: 220 },
  { id: 'clear', name: 'Qua {n} màn', n: 3, reward: 150 },
  { id: 'coin', name: 'Nhặt {n} xu', n: 300, reward: 120 },
  { id: 'boss', name: 'Hạ {n} trùm (trùm phụ cũng tính)', n: 1, reward: 150 },
  { id: 'skill', name: 'Dùng kỹ năng đặc biệt {n} lần', n: 4, reward: 100 },
  { id: 'star3', name: 'Đạt 3 sao ở {n} màn', n: 1, reward: 150 },
  { id: 'endless', name: 'Sống {n} giây ở Vô Tận', n: 120, reward: 150 },
];

/* --------------------------------------------------------------------------
   MẸO hiện trên màn hình chờ
   -------------------------------------------------------------------------- */
PD.TIPS = [
  'Chỉ chấm sáng giữa máy bay mới bị trúng đạn. Hãy luồn lách!',
  'Nhặt chữ P để bắn nhiều tia hơn. Tối đa cấp 5.',
  'Bấm 💣 khi có quá nhiều đạn: xoá sạch đạn trên màn hình.',
  'Hạ quái để nạp thanh kỹ năng đặc biệt, đầy thì bấm ✨.',
  'Nâng cấp máy bay ở Nhà Chứa để bắn mạnh hơn.',
  'Hạ trùm phụ để mở drone phụ trợ mới.',
  'Trùm sắp bắn tia laser sẽ hiện vạch đỏ nhấp nháy: tránh ra ngay!',
  'Khí Cầu và Pháo Đài Bay rơi rất nhiều xu.',
  'Thiên thạch vỡ ra thành mảnh nhỏ, cẩn thận!',
  'Nhiệm vụ hằng ngày đổi mới mỗi ngày, nhớ nhận thưởng.',
];
