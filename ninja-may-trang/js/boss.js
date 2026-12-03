// =====================================================================
//  NINJA MÂY TRẮNG — TRÙM CUỐI MỖI THẾ GIỚI
//  Mỗi trùm là một "máy trạng thái": đi → báo hiệu → tấn công → nghỉ.
//  Khi máu dưới một nửa, trùm sang giai đoạn 2 (nhanh và dữ hơn).
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const CB = NJ.CB, O = CB.O;

  NJ.taoTrum = function (g, id, x, feetY) {
    const def = NJ.TRUM[id];
    const ar = g.lv.arena;
    const max = Math.round(def.mau * CB.TRUM_MAU_NHAN);
    const b = {
      id, def, w: def.w, h: def.h, x: x - def.w / 2, y: feetY - def.h, vx: 0, vy: 0,
      hp: max, max, st: 'idle', t: 0, face: -1, flash: 0, inv: 0, active: false, dead: false, deadT: 0,
      ax0: ar.x0 * O, ax1: ar.x1 * O, floorY: ar.floor * O, cyc: 0, onGround: false, noTop: true,
      guard: false, hidden: false, alpha: 1, shots: 0, cloneT: 6,
    };
    b.hx = b.x; b.hy = b.y;
    if (id === 'rong') { b.y = b.floorY - 7 * O; b.hy = b.y; }
    return b;
  };

  NJ.datLaiTrum = function (g, b) {
    b.hp = Math.min(b.max, b.hp + Math.round(b.max * CB.TRUM_HOI_KHI_THUA));
    b.st = 'idle'; b.t = 0; b.x = b.hx; b.y = b.hy; b.vx = 0; b.vy = 0;
    b.guard = false; b.hidden = false; b.alpha = 1; b.shots = 0;
    b.active = false;
  };

  function next(b, st) { b.st = st; b.t = 0; b.shots = 0; }
  function facePlayer(g, b) { b.face = g.player.x + 10 < b.x + b.w / 2 ? -1 : 1; }
  function phase2(b) { return b.hp <= b.max / 2; }
  function speed(b) { return CB.TRUM_TOC_NHAN * (phase2(b) ? 1.25 : 1); }
  function physics(g, b, dt) {
    b.vy = Math.min(b.vy + CB.TRONG_LUC * dt, 800);
    b.x += b.vx * dt;
    let wall = false;
    if (b.x < b.ax0) { b.x = b.ax0; wall = true; }
    if (b.x + b.w > b.ax1) { b.x = b.ax1 - b.w; wall = true; }
    g.moveY(b, b.vy * dt, false);
    return wall;
  }
  function aimAt(g, x, y, speedv) {
    const p = g.player;
    const dx = p.x + 10 - x, dy = p.y + 14 - y, d = Math.hypot(dx, dy) || 1;
    return { vx: (dx / d) * speedv, vy: (dy / d) * speedv };
  }
  // Ném theo đường cong để rơi trúng chỗ ninja đang đứng
  function lob(g, x, y, t, grav) {
    const p = g.player;
    const dx = p.x + 10 - x, dy = p.y + 14 - y;
    return { vx: dx / t, vy: dy / t - 0.5 * grav * t };
  }
  function shake(g, n) { g.ev('shake', { n: n || 0.3 }); }

  // ---------------------------------------------------------------
  //  HÀNH VI TỪNG TRÙM
  // ---------------------------------------------------------------
  const BOSS_AI = {
    // Gấu Tre: đi → gầm → lao húc → đâm tường choáng (đạp được ×2) / nhảy dậm đất tạo sóng
    gau(g, b, dt) {
      const ms = speed(b), ph2 = phase2(b);
      switch (b.st) {
        case 'idle': b.vx = 0; if (b.t > 1) next(b, 'walk'); break;
        case 'walk':
          facePlayer(g, b); b.vx = b.face * b.def.toc * ms;
          if (b.t > (ph2 ? 1.3 : 2)) { b.cyc++; next(b, b.cyc % 3 === 2 ? 'jump' : 'wind'); }
          break;
        case 'wind': b.vx = 0; if (b.t > (ph2 ? 0.5 : 0.8)) { next(b, 'charge'); g.ev('roar'); } break;
        case 'charge': b.vx = b.face * b.def.toc * 4.2 * ms; break;
        case 'stun': b.vx = 0; if (b.t > 1.7) next(b, 'walk'); break;
        case 'jump':
          if (b.shots === 0 && b.onGround) {
            b.shots = 1; b.vy = -760;
            b.vx = NJ.clamp((g.player.x - b.x) / 0.8, -320, 320);
          } else if (b.shots === 1 && b.onGround && b.t > 0.2) {
            b.vx = 0;
            const y = b.floorY - 12;
            g.projs.push({ k: 'song', x: b.x - 4, y, vx: -250 * ms, vy: 0, g: 0, r: 12, life: 3 });
            g.projs.push({ k: 'song', x: b.x + b.w + 4, y, vx: 250 * ms, vy: 0, g: 0, r: 12, life: 3 });
            shake(g, 0.4); g.ev('slam');
            next(b, 'walk');
          }
          break;
      }
      const wall = physics(g, b, dt);
      if (b.st === 'charge' && wall) { next(b, 'stun'); shake(g, 0.5); g.ev('slam'); g.burst(b.x + b.w / 2, b.y + 10, 16, '#c8a070', 200); }
    },

    // Tướng Giáp Đá: ném giáo theo đường cong / dậm đất làm đá rơi / giơ khiên đỡ phi tiêu phía trước
    tuong(g, b, dt) {
      const ms = speed(b), ph2 = phase2(b);
      switch (b.st) {
        case 'idle': b.vx = 0; if (b.t > 1) next(b, 'walk'); break;
        case 'walk':
          facePlayer(g, b); b.vx = b.face * b.def.toc * ms; b.guard = false;
          if (b.t > 1.6) { b.cyc++; next(b, ['throw', 'slam', 'guard'][b.cyc % 3]); }
          break;
        case 'throw': {
          b.vx = 0; facePlayer(g, b);
          const n = ph2 ? 5 : 3;
          if (b.shots < n && b.t > 0.35 + b.shots * 0.38) {
            b.shots++;
            const v = lob(g, b.x + b.w / 2, b.y + 8, 0.85, 900);
            g.projs.push({ k: 'giao', x: b.x + b.w / 2, y: b.y + 8, vx: v.vx, vy: v.vy, g: 900, r: 7, life: 3 });
            g.ev('shoot');
          }
          if (b.t > 0.6 + n * 0.38) next(b, 'walk');
          break;
        }
        case 'slam':
          if (b.shots === 0) { b.shots = 1; b.vy = -620; b.vx = 0; }
          else if (b.shots === 1 && b.onGround && b.t > 0.2) {
            b.shots = 2; shake(g, 0.5); g.ev('slam');
            const n = ph2 ? 6 : 4;
            const px = g.player.x + 10;
            for (let k = 0; k < n; k++) {
              const x = k === 0 ? px : b.ax0 + 40 + Math.random() * (b.ax1 - b.ax0 - 80);
              g.projs.push({ k: 'da', x, y: 2 * O, vx: 0, vy: 0, g: 1300, r: 13, life: 3, delay: 0.75 + k * 0.12, warnY: b.floorY });
            }
          }
          if (b.t > 1.8) next(b, 'walk');
          break;
        case 'guard':
          b.vx = 0; facePlayer(g, b); b.guard = true;
          if (b.t > 1.8) { b.guard = false; next(b, 'walk'); }
          break;
      }
      physics(g, b, dt);
    },

    // Rồng Lửa: bay lượn → phun lửa → nhắm → bổ nhào → nằm nghỉ dưới đất (đạp được ×2) → bay lên
    rong(g, b, dt) {
      const ms = speed(b), ph2 = phase2(b);
      const cx = (b.ax0 + b.ax1) / 2, hoverY = b.floorY - 7 * O;
      switch (b.st) {
        case 'idle':
        case 'hover': {
          const tx = cx - b.w / 2 + Math.sin(b.t * 1.3 * ms) * (b.ax1 - b.ax0) * 0.36;
          b.x += (tx - b.x) * Math.min(1, dt * 3); b.y += (hoverY + Math.sin(b.t * 3) * 12 - b.y) * Math.min(1, dt * 3);
          facePlayer(g, b);
          if (b.t > (ph2 ? 1.8 : 2.6)) next(b, 'spit');
          break;
        }
        case 'spit': {
          facePlayer(g, b);
          const n = 3;
          if (b.shots < n && b.t > 0.3 + b.shots * 0.5) {
            b.shots++;
            const sx = b.x + b.w / 2 + b.face * 30, sy = b.y + 30;
            const v = aimAt(g, sx, sy, 250 * ms);
            g.projs.push({ k: 'lua', x: sx, y: sy, vx: v.vx, vy: v.vy, g: 0, r: 10, life: 4 });
            if (ph2) {
              for (const a of [-0.35, 0.35]) {
                const c = Math.cos(a), s = Math.sin(a);
                g.projs.push({ k: 'lua', x: sx, y: sy, vx: v.vx * c - v.vy * s, vy: v.vx * s + v.vy * c, g: 0, r: 10, life: 4 });
              }
            }
            g.ev('fire');
          }
          if (b.t > 0.4 + n * 0.5) next(b, 'aim');
          break;
        }
        case 'aim':
          facePlayer(g, b);
          if (b.t > 0.7) { b.tx = g.player.x + 10 - b.w / 2; next(b, 'dive'); g.ev('roar'); }
          break;
        case 'dive': {
          const dx = b.tx - b.x, dy = b.floorY - b.h - b.y, d = Math.hypot(dx, dy) || 1;
          const v = 440 * ms;
          b.x += (dx / d) * v * dt; b.y += (dy / d) * v * dt;
          if (b.y + b.h >= b.floorY - 1 || d < 8) {
            b.y = b.floorY - b.h; next(b, 'rest'); shake(g, 0.4); g.ev('slam');
            g.burst(b.x + b.w / 2, b.floorY - 4, 18, '#ff8a2a', 220);
            if (ph2) {
              g.projs.push({ k: 'song', x: b.x - 4, y: b.floorY - 12, vx: -230, vy: 0, g: 0, r: 12, life: 3, fire: true });
              g.projs.push({ k: 'song', x: b.x + b.w + 4, y: b.floorY - 12, vx: 230, vy: 0, g: 0, r: 12, life: 3, fire: true });
            }
          }
          break;
        }
        case 'rest': if (b.t > (ph2 ? 1.3 : 1.8)) next(b, 'rise'); break;
        case 'rise':
          b.y -= 220 * dt;
          if (b.y <= hoverY) { b.y = hoverY; next(b, 'hover'); }
          break;
      }
      b.x = NJ.clamp(b.x, b.ax0, b.ax1 - b.w);
    },

    // Yêu Tinh Tuyết: lăn quả cầu tuyết / gọi nhũ băng rơi / nhảy tới chỗ ninja
    yeu(g, b, dt) {
      const ms = speed(b), ph2 = phase2(b);
      switch (b.st) {
        case 'idle': b.vx = 0; if (b.t > 1) next(b, 'walk'); break;
        case 'walk':
          facePlayer(g, b); b.vx = b.face * b.def.toc * ms;
          if (b.t > 1.5) { b.cyc++; next(b, ['roll', 'icicles', 'leap'][b.cyc % 3]); }
          break;
        case 'roll': {
          b.vx = 0; facePlayer(g, b);
          const n = ph2 ? 2 : 1;
          if (b.shots < n && b.t > 0.5 + b.shots * 0.7) {
            b.shots++;
            g.projs.push({ k: 'lan', x: b.x + b.w / 2 + b.face * 40, y: b.floorY - 20, vx: b.face * 250 * ms, vy: 0, g: 0, r: 19, life: 5, bounce: 1, spin: 0 });
            g.ev('shoot');
          }
          if (b.t > 0.9 + n * 0.7) next(b, 'walk');
          break;
        }
        case 'icicles':
          b.vx = 0;
          if (b.shots === 0 && b.t > 0.7) {
            b.shots = 1; g.ev('roar');
            const n = ph2 ? 7 : 5;
            const off = Math.random() * 60;
            for (let k = 0; k < n; k++) {
              const x = b.ax0 + 30 + off + k * ((b.ax1 - b.ax0 - 120) / (n - 1));
              g.projs.push({ k: 'bang', x, y: 2 * O, vx: 0, vy: 0, g: 1300, r: 11, life: 3, delay: 0.8 + (k % 2) * 0.35, warnY: b.floorY });
            }
          }
          if (b.t > 2) next(b, 'walk');
          break;
        case 'leap':
          if (b.shots === 0 && b.onGround) {
            b.shots = 1; b.vy = -820;
            b.vx = NJ.clamp((g.player.x - b.x) / 0.85, -360, 360);
          } else if (b.shots === 1 && b.onGround && b.t > 0.2) {
            b.vx = 0; shake(g, 0.4); g.ev('slam');
            g.projs.push({ k: 'song', x: b.x - 4, y: b.floorY - 12, vx: -220 * ms, vy: 0, g: 0, r: 12, life: 3 });
            g.projs.push({ k: 'song', x: b.x + b.w + 4, y: b.floorY - 12, vx: 220 * ms, vy: 0, g: 0, r: 12, life: 3 });
            next(b, 'walk');
          }
          break;
      }
      physics(g, b, dt);
    },

    // Ninja Bóng Đêm: biến mất → hiện ở chỗ khác → ném quạt phi tiêu / chém lướt ngang sàn; giai đoạn 2 gọi phân thân
    ninja(g, b, dt) {
      const ms = speed(b), ph2 = phase2(b);
      const floorTop = b.floorY - b.h;
      switch (b.st) {
        case 'idle':
          b.hidden = false; b.alpha = 1; facePlayer(g, b);
          if (b.t > (ph2 ? 0.6 : 0.9)) next(b, 'vanish');
          break;
        case 'vanish':
          b.alpha = Math.max(0, 1 - b.t / 0.35);
          if (b.t > 0.35) {
            b.hidden = true; b.cyc++;
            const spots = [];
            const px = g.player.x;
            for (let k = 0; k < 8; k++) {
              const x = b.ax0 + 40 + Math.random() * (b.ax1 - b.ax0 - 80 - b.w);
              if (Math.abs(x - px) > 4 * O) spots.push({ x, y: floorTop });
            }
            spots.push({ x: b.ax0 + 6 * O - b.w / 2, y: 11 * O - b.h }, { x: b.ax1 - 6 * O - b.w / 2, y: 11 * O - b.h }, { x: b.ax0 + 12 * O - b.w / 2, y: 8 * O - b.h });
            const slash = b.cyc % 3 === 0;
            const s = slash ? { x: Math.random() < 0.5 ? b.ax0 + 8 : b.ax1 - b.w - 8, y: floorTop } : spots[Math.floor(Math.random() * spots.length)];
            b.x = s.x; b.y = s.y;
            b.nextAtk = slash ? 'slash' : 'throw';
            next(b, 'appear');
          }
          break;
        case 'appear':
          b.hidden = false; b.alpha = Math.min(1, b.t / 0.35); facePlayer(g, b);
          if (b.t > 0.35) next(b, b.nextAtk);
          break;
        case 'throw': {
          facePlayer(g, b);
          if (b.shots === 0 && b.t > 0.35) {
            b.shots = 1;
            const n = ph2 ? 5 : 3;
            const sx = b.x + b.w / 2, sy = b.y + 14;
            const v = aimAt(g, sx, sy, 270 * ms);
            for (let k = 0; k < n; k++) {
              const a = (k - (n - 1) / 2) * 0.26, c = Math.cos(a), s = Math.sin(a);
              g.projs.push({ k: 'pt', x: sx, y: sy, vx: v.vx * c - v.vy * s, vy: v.vx * s + v.vy * c, g: 0, r: 7, life: 3, spin: 0 });
            }
            g.ev('shoot');
          }
          if (b.t > 0.9) next(b, 'idle');
          break;
        }
        case 'slash':
          b.face = b.x < (b.ax0 + b.ax1) / 2 ? 1 : -1;
          if (b.t > 0.85) {
            b.x += b.face * 680 * ms * dt;
            if (b.x <= b.ax0 + 4 || b.x + b.w >= b.ax1 - 4) { b.x = NJ.clamp(b.x, b.ax0 + 4, b.ax1 - b.w - 4); next(b, 'idle'); }
            if (Math.random() < 0.6) g.fx.push({ x: b.x + b.w / 2, y: b.y + 10 + Math.random() * 30, vx: 0, vy: 0, life: 0.3, max: 0.3, c: '#7a4ad0', s: 6, g: 0 });
          }
          break;
      }
      // Phân thân ở giai đoạn 2
      if (ph2) {
        b.cloneT -= dt;
        const alive = g.enemies.filter((e) => e.clone && e.alive).length;
        if (b.cloneT <= 0 && alive < 2) {
          b.cloneT = 8;
          const e = g.addEnemy('ninja', b.ax0 + 3 * O + Math.random() * (b.ax1 - b.ax0 - 6 * O), b.floorY, 1.2);
          e.clone = true; e.hp = 1;
          g.burst(e.x + 10, e.y + 10, 12, '#7a4ad0', 140, 0);
        }
      }
    },
  };

  NJ.capNhatTrum = function (g, b, dt) {
    const p = g.player;
    b.flash -= dt; b.inv -= dt;
    if (b.dead) {
      b.deadT += dt;
      if (b.deadT > 0.1 && Math.random() < 0.5) g.burst(b.x + Math.random() * b.w, b.y + Math.random() * b.h, 3, b.def.mauSac, 160);
      if (b.deadT > 2.4) g.win();
      return;
    }
    if (!b.active) {
      if (!p.dead && p.x > b.ax0 + 2 * O) { b.active = true; b.t = 0; g.ev('bossStart', { ten: b.def.ten }); }
      else return;
    }
    b.t += dt;
    BOSS_AI[b.id](g, b, dt);
    // Va chạm với ninja
    if (!p.dead && !b.hidden && NJ.overlap(p, b)) {
      const stomp = p.vy > 60 && p.y + p.h - p.vy * (1 / 60) <= b.y + 16 && !p.shadow;
      if (stomp) {
        const big = b.st === 'stun' || b.st === 'rest';
        hit(g, b, big ? 2 : 1, 0);
        p.vy = -CB.BAT_DAP_GIU; p.airJumps = 1; p.dashUsed = false;
        g.ev('stomp');
      } else if (!p.shadow) {
        g.hurt(b.x + b.w / 2);
      }
    }
  };

  function hit(g, b, n, fromDir) {
    if (b.inv > 0 || b.dead || b.hidden) return false;
    if (b.guard && fromDir && fromDir === -b.face) {
      g.ev('clink'); g.pop(b.x + b.w / 2, b.y - 10, 'Đỡ!', '#cccccc');
      return false;
    }
    b.hp -= n; b.inv = 0.12; b.flash = 0.15;
    g.burst(b.x + b.w / 2, b.y + b.h / 2, 8, '#ffffff', 160);
    g.ev('bossHit');
    if (b.hp <= 0) {
      b.hp = 0; b.dead = true; b.deadT = 0; b.vx = 0;
      g.projs.length = 0;
      for (const e of g.enemies) if (e.clone) e.alive = false;
      shake(g, 0.8);
      g.ev('bossDead');
      for (let k = 0; k < 15; k++) g.coins.push({ x: b.x + b.w / 2, y: b.y + b.h / 2, taken: false, vx: (Math.random() - 0.5) * 400, vy: -300 - Math.random() * 300, fly: false, drop: true });
    }
    return true;
  }

  NJ.phiTieuTrungTrum = function (g, b, s) {
    if (!b.active || b.dead || b.hidden || s.hit.includes(b)) return false;
    if (s.x > b.x - 4 && s.x < b.x + b.w + 4 && s.y > b.y - 4 && s.y < b.y + b.h + 4) {
      const dir = Math.sign(s.vx);
      const ok = hit(g, b, 1, dir);
      if (!ok && b.guard) { s.life = 0; return true; }
      if (s.gold) { s.hit.push(b); return false; }
      s.life = 0;
      return true;
    }
    return false;
  };
})();
