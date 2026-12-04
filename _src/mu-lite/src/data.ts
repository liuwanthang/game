// Bảng dữ liệu game: class, skill, map, quái, đồ. Thêm nội dung mới chủ yếu là sửa file này.

type ClassId = 'warrior' | 'wizard' | 'archer' | 'gladiator';
type StatKey = 'str' | 'agi' | 'vit' | 'ene';
type Slot = 'weapon' | 'helm' | 'armor' | 'pants' | 'gloves' | 'boots' | 'wings' | 'amulet' | 'ring';

interface ClassDef {
  id: ClassId; name: string; color: string; weapon: 'sword' | 'staff' | 'bow' | 'blade';
  base: Record<StatKey, number>; ppl: number; hpMul: number; main: 'str' | 'ene' | 'agi' | 'hybrid';
  basic: { range: number; kind: 'melee' | 'bolt' | 'arrow' }; skills: string[]; unlock?: number; desc: string;
}

const CLASSES: Record<ClassId, ClassDef> = {
  warrior: {
    id: 'warrior', name: 'Chiến binh', color: '#e04848', weapon: 'sword',
    base: { str: 28, agi: 20, vit: 25, ene: 10 }, ppl: 5, hpMul: 1.3, main: 'str',
    basic: { range: 58, kind: 'melee' }, skills: ['whirl', 'dash', 'roar', 'smite'],
    desc: 'Cận chiến, trâu, đánh lan quanh mình',
  },
  wizard: {
    id: 'wizard', name: 'Pháp sư', color: '#4a8cff', weapon: 'staff',
    base: { str: 15, agi: 18, vit: 15, ene: 32 }, ppl: 5, hpMul: 0.85, main: 'ene',
    basic: { range: 250, kind: 'bolt' }, skills: ['fireball', 'chain', 'manashield', 'meteor'],
    desc: 'Đánh xa diện rộng, máu mỏng',
  },
  archer: {
    id: 'archer', name: 'Cung thủ', color: '#4cc860', weapon: 'bow',
    base: { str: 20, agi: 28, vit: 20, ene: 15 }, ppl: 5, hpMul: 1.0, main: 'agi',
    basic: { range: 270, kind: 'arrow' }, skills: ['multishot', 'heal', 'spirit', 'pierce'],
    desc: 'Đánh xa, tự hồi máu và buff',
  },
  gladiator: {
    id: 'gladiator', name: 'Đấu sĩ', color: '#b45cff', weapon: 'blade',
    base: { str: 26, agi: 24, vit: 22, ene: 22 }, ppl: 7, hpMul: 1.15, main: 'hybrid',
    basic: { range: 60, kind: 'melee' }, skills: ['flameblade', 'cyclone', 'beam'], unlock: 150,
    desc: 'Lai cận chiến và phép. Mở khi có nhân vật đạt cấp 150',
  },
};

type SkillType = 'whirl' | 'dash' | 'buff' | 'smite' | 'proj' | 'chain' | 'meteor' | 'fan' | 'heal' | 'pierce' | 'beam';
interface SkillDef {
  id: string; name: string; short: string; unlock: number; mp: number; cd: number; k?: number; type: SkillType;
  range?: number; radius?: number; speed?: number; count?: number; jumps?: number; width?: number;
  buff?: 'roar' | 'shield' | 'spirit'; dur?: number; aoe?: boolean; desc: string;
}

