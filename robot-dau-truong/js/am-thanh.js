/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — ÂM THANH
   Tự tạo tiếng bằng Web Audio (không dùng file âm thanh).
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  var ac = null, nhieu = null, bat = true, lanCuoi = {};

  function khoiTao() {
    if (ac) return true;
    var AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return false;
    try {
      ac = new AC();
      // bộ đệm tiếng ồn trắng dùng cho tiếng nổ, lửa
      nhieu = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      var d = nhieu.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    } catch (e) { ac = null; return false; }
    return true;
  }

  function tone(tan, tanCuoi, dai, kieu, to, tre) {
    var t = ac.currentTime + (tre || 0);
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = kieu || 'square';
    o.frequency.setValueAtTime(tan, t);
    if (tanCuoi) o.frequency.exponentialRampToValueAtTime(Math.max(20, tanCuoi), t + dai);
    g.gain.setValueAtTime(to || 0.15, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dai);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + dai + 0.02);
  }
  function on(dai, to, locTan, tre) {
    var t = ac.currentTime + (tre || 0);
    var s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    s.buffer = nhieu;
    f.type = 'lowpass'; f.frequency.setValueAtTime(locTan || 1200, t);
    g.gain.setValueAtTime(to || 0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dai);
    s.connect(f); f.connect(g); g.connect(ac.destination);
    s.start(t); s.stop(t + dai + 0.02);
  }

  // Phát tiếng theo tên; giới hạn tần suất để không quá ồn
  RDT.amThanh = {
    batTat: function (b) { bat = b; },
    moKhoa: function () { if (khoiTao() && ac.state === 'suspended') ac.resume(); },
    phat: function (ten) {
      if (!bat || !khoiTao()) return;
      var now = ac.currentTime;
      var gioiHan = { trung: 0.06, ban: 0.07, phun: 0.12, ne: 0.1 }[ten] || 0.03;
      if (lanCuoi[ten] && now - lanCuoi[ten] < gioiHan) return;
      lanCuoi[ten] = now;
      try {
        switch (ten) {
          case 'bam': tone(660, 880, 0.06, 'square', 0.08); break;
          case 'trung': on(0.08, 0.18, 1800); tone(180, 90, 0.08, 'square', 0.06); break;
          case 'chiMang': on(0.12, 0.25, 2500); tone(900, 300, 0.12, 'sawtooth', 0.08); break;
          case 'cham': on(0.1, 0.3, 900); tone(120, 60, 0.12, 'square', 0.1); break;
          case 'ban': tone(900, 400, 0.05, 'square', 0.05); break;
          case 'phao': on(0.25, 0.3, 500); tone(150, 50, 0.25, 'sine', 0.2); break;
          case 'tenlua': on(0.3, 0.08, 3000); tone(300, 900, 0.3, 'sawtooth', 0.04); break;
          case 'set': tone(1400, 200, 0.12, 'sawtooth', 0.08); on(0.1, 0.1, 6000); break;
          case 'tia': tone(1800, 600, 0.2, 'sine', 0.1); break;
          case 'no': on(0.5, 0.4, 400); tone(90, 30, 0.4, 'sine', 0.25); break;
          case 'ne': tone(500, 1000, 0.08, 'sine', 0.06); break;
          case 'ult': tone(300, 1200, 0.35, 'sawtooth', 0.1); tone(600, 2400, 0.35, 'square', 0.05, 0.05); break;
          case 'pk': tone(700, 1100, 0.12, 'triangle', 0.12); break;
          case 'hoi': tone(523, 0, 0.1, 'triangle', 0.1); tone(659, 0, 0.1, 'triangle', 0.1, 0.08); tone(784, 0, 0.15, 'triangle', 0.1, 0.16); break;
          case 'thang': [523, 659, 784, 1047].forEach(function (f, i) { tone(f, 0, 0.25, 'square', 0.08, i * 0.13); }); break;
          case 'thua': [392, 330, 262].forEach(function (f, i) { tone(f, 0, 0.3, 'triangle', 0.12, i * 0.2); }); break;
          case 'nangCap': tone(400, 1600, 0.25, 'square', 0.07); tone(800, 0, 0.15, 'triangle', 0.1, 0.2); break;
          case 'xu': tone(988, 0, 0.06, 'square', 0.06); tone(1319, 0, 0.12, 'square', 0.06, 0.06); break;
          case 'dem': tone(440, 0, 0.12, 'square', 0.08); break;
          case 'batDau': tone(880, 0, 0.3, 'square', 0.1); break;
        }
      } catch (e) { }
    }
  };
})();
