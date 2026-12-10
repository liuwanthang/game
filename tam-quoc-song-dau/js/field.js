/* =====================================================================
   CHIẾN TRƯỜNG (PHIÊU LƯU, NHÌN TỪ TRÊN XUỐNG)
   Logic thuần, không vẽ: tạo bản đồ, lính, đồn, tướng, chiêu, auto.
   Đầu vào mỗi khung: input = { mx, my, a, b, g, s:[4], ult } (a,b,g,s,ult là "vừa bấm")
   Kết quả: F.pendingDuel (gặp tướng) · F.result ('win' | 'lose')
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.Field = (function () {
  const { clamp, rand, pick, TAU, angDiff } = TQ;
  const C = () => TQ.CB;

  /* ---------- Tạo trận ---------- */
  function create(bi, heroId, hard) {
    const B = TQ.BATTLES[bi], th = TQ.THEMES[B.theme];
    // mỗi lần chơi một hạt giống khác → bản đồ lật/xê dịch khác nhau nhưng giữ trận hình
    let F = null;
    for (let attempt = 0; attempt < 8 && !F; attempt++) F = tryCreate(bi, heroId, hard, TQ.seeded((Math.random() * 1e9) >>> 0), attempt === 7);
    return F;
  }
  function tryCreate(bi, heroId, hard, R, force) {
    const B = TQ.BATTLES[bi], th = TQ.THEMES[B.theme];
    const L = TQ.Maps.build(bi, R);
    const W = L.W, H = L.H;
    const st = TQ.heroStats(heroId);
    const F = {
      bi, hard, B, theme: B.theme, W, H, time: 0, ko: 0, gold: 0, xp: 0, lostDuels: 0, form: L.key, gaps: L.gaps,
      obstacles: [], outposts: [], enemies: [], allies: [], shots: [], zones: [], drops: [], gens: [], fx: [], texts: [],
      rage: 0, auto: false, autoMsg: '', pendingDuel: null, result: null, msg: [], uid: 1, deco: [], loot: [],
      ref: TQ.refStats(bi),
      koPer20: 0, shake: 0, gateOpen: false,
    };
    /* Tướng của người chơi */
    F.P = {
      id: heroId, h: TQ.HERO_BY_ID[heroId], st, x: L.start.x + 40, y: L.start.y, r: 17, face: Math.atan2(L.hq.y - L.start.y, L.hq.x - L.start.x), hp: st.hp, maxHp: st.hp,
      atkT: 0, atkDur: 0, combo: 0, comboT: 0, heavyCd: 0, dashT: 0, dashCd: 0, dvx: 0, dvy: 0, inv: 0, hurtT: 0,
      cds: [0, 0, 0, 0], skills: TQ.equipped(heroId), buffs: {}, swing: 0, swingK: 'a', moving: false, ultT: 0, kills: 0,
    };
    /* Đồn: đồn ta (xuất phát) + các đồn địch theo trận hình + bản doanh (HQ) */
    F.outposts.push({ x: L.start.x, y: L.start.y, r: 110, side: 'a', base: true, spawnT: 0, cap: 0, captain: null, gen: null });
    for (const s of L.posts) F.outposts.push({ x: s.x, y: s.y, r: 95, side: 'e', spawnT: R() * 2, cap: 0, captain: null, gen: null });
    F.hq = { x: L.hq.x, y: L.hq.y, r: 140, side: 'e', hq: true, spawnT: 0, cap: 0, captain: null, gen: null };
    F.outposts.push(F.hq);
    /* Tướng phụ đứng ở các đồn gần bản doanh nhất; chủ tướng ở bản doanh */
    const enemyPosts = F.outposts.filter(o => o.side === 'e' && !o.hq);
    B.gens.forEach((gid, i) => {
      const o = enemyPosts[enemyPosts.length - 1 - i] || enemyPosts[0];
      addGen(F, gid, o, false);
    });
    addGen(F, B.boss, F.hq, true);
    /* Địa hình của trận hình (sông, vách núi, tường thành, hàng rào) */
    for (const o of L.obs) F.obstacles.push(o);
    /* Cụm rừng */
    for (const c of L.trees) for (let i = 0; i < c.r / 22; i++) {
      const a = R() * TQ.TAU, d = Math.sqrt(R()) * c.r, o = { x: c.x + Math.cos(a) * d, y: c.y + Math.sin(a) * d, r: 24 + R() * 18, type: th.deco.includes('pine') ? 'pine' : 'tree' };
      if (okSpot(F, o, 40)) F.obstacles.push(o);
    }
    /* Vật cản rải rác: đá, cây, hồ nước (tránh đồn, cổng, cầu) */
    const nObs = Math.round(W * H / 190000);
    for (let i = 0, tries = 0; i < nObs && tries < 900; tries++) {
      const water = th.water && R() < 0.25;
      const o = { x: 150 + R() * (W - 300), y: 90 + R() * (H - 180), r: water ? 60 + R() * 60 : 22 + R() * 26, type: water ? 'water' : pickR(R, th.deco) };
      if (!okSpot(F, o, 50)) continue;
      F.obstacles.push(o); i++;
    }
    /* Đảm bảo đi tới được mọi đồn (nếu không thì thử bản đồ khác) */
    if (!TQ.Maps.reachable(F)) {
      if (!force) return null;
      F.obstacles = F.obstacles.filter(o => o.line); F.grid = null;
    }
    /* Trang trí nền không cản đường (cỏ, hoa, dấu chân) */
    const nDeco = Math.round(W * H / 22000);
    for (let i = 0; i < nDeco; i++) F.deco.push({ x: R() * W, y: R() * H, k: Math.floor(R() * 4), s: 0.6 + R() * 0.8 });
    /* Quân ban đầu */
    for (const o of F.outposts) {
      if (o.side === 'e') {
        if (!o.gen) o.captain = spawnSoldier(F, 'doitruong', o.x, o.y, 'e', o);
        for (let k = 0; k < TQ.CB.SPAWN_GROUP[bi] * 2; k++) spawnSoldier(F, pickType(F), o.x + rand(-70, 70), o.y + rand(-70, 70), 'e', o);
      }
    }
    for (let k = 0; k < 5; k++) spawnSoldier(F, 'giao', L.start.x + rand(-60, 60), L.start.y + rand(-80, 80), 'a', F.outposts[0]);
    updateObjectives(F);
    say(F, B.name + ': ' + B.sub, '#ffd25a');
    say(F, 'Trận hình: ' + TQ.FORMS[L.key].name + ' – ' + TQ.FORMS[L.key].desc, '#ffe9b0');
    return F;
  }
  /* chỗ đặt vật cản hợp lệ: không đè đồn, cổng/cầu, vật cản khác */
  function okSpot(F, o, gap) {
    if (F.outposts.some(p => Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r + (p.hq ? 160 : 80))) return false;
    if (F.gaps.some(g => Math.hypot(g.x - o.x, g.y - o.y) < g.r + o.r + 90)) return false;
    if (F.obstacles.some(p => Math.hypot(p.x - o.x, p.y - o.y) < p.r + o.r + (p.line ? 70 : gap))) return false;
    return true;
  }
  function pickR(R, arr) { return arr[Math.floor(R() * arr.length)]; }
  function addGen(F, gid, o, boss) {
    const g = { gid, def: TQ.GENERALS[gid], x: o.x + (boss ? 0 : 30), y: o.y, r: 22, boss, alive: true, post: o, bob: rand(0, 6), face: Math.PI, flash: 0 };
    o.gen = g; o.genPost = true; F.gens.push(g);
  }
  function pickType(F) {
    const list = TQ.FACTION_SOLDIERS[F.B.fac].filter(k => TQ.SOLDIERS[k].minB <= F.bi);
    // lính giáo phổ biến nhất, loại mạnh hiếm hơn
    if (Math.random() < 0.38) return 'giao';
    return pick(list);
  }
  function spawnSoldier(F, type, x, y, team, post) {
    const S = TQ.SOLDIERS[type], c = C(), ref = F.ref;
    // máu = công tướng chuẩn × số nhát cần · công = % máu tướng chuẩn (đã tính trước giáp)
    const hm = team === 'e' ? (F.hard ? c.HARD_MULT : 1) : 0.8;
    const baseHp = ref.atk * c.SOLDIER_HITS[F.bi] * hm, baseAtk = ref.hp * c.SOLDIER_HIT_PCT[F.bi] * (c.DEF_K + ref.def) / c.DEF_K * (team === 'e' ? hm : 0.5);
    const u = {
      uid: F.uid++, type, S, team, x, y, r: S.r, face: team === 'e' ? Math.PI : 0,
      hp: baseHp * (S.captain ? c.CAPTAIN_HP : S.hp), atk: baseAtk * S.atk, def: 0, spd: S.spd * rand(0.9, 1.1),
      cdT: rand(0.5, S.cd), wind: 0, stunT: 0, airT: 0, kbx: 0, kby: 0, hitT: 0, slowT: 0, post, charge: 0, swing: 0,
      fac: team === 'e' ? F.B.fac : 'thuc',
    };
    u.maxHp = u.hp;
    if (team === 'e') { if (F.enemies.length >= c.FIELD_MAX_ENEMIES && !S.captain) return null; F.enemies.push(u); }
    else { if (F.allies.length >= c.FIELD_MAX_ALLIES) return null; F.allies.push(u); }
    return u;
  }
  function say(F, s, col) { F.msg.push({ s, col: col || '#fff', t: 3 }); if (F.msg.length > 4) F.msg.shift(); }
  function txt(F, x, y, s, col, big) { if (F.texts.length < 70) F.texts.push({ x, y, s: String(s), col, big, t: 0.9 }); }
  function fx(F, o) { if (F.fx.length < 400) F.fx.push(o); }
  function burst(F, x, y, col, n, spd) {
    for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(0.3, 1) * (spd || 220); fx(F, { k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: col, r: rand(2, 5), t: rand(0.3, 0.6), T: 0.6 }); }
  }

  /* ---------- Mục tiêu trận ---------- */
  function updateObjectives(F) {
    const posts = F.outposts.filter(o => !o.base && !o.hq);
    const main = posts.filter(o => !o.genPost), capd = main.filter(o => o.side === 'a').length, need = main.length;
    const subs = F.gens.filter(g => !g.boss), subsLeft = subs.filter(g => g.alive).length;
    F.obj = [
      { s: `Chiếm đồn địch ${capd}/${need}`, done: capd >= need },
      ...subs.map(g => ({ s: `Hạ ${g.def.name}`, done: !g.alive })),
      { s: `Hạ chủ tướng ${F.gens.find(g => g.boss).def.name}`, done: !!F.result },
    ];
    const open = capd >= need && subsLeft === 0;
    if (open && !F.gateOpen) { F.gateOpen = true; say(F, 'Cổng bản doanh đã mở! Tiến công chủ tướng!', '#ff8a2a'); TQ.Audio.play('gong'); }
  }

  /* ---------- Gây sát thương cho lính ---------- */
  function heroAtk(F) { const b = F.P.buffs; return F.P.st.atk * (1 + (b.rage ? b.rage.val : 0)); }
  function hurtUnit(F, u, mult, opt) {
    if (u.dead) return;
    opt = opt || {};
    const P = F.P;
    let m = mult;
    // lính có khiên chặn bớt đòn đánh từ phía trước
    if (u.S.shieldFront && !opt.pierce && u.stunT <= 0) {
      const a = Math.atan2(P.y - u.y, P.x - u.x);
      if (Math.abs(angDiff(u.face, a)) < 0.9) m *= 1 - u.S.shieldFront;
    }
    const r = TQ.calcDmg(heroAtk(F), m, P.st, u);
    u.hp -= r.dmg; u.hitT = 0.12;
    if (opt.kb) { const a = Math.atan2(u.y - (opt.fy !== undefined ? opt.fy : P.y), u.x - (opt.fx !== undefined ? opt.fx : P.x)); u.kbx = Math.cos(a) * opt.kb; u.kby = Math.sin(a) * opt.kb; }
    if (opt.stun) u.stunT = Math.max(u.stunT, opt.stun);
    if (opt.air) { u.airT = Math.max(u.airT, opt.air); u.stunT = Math.max(u.stunT, opt.air + 0.2); }
    if (opt.slow) u.slowT = Math.max(u.slowT, opt.slow);
    if (u.wind > 0 && (opt.kb > 150 || opt.stun || opt.air)) u.wind = 0;
    if (Math.random() < 0.5 || r.crit) txt(F, u.x + rand(-8, 8), u.y - u.r - 6, r.dmg, r.crit ? '#ffd25a' : '#fff', r.crit);
    const el = TQ.EL[opt.el || 'light'];
    fx(F, { k: 'p', x: u.x, y: u.y, vx: rand(-60, 60), vy: rand(-90, -20), c: el[0], r: 3, t: 0.3, T: 0.3 });
    if (Math.random() < 0.35) fx(F, { k: 'p', x: u.x, y: u.y, vx: rand(-80, 80), vy: rand(-80, 80), c: '#c22', r: 2.5, t: 0.35, T: 0.35 });
    F.rage = Math.min(100, F.rage + 0.25 * P.st.rage);
    if (u.hp <= 0) killUnit(F, u);
  }
  function killUnit(F, u) {
    u.dead = true;
    const c = C();
    if (u.team === 'e') {
      F.ko++; F.P.kills++;
      F.xp += u.S.captain ? c.XP_PER_CAPTAIN : c.XP_PER_KO * u.S.xp;
      F.rage = Math.min(100, F.rage + c.FIELD_RAGE_PER_KO * F.P.st.rage * (u.S.captain ? 5 : 1));
      if (F.P.st.regen) { F.koPer20++; if (F.koPer20 >= 20) { F.koPer20 = 0; healHero(F, 0.03); } }
      burst(F, u.x, u.y, TQ.FACTION[u.fac].body, 6, 160);
      // rơi đồ
      const r = Math.random();
      if (u.S.captain) { drop(F, u.x, u.y, 'bun'); drop(F, u.x + 14, u.y, 'gold'); drop(F, u.x - 14, u.y, Math.random() < 0.5 ? 'buffatk' : 'buffspd'); say(F, 'Đã hạ Đội trưởng! Dẹp sạch lính trong đồn rồi đứng đó để chiếm.', '#9fe3a0'); }
      else if (r < c.DROP_BUN) drop(F, u.x, u.y, 'bun');
      else if (r < c.DROP_BUN + c.DROP_WINE) drop(F, u.x, u.y, 'wine');
      else if (r < c.DROP_BUN + c.DROP_WINE + c.DROP_GOLD) drop(F, u.x, u.y, 'gold');
      if (u.post && u.post.captain === u) u.post.captain = null;
      if (F.ko % 100 === 0) say(F, F.ko + ' KO!', '#ffd25a');
    } else burst(F, u.x, u.y, '#3f8f4f', 4, 120);
  }
  function drop(F, x, y, type) { F.drops.push({ x, y, type, t: 25, bob: rand(0, 6) }); }
  function healHero(F, pct) {
    const P = F.P, v = Math.round(P.maxHp * pct);
    P.hp = Math.min(P.maxHp, P.hp + v); txt(F, P.x, P.y - 30, '+' + v, '#6eff8a', true);
    fx(F, { k: 'ring', x: P.x, y: P.y, r: 20, c: '#6eff8a', t: 0.5, T: 0.5 }); TQ.Audio.play('heal');
  }
  function hurtHero(F, raw, from) {
    const P = F.P;
    if (P.inv > 0 || P.dashT > 0 || P.ultT > 0 || F.result) return;
    let d = raw * TQ.CB.DEF_K / (TQ.CB.DEF_K + P.st.def) * (1 - P.st.tough) * rand(0.9, 1.1);
    if (P.buffs.iron) d *= 1 - P.buffs.iron.val;
    d = Math.max(1, Math.round(d));
    P.hp -= d; P.hurtT = 0.2; P.inv = 0.12;
    F.rage = Math.min(100, F.rage + C().FIELD_RAGE_PER_HIT_TAKEN * P.st.rage);
    txt(F, P.x + rand(-6, 6), P.y - 26, '-' + d, '#ff6060');
    F.shake = Math.max(F.shake, 0.12);
    TQ.Audio.play('hit');
    if (P.hp <= 0) { P.hp = 0; F.result = 'lose'; say(F, 'Tướng quân trọng thương…', '#ff6060'); }
  }

  /* Duyệt lính trong vùng tròn / hình quạt */
  function eachIn(F, x, y, r, fn) { for (const u of F.enemies) if (!u.dead && (u.x - x) ** 2 + (u.y - y) ** 2 < (r + u.r) ** 2) fn(u); }
  function eachArc(F, x, y, r, a, arc, fn) {
    eachIn(F, x, y, r, u => { if (arc >= TAU || Math.abs(angDiff(a, Math.atan2(u.y - y, u.x - x))) < arc / 2 + 0.25) fn(u); });
  }

  /* ---------- Chiêu thức ở chiến trường ---------- */
  function cast(F, sk, mult, face) {
    const P = F.P, a = face !== undefined ? face : P.face, el = sk.el || 'light', m = sk.dmg * (mult || 1);
    const col = TQ.EL[el];
    TQ.Audio.play(el === 'thunder' || el === 'purple' ? 'thunder' : el === 'fire' ? 'fire' : 'skill');
    switch (sk.tpl) {
      case 'wave': {
        const n = sk.n || 1, offs = n === 1 ? [0] : n === 2 ? [-0.16, 0.16] : [-0.3, 0, 0.3];
        offs.forEach((o, i) => F.shots.push({ team: 'h', k: 'wave', x: P.x, y: P.y, vx: Math.cos(a + o) * sk.speed, vy: Math.sin(a + o) * sk.speed, a: a + o, size: sk.size, dmg: m, el, life: 1.1, hit: new Set(), pierce: true, delay: i * 0.05 }));
        break;
      }
      case 'fan': {
        const n = sk.n;
        for (let i = 0; i < n; i++) {
          const o = n === 1 ? 0 : -sk.spread / 2 + sk.spread * i / (n - 1);
          F.shots.push({ team: 'h', k: 'blade', x: P.x, y: P.y, vx: Math.cos(a + o) * sk.speed, vy: Math.sin(a + o) * sk.speed, a: a + o, size: 16, dmg: m, el, life: 0.9, hit: new Set(), pierce: false, delay: i * 0.03 });
        }
        break;
      }
      case 'dash': {
        const d = sk.dist, dir = d < 0 ? a + Math.PI : a;
        P.dashT = 0.24; P.dvx = Math.cos(dir) * Math.abs(d) / 0.24; P.dvy = Math.sin(dir) * Math.abs(d) / 0.24; P.inv = 0.35;
        F.zones.push({ k: 'dash', t: 0.26, T: 0.26, dmg: m, el, hit: new Set(), follow: true });
        fx(F, { k: 'trail', x: P.x, y: P.y, a: dir, len: Math.abs(d), c: col[0], t: 0.45, T: 0.45 });
        break;
      }
      case 'spin':
        F.zones.push({ k: 'spin', follow: true, r: sk.r, t: sk.dur, T: sk.dur, tick: sk.dur / sk.hits, tt: 0, dmg: m, el });
        P.swing = sk.dur; P.swingK = 'spin';
        break;
      case 'quake':
        eachIn(F, P.x, P.y, sk.r, u => hurtUnit(F, u, m, { kb: 380, stun: 0.6, el }));
        fx(F, { k: 'quake', x: P.x, y: P.y, r: sk.r, c: col[0], t: 0.6, T: 0.6 }); F.shake = Math.max(F.shake, 0.35);
        break;
      case 'rain': {
        const cx = P.x + Math.cos(a) * sk.area * 0.9, cy = P.y + Math.sin(a) * sk.area * 0.9;
        for (let i = 0; i < sk.n; i++) {
          const rr = Math.sqrt(Math.random()) * sk.area, aa = rand(0, TAU);
          F.zones.push({ k: 'strike', x: cx + Math.cos(aa) * rr, y: cy + Math.sin(aa) * rr, r: 52, delay: 0.25 + i * 0.07, t: 0.25 + i * 0.07, dmg: m, el });
        }
        break;
      }
      case 'upper':
        eachArc(F, P.x, P.y, sk.r, a, 2.2, u => hurtUnit(F, u, m, { air: 0.9, kb: 120, el }));
        fx(F, { k: 'slash', x: P.x, y: P.y, a, arc: 2.2, r: sk.r, c: col[0], t: 0.3, T: 0.3 });
        fx(F, { k: 'pillar', x: P.x + Math.cos(a) * 50, y: P.y + Math.sin(a) * 50, c: col[0], t: 0.5, T: 0.5, r: 40 });
        P.swing = 0.3; P.swingK = 'up';
        break;
      case 'roar':
        eachIn(F, P.x, P.y, sk.r, u => hurtUnit(F, u, m, { stun: sk.stun, kb: 120, el }));
        fx(F, { k: 'roar', x: P.x, y: P.y, r: sk.r, c: col[0], t: 0.7, T: 0.7 }); F.shake = Math.max(F.shake, 0.3);
        TQ.Audio.play('roar');
        break;
      case 'tornado':
        F.shots.push({ team: 'h', k: 'tornado', x: P.x + Math.cos(a) * 40, y: P.y + Math.sin(a) * 40, vx: Math.cos(a) * sk.speed, vy: Math.sin(a) * sk.speed, a, size: 60, dmg: m, el, life: sk.dur, tick: 0.25, tt: 0, pierce: true, hit: new Set() });
        break;
      case 'pillar':
        for (let i = 0; i < sk.n; i++) {
          const d = sk.gap * (i + 1);
          F.zones.push({ k: 'erupt', x: P.x + Math.cos(a) * d, y: P.y + Math.sin(a) * d, r: 48, delay: i * 0.08, t: i * 0.08, dmg: m, el });
        }
        break;
      case 'beam':
        F.zones.push({ k: 'beam', x: P.x, y: P.y, a, len: sk.len, w: sk.w, t: sk.dur, T: sk.dur, tick: 0.12, tt: 0, dmg: m, el, follow: true });
        break;
      case 'buff': {
        if (sk.kind === 'heal') healHero(F, sk.val);
        else { P.buffs[sk.kind] = { val: sk.val, t: sk.dur }; txt(F, P.x, P.y - 34, sk.name, col[0], true); }
        fx(F, { k: 'aura', x: P.x, y: P.y, c: col[0], t: 0.8, T: 0.8, r: 50 });
        break;
      }
    }
  }
  function useSkill(F, i) {
    const P = F.P, sk = P.skills[i];
    if (!sk || P.cds[i] > 0 || P.ultT > 0) return false;
    let cd = sk.cd * (1 - P.st.cdr); if (P.buffs.haste) cd *= 0.5;
    P.cds[i] = cd; P.atkT = 0.25; P.atkDur = 0.25; P.swing = Math.max(P.swing, 0.25); P.swingK = 'skill';
    fx(F, { k: 'name', x: P.x, y: P.y - 40, s: sk.name, c: TQ.EL[sk.el][0], t: 1, T: 1 });
    cast(F, sk, 1);
    return true;
  }
  function useUlt(F) {
    const P = F.P;
    if (F.rage < 100 || P.ultT > 0) return false;
    F.rage = 0; const u = P.h.ult;
    const T = Math.max(...u.steps.map(s => s.t)) + 0.8;
    P.ultT = T; P.inv = T;
    F.cine = { name: u.name, el: u.el, t: 1.4, T: 1.4 };
    TQ.Audio.play('ult');
    for (const s of u.steps) F.zones.push({ k: 'ultstep', sk: s, delay: s.t + 0.25, t: s.t + 0.25, face: P.face });
    eachIn(F, P.x, P.y, 160, e => hurtUnit(F, e, 0.5, { kb: 300, stun: 1, el: u.el }));
    return true;
  }

  /* ---------- Đánh thường ---------- */
  function attackLight(F) {
    const P = F.P, c = C();
    if (P.atkT > 0.06 || P.dashT > 0 || P.ultT > 0) return;
    P.combo = P.comboT > 0 ? (P.combo + 1) % 3 : 0;
    const step = P.combo, reach = 64 + (['dao', 'mau', 'thuong', 'kich'].includes(P.h.look.wpn) ? 16 : 0);
    const arc = step === 2 ? 3.6 : 2.1, dur = step === 2 ? 0.32 : 0.22;
    P.atkT = dur; P.atkDur = dur; P.comboT = dur + 0.4; P.swing = dur; P.swingK = 'a' + step;
    eachArc(F, P.x, P.y, reach + (step === 2 ? 14 : 0), P.face, arc, u => hurtUnit(F, u, c.FIELD_COMBO[step], { kb: step === 2 ? 260 : 70, stun: step === 2 ? 0.35 : 0.12, el: P.h.el }));
    fx(F, { k: 'slash', x: P.x, y: P.y, a: P.face + (step === 1 ? 0.2 : -0.2), arc, r: reach + (step === 2 ? 14 : 0), c: TQ.EL[P.h.el][0], t: 0.18, T: 0.18, flip: step === 1 });
    TQ.Audio.play('swing');
  }
  function attackHeavy(F) {
    const P = F.P, c = C();
    if (P.heavyCd > 0 || P.dashT > 0 || P.ultT > 0) return;
    P.heavyCd = 1.1; P.atkT = 0.4; P.atkDur = 0.4; P.swing = 0.4; P.swingK = 'spin'; P.combo = 0; P.comboT = 0;
    const r = 96;
    eachIn(F, P.x, P.y, r, u => hurtUnit(F, u, c.FIELD_HEAVY, { kb: 320, stun: 0.5, el: P.h.el }));
    fx(F, { k: 'slash', x: P.x, y: P.y, a: P.face, arc: TAU, r, c: TQ.EL[P.h.el][0], t: 0.3, T: 0.3 });
    F.shake = Math.max(F.shake, 0.12);
    TQ.Audio.play('heavy');
  }
  function dash(F, mx, my) {
    const P = F.P, c = C();
    if (P.dashCd > 0 || P.dashT > 0 || P.ultT > 0) return;
    const a = (mx || my) ? Math.atan2(my, mx) : P.face;
    P.face = a; P.dashT = c.FIELD_DASH_TIME; P.dashCd = c.FIELD_DASH_CD; P.inv = c.FIELD_DASH_TIME + 0.05;
    P.dvx = Math.cos(a) * c.FIELD_DASH_SPEED; P.dvy = Math.sin(a) * c.FIELD_DASH_SPEED;
    fx(F, { k: 'trail', x: P.x, y: P.y, a, len: c.FIELD_DASH_SPEED * c.FIELD_DASH_TIME, c: '#ffffff', t: 0.3, T: 0.3 });
  }

  /* ---------- Va chạm với vật cản và biên bản đồ ---------- */
  function collide(F, o, isHero) {
    for (const b of F.obstacles) {
      const dx = o.x - b.x, dy = o.y - b.y, d = Math.hypot(dx, dy), min = b.r * (b.type === 'water' || b.type === 'river' ? 0.9 : 0.85) + o.r;
      if (d < min && d > 0.01) { o.x = b.x + dx / d * min; o.y = b.y + dy / d * min; }
    }
    // hàng rào bản doanh khi cổng chưa mở
    if (!F.gateOpen && (isHero || o.team === 'a')) {
      const q = F.hq, dx = o.x - q.x, dy = o.y - q.y, d = Math.hypot(dx, dy), R = q.r + 70;
      if (d < R + o.r && d > 0.01) { o.x = q.x + dx / d * (R + o.r); o.y = q.y + dy / d * (R + o.r); }
    }
    o.x = clamp(o.x, 30, F.W - 30); o.y = clamp(o.y, 30, F.H - 30);
  }

  /* ---------- AI lính ---------- */
  function soldierAI(F, u, dt, foes) {
    const S = u.S;
    if (u.stunT > 0) { u.stunT -= dt; u.wind = 0; return; }
    // chọn mục tiêu gần nhất
    let tgt = null, best = 1e9;
    for (const f of foes) { if (f.dead) continue; const d = (f.x - u.x) ** 2 + (f.y - u.y) ** 2 * (f === F.P ? 0.8 : 1); if (d < best) { best = d; tgt = f; } }
    const aggro = u.team === 'e' ? (S.captain ? 260 : 420) : 360;
    const bd = Math.sqrt(best);
    let mvx = 0, mvy = 0;
    if (!tgt || bd > aggro) {
      // canh đồn hoặc đi theo tướng
      if (u.team === 'a') { const P = F.P, d = Math.hypot(P.x - u.x, P.y - u.y); if (d > 120) { mvx = (P.x - u.x) / d; mvy = (P.y - u.y) / d; } }
      else if (u.post) { const d = Math.hypot(u.post.x - u.x, u.post.y - u.y); if (d > u.post.r + 40) { mvx = (u.post.x - u.x) / d; mvy = (u.post.y - u.y) / d; } }
      u.wind = 0;
    } else {
      const a = Math.atan2(tgt.y - u.y, tgt.x - u.x); u.face = a;
      const reach = S.range + tgt.r;
      u.cdT -= dt;
      if (u.wind > 0) {
        u.wind -= dt;
        if (S.kind === 'charge' && u.charge > 0) { u.x += Math.cos(u.ca) * 380 * dt; u.y += Math.sin(u.ca) * 380 * dt; u.charge -= dt; if (Math.hypot(tgt.x - u.x, tgt.y - u.y) < u.r + tgt.r + 6) { strike(F, u, tgt, 1.2); u.charge = 0; u.wind = 0; } return; }
        if (u.wind <= 0) {
          if (S.kind === 'melee') { if (Math.hypot(tgt.x - u.x, tgt.y - u.y) < reach + 10) strike(F, u, tgt, 1); u.swing = 0.2; }
          else if (S.kind === 'ranged') shoot(F, u, tgt);
          else if (S.kind === 'lob') F.zones.push({ k: 'firepot', x: tgt.x + rand(-20, 20), y: tgt.y + rand(-20, 20), sx: u.x, sy: u.y, r: 58, delay: 0.9, t: 0.9, dmg: u.atk, team: u.team });
          u.cdT = S.cd * rand(0.85, 1.2);
        }
        return;
      }
      if (S.kind === 'charge') {
        if (bd < 300 && bd > 90 && u.cdT <= 0) { u.wind = 0.45 + 0.6; u.charge = 0.6; u.ca = a; u.cdT = S.cd; fx(F, { k: 'warn', x: u.x, y: u.y, a, len: 230, t: 0.45, T: 0.45 }); return; }
        if (bd < reach && u.cdT <= 0) { u.wind = 0.35; return; }
        mvx = Math.cos(a); mvy = Math.sin(a);
      } else if (S.kind === 'ranged' || S.kind === 'lob') {
        if (bd < S.range * 0.45) { mvx = -Math.cos(a); mvy = -Math.sin(a); }
        else if (bd > S.range * 0.9) { mvx = Math.cos(a); mvy = Math.sin(a); }
        if (bd < S.range && u.cdT <= 0) { u.wind = 0.45; return; }
      } else {
        if (bd < reach) { if (u.cdT <= 0) u.wind = S.captain ? 0.42 : 0.38; }
        else { mvx = Math.cos(a); mvy = Math.sin(a); }
      }
    }
    const sp = u.spd * (u.slowT > 0 ? 0.5 : 1);
    u.x += mvx * sp * dt; u.y += mvy * sp * dt;
    if (mvx || mvy) u.walk = (u.walk || 0) + dt * 8;
  }
  function strike(F, u, tgt, mult) {
    if (tgt === F.P) hurtHero(F, u.atk * mult, u);
    else { const d = Math.max(1, u.atk * mult * 100 / (100 + tgt.def) * rand(0.8, 1.2)); tgt.hp -= d; tgt.hitT = 0.1; if (tgt.hp <= 0) killUnit(F, tgt); }
  }
  function shoot(F, u, tgt) {
    const S = u.S, a = Math.atan2(tgt.y - u.y, tgt.x - u.x);
    const make = (o, sp) => F.shots.push({ team: u.team, k: S.shot === 'orb' ? 'orb' : 'arrow', x: u.x, y: u.y, vx: Math.cos(a + o) * sp, vy: Math.sin(a + o) * sp, a: a + o, size: S.shot === 'orb' ? 8 : 5, dmg: u.atk, life: 1.6, hit: new Set(), pierce: false });
    if (S.shot === 'bolt3') { make(-0.12, 430); make(0, 430); make(0.12, 430); }
    else if (S.shot === 'orb') make(0, 260);
    else make(rand(-0.04, 0.04), 380);
  }

  /* ---------- AUTO: tự đánh lính, chiếm đồn, dừng trước tướng địch ---------- */
  function autoInput(F) {
    const P = F.P, inp = { mx: 0, my: 0, a: false, b: false, g: false, s: [false, false, false, false], ult: false };
    let near = null, nd = 1e9, cnt = 0;
    for (const u of F.enemies) { if (u.dead) continue; const d = Math.hypot(u.x - P.x, u.y - P.y); if (d < 180) cnt++; if (d < nd) { nd = d; near = u; } }
    // nhặt đồ gần
    let dropT = null;
    for (const d of F.drops) { const dd = Math.hypot(d.x - P.x, d.y - P.y); if (dd < 220 && (d.type !== 'bun' || P.hp < P.maxHp * 0.8)) { dropT = d; break; } }
    // hồi máu
    P.skills.forEach((s, i) => { if (s && s.tpl === 'buff' && s.kind === 'heal' && P.hp < P.maxHp * 0.5 && P.cds[i] <= 0) inp.s[i] = true; });
    let goal = null; F.autoMsg = '';
    // đồn cần chiếm gần nhất (không có tướng)
    let post = null, pd = 1e9;
    for (const o of F.outposts) { if (o.side !== 'e' || o.gen || o.hq) continue; const d = Math.hypot(o.x - P.x, o.y - P.y); if (d < pd) { pd = d; post = o; } }
    // lính trong đồn đó (phải dẹp mới chiếm được)
    let inPost = null;
    if (post && pd < post.r + 200) { let bd = 1e9; for (const u of F.enemies) { if (u.dead) continue; const dd = Math.hypot(u.x - post.x, u.y - post.y); if (dd < post.r + 10) { const dh = Math.hypot(u.x - P.x, u.y - P.y); if (dh < bd) { bd = dh; inPost = u; } } } }
    const fight = near && (nd < 150 || (nd < 260 && !post));
    if (fight || inPost) {
      const tgtU = fight ? near : inPost, td = Math.hypot(tgtU.x - P.x, tgtU.y - P.y);
      goal = tgtU;
      if (td < 80) inp.a = true;
      if (cnt >= 6 && Math.random() < 0.08) inp.b = true;
      if (cnt >= 3 || tgtU.S.captain) P.skills.forEach((s, i) => { if (s && P.cds[i] <= 0 && s.tpl !== 'buff' && Math.random() < 0.05) inp.s[i] = true; else if (s && s.tpl === 'buff' && s.kind !== 'heal' && P.cds[i] <= 0 && cnt >= 5) inp.s[i] = true; });
      if (F.rage >= 100 && cnt >= 8) inp.ult = true;
    } else if (dropT) goal = dropT;
    else if (post) goal = post.captain && !post.captain.dead ? post.captain : (pd > 40 ? post : null);
    else {
      // chỉ còn tướng: đi tới gần rồi dừng
      const g = F.gens.filter(g => g.alive && (!g.boss || F.gateOpen)).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
      if (g) {
        const d = Math.hypot(g.x - P.x, g.y - P.y);
        if (d > 220) goal = g; else F.autoMsg = 'Tướng ' + g.def.name + ' ở phía trước – tự đi vào để giao chiến!';
      } else if (near) goal = near;
    }
    const nd2 = goal ? Math.hypot(goal.x - P.x, goal.y - P.y) : 1e9;
    if (goal) {
      let tgt = goal;
      // đi đường vòng qua cầu/cổng bằng lưới tìm đường khi mục tiêu còn xa
      if (Math.hypot(goal.x - P.x, goal.y - P.y) > 140) {
        const ap = F.apath;
        if (!ap || ap.goal !== goal || ap.t <= 0 || !ap.pts.length) {
          const hq = F.hq, R = hq.r + 100;
          const r = TQ.Maps.path(F, P, goal, F.gateOpen ? null : (x, y) => goal !== hq && goal.post !== hq && (x - hq.x) ** 2 + (y - hq.y) ** 2 < R * R);
          F.apath = { goal, pts: r.pts, t: 1.2 };
        }
        F.apath.t -= 1 / 30;
        const pts = F.apath.pts;
        while (pts.length > 1 && Math.hypot(pts[0].x - P.x, pts[0].y - P.y) < 46) pts.shift();
        // bỏ qua điểm trung gian nếu nhìn thẳng tới điểm xa hơn
        if (pts.length) tgt = pts[Math.min(pts.length - 1, 2)] && clearLine(F, P, pts[Math.min(pts.length - 1, 2)]) ? pts[Math.min(pts.length - 1, 2)] : pts[0];
      }
      let dx = tgt.x - P.x, dy = tgt.y - P.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
      // né vật cản: trượt theo tiếp tuyến của vật cản phía trước
      for (const b of F.obstacles) {
        const ox = b.x - P.x, oy = b.y - P.y, od = Math.hypot(ox, oy) || 1;
        if (od < b.r + P.r + 60 && (ox * dx + oy * dy) / od > 0.2) {
          let tx = -oy / od, ty = ox / od;
          if (tx * dx + ty * dy < 0) { tx = -tx; ty = -ty; }
          const w = 1.6 * (1 - (od - b.r) / (P.r + 60 + 1));
          dx += tx * Math.max(0.6, w) - ox / od * 0.3; dy += ty * Math.max(0.6, w) - oy / od * 0.3;
        }
      }
      // phát hiện bị kẹt: đứng yên quá lâu thì bước ngang một lúc
      F.stuckT = (F.stuckT || 0) + 1 / 30;
      if (!F.lastPos || Math.hypot(P.x - F.lastPos.x, P.y - F.lastPos.y) > 40) { F.lastPos = { x: P.x, y: P.y }; F.stuckT = 0; }
      if (F.stuckT > 1.5 && !goal.S) { F.unstick = { a: Math.atan2(dy, dx) + (Math.random() < 0.5 ? 1.6 : -1.6), t: 0.8 }; F.stuckT = 0; F.lastPos = null; }
      if (F.unstick && F.unstick.t > 0) { F.unstick.t -= 1 / 30; dx = Math.cos(F.unstick.a); dy = Math.sin(F.unstick.a); }
      const n = Math.hypot(dx, dy) || 1;
      if (!(goal.S && nd2 < 50)) { inp.mx = dx / n; inp.my = dy / n; }
      else { P.face = Math.atan2(goal.y - P.y, goal.x - P.x); }
    }
    return inp;
  }

  function clearLine(F, a, b) {
    for (const o of F.obstacles) {
      const vx = b.x - a.x, vy = b.y - a.y, L2 = vx * vx + vy * vy || 1;
      const t = Math.max(0, Math.min(1, ((o.x - a.x) * vx + (o.y - a.y) * vy) / L2));
      if (Math.hypot(a.x + vx * t - o.x, a.y + vy * t - o.y) < o.r + 20) return false;
    }
    return true;
  }

  /* ---------- Cập nhật mỗi khung hình ---------- */
  function update(F, dt, input) {
    if (F.result || F.pendingDuel) return;
    const P = F.P, c = C();
    F.time += dt;
    if (F.auto && !input.manual) input = autoInput(F); // người chơi chạm điều khiển thì tạm điều khiển tay
    /* --- tướng người chơi --- */
    for (const k in P.buffs) { P.buffs[k].t -= dt; if (P.buffs[k].t <= 0) delete P.buffs[k]; }
    for (let i = 0; i < 4; i++) P.cds[i] = Math.max(0, P.cds[i] - dt * (P.buffs.haste ? 2 : 1));
    P.atkT = Math.max(0, P.atkT - dt); P.comboT = Math.max(0, P.comboT - dt); P.heavyCd = Math.max(0, P.heavyCd - dt);
    P.dashCd = Math.max(0, P.dashCd - dt); P.inv = Math.max(0, P.inv - dt); P.hurtT = Math.max(0, P.hurtT - dt);
    P.swing = Math.max(0, P.swing - dt); P.ultT = Math.max(0, P.ultT - dt);
    if (F.cine) { F.cine.t -= dt; if (F.cine.t <= 0) F.cine = null; }
    if (P.dashT > 0) { P.dashT -= dt; P.x += P.dvx * dt; P.y += P.dvy * dt; }
    else {
      const len = Math.hypot(input.mx, input.my);
      const spd = c.FIELD_HERO_SPEED * P.st.spd * P.st.horse * (P.buffs.haste ? 1 + P.buffs.haste.val : 1) * (P.buffs.spd ? 1.35 : 1) * (P.atkT > 0 ? 0.45 : 1);
      P.moving = len > 0.15;
      if (P.moving) { const mx = input.mx / Math.max(1, len), my = input.my / Math.max(1, len); P.x += mx * spd * dt; P.y += my * spd * dt; if (P.atkT <= 0 || P.swingK === 'spin') P.face = Math.atan2(my, mx); P.walk = (P.walk || 0) + dt * 10; }
      // tự quay về phía lính gần nhất khi đánh mà không di chuyển
      if ((input.a || input.b || input.s.some(x => x)) && !P.moving) {
        let best = null, bd = 160 * 160;
        for (const u of F.enemies) { if (u.dead) continue; const d = (u.x - P.x) ** 2 + (u.y - P.y) ** 2; if (d < bd) { bd = d; best = u; } }
        if (best) P.face = Math.atan2(best.y - P.y, best.x - P.x);
      }
      if (input.a) attackLight(F);
      if (input.b) attackHeavy(F);
      if (input.g) dash(F, input.mx, input.my);
      for (let i = 0; i < 4; i++) if (input.s[i]) useSkill(F, i);
      if (input.ult) useUlt(F);
    }
    collide(F, P, true);
    /* --- vùng chiêu --- */
    for (const z of F.zones) updateZone(F, z, dt);
    F.zones = F.zones.filter(z => !z.done);
    /* --- đạn --- */
    for (const s of F.shots) updateShot(F, s, dt);
    F.shots = F.shots.filter(s => s.life > 0);
    /* --- lính --- */
    const enemyFoes = [P, ...F.allies];
    for (const u of F.enemies) {
      if (u.dead) continue;
      u.hitT = Math.max(0, u.hitT - dt); u.slowT = Math.max(0, u.slowT - dt); u.swing = Math.max(0, u.swing - dt);
      if (u.airT > 0) u.airT -= dt;
      if (u.kbx || u.kby) { u.x += u.kbx * dt; u.y += u.kby * dt; u.kbx *= Math.pow(0.002, dt); u.kby *= Math.pow(0.002, dt); if (Math.abs(u.kbx) + Math.abs(u.kby) < 5) u.kbx = u.kby = 0; }
      soldierAI(F, u, dt, enemyFoes);
    }
    for (const u of F.allies) {
      if (u.dead) continue;
      u.hitT = Math.max(0, u.hitT - dt);
      soldierAI(F, u, dt, F.enemies);
      if (u.wind <= 0 && u.cdT > u.S.cd * 0.9) { /* vừa đánh */ }
    }
    // đồng minh đánh lính địch (đơn giản hoá: sát thương trực tiếp khi tới gần)
    separate(F);
    for (const u of F.enemies) if (!u.dead) collide(F, u);
    for (const u of F.allies) if (!u.dead) collide(F, u);
    F.enemies = F.enemies.filter(u => !u.dead);
    F.allies = F.allies.filter(u => !u.dead);
    /* --- đồn --- */
    updateOutposts(F, dt);
    /* --- tướng địch: đứng canh đồn, chạm là vào đối kháng --- */
    for (const g of F.gens) {
      if (!g.alive) continue;
      g.bob += dt; g.flash = Math.max(0, g.flash - dt);
      const d = Math.hypot(P.x - g.x, P.y - g.y);
      g.face = Math.atan2(P.y - g.y, P.x - g.x);
      if (d < 420 && !g.seen) { g.seen = true; say(F, `${g.def.name}: "Kẻ nào dám tới đây?"`, '#ffb070'); }
      if (g.boss && !F.gateOpen) continue;
      if (d < c.FIELD_DUEL_RANGE + g.r && P.ultT <= 0 && P.dashT <= 0) { F.pendingDuel = g; return; }
    }
    /* --- đồ rơi --- */
    for (const d of F.drops) {
      d.t -= dt; d.bob += dt * 4;
      const dd = Math.hypot(d.x - P.x, d.y - P.y);
      if (dd < 90) { d.x += (P.x - d.x) * dt * 6; d.y += (P.y - d.y) * dt * 6; }
      if (dd < 26) { pickup(F, d); d.t = 0; }
    }
    F.drops = F.drops.filter(d => d.t > 0);
    /* --- hiệu ứng --- */
    stepFx(F, dt);
    F.shake = Math.max(0, F.shake - dt);
  }
  function stepFx(F, dt) {
    for (const f of F.fx) { f.t -= dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= 0.92; f.vy *= 0.92; } }
    F.fx = F.fx.filter(f => f.t > 0);
    for (const t of F.texts) { t.t -= dt; t.y -= 34 * dt; }
    F.texts = F.texts.filter(t => t.t > 0);
    for (const m of F.msg) m.t -= dt;
    F.msg = F.msg.filter(m => m.t > 0);
  }
  function pickup(F, d) {
    const P = F.P;
    if (d.type === 'bun') healHero(F, 0.2);
    else if (d.type === 'wine') { F.rage = Math.min(100, F.rage + 25); txt(F, P.x, P.y - 30, '+25 Nộ', '#ff9a3a', true); }
    else if (d.type === 'gold') { const g = Math.round(TQ.CB.GOLD_BAG * (1 + F.bi * 0.2)); F.gold += g; txt(F, P.x, P.y - 30, '+' + g + ' vàng', '#ffd25a'); TQ.Audio.play('coin'); }
    else if (d.type === 'buffatk') { P.buffs.rage = { val: 0.5, t: 15 }; txt(F, P.x, P.y - 34, 'Công +50%', '#ff5a3a', true); }
    else if (d.type === 'buffspd') { P.buffs.spd = { val: 1, t: 15 }; txt(F, P.x, P.y - 34, 'Tốc độ +35%', '#5ad0ff', true); }
  }
  function separate(F) {
    const all = F.enemies.concat(F.allies);
    for (let i = 0; i < all.length; i++) {
      const a = all[i]; if (a.dead) continue;
      for (let j = i + 1; j < all.length; j++) {
        const b = all[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y, min = a.r + b.r;
        if (dx > min || dx < -min || dy > min || dy < -min) continue;
        const d = Math.hypot(dx, dy);
        if (d < min && d > 0.01) { const k = (min - d) / d * 0.5; a.x -= dx * k; a.y -= dy * k; b.x += dx * k; b.y += dy * k; }
      }
      // không đè lên tướng
      const P = F.P, dx = a.x - P.x, dy = a.y - P.y, d = Math.hypot(dx, dy), min = a.r + P.r;
      if (d < min && d > 0.01) { a.x = P.x + dx / d * min; a.y = P.y + dy / d * min; }
    }
  }
  function updateOutposts(F, dt) {
    const c = C(), P = F.P;
    for (const o of F.outposts) {
      o.spawnT -= dt;
      const dh = Math.hypot(P.x - o.x, P.y - o.y);
      if (o.side === 'e') {
        if (o.spawnT <= 0) {
          o.spawnT = c.SPAWN_EVERY[F.bi] * (o.hq ? 0.7 : 1) * rand(0.8, 1.2) * (F.hard ? 0.85 : 1);
          // đồn mất đội trưởng thì không sinh thêm quân (bản doanh và đồn có tướng vẫn sinh)
          if (dh < 1300 && F.enemies.length < c.FIELD_MAX_ENEMIES && (o.captain || o.gen || o.hq)) {
            for (let k = 0; k < c.SPAWN_GROUP[F.bi]; k++) {
              const a = rand(0, TAU);
              spawnSoldier(F, pickType(F), o.x + Math.cos(a) * o.r * 0.7, o.y + Math.sin(a) * o.r * 0.7, 'e', o);
            }
          }
        }
        // chiếm đồn: đội trưởng đã chết, không có tướng, tướng đứng trong đồn
        let inside = 0;
        if (dh < o.r) for (const u of F.enemies) if (!u.dead && (u.x - o.x) ** 2 + (u.y - o.y) ** 2 < o.r * o.r) inside++;
        o.inside = inside;
        if (!o.hq && !o.gen && !o.captain && dh < o.r && inside === 0) {
          o.cap += dt;
          if (o.cap >= c.CAPTURE_TIME) {
            o.side = 'a'; o.cap = 0; o.spawnT = 2;
            say(F, 'Đã chiếm đồn! Hồi máu và có thêm quân tiếp viện.', '#6eff8a');
            healHero(F, c.FIELD_REGEN_OUTPOST); TQ.Audio.play('capture');
            fx(F, { k: 'ring', x: o.x, y: o.y, r: o.r, c: '#6eff8a', t: 0.8, T: 0.8 });
            F.gold += 20 + F.bi * 6;
            updateObjectives(F);
          }
        } else if (!o.captain && !o.gen && dh >= o.r) o.cap = Math.max(0, o.cap - dt * 0.5);
        // tướng đã bị hạ → đồn mất đội trưởng, có thể chiếm
      } else if (o.side === 'a') {
        if (o.spawnT <= 0) { o.spawnT = 5; if (F.allies.length < c.FIELD_MAX_ALLIES) spawnSoldier(F, Math.random() < 0.7 ? 'giao' : 'kiem', o.x + rand(-40, 40), o.y + rand(-40, 40), 'a', o); }
      }
    }
  }
  function updateShot(F, s, dt) {
    if (s.delay > 0) { s.delay -= dt; if (s.k !== 'tornado') { s.x = F.P.x; s.y = F.P.y; } return; }
    s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt;
    if (s.x < 0 || s.y < 0 || s.x > F.W || s.y > F.H) { s.life = 0; return; }
    if (s.team === 'h') {
      if (s.k === 'tornado') {
        s.tt -= dt;
        eachIn(F, s.x, s.y, 140, u => { const dx = s.x - u.x, dy = s.y - u.y, d = Math.hypot(dx, dy) || 1; u.x += dx / d * 120 * dt; u.y += dy / d * 120 * dt; });
        if (s.tt <= 0) { s.tt = s.tick; eachIn(F, s.x, s.y, s.size, u => hurtUnit(F, u, s.dmg, { stun: 0.3, el: s.el, pierce: true })); }
        if (Math.random() < 0.5) fx(F, { k: 'p', x: s.x + rand(-30, 30), y: s.y + rand(-30, 30), vx: rand(-40, 40), vy: -60, c: TQ.EL[s.el][0], r: 3, t: 0.4, T: 0.4 });
        return;
      }
      eachIn(F, s.x, s.y, s.size * 0.6, u => {
        if (s.hit.has(u.uid) || s.life <= 0) return;
        s.hit.add(u.uid); hurtUnit(F, u, s.dmg, { kb: s.k === 'wave' ? 200 : 90, stun: 0.2, el: s.el, fx: s.x - s.vx, fy: s.y - s.vy });
        if (!s.pierce) s.life = 0;
      });
      if (Math.random() < 0.6) fx(F, { k: 'p', x: s.x, y: s.y, vx: -s.vx * 0.1 + rand(-30, 30), vy: -s.vy * 0.1 + rand(-30, 30), c: TQ.EL[s.el][0], r: rand(2, 4), t: 0.3, T: 0.3 });
    } else {
      // đạn địch trúng tướng hoặc lính ta
      const P = F.P;
      if (Math.hypot(P.x - s.x, P.y - s.y) < P.r + s.size) { hurtHero(F, s.dmg, null); s.life = 0; return; }
      const foes = s.team === 'e' ? F.allies : F.enemies;
      for (const u of foes) if (!u.dead && Math.hypot(u.x - s.x, u.y - s.y) < u.r + s.size) { strike(F, { atk: s.dmg }, u, 1); s.life = 0; return; }
      for (const b of F.obstacles) if (b.type !== 'water' && b.type !== 'river' && Math.hypot(b.x - s.x, b.y - s.y) < b.r * 0.8) { s.life = 0; return; }
    }
  }
  function updateZone(F, z, dt) {
    const P = F.P;
    if (z.follow) { z.x = P.x; z.y = P.y; }
    switch (z.k) {
      case 'dash':
        eachIn(F, P.x, P.y, 56, u => { if (!z.hit.has(u.uid)) { z.hit.add(u.uid); hurtUnit(F, u, z.dmg, { kb: 300, stun: 0.5, el: z.el }); } });
        z.t -= dt; if (z.t <= 0) z.done = true; break;
      case 'spin':
        z.tt -= dt; if (z.tt <= 0) { z.tt = z.tick; eachIn(F, P.x, P.y, z.r, u => hurtUnit(F, u, z.dmg, { kb: 90, stun: 0.25, el: z.el })); fx(F, { k: 'slash', x: P.x, y: P.y, a: rand(0, TAU), arc: TAU, r: z.r, c: TQ.EL[z.el][0], t: 0.2, T: 0.2 }); }
        z.t -= dt; if (z.t <= 0) z.done = true; break;
      case 'beam':
        z.tt -= dt;
        if (z.tt <= 0) {
          z.tt = z.tick; const ca = Math.cos(z.a), sa = Math.sin(z.a);
          for (const u of F.enemies) {
            if (u.dead) continue; const dx = u.x - z.x, dy = u.y - z.y, along = dx * ca + dy * sa, perp = Math.abs(-dx * sa + dy * ca);
            if (along > 0 && along < z.len && perp < z.w / 2 + u.r) hurtUnit(F, u, z.dmg, { stun: 0.2, el: z.el, pierce: true, kb: 40 });
          }
        }
        z.t -= dt; if (z.t <= 0) z.done = true; break;
      case 'strike': case 'erupt':
        z.t -= dt;
        if (z.t <= 0) {
          z.done = true;
          eachIn(F, z.x, z.y, z.r, u => hurtUnit(F, u, z.dmg, { kb: z.k === 'erupt' ? 60 : 140, air: z.k === 'erupt' ? 0.6 : 0, stun: 0.4, el: z.el, fx: z.x, fy: z.y }));
          fx(F, { k: z.k === 'strike' ? (z.el === 'thunder' || z.el === 'purple' ? 'bolt' : 'meteor') : 'pillar', x: z.x, y: z.y, r: z.r, c: TQ.EL[z.el][0], t: 0.45, T: 0.45 });
          if (Math.random() < 0.3) F.shake = Math.max(F.shake, 0.1);
        }
        break;
      case 'firepot':
        z.t -= dt;
        if (z.t <= 0) {
          z.done = true;
          if (Math.hypot(P.x - z.x, P.y - z.y) < z.r + P.r) hurtHero(F, z.dmg, null);
          for (const u of F.allies) if (Math.hypot(u.x - z.x, u.y - z.y) < z.r) strike(F, { atk: z.dmg }, u, 1);
          fx(F, { k: 'meteor', x: z.x, y: z.y, r: z.r, c: '#ff7a1a', t: 0.45, T: 0.45 });
        }
        break;
      case 'ultstep':
        z.t -= dt;
        if (z.t <= 0) { z.done = true; cast(F, z.sk, TQ.CB.FIELD_ULT_MULT * (P.st.ult || 1), P.face); F.shake = Math.max(F.shake, 0.25); }
        break;
    }
  }

  /* ---------- Sau khi đối kháng xong ---------- */
  function duelDone(F, g, won, finisher) {
    const c = C(), P = F.P;
    F.pendingDuel = null;
    if (won) {
      g.alive = false;
      if (g.post) { g.post.gen = null; g.post.captain = null; }
      F.xp += c.XP_PER_GENERAL * (1 + F.bi * 0.15) * (g.boss ? 1.6 : 1);
      F.gold += c.GOLD_PER_GENERAL * (1 + F.bi * 0.2) + (finisher ? c.GOLD_FINISHER * (1 + F.bi * 0.2) : 0);
      say(F, `Đã hạ ${g.def.name}!`, '#ffd25a');
      // chiến lợi phẩm riêng của tướng
      const lt = TQ.awardLoot(g.gid);
      if (lt) {
        F.loot.push(lt);
        say(F, `${lt.icon} Chiến lợi phẩm: ${lt.name}${lt.isNew ? '' : ' lên cấp ' + lt.lv}!`, '#ff9af0');
        fx(F, { k: 'name', x: P.x, y: P.y - 60, s: lt.icon + ' ' + lt.name, c: '#ffb0f0', t: 2.2, T: 2.2 });
        fx(F, { k: 'ring', x: P.x, y: P.y, r: 30, c: '#ff9af0', t: 0.9, T: 0.9 });
      }
      // lính quanh tướng hoảng loạn bỏ chạy
      for (const u of F.enemies) if (Math.hypot(u.x - g.x, u.y - g.y) < 400) { u.stunT = 2; }
      F.rage = Math.min(100, F.rage + 30);
      if (g.boss) { F.result = 'win'; updateObjectives(F); }
      else updateObjectives(F);
    } else {
      F.lostDuels++;
      P.hp = Math.min(P.hp, Math.max(1, Math.round(P.maxHp * c.FIELD_LOSE_DUEL_HP)));
      // đẩy lùi khỏi tướng
      const a = Math.atan2(P.y - g.y, P.x - g.x);
      P.x = g.x + Math.cos(a) * 260; P.y = g.y + Math.sin(a) * 260; collide(F, P, true);
      P.inv = 2;
      say(F, `${g.def.name} quá mạnh! Hãy hồi sức rồi quay lại.`, '#ff8080');
    }
  }

  return { create, update, duelDone, autoInput, cast, useSkill, useUlt, stepFx };
})();
