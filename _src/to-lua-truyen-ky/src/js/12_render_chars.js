// ===== Vẽ nhân vật (paper-doll), quái, thú thồ =====
G.MAT_COLORS = {
  cloth: ['#8a7a60', '#4a6a9a', '#7a3a8a', '#2a7a7a', '#9a2a3a', '#ece4cc'],
  leather: ['#7a5a3a', '#6a4a2a', '#8a4a2a', '#3a5a3a', '#4a3a5a', '#2a2a30'],
  heavy: ['#8a8a8a', '#9a9aa8', '#b8a060', '#5a7aa8', '#a83a3a', '#e8c860'],
};
G.WEAPON_COLORS = ['#c0c0c0', '#dfe8f0', '#e6c45a', '#86c6ff', '#c58cff', '#ffd860'];
G.ACC_COLORS = ['#b87333', '#c0c0c8', '#e6c45a', '#5ad0a0', '#40c080', '#f0f0ff'];

G.itemColor = function (it) {
  if (!it) return null;
  if (it.mat) return G.MAT_COLORS[it.mat][it.tier - 1];
  if (it.kind === 'weapon' || it.kind === 'shield') return G.WEAPON_COLORS[it.tier - 1];
  return G.ACC_COLORS[it.tier - 1];
};

// Lấy mô tả ngoại hình từ trang bị
G.lookFromEquip = function (S) {
  const e = S.equip, L = { skin: S.look.skin, hair: S.look.hair, hairStyle: S.look.style || 0 };
  for (const k of ['head', 'shoulder', 'chest', 'hands', 'legs', 'feet', 'shield']) {
    const it = e[k]; L[k] = it ? { tier: it.tier, mat: it.mat, color: G.itemColor(it), rarity: it.rarity, plus: it.plus } : null;
  }
  const w = e.weapon; L.weapon = w ? { type: w.wtype, tier: w.tier, plus: w.plus, rarity: w.rarity, color: G.itemColor(w) } : null;
  L.job = S.job && S.job.cur !== 'none' && S.job.active ? S.job.cur : null;
  return L;
};

