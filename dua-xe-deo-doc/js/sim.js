/* =========================================================================
 * ĐUA XE ĐÈO DỐC — LOGIC ĐUA (vật lý xe, AI, luật đua, thưởng)
 * Không dùng DOM/canvas → chạy được bằng Node để mô phỏng & kiểm thử.
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});
  const CB = DX.CB;
  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const wrapAng = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };
  DX.clamp = clamp; DX.lerp = lerp; DX.wrapAng = wrapAng;

  /* ---------------------------------------------------------------------
   * 1. CHỈ SỐ XE
   * ------------------------------------------------------------------- */
  // Chỉ số thực của xe người chơi sau nâng cấp. up = {dc, hs, lop, nitro, than}
  DX.carStats = function (def, up) {
    up = up || {};
    const B = DX.PART_BONUS;
    const l = (k) => up[k] || 0;
    return {
      top: def.top * (1 + B.dc * l('dc')),
      acc: def.acc * (1 + B.hs * l('hs')),
      grip: def.grip * (1 + B.lop * l('lop')),
      steer: def.steer * CB.STEER_MULT * (1 + B.lopSteer * l('lop')),
      nitroCap: def.nitro * (1 + B.nitro * l('nitro')),
      nitroFill: 1 + B.nitroFill * l('nitro'),
      off: Math.min(0.92, def.off * (1 + B.than * l('than'))),
      mass: def.mass * (1 + B.than * l('than')),
      wallKeep: Math.min(0.92, CB.WALL_KEEP + 0.025 * l('than')),
    };
  };

  // Chỉ số xe AI theo hiệu năng perf (1.0 = Cúc Đỏ chưa nâng cấp)
  DX.aiStats = function (p) {
    const R = DX.CARS[0];
    return {
      top: R.top * p,
      acc: R.acc * Math.pow(p, 1.35),
      grip: R.grip * (0.85 + 0.15 * p),
      steer: R.steer * CB.STEER_MULT * (0.9 + 0.1 * p),
      nitroCap: R.nitro + 0.8 * Math.max(0, p - 1),
      nitroFill: 1,
      off: R.off,
      mass: R.mass + 0.1 * Math.max(0, p - 1),
      wallKeep: CB.WALL_KEEP,
    };
  };

  // "Chỉ số sức mạnh" hiển thị cho người chơi (100 = xe khởi đầu)
  DX.powerIndex = function (s) {
    const R = DX.CARS[0];
    return Math.round(100 * (0.55 * s.top / R.top + 0.25 * s.acc / R.acc + 0.12 * s.grip / R.grip + 0.08 * s.steer / (R.steer * CB.STEER_MULT)));
  };

  // Thông số đối thủ AI của chặng i
  DX.stageAI = function (i) {
    const E = CB.EASY_STAGES;
    if (i < E) {
      const t = E > 1 ? i / (E - 1) : 0;
      return { perf: lerp(CB.AI_PERF_EASY[0], CB.AI_PERF_EASY[1], t), skill: CB.AI_SKILL_EASY,
        nitroP: CB.AI_NITRO[0], mistake: CB.AI_MISTAKE[0] };
    }
    const t = (i - E) / (29 - E);
    const tt = Math.pow(t, CB.AI_PERF_CURVE);
    return {
      perf: lerp(CB.AI_PERF_HARD[0], CB.AI_PERF_HARD[1], tt),
      skill: lerp(CB.AI_SKILL_HARD[0], CB.AI_SKILL_HARD[1], t),
      nitroP: lerp(CB.AI_NITRO[0], CB.AI_NITRO[1], i / 29),
      mistake: lerp(CB.AI_MISTAKE[0], CB.AI_MISTAKE[1], i / 29),
    };
  };

  /* ---------------------------------------------------------------------
   * 2. KINH TẾ
   * ------------------------------------------------------------------- */
  DX.stageReward = (i) => Math.round(CB.REWARD_BASE * Math.pow(CB.REWARD_GROWTH, i) / 10) * 10;
  DX.upgradeCost = function (carIndex, partIndex, level) {
    const P = DX.PARTS[partIndex];
    return Math.round(P.cost * Math.pow(CB.UP_GROWTH, level) * (1 + CB.UP_TIER * carIndex) / 10) * 10;
  };

  /* Tốc độ vào cua an toàn với bán kính R (xe có tốc độ bẻ lái steer) */
  function cornerSpeed(R, steer) {
    const k = R * steer;
    return k / (1 + 0.4 * k / 700);
  }
  DX.cornerSpeed = cornerSpeed;

  /* ---------------------------------------------------------------------
   * 3. CUỘC ĐUA
   * opts: { stage, mode: 'race'|'tt', player: {def, stats, color, name},
   *         diff: 'de'|'thuong'|'kho', bot: false (true = máy lái thay người chơi, dùng khi kiểm thử) }
   * ------------------------------------------------------------------- */
  function Race(opts) {
    const T = (this.track = DX.buildTrack(opts.stage));
    this.opts = opts;
    this.mode = opts.mode || 'race';
    this.laps = T.laps;
    this.time = 0;
    this.state = 'countdown';
    this.countdown = 3.0;
    this.events = []; // sự kiện cho âm thanh/hiệu ứng: {type, car}
    this.coinsTaken = new Set();
    this.r = DX.rng(T.seed * 3 + (opts.seedAdd || 0));
    const diff = CB.DIFF[opts.diff || 'thuong'];
    this.diff = diff;
    const ai = (this.ai = DX.stageAI(opts.stage));
    this.cars = [];

    const nAI = this.mode === 'race' ? 7 : 0;
    const playerSlot = this.mode === 'race' ? (opts.stage < CB.EASY_STAGES ? 3 : 4) : 0;
    const names = DX.AI_NAMES.slice();
    // xáo tên theo chặng
    for (let k = names.length - 1; k > 0; k--) { const j = Math.floor(this.r() * (k + 1)); [names[k], names[j]] = [names[j], names[k]]; }
    let aiN = 0;
    for (let slot = 0; slot < nAI + 1; slot++) {
      let car;
      if (slot === playerSlot) {
        car = this.makeCar({ isPlayer: true, name: opts.player.name || 'Bạn', def: opts.player.def, stats: opts.player.stats, color: opts.player.color });
        if (opts.bot) car.ai = this.makeAI(1.0, 0.03, 0.95, opts.botLane || 0);
      } else {
        // AI xếp trên lưới: xe đầu mạnh hơn, xe cuối yếu hơn
        const rank = aiN / Math.max(1, nAI - 1);
        const p = ai.perf * diff.ai * (1 + CB.AI_SPREAD * (0.5 - rank));
        const shapeI = clamp(Math.round((p - 0.75) * 7 + (this.r() - 0.5) * 2), 0, 7);
        car = this.makeCar({ isPlayer: false, name: names[aiN], def: DX.CARS[shapeI], stats: DX.aiStats(p),
          color: DX.PAINTS[Math.floor(this.r() * DX.PAINTS.length)] });
        car.ai = this.makeAI(ai.skill * (1 - 0.03 * rank), ai.mistake * (0.7 + 0.6 * rank), ai.nitroP);
        car.perf = p;
        aiN++;
      }
      this.placeOnGrid(car, slot);
      this.cars.push(car);
    }
    this.player = this.cars.find((c) => c.isPlayer);
  }
  DX.Race = Race;

  Race.prototype.makeCar = function (o) {
    return {
      isPlayer: o.isPlayer, name: o.name, def: o.def, stats: o.stats, color: o.color,
      x: 0, y: 0, h: 0, vx: 0, vy: 0, spinV: 0,
      idx: 0, lapCount: -1, prog: 0, finished: false, finishTime: 0, place: 0,
      nitro: o.stats.nitroCap * CB.NITRO_START, nitroOn: false, drift: false, sliding: 0,
      wallHits: 0, wallCool: 0, coins: 0, stuckT: 0, wrongT: 0, wrong: false,
      offroad: false, surface: null, hzCool: 0, rubber: 1, lapTimes: [], lapStart: 0,
      speed: 0, steerVis: 0, boostT: 0,
    };
  };

  Race.prototype.makeAI = function (skill, mistake, nitroP, lane) {
    const w = this.track.width;
    return { skill, mistake, nitroP, lane: lane != null ? lane : (this.r() - 0.5) * w * 0.5,
      avoid: 0, wobble: 0, wobbleDir: 0, useNitro: false, straightRoll: -1 };
  };

  Race.prototype.placeOnGrid = function (car, slot) {
    const T = this.track;
    const row = Math.floor(slot / 2), col = slot % 2;
    const idx = (T.N - 5 - row * 6) % T.N;
    const q = T.pts[idx];
    const off = (col ? -1 : 1) * T.width * 0.38 - (col ? 0 : 0);
    // so le hàng (xe cột 2 lùi thêm nửa hàng)
    const back = col ? 25 : 0;
    car.x = q.x + q.nx * off - q.tx * back;
    car.y = q.y + q.ny * off - q.ty * back;
    car.h = Math.atan2(q.ty, q.tx);
    car.idx = DX.nearest(T, car.x, car.y, idx).idx;
    car.lapCount = car.idx > T.N / 2 ? -1 : 0;
    car.prog = car.lapCount * T.N + car.idx;
  };

  /* Một bước mô phỏng (dt cố định 1/60 s). input = điều khiển của người chơi:
   * {steer -1..1, throttle 0..1, brake 0..1, drift bool, nitro bool} */
  Race.prototype.step = function (dt, input) {
    this.events.length = 0;
    if (this.state === 'countdown') {
      const before = Math.ceil(this.countdown);
      this.countdown -= dt;
      if (Math.ceil(this.countdown) !== before && this.countdown > 0) this.events.push({ type: 'beep' });
      if (this.countdown <= 0) { this.state = 'race'; this.events.push({ type: 'go' }); }
      return;
    }
    if (this.state === 'done') {
      // đã xong: xe vẫn chạy tiếp cho đẹp mắt nhưng không tính hạng nữa
      for (const c of this.cars) {
        const inp = c.ai ? this.aiControl(c, dt) : { steer: 0, throttle: 0, brake: 0.5 };
        if (c.ai && c.finished) inp.throttle *= 0.4;
        inp.nitro = false;
        this.physics(c, inp, dt);
      }
      this.collideCars();
      this.events.length = 0;
      return;
    }
    this.time += dt;
    const T = this.track;
    const player = this.player;

    // Ép nhẹ (rubber band) để cuộc đua luôn sát nút
    if (this.mode === 'race' && this.diff.rubber > 0) {
      for (const c of this.cars) {
        if (c.isPlayer) continue;
        const gap = (c.prog - player.prog) * T.SP;
        let m = 1;
        if (gap < -500) m = 1 + CB.RUBBER_BEHIND * this.diff.rubber * clamp((-gap - 500) / 1500, 0, 1);
        else if (gap > 500) m = 1 - CB.RUBBER_AHEAD * this.diff.rubber * clamp((gap - 500) / 1500, 0, 1);
        c.rubber = m;
      }
    }

    for (const c of this.cars) {
      let inp;
      if (c.ai) {
        inp = this.aiControl(c, dt);
        if (c.finished) { inp.throttle *= 0.4; inp.nitro = false; } // về đích rồi thì chạy chậm lại
      } else if (c.finished) inp = { steer: 0, throttle: 0, brake: 0.4, drift: false, nitro: false };
      else inp = input || { steer: 0, throttle: 0, brake: 0 };
      this.physics(c, inp, dt);
    }
    this.collideCars();
    for (const c of this.cars) this.progress(c);

    // Xếp hạng
    const order = this.cars.slice().sort((a, b) => {
      if (a.finished && b.finished) return a.finishTime - b.finishTime;
      if (a.finished) return -1;
      if (b.finished) return 1;
      return b.prog - a.prog;
    });
    order.forEach((c, k) => (c.place = k + 1));
    this.order = order;

    // Kết thúc khi người chơi về đích
    if (player.finished) this.finish();
    if (this.time > 60 * 15) this.finish(); // phòng kẹt vô hạn
  };

  /* Vật lý một xe */
  Race.prototype.physics = function (c, inp, dt) {
    const T = this.track;
    const st = c.stats;
    const q0 = DX.nearest(T, c.x, c.y, c.idx);
    c.idx = q0.idx;
    const w = T.width;
    const ad = Math.abs(q0.d);
    let grip = st.grip * T.grip;
    let topM = c.rubber;
    c.offroad = ad > w;
    if (c.offroad) { grip *= CB.OFFROAD_GRIP; topM *= st.off; }

    // Vật thể trên đường: tăng tốc, xu, dầu/cát/băng/nước
    c.surface = null;
    if (c.hzCool > 0) c.hzCool -= dt;
    const objs = T.objects;
    for (let k = 0; k < objs.length; k++) {
      const o = objs[k];
      let di = Math.abs(o.idx - c.idx); di = Math.min(di, T.N - di);
      if (di > 8) continue;
      const dx = c.x - o.x, dy = c.y - o.y;
      const rr = o.r + 12;
      if (dx * dx + dy * dy > rr * rr) continue;
      if (o.type === 'coin') {
        if (c.isPlayer && !this.coinsTaken.has(k)) { this.coinsTaken.add(k); c.coins++; this.events.push({ type: 'coin', car: c }); }
      } else if (o.type === 'boost') {
        if (c.boostT <= 0) { c.boostT = 0.6; this.events.push({ type: 'boost', car: c }); }
      } else {
        const H = CB.HAZARD[o.type];
        c.surface = o.type;
        grip *= H.grip; topM *= H.top;
        if (H.spin && c.hzCool <= 0 && c.speed > 120) {
          c.spinV += H.spin * (this.r() < 0.5 ? -1 : 1) * (c.ai ? 0.6 : 1);
          c.hzCool = 1.0;
          this.events.push({ type: 'slip', car: c });
        }
      }
    }

    // Nitro
    c.nitroOn = !!(inp.nitro && c.nitro > 0.02 && inp.throttle > 0);
    if (c.nitroOn) c.nitro = Math.max(0, c.nitro - dt);
    let top = st.top * topM * (c.nitroOn ? 1 + CB.NITRO_TOP : 1);
    let acc = st.acc * (c.nitroOn ? 1 + CB.NITRO_ACC : 1);

    const fx = Math.cos(c.h), fy = Math.sin(c.h);
    const rx = -fy, ry = fx;
    let vf = c.vx * fx + c.vy * fy;
    let vr = c.vx * rx + c.vy * ry;

    // Mũi tên tăng tốc
    if (c.boostT > 0) {
      if (c.boostT === 0.6) vf = Math.min(vf + CB.BOOST_PAD, st.top * 1.35);
      c.boostT -= dt;
      top = Math.max(top, st.top * 1.3);
    }

    // Ga / phanh / lùi
    const thr = inp.throttle || 0, brk = inp.brake || 0;
    c.braking = brk > 0 && vf > 20;
    if (thr > 0 && vf < top) vf = Math.min(top, vf + acc * thr * (1 - 0.72 * Math.max(0, vf) / top) * dt);
    if (vf > top) vf -= (vf - top) * 1.6 * dt; // quá tốc độ (hết nitro, vào cát…) thì chậm dần
    if (brk > 0) {
      if (vf > 0) vf = Math.max(0, vf - CB.BRAKE * brk * dt);
      else vf = Math.max(-st.top * CB.REVERSE_MAX, vf - st.acc * 0.6 * brk * dt);
    }
    vf -= vf * CB.DRAG * dt * (thr > 0 ? 0.3 : 1);

    // Drift: giảm độ bám, bẻ lái gắt hơn, nạp nitro
    c.drift = !!(inp.drift && Math.abs(vf) > 140);
    if (c.drift) {
      grip *= CB.DRIFT_GRIP;
      vf -= vf * CB.DRIFT_DECEL * dt;
      c.nitro += CB.DRIFT_NITRO * st.nitroFill * dt * (0.4 + 0.6 * Math.abs(inp.steer || 0));
    }
    // bám ngang: vận tốc ngang tắt dần
    vr *= Math.exp(-grip * dt);
    c.sliding = Math.abs(vr);
    if (c.sliding > 90 && !c.offroad) c.nitro += CB.SLIDE_NITRO * st.nitroFill * dt;
    if (c.nitro > st.nitroCap) c.nitro = st.nitroCap;

    // Bẻ lái
    const steer = clamp(inp.steer || 0, -1, 1);
    c.steerVis += (steer - c.steerVis) * Math.min(1, dt * 12);
    const sp = Math.abs(vf);
    const turn = st.steer * steer * clamp(sp / 110, 0, 1) * (1 - 0.4 * clamp(sp / 700, 0, 1)) *
      (c.drift ? CB.DRIFT_STEER : 1) * (vf >= 0 ? 1 : -1);
    c.h += (turn + c.spinV) * dt;
    c.spinV *= Math.exp(-3 * dt);

    // ghép lại vận tốc theo hướng cũ (tạo cảm giác trượt khi cua)
    c.vx = fx * vf + rx * vr;
    c.vy = fy * vf + ry * vr;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.speed = Math.hypot(c.vx, c.vy);

    // Rào chắn
    if (c.wallCool > 0) c.wallCool -= dt;
    const q = DX.nearest(T, c.x, c.y, c.idx);
    const lim = w + CB.WALL_MARGIN - 10; // trừ nửa bề ngang xe để thân xe không lấn lên rào
    if (Math.abs(q.d) > lim) {
      const p = T.pts[q.idx];
      const s = q.d > 0 ? 1 : -1;
      const nx = p.nx * s, ny = p.ny * s;
      const over = Math.abs(q.d) - lim;
      c.x -= nx * over; c.y -= ny * over;
      const vn = c.vx * nx + c.vy * ny;
      if (vn > 0) {
        c.vx -= nx * vn * 1.3; c.vy -= ny * vn * 1.3;
        if (vn > 70) {
          const keep = st.wallKeep + (1 - st.wallKeep) * clamp(1 - vn / 400, 0, 1) * 0.6;
          c.vx *= keep; c.vy *= keep;
          if (c.wallCool <= 0 && !c.finished) { c.wallHits++; c.wallCool = 0.8; this.events.push({ type: 'wall', car: c, power: vn }); }
        }
      }
    }

    // Kẹt / đi ngược chiều
    const p = T.pts[c.idx];
    const along = c.vx * p.tx + c.vy * p.ty;
    if (along < -40) c.wrongT += dt; else c.wrongT = Math.max(0, c.wrongT - dt * 2);
    c.wrong = c.wrongT > 1.2;
    if ((c.speed < 25 && (thr > 0 || c.ai)) || (c.ai && c.wrongT > 3)) c.stuckT += dt; else c.stuckT = 0;
    if (c.stuckT > CB.STUCK_TIME) this.respawn(c);
  };

  Race.prototype.respawn = function (c) {
    const T = this.track;
    const p = T.pts[c.idx];
    c.x = p.x + p.nx * p.line * 0.5; c.y = p.y + p.ny * p.line * 0.5;
    c.h = Math.atan2(p.ty, p.tx);
    c.vx = c.vy = 0; c.spinV = 0; c.stuckT = 0; c.wrongT = 0;
    this.events.push({ type: 'respawn', car: c });
  };

  /* Va chạm giữa các xe: mỗi xe là 2 hình tròn (đầu xe, đuôi xe) */
  Race.prototype.collideCars = function () {
    const r = CB.CAR_RADIUS * 0.72, off = CB.CAR_RADIUS * 0.68;
    const R2 = (2 * r) * (2 * r);
    const cs = this.cars;
    for (const c of cs) {
      const cx = Math.cos(c.h) * off, cy = Math.sin(c.h) * off;
      c._c = [c.x + cx, c.y + cy, c.x - cx, c.y - cy];
    }
    for (let i = 0; i < cs.length; i++) {
      const a = cs[i];
      for (let j = i + 1; j < cs.length; j++) {
        const b = cs[j];
        const qx = b.x - a.x, qy = b.y - a.y;
        if (qx * qx + qy * qy > 3600) continue;
        // tìm cặp tròn chồng lên nhau sâu nhất
        let best = null, bd = R2;
        for (let u = 0; u < 4; u += 2) for (let v = 0; v < 4; v += 2) {
          const dx = b._c[v] - a._c[u], dy = b._c[v + 1] - a._c[u + 1];
          const d2 = dx * dx + dy * dy;
          if (d2 < bd && d2 > 1e-6) { bd = d2; best = [dx, dy]; }
        }
        if (!best) continue;
        const d = Math.sqrt(bd);
        const nx = best[0] / d, ny = best[1] / d;
        const ma = a.stats.mass, mb = b.stats.mass;
        const over = 2 * r - d;
        const ta = mb / (ma + mb), tb = ma / (ma + mb);
        a.x -= nx * over * ta; a.y -= ny * over * ta;
        b.x += nx * over * tb; b.y += ny * over * tb;
        const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (rv < 0) {
          const jimp = (-(1 + 0.25) * rv) / (1 / ma + 1 / mb);
          a.vx -= (jimp / ma) * nx; a.vy -= (jimp / ma) * ny;
          b.vx += (jimp / mb) * nx; b.vy += (jimp / mb) * ny;
          if (-rv > 60 && (a.isPlayer || b.isPlayer)) this.events.push({ type: 'bump', power: -rv });
        }
      }
    }
  };

  /* Tính vòng & tiến trình */
  Race.prototype.progress = function (c) {
    const T = this.track;
    const prev = c.prevIdx == null ? c.idx : c.prevIdx;
    const delta = c.idx - prev;
    if (delta < -T.N / 2) {
      c.lapCount++;
      if (c.lapCount >= 1 && !c.finished) {
        c.lapTimes.push(this.time - c.lapStart);
        c.lapStart = this.time;
        if (c.isPlayer && c.lapCount < this.laps) this.events.push({ type: 'lap', car: c });
      }
      if (c.lapCount === 0) c.lapStart = this.time;
      if (c.lapCount >= this.laps && !c.finished) {
        c.finished = true; c.finishTime = this.time;
        this.events.push({ type: 'finish', car: c });
      }
    } else if (delta > T.N / 2) c.lapCount--;
    c.prevIdx = c.idx;
    if (!c.finished) c.prog = c.lapCount * T.N + c.idx;
  };

  /* Bộ lái AI: bám theo đường lý tưởng, tự phanh trước cua, tránh xe phía trước */
  Race.prototype.aiControl = function (c, dt) {
    const T = this.track, A = c.ai, st = c.stats;
    const N = T.N, pts = T.pts;
    const sp = Math.max(0, c.vx * Math.cos(c.h) + c.vy * Math.sin(c.h));

    // Tránh xe chậm phía trước
    let want = 0;
    for (const o of this.cars) {
      if (o === c) continue;
      const dx = o.x - c.x, dy = o.y - c.y;
      const fwd = dx * Math.cos(c.h) + dy * Math.sin(c.h);
      if (fwd < 0 || fwd > 95) continue;
      const side = -dx * Math.sin(c.h) + dy * Math.cos(c.h);
      if (Math.abs(side) > 34) continue;
      if (o.speed < c.speed + 25) want = side > 0 ? -T.width * 0.5 : T.width * 0.5;
    }
    A.avoid += (want - A.avoid) * Math.min(1, dt * 3);

    // Điểm nhìn trước
    const look = (c.idx + Math.round((38 + sp * 0.3) / T.SP)) % N;
    const lp = pts[look];
    const lineW = 1 - Math.abs(lp.line) / T.width;
    let off = lp.line * 0.95 + A.lane * lineW + A.avoid;
    off = clamp(off, -T.width * 0.85, T.width * 0.85);
    const tx = lp.x + lp.nx * off, ty = lp.y + lp.ny * off;
    let diff = wrapAng(Math.atan2(ty - c.y, tx - c.x) - c.h);

    // Lái ẩu (sai sót ngẫu nhiên)
    if (A.wobble > 0) { A.wobble -= dt; diff += A.wobbleDir * 0.35; }
    else if (this.r() < A.mistake * dt * 0.12) { A.wobble = 0.35 + this.r() * 0.4; A.wobbleDir = this.r() < 0.5 ? -1 : 1; }

    const steer = clamp(diff * 2.8, -1, 1);

    // Lên kế hoạch tốc độ: không vượt quá tốc độ an toàn của các khúc cua phía trước
    const brakeA = CB.BRAKE * 0.75;
    const horizon = Math.min(90, Math.ceil((sp * sp) / (2 * brakeA) / T.SP) + 8);
    let target = st.top * c.rubber * 1.3;
    const steerCap = st.steer;
    for (let j = 2; j <= horizon; j += 2) {
      const p = pts[(c.idx + j) % N];
      const vc = cornerSpeed(p.rad + T.width * 0.45, steerCap) * A.skill * (c.surface ? 0.9 : 1);
      const dist = j * T.SP;
      const allow = Math.sqrt(vc * vc + 2 * brakeA * dist);
      if (allow < target) target = allow;
    }
    // Ice/xu hướng: AI ở giải tuyết thận trọng hơn
    target *= T.grip < 1 ? 0.97 : 1;
    let throttle = 1, brake = 0;
    if (sp > target + 10) { throttle = 0; brake = clamp((sp - target) / 70, 0.25, 1); }
    else if (sp > target - 5) throttle = 0.4;

    // Nitro trên đoạn thẳng
    let nitro = false;
    const straightAhead = target >= st.top * c.rubber * 0.98;
    if (straightAhead) {
      if (A.straightRoll < 0) { A.straightRoll = 1; A.useNitro = this.r() < A.nitroP; }
      nitro = A.useNitro && c.nitro > 0.15 && Math.abs(steer) < 0.5;
    } else A.straightRoll = -1;

    return { steer, throttle, brake, drift: false, nitro };
  };

  Race.prototype.finish = function () {
    if (this.state === 'done') return;
    this.state = 'done';
    const T = this.track;
    // Xe chưa về đích: ước lượng thời gian theo quãng còn lại
    for (const c of this.cars) {
      if (!c.finished) {
        const remain = (this.laps * T.N - c.prog) * T.SP;
        const avg = Math.max(150, (c.prog + T.N) * T.SP / Math.max(1, this.time));
        c.finishTime = this.time + remain / avg;
        c.estimated = true;
      }
    }
    const order = this.cars.slice().sort((a, b) => a.finishTime - b.finishTime);
    // đảm bảo xe đã về đích đứng trước xe ước lượng
    order.sort((a, b) => (a.estimated === b.estimated ? a.finishTime - b.finishTime : a.estimated ? 1 : -1));
    order.forEach((c, k) => (c.place = k + 1));
    this.order = order;
  };

  /* Kết quả & thưởng của người chơi */
  Race.prototype.result = function (save) {
    const p = this.player;
    const i = this.opts.stage;
    const base = DX.stageReward(i);
    const mult = this.diff.reward;
    const res = { place: p.place, time: p.finishTime, wallHits: p.wallHits, coins: p.coins, lines: [], money: 0, stars: 0 };
    if (this.mode === 'race') {
      const posMoney = Math.round(base * CB.REWARD_POS[p.place - 1] * mult);
      res.lines.push(['Hạng ' + p.place, posMoney]);
      res.stars = p.place <= 3 ? 1 : 0;
      if (p.place === 1) res.stars = p.wallHits <= CB.CLEAN_WALL_HITS ? 3 : 2;
      const prev = save && save.stages[i];
      if (p.place === 1 && !(prev && prev.won)) res.lines.push(['Lần đầu về nhất', Math.round(base * CB.FIRST_WIN_BONUS * mult)]);
    }
    const coinMoney = Math.round(p.coins * base * CB.COIN_VALUE);
    if (coinMoney) res.lines.push([p.coins + ' xu nhặt được', coinMoney]);
    res.money = res.lines.reduce((s, l) => s + l[1], 0);
    return res;
  };

  /* Thời gian chuẩn của chế độ tính giờ: để máy chạy một mình với xe AI của chặng */
  // Lưu đệm kết quả vào localStorage (mỗi chặng tính mất ~0,1 giây).
  // Chữ ký thay đổi khi chỉnh thông số cân bằng → tự tính lại.
  const REF_KEY = 'dxdd_ref';
  const refSig = () => JSON.stringify([CB.AI_PERF_EASY, CB.AI_PERF_HARD, CB.AI_PERF_CURVE, CB.TT_REF_PERF, CB.LAPS, CB.LAPS_EASY, CB.EASY_STAGES, DX.CUPS.map((c) => c.len), 1]);
  let refCache = {};
  try {
    const o = JSON.parse(G.localStorage.getItem(REF_KEY) || 'null');
    if (o && o.sig === refSig()) refCache = o.t;
  } catch (e) { /* chạy trong Node hoặc không có localStorage */ }
  DX.refTime = function (stage) {
    if (refCache[stage]) return refCache[stage];
    const ai = DX.stageAI(stage);
    const p = ai.perf * CB.TT_REF_PERF;
    const race = new Race({ stage, mode: 'tt', diff: 'thuong', bot: true,
      player: { def: DX.CARS[0], stats: DX.aiStats(p), color: '#fff' } });
    race.player.ai.nitroP = 1;
    const dt = 1 / 60;
    let guard = 0;
    while (race.state !== 'done' && guard++ < 60 * 60 * 10) race.step(dt, null);
    refCache[stage] = Math.round(race.player.finishTime * 10) / 10;
    try { G.localStorage.setItem(REF_KEY, JSON.stringify({ sig: refSig(), t: refCache })); } catch (e) { /* bỏ qua */ }
    return refCache[stage];
  };
  DX.medalTimes = function (stage) {
    const t = DX.refTime(stage);
    return CB.TT_MEDAL.map((m) => t * m); // [đồng, bạc, vàng]
  };
})(typeof window !== 'undefined' ? window : globalThis);
