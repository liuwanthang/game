// Vẽ mọi thứ lên canvas: map, nhân vật ghép lớp, quái, hiệu ứng skill.

let cv: HTMLCanvasElement, ctx: CanvasRenderingContext2D, dpr = 1, vw = 0, vh = 0;

function initRender() {
  cv = document.getElementById('game') as HTMLCanvasElement;
  ctx = cv.getContext('2d');
  resize();
  window.addEventListener('resize', resize);
}
function resize() {
  dpr = Math.min(window.devicePixelRatio || 1, 2);
  vw = window.innerWidth; vh = window.innerHeight;
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  G.cam.zoom = clamp(Math.min(vw, vh) / 360, 0.95, 1.4);
}
function screenToWorld(sx: number, sy: number) {
  return { x: sx / G.cam.zoom + G.cam.x, y: sy / G.cam.zoom + G.cam.y };
}

function maxPlus(p: Player): number {
  let m = 0;
  for (const s of SLOTS) { const it = p.equip[s]; if (it && it.slot !== 'amulet' && it.slot !== 'ring') m = Math.max(m, it.plus || 0); }
  return m;
}

function render() {
  const p = G.player, z = G.cam.zoom, map = G.map;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = '#07060b';
  ctx.fillRect(0, 0, vw, vh);
  if (!p || !map) return;

  const viewW = vw / z, viewH = vh / z;
  G.cam.x = map.w < viewW ? (map.w - viewW) / 2 : clamp(p.x - viewW / 2, 0, map.w - viewW);
  G.cam.y = map.h < viewH ? (map.h - viewH) / 2 : clamp(p.y - 20 - viewH / 2, 0, map.h - viewH);
  const cx = G.cam.x, cy = G.cam.y;
  ctx.setTransform(dpr * z, 0, 0, dpr * z, -cx * dpr * z, -cy * dpr * z);

  // nền
  const sx = Math.max(0, cx), sy = Math.max(0, cy), sw = Math.min(map.w - sx, viewW + 2), sh = Math.min(map.h - sy, viewH + 2);
  if (sw > 0 && sh > 0) ctx.drawImage(map.ground, sx, sy, sw, sh, sx, sy, sw, sh);
  const inView = (x: number, y: number, m = 80) => x > cx - m && x < cx + viewW + m && y > cy - m && y < cy + viewH + m * 2;

  // vùng auto
  if (G.auto.on && G.auto.anchorMap === map.def.id) {
    ctx.strokeStyle = 'rgba(94,224,122,.35)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(G.auto.anchorX, G.auto.anchorY, p.auto.radius * TILE, p.auto.radius * TILE * 0.75, 0, 0, TAU); ctx.stroke();
    ctx.setLineDash([]);
  }
  // cảnh báo đòn boss
  for (const t of G.teles) {
    const k = t.t / t.warn;
    ctx.fillStyle = `rgba(255,40,30,${0.12 + k * 0.25})`;
    ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r, t.r * 0.75, 0, 0, TAU); ctx.fill();
    ctx.strokeStyle = 'rgba(255,60,40,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(t.x, t.y, t.r * k, t.r * 0.75 * k, 0, 0, TAU); ctx.stroke();
  }
  for (const s of G.strikes) {
    ctx.fillStyle = 'rgba(255,140,40,.18)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, s.r, s.r * 0.7, 0, 0, TAU); ctx.fill();
  }
  // đồ rơi
  for (const d of G.drops) if (inView(d.x, d.y)) drawDrop(d);
  // vòng chọn mục tiêu
  const tgt = monById(G.input.targetId);
  if (tgt) {
    ctx.strokeStyle = 'rgba(255,80,60,.9)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(tgt.x, tgt.y, tgt.size + 6, (tgt.size + 6) * 0.45, 0, 0, TAU); ctx.stroke();
  }

  // thực thể sắp theo y
  const list: { y: number; draw: () => void }[] = [];
  for (const d of map.decos) if (inView(d.x, d.y, 120)) list.push({ y: d.y, draw: () => drawDeco(d) });
  for (const n of map.npcs) list.push({ y: n.y, draw: () => drawNpc(n) });
  for (const m of G.mons) {
    if (m.state === 'dead' && m.deadT > 0.7) continue;
    if (inView(m.x, m.y)) list.push({ y: m.y, draw: () => drawMon(m) });
  }
  list.push({ y: p.y, draw: () => drawHero(p.x, p.y, p, p.cls, p.equip, p.anim, true) });
  list.sort((a, b) => a.y - b.y);
  for (const e of list) e.draw();

  for (const pr of G.projs) drawProj(pr);
  for (const f of G.fx) drawFx(f);

  // lớp phủ theo theme
  const th = map.def.theme;
  if (th === 'forest') { ctx.fillStyle = 'rgba(200,220,210,.08)'; ctx.fillRect(cx, cy, viewW, viewH); }
  if (th === 'dungeon' || th === 'volcano' || th === 'swamp' || th === 'rift') {
    const g = ctx.createRadialGradient(p.x, p.y - 20, 120, p.x, p.y - 20, Math.max(viewW, viewH) * 0.7);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, th === 'volcano' ? 'rgba(40,0,0,.55)' : th === 'rift' ? 'rgba(30,0,50,.6)' : 'rgba(0,0,0,.6)');
    ctx.fillStyle = g; ctx.fillRect(cx, cy, viewW, viewH);
  }

  // chữ bay
  ctx.textAlign = 'center';
  for (const t of G.texts) {
    ctx.globalAlpha = clamp(1.2 - t.t, 0, 1);
    ctx.font = `700 ${t.size}px system-ui, sans-serif`;
    ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.8)';
    ctx.strokeText(t.text, t.x, t.y); ctx.fillStyle = t.color; ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;

  // thanh máu boss
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const boss = G.mons.find((m) => m.boss && m.state !== 'dead' && (m.state === 'chase' || dist(m.x, m.y, p.x, p.y) < 400));
  if (boss) {
    const bw = Math.min(vw * 0.5, 320), bx = (vw - bw) / 2, by = Math.max(70, vh * 0.12);
    ctx.fillStyle = 'rgba(0,0,0,.7)'; ctx.fillRect(bx - 2, by - 2, bw + 4, 16);
    ctx.fillStyle = '#b0201a'; ctx.fillRect(bx, by, bw * boss.hp / boss.maxHp, 12);
    ctx.font = '600 12px system-ui, sans-serif'; ctx.fillStyle = '#ffe08a'; ctx.textAlign = 'center';
    ctx.fillText(`${boss.def.name} · Cấp ${boss.lvl}`, vw / 2, by - 6);
  }

}

