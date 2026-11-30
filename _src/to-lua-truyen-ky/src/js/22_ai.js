// ===== Di chuyển, va chạm, AI =====
G.collide = function (e) {
  const m = G.W.zone;
  for (const o of m.obstacles) {
    if (o.rect) {
      const cx = G.clamp(e.x, o.x, o.x + o.w), cy = G.clamp(e.y, o.y, o.y + o.h);
      const dx = e.x - cx, dy = e.y - cy, d = Math.hypot(dx, dy), rr = e.r * 0.7;
      if (d < rr) {
        if (d > 0.01) { e.x = cx + (dx / d) * rr; e.y = cy + (dy / d) * rr; }
        else { e.y = o.y + o.h + rr; }
      }
    } else {
      const sx = o.rx || 1;
      const dx = (e.x - o.x) / sx, dy = e.y - o.y, d = Math.hypot(dx, dy), rr = o.r + e.r * 0.6;
      if (d < rr && d > 0.01) { e.x = o.x + (dx / d) * rr * sx; e.y = o.y + (dy / d) * rr; }
    }
  }
  e.x = G.clamp(e.x, e.r, m.w - e.r); e.y = G.clamp(e.y, e.r + 20, m.h - e.r);
};

G.moveToward = function (e, tx, ty, dt, speed, stopAt = 2) {
  const dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy);
  if (d <= stopAt) { e.moving = false; return true; }
  let sp = speed;
  if ((e.st.slow || 0) > G.time) sp *= 0.5;
  const step = Math.min(d - stopAt + 0.01, sp * dt);
  const ox = e.x, oy = e.y;
  e.x += (dx / d) * step; e.y += (dy / d) * step;
  G.collide(e);
  // nếu bị kẹt, thử trượt vuông góc
  if (Math.hypot(e.x - ox, e.y - oy) < step * 0.25) {
    const s = e.stuckSide || (e.stuckSide = Math.random() < 0.5 ? 1 : -1);
    e.x = ox + (-dy / d) * step * s; e.y = oy + (dx / d) * step * s; G.collide(e);
  } else e.stuckSide = 0;
  // kẹt lâu giữa các vật cản: lách qua chỗ trống theo hướng muốn đi
  const mz = G.W.zone; if (tx > e.r + 2 && ty > e.r + 22 && tx < mz.w - e.r - 2 && ty < mz.h - e.r - 2 && Math.hypot(e.x - ox, e.y - oy) < step * 0.3) { e._stk = (e._stk || 0) + dt; if (e._stk > 1.2) { e._stk = 0; G.unstick(e, Math.atan2(dy, dx)); } }
  else e._stk = 0;
  if (Math.abs(dx) > 1) e.face = dx > 0 ? 1 : -1;
  e.moving = true; e.walk += dt * 10 * (sp / 150);
  return false;
};

G.updateStatus = function (e, dt) {
  const b = e.st.burn;
  if (b && b.until > G.time && G.time >= b.next) {
    b.next += 1;
    G.applyDamage(e, b.dps, b.src && !b.src.dead ? b.src : null, false);
  } else if (b && b.until <= G.time) e.st.burn = null;
  if (e.flash > 0) e.flash -= dt;
  if (e.atkAnim > 0) e.atkAnim -= dt;
};

G.attackRange = (m, t) => (m.def.ranged ? m.def.ranged : m.r + t.r + (m.def.weapon === 'spear' ? 26 : 12));

G.monsterAttack = function (m, t) {
  const now = G.time;
  if ((m.cds.atk || 0) > now) return;
  m.cds.atk = now + (m.def.boss ? 1.3 : m.def.ranged ? 2.0 : 1.6);
  m.atkAnim = 0.3; m.face = t.x >= m.x ? 1 : -1;
  if (m.def.ranged) {
    G.fireProj(m, t, { raw: true, mul: 1, color: m.def.proj || '#fff', kind: 'orb', range: m.def.ranged * 1.5, speed: 360 });
  } else {
    G.schedule(0.15, () => { if (!m.dead && G.targetable(t) && G.dist(m, t) < G.attackRange(m, t) * 1.4) G.monsterHit(m, t, 1); });
  }
};

