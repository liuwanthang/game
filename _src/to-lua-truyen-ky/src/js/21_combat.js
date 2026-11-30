// ===== Chiến đấu, skill, đạn, hiệu ứng =====
G.vfx = []; G.texts = []; G.later = [];
G.floatText = function (x, y, text, color, size) { G.texts.push({ x: x + G.rand(-6, 6), y, text: String(text), color: color || '#fff', t: 0, dur: 0.9, size: size || 15 }); };
G.schedule = function (delay, fn) { G.later.push({ at: G.time + delay, fn }); };

G.isEnemy = (a, b) => a.team !== b.team && b.team !== 'neutral' && a.team !== 'neutral';
G.targetable = (e) => e && !e.dead && e.hp > 0;
G.enemiesNear = function (src, x, y, rad, filter) {
  const out = [];
  for (const e of G.W.ents) {
    if (!G.targetable(e) || !G.isEnemy(src, e)) continue;
    if (filter && !filter(e)) continue;
    if (G.dist2(x, y, e.x, e.y) <= rad + e.r) out.push(e);
  }
  return out;
};

G.statOf = function (e, k) {
  if (e.kind === 'player') return e.st[k];
  if (k === 'pdef') return e.pdef; if (k === 'mdef') return e.mdef;
  return 0;
};
G.isCC = (e) => (e.st.stun || 0) > G.time || (e.st.freeze || 0) > G.time;

G.computeHit = function (src, tgt, mul, dtype, o = {}) {
  let atk;
  if (src.kind === 'player') {
    atk = dtype === 'm' ? src.st.matk * (1 + src.st.matkPct / 100) : src.st.patk * (1 + src.st.atkPct / 100);
    atk *= 1 + (o.mastery || 0) * 0.01;
  } else atk = src.atk;
  const def = dtype === 'm' ? G.statOf(tgt, 'mdef') : G.statOf(tgt, 'pdef');
  const sLv = src.lv || 1, tLv = tgt.lv || 1;
  // Trượt
  let miss = 0;
  if (sLv < tLv - 5) miss += Math.min(0.6, 0.08 * (tLv - 5 - sLv));
  if (tgt.kind === 'player') miss += G.clamp(tgt.st.dodge / (tgt.st.dodge + 80 + sLv * 9), 0, 0.3);
  if (Math.random() < miss) return { miss: true, dmg: 0 };
  if (tgt.kind === 'player' && tgt.st.block > 0 && Math.random() * 100 < tgt.st.block) return { block: true, dmg: 0 };
  const red = def / (def + 40 + 12 * sLv);
  let dmg = atk * mul * (1 - red) * G.rand(0.9, 1.1);
  const critCh = src.kind === 'player' ? src.st.crit / 100 : 0.03;
  const crit = Math.random() < critCh;
  if (crit) dmg *= 1.8;
  dmg = Math.max(1, Math.round(Math.max(dmg, atk * mul * 0.05)));
  return { dmg, crit };
};

G.hit = function (src, tgt, mul, dtype, effect, o = {}) {
  if (!G.targetable(tgt)) return;
  const r = G.computeHit(src, tgt, mul, dtype, o);
  if (r.miss) { G.floatText(tgt.x, tgt.y - 40, 'Trượt', '#ccc', 13); return; }
  if (r.block) { G.floatText(tgt.x, tgt.y - 40, 'Đỡ', '#9cf', 14); G.sfx('block'); return; }
  G.applyDamage(tgt, r.dmg, src, r.crit);
  if (effect && tgt.hp > 0) G.applyEffect(tgt, effect, src);
};

G.applyEffect = function (tgt, eff, src) {
  const now = G.time;
  let k = 1;
  if (tgt.kind === 'player') k = 1 - tgt.st.resist / 100;
  if (tgt.def && tgt.def.boss) k *= 0.4; else if (tgt.def && tgt.def.elite) k *= 0.7;
  if (eff.slow) tgt.st.slow = Math.max(tgt.st.slow || 0, now + eff.slow * k);
  if (eff.stun) { tgt.st.stun = Math.max(tgt.st.stun || 0, now + eff.stun * k); G.floatText(tgt.x, tgt.y - 55, 'Choáng', '#ff8', 12); }
  if (eff.freeze) { tgt.st.freeze = Math.max(tgt.st.freeze || 0, now + eff.freeze * k); G.floatText(tgt.x, tgt.y - 55, 'Đóng băng', '#aef', 12); }
  if (eff.burn) {
    const base = src.kind === 'player' ? src.st.matk * 0.25 : src.atk * 0.2;
    tgt.st.burn = { until: now + eff.burn * Math.max(0.5, k), dps: Math.max(1, Math.round(base)), next: now + 1, src };
  }
};

