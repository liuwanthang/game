/* =====================================================================
   chart.js — Tạo bản phổ nốt (4 làn) từ bản nhạc đã sáng tác
   Nốt được chọn theo nhạc: đầu phách giai điệu, trống cái, chiêng... được
   ưu tiên; mức khó quyết định độ dày, khoảng cách tối thiểu, nốt giữ, nốt đôi.
   Không dùng DOM.
   ===================================================================== */
'use strict';

const Chart = (() => {
  const lerp = (a, b, t) => a + (b - a) * t;

  // Thông số độ khó của 1 bài ở 1 mức (đọc từ BALANCE)
  function params(B, songIdx, diff) {
    const early = songIdx < B.KNEE_SONG;
    const t = early ? songIdx / Math.max(1, B.KNEE_SONG - 1) : (songIdx - B.KNEE_SONG) / Math.max(1, 29 - B.KNEE_SONG);
    const npsR = B.NPS[diff][early ? 'early' : 'late'];
    const dr = B.DRAIN[diff];
    const cr = B.CHORD_RATE[diff];
    return {
      early,
      nps: lerp(npsR[0], npsR[1], t),
      minGapSteps: B.MIN_GAP_STEPS[diff][early ? 'early' : 'late'],
      minGapSec: B.MIN_GAP_SEC[diff],
      jackMin: B.JACK_MIN_SEC[diff],
      holdMin: B.HOLD_MIN_STEPS[diff],
      holdMax: B.HOLD_MAX_RATIO[diff],
      chord: early ? cr[0] : lerp(cr[0], cr[1], 0.4 + 0.6 * t),
      drain: early ? dr[0] : lerp(dr[1], dr[2], t),
    };
  }

  /**
   * @param music   kết quả Music.compose
   * @param song    phần tử SONGS
   * @param diff    'de' | 'thuong' | 'kho'
   * @param B       BALANCE
   * @returns {notes:[{t,lane,end?}], nps, level, drain, units}
   */
  function generate(music, song, diff, B) {
    const P = params(B, song.idx, diff);
    const r = Music.rng(song.seed * 31 + diff.length * 977 + 13);
    const sd = music.stepDur;

    // 1) Gom các vị trí ứng viên và chấm điểm ưu tiên
    const cand = new Map();
    const touch = (s) => {
      let c = cand.get(s);
      if (!c) { c = { s, pri: 0, parts: 0, lead: null, kick: false, snare: false, gong: false }; cand.set(s, c); }
      return c;
    };
    for (const e of music.events) {
      let p = 0;
      const beat = e.s % 4 === 0, half = e.s % 2 === 0, bar = e.s % 16 === 0;
      if (e.type === 'lead') p = 3 + (beat ? 1.5 : half ? 0.7 : 0) + (e.d >= 4 ? 0.4 : 0);
      else if (e.type === 'kick') p = 2 + (bar ? 1 : 0) + (beat ? 0.3 : 0);
      else if (e.type === 'snare') p = e.fill ? 1.4 : 1.9;
      else if (e.type === 'gong') p = 3.6;
      else if (e.type === 'hat') p = 0.6 + (beat ? 0.3 : 0);
      else if (e.type === 'bass') p = 0.9;
      else if (e.type === 'arp') p = 0.35;
      else continue;
      const c = touch(e.s);
      c.pri = Math.max(c.pri, p) + 0.25 * Math.min(p, 1);
      c.parts++;
      if (e.type === 'lead') c.lead = e;
      if (e.type === 'kick') c.kick = true;
      if (e.type === 'snare') c.snare = true;
      if (e.type === 'gong') c.gong = true;
    }
    // Không đặt nốt ở 2 ô nhịp đầu (đang đếm vào) và sau nốt nhạc cuối
    const firstStep = 32;
    const list = [...cand.values()].filter(c => c.s >= firstStep);
    for (const c of list) c.pri += r() * 0.3;
    list.sort((a, b) => b.pri - a.pri);

    // 2) Chọn tham lam theo ưu tiên, giữ khoảng cách tối thiểu
    const playDur = (music.steps - firstStep) * sd;
    const target = Math.round(P.nps * playDur);
    const gapSteps = Math.max(P.minGapSteps, Math.ceil(P.minGapSec / sd - 1e-6));
    const taken = new Uint8Array(music.steps + 64);
    const chosen = [];
    for (const c of list) {
      if (chosen.length >= target) break;
      if (diff === 'de' && c.s % 2 === 1) continue;          // mức Dễ: không có nốt lẻ móc kép
      let ok = true;
      for (let k = Math.max(0, c.s - gapSteps + 1); k < c.s + gapSteps; k++) if (taken[k]) { ok = false; break; }
      if (!ok) continue;
      taken[c.s] = 1;
      chosen.push(c);
    }
    chosen.sort((a, b) => a.s - b.s);

    // 3) Gán làn theo đường đi giai điệu + nốt giữ + nốt đôi
    const notes = [];
    const busyUntil = [-1, -1, -1, -1];   // làn đang có nốt giữ tới thời điểm nào
    const lastT = [-9, -9, -9, -9];
    let lane = 1, lastPitch = null, holdCount = 0;
    const maxHolds = Math.floor(chosen.length * P.holdMax);
    const free = (l, t) => busyUntil[l] < t - 0.02;

    for (let i = 0; i < chosen.length; i++) {
      const c = chosen[i];
      const t = c.s * sd;
      const next = chosen[i + 1];
      // Mức Dễ/Thường: không có nốt khác khi đang giữ → bỏ nốt rơi vào thời gian giữ
      if (diff !== 'kho' && busyUntil.some(b => b > t - 0.02)) continue;

      // Chọn làn
      let want;
      if (c.lead) {
        const p = c.lead.midi;
        if (lastPitch == null) want = r.int(4);
        else {
          const d = p - lastPitch;
          const mv = d === 0 ? 0 : Math.sign(d) * (Math.abs(d) > 4 ? 2 : 1);
          want = lane + mv;
          if (want > 3) want = lane - 1;
          if (want < 0) want = lane + 1;
        }
        lastPitch = p;
      } else if (c.kick || c.gong) {
        // trống cái/chiêng: nhảy sang phía bên kia
        want = lane <= 1 ? (r.chance(0.7) ? 3 : 2) : (r.chance(0.7) ? 0 : 1);
      } else {
        want = lane <= 1 ? 2 : 1;                          // làn trong
      }
      want = Math.max(0, Math.min(3, want));
      // Tránh gõ dồn 1 làn quá nhanh
      if (t - lastT[want] < P.jackMin) {
        const alt = [want + 1, want - 1, want + 2, want - 2].filter(l => l >= 0 && l < 4 && t - lastT[l] >= P.jackMin && free(l, t));
        if (alt.length) want = alt[0];
      }
      if (!free(want, t)) {
        const alt = [0, 1, 2, 3].filter(l => free(l, t)).sort((a, b) => Math.abs(a - want) - Math.abs(b - want));
        if (!alt.length) continue;
        want = alt[0];
      }
      lane = want;
      const note = { t, lane };

      // Nốt giữ
      if (c.lead && c.lead.d >= P.holdMin && holdCount < maxHolds) {
        const endStep = c.s + c.lead.d;
        const len = c.lead.d * sd * 0.85;
        // Dễ/Thường: các nốt rơi vào lúc đang giữ sẽ bị bỏ, nên chỉ cho giữ khi không mất quá nhiều nốt
        let inside = 0;
        for (let j = i + 1; j < chosen.length && chosen[j].s < endStep; j++) inside++;
        const nextOk = diff === 'kho' || inside <= 2;
        if (nextOk && len >= 0.35) {
          note.end = t + len;
          busyUntil[lane] = note.end + 0.08;
          holdCount++;
        }
      }
      notes.push(note);
      lastT[lane] = note.end || t;

      // Nốt đôi ở các phách mạnh
      if ((c.kick || c.gong) && c.s % 4 === 0 && r.chance(P.chord * (c.gong ? 2.5 : 1))) {
        const cands = [3 - lane, lane < 2 ? lane + 2 : lane - 2].filter(l => l !== lane && free(l, t) && t - lastT[l] >= P.jackMin);
        if (cands.length) {
          const l2 = cands[0];
          notes.push({ t, lane: l2, chord: true });
          lastT[l2] = t;
        }
      }
    }
    notes.sort((a, b) => a.t - b.t || a.lane - b.lane);
    notes.forEach((n, i) => { n.id = i; });

    const units = notes.length + notes.filter(n => n.end).length;
    const realNps = notes.length / Math.max(1, playDur);
    // Cấp độ hiển thị 1..15
    const level = Math.max(1, Math.min(15, Math.round(realNps * 1.75 + (gapSteps <= 1 ? 1 : 0) + (diff === 'kho' && !P.early ? 0.5 : 0))));
    return { notes, units, nps: realNps, level, drain: P.drain, diff };
  }

  return { generate, params };
})();

if (typeof module !== 'undefined') module.exports = Chart;
