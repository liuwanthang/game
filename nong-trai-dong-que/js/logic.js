/* =====================================================================
   LOGIC GAME (không dùng canvas/DOM → chạy được trong node để kiểm thử)
   ---------------------------------------------------------------------
   Mọi hành động người chơi trả về:  true  (thành công)
                                hoặc  chuỗi (lý do thất bại, để hiện thông báo)
   NT.logic.update(s, dt) chạy thời gian: cây lớn, vật nuôi, máy, thời tiết,
   sâu bệnh, quạ, cáo, đơn hàng, tự động hoá.
   ===================================================================== */
(function () {
  var B = NT.BALANCE;
  var L = NT.logic = {};
  var COLS = 8, ROWS = 6;
  L.COLS = COLS; L.ROWS = ROWS;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rand(a, b) { return a + Math.random() * (b - a); }
  function fmt(n) { return Math.round(n).toLocaleString('vi-VN'); }
  L.fmt = fmt;

  /* Thứ tự mở ô đất: theo dải 2 hàng, từ trái sang phải
     → 6 ô đầu là khối 2x3 ở góc trên trái */
  L.PLOT_ORDER = (function () {
    var arr = [];
    for (var band = 0; band < ROWS / 2; band++)
      for (var c = 0; c < COLS; c++)
        for (var r = band * 2; r < band * 2 + 2; r++) arr.push(r * COLS + c);
    return arr;
  })();

  /* ------------------------------------------------------------------
     TRẠNG THÁI MỚI
     ------------------------------------------------------------------ */
  L.newState = function () {
    var s = {
      v: 1, coins: B.START_COINS, xp: 0, level: 1, rep: B.REP_START,
      playTime: 0, clock: B.DAY_SECONDS * 0.2, day: 1, weather: 'nang', night: false,
      plots: [], pens: {}, machines: {}, autos: {},
      inv: {}, storageLv: 0, orders: [], questIdx: 0, questBase: null,
      stats: { got: {}, orders: 0, earned: 0, fails: 0, withered: 0, foxed: 0 },
      timers: { water: 0, spray: 0, worker: 0, cook: 0 },
      seed: 'lua', events: []
    };
    for (var i = 0; i < COLS * ROWS; i++)
      s.plots.push({ open: false, crop: null, g: 0, wet: 0, pest: 0, dead: false, ripeT: 0, h: 0 });
    for (var k = 0; k < B.START_PLOTS; k++) s.plots[L.PLOT_ORDER[k]].open = true;
    NT.ANIMALS.forEach(function (a) { s.pens[a.id] = { built: false, cap: B.PEN_START_CAP, list: [] }; });
    NT.MACHINES.forEach(function (m) { s.machines[m.id] = { built: false, slots: B.MACHINE_SLOTS_START, queue: [], done: [], last: null }; });
    NT.AUTOS.forEach(function (a) { s.autos[a.id] = { owned: false, on: true }; });
    for (var id in B.START_ITEMS) s.inv[id] = B.START_ITEMS[id];
    L.fillOrders(s);
    L.startQuest(s);
    return s;
  };

  /* Gộp bản lưu cũ vào trạng thái mới (để thêm trường mới không lỗi) */
  L.load = function (data) {
    var s = L.newState();
    if (!data || data.v !== 1) return s;
    for (var k in data) if (k !== 'events') s[k] = data[k];
    var fresh = L.newState();
    NT.ANIMALS.forEach(function (a) { if (!s.pens[a.id]) s.pens[a.id] = fresh.pens[a.id]; });
    NT.MACHINES.forEach(function (m) { if (!s.machines[m.id]) s.machines[m.id] = fresh.machines[m.id]; });
    NT.AUTOS.forEach(function (a) { if (!s.autos[a.id]) s.autos[a.id] = fresh.autos[a.id]; });
    ['got', 'orders', 'earned', 'fails', 'withered', 'foxed'].forEach(function (k2) { if (s.stats[k2] == null) s.stats[k2] = fresh.stats[k2]; });
    s.timers = s.timers || fresh.timers;
    s.events = [];
    return s;
  };

  /* ------------------------------------------------------------------
     TIỆN ÍCH
     ------------------------------------------------------------------ */
  L.ev = function (s, type, msg, snd) { s.events.push({ t: type, msg: msg, snd: snd }); };   // snd: tên tiếng (audio.js)
  L.hazard = function (s) { return clamp((s.playTime - B.EASY_TIME) / B.RAMP_TIME, 0, 1); };
  L.season = function (s) { return Math.floor((s.day - 1) / B.DAYS_PER_SEASON) % 4; };
  L.dayInSeason = function (s) { return (s.day - 1) % B.DAYS_PER_SEASON + 1; };
  L.dayFrac = function (s) { return s.clock / B.DAY_SECONDS; };
  L.xpNeed = function (lv) { return Math.round(B.XP_BASE * Math.pow(lv, B.XP_EXP)); };
  L.storageCap = function (s) { return B.START_STORAGE + B.STORAGE_STEP * s.storageLv; };
  L.storageUsed = function (s) { var n = 0; for (var k in s.inv) n += s.inv[k]; return n; };
  L.has = function (s, id, n) { return (s.inv[id] || 0) >= n; };
  L.inSeason = function (s, cropId) { return NT.CROP[cropId].seasons.indexOf(L.season(s)) >= 0; };
  L.wetTime = function (s) { return s.weather === 'han' ? B.WET_TIME_DROUGHT : B.WET_TIME; };
  L.repMult = function (s) { return 0.8 + s.rep / 250; };
  L.openCount = function (s) { var n = 0; s.plots.forEach(function (p) { if (p.open) n++; }); return n; };
  L.autoOn = function (s, id) { var a = s.autos[id]; return a && a.owned && a.on; };

  L.addItem = function (s, id, n) {
    if (L.storageUsed(s) + n > L.storageCap(s)) return false;
    s.inv[id] = (s.inv[id] || 0) + n;
    return true;
  };
  L.removeItem = function (s, id, n) {
    if (!L.has(s, id, n)) return false;
    s.inv[id] -= n;
    if (s.inv[id] <= 0) delete s.inv[id];
    return true;
  };
  function earn(s, c) { s.coins += c; s.stats.earned += c; }
  function got(s, id, n) { s.stats.got[id] = (s.stats.got[id] || 0) + n; }

  L.gainXP = function (s, n) {
    s.xp += n;
    while (s.level < B.MAX_LEVEL && s.xp >= L.xpNeed(s.level)) {
      s.xp -= L.xpNeed(s.level);
      s.level++;
      var bonus = B.LEVEL_COIN_BONUS * s.level;
      s.coins += bonus;
      L.ev(s, 'level', 'Lên cấp ' + s.level + '! Thưởng ' + bonus + ' xu' + L.unlockText(s.level), 'level');
      L.fillOrders(s);
    }
  };

  /* Mô tả những thứ mới mở khi lên cấp */
  L.unlockText = function (lv) {
    var list = [];
    NT.CROPS.forEach(function (c) { if (c.lv === lv) list.push(c.name); });
    NT.ANIMALS.forEach(function (a) { if (a.lv === lv) list.push(a.pen); });
    NT.MACHINES.forEach(function (m) { if (m.lv === lv) list.push(m.name); });
    NT.AUTOS.forEach(function (a) { if (a.lv === lv) list.push(a.name); });
    return list.length ? '. Mở khoá: ' + list.join(', ') : '';
  };

  /* ------------------------------------------------------------------
     Ô ĐẤT
     ------------------------------------------------------------------ */
  L.growTarget = function (p) { return NT.CROP[p.crop].time; };
  L.isRipe = function (p) { return !!(p.crop && !p.dead && p.g >= L.growTarget(p)); };
  L.plotState = function (p) {
    if (!p.open) return 'locked';
    if (!p.crop) return 'empty';
    if (p.dead) return 'dead';
    if (L.isRipe(p)) return 'ripe';
    return 'growing';
  };

  L.plant = function (s, i, cropId) {
    var p = s.plots[i], c = NT.CROP[cropId];
    if (!p.open) return 'Ô đất chưa mở';
    if (p.crop) return 'Ô đất đang có cây';
    if (!c || c.lv > s.level) return 'Cần cấp ' + (c ? c.lv : '?');
    if (s.coins < c.seed) return 'Không đủ xu mua hạt ' + c.name;
    s.coins -= c.seed;
    p.crop = cropId; p.g = 0; p.pest = 0; p.dead = false; p.ripeT = 0; p.h = 0;
    return true;
  };
  L.water = function (s, i) {
    var p = s.plots[i];
    if (!p.open) return 'Ô đất chưa mở';
    if (p.crop && NT.CROP[p.crop].tree) return 'Cây ăn trái không cần tưới';
    p.wet = L.wetTime(s);
    return true;
  };
  L.harvest = function (s, i) {
    var p = s.plots[i];
    if (!L.isRipe(p)) return 'Cây chưa chín';
    var c = NT.CROP[p.crop], n = c.yield || B.CROP_YIELD;
    if (!L.addItem(s, c.id, n)) return 'Kho đầy! Bán bớt hoặc nâng kho';
    got(s, c.id, n);
    L.gainXP(s, c.xp);
    p.ripeT = 0; p.pest = 0;
    if (c.tree) {
      p.h++;
      if (p.h >= B.TREE_HARVESTS) { p.dead = true; }
      else p.g = c.time - c.regrow;
    } else { p.crop = null; p.g = 0; }
    return true;
  };
  L.cure = function (s, i) {
    var p = s.plots[i];
    if (!p.pest) return 'Cây không có sâu';
    if (s.coins < B.PESTICIDE_COST) return 'Không đủ xu mua thuốc';
    s.coins -= B.PESTICIDE_COST;
    p.pest = 0;
    return true;
  };
  L.clear = function (s, i) {
    var p = s.plots[i];
    if (!p.dead) return 'Không có gì để dọn';
    var stump = NT.CROP[p.crop].tree;
    if (stump) {
      if (s.coins < B.CLEAR_STUMP_COST) return 'Cần ' + B.CLEAR_STUMP_COST + ' xu để đào gốc cây';
      s.coins -= B.CLEAR_STUMP_COST;
    }
    p.crop = null; p.dead = false; p.g = 0; p.pest = 0; p.h = 0;
    return true;
  };

  /* Chạm thông minh vào 1 ô: dọn cây chết → thu hoạch → diệt sâu → gieo (kèm tưới) → tưới
     Trả về: true / 'planted' / 'busy' (đang lớn, không cần làm gì) / 'locked' / chuỗi lỗi */
  L.tapPlot = function (s, i, seed) {
    var p = s.plots[i];
    if (!p) return 'Không có ô đất';
    if (!p.open) return 'locked';
    if (p.dead) return L.clear(s, i);
    if (L.isRipe(p)) return L.harvest(s, i);
    if (p.pest) return L.cure(s, i);
    if (!p.crop) {
      var r = L.plant(s, i, seed || s.seed);
      if (r === true && !NT.CROP[p.crop].tree) p.wet = Math.max(p.wet, L.wetTime(s)); // gieo xong tưới luôn
      return r === true ? 'planted' : r;
    }
    if (!NT.CROP[p.crop].tree && p.wet <= 0) return L.water(s, i);
    return 'busy';
  };

  L.plotLimit = function (s) { return Math.min(B.MAX_PLOTS, B.START_PLOTS + B.PLOTS_PER_LEVEL * s.level); };
  L.plotCost = function (s) { return Math.round(B.PLOT_COST_BASE * Math.pow(B.PLOT_COST_GROWTH, L.openCount(s) - B.START_PLOTS)); };
  L.buyPlot = function (s) {
    var n = L.openCount(s);
    if (n >= B.MAX_PLOTS) return 'Đã mở hết đất';
    if (n >= L.plotLimit(s)) return 'Lên cấp để mở thêm đất';
    var cost = L.plotCost(s);
    if (s.coins < cost) return 'Cần ' + fmt(cost) + ' xu';
    s.coins -= cost;
    s.plots[L.PLOT_ORDER[n]].open = true;
    return true;
  };

  /* ------------------------------------------------------------------
     VẬT NUÔI
     ------------------------------------------------------------------ */
  L.animalCost = function (s, id) {
    return Math.round(NT.ANIMAL[id].cost * Math.pow(B.ANIMAL_COST_GROWTH, s.pens[id].list.length));
  };
  L.penUpgradeCost = function (s, id) {
    return Math.round(NT.ANIMAL[id].penCost * B.PEN_UPGRADE_COST_MULT * (s.pens[id].cap - B.PEN_START_CAP + 1));
  };
  L.buildPen = function (s, id) {
    var a = NT.ANIMAL[id], pen = s.pens[id];
    if (pen.built) return 'Đã có ' + a.pen;
    if (s.level < a.lv) return 'Cần cấp ' + a.lv;
    if (s.coins < a.penCost) return 'Cần ' + fmt(a.penCost) + ' xu';
    s.coins -= a.penCost; pen.built = true;
    return true;
  };
  L.buyAnimal = function (s, id) {
    var pen = s.pens[id];
    if (!pen.built) return 'Chưa có chuồng';
    if (pen.list.length >= pen.cap) return 'Chuồng đã đầy, hãy nâng chuồng';
    var cost = L.animalCost(s, id);
    if (s.coins < cost) return 'Cần ' + fmt(cost) + ' xu';
    s.coins -= cost;
    pen.list.push({ fed: false, t: 0, ready: false });
    return true;
  };
  L.upgradePen = function (s, id) {
    var pen = s.pens[id];
    if (!pen.built) return 'Chưa có chuồng';
    if (pen.cap >= B.PEN_MAX_CAP) return 'Chuồng đã tối đa';
    var cost = L.penUpgradeCost(s, id);
    if (s.coins < cost) return 'Cần ' + fmt(cost) + ' xu';
    s.coins -= cost; pen.cap++;
    return true;
  };
  L.feedPen = function (s, id) {
    var a = NT.ANIMAL[id], pen = s.pens[id], n = 0, hungry = 0;
    pen.list.forEach(function (an) {
      if (an.fed || an.ready) return;
      hungry++;
      if (L.removeItem(s, a.feed, 1)) { an.fed = true; an.t = 0; n++; }
    });
    if (hungry === 0) return 'Không có con nào đói';
    if (n === 0) return 'Thiếu ' + NT.ITEMS[a.feed].name;
    return true;
  };
  L.collectPen = function (s, id) {
    var a = NT.ANIMAL[id], pen = s.pens[id], n = 0, full = false;
    pen.list.forEach(function (an) {
      if (!an.ready || full) return;
      if (!L.addItem(s, a.product, 1)) { full = true; return; }
      an.ready = false; n++;
      got(s, a.product, 1);
      L.gainXP(s, NT.ITEMS[a.product].xp);
    });
    if (full && n === 0) return 'Kho đầy! Bán bớt hoặc nâng kho';
    if (n === 0) return 'Chưa có sản phẩm';
    return true;
  };
  L.penReady = function (s, id) { return s.pens[id].list.filter(function (a) { return a.ready; }).length; };
  L.penHungry = function (s, id) { return s.pens[id].list.filter(function (a) { return !a.ready && !a.fed; }).length; };

  /* ------------------------------------------------------------------
     MÁY CHẾ BIẾN
     ------------------------------------------------------------------ */
  L.recipe = function (mid, rid) {
    var r = null;
    NT.MACHINE[mid].recipes.forEach(function (x) { if (x.id === rid) r = x; });
    return r;
  };
  L.buildMachine = function (s, mid) {
    var m = NT.MACHINE[mid], st = s.machines[mid];
    if (st.built) return 'Đã có ' + m.name;
    if (s.level < m.lv) return 'Cần cấp ' + m.lv;
    if (s.coins < m.cost) return 'Cần ' + fmt(m.cost) + ' xu';
    s.coins -= m.cost; st.built = true;
    return true;
  };
  L.canMake = function (s, r) {
    for (var k in r.in) if (!L.has(s, k, r.in[k])) return false;
    return true;
  };
  L.queueRecipe = function (s, mid, rid) {
    var st = s.machines[mid], r = L.recipe(mid, rid);
    if (!st.built) return 'Chưa có máy';
    if (!r || r.lv > s.level) return 'Cần cấp ' + (r ? r.lv : '?');
    if (st.queue.length + st.done.length >= st.slots) return 'Hàng chờ đã đầy';
    if (!L.canMake(s, r)) return 'Thiếu nguyên liệu';
    for (var k in r.in) L.removeItem(s, k, r.in[k]);
    st.queue.push({ r: rid, t: r.time });
    st.last = rid;
    return true;
  };
  L.collectMachine = function (s, mid) {
    var st = s.machines[mid], n = 0;
    while (st.done.length) {
      var r = L.recipe(mid, st.done[0]);
      if (!L.addItem(s, r.out, r.n)) { if (!n) return 'Kho đầy! Bán bớt hoặc nâng kho'; break; }
      st.done.shift(); n++;
      got(s, r.out, r.n);
      L.gainXP(s, NT.ITEMS[r.out].xp);
    }
    return n ? true : 'Chưa có thành phẩm';
  };
  L.slotCost = function (s, mid) {
    return Math.round(NT.MACHINE[mid].cost * B.MACHINE_SLOT_COST * (s.machines[mid].slots - B.MACHINE_SLOTS_START + 1));
  };
  L.upgradeMachine = function (s, mid) {
    var st = s.machines[mid];
    if (!st.built) return 'Chưa có máy';
    if (st.slots >= B.MACHINE_SLOTS_MAX) return 'Đã tối đa';
    var cost = L.slotCost(s, mid);
    if (s.coins < cost) return 'Cần ' + fmt(cost) + ' xu';
    s.coins -= cost; st.slots++;
    return true;
  };

  /* ------------------------------------------------------------------
     KHO, CHỢ
     ------------------------------------------------------------------ */
  L.storageCost = function (s) { return Math.round(B.STORAGE_COST_BASE * Math.pow(B.STORAGE_COST_GROWTH, s.storageLv)); };
  L.upgradeStorage = function (s) {
    if (s.storageLv >= B.STORAGE_MAX_LEVEL) return 'Kho đã tối đa';
    var cost = L.storageCost(s);
    if (s.coins < cost) return 'Cần ' + fmt(cost) + ' xu';
    s.coins -= cost; s.storageLv++;
    return true;
  };
  L.sell = function (s, id, n) {
    n = Math.min(n, s.inv[id] || 0);
    if (n <= 0) return 'Không có hàng';
    L.removeItem(s, id, n);
    earn(s, Math.round(NT.ITEMS[id].price * B.MARKET_SELL_MULT * n));
    return true;
  };
  L.feedPrice = function (id) { return Math.round(NT.ITEMS[id].price * B.MARKET_BUY_FEED_MULT); };
  L.buyFeed = function (s, id, n) {
    var cost = L.feedPrice(id) * n;
    if (s.coins < cost) return 'Cần ' + fmt(cost) + ' xu';
    if (!L.addItem(s, id, n)) return 'Kho đầy';
    s.coins -= cost;
    return true;
  };

  /* ------------------------------------------------------------------
     ĐƠN HÀNG
     ------------------------------------------------------------------ */
  L.orderSlots = function (s) {
    var n = 3;
    B.ORDER_SLOTS.forEach(function (x) { if (s.level >= x[0]) n = x[1]; });
    return n;
  };
  /* Những món người chơi đang làm ra được */
  L.producible = function (s) {
    var list = [];
    NT.CROPS.forEach(function (c) { if (c.lv <= s.level) list.push(c.id); });
    NT.ANIMALS.forEach(function (a) { if (s.pens[a.id].list.length) list.push(a.product); });
    NT.MACHINES.forEach(function (m) {
      if (!s.machines[m.id].built) return;
      m.recipes.forEach(function (r) { if (r.lv <= s.level && NT.ITEMS[r.out].kind !== 'feed') list.push(r.out); });
    });
    return list;
  };
  L.genOrder = function (s) {
    var pool = L.producible(s), items = [];
    var k = 1 + Math.floor(Math.random() * (1 + Math.min(3, Math.floor(s.level / 4))));
    k = Math.min(k, pool.length);
    var weights = pool.map(function (id) { var lv = Math.min(NT.ITEMS[id].lv, s.level); return 1 + 2 * lv / s.level; });
    for (var j = 0; j < k; j++) {
      var tot = 0; weights.forEach(function (w) { tot += w; });
      var r = Math.random() * tot, idx = 0;
      for (; idx < pool.length - 1; idx++) { r -= weights[idx]; if (r <= 0) break; }
      var id = pool[idx], it = NT.ITEMS[id];
      var qty = clamp(Math.round(rand(0.6, 1.3) * (10 + s.level * 5) / (it.price + 2)), 1, 10);
      items.push({ id: id, n: qty });
      pool.splice(idx, 1); weights.splice(idx, 1);
    }
    var value = 0, xp = 0;
    items.forEach(function (x) { value += NT.ITEMS[x.id].price * x.n; xp += NT.ITEMS[x.id].xp * x.n; });
    var h = L.hazard(s), time = null;
    if (h > 0) time = Math.round(B.ORDER_DEADLINE_BASE - (B.ORDER_DEADLINE_BASE - B.ORDER_DEADLINE_MIN) * h + value * B.ORDER_DEADLINE_PER_VALUE);
    var who = Object.keys(NT.VILLAGERS)[Math.floor(Math.random() * 6)];
    return {
      who: who, items: items,
      coins: Math.round(value * rand(B.ORDER_MULT_MIN, B.ORDER_MULT_MAX) * L.repMult(s)),
      xp: Math.max(1, Math.round(xp * B.ORDER_XP_MULT)),
      time: time, total: time, cool: 0
    };
  };
  L.fillOrders = function (s) {
    while (s.orders.length < L.orderSlots(s)) s.orders.push(L.genOrder(s));
  };
  L.canFulfill = function (s, o) {
    if (!o || o.cool > 0) return false;
    for (var j = 0; j < o.items.length; j++) if (!L.has(s, o.items[j].id, o.items[j].n)) return false;
    return true;
  };
  L.fulfill = function (s, i) {
    var o = s.orders[i];
    if (!o || o.cool > 0) return 'Đơn chưa có';
    if (!L.canFulfill(s, o)) return 'Chưa đủ hàng';
    o.items.forEach(function (x) { L.removeItem(s, x.id, x.n); });
    earn(s, o.coins);
    L.gainXP(s, o.xp);
    s.rep = Math.min(100, s.rep + B.REP_ORDER_DONE);
    s.stats.orders++;
    s.orders[i] = { cool: B.ORDER_COOLDOWN };
    return true;
  };
  L.discard = function (s, i) {
    var o = s.orders[i];
    if (!o || o.cool > 0) return 'Đơn chưa có';
    s.rep = Math.max(0, s.rep - B.REP_DISCARD);
    s.orders[i] = { cool: B.ORDER_COOLDOWN };
    return true;
  };

  /* ------------------------------------------------------------------
     TỰ ĐỘNG HOÁ
     ------------------------------------------------------------------ */
  L.buyAuto = function (s, id) {
    var a = NT.AUTO[id], st = s.autos[id];
    if (st.owned) return 'Đã có';
    if (s.level < a.lv) return 'Cần cấp ' + a.lv;
    if (s.coins < a.cost) return 'Cần ' + fmt(a.cost) + ' xu';
    s.coins -= a.cost; st.owned = true; st.on = true;
    return true;
  };
  L.toggleAuto = function (s, id) {
    var st = s.autos[id];
    if (!st.owned) return 'Chưa có';
    st.on = !st.on;
    return true;
  };

  function runAutos(s, dt) {
    var T = s.timers, i;
    // Vòi tưới
    if (L.autoOn(s, 'voituoi') && (T.water += dt) >= B.AUTO_WATER_INTERVAL) {
      T.water = 0;
      s.plots.forEach(function (p) { if (p.crop && !p.dead && !NT.CROP[p.crop].tree && p.wet <= 0 && !L.isRipe(p)) p.wet = L.wetTime(s); });
    }
    // Máy phun thuốc
    if (L.autoOn(s, 'phunthuoc') && (T.spray += dt) >= B.AUTO_SPRAY_INTERVAL) {
      T.spray = 0;
      for (i = 0; i < s.plots.length; i++) if (s.plots[i].pest) L.cure(s, i);
    }
    // Người làm thuê
    if (L.autoOn(s, 'lamthue') && (T.worker += dt) >= B.WORKER_INTERVAL) {
      T.worker = 0;
      for (i = 0; i < s.plots.length; i++) {
        var p = s.plots[i];
        if (!p.open || !p.crop) continue;
        if (p.dead && !NT.CROP[p.crop].tree) { L.clear(s, i); continue; }
        if (L.isRipe(p)) {
          var c = p.crop;
          if (L.harvest(s, i) === true && !p.crop) L.plant(s, i, c);
        }
      }
      NT.ANIMALS.forEach(function (a) {
        if (!s.pens[a.id].built) return;
        if (L.penReady(s, a.id)) L.collectPen(s, a.id);
        if (L.penHungry(s, a.id)) L.feedPen(s, a.id);
      });
    }
    // Đầu bếp
    if (L.autoOn(s, 'daubep') && (T.cook += dt) >= B.COOK_INTERVAL) {
      T.cook = 0;
      NT.MACHINES.forEach(function (m) {
        var st = s.machines[m.id];
        if (!st.built) return;
        if (st.done.length) L.collectMachine(s, m.id);
        if (st.last) while (st.queue.length + st.done.length < st.slots && L.queueRecipe(s, m.id, st.last) === true) { /* nấu tiếp */ }
      });
    }
  }

  /* ------------------------------------------------------------------
     NGÀY MỚI, THỜI TIẾT, CÁO
     ------------------------------------------------------------------ */
  L.pickWeather = function (s) {
    if (s.day === 2) return 'mua';
    var h = L.hazard(s), r = Math.random(), acc = 0, E = B.WEATHER_EARLY, Lt = B.WEATHER_LATE;
    var keys = ['nang', 'mua', 'han', 'bao'];
    for (var j = 0; j < keys.length; j++) {
      acc += E[keys[j]] * (1 - h) + Lt[keys[j]] * h;
      if (r < acc) return keys[j];
    }
    return 'nang';
  };
  function newDay(s) {
    var oldSeason = L.season(s);
    s.day++;
    s.weather = L.pickWeather(s);
    if (L.season(s) !== oldSeason) L.ev(s, 'info', 'Sang mùa ' + NT.SEASONS[L.season(s)].name + '! Kiểm tra cây hợp mùa trong túi hạt.', 'season');
    // trả lương
    NT.AUTOS.forEach(function (a) {
      if (!a.wage || !L.autoOn(s, a.id)) return;
      if (s.coins >= a.wage) { s.coins -= a.wage; }
      else { s.autos[a.id].on = false; L.ev(s, 'bad', 'Không đủ tiền trả công, ' + a.name + ' nghỉ việc. Bật lại trong 🏗️ Tự động.', 'bad'); }
    });
    if (s.weather === 'bao') {
      var n = 0;
      s.plots.forEach(function (p) {
        if (p.crop && !p.dead && !NT.CROP[p.crop].tree && !L.isRipe(p) && Math.random() < B.STORM_DAMAGE) { p.dead = true; n++; }
      });
      L.ev(s, 'bad', 'Bão đổ bộ!' + (n ? ' ' + n + ' ô cây bị dập nát.' : ' May quá, cây không sao.'), 'thunder');
    } else if (s.weather === 'han') L.ev(s, 'bad', 'Hạn hán: đất khô rất nhanh, nhớ tưới!');
    else if (s.weather === 'mua') L.ev(s, 'info', 'Trời mưa, ruộng được tưới tự động.');
  }
  function nightFall(s) {
    var h = L.hazard(s);
    if (h < 0.25 || L.autoOn(s, 'cho')) return;
    if (Math.random() > B.FOX_CHANCE * h) return;
    var targets = ['ga', 'vit'].filter(function (id) { return s.pens[id].list.length > 0; });
    if (!targets.length) return;
    var id = targets[Math.floor(Math.random() * targets.length)];
    s.pens[id].list.pop();
    s.stats.foxed++;
    L.ev(s, 'bad', 'Cáo đêm qua bắt mất 1 con ' + NT.ANIMAL[id].name.toLowerCase() + '! Nuôi chó giữ nhà để bảo vệ.', 'fox');
  }

  /* ------------------------------------------------------------------
     CẬP NHẬT MỖI KHUNG HÌNH
     ------------------------------------------------------------------ */
  L.update = function (s, dt) {
    while (dt > 0) {
      var step = Math.min(dt, 0.5);
      dt -= step;
      tick(s, step);
    }
  };
  function tick(s, dt) {
    s.playTime += dt;
    s.clock += dt;
    if (s.clock >= B.DAY_SECONDS) { s.clock -= B.DAY_SECONDS; newDay(s); }
    var isNight = L.dayFrac(s) >= B.NIGHT_START;
    if (isNight && !s.night) nightFall(s);
    s.night = isNight;

    var h = L.hazard(s), season = L.season(s), wt = L.wetTime(s);
    var pestP = B.PEST_RATE * h * (1 + s.level / B.LATE_LEVEL_FACTOR) * dt;
    var crowP = B.CROW_RATE * h * dt, crowOK = h > 0 && !L.autoOn(s, 'buncho');
    var withered = 0, crowed = 0;

    for (var i = 0; i < s.plots.length; i++) {
      var p = s.plots[i];
      if (!p.open) continue;
      if (s.weather === 'mua') p.wet = wt;
      else if (p.wet > 0) p.wet = Math.max(0, p.wet - dt);
      if (!p.crop || p.dead) continue;
      var c = NT.CROP[p.crop];
      if (p.pest) {
        p.pest += dt;
        if (p.pest > B.PEST_KILL_TIME) { p.dead = true; p.pest = 0; withered++; s.stats.withered++; }
        continue;
      }
      if (L.isRipe(p)) {
        p.ripeT += dt;
        if (crowOK && p.ripeT > B.CROW_GRACE && Math.random() < crowP) {
          crowed++;
          p.ripeT = 0;
          if (c.tree) p.g = c.time - c.regrow; else { p.crop = null; p.g = 0; }
        }
        continue;
      }
      if (h > 0 && Math.random() < pestP) { p.pest = 0.001; continue; }
      if (c.tree || p.wet > 0) {
        var rate = c.seasons.indexOf(season) >= 0 ? 1 : B.OFF_SEASON_MULT;
        p.g = Math.min(L.growTarget(p), p.g + dt * rate);
      }
    }
    if (withered) L.ev(s, 'bad', withered + ' ô cây bị sâu ăn héo chết. Chạm vào cây có sâu để phun thuốc!', 'bad');
    if (crowed) L.ev(s, 'bad', 'Quạ ăn mất ' + crowed + ' ô cây chín! Thu hoạch sớm hoặc dựng bù nhìn.', 'crow');

    // Vật nuôi
    NT.ANIMALS.forEach(function (a) {
      s.pens[a.id].list.forEach(function (an) {
        if (an.fed && !an.ready) { an.t += dt; if (an.t >= a.time) { an.ready = true; an.fed = false; an.t = 0; } }
      });
    });
    // Máy
    NT.MACHINES.forEach(function (m) {
      var st = s.machines[m.id];
      if (st.queue.length) {
        st.queue[0].t -= dt;
        if (st.queue[0].t <= 0) st.done.push(st.queue.shift().r);
      }
    });
    // Đơn hàng
    for (var j = 0; j < s.orders.length; j++) {
      var o = s.orders[j];
      if (o.cool > 0) {
        o.cool -= dt;
        if (o.cool <= 0) s.orders[j] = L.genOrder(s);
      } else if (o.time != null) {
        o.time -= dt;
        if (o.time <= 0) {
          s.rep = Math.max(0, s.rep - B.REP_ORDER_FAIL);
          s.stats.fails++;
          L.ev(s, 'bad', 'Đơn hàng của ' + NT.VILLAGERS[o.who].name + ' quá hạn! Uy tín giảm.', 'bad');
          s.orders[j] = { cool: B.ORDER_COOLDOWN };
        }
      }
    }
    L.fillOrders(s);
    runAutos(s, dt);
  }

  /* ------------------------------------------------------------------
     NHIỆM VỤ
     ------------------------------------------------------------------ */
  L.quest = function (s) { return NT.QUESTS[s.questIdx] || null; };
  L.startQuest = function (s) {
    var q = L.quest(s);
    s.questBase = q ? { got: q.item ? (s.stats.got[q.item] || 0) : 0, orders: s.stats.orders } : null;
  };
  L.questProgress = function (s) {
    var q = L.quest(s);
    if (!q) return null;
    var cur = 0, n = q.n || 1, b = s.questBase || { got: 0, orders: 0 };
    switch (q.t) {
      case 'got': cur = (s.stats.got[q.item] || 0) - b.got; break;
      case 'deliver': cur = s.inv[q.item] || 0; break;
      case 'plots': cur = L.openCount(s); break;
      case 'build': cur = (s.machines[q.id] && s.machines[q.id].built) || (s.pens[q.id] && s.pens[q.id].built) ? 1 : 0; break;
      case 'animals': cur = s.pens[q.id].list.length; break;
      case 'orders': cur = s.stats.orders - b.orders; break;
      case 'level': cur = s.level; break;
      case 'auto': cur = s.autos[q.id].owned ? 1 : 0; break;
    }
    cur = Math.min(cur, n);
    return { q: q, cur: cur, n: n, locked: s.level < q.lv, done: cur >= n && s.level >= q.lv };
  };
  L.questGoal = function (q) {
    var nm = function (id) { return (NT.ITEMS[id] || NT.MACHINE[id] || NT.ANIMAL[id] || NT.AUTO[id] || { name: id }).name; };
    switch (q.t) {
      case 'got': return 'Thu được ' + q.n + ' ' + nm(q.item);
      case 'deliver': return 'Giao ' + q.n + ' ' + nm(q.item);
      case 'plots': return 'Có ' + q.n + ' ô đất';
      case 'build': return 'Xây ' + (NT.ANIMAL[q.id] ? NT.ANIMAL[q.id].pen : nm(q.id));
      case 'animals': return 'Nuôi ' + q.n + ' con ' + nm(q.id).toLowerCase();
      case 'orders': return 'Hoàn thành ' + q.n + ' đơn hàng';
      case 'level': return 'Đạt cấp ' + q.n;
      case 'auto': return 'Mua ' + nm(q.id);
    }
    return '';
  };
  L.claimQuest = function (s) {
    var pr = L.questProgress(s);
    if (!pr) return 'Đã xong mọi nhiệm vụ';
    if (pr.locked) return 'Cần cấp ' + pr.q.lv;
    if (!pr.done) return 'Chưa hoàn thành';
    if (pr.q.t === 'deliver') L.removeItem(s, pr.q.item, pr.q.n);
    earn(s, pr.q.c);
    if (pr.q.xp) L.gainXP(s, pr.q.xp);
    L.ev(s, 'good', 'Hoàn thành nhiệm vụ của ' + NT.VILLAGERS[pr.q.who].name + ': +' + pr.q.c + ' xu', 'quest');
    s.questIdx++;
    L.startQuest(s);
    return true;
  };
})();
