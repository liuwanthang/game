/* =====================================================================
   VẼ 3D ISOMETRIC (Canvas 2D, không thư viện)
   ---------------------------------------------------------------------
   - Toạ độ "thế giới" (world) là mặt phẳng x, y (px) + độ cao z.
   - Chiếu isometric: màn hình X = (x - y)·0.866, Y = (x + y)·0.5 - z.
   - Mọi vật thể có chiều cao được xếp theo độ sâu (x + y) rồi mới vẽ,
     nên vật ở gần che vật ở xa như thật.
   - Ánh sáng từ phía trên bên trái: mặt trái sáng, mặt phải tối, có bóng đổ.
   ===================================================================== */
(function () {
  var L = NT.logic, B = NT.BALANCE;
  var R = NT.render = {};
  var ctx = null;

  /* ---------- BỐ CỤC BẢN ĐỒ (toạ độ thế giới) ---------- */
  var T = 64;                         // cạnh 1 ô đất
  var FIELD = { x: 40, y: 210 };      // góc ruộng
  R.WORLD = { w: 1120, h: 1060 };
  R.T = T; R.FIELD = FIELD;
  R.plotRect = function (i) {
    var c = i % L.COLS, r = Math.floor(i / L.COLS);
    return { x: FIELD.x + c * T, y: FIELD.y + r * T, w: T, h: T };
  };
  R.penRect = function (k) { return { x: 610 + (k % 2) * 250, y: 200 + Math.floor(k / 2) * 190, w: 225, h: 165 }; };
  R.machineRect = function (k) { return { x: 40 + (k % 4) * 265, y: 800 + Math.floor(k / 4) * 130, w: 235, h: 105 }; };
  R.BUILDINGS = {
    house:  { x: 40,  y: 30, w: 150, h: 135, name: 'Nhà', H: 120 },
    barn:   { x: 215, y: 30, w: 140, h: 135, name: 'Kho', H: 130 },
    orders: { x: 385, y: 60, w: 110, h: 90,  name: 'Bảng đơn hàng', H: 95 },
    market: { x: 530, y: 40, w: 150, h: 125, name: 'Chợ', H: 100 },
    quest:  { x: 715, y: 50, w: 110, h: 110, name: 'Nhiệm vụ', H: 150 },
    build:  { x: 860, y: 40, w: 140, h: 125, name: 'Xây dựng', H: 110 }
  };
  var PEN_PRODUCT_COLOR = { ga: '#e7cf8a', vit: '#8fd06a', bo: '#86c455', de: '#a3c25e', ong: '#94d076', cuu: '#93c763' };

  /* ---------- PHÉP CHIẾU ---------- */
  var CI = 0.866, SI = 0.5;
  function P(x, y, z) { return [(x - y) * CI, (x + y) * SI - (z || 0)]; }
  function unP(px, py) { var a = px / CI, b = py / SI; return { x: (a + b) / 2, y: (b - a) / 2 }; }
  R.project = P;

  /* ---------- CAMERA (toạ độ đã chiếu) ---------- */
  R.cam = { x: 0, y: 0, z: 1 };
  var PB = (function () { // biên camera
    var pts = [P(-260, -260), P(1380, -260), P(1380, 1320), P(-260, 1320)];
    return { x0: Math.min(pts[0][0], pts[3][0]), x1: Math.max(pts[1][0], pts[2][0]), y0: pts[0][1] - 120, y1: pts[2][1] };
  })();
  R.toWorld = function (sx, sy) { return unP(sx / R.cam.z + R.cam.x, sy / R.cam.z + R.cam.y); };
  R.toScreen = function (wx, wy, wz) { var p = P(wx, wy, wz); return { x: (p[0] - R.cam.x) * R.cam.z, y: (p[1] - R.cam.y) * R.cam.z }; };
  R.clampCam = function (W, H) {
    var c = R.cam, vw = W / c.z, vh = H / c.z;
    // vùng nông trại chính, cho phép kéo ra ngoài một chút
    var x0 = -1150, x1 = 1200, y0 = -700, y1 = 1350;
    if (vw > x1 - x0) c.x = (x0 + x1 - vw) / 2; else c.x = Math.max(x0, Math.min(x1 - vw, c.x));
    if (vh > y1 - y0) c.y = (y0 + y1 - vh) / 2; else c.y = Math.max(y0, Math.min(y1 - vh, c.y));
  };
  R.zoomAt = function (sx, sy, z, W, H) {
    var px = sx / R.cam.z + R.cam.x, py = sy / R.cam.z + R.cam.y;
    R.cam.z = Math.max(0.3, Math.min(2.2, z));
    R.cam.x = px - sx / R.cam.z; R.cam.y = py - sy / R.cam.z;
    R.clampCam(W, H);
  };
  R.fitStart = function (W, H, topPad, botPad, focus) {
    var availH = Math.max(200, H - topPad - botPad), z, c;
    if (W > 900 && availH > 520) { z = Math.min(W / 1500, availH / 860); c = P(560, 430); }
    else { z = Math.min(W / 600, availH / 440); c = focus ? P(focus.x, focus.y, 20) : P(FIELD.x + 4 * T, FIELD.y + 3 * T, 10); }
    R.cam.z = Math.max(0.42, Math.min(1.3, z));
    R.cam.x = c[0] - W / 2 / R.cam.z;
    R.cam.y = c[1] - (topPad + availH / 2) / R.cam.z;
    R.clampCam(W, H);
  };

  /* ---------- MÀU & HÌNH CƠ BẢN ---------- */
  var shadeCache = {};
  function shade(c, a) {
    var k = c + a; if (shadeCache[k]) return shadeCache[k];
    var r, g, b;
    if (c[0] === '#') { var n = parseInt(c.length === 4 ? c[1] + c[1] + c[2] + c[2] + c[3] + c[3] : c.slice(1), 16); r = n >> 16; g = n >> 8 & 255; b = n & 255; }
    else { var m = c.match(/\d+(\.\d+)?/g); r = +m[0]; g = +m[1]; b = +m[2]; }   // dạng rgb(...)
    if (a < 0) { r *= 1 + a; g *= 1 + a; b *= 1 + a; } else { r += (255 - r) * a; g += (255 - g) * a; b += (255 - b) * a; }
    return (shadeCache[k] = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')');
  }
  R.shade = shade;
  function poly(pts, fill, stroke, lw) {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function line(a, b, col, lw) { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.strokeStyle = col; ctx.lineWidth = lw || 1; ctx.stroke(); }
  function circle(x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
  function ellipse(x, y, rx, ry, fill, rot) { ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
  /* Khối tròn có ánh sáng (nhìn như 3D) */
  function blob(x, y, rx, ry, col, rot) {
    if (rx < 4 && ry < 4) { ellipse(x, y, rx, ry, col, rot); return; }
    var g = ctx.createRadialGradient(x - rx * 0.35, y - ry * 0.45, Math.min(rx, ry) * 0.1, x, y, Math.max(rx, ry) * 1.05);
    g.addColorStop(0, shade(col, 0.4)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.32));
    ellipse(x, y, rx, ry, g, rot);
  }
  function ball(x, y, r, col) {
    blob(x, y, r, r, col);
    if (r >= 3) circle(x - r * 0.35, y - r * 0.4, r * 0.25, 'rgba(255,255,255,.7)');
  }
  function rr(x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  R.rr = function (c, x, y, w, h, r) { var o = ctx; ctx = c; rr(x, y, w, h, r); ctx = o; };
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  function text(s, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px ' + FONT;
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#fff'; ctx.fillText(s, x, y);
  }
  /* Nhãn & bong bóng được vẽ sau cùng (không bị nhà cửa che) */
  var overlays = null;
  function later(fn) { if (overlays) overlays.push(fn); else fn(); }
  function label(s, x, y, size, bg, fg) {
    if (overlays) { overlays.push(function () { label(s, x, y, size, bg, fg); }); return; }
    ctx.font = '700 ' + size + 'px ' + FONT;
    var w = ctx.measureText(s).width + size;
    rr(x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.6);
    ctx.fillStyle = bg || 'rgba(45,30,14,.85)'; ctx.fill();
    text(s, x, y + 1, size, fg || '#fff');
  }
  function bubble(x, y, s, n, warn) {
    if (overlays) { overlays.push(function () { bubble(x, y, s, n, warn); }); return; }
    var bob = Math.sin(now * 4 + x) * 3;
    ctx.save(); ctx.translate(x, y + bob);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; rr(-21, -15, 44, 34, 14); ctx.fill();
    ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 24); ctx.lineTo(6, 14); ctx.fillStyle = warn ? '#ffe3da' : '#fff'; ctx.fill();
    rr(-22, -18, 44, 34, 14); ctx.fill();
    ctx.strokeStyle = warn ? '#d9442b' : '#d2ad6b'; ctx.lineWidth = 2; ctx.stroke();
    if (!icon(s, 0, -1, 32)) text(s, 0, -1, 20, '#000');
    if (n > 1) { circle(20, -16, 10, '#e0402b'); text(String(n), 20, -15, 12, '#fff'); }
    ctx.restore();
  }

  /* Vẽ icon 3D (js/icons.js) tại (x, y); trả false nếu không có */
  function icon(key, x, y, size) {
    if (!NT.icons || !NT.icons.has(key)) return false;
    ctx.drawImage(NT.icons.canvas(key), x - size / 2, y - size / 2, size, size);
    return true;
  }
  /* Mắt tròn bóng dễ thương cho con vật & người */
  function cuteEye(x, y, r) { ellipse(x, y, r * 0.8, r, '#1a1008'); circle(x + r * 0.28, y - r * 0.35, r * 0.36, '#ffffff'); }
  function cheek(x, y, r) { ellipse(x, y, r, r * 0.6, 'rgba(255,120,140,.45)'); }

  /* ---------- KHỐI 3D ---------- */
  /* Hộp: chân (x,y) rộng w (trục x), sâu d (trục y), cao h, đặt ở độ cao z0 */
  function box(x, y, w, d, h, col, z0, opt) {
    z0 = z0 || 0; opt = opt || {};
    var A = P(x, y, z0 + h), Bt = P(x + w, y, z0 + h), C = P(x + w, y + d, z0 + h), D = P(x, y + d, z0 + h);
    var B0 = P(x + w, y, z0), C0 = P(x + w, y + d, z0), D0 = P(x, y + d, z0);
    poly([D, C, C0, D0], opt.left || shade(col, -0.1));          // mặt trước-trái (hướng +y)
    poly([Bt, C, C0, B0], opt.right || shade(col, -0.3));        // mặt trước-phải (hướng +x)
    if (!opt.noTop) poly([A, Bt, C, D], opt.top || shade(col, 0.08));
    if (opt.edge) { line(C, C0, 'rgba(0,0,0,.12)', 1); }
  }
  /* Bóng đổ của khối trên mặt đất (lệch về bên phải - phía sau) */
  function shadow(x, y, w, d, h, alpha) {
    var o = h * 0.45;
    poly([P(x + o * 0.2, y + o, 0), P(x + w + o, y + o * 0.2, 0), P(x + w + o, y + d + o * 0.4, 0), P(x + o * 0.4, y + d + o, 0)], 'rgba(20,40,10,' + (alpha || 0.2) + ')');
  }
  /* Mái hai mái, nóc chạy theo trục x; wall = màu tường để vẽ tam giác đầu hồi */
  function roofX(x, y, w, d, h, rh, col, ov, wall) {
    ov = ov || 6;
    var x0 = x - ov, x1 = x + w + ov, y0 = y - ov, y1 = y + d + ov, ym = y + d / 2;
    poly([P(x0, y0, h - 2), P(x1, y0, h - 2), P(x1, ym, h + rh), P(x0, ym, h + rh)], shade(col, -0.35));  // mái sau
    poly([P(x + w, y, h), P(x + w, ym, h + rh), P(x + w, y + d, h)], shade(wall || col, wall ? -0.3 : -0.5)); // đầu hồi
    poly([P(x0, ym, h + rh), P(x1, ym, h + rh), P(x1, y1, h - 2), P(x0, y1, h - 2)], col);               // mái trước
    for (var k = 1; k < 5; k++) { var t = k / 5; line(P(x0, ym + (y1 - ym) * t, h + rh - (rh + 2) * t), P(x1, ym + (y1 - ym) * t, h + rh - (rh + 2) * t), shade(col, -0.18), 1.5); }
    line(P(x1, y0, h - 2), P(x1, ym, h + rh), shade(col, -0.45), 3);   // mép mái
    line(P(x1, ym, h + rh), P(x1, y1, h - 2), shade(col, -0.45), 3);
    line(P(x0, ym, h + rh), P(x1, ym, h + rh), shade(col, 0.25), 2);   // nóc
  }
  /* Mặt hướng +y (phía trước-trái): hình chữ nhật trên tường y = Y */
  function faceY(Y, x0, x1, z0, z1, fill, stroke) { poly([P(x0, Y, z1), P(x1, Y, z1), P(x1, Y, z0), P(x0, Y, z0)], fill, stroke, 2); }
  function faceX(X, y0, y1, z0, z1, fill, stroke) { poly([P(X, y0, z1), P(X, y1, z1), P(X, y1, z0), P(X, y0, z0)], fill, stroke, 2); }
  /* Hình tròn nằm trên mặt đất (iso ellipse) */
  function groundCircle(cx, cy, r, fill, z) {
    var pts = []; for (var a = 0; a < 24; a++) { var t = a / 24 * Math.PI * 2; pts.push(P(cx + Math.cos(t) * r, cy + Math.sin(t) * r, z || 0)); }
    poly(pts, fill);
  }
  /* Cây to: thân trụ + tán nhiều khối cầu */
  function bigTree(x, y, s, col, fruit) {
    var b = P(x, y);
    ellipse(b[0] + 14 * s, b[1] + 4 * s, 30 * s, 12 * s, 'rgba(20,40,10,.25)');
    var tw = 7 * s, th = 34 * s;
    var g = ctx.createLinearGradient(b[0] - tw, 0, b[0] + tw, 0); g.addColorStop(0, '#9a6638'); g.addColorStop(1, '#5d3a1c');
    ctx.fillStyle = g; ctx.fillRect(b[0] - tw, b[1] - th, tw * 2, th);
    ellipse(b[0], b[1], tw, tw * 0.5, '#5d3a1c');
    var cy = b[1] - th - 18 * s;
    blob(b[0] - 16 * s, cy + 8 * s, 22 * s, 20 * s, shade(col, -0.12));
    blob(b[0] + 17 * s, cy + 6 * s, 22 * s, 20 * s, shade(col, -0.2));
    blob(b[0], cy - 10 * s, 26 * s, 24 * s, col);
    if (fruit) [[-14, 4], [10, -8], [18, 10], [-4, -18], [0, 12]].forEach(function (q) { ball(b[0] + q[0] * s, cy + q[1] * s, 3.5 * s, fruit); });
  }
  function pine(x, y, s, col) {
    var b = P(x, y);
    ellipse(b[0] + 10 * s, b[1] + 3 * s, 20 * s, 8 * s, 'rgba(20,40,10,.25)');
    ctx.fillStyle = '#6b4425'; ctx.fillRect(b[0] - 3 * s, b[1] - 12 * s, 6 * s, 12 * s);
    for (var k = 0; k < 3; k++) {
      var w = (22 - k * 5) * s, yy = b[1] - 10 * s - k * 16 * s;
      ctx.beginPath(); ctx.moveTo(b[0] - w, yy); ctx.lineTo(b[0], yy - 26 * s); ctx.lineTo(b[0] + w, yy); ctx.closePath();
      ctx.fillStyle = shade(col, -0.05 * k); ctx.fill();
      ctx.beginPath(); ctx.moveTo(b[0], yy - 26 * s); ctx.lineTo(b[0] + w, yy); ctx.lineTo(b[0] + w * 0.2, yy); ctx.closePath();
      ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fill();
    }
  }

  /* ---------- HIỆU ỨNG ---------- */
  var floats = [], particles = [], now = 0;
  R.float = function (x, y, txt, color, ic) { floats.push({ x: x, y: y, text: txt, color: color || '#fff', t: 0, ic: ic }); };
  /* Hạt bay lên (thu hoạch, tưới, xây) — toạ độ thế giới */
  R.burst = function (x, y, kind) {
    var cols = { harvest: ['#ffe066', '#fff3a8', '#8be06b'], water: ['#7fd0ff', '#b8e6ff', '#ffffff'], coin: ['#ffd23d', '#ffb81c'], build: ['#c9a06b', '#ffffff', '#e0c090'], pest: ['#a6ff7a', '#e8ffd8'] }[kind] || ['#fff'];
    for (var i = 0; i < 14; i++) {
      var a = Math.random() * Math.PI * 2, sp = 40 + Math.random() * 90;
      particles.push({ x: x, y: y, z: 10, vx: Math.cos(a) * sp * 0.5, vy: Math.sin(a) * sp * 0.5, vz: 80 + Math.random() * 120, c: cols[i % cols.length], t: 0, r: 2 + Math.random() * 3 });
    }
  };
  var wander = {};
  function animalsOf(id, n, rect) {
    var arr = wander[id] || (wander[id] = []);
    while (arr.length < n) arr.push({ x: rect.x + 70 + Math.random() * (rect.w - 90), y: rect.y + 30 + Math.random() * (rect.h - 50), tx: 0, ty: 0, wait: Math.random() * 2, dir: 1 });
    arr.length = n;
    return arr;
  }

  /* ---------- MẶT ĐẤT ---------- */
  var rnd = (function () { var seed = 11; return function () { seed = seed * 16807 % 2147483647; return seed / 2147483647; }; })();
  var tufts = []; for (var ti = 0; ti < 420; ti++) tufts.push({ x: rnd() * 1700 - 300, y: rnd() * 1600 - 260, r: 0.6 + rnd() * 0.8, f: rnd() < 0.1, c: rnd() });
  // cây trang trí quanh nông trại (ngoài vùng làm việc)
  var decor = [];
  (function () {
    var spots = [];
    for (var k = 0; k < 16; k++) spots.push([-130 + rnd() * 70, -80 + k * 80 + rnd() * 30]);           // mép trái
    for (var k2 = 0; k2 < 14; k2++) spots.push([-60 + k2 * 90 + rnd() * 30, -150 + rnd() * 60]);        // mép trên
    for (var k3 = 0; k3 < 14; k3++) spots.push([1160 + rnd() * 90, -60 + k3 * 85 + rnd() * 30]);         // mép phải
    for (var k4 = 0; k4 < 14; k4++) spots.push([-60 + k4 * 95 + rnd() * 30, 1100 + rnd() * 80]);         // mép dưới
    spots.forEach(function (p, i) { decor.push({ x: p[0], y: p[1], kind: rnd() < 0.45 ? 'pine' : 'tree', s: 0.8 + rnd() * 0.5, flip: i }); });
    for (var r = 0; r < 26; r++) decor.push({ x: -200 + rnd() * 1500, y: -200 + rnd() * 1400, kind: 'rock', s: 0.6 + rnd() * 0.8 });
  })();
  function inWork(x, y) { return x > -20 && x < 1130 && y > -10 && y < 1080; }
  decor = decor.filter(function (d) { return (d.kind !== 'rock' || !inWork(d.x, d.y)) && Math.hypot(d.x + 170, d.y - 640) > 130; });

  function drawGround(s, W, H) {
    var se = NT.SEASONS[L.season(s)], sn = L.season(s);
    // vùng cỏ lớn
    poly([P(-1400, -1400), P(2600, -1400), P(2600, 2600), P(-1400, 2600)], se.grass);
    // vùng nông trại sáng hơn một chút
    poly([P(-10, -10), P(1130, -10), P(1130, 1075), P(-10, 1075)], shade(se.grass, 0.06));
    tufts.forEach(function (t) {
      var p = P(t.x, t.y);
      ctx.strokeStyle = t.c < 0.5 ? se.grass2 : shade(se.grass, -0.18); ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p[0] - 4 * t.r, p[1]); ctx.lineTo(p[0] - 6 * t.r, p[1] - 7 * t.r);
      ctx.moveTo(p[0], p[1]); ctx.lineTo(p[0], p[1] - 9 * t.r);
      ctx.moveTo(p[0] + 4 * t.r, p[1]); ctx.lineTo(p[0] + 6 * t.r, p[1] - 7 * t.r);
      ctx.stroke();
      if (t.f) circle(p[0], p[1] - 9 * t.r, 2.6, sn === 3 ? '#ffffff' : sn === 2 ? '#e8a33a' : (t.c < 0.5 ? '#ffd84d' : '#ff8fb8'));
    });
    // đường đất
    var path = '#dcc08a', path2 = '#c9a96e';
    [[20, 180, 1090, 22], [578, 180, 22, 610], [20, 775, 1090, 22], [20, 180, 22, 615]].forEach(function (r) {
      poly([P(r[0], r[1]), P(r[0] + r[2], r[1]), P(r[0] + r[2], r[1] + r[3]), P(r[0], r[1] + r[3])], path);
    });
    for (var k = 0; k < 60; k++) { var px = 30 + (k * 97) % 1070, py = (k % 3 === 0) ? 190 : (k % 3 === 1 ? 785 : 200 + (k * 53) % 590); var q = P(k % 3 === 2 ? 589 : px, py); circle(q[0], q[1], 1.6, path2); }
    // ao nước bên trái
    groundCircle(-170, 640, 95, '#4a9fd6');
    groundCircle(-170, 640, 82, '#69b9ea');
    groundCircle(-185, 625, 50, '#8ccff3');
    var w = P(-170, 640); for (var rp = 0; rp < 3; rp++) { var ph = (now * 0.35 + rp / 3) % 1; ctx.globalAlpha = 0.5 * (1 - ph); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(w[0] + 20, w[1] + 5, 10 + ph * 40, (10 + ph * 40) * 0.5, 0, 0, Math.PI * 2); ctx.stroke(); } ctx.globalAlpha = 1;
    // đất ruộng (nền tối dưới các ô)
    var fx = FIELD.x - 8, fy = FIELD.y - 8, fw = L.COLS * T + 16, fh = L.ROWS * T + 16;
    poly([P(fx, fy), P(fx + fw, fy), P(fx + fw, fy + fh), P(fx, fy + fh)], shade(se.grass, -0.12));
  }

  /* ---------- CÂY TRỒNG (vẽ đứng tại tâm ô) ---------- */
  function drawCrop(p, cx, by) {
    var c = NT.CROP[p.crop], k = Math.min(1, p.g / c.time), ripe = L.isRipe(p);
    var s = 1.15;
    if (p.dead) {
      if (c.tree) { ellipse(cx, by - 2, 16, 8, '#6b4425'); ellipse(cx, by - 6, 13, 6, '#a3794d'); for (var rg = 1; rg < 3; rg++) { ctx.strokeStyle = '#7a5530'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(cx, by - 6, rg * 4, rg * 2, 0, 0, Math.PI * 2); ctx.stroke(); } }
      else { ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 3; for (var d = -1; d <= 1; d++) { ctx.beginPath(); ctx.moveTo(cx + d * 12, by); ctx.quadraticCurveTo(cx + d * 12 + 4, by - 16, cx + d * 14 + 12, by - 8); ctx.stroke(); } }
      return;
    }
    if (k < 0.12 && !c.tree) { for (var j = -1; j <= 1; j++) blob(cx + j * 14, by - 3 + Math.abs(j) * 3, 6, 3.5, '#6a4426'); return; }
    var sway = Math.sin(now * 2 + cx * 0.05) * 1.5, grow = 0.35 + 0.65 * k;
    var green = '#3fa34d', dark = '#2c7a3a';
    switch (c.shape) {
      case 'grain': case 'grass':
        for (var i = 0; i < 7; i++) {
          var sx = cx - 24 + i * 8, hh = (c.shape === 'grass' ? 32 : 40) * grow * s * (0.85 + (i % 3) * 0.08), yb = by + (i % 2) * 4;
          ctx.strokeStyle = ripe && c.shape === 'grain' ? '#c9a13a' : (c.shape === 'grass' ? (i % 2 ? c.color : shade(c.color, 0.2)) : (i % 2 ? green : dark));
          ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, yb); ctx.quadraticCurveTo(sx + sway, yb - hh / 2, sx + sway * 2, yb - hh); ctx.stroke();
          if (c.shape === 'grain' && k > 0.6) blob(sx + sway * 2, yb - hh - 4, 3.5, 8, ripe ? c.color : '#a7d66b');
        }
        break;
      case 'tall': case 'cane':
        for (var i2 = 0; i2 < 3; i2++) {
          var sx2 = cx - 18 + i2 * 18, yb2 = by + (i2 === 1 ? -4 : 2), h2 = 50 * grow;
          ctx.strokeStyle = c.shape === 'cane' ? c.color : green; ctx.lineWidth = c.shape === 'cane' ? 6 : 4;
          ctx.beginPath(); ctx.moveTo(sx2, yb2); ctx.lineTo(sx2 + sway, yb2 - h2); ctx.stroke();
          if (c.shape === 'cane') { ctx.strokeStyle = shade(c.color, 0.5); ctx.lineWidth = 1.5; for (var sg = 1; sg < 4; sg++) { ctx.beginPath(); ctx.moveTo(sx2 - 3, yb2 - h2 * sg / 4); ctx.lineTo(sx2 + 3, yb2 - h2 * sg / 4); ctx.stroke(); } }
          blob(sx2 + 8 + sway, yb2 - h2 * 0.6, 10, 3.5, dark, -0.5);
          blob(sx2 - 8 + sway, yb2 - h2 * 0.8, 10, 3.5, green, 0.5);
          if (ripe && c.shape === 'tall') { blob(sx2 + 5 + sway, yb2 - h2 * 0.45, 5, 11, c.color, 0.3); ellipse(sx2 + 3 + sway, yb2 - h2 * 0.45 + 9, 4, 6, '#7cbf4a', 0.3); }
        }
        break;
      case 'root':
        for (var i3 = 0; i3 < 4; i3++) {
          var sx3 = cx - 21 + i3 * 14, yb3 = by + (i3 % 2) * 5 - 2;
          if (ripe) { ctx.beginPath(); ctx.moveTo(sx3 - 7, yb3 - 3); ctx.lineTo(sx3 + 7, yb3 - 3); ctx.lineTo(sx3, yb3 + 9); ctx.fillStyle = c.color; ctx.fill(); ellipse(sx3, yb3 - 3, 7, 3, shade(c.color, 0.2)); }
          for (var lf = -1; lf <= 1; lf++) blob(sx3 + lf * 4 + sway, yb3 - 12 * grow - 4, 3.5, 12 * grow, lf ? green : dark, lf * 0.4);
        }
        break;
      case 'leafy':
        for (var q = 0; q < 2; q++) {
          var lx = cx + (q ? 14 : -14), ly = by + (q ? 3 : -3);
          for (var a = 0; a < 6; a++) { var ang = a / 6 * Math.PI * 2; blob(lx + Math.cos(ang) * 8 * grow, ly - 12 + Math.sin(ang) * 5 * grow, 10 * grow, 7 * grow, a % 2 ? c.color : '#7fd66b', ang); }
          blob(lx, ly - 13, 6 * grow, 5 * grow, '#c4f0a6');
        }
        break;
      case 'bush': case 'cotton':
        [[-14, -2], [14, 2]].forEach(function (o) {
          var bx = cx + o[0], bb = by + o[1];
          blob(bx - 8, bb - 12 * grow, 11 * grow, 10 * grow, dark);
          blob(bx + 8, bb - 12 * grow, 11 * grow, 10 * grow, dark);
          blob(bx, bb - 20 * grow, 12 * grow, 11 * grow, green);
          if (ripe || k > 0.85) {
            [[-8, -14], [6, -22], [9, -9], [-3, -25], [-1, -8]].forEach(function (f) {
              if (c.shape === 'cotton') blob(bx + f[0], bb + f[1], ripe ? 6 : 3, ripe ? 5 : 3, '#ffffff');
              else if (c.id === 'ot') blob(bx + f[0], bb + f[1], 2.5, 7, ripe ? c.color : '#7cc34f', 0.3);
              else ball(bx + f[0], bb + f[1], ripe ? 4.5 : 2.5, ripe ? c.color : '#9ccf63');
            });
          }
        });
        break;
      case 'vine':
        ctx.strokeStyle = green; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 30, by); ctx.bezierCurveTo(cx - 12, by - 18, cx + 12, by + 8, cx + 30, by - 8); ctx.stroke();
        blob(cx - 20, by - 10, 9, 6, dark); blob(cx + 22, by - 13, 9, 6, green); blob(cx - 4, by + 6, 8, 5, green);
        if (k > 0.5) {
          var fr = (ripe ? 15 : 8) * grow;
          if (c.id === 'duahau') {
            blob(cx, by - 8, fr * 1.25, fr, c.color);
            ctx.strokeStyle = '#1c5e26'; ctx.lineWidth = 2;
            for (var st = -1; st <= 1; st++) { ctx.beginPath(); ctx.ellipse(cx, by - 8, fr * 1.2 * (Math.abs(st) * 0.6 + 0.08), fr * 0.95, 0, 0, Math.PI * 2); ctx.stroke(); }
          } else {
            blob(cx, by - 8, fr * 1.2, fr * 0.9, ripe ? c.color : '#b7c94a');
            ctx.strokeStyle = shade(ripe ? c.color : '#b7c94a', -0.25); ctx.lineWidth = 1.5;
            for (var sr = -1; sr <= 1; sr += 2) { ctx.beginPath(); ctx.ellipse(cx + sr * fr * 0.35, by - 8, fr * 0.45, fr * 0.85, 0, 0, Math.PI * 2); ctx.stroke(); }
            ctx.fillStyle = '#5a7a2a'; ctx.fillRect(cx - 2, by - 8 - fr * 0.9 - 4, 4, 6);
          }
        }
        break;
      case 'flower':
        for (var fl = -1; fl <= 1; fl += 2) {
          var fx = cx + fl * 15, fb = by + fl * 3, fh = 52 * grow;
          ctx.strokeStyle = green; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fb); ctx.lineTo(fx + sway, fb - fh); ctx.stroke();
          blob(fx + 7, fb - fh * 0.5, 8, 3.5, dark, -0.4);
          if (k > 0.5) {
            var pr = ripe ? 12 : 6;
            for (var pt = 0; pt < 12; pt++) { var pa = pt / 12 * Math.PI * 2; ellipse(fx + sway + Math.cos(pa) * pr * 0.8, fb - fh + Math.sin(pa) * pr * 0.8, pr * 0.45, pr * 0.2, pt % 2 ? c.color : shade(c.color, -0.12), pa); }
            blob(fx + sway, fb - fh, pr * 0.45, pr * 0.45, '#6b3e1d');
          }
        }
        break;
      case 'tree':
        var th = 18 + 22 * grow;
        var tg = ctx.createLinearGradient(cx - 5, 0, cx + 5, 0); tg.addColorStop(0, '#9a6638'); tg.addColorStop(1, '#5d3a1c');
        ctx.fillStyle = tg; ctx.fillRect(cx - 5, by - th, 10, th);
        blob(cx - 12, by - th, 12 + 7 * grow, 11 + 6 * grow, shade(dark, -0.05));
        blob(cx + 13, by - th - 2, 12 + 7 * grow, 11 + 6 * grow, dark);
        blob(cx, by - th - 10, 16 + 11 * grow, 14 + 9 * grow, green);
        if (k > 0.8) [[-12, -6], [9, -14], [0, -24], [14, -2], [-16, -18], [4, 2], [-4, -12]].forEach(function (f) { ball(cx + f[0], by - th + f[1], ripe ? 5 : 3, ripe ? c.color : '#8fcf5a'); });
        label(String(B.TREE_HARVESTS - p.h), cx + 26, by - 6, 10, 'rgba(0,0,0,.45)');
        break;
    }
    if (ripe) {
      var sp = (now * 1.6 + cx * 0.01) % 1;
      ctx.globalAlpha = 1 - sp;
      text('✦', cx + 18, by - 46 + sp * 6, 15, '#fff7b0');
      text('✦', cx - 20, by - 30 - sp * 6, 10, '#fff7b0');
      ctx.globalAlpha = 1;
    }
  }

  /* Ô đất: khối đất nhô lên + cây */
  function drawPlot(s, i, nextPlot, hover) {
    var p = s.plots[i], r = R.plotRect(i);
    var x = r.x + 3, y = r.y + 3, w = T - 6, H = 7;
    if (!p.open) {
      if (i === nextPlot) {
        ctx.setLineDash([6, 5]);
        poly([P(x, y, 1), P(x + w, y, 1), P(x + w, y + w, 1), P(x, y + w, 1)], 'rgba(255,255,255,.12)', 'rgba(255,255,255,.85)', 2);
        ctx.setLineDash([]);
        var c0 = P(r.x + T / 2, r.y + T / 2), can = L.openCount(s) < L.plotLimit(s);
        text(can ? '＋' : '🔒', c0[0], c0[1] - 8, can ? 22 : 16, '#fff');
        text(can ? L.fmt(L.plotCost(s)) + ' xu' : 'Cấp ' + Math.ceil((L.openCount(s) + 1 - B.START_PLOTS) / B.PLOTS_PER_LEVEL), c0[0], c0[1] + 10, 11, '#fff');
      }
      return;
    }
    var wet = p.wet > 0;
    var soil = wet ? '#6e4728' : '#b98652';
    box(x, y, w, w, H, soil, 0, { top: soil, left: shade(soil, -0.2), right: shade(soil, -0.38) });
    // luống
    for (var k = 1; k < 4; k++) line(P(x + 4, y + k * w / 4, H), P(x + w - 4, y + k * w / 4, H), wet ? 'rgba(0,0,0,.22)' : 'rgba(110,60,25,.35)', 2.5);
    if (wet) { var sh = P(x + w * 0.3, y + w * 0.3, H); ellipse(sh[0], sh[1], 10, 4, 'rgba(255,255,255,.08)'); }
    if (hover) poly([P(x, y, H), P(x + w, y, H), P(x + w, y + w, H), P(x, y + w, H)], 'rgba(255,255,255,.18)', 'rgba(255,255,255,.95)', 3);
    var c = P(r.x + T / 2, r.y + T / 2, H);
    if (p.crop) drawCrop(p, c[0], c[1] + 6);
    if (p.pest && !p.dead) {
      for (var b = 0; b < 4; b++) {
        var ang = now * (1.5 + b * 0.3) + b * 1.7, bx = c[0] + Math.cos(ang) * 20, by2 = c[1] + Math.sin(ang * 1.3) * 9;
        blob(bx, by2, 5, 3, '#2f6a14', ang); circle(bx + Math.cos(ang) * 4, by2 + Math.sin(ang) * 2, 2, '#111');
      }
      bubble(c[0], c[1] - 56, 'bug', 0, true);
    } else if (p.crop && !p.dead && !NT.CROP[p.crop].tree && !wet && !L.isRipe(p)) {
      var dy = Math.sin(now * 3 + i) * 2;
      ctx.beginPath(); ctx.moveTo(c[0] + 24, c[1] - 44 + dy); ctx.quadraticCurveTo(c[0] + 32, c[1] - 30 + dy, c[0] + 24, c[1] - 28 + dy); ctx.quadraticCurveTo(c[0] + 16, c[1] - 30 + dy, c[0] + 24, c[1] - 44 + dy);
      ctx.fillStyle = '#4fb6ff'; ctx.fill(); circle(c[0] + 22, c[1] - 33 + dy, 2, '#d8f1ff');
    }
  }

  /* ---------- HÀNG RÀO ---------- */
  function fenceLine(x0, y0, x1, y1, col, step) {
    var len = Math.hypot(x1 - x0, y1 - y0), n = Math.max(1, Math.round(len / (step || 30)));
    var top = col || '#a0703c';
    line(P(x0, y0, 9), P(x1, y1, 9), shade(top, -0.15), 3);
    line(P(x0, y0, 16), P(x1, y1, 16), top, 3);
    for (var i = 0; i <= n; i++) {
      var x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * i / n;
      box(x - 2, y - 2, 4, 4, 20, top);
    }
  }

  /* ---------- VẬT NUÔI ---------- */
  function drawAnimal(kind, x, y, dir, t, sleepy) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    var bob = Math.abs(Math.sin(t * 6)) * 2;
    ellipse(2, 9, 15, 5, 'rgba(0,0,0,.2)');
    switch (kind) {
      case 'ga':
        ctx.strokeStyle = '#e0952b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, 3); ctx.lineTo(-3, 9); ctx.moveTo(3, 3); ctx.lineTo(3, 9); ctx.stroke();
        blob(-9, -6 - bob, 5, 8, '#f4ead6', -0.6);
        blob(0, -bob, 11, 9, '#fffaf0'); blob(-6, -2 - bob, 6, 4, '#e9dfcb', 0.5);
        blob(8, -11 - bob, 6, 6, '#fffaf0'); blob(8, -18 - bob, 3, 3, '#e33333'); blob(11, -6 - bob, 2, 3, '#e33333');
        cuteEye(10, -12 - bob, 2.4); cheek(6, -8 - bob, 2.2);
        ctx.beginPath(); ctx.moveTo(13, -11 - bob); ctx.lineTo(18, -9 - bob); ctx.lineTo(13, -8 - bob); ctx.fillStyle = '#f0a020'; ctx.fill();
        break;
      case 'vit':
        blob(0, -bob, 14, 8, '#fdfdf4'); blob(-10, -4 - bob, 5, 4, '#f0efe6');
        blob(9, -12 - bob, 6, 6, '#2f8f5a'); cuteEye(11, -13 - bob, 2.3);
        blob(16, -10 - bob, 5, 2.5, '#f08a1a'); blob(-6, -2 - bob, 6, 4, '#e8e6d8', 0.4);
        ctx.fillStyle = '#fff'; ctx.fillRect(6, -8 - bob, 6, 2);
        break;
      case 'bo':
        ctx.fillStyle = '#555'; [-12, -5, 6, 12].forEach(function (lx) { ctx.fillRect(lx - 2, 3, 4, 10); });
        blob(0, -4 - bob, 20, 12, '#ffffff');
        blob(-7, -6 - bob, 6, 5, '#2a2a2a'); blob(8, -9 - bob, 4, 3, '#2a2a2a'); blob(-14, 0 - bob, 3, 3, '#2a2a2a');
        blob(20, -16 - bob, 8, 9, '#ffffff'); blob(25, -10 - bob, 5, 4, '#f2b8b0');
        cuteEye(21, -18 - bob, 2.8); cheek(17, -12 - bob, 2.5);
        ctx.strokeStyle = '#d9c38a'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(16, -23 - bob); ctx.lineTo(13, -29 - bob); ctx.moveTo(23, -24 - bob); ctx.lineTo(25, -30 - bob); ctx.stroke();
        ctx.strokeStyle = '#222'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-19, -6 - bob); ctx.quadraticCurveTo(-25, 0, -23, 6); ctx.stroke();
        break;
      case 'de':
        ctx.fillStyle = '#5a4630'; [-9, -3, 5, 10].forEach(function (lx) { ctx.fillRect(lx - 1.5, 3, 3, 10); });
        blob(0, -4 - bob, 15, 9, '#cdb79b'); blob(14, -15 - bob, 7, 7, '#cdb79b');
        ctx.strokeStyle = '#6b5540'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(12, -21 - bob); ctx.quadraticCurveTo(7, -29 - bob, 3, -25 - bob); ctx.stroke();
        ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(18, -10 - bob); ctx.lineTo(17, -3 - bob); ctx.stroke(); cuteEye(16, -16 - bob, 2.4); cheek(12, -11 - bob, 2.2);
        break;
      case 'cuu':
        ctx.fillStyle = '#333'; [-8, -2, 5, 10].forEach(function (lx) { ctx.fillRect(lx - 1.5, 4, 3, 9); });
        [[-10, -6], [-2, -11], [7, -7], [-6, 0], [5, 0], [0, -5]].forEach(function (q) { blob(q[0], q[1] - bob, 8.5, 8, '#fbfbf6'); });
        blob(16, -10 - bob, 6, 7, '#2b2b2b'); ellipse(18, -12 - bob, 2.2, 2.6, '#ffffff'); circle(18.5, -11.5 - bob, 1.3, '#1a1008'); circle(18.9, -12.4 - bob, 0.5, '#ffffff');
        break;
    }
    if (sleepy) text('z', 10, -30 - (now * 10 % 10), 11, '#fff');
    ctx.restore();
  }
  function drawHive(x, y) {
    ellipse(x + 3, y + 3, 16, 6, 'rgba(0,0,0,.2)');
    ctx.fillStyle = '#7a5530'; ctx.fillRect(x - 3, y - 2, 6, 10);
    for (var k = 0; k < 4; k++) blob(x, y - 6 - k * 7, 15 - k * 2.8, 6, k % 2 ? '#f0b83c' : '#d99a22');
    circle(x, y - 9, 3, '#3a2610');
  }
  function drawPen(s, a, k) {
    var r = R.penRect(k), pen = s.pens[a.id];
    var foot = [P(r.x, r.y, 0), P(r.x + r.w, r.y, 0), P(r.x + r.w, r.y + r.h, 0), P(r.x, r.y + r.h, 0)];
    var cc = P(r.x + r.w / 2, r.y + r.h / 2);
    if (!pen.built) {
      ctx.setLineDash([9, 7]); poly(foot, 'rgba(255,255,255,.1)', 'rgba(255,255,255,.75)', 3); ctx.setLineDash([]);
      if (!icon('a_' + a.id, cc[0], cc[1] - 26, 46)) text(a.icon, cc[0], cc[1] - 22, 32);
      label(s.level >= a.lv ? '🔨 ' + a.pen + ' · ' + L.fmt(a.penCost) + ' xu' : '🔒 ' + a.pen + ' · cấp ' + a.lv, cc[0], cc[1] + 14, 13);
      return;
    }
    poly(foot, PEN_PRODUCT_COLOR[a.id]);
    if (a.id === 'ga') for (var st = 0; st < 30; st++) { var sp = P(r.x + 10 + (st * 37) % (r.w - 20), r.y + 10 + (st * 23) % (r.h - 20)); line([sp[0] - 4, sp[1]], [sp[0] + 4, sp[1] - 2], '#c9a64e', 1.5); }
    if (a.id === 'vit') { groundCircle(r.x + r.w * 0.6, r.y + r.h * 0.58, 58, '#3d93cf'); groundCircle(r.x + r.w * 0.6, r.y + r.h * 0.58, 50, '#5bb5e8'); groundCircle(r.x + r.w * 0.56, r.y + r.h * 0.52, 26, '#8ad0f3'); }
    if (a.id === 'ong') for (var f = 0; f < 18; f++) { var fp = P(r.x + 70 + (f * 37) % (r.w - 80), r.y + 12 + (f * 53) % (r.h - 24)); ctx.strokeStyle = '#3f9b3a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(fp[0], fp[1]); ctx.lineTo(fp[0], fp[1] - 8); ctx.stroke(); ball(fp[0], fp[1] - 9, 3.5, ['#ff6fa1', '#ffd23d', '#ffffff', '#b97cff'][f % 4]); }
    // hàng rào phía sau
    fenceLine(r.x, r.y, r.x + r.w, r.y, '#efe0c0', 28);
    fenceLine(r.x, r.y, r.x, r.y + r.h, '#efe0c0', 28);
    // chuồng nhỏ ở góc sau
    var hx = r.x + 8, hy = r.y + 10, hw = 54, hd = 46, hh = 30;
    shadow(hx, hy, hw, hd, hh, 0.18);
    box(hx, hy, hw, hd, hh, a.id === 'ong' ? '#d9a35b' : '#b5523a');
    faceY(hy + hd, hx + 18, hx + 36, 0, 20, '#4a2a18');
    roofX(hx, hy, hw, hd, hh, 18, a.id === 'ong' ? '#6b8e23' : '#7a3b22', 5, a.id === 'ong' ? '#d9a35b' : '#b5523a');
    // con vật, sắp theo độ sâu
    var arr = animalsOf(a.id, pen.list.length, r), night = s.night;
    var order = arr.map(function (an, idx) { return idx; });
    if (a.id !== 'ong') {
      arr.forEach(function (an) {
        if (night) return;
        an.wait -= 1 / 60;
        if (an.wait <= 0) {
          an.tx = r.x + 75 + Math.random() * (r.w - 95); an.ty = r.y + 25 + Math.random() * (r.h - 45);
          if (a.id === 'vit' && Math.random() < 0.6) { var ang = Math.random() * 6.28; an.tx = r.x + r.w * 0.6 + Math.cos(ang) * 35; an.ty = r.y + r.h * 0.58 + Math.sin(ang) * 35; }
          an.wait = 2 + Math.random() * 3;
        }
        var dx = an.tx - an.x, dy = an.ty - an.y, d = Math.hypot(dx, dy);
        an.moving = d > 2;
        if (an.moving) { an.x += dx / d * 0.45; an.y += dy / d * 0.45; var sdx = (dx - dy); an.dir = sdx > 0 ? 1 : -1; }
      });
      order.sort(function (i, j) { return (arr[i].x + arr[i].y) - (arr[j].x + arr[j].y); });
    }
    order.forEach(function (idx) {
      var an = arr[idx];
      if (a.id === 'ong') {
        var hp = P(r.x + 100 + (idx % 3) * 42, r.y + 30 + Math.floor(idx / 3) * 60);
        drawHive(hp[0], hp[1]);
        if (pen.list[idx].fed) for (var bz = 0; bz < 3; bz++) { var ba = now * 3 + bz * 2 + idx, bx = hp[0] + Math.cos(ba) * 18, byy = hp[1] - 22 + Math.sin(ba * 1.7) * 9; circle(bx, byy, 2.6, '#222'); circle(bx, byy, 1.7, '#ffd000'); ellipse(bx, byy - 3, 2, 1.2, 'rgba(255,255,255,.8)'); }
        return;
      }
      var p2 = P(an.x, an.y);
      drawAnimal(a.id, p2[0], p2[1], an.dir, an.moving ? now + idx : 0, night);
    });
    // hàng rào phía trước
    fenceLine(r.x, r.y + r.h, r.x + r.w, r.y + r.h, '#efe0c0', 28);
    fenceLine(r.x + r.w, r.y, r.x + r.w, r.y + r.h, '#efe0c0', 28);
    var lp = P(r.x + r.w / 2, r.y + r.h, 0);
    label(a.pen + ' ' + pen.list.length + '/' + pen.cap, lp[0], lp[1] + 14, 12);
    var ready = L.penReady(s, a.id), hungry = L.penHungry(s, a.id), bp = P(r.x + r.w * 0.75, r.y + r.h * 0.25, 50);
    if (ready) bubble(bp[0], bp[1], a.product, ready);
    else if (hungry) bubble(bp[0], bp[1], a.feed, hungry, true);
    else if (!pen.list.length) label('Chạm để mua ' + a.name.toLowerCase(), cc[0], cc[1], 12, 'rgba(255,255,255,.9)', '#4a3115');
  }

  /* ---------- MÁY CHẾ BIẾN ---------- */
  function drawMachine(s, m, k) {
    var r = R.machineRect(k), st = s.machines[m.id];
    var cc = P(r.x + r.w / 2, r.y + r.h / 2);
    if (!st.built) {
      ctx.setLineDash([9, 7]); poly([P(r.x, r.y), P(r.x + r.w, r.y), P(r.x + r.w, r.y + r.h), P(r.x, r.y + r.h)], 'rgba(255,255,255,.1)', 'rgba(255,255,255,.75)', 3); ctx.setLineDash([]);
      if (!icon('m_' + m.id, cc[0], cc[1] - 26, 50)) text(m.icon, cc[0], cc[1] - 22, 28);
      label(m.name + (s.level >= m.lv ? ' · 🔨 ' + L.fmt(m.cost) + ' xu' : ' · 🔒 cấp ' + m.lv), cc[0], cc[1] + 12, 12);
      return;
    }
    var x = r.x + 16, y = r.y + 12, w = 130, d = 62, h = 40;
    // sân lát gạch
    poly([P(r.x, r.y), P(r.x + r.w, r.y), P(r.x + r.w, r.y + r.h), P(r.x, r.y + r.h)], 'rgba(120,100,80,.25)');
    shadow(x, y, w, d, h + 26, 0.2);
    box(x, y, w, d, h, m.color, 0, { edge: true });
    // cửa & cửa sổ
    var lit = st.queue.length ? '#ffe9a6' : '#cfe8f7';
    faceY(y + d, x + 14, x + 40, 0, 30, '#5a3a22', 'rgba(0,0,0,.15)');
    faceY(y + d, x + 56, x + 82, 14, 30, lit, '#ffffff');
    faceY(y + d, x + 94, x + 120, 14, 30, lit, '#ffffff');
    faceX(x + w, y + 16, y + 46, 12, 28, st.queue.length ? '#ffe9a6' : '#b9d6e8', '#ffffff');
    // ống khói
    var chx = x + 96, chy = y + 12;
    box(chx, chy, 13, 13, h + 40, '#8a8a8a');
    if (st.queue.length) for (var sm = 0; sm < 4; sm++) { var ph = (now * 0.5 + sm / 4) % 1, sp = P(chx + 7, chy + 7, h + 50 + ph * 40); ctx.globalAlpha = 0.55 * (1 - ph); circle(sp[0] + ph * 14, sp[1], 6 + ph * 10, '#f2f2f2'); } ctx.globalAlpha = 1;
    roofX(x, y, w, d, h, 22, '#5b3a29', 6, m.color);
    // biển hiệu nổi
    var sg = P(x + w * 0.3, y + d, h + 24);
    rr(sg[0] - 20, sg[1] - 20, 40, 34, 9); ctx.fillStyle = '#fff8e6'; ctx.fill(); ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 2; ctx.stroke();
    if (!icon(m.recipes[0].out, sg[0], sg[1] - 3, 30)) text(m.icon, sg[0], sg[1] - 3, 22);
    // bảng hàng chờ phía trước (vẽ sau cùng để không bị che)
    later(function () {
    var qp = P(r.x + r.w - 20, r.y + r.h - 6, 0);
    var qw = st.slots * 26 + 10;
    rr(qp[0] - qw / 2, qp[1] - 6, qw, 30, 9); ctx.fillStyle = 'rgba(45,30,14,.8)'; ctx.fill();
    for (var q = 0; q < st.slots; q++) {
      var sx = qp[0] - qw / 2 + 6 + q * 26;
      rr(sx, qp[1] - 2, 22, 22, 6); ctx.fillStyle = q < st.done.length ? '#fff3c4' : 'rgba(255,255,255,.16)'; ctx.fill();
      var idx = q - st.done.length, rid = q < st.done.length ? st.done[q] : (idx < st.queue.length ? st.queue[idx].r : null);
      if (rid && !icon(rid, sx + 11, qp[1] + 9, 20)) text(NT.ITEMS[rid].icon, sx + 11, qp[1] + 9, 13);
    }
    if (st.queue.length) {
      var cur = st.queue[0], tot = L.recipe(m.id, cur.r).time, f = 1 - cur.t / tot;
      rr(qp[0] - qw / 2, qp[1] + 27, qw, 6, 3); ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fill();
      rr(qp[0] - qw / 2, qp[1] + 27, qw * f, 6, 3); ctx.fillStyle = '#7ef08a'; ctx.fill();
    }
    });
    var nm = P(x, y + d, 0); label(m.name, nm[0] - 6, nm[1] + 12, 11);
    var bp = P(x + w, y, h + 40);
    if (st.done.length) bubble(bp[0], bp[1], st.done[0], st.done.length);
    else if (!st.queue.length) label('Rảnh', bp[0], bp[1] + 10, 11, 'rgba(255,255,255,.9)', '#4a3115');
  }

  /* ---------- NHÀ CỬA ---------- */
  function drawHouse(s, b) {
    var x = b.x + 14, y = b.y + 20, w = 120, d = 96, h = 58, night = s.night;
    shadow(x, y, w, d, h + 40);
    box(x, y, w, d, h, '#f4e1b5', 0, { edge: true });
    var win = night ? '#ffd86b' : '#8fd3ff';
    faceY(y + d, x + 46, x + 72, 0, 40, '#7b4a26', 'rgba(0,0,0,.2)');
    faceY(y + d, x + 12, x + 36, 22, 42, win, '#ffffff'); faceY(y + d, x + 84, x + 108, 22, 42, win, '#ffffff');
    faceX(x + w, y + 26, y + 66, 22, 44, win, '#ffffff');
    // ống khói
    box(x + 22, y + 22, 14, 14, h + 52, '#a8553a');
    var sp = (now * 0.4) % 1, cp = P(x + 29, y + 29, h + 58 + sp * 34); ctx.globalAlpha = 0.5 * (1 - sp); circle(cp[0] + sp * 10, cp[1], 5 + sp * 8, '#eeeeee'); ctx.globalAlpha = 1;
    roofX(x, y, w, d, h, 42, '#c84a2c', 8, '#f4e1b5');
    // bậc thềm + chậu hoa
    box(x + 42, y + d, 34, 10, 4, '#c9b28a');
    var fp = P(x + 6, y + d + 6, 0); ball(fp[0], fp[1] - 8, 7, '#e8456b'); ball(fp[0] + 8, fp[1] - 5, 5, '#ffcf3d');
    if (night) { var g = P(x + w / 2, y + d, 30); var rg = ctx.createRadialGradient(g[0], g[1], 4, g[0], g[1], 90); rg.addColorStop(0, 'rgba(255,210,110,.35)'); rg.addColorStop(1, 'rgba(255,210,110,0)'); ctx.fillStyle = rg; ctx.fillRect(g[0] - 90, g[1] - 90, 180, 180); }
    var lp = P(x + w / 2, y + d / 2, h + 48); label('Lv ' + s.level, lp[0], lp[1], 13, '#fff3c4', '#7a3a10');
  }
  function drawBarn(s, b) {
    var x = b.x + 12, y = b.y + 16, w = 112, d = 104, h = 70;
    shadow(x, y, w, d, h + 40);
    box(x, y, w, d, h, '#b8322a', 0, { edge: true });
    // cửa chữ X
    faceY(y + d, x + 30, x + 82, 0, 50, '#8a221c', '#ffffff');
    line(P(x + 30, y + d, 50), P(x + 82, y + d, 0), '#ffffff', 3); line(P(x + 82, y + d, 50), P(x + 30, y + d, 0), '#ffffff', 3);
    faceY(y + d, x + 44, x + 68, 56, 66, '#ffe9a6', '#ffffff');
    roofX(x, y, w, d, h, 40, '#6e1f19', 8, '#b8322a');
    // kiện rơm
    box(x + w + 6, y + d - 30, 24, 22, 16, '#e3c35a'); box(x + w + 6, y + d - 6, 24, 22, 16, '#d9b84e');
    var used = L.storageUsed(s), cap = L.storageCap(s), lp = P(x + w / 2, y + d / 2, h + 52);
    label('📦 ' + used + '/' + cap, lp[0], lp[1], 13, used >= cap ? '#e0402b' : 'rgba(45,30,14,.85)');
  }
  function drawOrderBoard(s, b, hints) {
    var x = b.x + 15, y = b.y + 40, w = 80;
    shadow(x, y, w, 10, 70, 0.15);
    box(x + 4, y, 6, 6, 70, '#6b4425'); box(x + w - 10, y, 6, 6, 70, '#6b4425');
    // tấm bảng (mặt hướng +y)
    box(x - 4, y + 2, w + 8, 6, 52, '#b07a43', 26);
    var cols = ['#fff8d6', '#d6f0ff', '#ffe0ec', '#e2ffd6', '#fff0c8', '#e9e1ff'];
    for (var i = 0; i < 6; i++) { var cx = x + 4 + (i % 3) * 26, cz = 52 + 26 - Math.floor(i / 3) * 24; faceY(y + 8, cx, cx + 20, cz - 18, cz, cols[i]); }
    var lp = P(x + w / 2, y + 30, 0); label('Đơn hàng', lp[0], lp[1] + 6, 12);
    var bp = P(x + w, y, 104); if (hints.orders) bubble(bp[0], bp[1], 'check', hints.orders);
  }
  function drawMarket(s, b) {
    var x = b.x + 10, y = b.y + 20, w = 130, d = 80;
    shadow(x, y, w, d, 60, 0.15);
    // quầy
    box(x, y + 40, w, 36, 30, '#c98b4b', 0, { edge: true });
    faceY(y + 76, x + 6, x + w - 6, 6, 24, '#a86d34');
    // cột
    [[x + 2, y + 2], [x + w - 8, y + 2], [x + 2, y + 70], [x + w - 8, y + 70]].forEach(function (c) { box(c[0], c[1], 6, 6, 78, '#8a5a2b'); });
    // hàng hoá trên quầy
    var fr = ['#e74c3c', '#f1c40f', '#27ae60', '#e67e22', '#9b59b6', '#ff8fa3'];
    for (var i = 0; i < 12; i++) { var p = P(x + 10 + (i % 6) * 20, y + 48 + Math.floor(i / 6) * 14, 34); ball(p[0], p[1], 6, fr[i % fr.length]); }
    // mái bạt sọc
    for (var st = 0; st < 8; st++) {
      var x0 = x - 6 + st * (w + 12) / 8, x1 = x0 + (w + 12) / 8;
      poly([P(x0, y - 4, 86), P(x1, y - 4, 86), P(x1, y + 84, 70), P(x0, y + 84, 70)], st % 2 ? '#ffffff' : '#2e86de');
      var sc = P((x0 + x1) / 2, y + 84, 70); ctx.beginPath(); ctx.arc(sc[0], sc[1], (x1 - x0) * 0.43, 0, Math.PI); ctx.fillStyle = st % 2 ? '#ffffff' : '#2e86de'; ctx.fill();
    }
    poly([P(x + w + 6, y - 4, 86), P(x + w + 6, y + 84, 70), P(x + w + 6, y + 84, 62)], '#1d5fa8');
    var lp = P(x + w / 2, y + d, 0); label('Chợ', lp[0], lp[1] + 10, 12);
  }
  function drawQuestTree(s, b, hints) {
    var cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    bigTree(cx, cy, 1.35, '#3f9b3a');
    // ghế đá + ông Sáu
    box(cx + 26, cy + 20, 34, 12, 10, '#b9b2a6');
    var pp = P(cx + 40, cy + 42); drawPerson(pp[0], pp[1], '#7a5a3a', 'non', 0, '#e6e6e6');
    var lp = P(cx, cy + 50, 0); label('Nhiệm vụ', lp[0], lp[1] + 12, 12);
    var bp = P(cx, cy, 150); if (hints.quest) bubble(bp[0], bp[1], 'alert', 0, true);
  }
  function drawWorkshop(s, b) {
    var x = b.x + 14, y = b.y + 20, w = 104, d = 84, h = 52;
    shadow(x, y, w, d, h + 30);
    box(x, y, w, d, h, '#d9a35b', 0, { edge: true });
    for (var k = 1; k < 5; k++) line(P(x, y + d, k * 10), P(x + w, y + d, k * 10), 'rgba(90,50,20,.25)', 1.5);
    faceY(y + d, x + 34, x + 70, 0, 36, '#6b4425', 'rgba(0,0,0,.2)');
    roofX(x, y, w, d, h, 30, '#5f8a2a', 7, '#d9a35b');
    // đống gỗ
    for (var i = 0; i < 3; i++) { var lp0 = P(x + w + 10, y + 20 + i * 12, 6 + (i % 2) * 8); ctx.fillStyle = '#a0703c'; rr(lp0[0] - 16, lp0[1] - 5, 32, 10, 5); ctx.fill(); circle(lp0[0] + 14, lp0[1], 5, '#e0b07a'); }
    var sg = P(x + w / 2, y + d, h + 18); rr(sg[0] - 18, sg[1] - 16, 36, 30, 8); ctx.fillStyle = '#fff8e6'; ctx.fill(); if (!icon('hammer', sg[0], sg[1] - 1, 28)) text('🔨', sg[0], sg[1] - 1, 18);
    var lp = P(x + w / 2, y + d, 0); label('Xây dựng', lp[0], lp[1] + 12, 12);
  }

  /* ---------- NHÂN VẬT ---------- */
  function drawPerson(x, y, shirt, hat, t, hair) {
    var step = Math.sin(t * 8) * 3;
    ellipse(x + 3, y + 1, 10, 4, 'rgba(0,0,0,.22)');
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.moveTo(x - 3, y - 12); ctx.lineTo(x - 3 + step, y); ctx.moveTo(x + 3, y - 12); ctx.lineTo(x + 3 - step, y); ctx.stroke();
    blob(x, y - 20, 8, 10, shirt);
    blob(x, y - 34, 8, 8, '#f2c59a');
    if (hair) blob(x - 1, y - 39, 7, 3.5, hair);
    cuteEye(x - 1.5, y - 34, 1.7); cuteEye(x + 4, y - 34, 1.7); cheek(x - 4, y - 30, 2); cheek(x + 6, y - 30, 2);
    ctx.strokeStyle = '#6a2a1a'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(x + 1.5, y - 31, 2, 0.2, Math.PI - 0.2); ctx.stroke();
    if (hat === 'non') { ctx.beginPath(); ctx.moveTo(x - 14, y - 36); ctx.lineTo(x, y - 50); ctx.lineTo(x + 14, y - 36); ctx.closePath(); ctx.fillStyle = '#f3e1a0'; ctx.fill(); ctx.beginPath(); ctx.moveTo(x, y - 50); ctx.lineTo(x + 14, y - 36); ctx.lineTo(x + 3, y - 36); ctx.closePath(); ctx.fillStyle = 'rgba(0,0,0,.12)'; ctx.fill(); }
    else if (hat === 'chef') { blob(x, y - 45, 7, 6, '#ffffff'); ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 44, 10, 5); }
  }
  function drawScarecrow(x, y) {
    var b = P(x, y);
    ellipse(b[0] + 6, b[1] + 2, 14, 5, 'rgba(0,0,0,.2)');
    ctx.fillStyle = '#7a4b25'; ctx.fillRect(b[0] - 2, b[1] - 52, 4, 52); ctx.fillRect(b[0] - 20, b[1] - 40, 40, 4);
    blob(b[0], b[1] - 32, 10, 12, '#c0392b');
    ctx.strokeStyle = '#e3c35a'; ctx.lineWidth = 2; for (var k = -1; k <= 1; k++) { ctx.beginPath(); ctx.moveTo(b[0] + 20, b[1] - 38); ctx.lineTo(b[0] + 25, b[1] - 32 + k * 4); ctx.moveTo(b[0] - 20, b[1] - 38); ctx.lineTo(b[0] - 25, b[1] - 32 + k * 4); ctx.stroke(); }
    blob(b[0], b[1] - 50, 8, 8, '#f3d27a');
    ctx.beginPath(); ctx.moveTo(b[0] - 14, b[1] - 52); ctx.lineTo(b[0], b[1] - 66); ctx.lineTo(b[0] + 14, b[1] - 52); ctx.fillStyle = '#d9b44a'; ctx.fill();
  }
  function drawDog(x, y) {
    var b = P(x, y), wag = Math.sin(now * 10) * 3;
    ellipse(b[0] + 4, b[1] + 4, 16, 5, 'rgba(0,0,0,.2)');
    blob(b[0], b[1] - 6, 15, 8, '#b07a43'); blob(b[0] + 13, b[1] - 14, 8, 7, '#b07a43');
    blob(b[0] + 10, b[1] - 19, 3, 6, '#7a4b25', 0.4); cuteEye(b[0] + 16, b[1] - 15, 2.4); circle(b[0] + 20, b[1] - 12, 2, '#222');
    ctx.strokeStyle = '#b07a43'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b[0] - 13, b[1] - 8); ctx.lineTo(b[0] - 20, b[1] - 16 + wag); ctx.stroke();
    // nhà chó
    box(x - 40, y - 34, 28, 26, 22, '#8a5a2b'); roofX(x - 40, y - 34, 28, 26, 22, 12, '#5a3a1e', 3, '#8a5a2b');
  }

  /* ---------- BẦU TRỜI, THỜI TIẾT, HẠT TRANG TRÍ (toạ độ màn hình) ---------- */
  var rain = [], fall = [], birds = null, clouds = [{ x: 0, y: 200, r: 260 }, { x: 700, y: 900, r: 320 }, { x: 1300, y: 400, r: 240 }];
  function drawCloudShadows(s) {
    if (s.night) return;
    clouds.forEach(function (c) {
      c.x += 0.15; c.y -= 0.05; if (c.x > 1700) { c.x = -500; c.y = 200 + Math.random() * 900; }
      var p = P(c.x, c.y);
      ctx.fillStyle = 'rgba(20,40,30,' + (s.weather === 'nang' ? 0.07 : 0.1) + ')';
      ctx.beginPath(); ctx.ellipse(p[0], p[1], c.r, c.r * 0.45, 0, 0, Math.PI * 2); ctx.ellipse(p[0] + c.r * 0.5, p[1] + 20, c.r * 0.7, c.r * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    });
  }
  var butterflies = []; for (var bi = 0; bi < 6; bi++) butterflies.push({ x: 100 + Math.random() * 450, y: 230 + Math.random() * 350, a: Math.random() * 6, c: ['#ff8fb8', '#ffd84d', '#9fd3ff', '#ffffff'][bi % 4] });
  function drawLife(s) {
    var sn = L.season(s);
    if (!s.night && s.weather !== 'mua' && s.weather !== 'bao' && sn < 3) {
      butterflies.forEach(function (b) {
        b.a += 0.02; b.x += Math.cos(b.a * 1.3) * 0.6; b.y += Math.sin(b.a) * 0.5;
        if (b.x < 40) b.x = 40; if (b.x > 560) b.x = 560; if (b.y < 210) b.y = 210; if (b.y > 600) b.y = 600;
        var p = P(b.x, b.y, 30 + Math.sin(b.a * 3) * 8), flap = Math.abs(Math.sin(now * 14 + b.a)) * 5 + 1;
        ellipse(p[0] - 3, p[1], 4, flap, b.c, -0.4); ellipse(p[0] + 3, p[1], 4, flap, b.c, 0.4); ellipse(p[0], p[1], 1, 3, '#333');
      });
    }
    if (s.night) { // đom đóm
      for (var f = 0; f < 18; f++) {
        var fx = 620 + (f * 131) % 480 + Math.sin(now * 0.7 + f) * 20, fy = 200 + (f * 89) % 560 + Math.cos(now * 0.6 + f * 2) * 20;
        var p2 = P(fx, fy, 24 + Math.sin(now * 2 + f) * 8), gl = 0.5 + 0.5 * Math.sin(now * 3 + f * 1.7);
        circle(p2[0], p2[1], 5, 'rgba(255,250,150,' + 0.18 * gl + ')'); circle(p2[0], p2[1], 1.8, 'rgba(255,255,190,' + gl + ')');
      }
    }
  }
  function drawSky(s, W, H, z) {
    var f = L.dayFrac(s), dark = 0, sn = L.season(s);
    // hạt theo mùa (cánh hoa, lá rơi, tuyết) — toạ độ màn hình
    var kind = sn === 0 ? 'petal' : sn === 2 ? 'leaf' : sn === 3 ? 'snow' : null;
    if (kind && s.weather !== 'mua' && s.weather !== 'bao') {
      var n = kind === 'snow' ? 70 : 22;
      while (fall.length < n) fall.push({ x: Math.random() * W, y: Math.random() * H, v: 20 + Math.random() * 30, a: Math.random() * 6, r: 2 + Math.random() * 3 });
      fall.length = n;
      fall.forEach(function (p) {
        p.y += p.v / 60 * z * 1.5; p.a += 0.03; p.x += Math.sin(p.a) * 0.6 * z;
        if (p.y > H) { p.y = -10; p.x = Math.random() * W; }
        var r = p.r * z * 1.2;
        if (kind === 'snow') circle(p.x, p.y, r, 'rgba(255,255,255,.85)');
        else ellipse(p.x, p.y, r * 1.4, r * 0.7, kind === 'petal' ? 'rgba(255,170,200,.9)' : (p.r > 3.5 ? 'rgba(220,120,40,.9)' : 'rgba(240,180,60,.9)'), p.a);
      });
    } else fall.length = 0;
    // chim bay ngang (ban ngày)
    if (!s.night && s.weather === 'nang') {
      if (!birds || birds.x > W + 100) birds = Math.random() < 0.002 ? { x: -80, y: H * (0.15 + Math.random() * 0.3) } : (birds && birds.x <= W + 100 ? birds : null);
      if (birds) {
        birds.x += 1.6 * z;
        ctx.strokeStyle = 'rgba(40,40,40,.7)'; ctx.lineWidth = 2 * z;
        for (var bd = 0; bd < 5; bd++) {
          var bx = birds.x - Math.abs(bd - 2) * 22 * z, by = birds.y + (bd - 2) * 14 * z, fl = Math.sin(now * 10 + bd) * 5 * z;
          ctx.beginPath(); ctx.moveTo(bx - 9 * z, by - fl); ctx.quadraticCurveTo(bx - 4 * z, by - 6 * z, bx, by); ctx.quadraticCurveTo(bx + 4 * z, by - 6 * z, bx + 9 * z, by - fl); ctx.stroke();
        }
      }
    }
    if (f > B.NIGHT_START) dark = Math.min(1, (f - B.NIGHT_START) / 0.06);
    else if (f < 0.06) dark = 1 - f / 0.06;
    if (f > B.NIGHT_START - 0.07 && f <= B.NIGHT_START) { ctx.fillStyle = 'rgba(255,120,40,' + 0.16 * (f - B.NIGHT_START + 0.07) / 0.07 + ')'; ctx.fillRect(0, 0, W, H); }
    if (f >= 0.06 && f < 0.12) { ctx.fillStyle = 'rgba(255,190,120,' + 0.12 * (1 - (f - 0.06) / 0.06) + ')'; ctx.fillRect(0, 0, W, H); }
    if (dark > 0) { ctx.fillStyle = 'rgba(12,22,70,' + 0.48 * dark + ')'; ctx.fillRect(0, 0, W, H); }
    if (s.weather === 'han') { ctx.fillStyle = 'rgba(255,150,40,.13)'; ctx.fillRect(0, 0, W, H); }
    if (s.weather === 'mua' || s.weather === 'bao') {
      var nr = s.weather === 'bao' ? 180 : 100;
      while (rain.length < nr) rain.push({ x: Math.random() * W, y: Math.random() * H, v: 500 + Math.random() * 300 });
      rain.length = nr;
      ctx.strokeStyle = 'rgba(210,225,255,.55)'; ctx.lineWidth = 1.5 * Math.max(1, z); ctx.beginPath();
      rain.forEach(function (d) {
        d.y += d.v / 60 * Math.max(1, z); d.x -= d.v / 300 * Math.max(1, z); if (d.y > H) { d.y = -10; d.x = Math.random() * (W + 100); }
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4 * z, d.y + 14 * z);
      });
      ctx.stroke();
      ctx.fillStyle = 'rgba(30,40,60,' + (s.weather === 'bao' ? 0.28 : 0.12) + ')'; ctx.fillRect(0, 0, W, H);
      if (s.weather === 'bao' && R.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + R.flash + ')'; ctx.fillRect(0, 0, W, H); }
    }
    if (R.flash > 0) R.flash -= 0.04;
  }
  R.flash = 0;

  /* ---------- VẼ TOÀN BỘ ---------- */
  R.draw = function (c, s, W, H, dt, ui) {
    ctx = c; now += dt;
    if (s.weather === 'bao' && Math.random() < 0.002) { R.flash = 0.7; if (NT.game && NT.game.sfx) NT.game.sfx('thunder'); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = NT.SEASONS[L.season(s)].grass; ctx.fillRect(0, 0, W, H);
    ctx.save();
    ctx.scale(R.cam.z, R.cam.z);
    ctx.translate(-R.cam.x, -R.cam.y);
    drawGround(s, W, H);
    drawCloudShadows(s);

    // gom mọi vật có chiều cao rồi xếp theo độ sâu
    var list = [], hints = ui.hints || {};
    function add(d, fn) { list.push({ d: d, f: fn }); }
    var nextPlot = L.openCount(s) < B.MAX_PLOTS ? L.PLOT_ORDER[L.openCount(s)] : -1;
    var fx = FIELD.x - 8, fy = FIELD.y - 8, fw = L.COLS * T + 16, fh = L.ROWS * T + 16;
    add(fx + fy, function () { fenceLine(fx, fy, fx + fw, fy); fenceLine(fx, fy, fx, fy + fh); });
    s.plots.forEach(function (p, i) { var r = R.plotRect(i); add(r.x + r.y + T, function () { drawPlot(s, i, nextPlot, ui.hover === i); }); });
    add(fx + fw + fy + fh, function () { fenceLine(fx, fy + fh, fx + fw * 0.45, fy + fh); fenceLine(fx + fw * 0.6, fy + fh, fx + fw, fy + fh); fenceLine(fx + fw, fy, fx + fw, fy + fh); });
    var Bd = R.BUILDINGS;
    add(Bd.house.x + Bd.house.y + 230, function () { drawHouse(s, Bd.house); });
    add(Bd.barn.x + Bd.barn.y + 230, function () { drawBarn(s, Bd.barn); });
    add(Bd.orders.x + Bd.orders.y + 100, function () { drawOrderBoard(s, Bd.orders, hints); });
    add(Bd.market.x + Bd.market.y + 200, function () { drawMarket(s, Bd.market); });
    add(Bd.quest.x + Bd.quest.y + 140, function () { drawQuestTree(s, Bd.quest, hints); });
    add(Bd.build.x + Bd.build.y + 200, function () { drawWorkshop(s, Bd.build); });
    NT.ANIMALS.forEach(function (a, k) { var r = R.penRect(k); add(r.x + r.y + r.w * 0.5 + r.h * 0.5, function () { drawPen(s, a, k); }); });
    NT.MACHINES.forEach(function (m, k) { var r = R.machineRect(k); add(r.x + r.y + r.w * 0.6 + r.h * 0.6, function () { drawMachine(s, m, k); }); });
    decor.forEach(function (d) {
      add(d.x + d.y, function () {
        if (d.kind === 'pine') pine(d.x, d.y, d.s, L.season(s) === 3 ? '#4f7f5a' : '#2f7a3a');
        else if (d.kind === 'tree') bigTree(d.x, d.y, d.s, ['#4caf50', '#5cb85c', '#d9822b', '#8fb39a'][L.season(s)], L.season(s) === 1 && d.flip % 3 === 0 ? '#ff6b4a' : null);
        else { var p = P(d.x, d.y); blob(p[0], p[1] - 4 * d.s, 12 * d.s, 8 * d.s, '#9a9a92'); }
      });
    });
    // tự động hoá
    var A = s.autos;
    if (A.buncho.owned) add(FIELD.x + 8 * T + 30 + FIELD.y + 30, function () { drawScarecrow(FIELD.x + 8 * T + 30, FIELD.y + 30); });
    if (A.cho.owned) add(590 + 170, function () { drawDog(590, 170); });
    if (A.voituoi.owned) [[FIELD.x - 4, FIELD.y - 4], [FIELD.x + 8 * T + 4, FIELD.y - 4], [FIELD.x - 4, FIELD.y + 6 * T + 4], [FIELD.x + 8 * T + 4, FIELD.y + 6 * T + 4]].forEach(function (q) {
      add(q[0] + q[1] + 1, function () {
        box(q[0] - 3, q[1] - 3, 6, 6, 16, '#9aa7b0'); var hp = P(q[0], q[1], 18); circle(hp[0], hp[1], 4, '#4aa3df');
        if (L.autoOn(s, 'voituoi') && s.timers.water < 2) { for (var j = 0; j < 8; j++) { var a = j / 8 * Math.PI * 2, rr2 = 10 + s.timers.water * 40; var dp = P(q[0] + Math.cos(a) * rr2, q[1] + Math.sin(a) * rr2, 18 + Math.sin(s.timers.water * 1.5) * 16); circle(dp[0], dp[1], 2, 'rgba(140,210,255,.8)'); } }
      });
    });
    if (A.lamthue.owned && A.lamthue.on) {
      var per = (L.COLS * T + L.ROWS * T) * 2, dd = (now * 40) % per, px, py, W8 = L.COLS * T, H6 = L.ROWS * T;
      if (dd < W8) { px = FIELD.x + dd; py = FIELD.y + H6 + 16; } else if (dd < W8 + H6) { px = FIELD.x + W8 + 16; py = FIELD.y + H6 - (dd - W8); } else if (dd < W8 * 2 + H6) { px = FIELD.x + W8 - (dd - W8 - H6); py = FIELD.y - 16; } else { px = FIELD.x - 16; py = FIELD.y + (dd - W8 * 2 - H6); }
      add(px + py, function () { var p = P(px, py); drawPerson(p[0], p[1], '#2e86de', 'non', now); });
    }
    if (A.daubep.owned && A.daubep.on) { var cx2 = 40 + ((now * 30) % 1040); add(cx2 + 786, function () { var p = P(cx2, 786); drawPerson(p[0], p[1], '#ffffff', 'chef', now, '#333333'); }); }

    list.sort(function (a, b) { return a.d - b.d; });
    overlays = [];
    list.forEach(function (o) { o.f(); });
    var ov = overlays; overlays = null;
    ov.forEach(function (f) { f(); });
    drawLife(s);

    // hạt bay
    for (var pi = particles.length - 1; pi >= 0; pi--) {
      var pa = particles[pi]; pa.t += dt; pa.x += pa.vx * dt; pa.y += pa.vy * dt; pa.vz -= 380 * dt; pa.z += pa.vz * dt;
      if (pa.t > 1 || pa.z < 0) { particles.splice(pi, 1); continue; }
      var pp = P(pa.x, pa.y, pa.z); ctx.globalAlpha = 1 - pa.t; circle(pp[0], pp[1], pa.r, pa.c); ctx.globalAlpha = 1;
    }
    // chữ nổi
    for (var f = floats.length - 1; f >= 0; f--) {
      var fl = floats[f]; fl.t += dt;
      if (fl.t > 1.3) { floats.splice(f, 1); continue; }
      var fp = P(fl.x, fl.y, 40 + fl.t * 50), sc = fl.t < 0.15 ? 0.6 + fl.t / 0.15 * 0.5 : 1.1;
      ctx.globalAlpha = Math.min(1, (1.3 - fl.t) / 0.5);
      ctx.font = '800 ' + (17 * sc) + 'px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      var tx = fp[0];
      if (fl.ic && NT.icons && NT.icons.has(fl.ic)) { var tw = ctx.measureText(fl.text).width, isz = 30 * sc; tx = fp[0] - isz / 2 - 1; icon(fl.ic, fp[0] + tw / 2 + 1, fp[1], isz); }
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(40,25,10,.6)'; ctx.strokeText(fl.text, tx, fp[1]);
      ctx.fillStyle = fl.color; ctx.fillText(fl.text, tx, fp[1]);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    drawSky(s, W, H, R.cam.z);
  };

  /* ---------- CHỌN VẬT THỂ ---------- */
  function inRect(r, x, y) { return x >= r.x && y >= r.y && x <= r.x + r.w && y <= r.y + r.h; }
  /* Toạ độ mặt đất → ô đất / chuồng (dùng khi kéo làm ruộng) */
  R.hit = function (s, wx, wy) {
    var fx = wx - FIELD.x, fy = wy - FIELD.y;
    if (fx >= 0 && fy >= 0 && fx < L.COLS * T && fy < L.ROWS * T) return { type: 'plot', i: Math.floor(fy / T) * L.COLS + Math.floor(fx / T) };
    for (var k = 0; k < NT.ANIMALS.length; k++) if (inRect(R.penRect(k), wx, wy)) return { type: 'pen', id: NT.ANIMALS[k].id };
    for (var m = 0; m < NT.MACHINES.length; m++) if (inRect(R.machineRect(m), wx, wy)) return { type: 'machine', id: NT.MACHINES[m].id };
    for (var b in R.BUILDINGS) if (inRect(R.BUILDINGS[b], wx, wy)) return { type: 'building', id: b };
    return null;
  };
  /* Điểm trong đa giác lồi */
  function inPoly(pts, x, y) {
    var inside = false;
    for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
      if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) inside = !inside;
    }
    return inside;
  }
  function silhouette(r, h) {
    return [P(r.x, r.y, h), P(r.x + r.w, r.y, h), P(r.x + r.w, r.y, 0), P(r.x + r.w, r.y + r.h, 0), P(r.x, r.y + r.h, 0), P(r.x, r.y + r.h, h)];
  }
  /* Toạ độ màn hình → vật thể (ưu tiên vật ở gần nhất) */
  R.pick = function (s, sx, sy) {
    var px = sx / R.cam.z + R.cam.x, py = sy / R.cam.z + R.cam.y, w = unP(px, py), best = null;
    function cand(h, d) { if (!best || d > best.d) { h.d = d; best = h; } }
    var g = R.hit(s, w.x, w.y);
    if (g && g.type === 'plot') { var pr = R.plotRect(g.i); cand(g, pr.x + pr.y + T); }
    for (var b in R.BUILDINGS) { var r = R.BUILDINGS[b]; if (inPoly(silhouette(r, r.H), px, py)) cand({ type: 'building', id: b }, r.x + r.y + r.w + r.h); }
    NT.MACHINES.forEach(function (m, k) { var r = R.machineRect(k); if (inPoly(silhouette(r, s.machines[m.id].built ? 110 : 10), px, py)) cand({ type: 'machine', id: m.id }, r.x + r.y + r.w + r.h); });
    NT.ANIMALS.forEach(function (a, k) { var r = R.penRect(k); if (inPoly(silhouette(r, 40), px, py)) cand({ type: 'pen', id: a.id }, r.x + r.y + r.w + r.h); });
    if (best) delete best.d;
    return best;
  };
  R.plotCenter = function (i) { var r = R.plotRect(i); return { x: r.x + T / 2, y: r.y + T / 2 }; };
})();