G.applyDamage = function (tgt, dmg, src, crit) {
  if (tgt.dead) return;
  tgt.hp -= dmg; tgt.flash = 0.12;
  const col = tgt.team === 'player' ? '#ff6a5a' : crit ? '#ffd23a' : '#ffffff';
  G.floatText(tgt.x, tgt.y - (tgt.kind === 'player' ? 50 : G.entHeight(tgt) - 6), (crit ? 'Chí mạng ' : '') + dmg, col, crit ? 19 : 15);
  if (src && tgt.kind !== 'player') {
    tgt.hate = tgt.hate || {}; tgt.hate[src.id] = (tgt.hate[src.id] || 0) + dmg;
    if (!tgt.target || tgt.target.dead || (src.kind === 'player' && tgt.target.kind !== 'player' && !tgt.def.thief)) tgt.target = src;
    if (src.kind === 'player') tgt.hitByPlayer = true;
    if (tgt.state === 'idle' || tgt.state === 'return') tgt.state = 'chase';
  }
  if (tgt.kind === 'player') {
    G.sfx('hurt');
    if (tgt.st.chill && src && src.kind !== 'player') src.st.slow = Math.max(src.st.slow || 0, G.time + 1.5);
    if (tgt.channel) { tgt.channel = null; G.toast('Bị đánh, ngắt vận Phù Hồi Thành', 'bad'); }
  } else G.sfx('hit');
  if (tgt.hp <= 0) { tgt.hp = 0; G.kill(tgt, src); }
};

G.kill = function (e, src) {
  if (e.dead) return; e.dead = true; e.deadAt = G.time;
  if (e.kind === 'player') return G.onPlayerDeath(src);
  if (e.kind === 'monster') {
    const P = G.P, S = G.S;
    const byPlayerSide = src && src.team === 'player';
    if (byPlayerSide && (e.hitByPlayer || src.kind !== 'player')) {
      const diff = S.level - e.lv;
      const m = diff > 5 ? Math.max(0.1, 1 - 0.2 * (diff - 5)) : 1;
      const exp = e.stats.exp * m * (e.def.thief || e.def.hunter ? 0.6 : 1);
      G.gainExp(exp); S.sp += Math.round(e.stats.sp * m); S.kills++;
      G.floatText(P.x, P.y - 62, `+${G.fmt(exp)} EXP`, '#b9f', 12);
      for (const d of G.rollLoot(e)) G.spawnDrop(e.x + G.rand(-22, 22), e.y + G.rand(-14, 14), d);
      G.quests.onKill(e.mid);
    }
    G.trade.onKill(e, src);
    if (e.spawn) { e.spawn.alive--; e.spawn.respawnAt = Math.max(e.spawn.respawnAt || 0, G.time + G.rand(16, 24)); }
    if (e.isElite) G.W.eliteAt = G.time + G.rand(150, 240);
    if (e.isBoss) { G.W.bossAt = G.time + 600; G.toast(`Đã hạ ${e.name}!`, 'good'); if (e.def.final) G.ui.ending(); }
    G.vfx.push({ type: 'poof', x: e.x, y: e.y - 10, t: 0, dur: 0.5, color: e.def.c1 });
  }
  if (e.kind === 'ally' || e.kind === 'pack' || e.kind === 'cart') G.trade.onAllyDeath(e, src);
};

G.spawnDrop = function (x, y, d) {
  G.W.drops.push(Object.assign({ x, y, id: G.uid(), t: 0, until: G.time + 120 }, d));
};

// ---- Skill của người chơi
G.skillReady = function (id) {
  const P = G.P; return (P.cds[id] || 0) <= G.time;
};
G.canCast = function (id, silent) {
  const S = G.S, P = G.P, sk = G.SKILLS[id], rank = S.skills[id];
  const say = (m) => { if (!silent) G.toast(m, 'bad'); return false; };
  if (!rank) return say('Chưa học skill này');
  if (P.dead || G.isCC(P)) return false;
  if (!G.skillReady(id)) return false;
  if ((P.cds.gcd || 0) > G.time) return false;
  const M = G.MASTERIES[sk.m];
  if (M.weapon && (!S.equip.weapon || S.equip.weapon.wtype !== M.weapon)) return say(`Cần trang bị ${G.WEAPONS[M.weapon].name} để dùng ${sk.name}`);
  if (sk.needShield && !S.equip.shield) return say('Cần cầm khiên');
  const mp = Math.round(G.skillVal(sk.mp, rank));
  if (P.mp < mp) return say('Không đủ MP');
  return true;
};

