// ===== Dữ liệu vật phẩm =====
G.RARITY = [
  { name: 'Thường', color: '#e6e2d6', lines: [0, 0], mult: 1.0 },
  { name: 'Tinh luyện', color: '#62d46f', lines: [1, 2], mult: 1.08 },
  { name: 'Hiếm', color: '#4ea8ff', lines: [2, 3], mult: 1.18 },
  { name: 'Truyền thuyết', color: '#ffae38', lines: [3, 4], mult: 1.35 },
];

G.SLOTS = ['weapon', 'shield', 'head', 'shoulder', 'chest', 'hands', 'legs', 'feet', 'neck', 'ear', 'ring1', 'ring2'];
G.SLOT_NAME = {
  weapon: 'Vũ khí', shield: 'Khiên', head: 'Mũ', shoulder: 'Vai', chest: 'Áo', hands: 'Găng',
  legs: 'Quần', feet: 'Giày', neck: 'Dây chuyền', ear: 'Bông tai', ring1: 'Nhẫn', ring2: 'Nhẫn',
};

G.TIER_OF = (ilvl) => G.clamp(Math.floor((ilvl - 1) / 10) + 1, 1, 6);

G.WEAPONS = {
  sword: { name: 'Kiếm', mastery: 'sword', range: 46, twoHand: false, speed: 1.0, p: [10, 5.0], m: [6, 3.4],
    tiers: ['Thiết Kiếm', 'Thanh Phong Kiếm', 'Long Tuyền Kiếm', 'Hàn Quang Kiếm', 'Thất Tinh Kiếm', 'Thiên Vấn Kiếm'] },
  spear: { name: 'Thương', mastery: 'spear', range: 62, twoHand: true, speed: 1.15, p: [12, 6.0], m: [6, 3.4],
    tiers: ['Thiết Thương', 'Bạch Lạp Thương', 'Hổ Đầu Thương', 'Long Đảm Thương', 'Phá Quân Thương', 'Bá Vương Thương'] },
  bow: { name: 'Cung', mastery: 'bow', range: 240, twoHand: true, speed: 1.1, p: [9, 5.4], m: [5, 3.2],
    tiers: ['Mộc Cung', 'Hoàng Dương Cung', 'Thiết Thai Cung', 'Truy Phong Cung', 'Lạc Nhật Cung', 'Xạ Nhật Cung'] },
};
G.SHIELD_TIERS = ['Mộc Thuẫn', 'Thiết Thuẫn', 'Hổ Văn Thuẫn', 'Huyền Vũ Thuẫn', 'Long Lân Thuẫn', 'Thiên Cang Thuẫn'];

G.ARMOR_SLOTS = { head: 0.6, shoulder: 0.5, chest: 1.0, hands: 0.4, legs: 0.8, feet: 0.5 };
G.MATERIALS = {
  cloth: { name: 'Vải', p: 0.6, m: 1.35, bonus: 'int' },
  leather: { name: 'Da', p: 0.95, m: 0.95, bonus: 'dodge' },
  heavy: { name: 'Giáp', p: 1.35, m: 0.6, bonus: 'str' },
};
G.ARMOR_TIER_ADJ = ['Thô', 'Tinh Chế', 'Hổ Văn', 'Vân Long', 'Huyền Thiết', 'Thiên Tàm'];
G.ACC_TIER = ['Đồng', 'Bạc', 'Vàng', 'Ngọc', 'Phỉ Thúy', 'Dạ Minh'];

