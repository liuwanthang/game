// Kiểm thử logic không cần canvas:  node test/sim.js [duel|field|camp]
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = { console, Math, Set, Map, JSON, Object, Array, String, Number, setTimeout: () => 0 };
ctx.globalThis = ctx; vm.createContext(ctx);
for (const f of ['balance', 'data', 'core', 'field', 'duel']) vm.runInContext(fs.readFileSync(path.join(__dirname, '../js', f + '.js'), 'utf8'), ctx, { filename: f + '.js' });
const TQ = ctx.TQ; TQ.load();
const mode = process.argv[2] || 'all';
const PLAYER = { react: 0.3, block: 0.35, skill: 0.4, aggr: 0.7, combo: 3 }; // người chơi trung bình (mô phỏng)

function runDuel(heroId, bi, gid, hard) {
  const h = TQ.HERO_BY_ID[heroId], st = TQ.heroStats(heroId), g = TQ.GENERALS[gid], gs = TQ.genStats(gid, bi, hard);
  const D = TQ.Duel.create({
    hero: { name: h.name, look: h.look, el: h.el, st, skills: TQ.equipped(heroId), ult: h.ult, ai: PLAYER, startRage: st.startRage },
    foe: { name: g.name, look: g.look, el: g.skills[0].el, st: gs, skills: g.skills.concat([null, null, null]).slice(0, 4), ult: g.ult, ai: gs.ai }, bi,
  });
  D.f[1].gid = gid;
  let t = 0;
  while (!D.done && t < 500) { TQ.Duel.update(D, 1 / 60); t += 1 / 60; }
  if (!D.done) throw new Error('Đối kháng không kết thúc: ' + D.phase);
  return { won: D.done.won, t };
}
function setHero(id, lv, gear) { const p = TQ.S.heroes[id]; p.lv = lv; p.wpn = gear; TQ.S.armor = gear; p.equip = [0, 1, 2, 3]; }

if (mode === 'all' || mode === 'duel') {
  console.log('== Đối kháng: tỉ lệ thắng của "người chơi trung bình" ở cấp đề xuất + đồ chuẩn ==');
  TQ.BATTLES.forEach((B, bi) => {
    let w = 0, tt = 0; const N = 16;
    for (let k = 0; k < N; k++) { const id = ['quanvu', 'luubi', 'truongphi', 'trieuvan'][k % 4]; setHero(id, B.lv, TQ.CB.REF_GEAR(bi)); const r = runDuel(id, bi, B.boss); w += r.won; tt += r.t; }
    console.log(`Trận ${String(bi + 1).padStart(2)} ${B.name.padEnd(14)} lv${B.lv} vs ${TQ.GENERALS[B.boss].name.padEnd(13)} thắng ${(w / N * 100).toFixed(0).padStart(3)}%  ~${(tt / N).toFixed(0)}s`);
  });
}

function runField(bi, heroId, duelWinP, maxT) {
  const F = TQ.Field.create(bi, heroId, false); F.auto = true;
  const inp = { mx: 0, my: 0, a: false, b: false, g: false, s: [false, false, false, false], ult: false };
  let t = 0, duels = 0, minHp = 1;
  while (t < maxT && !F.result) {
    TQ.Field.update(F, 1 / 30, inp); t += 1 / 30;
    minHp = Math.min(minHp, F.P.hp / F.P.maxHp);
    if (F.pendingDuel) { duels++; const g = F.pendingDuel; const won = duelWinP === undefined ? runDuel(heroId, bi, g.gid).won : Math.random() < duelWinP; t += 70; TQ.Field.duelDone(F, g, won, won && Math.random() < 0.5); }
  }
  return { F, t, duels, minHp };
}
if (mode === 'all' || mode === 'field') {
  console.log('\n== Chiến trường chạy AUTO ở cấp đề xuất (tính cả ~70 giây mỗi trận đối kháng) ==');
  for (const bi of [0, 1, 3, 4, 6, 9, 12, 14]) {
    setHero('luubi', TQ.BATTLES[bi].lv, TQ.CB.REF_GEAR(bi));
    const { F, t, duels, minHp } = runField(bi, 'luubi', 0.75, 1500);
    const capd = F.outposts.filter(o => o.side === 'a' && !o.base).length;
    console.log(`Trận ${String(bi + 1).padStart(2)}: ${(t / 60).toFixed(1)} phút KO=${F.ko} máu thấp nhất=${(minHp * 100).toFixed(0)}% đồn=${capd}/${F.outposts.length - 2} đối kháng=${duels} kết quả=${F.result || 'chưa xong'} xp=${Math.round(F.xp)} vàng=${Math.round(F.gold)}`);
  }
}
if (mode === 'camp') {
  // Mô phỏng cả chiến dịch: 1 tướng, thắng đối kháng theo mô phỏng AI, rèn đồ bằng vàng, đánh lại trận cũ khi thiếu cấp
  console.log('\n== Mô phỏng chiến dịch ==');
  TQ.S = TQ.newSave(); TQ.ensureHeroes();
  const id = 'quanvu'; let total = 0;
  for (let bi = 0; bi < 15; bi++) {
    let tries = 0, won = false;
    while (!won && tries < 12) {
      tries++;
      const { F, t } = runField(bi, id, undefined, 1500);
      total += t;
      const rep = TQ.S.camp[bi] && TQ.S.camp[bi].won ? TQ.CB.REPLAY_REWARD : 1;
      const winB = F.result === 'win';
      let xp = F.xp + (winB ? (TQ.CB.XP_WIN_BASE + TQ.CB.XP_WIN_PER_BATTLE * bi) * rep : 0);
      let gold = F.gold + (winB ? (TQ.CB.GOLD_WIN_BASE + TQ.CB.GOLD_WIN_PER_BATTLE * bi) * rep : 0);
      TQ.giveXPAll(id, xp); TQ.S.gold += Math.round(gold);
      if (winB) { TQ.S.camp[bi] = { won: true }; won = true; }
      // mua đồ
      let bought = true;
      while (bought) { bought = false; const p = TQ.S.heroes[id];
        if (p.wpn < 10 && TQ.S.gold >= TQ.CB.WPN_COST(p.wpn) && p.wpn <= TQ.S.armor) { TQ.S.gold -= TQ.CB.WPN_COST(p.wpn); p.wpn++; bought = true; }
        else if (TQ.S.armor < 10 && TQ.S.gold >= TQ.CB.ARM_COST(TQ.S.armor)) { TQ.S.gold -= TQ.CB.ARM_COST(TQ.S.armor); TQ.S.armor++; bought = true; } }
      if (!won && bi > 0) { // luyện: đánh lại trận trước
        const r = runField(bi - 1, id, undefined, 1500); total += r.t;
        if (r.F.result === 'win') { TQ.giveXPAll(id, r.F.xp + (TQ.CB.XP_WIN_BASE + TQ.CB.XP_WIN_PER_BATTLE * (bi - 1)) * 0.5); TQ.S.gold += Math.round((r.F.gold + TQ.CB.GOLD_WIN_BASE + TQ.CB.GOLD_WIN_PER_BATTLE * (bi - 1)) * 0.5); }
      }
    }
    const p = TQ.S.heroes[id];
    console.log(`Trận ${String(bi + 1).padStart(2)} ${won ? 'thắng' : 'THUA '} sau ${tries} lần · cấp ${p.lv} (đề xuất ${TQ.BATTLES[bi].lv}) · vũ khí ${p.wpn} giáp ${TQ.S.armor} · vàng ${TQ.S.gold} · tổng ${(total / 3600).toFixed(2)} giờ`);
  }
}
