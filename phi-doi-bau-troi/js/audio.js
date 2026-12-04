/* ==========================================================================
   audio.js — ÂM THANH tổng hợp bằng WebAudio (không cần file âm thanh)
   Hiệu ứng ngắn + nhạc nền đơn giản cho từng vùng đất.
   ========================================================================== */
var PD = globalThis.PD;

PD.Audio = (function () {
  let ctx = null, master = null, sfxBus = null, musBus = null, noiseBuf = null;
  let sfxOn = true, musicOn = true;
  const last = {}; // chống phát dồn dập

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.7; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = sfxOn ? 1 : 0; sfxBus.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = musicOn ? 0.5 : 0; musBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const ch = noiseBuf.getChannelData(0);
    for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
  }

  function tone(type, f0, f1, dur, vol, delay) {
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, freq, delay) {
    const t = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t);
    f.frequency.exponentialRampToValueAtTime(80, t + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t); s.stop(t + dur + 0.02);
  }

  const SFX = {
    hit: () => tone('square', 900, 700, 0.03, 0.025),
    eshot: () => tone('sine', 600, 300, 0.06, 0.03),
    boom: () => noise(0.25, 0.22, 1800),
    bigboom: () => { noise(0.9, 0.4, 2500); tone('sine', 120, 40, 0.6, 0.3); },
    coin: () => tone('sine', 1300, 1800, 0.07, 0.07),
    power: () => { tone('square', 523, 523, 0.08, 0.06); tone('square', 659, 659, 0.08, 0.06, 0.07); tone('square', 784, 784, 0.12, 0.06, 0.14); },
    heal: () => { tone('sine', 600, 1200, 0.25, 0.12); },
    hurt: () => { tone('sawtooth', 220, 70, 0.35, 0.15); noise(0.2, 0.15, 900); },
    bomb: () => { noise(1.0, 0.45, 3000); tone('sine', 200, 30, 0.9, 0.35); },
    skill: () => { tone('sawtooth', 200, 1200, 0.4, 0.08); tone('sine', 400, 1600, 0.4, 0.1); },
    warn: () => { for (let i = 0; i < 3; i++) { tone('square', 880, 880, 0.18, 0.06, i * 0.45); tone('square', 660, 660, 0.18, 0.06, i * 0.45 + 0.2); } },
    laserWarn: () => tone('square', 1400, 1400, 0.25, 0.04),
    laser: () => tone('sawtooth', 160, 90, 0.6, 0.08),
    bossIn: () => tone('sawtooth', 80, 160, 1.2, 0.12),
    phase: () => { tone('sawtooth', 300, 80, 0.6, 0.12); noise(0.5, 0.2, 1500); },
    bossDie: () => { for (let i = 0; i < 5; i++) noise(0.4, 0.25, 2000, i * 0.35); },
    revive: () => { tone('sine', 400, 1600, 0.8, 0.15); },
    die: () => { noise(1.0, 0.4, 2000); tone('sawtooth', 300, 40, 1.0, 0.15); },
    win: () => { [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, 0.16, 0.07, i * 0.12)); },
    victory: () => { [784, 1047].forEach((f, i) => tone('triangle', f, f, 0.3, 0.1, i * 0.15)); },
    gameover: () => { [392, 330, 262, 196].forEach((f, i) => tone('triangle', f, f, 0.3, 0.1, i * 0.22)); },
    click: () => tone('sine', 700, 900, 0.05, 0.06),
    buy: () => { tone('sine', 900, 1400, 0.1, 0.08); tone('sine', 1400, 2000, 0.12, 0.08, 0.08); },
  };
  const GAP = { hit: 0.05, eshot: 0.09, boom: 0.05, coin: 0.04, laserWarn: 0.2 };

  function play(name) {
    if (!ctx || !sfxOn || !SFX[name]) return;
    const now = ctx.currentTime;
    if (GAP[name] && last[name] && now - last[name] < GAP[name]) return;
    last[name] = now;
    try { SFX[name](); } catch (e) { }
  }

  /* ---------- NHẠC NỀN: bộ trình tự 16 bước, mỗi vùng một giai điệu ---------- */
  const SONGS = [
    { bpm: 132, scale: [0, 2, 4, 7, 9], root: 60, bass: [0, 0, 5, 5, 3, 3, 4, 4], lead: 'a' },   // Biển Mây: vui tươi
    { bpm: 120, scale: [0, 2, 3, 7, 9], root: 57, bass: [0, 0, 3, 3, 5, 5, 4, 4], lead: 'b' },   // Đại Dương
    { bpm: 126, scale: [0, 1, 4, 5, 7], root: 59, bass: [0, 0, 1, 1, 0, 0, 3, 3], lead: 'c' },   // Sa Mạc
    { bpm: 142, scale: [0, 2, 3, 5, 7], root: 52, bass: [0, 0, 0, 3, 2, 2, 1, 1], lead: 'b' },   // Núi Lửa
    { bpm: 112, scale: [0, 2, 4, 6, 9], root: 55, bass: [0, 0, 2, 2, 4, 4, 3, 3], lead: 'a' },   // Vũ Trụ
    { bpm: 100, scale: [0, 2, 4, 7, 9], root: 60, bass: [0, 0, 3, 3, 4, 4, 3, 3], lead: 'c' },   // Menu
  ];
  const LEADS = {
    a: [0, -1, 2, -1, 4, 3, 2, -1, 1, -1, 2, 4, 3, -1, 2, -1],
    b: [4, -1, 4, 3, 2, -1, 0, -1, 2, 3, 4, -1, 3, 2, 1, -1],
    c: [0, 2, 4, -1, 3, -1, 2, 1, 0, -1, 1, 2, 4, -1, -1, -1],
  };
  let song = null, step = 0, nextT = 0, timer = null, bar = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);
  function note(type, f, t, dur, vol) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(musBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function scheduler() {
    if (!ctx || !song) return;
    const sp = 60 / song.bpm / 4;
    while (nextT < ctx.currentTime + 0.25) {
      const sc = song.scale, s = step % 16;
      const deg = song.bass[Math.floor(s / 2)];
      if (s % 2 === 0) note('triangle', midi(song.root - 24 + sc[deg % sc.length] + (deg >= sc.length ? 12 : 0)), nextT, sp * 1.8, 0.16);
      const L = LEADS[song.lead][s];
      if (L >= 0 && (bar % 4 !== 3 || s < 8)) {
        const off = sc[(L + deg) % sc.length] + 12 * Math.floor((L + deg) / sc.length);
        note('square', midi(song.root + off), nextT, sp * 0.9, 0.035);
      }
      if (s % 4 === 0) { // trống nhẹ
        const t = nextT, src = ctx.createBufferSource(); src.buffer = noiseBuf;
        const g = ctx.createGain(); g.gain.setValueAtTime(0.05, t); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.05);
        src.connect(g); g.connect(musBus); src.start(t); src.stop(t + 0.06);
      }
      nextT += sp; step++;
      if (step % 16 === 0) bar++;
    }
  }
  function music(idx) {
    if (!ctx) return;
    const s = SONGS[idx] || SONGS[5];
    if (song === s) return;
    song = s; step = 0; bar = 0; nextT = ctx.currentTime + 0.1;
    if (!timer) timer = setInterval(scheduler, 90);
  }
  function stopMusic() { song = null; }

  return {
    init, play, music, stopMusic,
    setSfx(v) { sfxOn = v; if (sfxBus) sfxBus.gain.value = v ? 1 : 0; },
    setMusic(v) { musicOn = v; if (musBus) musBus.gain.value = v ? 0.5 : 0; },
  };
})();