G.useSkill = function (id, tgtOverride, silent) {
  const P = G.P, sk = G.SKILLS[id];
  if (!G.canCast(id, silent)) return false;
  const needsTarget = !sk.type && sk.shape !== 'aoeSelf';
  let tgt = tgtOverride || P.target;
  if (needsTarget) {
    if (!G.targetable(tgt) || !G.isEnemy(P, tgt)) tgt = G.nearestEnemy(P, 380);
    if (!tgt) { if (!silent) G.toast('Không có mục tiêu', 'bad'); return false; }
    P.target = tgt;
  }
  P.pending = { skill: id, target: tgt };
  return true;
};

G.skillRange = function (sk) {
  const P = G.P; let r = sk.range || 0;
  if (sk.shape === 'melee' || sk.shape === 'combo') r = Math.max(r, G.BASIC[P.st.wtype].range);
  if (G.MASTERIES[sk.m].weapon === 'bow') r *= 1 + P.st.rangePct / 100;
  return r;
};

G.executeSkill = function (id, tgt) {
  const S = G.S, P = G.P, sk = G.SKILLS[id], rank = S.skills[id];
  const mp = Math.round(G.skillVal(sk.mp, rank)); P.mp -= mp;
  const cd = sk.cd * (1 - P.st.haste / 100);
  P.cds[id] = G.time + cd; P.cds.gcd = G.time + 0.45;
  P.atkAnim = 0.3; P.cds.basic = Math.max(P.cds.basic || 0, G.time + 0.45);
  const color = G.MASTERIES[sk.m].color, mast = S.masteries[sk.m] || 0;
  if (tgt) P.face = tgt.x >= P.x ? 1 : -1;
  G.sfx(sk.m === 'light' ? 'zap' : sk.m === 'fire' ? 'fire' : sk.m === 'ice' ? 'ice' : sk.m === 'bow' ? 'bow' : 'swing');

  if (sk.type === 'buff') {
    const vals = {}; for (const k in sk.buff) vals[k] = G.skillVal(sk.buff[k], rank);
    P.buffs = P.buffs.filter((b) => b.id !== id);
    P.buffs.push({ id, name: sk.name, until: G.time + sk.dur, vals, color });
    if (sk.cleanse) { P.st.slow = 0; P.st.stun = 0; P.st.freeze = 0; P.st.burn = null; }
    G.recalc();
    G.vfx.push({ type: 'buff', x: P.x, y: P.y, t: 0, dur: 0.8, color });
    return;
  }
  if (sk.type === 'heal') {
    const amt = Math.round(P.maxHp * G.skillVal(sk.healPct, rank) / 100);
    P.hp = Math.min(P.maxHp, P.hp + amt); G.floatText(P.x, P.y - 55, '+' + amt, '#6f6', 16);
    G.vfx.push({ type: 'buff', x: P.x, y: P.y, t: 0, dur: 0.8, color });
    return;
  }
  const mul = G.skillVal(sk.mul, rank), dt = sk.dmg, eff = sk.effect, o = { mastery: mast };
  const ang = tgt ? G.angleTo(P, tgt) : (P.face > 0 ? 0 : Math.PI);
  switch (sk.shape) {
    case 'melee':
      G.hit(P, tgt, mul, dt, eff, o);
      G.vfx.push({ type: 'slash', x: P.x, y: P.y - 20, ang, t: 0, dur: 0.25, color, r: 46 });
      break;
    case 'combo':
      for (let i = 0; i < sk.hits; i++) G.schedule(i * 0.2, () => { if (G.targetable(tgt)) { G.hit(P, tgt, mul, dt, eff, o); P.atkAnim = 0.2; G.vfx.push({ type: 'slash', x: P.x, y: P.y - 20, ang: ang + (i % 2 ? 0.6 : -0.6), t: 0, dur: 0.2, color, r: 48 }); } });
      break;
    case 'cone': {
      const range = sk.range;
      for (const e of G.enemiesNear(P, P.x, P.y, range)) if (Math.abs(G.angDiff(ang, G.angleTo(P, e))) <= sk.arc / 2 || G.dist(P, e) < 30) G.hit(P, e, mul, dt, eff, o);
      G.vfx.push({ type: 'cone', x: P.x, y: P.y - 12, ang, arc: sk.arc, r: range, t: 0, dur: 0.35, color });
      break;
    }
    case 'line': {
      const L = sk.range, ex = P.x + Math.cos(ang) * L, ey = P.y + Math.sin(ang) * L;
      for (const e of G.enemiesNear(P, P.x, P.y, L + 20)) {
        const t = G.clamp(((e.x - P.x) * (ex - P.x) + (e.y - P.y) * (ey - P.y)) / (L * L), 0, 1);
        const px = P.x + (ex - P.x) * t, py = P.y + (ey - P.y) * t;
        if (G.dist2(px, py, e.x, e.y) <= sk.width + e.r) G.hit(P, e, mul, dt, eff, o);
      }
      G.vfx.push({ type: 'thrust', x: P.x, y: P.y - 18, ang, r: L, t: 0, dur: 0.25, color });
      break;
    }
    case 'aoeSelf':
      for (const e of G.enemiesNear(P, P.x, P.y, sk.radius)) G.hit(P, e, mul, dt, eff, o);
      G.vfx.push({ type: sk.m === 'ice' ? 'frost' : sk.m === 'fire' ? 'firering' : 'whirl', x: P.x, y: P.y, r: sk.radius, t: 0, dur: 0.5, color });
      break;
    case 'aoeTarget': {
      const tx = tgt.x, ty = tgt.y;
      const kind = sk.m === 'light' ? 'thunder' : sk.m === 'fire' ? 'meteor' : sk.m === 'ice' ? 'icestorm' : 'cyclone';
      G.vfx.push({ type: kind, x: tx, y: ty, r: sk.radius, t: 0, dur: 0.6, color });
      G.schedule(0.25, () => { for (const e of G.enemiesNear(P, tx, ty, sk.radius)) G.hit(P, e, mul, dt, eff, o); });
      break;
    }
    case 'rain': {
      const tx = tgt.x, ty = tgt.y;
      for (let i = 0; i < sk.ticks; i++) G.schedule(0.15 + i * 0.5, () => {
        G.vfx.push({ type: 'arrowrain', x: tx, y: ty, r: sk.radius, t: 0, dur: 0.45, color });
        for (const e of G.enemiesNear(P, tx, ty, sk.radius)) G.hit(P, e, mul, dt, eff, o);
      });
      break;
    }
    case 'proj':
      G.fireProj(P, tgt, { mul, dt, eff, o, color, kind: sk.m === 'bow' ? 'arrow' : sk.m, range: G.skillRange(sk) * 1.4 });
      break;
    case 'multiProj':
      for (let i = 0; i < sk.count; i++) {
        const a = ang + (i - (sk.count - 1) / 2) * sk.spread;
        G.fireProj(P, i === 1 ? tgt : null, { mul, dt, eff, o, color, kind: 'arrow', ang: a, range: G.skillRange(sk) * 1.3 });
      }
      break;
    case 'pierce':
      G.fireProj(P, null, { mul, dt, eff, o, color, kind: 'arrow', ang, pierce: true, range: G.skillRange(sk) * 1.2, speed: 700, big: true });
      break;
    case 'instant':
      G.hit(P, tgt, mul, dt, eff, o);
      G.vfx.push({ type: 'bolt', x: P.x, y: P.y - 30, x2: tgt.x, y2: tgt.y - 20, t: 0, dur: 0.25, color });
      break;
    case 'chain': {
      const hitSet = new Set(); let cur = tgt, prev = { x: P.x, y: P.y - 30 };
      for (let j = 0; j < sk.jumps && cur; j++) {
        hitSet.add(cur.id); const c = cur, p = prev;
        G.schedule(j * 0.08, () => { G.hit(P, c, mul * (1 - j * 0.1), dt, eff, o); G.vfx.push({ type: 'bolt', x: p.x, y: p.y, x2: c.x, y2: c.y - 20, t: 0, dur: 0.25, color }); });
        prev = { x: cur.x, y: cur.y - 20 };
        let best = null, bd = 170;
        for (const e of G.enemiesNear(P, cur.x, cur.y, 170)) { if (hitSet.has(e.id)) continue; const d = G.dist(cur, e); if (d < bd) { bd = d; best = e; } }
        cur = best;
      }
      break;
    }
  }
};

