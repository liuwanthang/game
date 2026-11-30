// ===== Vòng lặp chính, khu vực, điều khiển, vẽ =====
G.time = 0; G.shake = 0; G.mapCache = {};
G.keys = {};

G.getMap = function (zi) { return G.mapCache[zi] || (G.mapCache[zi] = G.buildZone(zi)); };

G.start = function (S) {
  G.S = S; G.time = 0;
  G.W = { zone: null, ents: [], projs: [], drops: [], tele: [] };
  G.trade.pack = null; G.trade.cart = null; G.trade.allies = [];
  const P = G.makePlayer();
  G.ui.enterGame();
  let zi = S.zone || 0, x = S.x, y = S.y;
  const m = G.getMap(zi);
  if (!x || !y || x > m.w || y > m.h) { x = m.w / 2 + 120; y = m.h / 2; }
  G.enterZone(zi, x, y, []);
  if (S.job.contract) G.trade.spawnCart();
  G.quests.checkAvailable();
  G.running = true; G.lastFrame = performance.now(); G.lastSaveAt = performance.now();
  requestAnimationFrame(G.frame);
  if (!G.store.ok) G.toast('Trình duyệt chặn lưu trữ ở trang này. Hãy dùng nút Sao lưu trong Cài đặt (⚙) để giữ tiến trình.', 'bad');
};

G.enterZone = function (zi, x, y, carry) {
  const S = G.S, P = G.P, W = G.W;
  const m = G.getMap(zi);
  if (W.zone) for (const e of W.ents) if (e !== P && !carry.includes(e)) e.zoneLeft = true;
  W.zone = m; W.projs = []; W.drops = []; W.tele = []; G.later = []; G.vfx = []; G.texts = [];
  P.x = x; P.y = y; P.moveTo = null; P.target = null; P.pending = null; P.autoAttack = false;
  W.ents = [P];
  for (const e of carry) { e.x = x + G.rand(-50, 50); e.y = y + G.rand(-40, 40); e.zoneLeft = false; e.target = null; W.ents.push(e); }
  S.zone = zi;
  if (m.Z.town) { S.lastTown = zi; S.visited[m.Z.id] = true; }
  // Quái
  for (const sp of m.spawns) { sp.alive = 0; sp.respawnAt = 0; G.fillSpawn(sp); }
  W.eliteAt = G.time + 45; W.bossAt = G.time + 3;
  G.trade.onZoneEnter();
  G.ui.zoneTitle(m.Z.name + (m.Z.town ? '' : `  ·  cấp ${m.Z.lv[0]}–${m.Z.lv[1]}`));
  G.ui.buildMinimap();
  G.requestSave(true);
};

G.fillSpawn = function (sp) {
  const def = G.MONSTERS[sp.mon];
  while (sp.alive < sp.n) {
    const k = G.clamp(sp.prog + G.rand(-0.15, 0.15), 0, 1);
    const lv = Math.round(G.lerp(def.lv[0], def.lv[1], k));
    const m = G.makeMonster(sp.mon, lv, sp.x + G.rand(-60, 60), sp.y + G.rand(-50, 50), sp);
    G.collide(m); m.home = { x: m.x, y: m.y };
    G.W.ents.push(m); sp.alive++;
  }
};

G.changeZone = function (zi, side) {
  const carry = G.trade.carryOver();
  const m = G.getMap(zi);
  // đi qua cổng trái → xuất hiện ở cổng phải vùng mới và ngược lại
  const arrive = m.portals.find((p) => p.side === (side === 'L' ? 'R' : 'L'));
  let x = m.w / 2 + 120, y = m.h / 2;
  if (arrive) { x = arrive.side === 'L' ? arrive.x + 90 : arrive.x - 90; y = arrive.y; }
  G.enterZone(zi, x, y, carry);
  G.P.portalLock = G.time + 1;
  G.sfx('portal');
};

G.teleportTown = function (zi) {
  const carry = G.trade.carryOver();
  const m = G.getMap(zi);
  G.enterZone(zi, m.w / 2 + 120, m.h / 2, carry);
  G.sfx('portal');
};

G.onPlayerDeath = function () {
  const S = G.S, P = G.P;
  P.dead = true; P.moveTo = null; P.pending = null; P.autoAttack = false; S.deaths++;
  const loss = Math.round(G.expNeed(S.level) * 0.02); S.exp = Math.max(0, S.exp - loss);
  G.trade.onPlayerDeath();
  G.qa.onDeath();
  if (G.auto.on) { G.auto.on = false; G.auto.returning = null; G.ui.refreshAuto(); }
  G.nav.clear();
  G.sfx('death');
  G.ui.deathDialog(loss);
};
G.respawn = function () {
  const S = G.S, P = G.P;
  P.dead = false; P.hp = Math.round(P.maxHp * 0.5); P.mp = Math.round(P.maxMp * 0.5); P.st = Object.assign(P.st, { slow: 0, stun: 0, freeze: 0, burn: null });
  G.recalc();
  G.teleportTown(S.lastTown || 0);
};

G.requestSave = function (soon) { G.saveDirty = true; if (soon) G.saveSoonAt = performance.now() + 500; };
G.doSave = function () {
  const S = G.S, P = G.P; if (!S || !P) return;
  S.x = Math.round(P.x); S.y = Math.round(P.y); S.hp = Math.round(P.hp); S.mp = Math.round(P.mp);
  G.writeSave(S); G.saveDirty = false; G.saveSoonAt = 0;
  G.ui.savedIndicator();
};

