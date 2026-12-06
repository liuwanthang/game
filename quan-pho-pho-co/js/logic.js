/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — logic.js
 * Toàn bộ luật chơi: tạo ca, khách đến/đi, nấu, thêm topping, phục vụ,
 * tính tiền, sao, mua nâng cấp, nhiệm vụ, gợi ý (cũng là "bot" để test).
 * Không đụng DOM/canvas → chạy được trong Node.
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const B = QP.BALANCE;

  /* ---------------- Tiện ích ---------------- */
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  QP.lerp = lerp;
  QP.clamp = clamp;

  // Bộ sinh số ngẫu nhiên có hạt giống (để test lặp lại được)
  function makeRng(seed) {
    let s = seed >>> 0 || 1;
    return function () {
      s += 0x6d2b79f5;
      let t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  QP.makeRng = makeRng;

  // Khoá của một món = nền + các topping đã sắp xếp. VD "pho|bo,hanh"
  const keyOf = (base, tops) => base + '|' + tops.slice().sort().join(',');
  QP.DISH_BY_KEY = {};
  for (const id in QP.DISHES) {
    const d = QP.DISHES[id];
    QP.DISH_BY_KEY[keyOf(d.base, d.tops)] = id;
  }
  QP.keyOf = keyOf;

  /* ---------------- Dữ liệu lưu mặc định ---------------- */
  QP.newSave = function () {
    return {
      v: 1,
      coins: 0,
      stars: {},          // "quán-ca" → số sao tốt nhất (0..3)
      best: {},           // "quán-ca" → tiền cao nhất
      upg: {},            // id nâng cấp → true
      deco: {},           // id trang trí → true
      helpers: {},        // id phụ bếp → true
      endless: {},        // quán → số khách phục vụ cao nhất
      claimed: {},        // id nhiệm vụ đã nhận thưởng
      stats: { served: 0, earned: 0, maxCombo: 0, perfect: 0, critic: 0, pho: 0, banhmi: 0, che: 0, suon: 0, endlessBest: 0 },
      settings: { sound: true, music: true, hints: true },
      seen: {},           // món đã giới thiệu
      tutorialDone: false,
    };
  };

  /* ---------------- Tiến trình: sao, mở quán ---------------- */
  QP.totalStars = function (save) {
    let n = 0;
    for (const k in save.stars) n += save.stars[k];
    return n;
  };
  QP.starsInLoc = function (save, loc) {
    let n = 0;
    for (let i = 0; i < B.SHIFTS_PER_LOC; i++) n += save.stars[loc + '-' + i] || 0;
    return n;
  };
  QP.isLocUnlocked = function (save, loc) {
    if (loc === 0) return true;
    const prevDone = (save.stars[(loc - 1) + '-' + (B.SHIFTS_PER_LOC - 1)] || 0) > 0;
    return prevDone && QP.totalStars(save) >= B.STAR_GATE[loc];
  };
  QP.isShiftUnlocked = function (save, loc, idx) {
    if (!QP.isLocUnlocked(save, loc)) return false;
    if (idx === 0) return true;
    return (save.stars[loc + '-' + (idx - 1)] || 0) > 0;
  };
  QP.unlockedLocs = function (save) {
    let n = 0;
    for (let l = 0; l < QP.LOCATIONS.length; l++) if (QP.isLocUnlocked(save, l)) n++;
    return n;
  };
  QP.isEndlessUnlocked = (save, loc) => (save.stars[loc + '-' + (B.SHIFTS_PER_LOC - 1)] || 0) > 0;

  /* Món đang có ở ca idx của quán loc */
  QP.menuAt = function (loc, idx) {
    return QP.LOCATIONS[loc].menu.filter((m) => m[1] <= idx).map((m) => m[0]);
  };
  /* Món mới giới thiệu đúng ở ca này */
  QP.newDishesAt = function (loc, idx) {
    return QP.LOCATIONS[loc].menu.filter((m) => m[1] === idx).map((m) => m[0]);
  };

  /* Hệ số trang trí của quán */
  QP.decoBonus = function (save, loc) {
    let pat = 0, tip = 0;
    for (const d of QP.DECOS) if (d.loc === loc && save.deco[d.id]) { pat += d.pat; tip += d.tip; }
    return { pat, tip };
  };

  /* ---------------- Thông số một ca ---------------- */
  function paramsFromD(d, loc, menu, g) {
    const easy = g >= 0 && g < B.EASY_SHIFTS;
    let itemsMax = 1;
    for (const [th, n] of B.ITEMS_MAX_AT) if (d >= th) itemsMax = n;
    if (g >= 0 && g < 2) itemsMax = 1;
    const gap = [lerp(B.SPAWN_GAP_EASY[0], B.SPAWN_GAP_HARD[0], d), lerp(B.SPAWN_GAP_EASY[1], B.SPAWN_GAP_HARD[1], d)];
    return {
      d, easy, itemsMax, gap,
      patience: lerp(B.PATIENCE[0], B.PATIENCE[1], d),
      duration: Math.round(lerp(B.SHIFT_TIME[0], B.SHIFT_TIME[1], d)),
      seats: QP.LOCATIONS[loc].seats,
      menu,
    };
  }

  QP.shiftParams = function (loc, idx) {
    const g = loc * B.SHIFTS_PER_LOC + idx;
    const d = QP.difficulty(g);
    const menu = QP.menuAt(loc, idx);
    const P = paramsFromD(d, loc, menu, g);
    P.g = g;
    P.boss = idx === B.SHIFTS_PER_LOC - 1;
    return P;
  };

  /* Mục tiêu tiền (1★, 2★, 3★) của một ca.
   * Cách tính: cho một "người chơi giỏi" ảo (bot, phản xạ B.CAL_REACTION giây,
   * chưa nâng cấp gì) chơi thử ca đó vài lần với hạt giống cố định,
   * lấy số tiền trung bình E rồi nhân với tỉ lệ sao. Nhờ vậy khi chỉnh bất kỳ
   * hằng số cân bằng nào, mục tiêu tự khớp theo. Kết quả được nhớ lại (cache).
   */
  const targetCache = {};
  QP.shiftTargets = function (loc, idx) {
    const k = loc + '-' + idx;
    if (targetCache[k]) return targetCache[k];
    const save = QP.newSave();
    save.tutorialDone = true;
    let sum = 0;
    for (let r = 0; r < B.CAL_RUNS; r++) {
      const S = QP.createShift(save, loc, idx, 'shift', 1000 + r * 7919 + idx * 31 + loc * 977, true);
      QP.botPlay(S, B.CAL_REACTION);
      sum += S.coins;
    }
    const E = sum / B.CAL_RUNS;
    const g = loc * B.SHIFTS_PER_LOC + idx;
    const ratio = g < B.EASY_SHIFTS ? B.STAR_RATIO_EASY : B.STAR_RATIO;
    return (targetCache[k] = ratio.map((r) => Math.max(20, Math.round((E * r) / 5) * 5)));
  };

  /* Bot tự chơi hết ca (dùng để tính mục tiêu và để test) */
  QP.botPlay = function (S, reaction, dt) {
    dt = dt || 1 / 20;
    let cd = 0, steps = 0;
    while (!S.done && steps < 20 * 1500) {
      QP.update(S, dt);
      S.events.length = 0;
      cd -= dt;
      if (cd <= 0) {
        const a = QP.hint(S);
        if (a) QP.act(S, a);
        cd = reaction * (0.7 + 0.6 * S.rnd());
      }
      steps++;
    }
    return S;
    return P;
  };

  /* ---------------- Tạo ca chơi ---------------- */
  // mode: 'shift' (ca thường) | 'endless' (vô tận)
  QP.createShift = function (save, loc, idx, mode, seed, noTargets) {
    mode = mode || 'shift';
    const L = QP.LOCATIONS[loc];
    let P;
    if (mode === 'endless') {
      P = paramsFromD(0.25, loc, QP.menuAt(loc, B.SHIFTS_PER_LOC - 1), -1);
      P.duration = Infinity;
      P.targets = [0, 0, 0];
    } else {
      P = QP.shiftParams(loc, idx);
      P.targets = noTargets ? [0, 0, 0] : QP.shiftTargets(loc, idx);
    }
    const deco = QP.decoBonus(save, loc);
    const S = {
      loc, idx, mode, P,
      rnd: makeRng(seed || (Date.now() & 0xffffff)),
      t: 0, coins: 0, served: 0, lost: 0, combo: 0, maxCombo: 0, lastPayT: -99,
      itemsServed: 0, critic: 0, dishCount: {},
      patMul: 1 + deco.pat, tipMul: 1 + deco.tip,
      customers: [], seats: new Array(P.seats).fill(null),
      spawnT: 1.2, nextId: 1, events: [], done: false,
      trashMode: 0, lastAction: 0,
      helpers: {},
      helperT: { ti: 0, mai: 0 },
      // Ca đầu tiên của game: khách kiên nhẫn vô hạn cho tới khi phục vụ xong 2 khách
      tutorial: mode === 'shift' && loc === 0 && idx === 0 && !save.tutorialDone,
    };
    for (const h of QP.HELPERS) if (save.helpers[h.id]) S.helpers[h.id] = true;

    // Trạm nấu
    const needTops = {};
    for (const id of QP.menuAt(loc, B.SHIFTS_PER_LOC - 1)) {
      const d = QP.DISHES[id];
      for (const t of d.tops) (needTops[d.base] = needTops[d.base] || new Set()).add(t);
    }
    S.stations = L.stations.map((sid) => {
      const def = QP.STATIONS[sid];
      let cook = def.cook;
      if (save.upg[sid + '_fast2']) cook *= B.FAST2;
      else if (save.upg[sid + '_fast1']) cook *= B.FAST1;
      let burn = def.burn;
      if (burn && save.upg[sid + '_warm']) burn *= B.WARM_MULT;
      if (burn && S.helpers.ba) burn *= B.HELPER_BA_MULT;
      const n = save.upg[sid + '_slot'] ? 3 : B.START_SLOTS;
      return {
        id: sid, def, cook, burn,
        tops: def.tops.filter((t) => needTops[sid] && needTops[sid].has(t)),
        slots: Array.from({ length: n }, () => ({ st: 'empty', t: 0, tops: [], pop: 0 })),
        anim: 0,
      };
    });
    S.sources = L.sources.slice();
    return S;
  };

  /* ---------------- Khách ---------------- */
  function pickType(S) {
    const list = [];
    let tot = 0;
    for (const k in QP.CUSTOMERS) {
      const c = QP.CUSTOMERS[k];
      const [fl, fi] = c.from;
      const ok = S.mode === 'endless' ? S.loc >= fl : S.loc > fl || (S.loc === fl && S.idx >= fi);
      if (!ok) continue;
      let w = c.w;
      if (k === 'critic' && S.P.boss) w *= 3;
      list.push([k, w]);
      tot += w;
    }
    let r = S.rnd() * tot;
    for (const [k, w] of list) if ((r -= w) <= 0) return k;
    return 'normal';
  }

  function makeOrder(S, type) {
    const T = QP.CUSTOMERS[type];
    const menu = S.P.menu;
    let n;
    if (T.items >= 9) n = Math.min(3, Math.max(2, S.P.itemsMax));
    else {
      n = 1 + Math.floor(S.rnd() * S.P.itemsMax);
      if (S.P.boss && S.rnd() < 0.3) n++;
      n = clamp(n + (T.items > 0 && S.rnd() < 0.5 ? T.items : T.items < 0 ? T.items : 0), 1, Math.max(1, S.P.itemsMax));
    }
    // Món mới của ca này xuất hiện nhiều hơn để bé làm quen
    const fresh = S.mode === 'shift' ? QP.newDishesAt(S.loc, S.idx) : [];
    const weights = menu.map((id) => (fresh.includes(id) ? 3 : 1));
    const tot = weights.reduce((a, b) => a + b, 0);
    const order = [];
    let drinks = 0;
    for (let i = 0; i < n; i++) {
      let id;
      for (let tries = 0; tries < 6; tries++) {
        let r = S.rnd() * tot;
        for (let j = 0; j < menu.length; j++) if ((r -= weights[j]) <= 0) { id = menu[j]; break; }
        id = id || menu[0];
        // tránh gọi 2 đồ "có sẵn" trong cùng một lần cho đỡ nhàm
        if (QP.SOURCES[QP.DISHES[id].base] && drinks > 0 && tries < 5) { id = null; continue; }
        break;
      }
      if (QP.SOURCES[QP.DISHES[id].base]) drinks++;
      order.push({ dish: id, done: false });
    }
    // Sắp món theo thứ tự cố định cho dễ nhìn
    order.sort((a, b) => menu.indexOf(a.dish) - menu.indexOf(b.dish));
    return order;
  }

  function spawnCustomer(S) {
    const free = [];
    S.seats.forEach((c, i) => { if (!c) free.push(i); });
    if (!free.length) return false;
    const seat = free[Math.floor(S.rnd() * free.length)];
    const type = S.tutorial && S.served < 2 ? 'normal' : pickType(S);
    const T = QP.CUSTOMERS[type];
    let pat = S.P.patience;
    if (S.mode === 'endless') pat = lerp(B.PATIENCE[0] * 0.8, B.PATIENCE[1], S.P.d) * (S.P.overPat || 1);
    const order = makeOrder(S, type);
    // Gọi nhiều món thì được chờ lâu hơn chút
    const pmax = pat * T.pat * S.patMul * (1 + 0.28 * (order.length - 1));
    const c = {
      id: S.nextId++, type, seat, order,
      pat: pmax, patMax: pmax,
      st: 'in', walk: 0, walkTime: B.WALK_TIME / T.speed,
      mood: 'ok', moodT: 0, hop: 0, seed: S.rnd() * 1000,
    };
    S.seats[seat] = c;
    S.customers.push(c);
    S.events.push({ type: 'spawn', c });
    return true;
  }

  function customerLeave(S, c, angry) {
    c.st = 'out';
    c.walk = 0;
    c.mood = angry ? 'angry' : 'happy';
    if (S.seats[c.seat] === c) S.seats[c.seat] = null;
  }

  /* ---------------- Cập nhật mỗi khung hình ---------------- */
  QP.update = function (S, dt) {
    if (S.done) return;
    S.t += dt;
    S.lastAction += dt;
    if (S.trashMode > 0) S.trashMode = Math.max(0, S.trashMode - dt);

    // Vô tận: độ khó tăng dần theo thời gian
    if (S.mode === 'endless') {
      const d = clamp(0.25 + (0.75 * S.t) / B.ENDLESS_RAMP, 0, 1);
      const np = paramsFromD(d, S.loc, S.P.menu, -1);
      // quá mốc độ khó tối đa: khách tiếp tục đến dồn dập hơn
      const over = Math.max(B.ENDLESS_MIN_GAP, 1 - Math.max(0, S.t - B.ENDLESS_RAMP) / B.ENDLESS_OVERDRIVE);
      S.P.d = d; S.P.gap = np.gap.map((g) => g * over); S.P.itemsMax = np.itemsMax; S.P.overPat = over;
    }

    // Trạm nấu
    for (let si = 0; si < S.stations.length; si++) {
      const st = S.stations[si];
      st.anim = Math.max(0, st.anim - dt);
      st.slots.forEach((sl, i) => {
        sl.pop = Math.max(0, sl.pop - dt);
        if (sl.st === 'cook') {
          sl.t += dt;
          if (sl.t >= st.cook) { sl.st = 'ready'; sl.t = 0; sl.pop = 0.35; S.events.push({ type: 'ready', s: si, i }); }
        } else if (sl.st === 'ready' && st.burn) {
          sl.t += dt;
          if (sl.t >= st.burn) { sl.st = 'burnt'; sl.t = 0; S.events.push({ type: 'burnt', s: si, i }); }
        } else if (sl.st === 'burnt') {
          sl.t += dt;
          if (S.helpers.cun && sl.t >= B.HELPER_CUN_DELAY) {
            sl.st = 'empty'; sl.tops = []; sl.t = 0;
            S.events.push({ type: 'trash', s: si, i, helper: 'cun' });
          }
        }
      });
    }

    // Khách
    for (let k = S.customers.length - 1; k >= 0; k--) {
      const c = S.customers[k];
      c.moodT = Math.max(0, c.moodT - dt);
      c.hop = Math.max(0, c.hop - dt);
      if (c.st === 'in') {
        c.walk += dt / c.walkTime;
        if (c.walk >= 1) { c.walk = 1; c.st = 'wait'; S.events.push({ type: 'arrive', c }); }
      } else if (c.st === 'wait') {
        const freeze = S.tutorial && S.served < 2;
        if (!freeze) c.pat -= dt;
        if (c.pat <= 0) {
          c.pat = 0;
          customerLeave(S, c, true);
          S.lost++;
          S.combo = 0;
          S.events.push({ type: 'angry', c });
        }
      } else if (c.st === 'pay') {
        c.walk += dt / 0.9; // đứng vui vẻ một chút rồi mới đi
        if (c.walk >= 1) customerLeave(S, c, false);
      } else if (c.st === 'out') {
        c.walk += dt / (c.walkTime * 0.9);
        if (c.walk >= 1) S.customers.splice(k, 1);
      }
    }

    // Khách mới
    const open = S.mode === 'endless' ? S.lost < B.ENDLESS_LIVES : S.t < S.P.duration - 3;
    if (open) {
      S.spawnT -= dt;
      if (S.tutorial && S.served < 2 && S.customers.some((c) => c.st !== 'out')) S.spawnT = Math.max(S.spawnT, 0.5);
      if (S.spawnT <= 0) {
        if (spawnCustomer(S)) S.spawnT = lerp(S.P.gap[0], S.P.gap[1], S.rnd());
        else S.spawnT = 0.5;
      }
    }

    // Phụ bếp tự động
    if (S.helpers.ti) {
      S.helperT.ti += dt;
      if (S.helperT.ti >= B.HELPER_TI_TICK) {
        S.helperT.ti = 0;
        const need = demandPlan(S);
        for (const a of need.cook) {
          if (QP.act(S, a, true).ok) { S.events.push({ type: 'helper', id: 'ti', s: a.s }); break; }
        }
      }
    }
    if (S.helpers.mai) {
      S.helperT.mai += dt;
      if (S.helperT.mai >= B.HELPER_MAI_TICK) {
        S.helperT.mai = 0;
        for (const src of S.sources) {
          if (findCustomerFor(S, src + '|') && QP.act(S, { k: 'src', id: src }, true).ok) {
            S.events.push({ type: 'helper', id: 'mai' });
            break;
          }
        }
      }
    }

    // Kết thúc ca
    if (S.mode === 'endless') {
      if (S.lost >= B.ENDLESS_LIVES && S.customers.every((c) => c.st === 'out')) S.done = true;
    } else if (S.t >= S.P.duration && S.customers.length === 0) {
      S.done = true;
    }
  };

  /* ---------------- Tìm khách cần món có khoá key ---------------- */
  function findCustomerFor(S, key) {
    const dish = QP.DISH_BY_KEY[key];
    if (!dish) return null;
    let best = null, bestFrac = 2;
    for (const c of S.customers) {
      if (c.st !== 'wait') continue;
      const it = c.order.find((o) => !o.done && o.dish === dish);
      if (!it) continue;
      const f = c.pat / c.patMax; // ưu tiên khách sắp hết kiên nhẫn
      if (f < bestFrac) { bestFrac = f; best = c; }
    }
    return best;
  }
  QP.findCustomerFor = findCustomerFor;

  function deliver(S, c, dish, from) {
    const it = c.order.find((o) => !o.done && o.dish === dish);
    it.done = true;
    S.itemsServed++;
    S.dishCount[dish] = (S.dishCount[dish] || 0) + 1;
    c.pat = Math.min(c.patMax, c.pat + c.patMax * B.PATIENCE_REFILL);
    c.hop = 0.4;
    c.mood = 'yum'; c.moodT = 0.8;
    S.events.push({ type: 'serve', c, dish, from });
    if (c.order.every((o) => o.done)) {
      // Thanh toán
      let bill = 0;
      for (const o of c.order) bill += QP.DISHES[o.dish].price;
      const T = QP.CUSTOMERS[c.type];
      const frac = c.pat / c.patMax;
      const tip = Math.round(bill * B.TIP_RATE * frac * T.tip * S.tipMul);
      if (S.t - S.lastPayT <= B.COMBO_WINDOW) S.combo++;
      else S.combo = 1;
      S.lastPayT = S.t;
      S.maxCombo = Math.max(S.maxCombo, S.combo);
      const comboBonus = S.combo >= 2 ? B.COMBO_BONUS * S.combo * (S.loc + 1) : 0;
      const total = bill + tip + comboBonus;
      S.coins += total;
      S.served++;
      if (c.type === 'critic') S.critic++;
      c.st = 'pay'; c.walk = 0; c.mood = 'happy';
      S.events.push({ type: 'pay', c, bill, tip, combo: S.combo, comboBonus, total, hearts: Math.ceil(frac * 5) });
    }
  }

  /* ---------------- Hành động của người chơi ----------------
   * a = {k:'cook', s} | {k:'top', s, top} | {k:'slot', s, i} | {k:'src', id} | {k:'trash'}
   * Trả về {ok, why}. helper=true khi phụ bếp làm (không tính là người chơi thao tác)
   */
  QP.act = function (S, a, helper) {
    if (S.done) return { ok: false };
    if (!helper) S.lastAction = 0;
    if (a.k === 'trash') {
      S.trashMode = S.trashMode > 0 ? 0 : 3.5;
      return { ok: true };
    }
    if (a.k === 'cook') {
      const st = S.stations[a.s];
      const i = st.slots.findIndex((sl) => sl.st === 'empty');
      if (i < 0) { S.events.push({ type: 'nope', s: a.s }); return { ok: false, why: 'full' }; }
      const sl = st.slots[i];
      sl.st = 'cook'; sl.t = 0; sl.tops = []; sl.pop = 0.3;
      st.anim = 0.4;
      S.events.push({ type: 'cook', s: a.s, i });
      return { ok: true, i };
    }
    if (a.k === 'top') {
      const st = S.stations[a.s];
      const i = pickToppingTarget(S, a.s, a.top);
      if (i < 0) { S.events.push({ type: 'nope', s: a.s, top: a.top }); return { ok: false, why: 'notarget' }; }
      const sl = st.slots[i];
      sl.tops.push(a.top);
      sl.pop = 0.3;
      S.events.push({ type: 'top', s: a.s, i, top: a.top });
      return { ok: true, i };
    }
    if (a.k === 'slot') {
      const st = S.stations[a.s];
      const sl = st.slots[a.i];
      if (!sl || sl.st === 'empty') return { ok: false };
      if (sl.st === 'burnt' || (S.trashMode > 0 && sl.st === 'ready')) {
        sl.st = 'empty'; sl.tops = []; sl.t = 0;
        S.trashMode = 0;
        S.events.push({ type: 'trash', s: a.s, i: a.i });
        return { ok: true };
      }
      if (sl.st !== 'ready') { S.events.push({ type: 'nope', s: a.s, i: a.i }); return { ok: false, why: 'cooking' }; }
      const key = keyOf(st.id, sl.tops);
      const c = findCustomerFor(S, key);
      if (!c) { S.events.push({ type: 'nope', s: a.s, i: a.i }); return { ok: false, why: 'nobody' }; }
      const dish = QP.DISH_BY_KEY[key];
      sl.st = 'empty'; sl.tops = []; sl.t = 0;
      deliver(S, c, dish, { s: a.s, i: a.i });
      return { ok: true };
    }
    if (a.k === 'src') {
      const c = findCustomerFor(S, a.id + '|');
      if (!c) { S.events.push({ type: 'nope', src: a.id }); return { ok: false, why: 'nobody' }; }
      deliver(S, c, QP.DISH_BY_KEY[a.id + '|'], { src: a.id });
      return { ok: true };
    }
    return { ok: false };
  };

  /* Topping hợp lệ nếu (topping cũ + mới) nằm trong công thức của một món trên menu */
  function validTops(S, base, tops) {
    for (const id of S.P.menu) {
      const d = QP.DISHES[id];
      if (d.base !== base) continue;
      if (tops.every((t) => d.tops.includes(t))) return true;
    }
    return false;
  }

  /* Các món khách đang chờ (chưa mang) */
  function pendingNeeds(S) {
    const needs = [];
    for (const c of S.customers) {
      if (c.st !== 'wait' && c.st !== 'in') continue;
      for (const o of c.order) if (!o.done) needs.push({ dish: o.dish, c, frac: c.st === 'in' ? 1 : c.pat / c.patMax });
    }
    needs.sort((a, b) => a.frac - b.frac);
    return needs;
  }

  /* Chọn bát/đĩa để thêm topping: ưu tiên phần đang hướng tới món khách cần */
  function pickToppingTarget(S, si, top) {
    const st = S.stations[si];
    const needs = pendingNeeds(S).filter((n) => QP.DISHES[n.dish].base === st.id);
    let best = -1, bestScore = -1;
    st.slots.forEach((sl, i) => {
      if (sl.st !== 'ready' || sl.tops.includes(top)) return;
      const nt = sl.tops.concat(top);
      if (!validTops(S, st.id, nt)) return;
      let score = 1 + sl.tops.length;
      if (needs.some((n) => nt.every((t) => QP.DISHES[n.dish].tops.includes(t)))) score += 10;
      if (score > bestScore) { bestScore = score; best = i; }
    });
    return best;
  }

  /* ---------------- Kế hoạch theo nhu cầu (dùng cho gợi ý, bot, phụ bếp Tí) ----------------
   * Ghép các món khách cần với những gì đang nấu/đã chín, trả về danh sách việc nên làm.
   */
  function demandPlan(S) {
    const plan = { serve: [], src: [], top: [], cook: [], trash: [] };
    const needs = pendingNeeds(S);
    const used = new Set();
    // 1) Đồ cháy cần dọn
    S.stations.forEach((st, si) => st.slots.forEach((sl, i) => { if (sl.st === 'burnt') plan.trash.push({ k: 'slot', s: si, i }); }));
    const waitingNeeds = needs.filter((n) => n.c.st === 'wait');
    // 2) Món đã hoàn chỉnh có người chờ
    for (const n of waitingNeeds) {
      const d = QP.DISHES[n.dish];
      if (QP.SOURCES[d.base]) { if (!plan.src.some((a) => a.id === d.base)) plan.src.push({ k: 'src', id: d.base }); continue; }
      const si = S.stations.findIndex((s) => s.id === d.base);
      if (si < 0) continue;
      const st = S.stations[si];
      const key = keyOf(d.base, d.tops);
      const i = st.slots.findIndex((sl, j) => !used.has(si + ':' + j) && sl.st === 'ready' && keyOf(st.id, sl.tops) === key);
      if (i >= 0) { used.add(si + ':' + i); plan.serve.push({ k: 'slot', s: si, i, n }); n.ok = true; }
    }
    // 3) Món còn thiếu topping, hoặc chưa nấu
    for (const n of needs) {
      if (n.ok) continue;
      const d = QP.DISHES[n.dish];
      if (QP.SOURCES[d.base]) continue;
      const si = S.stations.findIndex((s) => s.id === d.base);
      if (si < 0) continue;
      const st = S.stations[si];
      // phần đã chín, topping là tập con của món cần
      let i = st.slots.findIndex((sl, j) => !used.has(si + ':' + j) && sl.st === 'ready' && sl.tops.every((t) => d.tops.includes(t)) && sl.tops.length < d.tops.length);
      if (i >= 0) {
        used.add(si + ':' + i);
        const nextTop = d.tops.find((t) => !st.slots[i].tops.includes(t));
        plan.top.push({ k: 'top', s: si, top: nextTop, n });
        continue;
      }
      // phần đang nấu
      i = st.slots.findIndex((sl, j) => !used.has(si + ':' + j) && sl.st === 'cook');
      if (i >= 0) { used.add(si + ':' + i); continue; }
      if (st.slots.some((sl) => sl.st === 'empty')) {
        const cnt = plan.cook.filter((a) => a.s === si).length;
        const empty = st.slots.filter((sl) => sl.st === 'empty').length;
        if (cnt < empty) plan.cook.push({ k: 'cook', s: si, n });
      }
    }
    return plan;
  }
  QP.demandPlan = demandPlan;

  /* Gợi ý một việc nên làm tiếp theo (bàn tay chỉ dẫn + bot test) */
  QP.hint = function (S) {
    const p = demandPlan(S);
    return p.trash[0] || p.serve[0] || p.top[0] || p.src[0] || p.cook[0] || null;
  };

  /* ---------------- Kết quả ca ---------------- */
  QP.starsFor = function (S) {
    if (S.mode === 'endless') return 0;
    let s = 0;
    S.P.targets.forEach((t, i) => { if (S.coins >= t) s = i + 1; });
    return s;
  };

  /* Ghi kết quả vào save, trả về thông tin để hiện màn tổng kết */
  QP.finishShift = function (save, S) {
    const res = { coins: S.coins, stars: 0, served: S.served, lost: S.lost, maxCombo: S.maxCombo, newBest: false, firstClear: false };
    const st = save.stats;
    st.served += S.served;
    st.maxCombo = Math.max(st.maxCombo, S.maxCombo);
    st.critic += S.critic;
    for (const dish in S.dishCount) {
      const base = QP.DISHES[dish].base;
      if (base in st) st[base] += S.dishCount[dish];
    }
    if (S.mode === 'endless') {
      const earn = Math.min(B.ENDLESS_MAX_EARN, Math.round(S.coins * B.ENDLESS_COIN_RATE));
      res.earn = earn;
      save.coins += earn;
      st.earned += earn;
      const prev = save.endless[S.loc] || 0;
      if (S.served > prev) { save.endless[S.loc] = S.served; res.newBest = true; }
      st.endlessBest = Math.max(st.endlessBest, S.served);
      return res;
    }
    const stars = QP.starsFor(S);
    res.stars = stars;
    const k = S.loc + '-' + S.idx;
    const prevStars = save.stars[k] || 0;
    res.firstClear = stars > 0 && prevStars === 0;
    if (stars > prevStars) save.stars[k] = stars;
    if (S.coins > (save.best[k] || 0)) { save.best[k] = S.coins; res.newBest = true; }
    // Thua vẫn nhận tiền đã kiếm để bé không nản (nhưng không mở ca mới)
    res.earn = S.coins;
    save.coins += S.coins;
    st.earned += S.coins;
    if (stars > 0 && S.lost === 0 && S.served > 0) st.perfect++;
    if (S.tutorial && stars > 0) save.tutorialDone = true;
    return res;
  };

  /* ---------------- Cửa hàng ---------------- */
  QP.upgradeState = function (save, u) {
    if (save.upg[u.id]) return 'owned';
    if (u.need && !save.upg[u.need]) return 'locked';
    // trạm phải xuất hiện ở một quán đã mở
    const locOk = QP.LOCATIONS.some((L, li) => L.stations.includes(u.station) && QP.isLocUnlocked(save, li));
    if (!locOk) return 'hidden';
    return save.coins >= u.cost ? 'buy' : 'poor';
  };
  QP.buy = function (save, kind, id) {
    let item, store;
    if (kind === 'upg') { item = QP.UPGRADES.find((u) => u.id === id); store = save.upg; if (QP.upgradeState(save, item) !== 'buy') return false; }
    else if (kind === 'deco') { item = QP.DECOS.find((d) => d.id === id); store = save.deco; if (!QP.isLocUnlocked(save, item.loc)) return false; }
    else if (kind === 'helper') { item = QP.HELPERS.find((h) => h.id === id); store = save.helpers; if (!QP.isLocUnlocked(save, item.loc)) return false; }
    if (!item || store[id] || save.coins < item.cost) return false;
    save.coins -= item.cost;
    store[id] = true;
    return true;
  };

  /* ---------------- Nhiệm vụ ---------------- */
  QP.questValue = function (save, q) {
    switch (q.stat) {
      case 'stars': return QP.totalStars(save);
      case 'upgrades': return Object.keys(save.upg).length;
      case 'decos': return Object.keys(save.deco).length;
      case 'helpers': return Object.keys(save.helpers).length;
      case 'locs': return QP.unlockedLocs(save);
      default: return save.stats[q.stat] || 0;
    }
  };
  QP.questReady = (save, q) => !save.claimed[q.id] && QP.questValue(save, q) >= q.n;
  QP.claimQuest = function (save, id) {
    const q = QP.QUESTS.find((x) => x.id === id);
    if (!q || !QP.questReady(save, q)) return false;
    save.claimed[id] = true;
    save.coins += q.reward;
    return true;
  };
  QP.questsReadyCount = (save) => QP.QUESTS.filter((q) => QP.questReady(save, q)).length;
})(typeof window !== 'undefined' ? window : globalThis);
