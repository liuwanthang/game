// Bí Cảnh Thử Thách: map ẩn, quái và boss sinh theo cấp người chơi.
// 3 đợt quái rồi 1 boss trong 5 phút. Thắng nhận rương phần thưởng có đồ Huyền thoại.

const RIFT_COOLDOWN_MIN = 15;
const RIFT_TIME = 300;
const RIFT_WAVES = 3;
const RIFT_MIN_LEVEL = 20;

interface RiftDiff { name: string; lvlAdd: number; hp: number; atk: number; exp: number; legend: number; wings: number; desc: string; }
const RIFT_DIFFS: RiftDiff[] = [
  { name: 'Thường', lvlAdd: 0, hp: 1.2, atk: 1, exp: 1.2, legend: 0.2, wings: 0.08, desc: 'Quái ngang cấp bạn' },
  { name: 'Khó', lvlAdd: 5, hp: 1.8, atk: 1.35, exp: 1.5, legend: 0.45, wings: 0.15, desc: 'Quái hơn bạn 5 cấp, máu và công cao hơn' },
  { name: 'Địa ngục', lvlAdd: 15, hp: 3, atk: 1.9, exp: 2, legend: 0.85, wings: 0.3, desc: 'Quái hơn bạn 15 cấp, boss rất mạnh, cần tự né đòn' },
];

interface RiftState {
  diff: number; lvl: number; wave: number; timeLeft: number; phase: 'wave' | 'boss' | 'done' | 'fail';
  nextAt: number; endAt: number; tpl: MapDef;
}
let rift: RiftState | null = null;
let riftReadyNotified = true;

function riftTemplateMap(L: number): MapDef {
  const hunt = MAPS.filter((m) => !m.safe && !m.hidden && m.mons.length);
  return hunt.find((m) => L >= m.min && L <= m.max) || (L < hunt[0].min ? hunt[0] : hunt[hunt.length - 1]);
}
function riftWaitSec(p: Player): number { return Math.max(0, Math.ceil(((p.riftReadyAt || 0) - Date.now()) / 1000)); }

/** Lý do không vào được, hoặc null nếu vào được. */
function riftBlock(diff: number): string | null {
  const p = G.player, clears = p.riftClears || [0, 0, 0];
  if (p.level < RIFT_MIN_LEVEL) return `Cần cấp ${RIFT_MIN_LEVEL}`;
  if (diff > 0 && !(clears[diff - 1] > 0)) return `Cần qua ${RIFT_DIFFS[diff - 1].name} trước`;
  if (riftWaitSec(p) > 0 && countStack('rift_key') < 1) return 'Đang hồi';
  return null;
}

function enterRift(diff: number) {
  const p = G.player, why = riftBlock(diff);
  if (why) { toast(why, 'bad'); return; }
  if (riftWaitSec(p) > 0) { takeStack('rift_key', 1); toast('Đã dùng 1 Chìa khóa Bí Cảnh'); }
  else p.riftReadyAt = Date.now() + RIFT_COOLDOWN_MIN * 60000;
  riftReadyNotified = false;
  if (G.auto.on) setAuto(false);
  closePanel();
  const L = clamp(p.level + RIFT_DIFFS[diff].lvlAdd, 1, MAX_LEVEL);
  rift = null;
  enterMap('rift');
  rift = { diff, lvl: L, wave: 0, timeLeft: RIFT_TIME, phase: 'wave', nextAt: G.time + 2, endAt: 0, tpl: riftTemplateMap(L) };
  p.hp = D().maxHp; p.mp = D().maxMp;
  toast(`Bí Cảnh ${RIFT_DIFFS[diff].name}: hạ ${RIFT_WAVES} đợt quái và boss trong 5 phút`, 'gold');
  saveSoon();
}

function riftMon(def: MonDef, L: number, x: number, y: number, elite: boolean, boss: boolean): Mon {
  const r = rift, k = RIFT_DIFFS[r.diff];
  const m = newMon({ ...def, lvl: L }, x, y, elite, boss);
  m.maxHp = Math.round(m.maxHp * k.hp * (boss ? 1.2 : 1)); m.hp = m.maxHp;
  m.atk = Math.round((boss ? monAtk(L) * 1.25 : m.atk) * k.atk);
  m.once = true; m.rift = true; m.state = 'chase'; m.aggro = true;
  return m;
}

function spawnWave(n: number) {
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
  const def: MonDef = { ...base, id: 'riftboss', name: 'Chúa Tể Bí Cảnh', c2: '#d08aff', size: base.size + 4 };
  const b = riftMon(def, Math.min(MAX_LEVEL, r.lvl + 2), c, c - 140, false, true);
  b.skillCd = 4;
  G.mons.push(b);
  G.fx.push({ kind: 'levelup', x: c, y: c - 140, t: 0, life: 1.2, color: '#d08aff' });
  toast('Chúa Tể Bí Cảnh xuất hiện!', 'bad');
}

/** Boss gọi thêm quái khi còn dưới nửa máu. */
function riftSummon(b: Mon) {
  const r = rift;
  if (!r) return;
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU;
    G.mons.push(riftMon(pick(r.tpl.mons), r.lvl, b.x + Math.cos(a) * 90, b.y + Math.sin(a) * 70, i === 0, false));
  }
  toast('Boss gọi thêm quái!', 'bad');
}

