// Mô phỏng: bot tự chơi Thợ Mỏ Đào Sâu từ đầu tới khi hạ trùm cuối, đo thời gian và đường cong độ khó.
// Chạy trong thư mục game: node tools/sim.js . [seed]   (bot tự chơi, in mốc thời gian và độ khó)
const fs = require('fs'), path = require('path'), vm = require('vm');
const dir = process.argv[2] || path.join(__dirname, '../tho-mo-dao-sau');
const seed = +(process.argv[3] || 12345);
const QUIET = process.env.QUIET;
global.window = undefined;
for (const f of ['data.js', 'world.js', 'logic.js', 'bosses.js']) vm.runInThisContext(fs.readFileSync(path.join(dir, 'js', f), 'utf8'), { filename: f });
const TM = globalThis.TM;
const { T, BAL, UPGRADES, ITEMS } = TM; const TM_NEED = BAL.DIG_REQ;

let save = TM.newSave(seed);
let g = new TM.Game(save);
// kiểm tra số rương, quái
const chestCount = g.world.chests.length;
console.log('Rương:', chestCount, 'Điểm quái:', g.world.spawns.length, 'theo tầng:', [0,1,2,3,4].map(l => g.world.spawns.filter(s => s.layer === l).length).join(','));
const oreCount = {}; for (let i = 0; i < g.world.tiles.length; i++) { const t = g.world.tiles[i]; if (t >= T.ORE && t < T.ORE + 20) oreCount[t - T.ORE] = (oreCount[t - T.ORE] || 0) + 1; }
console.log('Quặng mỗi loại:', JSON.stringify(oreCount));

const DT = 1 / 30;
const log = [];
const lifts = { fuel: 0, hp: 0, home: 0, fly: 0 };
let blocked = new Set();
let stuckT = 0, lastPos = { x: 0, y: 0 }, lastBossLog = -1;
let bossStartT = {}, maxTime = 6 * 3600;
let hurtLog = [];
let lastDepthMark = 0;
const NEED = TM_NEED;

function shop() {
  const s = g.save;
  // cần mũi khoan cho tầng kế?
  const nextL = Math.min(4, s.bosses);
  const needDrill = NEED[TM.LAYER_HARD[nextL]];
  let bought = true;
  while (bought) {
    bought = false;
    if (g.drillLvl() < needDrill) { const c = g.upgradeCost('drill'); if (c != null && s.coins >= c) { g.buyUpgrade('drill'); bought = true; continue; } else break; }
    // nóng: cần quạt mát cho độ sâu của tầng hiện tại
    const deepest = (nextL + 1) * 200;
    const tempNeed = BAL.TEMP_BASE + deepest * BAL.TEMP_PER_M - 12;
    if (g.upVal('cooler') < tempNeed) { const c = g.upgradeCost('cooler'); if (c != null && s.coins >= c) { g.buyUpgrade('cooler'); bought = true; continue; } }
    // rẻ nhất
    let best = null;
    for (const u of UPGRADES) { const c = g.upgradeCost(u.key); if (c != null && (!best || c < best.c)) best = { k: u.key, c }; }
    if (best && s.coins >= best.c) { g.buyUpgrade(best.k); bought = true; }
  }
  for (const [k, n] of [['repair', 2], ['bomb', 3], ['fuelcan', 1]]) while (s.items[k] < n && s.coins > ITEMS.find(i => i.key === k).price * 6) g.buyItem(k);
}

function setIn(l, r, u, d) { g.input.l = l; g.input.r = r; g.input.u = u; g.input.d = d; }

function findTarget() {
  const p = g.p, w = g.world, cx = Math.floor(p.x), cy = Math.floor(p.y);
  let best = null;
  for (let dy = 0; dy <= 90; dy++) for (let dx = -30; dx <= 30; dx++) {
    const x = cx + dx, y = cy + dy, t = w.get(x, y);
    const ore = (t >= T.ORE && t < T.ORE + 20) || (t >= T.NUG && t < T.NUG + 20) || t === T.CHEST;
    if (!ore || blocked.has(x + ',' + y)) continue;
    if (NEED[TM.LAYER_HARD[g.world.layerOf(y)]] > g.drillLvl()) continue; // tầng chưa đào được
    let lava = false; for (let yy = cy; yy <= y; yy++) if (w.get(x, yy) === T.LAVA || w.get(cx, yy) === T.LAVA) lava = true;
    if (lava) continue; // bot tránh vũng dung nham
    if (w.hardness(t, y) !== Infinity && NEED[w.hardness(t, y)] > g.drillLvl()) continue;
    const v = (t === T.CHEST ? 999 : TM.MINERALS[(t % 20)].value);
    const score = v / (Math.abs(dx) + dy * 1.3 + 1);
    if (!best || score > best.s) best = { x, y, s: score };
  }
  return best;
}

