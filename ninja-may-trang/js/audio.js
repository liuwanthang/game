// =====================================================================
//  NINJA MÂY TRẮNG — ÂM THANH (tổng hợp bằng WebAudio, không cần file)
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  let ctx = null, master = null, sfxGain = null, musGain = null;
  const A = (NJ.Audio = { sfxOn: true, musicOn: true });

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.6; master.connect(ctx.destination);
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.5; sfxGain.connect(master);
    musGain = ctx.createGain(); musGain.gain.value = 0.16; musGain.connect(master);
    return true;
  }
  // Gọi khi người chơi chạm/bấm lần đầu (trình duyệt chặn âm thanh tự phát)
  A.unlock = function () { if (init() && ctx.state === 'suspended') ctx.resume(); };

  function tone(f0, f1, dur, type, vol, delay) {
    if (!ctx || !A.sfxOn) return;
    const t = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(f0, t);
    if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(vol || 0.3, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(sfxGain);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, hp) {
    if (!ctx || !A.sfxOn) return;
    const n = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ctx.createBufferSource(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    f.type = 'highpass'; f.frequency.value = hp || 600;
    s.buffer = buf; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(sfxGain); s.start();
  }

  const SFX = {
    jump: () => tone(380, 620, 0.12, 'square', 0.18),
    jump2: () => tone(520, 900, 0.14, 'square', 0.18),
    land: () => noise(0.05, 0.08, 1200),
    coin: () => { tone(988, 0, 0.06, 'square', 0.15); tone(1319, 0, 0.12, 'square', 0.15, 0.05); },
    throw: () => noise(0.06, 0.12, 3000),
    clink: () => tone(1800, 1200, 0.06, 'triangle', 0.15),
    stomp: () => tone(300, 120, 0.12, 'square', 0.25),
    kill: () => { tone(500, 200, 0.12, 'square', 0.2); noise(0.08, 0.1, 2000); },
    hitEnemy: () => tone(700, 400, 0.06, 'square', 0.15),
    hurt: () => { tone(400, 100, 0.25, 'sawtooth', 0.25); },
    die: () => { tone(600, 80, 0.7, 'sawtooth', 0.25); },
    heart: () => { tone(660, 0, 0.1, 'triangle', 0.25); tone(880, 0, 0.15, 'triangle', 0.25, 0.1); },
    scroll: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0, 0.15, 'triangle', 0.25, i * 0.08)); },
    cp: () => { tone(523, 0, 0.12, 'triangle', 0.25); tone(784, 0, 0.2, 'triangle', 0.25, 0.1); },
    spring: () => tone(200, 900, 0.25, 'sine', 0.3),
    dash: () => noise(0.15, 0.18, 900),
    shadow: () => tone(300, 150, 0.4, 'sine', 0.3),
    break: () => noise(0.25, 0.3, 300),
    bell: () => { tone(1568, 0, 0.6, 'sine', 0.3); tone(2093, 0, 0.5, 'sine', 0.15, 0.05); },
    arrow: () => noise(0.05, 0.06, 4000),
    shoot: () => tone(500, 300, 0.08, 'triangle', 0.1),
    ice: () => noise(0.15, 0.15, 2500),
    roar: () => { tone(120, 70, 0.5, 'sawtooth', 0.25); noise(0.4, 0.12, 200); },
    slam: () => { tone(90, 40, 0.3, 'sine', 0.5); noise(0.2, 0.2, 100); },
    fire: () => noise(0.2, 0.15, 500),
    bossHit: () => tone(400, 250, 0.08, 'square', 0.2),
    bossDead: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0, 0.3, 'square', 0.2, i * 0.15)); },
    win: () => { [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, 0, 0.2, 'square', 0.18, i * 0.11)); },
    click: () => tone(800, 0, 0.04, 'square', 0.12),
    buy: () => { tone(880, 0, 0.08, 'square', 0.15); tone(1175, 0, 0.12, 'square', 0.15, 0.07); },
  };
  A.play = function (name) { const f = SFX[name]; if (f && ctx) f(); };

  // ---- Nhạc nền: giai điệu ngũ cung nhỏ, mỗi thế giới một kiểu ----
  const SCALES = [
    [0, 2, 4, 7, 9, 12, 14, 16],   // Rừng Tre: vui
    [0, 2, 5, 7, 9, 12, 14, 17],   // Thành Cổ
    [0, 3, 5, 7, 10, 12, 15, 17],  // Núi Lửa: căng hơn
    [0, 2, 4, 7, 9, 12, 14, 16],   // Núi Tuyết
    [0, 1, 5, 7, 8, 12, 13, 17],   // Lâu Đài: bí ẩn
  ];
  const ROOT = [62, 60, 57, 64, 55];
  const TEMPO = [0.2, 0.19, 0.16, 0.21, 0.17];
  let musT = 0, musI = 0, musW = -1, musTimer = null, melody = [];
  function mkMelody(w) {
    let s = 1234 + w * 77;
    const r = () => ((s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const m = [];
    let idx = 3;
    for (let i = 0; i < 32; i++) {
      idx = Math.max(0, Math.min(7, idx + Math.floor(r() * 5) - 2));
      m.push(r() < 0.18 ? -1 : idx);
    }
    return m;
  }
  const mf = (n) => 440 * Math.pow(2, (n - 69) / 12);
  function schedule() {
    if (!ctx || musW < 0) return;
    const step = TEMPO[musW];
    while (musT < ctx.currentTime + 0.3) {
      const i = musI % 32, n = melody[i];
      if (A.musicOn) {
        if (n >= 0) note(mf(ROOT[musW] + SCALES[musW][n]), musT, step * 0.9, 'triangle', 0.5);
        if (i % 4 === 0) note(mf(ROOT[musW] - 12 + SCALES[musW][[0, 3, 4, 0][(i / 8) | 0]]), musT, step * 3.6, 'sine', 0.7);
      }
      musT += step; musI++;
    }
  }
  function note(f, t, d, type, v) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(musGain); o.start(t); o.stop(t + d + 0.05);
  }
  A.music = function (w) {
    if (!ctx) return;
    if (w === musW) return;
    musW = w;
    if (w < 0) { if (musTimer) clearInterval(musTimer); musTimer = null; return; }
    melody = mkMelody(w); musI = 0; musT = ctx.currentTime + 0.1;
    if (!musTimer) musTimer = setInterval(schedule, 100);
  };
})();
