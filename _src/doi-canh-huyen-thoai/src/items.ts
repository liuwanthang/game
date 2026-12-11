// Sinh đồ, túi đồ, mặc/tháo, bán, nâng cấp.

const BAG_SIZE = 48;

function weaponTypeOf(cls: string): string { return CLASSES[cls as ClassId].weapon; }

function rollRarity(ilvl: number, boss: boolean): number {
  const r = Math.random();
  const setOk = ilvl >= 130 || boss;
  if (setOk && r < 0.005 * (boss ? 6 : 1)) return 3;
  if (r < 0.05 * (boss ? 4 : 1)) return 2;
  if (r < 0.2 * (boss ? 2 : 1)) return 1;
  return 0;
}

function rollOpts(slot: Slot, rarity: number): string[] {
  const [lo, hi] = RARITY[rarity].opts;
  const n = randInt(lo, hi);
  const kindOk = (k: string) => {
    const kind = OPTIONS[k].kind;
    if (slot === 'weapon' || slot === 'gloves') return kind !== 'def';
    if (slot === 'amulet' || slot === 'ring' || slot === 'wings') return true;
    return kind !== 'atk';
  };
  const pool = Object.keys(OPTIONS).filter((k) => !OPTIONS[k].legend && kindOk(k));
  const out: string[] = [];
  if (rarity === 4) out.push(pick(Object.keys(OPTIONS).filter((k) => OPTIONS[k].legend)));
  while (out.length < n + (rarity === 4 ? 1 : 0) && pool.length) out.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  return out;
}

function makeEquip(slot: Slot, ilvl: number, rarity: number, cls?: string): Item {
  ilvl = clamp(Math.round(ilvl), 1, MAX_LEVEL);
  return {
    uid: uid(), kind: 'equip', slot, cls: slot === 'weapon' ? cls : undefined, tier: tierOf(ilvl), ilvl,
    plus: 0, rarity, opts: rollOpts(slot, rarity),
  };
}
function makeStack(sid: string, qty = 1): Item { return { uid: uid(), kind: 'stack', sid, qty }; }

/** Sinh 1 món đồ rơi từ quái cấp L. */
function randomEquip(L: number, boss: boolean, mapIndex: number): Item {
  const ilvl = Math.max(1, L + randInt(-3, 4));
  let rarity = rollRarity(ilvl, boss);
  const r = Math.random();
  let slot: Slot;
  if (boss && mapIndex >= 3 && r < 0.12) slot = 'wings';
  else if (r < 0.3) slot = 'weapon';
  else if (r < 0.86) slot = pick(ARMOR_SLOTS);
  else slot = chance(0.5) ? 'amulet' : 'ring';
  let cls: string;
  if (slot === 'weapon') {
    const p = G.player;
    cls = p && chance(0.6) ? p.cls : pick(['warrior', 'wizard', 'archer', 'gladiator']);
  }
  if (slot === 'wings' && rarity === 0) rarity = 1;
  return makeEquip(slot, ilvl, rarity, cls);
}

function itemName(it: Item): string {
  if (it.kind === 'stack') return STACKS[it.sid].name;
  let base: string;
  if (it.slot === 'weapon') base = WEAPON_NAMES[weaponTypeOf(it.cls)][it.tier];
  else if (it.slot === 'wings') base = WING_NAMES[it.tier];
  else base = `${SLOT_NAMES[it.slot]} ${TIER_NAMES[it.tier]}`;
  return base;
}
function itemLabelHtml(it: Item): string {
  if (it.kind === 'stack') {
    const d = STACKS[it.sid];
    return `<span class="${d.cls}">${escapeHtml(d.name)}</span> <span class="q">×${it.qty}</span>`;
  }
  const plus = it.plus ? ` <span class="plus">+${it.plus}</span>` : '';
  return `<span class="r${it.rarity}">${escapeHtml(itemName(it))}</span>${plus}`;
}
function reqLevel(it: Item): number { return it.kind === 'equip' ? Math.max(1, Math.floor(it.ilvl * 0.75)) : 1; }
function canEquip(p: Player, it: Item): string | null {
  if (it.kind !== 'equip') return 'Không mặc được';
  if (p.level < reqLevel(it)) return `Cần cấp ${reqLevel(it)}`;
  if (it.slot === 'weapon' && it.cls !== p.cls) return `Chỉ dành cho ${CLASSES[it.cls as ClassId].name}`;
  return null;
}
function sellPrice(it: Item): number {
  if (it.kind === 'stack') return STACKS[it.sid].sell * it.qty;
  return Math.floor((10 + it.ilvl * 8) * RARITY[it.rarity].price * (1 + (it.plus || 0) * 0.3));
}

