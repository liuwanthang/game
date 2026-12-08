/* =====================================================================
   TRUYỀN THUYẾT THÁNH GIÓNG — DỮ LIỆU GAME & CÂN BẰNG
   ---------------------------------------------------------------------
   File này chỉ chứa dữ liệu, không có logic. Muốn chỉnh độ khó, giá
   tiền, máu quái… hãy sửa khối TG.BALANCE ngay bên dưới.
   ===================================================================== */
'use strict';
var TG = (typeof window !== 'undefined' ? window : globalThis).TG = {};

/* ---------------------------------------------------------------------
   1. KHỐI HẰNG SỐ CÂN BẰNG (chỉnh độ khó ở đây)
   Đơn vị: 1 ô = 16px, máu tính bằng "nửa tim" (1 tim = 2 máu).
   Độ khó theo "bậc" (tier): bậc 1–2 = Làng Phù Đổng, Đồng Lúa và 2 hang
   đầu (khoảng 30% đầu game, dễ làm quen). Từ bậc 3 (Rừng Thẳm, Hang Dơi)
   trở đi quái đánh đau gấp đôi, nhanh hơn, đông hơn và biết bắn.
   --------------------------------------------------------------------- */
TG.BALANCE = {
  // --- Người chơi ---
  START_HEARTS: 3,          // số tim khi bắt đầu
  MAX_HEARTS: 20,
  PLAYER_SPEED: 68,         // px/giây
  HORSE_SPEED_MUL: 1.3,     // có Ngựa Sắt chạy nhanh hơn
  SWIM_SPEED_MUL: 0.6,      // bơi chậm hơn đi bộ
  INVULN_TIME: 1.0,         // giây bất tử sau khi bị đánh
  KNOCKBACK_SPEED: 150,
  KNOCKBACK_TIME: 0.15,

  // --- Vũ khí & bảo vật ---
  STAFF_DAMAGE: 1,          // sát thương gậy tre
  STAFF_UPGRADE_DMG: 1,     // mỗi lần mài gậy +1
  IRON_STAFF_MUL: 2,        // Roi Sắt nhân đôi sát thương
  ATTACK_TIME: 0.24,        // thời gian vung gậy
  ATTACK_COOLDOWN: 0.1,
  HAT_RANGE: 84,            // Nón Lá bay xa (px)
  HAT_SPEED: 190,
  HAT_STUN: 1.8,            // giây choáng khi trúng Nón Lá
  HAT_DMG_FLY: 1,           // Nón Lá gây sát thương lên ong, dơi
  LAMP_COOLDOWN: 0.45,
  LAMP_RANGE: 30,           // lửa đèn bay xa (px)
  LAMP_DMG: 1,
  HORSE_FLAME_MUL: 2,       // có Ngựa Sắt thì lửa mạnh gấp đôi
  JUMP_DIST: 34,            // Giày Cỏ nhảy xa ~2 ô
  JUMP_TIME: 0.38,
  FALL_DAMAGE: 1,           // rơi xuống vực mất nửa tim
  ARMOR_MUL: 0.5,           // Áo Giáp Sắt giảm nửa sát thương
  LIFT_TIME: 0.3,           // giữ hướng vào tảng đá bao lâu thì nhấc được
  PUSH_TIME: 0.3,           // đẩy khối đá nhẹ

  // --- Bậc độ khó (chỉ số 1..7) ---
  //            -    1     2     3     4     5     6     7
  TIER_HP:    [0,   1,  1.3,    2,  2.6,  3.2,    4,    5],   // nhân máu quái
  TIER_SPD:   [0, 0.8,  0.9, 1.15, 1.25, 1.35, 1.45, 1.55],   // nhân tốc độ quái
  TIER_DMG:   [0,   1,    1,    2,    2,    3,    4,    5],   // sát thương (nửa tim)
  TIER_SHOOT: [0,   0,  0.6,    1,  1.1,  1.25, 1.35, 1.5],   // tần suất bắn (0 = không bắn)
  ROOM_ENEMIES: [0, 2,    3,    4,    4,    5,    6,    6],   // số quái mỗi phòng hang
  OW_ENEMIES:   [0, 2,    3,    3,    4,    4,    5,    5],   // số quái mỗi màn ngoài trời

  // --- Rơi đồ ---
  DROP_HEART: 0.2,
  DROP_COIN: 0.42,
  DROP_COIN5: 0.12,
  BUSH_DROP: 0.18,          // chém bụi cỏ rơi đồ
  POT_DROP: 0.5,            // đập chum rơi đồ
  DROP_LIFE: 9,             // giây đồ rơi tồn tại

  // --- Trùm (máu tính theo số đòn gậy tre gốc) ---
  BOSS_HP: { retre: 10, honden: 14, doichua: 36, trauda: 36, thuongluong: 56, hotinh: 80, giacan: 120 },
  BOSS_DMG: { retre: 1, honden: 1, doichua: 2, trauda: 3, thuongluong: 3, hotinh: 4, giacan: 4 },

  // --- Kinh tế ---
  MAX_COINS: 999,
  PRICE_POTION: 40,         // đổ đầy 1 bình thuốc
  PRICE_SHARPEN: [120, 300],// mài gậy lần 1, 2
  DEATH_COIN_LOSS: 0.1,     // ngất đi mất 10% tiền

  // --- Rèn đồ (số Mảnh Sắt Thần cần có) ---
  FORGE_STAFF: 2, FORGE_ARMOR: 4, FORGE_HORSE: 6,
};

