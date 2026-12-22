/* =========================================================
   THỢ MỎ ĐÀO SÂU — HÀNH VI 5 TRÙM
   Mỗi trùm là một máy trạng thái đơn giản. "danger" = đang tấn công,
   chạm vào lúc đó sẽ bị đau. Lúc trùm "nghỉ/choáng" là lúc nên khoan vào!
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM;
  const { BOSSES, BAL } = TM;
  const sgn = v => (v < 0 ? -1 : 1);

  function shoot(g, b, o) {
    g.projs.push(Object.assign({ x: b.x, y: b.y, vx: 0, vy: 0, g: 0, r: 0.3, dmg: BOSSES[b.l].shot, life: 4, kind: b.key }, o));
    g.emit('bossShoot', { kind: b.key });
  }
  // ném vòng cung tới (tx, ty) trong thời gian T
  function lob(g, b, tx, ty, T, o) {
    const grav = 20;
    shoot(g, b, Object.assign({ vx: (tx - b.x) / T, vy: (ty - b.y - 0.5 * grav * T * T) / T, g: grav }, o));
  }
  function setState(b, s) { b.state = s; b.st = 0; b.n = 0; }

  const AI = {
    // 1) VUA CHUỘT CHŨI: đi, chui xuống đất rồi trồi lên dưới chân bé, ném cục đất
    mole(g, b, dt, a, sp) {
      const p = g.p, floor = a.y1 - b.r;
      b.danger = false;
      if (b.state === 'idle' || b.state === 'walk') {
        if (b.state === 'idle') setState(b, 'walk');
        b.vx = sgn(p.x - b.x) * 2.0 * sp; b.face = sgn(b.vx);
        if (b.st > 2.6 / sp) { b.cycle++; setState(b, b.cycle % 2 ? 'burrow' : 'throw'); }
      } else if (b.state === 'burrow') {
        b.vx = 0; b.under = b.st > 0.5;
        if (b.st > 0.5) { setState(b, 'tunnel'); b.under = true; }
      } else if (b.state === 'tunnel') {
        b.under = true; b.vx = sgn(p.x - b.x) * Math.min(5 * sp, Math.abs(p.x - b.x) * 4);
        if (b.st > 1.5) { setState(b, 'pop'); b.under = false; b.vy = -11; b.danger = true; g.emit('bossPop', { x: b.x, y: a.y1 }); }
      } else if (b.state === 'pop') {
        b.vx = 0; b.danger = b.vy < 4;
        if (b.st > 0.3 && b.y >= floor - 0.01) setState(b, 'walk');
      } else if (b.state === 'throw') {
        b.vx = 0; b.face = sgn(p.x - b.x);
        if (b.st > 0.5 + b.n * 0.3 && b.n < 3) { b.n++; lob(g, b, p.x + (b.n - 2) * 1.2, p.y, 0.95, { kind: 'clod', r: 0.32 }); }
        if (b.st > 1.8) setState(b, 'walk');
      }
      gravityFloor(b, dt, floor);
    },

    // 2) NHỆN ĐÁ: bò trên trần bắn tơ (làm chậm), rơi xuống đập, nghỉ dưới đất
    spider(g, b, dt, a, sp) {
      const p = g.p, ceil = a.y0 + b.r + 0.05, floor = a.y1 - b.r;
      b.danger = false;
      if (b.state === 'idle') { setState(b, 'climb'); }
      if (b.state === 'crawl') {
        b.y = ceil; b.vy = 0;
        b.vx = sgn(p.x - b.x) * 3 * sp; if (Math.abs(p.x - b.x) < 0.3) b.vx = 0;
        if (b.st > 1.1 / sp + b.n * 1.1 / sp && b.n < 3) {
          b.n++;
          const dx = p.x - b.x, dy = p.y - b.y, l = Math.hypot(dx, dy) || 1;
          shoot(g, b, { vx: dx / l * 6, vy: dy / l * 6, slow: true, kind: 'web', r: 0.34 });
        }
        if (b.st > 4.2 / sp && Math.abs(p.x - b.x) < 2.5) { setState(b, 'drop'); b.vy = 2; }
        if (b.st > 7) { setState(b, 'drop'); b.vy = 2; }
      } else if (b.state === 'drop') {
        b.vx = 0; b.danger = true; b.vy = Math.min(16, b.vy + 40 * dt); b.y += b.vy * dt;
        if (b.y >= floor) { b.y = floor; setState(b, 'rest'); g.emit('bossSlam', { x: b.x, y: a.y1 }); }
      } else if (b.state === 'rest') {
        b.vx = 0; b.y = floor;
        if (b.st > 2.0) setState(b, 'climb');
      } else if (b.state === 'climb') {
        b.vx = 0; b.y -= 5 * dt;
        if (b.y <= ceil) { b.y = ceil; setState(b, 'crawl'); }
      }
      b.x += b.vx * dt;
    },

    // 3) RỒNG PHA LÊ: bay lượn bắn mảnh pha lê, lao xuống rồi choáng
    dragon(g, b, dt, a, sp) {
      const p = g.p, floor = a.y1 - b.r;
      b.danger = false;
      if (b.state === 'idle') setState(b, 'fly');
      if (b.state === 'fly') {
        const cx = (a.x0 + a.x1) / 2, hw = (a.x1 - a.x0) / 2 - 2;
        const tx = cx + Math.sin(g.time * 0.8 * sp) * hw, ty = a.y0 + 2.2 + Math.sin(g.time * 2.1) * 0.8;
        b.vx = (tx - b.x) * 3; b.vy = (ty - b.y) * 3; b.face = sgn(b.vx);
        if (b.st > 1.2 / sp * (b.n + 1) && b.n < 3) {
          b.n++;
          const dx = p.x - b.x, dy = p.y - b.y, ang = Math.atan2(dy, dx);
          for (let k = -1; k <= 1; k++) shoot(g, b, { vx: Math.cos(ang + k * 0.28) * 7, vy: Math.sin(ang + k * 0.28) * 7, kind: 'shard', r: 0.26 });
        }
        if (b.st > 4.6 / sp) { setState(b, 'aim'); }
      } else if (b.state === 'aim') {
        b.vx *= 0.9; b.vy *= 0.9;
        if (b.st > 0.6) { const dx = p.x - b.x, dy = p.y - b.y, l = Math.hypot(dx, dy) || 1; b.vx = dx / l * 11 * sp; b.vy = Math.abs(dy / l) * 11 * sp + 2; setState(b, 'dive'); }
      } else if (b.state === 'dive') {
        b.danger = true;
        if (b.y >= floor || b.x <= a.x0 + b.r || b.x >= a.x1 - b.r) { b.y = Math.min(b.y, floor); setState(b, 'stun'); g.emit('bossSlam', { x: b.x, y: a.y1 }); }
      } else if (b.state === 'stun') {
        b.vx = 0; b.vy = 0; b.y = floor; b.weak = true;
        if (b.st > 1.9) { b.weak = false; setState(b, 'fly'); }
      }
      b.x += b.vx * dt; b.y += b.vy * dt;
      if (b.y > floor) b.y = floor;
    },

    // 4) CUA DUNG NHAM: lao ngang húc tường (choáng), ném dung nham để lại lửa
    crab(g, b, dt, a, sp) {
      const p = g.p, floor = a.y1 - b.r;
      b.danger = false;
      if (b.state === 'idle') setState(b, 'walk');
      if (b.state === 'walk') {
        b.vx = sgn(p.x - b.x) * 2.6 * sp; b.face = sgn(b.vx);
        if (b.st > 2.4 / sp) { b.cycle++; setState(b, b.cycle % 2 ? 'wind' : 'lob'); }
      } else if (b.state === 'wind') {
        b.vx = 0; b.face = sgn(p.x - b.x);
        if (b.st > 0.7) { setState(b, 'charge'); b.vx = b.face * 10 * sp; }
      } else if (b.state === 'charge') {
        b.danger = true;
        if (b.x <= a.x0 + b.r + 0.05 || b.x >= a.x1 - b.r - 0.05) { setState(b, 'stun'); b.vx = 0; g.emit('bossSlam', { x: b.x, y: a.y1 }); }
      } else if (b.state === 'stun') {
        b.vx = 0; b.weak = true;
        if (b.st > 2.0) { b.weak = false; setState(b, 'walk'); }
      } else if (b.state === 'lob') {
        b.vx = 0;
        if (b.st > 0.4 + b.n * 0.25 && b.n < 4) { b.n++; lob(g, b, p.x + (Math.random() * 4 - 2), a.y1 - 0.4, 1.1, { kind: 'lava', fire: true, r: 0.3 }); }
        if (b.st > 1.8) setState(b, 'walk');
      }
      gravityFloor(b, dt, floor);
    },

    // 5) NGƯỜI ĐÁ LÕI: nhảy đập đất làm đá rơi, đấm bay, quỳ nghỉ (lõi yếu)
    golem(g, b, dt, a, sp) {
      const p = g.p, floor = a.y1 - b.r;
      b.danger = false;
      if (b.state === 'idle') setState(b, 'walk');
      if (b.state === 'walk') {
        b.vx = sgn(p.x - b.x) * 1.8 * sp; b.face = sgn(b.vx);
        if (b.st > 2.4 / sp) { b.cycle++; setState(b, ['slam', 'fist', 'kneel'][b.cycle % 3]); if (b.state === 'slam') { b.vy = -12; b.vx = (p.x - b.x) / 1.1; } }
      } else if (b.state === 'slam') {
        b.danger = true;
        if (b.st > 0.25 && b.y >= floor - 0.01) {
          setState(b, 'land'); b.vx = 0;
          g.emit('bossSlam', { x: b.x, y: a.y1, big: true });
          for (let i = 0; i < 6; i++) {
            const rx = a.x0 + 1 + Math.random() * (a.x1 - a.x0 - 2);
            g.projs.push({ x: rx, y: a.y0 + 0.4 - Math.random() * 1.5, vx: 0, vy: 0, g: 12, r: 0.36, dmg: BOSSES[4].shot, life: 4, kind: 'rock' });
          }
        }
      } else if (b.state === 'land') {
        b.vx = 0; if (b.st > 0.8) setState(b, 'walk');
      } else if (b.state === 'fist') {
        b.vx = 0; b.face = sgn(p.x - b.x);
        if (b.st > 0.5 + b.n * 0.6 && b.n < 2) { b.n++; shoot(g, b, { vx: b.face * 8 * sp, vy: 0, y: b.y - 0.2 + (b.n - 1) * 0.8, kind: 'fist', r: 0.42 }); }
        if (b.st > 1.8) setState(b, 'walk');
      } else if (b.state === 'kneel') {
        b.vx = 0; b.weak = true;
        if (b.st > 2.6) { b.weak = false; setState(b, 'walk'); }
      }
      gravityFloor(b, dt, floor);
    },
  };

  function gravityFloor(b, dt, floor) {
    b.vy = Math.min(BAL.MAX_FALL, (b.vy || 0) + BAL.GRAVITY * dt);
    b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.y >= floor) { b.y = floor; b.vy = 0; }
  }

  TM.BossAI = {
    update(g, b, dt) {
      const a = g.arena(b.l), p = g.p, B = BOSSES[b.l];
      b.t += dt; b.st += dt; b.flash = Math.max(0, b.flash - dt);
      if (b.state === 'intro') { b.y = a.y1 - b.r; if (b.st > 1.3) setState(b, 'idle'); return; }
      const sp = b.hp < b.max * 0.5 ? 1.3 : 1;
      AI[b.key](g, b, dt, a, sp);
      // giữ trùm trong phòng
      if (b.x < a.x0 + b.r) { b.x = a.x0 + b.r; if (b.vx < 0) b.vx = 0; }
      if (b.x > a.x1 - b.r) { b.x = a.x1 - b.r; if (b.vx > 0) b.vx = 0; }
      if (b.y < a.y0 + b.r) { b.y = a.y0 + b.r; if (b.vy < 0) b.vy = 0; }
      if (p.state !== 'play' || b.under) return;
      // bé khoan trúng trùm?
      const ap = g.attackPoint();
      const dx = p.x - b.x, dy = p.y - b.y, dist = Math.hypot(dx, dy);
      if (p.drilling && Math.hypot(ap.x - b.x, ap.y - b.y) < b.r + 0.42 && !(b.danger && dist < b.r + 0.3)) {
        if (g.time - b.hitT > BAL.HIT_COOLDOWN) {
          b.hitT = g.time;
          g.damageBoss(g.drillDmg());
          // bật lùi một chút
          const l = dist || 1;
          p.vx = dx / l * 5; p.vy = Math.min(p.vy, -2.5);
        }
      } else if (dist < b.r + 0.45) {
        const l = dist || 1;
        if (b.danger) { g.hurt(B.dmg); p.vx = dx / l * BAL.KNOCKBACK * 1.2; p.vy = -5; }
        else { p.vx = dx / l * 4; }
      }
    },
  };
})(typeof window !== 'undefined' ? window : globalThis);
