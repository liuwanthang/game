// =====================================================================
//  NINJA MÂY TRẮNG — LOGIC TRÒ CHƠI (không dùng canvas, chạy được trong node)
//  Gồm: va chạm ô gạch, ninja, quái, đạn, bẫy, vật phẩm.
//  Trùm nằm ở file boss.js.
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const CB = NJ.CB, T = NJ.T, O = CB.O;

  // ---------------------------------------------------------------
  //  Ô GẠCH
  // ---------------------------------------------------------------
  const isSolid = (t, shadow) =>
    t === T.SOLID || t === T.ICE || t === T.CRACK || t === T.GATE || t === T.SPRING || (t === T.SHADOW && !shadow);
  const isTop = (t) => t === T.ONEWAY || t === T.CRUMBLE;
  NJ.isSolid = isSolid; NJ.isTop = isTop;

  // Nhập liệu rỗng (dùng cho mô phỏng)
  NJ.inputRong = () => ({ left: false, right: false, jump: false, jumpP: false, jumpR: false, attackP: false, dashP: false, skillP: false });

  class Game {
    // lv: màn từ NJ.taoMan; opt: { skills:{dash,wall,bounce,shadow}, nangCap:{tim,xa,nhanh,namcham}, daCuon:[bool×3] }
    constructor(lv, opt) {
      this.lv = lv; this.opt = opt || {};
      this.W = lv.W; this.H = lv.H;
      this.tiles = lv.tiles.slice();
      this.sk = Object.assign({ dash: false, wall: false, bounce: false, shadow: false }, this.opt.skills);
      const nc = Object.assign({ tim: 0, xa: 0, nhanh: 0, namcham: 0 }, this.opt.nangCap);
      this.maxHearts = CB.MAU_DAU + nc.tim;
      this.ptTG = CB.PT_TG[nc.xa]; this.ptHoi = CB.PT_HOI[nc.nhanh]; this.namCham = CB.NAM_CHAM[nc.namcham];
      this.d = lv.d;
      this.time = 0; this.events = []; this.fx = []; this.pops = [];
      this.coinsGot = 0; this.deaths = 0; this.hits = 0;
      this.scrolls = [false, false, false];
      this.daCuon = this.opt.daCuon || [false, false, false];
      this.won = false; this.winT = -1;
      this.crumbles = new Map();
      this.coins = []; this.items = []; this.signs = []; this.cps = []; this.goal = null;
      this.bells = []; this.plats = []; this.traps = []; this.icicles = []; this.saws = [];
      this.enemies = []; this.projs = []; this.stars = []; this.boss = null;
      this.spawnAll();
      const st = lv.start;
      this.player = this.newPlayer(st.tx * O + 6, st.ty * O);
      this.respawn = { x: this.player.x, y: this.player.y };
      this.lastSafe = { x: this.player.x, y: this.player.y };
    }

    ev(t, a) { this.events.push(Object.assign({ t }, a)); }
    pop(x, y, text, c) { this.pops.push({ x, y, text, c: c || '#fff', life: 1.1 }); }
    burst(x, y, n, c, sp, g) {
      if (this.fx.length > 500) return;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, v = (sp || 140) * (0.3 + Math.random() * 0.7);
        this.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 40, life: 0.5 + Math.random() * 0.4, max: 0.9, c, s: 2 + Math.random() * 3, g: g == null ? 500 : g });
      }
    }

    // ---- Truy cập ô ----
    tileAt(tx, ty) {
      if (tx < 0 || tx >= this.W) return T.SOLID;
      if (ty < 0) return T.SOLID;
      if (ty >= this.H) return T.EMPTY;
      return this.tiles[ty * this.W + tx];
    }
    setTile(tx, ty, t) { if (tx >= 0 && tx < this.W && ty >= 0 && ty < this.H) this.tiles[ty * this.W + tx] = t; }

    // ---------------------------------------------------------------
    //  TẠO THỰC THỂ TỪ DỮ LIỆU MÀN
    // ---------------------------------------------------------------
    spawnAll() {
      const sp = NJ.L(CB.TOC_QUAI, this.d);
      for (const e of this.lv.ents) {
        const x = e.tx * O, y = e.ty * O;
        switch (e.k) {
          case 'coin': this.coins.push({ x, y, taken: false, vx: 0, vy: 0, fly: false }); break;
          case 'heart': this.items.push({ k: 'heart', x, y, taken: false }); break;
          case 'scroll': this.items.push({ k: 'scroll', s: e.s, x, y, taken: false, old: !!this.daCuon[e.s] }); break;
          case 'sign': this.signs.push({ key: e.key, x, y }); break;
          case 'cp': this.cps.push({ x, y, active: false }); break;
          case 'goal': this.goal = { x, y }; break;
          case 'bell': this.bells.push({ x, y, gate: e.gate, rung: false, sw: 0 }); break;
          case 'plat': this.plats.push({ x, y, w: e.w * O, h: 14, x1: e.x1 * O, x2: e.x2 * O, sp: e.sp, dir: 1, dx: 0 }); break;
          case 'trap': this.traps.push({ x, y, dir: e.dir, ky: e.ky, t: e.pha }); break;
          case 'icicle': this.icicles.push({ x, y, hy: y, st: 'hang', t: 0, vy: 0 }); break;
          case 'saw': this.saws.push({ x, y: y - 8, x1: e.x1 * O, x2: e.x2 * O, sp: e.sp, dir: 1, r: 15, rot: 0 }); break;
          case 'q': this.addEnemy(e.q, x, y, sp); break;
          case 'boss': this.boss = NJ.taoTrum(this, e.id, x, y); break;
        }
      }
    }
    addEnemy(q, x, y, spMul) {
      const def = NJ.QUAI[q];
      const e = {
        q, def, w: def.w, h: def.h, x: 0, y: 0, vx: 0, vy: 0, hp: def.hp, alive: true, dir: -1,
        t: Math.random() * 2, st: 'idle', flash: 0, onGround: false, spd: def.toc * (spMul || 1), hx: x, hy: y,
      };
      const ai = def.ai;
      if (ai === 'flyer' || ai === 'swooper' || ai === 'ghost') { e.x = x - e.w / 2; e.y = y - e.h / 2; }
      else if (ai === 'spider') { e.x = x - e.w / 2; e.y = y; e.hy = y; e.st = 'up'; }
      else if (ai === 'lavaJumper') { e.x = x - e.w / 2; e.y = y; e.hy = y; e.st = 'hide'; }
      else { e.x = x - e.w / 2; e.y = y - e.h; }
      e.hx = e.x; e.hy2 = e.y;
      this.enemies.push(e);
      return e;
    }
    newPlayer(x, feetY) {
      const h = 28;
      return {
        x, y: feetY - h, w: 20, h, vx: 0, vy: 0, face: 1, onGround: false, groundT: 0, onPlat: null,
        coyote: 0, jumpBuf: 0, airJumps: 1, dashT: 0, dashCd: 0, dashUsed: false, wallDir: 0, wallLock: 0,
        shadowT: 0, shadowCd: 0, throwCd: 0, throwAnim: 0, inv: 0, hearts: this.maxHearts,
        dead: false, deadT: 0, runT: 0, landT: 0, jumpAnim: 0, shadow: false, breaker: false,
      };
    }

    // ---------------------------------------------------------------
    //  VA CHẠM VỚI Ô GẠCH (dùng chung cho ninja và quái đi bộ)
    // ---------------------------------------------------------------
    moveX(b, dx) {
      if (!dx) return false;
      b.x += dx;
      const y0 = Math.floor(b.y / O), y1 = Math.floor((b.y + b.h - 0.01) / O);
      const tx = dx > 0 ? Math.floor((b.x + b.w - 0.01) / O) : Math.floor(b.x / O);
      for (let ty = y0; ty <= y1; ty++) {
        const t = this.tileAt(tx, ty);
        if (t === T.CRACK && b.breaker) { this.breakCrack(tx, ty); continue; }
        if (isSolid(t, b.shadow)) {
          if (dx > 0) b.x = tx * O - b.w; else b.x = (tx + 1) * O;
          return true;
        }
      }
      return false;
    }
    moveY(b, dy, usePlats) {
      if (dy === 0) return false;
      const prevBottom = b.y + b.h;
      b.y += dy;
      b.onGround = false;
      const x0 = Math.floor(b.x / O), x1 = Math.floor((b.x + b.w - 0.01) / O);
      if (dy > 0) {
        const ty = Math.floor((b.y + b.h - 0.01) / O);
        let land = -1;
        for (let tx = x0; tx <= x1; tx++) {
          const t = this.tileAt(tx, ty);
          if (isSolid(t, b.shadow) || (isTop(t) && !b.noTop && prevBottom <= ty * O + 0.5)) {
            if (land < 0 || t === T.SPRING) land = t;
          }
        }
        if (land >= 0) {
          b.y = ty * O - b.h; b.vy = 0; b.onGround = true; b.groundT = land; b.groundTy = ty;
          return true;
        }
        if (usePlats) {
          for (const p of this.plats) {
            if (b.x + b.w > p.x && b.x < p.x + p.w && prevBottom <= p.y + 0.5 && b.y + b.h >= p.y) {
              b.y = p.y - b.h; b.vy = 0; b.onGround = true; b.groundT = T.ONEWAY; b.onPlat = p;
              return true;
            }
          }
        }
      } else if (dy < 0) {
        const ty = Math.floor(b.y / O);
        for (let tx = x0; tx <= x1; tx++) {
          if (isSolid(this.tileAt(tx, ty), b.shadow)) { b.y = (ty + 1) * O; b.vy = 0; return true; }
        }
      }
      return false;
    }
    wallAt(b, dir) {
      const x = dir > 0 ? b.x + b.w + 1 : b.x - 1;
      const tx = Math.floor(x / O);
      const y0 = Math.floor((b.y + 4) / O), y1 = Math.floor((b.y + b.h - 4) / O);
      for (let ty = y0; ty <= y1; ty++) if (isSolid(this.tileAt(tx, ty), b.shadow)) return true;
      return false;
    }
    standable(tx, ty) { const t = this.tileAt(tx, ty); return isSolid(t, false) || isTop(t); }

    // Phá cả mảng tường nứt liền nhau
    breakCrack(tx, ty) {
      const st = [[tx, ty]];
      let n = 0;
      while (st.length && n < 80) {
        const [x, y] = st.pop();
        if (this.tileAt(x, y) !== T.CRACK || y < 0) continue;
        this.setTile(x, y, T.EMPTY); n++;
        this.burst(x * O + 16, y * O + 16, 3, '#a07850', 220);
        st.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      this.ev('break');
    }

    // ---------------------------------------------------------------
    //  VÒNG CẬP NHẬT
    // ---------------------------------------------------------------
    step(dt, inp) {
      this.time += dt;
      if (this.won) { this.winT += dt; this.updateFx(dt); return; }
      this.updatePlats(dt);
      this.updatePlayer(dt, inp);
      this.updateEnemies(dt);
      if (this.boss) NJ.capNhatTrum(this, this.boss, dt);
      this.updateTraps(dt);
      this.updateProjs(dt);
      this.updateStars(dt);
      this.updateItems(dt);
      this.updateCrumbles(dt);
      this.updateFx(dt);
    }

    updatePlats(dt) {
      for (const p of this.plats) {
        const ox = p.x;
        p.x += p.dir * p.sp * dt;
        if (p.x > p.x2) { p.x = p.x2; p.dir = -1; }
        if (p.x < p.x1) { p.x = p.x1; p.dir = 1; }
        p.dx = p.x - ox;
      }
    }

    // ---------------------------------------------------------------
    //  NINJA
    // ---------------------------------------------------------------
    updatePlayer(dt, inp) {
      const p = this.player, sk = this.sk;
      if (p.dead) {
        p.deadT -= dt;
        if (p.deadT <= 0) this.reviveAtCheckpoint();
        return;
      }
      p.throwCd -= dt; p.dashCd -= dt; p.shadowCd -= dt; p.inv -= dt; p.wallLock -= dt;
      p.coyote -= dt; p.jumpBuf -= dt; p.throwAnim -= dt; p.landT -= dt; p.jumpAnim -= dt;
      if (inp.jumpP) p.jumpBuf = CB.DEM_NHAY;
      this.inputJumpHeld = inp.jump;

      // Hoá bóng
      if (p.shadowT > 0) {
        p.shadowT -= dt;
        if (p.shadowT <= 0 && this.overlapsTile(p, T.SHADOW)) p.shadowT = 0.05; // đang kẹt trong tường bóng thì gia hạn
      }
      if (inp.skillP && sk.shadow && p.shadowCd <= 0 && p.shadowT <= 0) {
        p.shadowT = CB.BONG_TG; p.shadowCd = CB.BONG_HOI + CB.BONG_TG;
        this.ev('shadow'); this.burst(p.x + 10, p.y + 14, 12, '#7a4ad0', 120, 0);
      }
      p.shadow = p.shadowT > 0;

      // Đứng trên bệ di động thì đi theo bệ
      if (p.onPlat) { this.moveX(p, p.onPlat.dx); }

      let dir = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
      const ice = p.onGround && p.groundT === T.ICE;

      // Lướt
      if (inp.dashP && sk.dash && p.dashCd <= 0 && !p.dashUsed && p.dashT <= 0) {
        if (dir) p.face = dir;
        p.dashT = CB.LUOT_TG; p.dashCd = CB.LUOT_HOI;
        if (!p.onGround) p.dashUsed = true;
        this.ev('dash');
      }
      if (p.dashT > 0) {
        p.dashT -= dt;
        p.vx = p.face * CB.LUOT_TOC; p.vy = 0;
        if (Math.random() < 0.8) this.fx.push({ x: p.x + 10, y: p.y + 8 + Math.random() * 16, vx: -p.face * 40, vy: 0, life: 0.25, max: 0.25, c: '#ffffff', s: 4, g: 0 });
        if (p.dashT <= 0) p.vx = p.face * CB.CHAY;
      } else {
        if (p.wallLock > 0) dir = 0;
        if (dir) {
          p.face = dir;
          let acc = p.onGround ? CB.TANG_TOC_DAT : CB.TANG_TOC_KHONG;
          if (ice) acc *= 0.35;
          if (Math.abs(p.vx) <= CB.CHAY || Math.sign(p.vx) !== dir) {
            p.vx += dir * acc * dt;
            if (Math.abs(p.vx) > CB.CHAY && Math.sign(p.vx) === dir) p.vx = dir * CB.CHAY;
          } else p.vx -= Math.sign(p.vx) * 600 * dt;
        } else if (p.wallLock <= 0) {
          const fr = p.onGround ? (ice ? CB.MA_SAT_BANG : CB.MA_SAT) : 500;
          const s = Math.sign(p.vx), m = Math.max(0, Math.abs(p.vx) - fr * dt);
          p.vx = s * m;
        }
        p.vy += CB.TRONG_LUC * dt;
        // Bám tường: trượt chậm
        p.wallDir = 0;
        if (sk.wall && !p.onGround && p.vy > 0) {
          if (inp.right && this.wallAt(p, 1)) p.wallDir = 1;
          else if (inp.left && this.wallAt(p, -1)) p.wallDir = -1;
          if (p.wallDir) {
            p.vy = Math.min(p.vy, CB.TUONG_TRUOT);
            p.dashUsed = false;
            if (Math.random() < 0.3) this.fx.push({ x: p.x + (p.wallDir > 0 ? 20 : 0), y: p.y + 24, vx: 0, vy: -20, life: 0.3, max: 0.3, c: '#dddddd', s: 3, g: 0 });
          }
        }
        if (p.vy > CB.ROI_TOI_DA) p.vy = CB.ROI_TOI_DA;
      }

      // Nhảy
      if (p.jumpBuf > 0 && p.dashT <= 0) {
        if (p.onGround || p.coyote > 0) {
          p.vy = -CB.NHAY; p.jumpBuf = 0; p.coyote = 0; p.onGround = false; p.onPlat = null; p.jumpAnim = 0.3;
          this.ev('jump');
        } else if (sk.wall && (this.wallAt(p, 1) || this.wallAt(p, -1))) {
          const wd = this.wallAt(p, 1) ? 1 : -1;
          p.vy = -CB.NHAY * 0.95; p.vx = -wd * CB.TUONG_NHAY_X; p.face = -wd;
          p.wallLock = CB.TUONG_KHOA; p.airJumps = 1; p.dashUsed = false; p.jumpBuf = 0; p.jumpAnim = 0.3;
          this.ev('jump');
          this.burst(p.x + (wd > 0 ? 20 : 0), p.y + 14, 5, '#ffffff', 90, 0);
        } else if (p.airJumps > 0) {
          p.vy = -CB.NHAY_2; p.airJumps--; p.jumpBuf = 0; p.jumpAnim = 0.4;
          this.ev('jump2');
          this.burst(p.x + 10, p.y + 28, 8, '#ffffff', 100, 0);
        }
      }
      if (inp.jumpR && p.vy < -150 && !p.spring) p.vy *= CB.NHAY_THA_SOM;

      // Ném phi tiêu
      if (inp.attackP && p.throwCd <= 0) {
        p.throwCd = this.ptHoi; p.throwAnim = 0.18;
        this.stars.push({
          x: p.x + p.w / 2 + p.face * 8, y: p.y + 12, vx: p.face * CB.PT_TOC, vy: 0,
          life: sk.bounce ? CB.PT_NAY_TG : this.ptTG, gold: sk.bounce, bounces: sk.bounce ? CB.PT_NAY_LAN : 0, hit: [], rot: 0,
        });
        this.ev('throw');
      }

      // Di chuyển và va chạm
      p.breaker = p.dashT > 0;
      const wasGround = p.onGround;
      p.onPlat = null;
      const steps = Math.ceil((Math.abs(p.vx) + Math.abs(p.vy)) * dt / 12) || 1;
      for (let k = 0; k < steps; k++) {
        if (this.moveX(p, (p.vx * dt) / steps)) { if (p.dashT <= 0) p.vx = 0; }
        this.moveY(p, (p.vy * dt) / steps, true);
      }
      if (p.onGround) {
        if (!wasGround) { p.landT = 0.12; if (p.vy >= 0) this.ev('land'); }
        p.airJumps = 1; p.dashUsed = false; p.coyote = CB.COYOTE; p.spring = false;
        if (p.groundT === T.SPRING) {
          p.vy = -CB.LO_XO; p.onGround = false; p.spring = true; p.jumpAnim = 0.5;
          this.ev('spring'); this.burst(p.x + 10, p.y + 28, 10, '#ffe066', 160);
        } else if (p.groundT === T.CRUMBLE) {
          const ty = p.groundTy;
          for (let tx = Math.floor(p.x / O); tx <= Math.floor((p.x + p.w - 0.01) / O); tx++)
            if (this.tileAt(tx, ty) === T.CRUMBLE) this.touchCrumble(tx, ty);
        } else if (!p.onPlat) this.updateSafe(p);
      }
      if (p.vy > 0 && p.spring) p.spring = false;
      if (p.onGround && Math.abs(p.vx) > 20) p.runT += dt * Math.abs(p.vx) / 60; else if (p.onGround) p.runT = 0;

      // Bẫy địa hình
      const hz = this.hazardHit(p);
      if (hz) this.hurtHazard(hz);
      else if (p.y > this.H * O + 60) this.hurtHazard('fall');

      // Vật phẩm, đèn lồng, đích
      this.playerPickups(p);
    }

    updateSafe(p) {
      const ty = p.groundTy;
      const xa = Math.floor((p.x + 1) / O), xb = Math.floor((p.x + p.w - 1) / O);
      for (let tx = xa - 1; tx <= xb + 1; tx++) {
        const below = this.tileAt(tx, ty);
        if (tx >= xa && tx <= xb && !(below === T.SOLID || below === T.ICE)) return;
        const t = this.tileAt(tx, ty - 1);
        if (t === T.SPIKE || t === T.LAVA) return;
        if (!this.standable(tx, ty)) return; // sát mép vực thì không lưu
      }
      for (const s of this.saws) if (Math.abs(s.x - p.x) < 90 && Math.abs(s.y - p.y) < 64) return;
      this.lastSafe.x = p.x; this.lastSafe.y = p.y;
    }
    overlapsTile(b, type) {
      const x0 = Math.floor(b.x / O), x1 = Math.floor((b.x + b.w - 0.01) / O);
      const y0 = Math.floor(b.y / O), y1 = Math.floor((b.y + b.h - 0.01) / O);
      for (let ty = y0; ty <= y1; ty++) for (let tx = x0; tx <= x1; tx++) if (this.tileAt(tx, ty) === type) return true;
      return false;
    }
    hazardHit(p) {
      const l = p.x + 4, r = p.x + p.w - 4, t = p.y + 4, b = p.y + p.h - 1;
      const x0 = Math.floor(l / O), x1 = Math.floor(r / O), y0 = Math.floor(t / O), y1 = Math.floor(b / O);
      for (let ty = y0; ty <= y1; ty++)
        for (let tx = x0; tx <= x1; tx++) {
          const tt = this.tileAt(tx, ty);
          if (tt === T.SPIKE && b > ty * O + 14) return 'spike';
          if (tt === T.CSPIKE && t < ty * O + 18) return 'spike';
          if (tt === T.LAVA && b > ty * O + 10) return 'lava';
        }
      return null;
    }

    // Bị thương do địa hình: mất 1 tim và đưa về chỗ an toàn gần nhất
    hurtHazard(kind) {
      const p = this.player;
      this.burst(p.x + 10, p.y + 14, 14, kind === 'lava' ? '#ff7a2a' : '#ffffff', 200);
      this.hits++;
      if (p.inv <= 0) p.hearts--;
      this.ev('hurt', { kind });
      if (p.hearts <= 0) return this.die();
      p.x = this.lastSafe.x; p.y = this.lastSafe.y; p.vx = 0; p.vy = 0;
      p.inv = CB.BAT_TU_SAU_DON; p.dashT = 0; p.onPlat = null;
    }
    // Bị quái / đạn đánh
    hurt(fromX) {
      const p = this.player;
      if (p.inv > 0 || p.shadow || p.dead || this.won) return false;
      p.hearts--; this.hits++;
      p.inv = CB.BAT_TU_SAU_DON;
      const d = p.x + p.w / 2 < fromX ? -1 : 1;
      p.vx = d * CB.DAY_LUI_X; p.vy = -CB.DAY_LUI_Y; p.dashT = 0; p.wallLock = 0.15;
      this.burst(p.x + 10, p.y + 14, 10, '#ff5a5a', 180);
      this.ev('hurt', { kind: 'hit' });
      if (p.hearts <= 0) this.die();
      return true;
    }
    die() {
      const p = this.player;
      p.dead = true; p.deadT = 1.3; p.hearts = 0; this.deaths++;
      this.burst(p.x + 10, p.y + 14, 30, '#ffffff', 260);
      this.ev('die');
    }
    reviveAtCheckpoint() {
      const p = this.player;
      const np = this.newPlayer(0, 0);
      np.x = this.respawn.x; np.y = this.respawn.y; np.inv = 1.5; np.face = 1;
      this.player = np;
      this.lastSafe = { x: np.x, y: np.y };
      if (this.boss && this.boss.active && !this.boss.dead) NJ.datLaiTrum(this, this.boss);
      this.projs.length = 0;
      this.ev('revive');
    }

    playerPickups(p) {
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      const mag = this.namCham;
      for (const c of this.coins) {
        if (c.taken) continue;
        const dx = c.x - cx, dy = c.y - cy;
        if (mag > 0 && !c.fly && dx * dx + dy * dy < mag * mag) c.fly = true;
        if (Math.abs(dx) < 18 && Math.abs(dy) < 22) {
          c.taken = true; this.coinsGot++; this.ev('coin');
          this.burst(c.x, c.y, 4, '#ffd84a', 80, 0);
        }
      }
      for (const it of this.items) {
        if (it.taken) continue;
        if (Math.abs(it.x - cx) < 22 && Math.abs(it.y - cy) < 26) {
          it.taken = true;
          if (it.k === 'heart') {
            p.hearts = Math.min(this.maxHearts, p.hearts + 1);
            this.pop(it.x, it.y - 10, '+1 ❤', '#ff8a8a'); this.ev('heart');
          } else {
            this.scrolls[it.s] = true;
            this.pop(it.x, it.y - 10, 'Bí kíp!', '#ffe27a'); this.ev('scroll', { s: it.s });
            this.burst(it.x, it.y, 20, '#ffe27a', 200, 0);
          }
        }
      }
      for (const cp of this.cps) {
        if (cp.active) continue;
        if (Math.abs(cp.x - cx) < 24 && cy > cp.y - 70 && cy < cp.y + 4) {
          for (const o of this.cps) if (o.x <= cp.x) o.active = true;
          this.respawn = { x: cp.x - p.w / 2, y: cp.y - p.h };
          if (this.d < CB.DE_HOI_DAY_MAU) p.hearts = this.maxHearts; else p.hearts = Math.min(this.maxHearts, p.hearts + 1);
          this.pop(cp.x, cp.y - 60, 'Đã lưu!', '#ffe27a'); this.ev('cp');
          this.burst(cp.x, cp.y - 40, 16, '#ffb347', 150, 0);
        }
      }
      if (this.goal && Math.abs(this.goal.x - cx) < 30 && cy > this.goal.y - 90 && cy < this.goal.y + 4) this.win();
    }
    win() {
      if (this.won) return;
      this.won = true; this.winT = 0;
      this.ev('win');
      const p = this.player;
      for (let k = 0; k < 4; k++) this.burst(p.x + 10 + (k - 2) * 30, p.y - 20, 12, ['#ffd84a', '#ff6a8a', '#6ad0ff', '#8aff8a'][k], 260, 200);
    }

    // ---------------------------------------------------------------
    //  ĐÁ SỤP
    // ---------------------------------------------------------------
    touchCrumble(tx, ty) {
      const k = ty * this.W + tx;
      if (!this.crumbles.has(k)) this.crumbles.set(k, { tx, ty, st: 'shake', t: 0.45 });
    }
    updateCrumbles(dt) {
      for (const [k, c] of this.crumbles) {
        c.t -= dt;
        if (c.t > 0) continue;
        if (c.st === 'shake') {
          this.setTile(c.tx, c.ty, T.EMPTY); c.st = 'gone'; c.t = 3;
          this.burst(c.tx * O + 16, c.ty * O + 8, 5, '#9a8a7a', 90);
        } else {
          const p = this.player;
          const over = p.x + p.w > c.tx * O && p.x < c.tx * O + O && p.y + p.h > c.ty * O && p.y < c.ty * O + O;
          if (!over) { this.setTile(c.tx, c.ty, T.CRUMBLE); this.crumbles.delete(k); }
        }
      }
    }

    // ---------------------------------------------------------------
    //  QUÁI VẬT
    // ---------------------------------------------------------------
    updateEnemies(dt) {
      const p = this.player;
      const pcx = p.x + p.w / 2;
      for (const e of this.enemies) {
        if (!e.alive) continue;
        if (Math.abs(e.x - pcx) > 30 * O && e.st !== 'boss') continue; // ở xa thì đứng yên
        e.t += dt; e.flash -= dt;
        const fn = AI[e.def.ai];
        if (fn) fn(this, e, dt);
        if (e.y > this.H * O + 100) { e.alive = false; continue; }
        // Va chạm với ninja
        if (!p.dead && !this.won && overlap(p, e) && !e.hidden) {
          const stomp = e.def.dap && p.vy > 60 && p.y + p.h - p.vy * dt <= e.y + 10 && !p.shadow;
          if (stomp) {
            this.damageEnemy(e, 1);
            p.vy = -(this.inputJumpHeld ? CB.BAT_DAP_GIU : CB.BAT_DAP);
            p.airJumps = 1; p.dashUsed = false;
            this.ev('stomp');
          } else if (!p.shadow) this.hurt(e.x + e.w / 2);
        }
      }
    }
    damageEnemy(e, n) {
      if (e.def.batTu || !e.alive) return;
      e.hp -= n; e.flash = 0.15;
      if (e.hp <= 0) {
        e.alive = false;
        this.burst(e.x + e.w / 2, e.y + e.h / 2, 14, e.def.mau, 200);
        for (let k = 0; k < e.def.xu; k++)
          this.coins.push({ x: e.x + e.w / 2, y: e.y, taken: false, vx: (Math.random() - 0.5) * 160, vy: -260 - Math.random() * 120, fly: false, drop: true });
        this.ev('kill');
      } else this.ev('hitEnemy');
    }

    // ---------------------------------------------------------------
    //  BẪY: tên bắn từ tường, nhũ băng, lưỡi cưa
    // ---------------------------------------------------------------
    updateTraps(dt) {
      const p = this.player;
      for (const tr of this.traps) {
        if (Math.abs(tr.x - p.x) > 22 * O) continue;
        tr.t += dt;
        if (tr.t >= tr.ky) {
          tr.t = 0;
          this.projs.push({ k: 'ten', x: tr.x + (tr.dir < 0 ? -6 : O + 6), y: tr.y + O / 2, vx: tr.dir * 250, vy: 0, g: 0, r: 6, life: 4 });
          this.ev('arrow');
        }
      }
      for (const ic of this.icicles) {
        if (ic.st === 'hang') {
          if (Math.abs(ic.x - (p.x + p.w / 2)) < 40 && p.y > ic.y && p.y - ic.y < 7 * O) { ic.st = 'shake'; ic.t = 0.45; }
        } else if (ic.st === 'shake') {
          ic.t -= dt;
          if (ic.t <= 0) { ic.st = 'fall'; ic.vy = 0; }
        } else if (ic.st === 'fall') {
          ic.vy += CB.TRONG_LUC * dt; ic.y += ic.vy * dt;
          if (isSolid(this.tileAt(Math.floor(ic.x / O), Math.floor((ic.y + 28) / O)), false)) {
            ic.st = 'gone'; ic.t = 4; this.burst(ic.x, ic.y + 24, 10, '#cfeaff', 160); this.ev('ice');
          }
        } else if (ic.st === 'gone') {
          ic.t -= dt;
          if (ic.t <= 0) { ic.st = 'hang'; ic.y = ic.hy; }
        }
        if (ic.st !== 'gone' && !p.dead && rectHit(p, ic.x - 8, ic.y, 16, 28)) this.hurt(ic.x);
      }
      for (const s of this.saws) {
        s.x += s.dir * s.sp * dt; s.rot += dt * 12;
        if (s.x > s.x2) { s.x = s.x2; s.dir = -1; }
        if (s.x < s.x1) { s.x = s.x1; s.dir = 1; }
        if (!p.dead && circleRect(s.x, s.y, s.r - 2, p)) this.hurt(s.x);
      }
      for (const b of this.bells) if (b.sw > 0) b.sw -= dt;
    }

    // ---------------------------------------------------------------
    //  ĐẠN CỦA QUÁI
    // ---------------------------------------------------------------
    updateProjs(dt) {
      const p = this.player;
      for (const pr of this.projs) {
        if (pr.delay > 0) { pr.delay -= dt; continue; } // đá/băng sắp rơi: chỉ hiện bóng cảnh báo
        pr.life -= dt;
        pr.vy += (pr.g || 0) * dt;
        pr.x += pr.vx * dt; pr.y += pr.vy * dt;
        if (pr.spin != null) pr.spin += dt * 14;
        if (!pr.ghost && isSolid(this.tileAt(Math.floor(pr.x / O), Math.floor(pr.y / O)), false)) {
          if (pr.k === 'lan' && pr.bounce > 0) { pr.vx = -pr.vx; pr.bounce--; pr.x += pr.vx * dt * 2; }
          else if (pr.k === 'song') { pr.life = 0; }
          else { pr.life = 0; this.burst(pr.x, pr.y, 5, pr.k === 'lua' ? '#ff8a2a' : '#dddddd', 100); }
        }
        if (pr.life > 0 && !p.dead && circleRect(pr.x, pr.y, pr.r, p)) {
          if (this.hurt(pr.x - pr.vx)) { if (pr.k !== 'lan' && pr.k !== 'song') pr.life = 0; }
        }
      }
      this.projs = this.projs.filter((q) => q.life > 0);
    }

    // ---------------------------------------------------------------
    //  PHI TIÊU CỦA NINJA
    // ---------------------------------------------------------------
    updateStars(dt) {
      for (const s of this.stars) {
        s.life -= dt; s.rot += dt * 20;
        const n = 3;
        for (let k = 0; k < n && s.life > 0; k++) {
          const nx = s.x + (s.vx * dt) / n, ny = s.y + (s.vy * dt) / n;
          const t = this.tileAt(Math.floor(nx / O), Math.floor(ny / O));
          if (isSolid(t, false)) {
            if (s.gold && s.bounces > 0) {
              s.bounces--;
              if (isSolid(this.tileAt(Math.floor(nx / O), Math.floor(s.y / O)), false)) s.vx = -s.vx; else s.vy = -s.vy;
              s.hit = [];
              this.burst(s.x, s.y, 4, '#ffe27a', 80, 0);
              this.ev('clink');
            } else { s.life = 0; this.burst(s.x, s.y, 4, '#cccccc', 80, 0); this.ev('clink'); }
            break;
          }
          s.x = nx; s.y = ny;
          if (this.starHits(s)) break;
        }
      }
      this.stars = this.stars.filter((s) => s.life > 0);
    }
    starHits(s) {
      for (const e of this.enemies) {
        if (!e.alive || e.hidden || s.hit.includes(e)) continue;
        if (s.x > e.x - 6 && s.x < e.x + e.w + 6 && s.y > e.y - 6 && s.y < e.y + e.h + 6) {
          if (e.def.batTu) { s.life = 0; this.ev('clink'); return true; }
          this.damageEnemy(e, 1);
          if (s.gold) { s.hit.push(e); } else { s.life = 0; return true; }
        }
      }
      if (this.boss && NJ.phiTieuTrungTrum(this, this.boss, s)) return true;
      for (const b of this.bells) {
        if (Math.abs(s.x - b.x) < 18 && Math.abs(s.y - b.y) < 20) {
          if (b.rung) continue;
          if (s.gold) this.ringBell(b);
          else if (b.sw <= 0) { b.sw = 0.6; this.pop(b.x, b.y - 24, 'Cần phi tiêu vàng ✨', '#ffe27a'); this.ev('clink'); s.life = 0; return true; }
        }
      }
      return false;
    }
    ringBell(b) {
      b.rung = true; b.sw = 1.2;
      const g = b.gate;
      for (let y = g.y0; y <= g.y1; y++)
        for (let x = g.x0; x <= g.x1; x++)
          if (this.tileAt(x, y) === T.GATE) { this.setTile(x, y, T.EMPTY); if (y % 2 === 0) this.burst(x * O + 16, y * O + 16, 3, '#c08a4a', 150); }
      this.ev('bell');
      this.pop(b.x, b.y - 24, 'Cổng mở!', '#ffe27a');
    }

    // ---------------------------------------------------------------
    //  XU BAY, HIỆU ỨNG
    // ---------------------------------------------------------------
    updateItems(dt) {
      const p = this.player;
      const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
      for (const c of this.coins) {
        if (c.taken) continue;
        if (c.fly) {
          const dx = cx - c.x, dy = cy - c.y, dd = Math.hypot(dx, dy) || 1;
          c.x += (dx / dd) * 420 * dt; c.y += (dy / dd) * 420 * dt;
        } else if (c.drop) {
          c.vy += 900 * dt; c.x += c.vx * dt;
          const ny = c.y + c.vy * dt;
          if (c.vy > 0 && this.standable(Math.floor(c.x / O), Math.floor((ny + 10) / O))) { c.vy = 0; c.vx = 0; c.drop = false; }
          else c.y = ny;
          if (c.y > this.H * O) c.taken = true;
        }
      }
    }
    updateFx(dt) {
      for (const f of this.fx) { f.life -= dt; f.vy += f.g * dt; f.x += f.vx * dt; f.y += f.vy * dt; }
      this.fx = this.fx.filter((f) => f.life > 0);
      for (const q of this.pops) { q.life -= dt; q.y -= 30 * dt; }
      this.pops = this.pops.filter((q) => q.life > 0);
    }
  }

  // ---------------------------------------------------------------
  //  HÀNH VI QUÁI
  // ---------------------------------------------------------------
  const G = CB.TRONG_LUC;
  function gravityMove(g, e, dt) {
    e.vy = Math.min(e.vy + G * dt, 700);
    const hitW = g.moveX(e, e.vx * dt);
    g.moveY(e, e.vy * dt, false);
    return hitW;
  }
  function edgeAhead(g, e) {
    const fx = e.dir > 0 ? e.x + e.w + 2 : e.x - 2;
    return !g.standable(Math.floor(fx / O), Math.floor((e.y + e.h + 2) / O));
  }
  function facePlayer(g, e) { e.dir = g.player.x + 10 < e.x + e.w / 2 ? -1 : 1; }
  const AI = {
    walker(g, e, dt) {
      e.vx = e.dir * e.spd;
      const hit = gravityMove(g, e, dt);
      if (e.onGround && (hit || edgeAhead(g, e))) e.dir = -e.dir;
    },
    slider(g, e, dt) { AI.walker(g, e, dt); },
    hopper(g, e, dt) {
      if (e.onGround) {
        e.vx = 0;
        if (e.t > e.def.chuKy) {
          e.t = 0;
          if (edgeAhead(g, e) || g.wallAt(e, e.dir)) e.dir = -e.dir;
          e.vy = -e.def.nhay; e.vx = e.dir * e.spd * 1.4;
        }
      }
      const hit = gravityMove(g, e, dt);
      if (hit) { e.dir = -e.dir; e.vx = -e.vx; }
    },
    flyer(g, e, dt) {
      const ox = e.x;
      e.x = e.hx + Math.sin(e.t * e.def.toc * NJ.L(CB.TOC_QUAI, g.d)) * e.def.bienDo;
      e.y = e.hy2 + Math.sin(e.t * 2.7) * 10;
      e.dir = e.x >= ox ? 1 : -1;
    },
    swooper(g, e, dt) {
      const p = g.player;
      if (e.st === 'idle') {
        e.y = e.hy2 + Math.sin(e.t * 3) * 4;
        if (Math.abs(p.x - e.x) < e.def.tam && p.y > e.y && p.y - e.y < 6 * O && e.t > 1) {
          e.st = 'swoop'; e.t = 0;
          const dx = p.x + 10 - (e.x + e.w / 2), dy = p.y + 14 - (e.y + e.h / 2), dd = Math.hypot(dx, dy) || 1;
          e.vx = (dx / dd) * e.spd; e.vy = (dy / dd) * e.spd; e.dir = e.vx < 0 ? -1 : 1;
        }
      } else if (e.st === 'swoop') {
        e.x += e.vx * dt; e.y += e.vy * dt;
        if (e.t > 1.1 || isSolid(g.tileAt(Math.floor((e.x + e.w / 2) / O), Math.floor((e.y + e.h) / O)), false)) { e.st = 'back'; e.t = 0; }
      } else {
        const dx = e.hx - e.x, dy = e.hy2 - e.y, dd = Math.hypot(dx, dy);
        if (dd < 4) { e.st = 'idle'; e.t = 0; }
        else { e.x += (dx / dd) * e.spd * 0.5 * dt; e.y += (dy / dd) * e.spd * 0.5 * dt; e.dir = dx < 0 ? -1 : 1; }
      }
    },
    shooter(g, e, dt) {
      facePlayer(g, e);
      e.vx = 0; gravityMove(g, e, dt);
      const p = g.player;
      const dist = Math.abs(p.x - e.x);
      if (dist < e.def.tam && Math.abs(p.y - e.y) < 5 * O && e.t > e.def.chuKy * (1.25 - g.d * 0.4)) {
        e.t = 0; e.shoot = 0.25;
        if (e.def.dan === 'ten') g.projs.push({ k: 'ten', x: e.x + e.w / 2 + e.dir * 14, y: e.y + 12, vx: e.dir * e.def.tocDan, vy: 0, g: 0, r: 6, life: 3 });
        else {
          const t = 0.9, dx = p.x + 10 - (e.x + e.w / 2);
          g.projs.push({ k: 'bong', x: e.x + e.w / 2, y: e.y + 6, vx: dx / t, vy: -420, g: 900, r: 9, life: 3, spin: 0 });
        }
        g.ev('shoot');
      }
      if (e.shoot > 0) e.shoot -= dt;
    },
    lavaJumper(g, e, dt) {
      if (e.st === 'hide') {
        e.hidden = true;
        if (e.t > e.def.chuKy) { e.st = 'jump'; e.vy = -e.def.nhay; e.t = 0; e.hidden = false; }
      } else {
        e.vy += 1400 * dt; e.y += e.vy * dt;
        if (e.vy > 0 && e.y >= e.hy) { e.y = e.hy; e.st = 'hide'; e.t = 0; e.hidden = true; }
      }
    },
    ninja(g, e, dt) {
      const p = g.player;
      const dist = Math.abs(p.x - e.x);
      if (dist < 7 * O) facePlayer(g, e);
      e.vx = e.dir * e.spd * (dist < 7 * O ? 1 : 0.6);
      if (e.onGround && dist < 6 * O && e.t > 1.4 && Math.random() < 0.02) { e.vy = -560; e.t = 0.6; }
      e.cd = (e.cd || 0) - dt;
      if (dist < 8 * O && Math.abs(p.y - e.y) < 3 * O && e.cd <= 0) {
        e.cd = e.def.chuKy * (1.3 - g.d * 0.4);
        g.projs.push({ k: 'pt', x: e.x + e.w / 2, y: e.y + 12, vx: e.dir * e.def.tocDan, vy: 0, g: 0, r: 7, life: 2, spin: 0 });
        g.ev('shoot');
      }
      const hit = gravityMove(g, e, dt);
      if (e.onGround && (hit || edgeAhead(g, e))) { e.dir = -e.dir; e.x += e.dir * 2; }
    },
    ghost(g, e, dt) {
      const p = g.player;
      const dx = p.x + 10 - (e.x + e.w / 2), dy = p.y + 14 - (e.y + e.h / 2), dd = Math.hypot(dx, dy) || 1;
      if (dd < e.def.tam && !p.dead) {
        e.x += (dx / dd) * e.spd * dt; e.y += (dy / dd) * e.spd * dt + Math.sin(e.t * 3) * 0.4;
        e.dir = dx < 0 ? -1 : 1;
      } else {
        e.x += (e.hx - e.x) * dt * 0.5; e.y = e.y + (e.hy2 - e.y) * dt * 0.5 + Math.sin(e.t * 2) * 0.3;
      }
    },
    spider(g, e, dt) {
      const p = g.player;
      if (e.st === 'up') {
        e.y = e.hy;
        if (Math.abs(p.x + 10 - (e.x + e.w / 2)) < 44 && p.y > e.y) { e.st = 'drop'; e.vy = 0; }
      } else if (e.st === 'drop') {
        e.vy = Math.min(e.vy + 1600 * dt, e.spd * 2);
        e.y += e.vy * dt;
        if (isSolid(g.tileAt(Math.floor((e.x + e.w / 2) / O), Math.floor((e.y + e.h) / O)), false) || isTop(g.tileAt(Math.floor((e.x + e.w / 2) / O), Math.floor((e.y + e.h) / O)))) {
          e.y = Math.floor((e.y + e.h) / O) * O - e.h; e.st = 'wait'; e.t = 0;
        }
        if (e.y > e.hy + 9 * O) { e.st = 'wait'; e.t = 0; }
      } else if (e.st === 'wait') {
        if (e.t > 0.8) e.st = 'climb';
      } else {
        e.y -= 90 * dt;
        if (e.y <= e.hy) { e.y = e.hy; e.st = 'up'; e.t = 0; }
      }
    },
  };
  NJ.AI = AI;

  function overlap(a, b) { return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y; }
  function rectHit(a, x, y, w, h) { return a.x < x + w && a.x + a.w > x && a.y < y + h && a.y + a.h > y; }
  function circleRect(cx, cy, r, b) {
    const nx = Math.max(b.x, Math.min(cx, b.x + b.w)), ny = Math.max(b.y, Math.min(cy, b.y + b.h));
    const dx = cx - nx, dy = cy - ny;
    return dx * dx + dy * dy < r * r;
  }
  NJ.overlap = overlap; NJ.circleRect = circleRect; NJ.rectHit = rectHit;
  NJ.Game = Game;
})();
