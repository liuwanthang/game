/* =====================================================================
   TRÙM: 6 trùm hang + Tướng Giặc Ân
   Mỗi trùm có: khởi tạo, cập nhật (hành vi), và quy tắc bị đánh.
   Máu và sát thương lấy ở TG.BALANCE.BOSS_HP / BOSS_DMG (data.js).
   ===================================================================== */
'use strict';
(function () {
  var B = TG.BALANCE, TS = TG.TS, W = TG.W, H = TG.H;

  function rand(a, b) { return a + Math.random() * (b - a); }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); }
  function aliveMinions(g) { return g.enemies.filter(function (e) { return e.kind === 'enemy'; }).length; }

  TG.makeBoss = function (name, g) {
    var b = { kind: 'boss', name: name, x: W / 2, y: 56, r: 10, hw: 10, hh: 10, hp: B.BOSS_HP[name], t: 0, st: 'intro', stT: 1.0,
      hurt: 0, dmg: B.BOSS_DMG[name], z: 0, alpha: 1, stun: 0, count: 0, face: 's' };
    b.maxHp = b.hp;
    var init = INIT[name]; if (init) init(b, g);
    g.ui.bossBar(TG.BOSSES[name].name, 1);
    return b;
  };

  // Các vùng có thể đánh trúng
  TG.bossHitboxes = function (b) {
    var list = [b];
    if (b.segs) b.segs.forEach(function (s) { list.push(s); });
    return list;
  };

  TG.hitBoss = function (g, e, dmg, sx, sy, by) {
    var b = e.part ? e.boss : e;
    if (e.part) { if (by === 'staff') { g.ui.sfx('clank'); g.puff(e.x, e.y, '#ffe9a0', 'spark'); g.hintOnce('retre', 'Thân rết cứng như tre già! Hãy đánh vào đầu nó.'); } return; }
    if (b.hurt > 0) return;
    if (by === 'hat') {
      if (b.name === 'doichua' || b.name === 'retre') { b.stun = 1.2; g.ui.sfx('stun'); }
      else g.ui.sfx('tink');
      return;
    }
    var ok = CANHIT[b.name] ? CANHIT[b.name](b, g, sx, sy, by) : true;
    if (!ok) { g.ui.sfx('clank'); g.puff((b.x + sx) / 2, (b.y + sy) / 2, '#ffe9a0', 'spark'); return; }
    if (b.name === 'honden' && by === 'flame') dmg *= 2;
    b.hp -= dmg; b.hurt = 0.3;
    g.ui.sfx('bosshit');
    g.ui.bossBar(TG.BOSSES[b.name].name, Math.max(0, b.hp / b.maxHp));
    if (b.hp <= 0) {
      g.boss = null;
      g.ui.bossBar(null);
      g.ui.shake(0.6);
      g.ui.sfx('bossdie');
      for (var i = 0; i < 4; i++) g.puff(b.x + rand(-12, 12), b.y + rand(-12, 12), '#fff', 'poof');
      g.enemies.forEach(function (m) { if (m.kind === 'enemy') { m.dead = true; g.puff(m.x, m.y, '#fff', 'poof'); } });
      g.projs = g.projs.filter(function (p) { return p.owner === 'p'; });
    }
  };

  TG.updateBoss = function (b, dt, g) {
    b.t += dt;
    b.hurt = Math.max(0, b.hurt - dt);
    if (b.st === 'intro') { b.stT -= dt; if (b.stT <= 0) { b.st = 'start'; b.stT = 0; } return; }
    if (b.stun > 0) { b.stun -= dt; b.z = Math.max(0, b.z - dt * 40); }
    else UPDATE[b.name](b, dt, g);
    // va chạm người chơi
    var pl = g.player;
    if (b.alpha > 0.5 && b.z < 6 && !b.under) {
      if (Math.abs(b.x - pl.x) < b.r + pl.hw - 2 && Math.abs(b.y - pl.y) < b.r + pl.hh - 2) g.hurtPlayer(b.dmg, b.x, b.y);
    }
    if (b.segs) b.segs.forEach(function (s) {
      if (Math.abs(s.x - pl.x) < s.r + pl.hw - 2 && Math.abs(s.y - pl.y) < s.r + pl.hh - 2) g.hurtPlayer(b.dmg, s.x, s.y);
    });
  };

  function moveIn(g, b, dx, dy, mode) {
    return g.moveBox(b, dx, dy, mode || 'walk', false, false);
  }
  function fallRocks(g, n, dmg, nearPlayer) {
    var pl = g.player;
    for (var i = 0; i < n; i++) {
      var x, y;
      if (nearPlayer && i === 0) { x = pl.x; y = pl.y; }
      else { x = rand(28, W - 28); y = rand(28, H - 28); }
      g.projs.push({ kind: 'fallrock', owner: 'e', x: x, y: y, t: 0, delay: 1.0 + i * 0.12, dmg: dmg, r: 8, vx: 0, vy: 0 });
    }
  }

  var INIT = {
    retre: function (b) {
      b.a = Math.PI / 2; b.spd = 42; b.hist = []; b.segs = [];
      for (var i = 0; i < 6; i++) b.segs.push({ kind: 'boss', part: true, boss: b, x: b.x, y: b.y, r: 7 });
      b.r = 8; b.hw = b.hh = 7;
    },
    honden: function (b) { b.r = 11; b.hw = b.hh = 9; b.st = 'intro'; },
    doichua: function (b) { b.r = 11; b.hw = b.hh = 9; },
    trauda: function (b) { b.r = 12; b.hw = b.hh = 11; b.y = 50; },
    thuongluong: function (b) { b.r = 10; b.hw = b.hh = 8; b.under = true; b.x = W / 2; b.y = H / 2; },
    hotinh: function (b) { b.r = 12; b.hw = b.hh = 10; },
    giacan: function (b) { b.r = 12; b.hw = b.hh = 10; b.phase = 1; b.summonT = 5; },
  };

  // Điều kiện bị đánh trúng (trả về false = đỡ được)
  var CANHIT = {
    honden: function (b) { return b.alpha > 0.7; },
    trauda: function (b) { return b.st === 'stunned'; },
    thuongluong: function (b) { return !b.under; },
    hotinh: function (b) { return b.z < 5; },
    doichua: function (b) { return true; },
    giacan: function (b, g, sx, sy) {
      if (b.phase === 2 || b.st === 'recover' || b.st === 'summon') return true;
      var dv = TG.DV[b.face], dx = sx - b.x, dy = sy - b.y, d = Math.hypot(dx, dy) || 1;
      if ((dv[0] * dx + dv[1] * dy) / d > 0.4) { g.hintOnce('giacan', 'Tướng Giặc Ân giơ khiên đỡ! Đợi hắn chém hụt rồi đánh, hoặc vòng ra sau lưng.'); return false; }
      return true;
    },
  };

  var UPDATE = {
    /* Rết Tre: bò ngoằn ngoèo, chỉ đánh được đầu */
    retre: function (b, dt, g) {
      var pl = g.player;
      var sp = b.spd * (1 + (1 - b.hp / b.maxHp) * 0.9);
      b.stT -= dt;
      if (b.stT <= 0) {
        b.stT = rand(0.7, 1.4);
        var ta = Math.atan2(pl.y - b.y, pl.x - b.x);
        b.a = ta + rand(-0.9, 0.9);
      }
      var dx = Math.cos(b.a) * sp * dt, dy = Math.sin(b.a) * sp * dt;
      if (moveIn(g, b, dx, 0)) b.a = Math.PI - b.a;
      if (moveIn(g, b, 0, dy)) b.a = -b.a;
      var last = b.hist[0];
      if (!last || Math.hypot(last.x - b.x, last.y - b.y) >= 2) {
        b.hist.unshift({ x: b.x, y: b.y });
        if (b.hist.length > 40) b.hist.pop();
      }
      b.segs.forEach(function (s, i) {
        var h = b.hist[Math.min(b.hist.length - 1, (i + 1) * 5)];
        if (h) { s.x = h.x; s.y = h.y; }
      });
      b.face = Math.abs(Math.cos(b.a)) > Math.abs(Math.sin(b.a)) ? (Math.cos(b.a) > 0 ? 'e' : 'w') : (Math.sin(b.a) > 0 ? 's' : 'n');
    },

    /* Hồn Đèn: hiện – bắn lửa – mờ đi – dịch chuyển */
    honden: function (b, dt, g) {
      var pl = g.player;
      b.stT -= dt;
      if (b.st === 'start') { b.st = 'show'; b.stT = 3.5; b.shot = 1.0; }
      if (b.st === 'show') {
        b.alpha = 1;
        b.x += Math.cos(b.t * 1.3) * 18 * dt; b.y += Math.sin(b.t * 1.9) * 14 * dt;
        b.shot -= dt;
        if (b.shot <= 0) {
          b.shot = b.hp < b.maxHp / 2 ? 0.9 : 1.3;
          var a = Math.atan2(pl.y - b.y, pl.x - b.x);
          [-0.35, 0, 0.35].forEach(function (o) {
            g.projs.push({ kind: 'fire', owner: 'e', x: b.x, y: b.y, vx: Math.cos(a + o) * 70, vy: Math.sin(a + o) * 70, r: 3, life: 3, t: 0, dmg: b.dmg });
          });
          g.ui.sfx('pew');
        }
        if (b.stT <= 0) { b.st = 'fade'; b.stT = 0.8; }
      } else if (b.st === 'fade') {
        b.alpha = Math.max(0.1, b.stT / 0.8);
        if (b.stT <= 0) {
          b.st = 'hidden'; b.stT = 0.8; b.alpha = 0;
          if (b.hp < b.maxHp * 0.6 && aliveMinions(g) < 3) {
            g.spawnEnemy('matroi', 2, rand(40, W - 40), rand(40, H - 40));
          }
        }
      } else if (b.st === 'hidden') {
        b.alpha = 0;
        if (b.stT <= 0) {
          for (var i = 0; i < 10; i++) {
            var nx = rand(40, W - 40), ny = rand(36, H - 36);
            if (Math.hypot(nx - pl.x, ny - pl.y) > 60) { b.x = nx; b.y = ny; break; }
          }
          b.st = 'appear'; b.stT = 0.5;
        }
      } else if (b.st === 'appear') {
        b.alpha = 1 - b.stT / 0.5;
        if (b.stT <= 0) { b.st = 'show'; b.stT = 3.5; b.shot = 0.6; }
      }
    },

    /* Dơi Chúa: lượn trên cao rồi sà xuống, gọi bầy dơi */
    doichua: function (b, dt, g) {
      var pl = g.player;
      b.stT -= dt;
      if (b.st === 'start') { b.st = 'hover'; b.stT = 1.2; b.hx = rand(50, W - 50); }
      if (b.st === 'hover') {
        b.x += (b.hx - b.x) * dt * 2; b.y += (38 - b.y) * dt * 2;
        b.z = 6;
        if (b.stT <= 0) { b.st = 'aim'; b.stT = 0.45; }
      } else if (b.st === 'aim') {
        b.z = 6;
        if (b.stT <= 0) {
          b.st = 'swoop'; b.stT = 1.0; b.tx = pl.x; b.ty = pl.y;
          var d = Math.hypot(b.tx - b.x, b.ty - b.y) || 1;
          var sp = 160 * (b.hp < b.maxHp / 2 ? 1.25 : 1);
          b.vx = (b.tx - b.x) / d * sp; b.vy = (b.ty - b.y) / d * sp;
          g.ui.sfx('swoop');
        }
      } else if (b.st === 'swoop') {
        b.z = 0;
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.x = Math.max(20, Math.min(W - 20, b.x)); b.y = Math.max(20, Math.min(H - 20, b.y));
        if (b.stT <= 0 || Math.hypot(b.tx - b.x, b.ty - b.y) < 6) {
          b.st = 'rest'; b.stT = 0.7; b.count++;
        }
      } else if (b.st === 'rest') {
        b.z = 0;
        if (b.stT <= 0) {
          if (b.count % 3 === 0 && aliveMinions(g) < 4) {
            g.spawnEnemy('doi', 3, b.x - 20, b.y); g.spawnEnemy('doi', 3, b.x + 20, b.y);
            g.ui.sfx('screech');
          }
          b.st = 'hover'; b.stT = 1.2; b.hx = rand(50, W - 50);
        }
      }
    },

    /* Trâu Đá: húc thẳng, đâm tường thì choáng (lúc đó mới đánh được) */
    trauda: function (b, dt, g) {
      var pl = g.player;
      b.stT -= dt;
      if (b.st === 'start') { b.st = 'idle'; b.stT = 1.0; }
      if (b.st === 'idle') {
        var dx = pl.x - b.x, dy = pl.y - b.y;
        b.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
        b.shake = 1;
        if (b.stT <= 0) {
          b.st = 'charge'; b.shake = 0;
          var dv = TG.DV[b.face]; b.vx = dv[0]; b.vy = dv[1];
          g.ui.sfx('roar');
        }
      } else if (b.st === 'charge') {
        var sp = 150 * (b.hp < b.maxHp / 2 ? 1.2 : 1);
        if (moveIn(g, b, b.vx * sp * dt, b.vy * sp * dt)) {
          b.st = 'stunned'; b.stT = 2.6;
          g.ui.shake(0.4); g.ui.sfx('boom');
          fallRocks(g, b.hp < b.maxHp / 2 ? 5 : 3, b.dmg, false);
          g.hintOnce('trauda', 'Trâu Đá đâm vào tường bị choáng! Đánh ngay!');
        }
      } else if (b.st === 'stunned') {
        if (b.stT <= 0) { b.st = 'idle'; b.stT = 0.8; }
      }
    },

    /* Thuồng Luồng: lặn dưới nước, trồi lên bắn nước rồi táp */
    thuongluong: function (b, dt, g) {
      var pl = g.player;
      b.stT -= dt;
      if (b.st === 'start') { b.st = 'under'; b.stT = 1.2; b.under = true; }
      if (b.st === 'under') {
        b.under = true;
        // bơi tới mép hồ gần người chơi
        var tx = Math.max(3 * TS + 8, Math.min(13 * TS + 8, pl.x)), ty = Math.max(3 * TS + 8, Math.min(7 * TS + 8, pl.y));
        if (pl.y < 3 * TS) ty = 3 * TS + 8; else if (pl.y > 8 * TS) ty = 7 * TS + 8;
        else if (pl.x < 3 * TS) tx = 3 * TS + 8; else if (pl.x > 14 * TS) tx = 13 * TS + 8;
        b.x += (tx - b.x) * dt * 2.5; b.y += (ty - b.y) * dt * 2.5;
        if (b.stT <= 0) { b.st = 'up'; b.stT = 2.6; b.under = false; b.shot = false; b.lunge = 0; g.ui.sfx('splash'); }
      } else if (b.st === 'up') {
        b.under = false;
        var k = 2.6 - b.stT;
        if (!b.shot && k > 0.5) {
          b.shot = true;
          var a = Math.atan2(pl.y - b.y, pl.x - b.x);
          var offs = b.hp < b.maxHp / 2 ? [-0.5, -0.25, 0, 0.25, 0.5] : [-0.3, 0, 0.3];
          offs.forEach(function (o) {
            g.projs.push({ kind: 'water', owner: 'e', x: b.x, y: b.y, vx: Math.cos(a + o) * 85, vy: Math.sin(a + o) * 85, r: 3, life: 3, t: 0, dmg: b.dmg });
          });
          g.ui.sfx('pew');
        }
        // táp
        if (k > 1.4 && k < 2.0) {
          var lk = Math.sin((k - 1.4) / 0.6 * Math.PI);
          var la = Math.atan2(pl.y - b.y, pl.x - b.x);
          b.lunge = lk; b.la = b.la === undefined || k < 1.45 ? la : b.la;
          var hx = b.x + Math.cos(b.la) * 26 * lk, hy = b.y + Math.sin(b.la) * 26 * lk;
          b.headX = hx; b.headY = hy;
          if (Math.abs(hx - pl.x) < 10 && Math.abs(hy - pl.y) < 10) g.hurtPlayer(b.dmg, hx, hy);
        } else { b.lunge = 0; b.la = undefined; }
        if (b.stT <= 0) { b.st = 'under'; b.stT = b.hp < b.maxHp / 2 ? 0.9 : 1.4; b.under = true; g.ui.sfx('splash'); }
      }
    },

    /* Hổ Tinh: rình – vồ – sóng chấn động – gầm gọi đá rơi */
    hotinh: function (b, dt, g) {
      var pl = g.player;
      b.stT -= dt;
      var angry = b.hp < b.maxHp / 2;
      if (b.st === 'start') { b.st = 'stalk'; b.stT = 1.0; }
      if (b.st === 'stalk') {
        var dx = pl.x - b.x, dy = pl.y - b.y, d = Math.hypot(dx, dy) || 1;
        moveIn(g, b, dx / d * 45 * dt, dy / d * 45 * dt);
        b.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
        if (b.stT <= 0) {
          if (b.count > 0 && b.count % 3 === 0) { b.st = 'roar'; b.stT = 0.9; b.count++; g.ui.sfx('roar'); g.ui.shake(0.5); }
          else if (Math.random() < 0.3) { b.st = 'dash'; b.stT = 0.7; b.vx = dx / d; b.vy = dy / d; g.ui.sfx('roar'); }
          else { b.st = 'crouch'; b.stT = angry ? 0.4 : 0.55; }
        }
      } else if (b.st === 'crouch') {
        if (b.stT <= 0) {
          b.st = 'leap'; b.stT = 0.6; b.sx = b.x; b.sy = b.y;
          b.tx = Math.max(24, Math.min(W - 24, pl.x)); b.ty = Math.max(24, Math.min(H - 24, pl.y));
          g.ui.sfx('jump');
        }
      } else if (b.st === 'leap') {
        var k = 1 - b.stT / 0.6;
        b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k;
        b.z = Math.sin(k * Math.PI) * 26;
        if (b.stT <= 0) {
          b.z = 0; b.count++;
          g.projs.push({ kind: 'shock', owner: 'e', x: b.x, y: b.y, t: 0, dmg: b.dmg, r: 0, vx: 0, vy: 0 });
          g.ui.shake(0.3); g.ui.sfx('thud');
          b.st = 'stalk'; b.stT = angry ? 0.7 : 1.1;
        }
      } else if (b.st === 'dash') {
        if (moveIn(g, b, b.vx * 190 * dt, b.vy * 190 * dt)) b.stT = 0;
        if (b.stT <= 0) { b.st = 'stalk'; b.stT = 0.9; }
      } else if (b.st === 'roar') {
        if (b.stT <= 0) {
          fallRocks(g, angry ? 8 : 6, b.dmg, true);
          b.st = 'stalk'; b.stT = 1.2;
        }
      }
    },

    /* Tướng Giặc Ân: giai đoạn 1 có khiên + chém; giai đoạn 2 mưa tên + xung phong */
    giacan: function (b, dt, g) {
      var pl = g.player;
      b.stT -= dt;
      var dx = pl.x - b.x, dy = pl.y - b.y, d = Math.hypot(dx, dy) || 1;
      if (b.phase === 1 && b.hp <= b.maxHp / 2) {
        b.phase = 2; b.st = 'rage'; b.stT = 1.2;
        g.ui.toast('Tướng Giặc Ân nổi giận, vứt khiên xông tới!');
        g.ui.sfx('roar'); g.ui.shake(0.6);
      }
      if (b.st === 'start') { b.st = 'walk'; b.stT = 2; }
      if (b.st === 'walk') {
        if (b.phase === 1 || b.st === 'walk') {
          moveIn(g, b, dx / d * (b.phase === 2 ? 55 : 38) * dt, dy / d * (b.phase === 2 ? 55 : 38) * dt);
          b.face = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'e' : 'w') : (dy > 0 ? 's' : 'n');
        }
        b.summonT -= dt;
        if (b.summonT <= 0 && aliveMinions(g) < 3) {
          b.summonT = b.phase === 2 ? 9 : 7;
          b.st = 'summon'; b.stT = 0.8; g.ui.sfx('horn');
        } else if (d < 34) { b.st = 'windup'; b.stT = b.phase === 2 ? 0.35 : 0.5; }
        else if (b.phase === 2 && b.stT <= 0) {
          b.st = Math.random() < 0.5 ? 'rain' : 'charge'; b.stT = b.st === 'rain' ? 1.0 : 0.8;
          if (b.st === 'charge') { b.vx = dx / d; b.vy = dy / d; g.ui.sfx('roar'); }
        }
      } else if (b.st === 'summon') {
        if (b.stT <= 0) {
          g.spawnEnemy(Math.random() < 0.5 ? 'linh' : 'cungthu', 6, 3 * TS + 8, 5 * TS + 8);
          g.spawnEnemy('linh', 6, 13 * TS + 8, 5 * TS + 8);
          b.st = 'walk'; b.stT = 2;
        }
      } else if (b.st === 'windup') {
        if (b.stT <= 0) {
          b.st = 'sweep'; b.stT = 0.25; g.ui.sfx('swing');
          var dv = TG.DV[b.face];
          var sx = b.x + dv[0] * 18, sy = b.y + dv[1] * 18;
          if (Math.abs(sx - pl.x) < 22 && Math.abs(sy - pl.y) < 22) g.hurtPlayer(b.dmg, b.x, b.y);
        }
      } else if (b.st === 'sweep') {
        if (b.stT <= 0) { b.st = 'recover'; b.stT = b.phase === 2 ? 0.6 : 0.9; }
      } else if (b.st === 'recover') {
        if (b.stT <= 0) { b.st = 'walk'; b.stT = 1.5; }
      } else if (b.st === 'rage') {
        if (b.stT <= 0) { b.st = 'walk'; b.stT = 1; }
      } else if (b.st === 'rain') {
        if (b.stT <= 0) {
          fallRocks(g, 9, b.dmg, true);
          g.ui.sfx('bow');
          b.st = 'walk'; b.stT = 2.2;
        }
      } else if (b.st === 'charge') {
        if (moveIn(g, b, b.vx * 175 * dt, b.vy * 175 * dt)) { b.stT = 0; g.ui.shake(0.3); }
        if (b.stT <= 0) { b.st = 'recover'; b.stT = 0.8; }
      }
    },
  };
})();
