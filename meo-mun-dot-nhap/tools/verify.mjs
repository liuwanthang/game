// Kiểm tra mọi màn trong js/levels.js (không cần canvas):
//  - chạy lại lời giải lưu sẵn -> phải thắng
//  - bộ giải tìm được đường (cho nút Gợi ý) kể cả khi lấy hết cá nhỏ (sao 2) và trong par (sao 3)
//  - chơi thử bằng "người chơi tham lam" để xem đường cong độ khó
//  - đi ngẫu nhiên vài trăm lượt để bắt lỗi runtime
// Chạy: node tools/verify.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../js/core.js');
const LEVELS = require('../js/levels.js');

let bad = 0;
const rows = [];
function greedy(P, depth) {
  C.solve(P, C.initState(P), { cap: 10 }); // dựng bảng khoảng cách
  const dE = P._dExit, dI = P._dItem, need = P.reqMask;
  const h = (s) => { let b = dE[s.cat]; for (let i = 0; i < dI.length; i++) { if (!(need & (1 << i)) || (s.items & (1 << i))) continue; b = Math.max(b, dI[i][s.cat] + dE[P.items[i].cell]); } return b; };
  const acts = ['U', 'R', 'D', 'L', 'W'];
  let s = C.initState(P); const visits = new Map();
  for (let t = 0; t < 80; t++) {
    let best = null, bv = 1e9;
    for (const a of acts) {
      const r = C.step(P, s, a, false);
      if (r.r === 'bad' || r.r === 'caught') continue;
      if (r.r === 'win') return t + 1;
      let v = h(r.s);
      if (depth >= 2) { let m = 1e9; for (const b of acts) { const r2 = C.step(P, r.s, b, false); if (r2.r === 'win') { m = -1; break; } if (r2.r === 'ok') m = Math.min(m, h(r2.s)); } if (m === 1e9) continue; v = Math.min(v, m + 0.5); }
      v += (visits.get(r.s.cat) || 0) * 0.6 + (a === 'W' ? 0.3 : 0);
      if (v < bv) { bv = v; best = r.s; }
    }
    if (!best) return 0;
    s = best; visits.set(s.cat, (visits.get(s.cat) || 0) + 1);
  }
  return 0;
}
// đi ngẫu nhiên để bắt lỗi
function fuzz(P, n) {
  let s = C.initState(P);
  for (let i = 0; i < n; i++) {
    const acts = C.actionsFor(P, s);
    const a = acts[(Math.random() * acts.length) | 0];
    const r = C.step(P, s, a, true);
    if (r.r === 'bad') continue;
    if (r.r === 'ok') s = r.s; else s = C.initState(P);
    C.step(P, s, 'W', false, true); // xem trước lượt sau
    for (let g = 0; g < P.guards.length; g++) C.vision(P, s, g);
  }
}

const t0 = Date.now();
for (const L of LEVELS) {
  const P = C.parse(L);
  const sol = L.sol.split(',');
  const r = C.run(P, sol);
  const S0 = C.initState(P);
  const ok1 = r.r === 'win' && sol.length === L.opt;
  const all = C.solve(P, S0, { need: P.reqMask | P.optMask, cap: 400000 });
  const ok2 = !!all.path;
  const ok3 = sol.length <= L.par;
  const collar = P.collarMask ? !!C.solve(P, S0, { need: P.reqMask | P.collarMask, cap: 400000 }).path : true;
  // gợi ý từ giữa chừng: đi nửa lời giải rồi đi lệch 1 bước chờ
  let s = S0; for (let i = 0; i < Math.floor(sol.length / 2); i++) s = C.step(P, s, sol[i], false).s;
  const tH = Date.now(); const hr = C.solve(P, s, { cap: C.CFG.SOLVER_CAP }); const hintMs = Date.now() - tH;
  fuzz(P, 400);
  const g1 = greedy(P, 1), g2 = greedy(P, 2);
  const okAll = ok1 && ok2 && ok3 && collar && !!hr.path;
  if (!okAll) bad++;
  rows.push([L.id, L.zone, L.guards.length, L.opt, L.par, L.optAll, g1 ? 'qua' : '-', g2 ? 'qua' : '-', hintMs + 'ms', okAll ? 'OK' : 'LỖI ' + [ok1, ok2, ok3, collar, !!hr.path].join('/')]);
}
console.log('màn khu kẻcanh opt par optAll thamlam1 thamlam2 gợiý kếtquả');
for (const r of rows) console.log(r.join('\t'));
const easy = rows.filter((r) => r[0] <= 18), hard = rows.filter((r) => r[0] > 18);
const pct = (arr, k) => Math.round(arr.filter((r) => r[k] === 'qua').length / arr.length * 100);
console.log(`\nMàn 1–18: người chơi tham lam (nhìn 1 lượt) qua ${pct(easy, 6)}%, opt TB ${(easy.reduce((a, r) => a + r[3], 0) / easy.length).toFixed(1)} lượt`);
console.log(`Màn 19–60: người chơi tham lam (nhìn 1 lượt) qua ${pct(hard, 6)}%, (nhìn 2 lượt) qua ${pct(hard, 7)}%, opt TB ${(hard.reduce((a, r) => a + r[3], 0) / hard.length).toFixed(1)} lượt`);
console.log(bad ? `\n${bad} màn LỖI` : '\nTất cả 60 màn đều đạt.', ((Date.now() - t0) / 1000).toFixed(1) + 's');
process.exit(bad ? 1 : 0);
