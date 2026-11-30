// ===== Dẫn đường giữa các vùng + chế độ tự làm nhiệm vụ =====
G.tpFee = (fromZi, toZi) => 40 * Math.abs(toZi - fromZi) * Math.max(1, Math.floor(G.S.level / 5));

// Đưa thực thể ra chỗ trống gần nhất (khi bị kẹt giữa các vật cản)
G.unstick = function (e, ang) {
  const m = G.W.zone;
  const free = (x, y) => x > 30 && y > 40 && x < m.w - 30 && y < m.h - 30 && !m.obstacles.some((o) => o.rect ? (x > o.x - e.r && x < o.x + o.w + e.r && y > o.y - e.r && y < o.y + o.h + e.r) : G.dist2((x - o.x) / (o.rx || 1), y - o.y, 0, 0) < o.r + e.r + 4);
  // thử trước các hướng gần hướng muốn đi, rồi mới đến các hướng khác
  const dirs = []; const a0 = ang == null ? 0 : ang;
  for (let k = 0; k <= 8; k++) { dirs.push(a0 + k * 0.39); if (k) dirs.push(a0 - k * 0.39); }
  for (let r = 30; r <= 240; r += 15) for (const a of dirs) { const x = e.x + Math.cos(a) * r, y = e.y + Math.sin(a) * r; if (free(x, y)) { e.x = x; e.y = y; return true; } }
  return false;
};
G.nav = {
  target: null, lastPos: null, stuckT: 0, detourUntil: 0,
  go(zi, x, y, cb, label) { this.target = { zi, x, y, cb, label }; this.stuckT = 0; this.detourUntil = 0; },
  clear() { this.target = null; if (G.P) G.P.moveTo = null; },
  // thành đã ghé gần mục tiêu nhất (để đi Dịch trạm)
  bestTown(targetZi) {
    let best = null, bd = 1e9;
    for (const t of G.TOWNS) { if (!G.S.visited[t]) continue; const zi = G.ZONE_INDEX[t], d = Math.abs(zi - targetZi); if (d < bd) { bd = d; best = zi; } }
    return best;
  },
  update(dt) {
    const T = this.target; if (!T) return;
    const P = G.P, W = G.W, S = G.S, now = G.time;
    if (P.dead || P.channel || G.isCC(P)) return;
    if (W.zone.zi === T.zi) {
      if (G.dist2(P.x, P.y, T.x, T.y) < 36) { P.moveTo = null; this.target = null; if (T.cb) T.cb(); return; }
      // Ở bản đồ ngoài: đi theo đường lớn (không có vật cản) đến gần rồi mới rẽ vào
      if (!W.zone.Z.town && Math.abs(P.x - T.x) > 220) {
        const ry = W.zone.roadY(P.x), dir = Math.sign(T.x - P.x);
        if (Math.abs(P.y - ry) > 30) return this.walk(P.x + dir * 25, ry, dt);
        const nx = P.x + dir * 90; return this.walk(nx, W.zone.roadY(nx), dt);
      }
      return this.walk(T.x, T.y, dt);
    }
    // Đang ở thành: dùng Dịch trạm nếu rút ngắn đường đi
    if (W.zone.Z.town && !G.trade.blocksTeleport()) {
      const b = this.bestTown(T.zi), cur = W.zone.zi;
      if (b != null && b !== cur && Math.abs(b - T.zi) + 1 < Math.abs(cur - T.zi)) {
        const fee = G.tpFee(cur, b);
        if (S.gold >= fee) {
          const tp = W.zone.npcs.find((n) => n.role === 'teleport');
          if (G.dist2(P.x, P.y, tp.x, tp.y + 24) < 40) { S.gold -= fee; G.toast(`Đi Dịch trạm đến ${G.ZONES[b].name} (${G.fmt(fee)} vàng)`); G.teleportTown(b); return; }
          return this.walk(tp.x, tp.y + 24, dt);
        }
      }
    }
    // Đi bộ qua cổng
    const dir = T.zi > W.zone.zi ? 1 : -1;
    const portal = W.zone.portals.find((p) => p.to === W.zone.zi + dir);
    if (!portal) { this.target = null; return; }
    const roadY = W.zone.Z.town ? W.zone.h / 2 : W.zone.roadY(P.x);
    if (Math.abs(P.y - roadY) > 40 && G.dist(P, portal) > 220) this.walk(P.x + (portal.x > P.x ? 50 : -50), roadY, dt);
    else this.walk(portal.x, portal.y, dt);
  },
  walk(x, y, dt) {
    const P = G.P, now = G.time;
    if (now < this.detourUntil) return; // đang đi vòng tránh vật cản
    P.moveTo = { x, y }; P.autoAttack = false; P.target = null;
    if (!this.lastPos || G.dist2(P.x, P.y, this.lastPos.x, this.lastPos.y) > 6) { this.lastPos = { x: P.x, y: P.y }; this.stuckT = 0; this.okT = (this.okT || 0) + dt; if (this.okT > 2) this.stuckN = 0; }
    else {
      this.stuckT += dt; this.okT = 0;
      if (this.stuckT > 0.8) {
        this.stuckT = 0; this.stuckN = (this.stuckN || 0) + 1;
        if (this.stuckN > 5) { G.unstick(P, Math.atan2(y - P.y, x - P.x)); this.stuckN = 0; return; }
        const base = Math.atan2(y - P.y, x - P.x), ang = base + (this.stuckN % 2 ? 1 : -1) * (Math.PI / 2 + Math.random() * 0.9), d = 60 + 30 * this.stuckN;
        P.moveTo = { x: P.x + Math.cos(ang) * d, y: P.y + Math.sin(ang) * d }; this.detourUntil = now + 0.9;
      }
    }
  },
};

