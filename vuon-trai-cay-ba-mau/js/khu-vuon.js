/* =====================================================================
 * KHU VƯỜN — vẽ 5 khu (khung ảo 1000 × 600), 40 món trang trí với 3 kiểu
 * màu, nhân vật bà Tư và bé Na có hoạt ảnh thở / chớp mắt.
 * ===================================================================== */
(function (G) {
  'use strict';
  var PI = Math.PI;

  // 3 kiểu màu: Mộc mạc, Tươi sáng, Cổ điển
  var BANG_MAU = [
    { i: 0, a: '#b07a43', b: '#6b4423', c: '#e8c48a', d: '#7cb342', e: '#c0392b' },
    { i: 1, a: '#ff7043', b: '#ffca28', c: '#4fc3f7', d: '#ec407a', e: '#ab47bc' },
    { i: 2, a: '#eceff1', b: '#5c6bc0', c: '#90a4ae', d: '#26a69a', e: '#3949ab' },
  ];

  function tron(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, PI * 2); }
  function elip(g, x, y, rx, ry) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, PI * 2); }
  function bongDat(g, x, y, rx) { g.fillStyle = 'rgba(0,0,0,0.18)'; elip(g, x, y, rx, rx * 0.22); g.fill(); }
  function gradDoc(g, y1, y2, m1, m2) { var gr = g.createLinearGradient(0, y1, 0, y2); gr.addColorStop(0, m1); gr.addColorStop(1, m2); return gr; }
  function sang(hex, k) { // làm sáng/tối màu hex
    var n = parseInt(hex.slice(1), 16), r = n >> 16, gg = (n >> 8) & 255, b = n & 255;
    function f(v) { return Math.max(0, Math.min(255, Math.round(k > 0 ? v + (255 - v) * k : v * (1 + k)))); }
    return 'rgb(' + f(r) + ',' + f(gg) + ',' + f(b) + ')';
  }
  function veHoa(g, x, y, r, mau, tam) {
    g.fillStyle = mau;
    for (var i = 0; i < 5; i++) { var a = i * PI * 2 / 5; tron(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * 0.85); g.fill(); }
    g.fillStyle = tam || '#fff176'; tron(g, x, y, r * 0.7); g.fill();
  }
  function tanCay(g, x, y, r, m1, m2) {
    [[0, 0, 1], [-0.7, 0.3, 0.75], [0.7, 0.3, 0.75], [-0.35, -0.5, 0.7], [0.4, -0.45, 0.7]].forEach(function (c) {
      var gr = g.createRadialGradient(x + c[0] * r - r * 0.3, y + c[1] * r - r * 0.35, 0, x + c[0] * r, y + c[1] * r, c[2] * r);
      gr.addColorStop(0, m1); gr.addColorStop(1, m2);
      g.fillStyle = gr; tron(g, x + c[0] * r, y + c[1] * r, c[2] * r); g.fill();
    });
  }
  function than(g, x, y, h, w, m) {
    g.fillStyle = m || '#6b4423';
    g.beginPath(); g.moveTo(x - w, y); g.lineTo(x - w * 0.6, y - h); g.lineTo(x + w * 0.6, y - h); g.lineTo(x + w, y); g.fill();
  }
  function quangSang(g, x, y, r, mau, a) {
    g.save(); g.globalCompositeOperation = 'lighter';
    var gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, mau.replace('A', a)); gr.addColorStop(1, mau.replace('A', 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
  }
  function cayTraiCay(g, x, y, P, mauQua, t, lang) {
    bongDat(g, x, y, 70);
    than(g, x, y, 110, 14, ['#6b4423', '#8d5a2b', '#5d4037'][P.i || 0]);
    var laC = [['#9ccc65', '#33691e'], ['#c5e17a', '#5f8f1f'], ['#81c784', '#1b5e20']][P.i || 0];
    var laD = [['#f8bbd0', '#d81b60'], ['#ffcdd2', '#e53935'], ['#fce4ec', '#ad1457']][P.i || 0];
    tanCay(g, x, y - 150, 70, lang ? laD[0] : laC[0], lang ? laD[1] : laC[1]);
    for (var i = 0; i < 11; i++) {
      var a = i * 2.39, d = 18 + (i % 4) * 14, qx = x + Math.cos(a) * d * 1.2, qy = y - 150 + Math.sin(a) * d * 0.9 + Math.sin(t * 2 + i) * 1.5;
      if (typeof mauQua === 'function') mauQua(g, qx, qy, i);
      else { g.fillStyle = mauQua; tron(g, qx, qy, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,0.5)'; tron(g, qx - 2, qy - 2, 2); g.fill(); }
    }
  }

  // ======================= 40 MÓN TRANG TRÍ =======================
  // Mỗi hàm: (g, P bảng màu, t thời gian, x, y vị trí gốc)
  var VE = {
    // ---------- Khu 1: Sân Trước Nhà ----------
    loiDi: function (g, P, t, x, y) {
      for (var i = 0; i < 9; i++) {
        var yy = 345 + i * i * 3.4 + i * 4, s = 0.4 + i * 0.09;
        [-1, 1].forEach(function (k) {
          var xx = x + k * 22 * s + (i % 2) * 6 * k;
          g.fillStyle = 'rgba(0,0,0,0.15)'; elip(g, xx, yy + 4 * s, 26 * s, 10 * s); g.fill();
          g.fillStyle = gradDoc(g, yy - 10 * s, yy + 10 * s, sang(P.c, 0.3), sang(P.c, -0.25)); elip(g, xx, yy, 24 * s, 10 * s); g.fill();
        });
      }
    },
    hangRao: function (g, P, t, x, y) {
      var m = P.a;
      g.strokeStyle = sang(m, -0.35); g.lineWidth = 2;
      [[50, 430], [570, 950]].forEach(function (seg) {
        g.fillStyle = m;
        g.fillRect(seg[0], y - 42, seg[1] - seg[0], 8); g.fillRect(seg[0], y - 20, seg[1] - seg[0], 8);
        for (var xx = seg[0]; xx <= seg[1]; xx += 26) {
          g.fillStyle = gradDoc(g, y - 60, y, sang(m, 0.25), sang(m, -0.2));
          g.beginPath(); g.moveTo(xx - 7, y); g.lineTo(xx - 7, y - 52); g.lineTo(xx, y - 62); g.lineTo(xx + 7, y - 52); g.lineTo(xx + 7, y); g.fill(); g.stroke();
        }
      });
    },
    cong: function (g, P, t, x, y) {
      var m = P.a;
      g.fillStyle = gradDoc(g, y - 120, y, sang(m, 0.2), sang(m, -0.3));
      g.fillRect(x - 70, y - 115, 16, 115); g.fillRect(x + 54, y - 115, 16, 115);
      g.fillStyle = P.e;
      g.beginPath(); g.moveTo(x - 90, y - 112); g.quadraticCurveTo(x, y - 150, x + 90, y - 112); g.lineTo(x + 90, y - 100); g.quadraticCurveTo(x, y - 135, x - 90, y - 100); g.fill();
      g.fillStyle = sang(m, -0.1);
      for (var k = -1; k <= 1; k += 2) {
        g.save(); g.translate(x + k * 27, y);
        g.fillRect(-26, -80, 52, 80);
        g.strokeStyle = sang(m, -0.45); g.lineWidth = 2; g.strokeRect(-26, -80, 52, 80);
        g.beginPath(); g.moveTo(-26, -40); g.lineTo(26, -40); g.stroke();
        g.restore();
      }
      g.fillStyle = P.b; tron(g, x - 8, y - 42, 3); g.fill(); tron(g, x + 8, y - 42, 3); g.fill();
      // biển tên
      g.fillStyle = '#fff8e1'; g.fillRect(x - 40, y - 138, 80, 18); g.strokeStyle = P.b; g.strokeRect(x - 40, y - 138, 80, 18);
      g.fillStyle = '#5d4037'; g.font = 'bold 12px system-ui'; g.textAlign = 'center'; g.fillText('Nhà Bà Tư', x, y - 125);
    },
    chauHoa: function (g, P, t, x, y) {
      [x - 40, x + 40].forEach(function (xx, i) {
        bongDat(g, xx, y + 2, 30);
        g.fillStyle = gradDoc(g, y - 40, y, sang(P.a, 0.2), sang(P.a, -0.3));
        g.beginPath(); g.moveTo(xx - 26, y - 40); g.lineTo(xx + 26, y - 40); g.lineTo(xx + 18, y); g.lineTo(xx - 18, y); g.fill();
        g.fillStyle = sang(P.a, -0.2); g.fillRect(xx - 29, y - 46, 58, 8);
        tanCay(g, xx, y - 58, 18, '#9ccc65', '#2e7d32');
        for (var k = 0; k < 5; k++) veHoa(g, xx - 18 + k * 9, y - 66 + Math.sin(t * 2 + k + i) * 1.5 - (k % 2) * 10, 4, [P.d, P.b, P.e][k % 3]);
      });
    },
    hopThu: function (g, P, t, x, y) {
      bongDat(g, x, y, 20);
      g.fillStyle = '#5d4037'; g.fillRect(x - 4, y - 60, 8, 60);
      g.fillStyle = gradDoc(g, y - 95, y - 55, sang(P.e, 0.25), sang(P.e, -0.25));
      g.beginPath(); g.moveTo(x - 24, y - 58); g.lineTo(x - 24, y - 82); g.quadraticCurveTo(x - 24, y - 96, x, y - 96); g.quadraticCurveTo(x + 24, y - 96, x + 24, y - 82); g.lineTo(x + 24, y - 58); g.fill();
      g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(x - 14, y - 82, 28, 4);
      var a = Math.sin(t * 1.5) * 0.15;
      g.save(); g.translate(x + 24, y - 80); g.rotate(-0.3 + a); g.fillStyle = P.b; g.fillRect(0, -2, 4, 22); g.fillRect(0, -2, 14, 9); g.restore();
    },
    gheDa: function (g, P, t, x, y) {
      bongDat(g, x, y + 4, 60);
      g.fillStyle = sang(P.c, -0.3); g.fillRect(x - 46, y - 24, 14, 24); g.fillRect(x + 32, y - 24, 14, 24);
      g.fillStyle = gradDoc(g, y - 36, y - 20, sang(P.c, 0.3), sang(P.c, -0.1));
      g.beginPath(); g.moveTo(x - 60, y - 22); g.lineTo(x - 55, y - 36); g.lineTo(x + 55, y - 36); g.lineTo(x + 60, y - 22); g.fill();
      g.strokeStyle = sang(P.c, -0.4); g.lineWidth = 1.5; g.stroke();
    },
    denLong: function (g, P, t, x, y) {
      g.fillStyle = '#4e342e'; g.fillRect(x - 3, y - 120, 6, 120);
      g.fillRect(x, y - 118, 30, 4);
      var sw = Math.sin(t * 1.3) * 0.08;
      g.save(); g.translate(x + 28, y - 114); g.rotate(sw);
      g.strokeStyle = '#4e342e'; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 10); g.stroke();
      quangSang(g, 0, 30, 70, 'rgba(255,200,90,A)', 0.45 + Math.sin(t * 3) * 0.08);
      g.fillStyle = gradDoc(g, 10, 50, sang(P.e, 0.3), P.e);
      elip(g, 0, 30, 18, 22); g.fill();
      g.strokeStyle = P.b; g.lineWidth = 2; for (var k = -1; k <= 1; k++) { g.beginPath(); g.ellipse(0, 30, Math.abs(k) * 12 + 3, 22, 0, -PI / 2, PI / 2); g.stroke(); }
      g.fillStyle = P.b; g.fillRect(-10, 8, 20, 5); g.fillRect(-10, 49, 20, 5);
      g.strokeStyle = P.b; g.beginPath(); g.moveTo(0, 54); g.lineTo(0, 66); g.stroke();
      g.restore();
    },
    gieng: function (g, P, t, x, y) {
      bongDat(g, x, y, 55);
      g.fillStyle = gradDoc(g, y - 50, y, sang(P.c, 0.2), sang(P.c, -0.35));
      g.fillRect(x - 45, y - 45, 90, 45);
      g.strokeStyle = sang(P.c, -0.5); g.lineWidth = 1.2;
      for (var r = 0; r < 3; r++) for (var c = 0; c < 5; c++) g.strokeRect(x - 45 + c * 18 + (r % 2) * 9, y - 45 + r * 15, 18, 15);
      g.fillStyle = '#1e3a4a'; elip(g, x, y - 45, 45, 10); g.fill();
      g.fillStyle = '#5d4037'; g.fillRect(x - 42, y - 120, 7, 75); g.fillRect(x + 35, y - 120, 7, 75);
      g.fillStyle = P.e; g.beginPath(); g.moveTo(x - 62, y - 112); g.lineTo(x, y - 150); g.lineTo(x + 62, y - 112); g.fill();
      g.strokeStyle = '#3e2723'; g.lineWidth = 2; g.beginPath(); g.moveTo(x, y - 112); g.lineTo(x, y - 70 + Math.sin(t) * 4); g.stroke();
      g.fillStyle = P.a; g.fillRect(x - 9, y - 72 + Math.sin(t) * 4, 18, 14);
    },

    // ---------- Khu 2: Ao Sen ----------
    matAo: function (g, P, t, x, y) {
      var gr = g.createRadialGradient(x, y, 20, x, y, 300);
      gr.addColorStop(0, sang(P.c, 0.3)); gr.addColorStop(1, sang(P.c, -0.35));
      g.fillStyle = gr; elip(g, x, y, 300, 85); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.45)'; g.lineWidth = 2;
      for (var i = 0; i < 4; i++) {
        var k = (t * 0.3 + i / 4) % 1;
        g.globalAlpha = 1 - k; elip(g, x - 100 + i * 70, y - 10 + (i % 2) * 25, 10 + k * 40, 3 + k * 10); g.stroke();
      }
      g.globalAlpha = 1;
    },
    daVen: function (g, P, t, x, y) {
      for (var i = 0; i < 16; i++) {
        var a = PI * 0.05 + i / 15 * PI * 0.9, xx = 500 + Math.cos(a) * 310, yy = 430 + Math.sin(a) * 92;
        g.fillStyle = gradDoc(g, yy - 14, yy + 10, sang(P.c, 0.35), sang(P.c, -0.3));
        elip(g, xx, yy, 22 + (i % 3) * 5, 12); g.fill();
      }
    },
    hoaSen: function (g, P, t, x, y) {
      [[-160, 0], [-60, 30], [60, -15], [170, 20], [-220, 25], [240, -5]].forEach(function (p, i) {
        var xx = 500 + p[0], yy = 430 + p[1];
        g.fillStyle = '#4caf50'; g.beginPath(); g.ellipse(xx, yy, 26, 10, 0, 0.35, PI * 2 - 0.1); g.lineTo(xx, yy); g.fill();
        if (i % 2 === 0) {
          var b = Math.sin(t * 1.5 + i) * 2;
          g.fillStyle = P.d === '#7cb342' ? '#f48fb1' : P.d;
          for (var k = -2; k <= 2; k++) { g.save(); g.translate(xx, yy - 6 + b); g.rotate(k * 0.4); elip(g, 0, -10, 6, 13); g.fill(); g.restore(); }
          g.fillStyle = '#fff59d'; tron(g, xx, yy - 6 + b, 4); g.fill();
        }
      });
    },
    cauTre: function (g, P, t, x, y) {
      g.strokeStyle = sang(P.a, -0.35); g.lineWidth = 3;
      for (var k = 0; k <= 10; k++) {
        var xx = x - 140 + k * 28, yy = y - Math.sin(k / 10 * PI) * 40;
        g.fillStyle = gradDoc(g, yy - 6, yy + 8, sang(P.a, 0.3), sang(P.a, -0.2));
        g.fillRect(xx - 12, yy - 6, 24, 12); g.strokeRect(xx - 12, yy - 6, 24, 12);
        if (k % 2 === 0) { g.fillStyle = sang(P.a, -0.25); g.fillRect(xx - 2, yy, 4, 30 + Math.sin(k / 10 * PI) * 30); }
      }
      g.strokeStyle = sang(P.a, -0.1); g.lineWidth = 4; g.beginPath();
      for (k = 0; k <= 10; k++) { var x2 = x - 140 + k * 28, y2 = y - Math.sin(k / 10 * PI) * 40 - 28; if (k) g.lineTo(x2, y2); else g.moveTo(x2, y2); }
      g.stroke();
    },
    caKoi: function (g, P, t, x, y) {
      for (var i = 0; i < 5; i++) {
        var a = t * 0.5 + i * 1.26, xx = 500 + Math.cos(a) * (150 + i * 20), yy = 440 + Math.sin(a) * 35;
        g.save(); g.translate(xx, yy); g.rotate(a + PI / 2);
        g.fillStyle = [P.a, P.b, '#ffffff', P.e, '#ff8a65'][i];
        elip(g, 0, 0, 12, 5); g.fill();
        g.beginPath(); g.moveTo(-10, 0); g.lineTo(-20, -6 + Math.sin(t * 8 + i) * 2); g.lineTo(-20, 6 + Math.sin(t * 8 + i) * 2); g.fill();
        g.restore();
      }
    },
    cayLieu: function (g, P, t, x, y) {
      bongDat(g, x, y, 70);
      than(g, x, y, 150, 16, sang(P.b, -0.2));
      tanCay(g, x, y - 170, 55, '#aed581', '#558b2f');
      g.strokeStyle = '#8bc34a'; g.lineWidth = 2.5;
      for (var i = 0; i < 22; i++) {
        var sx = x - 80 + i * 7.5, sw = Math.sin(t * 1.2 + i * 0.4) * 6;
        g.beginPath(); g.moveTo(sx, y - 190); g.quadraticCurveTo(sx + sw, y - 130, sx + sw * 1.5, y - 60 - (i % 4) * 12); g.stroke();
      }
    },
    denDa: function (g, P, t, x, y) {
      bongDat(g, x, y, 30);
      var m = P.c;
      g.fillStyle = gradDoc(g, y - 30, y, sang(m, 0.2), sang(m, -0.3)); g.fillRect(x - 14, y - 30, 28, 30);
      g.fillRect(x - 22, y - 36, 44, 8);
      quangSang(g, x, y - 52, 60, 'rgba(255,210,120,A)', 0.5 + Math.sin(t * 4) * 0.1);
      g.fillStyle = '#ffe082'; g.fillRect(x - 12, y - 62, 24, 24);
      g.strokeStyle = sang(m, -0.4); g.lineWidth = 4; g.strokeRect(x - 14, y - 64, 28, 28);
      g.fillStyle = sang(m, -0.1); g.beginPath(); g.moveTo(x - 30, y - 64); g.lineTo(x, y - 86); g.lineTo(x + 30, y - 64); g.fill();
      tron(g, x, y - 90, 5); g.fill();
    },
    choiCau: function (g, P, t, x, y) {
      g.fillStyle = sang(P.a, -0.35);
      [-50, -15, 20, 50].forEach(function (k) { g.fillRect(x + k - 3, y - 20, 6, 110); });
      g.fillStyle = gradDoc(g, y - 30, y - 15, sang(P.a, 0.2), sang(P.a, -0.2)); g.fillRect(x - 65, y - 30, 130, 14);
      g.fillStyle = sang(P.a, 0.1); g.fillRect(x - 55, y - 90, 110, 60);
      g.fillStyle = '#3e2723'; g.fillRect(x - 15, y - 75, 30, 45);
      g.fillStyle = P.e; g.beginPath(); g.moveTo(x - 75, y - 86); g.lineTo(x, y - 135); g.lineTo(x + 75, y - 86); g.fill();
      g.strokeStyle = '#5d4037'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 60, y - 30); g.lineTo(x - 140, y - 90); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x - 140, y - 90); g.lineTo(x - 140, y + 60 + Math.sin(t * 2) * 3); g.stroke();
      g.fillStyle = '#ff5252'; tron(g, x - 140, y + 60 + Math.sin(t * 2) * 3, 4); g.fill();
    },

    // ---------- Khu 3: Vườn Cây Ăn Trái ----------
    cayTao: function (g, P, t, x, y) { cayTraiCay(g, x, y, P, '#e53935', t); },
    cayCam: function (g, P, t, x, y) { cayTraiCay(g, x, y, P, '#fb8c00', t); },
    cayKhe: function (g, P, t, x, y) { cayTraiCay(g, x, y, P, '#fdd835', t); },
    gianNho: function (g, P, t, x, y) {
      g.fillStyle = sang(P.a, -0.2);
      [-70, 70].forEach(function (k) { g.fillRect(x + k - 5, y - 150, 10, 150); });
      g.fillRect(x - 85, y - 158, 170, 10);
      tanCay(g, x - 35, y - 160, 32, '#9ccc65', '#33691e'); tanCay(g, x + 35, y - 160, 32, '#9ccc65', '#33691e');
      for (var b = 0; b < 4; b++) {
        var bx = x - 55 + b * 36, by = y - 128 + Math.sin(t * 1.4 + b) * 1.5;
        for (var k = 0; k < 6; k++) {
          var px = bx + [-6, 0, 6, -3, 3, 0][k], py = by + [0, 0, 0, 9, 9, 18][k];
          g.fillStyle = '#7b1fa2'; tron(g, px, py, 6); g.fill(); g.fillStyle = 'rgba(255,255,255,0.4)'; tron(g, px - 2, py - 2, 2); g.fill();
        }
      }
    },
    thang: function (g, P, t, x, y) {
      g.save(); g.translate(x, y); g.rotate(-0.25);
      g.fillStyle = P.a; g.fillRect(-28, -150, 8, 150); g.fillRect(20, -150, 8, 150);
      for (var k = 0; k < 6; k++) g.fillRect(-24, -20 - k * 24, 48, 6);
      g.restore();
    },
    xeCut: function (g, P, t, x, y) {
      bongDat(g, x, y, 55);
      g.strokeStyle = '#5d4037'; g.lineWidth = 5; g.beginPath(); g.moveTo(x - 10, y - 30); g.lineTo(x + 70, y - 10); g.stroke();
      g.fillStyle = gradDoc(g, y - 60, y - 20, sang(P.e, 0.3), sang(P.e, -0.2));
      g.beginPath(); g.moveTo(x - 60, y - 55); g.lineTo(x + 30, y - 55); g.lineTo(x + 10, y - 22); g.lineTo(x - 45, y - 22); g.fill();
      ['#e53935', '#fdd835', '#7cb342', '#fb8c00'].forEach(function (m, i) { g.fillStyle = m; tron(g, x - 40 + i * 18, y - 58, 9); g.fill(); });
      g.fillStyle = '#333'; tron(g, x - 40, y - 12, 13); g.fill(); g.fillStyle = '#9e9e9e'; tron(g, x - 40, y - 12, 5); g.fill();
    },
    buNhin: function (g, P, t, x, y) {
      var sw = Math.sin(t * 1.5) * 0.05;
      g.save(); g.translate(x, y); g.rotate(sw);
      g.fillStyle = '#6d4c41'; g.fillRect(-4, -150, 8, 150); g.fillRect(-55, -110, 110, 7);
      g.fillStyle = P.e; g.beginPath(); g.moveTo(-40, -112); g.lineTo(40, -112); g.lineTo(30, -50); g.lineTo(-30, -50); g.fill();
      g.fillStyle = P.b; g.fillRect(-8, -100, 16, 40);
      g.fillStyle = '#ffe0b2'; tron(g, 0, -130, 20); g.fill();
      g.fillStyle = '#333'; tron(g, -7, -133, 2.5); g.fill(); tron(g, 7, -133, 2.5); g.fill();
      g.strokeStyle = '#333'; g.beginPath(); g.arc(0, -128, 8, 0.3, PI - 0.3); g.stroke();
      g.fillStyle = '#d7a74e'; g.beginPath(); g.moveTo(-34, -145); g.lineTo(34, -145); g.lineTo(14, -150); g.lineTo(0, -172); g.lineTo(-14, -150); g.fill();
      g.strokeStyle = '#e6c36a'; g.lineWidth = 2;
      [-55, 55].forEach(function (k) { for (var j = 0; j < 4; j++) { g.beginPath(); g.moveTo(k, -106); g.lineTo(k + (k > 0 ? 8 : -8), -98 + j * 4); g.stroke(); } });
      g.restore();
    },
    roQua: function (g, P, t, x, y) {
      bongDat(g, x, y, 50);
      var hv = G.HV;
      for (var i = 0; i < 6; i++) {
        var spr = hv ? hv.quaSprite(i, 40) : null;
        if (spr) g.drawImage(spr, x - 50 + (i % 3) * 30 + (i > 2 ? 15 : 0), y - 60 - (i > 2 ? 16 : 0), 36, 36);
      }
      g.fillStyle = gradDoc(g, y - 35, y, sang(P.a, 0.2), sang(P.a, -0.3));
      g.beginPath(); g.moveTo(x - 50, y - 35); g.lineTo(x + 50, y - 35); g.lineTo(x + 38, y); g.lineTo(x - 38, y); g.fill();
      g.strokeStyle = sang(P.a, -0.45); g.lineWidth = 1.5;
      for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 48 + k * 2, y - 26 + k * 9); g.lineTo(x + 48 - k * 2, y - 26 + k * 9); g.stroke(); }
    },

    // ---------- Khu 4: Nhà Kính Hoa ----------
    khungKinh: function (g, P, t, x, y) {
      var w = 360, h = 170, x0 = x - w / 2, y0 = y + 40 - h;
      g.fillStyle = 'rgba(210,240,255,0.35)'; g.fillRect(x0, y0, w, h);
      g.beginPath(); g.moveTo(x0 - 10, y0); g.lineTo(x, y0 - 80); g.lineTo(x0 + w + 10, y0); g.closePath(); g.fill();
      g.strokeStyle = P.a === '#eceff1' ? '#ffffff' : P.a; g.lineWidth = 5;
      g.strokeRect(x0, y0, w, h);
      for (var k = 1; k < 8; k++) { g.beginPath(); g.moveTo(x0 + w * k / 8, y0); g.lineTo(x0 + w * k / 8, y0 + h); g.stroke(); }
      g.beginPath(); g.moveTo(x0 - 10, y0); g.lineTo(x, y0 - 80); g.lineTo(x0 + w + 10, y0); g.stroke();
      g.lineWidth = 2; for (k = 1; k < 6; k++) { g.beginPath(); g.moveTo(x0 + k * w / 12, y0 - k * 80 / 6); g.lineTo(x0 + k * w / 12, y0); g.stroke(); g.beginPath(); g.moveTo(x0 + w - k * w / 12, y0 - k * 80 / 6); g.lineTo(x0 + w - k * w / 12, y0); g.stroke(); }
      g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,255,255,0.18)';
      g.beginPath(); g.moveTo(x0 + 20, y0 + 10); g.lineTo(x0 + 60, y0 + 10); g.lineTo(x0 + 20, y0 + 70); g.fill(); g.restore();
    },
    keCay: function (g, P, t, x, y) {
      g.fillStyle = P.a === '#eceff1' ? '#b0bec5' : P.a;
      g.fillRect(x - 120, y - 70, 6, 70); g.fillRect(x + 114, y - 70, 6, 70);
      g.fillRect(x - 124, y - 40, 248, 6); g.fillRect(x - 124, y - 74, 248, 6);
      for (var r = 0; r < 2; r++) for (var k = 0; k < 6; k++) {
        var px = x - 100 + k * 40, py = y - 40 - r * 34;
        g.fillStyle = '#d7804e'; g.beginPath(); g.moveTo(px - 10, py - 14); g.lineTo(px + 10, py - 14); g.lineTo(px + 7, py); g.lineTo(px - 7, py); g.fill();
        g.fillStyle = '#66bb6a'; tron(g, px, py - 20, 9); g.fill();
        veHoa(g, px, py - 24, 3, [P.d, P.b, P.e, '#fff'][(k + r) % 4]);
      }
    },
    hoaHong: function (g, P, t, x, y) {
      for (var i = 0; i < 3; i++) {
        var bx = x - 60 + i * 60;
        tanCay(g, bx, y - 22, 26, '#81c784', '#1b5e20');
        for (var k = 0; k < 5; k++) {
          var hx = bx - 18 + k * 9, hy = y - 30 - (k % 2) * 14 + Math.sin(t * 2 + k) * 1;
          g.fillStyle = ['#e53935', '#ff80ab', '#fafafa'][P.i || 0]; tron(g, hx, hy, 7); g.fill();
          g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.arc(hx, hy, 3.5, 0, PI * 1.5); g.stroke();
        }
      }
    },
    huongDuong: function (g, P, t, x, y) {
      for (var i = 0; i < 4; i++) {
        var bx = x - 60 + i * 40, h = 110 + (i % 2) * 20, sw = Math.sin(t * 1.2 + i) * 5;
        g.strokeStyle = '#558b2f'; g.lineWidth = 4; g.beginPath(); g.moveTo(bx, y); g.quadraticCurveTo(bx, y - h / 2, bx + sw, y - h); g.stroke();
        g.fillStyle = '#7cb342'; g.beginPath(); g.ellipse(bx + 10, y - h / 2, 14, 6, -0.5, 0, PI * 2); g.fill();
        g.fillStyle = '#fdd835';
        for (var k = 0; k < 12; k++) { g.save(); g.translate(bx + sw, y - h); g.rotate(k * PI / 6 + t * 0.2); elip(g, 0, -16, 5, 11); g.fill(); g.restore(); }
        g.fillStyle = '#6d4c41'; tron(g, bx + sw, y - h, 10); g.fill();
      }
    },
    voiTuoi: function (g, P, t, x, y) {
      bongDat(g, x, y, 34);
      g.fillStyle = gradDoc(g, y - 50, y, sang(P.c, 0.3), sang(P.c, -0.3));
      g.beginPath(); g.moveTo(x - 30, y - 50); g.lineTo(x + 25, y - 50); g.lineTo(x + 22, y); g.lineTo(x - 27, y); g.fill();
      g.strokeStyle = sang(P.c, -0.2); g.lineWidth = 6; g.beginPath(); g.moveTo(x + 22, y - 20); g.lineTo(x + 60, y - 60); g.stroke();
      g.beginPath(); g.arc(x - 2, y - 55, 20, PI, 0); g.lineWidth = 4; g.stroke();
      g.fillStyle = 'rgba(120,200,255,0.8)';
      for (var k = 0; k < 6; k++) { var f = (t * 1.5 + k / 6) % 1; tron(g, x + 64 + f * 30, y - 62 + f * f * 60 + (k % 3) * 4, 2.5); g.fill(); }
    },
    xichDu: function (g, P, t, x, y) {
      g.strokeStyle = P.a === '#eceff1' ? '#90a4ae' : P.b; g.lineWidth = 6;
      g.beginPath(); g.moveTo(x - 60, y); g.lineTo(x - 40, y - 150); g.lineTo(x + 40, y - 150); g.lineTo(x + 60, y); g.stroke();
      var a = Math.sin(t * 1.6) * 0.35;
      g.save(); g.translate(x, y - 148); g.rotate(a);
      g.strokeStyle = '#795548'; g.lineWidth = 2; g.beginPath(); g.moveTo(-20, 0); g.lineTo(-20, 110); g.moveTo(20, 0); g.lineTo(20, 110); g.stroke();
      g.fillStyle = P.e; g.fillRect(-28, 108, 56, 8);
      g.restore();
    },
    toChim: function (g, P, t, x, y) {
      g.strokeStyle = '#6d4c41'; g.lineWidth = 8; g.beginPath(); g.moveTo(x + 120, y - 20); g.quadraticCurveTo(x + 40, y, x - 40, y + 10); g.stroke();
      g.fillStyle = '#8d6e63'; elip(g, x, y, 28, 12); g.fill();
      g.strokeStyle = '#5d4037'; g.lineWidth = 1.5; for (var k = 0; k < 6; k++) { g.beginPath(); g.moveTo(x - 26, y - 4 + k * 2); g.lineTo(x + 26, y - 6 + k * 2.5); g.stroke(); }
      for (var i = 0; i < 3; i++) {
        var bx = x - 14 + i * 14, by = y - 12 + Math.abs(Math.sin(t * 4 + i)) * -4;
        g.fillStyle = [P.c, P.b, P.d][i]; tron(g, bx, by, 7); g.fill();
        g.fillStyle = '#000'; tron(g, bx + 2, by - 2, 1.5); g.fill();
        g.fillStyle = '#ffb300'; g.beginPath(); g.moveTo(bx + 6, by); g.lineTo(bx + 11, by + 1); g.lineTo(bx + 6, by + 3); g.fill();
      }
    },
    buom: function (g, P, t, x, y) {
      for (var i = 0; i < 6; i++) {
        var a = t * 0.6 + i * 1.05, bx = x + Math.cos(a) * (90 + i * 25), by = y + Math.sin(a * 1.7) * 40;
        var v = Math.abs(Math.sin(t * 10 + i));
        g.fillStyle = [P.d, P.b, P.c, P.e, '#ff8a65', '#ba68c8'][i];
        elip(g, bx - 6 * v, by, 7 * v, 8); g.fill(); elip(g, bx + 6 * v, by, 7 * v, 8); g.fill();
        g.fillStyle = '#3e2723'; g.fillRect(bx - 1, by - 6, 2, 12);
      }
    },

    // ---------- Khu 5: Chòi Đồi Hoàng Hôn ----------
    bacDa: function (g, P, t, x, y) {
      for (var k = 0; k < 7; k++) {
        var xx = x + k * 32, yy = y - k * 26;
        g.fillStyle = gradDoc(g, yy - 14, yy + 6, sang(P.c, 0.25), sang(P.c, -0.35));
        g.fillRect(xx - 34, yy - 12, 68, 16);
        g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(xx - 34, yy + 2, 68, 3);
      }
    },
    choi: function (g, P, t, x, y) {
      bongDat(g, x, y + 4, 120);
      g.fillStyle = sang(P.a, -0.25);
      [-90, -30, 30, 90].forEach(function (k) { g.fillRect(x + k - 5, y - 110, 10, 112); });
      g.fillStyle = gradDoc(g, y - 10, y + 6, sang(P.a, 0.2), sang(P.a, -0.3)); g.fillRect(x - 110, y - 6, 220, 12);
      g.fillStyle = gradDoc(g, y - 180, y - 100, sang(P.e, 0.25), sang(P.e, -0.3));
      g.beginPath(); g.moveTo(x - 140, y - 98); g.quadraticCurveTo(x - 100, y - 120, x - 60, y - 150); g.lineTo(x, y - 185); g.lineTo(x + 60, y - 150);
      g.quadraticCurveTo(x + 100, y - 120, x + 140, y - 98); g.lineTo(x + 150, y - 110); g.lineTo(x + 120, y - 104); g.lineTo(x - 120, y - 104); g.lineTo(x - 150, y - 110); g.closePath(); g.fill();
      g.fillStyle = P.b; tron(g, x, y - 190, 7); g.fill();
    },
    banTra: function (g, P, t, x, y) {
      bongDat(g, x, y, 50);
      g.fillStyle = sang(P.a, -0.3); g.fillRect(x - 6, y - 40, 12, 40);
      g.fillStyle = gradDoc(g, y - 50, y - 38, sang(P.a, 0.25), sang(P.a, -0.1)); elip(g, x, y - 44, 50, 12); g.fill();
      g.fillStyle = P.c; elip(g, x - 6, y - 62, 16, 12); g.fill(); g.fillRect(x - 12, y - 76, 12, 6);
      g.strokeStyle = P.c; g.lineWidth = 3; g.beginPath(); g.moveTo(x + 8, y - 60); g.lineTo(x + 20, y - 68); g.stroke();
      [x - 32, x + 30].forEach(function (cx) { g.fillStyle = '#fff'; g.fillRect(cx - 6, y - 58, 12, 10); });
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 2;
      for (var k = 0; k < 2; k++) { var f = (t * 0.5 + k / 2) % 1; g.globalAlpha = 1 - f; g.beginPath(); g.moveTo(x + 20, y - 72 - f * 30); g.quadraticCurveTo(x + 26 + Math.sin(t * 3) * 4, y - 82 - f * 30, x + 20, y - 92 - f * 30); g.stroke(); }
      g.globalAlpha = 1;
    },
    coiXay: function (g, P, t, x, y) {
      g.fillStyle = gradDoc(g, y - 170, y, sang(P.a, 0.25), sang(P.a, -0.25));
      g.beginPath(); g.moveTo(x - 35, y); g.lineTo(x - 20, y - 160); g.lineTo(x + 20, y - 160); g.lineTo(x + 35, y); g.fill();
      g.fillStyle = P.e; g.beginPath(); g.moveTo(x - 28, y - 158); g.lineTo(x, y - 190); g.lineTo(x + 28, y - 158); g.fill();
      g.save(); g.translate(x, y - 150); g.rotate(t * 0.8);
      for (var k = 0; k < 4; k++) { g.rotate(PI / 2); g.fillStyle = '#fff8e1'; g.fillRect(4, -10, 80, 20); g.strokeStyle = '#8d6e63'; g.lineWidth = 2; g.strokeRect(4, -10, 80, 20); }
      g.fillStyle = '#5d4037'; tron(g, 0, 0, 8); g.fill();
      g.restore();
    },
    hoaDao: function (g, P, t, x, y) {
      cayTraiCay(g, x, y, P, function (gg, qx, qy, i) { veHoa(gg, qx, qy, 4, i % 2 ? '#fce4ec' : '#f48fb1', '#ffeb3b'); }, t, true);
    },
    denDay: function (g, P, t, x, y) {
      g.strokeStyle = '#3e2723'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x - 300, y); g.quadraticCurveTo(x - 150, y + 50, x, y); g.quadraticCurveTo(x + 150, y + 50, x + 300, y); g.stroke();
      var mau = [P.b, P.d, P.c, P.e, '#ffee58'];
      for (var k = 0; k <= 20; k++) {
        var u = k / 20, seg = u < 0.5 ? u * 2 : (u - 0.5) * 2, x0 = u < 0.5 ? x - 300 : x, xx = x0 + seg * 300;
        var yy = y + 2 * seg * (1 - seg) * 50;
        var a = 0.5 + 0.5 * Math.sin(t * 3 + k);
        quangSang(g, xx, yy + 6, 22, 'rgba(255,220,120,A)', 0.35 * a + 0.15);
        g.fillStyle = mau[k % 5]; tron(g, xx, yy + 6, 4); g.fill();
      }
    },
    dieu: function (g, P, t, x, y) {
      var dx = Math.sin(t * 0.7) * 25, dy = Math.cos(t * 0.9) * 12;
      g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x + dx, y + dy + 30); g.quadraticCurveTo(x - 60, y + 200, x - 200, y + 380); g.stroke();
      g.save(); g.translate(x + dx, y + dy); g.rotate(Math.sin(t) * 0.12);
      g.fillStyle = P.e; g.beginPath(); g.moveTo(0, -40); g.lineTo(30, 0); g.lineTo(0, 30); g.lineTo(-30, 0); g.closePath(); g.fill();
      g.fillStyle = P.b; g.beginPath(); g.moveTo(0, -40); g.lineTo(30, 0); g.lineTo(0, 0); g.fill(); g.beginPath(); g.moveTo(0, 30); g.lineTo(-30, 0); g.lineTo(0, 0); g.fill();
      g.strokeStyle = P.d; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 30);
      for (var k = 1; k < 8; k++) g.lineTo(Math.sin(t * 4 + k) * 8, 30 + k * 10); g.stroke();
      g.restore();
    },
    phaoHoa: function (g, P, t, x, y) {
      var mau = [P.b, P.d, P.c, P.e, '#ffee58', '#ffffff'];
      for (var k = 0; k < 4; k++) {
        var f = (t * 0.35 + k * 0.27) % 1, cx = x - 220 + k * 150 + (k % 2) * 30, cy = y + (k % 2) * 40;
        if (f < 0.25) { g.fillStyle = '#fff'; tron(g, cx, cy + 300 * (1 - f / 0.25), 2.5); g.fill(); continue; }
        var e = (f - 0.25) / 0.75, r = 70 * Math.sqrt(e);
        g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - e;
        for (var j = 0; j < 18; j++) {
          var a = j / 18 * PI * 2;
          g.fillStyle = mau[(j + k) % mau.length];
          tron(g, cx + Math.cos(a) * r, cy + Math.sin(a) * r + e * e * 20, 3); g.fill();
        }
        g.restore();
      }
    },
  };

  // ======================= NỀN TỪNG KHU =======================
  function veNenKhu(g, k) {
    var troi = [['#8fd3f4', '#dff4ff'], ['#7fd1dc', '#e3fbfb'], ['#f9cf7c', '#fff3d4'], ['#f6b3cf', '#fff0f6'], ['#4a2f6b', '#f4a25e']][k];
    g.fillStyle = gradDoc(g, -400, 330, troi[0], troi[1]); g.fillRect(-1000, -800, 3000, 1140);
    // mặt trời
    var sx = k === 4 ? 500 : 820, sy = k === 4 ? 300 : 70;
    var sg = g.createRadialGradient(sx, sy, 0, sx, sy, k === 4 ? 260 : 140);
    sg.addColorStop(0, k === 4 ? 'rgba(255,200,110,0.95)' : 'rgba(255,255,220,0.95)'); sg.addColorStop(0.3, 'rgba(255,230,170,0.35)'); sg.addColorStop(1, 'rgba(255,230,170,0)');
    g.fillStyle = sg; g.fillRect(sx - 300, sy - 300, 600, 600);
    // đồi xa
    var doi = [['#a5d6a7', '#81c784'], ['#9ad3c0', '#6db59b'], ['#d4c27a', '#b49d4c'], ['#cdb0dd', '#a888c2'], ['#6a3f6e', '#41294a']][k];
    G.veDoi(g, 1000, 300, 35, k * 7 + 1, doi[0], doi[1], 600);
    // mặt đất
    var dat = [['#8fd07a', '#5ea64e'], ['#86c99a', '#4f9a6c'], ['#a8c95e', '#76963a'], ['#9bd187', '#5f9e55'], ['#5d4a5e', '#2f2333']][k];
    g.fillStyle = gradDoc(g, 320, 600, dat[0], dat[1]);
    g.beginPath(); g.moveTo(-1000, 330); g.quadraticCurveTo(500, 300, 2000, 330); g.lineTo(2000, 1400); g.lineTo(-1000, 1400); g.fill();
    veCayXa(g, k);
    // cỏ
    var r = G.taoRng(k * 13 + 5);
    g.strokeStyle = k === 4 ? 'rgba(120,90,120,0.6)' : 'rgba(40,110,40,0.45)'; g.lineWidth = 2;
    for (var i = 0; i < 120; i++) { var gx = r() * 1000, gy = 340 + r() * 260; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx - 3, gy - 8); g.moveTo(gx, gy); g.lineTo(gx + 3, gy - 9); g.stroke(); }
    // chi tiết chưa sửa
    if (k === 0) { veNhaBa(g, 160, 330); }
    if (k === 1) { g.fillStyle = gradDoc(g, 345, 515, '#6f7f4a', '#4a5530'); elip(g, 500, 430, 300, 85); g.fill(); g.fillStyle = 'rgba(80,110,40,0.6)'; for (i = 0; i < 25; i++) { elip(g, 280 + r() * 440, 380 + r() * 100, 8 + r() * 10, 3); g.fill(); } }
    if (k === 2) { g.fillStyle = 'rgba(110,80,40,0.35)'; for (i = 0; i < 4; i++) { elip(g, 180 + i * 220, 335, 50, 12); g.fill(); } }
    if (k === 3) { g.fillStyle = 'rgba(120,85,50,0.35)'; g.fillRect(320, 420, 360, 40); }
    if (k === 4) { g.fillStyle = 'rgba(0,0,0,0.1)'; g.beginPath(); g.moveTo(250, 600); g.quadraticCurveTo(450, 300, 750, 360); g.lineTo(1000, 600); g.fill(); }
  }

  // đống đổ nát / cỏ dại ở chỗ chưa sửa
  function veDongDo(g, x, y, id) {
    var r = G.taoRng(id.length * 97 + id.charCodeAt(0));
    g.fillStyle = 'rgba(90,60,30,0.25)'; elip(g, x, y, 46, 12); g.fill();
    for (var i = 0; i < 4; i++) {
      g.save(); g.translate(x - 26 + r() * 52, y - 4 - r() * 8); g.rotate((r() - 0.5) * 1.4);
      g.fillStyle = ['#8d6e63', '#a1887f', '#6d4c41'][i % 3]; g.fillRect(-18, -3, 36, 6);
      g.restore();
    }
    g.strokeStyle = '#5b8f3a'; g.lineWidth = 2.5; g.lineCap = 'round';
    for (var k = 0; k < 7; k++) {
      var gx = x - 36 + r() * 72, h = 8 + r() * 14;
      g.beginPath(); g.moveTo(gx, y + 2); g.quadraticCurveTo(gx + (r() - 0.5) * 10, y - h / 2, gx + (r() - 0.5) * 8, y - h); g.stroke();
    }
  }
  // hàng cây xa ở đường chân trời
  function veCayXa(g, k) {
    var r = G.taoRng(k * 41 + 9);
    var la = [['#9ed58b', '#5a9e4b'], ['#8fd0b0', '#4d9b78'], ['#c3cf6a', '#7f9637'], ['#c9e39a', '#6aa457'], ['#6a4a78', '#38243f']][k];
    for (var i = 0; i < 12; i++) {
      var x = -60 + i * 100 + r() * 50, y = 335 + r() * 10, s2 = 26 + r() * 22;
      g.fillStyle = k === 4 ? '#2a1d30' : '#6b4f33'; g.fillRect(x - 3, y - s2 * 0.6, 6, s2 * 0.6);
      tanCay(g, x, y - s2 * 1.05, s2 * 0.6, la[0], la[1]);
    }
  }

  function veNhaBa(g, x, y) {
    g.fillStyle = gradDoc(g, y - 110, y, '#fff3d6', '#e6cfa1'); g.fillRect(x - 110, y - 100, 220, 100);
    g.fillStyle = gradDoc(g, y - 180, y - 95, '#d0583a', '#8e2f1c');
    g.beginPath(); g.moveTo(x - 135, y - 96); g.lineTo(x - 90, y - 170); g.lineTo(x + 90, y - 170); g.lineTo(x + 135, y - 96); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = 2;
    for (var i = 1; i < 5; i++) { g.beginPath(); g.moveTo(x - 135 + i * 9, y - 96 - i * 15); g.lineTo(x + 135 - i * 9, y - 96 - i * 15); g.stroke(); }
    g.fillStyle = '#6d4c41'; g.fillRect(x - 22, y - 62, 44, 62);
    g.fillStyle = '#ffe9a8'; g.fillRect(x - 85, y - 70, 40, 32); g.fillRect(x + 45, y - 70, 40, 32);
    g.strokeStyle = '#6d4c41'; g.lineWidth = 3; g.strokeRect(x - 85, y - 70, 40, 32); g.strokeRect(x + 45, y - 70, 40, 32);
  }

  // ======================= NHÂN VẬT =======================
  function veBaTu(g, x, y, t) {
    var tho = Math.sin(t * 2) * 1.5, chop = (t % 4) < 0.12;
    bongDat(g, x, y, 26);
    g.fillStyle = '#4e342e'; g.fillRect(x - 14, y - 30, 10, 30); g.fillRect(x + 4, y - 30, 10, 30);
    g.fillStyle = '#795548'; g.beginPath(); g.moveTo(x - 22, y - 82 + tho); g.lineTo(x + 22, y - 82 + tho); g.lineTo(x + 26, y - 26); g.lineTo(x - 26, y - 26); g.fill();
    g.fillStyle = '#a1887f'; g.fillRect(x - 2, y - 80 + tho, 4, 52);
    g.strokeStyle = '#5d4037'; g.lineWidth = 4; g.beginPath(); g.moveTo(x + 30, y); g.lineTo(x + 26, y - 60 + tho); g.stroke();
    g.fillStyle = '#ffe0bd'; tron(g, x + 24, y - 56 + tho, 6); g.fill();
    g.fillStyle = '#ffe0bd'; tron(g, x, y - 100 + tho, 18); g.fill();
    g.fillStyle = '#eeeeee'; g.beginPath(); g.arc(x, y - 104 + tho, 19, PI, 0); g.fill(); tron(g, x, y - 122 + tho, 9); g.fill();
    g.fillStyle = '#333';
    if (chop) { g.fillRect(x - 9, y - 101 + tho, 6, 1.5); g.fillRect(x + 3, y - 101 + tho, 6, 1.5); }
    else { tron(g, x - 6, y - 100 + tho, 2); g.fill(); tron(g, x + 6, y - 100 + tho, 2); g.fill(); }
    g.strokeStyle = '#8d6e63'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 94 + tho, 5, 0.3, PI - 0.3); g.stroke();
    g.fillStyle = 'rgba(255,120,120,0.35)'; tron(g, x - 11, y - 94 + tho, 3.5); g.fill(); tron(g, x + 11, y - 94 + tho, 3.5); g.fill();
  }
  function veBeNa(g, x, y, t) {
    var nhun = Math.abs(Math.sin(t * 3)) * 3, chop = ((t + 1.7) % 3.5) < 0.12;
    bongDat(g, x, y, 18);
    g.fillStyle = '#1565c0'; g.fillRect(x - 10, y - 26 - nhun, 8, 26 + nhun); g.fillRect(x + 2, y - 26 - nhun, 8, 26 + nhun);
    g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(x - 15, y - 62 - nhun); g.lineTo(x + 15, y - 62 - nhun); g.lineTo(x + 18, y - 24 - nhun); g.lineTo(x - 18, y - 24 - nhun); g.fill();
    g.strokeStyle = '#ffe0bd'; g.lineWidth = 5; g.lineCap = 'round';
    var vay = Math.sin(t * 4) * 0.5;
    g.beginPath(); g.moveTo(x + 14, y - 56 - nhun); g.lineTo(x + 26, y - 74 - nhun + vay * 8); g.stroke();
    g.beginPath(); g.moveTo(x - 14, y - 56 - nhun); g.lineTo(x - 22, y - 38 - nhun); g.stroke();
    g.fillStyle = '#ffe0bd'; tron(g, x, y - 78 - nhun, 15); g.fill();
    g.fillStyle = '#3e2723'; g.beginPath(); g.arc(x, y - 82 - nhun, 16, PI * 1.05, PI * 1.95); g.fill();
    tron(g, x - 17, y - 76 - nhun, 6); g.fill(); tron(g, x + 17, y - 76 - nhun, 6); g.fill();
    g.fillStyle = '#ff4081'; tron(g, x - 14, y - 84 - nhun, 3); g.fill(); tron(g, x + 14, y - 84 - nhun, 3); g.fill();
    g.fillStyle = '#333';
    if (chop) { g.fillRect(x - 7, y - 78 - nhun, 5, 1.5); g.fillRect(x + 2, y - 78 - nhun, 5, 1.5); }
    else { tron(g, x - 5, y - 77 - nhun, 2.2); g.fill(); tron(g, x + 5, y - 77 - nhun, 2.2); g.fill(); }
    g.strokeStyle = '#c2185b'; g.lineWidth = 1.5; g.beginPath(); g.arc(x, y - 72 - nhun, 4, 0.2, PI - 0.2); g.stroke();
  }

  // ======================= LỚP KHU VƯỜN =======================
  // trangThai: { [idMon]: chỉ số kiểu (0..2) }   (chưa có = chưa sửa)
  function KhuVuon() {
    this.k = 0; this.panX = 0.5; this.anim = {}; this.hat = []; this.nenCache = null; this.nenKey = '';
  }
  KhuVuon.prototype.tinhKhung = function (W, H) {
    // Khung ảo: vùng quan trọng là y từ 100 đến 600, đặt giữa thanh trên và cụm nút dưới.
    var d = (G.app && G.app.dpr) || 1, doc = H > W;
    var tren = (doc ? 130 : 118) * d, duoi = H - (doc ? 215 : 190) * d;
    var cao = Math.max(100, duoi - tren);
    var s = doc ? W * 1.45 / 1000 : Math.min(W / 1000 * 1.05, cao / 500);
    if (doc) s = Math.min(s, cao / 500 * 1.25);
    var vw = 1000 * s;
    var ox = vw > W ? (W - vw) * this.panX : (W - vw) / 2;
    var oy = tren + (cao - 500 * s) / 2 - 100 * s;
    return { s: s, ox: ox, oy: oy, W: W, H: H };
  };
  KhuVuon.prototype.ve = function (g, W, H, t, dt, trangThai) {
    var kh = this.tinhKhung(W, H), self = this;
    this.kh = kh;
    // nền vẽ sẵn
    var key = this.k + ':' + W + 'x' + H + ':' + this.panX.toFixed(3);
    if (this.nenKey !== key) {
      if (!this.nenCache || this.nenCache.width !== W || this.nenCache.height !== H) {
        this.nenCache = document.createElement('canvas'); this.nenCache.width = W; this.nenCache.height = H;
      }
      var ng = this.nenCache.getContext('2d');
      ng.setTransform(kh.s, 0, 0, kh.s, kh.ox, kh.oy);
      veNenKhu(ng, this.k);
      ng.setTransform(1, 0, 0, 1, 0, 0);
      this.nenKey = key;
    }
    g.drawImage(this.nenCache, 0, 0);
    g.save();
    g.setTransform(kh.s, 0, 0, kh.s, kh.ox, kh.oy);
    var khu = G.KHU_VUON[this.k];
    // sắp xếp theo y để vật gần che vật xa
    var ds = khu.mon.slice().sort(function (a, b) { return a.y - b.y; });
    var nv = false;
    ds.forEach(function (m) {
      if (!nv && m.y > 470) { self._veNhanVat(g, t); nv = true; }
      var v = trangThai[m.id];
      if (v == null) return;
      var an = self.anim[m.id], sc = 1;
      if (an) { var f = Math.min(1, (t - an) / 0.6); sc = f < 1 ? (1 - Math.pow(1 - f, 3)) * (1 + Math.sin(f * PI) * 0.15) : 1; if (f >= 1) delete self.anim[m.id]; }
      g.save();
      if (sc !== 1) { g.translate(m.x, m.y); g.scale(sc, sc); g.translate(-m.x, -m.y); }
      try { VE[m.id](g, BANG_MAU[v] || BANG_MAU[0], t, m.x, m.y); } catch (e) { /* bỏ qua lỗi vẽ một món */ }
      g.restore();
    });
    if (!nv) this._veNhanVat(g, t);
    // điểm đánh dấu món chưa sửa
    var conLai = khu.mon.filter(function (m) { return trangThai[m.id] == null; });
    conLai.forEach(function (m) { if (m.y >= 300) veDongDo(g, m.x, m.y, m.id); });
    conLai.forEach(function (m, i) {
      var p = 1 + Math.sin(t * 3 + i) * 0.08, my = m.y - 40;
      g.save(); g.translate(m.x, my); g.scale(p, p);
      g.fillStyle = 'rgba(0,0,0,0.2)'; elip(g, 0, 40, 18, 5); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.92)'; tron(g, 0, 0, 20); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#ffb300'; g.stroke();
      g.fillStyle = '#ff8f00'; g.font = 'bold 20px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('★', 0, 1);
      g.restore();
    });
    // lấp lánh khi vừa sửa xong
    for (var i = this.hat.length - 1; i >= 0; i--) {
      var h = this.hat[i]; h.t += dt;
      if (h.t > h.life) { this.hat.splice(i, 1); continue; }
      h.x += h.vx * dt; h.y += h.vy * dt; h.vy += 120 * dt;
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = 1 - h.t / h.life;
      g.fillStyle = h.m; g.translate(h.x, h.y); g.rotate(h.t * 5);
      g.fillRect(-h.s, -h.s * 0.25, h.s * 2, h.s * 0.5); g.fillRect(-h.s * 0.25, -h.s, h.s * 0.5, h.s * 2);
      g.restore();
    }
    g.restore();
    return conLai;
  };
  KhuVuon.prototype._veNhanVat = function (g, t) {
    var vt = [[620, 560], [110, 575], [620, 575], [330, 580], [640, 560]][this.k];
    veBaTu(g, vt[0], vt[1], t);
    veBeNa(g, vt[0] + 55, vt[1] + 6, t);
  };
  KhuVuon.prototype.lapLanh = function (m, t) {
    this.anim[m.id] = t;
    for (var i = 0; i < 40; i++) {
      var a = Math.random() * PI * 2, v = 80 + Math.random() * 220;
      this.hat.push({ x: m.x, y: m.y - 50, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, t: 0, life: 0.8 + Math.random() * 0.6, s: 4 + Math.random() * 5, m: ['#fff59d', '#ffffff', '#ffcc80', '#f48fb1'][i % 4] });
    }
  };
  // đổi toạ độ màn hình → toạ độ khung ảo
  KhuVuon.prototype.doiToaDo = function (x, y) {
    if (!this.kh) return null;
    return { x: (x - this.kh.ox) / this.kh.s, y: (y - this.kh.oy) / this.kh.s };
  };
  // Tìm điểm đánh dấu gần chỗ chạm
  KhuVuon.prototype.cham = function (x, y, trangThai) {
    var p = this.doiToaDo(x, y); if (!p) return null;
    var khu = G.KHU_VUON[this.k], best = null, bd = 45;
    khu.mon.forEach(function (m) {
      if (trangThai[m.id] != null) return;
      var d = Math.hypot(p.x - m.x, p.y - (m.y - 40));
      if (d < bd) { bd = d; best = m; }
    });
    return best;
  };

  G.KhuVuon = KhuVuon;
  G.VE_MON = VE;
  G.BANG_MAU_MON = BANG_MAU;
  G.veBaTu = veBaTu; G.veBeNa = veBeNa;
})(window.VTC = window.VTC || {});
