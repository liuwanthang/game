/* =====================================================================
 * BINH PHÁP TAM QUỐC — data.js
 * Dữ liệu tĩnh của game: hằng số cân bằng, địa hình, binh chủng,
 * mưu kế, vật phẩm, tướng. Muốn chỉnh độ khó thì sửa khối BP.CB.
 * ===================================================================== */
var BP = (globalThis.BP = globalThis.BP || {});

/* ---------------------------------------------------------------------
 * 1. KHỐI HẰNG SỐ CÂN BẰNG (chỉnh ở đây)
 * ------------------------------------------------------------------- */
BP.CB = {
  // --- Đường cong độ khó ---
  // 9 trận đầu (30% của 30 trận) là giai đoạn làm quen: quân địch yếu, hay đứng chờ.
  EASY_BATTLES: 9,
  ENEMY_MULT_EASY_START: 0.74, // hệ số chỉ số quân địch ở trận 1
  ENEMY_MULT_EASY_END: 0.86, // ... và ở trận 9
  ENEMY_MULT_HARD_START: 1.0, // từ trận 10 tăng vọt (+16%)
  ENEMY_MULT_HARD_END: 1.06, // trận 30
  ENEMY_MULT_CHALLENGE: 1.2, // trận thử thách
  ENEMY_HP_EXTRA_HARD: 1.08, // máu quân địch nhân thêm khi đã qua giai đoạn dễ

  NAMED_MULT: 1.1, // tướng địch có tên: chỉ số ×
  NAMED_HP: 1.35, //   ... máu ×
  BOSS_MULT: 1.18, // chủ tướng (trùm): chỉ số ×
  BOSS_HP: 2.0, //   ... máu ×

  // --- Công thức chiến đấu ---
  DMG_K: 1.35, // sát thương vật lý = K * công² / (công + thủ)
  MAG_K: 1.25, // sát thương mưu kế = K * uy lực * trí² / (trí + 0.6*trí địch)
  MAG_DEF_INT: 0.6,
  DMG_RAND: 0.08, // dao động ±8%
  COUNTER_MULT: 0.7, // phản đòn yếu hơn đòn đánh chính
  CRIT_MULT: 1.5,
  ADV_MULT: 1.35, // khắc chế binh chủng
  HIT_BASE: 90,
  HIT_AGI: 1.0, // mỗi điểm nhanh nhẹn chênh lệch → % trúng
  HIT_MIN: 50,
  HIT_MAX: 100,
  CRIT_BASE: 4,
  CRIT_AGI: 0.35,
  TAC_HIT_BASE: 80, // tỉ lệ thành công của mưu kế trạng thái
  TAC_HIT_INT: 1.2,

  ENEMY_HEAL: 0.55, // mưu sĩ địch hồi binh yếu hơn (×0.55)

  // --- Hồi phục mỗi lượt ---
  HEAL_FORT: 0.15, // đứng trong thành: hồi 15% binh
  HEAL_VILLAGE: 0.2, // đứng ở làng: hồi 20%
  MP_REGEN: 2, // hồi mưu lực mỗi lượt
  POISON_PCT: 0.08, // trúng độc: mất 8% binh mỗi lượt

  // --- Kinh nghiệm & cấp ---
  EXP_PER_LEVEL: 100,
  EXP_HIT: 10,
  EXP_KILL: 22,
  EXP_BOSS: 50,
  EXP_SUPPORT: 12,
  EXP_LV_DIFF: 3, // mỗi cấp chênh lệch ±3 exp
  EXP_MIN: 2,
  EXP_MAX: 45,
  BENCH_EXP: 0.4, // tướng không xuất trận nhận 40% exp trung bình
  LEVEL_CAP: 45,
  PROMOTE_LV: 15, // cấp thăng chức (đổi tên binh chủng + tăng chỉ số)
  PROMOTE_BONUS: 0.08, // +8% mọi chỉ số khi thăng chức

  // --- Tiền ---
  GOLD_START: 300,
  GOLD_PER_KILL: 4, // × cấp địch
  STAR_BONUS: 0.5, // thưởng thêm 50% vàng cho mỗi sao lần đầu
  SELL_RATE: 0.5,

  // --- AI ---
  AI_KILL_BONUS: 0.6, // ưu tiên kết liễu
  AI_LORD_BONUS: 1.4, // ưu tiên đánh Lưu Bị
  AI_COUNTER_FEAR: 0.5, // sợ bị phản đòn
  AI_TERRAIN: 18, // thích đứng địa hình phòng thủ
  AUTO_RISK: 0.35, // auto phe ta: mức sợ ô nguy hiểm (0 = liều, 1 = rất thận trọng)
};

