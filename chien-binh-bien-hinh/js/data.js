/* =====================================================================
   CHIẾN BINH BIẾN HÌNH: DỮ LIỆU & CÂN BẰNG
   ---------------------------------------------------------------------
   File này chỉ chứa dữ liệu, không có logic. Muốn chỉnh độ khó thì sửa
   khối CB.BAL ngay bên dưới.
   ===================================================================== */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var CB = root.CB = root.CB || {};

  /* Tiền tố khoá localStorage riêng của game */
  CB.SAVE_PREFIX = 'cbbh_';

  /* ==================================================================
     1. KHỐI HẰNG SỐ CÂN BẰNG (chỉnh ở đây)
     ================================================================== */
  CB.BAL = {
    /* --- Người chơi (dạng robot, chưa nâng cấp) --- */
    playerHP: 100,          // máu gốc
    playerSpeed: 200,       // tốc độ chạy (px/giây)
    playerRadius: 18,
    shotDamage: 10,         // sát thương 1 viên đạn
    shotRate: 5,            // số viên mỗi giây
    shotSpeed: 640,
    shotLife: 0.8,          // giây, tầm bắn ≈ speed × life
    autoAimRange: 470,      // tầm tự ngắm của nút "Tự bắn"
    hurtInvuln: 0.45,       // giây bất tử sau khi trúng đòn
    transformTime: 0.32,    // thời gian biến hình
    transformCooldown: 0.45,
    pickupRange: 70,        // tầm hút bu-lông

    /* --- Vạch cam --- */
    orangePerDamage: 0.003, // mỗi điểm sát thương gây ra
    orangeKillMul: 0.35,    // nhân với "orange" của từng loại địch
    orangeHitLoss: 0.0,     // (để 0) trúng đòn có mất vạch cam không

    /* --- Robot khổng lồ --- */
    giantDuration: 14,      // giây
    giantScale: 2.3,
    giantDmgMul: 1.5,       // nhân sát thương viên giữa khi khổng lồ
    giantSideMul: 0.35,     // 2 viên chéo = 35% viên giữa
    giantDmgTaken: 0.35,    // nhận sát thương ×0.35 khi khổng lồ
    giantShotRate: 6,
    giantStompEvery: 2.0,   // giẫm chấn động mỗi 2 giây
    giantStompDmg: 30,
    giantStompRadius: 170,
    bossOrangeMul: 0.55,    // trong trận trùm, vạch cam nạp chậm hơn

    /* --- Phe Hộ Vệ: Lõi Sáng hồi sinh 1 lần mỗi màn --- */
    coreReviveHP: 0.5,
    coreBlastDmg: 80,
    /* --- Phe Hắc Giáp: mạnh hơn nhưng bị Xiềng Điều Khiển --- */
    darkDmgBonus: 0.15,     // +15% sát thương
    controlEvery: 34,       // giây giữa 2 lần bị giật xiềng
    controlTime: 2.4,       // giây đứng khựng
    controlMashCut: 0.3,    // mỗi lần bấm "Phá xiềng" giảm 0,3 giây
    controlShrinkPerLevel: 0.06, // càng về sau ý chí càng mạnh

    /* --- Đường cong độ khó theo màn (0 → 10) ---
       3 màn đầu (≈ 10–15 phút) rất dễ, từ màn 4 tăng rõ rệt. */
    curve: [0.5, 0.6, 0.72, 1.1, 1.24, 1.37, 1.49, 1.6, 1.71, 1.81, 1.9],
    /* hệ số sát thương của địch theo màn (tăng chậm hơn máu) */
    dmgCurve: [0.5, 0.6, 0.7, 1.0, 1.08, 1.16, 1.24, 1.32, 1.4, 1.48, 1.56],
    /* hệ số máu trùm theo màn (trùm tăng chậm hơn quái thường một chút) */
    bossCurve: [0.7, 0.8, 0.9, 1.0, 1.08, 1.16, 1.24, 1.32, 1.4, 1.48, 1.56],
    /* vạch cam cần nạp để hoá khổng lồ (càng cao màn càng dài) */
    need: [80, 90, 100, 130, 145, 155, 170, 180, 195, 210, 230],

    /* --- Sinh quái --- */
    spawnInterval: 1.7,     // giây giữa các đợt sinh ở độ khó 1
    spawnGroupMax: 4,       // tối đa mỗi đợt
    maxAliveBase: 6,
    maxAlivePerCurve: 6,    // + 6 con cho mỗi 1.0 độ khó
    bossSpawnMul: 0.38,     // khi đánh trùm, quái thường sinh ít hơn
    eliteChance: 0.06,      // tỉ lệ quái tinh anh (từ màn 4)
    enemySpeedPerCurve: 0.10,

    /* --- Vùng nguy hiểm (sát thương mỗi giây, nhân theo độ khó) --- */
    lavaDps: 10,
    elecDps: 10,

    /* --- Rơi đồ --- */
    healDropChance: 0.05,
    healAmount: 0.2,        // hồi 20% máu tối đa

    /* --- Thưởng --- */
    clearBonusBase: 60,
    clearBonusPerLevel: 35,
    starBonus: 20,          // mỗi sao

    /* --- Ba mức chơi --- */
    modes: {
      de:    { name: 'Dễ',     hp: 0.7, dmg: 0.55, spawn: 0.8,  bolts: 1.0 },
      thuong:{ name: 'Thường', hp: 1.0, dmg: 1.0,  spawn: 1.0,  bolts: 1.0 },
      kho:   { name: 'Khó',    hp: 1.3, dmg: 1.35, spawn: 1.15, bolts: 1.3 }
    }
  };

  /* ==================================================================
     2. PHE
     ================================================================== */
  CB.FACTIONS = {
    hv: {
      key: 'hv', name: 'Hộ Vệ', hero: 'Chiến Binh Hộ Vệ',
      desc: 'Mang Lõi Sáng trong ngực. Khi hết máu, Lõi Sáng hồi sinh bạn 1 lần mỗi màn.',
      // màu của robot người chơi
      pal: { main: '#2ec4b6', dark: '#1b7f77', light: '#e8f6f5', trim: '#f6f7fb', core: '#ffd166', eye: '#9ff7ff' },
      // màu của quân địch (phe bên kia)
      foe: { main: '#3a3550', dark: '#211d30', light: '#6d5f94', trim: '#8f3bd9', core: '#ff3b5c', eye: '#ff4d6d' }
    },
    hg: {
      key: 'hg', name: 'Hắc Giáp', hero: 'Chiến Binh Hắc Giáp',
      desc: 'Mạnh hơn 15%, nhưng mang Xiềng Điều Khiển của Chúa Tể: thỉnh thoảng bị giật xiềng đứng khựng.',
      pal: { main: '#7d5ba6', dark: '#4a3466', light: '#c7b2e6', trim: '#3d3d4e', core: '#b5ff3d', eye: '#c6ff5e' },
      foe: { main: '#4d8fe0', dark: '#2a5a99', light: '#cfe4ff', trim: '#f2f6ff', core: '#7fe7ff', eye: '#7fe7ff' }
    }
  };
  /* Chúa Tể Hắc Thiết luôn mang màu riêng */
  CB.OVERLORD_PAL = { main: '#2a2526', dark: '#141112', light: '#8a6a4a', trim: '#b08040', core: '#ff2a2a', eye: '#ff3030' };

  /* ==================================================================
     3. VÙNG ĐẤT
     ================================================================== */
  CB.ZONES = [
    { key: 'city',    name: 'Thành Phố Neon',     ground: '#2b303b', ground2: '#353b48', line: '#4a5263',
      obst: 'building', hazard: null,    amb: 'rain',  dark: 0.55, tint: '#1a2140' },
    { key: 'desert',  name: 'Sa Mạc Đỏ',          ground: '#c9784a', ground2: '#d78b5a', line: '#a85d36',
      obst: 'rock',     hazard: 'sand',  amb: 'dust',  dark: 0.0,  tint: '#ffb070' },
    { key: 'dock',    name: 'Hải Cảng Thép',      ground: '#5b6670', ground2: '#66727d', line: '#e0b34a',
      obst: 'container',hazard: 'water', amb: 'spray', dark: 0.22, tint: '#20405a' },
    { key: 'volcano', name: 'Núi Lửa Rực',        ground: '#3a2b2a', ground2: '#463332', line: '#5a3a30',
      obst: 'basalt',   hazard: 'lava',  amb: 'ember', dark: 0.5,  tint: '#401010' },
    { key: 'moon',    name: 'Căn Cứ Mặt Trăng',   ground: '#8a8f99', ground2: '#9aa0aa', line: '#70757f',
      obst: 'module',   hazard: 'elec',  amb: 'mote',  dark: 0.6,  tint: '#101830' },
    { key: 'fort',    name: 'Pháo Đài Hắc Thiết', ground: '#2a2628', ground2: '#332e31', line: '#5a2020',
      obst: 'pillar',   hazard: 'lava',  amb: 'spark', dark: 0.62, tint: '#300808' }
  ];

  /* ==================================================================
     4. QUÂN ĐỊCH (chỉ số gốc ở độ khó 1.0)
     hp: máu, spd: tốc độ, r: bán kính, dmg: sát thương,
     orange: vạch cam khi hạ, bolts: bu-lông rơi ra
     ================================================================== */
  CB.ENEMIES = {
    grunt:    { name: 'Lính Rỉ Sét',  hp: 30, spd: 92,  r: 15, dmg: 10, orange: 2.0, bolts: 2, ai: 'chase' },
    shooter:  { name: 'Xạ Thủ',       hp: 24, spd: 78,  r: 15, dmg: 8,  orange: 2.2, bolts: 3, ai: 'kite', fire: 1.6, range: 360, bspd: 260 },
    bomber:   { name: 'Bọ Nổ',        hp: 14, spd: 165, r: 12, dmg: 16, orange: 1.8, bolts: 2, ai: 'bomber', blast: 62 },
    drone:    { name: 'Phi Đĩa',      hp: 22, spd: 125, r: 14, dmg: 7,  orange: 2.2, bolts: 3, ai: 'orbit', fire: 1.9, bspd: 240, fly: true },
    shield:   { name: 'Khiên Thủ',    hp: 60, spd: 66,  r: 18, dmg: 12, orange: 3.0, bolts: 4, ai: 'chase', shield: true },
    mortar:   { name: 'Pháo Thủ',     hp: 40, spd: 52,  r: 17, dmg: 15, orange: 3.0, bolts: 4, ai: 'mortar', fire: 3.4, blast: 58 },
    charger:  { name: 'Xe Ủi Mini',   hp: 55, spd: 80,  r: 18, dmg: 16, orange: 3.0, bolts: 4, ai: 'charger' },
    sniper:   { name: 'Tia Laser',    hp: 30, spd: 64,  r: 15, dmg: 14, orange: 3.0, bolts: 4, ai: 'sniper', fire: 4.6 },
    engineer: { name: 'Kỹ Sư',        hp: 36, spd: 72,  r: 15, dmg: 6,  orange: 3.2, bolts: 5, ai: 'engineer' },
    turret:   { name: 'Tháp Pháo',    hp: 70, spd: 0,   r: 19, dmg: 8,  orange: 2.6, bolts: 3, ai: 'turret', fire: 2.4, bspd: 220 }
  };
  /* loại địch mở dần theo màn (index màn → danh sách) */
  CB.ENEMY_UNLOCK = [
    ['grunt', 'shooter'],
    ['grunt', 'shooter', 'bomber'],
    ['grunt', 'shooter', 'bomber', 'drone'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger', 'sniper'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger', 'sniper', 'engineer'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger', 'sniper', 'engineer'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger', 'sniper', 'engineer'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger', 'sniper', 'engineer'],
    ['grunt', 'shooter', 'bomber', 'drone', 'shield', 'mortar', 'charger', 'sniper', 'engineer']
  ];
  /* trọng số xuất hiện */
  CB.ENEMY_WEIGHT = { grunt: 10, shooter: 7, bomber: 5, drone: 5, shield: 4, mortar: 3, charger: 3, sniper: 2.5, engineer: 1.6, turret: 0 };

  /* ==================================================================
     5. TRÙM
     Tên khác nhau tuỳ phe địch (hv: địch là Hắc Giáp, hg: địch là Hộ Vệ)
     ================================================================== */
  CB.BOSSES = {
    captain:  { names: { hv: 'Đội Trưởng Rỉ Sét', hg: 'Đội Trưởng Khiên Bạc' }, hp: 2400, r: 30, spd: 95,  dmg: 14, orange: 0, bolts: 30 },
    scorpion: { names: { hv: 'Bọ Cạp Thép',       hg: 'Thiết Giáp Bạc' },      hp: 4200, r: 44, spd: 85,  dmg: 18, bolts: 60 },
    eagle:    { names: { hv: 'Đại Bàng Sắt',      hg: 'Chim Ưng Trắng' },      hp: 3800, r: 40, spd: 210, dmg: 16, bolts: 60, fly: true },
    dozer:    { names: { hv: 'Máy Ủi Khổng Lồ',   hg: 'Búa Tạ Xanh' },         hp: 4800, r: 46, spd: 70,  dmg: 22, bolts: 70 },
    spider:   { names: { hv: 'Nhện Pháo Đài',     hg: 'Pháo Đài Di Động' },    hp: 4600, r: 48, spd: 48,  dmg: 18, bolts: 70 },
    twins:    { names: { hv: 'Song Sinh Sấm Sét', hg: 'Song Kiếm Hộ Vệ' },     hp: 2600, r: 36, spd: 115, dmg: 16, bolts: 45 },
    overlord: { names: { hv: 'Chúa Tể Hắc Thiết', hg: 'Chúa Tể Hắc Thiết' },   hp: 7000, r: 58, spd: 105, dmg: 18, bolts: 200 }
  };

  /* ==================================================================
     6. MÀN CHƠI (mỗi phe 10 màn + trận chung kết)
     ================================================================== */
  var HV_LEVELS = [
    { name: 'Phố Đêm Báo Động',  zone: 0, bosses: [['captain', 1]],
      story: 'Quân Hắc Giáp tràn vào Thành Phố Neon! Hạ địch để nạp đầy vạch cam rồi hoá khổng lồ.' },
    { name: 'Cầu Vượt Neon',     zone: 0, bosses: [['scorpion', 1]],
      story: 'Bọ Cạp Thép chặn đường cầu vượt. Đừng đứng trước cái đuôi laser của nó!' },
    { name: 'Cồn Cát Đỏ',        zone: 1, bosses: [['captain', 2]],
      story: 'Cát lún làm bạn chậm lại. Biến thành xe để chạy nhanh qua.' },
    { name: 'Hẻm Núi Gió',       zone: 1, bosses: [['eagle', 1]],
      story: 'Đại Bàng Sắt lao xuống từ trên trời. Nhìn vạch đỏ để né đòn bổ nhào!' },
    { name: 'Bến Container',     zone: 2, bosses: [['dozer', 1]],
      story: 'Máy Ủi Khổng Lồ húc mọi thứ. Để nó đâm vào tường rồi bắn vào lúc nó choáng.' },
    { name: 'Cần Cẩu Khổng Lồ',  zone: 2, bosses: [['captain', 3]],
      story: 'Quân địch ngày càng đông. Nâng cấp ở Xưởng nếu thấy khó nhé.' },
    { name: 'Dòng Dung Nham',    zone: 3, bosses: [['spider', 1]],
      story: 'Nhện Pháo Đài bắn mưa đạn pháo. Đứng ngoài vòng tròn đỏ!' },
    { name: 'Miệng Núi Lửa',     zone: 3, bosses: [['twins', 1], ['twins', 1]],
      story: 'Hai anh em Song Sinh Sấm Sét nối tia điện với nhau. Đừng chạy giữa hai đứa!' },
    { name: 'Trạm Mặt Trăng',    zone: 4, bosses: [['dozer', 2], ['spider', 2]],
      story: 'Hai trùm cùng lúc trên Mặt Trăng! Sàn điện bật tắt liên tục.' },
    { name: 'Bệ Phóng Vũ Trụ',   zone: 4, bosses: [['scorpion', 2], ['eagle', 2]],
      story: 'Trận cuối trước Pháo Đài. Lõi Sáng của bạn đang rực sáng hơn bao giờ hết.' },
    { name: 'Chung Kết: Pháo Đài Hắc Thiết', zone: 5, bosses: [['overlord', 1]], final: true,
      story: 'Chúa Tể Hắc Thiết đang chờ. Nạp đầy vạch cam, hoá khổng lồ và cứu thành phố!' }
  ];
  var HG_LEVELS = [
    { name: 'Lệnh Đầu Tiên',     zone: 4, bosses: [['captain', 1]],
      story: 'Chúa Tể ra lệnh: chiếm Căn Cứ Mặt Trăng. Chiếc xiềng trên cổ bạn khẽ rung.' },
    { name: 'Ăng-ten Bạc',        zone: 4, bosses: [['scorpion', 1]],
      story: 'Thiết Giáp Bạc canh giữ ăng-ten. Khi bị giật xiềng, bấm liên tục nút Phá Xiềng!' },
    { name: 'Lòng Núi Lửa',       zone: 3, bosses: [['captain', 2]],
      story: 'Dung nham rất nóng. Biến thành Phi Cơ để bay qua (mở ở màn 6).' },
    { name: 'Thác Lửa',           zone: 3, bosses: [['eagle', 1]],
      story: 'Chim Ưng Trắng bổ nhào rất nhanh. Bạn nghe tiếng Chúa Tể cười trong đầu…' },
    { name: 'Cảng Đêm',           zone: 2, bosses: [['dozer', 1]],
      story: 'Búa Tạ Xanh mạnh như xe tải. Hãy để nó tự đâm vào container.' },
    { name: 'Kho Vũ Khí',         zone: 2, bosses: [['captain', 3]],
      story: 'Bạn bắt đầu thấy xiềng lỏng ra. Ý chí của bạn đang mạnh lên.' },
    { name: 'Bão Cát',            zone: 1, bosses: [['spider', 1]],
      story: 'Pháo Đài Di Động bắn đạn pháo khắp sa mạc. Né vòng tròn đỏ!' },
    { name: 'Thung Lũng Đá',      zone: 1, bosses: [['twins', 1], ['twins', 1]],
      story: 'Song Kiếm Hộ Vệ nối tia điện. Chúa Tể nghi ngờ bạn ngày càng mạnh…' },
    { name: 'Đại Lộ Neon',        zone: 0, bosses: [['dozer', 2], ['spider', 2]],
      story: 'Hai trùm Hộ Vệ cùng lúc! Thành phố sáng rực ánh đèn.' },
    { name: 'Tháp Trung Tâm',     zone: 0, bosses: [['scorpion', 2], ['eagle', 2]],
      story: 'Thắng trận này, Chúa Tể sẽ gọi bạn về Pháo Đài. Chắc chắn không phải để khen thưởng.' },
    { name: 'Chung Kết: Ngai Vàng Hắc Thiết', zone: 5, bosses: [['overlord', 1]], final: true,
      story: 'Chúa Tể sợ bạn mạnh hơn hắn. Hắn sẽ khống chế, vô hiệu hoá và tháo rời bạn… nếu bạn để yên!' }
  ];
  CB.LEVELS = { hv: HV_LEVELS, hg: HG_LEVELS };

  /* Mở khoá theo màn đã thắng (index màn vừa thắng → mở) */
  CB.UNLOCKS = {
    0: { skill: 'missiles' },
    1: { veh: 'truck' },
    2: { skill: 'shield' },
    3: { skill: 'shock', upg: 'triple' },
    4: { veh: 'jet' },
    5: { skill: 'emp' },
    6: { skill: 'turret', upg: 'pierce' },
    7: { veh: 'tank' },
    8: { skill: 'heal' }
  };

  /* ==================================================================
     7. DẠNG XE (biến hình)
     ================================================================== */
  CB.VEHICLES = {
    racer: { name: 'Xe Đua',  desc: 'Nhanh nhất. Húc nhẹ.',                          spd: 2.0, ram: 1.0, armor: 0.85, gun: null },
    truck: { name: 'Xe Tải',  desc: 'Húc cực mạnh, chịu đòn tốt (nhận 50% sát thương).', spd: 1.6, ram: 2.4, armor: 0.5, gun: null },
    jet:   { name: 'Phi Cơ',  desc: 'Bay qua chướng ngại, dung nham, nước. Bắn đạn đôi.', spd: 1.8, ram: 0.6, armor: 0.9, gun: 'twin', fly: true },
    tank:  { name: 'Xe Tăng', desc: 'Chậm, bắn đạn pháo nổ lan, nhận 65% sát thương.',  spd: 1.3, ram: 1.4, armor: 0.65, gun: 'cannon' }
  };
  CB.VEH_ORDER = ['racer', 'truck', 'jet', 'tank'];

  /* ==================================================================
     8. KỸ NĂNG CHỦ ĐỘNG (chọn 2 ô)
     ================================================================== */
  CB.SKILLS = {
    missiles: { name: 'Tên Lửa Đàn',    icon: '🚀', cd: 9,  desc: '6 tên lửa tự tìm địch.' },
    shield:   { name: 'Khiên Năng Lượng', icon: '🛡️', cd: 14, desc: 'Chặn 60 sát thương trong 5 giây.' },
    shock:    { name: 'Sóng Chấn',      icon: '💥', cd: 8,  desc: 'Đẩy lùi và gây sát thương quanh bạn.' },
    emp:      { name: 'Lựu Đạn EMP',    icon: '⚡', cd: 12, desc: 'Làm choáng địch trong vùng 2,5 giây.' },
    turret:   { name: 'Tháp Pháo Phụ',   icon: '🗼', cd: 18, desc: 'Đặt tháp pháo bắn giúp trong 10 giây.' },
    heal:     { name: 'Hồi Phục',       icon: '💚', cd: 22, desc: 'Hồi 30% máu trong 3 giây.' }
  };
  CB.SKILL_ORDER = ['missiles', 'shield', 'shock', 'emp', 'turret', 'heal'];

  /* ==================================================================
     9. NÂNG CẤP Ở XƯỞNG (mua bằng bu-lông)
     cost[i] = giá để lên cấp i+1
     ================================================================== */
  CB.UPGRADES = {
    armor:  { name: 'Giáp Thép',      icon: '🛡', desc: '+20 máu tối đa',           cost: [55, 100, 155, 225, 320, 450] },
    gun:    { name: 'Nòng Súng',      icon: '🔫', desc: '+15% sát thương',           cost: [70, 120, 180, 265, 380, 520] },
    rate:   { name: 'Bộ Nạp Đạn',     icon: '⚙', desc: '+10% tốc độ bắn',          cost: [85, 155, 240, 350, 490] },
    engine: { name: 'Động Cơ',        icon: '🔧', desc: '+6% tốc độ chạy',          cost: [65, 125, 210, 320] },
    orange: { name: 'Tụ Năng Cam',    icon: '🟧', desc: '+10% tốc độ nạp vạch cam', cost: [85, 155, 250, 380, 530] },
    giant:  { name: 'Lò Khổng Lồ',    icon: '🤖', desc: '+3 giây khổng lồ, +10% sát thương khi khổng lồ', cost: [125, 240, 390, 590] },
    ram:    { name: 'Mũi Xe Gai',     icon: '🚗', desc: '+35% sát thương húc',      cost: [55, 110, 195, 310] },
    magnet: { name: 'Nam Châm',       icon: '🧲', desc: '+40% tầm hút bu-lông',     cost: [50, 100, 170] },
    triple: { name: 'Đạn Chia Ba',    icon: '🔱', desc: 'Thêm 2 viên chéo (40% → 55% → 70% sát thương)', cost: [210, 365, 560], locked: true },
    pierce: { name: 'Đạn Xuyên',      icon: '➶', desc: 'Đạn xuyên qua thêm 1 địch mỗi cấp', cost: [280, 475, 700], locked: true }
  };
  CB.UPG_ORDER = ['armor', 'gun', 'rate', 'engine', 'orange', 'giant', 'ram', 'magnet', 'triple', 'pierce'];

  /* ==================================================================
     10. CỐT TRUYỆN
     ================================================================== */
  CB.STORY = {
    hv: {
      intro: [
        'Thành Phố Neon đang bị đạo quân Hắc Giáp tấn công.',
        'Bạn là một Chiến Binh Hộ Vệ. Trong ngực bạn có Lõi Sáng: khi bạn gục ngã, nó sẽ hồi sinh bạn một lần mỗi màn.',
        'Hạ địch để nạp đầy VẠCH CAM. Khi vạch cam lên tới trên cùng, bạn hoá thành ROBOT KHỔNG LỒ và bước vào trận chung kết của màn!'
      ],
      preFinal: ['Lõi Sáng trong ngực bạn bừng sáng…', 'Toàn bộ năng lượng dồn vào bạn. HOÁ KHỔNG LỒ!'],
      ending: [
        'Chúa Tể Hắc Thiết gục ngã! Xiềng xích của hắn vỡ tan.',
        'Lõi Sáng toả ánh vàng khắp Thành Phố Neon. Người dân reo hò.',
        'Bạn đã trở thành Huyền Thoại Hộ Vệ!'
      ]
    },
    hg: {
      intro: [
        'Bạn là một Chiến Binh Hắc Giáp, mạnh mẽ và đáng sợ.',
        'Nhưng trên cổ bạn là Xiềng Điều Khiển của Chúa Tể Hắc Thiết. Thỉnh thoảng hắn giật xiềng khiến bạn đứng khựng: hãy bấm liên tục nút PHÁ XIỀNG!',
        'Hạ địch để nạp đầy VẠCH CAM, hoá ROBOT KHỔNG LỒ, và chờ ngày đủ mạnh để lật đổ Chúa Tể.'
      ],
      preFinal: [
        'Chúa Tể Hắc Thiết giơ tay. Xiềng Điều Khiển siết chặt!',
        'Hắn ĐIỀU KHIỂN bạn… rồi VÔ HIỆU HOÁ bạn. Mọi đèn trong người bạn tắt dần.',
        '"Tháo rời nó ra!" Chúa Tể ra lệnh. Những cánh tay máy bắt đầu XỬ LÝ bạn…',
        'Không! Ý chí của bạn mạnh hơn xiềng xích. Bấm liên tục để PHÁ XIỀNG!'
      ],
      ending: [
        'Chúa Tể Hắc Thiết gục ngã trước chính chiến binh của hắn!',
        'Bạn nhặt chiếc vương miện sừng đen và đội lên đầu.',
        'Từ nay, BẠN là Chúa Tể Hắc Thiết thật sự!'
      ]
    }
  };
})();
