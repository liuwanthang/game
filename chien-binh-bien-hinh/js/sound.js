/* =====================================================================
   ÂM THANH: tự tổng hợp bằng WebAudio (không dùng file âm thanh)
   ===================================================================== */
(function () {
  'use strict';
  var CB = window.CB;
  var ac = null, master = null, last = {};
  var enabled = true;

  function ensure() {
    if (ac) return ac;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ac = new AC();
      master = ac.createGain();
      master.gain.value = 0.35;
      master.connect(ac.destination);
    } catch (e) { ac = null; }
    return ac;
  }
  function tone(freq, dur, type, vol, slide) {
    if (!enabled || !ensure()) return;
    var t = ac.currentTime;
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'square';
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq * slide), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, lp) {
    if (!enabled || !ensure()) return;
    var t = ac.currentTime, n = Math.floor(ac.sampleRate * dur);
    var buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var src = ac.createBufferSource(); src.buffer = buf;
    var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp || 1200;
    var g = ac.createGain(); g.gain.value = vol || 0.3;
    src.connect(f); f.connect(g); g.connect(master);
    src.start(t);
  }
  function throttle(k, ms) {
    var now = Date.now();
    if (last[k] && now - last[k] < ms) return false;
    last[k] = now; return true;
  }

  CB.sfx = {
    setEnabled: function (v) { enabled = v; },
    unlock: function () { if (ensure() && ac.state === 'suspended') { try { ac.resume(); } catch (e) { /* bỏ qua */ } } },
    play: function (ev) {
      if (!enabled) return;
      switch (ev.t) {
        case 'muzzle': if (throttle('m', 70)) tone(ev.giant ? 220 : 660, 0.06, 'square', 0.05, 0.5); break;
        case 'hit': if (throttle('h', 50)) tone(320, 0.04, 'triangle', 0.05, 0.7); break;
        case 'kill': if (throttle('k', 60)) { noise(ev.boss ? 0.9 : 0.18, ev.boss ? 0.5 : 0.18, ev.boss ? 600 : 1500); } break;
        case 'boom': if (throttle('b', 60)) noise(0.3, 0.25, 900); break;
        case 'phit': if (throttle('p', 120)) tone(140, 0.15, 'sawtooth', 0.15, 0.6); break;
        case 'transform': tone(300, 0.08, 'square', 0.1, 2); setTimeout(function () { tone(600, 0.08, 'square', 0.08, 1.5); }, 70); break;
        case 'giant': tone(80, 1.0, 'sawtooth', 0.25, 3); noise(0.8, 0.3, 400); break;
        case 'pickup': if (throttle('u', 40)) tone(1200 + Math.random() * 300, 0.05, 'sine', 0.06); break;
        case 'heal': tone(500, 0.2, 'sine', 0.12, 2); break;
        case 'skill': tone(440, 0.15, 'triangle', 0.12, 1.8); break;
        case 'core': tone(260, 0.8, 'sine', 0.25, 4); break;
        case 'ctrl': tone(110, 0.5, 'sawtooth', 0.2, 0.5); break;
        case 'mash': if (throttle('x', 60)) tone(800, 0.03, 'square', 0.06); break;
        case 'unchain': tone(400, 0.3, 'triangle', 0.15, 3); break;
        case 'boss': tone(90, 0.7, 'sawtooth', 0.2, 0.7); break;
        case 'stomp': noise(0.35, 0.3, 300); break;
        case 'win': tone(523, 0.15, 'square', 0.12); setTimeout(function () { tone(659, 0.15, 'square', 0.12); }, 150); setTimeout(function () { tone(784, 0.3, 'square', 0.12); }, 300); break;
        case 'lose': tone(300, 0.6, 'sawtooth', 0.15, 0.3); break;
        case 'emp': tone(1500, 0.3, 'sine', 0.1, 0.2); break;
        case 'ram': if (throttle('r', 90)) noise(0.12, 0.2, 2000); break;
        case 'click': tone(900, 0.04, 'square', 0.06); break;
      }
    }
  };
})();