/* ---------------------------------------------------------------------
 * 2. ĐỊA HÌNH
 *  cost: số điểm di chuyển (kỵ binh dùng costKy nếu có), 99 = không đi được
 *  def: % thủ cộng thêm, eva: % né, heal: hồi binh đầu lượt
 * ------------------------------------------------------------------- */
BP.TERRAIN = {
  '.': { id: 'plain', name: 'Đồng bằng', cost: 1, def: 0, eva: 0 },
  _: { id: 'road', name: 'Đường', cost: 1, def: 0, eva: 0 },
  '*': { id: 'forest', name: 'Rừng', cost: 2, costKy: 3, def: 0.2, eva: 10 },
  '^': { id: 'hill', name: 'Đồi', cost: 2, costKy: 3, def: 0.25, eva: 5, rangeUp: true },
  '#': { id: 'mount', name: 'Núi', cost: 99, def: 0, eva: 0 },
  '~': { id: 'water', name: 'Sông', cost: 99, def: 0, eva: 0 },
  '=': { id: 'bridge', name: 'Cầu', cost: 1, def: 0, eva: 0 },
  '@': { id: 'fort', name: 'Thành', cost: 1, def: 0.3, eva: 10, heal: 0.15 },
  '&': { id: 'village', name: 'Làng', cost: 1, def: 0.1, eva: 5, heal: 0.2 },
  '|': { id: 'wall', name: 'Tường thành', cost: 99, def: 0, eva: 0 },
  '+': { id: 'gate', name: 'Cổng thành', cost: 1, def: 0.3, eva: 5 },
  o: { id: 'ship', name: 'Chiến thuyền', cost: 1, def: 0.05, eva: 0 },
};
BP.TERRAIN_CHARS = Object.keys(BP.TERRAIN).join('');

/* ---------------------------------------------------------------------
 * 3. BINH CHỦNG
 *  b: chỉ số cấp 1, g: tăng mỗi cấp, mov: di chuyển, rng: tầm đánh [min,max]
 *  wpn: loại vũ khí dùng được, pro: tên sau khi thăng chức
 * ------------------------------------------------------------------- */
BP.CLASSES = {
  bo: { name: 'Bộ binh', pro: 'Cận vệ binh', wpn: 'sword', mov: 4, rng: [1, 1],
    b: { hp: 120, mp: 10, atk: 36, def: 34, int: 18, agi: 24 },
    g: { hp: 11, mp: 0.6, atk: 3.0, def: 3.0, int: 1.2, agi: 1.8 } },
  thuong: { name: 'Thương binh', pro: 'Trường thương vệ', wpn: 'spear', mov: 4, rng: [1, 1],
    b: { hp: 116, mp: 8, atk: 39, def: 30, int: 15, agi: 25 },
    g: { hp: 10.5, mp: 0.5, atk: 3.2, def: 2.7, int: 1.0, agi: 1.9 } },
  ky: { name: 'Kỵ binh', pro: 'Thiết kỵ', wpn: 'spear', mov: 6, rng: [1, 1], ky: true,
    b: { hp: 110, mp: 8, atk: 40, def: 28, int: 16, agi: 30 },
    g: { hp: 10, mp: 0.5, atk: 3.3, def: 2.4, int: 1.0, agi: 2.2 } },
  cung: { name: 'Cung binh', pro: 'Thần xạ', wpn: 'bow', mov: 4, rng: [2, 2], proRng: [2, 3],
    b: { hp: 96, mp: 10, atk: 37, def: 22, int: 20, agi: 30 },
    g: { hp: 8.5, mp: 0.6, atk: 3.1, def: 2.0, int: 1.3, agi: 2.0 } },
  muu: { name: 'Mưu sĩ', pro: 'Quân sư', wpn: 'fan', mov: 4, rng: [1, 2], mage: true,
    b: { hp: 92, mp: 22, atk: 22, def: 20, int: 40, agi: 24 },
    g: { hp: 7.5, mp: 1.6, atk: 1.6, def: 1.8, int: 3.5, agi: 1.6 } },
  vo: { name: 'Võ sĩ', pro: 'Đại đao tướng', wpn: 'blade', mov: 5, rng: [1, 1], crit: 8,
    b: { hp: 112, mp: 8, atk: 44, def: 25, int: 14, agi: 28 },
    g: { hp: 10, mp: 0.5, atk: 3.6, def: 2.2, int: 0.9, agi: 2.0 } },
  // --- chỉ quân địch dùng ---
  xe: { name: 'Xe bắn đá', pro: 'Xe bắn đá', wpn: 'none', mov: 3, rng: [2, 4], noCounterNear: true,
    b: { hp: 100, mp: 0, atk: 42, def: 18, int: 8, agi: 6 },
    g: { hp: 9, mp: 0, atk: 3.4, def: 1.6, int: 0.5, agi: 0.6 } },
  hb: { name: 'Hổ báo kỵ', pro: 'Hổ báo kỵ', wpn: 'spear', mov: 6, rng: [1, 1], ky: true,
    b: { hp: 125, mp: 8, atk: 45, def: 32, int: 16, agi: 33 },
    g: { hp: 11.5, mp: 0.5, atk: 3.7, def: 2.8, int: 1.0, agi: 2.3 } },
  // --- xe dân cần hộ tống ---
  dan: { name: 'Xe dân', pro: 'Xe dân', wpn: 'none', mov: 3, rng: [0, 0], noAttack: true,
    b: { hp: 140, mp: 0, atk: 0, def: 30, int: 10, agi: 10 },
    g: { hp: 10, mp: 0, atk: 0, def: 2.5, int: 0.5, agi: 0.5 } },
};

