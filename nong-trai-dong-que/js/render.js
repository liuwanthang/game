/* =====================================================================
   VẼ (Canvas 2D): bản đồ nông trại, cây, vật nuôi, máy, thời tiết.
   Toạ độ "thế giới" (world) tính bằng px, camera chuyển sang màn hình.
   ===================================================================== */
(function () {
  var L = NT.logic, B = NT.BALANCE;
  var R = NT.render = {};

  /* ---------- BỐ CỤC BẢN ĐỒ ---------- */
  var T = 64;                         // cạnh 1 ô đất
  var FIELD = { x: 40, y: 210 };      // góc trên trái ruộng
  R.WORLD = { w: 1120, h: 1060 };
  R.T = T; R.FIELD = FIELD;
  R.plotRect = function (i) {
    var c = i % L.COLS, r = Math.floor(i / L.COLS);
    return { x: FIELD.x + c * T, y: FIELD.y + r * T, w: T, h: T };
  };
  R.penRect = function (k) {          // 6 chuồng: 2 cột x 3 hàng bên phải ruộng
    return { x: 600 + (k % 2) * 250, y: 200 + Math.floor(k / 2) * 190, w: 230, h: 170 };
  };
  R.machineRect = function (k) {      // 8 máy: 4 cột x 2 hàng phía dưới
    return { x: 40 + (k % 4) * 265, y: 800 + Math.floor(k / 4) * 130, w: 240, h: 110 };
  };
  R.BUILDINGS = {
    house:  { x: 40,  y: 30, w: 150, h: 140, name: 'Nhà' },
    barn:   { x: 215, y: 30, w: 140, h: 140, name: 'Kho' },
    orders: { x: 385, y: 50, w: 120, h: 120, name: 'Bảng đơn hàng' },
    market: { x: 535, y: 40, w: 150, h: 130, name: 'Chợ' },
    quest:  { x: 715, y: 60, w: 110, h: 110, name: 'Nhiệm vụ' },
    build:  { x: 855, y: 50, w: 140, h: 120, name: 'Xây dựng' }
  };

  /* ---------- CAMERA ---------- */
  R.cam = { x: 0, y: 0, z: 1 };
  R.toWorld = function (sx, sy) { return { x: sx / R.cam.z + R.cam.x, y: sy / R.cam.z + R.cam.y }; };
  R.clampCam = function (W, H) {
    var c = R.cam, m = 80;
    var vw = W / c.z, vh = H / c.z;
    if (vw > R.WORLD.w + m * 2) c.x = (R.WORLD.w - vw) / 2; else c.x = Math.max(-m, Math.min(R.WORLD.w + m - vw, c.x));
    if (vh > R.WORLD.h + m * 2) c.y = (R.WORLD.h - vh) / 2; else c.y = Math.max(-m - 60, Math.min(R.WORLD.h + m + 80 - vh, c.y));
  };
  R.zoomAt = function (sx, sy, z, W, H) {
    var before = R.toWorld(sx, sy);
    R.cam.z = Math.max(0.35, Math.min(2.2, z));
    R.cam.x = before.x - sx / R.cam.z;
    R.cam.y = before.y - sy / R.cam.z;
    R.clampCam(W, H);
  };
  /* Đặt camera ban đầu: nhìn rõ ruộng */
  R.fitStart = function (W, H, topPad, botPad) {
    var availH = H - topPad - botPad;
    var z = Math.min(W / 600, availH / 640);
    if (W > 900 && availH > 600) z = Math.min(W / 1180, availH / 1000);
    R.cam.z = Math.max(0.45, Math.min(1.4, z));
    var cx = W > 900 ? R.WORLD.w / 2 : FIELD.x + 4 * T;
    var cy = W > 900 ? R.WORLD.h / 2 - 20 : FIELD.y + 3 * T - 40;
    R.cam.x = cx - W / 2 / R.cam.z;
    R.cam.y = cy - (topPad + availH / 2) / R.cam.z;
    R.clampCam(W, H);
  };

  /* ---------- HIỆU ỨNG (chữ nổi, hạt) ---------- */
  var floats = [], rain = [], now = 0;
  R.float = function (x, y, text, color) { floats.push({ x: x, y: y, text: text, color: color || '#fff', t: 0 }); };

  /* Vị trí đi lại của vật nuôi (chỉ để vẽ, không lưu) */
  var wander = {};
  function animalsOf(id, n, rect) {
    var arr = wander[id] || (wander[id] = []);
    while (arr.length < n) arr.push({ x: rect.x + 30 + Math.random() * (rect.w - 60), y: rect.y + 60 + Math.random() * (rect.h - 80), tx: 0, ty: 0, wait: Math.random() * 2, dir: 1 });
    arr.length = n;
    return arr;
  }

  /* ---------- HÀM VẼ CƠ BẢN ---------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  R.rr = rr;
  function circle(ctx, x, y, r, fill) { ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
  function ellipse(ctx, x, y, rx, ry, fill, rot) { ctx.beginPath(); ctx.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill(); }
  function text(ctx, s, x, y, size, color, align, weight) {
    ctx.font = (weight || 700) + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = color || '#fff';
    ctx.fillText(s, x, y);
  }
  function label(ctx, s, x, y, size, bg, fg) {
    ctx.font = '700 ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    var w = ctx.measureText(s).width + size;
    rr(ctx, x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.5);
    ctx.fillStyle = bg || 'rgba(40,28,14,.82)'; ctx.fill();
    text(ctx, s, x, y + 1, size, fg || '#fff');
  }
  function bubble(ctx, x, y, s, n, warn) {
    var bob = Math.sin(now * 4 + x) * 3;
    ctx.save(); ctx.translate(x, y + bob);
    ctx.beginPath(); ctx.moveTo(-6, 14); ctx.lineTo(0, 24); ctx.lineTo(6, 14); ctx.fillStyle = warn ? '#ffe0d6' : '#fff'; ctx.fill();
    rr(ctx, -22, -18, 44, 34, 14); ctx.fill();
    ctx.strokeStyle = warn ? '#d9442b' : '#c9a66b'; ctx.lineWidth = 2; ctx.stroke();
    text(ctx, s, 0, -1, 20, '#000');
    if (n > 1) { circle(ctx, 20, -16, 10, '#e0402b'); text(ctx, String(n), 20, -15, 12, '#fff'); }
    ctx.restore();
  }

  /* ---------- NỀN CỎ, ĐƯỜNG ĐI ---------- */
  var tufts = (function () { var a = [], seed = 7; function rnd() { seed = seed * 16807 % 2147483647; return seed / 2147483647; } for (var i = 0; i < 260; i++) a.push({ x: rnd() * 1300 - 90, y: rnd() * 1240 - 90, r: 0.6 + rnd() * 0.8, f: rnd() < 0.08 }); return a; })();
  function drawGround(ctx, s) {
    var se = NT.SEASONS[L.season(s)];
    ctx.fillStyle = se.grass; ctx.fillRect(-400, -400, R.WORLD.w + 800, R.WORLD.h + 800);
    tufts.forEach(function (t) {
      ctx.strokeStyle = se.grass2; ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(t.x - 4 * t.r, t.y); ctx.lineTo(t.x - 6 * t.r, t.y - 7 * t.r);
      ctx.moveTo(t.x, t.y); ctx.lineTo(t.x, t.y - 9 * t.r);
      ctx.moveTo(t.x + 4 * t.r, t.y); ctx.lineTo(t.x + 6 * t.r, t.y - 7 * t.r);
      ctx.stroke();
      if (t.f) circle(ctx, t.x, t.y - 9 * t.r, 2.5, L.season(s) === 3 ? '#fff' : L.season(s) === 2 ? '#e8a33a' : '#ffd84d');
    });
    // đường đất
    ctx.fillStyle = '#d8b980';
    rr(ctx, 20, 178, 1080, 20, 10); ctx.fill();
    rr(ctx, 568, 178, 20, 600, 10); ctx.fill();
    rr(ctx, 20, 770, 1080, 20, 10); ctx.fill();
    // hàng rào quanh ruộng
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = 4;
    var fx = FIELD.x - 10, fy = FIELD.y - 10, fw = L.COLS * T + 20, fh = L.ROWS * T + 20;
    ctx.strokeRect(fx, fy, fw, fh);
    for (var x = fx; x <= fx + fw; x += 32) { ctx.fillStyle = '#9b6a3c'; ctx.fillRect(x - 3, fy - 8, 6, 14); ctx.fillRect(x - 3, fy + fh - 6, 6, 14); }
  }

  /* ---------- CÂY TRỒNG ---------- */
  function drawCrop(ctx, p, x, y) {
    var c = NT.CROP[p.crop], k = Math.min(1, p.g / c.time), ripe = L.isRipe(p);
    var cx = x + T / 2, by = y + T - 12;
    if (p.dead) {
      if (c.tree) { // gốc cây
        ellipse(ctx, cx, by - 4, 14, 7, '#6b4425'); ellipse(ctx, cx, by - 7, 11, 5, '#a3794d');
      } else {
        ctx.strokeStyle = '#7a5a2e'; ctx.lineWidth = 3;
        for (var d = -1; d <= 1; d++) { ctx.beginPath(); ctx.moveTo(cx + d * 12, by); ctx.quadraticCurveTo(cx + d * 12 + 4, by - 16, cx + d * 12 + 12, by - 10); ctx.stroke(); }
      }
      return;
    }
    if (k < 0.12 && !c.tree) { // hạt vừa gieo
      for (var j = -1; j <= 1; j++) ellipse(ctx, cx + j * 14, by - 4, 5, 3, '#5a3a1e');
      return;
    }
    var sway = Math.sin(now * 2 + x * 0.05) * 1.5;
    var grow = 0.35 + 0.65 * k;
    var green = '#3fa34d', dark = '#2c7a3a';
    switch (c.shape) {
      case 'grain':
      case 'grass':
        for (var i = 0; i < 5; i++) {
          var sx = cx - 18 + i * 9, h = (c.shape === 'grass' ? 30 : 38) * grow;
          ctx.strokeStyle = ripe && c.shape === 'grain' ? '#c9a13a' : (c.shape === 'grass' ? c.color : green);
          ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(sx, by); ctx.quadraticCurveTo(sx + sway, by - h / 2, sx + sway * 2, by - h); ctx.stroke();
          if (c.shape === 'grain' && k > 0.6) ellipse(ctx, sx + sway * 2, by - h - 4, 3.5, 7, ripe ? c.color : '#9ccf63');
        }
        break;
      case 'tall':
      case 'cane':
        for (var i2 = 0; i2 < 3; i2++) {
          var sx2 = cx - 14 + i2 * 14, h2 = 44 * grow;
          ctx.strokeStyle = c.shape === 'cane' ? c.color : green; ctx.lineWidth = c.shape === 'cane' ? 5 : 4;
          ctx.beginPath(); ctx.moveTo(sx2, by); ctx.lineTo(sx2 + sway, by - h2); ctx.stroke();
          if (c.shape === 'cane') { ctx.strokeStyle = '#d8c8e0'; ctx.lineWidth = 1.5; for (var sg = 1; sg < 4; sg++) { ctx.beginPath(); ctx.moveTo(sx2 - 3, by - h2 * sg / 4); ctx.lineTo(sx2 + 3, by - h2 * sg / 4); ctx.stroke(); } }
          ellipse(ctx, sx2 + 7 + sway, by - h2 * 0.6, 8, 3, dark, -0.5);
          ellipse(ctx, sx2 - 7 + sway, by - h2 * 0.8, 8, 3, green, 0.5);
          if (ripe && c.shape === 'tall') { ellipse(ctx, sx2 + 4 + sway, by - h2 * 0.45, 4, 9, c.color, 0.3); }
        }
        break;
      case 'root':
        for (var i3 = 0; i3 < 3; i3++) {
          var sx3 = cx - 14 + i3 * 14;
          if (ripe) { ctx.beginPath(); ctx.moveTo(sx3 - 6, by - 4); ctx.lineTo(sx3 + 6, by - 4); ctx.lineTo(sx3, by + 8); ctx.fillStyle = c.color; ctx.fill(); }
          for (var lf = -1; lf <= 1; lf++) ellipse(ctx, sx3 + lf * 4 + sway, by - 12 * grow - 4, 3.5, 11 * grow, lf ? green : dark, lf * 0.4);
        }
        break;
      case 'leafy':
        for (var a = 0; a < 6; a++) { var ang = a / 6 * Math.PI * 2; ellipse(ctx, cx + Math.cos(ang) * 9 * grow, by - 14 + Math.sin(ang) * 6 * grow, 10 * grow, 7 * grow, a % 2 ? c.color : '#7fd66b', ang); }
        circle(ctx, cx, by - 14, 6 * grow, '#b9ec9a');
        break;
      case 'bush':
      case 'cotton':
        circle(ctx, cx - 10, by - 14 * grow, 13 * grow, dark);
        circle(ctx, cx + 10, by - 14 * grow, 13 * grow, dark);
        circle(ctx, cx, by - 22 * grow, 14 * grow, green);
        if (ripe || k > 0.85) {
          var pts = [[-12, -16], [8, -26], [12, -12], [-4, -30], [-2, -12]];
          pts.forEach(function (q) {
            if (c.shape === 'cotton') circle(ctx, cx + q[0], by + q[1], ripe ? 6 : 3, '#fff');
            else if (c.id === 'ot') ellipse(ctx, cx + q[0], by + q[1], 2.5, 7, ripe ? c.color : '#7cc34f', 0.3);
            else circle(ctx, cx + q[0], by + q[1], ripe ? 5 : 3, ripe ? c.color : '#9ccf63');
          });
        }
        break;
      case 'vine':
        ctx.strokeStyle = green; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(cx - 24, by - 4); ctx.bezierCurveTo(cx - 10, by - 20, cx + 10, by + 6, cx + 24, by - 10); ctx.stroke();
        ellipse(ctx, cx - 16, by - 12, 7, 5, dark); ellipse(ctx, cx + 18, by - 16, 7, 5, green);
        if (k > 0.5) {
          var fr = (ripe ? 14 : 8) * grow;
          if (c.id === 'duahau') { ellipse(ctx, cx, by - 8, fr * 1.2, fr, c.color); ctx.strokeStyle = '#1c5e26'; ctx.lineWidth = 2; for (var st = -1; st <= 1; st++) { ctx.beginPath(); ctx.ellipse(cx, by - 8, fr * 1.2 * Math.abs(st * 0.5 + 0.01), fr, 0, 0, Math.PI * 2); ctx.stroke(); } }
          else { ellipse(ctx, cx, by - 8, fr * 1.15, fr * 0.85, ripe ? c.color : '#b7c94a'); ctx.fillStyle = '#5a7a2a'; ctx.fillRect(cx - 2, by - 8 - fr * 0.85 - 4, 4, 6); }
        }
        break;
      case 'flower':
        ctx.strokeStyle = green; ctx.lineWidth = 3;
        for (var fl = -1; fl <= 1; fl += 2) {
          var fx = cx + fl * 12, fh = 44 * grow;
          ctx.beginPath(); ctx.moveTo(fx, by); ctx.lineTo(fx + sway, by - fh); ctx.stroke();
          ellipse(ctx, fx + 6, by - fh * 0.5, 7, 3, dark, -0.4);
          if (k > 0.5) {
            var pr = ripe ? 11 : 6;
            for (var pt = 0; pt < 10; pt++) { var pa = pt / 10 * Math.PI * 2; ellipse(ctx, fx + sway + Math.cos(pa) * pr * 0.8, by - fh + Math.sin(pa) * pr * 0.8, pr * 0.45, pr * 0.22, c.color, pa); }
            circle(ctx, fx + sway, by - fh, pr * 0.45, '#6b3e1d');
          }
        }
        break;
      case 'tree':
        var th = 18 + 20 * grow;
        ctx.fillStyle = '#7a4b25'; ctx.fillRect(cx - 4, by - th, 8, th);
        circle(ctx, cx, by - th - 6, 14 + 10 * grow, dark);
        circle(ctx, cx - 9, by - th, 10 + 6 * grow, green);
        circle(ctx, cx + 10, by - th - 2, 10 + 6 * grow, green);
        if (k > 0.8) {
          [[-10, -8], [8, -14], [0, -22], [12, -2], [-14, -20], [4, 0]].forEach(function (q) {
            circle(ctx, cx + q[0], by - th + q[1], ripe ? 5 : 3, ripe ? c.color : '#8fcf5a');
          });
        }
        // số lần thu còn lại
        text(ctx, (B.TREE_HARVESTS - p.h) + '', x + T - 9, y + 9, 10, 'rgba(255,255,255,.8)');
        break;
    }
    if (ripe) { // lấp lánh
      var sp = (now * 2 + x * 0.1) % 1;
      ctx.globalAlpha = 1 - sp;
      text(ctx, '✦', cx + 16, by - 40 + sp * 6, 14, '#fff7b0');
      ctx.globalAlpha = 1;
    }
  }

  function drawPlot(ctx, s, i, nextPlot) {
    var p = s.plots[i], r = R.plotRect(i);
    if (!p.open) {
      if (i === nextPlot) {
        ctx.setLineDash([6, 5]); ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 2;
        ctx.strokeRect(r.x + 4, r.y + 4, T - 8, T - 8); ctx.setLineDash([]);
        var can = L.openCount(s) < L.plotLimit(s);
        text(ctx, can ? '＋' : '🔒', r.x + T / 2, r.y + T / 2 - 8, can ? 22 : 16, '#fff');
        text(ctx, can ? L.fmt(L.plotCost(s)) : 'Cấp ' + (Math.ceil((L.openCount(s) + 1 - B.START_PLOTS) / B.PLOTS_PER_LEVEL)), r.x + T / 2, r.y + T / 2 + 14, 11, '#fff');
      }
      return;
    }
    var wet = p.wet > 0;
    rr(ctx, r.x + 2, r.y + 2, T - 4, T - 4, 8);
    ctx.fillStyle = wet ? '#6b4528' : '#b4804e'; ctx.fill();
    // luống đất
    ctx.strokeStyle = wet ? 'rgba(0,0,0,.18)' : 'rgba(90,50,20,.25)'; ctx.lineWidth = 2;
    for (var k = 1; k < 4; k++) { ctx.beginPath(); ctx.moveTo(r.x + 8, r.y + k * 16); ctx.lineTo(r.x + T - 8, r.y + k * 16); ctx.stroke(); }
    if (p.crop) drawCrop(ctx, p, r.x, r.y);
    // sâu
    if (p.pest && !p.dead) {
      for (var b = 0; b < 4; b++) {
        var ang = now * (1.5 + b * 0.3) + b * 1.7;
        var bx = r.x + T / 2 + Math.cos(ang) * 16, by = r.y + T / 2 + Math.sin(ang * 1.3) * 12;
        ellipse(ctx, bx, by, 5, 3, '#2a5c12', ang); circle(ctx, bx + Math.cos(ang) * 4, by + Math.sin(ang) * 2, 2, '#111');
      }
      bubble(ctx, r.x + T / 2, r.y - 8, '🐛', 0, true);
    } else if (p.crop && !p.dead && !NT.CROP[p.crop].tree && !wet && !L.isRipe(p)) {
      text(ctx, '💧', r.x + T - 12, r.y + 12, 14);
    }
  }

  /* ---------- VẬT NUÔI ---------- */
  function drawAnimal(ctx, kind, x, y, dir, t) {
    ctx.save(); ctx.translate(x, y); ctx.scale(dir, 1);
    var bob = Math.abs(Math.sin(t * 6)) * 2;
    ellipse(ctx, 0, 10, 14, 4, 'rgba(0,0,0,.18)');
    switch (kind) {
      case 'ga':
        ctx.strokeStyle = '#e0952b'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-3, 4); ctx.lineTo(-3, 10); ctx.moveTo(3, 4); ctx.lineTo(3, 10); ctx.stroke();
        ellipse(ctx, 0, -bob, 11, 9, '#fffaf0'); ellipse(ctx, -7, -3 - bob, 6, 4, '#ebe3d3', 0.5);
        circle(ctx, 8, -10 - bob, 6, '#fffaf0'); circle(ctx, 8, -17 - bob, 3, '#e33'); circle(ctx, 11, -11 - bob, 1.3, '#111');
        ctx.beginPath(); ctx.moveTo(13, -10 - bob); ctx.lineTo(18, -8 - bob); ctx.lineTo(13, -7 - bob); ctx.fillStyle = '#f0a020'; ctx.fill();
        break;
      case 'vit':
        ellipse(ctx, 0, -bob, 13, 8, '#fdfdf4'); circle(ctx, 9, -11 - bob, 6, '#fdfdf4'); circle(ctx, 11, -12 - bob, 1.3, '#111');
        ellipse(ctx, 16, -9 - bob, 5, 2.5, '#f08a1a'); ellipse(ctx, -8, -2 - bob, 6, 4, '#e8e6d8', 0.4);
        break;
      case 'bo':
        ctx.fillStyle = '#444'; [-12, -5, 6, 12].forEach(function (lx) { ctx.fillRect(lx - 2, 4, 4, 10); });
        rr(ctx, -18, -14 - bob, 36, 22, 9); ctx.fillStyle = '#fff'; ctx.fill();
        ellipse(ctx, -6, -6 - bob, 6, 5, '#222'); ellipse(ctx, 8, -9 - bob, 4, 3, '#222');
        rr(ctx, 14, -22 - bob, 14, 16, 6); ctx.fillStyle = '#fff'; ctx.fill();
        ellipse(ctx, 25, -10 - bob, 5, 4, '#f2b8b0'); circle(ctx, 21, -17 - bob, 1.5, '#111');
        ctx.strokeStyle = '#d9c38a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(17, -22 - bob); ctx.lineTo(14, -27 - bob); ctx.moveTo(24, -22 - bob); ctx.lineTo(26, -27 - bob); ctx.stroke();
        break;
      case 'de':
        ctx.fillStyle = '#5a4630'; [-9, -3, 5, 10].forEach(function (lx) { ctx.fillRect(lx - 1.5, 3, 3, 10); });
        ellipse(ctx, 0, -4 - bob, 15, 9, '#c9b49a'); circle(ctx, 14, -14 - bob, 7, '#c9b49a');
        ctx.strokeStyle = '#6b5540'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(12, -20 - bob); ctx.quadraticCurveTo(8, -28 - bob, 4, -24 - bob); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(18, -9 - bob); ctx.lineTo(17, -3 - bob); ctx.stroke(); circle(ctx, 16, -15 - bob, 1.4, '#111');
        break;
      case 'cuu':
        ctx.fillStyle = '#333'; [-8, -2, 5, 10].forEach(function (lx) { ctx.fillRect(lx - 1.5, 4, 3, 9); });
        [[-10, -6], [-2, -10], [7, -7], [-6, 0], [5, 0], [0, -4]].forEach(function (q) { circle(ctx, q[0], q[1] - bob, 8, '#fbfbf6'); });
        ellipse(ctx, 15, -10 - bob, 6, 7, '#2b2b2b'); circle(ctx, 17, -12 - bob, 1.3, '#fff');
        break;
    }
    ctx.restore();
  }
  function drawHive(ctx, x, y) {
    ctx.fillStyle = '#7a5530'; ctx.fillRect(x - 3, y, 6, 14);
    for (var k = 0; k < 4; k++) ellipse(ctx, x, y - k * 7, 14 - k * 2.5, 5, k % 2 ? '#e8b23a' : '#d69a22');
    circle(ctx, x, y - 4, 3, '#3a2610');
  }
  function drawPen(ctx, s, a, k) {
    var r = R.penRect(k), pen = s.pens[a.id];
    if (!pen.built) {
      ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, a.icon, r.x + r.w / 2, r.y + r.h / 2 - 18, 34);
      label(ctx, s.level >= a.lv ? '🔨 ' + a.pen + ' · ' + L.fmt(a.penCost) + ' xu' : '🔒 ' + a.pen + ' · cấp ' + a.lv, r.x + r.w / 2, r.y + r.h / 2 + 30, 13);
      return;
    }
    // nền chuồng
    var ground = { ga: '#e7cf8a', vit: '#9bd06a', bo: '#8fca5c', de: '#a5c565', ong: '#9fd27a', cuu: '#9ccc68' }[a.id];
    rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.fillStyle = ground; ctx.fill();
    if (a.id === 'vit') { ellipse(ctx, r.x + r.w * 0.58, r.y + r.h * 0.6, 70, 38, '#5bb5e8'); ellipse(ctx, r.x + r.w * 0.56, r.y + r.h * 0.56, 50, 22, '#7fcbf2'); }
    if (a.id === 'ong') for (var f = 0; f < 14; f++) circle(ctx, r.x + 14 + (f * 37) % (r.w - 28), r.y + 50 + (f * 53) % (r.h - 60), 4, ['#ff6fa1', '#ffd23d', '#fff'][f % 3]);
    // máng ăn / chuồng nhỏ
    rr(ctx, r.x + 10, r.y + 10, 56, 34, 6); ctx.fillStyle = '#a0522d'; ctx.fill();
    ctx.beginPath(); ctx.moveTo(r.x + 4, r.y + 14); ctx.lineTo(r.x + 38, r.y - 4); ctx.lineTo(r.x + 72, r.y + 14); ctx.fillStyle = '#c0392b'; ctx.fill();
    // hàng rào
    ctx.strokeStyle = '#f3e3c3'; ctx.lineWidth = 3;
    rr(ctx, r.x, r.y, r.w, r.h, 14); ctx.stroke();
    ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(r.x + 6, r.y + r.h - 12); ctx.lineTo(r.x + r.w - 6, r.y + r.h - 12); ctx.stroke();
    // con vật
    var arr = animalsOf(a.id, pen.list.length, r);
    arr.forEach(function (an, idx) {
      if (a.id === 'ong') {
        var hx = r.x + 95 + (idx % 3) * 45, hy = r.y + 70 + Math.floor(idx / 3) * 55;
        drawHive(ctx, hx, hy);
        if (pen.list[idx].fed) for (var bz = 0; bz < 3; bz++) { var ba = now * 3 + bz * 2 + idx; circle(ctx, hx + Math.cos(ba) * 18, hy - 14 + Math.sin(ba * 1.7) * 9, 2.5, '#222'); circle(ctx, hx + Math.cos(ba) * 18, hy - 14 + Math.sin(ba * 1.7) * 9, 1.6, '#ffd000'); }
        return;
      }
      an.wait -= 1 / 60;
      if (an.wait <= 0) {
        an.tx = r.x + 30 + Math.random() * (r.w - 60); an.ty = r.y + 62 + Math.random() * (r.h - 82);
        if (a.id === 'vit' && Math.random() < 0.5) { an.tx = r.x + r.w * 0.58 + (Math.random() - 0.5) * 80; an.ty = r.y + r.h * 0.6 + (Math.random() - 0.5) * 30; }
        an.wait = 2 + Math.random() * 3;
      }
      var dx = an.tx - an.x, dy = an.ty - an.y, d = Math.hypot(dx, dy), moving = d > 2;
      if (moving) { an.x += dx / d * 0.5; an.y += dy / d * 0.5; an.dir = dx > 0 ? 1 : -1; }
      drawAnimal(ctx, a.id, an.x, an.y, an.dir, moving ? now + idx : 0);
    });
    label(ctx, a.pen + ' ' + pen.list.length + '/' + pen.cap, r.x + r.w / 2, r.y + r.h - 2, 12);
    var ready = L.penReady(s, a.id), hungry = L.penHungry(s, a.id);
    if (ready) bubble(ctx, r.x + r.w - 30, r.y + 8, NT.ITEMS[a.product].icon, ready);
    else if (hungry) bubble(ctx, r.x + r.w - 30, r.y + 8, NT.ITEMS[a.feed].icon, hungry, true);
    else if (!pen.list.length) label(ctx, 'Chạm để mua ' + a.name.toLowerCase(), r.x + r.w / 2, r.y + r.h / 2, 12, 'rgba(255,255,255,.85)', '#4a3115');
  }

  /* ---------- MÁY CHẾ BIẾN ---------- */
  function drawMachine(ctx, s, m, k) {
    var r = R.machineRect(k), st = s.machines[m.id];
    if (!st.built) {
      ctx.setLineDash([8, 6]); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 3;
      rr(ctx, r.x, r.y, r.w, r.h, 12); ctx.stroke(); ctx.setLineDash([]);
      text(ctx, m.icon, r.x + 36, r.y + r.h / 2, 28);
      text(ctx, m.name, r.x + 64, r.y + r.h / 2 - 12, 15, '#fff', 'left');
      text(ctx, s.level >= m.lv ? '🔨 ' + L.fmt(m.cost) + ' xu' : '🔒 Cấp ' + m.lv, r.x + 64, r.y + r.h / 2 + 12, 13, 'rgba(255,255,255,.9)', 'left');
      return;
    }
    // thân nhà xưởng
    ellipse(ctx, r.x + r.w / 2, r.y + r.h - 2, r.w / 2 - 6, 8, 'rgba(0,0,0,.15)');
    rr(ctx, r.x + 8, r.y + 28, r.w - 16, r.h - 32, 8); ctx.fillStyle = m.color; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,.18)'; ctx.fillRect(r.x + 8, r.y + 28, r.w - 16, 8);
    ctx.beginPath(); ctx.moveTo(r.x, r.y + 32); ctx.lineTo(r.x + 30, r.y + 4); ctx.lineTo(r.x + r.w - 30, r.y + 4); ctx.lineTo(r.x + r.w, r.y + 32); ctx.closePath();
    ctx.fillStyle = '#5b3a29'; ctx.fill();
    // ống khói & khói khi đang chạy
    ctx.fillStyle = '#6d6d6d'; ctx.fillRect(r.x + r.w - 56, r.y - 12, 14, 22);
    if (st.queue.length) for (var sm = 0; sm < 3; sm++) { var ph = (now * 0.6 + sm / 3) % 1; ctx.globalAlpha = 0.5 * (1 - ph); circle(ctx, r.x + r.w - 49 + ph * 10, r.y - 16 - ph * 30, 6 + ph * 8, '#eee'); } ctx.globalAlpha = 1;
    // cửa sổ + biển
    rr(ctx, r.x + 18, r.y + 44, 50, 44, 8); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
    text(ctx, m.icon, r.x + 43, r.y + 66, 26);
    text(ctx, m.name, r.x + 80, r.y + 52, 14, '#fff', 'left');
    // hàng chờ
    var qx = r.x + 80;
    for (var q = 0; q < st.slots; q++) {
      rr(ctx, qx + q * 28, r.y + 66, 24, 24, 6);
      ctx.fillStyle = q < st.done.length ? '#fff3c4' : 'rgba(0,0,0,.22)'; ctx.fill();
      var idx = q - st.done.length;
      var rid = q < st.done.length ? st.done[q] : (idx < st.queue.length ? st.queue[idx].r : null);
      if (rid) text(ctx, NT.ITEMS[rid].icon, qx + q * 28 + 12, r.y + 79, 14);
    }
    if (st.queue.length) {
      var cur = st.queue[0], tot = L.recipe(m.id, cur.r).time, f = 1 - cur.t / tot;
      rr(ctx, r.x + 80, r.y + 95, r.w - 100, 7, 3.5); ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.fill();
      rr(ctx, r.x + 80, r.y + 95, (r.w - 100) * f, 7, 3.5); ctx.fillStyle = '#7ef08a'; ctx.fill();
    }
    if (st.done.length) bubble(ctx, r.x + r.w - 26, r.y + 4, NT.ITEMS[st.done[0]].icon, st.done.length);
    else if (!st.queue.length) label(ctx, 'Rảnh', r.x + r.w - 34, r.y + 50, 11, 'rgba(255,255,255,.85)', '#4a3115');
  }

  /* ---------- NHÀ CỬA PHÍA TRÊN ---------- */
  function drawBuildings(ctx, s, hints) {
    var b = R.BUILDINGS;
    // Nhà
    var h = b.house;
    ellipse(ctx, h.x + h.w / 2, h.y + h.h - 4, h.w / 2, 10, 'rgba(0,0,0,.15)');
    ctx.fillStyle = '#f4e1b5'; ctx.fillRect(h.x + 14, h.y + 60, h.w - 28, h.h - 66);
    ctx.beginPath(); ctx.moveTo(h.x, h.y + 64); ctx.lineTo(h.x + h.w / 2, h.y + 6); ctx.lineTo(h.x + h.w, h.y + 64); ctx.fillStyle = '#c44a2c'; ctx.fill();
    ctx.fillStyle = '#7b4a26'; ctx.fillRect(h.x + h.w / 2 - 14, h.y + h.h - 50, 28, 44);
    ctx.fillStyle = '#8fd3ff'; ctx.fillRect(h.x + 26, h.y + 76, 26, 22); ctx.fillRect(h.x + h.w - 52, h.y + 76, 26, 22);
    label(ctx, 'Lv ' + s.level, h.x + h.w / 2, h.y + 42, 13, '#fff3c4', '#7a3a10');
    // Kho
    var k = b.barn, used = L.storageUsed(s), cap = L.storageCap(s);
    ellipse(ctx, k.x + k.w / 2, k.y + k.h - 4, k.w / 2, 10, 'rgba(0,0,0,.15)');
    ctx.fillStyle = '#b5322a'; ctx.fillRect(k.x + 8, k.y + 50, k.w - 16, k.h - 56);
    ctx.beginPath(); ctx.moveTo(k.x, k.y + 54); ctx.lineTo(k.x + 30, k.y + 14); ctx.lineTo(k.x + k.w - 30, k.y + 14); ctx.lineTo(k.x + k.w, k.y + 54); ctx.fillStyle = '#7a1f1a'; ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.strokeRect(k.x + k.w / 2 - 24, k.y + k.h - 56, 48, 50);
    ctx.beginPath(); ctx.moveTo(k.x + k.w / 2 - 24, k.y + k.h - 56); ctx.lineTo(k.x + k.w / 2 + 24, k.y + k.h - 6); ctx.moveTo(k.x + k.w / 2 + 24, k.y + k.h - 56); ctx.lineTo(k.x + k.w / 2 - 24, k.y + k.h - 6); ctx.stroke();
    label(ctx, '📦 ' + used + '/' + cap, k.x + k.w / 2, k.y + 34, 13, used >= cap ? '#e0402b' : 'rgba(40,28,14,.82)');
    // Bảng đơn hàng
    var o = b.orders;
    ctx.fillStyle = '#7a4b25'; ctx.fillRect(o.x + 18, o.y + 70, 8, 50); ctx.fillRect(o.x + o.w - 26, o.y + 70, 8, 50);
    rr(ctx, o.x, o.y, o.w, 84, 8); ctx.fillStyle = '#b07a43'; ctx.fill();
    ['#fff8d6', '#d6f0ff', '#ffe0ec', '#e2ffd6'].forEach(function (cl, i) { ctx.fillStyle = cl; ctx.fillRect(o.x + 10 + (i % 2) * 54, o.y + 10 + Math.floor(i / 2) * 36, 44, 30); });
    label(ctx, 'Đơn hàng', o.x + o.w / 2, o.y + 100, 12);
    if (hints.orders) bubble(ctx, o.x + o.w - 6, o.y - 8, '✅', hints.orders);
    // Chợ
    var m = b.market;
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(m.x + 10, m.y + 40, 8, m.h - 46); ctx.fillRect(m.x + m.w - 18, m.y + 40, 8, m.h - 46);
    rr(ctx, m.x + 6, m.y + 80, m.w - 12, 40, 6); ctx.fillStyle = '#c98b4b'; ctx.fill();
    for (var st = 0; st < 6; st++) { ctx.fillStyle = st % 2 ? '#fff' : '#2e86de'; ctx.fillRect(m.x + st * m.w / 6, m.y + 20, m.w / 6, 28); }
    ['#e74c3c', '#f1c40f', '#27ae60', '#e67e22'].forEach(function (cl, i) { circle(ctx, m.x + 30 + i * 30, m.y + 76, 9, cl); });
    label(ctx, 'Chợ', m.x + m.w / 2, m.y + 104, 12);
    // Nhiệm vụ (ông Sáu dưới gốc cây)
    var q = b.quest;
    ctx.fillStyle = '#7a4b25'; ctx.fillRect(q.x + q.w / 2 - 6, q.y + 40, 12, 60);
    circle(ctx, q.x + q.w / 2, q.y + 30, 40, '#2f8f3a'); circle(ctx, q.x + q.w / 2 - 20, q.y + 44, 24, '#3fa34d'); circle(ctx, q.x + q.w / 2 + 22, q.y + 42, 24, '#3fa34d');
    label(ctx, 'Nhiệm vụ', q.x + q.w / 2, q.y + 100, 12);
    if (hints.quest) bubble(ctx, q.x + q.w / 2, q.y - 14, '❗', 0, true);
    // Xây dựng (xưởng mộc)
    var bd = b.build;
    ctx.fillStyle = '#d9a35b'; ctx.fillRect(bd.x + 10, bd.y + 40, bd.w - 20, bd.h - 46);
    ctx.beginPath(); ctx.moveTo(bd.x, bd.y + 44); ctx.lineTo(bd.x + bd.w / 2, bd.y + 6); ctx.lineTo(bd.x + bd.w, bd.y + 44); ctx.fillStyle = '#6b8e23'; ctx.fill();
    text(ctx, '🔨', bd.x + bd.w / 2, bd.y + 70, 28);
    label(ctx, 'Xây dựng', bd.x + bd.w / 2, bd.y + 104, 12);
  }

  /* ---------- NHÂN VẬT TỰ ĐỘNG ---------- */
  function drawPerson(ctx, x, y, shirt, hat, t) {
    var step = Math.sin(t * 8) * 3;
    ellipse(ctx, x, y + 16, 10, 3, 'rgba(0,0,0,.2)');
    ctx.strokeStyle = '#3a2a1a'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x - 3, y + 4); ctx.lineTo(x - 3 + step, y + 15); ctx.moveTo(x + 3, y + 4); ctx.lineTo(x + 3 - step, y + 15); ctx.stroke();
    rr(ctx, x - 7, y - 10, 14, 16, 5); ctx.fillStyle = shirt; ctx.fill();
    circle(ctx, x, y - 16, 6, '#f2c59a');
    if (hat === 'non') { ctx.beginPath(); ctx.moveTo(x - 12, y - 18); ctx.lineTo(x, y - 30); ctx.lineTo(x + 12, y - 18); ctx.fillStyle = '#f3e1a0'; ctx.fill(); }
    else if (hat === 'chef') { circle(ctx, x, y - 24, 6, '#fff'); ctx.fillStyle = '#fff'; ctx.fillRect(x - 5, y - 24, 10, 5); }
  }
  function drawAutos(ctx, s) {
    var fx = FIELD.x, fy = FIELD.y, fw = L.COLS * T, fh = L.ROWS * T;
    if (s.autos.buncho.owned) { // bù nhìn
      var bx = fx + fw + 14, by = fy + 30;
      ctx.fillStyle = '#7a4b25'; ctx.fillRect(bx - 2, by - 10, 4, 40); ctx.fillRect(bx - 16, by - 2, 32, 4);
      rr(ctx, bx - 9, by - 4, 18, 20, 4); ctx.fillStyle = '#c0392b'; ctx.fill();
      circle(ctx, bx, by - 14, 7, '#f3d27a');
      ctx.beginPath(); ctx.moveTo(bx - 12, by - 16); ctx.lineTo(bx, by - 28); ctx.lineTo(bx + 12, by - 16); ctx.fillStyle = '#d9b44a'; ctx.fill();
    }
    if (s.autos.voituoi.owned) {
      [[fx - 4, fy - 4], [fx + fw + 4, fy - 4], [fx - 4, fy + fh + 4], [fx + fw + 4, fy + fh + 4]].forEach(function (q) {
        circle(ctx, q[0], q[1], 6, '#9aa7b0'); circle(ctx, q[0], q[1], 3, '#4aa3df');
        if (L.autoOn(s, 'voituoi') && s.timers.water < 1.5) { ctx.strokeStyle = 'rgba(120,200,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], 20 + s.timers.water * 30, 0, Math.PI * 2); ctx.stroke(); }
      });
    }
    if (s.autos.cho.owned) { // chó nằm cạnh chuồng gà
      var dx = 590, dy = 180 + Math.sin(now) * 2;
      ellipse(ctx, dx, dy, 14, 8, '#b07a43'); circle(ctx, dx + 13, dy - 6, 7, '#b07a43'); ellipse(ctx, dx + 10, dy - 11, 3, 6, '#7a4b25', 0.4);
      circle(ctx, dx + 16, dy - 7, 1.4, '#111'); ctx.strokeStyle = '#b07a43'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(dx - 13, dy - 2); ctx.lineTo(dx - 20, dy - 10 + Math.sin(now * 10) * 3); ctx.stroke();
    }
    if (s.autos.lamthue.owned && s.autos.lamthue.on) { // người làm thuê đi dọc ruộng
      var per = (fw + fh) * 2, d = (now * 40) % per, px, py;
      if (d < fw) { px = fx + d; py = fy + fh + 18; } else if (d < fw + fh) { px = fx + fw + 18; py = fy + fh - (d - fw); } else if (d < fw * 2 + fh) { px = fx + fw - (d - fw - fh); py = fy - 18; } else { px = fx - 18; py = fy + (d - fw * 2 - fh); }
      drawPerson(ctx, px, py, '#2e86de', 'non', now);
    }
    if (s.autos.daubep.owned && s.autos.daubep.on) {
      drawPerson(ctx, 40 + ((now * 30) % 1040), 785, '#fff', 'chef', now);
    }
  }

  /* ---------- THỜI TIẾT & NGÀY ĐÊM ---------- */
  function drawSky(ctx, s, W, H) {
    var f = L.dayFrac(s), dark = 0;
    if (f > B.NIGHT_START) dark = Math.min(1, (f - B.NIGHT_START) / 0.06);
    else if (f < 0.06) dark = 1 - f / 0.06;
    if (f > B.NIGHT_START - 0.06 && f <= B.NIGHT_START) { ctx.fillStyle = 'rgba(255,120,40,' + 0.15 * (f - B.NIGHT_START + 0.06) / 0.06 + ')'; ctx.fillRect(0, 0, W, H); }
    if (dark > 0) { ctx.fillStyle = 'rgba(10,20,60,' + 0.45 * dark + ')'; ctx.fillRect(0, 0, W, H); }
    if (s.weather === 'han') { ctx.fillStyle = 'rgba(255,150,40,.12)'; ctx.fillRect(0, 0, W, H); }
    if (s.weather === 'mua' || s.weather === 'bao') {
      var n = s.weather === 'bao' ? 160 : 90;
      while (rain.length < n) rain.push({ x: Math.random() * W, y: Math.random() * H, v: 500 + Math.random() * 300 });
      rain.length = n;
      ctx.strokeStyle = 'rgba(200,220,255,.55)'; ctx.lineWidth = 1.5; ctx.beginPath();
      rain.forEach(function (d) {
        d.y += d.v / 60; d.x -= d.v / 300; if (d.y > H) { d.y = -10; d.x = Math.random() * (W + 100); }
        ctx.moveTo(d.x, d.y); ctx.lineTo(d.x - 4, d.y + 14);
      });
      ctx.stroke();
      if (s.weather === 'bao') { ctx.fillStyle = 'rgba(20,30,50,.25)'; ctx.fillRect(0, 0, W, H); if (Math.random() < 0.004) { ctx.fillStyle = 'rgba(255,255,255,.6)'; ctx.fillRect(0, 0, W, H); } }
    }
  }

  /* ---------- VẼ TOÀN BỘ ---------- */
  R.draw = function (ctx, s, W, H, dt, ui) {
    now += dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.scale(R.cam.z, R.cam.z);
    ctx.translate(-R.cam.x, -R.cam.y);
    drawGround(ctx, s);
    drawBuildings(ctx, s, ui.hints || {});
    var nextPlot = L.openCount(s) < B.MAX_PLOTS ? L.PLOT_ORDER[L.openCount(s)] : -1;
    for (var i = 0; i < s.plots.length; i++) drawPlot(ctx, s, i, nextPlot);
    if (ui.hover != null && s.plots[ui.hover] && s.plots[ui.hover].open) {
      var hr = R.plotRect(ui.hover); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 3; rr(ctx, hr.x + 2, hr.y + 2, T - 4, T - 4, 8); ctx.stroke();
    }
    NT.ANIMALS.forEach(function (a, k) { drawPen(ctx, s, a, k); });
    NT.MACHINES.forEach(function (m, k) { drawMachine(ctx, s, m, k); });
    drawAutos(ctx, s);
    // chữ nổi
    for (var f = floats.length - 1; f >= 0; f--) {
      var fl = floats[f]; fl.t += dt;
      if (fl.t > 1.2) { floats.splice(f, 1); continue; }
      ctx.globalAlpha = 1 - fl.t / 1.2;
      ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(0,0,0,.5)';
      ctx.font = '800 16px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.strokeText(fl.text, fl.x, fl.y - fl.t * 40);
      text(ctx, fl.text, fl.x, fl.y - fl.t * 40, 16, fl.color, 'center', 800);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    drawSky(ctx, s, W, H);
  };

  /* Tìm vật thể tại toạ độ thế giới */
  R.hit = function (s, wx, wy) {
    var fx = wx - FIELD.x, fy = wy - FIELD.y;
    if (fx >= 0 && fy >= 0 && fx < L.COLS * T && fy < L.ROWS * T) return { type: 'plot', i: Math.floor(fy / T) * L.COLS + Math.floor(fx / T) };
    function inR(r) { return wx >= r.x && wy >= r.y - 10 && wx <= r.x + r.w && wy <= r.y + r.h; }
    for (var k = 0; k < NT.ANIMALS.length; k++) if (inR(R.penRect(k))) return { type: 'pen', id: NT.ANIMALS[k].id };
    for (var m = 0; m < NT.MACHINES.length; m++) if (inR(R.machineRect(m))) return { type: 'machine', id: NT.MACHINES[m].id };
    for (var b in R.BUILDINGS) if (inR(R.BUILDINGS[b])) return { type: 'building', id: b };
    return null;
  };
  R.plotCenter = function (i) { var r = R.plotRect(i); return { x: r.x + T / 2, y: r.y + T / 2 }; };
})();
