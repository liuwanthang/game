/* =====================================================================
   BỘ ICON 3D — vẽ bằng Canvas 2D lúc mở game (không dùng ảnh có sẵn)
   ---------------------------------------------------------------------
   Mỗi icon vẽ trong khung 100×100, có ánh sáng từ trên-trái, bóng đổ,
   viền tối và điểm bóng loáng để trông như khối 3D.
   Dùng:
     NT.icons.html('cachua')      → thẻ <img> cho giao diện HTML
     NT.icons.canvas('cachua')    → canvas để vẽ lên bản đồ
     NT.icons.has('cachua')
   Khoá icon: id nông sản / sản phẩm (xem data.js), 'a_<con vật>',
   'v_<dân làng>', 'm_<máy>', 'au_<tự động>', và icon giao diện
   (coin, star, heart, crate, clipboard, scroll, hammer, market, house,
    sound, mute, lock, check, alert, bug, s0..s3 mùa, w_<thời tiết>, moon…)
   ===================================================================== */
(function () {
  var I = NT.icons = {};
  var SZ = 112, c = null;
  var cache = {}, urls = {}, D = {};
  var PI2 = Math.PI * 2;

  /* ---------- CÔNG CỤ VẼ ---------- */
  var shCache = {};
  function shade(col, a) {
    var k = col + a; if (shCache[k]) return shCache[k];
    var n = parseInt(col.slice(1), 16), r = n >> 16, g = n >> 8 & 255, b = n & 255;
    if (a < 0) { r *= 1 + a; g *= 1 + a; b *= 1 + a; } else { r += (255 - r) * a; g += (255 - g) * a; b += (255 - b) * a; }
    return (shCache[k] = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')');
  }
  function lin(x0, y0, x1, y1, a, b, m) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, a); if (m) g.addColorStop(0.5, m); g.addColorStop(1, b); return g; }
  function fillPath(build, fill, stroke, lw) {
    c.beginPath(); build();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 2; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); }
  }
  function E(x, y, rx, ry, rot) { c.ellipse(x, y, rx, ry, rot || 0, 0, PI2); }
  function RR(x, y, w, h, r) { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  /* bóng mềm dưới vật */
  function ground(x, y, rx, ry) {
    c.save(); c.translate(x, y); c.scale(1, (ry || rx * 0.22) / rx);
    var g = c.createRadialGradient(0, 0, 0, 0, 0, rx); g.addColorStop(0, 'rgba(40,25,10,.35)'); g.addColorStop(1, 'rgba(40,25,10,0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, rx, 0, PI2); c.fill(); c.restore();
  }
  /* điểm bóng loáng */
  function shine(x, y, rx, ry, rot, a) { c.save(); c.globalAlpha = a || 0.75; fillPath(function () { E(x, y, rx, ry, rot || -0.5); }, '#ffffff'); c.restore(); }
  /* khối cầu / bầu dục có ánh sáng */
  function ball(x, y, rx, ry, col, rot, opt) {
    ry = ry || rx; opt = opt || {};
    c.save(); c.translate(x, y); c.rotate(rot || 0);
    var r = Math.max(rx, ry), g = c.createRadialGradient(-rx * 0.35, -ry * 0.42, r * 0.05, 0, 0, r * 1.08);
    g.addColorStop(0, shade(col, 0.55)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.45));
    fillPath(function () { E(0, 0, rx, ry); }, g, opt.noLine ? null : shade(col, -0.55), opt.lw || 1.6);
    if (!opt.noShine) shine(-rx * 0.38, -ry * 0.45, rx * 0.24, ry * 0.15, -0.5, opt.shine);
    c.restore();
  }
  /* lá cây có gân */
  function leaf(x, y, len, wid, ang, col) {
    c.save(); c.translate(x, y); c.rotate(ang);
    fillPath(function () { c.moveTo(0, 0); c.quadraticCurveTo(len * 0.5, -wid, len, 0); c.quadraticCurveTo(len * 0.5, wid, 0, 0); }, lin(0, -wid, 0, wid, shade(col, 0.35), shade(col, -0.3)), shade(col, -0.5), 1.3);
    fillPath(function () { c.moveTo(2, 0); c.lineTo(len * 0.85, 0); }, null, shade(col, 0.45), 1.2);
    c.restore();
  }
  /* hộp bo góc có độ dày (vật liệu nhựa/gỗ bóng) */
  function rbox(x, y, w, h, r, col, opt) {
    opt = opt || {};
    fillPath(function () { RR(x, y, w, h, r); }, lin(0, y, 0, y + h, shade(col, 0.35), shade(col, -0.35), col), shade(col, -0.55), opt.lw || 1.8);
    if (!opt.noShine) { c.save(); c.globalAlpha = 0.45; fillPath(function () { RR(x + 3, y + 2.5, w - 6, Math.min(h * 0.28, 10), Math.min(r, 5)); }, '#ffffff'); c.restore(); }
  }
  /* mắt bóng dễ thương */
  function eye(x, y, r, look) {
    fillPath(function () { E(x, y, r * 0.8, r); }, '#2a1a10');
    fillPath(function () { E(x + r * 0.25 + (look || 0), y - r * 0.35, r * 0.32, r * 0.32); }, '#ffffff');
    fillPath(function () { E(x - r * 0.25, y + r * 0.4, r * 0.14, r * 0.14); }, 'rgba(255,255,255,.8)');
  }
  function blush(x, y, r) { c.save(); c.globalAlpha = 0.45; fillPath(function () { E(x, y, r, r * 0.6); }, '#ff7a8a'); c.restore(); }
  function smile(x, y, w, col, open) {
    if (open) { fillPath(function () { c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 1.3, x + w, y); c.closePath(); }, '#7a2a22', col || '#4a2414', 1.4); fillPath(function () { E(x, y + w * 0.45, w * 0.45, w * 0.22); }, '#ff8a8a'); }
    else fillPath(function () { c.moveTo(x - w, y); c.quadraticCurveTo(x, y + w * 0.9, x + w, y); }, null, col || '#4a2414', 2.2);
  }
  /* khối isometric nhỏ (dùng cho nhà, máy, thùng) */
  function iso(ox, oy, s) { return function (x, y, z) { return [ox + (x - y) * 0.866 * s, oy + (x + y) * 0.5 * s - z * s]; }; }
  function isoBox(P, x, y, w, d, h, col) {
    var A = P(x, y, h), B = P(x + w, y, h), C = P(x + w, y + d, h), Dd = P(x, y + d, h), B0 = P(x + w, y, 0), C0 = P(x + w, y + d, 0), D0 = P(x, y + d, 0);
    var st = shade(col, -0.6);
    fillPath(function () { c.moveTo(Dd[0], Dd[1]); c.lineTo(C[0], C[1]); c.lineTo(C0[0], C0[1]); c.lineTo(D0[0], D0[1]); c.closePath(); }, lin(0, Dd[1], 0, D0[1], shade(col, 0.05), shade(col, -0.2)), st, 1.4);
    fillPath(function () { c.moveTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.lineTo(C0[0], C0[1]); c.lineTo(B0[0], B0[1]); c.closePath(); }, lin(0, B[1], 0, B0[1], shade(col, -0.25), shade(col, -0.42)), st, 1.4);
    fillPath(function () { c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.lineTo(C[0], C[1]); c.lineTo(Dd[0], Dd[1]); c.closePath(); }, shade(col, 0.2), st, 1.4);
  }
  function isoRoof(P, x, y, w, d, h, rh, col, wall) {
    var ym = y + d / 2, o = 3, x0 = x - o, x1 = x + w + o, y1 = y + d + o, st = shade(col, -0.6);
    var q = function (pts, f) { fillPath(function () { c.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); }, f, st, 1.4); };
    q([P(x0, y - o, h - 1), P(x1, y - o, h - 1), P(x1, ym, h + rh), P(x0, ym, h + rh)], shade(col, -0.35));
    q([P(x + w, y, h), P(x + w, ym, h + rh), P(x + w, y + d, h)], shade(wall, -0.3));
    q([P(x0, ym, h + rh), P(x1, ym, h + rh), P(x1, y1, h - 1), P(x0, y1, h - 1)], lin(0, P(x0, ym, h + rh)[1], 0, P(x0, y1, h)[1], shade(col, 0.25), shade(col, -0.15)));
  }
  /* vẽ icon khác thu nhỏ ở (x,y) */
  function sub(key, x, y, s) { if (!D[key]) return; c.save(); c.translate(x, y); c.scale(s, s); c.translate(-50, -50); D[key](); c.restore(); }

  /* ---------- HỘP ĐỰNG DÙNG CHUNG ---------- */
  function jar(content, lid, labelKey) {
    ground(50, 90, 30);
    fillPath(function () { RR(27, 34, 46, 54, 12); }, lin(27, 0, 73, 0, shade(content, 0.2), shade(content, -0.35), content), shade(content, -0.6), 2);
    shine(36, 50, 4, 12, 0.1, 0.55);
    fillPath(function () { RR(31, 50, 38, 24, 5); }, '#fff6df', '#c9a66b', 1.4);
    if (labelKey) sub(labelKey, 50, 62, 0.2);
    rbox(25, 22, 50, 15, 5, lid);
    // khăn ca rô trên nắp
    c.save(); c.globalAlpha = 0.35; for (var i = 0; i < 5; i++) fillPath(function () { c.rect(27 + i * 10, 23, 5, 13); }, '#ffffff'); c.restore();
  }
  function bottle(liquid, cap, labelKey) {
    ground(50, 91, 24);
    fillPath(function () { c.moveTo(42, 12); c.lineTo(58, 12); c.lineTo(58, 28); c.quadraticCurveTo(70, 34, 70, 46); c.lineTo(70, 82); c.quadraticCurveTo(70, 90, 62, 90); c.lineTo(38, 90); c.quadraticCurveTo(30, 90, 30, 82); c.lineTo(30, 46); c.quadraticCurveTo(30, 34, 42, 28); c.closePath(); },
      lin(30, 0, 70, 0, shade(liquid, 0.3), shade(liquid, -0.35), liquid), shade(liquid, -0.6), 2);
    shine(38, 58, 3.5, 16, 0, 0.6);
    rbox(40, 6, 20, 10, 3, cap);
    if (labelKey) { fillPath(function () { RR(33, 52, 34, 26, 5); }, '#fff6df', '#c9a66b', 1.3); sub(labelKey, 50, 65, 0.22); }
  }
  function glassCup(liquid, topping) {
    ground(50, 91, 26);
    fillPath(function () { c.moveTo(26, 28); c.lineTo(74, 28); c.lineTo(66, 88); c.lineTo(34, 88); c.closePath(); }, 'rgba(220,240,255,.55)', '#7aa3bf', 2);
    fillPath(function () { c.moveTo(29, 40); c.lineTo(71, 40); c.lineTo(65.5, 85); c.lineTo(34.5, 85); c.closePath(); }, lin(29, 0, 71, 0, shade(liquid, 0.25), shade(liquid, -0.3), liquid));
    fillPath(function () { E(50, 40, 21, 4); }, shade(liquid, 0.35));
    shine(34, 58, 2.5, 14, 0.1, 0.6);
    if (topping) topping();
    fillPath(function () { c.moveTo(56, 10); c.lineTo(52, 44); }, null, '#ff5a7a', 4.5);
    fillPath(function () { c.moveTo(56, 10); c.lineTo(52, 44); }, null, '#ffffff', 1.4);
  }
  function sack(col, filling) {
    ground(50, 90, 32);
    fillPath(function () { c.moveTo(30, 30); c.quadraticCurveTo(18, 60, 24, 84); c.quadraticCurveTo(50, 94, 76, 84); c.quadraticCurveTo(82, 60, 70, 30); c.closePath(); }, lin(20, 0, 80, 0, shade(col, 0.3), shade(col, -0.35), col), shade(col, -0.6), 2);
    fillPath(function () { c.moveTo(30, 30); c.quadraticCurveTo(40, 18, 34, 12); c.lineTo(66, 12); c.quadraticCurveTo(60, 18, 70, 30); c.closePath(); }, shade(col, -0.1), shade(col, -0.6), 2);
    fillPath(function () { E(50, 30, 21, 5); }, filling, shade(filling, -0.5), 1.4);
    for (var i = 0; i < 7; i++) ball(36 + i * 4.5, 27 + (i % 2) * 2, 3, 2.4, filling, 0, { noShine: true, lw: 0.8 });
    rbox(28, 28, 44, 6, 3, '#8a5a2b', { noShine: true });
    shine(34, 56, 4, 12, 0.2, 0.35);
  }

  /* ---------- NÔNG SẢN ---------- */
  function grainBundle(col, ear) {
    ground(50, 90, 26);
    for (var i = -3; i <= 3; i++) {
      var tx = 50 + i * 6, ty = 22 + Math.abs(i) * 3;
      fillPath(function () { c.moveTo(50 + i * 1.5, 86); c.quadraticCurveTo(50 + i * 3, 50, tx, ty); }, null, shade(col, -0.25), 2.4);
      for (var k = 0; k < 4; k++) { ball(tx - 2.5, ty + 4 + k * 5, 2.6, 4, ear, -0.5, { noShine: true, lw: 0.8 }); ball(tx + 2.5, ty + 4 + k * 5, 2.6, 4, ear, 0.5, { noShine: true, lw: 0.8 }); }
      ball(tx, ty, 2.6, 4.2, ear, 0, { noShine: true, lw: 0.8 });
    }
    rbox(38, 60, 24, 8, 4, '#c0392b');
  }
  D.lua = function () { grainBundle('#c9a13a', '#f2cf4a'); };
  D.luami = function () { grainBundle('#b07a2a', '#e0a843'); };
  D.co = function () { ground(50, 88, 30); for (var i = 0; i < 9; i++) leaf(50 + (i - 4) * 3, 86, 48 + (i % 3) * 8, 5, -Math.PI / 2 + (i - 4) * 0.16, i % 2 ? '#3f9b3a' : '#5cc24a'); };
  D.ngo = function () {
    ground(50, 90, 24);
    leaf(48, 86, 50, 9, -1.9, '#4caf50');
    ball(52, 46, 15, 32, '#f5c518', 0.25);
    c.save(); c.translate(52, 46); c.rotate(0.25);
    for (var r = -4; r <= 4; r++) for (var q = -1; q <= 1; q++) { var w = Math.sqrt(1 - (r / 5) * (r / 5)); fillPath(function () { E(q * 7 * w, r * 6.2, 3, 2.6); }, 'rgba(255,240,150,.55)'); }
    c.restore();
    leaf(54, 86, 52, 10, -1.35, '#5cc24a'); leaf(50, 86, 36, 8, -1.7, '#3f9b3a');
  };
  D.carot = function () {
    ground(50, 91, 18);
    leaf(52, 30, 26, 6, -1.9, '#3f9b3a'); leaf(52, 30, 30, 6, -1.4, '#5cc24a'); leaf(52, 30, 24, 6, -1.0, '#4caf50');
    fillPath(function () { c.moveTo(36, 30); c.quadraticCurveTo(52, 22, 66, 30); c.quadraticCurveTo(62, 60, 50, 92); c.quadraticCurveTo(40, 60, 36, 30); c.closePath(); }, lin(36, 0, 66, 0, '#ffb05a', '#c8530c', '#f07f1f'), '#8a3a06', 2);
    for (var i = 0; i < 5; i++) fillPath(function () { c.moveTo(42 + i * 0.8, 40 + i * 9); c.lineTo(50 + i * 0.4, 41 + i * 9); }, null, 'rgba(120,40,0,.45)', 1.5);
    shine(44, 40, 3, 9, 0.2, 0.5);
  };
  D.khoai = function () { ground(50, 86, 34); ball(50, 62, 36, 17, '#a2466b', -0.25); for (var i = 0; i < 5; i++) fillPath(function () { E(34 + i * 8, 58 + (i % 2) * 8, 1.4, 1); }, '#5a1a33'); leaf(78, 46, 16, 5, -1.2, '#4caf50'); };
  D.cai = function () {
    ground(50, 90, 30);
    for (var i = -2; i <= 2; i++) { c.save(); c.translate(50, 86); c.rotate(i * 0.3);
      fillPath(function () { c.moveTo(-4, 0); c.lineTo(-3, -30); c.lineTo(3, -30); c.lineTo(4, 0); c.closePath(); }, '#eef7e0', '#9bbf7a', 1.2);
      ball(0, -48, 15, 22, i % 2 ? '#5cc24a' : '#45a83a', 0, { shine: 0.4 }); c.restore(); }
  };
  D.cachua = function () {
    ground(50, 90, 30); ball(50, 58, 32, 28, '#e63b2e');
    for (var i = 0; i < 5; i++) leaf(50, 32, 15, 4.5, -Math.PI / 2 + (i - 2) * 0.75 + Math.PI, '#3f9b3a');
    fillPath(function () { c.moveTo(50, 32); c.lineTo(52, 20); }, null, '#3f7a2a', 3.5);
  };
  D.mia = function () {
    ground(50, 90, 26);
    [[34, '#7b4b8f'], [50, '#8c5aa0'], [66, '#6a3d7e']].forEach(function (cn, i) {
      var x = cn[0], top = 12 + i * 6;
      fillPath(function () { RR(x - 6, top, 12, 86 - top, 5); }, lin(x - 6, 0, x + 6, 0, shade(cn[1], 0.35), shade(cn[1], -0.35)), shade(cn[1], -0.6), 1.5);
      for (var k = top + 18; k < 84; k += 18) fillPath(function () { E(x, k, 6.5, 2); }, shade(cn[1], 0.4), shade(cn[1], -0.5), 1);
    });
    leaf(50, 18, 26, 5, -0.6, '#5cc24a'); leaf(34, 14, 24, 5, -2.4, '#4caf50');
  };
  D.bido = function () {
    ground(50, 90, 36);
    ball(30, 60, 18, 25, '#e0751a', 0, { noShine: true }); ball(70, 60, 18, 25, '#e0751a', 0, { noShine: true });
    ball(50, 60, 22, 28, '#f08a24');
    fillPath(function () { c.moveTo(50, 33); c.quadraticCurveTo(52, 22, 60, 18); }, null, '#5a7a2a', 5);
    leaf(54, 30, 18, 6, -0.3, '#4caf50');
  };
  D.dau = function () {
    ground(50, 90, 26);
    fillPath(function () { c.moveTo(50, 92); c.bezierCurveTo(22, 70, 18, 34, 36, 30); c.quadraticCurveTo(50, 26, 64, 30); c.bezierCurveTo(82, 34, 78, 70, 50, 92); c.closePath(); },
      (function () { var g = c.createRadialGradient(40, 42, 2, 50, 55, 42); g.addColorStop(0, '#ff8a96'); g.addColorStop(0.5, '#e8304a'); g.addColorStop(1, '#8a1022'); return g; })(), '#6a0a18', 2);
    for (var i = 0; i < 14; i++) fillPath(function () { E(34 + (i * 7) % 32, 42 + Math.floor(i / 5) * 12 + (i % 2) * 3, 1.4, 2.2); }, '#ffe27a');
    shine(40, 42, 5, 8, -0.4, 0.55);
    for (var k = 0; k < 5; k++) leaf(50, 30, 16, 5, -Math.PI / 2 + (k - 2) * 0.7 + Math.PI, '#3f9b3a');
  };
  D.huongduong = function () {
    ground(50, 92, 22);
    fillPath(function () { c.moveTo(50, 92); c.lineTo(50, 60); }, null, '#3f7a2a', 4); leaf(50, 80, 18, 6, -0.4, '#4caf50');
    for (var i = 0; i < 16; i++) { c.save(); c.translate(50, 42); c.rotate(i / 16 * PI2); fillPath(function () { E(0, -24, 6, 13); }, lin(0, -36, 0, -12, '#ffe066', '#e8a10a'), '#b07a06', 1); c.restore(); }
    ball(50, 42, 15, 15, '#6b3e1d', 0, { shine: 0.3 });
    for (var k = 0; k < 12; k++) fillPath(function () { E(50 + Math.cos(k * 2.4) * (k % 3 + 3) * 2.5, 42 + Math.sin(k * 2.4) * (k % 3 + 3) * 2.5, 1.3, 1.3); }, '#3a1e0c');
  };
  D.cam = function () { ground(50, 90, 30); ball(50, 58, 31, 30, '#ff9a1f'); for (var i = 0; i < 18; i++) fillPath(function () { E(36 + (i * 11) % 30, 48 + (i * 7) % 26, 0.9, 0.9); }, 'rgba(160,70,0,.35)'); fillPath(function () { c.moveTo(50, 29); c.lineTo(52, 22); }, null, '#5a3a1e', 3); leaf(52, 24, 22, 7, -0.5, '#3f9b3a'); };
  D.bong = function () {
    ground(50, 90, 26);
    fillPath(function () { c.moveTo(50, 90); c.lineTo(50, 66); }, null, '#7a4b25', 4);
    for (var i = 0; i < 5; i++) leaf(50, 66, 14, 5, i / 5 * PI2 + 0.3, '#8a5a2b');
    [[36, 50], [64, 50], [50, 34], [42, 64], [58, 64], [50, 52]].forEach(function (p) { ball(p[0], p[1], 15, 14, '#ffffff', 0, { shine: 0.9 }); });
  };
  D.duahau = function () {
    ground(50, 86, 38);
    fillPath(function () { c.moveTo(12, 46); c.lineTo(88, 46); c.arc(50, 46, 38, 0, Math.PI); c.closePath(); }, lin(0, 46, 0, 84, '#2f8f3a', '#1c5e26'), '#103d18', 2);
    fillPath(function () { c.moveTo(16, 46); c.lineTo(84, 46); c.arc(50, 46, 34, 0, Math.PI); c.closePath(); }, '#eaffd8');
    fillPath(function () { c.moveTo(19, 46); c.lineTo(81, 46); c.arc(50, 46, 31, 0, Math.PI); c.closePath(); }, lin(0, 46, 0, 78, '#ff6b6b', '#d62f3a'));
    fillPath(function () { E(50, 46, 31, 5); }, '#ff8a8a');
    [[34, 54], [46, 60], [58, 56], [66, 52], [42, 68], [56, 68]].forEach(function (p) { fillPath(function () { E(p[0], p[1], 1.8, 3, 0.3); }, '#2a1010'); });
    shine(30, 50, 6, 2, 0, 0.5);
  };
  D.ot = function () {
    ground(50, 88, 26);
    fillPath(function () { c.moveTo(34, 26); c.bezierCurveTo(30, 50, 46, 80, 78, 86); c.bezierCurveTo(56, 70, 48, 46, 50, 26); c.closePath(); }, lin(30, 0, 70, 0, '#ff6a5a', '#9a0e0e', '#d61f1f'), '#6a0808', 2);
    shine(40, 42, 2.5, 10, -0.3, 0.55);
    fillPath(function () { RR(32, 18, 20, 10, 4); }, '#3f9b3a', '#24601f', 1.5);
    fillPath(function () { c.moveTo(42, 18); c.quadraticCurveTo(42, 8, 52, 6); }, null, '#3f7a2a', 3.5);
  };
  D.xoai = function () { ground(50, 90, 30); ball(50, 58, 32, 25, '#ffc531', 0.5); c.save(); c.globalAlpha = 0.5; fillPath(function () { E(64, 48, 12, 9, 0.5); }, '#ff6a3a'); c.restore(); shine(38, 46, 7, 4, -0.5, 0.6); fillPath(function () { c.moveTo(70, 38); c.lineTo(76, 30); }, null, '#5a3a1e', 3); leaf(76, 30, 20, 6, -0.3, '#3f9b3a'); };
  D.vai = function () {
    ground(50, 90, 30);
    fillPath(function () { c.moveTo(50, 20); c.lineTo(36, 46); c.moveTo(50, 20); c.lineTo(64, 44); c.moveTo(50, 20); c.lineTo(50, 50); }, null, '#7a4b25', 2.5);
    [[36, 58], [64, 56], [50, 70]].forEach(function (p) { ball(p[0], p[1], 15, 15, '#c9284a'); for (var i = 0; i < 9; i++) fillPath(function () { E(p[0] - 8 + (i % 3) * 8, p[1] - 8 + Math.floor(i / 3) * 8, 1.4, 1.4); }, 'rgba(90,0,20,.5)'); });
    leaf(50, 20, 22, 7, -0.4, '#3f9b3a');
  };

  /* ---------- SẢN PHẨM ---------- */
  D.camga = function () { sack('#c9a36b', '#e8c060'); };
  D.thucan = function () { sack('#6aa84f', '#d9c35a'); };
  D.trung = function () { ground(50, 90, 30); ball(62, 66, 17, 21, '#f2e6d2', 0.3); ball(42, 56, 21, 27, '#fff8ea', -0.15); };
  D.trungvit = function () { ground(50, 90, 30); ball(62, 66, 17, 21, '#bfe3d8', 0.3); ball(42, 56, 21, 27, '#d8f1ea', -0.15); };
  D.suabo = function () {
    bottle('#fbfbf6', '#2e86de');
    fillPath(function () { RR(33, 52, 34, 26, 5); }, '#ffffff', '#9bb7d6', 1.3);
    fillPath(function () { E(42, 62, 5, 4); E(56, 68, 4, 3); }, '#222'); fillPath(function () { E(50, 72, 6, 3); }, '#f2b8b0');
  };
  D.suade = function () {
    ground(50, 90, 30);
    fillPath(function () { c.moveTo(36, 24); c.lineTo(64, 24); c.lineTo(60, 34); c.quadraticCurveTo(80, 50, 72, 80); c.quadraticCurveTo(50, 94, 28, 80); c.quadraticCurveTo(20, 50, 40, 34); c.closePath(); }, lin(24, 0, 76, 0, '#e8d5b8', '#a07a50', '#cdb79b'), '#6b5030', 2);
    fillPath(function () { E(50, 24, 14, 4); }, '#fbfbf6', '#6b5030', 1.5);
    shine(36, 54, 4, 12, 0.2, 0.45);
    fillPath(function () { c.moveTo(29, 58); c.quadraticCurveTo(50, 64, 71, 58); }, null, '#8a6a40', 3);
  };
  D.matong = function () {
    jar('#f0a818', '#8a5a2b');
    fillPath(function () { c.moveTo(60, 36); c.quadraticCurveTo(62, 44, 60, 48); c.quadraticCurveTo(58, 44, 60, 36); }, '#ffc94a', '#b07a06', 1);
    sub('a_ong', 50, 62, 0.22);
  };
  D.longcuu = function () { ground(50, 88, 34); [[30, 60], [70, 60], [50, 46], [38, 40], [62, 40], [50, 66]].forEach(function (p) { ball(p[0], p[1], 17, 15, '#fbfbf6', 0, { shine: 0.9 }); }); for (var i = 0; i < 6; i++) fillPath(function () { c.arc(36 + i * 6, 52 + (i % 2) * 6, 4, 0, Math.PI); }, null, 'rgba(160,150,140,.6)', 1.2); };
  D.banhmi = function () {
    ground(50, 84, 40);
    ball(50, 60, 40, 15, '#d9963a', -0.35);
    c.save(); c.translate(50, 60); c.rotate(-0.35);
    for (var i = -2; i <= 2; i++) fillPath(function () { c.moveTo(i * 13 - 5, -5); c.quadraticCurveTo(i * 13, -9, i * 13 + 6, -4); }, null, '#fff1c8', 3);
    c.restore();
  };
  D.banhngo = function () { ground(50, 86, 36); ball(50, 66, 36, 13, '#d9a030', 0, { noShine: true }); ball(50, 58, 34, 14, '#f5c84a'); fillPath(function () { c.moveTo(30, 58); c.lineTo(70, 58); c.moveTo(50, 48); c.lineTo(50, 68); }, null, '#c8901a', 2); fillPath(function () { E(62, 52, 6, 3); }, '#fff3a0'); };
  D.banhbi = function () {
    ground(50, 86, 40);
    fillPath(function () { E(50, 64, 40, 16); }, lin(0, 48, 0, 82, '#f3e1c0', '#b08a5a'), '#6a4a22', 2);
    fillPath(function () { E(50, 58, 36, 13); }, '#f08a24', '#8a4a10', 1.6);
    for (var i = -2; i <= 2; i++) { fillPath(function () { c.moveTo(50 + i * 12 - 10, 47 + Math.abs(i) * 1); c.lineTo(50 + i * 12 + 10, 69 - Math.abs(i) * 1); }, null, '#e8b46a', 3.5); fillPath(function () { c.moveTo(50 + i * 12 + 10, 47); c.lineTo(50 + i * 12 - 10, 69); }, null, '#e8b46a', 3.5); }
    fillPath(function () { E(50, 58, 36, 13); }, null, '#d99a50', 4);
  };
  D.bo = function () { ground(50, 86, 38); fillPath(function () { E(50, 72, 40, 12); }, lin(0, 62, 0, 84, '#ffffff', '#b9c6d6'), '#7a8a9a', 2); var P = iso(50, 60, 1); isoBox(P, -14, -14, 28, 28, 18, '#ffe27a'); };
  D.phomai = function () {
    ground(50, 86, 38);
    fillPath(function () { c.moveTo(16, 50); c.lineTo(64, 28); c.lineTo(84, 40); c.lineTo(84, 58); c.lineTo(16, 70); c.closePath(); }, lin(0, 30, 0, 70, '#ffd84a', '#e0a818'), '#9a6a06', 2);
    fillPath(function () { c.moveTo(16, 50); c.lineTo(64, 28); c.lineTo(84, 40); c.lineTo(36, 62); c.closePath(); }, '#ffe680', '#9a6a06', 1.5);
    [[30, 64, 4], [52, 60, 5], [70, 56, 3], [46, 44, 3], [62, 38, 2.5]].forEach(function (h) { fillPath(function () { E(h[0], h[1], h[2], h[2] * 0.7); }, '#d99a10'); });
  };
  D.suachua = function () {
    ground(50, 90, 26);
    fillPath(function () { c.moveTo(28, 32); c.lineTo(72, 32); c.lineTo(66, 88); c.lineTo(34, 88); c.closePath(); }, lin(28, 0, 72, 0, '#ffffff', '#c9d3dd', '#f2f5f8'), '#7a8a9a', 2);
    fillPath(function () { RR(31, 48, 38, 22, 5); }, '#ffc1d6', '#d97a9a', 1.2); sub('a_de', 50, 59, 0.18);
    fillPath(function () { E(50, 31, 24, 6); }, '#ff7aa8', '#b0406a', 1.8);
  };
  D.duong = function () { sack('#f4f4f0', '#ffffff'); var P = iso(70, 82, 1); isoBox(P, -6, -6, 12, 12, 12, '#ffffff'); isoBox(iso(82, 80, 1), -5, -5, 10, 10, 10, '#ffffff'); };
  D.keomat = function () {
    ground(50, 88, 36);
    [[34, 62, -0.4, '#f0a818'], [64, 50, 0.3, '#ffcc4a']].forEach(function (k) {
      c.save(); c.translate(k[0], k[1]); c.rotate(k[2]);
      fillPath(function () { c.moveTo(-14, 0); c.lineTo(-26, -9); c.lineTo(-26, 9); c.closePath(); c.moveTo(14, 0); c.lineTo(26, -9); c.lineTo(26, 9); c.closePath(); }, '#ff7aa8', '#b0406a', 1.4);
      ball(0, 0, 15, 12, k[3]); c.restore();
    });
  };
  D.mutdau = function () { jar('#c8102e', '#e8304a', 'dau'); };
  D.mutcam = function () { jar('#f07a10', '#ff9a1f', 'cam'); };
  D.tuongot = function () { bottle('#c81e1e', '#2a2a2a', 'ot'); };
  D.nuoccam = function () { bottle('#ffa020', '#3f9b3a', 'cam'); };
  D.nuocduahau = function () { glassCup('#ff5a6a', function () { sub('duahau', 70, 30, 0.35); }); };
  D.sinhtoxoai = function () { glassCup('#ffc531', function () { ball(50, 26, 20, 8, '#fff3c4', 0, { shine: 0.4 }); sub('xoai', 32, 26, 0.3); }); };
  D.len = function () {
    ground(50, 88, 30); ball(50, 56, 32, 32, '#a66bd9');
    c.save(); c.beginPath(); E(50, 56, 31, 31); c.clip();
    for (var i = -5; i <= 5; i++) fillPath(function () { c.moveTo(18, 56 + i * 7 - 14); c.quadraticCurveTo(50, 56 + i * 7 + 8, 82, 56 + i * 7 - 14); }, null, 'rgba(70,30,120,.45)', 2);
    c.restore(); shine(38, 40, 8, 5, -0.5, 0.5);
    fillPath(function () { c.moveTo(78, 70); c.quadraticCurveTo(92, 84, 80, 92); }, null, '#a66bd9', 3);
  };
  D.khanlen = function () {
    ground(50, 90, 34);
    fillPath(function () { c.moveTo(20, 30); c.quadraticCurveTo(50, 16, 80, 30); c.lineTo(76, 44); c.quadraticCurveTo(50, 32, 24, 44); c.closePath(); }, '#d83a3a', '#7a1010', 2);
    fillPath(function () { c.moveTo(56, 36); c.lineTo(70, 36); c.lineTo(66, 86); c.lineTo(52, 86); c.closePath(); }, lin(52, 0, 70, 0, '#f05a5a', '#a81e1e'), '#7a1010', 2);
    for (var i = 0; i < 4; i++) fillPath(function () { c.moveTo(56 - i * 0.5, 46 + i * 10); c.lineTo(69 - i * 0.6, 46 + i * 10); }, null, '#ffffff', 3);
    for (var k = 0; k < 5; k++) fillPath(function () { c.moveTo(53 + k * 3, 86); c.lineTo(53 + k * 3, 94); }, null, '#d83a3a', 2);
  };
  D.aobong = function () {
    ground(50, 90, 36);
    fillPath(function () { c.moveTo(36, 20); c.quadraticCurveTo(50, 30, 64, 20); c.lineTo(86, 30); c.lineTo(80, 48); c.lineTo(70, 44); c.lineTo(70, 88); c.lineTo(30, 88); c.lineTo(30, 44); c.lineTo(20, 48); c.lineTo(14, 30); c.closePath(); }, lin(14, 0, 86, 0, '#9fd3ff', '#3a8fd6', '#6ab8f2'), '#1d5fa8', 2);
    fillPath(function () { c.moveTo(40, 22); c.quadraticCurveTo(50, 32, 60, 22); }, null, '#ffffff', 3);
    for (var i = 0; i < 3; i++) fillPath(function () { E(50, 44 + i * 13, 2.2, 2.2); }, '#ffffff');
    shine(38, 50, 4, 14, 0.1, 0.35);
  };
  D.banhkem = function () {
    ground(50, 90, 38);
    fillPath(function () { E(50, 80, 38, 9); }, '#e8eef4', '#9aa7b0', 1.6);
    rbox(18, 52, 64, 28, 10, '#ffb3cd'); rbox(26, 32, 48, 22, 9, '#fff0f5');
    for (var i = 0; i < 6; i++) fillPath(function () { E(22 + i * 11, 54, 5, 4); }, '#ffffff');
    for (var k = 0; k < 4; k++) fillPath(function () { E(30 + k * 13, 34, 4.5, 3.5); }, '#ffb3cd');
    ball(50, 26, 7, 7, '#e8304a'); fillPath(function () { c.moveTo(50, 20); c.quadraticCurveTo(52, 12, 58, 10); }, null, '#3f7a2a', 2);
  };
  D.banhbao = function () {
    ground(50, 88, 36); ball(50, 62, 34, 24, '#fbf6ec', 0, { shine: 0.6 });
    for (var i = -3; i <= 3; i++) fillPath(function () { c.moveTo(50, 40); c.quadraticCurveTo(50 + i * 6, 50, 50 + i * 9, 62); }, null, 'rgba(180,160,130,.6)', 1.8);
    ball(50, 40, 6, 4, '#f2e6d0', 0, { noShine: true }); ball(50, 52, 5, 5, '#e8304a', 0, { noShine: true, lw: 0.6 });
  };
  D.chevai = function () { glassCup('#fff3f3', function () { [[42, 56], [56, 64], [48, 72]].forEach(function (p) { ball(p[0], p[1], 7, 7, '#f6eee6', 0, { lw: 1 }); }); ball(60, 30, 9, 9, '#c9284a'); ball(42, 34, 6, 5, '#d6f3ff', 0.4, { lw: 1 }); }); };

  /* ---------- CON VẬT (chân dung) ---------- */
  D.a_ga = function () {
    ground(50, 92, 28);
    ball(50, 70, 30, 22, '#fffaf0');
    ball(50, 46, 24, 23, '#fffaf0');
    ball(42, 20, 7, 9, '#e33333', -0.3); ball(52, 17, 8, 10, '#e33333'); ball(61, 21, 6, 8, '#e33333', 0.3);
    eye(41, 44, 4.5); eye(59, 44, 4.5);
    fillPath(function () { c.moveTo(43, 52); c.lineTo(57, 52); c.lineTo(50, 63); c.closePath(); }, lin(0, 52, 0, 63, '#ffc23a', '#e0851a'), '#9a5206', 1.5);
    ball(50, 67, 4, 6, '#e33333'); blush(34, 54, 5); blush(66, 54, 5);
  };
  D.a_vit = function () {
    ground(50, 92, 28);
    ball(50, 72, 30, 20, '#fdfdf4');
    ball(50, 44, 24, 23, '#fdfdf4');
    fillPath(function () { E(50, 22, 6, 4); }, '#fdfdf4');
    eye(40, 40, 4.5); eye(60, 40, 4.5);
    ball(50, 56, 15, 7, '#ff9a1a', 0, { lw: 1.5 }); fillPath(function () { c.moveTo(37, 57); c.quadraticCurveTo(50, 60, 63, 57); }, null, '#b05a06', 1.5);
    blush(33, 50, 5); blush(67, 50, 5);
  };
  D.a_bo = function () {
    ground(50, 92, 34);
    fillPath(function () { c.moveTo(26, 28); c.quadraticCurveTo(14, 18, 18, 10); }, null, '#d9c38a', 6); fillPath(function () { c.moveTo(74, 28); c.quadraticCurveTo(86, 18, 82, 10); }, null, '#d9c38a', 6);
    ball(20, 40, 12, 7, '#ffffff', -0.4); ball(80, 40, 12, 7, '#ffffff', 0.4);
    ball(50, 50, 30, 34, '#ffffff');
    c.save(); c.beginPath(); E(50, 50, 29, 33); c.clip(); fillPath(function () { E(30, 34, 14, 12); E(70, 62, 10, 9); }, '#2a2a2a'); c.restore();
    eye(40, 44, 4.5); eye(60, 44, 4.5);
    ball(50, 72, 22, 14, '#f7b8b0'); fillPath(function () { E(42, 72, 3, 4); E(58, 72, 3, 4); }, '#9a4a4a');
    fillPath(function () { E(50, 20, 8, 5); }, '#2a2a2a');
  };
  D.a_de = function () {
    ground(50, 92, 30);
    fillPath(function () { c.moveTo(38, 24); c.quadraticCurveTo(26, 4, 16, 16); }, null, '#8a6a48', 6); fillPath(function () { c.moveTo(62, 24); c.quadraticCurveTo(74, 4, 84, 16); }, null, '#8a6a48', 6);
    ball(20, 42, 13, 6, '#cdb79b', 0.4); ball(80, 42, 13, 6, '#cdb79b', -0.4);
    ball(50, 50, 26, 32, '#e2cfb3');
    eye(40, 44, 4.5); eye(60, 44, 4.5);
    ball(50, 70, 13, 9, '#d8bfa2'); fillPath(function () { E(45, 70, 2, 2.5); E(55, 70, 2, 2.5); }, '#5a4030');
    fillPath(function () { c.moveTo(44, 80); c.quadraticCurveTo(50, 98, 56, 80); c.closePath(); }, '#f6f0e6', '#a08060', 1.4);
    blush(34, 56, 4.5); blush(66, 56, 4.5);
  };
  D.a_ong = function () {
    ground(50, 92, 30);
    ball(30, 34, 16, 11, '#e6f6ff', -0.5, { shine: 0.9 }); ball(70, 34, 16, 11, '#e6f6ff', 0.5, { shine: 0.9 });
    ball(50, 60, 32, 26, '#ffd000');
    c.save(); c.beginPath(); E(50, 60, 31, 25); c.clip(); fillPath(function () { c.rect(58, 34, 8, 52); c.rect(72, 38, 8, 44); }, 'rgba(40,25,10,.82)'); c.restore();
    shine(36, 42, 9, 5, -0.5, 0.6);
    eye(36, 56, 4.5); eye(50, 56, 4.5); smile(43, 66, 5); blush(30, 64, 4);
    fillPath(function () { c.moveTo(38, 36); c.quadraticCurveTo(34, 24, 28, 22); c.moveTo(48, 35); c.quadraticCurveTo(50, 24, 56, 20); }, null, '#2a1a10', 2.2);
    ball(28, 22, 3, 3, '#2a1a10', 0, { noShine: true }); ball(56, 20, 3, 3, '#2a1a10', 0, { noShine: true });
  };
  D.a_cuu = function () {
    ground(50, 92, 34);
    for (var i = 0; i < 10; i++) { var a = i / 10 * PI2; ball(50 + Math.cos(a) * 26, 50 + Math.sin(a) * 24, 14, 13, '#fbfbf6', 0, { shine: 0.6 }); }
    ball(50, 54, 20, 23, '#3a3a3a');
    ball(28, 46, 10, 5, '#3a3a3a', -0.4); ball(72, 46, 10, 5, '#3a3a3a', 0.4);
    ball(50, 30, 14, 9, '#fbfbf6', 0, { shine: 0.6 });
    eye(43, 50, 4); eye(57, 50, 4);
    smile(50, 64, 5, '#ffffff'); blush(37, 60, 4); blush(63, 60, 4);
  };

  /* ---------- DÂN LÀNG (khuôn mặt) ---------- */
  function person(o) {
    // vai áo
    fillPath(function () { c.moveTo(14, 100); c.quadraticCurveTo(16, 74, 50, 72); c.quadraticCurveTo(84, 74, 86, 100); c.closePath(); }, lin(0, 72, 0, 100, shade(o.shirt, 0.25), shade(o.shirt, -0.3)), shade(o.shirt, -0.6), 2);
    if (o.collar) o.collar();
    if (o.back) o.back();
    // cổ + tai
    fillPath(function () { RR(43, 60, 14, 16, 5); }, shade(o.skin, -0.12));
    ball(26, 48, 6, 8, o.skin, 0, { noShine: true }); ball(74, 48, 6, 8, o.skin, 0, { noShine: true });
    // đầu
    ball(50, 44, 24, 27, o.skin, 0, { shine: 0.35 });
    if (o.hair) o.hair();
    // mắt, lông mày
    eye(41, 46, 4.2); eye(59, 46, 4.2);
    fillPath(function () { c.moveTo(35, 38 - (o.brow || 0)); c.quadraticCurveTo(41, 35 - (o.brow || 0), 46, 38 - (o.brow || 0)); c.moveTo(54, 38 - (o.brow || 0)); c.quadraticCurveTo(59, 35 - (o.brow || 0), 65, 38 - (o.brow || 0)); }, null, o.browCol || '#3a2414', 2.4);
    // mũi
    fillPath(function () { c.moveTo(50, 49); c.quadraticCurveTo(46, 56, 51, 56); }, null, shade(o.skin, -0.35), 1.8);
    blush(36, 56, 5); blush(64, 56, 5);
    if (o.mouth) o.mouth(); else smile(50, 61, 6.5, '#6a2a1a', o.open);
    if (o.front) o.front();
  }
  var SKIN = '#f2c59a', SKIN2 = '#e8b182';
  D.v_ongsau = function () { person({ skin: SKIN2, shirt: '#8a5a3a', browCol: '#f4f4f4', brow: 1,
    hair: function () { ball(28, 36, 7, 10, '#eeeeee', 0, { noShine: true }); ball(72, 36, 7, 10, '#eeeeee', 0, { noShine: true }); shine(44, 22, 9, 4, -0.2, 0.5); },
    mouth: function () { fillPath(function () { c.moveTo(34, 58); c.quadraticCurveTo(50, 96, 66, 58); c.quadraticCurveTo(50, 64, 34, 58); }, lin(0, 58, 0, 86, '#ffffff', '#d6d6d6'), '#a0a0a0', 1.4); fillPath(function () { c.moveTo(38, 59); c.quadraticCurveTo(50, 52, 62, 59); c.quadraticCurveTo(50, 63, 38, 59); }, '#f2f2f2', '#a0a0a0', 1.2); },
    front: function () { fillPath(function () { E(41, 46, 7, 6); E(59, 46, 7, 6); c.moveTo(48, 46); c.lineTo(52, 46); }, null, '#7a5a2a', 1.8); } }); };
  D.v_batu = function () { person({ skin: SKIN, shirt: '#8e5bb5', browCol: '#8a8a8a',
    back: function () { ball(50, 14, 13, 11, '#c9c9c9'); },
    hair: function () { fillPath(function () { c.moveTo(25, 46); c.quadraticCurveTo(22, 16, 50, 16); c.quadraticCurveTo(78, 16, 75, 46); c.quadraticCurveTo(70, 30, 50, 28); c.quadraticCurveTo(30, 30, 25, 46); c.closePath(); }, lin(0, 16, 0, 46, '#e2e2e2', '#9a9a9a'), '#7a7a7a', 1.5); },
    front: function () { fillPath(function () { E(41, 46, 7, 6); E(59, 46, 7, 6); c.moveTo(48, 46); c.lineTo(52, 46); }, null, '#b0883a', 1.8); ball(25, 58, 2.6, 2.6, '#d9e6f2'); ball(75, 58, 2.6, 2.6, '#d9e6f2'); } }); };
  D.v_bena = function () { person({ skin: '#f7d2ac', shirt: '#ff8fb8', open: true,
    back: function () { ball(20, 46, 9, 14, '#2a1a10', 0.3); ball(80, 46, 9, 14, '#2a1a10', -0.3); ball(24, 32, 6, 5, '#ff3a6a'); ball(76, 32, 6, 5, '#ff3a6a'); },
    hair: function () { fillPath(function () { c.moveTo(25, 44); c.quadraticCurveTo(22, 14, 50, 15); c.quadraticCurveTo(78, 14, 75, 44); c.quadraticCurveTo(66, 28, 56, 30); c.quadraticCurveTo(50, 36, 42, 30); c.quadraticCurveTo(32, 30, 25, 44); c.closePath(); }, lin(0, 15, 0, 44, '#4a2e1a', '#1e120a'), '#120a04', 1.5); shine(40, 22, 7, 3, -0.3, 0.35); } }); };
  D.v_chuba = function () { person({ skin: '#d9a173', shirt: '#4a6fa5', browCol: '#1e120a', brow: -1,
    collar: function () { fillPath(function () { c.moveTo(36, 100); c.lineTo(38, 80); c.lineTo(62, 80); c.lineTo(64, 100); c.closePath(); }, '#2f4f80', '#1d3460', 1.5); ball(42, 86, 2.2, 2.2, '#f2c84a'); ball(58, 86, 2.2, 2.2, '#f2c84a'); },
    hair: function () { fillPath(function () { c.moveTo(24, 34); c.quadraticCurveTo(26, 12, 50, 12); c.quadraticCurveTo(74, 12, 76, 34); c.closePath(); }, lin(0, 12, 0, 34, '#e24a3a', '#9a1e14'), '#6a1008', 1.8); fillPath(function () { c.moveTo(22, 34); c.quadraticCurveTo(50, 28, 84, 36); c.quadraticCurveTo(86, 40, 80, 40); c.quadraticCurveTo(50, 34, 22, 38); c.closePath(); }, '#b02a1c', '#6a1008', 1.5); },
    mouth: function () { fillPath(function () { c.moveTo(36, 59); c.quadraticCurveTo(43, 53, 50, 57); c.quadraticCurveTo(57, 53, 64, 59); c.quadraticCurveTo(50, 62, 36, 59); }, '#2a1a10'); smile(50, 63, 5, '#6a2a1a'); } }); };
  D.v_colan = function () { person({ skin: '#f7d2ac', shirt: '#ffffff',
    collar: function () { fillPath(function () { RR(42, 70, 16, 10, 3); }, '#f2f2f2', '#b9c6d6', 1.4); },
    back: function () { fillPath(function () { c.moveTo(24, 40); c.quadraticCurveTo(16, 80, 22, 96); c.lineTo(78, 96); c.quadraticCurveTo(84, 80, 76, 40); c.closePath(); }, lin(0, 40, 0, 96, '#3a2414', '#140a04'), '#0a0402', 1.5); },
    hair: function () { fillPath(function () { c.moveTo(25, 46); c.quadraticCurveTo(20, 14, 50, 15); c.quadraticCurveTo(80, 14, 75, 46); c.quadraticCurveTo(70, 24, 46, 26); c.quadraticCurveTo(32, 30, 25, 46); c.closePath(); }, lin(0, 15, 0, 46, '#3a2414', '#140a04'), '#0a0402', 1.5); shine(56, 22, 8, 3, 0.2, 0.3); ball(68, 26, 4, 4, '#ff7aa8'); } }); };
  D.v_anhteo = function () { person({ skin: '#d9a173', shirt: '#3f9b3a', browCol: '#1e120a',
    hair: function () { fillPath(function () { c.moveTo(26, 40); c.quadraticCurveTo(28, 24, 50, 24); c.quadraticCurveTo(72, 24, 74, 40); c.closePath(); }, '#1e120a');
      fillPath(function () { c.moveTo(8, 34); c.lineTo(50, 2); c.lineTo(92, 34); c.quadraticCurveTo(50, 42, 8, 34); c.closePath(); }, lin(0, 2, 0, 38, '#f8eab0', '#c9a85a'), '#8a6a2a', 1.8);
      for (var i = 1; i < 4; i++) fillPath(function () { c.moveTo(50 - i * 11, 2 + i * 8); c.quadraticCurveTo(50, 4 + i * 9.5, 50 + i * 11, 2 + i * 8); }, null, 'rgba(138,106,42,.6)', 1.2); },
    front: function () { c.save(); c.globalAlpha = 0.35; fillPath(function () { c.moveTo(32, 56); c.quadraticCurveTo(50, 82, 68, 56); c.quadraticCurveTo(50, 70, 32, 56); }, '#3a2414'); c.restore(); }, open: true }); };

  /* ---------- MÁY & CÔNG TRÌNH ---------- */
  function building(wall, roof, badge) {
    ground(50, 88, 40);
    var P = iso(48, 70, 0.9);
    isoBox(P, -26, -20, 52, 40, 26, wall);
    isoRoof(P, -26, -20, 52, 40, 26, 16, roof, wall);
    var w1 = P(-8, 20, 18), w2 = P(10, 20, 18), w3 = P(10, 20, 4), w4 = P(-8, 20, 4);
    fillPath(function () { c.moveTo(w1[0], w1[1]); c.lineTo(w2[0], w2[1]); c.lineTo(w3[0], w3[1]); c.lineTo(w4[0], w4[1]); c.closePath(); }, '#ffe9a6', 'rgba(0,0,0,.4)', 1.2);
    if (badge) { fillPath(function () { E(74, 26, 17, 17); }, '#fff8e6', '#8a5a2b', 2); sub(badge, 74, 26, 0.27); }
  }
  NT.MACHINES.forEach(function (m) { D['m_' + m.id] = function () { building(m.color.length === 7 ? m.color : '#a0703c', '#7a4a2a', m.recipes[0].out); }; });
  D.house = function () { building('#f4e1b5', '#d2492c'); };
  D.market = function () {
    ground(50, 88, 40);
    var P = iso(50, 72, 0.9);
    isoBox(P, -24, -6, 48, 20, 14, '#c98b4b');
    [[-24, -16], [22, -16], [-24, 12], [22, 12]].forEach(function (p) { isoBox(P, p[0], p[1], 3, 3, 40, '#8a5a2b'); });
    for (var i = 0; i < 6; i++) { var a = P(-28 + i * 9.4, -18, 44), b = P(-18.6 + i * 9.4, -18, 44), cc = P(-18.6 + i * 9.4, 18, 36), d = P(-28 + i * 9.4, 18, 36);
      fillPath(function () { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.lineTo(cc[0], cc[1]); c.lineTo(d[0], d[1]); c.closePath(); }, i % 2 ? '#ffffff' : '#2e86de', '#1d5fa8', 1); }
    ['#e74c3c', '#f1c40f', '#27ae60', '#e67e22'].forEach(function (col, i) { var p = P(-16 + i * 10, 2, 18); ball(p[0], p[1], 4.5, 4.5, col, 0, { lw: 1 }); });
  };
  D.crate = function () {
    ground(50, 88, 38);
    var P = iso(50, 74, 1);
    isoBox(P, -22, -22, 44, 44, 34, '#c98b4b');
    var A = P(-22, 22, 34), B = P(22, 22, 0), C2 = P(22, 22, 34), D2 = P(-22, 22, 0);
    fillPath(function () { c.moveTo(A[0], A[1]); c.lineTo(B[0], B[1]); c.moveTo(C2[0], C2[1]); c.lineTo(D2[0], D2[1]); }, null, '#7a4a1a', 3);
    var E1 = P(22, -22, 34), F = P(22, 22, 0), G2 = P(22, 22, 34), H = P(22, -22, 0);
    fillPath(function () { c.moveTo(E1[0], E1[1]); c.lineTo(F[0], F[1]); c.moveTo(G2[0], G2[1]); c.lineTo(H[0], H[1]); }, null, '#6a3a10', 3);
  };
  D.plot = function () { ground(50, 86, 40); var P = iso(50, 66, 1); isoBox(P, -24, -24, 48, 48, 10, '#9a6a3a'); for (var i = -2; i <= 2; i++) { var a = P(-20, i * 8, 10), b = P(20, i * 8, 10); fillPath(function () { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }, null, 'rgba(70,40,15,.5)', 2.4); } };

  /* ---------- TỰ ĐỘNG HOÁ ---------- */
  D.au_buncho = function () { person({ skin: '#f3d27a', shirt: '#c0392b', browCol: '#7a4a1a',
    hair: function () { fillPath(function () { c.moveTo(10, 32); c.lineTo(90, 32); c.quadraticCurveTo(80, 38, 72, 36); c.quadraticCurveTo(50, 40, 28, 36); c.quadraticCurveTo(20, 38, 10, 32); c.closePath(); }, '#d9b44a', '#8a6a1a', 1.5); fillPath(function () { RR(30, 12, 40, 24, 9); }, lin(0, 12, 0, 36, '#ecd06a', '#c09a30'), '#8a6a1a', 1.5); fillPath(function () { c.rect(30, 26, 40, 5); }, '#c0392b'); },
    mouth: function () { fillPath(function () { c.moveTo(38, 60); c.quadraticCurveTo(50, 68, 62, 60); }, null, '#4a2a10', 2); for (var i = 0; i < 5; i++) fillPath(function () { c.moveTo(40 + i * 5, 60 + (i % 4 ? 3 : 1)); c.lineTo(40 + i * 5, 66); }, null, '#4a2a10', 1.4); } }); };
  D.au_voituoi = function () {
    ground(50, 90, 26);
    fillPath(function () { RR(46, 50, 8, 38, 3); }, lin(46, 0, 54, 0, '#c9d3dd', '#6a7a8a'), '#4a5a6a', 1.5);
    ball(50, 48, 12, 8, '#9aa7b0'); ball(50, 42, 6, 5, '#4aa3df');
    for (var i = -3; i <= 3; i++) fillPath(function () { c.moveTo(50, 40); c.quadraticCurveTo(50 + i * 10, 6, 50 + i * 15, 30 + Math.abs(i) * 6); }, null, 'rgba(90,180,255,.85)', 2.2);
    for (var k = 0; k < 8; k++) ball(18 + k * 9, 44 + (k % 3) * 8, 2.4, 3, '#7fd0ff', 0, { lw: 0.6 });
  };
  D.au_cho = function () {
    ground(50, 92, 30);
    ball(24, 46, 10, 20, '#7a4b25', 0.3); ball(76, 46, 10, 20, '#7a4b25', -0.3);
    ball(50, 46, 26, 26, '#c08a52');
    ball(50, 62, 16, 12, '#f2dcc0');
    eye(40, 42, 4.5); eye(60, 42, 4.5);
    ball(50, 54, 6, 4.5, '#2a1a10');
    fillPath(function () { RR(45, 64, 10, 12, 5); }, '#ff7a8a', '#b0405a', 1.4);
    blush(34, 54, 4.5); blush(66, 54, 4.5);
  };
  D.au_lamthue = function () { D.v_anhteo(); };
  D.au_phunthuoc = function () {
    ground(50, 90, 24);
    fillPath(function () { RR(30, 40, 40, 50, 10); }, lin(30, 0, 70, 0, '#8be06b', '#2f8f3a', '#4caf50'), '#1c5e26', 2);
    fillPath(function () { RR(38, 26, 20, 16, 4); }, '#f2f2f2', '#7a8a9a', 1.5);
    fillPath(function () { c.moveTo(56, 30); c.lineTo(76, 26); c.lineTo(76, 34); c.lineTo(58, 36); c.closePath(); }, '#e8e8e8', '#7a8a9a', 1.4);
    fillPath(function () { c.moveTo(56, 42); c.quadraticCurveTo(66, 52, 62, 60); }, null, '#7a8a9a', 3);
    for (var i = 0; i < 6; i++) ball(82 + (i % 3) * 5, 22 + i * 3, 1.8, 1.8, '#b8ffb0', 0, { lw: 0.5, noShine: true });
    fillPath(function () { RR(36, 56, 28, 18, 4); }, '#ffffff', '#1c5e26', 1.2); sub('bug', 50, 65, 0.16);
    shine(36, 54, 3, 12, 0.1, 0.45);
  };
  D.au_daubep = function () { person({ skin: SKIN, shirt: '#ffffff',
    collar: function () { ball(44, 86, 2.4, 2.4, '#c0392b'); ball(56, 86, 2.4, 2.4, '#c0392b'); fillPath(function () { c.moveTo(38, 74); c.lineTo(50, 84); c.lineTo(62, 74); }, null, '#d0d6dc', 2); },
    hair: function () { fillPath(function () { RR(30, 20, 40, 14, 4); }, '#ffffff', '#b9c6d6', 1.5); ball(36, 14, 10, 10, '#ffffff', 0, { lw: 1.2 }); ball(50, 9, 12, 11, '#ffffff', 0, { lw: 1.2 }); ball(64, 14, 10, 10, '#ffffff', 0, { lw: 1.2 }); },
    mouth: function () { fillPath(function () { c.moveTo(38, 58); c.quadraticCurveTo(44, 54, 50, 58); c.quadraticCurveTo(56, 54, 62, 58); }, null, '#3a2414', 3); smile(50, 63, 5, '#6a2a1a'); } }); };

  /* ---------- GIAO DIỆN ---------- */
  D.coin = function () {
    ground(50, 88, 30);
    fillPath(function () { E(50, 54, 34, 34); }, '#b07a06');
    ball(48, 50, 34, 34, '#ffc82c', 0, { shine: 0.6 });
    fillPath(function () { E(48, 50, 25, 25); }, null, '#d99a10', 3);
    c.font = '900 34px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#c8860a'; c.fillText('đ', 49, 52); c.fillStyle = '#fff3b0'; c.fillText('đ', 47, 49);
  };
  function starPath(cx, cy, R1, R2) { for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? R2 : R1; if (i) c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); else c.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } c.closePath(); }
  D.star = function () {
    ground(50, 90, 30);
    fillPath(function () { starPath(50, 54, 42, 19); }, '#c8860a');
    fillPath(function () { starPath(50, 50, 42, 19); }, (function () { var g = c.createRadialGradient(40, 34, 2, 50, 50, 44); g.addColorStop(0, '#fff6b0'); g.addColorStop(0.5, '#ffd23d'); g.addColorStop(1, '#e0950a'); return g; })(), '#9a6206', 2);
    shine(40, 36, 8, 4, -0.5, 0.6);
  };
  D.heart = function () {
    ground(50, 90, 28);
    fillPath(function () { c.moveTo(50, 88); c.bezierCurveTo(10, 60, 14, 22, 36, 22); c.quadraticCurveTo(46, 22, 50, 32); c.quadraticCurveTo(54, 22, 64, 22); c.bezierCurveTo(86, 22, 90, 60, 50, 88); c.closePath(); },
      (function () { var g = c.createRadialGradient(36, 36, 2, 50, 52, 46); g.addColorStop(0, '#ff9aa8'); g.addColorStop(0.5, '#ee3a4e'); g.addColorStop(1, '#9a0e22'); return g; })(), '#7a0a1a', 2);
    shine(34, 38, 7, 5, -0.6, 0.7);
  };
  D.clipboard = function () {
    ground(50, 92, 30);
    rbox(20, 14, 60, 78, 8, '#b07a43');
    fillPath(function () { RR(27, 24, 46, 62, 4); }, '#fffdf6', '#c9b28a', 1.2);
    for (var i = 0; i < 4; i++) { fillPath(function () { RR(33, 34 + i * 12, 6, 6, 1.5); }, i < 2 ? '#4caf50' : '#ffffff', '#7a8a6a', 1); fillPath(function () { c.moveTo(43, 37 + i * 12); c.lineTo(66, 37 + i * 12); }, null, '#b9a88a', 2.4); }
    rbox(36, 8, 28, 12, 4, '#9aa7b0');
  };
  D.scroll = function () {
    ground(50, 90, 34);
    fillPath(function () { RR(22, 22, 56, 58, 4); }, lin(0, 22, 0, 80, '#fff3d2', '#e8cf9a'), '#a0783a', 1.6);
    for (var i = 0; i < 4; i++) fillPath(function () { c.moveTo(30, 36 + i * 10); c.lineTo(70 - (i === 3 ? 16 : 0), 36 + i * 10); }, null, '#c9a66b', 2.2);
    ball(50, 22, 32, 7, '#d9b47a', 0, { lw: 1.4 }); ball(50, 80, 32, 7, '#d9b47a', 0, { lw: 1.4 });
    ball(64, 70, 8, 8, '#d83a3a');
  };
  D.hammer = function () {
    ground(50, 90, 30);
    c.save(); c.translate(50, 52); c.rotate(-0.6);
    fillPath(function () { RR(-5, -6, 10, 52, 4); }, lin(-5, 0, 5, 0, '#d9a35b', '#8a5a2b'), '#5a3a1a', 1.6);
    fillPath(function () { RR(-24, -22, 48, 18, 5); }, lin(0, -22, 0, -4, '#dfe6ec', '#7a8a9a'), '#4a5a6a', 1.8);
    shine(-14, -18, 8, 2.5, 0, 0.7);
    c.restore();
  };
  D.sound = function () {
    ground(50, 88, 26);
    fillPath(function () { c.moveTo(16, 40); c.lineTo(30, 40); c.lineTo(48, 24); c.lineTo(48, 76); c.lineTo(30, 60); c.lineTo(16, 60); c.closePath(); }, lin(0, 24, 0, 76, '#8fd3ff', '#2e86de'), '#1d5fa8', 2);
    for (var i = 0; i < 2; i++) fillPath(function () { c.arc(50, 50, 14 + i * 12, -0.8, 0.8); }, null, '#2e86de', 4.5);
  };
  D.mute = function () { D.sound(); fillPath(function () { c.moveTo(60, 34); c.lineTo(86, 66); c.moveTo(86, 34); c.lineTo(60, 66); }, null, '#e0402b', 6); };
  D.lock = function () {
    ground(50, 90, 26);
    fillPath(function () { c.arc(50, 42, 15, Math.PI, 0); }, null, '#9aa7b0', 7);
    rbox(28, 42, 44, 40, 8, '#ffc82c');
    fillPath(function () { E(50, 58, 5, 5); c.rect(48, 58, 4, 12); }, '#7a5206');
  };
  D.check = function () { ground(50, 90, 30); ball(50, 50, 36, 36, '#3fb24a'); fillPath(function () { c.moveTo(32, 50); c.lineTo(45, 63); c.lineTo(69, 37); }, null, '#ffffff', 8); };
  D.alert = function () { ground(50, 90, 30); ball(50, 50, 36, 36, '#ff7a1a'); fillPath(function () { RR(45, 26, 10, 30, 5); E(50, 68, 6, 6); }, '#ffffff'); };
  D.bug = function () {
    ground(50, 88, 36);
    [[26, 60], [38, 56], [50, 54], [62, 56]].forEach(function (p, i) { ball(p[0], p[1], 12, 12, i % 2 ? '#6ac83a' : '#4caf2a'); });
    ball(76, 50, 14, 14, '#8be05b'); eye(72, 47, 3.5); eye(82, 47, 3.5); smile(78, 56, 4);
    fillPath(function () { c.moveTo(72, 37); c.lineTo(68, 26); c.moveTo(80, 37); c.lineTo(84, 26); }, null, '#2a5a12', 2);
  };
  D.s0 = function () { ground(50, 90, 26); for (var i = 0; i < 5; i++) { var a = -Math.PI / 2 + i * PI2 / 5; ball(50 + Math.cos(a) * 18, 50 + Math.sin(a) * 18, 15, 15, '#ff9ac0'); } ball(50, 50, 10, 10, '#ffd23d'); };
  D.s1 = D.w_nang = function () {
    for (var i = 0; i < 12; i++) { c.save(); c.translate(50, 50); c.rotate(i / 12 * PI2); fillPath(function () { c.moveTo(-6, -30); c.lineTo(0, -46); c.lineTo(6, -30); c.closePath(); }, '#ffb81c', '#d98a06', 1); c.restore(); }
    ball(50, 50, 26, 26, '#ffd23d'); eye(42, 48, 3.5); eye(58, 48, 3.5); smile(50, 57, 6); blush(37, 56, 4); blush(63, 56, 4);
  };
  D.s2 = function () {
    ground(50, 90, 26);
    fillPath(function () { c.moveTo(50, 12); c.lineTo(58, 32); c.lineTo(80, 26); c.lineTo(70, 46); c.lineTo(88, 56); c.lineTo(64, 60); c.lineTo(66, 78); c.lineTo(50, 66); c.lineTo(34, 78); c.lineTo(36, 60); c.lineTo(12, 56); c.lineTo(30, 46); c.lineTo(20, 26); c.lineTo(42, 32); c.closePath(); },
      (function () { var g = c.createRadialGradient(42, 36, 2, 50, 50, 44); g.addColorStop(0, '#ffc860'); g.addColorStop(0.6, '#e8701a'); g.addColorStop(1, '#a83a06'); return g; })(), '#7a2a04', 2);
    fillPath(function () { c.moveTo(50, 90); c.lineTo(50, 30); }, null, '#7a2a04', 2.5);
  };
  D.s3 = function () {
    c.save(); c.translate(50, 50);
    for (var i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3);
      fillPath(function () { c.moveTo(0, 0); c.lineTo(0, -40); c.moveTo(0, -24); c.lineTo(-9, -32); c.moveTo(0, -24); c.lineTo(9, -32); }, null, '#5aa9e6', 7.5);
      fillPath(function () { c.moveTo(0, 0); c.lineTo(0, -40); c.moveTo(0, -24); c.lineTo(-9, -32); c.moveTo(0, -24); c.lineTo(9, -32); }, null, '#e6f6ff', 3.5);
      c.restore(); }
    c.restore(); ball(50, 50, 7, 7, '#e6f6ff');
  };
  function cloud(col, y) { [[32, y + 6, 16], [50, y - 4, 20], [68, y + 6, 16], [50, y + 10, 18]].forEach(function (p) { ball(p[0], p[1], p[2], p[2] * 0.9, col, 0, { shine: 0.5 }); }); }
  D.w_mua = function () { cloud('#dfe8f2', 36); for (var i = 0; i < 4; i++) ball(30 + i * 13, 70 + (i % 2) * 10, 3.5, 6, '#4aa3df'); };
  D.w_bao = function () { cloud('#7a8898', 34); fillPath(function () { c.moveTo(52, 50); c.lineTo(40, 72); c.lineTo(50, 72); c.lineTo(44, 94); c.lineTo(64, 64); c.lineTo(54, 64); c.lineTo(60, 50); c.closePath(); }, '#ffd23d', '#c88a06', 1.8); };
  D.w_han = function () {
    ground(50, 90, 30);
    fillPath(function () { c.moveTo(50, 90); c.bezierCurveTo(18, 88, 20, 56, 36, 42); c.quadraticCurveTo(36, 56, 44, 58); c.quadraticCurveTo(40, 34, 56, 12); c.quadraticCurveTo(58, 34, 70, 44); c.bezierCurveTo(84, 60, 80, 88, 50, 90); c.closePath(); }, lin(0, 12, 0, 90, '#ffd23d', '#e0401a', '#ff8a1a'), '#9a2a06', 2);
    fillPath(function () { c.moveTo(50, 88); c.bezierCurveTo(36, 86, 36, 68, 48, 58); c.quadraticCurveTo(50, 70, 58, 66); c.bezierCurveTo(64, 76, 62, 88, 50, 88); c.closePath(); }, '#fff3a0');
  };
  D.moon = function () { fillPath(function () { c.arc(50, 50, 34, 0.9, 5.4); c.arc(66, 40, 28, 4.6, 1.6, true); c.closePath(); }, (function () { var g = c.createRadialGradient(36, 40, 2, 46, 52, 40); g.addColorStop(0, '#fff8d0'); g.addColorStop(1, '#e8b830'); return g; })(), '#b0860a', 2); eye(34, 50, 3.5); blush(30, 60, 4); }
  D.clock = function () { ground(50, 90, 28); ball(50, 50, 34, 34, '#ff7a6a'); fillPath(function () { E(50, 50, 25, 25); }, '#ffffff', '#c0392b', 2); fillPath(function () { c.moveTo(50, 50); c.lineTo(50, 32); c.moveTo(50, 50); c.lineTo(62, 56); }, null, '#3a2414', 3.5); };
  D.music = function () { ground(50, 90, 26); fillPath(function () { c.moveTo(40, 70); c.lineTo(40, 22); c.lineTo(76, 14); c.lineTo(76, 62); }, null, '#7a3ac8', 5); ball(32, 72, 11, 8, '#9b59d6', -0.4); ball(68, 64, 11, 8, '#9b59d6', -0.4); fillPath(function () { c.moveTo(40, 26); c.lineTo(76, 18); }, null, '#7a3ac8', 9); };

  /* ---------- TẠO & LƯU ĐỆM ---------- */
  I.has = function (key) { return !!D[key]; };
  I.canvas = function (key) {
    if (cache[key]) return cache[key];
    var cv = document.createElement('canvas'); cv.width = cv.height = SZ;
    c = cv.getContext('2d'); c.scale(SZ / 100, SZ / 100);
    try { D[key](); } catch (e) { c.setTransform(1, 0, 0, 1, 0, 0); c.font = '70px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', SZ / 2, SZ / 2); }
    return (cache[key] = cv);
  };
  I.url = function (key) { return urls[key] || (urls[key] = I.canvas(key).toDataURL('image/png')); };
  /* Thẻ <img>; nếu không có icon thì trả lại emoji dự phòng */
  I.html = function (key, cls, fallback) {
    if (!D[key]) return fallback || '';
    return '<img class="ic ' + (cls || '') + '" src="' + I.url(key) + '" alt="" draggable="false">';
  };
  /* Khoá icon cho nông sản / sản phẩm theo id */
  I.item = function (id, cls) { return I.html(id, cls, NT.ITEMS[id] ? NT.ITEMS[id].icon : ''); };
})();
