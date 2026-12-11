// Di chuyển, đánh, skill, quái, đạn, rơi đồ.

const PLAYER_SPEED = 165;
const PICK_RADIUS = 30;

function addText(x: number, y: number, text: string, color: string, size = 14) {
  if (G.texts.length > 80) G.texts.shift();
  G.texts.push({ x: x + rand(-8, 8), y, text, color, t: 0, size });
}

function aliveMons(): Mon[] { return G.mons.filter((m) => m.state !== 'dead'); }
function monById(id: number): Mon | undefined { return G.mons.find((m) => m.id === id && m.state !== 'dead'); }
function nearestMon(x: number, y: number, maxR: number, near?: { x: number; y: number; r: number }): Mon | null {
  let best: Mon = null, bd = maxR;
  for (const m of G.mons) {
    if (m.state === 'dead') continue;
    if (near && dist(m.x, m.y, near.x, near.y) > near.r) continue;
    const d = dist(x, y, m.x, m.y);
    if (d < bd) { bd = d; best = m; }
  }
  return best;
}
function monsWithin(x: number, y: number, r: number): Mon[] {
  return G.mons.filter((m) => m.state !== 'dead' && dist(x, y, m.x, m.y) <= r + m.size * 0.5);
}

// ---------- Sát thương ----------
function calcDmg(k: number, m: Mon): { dmg: number; crit: boolean } {
  const d = D();
  const raw = Math.max(0.1 * d.atk * k, d.atk * k - m.defn / 2);
  const crit = Math.random() < d.crit;
  const dmg = raw * (crit ? 1.5 : 1) * (1 + d.dmgPct) * rand(0.9, 1.1);
  return { dmg: Math.max(1, Math.round(dmg)), crit };
}
function skillK(id: string): number {
  const s = SKILLS[id];
  return (s.k || 1) * (1 + 0.05 * (skillLevel(G.player, id) - 1));
}
function hitMon(m: Mon, dmg: number, crit: boolean) {
  if (m.state === 'dead') return;
  m.hp -= dmg;
  m.hit = 0.12;
  m.aggro = true;
  if (m.state !== 'return') m.state = 'chase';
  addText(m.x, m.y - m.size - 10, fmt(dmg), crit ? '#ffcc33' : '#ffffff', crit ? 18 : 14);
  const ls = D().lifesteal;
  if (ls > 0) { const p = G.player; p.hp = Math.min(D().maxHp, p.hp + dmg * ls); }
  if (m.hp <= 0) killMon(m);
}
function strike(m: Mon, k: number) { const r = calcDmg(k, m); hitMon(m, r.dmg, r.crit); }

function killMon(m: Mon) {
  const p = G.player;
  m.hp = 0; m.state = 'dead'; m.deadT = 0;
  m.respawnAt = m.once ? Infinity : G.time + (m.boss ? (m.def.respawn || 600) : 8);
  p.kills++;
  let exp = monExp(m.lvl) * (m.elite ? 6 : 1) * (m.boss ? 30 : 1);
  if (p.level - m.lvl > 20) exp *= 0.1;
  exp *= 1 + D().expPct;
  if (m.rift && rift) exp *= RIFT_DIFFS[rift.diff].exp;
  exp = Math.max(1, Math.floor(exp));
  addText(m.x, m.y - m.size - 26, `+${fmt(exp)} EXP`, '#b48aff', 12);
  gainExp(exp);
  if (m.boss && !m.rift) {
    p.bossTimers = p.bossTimers || {};
    p.bossTimers[G.map.def.id] = Date.now() + (m.def.respawn || 600) * 1000;
    toast(`Đã hạ ${m.def.name}!`, 'gold');
    saveSoon();
  }
  rollDrops(m);
  if (m.rift && m.boss && rift) riftWin(m);
}

function stoneForLevel(L: number): string {
  const opts: [string, number][] = [['st_cuong', 10]];
  if (L >= 30) opts.push(['st_linh', 5]);
  if (L >= 80) opts.push(['st_hon', 2.5]);
  if (L >= 130) opts.push(['st_bao', 1.2]);
  let tot = opts.reduce((a, b) => a + b[1], 0), r = Math.random() * tot;
  for (const [id, w] of opts) { if ((r -= w) <= 0) return id; }
  return 'st_cuong';
}