// ---------- Nhân vật ghép lớp ----------
function drawHero(x: number, y: number, p: Player, cls: ClassId, eq: Partial<Record<Slot, Item>>, t: number, isPlayer: boolean) {
  const c = ctx, f = p.facing || 1;
  const walk = p.moving ? Math.sin(t * 12) : 0;
  const bob = p.moving ? Math.abs(Math.sin(t * 12)) * 1.5 : Math.sin(t * 2) * 0.6;
  const atk = p.atkAnim || 0;
  const col = (s: Slot, i: number, fb: string) => eq[s] ? TIER_COLORS[eq[s].tier][i] : fb;
  const mp = maxPlus(p);
  const classCol = CLASSES[cls].color;

  // bóng
  c.fillStyle = 'rgba(0,0,0,.3)';
  c.beginPath(); c.ellipse(x, y, 14, 5, 0, 0, TAU); c.fill();
  if (p.dead) c.globalAlpha = 0.4;

  c.save();
  c.translate(x, y - bob);
  c.scale(f, 1);

  // cánh
  if (eq.wings) {
    const w = eq.wings, flap = Math.sin(t * 5) * 0.15;
    c.save();
    c.translate(-2, -30);
    if (mp >= 7) { c.shadowColor = TIER_COLORS[w.tier][1]; c.shadowBlur = 12; }
    for (const side of [1, -0.7]) {
      c.save();
      c.rotate(side > 0 ? -0.2 - flap : 0.1 + flap);
      c.scale(side > 0 ? 1 : 0.8, 1);
      c.fillStyle = TIER_COLORS[w.tier][0];
      c.globalAlpha = (p.dead ? 0.4 : 1) * 0.92;
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-30, -26, -38, -8); c.quadraticCurveTo(-30, 0, -34, 10);
      c.quadraticCurveTo(-18, 6, 0, 6); c.closePath(); c.fill();
      c.strokeStyle = TIER_COLORS[w.tier][1]; c.lineWidth = 1.5; c.stroke();
      c.restore();
    }
    c.restore();
    c.globalAlpha = p.dead ? 0.4 : 1;
  }
  if (mp >= 7) { c.shadowColor = mp >= 11 ? '#ffd84a' : '#9ad0ff'; c.shadowBlur = mp >= 11 ? 14 : 8; }

  // chân + giày
  const pants = col('pants', 0, '#4a3a2e'), boots = col('boots', 0, '#2e2218');
  for (const [lx, sw] of [[-5, walk], [2, -walk]] as [number, number][]) {
    c.save(); c.translate(lx + 2, -16); c.rotate(sw * 0.35);
    c.fillStyle = pants; c.fillRect(-3, 0, 6, 12);
    c.fillStyle = boots; c.fillRect(-3.5, 10, 8, 6);
    if (eq.boots) { c.fillStyle = TIER_COLORS[eq.boots.tier][1]; c.fillRect(-3.5, 10, 8, 1.5); }
    c.restore();
  }
  // tay sau
  const glove = col('gloves', 0, '#f0c8a0');
  c.save(); c.translate(-6, -29); c.rotate(-walk * 0.4 + 0.2);
  c.fillStyle = col('armor', 0, shade(classCol, -0.45)); c.fillRect(-2.5, 0, 5, 10);
  c.fillStyle = glove; c.fillRect(-3, 9, 6, 5);
  c.restore();
  // thân
  const armor = col('armor', 0, shade(classCol, -0.35));
  c.fillStyle = armor;
  c.beginPath(); c.roundRect(-9, -33, 18, 19, 4); c.fill();
  if (eq.armor) {
    c.fillStyle = TIER_COLORS[eq.armor.tier][1];
    c.fillRect(-9, -33, 18, 3); c.fillRect(-1.5, -30, 3, 14);
  } else { c.fillStyle = classCol; c.fillRect(-9, -20, 18, 2.5); }
  c.fillStyle = '#2a1e14'; c.fillRect(-9, -17, 18, 3);
  // đầu
  c.fillStyle = '#f0c8a0';
  c.beginPath(); c.arc(0, -41, 8, 0, TAU); c.fill();
  c.fillStyle = '#1a1010'; c.fillRect(3, -43, 2, 2.5);
  if (eq.helm) {
    const h = eq.helm;
    c.fillStyle = TIER_COLORS[h.tier][0];
    c.beginPath(); c.arc(0, -42, 9.5, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(9.5, -38); c.lineTo(-9.5, -38); c.closePath(); c.fill();
    c.fillStyle = TIER_COLORS[h.tier][1]; c.fillRect(-9.5, -40, 19, 2.5);
    if (h.tier >= 4) { c.beginPath(); c.moveTo(-2, -51); c.lineTo(0, -58); c.lineTo(2, -51); c.fill(); }
  } else {
    c.fillStyle = cls === 'wizard' ? '#d8d8e8' : cls === 'archer' ? '#c8902a' : cls === 'gladiator' ? '#5a2a7a' : '#3a2416';
    c.beginPath(); c.arc(-1, -44, 8.2, Math.PI * 0.95, Math.PI * 2.05); c.fill();
    c.fillRect(-9, -44, 5, 7);
  }
  c.shadowBlur = 0;
  // tay trước + vũ khí
  const swing = atk > 0 ? Math.sin((1 - atk / 0.3) * Math.PI) * 1.6 : 0;
  c.save(); c.translate(5, -29); c.rotate(walk * 0.4 - 0.3 - swing);
  c.fillStyle = armor; c.fillRect(-2.5, 0, 5, 10);
  c.fillStyle = glove; c.fillRect(-3, 9, 6, 5);
  drawWeapon(eq.weapon, CLASSES[cls].weapon, mp);
  c.restore();
  c.restore();

  // tia lửa của đồ Huyền thoại
  if (!p.dead && SLOTS.some((s) => eq[s] && eq[s].rarity === 4)) {
    for (let i = 0; i < 4; i++) {
      const k = (t * 0.7 + i / 4) % 1;
      c.globalAlpha = (1 - k) * 0.8; c.fillStyle = i % 2 ? '#ff8a2a' : '#ffd04a';
      c.beginPath(); c.arc(x + Math.sin(i * 2.3 + t) * 12, y - 4 - k * 46, 2 - k, 0, TAU); c.fill();
    }
    c.globalAlpha = 1;
  }
  // hạt sáng đồ +11
  if (mp >= 11 && !p.dead) {
    for (let i = 0; i < 5; i++) {
      const a = t * 2 + i * TAU / 5;
      c.fillStyle = i % 2 ? '#ffd84a' : '#fff6c0';
      c.globalAlpha = 0.6 + Math.sin(t * 5 + i) * 0.3;
      c.beginPath(); c.arc(x + Math.cos(a) * 18, y - 26 + Math.sin(a) * 8 - Math.sin(t * 3 + i) * 10, 1.8, 0, TAU); c.fill();
    }
  }
  c.globalAlpha = 1;
  if (isPlayer) {
    c.font = '600 11px system-ui, sans-serif'; c.textAlign = 'center';
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)';
    const label = `${p.name}`;
    c.strokeText(label, x, y - 62); c.fillStyle = '#ffffff'; c.fillText(label, x, y - 62);
  }
}

