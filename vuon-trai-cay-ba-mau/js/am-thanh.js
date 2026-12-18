/* =====================================================================
 * ÂM THANH — tự tổng hợp bằng Web Audio (không cần file âm thanh).
 * ===================================================================== */
(function (G) {
  'use strict';
  var ctx = null, bat = true, master = null;

  function moi() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    } catch (e) { ctx = null; }
    return ctx;
  }
  function not(f, dur, kieu, vol, tre, truot) {
    if (!bat) return;
    var c = moi(); if (!c) return;
    if (c.state === 'suspended') { try { c.resume(); } catch (e) {} }
    var t = c.currentTime + (tre || 0);
    var o = c.createOscillator(), gn = c.createGain();
    o.type = kieu || 'sine';
    o.frequency.setValueAtTime(f, t);
    if (truot) o.frequency.exponentialRampToValueAtTime(truot, t + dur);
    gn.gain.setValueAtTime(0.0001, t);
    gn.gain.exponentialRampToValueAtTime(vol || 0.3, t + 0.01);
    gn.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(gn); gn.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function on(dur, vol, tre) {
    if (!bat) return;
    var c = moi(); if (!c) return;
    var t = c.currentTime + (tre || 0), n = Math.floor(c.sampleRate * dur);
    var buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var s = c.createBufferSource(), gn = c.createGain(), f = c.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = 900;
    s.buffer = buf; gn.gain.value = vol || 0.4;
    s.connect(f); f.connect(gn); gn.connect(master); s.start(t);
  }
  var NGU_CUNG = [523, 587, 659, 784, 880, 1047, 1175, 1319, 1568, 1760];

  G.AM = {
    bat: function (v) { bat = !!v; },
    dangBat: function () { return bat; },
    mo: function () { moi(); if (ctx && ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {} } },
    doiCho: function () { not(420, 0.08, 'triangle', 0.15, 0, 620); },
    sai: function () { not(260, 0.12, 'square', 0.08, 0, 200); not(220, 0.12, 'square', 0.08, 0.08, 180); },
    pop: function (dayChuyen) {
      var f = NGU_CUNG[Math.min(NGU_CUNG.length - 1, dayChuyen || 0)];
      not(f, 0.12, 'sine', 0.25); not(f * 1.5, 0.1, 'triangle', 0.1, 0.03);
    },
    dacBiet: function () { not(660, 0.1, 'triangle', 0.2); not(990, 0.15, 'triangle', 0.2, 0.07); not(1320, 0.2, 'sine', 0.2, 0.14); },
    soc: function () { not(1200, 0.25, 'sawtooth', 0.08, 0, 300); on(0.15, 0.15); },
    no: function () { on(0.4, 0.5); not(120, 0.3, 'sine', 0.4, 0, 50); },
    cauVong: function () { for (var i = 0; i < 6; i++) not(NGU_CUNG[i + 2], 0.18, 'sine', 0.18, i * 0.05); },
    ong: function () { not(220, 0.35, 'sawtooth', 0.05, 0, 260); },
    vo: function () { on(0.12, 0.25); not(1500, 0.06, 'square', 0.04); },
    hat: function () { not(784, 0.12, 'sine', 0.25); not(1047, 0.2, 'sine', 0.25, 0.1); },
    nut: function () { not(880, 0.05, 'sine', 0.12); },
    thang: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { not(f, 0.3, 'triangle', 0.22, i * 0.11); }); },
    thua: function () { [523, 466, 392, 330].forEach(function (f, i) { not(f, 0.35, 'triangle', 0.18, i * 0.16); }); },
    sao: function (i) { not(880 + i * 220, 0.25, 'sine', 0.25); not(1760 + i * 220, 0.15, 'sine', 0.1, 0.05); },
    xu: function () { not(1568, 0.06, 'square', 0.05); not(2093, 0.12, 'square', 0.05, 0.05); },
    sua: function () { [784, 988, 1175, 1568].forEach(function (f, i) { not(f, 0.22, 'sine', 0.2, i * 0.07); }); },
  };
})(window.VTC = window.VTC || {});
