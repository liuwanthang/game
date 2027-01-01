/* =========================================================================
   BẾP NHÀ VIỆT – steps.js
   LOGIC các thao tác nấu ăn + bộ máy chạy món (Engine).
   File này KHÔNG vẽ gì (không dùng canvas/DOM) nên chạy được cả trong node
   để kiểm thử tự động. Phần vẽ nằm trong stepdraw.js / draw.js.
   ========================================================================= */
(function () {
  'use strict';
  var G = (typeof window !== 'undefined' ? window : globalThis).BNV;
  var BAL = G.BAL;

  /* ---------- 1. HÌNH HỌC CĂN BẾP (toạ độ thế giới 1600 × 1000) ---------- */
  var W = G.W = {
    w: 1600, h: 1000,
    sink: { x: 255, y: 470 }, faucet: { x: 255, y: 300 }, saltJar: { x: 430, y: 330 },
    board: { x: 712, y: 482, w: 430, h: 300 },
    burners: [{ x: 1112, y: 472 }, { x: 1424, y: 472 }],
    knobs: [{ x: 1112, y: 688 }, { x: 1424, y: 688 }],
    bowl: { x: 300, y: 848, r: 112 },
    plate: { x: 812, y: 848, r: 118 },
    tray: { x: 1330, y: 866, w: 480, h: 230 },
    jug: [{ x: 1250, y: 330 }, { x: 1290, y: 330 }]
  };
  W.slot = function (i) { return { x: 1150 + (i % 4) * 120, y: 812 + Math.floor(i / 4) * 108 }; };
  var F = G.FOCUS = {
    sink: [40, 250, 470, 440], board: [462, 285, 500, 400],
    b0: [955, 250, 330, 490], b1: [1265, 250, 330, 490],
    b0t: [955, 250, 630, 740], b1t: [1085, 250, 510, 740],
    bowl: [40, 600, 520, 395], plate: [560, 680, 505, 315], tray: [1085, 740, 510, 255],
    stove: [955, 250, 640, 490]
  };
  function union(a, b) {
    var x = Math.min(a[0], b[0]), y = Math.min(a[1], b[1]);
    return [x, y, Math.max(a[0] + a[2], b[0] + b[2]) - x, Math.max(a[1] + a[3], b[1] + b[3]) - y];
  }
  G.union = union;
  function locFocus(loc) { return F[loc] || F.board; }
  function locPos(loc) {
    if (loc === 'b0' || loc === 'b1') return W.burners[+loc[1]];
    if (loc === 'bowl') return W.bowl; if (loc === 'plate') return W.plate; if (loc === 'tray') return W.tray;
    return W.board;
  }
  G.locPos = locPos;
  function locR(S, loc) {
    if (loc === 'b0' || loc === 'b1') { var v = S.v[+loc[1]]; return v ? G.VESSEL[v.kind].r : 110; }
    if (loc === 'bowl') return W.bowl.r; if (loc === 'plate') return W.plate.r; if (loc === 'tray') return 200;
    return 150;
  }

  /* ---------- 2. TIỆN ÍCH ---------- */
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function dist(a, b) { var dx = a.x - b.x, dy = a.y - b.y; return Math.sqrt(dx * dx + dy * dy); }
  function gauss() { var u = 1 - Math.random(), v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Điểm chất lượng theo độ lệch d so với cửa sổ nửa rộng h
  function winQ(d, h) { return d <= h ? 1 - 0.3 * d / h : Math.max(0.15, 0.7 - (d - h) / h * 0.45); }
  G.U = { clamp: clamp, dist: dist, gauss: gauss, winQ: winQ };

  /* ---------- 3. MÔ HÌNH CĂN BẾP: nguyên liệu và dụng cụ ---------- */
  function item(S, id) { return S.items[id] || (S.items[id] = { id: id, state: 'whole', loc: 'none', cook: 0, n: 1 }); }
  function cont(S, loc) {
    if (loc === 'b0' || loc === 'b1') return S.v[+loc[1]];
    if (loc === 'bowl') return S.bowl; if (loc === 'plate') return S.plate; return null;
  }
  function place(S, id, loc) {
    var it = item(S, id);
    if (it.loc === loc) return it;
    var c = cont(S, it.loc); if (c) { var k = c.contents.indexOf(id); if (k >= 0) c.contents.splice(k, 1); }
    it.loc = loc;
    c = cont(S, loc); if (c && c.contents.indexOf(id) < 0) c.contents.push(id);
    if (loc === 'tray') { var j = S.trayOrder.indexOf(id); if (j >= 0) S.trayOrder.splice(j, 1); S.trayOrder.push(id); }
    return it;
  }
  function mixCol(a, b, w) { // trộn màu hex
    var pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
    var r = Math.round(((pa >> 16) & 255) * (1 - w) + ((pb >> 16) & 255) * w);
    var g = Math.round(((pa >> 8) & 255) * (1 - w) + ((pb >> 8) & 255) * w);
    var bl = Math.round((pa & 255) * (1 - w) + (pb & 255) * w);
    return '#' + ((1 << 24) + (r << 16) + (g << 8) + bl).toString(16).slice(1);
  }
  G.mixCol = mixCol;
  function addLiquid(c, id, amt) {
    if (!c) return;
    var ing = G.ING[id] || {};
    if (id === 'dau' || id === 'daudieu') { c.oil = 1; if (id === 'daudieu') c.oilCol = '#e0501e'; return; }
    var big = /lít|ml|muôi|chén/.test(amt || '') && !/thìa/.test(amt || '');
    if (big || id === 'nuoc' || id === 'nuocdua' || id === 'cotdua' || id === 'nuocdung' || id === 'suatuoi' || id === 'botlong') {
      var before = c.liquid;
      c.liquid = clamp(c.liquid + (big ? 0.55 : 0.2), 0, 0.92);
      c.liqCol = before > 0.05 ? mixCol(c.liqCol, ing.c || '#cfe8f0', 0.45) : (ing.c || '#cfe8f0');
    } else if (c.liquid > 0.05 && ing.k === 'liquid') {
      c.liqCol = mixCol(c.liqCol, ing.c, 0.16);
    } else if (ing.k === 'liquid') { c.glaze = mixCol(c.glaze || ing.c, ing.c, 0.5); }
  }

  /* ---------- 4. CÁC THAO TÁC ----------
     Mỗi thao tác: start, update, down/move/up (toạ độ thế giới), key, btns, btn,
     auto (tự làm; skill < 1 mô phỏng người chơi mắc lỗi), hint, focus, end (hiệu ứng lên bếp).
     r.done = true khi xong; r.q = chất lượng 0..1; r.prog = tiến độ 0..1.   */
  var H = G.STEPS = {};
  function say(S, t, kind) { S.msgs.push({ t: t, k: kind || 'info' }); }
  function fx(S, k, x, y, o) { var e = o || {}; e.k = k; e.x = x; e.y = y; S.fx.push(e); }
  function sfx(S, k) { S.sfx.push(k); }
  G.say = say;

  // ---- RỬA ----
  H.wash = {
    focus: function () { return F.sink; },
    start: function (S, st) { place(S, st.ing, 'sink');
      return { need: BAL.wash.dist + BAL.wash.perTier * (S.tier - 1), d: 0, salt: !st.salt, last: null, prog: 0 }; },
    down: function (S, r, p) { if (!r.salt && dist(p, W.saltJar) < 70) { r.salt = true; fx(S, 'salt', W.sink.x, W.sink.y); sfx(S, 'shake'); return; } r.last = p; },
    move: function (S, r, p) {
      if (!r.last || !r.salt) return;
      if (dist(p, W.sink) < 190) { var d = dist(p, r.last); r.d += Math.min(d, 120); if (Math.random() < 0.3) fx(S, 'drop', p.x, p.y); if (d > 25) sfx(S, 'scrub'); }
      r.last = p;
    },
    up: function (S, r) { r.last = null; },
    update: function (S, r) { r.prog = clamp(r.d / r.need, 0, 1); if (r.prog >= 1 && !r.done) { r.done = true; r.q = 1; } },
    auto: function (S, r, dt) { if (!r.salt) { r.salt = true; return; } r.d += 1100 * dt; if (Math.random() < 0.2) fx(S, 'drop', W.sink.x + (Math.random() - 0.5) * 100, W.sink.y); },
    hint: function (S, r) { return r.salt ? { x: W.sink.x, y: W.sink.y, t: 'Kéo qua lại trên nguyên liệu để kỳ rửa' } : { x: W.saltJar.x, y: W.saltJar.y, t: 'Chạm vào hũ muối trước' }; },
    label: function (S, r) { return r.salt ? 'Kéo qua lại để rửa' : 'Chạm hũ muối để xát muối'; },
    end: function (S, st) { var it = place(S, st.ing, 'tray'); if (it.state === 'whole') it.state = 'clean'; }
  };

  // ---- CHỜ (ngâm, ướp, để nguội) ----
  H.wait = {
    focus: function (S, st) {
      if (st.ing || S.bowl.contents.length) return F.bowl;
      if (S.v[0]) return F.b0; if (S.v[1]) return F.b1; return F.board;
    },
    start: function (S, st) {
      if (st.ing) { place(S, st.ing, 'bowl'); S.bowl.liquid = Math.max(S.bowl.liquid, 0.6); S.bowl.liqCol = '#cfe8f2'; S.bowl.soak = true; }
      return { dur: clamp(st.real / BAL.wait.rate, BAL.wait.play[0], BAL.wait.play[1]), t: 0, prog: 0 };
    },
    update: function (S, r, dt) { r.t += dt * (S.ff ? BAL.ffMul : 1); r.prog = clamp(r.t / r.dur, 0, 1); if (r.prog >= 1) { r.done = true; r.q = 1; } },
    auto: function (S, r, dt) { r.t += dt * 2; },
    btns: function () { return [{ id: 'ff', label: '⏩ Giữ để tua', hold: true }]; },
    hint: function () { return { x: 800, y: 500, t: 'Chờ một chút, hoặc giữ nút Tua nhanh' }; },
    label: function () { return 'Đang chờ… (giữ ⏩ để tua nhanh)'; },
    end: function (S, st) { if (st.ing) { place(S, st.ing, 'tray'); S.bowl.liquid = 0; S.bowl.soak = false; } }
  };

  // ---- GỌT / BÓC VỎ ----
  H.peel = {
    focus: function () { return F.board; },
    start: function (S, st) { place(S, st.ing, 'board'); return { n: st.n || 5, k: 0, sx: null, prog: 0 }; },
    down: function (S, r, p) { r.sx = p.x; r.sy = p.y; },
    move: function (S, r, p) {
      if (r.sx === null) return;
      if (Math.abs(p.y - W.board.y) > 150) return;
      if (Math.abs(p.x - r.sx) > W.board.w * BAL.peel.minLen * 0.7) {
        r.k++; r.sx = p.x; fx(S, 'peel', p.x, p.y, { ing: S.st.ing }); sfx(S, 'peel');
      }
    },
    up: function (S, r) { r.sx = null; },
    update: function (S, r) { r.prog = clamp(r.k / r.n, 0, 1); if (r.k >= r.n) { r.done = true; r.q = 1; } },
    auto: function (S, r, dt) { r.ak = (r.ak || 0) + dt * 4; if (r.ak > 1) { r.ak = 0; r.k++; fx(S, 'peel', W.board.x, W.board.y, { ing: S.st.ing }); } },
    hint: function () { return { x: W.board.x, y: W.board.y, t: 'Vuốt ngang qua lại trên nguyên liệu để gọt' }; },
    label: function (S, r) { return 'Vuốt ngang để gọt (' + r.k + '/' + r.n + ')'; },
    end: function (S, st) { var it = place(S, st.ing, 'tray'); if (it.state === 'whole' || it.state === 'clean') it.state = 'peeled'; }
  };

  // ---- THÁI / CẮT / CHẶT ----
  H.slice = {
    focus: function () { return F.board; },
    start: function (S, st) {
      place(S, st.ing, 'board');
      var n = st.n || 6, L = 380, left = W.board.x - L / 2, sp = L / (n + 1), g = [];
      for (var i = 0; i < n; i++) g.push({ x: left + sp * (i + 1), cut: false, q: 0, cx: 0 });
      return { g: g, sp: sp, L: L, k: 0, p0: null, chop: st.mode === 'chop', prog: 0, qs: [], kx: W.board.x };
    },
    cutAt: function (S, r, x) {
      if (Math.abs(x - W.board.x) > r.L / 2 + 30) return;
      var best = -1, bd = 1e9;
      r.g.forEach(function (g, i) { if (!g.cut && Math.abs(g.x - x) < bd) { bd = Math.abs(g.x - x); best = i; } });
      if (best < 0) return;
      var tol = BAL.slice.tol * S.D.win, err = bd / r.sp, q = winQ(err, tol);
      var g = r.g[best]; g.cut = true; g.q = q; g.cx = x; r.k++; r.qs.push(q);
      fx(S, r.chop ? 'chop' : 'cut', x, W.board.y, { q: q, ing: S.st.ing }); sfx(S, r.chop ? 'chop' : 'knife');
      if (q < 0.5) say(S, 'Lệch vạch!', 'bad');
    },
    down: function (S, r, p) { r.p0 = p; r.kx = p.x; },
    move: function (S, r, p) { r.kx = p.x; },
    up: function (S, r, p) {
      if (!r.p0) return;
      var dx = p.x - r.p0.x, dy = p.y - r.p0.y;
      if (r.chop) { if (Math.abs(dx) < 40 && Math.abs(dy) < 60 && Math.abs(p.y - W.board.y) < 150) this.cutAt(S, r, p.x); }
      else if (Math.abs(dy) > 55 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        var y1 = Math.min(p.y, r.p0.y), y2 = Math.max(p.y, r.p0.y);
        if (y1 < W.board.y + 90 && y2 > W.board.y - 90) this.cutAt(S, r, (p.x + r.p0.x) / 2);
      }
      r.p0 = null;
    },
    update: function (S, r) { r.prog = clamp(r.k / r.g.length, 0, 1); if (r.k >= r.g.length && !r.done) { r.done = true; r.q = r.qs.reduce(function (a, b) { return a + b; }, 0) / r.qs.length; } },
    auto: function (S, r, dt, skill) {
      r.at = (r.at || 0) + dt; if (r.at < 0.22) return; r.at = 0;
      var g = r.g.filter(function (g) { return !g.cut; })[0]; if (!g) return;
      var err = skill >= 1 ? (Math.random() - 0.5) * 0.06 : gauss() * (1 - skill) * 0.55;
      this.cutAt(S, r, g.x + err * r.sp); r.kx = g.x;
    },
    hint: function (S, r) { var g = r.g.filter(function (g) { return !g.cut; })[0]; return g ? { x: g.x, y: W.board.y, t: r.chop ? 'Chạm dao đúng vạch' : 'Vuốt từ trên xuống qua vạch' } : null; },
    label: function (S, r) { return (r.chop ? 'Chạm để chặt' : 'Vuốt dọc để thái') + ' (' + r.k + '/' + r.g.length + ')'; },
    end: function (S, st) { var it = place(S, st.ing, 'tray'); it.state = st.mode === 'chop' ? 'chopped' : 'sliced'; it.cuts = st.n; }
  };

  // ---- BĂM / NGHIỀN ----
  H.mince = {
    focus: function () { return F.board; },
    start: function (S, st) {
      place(S, st.ing, 'board');
      var n = (st.n || 22) + BAL.mince.perTier * (S.tier - 1);
      return { n: n, c: 0, t0: -1, t: 0, rate: BAL.mince.rate * S.D.spd, prog: 0 };
    },
    tap: function (S, r) { if (r.t0 < 0) r.t0 = r.t; r.c++; fx(S, 'mince', W.board.x + (Math.random() - 0.5) * 140, W.board.y + (Math.random() - 0.5) * 60, { ing: S.st.ing }); sfx(S, 'chop'); S.shake = Math.max(S.shake, 2); },
    down: function (S, r, p) { if (Math.abs(p.x - W.board.x) < 320 && Math.abs(p.y - W.board.y) < 240) this.tap(S, r); },
    key: function (S, r, k, d) { if (k === 'space' && d) this.tap(S, r); },
    btns: function () { return [{ id: 'tap', label: '🔪 Băm!' }]; },
    btn: function (S, r, id, d) { if (d) this.tap(S, r); },
    update: function (S, r, dt) {
      r.t += dt; r.prog = clamp(r.c / r.n, 0, 1);
      if (r.c >= r.n && !r.done) { var el = r.t - r.t0, budget = r.n / r.rate; r.done = true; r.q = clamp(Math.pow(budget / Math.max(el, 0.01), 0.8), 0.3, 1); }
    },
    auto: function (S, r, dt, skill) { r.acc = (r.acc || 0) + dt * r.rate * (skill >= 1 ? 1.4 : 1.35 - (1 - skill) * 1.1); while (r.acc >= 1 && r.c < r.n) { r.acc--; this.tap(S, r); } },
    hint: function () { return { x: W.board.x, y: W.board.y, t: 'Chạm liên tục thật nhanh (hoặc phím Space)' }; },
    label: function (S, r) { return 'Chạm liên tục để băm (' + r.c + '/' + r.n + ')'; },
    end: function (S, st) { var it = place(S, st.ing, 'tray'); it.state = 'minced'; }
  };

  // ---- ĐẬP DẬP / ĐẬP TRỨNG (canh lực) ----
  H.smash = {
    focus: function (S, st) { return st.crack ? (st.into === 'bowl' ? F.bowl : F[st.into] || F.b0) : F.board; },
    start: function (S, st) { if (!st.crack) place(S, st.ing, 'board');
      return { n: st.n || 1, k: 0, m: 0, dir: 1, qs: [], prog: 0, half: BAL.smash.zone * S.D.win / 2, cool: 0 }; },
    hit: function (S, st, r) {
      if (r.cool > 0) return;
      var d = Math.abs(r.m - BAL.smash.center), q = winQ(d, r.half); r.qs.push(q); r.k++; r.cool = 0.25;
      if (st.crack) {
        var it = item(S, 'trung'); it.state = 'egg'; it.n = (it.loc === st.into ? it.n + 1 : 1); place(S, 'trung', st.into);
        var p = locPos(st.into); fx(S, 'egg', p.x, p.y, { q: q }); sfx(S, 'crack');
        if (q < 0.5) say(S, 'Vỡ vụn vỏ trứng!', 'bad');
      } else { fx(S, 'smash', W.board.x, W.board.y, { q: q }); sfx(S, 'thud'); S.shake = 7; if (q < 0.5) say(S, q < 0.3 ? 'Mạnh quá, văng tung toé!' : 'Chưa đủ lực!', 'bad'); }
    },
    down: function (S, r) { this.hit(S, S.st, r); },
    key: function (S, r, k, d) { if (k === 'space' && d) this.hit(S, S.st, r); },
    btns: function (S) { return [{ id: 'hit', label: S.st.crack ? '🥚 Đập!' : '🔨 Đập!' }]; },
    btn: function (S, r, id, d) { if (d) this.hit(S, S.st, r); },
    update: function (S, r, dt) {
      r.cool -= dt;
      r.m += r.dir * dt * BAL.smash.spd * S.D.spd; if (r.m > 1) { r.m = 1; r.dir = -1; } if (r.m < 0) { r.m = 0; r.dir = 1; }
      r.prog = r.k / r.n;
      if (r.k >= r.n && !r.done && r.cool < 0) { r.done = true; r.q = r.qs.reduce(function (a, b) { return a + b; }, 0) / r.qs.length; }
    },
    auto: function (S, r, dt, skill) {
      if (r.tgt === undefined) r.tgt = clamp(BAL.smash.center + (skill >= 1 ? 0 : gauss() * (1 - skill) * 0.22), 0.05, 0.95);
      var pm = r.pm === undefined ? r.m : r.pm; r.pm = r.m;
      if (r.cool <= 0 && (pm - r.tgt) * (r.m - r.tgt) <= 0) { this.hit(S, S.st, r); r.tgt = undefined; }
    },
    hint: function (S, r) { var p = S.st.crack ? locPos(S.st.into) : W.board; return { x: p.x, y: p.y, t: 'Chạm khi kim vào vùng xanh' }; },
    label: function (S, r) { return 'Chạm khi kim vào vùng xanh (' + r.k + '/' + r.n + ')'; },
    end: function (S, st) { if (!st.crack) { var it = place(S, st.ing, 'tray'); it.state = 'smashed'; } }
  };

  // ---- ƯỚP (chọn đúng gia vị → bóp đều → chờ ngấm) ----
  function jarPos(i, n) {
    var top = Math.min(n, 6);
    if (i < top) return { x: 90 + (top === 1 ? 210 : i * (420 / (top - 1))), y: 652 };
    var j = i - top; return { x: j % 2 ? 508 : 92, y: 770 + Math.floor(j / 2) * 112 };
  }
  G.jarPos = jarPos;
  H.marinate = {
    focus: function () { return F.bowl; },
    start: function (S, st) {
      place(S, st.ing, 'bowl');
      var need = st.spices.slice(), dec = [];
      var pool = G.DECOY_POOL.filter(function (d) { return need.indexOf(d) < 0; });
      shuffle(pool); dec = pool.slice(0, S.D.decoy);
      var jars = shuffle(need.concat(dec)).map(function (id, i, a) { var p = jarPos(i, a.length); return { id: id, x: p.x, y: p.y, need: need.indexOf(id) >= 0, used: false, shake: 0 }; });
      return { jars: jars, phase: 'add', mis: 0, ang: 0, la: null, w: 0, wdur: clamp((st.wait || 0) / BAL.wait.rate, st.wait ? BAL.wait.play[0] : 0, BAL.wait.play[1]), prog: 0 };
    },
    tapJar: function (S, r, j) {
      if (j.used) return;
      if (!j.need) { r.mis++; j.shake = 0.5; say(S, G.N(j.id) + ' không có trong công thức!', 'bad'); sfx(S, 'wrong'); return; }
      j.used = true; fx(S, 'sprinkle', W.bowl.x, W.bowl.y, { ing: j.id }); sfx(S, 'shake');
      var it = G.ING[j.id]; if (it && it.k === 'solid') place(S, j.id, 'bowl');
      if (r.jars.every(function (x) { return !x.need || x.used; })) r.phase = 'rub';
    },
    down: function (S, r, p) {
      if (r.phase === 'add') { for (var i = 0; i < r.jars.length; i++) if (dist(p, r.jars[i]) < 50) { this.tapJar(S, r, r.jars[i]); return; } }
      r.la = Math.atan2(p.y - W.bowl.y, p.x - W.bowl.x); r.drag = dist(p, W.bowl) < W.bowl.r * 1.5;
    },
    move: function (S, r, p) {
      if (r.phase !== 'rub' || !r.drag) return;
      var a = Math.atan2(p.y - W.bowl.y, p.x - W.bowl.x), d = a - r.la;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      r.ang += Math.abs(d); r.la = a; if (Math.random() < 0.15) sfx(S, 'squish');
    },
    up: function (S, r) { r.drag = false; },
    key: function (S, r, k, d) { if (k === 'space') r.kh = d; },
    btns: function (S, r) { return r.phase === 'wait' ? [{ id: 'ff', label: '⏩ Giữ để tua', hold: true }] : []; },
    update: function (S, r, dt) {
      r.jars.forEach(function (j) { j.shake = Math.max(0, j.shake - dt); });
      if (r.kh && r.phase === 'rub') r.ang += 7 * dt;
      var need = BAL.mix.rot * Math.PI * 2;
      if (r.phase === 'rub' && r.ang >= need) { r.phase = r.wdur > 0 ? 'wait' : 'fin'; fx(S, 'spark', W.bowl.x, W.bowl.y); }
      if (r.phase === 'wait') { r.w += dt * (S.ff ? BAL.ffMul : 1); if (r.w >= r.wdur) r.phase = 'fin'; }
      var st = S.st, a = 60 / st.real;
      var pAdd = r.jars.filter(function (j) { return j.used; }).length / Math.max(1, r.jars.filter(function (j) { return j.need; }).length);
      r.prog = r.phase === 'add' ? pAdd * a * 0.6 : r.phase === 'rub' ? a * (0.6 + 0.4 * clamp(r.ang / need, 0, 1)) : r.phase === 'wait' ? a + (1 - a) * clamp(r.w / r.wdur, 0, 1) : 1;
      if (r.phase === 'fin' && !r.done) { r.done = true; r.q = clamp(1 - 0.2 * r.mis, 0.3, 1); }
    },
    auto: function (S, r, dt, skill) {
      r.at = (r.at || 0) + dt;
      if (r.phase === 'add' && r.at > 0.3) {
        r.at = 0;
        if (skill < 1 && Math.random() < (1 - skill) * 0.35) { var dj = r.jars.filter(function (j) { return !j.need && j.shake <= 0; })[0]; if (dj) { this.tapJar(S, r, dj); return; } }
        var j = r.jars.filter(function (j) { return j.need && !j.used; })[0]; if (j) this.tapJar(S, r, j);
      } else if (r.phase === 'rub') r.ang += 14 * dt;
      else if (r.phase === 'wait') r.w += dt * 2;
    },
    hint: function (S, r) {
      if (r.phase === 'add') { var j = r.jars.filter(function (j) { return j.need && !j.used; })[0]; if (j) return { x: j.x, y: j.y, t: 'Chạm lọ ' + G.N(j.id) }; }
      return { x: W.bowl.x, y: W.bowl.y, t: r.phase === 'rub' ? 'Kéo vòng tròn trong tô để bóp đều' : 'Đang chờ ngấm…' };
    },
    label: function (S, r) { return r.phase === 'add' ? 'Chạm đúng các lọ gia vị trong công thức' : r.phase === 'rub' ? 'Kéo vòng tròn trong tô để bóp đều' : 'Chờ cho ngấm… (giữ ⏩ để tua)'; },
    end: function (S, st) { var it = item(S, st.ing); it.state = it.state === 'whole' || it.state === 'clean' ? 'marinated' : it.state; it.mar = 1; S.bowl.tint = '#a0603a'; }
  };

  // ---- RÓT / NÊM (giữ để rót, thả tay đúng vạch) ----
  H.pour = {
    focus: function (S, st) { return locFocus(st.into); },
    start: function (S, st) { return { i: 0, f: 0, on: false, qs: [], c: this.tgt(), half: BAL.pour.zone * S.D.win / 2, prog: 0, show: 0 }; },
    tgt: function () { return BAL.pour.center + (Math.random() - 0.5) * 0.22; },
    release: function (S, r) {
      var st = S.st; r.on = false;
      if (r.f < 0.04) { r.f = 0; return; }
      var d = Math.abs(r.f - r.c), q = r.f >= 1 ? 0.1 : winQ(d, r.half);
      r.qs.push(q);
      var it = st.items[r.i];
      addLiquid(cont(S, st.into), it.ing, it.amt);
      if (q >= 0.85) say(S, 'Vừa khéo!', 'good'); else if (r.f > r.c) say(S, r.f >= 1 ? 'Tràn mất rồi!' : 'Hơi nhiều tay!', 'bad'); else say(S, 'Hơi ít!', 'bad');
      r.i++; r.f = 0; r.c = this.tgt(); r.show = 0.5;
    },
    down: function (S, r) { if (r.show <= 0) r.on = true; },
    up: function (S, r) { if (r.on) this.release(S, r); },
    key: function (S, r, k, d) { if (k === 'space') { if (d && r.show <= 0) r.on = true; else if (!d && r.on) this.release(S, r); } },
    btns: function () { return [{ id: 'pour', label: '🫗 Giữ để rót', hold: true }]; },
    btn: function (S, r, id, d) { if (d && r.show <= 0) r.on = true; else if (!d && r.on) this.release(S, r); },
    update: function (S, r, dt) {
      var st = S.st; r.show -= dt;
      if (r.on) { r.f += BAL.pour.rate * S.D.spd * dt * (1 + r.f * 0.7); if (Math.random() < 0.5) { var p = locPos(st.into); fx(S, 'pour', p.x, p.y, { ing: st.items[r.i] && st.items[r.i].ing }); } sfx(S, 'pour'); if (r.f >= 1) { r.f = 1; this.release(S, r); } }
      r.prog = clamp((r.i + r.f / Math.max(r.c, 0.3)) / st.items.length, 0, 1);
      if (r.i >= st.items.length && !r.done) { r.done = true; r.q = r.qs.reduce(function (a, b) { return a + b; }, 0) / r.qs.length; }
    },
    auto: function (S, r, dt, skill) {
      if (r.show > 0) return;
      if (r.stop === undefined) r.stop = r.c + (skill >= 1 ? 0 : gauss() * (1 - skill) * 0.16);
      r.on = true; if (r.f >= r.stop) { this.release(S, r); r.stop = undefined; }
    },
    hint: function (S, r) { var p = locPos(S.st.into); return { x: p.x, y: p.y, t: 'Giữ để rót, thả tay khi vạch chạm vùng xanh' }; },
    label: function (S, r) { var it = S.st.items[r.i]; return it ? 'Giữ để rót: ' + it.amt + ' ' + G.N(it.ing) : 'Xong'; }
  };

  // ---- BẮC NỒI / CHỈNH LỬA ----
  H.stove = {
    focus: function (S, st) { return F['b' + st.burner]; },
    start: function (S, st) {
      var v = S.v[st.burner];
      var needPlace = !!(st.vessel && (!v || v.kind !== st.vessel));
      var lvl = v && !needPlace ? v.heat : 0;
      var r = { phase: needPlace ? 'place' : 'knob', lvl: lvl, drop: 0, prog: 0, wait: 0 };
      if (!needPlace && lvl === st.heat) { r.phase = 'ok'; }
      return r;
    },
    doPlace: function (S, st, r) {
      var old = S.v[st.burner];
      S.v[st.burner] = { kind: st.vessel, heat: 0, contents: [], liquid: 0, liqCol: '#d4e4e8', oil: 0, glaze: null, lid: false };
      if (old) old.contents.forEach(function (id) { var it = item(S, id); it.loc = 'none'; });
      r.phase = st.heat === 0 ? 'ok' : 'knob'; r.drop = 1; sfx(S, 'clank'); S.shake = 3;
    },
    turn: function (S, st, r) { r.lvl = (r.lvl + 1) % 4; S.v[st.burner] && (S.v[st.burner].heat = r.lvl); sfx(S, r.lvl ? 'click' : 'off'); if (r.lvl === st.heat) r.phase = 'ok'; },
    down: function (S, r, p) {
      var st = S.st, b = W.burners[st.burner];
      if (r.phase === 'place') { if (dist(p, b) < 200) this.doPlace(S, st, r); return; }
      if (r.phase === 'knob' && dist(p, W.knobs[st.burner]) < 70) this.turn(S, st, r);
    },
    key: function (S, r, k, d) { if (k === 'space' && d) { if (r.phase === 'place') this.doPlace(S, S.st, r); else if (r.phase === 'knob') this.turn(S, S.st, r); } },
    btns: function (S, r) { return r.phase === 'knob' ? [{ id: 'knob', label: '🔥 Vặn núm' }] : r.phase === 'place' ? [{ id: 'place', label: '⬇️ Đặt lên bếp' }] : []; },
    btn: function (S, r, id, d) { if (!d) return; if (id === 'place' && r.phase === 'place') this.doPlace(S, S.st, r); if (id === 'knob' && r.phase === 'knob') this.turn(S, S.st, r); },
    update: function (S, r, dt) {
      r.drop = Math.max(0, r.drop - dt * 3);
      var st = S.st; if (S.v[st.burner] && r.phase !== 'place') S.v[st.burner].heat = r.lvl;
      if (r.phase === 'ok') { r.wait += dt; r.prog = 1; if (r.wait > 0.3 && !r.done) { r.done = true; r.q = 1; if (S.v[st.burner]) S.v[st.burner].heat = st.heat; } }
      else r.prog = r.phase === 'knob' ? 0.5 : 0;
    },
    auto: function (S, r, dt) { r.at = (r.at || 0) + dt; if (r.at < 0.25) return; r.at = 0; if (r.phase === 'place') this.doPlace(S, S.st, r); else if (r.phase === 'knob') this.turn(S, S.st, r); },
    hint: function (S, r) { var st = S.st; return r.phase === 'place' ? { x: W.burners[st.burner].x, y: W.burners[st.burner].y, t: 'Chạm để đặt ' + G.VESSEL[st.vessel].n + ' lên bếp' } : { x: W.knobs[st.burner].x, y: W.knobs[st.burner].y, t: 'Chạm núm vặn đến mức lửa ' + G.HEAT[st.heat] }; },
    label: function (S, r) { var st = S.st; return r.phase === 'place' ? 'Chạm để đặt ' + G.VESSEL[st.vessel].n + ' lên bếp' : r.phase === 'knob' ? 'Chạm núm để vặn lửa: ' + G.HEAT[st.heat].toUpperCase() : 'Xong'; }
  };

  // ---- CHIÊN / PHI / NƯỚNG (canh màu vàng, bấm Lật) ----
  H.fry = {
    focus: function (S, st) { return F['b' + st.burner]; },
    start: function (S, st) {
      var v = S.v[st.burner];
      if (v && v.contents.indexOf(st.ing) < 0) place(S, st.ing, 'b' + st.burner);
      var heat = v ? Math.max(1, v.heat) : 2;
      return { side: 0, sides: st.sides || 1, c: 0, qs: [], half: BAL.fry.win * S.D.win / 2, rate: BAL.fry.rate * S.D.spd * BAL.fry.heatMul[heat], prog: 0, flipT: 0, warn: 0 };
    },
    press: function (S, r) {
      if (r.c < 0.3) { say(S, 'Chưa chín, chờ thêm chút!', 'info'); return; }
      var q = r.c >= BAL.fry.burn ? 0.05 : winQ(Math.abs(r.c - 1), r.half);
      r.qs.push(q); r.side++; r.flipT = 0.45;
      var st = S.st, p = W.burners[st.burner];
      if (q >= 0.85) say(S, st.verb === 'phi' ? 'Vàng thơm chuẩn!' : 'Vàng ruộm!', 'good');
      else if (r.c > 1) say(S, r.c >= BAL.fry.burn ? 'Cháy khét rồi!' : 'Hơi quá lửa!', 'bad'); else say(S, 'Hơi non!', 'bad');
      item(S, st.ing).cook = Math.max(item(S, st.ing).cook, Math.min(r.c, 1.6));
      if (r.side < r.sides) { fx(S, 'flip', p.x, p.y); sfx(S, 'flip'); r.c = 0; } else sfx(S, 'done');
    },
    down: function (S, r, p) { var b = W.burners[S.st.burner]; if (dist(p, b) < 180) this.press(S, r); },
    key: function (S, r, k, d) { if (k === 'space' && d) this.press(S, r); },
    btns: function (S, r) { return [{ id: 'press', label: r.side < r.sides - 1 ? '🍳 Lật!' : '✅ Xong!' }]; },
    btn: function (S, r, id, d) { if (d) this.press(S, r); },
    update: function (S, r, dt) {
      r.flipT = Math.max(0, r.flipT - dt);
      if (r.side < r.sides && r.flipT <= 0) {
        r.c += r.rate * dt; sfx(S, 'sizzle');
        var p = W.burners[S.st.burner]; if (Math.random() < 0.25) fx(S, 'sizzle', p.x, p.y);
        if (r.c > 1.25 && Math.random() < 0.3) fx(S, 'smoke', p.x, p.y);
        if (r.c >= BAL.fry.burn + 0.08) this.press(S, r);
      }
      r.prog = clamp((r.side + Math.min(r.c, 1)) / r.sides, 0, 1);
      if (r.side >= r.sides && !r.done && r.flipT <= 0.2) { r.done = true; r.q = r.qs.reduce(function (a, b) { return a + b; }, 0) / r.qs.length; }
    },
    auto: function (S, r, dt, skill) {
      if (r.side >= r.sides || r.flipT > 0) return;
      if (r.stop === undefined) r.stop = 1 + (skill >= 1 ? 0 : gauss() * (1 - skill) * 0.75 * r.rate);
      if (r.c >= Math.max(0.32, r.stop)) { this.press(S, r); r.stop = undefined; }
    },
    hint: function (S, r) { var b = W.burners[S.st.burner]; return { x: b.x, y: b.y, t: 'Bấm khi thanh màu chạm vùng vàng (đừng để sẫm)' }; },
    label: function (S, r) { return r.sides > 1 ? 'Canh vàng rồi bấm Lật (' + Math.min(r.side + 1, r.sides) + '/' + r.sides + ' mặt)' : 'Canh màu vàng rồi bấm Xong'; },
    end: function (S, st) { }
  };

  // ---- XÀO / ĐẢO / RANG / KHUẤY (đảo liên tục, đừng để khét đáy) ----
  H.stir = {
    focus: function (S, st) { return F['b' + st.burner]; },
    start: function (S, st) {
      var v = S.v[st.burner];
      (st.ings || []).forEach(function (id) { if (v && v.contents.indexOf(id) < 0) place(S, id, 'b' + st.burner); });
      var heat = v ? Math.max(1, v.heat) : 2;
      return { t: 0, dur: clamp(st.real / (BAL.activeMul * 2), BAL.stir.play[0], BAL.stir.play[1]), sc: 0.15, burn: 0, warnT: 0, mot: 0, la: null, rot: 0, hm: BAL.fry.heatMul[heat], prog: 0 };
    },
    down: function (S, r, p) { r.la = p; },
    move: function (S, r, p) {
      if (!r.la) return; var b = W.burners[S.st.burner];
      if (dist(p, b) < 220) { var d = Math.min(dist(p, r.la), 90); r.mot += d; r.rot += d / 90; if (d > 20 && Math.random() < 0.2) sfx(S, 'stir'); }
      r.la = p;
    },
    up: function (S, r) { r.la = null; },
    key: function (S, r, k, d) { if (k === 'space') r.kh = d; },
    btns: function () { return [{ id: 'stir', label: '🥄 Giữ để đảo', hold: true }]; },
    btn: function (S, r, id, d) { r.kh = d; },
    update: function (S, r, dt) {
      if (r.kh) { r.mot += 340 * dt; r.rot += 3.8 * dt; }
      r.t += dt;
      r.sc += BAL.stir.scorch * S.D.spd * r.hm * dt - r.mot * BAL.stir.cool; r.mot = 0;
      r.sc = clamp(r.sc, 0, 1.05);
      var p = W.burners[S.st.burner];
      if (r.sc > BAL.stir.warn) { r.warnT += dt; if (Math.random() < 0.2) fx(S, 'smoke', p.x, p.y); }
      if (r.sc >= 1) { r.burn++; r.sc = 0.5; say(S, 'Khét đáy rồi! Đảo nhanh tay!', 'bad'); sfx(S, 'wrong'); }
      if (Math.random() < 0.2) fx(S, 'sizzle', p.x, p.y);
      sfx(S, 'sizzle');
      r.prog = clamp(r.t / r.dur, 0, 1);
      if (r.t >= r.dur && !r.done) {
        r.done = true; r.q = clamp(1 - 0.22 * r.burn - 0.6 * r.warnT / r.dur, 0.1, 1);
        var v = S.v[S.st.burner]; if (v) v.contents.forEach(function (id) { var it = item(S, id); it.cook = Math.max(it.cook, 0.8 + 0.3 * (1 - r.q)); });
      }
    },
    auto: function (S, r, dt, skill) { r.mot += dt * (skill >= 1 ? 420 : 420 * (1 - (1 - skill) * 0.62)); r.rot += dt * 4; },
    hint: function (S, r) { var b = W.burners[S.st.burner]; return { x: b.x, y: b.y, t: 'Kéo vòng tròn liên tục trong chảo' }; },
    label: function (S, r) { return r.sc > BAL.stir.warn ? '⚠️ Sắp khét! Đảo nhanh lên!' : 'Kéo vòng tròn để đảo đều'; }
  };

  // ---- NINH / HẦM / KHO / LUỘC / HẤP / ĐUN SÔI (tua nhanh + xử lý sự cố) ----
  var EV = {
    foam: 'Bọt nổi lên – chạm để hớt bọt!',
    boil: 'Nồi sắp trào – vặn nhỏ lửa!',
    dry: 'Nước cạn – chạm bình để thêm nước!',
    stir: 'Sắp dính đáy – kéo vòng tròn để khuấy!',
    flip: 'Trở mặt cho thấm đều – bấm Trở!'
  };
  G.EVTEXT = EV;
  H.simmer = {
    focus: function (S, st) { return F['b' + st.burner]; },
    start: function (S, st) {
      var v = S.v[st.burner];
      var list = (st.ev || []).slice();
      var pool = st.pool || ['boil'];
      for (var i = 0; i < S.D.evt && list.length < 4; i++) list.push(pool[Math.floor(Math.random() * pool.length)]);
      if (st.real < 120) list = list.slice(0, (st.ev || []).length);
      var dur = clamp(st.real / BAL.simmer.rate, BAL.simmer.play[0], BAL.simmer.play[1]);
      var evs = shuffle(list).map(function (k, i, a) { return { k: k, at: dur * (0.15 + 0.7 * (i + 0.5) / a.length) }; });
      if (v && /Hấp/.test(st.verb)) v.lid = true;
      return { t: 0, dur: dur, evs: evs, cur: null, miss: 0, okN: 0, prog: 0 };
    },
    begin: function (S, r, e) {
      var v = S.v[S.st.burner], b = W.burners[S.st.burner], R = v ? G.VESSEL[v.kind].r : 110;
      if (e.k === 'boil' && v && v.heat < 2) e.k = 'stir';
      if (e.k === 'dry' && v) v.liquid = Math.max(0.12, v.liquid * 0.4);
      e.tl = S.D.evTime + (e.k === 'foam' ? 1.2 : 0); e.t0 = e.tl;
      if (e.k === 'foam') { e.blobs = []; for (var i = 0; i < 3 + S.tier; i++) { var a = Math.random() * 6.28, rr = Math.random() * R * 0.62; e.blobs.push({ x: b.x + Math.cos(a) * rr, y: b.y + Math.sin(a) * rr, on: true }); } }
      if (e.k === 'stir') { e.ang = 0; e.la = null; }
      r.cur = e; say(S, EV[e.k], 'warn'); sfx(S, 'alert');
    },
    solve: function (S, r) { r.okN++; r.cur = null; sfx(S, 'good'); say(S, 'Tốt lắm!', 'good'); },
    down: function (S, r, p) {
      var e = r.cur; if (!e) return; var st = S.st, b = W.burners[st.burner], v = S.v[st.burner];
      if (e.k === 'foam') { for (var i = 0; i < e.blobs.length; i++) { var bl = e.blobs[i]; if (bl.on && dist(p, bl) < 46) { bl.on = false; fx(S, 'skim', bl.x, bl.y); sfx(S, 'skim'); break; } } if (e.blobs.every(function (x) { return !x.on; })) this.solve(S, r); }
      else if (e.k === 'boil') { if (dist(p, W.knobs[st.burner]) < 75) { v.heat = Math.max(1, v.heat - 1); sfx(S, 'click'); this.solve(S, r); } }
      else if (e.k === 'dry') { if (dist(p, W.jug[st.burner]) < 80 || dist(p, b) < 60) { v.liquid = Math.min(0.85, v.liquid + 0.45); fx(S, 'pour', b.x, b.y, { ing: 'nuoc' }); sfx(S, 'pour'); this.solve(S, r); } }
      else if (e.k === 'flip') { if (dist(p, b) < 180) { fx(S, 'flip', b.x, b.y); sfx(S, 'flip'); this.solve(S, r); } }
      else if (e.k === 'stir') e.la = Math.atan2(p.y - b.y, p.x - b.x);
    },
    move: function (S, r, p) {
      var e = r.cur; if (!e || e.k !== 'stir' || e.la === null || e.la === undefined) return;
      var b = W.burners[S.st.burner], a = Math.atan2(p.y - b.y, p.x - b.x), d = a - e.la;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI;
      e.ang += Math.abs(d); e.la = a; if (e.ang > Math.PI * 3) this.solve(S, r);
    },
    up: function (S, r) { if (r.cur && r.cur.k === 'stir') r.cur.la = null; },
    key: function (S, r, k, d) { if (k === 'space' && d && r.cur) this.autoSolve(S, r, true); else if (k === 'space') S.ff = d && !r.cur; },
    btns: function (S, r) {
      var e = r.cur; if (!e) return [{ id: 'ff', label: '⏩ Giữ để tua', hold: true }];
      return [{ id: 'act', label: { foam: '🥄 Hớt bọt', boil: '🔥 Nhỏ lửa', dry: '💧 Thêm nước', stir: '🥄 Khuấy', flip: '🔄 Trở mặt' }[e.k] }];
    },
    btn: function (S, r, id, d) { if (id === 'ff') S.ff = d; else if (d && r.cur) this.autoSolve(S, r, true); },
    autoSolve: function (S, r, fromBtn) {
      var e = r.cur, st = S.st, b = W.burners[st.burner], v = S.v[st.burner];
      if (e.k === 'foam') { var bl = e.blobs.filter(function (x) { return x.on; })[0]; if (bl) this.down(S, r, bl); return; }
      if (e.k === 'boil') this.down(S, r, W.knobs[st.burner]);
      else if (e.k === 'dry') this.down(S, r, W.jug[st.burner]);
      else if (e.k === 'flip') this.down(S, r, b);
      else if (e.k === 'stir') { e.ang += fromBtn ? Math.PI * 0.75 : Math.PI * 4; if (e.ang > Math.PI * 3) this.solve(S, r); }
    },
    update: function (S, r, dt) {
      var st = S.st, v = S.v[st.burner], b = W.burners[st.burner];
      if (r.cur) {
        r.cur.tl -= dt;
        if (r.cur.tl <= 0) {
          r.miss++; var k = r.cur.k; r.cur = null;
          say(S, { foam: 'Bọt bẩn làm đục nước rồi!', boil: 'Trào ra bếp mất rồi!', dry: 'Cạn nước, khét đáy!', stir: 'Dính đáy nồi rồi!', flip: 'Một mặt bị sém!' }[k], 'bad');
          sfx(S, 'wrong'); fx(S, k === 'boil' ? 'spill' : 'smoke', b.x, b.y);
          if (k === 'dry' && v) v.liquid = Math.min(0.6, v.liquid + 0.3);
        }
      } else {
        r.t += dt * (S.ff ? BAL.ffMul : 1);
        var e = r.evs[0]; if (e && r.t >= e.at) { r.evs.shift(); this.begin(S, r, e); }
      }
      if (v && v.heat > 0 && Math.random() < 0.3) fx(S, v.liquid > 0.1 ? 'bubble' : 'sizzle', b.x, b.y);
      if (v && v.heat > 0 && Math.random() < 0.15) fx(S, 'steam', b.x, b.y);
      sfx(S, v && v.liquid > 0.1 ? 'boil' : 'sizzle');
      r.prog = clamp(r.t / r.dur, 0, 1);
      if (r.t >= r.dur && !r.cur && !r.done) {
        r.done = true; r.q = clamp(1 - 0.28 * r.miss, 0.1, 1);
        if (v) {
          if (/Kho|Rim|Om/.test(st.verb)) { v.liquid *= 0.5; v.liqCol = mixCol(v.liqCol, '#6a3010', 0.5); }
          if (/Nấu/.test(st.verb) && v.contents.some(function (id) { return /gao|comtam/.test(id); })) v.liqCol = mixCol(v.liqCol, '#f4efe2', 0.7);
          if (/Ninh|Hầm|Luộc|Nấu/.test(st.verb) && v.liquid > 0.1 && v.contents.some(function (id) { var sh = (G.ING[id] || {}).s; return /slab|bone|chicken|ribs|fish|shrimp|mince|crab/.test(sh); })) v.liqCol = mixCol(v.liqCol, '#e3c68c', /Ninh|Hầm/.test(st.verb) ? 0.6 : 0.35);
          v.contents.forEach(function (id) { var it = item(S, id); it.cook = Math.max(it.cook, /Kho|Rim/.test(st.verb) ? 0.9 : 0.5); if (/Kho|Rim/.test(st.verb)) it.mar = 1; });
          v.lid = false;
        }
      }
    },
    auto: function (S, r, dt, skill) {
      if (r.cur) {
        if (r.react === undefined) r.react = skill >= 1 ? 0.25 : 0.4 + Math.random() * (1 - skill) * 7;
        r.react -= dt; if (r.react <= 0) { this.autoSolve(S, r, false); if (r.cur && r.cur.k === 'foam') r.react = 0.12; else r.react = undefined; }
      } else { r.react = undefined; r.t += dt * 2; }
    },
    hint: function (S, r) {
      var st = S.st, b = W.burners[st.burner], e = r.cur;
      if (!e) return { x: b.x, y: b.y, t: 'Đang nấu… giữ ⏩ để tua nhanh' };
      if (e.k === 'foam') { var bl = e.blobs.filter(function (x) { return x.on; })[0]; return bl ? { x: bl.x, y: bl.y, t: 'Chạm từng đám bọt' } : null; }
      if (e.k === 'boil') return { x: W.knobs[st.burner].x, y: W.knobs[st.burner].y, t: 'Chạm núm để nhỏ lửa' };
      if (e.k === 'dry') return { x: W.jug[st.burner].x, y: W.jug[st.burner].y, t: 'Chạm bình nước' };
      return { x: b.x, y: b.y, t: e.k === 'stir' ? 'Kéo vòng tròn trong nồi' : 'Chạm vào nồi để trở mặt' };
    },
    label: function (S, r) { return r.cur ? EV[r.cur.k] : S.st.verb + '… (giữ ⏩ để tua nhanh)'; }
  };

  // ---- CHO NGUYÊN LIỆU VÀO (kéo thả) ----
  H.add = {
    focus: function (S, st, r) {
      var tgt = locFocus(st.into);
      if (r && r.fromTray) tgt = union(tgt, F.tray);
      if (r && r.fromBowl) tgt = union(tgt, F.bowl);
      return tgt;
    },
    start: function (S, st) {
      var burner = st.into === 'b0' || st.into === 'b1', tp = locPos(st.into);
      var r = { chips: [], mis: 0, next: 0, drag: null, prog: 0, fromTray: false, fromBowl: false };
      st.ings.forEach(function (id, i) {
        var it = item(S, id), p;
        if (it.loc === 'none' || (it.loc === 'board') || (it.loc === 'sink')) place(S, id, 'tray');
        if (burner && it.loc === 'tray') { var k = S.trayOrder.indexOf(id); p = W.slot(Math.max(0, Math.min(7, k - Math.max(0, S.trayOrder.length - 8)))); r.fromTray = true; }
        else if (it.loc === 'bowl' && st.into !== 'bowl') { p = { x: W.bowl.x + (i - (st.ings.length - 1) / 2) * 60, y: W.bowl.y }; r.fromBowl = true; }
        else { var n = st.ings.length; p = { x: tp.x + (i - (n - 1) / 2) * Math.min(92, 420 / n), y: tp.y - (st.into === 'b0' || st.into === 'b1' ? 205 : 175) }; }
        r.chips.push({ id: id, x: p.x, y: p.y, hx: p.x, hy: p.y, done: false, fly: 0 });
      });
      return r;
    },
    drop: function (S, r, c) {
      var st = S.st;
      if (S.D.strict && st.ings.length > 1) {
        var exp = r.chips.filter(function (x) { return !x.done; })[0];
        if (exp !== c) { r.mis++; say(S, 'Theo công thức, cho ' + G.N(exp.id) + ' trước!', 'bad'); sfx(S, 'wrong'); c.x = c.hx; c.y = c.hy; return; }
      }
      c.done = true; place(S, c.id, st.into); var p = locPos(st.into); fx(S, 'plop', p.x, p.y, { ing: c.id }); sfx(S, 'plop');
    },
    down: function (S, r, p) {
      for (var i = r.chips.length - 1; i >= 0; i--) { var c = r.chips[i]; if (!c.done && dist(p, c) < 55) { r.drag = c; r.p0 = { x: p.x, y: p.y }; return; } }
    },
    move: function (S, r, p) { if (r.drag) { r.drag.x = p.x; r.drag.y = p.y; } },
    up: function (S, r, p) {
      var c = r.drag; if (!c) return; r.drag = null;
      var tp = locPos(S.st.into);
      if (dist(p, r.p0) < 12 || dist(p, tp) < locR(S, S.st.into) * 1.15) this.drop(S, r, c);
      else { c.x = c.hx; c.y = c.hy; }
    },
    update: function (S, r) {
      var d = r.chips.filter(function (c) { return c.done; }).length; r.prog = d / r.chips.length;
      if (d === r.chips.length && !r.done) { r.done = true; r.q = clamp(1 - 0.15 * r.mis, 0.4, 1); }
    },
    auto: function (S, r, dt, skill) {
      r.at = (r.at || 0) + dt; if (r.at < 0.32) return; r.at = 0;
      var left = r.chips.filter(function (c) { return !c.done; });
      if (!left.length) return;
      var c = left[0];
      if (skill < 1 && left.length > 1 && Math.random() < (1 - skill) * 0.25) c = left[1];
      this.drop(S, r, c);
    },
    hint: function (S, r) { var c = r.chips.filter(function (c) { return !c.done; })[0]; return c ? { x: c.hx, y: c.hy, t: 'Kéo ' + G.N(c.id) + ' vào ' + (S.st.into === 'plate' ? 'đĩa' : S.st.into === 'bowl' ? 'tô' : 'nồi/chảo') } : null; },
    label: function (S, r) { return 'Kéo (hoặc chạm) nguyên liệu vào ' + (S.st.into === 'plate' ? 'đĩa' : S.st.into === 'bowl' ? 'tô' : 'nồi/chảo'); }
  };

  // ---- TRỘN / ĐÁNH TRỨNG / KHUẤY TRONG TÔ ----
  H.mix = {
    focus: function (S, st) { return locFocus(st.into); },
    start: function (S, st) { return { ang: 0, la: null, need: (st.n || 3) * Math.PI * 2, prog: 0 }; },
    down: function (S, r, p) { var c = locPos(S.st.into); r.la = dist(p, c) < 240 ? Math.atan2(p.y - c.y, p.x - c.x) : null; },
    move: function (S, r, p) {
      if (r.la === null) return; var c = locPos(S.st.into), a = Math.atan2(p.y - c.y, p.x - c.x), d = a - r.la;
      if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; r.ang += Math.abs(d); r.la = a; if (Math.random() < 0.15) sfx(S, 'whisk');
    },
    up: function (S, r) { r.la = null; },
    key: function (S, r, k, d) { if (k === 'space') r.kh = d; },
    btns: function () { return [{ id: 'mix', label: '🥄 Giữ để trộn', hold: true }]; },
    btn: function (S, r, id, d) { r.kh = d; },
    update: function (S, r, dt) { if (r.kh) r.ang += 8 * dt; r.prog = clamp(r.ang / r.need, 0, 1); if (r.prog >= 1 && !r.done) { r.done = true; r.q = 1; } },
    auto: function (S, r, dt) { r.ang += 15 * dt; },
    hint: function (S, r) { var c = locPos(S.st.into); return { x: c.x, y: c.y, t: 'Kéo vòng tròn để trộn' }; },
    label: function () { return 'Kéo vòng tròn để trộn đều'; },
    end: function (S, st) { var c = cont(S, st.into); if (c) c.mixed = true; }
  };

  // ---- MÚC / VỚT / BÀY RA (kéo từ nguồn sang đích) ----
  H.transfer = {
    focus: function (S, st) { return union(locFocus(st.from), locFocus(st.to)); },
    start: function (S, st) { return { n: st.n || 3, k: 0, mis: 0, drag: null, prog: 0, fly: [] }; },
    scoop: function (S, r) { r.k++; var a = locPos(S.st.from), b = locPos(S.st.to); r.fly.push({ t: 0, a: a, b: b }); sfx(S, 'scoop'); fx(S, 'plop', b.x, b.y, {}); },
    down: function (S, r, p) { if (dist(p, locPos(S.st.from)) < locR(S, S.st.from) * 1.2) r.drag = { x: p.x, y: p.y, x0: p.x, y0: p.y }; },
    move: function (S, r, p) { if (r.drag) { r.drag.x = p.x; r.drag.y = p.y; } },
    up: function (S, r, p) {
      if (!r.drag) return; var d = r.drag; r.drag = null;
      var moved = Math.abs(p.x - d.x0) + Math.abs(p.y - d.y0);
      if (moved < 14 || dist(p, locPos(S.st.to)) < locR(S, S.st.to) * 1.25) this.scoop(S, r);
      else { r.mis++; fx(S, 'spill', p.x, p.y); say(S, 'Rớt ra ngoài rồi!', 'bad'); sfx(S, 'wrong'); }
    },
    update: function (S, r, dt) {
      r.fly.forEach(function (f) { f.t += dt * 2.5; }); r.fly = r.fly.filter(function (f) { return f.t < 1; });
      r.prog = clamp(r.k / r.n, 0, 1); if (r.k >= r.n && !r.done) { r.done = true; r.q = clamp(1 - 0.15 * r.mis, 0.4, 1); }
    },
    auto: function (S, r, dt) { r.at = (r.at || 0) + dt; if (r.at > 0.35) { r.at = 0; this.scoop(S, r); } },
    hint: function (S, r) { var a = locPos(S.st.from); return { x: a.x, y: a.y, t: 'Kéo từ đây sang ' + (S.st.to === 'tray' ? 'rổ' : S.st.to === 'plate' ? 'đĩa/tô' : 'nồi'), to: locPos(S.st.to) }; },
    label: function (S, r) { return 'Kéo để múc sang (' + r.k + '/' + r.n + ')'; },
    end: function (S, st) {
      var src = cont(S, st.from), dst = cont(S, st.to);
      var ids = st.only ? st.only.slice() : (src ? src.contents.slice() : []);
      // Xương, gừng, hành nướng, sả đập, túi gia vị… ở lại trong nồi, không múc ra tô
      if (!st.only && (st.to === 'plate' || st.to === 'bowl')) ids = ids.filter(function (id) {
        var it = item(S, id), sh = (G.ING[id] || {}).s;
        var aroma = id === 'giavipho' || sh === 'bone' && id !== 'gioheo' || ((sh === 'root' || sh === 'bulb' || sh === 'stalk') && (it.state === 'whole' || it.state === 'clean' || it.state === 'smashed' || it.state === 'peeled'));
        return !aroma;
      });
      ids.forEach(function (id) { place(S, id, st.to === 'tray' ? 'tray' : st.to); });
      if (src && !st.only) {
        if (dst && src.liquid > 0.05) { dst.liquid = Math.max(dst.liquid, Math.min(0.85, src.liquid)); dst.liqCol = dst.liquid > 0.05 && dst !== src ? src.liqCol : dst.liqCol; }
        if (dst && src.glaze) dst.glaze = src.glaze;
        if (dst && src.oil && dst !== S.v[0] && dst !== S.v[1]) dst.oil = Math.max(dst.oil, 0.6);
        src.liquid = st.to === 'tray' ? src.liquid : 0; if (st.to !== 'tray') { src.oil = 0; src.glaze = null; }
      }
    }
  };

  // ---- RẮC / TRANG TRÍ ----
  H.garnish = {
    focus: function () { return F.plate; },
    start: function (S, st) {
      var spots = [], n = st.n || 5;
      for (var i = 0; i < n; i++) { var a = i / n * 6.28 + Math.random() * 0.5, rr = W.plate.r * (0.2 + Math.random() * 0.42); spots.push({ x: W.plate.x + Math.cos(a) * rr, y: W.plate.y + Math.sin(a) * rr, on: true }); }
      return { spots: spots, k: 0, mis: 0, ii: 0, prog: 0 };
    },
    tap: function (S, r, p) {
      var R = BAL.garnish.r * Math.max(0.7, S.D.win), best = null, bd = 1e9;
      r.spots.forEach(function (s) { if (s.on) { var d = dist(s, p); if (d < bd) { bd = d; best = s; } } });
      var st = S.st, id = st.ings[r.ii % st.ings.length];
      if (best && bd < R) { best.on = false; r.k++; r.ii++; S.plate.garnish.push({ id: id, x: best.x, y: best.y }); fx(S, 'sprinkle', best.x, best.y, { ing: id }); sfx(S, 'shake'); }
      else if (dist(p, W.plate) < W.plate.r * 1.3) { r.mis++; say(S, 'Rắc chưa đúng chỗ', 'bad'); }
    },
    down: function (S, r, p) { this.tap(S, r, p); },
    update: function (S, r) { r.prog = r.k / r.spots.length; if (r.k >= r.spots.length && !r.done) { r.done = true; r.q = clamp(r.k / (r.k + r.mis * 0.5), 0.4, 1); } },
    auto: function (S, r, dt, skill) {
      r.at = (r.at || 0) + dt; if (r.at < 0.28) return; r.at = 0;
      var s = r.spots.filter(function (s) { return s.on; })[0]; if (!s) return;
      if (skill < 1 && Math.random() < (1 - skill) * 0.3) this.tap(S, r, { x: s.x + 90, y: s.y + 90 }); else this.tap(S, r, s);
    },
    hint: function (S, r) { var s = r.spots.filter(function (s) { return s.on; })[0]; return s ? { x: s.x, y: s.y, t: 'Chạm vào các vòng tròn trên đĩa' } : null; },
    label: function (S, r) { return 'Chạm vào vòng tròn để rắc (' + r.k + '/' + r.spots.length + ')'; }
  };

  // ---- CUỐN / GÓI (vuốt theo mũi tên) ----
  var DIRN = { up: '⬆️', down: '⬇️', left: '⬅️', right: '➡️' };
  G.DIRN = DIRN;
  H.roll = {
    focus: function () { return F.board; },
    start: function (S, st) { return { n: st.n || 2, k: 0, s: 0, seq: st.seq, mis: 0, p0: null, prog: 0, anim: 0 }; },
    swipe: function (S, r, dir) {
      var exp = r.seq[r.s];
      if (dir === exp) { r.s++; r.anim = 0.3; sfx(S, 'fold'); fx(S, 'spark', W.board.x, W.board.y);
        if (r.s >= r.seq.length) { r.s = 0; r.k++; var it = item(S, S.st.result); it.state = 'rolled'; it.n = r.k; place(S, S.st.result, 'tray'); say(S, 'Cuốn ' + r.k + '/' + r.n + ' đẹp!', 'good'); } }
      else { r.mis++; say(S, 'Sai hướng rồi!', 'bad'); sfx(S, 'wrong'); S.shake = 4; }
    },
    down: function (S, r, p) { r.p0 = p; },
    up: function (S, r, p) {
      if (!r.p0) return; var dx = p.x - r.p0.x, dy = p.y - r.p0.y; r.p0 = null;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 50) return;
      this.swipe(S, r, Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
    },
    key: function (S, r, k, d) { if (d && DIRN[k]) this.swipe(S, r, k); },
    update: function (S, r, dt) { r.anim = Math.max(0, r.anim - dt); r.prog = (r.k + r.s / r.seq.length) / r.n; if (r.k >= r.n && !r.done) { r.done = true; r.q = clamp(1 - 0.12 * r.mis, 0.35, 1); } },
    auto: function (S, r, dt, skill) {
      r.at = (r.at || 0) + dt; if (r.at < 0.3) return; r.at = 0;
      if (skill < 1 && Math.random() < (1 - skill) * 0.2) { this.swipe(S, r, r.seq[r.s] === 'down' ? 'up' : 'down'); return; }
      this.swipe(S, r, r.seq[r.s]);
    },
    showArrow: function (S, r) { return !S.D.hideGuide || r.k === 0 || S.hintOn; },
    hint: function (S, r) { return { x: W.board.x, y: W.board.y, t: 'Vuốt theo hướng ' + DIRN[r.seq[r.s]] }; },
    label: function (S, r) { return this.showArrow(S, r) ? 'Vuốt theo mũi tên ' + DIRN[r.seq[r.s]] + ' (cuốn ' + Math.min(r.k + 1, r.n) + '/' + r.n + ')' : 'Nhớ thứ tự gấp! (cuốn ' + Math.min(r.k + 1, r.n) + '/' + r.n + ')'; }
  };

  /* ---------- 5. BỘ MÁY CHẠY MÓN ---------- */
  var E = G.Engine = {};
  // opts: { tier: ép bậc khó (thử thách), noHelp: cấm gợi ý/tự làm, demo: tự nấu toàn bộ }
  E.newDish = function (rec, opts) {
    opts = opts || {};
    var tier = opts.tier || rec.tier;
    var S = {
      rec: rec, tier: tier, D: BAL.tiers[tier], opts: opts, demo: !!opts.demo,
      idx: -1, st: null, r: null, qs: [], ws: [], autoUsed: false, hints: 0, stepHints: 0, stepAuto: false,
      items: {}, trayOrder: [], v: [null, null],
      bowl: { contents: [], liquid: 0, liqCol: '#cfe8f0', oil: 0 },
      plate: { contents: [], liquid: 0, liqCol: '#cfe8f0', oil: 0, garnish: [], kind: rec.serve },
      kclock: 0, playT: 0, fx: [], sfx: [], msgs: [], shake: 0, ff: false, gap: 0, finished: false, hintOn: false
    };
    E.next(S);
    return S;
  };
  E.next = function (S) {
    S.idx++; S.stepHints = 0; S.stepAuto = false; S.hintOn = false; S.ff = false;
    if (S.idx >= S.rec.steps.length) { E.finish(S); return; }
    S.st = S.rec.steps[S.idx];
    var h = H[S.st.type]; if (!h) throw new Error('Thiếu thao tác: ' + S.st.type);
    S.r = h.start(S, S.st); S.r.prog = S.r.prog || 0;
  };
  E.tick = function (S, dt, skill) {
    if (S.finished) return;
    S.playT += dt; S.shake = Math.max(0, S.shake - dt * 30);
    if (S.gap > 0) { S.gap -= dt; if (S.gap <= 0) E.next(S); return; }
    var h = H[S.st.type], r = S.r;
    if (S.demo || S.stepAuto) { if (h.auto) h.auto(S, r, dt * (S.demo ? 1 : 1.6), S.demo ? 1 : 1); }
    else if (skill !== undefined && h.auto) h.auto(S, r, dt, skill);
    h.update && h.update(S, r, dt);
    if (r.done) E.complete(S);
  };
  E.complete = function (S) {
    var h = H[S.st.type], q = S.r.q === undefined ? 1 : S.r.q;
    q = clamp(q - BAL.hintCost * S.stepHints, 0, 1);
    if (S.stepAuto && !S.demo) { q = Math.min(q, BAL.autoQ); S.autoUsed = true; }
    S.qs.push(q); S.ws.push(BAL.weight[S.st.type] === undefined ? 1 : BAL.weight[S.st.type]); S.kclock += S.st.real;
    if (h.end) h.end(S, S.st, S.r);
    S.lastQ = q;
    S.msgs.push({ t: q >= 0.9 ? 'Tuyệt vời!' : q >= 0.72 ? 'Tốt!' : q >= 0.45 ? 'Tạm được' : 'Chưa ổn…', k: q >= 0.72 ? 'good' : q >= 0.45 ? 'info' : 'bad', big: 1 });
    S.sfx.push(q >= 0.72 ? 'ding' : 'dong');
    S.gap = S.demo ? 0.7 : 0.55;
    S.r.done = false; S.r.completed = true;
  };
  E.finish = function (S) {
    S.finished = true;
    var sw = 0, sq = 0; S.qs.forEach(function (q, i) { sw += S.ws[i]; sq += S.ws[i] * q; });
    var avg = sw > 0 ? sq / sw : 1;
    S.avg = avg;
    S.stars = avg >= BAL.star.three && !S.autoUsed ? 3 : avg >= BAL.star.two ? 2 : 1;
  };
  E.clockNow = function (S) { return S.kclock + (S.r && !S.r.completed ? (S.r.prog || 0) * S.st.real : 0); };
  E.hint = function (S) { if (S.opts.noHelp || S.finished) return null; S.stepHints++; S.hints++; S.hintOn = true; var h = H[S.st.type]; return h.hint ? h.hint(S, S.r) : null; };
  E.autoStep = function (S) { if (S.opts.noHelp || S.finished) return false; S.stepAuto = true; return true; };
  E.input = function (S, kind, p) { if (S.demo || S.stepAuto || S.gap > 0 || S.finished) return; var h = H[S.st.type]; if (h[kind]) h[kind](S, S.r, p); };
  E.key = function (S, k, d) { if (S.demo || S.stepAuto || S.gap > 0 || S.finished) return; var h = H[S.st.type]; if (h.key) h.key(S, S.r, k, d); };
  E.btns = function (S) { if (S.finished || S.gap > 0 || S.demo || S.stepAuto) return []; var h = H[S.st.type]; return h.btns ? h.btns(S, S.r) : []; };
  E.btn = function (S, id, d) { if (S.demo || S.stepAuto || S.gap > 0) return; var h = H[S.st.type]; if (id === 'ff') { S.ff = d; return; } if (h.btn) h.btn(S, S.r, id, d); };
  E.focus = function (S) { var h = H[S.st.type]; return h.focus ? h.focus(S, S.st, S.r) : F.board; };
  E.label = function (S) { var h = H[S.st.type]; return h.label ? h.label(S, S.r) : ''; };
  // Thời gian chơi chuẩn ước tính (giây) – dùng cho giới hạn Mâm cơm
  E.parTime = function (rec) {
    return rec.steps.reduce(function (a, s) {
      var t = { wash: 4, wait: 3.5, peel: 3.5, slice: 1 + 0.7 * (s.n || 6), mince: 6, smash: 2.5, marinate: 9, pour: 2.6 * (s.items ? s.items.length : 1), stove: 2,
        fry: 5 * (s.sides || 1), stir: 7.5, simmer: 8, add: 1.2 * (s.ings ? s.ings.length : 1) + 1, mix: 3, transfer: 3, garnish: 4, roll: 5 * (s.n || 2) }[s.type] || 4;
      return a + t + 2.5; // + thời gian đọc hướng dẫn, chuyển cảnh
    }, 0);
  };
})();
