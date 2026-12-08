/* =====================================================================
   ĐIỀU KHIỂN: bàn phím (máy tính) và cần ảo + nút cảm ứng (điện thoại)
   ---------------------------------------------------------------------
   Máy tính: mũi tên/WASD di chuyển · J/Space/Z đánh, nói chuyện, mở rương
             K/X dùng bảo vật · L/Q/C đổi bảo vật · Esc/P/Enter menu · M bản đồ
   ===================================================================== */
'use strict';
(function () {
  var keys = {};
  var I = TG.Input = {
    mx: 0, my: 0,
    pressed: {},            // nút vừa bấm (đọc xong thì xoá)
    stick: { active: false, id: null, ox: 0, oy: 0, x: 0, y: 0 },
    isTouch: false,
  };
  var KEYMAP = {
    ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    KeyJ: 'atk', Space: 'atk', KeyZ: 'atk',
    KeyK: 'item', KeyX: 'item',
    KeyL: 'swap', KeyQ: 'swap', KeyC: 'swap', Tab: 'swap',
    Escape: 'menu', KeyP: 'menu', Enter: 'ok', NumpadEnter: 'ok', KeyM: 'map',
    Digit1: 'c1', Digit2: 'c2', Digit3: 'c3', Numpad1: 'c1', Numpad2: 'c2', Numpad3: 'c3',
  };
  function press(a) { I.pressed[a] = true; }
  I.take = function (a) { var v = I.pressed[a]; I.pressed[a] = false; return !!v; };
  I.clear = function () { I.pressed = {}; };

  window.addEventListener('keydown', function (e) {
    var a = KEYMAP[e.code];
    if (!a) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    e.preventDefault();
    if (!keys[a]) press(a);
    keys[a] = true;
    if (TG.Audio) TG.Audio.unlock();
  });
  window.addEventListener('keyup', function (e) {
    var a = KEYMAP[e.code];
    if (a) keys[a] = false;
  });
  window.addEventListener('blur', function () { keys = {}; I.stick.active = false; });

  // Hướng di chuyển hiện tại
  I.readMove = function () {
    var x = 0, y = 0;
    if (keys.left) x -= 1; if (keys.right) x += 1; if (keys.up) y -= 1; if (keys.down) y += 1;
    if (I.stick.active) {
      var dx = I.stick.x - I.stick.ox, dy = I.stick.y - I.stick.oy, d = Math.hypot(dx, dy);
      if (d > 8) { var m = Math.min(1, d / 40); x = dx / d * m; y = dy / d * m; }
    }
    I.mx = x; I.my = y;
    return [x, y];
  };
  // Hướng 4 phía cho menu
  I.dirPressed = function () {
    if (I.take('up')) return 'up'; if (I.take('down')) return 'down'; if (I.take('left')) return 'left'; if (I.take('right')) return 'right';
    return null;
  };

  /* ---------- Cảm ứng ---------- */
  I.setupTouch = function () {
    var zone = document.getElementById('stickzone');
    var knob = document.getElementById('stick'), base = document.getElementById('stickbase');
    function showStick() {
      base.style.display = 'block';
      base.style.left = (I.stick.ox - 45) + 'px'; base.style.top = (I.stick.oy - 45) + 'px';
      var dx = I.stick.x - I.stick.ox, dy = I.stick.y - I.stick.oy, d = Math.hypot(dx, dy), m = Math.min(d, 40);
      var kx = d ? dx / d * m : 0, ky = d ? dy / d * m : 0;
      knob.style.left = (I.stick.ox + kx - 20) + 'px'; knob.style.top = (I.stick.oy + ky - 20) + 'px';
      knob.style.display = 'block';
    }
    zone.addEventListener('touchstart', function (e) {
      e.preventDefault();
      I.isTouch = true;
      if (TG.Audio) TG.Audio.unlock();
      var t = e.changedTouches[0];
      I.stick.active = true; I.stick.id = t.identifier;
      I.stick.ox = I.stick.x = t.clientX; I.stick.oy = I.stick.y = t.clientY;
      showStick();
    }, { passive: false });
    zone.addEventListener('touchmove', function (e) {
      e.preventDefault();
      for (var i = 0; i < e.changedTouches.length; i++) {
        var t = e.changedTouches[i];
        if (t.identifier === I.stick.id) { I.stick.x = t.clientX; I.stick.y = t.clientY; showStick(); }
      }
    }, { passive: false });
    function end(e) {
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === I.stick.id) {
          I.stick.active = false; I.stick.id = null;
          knob.style.display = 'none'; base.style.display = 'none';
        }
      }
    }
    zone.addEventListener('touchend', end); zone.addEventListener('touchcancel', end);

    // Nút
    var btns = document.querySelectorAll('[data-act]');
    Array.prototype.forEach.call(btns, function (b) {
      var a = b.getAttribute('data-act');
      var down = function (e) {
        e.preventDefault(); e.stopPropagation();
        I.isTouch = true;
        if (TG.Audio) TG.Audio.unlock();
        press(a); if (a === 'atk') press('ok');
        b.classList.add('on');
      };
      var up = function (e) { e.preventDefault(); b.classList.remove('on'); };
      b.addEventListener('touchstart', down, { passive: false });
      b.addEventListener('touchend', up, { passive: false });
      b.addEventListener('mousedown', function (e) { if (!I.isTouch) down(e); });
      b.addEventListener('mouseup', function (e) { b.classList.remove('on'); });
    });
  };
  // ok cũng tính là đánh trong hộp thoại
  I.takeOk = function () { var a = I.take('ok'), b = I.take('atk'); return a || b; };
})();