function rollDrops(m: Mon) {
  const mapIndex = MAPS.indexOf(G.map.def);
  const drops: Drop[] = [];
  const add = (d: Partial<Drop>) => drops.push({ id: G.nextId++, x: m.x, y: m.y, t: 0, ...d } as Drop);
  const mult = m.boss ? 10 : m.elite ? 3 : 1;
  if (m.boss || chance(0.6)) add({ gold: Math.max(1, Math.round((2 + m.lvl * 2) * rand(0.8, 1.2) * mult)) });
  if (m.boss) {
    const n = randInt(3, 5);
    for (let i = 0; i < n; i++) {
      const it = randomEquip(m.lvl, true, mapIndex);
      if (i === 0 && it.rarity < 2) { it.rarity = 2; it.opts = rollOpts(it.slot, 2); }
      add({ item: it });
    }
    for (let i = randInt(2, 3); i > 0; i--) add({ item: makeStack(stoneForLevel(m.lvl)) });
    if (!m.rift && chance(0.5)) add({ item: makeStack('rift_key') });
  } else {
    if (chance(m.elite ? 0.3 : 0.1)) add({ item: randomEquip(m.lvl, false, mapIndex) });
    if (chance(m.elite ? 0.09 : 0.03)) add({ item: makeStack(stoneForLevel(m.lvl)) });
    if (chance(0.08)) add({ item: makeStack(chance(0.6) ? 'hp' : 'mp') });
    if (m.elite && !m.rift && chance(0.03)) add({ item: makeStack('rift_key') });
  }
  drops.forEach((d, i) => {
    if (drops.length > 1) { const a = (i / drops.length) * TAU; d.x += Math.cos(a) * 22; d.y += Math.sin(a) * 16; }
    G.drops.push(d);
  });
}

// ---------- Người chơi ----------
function playerHurt(raw: number) {
  const p = G.player;
  if (p.dead) return;
  const d = D();
  let dmg = Math.max(raw * 0.12, raw - d.def * 0.5) * (1 - d.dmgRed) * rand(0.9, 1.1);
  dmg = Math.max(1, Math.round(dmg));
  p.hp -= dmg;
  G.lastHurt = G.time;
  addText(p.x, p.y - 48, `-${fmt(dmg)}`, '#ff5a4a', 15);
  if (p.hp <= 0) playerDie();
}

function playerDie() {
  const p = G.player;
  p.hp = 0; p.dead = true;
  G.deathTimer = 3;
  if (G.auto.on) { setAuto(false); toast('Auto đã tắt vì nhân vật gục ngã', 'bad'); }
  if (rift) riftFail('Nhân vật gục ngã');
  showDeath(true);
}

let potCd = 0;
function usePotion(sid: 'hp' | 'mp', silent = false): boolean {
  const p = G.player;
  if (p.dead || potCd > 0) return false;
  const d = D();
  if (sid === 'hp' && p.hp >= d.maxHp) return false;
  if (sid === 'mp' && p.mp >= d.maxMp) return false;
  if (!takeStack(sid, 1)) { if (!silent) toast(`Hết ${STACKS[sid].name}`, 'bad'); return false; }
  potCd = 0.6;
  if (sid === 'hp') { const v = d.maxHp * 0.4; p.hp = Math.min(d.maxHp, p.hp + v); addText(p.x, p.y - 50, `+${fmt(v)}`, '#5ee07a', 14); }
  else { p.mp = Math.min(d.maxMp, p.mp + d.maxMp * 0.5); }
  G.fx.push({ kind: 'ring', x: p.x, y: p.y, t: 0, life: 0.4, color: sid === 'hp' ? '#ff6a6a' : '#6a9aff', r: 30 });
  return true;
}

function faceToward(x: number) { const p = G.player; if (Math.abs(x - p.x) > 2) p.facing = x < p.x ? -1 : 1; }

function moveToward(o: { x: number; y: number }, tx: number, ty: number, speed: number, dt: number, stopAt = 0): boolean {
  const dx = tx - o.x, dy = ty - o.y, d = Math.hypot(dx, dy);
  if (d <= stopAt + 0.5) return true;
  const step = Math.min(speed * dt, d - stopAt);
  o.x += (dx / d) * step; o.y += (dy / d) * step;
  return d - step <= stopAt + 0.5;
}

