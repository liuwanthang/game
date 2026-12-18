/* =====================================================================
 * HÌNH VẼ (sprite) — trái cây, quả đặc biệt, vật cản, vẽ bằng Canvas 2D.
 * Mỗi hình được vẽ một lần vào canvas phụ theo kích thước ô rồi dùng lại
 * (cache) để chạy mượt trên điện thoại.
 * ===================================================================== */
(function (G) {
  'use strict';
  var QUA = G.QUA;
  var cache = {};
  var cacheSize = 0;

  function moi(S) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = Math.max(8, Math.ceil(S));
    return cv;
  }
  function lay(key, S, fn) {
    var k = key + '@' + S;
    if (!cache[k]) {
      var cv = moi(S);
      var g = cv.getContext('2d');
      fn(g, cv.width);
      cache[k] = cv;
    }
    return cache[k];
  }
  function xoaCache(S) { if (S !== cacheSize) { cache = {}; cacheSize = S; } }

  // ---------- tiện ích vẽ ----------
  function tron(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); }
  function oVuong(g, x, y, w, h, r) {
    g.beginPath();
    g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r);
    g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function gradTron(g, x, y, r, q) {
    var gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.1);
    gr.addColorStop(0, q.sang); gr.addColorStop(0.45, q.mau); gr.addColorStop(1, q.toi);
    return gr;
  }
  function bong(g, S, w) { // bóng đổ dưới quả
    g.save();
    g.fillStyle = 'rgba(0,0,0,0.22)';
    g.beginPath(); g.ellipse(S / 2, S * 0.86, S * (w || 0.3), S * 0.07, 0, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function la(g, x, y, len, ang, mau) {
    g.save(); g.translate(x, y); g.rotate(ang);
    var gr = g.createLinearGradient(0, -len * 0.3, 0, len * 0.3);
    gr.addColorStop(0, mau || '#9ccc65'); gr.addColorStop(1, '#33691e');
    g.fillStyle = gr;
    g.beginPath(); g.moveTo(0, 0);
    g.quadraticCurveTo(len * 0.5, -len * 0.42, len, 0);
    g.quadraticCurveTo(len * 0.5, len * 0.42, 0, 0); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = Math.max(1, len * 0.05);
    g.beginPath(); g.moveTo(len * 0.1, 0); g.lineTo(len * 0.85, 0); g.stroke();
    g.restore();
  }
  function cuong(g, x1, y1, x2, y2, w) {
    g.save(); g.strokeStyle = '#5d3a1a'; g.lineWidth = w; g.lineCap = 'round';
    g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo((x1 + x2) / 2 + w, (y1 + y2) / 2, x2, y2); g.stroke(); g.restore();
  }
  function bongSang(g, x, y, rx, ry, a) {
    g.save(); g.fillStyle = 'rgba(255,255,255,' + (a || 0.55) + ')';
    g.beginPath(); g.ellipse(x, y, rx, ry, -0.6, 0, Math.PI * 2); g.fill(); g.restore();
  }
  function vien(g, S) { g.lineWidth = Math.max(1, S * 0.025); g.strokeStyle = 'rgba(0,0,0,0.28)'; g.stroke(); }

  // ---------- 6 loại trái cây ----------
  var VE_QUA = [
    // 0 Táo đỏ
    function (g, S, q) {
      var cx = S / 2, cy = S * 0.53, r = S * 0.34;
      bong(g, S);
      g.beginPath();
      g.moveTo(cx, cy - r * 0.72);
      g.bezierCurveTo(cx + r * 0.6, cy - r * 1.15, cx + r * 1.25, cy - r * 0.55, cx + r * 1.02, cy + r * 0.25);
      g.bezierCurveTo(cx + r * 0.85, cy + r * 0.95, cx + r * 0.35, cy + r * 1.08, cx, cy + r * 0.9);
      g.bezierCurveTo(cx - r * 0.35, cy + r * 1.08, cx - r * 0.85, cy + r * 0.95, cx - r * 1.02, cy + r * 0.25);
      g.bezierCurveTo(cx - r * 1.25, cy - r * 0.55, cx - r * 0.6, cy - r * 1.15, cx, cy - r * 0.72);
      g.closePath();
      g.fillStyle = gradTron(g, cx, cy, r, q); g.fill(); vien(g, S);
      cuong(g, cx, cy - r * 0.65, cx + r * 0.12, cy - r * 1.15, S * 0.045);
      la(g, cx + r * 0.1, cy - r * 0.95, r * 0.75, -0.5);
      bongSang(g, cx - r * 0.45, cy - r * 0.25, r * 0.22, r * 0.12);
    },
    // 1 Cam
    function (g, S, q) {
      var cx = S / 2, cy = S * 0.53, r = S * 0.335;
      bong(g, S);
      tron(g, cx, cy, r); g.fillStyle = gradTron(g, cx, cy, r, q); g.fill(); vien(g, S);
      g.fillStyle = 'rgba(160,70,0,0.18)';
      for (var i = 0; i < 26; i++) {
        var a = i * 2.39996, d = r * Math.sqrt((i + 0.5) / 26) * 0.9;
        tron(g, cx + Math.cos(a) * d, cy + Math.sin(a) * d, S * 0.012); g.fill();
      }
      g.fillStyle = '#6d8b2a'; tron(g, cx, cy - r * 0.9, S * 0.035); g.fill();
      la(g, cx + S * 0.01, cy - r * 0.92, r * 0.7, -0.35);
      bongSang(g, cx - r * 0.4, cy - r * 0.35, r * 0.25, r * 0.13);
    },
    // 2 Khế vàng (hình ngôi sao 5 cánh bo tròn)
    function (g, S, q) {
      var cx = S / 2, cy = S * 0.52, R = S * 0.37, ri = R * 0.55;
      bong(g, S);
      g.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? ri : R;
        var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        if (i === 0) g.moveTo(x, y);
        else {
          var a0 = -Math.PI / 2 + (i - 0.5) * Math.PI / 5, rc = (i % 2 ? R : ri) * 0.92;
          g.quadraticCurveTo(cx + Math.cos(a0) * (rr + rc) / 2 * 1.05, cy + Math.sin(a0) * (rr + rc) / 2 * 1.05, x, y);
        }
      }
      g.closePath();
      g.lineJoin = 'round';
      g.fillStyle = gradTron(g, cx, cy, R, q); g.fill(); vien(g, S);
      g.strokeStyle = 'rgba(255,255,255,0.55)'; g.lineWidth = S * 0.02;
      for (var j = 0; j < 5; j++) {
        var b = -Math.PI / 2 + j * 2 * Math.PI / 5;
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(b) * R * 0.7, cy + Math.sin(b) * R * 0.7); g.stroke();
      }
      g.fillStyle = 'rgba(255,255,255,0.7)'; tron(g, cx, cy, S * 0.03); g.fill();
      bongSang(g, cx - R * 0.35, cy - R * 0.3, R * 0.16, R * 0.08, 0.6);
    },
    // 3 Lê xanh
    function (g, S, q) {
      var cx = S / 2, cy = S * 0.55;
      bong(g, S, 0.26);
      g.beginPath();
      g.moveTo(cx, cy - S * 0.34);
      g.bezierCurveTo(cx + S * 0.13, cy - S * 0.34, cx + S * 0.12, cy - S * 0.16, cx + S * 0.2, cy - S * 0.02);
      g.bezierCurveTo(cx + S * 0.34, cy + S * 0.18, cx + S * 0.25, cy + S * 0.31, cx, cy + S * 0.31);
      g.bezierCurveTo(cx - S * 0.25, cy + S * 0.31, cx - S * 0.34, cy + S * 0.18, cx - S * 0.2, cy - S * 0.02);
      g.bezierCurveTo(cx - S * 0.12, cy - S * 0.16, cx - S * 0.13, cy - S * 0.34, cx, cy - S * 0.34);
      g.closePath();
      g.fillStyle = gradTron(g, cx, cy + S * 0.05, S * 0.3, q); g.fill(); vien(g, S);
      cuong(g, cx, cy - S * 0.32, cx - S * 0.04, cy - S * 0.43, S * 0.04);
      la(g, cx - S * 0.02, cy - S * 0.38, S * 0.2, -0.2);
      g.fillStyle = 'rgba(80,60,20,0.25)';
      for (var i = 0; i < 6; i++) { tron(g, cx + Math.sin(i * 2.1) * S * 0.15, cy + S * 0.1 + Math.cos(i * 1.7) * S * 0.12, S * 0.01); g.fill(); }
      bongSang(g, cx - S * 0.1, cy - S * 0.05, S * 0.06, S * 0.11, 0.5);
    },
    // 4 Việt quất (quả tròn dẹt có tai hoa)
    function (g, S, q) {
      var cx = S / 2, cy = S * 0.54, r = S * 0.335;
      bong(g, S);
      g.beginPath(); g.ellipse(cx, cy, r * 1.04, r * 0.95, 0, 0, Math.PI * 2);
      g.fillStyle = gradTron(g, cx, cy, r, q); g.fill(); vien(g, S);
      // lớp phấn mờ
      g.fillStyle = 'rgba(220,235,255,0.18)'; g.beginPath(); g.ellipse(cx + r * 0.1, cy - r * 0.15, r * 0.8, r * 0.6, 0, 0, Math.PI * 2); g.fill();
      // tai hoa hình sao
      g.save(); g.translate(cx, cy - r * 0.55);
      g.fillStyle = q.toi; g.beginPath();
      for (var i = 0; i < 10; i++) {
        var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.12 : r * 0.3;
        if (i === 0) g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.6); else g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr * 0.6);
      }
      g.closePath(); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.25)'; tron(g, 0, 0, r * 0.07); g.fill();
      g.restore();
      bongSang(g, cx - r * 0.45, cy - r * 0.05, r * 0.16, r * 0.26, 0.5);
    },
    // 5 Nho tím (chùm 6 quả)
    function (g, S, q) {
      var cx = S / 2, cy = S * 0.5, rr = S * 0.115;
      bong(g, S, 0.24);
      cuong(g, cx, cy - S * 0.2, cx + S * 0.06, cy - S * 0.36, S * 0.04);
      la(g, cx + S * 0.03, cy - S * 0.3, S * 0.2, -0.7);
      var pos = [[-1, -1], [0, -1.05], [1, -1], [-0.5, -0.1], [0.5, -0.1], [0, 0.8]];
      pos.forEach(function (p) {
        var x = cx + p[0] * rr * 1.65, y = cy + p[1] * rr * 1.5 + rr * 0.3;
        tron(g, x, y, rr * 1.05);
        g.fillStyle = gradTron(g, x, y, rr, q); g.fill(); vien(g, S);
        bongSang(g, x - rr * 0.35, y - rr * 0.35, rr * 0.25, rr * 0.15, 0.6);
      });
    },
  ];

  function quaSprite(c, S) {
    return lay('q' + c, S, function (g, s) { VE_QUA[c](g, s, QUA[c]); });
  }

  // quả sọc: vẽ quả rồi phủ sọc trắng chỉ trên phần thân (source-atop)
  function socSprite(c, dir, S) {
    return lay('s' + dir + c, S, function (g, s) {
      g.drawImage(quaSprite(c, s), 0, 0);
      g.globalCompositeOperation = 'source-atop';
      g.fillStyle = 'rgba(255,255,255,0.78)';
      for (var i = -2; i <= 2; i++) {
        var o = s / 2 + i * s * 0.16;
        if (dir === 'h') g.fillRect(0, o - s * 0.035, s, s * 0.07);
        else g.fillRect(o - s * 0.035, 0, s * 0.07, s);
      }
      g.globalCompositeOperation = 'source-over';
    });
  }

  // bom hoa: cánh hoa cùng màu bao quanh quả thu nhỏ
  function bomSprite(c, S) {
    return lay('b' + c, S, function (g, s) {
      var q = QUA[c], cx = s / 2, cy = s / 2;
      g.save(); g.translate(cx, cy);
      for (var i = 0; i < 8; i++) {
        g.rotate(Math.PI / 4);
        var gr = g.createLinearGradient(0, 0, 0, -s * 0.47);
        gr.addColorStop(0, q.mau); gr.addColorStop(1, q.sang);
        g.fillStyle = gr;
        g.beginPath(); g.ellipse(0, -s * 0.28, s * 0.1, s * 0.19, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(0,0,0,0.2)'; g.lineWidth = s * 0.015; g.stroke();
      }
      g.restore();
      g.fillStyle = '#fff8e1'; tron(g, cx, cy, s * 0.26); g.fill();
      g.drawImage(quaSprite(c, s), s * 0.2, s * 0.18, s * 0.6, s * 0.6);
    });
  }

  // cầu vồng: quả cầu nhiều màu
  function cauVongSprite(S) {
    return lay('rb', S, function (g, s) {
      var cx = s / 2, cy = s / 2, r = s * 0.36;
      bong(g, s, 0.28);
      for (var i = 0; i < 12; i++) {
        g.beginPath(); g.moveTo(cx, cy);
        g.arc(cx, cy, r, i * Math.PI / 6, (i + 1) * Math.PI / 6);
        g.closePath(); g.fillStyle = QUA[i % 6].mau; g.fill();
      }
      var gr = g.createRadialGradient(cx - r * 0.3, cy - r * 0.35, r * 0.05, cx, cy, r);
      gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.15)'); gr.addColorStop(1, 'rgba(0,0,0,0.3)');
      tron(g, cx, cy, r); g.fillStyle = gr; g.fill();
      g.lineWidth = s * 0.03; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff';
      [[0.2, -0.1], [-0.15, 0.25], [0.05, 0.15]].forEach(function (p) { tron(g, cx + p[0] * s, cy + p[1] * s, s * 0.025); g.fill(); });
    });
  }

  // ong mật: thân tròn màu quả, sọc đen, cánh
  function ongSprite(c, S) {
    return lay('o' + c, S, function (g, s) {
      var q = QUA[c], cx = s / 2, cy = s * 0.55, r = s * 0.27;
      bong(g, s, 0.25);
      // cánh
      g.fillStyle = 'rgba(230,245,255,0.85)'; g.strokeStyle = 'rgba(80,120,160,0.6)'; g.lineWidth = s * 0.015;
      g.beginPath(); g.ellipse(cx - r * 0.55, cy - r * 1.05, r * 0.45, r * 0.65, -0.5, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(cx + r * 0.55, cy - r * 1.05, r * 0.45, r * 0.65, 0.5, 0, Math.PI * 2); g.fill(); g.stroke();
      // thân
      g.beginPath(); g.ellipse(cx, cy, r * 1.25, r, 0, 0, Math.PI * 2);
      g.fillStyle = gradTron(g, cx, cy, r * 1.2, q); g.fill(); vien(g, s);
      g.save(); g.clip();
      g.fillStyle = 'rgba(30,20,10,0.75)';
      g.fillRect(cx - r * 0.15, cy - r, r * 0.3, r * 2);
      g.fillRect(cx + r * 0.55, cy - r, r * 0.25, r * 2);
      g.restore();
      // đầu
      g.fillStyle = '#3a2a1a'; tron(g, cx - r * 1.15, cy, r * 0.45); g.fill();
      g.fillStyle = '#fff'; tron(g, cx - r * 1.25, cy - r * 0.12, r * 0.14); g.fill();
      g.fillStyle = '#000'; tron(g, cx - r * 1.28, cy - r * 0.1, r * 0.07); g.fill();
      // ngòi
      g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(cx + r * 1.2, cy - r * 0.15); g.lineTo(cx + r * 1.55, cy); g.lineTo(cx + r * 1.2, cy + r * 0.15); g.fill();
      bongSang(g, cx - r * 0.3, cy - r * 0.45, r * 0.35, r * 0.15, 0.5);
    });
  }

  // ---------- vật cản ----------
  function bangSprite(lop, S) {
    return lay('ice' + lop, S, function (g, s) {
      var m = s * 0.04;
      oVuong(g, m, m, s - 2 * m, s - 2 * m, s * 0.14);
      var gr = g.createLinearGradient(0, 0, s, s);
      if (lop >= 2) { gr.addColorStop(0, 'rgba(225,245,255,0.95)'); gr.addColorStop(1, 'rgba(120,180,235,0.95)'); }
      else { gr.addColorStop(0, 'rgba(210,240,255,0.75)'); gr.addColorStop(1, 'rgba(140,200,240,0.7)'); }
      g.fillStyle = gr; g.fill();
      g.lineWidth = s * 0.035; g.strokeStyle = 'rgba(255,255,255,0.9)'; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = s * 0.03;
      g.beginPath(); g.moveTo(s * 0.18, s * 0.3); g.lineTo(s * 0.32, s * 0.16); g.stroke();
      g.beginPath(); g.moveTo(s * 0.18, s * 0.45); g.lineTo(s * 0.46, s * 0.17); g.stroke();
      if (lop >= 2) {
        g.strokeStyle = 'rgba(70,130,190,0.5)'; g.lineWidth = s * 0.02;
        g.beginPath(); g.moveTo(s * 0.6, s * 0.85); g.lineTo(s * 0.7, s * 0.65); g.lineTo(s * 0.85, s * 0.6); g.stroke();
        g.beginPath(); g.moveTo(s * 0.7, s * 0.65); g.lineTo(s * 0.62, s * 0.55); g.stroke();
      }
    });
  }

  function dayLeoSprite(S) {
    return lay('vine', S, function (g, s) {
      g.lineCap = 'round';
      function day(x1, y1, x2, y2, cx, cy) {
        g.strokeStyle = '#2e5e1e'; g.lineWidth = s * 0.09;
        g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
        g.strokeStyle = '#6aa84f'; g.lineWidth = s * 0.05;
        g.beginPath(); g.moveTo(x1, y1); g.quadraticCurveTo(cx, cy, x2, y2); g.stroke();
      }
      day(s * 0.08, s * 0.15, s * 0.92, s * 0.85, s * 0.6, s * 0.35);
      day(s * 0.92, s * 0.18, s * 0.1, s * 0.86, s * 0.42, s * 0.4);
      la(g, s * 0.3, s * 0.3, s * 0.2, 2.4, '#8bc34a');
      la(g, s * 0.72, s * 0.62, s * 0.2, -0.6, '#8bc34a');
      la(g, s * 0.66, s * 0.32, s * 0.17, -2.2, '#8bc34a');
      la(g, s * 0.25, s * 0.7, s * 0.17, 0.9, '#8bc34a');
    });
  }

  function thungSprite(hp, S) {
    return lay('crate' + hp, S, function (g, s) {
      var m = s * 0.06, w = s - 2 * m;
      var mau = hp >= 3 ? ['#8d5a2b', '#5a3414'] : hp === 2 ? ['#b07a3c', '#77491c'] : ['#d6a25e', '#9c6a2c'];
      g.fillStyle = 'rgba(0,0,0,0.25)'; oVuong(g, m + s * 0.02, m + s * 0.05, w, w, s * 0.08); g.fill();
      oVuong(g, m, m, w, w, s * 0.08);
      var gr = g.createLinearGradient(0, m, 0, m + w); gr.addColorStop(0, mau[0]); gr.addColorStop(1, mau[1]);
      g.fillStyle = gr; g.fill();
      g.lineWidth = s * 0.03; g.strokeStyle = 'rgba(50,25,5,0.7)'; g.stroke();
      // ván
      g.strokeStyle = 'rgba(60,30,8,0.45)'; g.lineWidth = s * 0.02;
      for (var i = 1; i < 3; i++) { g.beginPath(); g.moveTo(m, m + w * i / 3); g.lineTo(m + w, m + w * i / 3); g.stroke(); }
      // thanh chéo
      g.strokeStyle = mau[1]; g.lineWidth = s * 0.08;
      g.beginPath(); g.moveTo(m + s * 0.08, m + s * 0.08); g.lineTo(m + w - s * 0.08, m + w - s * 0.08); g.stroke();
      g.strokeStyle = 'rgba(255,235,200,0.3)'; g.lineWidth = s * 0.02;
      g.beginPath(); g.moveTo(m + s * 0.1, m + s * 0.06); g.lineTo(m + w - s * 0.06, m + w - s * 0.1); g.stroke();
      if (hp >= 2) { // đai sắt
        g.fillStyle = '#90a4ae';
        g.fillRect(m, m + w * 0.12, w, s * 0.07); g.fillRect(m, m + w * 0.8, w, s * 0.07);
        g.fillStyle = '#455a64';
        [0.15, 0.85].forEach(function (fx) { [0.155, 0.835].forEach(function (fy) { tron(g, m + w * fx, m + w * fy, s * 0.022); g.fill(); }); });
      }
      if (hp >= 3) {
        g.fillStyle = '#78909c'; g.fillRect(m + w * 0.45, m, s * 0.07, w);
      }
      g.fillStyle = 'rgba(255,255,255,0.18)'; oVuong(g, m + s * 0.03, m + s * 0.03, w - s * 0.06, s * 0.06, s * 0.03); g.fill();
    });
  }

  function bunSprite(S) {
    return lay('mud', S, function (g, s) {
      var cx = s / 2, cy = s * 0.55;
      g.fillStyle = 'rgba(0,0,0,0.2)'; g.beginPath(); g.ellipse(cx, s * 0.86, s * 0.4, s * 0.08, 0, 0, Math.PI * 2); g.fill();
      g.beginPath();
      for (var i = 0; i <= 12; i++) {
        var a = i / 12 * Math.PI * 2, rr = s * (0.36 + 0.05 * Math.sin(i * 2.3));
        var x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr * 0.85;
        if (i === 0) g.moveTo(x, y); else g.quadraticCurveTo(cx + Math.cos(a - 0.26) * rr * 1.12, cy + Math.sin(a - 0.26) * rr * 0.95, x, y);
      }
      var gr = g.createRadialGradient(cx - s * 0.1, cy - s * 0.15, s * 0.05, cx, cy, s * 0.45);
      gr.addColorStop(0, '#8d6e4a'); gr.addColorStop(0.6, '#5d4027'); gr.addColorStop(1, '#3b2714');
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(30,15,5,0.5)'; g.lineWidth = s * 0.02; g.stroke();
      g.strokeStyle = 'rgba(255,230,190,0.35)'; g.lineWidth = s * 0.02;
      [[0.35, 0.45, 0.06], [0.62, 0.4, 0.045], [0.52, 0.68, 0.05]].forEach(function (b) { tron(g, s * b[0], s * b[1], s * b[2]); g.stroke(); });
      bongSang(g, s * 0.35, s * 0.32, s * 0.1, s * 0.04, 0.3);
    });
  }

  function daSprite(hp, S) {
    return lay('stone' + hp, S, function (g, s) {
      var cx = s / 2, cy = s * 0.52;
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(cx, s * 0.87, s * 0.38, s * 0.07, 0, 0, Math.PI * 2); g.fill();
      g.beginPath();
      var pts = [[0.18, 0.3], [0.38, 0.12], [0.68, 0.14], [0.88, 0.36], [0.86, 0.7], [0.62, 0.88], [0.3, 0.86], [0.12, 0.62]];
      pts.forEach(function (p, i) { if (i === 0) g.moveTo(p[0] * s, p[1] * s); else g.lineTo(p[0] * s, p[1] * s); });
      g.closePath();
      var gr = g.createLinearGradient(0, s * 0.1, s * 0.3, s * 0.9);
      gr.addColorStop(0, hp >= 2 ? '#b0bec5' : '#cfd8dc'); gr.addColorStop(1, hp >= 2 ? '#455a64' : '#78909c');
      g.fillStyle = gr; g.fill(); g.lineJoin = 'round';
      g.lineWidth = s * 0.03; g.strokeStyle = '#37474f'; g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.3)'; g.beginPath(); g.moveTo(0.2 * s, 0.31 * s); g.lineTo(0.38 * s, 0.15 * s); g.lineTo(0.6 * s, 0.17 * s); g.lineTo(0.38 * s, 0.26 * s); g.fill();
      // chữ phù văn phát sáng
      g.save(); g.shadowColor = '#4dd0e1'; g.shadowBlur = s * 0.12;
      g.strokeStyle = '#80deea'; g.lineWidth = s * 0.045; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx, cy - s * 0.18); g.lineTo(cx, cy + s * 0.18);
      g.moveTo(cx - s * 0.13, cy - s * 0.06); g.lineTo(cx, cy + s * 0.04); g.lineTo(cx + s * 0.13, cy - s * 0.06);
      g.stroke();
      if (hp >= 2) { g.beginPath(); g.arc(cx, cy, s * 0.24, 0, Math.PI * 2); g.lineWidth = s * 0.025; g.stroke(); }
      g.restore();
    });
  }

  function quaTangSprite(S) {
    return lay('gift', S, function (g, s) {
      var m = s * 0.12, w = s - 2 * m;
      g.fillStyle = 'rgba(0,0,0,0.22)'; g.beginPath(); g.ellipse(s / 2, s * 0.88, s * 0.38, s * 0.07, 0, 0, Math.PI * 2); g.fill();
      oVuong(g, m, m + s * 0.12, w, w - s * 0.1, s * 0.06);
      var gr = g.createLinearGradient(0, m, 0, s - m); gr.addColorStop(0, '#ef5350'); gr.addColorStop(1, '#b71c1c');
      g.fillStyle = gr; g.fill(); g.lineWidth = s * 0.025; g.strokeStyle = '#7f1010'; g.stroke();
      oVuong(g, m - s * 0.03, m + s * 0.08, w + s * 0.06, s * 0.14, s * 0.04);
      g.fillStyle = '#e53935'; g.fill(); g.stroke();
      g.fillStyle = '#ffd54f'; g.fillRect(s / 2 - s * 0.055, m + s * 0.08, s * 0.11, w);
      g.strokeStyle = '#ff8f00'; g.lineWidth = s * 0.02; g.strokeRect(s / 2 - s * 0.055, m + s * 0.08, s * 0.11, w);
      // nơ
      g.fillStyle = '#ffd54f'; g.strokeStyle = '#ff8f00';
      g.beginPath(); g.ellipse(s / 2 - s * 0.12, m + s * 0.03, s * 0.12, s * 0.07, -0.4, 0, Math.PI * 2); g.fill(); g.stroke();
      g.beginPath(); g.ellipse(s / 2 + s * 0.12, m + s * 0.03, s * 0.12, s * 0.07, 0.4, 0, Math.PI * 2); g.fill(); g.stroke();
      tron(g, s / 2, m + s * 0.06, s * 0.05); g.fill(); g.stroke();
      bongSang(g, m + s * 0.15, m + s * 0.32, s * 0.06, s * 0.12, 0.3);
    });
  }

  function hatSprite(S) {
    return lay('seed', S, function (g, s) {
      var cx = s / 2, cy = s * 0.55;
      bong(g, s, 0.25);
      g.beginPath();
      g.moveTo(cx, cy - s * 0.32);
      g.bezierCurveTo(cx + s * 0.32, cy - s * 0.2, cx + s * 0.34, cy + s * 0.3, cx, cy + s * 0.3);
      g.bezierCurveTo(cx - s * 0.34, cy + s * 0.3, cx - s * 0.32, cy - s * 0.2, cx, cy - s * 0.32);
      var gr = g.createRadialGradient(cx - s * 0.1, cy - s * 0.1, s * 0.03, cx, cy, s * 0.36);
      gr.addColorStop(0, '#c77d43'); gr.addColorStop(0.6, '#8a4b1e'); gr.addColorStop(1, '#4e2508');
      g.fillStyle = gr; g.fill(); g.lineWidth = s * 0.025; g.strokeStyle = '#3e1d05'; g.stroke();
      // phần đáy sáng
      g.beginPath(); g.ellipse(cx, cy + s * 0.2, s * 0.22, s * 0.09, 0, 0, Math.PI * 2);
      g.fillStyle = '#e8c79a'; g.fill();
      bongSang(g, cx - s * 0.1, cy - s * 0.12, s * 0.06, s * 0.12, 0.45);
      // mặt cười nhỏ
      g.fillStyle = '#2b1404'; tron(g, cx - s * 0.08, cy - s * 0.02, s * 0.025); g.fill(); tron(g, cx + s * 0.08, cy - s * 0.02, s * 0.025); g.fill();
      g.strokeStyle = '#2b1404'; g.lineWidth = s * 0.018; g.beginPath(); g.arc(cx, cy + s * 0.03, s * 0.05, 0.3, Math.PI - 0.3); g.stroke();
    });
  }

  // vị trí mắt (theo tỉ lệ kích thước quả) cho từng loại quả
  var MAT_Y = [0.06, 0.05, 0.04, 0.12, 0.07, 0.13];
  function veMat(g, p, x, y, s, t) {
    var chop = ((t + p.id * 0.731) % 4.3) < 0.13;
    var dx = s * 0.095, r = s * 0.042, nhin = Math.sin(t * 0.7 + p.id) * s * 0.01;
    g.save();
    if (chop) {
      g.strokeStyle = 'rgba(40,20,10,0.85)'; g.lineWidth = Math.max(1, s * 0.022); g.lineCap = 'round';
      g.beginPath(); g.moveTo(x - dx - r, y); g.lineTo(x - dx + r, y); g.moveTo(x + dx - r, y); g.lineTo(x + dx + r, y); g.stroke();
    } else {
      g.fillStyle = 'rgba(35,18,8,0.9)';
      g.beginPath(); g.ellipse(x - dx + nhin, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(x + dx + nhin, y, r * 0.85, r * 1.15, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff';
      g.beginPath(); g.arc(x - dx + nhin - r * 0.3, y - r * 0.45, r * 0.38, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x + dx + nhin - r * 0.3, y - r * 0.45, r * 0.38, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(40,20,10,0.8)'; g.lineWidth = Math.max(1, s * 0.02); g.lineCap = 'round';
    g.beginPath(); g.arc(x + nhin, y + s * 0.045, s * 0.04, 0.25, Math.PI - 0.25); g.stroke();
    g.fillStyle = 'rgba(255,110,110,0.35)';
    g.beginPath(); g.arc(x - dx * 1.7, y + s * 0.05, r * 0.9, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.arc(x + dx * 1.7, y + s * 0.05, r * 0.9, 0, Math.PI * 2); g.fill();
    g.restore();
  }
  function veSao4(g, x, y, s) {
    g.beginPath(); g.moveTo(x, y - s * 2); g.quadraticCurveTo(x, y, x + s * 2, y); g.quadraticCurveTo(x, y, x, y + s * 2);
    g.quadraticCurveTo(x, y, x - s * 2, y); g.quadraticCurveTo(x, y, x, y - s * 2); g.fill();
  }

  // Vẽ một quân (piece) với tâm (x,y), kích thước S
  function vePiece(g, p, x, y, S, t, sc) {
    sc = sc == null ? 1 : sc;
    var spr = null, rot = 0, extra = 1;
    if (p.k === 'f') {
      if (p.sp === 'rowS') spr = socSprite(p.c, 'h', S);
      else if (p.sp === 'colS') spr = socSprite(p.c, 'v', S);
      else if (p.sp === 'bomb') { spr = bomSprite(p.c, S); extra = 1 + Math.sin(t * 5) * 0.04; }
      else if (p.sp === 'rainbow') { spr = cauVongSprite(S); rot = t * 1.5; }
      else if (p.sp === 'bee') { spr = ongSprite(p.c, S); extra = 1 + Math.sin(t * 9 + p.id) * 0.03; }
      else spr = quaSprite(p.c, S);
    } else if (p.k === 'seed') spr = hatSprite(S);
    else if (p.k === 'crate') spr = thungSprite(p.hp, S);
    else if (p.k === 'mud') spr = bunSprite(S);
    else if (p.k === 'stone') spr = daSprite(p.hp, S);
    else if (p.k === 'gift') { spr = quaTangSprite(S); extra = 1 + Math.sin(t * 3 + p.id) * 0.02; }
    if (!spr) return;
    var s = S * sc * extra;
    // quầng sáng quanh quả đặc biệt
    if (p.sp && sc > 0.3) {
      g.save();
      g.globalCompositeOperation = 'lighter';
      var a = 0.25 + Math.sin(t * 4 + p.id) * 0.1;
      var gr = g.createRadialGradient(x, y, 0, x, y, S * 0.6);
      gr.addColorStop(0, 'rgba(255,255,220,' + a + ')'); gr.addColorStop(1, 'rgba(255,255,200,0)');
      g.fillStyle = gr; g.fillRect(x - S * 0.6, y - S * 0.6, S * 1.2, S * 1.2);
      g.restore();
    }
    if (rot) {
      g.save(); g.translate(x, y); g.rotate(rot); g.drawImage(spr, -s / 2, -s / 2, s, s); g.restore();
    } else g.drawImage(spr, x - s / 2, y - s / 2, s, s);
    // mặt cười + chớp mắt cho quả thường
    if (p.k === 'f' && !p.sp && sc > 0.5) veMat(g, p, x, y + MAT_Y[p.c] * s, s, t);
    // lấp lánh quanh quả đặc biệt
    if (p.sp && sc > 0.5) {
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,230,0.9)';
      for (var k = 0; k < 2; k++) {
        var a = t * 1.7 + p.id + k * Math.PI, d = S * 0.42, ss = S * 0.07 * (0.6 + 0.4 * Math.sin(t * 6 + k * 2 + p.id));
        veSao4(g, x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8, ss);
      }
      g.restore();
    }
    if (p.lock) g.drawImage(dayLeoSprite(S), x - S / 2, y - S / 2, S, S);
    if (p.tm > 0) {
      var r = S * 0.18, bx = x + S * 0.26, by = y - S * 0.26;
      var gap = p.tm <= 3;
      g.save();
      g.fillStyle = gap ? '#d32f2f' : '#37474f';
      if (gap) { g.shadowColor = '#ff5252'; g.shadowBlur = S * 0.15 * (1 + Math.sin(t * 10)); }
      tron(g, bx, by, r); g.fill();
      g.shadowBlur = 0;
      g.lineWidth = S * 0.03; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(S * 0.22) + 'px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(p.tm, bx, by + S * 0.01);
      g.restore();
    }
  }

  G.HV = {
    xoaCache: xoaCache, vePiece: vePiece, quaSprite: quaSprite, bangSprite: bangSprite,
    socSprite: socSprite, bomSprite: bomSprite, cauVongSprite: cauVongSprite, ongSprite: ongSprite,
    thungSprite: thungSprite, bunSprite: bunSprite, daSprite: daSprite, quaTangSprite: quaTangSprite,
    hatSprite: hatSprite, dayLeoSprite: dayLeoSprite, oVuong: oVuong, tron: tron, la: la, veSao4: veSao4,
  };
})(window.VTC = window.VTC || {});