G.drawHumanoid = function (c, x, y, L, o) {
  // o: {face, walk, atk (0..1 hoặc -1), scale, flash, weapon override, alpha}
  const s = o.scale || 1, f = o.face || 1;
  const walk = o.walk || 0, moving = o.moving;
  const legA = moving ? Math.sin(walk) * 5 : 0;
  const bob = moving ? Math.abs(Math.sin(walk)) * 1.5 : 0;
  c.save();
  c.translate(x, y); c.scale(s * f, s);
  if (o.alpha != null) c.globalAlpha = o.alpha;
  // bóng
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, 0, 13, 4.5, 0, 0, 6.29); c.fill();
  c.translate(0, -bob);
  const skin = L.skin || '#e8c49a';
  const legCol = L.legs ? L.legs.color : '#5a4a3a';
  const bootCol = L.feet ? G.shade(L.feet.color, -0.15) : '#3a2a1a';
  const chestCol = L.chest ? L.chest.color : '#c8b898';
  const mat = L.chest ? L.chest.mat : null;
  const handCol = L.hands ? L.hands.color : skin;

  // áo choàng nghề
  if (L.job) {
    c.fillStyle = G.JOB_COLOR[L.job];
    c.beginPath(); c.moveTo(-7, -30); c.lineTo(7, -30); c.lineTo(10, -8); c.lineTo(-11, -8); c.fill();
  }
  // khiên sau lưng (tay sau)
  if (L.shield) G.drawShield(c, -9, -20, L.shield, 0.9);
  // tay sau
  c.strokeStyle = G.shade(chestCol, -0.25); c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-5, -27); c.lineTo(-8, -17 - legA * 0.3); c.stroke();
  // chân
  c.strokeStyle = legCol; c.lineWidth = 5;
  c.beginPath(); c.moveTo(-3, -14); c.lineTo(-3 - legA, -3); c.moveTo(3, -14); c.lineTo(3 + legA, -3); c.stroke();
  c.fillStyle = bootCol;
  c.fillRect(-6 - legA, -5, 7, 5); c.fillRect(1 + legA, -5, 7, 5);
  if (L.feet && L.feet.tier >= 3) { c.fillStyle = G.shade(L.feet.color, 0.3); c.fillRect(-6 - legA, -5, 7, 1.5); c.fillRect(1 + legA, -5, 7, 1.5); }
  // thân
  if (mat === 'cloth') { // trường bào
    c.fillStyle = chestCol; c.beginPath(); c.moveTo(-7, -31); c.lineTo(7, -31); c.lineTo(9, -9); c.lineTo(-9, -9); c.fill();
    c.fillStyle = G.shade(chestCol, 0.25); c.fillRect(-1, -31, 2, 22);
    c.fillStyle = G.shade(chestCol, -0.3); c.fillRect(-8, -18, 16, 2.5);
  } else if (mat === 'leather') {
    c.fillStyle = chestCol; c.fillRect(-7, -31, 14, 18);
    c.fillStyle = G.shade(chestCol, -0.3); c.fillRect(-7, -16, 14, 3);
    c.fillStyle = '#d8b060'; c.fillRect(-1.5, -16, 3, 3);
    c.strokeStyle = G.shade(chestCol, 0.2); c.lineWidth = 1; c.beginPath(); c.moveTo(-4, -30); c.lineTo(0, -22); c.lineTo(4, -30); c.stroke();
  } else if (mat === 'heavy') {
    c.fillStyle = G.shade(chestCol, -0.15); c.fillRect(-8, -31, 16, 19);
    c.fillStyle = chestCol;
    for (let i = 0; i < 3; i++) c.fillRect(-7.5, -30 + i * 6, 15, 5);
    c.fillStyle = G.shade(chestCol, 0.35); c.fillRect(-6, -29, 4, 2);
  } else {
    c.fillStyle = chestCol; c.fillRect(-6.5, -30, 13, 17);
    c.fillStyle = '#7a5a3a'; c.fillRect(-6.5, -16, 13, 2.5);
  }
  // hào quang độ hiếm áo
  if (L.chest && L.chest.rarity >= 3) { c.strokeStyle = 'rgba(255,174,56,0.7)'; c.lineWidth = 1.5; c.strokeRect(-8.5, -32, 17, 21); }
  // đầu
  c.fillStyle = skin; c.beginPath(); c.arc(0, -37, 7.5, 0, 6.29); c.fill();
  c.fillStyle = '#222'; c.fillRect(2.5, -38.5, 2, 2);
  // tóc
  if (!L.head || L.head.tier <= 1) {
    c.fillStyle = L.hair || '#2a1a10';
    c.beginPath(); c.arc(-1, -39, 7.5, Math.PI * 0.95, Math.PI * 2.05); c.fill();
    if (L.hairStyle === 1) { c.beginPath(); c.arc(-5, -43, 3.5, 0, 6.29); c.fill(); }
    else if (L.hairStyle === 2) { c.fillRect(-8, -40, 3, 12); }
    else { c.beginPath(); c.arc(-2, -45, 3, 0, 6.29); c.fill(); }
  }
  // mũ
  if (L.head) G.drawHelmet(c, L.head);
  // vai
  if (L.shoulder) {
    const sc = L.shoulder.color, big = L.shoulder.mat === 'heavy' ? 1.3 : 1;
    c.fillStyle = G.shade(sc, -0.15); c.beginPath(); c.ellipse(-6, -29, 5 * big, 3.5 * big, 0, 0, 6.29); c.fill();
    c.fillStyle = sc; c.beginPath(); c.ellipse(6, -29, 5 * big, 3.5 * big, 0, 0, 6.29); c.fill();
    if (L.shoulder.tier >= 4) { c.fillStyle = G.shade(sc, 0.4); c.beginPath(); c.moveTo(6, -33 * 1); c.lineTo(10, -38); c.lineTo(9, -31); c.fill(); }
  }
  // tay trước + vũ khí
  const atk = o.atk != null ? o.atk : -1;
  let armAng = 0.5; // góc tay (rad), 0 = chĩa ngang phía trước
  if (atk >= 0) {
    const wt = L.weapon ? L.weapon.type : 'none';
    if (wt === 'spear') armAng = 0.2 - Math.sin(atk * Math.PI) * 0.1;
    else if (wt === 'bow') armAng = 0;
    else armAng = -1.6 + atk * 2.6;
  }
  c.save(); c.translate(5, -27); c.rotate(armAng);
  c.strokeStyle = mat === 'heavy' ? chestCol : G.shade(chestCol, -0.05); c.lineWidth = 4.5; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 0); c.stroke();
  c.fillStyle = handCol; c.beginPath(); c.arc(11, 0, 2.6, 0, 6.29); c.fill();
  if (L.weapon) G.drawWeapon(c, 11, 0, L.weapon, atk, o.now || 0);
  c.restore();
  if (o.flash) { c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-20, -60, 40, 62); }
  c.restore();
};

