// ===== Thế giới: vùng, NPC, nhiệm vụ, hàng hoá =====
// Thứ tự vùng chạy từ Đông (Trường An) sang Tây (Côn Lôn). Cổng trái → vùng kế tiếp, cổng phải → vùng trước.
G.ZONES = [
  { id: 'changan', name: 'Thành Trường An', town: true, biome: 'town_changan', w: 1700, h: 1200, lv: [1, 1] },
  { id: 'ruong', name: 'Ruộng ngoại thành', biome: 'field', w: 2600, h: 1700, lv: [1, 8], mobs: ['marom', 'chuot', 'garung'], elite: 'e_marom', passive: true },
  { id: 'truc', name: 'Rừng trúc Tây Sơn', biome: 'bamboo', w: 2600, h: 1700, lv: [8, 14], mobs: ['khi', 'ran', 'thophi'], elite: 'e_thophi', passive: true, hideout: true },
  { id: 'hacphong', name: 'Trại ngầm Hắc Phong', biome: 'camp', w: 2600, h: 1700, lv: [14, 20], mobs: ['bunhin', 'dode', 'honma'], boss: 'b_marom' },
  { id: 'hatay', name: 'Hành lang Hà Tây', biome: 'steppe', w: 2800, h: 1700, lv: [20, 26], mobs: ['soi', 'daiban', 'daotacsa'], elite: 'e_soi' },
  { id: 'minhsa', name: 'Sa mạc Minh Sa', biome: 'desert', w: 2800, h: 1700, lv: [26, 33], mobs: ['bocap', 'thanlan', 'xacuop'], elite: 'e_bocap' },
  { id: 'dunhuang', name: 'Thành Đôn Hoàng', town: true, biome: 'town_dunhuang', w: 1700, h: 1200, lv: [26, 26] },
  { id: 'ngocmon', name: 'Phế tích Ngọc Môn Quan', biome: 'ruins', w: 2800, h: 1700, lv: [33, 40], mobs: ['honbinh', 'thachtuong', 'phapsu'], boss: 'b_catbui' },
  { id: 'taklamakan', name: 'Rìa sa mạc Taklamakan', biome: 'dune', w: 2800, h: 1700, lv: [40, 46], mobs: ['lacda', 'baocat', 'daotactv'], elite: 'e_baocat', hideout: true },
  { id: 'songngoc', name: 'Sông Ngọc Hòa Điền', biome: 'river', w: 2800, h: 1700, lv: [46, 53], mobs: ['hoyeu', 'thuyquai', 'ngoctinh'], elite: 'e_ngoctinh' },
  { id: 'khotan', name: 'Thành Hòa Điền', town: true, biome: 'town_khotan', w: 1700, h: 1200, lv: [46, 46] },
  { id: 'conlon', name: 'Núi tuyết Côn Lôn', biome: 'snow', w: 2800, h: 1700, lv: [53, 60], mobs: ['tuyetquai', 'soituyet', 'hophap'], boss: 'b_giaochu' },
];
G.ZONE_INDEX = {}; G.ZONES.forEach((z, i) => { G.ZONE_INDEX[z.id] = i; z.seed = 1000 + i * 7919; });