function drawWeapon(w: Item | undefined, type: string, mp: number) {
  const c = ctx;
  const c0 = w ? TIER_COLORS[w.tier][0] : '#8a6a4a', c1 = w ? TIER_COLORS[w.tier][1] : '#c8c8c8';
  c.save(); c.translate(0, 13);
  if (mp >= 7 && w) { c.shadowColor = c1; c.shadowBlur = 10; }
  if (type === 'sword' || type === 'blade') {
    c.rotate(-0.6);
    c.fillStyle = '#5a3a1a'; c.fillRect(-1.5, -2, 3, 7);
    c.fillStyle = c0; c.fillRect(-5, -4, 10, 2.5);
    c.fillStyle = w ? c1 : '#d8d8e0';
    c.beginPath(); c.moveTo(-2.2, -4); c.lineTo(2.2, -4); c.lineTo(1.5, -26); c.lineTo(0, -30); c.lineTo(-1.5, -26); c.closePath(); c.fill();
    if (type === 'blade') { c.fillStyle = '#c08aff'; c.globalAlpha = 0.5; c.fillRect(-0.6, -28, 1.2, 22); c.globalAlpha = 1; }
  } else if (type === 'staff') {
    c.rotate(-0.25);
    c.fillStyle = c0; c.fillRect(-1.6, -30, 3.2, 40);
    c.fillStyle = w ? c1 : '#7ab0ff';
    c.shadowColor = '#7ab0ff'; c.shadowBlur = 10;
    c.beginPath(); c.arc(0, -33, 4.5, 0, TAU); c.fill();
  } else {
    c.rotate(0.1);
    c.strokeStyle = c0; c.lineWidth = 2.5;
    c.beginPath(); c.arc(-4, -6, 17, -1.2, 1.2); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.8;
    c.beginPath(); c.moveTo(-4 + Math.cos(-1.2) * 17, -6 + Math.sin(-1.2) * 17); c.lineTo(-4 + Math.cos(1.2) * 17, -6 + Math.sin(1.2) * 17); c.stroke();
  }
  c.restore();
}