function clampToMap(o: { x: number; y: number }) {
  o.x = clamp(o.x, 30, G.map.w - 30); o.y = clamp(o.y, 40, G.map.h - 30);
}

function basicAttack(m: Mon) {
  const p = G.player, cls = CLASSES[p.cls];
  faceToward(m.x);
  p.atkAnim = 0.25;
  p.atkTimer = D().atkInterval;
  if (cls.basic.kind === 'melee') {
    strike(m, 1);
    G.fx.push({ kind: 'slash', x: m.x, y: m.y, t: 0, life: 0.2, color: '#ffffff', a: p.facing });
  } else {
    const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy) || 1, sp = cls.basic.kind === 'arrow' ? 560 : 420;
    const r = calcDmg(0.95, m);
    G.projs.push({ x: p.x, y: p.y - 18, vx: dx / d * sp, vy: dy / d * sp, life: (cls.basic.range + 80) / sp, owner: 'p',
      color: cls.basic.kind === 'arrow' ? '#e8e0c0' : '#8ab8ff', kind: cls.basic.kind === 'arrow' ? 'arrow' : 'bolt',
      dmg: r.dmg, crit: r.crit, aoe: 0, pierce: false, hits: new Set(), size: 6 });
  }
}

function skillMpCost(id: string): number {
  const s = SKILLS[id], lv = skillLevel(G.player, id) || 1;
  return Math.round(s.mp * (1 + 0.03 * (lv - 1)) + G.player.level * 0.08);
}
function skillReady(id: string): boolean {
  const p = G.player;
  return skillUnlocked(p, id) && (p.cds[id] || 0) <= G.time && p.mp >= skillMpCost(id) && !p.dead;
}

