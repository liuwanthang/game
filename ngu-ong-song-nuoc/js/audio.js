/* =====================================================================
   NGƯ ÔNG SÔNG NƯỚC — ÂM THANH (tự tạo bằng Web Audio, không dùng file)
   ---------------------------------------------------------------------
   NGO.A.unlock() phải gọi sau lần chạm đầu tiên (trình duyệt yêu cầu).
   Nhạc nền: các nốt ngũ cung nhẹ nhàng, ngẫu nhiên.
   ===================================================================== */
(function () {
  var NGO = window.NGO;
  var A = NGO.A = {};
  var ctx = null, master = null, musicT = 0;

  function on() { return ctx && NGO.G.save && NGO.G.save.settings.sound; }

  A.unlock = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.5; master.connect(ctx.destination);
  };

  // Một nốt đơn
  function tone(freq, dur, type, vol, slide, delay) {
    if (!on()) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
  }
  // Tiếng ồn (nước bắn, sấm)
  function noise(dur, vol, freq, q) {
    if (!on()) return;
    var t = ctx.currentTime, n = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ctx.createBufferSource(); s.buffer = buf;
    var f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq || 1200; f.Q.value = q || 0.8;
    var g = ctx.createGain(); g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }

  A.splash = function () { noise(0.35, 0.35, 900, 0.7); };
  A.cast = function () { tone(500, 0.25, 'triangle', 0.08, 2.2); };
  A.nibble = function () { tone(700, 0.06, 'sine', 0.12); };
  A.bite = function () { tone(880, 0.09, 'square', 0.12); tone(1100, 0.12, 'square', 0.12, 1, 0.1); };
  A.hook = function () { noise(0.2, 0.4, 1500, 1); tone(300, 0.2, 'sawtooth', 0.08, 0.5); };
  A.tick = function () { tone(1800 + Math.random() * 200, 0.02, 'square', 0.03); };
  A.snap = function () { tone(1400, 0.25, 'sawtooth', 0.15, 0.2); noise(0.15, 0.3, 3000, 2); };
  A.miss = function () { tone(400, 0.2, 'triangle', 0.1, 0.6); };
  A.thunder = function () { noise(1.4, 0.5, 120, 0.5); };
  A.buy = function () { tone(988, 0.08, 'triangle', 0.12); tone(1319, 0.15, 'triangle', 0.12, 1, 0.08); };
  // Nhạc mừng khi câu được cá (ngũ cung)
  A.catchFish = function (rarity) {
    var notes = [523, 587, 659, 784, 880, 1047];
    var n = 3 + Math.min(3, rarity);
    for (var i = 0; i < n; i++) tone(notes[i], 0.18, 'triangle', 0.13, 1, i * 0.09);
    if (rarity >= 5) for (var j = 0; j < 6; j++) tone(notes[5 - j] * 2, 0.25, 'sine', 0.08, 1, 0.6 + j * 0.08);
  };
  A.quest = function () { [659, 784, 1047].forEach(function (f, i) { tone(f, 0.2, 'sine', 0.14, 1, i * 0.12); }); };
  A.legend = function () { [440, 554, 659, 880].forEach(function (f, i) { tone(f, 0.5, 'sine', 0.1, 1, i * 0.15); }); };

  // Nhạc nền nhẹ: thỉnh thoảng chơi một nốt đàn bầu tưởng tượng (sine trượt)
  var SCALE = [262, 294, 330, 392, 440, 523, 587, 659];
  A.update = function (dt) {
    if (!on() || ctx.state !== 'running') return;
    musicT -= dt;
    if (musicT <= 0) {
      musicT = 1.2 + Math.random() * 2.2;
      var f = SCALE[Math.floor(Math.random() * SCALE.length)] * (NGO.isNight() ? 0.5 : 1);
      tone(f, 1.4, 'sine', 0.045, Math.random() < 0.3 ? 1.06 : 1);
    }
  };
})();