// ---- Âm thanh tổng hợp đơn giản
G.audio = { ctx: null, on: true };
G.sfx = function (name) {
  if (!G.audio.on) return;
  try {
    if (!G.audio.ctx) G.audio.ctx = new (window.AudioContext || window.webkitAudioContext)();
    const ac = G.audio.ctx, t = ac.currentTime;
    const P = { hit: [180, 0.05, 'square', 0.04], hurt: [110, 0.08, 'sawtooth', 0.05], swing: [420, 0.06, 'triangle', 0.03], bow: [700, 0.05, 'triangle', 0.03],
      zap: [900, 0.09, 'sawtooth', 0.03], fire: [140, 0.15, 'sawtooth', 0.04], ice: [1200, 0.08, 'sine', 0.04], coin: [1300, 0.07, 'square', 0.03],
      potion: [520, 0.1, 'sine', 0.05], levelup: [660, 0.35, 'triangle', 0.06], quest: [880, 0.25, 'triangle', 0.05], portal: [300, 0.3, 'sine', 0.05],
      equip: [240, 0.06, 'square', 0.03], block: [1500, 0.04, 'square', 0.03], fail: [150, 0.25, 'square', 0.04], death: [90, 0.6, 'sawtooth', 0.06],
      alarm: [600, 0.3, 'square', 0.04], pick: [1000, 0.04, 'sine', 0.03] }[name];
    if (!P) return;
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = P[2]; o.frequency.setValueAtTime(P[0], t);
    if (name === 'levelup' || name === 'quest') o.frequency.exponentialRampToValueAtTime(P[0] * 2, t + P[1]);
    else o.frequency.exponentialRampToValueAtTime(Math.max(40, P[0] * 0.5), t + P[1]);
    g.gain.setValueAtTime(P[3], t); g.gain.exponentialRampToValueAtTime(0.0001, t + P[1]);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + P[1] + 0.02);
  } catch (e) { /* bỏ qua */ }
};

// ---- Điều khiển
G.cam = { x: 0, y: 0 };
G.screenToWorld = (sx, sy) => ({ x: sx + G.cam.x, y: sy + G.cam.y });
G.pickAt = function (wx, wy) {
  const W = G.W; let best = null, bd = 1e9;
  for (const e of W.ents) {
    if (e.kind === 'player' || e.dead || (e.hp <= 0 && !e.downed)) continue;
    const d = G.dist2(wx, wy, e.x, e.y - e.r);
    if (d < e.r + 14 && d < bd) { bd = d; best = e; }
  }
  if (best) return { ent: best };
  for (const n of W.zone.npcs) if (G.dist2(wx, wy, n.x, n.y - 22) < 26) return { npc: n };
  for (const d of W.drops) if (G.dist2(wx, wy, d.x, d.y) < 18) return { drop: d };
  return null;
};
G.onClick = function (sx, sy) {
  const P = G.P; if (!P || P.dead) return;
  const w = G.screenToWorld(sx, sy), hit = G.pickAt(w.x, w.y);
  P.pending = null;
  if (hit && hit.ent) {
    const e = hit.ent;
    P.target = e;
    if (G.isEnemy(P, e) && !(e.kind === 'cart' && G.S.job.cur !== 'thief')) { P.autoAttack = true; P.moveTo = null; }
    else { P.autoAttack = false; P.moveTo = { x: e.x, y: e.y }; }
  } else if (hit && hit.npc) {
    P.autoAttack = false; P.target = null; P.moveTo = { x: hit.npc.x, y: hit.npc.y + 24, npc: hit.npc };
  } else if (hit && hit.drop) {
    P.autoAttack = false; P.moveTo = { x: hit.drop.x, y: hit.drop.y, pick: hit.drop.id };
  } else {
    P.autoAttack = false; P.moveTo = { x: w.x, y: w.y };
    G.vfx.push({ type: 'click', x: w.x, y: w.y, t: 0, dur: 0.4 });
  }
  if (G.qa.on) G.qa.stop();
  if (G.auto.on && !G.auto.returning) G.auto.toggle(false);
};
G.useHotbar = function (i) {
  const h = G.S.hotbar[i]; if (!h || !G.P || G.P.dead) return;
  if (h.t === 'skill') G.useSkill(h.id);
  else G.useItem(h.id);
};
G.cycleTarget = function () {
  const P = G.P; const list = G.W.ents.filter((e) => G.targetable(e) && e.kind === 'monster' && G.dist(P, e) < 400).sort((a, b) => G.dist(P, a) - G.dist(P, b));
  if (!list.length) return;
  const i = list.indexOf(P.target); P.target = list[(i + 1) % list.length];
};

