// ===== Buôn hàng: Thương nhân, Bảo tiêu, Đạo tặc =====
G.trade = {
  pack: null, cart: null, allies: [], nextAmbush: 0, waves: 0, nextHunt: 0,

  jobLv(job) { const x = G.S.job.exp[job || G.S.job.cur] || 0; let l = 1; while (l < 7 && x >= G.JOB_EXP[l]) l++; return l; },
  steps(a, b) { return Math.abs(G.ZONE_INDEX[a] - G.ZONE_INDEX[b]); },
  townOfZone() { const Z = G.W.zone.Z; return Z.town ? Z.id : null; },
  cargoCount() { const c = G.S.job.cargo; let n = 0; for (const k in c) n += c[k]; return n; },
  cargoValue() { const c = G.S.job.cargo; let v = 0; for (const k in c) v += c[k] * G.GOODS[k].base; return v; },
  hasLoad() { const J = G.S.job; return (J.cur === 'trader' && this.cargoCount() > 0) || (J.cur === 'hunter' && !!J.contract) || (J.cur === 'thief' && J.stolen && J.stolen.n > 0); },
  blocksTeleport() { return this.hasLoad(); },
  eventMul() { return G.eventActive() ? 1.5 : 1; },

  price(town, good, selling) {
    const S = G.S, g = G.GOODS[good], m = S.market[town][good] || 1;
    if (!selling) return Math.round(g.base * m * (g.town === town ? 1 : 1.6));
    if (g.town === town) return Math.round(g.base * 0.7);
    const steps = this.steps(g.town, town);
    return Math.round(g.base * (1 + 0.15 * steps) * m * this.eventMul());
  },

  register(job) {
    const S = G.S, J = S.job;
    if (!S.flags.jobs) return G.toast('Hạ Ma Rơm Vương (nhiệm vụ chính) để mở khoá nghề', 'bad');
    if (S.level < 20) return G.toast('Cần cấp 20 để làm nghề', 'bad');
    if (J.cur === job) return;
    if (this.hasLoad()) return G.toast('Hãy hoàn tất chuyến hiện tại trước', 'bad');
    if (J.cur !== 'none') { if (S.gold < 1000) return G.toast('Đổi nghề tốn 1.000 vàng', 'bad'); S.gold -= 1000; }
    J.cur = job; G.toast(`Đã trở thành ${G.JOB_NAME[job]}`, 'good'); G.ui.refresh(); G.requestSave();
  },
  quit() {
    const J = G.S.job; if (this.hasLoad()) return G.toast('Hãy hoàn tất chuyến hiện tại trước', 'bad');
    J.cur = 'none'; J.active = false; G.toast('Đã bỏ nghề'); G.ui.refresh();
  },

  // ---- Thương nhân
  buyAnimal(type) {
    const S = G.S, J = S.job, A = G.PACK_ANIMALS[type];
    if (J.cur !== 'trader') return;
    if (this.cargoCount() > 0) return G.toast('Bán hết hàng trước khi đổi thú', 'bad');
    if (this.jobLv() < A.jobLv) return G.toast(`Cần cấp Thương nhân ${A.jobLv}`, 'bad');
    if (S.gold < A.price) return G.toast('Không đủ vàng', 'bad');
    S.gold -= A.price; J.animal = { type, hp: A.hp };
    this.spawnPack(); G.toast(`Đã mua ${A.name}`, 'good'); G.ui.refresh();
  },
  spawnPack() {
    const J = G.S.job; if (!J.animal || J.cur !== 'trader') { this.pack = null; return; }
    const A = G.PACK_ANIMALS[J.animal.type], P = G.P;
    if (this.pack && G.W.ents.includes(this.pack)) return;
    this.pack = { kind: 'pack', team: 'player', id: 'pack', name: A.name, packType: J.animal.type, x: P.x - 40, y: P.y + 10, r: 16, hp: J.animal.hp, maxHp: A.hp,
      pdef: 20 + G.S.level * 3, mdef: 20 + G.S.level * 3, lv: G.S.level, cds: {}, st: {}, face: 1, walk: 0, moving: false };
    G.W.ents.push(this.pack);
  },
  capacity() { const J = G.S.job; return J.animal ? G.PACK_ANIMALS[J.animal.type].cap : 0; },
  buyGoods(good, qty) {
    const S = G.S, J = S.job, town = this.townOfZone();
    if (J.cur !== 'trader' || !town) return;
    if (!J.animal) return G.toast('Cần mua thú thồ trước', 'bad');
    if (G.GOODS[good].town !== town) return;
    if (this.cargoCount() > 0 && J.cargoFrom && J.cargoFrom !== town) return G.toast('Đang chở hàng từ thành khác', 'bad');
    qty = Math.min(qty, this.capacity() - this.cargoCount());
    if (qty <= 0) return G.toast('Thú thồ đã đầy', 'bad');
    let cost = 0; for (let i = 0; i < qty; i++) { cost += this.price(town, good); S.market[town][good] *= 1.006; }
    if (S.gold < cost) { S.market[town][good] /= Math.pow(1.006, qty); return G.toast('Không đủ vàng', 'bad'); }
    S.gold -= cost; J.cargo[good] = (J.cargo[good] || 0) + qty; J.cargoFrom = town; J.cargoCost = (J.cargoCost || 0) + cost;
    J.active = true; if (this.pack) this.pack.loaded = true;
    G.sfx('coin'); G.recalc(); G.ui.refresh(); G.requestSave();
  },
  sellGoods() {
    const S = G.S, J = S.job, town = this.townOfZone();
    if (!town || this.cargoCount() === 0) return;
    let rev = 0, n = 0;
    for (const g in J.cargo) { for (let i = 0; i < J.cargo[g]; i++) { rev += this.price(town, g, true); if (G.GOODS[g].town !== town) S.market[town][g] *= 0.99; } n += J.cargo[g]; }
    const profit = rev - (J.cargoCost || 0);
    S.gold += rev; J.cargo = {}; J.cargoCost = 0; J.cargoFrom = null; J.active = false; if (this.pack) this.pack.loaded = false;
    const ex = Math.max(0, Math.round(profit / 4)) + n * 3;
    J.exp.trader += ex; this.dismissGuards();
    G.toast(`Bán ${n} kiện hàng: ${G.fmt(rev)} vàng (lời ${G.fmt(profit)}), +${ex} EXP nghề`, profit > 0 ? 'good' : 'bad');
    if (profit > 0) G.quests.onJobDone();
    G.sfx('coin'); G.recalc(); G.ui.refresh(); G.requestSave(true);
  },
  hireGuards(n) {
    const S = G.S; const cost = n * (100 + S.level * 12);
    if (this.allies.length + n > 3) return G.toast('Tối đa 3 tiêu sư', 'bad');
    if (S.gold < cost) return G.toast('Không đủ vàng', 'bad');
    S.gold -= cost;
    for (let i = 0; i < n; i++) { const a = G.makeAlly(S.level, G.P, { name: 'Tiêu sư thuê' }); this.allies.push(a); G.W.ents.push(a); }
    S.job.guards = this.allies.length; G.toast(`Đã thuê ${n} tiêu sư (đi theo đến khi bán hàng)`, 'good'); G.ui.refresh();
  },
  dismissGuards() { for (const a of this.allies) a.dead = true, a.gone = true; this.allies = []; G.S.job.guards = 0; },

  // ---- Bảo tiêu
  acceptContract(dest) {
    const S = G.S, J = S.job, town = this.townOfZone();
    if (J.cur !== 'hunter' || !town || J.contract) return;
    const steps = this.steps(town, dest), lv = this.jobLv();
    const value = Math.round((350 + S.level * 45) * steps * (1 + lv * 0.15));
    J.contract = { from: town, to: dest, value, pct: 1, breaks: 0 };
    J.active = true; this.spawnCart(true); G.recalc();
    G.toast(`Nhận hộ tống đến ${G.TOWN_NAME[dest]}. Đi cùng đoàn xe ra cổng thành!`, 'good'); G.ui.close(); G.requestSave();
  },
  spawnCart(atTown) {
    const J = G.S.job, P = G.P; if (!J.contract) return;
    const C = J.contract;
    const lv = G.S.level;
    const hp = 600 + lv * 140;
    this.cart = { kind: 'cart', team: 'player', id: 'cart', name: 'Xe hàng', x: P.x + 50, y: P.y + 30, r: 22, hp: C.hp || hp, maxHp: hp, pdef: 30 + lv * 4, mdef: 30 + lv * 4, lv,
      cds: {}, st: {}, face: -1, walk: 0, moving: false, flagCol: '#3a7ae0', dest: C.to, speedBase: 78 };
    G.W.ents.push(this.cart);
    const g = G.makeAlly(lv, this.cart, { name: 'Tiêu sư' }); this.allies.push(g); G.W.ents.push(g);
  },
  contractDone(success) {
    const S = G.S, J = S.job, C = J.contract; if (!C) return;
    if (success) {
      const gold = Math.round(C.value * C.pct * this.eventMul()), ex = Math.round(C.value * C.pct / 3);
      S.gold += gold; J.exp.hunter += ex;
      G.toast(`Hộ tống thành công (${Math.round(C.pct * 100)}% hàng): +${G.fmt(gold)} vàng, +${ex} EXP nghề`, 'good');
      if (G.eventActive() && G.chance(0.5)) { const it = G.makeGear('any', S.level, G.chance(0.3) ? 3 : 2); if (G.addGear(S.inv, it)) G.toast(`Thưởng Đại thương đoàn: ${G.itemName(it)}`, 'good'); }
      G.quests.onJobDone();
    } else G.toast('Đoàn xe mất hết hàng. Hộ tống thất bại.', 'bad');
    J.contract = null; J.active = false;
    if (this.cart) { this.cart.dead = true; this.cart.gone = true; this.cart = null; }
    this.dismissGuards(); G.recalc(); G.ui.refresh(); G.requestSave(true);
  },

  // ---- Đạo tặc
  buyIntel() {
    const S = G.S, J = S.job; if (J.cur !== 'thief') return;
    if (this.robTarget && !this.robTarget.dead) return G.toast('Đã có một đoàn buôn đang trên đường', 'bad');
    const cost = 150 + S.level * 15; if (S.gold < cost) return G.toast('Không đủ vàng', 'bad');
    S.gold -= cost;
    const W = G.W, m = W.zone, lv = G.clamp(S.level, m.Z.lv[0], m.Z.lv[1] + 2);
    const fromLeft = Math.random() < 0.5, x = fromLeft ? 200 : m.w - 200, y = m.roadY(x);
    const hp = 900 + lv * 160;
    const cart = { kind: 'cart', team: 'enemy', id: G.uid(), name: 'Xe buôn', x, y, r: 22, hp, maxHp: hp, pdef: 30 + lv * 4, mdef: 30 + lv * 4, lv,
      cds: {}, st: {}, face: fromLeft ? 1 : -1, walk: 0, moving: false, flagCol: '#f2c230', npcDir: fromLeft ? 1 : -1, speedBase: 60, npc: true };
    W.ents.push(cart); this.robTarget = cart;
    const n = 2 + Math.floor(this.jobLv() / 2);
    for (let i = 0; i < n; i++) { const h = G.makeMonster('hunter', lv, x + G.rand(-60, 60), y + G.rand(-50, 50), null); h.temp = true; h.guardOf = cart; h.state = 'idle'; W.ents.push(h); }
    G.toast(`Tin báo: một đoàn buôn đang đi qua ${m.Z.name} (${fromLeft ? 'từ phía Tây' : 'từ phía Đông'}). Đánh bại bảo tiêu, phá xe, nhặt hàng!`, 'good');
    G.ui.close();
  },
  sellStolen() {
    const S = G.S, J = S.job; if (!J.stolen || !J.stolen.n) return G.toast('Bạn không mang hàng cướp nào');
    const gold = Math.round(J.stolen.value * this.eventMul()), ex = Math.round(J.stolen.value / 3);
    S.gold += gold; J.exp.thief += ex; J.wanted = Math.min(9, J.wanted + 1);
    G.toast(`Tiêu thụ ${J.stolen.n} kiện hàng cướp: +${G.fmt(gold)} vàng, +${ex} EXP nghề. Mức truy nã: ${J.wanted}`, 'good');
    if (G.eventActive() && G.chance(0.5)) { const it = G.makeGear('any', S.level, G.chance(0.3) ? 3 : 2); if (G.addGear(S.inv, it)) G.toast(`Thưởng Đại thương đoàn: ${G.itemName(it)}`, 'good'); }
    J.stolen = null; J.active = false; G.quests.onJobDone(); G.recalc(); G.ui.refresh(); G.requestSave(true);
  },

  // ---- Sự kiện chung
  onZoneEnter() {
    const J = G.S.job, Z = G.W.zone.Z;
    this.waves = 0; this.nextAmbush = G.time + G.rand(18, 30); this.nextHunt = G.time + G.rand(30, 50);
    this.robTarget = null;
    if (J.cur === 'trader' && J.animal) this.spawnPack();
    if (J.cur === 'hunter' && J.contract && Z.town && Z.id === J.contract.to) { this.contractDone(true); return; }
    // ghi lại mốc phục kích của xe hộ tống
    if (this.cart) this.cartMarks = [0.3, 0.7];
  },
  canLeave(portal) {
    const J = G.S.job, P = G.P, toZ = G.ZONES[portal.to];
    if (J.cur === 'thief' && J.stolen && J.stolen.n && toZ.town) { G.toast('Đang mang hàng cướp, không thể vào thành! Mang đến Sào huyệt Lục Lâm.', 'bad'); return false; }
    if (this.pack && this.pack.downed) { G.toast('Thú thồ đang kiệt sức, chờ nó đứng dậy', 'bad'); return false; }
    if (this.cart) {
      const C = J.contract, here = G.W.zone.zi, dest = G.ZONE_INDEX[C.to];
      const correct = (dest > here && portal.to === here + 1) || (dest < here && portal.to === here - 1);
      if (!correct) { G.toast('Cổng này đi ngược hướng đoàn xe', 'bad'); return false; }
      if (G.dist(this.cart, P) > 380) { G.toast('Đoàn xe còn ở xa. Hãy đi cùng xe đến cổng.', 'bad'); return false; }
    }
    return true;
  },
  carryOver() { // các thực thể đi cùng khi đổi vùng
    const list = []; if (this.pack) list.push(this.pack); if (this.cart) list.push(this.cart);
    for (const a of this.allies) if (!a.dead) list.push(a);
    return list;
  },
  onKill(e) {
    if (e.carrying) { G.spawnDrop(e.x, e.y, { type: 'cargo', n: e.carrying.n, goods: e.carrying.goods, pct: e.carrying.pct, value: e.carrying.value }); G.floatText(e.x, e.y - 50, 'Rơi túi hàng!', '#ff6', 14); }
  },
  onAllyDeath(e) {
    const J = G.S.job;
    if (e.kind === 'pack') {
      e.dead = false; e.hp = 0; e.downed = G.time + 8;
      const n = Math.ceil(this.cargoCount() / 2);
      if (n > 0) { const goods = {}; let left = n; for (const g in J.cargo) { const t = Math.min(left, J.cargo[g]); if (t) { goods[g] = t; J.cargo[g] -= t; left -= t; if (!J.cargo[g]) delete J.cargo[g]; } }
        G.spawnDrop(e.x + 10, e.y, { type: 'cargo', n, goods }); G.toast(`${e.name} kiệt sức! Rơi ${n} kiện hàng, nhặt lại trước khi đạo tặc lấy mất!`, 'bad'); }
      return;
    }
    if (e.kind === 'cart' && e.team === 'player' && J.contract) {
      const C = J.contract; const loss = Math.min(C.pct, 0.34); C.pct -= loss; C.breaks++;
      e.dead = false; e.hp = 0; e.downed = G.time + 4;
      G.spawnDrop(e.x + 10, e.y, { type: 'cargo', n: Math.max(1, Math.round(loss * 10)), pct: loss });
      G.toast(`Xe hàng bị phá! Rơi ${Math.round(loss * 100)}% hàng.`, 'bad');
      if (C.pct <= 0.01) this.contractDone(false);
      return;
    }
    if (e.kind === 'cart' && e.team === 'enemy') {
      const lv = e.lv, total = Math.round((600 + lv * 60) * (1 + this.jobLv() * 0.2));
      for (let i = 0; i < 3; i++) G.spawnDrop(e.x + G.rand(-30, 30), e.y + G.rand(-20, 20), { type: 'cargo', n: 2, value: Math.round(total / 3) });
      G.toast('Đã phá xe buôn! Nhặt hàng và mang về Sào huyệt Lục Lâm.', 'good');
      this.robTarget = null; e.gone = true;
      return;
    }
    if (e.kind === 'ally') { this.allies = this.allies.filter((a) => a !== e); G.S.job.guards = this.allies.length; }
  },
  pickCargo(d) {
    const J = G.S.job;
    if (d.goods) { // hàng của thương nhân
      if (!this.pack) return false;
      for (const g in d.goods) J.cargo[g] = (J.cargo[g] || 0) + d.goods[g];
      G.toast(`Nhặt lại ${d.n} kiện hàng`, 'good'); return true;
    }
    if (d.pct != null && J.contract) { J.contract.pct = Math.min(1, J.contract.pct + d.pct); G.toast('Thu hồi hàng cho đoàn xe', 'good'); return true; }
    if (d.value != null && J.cur === 'thief') {
      J.stolen = J.stolen || { n: 0, value: 0 }; J.stolen.n += d.n; J.stolen.value += d.value; J.active = true; G.recalc();
      G.toast(`Cướp được ${d.n} kiện hàng (trị giá ${G.fmt(d.value)})`, 'good'); this.nextHunt = G.time + 20; return true;
    }
    return false;
  },
  cargoLost(c) { if (c.pct != null && G.S.job.contract && G.S.job.contract.pct <= 0.01) this.contractDone(false); },
  onPlayerDeath() {
    const J = G.S.job;
    if (J.cur === 'trader' && this.cargoCount()) { J.cargo = {}; J.cargoCost = 0; J.active = false; G.toast('Bạn gục ngã, mất toàn bộ hàng hoá', 'bad'); }
    if (J.cur === 'thief' && J.stolen) { J.stolen = null; J.active = false; G.toast('Bạn gục ngã, mất toàn bộ hàng cướp', 'bad'); }
    if (J.contract) this.contractDone(false);
    this.dismissGuards(); if (this.pack) this.pack.loaded = false;
  },

  spawnAmbush(n, lv, near) {
    const W = G.W, P = G.P;
    for (let i = 0; i < n; i++) {
      const a = G.rand(0, 6.28), d = G.rand(300, 420);
      const x = G.clamp(near.x + Math.cos(a) * d, 40, W.zone.w - 40), y = G.clamp(near.y + Math.sin(a) * d, 60, W.zone.h - 40);
      const t = G.makeMonster(i % 3 === 2 ? 'thief_archer' : 'thief', lv, x, y, null);
      t.temp = true; t.aggressive = true; t.state = 'chase'; W.ents.push(t);
    }
    G.toast('Đạo tặc phục kích!', 'bad'); G.sfx('alarm');
    G.vfx.push({ type: 'alert', x: P.x, y: P.y - 70, t: 0, dur: 1.2 });
  },
  spawnHunters(n, lv) {
    const W = G.W, P = G.P;
    for (let i = 0; i < n; i++) {
      const a = G.rand(0, 6.28), x = G.clamp(P.x + Math.cos(a) * 420, 40, W.zone.w - 40), y = G.clamp(P.y + Math.sin(a) * 380, 60, W.zone.h - 40);
      const h = G.makeMonster('hunter', lv, x, y, null); h.temp = true; h.state = 'chase'; h.target = P; W.ents.push(h);
    }
    G.toast('Bảo tiêu truy bắt đạo tặc!', 'bad'); G.sfx('alarm');
  },

  update(dt) {
    const S = G.S, J = S.job, W = G.W, Z = W.zone.Z, P = G.P, now = G.time;
    // Thị trường hồi về mức gốc
    this._mk = (this._mk || 0) + dt;
    if (this._mk > 10) { this._mk = 0; for (const t in S.market) for (const g in S.market[t]) S.market[t][g] = G.lerp(S.market[t][g], 1, 0.05); }
    if (J.wanted > 0) { J.wantedT = (J.wantedT || 0) + dt; if (J.wantedT > 600) { J.wantedT = 0; J.wanted--; } }
    // Thú thồ
    const pk = this.pack;
    if (pk) {
      if (pk.downed) { if (now > pk.downed) { pk.downed = 0; pk.hp = Math.round(pk.maxHp * 0.3); } }
      else {
        G.updateStatus(pk, dt);
        const d = G.dist(pk, P);
        if (d > 600) { pk.x = P.x - 30; pk.y = P.y + 10; }
        if (d > 55) G.moveToward(pk, P.x, P.y, dt, Math.max(P.speedNow || 150, 120) * 1.05, 45); else pk.moving = false;
        pk.hp = Math.min(pk.maxHp, pk.hp + pk.maxHp * 0.005 * dt);
      }
      if (J.animal) J.animal.hp = pk.hp;
      pk.loaded = this.cargoCount() > 0;
    }
    // Xe hộ tống
    const ct = this.cart;
    if (ct) {
      if (ct.downed) { if (now > ct.downed) { ct.downed = 0; ct.hp = Math.round(ct.maxHp * 0.4); } }
      else {
        G.updateStatus(ct, dt);
        J.contract.hp = ct.hp;
        const C = J.contract, here = W.zone.zi, dest = G.ZONE_INDEX[C.to];
        const dir = dest > here ? -1 : 1; // -1: đi sang trái (cổng tới vùng zi+1)
        const portal = W.zone.portals.find((p) => p.to === (dest > here ? here + 1 : here - 1));
        const pd = G.dist(ct, P);
        const enemiesNear = G.enemiesNear(ct, ct.x, ct.y, 200).length > 0;
        if (pd > 380 || enemiesNear) { ct.moving = false; ct.waiting = pd > 380; }
        else {
          ct.waiting = false;
          const tx = Z.town ? (dir < 0 ? ct.x - 60 : ct.x + 60) : ct.x + dir * 60;
          const ty = Z.town ? W.zone.h / 2 : W.zone.roadY(G.clamp(tx, 0, W.zone.w));
          G.moveToward(ct, tx, ty, dt, ct.speedBase, 2);
          if (portal && G.dist(ct, portal) < 50 && pd < 380) { G.changeZone(portal.to, portal.side); return; }
        }
        // phục kích theo tiến độ
        if (!Z.town && this.cartMarks && this.cartMarks.length) {
          const prog = dir < 0 ? 1 - ct.x / W.zone.w : ct.x / W.zone.w;
          if (prog >= this.cartMarks[0]) {
            this.cartMarks.shift();
            const lv = G.clamp(S.level, Z.lv[0], Z.lv[1] + 2);
            this.spawnAmbush(2 + Math.floor(this.jobLv() / 2) + (G.eventActive() ? 1 : 0), lv, ct);
          }
        }
      }
    }
    // Xe buôn NPC (mục tiêu của đạo tặc)
    const rt = this.robTarget;
    if (rt && !rt.dead && !rt.gone) {
      G.updateStatus(rt, dt);
      const tx = rt.x + rt.npcDir * 60;
      G.moveToward(rt, tx, W.zone.roadY(G.clamp(tx, 0, W.zone.w)), dt, rt.speedBase, 2);
      if (rt.x < 40 || rt.x > W.zone.w - 40) { rt.gone = true; rt.dead = true; this.robTarget = null; G.toast('Đoàn buôn đã đi khỏi vùng này', 'bad'); }
      for (const e of W.ents) if (e.guardOf === rt && !e.dead && e.state === 'idle') { e.home = { x: rt.x, y: rt.y }; if (G.dist(e, rt) > 70) G.moveToward(e, rt.x + G.rand(-40, 40), rt.y + G.rand(-30, 30), dt, e.speed, 10); }
      if (rt.hp < rt.maxHp) for (const e of W.ents) if (e.guardOf === rt && !e.dead && e.state === 'idle') { e.state = 'chase'; e.target = P; }
    }
    if (Z.town) return;
    // Phục kích thương nhân
    if (J.cur === 'trader' && this.cargoCount() > 0 && now > this.nextAmbush && this.waves < 3) {
      this.waves++; this.nextAmbush = now + G.rand(35, 60);
      const v = this.cargoValue(); const lv = G.clamp(S.level, Z.lv[0], Z.lv[1] + 2);
      if (Math.random() < 0.55 + Math.min(0.35, v / 8000)) this.spawnAmbush(Math.min(6, 2 + Math.floor(v / 1500)) + (G.eventActive() ? 1 : 0), lv, P);
    }
    // Truy bắt đạo tặc
    const carryingStolen = J.cur === 'thief' && J.stolen && J.stolen.n > 0;
    if ((carryingStolen || J.wanted >= 3) && now > this.nextHunt) {
      this.nextHunt = now + (carryingStolen ? G.rand(35, 55) : G.rand(90, 150));
      const lv = G.clamp(S.level, Z.lv[0], Z.lv[1] + 2);
      this.spawnHunters(carryingStolen ? 2 + Math.floor(J.wanted / 3) : 2, lv);
    }
  },
};

G.eventActive = () => G.S && G.S.event && G.S.playTime < G.S.event.until;
G.updateEvent = function () {
  const S = G.S, E = S.event;
  if (S.playTime >= E.next && !G.eventActive()) {
    E.until = S.playTime + 600; E.next = S.playTime + 600 + 30 * 60;
    G.toast('ĐẠI THƯƠNG ĐOÀN khởi hành! Trong 10 phút: lợi nhuận buôn, thưởng hộ tống, hàng cướp và tỉ lệ rơi đồ ×1,5', 'event');
    G.sfx('alarm');
  }
};