G.qa = {
  on: false, status: '', think: 0, deaths: {}, key: null,
  start() {
    if (!G.S || G.P.dead) return;
    const q = G.quests.current() || G.quests.next();
    if (!q) return G.toast('Bạn đã hoàn thành toàn bộ nhiệm vụ', 'good');
    if (G.trade.hasLoad()) return G.toast('Đang chở hàng/hộ tống, hãy hoàn tất chuyến trước', 'bad');
    this.on = true; this.key = null; this.think = 0; this.status = 'Bắt đầu';
    G.toast('Tự làm nhiệm vụ: BẬT (bấm xuống đất hoặc di chuyển để dừng)', 'good');
    G.ui.refreshQuest();
  },
  stop(silent) {
    if (!this.on) return;
    this.on = false; this.key = null; this.status = ''; G.nav.clear();
    if (G.auto.on) { G.auto.on = false; G.auto.prefer = null; G.auto.returning = null; G.ui.refreshAuto(); }
    if (!silent) G.toast('Đã dừng tự làm nhiệm vụ');
    G.ui.refreshQuest();
  },
  setStatus(s) { if (this.status !== s) { this.status = s; G.ui.refreshQuest(); } },
  onDeath() {
    if (!this.on) return;
    const q = G.quests.current(); const id = q ? q.id : 'grind';
    this.deaths[id] = (this.deaths[id] || 0) + 1; this.key = null;
    if (this.deaths[id] >= 3) { this.stop(true); G.toast('Gục ngã 3 lần ở nhiệm vụ này. Hãy luyện thêm cấp hoặc nâng trang bị rồi thử lại.', 'bad'); }
  },
  // Vùng chứa quái
  zoneOfMob(mid) {
    for (let i = 0; i < G.ZONES.length; i++) { const z = G.ZONES[i]; if ((z.mobs && z.mobs.includes(mid)) || z.elite === mid || z.boss === mid) return i; }
    return -1;
  },
  npcPos(town, npcId) {
    const zi = G.ZONE_INDEX[town], m = G.getMap(zi); const n = m.npcs.find((x) => x.id === npcId);
    return { zi, x: n.x, y: n.y + 30, n };
  },
  // Đi gặp NPC rồi gọi cb(npc)
  goNpc(town, npcId, label, cb) {
    const key = `npc:${town}:${npcId}`;
    if (this.key === key && G.nav.target) return;
    this.key = key;
    if (G.auto.on) { G.auto.on = false; G.auto.prefer = null; G.auto.returning = null; G.ui.refreshAuto(); }
    const pos = this.npcPos(town, npcId);
    this.setStatus(label);
    // Về thành nhanh bằng Phù Hồi Thành nếu đang ở ngoài xa
    const S = G.S, cur = G.W.zone.zi;
    if (!G.W.zone.Z.town && G.countItem(S.inv, 'scroll') > 0 && !G.trade.hasLoad() && Math.abs(cur - pos.zi) > 1 && Math.abs((S.lastTown || 0) - pos.zi) < Math.abs(cur - pos.zi)) {
      G.useItem('scroll', true); this.key = null; this.setStatus(label + ' (dùng Phù Hồi Thành)'); return;
    }
    G.nav.go(pos.zi, pos.x, pos.y, () => { this.key = null; cb(pos.n); }, label);
  },
  // Đến bãi quái rồi bật auto
  goTrain(zi, spot, prefer, label) {
    const key = `train:${zi}:${Math.round(spot.x)}:${Math.round(spot.y)}:${(prefer || []).join(',')}`;
    if (this.key === key) return;
    if (G.auto.on && G.auto.anchor && G.auto.anchor.zi === zi && this.key && this.key.startsWith('train') && G.auto.prefer && prefer && G.auto.prefer.join() === prefer.join()) { this.key = key; G.auto.anchor = { zi, x: spot.x, y: spot.y }; return; }
    this.key = key;
    if (G.auto.on) { G.auto.on = false; G.auto.returning = null; G.ui.refreshAuto(); }
    this.setStatus(label);
    G.nav.go(zi, spot.x, spot.y, () => { G.auto.start({ zi, x: spot.x, y: spot.y }, prefer); this.setStatus(label.replace('Đang đến', 'Đang train')); }, label);
  },
  // Bãi quái phù hợp với cấp hiện tại
  grindSpot(L) {
    let zi = 1;
    G.ZONES.forEach((z, i) => { if (!z.town && z.lv[0] <= L) zi = i; });
    const m = G.getMap(zi); let best = m.spawns[0], bd = 1e9;
    for (const sp of m.spawns) { const d = G.MONSTERS[sp.mon]; const lv = G.lerp(d.lv[0], d.lv[1], sp.prog); const diff = Math.abs(lv - (L - 2)); if (diff < bd) { bd = diff; best = sp; } }
    return { zi, x: best.x, y: best.y };
  },
  mobSpot(mid) {
    const zi = this.zoneOfMob(mid), m = G.getMap(zi), d = G.MONSTERS[mid];
    if (d.boss && m.bossSpot) return { zi, x: m.bossSpot.x + 120, y: m.bossSpot.y };
    if (d.elite) { // tinh anh xuất hiện ngẫu nhiên: đứng giữa bản đồ, bán kính lớn
      const live = G.W.zone.zi === zi && G.W.ents.find((e) => e.mid === mid && !e.dead);
      if (live) return { zi, x: live.x, y: live.y, live: true };
      const sp = m.spawns.filter((s) => s.prog > 0.3).sort((a, b) => Math.abs(a.x - m.w * 0.5) - Math.abs(b.x - m.w * 0.5))[0] || m.spawns[0];
      return { zi, x: sp.x, y: sp.y };
    }
    const list = m.spawns.filter((s) => s.mon === mid).sort((a, b) => a.prog - b.prog);
    const sp = list[0] || m.spawns[0];
    return { zi, x: sp.x, y: sp.y };
  },
  update(dt) {
    if (!this.on) return;
    const P = G.P, S = G.S;
    if (P.dead) return;
    // Bị quái đánh trên đường: đánh trả trước rồi đi tiếp
    if (!G.auto.on && !G.W.zone.Z.town && !P.channel) {
      let att = null, ad = 260;
      for (const e of G.W.ents) if (e.team === 'enemy' && e.target === P && G.targetable(e) && e.kind !== 'cart') { const d = G.dist(P, e); if (d < ad) { ad = d; att = e; } }
      if (att) {
        if (G.auto.sustain()) return;
        P.moveTo = null; P.target = att; P.autoAttack = true;
        if (!P.pending) for (const id of S.auto.attack) if (S.skills[id] && G.canCast(id, true)) { G.useSkill(id, att, true); break; }
        this.setStatus('Đang đánh trả ' + att.name);
        this.key = null; return;
      }
    }
    G.nav.update(dt);
    if (G.nav.target) G.auto.sustain();
    this.think -= dt; if (this.think > 0) return; this.think = 0.3;
    if (P.channel) return;
    const q = G.quests.current();
    if (!q) {
      const n = G.quests.next();
      if (!n) { this.stop(true); G.toast('Đã hoàn thành toàn bộ nhiệm vụ chính!', 'good'); return; }
      if (S.level < n.lv) {
        if (!S.qaChain) { this.stop(true); G.toast(`Cần cấp ${n.lv} để nhận "${n.name}"`, 'bad'); return; }
        const sp = this.grindSpot(S.level);
        return this.goTrain(sp.zi, sp, null, `Đang đến ${G.ZONES[sp.zi].name} luyện lên cấp ${n.lv}`);
      }
      return this.goNpc(n.giver, 'elder', `Đang đến nhận "${n.name}"`, (npc) => {
        const r = G.quests.talk(npc, n.giver);
        if (r && r.offer) G.quests.accept(r.offer);
        if (!S.qaChain && !r.offer) this.stop(true);
      });
    }
    if (q.type === 'talk') {
      const [town, npcId] = q.npc.split(':');
      return this.goNpc(town, npcId, `Đang đến gặp ${this.npcPos(town, npcId).n.name}`, (npc) => { G.quests.talk(npc, town); if (!S.qaChain) this.stop(true); });
    }
    if (G.quests.isComplete(q)) {
      return this.goNpc(q.giver, 'elder', `Đang về ${G.TOWN_NAME[q.giver]} trả "${q.name}"`, (npc) => { G.quests.talk(npc, q.giver); if (!S.qaChain) this.stop(true); });
    }
    if (q.type === 'job') { this.stop(true); G.toast('Nhiệm vụ "Thương lộ" cần bạn tự làm 1 chuyến nghề. Xong rồi bấm lại nhiệm vụ để tự về trả.', 'quest'); return; }
    // nhiệm vụ diệt quái
    const a = S.quests.active[q.id];
    const need = Object.keys(q.goal).filter((k) => (a.progress[k] || 0) < q.goal[k]);
    const mid = need[0], spot = this.mobSpot(mid);
    if (spot.live && G.auto.on && G.auto.anchor && G.auto.anchor.zi === spot.zi) { G.auto.anchor = { zi: spot.zi, x: spot.x, y: spot.y }; return; } // bám theo tinh anh
    const d = G.MONSTERS[mid];
    this.goTrain(spot.zi, spot, need, `Đang đến ${G.ZONES[spot.zi].name} diệt ${d.name}`);
  },
  trackerLine() { return this.on ? `<div class="qa-st">▶ ${G.esc(this.status || '...')}</div>` : ''; },
};
