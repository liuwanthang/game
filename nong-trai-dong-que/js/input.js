/* =====================================================================
   ĐIỀU KHIỂN: chuột, cảm ứng (kéo để làm ruộng, kéo chỗ trống để di
   chuyển, chụm 2 ngón để phóng to), bàn phím.
   ===================================================================== */
(function () {
  var L = NT.logic, R = NT.render;
  var I = NT.input = {};
  var G, cv;
  var pointers = {};          // các ngón tay / chuột đang nhấn
  var mode = null;            // 'paint' | 'pan' | 'pinch'
  var visited = {};           // ô đã xử lý trong lần kéo hiện tại
  var startX = 0, startY = 0, moved = false, pinch = null, downHit = null;
  I.hover = null;
  I.keys = {};

  /* Áp dụng thao tác lên 1 ô đất + hiệu ứng */
  function workPlot(i) {
    if (visited[i]) return;
    visited[i] = true;
    var s = G.s, p = s.plots[i];
    if (!p || !p.open) return;
    var before = L.plotState(p), crop = p.crop, hadPest = p.pest > 0;
    var r = L.tapPlot(s, i, s.seed);
    var c = R.plotCenter(i);
    if (r === true) {
      if (before === 'ripe') {
        var cr = NT.CROP[crop];
        R.float(c.x, c.y - 10, '+' + (cr.yield || NT.BALANCE.CROP_YIELD) + ' ' + cr.icon, '#fff6a0');
        G.sfx('harvest');
      } else if (before === 'dead') { R.float(c.x, c.y, '🧹', '#fff'); G.sfx('tap'); }
      else if (hadPest) { R.float(c.x, c.y, '🧪 -' + NT.BALANCE.PESTICIDE_COST + ' xu', '#d8ffb0'); G.sfx('tap'); }
      else { R.float(c.x, c.y, '💧', '#bfe8ff'); G.sfx('water'); }
    } else if (r === 'planted') {
      R.float(c.x, c.y, '-' + NT.CROP[p.crop].seed + ' xu', '#ffe1a8');
      G.sfx('plant');
    } else if (r === 'busy' || r === 'locked') {
      /* không làm gì */
    } else if (typeof r === 'string') {
      NT.ui.toast(r, 'bad'); G.sfx('bad');
      mode = 'done';           // dừng kéo khi gặp lỗi (hết tiền, kho đầy)
    }
  }

  function tapObject(hit) {
    if (!hit) return;
    var s = G.s;
    if (hit.type === 'plot') {
      var p = s.plots[hit.i];
      if (!p.open && L.PLOT_ORDER[L.openCount(s)] === hit.i) NT.ui.run(L.buyPlot(s), 'Đã mở thêm 1 ô đất');
      return;
    }
    if (hit.type === 'pen') {
      var pen = s.pens[hit.id];
      // chạm nhanh: có hàng thì nhặt, đói thì cho ăn; còn lại mở bảng
      if (pen.built && L.penReady(s, hit.id)) { if (NT.ui.run(L.collectPen(s, hit.id))) { var rc = R.penRect(NT.ANIMALS.indexOf(NT.ANIMAL[hit.id])); R.float(rc.x + rc.w / 2, rc.y + 30, '+' + NT.ITEMS[NT.ANIMAL[hit.id].product].icon, '#fff6a0'); G.sfx('harvest'); } if (L.penHungry(s, hit.id) && s.inv[NT.ANIMAL[hit.id].feed]) L.feedPen(s, hit.id); return; }
      if (pen.built && L.penHungry(s, hit.id) && (s.inv[NT.ANIMAL[hit.id].feed] || 0) > 0) { NT.ui.run(L.feedPen(s, hit.id)); return; }
      NT.ui.open('pen', hit.id); return;
    }
    if (hit.type === 'machine') {
      var st = s.machines[hit.id];
      if (st.built && st.done.length) {
        var mr = R.machineRect(NT.MACHINES.indexOf(NT.MACHINE[hit.id]));
        var icon = NT.ITEMS[st.done[0]].icon;
        if (NT.ui.run(L.collectMachine(s, hit.id))) { R.float(mr.x + mr.w / 2, mr.y + 20, '+' + icon, '#fff6a0'); G.sfx('harvest'); }
        return;
      }
      NT.ui.open('machine', hit.id); return;
    }
    if (hit.type === 'building') NT.ui.open(hit.id);
  }

  function rect() { return cv.getBoundingClientRect(); }
  function onDown(e) {
    if (NT.ui.isOpen()) return;
    cv.setPointerCapture && cv.setPointerCapture(e.pointerId);
    var rc = rect();
    pointers[e.pointerId] = { x: e.clientX - rc.left, y: e.clientY - rc.top };
    var ids = Object.keys(pointers);
    if (ids.length === 2) { // bắt đầu chụm
      mode = 'pinch';
      var a = pointers[ids[0]], b = pointers[ids[1]];
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), z: R.cam.z, cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2 };
      return;
    }
    if (ids.length > 2) return;
    var pt = pointers[e.pointerId];
    startX = pt.x; startY = pt.y; moved = false; visited = {};
    var w = R.toWorld(pt.x, pt.y);
    downHit = R.hit(G.s, w.x, w.y);
    if (e.button === 1 || e.button === 2) { mode = 'pan'; return; }
    if (downHit && downHit.type === 'plot' && G.s.plots[downHit.i].open) { mode = 'paint'; workPlot(downHit.i); }
    else mode = 'pan';
  }
  function onMove(e) {
    var rc = rect();
    var x = e.clientX - rc.left, y = e.clientY - rc.top;
    if (!pointers[e.pointerId]) { // chỉ di chuột (máy tính): viền sáng ô đất
      if (e.pointerType === 'mouse') { var w0 = R.toWorld(x, y), h0 = R.hit(G.s, w0.x, w0.y); I.hover = h0 && h0.type === 'plot' ? h0.i : null; cv.style.cursor = h0 ? 'pointer' : 'grab'; }
      return;
    }
    var prev = pointers[e.pointerId];
    var dx = x - prev.x, dy = y - prev.y;
    pointers[e.pointerId] = { x: x, y: y };
    if (Math.hypot(x - startX, y - startY) > 8) moved = true;
    if (mode === 'pinch') {
      var ids = Object.keys(pointers); if (ids.length < 2) return;
      var a = pointers[ids[0]], b = pointers[ids[1]];
      var d = Math.hypot(a.x - b.x, a.y - b.y), cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      R.cam.x -= (cx - pinch.cx) / R.cam.z; R.cam.y -= (cy - pinch.cy) / R.cam.z;
      pinch.cx = cx; pinch.cy = cy;
      R.zoomAt(cx, cy, pinch.z * d / pinch.d, G.W, G.H);
      return;
    }
    if (mode === 'pan') {
      R.cam.x -= dx / R.cam.z; R.cam.y -= dy / R.cam.z; R.clampCam(G.W, G.H);
      cv.style.cursor = 'grabbing';
      return;
    }
    if (mode === 'paint') {
      // nội suy để kéo nhanh không bỏ sót ô
      var steps = Math.ceil(Math.hypot(dx, dy) / 12) || 1;
      for (var k = 1; k <= steps; k++) {
        var w = R.toWorld(prev.x + dx * k / steps, prev.y + dy * k / steps), h = R.hit(G.s, w.x, w.y);
        if (h && h.type === 'plot') { workPlot(h.i); if (mode !== 'paint') break; }
      }
      I.hover = null;
    }
  }
  function onUp(e) {
    if (!pointers[e.pointerId]) return;
    delete pointers[e.pointerId];
    if (mode === 'pinch') { if (Object.keys(pointers).length === 0) mode = null; return; }
    if (mode === 'pan' && !moved && e.button !== 2) tapObject(downHit);
    mode = null; visited = {};
    cv.style.cursor = 'grab';
  }

  I.init = function (game, canvas) {
    G = game; cv = canvas;
    cv.addEventListener('pointerdown', onDown);
    cv.addEventListener('pointermove', onMove);
    cv.addEventListener('pointerup', onUp);
    cv.addEventListener('pointercancel', onUp);
    cv.addEventListener('pointerleave', function () { I.hover = null; });
    cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    cv.addEventListener('wheel', function (e) {
      e.preventDefault();
      var rc = rect();
      R.zoomAt(e.clientX - rc.left, e.clientY - rc.top, R.cam.z * (e.deltaY < 0 ? 1.12 : 1 / 1.12), G.W, G.H);
    }, { passive: false });

    window.addEventListener('keydown', function (e) {
      if (e.target && /input|textarea/i.test(e.target.tagName)) return;
      var k = e.key.toLowerCase();
      if (k === 'escape') { NT.ui.close(); return; }
      if (NT.ui.isOpen()) { if (k === 'o' || k === 'q' || k === 'b' || k === 'm') NT.ui.close(); else return; }
      if (/^[1-9]$/.test(k)) {
        var list = NT.CROPS.filter(function (c) { return c.lv <= G.s.level + 1; });
        var c = list[+k - 1];
        if (c && c.lv <= G.s.level) NT.ui.handle('seed', c.id);
        return;
      }
      if (k === 'o') NT.ui.open('orders');
      else if (k === 'q') NT.ui.open('quest');
      else if (k === 'b') NT.ui.open('build');
      else if (k === 'm') NT.ui.open('market');
      else if (k === '+' || k === '=') R.zoomAt(G.W / 2, G.H / 2, R.cam.z * 1.15, G.W, G.H);
      else if (k === '-' || k === '_') R.zoomAt(G.W / 2, G.H / 2, R.cam.z / 1.15, G.W, G.H);
      I.keys[k] = true;
    });
    window.addEventListener('keyup', function (e) { I.keys[e.key.toLowerCase()] = false; });
    window.addEventListener('blur', function () { I.keys = {}; });
  };

  /* Di chuyển bản đồ bằng phím (gọi mỗi khung hình) */
  I.update = function (dt) {
    var K = I.keys, sp = 600 * dt / R.cam.z, dx = 0, dy = 0;
    if (K.arrowleft || K.a) dx -= sp;
    if (K.arrowright || K.d) dx += sp;
    if (K.arrowup || K.w) dy -= sp;
    if (K.arrowdown || K.s) dy += sp;
    if (dx || dy) { R.cam.x += dx; R.cam.y += dy; R.clampCam(G.W, G.H); }
  };
})();
