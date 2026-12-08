/* =====================================================================
   logic.js — Luật chơi: chấm nốt, liên hoàn, máu, điểm, hạng, thưởng,
   mở khoá bài/vùng, thống kê nhiệm vụ. Không dùng DOM (test được bằng Node).
   ===================================================================== */
'use strict';

const Logic = (() => {
  /* ------------------------- Người chơi trong 1 bài ------------------------- */
  /**
   * Tạo trạng thái 1 người chơi cho 1 bản phổ.
   * opts: { noFail, health (máu khởi đầu), windows, drain }
   */
  function createPlayer(chart, B, opts = {}) {
    const notes = chart.notes.map(n => ({ ...n, judged: null, holding: false, tail: null }));
    const lanes = [[], [], [], []];
    notes.forEach((n, i) => lanes[n.lane].push(i));
    return {
      chart, notes, lanes,
      ptr: [0, 0, 0, 0],                 // nốt chưa chấm đầu tiên của mỗi làn
      held: [null, null, null, null],    // nốt giữ đang được giữ ở mỗi làn
      pressed: [false, false, false, false],
      windows: opts.windows || B.WINDOWS[chart.diff],
      drain: opts.drain != null ? opts.drain : chart.drain,
      noFail: !!opts.noFail,
      health: opts.health != null ? opts.health : B.HEALTH_MAX,
      B,
      combo: 0, maxCombo: 0, sum: 0, done: 0,
      counts: { perfect: 0, great: 0, good: 0, miss: 0 },
      holdsDone: 0,
      failed: false, failT: 0,
      events: [],                        // sự kiện để vẽ hiệu ứng: {type, lane, judge, t}
      early: 0, late: 0,
    };
  }

  function applyJudge(p, judge, lane, t, isTail, dt = 0) {
    const B = p.B;
    p.counts[judge]++;
    p.sum += B.JUDGE_VALUE[judge];
    p.done++;
    if (judge === 'miss') {
      p.combo = 0;
      if (!p.noFail) {
        p.health -= p.drain;
        if (p.health <= 0 && !p.failed) { p.health = 0; p.failed = true; p.failT = t; }
      } else p.health = Math.max(5, p.health - p.drain);
    } else {
      p.combo++;
      if (p.combo > p.maxCombo) p.maxCombo = p.combo;
      p.health = Math.min(B.HEALTH_MAX, p.health + B.HEAL[judge]);
    }
    p.events.push({ type: 'judge', judge, lane, t, tail: !!isTail, dt });
  }

  function judgeOf(p, dt) {
    const a = Math.abs(dt), w = p.windows;
    if (a <= w.perfect) return 'perfect';
    if (a <= w.great) return 'great';
    if (a <= w.good) return 'good';
    return null;
  }

  // Bấm làn tại thời điểm t (giây theo nhạc)
  function press(p, lane, t) {
    p.pressed[lane] = true;
    if (p.failed) return null;
    const q = p.lanes[lane];
    while (p.ptr[lane] < q.length && p.notes[q[p.ptr[lane]]].judged) p.ptr[lane]++;
    if (p.ptr[lane] >= q.length) return null;
    const n = p.notes[q[p.ptr[lane]]];
    const dt = t - n.t;
    if (dt < -p.windows.good) return null;   // bấm quá sớm: bỏ qua, không phạt
    const j = judgeOf(p, dt);
    if (!j) return null;
    n.judged = j;
    p.ptr[lane]++;
    if (j !== 'perfect') { if (dt < 0) p.early++; else p.late++; }
    applyJudge(p, j, lane, t, false, dt);
    if (n.end) { n.holding = true; p.held[lane] = n; }
    return j;
  }

  // Thả làn
  function release(p, lane, t) {
    p.pressed[lane] = false;
    const n = p.held[lane];
    if (!n) return;
    p.held[lane] = null;
    n.holding = false;
    if (t >= n.end - p.B.HOLD_RELEASE_GRACE) { n.tail = 'perfect'; p.holdsDone++; applyJudge(p, 'perfect', lane, t, true); }
    else { n.tail = 'miss'; applyJudge(p, 'miss', lane, t, true); }
  }

  // Cập nhật theo thời gian: nốt trôi qua vạch quá lâu → trượt; nốt giữ tới đuôi → trọn
  function update(p, t) {
    if (p.failed) return;
    for (let l = 0; l < 4; l++) {
      const q = p.lanes[l];
      while (p.ptr[l] < q.length) {
        const n = p.notes[q[p.ptr[l]]];
        if (n.judged) { p.ptr[l]++; continue; }
        if (t - n.t > p.windows.good) {
          n.judged = 'miss';
          p.ptr[l]++;
          applyJudge(p, 'miss', l, t, false);
          if (n.end) { n.tail = 'miss'; applyJudge(p, 'miss', l, t, true); }
          if (p.failed) return;
        } else break;
      }
      const h = p.held[l];
      if (h && t >= h.end) {
        p.held[l] = null; h.holding = false; h.tail = 'perfect'; p.holdsDone++;
        applyJudge(p, 'perfect', l, t, true);
      }
    }
  }

  function score(p) {
    const B = p.B, u = Math.max(1, p.chart.units);
    return Math.round(B.SCORE_ACC * p.sum / u + B.SCORE_COMBO * Math.min(1, p.maxCombo / u));
  }

  function gradeOf(B, s) {
    for (const [g, min] of B.GRADES) if (s >= min) return g;
    return 'D';
  }

  function result(p) {
    const B = p.B;
    const s = score(p);
    const u = p.chart.units;
    const cleared = !p.failed;
    return {
      score: s,
      grade: cleared ? gradeOf(B, s) : 'F',
      cleared,
      counts: { ...p.counts },
      maxCombo: p.maxCombo,
      fullCombo: cleared && p.counts.miss === 0 && p.done >= u,
      allPerfect: cleared && p.counts.perfect === p.done && p.done >= u,
      accuracy: p.done ? p.sum / p.done : 0,
      holdsDone: p.holdsDone,
      hits: p.counts.perfect + p.counts.great + p.counts.good,
      early: p.early, late: p.late,
    };
  }

  /* ----------------------------- Thưởng, sao -------------------------------- */
  function starsOf(res) {
    if (!res.cleared) return 0;
    return 1 + (res.grade === 'A' || res.grade === 'S' ? 1 : 0) + (res.grade === 'S' ? 1 : 0);
  }

  function coinsFor(B, res, songIdx, diff, firstClear) {
    let c = B.COIN_BASE * B.COIN_DIFF[diff] * (1 + songIdx * B.COIN_SONG_GROWTH) * (res.score / 1e6);
    if (!res.cleared) c *= B.COIN_FAIL_RATIO;
    c = Math.round(c);
    if (firstClear) c += B.COIN_FIRST_CLEAR[diff];
    return c;
  }

  /* ------------------------ Tiến trình, mở khoá ----------------------------- */
  function bestOf(save, songId, diff) {
    return (save.best[songId] && save.best[songId][diff]) || null;
  }
  function songCleared(save, song) {
    const b = save.best[song.id];
    return !!b && Object.values(b).some(x => x && x.cleared);
  }
  function totalStars(save) {
    let s = 0;
    for (const id in save.best) for (const d in save.best[id]) s += save.best[id][d].stars || 0;
    return s;
  }
  function regionUnlocked(save, B, SONGS, r) {
    if (r === 0) return true;
    const lastPrev = SONGS[r * 5 - 1];
    return songCleared(save, lastPrev) && totalStars(save) >= B.REGION_STARS[r];
  }
  function songUnlocked(save, B, SONGS, idx) {
    const s = SONGS[idx];
    if (!regionUnlocked(save, B, SONGS, s.region)) return false;
    if (idx % 5 === 0) return true;
    return songCleared(save, SONGS[idx - 1]);
  }
  // Liên khúc của 1 vùng mở khi cả 5 bài của vùng đã qua ở mức Thường hoặc Khó
  function medleyUnlocked(save, SONGS, r) {
    for (let i = r * 5; i < r * 5 + 5; i++) {
      const b = save.best[SONGS[i].id] || {};
      if (!((b.thuong && b.thuong.cleared) || (b.kho && b.kho.cleared))) return false;
    }
    return true;
  }

  // Thống kê tổng hợp cho nhiệm vụ
  function summaryStats(save, B, SONGS, REGIONS) {
    const st = { ...save.stats };
    let clearsUnique = 0, clearsKho = 0;
    for (const s of SONGS) {
      const b = save.best[s.id] || {};
      if (Object.values(b).some(x => x.cleared)) clearsUnique++;
      if (b.kho && b.kho.cleared) clearsKho++;
    }
    st.clearsUnique = clearsUnique;
    st.clearsKho = clearsKho;
    st.stars = totalStars(save);
    let regions = 0;
    for (let r = 0; r < REGIONS.length; r++) if (regionUnlocked(save, B, SONGS, r)) regions = r + 1;
    st.regions = regions;
    const last = save.best[SONGS[SONGS.length - 1].id];
    st.lastKho = last && last.kho && last.kho.cleared ? 1 : 0;
    return st;
  }

  /**
   * Ghi kết quả 1 bài vào save. Trả về {coins, newRecord, firstClear, stars, starsGained}
   * practice = true → không ghi kỷ lục, không thưởng.
   */
  function recordResult(save, B, song, diff, res, opts = {}) {
    const st = save.stats;
    st.plays++;
    st.hits += res.hits;
    st.perfects += res.counts.perfect;
    st.holdsDone += res.holdsDone;
    st.maxCombo = Math.max(st.maxCombo, res.maxCombo);
    if (opts.practice) return { coins: 0, newRecord: false, firstClear: false, stars: 0, starsGained: 0 };
    if (res.fullCombo) st.fcCount++;
    if (res.allPerfect) st.apCount++;
    if (res.grade === 'S') st.sCount++;
    if (res.grade === 'A' || res.grade === 'S') st.aCount++;

    save.best[song.id] = save.best[song.id] || {};
    const prev = save.best[song.id][diff];
    const firstClear = res.cleared && !(prev && prev.cleared);
    const stars = starsOf(res);
    const prevStars = prev ? prev.stars || 0 : 0;
    const newRecord = !prev || res.score > prev.score;
    save.best[song.id][diff] = {
      score: Math.max(res.score, prev ? prev.score : 0),
      grade: bestGrade(prev ? prev.grade : null, res.grade),
      stars: Math.max(stars, prevStars),
      cleared: res.cleared || !!(prev && prev.cleared),
      fc: res.fullCombo || !!(prev && prev.fc),
      ap: res.allPerfect || !!(prev && prev.ap),
    };
    const coins = coinsFor(B, res, song.idx, diff, firstClear);
    save.coins += coins;
    st.coinsEarned += coins;
    return { coins, newRecord, firstClear, stars, starsGained: Math.max(0, stars - prevStars) };
  }

  const GRADE_ORDER = ['F', 'D', 'C', 'B', 'A', 'S'];
  function bestGrade(a, b) {
    if (!a) return b;
    return GRADE_ORDER.indexOf(a) >= GRADE_ORDER.indexOf(b) ? a : b;
  }

  return {
    createPlayer, press, release, update, score, result, gradeOf,
    starsOf, coinsFor, bestOf, songCleared, totalStars, regionUnlocked, songUnlocked,
    medleyUnlocked, summaryStats, recordResult,
  };
})();

if (typeof module !== 'undefined') module.exports = Logic;