/** Dùng skill. Trả về true nếu đã dùng. */
function castSkill(id: string, target?: Mon | null, silent = false): boolean {
  const p = G.player, s = SKILLS[id];
  if (!s || p.dead || G.map.def.safe && s.type !== 'buff' && s.type !== 'heal') return false;
  if (!skillUnlocked(p, id)) { if (!silent) toast(`Mở ở cấp ${s.unlock}`); return false; }
  if ((p.cds[id] || 0) > G.time) return false;
  const cost = skillMpCost(id);
  if (p.mp < cost) { if (!silent) toast('Không đủ mana', 'bad'); return false; }
  const color = CLASSES[p.cls].color;
  const reach = (s.range || s.radius || 100) + 40;
  if (!target || target.state === 'dead') target = nearestMon(p.x, p.y, reach);
  const needsTarget = s.type === 'smite' || s.type === 'chain';
  if (needsTarget && (!target || dist(p.x, p.y, target.x, target.y) > reach)) { if (!silent) toast('Không có mục tiêu trong tầm'); return false; }
  let dirX = p.facing || 1, dirY = 0;
  if (target) { const dx = target.x - p.x, dy = target.y - p.y, d = Math.hypot(dx, dy) || 1; dirX = dx / d; dirY = dy / d; faceToward(target.x); }

  p.mp -= cost;
  p.cds[id] = G.time + s.cd * (1 - D().cdRed);
  p.atkAnim = 0.3;
  const k = skillK(id);

  switch (s.type) {
    case 'whirl':
      for (const m of monsWithin(p.x, p.y, s.radius)) strike(m, k);
      G.fx.push({ kind: 'whirl', x: p.x, y: p.y, t: 0, life: 0.35, color: id === 'cyclone' ? '#c08aff' : color, r: s.radius });
      break;
    case 'dash': {
      p.dashT = 0.18; p.dashVx = dirX * s.range / 0.18; p.dashVy = dirY * s.range / 0.18;
      const hits = new Set<number>();
      (p as any).dashHits = hits; (p as any).dashK = k; (p as any).dashW = s.width;
      G.fx.push({ kind: 'trail', x: p.x, y: p.y, x2: p.x + dirX * s.range, y2: p.y + dirY * s.range, t: 0, life: 0.35, color });
      break;
    }
    case 'buff': {
      p.buffs[s.buff] = G.time + s.dur;
      invalidateStats();
      G.fx.push({ kind: 'buff', x: p.x, y: p.y, t: 0, life: 0.8, color: s.buff === 'shield' ? '#6ab0ff' : s.buff === 'roar' ? '#ff6a4a' : '#7aff8a' });
      addText(p.x, p.y - 56, s.name, '#ffe08a', 13);
      break;
    }
    case 'heal': {
      const d = D();
      const v = d.maxHp * 0.3 * (1 + 0.02 * (skillLevel(p, id) - 1)) + p.stats.ene;
      p.hp = Math.min(d.maxHp, p.hp + v);
      addText(p.x, p.y - 50, `+${fmt(v)}`, '#5ee07a', 15);
      G.fx.push({ kind: 'buff', x: p.x, y: p.y, t: 0, life: 0.8, color: '#7aff8a' });
      break;
    }
    case 'smite':
      strike(target, k);
      G.fx.push({ kind: 'bigslash', x: target.x, y: target.y, t: 0, life: 0.35, color: id === 'flameblade' ? '#ff8a2a' : color, a: p.facing });
      break;
    case 'proj': {
      const sp = s.speed;
      G.projs.push({ x: p.x, y: p.y - 18, vx: dirX * sp, vy: dirY * sp, life: (s.range + 60) / sp, owner: 'p', color: '#5aa8ff',
        kind: 'fire', dmg: 0, aoe: s.radius, pierce: false, hits: new Set(), size: 10, crit: false });
      (G.projs[G.projs.length - 1] as any).k = k;
      break;
    }
    case 'fan': {
      const base = Math.atan2(dirY, dirX), n = s.count, spread = 0.7;
      for (let i = 0; i < n; i++) {
        const a = base + (i - (n - 1) / 2) * (spread / (n - 1));
        const pr: Proj = { x: p.x, y: p.y - 18, vx: Math.cos(a) * s.speed, vy: Math.sin(a) * s.speed, life: (s.range + 40) / s.speed,
          owner: 'p', color: '#9aff8a', kind: 'arrow', dmg: 0, aoe: 0, pierce: false, hits: new Set(), size: 7 };
        (pr as any).k = k;
        G.projs.push(pr);
      }
      break;
    }
    case 'pierce': {
      const pr: Proj = { x: p.x, y: p.y - 18, vx: dirX * s.speed, vy: dirY * s.speed, life: s.range / s.speed, owner: 'p', color: '#7aff6a',
        kind: 'pierce', dmg: 0, aoe: 0, pierce: true, hits: new Set(), size: 14 };
      (pr as any).k = k;
      G.projs.push(pr);
      break;
    }
    case 'chain': {
      const pts = [p.x, p.y - 20];
      const hit = new Set<number>();
      let cur = target, mul = 1;
      for (let j = 0; j < s.jumps && cur; j++) {
        strike(cur, k * mul);
        hit.add(cur.id);
        pts.push(cur.x, cur.y - cur.size * 0.6);
        mul *= 0.85;
        const from = cur;
        cur = null;
        let bd = 170;
        for (const m of G.mons) {
          if (m.state === 'dead' || hit.has(m.id)) continue;
          const dd = dist(from.x, from.y, m.x, m.y);
          if (dd < bd) { bd = dd; cur = m; }
        }
      }
      G.fx.push({ kind: 'lightning', x: p.x, y: p.y, t: 0, life: 0.3, color: '#bfe0ff', pts });
      break;
    }
    case 'meteor': {
      const cx = target ? target.x : p.x + dirX * 150, cy = target ? target.y : p.y + dirY * 150;
      for (let i = 0; i < 6; i++) {
        const a = Math.random() * TAU, r = Math.random() * s.radius * 0.6;
        G.strikes.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, r: 75, t: 0.25 + i * 0.12, k: k * 0.55, skill: id });
      }
      break;
    }
    case 'beam': {
      const len = s.range, hw = s.width / 2;
      for (const m of aliveMons()) {
        const rx = m.x - p.x, ry = m.y - p.y;
        const along = rx * dirX + ry * dirY;
        if (along < 0 || along > len) continue;
        const perp = Math.abs(rx * dirY - ry * dirX);
        if (perp <= hw + m.size * 0.5) strike(m, k);
      }
      G.fx.push({ kind: 'beam', x: p.x, y: p.y - 18, x2: p.x + dirX * len, y2: p.y - 18 + dirY * len, t: 0, life: 0.3, color: '#d08aff', r: s.width });
      break;
    }
  }
  return true;
}

