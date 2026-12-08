/* =====================================================================
   music.js — Sáng tác nhạc tự động cho từng bài (không dùng DOM)
   Từ thông số bài (bpm, thang âm, nhạc cụ, độ sôi động, seed) tạo ra danh
   sách sự kiện âm nhạc: giai điệu, bass, trống, chiêng, đàn tranh rải.
   Cùng seed → cùng một bản nhạc, nên bản phổ nốt luôn khớp với nhạc.
   ===================================================================== */
'use strict';

const Music = (() => {
  // Bộ sinh số ngẫu nhiên có seed (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    const f = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    f.int = (n) => Math.floor(f() * n);
    f.pick = (arr) => arr[Math.floor(f() * arr.length)];
    f.chance = (p) => f() < p;
    return f;
  }

  // Thang âm ngũ cung (nửa cung tính từ chủ âm)
  const SCALES = {
    bac:  [0, 2, 5, 7, 9],
    nam:  [0, 3, 5, 7, 10],
    xuan: [0, 2, 4, 7, 9],
    oan:  [0, 3, 5, 7, 8],
  };

  function degToMidi(scale, root, deg) {
    const n = scale.length;
    const oct = Math.floor(deg / n);
    const i = ((deg % n) + n) % n;
    return root + oct * 12 + scale[i];
  }

  // Các ô tiết tấu 1 ô nhịp (16 step): [vị trí, độ dài]
  const CELLS = [
    // 0: thưa
    [
      [[0, 8], [8, 8]],
      [[0, 12], [12, 4]],
      [[0, 4], [4, 4], [8, 8]],
      [[0, 6], [6, 2], [8, 8]],
      [[0, 8], [8, 4], [12, 4]],
    ],
    // 1: vừa
    [
      [[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]],
      [[0, 3], [3, 3], [6, 2], [8, 8]],
      [[0, 2], [2, 2], [4, 4], [8, 4], [12, 4]],
      [[0, 4], [4, 4], [8, 2], [10, 2], [12, 4]],
      [[0, 6], [6, 2], [8, 4], [12, 2], [14, 2]],
    ],
    // 2: dày
    [
      [[0, 2], [2, 2], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
      [[0, 1], [1, 1], [2, 2], [4, 2], [6, 2], [8, 2], [10, 2], [12, 4]],
      [[0, 3], [3, 3], [6, 3], [9, 3], [12, 2], [14, 2]],
      [[0, 2], [2, 1], [3, 1], [4, 4], [8, 2], [10, 2], [12, 2], [14, 2]],
      [[0, 2], [2, 2], [4, 2], [6, 1], [7, 1], [8, 2], [10, 2], [12, 2], [14, 2]],
    ],
  ];

  // Mẫu trống theo phong cách vùng (16 step / ô nhịp)
  const DRUMS = {
    que:  { kick: [0, 8],               snare: [12],          hat: [0, 4, 8, 12],                 hatKind: 'mo',    gongEvery: 8 },
    cho:  { kick: [0, 6, 8],            snare: [4, 12],       hat: [0, 2, 4, 6, 8, 10, 12, 14],   hatKind: 'phach', gongEvery: 8 },
    hoi:  { kick: [0, 3, 8, 11],        snare: [4, 12],       hat: [0, 2, 4, 6, 8, 10, 12, 14],   hatKind: 'phach', gongEvery: 4 },
    cung: { kick: [0, 10],              snare: [4, 12],       hat: [2, 6, 10, 14],                hatKind: 'mo',    gongEvery: 2 },
    rung: { kick: [0, 7, 8, 14],        snare: [4, 12],       hat: [0, 2, 3, 4, 6, 8, 10, 11, 12, 14], hatKind: 'phach', gongEvery: 2 },
    den:  { kick: [0, 3, 6, 8, 11, 14], snare: [4, 12, 15],   hat: [0, 2, 4, 6, 8, 10, 12, 14],   hatKind: 'phach', gongEvery: 4 },
  };

  // Vòng hoà âm (bậc trong thang ngũ cung) cho 4 ô nhịp
  const PROGS = [[0, 0, 3, 4], [0, 2, 3, 4], [0, 3, 0, 4], [0, 4, 3, 0], [0, 1, 3, 3], [0, 3, 2, 4]];

  // Tạo 1 mô-típ 2 ô nhịp (32 step)
  function makeMotif(r, density, startDeg, lo, hi) {
    const notes = [];
    let deg = startDeg;
    for (let bar = 0; bar < 2; bar++) {
      const cell = r.pick(CELLS[density]);
      for (const [on, dur] of cell) {
        // Bước đi giai điệu: ưu tiên đi liền bậc
        const roll = r();
        let step = roll < 0.18 ? 0 : roll < 0.62 ? (r.chance(0.5) ? 1 : -1) : roll < 0.9 ? (r.chance(0.5) ? 2 : -2) : (r.chance(0.5) ? 3 : -3);
        deg += step;
        if (deg < lo) deg = lo + (lo - deg);
        if (deg > hi) deg = hi - (deg - hi);
        notes.push({ s: bar * 16 + on, d: dur, deg });
      }
    }
    return notes;
  }

  // Biến tấu: đổi cao độ vài nốt cuối, hoặc dịch giọng
  function vary(r, motif, lo, hi, kind) {
    const out = motif.map(n => ({ ...n }));
    if (kind === 'shift') {
      const sh = r.pick([1, 2, -1]);
      out.forEach(n => { n.deg = Math.max(lo, Math.min(hi, n.deg + sh)); });
    } else {
      const k = Math.min(out.length, 2 + r.int(2));
      for (let i = out.length - k; i < out.length; i++) {
        out[i].deg = Math.max(lo, Math.min(hi, out[i].deg + r.pick([-2, -1, 1, 2])));
      }
    }
    return out;
  }

  // Kết câu: nốt cuối về chủ âm và kéo dài
  function cadence(motif, home) {
    const out = motif.map(n => ({ ...n }));
    const last = out[out.length - 1];
    last.deg = home;
    last.d = Math.max(last.d, 32 - last.s);
    return out;
  }

  /**
   * Sáng tác 1 bài.
   * @param song   phần tử của SONGS
   * @param B      BALANCE
   * @param region phần tử REGIONS
   * @returns {bpm, stepDur, steps, duration, events[], sections[], beatsPerBar}
   */
  function compose(song, B, region) {
    const r = rng(song.seed);
    const scale = SCALES[song.scale] || SCALES.bac;
    const stepDur = 60 / song.bpm / 4;
    const t01 = song.idx / 29;
    const targetSec = B.SONG_SECONDS[0] + (B.SONG_SECONDS[1] - B.SONG_SECONDS[0]) * t01;
    let bars = Math.round(targetSec / (stepDur * 16) / 4) * 4;
    bars = Math.max(28, bars);

    // --- Bố cục: intro 4, các đoạn 8 ô, outro 4 ---
    const sections = [{ kind: 'intro', bar: 0, len: 4 }];
    const order = ['A', 'B', 'A', 'C', 'B', 'A', 'B', 'C', 'A', 'B'];
    let bar = 4, oi = 0;
    while (bar + 8 + 4 <= bars) {
      sections.push({ kind: order[oi % order.length], bar, len: 8 });
      bar += 8; oi++;
    }
    if (bar + 4 + 4 <= bars) { sections.push({ kind: 'A', bar, len: 4 }); bar += 4; }
    sections.push({ kind: 'outro', bar, len: 4 });
    bars = bar + 4;

    const energy = song.energy;
    const dA = energy < 0.3 ? 0 : energy < 0.7 ? 1 : (r.chance(0.5) ? 1 : 2);
    const dB = Math.min(2, dA + 1);
    const lo = 0, hi = 9; // 2 quãng tám ngũ cung

    const motifs = {
      A: makeMotif(r, dA, 2 + r.int(2), lo, hi - 2),
      B: makeMotif(r, dB, 4 + r.int(2), lo + 2, hi),
      C: makeMotif(r, 0, 3, lo, hi - 1),
    };
    const progs = { A: r.pick(PROGS), B: r.pick(PROGS), C: r.pick(PROGS) };
    const drum = DRUMS[region.drum] || DRUMS.que;

    const ev = [];
    const add = (s, type, o = {}) => ev.push({ s, type, ...o });

    for (const sec of sections) {
      const base = sec.bar * 16;
      const k = sec.kind;
      const isMain = k === 'A' || k === 'B' || k === 'C';
      // --- Giai điệu ---
      if (isMain) {
        const m = motifs[k];
        const seq = sec.len === 8
          ? [m, vary(r, m, lo, hi, 'end'), m, cadence(vary(r, m, lo, hi, r.chance(0.5) ? 'shift' : 'end'), 5)]
          : [m, cadence(m, 0)];
        seq.forEach((mm, i) => {
          for (const n of mm) {
            add(base + i * 32 + n.s, 'lead', { midi: degToMidi(scale, song.root, n.deg), d: n.d, deg: n.deg });
          }
        });
      } else if (k === 'outro') {
        add(base, 'lead', { midi: degToMidi(scale, song.root, 5), d: 16, deg: 5 });
        add(base + 16, 'lead', { midi: degToMidi(scale, song.root, 0), d: 32, deg: 0 });
      }
      // --- Bass + hoà âm ---
      const prog = isMain ? progs[k] : [0, 3, 0, 4];
      for (let b = 0; b < sec.len; b++) {
        const deg = prog[b % 4];
        const s0 = base + b * 16;
        if (k === 'outro' && b >= 2) { if (b === 2) add(s0, 'bass', { midi: degToMidi(scale, song.root - 24, 0), d: 32 }); continue; }
        const bassHits = energy < 0.35 ? [0, 8] : energy < 0.7 ? [0, 6, 8] : [0, 6, 8, 14];
        for (const h of bassHits) add(s0 + h, 'bass', { midi: degToMidi(scale, song.root - 24, deg), d: h === 0 ? 6 : 2 });
        // Đàn tranh rải ở đoạn B, C
        if (k === 'B' || k === 'C' || (k === 'A' && energy > 0.6)) {
          const step = energy > 0.75 ? 2 : 4;
          for (let s = 0; s < 16; s += step) {
            const dd = deg + [0, 2, 4, 2][(s / step) % 4] + 5;
            add(s0 + s, 'arp', { midi: degToMidi(scale, song.root - 12, dd), d: step });
          }
        }
      }
      // --- Trống ---
      for (let b = 0; b < sec.len; b++) {
        const s0 = base + b * 16;
        const absBar = sec.bar + b;
        const lastOfSec = b === sec.len - 1;
        if (k === 'intro') {
          for (const h of drum.hat) add(s0 + h, 'hat', { kind: drum.hatKind, v: 0.6 });
          if (b >= 2) add(s0, 'kick', { v: 0.8 });
          if (b === 3) for (const h of [8, 10, 12, 14]) add(s0 + h, 'snare', { v: 0.5 + h / 40 });
          continue;
        }
        if (k === 'outro') {
          if (b === 0 || b === 1) { add(s0, 'kick'); add(s0 + 8, 'kick'); add(s0 + 12, 'snare'); }
          if (b === 2) { add(s0, 'gong', { v: 1 }); add(s0, 'kick'); }
          continue;
        }
        const sparse = k === 'C';
        for (const h of drum.kick) if (!sparse || h === 0 || h === 8) add(s0 + h, 'kick');
        if (lastOfSec && sec.len >= 4) {
          for (const h of [4, 8, 10, 12, 13, 14, 15]) add(s0 + h, 'snare', { v: 0.6 + h / 40, fill: true });
        } else {
          for (const h of drum.snare) add(s0 + h, 'snare');
        }
        if (!sparse || b % 2 === 0) for (const h of drum.hat) add(s0 + h, 'hat', { kind: drum.hatKind });
        if (absBar % drum.gongEvery === 0 && b === 0) add(s0, 'gong', { v: 0.7 });
        else if (absBar % drum.gongEvery === 0 && energy > 0.5) add(s0, 'gong', { v: 0.45 });
      }
    }

    ev.sort((a, b) => a.s - b.s);
    const steps = bars * 16;
    for (const e of ev) e.t = e.s * stepDur;
    return {
      bpm: song.bpm, stepDur, steps, bars,
      duration: steps * stepDur,
      events: ev, sections, scale: song.scale, lead: song.lead,
    };
  }

  return { rng, compose, degToMidi, SCALES };
})();

if (typeof module !== 'undefined') module.exports = Music;