const SKILLS: Record<string, SkillDef> = {
  whirl: { id: 'whirl', name: 'Chém xoáy', short: 'Xoáy', unlock: 1, mp: 6, cd: 0.9, k: 1.5, type: 'whirl', radius: 95, aoe: true, desc: 'Chém vòng tròn quanh mình' },
  dash: { id: 'dash', name: 'Đâm lao tới', short: 'Lao', unlock: 20, mp: 10, cd: 3, k: 1.9, type: 'dash', range: 190, width: 56, aoe: true, desc: 'Lướt về trước, gây sát thương trên đường đi' },
  roar: { id: 'roar', name: 'Tiếng gầm', short: 'Gầm', unlock: 50, mp: 25, cd: 5, type: 'buff', buff: 'roar', dur: 60, desc: '+20% máu tối đa trong 60 giây' },
  smite: { id: 'smite', name: 'Chém nộ', short: 'Nộ', unlock: 120, mp: 30, cd: 4, k: 4.2, type: 'smite', range: 75, desc: 'Một đòn cực mạnh vào 1 mục tiêu' },

  fireball: { id: 'fireball', name: 'Cầu lửa', short: 'Lửa', unlock: 1, mp: 5, cd: 0.6, k: 1.6, type: 'proj', range: 300, radius: 42, speed: 430, desc: 'Cầu lửa xanh, nổ nhỏ khi trúng' },
  chain: { id: 'chain', name: 'Sét lan', short: 'Sét', unlock: 25, mp: 12, cd: 1.4, k: 1.4, type: 'chain', range: 280, jumps: 4, aoe: true, desc: 'Sét nhảy qua 4 quái' },
  manashield: { id: 'manashield', name: 'Khiên ma lực', short: 'Khiên', unlock: 60, mp: 25, cd: 5, type: 'buff', buff: 'shield', dur: 60, desc: 'Giảm 30% sát thương nhận vào trong 60 giây' },
  meteor: { id: 'meteor', name: 'Mưa thiên thạch', short: 'Thạch', unlock: 130, mp: 35, cd: 5, k: 3, type: 'meteor', range: 300, radius: 150, aoe: true, desc: 'Thiên thạch rơi xuống diện rộng' },

  multishot: { id: 'multishot', name: 'Đa tiễn', short: 'Đa tiễn', unlock: 1, mp: 5, cd: 0.7, k: 1.0, type: 'fan', range: 320, count: 5, speed: 580, aoe: true, desc: 'Bắn 5 mũi tên hình quạt' },
  heal: { id: 'heal', name: 'Hồi máu', short: 'Hồi', unlock: 15, mp: 15, cd: 8, type: 'heal', desc: 'Hồi 30% máu' },
  spirit: { id: 'spirit', name: 'Tinh linh hộ mệnh', short: 'Tinh linh', unlock: 40, mp: 25, cd: 5, type: 'buff', buff: 'spirit', dur: 60, desc: '+20% công và thủ trong 60 giây' },
  pierce: { id: 'pierce', name: 'Tiễn xuyên', short: 'Xuyên', unlock: 110, mp: 20, cd: 2, k: 3, type: 'pierce', range: 440, speed: 720, aoe: true, desc: 'Mũi tên xuyên qua cả hàng quái' },

  flameblade: { id: 'flameblade', name: 'Kiếm lửa', short: 'K.Lửa', unlock: 1, mp: 8, cd: 0.8, k: 2.2, type: 'smite', range: 75, desc: 'Chém lửa vào 1 mục tiêu' },
  cyclone: { id: 'cyclone', name: 'Lốc sét', short: 'Lốc', unlock: 25, mp: 16, cd: 1.4, k: 1.8, type: 'whirl', radius: 125, aoe: true, desc: 'Lốc sét quét quanh mình' },
  beam: { id: 'beam', name: 'Tia năng lượng', short: 'Tia', unlock: 70, mp: 24, cd: 2.2, k: 2.6, type: 'beam', range: 420, width: 44, aoe: true, desc: 'Tia năng lượng đường thẳng dài' },
};

// ---------- Quái & map ----------
type MonShape = 'spider' | 'beast' | 'humanoid' | 'flyer' | 'plant' | 'golem';
interface MonDef {
  id: string; name: string; lvl: number; shape: MonShape; c1: string; c2: string; size: number;
  ranged?: boolean; speed?: number; respawn?: number;
}
interface MapDef {
  id: string; name: string; min: number; max: number; theme: string; size: number; safe?: boolean; hidden?: boolean;
  mons: MonDef[]; boss: MonDef | null;
}

