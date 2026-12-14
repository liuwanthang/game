/* =====================================================================
 * ÂM THANH (tự tạo bằng Web Audio, không dùng file) & LƯU TIẾN TRÌNH
 * ===================================================================== */
(function (VD) {
  'use strict';

  /* ---------------- ÂM THANH ---------------- */
  const AT = { ctx: null, bat: true, nen: null, nenGain: null, nhieu: null };
  VD.AmThanh = AT;

  AT.mo = function () {
    if (AT.ctx || !AT.bat) { if (AT.ctx && AT.ctx.state === 'suspended') AT.ctx.resume(); return; }
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    AT.ctx = new C();
    // bộ đệm nhiễu trắng dùng chung
    const n = AT.ctx.sampleRate * 2;
    const buf = AT.ctx.createBuffer(1, n, AT.ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    AT.nhieu = buf;
  };

  function nguonNhieu(lap) {
    const s = AT.ctx.createBufferSource(); s.buffer = AT.nhieu; s.loop = !!lap; return s;
  }

  // Tiếng còi trọng tài: 'ngan' | 'dai' | 'ket' (3 hồi)
  AT.coi = function (kieu) {
    if (!AT.ctx || !AT.bat) return;
    const c = AT.ctx, t0 = c.currentTime;
    const hoi = kieu === 'ket' ? [[0, 0.25], [0.35, 0.25], [0.7, 0.9]] : kieu === 'dai' ? [[0, 0.7]] : [[0, 0.22]];
    for (const [bd, dai] of hoi) {
      const o = c.createOscillator(), g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain();
      o.type = 'square'; o.frequency.value = 2650;
      lfo.frequency.value = 38; lg.gain.value = 120; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0, t0 + bd); g.gain.linearRampToValueAtTime(0.05, t0 + bd + 0.02);
      g.gain.setValueAtTime(0.05, t0 + bd + dai - 0.04); g.gain.linearRampToValueAtTime(0, t0 + bd + dai);
      const f = c.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2650; f.Q.value = 3;
      o.connect(f); f.connect(g); g.connect(c.destination);
      o.start(t0 + bd); lfo.start(t0 + bd); o.stop(t0 + bd + dai + 0.05); lfo.stop(t0 + bd + dai + 0.05);
    }
  };

  // Tiếng chạm bóng
  AT.da = function (luc) {
    if (!AT.ctx || !AT.bat) return;
    const c = AT.ctx, t0 = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(180 + luc * 80, t0); o.frequency.exponentialRampToValueAtTime(60, t0 + 0.12);
    g.gain.setValueAtTime(0.18 + luc * 0.25, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.14);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.16);
    const s = nguonNhieu(), f = c.createBiquadFilter(), g2 = c.createGain();
    f.type = 'highpass'; f.frequency.value = 1500;
    g2.gain.setValueAtTime(0.06 + luc * 0.1, t0); g2.gain.exponentialRampToValueAtTime(0.001, t0 + 0.05);
    s.connect(f); f.connect(g2); g2.connect(c.destination); s.start(t0); s.stop(t0 + 0.06);
  };

  // Khán giả reo hò
  AT.reo = function (muc, dai) {
    if (!AT.ctx || !AT.bat) return;
    const c = AT.ctx, t0 = c.currentTime; dai = dai || 2.5;
    const s = nguonNhieu(true), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 0.7;
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.25 * muc, t0 + 0.3);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + dai);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0); s.stop(t0 + dai + 0.1);
  };

  // Tiếng ồn khán đài nền
  AT.nenKhanGia = function (bat, muc) {
    if (!AT.ctx) return;
    if (bat && AT.bat) {
      if (AT.nen) { AT.nenGain.gain.value = 0.035 * (muc || 1); return; }
      const c = AT.ctx;
      const s = nguonNhieu(true), f = c.createBiquadFilter(), g = c.createGain();
      f.type = 'lowpass'; f.frequency.value = 700; g.gain.value = 0.035 * (muc || 1);
      s.connect(f); f.connect(g); g.connect(c.destination); s.start();
      AT.nen = s; AT.nenGain = g;
    } else if (AT.nen) { try { AT.nen.stop(); } catch (_) { /* bỏ qua */ } AT.nen = null; }
  };

  // Khán giả "Ồ…" tiếc nuối (cú sút đi chệch, trúng cột)
  AT.o = function () {
    if (!AT.ctx || !AT.bat) return;
    const c = AT.ctx, t0 = c.currentTime;
    const s = nguonNhieu(true), f = c.createBiquadFilter(), g = c.createGain();
    f.type = 'bandpass'; f.Q.value = 3; f.frequency.setValueAtTime(520, t0); f.frequency.exponentialRampToValueAtTime(260, t0 + 1.2);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(0.32, t0 + 0.15); g.gain.exponentialRampToValueAtTime(0.001, t0 + 1.4);
    s.connect(f); f.connect(g); g.connect(c.destination); s.start(t0); s.stop(t0 + 1.5);
  };
  // Kèn mừng bàn thắng: 3 nốt đi lên
  AT.ken = function () {
    if (!AT.ctx || !AT.bat) return;
    const c = AT.ctx, t0 = c.currentTime;
    [523, 659, 784, 1047].forEach((tan, i) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sawtooth'; o.frequency.value = tan;
      const bd = t0 + i * 0.12, dai = i === 3 ? 0.5 : 0.14;
      g.gain.setValueAtTime(0, bd); g.gain.linearRampToValueAtTime(0.05, bd + 0.02); g.gain.exponentialRampToValueAtTime(0.001, bd + dai);
      const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400;
      o.connect(f); f.connect(g); g.connect(c.destination); o.start(bd); o.stop(bd + dai + 0.05);
    });
  };

  AT.bam = function () {
    if (!AT.ctx || !AT.bat) return;
    const c = AT.ctx, t0 = c.currentTime;
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = 660;
    g.gain.setValueAtTime(0.06, t0); g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08);
    o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + 0.09);
  };

  AT.datBat = function (b) {
    AT.bat = b;
    if (!b) AT.nenKhanGia(false);
    else AT.mo();
  };

  /* ---------------- LƯU TIẾN TRÌNH (localStorage, tiền tố vdbd_) ---------------- */
  const KHOA_SN = 'vdbd_suNghiep', KHOA_CD = 'vdbd_caiDat';
  VD.Luu = {
    doc() {
      try {
        const s = localStorage.getItem(KHOA_SN);
        if (!s) return null;
        const sn = JSON.parse(s);
        if (!sn || sn.phienBan !== 1) return null;
        return VD.phucHoiSuNghiep(sn);
      } catch (e) { return null; }
    },
    ghi(sn) { try { localStorage.setItem(KHOA_SN, JSON.stringify(sn)); return true; } catch (e) { return false; } },
    xoa() { try { localStorage.removeItem(KHOA_SN); } catch (e) { /* bỏ qua */ } },
    docCaiDat() {
      const mac = { phutMoiHiep: 3, amThanh: true, tuDoiNguoi: true, goiYNut: true, phatLai: true };
      try { return Object.assign(mac, JSON.parse(localStorage.getItem(KHOA_CD) || '{}')); } catch (e) { return mac; }
    },
    ghiCaiDat(cd) { try { localStorage.setItem(KHOA_CD, JSON.stringify(cd)); } catch (e) { /* bỏ qua */ } }
  };
})(globalThis.VD = globalThis.VD || {});
