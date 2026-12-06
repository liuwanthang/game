/* =====================================================================
   NGƯ ÔNG SÔNG NƯỚC — LOGIC GAME (không dùng canvas/DOM, chạy thử được bằng node)
   ---------------------------------------------------------------------
   Các phần:
   A. Trạng thái & dữ liệu lưu
   B. Thời gian trong ngày, thời tiết
   C. Sinh cá & cá bơi
   D. Câu cá: ném câu → chìm → rỉa/cắn → kéo cá
   E. Kinh tế: bán cá, mua đồ, đi vùng khác
   F. Nhiệm vụ & bách khoa
   G. Lưu / tải
   Toạ độ trong nước: x 0..1 (0 = sát thuyền, 1 = xa nhất), y 0..1 (0 = mặt nước, 1 = đáy)
   ===================================================================== */
(function () {
  var NGO = (typeof globalThis !== 'undefined' ? globalThis : window).NGO;
  var BAL = NGO.BAL;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  NGO.rand = rand; NGO.clamp = clamp;

  /* ------------------------- A. TRẠNG THÁI ------------------------- */
  // G = trạng thái đang chạy (không lưu). G.save = phần được lưu vào localStorage.
  var G = NGO.G = {
    save: null,
    fishes: [],          // cá đang bơi trong nước
    fs: 'idle',          // trạng thái câu: idle | charge | fly | sink | wait | reel | card | retrieve
    holding: false,      // đang giữ nút (kéo dây)
    power: 0, powerDir: 1,   // thanh lực ném
    hook: { x: 0, y: 0, tx: 0 }, // vị trí lưỡi câu
    flyT: 0,
    target: null,        // con cá đang để ý mồi
    reel: null,          // dữ liệu kéo cá
    lastCatch: null,     // cá vừa câu được (để hiện thẻ)
    events: [],          // sự kiện cho giao diện & âm thanh
    paused: false,
    spawnT: 0, leaveT: 0, saveT: 0
  };

  function emit(type, data) { G.events.push({ type: type, data: data || {} }); }
  NGO.emit = emit;

  NGO.newSave = function () {
    return {
      v: 1,
      money: 0,
      zone: 0,
      rods: [0], rod: 0,
      baits: ['giun'], bait: 'giun',
      vehicle: 0,
      gear: {},
      codex: {},          // id → { n: số con, max: dài nhất (cm), kg: nặng nhất }
      quest: { done: [], prog: {} },
      clock: 7.5,         // giờ trong ngày (0..24)
      weather: 'sun', nextWeather: 'cloud', weatherT: 0,
      stats: { caught: 0, earned: 0, playSec: 0, escaped: 0, nightCaught: 0, records: 0 },
      settings: { sound: true },
      tutorial: 0         // bước hướng dẫn đã xem
    };
  };

  NGO.zone = function () { return NGO.ZONES[G.save.zone]; };
  NGO.rod = function () { return NGO.RODS[G.save.rod]; };
  NGO.hasGear = function (id) { return !!G.save.gear[id]; };

  /* --------------------- B. THỜI GIAN & THỜI TIẾT --------------------- */
  // Giờ: 5–7 bình minh, 7–17 ngày, 17–19 hoàng hôn, 19–5 đêm
  NGO.period = function (h) {
    if (h === undefined) h = G.save.clock;
    if (h >= 5 && h < 7) return 'dawn';
    if (h >= 7 && h < 17) return 'day';
    if (h >= 17 && h < 19) return 'dusk';
    return 'night';
  };
  NGO.isNight = function () { return NGO.period() === 'night'; };
  NGO.PERIOD_NAME = { dawn: 'Bình minh', day: 'Ban ngày', dusk: 'Hoàng hôn', night: 'Ban đêm' };

  function rollWeather() {
    var w = BAL.WEATHER_WEIGHT, tot = 0, k;
    for (k in w) tot += w[k];
    var r = Math.random() * tot;
    for (k in w) { r -= w[k]; if (r <= 0) return k; }
    return 'sun';
  }
  NGO.weatherName = function (w) {
    var ice = NGO.zone().theme === 'bang';
    return { sun: 'Nắng', cloud: 'Nhiều mây', rain: ice ? 'Tuyết rơi' : 'Mưa', storm: ice ? 'Bão tuyết' : 'Bão' }[w];
  };

  // Mốc giờ: thời tiết đổi mỗi khi qua một mốc (0h, 5h, 7h, 12h, 17h, 19h)
  var MARKS = [0, 5, 7, 12, 17, 19, 24];
  function blockOf(h) { for (var i = MARKS.length - 2; i >= 0; i--) if (h >= MARKS[i]) return i; return 0; }
  function advanceClock(hours) {
    var s = G.save, before = blockOf(s.clock);
    s.clock += hours;
    var wrapped = s.clock >= 24;
    if (wrapped) s.clock -= 24;
    if (blockOf(s.clock) !== before || wrapped) {
      s.weather = s.nextWeather;
      s.nextWeather = rollWeather();
      emit('weather', { w: s.weather });
    }
  }
  // Giờ của mốc tiếp theo (dùng cho nút "Chờ")
  NGO.nextMark = function () {
    var h = G.save.clock;
    for (var i = 0; i < MARKS.length; i++) if (MARKS[i] > h + 0.001) return MARKS[i] % 24;
    return 0;
  };
  // Nút "Chờ": nhảy tới mốc giờ tiếp theo (đổi thời tiết), cá mới bơi tới
  NGO.waitHours = function () {
    if (G.fs === 'reel' || G.fs === 'card') return;
    var s = G.save, h = s.clock, next = NGO.nextMark();
    var delta = (next > h ? next - h : next + 24 - h) + 0.01;
    advanceClock(delta);
    G.fishes = [];
    resetLine();
    for (var i = 0; i < BAL.FISH_PER_ZONE; i++) spawnFish(true);
    emit('wait');
  };

  function timeOk(f) {
    var p = NGO.period();
    if (f.time === 'all') return true;
    if (f.time === 'day') return p === 'day';
    if (f.time === 'night') return p === 'night';
    if (f.time === 'dawn') return p === 'dawn' || p === 'dusk';
    return true;
  }
  function weatherOk(f) {
    var w = G.save.weather;
    if (f.weather === 'all') return true;
    if (f.weather === 'sun') return w === 'sun';
    if (f.weather === 'rain') return w === 'rain' || w === 'storm';
    if (f.weather === 'storm') return w === 'storm';
    return true;
  }
  NGO.fishAvailableNow = function (f) { return timeOk(f) && weatherOk(f); };

  /* ------------------------- C. SINH CÁ ------------------------- */
  NGO.zoneCodexCount = function (zid) {
    var n = 0;
    NGO.FISH.forEach(function (f) { if ((zid < 0 || f.zone === zid) && G.save.codex[f.id]) n++; });
    return n;
  };
  NGO.legendUnlocked = function (zid) {
    // Cá huyền thoại chỉ xuất hiện khi đã câu đủ 10 loài thường của vùng
    var n = 0;
    NGO.FISH.forEach(function (f) { if (f.zone === zid && f.rarity < 5 && G.save.codex[f.id]) n++; });
    return n >= 10;
  };

  function pickSpecies() {
    var zid = G.save.zone;
    // Cá huyền thoại
    var legend = null;
    NGO.FISH.forEach(function (f) { if (f.zone === zid && f.rarity === 5) legend = f; });
    if (legend && NGO.legendUnlocked(zid) && NGO.fishAvailableNow(legend) &&
        !G.fishes.some(function (x) { return x.sp.rarity === 5; }) &&
        Math.random() < BAL.LEGEND_CHANCE * (NGO.hasGear('bua') ? 1.5 : 1)) return legend;
    var list = [], tot = 0;
    NGO.FISH.forEach(function (f) {
      if (f.zone !== zid || f.rarity >= 5 || !NGO.fishAvailableNow(f)) return;
      var w = BAL.RARITY_WEIGHT[f.rarity] || 1;
      if (f.rarity >= 3) w *= BAL.RARE_SPAWN_MULT * (NGO.hasGear('bua') ? 1.5 : 1);
      list.push([f, w]); tot += w;
    });
    var r = Math.random() * tot;
    for (var i = 0; i < list.length; i++) { r -= list[i][1]; if (r <= 0) return list[i][0]; }
    return list.length ? list[0][0] : null;
  }

  function spawnFish(anywhere) {
    var sp = pickSpecies();
    if (!sp) return;
    var frac = Math.pow(Math.random(), 1.6); // cá nhỏ hay gặp hơn cá to
    var size = sp.min + (sp.max - sp.min) * frac;
    var fromRight = !anywhere;
    var f = {
      sp: sp, size: size, frac: frac,
      x: fromRight ? 1.08 : rand(0.15, 0.95),
      y: rand(sp.depth[0], sp.depth[1]) * 0.9 + 0.06,
      dir: fromRight ? -1 : (Math.random() < 0.5 ? -1 : 1),
      speed: rand(0.03, 0.07) * (sp.rarity === 5 ? 0.7 : 1),
      wob: Math.random() * 6.28,
      state: 'swim', t: 0, nibbles: 0, alpha: anywhere ? 0 : 1,
      ignore: 0  // thời gian không để ý mồi (sau khi bị doạ)
    };
    G.fishes.push(f);
    if (sp.rarity === 5) emit('legend', { sp: sp });
  }
  NGO.spawnFish = spawnFish;

  NGO.likesBait = function (sp, bait) { return sp.baits.indexOf(bait || G.save.bait) >= 0; };

  function updateFishes(dt) {
    var hook = G.hook, i, f;
    var lineIn = (G.fs === 'sink' || G.fs === 'wait');
    var radius = BAL.ATTRACT_RADIUS * (NGO.hasGear('den') && NGO.isNight() ? 1.5 : 1);
    for (i = G.fishes.length - 1; i >= 0; i--) {
      f = G.fishes[i];
      f.t += dt; f.wob += dt * 4;
      if (f.alpha < 1) f.alpha = Math.min(1, f.alpha + dt);
      if (f.ignore > 0) f.ignore -= dt;
      if (f.state === 'swim') {
        f.x += f.dir * f.speed * dt;
        f.y += Math.sin(f.wob * 0.3) * 0.01 * dt;
        var y0 = f.sp.depth[0] * 0.9 + 0.04, y1 = f.sp.depth[1] * 0.9 + 0.08;
        f.y = clamp(f.y, y0, y1);
        if (f.x < 0.06) f.dir = 1;
        if (f.x > 1.0 && f.dir > 0) f.dir = -1;
        // nhìn thấy mồi?
        if (lineIn && !G.target && f.ignore <= 0 && NGO.likesBait(f.sp)) {
          var dx = f.x - hook.x, dy = f.y - hook.y;
          if (dx * dx + dy * dy < radius * radius) {
            f.state = 'approach'; G.target = f;
            f.nibbles = Math.round(rand(BAL.NIBBLE_MIN, BAL.NIBBLE_MAX + 0.49) + (f.sp.rarity >= 3 ? 1 : 0));
            emit('notice', { fish: f });
          }
        }
      } else if (f.state === 'approach') {
        if (!lineIn) { f.state = 'swim'; continue; }
        var ax = hook.x + 0.035 * (f.x > hook.x ? 1 : -1) - f.x, ay = hook.y - f.y;
        var d = Math.sqrt(ax * ax + ay * ay);
        f.dir = ax >= 0 ? 1 : -1;
        var sp = 0.09 * (NGO.hasGear('den') && NGO.isNight() ? 1.5 : 1);
        if (d < 0.01) { f.state = 'nibble'; f.t = 0; f.next = rand(BAL.NIBBLE_GAP[0], BAL.NIBBLE_GAP[1]); }
        else { f.x += ax / d * Math.min(d, sp * dt); f.y += ay / d * Math.min(d, sp * dt); }
      } else if (f.state === 'nibble') {
        if (!lineIn) { f.state = 'swim'; continue; }
        f.dir = hook.x >= f.x ? 1 : -1;
        if (f.t >= f.next) {
          f.t = 0;
          if (f.nibbles > 0) {
            f.nibbles--; f.next = rand(BAL.NIBBLE_GAP[0], BAL.NIBBLE_GAP[1]);
            emit('nibble');
          } else {
            f.state = 'bite'; f.t = 0;
            var win = BAL.BITE_WINDOW_BASE + (f.sp.zone === 0 && f.sp.rarity < 3 ? BAL.BITE_WINDOW_EASY_BONUS : 0);
            win *= Math.max(0.4, 1 - BAL.BITE_WINDOW_ZONE_CUT * f.sp.zone - BAL.BITE_WINDOW_RARE_CUT * (f.sp.rarity - 1));
            if (NGO.hasGear('phao')) win *= 1.4;
            f.window = win;
            emit('bite');
          }
        }
      } else if (f.state === 'bite') {
        if (!lineIn) { f.state = 'swim'; continue; }
        if (f.t > f.window) { scare(f); emit('miss', { late: true }); }
      } else if (f.state === 'flee') {
        f.x += f.dir * 0.4 * dt;
        f.alpha -= dt * 0.8;
        if (f.alpha <= 0 || f.x > 1.15 || f.x < -0.1) { G.fishes.splice(i, 1); continue; }
      } else if (f.state === 'leave') {
        f.x += 0.12 * dt; f.dir = 1;
        if (f.x > 1.12) { G.fishes.splice(i, 1); continue; }
      }
    }
    // Giữ đủ số cá trong nước
    G.spawnT -= dt;
    var alive = G.fishes.filter(function (x) { return x.state !== 'flee' && x.state !== 'hooked'; }).length;
    if (alive < BAL.FISH_PER_ZONE && G.spawnT <= 0) { spawnFish(false); G.spawnT = rand(1.5, 4); }
    // Thỉnh thoảng 1 con cá bơi đi (để cá mới tới), ưu tiên cá không hợp giờ/thời tiết
    G.leaveT -= dt;
    if (G.leaveT <= 0) {
      G.leaveT = rand(12, 22);
      var cand = G.fishes.filter(function (x) { return x.state === 'swim' && x !== G.target; });
      var bad = cand.filter(function (x) { return !NGO.fishAvailableNow(x.sp); });
      var pick = bad.length ? bad[0] : (cand.length && Math.random() < 0.5 ? cand[Math.floor(Math.random() * cand.length)] : null);
      if (pick) pick.state = 'leave';
    }
  }

  function scare(f) {
    f.state = 'flee'; f.dir = f.x > G.hook.x ? 1 : -1;
    if (G.target === f) G.target = null;
  }

  /* ---------------------- D. CÂU CÁ ---------------------- */
  function resetLine() {
    G.fs = 'idle'; G.target = null; G.reel = null; G.holding = false;
    G.fishes.forEach(function (f) { if (f.state === 'approach' || f.state === 'nibble' || f.state === 'bite') f.state = 'swim'; });
  }
  NGO.resetLine = resetLine;

  // Người chơi nhấn nút (chạm màn hình / Space / chuột)
  NGO.pressDown = function () {
    if (G.paused) return;
    switch (G.fs) {
      case 'idle':
        G.fs = 'charge'; G.power = 0; G.powerDir = 1; break;
      case 'sink':
        // dừng chìm ở độ sâu hiện tại
        if (G.target && G.target.state === 'bite') hookFish();
        else { G.fs = 'wait'; emit('stop'); }
        break;
      case 'wait':
        var t = G.target;
        if (t && t.state === 'bite') hookFish();
        else if (t && t.state === 'nibble') { scare(t); emit('miss', { early: true }); }
        else { G.fs = 'retrieve'; emit('retrieve'); }
        break;
      case 'reel':
        G.holding = true; break;
      case 'card':
        NGO.dismissCard(); break;
    }
  };
  NGO.pressUp = function () {
    if (G.fs === 'charge') {
      var dist = BAL.CAST_MIN_DIST + (BAL.CAST_MAX_DIST - BAL.CAST_MIN_DIST) * G.power;
      G.hook.tx = dist; G.hook.x = 0; G.hook.y = 0; G.flyT = 0;
      G.fs = 'fly'; emit('cast');
    }
    G.holding = false;
  };

  function hookFish() {
    var f = G.target, rod = NGO.rod(), z = NGO.zone();
    f.state = 'hooked';
    var strength = rod.strength * (NGO.hasGear('gang') ? 1.15 : 1);
    var power = f.sp.power * (0.75 + 0.5 * f.frac);
    var d0 = 4 + G.hook.x * z.width * 0.5 + G.hook.y * z.depth * 0.35;
    G.reel = {
      fish: f, r: power / strength, d: d0, d0: d0, t: 15,
      stamina: BAL.STAMINA_BASE + f.sp.power * BAL.STAMINA_PER_POWER,
      phase: 'calm', phaseT: rand(0.6, 1.2), slack: 0, time: 0,
      hx: G.hook.x, hy: G.hook.y
    };
    G.reel.staminaMax = G.reel.stamina;
    G.fs = 'reel'; G.holding = true;
    emit('hook', { fish: f });
  }

  // Lượng căng dây mục tiêu khi giữ nút. Vượt 100 nghĩa là giữ mãi sẽ đứt dây.
  NGO.holdTarget = function (R) {
    var mult = R.phase === 'thrash' ? BAL.PHASE_MULT.thrash * (1 + 0.3 * R.fish.sp.agility) : BAL.PHASE_MULT[R.phase];
    return BAL.HOLD_BASE + BAL.HOLD_PER_R * R.r * mult;
  };

  function updateReel(dt) {
    var R = G.reel, rod = NGO.rod(), sp = R.fish.sp;
    R.time += dt;
    // Đổi pha: bơi êm ↔ vùng vẫy; hết sức thì mệt
    R.phaseT -= dt;
    if (R.stamina <= 0 && R.phase !== 'tired') { R.phase = 'tired'; emit('tired'); }
    if (R.phaseT <= 0 && R.phase !== 'tired') {
      if (R.phase === 'thrash') {
        R.phase = 'calm'; R.phaseT = rand(BAL.CALM_MIN, BAL.CALM_MAX) * (1 - 0.4 * sp.agility);
      } else {
        R.phase = 'thrash'; R.phaseT = rand(BAL.THRASH_MIN, BAL.THRASH_MAX) * (0.6 + 0.6 * sp.agility);
        // cú giật bất ngờ: cá càng lì, càng khoẻ so với cần thì giật càng mạnh
        if (G.holding) R.t += BAL.DART_KICK * rand(0.4, 1.4) * sp.agility * Math.min(1.6, R.r);
        emit('thrash', { r: R.r });
      }
    }
    var mult = R.phase === 'thrash' ? BAL.PHASE_MULT.thrash * (1 + 0.3 * sp.agility) : BAL.PHASE_MULT[R.phase];
    if (G.holding) {
      var target = NGO.holdTarget(R);
      R.t += (target - R.t) * BAL.TENSION_RESPONSE * dt;
      var slow = Math.min(0.9, R.r * mult * 0.6) + (R.phase === 'thrash' ? BAL.REEL_THRASH_PENALTY * Math.min(1, R.r) : 0);
      R.d -= rod.reel * Math.max(0.12, 1 - slow) * dt;
      R.stamina -= dt * (0.3 + R.t / 100);
      R.slack = 0;
    } else {
      R.t -= BAL.TENSION_DROP * dt;
      if (R.t < 0) R.t = 0;
      R.d += BAL.RUN_SPEED * R.r * mult * dt;
      R.stamina -= BAL.STAMINA_DRAIN_RUN * mult * dt;
      if (R.t < 5) R.slack += dt; else R.slack = 0;
    }
    if (R.t >= BAL.TENSION_SNAP) return escape('snap');
    if (R.d >= rod.line) return escape('line');
    if (R.slack >= BAL.SLACK_ESCAPE_TIME) return escape('slack');
    if (R.d <= 0) return landFish();
  }

  function escape(why) {
    var f = G.reel.fish;
    G.save.stats.escaped++;
    f.state = 'flee'; f.alpha = 1; f.dir = 1; f.x = G.hook.x; f.y = G.hook.y;
    emit('escape', { why: why, fish: f });
    G.target = null; G.reel = null; G.holding = false;
    G.fs = 'idle';
  }

  // Tính cân nặng theo chiều dài và dáng cá
  NGO.weightKg = function (sp, cm) {
    var k = { ca: 1.2e-5, dai: 4e-6, det: 2e-5, tron: 3e-5, muc: 1e-5, tom: 2.5e-5, map: 1e-5 }[sp.shape] || 1.2e-5;
    return k * cm * cm * cm;
  };
  NGO.fishPrice = function (sp, frac) {
    var p = sp.price * (BAL.SIZE_PRICE_MIN + (BAL.SIZE_PRICE_MAX - BAL.SIZE_PRICE_MIN) * frac);
    if (G.save.weather === 'storm') p *= BAL.STORM_PRICE_MULT;
    return Math.max(1, Math.round(p));
  };

  function landFish() {
    var f = G.reel.fish, sp = f.sp, s = G.save;
    var i = G.fishes.indexOf(f); if (i >= 0) G.fishes.splice(i, 1);
    var cm = Math.round(f.size * 10) / 10, kg = NGO.weightKg(sp, cm);
    var isNew = !s.codex[sp.id];
    var prev = s.codex[sp.id] || { n: 0, max: 0, kg: 0 };
    var record = cm >= sp.min + (sp.max - sp.min) * BAL.RECORD_FRAC;
    var price = NGO.fishPrice(sp, f.frac);
    var bonus = isNew ? price * BAL.FIRST_CATCH_BONUS : 0;
    var best = cm > prev.max;
    s.codex[sp.id] = { n: prev.n + 1, max: Math.max(prev.max, cm), kg: Math.max(prev.kg, kg) };
    s.money += price + bonus;
    s.stats.caught++; s.stats.earned += price + bonus;
    if (NGO.isNight()) s.stats.nightCaught++;
    if (record) s.stats.records++;
    var c = G.lastCatch = { sp: sp, cm: cm, kg: kg, price: price, bonus: bonus, isNew: isNew, record: record, best: best && !isNew,
      fightSec: G.reel.time, night: NGO.isNight() };
    G.reel = null; G.target = null; G.holding = false;
    G.fs = 'card';
    questEvent('catch', c);
    emit('catch', c);
    NGO.saveGame();
  }

  NGO.dismissCard = function () { if (G.fs === 'card') { G.fs = 'idle'; G.lastCatch = null; emit('cardClose'); } };

  // Vòng cập nhật chính
  NGO.update = function (dt) {
    if (G.paused) return;
    var s = G.save;
    s.stats.playSec += dt;
    advanceClock(dt * 24 / BAL.DAY_LENGTH_SEC);
    // Thanh lực ném chạy qua lại
    if (G.fs === 'charge') {
      G.power += G.powerDir * BAL.CAST_CHARGE_SPEED * 2 * dt;
      if (G.power >= 1) { G.power = 1; G.powerDir = -1; }
      if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
    } else if (G.fs === 'fly') {
      G.flyT += dt / 0.6;
      G.hook.x = G.hook.tx * Math.min(1, G.flyT);
      if (G.flyT >= 1) { G.fs = 'sink'; G.hook.y = 0.02; emit('splash'); }
    } else if (G.fs === 'sink') {
      G.hook.y += dt / BAL.SINK_TIME_TO_BOTTOM;
      if (G.hook.y >= 0.97) { G.hook.y = 0.97; G.fs = 'wait'; emit('bottom'); }
    } else if (G.fs === 'retrieve') {
      G.hook.y -= dt * 1.2; G.hook.x -= dt * 0.9;
      if (G.hook.y <= 0) G.hook.y = 0;
      if (G.hook.x <= 0.02) resetLine();
    } else if (G.fs === 'reel') {
      updateReel(dt);
      if (G.reel) { // lưỡi câu đi dần về thuyền
        var p = Math.max(0, G.reel.d / G.reel.d0);
        G.hook.x = G.reel.hx * Math.min(1.25, p); G.hook.y = G.reel.hy * Math.min(1, p);
        var f = G.reel.fish; f.x = G.hook.x + 0.02; f.y = Math.max(0.02, G.hook.y);
        f.dir = 1;
      }
    }
    updateFishes(dt);
    G.saveT += dt;
    if (G.saveT > BAL.AUTOSAVE_SEC) { G.saveT = 0; NGO.saveGame(); }
  };

  /* ---------------------- E. KINH TẾ ---------------------- */
  // kind: rod | bait | veh | gear
  NGO.owns = function (kind, id) {
    var s = G.save;
    if (kind === 'rod') return s.rods.indexOf(+id) >= 0;
    if (kind === 'bait') return s.baits.indexOf(id) >= 0;
    if (kind === 'veh') return s.vehicle >= +id;
    if (kind === 'gear') return !!s.gear[id];
    return false;
  };
  NGO.itemOf = function (kind, id) {
    if (kind === 'rod') return NGO.RODS[+id];
    if (kind === 'bait') return NGO.BAIT_BY_ID[id];
    if (kind === 'veh') return NGO.VEHICLES[+id];
    if (kind === 'gear') return NGO.GEAR.filter(function (g) { return g.id === id; })[0];
  };
  NGO.canBuy = function (kind, id) {
    var it = NGO.itemOf(kind, id);
    if (!it || NGO.owns(kind, id)) return false;
    if (kind === 'veh' && +id !== G.save.vehicle + 1) return false; // mua phương tiện theo thứ tự
    return G.save.money >= it.price;
  };
  NGO.buy = function (kind, id) {
    if (!NGO.canBuy(kind, id)) return false;
    var s = G.save, it = NGO.itemOf(kind, id);
    s.money -= it.price;
    if (kind === 'rod') { s.rods.push(+id); s.rod = Math.max.apply(null, s.rods); }
    if (kind === 'bait') {
      s.baits.push(id);
      // chỉ tự đổi sang mồi mới nếu cá ở vùng đang đứng thích mồi đó
      if (NGO.FISH.some(function (f) { return f.zone === s.zone && f.rarity < 5 && f.baits.indexOf(id) >= 0; })) s.bait = id;
    }
    if (kind === 'veh') s.vehicle = +id;
    if (kind === 'gear') s.gear[id] = true;
    emit('buy', { kind: kind, id: id, item: it });
    questEvent('buy');
    NGO.saveGame();
    return true;
  };
  NGO.selectRod = function (id) { if (NGO.owns('rod', id) && G.fs !== 'reel') G.save.rod = +id; };
  NGO.selectBait = function (id) {
    if (!NGO.owns('bait', id) || G.fs === 'reel') return;
    G.save.bait = id;
    // đổi mồi thì cá đang rỉa bỏ đi
    if (G.target && !NGO.likesBait(G.target.sp)) { G.target.state = 'swim'; G.target = null; }
  };
  NGO.travel = function (zid) {
    var z = NGO.ZONES[zid];
    if (!z || G.save.vehicle < z.vehicle || G.fs === 'reel') return false;
    G.save.zone = zid;
    // Nếu không con cá nào ở vùng mới thích mồi đang dùng thì tự đổi sang mồi hợp nhất
    var fans = function (b) { return NGO.FISH.filter(function (f) { return f.zone === zid && f.rarity < 5 && f.baits.indexOf(b) >= 0; }).length; };
    if (!fans(G.save.bait)) {
      var best = G.save.bait;
      G.save.baits.forEach(function (b) { if (fans(b) > fans(best)) best = b; });
      G.save.bait = best;
    }
    G.fishes = []; resetLine();
    for (var i = 0; i < BAL.FISH_PER_ZONE; i++) spawnFish(true);
    emit('travel', { zone: z });
    NGO.saveGame();
    return true;
  };

  /* ---------------------- F. NHIỆM VỤ ---------------------- */
  // 3 nhiệm vụ chưa xong đầu tiên là nhiệm vụ đang làm
  NGO.activeQuests = function () {
    var out = [], q = G.save.quest;
    for (var i = 0; i < NGO.QUESTS.length && out.length < 3; i++) if (q.done.indexOf(i) < 0) out.push(i);
    return out;
  };
  NGO.questProgress = function (i) {
    var Q = NGO.QUESTS[i], s = G.save;
    if (Q.type === 'buy') { var p = Q.item.split(':'); return NGO.owns(p[0], p[1]) ? 1 : 0; }
    if (Q.type === 'codex') return Q.zone < 0 ? NGO.zoneCodexCount(-1) : NGO.FISH.filter(function (f) { return f.zone === Q.zone && f.rarity < 5 && s.codex[f.id]; }).length;
    if (Q.type === 'legend') return s.codex[Q.fish] ? 1 : 0;
    return s.quest.prog[i] || 0;
  };
  function questEvent(kind, c) {
    var s = G.save, act = NGO.activeQuests();
    act.forEach(function (i) {
      var Q = NGO.QUESTS[i], hit = false;
      if (kind === 'catch') {
        if (Q.type === 'catch') hit = [].concat(Q.fish).indexOf(c.sp.id) >= 0;
        if (Q.type === 'zone') hit = c.sp.zone === Q.zone;
        if (Q.type === 'kg') hit = c.kg >= Q.kg;
        if (Q.type === 'night') hit = c.night;
        if (Q.type === 'rarity') hit = c.sp.rarity >= Q.r;
        if (Q.type === 'record') hit = c.record;
      }
      if (hit) s.quest.prog[i] = (s.quest.prog[i] || 0) + 1;
    });
    checkQuests();
  }
  function checkQuests() {
    var s = G.save, changed = true;
    while (changed) {
      changed = false;
      NGO.activeQuests().forEach(function (i) {
        var Q = NGO.QUESTS[i];
        if (NGO.questProgress(i) >= Q.n && s.quest.done.indexOf(i) < 0) {
          s.quest.done.push(i);
          s.money += Q.reward; s.stats.earned += Q.reward;
          emit('quest', { q: Q, i: i });
          changed = true;
        }
      });
    }
  }
  NGO.checkQuests = checkQuests;

  /* ---------------------- G. LƯU / TẢI ---------------------- */
  NGO.storage = null; // gán localStorage ở main.js (node test thì để null)
  NGO.saveGame = function () {
    if (!NGO.storage) return;
    try { NGO.storage.setItem(BAL.SAVE_KEY, JSON.stringify(G.save)); } catch (e) { /* bỏ qua */ }
  };
  NGO.loadGame = function () {
    var base = NGO.newSave(), data = null;
    if (NGO.storage) {
      try { data = JSON.parse(NGO.storage.getItem(BAL.SAVE_KEY) || 'null'); } catch (e) { data = null; }
    }
    if (data && typeof data === 'object') {
      for (var k in base) if (data[k] === undefined) data[k] = base[k];
      data.stats = Object.assign(base.stats, data.stats || {});
      data.settings = Object.assign(base.settings, data.settings || {});
      G.save = data;
    } else G.save = base;
    G.fishes = []; resetLine();
    for (var i = 0; i < BAL.FISH_PER_ZONE; i++) spawnFish(true);
    return G.save;
  };
  NGO.resetGame = function () {
    if (NGO.storage) try { NGO.storage.removeItem(BAL.SAVE_KEY); } catch (e) { }
    NGO.loadGame();
  };
})();