// ---- Cập nhật người chơi
G.updatePlayer = function (dt) {
  const P = G.P, S = G.S, now = G.time, W = G.W;
  G.updateStatus(P, dt);
  if (P.dead) return;
  // hồi phục
  const town = W.zone.Z.town;
  const inCombat = W.ents.some((e) => e.team === 'enemy' && e.target === P && !e.dead);
  P.hp = Math.min(P.maxHp, P.hp + (P.st.regen + P.maxHp * (P.st.regenPct / 100) + (town ? P.maxHp * 0.06 : inCombat ? 0 : P.maxHp * 0.006)) * dt);
  P.mp = Math.min(P.maxMp, P.mp + (P.maxMp * (town ? 0.06 : 0.012)) * dt);
  // buff hết hạn
  const nb = P.buffs.filter((b) => b.until > now); if (nb.length !== P.buffs.length) { P.buffs = nb; G.recalc(); }
  // vận phù
  if (P.channel) {
    if (P.moving) { P.channel = null; G.toast('Di chuyển làm ngắt Phù Hồi Thành', 'bad'); }
    else if (now >= P.channel.until) { P.channel = null; G.removeItem(S.inv, 'scroll', 1); G.teleportTown(S.lastTown || 0); return; }
  }
  if (G.isCC(P)) { P.moving = false; return; }
  let speed = P.st.speed * (G.trade.hasLoad() && S.job.cur === 'trader' ? 0.8 : 1);
  P.speedNow = speed;
  // bàn phím
  let kx = 0, ky = 0;
  if (G.keys.ArrowLeft || G.keys.KeyA) kx--; if (G.keys.ArrowRight || G.keys.KeyD) kx++;
  if (G.keys.ArrowUp || G.keys.KeyW) ky--; if (G.keys.ArrowDown || G.keys.KeyS) ky++;
  if (kx || ky) {
    const l = Math.hypot(kx, ky); P.moveTo = null; P.pending = null; P.autoAttack = false; P.channel = null;
    if (G.qa.on) G.qa.stop();
    if (G.auto.on && !G.auto.returning) G.auto.toggle(false);
    G.moveToward(P, P.x + (kx / l) * 40, P.y + (ky / l) * 40, dt, speed, 0);
  } else if (P.pending) {
    const sk = G.SKILLS[P.pending.skill]; const t = P.pending.target;
    if (sk.type || sk.shape === 'aoeSelf') { if (G.canCast(P.pending.skill, true)) G.executeSkill(P.pending.skill, null); P.pending = null; }
    else if (!G.targetable(t)) P.pending = null;
    else {
      const rng = G.skillRange(sk) + t.r;
      if (G.dist(P, t) > rng) G.moveToward(P, t.x, t.y, dt, speed, rng * 0.9);
      else { P.moving = false; if (G.canCast(P.pending.skill, true)) G.executeSkill(P.pending.skill, t); P.pending = null; P.autoAttack = true; }
    }
  } else if (P.autoAttack && G.targetable(P.target) && G.isEnemy(P, P.target)) {
    const t = P.target, B = G.BASIC[P.st.wtype];
    const rng = B.range * (P.st.wtype === 'bow' ? 1 + P.st.rangePct / 100 : 1) + t.r;
    if (G.dist(P, t) > rng) G.moveToward(P, t.x, t.y, dt, speed, rng * 0.9);
    else {
      P.moving = false; P.face = t.x >= P.x ? 1 : -1;
      if ((P.cds.basic || 0) <= now) {
        P.cds.basic = now + B.cd * (1 - P.st.haste / 200); P.atkAnim = 0.3;
        if (B.shape === 'proj') G.fireProj(P, t, { mul: 1, dt: 'p', color: '#eee', kind: 'arrow', range: rng * 1.5 });
        else { G.schedule(0.12, () => { if (G.targetable(t)) G.hit(P, t, 1, 'p'); }); G.vfx.push({ type: 'slash', x: P.x, y: P.y - 20, ang: G.angleTo(P, t), t: 0, dur: 0.2, color: '#ffffff', r: 40 }); }
        G.sfx(B.shape === 'proj' ? 'bow' : 'swing');
      }
    }
  } else if (P.moveTo) {
    const mt = P.moveTo;
    const stop = mt.npc ? 6 : 3;
    if (G.moveToward(P, mt.x, mt.y, dt, speed, stop) || (mt.npc && G.dist2(P.x, P.y, mt.npc.x, mt.npc.y) < 46)) {
      P.moving = false; P.moveTo = null;
      if (mt.npc) G.ui.openNpc(mt.npc);
    }
  } else { P.moving = false; if (P.autoAttack && !G.targetable(P.target)) P.autoAttack = false; }
  // nhặt đồ
  for (const d of W.drops) {
    if (G.dist2(P.x, P.y, d.x, d.y) < 28) G.pickDrop(d);
  }
  W.drops = W.drops.filter((d) => !d.taken && d.until > now);
  // cổng
  if (!(P.portalLock > now)) for (const p of W.zone.portals) {
    if (G.dist2(P.x, P.y, p.x, p.y) < 34) {
      if (G.trade.canLeave(p)) { G.changeZone(p.to, p.side); return; }
      P.portalLock = now + 2; P.moveTo = { x: p.x + (p.side === 'L' ? 80 : -80), y: p.y };
    }
  }
};

G.pickDrop = function (d) {
  const S = G.S;
  if (d.taken) return;
  if (d.type === 'gold') { S.gold += d.n; G.floatText(d.x, d.y - 10, `+${d.n} vàng`, '#fd4', 12); G.sfx('coin'); d.taken = true; }
  else if (d.type === 'stack') { const left = G.addStack(S.inv, d.id, d.n); if (left === d.n) { if (!d.warned) { G.toast('Túi đầy', 'bad'); d.warned = true; } return; } d.n = left; if (!left) d.taken = true; G.floatText(d.x, d.y - 10, G.CONSUMABLES[d.id].name, '#ddd', 12); G.sfx('pick'); }
  else if (d.type === 'gear') { if (!G.addGear(S.inv, d.item)) { if (!d.warned) { G.toast('Túi đầy', 'bad'); d.warned = true; } return; } d.taken = true; G.floatText(d.x, d.y - 10, G.itemName(d.item), G.RARITY[d.item.rarity].color, 13); G.sfx('pick'); if (d.item.rarity >= 2) G.toast(`Nhặt được ${G.itemName(d.item)} (${G.RARITY[d.item.rarity].name})`, d.item.rarity >= 3 ? 'event' : 'good'); }
  else if (d.type === 'cargo') { if (G.trade.pickCargo(d)) d.taken = true; else if (!d.warned) { d.warned = true; } }
  G.ui.refreshSoon();
};