G.monsterSkill = function (m, t) {
  const now = G.time, d = m.def;
  if (!d.skills || (m.cds.skill || 0) > now || G.dist(m, t) > 320) return false;
  m.cds.skill = now + (d.boss ? G.rand(5.5, 8.5) : G.rand(8, 12));
  const sk = G.pick(d.skills);
  if (sk === 'nova') { const R = 70 + m.r * 2.4; G.telegraph(m, m.x, m.y, R, 1.2, 2.2, d.c2 === '#ff5a1f' ? { burn: 3 } : null); }
  else if (sk === 'meteor') { for (let i = 0; i < 3; i++) G.telegraph(m, t.x + (i ? G.rand(-90, 90) : 0), t.y + (i ? G.rand(-70, 70) : 0), 66, 1.4 + i * 0.2, 1.8); }
  else if (sk === 'summon' && d.minion) {
    const alive = G.W.ents.filter((e) => e.summoner === m.id && !e.dead).length;
    if (alive < 6) for (let i = 0; i < 3; i++) {
      const s = G.makeMonster(d.minion, Math.max(1, m.lv - 3), m.x + G.rand(-90, 90), m.y + G.rand(-90, 90), null);
      s.summoner = m.id; s.state = 'chase'; s.target = t; s.aggressive = true; s.temp = true; G.W.ents.push(s);
      G.vfx.push({ type: 'poof', x: s.x, y: s.y - 10, t: 0, dur: 0.5, color: '#444' });
    }
    G.floatText(m.x, m.y - 70, 'Triệu hồi!', '#f88', 14);
  } else if (sk === 'charge') {
    m.charge = { until: now + 0.55, ang: G.angleTo(m, t) }; G.floatText(m.x, m.y - 70, 'Lao tới!', '#f88', 14);
  } else if (sk === 'spit') {
    const a = G.angleTo(m, t);
    for (let i = -2; i <= 2; i++) G.fireProj(m, null, { raw: true, mul: 0.8, color: '#9f4', kind: 'orb', ang: a + i * 0.25, range: 320, speed: 340 });
  } else return false;
  return true;
};

G.findAggroTarget = function (m, rad) {
  let best = null, bd = rad;
  for (const e of G.W.ents) {
    if (!G.targetable(e) || e.team !== 'player') continue;
    if (e.kind === 'cart' || e.kind === 'pack') continue;
    const d = G.dist(m, e); if (d < bd) { bd = d; best = e; }
  }
  return best;
};

G.updateMonster = function (m, dt) {
  G.updateStatus(m, dt);
  if (m.dead) return;
  if (G.isCC(m)) { m.moving = false; return; }
  const now = G.time;
  if (m.def.thief) return G.updateThief(m, dt);
  if (m.charge) {
    if (now < m.charge.until) { m.x += Math.cos(m.charge.ang) * 520 * dt; m.y += Math.sin(m.charge.ang) * 520 * dt; G.collide(m); m.moving = true; m.walk += dt * 20;
      for (const e of G.W.ents) if (e.team === 'player' && G.targetable(e) && !m.charge.hit && G.dist(m, e) < m.r + e.r + 8) { m.charge.hit = true; G.monsterHit(m, e, 1.6); if (e.hp > 0) G.applyEffect(e, { stun: 1 }, m); }
      return; }
    m.charge = null;
  }
  if (m.state === 'idle') {
    if (m.aggressive || m.def.hunter) { const t = G.findAggroTarget(m, m.def.hunter ? 420 : 130); if (t) { m.target = t; m.state = 'chase'; } }
    if (now > m.wander) {
      m.wander = now + G.rand(2, 5);
      m.wanderTo = { x: m.home.x + G.rand(-70, 70), y: m.home.y + G.rand(-60, 60) };
    }
    if (m.wanderTo) { if (G.moveToward(m, m.wanderTo.x, m.wanderTo.y, dt, m.speed * 0.45, 3)) m.wanderTo = null; } else m.moving = false;
    return;
  }
  if (m.state === 'return') {
    m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25 * dt);
    if (G.moveToward(m, m.home.x, m.home.y, dt, m.speed * 1.4, 6)) { m.state = 'idle'; m.hate = {}; m.hitByPlayer = false; }
    return;
  }
  // chase
  let t = m.target;
  if (!G.targetable(t) || (t.zoneLeft)) { m.target = null; m.state = m.temp || m.def.hunter ? 'idle' : 'return'; if (m.def.hunter) m.home = { x: m.x, y: m.y }; return; }
  const leash = m.def.boss ? 700 : m.temp || m.def.hunter ? 2000 : 520;
  if (G.dist2(m.x, m.y, m.home.x, m.home.y) > leash) { m.state = 'return'; m.target = null; return; }
  if (G.monsterSkill(m, t)) return;
  const rng = G.attackRange(m, t), d = G.dist(m, t);
  if (d > rng) G.moveToward(m, t.x, t.y, dt, m.speed, rng * 0.85);
  else { m.moving = false; m.face = t.x >= m.x ? 1 : -1; G.monsterAttack(m, t); }
};

