// Kiểm tra từng trận hình: dựng nhiều lần, đo thời gian auto hoàn thành
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Set, Map, JSON, Object, Array, String, Number, Uint8Array, Int32Array, setTimeout: () => 0 };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['balance', 'data', 'core', 'maps', 'field', 'duel']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
const TQ = ctx.TQ; TQ.load();
const list = process.argv[2] ? process.argv[2].split(',').map(Number) : [...Array(15).keys()];
const runs = +process.argv[3] || 3;
for (const bi of list) {
  const out = [];
  for (let k = 0; k < runs; k++) {
    const p = TQ.S.heroes.luubi; p.lv = TQ.BATTLES[bi].lv + 3; p.wpn = TQ.CB.REF_GEAR(bi) + 1; TQ.S.armor = p.wpn;
    const F = TQ.Field.create(bi, 'luubi', false); F.auto = true;
    const inp = { mx: 0, my: 0, a: false, b: false, g: false, s: [false, false, false, false], ult: false };
    let t = 0, stuck = 0, lp = { x: F.P.x, y: F.P.y }, lt = 0;
    while (t < 1200 && !F.result) {
      TQ.Field.update(F, 1 / 30, inp); t += 1 / 30;
      if (F.pendingDuel) { TQ.Field.duelDone(F, F.pendingDuel, true, false); }
      if (t - lt > 20) { if (Math.hypot(F.P.x - lp.x, F.P.y - lp.y) < 60 && !F.enemies.some(u => Math.hypot(u.x - F.P.x, u.y - F.P.y) < 300)) stuck++; lp = { x: F.P.x, y: F.P.y }; lt = t; }
    }
    out.push(`${(t / 60).toFixed(1)}p${F.result === 'win' ? '' : '!' + (F.result || 'chưa')}${stuck ? ' kẹt' + stuck : ''}`);
  }
  console.log(`Trận ${bi + 1} ${TQ.BATTLES[bi].form.padEnd(10)}: ${out.join(' | ')}`);
}
