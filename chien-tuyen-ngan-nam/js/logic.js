/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — LOGIC TRẬN ĐÁNH (không dùng canvas)
   Chạy được trong node để mô phỏng cân bằng: xem tools/sim.js
   ===================================================================== */
(function (CT) {
  'use strict';
  var B = CT.BAL;

  /* ------------------------- Tiện ích ------------------------- */
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      var t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function findSpell(id) { for (var i = 0; i < CT.SPELLS.length; i++) if (CT.SPELLS[i].id === id) return CT.SPELLS[i]; return null; }
  CT.findSpell = findSpell;

  /* ------------------------- Giá cả (dùng chung với giao diện) ------------------------- */
  CT.unitCost = function (era, idx) {
    var ud = CT.ERAS[era].units[idx], R = CT.ROLES[ud.role];
    return Math.round(R.cost * B.ERA_COST[era] * (ud.costMul || 1));
  };
  CT.towerCost = function (era, type, lv) {
    return Math.round(CT.TOWER_TYPES[type].cost * B.ERA_COST[era] * CT.TOWER_LV_COST[lv || 0]);
  };
  CT.drillCost = function (era, lv) { return lv >= B.DRILL.max ? Infinity : Math.round(B.DRILL.cost * Math.pow(B.DRILL.grow, lv) * B.ERA_COST[era]); };
  CT.mineCost = function (era, lv) { return lv >= B.MINE.length ? Infinity : Math.round(B.MINE[lv].cost * B.ERA_COST[era]); };

  /* ========================= TRẬN ĐÁNH ========================= */
  // opt: { mode: 'campaign'|'challenge'|'survival'|'demo', battle, chal, diff, upg, equip, auto, era, seed }
  function Battle(opt) {
    this.opt = opt;
    this.mode = opt.mode;
    this.rng = mulberry32(opt.seed || ((Math.random() * 1e9) | 0));
    this.t = 0;
    this.uid = 1;
    this.events = [];
    this.projs = [];
    this.beams = [];          // tia sáng tức thời (chỉ để vẽ)
    this.result = null;
    this.speed = 1;
    this.mods = opt.chal ? opt.chal.mods : {};
    var def = null;
    if (opt.mode === 'campaign') def = opt.battle;
    else if (opt.mode === 'challenge') def = CT.BATTLES[opt.chal.base];
    this.def = def;
    this.i = def ? def.i : 0;
    var era = def ? def.era : (opt.era || 0);
    this.era = era;
    this.dark = this.mods.dark != null ? this.mods.dark : (def ? def.dark : (era === 4 ? 0.3 : 0));
    var D = B.DIFF[opt.diff || 'thuong'] || B.DIFF.thuong;
    var U = CT.upgEffect(opt.mode === 'demo' ? {} : opt.upg);
    this.U = U;

    // ---- Phe ta (0) ----
    var p = this.makeSide(0, era);
    p.mods = { hp: U.hp, dmg: U.dmg, speed: U.speed, train: U.train, towerDmg: U.towerDmg, killGold: U.killGold, spellCd: U.spellCd };
    p.incomeMul = U.income * (this.mods.income || 1);
    p.gold = (B.START_GOLD + U.startGold) * (this.mods.startGold || 1) * B.ERA_COST[era];
    p.useKillGold = true;
    p.base.maxHp = p.base.hp = B.PLAYER_BASE_HP * B.ERA_POW[era] * U.baseHp;
    p.slots = U.towerSlots;
    if (def) {
      p.avail = range(def.units);
      p.towerAvail = this.mods.noTowers ? [] : range(def.towers);
    } else { p.avail = range(6); p.towerAvail = range(4); }
    if (this.mods.only) p.avail = this.mods.only.slice();
    var eq = this.mods.noSpells ? [] : (opt.equip || []).slice(0, U.spellSlots);
    for (var i = 0; i < eq.length; i++) {
      var sp = findSpell(eq[i]);
      if (sp) p.spells.push({ id: sp.id, max: sp.cd * U.spellCd, cd: sp.cd * U.spellCd * 0.35 });
    }

    // ---- Phe địch (1) ----
    var e = this.makeSide(1, era);
    this.sides = [p, e];
    if (opt.mode === 'demo') {
      e.mods = { hp: 1, dmg: 1, speed: 1, train: 1, towerDmg: 1, killGold: 1, spellCd: 1 };
      e.incomeMul = 1; e.gold = p.gold; e.useKillGold = true;
      e.base.maxHp = e.base.hp = p.base.maxHp; e.slots = 2;
      e.avail = range(6); e.towerAvail = range(4);
      p.base.maxHp = p.base.hp = e.base.maxHp;
      this.ai = [new AutoAI(this, p), new AutoAI(this, e)];
    } else if (opt.mode === 'survival') {
      e.mods = { hp: 1, dmg: 1, speed: 1, train: B.ENEMY_TRAIN, towerDmg: 1, killGold: 0, spellCd: 1 };
      e.base.maxHp = e.base.hp = 1e9; e.base.invuln = true;
      e.avail = range(6); e.towerAvail = range(4); e.slots = 0;
      this.ai = [opt.auto ? new AutoAI(this, p) : null, new SurvivalDirector(this, e)];
    } else {
      var stat = B.enemyStat(this.i) * D.stat * (this.mods.enemyStat || 1);
      e.mods = { hp: stat, dmg: stat, speed: this.mods.enemySpeed || 1, train: B.ENEMY_TRAIN, towerDmg: stat, killGold: 0, spellCd: 1 };
      e.incomeBase = B.PLAYER_INCOME * B.ERA_COST[era] * B.enemyIncome(this.i) * D.enemy * (this.mods.enemy || 1) * (def.boss ? B.BOSS_ENEMY_INCOME : 1);
      e.base.maxHp = e.base.hp = B.ENEMY_BASE_HP * B.ERA_POW[era] * (1 + def.k * B.ENEMY_BASE_HP_PER_K) * Math.sqrt(stat);
      if (this.mods.survive) e.base.invuln = true;
      e.avail = range(def.enemyUnits);
      e.towerAvail = range(4);
      var nt = B.enemyTowers(this.i);
      e.slots = Math.max(nt, 0);
      for (i = 0; i < nt; i++) e.towers[i] = { type: Math.floor(this.rng() * Math.min(4, 1 + def.k / 2 + 1)) % 4, lv: this.i >= 30 ? 1 : 0, cd: 1, ang: 0 };
      e.gold = 40 * B.ERA_COST[era];
      if (this.i >= B.ENEMY_SPELL_FROM) {
        var es = ['meteor', 'heal'];
        if (this.i >= 28) es.push('rally');
        if (this.i >= 34) es.push('quake');
        for (i = 0; i < es.length; i++) e.spells.push({ id: es[i], max: findSpell(es[i]).cd * 1.3, cd: 30 + i * 12 });
      }
      this.ai = [opt.auto ? new AutoAI(this, p) : null, new EnemyDirector(this, e)];
    }
    this.recalcIncome(p);
    if (opt.mode === 'demo') this.recalcIncome(e);
  }
  CT.Battle = Battle;
  function range(n) { var a = []; for (var i = 0; i < n; i++) a.push(i); return a; }

  Battle.prototype.makeSide = function (id, era) {
    var dir = id === 0 ? 1 : -1;
    return {
      id: id, dir: dir, era: era, gold: 0, income: 0, incomeMul: 1, incomeBase: 0, mineLv: 0, drill: 0,
      base: { isBase: true, side: id, x: B.BASE_X[id], hp: 1, maxHp: 1, shieldT: 0, hitT: 0, bossLock: 0 },
      towers: [], slots: 0, queue: [], trainT: 0, units: [], spells: [], avail: [], towerAvail: [],
      mods: null, xp: 0, kills: 0, laneNext: id, rallyT: 0, guardT: 0, orbital: null, useKillGold: false,
      spent: 0
    };
  };
  Battle.prototype.foe = function (s) { return this.sides[1 - s.id]; };
  Battle.prototype.frontX = function (s) { return s.base.x + s.dir * B.BASE_FRONT; };
  Battle.prototype.recalcIncome = function (s) {
    var mul = s.mineLv > 0 ? B.MINE[s.mineLv - 1].mul : 1;
    s.income = B.PLAYER_INCOME * B.ERA_COST[s.era] * s.incomeMul * mul;
  };
  Battle.prototype.ev = function (o) { this.events.push(o); };
  Battle.prototype.aliveCount = function (s) {
    var n = 0;
    for (var i = 0; i < s.units.length; i++) if (!s.units[i].dead && !s.units[i].summon) n++;
    return n;
  };

  /* ------------------------- Tạo quân ------------------------- */
  Battle.prototype.makeUnit = function (s, era, idx, extra) {
    var ud = CT.ERAS[era].units[idx], R = CT.ROLES[ud.role], m = s.mods, pow = B.ERA_POW[era];
    var big = ud.look.big || 1;
    var u = {
      id: this.uid++, side: s.id, dir: s.dir, era: era, idx: idx, ud: ud, role: ud.role,
      x: s.base.x + s.dir * B.SPAWN_OFF, lane: s.laneNext++ % 3,
      maxHp: R.hp * pow * (ud.hpMul || 1) * m.hp * (1 + s.drill * B.DRILL.per), dmg: R.dmg * pow * (ud.dmgMul || 1) * m.dmg * (1 + s.drill * B.DRILL.per),
      rate: R.rate * (ud.rateMul || 1), range: ud.range || R.range, speed: R.speed * m.speed,
      r: R.r * (big > 1 ? 1 + (big - 1) * 0.6 : 1), armor: R.armor || 0, splash: R.splash || 0, vsBase: R.vsBase || 1,
      charge: R.charge || 0, proj: ud.proj || null, pierce: ud.pierce || 0,
      cost: CT.unitCost(era, idx), cd: 0.2, atk: 0, walk: this.rng() * 50, flash: 0,
      slowT: 0, stunT: 0, freezeT: 0, dead: false, deadT: 0, state: 'walk', blink: this.rng() * 4
    };
    // Xe hơi nước: tinh anh bắn đạn pháo tầm trung
    if (ud.look.kind === 'steamTank') { u.range = 150; u.rate = 1.6; }
    if (extra) for (var k in extra) u[k] = extra[k];
    u.hp = u.maxHp;
    s.units.push(u);
    return u;
  };
  Battle.prototype.makeBoss = function (s, era) {
    var ed = CT.ERAS[era], R = CT.ROLES.elite, m = s.mods, pow = B.ERA_POW[era];
    var u = this.makeUnit(s, era, 5, {});
    u.boss = true; u.role = 'boss'; u.kind = ed.boss.kind; u.ability = ed.boss.ability; u.name = ed.boss.n;
    // Trùm chỉ tăng theo căn bậc hai độ khó để trận trùm cuối không quá sức
    u.maxHp = u.hp = R.hp * pow * B.BOSS_HP * Math.sqrt(m.hp);
    u.dmg = R.dmg * pow * B.BOSS_DMG * Math.sqrt(m.dmg);
    u.range = 56; u.speed = 15 * m.speed; u.r = 46; u.splash = 60; u.armor = 0.3; u.rate = 1.6;
    u.vsBase = 1.5; u.proj = null; u.abT = 6; u.lane = 1; u.cost = CT.unitCost(era, 5) * 6;
    s.base.bossLock++;
    this.ev({ t: 'boss', name: u.name, side: s.id });
    return u;
  };

  /* ------------------------- Lệnh của người chơi ------------------------- */
  Battle.prototype.train = function (sid, idx) {
    var s = this.sides[sid];
    if (s.avail.indexOf(idx) < 0) return 'locked';
    if (s.queue.length >= B.QUEUE_MAX) return 'full';
    var c = CT.unitCost(s.era, idx);
    if (s.gold < c) return 'gold';
    s.gold -= c; s.spent += c;
    s.queue.push(idx);
    return true;
  };
  Battle.prototype.trainTime = function (s, idx) {
    return CT.ROLES[CT.ERAS[s.era].units[idx].role].train * s.mods.train;
  };
  Battle.prototype.upgradeMine = function (sid) {
    var s = this.sides[sid], c = CT.mineCost(s.era, s.mineLv);
    if (s.gold < c) return false;
    s.gold -= c; s.mineLv++; this.recalcIncome(s);
    this.ev({ t: 'mine', side: sid });
    return true;
  };
  Battle.prototype.upgradeDrill = function (sid) {
    var s = this.sides[sid], c = CT.drillCost(s.era, s.drill);
    if (s.gold < c) return false;
    s.gold -= c; s.drill++;
    this.ev({ t: 'drill', side: sid });
    return true;
  };
  Battle.prototype.buildTower = function (sid, slot, type) {
    var s = this.sides[sid];
    if (slot >= s.slots || s.towers[slot] || s.towerAvail.indexOf(type) < 0) return false;
    var c = CT.towerCost(s.era, type, 0);
    if (s.gold < c) return false;
    s.gold -= c;
    s.towers[slot] = { type: type, lv: 0, cd: 0.5, ang: 0, spent: c, flash: 0 };
    this.ev({ t: 'build', side: sid, slot: slot });
    return true;
  };
  Battle.prototype.upgradeTower = function (sid, slot) {
    var s = this.sides[sid], tw = s.towers[slot];
    if (!tw || tw.lv >= 2) return false;
    var c = CT.towerCost(s.era, tw.type, tw.lv + 1);
    if (s.gold < c) return false;
    s.gold -= c; tw.lv++; tw.spent += c;
    this.ev({ t: 'build', side: sid, slot: slot });
    return true;
  };
  Battle.prototype.sellTower = function (sid, slot) {
    var s = this.sides[sid], tw = s.towers[slot];
    if (!tw) return false;
    s.gold += Math.round(tw.spent * 0.5);
    s.towers[slot] = null;
    this.ev({ t: 'sell', side: sid });
    return true;
  };
  Battle.prototype.canEvolve = function (s) {
    return this.mode === 'survival' && s.id === 0 && s.era < 4 && s.xp >= B.EVOLVE_XP[s.era];
  };
  Battle.prototype.evolve = function (sid) {
    var s = this.sides[sid];
    if (!this.canEvolve(s)) return false;
    var ratio = s.base.hp / s.base.maxHp;
    s.era++;
    s.base.maxHp = B.PLAYER_BASE_HP * B.ERA_POW[s.era] * this.U.baseHp;
    s.base.hp = Math.min(s.base.maxHp, (ratio + 0.3) * s.base.maxHp);
    this.recalcIncome(s);
    this.ev({ t: 'evolve', side: sid, era: s.era });
    return true;
  };

  /* ------------------------- Vòng lặp chính ------------------------- */
  Battle.prototype.step = function (dt) {
    if (this.result) return;
    this.t += dt;
    for (var si = 0; si < 2; si++) {
      var s = this.sides[si];
      if (si === 0 || this.mode === 'demo') s.gold += s.income * dt;
      if (this.ai[si]) this.ai[si].update(dt);
      // Luyện quân
      if (s.queue.length && this.aliveCount(s) < B.MAX_UNITS) {
        s.trainT += dt;
        if (s.trainT >= this.trainTime(s, s.queue[0])) {
          s.trainT = 0;
          var u = this.makeUnit(s, s.era, s.queue.shift());
          if (this.ai[si] && this.ai[si].gather) u.hold = true;
          this.ev({ t: 'spawn', side: si, x: u.x });
        }
      } else s.trainT = 0;
      // Phép đang hồi
      for (var k = 0; k < s.spells.length; k++) if (s.spells[k].cd > 0) s.spells[k].cd -= dt;
      if (s.rallyT > 0) s.rallyT -= dt;
      if (s.guardT > 0) s.guardT -= dt;
      if (s.base.shieldT > 0) s.base.shieldT -= dt;
      if (s.base.hitT > 0) s.base.hitT -= dt;
      if (s.orbital) this.stepOrbital(s, dt);
    }
    for (si = 0; si < 2; si++) {
      var arr = this.sides[si].units;
      for (var j = 0; j < arr.length; j++) this.stepUnit(arr[j], dt);
    }
    for (si = 0; si < 2; si++) this.stepTowers(this.sides[si], dt);
    this.stepProjs(dt);
    for (j = this.beams.length - 1; j >= 0; j--) { this.beams[j].life -= dt; if (this.beams[j].life <= 0) this.beams.splice(j, 1); }
    // Dọn xác
    for (si = 0; si < 2; si++) {
      arr = this.sides[si].units;
      for (j = arr.length - 1; j >= 0; j--) {
        var uu = arr[j];
        if (uu.dead) { uu.deadT += dt; if (uu.deadT > 1.1) arr.splice(j, 1); }
        else if (uu.life != null) { uu.life -= dt; if (uu.life <= 0) { uu.dead = true; uu.vanish = true; } }
      }
    }
    this.checkEnd();
  };

  Battle.prototype.checkEnd = function () {
    var p = this.sides[0], e = this.sides[1];
    if (this.mode === 'demo') {
      if (p.base.hp <= 0 || e.base.hp <= 0) this.result = { demoEnd: true };
      return;
    }
    if (this.mode === 'survival') {
      if (p.base.hp <= 0) this.result = { win: false, survival: true, time: this.t, kills: p.kills, era: p.era };
      return;
    }
    var m = this.mods;
    if (p.base.hp <= 0) { this.finish(false); return; }
    if (e.base.hp <= 0) { this.finish(true); return; }
    if (m.survive && this.t >= m.survive) { this.finish(true); return; }
    if (m.timeLimit && this.t >= m.timeLimit) { this.finish(false); return; }
  };
  Battle.prototype.finish = function (win) {
    var p = this.sides[0], ratio = Math.max(0, p.base.hp / p.base.maxHp), stars = 0;
    if (win) {
      stars = 1;
      if (this.mods.survive) { if (ratio >= 0.5) stars++; if (ratio >= 0.8) stars++; }
      else { if (ratio >= 0.5) stars++; if (this.t <= B.PAR_TIME(this.def.k)) stars++; }
    }
    this.result = { win: win, stars: stars, time: this.t, ratio: ratio, kills: p.kills };
    this.ev({ t: win ? 'win' : 'lose' });
  };

  /* ------------------------- Từng quân ------------------------- */
  Battle.prototype.stepUnit = function (u, dt) {
    if (u.dead) return;
    var s = this.sides[u.side], f = this.sides[1 - u.side], d = u.dir;
    if (u.flash > 0) u.flash -= dt;
    if (u.atk > 0) u.atk = Math.max(0, u.atk - dt * 2.6);
    if (u.slowT > 0) u.slowT -= dt;
    if (u.freezeT > 0) { u.freezeT -= dt; return; }
    if (u.stunT > 0) { u.stunT -= dt; return; }
    if (u.cd > 0) u.cd -= dt * (s.rallyT > 0 ? 1.35 : 1);

    // Trùm tung chiêu
    if (u.boss) { u.abT -= dt; if (u.abT <= 0) { u.abT = B.BOSS_ABILITY_EVERY; this.bossAbility(u, s, f); } }

    // Tìm địch gần nhất phía trước
    var best = null, bd = 1e9, fu = f.units;
    for (var i = 0; i < fu.length; i++) {
      var e = fu[i];
      if (e.dead) continue;
      var dd = (e.x - u.x) * d;
      if (dd > -(u.r + e.r) && dd < bd) { bd = dd; best = e; }
    }
    var gap = best ? bd - u.r - best.r : 1e9;
    var bf = this.frontX(f);
    var gapB = (bf - u.x) * d - u.r;
    var target = null;
    if (best && gap <= u.range) target = best;
    else if (gapB <= u.range && (!best || gap > gapB)) target = f.base;

    if (target) {
      u.state = 'attack';
      if (u.cd <= 0) {
        u.cd = u.rate;
        this.attack(u, target, s);
      }
      return;
    }
    // Di chuyển, không chen lấn đồng đội cùng hàng
    var spd = u.speed * (u.slowT > 0 ? 0.55 : 1) * (s.rallyT > 0 ? 1.3 : 1);
    var stepv = spd * dt;
    var su = s.units, shooter = !!(u.proj || u.pierce);
    for (i = 0; i < su.length; i++) {
      var a = su[i];
      if (a === u || a.dead || a.lane !== u.lane) continue;
      // Quân cận chiến được đi xuyên qua cung thủ/pháo đang đứng bắn (đội hình: cận chiến trước, bắn xa sau)
      if (!shooter && (a.proj || a.pierce) && a.state === 'attack') continue;
      var ga = (a.x - u.x) * d;
      if (ga > 0) { ga -= (u.r + a.r) * 0.6 + 2; if (ga < stepv) stepv = Math.max(0, ga); }
    }
    if (best && gap < stepv) stepv = Math.max(0, gap);
    if (gapB < stepv) stepv = Math.max(0, gapB);
    if (u.hold) {
      var hx = (s.base.x + d * (B.SPAWN_OFF + 70 + u.lane * 6) - u.x) * d;
      if (hx < stepv) stepv = Math.max(0, hx);
    }
    u.x += stepv * d;
    u.walk += stepv;
    u.state = stepv > 0.05 ? 'walk' : 'idle';
  };

  Battle.prototype.attack = function (u, target, s) {
    u.atk = 1;
    var dmg = u.dmg * (s.rallyT > 0 ? 1.45 : 1);
    var info = { side: u.side, role: u.role, vsBase: u.vsBase };
    if (u.pierce) {
      var endX = this.pierceHit(s, u.x, u.range + 20, u.pierce, dmg, info, null);
      this.beams.push({ x1: u.x + u.dir * 14, x2: endX, h: 22, kind: u.proj, side: u.side, life: 0.18, max: 0.18 });
      this.ev({ t: 'shoot', kind: u.proj, x: u.x });
      return;
    }
    if (u.proj) {
      var h0 = u.ud.look.t === 'v' ? 30 : 24;
      this.spawnProj({ side: u.side, x: u.x + u.dir * 10, h: h0, target: target, dmg: dmg, splash: u.splash, kind: u.proj, info: info,
        spd: u.role === 'siege' ? 300 : 460, arc: projArc(u.proj, Math.abs(this.tx(target) - u.x)) });
      this.ev({ t: 'shoot', kind: u.proj, x: u.x });
      return;
    }
    // Cận chiến
    if (u.charge && !u.charged) { dmg *= u.charge; u.charged = true; this.ev({ t: 'charge', x: u.x }); }
    this.damage(target, dmg, info);
    if (u.splash && !target.isBase) {
      var fu = this.sides[1 - u.side].units;
      for (var i = 0; i < fu.length; i++) {
        var e = fu[i];
        if (e !== target && !e.dead && Math.abs(e.x - target.x) < u.splash) this.damage(e, dmg * 0.55, info);
      }
    }
    this.ev({ t: 'melee', x: target.isBase ? this.frontX(this.sides[target.side]) : target.x, side: u.side, era: u.era, boss: !!u.boss, big: u.role === 'elite' || u.boss });
  };
  function projArc(kind, dist) {
    if (kind === 'bullet' || kind === 'laser' || kind === 'plasma' || kind === 'bolt' && dist < 220) return dist * 0.03;
    if (kind === 'arrow' || kind === 'bolt' || kind === 'spear') return dist * 0.14;
    if (kind === 'rocket') return dist * 0.1;
    return dist * 0.32;
  }
  Battle.prototype.tx = function (t) { return t.isBase ? this.frontX(this.sides[t.side]) : t.x; };

  /* ------------------------- Sát thương ------------------------- */
  Battle.prototype.damage = function (tgt, amount, info) {
    if (tgt.isBase) {
      if (tgt.invuln || tgt.shieldT > 0 || tgt.bossLock > 0) { if (this.rng() < 0.3) this.ev({ t: 'block', side: tgt.side }); return; }
      tgt.hp -= amount * (info.vsBase || 1);
      tgt.hitT = 0.25;
      if (this.rng() < 0.25) this.ev({ t: 'baseHit', side: tgt.side });
      return;
    }
    if (tgt.dead) return;
    var dr = tgt.role === 'boss' ? 'elite' : tgt.role, ar = info.role === 'boss' ? 'elite' : info.role;
    var m = (CT.COUNTER[ar] && CT.COUNTER[ar][dr]) || 1;
    amount *= m * (1 - tgt.armor);
    if (this.sides[tgt.side].guardT > 0) amount *= 0.5;
    tgt.hp -= amount;
    tgt.flash = 0.12;
    if (tgt.hp <= 0) this.kill(tgt, info.side);
  };
  Battle.prototype.kill = function (u, killer) {
    u.dead = true; u.deadT = 0; u.hp = 0;
    var s = this.sides[killer];
    if (!u.summon) {
      if (s.useKillGold) {
        var g = u.cost * B.KILL_GOLD * s.mods.killGold;
        s.gold += g;
        if (killer === 0) this.ev({ t: 'gold', x: u.x, v: Math.round(g) });
      }
      s.xp += u.cost; s.kills++;
    }
    this.ev({ t: 'death', x: u.x, side: u.side, era: u.era, boss: !!u.boss, big: u.r > 15 });
    if (u.boss) {
      var bs = this.sides[u.side];
      bs.base.bossLock = Math.max(0, bs.base.bossLock - 1);
      this.ev({ t: 'bossDown', name: u.name, side: u.side, x: u.x });
    }
  };
  // Tia xuyên: trúng tối đa n quân địch phía trước, trả về điểm cuối tia
  Battle.prototype.pierceHit = function (s, fromX, rng, n, dmg, info, hitSet) {
    var f = this.foe(s), list = [], d = s.dir;
    for (var i = 0; i < f.units.length; i++) {
      var e = f.units[i];
      if (e.dead) continue;
      var dd = (e.x - fromX) * d;
      if (dd > -10 && dd <= rng) list.push({ e: e, dd: dd });
    }
    list.sort(function (a, b) { return a.dd - b.dd; });
    var endX = fromX + d * rng;
    for (i = 0; i < Math.min(n, list.length); i++) { this.damage(list[i].e, dmg, info); endX = list[i].e.x; }
    if (list.length < n) {
      var bf = this.frontX(f);
      if ((bf - fromX) * d <= rng) { this.damage(f.base, dmg, info); endX = bf; }
      else if (list.length) endX = fromX + d * rng;
    }
    return endX;
  };

  /* ------------------------- Đạn bay ------------------------- */
  Battle.prototype.spawnProj = function (o) {
    o.sx = o.x; o.sh = o.h; o.prog = 0; o.wait = o.wait || 0;
    o.tx = o.tx != null ? o.tx : this.tx(o.target);
    o.th = o.th != null ? o.th : (o.target && o.target.isBase ? 60 : 14);
    o.dist = Math.max(30, Math.abs(o.tx - o.sx) + Math.abs(o.th - o.sh) * 0.6);
    if (o.arc == null) o.arc = 0;
    this.projs.push(o);
  };
  Battle.prototype.stepProjs = function (dt) {
    for (var i = this.projs.length - 1; i >= 0; i--) {
      var p = this.projs[i];
      if (p.wait > 0) { p.wait -= dt; continue; }
      if (p.target && !p.target.isBase && p.target.dead) p.target = null;
      if (p.target) p.tx = this.tx(p.target);
      var lastX = p.x, lastH = p.h;
      p.prog = Math.min(1, p.prog + p.spd * dt / p.dist);
      p.x = p.sx + (p.tx - p.sx) * p.prog;
      p.h = p.sh + (p.th - p.sh) * p.prog + Math.sin(p.prog * Math.PI) * p.arc;
      p.ang = Math.atan2(-(p.h - lastH), p.x - lastX);
      if (p.prog >= 1) { this.impact(p); this.projs.splice(i, 1); }
    }
  };
  Battle.prototype.impact = function (p) {
    var f = this.sides[1 - p.side], i, e;
    if (p.splash > 0) {
      for (i = 0; i < f.units.length; i++) {
        e = f.units[i];
        if (e.dead) continue;
        var dd = Math.abs(e.x - p.x);
        if (dd < p.splash + e.r * 0.5) {
          this.damage(e, p.dmg * (1 - 0.4 * dd / (p.splash + e.r)), p.info);
          if (p.slow) e.slowT = Math.max(e.slowT, p.slow);
        }
      }
      if (Math.abs(this.frontX(f) - p.x) < p.splash + 12) this.damage(f.base, p.dmg, p.info);
    } else {
      var t = p.target;
      if (!t) {
        var bd = 18;
        for (i = 0; i < f.units.length; i++) { e = f.units[i]; if (!e.dead && Math.abs(e.x - p.x) < bd + e.r) { bd = Math.abs(e.x - p.x); t = e; } }
      }
      if (t) { this.damage(t, p.dmg, p.info); if (p.slow && !t.isBase) t.slowT = Math.max(t.slowT || 0, p.slow); }
    }
    this.ev({ t: 'impact', kind: p.kind, x: p.x, h: p.h, splash: p.splash, side: p.side });
  };

  /* ------------------------- Tháp ------------------------- */
  Battle.prototype.towerPos = function (s, slot) {
    return { x: s.base.x + s.dir * 14, h: 96 + slot * 34 };
  };
  Battle.prototype.stepTowers = function (s, dt) {
    var f = this.foe(s);
    for (var k = 0; k < s.towers.length; k++) {
      var tw = s.towers[k];
      if (!tw) continue;
      if (tw.flash > 0) tw.flash -= dt;
      tw.cd -= dt;
      var tt = CT.TOWER_TYPES[tw.type];
      var best = null, bd = 1e9;
      for (var i = 0; i < f.units.length; i++) {
        var e = f.units[i];
        if (e.dead) continue;
        var dd = (e.x - s.base.x) * s.dir;
        if (dd >= 0 && dd <= tt.range && dd < bd) { bd = dd; best = e; }
      }
      if (!best) continue;
      var pos = this.towerPos(s, k);
      tw.ang = Math.atan2(pos.h - 14, (best.x - pos.x) * s.dir);
      if (tw.cd > 0) continue;
      tw.cd = tt.rate;
      tw.flash = 0.12;
      var dmg = tt.dmg * B.ERA_POW[s.era] * CT.TOWER_LV_DMG[tw.lv] * s.mods.towerDmg;
      var info = { side: s.id, role: 'tower', vsBase: 1 };
      var kind = CT.TOWER_PROJ[s.era][tw.type];
      if (tt.pierce) {
        var endX = this.pierceHit(s, s.base.x, tt.range, tt.pierce, dmg, info, null);
        this.beams.push({ x1: pos.x, h1: pos.h, x2: endX, h: 16, kind: kind, side: s.id, life: 0.25, max: 0.25, tower: true });
        this.ev({ t: 'shoot', kind: kind, x: pos.x, tower: true });
      } else {
        this.spawnProj({ side: s.id, x: pos.x, h: pos.h, target: best, dmg: dmg, splash: tt.splash || 0, slow: tt.slow || 0,
          kind: kind, info: info, spd: tt.splash ? 380 : 560, arc: tt.splash ? 40 : 10 });
        this.ev({ t: 'shoot', kind: kind, x: pos.x, tower: true });
      }
    }
  };

  /* ------------------------- Chiêu của trùm ------------------------- */
  Battle.prototype.bossAbility = function (u, s, f) {
    var d = u.dir, i, e, info = { side: u.side, role: 'boss', vsBase: 1 };
    this.ev({ t: 'ability', ability: u.ability, x: u.x, side: u.side });
    if (u.ability === 'stomp' || u.ability === 'slam') {
      var reach = u.ability === 'stomp' ? 150 : 230;
      for (i = 0; i < f.units.length; i++) {
        e = f.units[i];
        if (e.dead) continue;
        var dd = (e.x - u.x) * d;
        if (dd > -30 && dd < reach) {
          this.damage(e, u.dmg * 0.7, info);
          if (u.ability === 'stomp') e.stunT = Math.max(e.stunT, 1.4);
          else if (!e.boss) e.x = clamp(e.x + d * 45, 60, B.WORLD_W - 60);
        }
      }
    } else if (u.ability === 'summon') {
      for (i = 0; i < 2; i++) { var m = this.makeUnit(s, u.era, i, { summon: true }); m.x = u.x + d * (10 + i * 8); m.lane = i * 2; }
    } else if (u.ability === 'barrage') {
      for (i = 0; i < 6; i++) {
        var tx = u.x + d * (120 + this.rng() * 380);
        this.spawnProj({ side: u.side, x: u.x, h: 70, tx: tx, th: 0, target: null, dmg: u.dmg * 0.6, splash: 60, kind: 'shell', info: info, spd: 360, arc: 120, wait: i * 0.15 });
      }
    } else if (u.ability === 'beam') {
      var endX = this.pierceHit(s, u.x, 460, 99, u.dmg * 0.9, info, null);
      this.beams.push({ x1: u.x + d * 30, h1: 70, x2: endX, h: 20, kind: 'titan', side: u.side, life: 0.6, max: 0.6 });
    }
  };

  /* ------------------------- Phép thuật ------------------------- */
  // Quân địch gần thành ta nhất (tiền tuyến của địch)
  Battle.prototype.enemyFront = function (s) {
    var f = this.foe(s), best = null, bd = 1e9;
    for (var i = 0; i < f.units.length; i++) {
      var e = f.units[i];
      if (e.dead) continue;
      var dd = (e.x - s.base.x) * s.dir;
      if (dd < bd) { bd = dd; best = e; }
    }
    return best;
  };
  Battle.prototype.cast = function (sid, slot) {
    var s = this.sides[sid], sp = s.spells[slot];
    if (!sp || sp.cd > 0) return false;
    sp.cd = sp.max;
    var f = this.foe(s), pow = B.ERA_POW[s.era], P = CT.SPELL_POWER, i, e, d = s.dir;
    var front = this.enemyFront(s);
    var cx = front ? front.x + d * 70 : this.frontX(f) - d * 60;
    var info = { side: sid, role: 'spell', vsBase: 0.5 };
    this.ev({ t: 'spell', id: sp.id, side: sid, x: cx });
    switch (sp.id) {
      case 'meteor':
        for (i = 0; i < 8; i++) {
          var mx = cx + (this.rng() - 0.5) * 260;
          this.spawnProj({ side: sid, x: mx - d * 160, h: 440, tx: mx, th: 0, target: null, dmg: P.meteor * pow, splash: 55, kind: 'meteor', info: info, spd: 520, arc: 0, wait: i * 0.18 });
        }
        break;
      case 'heal':
        for (i = 0; i < s.units.length; i++) { e = s.units[i]; if (!e.dead) e.hp = Math.min(e.maxHp, e.hp + e.maxHp * P.heal); }
        break;
      case 'lightning':
        var list = f.units.filter(function (x) { return !x.dead; }).sort(function (a, b) { return (a.x - b.x) * d; }).slice(0, 6);
        var pts = [];
        for (i = 0; i < list.length; i++) { this.damage(list[i], P.lightning * pow, info); list[i].stunT = Math.max(list[i].stunT, 0.7); pts.push(list[i].x); }
        this.beams.push({ chain: pts, kind: 'lightning', side: sid, life: 0.45, max: 0.45 });
        break;
      case 'rally': s.rallyT = P.rally; break;
      case 'freeze':
        for (i = 0; i < f.units.length; i++) { e = f.units[i]; if (!e.dead) { e.freezeT = P.freeze * (e.boss ? 0.5 : 1); this.damage(e, 10 * pow, info); } }
        break;
      case 'gold': s.gold += P.gold * B.ERA_COST[s.era]; this.ev({ t: 'gold', x: s.base.x + d * 40, v: Math.round(P.gold * B.ERA_COST[s.era]) }); break;
      case 'shield': s.base.shieldT = P.shield; s.guardT = P.shield; break;
      case 'gust':
        for (i = 0; i < f.units.length; i++) {
          e = f.units[i];
          if (e.dead) continue;
          if (!e.boss) e.x = clamp(e.x + d * P.gust, Math.min(B.BASE_X[0], B.BASE_X[1]) + 50, Math.max(B.BASE_X[0], B.BASE_X[1]) - 50);
          e.stunT = Math.max(e.stunT, 0.5);
          this.damage(e, 15 * pow, info);
        }
        break;
      case 'summon':
        for (i = 0; i < P.summon; i++) {
          var g = this.makeUnit(s, s.era, 0, { summon: true, ghost: true, life: 25 });
          g.maxHp *= 1.6; g.hp = g.maxHp; g.dmg *= 1.4; g.x = s.base.x + d * (B.SPAWN_OFF + 10 + i * 12); g.lane = i % 3;
        }
        break;
      case 'quake':
        for (i = 0; i < f.units.length; i++) { e = f.units[i]; if (!e.dead) { e.stunT = Math.max(e.stunT, e.boss ? 1.2 : 2.5); this.damage(e, P.quake * pow, info); } }
        break;
      case 'arrows':
        for (i = 0; i < 30; i++) {
          var ax = cx + d * (this.rng() * 560 - 200);
          this.spawnProj({ side: sid, x: ax - d * 120, h: 400, tx: ax, th: 0, target: null, dmg: P.arrows * pow, splash: 18, kind: 'arrow', info: info, spd: 700, arc: 0, wait: this.rng() * 1.6 });
        }
        break;
      case 'orbital':
        s.orbital = { x: this.frontX(s), t: 0, hit: {} };
        break;
    }
    return true;
  };
  Battle.prototype.stepOrbital = function (s, dt) {
    var o = s.orbital, f = this.foe(s), d = s.dir;
    o.t += dt;
    var endX = this.frontX(f);
    var total = Math.abs(endX - this.frontX(s));
    o.x = this.frontX(s) + d * Math.min(total, total * o.t / 2.2);
    var pow = B.ERA_POW[s.era], info = { side: s.id, role: 'spell', vsBase: 1 };
    for (var i = 0; i < f.units.length; i++) {
      var e = f.units[i];
      if (!e.dead && !o.hit[e.id] && Math.abs(e.x - o.x) < 34) { o.hit[e.id] = 1; this.damage(e, CT.SPELL_POWER.orbital * pow, info); }
    }
    if (o.t >= 2.2) {
      this.damage(f.base, CT.SPELL_POWER.orbital * pow * 1.5, info);
      s.orbital = null;
      this.ev({ t: 'impact', kind: 'orbitalEnd', x: endX, h: 0, splash: 80 });
    }
  };

  /* ========================= ĐIỀU KHIỂN ĐỊCH (CHIẾN DỊCH) ========================= */
  function EnemyDirector(b, s) {
    this.b = b; this.s = s;
    this.bigT = B.BIG_WAVE_FIRST;
    this.spellT = 30;
    this.bosses = b.def.boss ? 1 : 0;
    if (b.mods.bosses) this.bosses = b.mods.bosses;
    this.bossT = B.BOSS_TIME;
    this.rush = 0;
    this.group = B.GROUP(b.i);
    this.gather = B.GROUP(b.i) > 1;
    this.next = this.pick();
  }
  EnemyDirector.prototype.pick = function () {
    var b = this.b, s = this.s, W = [5, 3, 2, 1.6, 1.1, 0.9], av = s.avail, w = [], tot = 0, i;
    var cnt = { melee: 0, ranged: 0, tank: 0, cav: 0, siege: 0, elite: 0 };
    if (b.i >= B.enemyCounterFrom) {
      var pu = b.sides[0].units;
      for (i = 0; i < pu.length; i++) if (!pu[i].dead && cnt[pu[i].role] != null) cnt[pu[i].role]++;
    }
    for (i = 0; i < av.length; i++) {
      var role = CT.ERAS[s.era].units[av[i]].role, ww = W[av[i]];
      if (role === 'cav' && cnt.ranged + cnt.siege >= 3) ww *= 2.5;
      if (role === 'siege' && cnt.tank + cnt.elite >= 2) ww *= 2.2;
      if (role === 'melee' && cnt.cav >= 2) ww *= 1.8;
      if (role === 'tank' && cnt.ranged >= 3) ww *= 2;
      w.push(ww); tot += ww;
    }
    var r = b.rng() * tot;
    for (i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return av[i]; }
    return av[0];
  };
  EnemyDirector.prototype.update = function (dt) {
    var b = this.b, s = this.s, t = b.t;
    var ramp = Math.min(1, t / B.ENEMY_RAMP_TIME) * B.ENEMY_RAMP_MAX + Math.max(0, t - B.ENEMY_RAMP_TIME) / B.ENEMY_RAMP_TIME * B.ENEMY_RAMP_LATE;
    var inc = s.incomeBase * (1 + ramp);
    s.gold += inc * dt;
    if (b.i >= B.BIG_WAVE_FROM && t >= this.bigT) {
      this.bigT += B.BIG_WAVE_EVERY;
      s.gold += inc * B.BIG_WAVE_GOLD;
      this.rush = 8;
      b.ev({ t: 'bigwave' });
    }
    if (this.rush > 0) { this.rush -= dt; s.trainT += dt * 1.5; }
    var guard = 0;
    while (s.queue.length < (this.rush > 0 ? 5 : 2) && s.gold >= CT.unitCost(s.era, this.next) && guard++ < 6) {
      s.gold -= CT.unitCost(s.era, this.next);
      s.queue.push(this.next);
      this.next = this.pick();
    }
    // Gom quân sau cổng thành rồi mới xuất kích cùng lúc
    var held = 0, threat = false, pu = b.sides[0].units, k2;
    for (k2 = 0; k2 < s.units.length; k2++) if (s.units[k2].hold && !s.units[k2].dead) held++;
    for (k2 = 0; k2 < pu.length; k2++) if (!pu[k2].dead && (s.base.x - pu[k2].x) < 520) { threat = true; break; }
    if (held === 0) this.holdT = 0; else this.holdT = (this.holdT || 0) + dt;
    if (held && (held >= this.group || this.holdT > B.GROUP_WAIT || threat || this.rush > 0)) {
      for (k2 = 0; k2 < s.units.length; k2++) s.units[k2].hold = false;
      this.holdT = 0;
      this.group = B.GROUP(b.i) + Math.floor(b.rng() * 3);
    }
    // Dư vàng (đã đủ quân) thì luyện binh cho quân mạnh hơn
    if (s.drill < 8 && s.gold > CT.unitCost(s.era, 5) * B.ENEMY_DRILL_GOLD) { s.gold -= CT.unitCost(s.era, 5) * 3; s.drill++; }
    if (this.bosses > 0 && t >= this.bossT) {
      this.bosses--; this.bossT += 60;
      b.makeBoss(s, s.era);
    }
    if (s.spells.length && t >= this.spellT) {
      this.spellT = t + 4;
      for (var k = 0; k < s.spells.length; k++) {
        var sp = s.spells[k];
        if (sp.cd > 0) continue;
        if (aiWantsSpell(b, s, sp.id, 0.8)) { b.cast(s.id, k); this.spellT = t + B.ENEMY_SPELL_EVERY; break; }
      }
    }
  };

  /* ========================= ĐIỀU KHIỂN ĐỊCH (SINH TỒN) ========================= */
  function SurvivalDirector(b, s) {
    this.b = b; this.s = s;
    this.bigT = 60; this.bossT = B.SURV_BOSS_EVERY; this.rush = 0;
    this.next = 0;
  }
  SurvivalDirector.prototype.update = function (dt) {
    var b = this.b, s = this.s, t = b.t;
    var era = Math.min(4, Math.floor(t / B.SURV_ERA_EVERY));
    if (era !== s.era) {
      s.era = era;
      if (era >= 2 && !s.towers[0]) { s.slots = 1; s.towers[0] = { type: 0, lv: 0, cd: 1, ang: 0 }; }
      if (era >= 3) { s.slots = 2; if (!s.towers[1]) s.towers[1] = { type: 1, lv: 0, cd: 1, ang: 0 }; }
      b.ev({ t: 'enemyEra', era: era });
    }
    var g = 1 + t * B.SURV_STAT_GROW;
    s.mods.hp = s.mods.dmg = s.mods.towerDmg = g;
    var inc = B.PLAYER_INCOME * B.ERA_COST[era] * B.SURV_INCOME * (1 + t * B.SURV_INCOME_GROW);
    s.gold += inc * dt;
    if (t >= this.bigT) { this.bigT += B.BIG_WAVE_EVERY; s.gold += inc * B.BIG_WAVE_GOLD; this.rush = 8; b.ev({ t: 'bigwave' }); }
    if (this.rush > 0) { this.rush -= dt; s.trainT += dt * 1.5; }
    if (t >= this.bossT) { this.bossT += B.SURV_BOSS_EVERY; b.makeBoss(s, era); s.base.bossLock = 0; }
    var guard = 0;
    while (s.queue.length < (this.rush > 0 ? 5 : 2) && s.gold >= CT.unitCost(era, this.next) && guard++ < 6) {
      s.gold -= CT.unitCost(era, this.next);
      s.queue.push(this.next);
      var W = [5, 3, 2, 1.6, 1.1, 0.9], tot = 0, i;
      for (i = 0; i < 6; i++) tot += W[i];
      var r = b.rng() * tot;
      for (i = 0; i < 6; i++) { r -= W[i]; if (r <= 0) break; }
      this.next = Math.min(i, 5);
    }
  };

  /* ========================= AUTO (máy chơi thay người) ========================= */
  // Chơi khá nhưng không giỏi bằng người chơi chăm chú: không khắc chế, phản ứng chậm.
  function aiWantsSpell(b, s, id, eager) {
    var f = b.foe(s), d = s.dir, i, near = 0, total = 0, boss = false, mine = 0, hurt = 0;
    for (i = 0; i < f.units.length; i++) {
      var e = f.units[i];
      if (e.dead) continue;
      total++;
      if (e.boss) boss = true;
      if ((e.x - s.base.x) * d < 650) near++;
    }
    for (i = 0; i < s.units.length; i++) { if (!s.units[i].dead) { mine++; if (s.units[i].hp < s.units[i].maxHp * 0.5) hurt++; } }
    var need = Math.round(4 / (eager || 1));
    switch (id) {
      case 'gold': return true;
      case 'heal': return hurt >= 3;
      case 'rally': return mine >= 6;
      case 'shield': return s.base.hp < s.base.maxHp * 0.55 && near >= 3;
      case 'summon': return near >= 3 || mine < 2;
      case 'orbital': return total >= 7 || boss;
      case 'freeze': case 'quake': return near >= need + 1 || (boss && near >= 2);
      default: return total >= need || (boss && total >= 2);
    }
  }
  CT.aiWantsSpell = aiWantsSpell;

  function AutoAI(b, s) { this.b = b; this.s = s; this.t = 0.5; this.towerPick = 0; }
  CT.AutoAI = AutoAI;
  AutoAI.prototype.update = function (dt) {
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.7;
    var b = this.b, s = this.s, f = b.foe(s), d = s.dir, era = s.era, i;
    var threat = 0;
    for (i = 0; i < f.units.length; i++) if (!f.units[i].dead && (f.units[i].x - s.base.x) * d < 600) threat++;
    if (b.canEvolve(s)) { b.evolve(s.id); return; }
    // Phép
    for (i = 0; i < s.spells.length; i++) if (s.spells[i].cd <= 0 && aiWantsSpell(b, s, s.spells[i].id, 1)) { b.cast(s.id, i); break; }
    // Khai mỏ
    var mc = CT.mineCost(era, s.mineLv);
    if (s.mineLv < 3 && b.t > 12 && threat < 3 && s.gold >= mc + 20 * B.ERA_COST[era]) { b.upgradeMine(s.id); return; }
    // Luyện binh khi dư vàng hoặc đủ quân
    var dc = CT.drillCost(era, s.drill);
    if (s.gold >= dc + 60 * B.ERA_COST[era] && (b.aliveCount(s) >= B.MAX_UNITS - 6 || s.gold > dc * 1.4)) { b.upgradeDrill(s.id); return; }
    // Tháp
    if (s.towerAvail.length) {
      var pref = [1, 0, 3, 2].filter(function (x) { return s.towerAvail.indexOf(x) >= 0; });
      for (var k = 0; k < s.slots; k++) {
        if (!s.towers[k]) {
          var ty = pref[this.towerPick % pref.length];
          if ((b.t > 40 || threat >= 4) && s.gold >= CT.towerCost(era, ty, 0) + 50 * B.ERA_COST[era]) { b.buildTower(s.id, k, ty); this.towerPick++; return; }
          break;
        }
      }
      if (s.gold > 380 * B.ERA_COST[era]) {
        for (k = 0; k < s.slots; k++) if (s.towers[k] && s.towers[k].lv < 2) { b.upgradeTower(s.id, k); return; }
      }
    }
    // Quân
    if (s.queue.length < 3) {
      var want = [3, 2, 1, 1, 1, 1], cnt = [0, 0, 0, 0, 0, 0];
      for (i = 0; i < s.units.length; i++) if (!s.units[i].dead && s.units[i].era === era && !s.units[i].summon) cnt[s.units[i].idx]++;
      for (i = 0; i < s.queue.length; i++) cnt[s.queue[i]]++;
      var best = -1, bs = -1;
      for (i = 0; i < s.avail.length; i++) {
        var ix = s.avail[i], sc = want[ix] / (cnt[ix] + 1);
        if (sc > bs) { bs = sc; best = ix; }
      }
      if (best >= 0) {
        if (b.train(s.id, best) !== true) {
          // Không đủ tiền con mắc: nếu bị ép thì mua quân rẻ nhất
          if (threat >= 3 || best <= 1) b.train(s.id, s.avail[0]);
        }
      }
    }
  };

})(typeof window !== 'undefined' ? (window.CT = window.CT || {}) : (globalThis.CT = globalThis.CT || {}));
