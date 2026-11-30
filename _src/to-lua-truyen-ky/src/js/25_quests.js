// ===== Nhiệm vụ chính =====
G.quests = {
  byId(id) { return G.QUESTS.find((q) => q.id === id); },
  current() { const ids = Object.keys(G.S.quests.active); return ids.length ? this.byId(ids[0]) : null; },
  next() { // nhiệm vụ kế tiếp trong chuỗi (chưa nhận)
    const S = G.S; if (Object.keys(S.quests.active).length) return null;
    for (const q of G.QUESTS) if (!S.quests.done.includes(q.id)) return q;
    return null;
  },
  isComplete(q) {
    const a = G.S.quests.active[q.id]; if (!a) return false;
    if (q.type === 'kill') return Object.keys(q.goal).every((k) => (a.progress[k] || 0) >= q.goal[k]);
    if (q.type === 'job') return !!a.progress.done;
    return false;
  },
  accept(q) {
    const S = G.S; if (S.level < q.lv) return;
    S.quests.active[q.id] = { progress: {} };
    G.toast(`Nhận nhiệm vụ: ${q.name}`, 'good'); G.sfx('quest'); G.ui.refresh(); G.requestSave();
  },
  complete(q) {
    const S = G.S, R = q.reward;
    delete S.quests.active[q.id]; S.quests.done.push(q.id);
    const qexp = G.questExp(q); G.gainExp(qexp);
    if (R.gold) S.gold += R.gold;
    for (const [id, n] of R.items || []) G.addStack(S.inv, id, n);
    if (R.gear) {
      let it;
      if (R.gear.kind === 'weapon') it = G.makeGear('weapon', R.gear.ilvl, R.gear.rarity, { wtype: S.equip.weapon ? S.equip.weapon.wtype : 'sword', quality: G.randi(60, 100) });
      else it = G.makeGear('armor', R.gear.ilvl, R.gear.rarity, { mat: S.equip.chest ? S.equip.chest.mat : 'leather', quality: G.randi(60, 100) });
      if (!G.addGear(S.inv, it)) G.spawnDrop(G.P.x, G.P.y + 20, { type: 'gear', item: it });
      G.toast(`Phần thưởng: ${G.itemName(it)}`, 'good');
    }
    if (R.unlock === 'heal') { S.flags.heal = true; S.skills.h_heal = 1; const i = S.hotbar.indexOf(null); if (i >= 0) S.hotbar[i] = { t: 'skill', id: 'h_heal' }; G.toast('Đã học Y Thuật: Hồi Xuân Thuật', 'good'); }
    if (R.unlock === 'jobs') { S.flags.jobs = true; G.toast('Đã mở khoá nghề Thương nhân / Bảo tiêu / Đạo tặc (từ cấp 20)', 'good'); }
    G.toast(`Hoàn thành: ${q.name} (+${G.fmt(qexp)} EXP, +${G.fmt(R.gold || 0)} vàng)`, 'good');
    G.sfx('quest'); G.recalc(); G.ui.refresh(); G.requestSave(true);
    this.checkAvailable();
  },
  onKill(mid) {
    const S = G.S;
    for (const id in S.quests.active) {
      const q = this.byId(id); if (q.type !== 'kill' || !(mid in q.goal)) continue;
      const a = S.quests.active[id]; a.progress[mid] = Math.min(q.goal[mid], (a.progress[mid] || 0) + 1);
      if (this.isComplete(q)) G.toast(`Nhiệm vụ "${q.name}" đã xong, về gặp ${this.giverName(q)}`, 'good');
      G.ui.refreshQuest();
    }
  },
  onJobDone() {
    const S = G.S;
    for (const id in S.quests.active) { const q = this.byId(id); if (q.type === 'job') { S.quests.active[id].progress.done = 1; G.toast(`Nhiệm vụ "${q.name}" đã xong, về gặp ${this.giverName(q)}`, 'good'); } }
    G.ui.refreshQuest();
  },
  giverName(q) { const n = G.TOWN_NPCS[q.giver].find((x) => x.role === 'quest'); return `${n.name} (${G.TOWN_NAME[q.giver]})`; },
  checkAvailable() {
    const q = this.next();
    if (q && G.S.level >= q.lv && this._lastNotified !== q.id) { this._lastNotified = q.id; G.toast(`Có nhiệm vụ mới: gặp ${this.giverName(q)}`, 'quest'); }
  },
  // Nói chuyện với NPC: trả về {text, actions}
  talk(npc, townId) {
    const S = G.S, cur = this.current();
    if (cur && cur.type === 'talk' && cur.npc === `${townId}:${npc.id}`) { this.complete(cur); return { text: 'Cảm ơn ngươi đã đến. Ta đã nhận được tin.', done: true }; }
    if (npc.role !== 'quest') return null;
    if (cur && cur.giver === townId && this.isComplete(cur)) { this.complete(cur); return { text: 'Làm tốt lắm! Đây là phần thưởng của ngươi.', done: true }; }
    if (cur) return { text: cur.giver === townId ? `Nhiệm vụ đang làm: ${cur.name}. ${cur.text}` : `Hãy hoàn thành "${cur.name}" và về gặp ${this.giverName(cur)}.` };
    const q = this.next();
    if (!q) return { text: 'Con đường tơ lụa đã yên bình nhờ ngươi. Hãy tiếp tục buôn bán và rèn luyện!' };
    if (q.giver !== townId) return { text: `Có người đang chờ ngươi ở ${G.TOWN_NAME[q.giver]}.` };
    if (S.level < q.lv) return { text: `Ngươi còn non tay. Hãy luyện đến cấp ${q.lv} rồi quay lại.` };
    return { text: `${q.name}: ${q.text}`, offer: q };
  },
  trackerHTML() {
    const S = G.S, q = this.current();
    if (!q) {
      const n = this.next();
      if (!n) return '<b>Hoàn thành cốt truyện</b>';
      return S.level >= n.lv ? `<b>Nhiệm vụ mới</b><br>Gặp ${G.esc(this.giverName(n))}` : `<b>Nhiệm vụ kế tiếp</b><br>Cần cấp ${n.lv}`;
    }
    const a = S.quests.active[q.id];
    let h = `<b>${G.esc(q.name)}</b>`;
    if (q.type === 'kill') for (const k in q.goal) h += `<br>${G.esc(G.MONSTERS[k].name)}: ${a.progress[k] || 0}/${q.goal[k]}`;
    else if (q.type === 'talk') { const [t, n] = q.npc.split(':'); h += `<br>Gặp ${G.esc(G.TOWN_NPCS[t].find((x) => x.id === n).name)} ở ${G.TOWN_NAME[t]}`; }
    else if (q.type === 'job') h += `<br>${a.progress.done ? 'Đã xong' : 'Hoàn thành 1 chuyến nghề'}`;
    if (this.isComplete(q)) h += `<br><span class="good">Về gặp ${G.esc(this.giverName(q))}</span>`;
    return h;
  },
};