// ---------- Quái ----------
function drawMon(m: Mon) {
  const c = ctx, s = m.size, t = m.anim, d = m.def;
  let alpha = 1, sink = 0;
  if (m.state === 'dead') { alpha = clamp(1 - m.deadT / 0.7, 0, 1); sink = m.deadT * 10; }
  c.fillStyle = 'rgba(0,0,0,.28)';
  c.beginPath(); c.ellipse(m.x, m.y, s * 0.9, s * 0.32, 0, 0, TAU); c.fill();
  c.save();
  c.globalAlpha = alpha;
  c.translate(m.x, m.y + sink);
  c.scale(m.facing, 1);
  if (m.boss) { c.shadowColor = '#ff3a2a'; c.shadowBlur = 18; }
  else if (m.elite) { c.shadowColor = '#ffd84a'; c.shadowBlur = 14; }
  const moving = m.state === 'chase' || m.state === 'return' || dist(m.x, m.y, m.tx, m.ty) > 4;
  const ph = moving ? t * 10 : t * 2;
  switch (d.shape) {
    case 'spider': {
      c.strokeStyle = d.c1; c.lineWidth = Math.max(1.5, s * 0.12);
      for (let i = 0; i < 4; i++) for (const sd of [-1, 1]) {
        const k = Math.sin(ph + i * 1.3) * 3;
        c.beginPath(); c.moveTo(0, -s * 0.5); c.lineTo(sd * s * (0.7 + i * 0.12), -s * 0.8 + k); c.lineTo(sd * s * (0.9 + i * 0.15), 0); c.stroke();
      }
      c.fillStyle = d.c1; c.beginPath(); c.ellipse(-s * 0.25, -s * 0.55, s * 0.6, s * 0.45, 0, 0, TAU); c.fill();
      c.fillStyle = shade(d.c1, 0.15); c.beginPath(); c.arc(s * 0.4, -s * 0.5, s * 0.3, 0, TAU); c.fill();
      c.fillStyle = d.c2; c.beginPath(); c.arc(s * 0.5, -s * 0.58, s * 0.08 + 1, 0, TAU); c.arc(s * 0.36, -s * 0.6, s * 0.08 + 1, 0, TAU); c.fill();
      c.fillStyle = d.c2; c.globalAlpha = alpha * 0.6; c.beginPath(); c.arc(-s * 0.3, -s * 0.65, s * 0.15, 0, TAU); c.fill(); c.globalAlpha = alpha;
      break;
    }
    case 'beast': {
      const leg = Math.sin(ph) * s * 0.2;
      c.fillStyle = shade(d.c1, -0.25);
      c.fillRect(-s * 0.6 + leg, -s * 0.5, s * 0.22, s * 0.5); c.fillRect(s * 0.35 - leg, -s * 0.5, s * 0.22, s * 0.5);
      c.fillStyle = d.c1;
      c.beginPath(); c.ellipse(0, -s * 0.75, s * 0.85, s * 0.45, 0, 0, TAU); c.fill();
      c.fillRect(-s * 0.45 - leg, -s * 0.5, s * 0.22, s * 0.5); c.fillRect(s * 0.15 + leg, -s * 0.5, s * 0.22, s * 0.5);
      c.beginPath(); c.arc(s * 0.85, -s * 0.95, s * 0.38, 0, TAU); c.fill();
      c.fillStyle = d.c2;
      c.beginPath(); c.moveTo(s * 0.7, -s * 1.25); c.lineTo(s * 0.62, -s * 1.6); c.lineTo(s * 0.88, -s * 1.3); c.fill();
      c.beginPath(); c.moveTo(-s * 0.8, -s * 0.85); c.quadraticCurveTo(-s * 1.2, -s * 1.1 + Math.sin(ph) * 3, -s * 1.15, -s * 0.7); c.lineWidth = 3; c.strokeStyle = d.c1; c.stroke();
      c.fillStyle = m.boss ? '#ff3a2a' : '#ffe08a'; c.beginPath(); c.arc(s * 1.0, -s * 1.0, Math.max(1.5, s * 0.07), 0, TAU); c.fill();
      c.globalAlpha = alpha * 0.5; c.fillStyle = d.c2; c.beginPath(); c.ellipse(0, -s * 0.6, s * 0.5, s * 0.15, 0, 0, TAU); c.fill(); c.globalAlpha = alpha;
      break;
    }
    case 'humanoid': {
      const leg = Math.sin(ph) * 0.4, k = s / 16;
      c.scale(k, k);
      c.fillStyle = shade(d.c1, -0.3);
      for (const [lx, sw] of [[-4, leg], [3, -leg]] as [number, number][]) { c.save(); c.translate(lx, -14); c.rotate(sw); c.fillRect(-2.5, 0, 5, 14); c.restore(); }
      c.fillStyle = d.c1; c.beginPath(); c.roundRect(-8, -30, 16, 18, 4); c.fill();
      c.fillStyle = d.c2; c.fillRect(-8, -18, 16, 2.5);
      c.fillStyle = shade(d.c1, 0.2); c.beginPath(); c.arc(0, -37, 7.5, 0, TAU); c.fill();
      c.fillStyle = d.c2; c.fillRect(2, -39, 3, 2.5); c.fillRect(-3, -39, 3, 2.5);
      c.save(); c.translate(6, -26); c.rotate(-0.4 - (m.atkCd > 1.1 ? 1 : 0) * Math.sin(t * 20) * 0.6);
      c.fillStyle = d.c1; c.fillRect(-2, 0, 4, 10);
      c.fillStyle = d.ranged ? d.c2 : '#b8b8c0';
      if (d.ranged) { c.fillStyle = '#6a4a2a'; c.fillRect(-1, -14, 2.5, 26); c.fillStyle = d.c2; c.beginPath(); c.arc(0, -16, 3.5, 0, TAU); c.fill(); }
      else c.fillRect(-1, -10, 2.5, 20);
      c.restore();
      if (m.boss) { c.fillStyle = '#ffd84a'; c.beginPath(); c.moveTo(-7, -44); c.lineTo(-7, -51); c.lineTo(-3, -47); c.lineTo(0, -53); c.lineTo(3, -47); c.lineTo(7, -51); c.lineTo(7, -44); c.fill(); }
      break;
    }
    case 'flyer': {
      const fy = -s * 1.6 + Math.sin(t * 3) * 4, flap = Math.sin(t * 14) * 0.6;
      c.fillStyle = 'rgba(0,0,0,0)';
      c.fillStyle = shade(d.c1, -0.2);
      for (const sd of [-1, 1]) {
        c.save(); c.translate(0, fy); c.scale(sd, 1); c.rotate(flap * (d.ranged ? 0.3 : 1));
        c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(s * 0.9, -s * 0.9, s * 1.4, -s * 0.2); c.quadraticCurveTo(s * 0.8, -s * 0.1, s * 0.5, s * 0.3); c.closePath(); c.fill();
        c.restore();
      }
      if (d.ranged) { c.shadowColor = d.c2; c.shadowBlur = 16; }
      c.fillStyle = d.c1; c.beginPath(); c.arc(0, fy, s * 0.55, 0, TAU); c.fill();
      c.fillStyle = d.c2; c.beginPath(); c.arc(s * 0.2, fy - s * 0.1, Math.max(1.5, s * 0.1), 0, TAU); c.arc(-s * 0.1, fy - s * 0.1, Math.max(1.5, s * 0.1), 0, TAU); c.fill();
      break;
    }
    case 'plant': {
      const sway = Math.sin(t * 2) * 0.08;
      c.rotate(sway);
      c.fillStyle = d.c2 && d.id.includes('mush') ? '#e8d8c8' : shade(d.c1, -0.35);
      c.beginPath(); c.roundRect(-s * 0.3, -s * 1.1, s * 0.6, s * 1.1, 4); c.fill();
      c.fillStyle = d.c1;
      c.beginPath(); c.ellipse(0, -s * 1.2, s * 0.95, s * 0.65, 0, Math.PI, 0); c.fill();
      c.beginPath(); c.ellipse(0, -s * 1.2, s * 0.95, s * 0.2, 0, 0, Math.PI); c.fill();
      c.fillStyle = d.c2; c.globalAlpha = alpha * 0.85;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-s * 0.5 + i * s * 0.33, -s * 1.45 + (i % 2) * 6, s * 0.1, 0, TAU); c.fill(); }
      c.globalAlpha = alpha;
      c.fillStyle = m.boss ? '#ff3a2a' : '#ffe08a';
      c.beginPath(); c.arc(-s * 0.12, -s * 0.7, Math.max(1.5, s * 0.08), 0, TAU); c.arc(s * 0.14, -s * 0.7, Math.max(1.5, s * 0.08), 0, TAU); c.fill();
      c.strokeStyle = shade(d.c1, -0.4); c.lineWidth = 3;
      c.beginPath(); c.moveTo(-s * 0.3, -s * 0.5); c.lineTo(-s * 0.8, -s * 0.8 + Math.sin(t * 4) * 3); c.moveTo(s * 0.3, -s * 0.5); c.lineTo(s * 0.8, -s * 0.8 - Math.sin(t * 4) * 3); c.stroke();
      break;
    }
    case 'golem': {
      const step = Math.sin(ph) * s * 0.08;
      c.fillStyle = shade(d.c1, -0.25);
      c.fillRect(-s * 0.5, -s * 0.5 + step, s * 0.35, s * 0.5 - step); c.fillRect(s * 0.15, -s * 0.5 - step, s * 0.35, s * 0.5 + step);
      c.fillStyle = d.c1;
      c.beginPath(); c.roundRect(-s * 0.7, -s * 1.45, s * 1.4, s, 6); c.fill();
      c.fillRect(-s * 1.0, -s * 1.35, s * 0.32, s * 0.85); c.fillRect(s * 0.68, -s * 1.35, s * 0.32, s * 0.85);
      c.beginPath(); c.roundRect(-s * 0.35, -s * 1.85, s * 0.7, s * 0.45, 4); c.fill();
      c.strokeStyle = d.c2; c.lineWidth = 2; c.shadowColor = d.c2; c.shadowBlur = 8;
      c.beginPath(); c.moveTo(-s * 0.3, -s * 1.2); c.lineTo(0, -s * 0.9); c.lineTo(s * 0.25, -s * 1.15); c.stroke();
      c.fillStyle = d.c2; c.fillRect(-s * 0.2, -s * 1.7, s * 0.12, s * 0.08); c.fillRect(s * 0.08, -s * 1.7, s * 0.12, s * 0.08);
      break;
    }
  }
  c.restore();
  if (m.hit > 0 && m.state !== 'dead') {
    c.globalAlpha = m.hit * 3;
    c.fillStyle = '#ffffff';
    c.beginPath(); c.ellipse(m.x, m.y - s * 0.8, s * 0.8, s * 0.8, 0, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  c.globalAlpha = 1; c.shadowBlur = 0;
  if (m.state === 'dead') return;
  // thanh máu + tên
  const top = m.y - s * (d.shape === 'flyer' ? 2.5 : d.shape === 'golem' ? 2.1 : 1.95) - 8;
  if (m.hp < m.maxHp || m.boss || m.elite || G.input.targetId === m.id) {
    const bw = m.boss ? 60 : 34;
    c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(m.x - bw / 2 - 1, top - 1, bw + 2, 5);
    c.fillStyle = m.boss ? '#ff4a2a' : m.elite ? '#ffb02a' : '#e04a3a'; c.fillRect(m.x - bw / 2, top, bw * m.hp / m.maxHp, 3);
  }
  if (m.boss || m.elite || G.input.targetId === m.id) {
    c.font = `600 ${m.boss ? 12 : 10.5}px system-ui, sans-serif`; c.textAlign = 'center';
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)';
    const label = `${m.elite ? 'Tinh anh · ' : ''}${d.name} (${m.lvl})`;
    c.strokeText(label, m.x, top - 5);
    c.fillStyle = m.boss ? '#ff8a6a' : m.elite ? '#ffd84a' : '#f0e6d0'; c.fillText(label, m.x, top - 5);
  }
}

