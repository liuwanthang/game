/* =====================================================================
   main.js — Luồng chính: vòng lặp khung hình, bắt đầu/kết thúc bài,
   điều khiển bàn phím + cảm ứng, tạm dừng, ghi kết quả.
   ===================================================================== */
'use strict';

const Game = (() => {
  const B = BALANCE;
  let save = Save.load();
  let screen = 'menu';            // 'menu' | 'play'
  let menuRegion = 0;
  let sess = null;                // phiên chơi hiện tại
  let clock = 0, lastFrame = performance.now();
  const musicCache = new Map();
  const infoCache = new Map();
  const downCount = [[0, 0, 0, 0], [0, 0, 0, 0]];   // số ngón/phím đang giữ mỗi làn
  const pointers = new Map();
  const keysDown = new Map();

  /* ---------------------------- Tiện ích dữ liệu ---------------------------- */
  function music(i) {
    if (!musicCache.has(i)) { const s = SONGS[i]; musicCache.set(i, Music.compose(s, B, REGIONS[s.region])); }
    return musicCache.get(i);
  }
  function songLength(i) { return music(i).duration; }
  function songInfo(i) {
    if (!infoCache.has(i)) {
      const o = {};
      for (const d of DIFFS) { const c = Chart.generate(music(i), SONGS[i], d, B); o[d] = { level: c.level, notes: c.notes.length }; }
      infoCache.set(i, o);
    }
    return infoCache.get(i);
  }
  function persist() { Save.store(save); }
  function resetSave() { save = Save.reset(); Sound.setVolumes(save.settings.music, save.settings.sfx); }
  function claimableCount() {
    const st = Logic.summaryStats(save, B, SONGS, REGIONS);
    return MISSIONS.filter(m => !save.claimed[m.id] && m.v(st) >= m.goal).length;
  }

  /* ------------------------------ Bắt đầu bài ------------------------------- */
  /**
   * opts: { mode: 'single'|'practice'|'duo'|'medley', songIdx, diffs[], region, step, health, list, coins }
   */
  function start(opts) {
    Sound.init();
    Sound.setVolumes(save.settings.music, save.settings.sfx);
    Sound.stopSong(0.05);
    const mode = opts.mode;
    let songIdx = opts.songIdx, diffs = opts.diffs;
    if (mode === 'medley') {
      songIdx = opts.region * 5 + B.MEDLEY_SONGS[opts.step];
      diffs = ['thuong'];
    }
    const song = SONGS[songIdx];
    const practice = mode === 'practice';
    const rate = practice ? B.PRACTICE_RATE : 1;
    const m = music(songIdx);
    const charts = diffs.map(d => {
      const c = Chart.generate(m, song, d, B);
      if (rate !== 1) c.notes.forEach(n => { n.t /= rate; if (n.end) n.end /= rate; });
      return c;
    });
    const players = charts.map(c => {
      const p = Logic.createPlayer(c, B, { noFail: mode === 'duo' || practice, health: opts.health });
      p.flash = [0, 0, 0, 0]; p.pop = null; p.comboPop = 0;
      return p;
    });
    let lastT = 0, firstT = Infinity;
    for (const c of charts) for (const n of c.notes) { lastT = Math.max(lastT, n.end || n.t); firstT = Math.min(firstT, n.t); }
    sess = {
      opts, mode, song, songIdx, diffs, practice, rate, music: m, players,
      hws: Render.layout(players.length),
      duration: m.duration / rate, lastT, firstT,
      startAt: 0, started: false, paused: false, pauseT: 0, ended: false, endAt: 0,
      regionsBefore: Logic.summaryStats(save, B, SONGS, REGIONS).regions,
      claimBefore: claimableCount(),
    };
    menuRegion = song.region;
    downCount.forEach(a => a.fill(0)); pointers.clear(); keysDown.clear();
    UI.clear();
    document.getElementById('hud').classList.remove('hidden');
    screen = 'play';
    if (!save.tutorialDone && mode !== 'medley') {
      sess.waiting = true;
      UI.howTo(() => { save.tutorialDone = true; persist(); begin(); });
    } else begin();
  }

  function begin() {
    if (!sess) return;
    sess.waiting = false;
    sess.startAt = Sound.ctx ? Sound.ctx.currentTime + 1.6 : 0;
    sess.started = true;
    if (Sound.ctx) Sound.playSong(sess.music, sess.startAt, sess.rate);
  }

  // Thời gian hiện tại theo nhạc (giây), đã trừ độ trễ loa và độ lệch người dùng
  function songTime() {
    if (!sess || !sess.started) return -2;
    if (sess.paused) return sess.pauseT;
    return (Sound.now() - sess.startAt) - Sound.outputLatency() - save.settings.offset / 1000;
  }

  /* ------------------------------- Điều khiển ------------------------------- */
  function inputTime(ts) {
    let t = songTime();
    if (ts) t -= Math.min(0.08, Math.max(0, (performance.now() - ts) / 1000));
    return t;
  }

  function laneDown(pi, lane, ts) {
    if (!sess || !sess.started || sess.paused || sess.ended) return;
    const P = sess.players[pi];
    if (!P) return;
    downCount[pi][lane]++;
    if (downCount[pi][lane] > 1) return;
    const hit = save.equip.hit;
    if (hit !== 'h_tat') Sound.sfx(hit);
    Logic.press(P, lane, inputTime(ts));
    P.flash[lane] = Math.max(P.flash[lane], 0.35);
  }

  function laneUp(pi, lane, ts) {
    if (!sess || !sess.players[pi]) return;
    downCount[pi][lane] = Math.max(0, downCount[pi][lane] - 1);
    if (downCount[pi][lane] > 0) return;
    if (sess.paused || sess.ended) { sess.players[pi].pressed[lane] = false; return; }
    Logic.release(sess.players[pi], lane, inputTime(ts));
  }

  const KEYMAP_1 = { KeyD: 0, KeyF: 1, KeyJ: 2, KeyK: 3, ArrowLeft: 0, ArrowDown: 1, ArrowUp: 2, ArrowRight: 3 };
  const KEYMAP_2 = {
    KeyA: [0, 0], KeyS: [0, 1], KeyD: [0, 2], KeyF: [0, 3],
    KeyJ: [1, 0], KeyK: [1, 1], KeyL: [1, 2], Semicolon: [1, 3],
    ArrowLeft: [1, 0], ArrowDown: [1, 1], ArrowUp: [1, 2], ArrowRight: [1, 3],
  };
  function keyTarget(code) {
    if (!sess) return null;
    if (sess.players.length === 1) return code in KEYMAP_1 ? [0, KEYMAP_1[code]] : null;
    return KEYMAP_2[code] || null;
  }

  window.addEventListener('keydown', (e) => {
    if (screen !== 'play' || !sess) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (sess.paused) { UI.closeModal(); resume(); } else pause(); return; }
    const k = keyTarget(e.code);
    if (!k) return;
    e.preventDefault();
    if (e.repeat || keysDown.has(e.code)) return;
    keysDown.set(e.code, k);
    laneDown(k[0], k[1], e.timeStamp);
  });
  window.addEventListener('keyup', (e) => {
    const k = keysDown.get(e.code);
    if (!k) return;
    keysDown.delete(e.code);
    laneUp(k[0], k[1], e.timeStamp);
  });

  function setupPointer(cv) {
    cv.addEventListener('pointerdown', (e) => {
      if (screen !== 'play' || !sess) return;
      e.preventDefault();
      try { cv.setPointerCapture(e.pointerId); } catch (err) { /* bỏ qua */ }
      const h = Render.hitTest(sess.hws, e.clientX);
      pointers.set(e.pointerId, h);
      laneDown(h.p, h.lane, e.timeStamp);
    });
    const up = (e) => {
      const h = pointers.get(e.pointerId);
      if (!h) return;
      pointers.delete(e.pointerId);
      laneUp(h.p, h.lane, e.timeStamp);
    };
    cv.addEventListener('pointerup', up);
    cv.addEventListener('pointercancel', up);
    cv.addEventListener('lostpointercapture', up);
    cv.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  /* --------------------------- Tạm dừng / tiếp tục -------------------------- */
  function pause() {
    if (screen !== 'play' || !sess || sess.paused || sess.ended || !sess.started) return;
    sess.pauseT = songTime();
    sess.paused = true;
    Sound.pause();
    // nhả mọi làn đang giữ
    sess.players.forEach((P, pi) => { for (let l = 0; l < 4; l++) { if (P.held[l]) Logic.release(P, l, sess.pauseT); P.pressed[l] = false; downCount[pi][l] = 0; } });
    pointers.clear(); keysDown.clear();
    UI.pauseMenu();
  }
  function resume() {
    if (!sess || !sess.paused) return;
    const p = Sound.resume();
    const go = () => { if (sess) sess.paused = false; };
    if (p && p.then) p.then(go); else go();
  }
  function restart() {
    if (!sess) return;
    const o = sess.mode === 'medley' ? { mode: 'medley', region: sess.opts.region, step: 0 } : sess.opts;
    Sound.resume();
    start(o);
  }
  function quit() {
    Sound.resume();
    Sound.stopSong(0.3);
    const mode = sess ? sess.mode : 'single';
    const song = sess ? sess.song : SONGS[0];
    sess = null; screen = 'menu';
    document.getElementById('hud').classList.add('hidden');
    if (mode === 'duo') UI.duoSetup();
    else if (mode === 'medley') UI.medleyList();
    else UI.journey(song.region);
  }

  /* ------------------------------- Kết thúc bài ----------------------------- */
  function finish() {
    const s = sess;
    if (!s) return;
    s.ended = true;
    Sound.stopSong(1.2);
    screen = 'menu';
    document.getElementById('hud').classList.add('hidden');
    const song = s.song;

    if (s.mode === 'duo') {
      const res = s.players.map(p => Logic.result(p));
      res.forEach(r => Logic.recordResult(save, B, song, 'de', r, { practice: true }));
      save.stats.duoPlays++;
      const coins = B.COIN_DUO;
      save.coins += coins * 2; save.stats.coinsEarned += coins * 2;
      persist();
      Sound.sfx('win');
      UI.duoResults({ song, res, diffs: s.diffs, coins });
      afterToasts(s);
      return;
    }

    const P = s.players[0];
    const res = Logic.result(P);
    const diff = s.diffs[0];
    const rec = Logic.recordResult(save, B, song, diff, res, { practice: s.practice });

    if (s.mode === 'medley') {
      const list = (s.opts.list || []).concat([res]);
      const coins = (s.opts.coins || 0) + rec.coins;
      const step = s.opts.step;
      if (res.cleared && step < B.MEDLEY_SONGS.length - 1) {
        persist();
        Sound.sfx('unlock');
        UI.medleyInterlude(s.opts.region, step + 1, P.health);
        const next = { mode: 'medley', region: s.opts.region, step: step + 1, health: P.health, list, coins };
        sess = null;
        setTimeout(() => { if (!sess && document.querySelector('.screen.home .result')) start(next); }, 2800);
        return;
      }
      const won = res.cleared;
      let bonus = 0;
      const r = s.opts.region;
      const total = list.reduce((a, x) => a + x.score, 0);
      if (won) {
        const prev = save.medley[r];
        if (!prev || !prev.won) bonus = B.COIN_MEDLEY * (r + 1);
        save.medley[r] = { won: true, bestScore: Math.max(total, prev ? prev.bestScore || 0 : 0) };
        save.stats.medleyWins = Object.values(save.medley).filter(x => x.won).length;
        save.coins += bonus; save.stats.coinsEarned += bonus;
        Sound.sfx('win');
      } else Sound.sfx('fail');
      persist();
      UI.medleyResults({ region: r, list, won, bonus, coins });
      afterToasts(s);
      return;
    }

    // Chơi đơn / luyện tập
    let next = null;
    if (res.cleared && s.songIdx < SONGS.length - 1 && Logic.songUnlocked(save, B, SONGS, s.songIdx + 1)) next = s.songIdx + 1;
    persist();
    if (res.cleared) Sound.sfx('win'); else if (!P.failed) Sound.sfx('fail');
    UI.results({ mode: s.mode, song, diff, res, rec, practice: s.practice, next });
    afterToasts(s);
  }

  function afterToasts(s) {
    const st = Logic.summaryStats(save, B, SONGS, REGIONS);
    if (st.regions > s.regionsBefore) {
      for (let r = s.regionsBefore; r < st.regions; r++) UI.toast(`🎉 Mở vùng mới: ${REGIONS[r].name}!`, 4000);
      Sound.sfx('unlock');
    }
    if (claimableCount() > s.claimBefore) UI.toast('📜 Có nhiệm vụ hoàn thành! Vào Nhiệm vụ để nhận thưởng.', 3500);
  }

  /* ------------------------------ Vòng lặp chính ---------------------------- */
  function frame(now) {
    const dt = Math.min(0.05, (now - lastFrame) / 1000);
    lastFrame = now;
    clock += dt;
    if (screen === 'play' && sess) {
      const t = songTime();
      const eq = save.equip;
      sess.players.forEach((P, pi) => {
        if (!sess.paused && sess.started) Logic.update(P, t);
        const h = sess.hws[pi];
        for (const ev of P.events) {
          const x = h.x + (ev.lane + 0.5) * h.laneW;
          if (ev.judge !== 'miss') {
            Render.spawnHit(x, h.judgeY, ev.judge, eq.fx, Render.LANE_COLORS[ev.lane]);
            P.flash[ev.lane] = 1;
            P.comboPop = 1;
          }
          if (!ev.tail || ev.judge === 'miss') P.pop = { judge: ev.judge, life: 0.5, dir: ev.dt };
        }
        P.events.length = 0;
        for (let l = 0; l < 4; l++) P.flash[l] = Math.max(0, P.flash[l] - dt * 4);
        if (P.pop) P.pop.life -= dt;
        P.comboPop = Math.max(0, P.comboPop - dt * 6);
      });
      // Điều kiện kết thúc
      if (!sess.ended && sess.started && !sess.paused) {
        const single = sess.players.length === 1;
        const P0 = sess.players[0];
        if (single && P0.failed && !sess.endAt) {
          sess.endAt = clock + 1.8;
          Sound.stopSong(1.0);
          Sound.sfx('fail');
        }
        const allDone = sess.players.every(P => P.done >= P.chart.units);
        if (!sess.endAt && ((allDone && t > sess.lastT + 1.2) || t > sess.duration + 0.5)) sess.endAt = clock + 0.4;
        if (sess.endAt && clock >= sess.endAt) { finish(); }
      }
      if (sess && screen === 'play') {
        Render.drawGame({
          hws: sess.hws, players: sess.players, t, clock, dt,
          travel: Math.max(0.5, B.TRAVEL_BASE - save.settings.speed * B.TRAVEL_STEP),
          bpm: sess.song.bpm * sess.rate, regionIdx: sess.song.region, equip: eq,
          keyHints: save.settings.keyHints && !('ontouchstart' in window && !matchMedia('(pointer:fine)').matches),
          duration: sess.duration, firstT: sess.firstT,
          title: `${sess.song.idx + 1}. ${sess.song.name}`,
          subtitle: sess.mode === 'duo' ? 'Đấu đôi' : sess.mode === 'medley' ? `Liên khúc · bài ${sess.opts.step + 1}/3`
            : `${DIFF_NAMES[sess.diffs[0]]}${sess.practice ? ' · Luyện tập' : ''}`,
        });
      } else Render.drawMenu(menuRegion, clock);
    } else {
      Render.drawMenu(menuRegion, clock);
    }
    requestAnimationFrame(frame);
  }

  /* -------------------------------- Khởi động ------------------------------- */
  function boot() {
    const cv = document.getElementById('cv');
    Render.init(cv);
    setupPointer(cv);
    window.addEventListener('resize', () => { Render.resize(); if (sess) sess.hws = Render.layout(sess.players.length); });
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
    document.getElementById('btnPause').addEventListener('click', () => { if (sess && sess.paused) return; pause(); });
    // Mở khoá âm thanh ở lần chạm đầu tiên
    const unlock = () => { Sound.init(); Sound.setVolumes(save.settings.music, save.settings.sfx); };
    window.addEventListener('pointerdown', unlock, { once: true });
    window.addEventListener('keydown', unlock, { once: true });
    UI.home();
    requestAnimationFrame(frame);
  }

  return {
    get save() { return save; },
    start, restart, quit, pause, resume, persist, resetSave, songLength, songInfo,
    setMenuRegion: (r) => { menuRegion = r; }, boot,
    _debug: () => sess,
  };
})();

Game.boot();
