const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Set, Map, JSON, Object, Array, String, Number, setTimeout: () => 0 };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['balance', 'data', 'core', 'maps', 'field', 'duel']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
const TQ = ctx.TQ; TQ.load();
const PLAYER = { react: 0.3, block: 0.35, skill: 0.4, aggr: 0.7, combo: 3 };
function rate(bi, power, N) {
  let w = 0; const B = TQ.BATTLES[bi];
  for (let k = 0; k < N; k++) {
    const id = ['quanvu', 'luubi', 'truongphi', 'trieuvan'][k % 4]; const p = TQ.S.heroes[id]; p.lv = B.lv; p.wpn = TQ.CB.REF_GEAR(bi); TQ.S.armor = p.wpn;
    const h = TQ.HERO_BY_ID[id], st = TQ.heroStats(id), g = TQ.GENERALS[B.boss], gs = TQ.genStats(B.boss, bi, false, null, power);
    const D = TQ.Duel.create({ hero: { name: h.name, look: h.look, el: h.el, st, skills: TQ.equipped(id), ult: h.ult, ai: PLAYER }, foe: { name: g.name, look: g.look, el: 'fire', st: gs, skills: g.skills.concat([null, null, null]).slice(0, 4), ult: g.ult, ai: gs.ai }, bi });
    D.f[1].gid = B.boss; let t = 0; while (!D.done && t < 500) { TQ.Duel.update(D, 1 / 60); t += 1 / 60; } if (D.done && D.done.won) w++;
  }
  return w / N;
}
const target = +process.argv[2] || 0.55;
const out = [];
for (let bi = 0; bi < 15; bi++) {
  let lo = 0.3, hi = 3;
  for (let it = 0; it < 7; it++) { const m = (lo + hi) / 2; const r = rate(bi, m, 20); if (r > target) lo = m; else hi = m; }
  out.push(((lo + hi) / 2).toFixed(2)); console.log(bi + 1, TQ.BATTLES[bi].boss, out[bi]);
}
console.log(out.join(', '));
