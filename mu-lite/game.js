(() => {
"use strict";
const BUILD_ID = "20261204143032";
// ---- util.ts ----
"use strict";
const TAU = Math.PI * 2;
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function rand(a, b) { return a + Math.random() * (b - a); }
function randInt(a, b) { return Math.floor(rand(a, b + 1)); }
function chance(p) { return Math.random() < p; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function dist(ax, ay, bx, by) { return Math.hypot(ax - bx, ay - by); }
function lerp(a, b, t) { return a + (b - a) * t; }
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
function fmt(n) {
    const s = Math.floor(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return n < 0 ? '-' + s : s;
}
function fmtShort(n) {
    if (n >= 1e9)
        return (n / 1e9).toFixed(2).replace('.', ',') + 'tỷ';
    if (n >= 1e6)
        return (n / 1e6).toFixed(2).replace('.', ',') + 'tr';
    if (n >= 1e4)
        return (n / 1e3).toFixed(1).replace('.', ',') + 'k';
    return fmt(n);
}
function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function seededRng(seed) {
    let a = seed >>> 0;
    return () => {
        a = (a + 0x6d2b79f5) >>> 0;
        let t = a;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}
function hashStr(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
        h ^= s.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return h >>> 0;
}
function shade(hex, k) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (k >= 0) {
        r += (255 - r) * k;
        g += (255 - g) * k;
        b += (255 - b) * k;
    }
    else {
        r *= 1 + k;
        g *= 1 + k;
        b *= 1 + k;
    }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
}

// ---- data.ts ----
"use strict";
const CLASSES = {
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
const SKILLS = {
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
const MAPS = [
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
MAPS.push({ id: 'rift', name: 'Bí Cảnh Thử Thách', min: 20, max: 400, theme: 'rift', size: 36, hidden: true, mons: [], boss: null });
function mapById(id) { return MAPS.find((m) => m.id === id) || MAPS[0]; }
const SLOTS = ['weapon', 'helm', 'armor', 'pants', 'gloves', 'boots', 'wings', 'amulet', 'ring'];
const SLOT_NAMES = {
    weapon: 'Vũ khí', helm: 'Mũ', armor: 'Áo', pants: 'Quần', gloves: 'Găng', boots: 'Giày',
    wings: 'Cánh', amulet: 'Dây chuyền', ring: 'Nhẫn',
};
const ARMOR_SLOTS = ['helm', 'armor', 'pants', 'gloves', 'boots'];
const ARMOR_DEF_MUL = { helm: 1, armor: 1.35, pants: 1.15, gloves: 0.8, boots: 0.8 };
const TIER_BANDS = [15, 40, 80, 130, 190, 260, 340, 400];
const TIER_NAMES = ['Vải', 'Da Sói', 'Xương', 'Sa Thạch', 'Băng Tinh', 'Độc Long', 'Hỏa Ngục', 'Thiên Thần'];
const TIER_COLORS = [
    ['#8a7a63', '#b8a888'], ['#6b4a2b', '#b0784a'], ['#cfc8b0', '#7d7660'], ['#c0602c', '#f0b050'],
    ['#7fc4e8', '#e8f8ff'], ['#4f8a3a', '#b6e65a'], ['#8a1e1e', '#ff8a2a'], ['#efe6bf', '#ffd84a'],
];
const WEAPON_NAMES = {
    sword: ['Kiếm Gỗ', 'Kiếm Sắt', 'Kiếm Xương', 'Đao Sa Mạc', 'Kiếm Băng', 'Rìu Độc', 'Kiếm Dung Nham', 'Thánh Kiếm'],
    staff: ['Gậy Gỗ', 'Trượng Sắt', 'Trượng Xương', 'Trượng Cát', 'Trượng Băng', 'Trượng Độc', 'Trượng Lửa', 'Thánh Trượng'],
    bow: ['Cung Gỗ', 'Cung Sắt', 'Cung Xương', 'Cung Sa Mạc', 'Cung Băng', 'Nỏ Độc', 'Cung Lửa', 'Thánh Cung'],
    blade: ['Đoản Đao', 'Song Kiếm', 'Huyết Kiếm', 'Đao Cát', 'Kiếm Sương', 'Kiếm Độc', 'Kiếm Hỏa', 'Kiếm Thiên'],
};
const WING_NAMES = ['Cánh Bướm', 'Cánh Dơi', 'Cánh Ma', 'Cánh Sa Mạc', 'Cánh Băng', 'Cánh Độc', 'Cánh Lửa', 'Cánh Thiên Thần'];
function tierOf(ilvl) {
    for (let i = 0; i < TIER_BANDS.length; i++)
        if (ilvl <= TIER_BANDS[i])
            return i;
    return TIER_BANDS.length - 1;
}
const RARITY = [
    { name: 'Thường', color: '#e8e8e8', mul: 1, opts: [0, 0], price: 1 },
    { name: 'Tốt', color: '#5fa8ff', mul: 1.1, opts: [1, 1], price: 2 },
    { name: 'Hoàn hảo', color: '#5ee07a', mul: 1.2, opts: [2, 3], price: 5 },
    { name: 'Bộ trang bị', color: '#ffcc33', mul: 1.25, opts: [2, 3], price: 10 },
    { name: 'Huyền thoại', color: '#ff8a2a', mul: 1.35, opts: [2, 3], price: 20 },
];
const OPTIONS = {
    dmg_pct: { name: '+10% sát thương', kind: 'atk' },
    lifesteal: { name: 'Hút 3% máu khi đánh', kind: 'atk' },
    aspd: { name: '+7% tốc độ đánh', kind: 'atk' },
    crit: { name: '+5% tỉ lệ chí mạng', kind: 'atk' },
    hp_pct: { name: '+6% máu tối đa', kind: 'def' },
    def_pct: { name: '+8% phòng thủ', kind: 'def' },
    dmg_red: { name: 'Giảm 4% sát thương nhận', kind: 'def' },
    gold_pct: { name: '+20% vàng nhặt được', kind: 'any' },
    mp_pct: { name: '+10% mana tối đa', kind: 'any' },
    leg_dmg: { name: '+15% sát thương', kind: 'any', legend: true },
    leg_cd: { name: 'Giảm 15% thời gian hồi chiêu', kind: 'any', legend: true },
    leg_regen: { name: 'Hồi 1% máu mỗi giây', kind: 'any', legend: true },
    leg_exp: { name: '+15% EXP nhận được', kind: 'any', legend: true },
};
const STACKS = {
    hp: { id: 'hp', name: 'Bình máu', desc: 'Hồi 40% máu tối đa', price: 30, sell: 5, cls: 'potion' },
    mp: { id: 'mp', name: 'Bình mana', desc: 'Hồi 50% mana tối đa', price: 30, sell: 5, cls: 'potion' },
    st_cuong: { id: 'st_cuong', name: 'Đá Cường hóa', desc: 'Nâng đồ từ +0 lên +6, chắc chắn thành công', price: 600, sell: 150, cls: 'stone' },
    st_linh: { id: 'st_linh', name: 'Đá Linh hồn', desc: 'Nâng đồ từ +6 lên +9, 60% thành công', price: 0, sell: 1500, cls: 'stone' },
    st_hon: { id: 'st_hon', name: 'Đá Hỗn mang', desc: 'Nâng đồ từ +9 lên +15', price: 0, sell: 4000, cls: 'stone' },
    rift_key: { id: 'rift_key', name: 'Chìa khóa Bí Cảnh', desc: 'Vào Bí Cảnh ngay, không phải chờ thời gian hồi', price: 0, sell: 500, cls: 'key' },
    st_bao: { id: 'st_bao', name: 'Đá Bảo hộ', desc: 'Dùng kèm Đá Hỗn mang khi nâng +13 đến +15, giữ nguyên cấp khi thất bại', price: 0, sell: 6000, cls: 'stone' },
};
function upgradeRule(plus) {
    if (plus < 6)
        return { stones: ['st_cuong'], rate: 1, fail: 'none' };
    if (plus < 9)
        return { stones: ['st_linh'], rate: 0.6, fail: 'minus1' };
    if (plus < 12)
        return { stones: ['st_hon'], rate: 0.45, fail: 'to7' };
    if (plus < 15)
        return { stones: ['st_hon', 'st_bao'], rate: 0.3, fail: 'keep' };
    return null;
}
const MAX_LEVEL = 400;
function expToNext(L) { return 20 * L * L + 80; }
function monExp(Q) { return Math.floor(Q * Q / 2 + 20); }
function monHp(L) { return Math.floor(25 + 0.12 * L * L + 10 * L); }
function monAtk(L) { return Math.floor(4 + 1.5 * L + 0.006 * L * L); }
function monDef(L) { return Math.floor(0.8 * L); }
function weaponAtk(ilvl) { return 6 + ilvl * 1.2 + ilvl * ilvl * 0.004; }
function armorDef(ilvl) { return 2 + ilvl * 0.35 + ilvl * ilvl * 0.001; }

// ---- state.ts ----
"use strict";
const G = {
    player: null,
    slot: -1,
    map: null,
    mons: [],
    projs: [],
    fx: [],
    drops: [],
    texts: [],
    teles: [],
    strikes: [],
    time: 0,
    nextId: 1,
    cam: { x: 0, y: 0, zoom: 1 },
    running: false,
    lastSave: 0,
    deathTimer: 0,
    lastHurt: -99,
    input: { mx: 0, my: 0, keys: {}, atkHeld: false, jx: 0, jy: 0, moveTo: null, targetId: 0, joyActive: false },
    auto: { on: false, state: 'find', targetId: 0, dropId: 0, anchorX: 0, anchorY: 0, anchorMap: '', wait: 0, stuck: 0, lastDist: 0 },
};
function defaultAuto(cls) {
    const skills = {};
    for (const s of CLASSES[cls].skills)
        skills[s] = true;
    return {
        radius: 10, skills, hpPct: 40, mpPct: 25,
        pickGold: true, pickStone: true, pickPotion: true, pickRarity: [true, true, true, true, true], pickClassOnly: false, pickUpgrades: true,
        returnTown: true, sellNormal: true, buyHp: 50, buyMp: 50,
    };
}

// ---- stats.ts ----
"use strict";
function plusMul(it) { return 1 + 0.04 * (it.plus || 0); }
function itemAtk(it) {
    return it.slot === 'weapon' ? Math.round(weaponAtk(it.ilvl) * RARITY[it.rarity].mul * plusMul(it)) : 0;
}
function itemDef(it) {
    if (ARMOR_SLOTS.includes(it.slot))
        return Math.round(armorDef(it.ilvl) * ARMOR_DEF_MUL[it.slot] * RARITY[it.rarity].mul * plusMul(it));
    if (it.slot === 'wings')
        return Math.round(armorDef(it.ilvl) * 1.2 * RARITY[it.rarity].mul * plusMul(it));
    if (it.slot === 'ring')
        return Math.round(armorDef(it.ilvl) * 0.5 * RARITY[it.rarity].mul * plusMul(it));
    return 0;
}
function itemHp(it) {
    return it.slot === 'amulet' ? Math.round((20 + it.ilvl * 4) * RARITY[it.rarity].mul * plusMul(it)) : 0;
}
function itemMp(it) {
    return it.slot === 'ring' ? Math.round((10 + it.ilvl * 1.5) * RARITY[it.rarity].mul * plusMul(it)) : 0;
}
function wingDmgPct(it) {
    return it.slot === 'wings' ? (12 + it.tier * 3 + (it.plus || 0)) / 100 : 0;
}
function computeStats(p, noBuffs = false) {
    const cls = CLASSES[p.cls];
    const s = p.stats;
    let atk = 0, def = s.agi / 3, hpAdd = 0, mpAdd = 0;
    let dmgPct = 0, lifesteal = 0, aspd = 0, crit = 0.05, hpPct = 0, defPct = 0, dmgRed = 0, goldPct = 0, mpPct = 0, setCount = 0;
    let cdRed = 0, regen = 0, expPct = 0;
    if (cls.main === 'str')
        atk += s.str / 4;
    else if (cls.main === 'agi')
        atk += s.agi / 4 + s.str / 8;
    else if (cls.main === 'ene')
        atk += s.ene / 4;
    else
        atk += (s.str + s.ene) / 5;
    for (const slot of SLOTS) {
        const it = p.equip[slot];
        if (!it)
            continue;
        atk += itemAtk(it);
        def += itemDef(it);
        hpAdd += itemHp(it);
        mpAdd += itemMp(it);
        dmgPct += wingDmgPct(it);
        if (it.rarity === 3)
            setCount++;
        for (const o of it.opts || []) {
            if (o === 'dmg_pct')
                dmgPct += 0.1;
            else if (o === 'lifesteal')
                lifesteal += 0.03;
            else if (o === 'aspd')
                aspd += 0.07;
            else if (o === 'crit')
                crit += 0.05;
            else if (o === 'hp_pct')
                hpPct += 0.06;
            else if (o === 'def_pct')
                defPct += 0.08;
            else if (o === 'dmg_red')
                dmgRed += 0.04;
            else if (o === 'gold_pct')
                goldPct += 0.2;
            else if (o === 'mp_pct')
                mpPct += 0.1;
            else if (o === 'leg_dmg')
                dmgPct += 0.15;
            else if (o === 'leg_cd')
                cdRed += 0.15;
            else if (o === 'leg_regen')
                regen += 0.01;
            else if (o === 'leg_exp')
                expPct += 0.15;
        }
    }
    if (setCount >= 3)
        dmgPct += 0.1;
    if (setCount >= 5)
        hpPct += 0.15;
    let maxHp = (60 + s.vit * 3 + p.level * 2) * cls.hpMul + hpAdd;
    let maxMp = 20 + s.ene * 2 + p.level + mpAdd;
    maxHp *= 1 + hpPct;
    maxMp *= 1 + mpPct;
    def *= 1 + defPct;
    const b = noBuffs ? {} : (p.buffs || {});
    const now = G.time;
    const lvlBonus = (id) => 1 + 0.01 * ((p.skills[id] || 1) - 1);
    if (b.roar > now)
        maxHp *= 1 + 0.2 * lvlBonus('roar');
    if (b.spirit > now) {
        atk *= 1 + 0.2 * lvlBonus('spirit');
        def *= 1 + 0.2 * lvlBonus('spirit');
    }
    if (b.shield > now)
        dmgRed += 0.3 * lvlBonus('manashield');
    const atkInterval = Math.max(0.28, 0.85 - s.agi * 0.0008) / (1 + aspd);
    return {
        atk: Math.max(1, Math.round(atk)), def: Math.round(def), maxHp: Math.round(maxHp), maxMp: Math.round(maxMp),
        crit: Math.min(0.6, crit), lifesteal, aspd, dmgPct, dmgRed: Math.min(0.75, dmgRed), goldPct, atkInterval, setCount,
        cdRed: Math.min(0.45, cdRed), regen, expPct,
    };
}
let derivedCache = null;
let derivedDirtyAt = -1;
function D() {
    if (!derivedCache || G.time - derivedDirtyAt > 0.2) {
        derivedCache = computeStats(G.player);
        derivedDirtyAt = G.time;
    }
    return derivedCache;
}
function invalidateStats() { derivedDirtyAt = -1; derivedCache = null; }
function skillUnlocked(p, id) { return p.level >= SKILLS[id].unlock; }
function skillLevel(p, id) { return p.skills[id] || 0; }
function gainExp(amount) {
    const p = G.player;
    if (p.level >= MAX_LEVEL)
        return;
    p.exp += amount;
    let leveled = false;
    while (p.level < MAX_LEVEL && p.exp >= expToNext(p.level)) {
        p.exp -= expToNext(p.level);
        p.level++;
        p.free += CLASSES[p.cls].ppl;
        p.skillPts += 1;
        leveled = true;
        for (const id of CLASSES[p.cls].skills) {
            if (p.level === SKILLS[id].unlock && !p.skills[id]) {
                p.skills[id] = 1;
                toast(`Học được skill mới: ${SKILLS[id].name}`, 'good');
            }
        }
    }
    if (p.level >= MAX_LEVEL)
        p.exp = 0;
    if (leveled) {
        invalidateStats();
        const d = D();
        p.hp = d.maxHp;
        p.mp = d.maxMp;
        toast(`Lên cấp ${p.level}! +${CLASSES[p.cls].ppl} điểm chỉ số, +1 điểm skill`, 'gold');
        G.fx.push({ kind: 'levelup', x: p.x, y: p.y, t: 0, life: 1.2, color: '#ffd84a' });
        addText(p.x, p.y - 50, 'LÊN CẤP!', '#ffd84a', 20);
        saveSoon();
    }
}
function powerScore(p, d) {
    const off = d.atk * (1 + d.dmgPct) * (1 + d.crit * 0.5) * (1 + d.aspd * 0.3) * (1 + d.cdRed * 0.5) * (1 + d.lifesteal * 1.5);
    const A = monAtk(p.level);
    const hit = Math.max(A * 0.12, A - d.def * 0.5) * (1 - d.dmgRed);
    const ehp = (d.maxHp / Math.max(1, hit)) * (1 + d.regen * 5);
    return Math.pow(off, 0.6) * Math.pow(ehp, 0.4);
}
let gainSig = '', gainBase = 0;
const gainCache = new Map();
function equipSignature(p) {
    return p.level + '|' + p.stats.str + ',' + p.stats.agi + ',' + p.stats.vit + ',' + p.stats.ene + '|' +
        SLOTS.map((s) => p.equip[s] ? p.equip[s].uid + '+' + (p.equip[s].plus || 0) : '-').join(',');
}
function itemGain(it) {
    const p = G.player;
    if (!p || it.kind !== 'equip')
        return null;
    if (it.slot === 'weapon' && it.cls !== p.cls)
        return null;
    const sig = equipSignature(p);
    if (sig !== gainSig) {
        gainSig = sig;
        gainCache.clear();
        gainBase = powerScore(p, computeStats(p, true));
    }
    const key = it.uid + '+' + (it.plus || 0);
    if (gainCache.has(key))
        return gainCache.get(key);
    let g;
    if (p.equip[it.slot] && p.equip[it.slot].uid === it.uid)
        g = 0;
    else {
        const trial = Object.assign({}, p, { equip: Object.assign({}, p.equip, { [it.slot]: it }) });
        g = powerScore(p, computeStats(trial, true)) / gainBase - 1;
    }
    gainCache.set(key, g);
    return g;
}
function isUpgrade(it) {
    const g = itemGain(it);
    return g !== null && g > 0.002 && reqLevel(it) <= G.player.level + 10;
}

// ---- items.ts ----
"use strict";
const BAG_SIZE = 48;
function weaponTypeOf(cls) { return CLASSES[cls].weapon; }
function rollRarity(ilvl, boss) {
    const r = Math.random();
    const setOk = ilvl >= 130 || boss;
    if (setOk && r < 0.005 * (boss ? 6 : 1))
        return 3;
    if (r < 0.05 * (boss ? 4 : 1))
        return 2;
    if (r < 0.2 * (boss ? 2 : 1))
        return 1;
    return 0;
}
function rollOpts(slot, rarity) {
    const [lo, hi] = RARITY[rarity].opts;
    const n = randInt(lo, hi);
    const kindOk = (k) => {
        const kind = OPTIONS[k].kind;
        if (slot === 'weapon' || slot === 'gloves')
            return kind !== 'def';
        if (slot === 'amulet' || slot === 'ring' || slot === 'wings')
            return true;
        return kind !== 'atk';
    };
    const pool = Object.keys(OPTIONS).filter((k) => !OPTIONS[k].legend && kindOk(k));
    const out = [];
    if (rarity === 4)
        out.push(pick(Object.keys(OPTIONS).filter((k) => OPTIONS[k].legend)));
    while (out.length < n + (rarity === 4 ? 1 : 0) && pool.length)
        out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
    return out;
}
function makeEquip(slot, ilvl, rarity, cls) {
    ilvl = clamp(Math.round(ilvl), 1, MAX_LEVEL);
    return {
        uid: uid(), kind: 'equip', slot, cls: slot === 'weapon' ? cls : undefined, tier: tierOf(ilvl), ilvl,
        plus: 0, rarity, opts: rollOpts(slot, rarity),
    };
}
function makeStack(sid, qty = 1) { return { uid: uid(), kind: 'stack', sid, qty }; }
function randomEquip(L, boss, mapIndex) {
    const ilvl = Math.max(1, L + randInt(-3, 4));
    let rarity = rollRarity(ilvl, boss);
    const r = Math.random();
    let slot;
    if (boss && mapIndex >= 3 && r < 0.12)
        slot = 'wings';
    else if (r < 0.3)
        slot = 'weapon';
    else if (r < 0.86)
        slot = pick(ARMOR_SLOTS);
    else
        slot = chance(0.5) ? 'amulet' : 'ring';
    let cls;
    if (slot === 'weapon') {
        const p = G.player;
        cls = p && chance(0.6) ? p.cls : pick(['warrior', 'wizard', 'archer', 'gladiator']);
    }
    if (slot === 'wings' && rarity === 0)
        rarity = 1;
    return makeEquip(slot, ilvl, rarity, cls);
}
function itemName(it) {
    if (it.kind === 'stack')
        return STACKS[it.sid].name;
    let base;
    if (it.slot === 'weapon')
        base = WEAPON_NAMES[weaponTypeOf(it.cls)][it.tier];
    else if (it.slot === 'wings')
        base = WING_NAMES[it.tier];
    else
        base = `${SLOT_NAMES[it.slot]} ${TIER_NAMES[it.tier]}`;
    return base;
}
function itemLabelHtml(it) {
    if (it.kind === 'stack') {
        const d = STACKS[it.sid];
        return `<span class="${d.cls}">${escapeHtml(d.name)}</span> <span class="q">×${it.qty}</span>`;
    }
    const plus = it.plus ? ` <span class="plus">+${it.plus}</span>` : '';
    return `<span class="r${it.rarity}">${escapeHtml(itemName(it))}</span>${plus}`;
}
function reqLevel(it) { return it.kind === 'equip' ? Math.max(1, Math.floor(it.ilvl * 0.75)) : 1; }
function canEquip(p, it) {
    if (it.kind !== 'equip')
        return 'Không mặc được';
    if (p.level < reqLevel(it))
        return `Cần cấp ${reqLevel(it)}`;
    if (it.slot === 'weapon' && it.cls !== p.cls)
        return `Chỉ dành cho ${CLASSES[it.cls].name}`;
    return null;
}
function sellPrice(it) {
    if (it.kind === 'stack')
        return STACKS[it.sid].sell * it.qty;
    return Math.floor((10 + it.ilvl * 8) * RARITY[it.rarity].price * (1 + (it.plus || 0) * 0.3));
}
function itemStatLines(it) {
    if (it.kind === 'stack')
        return [STACKS[it.sid].desc];
    const lines = [];
    const a = itemAtk(it), d = itemDef(it), h = itemHp(it), m = itemMp(it), w = wingDmgPct(it);
    if (a)
        lines.push(`Công: ${fmt(a)}`);
    if (d)
        lines.push(`Phòng thủ: ${fmt(d)}`);
    if (h)
        lines.push(`Máu: +${fmt(h)}`);
    if (m)
        lines.push(`Mana: +${fmt(m)}`);
    if (w)
        lines.push(`Sát thương: +${Math.round(w * 100)}%`);
    for (const o of it.opts || [])
        lines.push(`<span class="${OPTIONS[o].legend ? 'legend' : 'good'}">${OPTIONS[o].name}</span>`);
    if (it.rarity === 3)
        lines.push('<span class="goldc">Bộ: 3 món +10% sát thương, 5 món +15% máu</span>');
    return lines;
}
function bagFull(p) { return p.bag.length >= BAG_SIZE; }
function addToBag(it) {
    const p = G.player;
    if (it.kind === 'stack') {
        const ex = p.bag.find((b) => b.kind === 'stack' && b.sid === it.sid);
        if (ex) {
            ex.qty += it.qty;
            return true;
        }
    }
    if (bagFull(p))
        return false;
    p.bag.push(it);
    return true;
}
function countStack(sid) {
    const ex = G.player.bag.find((b) => b.kind === 'stack' && b.sid === sid);
    return ex ? ex.qty : 0;
}
function takeStack(sid, n) {
    const p = G.player;
    const ex = p.bag.find((b) => b.kind === 'stack' && b.sid === sid);
    if (!ex || ex.qty < n)
        return false;
    ex.qty -= n;
    if (ex.qty <= 0)
        p.bag.splice(p.bag.indexOf(ex), 1);
    return true;
}
function removeFromBag(it) {
    const p = G.player;
    const i = p.bag.indexOf(it);
    if (i >= 0)
        p.bag.splice(i, 1);
}
function equipItem(it) {
    const p = G.player;
    const why = canEquip(p, it);
    if (why)
        return why;
    removeFromBag(it);
    const old = p.equip[it.slot];
    p.equip[it.slot] = it;
    if (old)
        p.bag.push(old);
    afterEquipChange();
    return null;
}
function unequip(slot) {
    const p = G.player;
    const it = p.equip[slot];
    if (!it)
        return null;
    if (bagFull(p))
        return 'Túi đầy';
    delete p.equip[slot];
    p.bag.push(it);
    afterEquipChange();
    return null;
}
function afterEquipChange() {
    invalidateStats();
    const p = G.player, d = D();
    p.hp = Math.min(p.hp, d.maxHp);
    p.mp = Math.min(p.mp, d.maxMp);
    saveSoon();
}
function bagGroup(it) {
    if (it.kind === 'stack')
        return 3;
    const g = itemGain(it);
    if (g !== null && g > 0.002)
        return reqLevel(it) <= G.player.level ? 0 : 1;
    return 2;
}
function sortBag() {
    const p = G.player;
    const stackOrder = ['hp', 'mp', 'rift_key', 'st_cuong', 'st_linh', 'st_hon', 'st_bao'];
    p.bag.sort((a, b) => {
        const ga = bagGroup(a), gb = bagGroup(b);
        if (ga !== gb)
            return ga - gb;
        if (ga === 3)
            return stackOrder.indexOf(a.sid) - stackOrder.indexOf(b.sid);
        const xa = itemGain(a), xb = itemGain(b);
        if (xa === null || xb === null)
            return (xa === null ? 1 : 0) - (xb === null ? 1 : 0) || b.rarity - a.rarity;
        return xb - xa || b.rarity - a.rarity;
    });
}
function bestPerSlot() {
    const p = G.player, best = new Map();
    for (const it of p.bag) {
        if (it.kind !== 'equip' || reqLevel(it) > p.level)
            continue;
        const g = itemGain(it);
        if (g === null || g <= 0.002)
            continue;
        const cur = best.get(it.slot);
        if (!cur || g > cur.g)
            best.set(it.slot, { uid: it.uid, g });
    }
    return new Map([...best].map(([k, v]) => [k, v.uid]));
}
function equipBest() {
    let n = 0;
    for (let round = 0; round < SLOTS.length; round++) {
        const best = bestPerSlot();
        if (!best.size)
            break;
        const [, uid] = [...best][0];
        const it = G.player.bag.find((x) => x.uid === uid);
        if (!it || equipItem(it))
            break;
        n++;
    }
    return n;
}
function keepUids() {
    const best = new Map();
    for (const it of G.player.bag) {
        if (it.kind !== 'equip' || !isUpgrade(it))
            continue;
        const g = itemGain(it), cur = best.get(it.slot);
        if (!cur || g > cur.g)
            best.set(it.slot, { uid: it.uid, g });
    }
    return new Set([...best.values()].map((v) => v.uid));
}
function sellableNormal(it, keep = keepUids()) { return it.kind === 'equip' && it.rarity === 0 && !keep.has(it.uid); }
function tryUpgrade(it) {
    const rule = upgradeRule(it.plus || 0);
    if (!rule)
        return { ok: false, msg: 'Đồ đã đạt +15' };
    for (const s of rule.stones)
        if (countStack(s) < 1)
            return { ok: false, msg: `Thiếu ${STACKS[s].name}` };
    for (const s of rule.stones)
        takeStack(s, 1);
    const before = it.plus || 0;
    if (Math.random() < rule.rate) {
        it.plus = before + 1;
        afterEquipChange();
        return { ok: true, msg: `Thành công! ${itemName(it)} +${it.plus}` };
    }
    if (rule.fail === 'minus1')
        it.plus = Math.max(0, before - 1);
    else if (rule.fail === 'to7')
        it.plus = 7;
    afterEquipChange();
    const tail = it.plus === before ? 'giữ nguyên cấp' : `tụt về +${it.plus}`;
    return { ok: false, msg: `Thất bại, ${tail}` };
}

// ---- world.ts ----
"use strict";
const TILE = 32;
const THEMES = {
    town: { base: '#8c8270', alt: '#a39882', detail: '#6e6556', grid: 'rgba(0,0,0,.18)', tall: ['lamp'], flat: ['pebble'], tallN: 0, flatN: 120 },
    grass: { base: '#4c7c36', alt: '#5f9444', detail: '#3a6428', tall: ['tree', 'bush'], flat: ['flower', 'tuft', 'tuft'], tallN: 70, flatN: 900 },
    forest: { base: '#2e5226', alt: '#3a6630', detail: '#1f3a1a', tall: ['pine', 'pine', 'tree'], flat: ['tuft', 'mushroom'], tallN: 150, flatN: 700 },
    dungeon: { base: '#3b3742', alt: '#46424e', detail: '#2a2730', grid: 'rgba(0,0,0,.35)', tall: ['pillar', 'torch'], flat: ['bones', 'crack'], tallN: 60, flatN: 260 },
    desert: { base: '#b9743e', alt: '#c98a50', detail: '#9a5a2a', tall: ['cactus', 'rock'], flat: ['pebble', 'ripple'], tallN: 60, flatN: 500 },
    ice: { base: '#c6dbea', alt: '#dcebf5', detail: '#9dbcd2', tall: ['crystal', 'snowpine'], flat: ['snow', 'crack'], tallN: 70, flatN: 500 },
    swamp: { base: '#3d4a2c', alt: '#4a5634', detail: '#2a3420', tall: ['deadtree', 'bigshroom'], flat: ['pool', 'tuft'], tallN: 70, flatN: 380 },
    volcano: { base: '#3a2523', alt: '#47302c', detail: '#241616', tall: ['rock', 'vent'], flat: ['lava', 'crack', 'crack'], tallN: 60, flatN: 300 },
    rift: { base: '#241a34', alt: '#33264a', detail: '#160f22', grid: 'rgba(180,120,255,.12)', tall: ['crystal', 'pillar'], flat: ['star', 'crack'], tallN: 26, flatN: 260 },
    heaven: { base: '#e6dec4', alt: '#f2ecd8', detail: '#cfc4a0', grid: 'rgba(160,140,90,.18)', tall: ['pillar', 'cloud'], flat: ['star', 'pebble'], tallN: 50, flatN: 300 },
};
const groundCache = {};
function buildGround(def) {
    if (groundCache[def.id])
        return groundCache[def.id];
    const th = THEMES[def.theme];
    const n = def.size, w = n * TILE;
    const rng = seededRng(hashStr(def.id));
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = w;
    const g = cv.getContext('2d');
    g.fillStyle = th.base;
    g.fillRect(0, 0, w, w);
    for (let ty = 0; ty < n; ty++)
        for (let tx = 0; tx < n; tx++) {
            const v = rng();
            if (v < 0.35) {
                g.fillStyle = th.alt;
                g.globalAlpha = 0.25 + rng() * 0.3;
                g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
            }
            else if (v > 0.85) {
                g.fillStyle = th.detail;
                g.globalAlpha = 0.15 + rng() * 0.2;
                g.fillRect(tx * TILE, ty * TILE, TILE, TILE);
            }
        }
    g.globalAlpha = 1;
    for (let i = 0; i < n * 1.2; i++) {
        const x = rng() * w, y = rng() * w, r = 40 + rng() * 140;
        g.fillStyle = rng() < 0.5 ? th.alt : th.detail;
        g.globalAlpha = 0.12;
        g.beginPath();
        g.ellipse(x, y, r, r * (0.5 + rng() * 0.5), rng() * 3, 0, TAU);
        g.fill();
    }
    g.globalAlpha = 1;
    if (th.grid) {
        g.strokeStyle = th.grid;
        g.lineWidth = 1;
        for (let i = 0; i <= n; i++) {
            g.beginPath();
            g.moveTo(i * TILE, 0);
            g.lineTo(i * TILE, w);
            g.stroke();
            g.beginPath();
            g.moveTo(0, i * TILE);
            g.lineTo(w, i * TILE);
            g.stroke();
        }
    }
    for (let i = 0; i < th.flatN * (n / 64) * (n / 64); i++) {
        const x = rng() * w, y = rng() * w, k = th.flat[Math.floor(rng() * th.flat.length)];
        drawFlatDeco(g, k, x, y, rng);
    }
    if (def.id === 'town')
        drawTownGround(g, w);
    const grd = g.createLinearGradient(0, 0, 0, 60);
    g.fillStyle = 'rgba(0,0,0,.45)';
    g.fillRect(0, 0, w, 24);
    g.fillRect(0, w - 24, w, 24);
    g.fillRect(0, 0, 24, w);
    g.fillRect(w - 24, 0, 24, w);
    void grd;
    const decos = [];
    const entry = mapEntry(def);
    for (let i = 0; i < th.tallN; i++) {
        const x = 50 + rng() * (w - 100), y = 50 + rng() * (w - 100);
        if (dist(x, y, entry.x, entry.y) < 140)
            continue;
        if (def.id === 'rift' && dist(x, y, w / 2, w / 2) < 420)
            continue;
        decos.push({ x, y, kind: th.tall[Math.floor(rng() * th.tall.length)], s: 0.8 + rng() * 0.5 });
    }
    if (def.id === 'town')
        decos.push(...townDecos());
    const res = { ground: cv, decos };
    groundCache[def.id] = res;
    return res;
}
function drawFlatDeco(g, k, x, y, rng) {
    switch (k) {
        case 'flower': {
            const c = ['#ffd84a', '#ff7ab0', '#ffffff', '#a07aff'][Math.floor(rng() * 4)];
            g.fillStyle = c;
            for (let i = 0; i < 4; i++) {
                g.beginPath();
                g.arc(x + Math.cos(i * 1.57) * 2.5, y + Math.sin(i * 1.57) * 2.5, 2, 0, TAU);
                g.fill();
            }
            break;
        }
        case 'tuft':
            g.strokeStyle = 'rgba(20,40,10,.5)';
            g.lineWidth = 1.5;
            for (let i = -1; i <= 1; i++) {
                g.beginPath();
                g.moveTo(x + i * 3, y);
                g.lineTo(x + i * 5, y - 7);
                g.stroke();
            }
            break;
        case 'mushroom':
            g.fillStyle = '#d8c8b0';
            g.fillRect(x - 1, y - 3, 2, 4);
            g.fillStyle = '#c84a3a';
            g.beginPath();
            g.arc(x, y - 3, 4, Math.PI, 0);
            g.fill();
            break;
        case 'pebble':
            g.fillStyle = 'rgba(0,0,0,.18)';
            g.beginPath();
            g.ellipse(x, y, 3 + rng() * 3, 2 + rng() * 2, 0, 0, TAU);
            g.fill();
            break;
        case 'ripple':
            g.strokeStyle = 'rgba(120,60,20,.35)';
            g.lineWidth = 2;
            g.beginPath();
            g.arc(x, y + 20, 22, -2.2, -0.9);
            g.stroke();
            break;
        case 'bones':
            g.strokeStyle = 'rgba(230,225,205,.6)';
            g.lineWidth = 2.5;
            g.beginPath();
            g.moveTo(x - 6, y - 3);
            g.lineTo(x + 6, y + 3);
            g.moveTo(x - 6, y + 3);
            g.lineTo(x + 6, y - 3);
            g.stroke();
            break;
        case 'crack':
            g.strokeStyle = 'rgba(0,0,0,.3)';
            g.lineWidth = 1.5;
            g.beginPath();
            g.moveTo(x, y);
            g.lineTo(x + 8, y + 4);
            g.lineTo(x + 12, y - 3);
            g.lineTo(x + 20, y + 2);
            g.stroke();
            break;
        case 'snow':
            g.fillStyle = 'rgba(255,255,255,.7)';
            g.beginPath();
            g.ellipse(x, y, 8 + rng() * 10, 4 + rng() * 4, 0, 0, TAU);
            g.fill();
            break;
        case 'pool':
            g.fillStyle = 'rgba(40,60,30,.8)';
            g.beginPath();
            g.ellipse(x, y, 20 + rng() * 30, 10 + rng() * 14, 0, 0, TAU);
            g.fill();
            g.fillStyle = 'rgba(140,80,180,.25)';
            g.beginPath();
            g.ellipse(x, y, 12, 6, 0, 0, TAU);
            g.fill();
            break;
        case 'lava': {
            const r = 14 + rng() * 26;
            const rg = g.createRadialGradient(x, y, 2, x, y, r * 1.6);
            rg.addColorStop(0, 'rgba(255,200,60,.9)');
            rg.addColorStop(0.5, 'rgba(255,80,20,.7)');
            rg.addColorStop(1, 'rgba(255,60,0,0)');
            g.fillStyle = rg;
            g.beginPath();
            g.ellipse(x, y, r * 1.6, r, 0, 0, TAU);
            g.fill();
            break;
        }
        case 'star':
            g.fillStyle = 'rgba(255,230,140,.6)';
            g.beginPath();
            g.arc(x, y, 1.6, 0, TAU);
            g.fill();
            break;
    }
}
function drawTownGround(g, w) {
    g.fillStyle = 'rgba(200,190,160,.35)';
    g.beginPath();
    g.arc(w / 2, w / 2 + 60, 150, 0, TAU);
    g.fill();
    g.fillStyle = 'rgba(70,110,50,.6)';
    g.fillRect(0, 0, w, 90);
    g.fillRect(0, 0, 70, w);
    g.fillRect(w - 70, 0, 70, w);
    g.fillRect(0, w - 70, w, 70);
}
function townDecos() {
    return [
        { x: 300, y: 270, kind: 'house', s: 1, c: '#8a4a3a' },
        { x: 660, y: 270, kind: 'house', s: 1, c: '#3a5a8a' },
        { x: 480, y: 540, kind: 'fountain', s: 1 },
        { x: 380, y: 640, kind: 'lamp', s: 1 }, { x: 580, y: 640, kind: 'lamp', s: 1 },
        { x: 200, y: 520, kind: 'tree', s: 1.1 }, { x: 760, y: 520, kind: 'tree', s: 1.1 },
        { x: 150, y: 760, kind: 'tree', s: 1 }, { x: 810, y: 760, kind: 'tree', s: 1 },
    ];
}
function townNpcs() {
    return [
        { id: 'shop', name: 'Cửa hàng', x: 300, y: 345, color: '#e0a040', open: 'shop' },
        { id: 'smith', name: 'Thợ rèn', x: 660, y: 345, color: '#a0a0b8', open: 'smith' },
        { id: 'portal', name: 'Cổng dịch chuyển', x: 480, y: 800, color: '#8a5aff', open: 'maps' },
    ];
}
function mapEntry(def) {
    const w = def.size * TILE;
    if (def.id === 'town')
        return { x: 480, y: 660 };
    if (def.id === 'rift')
        return { x: w / 2, y: w / 2 + 120 };
    return { x: 170, y: w - 170 };
}
function newMon(def, x, y, elite, boss) {
    const L = def.lvl;
    const hp = Math.floor(monHp(L) * (elite ? 5 : 1) * (boss ? 20 : 1));
    return {
        id: G.nextId++, def, lvl: L, x, y, hp, maxHp: hp,
        atk: Math.floor(monAtk(L) * (elite ? 2 : 1) * (boss ? 1.8 : 1)), defn: monDef(L) * (boss ? 1.3 : 1),
        speed: (def.speed || 70) * (boss ? 0.9 : 1), sx: x, sy: y, tx: x, ty: y, state: 'idle', atkCd: rand(0.5, 1.5),
        elite, boss, respawnAt: 0, hit: 0, facing: 1, anim: Math.random() * 10, deadT: 0, aggro: false,
        skillCd: 5, size: def.size * (elite ? 1.3 : 1),
    };
}
function spawnMapMonsters(def) {
    G.mons = [];
    if (!def.mons.length)
        return;
    const w = def.size * TILE;
    const rng = seededRng(hashStr(def.id + '-spawn'));
    const entry = mapEntry(def);
    const maxD = dist(entry.x, entry.y, w - 150, 150);
    const groups = [{ x: entry.x + 230, y: entry.y - 150 }];
    let guard = 0;
    while (groups.length < 16 && guard++ < 3000) {
        const x = 140 + rng() * (w - 280), y = 140 + rng() * (w - 280);
        if (dist(x, y, entry.x, entry.y) < 220)
            continue;
        if (groups.some((g) => dist(g.x, g.y, x, y) < 210))
            continue;
        if (dist(x, y, w - 260, 260) < 240)
            continue;
        groups.push({ x, y });
    }
    const nT = def.mons.length;
    for (const gp of groups) {
        const d = dist(gp.x, gp.y, entry.x, entry.y) / maxD;
        const ti = clamp(Math.floor(d * nT * 1.05), 0, nT - 1);
        const md = def.mons[ti];
        const count = 3 + Math.floor(rng() * 3);
        for (let i = 0; i < count; i++) {
            const a = rng() * TAU, r = 20 + rng() * 70;
            G.mons.push(newMon(md, gp.x + Math.cos(a) * r, gp.y + Math.sin(a) * r, rng() < 0.06, false));
        }
    }
    if (def.boss) {
        const b = newMon(def.boss, w - 260, 260, false, true);
        const saved = G.player.bossTimers?.[def.id];
        if (saved && saved > Date.now()) {
            b.state = 'dead';
            b.hp = 0;
            b.respawnAt = G.time + (saved - Date.now()) / 1000;
            b.deadT = 99;
        }
        G.mons.push(b);
    }
}
function respawnMon(m) {
    const fresh = newMon(m.def, m.sx, m.sy, m.boss ? false : chance(0.06), m.boss);
    Object.assign(m, fresh, { id: G.nextId++ });
}
function enterMap(id, x, y) {
    const def = mapById(id);
    if (id !== 'rift')
        onLeaveRift();
    const { ground, decos } = buildGround(def);
    const w = def.size * TILE;
    const entry = mapEntry(def);
    G.map = { def, w, h: w, ground, decos, npcs: def.id === 'town' ? townNpcs() : [], entryX: entry.x, entryY: entry.y, bossTimer: 0 };
    G.projs = [];
    G.fx = [];
    G.drops = [];
    G.teles = [];
    G.texts = [];
    const p = G.player;
    p.mapId = id;
    p.x = x ?? entry.x;
    p.y = y ?? entry.y;
    G.input.moveTo = null;
    G.input.targetId = 0;
    spawnMapMonsters(def);
    G.fx.push({ kind: 'teleport', x: p.x, y: p.y, t: 0, life: 0.8, color: '#b48aff' });
    onMapChanged();
    saveSoon();
}

// ---- combat.ts ----
"use strict";
const PLAYER_SPEED = 165;
const PICK_RADIUS = 30;
function addText(x, y, text, color, size = 14) {
    if (G.texts.length > 80)
        G.texts.shift();
    G.texts.push({ x: x + rand(-8, 8), y, text, color, t: 0, size });
}
function aliveMons() { return G.mons.filter((m) => m.state !== 'dead'); }
function monById(id) { return G.mons.find((m) => m.id === id && m.state !== 'dead'); }
function nearestMon(x, y, maxR, near) {
    let best = null, bd = maxR;
    for (const m of G.mons) {
        if (m.state === 'dead')
            continue;
        if (near && dist(m.x, m.y, near.x, near.y) > near.r)
            continue;
        const d = dist(x, y, m.x, m.y);
        if (d < bd) {
            bd = d;
            best = m;
        }
    }
    return best;
}
function monsWithin(x, y, r) {
    return G.mons.filter((m) => m.state !== 'dead' && dist(x, y, m.x, m.y) <= r + m.size * 0.5);
}
function calcDmg(k, m) {
    const d = D();
    const raw = Math.max(0.1 * d.atk * k, d.atk * k - m.defn / 2);
    const crit = Math.random() < d.crit;
    const dmg = raw * (crit ? 1.5 : 1) * (1 + d.dmgPct) * rand(0.9, 1.1);
    return { dmg: Math.max(1, Math.round(dmg)), crit };
}
function skillK(id) {
    const s = SKILLS[id];
    return (s.k || 1) * (1 + 0.05 * (skillLevel(G.player, id) - 1));
}
function hitMon(m, dmg, crit) {
    if (m.state === 'dead')
        return;
    m.hp -= dmg;
    m.hit = 0.12;
    m.aggro = true;
    if (m.state !== 'return')
        m.state = 'chase';
    addText(m.x, m.y - m.size - 10, fmt(dmg), crit ? '#ffcc33' : '#ffffff', crit ? 18 : 14);
    const ls = D().lifesteal;
    if (ls > 0) {
        const p = G.player;
        p.hp = Math.min(D().maxHp, p.hp + dmg * ls);
    }
    if (m.hp <= 0)
        killMon(m);
}
function strike(m, k) { const r = calcDmg(k, m); hitMon(m, r.dmg, r.crit); }
function killMon(m) {
    const p = G.player;
    m.hp = 0;
    m.state = 'dead';
    m.deadT = 0;
    m.respawnAt = m.once ? Infinity : G.time + (m.boss ? (m.def.respawn || 600) : 8);
    p.kills++;
    let exp = monExp(m.lvl) * (m.elite ? 6 : 1) * (m.boss ? 30 : 1);
    if (p.level - m.lvl > 20)
        exp *= 0.1;
    exp *= 1 + D().expPct;
    if (m.rift && rift)
        exp *= RIFT_DIFFS[rift.diff].exp;
    exp = Math.max(1, Math.floor(exp));
    addText(m.x, m.y - m.size - 26, `+${fmt(exp)} EXP`, '#b48aff', 12);
    gainExp(exp);
    if (m.boss && !m.rift) {
        p.bossTimers = p.bossTimers || {};
        p.bossTimers[G.map.def.id] = Date.now() + (m.def.respawn || 600) * 1000;
        toast(`Đã hạ ${m.def.name}!`, 'gold');
        saveSoon();
    }
    rollDrops(m);
    if (m.rift && m.boss && rift)
        riftWin(m);
}
function stoneForLevel(L) {
    const opts = [['st_cuong', 10]];
    if (L >= 30)
        opts.push(['st_linh', 5]);
    if (L >= 80)
        opts.push(['st_hon', 2.5]);
    if (L >= 130)
        opts.push(['st_bao', 1.2]);
    let tot = opts.reduce((a, b) => a + b[1], 0), r = Math.random() * tot;
    for (const [id, w] of opts) {
        if ((r -= w) <= 0)
            return id;
    }
    return 'st_cuong';
}
function rollDrops(m) {
    const mapIndex = MAPS.indexOf(G.map.def);
    const drops = [];
    const add = (d) => drops.push({ id: G.nextId++, x: m.x, y: m.y, t: 0, ...d });
    const mult = m.boss ? 10 : m.elite ? 3 : 1;
    if (m.boss || chance(0.6))
        add({ gold: Math.max(1, Math.round((2 + m.lvl * 2) * rand(0.8, 1.2) * mult)) });
    if (m.boss) {
        const n = randInt(3, 5);
        for (let i = 0; i < n; i++) {
            const it = randomEquip(m.lvl, true, mapIndex);
            if (i === 0 && it.rarity < 2) {
                it.rarity = 2;
                it.opts = rollOpts(it.slot, 2);
            }
            add({ item: it });
        }
        for (let i = randInt(2, 3); i > 0; i--)
            add({ item: makeStack(stoneForLevel(m.lvl)) });
        if (!m.rift && chance(0.5))
            add({ item: makeStack('rift_key') });
    }
    else {
        if (chance(m.elite ? 0.3 : 0.1))
            add({ item: randomEquip(m.lvl, false, mapIndex) });
        if (chance(m.elite ? 0.09 : 0.03))
            add({ item: makeStack(stoneForLevel(m.lvl)) });
        if (chance(0.08))
            add({ item: makeStack(chance(0.6) ? 'hp' : 'mp') });
        if (m.elite && !m.rift && chance(0.03))
            add({ item: makeStack('rift_key') });
    }
    drops.forEach((d, i) => {
        if (drops.length > 1) {
            const a = (i / drops.length) * TAU;
            d.x += Math.cos(a) * 22;
            d.y += Math.sin(a) * 16;
        }
        G.drops.push(d);
    });
}
function playerHurt(raw) {
    const p = G.player;
    if (p.dead)
        return;
    const d = D();
    let dmg = Math.max(raw * 0.12, raw - d.def * 0.5) * (1 - d.dmgRed) * rand(0.9, 1.1);
    dmg = Math.max(1, Math.round(dmg));
    p.hp -= dmg;
    G.lastHurt = G.time;
    addText(p.x, p.y - 48, `-${fmt(dmg)}`, '#ff5a4a', 15);
    if (p.hp <= 0)
        playerDie();
}
function playerDie() {
    const p = G.player;
    p.hp = 0;
    p.dead = true;
    G.deathTimer = 3;
    if (G.auto.on) {
        setAuto(false);
        toast('Auto đã tắt vì nhân vật gục ngã', 'bad');
    }
    if (rift)
        riftFail('Nhân vật gục ngã');
    showDeath(true);
}
let potCd = 0;
function usePotion(sid, silent = false) {
    const p = G.player;
    if (p.dead || potCd > 0)
        return false;
    const d = D();
    if (sid === 'hp' && p.hp >= d.maxHp)
        return false;
    if (sid === 'mp' && p.mp >= d.maxMp)
        return false;
    if (!takeStack(sid, 1)) {
        if (!silent)
            toast(`Hết ${STACKS[sid].name}`, 'bad');
        return false;
    }
    potCd = 0.6;
    if (sid === 'hp') {
        const v = d.maxHp * 0.4;
        p.hp = Math.min(d.maxHp, p.hp + v);
        addText(p.x, p.y - 50, `+${fmt(v)}`, '#5ee07a', 14);
    }
    else {
        p.mp = Math.min(d.maxMp, p.mp + d.maxMp * 0.5);
    }
    G.fx.push({ kind: 'ring', x: p.x, y: p.y, t: 0, life: 0.4, color: sid === 'hp' ? '#ff6a6a' : '#6a9aff', r: 30 });
    return true;
}
function faceToward(x) { const p = G.player; if (Math.abs(x - p.x) > 2)
    p.facing = x < p.x ? -1 : 1; }
function moveToward(o, tx, ty, speed, dt, stopAt = 0) {
    const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
    if (d <= stopAt + 0.5)
        return true;
    const step = Math.min(speed * dt, d - stopAt);
    o.x += (dx / d) * step;
    o.y += (dy / d) * step;
    return d - step <= stopAt + 0.5;
}
function clampToMap(o) {
    o.x = clamp(o.x, 30, G.map.w - 30);
    o.y = clamp(o.y, 40, G.map.h - 30);
}
function basicAttack(m) {
    const p = G.player, cls = CLASSES[p.cls];
    faceToward(m.x);
    p.atkAnim = 0.25;
    p.atkTimer = D().atkInterval;
    if (cls.basic.kind === 'melee') {
        strike(m, 1);
        G.fx.push({ kind: 'slash', x: m.x, y: m.y, t: 0, life: 0.2, color: '#ffffff', a: p.facing });
    }
    else {
        const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1, sp = cls.basic.kind === 'arrow' ? 560 : 420;
        const r = calcDmg(0.95, m);
        G.projs.push({ x: p.x, y: p.y - 18, vx: dx / d * sp, vy: dy / d * sp, life: (cls.basic.range + 80) / sp, owner: 'p',
            color: cls.basic.kind === 'arrow' ? '#e8e0c0' : '#8ab8ff', kind: cls.basic.kind === 'arrow' ? 'arrow' : 'bolt',
            dmg: r.dmg, crit: r.crit, aoe: 0, pierce: false, hits: new Set(), size: 6 });
    }
}
function skillMpCost(id) {
    const s = SKILLS[id], lv = skillLevel(G.player, id) || 1;
    return Math.round(s.mp * (1 + 0.03 * (lv - 1)) + G.player.level * 0.08);
}
function skillReady(id) {
    const p = G.player;
    return skillUnlocked(p, id) && (p.cds[id] || 0) <= G.time && p.mp >= skillMpCost(id) && !p.dead;
}
function castSkill(id, target, silent = false) {
    const p = G.player, s = SKILLS[id];
    if (!s || p.dead || G.map.def.safe && s.type !== 'buff' && s.type !== 'heal')
        return false;
    if (!skillUnlocked(p, id)) {
        if (!silent)
            toast(`Mở ở cấp ${s.unlock}`);
        return false;
    }
    if ((p.cds[id] || 0) > G.time)
        return false;
    const cost = skillMpCost(id);
    if (p.mp < cost) {
        if (!silent)
            toast('Không đủ mana', 'bad');
        return false;
    }
    const color = CLASSES[p.cls].color;
    const reach = (s.range || s.radius || 100) + 40;
    if (!target || target.state === 'dead')
        target = nearestMon(p.x, p.y, reach);
    const needsTarget = s.type === 'smite' || s.type === 'chain';
    if (needsTarget && (!target || dist(p.x, p.y, target.x, target.y) > reach)) {
        if (!silent)
            toast('Không có mục tiêu trong tầm');
        return false;
    }
    let dirX = p.facing || 1, dirY = 0;
    if (target) {
        const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy) || 1;
        dirX = dx / d;
        dirY = dy / d;
        faceToward(target.x);
    }
    p.mp -= cost;
    p.cds[id] = G.time + s.cd * (1 - D().cdRed);
    p.atkAnim = 0.3;
    const k = skillK(id);
    switch (s.type) {
        case 'whirl':
            for (const m of monsWithin(p.x, p.y, s.radius))
                strike(m, k);
            G.fx.push({ kind: 'whirl', x: p.x, y: p.y, t: 0, life: 0.35, color: id === 'cyclone' ? '#c08aff' : color, r: s.radius });
            break;
        case 'dash': {
            p.dashT = 0.18;
            p.dashVx = dirX * s.range / 0.18;
            p.dashVy = dirY * s.range / 0.18;
            const hits = new Set();
            p.dashHits = hits;
            p.dashK = k;
            p.dashW = s.width;
            G.fx.push({ kind: 'trail', x: p.x, y: p.y, x2: p.x + dirX * s.range, y2: p.y + dirY * s.range, t: 0, life: 0.35, color });
            break;
        }
        case 'buff': {
            p.buffs[s.buff] = G.time + s.dur;
            invalidateStats();
            G.fx.push({ kind: 'buff', x: p.x, y: p.y, t: 0, life: 0.8, color: s.buff === 'shield' ? '#6ab0ff' : s.buff === 'roar' ? '#ff6a4a' : '#7aff8a' });
            addText(p.x, p.y - 56, s.name, '#ffe08a', 13);
            break;
        }
        case 'heal': {
            const d = D();
            const v = d.maxHp * 0.3 * (1 + 0.02 * (skillLevel(p, id) - 1)) + p.stats.ene;
            p.hp = Math.min(d.maxHp, p.hp + v);
            addText(p.x, p.y - 50, `+${fmt(v)}`, '#5ee07a', 15);
            G.fx.push({ kind: 'buff', x: p.x, y: p.y, t: 0, life: 0.8, color: '#7aff8a' });
            break;
        }
        case 'smite':
            strike(target, k);
            G.fx.push({ kind: 'bigslash', x: target.x, y: target.y, t: 0, life: 0.35, color: id === 'flameblade' ? '#ff8a2a' : color, a: p.facing });
            break;
        case 'proj': {
            const sp = s.speed;
            G.projs.push({ x: p.x, y: p.y - 18, vx: dirX * sp, vy: dirY * sp, life: (s.range + 60) / sp, owner: 'p', color: '#5aa8ff',
                kind: 'fire', dmg: 0, aoe: s.radius, pierce: false, hits: new Set(), size: 10, crit: false });
            G.projs[G.projs.length - 1].k = k;
            break;
        }
        case 'fan': {
            const base = Math.atan2(dirY, dirX), n = s.count, spread = 0.7;
            for (let i = 0; i < n; i++) {
                const a = base + (i - (n - 1) / 2) * (spread / (n - 1));
                const pr = { x: p.x, y: p.y - 18, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, life: (s.range + 40) / s.speed,
                    owner: 'p', color: '#9aff8a', kind: 'arrow', dmg: 0, aoe: 0, pierce: false, hits: new Set(), size: 7 };
                pr.k = k;
                G.projs.push(pr);
            }
            break;
        }
        case 'pierce': {
            const pr = { x: p.x, y: p.y - 18, vx: dirX * s.speed, vy: dirY * s.speed, life: s.range / s.speed, owner: 'p', color: '#7aff6a',
                kind: 'pierce', dmg: 0, aoe: 0, pierce: true, hits: new Set(), size: 14 };
            pr.k = k;
            G.projs.push(pr);
            break;
        }
        case 'chain': {
            const pts = [p.x, p.y - 20];
            const hit = new Set();
            let cur = target, mul = 1;
            for (let j = 0; j < s.jumps && cur; j++) {
                strike(cur, k * mul);
                hit.add(cur.id);
                pts.push(cur.x, cur.y - cur.size * 0.6);
                mul *= 0.85;
                const from = cur;
                cur = null;
                let bd = 170;
                for (const m of G.mons) {
                    if (m.state === 'dead' || hit.has(m.id))
                        continue;
                    const dd = dist(from.x, from.y, m.x, m.y);
                    if (dd < bd) {
                        bd = dd;
                        cur = m;
                    }
                }
            }
            G.fx.push({ kind: 'lightning', x: p.x, y: p.y, t: 0, life: 0.3, color: '#bfe0ff', pts });
            break;
        }
        case 'meteor': {
            const cx = target ? target.x : p.x + dirX * 150, cy = target ? target.y : p.y + dirY * 150;
            for (let i = 0; i < 6; i++) {
                const a = Math.random() * TAU, r = Math.random() * s.radius * 0.6;
                G.strikes.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, r: 75, t: 0.25 + i * 0.12, k: k * 0.55, skill: id });
            }
            break;
        }
        case 'beam': {
            const len = s.range, hw = s.width / 2;
            for (const m of aliveMons()) {
                const rx = m.x - p.x, ry = m.y - p.y;
                const along = rx * dirX + ry * dirY;
                if (along < 0 || along > len)
                    continue;
                const perp = Math.abs(rx * dirY - ry * dirX);
                if (perp <= hw + m.size * 0.5)
                    strike(m, k);
            }
            G.fx.push({ kind: 'beam', x: p.x, y: p.y - 18, x2: p.x + dirX * len, y2: p.y - 18 + dirY * len, t: 0, life: 0.3, color: '#d08aff', r: s.width });
            break;
        }
    }
    return true;
}
function updatePlayer(dt) {
    const p = G.player, inp = G.input, d = D();
    potCd = Math.max(0, potCd - dt);
    p.anim += dt;
    p.atkAnim = Math.max(0, (p.atkAnim || 0) - dt);
    p.atkTimer = Math.max(0, (p.atkTimer || 0) - dt);
    if (p.dead) {
        G.deathTimer -= dt;
        setDeathCount(Math.ceil(G.deathTimer));
        if (G.deathTimer <= 0) {
            p.dead = false;
            invalidateStats();
            p.hp = D().maxHp;
            p.mp = D().maxMp;
            showDeath(false);
            enterMap('town');
        }
        return;
    }
    p.hp = Math.min(d.maxHp, p.hp + d.maxHp * ((G.time - G.lastHurt > 4 ? 0.012 : 0.003) + d.regen) * dt);
    p.mp = Math.min(d.maxMp, p.mp + d.maxMp * 0.02 * dt);
    for (const k in p.buffs)
        if (p.buffs[k] <= G.time) {
            delete p.buffs[k];
            invalidateStats();
        }
    if (p.dashT > 0) {
        const step = Math.min(dt, p.dashT);
        p.x += p.dashVx * step;
        p.y += p.dashVy * step;
        p.dashT -= step;
        clampToMap(p);
        const hits = p.dashHits, w = p.dashW || 50;
        for (const m of monsWithin(p.x, p.y, w))
            if (!hits.has(m.id)) {
                hits.add(m.id);
                strike(m, p.dashK || 1);
            }
        return;
    }
    let mx = 0, my = 0;
    const k = inp.keys;
    if (k.KeyW || k.ArrowUp)
        my -= 1;
    if (k.KeyS || k.ArrowDown)
        my += 1;
    if (k.KeyA || k.ArrowLeft)
        mx -= 1;
    if (k.KeyD || k.ArrowRight)
        mx += 1;
    if (inp.joyActive) {
        mx = inp.jx;
        my = inp.jy;
    }
    const manual = Math.hypot(mx, my) > 0.15;
    p.moving = false;
    if (manual) {
        const l = Math.max(1, Math.hypot(mx, my));
        p.x += (mx / l) * PLAYER_SPEED * dt;
        p.y += (my / l) * PLAYER_SPEED * dt;
        p.moving = true;
        if (Math.abs(mx) > 0.1)
            p.facing = mx < 0 ? -1 : 1;
        inp.moveTo = null;
        inp.targetId = 0;
        if (G.auto.on) {
            G.auto.anchorX = p.x;
            G.auto.anchorY = p.y;
            G.auto.anchorMap = p.mapId;
            G.auto.targetId = 0;
            G.auto.state = 'find';
        }
    }
    else {
        if (inp.atkHeld && !G.map.def.safe) {
            const cur = monById(inp.targetId);
            if (!cur || dist(p.x, p.y, cur.x, cur.y) > 330) {
                const n = nearestMon(p.x, p.y, 330);
                inp.targetId = n ? n.id : 0;
            }
        }
        const t = inp.targetId ? monById(inp.targetId) : null;
        if (inp.targetId && !t)
            inp.targetId = 0;
        if (t) {
            const range = CLASSES[p.cls].basic.range + t.size * 0.5;
            const dd = dist(p.x, p.y, t.x, t.y);
            if (dd > range) {
                moveToward(p, t.x, t.y, PLAYER_SPEED, dt, range - 4);
                p.moving = true;
                faceToward(t.x);
            }
            else if (p.atkTimer <= 0 && (inp.atkHeld || G.auto.on || inp.targetId))
                basicAttack(t);
        }
        else if (inp.moveTo) {
            faceToward(inp.moveTo.x);
            p.moving = true;
            if (moveToward(p, inp.moveTo.x, inp.moveTo.y, PLAYER_SPEED, dt))
                inp.moveTo = null;
        }
    }
    clampToMap(p);
    for (let i = G.drops.length - 1; i >= 0; i--) {
        const dr = G.drops[i];
        if (dr.t < 0.4)
            continue;
        if (dist(p.x, p.y, dr.x, dr.y) < PICK_RADIUS && shouldPick(dr))
            pickDrop(dr);
    }
}
function shouldPick(dr) {
    const a = G.player.auto;
    if (dr.gold)
        return true;
    const it = dr.item;
    if (it.kind === 'stack') {
        const c = STACKS[it.sid].cls;
        return c === 'key' ? true : c === 'stone' ? a.pickStone : a.pickPotion;
    }
    if (a.pickUpgrades !== false && isUpgrade(it))
        return true;
    if (!a.pickRarity[it.rarity])
        return false;
    if (a.pickClassOnly && it.slot === 'weapon' && it.cls !== G.player.cls)
        return false;
    return true;
}
let bagFullWarned = 0;
function pickDrop(dr) {
    const p = G.player;
    if (dr.gold) {
        const g = Math.round(dr.gold * (1 + D().goldPct));
        p.gold += g;
        addText(dr.x, dr.y - 14, `+${fmt(g)} vàng`, '#ffd666', 12);
    }
    else {
        if (!addToBag(dr.item)) {
            if (G.time - bagFullWarned > 5) {
                toast('Túi đầy!', 'bad');
                bagFullWarned = G.time;
            }
            return false;
        }
        const it = dr.item;
        if (it.kind === 'equip' && it.rarity >= 2)
            toast(`Nhặt được ${itemName(it)} (${RARITY[it.rarity].name})`, it.rarity >= 3 ? 'gold' : 'good');
        else if (it.kind === 'equip' && isUpgrade(it))
            toast(`Nhặt được đồ tốt hơn: ${itemName(it)}`, 'good');
        addText(dr.x, dr.y - 14, itemName(it), it.kind === 'equip' ? RARITY[it.rarity].color : '#d7a6ff', 12);
    }
    G.drops.splice(G.drops.indexOf(dr), 1);
    return true;
}
function pickNearby() {
    const p = G.player;
    let n = 0;
    for (const dr of [...G.drops])
        if (dist(p.x, p.y, dr.x, dr.y) < 110 && pickDrop(dr))
            n++;
    if (!n)
        toast('Không có đồ gần đây');
}
function updateMons(dt) {
    const p = G.player, safe = G.map.def.safe;
    for (const m of G.mons) {
        m.anim += dt;
        m.hit = Math.max(0, m.hit - dt);
        if (m.state === 'dead') {
            m.deadT += dt;
            if (G.time >= m.respawnAt && dist(p.x, p.y, m.sx, m.sy) > 160)
                respawnMon(m);
            continue;
        }
        const dp = dist(m.x, m.y, p.x, p.y);
        const leash = dist(m.x, m.y, m.sx, m.sy);
        if (m.state === 'idle') {
            if (dist(m.x, m.y, m.tx, m.ty) < 4) {
                if (Math.random() < dt * 0.4) {
                    const a = Math.random() * TAU, r = Math.random() * 60;
                    m.tx = m.sx + Math.cos(a) * r;
                    m.ty = m.sy + Math.sin(a) * r;
                }
            }
            else {
                m.facing = m.tx < m.x ? -1 : 1;
                moveToward(m, m.tx, m.ty, m.speed * 0.4, dt);
            }
            const aggroR = m.boss ? 220 : m.def.ranged ? 200 : 150;
            if (!p.dead && !safe && dp < aggroR)
                m.state = 'chase';
        }
        else if (m.state === 'chase') {
            if (p.dead || (!m.rift && leash > (m.boss ? 600 : 450))) {
                m.state = 'return';
                continue;
            }
            const range = m.def.ranged ? 190 : m.size * 0.6 + 24;
            m.facing = p.x < m.x ? -1 : 1;
            if (dp > range)
                moveToward(m, p.x, p.y, m.speed, dt, range - 2);
            m.atkCd -= dt;
            if (dp <= range + 4 && m.atkCd <= 0) {
                m.atkCd = m.boss ? 1.1 : 1.4;
                if (m.def.ranged) {
                    const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1, sp = 260;
                    G.projs.push({ x: m.x, y: m.y - m.size * 0.7, vx: dx / d * sp, vy: dy / d * sp, life: 1.4, owner: 'm', color: m.def.c2,
                        kind: 'mbolt', dmg: m.atk, aoe: 0, pierce: false, hits: new Set(), size: 7 });
                }
                else {
                    playerHurt(m.atk);
                    G.fx.push({ kind: 'claw', x: p.x, y: p.y - 16, t: 0, life: 0.2, color: '#ff6a5a', a: m.facing });
                }
            }
            if (m.boss) {
                m.skillCd -= dt;
                if (m.rift && !m.summoned && m.hp < m.maxHp * 0.5) {
                    m.summoned = true;
                    riftSummon(m);
                }
                if (m.skillCd <= 0 && dp < 320) {
                    m.skillCd = m.rift ? 4.5 : 6;
                    const tk = m.rift ? 0.75 : 1;
                    if (Math.random() < 0.5)
                        G.teles.push({ x: p.x, y: p.y, r: 110, t: 0, warn: 1.3, dmg: m.atk * 2.2 * tk });
                    else
                        G.teles.push({ x: m.x, y: m.y, r: 180, t: 0, warn: 1.5, dmg: m.atk * 2.5 * tk });
                }
            }
        }
        else if (m.state === 'return') {
            m.facing = m.sx < m.x ? -1 : 1;
            if (moveToward(m, m.sx, m.sy, m.speed * 1.6, dt)) {
                m.state = 'idle';
                m.hp = m.maxHp;
                m.aggro = false;
                m.tx = m.x;
                m.ty = m.y;
            }
        }
    }
    const live = aliveMons();
    for (let i = 0; i < live.length; i++)
        for (let j = i + 1; j < live.length; j++) {
            const a = live[i], b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a.size + b.size) * 0.6;
            if (d > 0 && d < min) {
                const push = (min - d) / 2 / d;
                a.x -= dx * push;
                a.y -= dy * push;
                b.x += dx * push;
                b.y += dy * push;
            }
        }
}
function updateProjectiles(dt) {
    const p = G.player;
    for (let i = G.projs.length - 1; i >= 0; i--) {
        const pr = G.projs[i];
        pr.x += pr.vx * dt;
        pr.y += pr.vy * dt;
        pr.life -= dt;
        let dead = pr.life <= 0;
        if (pr.owner === 'p') {
            for (const m of G.mons) {
                if (m.state === 'dead' || pr.hits.has(m.id))
                    continue;
                if (dist(pr.x, pr.y + 18, m.x, m.y) < m.size * 0.7 + pr.size) {
                    const k = pr.k;
                    if (pr.aoe > 0) {
                        for (const mm of monsWithin(pr.x, pr.y + 18, pr.aoe))
                            strike(mm, k);
                        G.fx.push({ kind: 'boom', x: pr.x, y: pr.y + 18, t: 0, life: 0.3, color: pr.color, r: pr.aoe });
                    }
                    else if (k)
                        strike(m, k);
                    else
                        hitMon(m, pr.dmg, pr.crit);
                    pr.hits.add(m.id);
                    if (!pr.pierce) {
                        dead = true;
                        break;
                    }
                }
            }
        }
        else if (!p.dead && dist(pr.x, pr.y + 16, p.x, p.y) < 20) {
            playerHurt(pr.dmg);
            dead = true;
        }
        if (dead)
            G.projs.splice(i, 1);
    }
    for (let i = G.strikes.length - 1; i >= 0; i--) {
        const s = G.strikes[i];
        s.t -= dt;
        if (s.t <= 0) {
            for (const m of monsWithin(s.x, s.y, s.r))
                strike(m, s.k);
            G.fx.push({ kind: 'boom', x: s.x, y: s.y, t: 0, life: 0.35, color: '#ff9a3a', r: s.r });
            G.strikes.splice(i, 1);
        }
    }
    for (let i = G.teles.length - 1; i >= 0; i--) {
        const t = G.teles[i];
        t.t += dt;
        if (t.t >= t.warn) {
            if (!p.dead && dist(p.x, p.y, t.x, t.y) < t.r)
                playerHurt(t.dmg);
            G.fx.push({ kind: 'boom', x: t.x, y: t.y, t: 0, life: 0.4, color: '#ff3a2a', r: t.r });
            G.teles.splice(i, 1);
        }
    }
}
function updateMisc(dt) {
    for (let i = G.fx.length - 1; i >= 0; i--) {
        const f = G.fx[i];
        f.t += dt;
        if (f.t >= f.life)
            G.fx.splice(i, 1);
    }
    for (let i = G.texts.length - 1; i >= 0; i--) {
        const t = G.texts[i];
        t.t += dt;
        t.y -= 32 * dt;
        if (t.t > 1.1)
            G.texts.splice(i, 1);
    }
    for (let i = G.drops.length - 1; i >= 0; i--) {
        const d = G.drops[i];
        d.t += dt;
        if (d.t > 120)
            G.drops.splice(i, 1);
    }
}

// ---- auto.ts ----
"use strict";
function teleCost(def) { return def.safe ? 0 : def.min * 5; }
function setAuto(on) {
    const A = G.auto, p = G.player;
    if (on && G.map.def.safe) {
        toast('Hãy ra bãi train rồi mới bật Auto');
        on = false;
    }
    A.on = on;
    if (on) {
        A.anchorX = p.x;
        A.anchorY = p.y;
        A.anchorMap = p.mapId;
        A.state = 'find';
        A.targetId = 0;
        A.wait = 0;
        G.input.moveTo = null;
        G.input.targetId = 0;
        G.input.atkHeld = false;
        toast('Đã bật Auto tại vị trí hiện tại', 'good');
    }
    updateAutoButton();
}
function autoNeedsTown() {
    const p = G.player, a = p.auto;
    if (!a.returnTown)
        return false;
    if (G.map.def.id === 'rift')
        return false;
    return countStack('hp') === 0 || bagFull(p);
}
const ignoredDrops = new Set();
function chooseSkill(t) {
    const p = G.player, a = p.auto;
    const crowd = monsWithin(p.x, p.y, 160).length;
    const list = CLASSES[p.cls].skills.filter((id) => a.skills[id] !== false && skillReady(id));
    const attack = list.filter((id) => !['buff', 'heal'].includes(SKILLS[id].type));
    const inRange = (id) => {
        const s = SKILLS[id], d = dist(p.x, p.y, t.x, t.y) - t.size * 0.5;
        if (s.type === 'whirl')
            return d <= s.radius;
        return d <= (s.range || 80);
    };
    const usable = attack.filter(inRange);
    if (!usable.length)
        return null;
    if (crowd >= 3) {
        const aoe = usable.filter((id) => SKILLS[id].aoe);
        if (aoe.length)
            return aoe.sort((x, y) => (SKILLS[y].k || 0) - (SKILLS[x].k || 0))[0];
    }
    return usable.sort((x, y) => (SKILLS[y].k || 0) - (SKILLS[x].k || 0))[0];
}
function updateAuto(dt) {
    const A = G.auto, p = G.player;
    if (!A.on || p.dead)
        return;
    const a = p.auto, d = D();
    A.wait = Math.max(0, A.wait - dt);
    if (p.hp < d.maxHp * a.hpPct / 100)
        usePotion('hp', true);
    if (p.mp < d.maxMp * a.mpPct / 100)
        usePotion('mp', true);
    if (!G.map.def.safe) {
        for (const id of CLASSES[p.cls].skills) {
            const s = SKILLS[id];
            if (a.skills[id] === false || !skillReady(id))
                continue;
            if (s.type === 'buff' && !(p.buffs[s.buff] > G.time + 1))
                castSkill(id, null, true);
            if (s.type === 'heal' && p.hp < d.maxHp * 0.6)
                castSkill(id, null, true);
        }
        if (p.hp < d.maxHp * 0.15 && countStack('hp') === 0 && A.state !== 'town') {
            A.state = 'town';
            A.wait = 0;
        }
    }
    if (A.wait > 0)
        return;
    const radius = a.radius * TILE;
    switch (A.state) {
        case 'find': {
            if (G.map.def.safe) {
                if (A.anchorMap && !mapById(A.anchorMap).safe) {
                    A.state = 'town';
                    return;
                }
                setAuto(false);
                return;
            }
            if (autoNeedsTown()) {
                A.state = 'town';
                return;
            }
            let bestDrop = null, bd = 260;
            for (const dr of G.drops) {
                if (ignoredDrops.has(dr.id) || !shouldPick(dr))
                    continue;
                if (dist(dr.x, dr.y, A.anchorX, A.anchorY) > radius + 40)
                    continue;
                const dd = dist(p.x, p.y, dr.x, dr.y);
                if (dd < bd) {
                    bd = dd;
                    bestDrop = dr;
                }
            }
            if (bestDrop) {
                A.dropId = bestDrop.id;
                A.state = 'loot';
                A.stuck = 0;
                G.input.targetId = 0;
                return;
            }
            const t = nearestMon(p.x, p.y, radius * 2.5, { x: A.anchorX, y: A.anchorY, r: radius })
                || nearestMon(A.anchorX, A.anchorY, radius * 1.6);
            if (t) {
                A.targetId = t.id;
                A.state = 'fight';
                A.stuck = 0;
                return;
            }
            G.input.targetId = 0;
            if (dist(p.x, p.y, A.anchorX, A.anchorY) > 30)
                G.input.moveTo = { x: A.anchorX, y: A.anchorY };
            break;
        }
        case 'fight': {
            const t = monById(A.targetId);
            if (!t || dist(t.x, t.y, A.anchorX, A.anchorY) > radius * 1.6 + 120) {
                A.state = 'find';
                G.input.targetId = 0;
                return;
            }
            const closer = nearestMon(p.x, p.y, 70);
            const target = closer && closer.state === 'chase' ? closer : t;
            A.targetId = target.id;
            const sk = chooseSkill(target);
            if (sk)
                castSkill(sk, target, true);
            G.input.moveTo = null;
            G.input.targetId = target.id;
            break;
        }
        case 'loot': {
            const dr = G.drops.find((x) => x.id === A.dropId);
            if (!dr) {
                A.state = 'find';
                return;
            }
            A.stuck += dt;
            if (A.stuck > 4) {
                ignoredDrops.add(dr.id);
                A.state = 'find';
                return;
            }
            const att = nearestMon(p.x, p.y, 60);
            if (att && att.state === 'chase') {
                A.targetId = att.id;
                A.state = 'fight';
                return;
            }
            G.input.targetId = 0;
            G.input.moveTo = { x: dr.x, y: dr.y };
            if (dist(p.x, p.y, dr.x, dr.y) < PICK_RADIUS && !pickDrop(dr)) {
                ignoredDrops.add(dr.id);
                A.state = 'find';
            }
            break;
        }
        case 'town': {
            G.input.targetId = 0;
            G.input.moveTo = null;
            if (!G.map.def.safe) {
                toast('Auto: về thành tiếp tế');
                enterMap('town');
                A.wait = 1;
                return;
            }
            autoShop();
            A.state = 'return';
            A.wait = 1.2;
            break;
        }
        case 'return': {
            const def = mapById(A.anchorMap);
            if (def.safe) {
                setAuto(false);
                return;
            }
            const cost = teleCost(def);
            if (p.gold < cost) {
                toast('Không đủ vàng để quay lại bãi train, Auto tắt', 'bad');
                setAuto(false);
                return;
            }
            if (countStack('hp') === 0 && a.returnTown) {
                toast('Không mua được bình máu, Auto tắt', 'bad');
                setAuto(false);
                return;
            }
            if (bagFull(p) && a.returnTown) {
                toast('Túi đầy đồ không bán được (đồ tốt hơn hoặc đồ hiếm), Auto tắt', 'bad');
                setAuto(false);
                return;
            }
            p.gold -= cost;
            enterMap(A.anchorMap, A.anchorX, A.anchorY);
            A.state = 'find';
            A.wait = 0.5;
            break;
        }
    }
}
function autoShop() {
    const p = G.player, a = p.auto;
    let sold = 0, earned = 0;
    if (a.sellNormal) {
        const keep = keepUids();
        for (const it of [...p.bag]) {
            if (sellableNormal(it, keep)) {
                earned += sellPrice(it);
                removeFromBag(it);
                sold++;
            }
        }
        p.gold += earned;
    }
    const buy = (sid, target) => {
        const need = Math.max(0, target - countStack(sid));
        const n = Math.min(need, Math.floor(p.gold / STACKS[sid].price));
        if (n > 0 && addToBag(makeStack(sid, n))) {
            p.gold -= n * STACKS[sid].price;
            return n;
        }
        return 0;
    };
    const nh = buy('hp', a.buyHp), nm = buy('mp', a.buyMp);
    toast(`Auto: bán ${sold} món (+${fmt(earned)} vàng), mua ${nh} bình máu, ${nm} bình mana`, 'gold');
    saveSoon();
}

// ---- rift.ts ----
"use strict";
const RIFT_COOLDOWN_MIN = 15;
const RIFT_TIME = 300;
const RIFT_WAVES = 3;
const RIFT_MIN_LEVEL = 20;
const RIFT_DIFFS = [
    { name: 'Thường', lvlAdd: 0, hp: 1.2, atk: 1, exp: 1.2, legend: 0.2, wings: 0.08, desc: 'Quái ngang cấp bạn' },
    { name: 'Khó', lvlAdd: 5, hp: 1.8, atk: 1.35, exp: 1.5, legend: 0.45, wings: 0.15, desc: 'Quái hơn bạn 5 cấp, máu và công cao hơn' },
    { name: 'Địa ngục', lvlAdd: 15, hp: 3, atk: 1.9, exp: 2, legend: 0.85, wings: 0.3, desc: 'Quái hơn bạn 15 cấp, boss rất mạnh, cần tự né đòn' },
];
let rift = null;
let riftReadyNotified = true;
function riftTemplateMap(L) {
    const hunt = MAPS.filter((m) => !m.safe && !m.hidden && m.mons.length);
    return hunt.find((m) => L >= m.min && L <= m.max) || (L < hunt[0].min ? hunt[0] : hunt[hunt.length - 1]);
}
function riftWaitSec(p) { return Math.max(0, Math.ceil(((p.riftReadyAt || 0) - Date.now()) / 1000)); }
function riftBlock(diff) {
    const p = G.player, clears = p.riftClears || [0, 0, 0];
    if (p.level < RIFT_MIN_LEVEL)
        return `Cần cấp ${RIFT_MIN_LEVEL}`;
    if (diff > 0 && !(clears[diff - 1] > 0))
        return `Cần qua ${RIFT_DIFFS[diff - 1].name} trước`;
    if (riftWaitSec(p) > 0 && countStack('rift_key') < 1)
        return 'Đang hồi';
    return null;
}
function enterRift(diff) {
    const p = G.player, why = riftBlock(diff);
    if (why) {
        toast(why, 'bad');
        return;
    }
    if (riftWaitSec(p) > 0) {
        takeStack('rift_key', 1);
        toast('Đã dùng 1 Chìa khóa Bí Cảnh');
    }
    else
        p.riftReadyAt = Date.now() + RIFT_COOLDOWN_MIN * 60000;
    riftReadyNotified = false;
    if (G.auto.on)
        setAuto(false);
    closePanel();
    const L = clamp(p.level + RIFT_DIFFS[diff].lvlAdd, 1, MAX_LEVEL);
    rift = null;
    enterMap('rift');
    rift = { diff, lvl: L, wave: 0, timeLeft: RIFT_TIME, phase: 'wave', nextAt: G.time + 2, endAt: 0, tpl: riftTemplateMap(L) };
    p.hp = D().maxHp;
    p.mp = D().maxMp;
    toast(`Bí Cảnh ${RIFT_DIFFS[diff].name}: hạ ${RIFT_WAVES} đợt quái và boss trong 5 phút`, 'gold');
    saveSoon();
}
function riftMon(def, L, x, y, elite, boss) {
    const r = rift, k = RIFT_DIFFS[r.diff];
    const m = newMon({ ...def, lvl: L }, x, y, elite, boss);
    m.maxHp = Math.round(m.maxHp * k.hp * (boss ? 1.2 : 1));
    m.hp = m.maxHp;
    m.atk = Math.round((boss ? monAtk(L) * 1.25 : m.atk) * k.atk);
    m.once = true;
    m.rift = true;
    m.state = 'chase';
    m.aggro = true;
    return m;
}
function spawnWave(n) {
    const r = rift, c = G.map.w / 2;
    const count = 5 + n * 2, elites = Math.max(0, n - 2);
    for (let i = 0; i < count; i++) {
        const a = (i / count) * TAU + rand(-0.2, 0.2), d = rand(220, 330);
        G.mons.push(riftMon(pick(r.tpl.mons), r.lvl, c + Math.cos(a) * d, c + Math.sin(a) * d * 0.8, i < elites, false));
    }
    G.fx.push({ kind: 'teleport', x: c, y: c, t: 0, life: 0.8, color: '#b48aff', r: 160 });
    toast(`Đợt ${n}/${RIFT_WAVES}`, 'gold');
}
function spawnRiftBoss() {
    const r = rift, c = G.map.w / 2;
    const base = r.tpl.boss || MAPS.find((m) => m.boss && !m.hidden).boss;
    const def = { ...base, id: 'riftboss', name: 'Chúa Tể Bí Cảnh', c2: '#d08aff', size: base.size + 4 };
    const b = riftMon(def, Math.min(MAX_LEVEL, r.lvl + 2), c, c - 140, false, true);
    b.skillCd = 4;
    G.mons.push(b);
    G.fx.push({ kind: 'levelup', x: c, y: c - 140, t: 0, life: 1.2, color: '#d08aff' });
    toast('Chúa Tể Bí Cảnh xuất hiện!', 'bad');
}
function riftSummon(b) {
    const r = rift;
    if (!r)
        return;
    for (let i = 0; i < 4; i++) {
        const a = (i / 4) * TAU;
        G.mons.push(riftMon(pick(r.tpl.mons), r.lvl, b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 70, i === 0, false));
    }
    toast('Boss gọi thêm quái!', 'bad');
}
function updateRift(dt) {
    const p = G.player;
    if (!riftReadyNotified && riftWaitSec(p) === 0) {
        riftReadyNotified = true;
        toast('Bí Cảnh đã mở lại, vào qua Bản đồ hoặc Cổng dịch chuyển', 'gold');
    }
    const r = rift;
    if (!r || G.map.def.id !== 'rift')
        return;
    if (r.phase === 'done') {
        if (G.time >= r.endAt) {
            toast('Đã rời Bí Cảnh');
            enterMap('town');
        }
        return;
    }
    if (r.phase === 'fail')
        return;
    r.timeLeft -= dt;
    if (r.timeLeft <= 0) {
        riftFail('Hết giờ');
        return;
    }
    const alive = G.mons.some((m) => m.state !== 'dead');
    if (r.phase === 'wave' && !alive) {
        if (r.nextAt === 0)
            r.nextAt = G.time + 1.5;
        else if (G.time >= r.nextAt) {
            r.nextAt = 0;
            if (r.wave < RIFT_WAVES) {
                r.wave++;
                spawnWave(r.wave);
            }
            else {
                r.phase = 'boss';
                spawnRiftBoss();
            }
        }
    }
}
function makeLegendary(L) {
    const p = G.player;
    const slot = chance(0.35) ? 'weapon' : pick([...ARMOR_SLOTS, 'amulet', 'ring']);
    return makeEquip(slot, L + randInt(0, 3), 4, p.cls);
}
function riftWin(b) {
    const r = rift, p = G.player, k = RIFT_DIFFS[r.diff];
    r.phase = 'done';
    r.endAt = G.time + 45;
    p.riftClears = p.riftClears || [0, 0, 0];
    p.riftClears[r.diff] = (p.riftClears[r.diff] || 0) + 1;
    const items = [];
    if (chance(k.legend))
        items.push(makeLegendary(r.lvl));
    else {
        const it = randomEquip(r.lvl, true, 4);
        it.rarity = 2;
        it.opts = rollOpts(it.slot, 2);
        items.push(it);
    }
    for (let i = 0; i < 2; i++) {
        const it = randomEquip(r.lvl, true, 4);
        if (it.rarity < 1) {
            it.rarity = 1;
            it.opts = rollOpts(it.slot, 1);
        }
        items.push(it);
    }
    if (chance(k.wings))
        items.push(makeEquip('wings', r.lvl, 2));
    for (let i = randInt(3, 5); i > 0; i--)
        items.push(makeStack(stoneForLevel(r.lvl)));
    if (r.diff === 2)
        items.push(makeStack('st_bao'));
    if (chance(0.2 + r.diff * 0.15))
        items.push(makeStack('rift_key'));
    const gold = Math.round((2 + r.lvl * 2) * 40 * (1 + r.diff));
    const drops = [{ id: G.nextId++, x: b.x, y: b.y, gold, t: 0 }];
    for (const it of items)
        drops.push({ id: G.nextId++, x: b.x, y: b.y, item: it, t: 0 });
    drops.forEach((d, i) => { const a = (i / drops.length) * TAU; d.x += Math.cos(a) * 46; d.y += Math.sin(a) * 34; G.drops.push(d); });
    const exp = Math.floor(monExp(r.lvl) * 8 * k.exp);
    addText(p.x, p.y - 70, `+${fmt(exp)} EXP`, '#d08aff', 16);
    gainExp(exp);
    G.fx.push({ kind: 'levelup', x: b.x, y: b.y, t: 0, life: 1.5, color: '#ff8a2a' });
    toast(`Hoàn thành Bí Cảnh ${k.name}! Nhặt phần thưởng, tự rời sau 45 giây`, 'gold');
    saveSoon();
}
function riftFail(reason) {
    const r = rift;
    if (!r || r.phase === 'done' || r.phase === 'fail')
        return;
    r.phase = 'fail';
    toast(`Bí Cảnh thất bại: ${reason}`, 'bad');
    if (G.auto.on)
        setAuto(false);
    setTimeout(() => { if (G.map && G.map.def.id === 'rift' && G.player && !G.player.dead)
        enterMap('town'); }, 1500);
}
function onLeaveRift() {
    if (rift && (rift.phase === 'wave' || rift.phase === 'boss'))
        toast('Bí Cảnh thất bại', 'bad');
    rift = null;
}
function leaveRiftAsk() {
    if (!rift || rift.phase === 'done' || rift.phase === 'fail') {
        enterMap('town');
        return;
    }
    confirmModal('Rời Bí Cảnh?', 'Bí Cảnh chưa xong, rời bây giờ tính là thất bại và vẫn mất lượt.', 'Rời', () => enterMap('town'));
}
function riftHudLines() {
    const r = rift;
    if (!r || G.map.def.id !== 'rift')
        return null;
    const t = Math.max(0, Math.ceil(r.timeLeft)), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
    const head = `Bí Cảnh ${RIFT_DIFFS[r.diff].name}`;
    if (r.phase === 'done')
        return [`${head} · Hoàn thành`, `Nhặt thưởng, tự rời sau ${Math.max(0, Math.ceil(r.endAt - G.time))} giây`, false];
    if (r.phase === 'fail')
        return [`${head} · Thất bại`, '', false];
    const left = G.mons.filter((m) => m.state !== 'dead').length;
    return [`${head} · ${mm}:${ss}`, r.phase === 'boss' ? 'Đánh boss' : `Đợt ${Math.max(1, r.wave)}/${RIFT_WAVES} · còn ${left} quái`, t < 60];
}
function riftPanelHtml() {
    const p = G.player, wait = riftWaitSec(p), keys = countStack('rift_key'), clears = p.riftClears || [0, 0, 0];
    const status = wait > 0 ? `Mở lại sau ${Math.floor(wait / 60)} phút ${wait % 60} giây${keys ? ` · hoặc dùng chìa khóa (có ${keys})` : ''}` : '<span class="good">Đang mở</span>';
    const rows = RIFT_DIFFS.map((d, i) => {
        const why = riftBlock(i);
        const L = clamp(p.level + d.lvlAdd, 1, MAX_LEVEL);
        return `<div class="maprow"><div><b>${d.name}</b> <span class="muted">quái cấp ${L} · đã qua ${clears[i] || 0} lần</span>
      <div class="muted">${d.desc}. Tỉ lệ đồ <span class="r4">Huyền thoại</span> ${Math.round(d.legend * 100)}%, cánh ${Math.round(d.wings * 100)}%</div></div>
      <button class="btn ${why ? '' : 'primary'}" data-act="rift" data-d="${i}" ${why ? 'disabled' : ''}>${why || 'Vào'}</button></div>`;
    }).join('');
    return `<div class="riftbox"><div class="row"><b class="grow">Bí Cảnh Thử Thách</b><span class="muted">${status}</span></div>
    <p class="muted" style="margin:4px 0">Hạ ${RIFT_WAVES} đợt quái rồi Chúa Tể Bí Cảnh trong 5 phút. Quái theo cấp của bạn, chỉ Bí Cảnh mới rơi đồ Huyền thoại.
    Mỗi lượt hồi ${RIFT_COOLDOWN_MIN} phút, Chìa khóa Bí Cảnh (rơi từ quái tinh anh, boss) cho vào ngay.</p>${rows}</div>`;
}

// ---- save.ts ----
"use strict";
const SAVE_VERSION = 1;
const SLOT_COUNT = 3;
const DB_NAME = 'mu-lite';
const DB_STORE = 'slots';
let dbPromise = null;
const memStore = {};
let storageKind = 'IndexedDB';
function openDb() {
    if (dbPromise)
        return dbPromise;
    dbPromise = new Promise((resolve) => {
        try {
            const req = indexedDB.open(DB_NAME, 1);
            req.onupgradeneeded = () => req.result.createObjectStore(DB_STORE);
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => resolve(null);
            req.onblocked = () => resolve(null);
            setTimeout(() => resolve(null), 3000);
        }
        catch {
            resolve(null);
        }
    });
    return dbPromise;
}
async function readRecord(slot) {
    const key = 'slot' + slot;
    const db = await openDb();
    if (db) {
        try {
            return await new Promise((resolve, reject) => {
                const req = db.transaction(DB_STORE, 'readonly').objectStore(DB_STORE).get(key);
                req.onsuccess = () => resolve(req.result || null);
                req.onerror = () => reject(req.error);
            });
        }
        catch { }
    }
    try {
        const raw = localStorage.getItem('mu-lite-' + key);
        if (raw) {
            storageKind = 'localStorage';
            return JSON.parse(raw);
        }
    }
    catch { }
    return memStore[key] || null;
}
async function writeRecord(slot, rec) {
    const key = 'slot' + slot;
    const db = await openDb();
    if (db) {
        try {
            await new Promise((resolve, reject) => {
                const tx = db.transaction(DB_STORE, 'readwrite');
                const st = tx.objectStore(DB_STORE);
                if (rec)
                    st.put(rec, key);
                else
                    st.delete(key);
                tx.oncomplete = () => resolve();
                tx.onerror = () => reject(tx.error);
                tx.onabort = () => reject(tx.error);
            });
            storageKind = 'IndexedDB';
            return true;
        }
        catch { }
    }
    try {
        if (rec)
            localStorage.setItem('mu-lite-' + key, JSON.stringify(rec));
        else
            localStorage.removeItem('mu-lite-' + key);
        storageKind = 'localStorage';
        return true;
    }
    catch { }
    if (rec)
        memStore[key] = rec;
    else
        delete memStore[key];
    storageKind = 'bộ nhớ tạm (sẽ mất khi tải lại trang)';
    return true;
}
function validSave(d) {
    return d && typeof d === 'object' && typeof d.version === 'number' && d.player && typeof d.player.name === 'string'
        && CLASSES[d.player.cls] && typeof d.player.level === 'number' && d.player.stats && Array.isArray(d.player.bag);
}
function migrateSave(d) {
    const p = d.player;
    p.auto = Object.assign(defaultAuto(p.cls), p.auto || {});
    p.auto.skills = Object.assign(defaultAuto(p.cls).skills, (p.auto && p.auto.skills) || {});
    while (p.auto.pickRarity.length < RARITY.length)
        p.auto.pickRarity.push(true);
    if (p.auto.pickUpgrades === undefined)
        p.auto.pickUpgrades = true;
    p.riftClears = p.riftClears || [0, 0, 0];
    p.riftReadyAt = p.riftReadyAt || 0;
    p.skills = p.skills || {};
    p.equip = p.equip || {};
    p.bossTimers = p.bossTimers || {};
    p.kills = p.kills || 0;
    p.playTime = p.playTime || 0;
    p.free = p.free || 0;
    p.skillPts = p.skillPts || 0;
    if (!mapById(p.mapId) || p.mapId !== mapById(p.mapId).id)
        p.mapId = 'town';
    d.version = SAVE_VERSION;
    return d;
}
async function loadSlot(slot) {
    const rec = await readRecord(slot);
    if (!rec)
        return null;
    for (const d of [rec.current, rec.previous]) {
        try {
            if (validSave(d))
                return migrateSave(JSON.parse(JSON.stringify(d)));
        }
        catch { }
    }
    return null;
}
async function listSlots() {
    const out = [];
    for (let i = 0; i < SLOT_COUNT; i++)
        out.push(await loadSlot(i));
    return out;
}
async function writeSlot(slot, data) {
    const old = await readRecord(slot);
    const prev = old && validSave(old.current) ? old.current : (old ? old.previous : null);
    return writeRecord(slot, { current: data, previous: prev });
}
async function deleteSlot(slot) { await writeRecord(slot, null); }
function serializePlayer(p) {
    const keys = ['name', 'cls', 'level', 'exp', 'stats', 'free', 'skillPts', 'skills', 'mapId', 'x', 'y', 'hp', 'mp',
        'gold', 'equip', 'bag', 'auto', 'createdAt', 'playTime', 'kills', 'bossTimers', 'riftReadyAt', 'riftClears'];
    const o = {};
    for (const k of keys)
        o[k] = p[k];
    return JSON.parse(JSON.stringify(o));
}
let saving = false, saveQueued = false;
function saveSoon() { saveQueued = true; }
async function saveNow(showToast = false) {
    const p = G.player;
    if (!p || G.slot < 0)
        return;
    if (saving) {
        saveQueued = true;
        return;
    }
    saving = true;
    saveQueued = false;
    try {
        const snap = serializePlayer(p);
        if (p.dead) {
            snap.mapId = 'town';
            snap.hp = 1;
        }
        if (snap.mapId === 'rift') {
            snap.mapId = 'town';
            snap.x = 0;
            snap.y = 0;
        }
        await writeSlot(G.slot, { version: SAVE_VERSION, savedAt: Date.now(), player: snap });
        G.lastSave = G.time;
        if (showToast)
            toast(`Đã lưu (${storageKind})`, 'good');
    }
    finally {
        saving = false;
    }
}
function tickSave() {
    if (!G.running)
        return;
    if (saveQueued && !saving)
        saveNow();
    else if (G.time - G.lastSave > 60)
        saveNow();
}
async function requestPersist() {
    try {
        if (navigator.storage && navigator.storage.persist)
            await navigator.storage.persist();
    }
    catch { }
}
function exportSave(data) {
    const json = JSON.stringify(data, null, 1);
    const name = `mu-lite-${data.player.name}-cap${data.player.level}.json`.replace(/[^\w.\-À-ỹ]/g, '_');
    const showCopy = (why) => showModal(`<h3>Sao chép dữ liệu save</h3><p class="muted">${why}</p>
      <textarea id="savetext" readonly style="width:100%;height:150px;background:#0d0b14;color:#ddd;border:1px solid #6a5590;border-radius:8px">${escapeHtml(json)}</textarea>
      <div class="row"><button class="btn primary" data-m="copy">Sao chép</button><button class="btn" data-m="close">Đóng</button></div>`, (act) => {
        if (act !== 'copy')
            return;
        const ta = document.getElementById('savetext');
        const done = () => toast('Đã sao chép, hãy dán vào một file .json để lưu', 'good');
        try {
            navigator.clipboard.writeText(json).then(done, () => { ta.select(); document.execCommand('copy'); done(); });
        }
        catch {
            ta.select();
            document.execCommand('copy');
            done();
        }
    });
    if (window.__SINGLE__) {
        showCopy(`Bản chơi thử không tải file được. Sao chép đoạn dưới, dán vào file tên ${escapeHtml(name)} để lưu.`);
        return;
    }
    try {
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = name;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
        toast('Đã xuất file save', 'good');
    }
    catch {
        showCopy('Trình duyệt chặn tải file. Hãy sao chép đoạn dưới và lưu lại.');
    }
}
function importSaveFile(file, slot, done) {
    const fr = new FileReader();
    fr.onload = async () => {
        try {
            const d = JSON.parse(String(fr.result));
            if (!validSave(d))
                throw new Error('bad');
            await writeSlot(slot, migrateSave(d));
            toast(`Đã nhập save của ${d.player.name} vào ô ${slot + 1}`, 'good');
            done();
        }
        catch {
            toast('File save không hợp lệ', 'bad');
        }
    };
    fr.readAsText(file);
}

// ---- render.ts ----
"use strict";
let cv, ctx, dpr = 1, vw = 0, vh = 0;
function initRender() {
    cv = document.getElementById('game');
    ctx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
}
function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    vw = window.innerWidth;
    vh = window.innerHeight;
    cv.width = Math.round(vw * dpr);
    cv.height = Math.round(vh * dpr);
    G.cam.zoom = clamp(Math.min(vw, vh) / 360, 0.95, 1.4);
}
function screenToWorld(sx, sy) {
    return { x: sx / G.cam.zoom + G.cam.x, y: sy / G.cam.zoom + G.cam.y };
}
function maxPlus(p) {
    let m = 0;
    for (const s of SLOTS) {
        const it = p.equip[s];
        if (it && it.slot !== 'amulet' && it.slot !== 'ring')
            m = Math.max(m, it.plus || 0);
    }
    return m;
}
function render() {
    const p = G.player, z = G.cam.zoom, map = G.map;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07060b';
    ctx.fillRect(0, 0, vw, vh);
    if (!p || !map)
        return;
    const viewW = vw / z, viewH = vh / z;
    G.cam.x = map.w < viewW ? (map.w - viewW) / 2 : clamp(p.x - viewW / 2, 0, map.w - viewW);
    G.cam.y = map.h < viewH ? (map.h - viewH) / 2 : clamp(p.y - 20 - viewH / 2, 0, map.h - viewH);
    const cx = G.cam.x, cy = G.cam.y;
    ctx.setTransform(dpr * z, 0, 0, dpr * z, -cx * dpr * z, -cy * dpr * z);
    const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(map.w - sx, viewW + 2), sh = Math.min(map.h - sy, viewH + 2);
    if (sw > 0 && sh > 0)
        ctx.drawImage(map.ground, sx, sy, sw, sh, sx, sy, sw, sh);
    const inView = (x, y, m = 80) => x > cx - m && x < cx + viewW + m && y > cy - m && y < cy + viewH + m * 2;
    if (G.auto.on && G.auto.anchorMap === map.def.id) {
        ctx.strokeStyle = 'rgba(94,224,122,.35)';
        ctx.setLineDash([8, 8]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(G.auto.anchorX, G.auto.anchorY, p.auto.radius * TILE, p.auto.radius * TILE * 0.75, 0, 0, TAU);
        ctx.stroke();
        ctx.setLineDash([]);
    }
    for (const t of G.teles) {
        const k = t.t / t.warn;
        ctx.fillStyle = `rgba(255,40,30,${0.12 + k * 0.25})`;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.r, t.r * 0.75, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,60,40,.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(t.x, t.y, t.r * k, t.r * 0.75 * k, 0, 0, TAU);
        ctx.stroke();
    }
    for (const s of G.strikes) {
        ctx.fillStyle = 'rgba(255,140,40,.18)';
        ctx.beginPath();
        ctx.ellipse(s.x, s.y, s.r, s.r * 0.7, 0, 0, TAU);
        ctx.fill();
    }
    for (const d of G.drops)
        if (inView(d.x, d.y))
            drawDrop(d);
    const tgt = monById(G.input.targetId);
    if (tgt) {
        ctx.strokeStyle = 'rgba(255,80,60,.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(tgt.x, tgt.y, tgt.size + 6, (tgt.size + 6) * 0.45, 0, 0, TAU);
        ctx.stroke();
    }
    const list = [];
    for (const d of map.decos)
        if (inView(d.x, d.y, 120))
            list.push({ y: d.y, draw: () => drawDeco(d) });
    for (const n of map.npcs)
        list.push({ y: n.y, draw: () => drawNpc(n) });
    for (const m of G.mons) {
        if (m.state === 'dead' && m.deadT > 0.7)
            continue;
        if (inView(m.x, m.y))
            list.push({ y: m.y, draw: () => drawMon(m) });
    }
    list.push({ y: p.y, draw: () => drawHero(p.x, p.y, p, p.cls, p.equip, p.anim, true) });
    list.sort((a, b) => a.y - b.y);
    for (const e of list)
        e.draw();
    for (const pr of G.projs)
        drawProj(pr);
    for (const f of G.fx)
        drawFx(f);
    const th = map.def.theme;
    if (th === 'forest') {
        ctx.fillStyle = 'rgba(200,220,210,.08)';
        ctx.fillRect(cx, cy, viewW, viewH);
    }
    if (th === 'dungeon' || th === 'volcano' || th === 'swamp' || th === 'rift') {
        const g = ctx.createRadialGradient(p.x, p.y - 20, 120, p.x, p.y - 20, Math.max(viewW, viewH) * 0.7);
        g.addColorStop(0, 'rgba(0,0,0,0)');
        g.addColorStop(1, th === 'volcano' ? 'rgba(40,0,0,.55)' : th === 'rift' ? 'rgba(30,0,50,.6)' : 'rgba(0,0,0,.6)');
        ctx.fillStyle = g;
        ctx.fillRect(cx, cy, viewW, viewH);
    }
    ctx.textAlign = 'center';
    for (const t of G.texts) {
        ctx.globalAlpha = clamp(1.2 - t.t, 0, 1);
        ctx.font = `700 ${t.size}px system-ui, sans-serif`;
        ctx.lineWidth = 3;
        ctx.strokeStyle = 'rgba(0,0,0,.8)';
        ctx.strokeText(t.text, t.x, t.y);
        ctx.fillStyle = t.color;
        ctx.fillText(t.text, t.x, t.y);
    }
    ctx.globalAlpha = 1;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const boss = G.mons.find((m) => m.boss && m.state !== 'dead' && (m.state === 'chase' || dist(m.x, m.y, p.x, p.y) < 400));
    if (boss) {
        const bw = Math.min(vw * 0.5, 320), bx = (vw - bw) / 2, by = Math.max(70, vh * 0.12);
        ctx.fillStyle = 'rgba(0,0,0,.7)';
        ctx.fillRect(bx - 2, by - 2, bw + 4, 16);
        ctx.fillStyle = '#b0201a';
        ctx.fillRect(bx, by, bw * boss.hp / boss.maxHp, 12);
        ctx.font = '600 12px system-ui, sans-serif';
        ctx.fillStyle = '#ffe08a';
        ctx.textAlign = 'center';
        ctx.fillText(`${boss.def.name} · Cấp ${boss.lvl}`, vw / 2, by - 6);
    }
}
function drawHero(x, y, p, cls, eq, t, isPlayer) {
    const c = ctx, f = p.facing || 1;
    const walk = p.moving ? Math.sin(t * 12) : 0;
    const bob = p.moving ? Math.abs(Math.sin(t * 12)) * 1.5 : Math.sin(t * 2) * 0.6;
    const atk = p.atkAnim || 0;
    const col = (s, i, fb) => eq[s] ? TIER_COLORS[eq[s].tier][i] : fb;
    const mp = maxPlus(p);
    const classCol = CLASSES[cls].color;
    c.fillStyle = 'rgba(0,0,0,.3)';
    c.beginPath();
    c.ellipse(x, y, 14, 5, 0, 0, TAU);
    c.fill();
    if (p.dead)
        c.globalAlpha = 0.4;
    c.save();
    c.translate(x, y - bob);
    c.scale(f, 1);
    if (eq.wings) {
        const w = eq.wings, flap = Math.sin(t * 5) * 0.15;
        c.save();
        c.translate(-2, -30);
        if (mp >= 7) {
            c.shadowColor = TIER_COLORS[w.tier][1];
            c.shadowBlur = 12;
        }
        for (const side of [1, -0.7]) {
            c.save();
            c.rotate(side > 0 ? -0.2 - flap : 0.1 + flap);
            c.scale(side > 0 ? 1 : 0.8, 1);
            c.fillStyle = TIER_COLORS[w.tier][0];
            c.globalAlpha = (p.dead ? 0.4 : 1) * 0.92;
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(-30, -26, -38, -8);
            c.quadraticCurveTo(-30, 0, -34, 10);
            c.quadraticCurveTo(-18, 6, 0, 6);
            c.closePath();
            c.fill();
            c.strokeStyle = TIER_COLORS[w.tier][1];
            c.lineWidth = 1.5;
            c.stroke();
            c.restore();
        }
        c.restore();
        c.globalAlpha = p.dead ? 0.4 : 1;
    }
    if (mp >= 7) {
        c.shadowColor = mp >= 11 ? '#ffd84a' : '#9ad0ff';
        c.shadowBlur = mp >= 11 ? 14 : 8;
    }
    const pants = col('pants', 0, '#4a3a2e'), boots = col('boots', 0, '#2e2218');
    for (const [lx, sw] of [[-5, walk], [2, -walk]]) {
        c.save();
        c.translate(lx + 2, -16);
        c.rotate(sw * 0.35);
        c.fillStyle = pants;
        c.fillRect(-3, 0, 6, 12);
        c.fillStyle = boots;
        c.fillRect(-3.5, 10, 8, 6);
        if (eq.boots) {
            c.fillStyle = TIER_COLORS[eq.boots.tier][1];
            c.fillRect(-3.5, 10, 8, 1.5);
        }
        c.restore();
    }
    const glove = col('gloves', 0, '#f0c8a0');
    c.save();
    c.translate(-6, -29);
    c.rotate(-walk * 0.4 + 0.2);
    c.fillStyle = col('armor', 0, shade(classCol, -0.45));
    c.fillRect(-2.5, 0, 5, 10);
    c.fillStyle = glove;
    c.fillRect(-3, 9, 6, 5);
    c.restore();
    const armor = col('armor', 0, shade(classCol, -0.35));
    c.fillStyle = armor;
    c.beginPath();
    c.roundRect(-9, -33, 18, 19, 4);
    c.fill();
    if (eq.armor) {
        c.fillStyle = TIER_COLORS[eq.armor.tier][1];
        c.fillRect(-9, -33, 18, 3);
        c.fillRect(-1.5, -30, 3, 14);
    }
    else {
        c.fillStyle = classCol;
        c.fillRect(-9, -20, 18, 2.5);
    }
    c.fillStyle = '#2a1e14';
    c.fillRect(-9, -17, 18, 3);
    c.fillStyle = '#f0c8a0';
    c.beginPath();
    c.arc(0, -41, 8, 0, TAU);
    c.fill();
    c.fillStyle = '#1a1010';
    c.fillRect(3, -43, 2, 2.5);
    if (eq.helm) {
        const h = eq.helm;
        c.fillStyle = TIER_COLORS[h.tier][0];
        c.beginPath();
        c.arc(0, -42, 9.5, Math.PI * 1.02, Math.PI * 1.98);
        c.lineTo(9.5, -38);
        c.lineTo(-9.5, -38);
        c.closePath();
        c.fill();
        c.fillStyle = TIER_COLORS[h.tier][1];
        c.fillRect(-9.5, -40, 19, 2.5);
        if (h.tier >= 4) {
            c.beginPath();
            c.moveTo(-2, -51);
            c.lineTo(0, -58);
            c.lineTo(2, -51);
            c.fill();
        }
    }
    else {
        c.fillStyle = cls === 'wizard' ? '#d8d8e8' : cls === 'archer' ? '#c8902a' : cls === 'gladiator' ? '#5a2a7a' : '#3a2416';
        c.beginPath();
        c.arc(-1, -44, 8.2, Math.PI * 0.95, Math.PI * 2.05);
        c.fill();
        c.fillRect(-9, -44, 5, 7);
    }
    c.shadowBlur = 0;
    const swing = atk > 0 ? Math.sin((1 - atk / 0.3) * Math.PI) * 1.6 : 0;
    c.save();
    c.translate(5, -29);
    c.rotate(walk * 0.4 - 0.3 - swing);
    c.fillStyle = armor;
    c.fillRect(-2.5, 0, 5, 10);
    c.fillStyle = glove;
    c.fillRect(-3, 9, 6, 5);
    drawWeapon(eq.weapon, CLASSES[cls].weapon, mp);
    c.restore();
    c.restore();
    if (!p.dead && SLOTS.some((s) => eq[s] && eq[s].rarity === 4)) {
        for (let i = 0; i < 4; i++) {
            const k = (t * 0.7 + i / 4) % 1;
            c.globalAlpha = (1 - k) * 0.8;
            c.fillStyle = i % 2 ? '#ff8a2a' : '#ffd04a';
            c.beginPath();
            c.arc(x + Math.sin(i * 2.3 + t) * 12, y - 4 - k * 46, 2 - k, 0, TAU);
            c.fill();
        }
        c.globalAlpha = 1;
    }
    if (mp >= 11 && !p.dead) {
        for (let i = 0; i < 5; i++) {
            const a = t * 2 + i * TAU / 5;
            c.fillStyle = i % 2 ? '#ffd84a' : '#fff6c0';
            c.globalAlpha = 0.6 + Math.sin(t * 5 + i) * 0.3;
            c.beginPath();
            c.arc(x + Math.cos(a) * 18, y - 26 + Math.sin(a) * 8 - Math.sin(t * 3 + i) * 10, 1.8, 0, TAU);
            c.fill();
        }
    }
    c.globalAlpha = 1;
    if (isPlayer) {
        c.font = '600 11px system-ui, sans-serif';
        c.textAlign = 'center';
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(0,0,0,.7)';
        const label = `${p.name}`;
        c.strokeText(label, x, y - 62);
        c.fillStyle = '#ffffff';
        c.fillText(label, x, y - 62);
    }
}
function drawWeapon(w, type, mp) {
    const c = ctx;
    const c0 = w ? TIER_COLORS[w.tier][0] : '#8a6a4a', c1 = w ? TIER_COLORS[w.tier][1] : '#c8c8c8';
    c.save();
    c.translate(0, 13);
    if (mp >= 7 && w) {
        c.shadowColor = c1;
        c.shadowBlur = 10;
    }
    if (type === 'sword' || type === 'blade') {
        c.rotate(-0.6);
        c.fillStyle = '#5a3a1a';
        c.fillRect(-1.5, -2, 3, 7);
        c.fillStyle = c0;
        c.fillRect(-5, -4, 10, 2.5);
        c.fillStyle = w ? c1 : '#d8d8e0';
        c.beginPath();
        c.moveTo(-2.2, -4);
        c.lineTo(2.2, -4);
        c.lineTo(1.5, -26);
        c.lineTo(0, -30);
        c.lineTo(-1.5, -26);
        c.closePath();
        c.fill();
        if (type === 'blade') {
            c.fillStyle = '#c08aff';
            c.globalAlpha = 0.5;
            c.fillRect(-0.6, -28, 1.2, 22);
            c.globalAlpha = 1;
        }
    }
    else if (type === 'staff') {
        c.rotate(-0.25);
        c.fillStyle = c0;
        c.fillRect(-1.6, -30, 3.2, 40);
        c.fillStyle = w ? c1 : '#7ab0ff';
        c.shadowColor = '#7ab0ff';
        c.shadowBlur = 10;
        c.beginPath();
        c.arc(0, -33, 4.5, 0, TAU);
        c.fill();
    }
    else {
        c.rotate(0.1);
        c.strokeStyle = c0;
        c.lineWidth = 2.5;
        c.beginPath();
        c.arc(-4, -6, 17, -1.2, 1.2);
        c.stroke();
        c.strokeStyle = 'rgba(255,255,255,.7)';
        c.lineWidth = 0.8;
        c.beginPath();
        c.moveTo(-4 + Math.cos(-1.2) * 17, -6 + Math.sin(-1.2) * 17);
        c.lineTo(-4 + Math.cos(1.2) * 17, -6 + Math.sin(1.2) * 17);
        c.stroke();
    }
    c.restore();
}
function drawMon(m) {
    const c = ctx, s = m.size, t = m.anim, d = m.def;
    let alpha = 1, sink = 0;
    if (m.state === 'dead') {
        alpha = clamp(1 - m.deadT / 0.7, 0, 1);
        sink = m.deadT * 10;
    }
    c.fillStyle = 'rgba(0,0,0,.28)';
    c.beginPath();
    c.ellipse(m.x, m.y, s * 0.9, s * 0.32, 0, 0, TAU);
    c.fill();
    c.save();
    c.globalAlpha = alpha;
    c.translate(m.x, m.y + sink);
    c.scale(m.facing, 1);
    if (m.boss) {
        c.shadowColor = '#ff3a2a';
        c.shadowBlur = 18;
    }
    else if (m.elite) {
        c.shadowColor = '#ffd84a';
        c.shadowBlur = 14;
    }
    const moving = m.state === 'chase' || m.state === 'return' || dist(m.x, m.y, m.tx, m.ty) > 4;
    const ph = moving ? t * 10 : t * 2;
    switch (d.shape) {
        case 'spider': {
            c.strokeStyle = d.c1;
            c.lineWidth = Math.max(1.5, s * 0.12);
            for (let i = 0; i < 4; i++)
                for (const sd of [-1, 1]) {
                    const k = Math.sin(ph + i * 1.3) * 3;
                    c.beginPath();
                    c.moveTo(0, -s * 0.5);
                    c.lineTo(sd * s * (0.7 + i * 0.12), -s * 0.8 + k);
                    c.lineTo(sd * s * (0.9 + i * 0.15), 0);
                    c.stroke();
                }
            c.fillStyle = d.c1;
            c.beginPath();
            c.ellipse(-s * 0.25, -s * 0.55, s * 0.6, s * 0.45, 0, 0, TAU);
            c.fill();
            c.fillStyle = shade(d.c1, 0.15);
            c.beginPath();
            c.arc(s * 0.4, -s * 0.5, s * 0.3, 0, TAU);
            c.fill();
            c.fillStyle = d.c2;
            c.beginPath();
            c.arc(s * 0.5, -s * 0.58, s * 0.08 + 1, 0, TAU);
            c.arc(s * 0.36, -s * 0.6, s * 0.08 + 1, 0, TAU);
            c.fill();
            c.fillStyle = d.c2;
            c.globalAlpha = alpha * 0.6;
            c.beginPath();
            c.arc(-s * 0.3, -s * 0.65, s * 0.15, 0, TAU);
            c.fill();
            c.globalAlpha = alpha;
            break;
        }
        case 'beast': {
            const leg = Math.sin(ph) * s * 0.2;
            c.fillStyle = shade(d.c1, -0.25);
            c.fillRect(-s * 0.6 + leg, -s * 0.5, s * 0.22, s * 0.5);
            c.fillRect(s * 0.35 - leg, -s * 0.5, s * 0.22, s * 0.5);
            c.fillStyle = d.c1;
            c.beginPath();
            c.ellipse(0, -s * 0.75, s * 0.85, s * 0.45, 0, 0, TAU);
            c.fill();
            c.fillRect(-s * 0.45 - leg, -s * 0.5, s * 0.22, s * 0.5);
            c.fillRect(s * 0.15 + leg, -s * 0.5, s * 0.22, s * 0.5);
            c.beginPath();
            c.arc(s * 0.85, -s * 0.95, s * 0.38, 0, TAU);
            c.fill();
            c.fillStyle = d.c2;
            c.beginPath();
            c.moveTo(s * 0.7, -s * 1.25);
            c.lineTo(s * 0.62, -s * 1.6);
            c.lineTo(s * 0.88, -s * 1.3);
            c.fill();
            c.beginPath();
            c.moveTo(-s * 0.8, -s * 0.85);
            c.quadraticCurveTo(-s * 1.2, -s * 1.1 + Math.sin(ph) * 3, -s * 1.15, -s * 0.7);
            c.lineWidth = 3;
            c.strokeStyle = d.c1;
            c.stroke();
            c.fillStyle = m.boss ? '#ff3a2a' : '#ffe08a';
            c.beginPath();
            c.arc(s * 1.0, -s * 1.0, Math.max(1.5, s * 0.07), 0, TAU);
            c.fill();
            c.globalAlpha = alpha * 0.5;
            c.fillStyle = d.c2;
            c.beginPath();
            c.ellipse(0, -s * 0.6, s * 0.5, s * 0.15, 0, 0, TAU);
            c.fill();
            c.globalAlpha = alpha;
            break;
        }
        case 'humanoid': {
            const leg = Math.sin(ph) * 0.4, k = s / 16;
            c.scale(k, k);
            c.fillStyle = shade(d.c1, -0.3);
            for (const [lx, sw] of [[-4, leg], [3, -leg]]) {
                c.save();
                c.translate(lx, -14);
                c.rotate(sw);
                c.fillRect(-2.5, 0, 5, 14);
                c.restore();
            }
            c.fillStyle = d.c1;
            c.beginPath();
            c.roundRect(-8, -30, 16, 18, 4);
            c.fill();
            c.fillStyle = d.c2;
            c.fillRect(-8, -18, 16, 2.5);
            c.fillStyle = shade(d.c1, 0.2);
            c.beginPath();
            c.arc(0, -37, 7.5, 0, TAU);
            c.fill();
            c.fillStyle = d.c2;
            c.fillRect(2, -39, 3, 2.5);
            c.fillRect(-3, -39, 3, 2.5);
            c.save();
            c.translate(6, -26);
            c.rotate(-0.4 - (m.atkCd > 1.1 ? 1 : 0) * Math.sin(t * 20) * 0.6);
            c.fillStyle = d.c1;
            c.fillRect(-2, 0, 4, 10);
            c.fillStyle = d.ranged ? d.c2 : '#b8b8c0';
            if (d.ranged) {
                c.fillStyle = '#6a4a2a';
                c.fillRect(-1, -14, 2.5, 26);
                c.fillStyle = d.c2;
                c.beginPath();
                c.arc(0, -16, 3.5, 0, TAU);
                c.fill();
            }
            else
                c.fillRect(-1, -10, 2.5, 20);
            c.restore();
            if (m.boss) {
                c.fillStyle = '#ffd84a';
                c.beginPath();
                c.moveTo(-7, -44);
                c.lineTo(-7, -51);
                c.lineTo(-3, -47);
                c.lineTo(0, -53);
                c.lineTo(3, -47);
                c.lineTo(7, -51);
                c.lineTo(7, -44);
                c.fill();
            }
            break;
        }
        case 'flyer': {
            const fy = -s * 1.6 + Math.sin(t * 3) * 4, flap = Math.sin(t * 14) * 0.6;
            c.fillStyle = 'rgba(0,0,0,0)';
            c.fillStyle = shade(d.c1, -0.2);
            for (const sd of [-1, 1]) {
                c.save();
                c.translate(0, fy);
                c.scale(sd, 1);
                c.rotate(flap * (d.ranged ? 0.3 : 1));
                c.beginPath();
                c.moveTo(0, 0);
                c.quadraticCurveTo(s * 0.9, -s * 0.9, s * 1.4, -s * 0.2);
                c.quadraticCurveTo(s * 0.8, -s * 0.1, s * 0.5, s * 0.3);
                c.closePath();
                c.fill();
                c.restore();
            }
            if (d.ranged) {
                c.shadowColor = d.c2;
                c.shadowBlur = 16;
            }
            c.fillStyle = d.c1;
            c.beginPath();
            c.arc(0, fy, s * 0.55, 0, TAU);
            c.fill();
            c.fillStyle = d.c2;
            c.beginPath();
            c.arc(s * 0.2, fy - s * 0.1, Math.max(1.5, s * 0.1), 0, TAU);
            c.arc(-s * 0.1, fy - s * 0.1, Math.max(1.5, s * 0.1), 0, TAU);
            c.fill();
            break;
        }
        case 'plant': {
            const sway = Math.sin(t * 2) * 0.08;
            c.rotate(sway);
            c.fillStyle = d.c2 && d.id.includes('mush') ? '#e8d8c8' : shade(d.c1, -0.35);
            c.beginPath();
            c.roundRect(-s * 0.3, -s * 1.1, s * 0.6, s * 1.1, 4);
            c.fill();
            c.fillStyle = d.c1;
            c.beginPath();
            c.ellipse(0, -s * 1.2, s * 0.95, s * 0.65, 0, Math.PI, 0);
            c.fill();
            c.beginPath();
            c.ellipse(0, -s * 1.2, s * 0.95, s * 0.2, 0, 0, Math.PI);
            c.fill();
            c.fillStyle = d.c2;
            c.globalAlpha = alpha * 0.85;
            for (let i = 0; i < 4; i++) {
                c.beginPath();
                c.arc(-s * 0.5 + i * s * 0.33, -s * 1.45 + (i % 2) * 6, s * 0.1, 0, TAU);
                c.fill();
            }
            c.globalAlpha = alpha;
            c.fillStyle = m.boss ? '#ff3a2a' : '#ffe08a';
            c.beginPath();
            c.arc(-s * 0.12, -s * 0.7, Math.max(1.5, s * 0.08), 0, TAU);
            c.arc(s * 0.14, -s * 0.7, Math.max(1.5, s * 0.08), 0, TAU);
            c.fill();
            c.strokeStyle = shade(d.c1, -0.4);
            c.lineWidth = 3;
            c.beginPath();
            c.moveTo(-s * 0.3, -s * 0.5);
            c.lineTo(-s * 0.8, -s * 0.8 + Math.sin(t * 4) * 3);
            c.moveTo(s * 0.3, -s * 0.5);
            c.lineTo(s * 0.8, -s * 0.8 - Math.sin(t * 4) * 3);
            c.stroke();
            break;
        }
        case 'golem': {
            const step = Math.sin(ph) * s * 0.08;
            c.fillStyle = shade(d.c1, -0.25);
            c.fillRect(-s * 0.5, -s * 0.5 + step, s * 0.35, s * 0.5 - step);
            c.fillRect(s * 0.15, -s * 0.5 - step, s * 0.35, s * 0.5 + step);
            c.fillStyle = d.c1;
            c.beginPath();
            c.roundRect(-s * 0.7, -s * 1.45, s * 1.4, s, 6);
            c.fill();
            c.fillRect(-s * 1.0, -s * 1.35, s * 0.32, s * 0.85);
            c.fillRect(s * 0.68, -s * 1.35, s * 0.32, s * 0.85);
            c.beginPath();
            c.roundRect(-s * 0.35, -s * 1.85, s * 0.7, s * 0.45, 4);
            c.fill();
            c.strokeStyle = d.c2;
            c.lineWidth = 2;
            c.shadowColor = d.c2;
            c.shadowBlur = 8;
            c.beginPath();
            c.moveTo(-s * 0.3, -s * 1.2);
            c.lineTo(0, -s * 0.9);
            c.lineTo(s * 0.25, -s * 1.15);
            c.stroke();
            c.fillStyle = d.c2;
            c.fillRect(-s * 0.2, -s * 1.7, s * 0.12, s * 0.08);
            c.fillRect(s * 0.08, -s * 1.7, s * 0.12, s * 0.08);
            break;
        }
    }
    c.restore();
    if (m.hit > 0 && m.state !== 'dead') {
        c.globalAlpha = m.hit * 3;
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.ellipse(m.x, m.y - s * 0.8, s * 0.8, s * 0.8, 0, 0, TAU);
        c.fill();
        c.globalAlpha = 1;
    }
    c.globalAlpha = 1;
    c.shadowBlur = 0;
    if (m.state === 'dead')
        return;
    const top = m.y - s * (d.shape === 'flyer' ? 2.5 : d.shape === 'golem' ? 2.1 : 1.95) - 8;
    if (m.hp < m.maxHp || m.boss || m.elite || G.input.targetId === m.id) {
        const bw = m.boss ? 60 : 34;
        c.fillStyle = 'rgba(0,0,0,.65)';
        c.fillRect(m.x - bw / 2 - 1, top - 1, bw + 2, 5);
        c.fillStyle = m.boss ? '#ff4a2a' : m.elite ? '#ffb02a' : '#e04a3a';
        c.fillRect(m.x - bw / 2, top, bw * m.hp / m.maxHp, 3);
    }
    if (m.boss || m.elite || G.input.targetId === m.id) {
        c.font = `600 ${m.boss ? 12 : 10.5}px system-ui, sans-serif`;
        c.textAlign = 'center';
        c.lineWidth = 3;
        c.strokeStyle = 'rgba(0,0,0,.75)';
        const label = `${m.elite ? 'Tinh anh · ' : ''}${d.name} (${m.lvl})`;
        c.strokeText(label, m.x, top - 5);
        c.fillStyle = m.boss ? '#ff8a6a' : m.elite ? '#ffd84a' : '#f0e6d0';
        c.fillText(label, m.x, top - 5);
    }
}
function drawDrop(d) {
    const c = ctx, bob = Math.sin(d.t * 3 + d.id) * 2;
    if (d.gold) {
        c.fillStyle = '#c8901a';
        for (let i = 0; i < 3; i++) {
            c.beginPath();
            c.ellipse(d.x - 3 + i * 3, d.y - i * 2, 4.5, 3, 0, 0, TAU);
            c.fill();
        }
        c.fillStyle = '#ffe08a';
        c.beginPath();
        c.ellipse(d.x + 3, d.y - 4, 4.5, 3, 0, 0, TAU);
        c.fill();
        return;
    }
    const it = d.item;
    if (it.kind === 'stack') {
        const st = STACKS[it.sid];
        if (st.cls === 'potion') {
            c.fillStyle = it.sid === 'hp' ? '#e04a4a' : '#4a7aff';
            c.beginPath();
            c.arc(d.x, d.y - 5 + bob, 5, 0, TAU);
            c.fill();
            c.fillStyle = '#d8c8b0';
            c.fillRect(d.x - 1.5, d.y - 13 + bob, 3, 4);
        }
        else {
            c.shadowColor = '#d7a6ff';
            c.shadowBlur = 12;
            c.fillStyle = { st_cuong: '#9ad0ff', st_linh: '#d7a6ff', st_hon: '#ff7ad0', st_bao: '#ffd84a' }[it.sid];
            c.beginPath();
            c.moveTo(d.x, d.y - 14 + bob);
            c.lineTo(d.x + 5, d.y - 7 + bob);
            c.lineTo(d.x, d.y + bob);
            c.lineTo(d.x - 5, d.y - 7 + bob);
            c.fill();
            c.shadowBlur = 0;
        }
        return;
    }
    const col = RARITY[it.rarity].color;
    if (it.rarity >= 1) {
        c.shadowColor = col;
        c.shadowBlur = 10 + it.rarity * 4;
    }
    c.fillStyle = TIER_COLORS[it.tier][0];
    c.strokeStyle = col;
    c.lineWidth = 1.5;
    c.beginPath();
    c.roundRect(d.x - 7, d.y - 14 + bob, 14, 12, 3);
    c.fill();
    c.stroke();
    c.shadowBlur = 0;
    if (it.rarity >= 2) {
        c.font = '600 10px system-ui, sans-serif';
        c.textAlign = 'center';
        c.fillStyle = col;
        c.fillText(itemName(it), d.x, d.y - 20 + bob);
    }
}
function drawProj(pr) {
    const c = ctx, a = Math.atan2(pr.vy, pr.vx);
    c.save();
    c.translate(pr.x, pr.y);
    c.rotate(a);
    if (pr.kind === 'arrow' || pr.kind === 'pierce') {
        const L = pr.kind === 'pierce' ? 26 : 16;
        if (pr.kind === 'pierce') {
            c.shadowColor = pr.color;
            c.shadowBlur = 14;
        }
        c.strokeStyle = pr.color;
        c.lineWidth = pr.kind === 'pierce' ? 3.5 : 2;
        c.beginPath();
        c.moveTo(-L, 0);
        c.lineTo(0, 0);
        c.stroke();
        c.fillStyle = pr.color;
        c.beginPath();
        c.moveTo(4, 0);
        c.lineTo(-3, -3.5);
        c.lineTo(-3, 3.5);
        c.fill();
    }
    else if (pr.kind === 'fire') {
        c.shadowColor = '#5aa8ff';
        c.shadowBlur = 18;
        const g = c.createRadialGradient(0, 0, 1, 0, 0, 11);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.4, '#7ac0ff');
        g.addColorStop(1, 'rgba(40,90,255,0)');
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, 11, 0, TAU);
        c.fill();
        c.fillStyle = 'rgba(90,160,255,.4)';
        c.beginPath();
        c.ellipse(-12, 0, 12, 5, 0, 0, TAU);
        c.fill();
    }
    else {
        c.shadowColor = pr.color;
        c.shadowBlur = 12;
        c.fillStyle = pr.color;
        c.beginPath();
        c.arc(0, 0, pr.owner === 'm' ? 5 : 5.5, 0, TAU);
        c.fill();
        c.fillStyle = '#ffffff';
        c.beginPath();
        c.arc(0, 0, 2, 0, TAU);
        c.fill();
    }
    c.restore();
}
function drawFx(f) {
    const c = ctx, k = f.t / f.life, inv = 1 - k;
    c.save();
    switch (f.kind) {
        case 'whirl': {
            c.globalAlpha = inv;
            c.strokeStyle = f.color;
            c.lineWidth = 6 * inv + 2;
            c.shadowColor = f.color;
            c.shadowBlur = 12;
            const a0 = k * TAU * 1.2;
            c.beginPath();
            c.ellipse(f.x, f.y - 14, f.r, f.r * 0.6, 0, a0, a0 + Math.PI * 1.4);
            c.stroke();
            c.globalAlpha = inv * 0.25;
            c.fillStyle = f.color;
            c.beginPath();
            c.ellipse(f.x, f.y - 6, f.r, f.r * 0.6, 0, 0, TAU);
            c.fill();
            break;
        }
        case 'slash':
        case 'bigslash':
        case 'claw': {
            const big = f.kind === 'bigslash';
            c.globalAlpha = inv;
            c.strokeStyle = f.color;
            c.lineWidth = big ? 7 : f.kind === 'claw' ? 2 : 3;
            c.shadowColor = f.color;
            c.shadowBlur = big ? 16 : 6;
            const r = big ? 40 : 20;
            if (f.kind === 'claw') {
                for (let i = -1; i <= 1; i++) {
                    c.beginPath();
                    c.moveTo(f.x - 8, f.y - 10 + i * 5);
                    c.lineTo(f.x + 8, f.y + i * 5);
                    c.stroke();
                }
            }
            else {
                c.beginPath();
                c.arc(f.x - (f.a || 1) * r * 0.4, f.y - 20, r, -1.2 + k, 0.6 + k);
                c.stroke();
            }
            if (big) {
                c.globalAlpha = inv * 0.5;
                c.fillStyle = f.color;
                c.beginPath();
                c.arc(f.x, f.y - 20, 30 * inv + 8, 0, TAU);
                c.fill();
            }
            break;
        }
        case 'trail':
            c.globalAlpha = inv * 0.7;
            c.strokeStyle = f.color;
            c.lineWidth = 18 * inv;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(f.x, f.y - 18);
            c.lineTo(f.x2, f.y2 - 18);
            c.stroke();
            break;
        case 'buff':
        case 'levelup': {
            c.globalAlpha = inv;
            c.strokeStyle = f.color;
            c.lineWidth = 3;
            c.shadowColor = f.color;
            c.shadowBlur = 12;
            c.beginPath();
            c.ellipse(f.x, f.y - k * 50, 22, 8, 0, 0, TAU);
            c.stroke();
            if (f.kind === 'levelup') {
                const g = c.createLinearGradient(0, f.y - 140, 0, f.y);
                g.addColorStop(0, 'rgba(255,216,74,0)');
                g.addColorStop(1, 'rgba(255,216,74,.5)');
                c.fillStyle = g;
                c.fillRect(f.x - 24, f.y - 140, 48, 140);
            }
            for (let i = 0; i < 8; i++) {
                const a = i * TAU / 8 + k * 3;
                c.fillStyle = f.color;
                c.beginPath();
                c.arc(f.x + Math.cos(a) * 20, f.y - 10 - k * 60 + Math.sin(a) * 6, 2.5, 0, TAU);
                c.fill();
            }
            break;
        }
        case 'boom': {
            c.globalAlpha = inv * 0.8;
            c.fillStyle = f.color;
            c.shadowColor = f.color;
            c.shadowBlur = 20;
            c.beginPath();
            c.ellipse(f.x, f.y - 8, f.r * (0.4 + k * 0.6), f.r * 0.65 * (0.4 + k * 0.6), 0, 0, TAU);
            c.fill();
            c.globalAlpha = inv;
            c.fillStyle = '#fff3c0';
            c.beginPath();
            c.ellipse(f.x, f.y - 8, f.r * 0.3 * inv, f.r * 0.2 * inv, 0, 0, TAU);
            c.fill();
            break;
        }
        case 'lightning': {
            const pts = f.pts;
            c.globalAlpha = inv;
            c.strokeStyle = f.color;
            c.lineWidth = 3;
            c.shadowColor = '#7ab0ff';
            c.shadowBlur = 16;
            c.beginPath();
            c.moveTo(pts[0], pts[1]);
            for (let i = 2; i < pts.length; i += 2) {
                const px = pts[i - 2], py = pts[i - 1], qx = pts[i], qy = pts[i + 1];
                for (let s = 1; s <= 4; s++)
                    c.lineTo(lerp(px, qx, s / 4) + (s < 4 ? rand(-7, 7) : 0), lerp(py, qy, s / 4) + (s < 4 ? rand(-7, 7) : 0));
            }
            c.stroke();
            break;
        }
        case 'beam': {
            c.globalAlpha = inv;
            c.strokeStyle = f.color;
            c.lineWidth = f.r * inv;
            c.lineCap = 'round';
            c.shadowColor = f.color;
            c.shadowBlur = 20;
            c.beginPath();
            c.moveTo(f.x, f.y);
            c.lineTo(f.x2, f.y2);
            c.stroke();
            c.strokeStyle = '#ffffff';
            c.lineWidth = f.r * 0.25 * inv;
            c.beginPath();
            c.moveTo(f.x, f.y);
            c.lineTo(f.x2, f.y2);
            c.stroke();
            break;
        }
        case 'ring':
        case 'teleport': {
            c.globalAlpha = inv;
            c.strokeStyle = f.color;
            c.lineWidth = 3;
            c.shadowColor = f.color;
            c.shadowBlur = 12;
            const r = (f.r || 40) * (0.5 + k);
            c.beginPath();
            c.ellipse(f.x, f.y - 6, r, r * 0.5, 0, 0, TAU);
            c.stroke();
            break;
        }
    }
    c.restore();
}
function drawDeco(d) {
    const c = ctx, s = d.s, x = d.x, y = d.y, t = G.time;
    c.save();
    switch (d.kind) {
        case 'tree':
            c.fillStyle = 'rgba(0,0,0,.25)';
            c.beginPath();
            c.ellipse(x, y, 22 * s, 7 * s, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#5a3a22';
            c.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
            c.fillStyle = '#2f6a2a';
            c.beginPath();
            c.arc(x, y - 40 * s, 22 * s, 0, TAU);
            c.fill();
            c.fillStyle = '#3f8a34';
            c.beginPath();
            c.arc(x - 8 * s, y - 46 * s, 13 * s, 0, TAU);
            c.arc(x + 9 * s, y - 38 * s, 12 * s, 0, TAU);
            c.fill();
            break;
        case 'bush':
            c.fillStyle = '#356e2c';
            c.beginPath();
            c.arc(x - 7 * s, y - 7 * s, 9 * s, 0, TAU);
            c.arc(x + 6 * s, y - 8 * s, 10 * s, 0, TAU);
            c.fill();
            break;
        case 'pine':
        case 'snowpine': {
            c.fillStyle = 'rgba(0,0,0,.25)';
            c.beginPath();
            c.ellipse(x, y, 18 * s, 6 * s, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#4a3020';
            c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
            const col = d.kind === 'pine' ? ['#1e4a22', '#2a5e2c'] : ['#3a6a5a', '#e8f4ff'];
            for (let i = 0; i < 3; i++) {
                c.fillStyle = col[0];
                c.beginPath();
                c.moveTo(x, y - (60 - i * 14) * s);
                c.lineTo(x + (20 - i * 2) * s * (1 + i * 0.15), y - (18 + i * 2) * s + i * 0);
                c.lineTo(x - (20 - i * 2) * s * (1 + i * 0.15), y - (18 + i * 2) * s);
                c.fill();
                if (d.kind === 'snowpine') {
                    c.fillStyle = col[1];
                    c.beginPath();
                    c.moveTo(x, y - (60 - i * 14) * s);
                    c.lineTo(x + 7 * s, y - (48 - i * 14) * s);
                    c.lineTo(x - 7 * s, y - (48 - i * 14) * s);
                    c.fill();
                }
            }
            break;
        }
        case 'pillar':
            c.fillStyle = 'rgba(0,0,0,.3)';
            c.beginPath();
            c.ellipse(x, y, 16, 6, 0, 0, TAU);
            c.fill();
            c.fillStyle = G.map.def.theme === 'heaven' ? '#f4eed8' : '#6a6470';
            c.fillRect(x - 10, y - 70 * s, 20, 70 * s);
            c.fillStyle = G.map.def.theme === 'heaven' ? '#d8c890' : '#4a4450';
            c.fillRect(x - 13, y - 74 * s, 26, 7);
            c.fillRect(x - 13, y - 6, 26, 6);
            break;
        case 'torch': {
            c.fillStyle = '#4a3a2a';
            c.fillRect(x - 2, y - 30, 4, 30);
            const fl = 6 + Math.sin(t * 15 + x) * 2;
            c.shadowColor = '#ff9a2a';
            c.shadowBlur = 24;
            c.fillStyle = '#ffb04a';
            c.beginPath();
            c.ellipse(x, y - 34, 4, fl, 0, 0, TAU);
            c.fill();
            break;
        }
        case 'cactus':
            c.fillStyle = '#3a7a3a';
            c.beginPath();
            c.roundRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s, 5 * s);
            c.fill();
            c.beginPath();
            c.roundRect(x - 15 * s, y - 28 * s, 6 * s, 16 * s, 3 * s);
            c.fill();
            c.fillRect(x - 15 * s, y - 16 * s, 12 * s, 5 * s);
            c.beginPath();
            c.roundRect(x + 9 * s, y - 34 * s, 6 * s, 14 * s, 3 * s);
            c.fill();
            c.fillRect(x + 3 * s, y - 24 * s, 12 * s, 5 * s);
            break;
        case 'rock':
            c.fillStyle = G.map.def.theme === 'volcano' ? '#2a1a1a' : '#7a5a40';
            c.beginPath();
            c.moveTo(x - 18 * s, y);
            c.lineTo(x - 12 * s, y - 16 * s);
            c.lineTo(x + 2 * s, y - 22 * s);
            c.lineTo(x + 16 * s, y - 10 * s);
            c.lineTo(x + 18 * s, y);
            c.fill();
            c.fillStyle = 'rgba(255,255,255,.12)';
            c.beginPath();
            c.moveTo(x - 12 * s, y - 16 * s);
            c.lineTo(x + 2 * s, y - 22 * s);
            c.lineTo(x, y - 10 * s);
            c.fill();
            break;
        case 'crystal':
            c.shadowColor = '#bff0ff';
            c.shadowBlur = 10;
            c.fillStyle = 'rgba(170,220,255,.85)';
            for (const [ox, h] of [[-7, 26], [0, 40], [8, 22]]) {
                c.beginPath();
                c.moveTo(x + ox * s - 5 * s, y);
                c.lineTo(x + ox * s, y - h * s);
                c.lineTo(x + ox * s + 5 * s, y);
                c.fill();
            }
            break;
        case 'deadtree':
            c.strokeStyle = '#3a2e22';
            c.lineWidth = 5 * s;
            c.lineCap = 'round';
            c.beginPath();
            c.moveTo(x, y);
            c.lineTo(x, y - 40 * s);
            c.lineTo(x - 14 * s, y - 56 * s);
            c.moveTo(x, y - 30 * s);
            c.lineTo(x + 16 * s, y - 48 * s);
            c.stroke();
            break;
        case 'bigshroom':
            c.fillStyle = '#e8d8c8';
            c.fillRect(x - 4 * s, y - 20 * s, 8 * s, 20 * s);
            c.fillStyle = '#8a3a8a';
            c.beginPath();
            c.ellipse(x, y - 20 * s, 18 * s, 11 * s, 0, Math.PI, 0);
            c.fill();
            c.fillStyle = '#ffd0f0';
            c.beginPath();
            c.arc(x - 6 * s, y - 25 * s, 2.5 * s, 0, TAU);
            c.arc(x + 6 * s, y - 27 * s, 2 * s, 0, TAU);
            c.fill();
            break;
        case 'vent': {
            c.fillStyle = '#2a1a1a';
            c.beginPath();
            c.ellipse(x, y, 14, 6, 0, 0, TAU);
            c.fill();
            for (let i = 0; i < 3; i++) {
                const k = ((t * 0.5 + i / 3) % 1);
                c.globalAlpha = (1 - k) * 0.35;
                c.fillStyle = '#8a7a7a';
                c.beginPath();
                c.arc(x + Math.sin(k * 6 + i) * 6, y - k * 60, 6 + k * 10, 0, TAU);
                c.fill();
            }
            break;
        }
        case 'cloud':
            c.globalAlpha = 0.75;
            c.fillStyle = '#ffffff';
            c.beginPath();
            c.arc(x - 16 * s, y - 10, 14 * s, 0, TAU);
            c.arc(x, y - 16, 18 * s, 0, TAU);
            c.arc(x + 18 * s, y - 9, 13 * s, 0, TAU);
            c.fill();
            break;
        case 'house': {
            c.fillStyle = 'rgba(0,0,0,.3)';
            c.fillRect(x - 78, y - 4, 156, 12);
            c.fillStyle = '#c8b898';
            c.fillRect(x - 70, y - 70, 140, 70);
            c.fillStyle = d.c;
            c.beginPath();
            c.moveTo(x - 84, y - 66);
            c.lineTo(x, y - 118);
            c.lineTo(x + 84, y - 66);
            c.fill();
            c.fillStyle = '#5a3a22';
            c.fillRect(x - 13, y - 40, 26, 40);
            c.fillStyle = '#ffe08a';
            c.fillRect(x - 54, y - 50, 18, 16);
            c.fillRect(x + 36, y - 50, 18, 16);
            break;
        }
        case 'fountain': {
            c.fillStyle = '#8a8a96';
            c.beginPath();
            c.ellipse(x, y, 60, 26, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#4a8ac8';
            c.beginPath();
            c.ellipse(x, y - 3, 50, 20, 0, 0, TAU);
            c.fill();
            c.fillStyle = '#9a9aa6';
            c.fillRect(x - 6, y - 40, 12, 38);
            for (let i = 0; i < 6; i++) {
                const k = (t * 0.8 + i / 6) % 1;
                c.globalAlpha = 1 - k;
                c.fillStyle = '#bfe4ff';
                c.beginPath();
                c.arc(x + Math.cos(i) * 26 * k, y - 44 + k * k * 40 - 20 * k, 2.5, 0, TAU);
                c.fill();
            }
            break;
        }
        case 'lamp':
            c.fillStyle = '#2a2a30';
            c.fillRect(x - 2, y - 44, 4, 44);
            c.shadowColor = '#ffd84a';
            c.shadowBlur = 20;
            c.fillStyle = '#ffe08a';
            c.beginPath();
            c.arc(x, y - 48, 6, 0, TAU);
            c.fill();
            break;
    }
    c.restore();
}
function drawNpc(n) {
    const c = ctx, t = G.time;
    if (n.id === 'portal') {
        c.save();
        c.shadowColor = n.color;
        c.shadowBlur = 24;
        for (let i = 0; i < 3; i++) {
            c.strokeStyle = i === 1 ? '#d8c0ff' : n.color;
            c.lineWidth = 4 - i;
            c.beginPath();
            c.ellipse(n.x, n.y - 30, 26 - i * 6, 40 - i * 9, 0, t * (1 + i), t * (1 + i) + Math.PI * 1.6);
            c.stroke();
        }
        c.restore();
    }
    else {
        const fake = { facing: 1, moving: false, atkAnim: 0, equip: {}, name: n.name };
        c.save();
        drawHero(n.x, n.y, fake, n.id === 'smith' ? 'warrior' : 'archer', n.id === 'smith' ? { armor: { tier: 2 }, helm: { tier: 1 } } : { armor: { tier: 3 } }, t, false);
        c.restore();
        c.fillStyle = '#ffd84a';
        c.font = '700 16px system-ui, sans-serif';
        c.textAlign = 'center';
        c.fillText('!', n.x, n.y - 72 + Math.sin(t * 4) * 3);
    }
    c.font = '600 12px system-ui, sans-serif';
    c.textAlign = 'center';
    c.lineWidth = 3;
    c.strokeStyle = 'rgba(0,0,0,.75)';
    c.strokeText(n.name, n.x, n.y - (n.id === 'portal' ? 80 : 58));
    c.fillStyle = '#ffe08a';
    c.fillText(n.name, n.x, n.y - (n.id === 'portal' ? 80 : 58));
}
let miniCv, miniCtx, miniT = 0;
function renderMinimap(dt) {
    miniT -= dt;
    if (miniT > 0 || !G.map)
        return;
    miniT = 0.25;
    if (!miniCv) {
        miniCv = document.getElementById('minimap');
        miniCtx = miniCv.getContext('2d');
    }
    const c = miniCtx, W = miniCv.width, k = W / G.map.w;
    c.globalAlpha = 1;
    c.drawImage(G.map.ground, 0, 0, W, W);
    c.fillStyle = 'rgba(0,0,0,.35)';
    c.fillRect(0, 0, W, W);
    for (const m of G.mons) {
        if (m.state === 'dead')
            continue;
        c.fillStyle = m.boss ? '#ff8a2a' : m.elite ? '#ffd84a' : '#ff4a4a';
        const r = m.boss ? 4 : 1.6;
        c.beginPath();
        c.arc(m.x * k, m.y * k, r, 0, TAU);
        c.fill();
    }
    for (const n of G.map.npcs) {
        c.fillStyle = '#ffe08a';
        c.beginPath();
        c.arc(n.x * k, n.y * k, 3, 0, TAU);
        c.fill();
    }
    if (G.auto.on && G.auto.anchorMap === G.map.def.id) {
        c.strokeStyle = '#5ee07a';
        c.lineWidth = 1;
        c.beginPath();
        c.arc(G.auto.anchorX * k, G.auto.anchorY * k, G.player.auto.radius * TILE * k, 0, TAU);
        c.stroke();
    }
    const p = G.player;
    c.fillStyle = '#ffffff';
    c.strokeStyle = '#000';
    c.lineWidth = 1.5;
    c.beginPath();
    c.arc(p.x * k, p.y * k, 3.5, 0, TAU);
    c.fill();
    c.stroke();
}

// ---- ui.ts ----
"use strict";
const $ = (id) => document.getElementById(id);
function toast(msg, kind = '') {
    const box = $('toasts');
    if (!box)
        return;
    const d = document.createElement('div');
    d.className = 'toast ' + kind;
    d.textContent = msg;
    box.appendChild(d);
    while (box.children.length > 4)
        box.firstChild.remove();
    setTimeout(() => d.remove(), 3000);
}
let modalHandler = null;
function showModal(html, handler) {
    $('modalbox').innerHTML = html;
    modalHandler = handler || null;
    $('modal').classList.remove('hidden');
}
function hideModal() { $('modal').classList.add('hidden'); modalHandler = null; }
function confirmModal(title, msg, yesLabel, onYes) {
    showModal(`<h3>${title}</h3><p class="muted">${msg}</p><div class="row"><button class="btn danger" data-m="yes">${yesLabel}</button><button class="btn" data-m="close">Hủy</button></div>`, (a) => {
        hideModal();
        if (a === 'yes')
            onYes();
    });
}
let hudT = 0;
function updateHud(dt) {
    hudT -= dt;
    if (hudT > 0)
        return;
    hudT = 0.1;
    const p = G.player, d = D();
    $('pname').innerHTML = `${escapeHtml(p.name)} <small>· ${CLASSES[p.cls].name} · Cấp ${p.level}</small>`;
    $('hpfill').style.width = `${clamp(p.hp / d.maxHp, 0, 1) * 100}%`;
    $('hptext').textContent = `${fmt(p.hp)} / ${fmt(d.maxHp)}`;
    $('mpfill').style.width = `${clamp(p.mp / d.maxMp, 0, 1) * 100}%`;
    $('mptext').textContent = `${fmt(p.mp)} / ${fmt(d.maxMp)}`;
    const need = expToNext(p.level);
    $('expfill').style.width = `${p.level >= MAX_LEVEL ? 100 : clamp(p.exp / need, 0, 1) * 100}%`;
    $('exptext').textContent = p.level >= MAX_LEVEL ? 'Cấp tối đa' : `EXP ${(p.exp / need * 100).toFixed(2).replace('.', ',')}% · ${fmtShort(p.exp)} / ${fmtShort(need)}`;
    $('gold').textContent = `${fmt(p.gold)} vàng`;
    $('cnt-hp').textContent = String(countStack('hp'));
    $('cnt-mp').textContent = String(countStack('mp'));
    $('ptdot').classList.toggle('hidden', p.free <= 0);
    $('skdot').classList.toggle('hidden', !(p.skillPts > 0 && CLASSES[p.cls].skills.some((id) => skillUnlocked(p, id) && (p.skills[id] || 0) < 20)));
    const buffs = Object.entries(p.buffs).filter(([, v]) => v > G.time)
        .map(([k, v]) => `<span class="buff">${{ roar: 'Gầm', shield: 'Khiên', spirit: 'Tinh linh' }[k] || k} ${Math.ceil(v - G.time)}s</span>`).join('');
    if ($('buffs').innerHTML !== buffs)
        $('buffs').innerHTML = buffs;
    for (const b of Array.from(document.querySelectorAll('#skillbtns .skill'))) {
        const id = b.dataset.skill, s = SKILLS[id];
        const unlocked = skillUnlocked(p, id);
        b.classList.toggle('locked', !unlocked);
        b.classList.toggle('nomp', unlocked && p.mp < skillMpCost(id));
        const cd = (p.cds[id] || 0) - G.time;
        const cdv = b.querySelector('.cdv');
        if (!unlocked) {
            cdv.textContent = String(s.unlock);
            cdv.style.display = 'flex';
        }
        else if (cd > 0) {
            cdv.textContent = cd >= 1 ? String(Math.ceil(cd)) : cd.toFixed(1);
            cdv.style.display = 'flex';
        }
        else
            cdv.style.display = 'none';
    }
    const pr = $('prompt');
    let near = null;
    for (const n of G.map.npcs)
        if (dist(p.x, p.y, n.x, n.y) < 80)
            near = n;
    if (near) {
        if (pr.dataset.npc !== near.id) {
            pr.dataset.npc = near.id;
            pr.innerHTML = `<button data-open="${near.open}">Mở ${escapeHtml(near.name)}</button>`;
        }
        pr.classList.remove('hidden');
    }
    else {
        pr.classList.add('hidden');
        pr.dataset.npc = '';
    }
    const rl = riftHudLines(), ri = $('riftinfo');
    if (rl) {
        const html = `<div class="${rl[2] ? 'bad' : ''}"><b>${rl[0]}</b></div><div class="row" style="margin:2px 0 0"><span class="grow muted">${rl[1]}</span><button class="btn" data-rift="leave">Rời</button></div>`;
        if (ri.innerHTML !== html)
            ri.innerHTML = html;
        ri.classList.remove('hidden');
    }
    else
        ri.classList.add('hidden');
    if (panelName && panelLive.includes(panelName)) {
        panelLiveT -= 0.1;
        if (panelLiveT <= 0) {
            panelLiveT = 1;
            renderPanel();
        }
    }
}
const panelLive = ['char'];
let panelLiveT = 1;
function onMapChanged() {
    $('mapname').textContent = `${G.map.def.name}${G.map.def.safe ? '' : ` (${G.map.def.min}–${G.map.def.max})`}`;
    for (const b of Array.from(document.querySelectorAll('.town-only')))
        b.classList.toggle('hidden', !G.map.def.safe);
    if (panelName === 'shop' || panelName === 'smith') {
        if (!G.map.def.safe)
            closePanel();
    }
    if (panelName === 'maps')
        closePanel();
}
function updateAutoButton() { $('btn-auto').classList.toggle('on', G.auto.on); if (panelName === 'auto')
    renderPanel(); }
function showDeath(on) { $('deathscreen').classList.toggle('hidden', !on); }
function setDeathCount(n) { $('deathcount').textContent = String(Math.max(0, n)); }
function buildSkillButtons() {
    const p = G.player, box = $('skillbtns');
    box.innerHTML = CLASSES[p.cls].skills.map((id, i) => `<button class="act skill s${i}" data-skill="${id}" style="border-color:${CLASSES[p.cls].color}"><span class="sn">${escapeHtml(SKILLS[id].short)}</span><kbd>${i + 1}</kbd><span class="cdv"></span></button>`).join('');
    for (const b of Array.from(box.querySelectorAll('.skill'))) {
        b.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); castSkill(b.dataset.skill, monById(G.input.targetId)); });
    }
}
let panelName = '';
function openPanel(name) {
    if ((name === 'shop' || name === 'smith') && !G.map.def.safe) {
        toast('Chỉ dùng được trong thành');
        return;
    }
    if (panelName === name) {
        closePanel();
        return;
    }
    panelName = name;
    $('panel').classList.remove('hidden');
    $('pbody').scrollTop = 0;
    renderPanel();
}
function closePanel() { panelName = ''; $('panel').classList.add('hidden'); }
function renderPanel() {
    if (!panelName || !G.player)
        return;
    const body = $('pbody'), st = body.scrollTop;
    const [title, html] = PANELS[panelName]();
    $('ptitle').textContent = title;
    body.innerHTML = html;
    body.scrollTop = st;
}
const STAT_INFO = { str: 'Sức mạnh', agi: 'Nhanh nhẹn', vit: 'Thể lực', ene: 'Năng lượng' };
function statHelp(cls, k) {
    const main = CLASSES[cls].main;
    if (k === 'str')
        return main === 'str' ? '+1 công mỗi 4 điểm' : main === 'agi' ? '+1 công mỗi 8 điểm' : main === 'hybrid' ? '+1 công mỗi 5 điểm' : 'Ít tác dụng với class này';
    if (k === 'agi')
        return main === 'agi' ? '+1 công mỗi 4 điểm, +phòng thủ, +tốc đánh' : '+1 phòng thủ mỗi 3 điểm, +tốc đánh';
    if (k === 'vit')
        return '+3 máu tối đa mỗi điểm';
    return main === 'ene' ? '+1 công phép mỗi 4 điểm, +2 mana' : main === 'hybrid' ? '+1 công mỗi 5 điểm, +2 mana' : '+2 mana mỗi điểm';
}
function gainBadge(it) {
    if (it.kind !== 'equip')
        return '';
    const g = itemGain(it), p = G.player;
    const need = reqLevel(it) > p.level ? ` <span class="bad">cần cấp ${reqLevel(it)}</span>` : '';
    if (g === null)
        return '<span class="gain muted">class khác</span>';
    const pct = Math.abs(g * 100) < 10 ? Math.abs(g * 100).toFixed(1).replace('.', ',') : String(Math.round(Math.abs(g * 100)));
    if (g > 0.002)
        return `<span class="gain up">▲ ${pct}%</span>${need}`;
    if (g < -0.002)
        return `<span class="gain down">▼ ${pct}%</span>${need}`;
    return `<span class="gain muted">ngang đồ đang mặc</span>${need}`;
}
const PANELS = {
    bag() {
        const p = G.player;
        const eq = SLOTS.map((s) => {
            const it = p.equip[s];
            return `<button class="slot" data-act="eq" data-slot="${s}"><div class="sl">${SLOT_NAMES[s]}</div>${it ? itemLabelHtml(it) : '<span class="muted">—</span>'}</button>`;
        }).join('');
        const best = new Set(bestPerSlot().values());
        const bag = p.bag.map((it) => {
            const cls = best.has(it.uid) ? 'best' : (it.kind === 'equip' && isUpgrade(it) ? 'up' : '');
            return `<button class="it ${cls}" data-act="bagitem" data-uid="${it.uid}">${best.has(it.uid) ? '<span class="badge">Tốt nhất</span>' : ''}${itemLabelHtml(it)}${it.kind === 'equip' ? `<div class="muted">${SLOT_NAMES[it.slot]} · cấp ${it.ilvl}</div><div>${gainBadge(it)}</div>` : ''}</button>`;
        }).join('');
        return ['Túi đồ', `<h4>Đang mặc</h4><div class="equip">${eq}</div>
      <div class="row" style="margin-top:12px"><h4 class="grow" style="margin:0">Túi (${p.bag.length}/${BAG_SIZE})</h4><span class="goldc">${fmt(p.gold)} vàng</span></div>
      <div class="row"><button class="btn" data-act="sort">Sắp xếp theo sức mạnh</button><button class="btn primary" data-act="equipbest" ${best.size ? '' : 'disabled'}>Mặc đồ tốt nhất (${best.size})</button></div>
      <p class="muted" style="margin:2px 0 6px">▲/▼ là sức mạnh tăng/giảm nếu thay món đó vào chỗ đồ đang mặc (tính cả công và độ trâu). Viền vàng: món mạnh nhất cho ô đó.</p>
      <div class="bag">${bag || '<span class="muted">Túi trống</span>'}</div>`];
    },
    char() {
        const p = G.player, d = D();
        const rows = ['str', 'agi', 'vit', 'ene'].map((k) => `<div class="stat"><div><b>${STAT_INFO[k]}</b><div class="muted">${statHelp(p.cls, k)}</div></div>
      <b>${p.stats[k]}</b><span>${p.free > 0 ? `<button class="btn" data-act="addstat" data-k="${k}" data-n="1">+1</button> <button class="btn" data-act="addstat" data-k="${k}" data-n="10">+10</button>` : ''}</span></div>`).join('');
        const kv = [
            ['Công', fmt(d.atk)], ['Phòng thủ', fmt(d.def)], ['Máu tối đa', fmt(d.maxHp)], ['Mana tối đa', fmt(d.maxMp)],
            ['Chí mạng', `${Math.round(d.crit * 100)}%`], ['Thời gian giữa 2 đòn thường', `${d.atkInterval.toFixed(2)} giây`],
            ['Sát thương cộng thêm', `${Math.round(d.dmgPct * 100)}%`], ['Giảm sát thương nhận', `${Math.round(d.dmgRed * 100)}%`],
            ['Hút máu', `${Math.round(d.lifesteal * 100)}%`], ['Món đồ bộ đang mặc', String(d.setCount)],
        ];
        const pt = Math.floor(p.playTime / 60);
        return ['Nhân vật', `<div class="row"><b class="grow">${escapeHtml(p.name)} · ${CLASSES[p.cls].name} · Cấp ${p.level}</b>
      <span class="${p.free ? 'goldc' : 'muted'}">Điểm chưa cộng: ${p.free}</span></div>
      ${rows}<h4>Chỉ số chiến đấu</h4><div class="kv">${kv.map(([a, b]) => `<span>${a}</span><span>${b}</span>`).join('')}</div>
      <h4>Thành tích</h4><div class="kv"><span>Quái đã hạ</span><span>${fmt(p.kills)}</span><span>Thời gian chơi</span><span>${Math.floor(pt / 60)} giờ ${pt % 60} phút</span></div>`];
    },
    skills() {
        const p = G.player;
        const rows = CLASSES[p.cls].skills.map((id) => {
            const s = SKILLS[id], lv = p.skills[id] || 0, un = skillUnlocked(p, id);
            const can = un && lv < 20 && p.skillPts > 0;
            return `<div class="skillrow"><div><b>${s.name}</b> ${un ? `<span class="goldc">Cấp ${lv}/20</span>` : `<span class="bad">Mở ở cấp ${s.unlock}</span>`}
        <div class="d">${s.desc}. Mana ${skillMpCost(id)} · hồi chiêu ${s.cd} giây${s.k ? ` · hệ số ${skillK(id).toFixed(2).replace('.', ',')}` : ''}</div></div>
        <div>${can ? `<button class="btn primary" data-act="skillup" data-id="${id}">+1</button>` : ''}</div></div>`;
        }).join('');
        return ['Skill', `<div class="row"><span class="grow muted">Mỗi cấp skill +5% sức mạnh. Lên cấp nhân vật được 1 điểm skill.</span><b class="goldc">Điểm skill: ${p.skillPts}</b></div>${rows}`];
    },
    auto() {
        const p = G.player, a = p.auto;
        const chk = (key, on, label) => `<label class="chk"><input type="checkbox" data-set="${key}" ${on ? 'checked' : ''}>${label}</label>`;
        const range = (key, v, lo, hi, step, label, unit) => `<div><div class="row"><span class="grow">${label}</span><b>${v}${unit}</b></div><input type="range" data-set="${key}" min="${lo}" max="${hi}" step="${step}" value="${v}"></div>`;
        const skills = CLASSES[p.cls].skills.map((id) => chk('skill:' + id, a.skills[id] !== false, SKILLS[id].name + (skillUnlocked(p, id) ? '' : ` (cấp ${SKILLS[id].unlock})`))).join('');
        return ['Auto train', `<div class="row"><button class="btn primary grow" data-act="autotoggle">${G.auto.on ? 'Tắt Auto' : 'Bật Auto tại chỗ này'}</button></div>
      <p class="muted">Auto đánh quái trong vòng tròn quanh chỗ bật. Di chuyển tay sẽ đặt lại điểm train.</p>
      <h4>Phạm vi</h4>${range('radius', a.radius, 3, 15, 1, 'Bán kính tìm quái', ' ô')}
      <h4>Skill được dùng</h4>${skills}<p class="muted">Có từ 3 quái trở lên quanh mình thì ưu tiên skill diện rộng. Skill buff tự dùng lại khi hết hạn.</p>
      <h4>Thuốc</h4>${range('hpPct', a.hpPct, 10, 80, 5, 'Uống bình máu khi máu dưới', '%')}${range('mpPct', a.mpPct, 5, 80, 5, 'Uống bình mana khi mana dưới', '%')}
      <h4>Nhặt đồ</h4>${chk('pickStone', a.pickStone, 'Đá nâng cấp')}${chk('pickPotion', a.pickPotion, 'Bình thuốc')}
      ${RARITY.map((r, i) => chk('rar:' + i, a.pickRarity[i] !== false, `<span class="r${i}">${r.name}</span>`)).join('')}
      ${chk('pickClassOnly', a.pickClassOnly, 'Chỉ nhặt vũ khí hợp class')}${chk('pickUpgrades', a.pickUpgrades !== false, 'Luôn nhặt đồ mạnh hơn đồ đang mặc')}
      <p class="muted">Vàng và Chìa khóa Bí Cảnh luôn được nhặt.</p>
      <h4>Về thành tiếp tế</h4>${chk('returnTown', a.returnTown, 'Tự về thành khi hết bình máu hoặc túi đầy')}${chk('sellNormal', a.sellNormal, 'Tự bán đồ Thường (giữ lại món mạnh nhất cho mỗi ô nếu mạnh hơn đồ đang mặc)')}
      ${range('buyHp', a.buyHp, 0, 300, 10, 'Mua đủ bình máu', ' bình')}${range('buyMp', a.buyMp, 0, 300, 10, 'Mua đủ bình mana', ' bình')}`];
    },
    maps() {
        const p = G.player;
        const rows = MAPS.filter((m) => !m.hidden).map((m) => {
            const cost = teleCost(m), here = G.map.def.id === m.id, ok = p.level >= m.min || m.safe;
            return `<div class="maprow"><div><b>${m.name}</b> <span class="muted">${m.safe ? 'An toàn, có cửa hàng và thợ rèn' : `Cấp ${m.min}–${m.max}`}</span>
        <div class="muted">${m.boss ? `Boss: ${m.boss.name} · ` : ''}${cost ? `${fmt(cost)} vàng` : 'Miễn phí'}</div></div>
        <button class="btn ${ok && !here ? 'primary' : ''}" data-act="goto" data-id="${m.id}" ${!ok || here ? 'disabled' : ''}>${here ? 'Đang ở đây' : ok ? 'Đi' : `Cần cấp ${m.min}`}</button></div>`;
        }).join('');
        return ['Dịch chuyển', riftPanelHtml() + '<h4>Bản đồ</h4>' + rows];
    },
    shop() {
        const p = G.player;
        const buy = (sid, ns) => `<div class="row"><span class="grow">${STACKS[sid].name} <span class="muted">${STACKS[sid].desc} · ${fmt(STACKS[sid].price)} vàng</span></span>
      ${ns.map((n) => `<button class="btn" data-act="buy" data-sid="${sid}" data-n="${n}" ${p.gold < STACKS[sid].price * n ? 'disabled' : ''}>×${n}</button>`).join('')}</div>`;
        const sell = p.bag.map((it) => `<div class="row"><span class="grow">${itemLabelHtml(it)} ${gainBadge(it)}</span><span class="goldc">${fmt(sellPrice(it))}</span>
      <button class="btn" data-act="sell" data-uid="${it.uid}">Bán</button></div>`).join('');
        const keep = keepUids();
        const normals = p.bag.filter((it) => sellableNormal(it, keep));
        return ['Cửa hàng', `<div class="row"><span class="grow muted">Bạn có</span><b class="goldc">${fmt(p.gold)} vàng</b></div>
      <h4>Mua</h4>${buy('hp', [10, 50, 100])}${buy('mp', [10, 50, 100])}${buy('st_cuong', [1, 5])}
      <h4>Bán</h4><div class="row"><button class="btn" data-act="sellnormal" ${normals.length ? '' : 'disabled'}>Bán đồ Thường, trừ món mạnh nhất cho mỗi ô (${normals.length} món, ${fmt(normals.reduce((s, it) => s + sellPrice(it), 0))} vàng)</button></div>
      ${sell || '<span class="muted">Túi trống</span>'}`];
    },
    smith() {
        const p = G.player;
        const items = [];
        for (const s of SLOTS)
            if (p.equip[s])
                items.push({ it: p.equip[s], where: 'Đang mặc' });
        for (const it of p.bag)
            if (it.kind === 'equip')
                items.push({ it, where: 'Trong túi' });
        const sel = items.find((x) => x.it.uid === smithSel)?.it;
        let detail = '<p class="muted">Chọn một món đồ bên dưới để nâng cấp.</p>';
        if (sel) {
            const rule = upgradeRule(sel.plus || 0);
            if (!rule)
                detail = `<p>${itemLabelHtml(sel)} đã đạt +15, mức tối đa.</p>`;
            else {
                const failTxt = { none: '—', minus1: 'Tụt 1 cấp', to7: 'Tụt về +7', keep: 'Giữ nguyên cấp' }[rule.fail];
                const have = rule.stones.every((s) => countStack(s) > 0);
                detail = `<div class="slot"><div>${itemLabelHtml(sel)} → <span class="plus">+${(sel.plus || 0) + 1}</span></div>
          <div class="muted">${itemStatLines(sel).slice(0, 2).join(' · ')}</div>
          <div>Cần: ${rule.stones.map((s) => `${STACKS[s].name} (có ${countStack(s)})`).join(' + ')}</div>
          <div>Tỉ lệ thành công: <b>${Math.round(rule.rate * 100)}%</b> · Khi thất bại: ${failTxt}</div>
          <div class="row"><button class="btn primary" data-act="upgrade" ${have ? '' : 'disabled'}>Nâng cấp</button></div></div>`;
            }
        }
        const list = items.map(({ it, where }) => `<button class="it ${it.uid === smithSel ? 'sel' : ''}" data-act="smithsel" data-uid="${it.uid}">${itemLabelHtml(it)}<div class="muted">${where}</div></button>`).join('');
        return ['Thợ rèn', `${detail}<h4>Đá đang có</h4><div class="muted">${['st_cuong', 'st_linh', 'st_hon', 'st_bao'].map((s) => `${STACKS[s].name}: ${countStack(s)}`).join(' · ')}</div>
      <h4>Chọn đồ</h4><div class="bag">${list || '<span class="muted">Chưa có đồ</span>'}</div>`];
    },
    system() {
        return ['Hệ thống', `<div class="row"><button class="btn primary" data-act="savenow">Lưu ngay</button><button class="btn" data-act="export">Xuất file save</button></div>
      <p class="muted">Game tự lưu mỗi 60 giây, khi lên cấp, đổi map, nâng cấp đồ và khi bạn rời trang. Đang lưu bằng: ${storageKind}.
      Hãy thỉnh thoảng xuất file save để dự phòng, vì trình duyệt có thể xóa dữ liệu web.</p>
      <div class="row"><button class="btn" data-act="toselect">Về màn chọn nhân vật</button></div>
      <h4>Điều khiển</h4><ul class="muted" style="padding-left:18px;margin:4px 0">
      <li>Điện thoại: kéo ngón tay ở nửa trái màn hình để di chuyển, chạm vào quái để đánh, giữ nút Đánh để tự đánh quái gần nhất.</li>
      <li>Máy tính: WASD hoặc phím mũi tên để đi, bấm chuột để đi tới hoặc đánh, Space để đánh, 1–4 dùng skill, Q bình máu, E bình mana, Z bật Auto, F nhặt đồ.</li></ul>
      <p class="muted">Bản ${BUILD_ID}</p>`];
    },
};
let smithSel = '';
function findItem(uid) {
    const p = G.player;
    for (const s of SLOTS)
        if (p.equip[s] && p.equip[s].uid === uid)
            return { it: p.equip[s], slot: s };
    const it = p.bag.find((b) => b.uid === uid);
    return it ? { it } : null;
}
function showItemModal(it, equippedSlot) {
    const p = G.player;
    const lines = itemStatLines(it).map((l) => `<li>${l}</li>`).join('');
    let head = itemLabelHtml(it), sub = '';
    if (it.kind === 'equip') {
        sub = `${SLOT_NAMES[it.slot]}${it.slot === 'weapon' ? ` · ${CLASSES[it.cls].name}` : ''} · Cấp đồ ${it.ilvl} · <span class="r${it.rarity}">${RARITY[it.rarity].name}</span>`;
        const why = canEquip(p, it);
        if (why)
            sub += ` · <span class="bad">${why}</span>`;
        else
            sub += ` · Cần cấp ${reqLevel(it)}`;
    }
    let cmp = '';
    if (it.kind === 'equip' && !equippedSlot) {
        const g = itemGain(it);
        if (g !== null)
            cmp += `<div class="cmp">Nếu mặc: ${g > 0.002 ? `<b class="good">mạnh hơn ${Math.round(g * 1000) / 10}%</b>` : g < -0.002 ? `<span class="bad">yếu hơn ${Math.round(-g * 1000) / 10}%</span>` : 'ngang đồ đang mặc'}</div>`;
    }
    if (it.kind === 'equip' && !equippedSlot && p.equip[it.slot]) {
        const cur = p.equip[it.slot];
        const diff = (a, b, n) => a !== b ? `<div>${n}: <span class="${a > b ? 'good' : 'bad'}">${a > b ? '+' : ''}${fmt(a - b)}</span></div>` : '';
        cmp = `<div class="cmp muted">So với đang mặc (${itemLabelHtml(cur)}):${diff(itemAtk(it), itemAtk(cur), 'Công')}${diff(itemDef(it), itemDef(cur), 'Phòng thủ')}${diff(itemHp(it), itemHp(cur), 'Máu')}</div>`;
    }
    const btns = [];
    if (it.kind === 'equip')
        btns.push(equippedSlot ? '<button class="btn" data-m="unequip">Tháo</button>' : `<button class="btn primary" data-m="equip" ${canEquip(p, it) ? 'disabled' : ''}>Mặc</button>`);
    if (it.kind === 'stack' && STACKS[it.sid].cls === 'potion')
        btns.push('<button class="btn primary" data-m="use">Dùng</button>');
    if (!equippedSlot)
        btns.push('<button class="btn danger" data-m="drop">Vứt</button>');
    btns.push('<button class="btn" data-m="close">Đóng</button>');
    showModal(`<h3>${head}</h3><div class="muted">${sub}</div><ul>${lines}</ul>${cmp}<div class="row">${btns.join('')}</div>`, (act) => {
        if (act === 'equip') {
            const e = equipItem(it);
            if (e)
                toast(e, 'bad');
        }
        else if (act === 'unequip') {
            const e = unequip(equippedSlot);
            if (e)
                toast(e, 'bad');
        }
        else if (act === 'use')
            usePotion(it.sid);
        else if (act === 'drop') {
            confirmModal(`Vứt ${escapeHtml(itemName(it))}?`, 'Món đồ sẽ mất hẳn, không lấy lại được.', 'Vứt', () => { removeFromBag(it); saveSoon(); renderPanel(); });
            return;
        }
        hideModal();
        renderPanel();
    });
}
function handlePanelAct(act, el) {
    const p = G.player, ds = el.dataset;
    switch (act) {
        case 'eq': {
            const it = p.equip[ds.slot];
            if (it)
                showItemModal(it, ds.slot);
            break;
        }
        case 'bagitem': {
            const f = findItem(ds.uid);
            if (f)
                showItemModal(f.it);
            break;
        }
        case 'sort':
            sortBag();
            renderPanel();
            break;
        case 'equipbest': {
            const n = equipBest();
            toast(n ? `Đã mặc ${n} món mạnh hơn` : 'Không có món nào mạnh hơn', n ? 'good' : '');
            sortBag();
            renderPanel();
            break;
        }
        case 'addstat': {
            const n = Math.min(Number(ds.n), p.free);
            if (n > 0) {
                p.stats[ds.k] += n;
                p.free -= n;
                invalidateStats();
                saveSoon();
                renderPanel();
            }
            break;
        }
        case 'skillup': {
            const id = ds.id;
            if (p.skillPts > 0 && skillUnlocked(p, id) && (p.skills[id] || 0) < 20) {
                p.skills[id] = (p.skills[id] || 0) + 1;
                p.skillPts--;
                saveSoon();
                renderPanel();
            }
            break;
        }
        case 'autotoggle':
            setAuto(!G.auto.on);
            if (G.auto.on)
                closePanel();
            break;
        case 'goto': {
            const m = mapById(ds.id), cost = teleCost(m);
            if (p.gold < cost) {
                toast('Không đủ vàng', 'bad');
                break;
            }
            p.gold -= cost;
            if (G.auto.on)
                setAuto(false);
            closePanel();
            enterMap(m.id);
            toast(`Đã đến ${m.name}`);
            break;
        }
        case 'buy': {
            const sid = ds.sid, n = Number(ds.n), cost = STACKS[sid].price * n;
            if (p.gold < cost) {
                toast('Không đủ vàng', 'bad');
                break;
            }
            if (!addToBag(makeStack(sid, n))) {
                toast('Túi đầy', 'bad');
                break;
            }
            p.gold -= cost;
            saveSoon();
            renderPanel();
            break;
        }
        case 'sell': {
            const f = findItem(ds.uid);
            if (!f || f.slot)
                break;
            const doSell = () => { p.gold += sellPrice(f.it); removeFromBag(f.it); saveSoon(); renderPanel(); };
            if (f.it.kind === 'equip' && f.it.rarity >= 2)
                confirmModal(`Bán ${escapeHtml(itemName(f.it))}?`, `Đồ ${RARITY[f.it.rarity].name}, giá ${fmt(sellPrice(f.it))} vàng.`, 'Bán', doSell);
            else
                doSell();
            break;
        }
        case 'sellnormal': {
            let g = 0;
            const keep = keepUids();
            for (const it of [...p.bag])
                if (sellableNormal(it, keep)) {
                    g += sellPrice(it);
                    removeFromBag(it);
                }
            p.gold += g;
            toast(`Bán được ${fmt(g)} vàng`, 'gold');
            saveSoon();
            renderPanel();
            break;
        }
        case 'smithsel':
            smithSel = ds.uid;
            renderPanel();
            break;
        case 'rift':
            enterRift(Number(ds.d));
            break;
        case 'upgrade': {
            const f = findItem(smithSel);
            if (!f)
                break;
            const r = tryUpgrade(f.it);
            toast(r.msg, r.ok ? 'gold' : 'bad');
            G.fx.push({ kind: r.ok ? 'levelup' : 'ring', x: p.x, y: p.y, t: 0, life: 0.9, color: r.ok ? '#ffd84a' : '#ff5a4a', r: 40 });
            saveNow();
            renderPanel();
            break;
        }
        case 'savenow':
            saveNow(true);
            break;
        case 'export':
            saveNow().then(() => exportSave({ version: SAVE_VERSION, savedAt: Date.now(), player: serializePlayer(p) }));
            break;
        case 'toselect':
            exitToSelect();
            break;
    }
}
function handleAutoSetting(el) {
    const a = G.player.auto, key = el.dataset.set;
    const val = el.type === 'checkbox' ? el.checked : Number(el.value);
    if (key.startsWith('skill:'))
        a.skills[key.slice(6)] = val;
    else if (key.startsWith('rar:'))
        a.pickRarity[Number(key.slice(4))] = val;
    else
        a[key] = val;
    saveSoon();
    if (el.type === 'range') {
        const b = el.parentElement.querySelector('b');
        if (b)
            b.textContent = b.textContent.replace(/^\d+/, String(val));
    }
}
let selectSaves = [];
async function showSelect() {
    G.running = false;
    $('hud').classList.add('hidden');
    closePanel();
    $('screen-select').classList.remove('hidden');
    $('screen-select').innerHTML = '<div><h1 class="logo">MU LITE</h1><p class="sub">Đang tải…</p></div>';
    selectSaves = await listSlots();
    renderSelect();
}
function renderSelect() {
    const cards = selectSaves.map((s, i) => {
        if (!s)
            return `<div class="slotcard"><div class="grow"><b>Ô ${i + 1}: trống</b></div>
      <button class="btn primary" data-sel="create" data-i="${i}">Tạo nhân vật</button><button class="btn" data-sel="import" data-i="${i}">Nhập save</button></div>`;
        const p = s.player;
        return `<div class="slotcard"><span class="cdot" style="background:${CLASSES[p.cls].color}"></span><div class="grow"><b>${escapeHtml(p.name)}</b>
      <div class="muted">${CLASSES[p.cls].name} · Cấp ${p.level} · ${mapById(p.mapId).name}</div></div>
      <button class="btn primary" data-sel="play" data-i="${i}">Chơi</button><button class="btn" data-sel="export" data-i="${i}">Xuất</button><button class="btn danger" data-sel="delete" data-i="${i}">Xóa</button></div>`;
    }).join('');
    $('screen-select').innerHTML = `<div><h1 class="logo">MU LITE</h1><p class="sub">Train quái · Nhặt đồ · Nâng cấp +15</p>${cards}
    <p class="muted" style="text-align:center">Dữ liệu lưu ngay trong trình duyệt này. Hãy xuất file save để chuyển sang máy khác.</p></div>`;
}
function gladiatorUnlocked() { return selectSaves.some((s) => s && s.player.level >= 150); }
function showCreate(slot) {
    let cls = 'warrior';
    const glad = gladiatorUnlocked();
    const cards = () => Object.keys(CLASSES).map((id) => {
        const c = CLASSES[id], locked = id === 'gladiator' && !glad;
        return `<button class="ccard ${id === cls ? 'sel' : ''} ${locked ? 'locked' : ''}" data-m="cls:${id}" ${locked ? 'disabled' : ''}>
      <b style="color:${c.color}">${c.name}</b><span class="muted">${c.desc}</span></button>`;
    }).join('');
    const draw = () => showModal(`<h3>Tạo nhân vật (ô ${slot + 1})</h3><input id="newname" type="text" maxlength="14" placeholder="Tên nhân vật" value="${escapeHtml($('newname')?.value || '')}">
    <div class="class-cards">${cards()}</div><div class="row"><button class="btn primary" data-m="ok">Tạo</button><button class="btn" data-m="close">Hủy</button></div>`, (act) => {
        if (act.startsWith('cls:')) {
            cls = act.slice(4);
            draw();
            return;
        }
        if (act === 'ok') {
            const name = ($('newname').value || '').trim();
            if (name.length < 2) {
                toast('Tên cần ít nhất 2 ký tự', 'bad');
                return;
            }
            hideModal();
            const p = createPlayer(name, cls);
            const data = { version: SAVE_VERSION, savedAt: Date.now(), player: p };
            writeSlot(slot, data).then(() => startGame(slot, data));
            return;
        }
        hideModal();
    });
    draw();
}
function handleSelectAct(act, i) {
    const s = selectSaves[i];
    if (act === 'create')
        showCreate(i);
    else if (act === 'play' && s)
        startGame(i, s);
    else if (act === 'export' && s)
        exportSave(s);
    else if (act === 'delete' && s) {
        confirmModal(`Xóa ${escapeHtml(s.player.name)}?`, `Nhân vật cấp ${s.player.level} sẽ bị xóa khỏi trình duyệt này. Không khôi phục được nếu chưa xuất file save.`, 'Xóa', () => { deleteSlot(i).then(showSelect); });
    }
    else if (act === 'import') {
        const inp = $('importfile');
        inp.value = '';
        inp.onchange = () => { if (inp.files && inp.files[0])
            importSaveFile(inp.files[0], i, showSelect); };
        inp.click();
    }
}
function createPlayer(name, cls) {
    const c = CLASSES[cls];
    const p = {
        name, cls, level: 1, exp: 0, stats: { ...c.base }, free: 0, skillPts: 0, skills: { [c.skills[0]]: 1 },
        mapId: 'village', x: 0, y: 0, hp: 1, mp: 1, gold: 500, equip: {}, bag: [], auto: defaultAuto(cls),
        createdAt: Date.now(), playTime: 0, kills: 0, bossTimers: {},
    };
    p.equip.weapon = makeEquip('weapon', 1, 0, cls);
    p.equip.armor = makeEquip('armor', 1, 0);
    p.equip.pants = makeEquip('pants', 1, 0);
    p.bag.push(makeStack('hp', 30), makeStack('mp', 20));
    const d = computeStats(Object.assign({}, p, { buffs: {} }));
    p.hp = d.maxHp;
    p.mp = d.maxMp;
    const e = mapEntry(mapById('village'));
    p.x = e.x;
    p.y = e.y;
    return p;
}
function initRuntime(p) {
    p.buffs = {};
    p.cds = {};
    p.facing = 1;
    p.anim = 0;
    p.atkAnim = 0;
    p.atkTimer = 0;
    p.dashT = 0;
    p.dead = false;
    p.moving = false;
    for (const id of CLASSES[p.cls].skills)
        if (skillUnlocked(p, id) && !p.skills[id])
            p.skills[id] = 1;
}
function startGame(slot, data) {
    hideModal();
    G.slot = slot;
    G.player = data.player;
    initRuntime(G.player);
    invalidateStats();
    G.auto.on = false;
    G.time = 0;
    G.lastSave = 0;
    $('screen-select').classList.add('hidden');
    $('hud').classList.remove('hidden');
    buildSkillButtons();
    updateAutoButton();
    const p = G.player;
    const d = D();
    if (p.hp <= 1)
        p.hp = d.maxHp;
    enterMap(p.mapId, p.x || undefined, p.y || undefined);
    G.running = true;
    requestPersist();
    if (p.level === 1 && p.kills === 0) {
        toast(`Chào ${p.name}! Đánh quái quanh đây để lên cấp.`, 'gold');
        setTimeout(() => toast('Giữ nút Đánh để tự đánh quái gần nhất. Nút AUTO để train tự động.'), 1500);
    }
}
async function exitToSelect() {
    setAuto(false);
    await saveNow();
    G.player = null;
    G.map = null;
    G.slot = -1;
    showSelect();
}
function initUi() {
    document.addEventListener('click', (e) => {
        const t = e.target;
        const open = t.closest('[data-open]');
        if (open) {
            openPanel(open.dataset.open);
            return;
        }
        const act = t.closest('#pbody [data-act]');
        if (act) {
            handlePanelAct(act.dataset.act, act);
            return;
        }
        const m = t.closest('#modalbox [data-m]');
        if (m) {
            if (m.dataset.m === 'close')
                hideModal();
            else if (modalHandler)
                modalHandler(m.dataset.m, m);
            return;
        }
        if (t.closest('[data-rift]')) {
            leaveRiftAsk();
            return;
        }
        const sel = t.closest('[data-sel]');
        if (sel) {
            handleSelectAct(sel.dataset.sel, Number(sel.dataset.i));
            return;
        }
        if (t.id === 'modal')
            hideModal();
    });
    $('pbody').addEventListener('input', (e) => { const t = e.target; if (t.dataset.set)
        handleAutoSetting(t); });
    $('pbody').addEventListener('change', (e) => { const t = e.target; if (t.dataset.set)
        handleAutoSetting(t); });
    $('pclose').addEventListener('click', closePanel);
}