function updatePlayer(dt: number) {
  const p = G.player, inp = G.input, d = D();
  potCd = Math.max(0, potCd - dt);
  p.anim += dt;
  p.atkAnim = Math.max(0, (p.atkAnim || 0) - dt);
  p.atkTimer = Math.max(0, (p.atkTimer || 0) - dt);

  if (p.dead) {
    G.deathTimer -= dt;
    setDeathCount(Math.ceil(G.deathTimer));
    if (G.deathTimer <= 0) {
      p.dead = false;
      invalidateStats();
      p.hp = D().maxHp; p.mp = D().maxMp;
      showDeath(false);
      enterMap('town');
    }
    return;
  }

  // hồi máu/mana
  p.hp = Math.min(d.maxHp, p.hp + d.maxHp * ((G.time - G.lastHurt > 4 ? 0.012 : 0.003) + d.regen) * dt);
  p.mp = Math.min(d.maxMp, p.mp + d.maxMp * 0.02 * dt);
  // buff hết hạn
  for (const k in p.buffs) if (p.buffs[k] <= G.time) { delete p.buffs[k]; invalidateStats(); }

  // đang lướt
  if (p.dashT > 0) {
    const step = Math.min(dt, p.dashT);
    p.x += p.dashVx * step; p.y += p.dashVy * step;
    p.dashT -= step;
    clampToMap(p);
    const hits: Set<number> = (p as any).dashHits, w = (p as any).dashW || 50;
    for (const m of monsWithin(p.x, p.y, w)) if (!hits.has(m.id)) { hits.add(m.id); strike(m, (p as any).dashK || 1); }
    return;
  }

  let mx = 0, my = 0;
  const k = inp.keys;
  if (k.KeyW || k.ArrowUp) my -= 1;
  if (k.KeyS || k.ArrowDown) my += 1;
  if (k.KeyA || k.ArrowLeft) mx -= 1;
  if (k.KeyD || k.ArrowRight) mx += 1;
  if (inp.joyActive) { mx = inp.jx; my = inp.jy; }
  const manual = Math.hypot(mx, my) > 0.15;
  p.moving = false;

  if (manual) {
    const l = Math.max(1, Math.hypot(mx, my));
    p.x += (mx / l) * PLAYER_SPEED * dt; p.y += (my / l) * PLAYER_SPEED * dt;
    p.moving = true;
    if (Math.abs(mx) > 0.1) p.facing = mx < 0 ? -1 : 1;
    inp.moveTo = null; inp.targetId = 0;
    if (G.auto.on) { G.auto.anchorX = p.x; G.auto.anchorY = p.y; G.auto.anchorMap = p.mapId; G.auto.targetId = 0; G.auto.state = 'find'; }
  } else {
    if (inp.atkHeld && !G.map.def.safe) {
      const cur = monById(inp.targetId);
      if (!cur || dist(p.x, p.y, cur.x, cur.y) > 330) {
        const n = nearestMon(p.x, p.y, 330);
        inp.targetId = n ? n.id : 0;
      }
    }
    const t = inp.targetId ? monById(inp.targetId) : null;
    if (inp.targetId && !t) inp.targetId = 0;
    if (t) {
      const range = CLASSES[p.cls].basic.range + t.size * 0.5;
      const dd = dist(p.x, p.y, t.x, t.y);
      if (dd > range) { moveToward(p, t.x, t.y, PLAYER_SPEED, dt, range - 4); p.moving = true; faceToward(t.x); }
      else if (p.atkTimer <= 0 && (inp.atkHeld || G.auto.on || inp.targetId)) basicAttack(t);
    } else if (inp.moveTo) {
      faceToward(inp.moveTo.x);
      p.moving = true;
      if (moveToward(p, inp.moveTo.x, inp.moveTo.y, PLAYER_SPEED, dt)) inp.moveTo = null;
    }
  }
  clampToMap(p);

  // nhặt đồ khi đi qua
  for (let i = G.drops.length - 1; i >= 0; i--) {
    const dr = G.drops[i];
    if (dr.t < 0.4) continue;
    if (dist(p.x, p.y, dr.x, dr.y) < PICK_RADIUS && shouldPick(dr)) pickDrop(dr);
  }
}