G.drawHelmet = function (c, h) {
  const col = h.color, t = h.tier;
  c.fillStyle = col;
  if (t === 1) { c.fillRect(-7.5, -41, 15, 3); c.fillStyle = G.shade(col, -0.2); c.fillRect(-9, -40, 3, 6); return; }
  c.beginPath(); c.arc(0, -39, 8.2, Math.PI, 0); c.fill();
  c.fillStyle = G.shade(col, -0.25); c.fillRect(-8.5, -40, 17, 2.5);
  if (t === 2) return;
  if (t === 3) { c.fillStyle = '#c03030'; c.beginPath(); c.moveTo(-1, -47); c.quadraticCurveTo(-10, -52, -12, -43); c.lineTo(0, -46); c.fill(); return; }
  if (t === 4) { c.fillStyle = G.shade(col, 0.35); c.beginPath(); c.moveTo(6, -42); c.lineTo(13, -49); c.lineTo(8, -39); c.fill(); c.beginPath(); c.moveTo(-6, -42); c.lineTo(-13, -49); c.lineTo(-8, -39); c.fill(); return; }
  if (t === 5) { c.fillStyle = '#e8c040'; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 3.5 - 1.5, -45); c.lineTo(i * 3.5, -50); c.lineTo(i * 3.5 + 1.5, -45); c.fill(); } return; }
  // t6
  c.fillStyle = G.shade(col, 0.2); c.beginPath(); c.moveTo(-5, -46); c.lineTo(0, -58); c.lineTo(5, -46); c.fill();
  c.fillStyle = 'rgba(255,230,140,0.35)'; c.beginPath(); c.arc(0, -52, 7, 0, 6.29); c.fill();
};

G.drawShield = function (c, x, y, sh, k) {
  const col = sh.color || '#8a6a4a';
  c.save(); c.translate(x, y);
  c.fillStyle = G.shade(col, -0.3);
  if (sh.tier <= 2) { c.beginPath(); c.arc(0, 0, 8 * k, 0, 6.29); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(0, 0, 6 * k, 0, 6.29); c.fill(); }
  else { c.beginPath(); c.moveTo(-7, -9); c.lineTo(7, -9); c.lineTo(7, 3); c.lineTo(0, 11); c.lineTo(-7, 3); c.fill(); c.fillStyle = col; c.beginPath(); c.moveTo(-5, -7); c.lineTo(5, -7); c.lineTo(5, 2); c.lineTo(0, 8); c.lineTo(-5, 2); c.fill(); }
  c.fillStyle = '#e8d080'; c.beginPath(); c.arc(0, -1, 1.8, 0, 6.29); c.fill();
  c.restore();
};

G.drawWeapon = function (c, x, y, w, atk, now) {
  const col = w.color, t = w.tier;
  c.save(); c.translate(x, y);
  if (w.plus >= 5) { // phát sáng
    c.shadowColor = w.plus >= 8 ? '#ffe070' : '#a0d8ff'; c.shadowBlur = w.plus >= 8 ? 12 + Math.sin(now * 6) * 4 : 7;
  }
  if (w.type === 'sword') {
    c.rotate(-1.2);
    c.fillStyle = '#5a3a22'; c.fillRect(-2, -1.5, 6, 3);
    c.fillStyle = '#d8b050'; c.fillRect(3, -4, 2, 8);
    const L = 22 + t * 2;
    c.fillStyle = col; c.beginPath(); c.moveTo(5, -2); c.lineTo(5 + L, -1); c.lineTo(8 + L, 0); c.lineTo(5 + L, 1); c.lineTo(5, 2); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.5)'; c.fillRect(6, -0.5, L - 2, 1);
  } else if (w.type === 'spear') {
    c.rotate(atk >= 0 ? 0 : -1.0);
    const L = 44 + t * 2, off = atk >= 0 ? Math.sin(atk * Math.PI) * 14 : 0;
    c.fillStyle = '#6a4a2a'; c.fillRect(-18 + off, -1.5, L, 3);
    c.fillStyle = col; c.beginPath(); c.moveTo(L - 18 + off, -3.5); c.lineTo(L - 6 + off, 0); c.lineTo(L - 18 + off, 3.5); c.fill();
    c.fillStyle = '#c02020'; c.fillRect(L - 21 + off, -3, 3, 6);
  } else if (w.type === 'bow') {
    c.rotate(atk >= 0 ? 0 : -0.4);
    c.strokeStyle = col; c.lineWidth = 2.5; c.beginPath(); c.arc(-4, 0, 15 + t, -1.25, 1.25); c.stroke();
    c.strokeStyle = 'rgba(240,240,240,0.8)'; c.lineWidth = 0.8;
    const pull = atk >= 0 ? Math.sin(atk * Math.PI) * 8 : 0;
    const ex = -4 + Math.cos(1.25) * (15 + t), ey = Math.sin(1.25) * (15 + t);
    c.beginPath(); c.moveTo(ex, -ey); c.lineTo(ex - 8 - pull, 0); c.lineTo(ex, ey); c.stroke();
  } else if (w.type === 'staff') {
    c.rotate(-1.3);
    c.fillStyle = '#4a2a1a'; c.fillRect(-10, -1.5, 40, 3);
    c.fillStyle = col; c.beginPath(); c.arc(31, 0, 4.5, 0, 6.29); c.fill();
  }
  c.restore();
};

