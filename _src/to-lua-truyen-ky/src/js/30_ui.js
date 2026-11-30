// ===== Giao diện (DOM) =====
const $ = (s, r) => (r || document).querySelector(s);
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstChild; };

G.toast = function (msg, type) {
  const log = $('#log'); if (!log) return;
  const d = document.createElement('div'); d.className = 'toast ' + (type || ''); d.textContent = msg;
  log.appendChild(d); while (log.children.length > 7) log.firstChild.remove();
  setTimeout(() => d.classList.add('fade'), 6000); setTimeout(() => d.remove(), 7000);
};

G.ui = {
  panel: null, npc: null, assign: null, dirtyAt: 0,

  // ---------- Màn hình tiêu đề
  showTitle() {
    const wasRunning = G.running; G.running = false;
    if (wasRunning && G.titleBg) requestAnimationFrame(G.titleBg);
    $('#modal').hidden = true;
    $('#hud').hidden = true; $('#panel').hidden = true; $('#title').hidden = false;
    const t = $('#title');
    let slots = '';
    for (let i = 0; i < 3; i++) {
      const s = G.readSlot(i);
      slots += s ? `<div class="slot"><div class="slot-info"><b>${G.esc(s.name)}</b> · Cấp ${s.level}<br><small>${G.esc(G.ZONES[s.zone].name)} · ${G.fmtTime(s.playTime)} · ${G.JOB_NAME[s.job.cur]}</small></div>
        <button data-play="${i}" class="btn gold">Chơi</button><button data-exp="${i}" class="btn">Sao lưu</button><button data-del="${i}" class="btn red">Xoá</button></div>`
        : `<div class="slot empty"><div class="slot-info">Ô trống ${i + 1}</div><button data-new="${i}" class="btn gold">Tạo nhân vật</button><button data-imp="${i}" class="btn">Nhập</button></div>`;
    }
    t.innerHTML = `<div class="title-box">
      <h1>Tơ Lụa Truyền Kỳ</h1><div class="subtitle">Trường An · Đôn Hoàng · Hòa Điền</div>
      <div class="slots">${slots}</div>
      ${G.store.ok ? '' : '<div class="warn">Trình duyệt đang chặn lưu trữ ở trang này: tiến trình chỉ giữ trong phiên. Hãy dùng "Sao lưu" để giữ tiến trình.</div>'}
      <details class="help"><summary>Cách chơi</summary>${G.ui.helpHTML()}</details>
    </div>`;
    t.querySelectorAll('[data-play]').forEach((b) => (b.onclick = () => { const s = G.readSlot(+b.dataset.play); if (s) { $('#title').hidden = true; G.start(s); } }));
    t.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => G.ui.confirm('Xoá nhân vật này? Không thể hoàn tác.', () => { G.deleteSlot(+b.dataset.del); G.ui.showTitle(); })));
    t.querySelectorAll('[data-exp]').forEach((b) => (b.onclick = () => { const s = G.readSlot(+b.dataset.exp); if (s) G.ui.exportDialog(s); }));
    t.querySelectorAll('[data-new]').forEach((b) => (b.onclick = () => G.ui.showCreate(+b.dataset.new)));
    t.querySelectorAll('[data-imp]').forEach((b) => (b.onclick = () => G.ui.importDialog(+b.dataset.imp)));
  },
  helpHTML() {
    return `<ul>
      <li><b>Chuột trái</b>: đi tới / đánh quái / nói chuyện NPC / nhặt đồ. <b>WASD</b> hoặc phím mũi tên: di chuyển.</li>
      <li><b>1–0</b> và <b>Shift+1–0</b>: dùng skill/vật phẩm trên thanh phím. <b>Tab</b>: chọn quái gần. <b>Space</b>: đánh thường quái gần nhất.</li>
      <li><b>Z</b>: bật/tắt Auto train (cấu hình trong nút Auto). <b>C</b> hoặc <b>I</b>: nhân vật & túi đồ. <b>K</b>: kỹ năng. <b>L</b>: nhiệm vụ. <b>M</b>: bản đồ. <b>J</b>: nghề buôn. <b>Esc</b>: đóng bảng / cài đặt.</li>
      <li>Gán phím: mở bảng Kỹ năng hoặc Túi đồ, bấm "Gán phím" rồi bấm vào một ô trên thanh phím. Chuột phải vào ô để xoá.</li>
      <li>Mỗi cấp: +3 điểm chỉ số, +2 điểm tinh thông. Một hệ tinh thông không vượt quá cấp nhân vật. Skill nâng bằng SP nhận được khi giết quái.</li>
      <li>Bấm vào khung nhiệm vụ (góc phải) hoặc nút "Tự làm" trong bảng Nhiệm vụ (L): nhân vật tự đi nhận nhiệm vụ, tự đến bãi quái train, xong tự về thành trả.</li>
      <li>Cấp 20 và sau khi hạ Ma Rơm Vương: làm Thương nhân (Hội Thương), Bảo tiêu (Tiêu Cục) hoặc Đạo tặc (Sào huyệt Lục Lâm trong Rừng trúc).</li>
      <li>Game tự lưu mỗi 30 giây và khi đổi bản đồ, lên cấp, mua bán. Dùng nút Sao lưu (file hoặc mã) để chuyển sang máy khác.</li></ul>`;
  },
  showCreate(slot) {
    const t = $('#title');
    const sel = { wtype: 'sword', force: 'fire', skin: '#e8c49a', hair: '#2a1a10', style: 0 };
    const skins = ['#f0d0a8', '#e8c49a', '#d8a878', '#b88458'], hairs = ['#2a1a10', '#5a3a20', '#8a6a40', '#d8d0c0', '#6a2020'];
    t.innerHTML = `<div class="title-box create">
      <h2>Tạo nhân vật</h2>
      <div class="create-grid"><div><canvas id="cprev" width="200" height="220"></canvas></div><div>
        <label>Tên nhân vật <input id="cname" maxlength="14" value="Hiệp Khách"></label>
        <div class="lbl">Hệ võ (vũ khí khởi đầu)</div><div class="choices" id="cw">
          ${G.WEAPON_MASTERIES.map((k) => `<button data-v="${k}" class="choice">${G.MASTERIES[k].name}<small>${G.MASTERIES[k].desc}</small></button>`).join('')}</div>
        <div class="lbl">Hệ khí công</div><div class="choices" id="cf">
          ${G.FORCE_MASTERIES.map((k) => `<button data-v="${k}" class="choice">${G.MASTERIES[k].name}<small>${G.MASTERIES[k].desc}</small></button>`).join('')}</div>
        <div class="lbl">Ngoại hình</div>
        <div class="swatches" id="cskin">${skins.map((c) => `<button data-v="${c}" style="background:${c}"></button>`).join('')}</div>
        <div class="swatches" id="chair">${hairs.map((c) => `<button data-v="${c}" style="background:${c}"></button>`).join('')}
          <button class="btn small" id="cstyle">Kiểu tóc</button></div>
        <p class="note">Bạn có thể học thêm hệ khác bằng điểm tinh thông. Tẩy Tủy Đan cho phép tẩy điểm.</p>
        <div class="row"><button class="btn" id="cback">Quay lại</button><button class="btn gold" id="cok">Bắt đầu hành trình</button></div>
      </div></div></div>`;
    const draw = () => {
      const c = $('#cprev').getContext('2d'); c.clearRect(0, 0, 200, 220);
      const S0 = { look: { skin: sel.skin, hair: sel.hair, style: sel.style }, equip: {}, job: { cur: 'none' } };
      const mat = sel.wtype === 'sword' ? 'heavy' : sel.wtype === 'spear' ? 'leather' : 'cloth';
      S0.equip.weapon = { wtype: sel.wtype, tier: 1, plus: 0, rarity: 0, kind: 'weapon' };
      for (const s of ['chest', 'legs', 'feet']) S0.equip[s] = { mat, tier: 1, rarity: 0, kind: 'armor', slot: s };
      if (sel.wtype === 'sword') S0.equip.shield = { kind: 'shield', tier: 1, rarity: 0 };
      G.drawHumanoid(c, 100, 190, G.lookFromEquip(S0), { face: 1, scale: 3.2, now: 0 });
      const mark = (id, v) => document.querySelectorAll(`#${id} [data-v]`).forEach((b) => b.classList.toggle('on', b.dataset.v === v));
      mark('cw', sel.wtype); mark('cf', sel.force); mark('cskin', sel.skin); mark('chair', sel.hair);
    };
    const bind = (id, key) => document.querySelectorAll(`#${id} [data-v]`).forEach((b) => (b.onclick = () => { sel[key] = b.dataset.v; draw(); }));
    bind('cw', 'wtype'); bind('cf', 'force'); bind('cskin', 'skin'); bind('chair', 'hair');
    $('#cstyle').onclick = () => { sel.style = (sel.style + 1) % 3; draw(); };
    $('#cback').onclick = () => G.ui.showTitle();
    $('#cok').onclick = () => {
      const name = $('#cname').value.trim() || 'Hiệp Khách';
      const S = G.newSave(slot, name, sel.wtype, sel.force, { skin: sel.skin, hair: sel.hair, style: sel.style });
      G.writeSave(S); $('#title').hidden = true; G.start(S);
      setTimeout(() => G.toast('Trưởng lão Lý đang chờ ở giữa thành. Bấm vào ông để nhận nhiệm vụ.', 'quest'), 800);
    };
    draw();
  },

  // ---------- HUD
  enterGame() {
    $('#hud').hidden = false; $('#title').hidden = true;
    this.buildHotbar(); this.refresh();
  },
  buildHotbar() {
    const hb = $('#hotbar'); hb.innerHTML = '';
    for (let i = 0; i < 20; i++) {
      const key = i < 10 ? String((i + 1) % 10) : '⇧' + ((i - 9) % 10);
      const d = h(`<div class="hk" data-i="${i}"><span class="key">${key}</span><div class="cd"></div><span class="cnt"></span></div>`);
      d.onclick = () => { if (G.ui.assign) { G.S.hotbar[i] = G.ui.assign; G.ui.assign = null; document.body.classList.remove('assigning'); G.ui.refresh(); } else G.useHotbar(i); };
      d.oncontextmenu = (e) => { e.preventDefault(); G.S.hotbar[i] = null; G.ui.refresh(); };
      d.onmouseenter = (e) => { const s = G.S.hotbar[i]; if (s) G.ui.showTip(e, s.t === 'skill' ? G.ui.skillTip(s.id) : G.tooltipHTML({ stack: true, id: s.id, n: G.countItem(G.S.inv, s.id) })); };
      d.onmouseleave = () => G.ui.hideTip();
      hb.appendChild(d);
    }
  },
  refreshHotbar() {
    const S = G.S;
    document.querySelectorAll('#hotbar .hk').forEach((d) => {
      const i = +d.dataset.i, s = S.hotbar[i];
      d.style.backgroundImage = ''; d.classList.remove('skill');
      d.querySelector('.cnt').textContent = '';
      d.dataset.label = '';
      if (!s) return;
      if (s.t === 'skill') { d.style.backgroundImage = `url(${G.ui.skillIcon(s.id)})`; d.classList.add('skill'); }
      else { d.style.backgroundImage = `url(${G.iconFor({ stack: true, id: s.id })})`; d.querySelector('.cnt').textContent = G.countItem(S.inv, s.id); }
    });
  },
  _skillIcons: {},
  skillIcon(id) {
    if (this._skillIcons[id]) return this._skillIcons[id];
    const sk = G.SKILLS[id], col = G.MASTERIES[sk.m].color;
    const cv = document.createElement('canvas'); cv.width = cv.height = 44; const c = cv.getContext('2d');
    const g = c.createRadialGradient(22, 22, 2, 22, 22, 30); g.addColorStop(0, G.shade(col, 0.2)); g.addColorStop(1, G.shade(col, -0.7));
    c.fillStyle = g; c.fillRect(0, 0, 44, 44);
    c.strokeStyle = '#fff'; c.fillStyle = '#fff'; c.lineWidth = 2.5; c.lineCap = 'round';
    const shape = sk.type || sk.shape;
    switch (shape) {
      case 'melee': case 'combo': c.beginPath(); c.arc(22, 30, 16, -2.6, -0.5); c.stroke(); if (shape === 'combo') { c.beginPath(); c.arc(22, 22, 10, -2.6, -0.5); c.stroke(); } break;
      case 'cone': c.beginPath(); c.moveTo(10, 30); c.lineTo(36, 12); c.lineTo(36, 38); c.closePath(); c.stroke(); break;
      case 'line': c.beginPath(); c.moveTo(6, 36); c.lineTo(38, 8); c.stroke(); c.beginPath(); c.moveTo(38, 8); c.lineTo(30, 10); c.lineTo(36, 16); c.fill(); break;
      case 'aoeSelf': c.beginPath(); c.arc(22, 22, 13, 0, 6.29); c.stroke(); c.beginPath(); c.arc(22, 22, 5, 0, 6.29); c.fill(); break;
      case 'aoeTarget': case 'rain': c.beginPath(); c.ellipse(22, 32, 15, 6, 0, 0, 6.29); c.stroke(); for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(14 + i * 8, 6); c.lineTo(12 + i * 8, 24); c.stroke(); } break;
      case 'proj': case 'multiProj': case 'pierce': c.beginPath(); c.moveTo(8, 34); c.lineTo(34, 10); c.stroke(); if (shape === 'multiProj') { c.beginPath(); c.moveTo(6, 24); c.lineTo(28, 6); c.moveTo(16, 38); c.lineTo(38, 20); c.stroke(); } c.beginPath(); c.arc(34, 10, 4, 0, 6.29); c.fill(); break;
      case 'instant': case 'chain': c.beginPath(); c.moveTo(26, 4); c.lineTo(14, 22); c.lineTo(24, 22); c.lineTo(16, 40); c.stroke(); if (shape === 'chain') { c.beginPath(); c.moveTo(34, 18); c.lineTo(28, 30); c.stroke(); } break;
      case 'buff': c.beginPath(); c.moveTo(22, 6); c.lineTo(36, 14); c.lineTo(34, 30); c.lineTo(22, 40); c.lineTo(10, 30); c.lineTo(8, 14); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(22, 14); c.lineTo(22, 30); c.moveTo(14, 22); c.lineTo(30, 22); c.stroke(); break;
      case 'heal': c.lineWidth = 6; c.beginPath(); c.moveTo(22, 10); c.lineTo(22, 34); c.moveTo(10, 22); c.lineTo(34, 22); c.stroke(); break;
    }
    c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 2; c.strokeRect(1, 1, 42, 42);
    return (this._skillIcons[id] = cv.toDataURL());
  },
  skillTip(id) {
    const sk = G.SKILLS[id], S = G.S, rank = S.skills[id] || 0, M = G.MASTERIES[sk.m];
    const r = Math.max(1, rank);
    let s = `<div class="tt-name" style="color:${M.color}">${G.esc(sk.name)}</div><div class="tt-sub">${M.name} · ${sk.m === 'heal' ? 'cấp nhân vật' : 'tinh thông'} ${sk.req}${rank ? ` · Bậc ${rank}/${G.SKILL_MAX_RANK}` : ' · Chưa học'}</div>`;
    s += `<div>${G.esc(sk.desc)}</div><div class="tt-stats">`;
    if (sk.mul) s += `<div>Sát thương: ${Math.round(G.skillVal(sk.mul, r) * 100)}% ${sk.dmg === 'm' ? 'công phép' : 'công vật lý'}${sk.hits ? ` × ${sk.hits}` : ''}${sk.ticks ? ` × ${sk.ticks}` : ''}${sk.count ? ` × ${sk.count}` : ''}</div>`;
    if (sk.buff) for (const k in sk.buff) s += `<div>${{ defPct: 'Phòng thủ %', block: 'Đỡ đòn %', atkPct: 'Sát thương vật lý %', matkPct: 'Sát thương phép %', crit: 'Chí mạng %', rangePct: 'Tầm bắn %', haste: 'Giảm hồi chiêu %', speedPct: 'Tốc chạy %', chill: 'Làm chậm kẻ đánh', regenPct: 'Hồi % HP/giây' }[k]}: +${G.skillVal(sk.buff[k], r)}</div>`;
    if (sk.healPct) s += `<div>Hồi ${G.skillVal(sk.healPct, r)}% HP</div>`;
    if (sk.effect) s += `<div>Hiệu ứng: ${Object.keys(sk.effect).map((k) => ({ slow: 'làm chậm', stun: 'choáng', freeze: 'đóng băng', burn: 'thiêu đốt' }[k] + ` ${sk.effect[k]}s`)).join(', ')}</div>`;
    s += `<div>MP: ${Math.round(G.skillVal(sk.mp, r))} · Hồi chiêu: ${sk.cd}s${sk.dur ? ` · Thời gian: ${sk.dur}s` : ''}</div></div>`;
    if (M.weapon) s += `<div class="tt-sub">Cần cầm ${G.WEAPONS[M.weapon].name}</div>`;
    return s;
  },
  refresh() { if (!G.S || !G.P) return; this.refreshHotbar(); this.refreshQuest(); this.refreshAuto(); if (this.panel) this.renderPanel(); this.dirtyAt = 0; },
  refreshSoon() { this.dirtyAt = performance.now() + 150; },
  refreshQuest() {
    const q = $('#quest'); if (!q || !G.S) return;
    q.innerHTML = G.quests.trackerHTML() + (G.qa.on ? G.qa.trackerLine() + '<div class="qa-hint">Bấm để dừng</div>' : (G.quests.current() || G.quests.next() ? '<div class="qa-hint">▶ Bấm để tự làm nhiệm vụ</div>' : ''));
    if (this.panel === 'quest') this.renderPanel();
  },
  refreshAuto() { for (const id of ['#btnAuto', '#autoQuick']) { const b = $(id); if (b) b.classList.toggle('on', G.auto.on); } },
  zoneTitle(t) { const z = $('#zoneTitle'); z.textContent = t; z.classList.remove('show'); void z.offsetWidth; z.classList.add('show'); $('#zoneName').textContent = G.W.zone.Z.name; },
  savedIndicator() { const s = $('#saved'); if (!s) return; s.classList.remove('show'); void s.offsetWidth; s.classList.add('show'); },

  tick() {
    const S = G.S, P = G.P; if (!S || !P) return;
    if (this.dirtyAt && performance.now() > this.dirtyAt) this.refresh();
    $('#pname').textContent = `${S.name}`; $('#plv').textContent = `Cấp ${S.level}`;
    const hp = $('#hpbar'), mp = $('#mpbar');
    hp.style.width = (P.hp / P.maxHp * 100) + '%'; mp.style.width = (P.mp / P.maxMp * 100) + '%';
    $('#hptxt').textContent = `${Math.ceil(P.hp)} / ${P.maxHp}`; $('#mptxt').textContent = `${Math.ceil(P.mp)} / ${P.maxMp}`;
    const need = G.expNeed(S.level);
    $('#expbar').style.width = (S.level >= G.MAX_LEVEL ? 100 : S.exp / need * 100) + '%';
    $('#exptxt').textContent = S.level >= G.MAX_LEVEL ? 'Cấp tối đa' : `EXP ${(S.exp / need * 100).toFixed(2)}%  ·  SP ${G.fmt(S.sp)}`;
    $('#gold').textContent = G.fmt(S.gold);
    // điểm chưa dùng
    $('#btnChar').classList.toggle('alert', S.statPts > 0); $('#btnSkill').classList.toggle('alert', S.masteryPts > 0);
    // cooldown hotbar
    const now = G.time;
    document.querySelectorAll('#hotbar .hk').forEach((d) => {
      const s = S.hotbar[+d.dataset.i]; const cd = d.querySelector('.cd');
      if (!s) { cd.style.height = '0'; d.classList.remove('nomp'); return; }
      let rem = 0, tot = 1;
      if (s.t === 'skill') { const sk = G.SKILLS[s.id]; rem = Math.max((P.cds[s.id] || 0) - now, (P.cds.gcd || 0) - now, 0); tot = Math.max(sk.cd * (1 - P.st.haste / 100), 0.45);
        d.classList.toggle('nomp', P.mp < G.skillVal(sk.mp, S.skills[s.id] || 1)); }
      else { const key = s.id.startsWith('hp') ? 'potHP' : s.id.startsWith('mp') ? 'potMP' : null; if (key) { rem = Math.max(0, (P.cds[key] || 0) - now); tot = 1; } }
      cd.style.height = (rem > 0 ? Math.min(1, rem / tot) * 100 : 0) + '%';
    });
    // buff
    const bh = P.buffs.map((b) => `<div class="buff" style="border-color:${b.color}" title="${G.esc(b.name)}"><img src="${G.ui.skillIcon(b.id)}"><span>${Math.ceil(b.until - now)}</span></div>`).join('');
    const status = [];
    if ((P.st.slow || 0) > now) status.push('<div class="st">Chậm</div>');
    if ((P.st.stun || 0) > now) status.push('<div class="st">Choáng</div>');
    if (P.st.burn && P.st.burn.until > now) status.push('<div class="st">Bỏng</div>');
    const bs = bh + status.join('');
    if (this._lastBuffs !== bs) { $('#buffs').innerHTML = bs; this._lastBuffs = bs; }
    // khung mục tiêu
    const t = P.target, tf = $('#target');
    if (t && G.targetable(t)) {
      tf.hidden = false;
      $('#tname').textContent = t.kind === 'monster' ? `${t.name}  Lv${t.lv}${t.def.boss ? ' · BOSS' : t.def.elite ? ' · Tinh anh' : ''}` : t.name;
      $('#thp').style.width = (t.hp / t.maxHp * 100) + '%';
      $('#thptxt').textContent = `${Math.ceil(t.hp)} / ${t.maxHp}`;
      tf.classList.toggle('boss', !!(t.def && t.def.boss));
    } else tf.hidden = true;
    // sự kiện & nghề
    const ev = $('#event');
    if (G.eventActive()) { ev.hidden = false; ev.textContent = `Đại thương đoàn: còn ${G.fmtTime(S.event.until - S.playTime)} (×1,5)`; } else ev.hidden = true;
    const jb = $('#jobline'), J = S.job;
    let jt = '';
    if (J.cur === 'trader' && G.trade.cargoCount()) jt = `Hàng: ${G.trade.cargoCount()}/${G.trade.capacity()} kiện (từ ${G.TOWN_NAME[J.cargoFrom]})`;
    else if (J.cur === 'hunter' && J.contract) jt = `Hộ tống đến ${G.TOWN_NAME[J.contract.to]} · còn ${Math.round(J.contract.pct * 100)}% hàng`;
    else if (J.cur === 'thief' && J.stolen && J.stolen.n) jt = `Hàng cướp: ${J.stolen.n} kiện (${G.fmt(J.stolen.value)}) → mang về Sào huyệt`;
    if (J.wanted) jt += (jt ? ' · ' : '') + `Truy nã: ${J.wanted}`;
    jb.hidden = !jt; jb.textContent = jt;
  },

  // ---------- Bản đồ nhỏ
  buildMinimap() {
    const m = G.W.zone, cv = $('#minimap'); const W = cv.width, H = cv.height;
    const k = Math.min(W / m.w, H / m.h); this.mmK = k; this.mmOX = (W - m.w * k) / 2; this.mmOY = (H - m.h * k) / 2;
    const base = document.createElement('canvas'); base.width = W; base.height = H;
    const c = base.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.drawImage(m.canvas, this.mmOX, this.mmOY, m.w * k, m.h * k);
    c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(0, 0, W, H);
    for (const p of m.props) if (p.k === 'house') { c.fillStyle = '#7a3a2a'; c.fillRect(this.mmOX + (p.x - p.w / 2) * k, this.mmOY + (p.y - p.h) * k, p.w * k, p.h * k); }
    this.mmBase = base;
  },
  drawMinimap() {
    const cv = $('#minimap'), c = cv.getContext('2d'), k = this.mmK, ox = this.mmOX, oy = this.mmOY, W = G.W;
    if (!this.mmBase) return;
    c.drawImage(this.mmBase, 0, 0);
    const dot = (x, y, col, r) => { c.fillStyle = col; c.beginPath(); c.arc(ox + x * k, oy + y * k, r, 0, 6.29); c.fill(); };
    for (const p of W.zone.portals) dot(p.x, p.y, '#fff6c0', 4);
    for (const n of W.zone.npcs) dot(n.x, n.y, '#ffd23a', 2.5);
    if (W.zone.bossSpot) dot(W.zone.bossSpot.x, W.zone.bossSpot.y, 'rgba(255,40,40,0.6)', 5);
    for (const e of W.ents) {
      if (e.dead || e === G.P) continue;
      if (e.kind === 'monster') dot(e.x, e.y, e.def.boss || e.def.elite ? '#ff9a2a' : e.def.thief ? '#ff3030' : e.def.hunter ? '#3a8aff' : '#d84a3a', e.def.boss || e.def.elite ? 3.5 : 1.6);
      else dot(e.x, e.y, '#ffe070', 3);
    }
    if (G.auto.on && G.auto.anchor && G.auto.anchor.zi === W.zone.zi) { c.strokeStyle = 'rgba(120,255,160,0.6)'; c.beginPath(); c.arc(ox + G.auto.anchor.x * k, oy + G.auto.anchor.y * k, G.S.auto.radius * k, 0, 6.29); c.stroke(); }
    dot(G.P.x, G.P.y, '#4ad0ff', 3.5);
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.strokeRect(ox + G.cam.x * k, oy + G.cam.y * k, (G.canvas.width / G.dpr) * k, (G.canvas.height / G.dpr) * k);
  },

  // ---------- Tooltip
  showTip(e, html) { const t = $('#tooltip'); t.innerHTML = html; t.hidden = false; this.moveTip(e); },
  moveTip(e) { const t = $('#tooltip'); if (t.hidden) return; const x = Math.min(window.innerWidth - t.offsetWidth - 8, e.clientX + 16), y = Math.min(window.innerHeight - t.offsetHeight - 8, e.clientY + 12); t.style.left = x + 'px'; t.style.top = y + 'px'; },
  hideTip() { $('#tooltip').hidden = true; },

  // ---------- Bảng
  open(name, npc) {
    if (this.panel === name && !npc) return this.close();
    this.panel = name; this.npc = npc || null; this.npcTab = null; this.shopStock = null; this.enhSel = null;
    $('#panel').hidden = false; this.renderPanel();
  },
  close() { this.panel = null; this.npc = null; $('#panel').hidden = true; this.hideTip(); G.ui.assign = null; document.body.classList.remove('assigning'); },
  renderPanel() {
    const p = $('#panel'); const f = this['panel_' + this.panel]; if (!f) return;
    const sc = p.querySelector('.pbody') ? p.querySelector('.pbody').scrollTop : 0;
    const { title, body } = f.call(this);
    p.innerHTML = `<div class="phead"><span>${title}</span><button class="x" id="pclose">✕</button></div><div class="pbody">${body}</div>`;
    $('#pclose').onclick = () => this.close();
    p.querySelector('.pbody').scrollTop = sc;
    this.bindPanel(p);
  },
  bindPanel(p) {
    p.querySelectorAll('[data-tip-inv]').forEach((d) => { d.onmouseenter = (e) => { const it = G.S.inv[+d.dataset.tipInv]; if (it) this.showTip(e, G.tooltipHTML(it, this.compareHTML(it))); }; d.onmousemove = (e) => this.moveTip(e); d.onmouseleave = () => this.hideTip(); });
    p.querySelectorAll('[data-tip-eq]').forEach((d) => { d.onmouseenter = (e) => { const it = G.S.equip[d.dataset.tipEq]; if (it) this.showTip(e, G.tooltipHTML(it)); }; d.onmousemove = (e) => this.moveTip(e); d.onmouseleave = () => this.hideTip(); });
    p.querySelectorAll('[data-tip-sk]').forEach((d) => { d.onmouseenter = (e) => this.showTip(e, this.skillTip(d.dataset.tipSk)); d.onmousemove = (e) => this.moveTip(e); d.onmouseleave = () => this.hideTip(); });
    p.querySelectorAll('[data-tip-shop]').forEach((d) => { d.onmouseenter = (e) => { const it = this.shopStock[+d.dataset.tipShop]; this.showTip(e, G.tooltipHTML(it, it.stack ? '' : this.compareHTML(it))); }; d.onmousemove = (e) => this.moveTip(e); d.onmouseleave = () => this.hideTip(); });
    p.querySelectorAll('[data-tip-st]').forEach((d) => { d.onmouseenter = (e) => { const it = G.S.storage[+d.dataset.tipSt]; if (it) this.showTip(e, G.tooltipHTML(it)); }; d.onmousemove = (e) => this.moveTip(e); d.onmouseleave = () => this.hideTip(); });
    p.querySelectorAll('[data-act]').forEach((b) => (b.onclick = (ev) => { ev.stopPropagation(); this.action(b.dataset.act, b.dataset); }));
  },
  compareHTML(it) {
    if (it.stack) return '';
    let slot = it.slot === 'ring' ? 'ring1' : it.slot; const cur = G.S.equip[slot];
    if (!cur) return '<div class="tt-sub good">Ô này đang trống</div>';
    const a = G.gearStats(it), b = G.gearStats(cur); const keys = new Set([...Object.keys(a), ...Object.keys(b)]);
    let s = '<div class="tt-cmp">So với đang mặc:';
    for (const k of keys) { const d = (a[k] || 0) - (b[k] || 0); if (d) s += ` <span class="${(k === 'slowPct' ? -d : d) > 0 ? 'good' : 'bad'}">${G.STAT_LABEL[k] || k} ${d > 0 ? '+' : ''}${d}</span>`; }
    return s + '</div>';
  },
  invGrid(mode) {
    const S = G.S; let s = '<div class="grid inv">';
    for (let i = 0; i < S.inv.length; i++) {
      const it = S.inv[i];
      if (!it) { s += '<div class="cell"></div>'; continue; }
      const col = it.stack ? '#888' : G.RARITY[it.rarity].color;
      s += `<div class="cell item" data-tip-inv="${i}" data-act="inv" data-i="${i}" data-mode="${mode}" style="border-color:${col};background-image:url(${G.iconFor(it)})">${it.stack ? `<span class="cnt">${it.n}</span>` : it.plus ? `<span class="cnt">+${it.plus}</span>` : ''}${!it.stack && G.itemReq(it) > S.level ? '<span class="lock"></span>' : ''}</div>`;
    }
    return s + '</div>';
  },
  itemMenu(i, mode) {
    const S = G.S, it = S.inv[i]; if (!it) return;
    const acts = [];
    if (mode === 'sell') { G.sell(i); return; }
    if (mode === 'store') { const j = S.storage.indexOf(null); if (j < 0) return G.toast('Kho đầy', 'bad'); S.storage[j] = it; S.inv[i] = null; this.refresh(); return; }
    if (mode === 'enh') { this.enhSel = { where: 'inv', idx: i }; this.renderPanel(); return; }
    if (it.stack) { acts.push(['Dùng', () => G.useItem(it.id)]); if (it.id.startsWith('hp') || it.id.startsWith('mp') || it.id === 'scroll') acts.push(['Gán phím', () => this.startAssign({ t: 'item', id: it.id })]); }
    else acts.push(['Mặc', () => G.equipItem(i)]);
    acts.push(['Vứt bỏ', () => this.confirm(`Vứt ${G.itemName(it)}?`, () => { if (S.inv[i] === it) { S.inv[i] = null; this.refresh(); } })]);
    this.popMenu(acts);
  },
  popMenu(acts) {
    const m = $('#popmenu'); m.innerHTML = ''; m.hidden = false;
    for (const [label, fn] of acts) { const b = h(`<button class="btn small">${label}</button>`); b.onclick = () => { m.hidden = true; fn(); }; m.appendChild(b); }
    const r = this._lastClick || { x: 200, y: 200 }; m.style.left = Math.min(window.innerWidth - 140, r.x) + 'px'; m.style.top = Math.min(window.innerHeight - 120, r.y) + 'px';
  },
  startAssign(a) { this.assign = a; document.body.classList.add('assigning'); G.toast('Bấm vào một ô trên thanh phím để gán (Esc để huỷ)'); },

  action(act, d) {
    const S = G.S;
    switch (act) {
      case 'inv': return this.itemMenu(+d.i, d.mode);
      case 'uneq': { if (this.panel === 'npc' && this.npcTab === 'enh') { this.enhSel = { where: 'equip', idx: d.slot }; return this.renderPanel(); } return G.unequip(d.slot); }
      case 'stat': if (S.statPts > 0) { S.statPts--; S[d.k]++; G.recalc(); this.refresh(); } return;
      case 'mast': {
        const k = d.k; if (S.masteryPts <= 0) return G.toast('Hết điểm tinh thông', 'bad');
        if (S.masteries[k] >= S.level) return G.toast('Tinh thông không vượt quá cấp nhân vật', 'bad');
        S.masteries[k]++; S.masteryPts--; G.recalc(); this.refresh(); return;
      }
      case 'learn': {
        const sk = G.SKILLS[d.id], r = (S.skills[d.id] || 0) + 1, cost = G.skillCost(sk, r);
        if (sk.m === 'heal') { if (!S.flags.heal) return G.toast('Hoàn thành nhiệm vụ "Học Y thuật"', 'bad'); if (S.level < sk.req) return G.toast(`Cần cấp ${sk.req}`, 'bad'); }
        else if ((S.masteries[sk.m] || 0) < sk.req) return G.toast(`Cần tinh thông ${G.MASTERIES[sk.m].name} ${sk.req}`, 'bad');
        if (r > G.SKILL_MAX_RANK) return;
        if (S.sp < cost) return G.toast(`Cần ${G.fmt(cost)} SP`, 'bad');
        S.sp -= cost; S.skills[d.id] = r;
        if (r === 1 && !sk.type && !S.auto.attack.includes(d.id)) S.auto.attack.push(d.id);
        if (r === 1) { const i = S.hotbar.indexOf(null); if (i >= 0 && i < 10) S.hotbar[i] = { t: 'skill', id: d.id }; }
        G.sfx('quest'); this.refresh(); return;
      }
      case 'assignSk': return this.startAssign({ t: 'skill', id: d.id });
      case 'buy': { const it = this.shopStock[+d.i]; const q = it.stack ? Number(d.q || 1) : 1; return G.buy(it, q); }
      case 'tab': this.npcTab = d.tab; this.enhSel = null; return this.renderPanel();
      case 'enhGo': if (this.enhSel) G.enhance(this.enhSel.where, this.enhSel.idx); return;
      case 'take': { const it = S.storage[+d.i]; if (!it) return; if (it.stack) { const l = G.addStack(S.inv, it.id, it.n); if (l) { it.n = l; G.toast('Túi đầy', 'bad'); } else S.storage[+d.i] = null; } else { if (!G.addGear(S.inv, it)) return G.toast('Túi đầy', 'bad'); S.storage[+d.i] = null; } return this.refresh(); }
      case 'tp': { const zi = +d.zi, fee = +d.fee; if (G.trade.blocksTeleport()) return G.toast('Đang chở hàng, không thể dịch chuyển', 'bad'); if (S.gold < fee) return G.toast('Không đủ vàng', 'bad'); S.gold -= fee; this.close(); G.teleportTown(zi); return; }
      case 'heal': G.P.hp = G.P.maxHp; G.P.mp = G.P.maxMp; G.P.st.burn = null; G.toast('Đã chữa thương', 'good'); return;
      case 'acceptQ': { const q = G.quests.byId(d.id); G.quests.accept(q); return this.close(); }
      case 'register': return G.trade.register(d.job);
      case 'quitJob': return G.trade.quit();
      case 'animal': return G.trade.buyAnimal(d.type);
      case 'goods': return G.trade.buyGoods(d.g, +d.q);
      case 'sellGoods': return G.trade.sellGoods();
      case 'guards': return G.trade.hireGuards(+d.n);
      case 'contract': return G.trade.acceptContract(d.to);
      case 'intel': return G.trade.buyIntel();
      case 'sellStolen': return G.trade.sellStolen();
      case 'autoSk': { const id = d.id, a = S.auto.attack; const i = a.indexOf(id); if (i >= 0) a.splice(i, 1); else a.push(id); return this.renderPanel(); }
      case 'autoUp': { const a = S.auto.attack, i = a.indexOf(d.id); if (i > 0) { [a[i - 1], a[i]] = [a[i], a[i - 1]]; } return this.renderPanel(); }
      case 'qaStart': G.qa.start(); return this.renderPanel();
      case 'qaStop': G.qa.stop(); return this.renderPanel();
      case 'save': G.doSave(); return G.toast('Đã lưu', 'good');
      case 'export': G.doSave(); return this.exportDialog(S);
      case 'sound': G.audio.on = !G.audio.on; return this.renderPanel();
      case 'quit': G.doSave(); G.running = false; G.auto.on = false; this.close(); return this.showTitle();
    }
  },

  panel_char() {
    const S = G.S, P = G.P, st = P.st;
    const slot = (k) => { const it = S.equip[k]; const col = it ? G.RARITY[it.rarity].color : '#444';
      return `<div class="eq" data-act="uneq" data-slot="${k}" ${it ? `data-tip-eq="${k}"` : ''} style="border-color:${col};${it ? `background-image:url(${G.iconFor(it)})` : ''}">${it ? (it.plus ? `<span class="cnt">+${it.plus}</span>` : '') : `<span class="eqn">${G.SLOT_NAME[k]}</span>`}</div>`; };
    const row = (l, v) => `<div class="srow"><span>${l}</span><b>${v}</b></div>`;
    const plus = (k) => S.statPts > 0 ? `<button class="btn tiny" data-act="stat" data-k="${k}">+</button>` : '';
    return { title: 'Nhân vật & Túi đồ', body: `<div class="char">
      <div class="doll">
        <div class="eqcol">${slot('head')}${slot('shoulder')}${slot('chest')}${slot('hands')}${slot('legs')}${slot('feet')}</div>
        <canvas id="dollcv" width="150" height="230"></canvas>
        <div class="eqcol">${slot('weapon')}${slot('shield')}${slot('neck')}${slot('ear')}${slot('ring1')}${slot('ring2')}</div>
      </div>
      <div class="stats">
        <div class="srow"><span>Sức mạnh</span><b>${st.str} ${plus('str')}</b></div>
        <div class="srow"><span>Trí lực</span><b>${st.int} ${plus('int')}</b></div>
        ${S.statPts ? `<div class="good">Điểm chỉ số chưa dùng: ${S.statPts}</div>` : ''}
        ${row('HP', P.maxHp)}${row('MP', P.maxMp)}${row('Công vật lý', st.patk)}${row('Công phép', st.matk)}
        ${row('Thủ vật lý', st.pdef)}${row('Thủ phép', st.mdef)}${row('Chí mạng', st.crit + '%')}${row('Đỡ đòn', st.block + '%')}
        ${row('Né tránh', Math.round(st.dodge))}${row('Kháng trạng thái', st.resist + '%')}${row('Tốc chạy', Math.round(st.speed))}
        ${row('Vàng', G.fmt(S.gold))}${row('Đã hạ', G.fmt(S.kills) + ' quái')}
      </div></div>
      <div class="lbl">Túi đồ (${48 - G.freeSlots(S.inv)}/48) — bấm vào đồ để mặc/dùng</div>${this.invGrid('use')}` };
  },
  afterChar() {
    const cv = $('#dollcv'); if (!cv) return; const c = cv.getContext('2d'); c.clearRect(0, 0, 150, 230);
    G.drawHumanoid(c, 75, 210, G.P.look, { face: 1, scale: 2.8, now: G.time });
  },
  panel_skills() {
    const S = G.S;
    let s = `<div class="note">Điểm tinh thông: <b>${S.masteryPts}</b> · SP: <b>${G.fmt(S.sp)}</b> · Tinh thông tối đa = cấp nhân vật (${S.level}). Mỗi cấp tinh thông +1% sát thương hệ đó.</div>`;
    for (const k of [...G.WEAPON_MASTERIES, ...G.FORCE_MASTERIES, 'heal']) {
      const M = G.MASTERIES[k], lv = k === 'heal' ? (S.flags.heal ? S.level : 0) : S.masteries[k];
      if (k === 'heal' && !S.flags.heal) { s += `<div class="mast"><div class="mhead" style="color:${M.color}">${M.name}<small> — mở bằng nhiệm vụ "Học Y thuật" (cấp 5)</small></div></div>`; continue; }
      s += `<div class="mast"><div class="mhead" style="color:${M.color}">${M.name} <small>${M.kind}${k !== 'heal' ? ` · Tinh thông ${lv}` : ''}</small>
        ${k !== 'heal' && S.masteryPts > 0 && lv < S.level ? `<button class="btn tiny" data-act="mast" data-k="${k}">+1</button>` : ''}</div><div class="sklist">`;
      for (const id in G.SKILLS) {
        const sk = G.SKILLS[id]; if (sk.m !== k) continue;
        const r = S.skills[id] || 0, ok = k === 'heal' ? S.level >= sk.req : lv >= sk.req;
        const cost = r < G.SKILL_MAX_RANK ? G.skillCost(sk, r + 1) : 0;
        s += `<div class="sk ${ok ? '' : 'locked'}" data-tip-sk="${id}"><img src="${this.skillIcon(id)}"><div class="skn">${sk.name}<small>${r ? `Bậc ${r}/${G.SKILL_MAX_RANK}` : `Cần ${k === 'heal' ? 'cấp' : 'tinh thông'} ${sk.req}`}</small></div>
          ${ok && r < G.SKILL_MAX_RANK ? `<button class="btn tiny" data-act="learn" data-id="${id}">${r ? 'Nâng' : 'Học'} ${G.fmt(cost)} SP</button>` : ''}
          ${r ? `<button class="btn tiny" data-act="assignSk" data-id="${id}">Gán phím</button>` : ''}</div>`;
      }
      s += '</div></div>';
    }
    return { title: 'Kỹ năng', body: s };
  },
  questGoalText(q) {
    if (q.type === 'kill') return Object.keys(q.goal).map((k) => { const zi = G.qa.zoneOfMob(k); return `Diệt ${q.goal[k]} ${G.MONSTERS[k].name}${zi >= 0 ? ` (${G.ZONES[zi].name})` : ''}`; }).join(', ');
    if (q.type === 'talk') { const [t, n] = q.npc.split(':'); return `Gặp ${G.TOWN_NPCS[t].find((x) => x.id === n).name} ở ${G.TOWN_NAME[t]}`; }
    return 'Đăng ký một nghề và hoàn thành 1 chuyến';
  },
  questRewardText(q) {
    const R = q.reward, parts = [];
    parts.push(`${G.fmt(G.questExp(q))} EXP`); if (R.gold) parts.push(`${G.fmt(R.gold)} vàng`);
    for (const [id, n] of R.items || []) parts.push(`${n} ${G.CONSUMABLES[id].name}`);
    if (R.gear) parts.push(`${R.gear.kind === 'weapon' ? 'Vũ khí' : 'Giáp'} ${G.RARITY[R.gear.rarity].name} cấp ${R.gear.ilvl}`);
    if (R.unlock === 'heal') parts.push('Mở Y Thuật'); if (R.unlock === 'jobs') parts.push('Mở nghề buôn');
    return parts.join(' · ');
  },
  panel_quest() {
    const S = G.S, cur = G.quests.current(), nx = G.quests.next();
    const focus = cur || nx;
    let s = '';
    if (focus) {
      const a = cur ? S.quests.active[cur.id] : null;
      let st = cur ? (G.quests.isComplete(cur) ? '<span class="good">Đã xong, về trả nhiệm vụ</span>' : 'Đang làm') : (S.level >= nx.lv ? 'Chưa nhận' : `<span class="bad">Cần cấp ${nx.lv}</span>`);
      s += `<div class="qcur"><b>${G.esc(focus.name)}</b> · ${st}<p>${G.esc(focus.text)}</p>
        <div class="note">Mục tiêu: ${G.esc(this.questGoalText(focus))}${a && focus.type === 'kill' ? ' — ' + Object.keys(focus.goal).map((k) => `${a.progress[k] || 0}/${focus.goal[k]}`).join(', ') : ''}<br>Nơi nhận/trả: ${G.esc(G.quests.giverName(focus))}<br>Thưởng: ${G.esc(this.questRewardText(focus))}</div>
        <div class="row">${G.qa.on ? '<button class="btn red" data-act="qaStop">Dừng tự làm nhiệm vụ</button>' : '<button class="btn gold" data-act="qaStart">▶ Tự làm nhiệm vụ này</button>'}</div>
        ${G.qa.on ? `<div class="qa-st">▶ ${G.esc(G.qa.status)}</div>` : ''}</div>`;
    }
    s += `<label class="chk"><input type="checkbox" id="qaChain" ${S.qaChain ? 'checked' : ''}> Trả xong thì tự nhận nhiệm vụ kế tiếp (chưa đủ cấp thì tự đi luyện cấp ở bãi phù hợp)</label>`;
    s += '<p class="note">Chế độ tự làm: tự đi đến NPC nhận nhiệm vụ, tự đến bãi quái và bật Auto train, xong thì tự dùng Phù Hồi Thành/Dịch trạm về thành trả. Bấm xuống đất hoặc di chuyển để dừng.</p>';
    s += '<div class="lbl">Tất cả nhiệm vụ</div><div class="qlist">';
    G.QUESTS.forEach((q, i) => {
      const done = S.quests.done.includes(q.id), active = cur && cur.id === q.id, isNext = !cur && nx && nx.id === q.id;
      let cls = done ? 'done' : active ? 'active' : isNext ? 'next' : 'locked';
      let st = done ? '✓ Đã xong' : active ? (G.quests.isComplete(q) ? 'Về trả' : 'Đang làm') : isNext ? (S.level >= q.lv ? 'Có thể nhận' : `Cần cấp ${q.lv}`) : 'Chưa mở';
      s += `<div class="qrow ${cls}"><div class="qn"><span class="qi">${i + 1}</span><div><b>${G.esc(q.name)}</b> <small>cấp ${q.lv} · ${G.TOWN_NAME[q.giver]}</small><div class="qg">${G.esc(this.questGoalText(q))}</div><div class="qg">Thưởng: ${G.esc(this.questRewardText(q))}</div></div></div>
        <div class="qs">${st}${(active || isNext) && !G.qa.on ? '<button class="btn tiny gold" data-act="qaStart">Tự làm</button>' : ''}</div></div>`;
    });
    return { title: `Nhiệm vụ (${S.quests.done.length}/${G.QUESTS.length})`, body: s + '</div>' };
  },
  panel_map() {
    const zi = G.W.zone.zi;
    let s = '<div class="note">Con đường tơ lụa chạy từ Đông sang Tây. Cổng bên trái mỗi bản đồ dẫn sâu hơn về phía Tây.</div><div class="route">';
    G.ZONES.forEach((z, i) => {
      s += `<div class="rnode ${z.town ? 'town' : ''} ${i === zi ? 'here' : ''}"><b>${z.name}</b><small>${z.town ? 'Thành' : `cấp ${z.lv[0]}–${z.lv[1]}`}${z.boss ? ' · Boss: ' + G.MONSTERS[z.boss].name : z.elite ? ' · Tinh anh: ' + G.MONSTERS[z.elite].name : ''}${z.hideout ? ' · Sào huyệt Lục Lâm' : ''}</small></div>`;
    });
    return { title: 'Bản đồ thế giới', body: s + '</div>' };
  },
  panel_auto() {
    const S = G.S, A = S.auto;
    const learned = Object.keys(S.skills).filter((id) => !G.SKILLS[id].type);
    let s = `<div class="row"><button class="btn ${G.auto.on ? 'red' : 'gold'}" id="autoToggle">${G.auto.on ? 'Tắt Auto (Z)' : 'Bật Auto tại đây (Z)'}</button></div>
      <div class="lbl">Skill tấn công (thứ tự ưu tiên từ trên xuống)</div><div class="alist">`;
    for (const id of A.attack) if (S.skills[id]) s += `<div class="arow on"><img src="${this.skillIcon(id)}">${G.SKILLS[id].name}<button class="btn tiny" data-act="autoUp" data-id="${id}">▲</button><button class="btn tiny" data-act="autoSk" data-id="${id}">Bỏ</button></div>`;
    for (const id of learned) if (!A.attack.includes(id)) s += `<div class="arow"><img src="${this.skillIcon(id)}">${G.SKILLS[id].name}<button class="btn tiny" data-act="autoSk" data-id="${id}">Thêm</button></div>`;
    s += `</div><div class="form">
      <label>Bán kính train <input type="range" min="150" max="900" step="10" data-auto="radius" value="${A.radius}"><span>${A.radius}</span></label>
      <label>Uống bình HP khi dưới <input type="range" min="10" max="90" step="5" data-auto="hpAt" value="${A.hpAt}"><span>${A.hpAt}%</span></label>
      <label>Uống bình MP khi dưới <input type="range" min="5" max="90" step="5" data-auto="mpAt" value="${A.mpAt}"><span>${A.mpAt}%</span></label>
      <label>Dùng Hồi Xuân Thuật khi HP dưới <input type="range" min="10" max="90" step="5" data-auto="healAt" value="${A.healAt}"><span>${A.healAt}%</span></label>
      <label><input type="checkbox" data-autob="buffs" ${A.buffs ? 'checked' : ''}> Tự bật lại buff</label>
      <label><input type="checkbox" data-autob="avoidElite" ${A.avoidElite ? 'checked' : ''}> Tránh tinh anh & boss</label>
      <label><input type="checkbox" data-autob="townWhenEmpty" ${A.townWhenEmpty ? 'checked' : ''}> Hết bình / túi đầy: dùng Phù Hồi Thành, bán đồ, mua bình rồi tự đi về</label>
      <label><input type="checkbox" data-autob="stopOnLevel" ${A.stopOnLevel ? 'checked' : ''}> Dừng khi lên cấp</label>
      <div class="lbl">Nhặt đồ</div>
      <label><input type="checkbox" data-pick="gold" ${A.pick.gold ? 'checked' : ''}> Vàng</label>
      <label><input type="checkbox" data-pick="potion" ${A.pick.potion ? 'checked' : ''}> Bình thuốc</label>
      <label><input type="checkbox" data-pick="stone" ${A.pick.stone ? 'checked' : ''}> Đá luyện</label>
      <label>Trang bị từ <select data-pickr="gearRarity">${G.RARITY.map((r, i) => `<option value="${i}" ${A.pick.gearRarity === i ? 'selected' : ''}>${r.name}</option>`).join('')}<option value="9" ${A.pick.gearRarity === 9 ? 'selected' : ''}>Không nhặt</option></select></label>
    </div>`;
    return { title: 'Auto train', body: s };
  },
  afterAuto() {
    const A = G.S.auto, p = $('#panel');
    $('#autoToggle').onclick = () => { G.auto.toggle(); this.renderPanel(); };
    p.querySelectorAll('[data-auto]').forEach((i) => (i.oninput = () => { A[i.dataset.auto] = +i.value; i.nextElementSibling.textContent = i.value + (i.dataset.auto === 'radius' ? '' : '%'); }));
    p.querySelectorAll('[data-autob]').forEach((i) => (i.onchange = () => { A[i.dataset.autob] = i.checked; }));
    p.querySelectorAll('[data-pick]').forEach((i) => (i.onchange = () => { A.pick[i.dataset.pick] = i.checked; }));
    p.querySelectorAll('[data-pickr]').forEach((i) => (i.onchange = () => { A.pick.gearRarity = +i.value; }));
  },
  panel_job() {
    const S = G.S, J = S.job;
    let s = `<p>Nghề hiện tại: <b>${G.JOB_NAME[J.cur]}</b>${J.cur !== 'none' ? ` · Cấp ${G.trade.jobLv()}` : ''}</p>`;
    s += '<table class="tbl"><tr><th>Nghề</th><th>Cấp</th><th>EXP</th></tr>' + ['trader', 'hunter', 'thief'].map((j) => `<tr><td>${G.JOB_NAME[j]}</td><td>${G.trade.jobLv(j)}</td><td>${G.fmt(J.exp[j])}${G.trade.jobLv(j) < 7 ? ' / ' + G.fmt(G.JOB_EXP[G.trade.jobLv(j)]) : ''}</td></tr>`).join('') + '</table>';
    if (!S.flags.jobs) s += '<p class="note">Mở khoá sau khi hạ Ma Rơm Vương (nhiệm vụ chính) và đạt cấp 20.</p>';
    s += `<ul class="note"><li><b>Thương nhân</b>: đăng ký ở Hội Thương. Mua thú thồ, mua đặc sản rồi mang sang thành khác bán. Tuyến càng xa càng lời, càng nhiều đạo tặc.</li>
      <li><b>Bảo tiêu</b>: đăng ký ở Tiêu Cục. Nhận hợp đồng, đi cạnh xe hàng đến thành đích. Xe chờ nếu bạn đi xa; mỗi bản đồ có 2 đợt phục kích.</li>
      <li><b>Đạo tặc</b>: đăng ký ở Sào huyệt Lục Lâm (Rừng trúc Tây Sơn, Taklamakan). Mua tin, phá xe buôn, nhặt hàng, mang về Sào huyệt. Không được vào thành khi đang mang hàng cướp.</li></ul>`;
    s += `<p>Mức truy nã: ${J.wanted} ${J.wanted >= 3 ? '(cửa hàng tăng giá 50%, bảo tiêu săn lùng)' : ''}</p>`;
    s += `<p>Đại thương đoàn: ${G.eventActive() ? 'đang diễn ra' : 'lần tới sau ' + G.fmtTime(S.event.next - S.playTime) + ' chơi'}</p>`;
    return { title: 'Nghề buôn', body: s };
  },
  panel_settings() {
    const S = G.S;
    return { title: 'Cài đặt', body: `
      <div class="row"><button class="btn gold" data-act="save">Lưu ngay</button><button class="btn" data-act="export">Sao lưu (file / mã)</button><button class="btn" data-act="sound">Âm thanh: ${G.audio.on ? 'Bật' : 'Tắt'}</button></div>
      <p class="note">Game tự lưu vào trình duyệt mỗi 30 giây (2 bản xoay vòng chống hỏng). ${G.store.ok ? '' : '<b class="bad">Trang này đang chặn lưu trữ, hãy xuất file!</b>'} Lần xuất file gần nhất: ${S.lastExport ? new Date(S.lastExport).toLocaleString('vi-VN') : 'chưa có'}.</p>
      <p>Thời gian chơi: ${G.fmtTime(S.playTime)} · Số lần gục: ${S.deaths}</p>
      <details open class="help"><summary>Cách chơi</summary>${this.helpHTML()}</details>
      <div class="row"><button class="btn red" data-act="quit">Lưu & về màn hình chính</button></div>` };
  },

  // ---------- NPC
  openNpc(n) {
    this.open('npc', n);
  },
  panel_npc() {
    const n = this.npc, S = G.S, town = G.W.zone.Z.id;
    let s = '';
    const talk = G.quests.talk(n, town);
    if (talk) {
      s += `<div class="dialog">${G.esc(talk.text)}</div>`;
      if (talk.offer) s += `<div class="row"><button class="btn gold" data-act="acceptQ" data-id="${talk.offer.id}">Nhận nhiệm vụ</button></div>`;
    }
    const role = n.role;
    if (role === 'healer') s += `<div class="dialog">Ta có thể chữa lành vết thương cho ngươi.</div><div class="row"><button class="btn" data-act="heal">Chữa thương (miễn phí)</button></div>`;
    if (role === 'smith' || role === 'tailor' || role === 'grocer') {
      const tabs = role === 'smith' ? [['buy', 'Mua'], ['sell', 'Bán'], ['enh', 'Cường hoá']] : [['buy', 'Mua'], ['sell', 'Bán']];
      const tab = this.npcTab || 'buy';
      s += `<div class="tabs">${tabs.map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-act="tab" data-tab="${k}">${l}</button>`).join('')}</div>`;
      if (tab === 'buy') {
        if (!this.shopStock) this.shopStock = G.shopStock(role);
        s += `<div class="note">Vàng: ${G.fmt(S.gold)}${S.job.wanted >= 3 ? ' · <span class="bad">Bị truy nã: giá +50%</span>' : ''}</div><div class="shop">`;
        this.shopStock.forEach((it, i) => {
          const price = G.priceOf(it);
          s += `<div class="srow2" data-tip-shop="${i}"><img src="${G.iconFor(it)}"><span>${G.esc(G.itemName(it))}${it.stack ? '' : ` <small>(cấp ${G.itemReq(it)})</small>`}</span><b>${G.fmt(price)}</b>
            <button class="btn tiny" data-act="buy" data-i="${i}" data-q="1">Mua</button>${it.stack && !it.id.startsWith('stone') && it.id !== 'reset' ? `<button class="btn tiny" data-act="buy" data-i="${i}" data-q="10">×10</button>` : ''}</div>`;
        });
        s += '</div>';
      } else if (tab === 'sell') {
        s += `<div class="note">Bấm vào món đồ trong túi để bán. Vàng: ${G.fmt(S.gold)}</div>${this.invGrid('sell')}`;
      } else {
        const sel = this.enhSel, it = sel ? (sel.where === 'equip' ? S.equip[sel.idx] : S.inv[sel.idx]) : null;
        s += '<div class="note">Chọn một món trong túi bên dưới (hoặc đang mặc trong bảng Nhân vật) để cường hoá bằng Đá Luyện cùng bậc. Thất bại từ +5 trở lên tụt 1 cấp, không vỡ đồ.</div>';
        s += '<div class="enh">';
        if (it && !it.stack) {
          const stone = 'stone' + it.tier, cost = it.ilvl * 20 * (it.plus + 1), rate = it.plus < 10 ? G.ENHANCE_RATE[it.plus + 1] : 0;
          s += `<img src="${G.iconFor(it)}"><div><b style="color:${G.RARITY[it.rarity].color}">${G.esc(G.itemName(it))}</b><br>Lên +${it.plus + 1}: tỉ lệ ${Math.round(rate * 100)}% · ${G.fmt(cost)} vàng · 1 ${G.CONSUMABLES[stone].name} (có ${G.countItem(S.inv, stone)})</div>
            <button class="btn gold" data-act="enhGo" ${it.plus >= 10 ? 'disabled' : ''}>Cường hoá</button>`;
        } else s += '<div>Chưa chọn đồ</div>';
        s += `</div><div class="lbl">Đang mặc</div><div class="grid inv">${G.SLOTS.filter((k) => S.equip[k]).map((k) => `<div class="cell item" data-act="uneq" data-slot="${k}" data-tip-eq="${k}" style="border-color:${G.RARITY[S.equip[k].rarity].color};background-image:url(${G.iconFor(S.equip[k])})">${S.equip[k].plus ? `<span class="cnt">+${S.equip[k].plus}</span>` : ''}</div>`).join('')}</div>`;
        s += `<div class="lbl">Túi đồ</div>${this.invGrid('enh')}`;
      }
    }
    if (role === 'storage') {
      s += `<div class="note">Bấm đồ trong túi để cất vào kho; bấm đồ trong kho để lấy ra.</div><div class="lbl">Kho (${120 - G.freeSlots(S.storage)}/120)</div><div class="grid inv store">`;
      S.storage.forEach((it, i) => { s += it ? `<div class="cell item" data-act="take" data-i="${i}" data-tip-st="${i}" style="border-color:${it.stack ? '#888' : G.RARITY[it.rarity].color};background-image:url(${G.iconFor(it)})">${it.stack ? `<span class="cnt">${it.n}</span>` : ''}</div>` : '<div class="cell"></div>'; });
      s += `</div><div class="lbl">Túi đồ</div>${this.invGrid('store')}`;
    }
    if (role === 'teleport') {
      s += '<div class="dialog">Ngựa trạm đưa khách đến những thành đã từng ghé.</div><div class="shop">';
      for (const t of G.TOWNS) {
        const zi = G.ZONE_INDEX[t]; if (zi === G.W.zone.zi) continue;
        const fee = 40 * Math.abs(zi - G.W.zone.zi) * Math.max(1, Math.floor(S.level / 5));
        s += `<div class="srow2"><span>${G.TOWN_NAME[t]}</span><b>${S.visited[t] ? G.fmt(fee) + ' vàng' : 'Chưa ghé'}</b>${S.visited[t] ? `<button class="btn tiny" data-act="tp" data-zi="${zi}" data-fee="${fee}">Đi</button>` : ''}</div>`;
      }
      s += '</div>';
      if (G.trade.blocksTeleport()) s += '<p class="bad">Đang chở hàng: không được dịch chuyển.</p>';
    }
    if (role === 'guild') s += this.guildHTML(town);
    if (role === 'escort') s += this.escortHTML(town);
    if (role === 'hideout') s += this.hideoutHTML();
    return { title: G.esc(n.name), body: s };
  },
  jobGate(job) {
    const S = G.S, J = S.job;
    if (J.cur === job) return '';
    if (!S.flags.jobs || S.level < 20) return `<p class="note">Cần cấp 20 và đã hạ Ma Rơm Vương để đăng ký ${G.JOB_NAME[job]}.</p>`;
    return `<div class="row"><button class="btn gold" data-act="register" data-job="${job}">Đăng ký ${G.JOB_NAME[job]}${J.cur !== 'none' ? ' (1.000 vàng)' : ''}</button></div>`;
  },
  guildHTML(town) {
    const S = G.S, J = S.job, T = G.trade;
    let s = '<div class="dialog">Hội Thương mua bán đặc sản. Hàng mang càng xa bán càng được giá, nhưng đường xa lắm đạo tặc.</div>';
    const gate = this.jobGate('trader'); if (gate) { s += gate; s += this.priceTable(town); return s; }
    s += `<p>Thương nhân cấp ${T.jobLv()} · Vàng: ${G.fmt(S.gold)}</p>`;
    s += '<div class="lbl">Thú thồ</div><div class="shop">';
    for (const k in G.PACK_ANIMALS) { const A = G.PACK_ANIMALS[k]; s += `<div class="srow2"><span>${A.name} <small>${A.cap} kiện · cần cấp nghề ${A.jobLv}</small></span><b>${G.fmt(A.price)}</b>${J.animal && J.animal.type === k ? '<span class="good">Đang có</span>' : `<button class="btn tiny" data-act="animal" data-type="${k}">Mua</button>`}</div>`; }
    s += '</div>';
    if (J.animal) {
      s += `<div class="lbl">Đặc sản ${G.TOWN_NAME[town]} · Hàng đang chở: ${T.cargoCount()}/${T.capacity()}</div><div class="shop">`;
      for (const g in G.GOODS) if (G.GOODS[g].town === town) s += `<div class="srow2"><span>${G.GOODS[g].name}</span><b>${G.fmt(T.price(town, g))}</b><button class="btn tiny" data-act="goods" data-g="${g}" data-q="1">+1</button><button class="btn tiny" data-act="goods" data-g="${g}" data-q="5">+5</button><button class="btn tiny" data-act="goods" data-g="${g}" data-q="99">Đầy</button></div>`;
      s += '</div>';
      if (T.cargoCount()) {
        let rev = 0; for (const g in J.cargo) rev += J.cargo[g] * T.price(town, g, true);
        s += `<div class="row"><button class="btn gold" data-act="sellGoods">Bán toàn bộ hàng tại đây: ${G.fmt(rev)} vàng (vốn ${G.fmt(J.cargoCost || 0)})</button></div>`;
      }
      s += `<div class="row"><button class="btn" data-act="guards" data-n="1">Thuê 1 tiêu sư (${G.fmt(100 + S.level * 12)} vàng)</button><span class="note">Đang có ${T.allies.length}/3</span></div>`;
    }
    s += this.priceTable(town);
    s += '<div class="row"><button class="btn red small" data-act="quitJob">Bỏ nghề</button></div>';
    return s;
  },
  priceTable(town) {
    let s = '<div class="lbl">Giá thu mua tại thành này</div><table class="tbl"><tr><th>Hàng</th><th>Xuất xứ</th><th>Giá bán ở đây</th></tr>';
    for (const g in G.GOODS) s += `<tr><td>${G.GOODS[g].name}</td><td>${G.TOWN_NAME[G.GOODS[g].town]}</td><td>${G.fmt(G.trade.price(town, g, true))}</td></tr>`;
    return s + '</table>';
  },
  escortHTML(town) {
    const S = G.S, J = S.job, T = G.trade;
    let s = '<div class="dialog">Tiêu Cục nhận hộ tống hàng cho các thương đoàn. Giữ xe an toàn đến nơi để nhận tiền công.</div>';
    const gate = this.jobGate('hunter'); if (gate) return s + gate;
    s += `<p>Bảo tiêu cấp ${T.jobLv()}</p>`;
    if (J.contract) return s + `<p>Đang hộ tống đến ${G.TOWN_NAME[J.contract.to]} (${Math.round(J.contract.pct * 100)}% hàng).</p>`;
    s += '<div class="lbl">Hợp đồng</div><div class="shop">';
    for (const t of G.TOWNS) if (t !== town) {
      const steps = T.steps(town, t), val = Math.round((350 + S.level * 45) * steps * (1 + T.jobLv() * 0.15));
      s += `<div class="srow2"><span>Đến ${G.TOWN_NAME[t]} <small>${steps - 1} bản đồ</small></span><b>${G.fmt(val)} vàng</b><button class="btn tiny" data-act="contract" data-to="${t}">Nhận</button></div>`;
    }
    s += '</div><div class="row"><button class="btn red small" data-act="quitJob">Bỏ nghề</button></div>';
    return s;
  },
  hideoutHTML() {
    const S = G.S, J = S.job, T = G.trade;
    let s = '<div class="dialog">Lục Lâm hảo hán không hỏi xuất thân. Có tin về đoàn buôn thì cứ việc ra tay.</div>';
    const gate = this.jobGate('thief'); if (gate) return s + gate;
    s += `<p>Đạo tặc cấp ${T.jobLv()} · Truy nã ${J.wanted}</p>`;
    s += `<div class="row"><button class="btn gold" data-act="intel">Mua tin đoàn buôn (${G.fmt(150 + S.level * 15)} vàng)</button></div>`;
    if (J.stolen && J.stolen.n) s += `<div class="row"><button class="btn gold" data-act="sellStolen">Tiêu thụ ${J.stolen.n} kiện hàng cướp (${G.fmt(J.stolen.value)} vàng)</button></div>`;
    s += '<div class="row"><button class="btn red small" data-act="quitJob">Bỏ nghề</button></div>';
    return s;
  },

  confirm(msg, onYes) {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="mbox"><p>${G.esc(msg)}</p><div class="row" style="justify-content:center"><button class="btn" id="cfNo">Huỷ</button><button class="btn gold" id="cfYes">Đồng ý</button></div></div>`;
    $('#cfNo').onclick = () => { m.hidden = true; };
    $('#cfYes').onclick = () => { m.hidden = true; onYes(); };
  },
  exportDialog(S) {
    const code = btoa(unescape(encodeURIComponent(G.packSave(S))));
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="mbox wide"><h2>Sao lưu nhân vật ${G.esc(S.name)}</h2>
      <p class="note">Tải file .srsave, hoặc sao chép mã dưới đây và cất ở nơi an toàn. Dùng "Nhập" ở màn hình chính để nạp lại trên máy khác.</p>
      <textarea id="saveCode" readonly>${code}</textarea>
      <div class="row" style="justify-content:center"><button class="btn gold" id="exDl">Tải file</button><button class="btn" id="exCp">Sao chép mã</button><button class="btn" id="exClose">Đóng</button></div><div id="exMsg" class="note"></div></div>`;
    $('#exClose').onclick = () => { m.hidden = true; };
    $('#exDl').onclick = () => { try { G.exportSave(S); $('#exMsg').textContent = 'Nếu không thấy file tải về (một số trang nhúng chặn tải), hãy dùng Sao chép mã.'; } catch (e) { $('#exMsg').textContent = 'Không tải được, hãy dùng Sao chép mã.'; } };
    $('#exCp').onclick = async () => { const ta = $('#saveCode'); ta.select(); let ok = false; try { await navigator.clipboard.writeText(code); ok = true; } catch (e) { try { ok = document.execCommand('copy'); } catch (e2) { ok = false; } } $('#exMsg').textContent = ok ? 'Đã sao chép mã lưu.' : 'Hãy bôi đen mã và sao chép thủ công.'; S.lastExport = Date.now(); };
  },
  importDialog(slot) {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="mbox wide"><h2>Nhập nhân vật vào ô ${slot + 1}</h2>
      <p class="note">Chọn file .srsave hoặc dán mã lưu vào ô dưới.</p>
      <input type="file" id="impFile" accept=".srsave,.txt"><textarea id="impCode" placeholder="Dán mã lưu ở đây"></textarea>
      <div class="row" style="justify-content:center"><button class="btn" id="imClose">Huỷ</button><button class="btn gold" id="imGo">Nạp</button></div><div id="imMsg" class="bad"></div></div>`;
    const load = (txt) => { const s = G.importSaveText(String(txt)); if (!s) { $('#imMsg').textContent = 'Mã lưu không hợp lệ hoặc đã bị sửa.'; return; } s.slot = slot; G.writeSave(s); m.hidden = true; G.ui.showTitle(); };
    $('#imClose').onclick = () => { m.hidden = true; };
    $('#imGo').onclick = () => load($('#impCode').value);
    $('#impFile').onchange = (e) => { const f = e.target.files[0]; if (!f) return; const rd = new FileReader(); rd.onload = () => load(rd.result); rd.readAsText(f); };
  },
  deathDialog(loss) {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="mbox"><h2>Bạn đã gục ngã</h2><p>Mất ${G.fmt(loss)} EXP.</p><button class="btn gold" id="respawn">Hồi sinh ở thành gần nhất</button></div>`;
    $('#respawn').onclick = () => { m.hidden = true; G.respawn(); };
  },
  ending() {
    const m = $('#modal'); m.hidden = false;
    m.innerHTML = `<div class="mbox"><h2>Con đường tơ lụa yên bình</h2><p>Hắc Phong Giáo Chủ đã bị tiêu diệt. Các thương đoàn lại nối nhau đi về phía Tây, và gia nghiệp nhà bạn được gây dựng lại.</p><p>Bạn có thể tiếp tục luyện cấp, buôn bán và săn đồ Truyền thuyết.</p><button class="btn gold" id="endok">Tiếp tục</button></div>`;
    $('#endok').onclick = () => { m.hidden = true; };
    G.requestSave(true);
  },
};

// Gắn hậu xử lý sau khi vẽ bảng
(function () {
  const orig = G.ui.renderPanel;
  G.ui.renderPanel = function () { orig.call(this); if (this.panel === 'char') this.afterChar(); if (this.panel === 'auto') this.afterAuto(); if (this.panel === 'quest') { const c = $('#qaChain'); if (c) c.onchange = () => { G.S.qaChain = c.checked; }; } };
})();