/* ---------------------------------------------------------------------
   2. KÍCH THƯỚC MÀN HÌNH
   --------------------------------------------------------------------- */
TG.TS = 16;          // cỡ ô (px)
TG.COLS = 17;        // số ô ngang mỗi màn
TG.ROWS = 11;        // số ô dọc mỗi màn
TG.W = TG.TS * TG.COLS; // 272
TG.H = TG.TS * TG.ROWS; // 176

/* ---------------------------------------------------------------------
   3. BẢO VẬT
   active: dùng bằng nút "Đồ" (K); passive: có là dùng.
   --------------------------------------------------------------------- */
TG.ITEMS = {
  non:   { name: 'Nón Lá',       active: true,  desc: 'Ném bay xa rồi quay về. Làm quái choáng, bấm công tắc ở xa, gom đồ rơi.' },
  den:   { name: 'Đèn Dầu',      active: true,  desc: 'Phun lửa nhỏ: đốt bụi gai, mạng nhện, thắp đuốc. Soi sáng hang tối.' },
  giay:  { name: 'Giày Cỏ',      active: true,  desc: 'Nhảy xa 2 ô, vượt qua vực và hố.' },
  gang:  { name: 'Găng Đồng',    active: false, desc: 'Đi vào tảng đá lớn để nhấc lên và ném đi.' },
  phao:  { name: 'Phao Bầu',     active: false, desc: 'Bơi qua sông hồ nước sâu (không đánh được khi bơi).' },
  roi:   { name: 'Roi Sắt',      active: false, desc: 'Sát thương gấp đôi, đập vỡ đá nứt.' },
  giap:  { name: 'Áo Giáp Sắt',  active: false, desc: 'Giảm một nửa sát thương nhận vào.' },
  ngua:  { name: 'Ngựa Sắt',     active: false, desc: 'Chạy nhanh hơn, lửa đèn mạnh gấp đôi, phá được cổng Thành Giặc Ân.' },
};
TG.ACTIVE_ORDER = ['non', 'den', 'giay'];

/* ---------------------------------------------------------------------
   4. QUÁI (12 loại). hp/spd/dmg là chỉ số gốc, nhân theo bậc ở trên.
   ai: kiểu hành động (xem js/engine.js)
   --------------------------------------------------------------------- */