G.fireProj = function (src, tgt, p) {
  const ang = p.ang != null ? p.ang : G.angleTo(src, tgt);
  const sp = p.speed || 520;
  G.W.projs.push({ x: src.x + Math.cos(ang) * 14, y: src.y - 24, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp, speed: sp, src, team: src.team, tgt,
    mul: p.mul, dt: p.dt, eff: p.eff, o: p.o || {}, color: p.color || '#fff', kind: p.kind || 'orb', range: p.range || 400, traveled: 0, pierce: p.pierce, hitSet: new Set(), big: p.big, raw: p.raw });
};

G.updateProjs = function (dt) {
  const W = G.W;
  for (const pr of W.projs) {
    if (pr.tgt && G.targetable(pr.tgt)) { // dẫn hướng nhẹ
      const a = Math.atan2(pr.tgt.y - 20 - pr.y, pr.tgt.x - pr.x), cur = Math.atan2(pr.vy, pr.vx);
      const na = cur + G.clamp(G.angDiff(cur, a), -6 * dt, 6 * dt);
      pr.vx = Math.cos(na) * pr.speed; pr.vy = Math.sin(na) * pr.speed;
    }
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.traveled += pr.speed * dt;
    if (pr.traveled > pr.range) { pr.dead = true; continue; }
    for (const e of W.ents) {
      if (!G.targetable(e) || e.team === pr.team || e.team === 'neutral' || pr.hitSet.has(e.id)) continue;
      if (pr.src.kind === 'monster' && !pr.src.def.thief && (e.kind === 'cart' || e.kind === 'pack')) continue;
      if (G.dist2(pr.x, pr.y, e.x, e.y - 18) < e.r + (pr.big ? 12 : 7)) {
        pr.hitSet.add(e.id);
        if (pr.raw) G.monsterHit(pr.src, e, pr.mul); else G.hit(pr.src, e, pr.mul, pr.dt, pr.eff, pr.o);
        if (pr.kind === 'fire' || pr.kind === 'ice' || pr.kind === 'light') G.vfx.push({ type: 'burst', x: pr.x, y: pr.y, t: 0, dur: 0.3, color: pr.color, r: 22 });
        if (!pr.pierce) { pr.dead = true; break; }
      }
    }
  }
  W.projs = W.projs.filter((p) => !p.dead);
};