// ---------- Đồ rơi, đạn, hiệu ứng ----------
function drawDrop(d: Drop) {
  const c = ctx, bob = Math.sin(d.t * 3 + d.id) * 2;
  if (d.gold) {
    c.fillStyle = '#c8901a';
    for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(d.x - 3 + i * 3, d.y - i * 2, 4.5, 3, 0, 0, TAU); c.fill(); }
    c.fillStyle = '#ffe08a'; c.beginPath(); c.ellipse(d.x + 3, d.y - 4, 4.5, 3, 0, 0, TAU); c.fill();
    return;
  }
  const it = d.item;
  if (it.kind === 'stack') {
    const st = STACKS[it.sid];
    if (st.cls === 'potion') {
      c.fillStyle = it.sid === 'hp' ? '#e04a4a' : '#4a7aff';
      c.beginPath(); c.arc(d.x, d.y - 5 + bob, 5, 0, TAU); c.fill();
      c.fillStyle = '#d8c8b0'; c.fillRect(d.x - 1.5, d.y - 13 + bob, 3, 4);
    } else {
      c.shadowColor = '#d7a6ff'; c.shadowBlur = 12;
      c.fillStyle = { st_cuong: '#9ad0ff', st_linh: '#d7a6ff', st_hon: '#ff7ad0', st_bao: '#ffd84a' }[it.sid];
      c.beginPath(); c.moveTo(d.x, d.y - 14 + bob); c.lineTo(d.x + 5, d.y - 7 + bob); c.lineTo(d.x, d.y + bob); c.lineTo(d.x - 5, d.y - 7 + bob); c.fill();
      c.shadowBlur = 0;
    }
    return;
  }
  const col = RARITY[it.rarity].color;
  if (it.rarity >= 1) { c.shadowColor = col; c.shadowBlur = 10 + it.rarity * 4; }
  c.fillStyle = TIER_COLORS[it.tier][0];
  c.strokeStyle = col; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect(d.x - 7, d.y - 14 + bob, 14, 12, 3); c.fill(); c.stroke();
  c.shadowBlur = 0;
  if (it.rarity >= 2) {
    c.font = '600 10px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = col;
    c.fillText(itemName(it), d.x, d.y - 20 + bob);
  }
}

