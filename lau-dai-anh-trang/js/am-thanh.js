'use strict';
/* ==========================================================================
   ÂM THANH: tiếng động và nhạc nền tổng hợp bằng Web Audio (không dùng file)
   ========================================================================== */
const AT = (() => {
  let ac = null, tong = null, kenhNhac = null, kenhAm = null;
  let batNhac = true, batAm = true;
  let nhacHienTai = null, henGio = null, buocNhac = 0;

  function khoiDong() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ac = new AC();
    tong = ac.createGain(); tong.gain.value = 0.6; tong.connect(ac.destination);
    kenhAm = ac.createGain(); kenhAm.gain.value = batAm ? 0.5 : 0; kenhAm.connect(tong);
    kenhNhac = ac.createGain(); kenhNhac.gain.value = batNhac ? 0.16 : 0; kenhNhac.connect(tong);
    if (nhacHienTai !== null) { if (henGio) clearTimeout(henGio); choiNhac(); }
  }
  function not(tan, kieu, tg, am, truot, kenh, tre) {
    if (!ac) return;
    const t0 = ac.currentTime + (tre || 0);
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = kieu; o.frequency.setValueAtTime(tan, t0);
    if (truot) o.frequency.exponentialRampToValueAtTime(Math.max(20, truot), t0 + tg);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(am, t0 + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + tg);
    o.connect(g); g.connect(kenh || kenhAm);
    o.start(t0); o.stop(t0 + tg + 0.05);
  }
  function on(tg, am, loc) {
    if (!ac) return;
    const n = Math.floor(ac.sampleRate * tg), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = loc || 2000;
    s.buffer = b; g.gain.value = am;
    s.connect(f); f.connect(g); g.connect(kenhAm); s.start();
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const AM = {
    nhay: () => not(320, 'square', 0.12, 0.12, 620),
    nhayDoi: () => not(480, 'square', 0.14, 0.12, 900),
    chem: () => on(0.08, 0.25, 3000),
    trung: () => not(180, 'square', 0.08, 0.15, 90),
    keng: () => not(1200, 'triangle', 0.12, 0.15, 900),
    chetQuai: () => { not(400, 'square', 0.15, 0.12, 80); on(0.15, 0.15, 1200); },
    dau: () => { not(200, 'sawtooth', 0.2, 0.2, 70); },
    xu: () => { not(988, 'square', 0.06, 0.08); not(1318, 'square', 0.1, 0.08, null, null, 0.06); },
    hoi: () => { not(523, 'sine', 0.12, 0.2); not(784, 'sine', 0.2, 0.2, null, null, 0.1); },
    ruong: () => [523, 659, 784, 1046].forEach((f, i) => not(f, 'triangle', 0.25, 0.2, null, null, i * 0.09)),
    lenCap: () => [523, 659, 784, 1046, 1318].forEach((f, i) => not(f, 'square', 0.2, 0.12, null, null, i * 0.07)),
    luot: () => on(0.2, 0.3, 1500),
    moc: () => not(700, 'sawtooth', 0.2, 0.1, 1400),
    suong: () => not(600, 'sine', 0.4, 0.15, 200),
    phep: () => not(660, 'triangle', 0.2, 0.15, 1320),
    lua: () => on(0.12, 0.15, 900),
    ban: () => not(500, 'triangle', 0.08, 0.08, 300),
    sac: () => not(200, 'sawtooth', 0.8, 0.1, 1200),
    dam: () => { on(0.3, 0.4, 400); not(80, 'sine', 0.3, 0.4, 40); },
    vo: () => { on(0.35, 0.45, 800); not(120, 'square', 0.2, 0.2, 50); },
    nghi: () => [392, 523, 659, 784].forEach((f, i) => not(f, 'sine', 0.4, 0.15, null, null, i * 0.12)),
    dichChuyen: () => not(300, 'sine', 0.5, 0.2, 1500),
    chet: () => [392, 330, 262, 196].forEach((f, i) => not(f, 'triangle', 0.35, 0.2, null, null, i * 0.18)),
    trum: () => { not(110, 'sawtooth', 0.8, 0.25, 70); on(0.6, 0.2, 300); },
    trumChet: () => { on(1.2, 0.5, 600); [196, 262, 330, 392, 523].forEach((f, i) => not(f, 'square', 0.3, 0.12, null, null, 0.4 + i * 0.12)); },
    chon: () => not(880, 'square', 0.05, 0.08),
    mua: () => [660, 880].forEach((f, i) => not(f, 'square', 0.1, 0.1, null, null, i * 0.08)),
  };
  // Nhạc nền: lặp chuỗi nốt của vùng, có bè trầm
  function choiNhac() {
    if (!ac || nhacHienTai === null) return;
    const ds = nhacHienTai === 'trum' ? [45, 48, 45, 51, 45, 48, 52, 51] : VUNG[nhacHienTai].nhac;
    const nhip = nhacHienTai === 'trum' ? 0.2 : 0.42;
    const n = ds[buocNhac % ds.length];
    not(mtof(n), 'triangle', nhip * 1.6, 0.5, null, kenhNhac);
    if (buocNhac % 4 === 0) not(mtof(ds[0] - 12), 'sine', nhip * 3.5, 0.6, null, kenhNhac);
    if (nhacHienTai === 'trum' && buocNhac % 2 === 0) not(mtof(n - 24), 'square', nhip * 0.8, 0.25, null, kenhNhac);
    buocNhac++;
    henGio = setTimeout(choiNhac, nhip * 1000);
  }
  return {
    khoiDong,
    phat(ten) { if (!ac || !batAm || !AM[ten]) return; try { AM[ten](); } catch (e) { /* bỏ qua */ } },
    nhac(vung) {
      if (nhacHienTai === vung) return;
      nhacHienTai = vung; buocNhac = 0;
      if (henGio) clearTimeout(henGio);
      if (ac) choiNhac();
    },
    datBat(nhac, amThanh) {
      batNhac = nhac; batAm = amThanh;
      if (kenhNhac) kenhNhac.gain.value = nhac ? 0.16 : 0;
      if (kenhAm) kenhAm.gain.value = amThanh ? 0.5 : 0;
    },
    tamDung(dung) { if (!ac) return; if (dung) ac.suspend(); else ac.resume(); },
  };
})();
