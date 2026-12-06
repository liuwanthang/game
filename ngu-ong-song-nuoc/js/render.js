/* =====================================================================
   NGƯ ÔNG SÔNG NƯỚC — VẼ (Canvas 2D)
   ---------------------------------------------------------------------
   Các phần:
   A. Bố cục màn hình (tính lại khi đổi kích thước / xoay máy)
   B. Bầu trời, mặt trời/trăng, cảnh nền từng vùng
   C. Nước, đáy, cây cỏ
   D. Vẽ cá (dùng chung cho màn chơi, thẻ cá, bách khoa)
   E. Thuyền, ông câu, cần, dây, phao
   F. Hiệu ứng: mưa, tuyết, sét, bọt nước, tia nước
   G. Giao diện vẽ trên canvas: gợi ý, thanh lực ném, thanh căng dây
   ===================================================================== */
(function () {
  var NGO = window.NGO, G = NGO.G;
  var R = NGO.R = {};
  var L = R.L = {};             // bố cục hiện tại
  var fx = R.fx = { parts: [], rain: [], flash: 0, shake: 0, bob: 0, bobV: 0, bang: 0 };

  /* ------------------------- A. BỐ CỤC ------------------------- */
  R.layout = function (W, H, hudH, barH) {
    L.W = W; L.H = H;
    L.k = NGO.clamp(Math.min(W, H) / 620, 0.6, 1.5);       // hệ số co giãn
    L.surf = Math.round(Math.max(hudH + 70 * L.k, H * 0.3)); // mặt nước
    L.bottom = H - barH - 8;                                // đáy (trên thanh nút dưới)
    L.pw = NGO.clamp(W * 0.2, 96, 230);                     // bề ngang thuyền/bến
    L.tipX = L.pw + 18 * L.k;                               // đầu cần câu
    L.tipY = L.surf - 92 * L.k;
    L.x0 = L.tipX + 14; L.x1 = W - 18;                      // vùng mặt nước có thể ném tới
  };
  R.sx = function (x) { return L.x0 + x * (L.x1 - L.x0); };
  R.sy = function (y) { return L.surf + y * (L.bottom - L.surf); };
  R.fishLen = function (cm) { return NGO.clamp(14 + Math.sqrt(cm) * 5, 14, 150) * Math.max(0.8, L.k); };

  /* ---------------------- tiện ích màu ---------------------- */
  function hex(c) { c = c.replace('#', ''); return [parseInt(c.substr(0, 2), 16), parseInt(c.substr(2, 2), 16), parseInt(c.substr(4, 2), 16)]; }
  function mixHex(a, b, t) {
    var A = hex(a), B = hex(b), o = '#';
    for (var i = 0; i < 3; i++) { var v = Math.round(A[i] + (B[i] - A[i]) * t); o += (v < 16 ? '0' : '') + v.toString(16); }
    return o;
  }
  R.mixHex = mixHex;

  // Màu trời theo giờ: [giờ, màu đỉnh, màu chân trời]
  var SKY = [[0, '#0b1030', '#1c2550'], [4.5, '#141a44', '#2a3060'], [5.5, '#4a4a8a', '#f09a7a'], [6.5, '#6a9ad0', '#f8d0a0'],
    [8, '#3f8ad6', '#bfe3ff'], [16, '#3f8ad6', '#c8e8ff'], [17.5, '#6a5a9a', '#f8a868'], [18.6, '#3a2a6a', '#e0706a'],
    [19.5, '#141838', '#3a2f5a'], [24, '#0b1030', '#1c2550']];
  function skyAt(h) {
    for (var i = 0; i < SKY.length - 1; i++) {
      var a = SKY[i], b = SKY[i + 1];
      if (h >= a[0] && h <= b[0]) { var t = (h - a[0]) / (b[0] - a[0]); return [mixHex(a[1], b[1], t), mixHex(a[2], b[2], t)]; }
    }
    return [SKY[0][1], SKY[0][2]];
  }
  // Độ tối ban đêm 0..1
  function darkness(h) {
    if (h >= 7 && h <= 17) return 0;
    if (h > 17 && h < 19.5) return (h - 17) / 2.5 * 0.6;
    if (h >= 19.5 || h < 4.5) return 0.6;
    return 0.6 * (1 - (h - 4.5) / 2.5);
  }
  R.darkness = function () { return darkness(G.save.clock); };
  var WEATHER_DIM = { sun: 0, cloud: 0.12, rain: 0.28, storm: 0.45 };

  /* ---------------------- B. BẦU TRỜI & CẢNH NỀN ---------------------- */
  function drawSky(c, t) {
    var h = G.save.clock, sk = skyAt(h), w = G.save.weather;
    var dim = WEATHER_DIM[w];
    var g = c.createLinearGradient(0, 0, 0, L.surf);
    g.addColorStop(0, mixHex(sk[0], '#5a6270', dim));
    g.addColorStop(1, mixHex(sk[1], '#8a9098', dim));
    c.fillStyle = g; c.fillRect(0, 0, L.W, L.surf + 2);
    // sao đêm
    var dk = darkness(h);
    if (dk > 0.2 && w !== 'storm' && w !== 'rain') {
      c.fillStyle = 'rgba(255,255,240,' + (dk - 0.2) * 1.5 + ')';
      for (var i = 0; i < 40; i++) {
        var sx = (i * 137.5) % L.W, sy = (i * 71.3) % (L.surf * 0.7);
        var tw = 0.6 + 0.4 * Math.sin(t * 2 + i);
        c.fillRect(sx, sy, 1.6 * tw * L.k, 1.6 * tw * L.k);
      }
    }
    // mặt trời (6h–18h) và mặt trăng (18h–6h) đi theo vòng cung
    var isDay = h >= 6 && h < 18;
    var p = isDay ? (h - 6) / 12 : ((h + 6) % 24) / 12;
    var cx = L.W * (0.08 + 0.84 * p), cy = L.surf * (0.85 - Math.sin(p * Math.PI) * 0.65);
    var alpha = w === 'storm' ? 0.15 : w === 'rain' ? 0.35 : w === 'cloud' ? 0.7 : 1;
    c.save(); c.globalAlpha = alpha;
    if (isDay) {
      var sg = c.createRadialGradient(cx, cy, 2, cx, cy, 46 * L.k);
      sg.addColorStop(0, 'rgba(255,250,210,1)'); sg.addColorStop(0.35, 'rgba(255,220,120,0.9)'); sg.addColorStop(1, 'rgba(255,200,80,0)');
      c.fillStyle = sg; c.beginPath(); c.arc(cx, cy, 46 * L.k, 0, 7); c.fill();
    } else {
      c.fillStyle = '#f4f0d8'; c.beginPath(); c.arc(cx, cy, 15 * L.k, 0, 7); c.fill();
      c.fillStyle = mixHex(sk[0], '#5a6270', dim); c.beginPath(); c.arc(cx + 6 * L.k, cy - 4 * L.k, 13 * L.k, 0, 7); c.fill();
    }
    c.restore();
  }

  // Một hình elip tô kín (vẽ riêng để không bị nối đường giữa các elip)
  function blob(c, x, y, rx, ry, rot) {
    c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); c.fill();
  }
  R.blob = blob;

  function drawClouds(c, t) {
    var w = G.save.weather, n = { sun: 3, cloud: 6, rain: 8, storm: 9 }[w];
    var col = { sun: 'rgba(255,255,255,0.85)', cloud: 'rgba(240,244,248,0.85)', rain: 'rgba(150,160,175,0.9)', storm: 'rgba(90,95,110,0.95)' }[w];
    var dk = darkness(G.save.clock);
    c.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var x = ((i * 233 + t * (6 + i % 3 * 3)) % (L.W + 300)) - 150;
      var y = L.surf * (0.12 + (i * 0.17) % 0.45);
      var s = (0.7 + (i % 3) * 0.3) * L.k;
      c.globalAlpha = 1 - dk * 0.6;
      blob(c, x, y, 50 * s, 16 * s);
      blob(c, x - 28 * s, y + 4 * s, 30 * s, 12 * s);
      blob(c, x + 30 * s, y + 3 * s, 34 * s, 13 * s);
      blob(c, x + 5 * s, y - 10 * s, 28 * s, 14 * s);
    }
    c.globalAlpha = 1;
  }

  // Vẽ dãy đồi / núi dạng gợn sóng
  function hills(c, y, amp, freq, col, seed) {
    c.fillStyle = col; c.beginPath(); c.moveTo(0, L.surf + 2);
    for (var x = 0; x <= L.W + 10; x += 10) {
      var v = Math.sin(x * freq + seed) * 0.6 + Math.sin(x * freq * 2.3 + seed * 2) * 0.4;
      c.lineTo(x, y - amp * (0.5 + 0.5 * v));
    }
    c.lineTo(L.W, L.surf + 2); c.closePath(); c.fill();
  }

  function bamboo(c, x, base, hgt) {
    c.strokeStyle = '#4a7a3a'; c.lineWidth = 3 * L.k;
    for (var i = 0; i < 4; i++) {
      var bx = x + i * 6 * L.k, top = base - hgt * (0.8 + 0.2 * Math.sin(i * 3));
      c.beginPath(); c.moveTo(bx, base); c.quadraticCurveTo(bx + 4 * L.k, (base + top) / 2, bx + 10 * L.k * (i % 2 ? 1 : -1), top); c.stroke();
    }
    c.fillStyle = '#5a8a40';
    for (var j = 0; j < 7; j++) {
      c.beginPath(); c.ellipse(x + 8 * L.k + (j % 3 - 1) * 10 * L.k, base - hgt * (0.6 + j * 0.06), 9 * L.k, 3 * L.k, j - 3, 0, 7); c.fill();
    }
  }
  function palm(c, x, base, hgt, t) {
    c.strokeStyle = '#7a5a3a'; c.lineWidth = 4 * L.k;
    c.beginPath(); c.moveTo(x, base); c.quadraticCurveTo(x + 12 * L.k, base - hgt * 0.5, x + 6 * L.k, base - hgt); c.stroke();
    c.strokeStyle = '#3f7a3a'; c.lineWidth = 3 * L.k;
    var tx = x + 6 * L.k, ty = base - hgt;
    for (var i = 0; i < 6; i++) {
      var a = -Math.PI + i * Math.PI / 5 + Math.sin(t + i) * 0.05;
      c.beginPath(); c.moveTo(tx, ty);
      c.quadraticCurveTo(tx + Math.cos(a) * 18 * L.k, ty + Math.sin(a) * 10 * L.k - 6 * L.k, tx + Math.cos(a) * 30 * L.k, ty + Math.sin(a) * 6 * L.k + 10 * L.k);
      c.stroke();
    }
  }
  function karst(c, x, base, w, h, col) {
    c.fillStyle = col; c.beginPath(); c.moveTo(x - w / 2, base);
    c.bezierCurveTo(x - w * 0.6, base - h * 0.6, x - w * 0.35, base - h * 1.05, x - w * 0.05, base - h);
    c.bezierCurveTo(x + w * 0.3, base - h * 0.95, x + w * 0.45, base - h * 0.5, x + w / 2, base);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(60,120,60,0.55)';
    c.beginPath(); c.ellipse(x - w * 0.05, base - h * 0.95, w * 0.22, h * 0.08, 0, 0, 7); c.fill();
  }

  function drawBackground(c, t) {
    var th = NGO.zone().theme, s = L.surf, k = L.k;
    if (th === 'song') {
      hills(c, s - 40 * k, 30 * k, 0.008, '#7aa0b0', 1);
      hills(c, s - 10 * k, 24 * k, 0.013, '#5d8a4f', 3);
      // ruộng lúa & lũy tre làng
      c.fillStyle = '#9cc35a'; c.fillRect(0, s - 10 * k, L.W, 10 * k);
      for (var i = 0; i < 6; i++) bamboo(c, L.W * (0.3 + i * 0.13), s - 6 * k, 60 * k);
      // mái nhà
      c.fillStyle = '#8a3a2a';
      c.beginPath(); c.moveTo(L.W * 0.55, s - 24 * k); c.lineTo(L.W * 0.55 + 22 * k, s - 40 * k); c.lineTo(L.W * 0.55 + 44 * k, s - 24 * k); c.fill();
      c.fillStyle = '#d8c8a0'; c.fillRect(L.W * 0.55 + 5 * k, s - 24 * k, 34 * k, 16 * k);
    } else if (th === 'sen') {
      hills(c, s - 30 * k, 24 * k, 0.01, '#8ab0a8', 2);
      hills(c, s - 6 * k, 14 * k, 0.02, '#6a9a5a', 5);
      // chùa nhỏ
      var px = L.W * 0.72;
      c.fillStyle = '#a04a2a';
      c.beginPath(); c.moveTo(px - 26 * k, s - 30 * k); c.quadraticCurveTo(px, s - 52 * k, px + 26 * k, s - 30 * k); c.fill();
      c.fillStyle = '#e8d8b0'; c.fillRect(px - 16 * k, s - 30 * k, 32 * k, 24 * k);
    } else if (th === 'mientay') {
      hills(c, s - 6 * k, 8 * k, 0.02, '#5a8a40', 1);
      for (var j = 0; j < 7; j++) palm(c, L.W * (0.25 + j * 0.12), s - 4 * k, (50 + (j % 3) * 14) * k, t * 0.8 + j);
      // nhà sàn
      var hx = L.W * 0.62;
      c.strokeStyle = '#5a4a30'; c.lineWidth = 2 * k;
      for (var q = 0; q < 4; q++) { c.beginPath(); c.moveTo(hx + q * 12 * k, s); c.lineTo(hx + q * 12 * k, s - 18 * k); c.stroke(); }
      c.fillStyle = '#b08850'; c.fillRect(hx - 4 * k, s - 32 * k, 46 * k, 16 * k);
      c.fillStyle = '#7a5a30'; c.beginPath(); c.moveTo(hx - 8 * k, s - 32 * k); c.lineTo(hx + 19 * k, s - 46 * k); c.lineTo(hx + 46 * k, s - 32 * k); c.fill();
    } else if (th === 'halong') {
      var cols = ['#7a9aa8', '#5a7a80', '#3f5f60'];
      for (var a = 0; a < 3; a++) for (var b = 0; b < 4; b++) {
        var kx = ((b * 0.29 + a * 0.13) % 1) * L.W + L.W * 0.1;
        karst(c, kx, s + 2, (50 + a * 20) * k, (70 + ((a + b) % 3) * 30 - a * 10) * k, cols[a]);
      }
    } else if (th === 'bien') {
      // biển khơi: đường chân trời, thuyền xa
      c.fillStyle = 'rgba(40,90,150,0.5)'; c.fillRect(0, s - 6 * k, L.W, 6 * k);
      var bx = ((t * 8) % (L.W + 100)) - 50;
      c.fillStyle = '#3a3a4a'; c.fillRect(bx, s - 12 * k, 30 * k, 6 * k); c.fillRect(bx + 10 * k, s - 22 * k, 3 * k, 10 * k);
    } else if (th === 'bang') {
      hills(c, s - 50 * k, 60 * k, 0.006, '#a8b8d0', 4);
      // tuyết trên đỉnh
      hills(c, s - 70 * k, 26 * k, 0.006, 'rgba(255,255,255,0.8)', 4);
      hills(c, s - 8 * k, 26 * k, 0.012, '#e8f0f8', 7);
      c.fillStyle = '#2a4a3a';
      for (var p = 0; p < 8; p++) {
        var tx = L.W * (0.28 + p * 0.09), ty = s - 10 * k;
        c.beginPath(); c.moveTo(tx, ty - 34 * k); c.lineTo(tx - 10 * k, ty); c.lineTo(tx + 10 * k, ty); c.fill();
      }
    }
  }

  /* ---------------------- C. NƯỚC & ĐÁY ---------------------- */
  function drawWater(c, t) {
    var z = NGO.zone(), k = L.k;
    var g = c.createLinearGradient(0, L.surf, 0, L.H);
    g.addColorStop(0, z.water[0]); g.addColorStop(1, z.water[1]);
    c.fillStyle = g; c.fillRect(0, L.surf, L.W, L.H - L.surf);
    // tia sáng ban ngày
    if (darkness(G.save.clock) < 0.2 && G.save.weather !== 'storm') {
      c.save(); c.globalAlpha = 0.07; c.fillStyle = '#ffffff';
      for (var i = 0; i < 5; i++) {
        var x = L.W * (0.2 + i * 0.18) + Math.sin(t * 0.3 + i) * 20;
        c.beginPath(); c.moveTo(x, L.surf); c.lineTo(x + 40 * k, L.surf); c.lineTo(x - 40 * k, L.bottom); c.lineTo(x - 90 * k, L.bottom); c.fill();
      }
      c.restore();
    }
    // đáy
    c.fillStyle = z.bottom; c.beginPath(); c.moveTo(0, L.H);
    for (var bx = 0; bx <= L.W + 20; bx += 20) c.lineTo(bx, L.bottom + 4 + Math.sin(bx * 0.03) * 6 * k + Math.sin(bx * 0.11) * 3 * k);
    c.lineTo(L.W, L.H); c.fill();
    // cây cỏ dưới đáy
    var th = z.theme;
    for (var w = 0; w < 14; w++) {
      var wx = (w * 97.3) % L.W, wh = (24 + (w * 13) % 40) * k * (th === 'bien' ? 1.6 : 1);
      if (th === 'bang') { c.fillStyle = '#6a7a8a'; c.beginPath(); c.ellipse(wx, L.bottom + 6, 14 * k, 8 * k, 0, 0, 7); c.fill(); continue; }
      if (th === 'halong' || th === 'bien') {
        // san hô
        c.strokeStyle = ['#e06a7a', '#f0a050', '#c06ad0'][w % 3]; c.lineWidth = 4 * k;
        c.beginPath(); c.moveTo(wx, L.bottom + 6); c.lineTo(wx, L.bottom - wh * 0.5);
        c.moveTo(wx, L.bottom - wh * 0.25); c.lineTo(wx + 8 * k, L.bottom - wh * 0.55);
        c.moveTo(wx, L.bottom - wh * 0.3); c.lineTo(wx - 7 * k, L.bottom - wh * 0.5); c.stroke();
        continue;
      }
      c.strokeStyle = th === 'mientay' ? '#5a6a30' : '#3a7a3a'; c.lineWidth = 3 * k;
      c.beginPath(); c.moveTo(wx, L.bottom + 6);
      c.quadraticCurveTo(wx + Math.sin(t + w) * 8 * k, L.bottom - wh / 2, wx + Math.sin(t * 1.3 + w) * 10 * k, L.bottom - wh);
      c.stroke();
    }
    // lá sen nổi trên mặt nước
    if (th === 'sen') {
      for (var s = 0; s < 7; s++) {
        var sx = L.x0 + ((s * 131) % (L.x1 - L.x0)), sy = L.surf + 2;
        c.strokeStyle = 'rgba(40,90,40,0.35)'; c.lineWidth = 2 * k;
        c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.sin(s) * 10, sy + (L.bottom - L.surf) * 0.9); c.stroke();
        c.fillStyle = '#4a9a4a'; c.beginPath(); c.ellipse(sx, sy, 22 * k, 6 * k, 0, 0.2, Math.PI * 2 - 0.2); c.lineTo(sx, sy); c.fill();
        if (s % 2 === 0) {
          c.fillStyle = '#f4a0c0';
          blob(c, sx + 6 * k, sy - 8 * k, 5 * k, 9 * k, -0.4); blob(c, sx + 12 * k, sy - 8 * k, 5 * k, 9 * k, 0.4);
          c.fillStyle = '#f8c8d8'; c.beginPath(); c.ellipse(sx + 9 * k, sy - 9 * k, 4 * k, 10 * k, 0, 0, 7); c.fill();
        }
      }
    }
    // tảng băng nổi
    if (th === 'bang') {
      c.fillStyle = 'rgba(240,248,255,0.95)';
      for (var b = 0; b < 4; b++) {
        var ix = L.x0 + ((b * 173 + 60) % (L.x1 - L.x0)), iw = (40 + b * 12) * k;
        c.beginPath(); c.moveTo(ix - iw / 2, L.surf); c.lineTo(ix - iw / 2 + 6, L.surf - 6 * k); c.lineTo(ix + iw / 2 - 4, L.surf - 7 * k); c.lineTo(ix + iw / 2, L.surf); c.lineTo(ix + iw / 3, L.surf + 10 * k); c.lineTo(ix - iw / 3, L.surf + 9 * k); c.fill();
      }
    }
  }

  function drawSurface(c, t) {
    var amp = { sun: 2, cloud: 2.5, rain: 3.5, storm: 7 }[G.save.weather] * L.k;
    c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 2;
    c.beginPath();
    for (var x = 0; x <= L.W; x += 8) {
      var y = L.surf + Math.sin(x * 0.04 + t * 2) * amp + Math.sin(x * 0.013 - t) * amp * 0.6;
      if (x === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.stroke();
  }
  R.waveY = function (x, t) {
    var amp = { sun: 2, cloud: 2.5, rain: 3.5, storm: 7 }[G.save.weather] * L.k;
    return L.surf + Math.sin(x * 0.04 + t * 2) * amp + Math.sin(x * 0.013 - t) * amp * 0.6;
  };

  /* ---------------------- D. VẼ CÁ ---------------------- */
  // mode: 'shadow' (bóng dưới nước) | 'color' (màu thật). dir: 1 quay phải, -1 quay trái
  R.drawFish = function (c, sp, x, y, len, dir, t, mode, alpha) {
    var shadow = mode === 'shadow';
    var body = shadow ? 'rgba(12,22,28,0.55)' : sp.c1;
    var belly = shadow ? 'rgba(12,22,28,0.0)' : sp.c2;
    c.save();
    c.translate(x, y); c.scale(dir, 1);
    if (alpha !== undefined) c.globalAlpha *= alpha;
    var sw = Math.sin(t * 8) * 0.12; // vẫy đuôi
    var hl = len / 2;
    // hào quang cho cá huyền thoại / phát sáng
    if (sp.pattern === 'vang' || sp.pattern === 'sang' || sp.rarity === 5) {
      var gc = sp.rarity === 5 ? 'rgba(255,215,80,' : 'rgba(160,240,255,';
      var gg = c.createRadialGradient(0, 0, 2, 0, 0, len * 0.8);
      gg.addColorStop(0, gc + (shadow ? 0.45 : 0.35) + ')'); gg.addColorStop(1, gc + '0)');
      c.fillStyle = gg; c.beginPath(); c.arc(0, 0, len * 0.8, 0, 7); c.fill();
      if (shadow && sp.rarity === 5) { body = 'rgba(70,50,10,0.7)'; }
    }
    var shape = sp.shape;
    if (shape === 'dai') {
      // lươn, chình: thân dài uốn lượn
      c.strokeStyle = body; c.lineCap = 'round'; c.lineWidth = len * 0.11;
      c.beginPath();
      for (var i = 0; i <= 12; i++) {
        var px = hl - i * len / 12, py = Math.sin(t * 6 + i * 0.7) * len * 0.05 * (i / 12);
        if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
      }
      c.stroke();
      if (!shadow) {
        c.strokeStyle = belly; c.lineWidth = len * 0.035; c.globalAlpha *= 0.6;
        c.beginPath();
        for (var j = 0; j <= 10; j++) { var qx = hl - j * len / 12, qy = len * 0.025 + Math.sin(t * 6 + j * 0.7) * len * 0.05 * (j / 12); if (j === 0) c.moveTo(qx, qy); else c.lineTo(qx, qy); }
        c.stroke(); c.globalAlpha /= 0.6;
        eye(c, hl * 0.82, -len * 0.015, len * 0.022);
      }
    } else if (shape === 'muc') {
      // mực: thân hình ống, xúc tu phía sau
      c.fillStyle = body;
      c.beginPath(); c.ellipse(-hl * 0.1, 0, hl * 0.65, len * 0.13, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(-hl * 0.7, 0); c.lineTo(-hl * 0.95, -len * 0.12); c.lineTo(-hl * 0.95, len * 0.12); c.fill();
      c.strokeStyle = body; c.lineWidth = len * 0.025; c.lineCap = 'round';
      for (var m = 0; m < 6; m++) {
        c.beginPath(); c.moveTo(hl * 0.5, (m - 2.5) * len * 0.03);
        c.quadraticCurveTo(hl * 0.8, (m - 2.5) * len * 0.05 + Math.sin(t * 5 + m) * len * 0.04, hl * 1.05, (m - 2.5) * len * 0.06 + Math.sin(t * 5 + m) * len * 0.06);
        c.stroke();
      }
      if (!shadow) {
        c.fillStyle = belly; for (var d = 0; d < 6; d++) { c.beginPath(); c.arc(-hl * 0.5 + d * hl * 0.18, -len * 0.04 + (d % 2) * len * 0.06, len * 0.018, 0, 7); c.fill(); }
        eye(c, hl * 0.45, -len * 0.04, len * 0.03);
      }
    } else if (shape === 'tom') {
      // tôm càng: thân cong, càng dài
      c.fillStyle = body;
      for (var s = 0; s < 6; s++) {
        c.beginPath(); c.ellipse(hl * 0.35 - s * len * 0.12, Math.sin(s * 0.5) * len * 0.05, len * 0.09, len * 0.08 - s * len * 0.008, 0, 0, 7); c.fill();
      }
      c.beginPath(); c.moveTo(-hl * 0.75, 0); c.lineTo(-hl, -len * 0.08); c.lineTo(-hl, len * 0.1); c.fill();
      c.strokeStyle = shadow ? body : belly; c.lineWidth = len * 0.03;
      c.beginPath(); c.moveTo(hl * 0.4, 0); c.lineTo(hl * 0.95, -len * 0.1 + sw * len * 0.1); c.moveTo(hl * 0.4, len * 0.03); c.lineTo(hl * 0.95, len * 0.08 - sw * len * 0.1); c.stroke();
      c.lineWidth = 1; c.beginPath(); c.moveTo(hl * 0.45, -len * 0.04); c.quadraticCurveTo(hl * 1.2, -len * 0.3, hl * 0.9, -len * 0.4); c.stroke();
      if (!shadow) eye(c, hl * 0.42, -len * 0.05, len * 0.02);
    } else {
      // cá thường / dẹt / tròn / cá mập
      var bh = { ca: 0.2, det: 0.32, tron: 0.36, map: 0.17 }[shape] || 0.2;
      var H2 = len * bh;
      // đuôi
      c.fillStyle = body;
      c.save(); c.translate(-hl * 0.78, 0); c.rotate(sw);
      c.beginPath(); c.moveTo(0, 0);
      if (shape === 'map') { c.lineTo(-hl * 0.42, -H2 * 1.5); c.lineTo(-hl * 0.2, 0); c.lineTo(-hl * 0.32, H2 * 0.8); }
      else { c.lineTo(-hl * 0.35, -H2 * 0.9); c.lineTo(-hl * 0.25, 0); c.lineTo(-hl * 0.35, H2 * 0.9); }
      c.closePath(); c.fill(); c.restore();
      // vây lưng
      c.beginPath();
      if (shape === 'map') { c.moveTo(-hl * 0.1, -H2 * 0.8); c.lineTo(hl * 0.05, -H2 * 2.0); c.lineTo(hl * 0.3, -H2 * 0.8); }
      else { c.moveTo(-hl * 0.45, -H2 * 0.7); c.quadraticCurveTo(-hl * 0.05, -H2 * 1.6, hl * 0.25, -H2 * 0.85); }
      c.closePath(); c.fill();
      // thân
      c.beginPath(); c.ellipse(0, 0, hl * 0.85, H2, 0, 0, 7); c.fill();
      if (shape === 'map') { c.beginPath(); c.moveTo(hl * 0.6, -H2 * 0.5); c.quadraticCurveTo(hl * 1.05, 0, hl * 0.6, H2 * 0.6); c.fill(); }
      if (shape === 'tron') {
        // gai cá nóc
        c.strokeStyle = body; c.lineWidth = Math.max(1, len * 0.012);
        for (var g = 0; g < 10; g++) { var a = g / 10 * 6.28; c.beginPath(); c.moveTo(Math.cos(a) * hl * 0.8, Math.sin(a) * H2 * 0.95); c.lineTo(Math.cos(a) * hl * 0.95, Math.sin(a) * H2 * 1.15); c.stroke(); }
      }
      if (!shadow) {
        // bụng
        c.fillStyle = belly;
        c.beginPath(); c.ellipse(hl * 0.05, H2 * 0.35, hl * 0.7, H2 * 0.55, 0, 0, Math.PI); c.fill();
        // hoa văn
        c.save(); c.beginPath(); c.ellipse(0, 0, hl * 0.85, H2, 0, 0, 7); c.clip();
        if (sp.pattern === 'soc') {
          c.fillStyle = 'rgba(0,0,0,0.22)';
          for (var st = 0; st < 5; st++) c.fillRect(-hl * 0.6 + st * hl * 0.3, -H2, hl * 0.09, H2 * 2);
        } else if (sp.pattern === 'cham') {
          c.fillStyle = shape === 'ca' && sp.c1 === '#f0f0e8' ? '#e04a2a' : 'rgba(0,0,0,0.25)';
          for (var dd = 0; dd < 9; dd++) { c.beginPath(); c.arc(-hl * 0.6 + (dd * 37 % 100) / 100 * hl * 1.3, -H2 * 0.6 + (dd * 53 % 100) / 100 * H2 * 0.9, len * 0.025 + (dd % 3) * len * 0.01, 0, 7); c.fill(); }
        } else if (sp.pattern === 'vang' || sp.pattern === 'sang') {
          var sh = c.createLinearGradient(-hl, -H2, hl, H2);
          var p = (t * 0.5) % 1;
          sh.addColorStop(Math.max(0, p - 0.2), 'rgba(255,255,255,0)'); sh.addColorStop(p, 'rgba(255,255,255,0.55)'); sh.addColorStop(Math.min(1, p + 0.2), 'rgba(255,255,255,0)');
          c.fillStyle = sh; c.fillRect(-hl, -H2, len, H2 * 2);
        }
        c.restore();
        // mang & vây ngực
        c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = Math.max(1, len * 0.012);
        c.beginPath(); c.arc(hl * 0.42, 0, H2 * 0.6, -1.1, 1.1); c.stroke();
        c.fillStyle = sp.c2; c.globalAlpha *= 0.8;
        c.beginPath(); c.moveTo(hl * 0.25, H2 * 0.3); c.lineTo(hl * 0.0, H2 * 0.75 + sw * H2); c.lineTo(hl * 0.12, H2 * 0.3); c.fill();
        c.globalAlpha /= 0.8;
        // râu cho cá trê, cá lăng, cá tra
        if (/tre|lang|tra|basa|ho|tuyet|tam/.test(sp.id)) {
          c.strokeStyle = sp.c1; c.lineWidth = Math.max(1, len * 0.01);
          c.beginPath(); c.moveTo(hl * 0.8, H2 * 0.2); c.quadraticCurveTo(hl * 1.0, H2 * 0.8, hl * 0.85, H2 * 1.2); c.stroke();
        }
        eye(c, hl * 0.6, -H2 * 0.2, Math.max(1.5, len * 0.035));
      }
    }
    c.restore();
  };
  function eye(c, x, y, r) {
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.fillStyle = '#111'; c.beginPath(); c.arc(x + r * 0.25, y, r * 0.55, 0, 7); c.fill();
  }

  function drawFishes(c, t) {
    var showName = NGO.hasGear('kinh');
    G.fishes.forEach(function (f) {
      var x = R.sx(f.x), y = R.sy(f.y), len = R.fishLen(f.size);
      var tt = t + f.wob;
      if (f.state === 'hooked' && G.reel) {
        var th = G.reel.phase === 'thrash';
        x += Math.sin(t * (th ? 30 : 8)) * (th ? 6 : 2) * L.k;
        y += Math.cos(t * (th ? 25 : 6)) * (th ? 4 : 1) * L.k;
        tt = t * (th ? 3 : 1.5);
      }
      var near = f.state === 'hooked' ? NGO.clamp(1 - G.reel.d / 6, 0, 1) : 0; // gần thuyền thì hiện màu
      c.save(); c.globalAlpha = f.alpha;
      R.drawFish(c, f.sp, x, y, len, f.dir, tt, 'shadow');
      if (near > 0) R.drawFish(c, f.sp, x, y, len, f.dir, tt, 'color', near);
      c.restore();
      if (showName && f.state !== 'flee' && f.state !== 'leave') {
        var likes = NGO.likesBait(f.sp);
        c.font = 'bold ' + Math.round(11 * L.k + 2) + 'px system-ui, sans-serif';
        c.textAlign = 'center';
        var txt = f.sp.name + (likes ? ' ✓' : '');
        c.fillStyle = 'rgba(0,0,0,0.45)';
        var tw = c.measureText(txt).width + 8;
        c.fillRect(x - tw / 2, y - len * 0.3 - 18 * L.k, tw, 15 * L.k + 2);
        c.fillStyle = likes ? NGO.RARITY_COLOR[f.sp.rarity] : '#9aa';
        c.fillText(txt, x, y - len * 0.3 - 6 * L.k);
      }
    });
  }

  /* ---------------------- E. THUYỀN, ÔNG CÂU, CẦN, DÂY ---------------------- */
  function drawPlatform(c, t) {
    var th = NGO.zone().theme, k = L.k, s = L.surf;
    var bob = Math.sin(t * 1.5) * 2 * k * (th === 'song' ? 0 : 1) + (G.save.weather === 'storm' ? Math.sin(t * 3) * 4 * k : 0);
    L.bobY = bob;
    var px = L.pw;
    if (th === 'song') {
      // bến gỗ
      c.fillStyle = '#7a5530';
      for (var i = 0; i < 4; i++) c.fillRect(px * (0.15 + i * 0.25), s - 14 * k, 7 * k, 50 * k);
      c.fillStyle = '#a0784a'; c.fillRect(0, s - 20 * k, px + 6 * k, 10 * k);
      c.strokeStyle = '#6a4828'; c.lineWidth = 1;
      for (var p = 0; p < px; p += 16 * k) { c.beginPath(); c.moveTo(p, s - 20 * k); c.lineTo(p, s - 10 * k); c.stroke(); }
      L.seatY = s - 20 * k;
    } else if (th === 'sen') {
      // thuyền thúng tròn
      var cx = px * 0.6, cy = s + bob;
      c.fillStyle = '#6a5a3a'; c.beginPath(); c.ellipse(cx, cy - 4 * k, px * 0.42, 22 * k, 0, 0, Math.PI); c.fill();
      c.strokeStyle = '#8a7a50'; c.lineWidth = 1.5;
      for (var q = -4; q <= 4; q++) { c.beginPath(); c.moveTo(cx + q * px * 0.09, cy - 4 * k); c.lineTo(cx + q * px * 0.07, cy + 14 * k); c.stroke(); }
      c.fillStyle = '#4a3a20'; c.fillRect(cx - px * 0.42, cy - 8 * k, px * 0.84, 5 * k);
      L.seatY = cy - 8 * k;
    } else if (th === 'mientay') {
      // xuồng ba lá
      var y0 = s + bob;
      c.fillStyle = '#4a6a4a';
      c.beginPath(); c.moveTo(0, y0 - 12 * k); c.lineTo(px + 14 * k, y0 - 14 * k); c.quadraticCurveTo(px * 0.9, y0 + 12 * k, px * 0.2, y0 + 10 * k); c.lineTo(0, y0 + 6 * k); c.fill();
      c.fillStyle = '#c94a3a'; c.fillRect(0, y0 - 14 * k, px + 10 * k, 4 * k);
      L.seatY = y0 - 14 * k;
    } else if (th === 'halong' || th === 'bien') {
      // ghe máy / tàu đánh cá có cabin
      var y1 = s + bob, big = th === 'bien' ? 1.25 : 1;
      c.fillStyle = th === 'bien' ? '#2a4a7a' : '#7a3a2a';
      c.beginPath(); c.moveTo(-10, y1 - 18 * k * big); c.lineTo(px + 20 * k, y1 - 20 * k * big); c.quadraticCurveTo(px, y1 + 16 * k * big, px * 0.3, y1 + 14 * k * big); c.lineTo(-10, y1 + 10 * k); c.fill();
      c.fillStyle = '#e8e0d0'; c.fillRect(-10, y1 - 22 * k * big, px + 28 * k, 5 * k);
      c.fillStyle = '#e8dcc0'; c.fillRect(px * 0.05, y1 - 60 * k * big, px * 0.38, 38 * k * big);
      c.fillStyle = '#5a7aa0'; c.fillRect(px * 0.1, y1 - 52 * k * big, px * 0.12, 12 * k * big); c.fillRect(px * 0.27, y1 - 52 * k * big, px * 0.12, 12 * k * big);
      c.fillStyle = '#c94a3a'; c.fillRect(px * 0.02, y1 - 64 * k * big, px * 0.44, 6 * k);
      // cờ
      c.strokeStyle = '#333'; c.lineWidth = 2; c.beginPath(); c.moveTo(px * 0.2, y1 - 64 * k * big); c.lineTo(px * 0.2, y1 - 92 * k * big); c.stroke();
      c.fillStyle = '#d42a2a'; c.beginPath(); c.moveTo(px * 0.2, y1 - 92 * k * big); c.lineTo(px * 0.2 + 18 * k + Math.sin(t * 4) * 2, y1 - 86 * k * big); c.lineTo(px * 0.2, y1 - 80 * k * big); c.fill();
      c.fillStyle = '#ffd83a'; c.beginPath(); c.arc(px * 0.2 + 7 * k, y1 - 86 * k * big, 2 * k, 0, 7); c.fill();
      L.seatY = y1 - 22 * k * big;
    } else {
      // mép băng + xe trượt
      c.fillStyle = '#eef6fc';
      c.beginPath(); c.moveTo(0, s - 16 * k); c.lineTo(px + 16 * k, s - 14 * k); c.lineTo(px + 24 * k, s + 6 * k); c.lineTo(px * 0.6, s + 24 * k); c.lineTo(0, s + 30 * k); c.fill();
      c.fillStyle = '#b0d0e8'; c.fillRect(0, s - 2 * k, px + 20 * k, 3 * k);
      c.fillStyle = '#a04a2a'; c.fillRect(px * 0.1, s - 26 * k, px * 0.4, 8 * k);
      c.strokeStyle = '#555'; c.lineWidth = 2; c.beginPath(); c.moveTo(px * 0.05, s - 16 * k); c.lineTo(px * 0.55, s - 16 * k); c.quadraticCurveTo(px * 0.62, s - 16 * k, px * 0.6, s - 22 * k); c.stroke();
      L.seatY = s - 16 * k;
    }
  }

  function drawFisherman(c, t) {
    var k = L.k, x = L.pw * 0.68, y = L.seatY;
    var reel = G.fs === 'reel', holding = G.holding;
    var lean = reel ? (holding ? -0.18 : 0.05) : 0;
    c.save(); c.translate(x, y); c.rotate(lean);
    // chân ngồi
    c.fillStyle = '#2a3a5a'; c.fillRect(-10 * k, -8 * k, 22 * k, 8 * k);
    // thân áo nâu
    c.fillStyle = '#8a5a2a';
    c.beginPath(); c.moveTo(-12 * k, -6 * k); c.lineTo(12 * k, -6 * k); c.lineTo(9 * k, -34 * k); c.lineTo(-9 * k, -34 * k); c.fill();
    // đầu
    c.fillStyle = '#f0c8a0'; c.beginPath(); c.arc(0, -42 * k, 8 * k, 0, 7); c.fill();
    // nón lá
    c.fillStyle = '#e8d49a';
    c.beginPath(); c.moveTo(-17 * k, -44 * k); c.lineTo(0, -62 * k); c.lineTo(17 * k, -44 * k); c.closePath(); c.fill();
    c.strokeStyle = '#c0a868'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(-11 * k, -50 * k); c.lineTo(11 * k, -50 * k); c.moveTo(-6 * k, -55 * k); c.lineTo(6 * k, -55 * k); c.stroke();
    // mắt
    c.fillStyle = '#333'; c.beginPath(); c.arc(4 * k, -42 * k, 1.3 * k, 0, 7); c.fill();
    // tay cầm cần
    c.strokeStyle = '#f0c8a0'; c.lineWidth = 4 * k; c.lineCap = 'round';
    c.beginPath(); c.moveTo(4 * k, -28 * k); c.lineTo(16 * k, -22 * k + (reel && holding ? Math.sin(t * 20) * 2 * k : 0)); c.stroke();
    c.restore();
    L.handX = x + 16 * k; L.handY = y - 22 * k;
  }

  // Cần câu và dây
  function drawRodLine(c, t) {
    var k = L.k, rod = NGO.rod();
    var bx = L.handX, by = L.handY;
    var tx = L.tipX, ty = L.tipY + (L.bobY || 0);
    // cong cần theo độ căng
    var bend = 0;
    if (G.fs === 'reel' && G.reel) bend = G.reel.t / 100;
    if (G.fs === 'charge') { tx = bx - 30 * k * G.power; ty = by - 70 * k; }
    var ex = tx, ey = ty + bend * 40 * k;
    c.strokeStyle = rod.color; c.lineWidth = 4 * k; c.lineCap = 'round';
    c.beginPath(); c.moveTo(bx - 14 * k, by + 8 * k);
    c.quadraticCurveTo((bx + tx) / 2, (by + ty) / 2 - 6 * k + bend * 10 * k, ex, ey); c.stroke();
    L.rodEndX = ex; L.rodEndY = ey;
    // dây câu
    if (G.fs === 'idle' || G.fs === 'charge' || G.fs === 'card') {
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(ex + 2, ey + 30 * k); c.stroke();
      return;
    }
    var hx = R.sx(G.hook.x), hy = R.sy(G.hook.y);
    if (G.fs === 'fly') {
      // lưỡi câu bay theo vòng cung
      var p = Math.min(1, G.flyT), fx0 = R.sx(G.hook.tx);
      hx = ex + (fx0 - ex) * p; hy = ey + (L.surf - ey) * p - Math.sin(p * Math.PI) * 80 * k;
      c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = 1;
      c.beginPath(); c.moveTo(ex, ey); c.quadraticCurveTo((ex + hx) / 2, Math.min(ey, hy) - 30 * k, hx, hy); c.stroke();
      drawBobber(c, hx, hy, t);
      return;
    }
    var bobX = hx, bobY = R.waveY(hx, t) + fx.bob;
    c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = G.fs === 'reel' ? 1.5 : 1;
    if (G.fs === 'reel') {
      // dây căng thẳng từ đầu cần xuống cá
      c.strokeStyle = G.reel && G.reel.t > 80 ? 'rgba(255,120,100,0.95)' : 'rgba(255,255,255,0.85)';
      c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
      return;
    }
    // dây chùng xuống phao, rồi dây dưới nước xuống lưỡi câu
    c.beginPath(); c.moveTo(ex, ey); c.quadraticCurveTo((ex + bobX) / 2, Math.max(ey, bobY) + 12 * k, bobX, bobY); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,0.4)';
    c.beginPath(); c.moveTo(bobX, bobY); c.lineTo(hx, hy); c.stroke();
    // lưỡi câu + mồi
    c.strokeStyle = '#ccc'; c.lineWidth = 1.5;
    c.beginPath(); c.arc(hx, hy + 3 * k, 3 * k, 0, Math.PI); c.stroke();
    var bait = NGO.BAIT_BY_ID[G.save.bait];
    c.font = Math.round(12 * L.k) + 'px system-ui, sans-serif'; c.textAlign = 'center';
    c.fillText(bait.icon, hx, hy + 14 * k);
    if (G.save.bait === 'phatsang') { c.fillStyle = 'rgba(160,255,240,0.25)'; c.beginPath(); c.arc(hx, hy + 8 * k, 16 * k, 0, 7); c.fill(); }
    drawBobber(c, bobX, bobY, t);
  }
  function drawBobber(c, x, y, t) {
    var k = L.k;
    c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 5 * k, 0, Math.PI); c.fill();
    c.fillStyle = '#e8302a'; c.beginPath(); c.arc(x, y, 5 * k, Math.PI, 0); c.fill();
    c.strokeStyle = '#333'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, y - 5 * k); c.lineTo(x, y - 11 * k); c.stroke();
    L.bobberX = x; L.bobberY = y;
  }

  /* ---------------------- F. HIỆU ỨNG ---------------------- */
  R.splash = function (x, y, n, col) {
    for (var i = 0; i < n; i++) fx.parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 160 * L.k, vy: -Math.random() * 180 * L.k - 40, life: 0.6 + Math.random() * 0.4, col: col || 'rgba(220,240,255,0.9)', r: (2 + Math.random() * 2) * L.k });
  };
  R.bubbles = function (x, y, n) {
    for (var i = 0; i < n; i++) fx.parts.push({ x: x + (Math.random() - 0.5) * 10, y: y, vx: (Math.random() - 0.5) * 10, vy: -30 - Math.random() * 40, life: 1 + Math.random(), col: 'rgba(255,255,255,0.5)', r: (1.5 + Math.random() * 2) * L.k, bubble: true });
  };
  function updateFx(dt) {
    for (var i = fx.parts.length - 1; i >= 0; i--) {
      var p = fx.parts[i];
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.bubble) p.vy += 420 * dt; else if (p.y < L.surf) p.life = 0;
      if (p.life <= 0) fx.parts.splice(i, 1);
    }
    // phao nhún
    fx.bobV += (-fx.bob * 80 - fx.bobV * 8) * dt; fx.bob += fx.bobV * dt;
    if (G.target && G.target.state === 'bite') fx.bob = 10 * L.k + Math.sin(Date.now() / 60) * 2;
    fx.flash = Math.max(0, fx.flash - dt * 2.5);
    fx.shake = Math.max(0, fx.shake - dt * 3);
    // tia chớp ngẫu nhiên khi bão
    if (G.save.weather === 'storm' && Math.random() < dt * 0.12) { fx.flash = 1; fx.bang = 0.6; }
    if (fx.bang > 0) { fx.bang -= dt; if (fx.bang <= 0 && NGO.A) NGO.A.thunder(); }
  }
  R.nibble = function () { fx.bobV += 90 * L.k; };
  function drawParts(c) {
    fx.parts.forEach(function (p) {
      c.globalAlpha = Math.min(1, p.life * 2); c.fillStyle = p.col;
      c.beginPath(); c.arc(p.x, p.y, p.r, 0, 7); c.fill();
    });
    c.globalAlpha = 1;
  }
  function drawRain(c, t, dt) {
    var w = G.save.weather;
    if (w !== 'rain' && w !== 'storm') return;
    var ice = NGO.zone().theme === 'bang';
    var n = w === 'storm' ? 140 : 70;
    while (fx.rain.length < n) fx.rain.push({ x: Math.random() * L.W, y: Math.random() * L.H, v: 0.7 + Math.random() * 0.6 });
    fx.rain.length = n;
    c.strokeStyle = ice ? 'rgba(255,255,255,0.85)' : 'rgba(200,220,255,0.5)';
    c.fillStyle = 'rgba(255,255,255,0.85)';
    c.lineWidth = 1.2;
    c.beginPath();
    fx.rain.forEach(function (r) {
      if (ice) { r.y += 70 * r.v * dt; r.x += Math.sin(t + r.v * 10) * 20 * dt + (w === 'storm' ? 120 * dt : 0); }
      else { r.y += 700 * r.v * dt; r.x += (w === 'storm' ? -200 : -60) * dt; }
      if (r.y > L.surf + 4 && !ice) { r.y = -10; r.x = Math.random() * (L.W + 100); }
      if (r.y > L.H) { r.y = -10; r.x = Math.random() * L.W; }
      if (r.x < -20) r.x = L.W + 10; if (r.x > L.W + 20) r.x = -10;
      if (ice) { c.moveTo(r.x + 2, r.y); c.arc(r.x, r.y, 2 * L.k, 0, 7); }
      else { c.moveTo(r.x, r.y); c.lineTo(r.x + (w === 'storm' ? 4 : 2), r.y - 12 * r.v); }
    });
    if (ice) c.fill(); else c.stroke();
  }

  /* ---------------------- G. GIAO DIỆN TRÊN CANVAS ---------------------- */
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h);
    c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  R.roundRect = roundRect;

  function hintText() {
    var t = G.target;
    switch (G.fs) {
      case 'idle': return 'Giữ nút để lấy lực, thả tay để ném câu';
      case 'charge': return 'Thả tay để ném!';
      case 'fly': return '';
      case 'sink': return t && t.state === 'bite' ? 'GIẬT NGAY!' : 'Bấm để dừng lưỡi câu ở độ sâu này';
      case 'wait':
        if (t && t.state === 'bite') return 'GIẬT NGAY!';
        if (t && t.state === 'nibble') return 'Cá đang rỉa mồi... chờ phao chìm hẳn!';
        if (t && t.state === 'approach') return 'Có cá tới gần mồi...';
        return 'Chờ cá cắn câu (bấm để thu dây ném lại)';
      case 'reel':
        if (!G.reel) return '';
        if (G.reel.t > 78) return 'Dây sắp đứt! THẢ TAY RA!';
        if (G.reel.phase === 'tired') return 'Cá mệt rồi, kéo nhanh lên!';
        if (G.reel.phase === 'thrash') return 'Cá đang vùng vẫy! Coi chừng đứt dây';
        if (!G.holding && G.reel.slack > 1.5) return 'Dây chùng, giữ nút để kéo tiếp!';
        return 'Giữ để kéo, thả tay khi dây chuyển đỏ';
    }
    return '';
  }

  function drawHUDCanvas(c, t) {
    var k = L.k;
    // gợi ý
    if (R.showHints !== false || G.fs === 'reel' || (G.target && G.target.state === 'bite')) {
      var hint = hintText();
      if (hint) {
        var urgent = /NGAY|THẢ TAY/.test(hint);
        c.font = (urgent ? 'bold ' : '') + Math.round((urgent ? 20 : 14) * k + 2) + 'px system-ui, sans-serif';
        c.textAlign = 'center';
        var tw = c.measureText(hint).width + 24, hx = (L.x0 + L.x1) / 2, hy = L.surf + 34 * k;
        if (G.fs === 'reel') hy = L.bottom - 110 * k;
        c.fillStyle = urgent ? 'rgba(200,30,20,0.85)' : 'rgba(0,0,0,0.42)';
        roundRect(c, hx - tw / 2, hy - 18 * k, tw, 28 * k, 12 * k); c.fill();
        c.fillStyle = '#fff'; c.fillText(hint, hx, hy + 2 * k);
      }
    }
    // dấu "!" trên phao khi cá cắn
    if (G.target && (G.fs === 'wait' || G.fs === 'sink') && L.bobberX) {
      var st = G.target.state;
      if (st === 'bite' || st === 'nibble') {
        var big = st === 'bite';
        c.font = 'bold ' + Math.round((big ? 34 : 18) * k) + 'px system-ui, sans-serif'; c.textAlign = 'center';
        c.fillStyle = big ? '#ffde3a' : 'rgba(255,255,255,0.8)';
        c.strokeStyle = '#000'; c.lineWidth = 3;
        var yy = L.bobberY - 22 * k - (big ? Math.abs(Math.sin(t * 12)) * 6 : 0);
        c.strokeText(big ? '!' : '?', L.bobberX, yy); c.fillText(big ? '!' : '?', L.bobberX, yy);
      }
    }
    // thanh lực ném
    if (G.fs === 'charge') {
      var bw = 18 * k, bh = 120 * k, bx = L.tipX + 30 * k, by = L.surf - bh - 20 * k;
      by = Math.max(by, 60);
      c.fillStyle = 'rgba(0,0,0,0.5)'; roundRect(c, bx - 3, by - 3, bw + 6, bh + 6, 6); c.fill();
      var gr = c.createLinearGradient(0, by + bh, 0, by);
      gr.addColorStop(0, '#5ad05a'); gr.addColorStop(0.6, '#f0d040'); gr.addColorStop(1, '#f05a3a');
      c.fillStyle = gr; c.fillRect(bx, by + bh * (1 - G.power), bw, bh * G.power);
      // vạch đích ném tới trên mặt nước
      var tx = R.sx(NGO.BAL.CAST_MIN_DIST + (NGO.BAL.CAST_MAX_DIST - NGO.BAL.CAST_MIN_DIST) * G.power);
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.setLineDash([4, 4]); c.lineWidth = 2;
      c.beginPath(); c.moveTo(tx, L.surf - 14 * k); c.lineTo(tx, L.surf + 14 * k); c.stroke(); c.setLineDash([]);
    }
    // vạch độ sâu khi chìm
    if (G.fs === 'sink' || G.fs === 'wait') {
      var z = NGO.zone(), dm = (G.hook.y * z.depth).toFixed(1);
      c.font = Math.round(11 * k + 2) + 'px system-ui, sans-serif'; c.textAlign = 'left';
      c.fillStyle = 'rgba(255,255,255,0.85)';
      c.fillText('▸ ' + dm + ' m', R.sx(G.hook.x) + 10 * k, R.sy(G.hook.y) + 4);
    }
    if (G.fs === 'reel' && G.reel) drawReelPanel(c, t);
  }

  function drawReelPanel(c, t) {
    var k = L.k, Rl = G.reel, rod = NGO.rod();
    var w = Math.min(L.W - 32, 420 * k), h = 74 * k, x = (L.W - w) / 2, y = L.bottom - h - 6 * k;
    if (fx.shake > 0) x += Math.sin(t * 80) * 4 * fx.shake;
    c.fillStyle = 'rgba(0,0,0,0.55)'; roundRect(c, x, y, w, h, 12 * k); c.fill();
    var pad = 12 * k, bw = w - pad * 2;
    // thanh căng dây
    var by = y + 24 * k, bh = 16 * k;
    c.fillStyle = '#2a3a2a'; roundRect(c, x + pad, by, bw, bh, 6 * k); c.fill();
    var gr = c.createLinearGradient(x + pad, 0, x + pad + bw, 0);
    gr.addColorStop(0, '#4ac04a'); gr.addColorStop(0.6, '#d8d040'); gr.addColorStop(0.8, '#f08030'); gr.addColorStop(1, '#e02a2a');
    c.fillStyle = gr; c.save(); roundRect(c, x + pad, by, bw * NGO.clamp(Rl.t / 100, 0, 1), bh, 6 * k); c.clip();
    c.fillRect(x + pad, by, bw, bh); c.restore();
    // vạch nguy hiểm 80%
    c.fillStyle = 'rgba(255,255,255,0.8)'; c.fillRect(x + pad + bw * 0.8, by - 3, 2, bh + 6);
    c.font = 'bold ' + Math.round(11 * k + 2) + 'px system-ui, sans-serif'; c.textAlign = 'left'; c.fillStyle = '#fff';
    c.fillText('Căng dây', x + pad, by - 6 * k);
    c.textAlign = 'right';
    c.fillText('Còn ' + Math.max(0, Rl.d).toFixed(1) + ' m / dây ' + rod.line + ' m', x + w - pad, by - 6 * k);
    // sức cá
    var sy = by + bh + 12 * k, sh = 8 * k;
    c.fillStyle = '#3a2a2a'; roundRect(c, x + pad, sy, bw, sh, 4 * k); c.fill();
    var sf = NGO.clamp(Rl.stamina / Rl.staminaMax, 0, 1);
    c.fillStyle = Rl.phase === 'thrash' ? '#ff7a3a' : '#e8c040'; roundRect(c, x + pad, sy, Math.max(2, bw * sf), sh, 4 * k); c.fill();
    c.textAlign = 'left'; c.font = Math.round(10 * k + 2) + 'px system-ui, sans-serif'; c.fillStyle = '#ddd';
    c.fillText(Rl.phase === 'tired' ? 'Cá đã mệt' : 'Sức cá', x + pad, sy + sh + 12 * k);
    // cảnh báo nhấp nháy khi căng quá
    if (Rl.t > 80) { c.strokeStyle = 'rgba(255,60,40,' + (0.5 + 0.5 * Math.sin(t * 20)) + ')'; c.lineWidth = 3; roundRect(c, x, y, w, h, 12 * k); c.stroke(); }
  }

  /* ---------------------- KHUNG HÌNH ---------------------- */
  R.frame = function (c, t, dt) {
    updateFx(dt);
    c.save();
    if (fx.shake > 0) c.translate(Math.sin(t * 70) * 3 * fx.shake, 0);
    drawSky(c, t);
    drawBackground(c, t);
    drawClouds(c, t);
    drawWater(c, t);
    drawFishes(c, t);
    drawSurface(c, t);
    drawPlatform(c, t);
    drawFisherman(c, t);
    drawRodLine(c, t);
    drawParts(c);
    // lớp tối ban đêm & thời tiết
    var dk = darkness(G.save.clock) + WEATHER_DIM[G.save.weather] * 0.4;
    if (dk > 0) { c.fillStyle = 'rgba(8,12,40,' + Math.min(0.7, dk) + ')'; c.fillRect(0, 0, L.W, L.H); }
    // ánh sáng: đèn câu đêm, cá phát sáng
    if (dk > 0.25) {
      c.globalCompositeOperation = 'lighter';
      if (NGO.hasGear('den')) {
        var lx = L.tipX - 10 * L.k, ly = L.surf - 20 * L.k;
        var lg = c.createRadialGradient(lx, ly, 2, lx, ly, 140 * L.k);
        lg.addColorStop(0, 'rgba(255,200,120,0.35)'); lg.addColorStop(1, 'rgba(255,200,120,0)');
        c.fillStyle = lg; c.beginPath(); c.arc(lx, ly, 140 * L.k, 0, 7); c.fill();
      }
      G.fishes.forEach(function (f) {
        if (f.sp.rarity === 5 || f.sp.pattern === 'sang') {
          var fx0 = R.sx(f.x), fy0 = R.sy(f.y), rr = R.fishLen(f.size) * 0.7;
          var fg = c.createRadialGradient(fx0, fy0, 1, fx0, fy0, rr);
          fg.addColorStop(0, f.sp.rarity === 5 ? 'rgba(255,220,100,0.4)' : 'rgba(150,240,255,0.3)'); fg.addColorStop(1, 'rgba(0,0,0,0)');
          c.fillStyle = fg; c.beginPath(); c.arc(fx0, fy0, rr, 0, 7); c.fill();
        }
      });
      c.globalCompositeOperation = 'source-over';
    }
    drawRain(c, t, dt);
    if (fx.flash > 0) { c.fillStyle = 'rgba(255,255,255,' + fx.flash * 0.6 + ')'; c.fillRect(0, 0, L.W, L.H); }
    c.restore();
    drawHUDCanvas(c, t);
  };
})();
