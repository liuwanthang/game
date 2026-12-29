/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — VẼ NHÂN VẬT, CỖ MÁY, TRÙM (Canvas 2D thuần)
   Mọi nhân vật đều vẽ bằng hình học, quay mặt sang phải, chân chạm y = 0.
   ===================================================================== */
(function (CT) {
  'use strict';
  var D = CT.Draw = {};
  var PI = Math.PI, TAU = PI * 2;

  /* ------------------------- Màu ------------------------- */
  D.TEAM = [
    { main: '#2f7de1', light: '#8cc4ff', dark: '#1a4687', glow: '#5fd0ff' },
    { main: '#d8423a', light: '#ff9a8a', dark: '#7d1d18', glow: '#ff6a4a' }
  ];
  var tint = null, ccache = {};
  function h2r(h) {
    if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3];
    var n = parseInt(h.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function r2h(r, g, b) { return '#' + ((1 << 24) | (Math.round(r) << 16) | (Math.round(g) << 8) | Math.round(b)).toString(16).slice(1); }
  function mix(a, b, t) {
    var k = a + b + t, v = ccache[k];
    if (v) return v;
    var x = h2r(a), y = h2r(b);
    v = r2h(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t);
    ccache[k] = v;
    return v;
  }
  function shade(h, a) { return a >= 0 ? mix(h, '#ffffff', a) : mix(h, '#000000', -a); }
  // C(): áp sắc thái hiện tại (chớp trắng khi trúng đòn, xanh băng khi bị đóng băng)
  function C(h) { return tint ? mix(h, tint.c, tint.a) : h; }
  D.mix = mix; D.shade = shade;

  /* ------------------------- Hình cơ bản ------------------------- */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, TAU); }
  function fillE(c, col, x, y, rx, ry, rot) { c.fillStyle = col; ell(c, x, y, rx, ry, rot); c.fill(); }
  function line(c, col, w, x1, y1, x2, y2) { c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function poly(c, pts) { c.beginPath(); c.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.closePath(); }
  function grad(c, y0, y1, a, b) { var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
  D.rr = rr; D.ell = ell; D.circ = circ; D.poly = poly; D.line = line; D.grad = grad;
  // Viền tối quanh hình (đổ khối kiểu hoạt hình)
  function outl(c, w) { c.lineWidth = w || 1.2; c.strokeStyle = 'rgba(20,12,8,0.55)'; c.stroke(); }

  /* ========================= NGƯỜI ========================= */
  var SWING = { club: 1, sword: 1, axe: 1, dblaxe: 1, mace: 1, saber: 1, esword: 1, glaive: 1 };
  var THRUST = { spear: 1, lance: 1, bayonet: 1 };
  var AIM = { bow: 1, crossbow: 1, musket: 1, laser: 1 };

  function leg(c, a, col, len) {
    var fx = Math.sin(a) * len, fy = -12 + Math.cos(a) * (len + 0.5);
    line(c, col, 4.6, 0, -12, fx, fy);
    fillE(c, C('#3b2a1e'), fx + 1.6, fy - 0.3, 3.3, 1.9);
  }

  // o: { team, cloth, walk, atk, t, blink, moving, noLegs, state, cd }
  function human(c, L, o) {
    var tm = D.TEAM[o.team];
    var cloth = C(o.cloth), dark = C(shade(o.cloth, -0.35)), skin = C(L.skin);
    var ph = o.walk * 0.21, sw = o.moving ? Math.sin(ph) : 0;
    if (!o.noLegs) {
      leg(c, -sw * 0.6, C(shade(o.cloth, -0.5)), 11);
      leg(c, sw * 0.6, dark, 11);
    }
    var bob = o.moving ? -Math.abs(Math.sin(ph)) * 1.3 : Math.sin(o.t * 2.2 + o.blink) * 0.45;
    c.save();
    c.translate(0, bob);
    // Áo choàng / tua vải phía sau (bay theo bước chạy)
    if (L.armor === 'coat' || L.armor === 'lamellar' || o.cape) {
      var fl = Math.sin(o.t * 6 + o.blink) * 1.5 + (o.moving ? 3 : 0);
      c.fillStyle = C(o.cape ? tm.dark : shade(o.cloth, -0.2));
      poly(c, [-5, -24, -6 - fl, -9, -1, -10]); c.fill();
    }
    // Tay sau
    var backA = o.moving ? 0.25 - sw * 0.5 : 0.25;
    c.save(); c.translate(-3, -22.5); c.rotate(-backA);
    line(c, C(shade(o.cloth, -0.25)), 4, 0, 0, 0, 8.5); fillE(c, skin, 0, 9.5, 2.1, 2.1);
    c.restore();
    torso(c, L, o, cloth, dark, tm);
    head(c, L, o, skin, tm);
    frontArm(c, L, o, skin, tm, sw);
    if (L.shield) shield(c, L.shield, o, tm);
    c.restore();
  }

  function torso(c, L, o, cloth, dark, tm) {
    var g = grad(c, -27, -11, shade(cloth, 0.12), dark);
    c.fillStyle = g; rr(c, -6.5, -27, 13, 16, 5); c.fill(); outl(c, 1);
    var a = L.armor;
    if (a === 'fur') {
      c.fillStyle = C('#c9a070');
      poly(c, [-6.5, -14, -4.5, -10, -2.5, -13, 0, -10, 2.5, -13, 4.5, -10, 6.5, -14, 6.5, -17, -6.5, -17]); c.fill();
      line(c, C('#6b4423'), 2, -5, -26, 4, -16);
    } else if (a === 'linen') {
      c.fillStyle = C('#f3ead2'); rr(c, -6, -26, 12, 14, 4); c.fill();
      c.fillStyle = C(tm.main); c.fillRect(-6.5, -16, 13, 2.6);
      c.fillStyle = C('#e1b44a'); c.fillRect(-1.5, -16, 3, 2.6);
    } else if (a === 'bronze') {
      c.fillStyle = grad(c, -27, -15, C('#ffe08a'), C('#b07a1e')); rr(c, -6.3, -26.5, 12.6, 11, 4); c.fill(); outl(c, 0.8);
      line(c, C('#fff1b8'), 1, -3, -24, 2, -24);
      c.fillStyle = C(tm.main); c.fillRect(-6.5, -15, 13, 4);
    } else if (a === 'lamellar') {
      c.fillStyle = C(shade(tm.main, -0.15));
      for (var r = 0; r < 3; r++) for (var k = 0; k < 4; k++) { rr(c, -6 + k * 3.1, -26 + r * 4.6, 2.8, 4, 1); c.fill(); }
      c.fillStyle = C('#d9b24a'); c.fillRect(-6.5, -13.5, 13, 2);
    } else if (a === 'plate') {
      c.fillStyle = grad(c, -27, -11, C('#e8edf2'), C('#7d8794')); rr(c, -6.5, -27, 13, 16, 5); c.fill(); outl(c, 0.9);
      line(c, C('#ffffff'), 1.2, -3.5, -24, -3.5, -16);
      c.fillStyle = C(tm.main); c.fillRect(-1.5, -26, 3, 14);
    } else if (a === 'leather') {
      c.fillStyle = C('#8a5a34'); rr(c, -5.5, -26, 11, 13, 3); c.fill();
      c.fillStyle = C(tm.main); c.fillRect(-6.5, -15, 13, 2.4);
    } else if (a === 'coat') {
      c.fillStyle = C('#f4f1e8'); line(c, C('#f4f1e8'), 1.8, -5, -26, 5, -14); line(c, C('#f4f1e8'), 1.8, 5, -26, -5, -14);
      c.fillStyle = C('#f3c94a'); circ(c, 4.5, -25, 1.3); c.fill();
      c.fillStyle = C(shade(o.cloth, -0.1)); c.fillRect(-6.5, -13, 13, 3);
    } else if (a === 'cuirass') {
      c.fillStyle = grad(c, -27, -14, C('#f5f8fb'), C('#8b96a3')); ell(c, 0, -20, 6.6, 7.5); c.fill(); outl(c, 0.8);
      line(c, C('#fff'), 1.2, -2, -24, -3, -17);
    } else if (a === 'robot') {
      c.fillStyle = grad(c, -27, -11, C('#e6edf5'), C('#7f8da0')); rr(c, -6.5, -27, 13, 16, 4); c.fill(); outl(c, 0.9);
      line(c, C('#5a6577'), 0.8, -6, -19, 6, -19);
      c.fillStyle = C(tm.glow); circ(c, 0, -22.5, 2.3); c.fill();
    } else if (a === 'suit') {
      c.fillStyle = C('#2a3146'); rr(c, -6.5, -27, 13, 16, 5); c.fill();
      line(c, C(tm.glow), 1.2, -4.5, -26, -4.5, -12); line(c, C(tm.glow), 1.2, 4.5, -26, 4.5, -12);
      c.fillStyle = C(tm.glow); circ(c, 0, -22, 1.6); c.fill();
    }
  }

  function head(c, L, o, skin, tm) {
    c.save(); c.translate(1, -33.5);
    var bl = ((o.t + o.blink) % 4.2) < 0.13 ? 0.15 : 1;
    if (L.helm === 'robotHead') {
      c.fillStyle = grad(c, -8, 7, C('#eef3f8'), C('#8594a8')); rr(c, -8, -8, 16, 15, 5); c.fill(); outl(c, 1);
      c.fillStyle = C('#1d2333'); rr(c, -3, -3.5, 11, 5, 2.5); c.fill();
      c.fillStyle = C(tm.glow); rr(c, 1 + (o.atk > 0.5 ? 1 : 0), -2.5, 5, 3 * bl + 0.3, 1.5); c.fill();
      line(c, C('#8594a8'), 1.2, -3, -8, -4, -12); fillE(c, C(tm.glow), -4, -12.5, 1.5, 1.5);
      c.restore(); return;
    }
    // Mặt
    c.fillStyle = skin; circ(c, 0, 0, 8.5); c.fill(); outl(c, 1);
    fillE(c, C(shade(L.skin, -0.12)), -6.5, 1, 1.8, 2.6);              // tai
    var hidden = L.helm === 'greatHelm' || L.helm === 'visor';
    if (!hidden) {
      fillE(c, '#ffffff', 3.8, -0.6, 2.5, 3 * bl);
      fillE(c, '#1d1b2b', 4.6, -0.3, 1.45, 1.9 * bl);
      if (bl > 0.5) fillE(c, '#ffffff', 5.1, -1.2, 0.55, 0.55);
      line(c, C('#3a2617'), 1.3, 1.8, -4.6, 6.2, -4 + (o.team ? 1 : 0));   // lông mày (địch nhíu mày)
      fillE(c, 'rgba(255,120,120,0.35)', 3.5, 3.2, 1.8, 1.1);            // má hồng
      if (o.atk > 0.4) { c.fillStyle = '#6b1f1f'; ell(c, 6, 4, 1.4, 1.7); c.fill(); }
      else { c.strokeStyle = '#6b3b2a'; c.lineWidth = 0.9; c.beginPath(); c.arc(5.2, 3.2, 1.6, 0.2, 1.8); c.stroke(); }
    }
    helm(c, L.helm, o, tm);
    c.restore();
  }

  function helm(c, h, o, tm) {
    var bronze = grad(c, -10, 2, C('#ffe08a'), C('#a8701c')), steel = grad(c, -10, 2, C('#f0f4f8'), C('#7b8592'));
    switch (h) {
      case 'wild':
        c.fillStyle = C('#4a2c17');
        [[-3, -6, 5], [2, -7.5, 4.2], [-6.5, -2, 4], [5.5, -5.5, 3], [-2, -9.5, 3]].forEach(function (p) { circ(c, p[0], p[1], p[2]); c.fill(); });
        break;
      case 'band':
        c.fillStyle = C('#3d2414'); c.beginPath(); c.arc(0, -1, 8.8, PI * 1.02, PI * 1.98); c.fill();
        c.fillStyle = C(tm.main); rr(c, -8.6, -5.5, 17.2, 3, 1.4); c.fill();
        c.fillStyle = C('#f2e4c0'); poly(c, [-6, -5, -10, -15, -4, -6]); c.fill();
        break;
      case 'skull':
        c.fillStyle = C('#efe6cf'); c.beginPath(); c.arc(0, -2, 9.2, PI * 1.0, PI * 2.0); c.fill(); outl(c, 0.8);
        fillE(c, C('#3a2a20'), 3, -5, 1.6, 1.3); fillE(c, C('#3a2a20'), -2, -5, 1.6, 1.3);
        c.fillStyle = C('#efe6cf'); poly(c, [6, -6, 12, -9, 8, -3]); c.fill();
        break;
      case 'horns':
        c.fillStyle = C('#7a5232'); c.beginPath(); c.arc(0, -1, 9.4, PI * 1.0, PI * 2.0); c.fill();
        c.strokeStyle = C('#f1e3c3'); c.lineWidth = 2.6; c.lineCap = 'round';
        c.beginPath(); c.moveTo(-6, -6); c.quadraticCurveTo(-12, -10, -9, -16); c.stroke();
        c.beginPath(); c.moveTo(6, -6); c.quadraticCurveTo(12, -10, 9, -16); c.stroke();
        break;
      case 'bronzeCap':
        c.fillStyle = bronze; c.beginPath(); c.arc(0, -1.5, 9.2, PI, TAU); c.fill(); outl(c, 0.8);
        c.fillStyle = C('#8a5a14'); c.fillRect(-9.4, -2.2, 18.8, 2.2);
        c.fillStyle = C(tm.main); circ(c, 0, -10.5, 1.8); c.fill();
        break;
      case 'headdress':
        c.fillStyle = C('#f2d27a'); c.beginPath(); c.moveTo(-9, 4); c.lineTo(-9.5, -3); c.arc(0, -2, 9.4, PI, TAU); c.lineTo(9.5, -3); c.lineTo(6, -2); c.lineTo(-5, -2); c.lineTo(-5, 6); c.closePath(); c.fill();
        c.strokeStyle = C(tm.main); c.lineWidth = 1.4;
        for (var i = -1; i < 3; i++) { c.beginPath(); c.arc(0, -2, 9.4 - i * 0.1, PI + 0.3 + i * 0.5, PI + 0.5 + i * 0.5); c.stroke(); }
        line(c, C(tm.main), 1.6, -7.5, 0, -7.5, 5);
        break;
      case 'crest':
        c.fillStyle = bronze; c.beginPath(); c.arc(0, -1, 9.4, PI * 0.95, TAU * 1.0); c.lineTo(9, 3); c.lineTo(6, 3); c.lineTo(6, -1); c.lineTo(-9, -1); c.closePath(); c.fill(); outl(c, 0.8);
        c.fillStyle = C(tm.main); c.beginPath(); c.moveTo(-9, -6); c.quadraticCurveTo(0, -20, 9, -8); c.quadraticCurveTo(0, -13, -9, -6); c.fill();
        break;
      case 'conical':
        c.fillStyle = steel; poly(c, [-9.4, -2, 0, -15, 9.4, -2]); c.fill(); outl(c, 0.8);
        c.fillStyle = C('#6a5a3a'); c.fillRect(-9.6, -3, 19.2, 2.2);
        c.fillStyle = C(tm.main); circ(c, 0, -15.5, 2); c.fill();
        line(c, C(tm.main), 1.2, 0, -15, -3, -10);
        break;
      case 'hat': // nón lá
        c.fillStyle = grad(c, -14, 0, C('#fff0c0'), C('#d8b260')); poly(c, [-14, -1, 0, -15, 14, -1]); c.fill(); outl(c, 0.8);
        line(c, C('#c49a48'), 0.7, -7, -3, 0, -14); line(c, C('#c49a48'), 0.7, 7, -3, 0, -14);
        c.fillStyle = C(tm.main); c.fillRect(-6, -4.5, 12, 1.6);
        break;
      case 'greatHelm':
        c.fillStyle = steel; rr(c, -9.5, -10, 19, 17, 5); c.fill(); outl(c, 1);
        c.fillStyle = C('#1b1e25'); c.fillRect(0, -2.5, 9, 2.2);
        c.fillStyle = C(tm.main); poly(c, [-2, -10, 0, -17, 3, -10]); c.fill();
        break;
      case 'plume':
        c.fillStyle = steel; c.beginPath(); c.arc(0, -1, 9.4, PI * 0.98, TAU * 1.0); c.fill(); outl(c, 0.8);
        c.fillStyle = C(tm.main);
        c.beginPath(); c.moveTo(-2, -9); c.quadraticCurveTo(-14, -18, -16, -6); c.quadraticCurveTo(-10, -12, -2, -6); c.fill();
        break;
      case 'shako':
        c.fillStyle = C('#1f2230'); rr(c, -7.5, -18, 15, 14, 2); c.fill();
        c.fillStyle = C(tm.main); c.fillRect(-7.5, -7, 15, 2.5);
        c.fillStyle = C('#f3c94a'); circ(c, 2, -12, 2.2); c.fill();
        c.fillStyle = C('#ffffff'); circ(c, 0, -19.5, 2.4); c.fill();
        c.fillStyle = C('#15171f'); c.fillRect(0, -5, 10, 1.8);
        break;
      case 'tricorn':
        c.fillStyle = C('#1d1c22'); poly(c, [-12, -4, -6, -12, 6, -12, 12, -4, 0, -7]); c.fill();
        c.strokeStyle = C('#e8c25a'); c.lineWidth = 0.9; c.stroke();
        c.fillStyle = C(tm.main); circ(c, 7, -7, 1.6); c.fill();
        break;
      case 'steelHelm':
        c.fillStyle = steel; c.beginPath(); c.arc(0, -2, 9.2, PI, TAU); c.fill(); outl(c, 0.8);
        c.fillStyle = C('#88929e'); rr(c, -12, -3, 24, 2.4, 1.2); c.fill();
        break;
      case 'bicorn':
        c.fillStyle = C('#1d1c22'); ell(c, 0, -7, 13, 4.5); c.fill();
        c.fillStyle = C(tm.main); circ(c, 0, -9, 2); c.fill();
        break;
      case 'visor':
        c.fillStyle = grad(c, -10, 8, C('#f7f9fc'), C('#9aa7b8')); circ(c, 0, -0.5, 9.6); c.fill(); outl(c, 1);
        c.fillStyle = C('#14192a'); rr(c, -1, -4.5, 10, 7, 3.5); c.fill();
        c.fillStyle = C(tm.glow); c.globalAlpha = 0.85; rr(c, 0, -3.5, 8, 2.2, 1.1); c.fill(); c.globalAlpha = 1;
        break;
    }
  }

  // Tay trước cầm vũ khí. ang = góc tay tính từ chiều thẳng xuống (dương = đưa ra trước/lên)
  function frontArm(c, L, o, skin, tm, sw) {
    var w = L.weapon, ang = 0.5 + sw * 0.25, thrust = 0, atk = o.atk;
    if (SWING[w]) {
      if (atk > 0.6) { var k = (1 - atk) / 0.4; k = 1 - (1 - k) * (1 - k); ang = 2.6 + (0.25 - 2.6) * k; }
      else if (o.state === 'attack' && o.cd < 0.3) ang = 0.5 + 2.1 * (1 - o.cd / 0.3);
      else if (atk > 0) ang = 0.25 + (0.5 - 0.25) * (1 - atk / 0.6);
    } else if (THRUST[w]) {
      ang = 1.5;
      if (atk > 0) thrust = Math.sin(atk * PI) * 7;
      else if (o.state === 'attack' && o.cd < 0.3) thrust = -3 * (1 - o.cd / 0.3);
    } else if (AIM[w]) {
      ang = 1.52; if (atk > 0.7) thrust = -2 * (atk - 0.7) / 0.3;
    } else if (w === 'sling') {
      ang = atk > 0 ? 2.8 + (1 - atk) * TAU * 1.6 : (o.state === 'attack' ? 2.8 + o.t * 14 : 0.4 + sw * 0.2);
    }
    c.save(); c.translate(2.5 + thrust, -22.5); c.rotate(-ang);
    weapon(c, w, o, tm, atk);
    line(c, C(shade(o.cloth, -0.1)), 4.2, 0, 0, 0, 8.5);
    fillE(c, skin, 0, 9.5, 2.2, 2.2);
    c.restore();
  }

  // Vũ khí vẽ trong hệ toạ độ của tay: bàn tay ở (0, 9.5), vũ khí kéo dài theo trục +y
  function weapon(c, w, o, tm, atk) {
    var wood = C('#8a5a2e'), metal = grad(c, 0, 30, C('#f4f7fa'), C('#9aa4b0'));
    switch (w) {
      case 'club':
        c.fillStyle = wood; poly(c, [-1.3, 7, -3.4, 23, 0, 26, 3.4, 23, 1.3, 7]); c.fill(); outl(c, 0.8);
        fillE(c, C('#6e4522'), -1.5, 18, 1, 1); fillE(c, C('#6e4522'), 1.5, 22, 1, 1);
        break;
      case 'spear': case 'lance': case 'bayonet':
        var len = w === 'lance' ? 40 : w === 'bayonet' ? 26 : 30;
        if (w === 'bayonet') { c.fillStyle = C('#5a3a22'); rr(c, -1.8, -4, 3.6, 26, 1.5); c.fill(); line(c, C('#3a3f48'), 1.6, 0.8, 4, 0.8, 22); }
        else line(c, wood, 2, 0, -8, 0, len);
        c.fillStyle = w === 'spear' && o.era === 0 ? C('#9a9a8a') : metal;
        poly(c, [-2.2, len - 1, 0, len + 8, 2.2, len - 1]); c.fill(); outl(c, 0.6);
        if (w === 'lance') { c.fillStyle = C(tm.main); poly(c, [0, len - 6, 6, len - 3, 0, len - 1]); c.fill(); }
        break;
      case 'sword':
        c.fillStyle = metal; poly(c, [-1.6, 12, -1.4, 27, 0, 30, 1.4, 27, 1.6, 12]); c.fill(); outl(c, 0.6);
        line(c, C('#c9a03a'), 2.2, -4, 11.5, 4, 11.5);
        break;
      case 'saber':
        c.strokeStyle = metal; c.lineWidth = 2.4; c.lineCap = 'round';
        c.beginPath(); c.moveTo(0, 11); c.quadraticCurveTo(4, 20, 1, 29); c.stroke();
        line(c, C('#e8c25a'), 2, -3, 11, 3, 11);
        break;
      case 'esword':
        c.save(); c.globalCompositeOperation = 'lighter';
        c.strokeStyle = tm.glow; c.globalAlpha = 0.35; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 12); c.lineTo(0, 31); c.stroke();
        c.globalAlpha = 1; c.strokeStyle = '#ffffff'; c.lineWidth = 2; c.stroke();
        c.restore();
        c.fillStyle = C('#3b4254'); rr(c, -2, 8, 4, 5, 1); c.fill();
        break;
      case 'axe':
        line(c, wood, 2.4, 0, 6, 0, 25);
        c.fillStyle = o.era === 0 ? C('#8f8c80') : metal; poly(c, [0, 18, 8, 15, 9, 25, 0, 24]); c.fill(); outl(c, 0.7);
        break;
      case 'dblaxe':
        line(c, wood, 2.6, 0, 4, 0, 30);
        c.fillStyle = grad(c, 18, 32, C('#ffe08a'), C('#a8701c'));
        c.beginPath(); c.moveTo(0, 22); c.quadraticCurveTo(12, 16, 11, 30); c.lineTo(0, 27); c.quadraticCurveTo(-12, 16, -11, 30); c.closePath(); c.fill(); outl(c, 0.7);
        break;
      case 'mace':
        line(c, wood, 2.4, 0, 7, 0, 21);
        c.fillStyle = metal; circ(c, 0, 23, 4); c.fill(); outl(c, 0.6);
        for (var i = 0; i < 6; i++) { var a = i * TAU / 6; fillE(c, C('#c8ced6'), Math.cos(a) * 5, 23 + Math.sin(a) * 5, 1.3, 1.3); }
        break;
      case 'glaive':
        line(c, wood, 2.2, 0, -8, 0, 32);
        c.fillStyle = metal; c.beginPath(); c.moveTo(-1, 30); c.quadraticCurveTo(8, 36, 2, 44); c.lineTo(1, 31); c.closePath(); c.fill(); outl(c, 0.6);
        c.fillStyle = C(tm.main); poly(c, [0, 28, -4, 31, 0, 33]); c.fill();
        break;
      case 'sling':
        line(c, C('#c9a070'), 0.9, 0, 9, 0, 19);
        fillE(c, C('#8d8d8d'), 0, 20, 2.3, 2.3);
        break;
      case 'bow':
        var pull = o.state === 'attack' && atk < 0.2 ? Math.min(1, 1 - o.cd / Math.max(0.3, 1)) : 0;
        c.strokeStyle = wood; c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(-10, 9); c.quadraticCurveTo(0, 20, 10, 9); c.stroke();
        line(c, '#f3efe0', 0.6, -10, 9, -pull * 0, 9 - pull * 4); line(c, '#f3efe0', 0.6, 10, 9, 0, 9 - pull * 4);
        if (pull > 0.2) line(c, C('#6b4423'), 1, 0, 9 - pull * 4, 0, 22);
        break;
      case 'crossbow':
        c.fillStyle = wood; rr(c, -1.6, 2, 3.2, 20, 1.2); c.fill();
        c.strokeStyle = C('#5a3a22'); c.lineWidth = 1.8; c.beginPath(); c.moveTo(-8, 15); c.quadraticCurveTo(0, 21, 8, 15); c.stroke();
        line(c, '#eee', 0.6, -8, 15, 8, 15);
        break;
      case 'musket':
        c.fillStyle = C('#5a3a22'); rr(c, -2, -6, 4, 14, 1.5); c.fill();
        c.fillStyle = C('#3a3f48'); c.fillRect(-0.9, 6, 1.8, 22);
        if (atk > 0.75) { fillE(c, 'rgba(255,220,120,0.9)', 0, 31, 2.5, 4); fillE(c, 'rgba(230,230,230,0.6)', 2, 34, 4, 3); }
        break;
      case 'laser':
        c.fillStyle = C('#3b4254'); rr(c, -2.6, -2, 5.2, 22, 2); c.fill();
        c.fillStyle = C('#8f9bb0'); c.fillRect(-1.2, 18, 2.4, 6);
        c.fillStyle = tm.glow; circ(c, 0, 25, atk > 0.6 ? 3 : 1.4); c.fill();
        break;
    }
  }

  function shield(c, s, o, tm) {
    c.save(); c.translate(8, -18);
    if (o.state === 'attack' && o.atk > 0.5) c.translate(1.5, 0);
    switch (s) {
      case 'shell':
        c.fillStyle = grad(c, -12, 12, C('#8fae4a'), C('#4d6a24')); ell(c, 0, 0, 5.5, 12); c.fill(); outl(c, 1);
        c.strokeStyle = C('#c5d98a'); c.lineWidth = 0.8;
        for (var i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-4, i * 6); c.lineTo(4, i * 6); c.stroke(); }
        break;
      case 'round':
        c.fillStyle = grad(c, -10, 10, C('#ffe08a'), C('#a8701c')); ell(c, 0, 0, 4.5, 10.5); c.fill(); outl(c, 1);
        fillE(c, C(tm.main), 1, 0, 2.2, 5);
        break;
      case 'tower':
        c.fillStyle = C(tm.main); rr(c, -4, -13, 8, 26, 2.5); c.fill(); outl(c, 1);
        c.strokeStyle = C('#e5c060'); c.lineWidth = 1.2; c.stroke();
        line(c, C('#e5c060'), 1.4, 0, -9, 0, 9); line(c, C('#e5c060'), 1.4, -3, -2, 3, -2);
        break;
      case 'steel':
        c.fillStyle = grad(c, -11, 11, C('#f1f4f7'), C('#7d8794')); rr(c, -4, -11, 8, 22, 3); c.fill(); outl(c, 1);
        fillE(c, C(tm.main), 0, 0, 2.2, 4);
        break;
      case 'energy':
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = tm.glow; c.globalAlpha = 0.25 + Math.sin(o.t * 5) * 0.08; ell(c, 2, 0, 6, 14); c.fill();
        c.globalAlpha = 0.9; c.strokeStyle = tm.glow; c.lineWidth = 1.4; c.stroke();
        c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
        break;
    }
    c.restore();
  }

  /* ========================= THÚ CƯỠI ========================= */
  function legs4(c, xs, y0, len, col, walk, gallop, w) {
    for (var i = 0; i < xs.length; i++) {
      var a = Math.sin(walk * (gallop ? 0.16 : 0.2) + i * (i % 2 ? PI : 0) + (i > 1 ? 1.2 : 0)) * 0.55;
      line(c, col, w || 3.4, xs[i], y0, xs[i] + Math.sin(a) * len, y0 + Math.cos(a) * len);
    }
  }
  function mount(c, L, o) {
    var tm = D.TEAM[o.team], m = L.mount, walk = o.walk, mv = o.moving, bob = mv ? Math.sin(walk * 0.32) * 1.2 : 0;
    var rider = L.rider, ro = { team: o.team, cloth: o.riderCloth, walk: 0, atk: o.atk, t: o.t, blink: o.blink, moving: false, noLegs: true, state: o.state, cd: o.cd, era: o.era };
    if (m === 'boar') {
      legs4(c, [-9, -5, 6, 10], -9, 9, C('#4a2f1e'), mv ? walk : 0, true, 3.2);
      c.save(); c.translate(0, bob);
      c.fillStyle = grad(c, -22, -6, C('#7a5236'), C('#4a2f1e')); ell(c, 0, -14, 15, 8.5); c.fill(); outl(c, 1.1);
      c.fillStyle = C('#3a2416'); for (var i = -8; i < 8; i += 3) { poly(c, [i, -21, i + 1.5, -26, i + 3, -21]); c.fill(); }
      c.fillStyle = C('#6a452c'); ell(c, 14, -12, 7, 5.5); c.fill();
      fillE(c, C('#d9a7a0'), 20, -11, 2.4, 2);
      c.strokeStyle = C('#fff6e0'); c.lineWidth = 1.8; c.beginPath(); c.moveTo(17, -9); c.quadraticCurveTo(21, -12, 19, -16); c.stroke();
      fillE(c, '#111', 15, -14.5, 1.1, 1.1);
      c.fillStyle = C(tm.main); rr(c, -6, -22, 12, 4, 1.5); c.fill();
      c.translate(-1, -17); human(c, rider, ro);
      c.restore();
    } else if (m === 'horse' || m === 'chariot') {
      var hx = m === 'chariot' ? 12 : 0, hcol = m === 'chariot' ? '#c9a77a' : (o.era === 3 ? '#3b2b22' : '#8a5a34');
      if (m === 'chariot') {
        // Xe: bánh + thùng
        var wr = (walk * 0.12) % TAU;
        c.fillStyle = C('#8a5a2e'); rr(c, -22, -24, 20, 13, 3); c.fill(); outl(c, 1);
        c.fillStyle = C(tm.main); c.fillRect(-21, -20, 18, 3);
        line(c, C('#6b4423'), 2, -2, -14, hx - 6, -18);
        c.save(); c.translate(-12, -8); c.rotate(wr);
        c.strokeStyle = C('#5a3a22'); c.lineWidth = 2.2; circ(c, 0, 0, 8); c.stroke();
        for (i = 0; i < 4; i++) { var a = i * PI / 4 * 2; line(c, C('#5a3a22'), 1.4, -Math.cos(a) * 8, -Math.sin(a) * 8, Math.cos(a) * 8, Math.sin(a) * 8); }
        c.restore();
      }
      c.save(); c.translate(hx, 0);
      legs4(c, [-10, -6, 7, 11], -13, 13, C(shade(hcol, -0.25)), mv ? walk : 0, true, 3.2);
      c.translate(0, bob);
      c.fillStyle = grad(c, -30, -12, C(shade(hcol, 0.15)), C(shade(hcol, -0.2))); ell(c, 0, -20, 15, 8); c.fill(); outl(c, 1.1);
      c.fillStyle = C(hcol); poly(c, [9, -24, 15, -36, 21, -33, 14, -20]); c.fill(); outl(c, 1);
      c.fillStyle = C(hcol); ell(c, 19, -33, 6, 3.6, 0.5); c.fill(); outl(c, 0.9);
      fillE(c, '#111', 18.5, -35, 1, 1);
      c.fillStyle = C('#2a1a10'); poly(c, [10, -26, 14, -37, 12, -38, 8, -28]); c.fill();
      c.strokeStyle = C('#2a1a10'); c.lineWidth = 2.6; c.beginPath(); c.moveTo(-14, -21); c.quadraticCurveTo(-21, -17 + Math.sin(o.t * 6) * 2, -19, -9); c.stroke();
      if (m === 'horse') { c.fillStyle = C(tm.main); rr(c, -7, -29, 13, 7, 2); c.fill(); c.fillStyle = C('#e8c25a'); c.fillRect(-7, -23, 13, 1.5); }
      c.restore();
      c.save();
      if (m === 'chariot') c.translate(-12, -22 + bob * 0.5); else c.translate(-2, -26 + bob);
      human(c, rider, ro);
      c.restore();
    } else if (m === 'mammoth' || m === 'elephant') {
      var big = m === 'mammoth', col = big ? '#7a4e2c' : '#8e949c';
      legs4(c, [-14, -8, 8, 14], -16, 15, C(shade(col, -0.3)), mv ? walk : 0, false, 6);
      c.save(); c.translate(0, bob * 0.6);
      c.fillStyle = grad(c, -50, -12, C(shade(col, 0.15)), C(shade(col, -0.25))); ell(c, 0, -30, 22, 17); c.fill(); outl(c, 1.3);
      if (big) { c.fillStyle = C('#5e3a1f'); for (i = -16; i < 16; i += 4) { poly(c, [i, -14, i + 2, -8, i + 4, -14]); c.fill(); } }
      c.fillStyle = C(col); ell(c, 20, -34, 10, 10); c.fill(); outl(c, 1.1);
      if (!big) { c.fillStyle = C(shade(col, -0.1)); ell(c, 13, -33, 6, 9); c.fill(); outl(c, 0.8); }
      // vòi
      var sway = Math.sin(o.t * 2.4 + o.blink) * 3 + (o.atk > 0.5 ? -8 : 0);
      c.strokeStyle = C(col); c.lineWidth = 5.5; c.lineCap = 'round';
      c.beginPath(); c.moveTo(27, -32); c.quadraticCurveTo(34 + sway * 0.3, -20, 30 + sway, -8); c.stroke();
      c.strokeStyle = C('#fff8e6'); c.lineWidth = 2.6;
      c.beginPath(); c.moveTo(25, -27); c.quadraticCurveTo(36, -24, 38, -34); c.stroke();
      fillE(c, '#111', 23, -38, 1.3, 1.3);
      if (big) { c.fillStyle = C('#5e3a1f'); poly(c, [12, -44, 18, -50, 24, -43]); c.fill(); }
      if (!big) {
        // Giáp và bành voi
        c.fillStyle = C(tm.main); rr(c, -16, -40, 30, 9, 3); c.fill();
        c.fillStyle = C('#e5c060'); c.fillRect(-16, -33, 30, 2);
        c.fillStyle = C('#7a4a22'); rr(c, -11, -56, 20, 14, 3); c.fill(); outl(c, 1);
        c.fillStyle = C(tm.main); poly(c, [-13, -55, -1, -64, 11, -55]); c.fill();
        c.translate(-1, -44); human(c, rider, ro);
      } else {
        c.fillStyle = C(tm.main); rr(c, -10, -47, 18, 6, 2); c.fill();
        c.translate(-2, -45); human(c, rider, ro);
      }
      c.restore();
    } else if (m === 'hoverbike') {
      var hb = Math.sin(o.t * 4 + o.blink) * 1.5 - 8;
      c.save(); c.translate(0, hb);
      c.globalCompositeOperation = 'lighter';
      fillE(c, 'rgba(120,220,255,0.35)', 0, 6, 16, 3);
      c.globalCompositeOperation = 'source-over';
      c.fillStyle = grad(c, -16, 0, C('#e9eef5'), C('#6f7c90')); c.beginPath(); c.moveTo(-18, -4); c.lineTo(14, -6); c.quadraticCurveTo(24, -4, 18, 0); c.lineTo(-16, 2); c.closePath(); c.fill(); outl(c, 1);
      c.fillStyle = C(tm.main); poly(c, [-14, -6, 6, -9, 8, -5, -14, -3]); c.fill();
      c.fillStyle = tm.glow; rr(c, -19, -3, 4, 3, 1.5); c.fill();
      c.translate(-3, -8); human(c, rider, ro);
      c.restore();
    }
  }

  /* ========================= CỖ MÁY ========================= */
  function vehicle(c, kind, o) {
    var tm = D.TEAM[o.team], atk = o.atk, wood = C('#8a5a2e'), dw = C('#5e3c1e'), wr = (o.walk * 0.1) % TAU, i;
    function wheel(x, y, r, spokes) {
      c.save(); c.translate(x, y); c.rotate(wr * 14 / r);
      c.fillStyle = C('#4a3018'); circ(c, 0, 0, r); c.fill();
      c.strokeStyle = C('#a77a46'); c.lineWidth = 1.6; circ(c, 0, 0, r - 1.2); c.stroke();
      for (i = 0; i < (spokes || 3); i++) { var a = i * PI / (spokes || 3); line(c, C('#a77a46'), 1.2, -Math.cos(a) * r, -Math.sin(a) * r, Math.cos(a) * r, Math.sin(a) * r); }
      c.restore();
    }
    switch (kind) {
      case 'catapult': {
        c.fillStyle = wood; rr(c, -18, -14, 34, 6, 2); c.fill(); outl(c, 1);
        line(c, dw, 3, -6, -12, -2, -26); line(c, dw, 3, 6, -12, 2, -26);
        var arm = atk > 0 ? -1.6 + (1 - atk) * 0.2 : (o.state === 'attack' ? 0.9 - Math.min(1, 1 - o.cd / 3) * 0.2 : 0.9);
        c.save(); c.translate(0, -24); c.rotate(-arm);
        line(c, wood, 3.2, 0, 0, -22, 0);
        c.fillStyle = dw; ell(c, -23, -2, 4.5, 3); c.fill();
        if (atk <= 0.3) fillE(c, C('#8f8c80'), -23, -5, 3.6, 3.2);
        c.restore();
        c.fillStyle = C(tm.main); poly(c, [-16, -14, -16, -28, -8, -24]); c.fill();
        wheel(-11, -6, 6); wheel(10, -6, 6);
        break;
      }
      case 'ballista': {
        c.fillStyle = wood; rr(c, -16, -14, 30, 6, 2); c.fill(); outl(c, 1);
        line(c, dw, 3, 0, -12, 0, -22);
        c.save(); c.translate(0, -24); c.rotate(-0.15);
        c.fillStyle = C('#a07040'); rr(c, -14, -2, 28, 4, 1.5); c.fill(); outl(c, 0.8);
        c.strokeStyle = grad(c, -12, 12, C('#ffe08a'), C('#a8701c')); c.lineWidth = 2.4;
        c.beginPath(); c.moveTo(8, -12); c.quadraticCurveTo(14, 0, 8, 12); c.stroke();
        var pull = atk > 0.5 ? 0 : 5;
        line(c, '#eee', 0.7, 8, -12, 8 - pull, 0); line(c, '#eee', 0.7, 8, 12, 8 - pull, 0);
        if (atk < 0.5) { line(c, C('#5a3a22'), 1.6, 8 - pull, 0, 20, 0); c.fillStyle = C('#d8dde3'); poly(c, [20, -2, 25, 0, 20, 2]); c.fill(); }
        c.restore();
        c.fillStyle = C(tm.main); rr(c, -14, -13, 6, 4, 1); c.fill();
        wheel(-10, -6, 6, 4); wheel(9, -6, 6, 4);
        break;
      }
      case 'trebuchet': {
        line(c, dw, 3.4, -12, -8, -2, -46); line(c, dw, 3.4, 8, -8, -2, -46);
        c.fillStyle = wood; rr(c, -18, -12, 32, 6, 2); c.fill(); outl(c, 1);
        var ta = atk > 0 ? -1.2 + (1 - atk) * 0.4 : (o.state === 'attack' ? 0.9 : 1.0);
        c.save(); c.translate(-2, -46); c.rotate(-ta);
        line(c, wood, 3, -34, 0, 12, 0);
        c.fillStyle = C('#6b6b6b'); rr(c, 8, 0, 10, 10, 2); c.fill(); outl(c, 0.8);
        line(c, C('#c9a070'), 0.8, -34, 0, -34, 10);
        if (atk <= 0.3) { fillE(c, 'rgba(255,160,60,0.9)', -34, 12, 3.6, 3.6); }
        c.restore();
        c.fillStyle = C(tm.main); poly(c, [-2, -46, -2, -62, 10, -57]); c.fill();
        wheel(-12, -5, 5, 3); wheel(10, -5, 5, 3);
        break;
      }
      case 'cannon': {
        var rec = atk > 0 ? -Math.sin(atk * PI) * 4 : 0;
        c.save(); c.translate(rec, 0);
        c.fillStyle = wood; poly(c, [-16, -10, 6, -12, 8, -6, -16, -4]); c.fill(); outl(c, 1);
        c.save(); c.translate(-2, -15); c.rotate(-0.18);
        c.fillStyle = grad(c, -5, 5, C('#606874'), C('#22262d')); rr(c, -10, -4.5, 30, 9, 4); c.fill(); outl(c, 1);
        c.fillStyle = C('#1a1c20'); rr(c, 18, -5.5, 4, 11, 1.5); c.fill();
        c.fillStyle = C(tm.main); c.fillRect(-6, -4.5, 3, 9);
        if (atk > 0.7) { fillE(c, 'rgba(255,210,100,0.95)', 27, 0, 6, 4); }
        c.restore();
        wheel(-4, -8, 8, 4);
        c.restore();
        break;
      }
      case 'steamTank': {
        var tr = (o.walk * 0.4) % 6;
        c.fillStyle = C('#2a2a2e'); rr(c, -24, -12, 48, 12, 6); c.fill();
        c.fillStyle = C('#55565c'); for (i = 0; i < 6; i++) { circ(c, -18 + i * 7.2, -6, 3.6); c.fill(); }
        c.strokeStyle = C('#8a8b90'); c.lineWidth = 1; c.setLineDash([2, 4]); c.lineDashOffset = -tr; rr(c, -24, -12, 48, 12, 6); c.stroke(); c.setLineDash([]);
        c.fillStyle = grad(c, -36, -10, C('#b78d52'), C('#6a4a22')); rr(c, -22, -34, 40, 24, 5); c.fill(); outl(c, 1.2);
        c.fillStyle = C('#e6c27a'); for (i = 0; i < 5; i++) { circ(c, -18 + i * 8, -31, 1.1); c.fill(); }
        c.fillStyle = C(tm.main); c.fillRect(-22, -22, 40, 4);
        c.fillStyle = C('#3a3a3e'); rr(c, -16, -50, 7, 18, 1.5); c.fill();
        var rec2 = atk > 0 ? -Math.sin(atk * PI) * 3 : 0;
        c.fillStyle = C('#4a4d55'); rr(c, 10 + rec2, -30, 20, 6, 2.5); c.fill(); outl(c, 0.8);
        if (atk > 0.7) fillE(c, 'rgba(255,210,100,0.95)', 33, -27, 5, 3.5);
        c.fillStyle = C('#c9e8ff'); rr(c, -2, -31, 8, 6, 2); c.fill();
        break;
      }
      case 'plasma': {
        var hb = Math.sin(o.t * 3 + o.blink) * 1.5;
        c.save(); c.translate(0, hb - 6);
        c.globalCompositeOperation = 'lighter'; fillE(c, 'rgba(160,120,255,0.3)', 0, 6, 18, 3.5); c.globalCompositeOperation = 'source-over';
        c.fillStyle = grad(c, -14, 4, C('#e7ebf3'), C('#6c7890')); rr(c, -18, -8, 34, 10, 4); c.fill(); outl(c, 1);
        c.fillStyle = C(tm.main); c.fillRect(-16, -4, 30, 2.5);
        c.save(); c.translate(0, -14); c.rotate(-0.25);
        c.fillStyle = C('#4b5266'); rr(c, -6, -4, 26, 8, 3); c.fill(); outl(c, 0.8);
        var ch = o.state === 'attack' ? Math.min(1, 1 - o.cd / 3.2) : 0.3;
        c.globalCompositeOperation = 'lighter';
        fillE(c, 'rgba(220,120,255,0.5)', 22, 0, 4 + ch * 5, 4 + ch * 5); fillE(c, '#ffffff', 22, 0, 1.5 + ch * 2, 1.5 + ch * 2);
        c.globalCompositeOperation = 'source-over';
        c.restore(); c.restore();
        break;
      }
      case 'mech': {
        var mw = o.moving ? Math.sin(o.walk * 0.16) : 0;
        // chân
        [[-1, -mw], [1, mw]].forEach(function (p, j) {
          var col = j === 0 ? C('#5b6576') : C('#7e8899');
          c.save(); c.translate(p[0] * 5, -26); c.rotate(-p[1] * 0.45);
          line(c, col, 6, 0, 0, 0, 13); c.translate(0, 13); c.rotate(p[1] * 0.6 + 0.2);
          line(c, col, 5, 0, 0, 0, 12); c.fillStyle = col; rr(c, -5, 10, 12, 4, 2); c.fill();
          c.restore();
        });
        var by = o.moving ? -Math.abs(mw) * 2 : Math.sin(o.t * 2) * 0.6;
        c.save(); c.translate(0, by);
        c.fillStyle = grad(c, -54, -24, C('#eef2f7'), C('#7b889c')); rr(c, -16, -54, 30, 28, 7); c.fill(); outl(c, 1.3);
        c.fillStyle = C(tm.main); poly(c, [-16, -36, 14, -36, 12, -30, -14, -30]); c.fill();
        c.fillStyle = C('#1b2132'); rr(c, 2, -50, 12, 8, 3); c.fill();
        c.fillStyle = tm.glow; rr(c, 4, -48, 9, 3.4, 1.5); c.fill();
        // tay súng
        var sw2 = o.atk > 0.4 ? -0.5 : 0;
        c.save(); c.translate(10, -40); c.rotate(sw2);
        c.fillStyle = C('#4c5568'); rr(c, -2, -3, 22, 7, 3); c.fill(); outl(c, 0.8);
        c.fillStyle = tm.glow; circ(c, 21, 0.5, o.atk > 0.5 ? 3.5 : 1.6); c.fill();
        c.restore();
        line(c, C('#8f9ab0'), 1.4, -8, -54, -10, -62); fillE(c, tm.glow, -10, -63, 1.6, 1.6);
        c.restore();
        break;
      }
    }
  }

  /* ========================= TRÙM ========================= */
  var BOSS_LOOK = {
    colossus: { t: 'h', big: 3.1, skin: '#c98b4a', cloth: '#8a5a1a', armor: 'bronze', helm: 'crest', weapon: 'dblaxe' },
    general: { t: 'h', big: 3.0, skin: '#e0ad7a', cloth: '#2b2b34', armor: 'lamellar', helm: 'plume', weapon: 'glaive' },
    titan: { t: 'v', kind: 'mech' }
  };
  function boss(c, u, o) {
    var tm = D.TEAM[o.team], k = u.kind, i;
    if (k === 'mammothKing') {
      c.save(); c.scale(2.2, 2.2);
      mount(c, { mount: 'mammoth', rider: { skin: '#e0a571', cloth: '#5a3214', armor: 'fur', helm: 'horns', weapon: 'club' } }, o);
      c.fillStyle = C('#ffd34a'); poly(c, [14, -45, 16, -52, 19, -47, 22, -53, 24, -46]); c.fill();
      c.restore();
    } else if (k === 'colossus' || k === 'general') {
      var L = BOSS_LOOK[k];
      c.save(); c.scale(L.big, L.big);
      human(c, L, { team: o.team, cloth: k === 'general' ? '#2b2b34' : o.cloth, walk: o.walk * 0.6, atk: o.atk, t: o.t, blink: o.blink, moving: o.moving, state: o.state, cd: o.cd, era: o.era, cape: true });
      c.restore();
      // mắt rực sáng
      c.save(); c.globalCompositeOperation = 'lighter';
      fillE(c, k === 'general' ? 'rgba(255,60,40,0.7)' : 'rgba(255,200,80,0.7)', 5 * L.big * 0.9 + 1, -34 * L.big, 4, 3);
      c.restore();
    } else if (k === 'fortress') {
      var tr = (o.walk * 0.5) % 8;
      c.fillStyle = C('#26262b'); rr(c, -60, -22, 120, 22, 11); c.fill();
      c.fillStyle = C('#4f5057'); for (i = 0; i < 9; i++) { circ(c, -50 + i * 12.5, -11, 7); c.fill(); }
      c.strokeStyle = C('#8a8b90'); c.lineWidth = 2; c.setLineDash([4, 6]); c.lineDashOffset = -tr; rr(c, -60, -22, 120, 22, 11); c.stroke(); c.setLineDash([]);
      c.fillStyle = grad(c, -110, -20, C('#9a8a7a'), C('#4e4238')); rr(c, -54, -86, 108, 66, 6); c.fill(); outl(c, 1.6);
      c.fillStyle = C('#6b5d50'); for (i = 0; i < 6; i++) c.fillRect(-54 + i * 19, -94, 12, 10);
      c.fillStyle = C(tm.main); c.fillRect(-54, -60, 108, 6);
      for (i = 0; i < 3; i++) { c.fillStyle = C('#2a2b30'); rr(c, 40, -80 + i * 18, 26 + (o.atk > 0.5 && i === 1 ? -4 : 0), 8, 3); c.fill(); outl(c, 1); }
      c.fillStyle = C('#3a3a3e'); rr(c, -40, -122, 12, 36, 2); c.fill(); rr(c, -20, -114, 10, 28, 2); c.fill();
      c.fillStyle = C('#ffd47a'); for (i = 0; i < 3; i++) { rr(c, -36 + i * 22, -78, 8, 10, 2); c.fill(); }
      c.fillStyle = C(tm.main); poly(c, [10, -86, 10, -126, 34, -118, 10, -110]); c.fill();
      line(c, C('#2a2a2a'), 2, 10, -86, 10, -128);
    } else if (k === 'titan') {
      c.save(); c.scale(2.6, 2.6);
      vehicle(c, 'mech', o);
      c.restore();
      c.save(); c.globalCompositeOperation = 'lighter';
      fillE(c, 'rgba(255,60,60,' + (0.4 + Math.sin(o.t * 6) * 0.2) + ')', 22, -122, 10, 6);
      c.restore();
    }
  }

  /* ========================= VẼ MỘT QUÂN ========================= */
  // Trả về chiều cao gần đúng của quân (để vẽ thanh máu)
  D.unitHeight = function (u) {
    if (u.boss) return { mammothKing: 120, colossus: 130, general: 125, fortress: 128, titan: 175 }[u.kind] || 120;
    var L = u.ud.look;
    if (L.t === 'm') return { boar: 44, horse: 58, chariot: 56, mammoth: 78, elephant: 82, hoverbike: 52 }[L.mount] || 50;
    if (L.t === 'v') return { catapult: 34, ballista: 30, trebuchet: 64, cannon: 28, steamTank: 52, plasma: 32, mech: 66 }[L.kind] || 40;
    return 44 * (L.big || 1);
  };
  // Màu áo đã pha màu phe để dễ phân biệt 2 bên
  function clothOf(u, cloth) {
    var k = '_c' + cloth;
    if (!u[k]) u[k] = mix(cloth, D.TEAM[u.side].main, 0.42);
    return u[k];
  }
  D.drawUnit = function (c, u, t, y) {
    var L = u.ud.look;
    c.save();
    c.translate(u.x, y);
    if (u.dead) {
      var k = Math.min(1, u.deadT / 1.1);
      c.globalAlpha = 1 - k * k;
      if (u.vanish) c.globalAlpha = (1 - k) * 0.6;
      else if (L.t === 'h' && !u.boss) { c.rotate(-u.dir * Math.min(1, u.deadT * 4) * 1.35); }
      else c.translate(0, k * 8);
    }
    if (u.ghost) c.globalAlpha *= 0.62;
    c.scale(u.dir, 1);
    tint = null;
    if (u.flash > 0 && !u.dead) tint = { c: '#ffffff', a: 0.65 };
    else if (u.freezeT > 0) tint = { c: '#a6ecff', a: 0.55 };
    else if (u.ghost) tint = { c: '#c5f0ff', a: 0.55 };
    var o = {
      team: u.side, walk: u.walk, atk: u.atk, t: t, blink: u.blink, moving: u.state === 'walk' && !u.dead && !(u.freezeT > 0),
      state: u.state, cd: u.cd, era: u.era
    };
    if (u.boss) { o.cloth = clothOf(u, '#8a5a1a'); boss(c, u, o); }
    else if (L.t === 'h') { o.cloth = clothOf(u, L.cloth); human(c, L, o); }
    else if (L.t === 'm') { o.riderCloth = clothOf(u, L.rider.cloth); mount(c, L, o); }
    else vehicle(c, L.kind, o);
    tint = null;
    if (u.stunT > 0 && !u.dead) {
      var hh = D.unitHeight(u);
      for (var i = 0; i < 3; i++) { var a = t * 5 + i * TAU / 3; fillE(c, '#ffe36a', Math.cos(a) * 9, -hh - 4 + Math.sin(a) * 3, 2.2, 2.2); }
    }
    c.restore();
  };

  /* ========================= CHÂN DUNG (nút luyện quân) ========================= */
  var portraitCache = {};
  D.portrait = function (era, idx, px, side) {
    var key = era + '_' + idx + '_' + px + '_' + (side || 0);
    if (portraitCache[key]) return portraitCache[key];
    var cv = document.createElement('canvas');
    cv.width = cv.height = px;
    var c = cv.getContext('2d'), ud = CT.ERAS[era].units[idx];
    var fake = { ud: ud, x: 0, dir: 1, side: side || 0, walk: 0, atk: 0, blink: 1, state: 'idle', cd: 1, era: era, flash: 0, freezeT: 0, stunT: 0, dead: false };
    var h = D.unitHeight(fake), L = ud.look;
    var w = L.t === 'm' ? (L.mount === 'mammoth' || L.mount === 'elephant' ? 76 : 60) : L.t === 'v' ? (L.kind === 'steamTank' || L.kind === 'mech' ? 62 : 56) : 40;
    var s = Math.min(px / (h + 8), px / (w + 6)) * 0.98;
    c.translate(px / 2 - (L.t === 'm' && L.mount === 'elephant' ? 4 : 0) * s, px - 3);
    c.scale(s, s);
    D.drawUnit(c, fake, 0.5, 0);
    portraitCache[key] = cv;
    return cv;
  };
  D.bossPortrait = function (era, px) {
    var key = 'b' + era + '_' + px;
    if (portraitCache[key]) return portraitCache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = px;
    var c = cv.getContext('2d');
    var fake = { ud: CT.ERAS[era].units[5], boss: true, kind: CT.ERAS[era].boss.kind, x: 0, dir: -1, side: 1, walk: 0, atk: 0, blink: 1, state: 'idle', cd: 1, era: era, flash: 0, freezeT: 0, stunT: 0 };
    var h = D.unitHeight(fake), s = px / (h + 14);
    c.translate(px / 2, px - 3); c.scale(s, s);
    D.drawUnit(c, fake, 0.5, 0);
    portraitCache[key] = cv;
    return cv;
  };

})(typeof window !== 'undefined' ? (window.CT = window.CT || {}) : (globalThis.CT = globalThis.CT || {}));