function shouldPick(dr: Drop): boolean {
  const a = G.player.auto;
  if (dr.gold) return true;
  const it = dr.item;
  if (it.kind === 'stack') {
    const c = STACKS[it.sid].cls;
    return c === 'key' ? true : c === 'stone' ? a.pickStone : a.pickPotion;
  }
  if (a.pickUpgrades !== false && isUpgrade(it)) return true;
  if (!a.pickRarity[it.rarity]) return false;
  if (a.pickClassOnly && it.slot === 'weapon' && it.cls !== G.player.cls) return false;
  return true;
}

let bagFullWarned = 0;
function pickDrop(dr: Drop): boolean {
  const p = G.player;
  if (dr.gold) {
    const g = Math.round(dr.gold * (1 + D().goldPct));
    p.gold += g;
    addText(dr.x, dr.y - 14, `+${fmt(g)} vàng`, '#ffd666', 12);
  } else {
    if (!addToBag(dr.item)) {
      if (G.time - bagFullWarned > 5) { toast('Túi đầy!', 'bad'); bagFullWarned = G.time; }
      return false;
    }
    const it = dr.item;
    if (it.kind === 'equip' && it.rarity >= 2) toast(`Nhặt được ${itemName(it)} (${RARITY[it.rarity].name})`, it.rarity >= 3 ? 'gold' : 'good');
    else if (it.kind === 'equip' && isUpgrade(it)) toast(`Nhặt được đồ tốt hơn: ${itemName(it)}`, 'good');
    addText(dr.x, dr.y - 14, itemName(it), it.kind === 'equip' ? RARITY[it.rarity].color : '#d7a6ff', 12);
  }
  G.drops.splice(G.drops.indexOf(dr), 1);
  return true;
}
function pickNearby() {
  const p = G.player;
  let n = 0;
  for (const dr of [...G.drops]) if (dist(p.x, p.y, dr.x, dr.y) < 110 && pickDrop(dr)) n++;
  if (!n) toast('Không có đồ gần đây');
}

// ---------- Quái ----------
function updateMons(dt: number) {
  const p = G.player, safe = G.map.def.safe;
  for (const m of G.mons) {
    m.anim += dt;
    m.hit = Math.max(0, m.hit - dt);
    if (m.state === 'dead') {
      m.deadT += dt;
      if (G.time >= m.respawnAt && dist(p.x, p.y, m.sx, m.sy) > 160) respawnMon(m);
      continue;
    }
    const dp = dist(m.x, m.y, p.x, p.y);
    const leash = dist(m.x, m.y, m.sx, m.sy);
    if (m.state === 'idle') {
      if (dist(m.x, m.y, m.tx, m.ty) < 4) {
        if (Math.random() < dt * 0.4) { const a = Math.random() * TAU, r = Math.random() * 60; m.tx = m.sx + Math.cos(a) * r; m.ty = m.sy + Math.sin(a) * r; }
      } else { m.facing = m.tx < m.x ? -1 : 1; moveToward(m, m.tx, m.ty, m.speed * 0.4, dt); }
      const aggroR = m.boss ? 220 : m.def.ranged ? 200 : 150;
      if (!p.dead && !safe && dp < aggroR) m.state = 'chase';
    } else if (m.state === 'chase') {
      if (p.dead || (!m.rift && leash > (m.boss ? 600 : 450))) { m.state = 'return'; continue; }
      const range = m.def.ranged ? 190 : m.size * 0.6 + 24;
      m.facing = p.x < m.x ? -1 : 1;
      if (dp > range) moveToward(m, p.x, p.y, m.speed, dt, range - 2);
      m.atkCd -= dt;
      if (dp <= range + 4 && m.atkCd <= 0) {
        m.atkCd = m.boss ? 1.1 : 1.4;
        if (m.def.ranged) {
          const dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy) || 1, sp = 260;
          G.projs.push({ x: m.x, y: m.y - m.size * 0.7, vx: dx / d * sp, vy: dy / d * sp, life: 1.4, owner: 'm', color: m.def.c2,
            kind: 'mbolt', dmg: m.atk, aoe: 0, pierce: false, hits: new Set(), size: 7 });
        } else {
          playerHurt(m.atk);
          G.fx.push({ kind: 'claw', x: p.x, y: p.y - 16, t: 0, life: 0.2, color: '#ff6a5a', a: m.facing });
        }
      }
      if (m.boss) {
        m.skillCd -= dt;
        if (m.rift && !m.summoned && m.hp < m.maxHp * 0.5) { m.summoned = true; riftSummon(m); }
        if (m.skillCd <= 0 && dp < 320) {
          m.skillCd = m.rift ? 4.5 : 6;
          const tk = m.rift ? 0.75 : 1;
          if (Math.random() < 0.5) G.teles.push({ x: p.x, y: p.y, r: 110, t: 0, warn: 1.3, dmg: m.atk * 2.2 * tk });
          else G.teles.push({ x: m.x, y: m.y, r: 180, t: 0, warn: 1.5, dmg: m.atk * 2.5 * tk });
        }
      }
    } else if (m.state === 'return') {
      m.facing = m.sx < m.x ? -1 : 1;
      if (moveToward(m, m.sx, m.sy, m.speed * 1.6, dt)) { m.state = 'idle'; m.hp = m.maxHp; m.aggro = false; m.tx = m.x; m.ty = m.y; }
    }
  }
  // tách quái chồng lên nhau
  const live = aliveMons();
  for (let i = 0; i < live.length; i++) for (let j = i + 1; j < live.length; j++) {
    const a = live[i], b = live[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), min = (a.size + b.size) * 0.6;
    if (d > 0 && d < min) { const push = (min - d) / 2 / d; a.x -= dx * push; a.y -= dy * push; b.x += dx * push; b.y += dy * push; }
  }
}

