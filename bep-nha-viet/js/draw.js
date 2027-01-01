/* =========================================================================
   BẾP NHÀ VIỆT – draw.js
   VẼ căn bếp bằng Canvas 2D: nền nhiều lớp (cửa sổ thị sai), tường gạch,
   bồn rửa, thớt, bếp ga, nồi chảo, nguyên liệu, hạt hiệu ứng, ánh sáng.
   Lớp nền tĩnh được vẽ sẵn vào canvas phụ (cache) để chạy mượt trên điện thoại.
   ========================================================================= */
(function () {
  'use strict';
  var G = window.BNV, W = G.W, ING = G.ING, mix = G.mixCol;
  var D = G.Draw = {};
  var TAU = Math.PI * 2;

  /* ---------- TIỆN ÍCH VẼ ---------- */
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function circ(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU); }
  function lg(c, x0, y0, x1, y1, stops) { var g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function rg(c, x, y, r0, r1, stops, ox, oy) { var g = c.createRadialGradient(x + (ox || 0), y + (oy || 0), r0, x, y, r1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g; }
  function light(col, a) { return mix(col, '#ffffff', a); }
  function dark(col, a) { return mix(col, '#000000', a); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rnd(seed) { var s = seed >>> 0 || 1; return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function shadow(c, x, y, rx, ry, a) { c.fillStyle = 'rgba(40,25,10,' + (a || 0.22) + ')'; ell(c, x, y, rx, ry); c.fill(); }
  D.rr = rr; D.circ = circ; D.ell = ell; D.lg = lg; D.rg = rg; D.hash = hash; D.rnd = rnd; D.shadow = shadow;
  function cookCol(col, cook) {
    if (!cook) return col;
    if (cook <= 1) return mix(col, '#b8772c', cook * 0.55);
    return mix(mix(col, '#b8772c', 0.55), '#2a170c', Math.min(1, (cook - 1) / 0.6));
  }
  D.cookCol = cookCol;

  /* ---------- 1. BẦU TRỜI NGOÀI CỬA SỔ (thị sai nhiều lớp) ---------- */
  var WIN = D.WIN = { x: 590, y: 34, w: 300, h: 178 };
  var SKY = {
    sang:  { top: '#f7b27a', mid: '#fbd9a8', bot: '#fdf0d6', sun: '#fff2b0', hill1: '#9bbf8a', hill2: '#6f9e6a', roof: '#b0584a', night: 0 },
    trua:  { top: '#5fb4ee', mid: '#9ed4f7', bot: '#d9f0fb', sun: '#fffbe0', hill1: '#8cc17a', hill2: '#5f9f5c', roof: '#c0604a', night: 0 },
    chieu: { top: '#f59a5a', mid: '#f9c27a', bot: '#fde3b0', sun: '#ffd27a', hill1: '#a9a86a', hill2: '#7a8a52', roof: '#a84a3a', night: 0 },
    toi:   { top: '#141a3a', mid: '#2a2f5e', bot: '#4a3f6e', sun: '#f4f1d0', hill1: '#2a3a4a', hill2: '#1a2634', roof: '#2a1e2a', night: 1 }
  };
  D.drawSky = function (c, sky, t, camx) {
    var s = SKY[sky] || SKY.trua, x = WIN.x, y = WIN.y, w = WIN.w, h = WIN.h;
    c.save(); rr(c, x, y, w, h, 6); c.clip();
    c.fillStyle = lg(c, 0, y, 0, y + h, [[0, s.top], [0.55, s.mid], [1, s.bot]]); c.fillRect(x, y, w, h);
    var px = (camx || 0) - 800;
    // mặt trời / mặt trăng
    var sx = x + w * (sky === 'sang' ? 0.25 : sky === 'chieu' ? 0.78 : sky === 'toi' ? 0.7 : 0.55) - px * 0.02, sy = y + h * (sky === 'trua' ? 0.22 : sky === 'toi' ? 0.25 : 0.45);
    c.fillStyle = rg(c, sx, sy, 0, 60, [[0, 'rgba(255,255,230,0.9)'], [0.25, s.sun], [1, 'rgba(255,255,255,0)']]); circ(c, sx, sy, 60); c.fill();
    c.fillStyle = s.sun; circ(c, sx, sy, sky === 'toi' ? 13 : 17); c.fill();
    if (s.night) { var R = rnd(7); c.fillStyle = '#fff'; for (var i = 0; i < 40; i++) { var a = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.5 + i)); c.globalAlpha = a; c.fillRect(x + R() * w, y + R() * h * 0.6, 1.6, 1.6); } c.globalAlpha = 1; }
    // mây trôi
    c.fillStyle = s.night ? 'rgba(120,120,170,0.35)' : 'rgba(255,255,255,0.8)';
    for (var k = 0; k < 3; k++) { var cx = x + ((k * 137 + t * (6 + k * 3) - px * 0.05) % (w + 160)) - 80, cy = y + 28 + k * 22; ell(c, cx, cy, 34, 11); c.fill(); ell(c, cx + 22, cy - 6, 22, 10); c.fill(); ell(c, cx - 20, cy - 3, 18, 8); c.fill(); }
    // đồi xa – thị sai chậm
    c.fillStyle = s.hill1; c.beginPath(); c.moveTo(x - 50, y + h);
    for (var j = 0; j <= 12; j++) { var hx = x - 50 + j * 35 - px * 0.06; c.lineTo(hx, y + h * 0.62 - Math.sin(j * 1.3) * 16 - 8); } c.lineTo(x + w + 60, y + h); c.fill();
    // mái nhà làng – thị sai vừa
    var off = -px * 0.12;
    for (var m = 0; m < 6; m++) {
      var bx = x - 40 + m * 66 + off % 66, by = y + h * 0.78 - (m % 2) * 10;
      c.fillStyle = s.night ? '#1c1a28' : '#efe2c8'; c.fillRect(bx, by, 46, 40);
      c.fillStyle = s.roof; c.beginPath(); c.moveTo(bx - 6, by + 2); c.lineTo(bx + 23, by - 18); c.lineTo(bx + 52, by + 2); c.fill();
      c.fillStyle = s.night ? (m % 2 ? '#ffd36a' : '#f7b94a') : '#6a5a4a'; c.fillRect(bx + 16, by + 12, 12, 12);
    }
    // cây gần – thị sai nhanh
    c.fillStyle = s.hill2; var o2 = -px * 0.2;
    for (var q = 0; q < 4; q++) { var tx = x + 20 + q * 95 + o2 % 95, ty = y + h - 8; c.fillRect(tx - 3, ty - 30, 6, 30); circ(c, tx, ty - 40, 22); c.fill(); circ(c, tx + 14, ty - 30, 16); c.fill(); }
    c.restore();
  };

  /* ---------- 2. NỀN TĨNH (vẽ một lần vào cache) ---------- */
  var bgCache = null, bgScale = 0;
  D.getBG = function (scale) {
    scale = Math.max(0.5, Math.min(2, Math.round(scale * 4) / 4));
    if (bgCache && bgScale === scale) return bgCache;
    var cv = document.createElement('canvas'); cv.width = Math.round(W.w * scale); cv.height = Math.round(W.h * scale);
    var c = cv.getContext('2d'); c.scale(scale, scale); buildBG(c);
    bgCache = cv; bgScale = scale; return cv;
  };
  function buildBG(c) {
    // Tường gạch men
    c.fillStyle = lg(c, 0, 0, 0, 262, [[0, '#efe5d2'], [1, '#e2d5bd']]); c.fillRect(0, 0, W.w, 262);
    c.strokeStyle = 'rgba(150,130,100,0.35)'; c.lineWidth = 1.5;
    for (var y = 0; y < 262; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W.w, y); c.stroke(); for (var x = (y / 26) % 2 ? 0 : 26; x < W.w; x += 52) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 26); c.stroke(); } }
    c.fillStyle = 'rgba(255,255,255,0.18)'; for (y = 0; y < 262; y += 26) c.fillRect(0, y + 2, W.w, 6);
    // Kệ gia vị bên trái
    c.fillStyle = lg(c, 0, 150, 0, 172, [[0, '#a8743e'], [1, '#6e4420']]); rr(c, 50, 150, 480, 20, 4); c.fill();
    shadow(c, 290, 178, 240, 8, 0.18);
    var jars = [['#e9c88a', 'Hạt nêm'], ['#fff', 'Muối'], ['#fbf8ef', 'Đường'], ['#3a3430', 'Tiêu'], ['#d8401e', 'Ớt'], ['#7a4a2a', 'Ngũ vị']];
    jars.forEach(function (j, i) { var jx = 80 + i * 74; drawJar(c, jx, 112, j[0], 0.95, j[1]); });
    // Chai nước mắm, dầu trên kệ
    drawBottle(c, 500, 100, '#b8702a', 0.9);
    // Cửa sổ: khung gỗ + rèm (lòng cửa để trống cho bầu trời)
    c.fillStyle = '#7a4a26'; rr(c, WIN.x - 14, WIN.y - 14, WIN.w + 28, WIN.h + 28, 10); c.fill();
    c.fillStyle = '#a2693a'; rr(c, WIN.x - 8, WIN.y - 8, WIN.w + 16, WIN.h + 16, 8); c.fill();
    c.save(); c.globalCompositeOperation = 'destination-out'; rr(c, WIN.x, WIN.y, WIN.w, WIN.h, 6); c.fill(); c.restore();
    c.fillStyle = '#8a5530'; c.fillRect(WIN.x + WIN.w / 2 - 4, WIN.y, 8, WIN.h); c.fillRect(WIN.x, WIN.y + WIN.h / 2 - 3, WIN.w, 6);
    c.fillStyle = '#6a3e1e'; rr(c, WIN.x - 24, WIN.y + WIN.h + 10, WIN.w + 48, 16, 4); c.fill();
    // chậu cây trên bậu cửa
    c.fillStyle = '#b8542e'; c.beginPath(); c.moveTo(WIN.x + 24, WIN.y + WIN.h + 10); c.lineTo(WIN.x + 64, WIN.y + WIN.h + 10); c.lineTo(WIN.x + 58, WIN.y + WIN.h - 18); c.lineTo(WIN.x + 30, WIN.y + WIN.h - 18); c.fill();
    c.fillStyle = '#3f8a3a'; for (var l = 0; l < 7; l++) { ell(c, WIN.x + 44 + Math.cos(l) * 18, WIN.y + WIN.h - 30 - Math.abs(Math.sin(l * 2)) * 14, 12, 5, l); c.fill(); }
    // rèm
    ['left', 'right'].forEach(function (side) {
      var cx = side === 'left' ? WIN.x - 30 : WIN.x + WIN.w + 6;
      c.fillStyle = lg(c, cx, 0, cx + 24, 0, [[0, '#d95b43'], [0.5, '#f08a66'], [1, '#c84a34']]);
      c.beginPath(); c.moveTo(cx, WIN.y - 20); c.lineTo(cx + 24, WIN.y - 20); c.quadraticCurveTo(cx + 30, WIN.y + 90, cx + 20, WIN.y + WIN.h + 6); c.lineTo(cx - 2, WIN.y + WIN.h + 6); c.quadraticCurveTo(cx + 6, WIN.y + 90, cx, WIN.y - 20); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + 12, WIN.y - 10); c.quadraticCurveTo(cx + 16, WIN.y + 90, cx + 9, WIN.y + WIN.h); c.stroke();
    });
    c.fillStyle = '#5a3418'; c.fillRect(WIN.x - 40, WIN.y - 24, WIN.w + 80, 6);
    // Máy hút mùi trên bếp
    c.fillStyle = lg(c, 0, 0, 0, 170, [[0, '#b9c1c8'], [1, '#e7ecef']]);
    c.beginPath(); c.moveTo(1120, 0); c.lineTo(1440, 0); c.lineTo(1560, 150); c.lineTo(1000, 150); c.closePath(); c.fill();
    c.fillStyle = lg(c, 0, 150, 0, 178, [[0, '#8e979f'], [1, '#5f676e']]); rr(c, 992, 148, 576, 26, 6); c.fill();
    c.fillStyle = 'rgba(255,248,220,0.95)'; rr(c, 1150, 168, 60, 6, 3); c.fill(); rr(c, 1350, 168, 60, 6, 3); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(1140, 10); c.lineTo(1050, 140); c.stroke();
    // Dây tỏi và chuỗi ớt treo tường (góc bếp Việt)
    c.strokeStyle = '#a0783a'; c.lineWidth = 3; c.beginPath(); c.moveTo(26, 0); c.lineTo(26, 210); c.stroke();
    for (var gi = 0; gi < 7; gi++) { var gy2 = 30 + gi * 26, gx2 = 26 + (gi % 2 ? 9 : -9);
      c.fillStyle = rg(c, gx2, gy2, 2, 14, [[0, '#ffffff'], [0.7, '#efe6d6'], [1, '#c9b89a']], -4, -4); circ(c, gx2, gy2, 13); c.fill();
      c.strokeStyle = 'rgba(160,130,90,0.6)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(gx2, gy2 - 12); c.quadraticCurveTo(gx2 + 4, gy2, gx2, gy2 + 12); c.stroke(); c.beginPath(); c.moveTo(gx2, gy2 - 12); c.quadraticCurveTo(gx2 - 4, gy2, gx2, gy2 + 12); c.stroke();
      c.fillStyle = '#d9c7a0'; c.beginPath(); c.moveTo(gx2 - 3, gy2 - 12); c.lineTo(gx2, gy2 - 20); c.lineTo(gx2 + 3, gy2 - 12); c.fill(); }
    var chX = WIN.x + WIN.w + 44;
    c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(chX, 0); c.lineTo(chX, 150); c.stroke();
    for (var ci = 0; ci < 9; ci++) { var cy2 = 12 + ci * 15, cx2 = chX + (ci % 2 ? 6 : -6);
      c.save(); c.translate(cx2, cy2); c.rotate(ci % 2 ? 0.5 : -0.5);
      c.fillStyle = lg(c, -4, 0, 4, 0, [[0, '#a81e1e'], [0.5, '#f0463a'], [1, '#a81e1e']]); c.beginPath(); c.moveTo(-5, -8); c.quadraticCurveTo(0, 14, 1, 18); c.quadraticCurveTo(6, 6, 5, -8); c.fill();
      c.fillStyle = '#3f7a2a'; c.fillRect(-3, -11, 6, 4); c.restore(); }
    // Rổ tre treo
    c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(WIN.x - 60, 0); c.lineTo(WIN.x - 60, 22); c.stroke();
    // Mép quầy bếp phía sau
    c.fillStyle = lg(c, 0, 250, 0, 270, [[0, '#6a4a2e'], [1, '#8c6a48']]); c.fillRect(0, 252, W.w, 16);
    // Mặt quầy đá hoa cương
    c.fillStyle = lg(c, 0, 268, 0, W.h, [[0, '#e7dfd2'], [1, '#cfc4b2']]); c.fillRect(0, 268, W.w, W.h - 268);
    var R = rnd(42);
    for (var i = 0; i < 2600; i++) { var a = R(); c.fillStyle = a < 0.5 ? 'rgba(120,105,90,0.16)' : a < 0.85 ? 'rgba(255,255,255,0.35)' : 'rgba(70,60,55,0.22)'; c.fillRect(R() * W.w, 268 + R() * (W.h - 268), 1 + R() * 3, 1 + R() * 2); }
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(0, 270, W.w, 4);
    c.fillStyle = lg(c, 0, W.h - 14, 0, W.h, [[0, '#9a6a3e'], [1, '#5a3418']]); c.fillRect(0, W.h - 14, W.w, 14);
    c.fillStyle = 'rgba(255,230,190,0.35)'; c.fillRect(0, W.h - 14, W.w, 2);
    // Bồn rửa inox
    shadow(c, W.sink.x + 6, W.sink.y + 10, 190, 140, 0.18);
    c.fillStyle = lg(c, 0, 340, 0, 620, [[0, '#e9eef1'], [1, '#aeb7be']]); rr(c, 70, 340, 370, 270, 26); c.fill();
    c.fillStyle = rg(c, W.sink.x, W.sink.y + 20, 20, 190, [[0, '#a6b0b8'], [0.7, '#7d878f'], [1, '#5d666d']]); rr(c, 92, 362, 326, 226, 20); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2; rr(c, 92, 362, 326, 226, 20); c.stroke();
    c.fillStyle = '#4a5157'; circ(c, W.sink.x + 40, W.sink.y + 60, 16); c.fill(); c.strokeStyle = '#9aa3aa'; c.lineWidth = 2; for (var dd = 0; dd < 4; dd++) { c.beginPath(); c.moveTo(W.sink.x + 28, W.sink.y + 54 + dd * 4); c.lineTo(W.sink.x + 52, W.sink.y + 54 + dd * 4); c.stroke(); }
    // Miếng rửa bát và chai nước rửa chén ở góc bồn
    c.save(); c.translate(395, 330); c.rotate(0.15);
    c.fillStyle = '#f2c230'; rr(c, -26, -12, 52, 22, 5); c.fill(); c.fillStyle = '#3f8a3a'; rr(c, -26, -16, 52, 8, 3); c.fill(); c.restore();
    drawBottle(c, 110, 318, '#46b26a', 0.55);
    // Vòi nước
    c.fillStyle = lg(c, 230, 0, 280, 0, [[0, '#8a939a'], [0.5, '#eef2f4'], [1, '#8a939a']]); rr(c, 232, 282, 46, 34, 10); c.fill();
    c.fillStyle = lg(c, 246, 0, 266, 0, [[0, '#9aa3aa'], [0.5, '#ffffff'], [1, '#9aa3aa']]); rr(c, 246, 300, 20, 62, 8); c.fill();
    c.fillStyle = '#c9d0d5'; circ(c, 208, 300, 13); c.fill(); circ(c, 302, 300, 13); c.fill();
    // Thớt gỗ
    var B = W.board;
    shadow(c, B.x + 8, B.y + 14, B.w / 2 + 6, B.h / 2 - 20, 0.25);
    c.fillStyle = '#9a6a38'; rr(c, B.x - B.w / 2, B.y - B.h / 2 + 8, B.w, B.h, 28); c.fill();
    c.fillStyle = lg(c, B.x - B.w / 2, 0, B.x + B.w / 2, 0, [[0, '#d9a262'], [0.5, '#e7b878'], [1, '#cf9656']]); rr(c, B.x - B.w / 2, B.y - B.h / 2, B.w, B.h, 28); c.fill();
    var R2 = rnd(9); c.strokeStyle = 'rgba(140,90,40,0.28)'; c.lineWidth = 1.5;
    for (var gl = 0; gl < 16; gl++) { var gy = B.y - B.h / 2 + 14 + gl * 18 + R2() * 6; c.beginPath(); c.moveTo(B.x - B.w / 2 + 12, gy); c.bezierCurveTo(B.x - 60, gy + R2() * 10 - 5, B.x + 60, gy + R2() * 10 - 5, B.x + B.w / 2 - 12, gy + R2() * 6 - 3); c.stroke(); }
    c.fillStyle = '#8a5a2a'; ell(c, B.x + B.w / 2 - 34, B.y - B.h / 2 + 34, 13, 9); c.fill();
    c.strokeStyle = 'rgba(255,235,200,0.45)'; c.lineWidth = 3; rr(c, B.x - B.w / 2 + 3, B.y - B.h / 2 + 3, B.w - 6, B.h - 6, 25); c.stroke();
    // Bếp ga mặt kính
    shadow(c, 1275, 505, 320, 240, 0.2);
    c.fillStyle = lg(c, 0, 262, 0, 740, [[0, '#2a2d31'], [1, '#141619']]); rr(c, 958, 262, 630, 476, 26); c.fill();
    c.fillStyle = lg(c, 958, 262, 1300, 740, [[0, 'rgba(255,255,255,0.14)'], [0.35, 'rgba(255,255,255,0.02)'], [0.6, 'rgba(255,255,255,0.07)'], [1, 'rgba(255,255,255,0)']]); rr(c, 958, 262, 630, 476, 26); c.fill();
    c.strokeStyle = '#4a4f55'; c.lineWidth = 4; rr(c, 958, 262, 630, 476, 26); c.stroke();
    W.burners.forEach(function (b, i) {
      c.fillStyle = rg(c, b.x, b.y, 10, 130, [[0, '#3a3d41'], [1, '#1c1e21']]); circ(c, b.x, b.y, 130); c.fill();
      c.strokeStyle = '#55595e'; c.lineWidth = 3; circ(c, b.x, b.y, 96); c.stroke(); circ(c, b.x, b.y, 56); c.stroke();
      c.fillStyle = '#2b2b2b'; circ(c, b.x, b.y, 44); c.fill(); c.fillStyle = '#4a4a4a'; circ(c, b.x, b.y, 30); c.fill();
      c.strokeStyle = '#111'; c.lineWidth = 12; c.lineCap = 'round';
      for (var a = 0; a < 4; a++) { var an = a * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.moveTo(b.x + Math.cos(an) * 40, b.y + Math.sin(an) * 40); c.lineTo(b.x + Math.cos(an) * 122, b.y + Math.sin(an) * 122); c.stroke(); }
      c.strokeStyle = '#34383d'; c.lineWidth = 5;
      for (a = 0; a < 4; a++) { an = a * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.moveTo(b.x + Math.cos(an) * 42, b.y + Math.sin(an) * 42); c.lineTo(b.x + Math.cos(an) * 120, b.y + Math.sin(an) * 120); c.stroke(); }
      c.lineCap = 'butt';
      var k = W.knobs[i];
      c.fillStyle = '#2f3237'; circ(c, k.x, k.y, 40); c.fill();
      c.fillStyle = '#9aa2a9'; c.font = 'bold 13px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      ['TẮT', 'NHỎ', 'VỪA', 'LỚN'].forEach(function (t, j) { var an = -Math.PI / 2 + j * 0.9 - 1.35; c.fillText(t, k.x + Math.cos(an) * 56, k.y + Math.sin(an) * 50); });
    });
    // Tô trộn Bát Tràng
    // Khay tre sơ chế
    var T = W.tray;
    shadow(c, T.x + 6, T.y + 10, T.w / 2, T.h / 2 - 20, 0.2);
    c.fillStyle = '#b98a4a'; rr(c, T.x - T.w / 2, T.y - T.h / 2, T.w, T.h, 22); c.fill();
    c.fillStyle = '#d9ad6a'; rr(c, T.x - T.w / 2 + 10, T.y - T.h / 2 + 10, T.w - 20, T.h - 20, 16); c.fill();
    c.strokeStyle = 'rgba(140,95,40,0.35)'; c.lineWidth = 2;
    for (var ty = T.y - T.h / 2 + 18; ty < T.y + T.h / 2 - 10; ty += 10) { c.beginPath(); c.moveTo(T.x - T.w / 2 + 14, ty); c.lineTo(T.x + T.w / 2 - 14, ty); c.stroke(); }
    for (var tx = T.x - T.w / 2 + 20; tx < T.x + T.w / 2 - 10; tx += 22) { c.strokeStyle = 'rgba(255,230,180,0.25)'; c.beginPath(); c.moveTo(tx, T.y - T.h / 2 + 14); c.lineTo(tx, T.y + T.h / 2 - 14); c.stroke(); }
    c.fillStyle = 'rgba(90,60,30,0.55)'; c.font = 'bold 15px sans-serif'; c.textAlign = 'left'; c.fillText('KHAY SƠ CHẾ', T.x - T.w / 2 + 18, T.y - T.h / 2 + 2);
    // Khăn lau bếp
    c.fillStyle = '#e9eef5'; rr(c, 1100, 990 - 50, 0, 0, 0); c.fill();
    c.save(); c.translate(560, 960); c.rotate(-0.08);
    c.fillStyle = '#f4f6fa'; rr(c, -40, -30, 90, 50, 6); c.fill();
    c.strokeStyle = '#d9534f'; c.lineWidth = 4; for (var st = -30; st < 50; st += 16) { c.beginPath(); c.moveTo(st, -30); c.lineTo(st, 20); c.stroke(); }
    c.restore();
  }
  function drawJar(c, x, y, col, s, label) {
    c.save(); c.translate(x, y); c.scale(s, s);
    shadow(c, 0, 38, 26, 6, 0.2);
    c.fillStyle = lg(c, -24, 0, 24, 0, [[0, 'rgba(210,225,235,0.9)'], [0.4, 'rgba(255,255,255,0.95)'], [1, 'rgba(180,200,210,0.9)']]); rr(c, -24, -26, 48, 64, 10); c.fill();
    c.fillStyle = col; rr(c, -20, -6, 40, 40, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; rr(c, -16, -4, 8, 34, 4); c.fill();
    c.fillStyle = '#c0392b'; rr(c, -26, -36, 52, 14, 5); c.fill();
    if (label) { c.fillStyle = '#fffbe9'; rr(c, -22, 4, 44, 16, 3); c.fill(); c.fillStyle = '#5a3a1a'; c.font = 'bold 10px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, 0, 12.5); }
    c.restore();
  }
  function drawBottle(c, x, y, col, s) {
    c.save(); c.translate(x, y); c.scale(s, s);
    shadow(c, 0, 48, 20, 5, 0.2);
    c.fillStyle = lg(c, -18, 0, 18, 0, [[0, dark(col, 0.3)], [0.45, light(col, 0.25)], [1, dark(col, 0.35)]]);
    c.beginPath(); c.moveTo(-18, 48); c.lineTo(-18, -6); c.quadraticCurveTo(-18, -20, -7, -26); c.lineTo(-7, -44); c.lineTo(7, -44); c.lineTo(7, -26); c.quadraticCurveTo(18, -20, 18, -6); c.lineTo(18, 48); c.closePath(); c.fill();
    c.fillStyle = '#222'; c.fillRect(-8, -52, 16, 10);
    c.fillStyle = '#f6e7c0'; c.fillRect(-15, 4, 30, 22);
    c.restore();
  }
  D.drawJar = drawJar; D.drawBottle = drawBottle;

  /* ---------- 3. NGUYÊN LIỆU NGUYÊN CON / NGUYÊN QUẢ ---------- */
  // s = tỉ lệ (1 ≈ rộng 300 px trên thớt), cook = độ chín (đổi màu)
  D.ing = function (c, id, x, y, s, o) {
    o = o || {};
    var g = ING[id]; if (!g) return;
    var col = cookCol(o.peeled ? g.c2 : g.c, o.cook), col2 = cookCol(g.c2, o.cook);
    c.save(); c.translate(x, y); c.scale(s, s); if (o.rot) c.rotate(o.rot);
    if (!o.noShadow) shadow(c, 6, 16, 150, 44, 0.18);
    var f = SHAPE[g.s] || SHAPE.round;
    f(c, g, col, col2, o);
    if (o.wet) { c.fillStyle = 'rgba(255,255,255,0.7)'; var R = rnd(hash(id)); for (var i = 0; i < 10; i++) { ell(c, (R() - 0.5) * 220, (R() - 0.5) * 60, 4, 6); c.fill(); } }
    c.restore();
  };
  function gloss(c, x, y, rx, ry, a) { c.fillStyle = 'rgba(255,255,255,' + (a || 0.35) + ')'; ell(c, x, y, rx, ry, -0.2); c.fill(); }
  var SHAPE = {
    slab: function (c, g, col, col2) {
      c.fillStyle = dark(col, 0.2); rr(c, -150, -58, 300, 122, 28); c.fill();
      c.fillStyle = lg(c, 0, -60, 0, 60, [[0, light(col, 0.15)], [1, col]]); rr(c, -150, -64, 300, 120, 28); c.fill();
      if (g.stripe) { c.fillStyle = col2; rr(c, -146, -38, 292, 16, 8); c.fill(); rr(c, -146, 6, 292, 12, 6); c.fill(); c.fillStyle = '#f6e8dc'; rr(c, -146, 34, 292, 18, 9); c.fill(); }
      else { c.strokeStyle = col2; c.lineWidth = 4; var R = rnd(hash(g.id)); for (var i = 0; i < 7; i++) { c.beginPath(); var sx = -120 + R() * 240, sy = -40 + R() * 80; c.moveTo(sx, sy); c.quadraticCurveTo(sx + 20, sy - 10 + R() * 20, sx + 40, sy + R() * 10); c.stroke(); } }
      gloss(c, -60, -36, 70, 10, 0.25);
    },
    ribs: function (c, g, col, col2) {
      SHAPE.slab(c, g, col, col2);
      c.fillStyle = '#f7efe2'; for (var i = 0; i < 5; i++) { rr(c, -130 + i * 60, -70, 22, 140, 10); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,0.08)'; for (i = 0; i < 5; i++) { rr(c, -124 + i * 60, -70, 8, 140, 4); c.fill(); }
    },
    bone: function (c, g, col, col2) {
      c.fillStyle = col2; ell(c, 0, 0, 120, 40); c.fill();
      c.fillStyle = col; rr(c, -110, -22, 220, 44, 20); c.fill();
      [-1, 1].forEach(function (sd) { circ(c, sd * 120, -20, 30); c.fill(); circ(c, sd * 120, 22, 30); c.fill(); });
      c.fillStyle = '#c9a98a'; circ(c, 0, 0, 14); c.fill();
      gloss(c, -40, -12, 60, 7);
    },
    chicken: function (c, g, col, col2) {
      c.fillStyle = col2; ell(c, -110, 30, 42, 24, 0.5); c.fill(); ell(c, -110, -30, 42, 24, -0.5); c.fill();
      c.fillStyle = lg(c, 0, -80, 0, 80, [[0, light(col, 0.2)], [1, dark(col, 0.08)]]); ell(c, 10, 0, 130, 82); c.fill();
      c.fillStyle = col; ell(c, 60, 70, 40, 24, 0.3); c.fill(); ell(c, 60, -70, 40, 24, -0.3); c.fill();
      c.fillStyle = '#f4e2c8'; circ(c, 150, 20, 10); c.fill(); circ(c, 150, -20, 10); c.fill();
      c.strokeStyle = 'rgba(160,110,60,0.35)'; c.lineWidth = 3; c.beginPath(); c.moveTo(-80, 0); c.quadraticCurveTo(10, -10, 110, 0); c.stroke();
      gloss(c, -10, -40, 70, 14, 0.3);
    },
    fish: function (c, g, col, col2) {
      c.fillStyle = dark(col, 0.2); c.beginPath(); c.moveTo(120, 0); c.lineTo(170, -50); c.lineTo(160, 0); c.lineTo(170, 50); c.closePath(); c.fill();
      c.fillStyle = lg(c, 0, -60, 0, 60, [[0, col], [0.5, light(col, 0.25)], [1, col2]]); ell(c, -10, 0, 140, 52); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2;
      for (var i = -100; i < 100; i += 18) { c.beginPath(); c.arc(i, 0, 22, -1, 1); c.stroke(); }
      c.fillStyle = dark(col, 0.25); c.beginPath(); c.moveTo(-10, -48); c.quadraticCurveTo(30, -80, 60, -44); c.fill();
      c.fillStyle = '#fff'; circ(c, -112, -12, 9); c.fill(); c.fillStyle = '#111'; circ(c, -112, -12, 5); c.fill();
      c.strokeStyle = dark(col, 0.35); c.lineWidth = 3; c.beginPath(); c.arc(-90, 0, 30, -1, 1); c.stroke();
    },
    shrimp: function (c, g, col, col2, o) {
      var cc = o.cook ? mix(col2, '#e24a1a', 0.3) : col;
      for (var k = 0; k < 3; k++) { c.save(); c.translate(-90 + k * 90, 0);
        c.strokeStyle = cc; c.lineWidth = 26; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 30, -0.4, Math.PI * 1.2); c.stroke();
        c.strokeStyle = light(cc, 0.3); c.lineWidth = 6; c.beginPath(); c.arc(0, 0, 30, -0.2, Math.PI); c.stroke();
        c.fillStyle = dark(cc, 0.2); c.beginPath(); c.moveTo(28, -14); c.lineTo(48, -30); c.lineTo(44, -6); c.fill();
        c.strokeStyle = dark(cc, 0.3); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-30, 10); c.lineTo(-60, -20); c.stroke();
        c.restore(); }
      c.lineCap = 'butt';
    },
    squid: function (c, g, col, col2) {
      c.fillStyle = lg(c, 0, -40, 0, 40, [[0, light(col, 0.1)], [1, col2]]);
      c.beginPath(); c.moveTo(-140, 0); c.quadraticCurveTo(-120, -44, 40, -40); c.lineTo(60, 0); c.lineTo(40, 40); c.quadraticCurveTo(-120, 44, -140, 0); c.fill();
      c.strokeStyle = col2; c.lineWidth = 7; c.lineCap = 'round';
      for (var i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(60, i * 8); c.quadraticCurveTo(110, i * 14, 150, i * 20 + Math.sin(i) * 10); c.stroke(); }
      c.lineCap = 'butt'; c.fillStyle = 'rgba(160,90,120,0.25)'; for (i = 0; i < 20; i++) { circ(c, -120 + i * 8, Math.sin(i * 2) * 20, 3); c.fill(); }
    },
    egg: function (c, g, col) {
      for (var k = 0; k < 2; k++) { c.fillStyle = lg(c, -40, -50, 40, 50, [[0, light(col, 0.35)], [1, dark(col, 0.1)]]); ell(c, -50 + k * 100, 0, 44, 56); c.fill(); gloss(c, -64 + k * 100, -22, 12, 18, 0.5); }
    },
    tofu: function (c, g, col, col2) {
      for (var k = 0; k < 2; k++) { var ox = -75 + k * 150; c.fillStyle = col2; rr(c, ox - 62, -56, 124, 118, 10); c.fill(); c.fillStyle = col; rr(c, ox - 62, -62, 124, 112, 10); c.fill();
        c.fillStyle = 'rgba(200,180,120,0.25)'; var R = rnd(k + 3); for (var i = 0; i < 18; i++) { circ(c, ox - 50 + R() * 100, -50 + R() * 90, 2); c.fill(); } }
    },
    bulb: function (c, g, col, col2, o) {
      var n = g.big ? 1 : 2, r = g.big ? 90 : 56;
      for (var k = 0; k < n; k++) {
        var ox = n === 1 ? 0 : -60 + k * 120;
        c.fillStyle = lg(c, ox - r, -r, ox + r, r, [[0, light(col, 0.3)], [1, dark(col, 0.12)]]); circ(c, ox, 0, r); c.fill();
        c.strokeStyle = o.peeled ? 'rgba(255,255,255,0.5)' : dark(col, 0.18); c.lineWidth = 3;
        for (var i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(ox, 0, r * (0.25 + Math.abs(i) * 0.18), r * 0.95, 0, 0, TAU); c.stroke(); }
        c.fillStyle = dark(col, 0.3); c.beginPath(); c.moveTo(ox + r - 6, -6); c.lineTo(ox + r + 20, 0); c.lineTo(ox + r - 6, 6); c.fill();
        gloss(c, ox - r * 0.35, -r * 0.4, r * 0.3, r * 0.15, 0.4);
      }
    },
    stalk: function (c, g, col, col2) {
      for (var k = 0; k < 3; k++) { var oy = -24 + k * 24;
        c.fillStyle = col2; rr(c, -150, oy - 9, 110, 18, 9); c.fill();
        c.fillStyle = lg(c, 0, oy - 10, 0, oy + 10, [[0, light(col, 0.2)], [1, col]]); rr(c, -50, oy - 8, 200, 16, 8); c.fill();
        c.fillStyle = '#e9e2c8'; c.fillRect(-160, oy - 6, 14, 12);
      }
    },
    leafy: function (c, g, col, col2) {
      var R = rnd(hash(g.id));
      c.strokeStyle = col2; c.lineWidth = 7; c.lineCap = 'round';
      for (var i = 0; i < 7; i++) { c.beginPath(); c.moveTo(-150, -20 + i * 7); c.quadraticCurveTo(0, -30 + i * 10, 130, -50 + i * 16); c.stroke(); }
      for (i = 0; i < 18; i++) { var lx = -100 + R() * 240, ly = -55 + R() * 110; c.fillStyle = i % 3 ? col : light(col, 0.15); ell(c, lx, ly, 30, 13, R() * 3); c.fill(); c.strokeStyle = dark(col, 0.2); c.lineWidth = 1.5; c.beginPath(); c.moveTo(lx - 24, ly); c.lineTo(lx + 24, ly); c.stroke(); }
      c.lineCap = 'butt';
    },
    herb: function (c, g, col, col2) {
      var R = rnd(hash(g.id));
      c.strokeStyle = dark(col, 0.2); c.lineWidth = 3;
      for (var i = 0; i < 6; i++) { var bx = -90 + i * 36; c.beginPath(); c.moveTo(bx, 60); c.lineTo(bx + 10, -30); c.stroke();
        for (var j = 0; j < 4; j++) { c.fillStyle = j % 2 ? col : col2; ell(c, bx + 10 + (j % 2 ? 16 : -16), -30 + j * 20, 18, 11, j % 2 ? 0.6 : -0.6); c.fill(); } }
    },
    round: function (c, g, col, col2, o) {
      var n = g.small ? 3 : 2, r = g.small ? 40 : 62;
      for (var k = 0; k < n; k++) { var ox = (k - (n - 1) / 2) * r * 2.1;
        c.fillStyle = rg(c, ox, 0, 2, r, [[0, light(col, 0.35)], [0.7, col], [1, dark(col, 0.2)]], -r * 0.3, -r * 0.3); circ(c, ox, 0, r); c.fill();
        if (g.id === 'cachua') { c.fillStyle = '#3f8a3a'; for (var s = 0; s < 5; s++) { ell(c, ox + Math.cos(s * 1.26) * 12, Math.sin(s * 1.26) * 12, 12, 4, s * 1.26); c.fill(); } }
        gloss(c, ox - r * 0.35, -r * 0.4, r * 0.28, r * 0.15, 0.5);
      }
    },
    long: function (c, g, col, col2, o) {
      var n = g.small ? 3 : g.big ? 1 : 2, L = g.small ? 100 : g.big ? 160 : 150, T = g.small ? 14 : g.big ? 70 : 34;
      for (var k = 0; k < n; k++) { var oy = (k - (n - 1) / 2) * T * 2.4;
        c.save(); c.translate(0, oy); if (g.id === 'chuoi') c.rotate(-0.08);
        c.fillStyle = lg(c, 0, -T, 0, T, [[0, light(col, 0.25)], [0.5, col], [1, dark(col, 0.2)]]);
        c.beginPath(); c.moveTo(-L, 0); c.bezierCurveTo(-L, -T * 1.1, L * 0.8, -T, L, -T * 0.2); c.quadraticCurveTo(L + 10, 0, L, T * 0.2); c.bezierCurveTo(L * 0.8, T, -L, T * 1.1, -L, 0); c.fill();
        if (g.bumpy) { c.fillStyle = light(col, 0.25); for (var b = 0; b < 16; b++) { circ(c, -L * 0.8 + b * L * 0.11, Math.sin(b * 2.4) * T * 0.5, 4); c.fill(); } }
        if (g.id === 'carot' || g.id === 'ot') { c.fillStyle = '#3f8a3a'; c.beginPath(); c.moveTo(-L, 0); c.lineTo(-L - 30, -12); c.lineTo(-L - 22, 0); c.lineTo(-L - 30, 12); c.fill(); }
        if (g.id === 'catim') { c.fillStyle = '#4a7a3a'; c.beginPath(); c.moveTo(-L + 10, -T); c.lineTo(-L - 24, 0); c.lineTo(-L + 10, T); c.quadraticCurveTo(-L + 40, 0, -L + 10, -T); c.fill(); }
        if (g.id === 'chuoi') { c.fillStyle = '#5a4a2a'; c.fillRect(-L - 8, -4, 14, 8); }
        gloss(c, -L * 0.2, -T * 0.5, L * 0.45, T * 0.18, 0.35);
        c.restore(); }
    },
    root: function (c, g, col, col2) {
      c.fillStyle = lg(c, 0, -40, 0, 40, [[0, light(col, 0.15)], [1, dark(col, 0.15)]]);
      [[-70, 0, 60, 34], [0, -10, 50, 30], [60, 10, 52, 30], [20, 36, 30, 20], [-30, -40, 30, 20]].forEach(function (e) { ell(c, e[0], e[1], e[2], e[3], 0.2); c.fill(); });
      c.strokeStyle = dark(col, 0.25); c.lineWidth = 2; for (var i = 0; i < 6; i++) { c.beginPath(); c.arc(-80 + i * 30, 0, 20, 1, 2); c.stroke(); }
    },
    cabbage: function (c, g, col, col2) {
      c.fillStyle = rg(c, 0, 0, 10, 110, [[0, col2], [1, col]]); circ(c, 0, 0, 110); c.fill();
      c.strokeStyle = light(col2, 0.3); c.lineWidth = 4; for (var i = 0; i < 8; i++) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(Math.cos(i) * 60, Math.sin(i) * 60 + 10, Math.cos(i) * 105, Math.sin(i) * 105); c.stroke(); }
    },
    pumpkin: function (c, g, col, col2, o) {
      c.fillStyle = o.peeled ? col2 : '#3f6a2a'; c.beginPath(); c.arc(0, 60, 150, Math.PI * 1.15, Math.PI * 1.85); c.lineTo(0, 60); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(0, 60, 136, Math.PI * 1.15, Math.PI * 1.85); c.lineTo(0, 60); c.fill();
      c.fillStyle = light(col2, 0.2); c.beginPath(); c.arc(0, 60, 60, Math.PI * 1.15, Math.PI * 1.85); c.lineTo(0, 60); c.fill();
      c.fillStyle = '#f7ecc0'; for (var i = 0; i < 6; i++) { ell(c, -40 + i * 16, 10 - Math.abs(i - 2.5) * 4, 6, 3, 0.4); c.fill(); }
    },
    corn: function (c, g, col, col2, o) {
      if (!o.peeled) { c.fillStyle = col2; ell(c, 0, 0, 160, 50); c.fill(); c.fillStyle = light(col2, 0.2); ell(c, 20, -10, 130, 30, 0.05); c.fill(); return; }
      c.fillStyle = col; rr(c, -150, -40, 300, 80, 38); c.fill();
      c.fillStyle = light(col, 0.3); for (var i = 0; i < 14; i++) for (var j = 0; j < 4; j++) { circ(c, -130 + i * 20, -27 + j * 18, 7); c.fill(); }
    },
    noodle: function (c, g, col, col2) {
      var R = rnd(hash(g.id)); c.lineCap = 'round';
      for (var i = 0; i < 28; i++) { c.strokeStyle = i % 2 ? col : col2; c.lineWidth = g.thick ? 9 : g.flat ? 8 : 4; c.beginPath(); var sx = -120 + R() * 40, sy = -50 + R() * 100; c.moveTo(sx, sy); c.bezierCurveTo(-40, sy + (R() - 0.5) * 60, 40, sy + (R() - 0.5) * 60, 120 + R() * 30, -50 + R() * 100); c.stroke(); }
      c.lineCap = 'butt';
    },
    grain: function (c, g, col, col2) {
      c.fillStyle = dark(col2, 0.05); ell(c, 0, 8, 130, 56); c.fill();
      var R = rnd(hash(g.id));
      for (var i = 0; i < 180; i++) { var a = R() * TAU, r = Math.sqrt(R()) * 120; c.fillStyle = i % 3 ? col : col2; ell(c, Math.cos(a) * r, Math.sin(a) * r * 0.42, 6, 4, R() * 3); c.fill(); }
    },
    bread: function (c, g, col, col2) {
      c.fillStyle = lg(c, 0, -46, 0, 46, [[0, light(col, 0.25)], [0.5, col], [1, dark(col, 0.25)]]);
      c.beginPath(); c.moveTo(-160, 0); c.bezierCurveTo(-160, -50, 160, -50, 160, 0); c.bezierCurveTo(160, 46, -160, 46, -160, 0); c.fill();
      c.strokeStyle = col2; c.lineWidth = 7; c.lineCap = 'round'; for (var i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * 55 - 24, -8); c.lineTo(i * 55 + 24, -26); c.stroke(); } c.lineCap = 'butt';
    },
    sheet: function (c, g, col, col2) {
      c.fillStyle = 'rgba(244,239,228,0.88)'; circ(c, 0, 0, 120); c.fill();
      c.strokeStyle = 'rgba(180,165,135,0.5)'; c.lineWidth = 1.5;
      for (var i = -110; i < 120; i += 14) { c.beginPath(); c.moveTo(i, -Math.sqrt(Math.max(0, 14400 - i * i))); c.lineTo(i, Math.sqrt(Math.max(0, 14400 - i * i))); c.stroke(); }
    },
    mince: function (c, g, col, col2) {
      c.fillStyle = dark(col, 0.1); ell(c, 0, 10, 120, 52); c.fill();
      var R = rnd(hash(g.id)); for (var i = 0; i < 160; i++) { var a = R() * TAU, r = Math.sqrt(R()) * 110; c.fillStyle = i % 3 ? col : col2; circ(c, Math.cos(a) * r, Math.sin(a) * r * 0.45, 5 + R() * 4); c.fill(); }
      gloss(c, -30, -16, 50, 8, 0.2);
    },
    sausage: function (c, g, col, col2) {
      if (g.id === 'chalua') { c.fillStyle = '#3f8a3a'; rr(c, -140, -60, 280, 120, 50); c.fill(); c.fillStyle = col; ell(c, 110, 0, 40, 58); c.fill(); c.fillStyle = col2; circ(c, 108, 0, 30); c.fill(); c.strokeStyle = '#d9cfa0'; c.lineWidth = 3; for (var i = -100; i < 80; i += 40) { c.beginPath(); c.moveTo(i, -58); c.lineTo(i + 10, 58); c.stroke(); } return; }
      for (var k = 0; k < 2; k++) { var oy = -28 + k * 56; c.fillStyle = lg(c, 0, oy - 20, 0, oy + 20, [[0, light(col, 0.2)], [1, dark(col, 0.2)]]); rr(c, -140, oy - 20, 280, 40, 20); c.fill();
        c.fillStyle = col2; for (var j = 0; j < 14; j++) { circ(c, -120 + j * 18, oy + Math.sin(j * 3) * 8, 4); c.fill(); } }
    },
    mushroom: function (c, g, col, col2) {
      for (var k = 0; k < 4; k++) { var ox = -90 + (k % 2) * 90 + (k > 1 ? 45 : 0), oy = k > 1 ? 40 : -30;
        if (g.flat) { c.fillStyle = col; ell(c, ox, oy, 56, 38, k); c.fill(); c.strokeStyle = col2; c.lineWidth = 3; ell(c, ox, oy, 40, 24, k); c.stroke(); continue; }
        c.fillStyle = rg(c, ox, oy, 4, 42, [[0, col2], [1, col]]); circ(c, ox, oy, 42); c.fill(); gloss(c, ox - 12, oy - 14, 12, 6, 0.3); }
    },
    pineapple: function (c, g, col, col2) {
      c.fillStyle = '#4f8a3a'; for (var i = 0; i < 7; i++) { c.beginPath(); c.moveTo(110, 0); c.lineTo(190, -40 + i * 13); c.lineTo(120, 8); c.fill(); }
      c.fillStyle = lg(c, 0, -70, 0, 70, [[0, light(col, 0.2)], [1, dark(col, 0.2)]]); ell(c, 0, 0, 120, 74); c.fill();
      c.strokeStyle = dark(col, 0.35); c.lineWidth = 2;
      for (i = -6; i <= 6; i++) { c.beginPath(); c.moveTo(i * 20 - 60, -70); c.lineTo(i * 20 + 60, 70); c.stroke(); c.beginPath(); c.moveTo(i * 20 + 60, -70); c.lineTo(i * 20 - 60, 70); c.stroke(); }
    },
    sprout: function (c, g, col, col2) {
      var R = rnd(hash(g.id)); c.lineCap = 'round';
      for (var i = 0; i < 40; i++) { var sx = -120 + R() * 240, sy = -40 + R() * 80; c.strokeStyle = col; c.lineWidth = 5; c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + 20, sy - 20, sx + 44, sy - 6 + R() * 10); c.stroke(); c.fillStyle = col2; circ(c, sx, sy, 5); c.fill(); }
      c.lineCap = 'butt';
    },
    paste: function (c, g, col, col2) {
      c.fillStyle = '#fbfbf8'; circ(c, 0, 0, 74); c.fill(); c.strokeStyle = '#2f5fa0'; c.lineWidth = 4; circ(c, 0, 0, 68); c.stroke();
      c.fillStyle = rg(c, 0, 0, 5, 56, [[0, light(col, 0.2)], [1, col]]); circ(c, 0, 0, 54); c.fill(); gloss(c, -16, -18, 18, 8, 0.3);
    },
    roll: function (c, g, col, col2, o) {
      for (var k = 0; k < 3; k++) { var oy = -50 + k * 50;
        c.fillStyle = lg(c, 0, oy - 20, 0, oy + 20, [[0, light(cookCol(col, o.cook), 0.2)], [1, dark(cookCol(col, o.cook), 0.12)]]); rr(c, -130, oy - 20, 260, 40, 20); c.fill();
        if (g.id === 'goicuon') { c.fillStyle = 'rgba(240,138,106,0.55)'; for (var j = 0; j < 4; j++) { ell(c, -90 + j * 60, oy, 16, 9); c.fill(); } c.fillStyle = 'rgba(80,160,70,0.45)'; c.fillRect(-120, oy - 4, 240, 7); }
        gloss(c, -40, oy - 9, 70, 5, 0.35); }
    }
  };
  D.SHAPE = SHAPE;

  /* ---------- 4. MIẾNG NGUYÊN LIỆU ĐÃ CẮT (trong nồi, khay, đĩa) ---------- */
  var CAT = { slab: 'meat', ribs: 'rib', bone: 'bone', chicken: 'meat', fish: 'fish', tofu: 'cube', sausage: 'disc', squid: 'ring', bread: 'bread',
    round: 'disc', long: 'disc', bulb: 'ring', stalk: 'ring', root: 'disc', pumpkin: 'cube', corn: 'kernel', pineapple: 'cube', mushroom: 'disc',
    leafy: 'leaf', herb: 'leaf', cabbage: 'leaf', sprout: 'sprout', shrimp: 'shrimp', egg: 'egg', grain: 'bits', noodle: 'noodle', mince: 'bits', paste: 'bits', sheet: 'leaf', roll: 'roll' };
  D.piece = function (c, id, x, y, s, rot, cook, state) {
    var g = ING[id]; if (!g) return;
    var kind = state === 'minced' ? 'bits' : CAT[g.s] || 'disc';
    if (state === 'egg') kind = 'egg';
    var col = cookCol(state === 'peeled' || state === 'sliced' || state === 'chopped' ? (g.s === 'round' || g.s === 'long' || g.s === 'bulb' || g.s === 'pumpkin' || g.s === 'root' ? g.c2 : g.c) : g.c, cook), col2 = cookCol(g.c2, cook);
    if (g.s === 'long' || g.s === 'round') col = cookCol(mix(g.c2, g.c, 0.25), cook);
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    switch (kind) {
      case 'meat': c.fillStyle = dark(col, 0.18); rr(c, -17, -11, 34, 24, 7); c.fill(); c.fillStyle = col; rr(c, -17, -13, 34, 23, 7); c.fill(); if (g.stripe) { c.fillStyle = cookCol('#fbeee6', cook); c.fillRect(-16, -5, 32, 5); } else { c.strokeStyle = col2; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, -4); c.lineTo(10, 2); c.stroke(); } break;
      case 'rib': c.fillStyle = col; rr(c, -18, -12, 36, 24, 8); c.fill(); c.fillStyle = cookCol('#f4ece0', cook * 0.5); rr(c, -5, -14, 10, 28, 4); c.fill(); break;
      case 'bone': c.fillStyle = col; circ(c, 0, 0, 20); c.fill(); c.fillStyle = '#d9b8a0'; circ(c, 0, 0, 9); c.fill(); break;
      case 'fish': c.fillStyle = cookCol(g.c2, cook); rr(c, -20, -14, 40, 28, 10); c.fill(); c.fillStyle = cookCol(g.c, cook); c.fillRect(-20, -14, 40, 6); break;
      case 'cube': c.fillStyle = dark(col, 0.12); rr(c, -14, -12, 28, 27, 5); c.fill(); c.fillStyle = col; rr(c, -14, -14, 28, 26, 5); c.fill(); break;
      case 'disc': c.fillStyle = cookCol(g.c, cook); circ(c, 0, 0, 14); c.fill(); c.fillStyle = col2; circ(c, 0, 0, 10); c.fill(); if (g.id === 'cachua' || g.id === 'ot') { c.fillStyle = cookCol('#fbe4a0', cook); circ(c, -4, 0, 2.5); c.fill(); circ(c, 4, 2, 2.5); c.fill(); } break;
      case 'ring': c.strokeStyle = col; c.lineWidth = 5; circ(c, 0, 0, 10); c.stroke(); c.strokeStyle = col2; c.lineWidth = 2; circ(c, 0, 0, 6); c.stroke(); break;
      case 'leaf': c.fillStyle = cookCol(g.c, cook * 0.6); ell(c, 0, 0, 18, 9, 0.3); c.fill(); c.strokeStyle = dark(g.c, 0.2); c.lineWidth = 1.5; c.beginPath(); c.moveTo(-14, -3); c.lineTo(14, 3); c.stroke(); break;
      case 'sprout': c.strokeStyle = col; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, 4); c.quadraticCurveTo(0, -6, 12, -2); c.stroke(); c.lineCap = 'butt'; break;
      case 'shrimp': c.strokeStyle = cook ? '#f07a3a' : g.c; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.arc(0, 0, 11, -0.3, Math.PI * 1.15); c.stroke(); c.strokeStyle = cook ? '#fbb27a' : '#d8e4e8'; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 11, 0, Math.PI); c.stroke(); c.lineCap = 'butt'; break;
      case 'egg': c.fillStyle = cookCol('#fbfbf6', cook * 0.6); c.beginPath(); c.moveTo(-34, 0); c.bezierCurveTo(-36, -30, 30, -34, 34, -4); c.bezierCurveTo(38, 26, -30, 34, -34, 0); c.fill(); c.fillStyle = cook > 1 ? '#e08a1a' : '#f7b733'; circ(c, 2, -2, 12); c.fill(); c.fillStyle = 'rgba(255,255,255,0.5)'; circ(c, -2, -6, 4); c.fill(); break;
      case 'kernel': c.fillStyle = cookCol(g.c, cook); for (var k = 0; k < 4; k++) { circ(c, (k % 2) * 10 - 5, Math.floor(k / 2) * 10 - 5, 5); c.fill(); } break;
      case 'bread': c.fillStyle = g.c; rr(c, -26, -12, 52, 24, 12); c.fill(); c.fillStyle = g.c2; rr(c, -20, -6, 40, 12, 6); c.fill(); break;
      case 'noodle': c.strokeStyle = col; c.lineWidth = g.thick || g.flat ? 6 : 3; c.lineCap = 'round'; c.beginPath(); c.moveTo(-24, -6); c.bezierCurveTo(-8, 10, 8, -14, 24, 4); c.stroke(); c.lineCap = 'butt'; break;
      case 'roll': c.fillStyle = cookCol(g.c, cook); rr(c, -30, -11, 60, 22, 11); c.fill(); c.fillStyle = 'rgba(255,255,255,0.35)'; c.fillRect(-24, -8, 48, 4); if (g.id === 'goicuon') { c.fillStyle = 'rgba(240,138,106,0.6)'; circ(c, -8, 0, 6); c.fill(); circ(c, 10, 0, 6); c.fill(); } break;
      default: c.fillStyle = col; circ(c, 0, 0, 4); c.fill(); c.fillStyle = col2; circ(c, 5, 3, 3); c.fill(); circ(c, -5, 4, 2.5); c.fill();
    }
    c.restore();
  };
  // Vẽ một nguyên liệu theo trạng thái trong vùng tròn bán kính R
  D.pile = function (c, S, id, x, y, R, seed, t, o) {
    var it = S.items[id] || { state: 'whole', cook: 0 }, g = ING[id]; if (!g) return;
    var st = it.state, cook = it.cook || 0;
    var rnd_ = rnd(hash(id) + (seed || 0));
    o = o || {};
    if (g.k === 'liquid' || g.k === 'powder') return;
    var n, sc;
    if (st === 'minced' || g.s === 'grain' || g.s === 'mince') { n = 26; sc = 1; }
    else if (st === 'egg') { n = Math.min(it.n || 1, 4); sc = R / 70; }
    else if (st === 'sliced' || st === 'chopped' || st === 'smashed') { n = 10; sc = Math.max(0.7, R / 80); }
    else if (st === 'rolled') { n = Math.min(it.n || 2, 6); sc = R / 70; }
    else if (g.s === 'noodle') { n = 14; sc = R / 60; }
    else { // nguyên miếng
      if (g.s === 'leafy' || g.s === 'herb' || g.s === 'sprout') { n = 12; sc = R / 70; st = 'sliced'; }
      else { D.ing(c, id, x, y, R / 190, { cook: cook, noShadow: true, peeled: st === 'peeled', rot: (seed || 0) * 0.7 }); return; }
    }
    var rot = o.rot || 0, bob = o.bob || 0;
    for (var i = 0; i < n; i++) {
      var a = rnd_() * TAU + rot, r = Math.sqrt(rnd_()) * R * 0.78;
      var px = x + Math.cos(a) * r, py = y + Math.sin(a) * r + (bob ? Math.sin(t * 3 + i) * bob : 0);
      D.piece(c, id, px, py, sc * (0.85 + rnd_() * 0.3), rnd_() * TAU + rot * 0.5, cook, st === 'egg' ? 'egg' : st);
    }
  };

  /* ---------- 5. NỒI, CHẢO, BẾP LỬA ---------- */
  D.flame = function (c, b, heat, t, R) {
    if (!heat) return;
    var n = 16, rad = Math.max(R || 96, 96) + 4;
    c.save(); c.globalCompositeOperation = 'lighter';
    c.fillStyle = rg(c, b.x, b.y, rad * 0.6, rad + 30 + heat * 8, [[0, 'rgba(80,120,255,0)'], [0.5, 'rgba(90,140,255,' + (0.18 + heat * 0.08) + ')'], [1, 'rgba(255,140,40,0)']]);
    circ(c, b.x, b.y, rad + 40 + heat * 8); c.fill();
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU + t * 0.5, fl = 10 + heat * 7 + Math.sin(t * 20 + i * 3) * 4;
      var x = b.x + Math.cos(a) * rad, y = b.y + Math.sin(a) * rad;
      c.fillStyle = 'rgba(110,160,255,0.75)'; ell(c, x + Math.cos(a) * fl * 0.4, y + Math.sin(a) * fl * 0.4, fl * 0.6, 5, a); c.fill();
      c.fillStyle = 'rgba(255,190,90,0.55)'; ell(c, x + Math.cos(a) * fl * 0.8, y + Math.sin(a) * fl * 0.8, fl * 0.3, 3, a); c.fill();
    }
    c.restore();
  };
  D.vessel = function (c, S, bi, t, stirRot) {
    var v = S.v[bi], b = W.burners[bi]; if (!v) return;
    var V = G.VESSEL[v.kind], R = V.r, x = b.x, y = b.y;
    shadow(c, x + 8, y + 14, R + 8, R * 0.9, 0.35);
    var ir = R * 0.84;
    if (V.style === 'pan') {
      c.save(); c.translate(x, y); c.rotate(0.62);
      c.fillStyle = lg(c, 0, -14, 0, 14, [[0, '#3a2a1e'], [0.5, '#6a4a2e'], [1, '#2a1e14']]); rr(c, R - 6, -14, 150, 28, 12); c.fill();
      c.fillStyle = '#222'; circ(c, R + 128, 0, 6); c.fill(); c.restore();
      c.fillStyle = rg(c, x, y, R * 0.6, R, [[0, '#2a2c30'], [1, '#0f1012']]); circ(c, x, y, R); c.fill();
      c.fillStyle = rg(c, x, y, 4, ir, [[0, '#4a4d52'], [1, '#26282c']], -20, -20); circ(c, x, y, ir); c.fill();
    } else if (V.style === 'clay') {
      c.fillStyle = '#6a3418'; circ(c, x, y, R + 6); c.fill();
      c.fillStyle = rg(c, x, y, R * 0.5, R + 4, [[0, '#b8643a'], [1, '#7a3a1a']]); circ(c, x, y, R); c.fill();
      c.fillStyle = '#3a1e10'; circ(c, x, y, ir); c.fill();
      c.fillStyle = '#5a2e14'; c.fillRect(x - R - 20, y - 12, 22, 24); c.fillRect(x + R - 2, y - 12, 22, 24);
    } else if (V.style === 'grill') {
      c.fillStyle = '#1a1a1a'; circ(c, x, y, R); c.fill();
      c.fillStyle = rg(c, x, y, 4, R, [[0, 'rgba(255,120,40,' + (0.2 + v.heat * 0.15) + ')'], [1, 'rgba(60,20,0,0.2)']]); circ(c, x, y, ir); c.fill();
    } else if (V.style === 'steam') {
      c.fillStyle = '#c99a5a'; circ(c, x, y, R); c.fill(); c.strokeStyle = '#a0743a'; c.lineWidth = 6; circ(c, x, y, R - 6); c.stroke();
      c.fillStyle = '#e6c487'; circ(c, x, y, ir); c.fill();
      c.strokeStyle = 'rgba(150,105,50,0.6)'; c.lineWidth = 3; for (var sl = -ir; sl < ir; sl += 16) { var hh = Math.sqrt(Math.max(0, ir * ir - sl * sl)); c.beginPath(); c.moveTo(x + sl, y - hh); c.lineTo(x + sl, y + hh); c.stroke(); }
    } else {
      c.fillStyle = '#7d868e'; c.fillRect(x - R - 26, y - 14, 30, 28); c.fillRect(x + R - 4, y - 14, 30, 28);
      c.fillStyle = lg(c, x - R, y - R, x + R, y + R, [[0, '#f2f5f7'], [0.5, '#b3bcc3'], [1, '#7f8a92']]); circ(c, x, y, R); c.fill();
      c.fillStyle = rg(c, x, y, 4, ir, [[0, '#b8c1c8'], [1, '#727c84']], -16, -16); circ(c, x, y, ir); c.fill();
    }
    // bóng tối mép trong + cạnh sáng vành
    if (V.style !== 'grill' && V.style !== 'steam') {
      c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 7; circ(c, x + 2, y + 3, ir - 3); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,' + (V.style === 'pan' ? 0.18 : 0.55) + ')'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, R - 2, Math.PI * 1.05, Math.PI * 1.6); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.22)'; c.lineWidth = 2; c.beginPath(); c.arc(x, y, ir + 2, Math.PI * 0.1, Math.PI * 0.45); c.stroke();
    }
    // nước / dầu
    if (v.liquid > 0.03) {
      var lr = ir * (0.86 + v.liquid * 0.14);
      c.fillStyle = rg(c, x, y, lr * 0.2, lr, [[0, light(v.liqCol, 0.15)], [1, dark(v.liqCol, 0.18)]]); circ(c, x, y, lr); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.16)'; ell(c, x - lr * 0.3, y - lr * 0.4, lr * 0.45, lr * 0.12, -0.3); c.fill();
      // mặt nước lăn tăn
      c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 2;
      for (var wv = 0; wv < 3; wv++) { var wr = ((t * 18 + wv * 30) % 90) / 90; c.globalAlpha = 1 - wr; circ(c, x + Math.sin(wv * 2.1) * lr * 0.3, y + Math.cos(wv * 1.7) * lr * 0.3, 6 + wr * lr * 0.5); c.stroke(); }
      c.globalAlpha = 1;
    } else if (v.oil) {
      c.fillStyle = 'rgba(240,200,70,0.32)'; circ(c, x, y, ir * 0.78); c.fill();
      c.fillStyle = 'rgba(255,245,200,0.35)'; ell(c, x - 20, y - 24, 34, 9, -0.4); c.fill();
    }
    if (v.glaze) { c.fillStyle = v.glaze; c.globalAlpha = 0.45; circ(c, x, y, ir * 0.8); c.fill(); c.globalAlpha = 1; }
    if (V.style === 'grill') { c.strokeStyle = '#5a5a5a'; c.lineWidth = 5; for (var gx = -ir; gx <= ir; gx += 22) { var h2 = Math.sqrt(Math.max(0, ir * ir - gx * gx)); c.beginPath(); c.moveTo(x + gx, y - h2); c.lineTo(x + gx, y + h2); c.stroke(); } c.strokeStyle = '#888'; c.lineWidth = 6; circ(c, x, y, R - 3); c.stroke(); }
    // nguyên liệu
    var n = v.contents.length;
    v.contents.forEach(function (id, i) {
      var off = n > 1 ? ir * 0.28 : 0, a = i / Math.max(1, n) * TAU + (stirRot || 0);
      D.pile(c, S, id, x + Math.cos(a) * off, y + Math.sin(a) * off, ir * (n > 1 ? 0.68 : 0.9), i + bi * 7, t, { rot: stirRot || 0, bob: v.liquid > 0.1 ? 1.5 : 0 });
    });
    // bong bóng khi sôi
    if (v.liquid > 0.1 && v.heat >= 2) {
      var Rn = rnd(Math.floor(t * 6) + bi * 99);
      for (var k = 0; k < 6 + v.heat * 3; k++) { var a2 = Rn() * TAU, r2 = Math.sqrt(Rn()) * ir * 0.85; c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2; circ(c, x + Math.cos(a2) * r2, y + Math.sin(a2) * r2, 2 + Rn() * 5); c.stroke(); }
    }
    // nắp kính
    if (v.lid) {
      c.fillStyle = 'rgba(210,230,240,0.35)'; circ(c, x, y, R * 0.98); c.fill();
      c.strokeStyle = 'rgba(120,130,140,0.9)'; c.lineWidth = 6; circ(c, x, y, R * 0.96); c.stroke();
      c.fillStyle = 'rgba(255,255,255,0.35)'; ell(c, x - R * 0.35, y - R * 0.35, R * 0.32, R * 0.1, -0.7); c.fill();
      c.fillStyle = '#2a2a2a'; circ(c, x, y, 16); c.fill(); c.fillStyle = '#555'; circ(c, x - 4, y - 4, 6); c.fill();
    }
  };

  /* ---------- 6. TÔ TRỘN, ĐĨA/TÔ ĂN, KHAY ---------- */
  function batTrang(c, x, y, R, deep) {
    shadow(c, x + 6, y + 12, R + 4, R * 0.85, 0.25);
    c.fillStyle = lg(c, x - R, y - R, x + R, y + R, [[0, '#ffffff'], [1, '#dfe3e8']]); circ(c, x, y, R); c.fill();
    c.strokeStyle = '#2f5fa0'; c.lineWidth = 5; circ(c, x, y, R - 5); c.stroke();
    c.lineWidth = 2; for (var i = 0; i < 16; i++) { var a = i / 16 * TAU; c.beginPath(); c.arc(x + Math.cos(a) * (R - 12), y + Math.sin(a) * (R - 12), 5, a, a + Math.PI); c.stroke(); }
    c.fillStyle = rg(c, x, y, 4, R * (deep ? 0.8 : 0.86), [[0, '#ffffff'], [1, deep ? '#cfd6de' : '#eef1f4']], -10, -10); circ(c, x, y, R * (deep ? 0.8 : 0.86)); c.fill();
    if (!deep) { c.strokeStyle = 'rgba(47,95,160,0.5)'; c.lineWidth = 2; circ(c, x, y, R * 0.55); c.stroke(); }
  }
  D.batTrang = batTrang;
  D.bowlArea = function (c, S, t, stirRot) {
    var B = W.bowl; batTrang(c, B.x, B.y, B.r, true);
    var ir = B.r * 0.78;
    if (S.bowl.liquid > 0.03) { c.fillStyle = rg(c, B.x, B.y, 4, ir, [[0, light(S.bowl.liqCol, 0.2)], [1, dark(S.bowl.liqCol, 0.1)]]); circ(c, B.x, B.y, ir * (0.8 + S.bowl.liquid * 0.2)); c.fill(); }
    var n = S.bowl.contents.length;
    S.bowl.contents.forEach(function (id, i) {
      var off = n > 1 ? ir * 0.3 : 0, a = i / Math.max(1, n) * TAU + (stirRot || 0);
      D.pile(c, S, id, B.x + Math.cos(a) * off, B.y + Math.sin(a) * off, ir * (n > 1 ? 0.62 : 0.85), i + 3, t, { rot: stirRot || 0 });
    });
    if (S.bowl.tint && n) { c.fillStyle = S.bowl.tint; c.globalAlpha = 0.18; circ(c, B.x, B.y, ir); c.fill(); c.globalAlpha = 1; }
  };
  D.plateArea = function (c, S, t, x, y, scale) {
    var P = W.plate; x = x === undefined ? P.x : x; y = y === undefined ? P.y : y; scale = scale || 1;
    var kind = S.plate.kind || 'dia', R = P.r * scale * (kind === 'chen' ? 0.78 : 1);
    batTrang(c, x, y, R, kind !== 'dia');
    var ir = R * (kind === 'dia' ? 0.78 : 0.76);
    if (S.plate.liquid > 0.03 && kind !== 'dia') { c.fillStyle = rg(c, x, y, 4, ir, [[0, light(S.plate.liqCol, 0.15)], [1, dark(S.plate.liqCol, 0.1)]]); circ(c, x, y, ir); c.fill(); c.fillStyle = 'rgba(255,255,255,0.15)'; ell(c, x - ir * 0.3, y - ir * 0.4, ir * 0.4, ir * 0.1, -0.3); c.fill(); }
    else if (S.plate.liquid > 0.03 || S.plate.oil) { c.fillStyle = S.plate.oil ? 'rgba(230,180,60,0.35)' : S.plate.liqCol; c.globalAlpha = 0.5; circ(c, x, y, ir * 0.7); c.fill(); c.globalAlpha = 1; }
    if (S.plate.glaze) { c.fillStyle = S.plate.glaze; c.globalAlpha = 0.4; circ(c, x, y, ir * 0.7); c.fill(); c.globalAlpha = 1; }
    var n = S.plate.contents.length;
    S.plate.contents.forEach(function (id, i) {
      var off = n > 1 ? ir * 0.32 : 0, a = i / Math.max(1, n) * TAU - 0.6;
      D.pile(c, S, id, x + Math.cos(a) * off, y + Math.sin(a) * off, ir * (n > 1 ? 0.6 : 0.85), i + 11, t, {});
    });
    S.plate.garnish.forEach(function (g, i) {
      var gx = x + (g.x - P.x) * scale, gy = y + (g.y - P.y) * scale, R2 = rnd(i * 31 + 5);
      for (var k = 0; k < 7; k++) D.piece(c, g.id, gx + (R2() - 0.5) * 30 * scale, gy + (R2() - 0.5) * 30 * scale, 0.5 * scale, R2() * TAU, 0, ING[g.id] && ING[g.id].k === 'powder' ? 'minced' : 'sliced');
    });
  };
  D.trayArea = function (c, S, t) {
    var list = S.trayOrder.filter(function (id) { return S.items[id] && S.items[id].loc === 'tray'; }).slice(-8);
    list.forEach(function (id, i) {
      var p = W.slot(i);
      shadow(c, p.x + 3, p.y + 6, 46, 38, 0.2);
      c.fillStyle = '#fbfbf8'; circ(c, p.x, p.y, 46); c.fill(); c.strokeStyle = '#2f5fa0'; c.lineWidth = 3; circ(c, p.x, p.y, 43); c.stroke();
      c.fillStyle = '#eef1f4'; circ(c, p.x, p.y, 36); c.fill();
      D.pile(c, S, id, p.x, p.y, 34, i, t, {});
    });
  };
  D.chip = function (c, S, id, x, y, t, lift) {
    shadow(c, x + 4 + lift * 6, y + 10 + lift * 10, 44, 36, 0.25);
    c.fillStyle = '#fbfbf8'; circ(c, x, y, 46); c.fill(); c.strokeStyle = '#2f5fa0'; c.lineWidth = 3; circ(c, x, y, 43); c.stroke();
    c.fillStyle = '#eef1f4'; circ(c, x, y, 36); c.fill();
    D.pile(c, S, id, x, y, 34, 1, t, {});
  };

  /* ---------- 7. HẠT HIỆU ỨNG ---------- */
  var P = D.parts = [];
  D.spawn = function (e) {
    var k = e.k, x = e.x, y = e.y, i, g = e.ing && ING[e.ing];
    function add(o) { if (P.length < 420) P.push(o); }
    var R = Math.random;
    if (k === 'drop') for (i = 0; i < 3; i++) add({ x: x, y: y, vx: (R() - 0.5) * 240, vy: -R() * 200, g: 600, life: 0.5, t: 0, r: 3 + R() * 3, col: 'rgba(170,220,255,0.85)', k: 'dot' });
    else if (k === 'salt' || k === 'sprinkle') for (i = 0; i < 18; i++) add({ x: x + (R() - 0.5) * 60, y: y - 80 - R() * 40, vx: (R() - 0.5) * 60, vy: 100 + R() * 120, g: 300, life: 0.5, t: 0, r: 2 + R() * 2, col: g && g.k !== 'solid' ? g.c : g ? g.c : '#fff', k: 'dot', stop: y + (R() - 0.5) * 40 });
    else if (k === 'peel') for (i = 0; i < 3; i++) add({ x: x, y: y, vx: (R() - 0.5) * 300, vy: -100 - R() * 200, g: 700, life: 0.8, t: 0, r: 14, col: g ? g.c : '#a87', k: 'curl', rot: R() * 6, vr: (R() - 0.5) * 12 });
    else if (k === 'cut' || k === 'chop' || k === 'mince') {
      for (i = 0; i < (k === 'mince' ? 4 : 7); i++) add({ x: x, y: y, vx: (R() - 0.5) * 320, vy: -R() * 260, g: 800, life: 0.5, t: 0, r: 3 + R() * 3, col: g ? (R() < 0.5 ? g.c : g.c2) : '#fff', k: 'dot' });
      if (k !== 'mince') add({ x: x, y: y, life: 0.25, t: 0, k: 'slash', col: e.q > 0.8 ? '#fff' : '#ffb0a0' });
    }
    else if (k === 'smash') { add({ x: x, y: y, life: 0.4, t: 0, k: 'ring', r: 30, col: 'rgba(255,255,255,0.8)' }); for (i = 0; i < 10; i++) add({ x: x, y: y, vx: (R() - 0.5) * 500, vy: -R() * 300, g: 900, life: 0.5, t: 0, r: 3, col: '#f4efe4', k: 'dot' }); }
    else if (k === 'egg') { add({ x: x, y: y, life: 0.4, t: 0, k: 'ring', r: 20, col: 'rgba(247,183,51,0.8)' }); for (i = 0; i < 6; i++) add({ x: x, y: y - 40, vx: (R() - 0.5) * 200, vy: -R() * 200, g: 900, life: 0.5, t: 0, r: 5, col: '#f2dfc4', k: 'dot' }); }
    else if (k === 'pour') add({ x: x + (R() - 0.5) * 30, y: y - 20, vx: 0, vy: 60, g: 0, life: 0.35, t: 0, r: 4, col: g ? g.c : '#bfe3f2', k: 'ripple' });
    else if (k === 'sizzle') for (i = 0; i < 2; i++) add({ x: x + (R() - 0.5) * 180, y: y + (R() - 0.5) * 180, vx: (R() - 0.5) * 80, vy: -40 - R() * 80, g: 200, life: 0.35, t: 0, r: 2, col: 'rgba(255,240,180,0.95)', k: 'spark' });
    else if (k === 'smoke') add({ x: x + (R() - 0.5) * 120, y: y + (R() - 0.5) * 80, vx: (R() - 0.5) * 20, vy: -60, g: -10, life: 1.4, t: 0, r: 20 + R() * 20, col: 'rgba(70,65,60,', k: 'puff' });
    else if (k === 'steam') add({ x: x + (R() - 0.5) * 140, y: y + (R() - 0.5) * 60, vx: (R() - 0.5) * 20, vy: -70 - R() * 40, g: -5, life: 1.8, t: 0, r: 18 + R() * 18, col: 'rgba(255,255,255,', k: 'puff' });
    else if (k === 'bubble') add({ x: x + (R() - 0.5) * 160, y: y + (R() - 0.5) * 160, life: 0.4, t: 0, k: 'ring', r: 4 + R() * 6, col: 'rgba(255,255,255,0.7)' });
    else if (k === 'skim' || k === 'plop' || k === 'spill') { add({ x: x, y: y, life: 0.45, t: 0, k: 'ring', r: k === 'spill' ? 40 : 26, col: k === 'spill' ? 'rgba(200,120,60,0.7)' : 'rgba(255,255,255,0.75)' }); for (i = 0; i < 6; i++) add({ x: x, y: y, vx: (R() - 0.5) * 260, vy: -R() * 200, g: 700, life: 0.4, t: 0, r: 3, col: 'rgba(230,240,250,0.9)', k: 'dot' }); }
    else if (k === 'flip') add({ x: x, y: y, life: 0.45, t: 0, k: 'ring', r: 60, col: 'rgba(255,210,120,0.8)' });
    else if (k === 'spark') for (i = 0; i < 10; i++) { var a = R() * TAU; add({ x: x + Math.cos(a) * 60, y: y + Math.sin(a) * 60, vx: Math.cos(a) * 140, vy: Math.sin(a) * 140, g: 0, life: 0.6, t: 0, r: 5, col: '#ffe27a', k: 'star' }); }
  };
  D.stepParts = function (dt) {
    for (var i = P.length - 1; i >= 0; i--) {
      var p = P[i]; p.t += dt; if (p.t >= p.life) { P.splice(i, 1); continue; }
      if (p.vx !== undefined) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; if (p.stop && p.y > p.stop) { p.vy = 0; p.vx = 0; p.g = 0; } }
      if (p.vr) p.rot += p.vr * dt;
    }
  };
  D.drawParts = function (c) {
    P.forEach(function (p) {
      var f = p.t / p.life, a = 1 - f;
      c.globalAlpha = Math.max(0, a);
      if (p.k === 'dot') { c.fillStyle = p.col; circ(c, p.x, p.y, p.r); c.fill(); }
      else if (p.k === 'spark' || p.k === 'star') { c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = p.col; circ(c, p.x, p.y, p.r * (1 + (p.k === 'star' ? Math.sin(f * 9) : 0))); c.fill(); c.restore(); }
      else if (p.k === 'ring') { c.strokeStyle = p.col; c.lineWidth = 3; circ(c, p.x, p.y, p.r * (0.5 + f * 1.4)); c.stroke(); }
      else if (p.k === 'ripple') { c.fillStyle = p.col; ell(c, p.x, p.y + f * 30, p.r, p.r * 1.8); c.fill(); }
      else if (p.k === 'puff') { c.fillStyle = p.col + (0.32 * a) + ')'; circ(c, p.x, p.y, p.r * (0.6 + f)); c.fill(); }
      else if (p.k === 'curl') { c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.strokeStyle = p.col; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, p.r, 0, 4); c.stroke(); c.restore(); }
      else if (p.k === 'slash') { c.strokeStyle = p.col; c.lineWidth = 5 * a; c.beginPath(); c.moveTo(p.x - 4, p.y - 110); c.lineTo(p.x + 4, p.y + 110); c.stroke(); }
    });
    c.globalAlpha = 1;
  };

  /* ---------- 8. ÁNH SÁNG & KHÔNG KHÍ THEO BỮA ---------- */
  var lightCv = null;
  D.lighting = function (c, sky, t, toScreen, vw, vh, S) {
    if (sky === 'toi') {
      if (!lightCv) lightCv = document.createElement('canvas');
      var sc = 0.5, w = Math.ceil(vw * sc), h = Math.ceil(vh * sc);
      if (lightCv.width !== w || lightCv.height !== h) { lightCv.width = w; lightCv.height = h; }
      var l = lightCv.getContext('2d');
      l.globalCompositeOperation = 'source-over'; l.clearRect(0, 0, w, h);
      l.fillStyle = 'rgba(12,14,40,0.5)'; l.fillRect(0, 0, w, h);
      l.globalCompositeOperation = 'destination-out';
      function hole(wx, wy, wr, a) { var p = toScreen(wx, wy), r = wr * p.z * sc; var g = l.createRadialGradient(p.x * sc, p.y * sc, 0, p.x * sc, p.y * sc, r); g.addColorStop(0, 'rgba(0,0,0,' + a + ')'); g.addColorStop(1, 'rgba(0,0,0,0)'); l.fillStyle = g; l.fillRect(p.x * sc - r, p.y * sc - r, r * 2, r * 2); }
      hole(800, 560, 760, 0.82); hole(1270, 380, 420, 0.9); hole(300, 500, 380, 0.5);
      if (S) S.v.forEach(function (v, i) { if (v && v.heat) hole(W.burners[i].x, W.burners[i].y, 260, 0.9); });
      c.drawImage(lightCv, 0, 0, vw, vh);
      return;
    }
    if (sky === 'sang' || sky === 'chieu') {
      c.save(); c.globalCompositeOperation = 'lighter';
      var p0 = toScreen(WIN.x + 40, WIN.y + WIN.h), p1 = toScreen(WIN.x + WIN.w, WIN.y + WIN.h), p2 = toScreen(sky === 'sang' ? 1250 : 350, 1000), p3 = toScreen(sky === 'sang' ? 700 : -100, 1000);
      var g = c.createLinearGradient(p0.x, p0.y, p0.x, p3.y);
      g.addColorStop(0, sky === 'sang' ? 'rgba(255,220,160,0.16)' : 'rgba(255,170,90,0.16)'); g.addColorStop(1, 'rgba(255,220,160,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(p0.x, p0.y); c.lineTo(p1.x, p1.y); c.lineTo(p2.x, p2.y); c.lineTo(p3.x, p3.y); c.fill();
      c.restore();
      if (sky === 'chieu') { c.fillStyle = 'rgba(255,170,80,0.07)'; c.fillRect(0, 0, vw, vh); }
    }
  };
  var vig = null, vigK = '';
  D.vignette = function (c, vw, vh, sky) {
    var k = vw + 'x' + vh + sky;
    if (vigK !== k) { vigK = k; vig = document.createElement('canvas'); vig.width = Math.ceil(vw / 2); vig.height = Math.ceil(vh / 2);
      var v = vig.getContext('2d'), R = Math.hypot(vig.width, vig.height) / 2;
      var g = v.createRadialGradient(vig.width / 2, vig.height / 2, R * 0.55, vig.width / 2, vig.height / 2, R);
      g.addColorStop(0, 'rgba(30,15,5,0)'); g.addColorStop(1, sky === 'toi' ? 'rgba(5,5,20,0.55)' : 'rgba(40,20,5,0.32)'); v.fillStyle = g; v.fillRect(0, 0, vig.width, vig.height); }
    c.drawImage(vig, 0, 0, vw, vh);
  };
  // Bụi lơ lửng trong nắng / đom đóm ban đêm (toạ độ thế giới)
  var motes = []; for (var m = 0; m < 40; m++) motes.push({ x: Math.random() * 1600, y: 200 + Math.random() * 800, s: Math.random() * 6.28 });
  D.motes = function (c, sky, t) {
    c.save(); c.globalCompositeOperation = 'lighter';
    motes.forEach(function (o, i) {
      var x = o.x + Math.sin(t * 0.3 + o.s) * 30, y = o.y + Math.cos(t * 0.23 + o.s) * 20 - (t * 6 % 40);
      var a = 0.25 + 0.25 * Math.sin(t * 1.5 + o.s * 3);
      c.fillStyle = sky === 'toi' ? 'rgba(255,220,120,' + a * 0.6 + ')' : 'rgba(255,245,210,' + a * 0.6 + ')';
      circ(c, x, y, sky === 'toi' ? 2 : 2.5); c.fill();
    });
    c.restore();
  };

  /* ---------- 9. ĐỒNG HỒ TREO TƯỜNG (chạy theo thời gian nấu thật) ---------- */
  D.clock = function (c, sec, t) {
    var x = 985, y = 72, R = 42;
    shadow(c, x + 4, y + 6, R, R * 0.9, 0.25);
    c.fillStyle = '#6a3e1e'; circ(c, x, y, R + 6); c.fill();
    c.fillStyle = rg(c, x, y, 4, R, [[0, '#fffdf4'], [1, '#efe6d0']]); circ(c, x, y, R); c.fill();
    c.strokeStyle = '#5a3a1a'; c.lineWidth = 2;
    for (var i = 0; i < 12; i++) { var a = i / 12 * TAU; c.beginPath(); c.moveTo(x + Math.cos(a) * R * 0.8, y + Math.sin(a) * R * 0.8); c.lineTo(x + Math.cos(a) * R * 0.92, y + Math.sin(a) * R * 0.92); c.stroke(); }
    var base = 6.5 * 3600 + sec; // bắt đầu 6:30
    var hA = (base / 3600 % 12) / 12 * TAU - Math.PI / 2, mA = (base / 60 % 60) / 60 * TAU - Math.PI / 2;
    c.lineCap = 'round'; c.strokeStyle = '#2a1a0a'; c.lineWidth = 5; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(hA) * R * 0.5, y + Math.sin(hA) * R * 0.5); c.stroke();
    c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(mA) * R * 0.75, y + Math.sin(mA) * R * 0.75); c.stroke();
    c.lineCap = 'butt'; c.fillStyle = '#c0392b'; circ(c, x, y, 4); c.fill();
  };

  /* ---------- 10. NHÂN VẬT BÀ NỘI ĐẦU BẾP (màn hình tiêu đề / kết quả) ---------- */
  D.chef = function (c, x, y, s, t, mood) {
    c.save(); c.translate(x, y); c.scale(s, s);
    var br = Math.sin(t * 2) * 2, blink = (t % 3.6) < 0.12;
    shadow(c, 0, 118, 70, 12, 0.25);
    // thân áo bà ba
    c.fillStyle = lg(c, -60, 20, 60, 120, [[0, '#4e7fc4'], [1, '#2f5b96']]);
    c.beginPath(); c.moveTo(-58, 118); c.quadraticCurveTo(-64, 40 + br, -30, 26 + br); c.lineTo(30, 26 + br); c.quadraticCurveTo(64, 40 + br, 58, 118); c.closePath(); c.fill();
    c.fillStyle = '#fff'; rr(c, -30, 50 + br, 60, 66, 10); c.fill(); // tạp dề
    c.fillStyle = '#d9534f'; c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillText('♥', 0, 84 + br);
    c.fillStyle = '#f3c9a0'; ell(c, -56, 70 + br, 12, 18, 0.3); c.fill(); ell(c, 56, 70 + br, 12, 18, -0.3); c.fill();
    // đầu
    c.fillStyle = '#f5cfa8'; circ(c, 0, -10 + br, 40); c.fill();
    c.fillStyle = '#e9e6e2'; c.beginPath(); c.arc(0, -16 + br, 42, Math.PI * 1.05, Math.PI * 1.95); c.fill(); circ(c, 0, -58 + br, 16); c.fill(); // tóc bạc búi
    c.fillStyle = '#fff'; rr(c, -34, -76 + br, 68, 22, 10); c.fill(); c.fillStyle = '#fff'; circ(c, -18, -82 + br, 16); c.fill(); circ(c, 14, -86 + br, 18); c.fill(); // mũ đầu bếp
    c.fillStyle = '#3a2a1a';
    if (blink) { c.fillRect(-18, -10 + br, 12, 3); c.fillRect(6, -10 + br, 12, 3); } else { circ(c, -12, -8 + br, 4.5); c.fill(); circ(c, 12, -8 + br, 4.5); c.fill(); }
    c.strokeStyle = '#8a6a4a'; c.lineWidth = 2; circ(c, -12, -8 + br, 10); c.stroke(); circ(c, 12, -8 + br, 10); c.stroke(); c.beginPath(); c.moveTo(-2, -8 + br); c.lineTo(2, -8 + br); c.stroke();
    c.fillStyle = 'rgba(230,110,110,0.45)'; circ(c, -22, 6 + br, 7); c.fill(); circ(c, 22, 6 + br, 7); c.fill();
    c.strokeStyle = '#8a3a2a'; c.lineWidth = 3; c.beginPath();
    if (mood === 'sad') c.arc(0, 20 + br, 9, Math.PI * 1.15, Math.PI * 1.85); else c.arc(0, 8 + br, 11, 0.2, Math.PI - 0.2); c.stroke();
    c.restore();
  };
})();