// Đạo tặc: ưu tiên hàng hoá, nhặt túi hàng rồi bỏ chạy
G.updateThief = function (m, dt) {
  const W = G.W, P = G.P;
  if (m.carrying) {
    const ex = m.fleeTo.x, ey = m.fleeTo.y;
    G.moveToward(m, ex, ey, dt, m.speed * 1.05, 4);
    if (G.dist2(m.x, m.y, ex, ey) < 30 || G.dist(m, P) > 900) {
      m.dead = true; m.gone = true;
      G.toast(`Đạo tặc đã tẩu thoát với ${m.carrying.n} kiện hàng!`, 'bad');
      G.trade.cargoLost(m.carrying);
    }
    return;
  }
  // Túi hàng rơi gần?
  let pouch = null, pd = 500;
  for (const d of W.drops) if (d.type === 'cargo' && !d.claimed) { const dd = G.dist2(m.x, m.y, d.x, d.y); if (dd < pd) { pd = dd; pouch = d; } }
  if (pouch) {
    if (G.moveToward(m, pouch.x, pouch.y, dt, m.speed, 8)) {
      pouch.claimed = true; W.drops = W.drops.filter((d) => d !== pouch);
      m.carrying = { n: pouch.n, goods: pouch.goods, pct: pouch.pct, value: pouch.value };
      const left = m.x < W.zone.w / 2; m.fleeTo = { x: left ? 10 : W.zone.w - 10, y: m.y + G.rand(-200, 200) };
      G.floatText(m.x, m.y - 60, 'Cướp được hàng!', '#f66', 14);
    }
    return;
  }
  let t = m.target;
  if (!G.targetable(t)) {
    t = null; let bd = 900;
    for (const e of W.ents) if (G.targetable(e) && e.team === 'player') {
      const pri = e.kind === 'cart' || e.kind === 'pack' ? 0.5 : 1; const d = G.dist(m, e) * pri;
      if (d < bd) { bd = d; t = e; }
    }
    m.target = t;
  }
  if (!t) { m.moving = false; return; }
  const rng = G.attackRange(m, t), d = G.dist(m, t);
  if (d > rng) G.moveToward(m, t.x, t.y, dt, m.speed, rng * 0.85);
  else { m.moving = false; G.monsterAttack(m, t); }
};

// Đồng minh (tiêu sư thuê, tiêu sư hộ tống)
G.updateAlly = function (a, dt) {
  G.updateStatus(a, dt);
  if (a.dead || G.isCC(a)) return;
  const L = a.leader && !a.leader.dead ? a.leader : G.P;
  let t = a.target;
  if (!G.targetable(t) || G.dist(L, t) > 320) {
    t = null; let bd = 260;
    for (const e of G.W.ents) if (G.targetable(e) && e.team === 'enemy') { const d = G.dist(L, e); if (d < bd) { bd = d; t = e; } }
    a.target = t;
  }
  if (t) {
    const rng = a.r + t.r + 26, d = G.dist(a, t);
    if (d > rng) G.moveToward(a, t.x, t.y, dt, a.speed, rng * 0.85);
    else if ((a.cds.atk || 0) <= G.time) { a.cds.atk = G.time + 1.3; a.atkAnim = 0.3; a.face = t.x >= a.x ? 1 : -1; G.monsterHit(a, t, 1); }
    else a.moving = false;
  } else {
    const ang = (a.slotAng != null ? a.slotAng : (a.slotAng = G.rand(0, 6.28)));
    const fx = L.x + Math.cos(ang) * 55, fy = L.y + Math.sin(ang) * 40;
    if (G.dist2(a.x, a.y, fx, fy) > 20) G.moveToward(a, fx, fy, dt, Math.max(a.speed, (L.speedNow || 150) * 1.15), 4); else a.moving = false;
  }
  a.hp = Math.min(a.maxHp, a.hp + a.maxHp * 0.01 * dt);
};