// Bảng khắc chế: ADV[công][thủ] = true → sát thương × CB.ADV_MULT
BP.ADV = {
  thuong: { ky: 1, hb: 1 },
  ky: { bo: 1, cung: 1, muu: 1, xe: 1 },
  hb: { bo: 1, cung: 1, muu: 1, xe: 1 },
  bo: { thuong: 1, xe: 1 },
  vo: { cung: 1, muu: 1, bo: 1 },
  cung: { vo: 1 },
};

/* ---------------------------------------------------------------------
 * 4. MƯU KẾ (20 loại)
 *  mp: mưu lực, rng: tầm [min,max] (0 = có thể dùng cho bản thân)
 *  area: 0 = một mục tiêu, 1 = hình chữ thập bán kính 1
 *  side: 'foe' | 'ally'; kind: dmg | heal | buff | debuff | status
 * ------------------------------------------------------------------- */
BP.TACTICS = {
  hoa: { name: 'Hoả kế', mp: 6, rng: [1, 2], area: 0, side: 'foe', kind: 'dmg', pow: 1.0, elem: 'fire', desc: 'Phóng hoả 1 mục tiêu. Mạnh hơn ở rừng, thuyền.' },
  daihoa: { name: 'Đại hoả kế', mp: 14, rng: [1, 3], area: 1, side: 'foe', kind: 'dmg', pow: 0.85, elem: 'fire', desc: 'Lửa lan hình chữ thập.' },
  dongphong: { name: 'Mượn gió Đông', mp: 22, rng: [1, 4], area: 1, side: 'foe', kind: 'dmg', pow: 1.25, elem: 'fire', desc: 'Gió Đông thổi lửa, tầm xa và rất mạnh.' },
  thuy: { name: 'Thuỷ kế', mp: 8, rng: [1, 2], area: 0, side: 'foe', kind: 'dmg', pow: 1.05, elem: 'water', desc: 'Nước lũ. Mạnh hơn khi địch đứng sát sông.' },
  lacthach: { name: 'Lạc thạch', mp: 10, rng: [1, 2], area: 0, side: 'foe', kind: 'dmg', pow: 1.25, elem: 'rock', desc: 'Lăn đá. Mạnh hơn khi người dùng đứng trên đồi.' },
  loi: { name: 'Lôi kích', mp: 16, rng: [1, 3], area: 0, side: 'foe', kind: 'dmg', pow: 1.65, elem: 'thunder', desc: 'Sét đánh 1 mục tiêu, sát thương rất lớn.' },
  thienloi: { name: 'Thiên lôi', mp: 28, rng: [1, 3], area: 1, side: 'foe', kind: 'dmg', pow: 1.35, elem: 'thunder', desc: 'Sét giáng hình chữ thập.' },
  phucbinh: { name: 'Phục binh', mp: 12, rng: [1, 2], area: 0, side: 'foe', kind: 'dmg', pow: 1.0, elem: 'ambush', status: 'stun', chance: 40, desc: 'Gây sát thương, 40% làm choáng 1 lượt.' },
  docke: { name: 'Độc kế', mp: 9, rng: [1, 2], area: 0, side: 'foe', kind: 'dmg', pow: 0.5, elem: 'poison', status: 'poison', chance: 85, desc: 'Gây độc 3 lượt (mất 8% binh mỗi lượt).' },
  honloan: { name: 'Hỗn loạn', mp: 10, rng: [1, 3], area: 0, side: 'foe', kind: 'status', status: 'confuse', chance: 65, desc: 'Địch rối loạn, mất lượt kế tiếp.' },
  dinhthan: { name: 'Định thân', mp: 7, rng: [1, 3], area: 0, side: 'foe', kind: 'status', status: 'root', chance: 75, desc: 'Địch không thể di chuyển 2 lượt.' },
  lienhoan: { name: 'Liên hoàn kế', mp: 18, rng: [1, 3], area: 1, side: 'foe', kind: 'status', status: 'root', chance: 70, desc: 'Xích cả cụm địch, không di chuyển 2 lượt.' },
  suynhuoc: { name: 'Suy nhược', mp: 8, rng: [1, 3], area: 0, side: 'foe', kind: 'debuff', stat: 'atk', val: -0.25, chance: 90, desc: 'Giảm 25% công địch trong 3 lượt.' },
  phagiap: { name: 'Phá giáp', mp: 8, rng: [1, 3], area: 0, side: 'foe', kind: 'debuff', stat: 'def', val: -0.25, chance: 90, desc: 'Giảm 25% thủ địch trong 3 lượt.' },
  tri: { name: 'Trị liệu', mp: 6, rng: [0, 2], area: 0, side: 'ally', kind: 'heal', pow: 1.0, desc: 'Hồi binh cho 1 đồng minh.' },
  daitri: { name: 'Đại trị liệu', mp: 16, rng: [0, 2], area: 1, side: 'ally', kind: 'heal', pow: 0.8, desc: 'Hồi binh hình chữ thập.' },
  tieptre: { name: 'Tiếp tế', mp: 9, rng: [0, 1], area: 0, side: 'ally', kind: 'heal', pow: 1.3, cleanse: true, desc: 'Hồi nhiều binh và giải mọi trạng thái xấu.' },
  covu: { name: 'Cổ vũ', mp: 7, rng: [0, 2], area: 0, side: 'ally', kind: 'buff', stat: 'atk', val: 0.25, desc: 'Tăng 25% công trong 3 lượt.' },
  kienthu: { name: 'Kiên thủ', mp: 7, rng: [0, 2], area: 0, side: 'ally', kind: 'buff', stat: 'def', val: 0.3, desc: 'Tăng 30% thủ trong 3 lượt.' },
  tathanh: { name: 'Tật hành', mp: 6, rng: [0, 2], area: 0, side: 'ally', kind: 'buff', stat: 'mov', val: 2, desc: 'Tăng 2 ô di chuyển trong 2 lượt.' },
  battran: { name: 'Bát trận đồ', mp: 24, rng: [0, 2], area: 1, side: 'ally', kind: 'buff', stat: 'all', val: 0.2, desc: 'Cả cụm tăng 20% công và thủ trong 3 lượt.' },
};