function drawProj(pr: Proj) {
  const c = ctx, a = Math.atan2(pr.vy, pr.vx);
  c.save(); c.translate(pr.x, pr.y); c.rotate(a);
  if (pr.kind === 'arrow' || pr.kind === 'pierce') {
    const L = pr.kind === 'pierce' ? 26 : 16;
    if (pr.kind === 'pierce') { c.shadowColor = pr.color; c.shadowBlur = 14; }
    c.strokeStyle = pr.color; c.lineWidth = pr.kind === 'pierce' ? 3.5 : 2;
    c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, 0); c.stroke();
    c.fillStyle = pr.color; c.beginPath(); c.moveTo(4, 0); c.lineTo(-3, -3.5); c.lineTo(-3, 3.5); c.fill();
  } else if (pr.kind === 'fire') {
    c.shadowColor = '#5aa8ff'; c.shadowBlur = 18;
    const g = c.createRadialGradient(0, 0, 1, 0, 0, 11);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.4, '#7ac0ff'); g.addColorStop(1, 'rgba(40,90,255,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
    c.fillStyle = 'rgba(90,160,255,.4)'; c.beginPath(); c.ellipse(-12, 0, 12, 5, 0, 0, TAU); c.fill();
  } else {
    c.shadowColor = pr.color; c.shadowBlur = 12;
    c.fillStyle = pr.color; c.beginPath(); c.arc(0, 0, pr.owner === 'm' ? 5 : 5.5, 0, TAU); c.fill();
    c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fill();
  }
  c.restore();
}

function drawFx(f: Fx) {
  const c = ctx, k = f.t / f.life, inv = 1 - k;
  c.save();
  switch (f.kind) {
    case 'whirl': {
      c.globalAlpha = inv; c.strokeStyle = f.color; c.lineWidth = 6 * inv + 2; c.shadowColor = f.color; c.shadowBlur = 12;
      const a0 = k * TAU * 1.2;
      c.beginPath(); c.ellipse(f.x, f.y - 14, f.r, f.r * 0.6, 0, a0, a0 + Math.PI * 1.4); c.stroke();
      c.globalAlpha = inv * 0.25; c.fillStyle = f.color;
      c.beginPath(); c.ellipse(f.x, f.y - 6, f.r, f.r * 0.6, 0, 0, TAU); c.fill();
      break;
    }
    case 'slash': case 'bigslash': case 'claw': {
      const big = f.kind === 'bigslash';
      c.globalAlpha = inv; c.strokeStyle = f.color; c.lineWidth = big ? 7 : f.kind === 'claw' ? 2 : 3;
      c.shadowColor = f.color; c.shadowBlur = big ? 16 : 6;
      const r = big ? 40 : 20;
      if (f.kind === 'claw') { for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(f.x - 8, f.y - 10 + i * 5); c.lineTo(f.x + 8, f.y + i * 5); c.stroke(); } }
      else { c.beginPath(); c.arc(f.x - (f.a || 1) * r * 0.4, f.y - 20, r, -1.2 + k, 0.6 + k); c.stroke(); }
      if (big) { c.globalAlpha = inv * 0.5; c.fillStyle = f.color; c.beginPath(); c.arc(f.x, f.y - 20, 30 * inv + 8, 0, TAU); c.fill(); }
      break;
    }
    case 'trail':
      c.globalAlpha = inv * 0.7; c.strokeStyle = f.color; c.lineWidth = 18 * inv; c.lineCap = 'round';
      c.beginPath(); c.moveTo(f.x, f.y - 18); c.lineTo(f.x2, f.y2 - 18); c.stroke();
      break;
    case 'buff': case 'levelup': {
      c.globalAlpha = inv; c.strokeStyle = f.color; c.lineWidth = 3; c.shadowColor = f.color; c.shadowBlur = 12;
      c.beginPath(); c.ellipse(f.x, f.y - k * 50, 22, 8, 0, 0, TAU); c.stroke();
      if (f.kind === 'levelup') {
        const g = c.createLinearGradient(0, f.y - 140, 0, f.y);
        g.addColorStop(0, 'rgba(255,216,74,0)'); g.addColorStop(1, 'rgba(255,216,74,.5)');
        c.fillStyle = g; c.fillRect(f.x - 24, f.y - 140, 48, 140);
      }
      for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + k * 3;
        c.fillStyle = f.color; c.beginPath(); c.arc(f.x + Math.cos(a) * 20, f.y - 10 - k * 60 + Math.sin(a) * 6, 2.5, 0, TAU); c.fill();
      }
      break;
    }
    case 'boom': {
      c.globalAlpha = inv * 0.8; c.fillStyle = f.color; c.shadowColor = f.color; c.shadowBlur = 20;
      c.beginPath(); c.ellipse(f.x, f.y - 8, f.r * (0.4 + k * 0.6), f.r * 0.65 * (0.4 + k * 0.6), 0, 0, TAU); c.fill();
      c.globalAlpha = inv; c.fillStyle = '#fff3c0';
      c.beginPath(); c.ellipse(f.x, f.y - 8, f.r * 0.3 * inv, f.r * 0.2 * inv, 0, 0, TAU); c.fill();
      break;
    }
    case 'lightning': {
      const pts = f.pts;
      c.globalAlpha = inv; c.strokeStyle = f.color; c.lineWidth = 3; c.shadowColor = '#7ab0ff'; c.shadowBlur = 16;
      c.beginPath(); c.moveTo(pts[0], pts[1]);
      for (let i = 2; i < pts.length; i += 2) {
        const px = pts[i - 2], py = pts[i - 1], qx = pts[i], qy = pts[i + 1];
        for (let s = 1; s <= 4; s++) c.lineTo(lerp(px, qx, s / 4) + (s < 4 ? rand(-7, 7) : 0), lerp(py, qy, s / 4) + (s < 4 ? rand(-7, 7) : 0));
      }
      c.stroke();
      break;
    }
    case 'beam': {
      c.globalAlpha = inv; c.strokeStyle = f.color; c.lineWidth = f.r * inv; c.lineCap = 'round'; c.shadowColor = f.color; c.shadowBlur = 20;
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x2, f.y2); c.stroke();
      c.strokeStyle = '#ffffff'; c.lineWidth = f.r * 0.25 * inv;
      c.beginPath(); c.moveTo(f.x, f.y); c.lineTo(f.x2, f.y2); c.stroke();
      break;
    }
    case 'ring': case 'teleport': {
      c.globalAlpha = inv; c.strokeStyle = f.color; c.lineWidth = 3; c.shadowColor = f.color; c.shadowBlur = 12;
      const r = (f.r || 40) * (0.5 + k);
      c.beginPath(); c.ellipse(f.x, f.y - 6, r, r * 0.5, 0, 0, TAU); c.stroke();
      break;
    }
  }
  c.restore();
}

