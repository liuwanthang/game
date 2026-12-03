// =====================================================================
//  NINJA MÂY TRẮNG — LUỒNG CHÍNH
//  Vòng lặp khung hình, chuyển màn hình, xử lý sự kiện → âm thanh + lưu.
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const CB = NJ.CB;
  const STEP = 1 / 60;
  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  const touchEl = document.getElementById('touch');
  const pauseBtn = document.getElementById('btn-pause');
  const Save = NJ.Save, UI = NJ.UI, Input = NJ.Input, Audio = NJ.Audio, R = NJ.Render;

  let state = 'menu';       // menu | play | pause | result
  let game = null, demo = null;
  let acc = 0, last = performance.now(), dpr = 1;
  let pendingSkill = null, pendingEnding = false;

  Save.load();
  if (matchMedia('(pointer: coarse)').matches) { Input.mode = 'dt'; R.inputMode = 'dt'; }
  Audio.sfxOn = Save.d.am; Audio.musicOn = Save.d.nhac;
  Input.bindTouch(touchEl);

  // ---------------------------------------------------------------
  //  KÍCH THƯỚC & NÚT CẢM ỨNG
  // ---------------------------------------------------------------
  function touchVisible() {
    const m = Save.d.nut;
    if (m === 'on') return true;
    if (m === 'off') return false;
    return Input.mode === 'dt' || matchMedia('(pointer: coarse)').matches;
  }
  function viewRect() {
    const W = innerWidth, H = innerHeight;
    if (state !== 'menu' && touchVisible() && H > W) return { w: W, h: Math.round(H - Math.min(230, H * 0.3)) };
    return { w: W, h: H };
  }
  function resize() {
    dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = Math.round(innerWidth * dpr); cv.height = Math.round(innerHeight * dpr);
    cv.style.width = innerWidth + 'px'; cv.style.height = innerHeight + 'px';
    updateTouch();
  }
  function updateTouch() {
    const on = (state === 'play') && touchVisible();
    touchEl.classList.toggle('hidden', !on);
    document.body.classList.toggle('portrait', innerHeight > innerWidth);
    pauseBtn.classList.toggle('hidden', state !== 'play');
    if (game) {
      touchEl.querySelector('[data-k=dash]').classList.toggle('hidden', !game.sk.dash);
      touchEl.querySelector('[data-k=skill]').classList.toggle('hidden', !game.sk.shadow);
    }
  }
  addEventListener('resize', resize);
  Input.onMode = () => updateTouch();

  // ---------------------------------------------------------------
  //  BẮT ĐẦU / KẾT THÚC MÀN
  // ---------------------------------------------------------------
  function costume() { return NJ.TRANG_PHUC.find((c) => c.id === Save.d.trangPhuc) || NJ.TRANG_PHUC[0]; }
  function startLevel(id) {
    const [w, i] = id.split('-').map(Number);
    const lv = NJ.taoMan(w, i);
    const m = Save.man(id);
    game = new NJ.Game(lv, { skills: Save.kyNang(), nangCap: Save.d.nangCap, daCuon: m.cuon.map(Boolean) });
    game.banked = false;
    state = 'play';
    UI.hide(); UI.closeModal();
    Input.clear(); acc = 0;
    Save.d.tgCuoi = w; Save.save();
    Audio.unlock(); Audio.music(w);
    resize();
    const v = viewRect();
    R.resetCam(game, v.w, v.h);
  }
  // Cộng xu đã nhặt vào túi (kể cả khi thoát giữa chừng)
  function bankCoins() {
    if (!game || game.banked) return;
    game.banked = true;
    Save.d.xu += game.coinsGot; Save.d.tongXu += game.coinsGot;
    Save.d.tgChoi += game.time;
    Save.save();
  }
  function nextId(lv) {
    if (lv.i < 7) return lv.w + '-' + (lv.i + 1);
    if (lv.i === 7 && lv.w < 4) return (lv.w + 1) + '-0';
    return null;
  }
  function finishLevel() {
    const lv = game.lv, m = Save.man(lv.id);
    const first = !m.xong;
    let thuong = first ? CB.XU_HOAN_THANH : 0;
    const toc = game.time <= lv.par;
    const tocMoi = toc && !m.toc;
    if (tocMoi) { thuong += CB.XU_TOC_DO; m.toc = true; }
    if (!m.tg || game.time < m.tg) m.tg = game.time;
    m.xong = true;
    Save.d.xu += thuong;
    bankCoins();
    // Trùm: mở kỹ năng / kết thúc game
    if (lv.boss && !Save.d.trum[lv.w]) {
      Save.d.trum[lv.w] = true;
      if (lv.w < 4) pendingSkill = NJ.KY_NANG[lv.w]; else pendingEnding = true;
    }
    Save.save();
    const sk = Save.kyNang();
    const khoa = lv.req.map((r, s) => (r && !sk[r] && !m.cuon[s] ? NJ.KY_NANG.find((k) => k.id === r).icon : '')).filter(Boolean).join(' ');
    state = 'result';
    updateTouch();
    const nid = nextId(lv);
    UI.result({
      ten: lv.i === 8 ? lv.ten : NJ.THE_GIOI[lv.w].ten + ' ' + lv.ten, boss: !!lv.boss,
      tg: game.time, par: lv.par, toc, tocMoi, xu: game.coinsGot, thuong: first ? CB.XU_HOAN_THANH : 0,
      chet: game.deaths, cuon: m.cuon, moi: game.scrolls, khoa,
      next: nid && !pendingSkill && !pendingEnding && Save.moMan(+nid[0], +nid.split('-')[1]) ? nid : null,
    });
    if (pendingSkill || pendingEnding) {
      setTimeout(() => {
        if (pendingSkill) UI.newSkill(pendingSkill); else UI.ending();
      }, 2200);
    }
  }
  function toMap() {
    bankCoins();
    state = 'menu'; game = null;
    UI.closeModal(); UI.map(); updateTouch();
    Audio.music(-1);
    makeDemo();
  }
  function pauseGame() {
    if (state !== 'play') return;
    state = 'pause'; Input.clear(); updateTouch();
    UI.pause(game);
  }
  function resume() {
    if (state !== 'pause') return;
    UI.closeModal(); state = 'play'; Input.clear(); acc = 0; last = performance.now(); updateTouch();
  }
  Input.onPause = () => {
    if (state === 'play') pauseGame();
    else if (state === 'pause') resume();
  };
  pauseBtn.addEventListener('click', () => { Audio.play('click'); pauseGame(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  // ---------------------------------------------------------------
  //  NÚT BẤM TRONG GIAO DIỆN
  // ---------------------------------------------------------------
  UI.init({
    title: () => UI.title(),
    map: (w) => { Audio.unlock(); UI.map(w != null ? +w : undefined); makeDemo(); },
    play: (id) => startLevel(id),
    lockedWorld: (w) => UI.toast('Hạ trùm của ' + NJ.THE_GIOI[w - 1].ten + ' để mở vùng đất này'),
    lockedLevel: (id) => {
      const i = +id.split('-')[1];
      UI.toast(i === 8 ? `Gom ${CB.CUON_MO_BI_MAT} cuộn bí kíp ở vùng đất này để mở màn bí mật` : 'Qua màn trước để mở màn này');
    },
    shop: (tab) => UI.shop(tab),
    skills: () => UI.skills(),
    settings: (a) => UI.settings(),
    help: () => UI.help(),
    closeModal: () => { UI.closeModal(); if (state === 'pause') UI.pause(game); },
    resume: () => resume(),
    restart: () => { const id = game.lv.id; bankCoins(); startLevel(id); },
    quit: () => toMap(),
    next: () => { const n = nextId(game.lv); if (n) startLevel(n); },
    closeSkill: () => { pendingSkill = null; pendingEnding = false; toMap(); },
    buy: (id) => {
      const u = NJ.NANG_CAP.find((x) => x.id === id), lvl = Save.d.nangCap[id] || 0, price = u.gia[lvl];
      if (price == null || Save.d.xu < price) return;
      Save.d.xu -= price; Save.d.nangCap[id] = lvl + 1; Save.save();
      Audio.play('buy'); UI.toast(u.icon + ' ' + u.ten + ' cấp ' + (lvl + 1) + '!');
      UI.shop('up');
    },
    buyCos: (id) => {
      const c = NJ.TRANG_PHUC.find((x) => x.id === id);
      if (Save.d.xu < c.gia) return;
      Save.d.xu -= c.gia; Save.d.coTP.push(id); Save.d.trangPhuc = id; Save.save();
      Audio.play('buy'); UI.shop('cos');
    },
    unlock: (id) => { if (!Save.d.coTP.includes(id)) Save.d.coTP.push(id); Save.d.trangPhuc = id; Save.save(); Audio.play('buy'); UI.shop('cos'); },
    wear: (id) => { Save.d.trangPhuc = id; Save.save(); UI.shop('cos'); },
    toggle: (k) => {
      const d = Save.d;
      if (k === 'nut') d.nut = { auto: 'on', on: 'off', off: 'auto' }[d.nut];
      else d[k] = !d[k];
      Audio.sfxOn = d.am; Audio.musicOn = d.nhac;
      Save.save(); updateTouch();
      if (state === 'pause') UI.pause(game); else UI.settings();
    },
    reset: (yes) => {
      if (yes !== 'yes') return UI.settings(true);
      Save.reset(); Audio.sfxOn = true; Audio.musicOn = true;
      UI.closeModal(); UI.title(); UI.toast('Đã xoá tiến trình');
    },
  });

  // ---------------------------------------------------------------
  //  SỰ KIỆN TRONG MÀN → ÂM THANH / LƯU
  // ---------------------------------------------------------------
  function handleEvents(g) {
    for (const e of g.events) {
      switch (e.t) {
        case 'scroll': {
          const m = Save.man(g.lv.id);
          if (!m.cuon[e.s]) {
            m.cuon[e.s] = 1; Save.d.xu += CB.XU_CUON; Save.save();
            UI.toast(`📜 Cuộn bí kíp mới! +${CB.XU_CUON}🪙  (${S_count(g)}/3)`);
          } else UI.toast('📜 Cuộn này bạn đã có rồi');
          Audio.play('scroll');
          break;
        }
        case 'shake': R.cam.shake = Math.max(R.cam.shake, e.n); break;
        case 'bossStart': UI.toast('👹 ' + e.ten + '!'); Audio.play('roar'); break;
        case 'die': Save.d.chet++; Audio.play('die'); break;
        case 'cp': Audio.play('cp'); break;
        default: Audio.play(e.t);
      }
    }
    g.events.length = 0;
  }
  function S_count(g) { return Save.man(g.lv.id).cuon.reduce((a, b) => a + b, 0); }

  // ---------------------------------------------------------------
  //  MÀN NỀN KHI Ở MENU: ninja tự chạy qua màn đầu của vùng đất đang chọn
  // ---------------------------------------------------------------
  function makeDemo() {
    const w = Save.d.tgCuoi || 0;
    if (demo && demo.lv.w === w) return;
    demo = new NJ.Game(NJ.taoMan(w, 0), { skills: Save.kyNang() });
    demo.f = 0;
    const v = viewRect();
    R.resetCam(demo, v.w, v.h);
  }
  function demoInput(g) {
    const i = NJ.inputRong();
    const f = ++g.f;
    i.right = true;
    const cyc = f % 46;
    i.jump = cyc < 22; i.jumpP = cyc === 0 || cyc === 16;
    i.attackP = f % 40 === 0;
    return i;
  }

  // ---------------------------------------------------------------
  //  VÒNG LẶP
  // ---------------------------------------------------------------
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const v = viewRect();
    if (state === 'play' && game) {
      acc += dt;
      while (acc >= STEP) {
        game.step(STEP, Input.sample());
        handleEvents(game);
        acc -= STEP;
        if (game.won && game.winT > 1.4 && state === 'play') { finishLevel(); break; }
      }
    } else if (state === 'menu' && demo) {
      demo.step(dt, demoInput(demo));
      demo.events.length = 0;
      demo.player.inv = 0;
      if (demo.won || demo.time > 90) { demo = null; makeDemo(); }
    } else if (game && state === 'result') {
      game.step(dt, NJ.inputRong()); game.events.length = 0;
    }
    const g = state === 'menu' ? demo : game;
    if (g) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = '#10131a'; ctx.fillRect(0, 0, cv.width, cv.height);
      R.draw(ctx, g, v, dpr, costume(), dt, state !== 'menu');
    }
    requestAnimationFrame(frame);
  }

  // Lần chạm/bấm đầu tiên mở khoá âm thanh
  addEventListener('pointerdown', () => Audio.unlock(), { once: true });
  addEventListener('keydown', () => Audio.unlock(), { once: true });

  resize();
  makeDemo();
  UI.title();
  requestAnimationFrame(frame);
  NJ.debug = { get game() { return game; }, startLevel, get state() { return state; } };
})();