// Mưu kế quân địch học theo cấp (chỉ mưu sĩ địch)
BP.ENEMY_TACTICS = [
  ['hoa', 1], ['tri', 1], ['thuy', 6], ['suynhuoc', 10], ['phucbinh', 12],
  ['honloan', 15], ['daihoa', 18], ['daitri', 20], ['loi', 26], ['thienloi', 36],
];

/* ---------------------------------------------------------------------
 * 5. VẬT PHẨM
 *  type: con (tiêu hao) | w (vũ khí) | a (giáp) | x (phụ kiện)
 *  tier: chương mở bán trong cửa hàng (0 = không bán, chỉ rơi/thưởng)
 * ------------------------------------------------------------------- */
BP.ITEMS = {
  // --- tiêu hao (dùng trong trận, tầm 0–1) ---
  dau: { name: 'Đậu tương', type: 'con', price: 40, tier: 1, heal: 0.35, desc: 'Hồi 35% binh.' },
  thuoc: { name: 'Kim sang dược', type: 'con', price: 120, tier: 2, heal: 0.75, desc: 'Hồi 75% binh.' },
  ruou: { name: 'Rượu mạnh', type: 'con', price: 90, tier: 2, mp: 16, desc: 'Hồi 16 mưu lực.' },
  giaido: { name: 'Thuốc giải', type: 'con', price: 60, tier: 1, cleanse: true, heal: 0.1, desc: 'Giải trạng thái xấu, hồi 10% binh.' },
  co: { name: 'Cờ hiệu', type: 'con', price: 150, tier: 3, buff: 'atk', desc: 'Tăng 25% công 3 lượt.' },
  // --- vũ khí: kiếm (bộ binh) ---
  thietkiem: { name: 'Thiết kiếm', type: 'w', wpn: 'sword', price: 150, tier: 1, s: { atk: 6 } },
  cuongkiem: { name: 'Cương kiếm', type: 'w', wpn: 'sword', price: 480, tier: 2, s: { atk: 13 } },
  thattinh: { name: 'Thất tinh kiếm', type: 'w', wpn: 'sword', price: 1300, tier: 4, s: { atk: 21, agi: 4 } },
  songco: { name: 'Song cổ kiếm', type: 'w', wpn: 'sword', price: 0, tier: 0, s: { atk: 28, def: 8 }, legend: true },
  ythien: { name: 'Ỷ thiên kiếm', type: 'w', wpn: 'sword', price: 0, tier: 0, s: { atk: 34, crit: 10 }, legend: true },
  // --- thương (thương binh, kỵ binh) ---
  truongthuong: { name: 'Trường thương', type: 'w', wpn: 'spear', price: 150, tier: 1, s: { atk: 6 } },
  thietthuong: { name: 'Thiết thương', type: 'w', wpn: 'spear', price: 480, tier: 2, s: { atk: 13 } },
  hodau: { name: 'Hổ đầu thương', type: 'w', wpn: 'spear', price: 1300, tier: 4, s: { atk: 21, agi: 3 } },
  xamau: { name: 'Trượng bát xà mâu', type: 'w', wpn: 'spear', price: 0, tier: 0, s: { atk: 33 }, legend: true },
  longdom: { name: 'Long đởm thương', type: 'w', wpn: 'spear', price: 0, tier: 0, s: { atk: 30, agi: 8 }, legend: true },
  // --- cung ---
  doancung: { name: 'Đoản cung', type: 'w', wpn: 'bow', price: 150, tier: 1, s: { atk: 5 } },
  truongcung: { name: 'Trường cung', type: 'w', wpn: 'bow', price: 480, tier: 2, s: { atk: 12 } },
  thietthai: { name: 'Thiết thai cung', type: 'w', wpn: 'bow', price: 1300, tier: 4, s: { atk: 20, agi: 3 } },
  baodieu: { name: 'Bảo điêu cung', type: 'w', wpn: 'bow', price: 0, tier: 0, s: { atk: 31, crit: 8 }, legend: true },
  // --- quạt (mưu sĩ) ---
  quatgiay: { name: 'Quạt giấy', type: 'w', wpn: 'fan', price: 150, tier: 1, s: { int: 6 } },
  quatlong: { name: 'Quạt lông hạc', type: 'w', wpn: 'fan', price: 480, tier: 2, s: { int: 13, mp: 4 } },
  nhuy: { name: 'Ngọc như ý', type: 'w', wpn: 'fan', price: 1300, tier: 4, s: { int: 21, mp: 8 } },
  vumao: { name: 'Vũ mao phiến', type: 'w', wpn: 'fan', price: 0, tier: 0, s: { int: 32, mp: 12 }, legend: true },
  // --- đao (võ sĩ) ---
  daidao: { name: 'Đại đao', type: 'w', wpn: 'blade', price: 160, tier: 1, s: { atk: 7 } },
  trammadao: { name: 'Trảm mã đao', type: 'w', wpn: 'blade', price: 500, tier: 2, s: { atk: 14 } },
  thanhlong: { name: 'Thanh long yển nguyệt đao', type: 'w', wpn: 'blade', price: 0, tier: 0, s: { atk: 35, crit: 6 }, legend: true },
  // --- giáp ---
  aovai: { name: 'Áo vải dày', type: 'a', price: 90, tier: 1, s: { def: 4, hp: 10 } },
  giapda: { name: 'Giáp da', type: 'a', price: 260, tier: 1, s: { def: 8, hp: 20 } },
  giapsat: { name: 'Giáp sắt', type: 'a', price: 650, tier: 2, s: { def: 14, hp: 30, agi: -2 } },
  giapvay: { name: 'Giáp vảy cá', type: 'a', price: 1500, tier: 4, s: { def: 20, hp: 50 } },
  giapbac: { name: 'Giáp bạch ngân', type: 'a', price: 0, tier: 0, s: { def: 28, hp: 80 }, legend: true },
  // --- phụ kiện ---
  ngocboi: { name: 'Ngọc bội', type: 'x', price: 200, tier: 1, s: { hp: 40 } },
  hotam: { name: 'Hộ tâm kính', type: 'x', price: 350, tier: 2, s: { def: 8 } },
  chienco: { name: 'Chiến cổ', type: 'x', price: 450, tier: 2, s: { atk: 9 } },
  camnang: { name: 'Cẩm nang', type: 'x', price: 500, tier: 3, s: { agi: 9, crit: 5 } },
  binhthu: { name: 'Binh thư Tôn Tử', type: 'x', price: 900, tier: 3, s: { int: 14, mp: 10 } },
  ngutot: { name: 'Ngựa tốt', type: 'x', price: 1200, tier: 3, s: { mov: 1 } },
  anthin: { name: 'Ấn tín', type: 'x', price: 1600, tier: 4, s: { atk: 10, def: 10 } },
  xichtho: { name: 'Xích Thố', type: 'x', price: 0, tier: 0, s: { mov: 2, atk: 10 }, legend: true },
  dichlu: { name: 'Đích Lư', type: 'x', price: 0, tier: 0, s: { mov: 1, agi: 10, hp: 40 }, legend: true },
  thaibinh: { name: 'Thái bình yếu thuật', type: 'x', price: 0, tier: 0, s: { int: 22, mp: 15 }, legend: true },
};
BP.SLOT_NAMES = { w: 'Vũ khí', a: 'Giáp', x: 'Phụ kiện' };

