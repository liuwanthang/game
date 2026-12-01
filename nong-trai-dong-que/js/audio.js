/* =====================================================================
   ÂM THANH — tổng hợp hoàn toàn bằng WebAudio (không cần file mp3)
   ---------------------------------------------------------------------
   - Nhạc nền đồng quê vui nhộn (ban ngày) và nhạc hộp ru êm (ban đêm),
     giai điệu sinh ngẫu nhiên có lặp lại để dễ nhớ.
   - Tiếng con vật: gà, vịt, bò, dê, cừu, ong, gà trống gáy sáng, quạ.
   - Hiệu ứng: gieo, tưới, thu hoạch, tiền, lên cấp, xây dựng, sấm…
   - Âm thanh môi trường: mưa, chim hót ban ngày, dế kêu ban đêm.
   Âm lượng chỉnh ở khối VOL bên dưới.
   ===================================================================== */
(function () {
  var A = NT.audio = {};
  var VOL = { master: 0.9, music: 0.2, sfx: 0.65, ambient: 0.5 };
  var ac = null, master, musicBus, sfxBus, ambBus, noiseBuf = null;
  var musicOn = true, sfxOn = true;

  /* ---------- KHỞI TẠO (chỉ sau lần chạm đầu tiên) ---------- */
  A.unlock = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ac = null; return; }
    master = ac.createGain(); master.gain.value = VOL.master;
    var comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
    master.connect(comp); comp.connect(ac.destination);
    musicBus = ac.createGain(); musicBus.gain.value = musicOn ? VOL.music : 0; musicBus.connect(master);
    sfxBus = ac.createGain(); sfxBus.gain.value = VOL.sfx; sfxBus.connect(master);
    ambBus = ac.createGain(); ambBus.gain.value = sfxOn ? VOL.ambient : 0; ambBus.connect(master);
    // bộ đệm tiếng ồn trắng dùng chung
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startRain();
    startMusic();
  };
  A.setMusic = function (on) { musicOn = on; if (ac) musicBus.gain.setTargetAtTime(on ? VOL.music : 0, ac.currentTime, 0.3); };
  A.setSfx = function (on) { sfxOn = on; if (ac) ambBus.gain.setTargetAtTime(on ? VOL.ambient : 0, ac.currentTime, 0.2); };
  A.pause = function () { if (ac && ac.state === 'running') ac.suspend(); };
  A.resume = function () { if (ac && ac.state === 'suspended') ac.resume(); };

  /* ---------- HÀM TỔNG HỢP CƠ BẢN ---------- */
  function T() { return ac.currentTime; }
  /* Một nốt: tần số f (có thể trượt tới f2), dạng sóng, âm lượng, thời lượng */
  function tone(o) {
    var t0 = o.t || T(), dur = o.dur || 0.15, osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(o.f2, t0 + (o.slide || dur));
    if (o.vib) { // rung giọng
      var l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = o.vib; lg.gain.value = o.vibDepth || 8;
      l.connect(lg); lg.connect(osc.frequency); l.start(t0); l.stop(t0 + dur + 0.1);
    }
    var node = osc;
    if (o.filter) { var fl = ac.createBiquadFilter(); fl.type = o.filter; fl.frequency.value = o.ff || 1000; fl.Q.value = o.q || 1; osc.connect(fl); node = fl; }
    node.connect(g);
    var a = o.a || 0.005, v = o.v || 0.2;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + a);
    if (o.hold) g.gain.setValueAtTime(v, t0 + a + o.hold);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    if (o.trem) { // rung âm lượng (tiếng ong, vịt)
      var tl = ac.createOscillator(), tg = ac.createGain(), mix = ac.createGain();
      tl.frequency.value = o.trem; tg.gain.value = 0.5; mix.gain.value = 0.5;
      tl.connect(tg); tg.connect(mix.gain); g.connect(mix); mix.connect(o.bus || sfxBus); tl.start(t0); tl.stop(t0 + dur + 0.1);
    } else g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }
  /* Tiếng ồn có lọc: sóng nước, xì thuốc, sấm, lá xào xạc */
  function noise(o) {
    var t0 = o.t || T(), dur = o.dur || 0.2, src = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = noiseBuf; src.loop = true;
    fl.type = o.filter || 'bandpass'; fl.frequency.setValueAtTime(o.ff || 1000, t0); fl.Q.value = o.q || 1;
    if (o.ff2) fl.frequency.exponentialRampToValueAtTime(o.ff2, t0 + dur);
    src.connect(fl); fl.connect(g); g.connect(o.bus || sfxBus);
    var a = o.a || 0.005, v = o.v || 0.2;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(v, t0 + a);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.start(t0, Math.random()); src.stop(t0 + dur + 0.05);
  }
  var NOTE = function (n) { return 440 * Math.pow(2, (n - 69) / 12); }; // số MIDI → Hz

  /* ---------- THƯ VIỆN HIỆU ỨNG ---------- */
  var LIB = {
    tap: function (t) { tone({ t: t, f: 900, f2: 650, dur: 0.06, type: 'sine', v: 0.12 }); },
    open: function (t) { tone({ t: t, f: 520, f2: 760, dur: 0.09, type: 'triangle', v: 0.14 }); },
    ok: function (t) { tone({ t: t, f: 660, dur: 0.08, type: 'triangle', v: 0.16 }); tone({ t: t + 0.07, f: 990, dur: 0.12, type: 'triangle', v: 0.16 }); },
    bad: function (t) { tone({ t: t, f: 240, f2: 170, dur: 0.16, type: 'square', v: 0.08, filter: 'lowpass', ff: 1200 }); tone({ t: t + 0.13, f: 180, f2: 120, dur: 0.2, type: 'square', v: 0.08, filter: 'lowpass', ff: 1000 }); },
    plant: function (t) { tone({ t: t, f: 300, f2: 120, dur: 0.12, type: 'sine', v: 0.35 }); noise({ t: t, dur: 0.07, filter: 'lowpass', ff: 900, v: 0.12 }); },
    water: function (t) {
      noise({ t: t, dur: 0.3, filter: 'bandpass', ff: 3200, ff2: 700, q: 1.5, v: 0.2 });
      for (var i = 0; i < 3; i++) tone({ t: t + 0.05 + i * 0.06 + Math.random() * 0.03, f: 700 + Math.random() * 400, f2: 1400 + Math.random() * 500, dur: 0.06, type: 'sine', v: 0.1 });
    },
    harvest: function (t) {
      tone({ t: t, f: 420, f2: 1000, dur: 0.07, type: 'sine', v: 0.3 });
      [784, 988, 1319].forEach(function (f, i) { tone({ t: t + 0.05 + i * 0.05, f: f, dur: 0.14, type: 'triangle', v: 0.13 }); });
    },
    coin: function (t) { tone({ t: t, f: 988, dur: 0.09, type: 'square', v: 0.08, filter: 'lowpass', ff: 4000 }); tone({ t: t + 0.08, f: 1319, dur: 0.35, type: 'square', v: 0.08, filter: 'lowpass', ff: 4000 }); },
    level: function (t) {
      [72, 76, 79, 84].forEach(function (n, i) { tone({ t: t + i * 0.11, f: NOTE(n), dur: 0.16, type: 'square', v: 0.07, filter: 'lowpass', ff: 3000 }); });
      [72, 76, 79, 84].forEach(function (n) { tone({ t: t + 0.46, f: NOTE(n), dur: 0.9, type: 'triangle', v: 0.1, a: 0.02 }); });
      noise({ t: t + 0.46, dur: 0.5, filter: 'highpass', ff: 6000, v: 0.05 });
    },
    quest: function (t) { [79, 84, 88, 91].forEach(function (n, i) { tone({ t: t + i * 0.09, f: NOTE(n), dur: i === 3 ? 0.5 : 0.12, type: 'triangle', v: 0.14 }); }); },
    season: function (t) { [84, 91, 96].forEach(function (n, i) { tone({ t: t + i * 0.15, f: NOTE(n), dur: 1.2, type: 'sine', v: 0.1, a: 0.01 }); }); },
    build: function (t) {
      for (var i = 0; i < 3; i++) {
        noise({ t: t + i * 0.15, dur: 0.06, filter: 'bandpass', ff: 1800, q: 2, v: 0.25 });
        tone({ t: t + i * 0.15, f: 200, f2: 90, dur: 0.09, type: 'sine', v: 0.35 });
      }
      tone({ t: t + 0.5, f: 784, dur: 0.1, type: 'triangle', v: 0.12 }); tone({ t: t + 0.58, f: 1175, dur: 0.25, type: 'triangle', v: 0.12 });
    },
    clear: function (t) { noise({ t: t, dur: 0.25, filter: 'highpass', ff: 1500, ff2: 5000, v: 0.12 }); },
    spray: function (t) { noise({ t: t, dur: 0.35, filter: 'highpass', ff: 5000, v: 0.13, a: 0.03 }); tone({ t: t + 0.25, f: 1400, f2: 600, dur: 0.12, type: 'sine', v: 0.06 }); },
    feed: function (t) { for (var i = 0; i < 4; i++) noise({ t: t + i * 0.08, dur: 0.05, filter: 'bandpass', ff: 2500 + Math.random() * 1500, q: 3, v: 0.2 }); },
    sell: function (t) { LIB.coin(t); },
    /* --- con vật --- */
    ga: function (t) {
      for (var i = 0; i < 3; i++) tone({ t: t + i * 0.12, f: 560 + Math.random() * 60, f2: 400, dur: 0.08, type: 'square', v: 0.1, filter: 'bandpass', ff: 1300, q: 3 });
      tone({ t: t + 0.4, f: 640, f2: 480, dur: 0.22, type: 'square', v: 0.1, filter: 'bandpass', ff: 1400, q: 3, vib: 25, vibDepth: 40 });
    },
    vit: function (t) { for (var i = 0; i < 2; i++) tone({ t: t + i * 0.2, f: 520, f2: 330, dur: 0.15, type: 'sawtooth', v: 0.14, filter: 'bandpass', ff: 1100, q: 5, trem: 40 }); },
    bo: function (t) { tone({ t: t, f: 150, f2: 108, slide: 1.0, dur: 1.1, type: 'sawtooth', v: 0.22, a: 0.12, filter: 'lowpass', ff: 650, q: 4, vib: 5, vibDepth: 4 }); },
    de: function (t) { tone({ t: t, f: 360, f2: 330, dur: 0.6, type: 'sawtooth', v: 0.14, a: 0.03, filter: 'bandpass', ff: 1400, q: 2, vib: 16, vibDepth: 30 }); },
    cuu: function (t) { tone({ t: t, f: 270, f2: 250, dur: 0.8, type: 'sawtooth', v: 0.16, a: 0.05, filter: 'lowpass', ff: 1500, q: 3, vib: 9, vibDepth: 14 }); },
    ong: function (t) { tone({ t: t, f: 220, f2: 240, dur: 0.8, type: 'sawtooth', v: 0.08, a: 0.1, filter: 'bandpass', ff: 700, q: 2, trem: 28, vib: 3, vibDepth: 10 }); },
    rooster: function (t) {
      var seq = [[520, 720, 0.13], [720, 640, 0.12], [640, 920, 0.22], [920, 680, 0.45]], tt = t;
      seq.forEach(function (s) { tone({ t: tt, f: s[0], f2: s[1], dur: s[2], type: 'square', v: 0.08, filter: 'bandpass', ff: 1500, q: 2, vib: 12, vibDepth: 15 }); tt += s[2] * 0.9; });
    },
    crow: function (t) { for (var i = 0; i < 2; i++) { tone({ t: t + i * 0.28, f: 760, f2: 520, dur: 0.2, type: 'sawtooth', v: 0.12, filter: 'bandpass', ff: 1300, q: 3 }); noise({ t: t + i * 0.28, dur: 0.18, filter: 'bandpass', ff: 1300, q: 2, v: 0.06 }); } },
    fox: function (t) { tone({ t: t, f: 600, f2: 950, slide: 0.3, dur: 0.6, type: 'sawtooth', v: 0.08, filter: 'bandpass', ff: 1200, q: 3, vib: 7, vibDepth: 30 }); LIB.ga(t + 0.5); },
    dog: function (t) { for (var i = 0; i < 2; i++) { tone({ t: t + i * 0.22, f: 420, f2: 260, dur: 0.12, type: 'sawtooth', v: 0.14, filter: 'lowpass', ff: 1400 }); noise({ t: t + i * 0.22, dur: 0.08, filter: 'bandpass', ff: 900, v: 0.08 }); } },
    thunder: function (t) { noise({ t: t, dur: 2.8, filter: 'lowpass', ff: 420, ff2: 60, q: 0.8, v: 0.55, a: 0.04 }); noise({ t: t + 0.2, dur: 1.6, filter: 'lowpass', ff: 200, ff2: 50, v: 0.35, a: 0.2 }); },
    bird: function (t) { var n = 2 + Math.floor(Math.random() * 3), f = 2200 + Math.random() * 1200; for (var i = 0; i < n; i++) tone({ t: t + i * 0.11, f: f, f2: f * 1.5, dur: 0.07, type: 'sine', v: 0.05, bus: ambBus }); },
    cricket: function (t) { var f = 4300 + Math.random() * 300; for (var i = 0; i < 4; i++) tone({ t: t + i * 0.045, f: f, dur: 0.03, type: 'sine', v: 0.035, bus: ambBus }); }
  };
  var lastPlay = {};
  A.sfx = function (name) {
    if (!ac || !sfxOn || !LIB[name]) return;
    var now = T();
    if (lastPlay[name] && now - lastPlay[name] < 0.05) return; // tránh dồn tiếng khi kéo nhanh
    lastPlay[name] = now;
    try { LIB[name](now + 0.01); } catch (e) { }
  };

  /* ---------- MƯA (tiếng ồn lặp có lọc) ---------- */
  var rainGain = null;
  function startRain() {
    var src = ac.createBufferSource(), fl = ac.createBiquadFilter();
    src.buffer = noiseBuf; src.loop = true;
    fl.type = 'lowpass'; fl.frequency.value = 1400;
    rainGain = ac.createGain(); rainGain.gain.value = 0;
    src.connect(fl); fl.connect(rainGain); rainGain.connect(ambBus); src.start();
  }

  /* ---------- NHẠC NỀN ---------- */
  // Hợp âm theo nhịp (số MIDI): C, G, Am, F, C, F, G, C
  var PROG_A = [[48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48], [48, 52, 55], [41, 45, 48], [43, 47, 50], [48, 52, 55]];
  var PROG_B = [[41, 45, 48], [48, 52, 55], [43, 47, 50], [45, 48, 52], [41, 45, 48], [48, 52, 55], [43, 47, 50], [43, 47, 50]];
  var PENTA = [0, 2, 4, 7, 9];
  function makeMelody(prog, seed) {
    var r = seed; function rnd() { r = r * 16807 % 2147483647; return r / 2147483647; }
    var RHY = [[1, 0, 1, 0, 1, 1, 1, 0], [1, 0, 0, 1, 1, 0, 1, 0], [1, 1, 1, 0, 1, 0, 0, 0], [1, 0, 1, 1, 0, 1, 1, 0]];
    var mel = [], deg = 2;
    prog.forEach(function (ch, bar) {
      var rh = RHY[Math.floor(rnd() * RHY.length)];
      if (bar % 4 === 3) rh = [1, 0, 0, 0, 1, 0, 0, 0];  // câu nghỉ
      for (var s = 0; s < 8; s++) {
        if (!rh[s]) { mel.push(null); continue; }
        deg += Math.floor(rnd() * 5) - 2; deg = Math.max(0, Math.min(9, deg));
        var oct = Math.floor(deg / 5), n = 72 + oct * 12 + PENTA[deg % 5] - 12;
        // nốt đầu ô nhịp bám vào hợp âm cho êm tai
        if (s === 0) { var root = ch[0] % 12; n = 72 + root + (root > 5 ? -12 : 0); }
        mel.push(n);
      }
    });
    return mel;
  }
  var song = null, step = 0, nextT = 0, timer = null, mood = 'day';
  function buildSong() {
    var a = makeMelody(PROG_A, 1234 + Math.floor(Math.random() * 999)), b = makeMelody(PROG_B, 777 + Math.floor(Math.random() * 999));
    song = { prog: PROG_A.concat(PROG_A, PROG_B, PROG_A), mel: a.concat(a, b, a) };
  }
  function scheduleStep(i, t) {
    var bar = Math.floor(i / 8) % song.prog.length, s = i % 8, ch = song.prog[bar], mi = (i % (song.prog.length * 8));
    if (mood === 'day') {
      var e = 60 / 112 / 2; // nốt móc đơn
      // bass "bùm - chách" kiểu nhạc đồng quê
      if (s === 0 || s === 4) tone({ t: t, f: NOTE(ch[0] - 12 + (s === 4 ? 7 : 0)), dur: e * 1.8, type: 'triangle', v: 0.32, bus: musicBus });
      if (s === 2 || s === 6) ch.forEach(function (n) { tone({ t: t, f: NOTE(n + 12), dur: e * 0.9, type: 'square', v: 0.035, filter: 'lowpass', ff: 1800, bus: musicBus }); });
      // trống: shaker mỗi nhịp, trống trầm đầu nhịp
      noise({ t: t, dur: 0.04, filter: 'highpass', ff: 7000, v: s % 2 ? 0.05 : 0.09, bus: musicBus });
      if (s === 0) tone({ t: t, f: 120, f2: 45, dur: 0.18, type: 'sine', v: 0.4, bus: musicBus });
      // giai điệu (sáo/ocarina)
      var n = song.mel[mi];
      if (n) tone({ t: t, f: NOTE(n), dur: e * 1.7, type: 'triangle', v: 0.16, a: 0.012, vib: 5, vibDepth: 3, bus: musicBus });
      return e;
    }
    // ban đêm: hộp nhạc chậm, hợp âm nền dịu
    var e2 = 60 / 70 / 2;
    if (s === 0) ch.forEach(function (n2) { tone({ t: t, f: NOTE(n2), dur: e2 * 7.5, type: 'sine', v: 0.06, a: 0.4, bus: musicBus }); });
    var m2 = song.mel[mi];
    if (m2 && s % 2 === 0) tone({ t: t, f: NOTE(m2 + 12), dur: e2 * 3, type: 'sine', v: 0.08, a: 0.005, bus: musicBus });
    return e2;
  }
  function startMusic() {
    buildSong();
    nextT = T() + 0.2;
    timer = setInterval(function () {
      if (!ac || ac.state !== 'running') return;
      while (nextT < T() + 0.3) { nextT += scheduleStep(step, nextT); step++; }
      if (step > 4096) { step = 0; buildSong(); }
    }, 60);
  }

  /* ---------- MÔI TRƯỜNG: theo thời tiết & ngày đêm (gọi mỗi khung hình) ---------- */
  var ambT = 0, lastFrac = null;
  A.update = function (s, dt) {
    if (!ac) return;
    var night = s.night;
    mood = night ? 'night' : 'day';
    var raining = s.weather === 'mua' || s.weather === 'bao';
    rainGain.gain.setTargetAtTime(raining ? (s.weather === 'bao' ? 0.22 : 0.12) : 0, T(), 0.8);
    ambT -= dt;
    if (ambT <= 0) {
      if (night) { LIB.cricket(T() + 0.01); ambT = 0.4 + Math.random() * 1.2; }
      else if (!raining && sfxOn) { if (Math.random() < 0.5) LIB.bird(T() + 0.01); ambT = 3 + Math.random() * 6; }
      else ambT = 2;
    }
    // gà trống gáy lúc bình minh
    var f = NT.logic.dayFrac(s);
    if (lastFrac !== null && lastFrac < 0.07 && f >= 0.07) A.sfx('rooster');
    lastFrac = f;
  };
})();
