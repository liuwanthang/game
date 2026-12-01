// Mô phỏng cả chiến dịch: cả hai phe do AI điều khiển (AI phe ta = nút Auto).
// Mục đích: bắt lỗi runtime và xem đường cong độ khó.
import { load } from './load.mjs';
const BP = load();
const E = BP.Engine, CB = BP.CB;
let seed = Number(process.argv[2] || 1);
E.rand = () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const TRIES = Number(process.argv[3] || 6);

const save = { gens: {} };
function bestGear(gid, ch) {
  const g = BP.GENERALS[gid], wpn = BP.CLASSES[g.cls].wpn;
  const pick = (type, f) => Object.entries(BP.ITEMS).filter(([k, it]) => it.type === type && it.tier > 0 && it.tier <= ch && f(it))
    .sort((a, b) => b[1].price - a[1].price)[0]?.[0];
  return { w: pick('w', it => it.wpn === wpn), a: pick('a', () => true), x: ch >= 3 ? pick('x', it => !it.s.mov) : undefined };
}
function runBattle(b, roster) {
  const s = E.createBattle(b, roster);
  let guard = 0;
  while (!s.over && guard++ < 80) {
    // phe ta
    let th = E.threatMap(s, 'me');
    for (const u of E.actOrder(s, 'me')) { if (s.over) break; const p = E.plan(s, u, { threat: th }); E.execPlan(s, u, p); }
    if (s.over) break;
    E.toFoePhase(s);
    for (const u of E.actOrder(s, 'foe')) { if (s.over) break; const p = E.plan(s, u); E.execPlan(s, u, p); }
    if (s.over) break;
    E.toNextTurn(s);
  }
  return s;
}
const rows = [];
for (const b of BP.STORY_BATTLES) {
  // gia nhập
  const lvs = Object.values(save.gens).map(r => r.lv);
  const avg = lvs.length ? lvs.reduce((a, c) => a + c, 0) / lvs.length : 1;
  for (const [gid, g] of Object.entries(BP.GENERALS)) if (g.join <= b.idx && !save.gens[gid]) save.gens[gid] = { lv: Math.max(1, Math.round(avg) - 1), exp: 0, eq: {} };
  const tier = Math.min(4, b.ch);
  for (const gid in save.gens) { const r = save.gens[gid]; const bg = bestGear(gid, tier); r.eq = { ...bg, ...(r.legend ? { [BP.ITEMS[r.legend].type]: r.legend } : {}) }; }
  // chọn đội: Lưu Bị + cấp cao nhất
  const ids = Object.keys(save.gens).sort((a, c) => (BP.GENERALS[c].lord ? 1 : 0) - (BP.GENERALS[a].lord ? 1 : 0) || save.gens[c].lv - save.gens[a].lv);
  const team = ids.slice(0, b.deploy).map(gid => ({ gid, rec: save.gens[gid] }));
  let wins = 0, turns = [], lastWin = null, last;
  for (let t = 0; t < TRIES; t++) {
    const s = runBattle(b, team.map(r => ({ gid: r.gid, rec: { ...r.rec } })));
    last = s;
    if (s.over === 'win') { wins++; turns.push(s.turn); if (!lastWin) lastWin = s; }
  }
  const use = lastWin || last;
  // áp dụng exp
  let tot = 0, n = 0;
  for (const u of use.units) if (u.gid) { save.gens[u.gid].lv = u.lv; save.gens[u.gid].exp = u.exp; tot += u.expGain; n++; }
  const benchExp = Math.round((tot / Math.max(1, n)) * CB.BENCH_EXP);
  for (const gid in save.gens) if (!use.units.some(u => u.gid === gid)) { const r = save.gens[gid]; r.exp += benchExp; while (r.exp >= 100) { r.exp -= 100; r.lv++; } }
  // phần thưởng huyền thoại
  for (const it of b.reward || []) {
    const owner = Object.keys(BP.GENERALS).find(g => BP.GENERALS[g].legend === it);
    if (owner && save.gens[owner]) save.gens[owner].legend = it;
  }
  const foes = use.units.filter(u => u.side === 'foe');
  const avgFoeLv = foes.reduce((a, u) => a + u.lv, 0) / foes.length;
  const pl = team.map(r => save.gens[r.gid].lv);
  rows.push(`${b.id.padEnd(4)} ${b.name.padEnd(22)} thắng ${wins}/${TRIES}  lượt ${turns.length ? (turns.reduce((a, c) => a + c, 0) / turns.length).toFixed(1) : '-'} (par ${b.par}) ` +
    `cấp ta ${Math.min(...pl)}–${Math.max(...pl)}  cấp địch ~${avgFoeLv.toFixed(0)}  mất ${use.lost}  ${use.over}`);
  console.log(rows.at(-1));
}
