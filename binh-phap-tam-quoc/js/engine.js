/* =====================================================================
 * BINH PHÁP TAM QUỐC — engine.js
 * Logic trận đánh thuần (không vẽ): tạo quân, tìm đường, tính sát thương,
 * mưu kế, vật phẩm, lượt, điều kiện thắng/thua và AI.
 * Chạy được cả trong trình duyệt lẫn Node (để mô phỏng/kiểm thử).
 * ===================================================================== */
var BP = (globalThis.BP = globalThis.BP || {});

(function () {
  const CB = BP.CB;
  const E = (BP.Engine = {});
  const key = (x, y) => y * 100 + x;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const R = () => (E.rand ? E.rand() : Math.random());
  E.key = key;

  /* -------------------------------------------------------------------
   * 1. CHỈ SỐ TƯỚNG
   * ----------------------------------------------------------------- */
  // Tính chỉ số gốc của một tướng phe ta theo cấp + trang bị
  E.generalStats = function (gid, rec) {
    const g = BP.GENERALS[gid];
    const c = BP.CLASSES[g.cls];
    const lv = rec.lv;
    const st = {};
    for (const k of ['hp', 'mp', 'atk', 'def', 'int', 'agi']) {
      let v = (c.b[k] + c.g[k] * (lv - 1)) * ((g.m && g.m[k]) || 1);
      if (lv >= CB.PROMOTE_LV) v *= 1 + CB.PROMOTE_BONUS;
      st[k] = v;
    }
    st.mov = c.mov;
    st.crit = c.crit || 0;
    const eq = rec.eq || {};
    for (const slot of ['w', 'a', 'x']) {
      const it = eq[slot] && BP.ITEMS[eq[slot]];
      if (!it || !it.s) continue;
      for (const k in it.s) st[k] = (st[k] || 0) + it.s[k];
    }
    for (const k of ['hp', 'mp', 'atk', 'def', 'int', 'agi']) st[k] = Math.max(1, Math.round(st[k]));
    if (g.cls === 'dan') st.mp = 0;
    st.rng = (lv >= CB.PROMOTE_LV && c.proRng ? c.proRng : c.rng).slice();
    st.clsName = lv >= CB.PROMOTE_LV ? c.pro : c.name;
    st.tac = (g.tac || []).filter((t) => lv >= t[1]).map((t) => t[0]);
    return st;
  };

  function applyStats(u, st) {
    const hpLost = u.mhp ? u.mhp - u.hp : 0;
    const mpLost = u.mmp ? u.mmp - u.mp : 0;
    u.mhp = st.hp;
    u.mmp = st.mp;
    u.hp = Math.max(1, st.hp - hpLost);
    u.mp = Math.max(0, st.mp - mpLost);
    for (const k of ['atk', 'def', 'int', 'agi', 'mov', 'crit']) u[k] = st[k];
    u.rng = st.rng;
    u.clsName = st.clsName;
    if (st.tac) u.tac = st.tac;
  }

  // Tạo quân phe ta từ bản ghi lưu
  E.makeGeneral = function (gid, rec) {
    const g = BP.GENERALS[gid];
    const u = {
      uid: 0, side: 'me', gid, name: g.name, cls: g.cls, lv: rec.lv, exp: rec.exp || 0,
      lord: !!g.lord, pas: g.pas, look: g.look, fac: 'me', st: {}, acted: false, expGain: 0,
    };
    applyStats(u, E.generalStats(gid, rec));
    u.hp = u.mhp;
    u.mp = u.mmp;
    u.eq = Object.assign({}, rec.eq || {});
    return u;
  };

  // Tạo quân địch
  E.makeEnemy = function (cls, lv, mult, opt) {
    opt = opt || {};
    const c = BP.CLASSES[cls];
    const u = { uid: 0, side: 'foe', cls, lv, exp: 0, st: {}, acted: false, fac: opt.fac, pas: null };
    let m = mult * (opt.mult || 1);
    let hpm = opt.hpMult || 1;
    if (opt.boss) { m *= CB.BOSS_MULT; hpm *= CB.BOSS_HP; }
    else if (opt.named) { m *= CB.NAMED_MULT; hpm *= CB.NAMED_HP; }
    for (const k of ['hp', 'mp', 'atk', 'def', 'int', 'agi']) {
      let v = (c.b[k] + c.g[k] * (lv - 1)) * m;
      if (k === 'hp') v *= hpm;
      u[k] = Math.max(1, Math.round(v));
    }
    u.mhp = u.hp; u.mmp = u.mp;
    u.mov = c.mov; u.crit = (c.crit || 0) + (opt.boss ? 6 : 0);
    u.rng = (lv >= CB.PROMOTE_LV && c.proRng ? c.proRng : c.rng).slice();
    u.clsName = lv >= CB.PROMOTE_LV ? c.pro : c.name;
    u.name = opt.name || u.clsName;
    u.named = !!opt.named; u.boss = !!opt.boss;
    u.look = opt.look || null;
    u.ai = opt.ai || 'hold';
    if (opt.tac) u.tac = opt.tac.slice();
    else if (cls === 'muu') u.tac = BP.ENEMY_TACTICS.filter((t) => lv >= t[1]).map((t) => t[0]);
    else u.tac = [];
    if (u.tac.length && u.mmp < 20) { u.mmp = Math.max(u.mmp, 20 + lv); u.mp = u.mmp; }
    return u;
  };

  /* -------------------------------------------------------------------
   * 2. TẠO TRẬN
   * ----------------------------------------------------------------- */
  // Đọc bản đồ ký tự → ô địa hình + danh sách điểm đặt quân
  E.parseMap = function (b) {
    const H = b.map.length, W = b.map[0].length;
    const tiles = [], marks = [];
    for (let y = 0; y < H; y++) {
      const row = [];
      for (let x = 0; x < W; x++) {
        const ch = b.map[y][x] || '.';
        if (BP.TERRAIN[ch]) row.push(ch);
        else { row.push(null); marks.push({ ch, x, y }); }
      }
      tiles.push(row);
    }
    // ô có quân: lấy địa hình đi được phổ biến nhất xung quanh
    for (const m of marks) {
      const cnt = {};
      let best = '.', bc = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dy) continue;
        const r = tiles[m.y + dy];
        const t = r && r[m.x + dx];
        if (!t || BP.TERRAIN[t].cost >= 99) continue;
        cnt[t] = (cnt[t] || 0) + 1;
        if (cnt[t] > bc) { bc = cnt[t]; best = t; }
      }
      tiles[m.y][m.x] = best;
    }
    return { W, H, tiles, marks };
  };

  // Khởi tạo trận: roster = [{gid, rec}] theo thứ tự đã chọn
  E.createBattle = function (b, roster) {
    const pm = E.parseMap(b);
    const mult = BP.enemyMult(b.idx, b.challenge);
    const hard = b.challenge || b.idx > CB.EASY_BATTLES;
    const s = {
      bid: b.id, W: pm.W, H: pm.H, tiles: pm.tiles, units: [], nextUid: 1,
      turn: 1, phase: 'me', over: null, mult,
      goldEarned: 0, drops: [], lost: 0, rein: [], xTile: null, spawn: [],
    };
    const P = pm.marks.filter((m) => m.ch === 'P');
    const Rpts = pm.marks.filter((m) => m.ch === 'R');
    s.spawn = Rpts.map((m) => [m.x, m.y]);
    const X = pm.marks.find((m) => m.ch === 'X');
    if (X) s.xTile = [X.x, X.y];
    // phe ta: Lưu Bị đứng ô P cuối cùng (thường ở phía sau, an toàn hơn)
    const order = roster.slice();
    const lordIdx = order.findIndex((r) => BP.GENERALS[r.gid].lord);
    const slots = P.slice();
    if (lordIdx >= 0) {
      const lr = order.splice(lordIdx, 1)[0];
      const slot = slots.pop();
      E.addUnit(s, E.makeGeneral(lr.gid, lr.rec), slot.x, slot.y);
    }
    order.forEach((r, i) => {
      const slot = slots[i];
      if (slot) E.addUnit(s, E.makeGeneral(r.gid, r.rec), slot.x, slot.y);
    });
    // xe dân
    const N = pm.marks.find((m) => m.ch === 'N');
    if (N && b.npc) {
      const u = E.makeEnemy(b.npc.cls, Math.max(1, b.lv - 2), 1.6, { name: b.npc.name });
      u.side = 'me'; u.fac = 'me'; u.npc = true; u.ai = null;
      E.addUnit(s, u, N.x, N.y);
    }
    // phe địch
    let gi = 0;
    const hpExtra = hard ? CB.ENEMY_HP_EXTRA_HARD : 1;
    for (const m of pm.marks) {
      const cls = BP.ENEMY_LETTERS[m.ch];
      if (cls) {
        const lv = Math.max(1, b.lv + ((m.x * 7 + m.y * 3) % 3) - 1);
        E.addUnit(s, E.makeEnemy(cls, lv, mult, { fac: b.fac, ai: b.ai, hpMult: hpExtra }), m.x, m.y);
      } else if (m.ch === 'G' && b.gens && b.gens[gi]) {
        const g = b.gens[gi++];
        E.addUnit(s, E.makeEnemy(g.cls, b.lv + (g.lvAdd || 2), mult, { fac: b.fac, ai: g.ai || b.ai, named: true, name: g.name, look: g.look, tac: g.tac, hpMult: hpExtra }), m.x, m.y);
      } else if (m.ch === 'B' && b.boss) {
        const g = b.boss;
        const u = E.makeEnemy(g.cls, b.lv + (g.lvAdd || 3), mult, { fac: b.fac, ai: g.ai || 'guard', boss: true, name: g.name, look: g.look, tac: g.tac, mult: g.mult, hpMult: hpExtra });
        E.addUnit(s, u, m.x, m.y);
        s.bossUid = u.uid;
      }
    }
    s.reinLeft = (b.rein || []).map((r) => ({ t: r.t, u: r.u }));
    E.startPhase(s, 'me', []);
    return s;
  };

  E.addUnit = function (s, u, x, y) {
    u.uid = s.nextUid++;
    u.x = x; u.y = y;
    u.dx = x; u.dy = y; // vị trí hiển thị (cho hoạt ảnh)
    u.dhp = u.hp;
    s.units.push(u);
    return u;
  };

  E.battleDef = (s) => BP.BATTLE_BY_ID[s.bid];
  E.unitAt = (s, x, y) => s.units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
  E.byUid = (s, id) => s.units.find((u) => u.uid === id) || null;
  E.alive = (s, side) => s.units.filter((u) => u.hp > 0 && (!side || u.side === side));
  E.inside = (s, x, y) => x >= 0 && y >= 0 && x < s.W && y < s.H;
  E.terrain = (s, x, y) => BP.TERRAIN[s.tiles[y][x]];
  E.dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

  /* -------------------------------------------------------------------
   * 3. CHỈ SỐ HIỆU LỰC (cộng buff, đặc kỹ)
   * ----------------------------------------------------------------- */
  function buffSum(u, stat) {
    let v = 0;
    const st = u.st || {};
    if (st[stat + 'Up']) v += st[stat + 'Up'].v;
    if (st[stat + 'Down']) v += st[stat + 'Down'].v;
    if (stat !== 'mov' && st.allUp) v += st.allUp.v;
    return v;
  }
  function adjacent(s, u, pred) {
    return s.units.some((o) => o !== u && o.hp > 0 && o.side === u.side && E.dist(o, u) === 1 && pred(o));
  }
  E.eff = function (s, u, stat) {
    let v = u[stat] * (1 + buffSum(u, stat));
    if (stat === 'atk' && u.pas === 'cuongchien' && u.hp < u.mhp * 0.5) v *= 1.25;
    if ((stat === 'atk' || stat === 'def') && u.pas === 'hove' && adjacent(s, u, (o) => o.gid === 'luubi' || o.gid === 'quanvu')) v *= 1.15;
    if (stat === 'def' && u.side === 'me' && !u.lord && adjacent(s, u, (o) => o.pas === 'nhanduc')) v *= 1.1;
    return v;
  };
  E.effMov = function (s, u) {
    if (u.st.root) return 0;
    return u.mov + (u.st.movUp ? u.st.movUp.v : 0);
  };
  // Tầm đánh khi đứng tại (x,y)
  E.attackRange = function (s, u, x, y) {
    if (BP.CLASSES[u.cls].noAttack) return null;
    let [a, b] = u.rng;
    if (u.cls === 'cung' || u.cls === 'xe') {
      if (E.terrain(s, x == null ? u.x : x, y == null ? u.y : y).rangeUp) b += 1;
      if (u.pas === 'bachbo') b += 1;
    }
    return [a, b];
  };
  E.canAttackFrom = function (s, u, x, y, t) {
    const r = E.attackRange(s, u, x, y);
    if (!r) return false;
    const d = Math.abs(x - t.x) + Math.abs(y - t.y);
    return d >= r[0] && d <= r[1];
  };

  /* -------------------------------------------------------------------
   * 4. TÍNH SÁT THƯƠNG VẬT LÝ
   * ----------------------------------------------------------------- */
  E.calcPhys = function (s, a, d, counter) {
    const atk = E.eff(s, a, 'atk');
    const td = E.terrain(s, d.x, d.y);
    const def = E.eff(s, d, 'def') * (1 + td.def);
    let dmg = (CB.DMG_K * atk * atk) / (atk + def);
    const adv = BP.ADV[a.cls] && BP.ADV[a.cls][d.cls];
    const dis = BP.ADV[d.cls] && BP.ADV[d.cls][a.cls];
    if (adv) dmg *= CB.ADV_MULT;
    if (counter) dmg *= CB.COUNTER_MULT;
    if (a.pas === 'thietky' && !counter) dmg *= 1.15;
    const agiA = E.eff(s, a, 'agi'), agiD = E.eff(s, d, 'agi');
    let hit = CB.HIT_BASE + (agiA - agiD) * CB.HIT_AGI - td.eva - (d.pas === 'thuongthang' ? 15 : 0);
    hit = Math.round(clamp(hit, CB.HIT_MIN, CB.HIT_MAX));
    let crit = CB.CRIT_BASE + (a.crit || 0) + (agiA - agiD) * CB.CRIT_AGI + (a.pas === 'vothanh' ? 15 : 0);
    if (counter) crit *= 0.5;
    crit = Math.round(clamp(crit, 0, 60));
    return { dmg: Math.max(1, Math.round(dmg)), hit, crit, adv: !!adv, dis: !!dis };
  };

  // Có phản đòn được không (d bị a đánh từ khoảng cách dist)
  E.canCounter = function (s, d, a) {
    if (d.hp <= 0 || d.st.stun || d.st.confuse) return false;
    const r = E.attackRange(s, d, d.x, d.y);
    if (!r) return false;
    const dist = E.dist(a, d);
    if (BP.CLASSES[d.cls].noCounterNear && dist < 2) return false;
    return dist >= r[0] && dist <= r[1];
  };

  // Dự báo trận đánh (khi a đứng ở vị trí hiện tại)
  E.forecast = function (s, a, d) {
    const fa = E.calcPhys(s, a, d, false);
    const res = { a: fa, d: null, kill: fa.dmg >= d.hp };
    if (E.canCounter(s, d, a)) res.d = E.calcPhys(s, d, a, true);
    return res;
  };

  /* -------------------------------------------------------------------
   * 5. KINH NGHIỆM & LÊN CẤP
   * ----------------------------------------------------------------- */
  E.gainExp = function (s, u, amt, ev) {
    if (u.side !== 'me' || !u.gid || u.lv >= CB.LEVEL_CAP) return;
    amt = Math.round(clamp(amt, CB.EXP_MIN, CB.EXP_MAX));
    u.exp += amt;
    u.expGain += amt;
    while (u.exp >= CB.EXP_PER_LEVEL && u.lv < CB.LEVEL_CAP) {
      u.exp -= CB.EXP_PER_LEVEL;
      const oldTac = (u.tac || []).slice();
      const oldMhp = u.mhp;
      u.lv++;
      applyStats(u, E.generalStats(u.gid, { lv: u.lv, eq: u.eq }));
      u.hp = Math.min(u.mhp, u.hp + (u.mhp - oldMhp));
      const learned = u.tac.filter((t) => oldTac.indexOf(t) < 0);
      ev.push({ k: 'lvup', u: u.uid, lv: u.lv, learned, promo: u.lv === CB.PROMOTE_LV });
    }
    if (u.lv >= CB.LEVEL_CAP) u.exp = 0;
  };
  function expFor(a, d, kill) {
    let e = CB.EXP_HIT + (d.lv - a.lv) * CB.EXP_LV_DIFF;
    if (kill) e += CB.EXP_KILL + (d.boss ? CB.EXP_BOSS : d.named ? CB.EXP_BOSS / 2 : 0);
    return e;
  }

  /* -------------------------------------------------------------------
   * 6. THỰC HIỆN ĐÒN ĐÁNH
   * ----------------------------------------------------------------- */
  function strike(s, a, d, counter, ev) {
    const f = E.calcPhys(s, a, d, counter);
    const r = { k: 'hit', a: a.uid, d: d.uid, counter, dmg: 0, miss: false, crit: false, kill: false, adv: f.adv };
    if (R() * 100 >= f.hit) {
      r.miss = true;
      ev.push(r);
      return r;
    }
    let dmg = f.dmg * (1 + (R() * 2 - 1) * CB.DMG_RAND);
    if (R() * 100 < f.crit) { dmg *= CB.CRIT_MULT; r.crit = true; }
    dmg = Math.max(1, Math.round(dmg));
    d.hp = Math.max(0, d.hp - dmg);
    r.dmg = dmg;
    r.kill = d.hp <= 0;
    if (!r.kill && a.pas === 'uychan' && R() < 0.25 && !d.boss) { d.st.stun = { t: 1 }; r.stun = true; }
    ev.push(r);
    wake(s, d);
    E.gainExp(s, a, expFor(a, d, r.kill), ev);
    if (r.kill) onKill(s, a, d, ev);
    return r;
  }

  E.attack = function (s, a, d) {
    const ev = [];
    a.acted = true;
    strike(s, a, d, false, ev);
    if (d.hp > 0 && a.pas === 'lienchau' && R() < 0.3) strike(s, a, d, false, ev);
    if (d.hp > 0 && a.hp > 0 && E.canCounter(s, d, a)) strike(s, d, a, true, ev);
    E.checkEnd(s);
    return ev;
  };

  function wake(s, u) {
    if (u.side !== 'foe' || u.active) return;
    u.active = true;
    for (const o of s.units) if (o.side === 'foe' && o.hp > 0 && E.dist(o, u) <= 3 && o.ai === 'hold') o.active = true;
  }

  function onKill(s, killer, d, ev) {
    ev.push({ k: 'die', u: d.uid });
    if (d.side === 'foe') {
      s.goldEarned += Math.round(CB.GOLD_PER_KILL * d.lv * (d.boss ? 6 : d.named ? 3 : 1));
      // rơi đồ: chủ tướng chắc chắn, tướng có tên 60%, lính thường 6%
      const chance = d.boss ? 1 : d.named ? 0.6 : 0.06;
      if (R() < chance) {
        const b = E.battleDef(s);
        const tier = Math.min(4, (b.ch || 5) + (d.boss ? 1 : 0));
        const pool = Object.keys(BP.ITEMS).filter((k) => {
          const it = BP.ITEMS[k];
          return it.tier > 0 && it.tier <= tier && (d.boss || d.named ? it.type !== 'con' : it.type === 'con');
        });
        if (pool.length) {
          const id = pool[Math.floor(R() * pool.length)];
          s.drops.push(id);
          ev.push({ k: 'drop', u: d.uid, item: id });
        }
      }
    } else {
      s.lost++;
    }
  }

  /* -------------------------------------------------------------------
   * 7. MƯU KẾ
   * ----------------------------------------------------------------- */
  E.tacCost = function (u, id) {
    const t = BP.TACTICS[id];
    return u.pas === 'ngoalong' ? Math.ceil(t.mp * 0.75) : t.mp;
  };
  E.tacRange = function (u, id) {
    const r = BP.TACTICS[id].rng.slice();
    if (u.pas === 'phuongso' && r[1] > 0 && BP.TACTICS[id].side === 'foe') r[1] += 1;
    return r;
  };
  // Các ô chịu ảnh hưởng khi thi triển tại (tx,ty)
  E.tacArea = function (s, id, tx, ty) {
    const t = BP.TACTICS[id];
    const out = [[tx, ty]];
    if (t.area) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (E.inside(s, tx + dx, ty + dy)) out.push([tx + dx, ty + dy]);
    return out;
  };
  E.tacTargets = function (s, u, id, tx, ty) {
    const t = BP.TACTICS[id];
    const wantSide = t.side === 'foe' ? (u.side === 'me' ? 'foe' : 'me') : u.side;
    const list = [];
    for (const [x, y] of E.tacArea(s, id, tx, ty)) {
      const o = E.unitAt(s, x, y);
      if (o && o.side === wantSide && !(o.npc && t.side === 'foe' && false)) list.push(o);
    }
    return list;
  };
  // Ước tính hiệu quả mưu kế lên một mục tiêu (dùng cho dự báo + AI)
  E.calcTac = function (s, u, id, d) {
    const t = BP.TACTICS[id];
    const int = E.eff(s, u, 'int');
    if (t.kind === 'dmg') {
      const tint = E.eff(s, d, 'int');
      let dmg = (CB.MAG_K * t.pow * int * int) / (int + tint * CB.MAG_DEF_INT);
      const td = E.terrain(s, d.x, d.y);
      dmg /= 1 + td.def * 0.5;
      if (t.elem === 'fire') { if (td.id === 'forest') dmg *= 1.3; if (td.id === 'ship') dmg *= 1.5; }
      if (t.elem === 'water' && nearWater(s, d.x, d.y)) dmg *= 1.3;
      if (t.elem === 'rock' && E.terrain(s, u.x, u.y).id === 'hill') dmg *= 1.4;
      if (u.pas === 'ngoalong') dmg *= 1.15;
      const r = { dmg: Math.max(1, Math.round(dmg)) };
      if (t.status) r.chance = statusChance(s, u, d, t);
      return r;
    }
    if (t.kind === 'heal') {
      let h = t.pow * (int * 1.6 + 20);
      if (u.pas === 'hieutam') h *= 1.3;
      if (u.side === 'foe') h *= CB.ENEMY_HEAL;
      return { heal: Math.round(h) };
    }
    if (t.kind === 'status' || t.kind === 'debuff') return { chance: statusChance(s, u, d, t) };
    return {};
  };
  function nearWater(s, x, y) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (E.inside(s, x + dx, y + dy) && s.tiles[y + dy][x + dx] === '~') return true;
    }
    return false;
  }
  function statusChance(s, u, d, t) {
    let c = (t.chance || 80) + (E.eff(s, u, 'int') - E.eff(s, d, 'int')) * 0.8;
    if (u.pas === 'phuongso') c += 15;
    if (d.boss) c *= 0.5;
    return Math.round(clamp(c, 5, 95));
  }

  E.castTactic = function (s, u, id, tx, ty) {
    const t = BP.TACTICS[id];
    const ev = [];
    u.mp -= E.tacCost(u, id);
    u.acted = true;
    const targets = E.tacTargets(s, u, id, tx, ty);
    const fx = { k: 'tac', u: u.uid, id, x: tx, y: ty, area: E.tacArea(s, id, tx, ty), hits: [] };
    ev.push(fx);
    let support = false;
    for (const d of targets) {
      const c = E.calcTac(s, u, id, d);
      const h = { d: d.uid };
      if (t.kind === 'dmg') {
        const dmg = Math.max(1, Math.round(c.dmg * (1 + (R() * 2 - 1) * CB.DMG_RAND)));
        d.hp = Math.max(0, d.hp - dmg);
        h.dmg = dmg;
        h.kill = d.hp <= 0;
        if (!h.kill && t.status && R() * 100 < c.chance) { d.st[t.status] = { t: t.status === 'poison' ? 3 : 1 }; h.status = t.status; }
        wake(s, d);
        fx.hits.push(h);
        E.gainExp(s, u, expFor(u, d, h.kill), ev);
        if (h.kill) onKill(s, u, d, ev);
      } else if (t.kind === 'heal') {
        const before = d.hp;
        d.hp = Math.min(d.mhp, d.hp + c.heal);
        h.heal = d.hp - before;
        if (t.cleanse) cleanse(d);
        fx.hits.push(h);
        support = true;
      } else if (t.kind === 'buff') {
        if (t.stat === 'all') { d.st.atkUp = { v: t.val, t: 3 }; d.st.defUp = { v: t.val, t: 3 }; }
        else d.st[t.stat + 'Up'] = { v: t.val, t: t.stat === 'mov' ? 2 : 3 };
        h.buff = t.stat;
        fx.hits.push(h);
        support = true;
      } else {
        // debuff / status
        if (R() * 100 < c.chance) {
          if (t.kind === 'debuff') d.st[t.stat + 'Down'] = { v: t.val, t: 3 };
          else d.st[t.status] = { t: t.status === 'root' ? 2 : 1 };
          h.status = t.kind === 'debuff' ? t.stat + 'Down' : t.status;
        } else h.miss = true;
        wake(s, d);
        fx.hits.push(h);
        E.gainExp(s, u, CB.EXP_SUPPORT, ev);
      }
    }
    if (support) E.gainExp(s, u, CB.EXP_SUPPORT, ev);
    E.checkEnd(s);
    return ev;
  };
  function cleanse(d) {
    for (const k of ['poison', 'stun', 'confuse', 'root', 'atkDown', 'defDown']) delete d.st[k];
  }

  /* -------------------------------------------------------------------
   * 8. VẬT PHẨM TIÊU HAO
   * ----------------------------------------------------------------- */
  E.useItem = function (s, u, itemId, d) {
    const it = BP.ITEMS[itemId];
    const ev = [];
    u.acted = true;
    const h = { d: d.uid };
    if (it.heal) { const b = d.hp; d.hp = Math.min(d.mhp, d.hp + Math.round(d.mhp * it.heal)); h.heal = d.hp - b; }
    if (it.mp) { const b = d.mp; d.mp = Math.min(d.mmp, d.mp + it.mp); h.mp = d.mp - b; }
    if (it.cleanse) cleanse(d);
    if (it.buff) { d.st[it.buff + 'Up'] = { v: 0.25, t: 3 }; h.buff = it.buff; }
    ev.push({ k: 'item', u: u.uid, item: itemId, hits: [h] });
    E.gainExp(s, u, CB.EXP_SUPPORT / 2, ev);
    return ev;
  };

  /* -------------------------------------------------------------------
   * 9. TÌM ĐƯỜNG
   * ----------------------------------------------------------------- */
  E.moveCost = function (u, ch) {
    const t = BP.TERRAIN[ch];
    if (t.cost >= 99) return 99;
    return BP.CLASSES[u.cls].ky && t.costKy ? t.costKy : t.cost;
  };
  // Các ô đi tới được: trả về Map key -> {x,y,c,p(prev key)} và mảng ô đứng được
  E.reach = function (s, u, movOverride) {
    const mov = movOverride != null ? movOverride : E.effMov(s, u);
    const occ = {};
    for (const o of s.units) if (o.hp > 0) occ[key(o.x, o.y)] = o;
    const map = new Map();
    map.set(key(u.x, u.y), { x: u.x, y: u.y, c: 0, p: -1 });
    const open = [map.get(key(u.x, u.y))];
    while (open.length) {
      open.sort((a, b) => a.c - b.c);
      const cur = open.shift();
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = cur.x + dx, ny = cur.y + dy;
        if (!E.inside(s, nx, ny)) continue;
        const o = occ[key(nx, ny)];
        if (o && o.side !== u.side) continue;
        const c = cur.c + E.moveCost(u, s.tiles[ny][nx]);
        if (c > mov) continue;
        const k = key(nx, ny);
        const prev = map.get(k);
        if (prev && prev.c <= c) continue;
        const node = { x: nx, y: ny, c, p: key(cur.x, cur.y) };
        map.set(k, node);
        open.push(node);
      }
    }
    const stops = [];
    for (const n of map.values()) {
      const o = occ[key(n.x, n.y)];
      if (!o || o === u) stops.push(n);
    }
    return { map, stops };
  };
  E.pathTo = function (rc, x, y) {
    const path = [];
    let n = rc.map.get(key(x, y));
    while (n) { path.unshift([n.x, n.y]); n = n.p >= 0 ? rc.map.get(n.p) : null; }
    return path;
  };
  // Bản đồ khoảng cách (theo điểm di chuyển của u) từ các ô đích, bỏ qua quân
  E.distField = function (s, u, goals) {
    const D = new Map();
    const open = [];
    for (const [x, y] of goals) { D.set(key(x, y), 0); open.push([x, y, 0]); }
    while (open.length) {
      open.sort((a, b) => a[2] - b[2]);
      const [x, y, c] = open.shift();
      if (c > (D.get(key(x, y)) ?? 1e9)) continue;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = x + dx, ny = y + dy;
        if (!E.inside(s, nx, ny)) continue;
        // chi phí đi VÀO ô (x,y) từ (nx,ny) xấp xỉ bằng chi phí ô hiện tại
        const mc = E.moveCost(u, s.tiles[ny][nx]);
        if (mc >= 99) continue;
        const nc = c + mc;
        if (nc < (D.get(key(nx, ny)) ?? 1e9)) { D.set(key(nx, ny), nc); open.push([nx, ny, nc]); }
      }
    }
    return D;
  };

  E.moveUnit = function (s, u, x, y) {
    u.x = x; u.y = y;
    u.moved = true;
    E.checkEnd(s);
  };

  /* -------------------------------------------------------------------
   * 10. LƯỢT
   * ----------------------------------------------------------------- */
  // Bắt đầu pha của một phe: hồi binh, trúng độc, hồi mưu lực, choáng
  E.startPhase = function (s, side, ev) {
    s.phase = side;
    for (const u of s.units) {
      if (u.hp <= 0 || u.side !== side) continue;
      u.acted = false; u.moved = false; u.skip = false;
      const t = E.terrain(s, u.x, u.y);
      let heal = 0;
      if (t.heal) heal += t.heal;
      if (u.pas === 'nhanduc') heal += 0.08;
      if (heal && u.hp < u.mhp) {
        const b = u.hp;
        u.hp = Math.min(u.mhp, u.hp + Math.round(u.mhp * heal));
        ev.push({ k: 'regen', u: u.uid, amt: u.hp - b });
      }
      if (u.st.poison) {
        const d = Math.max(1, Math.round(u.mhp * CB.POISON_PCT));
        u.hp = Math.max(1, u.hp - d);
        ev.push({ k: 'poison', u: u.uid, dmg: d });
      }
      u.mp = Math.min(u.mmp, u.mp + CB.MP_REGEN + (u.cls === 'muu' ? 2 : 0));
      if (u.st.stun || u.st.confuse) {
        u.skip = true; u.acted = true;
        ev.push({ k: 'skip', u: u.uid, why: u.st.stun ? 'stun' : 'confuse' });
        delete u.st.stun; delete u.st.confuse;
      }
    }
  };
  // Kết thúc pha: giảm thời gian các hiệu ứng của phe đó
  E.endPhase = function (s, side) {
    for (const u of s.units) {
      if (u.hp <= 0 || u.side !== side) continue;
      for (const k of Object.keys(u.st)) {
        if (k === 'stun' || k === 'confuse') continue;
        u.st[k].t--;
        if (u.st[k].t <= 0) delete u.st[k];
      }
    }
  };
  // Người chơi kết thúc lượt → chuyển sang pha địch
  E.toFoePhase = function (s) {
    const ev = [];
    E.endPhase(s, 'me');
    E.startPhase(s, 'foe', ev);
    E.checkEnd(s);
    return ev;
  };
  // Hết pha địch → sang lượt mới, viện binh xuất hiện
  E.toNextTurn = function (s) {
    const ev = [];
    E.endPhase(s, 'foe');
    s.turn++;
    const b = E.battleDef(s);
    for (const r of s.reinLeft) {
      if (r.t !== s.turn) continue;
      let i = 0;
      for (const ch of r.u) {
        const cls = BP.ENEMY_LETTERS[ch];
        const pt = s.spawn.length ? s.spawn[i++ % s.spawn.length] : null;
        if (!pt) continue;
        const spot = freeNear(s, pt[0], pt[1]);
        if (!spot) continue;
        const u = E.makeEnemy(cls, b.lv, s.mult, { fac: b.fac, ai: 'aggr', hpMult: b.challenge || b.idx > CB.EASY_BATTLES ? CB.ENEMY_HP_EXTRA_HARD : 1 });
        u.active = true;
        E.addUnit(s, u, spot[0], spot[1]);
        ev.push({ k: 'spawn', u: u.uid });
      }
    }
    s.reinLeft = s.reinLeft.filter((r) => r.t > s.turn);
    E.startPhase(s, 'me', ev);
    E.checkEnd(s);
    return ev;
  };
  function freeNear(s, x, y) {
    for (let r = 0; r < 4; r++) {
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.abs(dx) + Math.abs(dy) !== r) continue;
        const nx = x + dx, ny = y + dy;
        if (!E.inside(s, nx, ny) || E.terrain(s, nx, ny).cost >= 99 || E.unitAt(s, nx, ny)) continue;
        return [nx, ny];
      }
    }
    return null;
  }

  /* -------------------------------------------------------------------
   * 11. THẮNG / THUA
   * ----------------------------------------------------------------- */
  E.objectiveText = function (b) {
    switch (b.win) {
      case 'rout': return 'Tiêu diệt toàn bộ quân địch';
      case 'boss': return 'Hạ chủ tướng ' + (b.boss ? b.boss.name : '');
      case 'survive': return 'Giữ vững ' + b.turns + ' lượt' + (b.bossWins ? ' (hoặc hạ ' + b.boss.name + ')' : '');
      case 'escape': return 'Đưa ' + (b.who === 'npc' ? 'xe dân' : BP.GENERALS[b.who].name) + ' tới ô X';
      case 'stopFlee': return 'Hạ ' + b.boss.name + ' trước khi hắn chạy tới ô X';
    }
    return '';
  };
  E.loseText = function (s, b) {
    const parts = [];
    if (s.units.some((u) => u.lord)) parts.push('Lưu Bị rút lui');
    if (b.win === 'escape' && b.who === 'npc') parts.push('mất xe dân');
    else if (b.win === 'escape' && !BP.GENERALS[b.who].lord) parts.push(BP.GENERALS[b.who].name + ' rút lui');
    if (b.win === 'stopFlee') parts.push(b.boss.name + ' chạy thoát');
    if (b.win !== 'survive') parts.push('quá ' + b.limit + ' lượt');
    return parts.join(' · ') || 'Toàn quân rút lui';
  };
  E.whoUnit = function (s, b) {
    if (b.win !== 'escape') return null;
    return s.units.find((u) => (b.who === 'npc' ? u.npc : u.gid === b.who)) || null;
  };
  E.checkEnd = function (s) {
    if (s.over) return s.over;
    const b = E.battleDef(s);
    const me = s.units.filter((u) => u.side === 'me');
    const foes = E.alive(s, 'foe');
    const lord = me.find((u) => u.lord);
    const boss = s.bossUid ? E.byUid(s, s.bossUid) : null;
    // --- thua ---
    if (lord && lord.hp <= 0) return (s.over = 'lose');
    if (me.some((u) => u.npc && u.hp <= 0)) return (s.over = 'lose');
    if (!me.some((u) => u.hp > 0 && !u.npc)) return (s.over = 'lose');
    const who = E.whoUnit(s, b);
    if (who && who.hp <= 0) return (s.over = 'lose');
    if (b.win === 'stopFlee' && boss && boss.hp > 0 && s.xTile && boss.x === s.xTile[0] && boss.y === s.xTile[1]) return (s.over = 'lose');
    // --- thắng ---
    if (b.win === 'escape' && who && s.xTile && who.x === s.xTile[0] && who.y === s.xTile[1]) return (s.over = 'win');
    if ((b.win === 'boss' || b.win === 'stopFlee' || b.bossWins) && boss && boss.hp <= 0) return (s.over = 'win');
    if (!foes.length && b.win !== 'escape') return (s.over = 'win');
    if (b.win === 'survive' && s.turn > b.turns) return (s.over = 'win');
    if (b.win !== 'survive' && s.turn > b.limit) return (s.over = 'lose');
    return null;
  };
  // Số sao: [thắng, không tướng nào rút lui, trong số lượt par]
  E.stars = function (s) {
    const b = E.battleDef(s);
    return [s.over === 'win' ? 1 : 0, s.over === 'win' && s.lost === 0 ? 1 : 0, s.over === 'win' && s.turn <= b.par ? 1 : 0];
  };

  /* -------------------------------------------------------------------
   * 12. AI (dùng cho quân địch và nút Auto của phe ta)
   * ----------------------------------------------------------------- */
  function isActive(s, u) {
    if (u.side === 'me' || u.ai === 'aggr' || u.ai === 'flee') return true;
    if (u.ai === 'guard') return false; // chủ tướng giữ vị trí, chỉ đánh ai tới gần
    if (u.active) return true;
    // 'hold': tỉnh dậy khi quân ta tới đủ gần
    const near = s.units.some((o) => o.hp > 0 && o.side === 'me' && E.dist(o, u) <= u.mov + u.rng[1] + 1);
    if (near) wake(s, u);
    return !!u.active;
  }

  // Ước tính sát thương mà phe địch có thể gây ra vào mỗi ô (cho Auto phe ta)
  E.threatMap = function (s, side) {
    const T = new Map();
    for (const f of s.units) {
      if (f.hp <= 0 || f.side === side || f.skip || BP.CLASSES[f.cls].noAttack) continue;
      const rc = E.reach(s, f);
      const seen = new Set();
      // tầm xa nhất: đánh thường hoặc mưu kế gây sát thương
      let tacMax = 0;
      for (const t of f.tac || []) if (BP.TACTICS[t].kind === 'dmg' && f.mp >= E.tacCost(f, t)) tacMax = Math.max(tacMax, E.tacRange(f, t)[1]);
      for (const st of rc.stops) {
        const r = E.attackRange(s, f, st.x, st.y).slice();
        if (tacMax > r[1]) { r[1] = tacMax; r[0] = 1; }
        for (let dy = -r[1]; dy <= r[1]; dy++) for (let dx = -r[1]; dx <= r[1]; dx++) {
          const d = Math.abs(dx) + Math.abs(dy);
          if (d < r[0] || d > r[1]) continue;
          const k = key(st.x + dx, st.y + dy);
          if (!seen.has(k)) seen.add(k);
        }
      }
      const mag = f.tac && f.tac.some((t) => BP.TACTICS[t].kind === 'dmg') && f.int > f.atk;
      for (const k of seen) {
        if (!T.has(k)) T.set(k, []);
        T.get(k).push(mag ? { int: E.eff(s, f, 'int'), mag: true } : { atk: E.eff(s, f, 'atk') });
      }
    }
    return T;
  };

  // Lên kế hoạch cho một quân: {x,y, act}
  // act: {t:'atk', d:uid} | {t:'tac', id, x, y} | null
  E.plan = function (s, u, ctx) {
    ctx = ctx || {};
    if (u.hp <= 0 || u.acted || u.skip) return null;
    const b = E.battleDef(s);
    const active = isActive(s, u);
    const rc = active ? E.reach(s, u) : { stops: [{ x: u.x, y: u.y, c: 0 }], map: new Map([[key(u.x, u.y), { x: u.x, y: u.y, c: 0, p: -1 }]]) };
    const foeSide = u.side === 'me' ? 'foe' : 'me';
    const foes = s.units.filter((o) => o.hp > 0 && o.side === foeSide);
    const allies = s.units.filter((o) => o.hp > 0 && o.side === u.side);
    const ox = u.x, oy = u.y;
    let best = { score: -1e9, x: u.x, y: u.y, act: null };
    const threat = ctx.threat;
    const isFlee = u.ai === 'flee' && s.xTile;
    const xGoal = s.xTile && ((u.side === 'me' && b.win === 'escape' && (b.who === 'npc' ? u.npc : u.gid === b.who)) || isFlee);
    const field = E.distField(s, u, xGoal ? [s.xTile] : foes.map((f) => [f.x, f.y]));
    const curDist = field.get(key(u.x, u.y)) ?? 999;

    for (const st of rc.stops) {
      u.x = st.x; u.y = st.y;
      const td = E.terrain(s, st.x, st.y);
      let base = td.def * CB.AI_TERRAIN + (td.heal && u.hp < u.mhp * 0.7 ? 8 : 0);
      // Auto phe ta: tránh ô quá nguy hiểm
      if (threat) {
        // ước tính sát thương sẽ nhận nếu đứng ở ô này
        const list = threat.get(key(st.x, st.y)) || [];
        const def = E.eff(s, u, 'def') * (1 + td.def), int = E.eff(s, u, 'int');
        let est = 0;
        for (const a of list) {
          est += a.mag ? (CB.MAG_K * 1.2 * a.int * a.int) / (a.int + int * CB.MAG_DEF_INT) : (CB.DMG_K * a.atk * a.atk) / (a.atk + def);
        }
        let pen = est >= u.hp ? 0.9 * u.mhp + 120 : est * 0.35;
        if (u.lord || u.npc) pen *= 3;
        base -= pen * CB.AUTO_RISK / 0.6;
      }
      // tiến về mục tiêu (ô X hoặc quân địch)
      const dHere = field.get(key(st.x, st.y)) ?? 999;
      const prog = (curDist - dHere) * (xGoal ? 14 : 2);
      if (xGoal) base += prog + (dHere === 0 ? 1000 : 0);

      // --- đánh thường ---
      if (!BP.CLASSES[u.cls].noAttack && !(isFlee && dHere > 0 && prog > 0)) {
        for (const f of foes) {
          if (!E.canAttackFrom(s, u, st.x, st.y, f)) continue;
          const fc = E.forecast(s, u, f);
          const exp = (fc.a.dmg * fc.a.hit) / 100 * (1 + fc.a.crit / 200);
          const kill = fc.a.dmg >= f.hp;
          let sc = Math.min(exp, f.hp) + (kill ? CB.AI_KILL_BONUS * f.mhp * (fc.a.hit / 100) + 25 : 0);
          if (f.lord) sc *= CB.AI_LORD_BONUS;
          if (f.npc) sc *= 1.3;
          if (f.boss) sc *= 1.2;
          if (fc.d && !kill) sc -= (fc.d.dmg * fc.d.hit) / 100 * CB.AI_COUNTER_FEAR * (u.lord ? 3 : 1);
          sc += base + 5;
          if (sc > best.score) best = { score: sc, x: st.x, y: st.y, act: { t: 'atk', d: f.uid } };
        }
      }
      // --- mưu kế ---
      for (const id of u.tac || []) {
        const t = BP.TACTICS[id];
        if (u.mp < E.tacCost(u, id)) continue;
        const [r0, r1] = E.tacRange(u, id);
        const cands = t.side === 'foe' ? foes : allies;
        const tried = new Set();
        for (const c of cands) {
          // thử ô mục tiêu tại chính quân đó và (nếu là vùng) các ô bên cạnh
          const centers = t.area ? [[c.x, c.y], [c.x + 1, c.y], [c.x - 1, c.y], [c.x, c.y + 1], [c.x, c.y - 1]] : [[c.x, c.y]];
          for (const [cx, cy] of centers) {
            if (!E.inside(s, cx, cy)) continue;
            const kk = key(cx, cy);
            if (tried.has(kk)) continue;
            tried.add(kk);
            const dd = Math.abs(cx - st.x) + Math.abs(cy - st.y);
            if (dd < r0 || dd > r1) continue;
            const tg = E.tacTargets(s, u, id, cx, cy);
            if (!tg.length) continue;
            let sc = 0;
            for (const d of tg) {
              const e = E.calcTac(s, u, id, d);
              if (t.kind === 'dmg') {
                sc += Math.min(e.dmg, d.hp) + (e.dmg >= d.hp ? CB.AI_KILL_BONUS * d.mhp + 25 : 0);
                if (d.lord) sc *= 1.2;
              } else if (t.kind === 'heal') {
                const miss = d.mhp - d.hp;
                if (miss > d.mhp * 0.3) sc += Math.min(e.heal, miss) * 1.1 + (d.lord ? 20 : 0);
              } else if (t.kind === 'buff') {
                const k = t.stat === 'all' ? 'atkUp' : t.stat + 'Up';
                const near = foes.some((f) => E.dist(f, d) <= 5);
                if (!d.st[k] && near && t.stat !== 'mov') sc += 18;
              } else {
                const k = t.kind === 'debuff' ? t.stat + 'Down' : t.status;
                if (!d.st[k]) sc += (e.chance / 100) * (d.boss ? 45 : 22) * (t.area ? 1 : 1);
              }
            }
            sc -= E.tacCost(u, id) * 0.6;
            if (sc <= 0) continue;
            sc += base + 4;
            if (sc > best.score) best = { score: sc, x: st.x, y: st.y, act: { t: 'tac', id, x: cx, y: cy } };
          }
        }
      }
      // --- chỉ di chuyển ---
      if (active) {
        const sc = base + (xGoal ? 0 : prog) - (xGoal ? 0 : dHere * 0.05);
        if (sc > best.score) best = { score: sc, x: st.x, y: st.y, act: null };
      }
    }
    u.x = ox; u.y = oy;
    // không có gì đáng làm và không hoạt động → đứng yên
    if (!active && !best.act) return { x: u.x, y: u.y, act: null };
    return best;
  };

  // Thực thi kế hoạch ngay (không hoạt ảnh) — dùng cho mô phỏng
  E.execPlan = function (s, u, p) {
    let ev = [];
    if (!p) { u.acted = true; return ev; }
    if (p.x !== u.x || p.y !== u.y) E.moveUnit(s, u, p.x, p.y);
    if (s.over) { u.acted = true; return ev; }
    if (p.act && p.act.t === 'atk') {
      const d = E.byUid(s, p.act.d);
      if (d && d.hp > 0 && E.canAttackFrom(s, u, u.x, u.y, d)) ev = E.attack(s, u, d);
    } else if (p.act && p.act.t === 'tac') {
      ev = E.castTactic(s, u, p.act.id, p.act.x, p.act.y);
    }
    u.acted = true;
    return ev;
  };

  // Thứ tự hành động: quân đánh xa / mưu sĩ trước, Lưu Bị sau cùng
  E.actOrder = function (s, side) {
    return s.units
      .filter((u) => u.hp > 0 && u.side === side && !u.acted && !u.skip)
      .sort((a, b) => (a.lord ? 1 : 0) - (b.lord ? 1 : 0) || (b.rng[1] - a.rng[1]) || (b.mov - a.mov));
  };

  /* -------------------------------------------------------------------
   * 13. LƯU / NẠP TRẠNG THÁI TRẬN
   * ----------------------------------------------------------------- */
  E.serialize = function (s) {
    return JSON.stringify(s);
  };
  E.deserialize = function (str) {
    const s = JSON.parse(str);
    for (const u of s.units) { u.dx = u.x; u.dy = u.y; u.dhp = u.hp; }
    return s;
  };
})();