TG.ENEMIES = {
  chuot:   { name: 'Chuột Đồng',   hp: 1, spd: 34, dmg: 1, ai: 'wander',  r: 5 },
  ran:     { name: 'Rắn Xanh',     hp: 2, spd: 26, dmg: 1, ai: 'dasher',  r: 6 },
  ong:     { name: 'Ong Vò Vẽ',    hp: 1, spd: 44, dmg: 1, ai: 'buzz',    r: 5, fly: true },
  nhen:    { name: 'Nhện Độc',     hp: 2, spd: 0,  dmg: 1, ai: 'hopper',  r: 6 },
  matroi:  { name: 'Ma Trơi',      hp: 2, spd: 20, dmg: 1, ai: 'wisp',    r: 6, fly: true },
  doi:     { name: 'Dơi',          hp: 1, spd: 60, dmg: 1, ai: 'bat',     r: 5, fly: true },
  linh:    { name: 'Lính Giặc Ân', hp: 4, spd: 30, dmg: 1, ai: 'soldier', r: 6, shield: true },
  cungthu: { name: 'Cung Thủ Ân',  hp: 3, spd: 26, dmg: 1, ai: 'archer',  r: 6 },
  cocda:   { name: 'Cóc Đá',       hp: 4, spd: 0,  dmg: 1, ai: 'hopper',  r: 7, armor: true },
  cua:     { name: 'Cua Đá',       hp: 3, spd: 40, dmg: 1, ai: 'crab',    r: 6 },
  ranuoc:  { name: 'Rắn Nước',     hp: 2, spd: 0,  dmg: 1, ai: 'turret',  r: 6, water: true },
  khi:     { name: 'Khỉ Ném Đá',   hp: 3, spd: 34, dmg: 1, ai: 'thrower', r: 6 },
};

/* ---------------------------------------------------------------------
   5. VÙNG ĐẤT (6 vùng) & BẢN ĐỒ THẾ GIỚI
   Mỗi ký tự là 1 màn hình: số = vùng, '.' = không có.
   --------------------------------------------------------------------- */
TG.REGIONS = {
  1: { name: 'Làng Phù Đổng', tier: 1, color: '#7fbf4d', pool: ['chuot', 'ran', 'chuot', 'ong'] },
  2: { name: 'Đồng Lúa Sông Đuống', tier: 2, color: '#c9c45a', pool: ['chuot', 'ran', 'ong', 'cua'] },
  3: { name: 'Rừng Thẳm', tier: 3, color: '#3f7a3a', pool: ['nhen', 'doi', 'matroi', 'linh'] },
  4: { name: 'Núi Đá Vôi', tier: 4, color: '#9c9486', pool: ['cocda', 'khi', 'doi', 'cungthu'] },
  5: { name: 'Hồ Tây', tier: 5, color: '#4a9bc9', pool: ['cua', 'ranuoc', 'linh', 'ong', 'cungthu'] },
  6: { name: 'Núi Sóc', tier: 6, color: '#b9785a', pool: ['linh', 'cungthu', 'khi', 'cocda', 'matroi'] },
};
TG.WORLD = [
  '44.666..',
  '44336655',
  '4.333.55',
  '11311225',
  '11111222',
  '.111.22.',
];
TG.WORLD_W = 8; TG.WORLD_H = 6;
TG.START = { rx: 3, ry: 4, x: 8, y: 6 }; // nhà Gióng

// Kiểu cảnh vật của từng màn
TG.biomeOf = function (rx, ry) {
  var r = TG.WORLD[ry][rx];
  if (rx === 3 && ry === 0) return 'fort';
  if (r === '1') return rx <= 1 ? 'bamboo' : 'village';
  return { 2: 'field', 3: 'forest', 4: 'rock', 5: 'lake', 6: 'mountain' }[r];
};
// Màn an toàn (không có quái)
TG.SAFE_SCREENS = { '2,4': 1, '3,4': 1 };

// Đường nối giữa các vùng có chướng ngại cần bảo vật.
// gate: O = sông có cầu, bấm công tắc bằng Nón Lá; T = bụi gai (Đèn Dầu);
//       J = vực (Giày Cỏ); B = tảng đá (Găng Đồng); W = nước sâu (Phao Bầu)
TG.LINKS = [
  { a: [4, 4], b: [5, 4], gate: 'O' },
  { a: [3, 3], b: [3, 2], gate: 'T' },
  { a: [2, 1], b: [1, 1], gate: 'J' },
  { a: [7, 4], b: [7, 3], gate: 'B' },
  { a: [6, 1], b: [5, 1], gate: 'W' },
];

