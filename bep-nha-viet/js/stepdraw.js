/* =========================================================================
   BẾP NHÀ VIỆT – stepdraw.js
   Vẽ cảnh bếp động (nồi trên bếp, đồ trên thớt, khay…) và lớp phủ riêng
   cho từng thao tác: vạch thái, thanh canh lửa, thanh rót, núm vặn…
   ========================================================================= */
(function () {
  'use strict';
  var G = window.BNV, W = G.W, D = G.Draw, ING = G.ING, BAL = G.BAL;
  var TAU = Math.PI * 2, rr = D.rr, circ = D.circ, ell = D.ell, lg = D.lg, rg = D.rg;
  var SD = G.StepDraw = {};

  function label(c, txt, x, y, size, col, bg) {
    c.font = 'bold ' + (size || 20) + 'px "Be Vietnam Pro", system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    if (bg) { var w = c.measureText(txt).width + 22; c.fillStyle = bg; rr(c, x - w / 2, y - size * 0.8, w, size * 1.6, size * 0.8); c.fill(); }
    c.fillStyle = col || '#fff'; c.fillText(txt, x, y);
  }
  D.label = label;
  function ringProg(c, x, y, R, p, col, w) {
    c.strokeStyle = 'rgba(0,0,0,0.25)'; c.lineWidth = w || 8; circ(c, x, y, R); c.stroke();
    c.strokeStyle = col || '#ffd54a'; c.lineCap = 'round'; c.beginPath(); c.arc(x, y, R, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(0.001, p)); c.stroke(); c.lineCap = 'butt';
  }
  function arrowsCircle(c, x, y, R, t, col) {
    c.save(); c.strokeStyle = col || 'rgba(255,255,255,0.75)'; c.lineWidth = 6; c.lineCap = 'round';
    for (var i = 0; i < 2; i++) { var a0 = t * 2 + i * Math.PI; c.beginPath(); c.arc(x, y, R, a0, a0 + 1.9); c.stroke();
      var a1 = a0 + 1.9, ax = x + Math.cos(a1) * R, ay = y + Math.sin(a1) * R; c.beginPath(); c.moveTo(ax, ay); c.lineTo(ax - Math.cos(a1 - 0.9) * 18, ay - Math.sin(a1 - 0.9) * 18); c.moveTo(ax, ay); c.lineTo(ax + Math.cos(a1 + 0.6) * 18, ay + Math.sin(a1 + 0.6) * 18); c.stroke(); }
    c.restore();
  }
  D.hand = function (c, x, y, t) {
    var b = Math.sin(t * 6) * 8;
    c.save(); c.translate(x + 18, y + 24 + b); c.rotate(-0.5);
    c.fillStyle = 'rgba(0,0,0,0.2)'; ell(c, 6, 8, 26, 30); c.fill();
    c.fillStyle = '#ffd9b8'; c.strokeStyle = '#6a3e1e'; c.lineWidth = 3;
    rr(c, -8, -40, 16, 44, 8); c.fill(); c.stroke();
    rr(c, -20, -6, 40, 40, 14); c.fill(); c.stroke();
    c.restore();
    c.strokeStyle = 'rgba(255,255,255,' + (0.5 + 0.5 * Math.sin(t * 6)) + ')'; c.lineWidth = 4; circ(c, x, y, 22 + (t * 40 % 20)); c.stroke();
  };
  function knife(c, x, y, s, rot, cleaver) {
    c.save(); c.translate(x, y); c.rotate(rot || 0); c.scale(s, s);
    c.fillStyle = 'rgba(0,0,0,0.18)'; rr(c, -8, 10, 36, 200, 8); c.fill();
    c.fillStyle = lg(c, -20, 0, 24, 0, [[0, '#9aa3aa'], [0.5, '#f4f7f9'], [1, '#aab3ba']]);
    if (cleaver) rr(c, -34, -10, 68, 150, 8); else { c.beginPath(); c.moveTo(-14, -10); c.lineTo(18, -10); c.lineTo(18, 150); c.quadraticCurveTo(0, 170, -14, 160); c.closePath(); }
    c.fill(); c.strokeStyle = 'rgba(80,90,100,0.6)'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#5a3418'; rr(c, cleaver ? -14 : -10, -90, cleaver ? 28 : 22, 84, 8); c.fill();
    c.fillStyle = '#d9c090'; circ(c, 0, -70, 3); c.fill(); circ(c, 0, -30, 3); c.fill();
    c.restore();
  }

  /* ---------- CẢNH BẾP ĐỘNG ---------- */
  D.scene = function (c, S, t) {
    var st = S && S.st, r = S && S.r, type = st && !S.finished ? st.type : '';
    // núm vặn và lửa
    for (var i = 0; i < 2; i++) {
      var v = S ? S.v[i] : null, heat = v ? v.heat : 0, k = W.knobs[i];
      if (type === 'stove' && st.burner === i && r.phase !== 'place') heat = r.lvl;
      D.flame(c, W.burners[i], heat, t + i, v ? G.VESSEL[v.kind].r : 96);
      var a = -Math.PI / 2 + heat * 0.9 - 1.35;
      c.fillStyle = rg(c, k.x, k.y, 2, 30, [[0, '#f0f3f5'], [1, '#8a939a']], -8, -8); circ(c, k.x, k.y, 30); c.fill();
      c.strokeStyle = '#2a2d31'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(k.x, k.y); c.lineTo(k.x + Math.cos(a) * 24, k.y + Math.sin(a) * 24); c.stroke(); c.lineCap = 'butt';
      if (heat) { c.fillStyle = ['', '#4fc3f7', '#ffb74d', '#ff5722'][heat]; circ(c, k.x + 36, k.y - 30, 6); c.fill(); }
    }
    if (!S) { knife(c, W.board.x + 150, W.board.y + 40, 0.6, -1.35, false); D.clock(c, 0, t); return; }
    // nồi/chảo
    for (i = 0; i < 2; i++) {
      if (type === 'stove' && st.burner === i && r.phase === 'place') continue;
      var rot = (type === 'stir' && st.burner === i) ? r.rot * 0.35 : 0;
      if (type === 'simmer' && st.burner === i && r.cur && r.cur.k === 'stir') rot = r.cur.ang * 0.3;
      c.save(); if (type === 'stove' && st.burner === i && r.drop > 0) { c.translate(W.burners[i].x, W.burners[i].y); c.scale(1 + r.drop * 0.12, 1 + r.drop * 0.12); c.translate(-W.burners[i].x, -W.burners[i].y); }
      D.vessel(c, S, i, t, rot); c.restore();
    }
    var bowlRot = (type === 'mix' && st.into === 'bowl') || (type === 'marinate' && r.phase !== 'add') ? (r.ang || 0) * 0.35 : 0;
    D.bowlArea(c, S, t, bowlRot);
    D.plateArea(c, S, t);
    // khay sơ chế: bỏ qua các món đang được cầm
    var hold = {}; if (type === 'add') r.chips.forEach(function (ch) { if (!ch.done) hold[ch.id] = 1; });
    var saved = {}; Object.keys(hold).forEach(function (id) { saved[id] = S.items[id].loc; S.items[id].loc = 'hand'; });
    D.trayArea(c, S, t);
    Object.keys(saved).forEach(function (id) { S.items[id].loc = saved[id]; });
    // đồ trên bồn rửa / thớt (khi bước hiện tại không tự vẽ)
    Object.keys(S.items).forEach(function (id) {
      var it = S.items[id];
      if (it.loc === 'sink' && type !== 'wash') D.ing(c, id, W.sink.x, W.sink.y, 0.85, { wet: true });
      if (it.loc === 'board' && ['peel', 'slice', 'mince', 'smash'].indexOf(type) < 0) D.ing(c, id, W.board.x, W.board.y, 1, { peeled: it.state === 'peeled' });
    });
    D.clock(c, G.Engine.clockNow(S), t);
    // dao nằm trên thớt khi thớt trống
    var busy = ['peel', 'slice', 'mince', 'smash', 'roll'].indexOf(type) >= 0 || Object.keys(S.items).some(function (id) { return S.items[id].loc === 'board'; });
    if (!busy) knife(c, W.board.x + 150, W.board.y + 40, 0.6, -1.35, false);
  };

  /* ---------- LỚP PHỦ TỪNG THAO TÁC ---------- */
  SD.wash = function (c, S, r, t) {
    var it = S.items[S.st.ing], x = W.sink.x, y = W.sink.y;
    // dòng nước chảy
    c.fillStyle = lg(c, 246, 0, 266, 0, [[0, 'rgba(180,225,255,0.5)'], [0.5, 'rgba(230,248,255,0.9)'], [1, 'rgba(180,225,255,0.5)']]); c.fillRect(248, 360, 16, y - 360);
    c.fillStyle = 'rgba(210,240,255,0.55)'; ell(c, 256, y - 4, 60 + Math.sin(t * 20) * 6, 16); c.fill();
    c.save(); var sh = r.last ? Math.sin(t * 40) * 4 : 0; c.translate(sh, 0);
    D.ing(c, S.st.ing, x, y, 0.85, { wet: true, peeled: it.state === 'peeled' });
    c.restore();
    // vết bẩn mờ dần
    var R = D.rnd(D.hash(S.st.ing) + 5); c.fillStyle = 'rgba(110,85,50,' + (0.55 * (1 - r.prog)) + ')';
    for (var i = 0; i < 9; i++) { ell(c, x - 110 + R() * 220, y - 40 + R() * 80, 8 + R() * 14, 5 + R() * 8, R() * 3); c.fill(); }
    // bọt xà phòng
    c.fillStyle = 'rgba(255,255,255,0.8)';
    for (i = 0; i < Math.floor(r.prog * 14); i++) { circ(c, x - 120 + ((i * 53) % 240), y - 50 + ((i * 37) % 100) + Math.sin(t * 3 + i) * 3, 6 + (i % 3) * 3); c.fill(); }
    if (!r.salt) { D.drawJar(c, W.saltJar.x, W.saltJar.y, '#fff', 1.1, 'Muối'); c.strokeStyle = 'rgba(255,214,74,' + (0.6 + 0.4 * Math.sin(t * 6)) + ')'; c.lineWidth = 5; circ(c, W.saltJar.x, W.saltJar.y, 56); c.stroke(); }
    ringProg(c, x, y, 175, r.prog, '#4fc3f7', 10);
  };
  SD.wait = function (c, S, r, t) {
    var f = G.Engine.focus(S), x = f[0] + f[2] / 2, y = f[1] + f[3] / 2;
    if (S.st.ing) { c.fillStyle = 'rgba(190,230,255,0.35)'; circ(c, W.bowl.x, W.bowl.y, W.bowl.r * 0.78); c.fill(); }
    var R = 64; c.fillStyle = 'rgba(255,253,244,0.95)'; circ(c, x, y - 10, R); c.fill(); c.strokeStyle = '#6a3e1e'; c.lineWidth = 6; circ(c, x, y - 10, R); c.stroke();
    ringProg(c, x, y - 10, R - 12, r.prog, '#ff9800', 10);
    var a = r.prog * TAU * Math.max(1, S.st.real / 3600) - Math.PI / 2; c.strokeStyle = '#2a1a0a'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y - 10); c.lineTo(x + Math.cos(a) * (R - 24), y - 10 + Math.sin(a) * (R - 24)); c.stroke(); c.lineCap = 'butt';
    label(c, G.fmtPhut(Math.round(S.st.real * r.prog / 60)) + ' / ' + G.fmtPhut(Math.round(S.st.real / 60)), x, y + R + 14, 20, '#fff', 'rgba(60,35,15,0.8)');
  };
  SD.peel = function (c, S, r, t) {
    var id = S.st.ing, x = W.board.x, y = W.board.y;
    D.ing(c, id, x, y, 1, { peeled: true });
    c.save(); c.globalAlpha = 1 - r.prog; D.ing(c, id, x, y, 1, { noShadow: true }); c.restore();
    var sx = x - 180 + ((t * 300) % 360); c.save(); c.globalAlpha = 0.6; knife(c, sx, y - 20, 0.5, Math.PI / 2 + 0.2); c.restore();
    label(c, '⟷', x, y + 125, 34, 'rgba(255,255,255,0.85)');
  };
  SD.slice = function (c, S, r, t) {
    var id = S.st.ing, x = W.board.x, y = W.board.y, it = S.items[id];
    var peeled = it.state === 'peeled' || it.state === 'minced';
    // vẽ theo từng đoạn giữa các vạch đã cắt (tách nhẹ ra)
    var cuts = r.g.filter(function (g) { return g.cut; }).map(function (g) { return g.cx; }).sort(function (a, b) { return a - b; });
    var edges = [x - 260].concat(cuts, [x + 260]);
    for (var i = 0; i < edges.length - 1; i++) {
      c.save(); c.beginPath(); c.rect(edges[i] + 1.5, y - 200, edges[i + 1] - edges[i] - 3, 400); c.clip();
      c.translate((i - (edges.length - 2) / 2) * 7, 0);
      D.ing(c, id, x, y, 1, { peeled: peeled, noShadow: i > 0 }); c.restore();
    }
    // vạch hướng dẫn
    r.g.forEach(function (g, gi) {
      if (g.cut) { c.strokeStyle = g.q > 0.8 ? '#7CFC8A' : g.q > 0.5 ? '#ffd54a' : '#ff6b5b'; c.lineWidth = 3; c.beginPath(); c.moveTo(g.cx, y - 95); c.lineTo(g.cx, y - 80); c.stroke(); return; }
      if (S.D.hideGuide && !S.hintOn) { c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = 3; c.beginPath(); c.moveTo(g.x, y - 128); c.lineTo(g.x, y - 112); c.stroke(); return; }
      c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 3; c.setLineDash([10, 8]); c.beginPath(); c.moveTo(g.x, y - 110); c.lineTo(g.x, y + 110); c.stroke(); c.setLineDash([]);
    });
    knife(c, r.kx, y - 190 + (r.p0 ? 60 : Math.sin(t * 3) * 6), 0.75, 0, r.chop);
  };
  SD.mince = function (c, S, r, t) {
    var id = S.st.ing, x = W.board.x, y = W.board.y, p = r.prog;
    if (p < 0.25) D.ing(c, id, x, y, 1 - p, { peeled: true });
    var n = Math.floor(8 + p * 60), R = D.rnd(D.hash(id));
    for (var i = 0; i < n; i++) { var a = R() * TAU, rr_ = Math.sqrt(R()) * (110 - p * 30); D.piece(c, id, x + Math.cos(a) * rr_ * 1.5, y + Math.sin(a) * rr_ * 0.6, 1.2 - p * 0.75, R() * TAU, 0, p > 0.5 ? 'minced' : 'sliced'); }
    var up = r.c % 2 ? 1 : 0;
    knife(c, x + 40 + Math.sin(r.c) * 60, y - 180 + up * 50, 0.8, 0.1, true);
    c.fillStyle = 'rgba(0,0,0,0.35)'; rr(c, x - 150, y + 122, 300, 16, 8); c.fill();
    c.fillStyle = '#ffd54a'; rr(c, x - 150, y + 122, 300 * p, 16, 8); c.fill();
  };
  SD.smash = function (c, S, r, t) {
    var st = S.st, p = st.crack ? G.locPos(st.into) : W.board;
    if (!st.crack) { c.save(); c.translate(p.x, p.y); var sq = 1 - Math.min(0.35, r.k / r.n * 0.35); c.scale(1 + (1 - sq) * 0.5, sq); D.ing(c, st.ing, 0, 0, 1, { peeled: true }); c.restore(); knife(c, p.x - 40, p.y - 60, 0.9, Math.PI / 2 - 0.1, true); }
    else { D.ing(c, 'trung', p.x + 40, p.y - 150, 0.5, {}); }
    // thước lực
    var bx = p.x + (st.crack ? 180 : 250), by = p.y - 120, bh = 240;
    if (bx > 1560) bx = p.x - 200;
    c.fillStyle = 'rgba(30,20,10,0.75)'; rr(c, bx - 20, by - 10, 40, bh + 20, 14); c.fill();
    c.fillStyle = lg(c, 0, by, 0, by + bh, [[0, '#e53935'], [0.5, '#ffb300'], [1, '#43a047']]); rr(c, bx - 12, by, 24, bh, 8); c.fill();
    var zc = by + bh * (1 - BAL.smash.center), zh = r.half * bh;
    c.fillStyle = 'rgba(80,255,120,0.55)'; c.fillRect(bx - 14, zc - zh, 28, zh * 2); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(bx - 14, zc - zh, 28, zh * 2);
    var my = by + bh * (1 - r.m); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(bx - 30, my); c.lineTo(bx - 14, my - 9); c.lineTo(bx - 14, my + 9); c.fill();
    c.fillRect(bx - 16, my - 2, 32, 4);
    label(c, r.k + '/' + r.n, bx, by + bh + 30, 20, '#fff', 'rgba(60,35,15,0.8)');
  };
  SD.marinate = function (c, S, r, t) {
    var B = W.bowl;
    if (r.phase === 'add') r.jars.forEach(function (j) {
      var g = ING[j.id], sh = j.shake > 0 ? Math.sin(t * 60) * 6 : 0;
      c.save(); c.translate(sh, 0); c.globalAlpha = j.used ? 0.35 : 1;
      if (g.k === 'solid') D.chip(c, S, j.id, j.x, j.y, t, 0); else if (g.jar === 'bottle') D.drawBottle(c, j.x, j.y - 6, g.c, 0.85); else D.drawJar(c, j.x, j.y, g.c, 0.95);
      c.restore();
      label(c, g.n, j.x, j.y + 52, 15, '#fff', j.used ? 'rgba(60,130,60,0.85)' : 'rgba(60,35,15,0.82)');
      if (j.used) label(c, '✔', j.x + 30, j.y - 34, 22, '#7CFC8A');
    });
    if (r.phase === 'rub') { arrowsCircle(c, B.x, B.y, B.r * 0.55, t, 'rgba(255,255,255,0.85)'); ringProg(c, B.x, B.y, B.r + 14, Math.min(1, r.ang / (BAL.mix.rot * TAU)), '#ffd54a', 8); }
    if (r.phase === 'wait') { ringProg(c, B.x, B.y, B.r + 14, r.w / r.wdur, '#ff9800', 8); label(c, 'Ướp ' + G.fmtPhut(Math.round(S.st.wait * r.w / r.wdur / 60)) + ' / ' + G.fmtPhut(Math.round(S.st.wait / 60)), B.x, B.y - B.r - 34, 20, '#fff', 'rgba(60,35,15,0.8)'); }
  };
  SD.pour = function (c, S, r, t) {
    var st = S.st, it = st.items[Math.min(r.i, st.items.length - 1)], g = ING[it.ing], p = G.locPos(st.into);
    var side = p.x > 1300 ? -1 : 1, jx = p.x + side * 70, jy = p.y - 150, tilt = r.on ? (0.9 + r.f * 0.6) * side : 0.2 * side;
    c.save(); c.translate(jx, jy); c.rotate(tilt);
    if (g.jar === 'bottle') D.drawBottle(c, 0, 0, g.c, 1); else if (g.jar === 'jug') { c.fillStyle = 'rgba(220,240,250,0.9)'; rr(c, -34, -40, 68, 90, 12); c.fill(); c.fillStyle = g.c; rr(c, -30, -5, 60, 50, 10); c.fill(); c.strokeStyle = '#9ab'; c.lineWidth = 6; c.beginPath(); c.arc(38, 5, 20, -1.4, 1.4); c.stroke(); }
    else if (g.k === 'solid') D.chip(c, S, it.ing, 0, 0, t, 0); else D.drawJar(c, 0, 0, g.c, 1.1);
    c.restore();
    if (r.on) { // dòng chảy
      c.strokeStyle = g.k === 'powder' ? 'rgba(255,255,255,0.0)' : g.c; c.lineWidth = 7 + r.f * 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(jx - side * 30, jy - 10); c.quadraticCurveTo(jx - side * 40, jy + 60, p.x + side * 10, p.y - 10); c.stroke(); c.lineCap = 'butt';
      if (g.k === 'powder') { c.fillStyle = g.c === '#ffffff' ? '#f0f0f0' : g.c; for (var i = 0; i < 14; i++) { circ(c, jx - side * 30 + (Math.random() - 0.5) * 20, jy + (i / 14) * (p.y - jy), 2.5); c.fill(); } }
    }
    // thanh đo lượng
    var bx = p.x + (side > 0 ? -175 : 175), by = p.y - 120, bh = 240;
    if (st.into === 'plate' || st.into === 'bowl') bx = p.x + (p.x < 500 ? 200 : -195);
    c.fillStyle = 'rgba(30,20,10,0.78)'; rr(c, bx - 24, by - 12, 48, bh + 24, 14); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.12)'; rr(c, bx - 14, by, 28, bh, 8); c.fill();
    var zc = by + bh * (1 - r.c), zh = r.half * bh;
    c.fillStyle = 'rgba(80,255,120,0.55)'; c.fillRect(bx - 16, zc - zh, 32, zh * 2); c.strokeStyle = '#fff'; c.lineWidth = 2; c.strokeRect(bx - 16, zc - zh, 32, zh * 2);
    c.fillStyle = g.k === 'powder' ? '#fafafa' : g.c; rr(c, bx - 12, by + bh * (1 - r.f), 24, bh * r.f, 6); c.fill();
    c.fillStyle = '#fff'; c.fillRect(bx - 20, by + bh * (1 - r.f) - 2, 40, 4);
    label(c, it.amt + ' ' + g.n, p.x, p.y + (st.into === 'plate' || st.into === 'bowl' ? -150 : 150), 19, '#fff', 'rgba(60,35,15,0.85)');
    label(c, (Math.min(r.i + 1, st.items.length)) + '/' + st.items.length, bx, by + bh + 32, 17, '#fff', 'rgba(60,35,15,0.8)');
  };
  SD.stove = function (c, S, r, t) {
    var st = S.st, b = W.burners[st.burner];
    if (r.phase === 'place') {
      var fake = { v: [null, null], items: S.items }; fake.v[st.burner] = { kind: st.vessel, heat: 0, contents: [], liquid: 0, oil: 0 };
      c.save(); c.translate(0, -34 + Math.sin(t * 4) * 8); c.globalAlpha = 0.9; D.vessel(c, fake, st.burner, t, 0); c.restore();
      label(c, '⬇', b.x, b.y + 150, 40, 'rgba(255,255,255,0.9)');
    } else if (r.phase === 'knob') {
      var k = W.knobs[st.burner]; c.strokeStyle = 'rgba(255,214,74,' + (0.6 + 0.4 * Math.sin(t * 7)) + ')'; c.lineWidth = 6; circ(c, k.x, k.y, 46); c.stroke();
      label(c, 'Cần: ' + G.HEAT[st.heat].toUpperCase(), k.x, k.y - 72, 18, '#fff', 'rgba(60,35,15,0.85)');
    }
  };
  function fryBar(c, S, r, x, y) {
    var w = 300, h = 22, bx = x - w / 2, max = BAL.fry.burn;
    c.fillStyle = 'rgba(30,20,10,0.8)'; rr(c, bx - 10, y - 14, w + 20, h + 28, 14); c.fill();
    var ing = ING[S.st.ing] || { c: '#eee' };
    c.fillStyle = lg(c, bx, 0, bx + w, 0, [[0, D.cookCol(ing.c, 0)], [0.6 / max, D.cookCol(ing.c, 0.6)], [1 / max, D.cookCol(ing.c, 1)], [1.3 / max, D.cookCol(ing.c, 1.3)], [1, '#140a04']]);
    rr(c, bx, y, w, h, 8); c.fill();
    if (!S.D.hideWin || S.hintOn) { var z0 = bx + w * (1 - r.half) / max, z1 = bx + w * (1 + r.half) / max; c.strokeStyle = '#7CFC8A'; c.lineWidth = 4; c.strokeRect(z0, y - 4, z1 - z0, h + 8); }
    var nx = bx + w * Math.min(r.c, max) / max; c.fillStyle = '#fff'; c.beginPath(); c.moveTo(nx, y - 2); c.lineTo(nx - 9, y - 14); c.lineTo(nx + 9, y - 14); c.fill(); c.fillRect(nx - 2, y, 4, h);
  }
  SD.fry = function (c, S, r, t) {
    var st = S.st, b = W.burners[st.burner];
    if (r.flipT > 0) { var f = r.flipT / 0.45; c.save(); c.translate(b.x, b.y - Math.sin(f * Math.PI) * 60); c.scale(1, Math.cos(f * Math.PI)); c.fillStyle = 'rgba(255,210,120,0.4)'; circ(c, 0, 0, 60); c.fill(); c.restore(); }
    // màu thức ăn đổi theo độ chín mặt đang chiên
    var it = S.items[st.ing]; if (it) { var keep = it.cook; it.cook = r.side < r.sides ? r.c : keep; c.save(); c.globalAlpha = 0.92; D.pile(c, S, st.ing, b.x, b.y, G.VESSEL[S.v[st.burner].kind].r * 0.7, 2, t, {}); c.restore(); it.cook = keep; }
    fryBar(c, S, r, b.x, b.y - 190);
    if (r.sides > 1) label(c, 'Mặt ' + Math.min(r.side + 1, r.sides) + '/' + r.sides, b.x, b.y - 232, 17, '#fff', 'rgba(60,35,15,0.85)');
  };
  SD.stir = function (c, S, r, t) {
    var b = W.burners[S.st.burner], R = G.VESSEL[S.v[S.st.burner].kind].r;
    var col = r.sc > BAL.stir.warn ? '#ff5722' : r.sc > 0.45 ? '#ffb300' : '#66bb6a';
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 12; c.beginPath(); c.arc(b.x, b.y, R + 22, Math.PI * 0.8, Math.PI * 2.2); c.stroke();
    c.strokeStyle = col; c.lineWidth = 10; c.lineCap = 'round'; c.beginPath(); c.arc(b.x, b.y, R + 22, Math.PI * 0.8, Math.PI * 0.8 + Math.PI * 1.4 * Math.min(1, r.sc)); c.stroke(); c.lineCap = 'butt';
    label(c, '🔥 Độ nóng đáy chảo', b.x, b.y - R - 50, 16, '#fff', 'rgba(60,35,15,0.75)');
    arrowsCircle(c, b.x, b.y, R * 0.5, t * (r.la ? 2 : 1), 'rgba(255,255,255,' + (r.la ? 0.35 : 0.75) + ')');
    // xẻng đảo
    var a = r.rot * 1.2; c.save(); c.translate(b.x + Math.cos(a) * R * 0.45, b.y + Math.sin(a) * R * 0.45); c.rotate(a + 1.2);
    c.fillStyle = '#8a5a2a'; rr(c, -6, -150, 12, 130, 6); c.fill(); c.fillStyle = '#c99a5a'; rr(c, -24, -24, 48, 40, 10); c.fill(); c.restore();
    ringProg(c, b.x, b.y, R + 40, r.prog, '#4fc3f7', 6);
  };
  SD.simmer = function (c, S, r, t) {
    var st = S.st, b = W.burners[st.burner], v = S.v[st.burner], R = v ? G.VESSEL[v.kind].r : 110, e = r.cur;
    // đồng hồ tua nhanh
    var cx = b.x + (st.burner ? -R - 10 : R + 10), cy = b.y - R - 20;
    c.fillStyle = 'rgba(255,253,244,0.95)'; circ(c, cx, cy, 34); c.fill(); c.strokeStyle = '#6a3e1e'; c.lineWidth = 4; circ(c, cx, cy, 34); c.stroke();
    ringProg(c, cx, cy, 26, r.prog, '#ff9800', 7);
    label(c, G.fmtPhut(Math.round(st.real * r.prog / 60)), cx, cy + 52, 16, '#fff', 'rgba(60,35,15,0.8)');
    if (S.ff && !e) label(c, '⏩ x' + BAL.ffMul, b.x, b.y + R + 30, 20, '#ffd54a', 'rgba(60,35,15,0.8)');
    if (!e) return;
    var p = e.tl / e.t0;
    if (e.k === 'foam') e.blobs.forEach(function (bl) { if (!bl.on) return; c.fillStyle = 'rgba(250,245,225,0.95)'; for (var i = 0; i < 5; i++) { circ(c, bl.x + Math.cos(i * 1.3) * 12, bl.y + Math.sin(i * 1.3) * 9, 13 + Math.sin(t * 5 + i) * 2); c.fill(); } c.strokeStyle = 'rgba(200,170,120,0.6)'; c.lineWidth = 2; circ(c, bl.x, bl.y, 24); c.stroke(); });
    if (e.k === 'boil') { c.fillStyle = 'rgba(255,255,255,0.75)'; for (var i = 0; i < 18; i++) { var a = i / 18 * TAU + t; circ(c, b.x + Math.cos(a) * R * (0.95 + 0.08 * Math.sin(t * 8 + i)), b.y + Math.sin(a) * R * (0.95 + 0.08 * Math.sin(t * 8 + i)), 14); c.fill(); }
      var k = W.knobs[st.burner]; c.strokeStyle = 'rgba(255,80,60,' + (0.5 + 0.5 * Math.sin(t * 10)) + ')'; c.lineWidth = 7; circ(c, k.x, k.y, 48); c.stroke(); }
    if (e.k === 'dry') { var j = W.jug[st.burner]; c.fillStyle = 'rgba(220,240,250,0.95)'; rr(c, j.x - 34, j.y - 44, 68, 88, 12); c.fill(); c.fillStyle = '#bfe3f2'; rr(c, j.x - 30, j.y - 8, 60, 48, 10); c.fill(); c.strokeStyle = 'rgba(255,214,74,' + (0.6 + 0.4 * Math.sin(t * 7)) + ')'; c.lineWidth = 5; circ(c, j.x, j.y, 60); c.stroke(); label(c, '💧', j.x, j.y - 64, 28); }
    if (e.k === 'stir') { arrowsCircle(c, b.x, b.y, R * 0.5, t, 'rgba(255,255,255,0.85)'); ringProg(c, b.x, b.y, R * 0.75, Math.min(1, e.ang / (Math.PI * 3)), '#ffd54a', 7); }
    if (e.k === 'flip') label(c, '🔄', b.x, b.y, 60);
    ringProg(c, b.x, b.y, R + 26, p, p > 0.4 ? '#ffd54a' : '#ff5722', 9);
  };
  SD.add = function (c, S, r, t) {
    var tp = G.locPos(S.st.into);
    c.strokeStyle = 'rgba(255,214,74,' + (0.45 + 0.35 * Math.sin(t * 5)) + ')'; c.lineWidth = 6; c.setLineDash([14, 10]); circ(c, tp.x, tp.y, 140); c.stroke(); c.setLineDash([]);
    r.chips.forEach(function (ch, i) {
      if (ch.done) return;
      var lift = r.drag === ch ? 1 : 0;
      D.chip(c, S, ch.id, ch.x, ch.y - lift * 8, t, lift);
      if (!lift) label(c, ING[ch.id].n, ch.hx, ch.hy + 56, 14, '#fff', 'rgba(60,35,15,0.82)');
      if (S.D.strict && S.st.ings.length > 1 && !lift) { var ord = r.chips.filter(function (x) { return !x.done; }).indexOf(ch); if (ord === 0) label(c, '1', ch.hx + 36, ch.hy - 36, 16, '#fff', 'rgba(230,80,40,0.9)'); }
    });
  };
  SD.mix = function (c, S, r, t) { var p = G.locPos(S.st.into), R = S.st.into === 'plate' ? W.plate.r : W.bowl.r; arrowsCircle(c, p.x, p.y, R * 0.55, t, 'rgba(255,255,255,0.85)'); ringProg(c, p.x, p.y, R + 14, r.prog, '#ffd54a', 8);
    var a = r.ang * 1.4; c.save(); c.translate(p.x + Math.cos(a) * R * 0.4, p.y + Math.sin(a) * R * 0.4); c.rotate(a); c.strokeStyle = '#c99a5a'; c.lineWidth = 8; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -140); c.stroke(); c.lineCap = 'butt'; c.restore(); };
  SD.transfer = function (c, S, r, t) {
    var a = G.locPos(S.st.from), b = G.locPos(S.st.to);
    c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 6; c.setLineDash([16, 12]); c.lineDashOffset = -t * 60;
    c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo((a.x + b.x) / 2, Math.min(a.y, b.y) - 160, b.x, b.y); c.stroke(); c.setLineDash([]); c.lineDashOffset = 0;
    c.strokeStyle = 'rgba(255,214,74,0.8)'; c.lineWidth = 5; circ(c, b.x, b.y, 135); c.stroke();
    function ladle(x, y) { c.fillStyle = '#c0c8ce'; circ(c, x, y, 28); c.fill(); c.fillStyle = 'rgba(230,200,140,0.9)'; circ(c, x, y, 20); c.fill(); c.strokeStyle = '#8a939a'; c.lineWidth = 7; c.beginPath(); c.moveTo(x + 20, y - 20); c.lineTo(x + 90, y - 110); c.stroke(); }
    if (r.drag) ladle(r.drag.x, r.drag.y);
    r.fly.forEach(function (f) { var x = a.x + (b.x - a.x) * f.t, y = a.y + (b.y - a.y) * f.t - Math.sin(f.t * Math.PI) * 160; ladle(x, y); });
    label(c, r.k + '/' + r.n, b.x, b.y + 150, 18, '#fff', 'rgba(60,35,15,0.8)');
  };
  SD.garnish = function (c, S, r, t) {
    r.spots.forEach(function (s) { if (!s.on) return; c.strokeStyle = 'rgba(255,255,255,' + (0.55 + 0.35 * Math.sin(t * 5 + s.x)) + ')'; c.lineWidth = 4; c.setLineDash([6, 6]); circ(c, s.x, s.y, 22); c.stroke(); c.setLineDash([]); });
    var g = ING[S.st.ings[r.ii % S.st.ings.length]]; label(c, 'Đang rắc: ' + g.n, W.plate.x, W.plate.y - W.plate.r - 30, 18, '#fff', 'rgba(60,35,15,0.82)');
  };
  SD.roll = function (c, S, r, t) {
    var x = W.board.x, y = W.board.y, st = S.st, g = ING[st.result];
    var sheet = st.result === 'chagio' ? 'vonem' : 'banhtrang';
    var stg = r.s / r.seq.length;
    c.save(); c.translate(x, y);
    if (stg < 0.99) {
      c.save(); c.scale(1.15, 1 - stg * 0.55); D.ing(c, sheet, 0, 0, 1, { noShadow: true }); c.restore();
      c.fillStyle = g.c2; rr(c, -90, 10 - stg * 30, 180, 40, 18); c.fill(); c.fillStyle = 'rgba(80,160,70,0.6)'; rr(c, -80, 0 - stg * 30, 160, 14, 7); c.fill();
    }
    c.restore();
    for (var k = 0; k < r.k; k++) D.piece(c, st.result, x - 160 + k * 66, y + 120, 1.4, 0, 0, 'rolled');
    if (H_show(S, r)) { var d = r.seq[r.s], ang = { up: -Math.PI / 2, down: Math.PI / 2, left: Math.PI, right: 0 }[d], bob = Math.sin(t * 6) * 14;
      c.save(); c.translate(x + Math.cos(ang) * bob, y - 20 + Math.sin(ang) * bob); c.rotate(ang); c.fillStyle = 'rgba(255,214,74,0.95)'; c.strokeStyle = '#6a3e1e'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(-60, -16); c.lineTo(20, -16); c.lineTo(20, -40); c.lineTo(70, 0); c.lineTo(20, 40); c.lineTo(20, 16); c.lineTo(-60, 16); c.closePath(); c.fill(); c.stroke(); c.restore(); }
    else label(c, '?', x, y - 20, 70, 'rgba(255,255,255,0.9)');
    // các bước gấp
    r.seq.forEach(function (d, i) { label(c, i < r.s ? '✔' : (H_show(S, r) ? G.DIRN[d] : '•'), x - (r.seq.length - 1) * 26 + i * 52, y - 150, 24, '#fff', i < r.s ? 'rgba(60,130,60,0.85)' : 'rgba(60,35,15,0.8)'); });
  };
  function H_show(S, r) { return G.STEPS.roll.showArrow(S, r); }
})();