// ---- Quái
G.drawMonster = function (c, e, now) {
  const d = e.def, r = e.r, f = e.face || 1;
  const bob = e.moving ? Math.abs(Math.sin(e.walk)) * 2 : Math.sin(now * 2 + e.seed) * 0.8;
  const k = r / 15;
  c.save(); c.translate(e.x, e.y);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, 0, r * 1.05, r * 0.38, 0, 0, 6.29); c.fill();
  if (e.def.boss || e.def.elite) { // vòng sáng tinh anh/boss
    c.strokeStyle = e.def.boss ? 'rgba(255,60,40,0.7)' : 'rgba(255,210,60,0.7)'; c.lineWidth = 2;
    c.beginPath(); c.ellipse(0, 0, r * 1.3, r * 0.48, 0, 0, 6.29); c.stroke();
  }
  c.scale(f * k, k); c.translate(0, -bob);
  const c1 = d.c1, c2 = d.c2, atk = e.atkAnim > 0 ? 1 - e.atkAnim / 0.3 : -1;
  switch (d.shape) {
    case 'scarecrow': {
      c.strokeStyle = '#6a4a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -26 + (atk >= 0 ? -atk * 6 : 0)); c.lineTo(14, -26); c.stroke();
      c.fillStyle = c1; c.beginPath(); c.moveTo(-9, -30); c.lineTo(9, -30); c.lineTo(11, -10); c.lineTo(-11, -10); c.fill();
      c.strokeStyle = G.shade(c1, -0.3); c.lineWidth = 1; for (let i = -8; i <= 8; i += 4) { c.beginPath(); c.moveTo(i, -12); c.lineTo(i + 1, -6); c.stroke(); }
      c.fillStyle = '#e8d8a8'; c.beginPath(); c.arc(0, -36, 7, 0, 6.29); c.fill();
      c.fillStyle = c2; c.beginPath(); c.ellipse(0, -41, 13, 3.5, 0, 0, 6.29); c.fill(); c.beginPath(); c.moveTo(-6, -42); c.lineTo(0, -51); c.lineTo(6, -42); c.fill();
      c.fillStyle = d.c2 === '#ff5a1f' || d.boss ? '#ff4010' : '#2a1a10'; c.fillRect(-4, -38, 2.5, 2.5); c.fillRect(2, -38, 2.5, 2.5);
      if (d.c2 === '#ff5a1f' || d.boss) { c.fillStyle = 'rgba(255,120,30,0.5)'; c.beginPath(); c.arc(0, -52, 5 + Math.sin(now * 10) * 2, 0, 6.29); c.fill(); }
      break;
    }
    case 'rat': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -8, 14, 8, 0, 0, 6.29); c.fill();
      c.beginPath(); c.ellipse(12, -10, 7, 5.5, 0, 0, 6.29); c.fill();
      c.fillStyle = c2; c.beginPath(); c.arc(10, -15, 3, 0, 6.29); c.fill(); c.fillRect(18, -11, 2, 2);
      c.strokeStyle = c2; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, -7); c.quadraticCurveTo(-24, -4, -26, -12); c.stroke();
      c.fillStyle = '#111'; c.fillRect(13, -12, 2, 2);
      break;
    }
    case 'bird': {
      const flap = Math.sin(now * 14 + e.seed) * 5;
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -16, 10, 8, 0, 0, 6.29); c.fill();
      c.fillStyle = G.shade(c1, -0.2); c.beginPath(); c.moveTo(-2, -18); c.lineTo(-14, -24 - flap); c.lineTo(-8, -12); c.fill();
      c.fillStyle = c1; c.beginPath(); c.arc(8, -24, 5.5, 0, 6.29); c.fill();
      c.fillStyle = c2; c.beginPath(); c.moveTo(12, -25); c.lineTo(18, -23); c.lineTo(12, -21); c.fill();
      c.fillStyle = '#c02020'; c.fillRect(6, -31, 4, 3);
      c.strokeStyle = c2; c.lineWidth = 2; c.beginPath(); c.moveTo(-2, -9); c.lineTo(-3, 0); c.moveTo(3, -9); c.lineTo(4, 0); c.stroke();
      c.fillStyle = '#111'; c.fillRect(9, -26, 2, 2);
      break;
    }
    case 'monkey': {
      c.strokeStyle = c1; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(-18, -16, -12, -30); c.stroke();
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -14, 8, 10, 0, 0, 6.29); c.fill();
      c.beginPath(); c.arc(2, -28, 7, 0, 6.29); c.fill();
      c.fillStyle = c2; c.beginPath(); c.ellipse(4, -27, 4.5, 4, 0, 0, 6.29); c.fill(); c.beginPath(); c.arc(-4, -30, 2.5, 0, 6.29); c.fill();
      c.fillStyle = '#111'; c.fillRect(4, -29, 1.5, 1.5);
      c.strokeStyle = c1; c.lineWidth = 3; c.beginPath(); c.moveTo(4, -16); c.lineTo(12, -12 - (atk >= 0 ? atk * 8 : 0)); c.moveTo(-3, -5); c.lineTo(-4, 0); c.moveTo(3, -5); c.lineTo(4, 0); c.stroke();
      break;
    }
    case 'snake': {
      c.strokeStyle = c1; c.lineWidth = 7; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-16, -3); c.quadraticCurveTo(-8, -10 + Math.sin(now * 5) * 3, 0, -4); c.quadraticCurveTo(6, 0, 8, -14); c.stroke();
      c.fillStyle = c1; c.beginPath(); c.ellipse(10, -18, 6, 4.5, -0.4, 0, 6.29); c.fill();
      c.fillStyle = c2; for (let i = -14; i < 4; i += 5) c.fillRect(i, -6, 2, 2);
      c.fillStyle = '#ff3030'; c.fillRect(15, -18, 4, 1);
      c.fillStyle = '#111'; c.fillRect(11, -20, 1.8, 1.8);
      break;
    }
    case 'human': {
      const L = { skin: '#d8b08a', hair: '#1a1a1a', chest: { color: c1, mat: d.boss ? 'heavy' : 'leather', tier: 3 }, legs: { color: G.shade(c1, -0.3) }, feet: { color: '#2a2a2a', tier: 1 },
        head: { color: c2, tier: d.boss ? 6 : d.elite ? 4 : 2 }, shoulder: d.boss || d.elite ? { color: c2, mat: 'heavy', tier: 4 } : null,
        weapon: { type: d.weapon || 'sword', tier: d.boss ? 6 : 3, plus: d.boss ? 9 : 0, color: d.boss ? '#ff6040' : '#c8c8c8' } };
      if (d.hunter) { L.chest.color = '#2a4a7a'; L.head = { color: '#e0c040', tier: 2 }; }
      c.scale(1 / k * k, 1); // giữ tỷ lệ
      G.drawHumanoid(c, 0, 0, L, { face: 1, walk: e.walk, moving: e.moving, atk, scale: 1, now });
      if (d.thief) { c.fillStyle = '#111'; c.fillRect(-6, -38, 12, 3.5); }
      break;
    }
    case 'ghost': {
      c.globalAlpha = 0.75;
      c.fillStyle = c1; c.beginPath(); c.moveTo(-10, -4); c.quadraticCurveTo(-12, -38, 0, -40); c.quadraticCurveTo(12, -38, 10, -4);
      for (let i = 0; i < 4; i++) c.lineTo(10 - i * 5 - 2.5, -8 + (i % 2) * 6);
      c.fill();
      c.fillStyle = c2; c.fillRect(-7, -26, 14, 4);
      c.fillStyle = '#0a1a2a'; c.beginPath(); c.arc(-3, -32, 2, 0, 6.29); c.arc(4, -32, 2, 0, 6.29); c.fill();
      if (d.weapon === 'spear') { c.fillStyle = '#6a5a3a'; c.fillRect(6, -46, 2, 40); c.fillStyle = '#ccc'; c.beginPath(); c.moveTo(5, -46); c.lineTo(7, -54); c.lineTo(9, -46); c.fill(); }
      c.globalAlpha = 1;
      break;
    }
    case 'wolf': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -12, 15, 7, 0, 0, 6.29); c.fill();
      c.beginPath(); c.moveTo(10, -16); c.lineTo(22, -20); c.lineTo(24, -14); c.lineTo(12, -9); c.fill();
      c.beginPath(); c.moveTo(13, -18); c.lineTo(15, -26); c.lineTo(18, -18); c.fill();
      c.fillStyle = c2; c.beginPath(); c.ellipse(-2, -9, 10, 3, 0, 0, 6.29); c.fill();
      c.strokeStyle = c1; c.lineWidth = 3.5; const lg = e.moving ? Math.sin(e.walk) * 4 : 0;
      c.beginPath(); c.moveTo(-9, -8); c.lineTo(-10 - lg, 0); c.moveTo(-4, -8); c.lineTo(-3 + lg, 0); c.moveTo(6, -8); c.lineTo(5 + lg, 0); c.moveTo(10, -8); c.lineTo(11 - lg, 0); c.stroke();
      c.beginPath(); c.moveTo(-14, -14); c.quadraticCurveTo(-22, -18, -24, -10); c.stroke();
      c.fillStyle = '#f0e040'; c.fillRect(17, -19, 2, 2);
      break;
    }
    case 'scorpion': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -8, 12, 7, 0, 0, 6.29); c.fill();
      c.strokeStyle = c1; c.lineWidth = 3.5; c.lineCap = 'round';
      const st = atk >= 0 ? atk * 8 : 0;
      c.beginPath(); c.moveTo(-10, -10); c.quadraticCurveTo(-22, -26, -8, -34 + st); c.stroke();
      c.fillStyle = c2; c.beginPath(); c.moveTo(-8, -36 + st); c.lineTo(-2, -32 + st); c.lineTo(-8, -30 + st); c.fill();
      c.strokeStyle = c2; c.lineWidth = 2; for (let i = -6; i <= 6; i += 4) { c.beginPath(); c.moveTo(i, -5); c.lineTo(i - 3, 1); c.stroke(); }
      c.fillStyle = c1; c.beginPath(); c.arc(14, -10, 4, 0, 6.29); c.arc(14, -4, 4, 0, 6.29); c.fill();
      break;
    }
    case 'lizard': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -7, 16, 6, 0, 0, 6.29); c.fill();
      c.beginPath(); c.ellipse(16, -9, 7, 4.5, 0, 0, 6.29); c.fill();
      c.strokeStyle = c1; c.lineWidth = 4; c.beginPath(); c.moveTo(-14, -6); c.quadraticCurveTo(-26, -6, -30, 0); c.stroke();
      c.fillStyle = c2; for (let i = -10; i < 10; i += 5) { c.beginPath(); c.moveTo(i, -12); c.lineTo(i + 2, -18); c.lineTo(i + 4, -12); c.fill(); }
      c.fillStyle = '#111'; c.fillRect(18, -11, 2, 2);
      break;
    }
    case 'mummy': {
      c.fillStyle = c1; c.fillRect(-7, -32, 14, 28); c.beginPath(); c.arc(0, -36, 7.5, 0, 6.29); c.fill();
      c.strokeStyle = G.shade(c1, -0.25); c.lineWidth = 1.2;
      for (let yy = -40; yy < -4; yy += 4) { c.beginPath(); c.moveTo(-7, yy); c.lineTo(7, yy + 2); c.stroke(); }
      c.fillStyle = '#f04020'; c.fillRect(1, -38, 2.5, 2);
      c.strokeStyle = c1; c.lineWidth = 4; c.beginPath(); c.moveTo(5, -28); c.lineTo(16, -26 - (atk >= 0 ? atk * 4 : 0)); c.stroke();
      c.lineWidth = 4.5; c.beginPath(); c.moveTo(-3, -6); c.lineTo(-3, 0); c.moveTo(3, -6); c.lineTo(3, 0); c.stroke();
      break;
    }
    case 'statue': {
      c.fillStyle = G.shade(c1, -0.2); c.fillRect(-12, -8, 24, 8);
      c.fillStyle = c1; c.fillRect(-9, -34, 18, 27); c.fillRect(-7, -46, 14, 12);
      c.fillStyle = c2; c.fillRect(-9, -22, 18, 3); c.fillRect(-12, -32, 4, 16); c.fillRect(8, -32, 4, 16);
      c.fillStyle = '#ffb040'; c.fillRect(-4, -42, 2.5, 2.5); c.fillRect(2, -42, 2.5, 2.5);
      break;
    }
    case 'camel': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -18, 16, 8, 0, 0, 6.29); c.fill();
      c.beginPath(); c.arc(-4, -26, 6, Math.PI, 0); c.arc(6, -25, 5, Math.PI, 0); c.fill();
      c.strokeStyle = c1; c.lineWidth = 4; c.beginPath(); c.moveTo(13, -20); c.lineTo(18, -34); c.stroke();
      c.beginPath(); c.ellipse(21, -35, 6, 3.5, 0, 0, 6.29); c.fill();
      const lg = e.moving ? Math.sin(e.walk) * 3 : 0;
      c.strokeStyle = c2; c.lineWidth = 3; c.beginPath(); c.moveTo(-10, -12); c.lineTo(-10 - lg, 0); c.moveTo(-5, -12); c.lineTo(-5 + lg, 0); c.moveTo(6, -12); c.lineTo(6 + lg, 0); c.moveTo(11, -12); c.lineTo(11 - lg, 0); c.stroke();
      c.fillStyle = '#f03020'; c.fillRect(22, -37, 2, 2);
      break;
    }
    case 'spirit': {
      const sw = Math.sin(now * 4 + e.seed);
      c.fillStyle = c1 + 'aa'; c.beginPath(); c.moveTo(-4, 0);
      c.bezierCurveTo(-16 + sw * 4, -10, 12 - sw * 4, -22, -2, -40); c.bezierCurveTo(14, -30, 14 + sw * 3, -12, 4, 0); c.fill();
      c.fillStyle = c2; c.beginPath(); c.arc(1, -30, 5, 0, 6.29); c.fill();
      c.fillStyle = '#fff'; c.fillRect(2, -31, 2, 2);
      break;
    }
    case 'fox': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -10, 12, 6.5, 0, 0, 6.29); c.fill();
      c.beginPath(); c.moveTo(8, -14); c.lineTo(20, -16); c.lineTo(10, -8); c.fill();
      c.beginPath(); c.moveTo(10, -14); c.lineTo(12, -24); c.lineTo(15, -14); c.fill();
      for (let i = 0; i < 3; i++) { c.fillStyle = i % 2 ? c2 : c1; c.beginPath(); c.ellipse(-14 - i * 2, -16 - i * 4, 9, 4, -0.8 + i * 0.3 + Math.sin(now * 3 + i) * 0.1, 0, 6.29); c.fill(); }
      c.fillStyle = c2; c.fillRect(15, -16, 2, 2);
      c.strokeStyle = c1; c.lineWidth = 3; c.beginPath(); c.moveTo(-6, -6); c.lineTo(-6, 0); c.moveTo(6, -6); c.lineTo(6, 0); c.stroke();
      break;
    }
    case 'blob': {
      const sq = Math.sin(now * 5 + e.seed) * 2;
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -11 + sq / 2, 15 + sq, 12 - sq, 0, 0, 6.29); c.fill();
      c.fillStyle = c2 + '99'; c.beginPath(); c.ellipse(-4, -16, 5, 3.5, 0, 0, 6.29); c.fill();
      c.fillStyle = '#0a2a3a'; c.beginPath(); c.arc(4, -13, 2.2, 0, 6.29); c.arc(10, -13, 2.2, 0, 6.29); c.fill();
      break;
    }
    case 'crystal': {
      const fl = Math.sin(now * 3 + e.seed) * 3;
      c.fillStyle = 'rgba(0,0,0,0)';
      c.fillStyle = G.shade(c1, -0.25); c.beginPath(); c.moveTo(0, -46 + fl); c.lineTo(10, -24 + fl); c.lineTo(0, -6 + fl); c.lineTo(-10, -24 + fl); c.fill();
      c.fillStyle = c1; c.beginPath(); c.moveTo(0, -46 + fl); c.lineTo(10, -24 + fl); c.lineTo(0, -24 + fl); c.fill();
      c.fillStyle = c2 + 'cc'; c.beginPath(); c.moveTo(-3, -40 + fl); c.lineTo(-1, -28 + fl); c.lineTo(-6, -26 + fl); c.fill();
      c.fillStyle = c1 + '55'; c.beginPath(); c.arc(0, -26 + fl, 16, 0, 6.29); c.fill();
      break;
    }
    case 'yeti': {
      c.fillStyle = c1; c.beginPath(); c.ellipse(0, -18, 12, 15, 0, 0, 6.29); c.fill();
      c.beginPath(); c.arc(0, -36, 8, 0, 6.29); c.fill();
      c.fillStyle = c2; c.beginPath(); c.ellipse(2, -35, 5, 4, 0, 0, 6.29); c.fill();
      c.fillStyle = '#fff'; c.fillRect(0, -37, 1.5, 1.5); c.fillRect(4, -37, 1.5, 1.5);
      c.strokeStyle = c1; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(9, -24); c.lineTo(16, -12 - (atk >= 0 ? atk * 10 : 0)); c.moveTo(-9, -24); c.lineTo(-15, -12); c.moveTo(-5, -5); c.lineTo(-5, 0); c.moveTo(5, -5); c.lineTo(5, 0); c.stroke();
      break;
    }
  }
  c.restore();
};

