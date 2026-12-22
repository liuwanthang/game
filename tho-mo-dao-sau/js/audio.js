/* =========================================================
   THỢ MỎ ĐÀO SÂU — ÂM THANH (tổng hợp bằng WebAudio, không cần file)
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM;
  let ac = null, master = null, muted = false, lastDig = 0;
  function init() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      master = ac.createGain(); master.gain.value = 0.35; master.connect(ac.destination);
    } catch (e) { ac = null; }
  }
  function tone(freq, dur, type, vol, slide, delay) {
    if (!ac || muted) return;
    const t0 = ac.currentTime + (delay || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol || 0.3, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(dur, vol, freq) {
    if (!ac || muted) return;
    const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = buf; f.type = 'lowpass'; f.frequency.value = freq || 800; g.gain.value = vol || 0.3;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  const SFX = {
    dig() { const n = performance.now(); if (n - lastDig < 70) return; lastDig = n; noise(0.08, 0.18, 500 + Math.random() * 300); },
    ore() { tone(880, 0.12, 'triangle', 0.25); tone(1320, 0.16, 'triangle', 0.2, null, 0.07); },
    coin() { tone(1200, 0.08, 'square', 0.12); tone(1600, 0.12, 'square', 0.1, null, 0.06); },
    hurt() { tone(300, 0.25, 'sawtooth', 0.2, 0.4); },
    boom() { noise(0.6, 0.5, 300); tone(90, 0.5, 'sine', 0.4, 0.4); },
    gas() { noise(0.35, 0.3, 1200); tone(500, 0.2, 'sine', 0.2, 0.3); },
    hit() { tone(520, 0.06, 'square', 0.15, 0.6); },
    kill() { tone(660, 0.1, 'triangle', 0.25); tone(990, 0.15, 'triangle', 0.22, null, 0.08); },
    upgrade() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, null, i * 0.08)); },
    buy() { tone(700, 0.08, 'triangle', 0.2); tone(1050, 0.1, 'triangle', 0.18, null, 0.06); },
    lift() { [400, 500, 600, 800].forEach((f, i) => tone(f, 0.2, 'sine', 0.18, null, i * 0.12)); },
    home() { [784, 988, 1175].forEach((f, i) => tone(f, 0.2, 'triangle', 0.2, null, i * 0.1)); },
    boss() { tone(110, 0.8, 'sawtooth', 0.25, 0.6); tone(82, 0.9, 'square', 0.15, 0.7, 0.1); },
    bossDown() { [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.25, 'triangle', 0.22, null, i * 0.1)); },
    slam() { noise(0.3, 0.4, 200); },
    bump() { tone(180, 0.1, 'square', 0.12); },
    newMineral() { [1047, 1319, 1568, 2093].forEach((f, i) => tone(f, 0.15, 'sine', 0.2, null, i * 0.07)); },
    click() { tone(900, 0.04, 'triangle', 0.12); },
  };
  TM.Audio = {
    init, play(k) { try { SFX[k] && SFX[k](); } catch (e) { /* bỏ qua */ } },
    setMuted(m) { muted = m; }, get muted() { return muted; },
  };
})(typeof window !== 'undefined' ? window : globalThis);