const MAPS: MapDef[] = [
  { id: 'town', name: 'Thành Bình Minh', min: 1, max: 400, theme: 'town', size: 30, safe: true, mons: [], boss: null },
  {
    id: 'village', name: 'Làng Khởi Đầu', min: 1, max: 15, theme: 'grass', size: 64,
    mons: [
      { id: 'spiderling', name: 'Nhện con', lvl: 2, shape: 'spider', c1: '#5a4632', c2: '#d8a860', size: 13, speed: 70 },
      { id: 'bison', name: 'Bò rừng', lvl: 6, shape: 'beast', c1: '#7a5232', c2: '#e8d8b8', size: 19, speed: 65 },
      { id: 'goblin', name: 'Yêu tinh', lvl: 11, shape: 'humanoid', c1: '#5c9a3c', c2: '#8a5a2a', size: 15, speed: 80 },
    ],
    boss: { id: 'goblinking', name: 'Vua Yêu tinh', lvl: 15, shape: 'humanoid', c1: '#3c7a2c', c2: '#ffcc33', size: 28, speed: 75, respawn: 600 },
  },
  {
    id: 'forest', name: 'Rừng Sương', min: 15, max: 40, theme: 'forest', size: 64,
    mons: [
      { id: 'greywolf', name: 'Sói xám', lvl: 18, shape: 'beast', c1: '#6a6a72', c2: '#c8c8d0', size: 17, speed: 95 },
      { id: 'treant', name: 'Người cây', lvl: 27, shape: 'plant', c1: '#4a6a2a', c2: '#7a5a3a', size: 21, speed: 55 },
      { id: 'venomspider', name: 'Nhện độc', lvl: 35, shape: 'spider', c1: '#5a2a7a', c2: '#a6ff4a', size: 17, speed: 85 },
    ],
    boss: { id: 'ancienttree', name: 'Cây Cổ Thụ', lvl: 40, shape: 'plant', c1: '#2a5a1a', c2: '#ffcc33', size: 36, speed: 45, respawn: 900 },
  },
  {
    id: 'dungeon', name: 'Hầm Ngục Tối', min: 40, max: 80, theme: 'dungeon', size: 64,
    mons: [
      { id: 'skeleton', name: 'Bộ xương', lvl: 45, shape: 'humanoid', c1: '#d8d2bc', c2: '#6a6458', size: 16, speed: 80 },
      { id: 'bloodbat', name: 'Dơi máu', lvl: 58, shape: 'flyer', c1: '#7a1a2a', c2: '#ff4a5a', size: 15, speed: 110 },
      { id: 'wisp', name: 'Ma trơi', lvl: 70, shape: 'flyer', c1: '#4ac8ff', c2: '#e0ffff', size: 14, speed: 75, ranged: true },
    ],
    boss: { id: 'bonegeneral', name: 'Tướng Xương', lvl: 80, shape: 'humanoid', c1: '#e8e2cc', c2: '#ff4a4a', size: 32, speed: 70, respawn: 1200 },
  },
  {
    id: 'desert', name: 'Sa Mạc Đỏ', min: 80, max: 130, theme: 'desert', size: 64,
    mons: [
      { id: 'scorpion', name: 'Bọ cạp cát', lvl: 88, shape: 'spider', c1: '#a8602a', c2: '#ffd08a', size: 18, speed: 85 },
      { id: 'mummy', name: 'Xác ướp', lvl: 105, shape: 'humanoid', c1: '#d8c8a0', c2: '#8a7a50', size: 17, speed: 60 },
      { id: 'stonegolem', name: 'Thạch nhân', lvl: 120, shape: 'golem', c1: '#8a6a50', c2: '#ffb04a', size: 24, speed: 55 },
    ],
    boss: { id: 'sandemperor', name: 'Hoàng Đế Cát', lvl: 130, shape: 'humanoid', c1: '#c8902a', c2: '#ffe08a', size: 34, speed: 70, respawn: 1500 },
  },
  {
    id: 'ice', name: 'Băng Nguyên', min: 130, max: 190, theme: 'ice', size: 64,
    mons: [
      { id: 'snowwolf', name: 'Sói tuyết', lvl: 138, shape: 'beast', c1: '#e8f0ff', c2: '#7aa8d8', size: 18, speed: 100 },
      { id: 'yeti', name: 'Người tuyết', lvl: 160, shape: 'golem', c1: '#f0f4ff', c2: '#7ab8e8', size: 25, speed: 60 },
      { id: 'icemage', name: 'Pháp sư băng', lvl: 178, shape: 'humanoid', c1: '#3a6ab8', c2: '#bff0ff', size: 16, speed: 70, ranged: true },
    ],
    boss: { id: 'icedragon', name: 'Rồng Băng', lvl: 190, shape: 'beast', c1: '#9ad8ff', c2: '#ffffff', size: 40, speed: 70, respawn: 1800 },
  },
  {
    id: 'swamp', name: 'Đầm Độc', min: 190, max: 260, theme: 'swamp', size: 64,
    mons: [
      { id: 'poisonlizard', name: 'Thằn lằn độc', lvl: 200, shape: 'beast', c1: '#4a7a2a', c2: '#c8ff4a', size: 18, speed: 90 },
      { id: 'mushroomdemon', name: 'Nấm quỷ', lvl: 225, shape: 'plant', c1: '#8a2a6a', c2: '#ffd0f0', size: 20, speed: 60 },
      { id: 'swampwitch', name: 'Phù thủy đầm', lvl: 248, shape: 'humanoid', c1: '#3a4a2a', c2: '#b04aff', size: 16, speed: 70, ranged: true },
    ],
    boss: { id: 'swampmother', name: 'Mẹ Đầm Lầy', lvl: 260, shape: 'plant', c1: '#3a5a1a', c2: '#ff4aff', size: 40, speed: 50, respawn: 2400 },
  },
  {
    id: 'volcano', name: 'Núi Lửa', min: 260, max: 340, theme: 'volcano', size: 64,
    mons: [
      { id: 'firedemon', name: 'Quỷ lửa', lvl: 270, shape: 'humanoid', c1: '#8a1a1a', c2: '#ff8a2a', size: 17, speed: 85 },
      { id: 'hellhound', name: 'Chó địa ngục', lvl: 300, shape: 'beast', c1: '#3a1a1a', c2: '#ff4a1a', size: 19, speed: 110 },
      { id: 'lavagolem', name: 'Golem dung nham', lvl: 328, shape: 'golem', c1: '#3a2a2a', c2: '#ff7a1a', size: 26, speed: 55 },
    ],
    boss: { id: 'firelord', name: 'Chúa Tể Lửa', lvl: 340, shape: 'golem', c1: '#5a1a0a', c2: '#ffd04a', size: 42, speed: 60, respawn: 3000 },
  },
  {
    id: 'heaven', name: 'Thiên Giới', min: 340, max: 400, theme: 'heaven', size: 64,
    mons: [
      { id: 'fallenknight', name: 'Kỵ sĩ sa ngã', lvl: 352, shape: 'humanoid', c1: '#4a4a6a', c2: '#ffd84a', size: 18, speed: 85 },
      { id: 'darkangel', name: 'Thiên thần đen', lvl: 380, shape: 'flyer', c1: '#2a2a3a', c2: '#c8a8ff', size: 18, speed: 90, ranged: true },
    ],
    boss: { id: 'fallenking', name: 'Thiên Vương Sa Ngã', lvl: 400, shape: 'humanoid', c1: '#1a1a2a', c2: '#ffe08a', size: 38, speed: 75, respawn: 3600 },
  },
];
// Bí Cảnh: map ẩn, quái và boss sinh theo cấp người chơi lúc vào (xem rift.ts).
MAPS.push({ id: 'rift', name: 'Bí Cảnh Thử Thách', min: 20, max: 400, theme: 'rift', size: 36, hidden: true, mons: [], boss: null });

