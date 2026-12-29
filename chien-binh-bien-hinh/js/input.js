/* =====================================================================
   ĐIỀU KHIỂN: bàn phím + chuột (máy tính), cần ảo + nút (điện thoại)
   ===================================================================== */
(function () {
  'use strict';
  var CB = window.CB;
  var I = CB.input = {
    touchMode: false,
    keys: {},
    mouse: { x: 0, y: 0, down: false, moved: false },
    sticks: { move: { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 }, aim: { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 } },
    edge: { transform: false, s1: false, s2: false, mash: false, pause: false, auto: false },
    enabled: false
  };
  var STICK_R = 56;

  function setTouchMode(v) {
    if (I.touchMode === v) return;
    I.touchMode = v;
    document.body.classList.toggle('touch', v);
  }

  I.init = function (cv) {
    // Bàn phím
    window.addEventListener('keydown', function (e) {
      if (!I.enabled) return;
      var k = e.code;
      if (!I.keys[k]) {
        if (k === 'Space' || k === 'ShiftLeft' || k === 'ShiftRight' || k === 'KeyL') I.edge.transform = true;
        if (k === 'KeyQ' || k === 'KeyJ' || k === 'Digit1') I.edge.s1 = true;
        if (k === 'KeyE' || k === 'KeyK' || k === 'Digit2') I.edge.s2 = true;
        if (k === 'KeyF') I.edge.auto = true;
        if (k === 'Escape' || k === 'KeyP') I.edge.pause = true;
        I.edge.mash = true;
      }
      I.keys[k] = true;
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].indexOf(k) >= 0) e.preventDefault();
      setTouchMode(false);
    });
    window.addEventListener('keyup', function (e) { I.keys[e.code] = false; });
    window.addEventListener('blur', function () { I.keys = {}; I.mouse.down = false; });

    // Chuột
    cv.addEventListener('mousemove', function (e) { I.mouse.x = e.clientX; I.mouse.y = e.clientY; I.mouse.moved = true; });
    cv.addEventListener('mousedown', function (e) {
      if (e.button === 0) { I.mouse.down = true; I.edge.mash = true; }
      I.mouse.x = e.clientX; I.mouse.y = e.clientY; I.mouse.moved = true;
      setTouchMode(false);
    });
    window.addEventListener('mouseup', function (e) { if (e.button === 0) I.mouse.down = false; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // Cảm ứng
    cv.addEventListener('touchstart', function (e) {
      e.preventDefault();
      setTouchMode(true);
      var w = window.innerWidth;
      for (var i = 0; i < e.changedTouches.length; i++) {
        var tc = e.changedTouches[i];
        I.edge.mash = true;
        var s = tc.clientX < w * 0.5 ? I.sticks.move : I.sticks.aim;
        if (s.active) s = s === I.sticks.move ? I.sticks.aim : I.sticks.move;
        if (s.active) continue;
        s.active = true; s.id = tc.identifier; s.ox = s.x = tc.clientX; s.oy = s.y = tc.clientY;
      }
    }, { passive: false });
    cv.addEventListener('touchmove', function (e) {
      e.preventDefault();
      for (var i = 0; i < e.changedTouches.length; i++) {
        var tc = e.changedTouches[i];
        ['move', 'aim'].forEach(function (n) {
          var s = I.sticks[n];
          if (s.active && s.id === tc.identifier) {
            s.x = tc.clientX; s.y = tc.clientY;
            // gốc cần trôi theo ngón tay nếu kéo quá xa
            var dx = s.x - s.ox, dy = s.y - s.oy, d = Math.hypot(dx, dy);
            if (d > STICK_R * 1.6) { s.ox = s.x - dx / d * STICK_R * 1.6; s.oy = s.y - dy / d * STICK_R * 1.6; }
          }
        });
      }
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        var tc = e.changedTouches[i];
        ['move', 'aim'].forEach(function (n) { var s = I.sticks[n]; if (s.id === tc.identifier) { s.active = false; s.id = null; } });
      }
    }
    cv.addEventListener('touchend', end);
    cv.addEventListener('touchcancel', end);

    // Nút ảo
    bindBtn('bTrans', function () { I.edge.transform = true; I.edge.mash = true; });
    bindBtn('bS1', function () { I.edge.s1 = true; I.edge.mash = true; });
    bindBtn('bS2', function () { I.edge.s2 = true; I.edge.mash = true; });
    bindBtn('bAuto', function () { I.edge.auto = true; });
    bindBtn('bPause', function () { I.edge.pause = true; });

    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) setTouchMode(true);
  };
  function bindBtn(id, fn) {
    var el = document.getElementById(id);
    if (!el) return;
    var h = function (e) { e.preventDefault(); e.stopPropagation(); if (e.type === 'touchstart') setTouchMode(true); fn(); };
    el.addEventListener('touchstart', h, { passive: false });
    el.addEventListener('mousedown', h);
  }

  I.reset = function () {
    I.sticks.move.active = I.sticks.aim.active = false;
    I.mouse.down = false;
    for (var k in I.edge) I.edge[k] = false;
  };

  /* Đọc trạng thái điều khiển cho 1 khung hình */
  I.poll = function (S) {
    var mx = 0, my = 0, aimAng = null, fire = false, K = I.keys;
    if (K.KeyA || K.ArrowLeft) mx -= 1;
    if (K.KeyD || K.ArrowRight) mx += 1;
    if (K.KeyW || K.ArrowUp) my -= 1;
    if (K.KeyS || K.ArrowDown) my += 1;
    var mv = I.sticks.move;
    if (mv.active) {
      var dx = mv.x - mv.ox, dy = mv.y - mv.oy, d = Math.hypot(dx, dy);
      if (d > 8) { var m = Math.min(1, d / STICK_R); mx = dx / d * m; my = dy / d * m; }
    }
    var am = I.sticks.aim;
    if (am.active) {
      var ax = am.x - am.ox, ay = am.y - am.oy;
      if (Math.hypot(ax, ay) > 18) { aimAng = Math.atan2(ay, ax); fire = true; }
    } else if (!I.touchMode && I.mouse.moved && S) {
      var w = CB.R.screenToWorld(I.mouse.x, I.mouse.y);
      aimAng = Math.atan2(w.y - S.p.y, w.x - S.p.x);
      fire = I.mouse.down;
    }
    var out = {
      mx: mx, my: my, aimAng: aimAng, fire: fire,
      transform: I.edge.transform, skill: [I.edge.s1, I.edge.s2], mash: I.edge.mash,
      pause: I.edge.pause, auto: I.edge.auto
    };
    for (var k in I.edge) I.edge[k] = false;
    return out;
  };
})();