// ---- input.ts ----
"use strict";
const JOY_R = 55;
let joyId = -1, joyX = 0, joyY = 0, mouseHeld = false;
function tapWorld(sx, sy) {
    const p = G.player;
    if (!p || p.dead)
        return;
    const w = screenToWorld(sx, sy);
    let best = null, bd = 1e9;
    for (const m of G.mons) {
        if (m.state === 'dead')
            continue;
        const cy = m.y - m.size * (m.def.shape === 'flyer' ? 1.6 : 0.8);
        const d = dist(w.x, w.y, m.x, cy);
        if (d < m.size + 18 && d < bd) {
            bd = d;
            best = m;
        }
    }
    if (best && !G.map.def.safe) {
        G.input.targetId = best.id;
        G.input.moveTo = null;
        if (G.auto.on) {
            G.auto.targetId = best.id;
            G.auto.state = 'fight';
        }
        return;
    }
    for (const n of G.map.npcs) {
        if (dist(w.x, w.y, n.x, n.y - 30) < 45) {
            G.input.moveTo = { x: n.x, y: n.y + 30 };
            G.input.targetId = 0;
            return;
        }
    }
    G.input.targetId = 0;
    G.input.moveTo = { x: clamp(w.x, 30, G.map.w - 30), y: clamp(w.y, 40, G.map.h - 30) };
    G.fx.push({ kind: 'ring', x: G.input.moveTo.x, y: G.input.moveTo.y, t: 0, life: 0.35, color: '#ffffff', r: 14 });
    if (G.auto.on) {
        G.auto.anchorX = G.input.moveTo.x;
        G.auto.anchorY = G.input.moveTo.y;
        G.auto.state = 'find';
        G.auto.targetId = 0;
    }
}
function initInput() {
    const canvas = document.getElementById('game');
    if (matchMedia('(pointer: coarse)').matches)
        document.body.classList.add('touch');
    canvas.addEventListener('pointerdown', (e) => {
        if (!G.running)
            return;
        e.preventDefault();
        if (e.pointerType === 'touch' && e.clientX < window.innerWidth * 0.45 && joyId < 0) {
            joyId = e.pointerId;
            joyX = e.clientX;
            joyY = e.clientY;
            const j = $('joy');
            j.style.left = joyX + 'px';
            j.style.top = joyY + 'px';
            j.classList.remove('hidden');
            $('knob').style.transform = 'translate(0px,0px)';
            G.input.joyActive = true;
            G.input.jx = 0;
            G.input.jy = 0;
            return;
        }
        if (e.pointerType === 'mouse')
            mouseHeld = true;
        tapWorld(e.clientX, e.clientY);
    });
    window.addEventListener('pointermove', (e) => {
        if (e.pointerId === joyId) {
            let dx = e.clientX - joyX, dy = e.clientY - joyY;
            const d = Math.hypot(dx, dy);
            if (d > JOY_R) {
                dx = dx / d * JOY_R;
                dy = dy / d * JOY_R;
            }
            $('knob').style.transform = `translate(${dx}px,${dy}px)`;
            G.input.jx = dx / JOY_R;
            G.input.jy = dy / JOY_R;
            return;
        }
        if (mouseHeld && G.running && e.pointerType === 'mouse' && !G.input.targetId) {
            const w = screenToWorld(e.clientX, e.clientY);
            G.input.moveTo = { x: clamp(w.x, 30, G.map.w - 30), y: clamp(w.y, 40, G.map.h - 30) };
        }
    });
    const endJoy = (e) => {
        if (e.pointerId === joyId) {
            joyId = -1;
            G.input.joyActive = false;
            G.input.jx = 0;
            G.input.jy = 0;
            $('joy').classList.add('hidden');
        }
        if (e.pointerType === 'mouse')
            mouseHeld = false;
    };
    window.addEventListener('pointerup', endJoy);
    window.addEventListener('pointercancel', endJoy);
    const atk = $('btn-atk');
    const atkOn = (e) => { e.preventDefault(); G.input.atkHeld = true; atk.classList.add('pressed'); };
    const atkOff = () => { G.input.atkHeld = false; atk.classList.remove('pressed'); };
    atk.addEventListener('pointerdown', atkOn);
    atk.addEventListener('pointerup', atkOff);
    atk.addEventListener('pointerleave', atkOff);
    atk.addEventListener('pointercancel', atkOff);
    $('btn-hp').addEventListener('pointerdown', (e) => { e.preventDefault(); usePotion('hp'); });
    $('btn-mp').addEventListener('pointerdown', (e) => { e.preventDefault(); usePotion('mp'); });
    $('btn-auto').addEventListener('click', () => setAuto(!G.auto.on));
    $('btn-pick').addEventListener('click', () => pickNearby());
    window.addEventListener('keydown', (e) => {
        const tag = e.target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA')
            return;
        if (!G.running)
            return;
        G.input.keys[e.code] = true;
        if (e.repeat)
            return;
        const p = G.player;
        switch (e.code) {
            case 'Space':
            case 'KeyJ':
                G.input.atkHeld = true;
                e.preventDefault();
                break;
            case 'Digit1':
            case 'Digit2':
            case 'Digit3':
            case 'Digit4': {
                const id = CLASSES[p.cls].skills[Number(e.code.slice(5)) - 1];
                if (id)
                    castSkill(id, monById(G.input.targetId));
                break;
            }
            case 'KeyQ':
                usePotion('hp');
                break;
            case 'KeyE':
                usePotion('mp');
                break;
            case 'KeyZ':
                setAuto(!G.auto.on);
                break;
            case 'KeyF':
                pickNearby();
                break;
            case 'KeyI':
                openPanel('bag');
                break;
            case 'KeyC':
                openPanel('char');
                break;
            case 'KeyK':
                openPanel('skills');
                break;
            case 'KeyO':
                openPanel('auto');
                break;
            case 'KeyM':
                openPanel('maps');
                break;
            case 'Escape':
                if (!$('modal').classList.contains('hidden'))
                    hideModal();
                else
                    closePanel();
                break;
        }
    });
    window.addEventListener('keyup', (e) => {
        G.input.keys[e.code] = false;
        if (e.code === 'Space' || e.code === 'KeyJ')
            G.input.atkHeld = false;
    });
    window.addEventListener('blur', () => { G.input.keys = {}; G.input.atkHeld = false; });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden')
        saveNow(); });
    window.addEventListener('pagehide', () => saveNow());
    document.addEventListener('contextmenu', (e) => { if (e.target.id === 'game')
        e.preventDefault(); });
}