function mapById(id: string): MapDef { return MAPS.find((m) => m.id === id) || MAPS[0]; }

// ---------- Đồ ----------
const SLOTS: Slot[] = ['weapon', 'helm', 'armor', 'pants', 'gloves', 'boots', 'wings', 'amulet', 'ring'];
const SLOT_NAMES: Record<Slot, string> = {
  weapon: 'Vũ khí', helm: 'Mũ', armor: 'Áo', pants: 'Quần', gloves: 'Găng', boots: 'Giày',
  wings: 'Cánh', amulet: 'Dây chuyền', ring: 'Nhẫn',
};
const ARMOR_SLOTS: Slot[] = ['helm', 'armor', 'pants', 'gloves', 'boots'];
const ARMOR_DEF_MUL: Record<string, number> = { helm: 1, armor: 1.35, pants: 1.15, gloves: 0.8, boots: 0.8 };

// Cấp đồ tối đa của mỗi bậc, khớp với dải cấp của 8 map.
const TIER_BANDS = [15, 40, 80, 130, 190, 260, 340, 400];
const TIER_NAMES = ['Vải', 'Da Sói', 'Xương', 'Sa Thạch', 'Băng Tinh', 'Độc Long', 'Hỏa Ngục', 'Thiên Thần'];
const TIER_COLORS: [string, string][] = [
  ['#8a7a63', '#b8a888'], ['#6b4a2b', '#b0784a'], ['#cfc8b0', '#7d7660'], ['#c0602c', '#f0b050'],
  ['#7fc4e8', '#e8f8ff'], ['#4f8a3a', '#b6e65a'], ['#8a1e1e', '#ff8a2a'], ['#efe6bf', '#ffd84a'],
];
const WEAPON_NAMES: Record<string, string[]> = {
  sword: ['Kiếm Gỗ', 'Kiếm Sắt', 'Kiếm Xương', 'Đao Sa Mạc', 'Kiếm Băng', 'Rìu Độc', 'Kiếm Dung Nham', 'Thánh Kiếm'],
  staff: ['Gậy Gỗ', 'Trượng Sắt', 'Trượng Xương', 'Trượng Cát', 'Trượng Băng', 'Trượng Độc', 'Trượng Lửa', 'Thánh Trượng'],
  bow: ['Cung Gỗ', 'Cung Sắt', 'Cung Xương', 'Cung Sa Mạc', 'Cung Băng', 'Nỏ Độc', 'Cung Lửa', 'Thánh Cung'],
  blade: ['Đoản Đao', 'Song Kiếm', 'Huyết Kiếm', 'Đao Cát', 'Kiếm Sương', 'Kiếm Độc', 'Kiếm Hỏa', 'Kiếm Thiên'],
};
const WING_NAMES = ['Cánh Bướm', 'Cánh Dơi', 'Cánh Ma', 'Cánh Sa Mạc', 'Cánh Băng', 'Cánh Độc', 'Cánh Lửa', 'Cánh Thiên Thần'];
function tierOf(ilvl: number): number {
  for (let i = 0; i < TIER_BANDS.length; i++) if (ilvl <= TIER_BANDS[i]) return i;
  return TIER_BANDS.length - 1;
}