function updateProjectiles(dt: number) {
  const p = G.player;
  for (let i = G.projs.length - 1; i >= 0; i--) {
    const pr = G.projs[i];
    pr.x += pr.vx * dt; pr.y += pr.vy * dt; pr.life -= dt;
    let dead = pr.life <= 0;
    if (pr.owner === 'p') {
      for (const m of G.mons) {
        if (m.state === 'dead' || pr.hits.has(m.id)) continue;
        if (dist(pr.x, pr.y + 18, m.x, m.y) < m.size * 0.7 + pr.size) {
          const k = (pr as any).k;
          if (pr.aoe > 0) {
            for (const mm of monsWithin(pr.x, pr.y + 18, pr.aoe)) strike(mm, k);
            G.fx.push({ kind: 'boom', x: pr.x, y: pr.y + 18, t: 0, life: 0.3, color: pr.color, r: pr.aoe });
          } else if (k) strike(m, k);
          else hitMon(m, pr.dmg, pr.crit);
          pr.hits.add(m.id);
          if (!pr.pierce) { dead = true; break; }
        }
      }
    } else if (!p.dead && dist(pr.x, pr.y + 16, p.x, p.y) < 20) {
      playerHurt(pr.dmg);
      dead = true;
    }
    if (dead) G.projs.splice(i, 1);
  }
  // thiên thạch
  for (let i = G.strikes.length - 1; i >= 0; i--) {
    const s = G.strikes[i];
    s.t -= dt;
    if (s.t <= 0) {
      for (const m of monsWithin(s.x, s.y, s.r)) strike(m, s.k);
      G.fx.push({ kind: 'boom', x: s.x, y: s.y, t: 0, life: 0.35, color: '#ff9a3a', r: s.r });
      G.strikes.splice(i, 1);
    }
  }
  // đòn báo trước của boss
  for (let i = G.teles.length - 1; i >= 0; i--) {
    const t = G.teles[i];
    t.t += dt;
    if (t.t >= t.warn) {
      if (!p.dead && dist(p.x, p.y, t.x, t.y) < t.r) playerHurt(t.dmg);
      G.fx.push({ kind: 'boom', x: t.x, y: t.y, t: 0, life: 0.4, color: '#ff3a2a', r: t.r });
      G.teles.splice(i, 1);
    }
  }
}

function updateMisc(dt: number) {
  for (let i = G.fx.length - 1; i >= 0; i--) { const f = G.fx[i]; f.t += dt; if (f.t >= f.life) G.fx.splice(i, 1); }
  for (let i = G.texts.length - 1; i >= 0; i--) { const t = G.texts[i]; t.t += dt; t.y -= 32 * dt; if (t.t > 1.1) G.texts.splice(i, 1); }
  for (let i = G.drops.length - 1; i >= 0; i--) { const d = G.drops[i]; d.t += dt; if (d.t > 120) G.drops.splice(i, 1); }
}