G.nearestEnemy = function (src, maxD, filter) {
  let best = null, bd = maxD;
  for (const e of G.W.ents) {
    if (!G.targetable(e) || !G.isEnemy(src, e)) continue;
    if (e.kind === 'cart' && src.kind === 'player' && G.S.job.cur !== 'thief') continue;
    if (filter && !filter(e)) continue;
    const d = G.dist(src, e); if (d < bd) { bd = d; best = e; }
  }
  return best;
};

// Đòn của quái (dùng chỉ số atk)
G.monsterHit = function (m, tgt, mul) {
  if (!G.targetable(tgt)) return;
  const r = G.computeHit(m, tgt, mul || 1, 'p');
  if (r.miss) { G.floatText(tgt.x, tgt.y - 40, 'Né', '#ccc', 13); return; }
  if (r.block) { G.floatText(tgt.x, tgt.y - 40, 'Đỡ', '#9cf', 14); G.sfx('block'); return; }
  G.applyDamage(tgt, r.dmg, m, r.crit);
};

// Vùng cảnh báo (skill boss)
G.telegraph = function (src, x, y, r, delay, mul, eff) {
  G.W.tele.push({ src, x, y, r, t: 0, dur: delay, mul, eff });
};
G.updateTele = function (dt) {
  for (const t of G.W.tele) {
    t.t += dt;
    if (t.t >= t.dur) {
      t.done = true;
      if (t.src.dead) continue;
      G.vfx.push({ type: 'blast', x: t.x, y: t.y, r: t.r, t: 0, dur: 0.4, color: t.src.def.c2 });
      for (const e of G.W.ents) if (G.targetable(e) && G.isEnemy(t.src, e) && G.dist2(t.x, t.y, e.x, e.y) < t.r + e.r * 0.5) {
        G.monsterHit(t.src, e, t.mul); if (t.eff && e.hp > 0) G.applyEffect(e, t.eff, t.src);
      }
      G.shake = 6;
    }
  }
  G.W.tele = G.W.tele.filter((t) => !t.done);
};