G.BIOMES = {
  field: { ground: '#6f9a45', ground2: '#83ad52', road: '#b49a6a', deco: ['paddy', 'tree', 'bush', 'rock', 'fence'], tint: null },
  bamboo: { ground: '#4d7a3a', ground2: '#5e8c45', road: '#9a8458', deco: ['bamboo', 'bamboo', 'bush', 'rock'], tint: null },
  camp: { ground: '#4a4438', ground2: '#5a5244', road: '#7a6a50', deco: ['tent', 'deadtree', 'rock', 'banner', 'bones'], tint: 'rgba(40,10,50,0.12)' },
  steppe: { ground: '#a59a5a', ground2: '#b8ad68', road: '#c8b080', deco: ['shrub', 'rock', 'deadtree', 'rock'], tint: null },
  desert: { ground: '#d8b878', ground2: '#e4c68a', road: '#c8a468', deco: ['cactus', 'rock', 'bones', 'dune'], tint: null },
  ruins: { ground: '#b8a070', ground2: '#c4ac7c', road: '#a08860', deco: ['pillar', 'wallruin', 'rock', 'bones'], tint: 'rgba(80,50,0,0.06)' },
  dune: { ground: '#e0b870', ground2: '#ecc884', road: '#cfa460', deco: ['dune', 'dune', 'rock', 'bones', 'cactus'], tint: null },
  river: { ground: '#5f9a6a', ground2: '#6eab78', road: '#b8a880', deco: ['tree', 'reed', 'jade', 'rock', 'pond'], tint: null },
  snow: { ground: '#e4ecf2', ground2: '#f2f6fa', road: '#c8d0d8', deco: ['pine', 'pine', 'rock', 'icerock'], tint: 'rgba(160,190,230,0.08)' },
  town_changan: { ground: '#9a9488', ground2: '#a8a294', road: '#c2b8a4', roof: '#a8322a', wall: '#e8dcc4' },
  town_dunhuang: { ground: '#d0b080', ground2: '#dabd90', road: '#e4cca0', roof: '#8a5a30', wall: '#e8d0a0' },
  town_khotan: { ground: '#a8b890', ground2: '#b4c49c', road: '#d0c8a8', roof: '#2a8a7a', wall: '#ece4cc' },
};

// NPC trong thành (vị trí theo tỉ lệ bản đồ)
G.TOWN_NPCS = {
  changan: [
    { id: 'elder', name: 'Trưởng lão Lý', role: 'quest', x: 0.5, y: 0.42, c: '#8a2a2a' },
    { id: 'healer', name: 'Y sư Tôn', role: 'healer', x: 0.62, y: 0.42, c: '#2a8a4a' },
    { id: 'smith', name: 'Thợ rèn Vương', role: 'smith', x: 0.25, y: 0.3, c: '#5a4a3a' },
    { id: 'tailor', name: 'Thợ may Chu', role: 'tailor', x: 0.25, y: 0.66, c: '#7a4a8a' },
    { id: 'grocer', name: 'Tạp hoá Lưu', role: 'grocer', x: 0.38, y: 0.66, c: '#a07a2a' },
    { id: 'storage', name: 'Thủ kho Hà', role: 'storage', x: 0.5, y: 0.75, c: '#4a5a7a' },
    { id: 'teleport', name: 'Dịch trạm', role: 'teleport', x: 0.72, y: 0.72, c: '#3a6a8a' },
    { id: 'guild', name: 'Hội Thương', role: 'guild', x: 0.75, y: 0.3, c: '#c0902a' },
    { id: 'escort', name: 'Tiêu Cục Uy Viễn', role: 'escort', x: 0.38, y: 0.3, c: '#2a4a8a' },
  ],
  dunhuang: [
    { id: 'elder', name: 'Thái thú Đôn Hoàng', role: 'quest', x: 0.5, y: 0.42, c: '#8a5a2a' },
    { id: 'healer', name: 'Y sư Mạc Cao', role: 'healer', x: 0.62, y: 0.42, c: '#2a8a4a' },
    { id: 'smith', name: 'Thợ rèn Sa Châu', role: 'smith', x: 0.25, y: 0.3, c: '#5a4a3a' },
    { id: 'tailor', name: 'Thợ may Hồ', role: 'tailor', x: 0.25, y: 0.66, c: '#7a4a8a' },
    { id: 'grocer', name: 'Tạp hoá Mã', role: 'grocer', x: 0.38, y: 0.66, c: '#a07a2a' },
    { id: 'storage', name: 'Thủ kho Đôn Hoàng', role: 'storage', x: 0.5, y: 0.75, c: '#4a5a7a' },
    { id: 'teleport', name: 'Dịch trạm', role: 'teleport', x: 0.72, y: 0.72, c: '#3a6a8a' },
    { id: 'guild', name: 'Hội Thương', role: 'guild', x: 0.75, y: 0.3, c: '#c0902a' },
    { id: 'escort', name: 'Tiêu Cục Sa Châu', role: 'escort', x: 0.38, y: 0.3, c: '#2a4a8a' },
  ],
  khotan: [
    { id: 'elder', name: 'Ngọc Vương Hòa Điền', role: 'quest', x: 0.5, y: 0.42, c: '#2a7a6a' },
    { id: 'healer', name: 'Y sư Vu Điền', role: 'healer', x: 0.62, y: 0.42, c: '#2a8a4a' },
    { id: 'smith', name: 'Thợ rèn Côn Lôn', role: 'smith', x: 0.25, y: 0.3, c: '#5a4a3a' },
    { id: 'tailor', name: 'Thợ may Vu', role: 'tailor', x: 0.25, y: 0.66, c: '#7a4a8a' },
    { id: 'grocer', name: 'Tạp hoá Ngọc', role: 'grocer', x: 0.38, y: 0.66, c: '#a07a2a' },
    { id: 'storage', name: 'Thủ kho Hòa Điền', role: 'storage', x: 0.5, y: 0.75, c: '#4a5a7a' },
    { id: 'teleport', name: 'Dịch trạm', role: 'teleport', x: 0.72, y: 0.72, c: '#3a6a8a' },
    { id: 'guild', name: 'Hội Thương', role: 'guild', x: 0.75, y: 0.3, c: '#c0902a' },
    { id: 'escort', name: 'Tiêu Cục Vu Điền', role: 'escort', x: 0.38, y: 0.3, c: '#2a4a8a' },
  ],
};
G.ROLE_LABEL = { quest: 'Nhiệm vụ', healer: 'Y sư', smith: 'Vũ khí · Cường hoá', tailor: 'Giáp · Trang sức', grocer: 'Đan dược · Phù', storage: 'Kho đồ', teleport: 'Dịch chuyển', guild: 'Thương nhân', escort: 'Bảo tiêu', hideout: 'Đạo tặc' };

