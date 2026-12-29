/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — NHẠC NỀN & ÂM THANH (Web Audio, tự tổng hợp)
   Mỗi thời đại có 1 bản nhạc hào hùng riêng, viết bằng nốt ở phần SONGS.
   Khi trùm xuất hiện, nhạc thêm lớp trống trận và kèn đồng.
   ===================================================================== */
(function (CT) {
  'use strict';
  var A = CT.Audio = {
    ctx: null, musicVol: 0.7, sfxVol: 0.8, cur: null, boss: 0, songs: [], last: {}
  };

  /* ------------------------- Khởi tạo ------------------------- */
  A.init = function () {
    if (A.ctx) { if (A.ctx.state === 'suspended') A.ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    var c = A.ctx = new AC();
    var comp = c.createDynamicsCompressor();
    comp.threshold.value = -14; comp.knee.value = 10; comp.ratio.value = 4;
    comp.connect(c.destination);
    A.musicBus = c.createGain(); A.musicBus.connect(comp);
    A.sfxBus = c.createGain(); A.sfxBus.connect(comp);
    // Vang (reverb) tạo bằng tiếng ồn tắt dần — cho cảm giác hùng tráng
    A.reverb = c.createConvolver();
    A.reverb.buffer = makeImpulse(c, 2.6, 2.4);
    A.revBus = c.createGain(); A.revBus.gain.value = 0.32;
    A.revBus.connect(A.reverb); A.reverb.connect(A.musicBus);
    A.noise = makeNoise(c);
    A.setVolumes(A.musicVol, A.sfxVol);
    setInterval(tick, 40);
    if (A.want) { var w = A.want; A.want = null; A.play(w); }
  };
  A.setVolumes = function (m, s) {
    A.musicVol = m; A.sfxVol = s;
    if (!A.ctx) return;
    A.musicBus.gain.setTargetAtTime(m * 0.55, A.ctx.currentTime, 0.1);
    A.sfxBus.gain.setTargetAtTime(s * 0.6, A.ctx.currentTime, 0.05);
  };
  function makeImpulse(c, sec, decay) {
    var len = Math.floor(c.sampleRate * sec), buf = c.createBuffer(2, len, c.sampleRate);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }
  function makeNoise(c) {
    var len = c.sampleRate * 2, buf = c.createBuffer(1, len, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }
  function mtof(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  /* ------------------------- Nhạc cụ tổng hợp ------------------------- */
  // Mỗi hàm: (thời điểm, nốt midi, độ dài giây, lực 0..1, ngõ ra)
  function env(g, t, a, peak, dur, rel) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.setValueAtTime(peak, t + Math.max(a, dur));
    g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(a, dur) + rel);
  }
  function osc(type, f, t, stop, det) {
    var o = A.ctx.createOscillator();
    o.type = type; o.frequency.setValueAtTime(f, t);
    if (det) o.detune.value = det;
    o.start(t); o.stop(stop);
    return o;
  }
  function voice(out, t, dur, rel) { // trả về [gain, filter]
    var c = A.ctx, g = c.createGain(), f = c.createBiquadFilter();
    f.connect(g); g.connect(out);
    return { g: g, f: f, end: t + dur + rel + 0.05 };
  }
  var INST = {
    strings: function (t, m, d, v, out) {
      var V = voice(out, t, d, 0.7); V.f.type = 'lowpass'; V.f.frequency.value = 1500; V.f.Q.value = 0.5;
      env(V.g, t, 0.3, 0.05 * v, d, 0.7);
      [-7, 0, 7].forEach(function (dt) { osc('sawtooth', mtof(m), t, V.end, dt).connect(V.f); });
    },
    choir: function (t, m, d, v, out) {
      var c = A.ctx, V = voice(out, t, d, 0.9); V.f.type = 'bandpass'; V.f.frequency.value = 800; V.f.Q.value = 0.8;
      env(V.g, t, 0.45, 0.12 * v, d, 0.9);
      var lfo = osc('sine', 5.2, t, V.end), lg = c.createGain(); lg.gain.value = 6; lfo.connect(lg);
      [-5, 5].forEach(function (dt) { var o = osc('sawtooth', mtof(m), t, V.end, dt); lg.connect(o.detune); o.connect(V.f); });
      var o2 = osc('triangle', mtof(m), t, V.end); o2.connect(V.g);
    },
    brass: function (t, m, d, v, out) {
      var V = voice(out, t, d, 0.25); V.f.type = 'lowpass'; V.f.Q.value = 2;
      V.f.frequency.setValueAtTime(300, t); V.f.frequency.exponentialRampToValueAtTime(2600 * (0.6 + v * 0.5), t + 0.08);
      V.f.frequency.exponentialRampToValueAtTime(1100, t + 0.4);
      env(V.g, t, 0.05, 0.09 * v, d, 0.25);
      [-6, 6].forEach(function (dt) { osc('sawtooth', mtof(m), t, V.end, dt).connect(V.f); });
    },
    horn: function (t, m, d, v, out) {
      var V = voice(out, t, d, 0.35); V.f.type = 'lowpass'; V.f.frequency.value = 950; V.f.Q.value = 1;
      env(V.g, t, 0.07, 0.13 * v, d, 0.35);
      osc('sawtooth', mtof(m), t, V.end, -4).connect(V.f);
      osc('triangle', mtof(m), t, V.end, 4).connect(V.f);
    },
    flute: function (t, m, d, v, out) {
      var c = A.ctx, V = voice(out, t, d, 0.25); V.f.type = 'lowpass'; V.f.frequency.value = 3200;
      env(V.g, t, 0.06, 0.16 * v, d, 0.25);
      var o = osc('sine', mtof(m), t, V.end), lfo = osc('sine', 5.5, t, V.end), lg = c.createGain();
      lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(14, t + Math.min(0.4, d));
      lfo.connect(lg); lg.connect(o.detune); o.connect(V.f);
      osc('triangle', mtof(m + 12), t, V.end).connect((function () { var g2 = c.createGain(); g2.gain.value = 0.15; g2.connect(V.f); return g2; })());
      // hơi thổi
      var n = c.createBufferSource(); n.buffer = A.noise; var nf = c.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = mtof(m) * 2; nf.Q.value = 3;
      var ng = c.createGain(); ng.gain.setValueAtTime(0.05 * v, t); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.15);
      n.connect(nf); nf.connect(ng); ng.connect(out); n.start(t); n.stop(t + 0.2);
    },
    pluck: function (t, m, d, v, out) {
      var V = voice(out, t, 0.01, 1.1); V.f.type = 'lowpass'; V.f.frequency.setValueAtTime(4000, t); V.f.frequency.exponentialRampToValueAtTime(700, t + 0.6);
      V.g.gain.setValueAtTime(0.0001, t); V.g.gain.exponentialRampToValueAtTime(0.16 * v, t + 0.005); V.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      osc('triangle', mtof(m), t, V.end).connect(V.f);
      osc('sawtooth', mtof(m), t, V.end, 3).connect((function () { var g2 = A.ctx.createGain(); g2.gain.value = 0.3; g2.connect(V.f); return g2; })());
    },
    zither: function (t, m, d, v, out) { // đàn tranh: gảy + luyến nhẹ
      var V = voice(out, t, 0.01, 1.3); V.f.type = 'lowpass'; V.f.frequency.setValueAtTime(5000, t); V.f.frequency.exponentialRampToValueAtTime(900, t + 0.8);
      V.g.gain.setValueAtTime(0.0001, t); V.g.gain.exponentialRampToValueAtTime(0.15 * v, t + 0.004); V.g.gain.exponentialRampToValueAtTime(0.0001, t + 1.3);
      var o = osc('triangle', mtof(m), t, V.end); o.detune.setValueAtTime(0, t + 0.25); o.detune.linearRampToValueAtTime(40, t + 0.45); o.detune.linearRampToValueAtTime(0, t + 0.7);
      o.connect(V.f);
      osc('square', mtof(m + 12), t, V.end).connect((function () { var g2 = A.ctx.createGain(); g2.gain.value = 0.08; g2.connect(V.f); return g2; })());
    },
    lead: function (t, m, d, v, out) { // kèn điện tử thời Tương Lai
      var V = voice(out, t, d, 0.3); V.f.type = 'lowpass'; V.f.frequency.value = 2800; V.f.Q.value = 3;
      env(V.g, t, 0.02, 0.075 * v, d, 0.3);
      osc('sawtooth', mtof(m), t, V.end, -8).connect(V.f);
      osc('square', mtof(m), t, V.end, 8).connect(V.f);
    },
    synthPad: function (t, m, d, v, out) {
      var V = voice(out, t, d, 1); V.f.type = 'lowpass'; V.f.Q.value = 4;
      V.f.frequency.setValueAtTime(500, t); V.f.frequency.linearRampToValueAtTime(1800, t + d * 0.6);
      env(V.g, t, 0.5, 0.045 * v, d, 1);
      [-12, 0, 12].forEach(function (dt) { osc('sawtooth', mtof(m), t, V.end, dt).connect(V.f); });
    },
    arp: function (t, m, d, v, out) {
      var V = voice(out, t, 0.01, 0.22); V.f.type = 'lowpass'; V.f.frequency.setValueAtTime(3500, t); V.f.frequency.exponentialRampToValueAtTime(600, t + 0.2);
      V.g.gain.setValueAtTime(0.0001, t); V.g.gain.exponentialRampToValueAtTime(0.06 * v, t + 0.005); V.g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc('square', mtof(m), t, V.end).connect(V.f);
    },
    bass: function (t, m, d, v, out) {
      var V = voice(out, t, d * 0.6, 0.3); V.f.type = 'lowpass'; V.f.frequency.value = 500;
      env(V.g, t, 0.01, 0.3 * v, d * 0.6, 0.3);
      osc('triangle', mtof(m), t, V.end).connect(V.f);
      osc('sine', mtof(m - 12), t, V.end).connect(V.f);
    },
    synthBass: function (t, m, d, v, out) {
      var V = voice(out, t, d * 0.5, 0.12); V.f.type = 'lowpass'; V.f.Q.value = 8;
      V.f.frequency.setValueAtTime(1400, t); V.f.frequency.exponentialRampToValueAtTime(220, t + 0.15);
      env(V.g, t, 0.005, 0.2 * v, d * 0.5, 0.12);
      osc('sawtooth', mtof(m), t, V.end).connect(V.f);
    },
    drone: function (t, m, d, v, out) { // tiếng tù và / ống tre trầm
      var c = A.ctx, V = voice(out, t, d, 0.6); V.f.type = 'lowpass'; V.f.Q.value = 6;
      var lfo = osc('sine', 1.6, t, V.end), lg = c.createGain(); lg.gain.value = 220; lfo.connect(lg); lg.connect(V.f.frequency);
      V.f.frequency.value = 380;
      env(V.g, t, 0.2, 0.12 * v, d, 0.6);
      osc('sawtooth', mtof(m), t, V.end).connect(V.f);
    }
  };
  /* ------------------------- Trống ------------------------- */
  function noiseHit(t, type, freq, q, dur, vol, out) {
    var c = A.ctx, n = c.createBufferSource(); n.buffer = A.noise;
    var f = c.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || 1;
    var g = c.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(f); f.connect(g); g.connect(out);
    var off = Math.random() * 1.5; n.start(t, off); n.stop(t + dur + 0.05);
  }
  function toneDrop(t, f0, f1, dur, vol, out, type) {
    var c = A.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.7);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
  }
  var DRUM = {
    kick: function (t, v, o) { toneDrop(t, 160, 42, 0.42, 0.9 * v, o); noiseHit(t, 'lowpass', 900, 1, 0.03, 0.2 * v, o); },
    taiko: function (t, v, o) { toneDrop(t, 120, 52, 0.9, 0.95 * v, o); noiseHit(t, 'lowpass', 500, 1, 0.25, 0.45 * v, o); },
    taikoSm: function (t, v, o) { toneDrop(t, 230, 140, 0.25, 0.45 * v, o); noiseHit(t, 'bandpass', 1200, 2, 0.06, 0.25 * v, o); },
    tom: function (t, v, o) { toneDrop(t, 170, 85, 0.35, 0.6 * v, o); noiseHit(t, 'lowpass', 700, 1, 0.08, 0.2 * v, o); },
    tomHi: function (t, v, o) { toneDrop(t, 260, 160, 0.2, 0.4 * v, o); },
    frame: function (t, v, o) { toneDrop(t, 190, 110, 0.3, 0.55 * v, o); noiseHit(t, 'bandpass', 900, 1, 0.12, 0.25 * v, o); },
    darbuka: function (t, v, o) { toneDrop(t, 420, 300, 0.1, 0.3 * v, o); noiseHit(t, 'highpass', 3000, 1, 0.04, 0.2 * v, o); },
    snare: function (t, v, o) { noiseHit(t, 'bandpass', 1900, 0.8, 0.16, 0.45 * v, o); toneDrop(t, 240, 170, 0.08, 0.25 * v, o, 'triangle'); },
    hat: function (t, v, o) { noiseHit(t, 'highpass', 7500, 1, 0.045, 0.16 * v, o); },
    shaker: function (t, v, o) { noiseHit(t, 'highpass', 5000, 1, 0.08, 0.09 * v, o); },
    crash: function (t, v, o) { noiseHit(t, 'highpass', 4500, 0.5, 1.6, 0.22 * v, o); },
    gong: function (t, v, o) {
      noiseHit(t, 'bandpass', 520, 3, 3.2, 0.3 * v, o);
      [88, 91.5, 176].forEach(function (f) { toneDrop(t, f, f * 0.98, 3.4, 0.12 * v, o); });
    },
    timp: function (t, v, o, m) { toneDrop(t, mtof(m || 43), mtof(m || 43) * 0.97, 1.3, 0.6 * v, o); noiseHit(t, 'lowpass', 300, 1, 0.12, 0.25 * v, o); }
  };

  /* =================== CÁC BẢN NHẠC =================== */
  // Thang âm: số nửa cung tính từ chủ âm
  var MINOR = [0, 2, 3, 5, 7, 8, 10], PHRYG_DOM = [0, 1, 4, 5, 7, 8, 10], HARM = [0, 2, 3, 5, 7, 8, 11];
  // lead: 8 ô nhịp, mỗi ô là danh sách [bậc, độ dài theo nốt móc kép (16 = 1 ô)]; null = lặng
  var SONGS = {
    // Màn hình chính: "Khúc Ca Ngàn Năm" — kèn đồng, dàn dây, hợp xướng, trống taiko
    menu: {
      bpm: 78, root: 50, scale: MINOR, chords: [0, 5, 2, 6, 0, 5, 3, 4],
      lead: { inst: 'horn', oct: 12, notes: [
        [[0, 6], [4, 2], [4, 8]], [[5, 4], [4, 4], [2, 4], [4, 4]], [[2, 6], [1, 2], [2, 4], [4, 4]], [[1, 12], [null, 4]],
        [[0, 6], [4, 2], [7, 8]], [[8, 4], [7, 4], [5, 4], [7, 4]], [[5, 4], [3, 4], [4, 4], [6, 4]], [[4, 12], [null, 4]]] },
      pad: 'strings', pad2: 'choir', bass: { inst: 'bass', pat: 'x.......x.....x.' },
      drums: { taiko: 'x.......x..x....', taikoSm: '............x.x.', timp: 'x...............' },
      bDrums: { taiko: 'x.....x.x..x..x.', snare: '....x.......x...', crash: 'x...............' }
    },
    // Đồ Đá: trống da, sáo xương, tù và trầm, tiếng hô bộ lạc
    era0: {
      bpm: 100, root: 52, scale: MINOR, chords: [0, 0, 5, 6, 0, 3, 5, 6],
      lead: { inst: 'flute', oct: 12, notes: [
        [[0, 4], [2, 2], [3, 2], [4, 6], [3, 2]], [[4, 4], [2, 4], [0, 4], [2, 4]], [[0, 4], [2, 2], [3, 2], [4, 4], [6, 4]], [[7, 8], [6, 4], [4, 4]],
        [[7, 4], [6, 2], [4, 2], [6, 4], [4, 4]], [[3, 4], [2, 2], [3, 2], [4, 8]], [[2, 4], [3, 4], [4, 4], [6, 4]], [[4, 6], [3, 2], [2, 4], [0, 4]]] },
      pad: 'choir', drone: true, bass: { inst: 'bass', pat: 'x.......x.......' },
      drums: { tom: 'x..x..x.x..x.x..', tomHi: '....x.......x.x.', shaker: 'x.x.x.x.x.x.x.x.' },
      bDrums: { taiko: 'x.......x.......', tom: 'x..x..x.x..x.xx.', tomHi: '..x.x...x.x.x.x.', shaker: 'xxxxxxxxxxxxxxxx' }
    },
    // Đồ Đồng: thang âm sa mạc, kèn đồng, đàn hạc, trống khung
    era1: {
      bpm: 104, root: 50, scale: PHRYG_DOM, chords: [0, 0, 1, 0, 6, 5, 1, 0],
      lead: { inst: 'brass', oct: 12, notes: [
        [[0, 2], [1, 2], [2, 4], [1, 2], [0, 2], [1, 4]], [[2, 4], [3, 4], [4, 8]], [[5, 2], [4, 2], [3, 2], [2, 2], [1, 4], [2, 4]], [[1, 8], [0, 8]],
        [[4, 4], [5, 2], [4, 2], [3, 4], [2, 4]], [[3, 2], [4, 2], [5, 4], [7, 8]], [[5, 4], [4, 2], [3, 2], [2, 4], [1, 4]], [[0, 12], [null, 4]]] },
      pad: 'strings', arp: { inst: 'pluck', pat: '0.1.2.1.0.1.2.4.' }, bass: { inst: 'bass', pat: 'x.....x.x.......' },
      drums: { frame: 'x.....x.x.....x.', darbuka: '...x..x....x.x..', shaker: 'x.x.x.x.x.x.x.x.' },
      bDrums: { taiko: 'x.......x.......', frame: 'x..x..x.x..x..x.', darbuka: '.xx..xx..xx..x.x', crash: 'x...............' }
    },
    // Phong Kiến: trống đại, chiêng, sáo trúc, đàn tranh
    era2: {
      bpm: 92, root: 57, scale: MINOR, chords: [0, 5, 6, 2, 0, 5, 3, 4],
      lead: { inst: 'flute', oct: 12, notes: [
        [[4, 6], [6, 2], [7, 4], [6, 4]], [[4, 4], [3, 4], [2, 4], [3, 4]], [[0, 6], [2, 2], [3, 4], [4, 4]], [[3, 8], [2, 4], [0, 4]],
        [[7, 6], [9, 2], [10, 4], [9, 4]], [[7, 4], [6, 4], [4, 4], [6, 4]], [[4, 4], [6, 4], [7, 4], [9, 4]], [[7, 12], [null, 4]]] },
      pad: 'strings', arp: { inst: 'zither', pat: '0...2...4...2.1.' }, bass: { inst: 'bass', pat: 'x.......x...x...' },
      drums: { taiko: 'x.......x...x...', taikoSm: '....x.x.....x.xx', gong: 'x...............' },
      bDrums: { taiko: 'x...x...x.x.x...', taikoSm: '..x.x.x...x.x.xx', gong: 'x...............', crash: '........x.......' }
    },
    // Thuốc Súng: trống quân hành, kèn hiệu, dàn dây gấp gáp, trống định âm
    era3: {
      bpm: 116, root: 48, scale: HARM, chords: [0, 5, 3, 4, 0, 5, 6, 4],
      lead: { inst: 'brass', oct: 12, notes: [
        [[0, 3], [0, 1], [0, 3], [0, 1], [4, 8]], [[5, 4], [4, 4], [3, 4], [2, 4]], [[3, 3], [3, 1], [3, 3], [3, 1], [5, 8]], [[4, 12], [null, 4]],
        [[7, 3], [7, 1], [6, 4], [5, 4], [4, 4]], [[5, 4], [7, 4], [8, 8]], [[7, 4], [5, 4], [3, 4], [2, 4]], [[0, 12], [null, 4]]] },
      pad: 'strings', arp: { inst: 'pluck', pat: '0.0.4.4.0.0.4.4.' }, bass: { inst: 'bass', pat: 'x...x...x...x...' },
      drums: { kick: 'x.......x.......', snare: 'x..x.xx.x.xx.x.x', timp: 'x.......x.......' },
      bDrums: { kick: 'x...x...x...x...', snare: 'x.xxx.xxx.xxx.xx', timp: 'x..x....x..x....', crash: 'x...............' }
    },
    // Tương Lai: nhịp điện tử, bass nảy, chuỗi arp, hợp xướng không gian
    era4: {
      bpm: 126, root: 53, scale: MINOR, chords: [0, 5, 2, 6, 0, 5, 3, 4],
      lead: { inst: 'lead', oct: 12, notes: [
        [[0, 4], [4, 4], [7, 6], [6, 2]], [[5, 8], [4, 4], [2, 4]], [[2, 4], [4, 4], [6, 6], [7, 2]], [[6, 12], [null, 4]],
        [[7, 4], [9, 4], [11, 4], [9, 4]], [[10, 8], [9, 4], [7, 4]], [[8, 4], [7, 4], [5, 4], [4, 4]], [[4, 12], [null, 4]]] },
      pad: 'synthPad', pad2: 'choir', arp: { inst: 'arp', pat: '0240240240242424' }, bass: { inst: 'synthBass', pat: 'x.xxx.xxx.xxx.xx' },
      drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.' },
      bDrums: { kick: 'x...x...x...x.x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', crash: 'x...............' }
    }
  };
  A.SONGS = SONGS;

  function noteOf(song, deg, oct) {
    var sc = song.scale, o = Math.floor(deg / 7), i = ((deg % 7) + 7) % 7;
    return song.root + (oct || 0) + o * 12 + sc[i];
  }

  /* ------------------------- Bộ đọc nhạc (sequencer) ------------------------- */
  A.play = function (name) {
    if (!A.ctx) { A.want = name; return; }
    if (A.cur && A.cur.name === name) return;
    var c = A.ctx, now = c.currentTime;
    if (A.cur) {
      var old = A.cur;
      old.gain.gain.cancelScheduledValues(now);
      old.gain.gain.setTargetAtTime(0.0001, now, 0.5);
      old.stopAt = now + 2.5;
    }
    if (!name || !SONGS[name]) { A.cur = null; return; }
    var g = c.createGain();
    g.gain.setValueAtTime(0.0001, now); g.gain.exponentialRampToValueAtTime(1, now + 1.2);
    g.connect(A.musicBus); g.connect(A.revBus);
    var s = { name: name, def: SONGS[name], gain: g, step: 0, next: now + 0.1 };
    A.cur = s; A.songs.push(s);
  };
  A.stop = function () { A.play(null); };
  A.setBoss = function (on) { A.boss = on ? 1 : 0; };

  function tick() {
    if (!A.ctx) return;
    var now = A.ctx.currentTime;
    for (var i = A.songs.length - 1; i >= 0; i--) {
      var s = A.songs[i];
      if (s.stopAt && now > s.stopAt) { try { s.gain.disconnect(); } catch (e) { } A.songs.splice(i, 1); continue; }
      if (s.stopAt) continue;
      var stepDur = 60 / s.def.bpm / 4;
      if (s.next < now - 0.5) s.next = now + 0.05; // tab bị ẩn lâu: bắt nhịp lại
      while (s.next < now + 0.25) { schedStep(s, s.step, s.next, stepDur); s.next += stepDur; s.step++; }
    }
  }
  function schedStep(s, step, t, sd) {
    var d = s.def, out = s.gain, st = step % 16, bar = Math.floor(step / 16) % 16, half = bar >= 8, b8 = bar % 8;
    var chord = d.chords[b8], triad = [chord, chord + 2, chord + 4];
    var boss = A.boss && s.name !== 'menu';
    // Trống
    var dr = (half || boss) && d.bDrums ? d.bDrums : d.drums;
    for (var k in dr) {
      var ch = dr[k].charAt(st);
      if (ch === 'x' || ch === 'o') {
        if (k === 'gong' && b8 % 4 !== 0) continue;
        if (k === 'crash' && b8 % 4 !== 0) continue;
        DRUM[k](t, ch === 'x' ? 1 : 0.5, out, noteOf(d, chord, -12));
      }
    }
    if (boss && st % 2 === 0) DRUM.taiko(t, st % 4 === 0 ? 0.9 : 0.5, out);
    // Hợp âm nền đầu mỗi ô nhịp
    if (st === 0) {
      var barDur = sd * 16;
      triad.forEach(function (dg, j) { INST[d.pad](t, noteOf(d, dg, j === 0 ? 0 : 0), barDur, 0.9, out); });
      if (d.pad2 && (half || boss)) triad.forEach(function (dg) { INST[d.pad2](t, noteOf(d, dg, 12), barDur, 0.7, out); });
      if (d.drone) INST.drone(t, d.root - 12, barDur, 0.9, out);
      if (boss) triad.forEach(function (dg) { INST.brass(t, noteOf(d, dg, -12), sd * 3, 1, out); });
    }
    if (boss && st === 8) triad.forEach(function (dg) { INST.brass(t, noteOf(d, dg, -12), sd * 2, 0.8, out); });
    // Bè trầm
    if (d.bass && d.bass.pat.charAt(st) === 'x') INST[d.bass.inst](t, noteOf(d, chord, -12), sd * 2, 1, out);
    // Rải hợp âm
    if (d.arp) {
      var a = d.arp.pat.charAt(st);
      if (a !== '.') { var n = +a; INST[d.arp.inst](t, noteOf(d, chord + n, 12 + (half ? 12 : 0) * 0), sd * 2, half ? 1 : 0.8, out); }
    }
    // Giai điệu chính
    var notes = d.lead.notes[b8], pos = 0;
    for (var j = 0; j < notes.length; j++) {
      if (pos === st && notes[j][0] !== null) {
        var m = noteOf(d, notes[j][0], d.lead.oct), dur = notes[j][1] * sd * 0.95;
        INST[d.lead.inst](t, m, dur, 1, out);
        if (half) { // nửa sau: kèn đồng chơi đè quãng tám cho hoành tráng
          INST[d.lead.inst === 'brass' ? 'horn' : 'brass'](t, m - 12, dur, 0.7, out);
          if (d.lead.inst !== 'lead') INST.strings(t, m + 12, dur, 0.6, out);
        }
      }
      pos += notes[j][1];
    }
  }

  /* =================== HIỆU ỨNG ÂM THANH =================== */
  A.sfx = function (name, vol) {
    if (!A.ctx || A.sfxVol <= 0) return;
    var c = A.ctx, t = c.currentTime, o = A.sfxBus, v = vol == null ? 1 : vol;
    var gap = { melee: 0.05, arrow: 0.06, gun: 0.07, impact: 0.06, death: 0.08, coin: 0.07, baseHit: 0.15, block: 0.2 }[name] || 0.03;
    if (A.last[name] && t - A.last[name] < gap) return;
    A.last[name] = t;
    switch (name) {
      case 'click': toneDrop(t, 880, 660, 0.08, 0.25 * v, o, 'triangle'); break;
      case 'deny': toneDrop(t, 220, 160, 0.15, 0.25 * v, o, 'square'); break;
      case 'spawn': toneDrop(t, 330, 520, 0.12, 0.12 * v, o, 'triangle'); break;
      case 'melee': noiseHit(t, 'bandpass', 1400 + Math.random() * 800, 2, 0.08, 0.35 * v, o); toneDrop(t, 140, 70, 0.1, 0.25 * v, o); break;
      case 'clang': noiseHit(t, 'bandpass', 3200, 6, 0.12, 0.25 * v, o); toneDrop(t, 1800, 1700, 0.2, 0.08 * v, o, 'square'); break;
      case 'zap': toneDrop(t, 1500, 200, 0.12, 0.12 * v, o, 'sawtooth'); break;
      case 'arrow': noiseHit(t, 'highpass', 2500, 1, 0.12, 0.18 * v, o); break;
      case 'stone': toneDrop(t, 300, 120, 0.1, 0.2 * v, o, 'triangle'); break;
      case 'gun': noiseHit(t, 'lowpass', 2500, 1, 0.12, 0.4 * v, o); toneDrop(t, 200, 60, 0.1, 0.3 * v, o); break;
      case 'laser': toneDrop(t, 1600, 380, 0.14, 0.12 * v, o, 'square'); break;
      case 'boom': noiseHit(t, 'lowpass', 700, 1, 0.7, 0.6 * v, o); toneDrop(t, 110, 35, 0.6, 0.6 * v, o); break;
      case 'impact': noiseHit(t, 'lowpass', 1200, 1, 0.15, 0.22 * v, o); break;
      case 'death': toneDrop(t, 300, 90, 0.25, 0.14 * v, o, 'triangle'); break;
      case 'coin': toneDrop(t, 1320, 1300, 0.08, 0.1 * v, o, 'sine'); toneDrop(t + 0.06, 1760, 1750, 0.12, 0.1 * v, o, 'sine'); break;
      case 'build': [0, 0.12, 0.24].forEach(function (d) { noiseHit(t + d, 'bandpass', 900, 3, 0.06, 0.4 * v, o); }); break;
      case 'upgrade': [0, 4, 7, 12].forEach(function (n, i) { toneDrop(t + i * 0.07, mtof(72 + n), mtof(72 + n), 0.2, 0.12 * v, o, 'triangle'); }); break;
      case 'spell': [0, 3, 7, 10, 14].forEach(function (n, i) { toneDrop(t + i * 0.05, mtof(79 + n), mtof(79 + n), 0.3, 0.07 * v, o, 'sine'); }); noiseHit(t, 'highpass', 6000, 1, 0.5, 0.08 * v, o); break;
      case 'thunder': noiseHit(t, 'lowpass', 3000, 1, 0.08, 0.6 * v, o); noiseHit(t + 0.05, 'lowpass', 400, 1, 1.4, 0.6 * v, o); break;
      case 'freeze': [0, 5, 9, 14].forEach(function (n, i) { toneDrop(t + i * 0.04, mtof(88 + n), mtof(88 + n), 0.5, 0.05 * v, o, 'sine'); }); break;
      case 'heal': [0, 4, 7, 12, 16].forEach(function (n, i) { toneDrop(t + i * 0.08, mtof(72 + n), mtof(72 + n), 0.4, 0.08 * v, o, 'sine'); }); break;
      case 'block': toneDrop(t, 2200, 2100, 0.25, 0.06 * v, o, 'sine'); break;
      case 'baseHit': toneDrop(t, 90, 45, 0.4, 0.45 * v, o); noiseHit(t, 'lowpass', 500, 1, 0.3, 0.3 * v, o); break;
      case 'horn': // tù và báo đợt tấn công lớn
        INST.horn(t, 45, 0.5, 1.6, o); INST.horn(t + 0.55, 50, 0.9, 1.6, o); break;
      case 'bossIn': DRUM.taiko(t, 1, o); DRUM.taiko(t + 0.35, 1, o); DRUM.gong(t + 0.7, 1, o); INST.brass(t + 0.7, 38, 1.4, 1.5, o); INST.brass(t + 0.7, 45, 1.4, 1.2, o); break;
      case 'evolve': [0, 4, 7, 12].forEach(function (n, i) { INST.brass(t + i * 0.16, 60 + n, 0.5, 1.4, o); }); DRUM.crash(t + 0.5, 1, o); break;
      case 'win':
        [[60, 64, 67], [65, 69, 72], [67, 71, 74], [72, 76, 79]].forEach(function (ch, i) {
          ch.forEach(function (m) { INST.brass(t + i * 0.32, m, i === 3 ? 1.4 : 0.28, 1.3, o); });
        });
        DRUM.timp(t, 1, o, 36); DRUM.crash(t + 0.96, 1, o); break;
      case 'lose':
        [[57, 60, 64], [53, 57, 60], [52, 55, 59], [45, 48, 52]].forEach(function (ch, i) {
          ch.forEach(function (m) { INST.horn(t + i * 0.45, m, i === 3 ? 1.6 : 0.4, 1.2, o); });
        });
        DRUM.timp(t, 1, o, 33); break;
    }
  };

})(typeof window !== 'undefined' ? (window.CT = window.CT || {}) : (globalThis.CT = globalThis.CT || {}));
