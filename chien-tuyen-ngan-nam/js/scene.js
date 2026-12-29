/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — VẼ CẢNH: nền, thành, tháp, đạn, hiệu ứng, HUD canvas
   ===================================================================== */
(function (CT) {
  'use strict';
  var D = CT.Draw, B = CT.BAL, S = CT.Scene = {};
  var PI = Math.PI, TAU = PI * 2;
  var rr = D.rr, ell = D.ell, circ = D.circ, poly = D.poly, line = D.line, grad = D.grad, mix = D.mix, shade = D.shade;
  function fillE(c, col, x, y, rx, ry) { c.fillStyle = col; ell(c, x, y, rx, ry); c.fill(); }

  /* ------------------------- Bảng màu từng thời đại ------------------------- */
  var PAL = [
    { sky: ['#ffb36b', '#ffd9a0', '#fff1d6'], far: '#b98a5e', mid: '#8a6a3a', ground: '#7b5b2e', top: '#8fb143', stone: '#8c8577' },
    { sky: ['#f39a4c', '#ffd27a', '#fff0c4'], far: '#d9a868', mid: '#c48a4a', ground: '#c9a062', top: '#d9b878', stone: '#d2b07a' },
    { sky: ['#6fa8dc', '#a9d3f0', '#e8f6ff'], far: '#7d9ab0', mid: '#5f8a5f', ground: '#5d7a3a', top: '#7fae4a', stone: '#8d8f94' },
    { sky: ['#7c8796', '#b3bcc6', '#e6e2d6'], far: '#8a8f99', mid: '#6d7a5a', ground: '#6b6350', top: '#859468', stone: '#9a8576' },
    { sky: ['#140f2e', '#2a1f5a', '#5a3a8a'], far: '#2b2550', mid: '#1f2a4a', ground: '#262a3a', top: '#3a4a6a', stone: '#555b70' }
  ];
  S.PAL = PAL;

  /* ------------------------- Hạt hiệu ứng ------------------------- */
  var P = S.particles = [];
  var texts = S.texts = [];
  S.shake = 0;
  S.clearFx = function () { P.length = 0; texts.length = 0; S.shake = 0; };
  function add(o) { if (P.length < 500) P.push(o); }
  S.burst = function (x, h, n, col, spd, life, size, grav, glow) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, v = spd * (0.4 + Math.random() * 0.8);
      add({ x: x, h: h, vx: Math.cos(a) * v, vh: Math.abs(Math.sin(a)) * v * 0.9 + spd * 0.2, life: life * (0.6 + Math.random() * 0.6), max: life, col: col, size: size * (0.6 + Math.random() * 0.8), grav: grav == null ? 300 : grav, glow: glow });
    }
  };
  S.smoke = function (x, h, n, col, size) {
    for (var i = 0; i < n; i++) add({ x: x + (Math.random() - 0.5) * 20, h: h + Math.random() * 10, vx: (Math.random() - 0.5) * 20, vh: 15 + Math.random() * 25, life: 1 + Math.random() * 0.8, max: 1.6, col: col || 'rgba(120,110,100,0.5)', size: size || 9, grav: -8, smoke: true });
  };
  S.text = function (x, h, str, col, size) { if (texts.length < 40) texts.push({ x: x, h: h, s: str, col: col, size: size || 13, life: 1.2 }); };
  S.updateFx = function (dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i];
      p.life -= dt;
      if (p.life <= 0) { P.splice(i, 1); continue; }
      p.x += p.vx * dt; p.h += p.vh * dt; p.vh -= p.grav * dt;
      if (p.smoke) { p.size += dt * 10; p.vx *= 0.98; }
      if (p.h < 0 && !p.smoke) { p.h = 0; p.vh *= -0.3; p.vx *= 0.6; }
    }
    for (i = texts.length - 1; i >= 0; i--) { texts[i].life -= dt; texts[i].h += dt * 28; if (texts[i].life <= 0) texts.splice(i, 1); }
    if (S.shake > 0) S.shake = Math.max(0, S.shake - dt * 18);
  };
  // Biến sự kiện logic thành hiệu ứng hình
  var BOOMS = { boulder: 1, oilpot: 1, fireball: 1.2, shell: 1.2, rocket: 1, plasma: 1.2, meteor: 1.6, orbitalEnd: 2 };
  S.onEvent = function (ev, b) {
    var GY = B.GROUND_Y;
    switch (ev.t) {
      case 'impact':
        var bm = BOOMS[ev.kind];
        if (bm && ev.splash) {
          S.burst(ev.x, 4, 10 * bm, ev.kind === 'plasma' ? '#e08aff' : '#ffb347', 160 * bm, 0.45, 3.5, 300, true);
          S.burst(ev.x, 2, 6 * bm, '#6b5a48', 120, 0.7, 3, 400);
          S.smoke(ev.x, 6, 3 * bm, ev.kind === 'plasma' ? 'rgba(160,110,220,0.4)' : 'rgba(90,80,70,0.5)', 10 * bm);
          S.shake = Math.max(S.shake, 2.5 * bm);
        } else if (ev.kind === 'sap' || ev.kind === 'ice' || ev.kind === 'net' || ev.kind === 'smoke') {
          S.burst(ev.x, ev.h, 6, ev.kind === 'sap' ? '#9ad14a' : ev.kind === 'ice' ? '#b8f0ff' : ev.kind === 'smoke' ? '#cfcfcf' : '#d9b878', 80, 0.5, 3, 100);
        } else S.burst(ev.x, ev.h, 3, '#ffe9a8', 90, 0.25, 2, 200, true);
        break;
      case 'melee':
        S.burst(ev.x - (ev.side ? 1 : -1) * 6, 18, ev.big ? 6 : 3, ev.era === 4 ? '#7fe3ff' : '#fff2b0', 120, 0.22, 2.2, 150, true);
        if (ev.boss) S.shake = Math.max(S.shake, 3);
        break;
      case 'death':
        S.burst(ev.x, 14, ev.big ? 14 : 7, ev.era === 4 ? '#9fb3cc' : '#b59a7a', 110, 0.7, 3, 350);
        if (ev.boss) { S.burst(ev.x, 40, 40, '#ffcc55', 260, 1.2, 5, 200, true); S.smoke(ev.x, 20, 10, null, 20); S.shake = 8; }
        break;
      case 'gold': S.text(ev.x, 46, '+' + ev.v, '#ffd84a', 12); break;
      case 'spawn': S.smoke(ev.x, 2, 2, 'rgba(160,140,110,0.35)', 6); break;
      case 'block': S.burst(B.BASE_X[ev.side] + (ev.side ? -1 : 1) * B.BASE_FRONT, 50, 4, '#9fe7ff', 90, 0.4, 2.5, 50, true); break;
      case 'baseHit': S.burst(B.BASE_X[ev.side] + (ev.side ? -1 : 1) * (B.BASE_FRONT - 6), 30 + Math.random() * 60, 4, '#8a7a66', 120, 0.6, 3, 400); break;
      case 'ability':
        if (ev.ability === 'stomp' || ev.ability === 'slam') { S.shake = 7; S.burst(ev.x, 2, 24, '#9a8060', 240, 0.8, 4, 450); S.smoke(ev.x, 2, 8, null, 16); }
        break;
      case 'spell':
        if (ev.id === 'quake') S.shake = 10;
        if (ev.id === 'heal') b.sides[ev.side].units.forEach(function (u) { if (!u.dead) S.burst(u.x, 20, 3, '#7dff9a', 50, 0.9, 2.5, -40, true); });
        if (ev.id === 'freeze') b.foe(b.sides[ev.side]).units.forEach(function (u) { if (!u.dead) S.burst(u.x, 16, 4, '#c8f6ff', 70, 0.8, 2.5, 60, true); });
        if (ev.id === 'gust') for (var i = 0; i < 40; i++) add({ x: ev.x + (Math.random() - 0.5) * 900, h: Math.random() * 120, vx: b.sides[ev.side].dir * (300 + Math.random() * 200), vh: 0, life: 0.8, max: 0.8, col: 'rgba(230,240,255,0.7)', size: 3, grav: 0, streak: true });
        if (ev.id === 'rally' || ev.id === 'shield' || ev.id === 'summon') b.sides[ev.side].units.forEach(function (u) { if (!u.dead) S.burst(u.x, 24, 3, ev.id === 'shield' ? '#9fe7ff' : '#ffd84a', 60, 0.7, 2.5, -30, true); });
        break;
      case 'evolve': S.burst(B.BASE_X[0], 80, 60, '#ffe27a', 260, 1.4, 4, 100, true); S.shake = 6; break;
    }
  };

  /* ------------------------- Nền (bản đơn giản) ------------------------- */
  S.background = function (c, era, dark, camX, visW, t) {
    var p = PAL[era], H = B.WORLD_H, GY = B.GROUND_Y;
    c.fillStyle = grad(c, 0, GY, p.sky[0], p.sky[2]);
    c.fillRect(camX - 10, 0, visW + 20, GY + 2);
    c.fillStyle = p.far;
    c.beginPath(); c.moveTo(camX - 10, GY);
    for (var x = Math.floor(camX / 80) * 80 - 80; x < camX + visW + 160; x += 80) c.lineTo(x, GY - 70 - Math.sin(x * 0.01) * 30);
    c.lineTo(camX + visW + 160, GY); c.closePath(); c.fill();
    c.fillStyle = p.ground; c.fillRect(camX - 10, GY - 14, visW + 20, H - GY + 14);
    c.fillStyle = p.top; c.fillRect(camX - 10, GY - 16, visW + 20, 5);
  };
  S.foreground = function () { };
  S.lighting = function () { };

  /* ------------------------- Thành (bản đơn giản) ------------------------- */
  S.base = function (c, s, b, t) {
    var era = s.era, p = PAL[era], x = s.base.x, GY = B.GROUND_Y, tm = D.TEAM[s.id];
    c.save(); c.translate(x, GY - 10); c.scale(s.dir, 1);
    c.fillStyle = p.stone; c.fillRect(-70, -150, 130, 150);
    c.fillStyle = shade(p.stone, -0.3); c.fillRect(30, -60, 30, 60);
    c.fillStyle = tm.main; c.fillRect(-10, -190, 4, 40); c.fillRect(-6, -190, 26, 14);
    c.restore();
    S.towers(c, s, b, t);
    if (s.base.shieldT > 0 || s.base.bossLock > 0) {
      c.save(); c.globalAlpha = 0.25 + Math.sin(t * 4) * 0.08; c.fillStyle = '#8fe8ff';
      ell(c, x + s.dir * 10, GY - 80, 100, 110); c.fill(); c.restore();
    }
  };
  S.towers = function (c, s, b, t) {
    for (var k = 0; k < s.slots; k++) {
      var pos = b.towerPos(s, k), tw = s.towers[k];
      var y = B.GROUND_Y - pos.h;
      c.save(); c.translate(pos.x, y); c.scale(s.dir, 1);
      c.fillStyle = 'rgba(60,45,30,0.9)'; c.fillRect(-12, 4, 30, 6);
      if (tw) {
        c.rotate(-tw.ang * 0.6);
        c.fillStyle = ['#c08a4a', '#7a7a80', '#7ec8e0', '#d8b040'][tw.type]; rr(c, -6, -6, 22, 10, 3); c.fill();
      }
      c.restore();
    }
  };

  /* ------------------------- Đạn ------------------------- */
  var PCOL = { stone: '#8f8c80', boulder: '#7a7366', arrow: '#6b4423', bolt: '#5a3a22', spear: '#6b4423', fireball: '#ff8a2a', oilpot: '#2a2420', sap: '#8fcf3a', net: '#c9a070', smoke: '#bdbdbd', bullet: '#ffe27a', shell: '#25262b', ice: '#b8f0ff', rocket: '#d8d8e0', plasma: '#e08aff', laser: '#5fd0ff', meteor: '#ff7a2a' };
  S.projectile = function (c, p, t) {
    if (p.wait > 0) return;
    var x = p.x, y = B.GROUND_Y - p.h, col = PCOL[p.kind] || '#fff';
    c.save(); c.translate(x, y);
    var ang = p.ang != null ? -p.ang : 0;
    switch (p.kind) {
      case 'arrow': case 'bolt': case 'spear':
        c.rotate(ang); line(c, col, p.kind === 'arrow' ? 1.4 : 2.2, -9, 0, 7, 0); c.fillStyle = '#ddd'; poly(c, [7, -2, 11, 0, 7, 2]); c.fill(); break;
      case 'bullet': c.rotate(ang); line(c, col, 2, -6, 0, 2, 0); break;
      case 'meteor': fillE(c, '#ffb347', 0, 0, 10, 10); fillE(c, '#6a4a2a', 0, 0, 6, 6); break;
      default: fillE(c, col, 0, 0, p.kind === 'boulder' ? 6 : p.kind === 'shell' ? 4 : 3.5, p.kind === 'boulder' ? 6 : p.kind === 'shell' ? 4 : 3.5);
    }
    c.restore();
  };
  S.beam = function (c, bm, t) {
    var GY = B.GROUND_Y, a = bm.life / bm.max;
    c.save(); c.globalAlpha = a;
    if (bm.chain) {
      c.strokeStyle = '#fff6a0'; c.lineWidth = 2.5;
      for (var i = 0; i < bm.chain.length; i++) { var x = bm.chain[i]; c.beginPath(); c.moveTo(x - 20, 0); c.lineTo(x + 10, GY - 120); c.lineTo(x - 6, GY - 60); c.lineTo(x, GY - 16); c.stroke(); }
    } else {
      var col = bm.kind === 'titan' ? '#ff4040' : bm.kind === 'rocket' ? '#ff9a3a' : bm.kind === 'bolt' || bm.kind === 'spear' || bm.kind === 'bullet' ? '#fff2c0' : D.TEAM[bm.side].glow;
      line(c, col, bm.kind === 'titan' ? 8 : 3, bm.x1, GY - (bm.h1 || bm.h), bm.x2, GY - bm.h);
    }
    c.restore();
  };
  S.orbital = function (c, s, t) {
    if (!s.orbital) return;
    c.save(); c.globalAlpha = 0.8; c.fillStyle = '#fff3b0';
    c.fillRect(s.orbital.x - 14, 0, 28, B.GROUND_Y); c.restore();
  };
  S.drawFx = function (c) {
    var GY = B.GROUND_Y;
    for (var i = 0; i < P.length; i++) {
      var p = P[i], a = Math.min(1, p.life / p.max * 1.5);
      c.globalAlpha = a; c.fillStyle = p.col;
      if (p.streak) { c.fillRect(p.x, GY - p.h, 18, 1.5); continue; }
      circ(c, p.x, GY - p.h, p.size); c.fill();
    }
    c.globalAlpha = 1;
    c.textAlign = 'center';
    for (i = 0; i < texts.length; i++) {
      var tx = texts[i];
      c.globalAlpha = Math.min(1, tx.life * 2);
      c.font = 'bold ' + tx.size + 'px system-ui, sans-serif';
      c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.strokeText(tx.s, tx.x, GY - tx.h);
      c.fillStyle = tx.col; c.fillText(tx.s, tx.x, GY - tx.h);
    }
    c.globalAlpha = 1;
  };

  /* ========================= KHUNG HÌNH ========================= */
  // view: { w, h, dpr } kích thước canvas theo px CSS; cam: { x, k }
  S.render = function (c, b, cam, view, t) {
    var k = cam.k, dpr = view.dpr, GY = B.GROUND_Y, visW = view.w / k;
    var sx = S.shake > 0 ? (Math.random() - 0.5) * S.shake : 0, sy = S.shake > 0 ? (Math.random() - 0.5) * S.shake : 0;
    c.setTransform(k * dpr, 0, 0, k * dpr, (-cam.x * k + sx) * dpr, (cam.y + sy) * dpr);
    var era = b.era;
    S.topY = -(cam.y || 0) / k;   // phần trời phía trên khung thế giới (màn hình dọc)
    S.background(c, b.sides[0].era, b.dark, cam.x, visW, t, b);
    S.base(c, b.sides[0], b, t);
    S.base(c, b.sides[1], b, t);
    // Quân, theo thứ tự hàng sau → hàng trước
    var all = S._all || (S._all = []);
    all.length = 0;
    for (var si = 0; si < 2; si++) { var arr = b.sides[si].units; for (var i = 0; i < arr.length; i++) { var u = arr[i]; if (u.x > cam.x - 120 && u.x < cam.x + visW + 120) all.push(u); } }
    all.sort(function (a, b2) { return (a.boss ? -1 : a.lane) - (b2.boss ? -1 : b2.lane) || a.id - b2.id; });
    S.shadows(c, all);
    for (i = 0; i < all.length; i++) D.drawUnit(c, all[i], t, GY + B.LANES[all[i].lane]);
    for (i = 0; i < b.projs.length; i++) S.projectile(c, b.projs[i], t);
    for (i = 0; i < b.beams.length; i++) S.beam(c, b.beams[i], t);
    S.orbital(c, b.sides[0], t); S.orbital(c, b.sides[1], t);
    S.drawFx(c);
    S.foreground(c, b, cam.x, visW, t);
    S.healthBars(c, all);
    S.lighting(c, b, all, cam, view, t);
  };
  S.shadows = function () { };
  S.healthBars = function (c, all) {
    for (var i = 0; i < all.length; i++) {
      var u = all[i];
      if (u.dead || u.boss || u.hp >= u.maxHp) continue;
      var h = D.unitHeight(u), w = Math.max(16, u.r * 1.6), y = B.GROUND_Y + B.LANES[u.lane] - h - 6;
      c.fillStyle = 'rgba(0,0,0,0.55)'; c.fillRect(u.x - w / 2 - 1, y - 1, w + 2, 4);
      c.fillStyle = u.side === 0 ? '#5fe36a' : '#ff5a4a'; c.fillRect(u.x - w / 2, y, w * Math.max(0, u.hp / u.maxHp), 2.5);
    }
  };

})(typeof window !== 'undefined' ? (window.CT = window.CT || {}) : (globalThis.CT = globalThis.CT || {}));