// Dòng chỉ số phụ: [tên, hàm giá trị theo ilvl]
G.BONUS = {
  str: { name: 'Sức mạnh', f: (l) => 1 + Math.round(l * 0.18) },
  int: { name: 'Trí lực', f: (l) => 1 + Math.round(l * 0.18) },
  hp: { name: 'HP tối đa', f: (l) => 15 + Math.round(l * 9) },
  mp: { name: 'MP tối đa', f: (l) => 10 + Math.round(l * 6) },
  crit: { name: 'Chí mạng %', f: (l) => 1 + Math.round(l * 0.05) },
  atkPct: { name: 'Sát thương %', f: (l) => 2 + Math.round(l * 0.08) },
  block: { name: 'Đỡ đòn %', f: (l) => 2 + Math.round(l * 0.06) },
  dodge: { name: 'Né tránh', f: (l) => 3 + Math.round(l * 0.6) },
  resist: { name: 'Kháng trạng thái %', f: (l) => 5 + Math.round(l * 0.25) },
  regen: { name: 'Hồi HP/giây', f: (l) => 1 + Math.round(l * 0.25) },
};
G.BONUS_POOL = {
  weapon: ['str', 'int', 'crit', 'atkPct', 'hp'],
  shield: ['block', 'hp', 'resist', 'str'],
  armor: ['str', 'int', 'hp', 'mp', 'dodge', 'resist', 'regen'],
  acc: ['str', 'int', 'hp', 'mp', 'crit', 'resist', 'regen'],
};

// Vật phẩm tiêu hao (xếp chồng)
G.CONSUMABLES = {
  hp1: { name: 'Tiểu Hoàn Dương Đan', icon: 'hp', heal: 130, price: 18, lvl: 1, desc: 'Hồi 130 HP' },
  hp2: { name: 'Trung Hoàn Dương Đan', icon: 'hp', heal: 520, price: 45, lvl: 20, desc: 'Hồi 520 HP' },
  hp3: { name: 'Đại Hoàn Dương Đan', icon: 'hp', heal: 1500, price: 110, lvl: 40, desc: 'Hồi 1.500 HP' },
  mp1: { name: 'Tiểu Thanh Tâm Đan', icon: 'mp', mana: 90, price: 18, lvl: 1, desc: 'Hồi 90 MP' },
  mp2: { name: 'Trung Thanh Tâm Đan', icon: 'mp', mana: 360, price: 45, lvl: 20, desc: 'Hồi 360 MP' },
  mp3: { name: 'Đại Thanh Tâm Đan', icon: 'mp', mana: 1000, price: 110, lvl: 40, desc: 'Hồi 1.000 MP' },
  scroll: { name: 'Phù Hồi Thành', icon: 'scroll', price: 60, lvl: 1, desc: 'Sau 3 giây đưa về thành gần nhất đã ghé' },
  reset: { name: 'Tẩy Tủy Đan', icon: 'reset', price: 8000, lvl: 1, desc: 'Hoàn lại toàn bộ điểm tinh thông và điểm chỉ số' },
  stone1: { name: 'Đá Luyện cấp 1', icon: 'stone', tier: 1, price: 120, lvl: 1, desc: 'Cường hoá đồ bậc 1 (cấp 1–10)' },
  stone2: { name: 'Đá Luyện cấp 2', icon: 'stone', tier: 2, price: 300, lvl: 1, desc: 'Cường hoá đồ bậc 2 (cấp 11–20)' },
  stone3: { name: 'Đá Luyện cấp 3', icon: 'stone', tier: 3, price: 650, lvl: 1, desc: 'Cường hoá đồ bậc 3 (cấp 21–30)' },
  stone4: { name: 'Đá Luyện cấp 4', icon: 'stone', tier: 4, price: 1200, lvl: 1, desc: 'Cường hoá đồ bậc 4 (cấp 31–40)' },
  stone5: { name: 'Đá Luyện cấp 5', icon: 'stone', tier: 5, price: 2100, lvl: 1, desc: 'Cường hoá đồ bậc 5 (cấp 41–50)' },
  stone6: { name: 'Đá Luyện cấp 6', icon: 'stone', tier: 6, price: 3500, lvl: 1, desc: 'Cường hoá đồ bậc 6 (cấp 51–60)' },
};
G.ENHANCE_RATE = [1, 1, 0.95, 0.85, 0.75, 0.62, 0.5, 0.42, 0.35, 0.3, 0.25]; // index = cấp sắp lên

// Thú thồ
G.PACK_ANIMALS = {
  donkey: { name: 'Lừa', cap: 10, speed: 0.95, hp: 400, price: 600, jobLv: 1 },
  horse: { name: 'Ngựa thồ', cap: 20, speed: 0.85, hp: 900, price: 2500, jobLv: 2 },
  camel: { name: 'Lạc đà', cap: 35, speed: 0.75, hp: 1800, price: 9000, jobLv: 4 },
};