const RARITY = [
  { name: 'Thường', color: '#e8e8e8', mul: 1, opts: [0, 0], price: 1 },
  { name: 'Tốt', color: '#5fa8ff', mul: 1.1, opts: [1, 1], price: 2 },
  { name: 'Hoàn hảo', color: '#5ee07a', mul: 1.2, opts: [2, 3], price: 5 },
  { name: 'Bộ trang bị', color: '#ffcc33', mul: 1.25, opts: [2, 3], price: 10 },
  { name: 'Huyền thoại', color: '#ff8a2a', mul: 1.35, opts: [2, 3], price: 20 },
];

interface OptDef { name: string; kind: 'atk' | 'def' | 'any'; legend?: boolean; }
const OPTIONS: Record<string, OptDef> = {
  dmg_pct: { name: '+10% sát thương', kind: 'atk' },
  lifesteal: { name: 'Hút 3% máu khi đánh', kind: 'atk' },
  aspd: { name: '+7% tốc độ đánh', kind: 'atk' },
  crit: { name: '+5% tỉ lệ chí mạng', kind: 'atk' },
  hp_pct: { name: '+6% máu tối đa', kind: 'def' },
  def_pct: { name: '+8% phòng thủ', kind: 'def' },
  dmg_red: { name: 'Giảm 4% sát thương nhận', kind: 'def' },
  gold_pct: { name: '+20% vàng nhặt được', kind: 'any' },
  mp_pct: { name: '+10% mana tối đa', kind: 'any' },
  // chỉ có trên đồ Huyền thoại (rơi từ Bí Cảnh)
  leg_dmg: { name: '+15% sát thương', kind: 'any', legend: true },
  leg_cd: { name: 'Giảm 15% thời gian hồi chiêu', kind: 'any', legend: true },
  leg_regen: { name: 'Hồi 1% máu mỗi giây', kind: 'any', legend: true },
  leg_exp: { name: '+15% EXP nhận được', kind: 'any', legend: true },
};