/* ---------------------------------------------------------------------
   6. ĐỒ VẬT TRÊN BẢN ĐỒ THẾ GIỚI
   dungeon: cửa hang (gate = chướng ngại trước cửa, C = đá nứt, F = cổng thành)
   houses: nhà (4x3 ô); heart: mảnh tim trong "ô bí mật" có rào chắn
   pond: ao nước 3x2 (cho hoa sen)
   --------------------------------------------------------------------- */
TG.FEATURES = {
  '0,4': { dungeon: 'd1', at: [3, 2] },
  '6,5': { dungeon: 'd2', at: [13, 2] },
  '3,1': { dungeon: 'd3' },
  '0,0': { dungeon: 'd4', gate: 'C' },
  '7,1': { dungeon: 'd5', pond: [4, 8] },
  '5,0': { dungeon: 'd6' },
  '3,0': { dungeon: 'd7', gate: 'F' },
  '3,4': { houses: [{ x: 2, y: 1, kind: 'home' }, { x: 11, y: 1, kind: 'smith' }] },
  '2,4': { houses: [{ x: 2, y: 1, kind: 'shop' }, { x: 11, y: 1, kind: 'hall' }, { x: 11, y: 7, kind: 'tea' }] },
  '1,5': { heart: { id: 'ow1', gate: 'T', x: 4, y: 8 } },
  '0,3': { heart: { id: 'ow2', gate: 'J', x: 4, y: 3 } },
  '6,3': { heart: { id: 'ow3', gate: 'C', x: 12, y: 8 } },
  '5,5': { heart: { id: 'ow4', gate: 'W', x: 4, y: 8 } },
  '4,2': { heart: { id: 'ow5', gate: 'B', x: 12, y: 3 } },
  '0,2': { heart: { id: 'ow6', gate: 'B', x: 4, y: 8 } },
  '7,2': { heart: { id: 'ow7', gate: 'W', x: 12, y: 8 }, pond: [4, 3] },
  '4,1': { heart: { id: 'ow8', gate: 'C', x: 4, y: 3 } },
  '6,2': { pond: [4, 8] },
  '6,1': { pond: [12, 8] },
};

/* ---------------------------------------------------------------------
   7. HANG ĐỘNG (6 hang + Thành Giặc Ân)
   Sơ đồ: ô ở vị trí chẵn là phòng, ký tự giữa 2 phòng là cửa nối.
   Phòng: e=lối vào, n=thường, c=đánh nhau (đóng cửa), k=đánh xong có chìa,
          p=đẩy đá lên nút → chìa, t=thắp đuốc → chìa, d=phòng tối có chìa,
          g=bẫy lưỡi dao, i=rương bảo vật, B=rương chìa trùm, b=trùm,
          h=rương mảnh tim, z=rương tiền
   Cửa:  -,| = mở; L = khoá (chìa nhỏ); X = cửa trùm; O = song sắt (bấm
         công tắc bằng Nón Lá); J = hố trước cửa (Giày Cỏ); C = tường nứt
         (Roi Sắt); T = mạng nhện (Đèn Dầu); H = tảng đá (Găng Đồng);
         W = nước sâu (Phao Bầu)
   --------------------------------------------------------------------- */
