/* =====================================================================
   GIAO DIỆN TRONG TRẬN (vẽ trên canvas): máu, vạch cam, trùm, thông báo
   ===================================================================== */
(function () {
  'use strict';
  var CB = window.CB;
  var TAU = Math.PI * 2;
  var shownOrange = 0, shownHp = 1;

  function bar(c, x, y, w, h, frac, col, bg) {
    CB.R.rr(c, x, y, w, h, h / 2); c.fillStyle = bg || 'rgba(0,0,0,0.55)'; c.fill();
    if (frac > 0) {
      CB.R.rr(c, x + 2, y + 2, Math.max(h - 4, (w - 4) * Math.min(1, frac)), h - 4, (h - 4) / 2);
      c.fillStyle = col; c.fill();
    }
    CB.R.rr(c, x, y, w, h, h / 2); c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 1.5; c.stroke();
  }
  function text(c, s, x, y, size, col, align, bold) {
    c.font = (bold === false ? '' : 'bold ') + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    c.textAlign = align || 'left'; c.textBaseline = 'middle';
    c.lineWidth = Math.max(3, size / 5); c.strokeStyle = 'rgba(0,0,0,0.75)'; c.strokeText(s, x, y);
    c.fillStyle = col || '#fff'; c.fillText(s, x, y);
  }
  CB.HUD = { text: text };

  CB.HUD.draw = function (c, S, cw, ch) {
    var p = S.p, t = CB.R.time();
    var safeT = 10, safeL = 12;
    var small = Math.min(cw, ch) < 500;
    var fs = small ? 12 : 14;

    /* --- Máu --- */
    var hpW = Math.min(280, cw * (small ? 0.42 : 0.3)), hpH = small ? 14 : 18;
    shownHp += (p.hp / p.maxHp - shownHp) * 0.2;
    var hx = safeL + 34, hy = safeT + 4;
    text(c, '❤', safeL + 14, hy + hpH / 2, small ? 16 : 20, '#ff5a6a', 'center');
    bar(c, hx, hy, hpW, hpH, shownHp, shownHp > 0.5 ? '#3ddc84' : shownHp > 0.25 ? '#ffcf3f' : '#ff4d4d');
    if (p.shield > 0) { c.globalAlpha = 0.7; bar(c, hx, hy + hpH + 2, hpW * 0.6, 6, p.shield / (60 * p.maxHp / 100), '#7fe7ff'); c.globalAlpha = 1; }
    text(c, Math.ceil(p.hp) + '/' + p.maxHp, hx + hpW / 2, hy + hpH / 2 + 0.5, fs - 1, '#fff', 'center');
    // biểu tượng Lõi Sáng còn hay đã dùng
    if (S.faction === 'hv') {
      var cx = hx + hpW + 18, cy = hy + hpH / 2;
      c.fillStyle = p.revived ? 'rgba(120,120,120,0.6)' : '#ffd166';
      c.beginPath(); c.moveTo(cx + 8, cy); c.lineTo(cx, cy - 8); c.lineTo(cx - 8, cy); c.lineTo(cx, cy + 8); c.closePath(); c.fill();
      if (!p.revived) CB.R.glow(c, cx, cy, 16, '#ffd166', 0.4 + Math.sin(t * 4) * 0.2);
    }

    /* --- Vạch cam (dọc, nạp từ dưới lên) --- */
    var bw = small ? 18 : 24, bh = Math.min(small ? 170 : 260, ch * 0.38);
    var bx = safeL + 4, by = hy + hpH + (small ? 34 : 44);
    var giant = p.giantT > 0;
    var frac = giant ? p.giantT / S.st.giantDur : Math.min(1, S.orange / S.need);
    if (S.phase === 'boss' && !giant) frac = Math.min(1, S.orange / (S.need * 0.8));
    shownOrange += (frac - shownOrange) * 0.15;
    CB.R.rr(c, bx, by, bw, bh, 8); c.fillStyle = 'rgba(0,0,0,0.55)'; c.fill();
    var fh = (bh - 6) * shownOrange;
    if (fh > 1) {
      CB.R.rr(c, bx + 3, by + 3 + (bh - 6 - fh), bw - 6, fh, 6);
      var g = c.createLinearGradient(0, by + bh, 0, by);
      if (giant) { g.addColorStop(0, '#ffcf3f'); g.addColorStop(1, '#fff3b0'); }
      else { g.addColorStop(0, '#ff6a00'); g.addColorStop(1, '#ffb347'); }
      c.fillStyle = g; c.fill();
      if (shownOrange > 0.92 || giant) CB.R.glow(c, bx + bw / 2, by + 3 + (bh - 6 - fh), 30, '#ffb020', 0.6 + Math.sin(t * 8) * 0.3);
    }
    // vạch chia
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1;
    for (var k = 1; k < 4; k++) { c.beginPath(); c.moveTo(bx + 3, by + bh * k / 4); c.lineTo(bx + bw - 3, by + bh * k / 4); c.stroke(); }
    CB.R.rr(c, bx, by, bw, bh, 8); c.strokeStyle = giant ? '#ffcf3f' : 'rgba(255,180,80,0.8)'; c.lineWidth = 2; c.stroke();
    // nhãn
    text(c, '🤖', bx + bw / 2, by - 12, small ? 14 : 18, '#fff', 'center');
    if (giant) text(c, 'KHỔNG LỒ ' + Math.ceil(p.giantT) + 's', bx + bw + 8, by + 10, fs, '#ffd166');
    else text(c, Math.floor(Math.min(1, frac) * 100) + '%', bx + bw + 6, by + 3 + (bh - 6) * (1 - shownOrange), fs - 1, '#ffb347');

    /* --- Bu-lông --- */
    text(c, '🔩 ' + Math.floor(S.stats.bolts), cw - 64, safeT + 16, fs + 2, '#ffe680', 'right');

    /* --- Kỹ năng trên máy tính: hiển thị ở nút DOM --- */

    /* --- Thanh máu trùm --- */
    if (S.phase === 'boss' || (S.phase === 'win' && S.endT < 1)) {
      var list = S.bossList, bwid = small ? Math.min(240, cw * 0.42) : Math.min(460, cw * 0.5);
      var top = safeT + (small ? 40 : 8);
      if (!small) top = safeT + 6;
      var bx2 = (cw - bwid) / 2;
      if (small) { top = 58; bx2 = cw - bwid - 12; }
      for (var i = 0; i < list.length; i++) {
        var b = list[i];
        var yy = top + i * (small ? 24 : 32);
        text(c, b.name, bx2 + bwid / 2, yy + 6, fs, '#ffdede', 'center');
        bar(c, bx2, yy + 14, bwid, small ? 8 : 10, Math.max(0, b.hp) / b.maxHp, b.st === 'stunned' ? '#ffe14a' : '#ff3b5c');
      }
    } else if (S.phase === 'fight') {
      // gợi ý mục tiêu
      if (S.t < 8 && S.idx === 0) text(c, 'Hạ địch để nạp đầy VẠCH CAM 🤖 → hoá ROBOT KHỔNG LỒ!', cw / 2, safeT + (small ? 64 : 16), fs + 1, '#ffd9a0', 'center');
    }

    /* --- Thông báo lớn --- */
    if (S.banner && S.banner.t > 0 && S.phase !== 'cine') {
      var a = Math.min(1, S.banner.t * 2, (S.banner.boss ? 3 : 2.5) - S.banner.t + 0.3);
      c.globalAlpha = Math.max(0, Math.min(1, a));
      text(c, S.banner.text, cw / 2, ch * 0.3, small ? 22 : 34, S.banner.boss ? '#ff6a6a' : '#ffffff', 'center');
      if (S.banner.plain) { /* không có dòng phụ */ } else if (!S.banner.boss) text(c, CB.ZONES[S.lv.zone].name, cw / 2, ch * 0.3 + (small ? 26 : 38), small ? 13 : 17, '#ffd9a0', 'center', false);
      else text(c, 'TRẬN CHUNG KẾT CỦA MÀN', cw / 2, ch * 0.3 + (small ? 26 : 38), small ? 13 : 17, '#ffd166', 'center');
      c.globalAlpha = 1;
    }
    if (giant && S.st.giantDur - p.giantT < 1.6) {
      var s2 = 1 + (S.st.giantDur - p.giantT) * 0.2;
      c.globalAlpha = Math.max(0, 1 - (S.st.giantDur - p.giantT) / 1.6);
      text(c, 'HOÁ KHỔNG LỒ!', cw / 2, ch * 0.45, (small ? 30 : 48) * s2, '#ffcf3f', 'center');
      c.globalAlpha = 1;
    }

    /* --- Bị giật xiềng --- */
    if (p.ctrlT > 0 && S.phase !== 'cine') {
      var pulse = 0.7 + Math.sin(t * 12) * 0.3;
      c.globalAlpha = pulse;
      text(c, '⛓ BỊ GIẬT XIỀNG! ⛓', cw / 2, ch * 0.62, small ? 20 : 28, '#c6ff5e', 'center');
      text(c, CB.input && CB.input.touchMode ? 'Chạm liên tục vào màn hình để phá xiềng!' : 'Bấm liên tục phím CÁCH để phá xiềng!', cw / 2, ch * 0.62 + (small ? 24 : 32), fs + 1, '#fff', 'center', false);
      c.globalAlpha = 1;
    }

    /* --- Cảnh truyện trước chung kết --- */
    if (S.phase === 'cine' && S.cine) {
      var lb = ch * 0.12;
      c.fillStyle = 'rgba(0,0,0,0.85)'; c.fillRect(0, 0, cw, lb); c.fillRect(0, ch - lb * 1.6, cw, lb * 1.6);
      var line = S.cine.lines[S.cine.i];
      wrap(c, line, cw / 2, ch - lb * 1.0, Math.min(cw - 40, 700), small ? 16 : 22, '#fff');
      var last = S.cine.i >= S.cine.lines.length - 1;
      if (last && S.cine.need) {
        var mf = S.cine.mash / S.cine.need;
        bar(c, cw / 2 - 150, ch - lb * 0.45, 300, 16, mf, '#c6ff5e');
        text(c, CB.input && CB.input.touchMode ? 'CHẠM LIÊN TỤC!' : 'BẤM CÁCH LIÊN TỤC!', cw / 2, ch - lb * 0.45 - 16, fs + 2, '#c6ff5e', 'center');
      } else text(c, 'Chạm hoặc bấm để tiếp…', cw / 2, ch - lb * 0.35, fs - 1, '#aaa', 'center', false);
      // tia khống chế từ Chúa Tể (Hắc Giáp)
      if (S.faction === 'hg' && !last) {
        c.globalAlpha = 0.25 + Math.sin(t * 10) * 0.1; c.fillStyle = '#9f1010'; c.fillRect(0, lb, cw, ch - lb * 2.6); c.globalAlpha = 1;
      } else if (S.faction === 'hv') {
        CB.R.glow(c, cw / 2, ch * 0.42, Math.min(cw, ch) * 0.4, '#ffd166', 0.3 + S.cine.i * 0.2);
      }
    }

    /* --- Cần điều khiển cảm ứng --- */
    if (CB.input) {
      var st = CB.input.sticks;
      drawStick(c, st.move, '#ffffff');
      drawStick(c, st.aim, '#ff9a6a');
    }

    /* --- Gợi ý phím trên máy tính --- */
    if (CB.input && !CB.input.touchMode && S.idx === 0 && S.t < 14 && S.phase === 'fight') {
      text(c, 'WASD: chạy · Chuột: ngắm + bấm để bắn · CÁCH: biến hình · Q/E: kỹ năng · F: tự bắn', cw / 2, ch - 22, fs, '#e0e6ff', 'center', false);
    }
  };

  function drawStick(c, s, col) {
    if (!s.active) return;
    c.globalAlpha = 0.35; c.strokeStyle = col; c.lineWidth = 3;
    c.beginPath(); c.arc(s.ox, s.oy, 56, 0, TAU); c.stroke();
    c.globalAlpha = 0.55; c.fillStyle = col;
    var dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy), m = Math.min(d, 56);
    var kx = d > 0 ? s.ox + dx / d * m : s.ox, ky = d > 0 ? s.oy + dy / d * m : s.oy;
    c.beginPath(); c.arc(kx, ky, 24, 0, TAU); c.fill();
    c.globalAlpha = 1;
  }
  function wrap(c, s, x, y, maxW, size, col) {
    c.font = 'bold ' + size + 'px system-ui, sans-serif';
    var words = s.split(' '), lines = [], cur = '';
    for (var i = 0; i < words.length; i++) {
      var tst = cur ? cur + ' ' + words[i] : words[i];
      if (c.measureText(tst).width > maxW && cur) { lines.push(cur); cur = words[i]; } else cur = tst;
    }
    lines.push(cur);
    for (i = 0; i < lines.length; i++) text(c, lines[i], x, y + (i - (lines.length - 1) / 2) * size * 1.3, size, col, 'center');
  }
})();
