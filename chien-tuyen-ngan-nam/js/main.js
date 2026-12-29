/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — VÒNG LẶP, CAMERA, ĐIỀU KHIỂN, HUD TRÊN CANVAS
   ===================================================================== */
(function (CT) {
  'use strict';
  var B = CT.BAL, D = CT.Draw, S = CT.Scene, A = CT.Audio, UI = CT.UI;
  var M = CT.Main = {};
  var cv = document.getElementById('cv'), c = cv.getContext('2d');
  var view = { w: 800, h: 400, dpr: 1 }, cam = { x: 0, y: 0, k: 1, manual: 0 };
  var demo = null, demoEra = Math.floor(Math.random() * 5), T = 0, last = 0, acc = 0;
  var drag = null, mini = null;

  /* ------------------------- Kích thước ------------------------- */
  function resize() {
    var r = cv.getBoundingClientRect();
    view.dpr = Math.min(2, window.devicePixelRatio || 1);
    view.w = Math.max(100, r.width); view.h = Math.max(100, r.height);
    cv.width = Math.round(view.w * view.dpr); cv.height = Math.round(view.h * view.dpr);
    // Màn hình dọc: thu nhỏ để vẫn thấy rộng ít nhất 480 đơn vị, phần trên là trời
    cam.k = Math.min(view.h / B.WORLD_H, view.w / 480);
    cam.y = view.h - B.WORLD_H * cam.k;
  }
  window.addEventListener('resize', function () { setTimeout(resize, 30); });
  window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });

  M.resetCam = function () { resize(); cam.x = 0; cam.manual = 0; };
  M.newDemo = function () {
    demoEra = (demoEra + 1) % 5;
    demo = new CT.Battle({ mode: 'demo', era: demoEra, seed: (Math.random() * 1e9) | 0 });
    demo.sides.forEach(function (s) { s.base.maxHp = s.base.hp = s.base.maxHp * 2.5; });
    demo.speed = 1;
    S.clearFx();
  };

  /* ------------------------- Camera ------------------------- */
  function visW() { return view.w / cam.k; }
  function clampCam() {
    var vw = visW();
    if (vw >= B.WORLD_W) cam.x = (B.WORLD_W - vw) / 2;
    else cam.x = Math.max(0, Math.min(B.WORLD_W - vw, cam.x));
  }
  function followCam(b, dt, isDemo) {
    var vw = visW();
    if (cam.manual > 0) { cam.manual -= dt; clampCam(); return; }
    var s = b.sides[0], f = b.sides[1], front = s.base.x + 60, efront = f.base.x - 60, i;
    for (i = 0; i < s.units.length; i++) if (!s.units[i].dead && s.units[i].x > front) front = s.units[i].x;
    for (i = 0; i < f.units.length; i++) if (!f.units[i].dead && f.units[i].x < efront) efront = f.units[i].x;
    // Nhìn vào chỗ hai bên giáp trận
    var mid = Math.min(front, efront) * 0.5 + Math.max(front, efront) * 0.5;
    if (efront < front) mid = (front + efront) / 2;
    var target = (isDemo ? mid : Math.min(front, efront + 80)) - vw * 0.55;
    if (!isDemo && efront < s.base.x + vw * 0.5) target = 0;
    cam.x += (target - cam.x) * Math.min(1, dt * 1.8);
    clampCam();
  }

  /* ------------------------- Điều khiển: kéo, bản đồ nhỏ, bàn phím ------------------------- */
  cv.addEventListener('pointerdown', function (e) {
    if (!UI.battle) return;
    var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (mini && x >= mini.x - 6 && x <= mini.x + mini.w + 6 && y >= mini.y - 8 && y <= mini.y + mini.h + 8) {
      cam.x = (x - mini.x) / mini.w * B.WORLD_W - visW() / 2; cam.manual = 6; clampCam(); return;
    }
    drag = { x: e.clientX, cx: cam.x, moved: false, id: e.pointerId };
    try { cv.setPointerCapture(e.pointerId); } catch (er) { }
  });
  cv.addEventListener('pointermove', function (e) {
    if (!drag) return;
    var dx = e.clientX - drag.x;
    if (Math.abs(dx) > 5) drag.moved = true;
    if (drag.moved) { cam.x = drag.cx - dx / cam.k; cam.manual = 5; clampCam(); }
  });
  function endDrag() { drag = null; }
  cv.addEventListener('pointerup', endDrag); cv.addEventListener('pointercancel', endDrag);
  cv.addEventListener('wheel', function (e) { if (!UI.battle) return; cam.x += (e.deltaX || e.deltaY) / cam.k; cam.manual = 5; clampCam(); e.preventDefault(); }, { passive: false });
  var keys = {};
  window.addEventListener('keydown', function (e) {
    var b = UI.battle, k = e.key;
    keys[k] = true;
    if (!b) { if (k === 'Escape') { UI.closeModal(); } return; }
    if (k === 'Escape' || k === ' ' || k === 'p' || k === 'P') { if (UI.paused) { UI.paused = false; UI.closeModal(); } else UI.pause(); e.preventDefault(); return; }
    if (UI.paused || b.result) return;
    if (k >= '1' && k <= '6') UI.train(+k - 1);
    var sk = { q: 0, w: 1, e: 2, r: 3 }[k.toLowerCase()];
    if (sk != null) UI.cast(sk);
    if (k === 't' || k === 'T') { if (b.sides[0].towerAvail.length) UI.toggleTower(); }
    if (k === 'm' || k === 'M') UI.mine();
    if (k === 'l' || k === 'L') UI.drill();
    if (k === 'v' || k === 'V') UI.evolve();
    if (k === 'a' || k === 'A') document.getElementById('bAuto').click();
    if (k === 'f' || k === 'F') document.getElementById('bSpeed').click();
  });
  window.addEventListener('keyup', function (e) { keys[e.key] = false; });
  document.addEventListener('visibilitychange', function () { if (document.hidden && UI.battle && !UI.battle.result && !UI.paused) UI.pause(); });

  /* ------------------------- Sự kiện → âm thanh, thông báo ------------------------- */
  var SHOT = { arrow: 'arrow', bolt: 'arrow', spear: 'arrow', stone: 'stone', boulder: 'stone', oilpot: 'stone', sap: 'stone', net: 'stone', smoke: 'stone', fireball: 'arrow', bullet: 'gun', shell: 'gun', ice: 'laser', rocket: 'arrow', plasma: 'laser', laser: 'laser', beam: 'laser' };
  function handleEvents(b, sound) {
    var vw = visW(), cx = cam.x + vw / 2;
    for (var i = 0; i < b.events.length; i++) {
      var ev = b.events[i];
      S.onEvent(ev, b);
      if (!sound) continue;
      var v = ev.x != null ? Math.max(0.15, 1 - Math.abs(ev.x - cx) / vw) : 1;
      switch (ev.t) {
        case 'shoot': A.sfx(SHOT[ev.kind] || 'arrow', v * 0.6); break;
        case 'impact': if (ev.splash && { boulder: 1, shell: 1, fireball: 1, rocket: 1, plasma: 1, meteor: 1, oilpot: 1, orbitalEnd: 1 }[ev.kind]) A.sfx('boom', v * (ev.kind === 'meteor' ? 0.8 : 0.5)); break;
        case 'melee': A.sfx(ev.era === 4 ? 'zap' : ev.era >= 1 && Math.random() < 0.5 ? 'clang' : 'melee', v * 0.7); break;
        case 'death': A.sfx('death', v * 0.6); break;
        case 'gold': A.sfx('coin', 0.5); break;
        case 'spawn': if (ev.side === 0) A.sfx('spawn', 0.5); break;
        case 'build': A.sfx('build'); break;
        case 'block': A.sfx('block', v); break;
        case 'baseHit': A.sfx('baseHit', v * 0.7); break;
        case 'spell':
          A.sfx('spell');
          if (ev.id === 'lightning') A.sfx('thunder'); if (ev.id === 'freeze') A.sfx('freeze'); if (ev.id === 'heal') A.sfx('heal'); if (ev.id === 'quake') A.sfx('boom');
          if (ev.side === 1) UI.banner('⚠️ Địch dùng ' + CT.findSpell(ev.id).n + '!', '', 1.4, true);
          break;
        case 'bigwave': A.sfx('horn'); UI.banner('⚔️ Đợt Tấn Công Lớn!', 'Địch kéo đến rất đông', 2.2); break;
        case 'boss': A.sfx('bossIn'); A.setBoss(true); UI.banner('👑 ' + ev.name, 'Trùm xuất trận! Thành địch có khiên bảo vệ', 2.6); break;
        case 'bossDown':
          A.sfx('boom'); UI.banner('💥 Đã hạ ' + ev.name + '!', 'Khiên thành địch tan vỡ', 2.4);
          if (!b.sides[1].units.some(function (u) { return u.boss && !u.dead; })) A.setBoss(false);
          break;
        case 'ability': if (ev.ability === 'stomp' || ev.ability === 'slam') A.sfx('boom', 0.8); else if (ev.ability === 'beam') A.sfx('laser'); else if (ev.ability === 'barrage') A.sfx('gun'); break;
        case 'evolve': A.sfx('evolve'); A.play(CT.ERAS[ev.era].theme); UI.banner('🧬 Tiến Hoá!', CT.ERAS[ev.era].name, 2.6); UI.refreshPortraits(); UI.buildPanel(); break;
        case 'enemyEra': UI.banner('⚠️ Địch bước vào ' + CT.ERAS[ev.era].name, '', 2.2, true); break;
        case 'win': case 'lose': break;
      }
    }
    b.events.length = 0;
  }

  /* ------------------------- HUD vẽ trên canvas (màn hình) ------------------------- */
  function bar(x, y, w, hgt, r, col, bg) {
    c.fillStyle = bg || 'rgba(0,0,0,0.6)'; D.rr(c, x - 1, y - 1, w + 2, hgt + 2, hgt / 2 + 1); c.fill();
    if (r > 0) { c.fillStyle = col; D.rr(c, x, y, Math.max(hgt, w * Math.min(1, r)), hgt, hgt / 2); c.fill(); }
  }
  function drawHud(b) {
    c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    var w = view.w, top = 46, s0 = b.sides[0], s1 = b.sides[1];
    var bw = Math.min(200, w * 0.26);
    c.font = 'bold 11px system-ui, sans-serif'; c.textBaseline = 'middle';
    // Máu thành hai bên
    c.textAlign = 'left'; c.fillStyle = '#fff'; c.fillText('🏰 Ta ' + Math.max(0, Math.ceil(s0.base.hp)).toLocaleString('vi-VN'), 10, top + 4);
    bar(10, top + 12, bw, 7, s0.base.hp / s0.base.maxHp, s0.base.shieldT > 0 ? '#8fe8ff' : '#5fe36a');
    if (!s1.base.invuln) {
      c.textAlign = 'right'; c.fillStyle = '#fff'; c.fillText((s1.base.bossLock > 0 ? '🛡️ ' : '') + 'Địch ' + Math.max(0, Math.ceil(s1.base.hp)).toLocaleString('vi-VN') + ' 🏯', w - 10, top + 4);
      bar(w - 10 - bw, top + 12, bw, 7, s1.base.hp / s1.base.maxHp, s1.base.bossLock > 0 ? '#8fe8ff' : '#ff5a4a');
    }
    // Bản đồ nhỏ
    var mw = Math.min(320, w * 0.34), mx = (w - mw) / 2, my = top + 2, mh = 12;
    if (w < 520) { mw = w - 20; mx = 10; my = top + 26; }
    mini = { x: mx, y: my, w: mw, h: mh };
    c.fillStyle = 'rgba(20,12,6,0.65)'; D.rr(c, mx - 3, my - 3, mw + 6, mh + 6, 6); c.fill();
    c.strokeStyle = 'rgba(255,211,106,0.4)'; c.lineWidth = 1; c.stroke();
    var vw = visW();
    c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(mx + cam.x / B.WORLD_W * mw, my - 2, Math.min(mw, vw / B.WORLD_W * mw), mh + 4);
    for (var si = 0; si < 2; si++) {
      var arr = b.sides[si].units;
      c.fillStyle = si === 0 ? '#6fb8ff' : '#ff6a5a';
      for (var i = 0; i < arr.length; i++) { var u = arr[i]; if (u.dead) continue; var r = u.boss ? 4 : u.r > 15 ? 2.4 : 1.7; c.fillRect(mx + u.x / B.WORLD_W * mw - r / 2, my + mh / 2 - r / 2 + (u.lane - 1) * 2.5, r, r); }
      c.fillStyle = si === 0 ? '#2f7de1' : '#d8423a';
      c.fillRect(mx + b.sides[si].base.x / B.WORLD_W * mw - 3, my - 1, 6, mh + 2);
    }
    // Thanh máu trùm
    var boss = null;
    for (i = 0; i < s1.units.length; i++) if (s1.units[i].boss && !s1.units[i].dead) { boss = s1.units[i]; break; }
    if (boss) {
      var bx = w * 0.25, bwid = w * 0.5, by = my + mh + 14;
      c.textAlign = 'center'; c.font = 'bold 13px system-ui, sans-serif'; c.fillStyle = '#ffd36a';
      c.fillText('👑 ' + boss.name, w / 2, by);
      bar(bx, by + 8, bwid, 9, boss.hp / boss.maxHp, '#c0392b', 'rgba(40,0,0,0.7)');
    }
    // Hàng chờ luyện quân (gần thành ta)
    if (s0.queue.length) {
      var qx = 10, qy = w < 520 ? top + 46 : top + 26;
      for (i = 0; i < s0.queue.length; i++) {
        var pc = D.portrait(s0.era, s0.queue[i], 48, 0);
        c.globalAlpha = i === 0 ? 1 : 0.65;
        c.fillStyle = 'rgba(0,0,0,0.45)'; D.rr(c, qx + i * 26, qy, 24, 24, 5); c.fill();
        c.drawImage(pc, qx + i * 26, qy, 24, 24);
      }
      c.globalAlpha = 1;
      bar(qx, qy + 26, 24, 3, s0.trainT / b.trainTime(s0, s0.queue[0]), '#7dff9a');
    }
  }

  /* ------------------------- Vòng lặp ------------------------- */
  var STEP = 1 / 60;
  function frame(ts) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.05, (ts - last) / 1000 || 0);
    last = ts; T += dt;
    if (view.w !== cv.getBoundingClientRect().width) resize();
    var b = UI.battle, live = !!b, isDemo = false;
    if (!b) { if (!demo) M.newDemo(); b = demo; isDemo = true; }
    var paused = live && (UI.paused || !!b.result);
    if (!paused) {
      acc += dt * (b.speed || 1);
      var n = 0;
      while (acc >= STEP && n < 10) { b.step(STEP); acc -= STEP; n++; }
      if (n >= 10) acc = 0;
      S.updateFx(dt * (b.speed || 1));
    } else acc = 0;
    if (keys.ArrowLeft) { cam.x -= 600 * dt; cam.manual = 4; }
    if (keys.ArrowRight) { cam.x += 600 * dt; cam.manual = 4; }
    followCam(b, dt, isDemo);
    handleEvents(b, live);
    if (isDemo && b.result) M.newDemo();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cv.width, cv.height);
    S.render(c, b, cam, view, T);
    if (live) {
      if (!M.hideHud) drawHud(b);
      UI.updatePanel();
      if (b.result && !UI.resultShown && !UI._resT) UI._resT = setTimeout(function () { UI._resT = null; UI.showResult(); }, 1300);
    }
  }

  /* ------------------------- Bắt đầu ------------------------- */
  UI.init();
  resize();
  requestAnimationFrame(frame);
  M._debug = { cam: cam, view: view, get demo() { return demo; } };

})(window.CT = window.CT || {});