TG.DUNGEONS = {
  d1: {
    name: 'Hang Rừng Tre', tier: 1, item: 'non', boss: 'retre', screen: [0, 4],
    pool: ['chuot', 'ran', 'nhen'], wall: '#5d7a3a', floor: '#c7b98a', accent: '#8bb04a',
    map: [
      '    b  ',
      '    X  ',
      '    B  ',
      '    O  ',
      '  i-cLz',
      '    L  ',
      '  k-n-p',
      '    |  ',
      '    e  ',
    ],
  },
  d2: {
    name: 'Miếu Đồng Lúa', tier: 2, item: 'den', boss: 'honden', screen: [6, 5],
    pool: ['ran', 'ong', 'matroi', 'chuot'], wall: '#8a5a3a', floor: '#d9c08f', accent: '#c94f3a',
    map: [
      '    b  ',
      '    X  ',
      '    B z',
      '    T L',
      't-i g-k',
      '  | L  ',
      '  dLc p',
      '    | |',
      '  k-e-n',
    ],
  },
  d3: {
    name: 'Hang Dơi Rừng Thẳm', tier: 3, item: 'giay', boss: 'doichua', screen: [3, 1],
    pool: ['doi', 'nhen', 'matroi', 'linh'], wall: '#3a3550', floor: '#6d6880', accent: '#8f6fc4',
    map: [
      '      b',
      '      X',
      '  z gJB',
      '  J L  ',
      'hJiLc-p',
      '    L  ',
      '  t-d-k',
      '    |  ',
      '    e  ',
    ],
  },
  d4: {
    name: 'Mỏ Đá Vôi', tier: 4, item: 'gang', boss: 'trauda', screen: [0, 0],
    pool: ['cocda', 'linh', 'cungthu', 'nhen', 'doi'], wall: '#6b655c', floor: '#aaa293', accent: '#d9a441',
    map: [
      '    bXB',
      '      H',
      'hHi   k',
      '  L   J',
      '  g-kLc',
      '    L  ',
      '  kCnJp',
      '    |  ',
      '    e  ',
    ],
  },
  d5: {
    name: 'Thủy Cung Hồ Tây', tier: 5, item: 'phao', boss: 'thuongluong', screen: [7, 1],
    pool: ['cua', 'ranuoc', 'linh', 'cua', 'ong'], wall: '#2f6b7a', floor: '#86b7b0', accent: '#5fd0d8',
    map: [
      '    BXb',
      '    W  ',
      'hWi g k',
      '  L L W',
      't-d-c-c',
      '    L  ',
      '  k-nHp',
      '    |  ',
      '    e  ',
    ],
  },
  d6: {
    name: 'Đền Núi Sóc', tier: 6, item: null, boss: 'hotinh', screen: [5, 0],
    pool: ['linh', 'cungthu', 'cocda', 'khi', 'matroi', 'doi'], wall: '#7a3f2f', floor: '#c49a74', accent: '#e0b040',
    map: [
      '    b B',
      '    X T',
      'hOc n g',
      '  W L L',
      'pHd-g-c',
      '    L  ',
      '  kJnCt',
      '    |  ',
      '    e  ',
    ],
  },
  d7: {
    name: 'Thành Giặc Ân', tier: 7, item: null, boss: 'giacan', screen: [3, 0], final: true,
    pool: ['linh', 'cungthu', 'khi', 'linh'], wall: '#4a3a33', floor: '#8f7f70', accent: '#d04030',
    map: [
      'b',
      '|',
      'c',
      '|',
      'c',
      '|',
      'e',
    ],
  },
};
TG.DUNGEON_ORDER = ['d1', 'd2', 'd3', 'd4', 'd5', 'd6', 'd7'];

TG.BOSSES = {
  retre:       { name: 'Rết Tre Khổng Lồ' },
  honden:      { name: 'Hồn Đèn Ma Trơi' },
  doichua:     { name: 'Dơi Chúa' },
  trauda:      { name: 'Trâu Đá' },
  thuongluong: { name: 'Thuồng Luồng' },
  hotinh:      { name: 'Hổ Tinh' },
  giacan:      { name: 'Tướng Giặc Ân' },
};

/* ---------------------------------------------------------------------
   8. NHÂN VẬT (NPC)
   --------------------------------------------------------------------- */
