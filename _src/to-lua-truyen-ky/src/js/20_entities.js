// ===== Thực thể & chỉ số =====
G.BASE_SPEED = 150;

G.makePlayer = function () {
  const S = G.S;
  const P = { kind: 'player', team: 'player', id: 'player', name: S.name, x: S.x, y: S.y, r: 14, face: 1, walk: 0, moving: false,
    cds: {}, buffs: [], st: {}, target: null, moveTo: null, atkAnim: 0, dead: false, seed: 1 };
  G.P = P;
  G.recalc();
  P.hp = S.hp > 0 ? Math.min(S.hp, P.maxHp) : P.maxHp;
  P.mp = S.mp >= 0 ? Math.min(S.mp, P.maxMp) : P.maxMp;
  return P;
};

G.equipTotals = function () {
  const t = {};
  for (const k in G.S.equip) { const it = G.S.equip[k]; if (!it) continue; const s = G.gearStats(it); for (const j in s) t[j] = (t[j] || 0) + s[j]; }
  return t;
};
G.buffTotals = function (P) {
  const t = {};
  for (const b of P.buffs) for (const k in b.vals) t[k] = (t[k] || 0) + b.vals[k];
  return t;
};

G.recalc = function () {
  const S = G.S, P = G.P; if (!P) return;
  const E = G.equipTotals(), B = G.buffTotals(P), L = S.level;
  const str = S.str + (E.str || 0), int = S.int + (E.int || 0);
  const w = S.equip.weapon;
  const wm = w ? S.masteries[G.WEAPONS[w.wtype].mastery] || 0 : 0;
  const st = {
    str, int, level: L,
    maxHp: Math.round(60 + L * 20 + str * 10 + (E.hp || 0)),
    maxMp: Math.round(40 + L * 10 + int * 10 + (E.mp || 0)),
    patk: Math.round(((E.patk || 0) + str * 1.1 + L) * (1 + wm * 0.01)),
    matk: Math.round((E.matk || 0) + int * 1.1 + L),
    pdef: Math.round(((E.pdef || 0) + str * 0.35 + L) * (1 + (B.defPct || 0) / 100)),
    mdef: Math.round(((E.mdef || 0) + int * 0.35 + L) * (1 + (B.defPct || 0) / 100)),
    crit: 5 + (E.crit || 0) + (B.crit || 0),
    block: (S.equip.shield ? (E.block || 0) : Math.max(0, (E.block || 0) - 0)) + (B.block || 0),
    dodge: (E.dodge || 0) + L * 1.5,
    resist: Math.min(70, E.resist || 0),
    regen: (E.regen || 0) + L * 0.15,
    atkPct: (E.atkPct || 0) + (B.atkPct || 0),
    matkPct: (E.atkPct || 0) + (B.matkPct || 0),
    haste: B.haste || 0,
    speed: G.BASE_SPEED * (1 - (E.slowPct || 0) / 100) * (1 + (B.speedPct || 0) / 100),
    rangePct: B.rangePct || 0,
    chill: B.chill || 0,
    regenPct: B.regenPct || 0,
    wtype: w ? w.wtype : 'none',
  };
  if (!S.equip.shield) st.block = B.block || 0;
  P.st = st; P.maxHp = st.maxHp; P.maxMp = st.maxMp; P.lv = L;
  if (P.hp > P.maxHp) P.hp = P.maxHp; if (P.mp > P.maxMp) P.mp = P.maxMp;
  P.look = G.lookFromEquip(S);
};

G.makeMonster = function (id, lv, x, y, spawn) {
  const def = G.MONSTERS[id]; const s = G.monsterStats(def, lv);
  const zone = G.W && G.W.zone ? G.W.zone.Z : null;
  return { kind: 'monster', team: 'enemy', id: G.uid(), mid: id, def, lv, stats: s, name: def.name,
    x, y, r: def.r, hp: s.hp, maxHp: s.hp, atk: s.atk, pdef: s.def, mdef: s.def,
    speed: def.spd, home: { x, y }, spawn, state: 'idle', target: null, cds: {}, st: {}, face: 1, walk: 0, moving: false,
    aggressive: !(zone && zone.passive) && !def.thief && !def.hunter ? true : false, seed: Math.random() * 10, atkAnim: 0, wander: 0 };
};

G.makeAlly = function (lv, leader, opts = {}) {
  const def = G.MONSTERS.hunter; const s = G.monsterStats(def, lv);
  return { kind: 'ally', team: 'player', id: G.uid(), mid: 'hunter', def, lv, stats: s, name: opts.name || 'Tiêu sư',
    x: leader.x + G.rand(-40, 40), y: leader.y + G.rand(-40, 40), r: 15, hp: Math.round(s.hp * 1.2), maxHp: Math.round(s.hp * 1.2), atk: Math.round(s.atk * 0.8), pdef: s.def * 2, mdef: s.def * 2,
    speed: 160, leader, cds: {}, st: {}, face: 1, walk: 0, moving: false, seed: Math.random() * 10, atkAnim: 0, state: 'follow' };
};

G.gainExp = function (n) {
  const S = G.S; if (S.level >= G.MAX_LEVEL) return;
  S.exp += Math.round(n);
  let up = false;
  while (S.level < G.MAX_LEVEL && S.exp >= G.expNeed(S.level)) {
    S.exp -= G.expNeed(S.level); S.level++; S.statPts += 3; S.str += 1; S.int += 1; S.masteryPts += 2; up = true;
  }
  if (up) {
    G.recalc(); G.P.hp = G.P.maxHp; G.P.mp = G.P.maxMp;
    G.toast(`Lên cấp ${S.level}! +3 điểm chỉ số, +2 điểm tinh thông`, 'good');
    G.vfx.push({ type: 'levelup', x: G.P.x, y: G.P.y, t: 0, dur: 1.4 });
    G.sfx('levelup'); G.ui.refresh(); G.requestSave(true);
    G.quests.checkAvailable();
    if (S.auto && S.auto.stopOnLevel && G.auto.on) G.auto.toggle(false);
  }
};

G.resetPoints = function () {
  const S = G.S;
  let spBack = 0;
  for (const id in S.skills) { const sk = G.SKILLS[id]; if (sk.m === 'heal') continue; for (let r = 1; r <= S.skills[id]; r++) spBack += G.skillCost(sk, r); delete S.skills[id]; }
  let mp = 0; for (const k in S.masteries) { mp += S.masteries[k]; S.masteries[k] = 0; }
  S.masteryPts += mp; S.sp += spBack;
  const pts = (S.str - 10 - (S.level - 1)) + (S.int - 10 - (S.level - 1));
  S.str = 10 + (S.level - 1); S.int = 10 + (S.level - 1); S.statPts += pts;
  S.hotbar = S.hotbar.map((h) => (h && h.t === 'skill' && !S.skills[h.id] ? null : h));
  S.auto.attack = S.auto.attack.filter((id) => S.skills[id]);
  G.recalc(); G.ui.refresh(); G.toast('Đã hoàn lại toàn bộ điểm', 'good');
};
