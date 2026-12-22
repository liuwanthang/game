/* =========================================================
   THỢ MỎ ĐÀO SÂU — LOGIC GAME (không phụ thuộc canvas/DOM)
   Có thể chạy bằng node để mô phỏng (xem tools/sim.js).
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM;
  const { BAL, T, MINERALS, UPGRADES, ITEMS, ITEM_FX, BOSSES, MONSTERS, GOALS, COSTUMES, World } = TM;
  const LR = BAL.LAYER_ROWS;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const HW = 0.4, HH = 0.4; // nửa kích thước xe

  /* ---------------- DỮ LIỆU LƯU ---------------- */
  TM.newSave = function (seed) {
    const up = {}; UPGRADES.forEach(u => (up[u.key] = 0));
    const items = {}; ITEMS.forEach(it => (items[it.key] = 0));
    items.bomb = 2; items.fuelcan = 1;
    return {
      v: 1, seed: seed >>> 0, coins: BAL.START_COINS, up, items,
      costume: 'ti', owned: ['ti'], found: MINERALS.map(() => 0),
      bosses: 0, bossHp: BOSSES.map(b => b.hp), goal: 0,
      stats: { sold: 0, earned: 0, maxDepth: 0, time: 0, kills: 0, trips: 0, chests: 0 },
      hints: {}, tiles: null, muted: false,
    };
  };

  /* ---------------- LỚP GAME ---------------- */
  function Game(save) {
    this.save = save;
    this.world = new World(save.seed);
    if (save.tiles) this.world.load(save.tiles);
    this.reopenSeals();
    this.input = { l: 0, r: 0, u: 0, d: 0 };
    this.events = [];
    this.monsters = []; this.falling = []; this.pending = []; this.projs = [];
    this.bombs = []; this.fires = []; this.boss = null; this.time = 0;
    this.cargo = [];
    this.p = { x: 16.5, y: -HH, vx: 0, vy: 0, face: 1, fdown: false, grounded: false, dig: null,
      inv: 0, shield: 0, flare: 0, slow: 0, hp: 0, fuel: 0, state: 'town', st: 0, drilling: false, hardBump: 0, hot: 0 };
    this.p.hp = this.maxHp(); this.p.fuel = this.maxFuel();
    this.underground = false;
  }
  TM.Game = Game;

  Game.prototype.emit = function (type, data) { this.events.push(Object.assign({ type }, data || {})); };
  Game.prototype.lvl = function (k) { return this.save.up[k]; };
  Game.prototype.upVal = function (k) { const u = UPGRADES.find(u => u.key === k); return u.val[this.save.up[k]]; };
  Game.prototype.maxHp = function () { return this.upVal('hull'); };
  Game.prototype.maxFuel = function () { return this.upVal('fuel'); };
  Game.prototype.cargoMax = function () { return this.upVal('cargo'); };
  Game.prototype.drillLvl = function () { return this.save.up.drill + 1; };
  Game.prototype.drillDmg = function () { return UPGRADES[0].dmg[this.save.up.drill]; };
  Game.prototype.depthM = function () { return Math.max(0, Math.floor(this.p.y * BAL.METERS_PER_ROW)); };
  Game.prototype.temp = function () { return BAL.TEMP_BASE + Math.max(0, this.p.y) * BAL.METERS_PER_ROW * BAL.TEMP_PER_M; };
  Game.prototype.cargoValue = function () { return this.cargo.reduce((s, k) => s + MINERALS[k].value, 0); };
  Game.prototype.hint = function (key, text, icon) {
    if (this.save.hints[key]) return;
    this.save.hints[key] = 1;
    this.emit('hint', { text, icon });
  };

  // Mở lại lỗ phong ấn của các trùm đã hạ (khi tải game)
  Game.prototype.reopenSeals = function () {
    for (let l = 0; l < Math.min(this.save.bosses, BAL.LAYERS - 1); l++) this.openSeal(l, true);
  };
  Game.prototype.openSeal = function (l, quiet) {
    const s = l * LR;
    for (let y = s + 97; y <= s + 99; y++) for (let x = 13; x <= 18; x++) {
      if (this.world.get(x, y) === T.SEAL) this.world.set(x, y, T.EMPTY);
    }
    if (!quiet) this.emit('sealOpen', { l });
  };

  /* ---------------- VA CHẠM ---------------- */
  Game.prototype.solidAt = function (tx, ty) {
    if (tx <= 0 || tx >= BAL.W - 1) return true;
    if (ty < 0) return false;
    return this.world.solid(tx, ty);
  };
  // Di chuyển một vật hình hộp (cx, cy, nửa rộng hw, nửa cao hh) — trả về cờ chạm
  Game.prototype.moveBox = function (o, hw, hh, dx, dy) {
    const res = { l: false, r: false, u: false, d: false };
    if (dx) {
      o.x += dx;
      const y0 = Math.floor(o.y - hh + 0.001), y1 = Math.floor(o.y + hh - 0.001);
      if (dx > 0) {
        const tx = Math.floor(o.x + hw);
        for (let ty = y0; ty <= y1; ty++) if (this.solidAt(tx, ty)) { o.x = tx - hw - 0.0005; res.r = true; break; }
      } else {
        const tx = Math.floor(o.x - hw);
        for (let ty = y0; ty <= y1; ty++) if (this.solidAt(tx, ty)) { o.x = tx + 1 + hw + 0.0005; res.l = true; break; }
      }
    }
    if (dy) {
      o.y += dy;
      const x0 = Math.floor(o.x - hw + 0.001), x1 = Math.floor(o.x + hw - 0.001);
      if (dy > 0) {
        const ty = Math.floor(o.y + hh);
        for (let tx = x0; tx <= x1; tx++) if (this.solidAt(tx, ty)) { o.y = ty - hh - 0.0005; res.d = true; break; }
      } else {
        const ty = Math.floor(o.y - hh);
        for (let tx = x0; tx <= x1; tx++) if (this.solidAt(tx, ty)) { o.y = ty + 1 + hh + 0.0005; res.u = true; break; }
      }
    }
    return res;
  };

  /* ---------------- VÒNG CẬP NHẬT ---------------- */
  Game.prototype.update = function (dt) {
    dt = Math.min(dt, 0.05);
    this.time += dt;
    this.save.stats.time += dt;
    const p = this.p;
    if (p.state === 'lift') {
      // bóng bay kéo xe về nhà
      p.st += dt; p.y -= dt * 3;
      if (p.st > 1.5) this.arriveHome(p.liftReason);
      this.updateFx(dt);
      return;
    }
    if (p.state === 'menu') return;
    this.updatePlayer(dt);
    this.updateMonsters(dt);
    this.updateBoss(dt);
    this.updateFx(dt);
    this.checkGoals();
  };

  Game.prototype.updatePlayer = function (dt) {
    const p = this.p, inp = this.input, w = this.world;
    p.inv = Math.max(0, p.inv - dt); p.shield = Math.max(0, p.shield - dt);
    p.flare = Math.max(0, p.flare - dt); p.slow = Math.max(0, p.slow - dt);
    p.hardBump = Math.max(0, p.hardBump - dt);
    const under = p.y > 0.2;
    if (under && !this.underground) { this.underground = true; p.state = 'play'; this.save.stats.trips++; }
    if (!under && this.underground && p.y < -0.3) { this.underground = false; this.arriveHome('fly'); return; }

    const dirX = (inp.r ? 1 : 0) - (inp.l ? 1 : 0);
    if (dirX) { p.face = dirX; p.fdown = false; }
    if (inp.d && !dirX) p.fdown = true;
    if (inp.u) p.fdown = false;
    p.drilling = !!(dirX || inp.d || p.dig);

    // xăng
    if (under) {
      const lm = BAL.FUEL_LAYER_MUL[w.layerOf(p.y)];
      let use = BAL.FUEL_IDLE;
      if (dirX) use += BAL.FUEL_MOVE;
      if (inp.u) use += BAL.FUEL_FLY;
      if (p.dig) use += BAL.FUEL_DIG;
      p.fuel -= use * lm * dt;
      if (p.fuel <= this.maxFuel() * 0.2) this.hint('lowfuel', 'Xăng sắp hết! Bấm 🏠 để về nhà nhé', '⛽');
      if (p.fuel <= 0) { p.fuel = 0; this.startLift('fuel'); return; }
      // nóng
      const over = this.temp() - this.upVal('cooler');
      p.hot = over;
      if (over > 0) {
        this.hint('hot', 'Nóng quá! Nâng cấp ❄️ Quạt mát nhé', '🌡️');
        if (!p.shield) this.hurt(over * BAL.HEAT_DMG * dt, true);
      }
      if (p.hp <= 0) return;
    } else p.hot = 0;

    // đang đào
    if (p.dig) {
      const d = p.dig;
      d.t += dt;
      const k = Math.min(1, d.t / d.dur);
      const e = k * k * (3 - 2 * k);
      p.x = d.sx + (d.tx + 0.5 - d.sx) * e;
      p.y = d.sy + (d.ty + 0.5 - d.sy) * e;
      if (k >= 1) { p.dig = null; this.finishDig(d.tx, d.ty); p.vx = 0; p.vy = 0; }
      this.pickupNuggets();
      return;
    }

    // thử đào ngang / xuống
    if (p.grounded && dirX) {
      const tx = Math.floor(p.x + dirX * (HW + 0.08)), ty = Math.floor(p.y);
      if (this.solidAt(tx, ty) && this.tryDig(tx, ty)) return;
    }
    let slide = 0;
    if (p.grounded && inp.d && !dirX) {
      const tx = Math.floor(p.x), ty = Math.floor(p.y + HH + 0.1);
      if (this.solidAt(tx, ty)) { if (this.tryDig(tx, ty)) return; }
      else slide = (tx + 0.5 - p.x); // đứng trên mép hố: tự trượt vào giữa để rơi xuống
    }

    // di chuyển
    const spd = this.upVal('engine') * (p.slow ? 0.55 : 1);
    const target = slide ? Math.sign(slide) * Math.min(spd, Math.abs(slide) * 10 + 1) : dirX * spd;
    const a = BAL.ACCEL * dt * (p.grounded ? 1 : 0.7);
    if (p.vx < target) p.vx = Math.min(target, p.vx + a);
    else if (p.vx > target) p.vx = Math.max(target, p.vx - a);
    if (inp.u) {
      p.vy -= BAL.THRUST * dt;
      const fm = BAL.FLY_MAX * (0.8 + this.save.up.engine * 0.08) * (p.slow ? 0.6 : 1);
      if (p.vy < -fm) p.vy = -fm;
    }
    p.vy = Math.min(BAL.MAX_FALL, p.vy + BAL.GRAVITY * dt);
    const vyBefore = p.vy;
    const c = this.moveBox(p, HW, HH, p.vx * dt, p.vy * dt);
    if (c.l || c.r) p.vx = 0;
    if (c.u) p.vy = Math.max(0, p.vy);
    const wasGround = p.grounded;
    p.grounded = c.d;
    if (c.d) {
      if (!wasGround && vyBefore > BAL.FALL_SAFE && under) {
        this.hurt((vyBefore - BAL.FALL_SAFE) * BAL.FALL_DMG);
        this.emit('thud', { x: p.x, y: p.y + HH });
      } else if (!wasGround && vyBefore > 4) this.emit('land', { x: p.x, y: p.y + HH });
      p.vy = 0;
    }
    if (p.y > 0 && !c.d && p.grounded === false) {
      // kiểm tra lại có đang đứng không (đứng yên trên nền)
      const ty = Math.floor(p.y + HH + 0.02);
      const x0 = Math.floor(p.x - HW + 0.001), x1 = Math.floor(p.x + HW - 0.001);
      for (let tx = x0; tx <= x1; tx++) if (this.solidAt(tx, ty) && p.vy >= 0 && ty - (p.y + HH) < 0.02) p.grounded = true;
    }
    this.pickupNuggets();

    // dung nham
    const lx = Math.floor(p.x), ly = Math.floor(p.y + 0.2);
    if (w.get(lx, ly) === T.LAVA || w.get(lx, Math.floor(p.y + HH - 0.05)) === T.LAVA) {
      // chạm dung nham: bị bỏng một cái rồi bật mạnh lên khỏi vũng (dễ hiểu cho bé)
      if (!p.shield) this.hurt(BAL.LAVA_DMG);
      p.vy = -9; p.grounded = false;
      this.hint('lava', 'Dung nham nóng lắm! Tránh xa nhé', '🔥');
    }
  };

  Game.prototype.tryDig = function (tx, ty) {
    const p = this.p, w = this.world;
    const t = w.get(tx, ty);
    const h = w.hardness(t, ty);
    if (h === Infinity) {
      if (t === T.SEAL && p.hardBump <= 0) { p.hardBump = 1.2; this.emit('bump', { x: tx + 0.5, y: ty + 0.5, text: 'Đánh bại trùm để mở!' }); }
      return false;
    }
    if (BAL.DIG_REQ[h] > this.drillLvl()) {
      if (p.hardBump <= 0) {
        p.hardBump = 1.2;
        this.emit('bump', { x: tx + 0.5, y: ty + 0.5, text: 'Cứng quá! Cần mũi khoan cấp ' + BAL.DIG_REQ[h] });
        this.hint('hard', 'Đá cứng quá! Về nhà nâng cấp 🔩 Mũi khoan', '🔩');
      }
      return false;
    }
    let dur = BAL.DIG_TIME[h] / this.upVal('drill');
    if (t >= T.ORE && t < T.ORE + 20) dur *= 1.15;
    p.dig = { tx, ty, t: 0, dur, sx: p.x, sy: p.y, tile: t };
    p.vx = 0; p.vy = 0;
    this.emit('digStart', { x: tx + 0.5, y: ty + 0.5, tile: t });
    return true;
  };

  Game.prototype.finishDig = function (tx, ty) {
    const w = this.world, t = w.get(tx, ty), l = w.layerOf(ty);
    if (t >= T.ORE && t < T.ORE + 20) {
      const k = t - T.ORE;
      if (this.cargo.length < this.cargoMax()) { w.set(tx, ty, T.EMPTY); this.collect(k, tx + 0.5, ty + 0.5); }
      else { w.set(tx, ty, T.NUG + k); this.emit('full', { x: tx + 0.5, y: ty + 0.5 }); this.hint('full', 'Túi đầy rồi! Bấm 🏠 về nhà bán quặng', '🎒'); }
    } else if (t === T.CHEST) {
      w.set(tx, ty, T.EMPTY); this.openChest(tx, ty, l);
    } else if (t === T.GAS) {
      w.set(tx, ty, T.EMPTY);
      if (!this.p.shield) this.hurt(BAL.GAS_DMG[l]);
      this.emit('gas', { x: tx + 0.5, y: ty + 0.5 });
      this.hint('gas', 'Bụp! Đất có bong bóng tím là túi khí, cẩn thận nhé', '💨');
    } else {
      w.set(tx, ty, T.EMPTY);
    }
    this.emit('dug', { x: tx + 0.5, y: ty + 0.5, tile: t, l });
    this.checkBoulder(tx, ty - 1);
    const dm = Math.floor(ty * BAL.METERS_PER_ROW);
    if (dm > this.save.stats.maxDepth) this.save.stats.maxDepth = dm;
  };

  Game.prototype.collect = function (k, x, y) {
    this.cargo.push(k);
    const first = this.save.found[k] === 0;
    this.save.found[k]++;
    this.emit('ore', { k, x, y, first });
    if (first) this.emit('newMineral', { k });
    if (this.cargo.length >= this.cargoMax()) this.hint('full', 'Túi đầy rồi! Bấm 🏠 về nhà bán quặng', '🎒');
  };

  Game.prototype.pickupNuggets = function () {
    const p = this.p, w = this.world;
    const x0 = Math.floor(p.x - HW), x1 = Math.floor(p.x + HW), y0 = Math.floor(p.y - HH), y1 = Math.floor(p.y + HH);
    for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = w.get(tx, ty);
      if (t >= T.NUG && t < T.NUG + 20 && this.cargo.length < this.cargoMax()) {
        w.set(tx, ty, T.EMPTY);
        this.collect(t - T.NUG, tx + 0.5, ty + 0.5);
      }
    }
  };

  Game.prototype.openChest = function (tx, ty, l) {
    const coins = BAL.CHEST_COINS[l];
    this.save.coins += coins;
    this.save.stats.chests++;
    const keys = ['bomb', 'tnt', 'repair', 'fuelcan', 'shield', 'flare'];
    const it = keys[(tx * 7 + ty * 3) % keys.length];
    this.save.items[it] = Math.min(TM.ITEM_MAX, this.save.items[it] + 1);
    this.emit('chest', { x: tx + 0.5, y: ty + 0.5, coins, item: it });
  };

  /* ---------------- ĐÁ TẢNG RƠI ---------------- */
  Game.prototype.checkBoulder = function (tx, ty) {
    if (this.world.get(tx, ty) !== T.BOULDER) return;
    if (this.pending.some(b => b.tx === tx && b.ty === ty)) return;
    if (this.world.solid(tx, ty + 1)) return;
    this.pending.push({ tx, ty, t: 0.7 });
  };
  Game.prototype.updateBoulders = function (dt) {
    const w = this.world, p = this.p;
    for (let i = this.pending.length - 1; i >= 0; i--) {
      const b = this.pending[i];
      b.t -= dt;
      if (b.t <= 0) {
        this.pending.splice(i, 1);
        if (w.get(b.tx, b.ty) === T.BOULDER && !w.solid(b.tx, b.ty + 1)) {
          w.set(b.tx, b.ty, T.EMPTY);
          this.falling.push({ x: b.tx + 0.5, y: b.ty + 0.5, vy: 0, l: w.layerOf(b.ty) });
          this.checkBoulder(b.tx, b.ty - 1);
        }
      }
    }
    for (let i = this.falling.length - 1; i >= 0; i--) {
      const f = this.falling[i];
      f.vy = Math.min(14, f.vy + BAL.GRAVITY * dt);
      f.y += f.vy * dt;
      // trúng xe
      if (Math.abs(f.x - p.x) < 0.8 && Math.abs(f.y - p.y) < 0.8 && p.state === 'play') {
        if (!p.shield) this.hurt(BAL.BOULDER_DMG[f.l]);
        this.emit('smash', { x: f.x, y: f.y });
        this.falling.splice(i, 1);
        continue;
      }
      // trúng quái
      for (const m of this.monsters) if (!m.dead && Math.abs(f.x - m.x) < 0.8 && Math.abs(f.y - m.y) < 0.8) this.damageMonster(m, 99);
      const tx = Math.floor(f.x), ty = Math.floor(f.y + 0.5);
      if (w.solid(tx, ty)) {
        const ry = ty - 1;
        if (w.get(tx, ry) === T.EMPTY) w.set(tx, ry, T.BOULDER);
        this.emit('thud', { x: f.x, y: ry + 1 });
        this.falling.splice(i, 1);
        this.checkBoulder(tx, ry);
      }
    }
  };

  /* ---------------- MÁU & VỀ NHÀ ---------------- */
  Game.prototype.hurt = function (dmg, silent) {
    const p = this.p;
    if (p.state !== 'play' && p.state !== 'town') return;
    if (!silent) {
      if (p.inv > 0 || p.shield > 0) return;
      p.inv = BAL.INVULN;
      this.emit('hurt', { x: p.x, y: p.y, dmg });
    }
    p.hp -= dmg;
    if (p.hp <= 0) { p.hp = 0; this.startLift('hp'); }
  };
  Game.prototype.startLift = function (reason) {
    const p = this.p;
    if (p.state === 'lift') return;
    p.state = 'lift'; p.st = 0; p.dig = null; p.liftReason = reason;
    this.emit('lift', { reason });
  };
  // Nút 🏠: về nhà ngay (miễn phí)
  Game.prototype.goHome = function () {
    if (this.p.state === 'play' && this.p.y > 0.2) { this.startLift('home'); return true; }
    return false;
  };
  Game.prototype.arriveHome = function (reason) {
    const p = this.p, s = this.save;
    const sold = this.cargo.length, value = this.cargoValue();
    s.coins += value; s.stats.sold += sold; s.stats.earned += value;
    this.cargo = [];
    p.x = 16.5; p.y = -HH; p.vx = 0; p.vy = 0; p.dig = null; p.grounded = true;
    p.hp = this.maxHp(); p.fuel = this.maxFuel(); p.inv = 0; p.shield = 0; p.slow = 0; p.flare = 0;
    p.state = 'town'; this.underground = false;
    this.monsters = []; this.projs = []; this.bombs = []; this.fires = []; this.falling = []; this.pending = [];
    if (this.boss) { s.bossHp[this.boss.l] = Math.max(1, this.boss.hp); this.boss = null; }
    this.emit('home', { sold, value, reason });
  };
  // Thang máy xuống trạm k (0 = mặt đất)
  Game.prototype.descend = function (k) {
    const p = this.p;
    k = clamp(k | 0, 0, Math.min(this.save.bosses, BAL.LAYERS - 1));
    this.spawnMonsters();
    if (k === 0) { p.x = 16.5; p.y = -HH; p.state = 'town'; return; }
    p.x = 16.5; p.y = k * LR + 2 - HH - 0.01; p.vx = p.vy = 0;
    p.state = 'play'; this.underground = true; this.save.stats.trips++;
    this.emit('elevator', { k });
  };
  Game.prototype.spawnMonsters = function () {
    this.monsters = this.world.spawns.filter(sp => this.world.get(Math.floor(sp.x), Math.floor(sp.y)) === T.EMPTY).map(sp => {
      const d = MONSTERS[sp.type];
      return { type: sp.type, x: sp.x, y: sp.y, hx: sp.x, hy: sp.y, vx: (Math.random() < 0.5 ? -1 : 1) * d.speed, vy: 0,
        hp: d.hp, max: d.hp, cd: 0, stun: 0, t: Math.random() * 10, dead: false, face: 1, grounded: false, flash: 0 };
    });
  };

  /* ---------------- QUÁI VẬT ---------------- */
  Game.prototype.attackPoint = function () {
    const p = this.p;
    if (p.fdown) return { x: p.x, y: p.y + 0.6 };
    return { x: p.x + p.face * 0.62, y: p.y + 0.05 };
  };
  Game.prototype.damageMonster = function (m, dmg) {
    m.hp -= dmg; m.flash = 0.15; m.stun = 0.45;
    this.emit('hitMon', { x: m.x, y: m.y, dmg });
    if (m.hp <= 0 && !m.dead) {
      m.dead = true;
      const c = Math.round(MONSTERS[m.type].coin * BAL.MONSTER_COIN_MUL);
      this.save.coins += c; this.save.stats.kills++;
      this.emit('kill', { x: m.x, y: m.y, coins: c, mtype: m.type });
    }
  };
  Game.prototype.updateMonsters = function (dt) {
    const p = this.p;
    this.updateBoulders(dt);
    const ap = this.attackPoint();
    for (const m of this.monsters) {
      if (m.dead) continue;
      if (Math.abs(m.y - p.y) > 26) continue; // quái ở xa đứng yên cho nhẹ máy
      const d = MONSTERS[m.type];
      m.t += dt; m.cd = Math.max(0, m.cd - dt); m.stun = Math.max(0, m.stun - dt); m.flash = Math.max(0, m.flash - dt);
      const dx = p.x - m.x, dy = p.y - m.y, dist = Math.hypot(dx, dy);
      if (m.stun > 0) {
        m.vx *= 0.9;
        if (d.move !== 'fly') m.vy = Math.min(BAL.MAX_FALL, m.vy + BAL.GRAVITY * dt);
        else m.vy *= 0.9;
        this.moveBox(m, d.r * 0.9, d.r * 0.9, m.vx * dt, m.vy * dt);
      } else if (d.move === 'fly') {
        let tx, ty;
        if (dist < d.sight && p.state === 'play') { tx = dx / dist; ty = dy / dist; }
        else { tx = (m.hx + Math.sin(m.t * 0.7) * 1.5 - m.x); ty = (m.hy + Math.sin(m.t * 1.3) * 0.6 - m.y); const l = Math.hypot(tx, ty) || 1; tx /= l; ty /= l; tx *= 0.4; ty *= 0.4; }
        m.vx += (tx * d.speed - m.vx) * Math.min(1, dt * 3);
        m.vy += (ty * d.speed - m.vy) * Math.min(1, dt * 3);
        const c = this.moveBox(m, d.r * 0.9, d.r * 0.9, m.vx * dt, m.vy * dt);
        if (c.l || c.r) m.vx *= -0.5; if (c.u || c.d) m.vy *= -0.5;
        if (Math.abs(m.vx) > 0.1) m.face = m.vx > 0 ? 1 : -1;
      } else {
        // bò / nhảy
        if (d.move === 'hop' && m.grounded && dist < 6 && m.cd <= 0 && p.state === 'play') {
          m.vy = -8.5; m.vx = Math.sign(dx) * d.speed * 1.4; m.cd = 1.6 + Math.random();
        }
        m.vy = Math.min(BAL.MAX_FALL, m.vy + BAL.GRAVITY * dt);
        if (m.grounded) {
          const dir = m.vx >= 0 ? 1 : -1;
          // đổi hướng khi gặp tường hoặc mép vực
          const ahead = Math.floor(m.x + dir * (d.r + 0.1));
          const fy = Math.floor(m.y + d.r + 0.2);
          if (this.solidAt(ahead, Math.floor(m.y)) || !this.solidAt(ahead, fy)) m.vx = -dir * d.speed;
          else m.vx = dir * d.speed;
        }
        const c = this.moveBox(m, d.r * 0.9, d.r * 0.9, m.vx * dt, m.vy * dt);
        m.grounded = c.d; if (c.d || c.u) m.vy = 0;
        if (c.l || c.r) m.vx = -m.vx;
        m.face = m.vx > 0 ? 1 : -1;
      }
      if (this.world.get(Math.floor(m.x), Math.floor(m.y)) === T.LAVA && m.type !== 'firebug') this.damageMonster(m, 99);
      if (p.state !== 'play') continue;
      // khoan trúng quái?
      const ad = Math.hypot(ap.x - m.x, ap.y - m.y);
      if (p.drilling && ad < d.r + 0.38) {
        if (!m.hitT || this.time - m.hitT > BAL.HIT_COOLDOWN) {
          m.hitT = this.time;
          this.damageMonster(m, this.drillDmg());
          const kx = m.x - p.x, ky = m.y - p.y, kl = Math.hypot(kx, ky) || 1;
          m.vx = kx / kl * 6; m.vy = ky / kl * 4 - 2;
        }
      } else if (dist < d.r + 0.42 && m.stun <= 0) {
        this.hurt(d.dmg);
        const kl = dist || 1;
        p.vx = dx / kl * BAL.KNOCKBACK; p.vy = -3;
        m.vx = -dx / kl * 3;
      }
    }
    this.monsters = this.monsters.filter(m => !m.dead);
  };

  /* ---------------- TRÙM ---------------- */
  Game.prototype.arena = function (l) {
    const s = l * LR;
    return { x0: 3, x1: BAL.W - 3, y0: s + 87, y1: s + 97, s };
  };
  Game.prototype.updateBoss = function (dt) {
    const p = this.p;
    if (p.state !== 'play') return;
    const l = this.world.layerOf(p.y);
    if (!this.boss && l === this.save.bosses && l < BAL.LAYERS) {
      const a = this.arena(l);
      if (p.y > a.y0 - 0.2 && p.y < a.y1 && p.x > a.x0 && p.x < a.x1) this.startBoss(l);
    }
    if (this.boss) TM.BossAI.update(this, this.boss, dt);
  };
  Game.prototype.startBoss = function (l) {
    const B = BOSSES[l], a = this.arena(l);
    const px = this.p.x < 16 ? a.x1 - 4 : a.x0 + 4;
    this.boss = { l, key: B.key, x: px, y: a.y1 - B.size * 0.5, vx: 0, vy: 0, hp: this.save.bossHp[l], max: B.hp,
      state: 'intro', t: 0, st: 0, face: -1, flash: 0, cycle: 0, r: B.size * 0.5, hitT: 0, danger: false, under: false, hx: px, hy: 0 };
    this.emit('bossStart', { l, name: B.name });
  };
  Game.prototype.damageBoss = function (dmg) {
    const b = this.boss;
    if (!b || b.under || b.state === 'dead') return;
    const mult = b.weak ? 2 : 1;
    b.hp -= dmg * mult; b.flash = 0.15;
    this.emit('hitBoss', { x: b.x, y: b.y, dmg: dmg * mult });
    if (b.hp <= 0) this.killBoss();
  };
  Game.prototype.killBoss = function () {
    const b = this.boss, s = this.save, B = BOSSES[b.l];
    s.bosses = Math.max(s.bosses, b.l + 1);
    s.bossHp[b.l] = 0;
    s.coins += B.coin;
    this.projs = []; this.fires = [];
    const unlock = { 0: 'na', 2: 'bin', 4: 'may' }[b.l];
    if (unlock && !s.owned.includes(unlock)) s.owned.push(unlock);
    this.emit('bossDown', { l: b.l, name: B.name, coins: B.coin, x: b.x, y: b.y, costume: unlock || null });
    this.boss = null;
    if (b.l < BAL.LAYERS - 1) this.openSeal(b.l);
    else this.emit('victory', {});
  };

  /* ---------------- ĐẠN, BOM, LỬA ---------------- */
  Game.prototype.updateFx = function (dt) {
    const p = this.p;
    for (let i = this.projs.length - 1; i >= 0; i--) {
      const q = this.projs[i];
      q.life -= dt;
      q.vy += (q.g || 0) * dt;
      q.x += q.vx * dt; q.y += q.vy * dt;
      let gone = q.life <= 0;
      if (!gone && this.solidAt(Math.floor(q.x), Math.floor(q.y))) {
        gone = true;
        if (q.fire) this.fires.push({ x: q.x, y: Math.floor(q.y) - 0.3, t: 2.2 });
        this.emit('projHit', { x: q.x, y: q.y, kind: q.kind });
      }
      if (!gone && p.state === 'play' && Math.hypot(q.x - p.x, q.y - p.y) < q.r + 0.38) {
        this.hurt(q.dmg);
        if (q.slow) p.slow = 2.2;
        gone = true;
        this.emit('projHit', { x: q.x, y: q.y, kind: q.kind });
      }
      if (gone) this.projs.splice(i, 1);
    }
    for (let i = this.fires.length - 1; i >= 0; i--) {
      const f = this.fires[i];
      f.t -= dt;
      if (f.t <= 0) { this.fires.splice(i, 1); continue; }
      if (p.state === 'play' && Math.abs(f.x - p.x) < 0.7 && Math.abs(f.y - p.y) < 0.8) this.hurt(BOSSES[3].shot * 0.6);
    }
    for (let i = this.bombs.length - 1; i >= 0; i--) {
      const b = this.bombs[i];
      b.t -= dt;
      b.vy = Math.min(BAL.MAX_FALL, b.vy + BAL.GRAVITY * dt);
      const c = this.moveBox(b, 0.25, 0.25, 0, b.vy * dt);
      if (c.d) b.vy = 0;
      if (b.t <= 0) { this.bombs.splice(i, 1); this.explode(b); }
    }
  };
  Game.prototype.explode = function (b) {
    const w = this.world, cx = Math.floor(b.x), cy = Math.floor(b.y);
    for (let y = cy - b.r; y <= cy + b.r; y++) for (let x = cx - b.r; x <= cx + b.r; x++) {
      if (b.r === 2 && Math.abs(x - cx) === 2 && Math.abs(y - cy) === 2) continue; // bo góc
      const t = w.get(x, y);
      if (t === T.LAVA) { w.set(x, y, T.EMPTY); continue; } // bom làm nguội dung nham
      if (y < 0 || t === T.EMPTY || t === T.BEDROCK || t === T.SEAL) continue;
      if (t >= T.NUG && t < T.NUG + 20) continue;
      if (t >= T.ORE && t < T.ORE + 20) w.set(x, y, T.NUG + (t - T.ORE));
      else if (t === T.CHEST) { w.set(x, y, T.EMPTY); this.openChest(x, y, w.layerOf(y)); }
      else w.set(x, y, T.EMPTY);
    }
    for (let x = cx - b.r; x <= cx + b.r; x++) this.checkBoulder(x, cy - b.r - 1);
    for (let y = cy - b.r - 1; y <= cy + b.r; y++) for (let x = cx - b.r; x <= cx + b.r; x++) this.checkBoulder(x, y);
    const R = b.r + 0.9;
    for (const m of this.monsters) if (!m.dead && Math.hypot(m.x - b.x, m.y - b.y) < R + 0.4) this.damageMonster(m, b.dmg);
    if (this.boss && Math.hypot(this.boss.x - b.x, this.boss.y - b.y) < R + this.boss.r) this.damageBoss(b.dmg);
    this.emit('boom', { x: b.x, y: b.y, r: b.r });
  };

  /* ---------------- DÙNG VẬT PHẨM ---------------- */
  Game.prototype.useItem = function (key) {
    const s = this.save, p = this.p;
    if (!s.items[key] || p.state !== 'play') return false;
    if (key === 'fuelcan') { if (p.fuel >= this.maxFuel() - 0.1) return false; p.fuel = Math.min(this.maxFuel(), p.fuel + this.maxFuel() * ITEM_FX.fuelcan); }
    else if (key === 'repair') { if (p.hp >= this.maxHp() - 0.1) return false; p.hp = Math.min(this.maxHp(), p.hp + this.maxHp() * ITEM_FX.repair); }
    else if (key === 'bomb' || key === 'tnt') {
      if (this.bombs.length >= 3) return false;
      const big = key === 'tnt';
      const lvlBonus = this.drillDmg() * (big ? 4 : 2);
      this.bombs.push({ x: p.x, y: p.y, vy: 0, t: ITEM_FX.fuse, r: big ? ITEM_FX.tntR : ITEM_FX.bombR, dmg: (big ? ITEM_FX.tntDmg : ITEM_FX.bombDmg) + lvlBonus, big });
    }
    else if (key === 'flare') p.flare = BAL.FLARE_TIME;
    else if (key === 'shield') p.shield = ITEM_FX.shieldTime;
    s.items[key]--;
    this.emit('item', { key });
    return true;
  };

  /* ---------------- CỬA HÀNG ---------------- */
  Game.prototype.upgradeCost = function (key) {
    const u = UPGRADES.find(u => u.key === key), lv = this.save.up[key];
    return lv >= u.cost.length - 1 ? null : u.cost[lv + 1];
  };
  Game.prototype.buyUpgrade = function (key) {
    const c = this.upgradeCost(key);
    if (c == null || this.save.coins < c) return false;
    this.save.coins -= c; this.save.up[key]++;
    this.p.hp = this.maxHp(); this.p.fuel = this.maxFuel();
    this.emit('upgrade', { key });
    return true;
  };
  Game.prototype.buyItem = function (key) {
    const it = ITEMS.find(i => i.key === key);
    if (!it || this.save.coins < it.price || this.save.items[key] >= TM.ITEM_MAX) return false;
    this.save.coins -= it.price; this.save.items[key]++;
    this.emit('buy', { key });
    return true;
  };
  Game.prototype.setCostume = function (key) {
    if (!this.save.owned.includes(key)) return false;
    this.save.costume = key; return true;
  };
  Game.prototype.totalUpgrades = function () { return Object.values(this.save.up).reduce((a, b) => a + b, 0); };

  /* ---------------- MỤC TIÊU ---------------- */
  Game.prototype.goalProgress = function (g) {
    const s = this.save;
    switch (g.t) {
      case 'depth': return s.stats.maxDepth;
      case 'sell': return s.stats.sold;
      case 'upgrade': return this.totalUpgrades();
      case 'boss': return s.bosses;
      case 'mineral': return s.found.filter(n => n > 0).length;
    }
    return 0;
  };
  Game.prototype.checkGoals = function () {
    const g = GOALS[this.save.goal];
    if (!g) return;
    if (this.goalProgress(g) >= g.n) {
      this.save.coins += g.reward; this.save.goal++;
      this.emit('goal', { text: g.text, reward: g.reward, icon: g.icon });
    }
  };

  /* ---------------- LƯU ---------------- */
  Game.prototype.serialize = function () {
    this.save.tiles = this.world.serialize();
    return this.save;
  };
})(typeof window !== 'undefined' ? window : globalThis);
