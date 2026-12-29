/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — NÂNG CẤP ĐỒ HOẠ
   Ghi đè các hàm vẽ đơn giản trong scene.js bằng bản đẹp hơn:
   - Nền 3 lớp thị sai cho từng thời đại (vẽ sẵn vào canvas phụ)
   - Thành chi tiết theo thời đại (vẽ sẵn), đuốc, cờ bay, khói khi thành hư hại
   - Tháp có hình riêng theo kiểu và thời đại, xoay theo mục tiêu
   - Bóng đổ, quầng sáng cộng màu, lớp tối có vùng sáng cho trận đêm
   - Hạt bay lơ lửng theo vùng: tro núi lửa, cát, hoa đào, khói, bụi neon
   ===================================================================== */
(function (CT) {
  'use strict';
  var D = CT.Draw, B = CT.BAL, S = CT.Scene, PAL = S.PAL;
  var PI = Math.PI, TAU = PI * 2;
  var rr = D.rr, ell = D.ell, circ = D.circ, poly = D.poly, line = D.line, grad = D.grad, mix = D.mix, shade = D.shade;
  function fillE(c, col, x, y, rx, ry) { c.fillStyle = col; ell(c, x, y, rx, ry); c.fill(); }
  function rnd(seed) { var a = seed; return function () { a = (a * 16807) % 2147483647; return (a - 1) / 2147483646; }; }
  function mk(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }
  var RES = 1.6;                    // độ phân giải canvas phụ (px trên 1 đơn vị thế giới)
  var GY = B.GROUND_Y, WH = B.WORLD_H;

  /* =================== NỀN NHIỀU LỚP =================== */
  var TW = 900;                     // bề rộng 1 ô lặp của lớp nền
  var bgCache = {};
  function layerCanvas(key, w, h, fn) {
    if (bgCache[key]) return bgCache[key];
    var cv = mk(w * RES, h * RES), c = cv.getContext('2d');
    c.scale(RES, RES); fn(c, w, h);
    bgCache[key] = cv;
    return cv;
  }
  // Bầu trời (vẽ theo màn hình, không trượt)
  function sky(era, dark) {
    return layerCanvas('sky' + era + '_' + dark, 400, WH, function (c, w, h) {
      var p = PAL[era], s0 = p.sky[0], s1 = p.sky[1], s2 = p.sky[2];
      if (dark > 0.3 && era < 4) { s0 = mix(s0, '#0b0d2a', 0.85); s1 = mix(s1, '#2a2050', 0.75); s2 = mix(s2, '#c86a3a', 0.45); }
      var g = c.createLinearGradient(0, 0, 0, GY);
      g.addColorStop(0, s0); g.addColorStop(0.6, s1); g.addColorStop(1, s2);
      c.fillStyle = g; c.fillRect(0, 0, w, h);
      var r = rnd(era * 31 + 7);
      if (dark > 0.3 || era === 4) for (var i = 0; i < 70; i++) { c.globalAlpha = 0.3 + r() * 0.7; c.fillStyle = '#fff'; c.fillRect(r() * w, r() * GY * 0.7, r() < 0.15 ? 1.4 : 0.8, r() < 0.15 ? 1.4 : 0.8); }
      c.globalAlpha = 1;
    });
  }
  // Mặt trời / mặt trăng và mây trôi (động, vẽ theo màn hình)
  function skyDecor(c, era, dark, vw, t, camX) {
    var night = dark > 0.3 || era === 4;
    var sx = vw * 0.72 - camX * 0.02, sy = era === 1 ? 120 : 80;
    c.save(); c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(sx, sy, 2, sx, sy, night ? 60 : 110);
    g.addColorStop(0, night ? 'rgba(220,230,255,0.5)' : 'rgba(255,240,200,0.75)'); g.addColorStop(1, 'rgba(255,200,120,0)');
    c.fillStyle = g; c.fillRect(sx - 120, sy - 120, 240, 240);
    c.restore();
    c.fillStyle = night ? '#f2f4ff' : (era === 1 ? '#fff1c8' : '#fff8e2'); circ(c, sx, sy, night ? 16 : 22); c.fill();
    if (night) { c.fillStyle = 'rgba(180,190,220,0.35)'; circ(c, sx - 5, sy - 3, 4); c.fill(); circ(c, sx + 6, sy + 5, 3); c.fill(); }
    // Mây
    var cc = night ? 'rgba(120,120,170,0.25)' : era === 3 ? 'rgba(200,200,205,0.55)' : 'rgba(255,255,255,0.55)';
    if (era === 4) cc = 'rgba(160,110,255,0.12)';
    c.fillStyle = cc;
    for (var i = 0; i < 6; i++) {
      var x = ((i * 260 + t * (6 + i * 2) - camX * 0.05) % (vw + 300) + vw + 300) % (vw + 300) - 150, y = 30 + (i * 53) % 120;
      ell(c, x, y, 50 + i * 6, 12); c.fill(); ell(c, x + 26, y - 8, 30, 12); c.fill(); ell(c, x - 30, y - 3, 26, 9); c.fill();
    }
  }
  // Lớp xa (thị sai 0.15)
  function farLayer(era, dark) {
    return layerCanvas('far' + era + '_' + (dark > 0.3 ? 1 : 0), TW, GY, function (c, w, h) {
      var p = PAL[era], r = rnd(era * 97 + 3), i, x;
      var col = dark > 0.3 && era < 4 ? mix(p.far, '#1a1a3a', 0.6) : p.far;
      var col2 = shade(col, -0.12);
      // dãy núi xa
      c.fillStyle = mix(col, PAL[era].sky[1], 0.45);
      c.beginPath(); c.moveTo(0, h);
      for (x = 0; x <= w; x += 30) c.lineTo(x, h - 120 - Math.sin(x / w * TAU * 2) * 30 - Math.sin(x / w * TAU * 5 + 1) * 14);
      c.lineTo(w, h); c.fill();
      if (era === 0) {
        // núi lửa
        c.fillStyle = col2; poly(c, [w * 0.3, h, w * 0.48, h - 190, w * 0.55, h - 190, w * 0.75, h]); c.fill();
        c.fillStyle = '#ff7a2a'; poly(c, [w * 0.48, h - 190, w * 0.515, h - 160, w * 0.55, h - 190]); c.fill();
        c.strokeStyle = 'rgba(255,120,40,0.6)'; c.lineWidth = 3; c.beginPath(); c.moveTo(w * 0.515, h - 165); c.quadraticCurveTo(w * 0.53, h - 120, w * 0.5, h - 60); c.stroke();
      } else if (era === 1) {
        // kim tự tháp và cồn cát
        [[0.2, 120], [0.32, 80], [0.7, 140]].forEach(function (q) {
          var px = w * q[0], ph = q[1];
          c.fillStyle = shade(col, 0.05); poly(c, [px - ph, h - 20, px, h - 20 - ph, px + ph, h - 20]); c.fill();
          c.fillStyle = shade(col, -0.15); poly(c, [px, h - 20 - ph, px + ph, h - 20, px + ph * 0.25, h - 20]); c.fill();
        });
      } else if (era === 2) {
        // núi mờ sương và chùa xa
        for (i = 0; i < 3; i++) { c.fillStyle = mix(col2, PAL[2].sky[2], 0.25 + i * 0.2); x = w * (0.15 + i * 0.33); poly(c, [x - 150, h, x - 20, h - 170 + i * 30, x + 30, h - 150 + i * 30, x + 160, h]); c.fill(); }
        c.fillStyle = shade(col2, -0.2); x = w * 0.62;
        for (i = 0; i < 4; i++) { var ww = 30 - i * 5; poly(c, [x - ww - 6, h - 50 - i * 22, x, h - 62 - i * 22, x + ww + 6, h - 50 - i * 22]); c.fill(); c.fillRect(x - ww * 0.6, h - 50 - i * 22, ww * 1.2, 12); }
      } else if (era === 3) {
        // đồi, cối xay gió, ống khói nhà máy
        c.fillStyle = col2; c.beginPath(); c.moveTo(0, h); for (x = 0; x <= w; x += 40) c.lineTo(x, h - 60 - Math.sin(x / w * TAU * 3) * 18); c.lineTo(w, h); c.fill();
        c.fillStyle = shade(col2, -0.2);
        [0.18, 0.66].forEach(function (q) { x = w * q; poly(c, [x - 8, h - 60, x - 4, h - 120, x + 4, h - 120, x + 8, h - 60]); c.fill(); });
        [0.4, 0.45, 0.85].forEach(function (q, j) { c.fillRect(w * q, h - 150 + j * 20, 10, 120); });
      } else {
        // thành phố tương lai
        for (i = 0; i < 46; i++) {
          x = r() * w; var bh = 60 + r() * 170, bw = 18 + r() * 30;
          c.fillStyle = mix('#1b1840', '#2e2a66', r());
          c.fillRect(x, h - bh, bw, bh);
          c.fillStyle = r() < 0.5 ? 'rgba(120,220,255,0.55)' : 'rgba(255,120,220,0.5)';
          for (var yy = h - bh + 6; yy < h - 6; yy += 9) for (var xx = x + 3; xx < x + bw - 3; xx += 6) if (r() < 0.35) c.fillRect(xx, yy, 2.5, 3);
        }
      }
    });
  }
  // Lớp gần (thị sai 0.45): cây cối, nhà cửa
  function midLayer(era, dark) {
    return layerCanvas('mid' + era + '_' + (dark > 0.3 ? 1 : 0), TW, GY, function (c, w, h) {
      var p = PAL[era], r = rnd(era * 13 + 11), i, x;
      var col = dark > 0.3 && era < 4 ? mix(p.mid, '#101830', 0.55) : p.mid;
      c.fillStyle = col; c.beginPath(); c.moveTo(0, h);
      for (x = 0; x <= w; x += 25) c.lineTo(x, h - 34 - Math.sin(x / w * TAU * 3 + era) * 12);
      c.lineTo(w, h); c.fill();
      for (i = 0; i < 9; i++) {
        x = (i + 0.3 + r() * 0.5) * w / 9;
        var base = h - 30, s = 0.8 + r() * 0.5, dk = shade(col, -0.2), lt = shade(col, 0.12);
        if (era === 0) { // dương xỉ & cây cọ cổ
          line(c, shade('#6b4a2a', -0.1), 4 * s, x, base, x + 6 * s, base - 70 * s);
          c.fillStyle = dk; for (var k = 0; k < 6; k++) { var a = -PI / 2 + (k - 2.5) * 0.45; c.beginPath(); c.ellipse(x + 6 * s + Math.cos(a) * 20 * s, base - 70 * s + Math.sin(a) * 12 * s, 22 * s, 5 * s, a, 0, TAU); c.fill(); }
        } else if (era === 1) { // cây chà là & cột đá
          if (i % 3 === 0) { c.fillStyle = shade('#d8b878', -0.1); c.fillRect(x - 5, base - 80 * s, 10, 80 * s); poly(c, [x - 5, base - 80 * s, x, base - 90 * s, x + 5, base - 80 * s]); c.fill(); }
          else { line(c, '#8a6238', 3.5 * s, x, base, x - 4 * s, base - 64 * s); c.fillStyle = '#5f8a3a'; for (k = 0; k < 5; k++) { a = -PI / 2 + (k - 2) * 0.6; c.beginPath(); c.ellipse(x - 4 * s + Math.cos(a) * 16 * s, base - 64 * s + Math.sin(a) * 8 * s + 6, 18 * s, 4 * s, a, 0, TAU); c.fill(); } }
        } else if (era === 2) { // tre & hoa đào
          if (i % 2) { for (k = 0; k < 3; k++) { line(c, shade('#7a9a4a', k * 0.05), 3, x + k * 6, base, x + k * 6 + 3, base - 90 * s); } c.fillStyle = shade('#5f8a3a', 0.05); for (k = 0; k < 8; k++) { ell(c, x + r() * 24 - 4, base - 40 * s - r() * 50 * s, 8, 2.5, r() - 0.5); c.fill(); } }
          else { line(c, '#5a3a2a', 4 * s, x, base, x + 3, base - 46 * s); c.fillStyle = dark > 0.3 ? '#b0708a' : '#f4a6c0'; for (k = 0; k < 7; k++) { circ(c, x + 3 + (r() - 0.5) * 40 * s, base - 50 * s - r() * 26 * s, 9 * s + r() * 6); c.fill(); } }
        } else if (era === 3) { // nhà ngói & hàng rào
          if (i % 2 === 0) { c.fillStyle = shade('#b8a48a', dark > 0.3 ? -0.5 : 0); c.fillRect(x - 18 * s, base - 34 * s, 36 * s, 34 * s); c.fillStyle = shade('#8a3a2a', dark > 0.3 ? -0.4 : 0); poly(c, [x - 22 * s, base - 34 * s, x, base - 54 * s, x + 22 * s, base - 34 * s]); c.fill(); c.fillStyle = dark > 0.3 ? '#ffd47a' : '#4a5a6a'; c.fillRect(x - 6 * s, base - 26 * s, 8 * s, 8 * s); }
          else { line(c, '#4a5a3a', 3, x, base, x, base - 40 * s); c.fillStyle = shade('#5a7a3a', dark > 0.3 ? -0.4 : 0); circ(c, x, base - 46 * s, 16 * s); c.fill(); }
        } else { // tháp neon
          var bh = 70 + r() * 70, bw = 20 + r() * 14;
          c.fillStyle = '#242850'; c.fillRect(x - bw / 2, base - bh, bw, bh + 30);
          c.fillStyle = r() < 0.5 ? '#5fd0ff' : '#ff6ad5'; c.fillRect(x - bw / 2, base - bh, bw, 3); c.fillRect(x - 1, base - bh - 18, 2, 18);
          c.globalAlpha = 0.6; for (var yy = base - bh + 10; yy < base; yy += 10) c.fillRect(x - bw / 2 + 4, yy, bw - 8, 2); c.globalAlpha = 1;
        }
      }
    });
  }
  // Mặt đất (lặp theo chiều ngang, đi cùng chiến trường)
  function groundTile(era, dark) {
    return layerCanvas('gnd' + era + '_' + (dark > 0.3 ? 1 : 0), TW, WH - GY + 26, function (c, w, h) {
      var p = PAL[era], r = rnd(era * 7 + 5), i, top = 14;
      var gcol = dark > 0.3 && era < 4 ? mix(p.ground, '#14182a', 0.45) : p.ground;
      var tcol = dark > 0.3 && era < 4 ? mix(p.top, '#14182a', 0.45) : p.top;
      c.fillStyle = grad(c, top, h, shade(gcol, 0.05), shade(gcol, -0.35)); c.fillRect(0, top, w, h);
      // lớp đất, đá nhỏ
      for (i = 0; i < 160; i++) { c.fillStyle = r() < 0.5 ? shade(gcol, -0.15) : shade(gcol, 0.1); ell(c, r() * w, top + 14 + r() * (h - 20), 2 + r() * 5, 1 + r() * 2); c.fill(); }
      var sc = mix(p.stone, gcol, 0.45);
      for (i = 0; i < 12; i++) { var sx = r() * w, sy = top + 30 + r() * (h - 40); c.fillStyle = shade(sc, -0.15); ell(c, sx, sy, 4 + r() * 5, 2 + r() * 2.5); c.fill(); c.fillStyle = shade(sc, 0.08); ell(c, sx - 1, sy - 1, 2 + r() * 2.5, 0.9); c.fill(); }
      if (era === 4) { c.strokeStyle = 'rgba(95,208,255,0.25)'; c.lineWidth = 1; for (i = 0; i < w; i += 60) { c.beginPath(); c.moveTo(i, top + 6); c.lineTo(i + 30, h); c.stroke(); } c.fillStyle = 'rgba(95,208,255,0.6)'; c.fillRect(0, top + 1, w, 1.5); }
      // mép cỏ / cát phía trên
      c.fillStyle = tcol; c.fillRect(0, top - 3, w, 8);
      c.fillStyle = shade(tcol, 0.18);
      for (i = 0; i < w; i += 3) { var hh = 2 + r() * (era === 1 ? 2 : 6); poly(c, [i, top + 2, i + 1.5, top - hh, i + 3, top + 2]); c.fill(); }
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(0, top + 5, w, 4);
    });
  }
  function drawLayer(c, cv, f, camX, visW, y, worldW, worldH) {
    var p0 = camX * f;
    var start = Math.floor(p0 / TW) * TW;
    for (var p = start; p < p0 + visW + TW; p += TW) c.drawImage(cv, p + camX * (1 - f), y, worldW || TW, worldH || cv.height / RES);
  }
  S.background = function (c, era, dark, camX, visW, t, b) {
    // Trời vẽ phủ cả khung nhìn
    var top = Math.min(0, S.topY || 0);
    if (top < 0) { c.fillStyle = PAL[era].sky[0]; if (dark > 0.3 && era < 4) c.fillStyle = mix(PAL[era].sky[0], '#0b0d2a', 0.85); c.fillRect(camX - 2, top - 2, visW + 4, -top + 4); }
    c.drawImage(sky(era, dark), camX - 2, 0, visW + 4, WH);
    c.save();
    c.translate(camX, 0);
    skyDecor(c, era, dark, visW, t, camX);
    c.restore();
    drawLayer(c, farLayer(era, dark), 0.15, camX, visW, 0);
    // ánh sáng núi lửa / đèn thành phố nhấp nháy
    if (era === 0) {
      c.save(); c.globalCompositeOperation = 'lighter';
      var vx = camX * 0.85 + TW * 0.515, k0 = Math.floor((camX * 0.15) / TW);
      for (var q = k0 - 1; q <= k0 + 2; q++) {
        var cx = TW * 0.515 + q * TW + camX * 0.85;
        if (cx < camX - 200 || cx > camX + visW + 200) continue;
        var g = c.createRadialGradient(cx, GY - 190, 4, cx, GY - 190, 70);
        g.addColorStop(0, 'rgba(255,140,50,' + (0.45 + Math.sin(t * 3) * 0.12) + ')'); g.addColorStop(1, 'rgba(255,80,20,0)');
        c.fillStyle = g; c.fillRect(cx - 80, GY - 270, 160, 160);
      }
      c.restore();
    }
    drawLayer(c, midLayer(era, dark), 0.45, camX, visW, 0);
    // sương mỏng giữa các lớp
    c.fillStyle = grad(c, GY - 90, GY - 10, 'rgba(255,255,255,0)', era === 4 ? 'rgba(90,60,160,0.25)' : dark > 0.3 ? 'rgba(40,40,80,0.25)' : 'rgba(255,245,225,0.22)');
    c.fillRect(camX - 2, GY - 90, visW + 4, 80);
    drawLayer(c, groundTile(era, dark), 1, camX, visW, GY - 26);
  };

  /* =================== HẠT BAY LƠ LỬNG THEO VÙNG =================== */
  var amb = [];
  function ambient(c, era, dark, camX, visW, t, dt) {
    var want = 46;
    while (amb.length < want) amb.push({ x: Math.random(), y: Math.random(), s: Math.random(), p: Math.random() * TAU });
    var night = dark > 0.3;
    c.save();
    for (var i = 0; i < amb.length; i++) {
      var a = amb[i], x, y, col, sz;
      if (era === 0) { a.y -= dt * (0.02 + a.s * 0.03); a.x += Math.sin(t + a.p) * dt * 0.004; col = 'rgba(255,' + (120 + a.s * 80 | 0) + ',60,'; sz = 1 + a.s * 1.5; }
      else if (era === 1) { a.x += dt * (0.05 + a.s * 0.06); a.y += Math.sin(t * 2 + a.p) * dt * 0.01; col = 'rgba(240,210,150,'; sz = 0.8 + a.s; }
      else if (era === 2) { a.x += dt * (0.015 + a.s * 0.02); a.y += dt * (0.03 + a.s * 0.02); col = night ? 'rgba(200,255,120,' : 'rgba(255,170,200,'; sz = night ? 1.3 : 1.6 + a.s * 1.4; }
      else if (era === 3) { a.x += dt * 0.012; a.y -= dt * (0.01 + a.s * 0.015); col = 'rgba(200,200,200,'; sz = 4 + a.s * 8; }
      else { a.y -= dt * (0.01 + a.s * 0.02); a.x += Math.sin(t + a.p) * dt * 0.003; col = a.s < 0.5 ? 'rgba(95,208,255,' : 'rgba(255,106,213,'; sz = 1 + a.s; }
      if (a.y < 0) a.y += 1; if (a.y > 1) a.y -= 1; if (a.x > 1) a.x -= 1; if (a.x < 0) a.x += 1;
      x = camX + a.x * visW; y = 30 + a.y * (GY + 40);
      if (era === 3 && i > 18) continue;
      var al = era === 3 ? 0.05 : (0.35 + 0.35 * Math.sin(t * 3 + a.p * 3));
      if (era === 2 && !night) {
        c.fillStyle = col + '0.8)'; c.save(); c.translate(x, y); c.rotate(t + a.p); ell(c, 0, 0, sz, sz * 0.55); c.fill(); c.restore();
      } else {
        if (era !== 3) c.globalCompositeOperation = 'lighter';
        c.fillStyle = col + al + ')'; circ(c, x, y, sz); c.fill();
        c.globalCompositeOperation = 'source-over';
      }
    }
    c.restore();
  }

  /* =================== THÀNH CHI TIẾT =================== */
  var baseCache = {};
  var BW = 190, BH = 250;     // khung vẽ thành: x -95..95, y -240..10
  function baseCanvas(era, side) {
    var key = era + '_' + side;
    if (baseCache[key]) return baseCache[key];
    var cv = mk(BW * RES, BH * RES), c = cv.getContext('2d');
    c.scale(RES, RES); c.translate(BW / 2, BH - 10);
    if (side === 1) { c.translate(0, 0); c.scale(-1, 1); }
    drawBaseStatic(c, era, D.TEAM[side]);
    baseCache[key] = cv;
    return cv;
  }
  function bricks(c, x, y, w, h, bh, col) {
    c.strokeStyle = col; c.lineWidth = 0.6;
    for (var yy = y + bh, row = 0; yy < y + h; yy += bh, row++) {
      c.beginPath(); c.moveTo(x, yy); c.lineTo(x + w, yy); c.stroke();
      for (var xx = x + (row % 2 ? bh : 0); xx < x + w; xx += bh * 2) { c.beginPath(); c.moveTo(xx, yy); c.lineTo(xx, yy - bh); c.stroke(); }
    }
  }
  function drawBaseStatic(c, era, tm) {
    var i;
    function outl(w) { c.lineWidth = w || 1.4; c.strokeStyle = 'rgba(20,12,8,0.55)'; c.stroke(); }
    if (era === 0) {
      // Núi đá có hang
      c.fillStyle = grad(c, -170, 0, '#a59a86', '#5e5548');
      c.beginPath(); c.moveTo(-88, 0); c.lineTo(-80, -70); c.lineTo(-62, -120); c.lineTo(-30, -150); c.lineTo(-4, -142); c.lineTo(20, -110); c.lineTo(44, -80); c.lineTo(60, -36); c.lineTo(70, 0); c.closePath(); c.fill(); outl(1.6);
      c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(-60, -118); c.lineTo(-30, -146); c.lineTo(-6, -138); c.stroke();
      c.fillStyle = 'rgba(0,0,0,0.15)'; poly(c, [-30, -150, -10, -60, 20, -110]); c.fill();
      // Cửa hang
      c.fillStyle = '#1e140c'; c.beginPath(); c.moveTo(-10, 0); c.quadraticCurveTo(-8, -52, 18, -56); c.quadraticCurveTo(44, -50, 46, 0); c.closePath(); c.fill();
      // Lều da trên núi
      c.fillStyle = '#c69a62'; poly(c, [-70, -112, -50, -150, -30, -116]); c.fill(); outl(1);
      c.fillStyle = tm.main; poly(c, [-62, -116, -50, -140, -38, -116]); c.fill();
      line(c, '#5a3a22', 1.5, -52, -156, -50, -150); line(c, '#5a3a22', 1.5, -48, -156, -50, -150);
      // Giàn gỗ canh gác (nơi đặt tháp)
      for (i = 0; i < 2; i++) line(c, '#6b4423', 4, 2 + i * 22, 0, 4 + i * 18, -214);
      for (i = 0; i < 6; i++) line(c, '#7a5232', 2.2, 2, -20 - i * 34, 24, -38 - i * 34);
      // Hàng rào cọc nhọn phía trước
      for (i = 0; i < 9; i++) {
        var x = -86 + i * 16 + (i > 5 ? 10 : 0), hh = 40 + (i % 3) * 7;
        if (x > 0 && x < 46) continue;
        c.fillStyle = i % 2 ? '#8a5a30' : '#a06a38'; poly(c, [x - 6, 0, x - 6, -hh, x, -hh - 10, x + 6, -hh, x + 6, 0]); c.fill(); outl(1);
      }
      line(c, '#5a3a1e', 2, -88, -22, 76, -22);
      // Cột vật tổ sơn màu phe
      c.fillStyle = '#8a5a30'; c.fillRect(56, -86, 14, 86);
      for (i = 0; i < 3; i++) { c.fillStyle = i % 2 ? tm.main : '#d9a066'; rr(c, 54, -84 + i * 26, 18, 20, 4); c.fill(); outl(1); fillE(c, '#fff', 66, -76 + i * 26, 2.4, 2.4); fillE(c, '#111', 66.5, -76 + i * 26, 1.2, 1.2); }
      c.fillStyle = '#efe6cf'; poly(c, [50, -88, 63, -98, 76, -88]); c.fill();
    } else if (era === 1) {
      // Kim tự tháp bậc (ziggurat)
      var tiers = [[-90, 80, 60], [-70, 66, 54], [-50, 50, 48]];
      var y = 0;
      tiers.forEach(function (tr, j) {
        var x0 = tr[0], w = (-x0) + tr[1], hgt = tr[2];
        c.fillStyle = grad(c, y - hgt, y, '#ecd29a', '#b8925a'); c.fillRect(x0, y - hgt, w, hgt);
        c.strokeStyle = 'rgba(20,12,8,0.5)'; c.lineWidth = 1.4; c.strokeRect(x0, y - hgt, w, hgt);
        bricks(c, x0, y - hgt, w, hgt, 8, 'rgba(120,80,40,0.35)');
        c.fillStyle = tm.main; c.fillRect(x0 + 6, y - hgt + 4, 10, hgt - 14); poly(c, [x0 + 6, y - 10, x0 + 11, y - 4, x0 + 16, y - 10]); c.fill();
        c.fillStyle = '#e1b44a'; c.fillRect(x0 + 6, y - hgt + 4, 10, 3);
        y -= hgt;
      });
      // Đền trên đỉnh
      c.fillStyle = '#f5e2b8'; c.fillRect(-36, y - 46, 64, 46);
      c.fillStyle = '#b8925a'; for (i = 0; i < 4; i++) c.fillRect(-32 + i * 16, y - 44, 6, 44);
      c.fillStyle = grad(c, y - 62, y - 44, '#ffe08a', '#a8701c'); poly(c, [-42, y - 44, -4, y - 66, 34, y - 44]); c.fill(); outl(1.2);
      // Cổng đồng
      c.fillStyle = grad(c, -50, 0, '#d9a03a', '#7a4a14'); c.beginPath(); c.moveTo(30, 0); c.lineTo(30, -36); c.quadraticCurveTo(44, -50, 58, -36); c.lineTo(58, 0); c.closePath(); c.fill(); outl(1.2);
      for (i = 0; i < 3; i++) for (var j = 0; j < 2; j++) fillE(c, '#ffe08a', 37 + j * 14, -28 + i * 10, 1.6, 1.6);
      // Cột cho tháp
      c.fillStyle = '#d8bb84'; c.fillRect(4, -214, 22, 60);
    } else if (era === 2) {
      // Thành đá & lầu mái cong
      c.fillStyle = grad(c, -210, -60, '#d8d4cc', '#8d8a84'); c.fillRect(-46, -200, 70, 140);
      bricks(c, -46, -200, 70, 140, 10, 'rgba(60,50,40,0.3)');
      c.strokeStyle = 'rgba(20,12,8,0.5)'; c.lineWidth = 1.4; c.strokeRect(-46, -200, 70, 140);
      [[-200, 50], [-146, 44]].forEach(function (rf) {
        var yy = rf[0], hw = rf[1];
        c.fillStyle = shade(tm.dark, -0.1);
        c.beginPath(); c.moveTo(-11 - hw - 8, yy + 4); c.quadraticCurveTo(-11 - hw + 4, yy - 2, -11 - hw * 0.6, yy - 12); c.lineTo(-11 + hw * 0.6, yy - 12); c.quadraticCurveTo(-11 + hw - 4, yy - 2, -11 + hw + 8, yy + 4); c.lineTo(-11 + hw, yy + 2); c.lineTo(-11 - hw, yy + 2); c.closePath(); c.fill(); outl(1.2);
        c.fillStyle = tm.main; c.fillRect(-11 - hw, yy + 2, hw * 2, 4);
        c.fillStyle = '#e8c25a'; c.fillRect(-11 - hw * 0.6, yy - 13, hw * 1.2, 2);
      });
      c.fillStyle = '#2a2420'; for (i = 0; i < 2; i++) { rr(c, -30 + i * 30, -130, 10, 16, 5); c.fill(); }
      // Tường thành răng cưa
      c.fillStyle = grad(c, -76, 0, '#c9c5bd', '#7d7a74'); c.fillRect(-90, -70, 160, 70);
      bricks(c, -90, -70, 160, 70, 9, 'rgba(60,50,40,0.3)');
      c.strokeStyle = 'rgba(20,12,8,0.5)'; c.strokeRect(-90, -70, 160, 70);
      c.fillStyle = '#b8b4ac'; for (i = 0; i < 9; i++) { c.fillRect(-90 + i * 18, -80, 11, 10); }
      // Cổng gỗ vòm
      c.fillStyle = '#2a1a10'; c.beginPath(); c.moveTo(34, 0); c.lineTo(34, -30); c.arc(48, -30, 14, PI, TAU); c.lineTo(62, 0); c.closePath(); c.fill();
      c.fillStyle = '#7a4a22'; c.beginPath(); c.moveTo(37, 0); c.lineTo(37, -30); c.arc(48, -30, 11, PI, TAU); c.lineTo(59, 0); c.closePath(); c.fill();
      line(c, '#4a2a10', 1, 48, -41, 48, 0); for (i = 0; i < 3; i++) fillE(c, '#d9b24a', 44, -24 + i * 9, 1.4, 1.4);
    } else if (era === 3) {
      // Pháo đài gạch & tháp đồng hồ
      c.fillStyle = grad(c, -224, -70, '#c8735a', '#8a4632'); c.fillRect(-6, -214, 36, 150);
      bricks(c, -6, -214, 36, 150, 7, 'rgba(60,20,10,0.35)');
      c.strokeStyle = 'rgba(20,12,8,0.55)'; c.lineWidth = 1.4; c.strokeRect(-6, -214, 36, 150);
      c.fillStyle = '#f4efe0'; circ(c, 12, -186, 11); c.fill(); outl(1.2);
      line(c, '#222', 1.6, 12, -186, 12, -194); line(c, '#222', 1.6, 12, -186, 18, -186);
      c.fillStyle = '#3d4250'; poly(c, [-10, -214, 12, -236, 34, -214]); c.fill(); outl(1);
      c.fillStyle = '#5a5a5e'; c.fillRect(-60, -160, 12, 90);
      // Tường dốc kiểu pháo đài sao
      c.fillStyle = grad(c, -80, 0, '#b96a50', '#6e3626');
      c.beginPath(); c.moveTo(-90, 0); c.lineTo(-90, -74); c.lineTo(50, -74); c.lineTo(74, 0); c.closePath(); c.fill(); outl(1.6);
      bricks(c, -90, -74, 150, 74, 8, 'rgba(60,20,10,0.3)');
      c.fillStyle = '#d8d0c0'; c.fillRect(-92, -80, 144, 7);
      for (i = 0; i < 4; i++) { c.fillStyle = '#2a1a14'; rr(c, -78 + i * 30, -56, 14, 10, 3); c.fill(); }
      c.fillStyle = tm.main; for (i = 0; i < 6; i++) { poly(c, [-88 + i * 24, -80, -76 + i * 24, -80, -82 + i * 24, -70]); c.fill(); }
      c.fillStyle = '#1e140c'; rr(c, 30, -40, 26, 40, 4); c.fill();
      c.fillStyle = '#4a4d55'; for (i = 0; i < 5; i++) c.fillRect(32 + i * 5, -38, 2, 38);
    } else {
      // Căn cứ tương lai
      c.fillStyle = grad(c, -236, 0, '#e8eef6', '#6a7890');
      c.beginPath(); c.moveTo(-4, -60); c.lineTo(0, -222); c.lineTo(14, -238); c.lineTo(28, -222); c.lineTo(32, -60); c.closePath(); c.fill(); outl(1.4);
      c.fillStyle = tm.glow; c.globalAlpha = 0.8; for (i = 0; i < 6; i++) c.fillRect(11, -214 + i * 26, 6, 14); c.globalAlpha = 1;
      c.fillStyle = grad(c, -90, 0, '#cfd8e4', '#4c586c');
      c.beginPath(); c.moveTo(-90, 0); c.lineTo(-84, -70); c.lineTo(-30, -96); c.lineTo(40, -84); c.lineTo(72, -30); c.lineTo(76, 0); c.closePath(); c.fill(); outl(1.6);
      c.strokeStyle = tm.glow; c.lineWidth = 1.4; c.globalAlpha = 0.85;
      c.beginPath(); c.moveTo(-80, -62); c.lineTo(-30, -86); c.lineTo(36, -76); c.lineTo(64, -30); c.stroke();
      c.beginPath(); c.moveTo(-84, -20); c.lineTo(70, -20); c.stroke();
      c.globalAlpha = 1;
      c.fillStyle = '#2a3046'; for (i = 0; i < 4; i++) { rr(c, -70 + i * 26, -58, 16, 9, 3); c.fill(); }
      c.fillStyle = tm.main; poly(c, [-60, -40, -20, -40, -24, -32, -56, -32]); c.fill();
      c.fillStyle = '#1b2132'; rr(c, 34, -44, 30, 44, 6); c.fill();
    }
  }
  // Phần động của thành: cờ, đuốc, khói/lửa khi hư, khiên
  S.base = function (c, s, b, t) {
    var era = s.era, x = s.base.x, dir = s.dir, tm = D.TEAM[s.id];
    var cv = baseCanvas(era, s.id);
    c.drawImage(cv, x - BW / 2, GY - BH + 10, BW, BH);
    var hpR = Math.max(0, s.base.hp / s.base.maxHp);
    c.save(); c.translate(x, GY); c.scale(dir, 1);
    // Cờ bay
    var fx = era === 0 ? -50 : era === 1 ? -4 : era === 2 ? -11 : era === 3 ? 12 : 14;
    var fy = era === 0 ? -156 : era === 1 ? -238 : era === 2 ? -214 : era === 3 ? -236 : -238;
    line(c, '#3a2a1a', 2, fx, fy, fx, fy - 34);
    c.fillStyle = tm.main;
    c.beginPath(); c.moveTo(fx, fy - 34);
    for (var k = 0; k <= 8; k++) c.lineTo(fx + k * 3.2, fy - 34 + Math.sin(t * 6 - k * 0.7) * 2.2 * k / 8);
    for (k = 8; k >= 0; k--) c.lineTo(fx + k * 3.2, fy - 20 + Math.sin(t * 6 - k * 0.7) * 2.2 * k / 8);
    c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.8)'; circ(c, fx + 12, fy - 27 + Math.sin(t * 6 - 3) * 1, 2.4); c.fill();
    // Đuốc / lửa / đèn (sáng cộng màu)
    var lights = TORCH[era];
    for (k = 0; k < lights.length; k++) torch(c, lights[k][0], lights[k][1], t + k, era, tm);
    c.restore();
    // Hư hại: khói và lửa
    if (hpR < 0.6 && Math.random() < (0.6 - hpR) * 0.5) S.smoke(x + dir * (Math.random() * 60 - 40), 90 + Math.random() * 80, 1, 'rgba(60,55,50,0.45)', 10);
    if (hpR < 0.35 && Math.random() < 0.3) S.burst(x + dir * (Math.random() * 60 - 30), 60 + Math.random() * 80, 1, '#ff9a3a', 30, 0.6, 2.5, -60, true);
    if (s.base.hitT > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = s.base.hitT * 1.2; fillE(c, 'rgba(255,120,80,0.5)', x + dir * 50, GY - 50, 30, 50); c.restore(); }
    S.towers(c, s, b, t);
    // Khiên năng lượng (phép Khiên Thần hoặc khi trùm còn sống)
    if (s.base.shieldT > 0 || s.base.bossLock > 0) {
      c.save(); c.globalCompositeOperation = 'lighter';
      var a = 0.18 + Math.sin(t * 4) * 0.06, cx = x + dir * 8;
      var g = c.createRadialGradient(cx, GY - 90, 40, cx, GY - 90, 130);
      g.addColorStop(0, 'rgba(120,220,255,0)'); g.addColorStop(0.85, 'rgba(120,220,255,' + a + ')'); g.addColorStop(1, 'rgba(200,245,255,' + (a * 2) + ')');
      c.fillStyle = g; ell(c, cx, GY - 90, 112, 130); c.fill();
      c.strokeStyle = 'rgba(200,245,255,' + (0.4 + Math.sin(t * 5) * 0.2) + ')'; c.lineWidth = 1.5; c.stroke();
      c.restore();
    }
  };
  var TORCH = [[[18, -10], [72, -96]], [[-30, -56], [62, -6]], [[-30, -120], [10, -120], [66, -48]], [[-50, -84], [58, -46]], [[-60, -44], [60, -20]]];
  S.lightsFrom = [];
  function torch(c, x, y, t, era, tm) {
    var f = 0.8 + Math.sin(t * 13) * 0.1 + Math.sin(t * 7.3) * 0.1;
    if (era <= 1) { line(c, '#5a3a1e', 2.5, x, y, x, y + 14); }
    else if (era === 2) { c.fillStyle = '#c0392b'; ell(c, x, y + 4, 4, 5); c.fill(); c.fillStyle = '#e8c25a'; c.fillRect(x - 3, y - 2, 6, 1.5); }
    else if (era === 3) { c.fillStyle = '#2a2a2e'; c.fillRect(x - 3, y, 6, 8); }
    c.save(); c.globalCompositeOperation = 'lighter';
    var col = era === 4 ? tm.glow : '#ffaa40';
    var g = c.createRadialGradient(x, y, 0, x, y, 26 * f);
    g.addColorStop(0, era === 4 ? 'rgba(120,220,255,0.6)' : 'rgba(255,190,90,0.7)'); g.addColorStop(1, 'rgba(255,120,40,0)');
    c.fillStyle = g; c.fillRect(x - 30, y - 30, 60, 60);
    c.fillStyle = col; ell(c, x, y - 2, 2.6 * f, era === 4 ? 2.6 : 4.5 * f); c.fill();
    c.fillStyle = '#fff6d0'; ell(c, x, y - 1, 1.2, 2 * f); c.fill();
    c.restore();
  }

  /* =================== THÁP =================== */
  var TMAT = ['#7a5232', '#c9a24a', '#8d8f94', '#6a6c74', '#8a96aa'];
  S.towers = function (c, s, b, t) {
    for (var k = 0; k < s.slots; k++) {
      var pos = b.towerPos(s, k), tw = s.towers[k], y = GY - pos.h, era = s.era, tm = D.TEAM[s.id];
      c.save(); c.translate(pos.x, y); c.scale(s.dir, 1);
      // bệ tháp
      c.fillStyle = grad(c, 6, 16, shade(TMAT[era], 0.15), shade(TMAT[era], -0.3)); rr(c, -14, 6, 32, 8, 2); c.fill();
      c.strokeStyle = 'rgba(20,12,8,0.5)'; c.lineWidth = 1; c.stroke();
      line(c, shade(TMAT[era], -0.35), 2, -10, 14, -4, 22); line(c, shade(TMAT[era], -0.35), 2, 14, 14, 8, 22);
      if (!tw) {
        c.globalAlpha = 0.35 + Math.sin(t * 3 + k) * 0.15; c.strokeStyle = '#ffd36a'; c.setLineDash([3, 3]); rr(c, -10, -12, 24, 18, 4); c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
      } else {
        turret(c, tw, era, tm, t);
        for (var l = 0; l <= tw.lv; l++) { c.fillStyle = '#ffd36a'; poly(c, [-6 + l * 6, 17, -4.5 + l * 6, 14, -3 + l * 6, 17]); c.fill(); }
      }
      c.restore();
    }
  };
  function turret(c, tw, era, tm, t) {
    var ty = tw.type, mat = TMAT[era], ang = tw.ang || 0, rec = tw.flash > 0 ? -3 : 0;
    // thân
    c.fillStyle = grad(c, -8, 6, shade(mat, 0.2), shade(mat, -0.25)); rr(c, -9, -4, 20, 10, 3); c.fill();
    c.strokeStyle = 'rgba(20,12,8,0.5)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = tm.main; c.fillRect(-9, 2, 20, 2.5);
    if (ty === 2) { // làm chậm: vạc / pha lê / lỗ thông hơi, không xoay
      if (era <= 1) { c.fillStyle = '#3a2a1e'; ell(c, 1, -7, 9, 5); c.fill(); fillE(c, era ? '#c9a070' : '#9ad14a', 1, -9, 7, 2.5); }
      else if (era === 2) { c.fillStyle = '#5a5a5e'; rr(c, -5, -16, 12, 12, 3); c.fill(); fillE(c, 'rgba(220,220,220,0.6)', 1 + Math.sin(t * 2) * 2, -20 - (t * 8) % 6, 4, 3); }
      else {
        c.save(); c.globalCompositeOperation = 'lighter';
        var g = c.createRadialGradient(1, -12, 1, 1, -12, 12); g.addColorStop(0, 'rgba(200,250,255,0.9)'); g.addColorStop(1, 'rgba(120,220,255,0)');
        c.fillStyle = g; c.fillRect(-12, -25, 26, 26); c.restore();
        c.fillStyle = '#bff4ff'; poly(c, [1, -22 + Math.sin(t * 3) * 1.5, 6, -12, 1, -4, -4, -12]); c.fill();
      }
      return;
    }
    c.save(); c.translate(2, -4); c.rotate(ang);
    c.translate(rec, 0);
    if (ty === 0) { // bắn nhanh
      if (era <= 1) { c.fillStyle = '#8a5a2e'; rr(c, -4, -2, 16, 4, 1.5); c.fill(); c.strokeStyle = era ? '#c9a24a' : '#6b4423'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(10, -7); c.quadraticCurveTo(14, 0, 10, 7); c.stroke(); }
      else if (era === 2) { c.fillStyle = '#6b4423'; rr(c, -5, -3, 18, 6, 2); c.fill(); c.fillStyle = '#8a8f99'; c.fillRect(-2, -6, 10, 3); }
      else if (era === 3) { c.fillStyle = '#3a3d45'; rr(c, -4, -4, 10, 8, 2); c.fill(); for (var i = -1; i <= 1; i++) { c.fillStyle = '#555a64'; c.fillRect(6, i * 2.2 - 0.8 + Math.sin(t * 30 + i) * 0.4, 12, 1.6); } }
      else { c.fillStyle = '#4c5568'; rr(c, -4, -4, 18, 3, 1.5); c.fill(); rr(c, -4, 1, 18, 3, 1.5); c.fill(); c.fillStyle = tm.glow; circ(c, 15, -2.5, 1.4); c.fill(); circ(c, 15, 2.5, 1.4); c.fill(); }
    } else if (ty === 1) { // nổ lan
      if (era === 0) { line(c, '#6b4423', 3, -6, 0, 12, -8); fillE(c, '#8f8c80', 13, -10, 4, 4); }
      else if (era === 1) { c.fillStyle = '#7a4a14'; rr(c, -2, -6, 14, 12, 4); c.fill(); fillE(c, '#2a2420', 10, -4, 4, 2); }
      else if (era === 2) { c.fillStyle = '#5a5048'; rr(c, -4, -4, 20, 8, 3); c.fill(); c.fillStyle = '#c9a24a'; c.fillRect(2, -4, 2, 8); }
      else if (era === 3) { c.fillStyle = '#2a2c32'; rr(c, -4, -5, 18, 10, 4); c.fill(); c.fillStyle = '#15161a'; circ(c, 14, 0, 4); c.fill(); }
      else { c.fillStyle = '#4c5568'; rr(c, -4, -6, 16, 12, 3); c.fill(); c.fillStyle = '#d8d8e0'; for (i = 0; i < 3; i++) { circ(c, 12, -3.5 + i * 3.5, 1.4); c.fill(); } }
    } else { // xuyên thấu
      if (era === 0) { line(c, '#6b4423', 2, -6, 0, 16, 0); c.fillStyle = '#9a9a8a'; poly(c, [16, -2, 21, 0, 16, 2]); c.fill(); }
      else if (era === 1 || era === 2) { c.fillStyle = '#8a5a2e'; rr(c, -6, -2.5, 24, 5, 2); c.fill(); c.strokeStyle = era === 1 ? '#c9a24a' : '#5a3a22'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(12, -10); c.quadraticCurveTo(18, 0, 12, 10); c.stroke(); if (era === 2) { c.fillStyle = '#ff8a2a'; circ(c, 18, 0, 1.6); c.fill(); } }
      else if (era === 3) { c.fillStyle = '#3a3d45'; c.fillRect(-4, -1.6, 26, 3.2); c.fillStyle = '#5a3a22'; rr(c, -6, -3, 10, 6, 2); c.fill(); }
      else { c.fillStyle = '#4c5568'; rr(c, -6, -4, 28, 8, 3); c.fill(); c.fillStyle = tm.glow; c.fillRect(0, -1, 22, 2); }
    }
    c.restore();
    if (tw.flash > 0) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = tw.flash * 6; fillE(c, '#ffd080', 2 + Math.cos(ang) * 18, -4 + Math.sin(ang) * 18, 6, 6); c.restore(); }
  }

  /* =================== BÓNG ĐỔ DƯỚI QUÂN =================== */
  S.shadows = function (c, all) {
    c.fillStyle = 'rgba(0,0,0,0.28)';
    for (var i = 0; i < all.length; i++) {
      var u = all[i];
      var w = u.boss ? 60 : Math.max(9, u.r * 1.15), y = GY + B.LANES[u.lane] + 1;
      if (u.ud.look.mount === 'hoverbike' || u.ud.look.kind === 'plasma') { c.globalAlpha = 0.6; }
      if (u.dead) c.globalAlpha = Math.max(0, 1 - u.deadT);
      ell(c, u.x, y, w, w * 0.22); c.fill();
      c.globalAlpha = 1;
    }
  };

  /* =================== ĐẠN ĐẸP HƠN (có quầng sáng, vệt đuôi) =================== */
  var GLOW = { fireball: '255,140,40', meteor: '255,120,30', plasma: '220,120,255', laser: '95,208,255', ice: '170,240,255', rocket: '255,170,80', shell: '255,200,120', bullet: '255,230,150' };
  var baseProj = S.projectile;
  S.projectile = function (c, p, t) {
    if (p.wait > 0) return;
    var x = p.x, y = GY - p.h, ang = p.ang != null ? -p.ang : 0, gl = GLOW[p.kind];
    if (gl) {
      c.save(); c.globalCompositeOperation = 'lighter';
      var r = p.kind === 'meteor' ? 26 : p.kind === 'fireball' || p.kind === 'plasma' ? 16 : 9;
      var g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(' + gl + ',0.8)'); g.addColorStop(1, 'rgba(' + gl + ',0)');
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
      c.restore();
      if ((p.kind === 'meteor' || p.kind === 'fireball' || p.kind === 'rocket') && Math.random() < 0.7) S.burst(x, p.h, 1, p.kind === 'rocket' ? '#ffd080' : '#ff9a3a', 20, 0.35, p.kind === 'meteor' ? 4 : 2.4, -20, true);
      if (p.kind === 'meteor' && Math.random() < 0.4) S.smoke(x, p.h, 1, 'rgba(80,60,50,0.4)', 7);
    }
    c.save(); c.translate(x, y);
    switch (p.kind) {
      case 'boulder': case 'stone':
        c.rotate(t * 8); var rs = p.kind === 'boulder' ? 6 : 3.2;
        c.fillStyle = grad(c, -rs, rs, '#a8a294', '#5e584c'); poly(c, [-rs, -rs * 0.3, -rs * 0.4, -rs, rs * 0.6, -rs * 0.8, rs, rs * 0.2, rs * 0.3, rs, -rs * 0.7, rs * 0.7]); c.fill(); break;
      case 'meteor':
        c.rotate(t * 5); c.fillStyle = '#5a3a22'; poly(c, [-9, -3, -4, -9, 6, -8, 10, 2, 3, 9, -7, 7]); c.fill();
        c.fillStyle = '#ffb347'; poly(c, [-4, -4, 2, -6, 5, 0, 0, 4]); c.fill(); break;
      case 'fireball': fillE(c, '#ffdb7a', 0, 0, 4.5, 4.5); fillE(c, '#fff6d0', 0, 0, 2, 2); break;
      case 'plasma': fillE(c, '#f0b8ff', 0, 0, 4.5, 4.5); fillE(c, '#ffffff', 0, 0, 2.2, 2.2); break;
      case 'shell': fillE(c, '#202126', 0, 0, 4, 4); fillE(c, '#ffd080', -2, -1.5, 1.2, 1.2); break;
      case 'rocket':
        c.rotate(ang); c.fillStyle = '#d8d8e0'; rr(c, -6, -2, 12, 4, 2); c.fill(); c.fillStyle = '#c0392b'; poly(c, [6, -2, 9, 0, 6, 2]); c.fill(); fillE(c, '#ffd080', -8, 0, 3, 1.8); break;
      case 'ice': c.rotate(t * 6); c.fillStyle = '#d8faff'; poly(c, [0, -5, 3, 0, 0, 5, -3, 0]); c.fill(); break;
      case 'oilpot': c.rotate(t * 6); fillE(c, '#3a2a20', 0, 0, 4, 3.5); c.fillStyle = '#c9a070'; c.fillRect(-1.5, -5, 3, 2); break;
      case 'sap': fillE(c, '#9ad14a', 0, 0, 3.5, 3); fillE(c, '#d8f59a', -1, -1, 1.2, 1); break;
      case 'net': c.rotate(t * 4); c.strokeStyle = '#d9b878'; c.lineWidth = 0.8; for (var k = -1; k <= 1; k++) { line(c, '#d9b878', 0.8, -5, k * 3, 5, k * 3); line(c, '#d9b878', 0.8, k * 3, -5, k * 3, 5); } break;
      case 'smoke': fillE(c, 'rgba(210,210,210,0.8)', 0, 0, 4.5, 4); break;
      case 'bullet': c.rotate(ang); line(c, 'rgba(255,240,180,0.9)', 1.8, -9, 0, 2, 0); break;
      case 'laser': c.rotate(ang); c.save(); c.globalCompositeOperation = 'lighter'; line(c, 'rgba(95,208,255,0.9)', 2.5, -10, 0, 6, 0); c.restore(); break;
      default: c.restore(); baseProj(c, p, t); return;
    }
    c.restore();
  };

  /* =================== TIA SÁNG ĐẸP HƠN =================== */
  S.beam = function (c, bm, t) {
    var a = Math.max(0, bm.life / bm.max);
    c.save(); c.globalCompositeOperation = 'lighter';
    if (bm.chain) {
      for (var i = 0; i < bm.chain.length; i++) {
        var x = bm.chain[i], pts = [x - 30 + Math.random() * 20, 0], yy = 0;
        while (yy < GY - 20) { yy += 30 + Math.random() * 30; pts.push(x + (Math.random() - 0.5) * 30 * (1 - yy / GY), Math.min(GY - 16, yy)); }
        for (var w = 0; w < 2; w++) {
          c.strokeStyle = w ? 'rgba(255,255,255,' + a + ')' : 'rgba(180,200,255,' + (a * 0.5) + ')'; c.lineWidth = w ? 1.8 : 7;
          c.beginPath(); c.moveTo(pts[0], pts[1]); for (var k = 2; k < pts.length; k += 2) c.lineTo(pts[k], pts[k + 1]); c.stroke();
        }
        var g = c.createRadialGradient(x, GY - 16, 0, x, GY - 16, 30); g.addColorStop(0, 'rgba(200,220,255,' + a * 0.8 + ')'); g.addColorStop(1, 'rgba(200,220,255,0)');
        c.fillStyle = g; c.fillRect(x - 30, GY - 46, 60, 60);
      }
    } else {
      var col = bm.kind === 'titan' ? '255,70,60' : bm.kind === 'rocket' ? '255,150,60' : (bm.kind === 'bolt' || bm.kind === 'spear' || bm.kind === 'bullet') ? '255,230,170' : (bm.side ? '255,120,90' : '95,208,255');
      var y1 = GY - (bm.h1 || bm.h), y2 = GY - bm.h, wd = bm.kind === 'titan' ? 16 : bm.tower ? 7 : 5;
      c.strokeStyle = 'rgba(' + col + ',' + (a * 0.35) + ')'; c.lineWidth = wd * 2.2; c.lineCap = 'round';
      c.beginPath(); c.moveTo(bm.x1, y1); c.lineTo(bm.x2, y2); c.stroke();
      c.strokeStyle = 'rgba(' + col + ',' + a + ')'; c.lineWidth = wd * 0.6; c.stroke();
      c.strokeStyle = 'rgba(255,255,255,' + a + ')'; c.lineWidth = wd * 0.22; c.stroke();
    }
    c.restore();
  };
  S.orbital = function (c, s, t) {
    if (!s.orbital) return;
    var x = s.orbital.x;
    c.save(); c.globalCompositeOperation = 'lighter';
    var g = c.createLinearGradient(x - 40, 0, x + 40, 0);
    g.addColorStop(0, 'rgba(255,240,160,0)'); g.addColorStop(0.5, 'rgba(255,245,190,0.85)'); g.addColorStop(1, 'rgba(255,240,160,0)');
    c.fillStyle = g; c.fillRect(x - 40, 0, 80, GY);
    c.fillStyle = 'rgba(255,255,255,0.9)'; c.fillRect(x - 4, 0, 8, GY);
    var g2 = c.createRadialGradient(x, GY, 0, x, GY, 70); g2.addColorStop(0, 'rgba(255,230,150,0.9)'); g2.addColorStop(1, 'rgba(255,200,100,0)');
    c.fillStyle = g2; c.fillRect(x - 70, GY - 70, 140, 100);
    c.restore();
    if (Math.random() < 0.8) S.burst(x, 2, 2, '#fff0a0', 140, 0.5, 2.5, 300, true);
  };

  /* =================== HẠT: quầng sáng cộng màu =================== */
  var baseFx = S.drawFx;
  S.drawFx = function (c) {
    var P = S.particles;
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      if (!p.smoke) continue;
      c.globalAlpha = Math.min(1, p.life / p.max * 1.2) * 0.9; c.fillStyle = p.col; circ(c, p.x, GY - p.h, p.size); c.fill();
    }
    c.globalAlpha = 1;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (!p.glow) continue;
      var a = Math.min(1, p.life / p.max * 1.5);
      c.globalAlpha = a * 0.35; c.fillStyle = p.col; circ(c, p.x, GY - p.h, p.size * 2.6); c.fill();
      c.globalAlpha = a; circ(c, p.x, GY - p.h, p.size * 0.8); c.fill();
    }
    c.restore(); c.globalAlpha = 1;
    for (i = 0; i < P.length; i++) {
      p = P[i];
      if (p.glow || p.smoke) continue;
      c.globalAlpha = Math.min(1, p.life / p.max * 1.5); c.fillStyle = p.col;
      if (p.streak) c.fillRect(p.x, GY - p.h, 22, 1.4); else { circ(c, p.x, GY - p.h, p.size); c.fill(); }
    }
    c.globalAlpha = 1;
    // chữ bay lên (+vàng)
    var T = S.texts;
    c.textAlign = 'center';
    for (i = 0; i < T.length; i++) {
      var tx = T[i];
      c.globalAlpha = Math.min(1, tx.life * 2);
      c.font = '900 ' + tx.size + 'px system-ui, sans-serif';
      c.lineWidth = 3; c.strokeStyle = 'rgba(60,30,0,0.8)'; c.strokeText(tx.s, tx.x, GY - tx.h);
      c.fillStyle = tx.col; c.fillText(tx.s, tx.x, GY - tx.h);
    }
    c.globalAlpha = 1;
  };

  /* =================== CẢNH TRƯỚC: cỏ, đá phía trước chân quân =================== */
  S.foreground = function (c, b, camX, visW, t) {
    var era = b.sides[0].era, p = PAL[era], start = Math.floor(camX / 70) * 70;
    for (var x = start; x < camX + visW + 70; x += 70) {
      var h = (Math.sin(x * 12.9898) * 43758.5453) % 1; h = h < 0 ? -h : h;
      var fx = x + h * 50, fy = GY + 22 + h * 30;
      if (h < 0.45) {
        c.fillStyle = shade(p.top, -0.15 - (b.dark > 0.3 ? 0.4 : 0));
        for (var k = 0; k < 5; k++) { var sway = Math.sin(t * 2 + x + k) * 1.5; poly(c, [fx + k * 3, fy, fx + k * 3 + 1.5 + sway, fy - 8 - (k % 2) * 4, fx + k * 3 + 3, fy]); c.fill(); }
      } else if (h < 0.6) {
        c.fillStyle = shade(p.stone, -0.25 - (b.dark > 0.3 ? 0.3 : 0)); ell(c, fx, fy, 7, 3.5); c.fill();
        c.fillStyle = shade(p.stone, 0.05 - (b.dark > 0.3 ? 0.3 : 0)); ell(c, fx - 1.5, fy - 1.5, 4, 1.6); c.fill();
      }
    }
    ambient(c, era, b.dark, camX, visW, t, 1 / 60);
  };

  /* =================== ÁNH SÁNG: lớp tối + vùng sáng (trận đêm) =================== */
  var lightCv = null, lightCtx = null;
  S.lighting = function (c, b, all, cam, view, t) {
    var dark = b.dark;
    var k = cam.k, dpr = view.dpr, visW = view.w / k;
    // Viền tối quanh khung hình (vignette) cho mọi trận
    c.save();
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    var vg = S._vg;
    if (!vg || vg.w !== view.w || vg.h !== view.h) {
      var cvv = mk(view.w, view.h), cx = cvv.getContext('2d');
      var g = cx.createRadialGradient(view.w / 2, view.h * 0.55, Math.min(view.w, view.h) * 0.35, view.w / 2, view.h * 0.55, Math.max(view.w, view.h) * 0.75);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(10,5,0,0.45)');
      cx.fillStyle = g; cx.fillRect(0, 0, view.w, view.h);
      vg = S._vg = { w: view.w, h: view.h, cv: cvv };
    }
    c.drawImage(vg.cv, 0, 0, view.w, view.h);
    c.restore();
    if (dark <= 0) return;
    var LS = 0.25;  // vẽ lớp sáng ở 1/4 độ phân giải cho nhẹ
    var lw = Math.ceil(view.w * LS), lh = Math.ceil(view.h * LS);
    if (!lightCv) { lightCv = mk(lw, lh); lightCtx = lightCv.getContext('2d'); }
    if (lightCv.width !== lw || lightCv.height !== lh) { lightCv.width = lw; lightCv.height = lh; }
    var L = lightCtx;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, lw, lh);
    L.fillStyle = b.era === 4 ? 'rgba(10,6,40,' + dark + ')' : 'rgba(8,10,34,' + dark + ')';
    L.fillRect(0, 0, lw, lh);
    L.globalCompositeOperation = 'destination-out';
    L.setTransform(k * LS, 0, 0, k * LS, -cam.x * k * LS, (cam.y || 0) * LS);
    function hole(x, y, r, s) {
      var g = L.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + (s || 1) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      L.fillStyle = g; L.fillRect(x - r, y - r, r * 2, r * 2);
    }
    // Đuốc của thành
    b.sides.forEach(function (s) {
      var lt = TORCH[s.era];
      for (var i = 0; i < lt.length; i++) hole(s.base.x + s.dir * lt[i][0], GY + lt[i][1], 70 + Math.sin(t * 9 + i) * 5, 0.9);
      hole(s.base.x, GY - 60, 120, 0.4);
    });
    // Mỗi quân mang chút ánh sáng (đuốc) để bé vẫn nhìn rõ
    for (var i = 0; i < all.length; i++) { var u = all[i]; if (!u.dead) hole(u.x, GY - 20, u.boss ? 110 : 46, u.boss ? 0.7 : 0.55); }
    for (i = 0; i < b.projs.length; i++) { var p = b.projs[i]; if (p.wait <= 0 && GLOW[p.kind]) hole(p.x, GY - p.h, p.kind === 'meteor' ? 90 : 40, 0.8); }
    for (i = 0; i < b.beams.length; i++) { var bm = b.beams[i]; if (!bm.chain) hole((bm.x1 + bm.x2) / 2, GY - bm.h, Math.abs(bm.x2 - bm.x1) / 2 + 40, 0.6); else bm.chain.forEach(function (x) { hole(x, GY - 60, 120, 0.9); }); }
    var P = S.particles;
    for (i = 0; i < P.length; i += 2) if (P[i].glow) hole(P[i].x, GY - P[i].h, 30, 0.5);
    b.sides.forEach(function (s) { if (s.orbital) hole(s.orbital.x, GY - 100, 200, 1); });
    hole(cam.x + visW * 0.72, 80, 90, 0.5);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.imageSmoothingEnabled = true;
    c.drawImage(lightCv, 0, 0, view.w * dpr, view.h * dpr);
    c.restore();
  };

  // Xoá cache khi đổi kích thước lớn (giữ bộ nhớ thấp trên điện thoại)
  S.dropCache = function () { bgCache = {}; baseCache = {}; amb.length = 0; };

})(window.CT = window.CT || {});
