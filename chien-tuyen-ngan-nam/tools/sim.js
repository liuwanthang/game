// Mô phỏng cân bằng: Auto chơi lần lượt 40 trận chiến dịch như một người chơi thật:
// thua thì đánh lại, thắng nhận ngọc, ngọc mua nâng cấp Học Viện rẻ nhất trước.
// Chạy:  node tools/sim.js [độ_khó] [hạt_giống]
require('../js/data.js');
require('../js/logic.js');
var CT = globalThis.CT, B = CT.BAL;
var diff = process.argv[2] || 'thuong';
var seed0 = +(process.argv[3] || 1);
var D = B.DIFF[diff];

function run(opt, maxT) {
  var b = new CT.Battle(opt), dt = 1 / 30, maxU = 0;
  while (!b.result && b.t < (maxT || 900)) {
    b.step(dt);
    b.events.length = 0;
    maxU = Math.max(maxU, b.sides[0].units.length + b.sides[1].units.length);
  }
  return { b: b, r: b.result || { win: false, stars: 0, ratio: 0, timeout: true }, maxU: maxU };
}
var upg = {}, gems = 0, stars = {}, spent = 0;
function buy() {
  for (;;) {
    var best = null, bc = 1e9;
    CT.UPGRADES.forEach(function (u) {
      var lv = upg[u.id] || 0;
      if (lv < u.max) { var c = CT.upgCost(u, lv); if (c < bc) { bc = c; best = u; } }
    });
    if (!best || bc > gems) return;
    gems -= bc; spent += bc; upg[best.id] = (upg[best.id] || 0) + 1;
  }
}
function lvSum() { var n = 0; for (var k in upg) n += upg[k]; return n; }
function equipFor(i) {
  var ok = CT.SPELLS.filter(function (s) { return s.unlock < i; }).map(function (s) { return s.id; });
  var pref = ['orbital', 'meteor', 'lightning', 'quake', 'arrows', 'heal', 'freeze', 'summon', 'rally', 'gust', 'shield', 'gold'];
  return pref.filter(function (x) { return ok.indexOf(x) >= 0; }).slice(0, CT.upgEffect(upg).spellSlots);
}

var totalT = 0, totalTries = 0;
console.log('Độ khó:', diff);
console.log(' trận | tên                    | lần | thời gian trận thắng | máu thành | sao | cấp HV | quân');
for (var i = 0; i < 40; i++) {
  var tries = 0, o;
  do {
    tries++;
    o = run({ mode: 'campaign', battle: CT.BATTLES[i], diff: diff, upg: upg, equip: equipFor(i), auto: true, seed: seed0 * 1000 + i * 13 + tries });
    totalT += o.b.t;
    var base = B.gemsFirst(i) * D.gems;
    if (o.r.win) {
      var old = stars[i] || 0, ns = Math.max(old, o.r.stars);
      gems += (old ? base * B.GEMS_REPLAY : base) + (ns - old) * B.GEMS_STAR;
      stars[i] = ns;
    } else gems += base * B.GEMS_LOSE;
    buy();
    // Không thắng nổi: đánh lại các trận cũ để kiếm ngọc (như người chơi thật hay làm)
    if (!o.r.win && tries % 2 === 0) {
      for (var g = 0; g < 2; g++) {
        var j = Math.max(0, i - 1 - g);
        var oo = run({ mode: 'campaign', battle: CT.BATTLES[j], diff: diff, upg: upg, equip: equipFor(j), auto: true, seed: 77 + i * 5 + g + tries });
        totalT += oo.b.t;
        if (oo.r.win) gems += B.gemsFirst(j) * D.gems * B.GEMS_REPLAY;
        buy();
      }
    }
  } while (!o.r.win && tries < 12);
  totalTries += tries;
  console.log(String(i + 1).padStart(5), '|', CT.BATTLES[i].name.padEnd(22), '|', String(tries).padStart(3), '|', (o.b.t.toFixed(0) + 's').padStart(10), (o.r.timeout ? '(hết giờ)' : '         '), '|', (o.r.ratio * 100).toFixed(0).padStart(5) + '%', '  |', o.r.stars, '  |', String(lvSum()).padStart(4), '  |', o.maxU);
}
console.log('Tổng số lần đánh:', totalTries, ' tổng thời gian chiến dịch (Auto, tốc độ x1) ≈', (totalT / 3600).toFixed(1), 'giờ; ngọc còn', gems.toFixed(0), 'đã tiêu', spent);
console.log('--- Thử thách (với nâng cấp hiện có) ---');
CT.CHALLENGES.forEach(function (c, j) {
  var w = 0, tt = 0;
  for (var s = 0; s < 3; s++) {
    var o = run({ mode: 'challenge', chal: c, diff: diff, upg: upg, equip: equipFor(c.base + 1), auto: true, seed: 50 + j * 3 + s });
    if (o.r.win) w++; tt += o.b.t;
  }
  console.log(c.n.padEnd(20), w + '/3', (tt / 3).toFixed(0) + 's');
});
var o = run({ mode: 'survival', diff: diff, upg: upg, equip: equipFor(40), auto: true, seed: 9 }, 3600);
console.log('Sinh tồn: trụ', o.b.t.toFixed(0), 's, thời đại', o.b.sides[0].era, ', hạ', o.b.sides[0].kills);