function updateRift(dt: number) {
  const p = G.player;
  if (!riftReadyNotified && riftWaitSec(p) === 0) { riftReadyNotified = true; toast('Bí Cảnh đã mở lại, vào qua Bản đồ hoặc Cổng dịch chuyển', 'gold'); }
  const r = rift;
  if (!r || G.map.def.id !== 'rift') return;
  if (r.phase === 'done') {
    if (G.time >= r.endAt) { toast('Đã rời Bí Cảnh'); enterMap('town'); }
    return;
  }
  if (r.phase === 'fail') return;
  r.timeLeft -= dt;
  if (r.timeLeft <= 0) { riftFail('Hết giờ'); return; }
  const alive = G.mons.some((m) => m.state !== 'dead');
  if (r.phase === 'wave' && !alive) {
    if (r.nextAt === 0) r.nextAt = G.time + 1.5;
    else if (G.time >= r.nextAt) {
      r.nextAt = 0;
      if (r.wave < RIFT_WAVES) { r.wave++; spawnWave(r.wave); }
      else { r.phase = 'boss'; spawnRiftBoss(); }
    }
  }
}

function makeLegendary(L: number): Item {
  const p = G.player;
  const slot: Slot = chance(0.35) ? 'weapon' : pick([...ARMOR_SLOTS, 'amulet', 'ring'] as Slot[]);
  return makeEquip(slot, L + randInt(0, 3), 4, p.cls);
}

function riftWin(b: Mon) {
  const r = rift, p = G.player, k = RIFT_DIFFS[r.diff];
  r.phase = 'done'; r.endAt = G.time + 45;
  p.riftClears = p.riftClears || [0, 0, 0];
  p.riftClears[r.diff] = (p.riftClears[r.diff] || 0) + 1;
  const items: Item[] = [];
  if (chance(k.legend)) items.push(makeLegendary(r.lvl));
  else { const it = randomEquip(r.lvl, true, 4); it.rarity = 2; it.opts = rollOpts(it.slot, 2); items.push(it); }
  for (let i = 0; i < 2; i++) { const it = randomEquip(r.lvl, true, 4); if (it.rarity < 1) { it.rarity = 1; it.opts = rollOpts(it.slot, 1); } items.push(it); }
  if (chance(k.wings)) items.push(makeEquip('wings', r.lvl, 2));
  for (let i = randInt(3, 5); i > 0; i--) items.push(makeStack(stoneForLevel(r.lvl)));
  if (r.diff === 2) items.push(makeStack('st_bao'));
  if (chance(0.2 + r.diff * 0.15)) items.push(makeStack('rift_key'));
  const gold = Math.round((2 + r.lvl * 2) * 40 * (1 + r.diff));
  const drops: Drop[] = [{ id: G.nextId++, x: b.x, y: b.y, gold, t: 0 }];
  for (const it of items) drops.push({ id: G.nextId++, x: b.x, y: b.y, item: it, t: 0 });
  drops.forEach((d, i) => { const a = (i / drops.length) * TAU; d.x += Math.cos(a) * 46; d.y += Math.sin(a) * 34; G.drops.push(d); });
  const exp = Math.floor(monExp(r.lvl) * 8 * k.exp);
  addText(p.x, p.y - 70, `+${fmt(exp)} EXP`, '#d08aff', 16);
  gainExp(exp);
  G.fx.push({ kind: 'levelup', x: b.x, y: b.y, t: 0, life: 1.5, color: '#ff8a2a' });
  toast(`Hoàn thành Bí Cảnh ${k.name}! Nhặt phần thưởng, tự rời sau 45 giây`, 'gold');
  saveSoon();
}

function riftFail(reason: string) {
  const r = rift;
  if (!r || r.phase === 'done' || r.phase === 'fail') return;
  r.phase = 'fail';
  toast(`Bí Cảnh thất bại: ${reason}`, 'bad');
  if (G.auto.on) setAuto(false);
  setTimeout(() => { if (G.map && G.map.def.id === 'rift' && G.player && !G.player.dead) enterMap('town'); }, 1500);
}

/** Gọi khi rời map Bí Cảnh bằng bất kỳ cách nào. */
function onLeaveRift() {
  if (rift && (rift.phase === 'wave' || rift.phase === 'boss')) toast('Bí Cảnh thất bại', 'bad');
  rift = null;
}

function leaveRiftAsk() {
  if (!rift || rift.phase === 'done' || rift.phase === 'fail') { enterMap('town'); return; }
  confirmModal('Rời Bí Cảnh?', 'Bí Cảnh chưa xong, rời bây giờ tính là thất bại và vẫn mất lượt.', 'Rời', () => enterMap('town'));
}

/** Hai dòng thông tin Bí Cảnh cho HUD, hoặc null khi không ở trong Bí Cảnh. */
function riftHudLines(): [string, string, boolean] | null {
  const r = rift;
  if (!r || G.map.def.id !== 'rift') return null;
  const t = Math.max(0, Math.ceil(r.timeLeft)), mm = Math.floor(t / 60), ss = String(t % 60).padStart(2, '0');
  const head = `Bí Cảnh ${RIFT_DIFFS[r.diff].name}`;
  if (r.phase === 'done') return [`${head} · Hoàn thành`, `Nhặt thưởng, tự rời sau ${Math.max(0, Math.ceil(r.endAt - G.time))} giây`, false];
  if (r.phase === 'fail') return [`${head} · Thất bại`, '', false];
  const left = G.mons.filter((m) => m.state !== 'dead').length;
  return [`${head} · ${mm}:${ss}`, r.phase === 'boss' ? 'Đánh boss' : `Đợt ${Math.max(1, r.wave)}/${RIFT_WAVES} · còn ${left} quái`, t < 60];
}

function riftPanelHtml(): string {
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