G.update = function (dt) {
  const W = G.W, S = G.S, now = G.time;
  S.playTime += dt;
  G.updateEvent();
  // lịch hẹn
  if (G.later.length) { const due = G.later.filter((l) => l.at <= now); G.later = G.later.filter((l) => l.at > now); for (const l of due) l.fn(); }
  G.qa.update(dt);
  G.auto.update(dt);
  G.updatePlayer(dt);
  for (const e of W.ents) {
    if (e === G.P || e.dead) continue;
    if (e.kind === 'monster') G.updateMonster(e, dt);
    else if (e.kind === 'ally') G.updateAlly(e, dt);
  }
  G.trade.update(dt);
  G.updateProjs(dt); G.updateTele(dt);
  // xoá thực thể chết
  W.ents = W.ents.filter((e) => e === G.P || !(e.dead && (e.gone || (G.time - (e.deadAt || 0) > 0.6))));
  // hồi sinh quái
  for (const sp of W.zone.spawns) if (sp.alive < sp.n && now > sp.respawnAt) G.fillSpawn(sp);
  // tinh anh & boss
  const Z = W.zone.Z;
  if (Z.elite && now > W.eliteAt && !W.ents.some((e) => e.isElite && !e.dead)) {
    const sp = G.pick(W.zone.spawns.filter((s) => s.prog > 0.3)) || W.zone.spawns[0];
    if (sp) { const d = G.MONSTERS[Z.elite]; const m = G.makeMonster(Z.elite, d.lv[0], sp.x, sp.y, null); m.isElite = true; W.ents.push(m); G.toast(`Tinh anh xuất hiện: ${d.name}!`, 'event'); }
    W.eliteAt = now + 1e9;
  }
  if (Z.boss && now > W.bossAt && !W.ents.some((e) => e.isBoss && !e.dead)) {
    const d = G.MONSTERS[Z.boss], b = W.zone.bossSpot; const m = G.makeMonster(Z.boss, d.lv[0], b.x, b.y, null); m.isBoss = true; W.ents.push(m); W.bossAt = now + 1e9;
  }
  // hiệu ứng
  for (const v of G.vfx) v.t += dt; G.vfx = G.vfx.filter((v) => v.t < v.dur);
  for (const t of G.texts) { t.t += dt; t.y -= 32 * dt; } G.texts = G.texts.filter((t) => t.t < t.dur);
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 30);
  // lưu
  const pn = performance.now();
  if (pn - G.lastSaveAt > 30000 || (G.saveSoonAt && pn > G.saveSoonAt)) G.doSave();
};

G.frame = function (ts) {
  if (!G.running) return;
  const dt = Math.min(0.05, (ts - G.lastFrame) / 1000); G.lastFrame = ts;
  if (!G.paused) { G.time += dt; G.update(dt); }
  G.render();
  G.ui.tick();
  requestAnimationFrame(G.frame);
};