TG.NPCS = {
  me:        { name: 'Mẹ Gióng',        at: '3,4', x: 4,  y: 4, look: { shirt: '#6a4a8a', hat: 'khan', hair: '#222' } },
  thoren:    { name: 'Bác Thợ Rèn',     at: '3,4', x: 13, y: 4, look: { shirt: '#5a5a5a', hat: 'none', hair: '#333', apron: true } },
  ongdo:     { name: 'Ông Đồ',          at: '3,4', x: 4,  y: 8, look: { shirt: '#c9c3a8', hat: 'khan', hair: '#ddd', beard: true } },
  truonglang:{ name: 'Bác Trưởng Làng', at: '2,4', x: 13, y: 4, look: { shirt: '#2a4a8a', hat: 'khan', hair: '#aaa', beard: true } },
  hangxen:   { name: 'Cô Hàng Xén',     at: '2,4', x: 4,  y: 4, look: { shirt: '#c94f6a', hat: 'non', hair: '#222' } },
  hangnuoc:  { name: 'Cô Tấm Hàng Nước',at: '2,4', x: 10, y: 8, look: { shirt: '#e0a030', hat: 'non', hair: '#222' } },
  laido:     { name: 'Ông Lái Đò',      at: '5,3', x: 10, y: 7, look: { shirt: '#4a6a4a', hat: 'non', hair: '#ccc' } },
  beti:      { name: 'Bé Tí',           at: '6,4', x: 5,  y: 3, look: { shirt: '#e05050', hat: 'none', hair: '#222', small: true } },
  thaylang:  { name: 'Thầy Lang',       at: '2,3', x: 6,  y: 3, look: { shirt: '#3a6a5a', hat: 'khan', hair: '#ddd', beard: true } },
  thosan:    { name: 'Chú Thợ Săn',     at: '3,2', x: 5,  y: 7, look: { shirt: '#6a4a2a', hat: 'none', hair: '#222' } },
  thoda:     { name: 'Ông Thợ Đá',      at: '1,1', x: 11, y: 7, look: { shirt: '#7a6a5a', hat: 'non', hair: '#aaa', beard: true } },
  haisen:    { name: 'Cô Hái Sen',      at: '7,3', x: 5,  y: 7, look: { shirt: '#e89ab0', hat: 'non', hair: '#222' } },
  nguda:     { name: 'Chú Ngư Dân',     at: '6,2', x: 11, y: 3, look: { shirt: '#3a5a8a', hat: 'non', hair: '#222' } },
  trinhsat:  { name: 'Lính Trinh Sát',  at: '5,1', x: 11, y: 7, look: { shirt: '#8a2a2a', hat: 'mu', hair: '#222' } },
};

/* ---------------------------------------------------------------------
   9. NHIỆM VỤ PHỤ (12 nhiệm vụ)
   type: fetch = nhặt đồ mang về; kill = diệt quái; deliver = đưa đồ
   items: vị trí đồ cần nhặt [màn, x, y] (chỉ hiện khi đã nhận nhiệm vụ)
   reward: coins / heart (mảnh tim) / bottle (bình thuốc) / sharpen (mài gậy)
   --------------------------------------------------------------------- */