function itemStatLines(it: Item): string[] {
  if (it.kind === 'stack') return [STACKS[it.sid].desc];
  const lines: string[] = [];
  const a = itemAtk(it), d = itemDef(it), h = itemHp(it), m = itemMp(it), w = wingDmgPct(it);
  if (a) lines.push(`Công: ${fmt(a)}`);
  if (d) lines.push(`Phòng thủ: ${fmt(d)}`);
  if (h) lines.push(`Máu: +${fmt(h)}`);
  if (m) lines.push(`Mana: +${fmt(m)}`);
  if (w) lines.push(`Sát thương: +${Math.round(w * 100)}%`);
  for (const o of it.opts || []) lines.push(`<span class="${OPTIONS[o].legend ? 'legend' : 'good'}">${OPTIONS[o].name}</span>`);
  if (it.rarity === 3) lines.push('<span class="goldc">Bộ: 3 món +10% sát thương, 5 món +15% máu</span>');
  return lines;
}

// ---------- Túi đồ ----------
function bagFull(p: Player): boolean { return p.bag.length >= BAG_SIZE; }
function addToBag(it: Item): boolean {
  const p = G.player;
  if (it.kind === 'stack') {
    const ex = p.bag.find((b) => b.kind === 'stack' && b.sid === it.sid);
    if (ex) { ex.qty += it.qty; return true; }
  }
  if (bagFull(p)) return false;
  p.bag.push(it);
  return true;
}
function countStack(sid: string): number {
  const ex = G.player.bag.find((b) => b.kind === 'stack' && b.sid === sid);
  return ex ? ex.qty : 0;
}
function takeStack(sid: string, n: number): boolean {
  const p = G.player;
  const ex = p.bag.find((b) => b.kind === 'stack' && b.sid === sid);
  if (!ex || ex.qty < n) return false;
  ex.qty -= n;
  if (ex.qty <= 0) p.bag.splice(p.bag.indexOf(ex), 1);
  return true;
}
function removeFromBag(it: Item) {
  const p = G.player;
  const i = p.bag.indexOf(it);
  if (i >= 0) p.bag.splice(i, 1);
}

