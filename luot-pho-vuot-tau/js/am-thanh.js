/* =====================================================================
   ÂM THANH tạo bằng Web Audio (không dùng file âm thanh)
   - Tiếng động: xu, nhảy, trượt, vật phẩm, va chạm...
   - Nhạc nền ngũ cung vui nhộn, mỗi vùng một giai điệu
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

LP.AmThanh = (function () {
  var ctx = null, tong = null, nhacGain = null, batNhac = true, batTD = true;
  var hen = null, nhipT = 0, buocNhac = 0, vungNhac = 0, dangChoi = false;

  function mo() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    tong = ctx.createGain(); tong.gain.value = 0.55; tong.connect(ctx.destination);
    nhacGain = ctx.createGain(); nhacGain.gain.value = 0.3; nhacGain.connect(tong);
  }

  function not(tan, luc, dai, kieu, am, dich, gain) {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = kieu || 'square';
    o.frequency.setValueAtTime(tan, luc);
    if (dich) o.frequency.exponentialRampToValueAtTime(Math.max(30, dich), luc + dai);
    g.gain.setValueAtTime(0.0001, luc);
    g.gain.exponentialRampToValueAtTime(am || 0.2, luc + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, luc + dai);
    o.connect(g); g.connect(gain || tong);
    o.start(luc); o.stop(luc + dai + 0.02);
  }
  function on(dai, am, loc) { // tiếng ồn (va chạm, gió)
    if (!ctx) return;
    var n = Math.floor(ctx.sampleRate * dai), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ctx.createBufferSource(); s.buffer = b;
    var f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = loc || 1200;
    var g = ctx.createGain(); g.gain.value = am || 0.3;
    s.connect(f); f.connect(g); g.connect(tong); s.start();
  }

  var dauXu = 0, lanXu = 0;
  function phat(ten) {
    if (!ctx || !batTD) return;
    var t = ctx.currentTime;
    switch (ten) {
      case 'xu':
        // xu liên tiếp thì cao dần
        if (t - lanXu < 0.4) dauXu = Math.min(dauXu + 1, 8); else dauXu = 0;
        lanXu = t;
        var f = 988 * Math.pow(2, [0, 2, 4, 7, 9, 12, 14, 16, 19][dauXu] / 12);
        not(f, t, 0.08, 'square', 0.07); not(f * 1.5, t + 0.05, 0.12, 'square', 0.06); break;
      case 'nhay': not(300, t, 0.18, 'triangle', 0.25, 720); break;
      case 'nhayCao': not(250, t, 0.35, 'triangle', 0.3, 1200); break;
      case 'lan': on(0.18, 0.2, 700); not(400, t, 0.15, 'sine', 0.15, 150); break;
      case 'doiLan': on(0.08, 0.1, 2500); break;
      case 'dap': not(120, t, 0.1, 'sine', 0.25, 60); break;
      case 'vp': [523, 659, 784, 1047].forEach(function (f, i) { not(f, t + i * 0.06, 0.18, 'square', 0.08); }); break;
      case 'hop': [784, 988, 1175, 1568].forEach(function (f, i) { not(f, t + i * 0.08, 0.2, 'triangle', 0.15); }); break;
      case 'chu': [659, 880, 1319].forEach(function (f, i) { not(f, t + i * 0.09, 0.25, 'triangle', 0.18); }); break;
      case 'vap': on(0.2, 0.35, 900); not(200, t, 0.2, 'sawtooth', 0.12, 90); break;
      case 'nga': on(0.5, 0.6, 600); not(300, t, 0.6, 'sawtooth', 0.2, 50); break;
      case 'vo': on(0.3, 0.45, 1500); break;
      case 'van': not(200, t, 0.4, 'sawtooth', 0.12, 800); on(0.4, 0.15, 3000); break;
      case 'vanVo': on(0.35, 0.5, 2000); not(600, t, 0.3, 'square', 0.1, 100); break;
      case 'khienVo': not(900, t, 0.3, 'sine', 0.25, 200); break;
      case 'ngong': not(520, t, 0.12, 'sawtooth', 0.12, 380); not(560, t + 0.15, 0.14, 'sawtooth', 0.12, 400); break;
      case 'trum': not(110, t, 0.8, 'sawtooth', 0.25, 70); on(0.8, 0.3, 400); break;
      case 'nem': not(700, t, 0.4, 'triangle', 0.12, 200); break;
      case 'roi': on(0.3, 0.5, 500); not(90, t, 0.3, 'sine', 0.35, 40); break;
      case 'thang': [523, 659, 784, 1047, 784, 1047].forEach(function (f, i) { not(f, t + i * 0.12, 0.25, 'square', 0.1); }); break;
      case 'nv': [784, 1047, 1319].forEach(function (f, i) { not(f, t + i * 0.1, 0.22, 'triangle', 0.16); }); break;
      case 'bam': not(660, t, 0.06, 'square', 0.06); break;
      case 'mua': not(880, t, 0.08, 'square', 0.08); not(1320, t + 0.08, 0.15, 'square', 0.08); break;
      case 'loi': not(200, t, 0.2, 'square', 0.08, 150); break;
      case 'coi': not(311, t, 0.5, 'sawtooth', 0.09); not(392, t, 0.5, 'sawtooth', 0.07); not(311, t + 0.55, 0.7, 'sawtooth', 0.09); not(392, t + 0.55, 0.7, 'sawtooth', 0.07); break;
      case 'tangToc': on(0.5, 0.25, 3500); not(300, t, 0.45, 'sawtooth', 0.08, 1200); break;
      case 'hoiSinh': [392, 523, 659, 784, 1047].forEach(function (f, i) { not(f, t + i * 0.06, 0.2, 'triangle', 0.15); }); break;
    }
  }

  /* ---------- Nhạc nền kiểu thể thao: trống dồn 4/4, bass nảy, hợp âm giật, giai điệu ngũ cung ----------
     Nhịp nhanh dần theo tốc độ chạy (hàm tocDoNhac). Mỗi vùng một giọng, một vòng hợp âm, một giai điệu. */
  var nhieu = null;      // bộ đệm tiếng ồn dùng chung cho trống
  function layNhieu() {
    if (nhieu) return nhieu;
    var n = ctx.sampleRate, b = ctx.createBuffer(1, n, n), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return (nhieu = b);
  }
  function on2(luc, dai, am, loai, tan, q) { // tiếng ồn có lọc cho trống
    var s = ctx.createBufferSource(); s.buffer = layNhieu();
    var f = ctx.createBiquadFilter(); f.type = loai; f.frequency.value = tan; f.Q.value = q || 0.8;
    var g = ctx.createGain();
    g.gain.setValueAtTime(am, luc); g.gain.exponentialRampToValueAtTime(0.0001, luc + dai);
    s.connect(f); f.connect(g); g.connect(nhacGain);
    s.start(luc, Math.random() * 0.5, dai + 0.02);
  }
  function trongCai(luc) { not(160, luc, 0.16, 'sine', 0.9, 42, nhacGain); not(60, luc, 0.05, 'square', 0.12, 40, nhacGain); }
  function trongCanh(luc) { on2(luc, 0.16, 0.5, 'bandpass', 1900, 0.7); not(200, luc, 0.07, 'triangle', 0.3, 150, nhacGain); }
  function vo(luc) { on2(luc, 0.012, 0.25, 'bandpass', 1400, 1); on2(luc + 0.012, 0.012, 0.25, 'bandpass', 1400, 1); on2(luc + 0.024, 0.12, 0.35, 'bandpass', 1300, 1); }
  function chuyen(luc, mo) { on2(luc, mo ? 0.14 : 0.035, mo ? 0.12 : 0.16, 'highpass', 7500, 0.5); }
  function bass(tan, luc, dai) {
    if (!ctx) return;
    var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    o.type = 'sawtooth'; o.frequency.value = tan;
    f.type = 'lowpass'; f.frequency.setValueAtTime(1400, luc); f.frequency.exponentialRampToValueAtTime(260, luc + dai); f.Q.value = 6;
    g.gain.setValueAtTime(0.0001, luc); g.gain.exponentialRampToValueAtTime(0.32, luc + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, luc + dai);
    o.connect(f); f.connect(g); g.connect(nhacGain); o.start(luc); o.stop(luc + dai + 0.02);
  }
  function hopAmGiat(goc, luc, thu) { // hợp âm giật ngắn (stab)
    [0, thu ? 3 : 4, 7, 12].forEach(function (b) {
      var o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = goc * Math.pow(2, b / 12); o.detune.value = (b % 2 ? 7 : -7);
      f.type = 'lowpass'; f.frequency.value = 2600;
      g.gain.setValueAtTime(0.0001, luc); g.gain.exponentialRampToValueAtTime(0.05, luc + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, luc + 0.16);
      o.connect(f); f.connect(g); g.connect(nhacGain); o.start(luc); o.stop(luc + 0.18);
    });
  }
  function giaiDieu(tan, luc, dai) {
    [0, 8].forEach(function (de) {
      var o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = tan; o.detune.value = de;
      g.gain.setValueAtTime(0.0001, luc); g.gain.exponentialRampToValueAtTime(0.045, luc + 0.01);
      g.gain.setValueAtTime(0.04, luc + dai * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, luc + dai);
      o.connect(g); g.connect(nhacGain); o.start(luc); o.stop(luc + dai + 0.02);
    });
  }

  var NGU_CUNG = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21];
  // Mỗi vùng: nốt gốc (Hz), nhịp (BPM), vòng 4 hợp âm (bán cung so với gốc, t = thứ), giai điệu 2 câu × 16 bước
  var BAI = [
    { goc: 261.6, bpm: 146, hop: [[0], [7], [9, 't'], [5]], gd: ['5.7.8.7.5.4.2.4.', '5.7.8.9.8.7.5.7.'] },
    { goc: 293.7, bpm: 150, hop: [[9, 't'], [5], [0], [7]], gd: ['4.4.5.7.5.4.2.0.', '2.4.5.4.7.5.4.5.'] },
    { goc: 246.9, bpm: 154, hop: [[0], [5], [7], [5]], gd: ['7.5.7.8.7.5.4.5.', '4.5.7.5.4.2.4.5.'] },
    { goc: 220.0, bpm: 156, hop: [[0, 't'], [8], [3], [10]], gd: ['5.5.7.5.8.7.5.4.', '5.7.8.7.5.4.2.4.'] },
    { goc: 329.6, bpm: 150, hop: [[0], [9, 't'], [5], [7]], gd: ['2.4.5.7.8.7.5.4.', '5.4.2.4.5.7.5.4.'] },
    { goc: 277.2, bpm: 160, hop: [[9, 't'], [7], [5], [7]], gd: ['5.8.7.5.8.7.5.7.', '8.7.5.4.5.7.8.9.'] },
  ];
  var heSoNhip = 0;      // 0 → 1 theo tốc độ chạy: nhạc nhanh thêm tới 14%
  function chayNhac() {
    if (!ctx || !dangChoi) return;
    var bai = BAI[vungNhac % BAI.length];
    var buoc16 = 60 / (bai.bpm * (1 + 0.14 * heSoNhip)) / 4;
    while (nhipT < ctx.currentTime + 0.2) {
      if (batNhac) {
        var b = buocNhac % 16, oNhip = Math.floor(buocNhac / 16) % 4, cau = Math.floor(buocNhac / 64) % 2;
        var hop = bai.hop[oNhip], gocHop = bai.goc * Math.pow(2, hop[0] / 12), thu = hop[1] === 't';
        // Trống
        if (b % 4 === 0) trongCai(nhipT);
        if (oNhip === 3 && b === 14) trongCai(nhipT);
        if (b === 4 || b === 12) { trongCanh(nhipT); vo(nhipT); }
        if (oNhip === 3 && b >= 13) trongCanh(nhipT);
        if (b % 2 === 0) chuyen(nhipT, b % 4 === 2);
        else if (heSoNhip > 0.5) chuyen(nhipT, false);
        // Bass nảy quãng tám theo móc đơn
        if (b % 2 === 0) bass(gocHop / 4 * (b % 4 === 2 ? 2 : 1), nhipT, buoc16 * 1.8);
        // Hợp âm giật ở phách nghịch
        if (b === 3 || b === 6 || b === 11 || b === 14) hopAmGiat(gocHop / 2, nhipT, thu);
        // Giai điệu (câu 2 lặp lại ở quãng cao hơn khi chạy nhanh)
        var gd = bai.gd[cau], kt = gd[b];
        if (kt && kt !== '.') {
          var n = NGU_CUNG[+kt] + (heSoNhip > 0.7 && cau === 1 ? 12 : 0);
          giaiDieu(bai.goc * Math.pow(2, n / 12), nhipT, buoc16 * 1.8);
        }
      }
      nhipT += buoc16; buocNhac++;
    }
  }

  return {
    mo: mo,
    phat: phat,
    batDauNhac: function (vung) {
      mo(); if (!ctx) return;
      vungNhac = vung || 0; buocNhac = 0; nhipT = ctx.currentTime + 0.05; dangChoi = true;
      if (!hen) hen = setInterval(chayNhac, 50);
    },
    dungNhac: function () { dangChoi = false; },
    tocDoNhac: function (f) { heSoNhip = Math.max(0, Math.min(1, f)); },
    caiDat: function (nhac, td) { batNhac = nhac; batTD = td; },
  };
})();
