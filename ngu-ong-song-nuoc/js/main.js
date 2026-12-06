/* =====================================================================
   NGƯ ÔNG SÔNG NƯỚC — LUỒNG CHÍNH
   ---------------------------------------------------------------------
   Các phần:
   A. Khởi tạo canvas, co giãn theo màn hình (điện thoại xoay dọc/ngang)
   B. Điều khiển: chạm / chuột / bàn phím
   C. Xử lý sự kiện từ logic (âm thanh, hiệu ứng, thông báo)
   D. Vòng lặp khung hình
   ===================================================================== */
(function () {
  var NGO = window.NGO, G = NGO.G, R = NGO.R, UI = NGO.UI, A = NGO.A;
  var $ = function (id) { return document.getElementById(id); };
  var cv = $('cv'), ctx = cv.getContext('2d');

  // Lưu tiến trình bằng localStorage (có thể bị chặn ở chế độ ẩn danh)
  try { localStorage.setItem('nosn_test', '1'); localStorage.removeItem('nosn_test'); NGO.storage = localStorage; } catch (e) { NGO.storage = null; }
  NGO.loadGame();
  R.showHints = G.save.settings.hints !== false;

  /* ------------------------- A. CO GIÃN ------------------------- */
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var W = window.innerWidth, H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    var hud = $('hud').getBoundingClientRect(), bar = $('bar').getBoundingClientRect();
    R.layout(W, H, hud.bottom, H - bar.top);
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', function () { setTimeout(resize, 200); });

  /* ------------------------- B. ĐIỀU KHIỂN ------------------------- */
  var pointerDown = false;
  function down(e) {
    if (e) e.preventDefault();
    A.unlock();
    if (UI.isOpen() || !started) return;
    pointerDown = true;
    NGO.pressDown();
  }
  function up(e) {
    if (e) e.preventDefault();
    if (!pointerDown) return;
    pointerDown = false;
    NGO.pressUp();
  }
  cv.addEventListener('pointerdown', function (e) { cv.setPointerCapture && cv.setPointerCapture(e.pointerId); down(e); });
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  var act = $('btn-act');
  act.addEventListener('pointerdown', function (e) { act.setPointerCapture && act.setPointerCapture(e.pointerId); down(e); });
  act.addEventListener('pointerup', up);
  act.addEventListener('pointercancel', up);
  act.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  cv.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  var keyHeld = false;
  window.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === ' ' || k === 'Enter') {
      e.preventDefault();
      if (!started) { start(); return; }
      if (UI.isOpen()) return;
      if (!keyHeld) { keyHeld = true; pointerDown = true; A.unlock(); NGO.pressDown(); }
      return;
    }
    if (k === 'Escape') { if (UI.isOpen()) UI.close(); return; }
    if (!started || e.repeat || e.ctrlKey || e.metaKey) return;
    var map = { m: 'map', s: 'shop', c: 'codex', q: 'quest', b: 'bait' };
    var lk = k.toLowerCase();
    if (map[lk]) { if (UI.isOpen()) UI.close(); else UI.open(map[lk]); }
    if (lk === 'w' && !UI.isOpen()) UI.wait();
  });
  window.addEventListener('keyup', function (e) {
    if (e.key === ' ' || e.key === 'Enter') { keyHeld = false; up(); }
  });
  // Lưu khi rời trang
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { NGO.saveGame(); up(); }
  });
  window.addEventListener('pagehide', function () { NGO.saveGame(); });

  /* ------------------- C. SỰ KIỆN TỪ LOGIC ------------------- */
  var tickT = 0;
  var ESCAPE_MSG = {
    snap: '💥 Đứt dây! Cá chạy mất rồi. Lần sau nhớ thả tay khi dây đỏ nhé.',
    line: '🧵 Hết dây! Cá kéo đi xa quá. Hãy kéo khi cá bơi êm.',
    slack: '😮 Dây chùng lâu quá, cá tuột lưỡi mất rồi.'
  };
  function handleEvents() {
    var ev = G.events; G.events = [];
    ev.forEach(function (e) {
      var d = e.data;
      switch (e.type) {
        case 'cast': A.cast(); break;
        case 'splash': A.splash(); R.splash(R.sx(G.hook.x), R.L.surf, 10); break;
        case 'nibble': A.nibble(); R.nibble(); R.bubbles(R.sx(G.hook.x), R.sy(G.hook.y), 2); break;
        case 'bite': A.bite(); R.splash(R.L.bobberX || R.sx(G.hook.x), R.L.surf, 6); if (navigator.vibrate) try { navigator.vibrate(60); } catch (x) { } break;
        case 'hook': A.hook(); R.splash(R.sx(G.hook.x), R.L.surf, 14); break;
        case 'thrash': R.fx.shake = Math.min(1, 0.4 + d.r * 0.4); R.splash(R.sx(G.hook.x), R.L.surf, 5); break;
        case 'escape': A.snap(); UI.toast(ESCAPE_MSG[d.why] || 'Cá thoát mất rồi!', 'bad'); break;
        case 'miss':
          A.miss();
          UI.toast(d.early ? '🙊 Giật sớm quá! Cá sợ bỏ đi. Chờ dấu <b>!</b> rồi hãy giật.' : '🐢 Chậm tay quá, cá ăn mồi rồi bỏ đi.', 'bad');
          break;
        case 'catch':
          A.catchFish(d.sp.rarity);
          R.splash(R.L.tipX, R.L.surf, 16);
          UI.showCard(d);
          break;
        case 'cardClose': UI.hideCard(); break;
        case 'quest': A.quest(); UI.toast('📜 Xong nhiệm vụ: ' + d.q.text + ' <b>+' + UI.fmt(d.q.reward) + ' 🪙</b>', 'good'); break;
        case 'legend': A.legend(); UI.toast('✨ Cá huyền thoại <b>' + d.sp.name + '</b> vừa xuất hiện!', 'gold'); break;
        case 'weather':
          if (d.w === 'storm') UI.toast('⛈️ ' + NGO.weatherName('storm') + ' tới! Cá to hay xuất hiện, bán đắt hơn.', 'info');
          break;
        case 'travel': UI.toast('🧭 Đã tới <b>' + d.zone.name + '</b>', 'info'); break;
      }
    });
  }

  /* ------------------------- MÀN MỞ ĐẦU ------------------------- */
  var started = false;
  function start() {
    if (started) return;
    started = true; A.unlock();
    $('title').classList.add('hidden');
    if (G.save.stats.caught === 0) {
      setTimeout(function () { UI.toast('👋 Chào ngư ông nhỏ! <b>Giữ nút 🎣</b> rồi thả tay để ném câu.', 'info'); }, 500);
    }
  }
  $('btn-start').addEventListener('click', start);
  if (G.save.stats.caught > 0) {
    $('btn-start').textContent = '▶ Chơi tiếp';
    $('title-sub').textContent = 'Đã câu ' + G.save.stats.caught + ' con · Bách khoa ' + NGO.zoneCodexCount(-1) + '/66 · 🪙 ' + UI.fmt(G.save.money);
  }

  /* ------------------------- D. VÒNG LẶP ------------------------- */
  UI.init();
  resize();
  var lastT = performance.now(), t = 0, idleWait = 0;
  function loop(now) {
    requestAnimationFrame(loop); // đặt khung sau trước, để lỗi bất ngờ không làm đứng game
    var dt = Math.min(0.05, (now - lastT) / 1000);
    lastT = now; t += dt;
    if (started) NGO.update(dt);
    handleEvents();
    // Chờ lâu mà không có cá: gợi ý đổi mồi / độ sâu
    if (started && G.fs === 'wait' && !G.target && !G.paused) {
      idleWait += dt;
      if (idleWait > 15) { idleWait = -40; UI.toast('🤔 Chưa có cá cắn? Thử ném chỗ khác, đổi độ sâu hoặc đổi mồi 🪱', 'info'); }
    } else if (G.fs !== 'wait') idleWait = Math.min(idleWait, 0) + (idleWait < 0 ? dt : 0);
    // tiếng cuộn dây khi đang kéo
    if (G.fs === 'reel' && G.holding) { tickT -= dt; if (tickT <= 0) { tickT = 0.09; A.tick(); } }
    A.update(dt);
    R.frame(ctx, t, dt);
    UI.update();
  }
  requestAnimationFrame(loop);
  window.NGO_READY = true;
})();
