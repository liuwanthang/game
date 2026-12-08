/* =====================================================================
   save.js — Lưu tiến trình bằng localStorage (khoá riêng "tdnp_save_v1")
   ===================================================================== */
'use strict';

const Save = (() => {
  const KEY = 'tdnp_save_v1';

  function defaults() {
    return {
      v: 1,
      coins: 0,
      best: {},                // best[songId][diff] = {score, grade, stars, cleared, fc, ap}
      owned: { d_ngoclu: 1, n_dong: 1, f_song: 1, h_mo: 1, h_tat: 1 },
      equip: { drum: 'd_ngoclu', note: 'n_dong', fx: 'f_song', hit: 'h_mo' },
      settings: { speed: 5, offset: 0, music: 0.8, sfx: 0.5, keyHints: true, fx: true },
      stats: {
        plays: 0, hits: 0, perfects: 0, holdsDone: 0, maxCombo: 0,
        fcCount: 0, apCount: 0, sCount: 0, aCount: 0,
        duoPlays: 0, medleyWins: 0, itemsBought: 0, coinsEarned: 0,
      },
      claimed: {},             // nhiệm vụ đã nhận thưởng
      medley: {},              // medley[regionIdx] = {won, bestScore}
      last: { song: 0, diff: 'de', region: 0 },
      tutorialDone: false,
    };
  }

  // Gộp dữ liệu cũ vào mẫu mặc định (để thêm trường mới không làm hỏng save cũ)
  function merge(def, data) {
    if (!data || typeof data !== 'object') return def;
    for (const k of Object.keys(data)) {
      if (def[k] && typeof def[k] === 'object' && !Array.isArray(def[k]) && typeof data[k] === 'object' && data[k]) {
        def[k] = merge(def[k], data[k]);
      } else def[k] = data[k];
    }
    return def;
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return defaults();
      return merge(defaults(), JSON.parse(raw));
    } catch (e) {
      return defaults();
    }
  }

  function store(save) {
    try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* bộ nhớ đầy / chế độ riêng tư */ }
  }

  function reset() {
    try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ }
    return defaults();
  }

  return { load, store, reset, defaults, KEY };
})();

if (typeof module !== 'undefined') module.exports = Save;
