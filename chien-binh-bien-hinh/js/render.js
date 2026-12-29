/* =====================================================================
   VẼ BẰNG CANVAS 2D
   ---------------------------------------------------------------------
   R.gfxHi = true  → đồ hoạ cao: ánh sáng, bóng đổ, hạt bay, nền chi tiết
   R.gfxHi = false → đồ hoạ thấp (máy yếu): hình phẳng, ít hạt
   Mọi nhân vật đều tự vẽ bằng hình khối, không dùng ảnh.
   ===================================================================== */
(function () {
  'use strict';
  var CB = window.CB;
  var R = CB.R = { gfxHi: true, shake: true, dbg: {} };
  var TAU = Math.PI * 2;
  var cv, ctx, dpr = 1, cw = 0, ch = 0;
  var cam = { x: 0, y: 0, z: 1, zt: 1 };
  var parts = [];         // hạt hiệu ứng
  var amb = [];           // hạt môi trường
  var ground = null, groundFor = null;
  var lightCv = null, lctx = null;
  var floaters = [];      // chữ bay lên
  var t = 0;

  /* ==================================================================
     KHỞI TẠO & CO GIÃN
     ================================================================== */
  R.init = function (canvas) {
    cv = canvas; ctx = cv.getContext('2d');
    lightCv = document.createElement('canvas'); lctx = lightCv.getContext('2d');
    R.resize();
  };
  R.resize = function () {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    cw = window.innerWidth; ch = window.innerHeight;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    lightCv.width = Math.ceil(cw / 3); lightCv.height = Math.ceil(ch / 3);
  };
  R.size = function () { return { w: cw, h: ch }; };
  R.portrait = function () { return ch > cw * 1.1; };
  function baseZoom() {
    var a = Math.min(cw / 900, ch / 620), b = Math.min(cw, ch) / (CB.input && CB.input.touchMode ? 430 : 470);
    return Math.max(0.6, Math.min(1.45, Math.max(a, b)));
  }
  /* tâm camera theo chiều dọc: điện thoại dọc thì đẩy nhân vật lên trên vùng nút */
  function camCY() { return (R.portrait() && CB.input && CB.input.touchMode) ? 0.4 : 0.5; }
  R.screenToWorld = function (sx, sy) {
    return { x: (sx - cw / 2) / cam.z + cam.x, y: (sy - ch * camCY()) / cam.z + cam.y };
  };
  R.worldToScreen = function (x, y) {
    return { x: (x - cam.x) * cam.z + cw / 2, y: (y - cam.y) * cam.z + ch * camCY() };
  };

  /* ==================================================================
     TIỆN ÍCH VẼ
     ================================================================== */
  function rr(c, x, y, w, h, r) {
    r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
    c.beginPath();
    c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r);
    c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r);
    c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath();
  }
  R.rr = rr;
  function shade(hex, k) {
    // làm sáng (k>0) hoặc tối (k<0) màu hex
    var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
    if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
    else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  R.shade = shade;
  function rgba(hex, a) {
    var n = parseInt(hex.slice(1), 16);
    return 'rgba(' + (n >> 16) + ',' + ((n >> 8) & 255) + ',' + (n & 255) + ',' + a + ')';
  }
  R.rgba = rgba;
  /* khối có gradient + cạnh sáng (đồ hoạ cao) hoặc màu phẳng (thấp) */
  var gradCache = {}, gradN = 0;
  function block(c, x, y, w, h, r, col, hi) {
    rr(c, x, y, w, h, r);
    if (R.gfxHi && hi !== false) {
      // gradient vẽ trong toạ độ cục bộ nên dùng lại được: lưu đệm theo khoá
      var key = c === ctx ? col + x + ',' + y + ',' + w + ',' + h : null, g = key && gradCache[key];
      if (!g) {
        g = c.createLinearGradient(x, y, x + w * 0.3, y + h);
        g.addColorStop(0, shade(col, 0.28)); g.addColorStop(0.55, col); g.addColorStop(1, shade(col, -0.35));
        if (key) { if (gradN++ > 3000) { gradCache = {}; gradN = 0; } gradCache[key] = g; }
      }
      c.fillStyle = g; c.fill();
      c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; c.stroke();
    } else { c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1; c.stroke(); }
  }
  R.block = block;
  /* quầng sáng: vẽ sẵn 1 ảnh cho mỗi màu rồi phóng to (nhanh hơn tạo gradient mỗi khung hình) */
  var glowCache = {};
  function glowSprite(col) {
    var g = glowCache[col];
    if (g) return g;
    g = document.createElement('canvas'); g.width = g.height = 64;
    var x = g.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, rgba(col, 1)); gr.addColorStop(0.4, rgba(col, 0.38)); gr.addColorStop(1, rgba(col, 0));
    x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    glowCache[col] = g;
    return g;
  }
  function glow(c, x, y, r, col, a) {
    if (a == null) a = 0.9;
    var ga = c.globalAlpha;
    if (!R.gfxHi) { c.globalAlpha = ga * a * 0.6; c.fillStyle = col; c.beginPath(); c.arc(x, y, r * 0.45, 0, TAU); c.fill(); c.globalAlpha = ga; return; }
    if (r <= 0 || a <= 0) return;
    c.globalAlpha = ga * Math.min(1, a);
    c.drawImage(glowSprite(col), x - r, y - r, r * 2, r * 2);
    c.globalAlpha = ga;
  }
  var holeSprite = null;
  R.glow = glow;
  var WHITE = { main: '#ffffff', dark: '#e8e8e8', light: '#ffffff', trim: '#ffffff', core: '#ffffff', eye: '#ffffff' };

  /* ==================================================================
     NHÂN VẬT NGƯỜI CHƠI: ROBOT (hướng về +x)
     ================================================================== */
  R.drawRobot = function (c, x, y, s, aim, heading, walk, pal, opt) {
    opt = opt || {};
    var fac = opt.faction || 'hv';
    c.save(); c.translate(x, y); c.scale(s, s);
    // chân (theo hướng di chuyển)
    c.save(); c.rotate(heading);
    var sw = Math.sin(walk) * 5 * (opt.moving ? 1 : 0);
    block(c, -6 + sw, -11, 13, 7, 3, pal.dark);
    block(c, -6 - sw, 4, 13, 7, 3, pal.dark);
    c.restore();
    c.rotate(aim);
    // thở nhẹ khi đứng yên
    if (!opt.moving) { var br = 1 + Math.sin(t * 2.6) * 0.03; c.scale(br, br); }
    var blink = (t % 3.3) < 0.13;
    // áo choàng/ống xả phía sau (Hắc Giáp có gai, Hộ Vệ có ống phản lực)
    if (fac === 'hg') {
      c.fillStyle = shade(pal.dark, -0.3);
      c.beginPath(); c.moveTo(-8, -12); c.lineTo(-22 - Math.sin(t * 6) * 2, -6); c.lineTo(-20, 0); c.lineTo(-22 + Math.sin(t * 6) * 2, 6); c.lineTo(-8, 12); c.closePath(); c.fill();
    } else {
      block(c, -14, -9, 6, 6, 2, pal.trim); block(c, -14, 3, 6, 6, 2, pal.trim);
      if (opt.moving && R.gfxHi) { glow(c, -17, -6, 7, '#7fe7ff', 0.7); glow(c, -17, 6, 7, '#7fe7ff', 0.7); }
    }
    // vai
    block(c, -7, -19, 14, 10, 4, pal.main);
    block(c, -7, 9, 14, 10, 4, pal.main);
    if (fac === 'hg') {
      c.fillStyle = pal.trim;
      c.beginPath(); c.moveTo(-6, -19); c.lineTo(0, -25); c.lineTo(5, -19); c.fill();
      c.beginPath(); c.moveTo(-6, 19); c.lineTo(0, 25); c.lineTo(5, 19); c.fill();
    } else {
      c.fillStyle = pal.trim; c.fillRect(-4, -18, 8, 2); c.fillRect(-4, 16, 8, 2);
    }
    // tay pháo bên phải (+y) và nắm đấm bên trái
    block(c, 0, 10, 20, 7, 3, pal.trim);
    block(c, 16, 9, 7, 9, 2, shade(pal.main, -0.2));
    block(c, 2, -16, 11, 6, 3, pal.trim);
    // thân
    block(c, -9, -10, 18, 20, 5, pal.main);
    c.fillStyle = shade(pal.main, -0.25); c.fillRect(-8, -2, 16, 4);
    // lõi trong ngực
    var pulse = 0.75 + Math.sin(t * 5) * 0.25;
    if (R.gfxHi) glow(c, 1, 0, 14, pal.core, 0.8 * pulse);
    c.fillStyle = pal.core;
    if (fac === 'hv') { c.beginPath(); c.moveTo(5, 0); c.lineTo(1, -4); c.lineTo(-3, 0); c.lineTo(1, 4); c.closePath(); c.fill(); }
    else { c.beginPath(); c.arc(1, 0, 3.5, 0, TAU); c.fill(); }
    // đầu
    block(c, 4, -6, 10, 12, 4, pal.light);
    c.fillStyle = blink ? shade(pal.light, -0.5) : pal.eye; c.fillRect(11, blink ? -1 : -4, 2.5, blink ? 2 : 8);
    if (R.gfxHi && !blink) glow(c, 13, 0, 8, pal.eye, 0.6);
    if (fac === 'hv') { c.fillStyle = pal.main; c.fillRect(5, -1.5, 6, 3); }
    else { c.fillStyle = pal.trim; c.beginPath(); c.moveTo(6, -6); c.lineTo(2, -10); c.lineTo(9, -6); c.fill(); c.beginPath(); c.moveTo(6, 6); c.lineTo(2, 10); c.lineTo(9, 6); c.fill(); }
    // vương miện (khi phá đảo Hắc Giáp)
    if (opt.crown) {
      c.fillStyle = '#ffcf3f';
      c.beginPath(); c.moveTo(3, -7); c.lineTo(-3, -13); c.lineTo(8, -8); c.lineTo(8, 8); c.lineTo(-3, 13); c.lineTo(3, 7); c.closePath(); c.fill();
    }
    c.restore();
  };

  /* ==================================================================
     DẠNG XE (hướng về +x)
     ================================================================== */
  R.drawVehicle = function (c, x, y, s, heading, aim, kind, pal, opt) {
    opt = opt || {};
    c.save(); c.translate(x, y); c.scale(s, s); c.rotate(heading);
    var wheel = '#15171c';
    if (kind === 'racer') {
      c.fillStyle = wheel; c.fillRect(-15, -13, 9, 4); c.fillRect(-15, 9, 9, 4); c.fillRect(9, -13, 8, 4); c.fillRect(9, 9, 8, 4);
      c.beginPath(); c.moveTo(-20, -10); c.lineTo(14, -10); c.quadraticCurveTo(26, -6, 27, 0); c.quadraticCurveTo(26, 6, 14, 10); c.lineTo(-20, 10); c.closePath();
      fillBody(c, pal.main, -20, -10, 47, 20);
      c.fillStyle = pal.trim; c.fillRect(-18, -3, 40, 2); c.fillRect(-18, 1, 40, 2);
      c.fillStyle = '#1b2430'; rr(c, 0, -7, 10, 14, 3); c.fill();
      c.fillStyle = 'rgba(160,220,255,0.6)'; c.fillRect(7, -6, 2, 12);
      block(c, -24, -11, 5, 22, 2, pal.dark);
      c.fillStyle = pal.core; c.fillRect(-21, -2, 2, 4);
    } else if (kind === 'truck') {
      c.fillStyle = wheel;
      for (var i = 0; i < 3; i++) { c.fillRect(-24 + i * 14, -15, 9, 4); c.fillRect(-24 + i * 14, 11, 9, 4); }
      c.fillRect(14, -15, 9, 4); c.fillRect(14, 11, 9, 4);
      block(c, -27, -12, 33, 24, 3, pal.dark);
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 1;
      for (i = 0; i < 4; i++) { c.beginPath(); c.moveTo(-23 + i * 8, -11); c.lineTo(-23 + i * 8, 11); c.stroke(); }
      block(c, 8, -12, 20, 24, 4, pal.main);
      c.fillStyle = '#1b2430'; c.fillRect(18, -9, 5, 18);
      c.fillStyle = pal.trim; c.fillRect(26, -10, 3, 20);
      c.fillStyle = pal.core; c.fillRect(-2, -2, 4, 4);
    } else if (kind === 'jet') {
      c.beginPath(); c.moveTo(28, 0); c.lineTo(-6, -24); c.lineTo(-14, -24); c.lineTo(-8, -6); c.lineTo(-20, -6); c.lineTo(-24, -12); c.lineTo(-26, 0);
      c.lineTo(-24, 12); c.lineTo(-20, 6); c.lineTo(-8, 6); c.lineTo(-14, 24); c.lineTo(-6, 24); c.closePath();
      fillBody(c, pal.main, -26, -24, 54, 48);
      c.fillStyle = pal.trim; c.beginPath(); c.moveTo(4, -9); c.lineTo(-6, -20); c.lineTo(-9, -20); c.lineTo(-3, -9); c.fill();
      c.beginPath(); c.moveTo(4, 9); c.lineTo(-6, 20); c.lineTo(-9, 20); c.lineTo(-3, 9); c.fill();
      c.fillStyle = '#1b2430'; rr(c, 6, -4, 12, 8, 4); c.fill();
      c.fillStyle = 'rgba(160,220,255,0.6)'; c.fillRect(12, -3, 3, 6);
      glow(c, -27, -3, 9, '#7fe7ff', 0.9); glow(c, -27, 3, 9, '#7fe7ff', 0.9);
    } else if (kind === 'tank') {
      block(c, -22, -17, 44, 9, 3, '#2a2d33', false); block(c, -22, 8, 44, 9, 3, '#2a2d33', false);
      c.fillStyle = '#4a4f58';
      var off = (opt.walk || 0) * 6 % 6;
      for (i = 0; i < 8; i++) { c.fillRect(-21 + i * 6 - off + 6, -16, 2, 7); c.fillRect(-21 + i * 6 - off + 6, 9, 2, 7); }
      block(c, -19, -10, 38, 20, 4, pal.main);
      c.fillStyle = pal.trim; c.fillRect(-16, -1.5, 30, 3);
      c.restore(); c.save(); c.translate(x, y); c.scale(s, s); c.rotate(aim);
      block(c, 4, -3.5, 26, 7, 2, pal.dark);
      block(c, -10, -10, 20, 20, 8, shade(pal.main, 0.1));
      c.fillStyle = pal.core; c.beginPath(); c.arc(0, 0, 3, 0, TAU); c.fill();
    }
    c.restore();
  };
  function fillBody(c, col, x, y, w, h) {
    if (R.gfxHi) {
      var key = c === ctx ? 'b' + col + x + ',' + y + ',' + h : null, g = key && gradCache[key];
      if (!g) {
        g = c.createLinearGradient(x, y, x, y + h);
        g.addColorStop(0, shade(col, 0.3)); g.addColorStop(0.5, col); g.addColorStop(1, shade(col, -0.4));
        if (key) { gradN++; gradCache[key] = g; }
      }
      c.fillStyle = g;
    } else c.fillStyle = col;
    c.fill(); c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; c.stroke();
  }

  /* ==================================================================
     QUÂN ĐỊCH (hướng về +x)
     ================================================================== */
  R.drawEnemy = function (c, e, pal) {
    var P = e.flash > 0 ? WHITE : pal;
    var s = e.r / (e.D ? e.D.r : e.r);
    c.save(); c.translate(e.x, e.y);
    if (e.spawnT > 0) {
      var sp = e.spawnT / 0.4;
      c.strokeStyle = rgba(pal.eye, sp); c.lineWidth = 3;
      c.beginPath(); c.arc(0, 0, e.r * (1 + (1 - sp) * 1.5), 0, TAU); c.stroke();
      c.globalAlpha = 1 - sp;
    }
    c.scale(s, s);
    if (e.elite) { c.strokeStyle = '#ffcf3f'; c.lineWidth = 2.5; c.beginPath(); c.arc(0, 0, e.D.r + 5, 0, TAU); c.stroke(); }
    c.rotate(e.face);
    var tt = t + e.id;
    switch (e.type) {
      case 'grunt':
        var sw = Math.sin(tt * 10) * 3;
        block(c, -4 + sw, -11, 9, 5, 2, P.dark); block(c, -4 - sw, 6, 9, 5, 2, P.dark);
        block(c, 6, -13, 11, 5, 2, P.light); block(c, 6, 8, 11, 5, 2, P.light);
        c.fillStyle = P.trim; c.fillRect(15, -14, 4, 3); c.fillRect(15, 11, 4, 3);
        block(c, -11, -10, 20, 20, 4, P.main);
        c.fillStyle = P.eye; c.fillRect(5, -5, 3, 10);
        break;
      case 'shooter':
        block(c, -9, -8, 16, 16, 5, P.main);
        block(c, 0, 4, 26, 4, 1, P.dark);
        c.fillStyle = P.trim; c.fillRect(22, 3, 4, 6);
        block(c, -4, -13, 8, 6, 2, P.light);
        c.fillStyle = P.eye; c.beginPath(); c.arc(5, -2, 2.5, 0, TAU); c.fill();
        break;
      case 'bomber':
        var fuse = e.st === 'fuse';
        c.fillStyle = P.dark;
        for (var k = -1; k <= 1; k++) { c.fillRect(-4 + k * 5, -14, 2, 28); }
        c.beginPath(); c.ellipse(0, 0, 13, 11, 0, 0, TAU); fillBody(c, P.main, -13, -11, 26, 22);
        c.strokeStyle = P.trim; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-12, 0); c.lineTo(12, 0); c.stroke();
        var blink = fuse ? (Math.sin(t * 40) > 0) : (Math.sin(tt * 6) > 0.6);
        c.fillStyle = blink ? '#ff3030' : '#5a1010';
        c.beginPath(); c.arc(2, 0, 4, 0, TAU); c.fill();
        if (blink) glow(c, 2, 0, fuse ? 26 : 14, '#ff3030', 0.8);
        break;
      case 'drone':
        c.rotate(-e.face);
        c.strokeStyle = P.light; c.lineWidth = 2;
        for (k = 0; k < 4; k++) { var ra = tt * 14 + k * TAU / 4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(ra) * 16, Math.sin(ra) * 16); c.stroke(); }
        c.beginPath(); c.arc(0, 0, 11, 0, TAU); fillBody(c, P.main, -11, -11, 22, 22);
        c.strokeStyle = P.trim; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 14, 0, TAU); c.stroke();
        c.fillStyle = P.eye; c.beginPath(); c.arc(Math.cos(e.face) * 4, Math.sin(e.face) * 4, 3.5, 0, TAU); c.fill();
        break;
      case 'shield':
        block(c, -12, -12, 20, 24, 5, P.main);
        c.fillStyle = P.eye; c.fillRect(2, -4, 3, 8);
        c.lineWidth = 6; c.strokeStyle = P.trim;
        c.beginPath(); c.arc(-2, 0, 20, -1.0, 1.0); c.stroke();
        c.lineWidth = 2; c.strokeStyle = P.light;
        c.beginPath(); c.arc(-2, 0, 23, -0.95, 0.95); c.stroke();
        break;
      case 'mortar':
        block(c, -13, -13, 26, 26, 7, P.main);
        c.fillStyle = P.dark; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill();
        c.fillStyle = '#111'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill();
        c.fillStyle = P.eye; c.fillRect(10, -3, 3, 6);
        break;
      case 'charger':
        c.beginPath(); c.moveTo(-14, -14); c.lineTo(8, -14); c.lineTo(14, 0); c.lineTo(8, 14); c.lineTo(-14, 14); c.closePath();
        fillBody(c, P.main, -14, -14, 28, 28);
        block(c, 12, -17, 6, 34, 2, P.trim);
        c.fillStyle = P.eye; c.fillRect(4, -7, 3, 4); c.fillRect(4, 3, 3, 4);
        if (e.st === 'wind') glow(c, 6, 0, 22, '#ff5a3c', 0.7);
        break;
      case 'sniper':
        block(c, -8, -8, 14, 16, 4, P.main);
        block(c, -2, -2, 34, 4, 1, P.dark);
        c.fillStyle = P.trim; c.fillRect(8, -5, 6, 3);
        c.fillStyle = e.st === 'aim' ? '#ff4040' : P.eye; c.beginPath(); c.arc(11, -3.5, 2.5, 0, TAU); c.fill();
        break;
      case 'engineer':
        if (R.gfxHi) { c.strokeStyle = rgba('#7dff9a', 0.25 + Math.sin(tt * 4) * 0.1); c.lineWidth = 2; c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.stroke(); }
        block(c, -10, -10, 20, 20, 6, P.main);
        block(c, 4, 6, 14, 4, 1, P.light);
        c.strokeStyle = P.trim; c.lineWidth = 3; c.beginPath(); c.arc(19, 8, 4, -2, 2); c.stroke();
        c.strokeStyle = P.light; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-4, -8); c.lineTo(-10, -18); c.stroke();
        c.fillStyle = Math.sin(tt * 8) > 0 ? '#7dff9a' : P.eye; c.beginPath(); c.arc(-10, -18, 2.5, 0, TAU); c.fill();
        c.fillStyle = P.eye; c.fillRect(5, -4, 3, 8);
        break;
      case 'turret':
        c.rotate(-e.face);
        c.beginPath();
        for (k = 0; k < 6; k++) { var ha = k * TAU / 6; c.lineTo(Math.cos(ha) * 18, Math.sin(ha) * 18); }
        c.closePath(); fillBody(c, P.dark, -18, -18, 36, 36);
        c.rotate(e.face);
        block(c, 4, -7, 18, 5, 1, P.trim); block(c, 4, 2, 18, 5, 1, P.trim);
        c.beginPath(); c.arc(0, 0, 10, 0, TAU); fillBody(c, P.main, -10, -10, 20, 20);
        c.fillStyle = P.eye; c.beginPath(); c.arc(4, 0, 3, 0, TAU); c.fill();
        break;
    }
    c.restore();
  };

  /* ==================================================================
     TRÙM (hướng về +x)
     ================================================================== */
  R.drawBoss = function (c, e, pal) {
    var P = e.flash > 0 ? WHITE : pal;
    if (e.key === 'overlord') P = e.flash > 0 ? WHITE : CB.OVERLORD_PAL;
    var s = e.r / 40, tt = t + e.id;
    c.save(); c.translate(e.x, e.y);
    if (e.spawnT > 0) c.globalAlpha = Math.max(0, 1 - e.spawnT / 0.8);
    c.scale(s, s);
    if (e.st === 'stunned') {
      c.save(); c.rotate(t * 4); c.fillStyle = '#ffe14a';
      for (var k = 0; k < 3; k++) { c.beginPath(); c.arc(Math.cos(k * 2.1) * 44, Math.sin(k * 2.1) * 44, 4, 0, TAU); c.fill(); }
      c.restore();
    }
    c.rotate(e.face);
    switch (e.key) {
      case 'captain':
        var sw = Math.sin(tt * 7) * 5;
        block(c, -10 + sw, -26, 18, 10, 4, P.dark); block(c, -10 - sw, 16, 18, 10, 4, P.dark);
        block(c, 10, -32, 26, 12, 4, P.light); block(c, 10, 20, 26, 12, 4, P.light);
        c.fillStyle = P.trim; c.fillRect(32, -34, 8, 6); c.fillRect(32, 28, 8, 6);
        block(c, -24, -24, 44, 48, 10, P.main);
        c.fillStyle = P.trim; for (k = 0; k < e.mk; k++) c.fillRect(-18 + k * 8, -20, 5, 12);
        block(c, 8, -12, 18, 24, 6, P.light);
        c.fillStyle = P.eye; c.fillRect(20, -8, 4, 16);
        glow(c, 22, 0, 16, P.eye, 0.6);
        break;
      case 'scorpion':
        // đuôi cong phía sau
        var tailA = e.st === 'tail' || e.st === 'tailWind' ? Math.sin(t * 20) * 0.1 : Math.sin(tt * 2) * 0.2;
        c.save(); c.rotate(tailA);
        for (k = 0; k < 5; k++) block(c, -36 - k * 11, -7 + k * 0.5, 13, 14 - k, 5, k % 2 ? P.dark : P.main);
        c.fillStyle = P.core; c.beginPath(); c.moveTo(-94, 0); c.lineTo(-84, -8); c.lineTo(-80, 0); c.lineTo(-84, 8); c.closePath(); c.fill();
        if (e.st === 'tailWind' || e.st === 'tail') glow(c, -88, 0, 30, '#ff3b3b', 0.9);
        c.restore();
        // chân
        c.strokeStyle = P.dark; c.lineWidth = 5;
        for (k = -1; k <= 1; k++) {
          var lg = Math.sin(tt * 8 + k) * 4;
          c.beginPath(); c.moveTo(k * 12, -20); c.lineTo(k * 12 + lg, -40); c.stroke();
          c.beginPath(); c.moveTo(k * 12, 20); c.lineTo(k * 12 - lg, 40); c.stroke();
        }
        block(c, -36, -24, 60, 48, 14, P.main);
        c.fillStyle = P.trim; c.fillRect(-28, -3, 44, 6);
        // càng
        block(c, 18, -36, 30, 12, 5, P.light); block(c, 18, 24, 30, 12, 5, P.light);
        c.fillStyle = P.dark;
        c.beginPath(); c.moveTo(46, -38); c.lineTo(58, -30); c.lineTo(46, -26); c.fill();
        c.beginPath(); c.moveTo(46, 38); c.lineTo(58, 30); c.lineTo(46, 26); c.fill();
        block(c, 16, -12, 18, 24, 6, P.dark);
        c.fillStyle = P.eye; c.fillRect(28, -9, 3, 5); c.fillRect(28, 4, 3, 5);
        break;
      case 'eagle':
        var flap = Math.sin(tt * (e.st === 'dive' ? 2 : 8)) * 0.15;
        for (var side = -1; side <= 1; side += 2) {
          c.save(); c.scale(1, side); c.rotate(flap);
          c.beginPath(); c.moveTo(8, 6); c.lineTo(-10, 70); c.lineTo(-24, 66); c.lineTo(-18, 50); c.lineTo(-32, 46); c.lineTo(-24, 30); c.lineTo(-34, 24); c.lineTo(-14, 6); c.closePath();
          fillBody(c, P.main, -34, 6, 42, 64);
          c.strokeStyle = P.trim; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 10); c.lineTo(-16, 58); c.stroke();
          c.restore();
        }
        block(c, -34, -12, 66, 24, 12, P.dark);
        c.fillStyle = P.trim; c.beginPath(); c.moveTo(-34, -8); c.lineTo(-52, -16); c.lineTo(-46, 0); c.lineTo(-52, 16); c.lineTo(-34, 8); c.closePath(); c.fill();
        c.fillStyle = P.light; c.beginPath(); c.moveTo(32, -8); c.lineTo(50, 0); c.lineTo(32, 8); c.closePath(); c.fill();
        c.fillStyle = P.eye; c.fillRect(22, -7, 4, 4); c.fillRect(22, 3, 4, 4);
        glow(c, -40, 0, 24, '#ffb347', 0.8);
        break;
      case 'dozer':
        block(c, -44, -42, 76, 16, 5, '#2a2d33', false); block(c, -44, 26, 76, 16, 5, '#2a2d33', false);
        c.fillStyle = '#4a4f58';
        for (k = 0; k < 12; k++) { var o = (k * 7 + (tt * 40) % 7) - 44; c.fillRect(o, -40, 3, 12); c.fillRect(o, 28, 3, 12); }
        block(c, -40, -28, 66, 56, 8, P.main);
        block(c, -30, -18, 30, 36, 6, P.dark);
        c.fillStyle = '#1b2430'; c.fillRect(-24, -12, 18, 24);
        c.fillStyle = P.eye; c.fillRect(-10, -10, 3, 20);
        // lưỡi ủi
        c.beginPath(); c.moveTo(30, -48); c.quadraticCurveTo(46, 0, 30, 48); c.lineTo(40, 48); c.quadraticCurveTo(56, 0, 40, -48); c.closePath();
        fillBody(c, P.trim, 30, -48, 26, 96);
        c.fillStyle = '#ffcf3f'; for (k = -3; k <= 3; k++) c.fillRect(42 + Math.abs(k) * -1.5, k * 12 - 2, 6, 4);
        if (e.st === 'wind') glow(c, 40, 0, 50, '#ff5a3c', 0.6);
        break;
      case 'spider':
        c.strokeStyle = P.dark; c.lineWidth = 7; c.lineCap = 'round';
        for (k = 0; k < 6; k++) {
          var la = (k + 0.5) / 6 * TAU, lw = Math.sin(tt * 5 + k * 1.7) * 0.15;
          var kx = Math.cos(la + lw) * 44, ky = Math.sin(la + lw) * 44;
          c.beginPath(); c.moveTo(Math.cos(la) * 20, Math.sin(la) * 20); c.lineTo(kx, ky); c.lineTo(Math.cos(la + lw) * 62, Math.sin(la + lw) * 62); c.stroke();
        }
        c.lineCap = 'butt';
        c.beginPath(); c.arc(0, 0, 34, 0, TAU); fillBody(c, P.main, -34, -34, 68, 68);
        c.strokeStyle = P.trim; c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 26, 0, TAU); c.stroke();
        block(c, -6, -9, 42, 18, 4, P.dark);
        c.fillStyle = '#111'; c.beginPath(); c.arc(36, 0, 6, 0, TAU); c.fill();
        c.fillStyle = P.eye;
        for (k = 0; k < 4; k++) { c.beginPath(); c.arc(-14 + (k % 2) * 8, -10 + Math.floor(k / 2) * 20, 3, 0, TAU); c.fill(); }
        break;
      case 'twins':
        c.rotate(t * (e.twinIdx ? -2 : 2));
        c.beginPath(); c.moveTo(34, 0); c.lineTo(0, -34); c.lineTo(-34, 0); c.lineTo(0, 34); c.closePath();
        fillBody(c, P.main, -34, -34, 68, 68);
        c.strokeStyle = P.trim; c.lineWidth = 3; c.stroke();
        c.rotate(-t * (e.twinIdx ? -2 : 2));
        glow(c, 0, 0, 34, '#9fd8ff', 0.8);
        c.fillStyle = '#e8f7ff'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
        c.fillStyle = P.eye; c.beginPath(); c.arc(5, 0, 4, 0, TAU); c.fill();
        break;
      case 'overlord':
        // áo choàng phía sau
        c.beginPath(); c.moveTo(-14, -40);
        for (k = 0; k <= 6; k++) { var cy = -40 + k * 80 / 6; c.lineTo(-60 - Math.sin(tt * 3 + k) * 6 - (k % 2) * 8, cy); }
        c.lineTo(-14, 40); c.closePath();
        c.fillStyle = R.gfxHi ? (function () { var g = c.createLinearGradient(-14, 0, -70, 0); g.addColorStop(0, '#5a0f14'); g.addColorStop(1, '#22060a'); return g; })() : '#4a0c10';
        c.fill();
        // vai và pháo vai
        block(c, -20, -50, 36, 22, 8, P.main); block(c, -20, 28, 36, 22, 8, P.main);
        block(c, 0, -48, 34, 10, 3, P.trim); block(c, 0, 38, 34, 10, 3, P.trim);
        c.fillStyle = '#111'; c.beginPath(); c.arc(34, -43, 4, 0, TAU); c.arc(34, 43, 4, 0, TAU); c.fill();
        c.fillStyle = P.trim;
        for (k = -1; k <= 1; k += 2) { c.beginPath(); c.moveTo(-14, k * 50); c.lineTo(-4, k * 64); c.lineTo(4, k * 50); c.fill(); }
        // thân
        c.beginPath(); c.moveTo(-30, -28); c.lineTo(14, -32); c.lineTo(26, 0); c.lineTo(14, 32); c.lineTo(-30, 28); c.closePath();
        fillBody(c, P.main, -30, -32, 56, 64);
        c.strokeStyle = P.trim; c.lineWidth = 3; c.beginPath(); c.moveTo(-24, -20); c.lineTo(10, -22); c.lineTo(18, 0); c.lineTo(10, 22); c.lineTo(-24, 20); c.stroke();
        glow(c, -2, 0, 22, '#ff2a2a', 0.7 + Math.sin(t * 4) * 0.2);
        c.fillStyle = '#ff2a2a'; c.beginPath(); c.arc(-2, 0, 6, 0, TAU); c.fill();
        // đầu + vương miện sừng
        block(c, 12, -14, 22, 28, 6, shade(P.main, 0.15));
        c.fillStyle = P.trim;
        c.beginPath(); c.moveTo(16, -14); c.lineTo(4, -30); c.lineTo(24, -14); c.fill();
        c.beginPath(); c.moveTo(16, 14); c.lineTo(4, 30); c.lineTo(24, 14); c.fill();
        c.beginPath(); c.moveTo(14, -6); c.lineTo(0, 0); c.lineTo(14, 6); c.fill();
        c.fillStyle = P.eye; c.fillRect(28, -9, 4, 18);
        glow(c, 30, 0, 22, '#ff3030', 0.8);
        if (e.st === 'fwind' || e.st === 'fusion') glow(c, 40, 0, 40, '#ff6040', 0.9);
        break;
    }
    c.restore();
  };

  /* ==================================================================
     NỀN BẢN ĐỒ (vẽ sẵn vào canvas phụ)
     ================================================================== */
  function buildGround(S) {
    var m = S.map, z = m.zone;
    var g = document.createElement('canvas');
    g.width = m.W; g.height = m.H;
    var c = g.getContext('2d');
    var rnd = CB.rng(m.seed);
    c.fillStyle = z.ground; c.fillRect(0, 0, m.W, m.H);
    if (R.gfxHi) groundDetail(c, m, z, rnd);
    else {
      c.strokeStyle = z.line; c.globalAlpha = 0.3; c.lineWidth = 1;
      for (var x = 0; x < m.W; x += 100) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, m.H); c.stroke(); }
      for (var y = 0; y < m.H; y += 100) { c.beginPath(); c.moveTo(0, y); c.lineTo(m.W, y); c.stroke(); }
      c.globalAlpha = 1;
    }
    // vùng nguy hiểm (phần tĩnh)
    for (var i = 0; i < m.hazards.length; i++) drawHazardBase(c, m.hazards[i], z);
    for (i = 0; i < m.waters.length; i++) drawWater(c, m.waters[i]);
    if (R.gfxHi) drawDecor(c, m, z);
    // chướng ngại
    for (i = 0; i < m.walls.length; i++) drawWall(c, m.walls[i], z, rnd);
    // viền bản đồ
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 16; c.strokeRect(0, 0, m.W, m.H);
    c.strokeStyle = z.key === 'fort' ? '#7a2020' : '#ffcf3f'; c.lineWidth = 3; c.setLineDash([24, 16]); c.strokeRect(10, 10, m.W - 20, m.H - 20); c.setLineDash([]);
    return g;
  }

  function groundDetail(c, m, z, rnd) {
    var i, x, y;
    // đốm màu
    for (i = 0; i < 420; i++) {
      c.fillStyle = rnd() < 0.5 ? rgba(z.ground2, 0.28) : 'rgba(0,0,0,0.045)';
      var r = 6 + rnd() * 22;
      c.beginPath(); c.ellipse(rnd() * m.W, rnd() * m.H, r * 1.6, r, rnd() * 3, 0, TAU); c.fill();
    }
    // hạt sạn nhỏ
    for (i = 0; i < 1500; i++) { c.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.08)'; c.fillRect(rnd() * m.W, rnd() * m.H, 2, 2); }
    switch (z.key) {
      case 'city':
        // đường phố: vạch kẻ đường
        c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 6; c.setLineDash([40, 30]);
        for (y = 150; y < m.H; y += 300) { c.beginPath(); c.moveTo(0, y); c.lineTo(m.W, y); c.stroke(); }
        for (x = 150; x < m.W; x += 380) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, m.H); c.stroke(); }
        c.setLineDash([]);
        // nắp cống, vũng nước
        for (i = 0; i < 40; i++) { c.fillStyle = 'rgba(20,24,34,0.6)'; c.beginPath(); c.arc(rnd() * m.W, rnd() * m.H, 9, 0, TAU); c.fill(); }
        for (i = 0; i < 25; i++) { c.fillStyle = 'rgba(120,160,255,0.08)'; c.beginPath(); c.ellipse(rnd() * m.W, rnd() * m.H, 30 + rnd() * 40, 12 + rnd() * 12, rnd(), 0, TAU); c.fill(); }
        break;
      case 'desert':
        c.strokeStyle = 'rgba(120,50,20,0.18)'; c.lineWidth = 3;
        for (i = 0; i < 160; i++) {
          x = rnd() * m.W; y = rnd() * m.H; var L = 40 + rnd() * 80;
          c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + L / 2, y - 8, x + L, y); c.stroke();
        }
        for (i = 0; i < 60; i++) { c.fillStyle = 'rgba(90,40,20,0.35)'; c.beginPath(); c.arc(rnd() * m.W, rnd() * m.H, 2 + rnd() * 4, 0, TAU); c.fill(); }
        break;
      case 'dock':
        c.strokeStyle = 'rgba(0,0,0,0.2)'; c.lineWidth = 2;
        for (x = 0; x < m.W; x += 80) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, m.H); c.stroke(); }
        for (y = 0; y < m.H; y += 80) { c.beginPath(); c.moveTo(0, y); c.lineTo(m.W, y); c.stroke(); }
        c.fillStyle = 'rgba(255,255,255,0.12)';
        for (x = 0; x < m.W; x += 80) for (y = 0; y < m.H; y += 80) { c.fillRect(x + 4, y + 4, 3, 3); c.fillRect(x + 73, y + 73, 3, 3); }
        for (i = 0; i < 12; i++) {
          x = rnd() * (m.W - 300); y = rnd() * m.H;
          for (var k = 0; k < 10; k++) { c.fillStyle = k % 2 ? '#e0b34a' : '#222'; c.beginPath(); c.moveTo(x + k * 24, y); c.lineTo(x + k * 24 + 24, y); c.lineTo(x + k * 24 + 12, y + 14); c.lineTo(x + k * 24 - 12, y + 14); c.fill(); }
        }
        break;
      case 'volcano':
        c.strokeStyle = 'rgba(255,90,30,0.35)'; c.lineWidth = 2;
        for (i = 0; i < 70; i++) {
          x = rnd() * m.W; y = rnd() * m.H;
          c.beginPath(); c.moveTo(x, y);
          for (k = 0; k < 5; k++) { x += (rnd() - 0.5) * 60; y += (rnd() - 0.5) * 60; c.lineTo(x, y); }
          c.stroke();
        }
        break;
      case 'moon':
        for (i = 0; i < 70; i++) {
          x = rnd() * m.W; y = rnd() * m.H; var cr = 10 + rnd() * 50;
          c.fillStyle = 'rgba(0,0,0,0.12)'; c.beginPath(); c.arc(x, y, cr, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, cr, Math.PI * 0.8, Math.PI * 1.8); c.stroke();
        }
        break;
      case 'fort':
        c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 3;
        for (x = 0; x < m.W; x += 100) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, m.H); c.stroke(); }
        for (y = 0; y < m.H; y += 100) { c.beginPath(); c.moveTo(0, y); c.lineTo(m.W, y); c.stroke(); }
        c.strokeStyle = 'rgba(200,40,40,0.4)'; c.lineWidth = 4;
        c.beginPath(); c.arc(m.W / 2, m.H / 2, 300, 0, TAU); c.stroke();
        c.beginPath(); c.arc(m.W / 2, m.H / 2, 200, 0, TAU); c.stroke();
        for (i = 0; i < 8; i++) { var a = i / 8 * TAU; c.beginPath(); c.moveTo(m.W / 2 + Math.cos(a) * 200, m.H / 2 + Math.sin(a) * 200); c.lineTo(m.W / 2 + Math.cos(a) * 300, m.H / 2 + Math.sin(a) * 300); c.stroke(); }
        break;
    }
  }

  /* đồ trang trí theo vùng (vẽ sẵn vào nền) */
  function decorFree(m, x, y, r) {
    for (var i = 0; i < m.ground.length; i++) if (CB.circleRect(x, y, r + 6, m.ground[i])) return false;
    for (i = 0; i < m.hazards.length; i++) {
      var h = m.hazards[i];
      if (h.type === 'elec') { if (CB.circleRect(x, y, r, h)) return false; }
      else if (Math.hypot(x - h.x, y - h.y) < h.r + r) return false;
    }
    return true;
  }
  function drawDecor(c, m, z) {
    for (var i = 0; i < m.decor.length; i++) {
      var d = m.decor[i], x = d.x, y = d.y, s = 0.7 + d.s * 0.6;
      if (!decorFree(m, x, y, 30 * s)) continue;
      c.save(); c.translate(x, y); c.scale(s, s);
      switch (z.key) {
        case 'city':
          if (d.k === 0) { // cây
            c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.arc(8, 10, 22, 0, TAU); c.fill();
            c.fillStyle = '#1f5a3a'; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill();
            c.fillStyle = '#2d7a4c'; c.beginPath(); c.arc(-6, -5, 14, 0, TAU); c.arc(8, 2, 11, 0, TAU); c.fill();
            c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(-9, -9, 6, 0, TAU); c.fill();
          } else if (d.k === 1) { block(c, -9, -7, 18, 14, 3, '#3d6a5a'); c.fillStyle = '#2a4a3e'; c.fillRect(-7, -5, 14, 3); }
          else if (d.k === 2) { // vạch qua đường
            c.fillStyle = 'rgba(255,255,255,0.18)'; for (var k = 0; k < 6; k++) c.fillRect(-40 + k * 14, -22, 8, 44);
          } else { c.fillStyle = '#2a2f3a'; c.fillRect(-18, -5, 36, 10); c.fillStyle = '#4a5263'; c.fillRect(-16, -3, 32, 2); }
          break;
        case 'desert':
          if (d.k === 0) { // xương rồng
            c.fillStyle = 'rgba(0,0,0,0.25)'; c.beginPath(); c.ellipse(8, 8, 16, 10, 0, 0, TAU); c.fill();
            c.fillStyle = '#3f7a3a'; c.beginPath(); c.arc(0, 0, 11, 0, TAU); c.fill();
            c.beginPath(); c.arc(-13, -4, 6, 0, TAU); c.arc(12, 5, 6, 0, TAU); c.fill();
            c.fillStyle = '#5a9a4a'; c.beginPath(); c.arc(-3, -3, 5, 0, TAU); c.fill();
            c.fillStyle = '#ff7aa0'; c.beginPath(); c.arc(2, -2, 2.5, 0, TAU); c.fill();
          } else if (d.k === 1) { c.fillStyle = '#7a3a20'; c.beginPath(); c.ellipse(0, 0, 10, 6, 0.5, 0, TAU); c.fill(); c.fillStyle = '#a85d36'; c.beginPath(); c.ellipse(-2, -2, 6, 3, 0.5, 0, TAU); c.fill(); }
          else if (d.k === 2) { c.strokeStyle = '#8a6a3a'; c.lineWidth = 2; for (k = 0; k < 6; k++) { c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(k) * 12, Math.sin(k) * 12); c.stroke(); } }
          else { c.fillStyle = 'rgba(255,230,190,0.25)'; c.beginPath(); c.ellipse(0, 0, 30, 10, 0.2, 0, TAU); c.fill(); }
          break;
        case 'dock':
          if (d.k === 0) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.arc(4, 5, 9, 0, TAU); c.fill(); c.fillStyle = '#2a2d33'; c.beginPath(); c.arc(0, 0, 9, 0, TAU); c.fill(); c.fillStyle = '#e0b34a'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
          else if (d.k === 1) { c.strokeStyle = '#a07a4a'; c.lineWidth = 3; for (k = 1; k < 4; k++) { c.beginPath(); c.arc(0, 0, k * 4, 0, TAU); c.stroke(); } }
          else if (d.k === 2) { block(c, -12, -12, 24, 24, 2, '#9a6a3a'); c.strokeStyle = '#6a4520'; c.lineWidth = 2; c.beginPath(); c.moveTo(-12, -12); c.lineTo(12, 12); c.moveTo(12, -12); c.lineTo(-12, 12); c.stroke(); }
          else { c.fillStyle = 'rgba(10,10,20,0.35)'; c.beginPath(); c.ellipse(0, 0, 26, 14, d.s * 3, 0, TAU); c.fill(); c.fillStyle = 'rgba(120,80,200,0.12)'; c.beginPath(); c.ellipse(-4, -2, 14, 6, d.s * 3, 0, TAU); c.fill(); }
          break;
        case 'volcano':
          if (d.k === 0 || d.k === 1) { // gai đá vỏ chai
            c.fillStyle = '#1a1214';
            for (k = 0; k < 3; k++) { c.beginPath(); c.moveTo(-10 + k * 9, 8); c.lineTo(-6 + k * 9, -14 - k * 3); c.lineTo(-1 + k * 9, 8); c.fill(); }
            c.fillStyle = 'rgba(255,120,60,0.35)'; c.fillRect(-10, 6, 26, 3);
          } else if (d.k === 2) { c.fillStyle = 'rgba(80,70,70,0.5)'; c.beginPath(); c.ellipse(0, 0, 22, 12, 0, 0, TAU); c.fill(); }
          else { c.fillStyle = 'rgba(255,110,40,0.5)'; c.beginPath(); c.arc(0, 0, 4, 0, TAU); c.fill(); }
          break;
        case 'moon':
          if (d.k === 0) { // tấm pin mặt trời
            c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-14, -6, 34, 20);
            c.fillStyle = '#26407a'; c.fillRect(-18, -10, 34, 20);
            c.strokeStyle = '#6a90d8'; c.lineWidth = 1; for (k = 1; k < 4; k++) { c.beginPath(); c.moveTo(-18 + k * 8.5, -10); c.lineTo(-18 + k * 8.5, 10); c.stroke(); }
          } else if (d.k === 1) { c.strokeStyle = 'rgba(60,60,70,0.35)'; c.lineWidth = 4; c.setLineDash([6, 6]); c.beginPath(); c.moveTo(-40, -6); c.lineTo(40, -6); c.moveTo(-40, 6); c.lineTo(40, 6); c.stroke(); c.setLineDash([]); }
          else if (d.k === 2) { c.strokeStyle = '#8a8f99'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -18); c.stroke(); c.fillStyle = '#ff5050'; c.beginPath(); c.arc(0, -18, 3, 0, TAU); c.fill(); }
          else { c.fillStyle = 'rgba(0,0,0,0.15)'; c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fill(); }
          break;
        case 'fort':
          if (d.k === 0) { // cờ
            c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-10, -14, 26, 36);
            c.fillStyle = '#6a1018'; c.beginPath(); c.moveTo(-13, -18); c.lineTo(13, -18); c.lineTo(13, 18); c.lineTo(0, 10); c.lineTo(-13, 18); c.closePath(); c.fill();
            c.fillStyle = '#b08040'; c.beginPath(); c.moveTo(0, -10); c.lineTo(6, 0); c.lineTo(0, 6); c.lineTo(-6, 0); c.closePath(); c.fill();
          } else if (d.k === 1) { c.strokeStyle = '#4a4246'; c.lineWidth = 3; for (k = 0; k < 5; k++) { c.beginPath(); c.ellipse(-16 + k * 8, 0, 5, 3, 0, 0, TAU); c.stroke(); } }
          else if (d.k === 2) { block(c, -10, -10, 20, 20, 4, '#4a3a30'); c.fillStyle = '#ff8a30'; c.beginPath(); c.arc(0, 0, 5, 0, TAU); c.fill(); }
          else { c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 2; for (k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 6, -14); c.lineTo(k * 6, 14); c.stroke(); } }
          break;
      }
      c.restore();
    }
  }

  function drawHazardBase(c, h, z) {
    if (h.type === 'sand') {
      var g = c.createRadialGradient ? c.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r) : null;
      if (g && R.gfxHi) { g.addColorStop(0, '#8a4a28'); g.addColorStop(0.7, '#a85d36'); g.addColorStop(1, 'rgba(168,93,54,0)'); c.fillStyle = g; }
      else c.fillStyle = '#9a5530';
      c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
      c.strokeStyle = 'rgba(70,30,10,0.35)'; c.lineWidth = 2;
      for (var k = 1; k < 4; k++) { c.beginPath(); c.arc(h.x, h.y, h.r * k / 4.2, 0, TAU); c.stroke(); }
    } else if (h.type === 'lava') {
      c.fillStyle = '#2a1410'; c.beginPath(); c.arc(h.x, h.y, h.r + 10, 0, TAU); c.fill();
      c.fillStyle = '#d23a10'; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
    } else if (h.type === 'elec') {
      c.fillStyle = '#2b3240'; c.fillRect(h.x, h.y, h.w, h.h);
      c.strokeStyle = '#ffcf3f'; c.lineWidth = 3; c.strokeRect(h.x + 2, h.y + 2, h.w - 4, h.h - 4);
      c.strokeStyle = 'rgba(120,200,255,0.3)'; c.lineWidth = 2;
      for (var x = h.x + 12; x < h.x + h.w; x += 16) { c.beginPath(); c.moveTo(x, h.y + 6); c.lineTo(x, h.y + h.h - 6); c.stroke(); }
    }
  }
  function drawWater(c, w) {
    c.fillStyle = '#1d4e6e'; c.fillRect(w.x, w.y, w.w, w.h);
    if (R.gfxHi) {
      var g = c.createLinearGradient(w.x, w.y, w.x, w.y + w.h);
      g.addColorStop(0, 'rgba(255,255,255,0.15)'); g.addColorStop(0.2, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.25)');
      c.fillStyle = g; c.fillRect(w.x, w.y, w.w, w.h);
    }
    c.strokeStyle = '#8c97a3'; c.lineWidth = 6; c.strokeRect(w.x, w.y, w.w, w.h);
    c.fillStyle = '#e0b34a';
    for (var x = w.x; x < w.x + w.w; x += 60) { c.fillRect(x, w.y - 5, 10, 4); c.fillRect(x, w.y + w.h + 1, 10, 4); }
  }

  function drawWall(c, W, z, rnd) {
    var H = R.gfxHi ? (z.obst === 'building' ? 26 : 16) : 8; // độ cao giả 3D
    var x = W.x, y = W.y, w = W.w, h = W.h, s = W.seed || 0.5;
    var isRock = z.obst === 'rock' || z.obst === 'basalt';
    // bóng đổ (đá thì bóng theo hình đá)
    if (R.gfxHi) {
      c.fillStyle = 'rgba(0,0,0,0.32)';
      if (isRock) { c.beginPath(); polyRock(c, x + 12, y + 16, w, h, s); c.fill(); }
      else { c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w + 22, y + 26); c.lineTo(x + w + 22, y + h + H + 18); c.lineTo(x + 18, y + h + H + 18); c.lineTo(x, y + h); c.closePath(); c.fill(); }
    }
    var top, side;
    switch (z.obst) {
      case 'building': top = s < 0.33 ? '#4a5470' : s < 0.66 ? '#5a4a6a' : '#3f5a66'; break;
      case 'container': top = ['#b8432f', '#2f6fb8', '#3f9a4f', '#c9902a'][Math.floor(s * 4)]; break;
      case 'rock': top = '#8a4a2e'; break;
      case 'basalt': top = '#3b302f'; break;
      case 'module': top = '#c8ccd4'; break;
      default: top = '#3a3436';
    }
    side = shade(top, -0.45);
    if (isRock) {
      // đá: đa giác lởm chởm
      c.fillStyle = side;
      c.beginPath(); polyRock(c, x, y + H * 0.6, w, h, s); c.fill();
      c.beginPath(); polyRock(c, x, y, w, h, s);
      if (R.gfxHi) { var g = c.createLinearGradient(x, y, x + w, y + h); g.addColorStop(0, shade(top, 0.25)); g.addColorStop(1, shade(top, -0.2)); c.fillStyle = g; } else c.fillStyle = top;
      c.fill(); c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 2; c.stroke();
      if (z.obst === 'basalt' && R.gfxHi) { c.strokeStyle = 'rgba(255,100,40,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x + w * 0.3, y + h * 0.2); c.lineTo(x + w * 0.5, y + h * 0.5); c.lineTo(x + w * 0.4, y + h * 0.8); c.stroke(); }
      return;
    }
    // mặt bên (khối nổi lên)
    c.fillStyle = side; c.fillRect(x, y + h - 2, w, H + 2);
    if (R.gfxHi) {
      var gs = c.createLinearGradient(x, 0, x + w, 0);
      gs.addColorStop(0, 'rgba(255,255,255,0.06)'); gs.addColorStop(1, 'rgba(0,0,0,0.25)');
      c.fillStyle = gs; c.fillRect(x, y + h, w, H);
    }
    // mặt trên
    if (R.gfxHi) {
      var g2 = c.createLinearGradient(x, y, x, y + h);
      g2.addColorStop(0, shade(top, 0.22)); g2.addColorStop(1, shade(top, -0.12));
      c.fillStyle = g2;
    } else c.fillStyle = top;
    c.fillRect(x, y, w, h);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y + h); c.lineTo(x, y); c.lineTo(x + w, y); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.moveTo(x + w, y); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.stroke();
    if (!R.gfxHi) return;
    var i;
    if (z.obst === 'building') {
      // mái: điều hoà, bồn nước, cửa sổ sáng ở mặt bên
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(x + 8, y + 8, w - 16, h - 16);
      c.fillStyle = '#8a93a8'; c.fillRect(x + 14, y + 14, 18, 14); c.fillRect(x + w - 36, y + h - 34, 22, 18);
      c.fillStyle = '#ffd86b';
      for (i = x + 8; i < x + w - 10; i += 16) if (rnd() < 0.6) { c.fillStyle = rnd() < 0.7 ? '#ffd86b' : '#6bd6ff'; c.fillRect(i, y + h + 4, 8, 7); }
      c.fillStyle = ['#ff4fa3', '#4fd6ff', '#b8ff4f'][Math.floor(s * 3)];
      c.fillRect(x + w * 0.2, y + h - 4, w * 0.6, 3);
    } else if (z.obst === 'container') {
      c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = 2;
      if (w > h) for (i = x + 10; i < x + w; i += 10) { c.beginPath(); c.moveTo(i, y + 3); c.lineTo(i, y + h - 3); c.stroke(); }
      else for (i = y + 10; i < y + h; i += 10) { c.beginPath(); c.moveTo(x + 3, i); c.lineTo(x + w - 3, i); c.stroke(); }
    } else if (z.obst === 'module') {
      c.fillStyle = '#7a8394'; c.beginPath(); c.arc(x + w / 2, y + h / 2, Math.min(w, h) * 0.28, 0, TAU); c.fill();
      c.fillStyle = '#4fd6ff'; c.fillRect(x + 8, y + 8, 10, 4); c.fillRect(x + w - 18, y + h - 12, 10, 4);
      c.strokeStyle = '#ffcf3f'; c.lineWidth = 2; c.strokeRect(x + 4, y + 4, w - 8, h - 8);
    } else if (z.obst === 'pillar') {
      c.fillStyle = '#5a2020'; c.fillRect(x + 10, y + 10, w - 20, h - 20);
      c.fillStyle = '#b08040'; c.beginPath(); c.moveTo(x + w / 2, y + 14); c.lineTo(x + w - 14, y + h / 2); c.lineTo(x + w / 2, y + h - 14); c.lineTo(x + 14, y + h / 2); c.closePath(); c.fill();
    }
  }
  function polyRock(c, x, y, w, h, s) {
    var n = 8;
    for (var i = 0; i < n; i++) {
      var a = i / n * TAU, k = 0.82 + 0.18 * Math.sin(s * 50 + i * 2.3);
      var px = x + w / 2 + Math.cos(a) * w / 2 * k, py = y + h / 2 + Math.sin(a) * h / 2 * k;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }

  /* ==================================================================
     HẠT HIỆU ỨNG
     ================================================================== */
  function part(o) {
    var max = R.gfxHi ? 700 : 220;
    if (parts.length >= max) parts.shift();
    o.life = o.max = o.life || 0.5;
    parts.push(o);
  }
  function burst(x, y, n, col, spd, life, size, add) {
    if (!R.gfxHi) n = Math.ceil(n / 3);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * TAU, s = spd * (0.3 + Math.random() * 0.7);
      part({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: life * (0.6 + Math.random() * 0.6), size: size * (0.6 + Math.random() * 0.6), col: col, add: add, k: 'dot', drag: 3 });
    }
  }
  function ringFx(x, y, r, col, life, w) { part({ x: x, y: y, vx: 0, vy: 0, life: life, size: r, col: col, k: 'ring', w: w || 4 }); }
  function floatText(x, y, txt, col) { floaters.push({ x: x, y: y, txt: txt, col: col, life: 1, max: 1 }); }

  R.handleEvents = function (S) {
    var pal = CB.FACTIONS[S.faction].pal, foe = CB.FACTIONS[S.faction].foe;
    for (var i = 0; i < S.ev.length; i++) {
      var e = S.ev[i];
      if (CB.sfx) CB.sfx.play(e);
      switch (e.t) {
        case 'muzzle': part({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.06, size: e.giant ? 22 : 11, col: '#fff3b0', add: true, k: 'glow' }); break;
        case 'hit': burst(e.x, e.y, 4, e.k === 'giant' ? '#ffd166' : '#fff3b0', 160, 0.25, 2.2, true); break;
        case 'spark': burst(e.x, e.y, 3, '#ff9a6a', 120, 0.2, 2, true); break;
        case 'block': burst(e.x, e.y, 5, '#bfe4ff', 180, 0.2, 2, true); break;
        case 'kill':
          var big = e.boss ? 1 : 0;
          burst(e.x, e.y, big ? 60 : 14, '#ffb347', big ? 420 : 220, big ? 1.0 : 0.45, big ? 5 : 3, true);
          burst(e.x, e.y, big ? 30 : 8, '#555a66', big ? 200 : 110, big ? 1.4 : 0.7, big ? 9 : 5, false);
          for (var k = 0; k < (big ? 14 : 4); k++) part({ x: e.x, y: e.y, vx: (Math.random() - 0.5) * 300, vy: (Math.random() - 0.5) * 300, life: 0.8, size: 3 + Math.random() * 4, col: foe.main, k: 'debris', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 20, drag: 2 });
          part({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.18, size: e.r * 3, col: '#fff1c0', add: true, k: 'glow' });
          if (big) ringFx(e.x, e.y, 260, '#ffd166', 0.8, 8);
          break;
        case 'boom':
          burst(e.x, e.y, e.small ? 8 : 22, e.ally ? '#ffd166' : '#ff7a3c', e.r * 4, 0.5, 3.5, true);
          burst(e.x, e.y, e.small ? 3 : 10, '#40404a', e.r * 2, 0.9, 8, false);
          part({ x: e.x, y: e.y, vx: 0, vy: 0, life: 0.2, size: e.r * 2.2, col: '#ffcf8a', add: true, k: 'glow' });
          ringFx(e.x, e.y, e.r * 1.1, '#ffb070', 0.35, 4);
          break;
        case 'phit': burst(e.x, e.y, 10, '#ff5a5a', 200, 0.35, 3, true); floatText(e.x, e.y - 30, '-' + Math.round(e.d), '#ff7070'); break;
        case 'transform':
          ringFx(e.x, e.y, 50, pal.core, 0.35, 5); burst(e.x, e.y, 18, pal.eye, 240, 0.4, 2.5, true);
          floatText(e.x, e.y - 40, e.form === 'veh' ? CB.VEHICLES[S.p.veh].name.toUpperCase() + '!' : 'ROBOT!', '#ffffff');
          break;
        case 'giant':
          ringFx(e.x, e.y, 400, '#ffb020', 1.0, 12); ringFx(e.x, e.y, 250, '#fff', 0.6, 6);
          burst(e.x, e.y, 70, '#ffb020', 520, 1.0, 4, true);
          break;
        case 'giantEnd': ringFx(e.x, e.y, 80, '#ffffff', 0.4, 4); break;
        case 'stomp': ringFx(e.x, e.y, e.r, e.col === 'skill' ? '#7fe7ff' : '#ffb020', 0.4, 8); burst(e.x, e.y, 16, '#8a7a6a', 300, 0.6, 6, false); break;
        case 'core':
          ringFx(e.x, e.y, 300, '#ffd166', 1.0, 14); burst(e.x, e.y, 60, '#fff1a0', 400, 1.2, 4, true);
          floatText(e.x, e.y - 50, 'LÕI SÁNG HỒI SINH!', '#ffd166');
          break;
        case 'ctrl': floatText(e.x, e.y - 50, 'BỊ GIẬT XIỀNG!', '#c6ff5e'); burst(e.x, e.y, 20, '#c6ff5e', 200, 0.6, 3, true); break;
        case 'unchain': ringFx(e.x, e.y, 120, '#c6ff5e', 0.5, 6); burst(e.x, e.y, 24, '#e0e0e0', 260, 0.5, 3, false); break;
        case 'mash': burst(e.x, e.y, 3, '#c6ff5e', 150, 0.2, 2, true); break;
        case 'pickup': part({ x: e.x, y: e.y, vx: 0, vy: -40, life: 0.25, size: 10, col: '#ffe680', add: true, k: 'glow' }); break;
        case 'heal': floatText(e.x, e.y - 40, '+MÁU', '#6bff8a'); burst(e.x, e.y, 14, '#6bff8a', 140, 0.6, 3, true); break;
        case 'skill': ringFx(e.x, e.y, 60, '#7fe7ff', 0.3, 3); floatText(e.x, e.y - 40, CB.SKILLS[e.key].name, '#9ff7ff'); break;
        case 'emp': ringFx(e.x, e.y, e.r, '#7fbfff', 0.45, 8); burst(e.x, e.y, 30, '#9fd8ff', 300, 0.5, 2.5, true); break;
        case 'ram': burst(e.x, e.y, 8, '#ffe0a0', 220, 0.3, 2.5, true); break;
        case 'build': ringFx(e.x, e.y, 30, '#7dff9a', 0.4, 3); break;
        case 'bossdown': floatText(e.x, e.y - 60, 'HẠ TRÙM!', '#ffd166'); break;
        case 'phase': ringFx(e.x, e.y, 500, '#ff3030', 0.8, 10); break;
        case 'pulse': ringFx(e.x, e.y, 120, '#c6ff5e', 0.4, 6); break;
        case 'stunned': floatText(e.x, e.y - 70, 'CHOÁNG! BẮN NGAY!', '#ffe14a'); break;
      }
    }
  };

  function updateParts(dt) {
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i];
      p.life -= dt;
      if (p.life <= 0) { parts.splice(i, 1); continue; }
      if (p.drag) { var d = Math.pow(1 / (1 + p.drag), dt * 3); p.vx *= d; p.vy *= d; }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.rot != null) p.rot += p.vr * dt;
    }
    for (i = floaters.length - 1; i >= 0; i--) { var f = floaters[i]; f.life -= dt * 0.8; f.y -= dt * 40; if (f.life <= 0) floaters.splice(i, 1); }
  }
  function drawParts(c, add) {
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (!!p.add !== add) continue;
      var a = p.life / p.max;
      if (p.k === 'ring') {
        c.globalAlpha = a; c.strokeStyle = p.col; c.lineWidth = p.w * a + 1;
        c.beginPath(); c.arc(p.x, p.y, p.size * (1 - a * 0.85), 0, TAU); c.stroke();
      } else if (p.k === 'glow') {
        c.globalAlpha = 1; glow(c, p.x, p.y, p.size * (0.5 + a * 0.5), p.col, a);
      } else if (p.k === 'debris') {
        c.globalAlpha = Math.min(1, a * 2); c.fillStyle = p.col;
        c.save(); c.translate(p.x, p.y); c.rotate(p.rot); c.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6); c.restore();
      } else {
        c.globalAlpha = add ? a : a * 0.6; c.fillStyle = p.col;
        c.beginPath(); c.arc(p.x, p.y, p.size * (add ? 1 : (1.6 - a * 0.6)), 0, TAU); c.fill();
      }
    }
    c.globalAlpha = 1;
  }

  /* ---------- Hạt môi trường (mưa, bụi, tàn lửa…) ---------- */
  function updateAmbient(S, dt, view) {
    if (!R.gfxHi) { amb.length = 0; return; }
    var z = S.map.zone, want = { rain: 90, dust: 50, spray: 35, ember: 60, mote: 45, spark: 40 }[z.amb] || 30;
    while (amb.length < want) amb.push(newAmb(z.amb, view, true));
    for (var i = 0; i < amb.length; i++) {
      var a = amb[i];
      a.x += a.vx * dt; a.y += a.vy * dt; a.life -= dt;
      if (a.life <= 0 || a.x < view.x0 - 60 || a.x > view.x1 + 60 || a.y < view.y0 - 60 || a.y > view.y1 + 60) amb[i] = newAmb(z.amb, view, false);
    }
  }
  function newAmb(k, v, anywhere) {
    var x = v.x0 + Math.random() * (v.x1 - v.x0), y = v.y0 + Math.random() * (v.y1 - v.y0);
    switch (k) {
      case 'rain': if (!anywhere) y = v.y0 - 20; return { k: k, x: x, y: y, vx: -60, vy: 700, life: 2, s: 1 };
      case 'dust': if (!anywhere) x = v.x0 - 20; return { k: k, x: x, y: y, vx: 120 + Math.random() * 80, vy: 10 + Math.random() * 20, life: 8, s: 1 + Math.random() * 2 };
      case 'spray': return { k: k, x: x, y: y, vx: 20, vy: -15, life: 3 + Math.random() * 3, s: 2 + Math.random() * 3 };
      case 'ember': if (!anywhere) y = v.y1 + 20; return { k: k, x: x, y: y, vx: (Math.random() - 0.5) * 30, vy: -40 - Math.random() * 60, life: 6, s: 1.5 + Math.random() * 2 };
      case 'mote': return { k: k, x: x, y: y, vx: (Math.random() - 0.5) * 12, vy: (Math.random() - 0.5) * 12, life: 5 + Math.random() * 5, s: 1 + Math.random() * 2 };
      default: if (!anywhere) y = v.y1 + 20; return { k: k, x: x, y: y, vx: (Math.random() - 0.5) * 40, vy: -80 - Math.random() * 60, life: 4, s: 1 + Math.random() * 1.5 };
    }
  }
  function drawAmbient(c) {
    for (var i = 0; i < amb.length; i++) {
      var a = amb[i];
      switch (a.k) {
        case 'rain': c.strokeStyle = 'rgba(170,200,255,0.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(a.x - 3, a.y + 18); c.stroke(); break;
        case 'dust': c.fillStyle = 'rgba(255,220,170,0.35)'; c.beginPath(); c.arc(a.x, a.y, a.s, 0, TAU); c.fill(); break;
        case 'spray': c.strokeStyle = 'rgba(220,240,255,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(a.x, a.y, a.s, 0, TAU); c.stroke(); break;
        case 'ember': c.fillStyle = 'rgba(255,' + (120 + Math.floor(Math.sin(t * 5 + i) * 60)) + ',40,0.85)'; c.beginPath(); c.arc(a.x, a.y, a.s, 0, TAU); c.fill(); break;
        case 'mote': c.fillStyle = 'rgba(180,220,255,' + (0.3 + Math.sin(t * 2 + i) * 0.2) + ')'; c.beginPath(); c.arc(a.x, a.y, a.s, 0, TAU); c.fill(); break;
        default: c.fillStyle = 'rgba(255,80,60,0.7)'; c.fillRect(a.x, a.y, a.s * 1.5, a.s * 1.5);
      }
    }
  }

  /* ==================================================================
     KHUNG HÌNH TRẬN ĐẤU
     ================================================================== */
  R.reset = function () { parts.length = 0; amb.length = 0; floaters.length = 0; ground = null; groundFor = null; };

  R.frame = function (S, dt) {
    t += dt;
    if (groundFor !== S.map) { ground = buildGround(S); groundFor = S.map; cam.x = S.p.x; cam.y = S.p.y; amb.length = 0; }
    var p = S.p;
    // camera
    cam.zt = baseZoom() * (p.giantT > 0 ? 0.72 : 1) * (S.phase === 'cine' ? 1.05 : 1);
    cam.z += (cam.zt - cam.z) * Math.min(1, dt * 3);
    var lead = 0.12;
    cam.x += (p.x + p.vx * lead - cam.x) * Math.min(1, dt * 6);
    cam.y += (p.y + p.vy * lead - (S.phase === 'cine' ? 100 : 0) - cam.y) * Math.min(1, dt * 6);
    var sx = 0, sy = 0;
    if (R.shake && S.shake > 0) { sx = (Math.random() - 0.5) * S.shake * 2; sy = (Math.random() - 0.5) * S.shake * 2; }
    var cyF = camCY();
    var view = {
      x0: cam.x - cw / 2 / cam.z, x1: cam.x + cw / 2 / cam.z,
      y0: cam.y - ch * cyF / cam.z, y1: cam.y + ch * (1 - cyF) / cam.z
    };
    updateParts(dt);
    updateAmbient(S, dt, view);

    // nền ngoài bản đồ
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#07080d'; ctx.fillRect(0, 0, cw, ch);
    if (R.gfxHi && !R.dbg.out) drawOutside(S, view);

    ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (cw / 2 - cam.x * cam.z + sx), dpr * (ch * cyF - cam.y * cam.z + sy));
    // nền bản đồ (cắt theo vùng nhìn)
    var gx0 = Math.max(0, Math.floor(view.x0) - 2), gy0 = Math.max(0, Math.floor(view.y0) - 2);
    var gx1 = Math.min(S.map.W, Math.ceil(view.x1) + 2), gy1 = Math.min(S.map.H, Math.ceil(view.y1) + 2);
    if (gx1 > gx0 && gy1 > gy0 && !R.dbg.ground) ctx.drawImage(ground, gx0, gy0, gx1 - gx0, gy1 - gy0, gx0, gy0, gx1 - gx0, gy1 - gy0);
    drawHazardsLive(ctx, S, view);

    // cảnh báo (vẽ dưới nhân vật)
    drawTelegraphs(ctx, S);
    // vật phẩm
    drawPickups(ctx, S);
    // bóng đổ
    if (R.gfxHi) drawShadows(ctx, S);
    // tháp pháo phụ
    for (var i = 0; i < S.allies.length; i++) drawAlly(ctx, S.allies[i], CB.FACTIONS[S.faction].pal);
    // quân địch (dưới đất trước, bay sau)
    var foe = CB.FACTIONS[S.faction].foe;
    for (i = 0; i < S.enemies.length; i++) { var e = S.enemies[i]; if (!e.fly && inView(e, view)) (e.boss ? R.drawBoss : R.drawEnemy)(ctx, e, foe); }
    drawParts(ctx, false);
    drawPlayer(ctx, S);
    for (i = 0; i < S.enemies.length; i++) { e = S.enemies[i]; if (e.fly && inView(e, view)) (e.boss ? R.drawBoss : R.drawEnemy)(ctx, e, foe); }
    drawLinks(ctx, S);
    drawBullets(ctx, S);
    drawBeams(ctx, S);
    if (R.gfxHi && S.map.zone.dark < 0.3) drawClouds(ctx, S, view);
    if (!R.dbg.amb) drawAmbient(ctx);
    // ánh sáng
    if (R.gfxHi && S.map.zone.dark > 0 && !R.dbg.light) drawLighting(S, view, sx, sy);
    // hiệu ứng cộng sáng
    ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (cw / 2 - cam.x * cam.z + sx), dpr * (ch * cyF - cam.y * cam.z + sy));
    ctx.globalCompositeOperation = R.gfxHi ? 'lighter' : 'source-over';
    drawParts(ctx, true);
    drawBulletGlow(ctx, S);
    ctx.globalCompositeOperation = 'source-over';
    drawFloaters(ctx);
    drawEnemyBars(ctx, S);

    // giao diện
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (R.gfxHi && !R.dbg.vig) vignette(S);
    CB.HUD.draw(ctx, S, cw, ch);
  };

  function inView(e, v) { return e.x > v.x0 - 120 && e.x < v.x1 + 120 && e.y > v.y0 - 120 && e.y < v.y1 + 120; }

  /* nền thị sai ngoài rìa bản đồ */
  function drawOutside(S, view) {
    var z = S.map.zone, k;
    ctx.fillStyle = z.tint; ctx.globalAlpha = 0.6; ctx.fillRect(0, 0, cw, ch); ctx.globalAlpha = 1;
    // lớp xa: sao / chấm, trôi chậm (thị sai 0.2)
    var px = -cam.x * 0.2 * cam.z, py = -cam.y * 0.2 * cam.z;
    var rnd = CB.rng(77);
    for (k = 0; k < 80; k++) {
      var x = ((rnd() * 2000 + px) % 2000 + 2000) % 2000 / 2000 * cw, y = ((rnd() * 1400 + py) % 1400 + 1400) % 1400 / 1400 * ch;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.15 + rnd() * 0.35) + ')';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
    // lớp gần: khối mờ (thị sai 0.5)
    px = -cam.x * 0.5 * cam.z; py = -cam.y * 0.5 * cam.z;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (k = 0; k < 14; k++) {
      var bx = ((rnd() * 3000 + px) % 3000 + 3000) % 3000 - 500, by = ((rnd() * 2000 + py) % 2000 + 2000) % 2000 - 300;
      ctx.fillRect(bx * cw / 2000, by * ch / 1400, 80 + rnd() * 140, 60 + rnd() * 120);
    }
  }

  function drawHazardsLive(c, S, view) {
    var hz = S.map.hazards;
    for (var i = 0; i < hz.length; i++) {
      var h = hz[i];
      if (h.type === 'lava') {
        if (R.gfxHi) {
          var g = c.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r);
          g.addColorStop(0, '#ffe27a'); g.addColorStop(0.45, '#ff8a20'); g.addColorStop(1, '#c42a08');
          c.fillStyle = g; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.fill();
          c.strokeStyle = 'rgba(255,240,180,0.5)'; c.lineWidth = 3;
          for (var k = 0; k < 3; k++) {
            var ph = t * 0.6 + k * 2 + h.seed * 10;
            c.beginPath(); c.arc(h.x + Math.cos(ph) * h.r * 0.4, h.y + Math.sin(ph * 1.3) * h.r * 0.4, h.r * 0.18 + Math.sin(t * 3 + k) * 4, 0, TAU); c.stroke();
          }
        } else { c.fillStyle = Math.sin(t * 4) > 0 ? '#ff7a20' : '#e85a10'; c.beginPath(); c.arc(h.x, h.y, h.r * 0.9, 0, TAU); c.fill(); }
      } else if (h.type === 'elec') {
        var on = CB.elecOn(S, h);
        if (on) {
          c.fillStyle = 'rgba(120,200,255,' + (0.25 + Math.random() * 0.2) + ')'; c.fillRect(h.x + 4, h.y + 4, h.w - 8, h.h - 8);
          c.strokeStyle = '#d8f2ff'; c.lineWidth = 2; c.beginPath();
          for (var j = 0; j < 3; j++) {
            var yy = h.y + 10 + Math.random() * (h.h - 20);
            c.moveTo(h.x + 6, yy);
            for (var xx = h.x + 6; xx < h.x + h.w - 6; xx += 14) c.lineTo(xx, yy + (Math.random() - 0.5) * 16);
          }
          c.stroke();
        } else {
          var warn = ((S.t + h.phase) % 4) > 3.4;
          if (warn) { c.fillStyle = 'rgba(255,207,63,' + (0.2 + Math.sin(t * 30) * 0.15) + ')'; c.fillRect(h.x + 4, h.y + 4, h.w - 8, h.h - 8); }
        }
      }
    }
    // sóng nước
    if (R.gfxHi) for (i = 0; i < S.map.waters.length; i++) {
      var w = S.map.waters[i];
      c.strokeStyle = 'rgba(200,235,255,0.25)'; c.lineWidth = 2;
      for (var r2 = 0; r2 < 4; r2++) {
        c.beginPath();
        var y0 = w.y + (r2 + 0.5) * w.h / 4;
        for (var x2 = w.x + 10; x2 < w.x + w.w - 10; x2 += 12) c.lineTo(x2, y0 + Math.sin(x2 * 0.03 + t * 2 + r2) * 3);
        c.stroke();
      }
    }
  }

  function drawClouds(c, S, view) {
    var m = S.map;
    for (var i = 0; i < 5; i++) {
      var x = ((i * 733 + t * 22) % (m.W + 800)) - 400, y = (i * 389) % m.H;
      if (x < view.x0 - 500 || x > view.x1 + 500 || y < view.y0 - 400 || y > view.y1 + 400) continue;
      var g = c.createRadialGradient(x, y, 0, x, y, 380);
      g.addColorStop(0, 'rgba(0,0,0,0.14)'); g.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = g; c.beginPath(); c.ellipse(x, y, 420, 260, 0, 0, TAU); c.fill();
    }
  }

  function drawShadows(c, S) {
    c.fillStyle = 'rgba(0,0,0,0.28)';
    var p = S.p, fly = p.form === 'veh' && CB.VEHICLES[p.veh].fly;
    c.beginPath(); c.ellipse(p.x + (fly ? 14 : 4), p.y + (fly ? 22 : 7), p.r * 1.1, p.r * 0.75, 0, 0, TAU); c.fill();
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i], o = e.fly ? 18 : 6;
      c.beginPath(); c.ellipse(e.x + o * 0.6, e.y + o, e.r * 1.05, e.r * 0.7, 0, 0, TAU); c.fill();
    }
    // vòng dưới chân: xanh/tím cho mình, đỏ cho địch (dễ nhận ra trên nền tối)
    c.lineWidth = 2;
    c.strokeStyle = rgba(CB.FACTIONS[S.faction].pal.eye, 0.55);
    c.beginPath(); c.ellipse(p.x, p.y + p.r * 0.35, p.r * 1.25, p.r * 0.85, 0, 0, TAU); c.stroke();
    for (i = 0; i < S.enemies.length; i++) {
      e = S.enemies[i];
      if (e.fly) continue;
      c.strokeStyle = e.boss ? 'rgba(255,60,60,0.7)' : 'rgba(255,70,90,0.35)';
      c.beginPath(); c.ellipse(e.x, e.y + e.r * 0.3, e.r * 1.15, e.r * 0.8, 0, 0, TAU); c.stroke();
    }
  }

  function drawPlayer(c, S) {
    var p = S.p, F = CB.FACTIONS[S.faction], pal = F.pal;
    if (p.iT > 0 && p.giantT <= 0 && Math.floor(t * 20) % 2 === 0 && S.phase !== 'lose') c.globalAlpha = 0.55;
    if (S.phase === 'lose') c.globalAlpha = Math.max(0, 1 - S.endT);
    var s = p.r / CB.BAL.playerRadius;
    var trans = p.transT > 0 ? p.transT / CB.BAL.transformTime : 0;
    // quầng khổng lồ
    if (p.giantT > 0) glow(c, p.x, p.y, p.r * 2.4, '#ffb020', 0.35 + Math.sin(t * 6) * 0.1);
    var crown = S.faction === 'hg' && S.profileDone;
    if (trans > 0) {
      // đang biến hình: co giãn + chớp
      var k = Math.abs(trans - 0.5) * 2;
      c.save(); c.translate(p.x, p.y); c.scale(0.6 + k * 0.4, 0.6 + k * 0.4); c.translate(-p.x, -p.y);
      if (trans > 0.5) drawForm(c, S, p, pal, s, p.form === 'veh' ? 'robot' : 'veh', crown);
      else drawForm(c, S, p, pal, s, p.form, crown);
      c.restore();
      glow(c, p.x, p.y, 40, pal.eye, 0.8 * (1 - k));
    } else drawForm(c, S, p, pal, s, p.giantT > 0 ? 'robot' : p.form, crown);
    c.globalAlpha = 1;
    // khiên
    if (p.shield > 0) {
      c.strokeStyle = rgba('#7fe7ff', 0.5 + Math.sin(t * 8) * 0.2); c.lineWidth = 3;
      c.beginPath(); c.arc(p.x, p.y, p.r + 12, 0, TAU); c.stroke();
      if (R.gfxHi) { c.fillStyle = 'rgba(127,231,255,0.12)'; c.fill(); }
    }
    // cảnh truyện chung kết: Chúa Tể hiện ra phía trên
    if (S.phase === 'cine' && S.cine) drawCineOverlord(c, S, p);
    // xiềng điều khiển
    if (p.ctrlT > 0 || (S.phase === 'cine' && S.faction === 'hg' && S.cine && S.cine.i < S.cine.lines.length - 1)) drawChains(c, p);
  }
  function drawForm(c, S, p, pal, s, form, crown) {
    if (form === 'veh') R.drawVehicle(c, p.x, p.y, s, p.heading, p.aim, p.veh, pal, { walk: p.walk });
    else R.drawRobot(c, p.x, p.y, s, p.aim, p.heading, p.walk, pal, { faction: S.faction, moving: p.speed > 25, crown: crown });
  }
  var cineBoss = { id: 99, key: 'overlord', x: 0, y: 0, r: 58, face: Math.PI / 2, flash: 0, st: 'move', mk: 1, spawnT: 0 };
  function drawCineOverlord(c, S, p) {
    var k = Math.min(1, S.cine.t / 0.8 + S.cine.i);
    cineBoss.x = p.x; cineBoss.y = p.y - 190 - (1 - k) * 120;
    cineBoss.face = Math.PI / 2;
    c.globalAlpha = Math.min(1, k);
    R.drawBoss(c, cineBoss, CB.OVERLORD_PAL);
    c.globalAlpha = 1;
    if (S.faction === 'hg' && S.cine.i >= 1 && S.cine.i < S.cine.lines.length - 1) {
      // tia khống chế từ tay Chúa Tể xuống bạn
      c.strokeStyle = 'rgba(198,255,94,0.8)'; c.lineWidth = 4;
      for (var j = -1; j <= 1; j += 2) {
        c.beginPath(); c.moveTo(cineBoss.x + j * 40, cineBoss.y + 40);
        for (var q = 1; q < 10; q++) c.lineTo(cineBoss.x + j * 40 * (1 - q / 10) + (Math.random() - 0.5) * 14, cineBoss.y + 40 + (p.y - cineBoss.y - 40) * q / 10);
        c.lineTo(p.x, p.y); c.stroke();
      }
      if (S.cine.i >= 2) { // cánh tay máy tháo rời
        for (j = 0; j < 4; j++) {
          var a = j * Math.PI / 2 + Math.PI / 4 + Math.sin(t * 6 + j) * 0.15, L = 70;
          c.strokeStyle = '#6a6a78'; c.lineWidth = 6;
          c.beginPath(); c.moveTo(p.x + Math.cos(a) * (L + 30), p.y + Math.sin(a) * (L + 30)); c.lineTo(p.x + Math.cos(a) * 26, p.y + Math.sin(a) * 26); c.stroke();
          if (Math.random() < 0.3) part({ x: p.x + Math.cos(a) * 24, y: p.y + Math.sin(a) * 24, vx: (Math.random() - 0.5) * 100, vy: (Math.random() - 0.5) * 100, life: 0.3, size: 2, col: '#ffe0a0', add: true, k: 'dot' });
        }
      }
    }
  }
  function drawChains(c, p) {
    c.save();
    c.strokeStyle = '#c6ff5e'; c.lineWidth = 3;
    for (var k = 0; k < 4; k++) {
      var a = k * TAU / 4 + t * 0.5;
      var x1 = p.x + Math.cos(a) * (p.r + 70), y1 = p.y + Math.sin(a) * (p.r + 70);
      c.setLineDash([8, 6]); c.lineDashOffset = -t * 40;
      c.beginPath(); c.moveTo(x1, y1); c.lineTo(p.x + Math.cos(a) * (p.r + 4), p.y + Math.sin(a) * (p.r + 4)); c.stroke();
      c.setLineDash([]);
      c.fillStyle = '#3d3d4e'; c.beginPath(); c.arc(x1, y1, 6, 0, TAU); c.fill();
    }
    c.strokeStyle = 'rgba(198,255,94,0.8)'; c.lineWidth = 4;
    c.beginPath(); c.arc(p.x, p.y, p.r + 6, 0, TAU); c.stroke();
    c.restore();
  }

  function drawAlly(c, A, pal) {
    c.save(); c.translate(A.x, A.y);
    c.fillStyle = 'rgba(0,0,0,0.3)'; c.beginPath(); c.ellipse(3, 5, 16, 11, 0, 0, TAU); c.fill();
    block(c, -13, -13, 26, 26, 6, pal.dark);
    c.rotate(A.aim);
    block(c, 0, -3, 20, 6, 2, pal.trim);
    c.beginPath(); c.arc(0, 0, 8, 0, TAU); c.fillStyle = pal.main; c.fill();
    c.restore();
    c.fillStyle = '#7fe7ff'; c.fillRect(A.x - 12, A.y + 16, 24 * A.t / 10, 3);
  }

  function drawPickups(c, S) {
    for (var i = 0; i < S.pickups.length; i++) {
      var k = S.pickups[i];
      var bob = Math.sin(t * 6 + i) * 2;
      if (k.kind === 'bolt') {
        if (R.gfxHi) glow(c, k.x, k.y + bob, 12, '#ffe680', 0.35);
        c.save(); c.translate(k.x, k.y + bob); c.rotate(t * 3 + i);
        c.fillStyle = '#d9dee8'; c.beginPath();
        for (var j = 0; j < 6; j++) { var a = j * TAU / 6; c.lineTo(Math.cos(a) * 5, Math.sin(a) * 5); }
        c.fill(); c.fillStyle = '#7a8090'; c.beginPath(); c.arc(0, 0, 2, 0, TAU); c.fill();
        c.restore();
      } else {
        glow(c, k.x, k.y + bob, 20, '#6bff8a', 0.5);
        c.fillStyle = '#fff'; rr(c, k.x - 9, k.y - 9 + bob, 18, 18, 4); c.fill();
        c.fillStyle = '#2fd060'; c.fillRect(k.x - 2.5, k.y - 6 + bob, 5, 12); c.fillRect(k.x - 6, k.y - 2.5 + bob, 12, 5);
      }
    }
  }

  function drawTelegraphs(c, S) {
    for (var i = 0; i < S.fx.length; i++) {
      var f = S.fx[i], a;
      switch (f.kind) {
        case 'tele':
          a = f.t / f.T;
          c.save(); c.translate(f.x, f.y); c.rotate(f.a);
          c.fillStyle = 'rgba(255,40,40,0.12)'; c.fillRect(0, -f.w / 2, f.len, f.w);
          c.fillStyle = 'rgba(255,60,40,0.35)'; c.fillRect(0, -f.w / 2, f.len * a, f.w);
          c.strokeStyle = 'rgba(255,80,60,0.8)'; c.lineWidth = 2; c.strokeRect(0, -f.w / 2, f.len, f.w);
          c.restore();
          break;
        case 'shell':
          if (f.t < 0) break;
          a = Math.max(0, f.t / f.T);
          c.strokeStyle = 'rgba(255,60,40,0.9)'; c.lineWidth = 2.5;
          c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.stroke();
          c.fillStyle = 'rgba(255,60,40,' + (0.12 + a * 0.25) + ')';
          c.beginPath(); c.arc(f.x, f.y, f.r * a, 0, TAU); c.fill();
          // đạn pháo bay vòng cung
          var bx = f.x0 + (f.x - f.x0) * a, by = f.y0 + (f.y - f.y0) * a - Math.sin(a * Math.PI) * 160;
          c.fillStyle = '#ffb070'; c.beginPath(); c.arc(bx, by, 6, 0, TAU); c.fill();
          break;
        case 'ring':
          c.strokeStyle = f.ctrl ? 'rgba(198,255,94,0.85)' : 'rgba(255,120,60,0.85)'; c.lineWidth = f.w;
          c.globalAlpha = 1 - f.r / f.maxR * 0.6;
          c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.stroke();
          c.globalAlpha = 1;
          break;
        case 'sweepTele':
          a = f.t / f.T;
          c.fillStyle = 'rgba(255,40,40,' + (0.1 + a * 0.15) + ')';
          c.beginPath(); c.moveTo(f.x, f.y); c.arc(f.x, f.y, f.len, Math.min(f.a0, f.a1), Math.max(f.a0, f.a1)); c.closePath(); c.fill();
          c.strokeStyle = 'rgba(255,80,60,0.7)'; c.lineWidth = 2; c.stroke();
          break;
        case 'emp':
          a = f.t / f.T;
          var ex = f.x0 + (f.x - f.x0) * a, ey = f.y0 + (f.y - f.y0) * a - Math.sin(a * Math.PI) * 80;
          c.strokeStyle = 'rgba(127,191,255,0.5)'; c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.stroke(); c.setLineDash([]);
          c.fillStyle = '#9fd8ff'; c.beginPath(); c.arc(ex, ey, 6, 0, TAU); c.fill();
          break;
      }
    }
    // tia ngắm của xạ thủ laser và Chúa Tể
    for (i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.type === 'sniper' && e.st === 'aim') {
        var len = CB.rayLen(e.x, e.y, e.face, 1000, S.map.walls);
        c.strokeStyle = e.stT < 0.4 ? 'rgba(255,40,40,0.95)' : 'rgba(255,60,60,0.45)'; c.lineWidth = e.stT < 0.4 ? 3 : 1.5;
        c.beginPath(); c.moveTo(e.x, e.y); c.lineTo(e.x + Math.cos(e.face) * len, e.y + Math.sin(e.face) * len); c.stroke();
      } else if (e.key === 'overlord' && e.st === 'fwind') {
        c.save(); c.translate(e.x, e.y); c.rotate(e.lockA);
        c.fillStyle = 'rgba(255,40,40,0.18)'; c.fillRect(e.r, -14, 950, 28);
        c.strokeStyle = 'rgba(255,60,40,0.8)'; c.lineWidth = 2; c.strokeRect(e.r, -14, 950, 28);
        c.restore();
      }
    }
  }

  function drawLinks(c, S) {
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.key === 'twins' && e.link && !e.twinIdx && e.pair && !e.pair.dead) {
        c.strokeStyle = 'rgba(160,220,255,0.9)'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(e.x, e.y);
        var n = 14;
        for (var k = 1; k < n; k++) {
          var x = e.x + (e.pair.x - e.x) * k / n, y = e.y + (e.pair.y - e.y) * k / n;
          c.lineTo(x + (Math.random() - 0.5) * 18, y + (Math.random() - 0.5) * 18);
        }
        c.lineTo(e.pair.x, e.pair.y); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.5; c.stroke();
      }
    }
  }

  function drawBullets(c, S) {
    var i, b;
    for (i = 0; i < S.pb.length; i++) {
      b = S.pb[i];
      var a = Math.atan2(b.vy, b.vx);
      c.save(); c.translate(b.x, b.y); c.rotate(a);
      if (b.kind === 'missile') { c.fillStyle = '#e8e8f0'; c.fillRect(-6, -2.5, 12, 5); c.fillStyle = '#ff5a3c'; c.fillRect(4, -2.5, 3, 5); part({ x: b.x, y: b.y, vx: 0, vy: 0, life: 0.3, size: 3, col: '#c0c0c8', k: 'dot' }); }
      else if (b.kind === 'shell') { c.fillStyle = '#ffcf6a'; c.beginPath(); c.arc(0, 0, 6, 0, TAU); c.fill(); }
      else {
        var col = b.kind === 'giant' ? '#ffb020' : b.kind === 'ally' ? '#7fe7ff' : S.faction === 'hv' ? '#9ff7ff' : '#c6ff5e';
        c.fillStyle = col; rr(c, -b.r * 2, -b.r * 0.6, b.r * 4, b.r * 1.2, b.r * 0.6); c.fill();
        c.fillStyle = '#ffffff'; rr(c, -b.r, -b.r * 0.3, b.r * 2.4, b.r * 0.6, b.r * 0.3); c.fill();
      }
      c.restore();
    }
    for (i = 0; i < S.eb.length; i++) {
      b = S.eb[i];
      c.fillStyle = '#ff4d6d'; c.beginPath(); c.arc(b.x, b.y, b.r + 1.5, 0, TAU); c.fill();
      c.fillStyle = '#fff0f0'; c.beginPath(); c.arc(b.x, b.y, b.r * 0.5, 0, TAU); c.fill();
    }
  }
  function drawBulletGlow(c, S) {
    if (!R.gfxHi) return;
    var i, b;
    for (i = 0; i < S.pb.length; i += 1) { b = S.pb[i]; glow(c, b.x, b.y, b.r * 4, b.kind === 'giant' ? '#ffb020' : S.faction === 'hv' ? '#5fe8ff' : '#a8ff40', 0.5); }
    for (i = 0; i < S.eb.length; i += 1) { b = S.eb[i]; glow(c, b.x, b.y, b.r * 3.5, '#ff3050', 0.5); }
  }
  function drawBeams(c, S) {
    for (var i = 0; i < S.fx.length; i++) {
      var f = S.fx[i];
      if (f.kind === 'sweep' || f.kind === 'beam' || f.kind === 'laser') {
        if (f.a == null) continue;
        var w = f.w * (f.kind === 'laser' ? 1 - f.t / f.T : 1) * (0.85 + Math.random() * 0.3);
        c.save(); c.translate(f.x, f.y); c.rotate(f.a);
        if (R.gfxHi) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,60,40,0.35)'; c.fillRect(0, -w, f.len, w * 2); }
        c.fillStyle = f.kind === 'beam' ? '#ff5030' : '#ff3b3b'; c.fillRect(0, -w / 2, f.len, w);
        c.fillStyle = '#fff2e0'; c.fillRect(0, -w / 5, f.len, w / 2.5);
        c.restore();
        c.globalCompositeOperation = 'source-over';
      }
    }
  }

  function drawFloaters(c) {
    c.textAlign = 'center'; c.font = 'bold 18px system-ui, sans-serif';
    for (var i = 0; i < floaters.length; i++) {
      var f = floaters[i];
      c.globalAlpha = Math.min(1, f.life * 2);
      c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.strokeText(f.txt, f.x, f.y);
      c.fillStyle = f.col; c.fillText(f.txt, f.x, f.y);
    }
    c.globalAlpha = 1;
  }
  function drawEnemyBars(c, S) {
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.boss || e.hp >= e.maxHp) continue;
      var w = e.r * 2;
      c.fillStyle = 'rgba(0,0,0,0.6)'; c.fillRect(e.x - w / 2, e.y - e.r - 10, w, 4);
      c.fillStyle = e.elite ? '#ffcf3f' : '#ff5a5a'; c.fillRect(e.x - w / 2, e.y - e.r - 10, w * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  /* lớp ánh sáng: phủ tối rồi "đục" vùng sáng */
  function drawLighting(S, view, sx, sy) {
    var z = S.map.zone, L = lctx, k = 1 / 3;
    L.setTransform(1, 0, 0, 1, 0, 0);
    L.globalCompositeOperation = 'source-over';
    L.clearRect(0, 0, lightCv.width, lightCv.height);
    L.fillStyle = rgba(z.tint, z.dark);
    L.fillRect(0, 0, lightCv.width, lightCv.height);
    L.globalCompositeOperation = 'destination-out';
    var zz = cam.z * k, cyF = camCY();
    function hole(x, y, r, a) {
      var X = ((x - cam.x) * cam.z + cw / 2 + sx) * k, Y = ((y - cam.y) * cam.z + ch * cyF + sy) * k, RR = r * zz;
      if (X < -RR || Y < -RR || X > lightCv.width + RR || Y > lightCv.height + RR) return;
      if (!holeSprite) {
        holeSprite = document.createElement('canvas'); holeSprite.width = holeSprite.height = 128;
        var hx = holeSprite.getContext('2d'), hg = hx.createRadialGradient(64, 64, 0, 64, 64, 64);
        hg.addColorStop(0, 'rgba(0,0,0,1)'); hg.addColorStop(0.5, 'rgba(0,0,0,0.6)'); hg.addColorStop(1, 'rgba(0,0,0,0)');
        hx.fillStyle = hg; hx.fillRect(0, 0, 128, 128);
      }
      L.globalAlpha = Math.min(1, a);
      L.drawImage(holeSprite, X - RR, Y - RR, RR * 2, RR * 2);
      L.globalAlpha = 1;
    }
    var p = S.p;
    hole(p.x, p.y, p.giantT > 0 ? 520 : 330, 1);
    var i;
    for (i = 0; i < S.pb.length; i += 2) hole(S.pb[i].x, S.pb[i].y, 60, 0.5);
    for (i = 0; i < S.eb.length; i += 2) hole(S.eb[i].x, S.eb[i].y, 50, 0.45);
    for (i = 0; i < S.enemies.length; i++) { var e = S.enemies[i]; if (inView(e, view)) hole(e.x, e.y, e.boss ? 200 : 70, e.boss ? 0.7 : 0.35); }
    for (i = 0; i < parts.length; i += 4) { var q = parts[i]; if (q.add && q.k === 'glow') hole(q.x, q.y, 90, 0.6 * q.life / q.max); }
    var hz = S.map.hazards;
    for (i = 0; i < hz.length; i++) {
      if (hz[i].type === 'lava') hole(hz[i].x, hz[i].y, hz[i].r * 2.2, 0.85);
      else if (hz[i].type === 'elec' && CB.elecOn(S, hz[i])) hole(hz[i].x + hz[i].w / 2, hz[i].y + hz[i].h / 2, 150, 0.6);
    }
    // đèn đường / đèn căn cứ cố định
    var lamps = S.map.lamps || (S.map.lamps = makeLamps(S.map));
    for (i = 0; i < lamps.length; i++) if (lamps[i].x > view.x0 - 200 && lamps[i].x < view.x1 + 200 && lamps[i].y > view.y0 - 200 && lamps[i].y < view.y1 + 200) hole(lamps[i].x, lamps[i].y, lamps[i].r * (lamps[i].fire ? 0.92 + Math.sin(t * 13 + i) * 0.05 + Math.random() * 0.04 : 1), lamps[i].neon ? 0.55 : 0.75);
    for (i = 0; i < S.fx.length; i++) { var f = S.fx[i]; if (f.kind === 'beam' || f.kind === 'sweep') hole(f.x + Math.cos(f.a || 0) * 200, f.y + Math.sin(f.a || 0) * 200, 300, 0.6); }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(lightCv, 0, 0, cv.width, cv.height);
    // vẽ thân đèn và quầng màu
    ctx.setTransform(dpr * cam.z, 0, 0, dpr * cam.z, dpr * (cw / 2 - cam.x * cam.z + sx), dpr * (ch * cyF - cam.y * cam.z + sy));
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < lamps.length; i++) {
      var lp = lamps[i];
      if (lp.x < view.x0 - 100 || lp.x > view.x1 + 100 || lp.y < view.y0 - 100 || lp.y > view.y1 + 100) continue;
      glow(ctx, lp.x, lp.y, lp.r * (lp.neon ? 0.7 : 0.5), lp.col, (lp.neon ? 0.12 : 0.18) + Math.sin(t * 2 + i) * 0.04 + (lp.fire ? Math.random() * 0.06 : 0));
    }
    ctx.globalCompositeOperation = 'source-over';
    for (i = 0; i < lamps.length; i++) {
      lp = lamps[i];
      if (lp.neon) continue;
      if (lp.x < view.x0 - 100 || lp.x > view.x1 + 100 || lp.y < view.y0 - 100 || lp.y > view.y1 + 100) continue;
      ctx.fillStyle = '#2a2e38'; ctx.beginPath(); ctx.arc(lp.x, lp.y, 6, 0, TAU); ctx.fill();
      ctx.fillStyle = lp.col; ctx.beginPath(); ctx.arc(lp.x, lp.y, 3.5, 0, TAU); ctx.fill();
      if (lp.fire) { // ngọn lửa nhỏ
        ctx.fillStyle = '#ffb347'; ctx.beginPath(); ctx.moveTo(lp.x - 4, lp.y); ctx.quadraticCurveTo(lp.x, lp.y - 14 - Math.sin(t * 15 + i) * 3, lp.x + 4, lp.y); ctx.fill();
      }
    }
  }
  function makeLamps(m) {
    var rnd = CB.rng(m.seed + 5), out = [], col = { city: '#ffd27a', dock: '#ffe0a0', volcano: '#ff8040', moon: '#9fd8ff', fort: '#ff4040', desert: '#ffd27a' }[m.zone.key] || '#ffffff';
    for (var i = 0; i < 40 && out.length < 26; i++) {
      var x = 60 + rnd() * (m.W - 120), y = 60 + rnd() * (m.H - 120), bad = false;
      for (var j = 0; j < m.ground.length; j++) if (CB.pointInRect(x, y, m.ground[j], 20)) bad = true;
      if (!bad) out.push({ x: x, y: y, r: 200 + rnd() * 80, col: col, fire: m.zone.key === 'fort' || m.zone.key === 'volcano' });
    }
    // biển neon dưới chân toà nhà
    if (m.zone.key === 'city') for (i = 0; i < m.walls.length; i++) {
      var W = m.walls[i];
      out.push({ x: W.x + W.w / 2, y: W.y + W.h + 30, r: 150, col: ['#ff4fa3', '#4fd6ff', '#b8ff4f'][Math.floor((W.seed || 0) * 3)], neon: true });
    }
    return out;
  }
  function vignette(S) {
    var g = ctx.createRadialGradient(cw / 2, ch / 2, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.max(cw, ch) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    var p = S.p;
    if (p.hp < p.maxHp * 0.3 && S.phase !== 'win') {
      ctx.fillStyle = 'rgba(255,0,0,' + (0.12 + Math.sin(t * 6) * 0.06) + ')';
      ctx.fillRect(0, 0, cw, ch);
    }
  }

  /* ==================================================================
     NỀN MÀN HÌNH TIÊU ĐỀ / MENU (động)
     ================================================================== */
  var bgCache = null, bgW = 0, bgH = 0;
  R.menuBg = function (dt, mode) {
    t += dt;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (!bgCache || bgW !== cw || bgH !== ch) { bgCache = makeCity(); bgW = cw; bgH = ch; }
    // trời
    var g = ctx.createLinearGradient(0, 0, 0, ch);
    g.addColorStop(0, '#0a0d24'); g.addColorStop(0.55, '#2a1846'); g.addColorStop(1, '#5a2040');
    ctx.fillStyle = g; ctx.fillRect(0, 0, cw, ch);
    // sao
    var rnd = CB.rng(3);
    for (var i = 0; i < 120; i++) { ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.5 * Math.abs(Math.sin(t * (0.5 + rnd()) + i))) + ')'; ctx.fillRect(rnd() * cw, rnd() * ch * 0.6, 1.5, 1.5); }
    // trăng
    glow(ctx, cw * 0.78, ch * 0.2, Math.min(cw, ch) * 0.25, '#ffd8a0', 0.35);
    ctx.fillStyle = '#ffe9c8'; ctx.beginPath(); ctx.arc(cw * 0.78, ch * 0.2, Math.min(cw, ch) * 0.07, 0, TAU); ctx.fill();
    // thành phố 2 lớp thị sai
    var off = (t * 12) % cw;
    ctx.drawImage(bgCache.far, -off * 0.5 % cw, 0); ctx.drawImage(bgCache.far, cw - off * 0.5 % cw, 0);
    ctx.drawImage(bgCache.near, -off % cw, 0); ctx.drawImage(bgCache.near, cw - off % cw, 0);
    // robot khổng lồ bóng đen (chỉ ở màn hình tiêu đề)
    if (mode === 'title' || mode === 'faction') {
      var gs = Math.min(cw, ch) / 110;
      ctx.save(); ctx.translate(cw * 0.5, ch * 0.62 + Math.sin(t * 1.5) * 4);
      glow(ctx, 0, 0, 60 * gs, '#ffb020', 0.25);
      ctx.restore();
    }
    // sương
    ctx.fillStyle = 'rgba(255,120,160,0.08)'; ctx.fillRect(0, ch * 0.75, cw, ch * 0.25);
  };
  function makeCity() {
    function layer(col, hMin, hMax, win) {
      var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(cw)); c.height = Math.max(1, Math.ceil(ch));
      var x = c.getContext('2d'), rnd = CB.rng(win ? 9 : 4), px = 0;
      while (px < cw) {
        var w = 30 + rnd() * 70, h = ch * (hMin + rnd() * (hMax - hMin));
        x.fillStyle = col; x.fillRect(px, ch - h, w, h);
        if (win) for (var yy = ch - h + 8; yy < ch - 10; yy += 14) for (var xx = px + 5; xx < px + w - 6; xx += 10) if (rnd() < 0.3) { x.fillStyle = rnd() < 0.8 ? 'rgba(255,210,120,0.8)' : 'rgba(120,220,255,0.8)'; x.fillRect(xx, yy, 4, 6); }
        px += w + 2;
      }
      return c;
    }
    return { far: layer('#1a1030', 0.25, 0.5, false), near: layer('#0d0818', 0.12, 0.35, true) };
  }

  R.clear = function () { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height); };
  R.ctx = function () { return ctx; };
  R.time = function () { return t; };
})();
