// ===== Auto train =====
G.auto = {
  on: false, anchor: null, returning: null, think: 0, prefer: null,
  // Bật auto tại một điểm cho trước (dùng bởi chế độ tự làm nhiệm vụ). prefer: danh sách mã quái ưu tiên
  start(anchor, prefer) {
    this.on = true; this.returning = null; this.anchor = anchor; this.prefer = prefer && prefer.length ? prefer : null;
    G.ui.refreshAuto();
  },
  // Uống bình / hồi máu. Trả về true nếu vừa dùng skill hồi máu
  sustain() {
    const P = G.P, S = G.S, A = S.auto;
    if (P.hp / P.maxHp * 100 < A.healAt && S.skills.h_heal && G.canCast('h_heal', true)) { P.pending = { skill: 'h_heal' }; return true; }
    if (P.hp / P.maxHp * 100 < A.hpAt) { const id = this.bestPotion('hp'); if (id) G.useItem(id, true); }
    if (P.mp / P.maxMp * 100 < A.mpAt) { const id = this.bestPotion('mp'); if (id) G.useItem(id, true); }
    return false;
  },
  toggle(v) {
    const P = G.P, Z = G.W.zone.Z;
    v = v == null ? !this.on : v;
    if (v && Z.town && !this.returning) { G.toast('Hãy ra bãi quái rồi bật Auto (phím Z)', 'bad'); return; }
    this.on = v;
    if (v && !this.returning) { this.anchor = { zi: G.W.zone.zi, x: P.x, y: P.y }; }
    if (!v) { this.returning = null; P.moveTo = null; this.prefer = null; }
    if (G.qa && G.qa.on) G.qa.stop(true);
    G.toast(v ? 'Bật Auto train' : 'Tắt Auto train', v ? 'good' : '');
    G.ui.refreshAuto();
  },
  bestPotion(kind) {
    const S = G.S;
    for (let t = 3; t >= 1; t--) { const id = kind + t; if (S.level >= G.CONSUMABLES[id].lvl && G.countItem(S.inv, id) > 0) return id; }
    return null;
  },
  wantsPick(d) {
    const A = G.S.auto.pick;
    if (d.type === 'gold') return A.gold;
    if (d.type === 'cargo') return true;
    if (d.type === 'stack') return d.id.startsWith('stone') ? A.stone : d.id.startsWith('hp') || d.id.startsWith('mp') ? A.potion : true;
    if (d.type === 'gear') return d.item.rarity >= A.gearRarity;
    return false;
  },
  update(dt) {
    if (!this.on) return;
    const P = G.P, S = G.S, A = S.auto, W = G.W, now = G.time;
    if (P.dead) { this.on = false; G.ui.refreshAuto(); return; }
    // hồi phục
    if (this.sustain()) return;
    if (P.pending || P.channel) return;
    // đang quay lại điểm train
    if (this.returning) return this.walkBack(dt);
    // về thành tiếp tế
    const underAttack = W.ents.some((e) => e.team === 'enemy' && e.target === P && G.targetable(e) && G.dist(P, e) < 300);
    const hpLeft = [1, 2, 3].reduce((a, t) => a + (S.level >= G.CONSUMABLES['hp' + t].lvl ? G.countItem(S.inv, 'hp' + t) : 0), 0);
    if (A.townWhenEmpty && !underAttack && !W.zone.Z.town && (hpLeft < 5 || G.freeSlots(S.inv) === 0) && !G.trade.hasLoad()) {
      if (G.countItem(S.inv, 'scroll') > 0 && !P.channel) { G.useItem('scroll', true); this.returning = { phase: 'channel' }; return; }
      this.on = false; G.toast('Hết bình máu/túi đầy và không có Phù Hồi Thành. Đã tắt Auto.', 'bad'); G.ui.refreshAuto(); return;
    }
    // buff
    if (A.buffs) for (const id in S.skills) {
      const sk = G.SKILLS[id]; if (sk.type !== 'buff') continue;
      const b = P.buffs.find((x) => x.id === id);
      if ((!b || b.until - now < 5) && G.canCast(id, true)) { G.useSkill(id, null, true); return; }
    }
    this.think -= dt; if (this.think > 0) return; this.think = 0.15;
    const anc = this.anchor;
    // mục tiêu hiện tại còn hợp lệ?
    let t = P.target;
    const attackers = W.ents.filter((e) => G.targetable(e) && e.team === 'enemy' && e.target === P && e.kind !== 'cart');
    if (!G.targetable(t) || t.team !== 'enemy' || t.kind === 'cart') t = null;
    if (t && this.prefer && !this.prefer.includes(t.mid) && t.target !== P) t = null;
    if (!t && attackers.length) t = attackers.sort((a, b) => G.dist(P, a) - G.dist(P, b))[0];
    // nhặt đồ khi không bị đánh
    if (!attackers.length) {
      let best = null, bd = 260;
      for (const d of W.drops) { if (!this.wantsPick(d)) continue; const dd = G.dist(P, d); if (dd < bd && G.dist(anc, d) < A.radius + 80) { bd = dd; best = d; } }
      if (best) { P.target = null; P.moveTo = { x: best.x, y: best.y, pick: best.id }; return; }
    }
    if (!t && this.prefer) { // ưu tiên quái của nhiệm vụ
      let bd = 1e9;
      for (const e of W.ents) {
        if (!G.targetable(e) || e.kind !== 'monster' || !this.prefer.includes(e.mid)) continue;
        if (G.dist(anc, e) > A.radius + 200) continue;
        const d = G.dist(P, e); if (d < bd) { bd = d; t = e; }
      }
    }
    if (!t) {
      let bd = 1e9;
      for (const e of W.ents) {
        if (!G.targetable(e) || e.kind !== 'monster' || e.team !== 'enemy') continue;
        if (A.avoidElite && (e.def.elite || e.def.boss) && !(this.prefer && this.prefer.includes(e.mid))) continue;
        if (G.dist(anc, e) > A.radius) continue;
        const d = G.dist(P, e); if (d < bd) { bd = d; t = e; }
      }
    }
    if (!t) {
      if (G.dist(P, anc) > 60) { P.moveTo = { x: anc.x, y: anc.y }; return; }
      // không có quái trong vùng: dời điểm train đến bãi quái gần nhất
      let near = null, nd = 1400;
      for (const e of W.ents) if (e.kind === 'monster' && G.targetable(e) && e.team === 'enemy' && !e.def.elite && !e.def.boss) { const d = G.dist(P, e); if (d < nd) { nd = d; near = e; } }
      if (near && !(this.prefer && this.prefer.some((id) => G.MONSTERS[id].elite || G.MONSTERS[id].boss))) { this.anchor = { zi: W.zone.zi, x: near.home.x, y: near.home.y }; G.toast('Không thấy quái quanh đây, dời điểm train đến bãi gần nhất'); }
      return;
    }
    P.target = t; P.moveTo = null;
    for (const id of A.attack) {
      if (!S.skills[id]) continue;
      const sk = G.SKILLS[id];
      if (sk.shape === 'aoeSelf' && G.enemiesNear(P, P.x, P.y, sk.radius).length < 1 && G.dist(P, t) > sk.radius) continue;
      if (G.canCast(id, true)) { G.useSkill(id, t, true); return; }
    }
    P.autoAttack = true;
  },
  // Sau khi về thành: bán đồ thường, mua bình, đi bộ về điểm train
  restock() {
    const S = G.S; let sold = 0;
    for (let i = 0; i < S.inv.length; i++) { const it = S.inv[i]; if (it && !it.stack && it.rarity < S.auto.pick.gearRarity) { S.gold += G.sellPrice(it); S.inv[i] = null; sold++; } }
    const tier = G.potionTier(S.level);
    const buyN = (id, want) => { const have = G.countItem(S.inv, id); const n = Math.max(0, want - have); const p = G.CONSUMABLES[id].price; const k = Math.min(n, Math.floor(S.gold / p)); if (k > 0) { G.addStack(S.inv, id, k); S.gold -= k * p; } return k; };
    const h = buyN('hp' + tier, 40), m = buyN('mp' + tier, 25), sc = buyN('scroll', 3);
    G.toast(`Tiếp tế: bán ${sold} món, mua ${h} bình HP, ${m} bình MP, ${sc} phù`, 'good');
    G.ui.refresh();
  },
  walkBack(dt) {
    const P = G.P, W = G.W, R = this.returning, anc = this.anchor;
    if (R.phase === 'channel') { if (!P.channel) { if (W.zone.Z.town) { this.restock(); R.phase = 'walk'; } else { this.returning = null; } } return; }
    if (W.zone.zi === anc.zi) {
      if (G.dist(P, anc) < 40) { this.returning = null; G.toast('Đã về điểm train, tiếp tục Auto', 'good'); return; }
      P.moveTo = { x: anc.x, y: anc.y }; return;
    }
    const dir = anc.zi > W.zone.zi ? 1 : -1;
    const portal = W.zone.portals.find((p) => p.to === W.zone.zi + dir);
    if (!portal) { this.returning = null; this.on = false; return; }
    const roadY = W.zone.Z.town ? W.zone.h / 2 : W.zone.roadY(P.x);
    if (Math.abs(P.y - roadY) > 30 && G.dist(P, portal) > 200) P.moveTo = { x: P.x + (portal.x > P.x ? 40 : -40), y: roadY };
    else P.moveTo = { x: portal.x, y: portal.y };
  },
};
