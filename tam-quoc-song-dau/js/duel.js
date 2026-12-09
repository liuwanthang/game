/* =====================================================================
   ĐỐI KHÁNG 1–1 (NHÌN NGANG, KIỂU MORTAL KOMBAT / TEKKEN)
   Logic thuần, không vẽ. Toạ độ: x ngang (0 = giữa sàn), y = độ cao (lên là dương).
   Mỗi võ sĩ đọc "ctrl" (giữ: left,right,up,down,G · vừa bấm: L,H,S[i],ult,upE)
   - Người chơi: ctrl lấy từ bàn phím / nút cảm ứng
   - Máy: ctrl do AI viết (cũng dùng để mô phỏng kiểm thử)
   Kết quả: D.done = { won, finisher, perfect }
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.Duel = (function () {
  const { clamp, rand, pick } = TQ;
  const ARENA = 560, GRAV = 2600, JUMP_V = 900, WALK = 250, HALF_W = 26, H_STAND = 96, H_CROUCH = 62;
  /* Đòn cơ bản: s/a/r = khởi động / đánh trúng / hồi · reach: tầm · zone: mid (giữa), low (thấp – phải ngồi đỡ), over (trên – phải đứng đỡ)
     hs / bs: thời gian choáng khi trúng / khi đỡ · kb: đẩy lùi · launch: hất tung · down: quật ngã */
  const MOVES = {
    L1: { s: 0.07, a: 0.07, r: 0.13, reach: 66, y0: 40, y1: 95, zone: 'mid', hs: 0.3, bs: 0.16, kb: 90 },
    L2: { s: 0.07, a: 0.07, r: 0.15, reach: 68, y0: 40, y1: 95, zone: 'mid', hs: 0.32, bs: 0.16, kb: 100 },
    L3: { s: 0.1, a: 0.09, r: 0.3, reach: 76, y0: 30, y1: 100, zone: 'mid', hs: 0.45, bs: 0.22, kb: 420 },
    H: { s: 0.18, a: 0.1, r: 0.34, reach: 92, y0: 30, y1: 105, zone: 'mid', hs: 0.5, bs: 0.25, kb: 320 },
    LH: { s: 0.13, a: 0.1, r: 0.36, reach: 74, y0: 20, y1: 120, zone: 'mid', hs: 0.6, bs: 0.25, kb: 60, launch: 860 },
    cL: { s: 0.06, a: 0.06, r: 0.14, reach: 64, y0: 0, y1: 40, zone: 'low', hs: 0.26, bs: 0.14, kb: 80 },
    cH: { s: 0.15, a: 0.1, r: 0.4, reach: 92, y0: 0, y1: 36, zone: 'low', hs: 0.5, bs: 0.25, kb: 120, down: true },
    jL: { s: 0.06, a: 0.16, r: 0.1, reach: 62, y0: -30, y1: 60, zone: 'over', hs: 0.36, bs: 0.18, kb: 80, air: true },
    jH: { s: 0.12, a: 0.14, r: 0.12, reach: 80, y0: -50, y1: 60, zone: 'over', hs: 0.5, bs: 0.22, kb: 220, air: true },
  };
  const LONG = ['dao', 'mau', 'thuong', 'kich', 'truong'];

  /* ---------- Tạo võ sĩ ---------- */
  function fighter(side, o) {
    return {
      side, name: o.name, look: o.look, el: o.el, st: o.st, maxHp: Math.round(o.st.hp * TQ.CB.DUEL_HP_MULT), hp: 0,
      rage: o.startRage || 0, skills: o.skills, ult: o.ult, isAI: !!o.ai, ai: o.ai || null, reachBonus: LONG.includes(o.look.wpn) ? 14 : 0,
      x: 0, y: 0, vx: 0, vy: 0, face: 1, state: 'idle', stT: 0, move: null, mk: '', mt: 0, hitDone: false, lastMove: '', chainT: 0,
      stunT: 0, juggle: 0, cds: [0, 0, 0, 0], buffs: {}, wins: 0, inv: 0, armor: 0, dash: null, combo: 0, comboShow: 0,
      ctrl: blankCtrl(), buf: { L: 0, H: 0 }, dirs: [], walk: 0, flash: 0, plan: [], aiT: 0, holdBlock: 0, holdDown: 0, lastDir: '',
      blocking: false, crouch: false, regenT: 0, castName: '', castT: 0, finished: false,
    };
  }
  function blankCtrl() { return { left: false, right: false, up: false, down: false, G: false, L: false, H: false, S: [false, false, false, false], ult: false, upE: false }; }

  /* opt: { hero: {name, look, el, st, skills, ult, startRage}, foe: {..., ai}, bi, playerAI (mô phỏng) } */
  function create(opt) {
    const D = {
      f: [fighter(0, opt.hero), fighter(1, opt.foe)], objs: [], fx: [], texts: [], round: 1, timer: TQ.CB.DUEL_ROUND_TIME,
      phase: 'intro', phT: 1.8, hitstop: 0, slow: 1, slowT: 0, cine: null, shake: 0, done: null, theme: opt.theme || 'plain',
      banner: null, bi: opt.bi || 0, finisher: false, perfectAll: true, time: 0, log: { pHits: 0, eHits: 0 }, flashT: 0,
    };
    D.f[0].opp = D.f[1]; D.f[1].opp = D.f[0];
    resetRound(D);
    return D;
  }
  function resetRound(D) {
    const [a, b] = D.f;
    for (const f of D.f) {
      f.hp = f.maxHp; f.y = 0; f.vx = f.vy = 0; f.state = 'idle'; f.stT = 0; f.move = null; f.stunT = 0; f.juggle = 0;
      f.cds = [0, 0, 0, 0]; f.buffs = {}; f.inv = 0; f.armor = 0; f.dash = null; f.combo = 0; f.plan = []; f.holdBlock = 0; f.dazed = false;
    }
    a.x = -210; b.x = 210; a.face = 1; b.face = -1;
    D.objs = []; D.timer = TQ.CB.DUEL_ROUND_TIME; D.phase = 'intro'; D.phT = 1.8; D.roundPerfect = true;
    D.banner = { s: 'Hiệp ' + D.round, sub: 'Chiến!', t: 1.8, T: 1.8 };
  }

  /* ---------- Tiện ích ---------- */
  const grounded = f => f.y <= 0.01 && f.state !== 'air' && f.state !== 'jump';
  const neutral = f => ['idle', 'walk', 'crouch', 'block'].includes(f.state);
  function fx(D, o) { if (D.fx.length < 500) D.fx.push(o); }
  function txt(D, x, y, s, col, big) { if (D.texts.length < 40) D.texts.push({ x, y, s: String(s), col, big, t: 0.9 }); }
  function spark(D, x, y, col, n, big) {
    for (let i = 0; i < n; i++) { const a = rand(0, Math.PI * 2), s = rand(150, big ? 620 : 380); fx(D, { k: 'p', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, c: i % 3 ? col : '#fff', r: rand(2, big ? 6 : 4), t: rand(0.2, 0.5), T: 0.5, g: 1 }); }
    fx(D, { k: 'flash', x, y, r: big ? 60 : 34, c: col, t: 0.12, T: 0.12 });
  }
  function atkOf(f) { return f.st.atk * (1 + (f.buffs.rage ? f.buffs.rage.val : 0)); }

  /* ---------- Bắt đầu đòn đánh thường ---------- */
  function startMove(f, k) {
    const m = MOVES[k];
    f.state = 'atk'; f.move = m; f.mk = k; f.mt = 0; f.hitDone = false; f.lastMove = k;
    if (!m.air) f.vx = 0;
    TQ.Audio.play(k === 'H' || k === 'cH' || k === 'LH' || k === 'jH' ? 'heavy' : 'swing');
  }

  /* ---------- Gây sát thương ---------- */
  /* o: { mult, zone, hs, bs, kb, launch, down, el, proj, unblock, stun, x (điểm va chạm) } */
  function hit(D, a, b, o) {
    if (b.inv > 0 || b.state === 'ko' || D.phase !== 'fight') return false;
    if (b.state === 'down' && !o.otg) return false;
    const C = TQ.CB;
    const canBlock = !o.unblock && (b.state === 'block' || b.state === 'bstun') && grounded(b);
    const blocked = canBlock && (o.zone === 'mid' || (o.zone === 'low' && b.crouch) || (o.zone === 'over' && !b.crouch));
    const px = o.x !== undefined ? o.x : (a.x + b.x) / 2, py = o.y !== undefined ? o.y : b.y + 60;
    const elc = TQ.EL[o.el || a.el] || TQ.EL.light;
    let mult = o.mult;
    if (b.state === 'air' || b.y > 0.01) mult *= Math.pow(C.DUEL_JUGGLE_DECAY, b.juggle);
    const r = TQ.calcDmg(atkOf(a), mult, a.st, b.st);
    let dmg = r.dmg;
    if (b.buffs.iron) dmg = Math.max(1, Math.round(dmg * (1 - b.buffs.iron.val)));
    if (blocked) {
      dmg = Math.max(1, Math.round(dmg * C.DUEL_BLOCK_TAKE));
      b.hp -= dmg; b.state = 'bstun'; b.stT = o.bs || 0.18; b.vx = -b.face * (o.kb || 100) * 0.6;
      a.rage = Math.min(100, a.rage + 1.5 * a.st.rage); b.rage = Math.min(100, b.rage + 2 * b.st.rage);
      fx(D, { k: 'shield', x: b.x + b.face * 20, y: py, c: '#9fd8ff', t: 0.18, T: 0.18 });
      TQ.Audio.play('block'); D.hitstop = Math.max(D.hitstop, 0.04);
      if (b.hp <= 0) b.hp = 1; // đỡ đòn không chết
      return true;
    }
    b.hp -= dmg; b.flash = 0.12; D.roundPerfect = D.roundPerfect && !(b.side === 0);
    if (b.side === 0) D.perfectAll = false;
    a.rage = Math.min(100, a.rage + dmg / b.maxHp * 100 * C.DUEL_RAGE_DEAL * a.st.rage);
    b.rage = Math.min(100, b.rage + dmg / b.maxHp * 100 * C.DUEL_RAGE_TAKE * b.st.rage);
    a.combo++; a.comboShow = 1.4;
    if (a.side === 0) D.log.pHits++; else D.log.eHits++;
    txt(D, b.x + rand(-10, 10), b.y + 120, dmg, r.crit ? '#ffd25a' : '#fff', r.crit || dmg > b.maxHp * 0.08);
    const big = o.launch || o.down || (o.kb || 0) > 250;
    spark(D, px, py, elc[0], big ? 14 : 8, big);
    // máu bắn nhẹ (mức 12+)
    for (let i = 0; i < (big ? 5 : 2); i++) fx(D, { k: 'p', x: px, y: py, vx: a.face * rand(60, 260), vy: rand(80, 300), c: '#c0141e', r: rand(2, 3.5), t: 0.5, T: 0.5, g: 1 });
    TQ.Audio.play(big ? 'hitbig' : 'hit');
    D.hitstop = Math.max(D.hitstop, big ? 0.1 : 0.055); D.shake = Math.max(D.shake, big ? 0.25 : 0.1);
    if (b.armor > 0 && b.hp > 0) return true; // giáp cứng khi đang ra tuyệt kỹ
    // phản ứng
    b.move = null; b.dash = null; b.plan = [];
    const dir = Math.sign(b.x - a.x) || a.face;
    if (o.stun && grounded(b)) { b.state = 'stun'; b.stT = o.stun; b.vx = 0; }
    else if (o.launch || b.y > 0.01 || b.state === 'air') {
      b.state = 'air'; b.vy = Math.max(o.launch || 420, b.vy > 0 ? 300 : 420); b.vx = dir * (o.kb || 120) * 0.5; b.y = Math.max(b.y, 1); b.juggle++;
    } else if (o.down) { b.state = 'air'; b.vy = 300; b.vx = dir * 200; b.y = 1; b.juggle++; }
    else { b.state = 'hit'; b.stT = o.hs || 0.3; b.vx = dir * (o.kb || 100); }
    if (b.hp <= 0) { b.hp = 0; koRound(D, a, b); }
    return true;
  }

  /* ---------- Chiêu thức khi đối kháng ---------- */
  function cast(D, f, sk, mult) {
    const C = TQ.CB, m = sk.dmg * C.DUEL_SKILL_MULT * (mult || 1), el = sk.el || f.el, o = f.opp, face = f.face;
    TQ.Audio.play(el === 'thunder' || el === 'purple' ? 'thunder' : el === 'fire' ? 'fire' : 'skill');
    switch (sk.tpl) {
      case 'wave': {
        const n = sk.n || 1;
        for (let i = 0; i < n; i++) D.objs.push({ k: 'wave', own: f, x: f.x + face * 40, y: 50 + (n > 1 ? (i - (n - 1) / 2) * 26 : 0), vx: face * sk.speed * 0.95, vy: 0, size: sk.size * 0.75, dmg: m, el, life: 1.6, delay: i * 0.12, zone: 'mid', kb: 260 });
        break;
      }
      case 'fan': {
        const n = Math.min(sk.n, 7);
        for (let i = 0; i < n; i++) {
          const ang = n === 1 ? 0 : (-sk.spread / 2 + sk.spread * i / (n - 1)) * 0.8;
          D.objs.push({ k: 'blade', own: f, x: f.x + face * 36, y: 60, vx: face * Math.cos(ang) * sk.speed, vy: Math.sin(ang) * sk.speed, size: 20, dmg: m * 0.75, el, life: 1.2, delay: i * 0.05, zone: 'mid', kb: 80, rot: ang });
        }
        break;
      }
      case 'dash': {
        const back = sk.dist < 0;
        f.dash = { vx: (back ? -face : face) * Math.abs(sk.dist) * 1.25 / 0.26, t: 0.26, hit: false, dmg: m, el };
        f.state = 'skill'; f.stT = 0.4; f.inv = 0.22;
        fx(D, { k: 'trail', x: f.x, y: 50, dir: back ? -face : face, len: Math.abs(sk.dist) * 1.25, c: TQ.EL[el][0], t: 0.4, T: 0.4 });
        break;
      }
      case 'spin':
        D.objs.push({ k: 'spin', own: f, r: Math.max(90, sk.r * 0.72), t: sk.dur, T: sk.dur, tick: sk.dur / sk.hits, tt: 0.02, dmg: m * 1.1, el, n: sk.hits });
        f.stT = Math.max(f.stT, sk.dur + 0.1); f.armor = Math.max(f.armor, 0.2);
        break;
      case 'quake':
        if (Math.abs(o.x - f.x) < 120 && grounded(o)) hit(D, f, o, { mult: m * 0.6, zone: 'low', down: true, kb: 200, el, x: o.x, y: 20 });
        D.objs.push({ k: 'qwave', own: f, x: f.x + face * 30, y: 0, vx: face * 560, vy: 0, size: 46, dmg: m * 0.8, el, life: sk.r / 560 * 2.4, zone: 'low', down: true, kb: 160 });
        fx(D, { k: 'qring', x: f.x, y: 0, r: 160, c: TQ.EL[el][0], t: 0.5, T: 0.5 });
        D.shake = Math.max(D.shake, 0.35);
        break;
      case 'rain': {
        const n = Math.min(8, Math.ceil(sk.n * 0.6));
        for (let i = 0; i < n; i++) {
          const x = clamp(o.x + (i === 0 ? 0 : rand(-sk.area * 0.45, sk.area * 0.45)), -ARENA + 20, ARENA - 20);
          D.objs.push({ k: 'strike', own: f, x, y: 0, delay: 0.35 + i * 0.13, t0: 0.35, dmg: m * 0.7, el, zone: 'over', w: 42 });
        }
        break;
      }
      case 'upper':
        f.vy = 760; f.y = 1; f.state = 'skill'; f.stT = 0.55; f.inv = 0.16; f.vx = face * 80;
        D.objs.push({ k: 'upper', own: f, t: 0.22, dmg: m, el, reach: Math.max(80, sk.r * 0.7), hit: false });
        fx(D, { k: 'pillarfx', x: f.x + face * 40, y: 0, c: TQ.EL[el][0], t: 0.5, T: 0.5, w: 50 });
        break;
      case 'roar':
        fx(D, { k: 'qring', x: f.x, y: 70, r: sk.r * 0.85, c: TQ.EL[el][0], t: 0.6, T: 0.6 });
        TQ.Audio.play('roar'); D.shake = Math.max(D.shake, 0.3);
        if (Math.abs(o.x - f.x) < sk.r * 0.8 && o.y < 60) hit(D, f, o, { mult: m * 0.5, zone: 'mid', unblock: true, stun: 0.35 + sk.stun * 0.45, el, x: o.x, y: 70 });
        break;
      case 'tornado':
        D.objs.push({ k: 'tornado', own: f, x: f.x + face * 50, y: 0, vx: face * sk.speed * 1.3, vy: 0, size: 54, dmg: m * 0.9, el, life: sk.dur * 1.1, tick: 0.22, tt: 0, zone: 'mid' });
        break;
      case 'pillar': {
        const n = Math.min(7, sk.n);
        for (let i = 0; i < n; i++) D.objs.push({ k: 'erupt', own: f, x: clamp(f.x + face * (70 + i * sk.gap * 0.95), -ARENA, ARENA), y: 0, delay: 0.12 + i * 0.08, t0: 0.12, dmg: m * 0.8, el, zone: 'mid', w: 40 });
        break;
      }
      case 'beam':
        D.objs.push({ k: 'beam', own: f, x: f.x + face * 30, y: 60, dir: face, len: sk.len * 1.15, w: sk.w, t: sk.dur, T: sk.dur, tick: 0.1, tt: 0.05, dmg: m * 0.75, el });
        f.stT = Math.max(f.stT, sk.dur * 0.8);
        break;
      case 'buff':
        if (sk.kind === 'heal') { const v = Math.round(f.maxHp * sk.val * 0.6); f.hp = Math.min(f.maxHp, f.hp + v); txt(D, f.x, 140, '+' + v, '#6eff8a', true); TQ.Audio.play('heal'); }
        else { f.buffs[sk.kind] = { val: sk.val, t: sk.dur }; txt(D, f.x, 150, sk.name || 'Tăng lực', TQ.EL[el][0], true); }
        fx(D, { k: 'aura', x: f.x, y: 50, c: TQ.EL[el][0], t: 0.9, T: 0.9 });
        break;
    }
  }
  function useSkill(D, f, i) {
    const sk = f.skills[i];
    if (!sk || f.cds[i] > 0 || !neutral(f) && !(f.state === 'atk' && f.mt > f.move.s + f.move.a)) return false;
    if (f.state === 'jump' || f.y > 0.01) return false;
    let cd = sk.cd * TQ.CB.DUEL_CD_MULT * (1 - (f.st.cdr || 0)); if (f.buffs.haste) cd *= 0.5;
    f.cds[i] = cd; f.state = 'skill'; f.stT = 0.38; f.move = null; f.vx = 0; f.castName = sk.name; f.castT = 1.1;
    cast(D, f, sk, 1);
    return true;
  }
  function useUlt(D, f) {
    if (f.rage < 100 || !grounded(f) || !(neutral(f) || f.state === 'atk')) return false;
    f.rage = 0; f.state = 'skill'; f.move = null; f.vx = 0;
    const u = f.ult, T = Math.max(...u.steps.map(s => s.t)) + 0.6;
    f.stT = T + 0.2; f.armor = T + 0.3;
    D.cine = { f, name: u.name, el: u.el, t: 1.1, T: 1.1 };
    TQ.Audio.play('ult');
    for (const s of u.steps) D.objs.push({ k: 'delay', own: f, sk: s, delay: s.t + 0.05 });
    return true;
  }

  /* ---------- Kết thúc hiệp ---------- */
  function koRound(D, a, b) {
    b.state = 'ko'; b.vy = 520; b.vx = Math.sign(b.x - a.x || 1) * 260; b.y = Math.max(1, b.y);
    a.wins++;
    D.phase = 'ko'; D.phT = 2.2; D.slow = 0.25; D.slowT = 1.0;
    const last = a.wins >= TQ.CB.DUEL_ROUNDS_TO_WIN;
    D.banner = { s: 'K.O.', sub: D.roundPerfect && a.side === 0 ? 'HOÀN HẢO!' : '', t: 2.2, T: 2.2, big: true };
    TQ.Audio.play('ko');
    if (last && a.side === 0) { D.phase = 'finishwait'; D.phT = 1.6; }
  }
  function timeUp(D) {
    const [p, e] = D.f;
    const w = p.hp / p.maxHp >= e.hp / e.maxHp ? p : e, l = w.opp;
    w.wins++; l.state = 'hit'; l.stT = 2;
    D.phase = 'ko'; D.phT = 2.2; D.banner = { s: 'Hết giờ', sub: w.side === 0 ? 'Bạn thắng hiệp' : 'Đối thủ thắng hiệp', t: 2.2, T: 2.2 };
    TQ.Audio.play('gong');
  }
  /* Người chơi ra đòn Kết Liễu */
  function doFinisher(D) {
    const p = D.f[0], e = D.f[1];
    D.phase = 'fin'; D.phT = 2.4; D.finisher = true;
    D.cine = { f: p, name: 'KẾT LIỄU · ' + p.ult.name, el: p.el, t: 0.9, T: 0.9 };
    p.x = e.x - 90 * Math.sign(e.x - p.x || 1); p.face = Math.sign(e.x - p.x) || 1;
    D.objs.push({ k: 'finfx', own: p, delay: 0.95 });
    TQ.Audio.play('ult');
  }

  /* ---------- AI ---------- */
  function aiThink(D, f, dt) {
    const c = f.ctrl, o = f.opp, ai = f.ai;
    c.L = c.H = c.ult = c.upE = false; c.S = [false, false, false, false];
    const fwd = f.face > 0 ? 'right' : 'left', back = f.face > 0 ? 'left' : 'right';
    // giữ đỡ
    if (f.holdBlock > 0) { f.holdBlock -= dt; c.G = true; c.down = f.holdDown > 0; c.left = c.right = false; return; }
    c.G = false; c.down = false;
    // thực hiện kế hoạch (chuỗi đòn)
    if (f.plan.length) {
      const p = f.plan[0];
      p.w = (p.w || 0) - dt;
      if (p.w > 0) return;
      if (p.a === 'L' || p.a === 'H') { if (neutral(f) || (f.state === 'atk' && f.mt > f.move.s) || f.state === 'jump') { c[p.a] = true; if (p.d) c.down = true; f.plan.shift(); if (f.plan[0]) f.plan[0].w = 0.08; } else if (!['atk', 'jump'].includes(f.state)) f.plan = []; return; }
      if (p.a === 'jump') { if (neutral(f)) { c.upE = true; c[fwd] = true; f.plan.shift(); if (f.plan[0]) f.plan[0].w = 0.22; } return; }
      f.plan.shift(); return;
    }
    f.aiT -= dt;
    if (f.aiT > 0) return;
    f.aiT = ai.react * rand(0.6, 1.3);
    c.left = c.right = false;
    if (!neutral(f)) return;
    const d = Math.abs(o.x - f.x), reach = 70 + f.reachBonus;
    // mối đe doạ
    const oAtk = o.state === 'atk' && o.move && o.mt < o.move.s + o.move.a && d < o.move.reach + o.reachBonus + 50;
    let proj = null;
    for (const ob of D.objs) if (ob.own === o && ['wave', 'blade', 'qwave', 'tornado'].includes(ob.k) && !(ob.delay > 0) && Math.sign(f.x - ob.x) === Math.sign(ob.vx) && Math.abs(f.x - ob.x) < 300) proj = ob;
    const strikeNear = D.objs.some(ob => ob.own === o && (ob.k === 'strike' || ob.k === 'erupt') && Math.abs(ob.x - f.x) < 60);
    const style = TQ.GENERALS[f.gid] ? TQ.GENERALS[f.gid].ai : 'bal';
    const blockP = ai.block * (style === 'tank' ? 1.25 : 1);
    if ((oAtk || strikeNear || (o.dash && d < 300)) && Math.random() < blockP) {
      f.holdBlock = rand(0.25, 0.5); f.holdDown = oAtk && o.move.zone === 'low' ? 1 : 0; if (strikeNear) f.holdDown = 0; c.G = true; return;
    }
    if (proj && Math.random() < blockP) {
      if (proj.k === 'qwave' || Math.random() < 0.35) { c.upE = true; c[fwd] = true; }
      else { f.holdBlock = 0.4; f.holdDown = 0; c.G = true; }
      return;
    }
    // chống đòn trên không
    if (o.y > 40 && d < 160 && Math.random() < ai.block + 0.2) {
      const ui = f.skills.findIndex((s, i) => s && s.tpl === 'upper' && f.cds[i] <= 0);
      if (ui >= 0) { c.S[ui] = true; return; }
      f.plan = [{ a: 'H' }]; return;
    }
    // tuyệt kỹ
    if (f.rage >= 100 && d < 420 && Math.random() < ai.skill + 0.25) { c.ult = true; return; }
    // chiêu
    if (Math.random() < ai.skill) {
      const opts = [];
      f.skills.forEach((s, i) => {
        if (!s || f.cds[i] > 0) return;
        const far = ['wave', 'fan', 'rain', 'beam', 'pillar', 'tornado'].includes(s.tpl), near = ['spin', 'quake', 'roar', 'upper'].includes(s.tpl);
        if (s.tpl === 'buff') { if (s.kind !== 'heal' || f.hp < f.maxHp * 0.55) opts.push(i); }
        else if (s.tpl === 'dash') { if (d > 90 && d < 420) opts.push(i); }
        else if (far && d > 140) opts.push(i), style === 'zone' && opts.push(i);
        else if (near && d < 130) opts.push(i);
        else if (far && Math.random() < 0.3) opts.push(i);
      });
      if (opts.length) { c.S[pick(opts)] = true; return; }
    }
    // di chuyển / đánh
    const want = style === 'zone' ? 260 : reach - 4;
    if (d > reach + 6) {
      if (style === 'zone' && d > 200 && d < 380) { if (Math.random() < 0.3) c[back] = true; return; }
      if (Math.random() < ai.aggr + 0.2) { c[fwd] = true; f.aiT = Math.min(f.aiT, 0.25); if (d > 180 && d < 300 && Math.random() < ai.aggr * 0.25) f.plan = [{ a: 'jump' }, { a: 'H', w: 0.25 }]; }
      else if (Math.random() < 0.3) c[back] = true;
      return;
    }
    if (d < want * 0.5 && style === 'zone' && Math.random() < 0.5) { c[back] = true; return; }
    // trong tầm: tung chuỗi đòn
    if (Math.random() < ai.aggr + 0.15) {
      const r = Math.random(), cl = ai.combo;
      if (r < 0.18) f.plan = [{ a: 'H', d: true }];
      else if (r < 0.28) f.plan = [{ a: 'L', d: true }, { a: 'L', d: true }];
      else if (cl >= 3 && r < 0.6) f.plan = [{ a: 'L' }, { a: 'L' }, { a: Math.random() < 0.5 ? 'H' : 'L' }];
      else if (cl >= 2) f.plan = [{ a: 'L' }, { a: 'L' }];
      else f.plan = [{ a: Math.random() < 0.7 ? 'L' : 'H' }];
    } else if (Math.random() < 0.4) { f.holdBlock = 0.3; c.G = true; }
  }

  /* ---------- Điều khiển một võ sĩ ---------- */
  function stepFighter(D, f, dt) {
    const c = f.ctrl, o = f.opp, C = TQ.CB;
    for (const k in f.buffs) { f.buffs[k].t -= dt; if (f.buffs[k].t <= 0) delete f.buffs[k]; }
    for (let i = 0; i < 4; i++) f.cds[i] = Math.max(0, f.cds[i] - dt * (f.buffs.haste ? 2 : 1));
    f.inv = Math.max(0, f.inv - dt); f.armor = Math.max(0, f.armor - dt); f.flash = Math.max(0, f.flash - dt);
    f.comboShow = Math.max(0, f.comboShow - dt); f.castT = Math.max(0, f.castT - dt);
    if (f.st.regen && f.hp > 0 && D.phase === 'fight') { f.regenT += dt; if (f.regenT > 1) { f.regenT = 0; f.hp = Math.min(f.maxHp, f.hp + f.maxHp * 0.004); } }
    // bộ đệm phím & lệnh hướng (↓→ / ↓←)
    if (c.L) f.buf.L = 0.18; else f.buf.L = Math.max(0, f.buf.L - dt);
    if (c.H) f.buf.H = 0.18; else f.buf.H = Math.max(0, f.buf.H - dt);
    const fwdHeld = f.face > 0 ? c.right : c.left, backHeld = f.face > 0 ? c.left : c.right;
    const dirNow = c.down ? 'd' : fwdHeld ? 'f' : backHeld ? 'b' : '';
    if (dirNow && dirNow !== f.lastDir) f.dirs.push({ d: dirNow, t: D.time });
    f.lastDir = dirNow;
    f.dirs = f.dirs.filter(x => D.time - x.t < 0.45);
    const motion = () => { const s = f.dirs.map(x => x.d).join(''); return s.endsWith('df') ? 'df' : s.endsWith('db') ? 'db' : ''; };
    if (o.state !== 'ko' && D.phase === 'fight' && f.combo && !['hit', 'air', 'stun', 'down'].includes(o.state)) f.combo = 0;

    // chiêu lướt
    if (f.dash) {
      f.dash.t -= dt; f.x += f.dash.vx * dt;
      if (!f.dash.hit && Math.abs(o.x - f.x) < 56 && o.y < 110) { f.dash.hit = true; hit(D, f, o, { mult: f.dash.dmg, zone: 'mid', kb: 360, hs: 0.55, bs: 0.25, el: f.dash.el }); }
      if (Math.random() < 0.8) fx(D, { k: 'p', x: f.x - f.face * 20, y: rand(20, 90), vx: -f.dash.vx * 0.1, vy: rand(-30, 30), c: TQ.EL[f.dash.el][0], r: rand(3, 6), t: 0.3, T: 0.3 });
      if (f.dash.t <= 0) f.dash = null;
    }

    switch (f.state) {
      case 'idle': case 'walk': case 'crouch': case 'block': {
        if (D.phase !== 'fight') { f.state = 'idle'; f.vx = 0; break; }
        f.face = Math.sign(o.x - f.x) || f.face;
        if (c.ult && useUlt(D, f)) break;
        let used = false;
        for (let i = 0; i < 4; i++) if (c.S[i] && useSkill(D, f, i)) { used = true; break; }
        if (used) break;
        if (f.buf.L || f.buf.H) {
          const mo = motion(), k = f.buf.L ? 'L' : 'H';
          const slot = mo === 'df' ? (k === 'L' ? 0 : 2) : mo === 'db' ? (k === 'L' ? 1 : 3) : -1;
          if (slot >= 0 && useSkill(D, f, slot)) { f.buf.L = f.buf.H = 0; f.dirs = []; break; }
          if (c.down) startMove(f, k === 'L' ? 'cL' : 'cH');
          else if (k === 'L') startMove(f, f.chainT > 0 && f.lastMove === 'L1' ? 'L2' : f.chainT > 0 && f.lastMove === 'L2' ? 'L3' : 'L1');
          else startMove(f, f.chainT > 0 && f.lastMove === 'L2' ? 'LH' : 'H');
          f.buf.L = f.buf.H = 0; break;
        }
        if ((c.upE || (c.up && !f.prevUp)) && !c.G) {
          f.state = 'jump'; f.vy = JUMP_V; f.y = 1; f.vx = (c.right ? 1 : c.left ? -1 : 0) * WALK * 1.05; f.airAtk = false; break;
        }
        f.crouch = c.down;
        if (c.G) { f.state = 'block'; f.vx = 0; }
        else if (c.down) { f.state = 'crouch'; f.vx = 0; }
        else if (c.left || c.right) { f.state = 'walk'; const dir = c.right ? 1 : -1; f.vx = dir * WALK * f.st.spd * (dir === f.face ? 1 : 0.75) * (f.buffs.haste ? 1.3 : 1); f.walk += dt * 9 * (dir === f.face ? 1 : -1); }
        else { f.state = 'idle'; f.vx = 0; }
        break;
      }
      case 'jump':
        if (!f.airAtk && (f.buf.L || f.buf.H)) { const k = f.buf.L ? 'jL' : 'jH'; f.buf.L = f.buf.H = 0; f.airAtk = true; const vx = f.vx, vy = f.vy; startMove(f, k); f.vx = vx; f.vy = vy; f.state = 'atk'; }
        break;
      case 'atk': {
        const m = f.move; f.mt += dt;
        if (!m.air) f.vx *= Math.pow(0.001, dt);
        if (!f.hitDone && f.mt >= m.s && f.mt <= m.s + m.a) {
          const reach = m.reach + f.reachBonus, lo = f.x + (f.face > 0 ? -12 : -reach), hi = f.x + (f.face > 0 ? reach : 12);
          const oh = o.crouch && grounded(o) ? H_CROUCH : H_STAND, y0 = f.y + m.y0, y1 = f.y + m.y1;
          if (o.x + HALF_W > lo && o.x - HALF_W < hi && o.y + oh > y0 && o.y < y1) {
            f.hitDone = true;
            hit(D, f, o, { mult: C.DUEL_MOVES[f.mk], zone: m.zone, hs: m.hs, bs: m.bs, kb: m.kb, launch: m.launch, down: m.down, x: f.x + f.face * reach * 0.7, y: f.y + (m.y0 + m.y1) / 2 });
          }
        }
        // huỷ đòn để nối chuỗi
        const canChain = f.mt > m.s + m.a * 0.5 && !m.air;
        if (canChain && (f.buf.L || f.buf.H)) {
          const mo = motion(), k = f.buf.L ? 'L' : 'H';
          const slot = mo === 'df' ? (k === 'L' ? 0 : 2) : mo === 'db' ? (k === 'L' ? 1 : 3) : -1;
          if (slot >= 0 && f.hitDone && useSkill(D, f, slot)) { f.buf.L = f.buf.H = 0; f.dirs = []; break; }
          let nk = null;
          if (k === 'L' && f.mk === 'L1') nk = 'L2'; else if (k === 'L' && f.mk === 'L2') nk = 'L3'; else if (k === 'H' && f.mk === 'L2') nk = 'LH'; else if (k === 'H' && f.mk === 'L1') nk = 'H';
          if (nk && f.hitDone) { f.buf.L = f.buf.H = 0; startMove(f, nk); break; }
        }
        if (f.hitDone) { let used = false; for (let i = 0; i < 4; i++) if (c.S[i] && f.mt > m.s + m.a && useSkill(D, f, i)) { used = true; break; } if (used) break; }
        if (m.air) { if (f.y <= 0.01 && f.mt > 0.05) { f.state = 'idle'; f.move = null; } }
        else if (f.mt >= m.s + m.a + m.r) { f.state = 'idle'; f.chainT = 0.3; f.move = null; }
        break;
      }
      case 'skill': f.stT -= dt; if (f.stT <= 0 && f.y <= 0.01) f.state = 'idle'; break;
      case 'hit': case 'bstun': f.stT -= dt; f.vx *= Math.pow(0.004, dt); if (f.stT <= 0) { f.state = 'idle'; if (f.side === 1 || f.isAI) f.aiT = Math.min(f.aiT, 0.05); } break;
      case 'stun': f.stT -= dt; if (f.stT <= 0) f.state = 'idle'; break;
      case 'down': f.stT -= dt; f.vx *= Math.pow(0.01, dt); if (f.stT <= 0) { f.state = 'getup'; f.stT = 0.35; f.inv = 0.45; f.juggle = 0; } break;
      case 'getup': f.stT -= dt; if (f.stT <= 0) f.state = 'idle'; break;
      case 'air': break;
      case 'ko': case 'win': break;
    }
    f.chainT = Math.max(0, f.chainT - dt);
    f.prevUp = c.up;
    // vật lý
    const air = f.y > 0.01 || f.vy > 0;
    if (air) {
      f.vy -= GRAV * dt * (f.state === 'air' ? 0.85 : 1); f.y += f.vy * dt;
      if (f.y <= 0) {
        f.y = 0; f.vy = 0;
        if (f.state === 'air') { f.state = 'down'; f.stT = 0.75; fx(D, { k: 'dust', x: f.x, y: 0, t: 0.4, T: 0.4 }); D.shake = Math.max(D.shake, 0.1); }
        else if (f.state === 'ko') { f.vx *= 0.3; fx(D, { k: 'dust', x: f.x, y: 0, t: 0.5, T: 0.5 }); }
        else if (f.state === 'jump' || (f.state === 'atk' && f.move && f.move.air)) { f.state = 'idle'; f.move = null; f.vx = 0; }
      }
    }
    if (!f.dash) f.x += f.vx * dt;
    if (f.state === 'ko' && f.y <= 0) f.vx *= Math.pow(0.02, dt);
    f.x = clamp(f.x, -ARENA, ARENA);
  }

  /* Đối tượng chiêu (đạn, vùng sét, cột lửa…) */
  function stepObjs(D, dt) {
    for (const ob of D.objs) {
      const f = ob.own, o = f.opp;
      if (ob.delay > 0) { ob.delay -= dt; if (ob.delay > 0) { if (ob.k === 'wave' || ob.k === 'blade') { ob.x = f.x + f.face * 40; } continue; } }
      switch (ob.k) {
        case 'delay': ob.dead = true; cast(D, f, ob.sk, TQ.CB.DUEL_ULT_MULT / TQ.CB.DUEL_SKILL_MULT); D.shake = Math.max(D.shake, 0.2); break;
        case 'finfx': {
          ob.dead = true;
          const e = D.f[1]; e.state = 'ko'; e.vy = 900; e.vx = f.face * 900; e.y = 1; e.finished = true;
          for (let i = 0; i < 4; i++) spark(D, e.x, 70 + i * 10, TQ.EL[f.el][0], 18, true);
          fx(D, { k: 'bigslash', x: e.x, y: 70, c: TQ.EL[f.el][0], t: 0.6, T: 0.6, dir: f.face });
          D.flashT = 0.35; D.shake = 0.6; TQ.Audio.play('hitbig'); TQ.Audio.play('thunder');
          D.banner = { s: 'KẾT LIỄU!', sub: '', t: 2, T: 2, big: true };
          break;
        }
        case 'wave': case 'blade': case 'qwave': case 'tornado': {
          ob.life -= dt; ob.x += ob.vx * dt; ob.y += ob.vy * dt;
          if (ob.k === 'blade' && ob.y < 0) ob.life = 0;
          if (Math.abs(ob.x) > ARENA + 80) ob.life = 0;
          // hai đạn va nhau thì triệt tiêu
          for (const q of D.objs) if (q !== ob && q.own !== f && !q.dead && ['wave', 'blade'].includes(q.k) && ['wave', 'blade'].includes(ob.k) && !(q.delay > 0) && Math.abs(q.x - ob.x) < 30 && Math.abs(q.y - ob.y) < 40) { q.dead = true; ob.life = 0; spark(D, ob.x, ob.y, '#fff', 10, false); }
          const oh = o.crouch && grounded(o) ? H_CROUCH : H_STAND, sz = ob.size * 0.5;
          const overlap = Math.abs(o.x - ob.x) < HALF_W + sz * (ob.k === 'tornado' ? 1 : 0.6) && o.y + oh > ob.y - sz && o.y < ob.y + sz;
          if (ob.k === 'tornado') {
            ob.tt -= dt;
            if (Math.abs(o.x - ob.x) < 160 && o.state !== 'ko') o.x += Math.sign(ob.x - o.x) * 90 * dt;
            if (ob.tt <= 0 && overlap) { ob.tt = ob.tick; hit(D, f, o, { mult: ob.dmg, zone: 'mid', hs: 0.28, bs: 0.15, kb: 20, el: ob.el, x: ob.x, y: o.y + 50 }); }
            if (Math.random() < 0.7) fx(D, { k: 'p', x: ob.x + rand(-26, 26), y: rand(0, 130), vx: rand(-60, 60), vy: 120, c: TQ.EL[ob.el][0], r: rand(2, 5), t: 0.4, T: 0.4 });
          } else if (overlap && !(o.inv > 0) && o.state !== 'ko') {
            hit(D, f, o, { mult: ob.dmg, zone: ob.zone, hs: 0.45, bs: 0.2, kb: ob.kb, down: ob.down, el: ob.el, x: ob.x, y: ob.y + 10 });
            ob.life = 0;
          }
          if (ob.life <= 0) ob.dead = true;
          break;
        }
        case 'spin': {
          ob.t -= dt; ob.tt -= dt;
          if (ob.tt <= 0) {
            ob.tt = ob.tick; ob.n--;
            fx(D, { k: 'arc', x: f.x, y: 55, r: ob.r, c: TQ.EL[ob.el][0], t: 0.18, T: 0.18, a0: rand(0, 6) });
            if (Math.abs(o.x - f.x) < ob.r + HALF_W && o.y < 140) hit(D, f, o, { mult: ob.dmg, zone: 'mid', hs: 0.32, bs: 0.15, kb: ob.n <= 0 ? 360 : 40, el: ob.el, x: o.x - f.face * 15, y: o.y + 55 });
            TQ.Audio.play('swing');
          }
          if (ob.t <= 0) ob.dead = true;
          break;
        }
        case 'strike': case 'erupt': {
          ob.t0 = (ob.t0 || 0); ob.done = ob.done || false;
          if (!ob.boom) {
            ob.boom = true;
            const isBolt = ob.el === 'thunder' || ob.el === 'purple' || ob.el === 'dark';
            fx(D, { k: ob.k === 'strike' ? (isBolt ? 'boltS' : 'meteorS') : 'pillarfx', x: ob.x, y: 0, c: TQ.EL[ob.el][0], t: 0.45, T: 0.45, w: ob.w });
            if (Math.abs(o.x - ob.x) < ob.w + HALF_W * 0.6 && o.state !== 'ko') hit(D, f, o, { mult: ob.dmg, zone: ob.zone, hs: 0.45, bs: 0.2, kb: 60, launch: ob.k === 'erupt' ? 620 : 0, el: ob.el, x: ob.x, y: o.y + 60 });
            if (Math.random() < 0.4) D.shake = Math.max(D.shake, 0.12);
            ob.dead = true;
          }
          break;
        }
        case 'upper':
          ob.t -= dt;
          if (!ob.hit && Math.abs(o.x - f.x) < ob.reach && o.y < f.y + 160 && o.y + 90 > f.y - 20) { ob.hit = true; hit(D, f, o, { mult: ob.dmg, zone: 'mid', launch: 950, kb: 60, el: ob.el, x: o.x, y: o.y + 60 }); }
          if (ob.t <= 0) ob.dead = true;
          break;
        case 'beam': {
          ob.t -= dt; ob.tt -= dt; ob.x = f.x + f.face * 30; ob.dir = f.face;
          if (ob.tt <= 0) {
            ob.tt = ob.tick;
            const along = (o.x - ob.x) * ob.dir;
            if (along > -HALF_W && along < ob.len && o.y < ob.y + ob.w / 2 + 10 && o.y + H_STAND > ob.y - ob.w / 2) hit(D, f, o, { mult: ob.dmg, zone: 'mid', hs: 0.25, bs: 0.12, kb: 30, el: ob.el, x: o.x - ob.dir * 20, y: ob.y });
          }
          if (ob.t <= 0) ob.dead = true;
          break;
        }
      }
    }
    D.objs = D.objs.filter(o => !o.dead);
  }

  /* Đẩy hai võ sĩ không chồng lên nhau */
  function push(D) {
    const [a, b] = D.f;
    if (a.dash || b.dash || a.state === 'ko' || b.state === 'ko') return;
    if (Math.abs(a.y - b.y) > 80) return;
    const d = b.x - a.x, min = HALF_W * 2 - 4;
    if (Math.abs(d) < min) {
      const s = Math.sign(d) || (a.face > 0 ? 1 : -1), over = (min - Math.abs(d)) / 2;
      a.x -= s * over; b.x += s * over;
      for (const f of D.f) if (Math.abs(f.x) > ARENA) { const k = Math.abs(f.x) - ARENA; f.x = Math.sign(f.x) * ARENA; f.opp.x -= Math.sign(f.x) * k; }
    }
  }

  /* ---------- Cập nhật mỗi khung hình ---------- */
  function update(D, dtReal) {
    if (D.done) return;
    // cảnh cắt tuyệt kỹ: dừng mọi thứ trừ hiệu ứng
    if (D.cine) { D.cine.t -= dtReal; stepFx(D, dtReal * 0.3); if (D.cine.t <= 0) D.cine = null; return; }
    if (D.hitstop > 0) { D.hitstop -= dtReal; stepFx(D, dtReal * 0.5); return; }
    if (D.slowT > 0) { D.slowT -= dtReal; if (D.slowT <= 0) D.slow = 1; }
    const dt = dtReal * D.slow;
    D.time += dt;
    D.shake = Math.max(0, D.shake - dtReal); D.flashT = Math.max(0, D.flashT - dtReal);
    if (D.banner) { D.banner.t -= dtReal; if (D.banner.t <= 0) D.banner = null; }
    // giai đoạn
    if (D.phase === 'intro') { D.phT -= dtReal; if (D.phT < 0.6 && !D.saidFight) { D.saidFight = true; TQ.Audio.play('fight'); } if (D.phT <= 0) { D.phase = 'fight'; D.saidFight = false; } }
    else if (D.phase === 'fight') { D.timer -= dt; if (D.timer <= 0) { D.timer = 0; timeUp(D); } }
    else if (D.phase === 'ko') {
      D.phT -= dtReal;
      if (D.phT <= 0) {
        const C = TQ.CB, [p, e] = D.f;
        if (p.wins >= C.DUEL_ROUNDS_TO_WIN || e.wins >= C.DUEL_ROUNDS_TO_WIN) {
          D.phase = 'over'; D.phT = 1.2; const won = p.wins > e.wins;
          (won ? p : e).state = 'win';
          D.banner = { s: won ? 'THẮNG!' : 'THẤT BẠI', sub: won ? e.name + ' đã bị hạ' : p.name + ' phải rút lui', t: 1.6, T: 1.6, big: true };
        } else { D.round++; resetRound(D); }
      }
    } else if (D.phase === 'finishwait') {
      // hạ gục ở hiệp quyết định: đối thủ loạng choạng, chờ Kết Liễu
      D.phT -= dtReal;
      if (D.phT <= 0) {
        const e = D.f[1]; e.state = 'stun'; e.stT = 99; e.y = 0; e.vx = e.vy = 0; e.hp = 0; e.dazed = true;
        D.phase = 'finish'; D.phT = TQ.CB.DUEL_FINISH_TIME;
        D.banner = { s: 'KẾT LIỄU HẮN!', sub: 'Bấm Vô Song (Space) hoặc chiêu bất kỳ', t: TQ.CB.DUEL_FINISH_TIME, T: TQ.CB.DUEL_FINISH_TIME };
        TQ.Audio.play('gong');
      }
    } else if (D.phase === 'finish') {
      D.phT -= dtReal;
      const c = D.f[0].ctrl;
      if (c.ult || c.S.some(x => x) || c.H) { doFinisher(D); }
      else if (D.phT <= 0) { D.phase = 'over'; D.phT = 1.2; D.f[1].state = 'ko'; D.f[1].vy = 300; D.f[1].y = 1; D.f[0].state = 'win'; D.banner = { s: 'THẮNG!', sub: '', t: 1.5, T: 1.5, big: true }; }
    } else if (D.phase === 'fin') {
      D.phT -= dtReal;
      if (D.phT <= 0) { D.phase = 'over'; D.phT = 0.8; D.f[0].state = 'win'; }
    } else if (D.phase === 'over') {
      D.phT -= dtReal;
      if (D.phT <= 0) {
        const won = D.f[0].wins > D.f[1].wins;
        D.done = { won, finisher: D.finisher, perfect: D.perfectAll && won, hpLeft: D.f[0].hp / D.f[0].maxHp };
        return;
      }
    }
    // AI
    for (const f of D.f) if (f.isAI && D.phase === 'fight') aiThink(D, f, dt);
    for (const f of D.f) {
      if (f.state === 'ko' || f.state === 'win' || (f.dazed && D.phase !== 'fin')) { stepPhysOnly(D, f, dt); continue; }
      stepFighter(D, f, dt);
    }
    push(D);
    stepObjs(D, dt);
    stepFx(D, dt);
    // xoá phím "vừa bấm" của người chơi
    if (!D.f[0].isAI) { const c = D.f[0].ctrl; c.L = c.H = c.ult = c.upE = false; c.S = [false, false, false, false]; }
  }
  function stepPhysOnly(D, f, dt) {
    f.flash = Math.max(0, f.flash - dt);
    if (f.y > 0.01 || f.vy > 0) { f.vy -= GRAV * dt * 0.85; f.y += f.vy * dt; if (f.y <= 0) { f.y = 0; f.vy = 0; fx(D, { k: 'dust', x: f.x, y: 0, t: 0.5, T: 0.5 }); } }
    f.x += f.vx * dt; if (f.y <= 0) f.vx *= Math.pow(0.02, dt);
    f.x = clamp(f.x, -ARENA - (f.finished ? 900 : 0), ARENA + (f.finished ? 900 : 0));
  }
  function stepFx(D, dt) {
    for (const f of D.fx) { f.t -= dt; if (f.vx !== undefined) { f.x += f.vx * dt; f.y += f.vy * dt; if (f.g) f.vy -= 900 * dt; f.vx *= 0.96; } }
    D.fx = D.fx.filter(f => f.t > 0);
    for (const t of D.texts) { t.t -= dt; t.y += 50 * dt; }
    D.texts = D.texts.filter(t => t.t > 0);
  }

  return { create, update, ARENA, H_STAND, H_CROUCH, MOVES, blankCtrl, useSkill, useUlt };
})();