// Đá nâng cấp và bình thuốc (vật phẩm xếp chồng).
interface StackDef { id: string; name: string; desc: string; price: number; sell: number; cls: 'stone' | 'potion' | 'key'; }
const STACKS: Record<string, StackDef> = {
  hp: { id: 'hp', name: 'Bình máu', desc: 'Hồi 40% máu tối đa', price: 30, sell: 5, cls: 'potion' },
  mp: { id: 'mp', name: 'Bình mana', desc: 'Hồi 50% mana tối đa', price: 30, sell: 5, cls: 'potion' },
  st_cuong: { id: 'st_cuong', name: 'Đá Cường hóa', desc: 'Nâng đồ từ +0 lên +6, chắc chắn thành công', price: 600, sell: 150, cls: 'stone' },
  st_linh: { id: 'st_linh', name: 'Đá Linh hồn', desc: 'Nâng đồ từ +6 lên +9, 60% thành công', price: 0, sell: 1500, cls: 'stone' },
  st_hon: { id: 'st_hon', name: 'Đá Hỗn mang', desc: 'Nâng đồ từ +9 lên +15', price: 0, sell: 4000, cls: 'stone' },
  rift_key: { id: 'rift_key', name: 'Chìa khóa Bí Cảnh', desc: 'Vào Bí Cảnh ngay, không phải chờ thời gian hồi', price: 0, sell: 500, cls: 'key' },
  st_bao: { id: 'st_bao', name: 'Đá Bảo hộ', desc: 'Dùng kèm Đá Hỗn mang khi nâng +13 đến +15, giữ nguyên cấp khi thất bại', price: 0, sell: 6000, cls: 'stone' },
};

// Bảng nâng cấp: mức đang có -> đá cần, tỉ lệ, kết quả khi thất bại.
interface UpgradeRule { stones: string[]; rate: number; fail: 'none' | 'minus1' | 'to7' | 'keep'; }
function upgradeRule(plus: number): UpgradeRule | null {
  if (plus < 6) return { stones: ['st_cuong'], rate: 1, fail: 'none' };
  if (plus < 9) return { stones: ['st_linh'], rate: 0.6, fail: 'minus1' };
  if (plus < 12) return { stones: ['st_hon'], rate: 0.45, fail: 'to7' };
  if (plus < 15) return { stones: ['st_hon', 'st_bao'], rate: 0.3, fail: 'keep' };
  return null;
}

// ---------- Công thức ----------
const MAX_LEVEL = 400;
function expToNext(L: number): number { return 20 * L * L + 80; }
function monExp(Q: number): number { return Math.floor(Q * Q / 2 + 20); }
function monHp(L: number): number { return Math.floor(25 + 0.12 * L * L + 10 * L); }
function monAtk(L: number): number { return Math.floor(4 + 1.5 * L + 0.006 * L * L); }
function monDef(L: number): number { return Math.floor(0.8 * L); }
function weaponAtk(ilvl: number): number { return 6 + ilvl * 1.2 + ilvl * ilvl * 0.004; }
function armorDef(ilvl: number): number { return 2 + ilvl * 0.35 + ilvl * ilvl * 0.001; }
