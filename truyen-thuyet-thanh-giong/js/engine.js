/* =====================================================================
   LOGIC GAME: người chơi, quái, đạn, nhặt đồ, chuyển màn, lưu tiến trình
   ---------------------------------------------------------------------
   File này không vẽ gì (để có thể chạy thử bằng node). Phần vẽ ở
   render.js, giao diện ở ui.js.
   ===================================================================== */
'use strict';
(function () {
  var B = TG.BALANCE, TS = TG.TS, COLS = TG.COLS, ROWS = TG.ROWS, W = TG.W, H = TG.H;
  var DV = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  TG.DV = DV;
  var OPP = { n: 's', s: 'n', w: 'e', e: 'w' };

  // Giao diện mặc định (để chạy được khi không có trình duyệt)
  var NOOP_UI = {
    toast: function () {}, dialog: function (d) { if (d && d.done) d.done(); }, banner: function () {},
    hud: function () {}, sfx: function () {}, bossBar: function () {}, onEnding: function () {}, onDeath: function () {},
    shake: function () {},
  };

  /* ---------------------------------------------------------------
     TẠO DỮ LIỆU LƯU MỚI
     --------------------------------------------------------------- */
  function newSave() {
    return {
      v: 1, hearts: B.START_HEARTS, hp: B.START_HEARTS * 2, pieces: 0, piecesTotal: 0,
      coins: 0, items: {}, sel: null, staffLv: 0, iron: 0, ironGot: {}, hc: {}, bottles: 0, potions: 0,
      keys: {}, bosskey: {}, bossDone: {}, conn: {}, solved: {}, chest: {}, tmods: {}, flags: {}, hpTaken: {},
      quests: {}, kills: {}, visited: {}, seenRegion: {},
      pos: { map: 'ow', key: TG.START.rx + ',' + TG.START.ry, x: TG.START.x * TS + 8, y: TG.START.y * TS + 8, dir: 's' },
      check: null, stats: { time: 0, deaths: 0, kills: 0 }, finished: false, introDone: false,
    };
  }
  TG.newSave = newSave;

  /* ---------------------------------------------------------------
     ĐỐI TƯỢNG GAME
     --------------------------------------------------------------- */
  function Game(save, ui) {
    this.save = save || newSave();
    this.ui = ui || NOOP_UI;
    this.input = { mx: 0, my: 0, atk: false, item: false, swap: false };
    this.time = 0;
    this.enemies = []; this.projs = []; this.pickups = []; this.fx = []; this.npcs = [];
    this.boss = null; this.trans = null; this.state = 'play'; this.deadT = 0;
    this.player = {
      x: 0, y: 0, dir: 's', hw: 5, hh: 5, atk: 0, atkCd: 0, inv: 0, kbt: 0, kbx: 0, kby: 0,
      jump: null, swim: false, pushT: 0, pushDir: null, walkT: 0, lampCd: 0, hitSet: null, z: 0, moving: false,
    };
    var p = this.save.pos;
    this.enterRoom(p.map, p.key, null, p.x, p.y, p.dir);
  }
  TG.Game = Game;
  var G = Game.prototype;

  /* ---------- Tiện ích ô ---------- */
  G.tile = function (tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return '#';
    return this.room.t[ty][tx];
  };
  G.setTile = function (tx, ty, c, persist) {
    this.room.t[ty][tx] = c;
    this.room.dirty = true;
    if (persist) {
      var k = this.room.map + ':' + this.room.key;
      var m = this.save.tmods[k] || (this.save.tmods[k] = {});
      m[tx + ',' + ty] = c;
    }
  };
  G.has = function (it) { return !!this.save.items[it]; };

  // Ô có cản đường với từng kiểu di chuyển không
  G.solid = function (c, mode) {
    if (TG.WALK[c]) return false;
    if (mode === 'fly') return !(c === 'W' || c === 'H' || c === 'g');
    if (mode === 'air') return !(c === 'W' || c === 'H');
    if (mode === 'player') return !(c === 'W' && this.has('phao'));
    return true;
  };
  // Hộp (tâm x,y, nửa rộng hw, nửa cao hh) có trống không
  G.boxFree = function (x, y, hw, hh, mode, clampEdge) {
    var x0 = Math.floor((x - hw) / TS), x1 = Math.floor((x + hw - 0.01) / TS);
    var y0 = Math.floor((y - hh) / TS), y1 = Math.floor((y + hh - 0.01) / TS);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
      var c;
      if (clampEdge) c = this.tile(Math.max(0, Math.min(COLS - 1, tx)), Math.max(0, Math.min(ROWS - 1, ty)));
      else c = this.tile(tx, ty);
      if (this.solid(c, mode)) return false;
    }
    return true;
  };
  // Di chuyển có va chạm, trả về true nếu bị chặn
  G.moveBox = function (o, dx, dy, mode, clampEdge, assist) {
    var blocked = false;
    if (dx) {
      if (this.boxFree(o.x + dx, o.y, o.hw, o.hh, mode, clampEdge) && !this.hitsNpc(o, o.x + dx, o.y)) o.x += dx;
      else {
        blocked = true;
        if (assist && !dy) this.assist(o, dx, 0, mode, clampEdge);
      }
    }
    if (dy) {
      if (this.boxFree(o.x, o.y + dy, o.hw, o.hh, mode, clampEdge) && !this.hitsNpc(o, o.x, o.y + dy)) o.y += dy;
      else {
        blocked = true;
        if (assist && !dx) this.assist(o, 0, dy, mode, clampEdge);
      }
    }
    return blocked;
  };
  // Trượt nhẹ vào khe cửa khi lệch vài pixel
  G.assist = function (o, dx, dy, mode, clampEdge) {
    var step = 1.2;
    if (dx) {
      var cy = Math.floor(o.y / TS) * TS + 8;
      [cy, cy - TS, cy + TS].forEach(function () {});
      var cands = [Math.floor(o.y / TS) * TS + 8, Math.floor(o.y / TS) * TS + 8 - TS, Math.floor(o.y / TS) * TS + 8 + TS];
      for (var i = 0; i < cands.length; i++) {
        var ty = cands[i];
        if (Math.abs(ty - o.y) > 8) continue;
        if (this.boxFree(o.x + dx, ty, o.hw, o.hh, mode, clampEdge)) {
          var d = ty - o.y;
          var s = Math.sign(d) * Math.min(Math.abs(d), step);
          if (this.boxFree(o.x, o.y + s, o.hw, o.hh, mode, clampEdge)) o.y += s;
          return;
        }
      }
    } else {
      var cands2 = [Math.floor(o.x / TS) * TS + 8, Math.floor(o.x / TS) * TS + 8 - TS, Math.floor(o.x / TS) * TS + 8 + TS];
      for (var j = 0; j < cands2.length; j++) {
        var tx = cands2[j];
        if (Math.abs(tx - o.x) > 8) continue;
        if (this.boxFree(tx, o.y + dy, o.hw, o.hh, mode, clampEdge)) {
          var d2 = tx - o.x;
          var s2 = Math.sign(d2) * Math.min(Math.abs(d2), step);
          if (this.boxFree(o.x + s2, o.y, o.hw, o.hh, mode, clampEdge)) o.x += s2;
          return;
        }
      }
    }
  };
  G.hitsNpc = function (o, x, y) {
    if (o !== this.player) return false;
    for (var i = 0; i < this.npcs.length; i++) {
      var n = this.npcs[i];
      if (Math.abs(n.x - x) < 6 + o.hw && Math.abs(n.y - y) < 6 + o.hh) return true;
    }
    return false;
  };

  /* ---------------------------------------------------------------
     VÀO MÀN / PHÒNG
     --------------------------------------------------------------- */
  G.enterRoom = function (map, key, fromDir, px, py, pdir) {
    var s = this.save;
    var room = TG.genRoom(map, key, s);
    this.room = room;
    room.dirty = true;
    this.enemies = []; this.projs = []; this.pickups = []; this.fx = []; this.npcs = []; this.boss = null;
    this.shutClosed = false;
    this.ui.bossBar(null);
    var pl = this.player;
    pl.x = px; pl.y = py; pl.dir = pdir || pl.dir; pl.jump = null; pl.atk = 0; pl.kbt = 0; pl.pushT = 0; pl.z = 0;
    // nếu ngay trước mặt là hố/nước sâu thì đặt người chơi qua bên kia
    if (fromDir) {
      var di = DV[fromDir];
      for (var i = 0; i < 3; i++) {
        var nx0 = pl.x + di[0] * TS, ny0 = pl.y + di[1] * TS;
        var c = this.tile(Math.floor(nx0 / TS), Math.floor(ny0 / TS));
        if (c === 'H' || (c === 'W' && !this.has('phao'))) { pl.x = nx0; pl.y = ny0; }
        else break;
      }
      var c0 = this.tile(Math.floor(pl.x / TS), Math.floor(pl.y / TS));
      if (c0 === 'H' || (c0 === 'W' && !this.has('phao'))) { pl.x += di[0] * TS; pl.y += di[1] * TS; }
    }
    // vùng đi tới được (để quái không sinh ra trong chỗ kín)
    this.reach = this.calcReach();
    s.pos = { map: map, key: key, x: pl.x, y: pl.y, dir: pl.dir };
    s.visited[map + ':' + key] = 1;
    // điểm hồi sinh
    if (map === 'ow') s.check = { map: map, key: key, x: pl.x, y: pl.y, dir: pl.dir };
    else if (room.type === 'e') {
      s.check = { map: map, key: key, x: 8 * TS + 8, y: 8 * TS + 8, dir: 'n' };
    }

    // NPC
    var self = this;
    room.npcs.forEach(function (n) {
      self.npcs.push({ id: n.id, x: n.x * TS + 8, y: n.y * TS + 8, dir: 's', look: TG.NPCS[n.id].look, bob: Math.random() * 6 });
    });
    this.spawnRoomEnemies();
    this.refreshItems();
    // gợi ý cho phòng giải đố (mỗi loại chỉ nhắc 1 lần)
    if (!room.solved) {
      if (room.type === 'p') this.hintOnce('push', 'Đẩy khối đá lên nút nhấn. Lỡ đẩy sai thì ra khỏi phòng rồi vào lại.');
      if (room.type === 't') this.hintOnce(this.has('den') ? 'torch' : 'torch0', this.has('den') ? 'Thắp sáng tất cả đuốc bằng Đèn Dầu!' : 'Những cây đuốc tắt… cần có lửa mới thắp được.');
      if (room.shutter && room.type !== 'b') this.hintOnce('shutter', 'Cửa sẽ sập lại! Hạ hết quái trong phòng để mở cửa.');
    }
    if (room.switchAt && room.map !== 'ow' && this.tile(room.switchAt[0], room.switchAt[1]) === 'S') this.hintOnce('switch', 'Công tắc pha lê nằm giữa hố sâu. Ném Nón Lá trúng nó để mở song sắt!');
    if (room.map === 'ow' && room.key === '4,4' && !this.save.flags['sw:4,4']) this.hintOnce('bridge', 'Cầu đã bị kéo lên. Công tắc pha lê ở bờ bên kia sông…');
    this.ui.hud();
  };
  // Đặt đồ nhiệm vụ & mảnh tim trên bản đồ
  G.refreshItems = function () {
    var self = this, s = this.save, room = this.room;
    this.pickups = this.pickups.filter(function (p) { return !p.perm || p.kind === 'hc' || p.kind === 'iron'; });
    room.items.forEach(function (it) {
      if (it.heart) {
        if (!s.hpTaken[it.heart]) self.pickups.push({ kind: 'hp', id: it.heart, x: it.x * TS + 8, y: it.y * TS + 8, t: 0, perm: true });
      } else if (it.quest) {
        var q = s.quests[it.quest];
        if (q && q.st === 'active' && !(q.got && q.got[it.idx])) {
          self.pickups.push({ kind: 'quest', quest: it.quest, idx: it.idx, x: it.x * TS + 8, y: it.y * TS + 8, t: 0, perm: true });
        }
      }
    });
  };
  G.spawnRoomEnemies = function () {
    var self = this, s = this.save, room = this.room, map = room.map, key = room.key, i;
    // Quái
    var safe = map === 'ow' && TG.SAFE_SCREENS[key];
    if (map === 'ow' && !safe) {
      var reg = TG.REGIONS[room.region];
      var n = B.OW_ENEMIES[room.tier];
      var R = Math.random;
      for (i = 0; i < n; i++) this.spawnEnemy(reg.pool[Math.floor(R() * reg.pool.length)], room.tier);
    } else if (map !== 'ow') {
      if (!room.solved || !room.shutter) {
        room.spawns.forEach(function (sp) { self.spawnEnemy(sp.type, room.tier); });
      }
      room.blades.forEach(function (b) {
        self.enemies.push({ kind: 'blade', x: b.x * TS + 8, y: b.y * TS + 8, hw: 6, hh: 6, r: 6, axis: b.axis,
          v: 55 * B.TIER_SPD[room.tier], dmg: B.TIER_DMG[room.tier], invuln: true, t: 0 });
      });
      if (room.boss && !room.solved) {
        this.boss = TG.makeBoss(room.boss, this);
        this.ui.banner(TG.BOSSES[room.boss].name);
        this.ui.sfx('boss');
      }
      if (room.type === 'b' && room.solved) this.spawnBossRewards();
      if (room.type === 'e' && !s.flags['sign:' + map]) {
        s.flags['sign:' + map] = 1;
        this.ui.banner(TG.DUNGEONS[map].name);
      }
    }
    // Vùng mới
    if (map === 'ow') {
      var rid = room.region;
      if (this.lastRegion !== rid) {
        this.ui.banner(TG.REGIONS[rid].name);
        this.lastRegion = rid;
      }
      s.seenRegion[rid] = 1;
    } else this.lastRegion = null;
    this.ui.hud();
  };

  // Tìm các ô đi tới được từ vị trí người chơi (tính cả bụi cỏ)
  G.calcReach = function () {
    var pl = this.player, seen = {}, q = [[Math.floor(pl.x / TS), Math.floor(pl.y / TS)]];
    var self = this;
    q[0][0] = Math.max(0, Math.min(COLS - 1, q[0][0])); q[0][1] = Math.max(0, Math.min(ROWS - 1, q[0][1]));
    while (q.length) {
      var p = q.pop(), k = p[0] + ',' + p[1];
      if (seen[k]) continue;
      var c = self.tile(p[0], p[1]);
      if (!(TG.WALK[c] || c === 'g' || c === 'z' || c === 'W')) continue;
      seen[k] = 1;
      q.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
    }
    return seen;
  };

  // Sinh 1 con quái ở ô trống, xa người chơi
  G.spawnEnemy = function (type, tier, atX, atY) {
    var def = TG.ENEMIES[type];
    var pl = this.player, cand = [], x, y;
    if (atX !== undefined) { x = atX; y = atY; }
    else {
      for (var ty = 1; ty < ROWS - 1; ty++) for (var tx = 1; tx < COLS - 1; tx++) {
        var c = this.room.t[ty][tx];
        var ok = def.water ? c === 'W' : (c === '.' || c === ',' || c === 'f');
        if (!ok || (this.reach && !this.reach[tx + ',' + ty])) continue;
        var cx = tx * TS + 8, cy = ty * TS + 8;
        if (Math.abs(cx - pl.x) + Math.abs(cy - pl.y) < 64) continue;
        // không đứng ngay trước cửa
        if ((tx === 8 && (ty <= 2 || ty >= ROWS - 3)) || (ty === 5 && (tx <= 2 || tx >= COLS - 3))) continue;
        cand.push([cx, cy]);
      }
      if (!cand.length) {
        if (def.water) return this.spawnEnemy('cua', tier);
        return null;
      }
      var p = cand[Math.floor(Math.random() * cand.length)];
      x = p[0]; y = p[1];
    }
    var e = {
      kind: 'enemy', type: type, def: def, x: x, y: y, hw: def.r, hh: def.r, r: def.r,
      hp: Math.max(1, Math.round(def.hp * B.TIER_HP[tier])), tier: tier,
      spd: def.spd * B.TIER_SPD[tier], dmg: def.dmg * B.TIER_DMG[tier],
      dir: 's', t: Math.random() * 2, st: 'idle', stT: Math.random() * 1.5, stun: 0, hurt: 0,
      kbx: 0, kby: 0, kbt: 0, vx: 0, vy: 0, z: 0, shootT: 1 + Math.random() * 2, fly: !!def.fly, spawnT: 0.4,
    };
    e.maxHp = e.hp;
    this.enemies.push(e);
    return e;
  };

  /* ---------------------------------------------------------------
     VÒNG CẬP NHẬT CHÍNH
     --------------------------------------------------------------- */
  G.update = function (dt) {
    this.time += dt;
    this.save.stats.time += dt;
    if (this.state === 'dead') {
      this.deadT -= dt;
      if (this.deadT <= 0) this.respawn();
      return;
    }
    if (this.trans) {
      this.trans.t += dt;
      if (this.trans.t >= this.trans.dur) this.trans = null;
      return;
    }
    if (this.state !== 'play') return;
    this.updatePlayer(dt);
    if (this.trans || this.state !== 'play') return;
    this.updateEnemies(dt);
    if (this.boss) TG.updateBoss(this.boss, dt, this);
    this.updateProjs(dt);
    this.updatePickups(dt);
    this.updateFx(dt);
    this.updateRoomLogic(dt);
    // xoá cờ nhấn
    this.input.atk = this.input.item = this.input.swap = false;
  };

  /* ---------- Người chơi ---------- */
  G.updatePlayer = function (dt) {
    var pl = this.player, inp = this.input, s = this.save;
    pl.inv = Math.max(0, pl.inv - dt);
    pl.atkCd = Math.max(0, pl.atkCd - dt);
    pl.lampCd = Math.max(0, pl.lampCd - dt);
    var cTile = this.tile(Math.floor(pl.x / TS), Math.floor(pl.y / TS));
    pl.swim = !pl.jump && cTile === 'W';

    // Đang nhảy (Giày Cỏ)
    if (pl.jump) {
      var j = pl.jump;
      j.t += dt;
      var k = Math.min(1, j.t / B.JUMP_TIME);
      var tx = j.sx + j.dx * B.JUMP_DIST * k, ty = j.sy + j.dy * B.JUMP_DIST * k;
      this.moveBox(pl, tx - pl.x, ty - pl.y, 'air', true, false);
      pl.z = Math.sin(k * Math.PI) * 10;
      if (k >= 1) {
        pl.jump = null; pl.z = 0;
        var lt = this.tile(Math.floor(pl.x / TS), Math.floor(pl.y / TS));
        if (lt === 'H' || (lt === 'W' && !this.has('phao'))) {
          // thử nhích thêm 1 chút
          var ok = false;
          for (var e2 = 4; e2 <= 12; e2 += 4) {
            var nx = pl.x + j.dx * e2, ny = pl.y + j.dy * e2;
            var t2 = this.tile(Math.floor(nx / TS), Math.floor(ny / TS));
            if (TG.WALK[t2] && this.boxFree(nx, ny, pl.hw, pl.hh, 'player', true)) { pl.x = nx; pl.y = ny; ok = true; break; }
          }
          if (!ok) this.fall(j.sx, j.sy);
        }
        this.ui.sfx('land');
      }
      this.checkEdges();
      return;
    }

    // Bị đẩy lùi
    if (pl.kbt > 0) {
      pl.kbt -= dt;
      this.moveBox(pl, pl.kbx * dt, pl.kby * dt, 'player', true, false);
      this.checkEdges();
      return;
    }

    // Đang vung gậy
    if (pl.atk > 0) {
      pl.atk -= dt;
      this.staffHits();
      if (pl.atk <= 0) { pl.atkCd = B.ATTACK_COOLDOWN; }
    }

    // Di chuyển
    var mx = inp.mx, my = inp.my;
    var mag = Math.hypot(mx, my);
    pl.moving = mag > 0.2;
    if (pl.moving) {
      if (mag > 1) { mx /= mag; my /= mag; }
      if (pl.atk <= 0) {
        if (Math.abs(mx) > Math.abs(my) + 0.05) pl.dir = mx > 0 ? 'e' : 'w';
        else if (Math.abs(my) > Math.abs(mx) + 0.05) pl.dir = my > 0 ? 's' : 'n';
      }
      var sp = B.PLAYER_SPEED * (this.has('ngua') ? B.HORSE_SPEED_MUL : 1) * (pl.swim ? B.SWIM_SPEED_MUL : 1);
      if (pl.atk > 0) sp *= 0.35;
      var bx = this.moveBox(pl, mx * sp * dt, 0, 'player', true, Math.abs(my) < 0.3);
      var by = this.moveBox(pl, 0, my * sp * dt, 'player', true, Math.abs(mx) < 0.3);
      pl.walkT += dt * (pl.swim ? 0.6 : 1);
      // Đẩy / nhấc / mở khoá khi đi vào vật cản
      var dv = DV[pl.dir];
      var pushing = ((dv[0] && bx && Math.sign(mx) === dv[0]) || (dv[1] && by && Math.sign(my) === dv[1]));
      if (pushing) {
        pl.pushT += dt;
        this.tryPush(pl.pushT);
      } else pl.pushT = 0;
    } else pl.pushT = 0;

    // Đổi bảo vật
    if (inp.swap) this.swapItem();
    // Đánh / nói chuyện / mở rương
    if (inp.atk && pl.atk <= 0 && pl.atkCd <= 0) {
      if (!this.interact()) {
        if (pl.swim) { /* không đánh khi bơi */ }
        else {
          pl.atk = B.ATTACK_TIME; pl.hitSet = []; pl.tileHit = false;
          this.ui.sfx('swing');
        }
      }
    }
    // Dùng bảo vật
    if (inp.item && !pl.swim && pl.atk <= 0) this.useItem();

    // Bước lên cửa hang / lối thoát
    cTile = this.tile(Math.floor(pl.x / TS), Math.floor(pl.y / TS));
    if (cTile === 'D' && this.room.dungeon) { this.enterDungeon(this.room.dungeon); return; }
    if (cTile === 'x') { this.exitDungeon(); return; }
    this.checkEdges();
  };

  G.fall = function (sx, sy) {
    var pl = this.player;
    pl.x = sx; pl.y = sy;
    this.ui.sfx('fall');
    this.hurtPlayer(B.FALL_DAMAGE, null, null, true);
  };

  G.swapItem = function () {
    var s = this.save, list = TG.ACTIVE_ORDER.filter(function (k) { return s.items[k]; });
    if (!list.length) return;
    var i = list.indexOf(s.sel);
    s.sel = list[(i + 1) % list.length];
    this.ui.sfx('tick'); this.ui.hud();
  };

  // Ra khỏi mép màn → sang màn bên cạnh
  G.checkEdges = function () {
    var pl = this.player, dir = null;
    if (pl.x < 0) dir = 'w'; else if (pl.x >= W) dir = 'e';
    else if (pl.y < 0) dir = 'n'; else if (pl.y >= H) dir = 's';
    if (!dir) return;
    var room = this.room;
    if (room.map === 'ow') {
      if (!room.exits[dir]) { pl.x = Math.max(1, Math.min(W - 1, pl.x)); pl.y = Math.max(1, Math.min(H - 1, pl.y)); return; }
      var d = DV[dir];
      this.goRoom('ow', (room.rx + d[0]) + ',' + (room.ry + d[1]), dir);
    } else {
      var door = room.doors[dir];
      if (!door) { pl.x = Math.max(1, Math.min(W - 1, pl.x)); pl.y = Math.max(1, Math.min(H - 1, pl.y)); return; }
      if (door.to === 'out') { this.exitDungeon(); return; }
      this.goRoom(room.map, door.to, dir);
    }
  };

  // Chuyển màn có hiệu ứng trượt
  G.goRoom = function (map, key, dir) {
    var pl = this.player;
    var nx = pl.x, ny = pl.y;
    if (dir === 'e') nx = 4; else if (dir === 'w') nx = W - 4;
    else if (dir === 's') ny = 4; else if (dir === 'n') ny = H - 4;
    var oldRoom = this.room;
    var oldPos = { x: pl.x, y: pl.y };
    this.enterRoom(map, key, dir, nx, ny, dir);
    this.trans = { t: 0, dur: 0.32, dir: dir, old: oldRoom, from: oldPos };
    this.ui.sfx('step');
    this.autosave();
  };

  G.enterDungeon = function (did) {
    var P = TG.parseDungeon(did);
    this.trans = { t: 0, dur: 0.4, fade: true };
    this.enterRoom(did, P.entrance, null, 8 * TS + 8, 9 * TS + 8, 'n');
    this.ui.sfx('door');
    this.autosave();
  };
  G.exitDungeon = function () {
    var D = TG.DUNGEONS[this.room.map];
    var key = D.screen[0] + ',' + D.screen[1];
    var probe = TG.genRoom('ow', key, null);
    var at = probe.dungeonAt || [8, 2];
    this.trans = { t: 0, dur: 0.4, fade: true };
    this.enterRoom('ow', key, null, at[0] * TS + 8, (at[1] + 1) * TS + 10, 's');
    this.ui.sfx('door');
    this.autosave();
  };

  /* ---------- Đẩy khối đá, nhấc tảng đá, mở cửa khoá ---------- */
  G.frontTile = function (dist) {
    var pl = this.player, dv = DV[pl.dir];
    var fx = pl.x + dv[0] * (pl.hw + (dist || 3)), fy = pl.y + dv[1] * (pl.hh + (dist || 3));
    return { tx: Math.floor(fx / TS), ty: Math.floor(fy / TS) };
  };
  G.tryPush = function (t) {
    var f = this.frontTile(3), c = this.tile(f.tx, f.ty), s = this.save, room = this.room;
    var dv = DV[this.player.dir];
    if (c === 'l' && t > 0.05) {
      var keys = s.keys[room.map] || 0;
      if (keys > 0) {
        s.keys[room.map] = keys - 1;
        this.openDoorAt(f.tx, f.ty);
        this.ui.sfx('unlock'); this.ui.hud();
      } else if (!this.lockMsgT || this.time - this.lockMsgT > 2) {
        this.lockMsgT = this.time; this.ui.toast('Cửa khoá. Cần một chìa khoá nhỏ 🗝️');
      }
    } else if (c === 'b' && t > 0.05) {
      if (s.bosskey[room.map]) { this.openDoorAt(f.tx, f.ty); this.ui.sfx('unlock'); }
      else if (!this.lockMsgT || this.time - this.lockMsgT > 2) { this.lockMsgT = this.time; this.ui.toast('Cửa trùm. Cần Chìa Khoá Lớn!'); }
    } else if (c === 'F' && t > 0.05) {
      if (this.has('ngua')) {
        for (var x = f.tx - 1; x <= f.tx + 1; x++) if (this.tile(x, f.ty) === 'F') this.setTile(x, f.ty, '.', true);
        this.ui.sfx('boom'); this.ui.shake(0.4);
        this.ui.toast('Ngựa Sắt húc tung cổng thành!');
      } else if (!this.lockMsgT || this.time - this.lockMsgT > 2) {
        this.lockMsgT = this.time; this.ui.toast('Cổng thành bằng gỗ lim rất chắc. Phải có Ngựa Sắt mới phá nổi!');
      }
    } else if (c === 'P' && t > B.PUSH_TIME) {
      var bx = f.tx + dv[0], by = f.ty + dv[1];
      var dc = this.tile(bx, by);
      if ((dc === '.' || dc === 'p' || dc === ',') && !this.entityOnTile(bx, by)) {
        this.setTile(f.tx, f.ty, '.');
        this.fx.push({ kind: 'block', x: f.tx * TS + 8, y: f.ty * TS + 8, tx: bx, ty: by, t: 0, life: 0.22, fx0: f.tx, fy0: f.ty });
        this.setTile(bx, by, dc === 'p' ? 'Q' : 'R'); // tạm khoá ô đích trong lúc trượt
        this.player.pushT = -0.15;
        this.ui.sfx('push');
      }
    } else if (c === 'B' && t > B.LIFT_TIME) {
      if (this.has('gang')) {
        this.setTile(f.tx, f.ty, '.', true);
        this.projs.push({ kind: 'boulder', owner: 'p', x: f.tx * TS + 8, y: f.ty * TS + 8, vx: dv[0] * 150, vy: dv[1] * 150,
          r: 6, life: 0.45, dmg: 3 * this.staffDmg(), t: 0 });
        this.ui.sfx('lift');
        this.player.pushT = -0.3;
      } else if (!this.lockMsgT || this.time - this.lockMsgT > 2.5) {
        this.lockMsgT = this.time; this.ui.toast('Tảng đá nặng quá! Cần Găng Đồng để nhấc lên.');
      }
    } else if (t > 0.6 && (!this.lockMsgT || this.time - this.lockMsgT > 3)) {
      var hint = { T: 'Bụi gai chắn đường. Lửa có thể đốt được nó…', C: 'Đá nứt. Một vũ khí bằng sắt có thể đập vỡ!',
        G: 'Song sắt đóng chặt. Hãy tìm công tắc pha lê.', H: 'Vực sâu quá! Cần thứ gì đó để nhảy xa.',
        W: 'Nước sâu quá, không lội qua được.', z: 'Cửa đã sập! Hạ hết quái để mở cửa.' }[c];
      if (c === 'W' && this.has('phao')) hint = null;
      if (hint) { this.lockMsgT = this.time; this.ui.toast(hint); }
    }
  };
  G.entityOnTile = function (tx, ty) {
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (Math.floor(e.x / TS) === tx && Math.floor(e.y / TS) === ty) return true;
    }
    return false;
  };
  // Mở cửa ở ô (tx,ty) và ghi nhớ
  G.openDoorAt = function (tx, ty) {
    var room = this.room;
    for (var dir in room.doors) {
      var p = TG.DOOR_POS[dir];
      if (p[0] === tx && p[1] === ty && room.doors[dir].conn) {
        this.save.conn[room.map + ':' + room.doors[dir].conn] = 1;
      }
    }
    this.setTile(tx, ty, 'd');
    this.puff(tx * TS + 8, ty * TS + 8, '#c9a66b');
  };

  /* ---------- Tương tác: nói chuyện, mở rương ---------- */
  G.interact = function () {
    var pl = this.player, dv = DV[pl.dir];
    var px = pl.x + dv[0] * 12, py = pl.y + dv[1] * 12;
    for (var i = 0; i < this.npcs.length; i++) {
      var n = this.npcs[i];
      if (Math.abs(n.x - px) < 12 && Math.abs(n.y - py) < 12) {
        n.dir = OPP[pl.dir];
        TG.talk(this, n.id);
        return true;
      }
    }
    var f = this.frontTile(4), c = this.tile(f.tx, f.ty);
    if (c === 'c' || c === 'K') { this.openChest(f.tx, f.ty, c === 'K'); return true; }
    return false;
  };
  G.openChest = function (tx, ty, big) {
    var room = this.room, s = this.save, rw = room.reward, self = this;
    this.setTile(tx, ty, big ? 'k' : 'e');
    s.chest[room.map + ':' + room.key] = 1;
    this.ui.sfx(big ? 'fanfare' : 'chest');
    if (!rw) return;
    if (rw.kind === 'key') {
      s.keys[room.map] = (s.keys[room.map] || 0) + 1;
      this.ui.toast('Nhận được Chìa Khoá Nhỏ 🗝️');
    } else if (rw.kind === 'bosskey') {
      s.bosskey[room.map] = true;
      this.ui.dialog({ title: 'Chìa Khoá Lớn', lines: ['Bạn tìm được Chìa Khoá Lớn! Dùng nó để mở cửa phòng trùm.'], icon: 'bosskey' });
    } else if (rw.kind === 'item') {
      s.items[rw.item] = true;
      if (TG.ITEMS[rw.item].active) s.sel = rw.item;
      var it = TG.ITEMS[rw.item];
      this.ui.dialog({ title: 'Bảo vật: ' + it.name, lines: [it.desc, rw.item === 'non' || rw.item === 'den' || rw.item === 'giay' ? 'Bấm nút ĐỒ (phím K) để dùng.' : 'Bảo vật này luôn có tác dụng.'], icon: rw.item });
    } else if (rw.kind === 'heart') {
      this.gainPiece('hang:' + rw.id);
    } else if (rw.kind === 'coins') {
      this.addCoins(rw.n);
      this.ui.toast('Nhận được ' + rw.n + ' xu 🪙');
    }
    this.ui.hud();
    this.autosave();
  };
  G.addCoins = function (n) {
    this.save.coins = Math.max(0, Math.min(B.MAX_COINS, this.save.coins + n));
    this.ui.hud();
  };
  G.gainPiece = function (id) {
    var s = this.save;
    if (s.hpTaken[id]) return;
    s.hpTaken[id] = 1;
    s.piecesTotal++;
    s.pieces++;
    this.ui.sfx('fanfare');
    if (s.pieces >= 4) {
      s.pieces -= 4;
      s.hearts = Math.min(B.MAX_HEARTS, s.hearts + 1);
      s.hp = s.hearts * 2;
      this.ui.dialog({ title: 'Mảnh Tim', lines: ['Đủ 4 mảnh tim! Bạn có thêm 1 trái tim ❤️'], icon: 'heart' });
    } else {
      this.ui.dialog({ title: 'Mảnh Tim', lines: ['Bạn nhặt được một Mảnh Tim (' + s.pieces + '/4). Gom đủ 4 mảnh để có thêm 1 trái tim.'], icon: 'piece' });
    }
    this.ui.hud();
  };

  /* ---------- Gậy: va chạm khi vung ---------- */
  G.staffDmg = function () {
    var d = B.STAFF_DAMAGE + this.save.staffLv * B.STAFF_UPGRADE_DMG;
    if (this.has('roi')) d *= B.IRON_STAFF_MUL;
    return d;
  };
  G.staffBox = function () {
    var pl = this.player, dv = DV[pl.dir];
    var cx = pl.x + dv[0] * 12, cy = pl.y + dv[1] * 12;
    var hw = dv[0] ? 8 : 10, hh = dv[1] ? 8 : 10;
    return { x: cx, y: cy, hw: hw, hh: hh };
  };
  G.staffHits = function () {
    var pl = this.player, b = this.staffBox(), self = this;
    var dmg = this.staffDmg();
    var targets = this.enemies.slice();
    if (this.boss) targets = targets.concat(TG.bossHitboxes(this.boss));
    targets.forEach(function (e) {
      if (e.dead || pl.hitSet.indexOf(e) >= 0) return;
      if (Math.abs(e.x - b.x) < b.hw + e.r && Math.abs(e.y - b.y) < b.hh + e.r) {
        pl.hitSet.push(e);
        self.hitEnemy(e, dmg, pl.x, pl.y, 'staff');
      }
    });
    // ô bị đánh (một lần mỗi nhát, ở giữa nhát vung)
    if (!pl.tileHit && pl.atk < B.ATTACK_TIME * 0.6) {
      pl.tileHit = true;
      var x0 = Math.floor((b.x - b.hw + 2) / TS), x1 = Math.floor((b.x + b.hw - 2) / TS);
      var y0 = Math.floor((b.y - b.hh + 2) / TS), y1 = Math.floor((b.y + b.hh - 2) / TS);
      for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) this.hitTile(tx, ty, 'staff');
    }
  };
  // Một ô bị đánh bởi gậy / nón / lửa
  G.hitTile = function (tx, ty, by) {
    var c = this.tile(tx, ty), cx = tx * TS + 8, cy = ty * TS + 8;
    if (c === 'g' && (by === 'staff' || by === 'flame' || by === 'hat' || by === 'boulder')) {
      this.setTile(tx, ty, '.');
      this.puff(cx, cy, '#5f9a3a', 'leaf');
      this.ui.sfx('cut');
      if (Math.random() < B.BUSH_DROP) this.drop(cx, cy);
    } else if (c === 'v' && (by === 'staff' || by === 'boulder')) {
      this.setTile(tx, ty, '.');
      this.puff(cx, cy, '#a0603a', 'shard');
      this.ui.sfx('break');
      if (Math.random() < B.POT_DROP) this.drop(cx, cy);
    } else if (c === 'S' && (by === 'staff' || by === 'hat')) {
      this.hitSwitch(tx, ty);
    } else if (c === 'C' && (by === 'staff' || by === 'boulder')) {
      if (this.has('roi')) {
        var isDoor = this.isDoorTile(tx, ty);
        if (isDoor) this.openDoorAt(tx, ty);
        else this.setTile(tx, ty, '.', true);
        this.puff(cx, cy, '#999', 'shard');
        this.ui.sfx('boom'); this.ui.shake(0.2);
      } else { this.ui.sfx('clank'); this.hintOnce('crack', 'Gậy tre không đập vỡ được đá nứt. Cần một vũ khí bằng sắt!'); }
    } else if (c === 'T' && by === 'flame') {
      this.burnThorns(tx, ty);
    } else if (c === 'o' && by === 'flame') {
      this.setTile(tx, ty, 'O');
      this.ui.sfx('fire');
      this.checkTorches();
    } else if ((c === '#' || c === 'T') && by === 'staff') {
      this.ui.sfx('tink');
    }
  };
  G.hintOnce = function (k, msg) {
    if (this.save.flags['hint:' + k]) return;
    this.save.flags['hint:' + k] = 1;
    this.ui.toast(msg);
  };
  G.isDoorTile = function (tx, ty) {
    if (this.room.map === 'ow') return false;
    for (var dir in this.room.doors) { var p = TG.DOOR_POS[dir]; if (p[0] === tx && p[1] === ty) return true; }
    return false;
  };
  G.burnThorns = function (tx, ty) {
    // lửa lan sang các bụi gai liền nhau
    var stack = [[tx, ty]], seen = {}, list = [];
    while (stack.length) {
      var p = stack.pop(), k = p[0] + ',' + p[1];
      if (seen[k]) continue; seen[k] = 1;
      if (this.tile(p[0], p[1]) !== 'T') continue;
      list.push(p);
      stack.push([p[0] + 1, p[1]], [p[0] - 1, p[1]], [p[0], p[1] + 1], [p[0], p[1] - 1]);
    }
    var self = this;
    list.forEach(function (p, i) {
      self.fx.push({ kind: 'burn', x: p[0] * TS + 8, y: p[1] * TS + 8, t: -i * 0.04, life: 0.5, tx: p[0], ty: p[1] });
    });
    this.ui.sfx('fire');
  };
  G.hitSwitch = function (tx, ty) {
    var room = this.room, s = this.save;
    this.setTile(tx, ty, 's');
    this.ui.sfx('secret');
    if (room.map === 'ow') {
      s.flags['sw:' + room.key] = 1;
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (room.t[y][x] === 'G') {
        this.setTile(x, y, '=');
        this.puff(x * TS + 8, y * TS + 8, '#c9a66b');
      }
      this.ui.toast('Cầu đã hạ xuống!');
    } else {
      var self = this;
      room.switches.forEach(function (cid) {
        s.conn[room.map + ':' + cid] = 1;
        for (var dir in room.doors) if (room.doors[dir].conn === cid) {
          var p = TG.DOOR_POS[dir];
          self.setTile(p[0], p[1], 'd');
          self.puff(p[0] * TS + 8, p[1] * TS + 8, '#aaa');
        }
      });
      this.ui.toast('Song sắt đã mở!');
    }
    this.autosave();
  };
  G.checkTorches = function () {
    var room = this.room, self = this;
    if (room.type !== 't' || room.solved) return;
    var all = room.torches.every(function (p) { return self.tile(p[0], p[1]) === 'O'; });
    if (all) this.solveRoom();
  };

  /* ---------- Dùng bảo vật ---------- */
  G.useItem = function () {
    var s = this.save, pl = this.player, dv = DV[pl.dir];
    var it = s.sel;
    if (!it || !s.items[it]) { this.hintOnce('noitem', 'Bạn chưa có bảo vật nào để dùng.'); return; }
    if (it === 'non') {
      for (var i = 0; i < this.projs.length; i++) if (this.projs[i].kind === 'hat') return;
      this.projs.push({ kind: 'hat', owner: 'p', x: pl.x + dv[0] * 6, y: pl.y + dv[1] * 6, vx: dv[0] * B.HAT_SPEED, vy: dv[1] * B.HAT_SPEED,
        r: 5, back: false, dist: 0, t: 0, carry: [], hit: [] });
      this.ui.sfx('throw');
    } else if (it === 'den') {
      if (pl.lampCd > 0) return;
      pl.lampCd = B.LAMP_COOLDOWN;
      var sp = 95;
      this.projs.push({ kind: 'flame', owner: 'p', x: pl.x + dv[0] * 8, y: pl.y + dv[1] * 8, vx: dv[0] * sp, vy: dv[1] * sp,
        r: 5, life: B.LAMP_RANGE / sp + 0.08, t: 0, dmg: B.LAMP_DMG * (this.has('ngua') ? B.HORSE_FLAME_MUL : 1), hit: [], tiles: {} });
      this.ui.sfx('fire');
    } else if (it === 'giay') {
      if (pl.jump) return;
      pl.jump = { t: 0, sx: pl.x, sy: pl.y, dx: dv[0], dy: dv[1] };
      pl.atk = 0;
      this.ui.sfx('jump');
    }
  };

  /* ---------- Sát thương ---------- */
  G.hitEnemy = function (e, dmg, sx, sy, by) {
    if (e.dead || e.invuln) { if (by === 'staff') this.ui.sfx('tink'); return; }
    if (e.kind === 'boss') { TG.hitBoss(this, e, dmg, sx, sy, by); return; }
    if (e.hurt > 0 || e.spawnT > 0) return;
    var def = e.def;
    if (by === 'hat') {
      e.stun = B.HAT_STUN;
      this.ui.sfx('stun');
      if (def.fly) dmg = B.HAT_DMG_FLY; else return;
    }
    if (def.water && e.st === 'under') return;
    // Khiên của lính: chặn đòn từ phía trước
    if (def.shield && by === 'staff' && e.stun <= 0) {
      var dv = DV[e.dir], dx = sx - e.x, dy = sy - e.y, d = Math.hypot(dx, dy) || 1;
      if ((dv[0] * dx + dv[1] * dy) / d > 0.55) {
        this.ui.sfx('clank');
        this.puff((e.x + sx) / 2, (e.y + sy) / 2, '#ffe9a0', 'spark');
        var pl = this.player; pl.kbt = 0.1; pl.kbx = -dx / d * 120; pl.kby = -dy / d * 120;
        this.hintOnce('shield', 'Lính Giặc Ân đỡ đòn bằng khiên! Đánh vào bên hông, sau lưng, hoặc ném Nón Lá cho choáng.');
        return;
      }
    }
    // Giáp đá của Cóc Đá
    if (def.armor && (by === 'staff' || by === 'flame') && !this.has('roi') && e.stun <= 0) {
      this.ui.sfx('clank');
      this.puff(e.x, e.y - 4, '#ffe9a0', 'spark');
      this.hintOnce('armor', 'Cóc Đá cứng quá! Cần Roi Sắt, hoặc ném Nón Lá cho choáng rồi đánh.');
      return;
    }
    e.hp -= dmg;
    e.hurt = 0.25;
    var ddx = e.x - sx, ddy = e.y - sy, dd = Math.hypot(ddx, ddy) || 1;
    e.kbx = ddx / dd * 160; e.kby = ddy / dd * 160; e.kbt = 0.12;
    this.ui.sfx('hit');
    if (e.hp <= 0) this.killEnemy(e);
  };
  G.killEnemy = function (e) {
    e.dead = true;
    var s = this.save;
    s.stats.kills++;
    s.kills[e.type] = (s.kills[e.type] || 0) + 1;
    // nhiệm vụ diệt quái
    for (var qid in s.quests) {
      var q = s.quests[qid], Q = TG.QUESTS[qid];
      if (q.st === 'active' && Q.type === 'kill' && Q.target === e.type && q.n < Q.count) {
        q.n++;
        if (q.n === Q.count) this.ui.toast('Nhiệm vụ "' + Q.name + '": đủ ' + Q.count + '! Quay về báo tin.');
      }
    }
    this.puff(e.x, e.y, '#fff', 'poof');
    this.ui.sfx('die');
    this.drop(e.x, e.y);
  };
  G.drop = function (x, y) {
    var r = Math.random(), s = this.save;
    var kind = null;
    if (r < B.DROP_HEART && s.hp < s.hearts * 2) kind = 'heart';
    else if (r < B.DROP_HEART + B.DROP_COIN5) kind = 'coin5';
    else if (r < B.DROP_HEART + B.DROP_COIN5 + B.DROP_COIN) kind = 'coin';
    if (kind) this.pickups.push({ kind: kind, x: x, y: y, t: 0, life: B.DROP_LIFE });
  };

  G.hurtPlayer = function (d, sx, sy, noKb) {
    var pl = this.player, s = this.save;
    if (pl.inv > 0 || this.state !== 'play') return;
    if (pl.jump && !noKb) return;
    if (this.has('giap')) d = Math.max(1, Math.round(d * B.ARMOR_MUL));
    s.hp -= d;
    pl.inv = B.INVULN_TIME;
    if (!noKb && sx !== null && sx !== undefined) {
      var dx = pl.x - sx, dy = pl.y - sy, dd = Math.hypot(dx, dy) || 1;
      pl.kbx = dx / dd * B.KNOCKBACK_SPEED; pl.kby = dy / dd * B.KNOCKBACK_SPEED; pl.kbt = B.KNOCKBACK_TIME;
      pl.atk = 0;
    }
    this.ui.sfx('hurt');
    this.ui.shake(0.15);
    if (s.hp <= 0) {
      if (s.potions > 0) {
        s.potions--;
        s.hp = s.hearts * 2;
        pl.inv = 2;
        this.ui.toast('Bình thuốc cứu bạn! Hồi đầy máu 🧪');
        this.ui.sfx('heal');
      } else {
        s.hp = 0;
        this.die();
      }
    }
    this.ui.hud();
  };
  G.die = function () {
    this.state = 'dead';
    this.deadT = 2.2;
    this.save.stats.deaths++;
    var lost = Math.floor(this.save.coins * B.DEATH_COIN_LOSS);
    this.save.coins -= lost;
    this.ui.sfx('death');
    this.ui.onDeath(lost);
  };
  G.respawn = function () {
    var s = this.save, c = s.check || { map: 'ow', key: TG.START.rx + ',' + TG.START.ry, x: TG.START.x * TS + 8, y: TG.START.y * TS + 8, dir: 's' };
    s.hp = s.hearts * 2;
    this.state = 'play';
    this.player.inv = 1.5;
    this.trans = { t: 0, dur: 0.5, fade: true };
    this.enterRoom(c.map, c.key, null, c.x, c.y, c.dir);
    this.autosave();
  };

  /* ---------------------------------------------------------------
     QUÁI: trí khôn đơn giản cho 12 loại
     --------------------------------------------------------------- */
  G.updateEnemies = function (dt) {
    var pl = this.player, self = this;
    for (var i = 0; i < this.enemies.length; i++) {
      var e = this.enemies[i];
      if (e.dead) continue;
      if (e.kind === 'blade') { this.updateBlade(e, dt); continue; }
      e.t += dt;
      if (e.spawnT > 0) { e.spawnT -= dt; continue; }
      e.hurt = Math.max(0, e.hurt - dt);
      if (e.kbt > 0) {
        e.kbt -= dt;
        this.moveBox(e, e.kbx * dt, e.kby * dt, e.fly ? 'fly' : 'walk', false, false);
      } else if (e.stun > 0) {
        e.stun -= dt;
      } else {
        TG.AI[e.def.ai](this, e, dt);
      }
      // chạm người chơi
      if (!(e.def.water && e.st === 'under') && e.z < 4) {
        if (Math.abs(e.x - pl.x) < e.r + pl.hw - 1 && Math.abs(e.y - pl.y) < e.r + pl.hh - 1) {
          if (e.stun <= 0 || e.def.armor) self.hurtPlayer(e.dmg, e.x, e.y);
        }
      }
    }
    this.enemies = this.enemies.filter(function (e) { return !e.dead; });
  };
  G.updateBlade = function (e, dt) {
    var pl = this.player;
    var dx = e.axis === 'x' ? e.v * dt : 0, dy = e.axis === 'y' ? e.v * dt : 0;
    var nx = e.x + dx, ny = e.y + dy;
    var tx = Math.floor((nx + Math.sign(dx) * 7) / TS), ty = Math.floor((ny + Math.sign(dy) * 7) / TS);
    if (this.solid(this.tile(tx, ty), 'walk') && this.tile(tx, ty) !== 'H') e.v = -e.v;
    else { e.x = nx; e.y = ny; }
    e.t += dt;
    if (Math.abs(e.x - pl.x) < 6 + pl.hw && Math.abs(e.y - pl.y) < 6 + pl.hh) this.hurtPlayer(e.dmg, e.x, e.y);
  };

  // Bắn đạn từ quái
  G.shoot = function (e, kind, tx, ty, speed, dmg, opts) {
    var dx = tx - e.x, dy = ty - e.y, d = Math.hypot(dx, dy) || 1;
    var p = { kind: kind, owner: 'e', x: e.x, y: e.y, vx: dx / d * speed, vy: dy / d * speed, r: 3, life: 3, t: 0, dmg: dmg || e.dmg };
    if (opts) for (var k in opts) p[k] = opts[k];
    this.projs.push(p);
    return p;
  };
  function toward(e, x, y, sp, dt, g, mode) {
    var dx = x - e.x, dy = y - e.y, d = Math.hypot(dx, dy) || 1;
    e.vx = dx / d * sp; e.vy = dy / d * sp;
    var b = g.moveBox(e, e.vx * dt, e.vy * dt, mode || (e.fly ? 'fly' : 'walk'), false, false);
    setDir(e, dx, dy);
    return b;
  }
  function setDir(e, dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) e.dir = dx > 0 ? 'e' : 'w'; else e.dir = dy > 0 ? 's' : 'n';
  }
  function dist(e, p) { return Math.hypot(p.x - e.x, p.y - e.y); }
  var DIR4 = ['n', 's', 'e', 'w'];

  TG.AI = {
    // Chuột: chạy lung tung
    wander: function (g, e, dt) {
      e.stT -= dt;
      if (e.stT <= 0) { e.dir = DIR4[Math.floor(Math.random() * 4)]; e.stT = 0.6 + Math.random() * 1.4; e.st = Math.random() < 0.25 ? 'rest' : 'walk'; }
      if (e.st === 'walk') {
        var dv = DV[e.dir];
        if (g.moveBox(e, dv[0] * e.spd * dt, dv[1] * e.spd * dt, 'walk', false, false)) e.stT = 0;
      }
    },
    // Rắn: thấy người chơi thẳng hàng thì lao tới
    dasher: function (g, e, dt) {
      var pl = g.player;
      if (e.st === 'dash') {
        e.stT -= dt;
        var dv = DV[e.dir];
        if (g.moveBox(e, dv[0] * e.spd * 3.2 * dt, dv[1] * e.spd * 3.2 * dt, 'walk', false, false) || e.stT <= 0) { e.st = 'rest'; e.stT = 0.7; }
        return;
      }
      if (e.st === 'rest') { e.stT -= dt; if (e.stT <= 0) e.st = 'walk'; return; }
      var dx = pl.x - e.x, dy = pl.y - e.y;
      if ((Math.abs(dx) < 8 || Math.abs(dy) < 8) && Math.hypot(dx, dy) < 110) {
        setDir(e, dx, dy); e.st = 'dash'; e.stT = 0.7; return;
      }
      TG.AI.wander(g, e, dt);
      if (e.st === 'rest') e.st = 'walk';
    },
    // Ong: bay vo ve đuổi theo
    buzz: function (g, e, dt) {
      var pl = g.player;
      e.stT -= dt;
      if (e.stT <= 0) { e.stT = 0.4; e.jx = (Math.random() - 0.5) * 40; e.jy = (Math.random() - 0.5) * 40; }
      var near = dist(e, pl) < 120;
      toward(e, (near ? pl.x : e.x + (Math.random() - 0.5) * 30) + (e.jx || 0), (near ? pl.y : e.y) + (e.jy || 0), e.spd, dt, g, 'fly');
      e.z = 4 + Math.sin(e.t * 12) * 2;
      e.z = 0; // vẫn chạm được người chơi
    },
    // Nhện, Cóc Đá: nhảy về phía người chơi
    hopper: function (g, e, dt) {
      var pl = g.player;
      if (e.st === 'hop') {
        e.stT -= dt;
        var k = 1 - e.stT / 0.4;
        e.z = Math.sin(Math.min(1, k) * Math.PI) * 8;
        g.moveBox(e, e.vx * dt, e.vy * dt, 'walk', false, false);
        if (e.stT <= 0) { e.st = 'idle'; e.stT = (e.def.armor ? 1.3 : 0.9) / B.TIER_SPD[e.tier] + Math.random() * 0.5; e.z = 0; }
        return;
      }
      e.stT -= dt;
      if (e.stT <= 0) {
        var dx = pl.x - e.x, dy = pl.y - e.y, d = Math.hypot(dx, dy) || 1;
        var hop = Math.min(d, 40) / 0.4;
        if (d > 140) { dx = Math.random() - 0.5; dy = Math.random() - 0.5; d = Math.hypot(dx, dy) || 1; hop = 50; }
        e.vx = dx / d * hop * B.TIER_SPD[e.tier]; e.vy = dy / d * hop * B.TIER_SPD[e.tier];
        e.st = 'hop'; e.stT = 0.4;
        setDir(e, dx, dy);
      }
    },
    // Ma Trơi: lơ lửng đuổi chậm, bắn lửa
    wisp: function (g, e, dt) {
      var pl = g.player;
      toward(e, pl.x + Math.cos(e.t) * 20, pl.y + Math.sin(e.t * 1.3) * 20, e.spd, dt, g, 'fly');
      var rate = B.TIER_SHOOT[e.tier];
      if (rate > 0) {
        e.shootT -= dt * rate;
        if (e.shootT <= 0 && dist(e, pl) < 130) {
          e.shootT = 3;
          g.shoot(e, 'fire', pl.x, pl.y, 70);
          g.ui.sfx('pew');
        }
      }
    },
    // Dơi: đậu nghỉ, thấy người chơi thì lượn sà xuống
    bat: function (g, e, dt) {
      var pl = g.player;
      if (e.st === 'idle' || e.st === 'rest') {
        e.stT -= dt;
        if (e.stT <= 0 && dist(e, pl) < 110) { e.st = 'fly'; e.stT = 1.6; e.tx = pl.x; e.ty = pl.y; }
        return;
      }
      e.stT -= dt;
      var wob = Math.sin(e.t * 9) * 30;
      var dx = pl.x - e.x, dy = pl.y - e.y, d = Math.hypot(dx, dy) || 1;
      e.vx = dx / d * e.spd - dy / d * wob; e.vy = dy / d * e.spd + dx / d * wob;
      g.moveBox(e, e.vx * dt, e.vy * dt, 'fly', false, false);
      if (e.stT <= 0) { e.st = 'rest'; e.stT = 0.6 + Math.random() * 0.8; }
    },
    // Lính: tuần tra, thấy thì đuổi, có khiên phía trước
    soldier: function (g, e, dt) {
      var pl = g.player, d = dist(e, pl);
      if (d < 95) {
        var dx = pl.x - e.x, dy = pl.y - e.y;
        // đi theo trục để khiên luôn hướng về người chơi
        var mx = 0, my = 0;
        if (Math.abs(dx) > Math.abs(dy)) mx = Math.sign(dx); else my = Math.sign(dy);
        setDir(e, dx, dy);
        if (g.moveBox(e, mx * e.spd * 1.25 * dt, my * e.spd * 1.25 * dt, 'walk', false, false)) {
          g.moveBox(e, (my ? Math.sign(dx) : 0) * e.spd * dt, (mx ? Math.sign(dy) : 0) * e.spd * dt, 'walk', false, false);
        }
      } else TG.AI.wander(g, e, dt);
      var rate = B.TIER_SHOOT[e.tier];
      if (e.tier >= 6 && rate > 0) { // lính tinh nhuệ ném giáo
        e.shootT -= dt * rate * 0.5;
        if (e.shootT <= 0 && d < 120) { e.shootT = 3; g.shoot(e, 'arrow', pl.x, pl.y, 110); }
      }
    },
    // Cung thủ: giữ khoảng cách, thẳng hàng thì bắn
    archer: function (g, e, dt) {
      var pl = g.player, dx = pl.x - e.x, dy = pl.y - e.y, d = Math.hypot(dx, dy);
      var rate = B.TIER_SHOOT[e.tier] || 0.5;
      e.shootT -= dt * rate;
      var aligned = Math.abs(dx) < 10 || Math.abs(dy) < 10;
      if (aligned && e.shootT <= 0 && d < 150) {
        setDir(e, dx, dy);
        var dv = DV[e.dir];
        g.shoot(e, 'arrow', e.x + dv[0] * 100, e.y + dv[1] * 100, 120);
        e.shootT = 1.8;
        g.ui.sfx('bow');
        return;
      }
      if (d < 55) toward(e, e.x - dx, e.y - dy, e.spd, dt, g);
      else if (!aligned) {
        // tìm thẳng hàng
        if (Math.abs(dx) < Math.abs(dy)) toward(e, pl.x, e.y, e.spd, dt, g); else toward(e, e.x, pl.y, e.spd, dt, g);
        setDir(e, dx, dy);
      } else TG.AI.wander(g, e, dt * 0.5);
    },
    // Cua: bò ngang thật nhanh
    crab: function (g, e, dt) {
      var pl = g.player;
      e.stT -= dt;
      if (e.stT <= 0) { e.stT = 0.5 + Math.random() * 0.9; e.st = Math.random() < 0.3 ? 'rest' : 'walk'; e.side = Math.sign(pl.x - e.x) || 1; e.ud = Math.random() < 0.5 ? (Math.sign(pl.y - e.y) || 1) : 0; }
      if (e.st === 'walk') {
        if (g.moveBox(e, e.side * e.spd * 1.4 * dt, e.ud * e.spd * 0.5 * dt, 'walk', false, false)) e.side = -e.side;
      }
      e.dir = 's';
    },
    // Rắn nước: lặn rồi trồi lên bắn
    turret: function (g, e, dt) {
      var pl = g.player;
      e.stT -= dt;
      if (e.st !== 'up' && e.st !== 'under') e.st = 'under';
      if (e.stT <= 0) {
        if (e.st === 'under') { e.st = 'up'; e.stT = 1.6; e.shot = false; }
        else { e.st = 'under'; e.stT = 1.2 + Math.random(); }
      }
      if (e.st === 'up' && !e.shot && e.stT < 1.0) {
        e.shot = true;
        g.shoot(e, 'water', pl.x, pl.y, 85);
        g.ui.sfx('pew');
      }
    },
    // Khỉ: giữ khoảng cách và ném đá
    thrower: function (g, e, dt) {
      var pl = g.player, d = dist(e, pl);
      var rate = B.TIER_SHOOT[e.tier] || 0.5;
      e.shootT -= dt * rate;
      if (e.shootT <= 0 && d < 140) {
        e.shootT = 2.2;
        var t = Math.max(0.5, d / 90);
        g.shoot(e, 'rock', pl.x, pl.y, d / t, e.dmg, { life: t, arc: true, total: t });
        g.ui.sfx('throw');
      }
      if (d < 50) toward(e, e.x - (pl.x - e.x), e.y - (pl.y - e.y), e.spd, dt, g);
      else if (d > 90) toward(e, pl.x, pl.y, e.spd * 0.7, dt, g);
      else { e.stT -= dt; if (e.stT <= 0) { e.stT = 0.6; e.jx = (Math.random() - 0.5); e.jy = (Math.random() - 0.5); }
        g.moveBox(e, (e.jx || 0) * e.spd * dt, (e.jy || 0) * e.spd * dt, 'walk', false, false); }
    },
  };

  /* ---------------------------------------------------------------
     ĐẠN & VẬT BAY
     --------------------------------------------------------------- */
  G.updateProjs = function (dt) {
    var pl = this.player, self = this;
    for (var i = 0; i < this.projs.length; i++) {
      var p = this.projs[i];
      if (p.dead) continue;
      p.t += dt;
      if (p.kind === 'hat') { this.updateHat(p, dt); continue; }
      if (p.kind === 'fallrock') {
        if (p.t >= p.delay) {
          p.dead = true;
          this.puff(p.x, p.y, '#8a7a6a', 'shard');
          this.ui.sfx('thud');
          if (Math.abs(p.x - pl.x) < 12 && Math.abs(p.y - pl.y) < 12) this.hurtPlayer(p.dmg, p.x, p.y - 10);
        }
        continue;
      }
      if (p.kind === 'shock') {
        p.rad = 8 + p.t * 90;
        if (p.t > 0.45) p.dead = true;
        var dd = Math.hypot(pl.x - p.x, pl.y - p.y);
        if (!pl.jump && Math.abs(dd - p.rad) < 7) this.hurtPlayer(p.dmg, p.x, p.y);
        continue;
      }
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.life !== undefined) { p.life -= dt; if (p.life <= 0) { p.dead = true; if (p.kind === 'boulder') this.puff(p.x, p.y, '#888', 'shard'); continue; } }
      var tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS), c = this.tile(tx, ty);
      if (p.x < -8 || p.y < -8 || p.x > W + 8 || p.y > H + 8) { p.dead = true; continue; }
      if (p.owner === 'p') {
        if (p.kind === 'flame') {
          var k = tx + ',' + ty;
          if (!p.tiles[k]) { p.tiles[k] = 1; this.hitTile(tx, ty, 'flame'); }
          if (this.solid(c, 'fly') && c !== 'T' && c !== 'o') { p.dead = true; continue; }
        } else if (p.kind === 'boulder') {
          if (this.solid(c, 'fly')) { this.hitTile(tx, ty, 'boulder'); p.dead = true; this.puff(p.x, p.y, '#888', 'shard'); this.ui.sfx('break'); continue; }
        }
        var targets = this.enemies.slice();
        if (this.boss) targets = targets.concat(TG.bossHitboxes(this.boss));
        for (var j = 0; j < targets.length; j++) {
          var e = targets[j];
          if (e.dead || (p.hit && p.hit.indexOf(e) >= 0)) continue;
          if (Math.abs(e.x - p.x) < e.r + p.r && Math.abs(e.y - p.y) < e.r + p.r) {
            if (p.hit) p.hit.push(e);
            this.hitEnemy(e, p.dmg, p.x - p.vx * 0.05, p.y - p.vy * 0.05, p.kind);
            if (p.kind === 'boulder') { p.dead = true; this.puff(p.x, p.y, '#888', 'shard'); break; }
          }
        }
      } else {
        // đạn của quái
        var flyOver = p.kind === 'fire' || p.kind === 'rock' || p.kind === 'water';
        if (p.kind === 'rock') {
          if (p.life <= 0.05) { /* rơi xuống */ }
        } else if (this.solid(c, flyOver ? 'fly' : 'air')) { p.dead = true; this.puff(p.x, p.y, '#ddd', 'spark'); continue; }
        var hitR = p.kind === 'rock' ? (p.life < 0.15 ? 8 : -99) : p.r + 4;
        if (!pl.jump && Math.abs(pl.x - p.x) < hitR && Math.abs(pl.y - p.y) < hitR) {
          // vung gậy đúng lúc chặn được tên và lửa
          if (pl.atk > 0 && p.kind !== 'rock') {
            var sb = this.staffBox();
            if (Math.abs(sb.x - p.x) < sb.hw + 3 && Math.abs(sb.y - p.y) < sb.hh + 3) { p.dead = true; this.ui.sfx('tink'); this.puff(p.x, p.y, '#ffe9a0', 'spark'); continue; }
          }
          p.dead = true;
          this.hurtPlayer(p.dmg, p.x - p.vx, p.y - p.vy);
        }
      }
    }
    this.projs = this.projs.filter(function (p) { return !p.dead; });
  };
  G.updateHat = function (p, dt) {
    var pl = this.player;
    if (!p.back) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.dist += Math.hypot(p.vx, p.vy) * dt;
      var tx = Math.floor(p.x / TS), ty = Math.floor(p.y / TS), c = this.tile(tx, ty);
      if (c === 'S') { this.hitTile(tx, ty, 'hat'); p.back = true; }
      else if (c === 'g') { this.hitTile(tx, ty, 'hat'); }
      else if (this.solid(c, 'fly') || p.dist >= B.HAT_RANGE || p.x < 0 || p.y < 0 || p.x > W || p.y > H) {
        if (this.solid(c, 'fly')) this.ui.sfx('tink');
        p.back = true;
      }
    } else {
      var dx = pl.x - p.x, dy = pl.y - p.y, d = Math.hypot(dx, dy) || 1;
      p.x += dx / d * B.HAT_SPEED * dt; p.y += dy / d * B.HAT_SPEED * dt;
      if (d < 8) {
        p.dead = true;
        var self = this;
        p.carry.forEach(function (pk) { self.collect(pk); pk.dead = true; });
      }
    }
    // trúng quái
    var targets = this.enemies.slice();
    if (this.boss) targets = targets.concat(TG.bossHitboxes(this.boss));
    for (var j = 0; j < targets.length; j++) {
      var e = targets[j];
      if (e.dead || p.hit.indexOf(e) >= 0) continue;
      if (Math.abs(e.x - p.x) < e.r + p.r && Math.abs(e.y - p.y) < e.r + p.r) {
        p.hit.push(e);
        this.hitEnemy(e, 0, p.x, p.y, 'hat');
        p.back = true;
      }
    }
    // gom đồ
    for (var i = 0; i < this.pickups.length; i++) {
      var pk = this.pickups[i];
      if (pk.dead || pk.carried || pk.perm) continue;
      if (Math.abs(pk.x - p.x) < 9 && Math.abs(pk.y - p.y) < 9) { pk.carried = true; p.carry.push(pk); p.back = true; }
    }
    p.carry.forEach(function (pk) { pk.x = p.x; pk.y = p.y; });
  };

  /* ---------- Nhặt đồ ---------- */
  G.updatePickups = function (dt) {
    var pl = this.player;
    for (var i = 0; i < this.pickups.length; i++) {
      var pk = this.pickups[i];
      if (pk.dead) continue;
      pk.t += dt;
      if (pk.life && !pk.carried) { pk.life -= dt; if (pk.life <= 0) { pk.dead = true; continue; } }
      if (pk.carried) continue;
      if (pl.jump) continue;
      if (Math.abs(pk.x - pl.x) < 10 && Math.abs(pk.y - pl.y) < 10) { this.collect(pk); pk.dead = true; }
    }
    this.pickups = this.pickups.filter(function (p) { return !p.dead; });
  };
  G.collect = function (pk) {
    var s = this.save;
    switch (pk.kind) {
      case 'heart': s.hp = Math.min(s.hearts * 2, s.hp + 2); this.ui.sfx('heal'); break;
      case 'coin': this.addCoins(1); this.ui.sfx('coin'); break;
      case 'coin5': this.addCoins(5); this.ui.sfx('coin'); break;
      case 'hp': this.gainPiece(pk.id); break;
      case 'hc':
        if (!s.hc[pk.id]) {
          s.hc[pk.id] = 1; s.hearts = Math.min(B.MAX_HEARTS, s.hearts + 1); s.hp = s.hearts * 2;
          this.ui.sfx('fanfare');
          this.ui.dialog({ title: 'Trái Tim', lines: ['Bạn nhận được một Trái Tim! Máu tối đa tăng lên ' + s.hearts + ' tim và được hồi đầy.'], icon: 'heart' });
        }
        break;
      case 'iron':
        if (!s.ironGot[pk.id]) {
          s.ironGot[pk.id] = 1; s.iron++;
          this.ui.sfx('fanfare');
          var need = s.iron >= B.FORGE_HORSE ? 'Đủ 6 mảnh! Mau về lò rèn để rèn Ngựa Sắt!' :
            s.iron === B.FORGE_STAFF ? 'Đủ 2 mảnh! Về làng nhờ Bác Thợ Rèn rèn Roi Sắt.' :
            s.iron === B.FORGE_ARMOR ? 'Đủ 4 mảnh! Về làng nhờ Bác Thợ Rèn rèn Áo Giáp Sắt.' : 'Hãy tìm thêm ở các hang khác.';
          this.ui.dialog({ title: 'Mảnh Sắt Thần (' + s.iron + '/6)', lines: ['Bạn nhận được Mảnh Sắt Thần!', need], icon: 'iron' });
        }
        break;
      case 'quest':
        var q = s.quests[pk.quest], Q = TG.QUESTS[pk.quest];
        q.got = q.got || {}; q.got[pk.idx] = 1;
        var n = Object.keys(q.got).length;
        this.ui.sfx('coin');
        this.ui.toast('Nhặt được ' + Q.itemName + ' (' + n + '/' + Q.items.length + ')');
        break;
    }
    this.ui.hud();
  };

  /* ---------- Hiệu ứng ---------- */
  G.puff = function (x, y, color, kind) {
    for (var i = 0; i < (kind === 'poof' ? 8 : 5); i++) {
      var a = Math.random() * Math.PI * 2, sp = 20 + Math.random() * 40;
      this.fx.push({ kind: 'p', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 0.35 + Math.random() * 0.2, color: color, shape: kind || 'dot' });
    }
  };
  G.updateFx = function (dt) {
    for (var i = 0; i < this.fx.length; i++) {
      var f = this.fx[i];
      f.t += dt;
      if (f.kind === 'p') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.9; f.vy *= 0.9; }
      if (f.kind === 'burn' && f.t >= f.life && !f.done) {
        f.done = true; this.setTile(f.tx, f.ty, this.isDoorTile(f.tx, f.ty) ? 'd' : '.', !this.isDoorTile(f.tx, f.ty));
        if (this.isDoorTile(f.tx, f.ty)) this.openDoorAt(f.tx, f.ty);
      }
      if (f.kind === 'block' && f.t >= f.life && !f.done) {
        f.done = true;
        var c = this.tile(f.tx, f.ty);
        this.setTile(f.tx, f.ty, c === 'Q' ? 'M' : 'P'); // M = khối đá nằm trên nút
        this.checkPlates();
      }
    }
    this.fx = this.fx.filter(function (f) { return f.t < f.life || (f.kind !== 'p' && !f.done); });
  };
  G.checkPlates = function () {
    var room = this.room, self = this;
    if (room.type !== 'p' || room.solved) return;
    var all = room.plates.every(function (p) { return self.tile(p[0], p[1]) === 'M'; });
    if (all) this.solveRoom();
  };

  /* ---------- Logic phòng: cửa sập, giải đố, thưởng ---------- */
  G.updateRoomLogic = function (dt) {
    var room = this.room, pl = this.player;
    if (room.map === 'ow') return;
    var inside = pl.x > 22 && pl.x < W - 22 && pl.y > 22 && pl.y < H - 22;
    if (room.shutter && !room.solved && !this.shutClosed && inside) {
      var alive = this.enemies.filter(function (e) { return e.kind !== 'blade'; }).length + (this.boss ? 1 : 0);
      if (alive > 0) {
        this.shutClosed = true;
        for (var dir in room.doors) {
          var p = TG.DOOR_POS[dir];
          if (this.tile(p[0], p[1]) === 'd') this.setTile(p[0], p[1], 'z');
        }
        this.ui.sfx('shut');
      } else this.solveRoom();
    }
    if (this.shutClosed && !room.solved) {
      var left = this.enemies.filter(function (e) { return e.kind !== 'blade'; }).length + (this.boss ? 1 : 0);
      if (left === 0) this.solveRoom();
    }
  };
  G.solveRoom = function () {
    var room = this.room, s = this.save;
    if (room.solved) return;
    room.solved = true;
    s.solved[room.map + ':' + room.key] = 1;
    if (this.shutClosed) {
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (room.t[y][x] === 'z') this.setTile(x, y, 'd');
      this.shutClosed = false;
    }
    if (room.reward) {
      var at = room.reward.at, pos = this.freeTileNear(at[0], at[1]);
      room.reward.at = pos;
      this.setTile(pos[0], pos[1], room.reward.big ? 'K' : 'c');
      this.puff(pos[0] * TS + 8, pos[1] * TS + 8, '#ffe066', 'spark');
      this.ui.sfx('secret');
      this.ui.toast('Một chiếc rương xuất hiện!');
    } else if (room.type !== 'b') this.ui.sfx('secret');
    if (room.type === 'b') this.spawnBossRewards(true);
    this.autosave();
  };
  G.freeTileNear = function (x, y) {
    var pl = this.player;
    for (var r = 0; r < 5; r++) for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      var c = this.tile(x + dx, y + dy);
      var tx = (x + dx) * TS, ty = (y + dy) * TS;
      var onPlayer = pl.x + pl.hw > tx && pl.x - pl.hw < tx + TS && pl.y + pl.hh > ty && pl.y - pl.hh < ty + TS;
      if ((c === '.' || c === ',') && !onPlayer && !(this.room.doors && this.isDoorTile(x + dx, y + dy))) return [x + dx, y + dy];
    }
    return [x, y];
  };
  G.spawnBossRewards = function (fresh) {
    var room = this.room, s = this.save, did = room.map, D = TG.DUNGEONS[did];
    if (D.final) {
      if (fresh) { s.finished = true; s.bossDone[did] = true; this.autosave(); this.ui.onEnding(); }
      this.setTile(8, 5, 'x');
      return;
    }
    s.bossDone[did] = true;
    if (!s.hc[did]) this.pickups.push({ kind: 'hc', id: did, x: 6 * TS + 8, y: 6 * TS + 8, t: 0, perm: true });
    if (!s.ironGot[did]) this.pickups.push({ kind: 'iron', id: did, x: 10 * TS + 8, y: 6 * TS + 8, t: 0, perm: true });
    this.setTile(8, 3, 'x');
    if (fresh) this.ui.toast('Trùm đã bị hạ! Lối thoát (ô xoáy) đã mở.');
  };

  /* ---------------------------------------------------------------
     LƯU TIẾN TRÌNH
     --------------------------------------------------------------- */
  G.autosave = function () {
    var pl = this.player, r = this.room;
    if (this.state === 'play') this.save.pos = { map: r.map, key: r.key, x: pl.x, y: pl.y, dir: pl.dir };
    if (TG.saveGame) TG.saveGame(this.save);
  };

  /* ---------- Mục tiêu chính hiện tại (gợi ý cho người chơi) ---------- */
  TG.mainGoal = function (s) {
    var it = s.items, F = TG.BALANCE;
    if (s.finished) return 'Đất nước thái bình! Hãy đi tìm hết mảnh tim và làm các nhiệm vụ còn lại.';
    if (s.iron >= F.FORGE_HORSE && !it.ngua) return 'Đủ 6 Mảnh Sắt Thần! Về lò rèn ở Làng Phù Đổng để rèn Ngựa Sắt.';
    if (it.ngua) return 'Cưỡi Ngựa Sắt húc đổ cổng Thành Giặc Ân ở phía tây Núi Sóc, đánh bại Tướng Giặc Ân!';
    if (s.iron >= F.FORGE_STAFF && !it.roi) return 'Mang Mảnh Sắt Thần về lò rèn ở Làng Phù Đổng để rèn Roi Sắt.';
    if (s.iron >= F.FORGE_ARMOR && !it.giap) return 'Về lò rèn ở Làng Phù Đổng để rèn Áo Giáp Sắt.';
    if (!it.non) return 'Vào Hang Rừng Tre ở phía tây làng, tìm bảo vật và hạ Rết Tre.';
    if (!s.bossDone.d1) return 'Tìm Chìa Khoá Lớn trong Hang Rừng Tre và hạ Rết Tre.';
    if (!it.den) return 'Ném Nón Lá trúng công tắc bên kia sông (phía đông làng) để hạ cầu, rồi vào Miếu Đồng Lúa ở phía nam Đồng Lúa.';
    if (!s.bossDone.d2) return 'Hạ Hồn Đèn Ma Trơi trong Miếu Đồng Lúa.';
    if (!it.giay) return 'Đốt bụi gai phía bắc làng bằng Đèn Dầu, đi vào Rừng Thẳm tìm Hang Dơi.';
    if (!s.bossDone.d3) return 'Hạ Dơi Chúa trong Hang Dơi Rừng Thẳm.';
    if (!it.gang) return 'Dùng Giày Cỏ nhảy qua vực phía tây Rừng Thẳm tới Núi Đá Vôi. Đập đá nứt bằng Roi Sắt để vào Mỏ Đá.';
    if (!s.bossDone.d4) return 'Hạ Trâu Đá trong Mỏ Đá Vôi.';
    if (!it.phao) return 'Nhấc tảng đá chắn phía bắc Đồng Lúa bằng Găng Đồng, tới Hồ Tây và vào Thủy Cung.';
    if (!s.bossDone.d5) return 'Hạ Thuồng Luồng trong Thủy Cung Hồ Tây.';
    if (!s.bossDone.d6) return 'Bơi qua hồ phía tây Hồ Tây để tới Núi Sóc, vào Đền Núi Sóc hạ Hổ Tinh.';
    return 'Tìm thêm Mảnh Sắt Thần.';
  };
})();