/* ---------------------------------------------------------------------
 * 6. ĐẶC KỸ (nội tại của tướng)
 * ------------------------------------------------------------------- */
BP.PASSIVES = {
  nhanduc: { name: 'Nhân đức', desc: 'Đồng minh đứng cạnh +10% thủ. Tự hồi 8% binh mỗi lượt.' },
  vothanh: { name: 'Võ thánh', desc: '+15% chí mạng.' },
  uychan: { name: 'Uy chấn', desc: 'Đòn đánh có 25% làm địch choáng 1 lượt.' },
  hove: { name: 'Hộ vệ', desc: 'Đứng cạnh Lưu Bị hoặc Quan Vũ: +15% công và thủ.' },
  thuongthang: { name: 'Thường thắng', desc: '+15% né tránh.' },
  hieutam: { name: 'Hiếu tâm', desc: 'Mưu kế hồi binh mạnh hơn 30%.' },
  ngoalong: { name: 'Ngoạ long', desc: 'Mưu kế tốn ít hơn 25% mưu lực, sát thương +15%.' },
  lienchau: { name: 'Nỏ liên châu', desc: '30% bắn thêm một phát khi tấn công.' },
  bachbo: { name: 'Bách bộ xuyên dương', desc: 'Tầm bắn xa thêm 1 ô.' },
  cuongchien: { name: 'Cuồng chiến', desc: 'Khi binh dưới 50%: +25% công.' },
  phuongso: { name: 'Phượng sồ', desc: 'Tầm mưu kế +1, mưu kế trạng thái dễ thành công hơn.' },
  thietky: { name: 'Thiết kỵ', desc: 'Khi chủ động tấn công: +15% sát thương.' },
};

