/*
 * MÈO MUN ĐỘT NHẬP - ÂM THANH (tự tổng hợp bằng Web Audio, không dùng file âm thanh)
 */
(function (root) {
  'use strict';
  const A = { on: true, ctx: null };

  function ctx() {
    if (!A.ctx) {
      const AC = root.AudioContext || root.webkitAudioContext;
      if (!AC) return null;
      try { A.ctx = new AC(); } catch (e) { return null; }
    }
    if (A.ctx.state === 'suspended') A.ctx.resume();
    return A.ctx;
  }

  function tone(f0, f1, dur, type, vol, delay) {
    if (!A.on) return;
    const c = ctx(); if (!c) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.15, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }

  A.step = () => tone(220, 160, 0.06, 'triangle', 0.06);
  A.wait = () => tone(330, 330, 0.05, 'sine', 0.04);
  A.bad = () => tone(140, 110, 0.12, 'square', 0.05);
  A.pick = () => { tone(880, 880, 0.08, 'triangle', 0.12); tone(1320, 1320, 0.12, 'triangle', 0.1, 0.07); };
  A.big = () => { [660, 880, 1100, 1320].forEach((f, i) => tone(f, f, 0.12, 'triangle', 0.12, i * 0.06)); };
  A.meow = () => {
    if (!A.on) return;
    const c = ctx(); if (!c) return;
    const t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; f.type = 'bandpass'; f.Q.value = 3;
    o.frequency.setValueAtTime(520, t); o.frequency.linearRampToValueAtTime(860, t + 0.12); o.frequency.linearRampToValueAtTime(480, t + 0.42);
    f.frequency.setValueAtTime(900, t); f.frequency.linearRampToValueAtTime(1600, t + 0.15); f.frequency.linearRampToValueAtTime(800, t + 0.42);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
    o.connect(f); f.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.5);
  };
  A.jump = () => tone(300, 700, 0.18, 'sine', 0.1);
  A.push = () => tone(120, 90, 0.15, 'square', 0.06);
  A.splash = () => { tone(500, 120, 0.25, 'sine', 0.1); tone(900, 200, 0.2, 'triangle', 0.05, 0.03); };
  A.gnaw = () => { for (let i = 0; i < 3; i++) tone(900, 600, 0.04, 'square', 0.05, i * 0.06); };
  A.yarn = () => tone(600, 400, 0.12, 'triangle', 0.08);
  A.pose = () => tone(1200, 1600, 0.2, 'sine', 0.06);
  A.pipe = () => { tone(400, 200, 0.12, 'sine', 0.1); tone(200, 500, 0.15, 'sine', 0.1, 0.12); };
  A.tangle = () => tone(500, 250, 0.3, 'triangle', 0.08);
  A.caught = () => { tone(700, 700, 0.1, 'square', 0.08); tone(520, 520, 0.12, 'square', 0.08, 0.12); tone(300, 200, 0.3, 'sawtooth', 0.07, 0.25); };
  A.win = () => { [523, 659, 784, 1046, 784, 1046].forEach((f, i) => tone(f, f, 0.16, 'triangle', 0.12, i * 0.11)); };
  A.click = () => tone(600, 600, 0.03, 'sine', 0.05);
  A.unlock = () => ctx();

  root.MeoAudio = A;
})(window);