// Hàng đặc sản
G.GOODS = {
  silk: { name: 'Lụa', town: 'changan', base: 100 },
  tea: { name: 'Trà', town: 'changan', base: 70 },
  porcelain: { name: 'Gốm sứ', town: 'changan', base: 140 },
  sutra: { name: 'Kinh sách', town: 'dunhuang', base: 120 },
  dye: { name: 'Thuốc nhuộm', town: 'dunhuang', base: 90 },
  herb: { name: 'Thảo dược', town: 'dunhuang', base: 75 },
  jade: { name: 'Ngọc', town: 'khotan', base: 180 },
  carpet: { name: 'Thảm', town: 'khotan', base: 130 },
  spice: { name: 'Hương liệu', town: 'khotan', base: 110 },
};
G.TOWNS = ['changan', 'dunhuang', 'khotan'];
G.TOWN_NAME = { changan: 'Trường An', dunhuang: 'Đôn Hoàng', khotan: 'Hòa Điền' };
G.JOB_NAME = { none: 'Chưa có', trader: 'Thương nhân', hunter: 'Bảo tiêu', thief: 'Đạo tặc' };
G.JOB_EXP = [0, 300, 1000, 2500, 5000, 9000, 15000, Infinity];
G.JOB_COLOR = { trader: '#f2c230', hunter: '#3a7ae0', thief: '#2a2a2a' };