function equipItem(it: Item): string | null {
  const p = G.player;
  const why = canEquip(p, it);
  if (why) return why;
  removeFromBag(it);
  const old = p.equip[it.slot];
  p.equip[it.slot] = it;
  if (old) p.bag.push(old);
  afterEquipChange();
  return null;
}
function unequip(slot: Slot): string | null {
  const p = G.player;
  const it = p.equip[slot];
  if (!it) return null;
  if (bagFull(p)) return 'Túi đầy';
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

/** Nhóm sắp xếp: 0 mạnh hơn và mặc được ngay, 1 mạnh hơn nhưng chưa đủ cấp, 2 đồ khác, 3 vật phẩm xếp chồng. */
function bagGroup(it: Item): number {
  if (it.kind === 'stack') return 3;
  const g = itemGain(it);
  if (g !== null && g > 0.002) return reqLevel(it) <= G.player.level ? 0 : 1;
  return 2;
}
/** Sắp xếp túi: đồ giúp nhân vật mạnh lên nhiều nhất đứng đầu. */
function sortBag() {
  const p = G.player;
  const stackOrder = ['hp', 'mp', 'rift_key', 'st_cuong', 'st_linh', 'st_hon', 'st_bao'];
  p.bag.sort((a, b) => {
    const ga = bagGroup(a), gb = bagGroup(b);
    if (ga !== gb) return ga - gb;
    if (ga === 3) return stackOrder.indexOf(a.sid) - stackOrder.indexOf(b.sid);
    const xa = itemGain(a), xb = itemGain(b);
    if (xa === null || xb === null) return (xa === null ? 1 : 0) - (xb === null ? 1 : 0) || b.rarity - a.rarity;
    return xb - xa || b.rarity - a.rarity;
  });
}
/** Món mạnh nhất cho mỗi ô trong túi (chỉ tính đồ mặc được ngay). */
function bestPerSlot(): Map<string, string> {
  const p = G.player, best = new Map<string, { uid: string; g: number }>();
  for (const it of p.bag) {
    if (it.kind !== 'equip' || reqLevel(it) > p.level) continue;
    const g = itemGain(it);
    if (g === null || g <= 0.002) continue;
    const cur = best.get(it.slot);
    if (!cur || g > cur.g) best.set(it.slot, { uid: it.uid, g });
  }
  return new Map([...best].map(([k, v]) => [k, v.uid]));
}
/** Mặc món mạnh nhất cho từng ô. Trả về số món đã thay. */
function equipBest(): number {
  let n = 0;
  for (let round = 0; round < SLOTS.length; round++) {
    const best = bestPerSlot();
    if (!best.size) break;
    const [, uid] = [...best][0];
    const it = G.player.bag.find((x) => x.uid === uid);
    if (!it || equipItem(it)) break;
    n++;
  }
  return n;
}
/** Món nên giữ cho mỗi ô: món trong túi tăng sức mạnh nhiều nhất (mặc được ngay hoặc trong 10 cấp tới). */
function keepUids(): Set<string> {
  const best = new Map<string, { uid: string; g: number }>();
  for (const it of G.player.bag) {
    if (it.kind !== 'equip' || !isUpgrade(it)) continue;
    const g = itemGain(it), cur = best.get(it.slot);
    if (!cur || g > cur.g) best.set(it.slot, { uid: it.uid, g });
  }
  return new Set([...best.values()].map((v) => v.uid));
}
/** Đồ Thường được bán khi bán nhanh hoặc auto bán: chỉ giữ lại món mạnh nhất cho mỗi ô nếu nó mạnh hơn đồ đang mặc. */
function sellableNormal(it: Item, keep: Set<string> = keepUids()): boolean { return it.kind === 'equip' && it.rarity === 0 && !keep.has(it.uid); }

// ---------- Nâng cấp ----------
interface UpgradeResult { ok: boolean; msg: string; }
function tryUpgrade(it: Item): UpgradeResult {
  const rule = upgradeRule(it.plus || 0);
  if (!rule) return { ok: false, msg: 'Đồ đã đạt +15' };
  for (const s of rule.stones) if (countStack(s) < 1) return { ok: false, msg: `Thiếu ${STACKS[s].name}` };
  for (const s of rule.stones) takeStack(s, 1);
  const before = it.plus || 0;
  if (Math.random() < rule.rate) {
    it.plus = before + 1;
    afterEquipChange();
    return { ok: true, msg: `Thành công! ${itemName(it)} +${it.plus}` };
  }
  if (rule.fail === 'minus1') it.plus = Math.max(0, before - 1);
  else if (rule.fail === 'to7') it.plus = 7;
  afterEquipChange();
  const tail = it.plus === before ? 'giữ nguyên cấp' : `tụt về +${it.plus}`;
  return { ok: false, msg: `Thất bại, ${tail}` };
}
