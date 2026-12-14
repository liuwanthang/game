// =====================================================================
//  BOM NỔ MÊ CUNG — ÂM THANH tự tạo bằng Web Audio (không dùng file âm thanh)
// =====================================================================
var AmThanh = (function () {
  var ac = null, tong = null, nhacHen = null, nhacBuoc = 0, nhacTG = 0;
  function mo() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    try {
      ac = new (window.AudioContext || window.webkitAudioContext)();
      tong = ac.createGain(); tong.gain.value = 0.5; tong.connect(ac.destination);
    } catch (e) { ac = null; }
  }
  function bat() { return ac && HoSo.caiDat.amThanh; }
  function not(tan, luc, dai, kieu, am, truot) {
    if (!ac) return;
    var t = ac.currentTime + (luc || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = kieu || 'square'; o.frequency.setValueAtTime(tan, t);
    if (truot) o.frequency.exponentialRampToValueAtTime(truot, t + dai);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(am || 0.15, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dai);
    o.connect(g); g.connect(tong); o.start(t); o.stop(t + dai + 0.05);
  }
  function on(dai, am, loc) {
    if (!ac) return;
    var n = Math.floor(ac.sampleRate * dai), buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2);
    var src = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    src.buffer = buf; f.type = 'lowpass'; f.frequency.value = loc || 900; g.gain.value = am || 0.5;
    src.connect(f); f.connect(g); g.connect(tong); src.start();
  }
  var hieu = {
    datBom: function () { not(220, 0, 0.08, 'triangle', 0.2, 160); },
    no: function () { on(0.45, 0.6, 700); not(110, 0, 0.3, 'sine', 0.3, 40); },
    voThung: function () { on(0.12, 0.15, 2500); },
    nhat: function () { not(660, 0, 0.08, 'square', 0.1); not(990, 0.07, 0.12, 'square', 0.1); },
    xu: function () { not(1320, 0, 0.06, 'square', 0.07); not(1760, 0.05, 0.1, 'square', 0.07); },
    dau: function () { not(400, 0, 0.25, 'sawtooth', 0.15, 120); },
    quaiHa: function () { not(523, 0, 0.08, 'square', 0.1); not(784, 0.06, 0.12, 'square', 0.1); },
    quaiDau: function () { not(300, 0, 0.1, 'square', 0.1, 200); },
    moCua: function () { [523, 659, 784, 1047].forEach(function (f, i) { not(f, i * 0.09, 0.2, 'triangle', 0.18); }); },
    thang: function () { [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { not(f, i * 0.12, 0.25, 'square', 0.12); }); },
    thua: function () { [392, 330, 262, 196].forEach(function (f, i) { not(f, i * 0.18, 0.3, 'triangle', 0.18); }); },
    nem: function () { not(800, 0, 0.1, 'sine', 0.1, 400); },
    phunLua: function () { not(150, 0, 0.6, 'sawtooth', 0.12, 300); },
    bienMat: function () { not(900, 0, 0.15, 'sine', 0.1, 1800); },
    trumNoiGian: function () { not(120, 0, 0.5, 'sawtooth', 0.2, 80); },
    nut: function () { not(880, 0, 0.05, 'triangle', 0.12); },
    daBom: function () { not(300, 0, 0.06, 'square', 0.12, 500); },
    cong: function () { not(400, 0, 0.2, 'sine', 0.15, 1600); }
  };
  // Nhạc nền: giai điệu ngũ cung vui tươi, mỗi thế giới một nhịp
  var GIAI_DIEU = [0, 2, 4, 7, 9, 7, 4, 2, 0, 4, 7, 12, 9, 7, 4, 7];
  var BE = [0, 0, 7, 7, 5, 5, 7, 7];
  function phatNhac() {
    if (!ac || !HoSo.caiDat.nhac) return;
    var goc = [262, 294, 330, 247, 349, 220, 311, 233][nhacTG] || 262;
    var nhip = 0.2 - nhacTG * 0.008;
    var t = nhacBuoc;
    var nd = GIAI_DIEU[(t + nhacTG * 3) % GIAI_DIEU.length];
    if (t % 2 === 0 || nhacTG > 3) not(goc * Math.pow(2, nd / 12), 0, nhip * 0.9, 'triangle', 0.05);
    if (t % 4 === 0) not(goc / 2 * Math.pow(2, BE[(t / 4) % BE.length] / 12), 0, nhip * 3, 'sine', 0.07);
    nhacBuoc++;
    nhacHen = setTimeout(phatNhac, nhip * 1000);
  }
  return {
    mo: mo,
    phat: function (ten) { if (bat() && hieu[ten]) try { hieu[ten](); } catch (e) { } },
    batNhac: function (tg) { this.tatNhac(); nhacTG = tg || 0; nhacBuoc = 0; if (ac && HoSo.caiDat.nhac) phatNhac(); },
    tatNhac: function () { if (nhacHen) clearTimeout(nhacHen); nhacHen = null; }
  };
})();
