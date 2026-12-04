/* ==========================================================================
   main.js — LUỒNG CHÍNH: co giãn màn hình, vòng lặp khung hình,
   bắt đầu / tạm dừng / kết thúc trận, nút cảm ứng.
   ========================================================================== */
var PD = globalThis.PD;

PD.Main = (function () {
  const CB = PD.CB;
  let cv, ctx, view = { scale: 1, ox: 0, oy: 0, cw: 0, ch: 0, dpr: 1, topPad: 0, shakeOn: true };
  let H = 640;
  let game = null, state = 'menu', lastOpts = null;
  let lastT = 0, clock = 0;
  let btnBomb, btnSkill, btnPause, touchUI;
  let demoScroll = 0;

  /* ---------- co giãn theo màn hình ---------- */
  function resize() {
    const dpr = Math.min(2, globalThis.devicePixelRatio || 1);
    const cw = innerWidth, ch = innerHeight;
    cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
    cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
    // Điện thoại dọc: kéo dài vùng chơi theo chiều cao để lấp đầy màn hình
    H = cw < ch ? Math.max(CB.H_MIN, Math.min(CB.H_MAX, CB.W * ch / cw)) : (ch < 500 ? CB.H_MIN : 640);
    // (điện thoại xoay ngang: khung thấp hơn để máy bay to hơn)
    const scale = Math.min(cw / CB.W, ch / H);
    view = { scale, ox: (cw - CB.W * scale) / 2, oy: (ch - H * scale) / 2, cw, ch, dpr, topPad: safeTop() / scale, shakeOn: PD.Save.d.settings.shake };
    PD.Input.setScale(scale);
    if (game) game.H = H;
    placeButtons();
  }
  function safeTop() {
    const probe = document.getElementById('safe-probe');
    return probe ? probe.getBoundingClientRect().height : 0;
  }
  // Đặt nút bom/kỹ năng: bên trong khung chơi, hoặc hai bên nếu màn hình ngang đủ rộng
  function placeButtons() {
    const v = view, fw = CB.W * v.scale, fh = H * v.scale;
    const side = v.ox > 100;
    const r = document.documentElement.style;
    r.setProperty('--fx', v.ox + 'px'); r.setProperty('--fy', v.oy + 'px');
    r.setProperty('--fw', fw + 'px'); r.setProperty('--fh', fh + 'px');
    touchUI.classList.toggle('side', side);
  }

  /* ---------- bắt đầu trận ---------- */
  function tipsFor(level, hero) {
    if (hero) return [];
    const T = {
      0: [[0.5, 'Kéo ngón tay (hoặc phím mũi tên) để bay. Máy bay TỰ BẮN!'], [7, 'Chấm đỏ giữa máy bay là chỗ duy nhất bị trúng đạn.'],
          [14, 'Bắn hộp xanh có chữ P để bắn nhiều tia hơn!'], [30, 'Gặp nguy hiểm? Bấm 💣 (phím X) để xoá sạch đạn.']],
      1: [[1, 'Hạ quái để nạp thanh ✨. Đầy rồi thì bấm ✨ (phím Z) dùng tuyệt chiêu!']],
      2: [[1, 'Cuối màn này có TRÙM PHỤ. Cố lên!']],
      4: [[1, '⚠️ Từ màn này quái bắn nhiều hơn hẳn. Luồn lách cẩn thận nhé!']],
      5: [[1, 'Trùm có thanh máu nhiều đoạn. Mỗi đoạn là một kiểu tấn công mới!']],
    };
    return (T[level] || []).map(([t, text]) => ({ t, text }));
  }
  function begin(opts) {
    PD.Audio.init();
    lastOpts = opts;
    const lo = PD.Save.loadout();
    game = new PD.Game(Object.assign({ H }, lo, opts));
    state = 'play';
    PD.UI.hide(); PD.UI.hideModal();
    PD.Input.clear();
    touchUI.classList.remove('hidden');
    btnPause.classList.remove('hidden');
    PD.Audio.music(game.region);
    updateButtons();
  }
  function startLevel(i, hero) { begin({ mode: 'campaign', level: i, hero: !!hero, tips: tipsFor(i, hero) }); }
  function startEndless() { begin({ mode: 'endless' }); }
  function retry() { if (lastOpts) begin(Object.assign({}, lastOpts, { tips: lastOpts.mode === 'campaign' ? tipsFor(lastOpts.level, lastOpts.hero) : [] })); }

  function pause() {
    if (state !== 'play') return;
    state = 'paused';
    PD.UI.showPause();
  }
  function resume() { if (state === 'paused') { state = 'play'; PD.UI.hideModal(); PD.Input.clear(); lastT = performance.now(); } }
  function quit() {
    // Thoát giữa chừng: vẫn giữ xu đã nhặt (thân thiện với trẻ), không tính thắng
    if (game && !game.over) {
      const s = game.stats;
      PD.Save.d.coins += s.coins;
      PD.Save.d.stats.kills += s.kills;
      PD.Save.save();
    }
    toMenu('title');
  }
  function toMenu(scr, a) {
    game = null; state = 'menu';
    touchUI.classList.add('hidden'); btnPause.classList.add('hidden');
    PD.UI.hideModal();
    PD.UI.show(scr, a);
    PD.Audio.music(5);
  }
  function finish() {
    const res = game.result;
    const sum = PD.Save.applyRun(res);
    setTimeout(() => {
      state = 'menu'; game = null;
      touchUI.classList.add('hidden'); btnPause.classList.add('hidden');
      PD.UI.show('result', { res, sum });
      PD.Audio.music(5);
    }, 300);
    state = 'done';
  }

  /* ---------- âm thanh + rung theo sự kiện trận ---------- */
  function handleEvents() {
    const vib = PD.Save.d.settings.vib && navigator.vibrate;
    for (const e of game.events) {
      PD.Audio.play(e.n);
      if (vib) {
        if (e.n === 'hurt') navigator.vibrate(120);
        else if (e.n === 'bomb' || e.n === 'bigboom') navigator.vibrate(60);
      }
    }
    game.events.length = 0;
  }
  function updateButtons() {
    if (!game) return;
    btnBomb.querySelector('b').textContent = game.p.bombs;
    btnBomb.classList.toggle('empty', game.p.bombs <= 0);
    const g = Math.min(1, game.gauge / game.gaugeMax);
    btnSkill.style.setProperty('--g', game.skillT > 0 ? 1 : g);
    btnSkill.classList.toggle('ready', g >= 1 && game.skillT <= 0);
    btnSkill.classList.toggle('active', game.skillT > 0);
    const S = PD.SKILLS.find(s => s.id === game.skill);
    btnSkill.querySelector('span').textContent = S ? S.icon : '✨';
  }

  /* ---------- vòng lặp ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = (now - lastT) / 1000; lastT = now;
    if (!(dt > 0)) dt = 0; if (dt > 0.1) dt = 0.1;
    clock += dt;
    if (state === 'play' && game) {
      if (PD.Input.takePause()) { pause(); }
      else {
        const inp = PD.Input.consume();
        // chia nhỏ bước để va chạm chính xác
        const steps = Math.ceil(dt / (1 / 60));
        const sdt = dt / Math.max(1, steps);
        for (let k = 0; k < steps && !game.over; k++) {
          game.update(sdt, k === 0 ? inp : { kx: inp.kx, ky: inp.ky });
        }
        handleEvents();
        updateButtons();
        if (game.over) finish();
      }
    } else if (state === 'paused') {
      PD.Input.takePause() && resume();
    }
    if (game) PD.Render.draw(ctx, game, view, clock);
    else drawDemo(dt);
  }

  // Nền chạy phía sau menu
  function drawDemo(dt) {
    demoScroll += dt * 40;
    const v = view;
    ctx.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, v.cw, v.ch);
    const s = Math.max(v.cw / CB.W, v.ch / H);
    ctx.save();
    ctx.translate((v.cw - CB.W * s) / 2, (v.ch - H * s) / 2); ctx.scale(s, s);
    PD.Render.drawBg(ctx, Math.floor(clock / 20) % 5, demoScroll, -20, CB.W + 20, H, clock);
    const P = PD.PLANES.find(p => p.id === PD.Save.d.sel.plane) || PD.PLANES[0];
    PD.Render.drawPlane(ctx, P, CB.W / 2 + Math.sin(clock * 0.8) * 60, H * 0.78 + Math.sin(clock * 1.3) * 10, 1.6, Math.cos(clock * 0.8) * 0.5, clock);
    ctx.restore();
  }

  function applySettings() {
    const s = PD.Save.d.settings;
    PD.Audio.setSfx(s.sfx); PD.Audio.setMusic(s.music);
    view.shakeOn = s.shake;
  }

  function init() {
    cv = document.getElementById('cv');
    ctx = cv.getContext('2d');
    btnBomb = document.getElementById('btn-bomb');
    btnSkill = document.getElementById('btn-skill');
    btnPause = document.getElementById('btn-pause');
    touchUI = document.getElementById('touch');
    PD.Save.load();
    PD.Input.init(cv);
    PD.UI.init();
    applySettings();
    // nút cảm ứng: dùng pointerdown để phản hồi tức thì
    const tap = (el, fn) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); fn(); });
    tap(btnBomb, () => PD.Input.pressBomb());
    tap(btnSkill, () => PD.Input.pressSkill());
    tap(btnPause, () => pause());
    addEventListener('resize', resize);
    addEventListener('orientationchange', () => setTimeout(resize, 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    addEventListener('blur', () => pause());
    // Mở âm thanh ở lần chạm đầu tiên (trình duyệt yêu cầu)
    const unlock = () => { PD.Audio.init(); if (state === 'menu') PD.Audio.music(5); };
    addEventListener('pointerdown', unlock, { once: true });
    addEventListener('keydown', unlock, { once: true });
    resize();
    PD.UI.show('title');
    lastT = performance.now();
    requestAnimationFrame(frame);
  }

  return { init, startLevel, startEndless, retry, resume, quit, applySettings, get game() { return game; } };
})();

addEventListener('DOMContentLoaded', () => PD.Main.init());