// ---------- Vật trang trí & NPC ----------
function drawDeco(d: Deco) {
  const c = ctx, s = d.s, x = d.x, y = d.y, t = G.time;
  c.save();
  switch (d.kind) {
    case 'tree':
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, 22 * s, 7 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#5a3a22'; c.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
      c.fillStyle = '#2f6a2a'; c.beginPath(); c.arc(x, y - 40 * s, 22 * s, 0, TAU); c.fill();
      c.fillStyle = '#3f8a34'; c.beginPath(); c.arc(x - 8 * s, y - 46 * s, 13 * s, 0, TAU); c.arc(x + 9 * s, y - 38 * s, 12 * s, 0, TAU); c.fill();
      break;
    case 'bush':
      c.fillStyle = '#356e2c'; c.beginPath(); c.arc(x - 7 * s, y - 7 * s, 9 * s, 0, TAU); c.arc(x + 6 * s, y - 8 * s, 10 * s, 0, TAU); c.fill();
      break;
    case 'pine': case 'snowpine': {
      c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x, y, 18 * s, 6 * s, 0, 0, TAU); c.fill();
      c.fillStyle = '#4a3020'; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
      const col = d.kind === 'pine' ? ['#1e4a22', '#2a5e2c'] : ['#3a6a5a', '#e8f4ff'];
      for (let i = 0; i < 3; i++) {
        c.fillStyle = col[0];
        c.beginPath(); c.moveTo(x, y - (60 - i * 14) * s); c.lineTo(x + (20 - i * 2) * s * (1 + i * 0.15), y - (18 + i * 2) * s + i * 0); c.lineTo(x - (20 - i * 2) * s * (1 + i * 0.15), y - (18 + i * 2) * s); c.fill();
        if (d.kind === 'snowpine') { c.fillStyle = col[1]; c.beginPath(); c.moveTo(x, y - (60 - i * 14) * s); c.lineTo(x + 7 * s, y - (48 - i * 14) * s); c.lineTo(x - 7 * s, y - (48 - i * 14) * s); c.fill(); }
      }
      break;
    }
    case 'pillar':
      c.fillStyle = 'rgba(0,0,0,.3)'; c.beginPath(); c.ellipse(x, y, 16, 6, 0, 0, TAU); c.fill();
      c.fillStyle = G.map.def.theme === 'heaven' ? '#f4eed8' : '#6a6470';
      c.fillRect(x - 10, y - 70 * s, 20, 70 * s);
      c.fillStyle = G.map.def.theme === 'heaven' ? '#d8c890' : '#4a4450';
      c.fillRect(x - 13, y - 74 * s, 26, 7); c.fillRect(x - 13, y - 6, 26, 6);
      break;
    case 'torch': {
      c.fillStyle = '#4a3a2a'; c.fillRect(x - 2, y - 30, 4, 30);
      const fl = 6 + Math.sin(t * 15 + x) * 2;
      c.shadowColor = '#ff9a2a'; c.shadowBlur = 24; c.fillStyle = '#ffb04a';
      c.beginPath(); c.ellipse(x, y - 34, 4, fl, 0, 0, TAU); c.fill();
      break;
    }
    case 'cactus':
      c.fillStyle = '#3a7a3a';
      c.beginPath(); c.roundRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s, 5 * s); c.fill();
      c.beginPath(); c.roundRect(x - 15 * s, y - 28 * s, 6 * s, 16 * s, 3 * s); c.fill(); c.fillRect(x - 15 * s, y - 16 * s, 12 * s, 5 * s);
      c.beginPath(); c.roundRect(x + 9 * s, y - 34 * s, 6 * s, 14 * s, 3 * s); c.fill(); c.fillRect(x + 3 * s, y - 24 * s, 12 * s, 5 * s);
      break;
    case 'rock':
      c.fillStyle = G.map.def.theme === 'volcano' ? '#2a1a1a' : '#7a5a40';
      c.beginPath(); c.moveTo(x - 18 * s, y); c.lineTo(x - 12 * s, y - 16 * s); c.lineTo(x + 2 * s, y - 22 * s); c.lineTo(x + 16 * s, y - 10 * s); c.lineTo(x + 18 * s, y); c.fill();
      c.fillStyle = 'rgba(255,255,255,.12)'; c.beginPath(); c.moveTo(x - 12 * s, y - 16 * s); c.lineTo(x + 2 * s, y - 22 * s); c.lineTo(x, y - 10 * s); c.fill();
      break;
    case 'crystal':
      c.shadowColor = '#bff0ff'; c.shadowBlur = 10; c.fillStyle = 'rgba(170,220,255,.85)';
      for (const [ox, h] of [[-7, 26], [0, 40], [8, 22]]) { c.beginPath(); c.moveTo(x + ox * s - 5 * s, y); c.lineTo(x + ox * s, y - h * s); c.lineTo(x + ox * s + 5 * s, y); c.fill(); }
      break;
    case 'deadtree':
      c.strokeStyle = '#3a2e22'; c.lineWidth = 5 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 40 * s); c.lineTo(x - 14 * s, y - 56 * s); c.moveTo(x, y - 30 * s); c.lineTo(x + 16 * s, y - 48 * s); c.stroke();
      break;
    case 'bigshroom':
      c.fillStyle = '#e8d8c8'; c.fillRect(x - 4 * s, y - 20 * s, 8 * s, 20 * s);
      c.fillStyle = '#8a3a8a'; c.beginPath(); c.ellipse(x, y - 20 * s, 18 * s, 11 * s, 0, Math.PI, 0); c.fill();
      c.fillStyle = '#ffd0f0'; c.beginPath(); c.arc(x - 6 * s, y - 25 * s, 2.5 * s, 0, TAU); c.arc(x + 6 * s, y - 27 * s, 2 * s, 0, TAU); c.fill();
      break;
    case 'vent': {
      c.fillStyle = '#2a1a1a'; c.beginPath(); c.ellipse(x, y, 14, 6, 0, 0, TAU); c.fill();
      for (let i = 0; i < 3; i++) {
        const k = ((t * 0.5 + i / 3) % 1);
        c.globalAlpha = (1 - k) * 0.35; c.fillStyle = '#8a7a7a';
        c.beginPath(); c.arc(x + Math.sin(k * 6 + i) * 6, y - k * 60, 6 + k * 10, 0, TAU); c.fill();
      }
      break;
    }
    case 'cloud':
      c.globalAlpha = 0.75; c.fillStyle = '#ffffff';
      c.beginPath(); c.arc(x - 16 * s, y - 10, 14 * s, 0, TAU); c.arc(x, y - 16, 18 * s, 0, TAU); c.arc(x + 18 * s, y - 9, 13 * s, 0, TAU); c.fill();
      break;
    case 'house': {
      c.fillStyle = 'rgba(0,0,0,.3)'; c.fillRect(x - 78, y - 4, 156, 12);
      c.fillStyle = '#c8b898'; c.fillRect(x - 70, y - 70, 140, 70);
      c.fillStyle = d.c; c.beginPath(); c.moveTo(x - 84, y - 66); c.lineTo(x, y - 118); c.lineTo(x + 84, y - 66); c.fill();
      c.fillStyle = '#5a3a22'; c.fillRect(x - 13, y - 40, 26, 40);
      c.fillStyle = '#ffe08a'; c.fillRect(x - 54, y - 50, 18, 16); c.fillRect(x + 36, y - 50, 18, 16);
      break;
    }
    case 'fountain': {
      c.fillStyle = '#8a8a96'; c.beginPath(); c.ellipse(x, y, 60, 26, 0, 0, TAU); c.fill();
      c.fillStyle = '#4a8ac8'; c.beginPath(); c.ellipse(x, y - 3, 50, 20, 0, 0, TAU); c.fill();
      c.fillStyle = '#9a9aa6'; c.fillRect(x - 6, y - 40, 12, 38);
      for (let i = 0; i < 6; i++) {
        const k = (t * 0.8 + i / 6) % 1;
        c.globalAlpha = 1 - k; c.fillStyle = '#bfe4ff';
        c.beginPath(); c.arc(x + Math.cos(i) * 26 * k, y - 44 + k * k * 40 - 20 * k, 2.5, 0, TAU); c.fill();
      }
      break;
    }
    case 'lamp':
      c.fillStyle = '#2a2a30'; c.fillRect(x - 2, y - 44, 4, 44);
      c.shadowColor = '#ffd84a'; c.shadowBlur = 20; c.fillStyle = '#ffe08a';
      c.beginPath(); c.arc(x, y - 48, 6, 0, TAU); c.fill();
      break;
  }
  c.restore();
}