// Chuỗi nhiệm vụ chính
// type: kill (mục tiêu {mon:số}), talk (npc ở vùng), boss, job (hoàn thành 1 chuyến của nghề bất kỳ), reach (vùng)
G.QUESTS = [
  { id: 'q1', lv: 1, giver: 'changan', name: 'Ma rơm ngoài ruộng', text: 'Ruộng ngoại thành bị bù nhìn tà khí quấy phá. Ra cổng Tây, diệt 8 Quái Ma Rơm.', type: 'kill', goal: { marom: 8 }, reward: { exp: 300, gold: 150, items: [['hp1', 10], ['mp1', 10]] } },
  { id: 'q2', lv: 3, giver: 'changan', name: 'Dọn sạch đồng ruộng', text: 'Chuột đồng và gà rừng phá hoại mùa màng. Diệt 8 Chuột Đồng Khổng Lồ và 8 Gà Rừng Hung.', type: 'kill', goal: { chuot: 8, garung: 8 }, reward: { exp: 1200, gold: 400, gear: { kind: 'weapon', rarity: 2, ilvl: 6 } } },
  { id: 'q3', lv: 5, giver: 'changan', name: 'Học Y thuật', text: 'Đi đường xa cần biết tự chữa thương. Hãy gặp Y sư Tôn trong thành.', type: 'talk', npc: 'changan:healer', reward: { exp: 600, unlock: 'heal' } },
  { id: 'q4', lv: 8, giver: 'changan', name: 'Dấu vết trong rừng trúc', text: 'Tà khí lan về phía Tây. Đến Rừng trúc Tây Sơn, diệt 12 Khỉ Trúc.', type: 'kill', goal: { khi: 12 }, reward: { exp: 4000, gold: 800, items: [['stone1', 3]] } },
  { id: 'q5', lv: 11, giver: 'changan', name: 'Thổ phỉ chặn đường', text: 'Thổ phỉ cướp của khách buôn. Diệt 15 Thổ Phỉ Tập Sự.', type: 'kill', goal: { thophi: 15 }, reward: { exp: 9000, gold: 1500, gear: { kind: 'armor', rarity: 2, ilvl: 12 } } },
  { id: 'q6', lv: 13, giver: 'changan', name: 'Đầu mục thổ phỉ', text: 'Tên đầu mục xuất hiện định kỳ trong rừng trúc. Hạ Thổ Phỉ Đầu Mục.', type: 'kill', goal: { e_thophi: 1 }, reward: { exp: 14000, gold: 2500, items: [['stone2', 3]] } },
  { id: 'q7', lv: 15, giver: 'changan', name: 'Trại ngầm Hắc Phong', text: 'Thổ phỉ khai ra một giáo phái tên Hắc Phong Môn. Vào Trại ngầm, diệt 15 Hắc Phong Đồ Đệ.', type: 'kill', goal: { dode: 15 }, reward: { exp: 22000, gold: 3000 } },
  { id: 'q8', lv: 18, giver: 'changan', name: 'Ma Rơm Vương', text: 'Kẻ đứng sau lũ ma rơm là Ma Rơm Vương ở sâu trong trại. Hạ nó.', type: 'kill', goal: { b_marom: 1 }, reward: { exp: 45000, gold: 6000, gear: { kind: 'weapon', rarity: 3, ilvl: 20 }, unlock: 'jobs' } },
  { id: 'q9', lv: 20, giver: 'changan', name: 'Thương lộ', text: 'Gia nghiệp phải gây dựng lại. Đăng ký một nghề (Hội Thương, Tiêu Cục, hoặc Sào huyệt Lục Lâm trong Rừng trúc) và hoàn thành một chuyến.', type: 'job', reward: { exp: 40000, gold: 5000, items: [['hp2', 20]] } },
  { id: 'q10', lv: 21, giver: 'changan', name: 'Hành lang Hà Tây', text: 'Đường đến Đôn Hoàng đầy sói và đạo tặc. Diệt 15 Sói Xám và 15 Đạo Tặc Sa Mạc.', type: 'kill', goal: { soi: 15, daotacsa: 15 }, reward: { exp: 90000, gold: 7000, gear: { kind: 'armor', rarity: 2, ilvl: 24 } } },
  { id: 'q11', lv: 26, giver: 'changan', name: 'Thư gửi Đôn Hoàng', text: 'Mang thư của Trưởng lão Lý đến Thái thú Đôn Hoàng, vượt qua sa mạc Minh Sa.', type: 'talk', npc: 'dunhuang:elder', reward: { exp: 60000, gold: 5000 } },
  { id: 'q12', lv: 29, giver: 'dunhuang', name: 'Xác ướp thức giấc', text: 'Đạo tặc được Hắc Phong Môn trả tiền đào mộ cổ. Diệt 15 Xác Ướp ở Minh Sa.', type: 'kill', goal: { xacuop: 15 }, reward: { exp: 160000, gold: 9000, items: [['stone3', 4]] } },
  { id: 'q13', lv: 34, giver: 'dunhuang', name: 'Âm binh Ngọc Môn', text: 'Phế tích Ngọc Môn Quan đầy âm binh. Diệt 15 Hồn Binh và 10 Thạch Tượng.', type: 'kill', goal: { honbinh: 15, thachtuong: 10 }, reward: { exp: 300000, gold: 12000, gear: { kind: 'armor', rarity: 2, ilvl: 35 } } },
  { id: 'q14', lv: 38, giver: 'dunhuang', name: 'Tướng Quân Cát Bụi', text: 'Hắc Phong Môn đánh thức một vị tướng cổ để giữ cửa ải. Hạ Tướng Quân Cát Bụi.', type: 'kill', goal: { b_catbui: 1 }, reward: { exp: 600000, gold: 25000, gear: { kind: 'weapon', rarity: 3, ilvl: 40 } } },
  { id: 'q15', lv: 42, giver: 'dunhuang', name: 'Đạo tặc Tây Vực', text: 'Theo dấu vàng bị cướp về phía Tây. Diệt 20 Đạo Tặc Tây Vực ở rìa Taklamakan.', type: 'kill', goal: { daotactv: 20 }, reward: { exp: 700000, gold: 20000, items: [['stone5', 4]] } },
  { id: 'q16', lv: 46, giver: 'dunhuang', name: 'Xứ ngọc', text: 'Đi dọc Sông Ngọc đến Thành Hòa Điền, gặp Ngọc Vương.', type: 'talk', npc: 'khotan:elder', reward: { exp: 500000, gold: 15000 } },
  { id: 'q17', lv: 50, giver: 'khotan', name: 'Ngọc bị tà hoá', text: 'Giáo chủ hút linh khí ngọc để luyện tà công. Diệt 20 Ngọc Tinh.', type: 'kill', goal: { ngoctinh: 20 }, reward: { exp: 1500000, gold: 30000, gear: { kind: 'armor', rarity: 3, ilvl: 50 } } },
  { id: 'q18', lv: 55, giver: 'khotan', name: 'Hộ pháp Côn Lôn', text: 'Lên núi tuyết Côn Lôn, diệt 20 Hắc Phong Hộ Pháp canh giữ tổng đàn.', type: 'kill', goal: { hophap: 20 }, reward: { exp: 2500000, gold: 40000, items: [['stone6', 5]] } },
  { id: 'q19', lv: 58, giver: 'khotan', name: 'Hắc Phong Giáo Chủ', text: 'Kết thúc mọi chuyện. Hạ Hắc Phong Giáo Chủ trên đỉnh Côn Lôn.', type: 'kill', goal: { b_giaochu: 1 }, reward: { exp: 5000000, gold: 100000, gear: { kind: 'weapon', rarity: 3, ilvl: 60 } } },
];

// EXP cần để lên cấp: khoảng (8 + 2,6×cấp) con quái cùng cấp
G.expNeed = (L) => Math.round(22 * Math.pow(L, 1.45) * (8 + 2.6 * L));
// EXP thưởng nhiệm vụ tính theo cấp nhiệm vụ để luôn cân bằng với đường EXP
G.questExp = function (q) {
  const k = q.type === 'talk' ? 0.3 : q.type === 'job' ? 0.6 : Object.keys(q.goal).some((m) => G.MONSTERS[m].elite || G.MONSTERS[m].boss) ? 0.9 : 0.55;
  return Math.round(G.expNeed(q.lv) * k);
};
G.MAX_LEVEL = 60;