// ---- Vẽ
G.render = function () {
  const cv = G.canvas, c = G.ctx, W = G.W, P = G.P, m = W.zone, now = G.time;
  const vw = cv.width / G.dpr, vh = cv.height / G.dpr;
  c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
  G.cam.x = G.clamp(P.x - vw / 2, 0, Math.max(0, m.w - vw)); G.cam.y = G.clamp(P.y - vh / 2, 0, Math.max(0, m.h - vh));
  if (m.w < vw) G.cam.x = (m.w - vw) / 2; if (m.h < vh) G.cam.y = (m.h - vh) / 2;
  const sx = G.shake ? G.rand(-G.shake, G.shake) : 0, sy = G.shake ? G.rand(-G.shake, G.shake) : 0;
  c.fillStyle = '#111'; c.fillRect(0, 0, vw, vh);
  c.save(); c.translate(-Math.round(G.cam.x) + sx, -Math.round(G.cam.y) + sy);
  const x0 = Math.max(0, G.cam.x), y0 = Math.max(0, G.cam.y);
  c.drawImage(m.canvas, x0, y0, Math.min(vw, m.w - x0), Math.min(vh, m.h - y0), x0, y0, Math.min(vw, m.w - x0), Math.min(vh, m.h - y0));
  const inView = (x, y, pad = 80) => x > G.cam.x - pad && x < G.cam.x + vw + pad && y > G.cam.y - pad && y < G.cam.y + vh + pad + 60;
  // cổng
  for (const p of m.portals) {
    c.save(); c.translate(p.x, p.y);
    for (let i = 0; i < 3; i++) { c.strokeStyle = `rgba(255,${200 + i * 20},120,${0.6 - i * 0.15})`; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -20, 18 + i * 6 + Math.sin(now * 3 + i) * 2, 30 + i * 6, 0, 0, 6.29); c.stroke(); }
    c.fillStyle = 'rgba(255,230,160,0.25)'; c.beginPath(); c.ellipse(0, -20, 16, 28, 0, 0, 6.29); c.fill();
    c.restore();
    c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff'; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.lineWidth = 3;
    const label = (p.side === 'L' ? '◀ ' : '') + G.ZONES[p.to].name + (p.side === 'R' ? ' ▶' : '');
    c.strokeText(label, p.x + (p.side === 'L' ? 50 : -50), p.y - 62); c.fillText(label, p.x + (p.side === 'L' ? 50 : -50), p.y - 62);
  }
  // vùng cảnh báo
  for (const t of W.tele) {
    const k = t.t / t.dur;
    c.fillStyle = 'rgba(220,30,30,0.18)'; c.beginPath(); c.ellipse(t.x, t.y, t.r, t.r * 0.55, 0, 0, 6.29); c.fill();
    c.fillStyle = 'rgba(255,60,40,0.35)'; c.beginPath(); c.ellipse(t.x, t.y, t.r * k, t.r * 0.55 * k, 0, 0, 6.29); c.fill();
    c.strokeStyle = 'rgba(255,80,60,0.9)'; c.lineWidth = 2; c.beginPath(); c.ellipse(t.x, t.y, t.r, t.r * 0.55, 0, 0, 6.29); c.stroke();
  }
  // đồ rơi
  for (const d of W.drops) {
    if (!inView(d.x, d.y)) continue;
    const bob = Math.sin(now * 4 + d.x) * 2;
    if (d.type === 'gold') { c.fillStyle = '#f2c230'; c.beginPath(); c.ellipse(d.x, d.y - 4 + bob, 6, 4, 0, 0, 6.29); c.fill(); c.fillStyle = '#fff3a0'; c.fillRect(d.x - 2, d.y - 6 + bob, 3, 2); }
    else if (d.type === 'cargo') { c.fillStyle = '#b08040'; c.fillRect(d.x - 9, d.y - 16 + bob, 18, 14); c.strokeStyle = '#ffe070'; c.lineWidth = 2; c.strokeRect(d.x - 9, d.y - 16 + bob, 18, 14); }
    else {
      const it = d.type === 'gear' ? d.item : { stack: true, id: d.id };
      const col = d.type === 'gear' ? G.RARITY[d.item.rarity].color : '#ddd';
      if (d.type === 'gear' && d.item.rarity >= 2) { c.fillStyle = col + '55'; c.beginPath(); c.arc(d.x, d.y - 8, 16 + Math.sin(now * 5) * 2, 0, 6.29); c.fill(); }
      const img = G.iconImg(it); if (img) c.drawImage(img, d.x - 11, d.y - 20 + bob, 22, 22);
      c.strokeStyle = col; c.lineWidth = 1.5; c.strokeRect(d.x - 11, d.y - 20 + bob, 22, 22);
    }
  }
  // mục tiêu
  if (P.target && G.targetable(P.target)) {
    const t = P.target; c.strokeStyle = G.isEnemy(P, t) ? '#ff4a3a' : '#5fd'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(t.x, t.y, t.r * 1.4, t.r * 0.55, 0, 0, 6.29); c.stroke();
  }
  // thực thể + đồ trang trí sắp theo y
  const list = [];
  for (const p of m.props) if (inView(p.x, p.y, 140)) list.push({ y: p.y, p });
  for (const e of W.ents) if (inView(e.x, e.y)) list.push({ y: e.y, e });
  for (const n of m.npcs) if (inView(n.x, n.y)) list.push({ y: n.y, n });
  list.sort((a, b) => a.y - b.y);
  for (const it of list) {
    if (it.p) G.drawProp(c, it.p);
    else if (it.n) G.drawNPC(c, it.n, now);
    else G.drawEntity(c, it.e, now);
  }
  // đạn
  for (const pr of W.projs) G.drawProj(c, pr, now);
  // hiệu ứng
  for (const v of G.vfx) G.drawVfx(c, v, now);
  // tên, thanh máu
  c.textAlign = 'center';
  for (const n of m.npcs) if (inView(n.x, n.y)) {
    c.font = 'bold 12px sans-serif'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.75)';
    c.strokeText(n.name, n.x, n.y - 58); c.fillStyle = '#ffe08a'; c.fillText(n.name, n.x, n.y - 58);
    c.font = '10px sans-serif'; c.strokeText(G.ROLE_LABEL[n.role], n.x, n.y - 70); c.fillStyle = '#cfe'; c.fillText(G.ROLE_LABEL[n.role], n.x, n.y - 70);
    if (n.role === 'quest') { const q = G.quests.current(); const nx = G.quests.next(); const mark = (q && q.giver === m.Z.id && G.quests.isComplete(q)) ? '?' : (nx && nx.giver === m.Z.id && G.S.level >= nx.lv) ? '!' : ''; if (mark) { c.font = 'bold 22px serif'; c.fillStyle = '#ffd23a'; c.strokeText(mark, n.x, n.y - 82); c.fillText(mark, n.x, n.y - 82); } }
  }
  for (const e of W.ents) if (inView(e.x, e.y) && !e.dead && e !== P) G.drawBars(c, e);
  // chữ nổi
  for (const t of G.texts) {
    c.globalAlpha = 1 - t.t / t.dur; c.font = `bold ${t.size}px sans-serif`; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.8)';
    c.strokeText(t.text, t.x, t.y); c.fillStyle = t.color; c.fillText(t.text, t.x, t.y);
  }
  c.globalAlpha = 1;
  c.restore();
  G.ui.drawMinimap();
};

