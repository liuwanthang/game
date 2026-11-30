// ===== Quái vật =====
// shape: kiểu vẽ; r: bán kính; ranged: tầm bắn (0 = cận chiến); spd: tốc độ (px/s)
G.MONSTERS = {
  // Bản đồ 1 – Ruộng ngoại thành
  marom: { name: 'Quái Ma Rơm', lv: [1, 4], shape: 'scarecrow', c1: '#c9a24a', c2: '#6b4a2a', r: 15, spd: 55 },
  chuot: { name: 'Chuột Đồng Khổng Lồ', lv: [3, 6], shape: 'rat', c1: '#8a7a6a', c2: '#e3a0a0', r: 13, spd: 80 },
  garung: { name: 'Gà Rừng Hung', lv: [5, 8], shape: 'bird', c1: '#c8502e', c2: '#f2c14e', r: 13, spd: 85 },
  e_marom: { name: 'Ma Rơm Đầu Lửa', lv: [10, 10], shape: 'scarecrow', c1: '#e0a030', c2: '#ff5a1f', r: 21, spd: 60, elite: true, skills: ['nova'] },
  // Bản đồ 2 – Rừng trúc Tây Sơn
  khi: { name: 'Khỉ Trúc', lv: [8, 10], shape: 'monkey', c1: '#8b5a2b', c2: '#e0b080', r: 14, spd: 95 },
  ran: { name: 'Rắn Lục', lv: [10, 12], shape: 'snake', c1: '#3f9b3f', c2: '#c8e070', r: 13, spd: 70, ranged: 150, proj: '#9be05a' },
  thophi: { name: 'Thổ Phỉ Tập Sự', lv: [12, 14], shape: 'human', c1: '#6a5a48', c2: '#3a3a3a', r: 15, spd: 85, weapon: 'sword' },
  e_thophi: { name: 'Thổ Phỉ Đầu Mục', lv: [16, 16], shape: 'human', c1: '#7a3a2a', c2: '#222222', r: 20, spd: 90, weapon: 'spear', elite: true, skills: ['charge'] },
  // Bản đồ 3 – Trại ngầm Hắc Phong
  bunhin: { name: 'Bù Nhìn Tà Thuật', lv: [14, 16], shape: 'scarecrow', c1: '#7c5aa8', c2: '#2a1a3a', r: 15, spd: 55, ranged: 180, proj: '#b07cff' },
  dode: { name: 'Hắc Phong Đồ Đệ', lv: [16, 18], shape: 'human', c1: '#2a2a35', c2: '#8a2020', r: 15, spd: 90, weapon: 'sword' },
  honma: { name: 'Hồn Ma Lính', lv: [18, 20], shape: 'ghost', c1: '#9fb8c8', c2: '#4a6a7a', r: 15, spd: 75 },
  b_marom: { name: 'Ma Rơm Vương', lv: [22, 22], shape: 'scarecrow', c1: '#d8a028', c2: '#7a1010', r: 32, spd: 65, boss: true, skills: ['nova', 'summon', 'meteor'], minion: 'bunhin' },
  // Bản đồ 4 – Hành lang Hà Tây
  soi: { name: 'Sói Xám', lv: [20, 22], shape: 'wolf', c1: '#7a7a80', c2: '#d8d8d8', r: 15, spd: 110 },
  daiban: { name: 'Đại Bàng', lv: [22, 24], shape: 'bird', c1: '#5a4030', c2: '#e8e0c8', r: 15, spd: 115 },
  daotacsa: { name: 'Đạo Tặc Sa Mạc', lv: [24, 26], shape: 'human', c1: '#b08a5a', c2: '#5a2a1a', r: 15, spd: 95, weapon: 'spear' },
  e_soi: { name: 'Sói Đầu Đàn', lv: [27, 27], shape: 'wolf', c1: '#4a4a55', c2: '#ffffff', r: 22, spd: 125, elite: true, skills: ['charge', 'summon'], minion: 'soi' },
  // Bản đồ 5 – Sa mạc Minh Sa
  bocap: { name: 'Bọ Cạp Cát', lv: [26, 28], shape: 'scorpion', c1: '#c89a50', c2: '#7a4a20', r: 15, spd: 85 },
  thanlan: { name: 'Thằn Lằn Gai', lv: [28, 31], shape: 'lizard', c1: '#a07a40', c2: '#e0c070', r: 16, spd: 95, ranged: 160, proj: '#d0e040' },
  xacuop: { name: 'Xác Ướp', lv: [31, 33], shape: 'mummy', c1: '#d8ccaa', c2: '#5a4a3a', r: 16, spd: 70 },
  e_bocap: { name: 'Bọ Cạp Chúa', lv: [34, 34], shape: 'scorpion', c1: '#8a2a2a', c2: '#2a1a1a', r: 24, spd: 90, elite: true, skills: ['nova', 'spit'] },
  // Bản đồ 7 – Phế tích Ngọc Môn Quan
  honbinh: { name: 'Hồn Binh', lv: [33, 35], shape: 'ghost', c1: '#c8b890', c2: '#6a5030', r: 16, spd: 80, weapon: 'spear' },
  thachtuong: { name: 'Thạch Tượng', lv: [35, 38], shape: 'statue', c1: '#9a9488', c2: '#5a564e', r: 19, spd: 55 },
  phapsu: { name: 'Hắc Phong Pháp Sư', lv: [38, 40], shape: 'human', c1: '#3a2050', c2: '#c040ff', r: 15, spd: 80, ranged: 200, proj: '#c060ff', weapon: 'staff' },
  b_catbui: { name: 'Tướng Quân Cát Bụi', lv: [42, 42], shape: 'human', c1: '#b09060', c2: '#5a3a1a', r: 32, spd: 85, weapon: 'spear', boss: true, skills: ['charge', 'meteor', 'summon', 'nova'], minion: 'honbinh' },
  // Bản đồ 8 – Rìa sa mạc Taklamakan
  lacda: { name: 'Lạc Đà Điên', lv: [40, 42], shape: 'camel', c1: '#c8a070', c2: '#8a6040', r: 19, spd: 95 },
  baocat: { name: 'Linh Hồn Bão Cát', lv: [42, 44], shape: 'spirit', c1: '#e0c890', c2: '#a08050', r: 16, spd: 100, ranged: 170, proj: '#e8d090' },
  daotactv: { name: 'Đạo Tặc Tây Vực', lv: [44, 46], shape: 'human', c1: '#4a3a6a', c2: '#d0a040', r: 15, spd: 100, weapon: 'sword' },
  e_baocat: { name: 'Thủ Lĩnh Bão Cát', lv: [47, 47], shape: 'spirit', c1: '#ffd890', c2: '#a06020', r: 25, spd: 105, elite: true, skills: ['meteor', 'nova'] },
  // Bản đồ 9 – Sông Ngọc Hòa Điền
  hoyeu: { name: 'Hồ Yêu', lv: [46, 48], shape: 'fox', c1: '#e8e8f0', c2: '#ff80a0', r: 15, spd: 115, ranged: 170, proj: '#ff90c0' },
  thuyquai: { name: 'Thuỷ Quái', lv: [48, 51], shape: 'blob', c1: '#3a8aa8', c2: '#a8e8f0', r: 18, spd: 70 },
  ngoctinh: { name: 'Ngọc Tinh', lv: [51, 53], shape: 'crystal', c1: '#60d8a0', c2: '#e0fff0', r: 16, spd: 80, ranged: 180, proj: '#80ffc0' },
  e_ngoctinh: { name: 'Ngọc Tinh Khổng Lồ', lv: [54, 54], shape: 'crystal', c1: '#30c080', c2: '#ffffff', r: 26, spd: 70, elite: true, skills: ['nova', 'summon'], minion: 'ngoctinh' },
  // Bản đồ 11 – Núi tuyết Côn Lôn
  tuyetquai: { name: 'Tuyết Quái', lv: [53, 56], shape: 'yeti', c1: '#eef4fa', c2: '#7090b0', r: 20, spd: 80 },
  soituyet: { name: 'Sói Tuyết', lv: [55, 58], shape: 'wolf', c1: '#dfe8f0', c2: '#6a8aa8', r: 16, spd: 120 },
  hophap: { name: 'Hắc Phong Hộ Pháp', lv: [57, 60], shape: 'human', c1: '#1a1a22', c2: '#d03030', r: 16, spd: 95, weapon: 'spear' },
  b_giaochu: { name: 'Hắc Phong Giáo Chủ', lv: [63, 63], shape: 'human', c1: '#141418', c2: '#ff3030', r: 34, spd: 95, weapon: 'staff', boss: true, ranged: 220, proj: '#ff4040', skills: ['meteor', 'nova', 'summon', 'charge'], minion: 'hophap', final: true },
  // Phục vụ hệ thống buôn hàng
  thief: { name: 'Đạo Tặc', lv: [1, 1], shape: 'human', c1: '#2a2a2a', c2: '#a02020', r: 15, spd: 100, weapon: 'sword', thief: true },
  thief_archer: { name: 'Đạo Tặc Cung Thủ', lv: [1, 1], shape: 'human', c1: '#3a3020', c2: '#a02020', r: 15, spd: 95, weapon: 'bow', ranged: 190, proj: '#d0c090', thief: true },
  hunter: { name: 'Bảo Tiêu', lv: [1, 1], shape: 'human', c1: '#20406a', c2: '#e0c040', r: 15, spd: 105, weapon: 'spear', hunter: true },
};

// Hệ số chỉ số quái
G.monsterStats = function (def, lv) {
  const elite = def.elite ? 1 : 0, boss = def.boss ? 1 : 0;
  const hpMul = boss ? 36 : elite ? 9 : 1;
  const hp = Math.round((40 + 24 * Math.pow(lv, 1.22)) * hpMul * (def.thief || def.hunter ? 1.6 : 1));
  const atk = Math.round((8 + lv * 6.4) * (boss ? 1.6 : elite ? 1.35 : 1));
  const def_ = Math.round(lv * 2.4 * (boss ? 1.5 : 1));
  const exp = Math.round(22 * Math.pow(lv, 1.45) * (boss ? 20 : elite ? 5 : 1));
  const sp = Math.ceil(lv * 1.3 * (boss ? 10 : elite ? 4 : 1));
  const gold = Math.round((4 + lv * 2.2) * (boss ? 25 : elite ? 6 : 1));
  return { hp, atk, def: def_, exp, sp, gold };
};
