/* =========================================================================
 * ĐUA XE ĐÈO DỐC — LUỒNG GAME CHÍNH
 * Gồm: (1) lưu tiến trình, (2) quản lý cuộc đua & camera,
 *      (3) hiệu ứng theo sự kiện, (4) vòng lặp khung hình.
 * Thứ tự nạp file: data → track → sim → render → input → audio → ui → game.js
 * ========================================================================= */
(function () {
  'use strict';
  const DX = window.DX;
  const CB = DX.CB;

  /* =====================================================================
   * 1. LƯU TIẾN TRÌNH (localStorage, khoá có tiền tố "dxdd_")
   * =================================================================== */
  const SAVE_KEY = 'dxdd_save';
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;

  function defaultSave() {
    return {
      v: 1,
      money: 0,
      car: 0,
      cars: { 0: { up: { dc: 0, hs: 0, lop: 0, nitro: 0, than: 0 }, paint: DX.CARS[0].color } },
      stages: Array.from({ length: 30 }, () => ({ stars: 0, best: 0, won: false, top3: false })),
      tt: Array.from({ length: 30 }, () => ({ best: 0, medal: 0 })),
      cupBonus: [false, false, false, false, false],
      settings: { diff: 'thuong', autoGas: coarse, hint: true, camRot: false, sound: true, names: true, touch: 'auto' },
      stats: { races: 0, wins: 0, coins: 0 },
      lastStage: 0,
    };
  }

  const S = (DX.Save = { data: null });
  S.load = function () {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch (e) { d = null; }
    const def = defaultSave();
    if (!d || d.v !== 1) d = def;
    // bổ sung trường còn thiếu (khi game được cập nhật)
    for (const k in def) if (d[k] == null) d[k] = def[k];
    for (const k in def.settings) if (d.settings[k] == null) d.settings[k] = def.settings[k];
    while (d.stages.length < 30) d.stages.push({ stars: 0, best: 0, won: false, top3: false });
    while (d.tt.length < 30) d.tt.push({ best: 0, medal: 0 });
    S.data = d;
    return d;
  };
  S.write = function () {
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(S.data)); } catch (e) { /* bộ nhớ đầy hoặc chế độ ẩn danh */ }
  };
  S.reset = function () {
    const keep = S.data.settings;
    S.data = defaultSave();
    S.data.settings = keep;
    S.write();
  };

  S.totalStars = () => S.data.stages.reduce((s, x) => s + x.stars, 0);
  S.cupStars = (k) => S.data.stages.slice(k * 6, k * 6 + 6).reduce((s, x) => s + x.stars, 0);
  S.cupOpen = function (k) {
    if (k === 0) return true;
    return S.totalStars() >= CB.CUP_STARS[k] && S.data.stages[k * 6 - 1].top3;
  };
  S.stageOpen = function (i) {
    const k = Math.floor(i / 6);
    if (!S.cupOpen(k)) return false;
    return i % 6 === 0 || S.data.stages[i - 1].top3;
  };
  S.maxCupOpen = function () { let k = 0; while (k < 4 && S.cupOpen(k + 1)) k++; return k; };
  S.owned = (i) => !!S.data.cars[i];
  S.carUp = (i) => (S.data.cars[i] ? S.data.cars[i].up : { dc: 0, hs: 0, lop: 0, nitro: 0, than: 0 });
  S.playerStats = (i) => {
    if (i == null) i = S.data.car;
    return DX.carStats(DX.CARS[i], S.carUp(i));
  };
  S.paint = (i) => (S.data.cars[i] && S.data.cars[i].paint) || DX.CARS[i].color;

  // Ghi kết quả một chặng đua. Trả về các dòng thông báo thêm (mở khoá…)
  S.applyRace = function (stage, res) {
    const d = S.data, st = d.stages[stage];
    const cupsBefore = [0, 1, 2, 3, 4].map(S.cupOpen);
    const notes = [];
    d.money += res.money;
    d.stats.races++;
    d.stats.coins += res.coins;
    if (res.place === 1) { d.stats.wins++; st.won = true; }
    if (res.place <= 3) st.top3 = true;
    st.stars = Math.max(st.stars, res.stars);
    if (!st.best || res.time < st.best) { res.newBest = !!st.best; st.best = res.time; }
    // thắng cả 6 chặng của giải → thưởng giải
    const k = Math.floor(stage / 6);
    if (!d.cupBonus[k] && d.stages.slice(k * 6, k * 6 + 6).every((x) => x.won)) {
      d.cupBonus[k] = true;
      const bonus = Math.round(DX.stageReward(k * 6 + 5) * CB.CUP_BONUS);
      d.money += bonus;
      res.lines.push(['🏆 Vô địch ' + DX.CUPS[k].name, bonus]);
      res.money += bonus;
    }
    for (let c = 1; c < 5; c++) if (!cupsBefore[c] && S.cupOpen(c)) notes.push('🔓 Mở khoá ' + DX.CUPS[c].name + '!');
    for (let c = 1; c < 8; c++) if (DX.CARS[c].cup && !cupsBefore[DX.CARS[c].cup] && S.cupOpen(DX.CARS[c].cup)) notes.push('🚗 Có thể mua xe ' + DX.CARS[c].name);
    d.lastStage = stage;
    S.write();
    return notes;
  };

  // Ghi kết quả chế độ tính giờ
  S.applyTT = function (stage, time) {
    const d = S.data, tt = d.tt[stage];
    const medals = DX.medalTimes(stage); // [đồng, bạc, vàng]
    let medal = 0;
    for (let m = 0; m < 3; m++) if (time <= medals[m]) medal = m + 1;
    const lines = [];
    const base = DX.stageReward(stage);
    for (let m = tt.medal; m < medal; m++) lines.push([['Huy chương Đồng', 'Huy chương Bạc', 'Huy chương Vàng'][m] + ' (lần đầu)', Math.round(base * CB.TT_REWARD[m])]);
    const money = lines.reduce((s, l) => s + l[1], 0);
    const newBest = !tt.best || time < tt.best;
    if (newBest) tt.best = time;
    tt.medal = Math.max(tt.medal, medal);
    d.money += money;
    S.write();
    return { medal, lines, money, newBest, medals, time };
  };

  /* =====================================================================
   * 2. TRẠNG THÁI GAME & CAMERA
   * =================================================================== */
  const Game = (DX.Game = {
    race: null,        // cuộc đua đang chơi
    demo: null,        // cuộc đua trình diễn phía sau menu
    paused: false,
    raceInfo: null,    // {stage, mode}
    ui: { msg: '', msgT: 0, scale: 1, touch: false },
    cam: { x: 0, y: 0, zoom: 1, rot: null, ang: 0 },
    shake: 0,
    doneT: 0,
  });

  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;

  function resize() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = cv.width = Math.round(window.innerWidth * dpr);
    H = cv.height = Math.round(window.innerHeight * dpr);
    cv.style.width = window.innerWidth + 'px';
    cv.style.height = window.innerHeight + 'px';
    Game.ui.scale = Math.max(0.78, Math.min(1.35, Math.min(window.innerWidth, window.innerHeight) / 420)) * dpr;
  }
  window.addEventListener('resize', resize);
  window.addEventListener('orientationchange', () => setTimeout(resize, 200));

  Game.racing = () => !!Game.race && !Game.paused && Game.race.state !== 'done';

  function baseZoom(speed) {
    const z = Math.min(Math.sqrt(W * H) / 700, Math.min(W, H) / 540);
    return z * (1 - 0.2 * Math.min(1, speed / 650));
  }

  function updateCam(race, car, dt, snap) {
    const C = Game.cam;
    const rotMode = race === Game.race && S.data.settings.camRot;
    const look = rotMode ? 0.12 : 0.38;
    const tx = car.x + car.vx * look, ty = car.y + car.vy * look;
    const k = snap ? 1 : Math.min(1, dt * 5);
    C.x += (tx - C.x) * k;
    C.y += (ty - C.y) * k;
    C.zoom += (baseZoom(car.speed) - C.zoom) * (snap ? 1 : Math.min(1, dt * 2));
    if (rotMode) {
      const target = -car.h - Math.PI / 2;
      if (snap || C.rot == null) C.ang = target;
      else C.ang += DX.wrapAng(target - C.ang) * Math.min(1, dt * 4);
      C.rot = C.ang;
    } else C.rot = null;
  }

  /* Bắt đầu một cuộc đua: mode = 'race' | 'tt' */
  Game.start = function (stage, mode) {
    const d = S.data;
    Game.raceInfo = { stage, mode };
    Game.race = new DX.Race({
      stage, mode, diff: d.settings.diff,
      player: { def: DX.CARS[d.car], stats: S.playerStats(), color: S.paint(d.car), name: 'Bạn' },
    });
    Game.paused = false;
    Game.doneT = 0;
    Game.resultShown = false;
    DX.FX.reset();
    DX.Input.reset();
    updateCam(Game.race, Game.race.player, 0, true);
    Game.ui.msg = ''; Game.ui.msgT = 0;
    DX.UI.hide();
    showRaceControls(true);
    DX.Audio.unlock();
  };

  Game.quit = function () {
    Game.race = null;
    Game.paused = false;
    showRaceControls(false);
    DX.Audio.engine(false, 0, false);
  };

  Game.pause = function (v) {
    if (!Game.race || Game.race.state === 'done') return;
    Game.paused = v;
    DX.Input.reset();
    if (v) DX.UI.show('pause'); else DX.UI.hide();
    DX.Audio.engine(false, 0, false);
  };

  function showRaceControls(on) {
    const showTouch = on && (S.data.settings.touch === 'on' || (S.data.settings.touch === 'auto' && (coarse || DX.Input.usedTouch)));
    const tl = document.getElementById('touch');
    tl.classList.toggle('hidden', !showTouch);
    tl.classList.toggle('autogas', !!S.data.settings.autoGas);
    document.getElementById('btn-pause').classList.toggle('hidden', !on);
    Game.ui.touch = showTouch;
  }
  Game.refreshControls = () => showRaceControls(!!Game.race);

  // Cuộc đua trình diễn chạy phía sau menu (máy tự lái)
  function newDemo() {
    const open = [];
    for (let i = 0; i < 30; i++) if (S.stageOpen(i)) open.push(i);
    const stage = open[Math.floor(Math.random() * open.length)] || 0;
    const p = DX.stageAI(stage).perf;
    Game.demo = new DX.Race({ stage, mode: 'race', diff: 'thuong', bot: true, seedAdd: Math.floor(Math.random() * 1000),
      player: { def: DX.CARS[S.data.car], stats: DX.aiStats(p * 1.02), color: S.paint(S.data.car), name: 'Bạn' } });
    Game.demo.countdown = 0.5;
    DX.FX.reset();
  }

  /* =====================================================================
   * 3. HIỆU ỨNG THEO SỰ KIỆN CỦA CUỘC ĐUA
   * =================================================================== */
  function say(msg, t, col, big) { Game.ui.msg = msg; Game.ui.msgT = t || 1.5; Game.ui.msgCol = col; Game.ui.msgBig = big; }

  function handleEvents(race, isReal) {
    const A = DX.Audio;
    for (const e of race.events) {
      if (!isReal) continue;
      switch (e.type) {
        case 'beep': A.sfx('beep'); break;
        case 'go': A.sfx('go'); say('XUẤT PHÁT!', 1.0, '#7af07a', true); break;
        case 'coin': A.sfx('coin'); break;
        case 'boost': if (e.car.isPlayer) { A.sfx('boost'); } break;
        case 'slip': if (e.car.isPlayer) { A.sfx('slip'); say(race.track.hazard === 'oil' ? 'Trượt dầu!' : 'Trơn trượt!', 0.8, '#9fe0ff'); } break;
        case 'wall':
          if (e.car.isPlayer) { A.sfx('wall', e.power); Game.shake = Math.min(14, e.power / 30); }
          for (let k = 0; k < 8; k++) DX.FX.puff(e.car.x, e.car.y, (Math.random() - 0.5) * 240, (Math.random() - 0.5) * 240, '#ffb030', 2, 0.35);
          break;
        case 'bump': A.sfx('bump'); Game.shake = Math.max(Game.shake, 4); break;
        case 'lap':
          A.sfx('lap');
          if (e.car.lapCount === race.laps - 1) say('VÒNG CUỐI!', 1.8, '#ffd23f', true);
          else say('Vòng ' + (e.car.lapCount + 1) + '/' + race.laps, 1.4);
          break;
        case 'respawn': if (e.car.isPlayer) say('Đưa xe về đường', 1.2); break;
        case 'finish':
          if (e.car.isPlayer) {
            A.sfx('finish');
            if (race.mode === 'race') say(e.car.place === 1 ? 'VỀ NHẤT!' : 'VỀ ĐÍCH: Hạng ' + e.car.place, 3, e.car.place === 1 ? '#ffd23f' : '#fff', true);
            else say('VỀ ĐÍCH!', 3, '#ffd23f', true);
          }
          break;
      }
    }
  }

  // Khói, bụi, vệt lốp
  function emitFX(race, dt) {
    const th = DX.THEMES[race.track.theme];
    for (const c of race.cars) {
      const slide = c.drift || c.sliding > 120 || ((c.surface === 'oil' || c.surface === 'ice') && c.speed > 80);
      const cos = Math.cos(c.h), sin = Math.sin(c.h);
      const bx = c.x - cos * 15, by = c.y - sin * 15;
      const w1x = bx - sin * 9, w1y = by + cos * 9, w2x = bx + sin * 9, w2y = by - cos * 9;
      if (slide && c.speed > 60) {
        if (c._sk) { DX.FX.skid(c, c._sk[0], c._sk[1], w1x, w1y); DX.FX.skid(c, c._sk[2], c._sk[3], w2x, w2y); }
        c._sk = [w1x, w1y, w2x, w2y];
        if (Math.random() < 0.5) DX.FX.puff(bx, by, -c.vx * 0.1 + (Math.random() - 0.5) * 30, -c.vy * 0.1 + (Math.random() - 0.5) * 30,
          th.snow ? '#ffffff' : th.night ? '#888' : '#d8d8d8', 6, 0.6);
      } else c._sk = null;
      if ((c.offroad || c.surface === 'sand' || c.surface === 'water') && c.speed > 80 && Math.random() < 0.6) {
        const col = c.surface === 'water' ? '#bfe4ff' : c.surface === 'sand' ? '#e8c088' : th.bg2;
        DX.FX.puff(bx, by, -c.vx * 0.15 + (Math.random() - 0.5) * 40, -c.vy * 0.15 + (Math.random() - 0.5) * 40, col, 7, 0.7);
      }
      if (c.boostT > 0.45) DX.FX.puff(bx, by, -c.vx * 0.2, -c.vy * 0.2, '#ffd23f', 4, 0.3);
    }
  }

  /* =====================================================================
   * 4. VÒNG LẶP KHUNG HÌNH
   * =================================================================== */
  const STEP = 1 / 60;
  let acc = 0, last = 0, tAll = 0;

  function frame(ts) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (ts - (last || ts)) / 1000);
    last = ts;
    tAll += dt;
    const race = Game.race;
    const real = !!race;
    const R = real ? race : Game.demo;
    if (!R) { if (!real) newDemo(); return; }

    if (!(real && Game.paused) && !document.hidden) {
      acc += dt;
      let n = 0;
      while (acc >= STEP && n < 5) {
        const inp = real ? DX.Input.read(STEP, S.data.settings.autoGas) : null;
        R.step(STEP, inp);
        handleEvents(R, real);
        emitFX(R, STEP);
        acc -= STEP; n++;
      }
      if (n === 5) acc = 0;
      DX.FX.update(dt);
      if (Game.ui.msgT > 0) Game.ui.msgT -= dt;
    }

    // camera theo người chơi (hoặc xe dẫn đầu ở màn trình diễn)
    const focus = real ? R.player : (R.order ? R.order[0] : R.player);
    updateCam(R, focus, dt, false);

    // vẽ
    const C = Game.cam;
    let cam = C;
    if (Game.shake > 0.2) {
      cam = { ...C, x: C.x + (Math.random() - 0.5) * Game.shake, y: C.y + (Math.random() - 0.5) * Game.shake };
      Game.shake *= Math.pow(0.02, dt);
    }
    DX.Render.drawRace(ctx, R, cam, W, H, tAll, { names: real && S.data.settings.names });
    if (real) {
      if (S.data.settings.hint && R.state !== 'done') DX.Render.drawHint(ctx, R, cam, W, H);
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      DX.Render.drawHUD(ctx, R, W, H, Game.ui);
      const p = R.player;
      DX.Audio.engine(!Game.paused && R.state !== 'done', p.speed / p.stats.top, p.nitroOn);
    }

    // về đích → chờ một chút rồi hiện bảng kết quả
    if (real && R.state === 'done' && !Game.resultShown) {
      Game.doneT += dt;
      if (!Game.resultData) {
        const info = Game.raceInfo;
        if (info.mode === 'race') {
          const res = R.result(S.data);
          const notes = S.applyRace(info.stage, res);
          Game.resultData = { kind: 'race', res, notes, info };
        } else {
          const res = S.applyTT(info.stage, R.player.finishTime);
          Game.resultData = { kind: 'tt', res, info, coins: R.player.coins };
        }
      }
      if (Game.doneT > 1.8) {
        Game.resultShown = true;
        showRaceControls(false);
        DX.Audio.engine(false, 0, false);
        DX.UI.show('result', Game.resultData);
        Game.resultData = null;
      }
    }
    // màn trình diễn: hết đua thì đổi đường khác
    if (!real && R.state === 'done') { Game.demoT = (Game.demoT || 0) + dt; if (Game.demoT > 3) { Game.demoT = 0; newDemo(); } }
  }

  /* =====================================================================
   * KHỞI ĐỘNG
   * =================================================================== */
  S.load();
  DX.Audio.setOn(S.data.settings.sound);
  resize();
  DX.Input.init(document.getElementById('touch'));
  DX.Input.onPause = () => { if (Game.race && Game.race.state !== 'done') Game.pause(!Game.paused); };
  document.getElementById('btn-pause').addEventListener('click', () => Game.pause(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden && Game.racing()) Game.pause(true); });
  window.addEventListener('pointerdown', () => DX.Audio.unlock(), { once: false, passive: true });
  window.addEventListener('keydown', () => DX.Audio.unlock(), { passive: true });
  newDemo();
  DX.UI.show('menu');
  requestAnimationFrame(frame);
})();