G._iconImgs = {};
G.iconImg = function (it) {
  const url = G.iconFor(it); if (G._iconImgs[url]) return G._iconImgs[url].complete ? G._iconImgs[url] : null;
  const im = new Image(); im.src = url; G._iconImgs[url] = im; return null;
};

G.drawEntity = function (c, e, now) {
  if (e.kind === 'player') {
    if (e.dead) { c.globalAlpha = 0.5; }
    G.drawHumanoid(c, e.x, e.y, e.look, { face: e.face, walk: e.walk, moving: e.moving, atk: e.atkAnim > 0 ? 1 - e.atkAnim / 0.3 : -1, scale: 1.1, flash: e.flash > 0, now });
    c.globalAlpha = 1;
    // hào quang buff
    if (e.buffs.length) { c.strokeStyle = e.buffs[e.buffs.length - 1].color + '88'; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, e.y, 20, 7, 0, now * 2, now * 2 + 4.5); c.stroke(); }
    if (G.isCC(e)) G.drawCC(c, e);
    if (e.channel) { const k = 1 - (e.channel.until - G.time) / e.channel.total; c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(e.x - 25, e.y + 8, 50, 6); c.fillStyle = '#ffd23a'; c.fillRect(e.x - 25, e.y + 8, 50 * k, 6); }
    c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.75)';
    const nm = `${e.name}`; c.strokeText(nm, e.x, e.y - 60); c.fillStyle = '#9fe0ff'; c.fillText(nm, e.x, e.y - 60);
    if (G.S.job.cur !== 'none' && G.S.job.active) { c.font = '10px sans-serif'; const jn = `[${G.JOB_NAME[G.S.job.cur]}]`; c.strokeText(jn, e.x, e.y - 72); c.fillStyle = G.S.job.cur === 'thief' ? '#ff8a7a' : G.JOB_COLOR[G.S.job.cur]; c.fillText(jn, e.x, e.y - 72); }
    return;
  }
  if (e.kind === 'pack' || e.kind === 'cart') {
    if (e.downed) c.globalAlpha = 0.5;
    G.drawPack(c, e, now); c.globalAlpha = 1;
    if (e.waiting) { c.font = 'bold 11px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffd23a'; c.fillText('Chờ bảo tiêu...', e.x, e.y - 72); }
    return;
  }
  if (e.kind === 'ally') {
    const L = { skin: '#d8b08a', hair: '#1a1a1a', chest: { color: '#2a4a7a', mat: 'leather', tier: 3 }, legs: { color: '#2a2a3a' }, feet: { color: '#2a2a2a', tier: 1 }, head: { color: '#e0c040', tier: 2 }, weapon: { type: 'spear', tier: 3, plus: 0, color: '#ccc' } };
    G.drawHumanoid(c, e.x, e.y, L, { face: e.face, walk: e.walk, moving: e.moving, atk: e.atkAnim > 0 ? 1 - e.atkAnim / 0.3 : -1, scale: 1, flash: e.flash > 0, now });
    return;
  }
  if (e.dead) c.globalAlpha = Math.max(0, 1 - (G.time - e.deadAt) / 0.6);
  if (e.flash > 0) c.filter = 'brightness(2)';
  G.drawMonster(c, e, now);
  c.filter = 'none'; c.globalAlpha = 1;
  if (G.isCC(e)) G.drawCC(c, e);
  if ((e.st.slow || 0) > G.time) { c.fillStyle = 'rgba(150,210,255,0.35)'; c.beginPath(); c.ellipse(e.x, e.y, e.r, e.r * 0.4, 0, 0, 6.29); c.fill(); }
  if (e.st.burn && e.st.burn.until > G.time) { c.fillStyle = `rgba(255,${100 + Math.random() * 80},20,0.7)`; c.beginPath(); c.arc(e.x + G.rand(-6, 6), e.y - e.r * 2 + G.rand(-4, 4), 3, 0, 6.29); c.fill(); }
  if (e.carrying) { c.fillStyle = '#b08040'; c.fillRect(e.x - 7, e.y - 48, 14, 10); }
};
G.TALL = { human: 3.9, yeti: 3.2, statue: 3.4, mummy: 3.1, ghost: 3.0, scarecrow: 3.6, crystal: 3.2, spirit: 2.8, camel: 2.6, monkey: 2.4, bird: 2.3 };
G.entHeight = (e) => (e.def && G.TALL[e.def.shape] ? e.r * G.TALL[e.def.shape] : e.kind === 'ally' ? 60 : e.r * 2.6 + 8);
G.drawCC = function (c, e) {
  const fz = (e.st.freeze || 0) > G.time;
  if (fz) { c.fillStyle = 'rgba(170,230,255,0.45)'; c.fillRect(e.x - e.r, e.y - e.r * 3, e.r * 2, e.r * 3); }
  else { c.fillStyle = '#ffe060'; for (let i = 0; i < 3; i++) { const a = G.time * 5 + i * 2.1; c.beginPath(); c.arc(e.x + Math.cos(a) * 10, e.y - e.r * 3.2 + Math.sin(a) * 3, 2.5, 0, 6.29); c.fill(); } }
};
G.drawBars = function (c, e) {
  const show = e === G.P.target || e.hp < e.maxHp || (e.def && (e.def.elite || e.def.boss)) || e.kind === 'cart' || e.kind === 'pack' || e.kind === 'ally';
  if (!show) return;
  const w = e.def && e.def.boss ? 70 : 40, y = e.y - (e.kind === 'cart' ? 70 : G.entHeight(e) + 10);
  c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(e.x - w / 2 - 1, y - 1, w + 2, 6);
  c.fillStyle = e.team === 'player' ? '#4fd06a' : e.def && e.def.boss ? '#ff3a2a' : '#e04a3a';
  c.fillRect(e.x - w / 2, y, w * Math.max(0, e.hp / e.maxHp), 4);
  c.font = (e.def && (e.def.boss || e.def.elite) ? 'bold ' : '') + '11px sans-serif'; c.textAlign = 'center'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.75)';
  let label = e.name, col = '#fff';
  if (e.kind === 'monster') {
    label = `${e.name} Lv${e.lv}`; const diff = e.lv - G.S.level;
    col = e.def.boss ? '#ff6a5a' : e.def.elite ? '#ffd23a' : diff >= 5 ? '#ff6a5a' : diff >= 2 ? '#ffb070' : diff <= -6 ? '#9a9a9a' : '#ffffff';
  } else if (e.kind === 'ally') col = '#8fd0ff';
  else if (e.kind === 'pack' || e.kind === 'cart') col = '#ffe08a';
  c.strokeText(label, e.x, y - 4); c.fillStyle = col; c.fillText(label, e.x, y - 4);
};