let target = null, retarget = 0;
function botStep() {
  const p = g.p, s = g.save;
  if (p.state === 'town') {
    shop();
    let k = Math.min(s.bosses, 4);
    while (k > 0 && NEED[TM.LAYER_HARD[k]] > g.drillLvl()) k--;
    if (k > 0) { g.descend(k); return setIn(0, 0, 0, 0); }
    return setIn(0, 0, 0, 1);
  }
  if (p.state !== 'play') return setIn(0, 0, 0, 0);
  // bị kẹt
  if (Math.hypot(p.x - lastPos.x, p.y - lastPos.y) < 0.05 && !p.dig) stuckT += DT; else stuckT = 0;
  lastPos = { x: p.x, y: p.y };
  const b = g.boss;
  if (b) {
    if (p.hp < g.maxHp() * 0.45 && s.items.repair) g.useItem('repair');
    if (p.hp < g.maxHp() * 0.2) { g.goHome(); return; }
    const dx = b.x - p.x, dy = b.y - p.y;
    if (s.items.bomb && Math.abs(dx) < 1.6 && Math.abs(dy) < 1.5 && Math.random() < 0.05 && !b.danger) g.useItem('bomb');
    if (b.danger || b.under) { // né
      return setIn(dx > 0 ? 1 : 0, dx < 0 ? 1 : 0, dy < -1 ? 0 : (Math.random() < 0.3 ? 1 : 0), 0);
    }
    const up = dy < -0.8 ? 1 : 0;
    return setIn(dx < 0 ? 1 : 0, dx > 0 ? 1 : 0, up, 0);
  }
  if (p.fuel < g.maxFuel() * 0.12 && s.items.fuelcan) g.useItem('fuelcan');
  if (p.fuel < g.maxFuel() * 0.08 || g.cargo.length >= g.cargoMax() || p.hp < g.maxHp() * 0.25 || stuckT > 4) { g.goHome(); stuckT = 0; blocked.clear(); return; }
  if (p.dig) return;
  retarget -= DT;
  if (!target || retarget <= 0) { target = findTarget(); retarget = 6; }
  const cx = Math.floor(p.x), cy = Math.floor(p.y);
  let goX = 0, goD = 0;
  if (target) {
    const t = g.world.get(target.x, target.y);
    if (!((t >= T.ORE && t < T.ORE + 40) || t === T.CHEST) || target.y < cy) { target = null; retarget = 0; return; }
    if (target.y > cy) { if (target.x !== cx && Math.abs(p.x - (target.x + 0.5)) > 0.2) goX = Math.sign(target.x + 0.5 - p.x); else goD = 1; }
    else goX = Math.sign(target.x + 0.5 - p.x);
  } else {
    // đào xuống, nếu dưới là phong ấn thì đi ngang
    const below = g.world.get(cx, cy + 1);
    const h = g.world.hardness(below, cy + 1);
    if (h === Infinity || NEED[h] > g.drillLvl()) {
      // đá dưới quá cứng: đào ngang tìm quặng thay vì về nhà
      goX = (Math.floor(g.time / 20) % 2 ? 1 : -1);
      const side = g.world.get(cx + goX, cy), hs = g.world.hardness(side, cy);
      if (hs !== Infinity && NEED[hs] > g.drillLvl()) goX = -goX;
    } else goD = 1;
    if (Math.abs(p.x - (cx + 0.5)) > 0.25 && goD) { goX = Math.sign(cx + 0.5 - p.x); goD = 0; }
  }
  if (p.hardBump > 1.1 && target) { blocked.add(target.x + ',' + target.y); target = null; }
  setIn(goX < 0 ? 1 : 0, goX > 0 ? 1 : 0, 0, goD);
}

let t = 0, lastMin = -1;
while (t < maxTime && g.save.bosses < 5) {
  botStep();
  g.update(DT);
  for (const e of g.events) {
    if (e.type === 'lift') lifts[e.reason]++;
    if (e.type === 'home' && e.reason === 'fly') lifts.fly++;
    if (e.type === 'bossStart' && bossStartT[e.l] == null) bossStartT[e.l] = t;
    if (e.type === 'bossDown') log.push(`  ${(t / 60).toFixed(1)} phút: hạ ${e.name} (đánh ${((t - bossStartT[e.l]) / 60).toFixed(1)} phút từ lần gặp đầu), xu=${g.save.coins}, nâng cấp=${JSON.stringify(g.save.up)}`);
    if (e.type === 'hurt') hurtLog.push([t, e.dmg]);
    if (e.type === 'goal' && !QUIET) log.push(`  ${(t / 60).toFixed(1)} phút: mục tiêu "${e.text}"`);
  }
  g.events.length = 0;
  t += DT;
  const m = Math.floor(t / 600);
  if (m !== lastMin) { lastMin = m; log.push(`[${m * 10} phút] sâu nhất=${g.save.stats.maxDepth}m xu=${g.save.coins} cấp=${g.totalUpgrades()} bán=${g.save.stats.sold} trùm=${g.save.bosses} về: ${JSON.stringify(lifts)}`); }
  if (g.save.stats.maxDepth >= lastDepthMark + 100) { lastDepthMark += 100; log.push(`  ${(t / 60).toFixed(1)} phút: tới ${lastDepthMark} m`); }
}
console.log(log.join('\n'));
console.log('TỔNG:', (t / 60).toFixed(1), 'phút; trùm', g.save.bosses, 'loại khoáng', g.save.found.filter(n => n).length, 'rương', g.save.stats.chests, 'quái hạ', g.save.stats.kills);
// sát thương nhận theo mỗi 10 phút
const buckets = {}; for (const [tt, d] of hurtLog) { const k = Math.floor(tt / 600) * 10; buckets[k] = (buckets[k] || 0) + d; }
console.log('Máu mất (đòn) mỗi 10 phút:', JSON.stringify(buckets));
const saveStr = JSON.stringify(g.serialize());
console.log('Kích thước bản lưu:', saveStr.length, 'ký tự');
// thử tải lại
const g2 = new TM.Game(JSON.parse(saveStr));
console.log('Tải lại OK, trùm =', g2.save.bosses, 'ô khớp:', g2.world.serialize() === g.world.serialize());
