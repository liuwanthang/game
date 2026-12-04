/* ==========================================================================
   engine.js — LOGIC TRẬN ĐẤU (không dùng canvas/DOM, chạy được bằng node)
   Gồm: máy bay người chơi, vũ khí, drone, kỹ năng, quái, trùm, đạn, vật phẩm,
   va chạm, tính sao. Phần vẽ nằm ở render.js.
   ========================================================================== */
var PD = globalThis.PD;

(function () {
  const TAU = Math.PI * 2;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const d2 = (ax, ay, bx, by) => (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
  const rand = (a, b) => a + Math.random() * (b - a);

  // Danh sách trùm của chế độ Vô Tận (lần lượt)
  const ENDLESS_BOSSES = ['m1', 'b1', 'm2', 'b2', 'm3', 'b3', 'm4', 'b4', 'm5', 'b5'];

  class Game {
    /* o = { mode:'campaign'|'endless', level, hero, H, plane, planeLvl,
             drones:[{id,lvl}], skill, up:{...}, tips:[{t,text}] } */
    constructor(o) {
      const CB = PD.CB;
      this.o = o;
      this.W = CB.W;
      this.H = o.H || 640;
      this.mode = o.mode || 'campaign';
      this.hero = !!o.hero;
      this.t = 0;
      this.events = [];      // sự kiện cho âm thanh/rung: {n:'boom'} ...
      this.over = false;     // đã kết thúc (có this.result)
      this.result = null;
      this.ending = 0;       // đếm ngược khi thắng (máy bay bay lên)
      this.dying = 0;        // đếm ngược khi thua (nổ tung)
      this.scroll = 0;
      this.shake = 0; this.flash = 0;
      this.banner = null;    // {text, t, big}
      this.tips = (o.tips || []).slice();

      if (this.mode === 'campaign') {
        this.lv = PD.buildLevel(o.level, this.hero, this.W, this.H);
        this.D = this.lv.D;
        this.hpS = PD.hpScale(o.level, this.hero);
        this.region = this.lv.info.r;
        this.bossId = this.lv.bossId;
      } else {
        this.lv = null;
        this.D = CB.ENDLESS_D_START;
        this.hpS = 1;
        this.region = 0;
        this.bossId = null;
        this.endless = { nextWave: 2, waves: 0, nextBoss: 150, bossN: 0 };
      }
      this.waveI = 0;
      this.spawnQ = [];       // quái chờ xuất hiện {at, s}
      this.boss = null;
      this.bossDone = !this.bossId;
      this.bossWarn = 0;

      this.enemies = []; this.pb = []; this.eb = []; this.items = [];
      this.fx = []; this.texts = []; this.lasers = [];

      // --- Máy bay người chơi ---
      const P = PD.PLANES.find(p => p.id === o.plane) || PD.PLANES[0];
      const up = o.up || {};
      this.plane = P;
      this.up = up;
      this.dmgMult = 1 + CB.LEVEL_DMG_STEP * ((o.planeLvl || 1) - 1);
      const maxHp = CB.BASE_HEARTS + (P.hp || 0) + (up.giap || 0);
      this.p = {
        x: this.W / 2, y: this.H - 90, hp: maxHp, maxHp,
        bombs: CB.BASE_BOMBS + (up.bom || 0),
        power: Math.min(CB.MAX_POWER, 1 + (up.khoidau || 0)),
        inv: 2, fireT: 0, missT: 0.5, revive: !!P.revive, bank: 0, alive: true,
      };
      // --- Drone ---
      this.drones = (o.drones || []).map((d, i) => ({
        id: d.id, lvl: d.lvl || 1, side: i === 0 ? -1 : 1,
        x: this.W / 2, y: this.H - 80, fireT: 1, beam: 0, cd: 2, ang: i * Math.PI,
      }));
      // --- Kỹ năng đặc biệt ---
      this.skill = o.skill || 'bao';
      this.gauge = 0;
      this.gaugeMax = CB.SKILL_GAUGE * (1 - 0.1 * (up.kynang || 0));
      this.skillT = 0;
      this.magnet = CB.MAGNET_BASE + CB.MAGNET_STEP * (up.namcham || 0);
      this.heartDrop = CB.DROP_HEART * (1 + 0.6 * (up.timmayman || 0));

      this.stats = { kills: 0, spawned: 0, hits: 0, coins: 0, score: 0, maxPower: this.p.power,
                     bossKill: false, skillUses: 0, bombsUsed: 0 };
    }

    /* ---------- tiện ích ---------- */
    ev(n, v) { this.events.push({ n, v }); }
    say(text, dur, big) { this.banner = { text, t: dur || 3, max: dur || 3, big: !!big }; }
    get slow() { return this.skillT > 0 && this.skill === 'dongho' ? 0.35 : 1; }
    get bulletSpeed() { return PD.CB.EB_SPEED + PD.CB.EB_SPEED_PER_D * this.D; }
    get progress() {
      if (!this.lv) return 0;
      const w = this.lv.waves.length;
      const base = Math.min(1, this.waveI / w);
      return this.bossId ? base * 0.75 + (this.bossDone ? 0.25 : 0) : base;
    }

    /* ======================================================================
       VÒNG CẬP NHẬT CHÍNH
       inp = { dx, dy (kéo, đơn vị vùng chơi), kx, ky (-1..1 bàn phím), bomb, skill }
       ====================================================================== */
    update(dt, inp) {
      if (this.over) return;
      inp = inp || {};
      this.t += dt;
      this.scroll += PD.CB.SCROLL_SPEED * dt;
      if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 18);
      if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 2.5);
      if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
      while (this.tips.length && this.tips[0].t <= this.t) this.say(this.tips.shift().text, 4.5);

      this.updatePlayer(dt, inp);
      if (this.mode === 'campaign') this.updateCampaignSpawns(dt); else this.updateEndlessSpawns(dt);
      this.updateSpawnQueue();
      this.updateEnemies(dt);
      if (this.boss) this.updateBoss(dt);
      this.updateBullets(dt);
      this.updateLasers(dt);
      this.collide();
      this.updateItems(dt);
      this.updateFx(dt);
      this.checkEnd(dt);
    }

    /* ---------------- NGƯỜI CHƠI ---------------- */
    updatePlayer(dt, inp) {
      const CB = PD.CB, p = this.p;
      if (!p.alive) return;
      if (p.inv > 0) p.inv -= dt;
      const oldX = p.x;
      if (this.ending > 0) {
        p.y -= 260 * dt; // thắng: bay vút lên
      } else {
        const sp = CB.PLAYER_SPEED * this.plane.speed;
        p.x += (inp.dx || 0) * CB.DRAG_SENS + (inp.kx || 0) * sp * dt;
        p.y += (inp.dy || 0) * CB.DRAG_SENS + (inp.ky || 0) * sp * dt;
        p.x = clamp(p.x, 14, this.W - 14);
        p.y = clamp(p.y, 50, this.H - 24);
      }
      const vx = (p.x - oldX) / Math.max(dt, 0.001);
      p.bank += (clamp(vx / 300, -1, 1) - p.bank) * Math.min(1, dt * 10);

      if (this.ending > 0) return;
      // --- Bom ---
      if (inp.bomb) this.useBomb();
      // --- Kỹ năng ---
      if (inp.skill && this.gauge >= this.gaugeMax && this.skillT <= 0) {
        this.gauge = 0;
        this.skillT = CB.SKILL_TIME;
        this.stats.skillUses++;
        this.ev('skill');
        const S = PD.SKILLS.find(s => s.id === this.skill);
        this.say(S ? S.icon + ' ' + S.name + '!' : '', 1.5);
      }
      if (this.skillT > 0) {
        this.skillT -= dt;
        if (this.skill === 'khienthan') { // khiên xoá đạn chạm vào
          for (const b of this.eb) if (d2(b.x, b.y, p.x, p.y) < 40 * 40) b.dead = true;
        }
      }
      // --- Bắn tự động ---
      const bao = this.skillT > 0 && this.skill === 'bao';
      const pw = bao ? CB.MAX_POWER : p.power;
      let rate = this.plane.rate * (bao ? 2 : 1);
      if (this.plane.weapon === 'laser' && pw >= 3) rate *= 1.25;
      p.fireT -= dt;
      let guard = 0;
      while (p.fireT <= 0 && guard++ < 4) { this.fireWeapon(pw); p.fireT += 1 / rate; }
      if (p.fireT < -0.1) p.fireT = 0;
      // Tên lửa của Rồng Lửa
      if (this.plane.weapon === 'homing') {
        p.missT -= dt * (bao ? 2 : 1);
        if (p.missT <= 0) {
          p.missT = 0.65;
          const n = [1, 2, 2, 3, 4][pw - 1];
          for (let i = 0; i < n; i++) {
            const a = -Math.PI / 2 + (i - (n - 1) / 2) * 0.5;
            this.shot(p.x, p.y, Math.cos(a) * 300, Math.sin(a) * 300, this.plane.dmg * this.dmgMult * 2.4, 5, 'm', { homing: true });
          }
        }
      }
      this.updateDrones(dt);
    }

    shot(x, y, vx, vy, dmg, r, k, extra) {
      const b = { x, y, vx, vy, dmg, r, k, dead: false };
      if (extra) Object.assign(b, extra);
      if (b.pierce) b.hitSet = new Set();
      this.pb.push(b);
    }

    fireWeapon(pw) {
      const P = this.plane, p = this.p, d = P.dmg * this.dmgMult, x = p.x, y = p.y - 16;
      switch (P.weapon) {
        case 'twin': {
          const cfg = [[0], [-6, 6], [-11, 0, 11], [-15, -5, 5, 15], [-20, -10, 0, 10, 20]][pw - 1];
          for (const ox of cfg) this.shot(x + ox, y, ox * 4, -720, d, 4, 'b');
          break;
        }
        case 'spread': {
          const n = [3, 5, 5, 7, 9][pw - 1], spread = 0.32 + 0.09 * pw;
          for (let j = 0; j < n; j++) {
            const a = -spread / 2 + spread * j / (n - 1);
            this.shot(x, y, Math.sin(a) * 640, -Math.cos(a) * 640, d, 4, 'o');
          }
          break;
        }
        case 'laser': {
          const cfg = [[0], [-4, 4], [-4, 4], [-7, 0, 7], [-7, 0, 7]][pw - 1];
          const dd = pw >= 4 ? d * 1.2 : d;
          for (const ox of cfg) this.shot(x + ox, y, 0, -1100, dd, 3, 'l', { pierce: true });
          break;
        }
        case 'homing': {
          const cfg = [[0], [0], [-6, 6], [-6, 6], [-11, 0, 11]][pw - 1];
          for (const ox of cfg) this.shot(x + ox, y, 0, -720, d, 4, 'r');
          break;
        }
        case 'cannon': {
          const cfg = [[0], [-9, 9], [-9, 9], [-14, 0, 14], [-18, -6, 6, 18]][pw - 1];
          const dd = pw >= 3 ? d * 1.25 : d;
          for (const ox of cfg) this.shot(x + ox, y, ox * 3, -520, dd, 8, 'c');
          break;
        }
        case 'phoenix': {
          const cfg = [[0], [-6, 6], [-6, 6], [-11, 0, 11], [-11, 0, 11]][pw - 1];
          for (const ox of cfg) this.shot(x + ox, y, 0, -720, d, 4, 'p');
          const side = pw >= 4 ? [0.35, 0.6] : pw >= 2 ? [0.35] : [];
          for (const a of side) {
            this.shot(x - 10, y + 6, -Math.sin(a) * 620, -Math.cos(a) * 620, d * 0.75, 4, 'f');
            this.shot(x + 10, y + 6, Math.sin(a) * 620, -Math.cos(a) * 620, d * 0.75, 4, 'f');
          }
          break;
        }
      }
    }

    useBomb() {
      const CB = PD.CB, p = this.p;
      if (p.bombs <= 0 || !p.alive) return;
      p.bombs--;
      this.stats.bombsUsed++;
      this.ev('bomb');
      this.flash = 1; this.shake = 8;
      p.inv = Math.max(p.inv, 1.2);
      for (const b of this.eb) { b.dead = true; this.spark(b.x, b.y, '#fff', 1, 60); }
      this.lasers.length = 0;
      for (const e of this.enemies) this.damageEnemy(e, CB.BOMB_DAMAGE * this.hpS);
      if (this.boss && !this.boss.entering) this.damageBoss(this.boss.maxHp * CB.BOMB_BOSS_DAMAGE);
      this.fx.push({ type: 'ring', x: p.x, y: p.y, r: 10, vr: 900, life: 0.6, max: 0.6, c: '#fff59d' });
    }

    /* ---------------- DRONE ---------------- */
    updateDrones(dt) {
      const p = this.p;
      for (const dr of this.drones) {
        const L = dr.lvl, mult = 1 + 0.3 * (L - 1);
        if (dr.id === 'khien') {
          dr.ang += dt * 3.2;
          continue; // vị trí quả cầu tính trong collide()
        }
        const tx = p.x + dr.side * 30, ty = p.y + 12;
        dr.x += (tx - dr.x) * Math.min(1, dt * 9);
        dr.y += (ty - dr.y) * Math.min(1, dt * 9);
        if (dr.id === 'dan') {
          dr.fireT -= dt;
          if (dr.fireT <= 0) { dr.fireT = 1 / (3 + L * 0.8); this.shot(dr.x, dr.y - 8, 0, -680, 0.8 * mult * this.dmgMult, 3, 'd'); }
        } else if (dr.id === 'tenlua') {
          dr.fireT -= dt;
          if (dr.fireT <= 0) {
            dr.fireT = Math.max(0.5, 1.5 - 0.2 * L);
            this.shot(dr.x, dr.y - 6, dr.side * 120, -260, 2.4 * mult * this.dmgMult, 5, 'm', { homing: true });
          }
        } else if (dr.id === 'laser') {
          if (dr.beam > 0) {
            dr.beam -= dt;
            const dps = 14 * (1 + 0.35 * (L - 1)) * this.dmgMult;
            for (const e of this.enemies) if (Math.abs(e.x - dr.x) < 10 + e.r && e.y < dr.y) this.damageEnemy(e, dps * dt, true);
            const B = this.boss;
            if (B && !B.entering && Math.abs(B.x - dr.x) < 10 + B.r && B.y < dr.y) this.damageBoss(dps * dt, true);
          } else {
            dr.cd -= dt;
            if (dr.cd <= 0) { dr.cd = Math.max(2, 4.2 - 0.4 * L); dr.beam = 1.2; this.ev('laser'); }
          }
        }
      }
    }
    shieldOrbs() {
      const out = [];
      for (const dr of this.drones) {
        if (dr.id !== 'khien') continue;
        const n = dr.lvl >= 5 ? 3 : dr.lvl >= 3 ? 2 : 1;
        for (let i = 0; i < n; i++) {
          const a = dr.ang + i * TAU / n;
          out.push({ x: this.p.x + Math.cos(a) * 36, y: this.p.y + Math.sin(a) * 36, lvl: dr.lvl });
        }
      }
      return out;
    }

    /* ---------------- SINH QUÁI: CHIẾN DỊCH ---------------- */
    updateCampaignSpawns(dt) {
      const waves = this.lv.waves;
      if (this.waveI < waves.length) {
        // Hết quái trên màn → kéo đợt sau đến sớm cho đỡ chờ
        if (this.enemies.length === 0 && this.spawnQ.length === 0) {
          const wait = waves[this.waveI].t - this.t;
          if (wait > 1.0) { const sh = wait - 1.0; for (let j = this.waveI; j < waves.length; j++) waves[j].t -= sh; }
        }
        if (this.t >= waves[this.waveI].t) {
          for (const s of waves[this.waveI].spawns) this.spawnQ.push({ at: this.t + s.delay, s });
          this.waveI++;
        }
      } else if (this.bossId && !this.boss && !this.bossDone && this.spawnQ.length === 0 && this.enemies.length === 0) {
        if (this.bossWarn <= 0) { this.bossWarn = 2.6; this.ev('warn'); this.say('⚠️ CẢNH BÁO: ' + PD.BOSSES[this.bossId].name, 2.6, true); }
        this.bossWarn -= dt;
        if (this.bossWarn <= 0) this.spawnBoss(this.bossId);
      }
    }

    /* ---------------- SINH QUÁI: VÔ TẬN ---------------- */
    updateEndlessSpawns(dt) {
      const CB = PD.CB, E = this.endless;
      const min = this.t / 60;
      this.D = Math.min(CB.D_MAX + 0.3, CB.ENDLESS_D_START + CB.ENDLESS_D_PER_MIN * min);
      this.hpS = 1 + 0.32 * min;
      this.region = Math.floor(this.t / 100) % PD.REGIONS.length;
      if (this.boss) return; // đang đánh trùm thì ngừng sinh quái
      if (this.bossWarn > 0) {
        this.bossWarn -= dt;
        if (this.bossWarn <= 0) { this.spawnBoss(ENDLESS_BOSSES[E.bossN % ENDLESS_BOSSES.length]); E.bossN++; }
        return;
      }
      if (this.t >= E.nextBoss) {
        E.nextBoss = this.t + 150;
        this.bossWarn = 2.6; this.ev('warn');
        this.say('⚠️ CẢNH BÁO: TRÙM ĐANG ĐẾN', 2.6, true);
        return;
      }
      if (this.t >= E.nextWave || (this.enemies.length === 0 && this.spawnQ.length === 0 && E.nextWave - this.t > 1)) {
        E.waves++;
        const pool = PD.REGIONS[this.region].pool;
        const force = E.waves % 5 === 2 ? 'tiepte' : null;
        for (const s of PD.genWave(Math.random, pool, this.D, this.W, this.H, force)) this.spawnQ.push({ at: this.t + s.delay, s });
        E.nextWave = this.t + Math.max(2.2, 4.6 - this.D * 1.1);
      }
    }

    updateSpawnQueue() {
      for (let i = this.spawnQ.length - 1; i >= 0; i--) {
        if (this.spawnQ[i].at <= this.t) { this.spawnEnemy(this.spawnQ[i].s); this.spawnQ.splice(i, 1); }
      }
    }

    spawnEnemy(s) {
      const E = PD.ENEMIES[s.type];
      const hpMul = s.type === 'tiepte' ? Math.min(this.hpS, 1.5) : this.hpS;
      const fire = E.fire;
      const e = {
        type: s.type, E, x: s.x, y: s.y, vx: s.vx || 0, vy: s.vy || 0, mv: s.mv || E.mv,
        hp: E.hp * hpMul, maxHp: E.hp * hpMul, r: E.r, t: 0, phase: 0, baseX: s.x,
        yStop: s.yStop || 100, stay: (E.stay || 6) * (0.8 + Math.random() * 0.4), flash: 0,
        fireT: fire ? fire.cd * (this.D < 0.6 ? rand(0.5, 1.0) : rand(0.2, 0.6)) : 0, spiral: 0, spiralA: 0, blinkT: 2.5, fade: 1,
        dead: false, seed: Math.random() * 100,
      };
      this.enemies.push(e);
      this.stats.spawned++;
      return e;
    }

    /* ---------------- QUÁI ---------------- */
    updateEnemies(dt) {
      const CB = PD.CB, sl = this.slow, sdt = dt * sl, p = this.p;
      for (const e of this.enemies) {
        e.t += sdt;
        if (e.flash > 0) e.flash -= dt;
        switch (e.mv) {
          case 'down':
            e.x += e.vx * sdt; e.y += e.vy * sdt;
            if (e.x < 15 || e.x > this.W - 15) e.vx *= -1;
            break;
          case 'sine':
            e.y += e.vy * sdt;
            e.x = e.baseX + Math.sin(e.t * 1.8 + e.seed) * 45;
            break;
          case 'sweep':
            e.x += e.vx * sdt; e.y += e.vy * sdt * (1 + e.t * 0.35);
            break;
          case 'dive':
            if (e.phase === 0) { e.y += e.vy * sdt; if (e.y >= e.yStop) { e.phase = 1; e.t = 0; } }
            else if (e.phase === 1) { if (e.t > 0.8) {
              e.phase = 2; const a = Math.atan2(p.y - e.y, p.x - e.x), sp = (e.E.speed || 100) * (1.6 + 0.5 * this.D);
              e.vx = Math.cos(a) * sp; e.vy = Math.max(60, Math.sin(a) * sp);
              if (e.E.fire && this.D >= e.E.fire.minD) this.enemyFire(e, { p: 'aim', n: 1 });
            } }
            else { e.x += e.vx * sdt; e.y += e.vy * sdt; }
            break;
          case 'stop': case 'blink':
            if (e.phase === 0) { e.y += Math.max(30, e.vy) * sdt; if (e.y >= e.yStop) { e.phase = 1; e.t = 0; e.baseX = e.x; } }
            else if (e.phase === 1) {
              e.x = e.baseX + Math.sin(e.t * 0.9 + e.seed) * 28;
              if (e.mv === 'blink') {
                e.blinkT -= sdt;
                if (e.blinkT < 0.4) e.fade = Math.max(0.15, e.blinkT / 0.4);
                if (e.blinkT <= 0) {
                  e.baseX = 30 + Math.random() * (this.W - 60); e.y = 50 + Math.random() * this.H * 0.3;
                  e.blinkT = 2.6; e.fade = 1; this.spark(e.baseX, e.y, '#80deea', 8, 120);
                }
              }
              if (e.t > e.stay) e.phase = 2;
            } else { e.y += 70 * sdt; }
            break;
          case 'zigzag':
            if (e.phase === 0) { e.vx = (Math.random() < 0.5 ? -1 : 1) * (e.E.speed || 80) * 0.9; e.phase = 1; }
            e.x += e.vx * sdt; e.y += e.vy * 0.55 * sdt;
            if (e.x < 20 || e.x > this.W - 20 || (e.t % 1.4) < sdt) { e.vx *= -1; e.x = clamp(e.x, 20, this.W - 20); }
            break;
          case 'scroll':
            e.y += CB.SCROLL_SPEED * sdt;
            break;
        }
        // --- Bắn ---
        const F = e.E.fire;
        if (F && this.D >= F.minD && this.ending <= 0 && this.p.alive) {
          if (e.spiral > 0) { // đang xả đạn xoắn ốc
            e.spiral -= sdt; e.spiralT = (e.spiralT || 0) - sdt;
            if (e.spiralT <= 0) {
              e.spiralT = 0.16;
              const n = F.n + (this.D > 1.3 ? 1 : 0);
              for (let i = 0; i < n; i++) this.ebullet(e.x, e.y, e.spiralA + i * TAU / n, 0.75, 5);
              e.spiralA += 0.32;
            }
          }
          e.fireT -= sdt;
          if (e.fireT <= 0) {
            e.fireT = F.cd / (CB.FIRE_RATE_BASE + CB.FIRE_RATE_PER_D * this.D) * rand(0.8, 1.2);
            const okY = e.y > 15 && e.y < this.H * 0.66;
            const okDist = d2(e.x, e.y, p.x, p.y) > CB.SAFE_FIRE_DIST * CB.SAFE_FIRE_DIST;
            if (okY && okDist && e.fade > 0.9) this.enemyFire(e, F);
          }
        }
        // --- Ra khỏi màn ---
        if (e.y > this.H + 50 || e.x < -80 || e.x > this.W + 80 || e.y < -120) e.gone = true;
      }
      this.enemies = this.enemies.filter(e => !e.dead && !e.gone);
    }

    // Tạo 1 viên đạn địch theo góc a (radian), hệ số tốc độ m
    ebullet(x, y, a, m, r, kind) {
      const s = this.bulletSpeed * (m || 1);
      this.eb.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: r || 5, k: kind || 0, dead: false });
    }
    aimAt(x, y) { return Math.atan2(this.p.y - y, this.p.x - x); }

    enemyFire(e, F) {
      const D = this.D;
      switch (F.p) {
        case 'aim': {
          const a0 = this.aimAt(e.x, e.y), n = F.n, sp = F.spread || 0.2;
          for (let i = 0; i < n; i++) this.ebullet(e.x, e.y + 6, a0 + (i - (n - 1) / 2) * sp, 1, 5);
          break;
        }
        case 'ring': {
          const n = F.n + Math.round(D * 4), off = Math.random() * TAU;
          for (let i = 0; i < n; i++) this.ebullet(e.x, e.y, off + i * TAU / n, 0.75, 5, 1);
          break;
        }
        case 'fan': {
          const n = F.n + Math.floor(D), sp = F.spread;
          for (let i = 0; i < n; i++) this.ebullet(e.x, e.y + 6, Math.PI / 2 + (i - (n - 1) / 2) * sp / Math.max(1, n - 1) * 1.4, 0.9, 5);
          break;
        }
        case 'rain': {
          const n = F.n + Math.floor(D * 2);
          for (let i = 0; i < n; i++) this.ebullet(e.x + (i - (n - 1) / 2) * 12, e.y + 10, Math.PI / 2 + (Math.random() - 0.5) * 0.3, 0.55 + Math.random() * 0.25, 6, 2);
          break;
        }
        case 'spiral':
          e.spiral = 1.6; e.spiralT = 0; e.spiralA = Math.random() * TAU;
          break;
      }
      this.ev('eshot');
    }

    damageEnemy(e, dmg, silent) {
      if (e.dead) return;
      e.hp -= dmg;
      e.flash = 0.06;
      this.gauge = Math.min(this.gaugeMax, this.gauge + dmg * 0.02);
      if (!silent) this.ev('hit');
      if (e.hp <= 0) this.killEnemy(e);
    }

    killEnemy(e) {
      const CB = PD.CB, E = e.E;
      e.dead = true;
      this.stats.kills++;
      this.stats.score += E.score;
      this.gauge = Math.min(this.gaugeMax, this.gauge + E.gauge);
      this.explode(e.x, e.y, e.r, E.r > 18);
      // Vật phẩm rơi
      if (E.drop === 'P') this.drop('P', e.x, e.y);
      else {
        if (Math.random() < CB.DROP_POWER && this.p.power < CB.MAX_POWER) this.drop('P', e.x, e.y);
        else if (Math.random() < this.heartDrop) this.drop('heart', e.x, e.y);
        else if (Math.random() < CB.DROP_BOMB) this.drop('bomb', e.x, e.y);
      }
      if (E.coin >= 4 || Math.random() < CB.DROP_COIN) this.dropCoins(e.x, e.y, E.coin);
      // Thiên thạch vỡ thành mảnh
      if (E.split) for (let i = 0; i < 3; i++) {
        const c = this.spawnEnemy({ type: E.split, x: e.x, y: e.y, mv: 'down' });
        c.vx = (i - 1) * 70; c.vy = 80 + Math.random() * 30;
      }
      // Mìn nổ thành vòng đạn
      if (E.deathRing && this.D >= E.deathRing.minD && this.p.alive) {
        const n = E.deathRing.n + Math.round(this.D * 2), off = Math.random() * TAU;
        for (let i = 0; i < n; i++) this.ebullet(e.x, e.y, off + i * TAU / n, 0.6, 5, 1);
      }
    }

    /* ---------------- TRÙM ---------------- */
    spawnBoss(id) {
      const B = PD.BOSSES[id];
      const hp = B.hp * this.hpS;
      this.boss = { id, B, x: this.W / 2, y: -90, hp, maxHp: hp, r: B.r, t: 0, phase: 0, pi: 0, pat: null,
                    rest: 1.5, entering: true, flash: 0, mini: id[0] === 'm', baseY: Math.min(150, this.H * 0.2) };
      this.ev('bossIn');
    }

    updateBoss(dt) {
      const B = this.boss, sl = this.slow, sdt = dt * sl;
      B.t += sdt;
      if (B.flash > 0) B.flash -= dt;
      if (B.dying) {
        B.dying -= dt;
        if (Math.random() < 0.5) this.explode(B.x + rand(-B.r, B.r), B.y + rand(-B.r * 0.6, B.r * 0.6), 18, false);
        if (B.dying <= 0) {
          this.explode(B.x, B.y, B.r * 1.6, true);
          this.flash = 0.8; this.shake = 12;
          this.ev('bigboom');
          this.dropCoins(B.x, B.y, B.mini ? 40 : 90);
          this.drop('heart', B.x - 20, B.y); if (!B.mini) this.drop('bomb', B.x + 20, B.y);
          this.boss = null;
          this.bossDone = true;
          this.stats.bossKill = true;
          this.stats.score += B.mini ? 2000 : 5000;
        }
        return;
      }
      if (B.entering) {
        B.y += 70 * dt;
        if (B.y >= B.baseY) { B.entering = false; B.t = 0; }
        return;
      }
      B.x = this.W / 2 + Math.sin(B.t * 0.5) * this.W * 0.24;
      B.y = B.baseY + Math.sin(B.t * 0.9) * 12;
      // Giai đoạn theo máu
      const phases = B.B.phases;
      const ph = Math.min(phases.length - 1, Math.floor((1 - B.hp / B.maxHp) * phases.length));
      if (ph !== B.phase) {
        B.phase = ph; B.pat = null; B.rest = 1.6; B.pi = 0;
        for (const b of this.eb) b.dead = true; // xoá đạn khi đổi giai đoạn (nghỉ một chút)
        this.lasers.length = 0;
        this.ev('phase'); this.shake = 6;
        this.say('Trùm nổi giận!', 1.5);
      }
      if (!this.p.alive || this.ending > 0) return;
      if (B.pat) {
        if (this.runPattern(B, B.pat, sdt)) { B.pat = null; B.rest = Math.max(0.7, 1.5 - 0.35 * this.D); }
      } else {
        B.rest -= sdt;
        if (B.rest <= 0) {
          const list = phases[B.phase];
          B.pat = { name: list[B.pi % list.length], t: 0, k: 0, next: 0, a: Math.random() * TAU };
          B.pi++;
        }
      }
    }

    /* Các chiêu của trùm. Trả về true khi chiêu kết thúc. Số đạn và tốc độ tăng theo D. */
    runPattern(B, P, dt) {
      const D = Math.min(this.D, 2.2), ox = B.x, oy = B.y + B.r * 0.4;
      P.t += dt; P.next -= dt;
      switch (P.name) {
        case 'fan': {
          const reps = 3, n = Math.min(11, 3 + 2 * Math.floor(D * 1.1)), spread = 0.55 + 0.18 * D;
          if (P.next <= 0 && P.k < reps) {
            const a0 = this.aimAt(ox, oy);
            for (let i = 0; i < n; i++) this.ebullet(ox, oy, a0 + (i - (n - 1) / 2) * spread / (n - 1), 1, 5);
            P.k++; P.next = 0.6 / (0.7 + 0.3 * D); this.ev('eshot');
          }
          return P.k >= reps && P.next <= 0;
        }
        case 'ring': {
          const reps = 3, n = Math.round(10 + 6 * D);
          if (P.next <= 0 && P.k < reps) {
            for (let i = 0; i < n; i++) this.ebullet(ox, B.y, P.a + (i + (P.k % 2) * 0.5) * TAU / n, 0.8, 6, 1);
            P.k++; P.next = 0.8; this.ev('eshot');
          }
          return P.k >= reps && P.next <= 0;
        }
        case 'spiral': {
          const arms = 2 + Math.floor(D);
          if (P.next <= 0) {
            for (let i = 0; i < arms; i++) this.ebullet(ox, B.y, P.a + i * TAU / arms, 0.75, 5, 1);
            P.a += 0.27; P.next = 0.14 / (0.7 + 0.3 * D);
          }
          return P.t > 3.2;
        }
        case 'rain': {
          if (P.next <= 0) {
            this.eb.push({ x: 10 + Math.random() * (this.W - 20), y: -6, vx: 0, vy: this.bulletSpeed * (0.6 + Math.random() * 0.2), r: 6, k: 2, dead: false });
            P.next = 0.2 / (0.55 + 0.45 * D);
          }
          return P.t > 3.0;
        }
        case 'wall': {
          const reps = 2 + Math.floor(D);
          if (P.next <= 0 && P.k < reps) {
            const gap = Math.max(62, 100 - 16 * D);
            const gx = 40 + Math.random() * (this.W - 80);
            for (let x = 8; x < this.W; x += 22) {
              if (Math.abs(x - gx) < gap / 2) continue;
              this.eb.push({ x, y: B.y + 20, vx: 0, vy: this.bulletSpeed * 0.6, r: 6, k: 3, dead: false });
            }
            P.k++; P.next = 1.5; this.ev('eshot');
          }
          return P.k >= reps && P.next <= 0;
        }
        case 'laser': {
          if (P.k === 0) {
            const n = D > 1.2 ? 2 : 1;
            const xs = [this.p.x];
            if (n > 1) xs.push(this.p.x > this.W / 2 ? this.p.x - 110 : this.p.x + 110);
            for (const x of xs) this.lasers.push({ x: clamp(x, 15, this.W - 15), w: 30, warn: 1.25, act: 0.8, y0: B.y });
            P.k = 1; this.ev('laserWarn');
          }
          return P.t > 2.3;
        }
        case 'summon': {
          if (P.k === 0) {
            const pool = Object.keys(PD.REGIONS[this.region].pool).filter(k => PD.ENEMIES[k].hp <= 10 && k !== 'tiepte');
            const type = pool[0] || 'ong';
            const n = 3 + Math.floor(D);
            for (let i = 0; i < n; i++) {
              const e = this.spawnEnemy({ type, x: clamp(ox + (i - (n - 1) / 2) * 40, 20, this.W - 20), y: B.y, mv: 'down' });
              e.vy = 70 + 20 * D; e.vx = (i - (n - 1) / 2) * 15;
            }
            P.k = 1;
          }
          return P.t > 1.2;
        }
        case 'burst': {
          const n = Math.round(6 + 3 * D);
          if (P.next <= 0 && P.k < n) {
            this.ebullet(ox, oy, this.aimAt(ox, oy), 1.15, 5);
            P.k++; P.next = 0.1; if (P.k % 2) this.ev('eshot');
          }
          return P.k >= n && P.t > 1.2;
        }
      }
      return true;
    }

    damageBoss(dmg, silent) {
      const B = this.boss;
      if (!B || B.entering || B.dying) return;
      B.hp -= dmg;
      B.flash = 0.05;
      this.gauge = Math.min(this.gaugeMax, this.gauge + dmg * 0.012);
      if (!silent) this.ev('hit');
      if (B.hp <= 0) {
        B.hp = 0; B.dying = 2.0;
        for (const b of this.eb) b.dead = true;
        this.lasers.length = 0;
        this.ev('bossDie');
      }
    }

    /* ---------------- ĐẠN ---------------- */
    updateBullets(dt) {
      const W = this.W, H = this.H, sl = this.slow;
      for (const b of this.pb) {
        if (b.homing) {
          const tgt = this.nearestTarget(b.x, b.y);
          const sp = 430;
          if (tgt) {
            const want = Math.atan2(tgt.y - b.y, tgt.x - b.x), cur = Math.atan2(b.vy, b.vx);
            let da = want - cur; while (da > Math.PI) da -= TAU; while (da < -Math.PI) da += TAU;
            const na = cur + clamp(da, -6 * dt, 6 * dt);
            b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp;
          } else { b.vy -= 400 * dt; }
          b.life = (b.life || 0) + dt;
          if (b.life > 3) b.dead = true;
        }
        b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.y < -20 || b.y > H + 20 || b.x < -20 || b.x > W + 20) b.dead = true;
      }
      for (const b of this.eb) {
        b.x += b.vx * dt * sl; b.y += b.vy * dt * sl;
        if (b.y < -30 || b.y > H + 20 || b.x < -20 || b.x > W + 20) b.dead = true;
      }
      this.pb = this.pb.filter(b => !b.dead);
      this.eb = this.eb.filter(b => !b.dead);
    }
    nearestTarget(x, y) {
      let best = null, bd = 1e12;
      for (const e of this.enemies) { if (e.y < -10) continue; const d = d2(x, y, e.x, e.y); if (d < bd) { bd = d; best = e; } }
      if (this.boss && !this.boss.entering && !this.boss.dying) { const d = d2(x, y, this.boss.x, this.boss.y) * 0.8; if (d < bd) best = this.boss; }
      return best;
    }

    updateLasers(dt) {
      const sl = this.slow;
      for (const L of this.lasers) {
        if (L.warn > 0) { L.warn -= dt * sl; if (L.warn <= 0) this.ev('laser'); }
        else L.act -= dt * sl;
        if (this.boss) L.y0 = this.boss.y;
      }
      this.lasers = this.lasers.filter(L => L.warn > 0 || L.act > 0);
    }

    /* ---------------- VA CHẠM ---------------- */
    collide() {
      const CB = PD.CB, p = this.p;
      // Đạn người chơi → quái / trùm
      for (const b of this.pb) {
        if (b.dead) continue;
        for (const e of this.enemies) {
          if (e.dead || e.y < -15) continue;
          const rr = e.r + b.r;
          if (d2(b.x, b.y, e.x, e.y) < rr * rr) {
            if (b.pierce) { if (b.hitSet.has(e)) continue; b.hitSet.add(e); }
            this.damageEnemy(e, b.dmg);
            if (!b.pierce) { b.dead = true; this.spark(b.x, b.y, '#ffe082', 2, 80); break; }
          }
        }
        const B = this.boss;
        if (!b.dead && B && !B.entering && !B.dying) {
          const rr = B.r * 0.85 + b.r;
          if (d2(b.x, b.y, B.x, B.y) < rr * rr) {
            if (b.pierce) { if (!b.hitSet.has(B)) { b.hitSet.add(B); this.damageBoss(b.dmg * 1.6); } }
            else { this.damageBoss(b.dmg); b.dead = true; this.spark(b.x, b.y, '#ffe082', 2, 80); }
          }
        }
      }
      // Quả cầu Drone Khiên
      const orbs = this.shieldOrbs();
      for (const o of orbs) {
        for (const b of this.eb) if (!b.dead && d2(b.x, b.y, o.x, o.y) < (10 + b.r) * (10 + b.r)) { b.dead = true; this.spark(b.x, b.y, '#80cbc4', 3, 80); }
        for (const e of this.enemies) if (!e.dead && d2(e.x, e.y, o.x, o.y) < (10 + e.r) * (10 + e.r)) this.damageEnemy(e, 0.25 * o.lvl * this.dmgMult, true);
      }
      if (!p.alive || this.ending > 0) return;
      const shielded = p.inv > 0 || (this.skillT > 0 && this.skill === 'khienthan');
      // Đạn địch → người chơi
      for (const b of this.eb) {
        if (b.dead) continue;
        const rr = b.r * 0.8 + CB.HITBOX;
        const dd = d2(b.x, b.y, p.x, p.y);
        if (dd < rr * rr) { if (!shielded) { b.dead = true; this.hurt(); return; } }
        else if (dd < 26 * 26 && !b.grazed) { b.grazed = true; this.stats.score += 5; } // sượt qua: +điểm
      }
      // Thân quái → người chơi
      for (const e of this.enemies) {
        const rr = e.r * 0.7 + CB.HITBOX;
        if (!e.dead && e.y > 0 && d2(e.x, e.y, p.x, p.y) < rr * rr) {
          this.damageEnemy(e, 30 * this.hpS, true);
          if (!shielded) { this.hurt(); return; }
        }
      }
      const B = this.boss;
      if (B && !B.entering && !B.dying && d2(B.x, B.y, p.x, p.y) < (B.r * 0.65) * (B.r * 0.65) && !shielded) { this.hurt(); return; }
      // Tia laser của trùm
      for (const L of this.lasers) {
        if (L.warn <= 0 && L.act > 0 && Math.abs(p.x - L.x) < L.w / 2 && p.y > L.y0 && !shielded) { this.hurt(); return; }
      }
    }

    hurt() {
      const CB = PD.CB, p = this.p;
      p.hp--;
      this.stats.hits++;
      p.inv = CB.INVUL_TIME;
      this.shake = 9;
      this.ev('hurt');
      for (const b of this.eb) if (d2(b.x, b.y, p.x, p.y) < CB.HIT_CLEAR_RADIUS * CB.HIT_CLEAR_RADIUS) b.dead = true;
      this.spark(p.x, p.y, '#ff8a80', 14, 200);
      if (p.hp <= 0) {
        if (p.revive) { // Phượng Hoàng hồi sinh
          p.revive = false; p.hp = 2; p.inv = 3;
          for (const b of this.eb) b.dead = true;
          this.lasers.length = 0;
          this.flash = 1; this.ev('revive');
          this.say('🔥 Phượng Hoàng tái sinh!', 2);
          this.fx.push({ type: 'ring', x: p.x, y: p.y, r: 10, vr: 600, life: 0.7, max: 0.7, c: '#ffab40' });
          return;
        }
        p.alive = false;
        this.dying = 1.8;
        this.explode(p.x, p.y, 30, true);
        this.ev('die');
      }
    }

    /* ---------------- VẬT PHẨM ---------------- */
    drop(k, x, y) {
      this.items.push({ k, x, y, vx: rand(-40, 40), vy: -90, v: 1, t: 0 });
    }
    dropCoins(x, y, value) {
      // Chia thành vài đồng xu (xu to = 5)
      let v = Math.max(1, Math.round(value * PD.CB.COIN_MULT));
      let guard = 0;
      while (v > 0 && guard++ < 40) {
        const c = v >= 10 ? 5 : 1; v -= c;
        this.items.push({ k: 'coin', x: x + rand(-8, 8), y: y + rand(-8, 8), vx: rand(-80, 80), vy: rand(-150, -60), v: c, t: 0 });
      }
    }
    updateItems(dt) {
      const p = this.p, m2 = this.magnet * this.magnet;
      for (const it of this.items) {
        it.t += dt;
        const vac = this.ending > 0 || this.boss === null && this.bossDone && this.mode === 'campaign' && this.waveI >= (this.lv ? this.lv.waves.length : 0) && this.enemies.length === 0;
        if (p.alive && (vac || d2(it.x, it.y, p.x, p.y) < m2) && it.t > 0.25) {
          const a = Math.atan2(p.y - it.y, p.x - it.x);
          it.x += Math.cos(a) * 480 * dt; it.y += Math.sin(a) * 480 * dt;
        } else {
          it.vx *= 1 - dt * 2; it.vy = Math.min(70, it.vy + 220 * dt);
          it.x += it.vx * dt; it.y += it.vy * dt;
          it.x = clamp(it.x, 8, this.W - 8);
        }
        if (p.alive && d2(it.x, it.y, p.x, p.y) < 24 * 24) { this.pickup(it); it.dead = true; }
        if (it.y > this.H + 20) it.dead = true;
      }
      this.items = this.items.filter(i => !i.dead);
    }
    pickup(it) {
      const CB = PD.CB, p = this.p;
      switch (it.k) {
        case 'coin': this.stats.coins += it.v; this.ev('coin'); break;
        case 'P':
          if (p.power < CB.MAX_POWER) { p.power++; this.text(p.x, p.y - 30, 'SỨC MẠNH ' + p.power, '#ffeb3b'); }
          else { this.stats.coins += 5; this.stats.score += 500; this.text(p.x, p.y - 30, '+500', '#ffeb3b'); }
          this.stats.maxPower = Math.max(this.stats.maxPower, p.power);
          this.ev('power');
          break;
        case 'heart':
          if (p.hp < p.maxHp) { p.hp++; this.text(p.x, p.y - 30, '+1 ❤', '#ff8a80'); }
          else { this.stats.coins += 10; this.text(p.x, p.y - 30, '+10 xu', '#ffd54f'); }
          this.ev('heal');
          break;
        case 'bomb':
          p.bombs = Math.min(6, p.bombs + 1); this.text(p.x, p.y - 30, '+1 💣', '#fff'); this.ev('power');
          break;
      }
    }

    /* ---------------- HIỆU ỨNG (chỉ để vẽ) ---------------- */
    spark(x, y, c, n, sp) {
      if (this.fx.length > 450) return;
      for (let i = 0; i < n; i++) {
        const a = Math.random() * TAU, s = Math.random() * sp;
        this.fx.push({ type: 'spark', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.2, 0.45), max: 0.45, c, size: rand(1.5, 3) });
      }
    }
    explode(x, y, r, big) {
      this.spark(x, y, '#ffcc80', big ? 26 : 10, big ? 260 : 160);
      this.spark(x, y, '#ff7043', big ? 14 : 6, big ? 180 : 110);
      if (this.fx.length < 450) {
        this.fx.push({ type: 'boom', x, y, r: r * 0.5, vr: r * 4, life: big ? 0.5 : 0.32, max: big ? 0.5 : 0.32, c: '#fff3e0' });
      }
      if (big) this.shake = Math.max(this.shake, 5);
      this.ev(big ? 'bigboom' : 'boom');
    }
    text(x, y, s, c) { this.texts.push({ x, y, s, c, life: 1, max: 1 }); }
    updateFx(dt) {
      for (const f of this.fx) {
        f.life -= dt;
        if (f.type === 'spark') { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 1 - dt * 3; f.vy *= 1 - dt * 3; }
        else f.r += f.vr * dt;
      }
      this.fx = this.fx.filter(f => f.life > 0);
      for (const t of this.texts) { t.life -= dt; t.y -= 30 * dt; }
      this.texts = this.texts.filter(t => t.life > 0);
    }

    /* ---------------- KẾT THÚC MÀN ---------------- */
    checkEnd(dt) {
      if (this.dying > 0) {
        this.dying -= dt;
        if (this.dying <= 0) this.finish(false);
        return;
      }
      if (this.ending > 0) {
        this.ending -= dt;
        if (this.ending <= 0) this.finish(true);
        return;
      }
      if (this.mode !== 'campaign') return;
      const done = this.waveI >= this.lv.waves.length && this.spawnQ.length === 0 && this.enemies.length === 0 && this.bossDone && !this.boss;
      if (done) {
        this.doneT = (this.doneT || 0) + dt;
        if (this.doneT > 1.6) { // chờ hút hết xu rồi bay lên
          this.ending = 1.8;
          this.eb.length = 0;
          this.ev('win');
          this.say('HOÀN THÀNH!', 2, true);
        }
      }
    }

    finish(win) {
      const CB = PD.CB, s = this.stats;
      this.over = true;
      let stars = 0;
      if (win) {
        stars = 1;
        if (s.spawned === 0 || s.kills / s.spawned >= CB.STAR2_KILL_RATIO) stars++;
        if (s.hits <= CB.STAR3_MAX_HITS) stars++;
      }
      this.result = {
        win, stars, mode: this.mode, level: this.o.level, hero: this.hero,
        kills: s.kills, spawned: s.spawned, hits: s.hits, coins: s.coins, score: s.score,
        time: this.t, bossKill: s.bossKill, maxPower: s.maxPower, skillUses: s.skillUses,
        killRatio: s.spawned ? s.kills / s.spawned : 1,
      };
      this.ev(win ? 'victory' : 'gameover');
    }
  }

  PD.Game = Game;
})();