function drawNpc(n: Npc) {
  const c = ctx, t = G.time;
  if (n.id === 'portal') {
    c.save();
    c.shadowColor = n.color; c.shadowBlur = 24;
    for (let i = 0; i < 3; i++) {
      c.strokeStyle = i === 1 ? '#d8c0ff' : n.color; c.lineWidth = 4 - i;
      c.beginPath(); c.ellipse(n.x, n.y - 30, 26 - i * 6, 40 - i * 9, 0, t * (1 + i) , t * (1 + i) + Math.PI * 1.6); c.stroke();
    }
    c.restore();
  } else {
    const fake: any = { facing: 1, moving: false, atkAnim: 0, equip: {}, name: n.name };
    c.save();
    drawHero(n.x, n.y, fake, n.id === 'smith' ? 'warrior' : 'archer', n.id === 'smith' ? { armor: { tier: 2 } as Item, helm: { tier: 1 } as Item } : { armor: { tier: 3 } as Item }, t, false);
    c.restore();
    c.fillStyle = '#ffd84a'; c.font = '700 16px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText('!', n.x, n.y - 72 + Math.sin(t * 4) * 3);
  }
  c.font = '600 12px system-ui, sans-serif'; c.textAlign = 'center';
  c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(n.name, n.x, n.y - (n.id === 'portal' ? 80 : 58));
  c.fillStyle = '#ffe08a'; c.fillText(n.name, n.x, n.y - (n.id === 'portal' ? 80 : 58));
}

// ---------- Bản đồ nhỏ ----------
let miniCv: HTMLCanvasElement, miniCtx: CanvasRenderingContext2D, miniT = 0;
function renderMinimap(dt: number) {
  miniT -= dt;
  if (miniT > 0 || !G.map) return;
  miniT = 0.25;
  if (!miniCv) { miniCv = document.getElementById('minimap') as HTMLCanvasElement; miniCtx = miniCv.getContext('2d'); }
  const c = miniCtx, W = miniCv.width, k = W / G.map.w;
  c.globalAlpha = 1;
  c.drawImage(G.map.ground, 0, 0, W, W);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.fillRect(0, 0, W, W);
  for (const m of G.mons) {
    if (m.state === 'dead') continue;
    c.fillStyle = m.boss ? '#ff8a2a' : m.elite ? '#ffd84a' : '#ff4a4a';
    const r = m.boss ? 4 : 1.6;
    c.beginPath(); c.arc(m.x * k, m.y * k, r, 0, TAU); c.fill();
  }
  for (const n of G.map.npcs) { c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(n.x * k, n.y * k, 3, 0, TAU); c.fill(); }
  if (G.auto.on && G.auto.anchorMap === G.map.def.id) {
    c.strokeStyle = '#5ee07a'; c.lineWidth = 1;
    c.beginPath(); c.arc(G.auto.anchorX * k, G.auto.anchorY * k, G.player.auto.radius * TILE * k, 0, TAU); c.stroke();
  }
  const p = G.player;
  c.fillStyle = '#ffffff'; c.strokeStyle = '#000'; c.lineWidth = 1.5;
  c.beginPath(); c.arc(p.x * k, p.y * k, 3.5, 0, TAU); c.fill(); c.stroke();
}