G.drawProj = function (c, p, now) {
  const a = Math.atan2(p.vy, p.vx);
  c.save(); c.translate(p.x, p.y); c.rotate(a);
  if (p.kind === 'arrow') {
    c.strokeStyle = p.big ? p.color : '#e8e0c8'; c.lineWidth = p.big ? 3 : 2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(8, 0); c.stroke();
    c.fillStyle = p.color; c.beginPath(); c.moveTo(12, 0); c.lineTo(6, -3); c.lineTo(6, 3); c.fill();
    if (p.big) { c.strokeStyle = p.color + '66'; c.lineWidth = 8; c.beginPath(); c.moveTo(-30, 0); c.lineTo(0, 0); c.stroke(); }
  } else if (p.kind === 'ice') {
    c.fillStyle = '#e8f8ff'; c.beginPath(); c.moveTo(12, 0); c.lineTo(-8, -3); c.lineTo(-8, 3); c.fill();
    c.strokeStyle = p.color + '88'; c.lineWidth = 4; c.beginPath(); c.moveTo(-8, 0); c.lineTo(-22, 0); c.stroke();
  } else if (p.kind === 'fire') {
    c.fillStyle = 'rgba(255,120,20,0.4)'; c.beginPath(); c.ellipse(-8, 0, 16, 7, 0, 0, 6.29); c.fill();
    c.fillStyle = '#ffb040'; c.beginPath(); c.arc(0, 0, 7, 0, 6.29); c.fill(); c.fillStyle = '#fff2c0'; c.beginPath(); c.arc(1, 0, 3, 0, 6.29); c.fill();
  } else {
    c.fillStyle = p.color + '55'; c.beginPath(); c.arc(0, 0, 10, 0, 6.29); c.fill();
    c.fillStyle = p.color; c.beginPath(); c.arc(0, 0, 5, 0, 6.29); c.fill();
  }
  c.restore();
};

