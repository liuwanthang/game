/* =====================================================================
   LUỒNG CHÍNH: khởi động, vòng lặp, co giãn màn hình, nhạc theo vùng
   ===================================================================== */
'use strict';
(function () {
  var cv, ctx, game = null, last = 0, autosaveT = 0;
  var M = TG.Main = { paused: false };
  var $ = function (id) { return document.getElementById(id); };

  function init() {
    cv = $('cv');
    cv.width = TG.W * TG.RSCALE; cv.height = TG.H * TG.RSCALE;
    ctx = cv.getContext('2d');
    TG.makeIcons();
    var st = TG.loadSettings();
    TG.Audio.sfxOn = st.sfx !== false; TG.Audio.musicOn = st.music !== false;
    var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
    document.body.classList.toggle('touch', touch);
    TG.Input.isTouch = touch;
    TG.Input.setupTouch();
    $('btn-menu').addEventListener('click', function (e) { e.preventDefault(); if (game && !TG.UI.cur) { if (TG.UI.menuOpen) TG.UI.closeMenu(); else TG.UI.openMenu(); } });
    $('dialog').addEventListener('click', function () { TG.UI.advance(); });
    $('slot').addEventListener('click', function () { if (game) game.swapItem(); });
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', function () { setTimeout(layout, 200); });
    document.addEventListener('visibilitychange', function () { if (document.hidden && game) game.autosave(); });
    window.addEventListener('pagehide', function () { if (game) game.autosave(); });
    // chặn cuộn/zoom trên điện thoại
    document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('.mbody')) e.preventDefault(); }, { passive: false });
    layout();
    TG.UI.showTitle();
    requestAnimationFrame(loop);
  }

  // Co giãn khung chơi theo màn hình
  function layout() {
    var vw = window.innerWidth, vh = window.innerHeight;
    var touch = document.body.classList.contains('touch');
    var portrait = vh > vw;
    document.body.classList.toggle('portrait', portrait);
    var hud = 40;
    var availW = vw, availH = vh - hud;
    if (touch && portrait) availH = vh - hud - Math.max(190, vh * 0.3);
    if (!touch) { availW = vw - 16; availH = vh - hud - 16; }
    var s = Math.min(availW / TG.W, availH / TG.H);
    var w = Math.floor(TG.W * s), h = Math.floor(TG.H * s);
    var wrap = $('wrap');
    wrap.style.width = w + 'px';
    cv.style.width = w + 'px'; cv.style.height = h + 'px';
    $('stage').style.height = h + 'px';
  }

  M.start = function (fresh) {
    var save = fresh ? null : TG.loadGame();
    if (fresh) TG.deleteSave();
    game = new TG.Game(save, TG.UI.api);
    TG.UI.game = game; TG._game = game;
    TG.UI.lastHud = '';
    TG.UI.hideTitle();
    $('wrap').classList.remove('hidden');
    $('hud').classList.remove('hidden');
    layout();
    TG.UI.hud();
    if (!game.save.introDone) {
      game.save.introDone = true;
      TG.UI.api.dialog({ title: 'Truyền Thuyết Thánh Gióng', lines: [
        'Đời Hùng Vương thứ sáu, ở làng Phù Đổng có cậu bé tên Gióng. Một ngày kia, giặc Ân kéo đến xâm lược nước ta.',
        'Nghe sứ giả tìm người tài, Gióng vươn vai đứng dậy: "Hãy rèn cho ta ngựa sắt, roi sắt, áo giáp sắt, ta sẽ phá tan lũ giặc!"',
        'Nhưng sắt thần đã bị yêu quái giấu trong sáu hang động. Gióng phải tự mình đi tìm 6 Mảnh Sắt Thần mang về lò rèn của làng.',
        'Hãy nói chuyện với Mẹ và dân làng (bấm nút ĐÁNH khi đứng trước mặt họ). Hang Rừng Tre ở phía tây làng!',
      ] });
      game.autosave();
    }
    M.paused = false;
  };
  M.toTitle = function () {
    if (game) game.autosave();
    game = null; TG.UI.game = null;
    $('wrap').classList.add('hidden'); $('hud').classList.add('hidden');
    TG.UI.bossBar(null);
    TG.UI.showTitle();
  };

  function pickMusic() {
    if (!game) return 'village';
    var r = game.room;
    if (game.boss) return 'boss';
    if (r.map !== 'ow') return 'dungeon';
    var reg = r.region;
    if (reg === 1) return 'village';
    if (reg === 2 || reg === 5) return 'field';
    return 'wild';
  }

  function loop(ts) {
    var dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    var I = TG.Input, UI = TG.UI;
    if (!game) {
      if (!$('title').classList.contains('hidden')) {
        TG.UI.drawTitleArt();
        if (I.take('ok') || I.take('atk')) { var b = $('t-cont') || $('t-new'); if (b) b.click(); }
      }
      requestAnimationFrame(loop);
      return;
    }
    TG.Audio.music(game.boss ? 'boss' : pickMusic());
    if (M.paused) { /* chờ màn kết thúc */ }
    else if (UI.cur) UI.updateDialog(dt);
    else if (UI.menuOpen) { UI.updateMenu(); if (UI.tab === 'map') UI.drawMap(); }
    else {
      if (I.take('menu')) UI.openMenu();
      else if (I.take('map')) UI.openMenu('map');
      else {
        var mv = I.readMove();
        game.input.mx = mv[0]; game.input.my = mv[1];
        if (I.take('atk')) game.input.atk = true;
        if (I.take('item')) game.input.item = true;
        if (I.take('swap')) game.input.swap = true;
        I.take('ok');
        game.update(dt);
        autosaveT += dt;
        if (autosaveT > 20) { autosaveT = 0; game.autosave(); }
      }
    }
    document.body.classList.toggle('blocking', UI.blocking() || M.paused);
    // rung màn hình
    var sx = 0, sy = 0;
    if (UI.shakeT > 0) { UI.shakeT -= dt; sx = (Math.random() - 0.5) * 4; sy = (Math.random() - 0.5) * 4; }
    TG.renderFrame(ctx, game, sx, sy);
    UI.hud();
    requestAnimationFrame(loop);
  }

  window.addEventListener('load', init);
})();