// Thú thồ / xe hàng
G.drawPack = function (c, e, now) {
  c.save(); c.translate(e.x, e.y);
  c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(0, 0, 22, 6, 0, 0, 6.29); c.fill();
  c.scale(e.face || 1, 1);
  const lg = e.moving ? Math.sin(e.walk) * 3 : 0;
  if (e.kind === 'cart') {
    c.fillStyle = '#6a4a2a'; c.fillRect(-26, -26, 46, 16);
    c.fillStyle = '#8a6a3a'; c.fillRect(-26, -30, 46, 5);
    c.fillStyle = '#c8a060'; c.fillRect(-22, -40, 14, 12); c.fillStyle = '#e8d8b0'; c.fillRect(-6, -42, 16, 14); c.fillStyle = '#a03a2a'; c.fillRect(10, -38, 8, 10);
    c.strokeStyle = '#3a2a1a'; c.lineWidth = 3;
    c.beginPath(); c.arc(-14, -8, 8, 0, 6.29); c.stroke(); c.beginPath(); c.arc(10, -8, 8, 0, 6.29); c.stroke();
    c.beginPath(); c.moveTo(20, -18); c.lineTo(34, -14); c.stroke();
    c.fillStyle = '#4a3a2a'; c.fillRect(-28, -60, 3, 32);
    c.fillStyle = e.flagCol || '#f2c230'; c.beginPath(); c.moveTo(-25, -60); c.lineTo(-8, -55); c.lineTo(-25, -49); c.fill();
  } else {
    const type = e.packType || 'donkey';
    const col = type === 'camel' ? '#c8a070' : type === 'horse' ? '#8a5a3a' : '#8a8478';
    c.fillStyle = col; c.beginPath(); c.ellipse(0, -16, 15, 7, 0, 0, 6.29); c.fill();
    if (type === 'camel') { c.beginPath(); c.arc(-3, -22, 6, Math.PI, 0); c.fill(); }
    c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(12, -18); c.lineTo(17, type === 'camel' ? -32 : -26); c.stroke();
    c.fillStyle = col; c.beginPath(); c.ellipse(20, type === 'camel' ? -33 : -27, 6, 3.5, 0.3, 0, 6.29); c.fill();
    if (type === 'donkey') { c.beginPath(); c.moveTo(17, -29); c.lineTo(16, -38); c.lineTo(19, -30); c.fill(); }
    c.strokeStyle = G.shade(col, -0.3); c.lineWidth = 3;
    c.beginPath(); c.moveTo(-9, -11); c.lineTo(-9 - lg, 0); c.moveTo(-4, -11); c.lineTo(-4 + lg, 0); c.moveTo(6, -11); c.lineTo(6 + lg, 0); c.moveTo(11, -11); c.lineTo(11 - lg, 0); c.stroke();
    if (e.loaded) { c.fillStyle = '#c8a060'; c.fillRect(-12, -30, 10, 10); c.fillStyle = '#e8d8b0'; c.fillRect(-2, -32, 10, 12); c.fillStyle = '#a03a2a'; c.fillRect(-9, -21, 14, 6); }
  }
  c.restore();
};

G.drawNPC = function (c, n, now) {
  const L = { skin: '#e0b890', hair: '#3a2a1a', chest: { color: n.c, mat: 'cloth', tier: 2 }, legs: { color: '#3a3028' }, feet: { color: '#2a2018', tier: 1 },
    head: n.role === 'quest' ? { color: '#2a2a2a', tier: 5 } : n.role === 'hideout' ? { color: '#111', tier: 2 } : { color: G.shade(n.c, -0.3), tier: 2 } };
  G.drawHumanoid(c, n.x, n.y, L, { face: -1, walk: 0, moving: false, scale: 1.05, now });
};
