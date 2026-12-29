/* =====================================================================
   LOGIC TRẬN ĐẤU (không dùng canvas, chạy được cả trong node để thử)
   ---------------------------------------------------------------------
   CB.newGame(profile, idx, settings) → S (trạng thái trận)
   CB.update(S, dt, inp)              → cập nhật 1 khung hình
   inp = { mx, my, aimAng, fire, transform, skill:[b,b], mash }
   ===================================================================== */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var CB = root.CB;
  var BAL = CB.BAL;
  var TAU = Math.PI * 2;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function angDiff(a, b) { var d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }
  function turn(a, target, max) { var d = angDiff(a, target); return a + clamp(d, -max, max); }
  function emit(S, o) { if (S.ev.length < 400) S.ev.push(o); }
  CB.angDiff = angDiff;

  /* ==================================================================
     TẠO TRẬN
     ================================================================== */
  CB.newGame = function (profile, idx, settings) {
    var f = profile.faction;
    var lv = CB.LEVELS[f][idx];
    var map = CB.buildMap(f, idx);
    var st = CB.playerStats(profile);
    var S = {
      faction: f, idx: idx, lv: lv, map: map, st: st,
      mode: BAL.modes[settings.diff] || BAL.modes.thuong, diff: settings.diff,
      auto: !!settings.auto,
      curve: BAL.curve[idx], need: BAL.need[idx],
      t: 0, phase: 'fight', endT: 0, ev: [], nextId: 1,
      enemies: [], pb: [], eb: [], fx: [], allies: [], pickups: [],
      orange: 0, spawnT: 1.2, flowT: 0, bossTotal: 0,
      ctrlNext: f === 'hg' ? BAL.controlEvery * 0.75 : 1e9,
      stats: { kills: 0, bolts: 0, dmgTaken: 0, time: 0, ctrl: 0, revived: false, bossTime: 0, src: {} },
      shake: 0, slowT: 0, cine: null, banner: { text: lv.name, t: 2.5 }, giantCount: 0,
      bossList: []
    };
    S.p = {
      x: map.W / 2, y: map.H / 2, r: BAL.playerRadius, hp: st.maxHp, maxHp: st.maxHp,
      form: 'robot', veh: profile.equip.veh || 'racer', transT: 0, transCd: 0,
      heading: -Math.PI / 2, aim: -Math.PI / 2, vx: 0, vy: 0, speed: 0,
      fireT: 0, iT: 1.0, shield: 0, shieldT: 0, healT: 0,
      skills: profile.equip.s.slice(0, 2), cd: [0, 0],
      giantT: 0, stompT: 0, ctrlT: 0, walk: 0, revived: false, ram: false
    };
    // vài con địch ban đầu
    for (var i = 0; i < 3; i++) spawnOne(S, pickType(S));
    CB.flowField(map, S.p.x, S.p.y);
    return S;
  };

  /* ==================================================================
     VÒNG CẬP NHẬT
     ================================================================== */
  CB.update = function (S, dt, inp) {
    dt = Math.min(dt, 0.05);
    if (S.slowT > 0) { S.slowT -= dt; dt *= 0.35; }
    S.t += dt;
    if (S.banner && S.banner.t > 0) S.banner.t -= dt;
    S.shake = Math.max(0, S.shake - dt * 30);

    if (S.phase === 'win' || S.phase === 'lose') {
      S.endT += dt;
      updateFx(S, dt, true);
      updatePickups(S, dt, true);
      return;
    }
    if (S.phase === 'cine') { updateCine(S, dt, inp); return; }

    S.stats.time += dt;
    if (S.phase === 'boss') S.stats.bossTime += dt;

    // tìm đường cho quân địch
    S.flowT -= dt;
    if (S.flowT <= 0) { S.flowT = 0.3; CB.flowField(S.map, S.p.x, S.p.y); }

    updatePlayer(S, dt, inp);
    updateControl(S, dt);
    spawnTick(S, dt);
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (!e.dead) { if (e.boss) updateBoss(S, e, dt); else updateEnemy(S, e, dt); }
    }
    separate(S);
    updateBullets(S, dt);
    updateFx(S, dt, false);
    updateAllies(S, dt);
    updatePickups(S, dt, false);
    S.enemies = S.enemies.filter(function (e) { return !e.dead; });

    // vạch cam đầy → khổng lồ
    if (S.phase === 'fight' && S.orange >= S.need) {
      if (S.lv.final) startCine(S); else beginBoss(S);
    } else if (S.phase === 'boss' && S.p.giantT <= 0 && S.orange >= S.need * 0.8) {
      activateGiant(S);
    }
    // thắng khi hạ hết trùm
    if (S.phase === 'boss' && S.bossList.length && S.bossList.every(function (b) { return b.dead; })) win(S);
  };

  /* ==================================================================
     NGƯỜI CHƠI
     ================================================================== */
  function updatePlayer(S, dt, inp) {
    var p = S.p, st = S.st, map = S.map;
    p.iT -= dt; p.transCd -= dt; p.fireT -= dt; p.cd[0] -= dt; p.cd[1] -= dt;
    if (p.transT > 0) p.transT -= dt;
    if (p.shieldT > 0) { p.shieldT -= dt; if (p.shieldT <= 0) p.shield = 0; }
    if (p.healT > 0) { p.healT -= dt; p.hp = Math.min(p.maxHp, p.hp + p.maxHp * 0.1 * dt); }
    var giant = p.giantT > 0;

    // Bị Xiềng Điều Khiển: đứng khựng, bấm để phá
    if (p.ctrlT > 0) {
      p.ctrlT -= dt;
      if (inp.mash || inp.transform) { p.ctrlT -= BAL.controlMashCut; emit(S, { t: 'mash', x: p.x, y: p.y }); }
      p.vx *= 0.8; p.vy *= 0.8; p.speed = 0;
      if (p.ctrlT <= 0) emit(S, { t: 'unchain', x: p.x, y: p.y });
      return;
    }

    // Biến hình
    if (inp.transform && p.transCd <= 0 && !giant) {
      p.form = p.form === 'robot' ? 'veh' : 'robot';
      p.transT = BAL.transformTime; p.transCd = BAL.transformCooldown;
      emit(S, { t: 'transform', x: p.x, y: p.y, form: p.form });
    }
    var V = CB.VEHICLES[p.veh];
    var inVeh = p.form === 'veh' && !giant;
    var fly = (inVeh && V.fly) || giant;

    // Vùng nguy hiểm dưới chân
    var onSand = false, onLava = false, onElec = false;
    for (var i = 0; i < map.hazards.length; i++) {
      var h = map.hazards[i];
      if (h.type === 'elec') { if (CB.pointInRect(p.x, p.y, h) && elecOn(S, h)) onElec = true; }
      else if (Math.hypot(p.x - h.x, p.y - h.y) < h.r) { if (h.type === 'sand') onSand = true; else onLava = true; }
    }

    // Di chuyển
    var spd = st.speed * (inVeh ? V.spd : 1) * (giant ? 0.9 : 1);
    if (onSand && !fly) spd *= 0.55;
    var mx = inp.mx || 0, my = inp.my || 0, mag = Math.hypot(mx, my);
    if (mag > 1) { mx /= mag; my /= mag; mag = 1; }
    var acc = inVeh ? 6 : 14;
    p.vx += (mx * spd - p.vx) * Math.min(1, dt * acc);
    p.vy += (my * spd - p.vy) * Math.min(1, dt * acc);
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.speed = Math.hypot(p.vx, p.vy);
    if (p.speed > 25) {
      var mv = Math.atan2(p.vy, p.vx);
      p.heading = inVeh ? turn(p.heading, mv, dt * 9) : mv;
      p.walk += p.speed * dt * 0.06;
    }
    if (!fly) {
      if (CB.pushOut(p, p.r, map.ground) && inVeh && p.speed > 200) { S.shake += 1; }
    }
    p.x = clamp(p.x, p.r, map.W - p.r);
    p.y = clamp(p.y, p.r, map.H - p.r);

    if (onLava && !fly) hurtPlayer(S, BAL.lavaDps * (0.6 + 0.4 * BAL.dmgCurve[S.idx]) * dt, 'dot-lava');
    if (onElec && !fly) hurtPlayer(S, BAL.elecDps * (0.6 + 0.4 * BAL.dmgCurve[S.idx]) * dt, 'dot-elec');

    // Húc (khi ở dạng xe)
    p.ram = inVeh && p.speed > 110;
    if (p.ram) {
      for (i = 0; i < S.enemies.length; i++) {
        var e = S.enemies[i];
        if (e.dead || (e.ramCd || 0) > S.t) continue;
        if (Math.hypot(e.x - p.x, e.y - p.y) < e.r + p.r + 4) {
          var dmg = 24 * st.ramMul * V.ram * st.dmgMul * Math.min(1.2, p.speed / (st.speed * V.spd));
          if (e.boss) dmg *= 0.6;
          hurtEnemy(S, e, dmg, { ram: true });
          e.ramCd = S.t + 0.35;
          if (!e.boss) { var ka = Math.atan2(e.y - p.y, e.x - p.x); e.vx += Math.cos(ka) * 320; e.vy += Math.sin(ka) * 320; e.stun = Math.max(e.stun, 0.25); }
          emit(S, { t: 'ram', x: (e.x + p.x) / 2, y: (e.y + p.y) / 2 });
          S.shake += 2;
        }
      }
    }

    // Ngắm
    var aimR = BAL.autoAimRange * (giant ? 1.5 : 1);
    var target = nearestEnemy(S, p.x, p.y, aimR);
    // ưu tiên ngắm trùm nếu không có lính nào quá gần
    if (target && !target.boss && S.phase === 'boss') {
      var dn = Math.hypot(target.x - p.x, target.y - p.y);
      if (dn > 200 + p.r) {
        for (var bi = 0; bi < S.bossList.length; bi++) {
          var bb = S.bossList[bi];
          if (!bb.dead && Math.hypot(bb.x - p.x, bb.y - p.y) < aimR + bb.r) { target = bb; break; }
        }
      }
    }
    var manualFire = !!inp.fire;
    if (manualFire && inp.aimAng != null) p.aim = inp.aimAng;
    else if (S.auto && target) p.aim = Math.atan2(target.y - p.y, target.x - p.x);
    else if (inp.aimAng != null) p.aim = inp.aimAng;
    else if (p.speed > 25) p.aim = p.heading;
    var wantFire = manualFire || (S.auto && !!target);
    if (wantFire && p.fireT <= 0) fireWeapon(S, inVeh ? V : null, giant);

    // Kỹ năng
    var sk = inp.skill || [];
    for (i = 0; i < 2; i++) if (sk[i] && p.skills[i] && p.cd[i] <= 0) useSkill(S, i, p.skills[i]);

    // Khổng lồ
    if (giant) {
      p.giantT -= dt; p.stompT -= dt;
      if (p.stompT <= 0) {
        p.stompT = BAL.giantStompEvery;
        areaDamage(S, p.x, p.y, BAL.giantStompRadius, BAL.giantStompDmg * st.dmgMul * st.giantDmg / BAL.giantDmgMul, 260);
        emit(S, { t: 'stomp', x: p.x, y: p.y, r: BAL.giantStompRadius });
        S.shake += 4;
      }
      if (p.giantT <= 0) endGiant(S);
    }
  }

  function elecOn(S, h) { return ((S.t + h.phase) % 4) < 1.6; }
  CB.elecOn = elecOn;

  function fireWeapon(S, V, giant) {
    var p = S.p, st = S.st;
    var a = p.aim, base = BAL.shotDamage * st.dmgMul;
    var ox = p.x + Math.cos(a) * (p.r + 4), oy = p.y + Math.sin(a) * (p.r + 4);
    if (giant) {
      p.fireT = 1 / BAL.giantShotRate;
      // viên giữa mạnh, 2 viên chéo yếu hơn
      addPB(S, ox, oy, a, 760, base * st.giantDmg, 10, 0.9, 1 + st.pierce, 'giant');
      addPB(S, ox, oy, a - 0.16, 760, base * st.giantDmg * BAL.giantSideMul, 7, 0.8, st.pierce, 'giant');
      addPB(S, ox, oy, a + 0.16, 760, base * st.giantDmg * BAL.giantSideMul, 7, 0.8, st.pierce, 'giant');
    } else if (!V) {
      p.fireT = 1 / st.rate;
      addPB(S, ox, oy, a + rand(-0.03, 0.03), BAL.shotSpeed, base, 5, BAL.shotLife, st.pierce, 'bolt');
      if (st.triple > 0) {
        addPB(S, ox, oy, a - 0.22, BAL.shotSpeed, base * st.triple, 4, BAL.shotLife * 0.85, st.pierce, 'bolt');
        addPB(S, ox, oy, a + 0.22, BAL.shotSpeed, base * st.triple, 4, BAL.shotLife * 0.85, st.pierce, 'bolt');
      }
    } else if (V.gun === 'twin') {
      p.fireT = 1 / (st.rate * 1.2);
      var nx = Math.cos(a + Math.PI / 2) * 9, ny = Math.sin(a + Math.PI / 2) * 9;
      addPB(S, ox + nx, oy + ny, a, 720, base * 0.6, 4, 0.7, st.pierce, 'twin');
      addPB(S, ox - nx, oy - ny, a, 720, base * 0.6, 4, 0.7, st.pierce, 'twin');
    } else if (V.gun === 'cannon') {
      p.fireT = 1 / 1.5;
      var b = addPB(S, ox, oy, a, 540, base * 2.4, 7, 0.9, 0, 'shell');
      b.blast = 75;
    } else {
      return; // xe đua / xe tải không bắn
    }
    emit(S, { t: 'muzzle', x: ox, y: oy, a: a, giant: giant });
  }

  function addPB(S, x, y, a, spd, dmg, r, life, pierce, kind) {
    var b = { x: x, y: y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg: dmg, r: r, life: life, pierce: pierce, kind: kind, hits: [] };
    S.pb.push(b);
    return b;
  }

  function useSkill(S, i, key) {
    var p = S.p, st = S.st, D = CB.SKILLS[key];
    p.cd[i] = D.cd;
    emit(S, { t: 'skill', key: key, x: p.x, y: p.y });
    switch (key) {
      case 'missiles':
        for (var k = 0; k < 6; k++) {
          var a = p.aim + (k - 2.5) * 0.45;
          var m = addPB(S, p.x, p.y, a, 330, 24 * st.dmgMul, 6, 3.0, 0, 'missile');
          m.turn = 6;
        }
        break;
      case 'shield':
        p.shield = 60 * p.maxHp / 100; p.shieldT = 5; break;
      case 'shock':
        areaDamage(S, p.x, p.y, 190 + p.r, 40 * st.dmgMul, 340);
        S.eb = S.eb.filter(function (b) { return Math.hypot(b.x - p.x, b.y - p.y) > 200 + p.r; });
        emit(S, { t: 'stomp', x: p.x, y: p.y, r: 190 + p.r, col: 'skill' });
        S.shake += 4;
        break;
      case 'emp':
        var tx = clamp(p.x + Math.cos(p.aim) * 260, 20, S.map.W - 20), ty = clamp(p.y + Math.sin(p.aim) * 260, 20, S.map.H - 20);
        S.fx.push({ kind: 'emp', x0: p.x, y0: p.y, x: tx, y: ty, t: 0, T: 0.45, r: 150 });
        break;
      case 'turret':
        S.allies.push({ x: p.x + Math.cos(p.aim + Math.PI) * 30, y: p.y + Math.sin(p.aim + Math.PI) * 30, t: 10, fireT: 0, aim: p.aim });
        break;
      case 'heal':
        p.healT = 3; break;
    }
  }

  function activateGiant(S) {
    var p = S.p;
    p.giantT = S.st.giantDur;
    p.form = 'robot';
    p.r = BAL.playerRadius * BAL.giantScale;
    p.stompT = 0.6; p.iT = 1;
    p.ctrlT = 0;
    S.orange = 0;
    S.slowT = 0.7;
    S.giantCount++;
    emit(S, { t: 'giant', x: p.x, y: p.y });
    S.shake += 10;
  }
  function endGiant(S) {
    var p = S.p;
    p.giantT = 0; p.r = BAL.playerRadius;
    CB.pushOut(p, p.r, S.map.ground);
    emit(S, { t: 'giantEnd', x: p.x, y: p.y });
  }
  CB.activateGiant = activateGiant;

  function updateControl(S, dt) {
    if (S.faction !== 'hg' || S.p.giantT > 0) return;
    S.ctrlNext -= dt;
    if (S.ctrlNext <= 0) {
      S.ctrlNext = BAL.controlEvery * rand(0.8, 1.2);
      S.p.ctrlT = BAL.controlTime * Math.max(0.35, 1 - BAL.controlShrinkPerLevel * S.idx);
      S.stats.ctrl++;
      emit(S, { t: 'ctrl', x: S.p.x, y: S.p.y });
    }
  }

  /* ---------- Sát thương lên người chơi ---------- */
  function hurtPlayer(S, dmg, kind) {
    if (S.phase !== 'fight' && S.phase !== 'boss') return;
    var p = S.p, dot = !!kind && kind.indexOf('dot') === 0;
    if (!dot && p.iT > 0) return;
    var V = CB.VEHICLES[p.veh];
    var mul = 1;
    if (p.giantT > 0) mul *= BAL.giantDmgTaken;
    else if (p.form === 'veh') mul *= V.armor;
    var d = dmg * mul;
    if (p.shield > 0) { var ab = Math.min(p.shield, d); p.shield -= ab; d -= ab; if (!dot) emit(S, { t: 'shieldHit', x: p.x, y: p.y }); }
    if (d <= 0) { if (!dot) p.iT = BAL.hurtInvuln * 0.5; return; }
    p.hp -= d; S.stats.dmgTaken += d;
    var sk = kind || 'khac'; S.stats.src[sk] = (S.stats.src[sk] || 0) + d;
    if (!dot) { p.iT = BAL.hurtInvuln; emit(S, { t: 'phit', x: p.x, y: p.y, d: d }); S.shake += Math.min(7, 2 + d * 0.25); }
    if (p.hp <= 0) {
      if (S.faction === 'hv' && !p.revived) {
        p.revived = true; S.stats.revived = true;
        p.hp = p.maxHp * BAL.coreReviveHP; p.iT = 2.0;
        areaDamage(S, p.x, p.y, 280, BAL.coreBlastDmg * S.st.dmgMul, 420);
        S.eb.length = 0;
        emit(S, { t: 'core', x: p.x, y: p.y });
        S.shake += 10; S.slowT = 0.6;
      } else {
        p.hp = 0;
        S.phase = 'lose'; S.endT = 0;
        emit(S, { t: 'lose', x: p.x, y: p.y });
        S.shake += 12;
      }
    }
  }
  CB.hurtPlayer = hurtPlayer;

  /* ---------- Sát thương lên địch ---------- */
  function hurtEnemy(S, e, dmg, src) {
    if (e.dead || (e.invT || 0) > 0) return;
    src = src || {};
    if (e.D && e.D.shield && src.dirA != null && !src.giant) {
      if (Math.abs(angDiff(src.dirA + Math.PI, e.face)) < 1.0) { dmg *= 0.12; emit(S, { t: 'block', x: e.x, y: e.y }); }
    }
    if (e.boss && e.st === 'stunned') dmg *= 2;
    e.hp -= dmg; e.flash = 0.08;
    if (S.p.giantT <= 0 && (S.phase === 'fight' || S.phase === 'boss'))
      S.orange += dmg * BAL.orangePerDamage * S.st.orangeMul * (S.phase === 'boss' ? BAL.bossOrangeMul : 1);
    if (e.hp <= 0) killEnemy(S, e, true);
  }
  CB.hurtEnemy = hurtEnemy;

  function killEnemy(S, e, reward) {
    if (e.dead) return;
    e.dead = true; e.hp = 0;
    emit(S, { t: 'kill', x: e.x, y: e.y, r: e.r, boss: !!e.boss, type: e.type || e.key });
    if (!reward) return;
    S.stats.kills++;
    var D = e.D || {};
    if (S.p.giantT <= 0 && (S.phase === 'fight' || S.phase === 'boss')) {
      var o = (D.orange || 0) * BAL.orangeKillMul * S.st.orangeMul * (e.elite ? 2 : 1);
      if (S.phase === 'boss') o *= BAL.bossOrangeMul;
      S.orange += o;
    }
    var bolts = Math.round((D.bolts || 1) * (e.elite ? 3 : 1));
    var n = Math.min(e.boss ? 10 : 4, bolts);
    for (var k = 0; k < n; k++) {
      var a = rand(0, TAU), s = rand(40, e.boss ? 260 : 120);
      S.pickups.push({ kind: 'bolt', x: e.x, y: e.y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, v: bolts / n, t: 0 });
    }
    if (!e.boss && Math.random() < BAL.healDropChance) S.pickups.push({ kind: 'heal', x: e.x, y: e.y, vx: 0, vy: 0, v: 1, t: 0 });
    if (e.boss) { S.shake += 14; S.slowT = 0.5; emit(S, { t: 'bossdown', x: e.x, y: e.y, r: e.r }); }
  }

  function areaDamage(S, x, y, r, dmg, knock) {
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.dead) continue;
      var d = Math.hypot(e.x - x, e.y - y);
      if (d < r + e.r) {
        hurtEnemy(S, e, dmg, { area: true, giant: true });
        if (knock && !e.boss && d > 1) { e.vx += (e.x - x) / d * knock; e.vy += (e.y - y) / d * knock; e.stun = Math.max(e.stun, 0.3); }
      }
    }
  }

  function nearestEnemy(S, x, y, range) {
    var best = null, bd = range * range;
    for (var i = 0; i < S.enemies.length; i++) {
      var e = S.enemies[i];
      if (e.dead) continue;
      var dx = e.x - x, dy = e.y - y, d = dx * dx + dy * dy - e.r * e.r;
      if (d < bd) { bd = d; best = e; }
    }
    return best;
  }
  CB.nearestEnemy = nearestEnemy;

  /* ==================================================================
     SINH QUÁI
     ================================================================== */
  function pickType(S) {
    var list = CB.ENEMY_UNLOCK[S.idx], tot = 0, i;
    for (i = 0; i < list.length; i++) tot += CB.ENEMY_WEIGHT[list[i]];
    var r = Math.random() * tot;
    for (i = 0; i < list.length; i++) { r -= CB.ENEMY_WEIGHT[list[i]]; if (r <= 0) return list[i]; }
    return list[0];
  }
  function spawnTick(S, dt) {
    var c = S.curve * S.mode.spawn;
    var maxAlive = BAL.maxAliveBase + BAL.maxAlivePerCurve * c;
    var interval = BAL.spawnInterval / (0.6 + 0.4 * c);
    if (S.phase === 'boss') { maxAlive *= 0.5; interval /= BAL.bossSpawnMul; }
    S.spawnT -= dt;
    if (S.spawnT > 0) return;
    S.spawnT = interval * rand(0.8, 1.2);
    var alive = 0;
    for (var i = 0; i < S.enemies.length; i++) if (!S.enemies[i].dead && !S.enemies[i].boss) alive++;
    var group = 1 + Math.floor(Math.random() * Math.min(BAL.spawnGroupMax, 1 + c * 1.2));
    for (var g = 0; g < group && alive < maxAlive; g++, alive++) spawnOne(S, pickType(S));
  }
  function freeSpot(S, minD, maxD, fly) {
    var p = S.p, map = S.map;
    for (var k = 0; k < 30; k++) {
      var a = rand(0, TAU), d = rand(minD, maxD);
      var x = p.x + Math.cos(a) * d, y = p.y + Math.sin(a) * d;
      if (x < 50 || y < 50 || x > map.W - 50 || y > map.H - 50) continue;
      if (!fly) {
        var bad = false;
        for (var i = 0; i < map.ground.length; i++) if (CB.pointInRect(x, y, map.ground[i], 30)) { bad = true; break; }
        if (bad || !CB.cellReachable(map, x, y)) continue;
      }
      return { x: x, y: y };
    }
    return null;
  }
  function spawnOne(S, type, x, y, elite) {
    var D = CB.ENEMIES[type];
    if (x == null) {
      var spot = freeSpot(S, 480, 760, D.fly);
      if (!spot) spot = freeSpot(S, 300, 900, D.fly);
      if (!spot) return null;
      x = spot.x; y = spot.y;
    }
    if (elite == null) elite = S.idx >= 3 && Math.random() < BAL.eliteChance;
    var c = S.curve, m = S.mode;
    var e = {
      id: S.nextId++, type: type, D: D, x: x, y: y,
      r: D.r * (elite ? 1.3 : 1),
      hp: D.hp * c * m.hp * (elite ? 2.2 : 1),
      dmg: D.dmg * BAL.dmgCurve[S.idx] * m.dmg * (elite ? 1.3 : 1),
      spd: D.spd * (1 + BAL.enemySpeedPerCurve * (c - 1)),
      ai: D.ai, fly: !!D.fly, elite: elite,
      face: 0, vx: 0, vy: 0, t: rand(0, 3), atk: rand(0.8, D.fire || 2.5),
      st: 'move', stT: 0, stun: 0, contactCd: 0, flash: 0, dir: Math.random() < 0.5 ? 1 : -1, spawnT: 0.4
    };
    e.maxHp = e.hp;
    e.face = Math.atan2(S.p.y - y, S.p.x - x);
    S.enemies.push(e);
    return e;
  }
  CB.spawnOne = spawnOne;

  /* ==================================================================
     QUÂN ĐỊCH THƯỜNG
     ================================================================== */
  function pathAngle(S, e) {
    if (e.fly) return Math.atan2(S.p.y - e.y, S.p.x - e.x);
    var a = CB.flowDir(S.map, e.x, e.y);
    return a == null ? Math.atan2(S.p.y - e.y, S.p.x - e.x) : a;
  }
  function enemyShoot(S, e, a, spd, dmg, r) {
    S.eb.push({ x: e.x + Math.cos(a) * e.r, y: e.y + Math.sin(a) * e.r, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, dmg: dmg, r: r || 6, life: 3 });
  }

  function updateEnemy(S, e, dt) {
    var p = S.p, D = e.D;
    e.t += dt; e.flash -= dt; e.contactCd -= dt;
    if (e.spawnT > 0) e.spawnT -= dt;
    if (e.invT > 0) e.invT -= dt;
    var dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    var want = 0, dir = a, fireRate = 0.8 + 0.2 * S.curve;

    if (e.stun > 0) {
      e.stun -= dt;
      e.vx *= Math.pow(0.02, dt); e.vy *= Math.pow(0.02, dt);
      moveEnemy(S, e, dt);
      return;
    }
    switch (e.ai) {
      case 'chase':
        dir = pathAngle(S, e); want = e.spd;
        e.face = D.shield ? turn(e.face, a, dt * 2.6) : a;
        break;
      case 'kite':
        if (d > D.range * 0.85) { dir = pathAngle(S, e); want = e.spd; }
        else if (d < D.range * 0.5) { dir = a + Math.PI; want = e.spd * 0.8; }
        else { dir = a + Math.PI / 2 * e.dir; want = e.spd * 0.5; }
        e.face = a;
        e.atk -= dt * fireRate;
        if (e.atk <= 0 && d < D.range + 80) { e.atk = D.fire * rand(0.8, 1.2); enemyShoot(S, e, a + rand(-0.06, 0.06), D.bspd, e.dmg, 6); }
        break;
      case 'bomber':
        if (e.st === 'fuse') {
          e.stT -= dt;
          if (e.stT <= 0) {
            if (Math.hypot(p.x - e.x, p.y - e.y) < D.blast + p.r) hurtPlayer(S, e.dmg, 'bomb');
            emit(S, { t: 'boom', x: e.x, y: e.y, r: D.blast });
            killEnemy(S, e, false);
            return;
          }
        } else {
          dir = pathAngle(S, e); want = e.spd; e.face = a;
          if (d < e.r + p.r + 16) { e.st = 'fuse'; e.stT = 0.45; }
        }
        break;
      case 'orbit':
        var oa = e.t * 0.7 * e.dir + e.id;
        var tx = p.x + Math.cos(oa) * 240, ty = p.y + Math.sin(oa) * 240;
        dir = Math.atan2(ty - e.y, tx - e.x); want = e.spd * Math.min(1, Math.hypot(tx - e.x, ty - e.y) / 60 + 0.3);
        e.face = a;
        e.atk -= dt * fireRate;
        if (e.atk <= 0 && d < 520) { e.atk = D.fire * rand(0.8, 1.2); enemyShoot(S, e, a, D.bspd, e.dmg, 5); }
        break;
      case 'mortar':
        if (d > 470) { dir = pathAngle(S, e); want = e.spd; }
        else if (d < 300) { dir = a + Math.PI; want = e.spd; }
        e.face = a;
        e.atk -= dt * fireRate;
        if (e.atk <= 0 && d < 620) {
          e.atk = D.fire * rand(0.85, 1.15);
          S.fx.push({ kind: 'shell', x0: e.x, y0: e.y, x: p.x + p.vx * 0.6, y: p.y + p.vy * 0.6, t: 0, T: 1.3, r: D.blast, dmg: e.dmg });
        }
        break;
      case 'charger':
        e.atk -= dt;
        if (e.st === 'move') {
          dir = pathAngle(S, e); want = e.spd; e.face = a;
          if (d < 340 && e.atk <= 0) {
            e.st = 'wind'; e.stT = 0.7; e.lockA = a;
            S.fx.push({ kind: 'tele', x: e.x, y: e.y, a: a, len: 440, w: e.r * 2, t: 0, T: 0.7, owner: e });
          }
        } else if (e.st === 'wind') {
          e.stT -= dt; e.face = e.lockA; want = 0;
          if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.7; }
        } else if (e.st === 'dash') {
          e.stT -= dt;
          e.vx = Math.cos(e.lockA) * 520; e.vy = Math.sin(e.lockA) * 520;
          var hitW = moveEnemy(S, e, dt, true);
          if (hitW) { e.st = 'move'; e.stun = 1.0; e.atk = 2.6; emit(S, { t: 'boom', x: e.x, y: e.y, r: 25, small: true }); }
          else if (e.stT <= 0) { e.st = 'move'; e.atk = 2.4; }
          contact(S, e, d, 1);
          return;
        }
        break;
      case 'sniper':
        if (e.st === 'aim') {
          e.stT -= dt; want = 0;
          if (e.stT > 0.4) e.face = turn(e.face, a, dt * 3);
          if (e.stT <= 0) {
            e.st = 'move';
            var len = CB.rayLen(e.x, e.y, e.face, 1000, S.map.walls);
            var ex = e.x + Math.cos(e.face) * len, ey = e.y + Math.sin(e.face) * len;
            if (CB.segDist(p.x, p.y, e.x, e.y, ex, ey) < p.r + 7) hurtPlayer(S, e.dmg, 'laser');
            S.fx.push({ kind: 'laser', x: e.x, y: e.y, a: e.face, len: len, w: 7, t: 0, T: 0.22 });
          }
        } else {
          if (d > 520) { dir = pathAngle(S, e); want = e.spd; }
          else if (d < 330) { dir = a + Math.PI; want = e.spd; }
          else { dir = a + Math.PI / 2 * e.dir; want = e.spd * 0.4; }
          e.face = a;
          e.atk -= dt * fireRate;
          if (e.atk <= 0 && d < 700) { e.atk = D.fire * rand(0.8, 1.2); e.st = 'aim'; e.stT = 1.25; }
        }
        break;
      case 'engineer':
        if (d > 380) { dir = pathAngle(S, e); want = e.spd; }
        else if (d < 250) { dir = a + Math.PI; want = e.spd; }
        else { dir = a + Math.PI / 2 * e.dir; want = e.spd * 0.4; }
        e.face = a;
        for (var i = 0; i < S.enemies.length; i++) {
          var o = S.enemies[i];
          if (o !== e && !o.dead && !o.boss && o.hp < o.maxHp && Math.hypot(o.x - e.x, o.y - e.y) < 170) o.hp = Math.min(o.maxHp, o.hp + 8 * S.curve * dt);
        }
        e.atk -= dt;
        if (e.atk <= 0) {
          e.atk = 9;
          var nT = 0;
          for (i = 0; i < S.enemies.length; i++) if (S.enemies[i].type === 'turret' && !S.enemies[i].dead) nT++;
          if (nT < 5) {
            var tx2 = e.x + Math.cos(a + Math.PI) * 40, ty2 = e.y + Math.sin(a + Math.PI) * 40;
            var tt = spawnOne(S, 'turret', tx2, ty2, false);
            if (tt) { CB.pushOut(tt, tt.r, S.map.ground); emit(S, { t: 'build', x: tt.x, y: tt.y }); }
          }
        }
        break;
      case 'turret':
        e.face = turn(e.face, a, dt * 2);
        e.atk -= dt * fireRate;
        if (e.atk <= 0 && d < 560) {
          e.atk = D.fire * rand(0.9, 1.1);
          for (var k = -2; k <= 2; k++) enemyShoot(S, e, e.face + k * 0.2, D.bspd, e.dmg, 5);
        }
        break;
    }
    if (want > 0 || e.ai !== 'turret') {
      var k2 = Math.min(1, dt * 6);
      e.vx += (Math.cos(dir) * want - e.vx) * k2;
      e.vy += (Math.sin(dir) * want - e.vy) * k2;
    }
    moveEnemy(S, e, dt);
    contact(S, e, d, (e.ai === 'chase' || e.ai === 'bomber') ? 1 : 0.5);
  }

  function moveEnemy(S, e, dt, report) {
    e.x += e.vx * dt; e.y += e.vy * dt;
    var hit = false;
    if (!e.fly) hit = CB.pushOut(e, e.r, S.map.ground);
    var m = S.map;
    if (e.x < e.r || e.x > m.W - e.r || e.y < e.r || e.y > m.H - e.r) hit = true;
    e.x = clamp(e.x, e.r, m.W - e.r); e.y = clamp(e.y, e.r, m.H - e.r);
    return report ? hit : false;
  }
  function contact(S, e, d, mul) {
    var p = S.p;
    if (e.spawnT > 0) return;
    if (d < e.r + p.r && e.contactCd <= 0) {
      e.contactCd = 0.9;
      var m = mul * (p.ram ? 0.3 : 1);
      hurtPlayer(S, e.dmg * m, 'cham-' + (e.type || e.key));
      if (p.giantT > 0 && !e.boss) { var a = Math.atan2(e.y - p.y, e.x - p.x); e.vx += Math.cos(a) * 300; e.vy += Math.sin(a) * 300; e.stun = 0.3; }
    }
  }
  function separate(S) {
    var E = S.enemies;
    for (var i = 0; i < E.length; i++) {
      var a = E[i];
      if (a.dead) continue;
      for (var j = i + 1; j < E.length; j++) {
        var b = E[j];
        if (b.dead || a.fly !== b.fly) continue;
        var dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r;
        if (dx * dx + dy * dy < rr * rr) {
          var d = Math.sqrt(dx * dx + dy * dy) || 1, o = (rr - d) / 2;
          var wa = a.boss ? 0.1 : 1, wb = b.boss ? 0.1 : 1, ws = wa + wb;
          a.x -= dx / d * o * 2 * wa / ws; a.y -= dy / d * o * 2 * wa / ws;
          b.x += dx / d * o * 2 * wb / ws; b.y += dy / d * o * 2 * wb / ws;
        }
      }
    }
  }

  /* ==================================================================
     TRÙM
     ================================================================== */
  function beginBoss(S) {
    S.phase = 'boss';
    var list = S.lv.bosses;
    for (var i = 0; i < list.length; i++) {
      var spot = freeSpot(S, 380, 520, true) || { x: S.map.W / 2, y: 120 };
      var b = makeBoss(S, list[i][0], list[i][1], spot.x, spot.y, list.length, i);
      S.bossList.push(b);
    }
    // nối cặp song sinh
    var tw = S.bossList.filter(function (b) { return b.key === 'twins'; });
    if (tw.length === 2) { tw[0].pair = tw[1]; tw[1].pair = tw[0]; tw[1].twinIdx = 1; }
    S.bossTotal = S.bossList.reduce(function (s, b) { return s + b.maxHp; }, 0);
    emit(S, { t: 'boss' });
    S.banner = { text: S.bossList.map(function (b) { return b.name; }).join(' & '), t: 3, boss: true };
    activateGiant(S);
  }
  CB.beginBoss = beginBoss;

  function makeBoss(S, key, mk, x, y, count, i) {
    var B = CB.BOSSES[key], m = S.mode;
    var hp = B.hp * BAL.bossCurve[S.idx] * m.hp * (1 + 0.25 * (mk - 1)) * (count > 1 && key !== 'twins' ? 0.72 : 1);
    var foe = S.faction === 'hv' ? 'hv' : 'hg';
    var e = {
      id: S.nextId++, boss: true, key: key, mk: mk, name: B.names[foe] + (mk > 1 && key !== 'captain' ? ' MK-' + (mk === 2 ? 'II' : 'III') : ''),
      x: x, y: y, r: B.r, hp: hp, maxHp: hp,
      dmg: B.dmg * (0.4 + 0.6 * BAL.dmgCurve[S.idx]) * m.dmg, spd: B.spd, fly: !!B.fly, D: B,
      face: 0, vx: 0, vy: 0, t: 0, atk: 2.2 + i * 0.8, st: 'move', stT: 0, stun: 0, contactCd: 0, flash: 0,
      cyc: 0, dir: i % 2 ? -1 : 1, twinIdx: 0, spin: 0, phaseN: 1, invT: 1.2, spawnT: 0.8
    };
    if (key === 'captain') e.r = B.r + mk * 3;
    S.enemies.push(e);
    return e;
  }

  function updateBoss(S, e, dt) {
    var p = S.p;
    e.t += dt; e.flash -= dt; e.contactCd -= dt;
    if (e.invT > 0) e.invT -= dt;
    if (e.spawnT > 0) e.spawnT -= dt;
    var dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    var want = 0, dir = a;
    if (e.stun > 0) { e.stun -= dt; e.vx *= 0.9; e.vy *= 0.9; moveEnemy(S, e, dt); return; }
    e.atk -= dt;
    var cm = 1; // nhân sát thương tiếp xúc

    switch (e.key) {
      /* ---- Đội trưởng: đuổi theo, bắn vòng tròn, sóng chấn ---- */
      case 'captain':
        dir = pathAngle(S, e); want = d > 120 ? e.spd : e.spd * 0.4; e.face = a;
        if (e.atk <= 0) {
          e.atk = 3.2 - 0.35 * (e.mk - 1);
          var c = e.cyc++ % 3;
          if (c === 0 || c === 2 && e.mk < 3) radial(S, e, 8 + 4 * e.mk, 200, e.dmg * 0.7, e.t);
          else if (c === 1) ring(S, e.x, e.y, e.r, 440, 290, 16, e.dmg);
          else summon(S, e, ['grunt', 'grunt', 'shooter']);
        }
        break;

      /* ---- Bọ cạp: càng bắn quạt, đuôi laser quét ---- */
      case 'scorpion':
        if (e.st === 'move') {
          dir = pathAngle(S, e); want = d > 160 ? e.spd : 0; e.face = turn(e.face, a, dt * 2.5);
          if (e.atk <= 0) {
            var c2 = e.cyc++ % 2;
            if (c2 === 0) { e.st = 'burst'; e.n = 3; e.stT = 0; }
            else {
              e.st = 'tailWind'; e.stT = 0.9; e.sa = a; e.sdir = Math.random() < 0.5 ? 1 : -1;
              S.fx.push({ kind: 'sweepTele', owner: e, a0: a - 0.9 * e.sdir, a1: a + 0.9 * e.sdir, len: 560, t: 0, T: 0.9 });
            }
          }
        } else if (e.st === 'burst') {
          e.stT -= dt; e.face = turn(e.face, a, dt * 3);
          if (e.stT <= 0) {
            e.stT = 0.28; e.n--;
            for (var k = -2; k <= 2; k++) enemyShoot(S, e, e.face + k * 0.18, 240, e.dmg * 0.7, 7);
            if (e.n <= 0) { e.st = 'move'; e.atk = 2.0; }
          }
        } else if (e.st === 'tailWind') {
          e.stT -= dt;
          if (e.stT <= 0) {
            e.st = 'tail'; e.stT = 1.3;
            S.fx.push({ kind: 'sweep', owner: e, a0: e.sa - 0.9 * e.sdir, a1: e.sa + 0.9 * e.sdir, len: 560, w: 14, t: 0, T: 1.3, dmg: e.dmg });
          }
        } else if (e.st === 'tail') {
          e.stT -= dt;
          if (e.stT <= 0) { e.st = 'move'; e.atk = 2.2; if (e.mk > 1) summon(S, e, ['bomber', 'bomber']); }
        }
        break;

      /* ---- Đại bàng: bay vòng, bổ nhào, bắn vòng ---- */
      case 'eagle':
        if (e.st === 'move') {
          e.spin += dt * 0.9 * e.dir;
          var tx = p.x + Math.cos(e.spin) * 360, ty = p.y + Math.sin(e.spin) * 360;
          dir = Math.atan2(ty - e.y, tx - e.x); want = e.spd; e.face = turn(e.face, dir, dt * 5);
          if (e.atk <= 0) {
            var c3 = e.cyc++ % 3;
            if (c3 === 2) { radial(S, e, 12 + 4 * e.mk, 190, e.dmg * 0.6, e.t); e.atk = 1.6; }
            else { e.st = 'wind'; e.stT = 0.75; e.lockA = a; e.dives = e.mk; S.fx.push({ kind: 'tele', x: e.x, y: e.y, a: a, len: 900, w: e.r * 1.6, t: 0, T: 0.75, owner: e }); }
          }
        } else if (e.st === 'wind') {
          e.stT -= dt; want = 0; e.face = e.lockA;
          if (e.stT <= 0) { e.st = 'dive'; e.stT = 1.1; }
        } else if (e.st === 'dive') {
          e.stT -= dt;
          e.vx = Math.cos(e.lockA) * 700; e.vy = Math.sin(e.lockA) * 700;
          moveEnemy(S, e, dt);
          contact(S, e, Math.hypot(p.x - e.x, p.y - e.y), 1.0);
          if (e.stT <= 0) {
            e.dives--;
            if (e.dives > 0) { e.st = 'wind'; e.stT = 0.6; e.lockA = Math.atan2(p.y - e.y, p.x - e.x); S.fx.push({ kind: 'tele', x: e.x, y: e.y, a: e.lockA, len: 900, w: e.r * 1.6, t: 0, T: 0.6, owner: e }); }
            else { e.st = 'move'; e.atk = 1.8; }
          }
          return;
        }
        break;

      /* ---- Máy ủi: lao thẳng, đâm tường thì choáng (ăn gấp đôi sát thương) ---- */
      case 'dozer':
        if (e.st === 'move') {
          dir = pathAngle(S, e); want = e.spd; e.face = turn(e.face, a, dt * 2);
          if (e.atk <= 0) { e.st = 'wind'; e.stT = 0.95; e.lockA = a; e.charges = e.mk === 1 ? 1 : 3; S.fx.push({ kind: 'tele', x: e.x, y: e.y, a: a, len: 1100, w: e.r * 2, t: 0, T: 0.95, owner: e }); }
        } else if (e.st === 'wind') {
          e.stT -= dt; want = 0; e.face = turn(e.face, e.lockA, dt * 6);
          if (e.stT <= 0) { e.st = 'charge'; e.stT = 1.7; }
        } else if (e.st === 'charge') {
          e.stT -= dt;
          e.vx = Math.cos(e.lockA) * 640; e.vy = Math.sin(e.lockA) * 640;
          var hit = moveEnemy(S, e, dt, true);
          contact(S, e, Math.hypot(p.x - e.x, p.y - e.y), 1.3);
          if (hit) {
            emit(S, { t: 'boom', x: e.x, y: e.y, r: 60 }); S.shake += 8;
            if (e.mk > 1) ring(S, e.x, e.y, e.r, 360, 300, 16, e.dmg * 0.8);
            e.charges--;
            if (e.charges > 0) { e.st = 'wind'; e.stT = 0.55; e.lockA = Math.atan2(p.y - e.y, p.x - e.x); S.fx.push({ kind: 'tele', x: e.x, y: e.y, a: e.lockA, len: 1100, w: e.r * 2, t: 0, T: 0.55, owner: e }); }
            else { e.st = 'stunned'; e.stT = 2.2; e.vx = e.vy = 0; emit(S, { t: 'stunned', x: e.x, y: e.y }); }
          } else if (e.stT <= 0) { e.st = 'move'; e.atk = 1.5; }
          return;
        } else if (e.st === 'stunned') {
          e.stT -= dt; want = 0;
          if (e.stT <= 0) { e.st = 'move'; e.atk = 1.6; ring(S, e.x, e.y, e.r, 300, 260, 16, e.dmg * 0.7); }
        }
        break;

      /* ---- Nhện pháo: mưa đạn pháo, gọi bọ nổ, bắn vòng ---- */
      case 'spider':
        if (d > 320) { dir = pathAngle(S, e); want = e.spd; } else if (d < 200) { dir = a + Math.PI; want = e.spd; }
        e.face = turn(e.face, a, dt * 1.5);
        if (e.atk <= 0) {
          var c4 = e.cyc++ % 3;
          if (c4 === 0) {
            var n = 5 + 2 * e.mk;
            for (var q = 0; q < n; q++) {
              var ra = rand(0, TAU), rd = q === 0 ? 0 : rand(40, 200);
              S.fx.push({ kind: 'shell', x0: e.x, y0: e.y, x: p.x + Math.cos(ra) * rd, y: p.y + Math.sin(ra) * rd, t: -q * 0.12, T: 1.3, r: 60, dmg: e.dmg * 0.8 });
            }
            e.atk = 2.6;
          } else if (c4 === 1) { summon(S, e, e.mk > 1 ? ['bomber', 'bomber', 'bomber'] : ['bomber', 'bomber']); e.atk = 1.8; }
          else { radial(S, e, 16, 180, e.dmg * 0.6, 0); radial(S, e, 16, 140, e.dmg * 0.6, Math.PI / 16); e.atk = 2.2; }
        }
        break;

      /* ---- Song sinh: bay vòng hai bên, nối tia điện, bắn loạt 3 ---- */
      case 'twins':
        var alone = !e.pair || e.pair.dead;
        var sp = alone ? 1.4 : 1;
        var base;
        if (e.twinIdx && !alone) { e.spin = e.pair.spin; base = e.spin + Math.PI; }
        else { e.spin += dt * 0.55 * sp; base = e.spin; }
        var tx2 = p.x + Math.cos(base) * 300, ty2 = p.y + Math.sin(base) * 300;
        dir = Math.atan2(ty2 - e.y, tx2 - e.x); want = e.spd * sp * Math.min(1, Math.hypot(tx2 - e.x, ty2 - e.y) / 80 + 0.2);
        e.face = a;
        e.link = !alone && (e.t % 6) < 4 && e.t > 2;
        if (e.link && !e.twinIdx) {
          if (CB.segDist(p.x, p.y, e.x, e.y, e.pair.x, e.pair.y) < p.r + 8) hurtPlayer(S, e.dmg * 0.9, 'tia-dien');
        }
        if (e.atk <= 0) {
          e.atk = (alone ? 1.0 : 1.7) * rand(0.9, 1.1);
          for (var k2 = -1; k2 <= 1; k2++) enemyShoot(S, e, a + k2 * 0.16, 260, e.dmg * 0.7, 6);
        }
        e.fly = true;
        break;

      /* ---- Chúa Tể Hắc Thiết: 3 giai đoạn ---- */
      case 'overlord':
        var hpR = e.hp / e.maxHp;
        var ph = hpR > 0.66 ? 1 : hpR > 0.33 ? 2 : 3;
        if (ph !== e.phaseN) {
          e.phaseN = ph; e.invT = 1.2; e.st = 'move'; e.atk = 1.5;
          S.eb.length = 0;
          emit(S, { t: 'phase', x: e.x, y: e.y, n: ph });
          S.banner = { text: ph === 2 ? 'Chúa Tể nổi giận!' : 'Chúa Tể dùng Xiềng Điều Khiển!', t: 2.2, boss: true };
          ring(S, e.x, e.y, e.r, 500, 340, 18, e.dmg * 0.6);
          S.shake += 8;
        }
        if (e.st === 'move') {
          if (d > 300) { dir = pathAngle(S, e); want = e.spd; } else if (d < 180) { dir = a + Math.PI; want = e.spd * 0.7; }
          else { dir = a + Math.PI / 2 * e.dir; want = e.spd * 0.6; }
          e.face = turn(e.face, a, dt * 3);
          if (e.atk <= 0) {
            var opts = ph === 1 ? ['spiral', 'dash'] : ph === 2 ? ['spiral', 'fusion', 'summon', 'dash'] : ['pulse', 'fusion', 'rings', 'summon', 'spiral'];
            var pick = opts[e.cyc++ % opts.length];
            if (pick === 'spiral') { e.st = 'spiral'; e.stT = 3.0; e.fireT = 0; }
            else if (pick === 'dash') { e.st = 'wind'; e.stT = 0.7; e.lockA = a; S.fx.push({ kind: 'tele', x: e.x, y: e.y, a: a, len: 900, w: e.r * 2, t: 0, T: 0.7, owner: e }); }
            else if (pick === 'fusion') { e.st = 'fwind'; e.stT = 1.2; e.lockA = a; }
            else if (pick === 'summon') { summon(S, e, ['grunt', 'shooter', 'grunt', 'bomber']); e.atk = 2; }
            else if (pick === 'rings') { radial(S, e, 20, 170, e.dmg * 0.55, 0); radial(S, e, 20, 140, e.dmg * 0.55, 0.16); radial(S, e, 20, 110, e.dmg * 0.55, 0.32); e.atk = 2.4; }
            else if (pick === 'pulse') { var R = ring(S, e.x, e.y, e.r, 700, 300, 22, e.dmg * 0.5); R.ctrl = 1.1; e.atk = 2.2; emit(S, { t: 'pulse', x: e.x, y: e.y }); }
          }
        } else if (e.st === 'spiral') {
          e.stT -= dt; e.fireT -= dt; want = e.spd * 0.25; dir = a + Math.PI / 2;
          if (e.fireT <= 0) {
            e.fireT = ph === 1 ? 0.16 : 0.13; e.spin += 0.27;
            var arms = ph === 1 ? 3 : 4;
            for (var s2 = 0; s2 < arms; s2++) enemyShoot(S, e, e.spin + s2 * TAU / arms, 200, e.dmg * 0.5, 6);
          }
          if (e.stT <= 0) { e.st = 'move'; e.atk = 1.4; }
        } else if (e.st === 'wind') {
          e.stT -= dt; want = 0; e.face = e.lockA;
          if (e.stT <= 0) { e.st = 'dash'; e.stT = 0.65; }
        } else if (e.st === 'dash') {
          e.stT -= dt;
          e.vx = Math.cos(e.lockA) * 760; e.vy = Math.sin(e.lockA) * 760;
          moveEnemy(S, e, dt);
          contact(S, e, Math.hypot(p.x - e.x, p.y - e.y), 1.3);
          if (e.stT <= 0) { e.st = 'move'; e.atk = 1.2; if (ph >= 2) radial(S, e, 14, 200, e.dmg * 0.55, 0); }
          return;
        } else if (e.st === 'fwind') {
          e.stT -= dt; want = 0;
          e.lockA = turn(e.lockA, a, dt * 2.2); e.face = e.lockA;
          if (e.stT <= 0) { e.st = 'fusion'; e.stT = 1.3; S.fx.push({ kind: 'beam', owner: e, a: e.lockA, len: 950, w: 22, t: 0, T: 1.3, dmg: e.dmg * 0.7 }); }
        } else if (e.st === 'fusion') {
          e.stT -= dt; want = 0;
          e.lockA = turn(e.lockA, a, dt * 0.45); e.face = e.lockA;
          if (e.stT <= 0) { e.st = 'move'; e.atk = 1.5; }
        }
        break;
    }
    var kk = Math.min(1, dt * 5);
    e.vx += (Math.cos(dir) * want - e.vx) * kk;
    e.vy += (Math.sin(dir) * want - e.vy) * kk;
    moveEnemy(S, e, dt);
    contact(S, e, d, cm);
  }

  function radial(S, e, n, spd, dmg, off) {
    for (var i = 0; i < n; i++) enemyShoot(S, e, off + i * TAU / n, spd, dmg, 6);
  }
  function ring(S, x, y, r0, maxR, spd, w, dmg) {
    var R = { kind: 'ring', x: x, y: y, r: r0, maxR: maxR, spd: spd, w: w, dmg: dmg, hit: false, t: 0 };
    S.fx.push(R);
    return R;
  }
  function summon(S, e, types) {
    for (var i = 0; i < types.length; i++) {
      var a = e.face + Math.PI + (i - (types.length - 1) / 2) * 0.7;
      var x = clamp(e.x + Math.cos(a) * (e.r + 30), 40, S.map.W - 40), y = clamp(e.y + Math.sin(a) * (e.r + 30), 40, S.map.H - 40);
      var m = spawnOne(S, types[i], x, y, false);
      if (m) { CB.pushOut(m, m.r, S.map.ground); emit(S, { t: 'build', x: m.x, y: m.y }); }
    }
  }

  /* ==================================================================
     ĐẠN & HIỆU ỨNG CÓ SÁT THƯƠNG
     ================================================================== */
  function updateBullets(S, dt) {
    var walls = S.map.walls, E = S.enemies, p = S.p, i, j;
    // đạn người chơi
    for (i = S.pb.length - 1; i >= 0; i--) {
      var b = S.pb[i], dead = false;
      if (b.kind === 'missile') {
        var tg = nearestEnemy(S, b.x, b.y, 650);
        if (tg) {
          var ca = Math.atan2(b.vy, b.vx), ta = Math.atan2(tg.y - b.y, tg.x - b.x);
          var na = turn(ca, ta, b.turn * dt), sp = Math.hypot(b.vx, b.vy) + 200 * dt;
          sp = Math.min(sp, 560);
          b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
        }
      }
      b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
      if (b.life <= 0) dead = true;
      if (!dead && b.kind !== 'missile') for (j = 0; j < walls.length; j++) if (CB.pointInRect(b.x, b.y, walls[j])) { dead = true; break; }
      if (!dead) {
        for (j = 0; j < E.length; j++) {
          var e = E[j];
          if (e.dead || b.hits.indexOf(e.id) >= 0) continue;
          var rr = e.r + b.r;
          if ((e.x - b.x) * (e.x - b.x) + (e.y - b.y) * (e.y - b.y) < rr * rr) {
            if (b.kind === 'shell') { dead = true; break; }
            hurtEnemy(S, e, b.dmg, { dirA: Math.atan2(b.vy, b.vx), giant: b.kind === 'giant' });
            b.hits.push(e.id);
            emit(S, { t: 'hit', x: b.x, y: b.y, k: b.kind });
            if (b.pierce-- <= 0) { dead = true; break; }
          }
        }
      }
      if (dead) {
        if (b.kind === 'shell') { areaDamage(S, b.x, b.y, b.blast, b.dmg, 160); emit(S, { t: 'boom', x: b.x, y: b.y, r: b.blast, ally: true }); }
        else if (b.kind === 'missile' && b.life > 0) { emit(S, { t: 'boom', x: b.x, y: b.y, r: 22, small: true, ally: true }); }
        S.pb.splice(i, 1);
      }
    }
    // đạn địch
    for (i = S.eb.length - 1; i >= 0; i--) {
      var q = S.eb[i], gone = false;
      if (!q) continue;
      q.x += q.vx * dt; q.y += q.vy * dt; q.life -= dt;
      if (q.life <= 0 || q.x < -20 || q.y < -20 || q.x > S.map.W + 20 || q.y > S.map.H + 20) gone = true;
      if (!gone) for (j = 0; j < walls.length; j++) if (CB.pointInRect(q.x, q.y, walls[j])) { gone = true; emit(S, { t: 'spark', x: q.x, y: q.y }); break; }
      if (!gone && Math.hypot(q.x - p.x, q.y - p.y) < p.r + q.r) { hurtPlayer(S, q.dmg, 'dan'); gone = true; emit(S, { t: 'spark', x: q.x, y: q.y }); if (i >= S.eb.length) continue; }
      if (gone) S.eb.splice(i, 1);
    }
  }

  function updateFx(S, dt, ended) {
    var p = S.p;
    for (var i = S.fx.length - 1; i >= 0; i--) {
      var f = S.fx[i];
      f.t += dt;
      var done = f.t >= f.T;
      switch (f.kind) {
        case 'shell':
          if (done && !ended) {
            if (Math.hypot(p.x - f.x, p.y - f.y) < f.r + p.r * 0.5) hurtPlayer(S, f.dmg, 'phao');
            emit(S, { t: 'boom', x: f.x, y: f.y, r: f.r });
          }
          break;
        case 'ring':
          f.r += f.spd * dt; done = f.r >= f.maxR;
          if (!f.hit && !ended && Math.abs(Math.hypot(p.x - f.x, p.y - f.y) - f.r) < f.w + p.r * 0.6) {
            f.hit = true;
            hurtPlayer(S, f.dmg, 'vong');
            if (f.ctrl && p.giantT <= 0) { p.ctrlT = Math.max(p.ctrlT, f.ctrl); emit(S, { t: 'ctrl', x: p.x, y: p.y }); }
          }
          break;
        case 'sweep':
          if (f.owner.dead) { done = true; break; }
          f.x = f.owner.x; f.y = f.owner.y;
          f.a = f.a0 + (f.a1 - f.a0) * Math.min(1, f.t / f.T);
          if (!ended && CB.segDist(p.x, p.y, f.x, f.y, f.x + Math.cos(f.a) * f.len, f.y + Math.sin(f.a) * f.len) < p.r + f.w * 0.5) hurtPlayer(S, f.dmg, 'quet');
          break;
        case 'sweepTele':
          if (f.owner.dead) done = true;
          f.x = f.owner.x; f.y = f.owner.y;
          break;
        case 'beam':
          if (f.owner.dead) { done = true; break; }
          f.a = f.owner.lockA; f.x = f.owner.x + Math.cos(f.a) * f.owner.r; f.y = f.owner.y + Math.sin(f.a) * f.owner.r;
          if (!ended && CB.segDist(p.x, p.y, f.x, f.y, f.x + Math.cos(f.a) * f.len, f.y + Math.sin(f.a) * f.len) < p.r + f.w * 0.5) hurtPlayer(S, f.dmg, 'tia-hop-nhat');
          break;
        case 'tele':
          if (f.owner && !f.owner.dead) { f.x = f.owner.x; f.y = f.owner.y; }
          if (f.owner && f.owner.dead) done = true;
          break;
        case 'emp':
          if (done) {
            for (var j = 0; j < S.enemies.length; j++) {
              var e = S.enemies[j];
              if (!e.dead && Math.hypot(e.x - f.x, e.y - f.y) < f.r + e.r) {
                e.stun = Math.max(e.stun, e.boss ? 1.0 : 2.5);
                hurtEnemy(S, e, 15 * S.st.dmgMul, { area: true });
              }
            }
            S.eb = S.eb.filter(function (b) { return Math.hypot(b.x - f.x, b.y - f.y) > f.r; });
            emit(S, { t: 'emp', x: f.x, y: f.y, r: f.r });
          }
          break;
      }
      if (done) S.fx.splice(i, 1);
    }
  }

  function updateAllies(S, dt) {
    for (var i = S.allies.length - 1; i >= 0; i--) {
      var A = S.allies[i];
      A.t -= dt; A.fireT -= dt;
      var tg = nearestEnemy(S, A.x, A.y, 430);
      if (tg) {
        A.aim = Math.atan2(tg.y - A.y, tg.x - A.x);
        if (A.fireT <= 0) { A.fireT = 0.22; addPB(S, A.x, A.y, A.aim, 620, 7 * S.st.dmgMul, 4, 0.8, 0, 'ally'); }
      }
      if (A.t <= 0) S.allies.splice(i, 1);
    }
  }

  function updatePickups(S, dt, ended) {
    var p = S.p, range = S.st.pickup * (p.giantT > 0 ? 2 : 1);
    if (ended && S.phase === 'win') range = 5000; // thắng rồi: hút hết
    for (var i = S.pickups.length - 1; i >= 0; i--) {
      var k = S.pickups[i];
      k.t += dt;
      var dx = p.x - k.x, dy = p.y - k.y, d = Math.hypot(dx, dy);
      if (d < range && k.t > 0.3) {
        var sp = 520 + (range - d) * 2;
        k.vx = dx / d * sp; k.vy = dy / d * sp;
      } else { k.vx *= Math.pow(0.03, dt); k.vy *= Math.pow(0.03, dt); }
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (d < p.r + 10 && k.t > 0.2) {
        if (k.kind === 'bolt') { S.stats.bolts += k.v * S.mode.bolts; emit(S, { t: 'pickup', x: k.x, y: k.y }); }
        else if (S.phase !== 'lose') { p.hp = Math.min(p.maxHp, p.hp + p.maxHp * BAL.healAmount); emit(S, { t: 'heal', x: p.x, y: p.y }); }
        S.pickups.splice(i, 1);
      } else if (k.t > 25) S.pickups.splice(i, 1);
    }
  }

  /* ==================================================================
     CẢNH TRUYỆN TRƯỚC TRẬN CHUNG KẾT
     ================================================================== */
  function startCine(S) {
    var lines = CB.STORY[S.faction].preFinal;
    S.phase = 'cine';
    S.cine = { lines: lines, i: 0, t: 0, mash: 0, need: S.faction === 'hg' ? 14 : 0, done: false };
    S.eb.length = 0;
    for (var i = 0; i < S.enemies.length; i++) killEnemy(S, S.enemies[i], false);
    S.enemies.length = 0;
    S.p.vx = S.p.vy = 0;
    emit(S, { t: 'cine' });
  }
  function updateCine(S, dt, inp) {
    var c = S.cine, last = c.i >= c.lines.length - 1;
    c.t += dt;
    S.p.ctrlT = S.faction === 'hg' && !last ? 1 : 0;
    var tap = inp.mash || inp.transform || inp.fire;
    if (last && c.need > 0) {
      if (inp.mash || inp.transform) { c.mash++; emit(S, { t: 'mash', x: S.p.x, y: S.p.y }); }
      if (c.mash >= c.need || c.t > 12) finishCine(S);
    } else {
      if (c.t > 2.8 || (tap && c.t > 0.6 && !c.held)) {
        if (last) finishCine(S); else { c.i++; c.t = 0; }
      }
    }
    c.held = !!inp.fire;
  }
  function finishCine(S) {
    S.cine = null;
    S.p.ctrlT = 0;
    emit(S, { t: 'unchain', x: S.p.x, y: S.p.y });
    beginBoss(S);
  }

  /* ==================================================================
     KẾT THÚC MÀN
     ================================================================== */
  function win(S) {
    S.phase = 'win'; S.endT = 0;
    for (var i = 0; i < S.enemies.length; i++) killEnemy(S, S.enemies[i], false);
    S.eb.length = 0;
    S.fx = S.fx.filter(function (f) { return f.kind === 'emp'; });
    var hpR = S.p.hp / S.p.maxHp;
    var stars = hpR >= 0.6 ? 3 : hpR >= 0.3 ? 2 : 1;
    if (S.stats.revived) stars = Math.min(stars, 2);
    S.stars = stars;
    emit(S, { t: 'win' });
  }

  /* Cộng thưởng vào hồ sơ. Gọi đúng 1 lần khi trận kết thúc */
  CB.finishLevel = function (profile, S) {
    var r = { win: S.phase === 'win', stars: S.stars || 0, bolts: Math.round(S.stats.bolts), bonus: 0, unlocks: [], first: false };
    if (r.win) {
      r.bonus = Math.round((BAL.clearBonusBase + BAL.clearBonusPerLevel * S.idx) * S.mode.bolts + BAL.starBonus * r.stars);
      r.first = profile.stars[S.idx] === 0;
      if (r.stars > profile.stars[S.idx]) profile.stars[S.idx] = r.stars;
      if (!profile.best[S.idx] || S.stats.time < profile.best[S.idx]) profile.best[S.idx] = Math.round(S.stats.time);
      if (S.idx === profile.unlocked && S.idx < 10) profile.unlocked++;
      r.unlocks = CB.applyUnlocks(profile, S.idx);
      if (S.lv.final) { r.ending = !profile.done; profile.done = true; }
    }
    profile.bolts += r.bolts + r.bonus;
    profile.playTime = (profile.playTime || 0) + S.stats.time;
    return r;
  };
})();
