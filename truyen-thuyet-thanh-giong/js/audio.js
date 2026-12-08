/* =====================================================================
   ÂM THANH: hiệu ứng và nhạc nền tạo bằng WebAudio (không dùng file)
   ===================================================================== */
'use strict';
(function () {
  var ctx = null, master = null, musicGain = null, sfxGain = null;
  var A = TG.Audio = { sfxOn: true, musicOn: true, track: null };

  A.unlock = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    musicGain = ctx.createGain(); musicGain.gain.value = 0.16; musicGain.connect(master);
    A.applySettings();
    if (A.wantTrack) A.music(A.wantTrack);
  };
  A.applySettings = function () {
    if (!ctx) return;
    sfxGain.gain.value = A.sfxOn ? 0.5 : 0;
    musicGain.gain.value = A.musicOn ? 0.16 : 0;
  };

  function tone(freq, dur, type, vol, slide, delay) {
    if (!ctx || !A.sfxOn) return;
    var t0 = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t0 + dur);
    g.gain.setValueAtTime(vol || 0.3, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, hp) {
    if (!ctx || !A.sfxOn) return;
    var len = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, len, ctx.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var s = ctx.createBufferSource(); s.buffer = buf;
    var g = ctx.createGain(); g.gain.value = vol || 0.3;
    var f = ctx.createBiquadFilter(); f.type = hp ? 'highpass' : 'lowpass'; f.frequency.value = hp || 900;
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start();
  }
  var SFX = {
    swing: function () { noise(0.08, 0.18, 2500); },
    hit: function () { tone(220, 0.08, 'square', 0.25, 0.5); },
    tink: function () { tone(1400, 0.05, 'triangle', 0.15); },
    clank: function () { tone(900, 0.09, 'square', 0.2, 0.7); tone(1300, 0.06, 'triangle', 0.12, 1, 0.02); },
    hurt: function () { tone(300, 0.2, 'sawtooth', 0.3, 0.4); },
    die: function () { noise(0.15, 0.25, 600); tone(400, 0.12, 'square', 0.15, 0.3); },
    coin: function () { tone(988, 0.06, 'square', 0.15); tone(1319, 0.12, 'square', 0.15, 1, 0.06); },
    heal: function () { tone(660, 0.1, 'triangle', 0.25); tone(880, 0.15, 'triangle', 0.25, 1, 0.08); },
    chest: function () { [523, 659, 784].forEach(function (f, i) { tone(f, 0.12, 'square', 0.18, 1, i * 0.08); }); },
    fanfare: function () { [523, 659, 784, 1047].forEach(function (f, i) { tone(f, i === 3 ? 0.4 : 0.14, 'square', 0.2, 1, i * 0.12); }); },
    secret: function () { [784, 740, 622, 440, 415, 659, 831, 1047].forEach(function (f, i) { tone(f, 0.1, 'square', 0.12, 1, i * 0.07); }); },
    key: function () { tone(1047, 0.1, 'square', 0.2); },
    unlock: function () { tone(400, 0.08, 'square', 0.2); tone(600, 0.1, 'square', 0.2, 1, 0.08); },
    door: function () { noise(0.3, 0.2, 300); },
    shut: function () { tone(120, 0.25, 'square', 0.3, 0.6); noise(0.2, 0.2, 200); },
    throw: function () { tone(500, 0.15, 'triangle', 0.15, 1.6); },
    fire: function () { noise(0.25, 0.2, 400); },
    jump: function () { tone(300, 0.18, 'square', 0.15, 2.2); },
    land: function () { noise(0.06, 0.15, 200); },
    fall: function () { tone(600, 0.5, 'triangle', 0.25, 0.2); },
    push: function () { noise(0.15, 0.2, 150); },
    lift: function () { tone(150, 0.2, 'square', 0.25, 1.5); },
    break: function () { noise(0.12, 0.3, 1200); },
    cut: function () { noise(0.07, 0.2, 3000); },
    boom: function () { noise(0.4, 0.45, 80); tone(80, 0.3, 'sine', 0.4, 0.5); },
    thud: function () { tone(90, 0.15, 'sine', 0.4, 0.6); noise(0.1, 0.2, 150); },
    pew: function () { tone(880, 0.12, 'square', 0.12, 0.4); },
    bow: function () { tone(220, 0.08, 'triangle', 0.2, 2); },
    stun: function () { tone(1200, 0.2, 'triangle', 0.15, 0.6); },
    step: function () {},
    tick: function () { tone(1200, 0.04, 'square', 0.1); },
    boss: function () { [196, 185, 175, 165].forEach(function (f, i) { tone(f, 0.25, 'sawtooth', 0.2, 1, i * 0.2); }); },
    bosshit: function () { tone(160, 0.12, 'square', 0.3, 0.5); noise(0.08, 0.2, 800); },
    bossdie: function () { noise(1.0, 0.4, 100); [392, 330, 262, 196].forEach(function (f, i) { tone(f, 0.3, 'square', 0.2, 1, i * 0.15); }); },
    roar: function () { tone(110, 0.5, 'sawtooth', 0.3, 0.6); noise(0.4, 0.2, 300); },
    swoop: function () { noise(0.3, 0.2, 1500); },
    screech: function () { tone(1800, 0.2, 'sawtooth', 0.1, 0.7); },
    splash: function () { noise(0.3, 0.3, 700); },
    horn: function () { tone(220, 0.5, 'sawtooth', 0.25); tone(330, 0.5, 'sawtooth', 0.15, 1, 0.1); },
    anvil: function () { [0, 0.25, 0.5].forEach(function (d) { tone(1500, 0.15, 'triangle', 0.25, 0.9, d); }); },
    death: function () { [392, 370, 349, 330, 311].forEach(function (f, i) { tone(f, 0.3, 'triangle', 0.25, 1, i * 0.18); }); },
    menu: function () { tone(660, 0.05, 'square', 0.12); },
  };
  A.sfx = function (n) { if (SFX[n]) try { SFX[n](); } catch (e) {} };

  /* ---------- Nhạc nền: giai điệu ngũ cung đơn giản ---------- */
  // Mỗi bài: danh sách nốt (số bán cung so với gốc, null = nghỉ), nhịp, gốc
  var TRACKS = {
    village: { base: 62, bpm: 104, wave: 'triangle', notes: [0, 2, 5, 7, 9, 7, 5, 2, 0, null, 2, 5, 7, null, 5, 2, 0, 2, 5, 9, 12, 9, 7, 5, 7, 5, 2, 0, 2, null, 0, null], bass: [0, 0, 7, 7, 5, 5, 7, 7] },
    field: { base: 64, bpm: 112, wave: 'triangle', notes: [0, 3, 5, 7, 10, 7, 5, 3, 5, 7, 10, 12, 10, 7, 5, null, 0, 3, 5, 3, 0, -2, 0, null], bass: [0, 0, 5, 5, 3, 3, 0, 0] },
    wild: { base: 57, bpm: 96, wave: 'triangle', notes: [0, null, 3, 5, 7, null, 5, 3, 0, null, -2, 0, 3, null, 0, null, 7, 8, 7, 5, 3, null, 5, 3, 0, null, null, null], bass: [0, 0, -4, -4, -2, -2, 0, 0] },
    dungeon: { base: 50, bpm: 84, wave: 'sine', notes: [0, null, 3, null, 6, null, 5, null, 3, null, 0, null, -1, null, 0, null], bass: [0, 0, -2, -2] },
    boss: { base: 45, bpm: 150, wave: 'sawtooth', notes: [0, 0, 3, 0, 6, 0, 5, 3, 0, 0, 3, 0, 7, 6, 5, 3], bass: [0, 0, 0, 0, -2, -2, 1, 1] },
  };
  var timer = null, step = 0, nextT = 0;
  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }
  function schedule() {
    if (!ctx || !A.track) return;
    var tr = TRACKS[A.track], spb = 60 / tr.bpm / 2;
    while (nextT < ctx.currentTime + 0.2) {
      var n = tr.notes[step % tr.notes.length];
      if (n !== null && A.musicOn) {
        var o = ctx.createOscillator(), g = ctx.createGain();
        o.type = tr.wave; o.frequency.value = midi(tr.base + 12 + n);
        g.gain.setValueAtTime(0.0001, nextT); g.gain.exponentialRampToValueAtTime(0.5, nextT + 0.02); g.gain.exponentialRampToValueAtTime(0.001, nextT + spb * 1.8);
        o.connect(g); g.connect(musicGain); o.start(nextT); o.stop(nextT + spb * 2);
      }
      if (step % 4 === 0 && A.musicOn) {
        var b = tr.bass[(step / 4) % tr.bass.length];
        var o2 = ctx.createOscillator(), g2 = ctx.createGain();
        o2.type = 'triangle'; o2.frequency.value = midi(tr.base - 12 + b);
        g2.gain.setValueAtTime(0.6, nextT); g2.gain.exponentialRampToValueAtTime(0.001, nextT + spb * 3.5);
        o2.connect(g2); g2.connect(musicGain); o2.start(nextT); o2.stop(nextT + spb * 4);
      }
      step++; nextT += spb;
    }
  }
  A.music = function (name) {
    A.wantTrack = name;
    if (!ctx) return;
    if (A.track === name) return;
    A.track = name; step = 0; nextT = ctx.currentTime + 0.1;
    if (!timer) timer = setInterval(schedule, 60);
  };
})();