/* ---------------------------------------------------------------------
 * 7. TƯỚNG PHE TA (12 tướng)
 *  join: số trận mà tướng gia nhập TRƯỚC khi bắt đầu
 *  m: hệ số chỉ số so với binh chủng; tac: [mưu kế, cấp học]
 *  look: màu vẽ nhân vật (da, râu, mũ, áo choàng, chữ trên cờ)
 * ------------------------------------------------------------------- */
BP.GENERALS = {
  luubi: { name: 'Lưu Bị', cls: 'bo', join: 1, lord: true, pas: 'nhanduc', start: ['thietkiem'],
    m: { hp: 1.12, atk: 0.95, def: 1.05, int: 1.2, agi: 1.0, mp: 1.3 },
    tac: [['covu', 1], ['tri', 3], ['kienthu', 10], ['tieptre', 18]], legend: 'songco',
    look: { skin: '#f0c9a0', beard: '#3b2a1a', helm: '#d9b44a', cape: '#2f7d4a', mark: 'Lưu', beardLen: 1 } },
  quanvu: { name: 'Quan Vũ', cls: 'vo', join: 1, pas: 'vothanh', start: ['daidao'],
    m: { hp: 1.15, atk: 1.22, def: 1.05, int: 1.0, agi: 1.0 },
    tac: [['covu', 12]], legend: 'thanhlong',
    look: { skin: '#b8452e', beard: '#111111', helm: '#2d6b3c', cape: '#2d6b3c', mark: 'Quan', beardLen: 3 } },
  truongphi: { name: 'Trương Phi', cls: 'thuong', join: 1, pas: 'uychan', start: ['truongthuong'],
    m: { hp: 1.22, atk: 1.2, def: 1.0, int: 0.7, agi: 0.95 },
    tac: [['suynhuoc', 9]], legend: 'xamau',
    look: { skin: '#7a5638', beard: '#111111', helm: '#3a3a3a', cape: '#5a2a2a', mark: 'Trương', beardLen: 2 } },
  quanbinh: { name: 'Quan Bình', cls: 'thuong', join: 3, pas: 'hove', start: ['truongthuong'],
    m: { hp: 1.05, atk: 1.05, def: 1.08, int: 0.95, agi: 1.0 },
    tac: [['kienthu', 8]],
    look: { skin: '#e0a882', beard: null, helm: '#2d6b3c', cape: '#4a7a3a', mark: 'Bình', beardLen: 0 } },
  trieuvan: { name: 'Triệu Vân', cls: 'ky', join: 5, pas: 'thuongthang', start: ['truongthuong'],
    m: { hp: 1.1, atk: 1.15, def: 1.08, int: 1.0, agi: 1.2 },
    tac: [['tathanh', 8], ['covu', 20]], legend: 'longdom',
    look: { skin: '#f3d2b0', beard: null, helm: '#e8e8f0', cape: '#ffffff', mark: 'Triệu', beardLen: 0 } },
  tuthu: { name: 'Từ Thứ', cls: 'muu', join: 9, pas: 'hieutam', start: ['quatgiay'],
    m: { hp: 1.0, atk: 1.0, def: 1.0, int: 1.15, agi: 1.0, mp: 1.1 },
    tac: [['hoa', 1], ['tri', 1], ['dinhthan', 9], ['phucbinh', 13], ['daihoa', 18], ['daitri', 22], ['honloan', 26]],
    look: { skin: '#eac4a0', beard: '#4a3a2a', helm: '#4a4a6a', cape: '#5a5a8a', mark: 'Từ', beardLen: 1, hat: true } },
  giacat: { name: 'Gia Cát Lượng', cls: 'muu', join: 13, pas: 'ngoalong', start: ['quatlong'],
    m: { hp: 1.02, atk: 1.0, def: 1.0, int: 1.35, agi: 1.05, mp: 1.3 },
    tac: [['hoa', 1], ['tri', 1], ['thuy', 1], ['kienthu', 1], ['honloan', 14], ['daihoa', 15], ['battran', 18],
      ['loi', 20], ['daitri', 22], ['dongphong', 25], ['thienloi', 30]], legend: 'vumao',
    look: { skin: '#f3d6b8', beard: '#2a2a2a', helm: '#e9e4d0', cape: '#d8d2bc', mark: 'Gia', beardLen: 1, hat: true } },
  hoangnguyetanh: { name: 'Hoàng Nguyệt Anh', cls: 'cung', join: 16, pas: 'lienchau', start: ['truongcung'],
    m: { hp: 0.98, atk: 1.05, def: 1.0, int: 1.2, agi: 1.12 },
    tac: [['tri', 16], ['phagiap', 18], ['lacthach', 22]],
    look: { skin: '#f6d8c2', beard: null, helm: '#7a3a6a', cape: '#a05a8a', mark: 'Anh', beardLen: 0, hair: true } },
  hoangtrung: { name: 'Hoàng Trung', cls: 'cung', join: 23, pas: 'bachbo', start: ['truongcung'],
    m: { hp: 1.06, atk: 1.24, def: 1.05, int: 1.0, agi: 1.05 },
    tac: [['covu', 24]], legend: 'baodieu',
    look: { skin: '#e2b896', beard: '#e8e8e8', helm: '#8a6a2a', cape: '#6a5a2a', mark: 'Hoàng', beardLen: 2 } },
  nguydien: { name: 'Nguỵ Diên', cls: 'bo', join: 23, pas: 'cuongchien', start: ['cuongkiem'],
    m: { hp: 1.12, atk: 1.16, def: 1.08, int: 0.8, agi: 1.0 },
    tac: [['phagiap', 24]],
    look: { skin: '#c98e68', beard: '#2a1a10', helm: '#5a2a2a', cape: '#7a3a2a', mark: 'Nguỵ', beardLen: 1 } },
  bangthong: { name: 'Bàng Thống', cls: 'muu', join: 25, pas: 'phuongso', start: ['quatlong'],
    m: { hp: 1.0, atk: 1.0, def: 1.0, int: 1.28, agi: 0.95, mp: 1.2 },
    tac: [['hoa', 1], ['docke', 1], ['tri', 1], ['suynhuoc', 1], ['lienhoan', 25], ['daihoa', 25], ['phucbinh', 26], ['loi', 28], ['thienloi', 33]],
    look: { skin: '#d8b090', beard: '#3a2a1a', helm: '#3a3a3a', cape: '#4a3a2a', mark: 'Bàng', beardLen: 2, hat: true } },
  masieu: { name: 'Mã Siêu', cls: 'ky', join: 28, pas: 'thietky', start: ['hodau'],
    m: { hp: 1.1, atk: 1.25, def: 1.05, int: 0.95, agi: 1.15 },
    tac: [['covu', 28]],
    look: { skin: '#f3d2b0', beard: null, helm: '#d8d8e8', cape: '#c0c0d0', mark: 'Mã', beardLen: 0 } },
};
BP.GENERAL_ORDER = Object.keys(BP.GENERALS);

