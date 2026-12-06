// Chạy thử phần KÉO CÁ: với mỗi loài cá × mỗi cần câu, một "người chơi tự động"
// (phản xạ 0,35 giây, giữ khi dây < ~35%, thả khi dây > ~70%) kéo 60 lần.
// In ra tỉ lệ câu được (%) để kiểm tra đường cong độ khó.
// Chạy:  node _src/ngu-ong-song-nuoc/test/keo-ca.cjs
const path = require('path');
const JS = path.join(__dirname, '../../../ngu-ong-song-nuoc/js/');
require(JS + 'data.js'); require(JS + 'logic.js');
const N = globalThis.NGO, G = N.G;
N.loadGame();

function fight(spId, rodId) {
  G.save.rod = rodId; G.save.weather = 'sun';
  const sp = N.FISH_BY_ID[spId], frac = Math.pow(Math.random(), 1.6);
  const f = { sp, size: sp.min + (sp.max - sp.min) * frac, frac, x: 0.6, y: 0.5, state: 'bite', dir: 1, alpha: 1 };
  G.fishes = [f]; G.target = f; G.hook.x = 0.2 + Math.random() * 0.7; G.hook.y = 0.1 + Math.random() * 0.8; G.fs = 'wait';
  N.pressDown();
  const dt = 1 / 30, hist = []; let holding = true, t = 0;
  while (G.fs === 'reel' && t < 300) {
    hist.push(G.reel.t);
    const seen = hist[Math.max(0, hist.length - 1 - Math.round(0.35 / dt))];
    const hi = 70 + (Math.random() - 0.5) * 30, lo = 35 + (Math.random() - 0.5) * 30;
    if (holding && seen > hi) { holding = false; N.pressUp(); }
    else if (!holding && seen < lo) { holding = true; G.holding = true; }
    G.events.length = 0; N.update(dt); t += dt;
  }
  const ok = G.fs === 'card'; G.fs = 'idle'; return ok;
}
console.log('Loài cá'.padEnd(24) + 'Lực ' + N.RODS.map((r, i) => ('Cần' + i).padStart(6)).join(''));
for (const sp of N.FISH) {
  let row = sp.name.padEnd(24) + String(sp.power).padStart(4) + ' ';
  for (let r = 0; r < N.RODS.length; r++) {
    let ok = 0; for (let i = 0; i < 60; i++) if (fight(sp.id, r)) ok++;
    row += (Math.round(ok / 60 * 100) + '%').padStart(6);
  }
  console.log(row);
}
