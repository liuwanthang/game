/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — audio.js
 * Âm thanh tổng hợp bằng WebAudio (không cần file âm thanh):
 * tiếng "bụp", leng keng tiền, xèo xèo, nhạc nền vui nhộn ngũ cung.
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const AU = (QP.Audio = {});
  let ac = null, master = null, musicGain = null, sfxGain = null;
  let musicOn = true, soundOn = true, musicTimer = null, nextNote = 0, step = 0;

  AU.init = function () {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = G.AudioContext || G.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    master = ac.createGain();
    master.gain.value = 0.8;
    master.connect(ac.destination);
    sfxGain = ac.createGain();
    sfxGain.gain.value = 0.55;
    sfxGain.connect(master);
    musicGain = ac.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
    if (musicOn) startMusic();
  };
  AU.setSound = (on) => { soundOn = on; };
  AU.setMusic = (on) => {
    musicOn = on;
    if (!ac) return;
    if (on) startMusic();
    else stopMusic();
  };

  function tone(freq, dur, type, vol, when, slide, dest) {
    if (!ac) return;
    const t = (when || ac.currentTime);
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    g.connect(dest || sfxGain);
    o.start(t);
    o.stop(t + dur + 0.05);
  }
  function noise(dur, vol, filterFreq) {
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const f = ac.createBiquadFilter();
    f.type = 'bandpass';
    f.frequency.value = filterFreq || 2000;
    const g = ac.createGain();
    g.gain.value = vol || 0.2;
    src.connect(f);
    f.connect(g);
    g.connect(sfxGain);
    src.start();
  }

  /* Hiệu ứng âm thanh theo tên */
  AU.play = function (name, arg) {
    if (!ac || !soundOn) return;
    const t = ac.currentTime;
    switch (name) {
      case 'tap': tone(660, 0.08, 'sine', 0.2, t, 880); break;
      case 'cook': tone(300, 0.12, 'triangle', 0.25, t, 520); noise(0.15, 0.08, 3000); break;
      case 'ready': tone(1046, 0.12, 'sine', 0.22, t); tone(1318, 0.18, 'sine', 0.2, t + 0.08); break;
      case 'top': tone(520, 0.08, 'square', 0.08, t, 780); tone(780, 0.06, 'sine', 0.15, t + 0.04); break;
      case 'serve': tone(784, 0.1, 'triangle', 0.25, t); tone(1175, 0.14, 'triangle', 0.22, t + 0.07); break;
      case 'coin': for (let i = 0; i < 3; i++) tone(1568 + i * 220, 0.1, 'square', 0.06, t + i * 0.05); tone(2093, 0.25, 'sine', 0.15, t + 0.15); break;
      case 'combo': [523, 659, 784, 1046].forEach((f, i) => tone(f * (1 + (arg || 0) * 0.05), 0.12, 'triangle', 0.2, t + i * 0.06)); break;
      case 'angry': tone(220, 0.25, 'sawtooth', 0.12, t, 140); tone(180, 0.3, 'sawtooth', 0.1, t + 0.15, 110); break;
      case 'burnt': noise(0.5, 0.25, 900); tone(200, 0.3, 'sawtooth', 0.08, t, 90); break;
      case 'trash': noise(0.18, 0.2, 1200); tone(400, 0.12, 'triangle', 0.12, t, 200); break;
      case 'nope': tone(260, 0.09, 'square', 0.1, t); tone(200, 0.12, 'square', 0.1, t + 0.09); break;
      case 'arrive': tone(988, 0.08, 'sine', 0.12, t); tone(1318, 0.1, 'sine', 0.12, t + 0.08); break;
      case 'star': tone(880 * (1 + (arg || 0) * 0.25), 0.3, 'triangle', 0.28, t); tone(1760 * (1 + (arg || 0) * 0.25), 0.25, 'sine', 0.12, t + 0.05); break;
      case 'win': [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, i) => tone(f, 0.18, 'triangle', 0.22, t + i * 0.1)); break;
      case 'lose': [523, 440, 392, 330].forEach((f, i) => tone(f, 0.22, 'triangle', 0.2, t + i * 0.14)); break;
      case 'buy': [784, 988, 1318].forEach((f, i) => tone(f, 0.14, 'triangle', 0.22, t + i * 0.07)); break;
      case 'click': tone(900, 0.05, 'sine', 0.15, t, 1200); break;
      case 'helper': tone(1318, 0.06, 'sine', 0.1, t); tone(1568, 0.06, 'sine', 0.1, t + 0.05); break;
    }
  };

  /* Nhạc nền: giai điệu ngũ cung + bass + trống nhẹ, tạo bằng lịch hẹn giờ */
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
  const MELODY = [0, 2, 4, 2, 5, 4, 2, 0, 3, 4, 5, 7, 5, 4, 2, -1, 0, 2, 4, 5, 7, 5, 4, 2, 3, 2, 0, 2, 4, -1, 0, -1];
  const BASS = [0, 0, 3, 3, 4, 4, 3, 3];
  function startMusic() {
    if (!ac || musicTimer) return;
    nextNote = ac.currentTime + 0.1;
    step = 0;
    musicTimer = setInterval(schedule, 50);
  }
  function stopMusic() {
    if (musicTimer) clearInterval(musicTimer);
    musicTimer = null;
  }
  function schedule() {
    const beat = 60 / 112 / 2; // nốt móc đơn ở 112 BPM
    while (nextNote < ac.currentTime + 0.25) {
      const m = MELODY[step % MELODY.length];
      const base = 523.25; // C5
      if (m >= 0) tone(base * Math.pow(2, SCALE[m] / 12), beat * 1.6, 'triangle', 0.5, nextNote, null, musicGain);
      if (step % 4 === 0) {
        const b = BASS[Math.floor(step / 4) % BASS.length];
        tone(130.8 * Math.pow(2, SCALE[b] / 12), beat * 3.5, 'sine', 0.8, nextNote, null, musicGain);
      }
      if (step % 2 === 1) tone(2400, 0.03, 'square', 0.05, nextNote, 1800, musicGain);
      nextNote += beat;
      step++;
    }
  }
  // Ẩn tab thì tắt tiếng
  if (typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', () => {
      if (!ac) return;
      if (document.hidden) ac.suspend();
      else ac.resume();
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