/* ---------------------------------------------------------------------
 * 8. PHE ĐỊCH (màu áo, tên quân)
 * ------------------------------------------------------------------- */
BP.FACTIONS = {
  kv: { name: 'Khăn Vàng', color: '#d8b02a', dark: '#8a6a10' },
  dong: { name: 'Quân Đổng', color: '#8a2424', dark: '#3a0e0e' },
  lb: { name: 'Quân Lã Bố', color: '#5a3478', dark: '#26143a' },
  tao: { name: 'Quân Tào', color: '#2f58a8', dark: '#132a5a' },
  kn: { name: 'Quân Kinh Nam', color: '#2a8080', dark: '#0f3a3a' },
  ich: { name: 'Quân Ích Châu', color: '#c06a2a', dark: '#5a2e10' },
  ma: { name: 'Quân Tây Lương', color: '#9a9aa8', dark: '#4a4a58' },
  me: { name: 'Quân ta', color: '#2f7d4a', dark: '#174028' },
};

// Ký tự quân địch thường trên bản đồ → binh chủng
BP.ENEMY_LETTERS = { i: 'bo', s: 'thuong', c: 'ky', a: 'cung', m: 'muu', w: 'vo', k: 'xe', e: 'hb' };

// Độ khó theo số thứ tự trận (1..30); trận thử thách dùng hệ số riêng
BP.enemyMult = function (idx, challenge) {
  const C = BP.CB;
  if (challenge) return C.ENEMY_MULT_CHALLENGE;
  if (idx <= C.EASY_BATTLES) {
    const t = (idx - 1) / Math.max(1, C.EASY_BATTLES - 1);
    return C.ENEMY_MULT_EASY_START + (C.ENEMY_MULT_EASY_END - C.ENEMY_MULT_EASY_START) * t;
  }
  const t = (idx - C.EASY_BATTLES - 1) / Math.max(1, 30 - C.EASY_BATTLES - 1);
  return C.ENEMY_MULT_HARD_START + (C.ENEMY_MULT_HARD_END - C.ENEMY_MULT_HARD_START) * Math.min(1, t);
};
