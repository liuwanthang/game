/* =========================================================================
   BẾP NHÀ VIỆT – game.js
   Điều phối: lưu tiến trình, âm thanh, camera, vòng lặp vẽ, thực đơn,
   giao diện khi nấu, kết quả, Mâm cơm, Thử thách hôm nay, điều khiển.
   ========================================================================= */
(function () {
  'use strict';
  var G = window.BNV, E = G.Engine, D = G.Draw, SD = G.StepDraw, W = G.W, BAL = G.BAL;
  var $ = function (id) { return document.getElementById(id); };

  /* ---------- 1. LƯU TIẾN TRÌNH (localStorage, tiền tố "bnv_") ---------- */
  var KEY = 'bnv_save';
  var save = { stars: {}, best: {}, mam: {}, daily: {}, cooked: 0, realSec: 0, sound: true, how: false };
  function load() { try { var s = localStorage.getItem(KEY); if (s) { var o = JSON.parse(s); for (var k in o) save[k] = o[k]; } } catch (e) { } }
  function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { } }
  load();
  function totalStars() { var n = 0; for (var k in save.stars) n += save.stars[k] || 0; return n; }
  function rankName() { var s = totalStars(), r = BAL.ranks[0][1]; BAL.ranks.forEach(function (x) { if (s >= x[0]) r = x[1]; }); return r; }
  function unlocked(rec) { return totalStars() >= BAL.unlock[rec.tier]; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }

  /* ---------- 2. ÂM THANH (tổng hợp bằng WebAudio, không cần file) ---------- */
  var AC = null, noiseBuf = null, loops = {};
  function audio() {
    if (AC || !save.sound) return AC;
    try {
      AC = new (window.AudioContext || window.webkitAudioContext)();
      noiseBuf = AC.createBuffer(1, AC.sampleRate * 1.5, AC.sampleRate);
      var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      ['sizzle', 'boil', 'pour'].forEach(function (k) {
        var src = AC.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
        var f = AC.createBiquadFilter(); f.type = k === 'sizzle' ? 'highpass' : 'bandpass'; f.frequency.value = k === 'sizzle' ? 3000 : k === 'boil' ? 400 : 900; f.Q.value = k === 'boil' ? 3 : 0.8;
        var g = AC.createGain(); g.gain.value = 0; src.connect(f); f.connect(g); g.connect(AC.destination); src.start();
        loops[k] = { g: g, want: 0 };
      });
    } catch (e) { AC = null; }
    return AC;
  }
  function tone(f, dur, type, vol, f2) {
    if (!AC || !save.sound) return; var t = AC.currentTime;
    var o = AC.createOscillator(), g = AC.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol || 0.15, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur); o.connect(g); g.connect(AC.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, type) {
    if (!AC || !save.sound) return; var t = AC.currentTime;
    var s = AC.createBufferSource(); s.buffer = noiseBuf; var f = AC.createBiquadFilter(); f.type = type || 'bandpass'; f.frequency.value = freq || 1000;
    var g = AC.createGain(); g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(AC.destination); s.start(t, Math.random()); s.stop(t + dur + 0.02);
  }
  var lastS = {};
  var SFX = {
    knife: function () { noise(0.08, 0.35, 2500); tone(180, 0.06, 'triangle', 0.15); }, chop: function () { noise(0.06, 0.4, 1200); tone(120, 0.08, 'square', 0.08); },
    thud: function () { tone(90, 0.18, 'sine', 0.4, 50); noise(0.1, 0.3, 500); }, crack: function () { noise(0.05, 0.4, 3000); tone(600, 0.05, 'square', 0.05); },
    shake: function () { noise(0.12, 0.12, 6000, 'highpass'); }, peel: function () { noise(0.1, 0.15, 4000); }, scrub: function () { noise(0.08, 0.06, 2000); },
    click: function () { tone(1200, 0.03, 'square', 0.08); }, off: function () { tone(500, 0.05, 'square', 0.06); }, clank: function () { tone(320, 0.25, 'triangle', 0.18); tone(640, 0.2, 'sine', 0.08); },
    ding: function () { tone(880, 0.3, 'sine', 0.12); setTimeout(function () { tone(1320, 0.35, 'sine', 0.1); }, 90); }, dong: function () { tone(330, 0.3, 'sine', 0.12); },
    wrong: function () { tone(220, 0.18, 'sawtooth', 0.07, 160); }, alert: function () { tone(740, 0.12, 'square', 0.07); setTimeout(function () { tone(740, 0.12, 'square', 0.07); }, 150); },
    good: function () { tone(660, 0.12, 'sine', 0.1, 990); }, plop: function () { tone(300, 0.12, 'sine', 0.2, 120); }, scoop: function () { tone(260, 0.15, 'sine', 0.14, 160); noise(0.12, 0.08, 800); },
    flip: function () { noise(0.15, 0.2, 2500); tone(400, 0.1, 'sine', 0.08, 700); }, fold: function () { noise(0.1, 0.1, 1500); }, stir: function () { noise(0.06, 0.05, 1800); },
    squish: function () { noise(0.08, 0.08, 600); }, whisk: function () { noise(0.05, 0.06, 3500); }, skim: function () { tone(500, 0.1, 'sine', 0.1, 300); }, done: function () { tone(990, 0.15, 'sine', 0.1); }
  };
  function playSfx(list) {
    var want = { sizzle: 0, boil: 0, pour: 0 };
    list.forEach(function (k) {
      if (want[k] !== undefined) { want[k] = 1; return; }
      var now = performance.now(); if (lastS[k] && now - lastS[k] < 60) return; lastS[k] = now;
      if (SFX[k]) SFX[k]();
    });
    if (!AC) return;
    for (var k in loops) { var tgt = save.sound ? want[k] * (k === 'sizzle' ? 0.05 : k === 'boil' ? 0.09 : 0.06) : 0; loops[k].g.gain.setTargetAtTime(tgt, AC.currentTime, 0.08); }
  }

  /* ---------- 3. CANVAS & CAMERA ---------- */
  var cv = $('cv'), ctx = cv.getContext('2d');
  var VW = 0, VH = 0, DPR = 1, view = { x: 0, y: 0, w: 100, h: 100 };
  var cam = { cx: 800, cy: 500, z: 0.5 }, camT = { cx: 800, cy: 500, z: 0.5 };
  var mode = 'title', S = null, sky = 'trua', titleT = 0;
  function resize() {
    DPR = Math.min(window.devicePixelRatio || 1, 2.5);
    VW = window.innerWidth; VH = window.innerHeight;
    cv.width = Math.round(VW * DPR); cv.height = Math.round(VH * DPR);
    document.body.classList.toggle('land', VW > VH && VH < 560);
    layoutHud(); computeView();
  }
  function layoutHud() {
    var top = $('hudTop').offsetHeight;
    $('instr').style.top = top + 'px';
  }
  function computeView() {
    var land = document.body.classList.contains('land');
    if (mode === 'cook' && !$('hud').classList.contains('hidden')) {
      var top = $('hudTop').offsetHeight + $('instr').offsetHeight + 4;
      var bot = land ? 0 : $('actbar').offsetHeight;
      var right = land ? $('actbar').offsetWidth : 0;
      if (land) top = $('hudTop').offsetHeight + $('instr').offsetHeight;
      view = { x: 0, y: top, w: VW - right, h: Math.max(120, VH - top - bot) };
    } else view = { x: 0, y: 0, w: VW, h: VH };
    $('toasts').style.top = (view.y + Math.min(90, view.h * 0.12)) + 'px';
  }
  function focusOn(rect, instant) {
    var fw = rect[2] * 1.06, fh = rect[3] * 1.06;
    var port = view.w < view.h, minW = port ? 360 : Math.min(820, 480 + view.w * 0.2), minH = port ? 360 : Math.min(540, 340 + view.h * 0.15);
    var z = Math.min(view.w / Math.max(fw, minW), view.h / Math.max(fh, minH));
    z = Math.min(z, view.w / fw, view.h / fh);
    var cx = rect[0] + rect[2] / 2, cy = rect[1] + rect[3] / 2;
    var hw = view.w / z / 2, hh = view.h / z / 2;
    cx = hw * 2 >= W.w ? W.w / 2 : Math.max(hw, Math.min(W.w - hw, cx));
    cy = hh * 2 >= W.h ? W.h / 2 : Math.max(hh, Math.min(W.h - hh, cy));
    camT = { cx: cx, cy: cy, z: z };
    if (instant) cam = { cx: cx, cy: cy, z: z };
  }
  function toWorld(sx, sy) { return { x: cam.cx + (sx - (view.x + view.w / 2)) / cam.z, y: cam.cy + (sy - (view.y + view.h / 2)) / cam.z }; }
  function toScreen(wx, wy) { return { x: view.x + view.w / 2 + (wx - cam.cx) * cam.z, y: view.y + view.h / 2 + (wy - cam.cy) * cam.z, z: cam.z }; }

  /* ---------- 4. VÒNG LẶP ---------- */
  var last = performance.now(), T = 0, demoSpeed = 1, bgT = 0;
  function frame(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
    if (mode === 'cook' && S && !paused) {
      var steps = S.demo ? demoSpeed : 1;
      for (var i = 0; i < steps; i++) E.tick(S, dt);
      afterTick(dt);
    }
    if (mode !== 'cook') { titleT += dt; var a = titleT * 0.08; focusOn(mode === 'title' ? [250 + Math.sin(a) * 250, 0, 1100, 760] : [300 + Math.sin(a) * 300, 250, 1000, 700]); }
    var k = 1 - Math.pow(0.0015, dt);
    cam.cx += (camT.cx - cam.cx) * k; cam.cy += (camT.cy - cam.cy) * k; cam.z += (camT.z - cam.z) * k;
    if (mode === 'cook' && S) {
      S.v.forEach(function (v, i) {
        if (!v || !v.heat) return; var b = W.burners[i];
        if (v.liquid > 0.1 && Math.random() < 0.08 * v.heat) D.spawn({ k: 'steam', x: b.x, y: b.y });
        else if (v.liquid <= 0.1 && (v.oil || v.contents.length) && Math.random() < 0.05 * v.heat) D.spawn({ k: 'sizzle', x: b.x, y: b.y });
      });
      if (S.gap > 0 && !S._spk) { S._spk = true; if (S.lastQ >= 0.9 && !S.demo) { var f = E.focus(S); D.spawn({ k: 'spark', x: f[0] + f[2] / 2, y: f[1] + f[3] / 2 }); } }
      if (S.gap <= 0) S._spk = false;
    }
    D.stepParts(dt);
    render();
    requestAnimationFrame(frame);
  }
  function render() {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.fillStyle = '#2a1a0e'; ctx.fillRect(0, 0, VW, VH);
    var sh = S && S.shake ? (Math.random() - 0.5) * S.shake : 0;
    var ox = view.x + view.w / 2 - cam.cx * cam.z + sh, oy = view.y + view.h / 2 - cam.cy * cam.z + sh;
    ctx.setTransform(DPR * cam.z, 0, 0, DPR * cam.z, DPR * ox, DPR * oy);
    D.drawSky(ctx, sky, T, cam.cx);
    var settled = Math.abs(cam.z - camT.z) < 0.01;
    if (settled || !bgT) { bgT = 1; }
    var bg = D.getBG(settled ? cam.z * DPR : (D._lastBGS || cam.z * DPR)); if (settled) D._lastBGS = cam.z * DPR;
    ctx.drawImage(bg, 0, 0, W.w, W.h);
    D.scene(ctx, mode === 'cook' ? S : null, T);
    if (mode === 'cook' && S && !S.finished && S.gap <= 0 && SD[S.st.type]) SD[S.st.type](ctx, S, S.r, T);
    if (mode === 'cook' && S && S.hintOn && hintT > 0 && !S.finished && S.gap <= 0) { var h = G.STEPS[S.st.type].hint(S, S.r); if (h) D.hand(ctx, h.x, h.y, T); }
    D.drawParts(ctx);
    D.motes(ctx, sky, T);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    D.lighting(ctx, sky, T, toScreen, VW, VH, mode === 'cook' ? S : null);
    D.vignette(ctx, VW, VH, sky);
    if (mode === 'title') titleArt();
  }
  // Màn tiêu đề: bà nội đầu bếp + tô phở bốc khói
  var phoS = { items: { banhpho: { state: 'whole', cook: 0 }, thitbo: { state: 'sliced', cook: 0.3 }, bonam: { state: 'sliced', cook: 0.7 } },
    plate: { kind: 'to', liquid: 0.8, liqCol: '#e3c68c', contents: ['banhpho', 'thitbo', 'bonam'], garnish: [{ id: 'hanhla', x: 790, y: 830 }, { id: 'ngo', x: 840, y: 860 }, { id: 'hanhla', x: 820, y: 805 }, { id: 'ot', x: 780, y: 870 }] } };
  function titleArt() {
    var s = Math.max(0.55, Math.min(1.25, Math.min(VW, VH) / 700)), land = VW > VH;
    var cx = land ? VW * 0.5 - Math.min(330, VW * 0.34) : VW * 0.2, cy = VH - 135 * s;
    D.chef(ctx, cx, cy, s, T);
    var bx = land ? VW * 0.5 + Math.min(340, VW * 0.35) : VW * 0.8, by = VH - 95 * s;
    D.plateArea(ctx, phoS, T, bx, by, 0.75 * s);
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var i = 0; i < 4; i++) { var f = ((T * 0.35 + i / 4) % 1), x = bx + Math.sin(T * 1.3 + i * 2) * 18 * s, y = by - 40 * s - f * 160 * s;
      ctx.fillStyle = 'rgba(255,255,255,' + (0.16 * (1 - f)) + ')'; D.circ(ctx, x, y, (18 + f * 30) * s); ctx.fill(); }
    ctx.restore();
  }

  /* ---------- 5. THÔNG BÁO NỔI ---------- */
  var lastToast = '', lastToastT = 0;
  function toast(t, k, big) {
    var now = performance.now(); if (t === lastToast && now - lastToastT < 900) return; lastToast = t; lastToastT = now;
    var box = $('toasts'); while (box.children.length > 2) box.removeChild(box.firstChild);
    var el = document.createElement('div'); el.className = 'toast ' + (k || '') + (big ? ' big' : ''); el.textContent = t; box.appendChild(el);
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, 1650);
  }

  /* ---------- 6. THỰC ĐƠN ---------- */
  var tab = 'sang';
  function showScreen(id) { ['title', 'menu', 'hud'].forEach(function (x) { $(x).classList.toggle('hidden', x !== id); }); }
  function fmtTime(sec) { var m = Math.round(sec / 60); if (m >= 60) return Math.floor(m / 60) + ' giờ' + (m % 60 ? ' ' + (m % 60) + ' phút' : ''); return m + ' phút'; }
  function starStr(n) { return '★★★'.slice(0, n) + '☆☆☆'.slice(0, 3 - n); }
  function openMenu(t) {
    mode = 'menu'; if (t) tab = t; showScreen('menu'); sky = tab === 'mam' ? 'trua' : (G.MEALS.filter(function (m) { return m.id === tab; })[0] || { sky: 'trua' }).sky;
    $('mRank').textContent = rankName(); $('mStars').textContent = '⭐ ' + totalStars() + '/150 · Đã nấu ' + save.cooked + ' lần';
    $('mSound').textContent = save.sound ? '🔊' : '🔇';
    var tabs = G.MEALS.map(function (m) { return [m.id, m.icon + ' ' + m.ten]; }).concat([['mam', '🍱 Mâm cơm']]);
    $('tabs').innerHTML = tabs.map(function (x) { return '<button class="tab' + (x[0] === tab ? ' on' : '') + '" data-t="' + x[0] + '">' + x[1] + '</button>'; }).join('');
    var h = '';
    if (tab === 'mam') {
      h += '<div class="sect">Nấu liền 3 món cho cả mâm, kịp giờ để được 3 sao</div>';
      G.MAM.forEach(function (m) {
        var ok = m.dishes.every(function (id) { return save.stars[id] > 0; }), st = save.mam[m.id] || 0;
        h += '<button class="dish' + (ok ? '' : ' lock') + '" data-mam="' + m.id + '"><span class="ic">🍱</span><span class="st">' + starStr(st) + '</span><b>' + m.ten + '</b><div class="meta">' +
          m.dishes.map(function (id) { return '<span class="tag">' + G.RECIPE[id].name + '</span>'; }).join('') + (ok ? '' : '<span class="tag">Nấu mỗi món ít nhất 1 lần để mở</span>') + '</div></button>';
      });
    } else {
      var dk = today(), dr = dailyRecipe();
      if (dr && tab === dr.meal) h += '<button class="dish daily" data-daily="1"><span class="ic">👨‍🍳</span><span class="st">' + (save.daily[dk] ? starStr(save.daily[dk]) : 'MỚI') + '</span><b>Thử thách hôm nay: ' + dr.name + '</b><div class="meta"><span class="tag t5">Bếp trưởng</span><span>Không gợi ý, không tự làm</span></div></button>';
      var list = G.RECIPES.filter(function (r) { return r.meal === tab; });
      var cur = 0;
      list.forEach(function (r) {
        if (r.tier !== cur) { cur = r.tier; h += '<div class="sect">Bậc ' + r.tier + ' · ' + BAL.tiers[r.tier].ten + (BAL.unlock[r.tier] > totalStars() ? ' – cần ' + BAL.unlock[r.tier] + ' ⭐' : '') + '</div>'; }
        var ok = unlocked(r), st = save.stars[r.id] || 0;
        h += '<button class="dish' + (ok ? '' : ' lock') + '" data-id="' + r.id + '"><span class="ic">' + r.icon + '</span><span class="st">' + starStr(st) + '</span><b>' + r.name + '</b><div class="meta"><span class="tag t' + r.tier + '">' + BAL.tiers[r.tier].ten + '</span><span class="tag">⏱ ' + fmtTime(r.realTotal) + '</span><span class="tag">' + r.steps.length + ' bước</span></div></button>';
      });
    }
    $('grid').innerHTML = h; $('grid').scrollTop = 0;
  }
  $('tabs').addEventListener('click', function (e) { var b = e.target.closest('.tab'); if (b) openMenu(b.getAttribute('data-t')); });
  $('grid').addEventListener('click', function (e) {
    var b = e.target.closest('.dish'); if (!b) return; audio();
    if (b.getAttribute('data-daily')) return openRecipe(dailyRecipe(), { daily: true });
    var m = b.getAttribute('data-mam'); if (m) return openMam(m);
    openRecipe(G.RECIPE[b.getAttribute('data-id')]);
  });
  $('mBack').onclick = function () { mode = 'title'; showScreen('title'); updateTitle(); };
  $('mSound').onclick = function () { save.sound = !save.sound; store(); $('mSound').textContent = save.sound ? '🔊' : '🔇'; if (save.sound) audio(); playSfx([]); };

  function recipeHTML(r) {
    var h = '<h2>' + r.icon + ' ' + r.name + '</h2><div class="info"><span class="tag t' + r.tier + '">' + BAL.tiers[r.tier].ten + '</span><span class="tag">🍽 ' + r.serves + ' người</span><span class="tag">⏱ ' + fmtTime(r.realTotal) + '</span><span class="tag">' + r.steps.length + ' bước</span></div>';
    h += '<p>' + r.desc + '</p><h3>Nguyên liệu</h3><ul class="ings">' + r.ing.map(function (a) { return '<li><span>' + G.N(a[0]).charAt(0).toUpperCase() + G.N(a[0]).slice(1) + '</span><span>' + a[1] + '</span></li>'; }).join('') + '</ul>';
    h += '<h3>Cách làm</h3><ol class="steps">' + r.steps.map(function (s) { return '<li>' + s.text + (s.real >= 120 ? ' <em>(' + fmtTime(s.real) + ')</em>' : '') + '</li>'; }).join('') + '</ol>';
    h += '<h3>Mẹo của bà</h3><ul class="tips">' + r.tips.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul>';
    return h;
  }
  function openRecipe(r, o) {
    o = o || {};
    var ok = o.daily || unlocked(r), st = save.stars[r.id] || 0;
    var h = '<button class="x" data-x>✕</button>' + recipeHTML(r);
    if (o.daily) h = '<button class="x" data-x>✕</button><h2>👨‍🍳 Thử thách hôm nay</h2><p><b>' + r.name + '</b> ở mức <b>Bếp trưởng</b>: lửa nhanh hơn, vùng canh hẹp hơn, nhiều sự cố hơn và không có Gợi ý / Tự làm. Mỗi ngày một món mới.</p>' + recipeHTML(r).replace(/<h2>.*?<\/h2>/, '');
    h += '<div class="row">' + (ok ? '<button class="btn red big" data-go>🍳 Vào bếp</button>' + (o.daily ? '' : '<button class="btn" data-demo>👀 Xem mẫu</button>') : '<button class="btn" disabled>🔒 Cần ' + BAL.unlock[r.tier] + ' ⭐ (đang có ' + totalStars() + ')</button>') + '</div>';
    if (st && !o.daily) h += '<p style="text-align:center;margin-top:10px">Kỷ lục: ' + starStr(st) + ' · ' + Math.round((save.best[r.id] || 0) * 100) + '%</p>';
    $('recipeCard').innerHTML = h; $('recipe').classList.remove('hidden');
    $('recipeCard').scrollTop = 0;
    $('recipeCard').onclick = function (e) {
      if (e.target.closest('[data-x]')) return $('recipe').classList.add('hidden');
      if (e.target.closest('[data-go]')) { $('recipe').classList.add('hidden'); startCook(r, o.daily ? { tier: 5, noHelp: true, daily: true } : {}); }
      if (e.target.closest('[data-demo]')) { $('recipe').classList.add('hidden'); startCook(r, { demo: true }); }
    };
  }

  /* ---------- 7. THỬ THÁCH HÔM NAY ---------- */
  function dailyRecipe() {
    var list = G.RECIPES.filter(unlocked); if (!list.length) return null;
    var h = D.hash(today()); return list[h % list.length];
  }

  /* ---------- 8. MÂM CƠM ---------- */
  var mam = null;
  function openMam(id) {
    var m = G.MAM.filter(function (x) { return x.id === id; })[0];
    var ok = m.dishes.every(function (d) { return save.stars[d] > 0; });
    var lim = m.dishes.reduce(function (a, d) { return a + E.parTime(G.RECIPE[d]); }, 0) * BAL.mam.timeMul;
    var h = '<button class="x" data-x>✕</button><h2>🍱 ' + m.ten + '</h2><p>Nấu liền ' + m.dishes.length + ' món cho cả mâm. Hoàn thành trong <b>' + Math.ceil(lim / 60) + ' phút chơi</b> để được sao thứ ba.</p><ol class="steps">' +
      m.dishes.map(function (d) { var r = G.RECIPE[d]; return '<li>' + r.icon + ' ' + r.name + ' <em>(' + starStr(save.stars[d] || 0) + ')</em></li>'; }).join('') + '</ol>';
    h += '<div class="row">' + (ok ? '<button class="btn red big" data-go>🍳 Bắt đầu</button>' : '<button class="btn" disabled>🔒 Nấu mỗi món ít nhất 1 lần</button>') + '</div>';
    $('recipeCard').innerHTML = h; $('recipe').classList.remove('hidden');
    $('recipeCard').onclick = function (e) {
      if (e.target.closest('[data-x]')) return $('recipe').classList.add('hidden');
      if (e.target.closest('[data-go]')) { $('recipe').classList.add('hidden'); mam = { m: m, i: 0, qs: [], lim: lim, t: 0, auto: false }; startCook(G.RECIPE[m.dishes[0]], { mam: true }); }
    };
  }

  /* ---------- 9. NẤU ---------- */
  var paused = false, hintT = 0, btnSig = '', lastIdx = -1;
  function startCook(rec, opts) {
    audio();
    if (!opts.mam) mam = null;
    S = E.newDish(rec, opts); mode = 'cook'; paused = false; lastIdx = -1; btnSig = ''; $('acts').innerHTML = ''; $('toasts').innerHTML = '';
    sky = (G.MEALS.filter(function (m) { return m.id === rec.meal; })[0] || {}).sky || 'trua';
    D.parts.length = 0;
    showScreen('hud');
    $('demoBar').classList.toggle('hidden', !S.demo);
    $('actbar').classList.toggle('hidden', !!S.demo);
    $('tHint').disabled = $('tAuto').disabled = !!opts.noHelp;
    $('hName').textContent = (opts.daily ? '👨‍🍳 ' : mam ? '🍱 ' + (mam.i + 1) + '/' + mam.m.dishes.length + ' · ' : '') + rec.name;
    resize(); onStep(); focusOn(E.focus(S), true);
    if (!save.how && !S.demo) { showHow(); }
  }
  function onStep() {
    var st = S.st;
    $('iNum').textContent = (S.idx + 1) + '/' + S.rec.steps.length;
    $('iText').textContent = st.text;
    $('hProg').style.width = (S.idx / S.rec.steps.length * 100) + '%';
    layoutHud(); computeView(); focusOn(E.focus(S));
    hintT = 0;
  }
  function afterTick(dt) {
    if (S.idx !== lastIdx && !S.finished) { lastIdx = S.idx; onStep(); }
    if (S.st && S.st.type === 'add' && !S.finished) focusOn(E.focus(S));
    // chữ hướng dẫn thao tác
    if (!S.finished) { var lab = S.gap > 0 ? '' : S.stepAuto ? '🤖 Đang tự làm bước này…' : E.label(S); if ($('iLab').textContent !== lab) $('iLab').textContent = lab; }
    var sec = E.clockNow(S); $('hClock').textContent = '⏱ ' + clockStr(sec);
    if (mam) { mam.t += dt; var left = mam.lim - mam.t; $("hClock").textContent = "🍱 " + (left < 0 ? "-" : "") + Math.floor(Math.abs(left) / 60) + ":" + ("0" + Math.floor(Math.abs(left) % 60)).slice(-2); $("hClock").classList.toggle("warn", left < 60); } else $("hClock").classList.remove("warn");
    // nút thao tác
    var bs = E.btns(S), sig = bs.map(function (b) { return b.id + b.label; }).join('|');
    if (sig !== btnSig) { btnSig = sig; buildBtns(bs); }
    S.msgs.forEach(function (m) { toast(m.t, m.k, m.big); }); S.msgs.length = 0;
    S.fx.forEach(function (e) { D.spawn(e); }); S.fx.length = 0;
    playSfx(S.sfx); S.sfx.length = 0;
    if (hintT > 0) { hintT -= dt; if (hintT <= 0) S.hintOn = false; }
    if (S.finished && !S.shown) { S.shown = true; setTimeout(finishDish, 600); }
  }
  function clockStr(sec) { var h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60; return h ? h + ' giờ ' + (m < 10 ? '0' : '') + m + "'" : m + ' phút'; }
  function buildBtns(bs) {
    var box = $('acts'); box.innerHTML = '';
    bs.forEach(function (b) {
      var el = document.createElement('button'); el.className = 'act' + (b.hold ? ' hold' : ''); el.textContent = b.label;
      var dn = function (e) { e.preventDefault(); audio(); el.classList.add('on'); E.btn(S, b.id, true); if (!b.hold) setTimeout(function () { el.classList.remove('on'); }, 120); };
      var up = function (e) { el.classList.remove('on'); if (b.hold) E.btn(S, b.id, false); };
      el.addEventListener('pointerdown', dn); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('pointerleave', function () { if (b.hold && el.classList.contains('on')) up(); });
      box.appendChild(el);
    });
    layoutHud(); computeView();
  }
  $('tHint').onclick = function () { if (!S || S.finished) return; var h = E.hint(S); if (h) { hintT = 3.2; toast('💡 ' + h.t, 'info'); } };
  $('tAuto').onclick = function () {
    if (!S || S.finished || S.stepAuto) return;
    if (E.autoStep(S)) toast('🤖 Tự làm bước này (món tối đa 2 sao)', 'info');
  };
  $('hBook').onclick = function () { if (!S) return; paused = true; showModal('<button class="x" data-x>✕</button>' + recipeHTML(S.rec).replace('<ol class="steps">', '<ol class="steps" start="1">'), function () { paused = false; }); markStep(); };
  function markStep() { var li = $('modalCard').querySelectorAll('.steps li')[S.idx]; if (li) { li.style.background = '#ffe9a8'; li.style.fontWeight = '800'; li.scrollIntoView({ block: 'center' }); } }
  $('hPause').onclick = function () {
    if (!S) return; paused = true;
    showModal('<h2>⏸ Tạm dừng</h2><p>' + S.rec.name + ' – bước ' + (S.idx + 1) + '/' + S.rec.steps.length + '</p><div class="row"><button class="btn red" data-c>▶ Nấu tiếp</button><button class="btn" data-r>↺ Nấu lại</button><button class="btn" data-m>📋 Thực đơn</button></div><div class="row"><button class="btn small" data-s>' + (save.sound ? '🔊 Tắt tiếng' : '🔇 Bật tiếng') + '</button><button class="btn small" data-h>❓ Cách chơi</button></div>', function () { paused = false; }, function (e) {
      if (e.target.closest('[data-c]')) closeModal();
      if (e.target.closest('[data-r]')) { closeModal(); startCook(S.rec, S.opts); }
      if (e.target.closest('[data-m]')) { closeModal(); quitCook(); }
      if (e.target.closest('[data-s]')) { save.sound = !save.sound; store(); if (save.sound) audio(); playSfx([]); e.target.textContent = save.sound ? '🔊 Tắt tiếng' : '🔇 Bật tiếng'; }
      if (e.target.closest('[data-h]')) { showHow(function () { paused = false; }); }
    });
  };
  $('dSpeed').onclick = function () { demoSpeed = demoSpeed === 1 ? 2 : demoSpeed === 2 ? 4 : 1; $('dSpeed').textContent = 'x' + demoSpeed; };
  $('dExit').onclick = function () { quitCook(); };
  function quitCook() { mode = 'menu'; S = null; mam = null; playSfx([]); openMenu(); }

  var modalClose = null;
  function showModal(html, onClose, onClick) {
    $('modalCard').innerHTML = html; $('modal').classList.remove('hidden'); modalClose = onClose;
    $('modalCard').onclick = function (e) { if (e.target.closest('[data-x]')) return closeModal(); if (onClick) onClick(e); };
  }
  function closeModal() { $('modal').classList.add('hidden'); var f = modalClose; modalClose = null; if (f) f(); }
  function showHow(after) {
    paused = true;
    showModal('<h2>❓ Cách chơi</h2><p>Làm lần lượt từng bước như nấu thật. Dòng chữ trên cùng là việc cần làm, dòng nhỏ bên dưới chỉ cách thao tác.</p><ul class="tips">' +
      '<li><b>Rửa, trộn, đảo:</b> kéo qua lại hoặc kéo vòng tròn.</li><li><b>Thái:</b> vuốt dọc từ trên xuống đúng vạch. <b>Chặt:</b> chạm đúng vạch.</li><li><b>Băm:</b> chạm liên tục thật nhanh.</li>' +
      '<li><b>Nêm, rót:</b> giữ để rót, thả tay khi mực chạm vùng xanh.</li><li><b>Phi, chiên:</b> canh màu vàng rồi bấm Lật / Xong, đừng để cháy.</li><li><b>Ninh, kho:</b> giữ ⏩ để tua nhanh, xử lý kịp sự cố: hớt bọt, nhỏ lửa, thêm nước, khuấy.</li>' +
      '<li><b>💡 Gợi ý</b> chỉ chỗ cần làm (trừ chút điểm). <b>🤖 Tự làm</b> làm hộ một bước (món đó tối đa 2 sao).</li><li>Máy tính: chuột để thao tác, phím <b>Space</b> cho nút chính, phím mũi tên khi cuốn, <b>H</b> để gợi ý.</li></ul>' +
      '<p>15 món bậc Dễ để làm quen. Từ bậc Vừa trở đi lửa nhanh hơn, vùng canh hẹp hơn, có gia vị gây nhiễu và sự cố bất ngờ; bậc Khó còn ẩn vạch hướng dẫn.</p><div class="row"><button class="btn red" data-x>Đã hiểu!</button></div>',
      function () { save.how = true; store(); paused = false; if (after) after(); });
  }

  /* ---------- 10. KẾT QUẢ ---------- */
  var REMARK = { 3: ['Ngon hết sẩy! Bà chấm điểm tuyệt đối.', 'Chuẩn vị nhà mình, cả nhà ăn sạch nồi!', 'Tay nghề này mở quán được rồi đấy!'],
    2: ['Ngon rồi, thêm chút khéo tay là hoàn hảo.', 'Cả nhà khen ngon, nhưng bà biết con làm được hơn.', 'Được đấy! Chú ý canh lửa thêm chút nhé.'],
    1: ['Ăn được, nhưng lần sau cẩn thận hơn nhé.', 'Không sao, nấu nhiều sẽ quen tay.', 'Thử lại nào, bà tin con!'] };
  function finishDish() {
    var r = S.rec, stars = S.stars, pct = Math.round(S.avg * 100);
    if (S.demo) { showModal('<h2>👀 Xem mẫu xong</h2><p>Đã xem cách nấu <b>' + r.name + '</b>. Thử tự tay nấu nhé!</p><div class="row"><button class="btn red" data-go>🍳 Tự nấu</button><button class="btn" data-m>📋 Thực đơn</button></div>', null, function (e) { if (e.target.closest('[data-go]')) { closeModal(); startCook(r, {}); } if (e.target.closest('[data-m]')) { closeModal(); quitCook(); } }); return; }
    save.cooked++; save.realSec += S.kclock;
    var newRec = false;
    if (S.opts.daily) { var dk = today(); save.daily[dk] = Math.max(save.daily[dk] || 0, stars); }
    else { if (stars > (save.stars[r.id] || 0)) { save.stars[r.id] = stars; newRec = true; } if (S.avg > (save.best[r.id] || 0)) save.best[r.id] = S.avg; }
    store();
    if (mam) { mam.qs.push(S.avg); mam.i++; if (mam.auto === false && S.autoUsed) mam.auto = true; }
    var h = '<h2>' + r.icon + ' ' + r.name + '</h2><div class="big-stars">' + [1, 2, 3].map(function (i) { return '<span class="' + (i <= stars ? '' : 'off') + '">⭐</span>'; }).join('') + '</div>';
    h += '<div class="res"><div>Chất lượng<b>' + pct + '%</b></div><div>Thời gian nấu thật<b>' + fmtTime(S.kclock) + '</b></div><div>Thời gian chơi<b>' + Math.floor(S.playT / 60) + ' phút ' + Math.round(S.playT % 60) + ' giây</b></div><div>Trợ giúp<b>' + S.hints + ' gợi ý' + (S.autoUsed ? ' · có tự làm' : '') + '</b></div></div>';
    h += '<div class="quote"><canvas id="chefMini" width="90" height="90"></canvas><span>' + pick(REMARK[stars]) + (newRec ? ' <b>(Kỷ lục mới!)</b>' : '') + (S.autoUsed && S.avg >= BAL.star.three ? ' <i>Tự làm nên tối đa 2 sao.</i>' : '') + '</span></div>';
    if (mam && mam.i < mam.m.dishes.length) {
      h += '<div class="row"><button class="btn red big" data-next>➡ Món ' + (mam.i + 1) + ': ' + G.RECIPE[mam.m.dishes[mam.i]].name + '</button></div>';
    } else if (mam) {
      var avg = mam.qs.reduce(function (a, b) { return a + b; }, 0) / mam.qs.length, inTime = mam.t <= mam.lim;
      var ms = avg >= BAL.star.three && inTime && !mam.auto ? 3 : avg >= BAL.star.two ? 2 : 1;
      save.mam[mam.m.id] = Math.max(save.mam[mam.m.id] || 0, ms); store();
      h += '<h3>🍱 Mâm cơm hoàn thành: ' + starStr(ms) + '</h3><p>Chất lượng trung bình ' + Math.round(avg * 100) + '% · ' + Math.floor(mam.t / 60) + '/' + Math.ceil(mam.lim / 60) + ' phút ' + (inTime ? '(kịp giờ ✔)' : '(quá giờ)') + '</p><div class="row"><button class="btn red" data-m>📋 Thực đơn</button></div>';
    } else {
      var next = nextRecipe(r);
      h += '<div class="row"><button class="btn" data-again>↺ Nấu lại</button>' + (next ? '<button class="btn red" data-nx>➡ ' + next.name + '</button>' : '') + '</div><div class="row"><button class="btn small" data-book>📖 Xem công thức nấu thật</button><button class="btn small" data-m>📋 Thực đơn</button></div>';
    }
    showModal(h, null, function (e) {
      if (e.target.closest('[data-again]')) { closeModal(); startCook(r, S.opts); }
      if (e.target.closest('[data-nx]')) { closeModal(); startCook(nextRecipe(r), {}); }
      if (e.target.closest('[data-next]')) { closeModal(); startCook(G.RECIPE[mam.m.dishes[mam.i]], { mam: true }); }
      if (e.target.closest('[data-m]')) { closeModal(); quitCook(); }
      if (e.target.closest('[data-book]')) { $('modalCard').innerHTML = '<button class="x" data-x>✕</button>' + recipeHTML(r) + '<div class="row"><button class="btn" data-m>📋 Thực đơn</button></div>'; }
    });
    var mc = $('chefMini'); if (mc) { var c2 = mc.getContext('2d'); c2.scale(0.42, 0.42); D.chef(c2, 105, 100, 0.85, 1, stars === 1 ? 'sad' : 'happy'); }
    if (stars === 3) D.spawn({ k: 'spark', x: W.plate.x, y: W.plate.y });
  }
  function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function nextRecipe(r) {
    var list = G.RECIPES.filter(function (x) { return x.meal === r.meal && unlocked(x); }), i = list.indexOf(r);
    var n = list[i + 1] || G.RECIPES.filter(function (x) { return unlocked(x) && !save.stars[x.id]; })[0];
    return n && n !== r ? n : null;
  }

  /* ---------- 11. ĐIỀU KHIỂN: chuột / cảm ứng / bàn phím ---------- */
  var ptr = null;
  cv.addEventListener('pointerdown', function (e) {
    audio(); if (mode !== 'cook' || !S || paused) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId); ptr = e.pointerId;
    var p = toWorld(e.clientX, e.clientY); E.input(S, 'down', p); if (S.st && G.STEPS[S.st.type].btns && /pour|stir|wait|simmer/.test(S.st.type)) { if (S.st.type === 'wait' || (S.st.type === 'simmer' && !S.r.cur)) S.ff = true; }
    e.preventDefault();
  });
  cv.addEventListener('pointermove', function (e) { if (mode !== 'cook' || !S || paused || ptr !== e.pointerId) return; E.input(S, 'move', toWorld(e.clientX, e.clientY)); });
  function pUp(e) { if (mode !== 'cook' || !S || ptr !== e.pointerId) return; ptr = null; E.input(S, 'up', toWorld(e.clientX, e.clientY)); if (S.st && (S.st.type === 'wait' || S.st.type === 'simmer')) S.ff = false; }
  cv.addEventListener('pointerup', pUp); cv.addEventListener('pointercancel', pUp);
  var KM = { ' ': 'space', Spacebar: 'space', ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  window.addEventListener('keydown', function (e) {
    if (mode !== 'cook' || !S || paused) return;
    var k = KM[e.key]; if (k) { e.preventDefault(); if (!e.repeat) { E.key(S, k, true); if (k === 'space' && (S.st.type === 'wait')) S.ff = true; } }
    if (e.key === 'h' || e.key === 'H') $('tHint').click();
    if (e.key === 'Escape') $('hPause').click();
  });
  window.addEventListener('keyup', function (e) { if (mode !== 'cook' || !S) return; var k = KM[e.key]; if (k) { E.key(S, k, false); if (k === 'space' && S.st.type === 'wait') S.ff = false; } });
  window.addEventListener('resize', function () { resize(); if (S && mode === 'cook') focusOn(E.focus(S), true); });
  document.addEventListener('visibilitychange', function () { if (document.hidden && mode === 'cook' && S && !paused && $('modal').classList.contains('hidden')) $('hPause').click(); });

  /* ---------- 12. MÀN TIÊU ĐỀ & KHỞI ĐỘNG ---------- */
  function updateTitle() {
    var h = new Date().getHours(); sky = h < 10 ? 'sang' : h < 15 ? 'trua' : h < 18 ? 'chieu' : 'toi';
    $('tRank').textContent = rankName() + ' · ⭐ ' + totalStars() + '/150';
  }
  $('bPlay').onclick = function () { audio(); var h = new Date().getHours(); openMenu(h < 10 ? 'sang' : h < 15 ? 'trua' : h < 21 ? 'toi' : 'anvat'); };
  $('bMam').onclick = function () { audio(); openMenu('mam'); };
  $('bDaily').onclick = function () { audio(); var r = dailyRecipe(); openMenu(r.meal); openRecipe(r, { daily: true }); };
  $('bHow').onclick = function () { showHow(); };
  updateTitle(); resize(); focusOn([250, 0, 1100, 760], true);
  requestAnimationFrame(frame);
  // Cho phép kiểm thử tự động
  window.__bnv = { get S() { return S; }, start: function (id, o) { startCook(G.RECIPE[id], o || {}); }, save: save, openMenu: openMenu, cam: cam, toScreen: toScreen, focus: function () { return S && E.focus(S); }, skipHow: function () { save.how = true; if (!$('modal').classList.contains('hidden')) closeModal(); } };
})();
