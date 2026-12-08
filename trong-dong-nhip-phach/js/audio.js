/* =====================================================================
   audio.js — Âm thanh tổng hợp bằng WebAudio (không dùng file âm thanh)
   - Nhạc cụ: sáo trúc, đàn bầu, đàn tranh, kèn bầu, bass, trống cái,
     trống con, phách tre, mõ, chiêng.
   - Bộ lên lịch phát trước 0,25 giây theo đồng hồ âm thanh → nhạc khớp nốt.
   - Đồng hồ âm thanh (AudioContext.currentTime) là đồng hồ chính của màn chơi.
   ===================================================================== */
'use strict';

const Sound = (() => {
  let ctx = null, master, musicBus, sfxBus, reverb, reverbSend, comp;
  let noiseBuf = null;
  let song = null;                     // bài đang phát {events, i, startAt, bus, lead}
  let timer = null;
  let lastCt = 0, lastPn = 0;
  let vol = { music: 0.8, sfx: 0.5 };

  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC({ latencyHint: 'interactive' });
    comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.2;
    master = ctx.createGain(); master.gain.value = 0.9;
    comp.connect(master); master.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = vol.music; musicBus.connect(comp);
    sfxBus = ctx.createGain(); sfxBus.gain.value = vol.sfx; sfxBus.connect(comp);
    // Tiếng vang: đáp ứng xung tạo từ nhiễu tắt dần
    reverb = ctx.createConvolver();
    const len = Math.floor(ctx.sampleRate * 1.8);
    const ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    reverb.buffer = ir;
    reverbSend = ctx.createGain(); reverbSend.gain.value = 0.22;
    reverbSend.connect(reverb); reverb.connect(comp);
    // Bộ đệm nhiễu trắng dùng chung
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0);
    for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    // Mở khoá âm thanh trên iOS
    const b = ctx.createBufferSource(); b.buffer = ctx.createBuffer(1, 1, 22050); b.connect(ctx.destination); b.start(0);
    return ctx;
  }

  function setVolumes(music, sfx) {
    vol.music = music; vol.sfx = sfx;
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(music, ctx.currentTime, 0.05);
    sfxBus.gain.setTargetAtTime(sfx, ctx.currentTime, 0.05);
  }

  /* ----------------------------- Nhạc cụ ---------------------------------- */
  function env(g, t, a, peak, d, sustain, rel, end) {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.setTargetAtTime(peak * sustain, t + a, d);
    g.gain.setTargetAtTime(0.0001, end, rel);
  }

  function noise(t, dur, out, type, freq, q, gain) {
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(out);
    s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }

  function kick(t, out, v = 1) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine';
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.22);
    g.gain.setValueAtTime(0.9 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.45);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.5);
    noise(t, 0.03, out, 'lowpass', 1200, 0.7, 0.25 * v);
  }

  function snare(t, out, v = 1) {
    // Trống con / trống cơm: thân trống + tiếng da
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.setValueAtTime(260, t); o.frequency.exponentialRampToValueAtTime(170, t + 0.08);
    g.gain.setValueAtTime(0.45 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.2);
    noise(t, 0.13, out, 'bandpass', 1900, 0.9, 0.35 * v);
  }

  function hat(t, out, kind, v = 1) {
    if (kind === 'mo') {
      // Mõ gỗ
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(950, t); o.frequency.exponentialRampToValueAtTime(800, t + 0.05);
      g.gain.setValueAtTime(0.22 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.09);
    } else {
      // Phách tre
      noise(t, 0.035, out, 'highpass', 4500, 0.7, 0.16 * v);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'square'; o.frequency.value = 2200;
      g.gain.setValueAtTime(0.03 * v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.025);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.04);
    }
  }

  function gong(t, out, v = 1) {
    // Chiêng: các hoạ âm không điều hoà, ngân dài
    const base = 170;
    [1, 2.42, 3.86, 5.3].forEach((r, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(base * r * 1.012, t); o.frequency.exponentialRampToValueAtTime(base * r, t + 0.4);
      const pk = [0.32, 0.16, 0.09, 0.05][i] * v;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(pk, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.001, t + 2.6 - i * 0.4);
      o.connect(g); g.connect(out); g.connect(reverbSend); o.start(t); o.stop(t + 2.7);
    });
  }

  function bass(t, out, midi, dur) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'triangle'; o2.type = 'sine';
    o.frequency.value = mtof(midi); o2.frequency.value = mtof(midi);
    f.type = 'lowpass'; f.frequency.value = 700;
    env(g, t, 0.01, 0.32, 0.12, 0.6, 0.06, t + dur);
    o.connect(f); o2.connect(f); f.connect(g); g.connect(out);
    o.start(t); o2.start(t); o.stop(t + dur + 0.4); o2.stop(t + dur + 0.4);
  }

  function pluck(t, out, midi, dur, gain, bright) {
    // Đàn tranh: gảy dây, tắt nhanh
    const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sawtooth'; o2.type = 'triangle';
    const fr = mtof(midi);
    o.frequency.value = fr; o2.frequency.value = fr * 1.003;
    f.type = 'lowpass'; f.Q.value = 2;
    f.frequency.setValueAtTime(bright, t); f.frequency.exponentialRampToValueAtTime(600, t + 0.35);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.001, t + Math.max(0.4, Math.min(1.4, dur + 0.5)));
    o.connect(f); o2.connect(f); f.connect(g); g.connect(out); g.connect(reverbSend);
    o.start(t); o2.start(t); o.stop(t + 1.5); o2.stop(t + 1.5);
  }

  function lead(t, out, kind, midi, dur) {
    const fr = mtof(midi);
    if (kind === 'tranh') { pluck(t, out, midi, dur, 0.22, 3800); return; }
    const o = ctx.createOscillator(), g = ctx.createGain();
    const vib = ctx.createOscillator(), vg = ctx.createGain();
    vib.frequency.value = kind === 'danbau' ? 5.2 : 5.8;
    vg.gain.setValueAtTime(0, t);
    vg.gain.linearRampToValueAtTime(fr * (kind === 'danbau' ? 0.012 : 0.006), t + Math.min(0.25, dur * 0.6));
    vib.connect(vg); vg.connect(o.frequency);
    let node = o;
    if (kind === 'sao') {
      // Sáo trúc: sin tròn + hơi thở
      o.type = 'sine';
      o.frequency.setValueAtTime(fr * 0.985, t); o.frequency.linearRampToValueAtTime(fr, t + 0.04);
      env(g, t, 0.035, 0.26, 0.2, 0.8, 0.07, t + dur);
      noise(t, 0.09, out, 'bandpass', fr * 2, 3, 0.05);
      const o3 = ctx.createOscillator(), g3 = ctx.createGain();
      o3.type = 'sine'; o3.frequency.value = fr * 2; g3.gain.value = 0.06;
      o3.connect(g3); g3.connect(g); o3.start(t); o3.stop(t + dur + 0.5);
    } else if (kind === 'danbau') {
      // Đàn bầu: luyến từ dưới lên, cuối nốt nắn cao giọng
      o.type = 'sine';
      o.frequency.setValueAtTime(fr * 0.94, t); o.frequency.exponentialRampToValueAtTime(fr, t + 0.09);
      if (dur > 0.45) { o.frequency.setValueAtTime(fr, t + dur * 0.6); o.frequency.exponentialRampToValueAtTime(fr * 1.06, t + dur * 0.9); }
      env(g, t, 0.012, 0.3, 0.35, 0.55, 0.12, t + dur);
      const o3 = ctx.createOscillator(), g3 = ctx.createGain();
      o3.type = 'triangle'; o3.frequency.value = fr * 2; g3.gain.value = 0.12;
      o3.connect(g3); g3.connect(g); o3.start(t); o3.stop(t + dur + 0.6);
    } else {
      // Kèn bầu: răng cưa qua lọc thông dải → tiếng the thé
      o.type = 'sawtooth';
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = Math.min(2400, fr * 2.5); f.Q.value = 1.4;
      o.connect(f); node = f;
      env(g, t, 0.025, 0.24, 0.2, 0.75, 0.05, t + dur);
    }
    node.connect(g); g.connect(out); g.connect(reverbSend);
    o.start(t); vib.start(t);
    o.stop(t + dur + 0.6); vib.stop(t + dur + 0.6);
  }

  /* --------------------------- Phát một bài -------------------------------- */
  /**
   * events: danh sách {t (giây), type, midi, d (step), kind, v}
   * startAt: thời điểm (ctx.currentTime) ứng với t = 0
   */
  function playSong(music, startAt, rate = 1) {
    stopSong(0.05);
    const bus = ctx.createGain(); bus.gain.value = 1; bus.connect(musicBus);
    song = { events: music.events, i: 0, startAt, bus, lead: music.lead, sd: music.stepDur / rate, rate };
    tick();
    timer = setInterval(tick, 25);
  }

  function tick() {
    if (!song || !ctx) return;
    const horizon = ctx.currentTime + 0.25;
    const ev = song.events;
    while (song.i < ev.length) {
      const e = ev[song.i];
      const at = song.startAt + e.t / song.rate;
      if (at > horizon) break;
      song.i++;
      if (at < ctx.currentTime - 0.05) continue;     // bỏ sự kiện đã trễ
      const t = Math.max(at, ctx.currentTime);
      const dur = (e.d || 1) * song.sd;
      const out = song.bus;
      switch (e.type) {
        case 'lead': lead(t, out, song.lead, e.midi, Math.max(0.12, dur * 0.95)); break;
        case 'bass': bass(t, out, e.midi, dur * 0.9); break;
        case 'arp': pluck(t, out, e.midi, dur, 0.07, 2200); break;
        case 'kick': kick(t, out, (e.v || 1) * 0.9); break;
        case 'snare': snare(t, out, (e.v || 1) * 0.8); break;
        case 'hat': hat(t, out, e.kind, (e.v || 1) * 0.8); break;
        case 'gong': gong(t, out, e.v || 1); break;
      }
    }
  }

  function stopSong(fade = 0.3) {
    if (timer) { clearInterval(timer); timer = null; }
    if (song && ctx) {
      const b = song.bus;
      b.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
      setTimeout(() => { try { b.disconnect(); } catch (e) { /* đã ngắt */ } }, fade * 1000 + 400);
    }
    song = null;
  }

  /* ------------------------ Đồng hồ & tạm dừng ----------------------------- */
  // Thời gian âm thanh mượt (nội suy giữa các lần currentTime nhảy bậc)
  function now() {
    if (!ctx) return performance.now() / 1000;
    const ct = ctx.currentTime, pn = performance.now() / 1000;
    if (ctx.state !== 'running') return ct;
    if (ct !== lastCt) { lastCt = ct; lastPn = pn; }
    return ct + Math.min(0.04, pn - lastPn);
  }
  function outputLatency() {
    if (!ctx) return 0;
    return (ctx.outputLatency || 0) + (ctx.baseLatency || 0);
  }
  function pause() { if (ctx && ctx.state === 'running') return ctx.suspend(); }
  function resume() { if (ctx && ctx.state !== 'running') return ctx.resume(); }

  /* ------------------------------ Hiệu ứng --------------------------------- */
  function sfx(name, arg) {
    if (!ctx) return;
    const t = ctx.currentTime + 0.005;
    const out = sfxBus;
    switch (name) {
      case 'h_mo': hat(t, out, 'mo', 1.2); break;
      case 'h_phach': hat(t, out, 'phach', 1.4); break;
      case 'h_trong': snare(t, out, 0.55); break;
      case 'click': hat(t, out, 'mo', 0.8); break;
      case 'tick': {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.frequency.value = arg ? 1320 : 880;
        g.gain.setValueAtTime(0.25, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
        o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.1);
        break;
      }
      case 'coin':
        [0, 0.07].forEach((d, i) => {
          const o = ctx.createOscillator(), g = ctx.createGain();
          o.type = 'square'; o.frequency.value = i ? 1568 : 1175;
          g.gain.setValueAtTime(0.08, t + d); g.gain.exponentialRampToValueAtTime(0.001, t + d + 0.15);
          o.connect(g); g.connect(out); o.start(t + d); o.stop(t + d + 0.2);
        });
        break;
      case 'win':
        [72, 76, 79, 84].forEach((m, i) => pluck(t + i * 0.11, out, m, 0.4, 0.2, 4000));
        gong(t + 0.45, out, 0.6);
        break;
      case 'fail':
        [64, 60, 55].forEach((m, i) => pluck(t + i * 0.18, out, m, 0.5, 0.2, 1500));
        break;
      case 'unlock':
        [67, 72, 76, 79, 84].forEach((m, i) => pluck(t + i * 0.07, out, m, 0.3, 0.16, 5000));
        break;
      case 'gong': gong(t, out, 0.8); break;
    }
  }

  // Máy đếm nhịp cho phần đo độ trễ: phát n tiếng tick, trả về thời điểm từng tick
  function metronome(n, interval, startIn = 0.6) {
    init();
    const t0 = ctx.currentTime + startIn;
    const times = [];
    for (let i = 0; i < n; i++) {
      const t = t0 + i * interval;
      times.push(t);
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = i % 4 === 0 ? 1320 : 880;
      g.gain.setValueAtTime(0.3, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      o.connect(g); g.connect(sfxBus); o.start(t); o.stop(t + 0.1);
    }
    return times;
  }

  return {
    init, setVolumes, playSong, stopSong, now, outputLatency, pause, resume, sfx, metronome,
    get ctx() { return ctx; },
    get playing() { return !!song; },
  };
})();