TG.QUESTS = {
  q1: { name: 'Rau má cho mẹ', giver: 'me', type: 'fetch', icon: 'rau', itemName: 'bó rau má',
        items: [['1,4', 4, 3], ['2,5', 12, 8], ['3,5', 4, 7], ['4,3', 12, 3], ['1,3', 12, 7]],
        ask: 'Gióng ơi, mẹ cần 5 bó rau má nấu canh. Rau má mọc quanh làng mình đấy con.',
        done: 'Ngoan quá! Mẹ cho con bình thuốc này. Khi con ngất đi, thuốc sẽ tự cứu con.',
        reward: { coins: 30, bottle: 1 } },
  q2: { name: 'Lũ chuột phá lúa', giver: 'truonglang', type: 'kill', target: 'chuot', count: 8,
        ask: 'Lũ Chuột Đồng phá hết lúa rồi! Cháu diệt giúp bác 8 con nhé.',
        done: 'Giỏi lắm! Bác tặng cháu mảnh tim gia truyền này.', reward: { heart: 'q2' } },
  q3: { name: 'Thư cho ông lái đò', giver: 'hangnuoc', type: 'deliver', to: 'laido', itemName: 'lá thư',
        ask: 'Cháu đưa giúp cô lá thư này cho Ông Lái Đò bên Đồng Lúa nhé. Phải qua sông phía đông làng đấy.',
        done: 'Thư của cô Tấm à? Cảm ơn cháu! Ông tặng cháu mảnh tim này.', reward: { heart: 'q3' } },
  q4: { name: 'Cần câu bị mất', giver: 'laido', type: 'fetch', icon: 'can', itemName: 'cần câu',
        items: [['4,3', 4, 8]], ask: 'Ông đánh rơi cần câu ở phía bắc Làng Phù Đổng, gần bờ sông. Cháu tìm giúp ông với!',
        done: 'Đúng nó rồi! Ông gửi cháu ít tiền mua quà.', reward: { coins: 60 } },
  q5: { name: 'Con trâu lạc', giver: 'beti', type: 'fetch', icon: 'trau', itemName: 'trâu',
        items: [['5,5', 12, 3]], ask: 'Hu hu… con trâu của em đi lạc về phía nam Đồng Lúa rồi. Anh tìm giúp em!',
        done: 'A, trâu về rồi! Em cho anh mảnh tim em nhặt được nè.', reward: { heart: 'q5' } },
  q6: { name: 'Nấm linh chi', giver: 'thaylang', type: 'fetch', icon: 'nam', itemName: 'nấm linh chi',
        items: [['3,2', 12, 8], ['4,2', 4, 8], ['2,2', 4, 3], ['0,1', 12, 8], ['1,0', 4, 7]],
        ask: 'Ta cần 5 cây nấm linh chi để chữa bệnh cho dân. Nấm mọc ở Rừng Thẳm và Núi Đá Vôi.',
        done: 'Tốt lắm! Ta tặng cháu thêm một bình thuốc quý.', reward: { bottle: 1 } },
  q7: { name: 'Bầy dơi hung dữ', giver: 'thosan', type: 'kill', target: 'doi', count: 10,
        ask: 'Bầy dơi làm chú không đi săn được. Cháu hạ giúp chú 10 con dơi nhé!',
        done: 'Cảm ơn cháu! Đây là mảnh tim chú tìm thấy trong rừng.', reward: { heart: 'q7' } },
  q8: { name: 'Cóc đá phá mỏ', giver: 'thoda', type: 'kill', target: 'cocda', count: 6,
        ask: 'Cóc Đá chắn hết lối vào mỏ. Gậy thường không làm gì được chúng đâu, phải có Roi Sắt! Diệt giúp ông 6 con.',
        done: 'Cháu khoẻ thật! Ông tặng cháu mảnh tim này.', reward: { heart: 'q8' } },
  q9: { name: 'Hoa sen Hồ Tây', giver: 'haisen', type: 'fetch', icon: 'sen', itemName: 'hoa sen',
        items: [['6,2', 4, 8], ['7,2', 4, 3], ['6,1', 12, 8], ['7,1', 4, 8]],
        ask: 'Hoa sen mọc giữa các ao ở Hồ Tây, phải bơi mới hái được. Em hái giúp chị 4 bông nhé!',
        done: 'Thơm quá! Chị tặng em mảnh tim này.', reward: { heart: 'q9' } },
  q10:{ name: 'Lũ cua đá', giver: 'nguda', type: 'kill', target: 'cua', count: 8,
        ask: 'Cua Đá cắt rách hết lưới của chú! Cháu diệt giúp 8 con nhé.',
        done: 'Tuyệt! Chú gửi cháu chỗ tiền bán cá hôm nay.', reward: { coins: 150 } },
  q11:{ name: 'Mật thư khẩn cấp', giver: 'trinhsat', type: 'deliver', to: 'truonglang', itemName: 'mật thư',
        ask: 'Ta bị thương rồi… Cháu mang mật thư này về cho Bác Trưởng Làng Phù Đổng giúp ta!',
        done: 'Mật thư báo đường tiến quân của giặc! Cảm ơn cháu, bác tặng cháu mảnh tim này.', reward: { heart: 'q11' } },
  q12:{ name: 'Sáu trang sách cổ', giver: 'ongdo', type: 'fetch', icon: 'sach', itemName: 'trang sách',
        items: [['1,3', 4, 8], ['7,4', 4, 8], ['2,1', 12, 8], ['1,0', 12, 3], ['7,3', 12, 3], ['4,0', 4, 8]],
        ask: 'Gió thổi bay mất 6 trang sách cổ của ta, mỗi vùng đất một trang. Cháu tìm giúp ta nhé.',
        done: 'Đủ cả rồi! Ta tặng cháu mảnh tim, và nhờ thợ rèn mài gậy cho cháu sắc hơn.', reward: { heart: 'q12', sharpen: 1 } },
};
TG.QUEST_ORDER = ['q1', 'q2', 'q3', 'q4', 'q5', 'q6', 'q7', 'q8', 'q9', 'q10', 'q11', 'q12'];
// Tổng số mảnh tim: 8 ngoài trời + 4 trong hang + 8 từ nhiệm vụ = 20
TG.TOTAL_HEART_PIECES = 20;
