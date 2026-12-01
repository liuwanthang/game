/* =====================================================================
   LUỒNG CHÍNH: tải/lưu tiến trình, vòng lặp khung hình, âm thanh nhỏ.
   ===================================================================== */
(function () {
  var L = NT.logic, B = NT.BALANCE, R = NT.render;
  var cv = document.getElementById('cv');
  var ctx = cv.getContext('2d');
  var G = NT.game = { s: null, W: 0, H: 0, settings: { sound: true }, confirmKey: null };

  /* ---------- LƯU / TẢI (localStorage, tiền tố ntdq_) ---------- */
  function readJSON(key) { try { var t = localStorage.getItem(key); return t ? JSON.parse(t) : null; } catch (e) { return null; } }
  function writeJSON(key, v) { try { localStorage.setItem(key, JSON.stringify(v)); return true; } catch (e) { return false; } }
  G.save = function () {
    var copy = Object.assign({}, G.s); delete copy.events;
    writeJSON(B.SAVE_KEY, copy);
  };
  G.saveSettings = function () { writeJSON(B.SETTINGS_KEY, G.settings); };
  G.reset = function () {
    try { localStorage.removeItem(B.SAVE_KEY); } catch (e) { }
    G.s = L.newState();
    G.recenter();
    NT.ui.refresh(true);
    NT.ui.toast('Bắt đầu nông trại mới!', 'good');
  };

  /* ---------- ÂM THANH (WebAudio, không cần file) ---------- */
  var actx = null;
  var SFX = { tap: [520, 0.05], ok: [660, 0.08], bad: [180, 0.15], plant: [440, 0.06], water: [880, 0.05], harvest: [740, 0.09], coin: [988, 0.12] };
  G.sfx = function (name) {
    if (!G.settings.sound || !G.gestured) return;   // trình duyệt chỉ cho phát âm thanh sau lần chạm đầu
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var d = SFX[name] || SFX.tap, o = actx.createOscillator(), g = actx.createGain();
      o.type = name === 'bad' ? 'square' : 'triangle';
      o.frequency.setValueAtTime(d[0], actx.currentTime);
      if (name === 'coin' || name === 'harvest') o.frequency.exponentialRampToValueAtTime(d[0] * 1.5, actx.currentTime + d[1]);
      g.gain.setValueAtTime(0.06, actx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + d[1] + 0.05);
      o.connect(g); g.connect(actx.destination); o.start(); o.stop(actx.currentTime + d[1] + 0.06);
    } catch (e) { }
  };

  ['pointerdown', 'keydown'].forEach(function (ev) { window.addEventListener(ev, function () { G.gestured = true; }, true); });

  /* ---------- KÍCH THƯỚC MÀN HÌNH ---------- */
  function uiPads() {
    var top = document.getElementById('top').getBoundingClientRect();
    var bar = document.getElementById('bottom').getBoundingClientRect();
    return { top: top.bottom + 10, bot: G.H - bar.top };
  }
  function resize() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    G.W = window.innerWidth; G.H = window.innerHeight;
    cv.width = Math.round(G.W * dpr); cv.height = Math.round(G.H * dpr);
    cv.style.width = G.W + 'px'; cv.style.height = G.H + 'px';
    G.dpr = dpr;
    R.clampCam(G.W, G.H);
  }
  G.recenter = function () { var p = uiPads(); R.fitStart(G.W, G.H, p.top, p.bot); };

  /* ---------- VÒNG LẶP ---------- */
  var last = performance.now(), saveT = 0;
  function frame(t) {
    var dt = Math.min(0.1, (t - last) / 1000); last = t;
    if (!document.hidden) {
      L.update(G.s, dt);
      // thông báo từ logic
      G.s.events.forEach(function (e) { NT.ui.toast(e.msg, e.t); if (e.t === 'level') G.sfx('coin'); });
      G.s.events.length = 0;
      NT.input.update(dt);
      NT.ui.tick(dt);
      drawScaled(dt);
      saveT += dt;
      if (saveT >= B.AUTOSAVE_SECONDS) { saveT = 0; G.save(); }
    }
    requestAnimationFrame(frame);
  }
  function drawScaled(dt) {
    // vẽ với hệ số DPR để nét trên màn hình Retina
    var cam = R.cam, z = cam.z;
    cam.z = z * G.dpr;
    var cx = cam.x, cy = cam.y;
    R.draw(ctx, G.s, G.W * G.dpr, G.H * G.dpr, dt, { hints: NT.ui.hints(G.s), hover: NT.input.hover });
    cam.z = z; cam.x = cx; cam.y = cy;
  }

  /* ---------- KHỞI ĐỘNG ---------- */
  function start(hot) {
    var saved = (hot && hot.v === 1) ? hot : readJSON(B.SAVE_KEY);
    G.s = L.load(saved);
    var st = readJSON(B.SETTINGS_KEY); if (st) G.settings = Object.assign(G.settings, st);
    resize();
    NT.ui.init(G);
    NT.input.init(G, cv);
    NT.ui.refresh(true);
    G.recenter();
    window.addEventListener('resize', function () { resize(); });
    document.addEventListener('visibilitychange', function () { if (document.hidden) G.save(); last = performance.now(); });
    window.addEventListener('pagehide', G.save);
    if (!saved) setTimeout(function () { NT.ui.open('help'); }, 300);
    requestAnimationFrame(function (t) { last = t; frame(t); });
  }
  // Giữ tiến trình khi trang được tải lại nóng (trong ứng dụng Claude)
  var hotApi = window.claude && window.claude.hot;
  if (hotApi && hotApi.snapshot) try { hotApi.snapshot(function () { var c = Object.assign({}, G.s); delete c.events; return c; }); } catch (e) { }
  if (hotApi && hotApi.ready) hotApi.ready(start); else start(hotApi && hotApi.data);
})();