G.drawVfx = function (c, v, now) {
  const k = v.t / v.dur, a = 1 - k;
  c.save(); c.globalAlpha = Math.max(0, a);
  switch (v.type) {
    case 'slash': c.strokeStyle = v.color; c.lineWidth = 4 * a + 1; c.beginPath(); c.arc(v.x, v.y, v.r, v.ang - 1 + k * 0.4, v.ang + 1 - k * 0.4); c.stroke(); break;
    case 'cone': c.fillStyle = v.color + '55'; c.beginPath(); c.moveTo(v.x, v.y); c.arc(v.x, v.y, v.r * (0.5 + k * 0.5), v.ang - v.arc / 2, v.ang + v.arc / 2); c.closePath(); c.fill(); break;
    case 'thrust': c.strokeStyle = v.color; c.lineWidth = 6 * a + 1; c.beginPath(); c.moveTo(v.x, v.y); c.lineTo(v.x + Math.cos(v.ang) * v.r * (0.4 + k * 0.6), v.y + Math.sin(v.ang) * v.r * (0.4 + k * 0.6)); c.stroke(); break;
    case 'whirl': c.strokeStyle = v.color; c.lineWidth = 5; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(v.x, v.y - 10, v.r * (0.6 + k * 0.4), v.r * 0.45 * (0.6 + k * 0.4), 0, k * 8 + i * 2, k * 8 + i * 2 + 1.2); c.stroke(); } break;
    case 'frost': c.fillStyle = 'rgba(170,230,255,0.35)'; c.beginPath(); c.ellipse(v.x, v.y, v.r * k, v.r * 0.5 * k, 0, 0, 6.29); c.fill();
      c.fillStyle = '#e8f8ff'; for (let i = 0; i < 8; i++) { const ang = i * 0.785; c.save(); c.translate(v.x + Math.cos(ang) * v.r * k * 0.8, v.y + Math.sin(ang) * v.r * 0.4 * k * 0.8); c.beginPath(); c.moveTo(0, -14); c.lineTo(4, 0); c.lineTo(-4, 0); c.fill(); c.restore(); } break;
    case 'firering': c.strokeStyle = '#ff8a2a'; c.lineWidth = 10 * a + 2; c.beginPath(); c.ellipse(v.x, v.y, v.r * k, v.r * 0.5 * k, 0, 0, 6.29); c.stroke();
      c.fillStyle = 'rgba(255,200,60,0.25)'; c.beginPath(); c.ellipse(v.x, v.y, v.r * k, v.r * 0.5 * k, 0, 0, 6.29); c.fill(); break;
    case 'thunder': case 'bolt': {
      const x1 = v.type === 'thunder' ? v.x + G.rand(-10, 10) : v.x, y1 = v.type === 'thunder' ? v.y - 320 : v.y, x2 = v.type === 'thunder' ? v.x : v.x2, y2 = v.type === 'thunder' ? v.y : v.y2;
      c.strokeStyle = v.color; c.lineWidth = 3; c.shadowColor = v.color; c.shadowBlur = 12; c.beginPath(); c.moveTo(x1, y1);
      for (let i = 1; i < 8; i++) c.lineTo(G.lerp(x1, x2, i / 8) + G.rand(-12, 12), G.lerp(y1, y2, i / 8) + G.rand(-6, 6));
      c.lineTo(x2, y2); c.stroke();
      if (v.type === 'thunder') { c.fillStyle = v.color + '44'; c.beginPath(); c.ellipse(v.x, v.y, v.r, v.r * 0.5, 0, 0, 6.29); c.fill(); }
      break;
    }
    case 'meteor': { const fy = v.y - 300 * (1 - Math.min(1, k * 2.5));
      if (k < 0.4) { c.fillStyle = '#ffb040'; c.beginPath(); c.arc(v.x + (1 - k * 2.5) * 80, fy, 14, 0, 6.29); c.fill(); c.fillStyle = 'rgba(255,100,20,0.4)'; c.beginPath(); c.arc(v.x + (1 - k * 2.5) * 80 + 14, fy - 20, 20, 0, 6.29); c.fill(); }
      else { c.fillStyle = 'rgba(255,120,30,0.45)'; c.beginPath(); c.ellipse(v.x, v.y, v.r * (k + 0.3), v.r * 0.5 * (k + 0.3), 0, 0, 6.29); c.fill(); }
      break; }
    case 'icestorm': c.fillStyle = 'rgba(160,220,255,0.3)'; c.beginPath(); c.ellipse(v.x, v.y, v.r, v.r * 0.5, 0, 0, 6.29); c.fill();
      c.strokeStyle = '#e8f8ff'; c.lineWidth = 2; for (let i = 0; i < 10; i++) { const xx = v.x + G.rand(-v.r, v.r) * 0.8, yy = v.y + G.rand(-v.r, v.r) * 0.4; c.beginPath(); c.moveTo(xx - 6, yy - 30); c.lineTo(xx, yy); c.stroke(); } break;
    case 'cyclone': c.strokeStyle = v.color; c.lineWidth = 3; for (let i = 0; i < 4; i++) { c.beginPath(); c.ellipse(v.x, v.y - i * 14, v.r * (1 - i * 0.2), v.r * 0.3 * (1 - i * 0.2), 0, now * 10 + i, now * 10 + i + 4); c.stroke(); } break;
    case 'arrowrain': c.strokeStyle = '#e8e0c8'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const xx = v.x + G.rand(-v.r, v.r) * 0.8, yy = v.y + G.rand(-v.r, v.r) * 0.4; c.beginPath(); c.moveTo(xx + 8, yy - 26); c.lineTo(xx, yy); c.stroke(); }
      c.strokeStyle = v.color + '88'; c.beginPath(); c.ellipse(v.x, v.y, v.r, v.r * 0.5, 0, 0, 6.29); c.stroke(); break;
    case 'burst': c.fillStyle = v.color; c.beginPath(); c.arc(v.x, v.y, v.r * (0.4 + k), 0, 6.29); c.fill(); break;
    case 'buff': c.strokeStyle = v.color; c.lineWidth = 3; c.beginPath(); c.ellipse(v.x, v.y - k * 50, 22, 8, 0, 0, 6.29); c.stroke(); c.beginPath(); c.ellipse(v.x, v.y - k * 25, 26, 9, 0, 0, 6.29); c.stroke(); break;
    case 'levelup': c.fillStyle = 'rgba(255,230,120,0.35)'; c.fillRect(v.x - 22, v.y - 200 * k - 40, 44, 200 * k + 40);
      c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#ffe070'; c.fillText('LÊN CẤP!', v.x, v.y - 80 - k * 30); break;
    case 'poof': c.fillStyle = v.color || '#ccc'; for (let i = 0; i < 6; i++) { const ang = i * 1.05; c.beginPath(); c.arc(v.x + Math.cos(ang) * 20 * k, v.y + Math.sin(ang) * 12 * k, 5 * a, 0, 6.29); c.fill(); } break;
    case 'blast': c.fillStyle = (v.color || '#f40') + '66'; c.beginPath(); c.ellipse(v.x, v.y, v.r, v.r * 0.55, 0, 0, 6.29); c.fill(); break;
    case 'alert': c.font = 'bold 26px serif'; c.textAlign = 'center'; c.fillStyle = '#ff4a3a'; c.fillText('!', v.x, v.y - k * 20); break;
    case 'click': c.strokeStyle = '#ffe070'; c.lineWidth = 2; c.beginPath(); c.ellipse(v.x, v.y, 12 * (1 - k * 0.5), 5 * (1 - k * 0.5), 0, 0, 6.29); c.stroke(); break;
  }
  c.restore();
};
