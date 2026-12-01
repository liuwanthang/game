/* =========================================================================
 * ĐUA XE ĐÈO DỐC — ÂM THANH (tạo bằng WebAudio, không dùng file âm thanh)
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});
  const A = (DX.Audio = { on: true, ctx: null });

  // Trình duyệt chỉ cho phát âm thanh sau khi người chơi chạm/bấm lần đầu
  A.unlock = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    A.ctx = new AC();
    A.master = A.ctx.createGain();
    A.master.gain.value = 0.6;
    A.master.connect(A.ctx.destination);
    // tiếng động cơ: 2 dao động qua bộ lọc thấp
    A.eng = A.ctx.createGain(); A.eng.gain.value = 0;
    const lp = A.ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
    A.o1 = A.ctx.createOscillator(); A.o1.type = 'sawtooth'; A.o1.frequency.value = 60;
    A.o2 = A.ctx.createOscillator(); A.o2.type = 'square'; A.o2.frequency.value = 30;
    const g2 = A.ctx.createGain(); g2.gain.value = 0.4;
    A.o1.connect(lp); A.o2.connect(g2); g2.connect(lp); lp.connect(A.eng); A.eng.connect(A.master);
    A.o1.start(); A.o2.start();
    // bộ đệm tiếng ồn trắng (cho tiếng va chạm, nitro)
    const len = A.ctx.sampleRate * 0.5;
    A.noiseBuf = A.ctx.createBuffer(1, len, A.ctx.sampleRate);
    const d = A.noiseBuf.getChannelData(0);
    for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
  };

  A.setOn = function (v) {
    A.on = v;
    if (A.master) A.master.gain.value = v ? 0.6 : 0;
  };

  // Cập nhật tiếng động cơ mỗi khung hình (speedFrac 0..1.3)
  A.engine = function (active, speedFrac, nitro) {
    if (!A.ctx) return;
    const t = A.ctx.currentTime;
    const target = active && A.on ? 0.05 + (nitro ? 0.02 : 0) : 0;
    A.eng.gain.setTargetAtTime(target, t, 0.08);
    // giả lập sang số: tần số tăng theo tốc độ rồi tụt nhẹ mỗi số
    const gear = Math.min(5, Math.floor(speedFrac * 5));
    const inGear = speedFrac * 5 - gear;
    const f = 55 + gear * 14 + inGear * 70 + (nitro ? 25 : 0);
    A.o1.frequency.setTargetAtTime(f, t, 0.05);
    A.o2.frequency.setTargetAtTime(f / 2, t, 0.05);
  };

  A.beep = function (freq, dur, vol, type) {
    if (!A.ctx || !A.on) return;
    const t = A.ctx.currentTime;
    const o = A.ctx.createOscillator(), g = A.ctx.createGain();
    o.type = type || 'square'; o.frequency.value = freq;
    g.gain.setValueAtTime(vol || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(A.master);
    o.start(t); o.stop(t + dur + 0.02);
  };

  A.noise = function (dur, vol, freq) {
    if (!A.ctx || !A.on) return;
    const t = A.ctx.currentTime;
    const s = A.ctx.createBufferSource(); s.buffer = A.noiseBuf;
    const f = A.ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = freq || 900;
    const g = A.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(A.master);
    s.start(t); s.stop(t + dur + 0.02);
  };

  // Các tiếng hiệu ứng có sẵn
  A.sfx = function (name, power) {
    switch (name) {
      case 'beep': A.beep(440, 0.18, 0.12); break;
      case 'go': A.beep(880, 0.45, 0.14); break;
      case 'coin': A.beep(1320, 0.08, 0.06, 'triangle'); setTimeout(() => A.beep(1760, 0.1, 0.05, 'triangle'), 60); break;
      case 'wall': A.noise(0.25, Math.min(0.5, 0.15 + (power || 100) / 800), 500); break;
      case 'bump': A.noise(0.15, 0.18, 700); break;
      case 'boost': A.noise(0.4, 0.15, 2400); A.beep(660, 0.2, 0.05, 'sawtooth'); break;
      case 'slip': A.noise(0.35, 0.1, 3000); break;
      case 'lap': A.beep(988, 0.12, 0.1); setTimeout(() => A.beep(1319, 0.2, 0.1), 120); break;
      case 'finish': [523, 659, 784, 1047].forEach((f, k) => setTimeout(() => A.beep(f, 0.25, 0.1, 'triangle'), k * 120)); break;
      case 'buy': A.beep(784, 0.1, 0.08, 'triangle'); setTimeout(() => A.beep(1175, 0.15, 0.08, 'triangle'), 90); break;
      case 'click': A.beep(600, 0.04, 0.05, 'triangle'); break;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