// ---- main.ts ----
"use strict";
let lastTs = 0;
function step(dt) {
    G.time += dt;
    G.player.playTime += dt;
    updateAuto(dt);
    updatePlayer(dt);
    updateMons(dt);
    updateProjectiles(dt);
    updateMisc(dt);
    updateRift(dt);
}
function frame(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
    lastTs = ts;
    if (G.running && G.player && G.map) {
        step(dt);
        updateHud(dt);
        renderMinimap(dt);
        tickSave();
    }
    render();
    requestAnimationFrame(frame);
}
function boot() {
    initRender();
    initUi();
    initInput();
    if ('serviceWorker' in navigator && location.protocol === 'https:' && !window.__SINGLE__) {
        navigator.serviceWorker.register('sw.js').catch(() => { });
    }
    if (/[?&]debug\b/.test(location.search)) {
        window.__dbg = { G, setAuto, gainExp, enterMap, D, castSkill, makeEquip, makeStack, addToBag, tryUpgrade, saveNow, loadSlot, startGame, createPlayer, writeSlot, upgradeRule, updateAuto, MAPS, step, computeStats, invalidateStats, enterRift, itemGain, sortBag, equipBest, autoShop, getRift: () => rift, RIFT_DIFFS };
    }
    showSelect();
    requestAnimationFrame((ts) => { lastTs = ts; frame(ts); });
}
if (document.readyState === 'loading')
    document.addEventListener('DOMContentLoaded', boot);
else
    boot();

})();
