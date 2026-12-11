// Tính chỉ số nhân vật từ điểm cộng, cấp độ, trang bị và buff.

interface Derived {
  atk: number; def: number; maxHp: number; maxMp: number; crit: number; lifesteal: number; aspd: number;
  dmgPct: number; dmgRed: number; goldPct: number; atkInterval: number; setCount: number;
  cdRed: number; regen: number; expPct: number;
}

function plusMul(it: Item): number { return 1 + 0.04 * (it.plus || 0); }
function itemAtk(it: Item): number {
  return it.slot === 'weapon' ? Math.round(weaponAtk(it.ilvl) * RARITY[it.rarity].mul * plusMul(it)) : 0;
}
function itemDef(it: Item): number {
  if (ARMOR_SLOTS.includes(it.slot)) return Math.round(armorDef(it.ilvl) * ARMOR_DEF_MUL[it.slot] * RARITY[it.rarity].mul * plusMul(it));
  if (it.slot === 'wings') return Math.round(armorDef(it.ilvl) * 1.2 * RARITY[it.rarity].mul * plusMul(it));
  if (it.slot === 'ring') return Math.round(armorDef(it.ilvl) * 0.5 * RARITY[it.rarity].mul * plusMul(it));
  return 0;
}
function itemHp(it: Item): number {
  return it.slot === 'amulet' ? Math.round((20 + it.ilvl * 4) * RARITY[it.rarity].mul * plusMul(it)) : 0;
}
function itemMp(it: Item): number {
  return it.slot === 'ring' ? Math.round((10 + it.ilvl * 1.5) * RARITY[it.rarity].mul * plusMul(it)) : 0;
}
function wingDmgPct(it: Item): number {
  return it.slot === 'wings' ? (12 + it.tier * 3 + (it.plus || 0)) / 100 : 0;
}

function computeStats(p: Player, noBuffs = false): Derived {
  const cls = CLASSES[p.cls];
  const s = p.stats;
  let atk = 0, def = s.agi / 3, hpAdd = 0, mpAdd = 0;
  let dmgPct = 0, lifesteal = 0, aspd = 0, crit = 0.05, hpPct = 0, defPct = 0, dmgRed = 0, goldPct = 0, mpPct = 0, setCount = 0;
  let cdRed = 0, regen = 0, expPct = 0;

  if (cls.main === 'str') atk += s.str / 4;
  else if (cls.main === 'agi') atk += s.agi / 4 + s.str / 8;
  else if (cls.main === 'ene') atk += s.ene / 4;
  else atk += (s.str + s.ene) / 5;

  for (const slot of SLOTS) {
    const it = p.equip[slot];
    if (!it) continue;
    atk += itemAtk(it);
    def += itemDef(it);
    hpAdd += itemHp(it);
    mpAdd += itemMp(it);
    dmgPct += wingDmgPct(it);
    if (it.rarity === 3) setCount++;
    for (const o of it.opts || []) {
      if (o === 'dmg_pct') dmgPct += 0.1;
      else if (o === 'lifesteal') lifesteal += 0.03;
      else if (o === 'aspd') aspd += 0.07;
      else if (o === 'crit') crit += 0.05;
      else if (o === 'hp_pct') hpPct += 0.06;
      else if (o === 'def_pct') defPct += 0.08;
      else if (o === 'dmg_red') dmgRed += 0.04;
      else if (o === 'gold_pct') goldPct += 0.2;
      else if (o === 'mp_pct') mpPct += 0.1;
      else if (o === 'leg_dmg') dmgPct += 0.15;
      else if (o === 'leg_cd') cdRed += 0.15;
      else if (o === 'leg_regen') regen += 0.01;
      else if (o === 'leg_exp') expPct += 0.15;
    }
  }
  if (setCount >= 3) dmgPct += 0.1;
  if (setCount >= 5) hpPct += 0.15;

  let maxHp = (60 + s.vit * 3 + p.level * 2) * cls.hpMul + hpAdd;
  let maxMp = 20 + s.ene * 2 + p.level + mpAdd;
  maxHp *= 1 + hpPct;
  maxMp *= 1 + mpPct;
  def *= 1 + defPct;

  const b = noBuffs ? {} : (p.buffs || {});
  const now = G.time;
  const lvlBonus = (id: string) => 1 + 0.01 * ((p.skills[id] || 1) - 1);
  if (b.roar > now) maxHp *= 1 + 0.2 * lvlBonus('roar');
  if (b.spirit > now) { atk *= 1 + 0.2 * lvlBonus('spirit'); def *= 1 + 0.2 * lvlBonus('spirit'); }
  if (b.shield > now) dmgRed += 0.3 * lvlBonus('manashield');

  const atkInterval = Math.max(0.28, 0.85 - s.agi * 0.0008) / (1 + aspd);
  return {
    atk: Math.max(1, Math.round(atk)), def: Math.round(def), maxHp: Math.round(maxHp), maxMp: Math.round(maxMp),
    crit: Math.min(0.6, crit), lifesteal, aspd, dmgPct, dmgRed: Math.min(0.75, dmgRed), goldPct, atkInterval, setCount,
    cdRed: Math.min(0.45, cdRed), regen, expPct,
  };
}

