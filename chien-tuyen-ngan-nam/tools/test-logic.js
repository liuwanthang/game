// Kiểm tra logic không cần canvas: mọi lệnh, mọi phép, mọi trùm, thử thách, sinh tồn.
// Chạy: node tools/test-logic.js
require('../js/data.js');
require('../js/logic.js');
var CT = globalThis.CT, B = CT.BAL, fails = 0;
function ok(cond, msg) { if (!cond) { fails++; console.log('LỖI:', msg); } }
function run(b, sec, cb) { for (var i = 0; i < sec * 30 && !b.result; i++) { b.step(1 / 30); if (cb) cb(b, i); b.events.length = 0; } }
// 1) Mọi trận chiến dịch chạy 60 giây với Auto, kiểm tra số liệu hợp lệ
CT.BATTLES.forEach(function (bt) {
  var b = new CT.Battle({ mode: 'campaign', battle: bt, diff: 'thuong', upg: {}, equip: CT.SPELLS.map(function (s) { return s.id; }), auto: true, seed: bt.i + 1 });
  run(b, 60);
  b.sides.forEach(function (s) {
    ok(isFinite(s.gold) && s.gold >= 0, 'vàng lỗi trận ' + bt.i);
    s.units.forEach(function (u) { ok(isFinite(u.x) && isFinite(u.hp), 'quân lỗi trận ' + bt.i + ' ' + u.ud.n); });
  });
});
// 2) Mọi lệnh người chơi + mọi phép + mọi tháp ở mỗi thời đại
for (var e = 0; e < 5; e++) {
  var b = new CT.Battle({ mode: 'campaign', battle: CT.BATTLES[e * 8 + 6], diff: 'thuong', upg: { slots: 2, spellslot: 1 }, equip: [], seed: 3 });
  var s = b.sides[0];
  s.gold = 1e7;
  for (var i = 0; i < 6; i++) { if (i === 5) s.queue.length = 0; ok(b.train(0, i) === true, 'không luyện được quân ' + i + ' thời ' + e); }
  ok(b.upgradeMine(0) && b.upgradeDrill(0), 'mỏ/luyện binh');
  for (var k = 0; k < 4; k++) { ok(b.buildTower(0, k, k), 'xây tháp ' + k); ok(b.upgradeTower(0, k) && b.upgradeTower(0, k), 'nâng tháp ' + k); }
  ok(b.sellTower(0, 3) && b.buildTower(0, 3, 0), 'bán/xây lại tháp');
  CT.SPELLS.forEach(function (sp) { s.spells = [{ id: sp.id, max: 1, cd: 0 }]; run(b, 2); ok(b.cast(0, 0), 'phép ' + sp.id); run(b, 3); });
  run(b, 120);
  ok(b.t > 0, 'thời gian chạy');
}
// 3) Mọi trùm xuất hiện, tung chiêu và có thể bị hạ
for (e = 0; e < 5; e++) {
  b = new CT.Battle({ mode: 'campaign', battle: CT.BATTLES[e * 8 + 7], diff: 'thuong', upg: {}, equip: [], seed: 9 });
  var sawBoss = false, sawAb = false, down = false;
  run(b, 60, function (bb) { bb.events.forEach(function (ev) { if (ev.t === 'boss') sawBoss = true; if (ev.t === 'ability') sawAb = true; }); });
  var boss = b.sides[1].units.filter(function (u) { return u.boss; })[0];
  ok(sawBoss && boss, 'trùm thời ' + e + ' không xuất hiện');
  ok(sawAb, 'trùm thời ' + e + ' không tung chiêu');
  ok(b.sides[1].base.bossLock > 0, 'khiên thành khi có trùm');
  if (boss) { b.damage(boss, 1e9, { side: 0, role: 'melee', vsBase: 1 }); run(b, 1, function (bb) { bb.events.forEach(function (ev) { if (ev.t === 'bossDown') down = true; }); }); }
  ok(b.sides[1].base.bossLock === 0, 'hạ trùm phải mở khiên thành ' + e);
}
// 4) Thắng/thua và tính sao
b = new CT.Battle({ mode: 'campaign', battle: CT.BATTLES[0], diff: 'de', upg: {}, equip: [], seed: 1 });
b.sides[1].base.hp = 0; b.step(1 / 30);
ok(b.result && b.result.win && b.result.stars === 3, 'thắng nhanh phải 3 sao');
b = new CT.Battle({ mode: 'campaign', battle: CT.BATTLES[0], diff: 'kho', upg: {}, equip: [], seed: 1 });
b.sides[0].base.hp = 0; b.step(1 / 30);
ok(b.result && !b.result.win, 'thua khi mất thành');
// 5) Thử thách
CT.CHALLENGES.forEach(function (c) {
  var bb = new CT.Battle({ mode: 'challenge', chal: c, diff: 'thuong', upg: {}, equip: ['meteor', 'heal'], auto: true, seed: 4 });
  if (c.mods.noSpells) ok(bb.sides[0].spells.length === 0, 'thử thách không phép');
  if (c.mods.noTowers) ok(bb.sides[0].towerAvail.length === 0, 'thử thách không tháp');
  if (c.mods.only) ok(bb.sides[0].avail.join() === c.mods.only.join(), 'thử thách giới hạn quân');
  run(bb, c.mods.survive ? c.mods.survive + 2 : 60);
  if (c.mods.survive) ok(bb.result && bb.result.win !== undefined, 'thử thách trụ phải kết thúc');
});
// 6) Sinh tồn: tiến hoá qua 5 thời đại
b = new CT.Battle({ mode: 'survival', diff: 'thuong', upg: {}, equip: ['meteor'], auto: true, seed: 2 });
var evo = 0, eEra = 0;
run(b, 1000, function (bb) { bb.events.forEach(function (ev) { if (ev.t === 'evolve') evo++; if (ev.t === 'enemyEra') eEra++; }); });
ok(evo >= 1, 'sinh tồn phải tiến hoá được (đã tiến hoá ' + evo + ' lần)');
ok(eEra >= 3, 'địch sinh tồn phải lên thời đại');
console.log('Sinh tồn: ' + b.t.toFixed(0) + 's, tiến hoá ' + evo + ' lần, thời đại ta ' + b.sides[0].era + ', kết quả', b.result ? 'hết' : 'còn trụ');
console.log(fails ? fails + ' lỗi' : 'TẤT CẢ ĐỀU QUA');
process.exit(fails ? 1 : 0);
