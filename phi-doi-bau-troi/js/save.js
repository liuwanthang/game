/* ==========================================================================
   save.js — LƯU TIẾN TRÌNH (localStorage, khoá "pdbt_save")
   Cũng xử lý: thưởng sau mỗi trận, mở khoá, thành tích, nhiệm vụ hằng ngày.
   ========================================================================== */
var PD = globalThis.PD;

PD.Save = (function () {
  const KEY = 'pdbt_save';
  let d = null;

  function defaults() {
    return {
      v: 1,
      coins: 0,
      stars: { n: {}, h: {} },            // sao từng màn: n = Thường, h = Anh Hùng
      planes: { chimse: 1 },               // máy bay đã có: id → cấp
      drones: {},                          // drone đã mở: id → cấp
      up: {},                              // nâng cấp chung: id → cấp
      sel: { plane: 'chimse', drones: [], skill: 'bao' },
      ach: {},                             // thành tích đã đạt
      stats: { kills: 0, bossKills: 0, coinsTotal: 0, clears: 0, skillUses: 0, endlessBest: 0, endlessScore: 0, plays: 0 },
      daily: null,
      settings: { sfx: true, music: true, vib: true, shake: true },
      seen: {},                            // đã xem hướng dẫn
    };
  }

  function load() {
    d = defaults();
    try {
      const raw = globalThis.localStorage && localStorage.getItem(KEY);
      if (raw) {
        const o = JSON.parse(raw);
        // gộp với mặc định để thêm trường mới khi cập nhật game
        for (const k in o) {
          if (d[k] && typeof d[k] === 'object' && !Array.isArray(d[k]) && o[k] && typeof o[k] === 'object') Object.assign(d[k], o[k]);
          else d[k] = o[k];
        }
      }
    } catch (e) { /* dữ liệu hỏng → dùng mặc định */ }
    return d;
  }
  function save() {
    try { globalThis.localStorage && localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) { }
  }
  function reset() { d = defaults(); save(); }

  /* ---------- truy vấn ---------- */
  const starsOf = (i, hero) => (d.stars[hero ? 'h' : 'n'][i] || 0);
  function totalStars(which) {
    let s = 0;
    for (const m of which ? [which] : ['n', 'h']) for (const k in d.stars[m]) s += d.stars[m][k];
    return s;
  }
  // màn cao nhất được chơi (0-based)
  function unlockedUpTo(hero) {
    const m = d.stars[hero ? 'h' : 'n'];
    let i = 0;
    while (i < PD.TOTAL_LEVELS - 1 && m[i]) i++;
    return i;
  }
  const isCleared = (i, hero) => starsOf(i, hero) > 0;
  const heroUnlocked = () => isCleared(PD.TOTAL_LEVELS - 1, false);
  const skillUnlocked = (s) => s.unlockLevel < 0 || isCleared(s.unlockLevel, false);
  const droneSlots = () => (d.up.khedrone ? 2 : 1);
  const ownedDrones = () => Object.keys(d.drones).length;

  function planeCost(P, lvl) { return Math.round(P.costBase * Math.pow(lvl, PD.CB.PLANE_COST_POW) / 10) * 10; }
  function upgradeCost(U) { const l = d.up[U.id] || 0; return l < U.cost.length ? U.cost[l] : null; }

  // Gói trang bị để tạo trận
  function loadout() {
    const P = PD.PLANES.find(p => p.id === d.sel.plane && d.planes[p.id]) || PD.PLANES[0];
    const drones = (d.sel.drones || []).filter(id => d.drones[id]).slice(0, droneSlots()).map(id => ({ id, lvl: d.drones[id] }));
    const S = PD.SKILLS.find(s => s.id === d.sel.skill);
    return { plane: P.id, planeLvl: d.planes[P.id], drones, skill: S && skillUnlocked(S) ? S.id : 'bao', up: Object.assign({}, d.up) };
  }

  /* ---------- nhiệm vụ hằng ngày ---------- */
  function today() { const t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }
  function daily() {
    const td = today();
    if (!d.daily || d.daily.date !== td) {
      let h = 0; for (const ch of td) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
      const rng = PD.rng(h), pool = PD.DAILY.slice(), list = [];
      while (list.length < 3 && pool.length) {
        const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
        const st = m.stat || m.id;
        if (list.some(x => (PD.DAILY.find(q => q.id === x.id).stat || x.id) === st)) continue; // không trùng loại
        list.push({ id: m.id, prog: 0, claimed: false });
      }
      d.daily = { date: td, list };
      save();
    }
    return d.daily;
  }
  function dailyAdd(stat, n) {
    for (const x of daily().list) {
      const M = PD.DAILY.find(q => q.id === x.id);
      if ((M.stat || M.id) === stat) x.prog = stat === 'endless' ? Math.max(x.prog, n) : x.prog + n;
    }
  }
  function claimDaily(id) {
    const x = daily().list.find(q => q.id === id);
    const M = PD.DAILY.find(q => q.id === id);
    if (!x || x.claimed || x.prog < M.n) return 0;
    x.claimed = true; d.coins += M.reward; save();
    return M.reward;
  }

  /* ---------- thành tích ---------- */
  function checkAch(res) {
    const got = [], st = d.stats;
    const has = id => !!d.ach[id];
    const test = {
      win1: () => st.clears >= 1,
      kill100: () => st.kills >= 100, kill1000: () => st.kills >= 1000, kill5000: () => st.kills >= 5000,
      mini1: () => isCleared(2, false),
      boss1: () => isCleared(5, false),
      boss5: () => isCleared(29, false),
      star30: () => totalStars() >= 30, star60: () => totalStars() >= 60,
      star90: () => totalStars('n') >= 90, star150: () => totalStars() >= 150,
      nohit: () => res && res.win && res.mode === 'campaign' && res.hits === 0,
      p5: () => res && res.maxPower >= 5,
      plane3: () => Object.keys(d.planes).length >= 3, plane6: () => Object.keys(d.planes).length >= 6,
      drone4: () => ownedDrones() >= 4,
      lvl10: () => Object.values(d.planes).some(l => l >= 10),
      skill30: () => st.skillUses >= 30,
      endless3: () => st.endlessBest >= 180, endless8: () => st.endlessBest >= 480,
      hero1: () => totalStars('h') > 0, heroall: () => isCleared(29, true),
    };
    for (const A of PD.ACHIEVEMENTS) {
      if (!has(A.id) && test[A.id] && test[A.id]()) { d.ach[A.id] = true; d.coins += A.reward; got.push(A); }
    }
    return got;
  }

  /* ---------- áp dụng kết quả 1 trận ----------
     Trả về tóm tắt để hiện màn hình kết quả */
  function applyRun(res) {
    const CB = PD.CB, out = { coins: res.coins, bonus: 0, newStars: 0, prevStars: 0, unlocks: [], ach: [] };
    d.coins += res.coins;
    d.stats.kills += res.kills;
    d.stats.skillUses += res.skillUses;
    d.stats.plays++;
    if (res.bossKill) d.stats.bossKills++;
    dailyAdd('kill', res.kills); dailyAdd('coin', res.coins); dailyAdd('skill', res.skillUses);
    if (res.bossKill) dailyAdd('boss', 1);

    if (res.mode === 'campaign' && res.win) {
      const i = res.level, key = res.hero ? 'h' : 'n';
      const wasHero = heroUnlocked();
      out.prevStars = d.stars[key][i] || 0;
      out.newStars = Math.max(0, res.stars - out.prevStars);
      const first = out.prevStars === 0;
      d.stars[key][i] = Math.max(out.prevStars, res.stars);
      out.bonus = Math.round((CB.CLEAR_COINS + CB.CLEAR_COINS_STEP * i) * (res.hero ? CB.HERO_COIN_MULT : 1)) + out.newStars * CB.NEW_STAR_COINS;
      d.coins += out.bonus;
      d.stats.clears++;
      dailyAdd('clear', 1);
      if (res.stars >= 3) dailyAdd('star3', 1);
      if (first && !res.hero) {
        for (const D of PD.DRONES) if (D.unlockLevel === i && !d.drones[D.id]) {
          d.drones[D.id] = 1; out.unlocks.push(D.icon + ' Mở khoá ' + D.name + '!');
          if (d.sel.drones.length < droneSlots()) d.sel.drones.push(D.id);
        }
        for (const S of PD.SKILLS) if (S.unlockLevel === i) out.unlocks.push(S.icon + ' Mở khoá kỹ năng ' + S.name + '!');
        if (i % PD.LEVELS_PER_REGION === PD.LEVELS_PER_REGION - 1 && i < PD.TOTAL_LEVELS - 1)
          out.unlocks.push('🗺️ Mở vùng đất mới: ' + PD.REGIONS[Math.floor(i / PD.LEVELS_PER_REGION) + 1].name + '!');
        if (!wasHero && heroUnlocked()) out.unlocks.push('🏆 Mở chế độ ANH HÙNG! Tất cả màn khó hơn, nhiều xu hơn.');
      }
      for (const P of PD.PLANES) if (!d.planes[P.id] && P.unlock.stars > totalStars() - out.newStars && P.unlock.stars <= totalStars())
        out.unlocks.push('✈️ Đủ sao để mua ' + P.name + ' ở Nhà Chứa!');
    }
    if (res.mode === 'endless') {
      if (res.time > d.stats.endlessBest) { d.stats.endlessBest = res.time; out.record = true; }
      d.stats.endlessScore = Math.max(d.stats.endlessScore, res.score);
      dailyAdd('endless', Math.floor(res.time));
    }
    d.stats.coinsTotal += res.coins + out.bonus;
    out.ach = checkAch(res);
    save();
    return out;
  }

  /* ---------- mua bán ---------- */
  function spend(n) { if (d.coins < n) return false; d.coins -= n; save(); return true; }
  function buyPlane(P) {
    if (d.planes[P.id] || totalStars() < P.unlock.stars || !spend(P.unlock.coins)) return false;
    d.planes[P.id] = 1; d.sel.plane = P.id; checkAch(); save(); return true;
  }
  function upPlane(P) {
    const l = d.planes[P.id];
    if (!l || l >= PD.PLANE_MAX_LVL || !spend(planeCost(P, l))) return false;
    d.planes[P.id] = l + 1; checkAch(); save(); return true;
  }
  function upDrone(D) {
    const l = d.drones[D.id];
    if (!l || l >= PD.DRONE_MAX_LVL || !spend(PD.DRONE_COST[l])) return false;
    d.drones[D.id] = l + 1; save(); return true;
  }
  function buyUpgrade(U) {
    const c = upgradeCost(U);
    if (c === null) return false;
    if (U.need === 'drone2' && ownedDrones() < 2) return false;
    if (!spend(c)) return false;
    d.up[U.id] = (d.up[U.id] || 0) + 1; save(); return true;
  }

  return {
    load, save, reset, get d() { return d; },
    starsOf, totalStars, unlockedUpTo, isCleared, heroUnlocked, skillUnlocked, droneSlots, ownedDrones,
    planeCost, upgradeCost, loadout, daily, claimDaily, applyRun, checkAch,
    buyPlane, upPlane, upDrone, buyUpgrade,
  };
})();