let derivedCache: Derived = null;
let derivedDirtyAt = -1;
/** Chỉ số hiện tại (tính lại tối đa 5 lần/giây). */
function D(): Derived {
  if (!derivedCache || G.time - derivedDirtyAt > 0.2) { derivedCache = computeStats(G.player); derivedDirtyAt = G.time; }
  return derivedCache;
}
function invalidateStats() { derivedDirtyAt = -1; derivedCache = null; }

function skillUnlocked(p: Player, id: string): boolean { return p.level >= SKILLS[id].unlock; }
function skillLevel(p: Player, id: string): number { return p.skills[id] || 0; }

function gainExp(amount: number) {
  const p = G.player;
  if (p.level >= MAX_LEVEL) return;
  p.exp += amount;
  let leveled = false;
  while (p.level < MAX_LEVEL && p.exp >= expToNext(p.level)) {
    p.exp -= expToNext(p.level);
    p.level++;
    p.free += CLASSES[p.cls].ppl;
    p.skillPts += 1;
    leveled = true;
    for (const id of CLASSES[p.cls].skills) {
      if (p.level === SKILLS[id].unlock && !p.skills[id]) { p.skills[id] = 1; toast(`Học được skill mới: ${SKILLS[id].name}`, 'good'); }
    }
  }
  if (p.level >= MAX_LEVEL) p.exp = 0;
  if (leveled) {
    invalidateStats();
    const d = D();
    p.hp = d.maxHp; p.mp = d.maxMp;
    toast(`Lên cấp ${p.level}! +${CLASSES[p.cls].ppl} điểm chỉ số, +1 điểm skill`, 'gold');
    G.fx.push({ kind: 'levelup', x: p.x, y: p.y, t: 0, life: 1.2, color: '#ffd84a' });
    addText(p.x, p.y - 50, 'LÊN CẤP!', '#ffd84a', 20);
    saveSoon();
  }
}

// ---------- So sánh đồ ----------
/** Điểm sức mạnh tổng hợp: kết hợp sát thương gây ra và lượng đòn chịu được trước quái cùng cấp. */
function powerScore(p: Player, d: Derived): number {
  const off = d.atk * (1 + d.dmgPct) * (1 + d.crit * 0.5) * (1 + d.aspd * 0.3) * (1 + d.cdRed * 0.5) * (1 + d.lifesteal * 1.5);
  const A = monAtk(p.level);
  const hit = Math.max(A * 0.12, A - d.def * 0.5) * (1 - d.dmgRed);
  const ehp = (d.maxHp / Math.max(1, hit)) * (1 + d.regen * 5);
  return Math.pow(off, 0.6) * Math.pow(ehp, 0.4);
}

let gainSig = '', gainBase = 0;
const gainCache = new Map<string, number | null>();
function equipSignature(p: Player): string {
  return p.level + '|' + p.stats.str + ',' + p.stats.agi + ',' + p.stats.vit + ',' + p.stats.ene + '|' +
    SLOTS.map((s) => p.equip[s] ? p.equip[s].uid + '+' + (p.equip[s].plus || 0) : '-').join(',');
}
/**
 * Mức tăng sức mạnh (tỉ lệ, 0.12 = mạnh hơn 12%) nếu thay món này vào ô tương ứng.
 * null: không dùng được (vũ khí của class khác) hoặc không phải đồ mặc.
 */
function itemGain(it: Item): number | null {
  const p = G.player;
  if (!p || it.kind !== 'equip') return null;
  if (it.slot === 'weapon' && it.cls !== p.cls) return null;
  const sig = equipSignature(p);
  if (sig !== gainSig) { gainSig = sig; gainCache.clear(); gainBase = powerScore(p, computeStats(p, true)); }
  const key = it.uid + '+' + (it.plus || 0);
  if (gainCache.has(key)) return gainCache.get(key);
  let g: number;
  if (p.equip[it.slot] && p.equip[it.slot].uid === it.uid) g = 0;
  else {
    const trial = Object.assign({}, p, { equip: Object.assign({}, p.equip, { [it.slot]: it }) }) as Player;
    g = powerScore(p, computeStats(trial, true)) / gainBase - 1;
  }
  gainCache.set(key, g);
  return g;
}
/** Đồ đáng giữ: mạnh hơn đồ đang mặc và mặc được ngay hoặc trong vòng 10 cấp tới. */
function isUpgrade(it: Item): boolean {
  const g = itemGain(it);
  return g !== null && g > 0.002 && reqLevel(it) <= G.player.level + 10;
}
