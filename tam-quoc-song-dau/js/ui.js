/* =====================================================================
   GIAO DIỆN MENU: tiêu đề, chiến dịch, chuẩn bị trận, doanh trại, đấu trường,
   cài đặt, tạm dừng, kết quả. (DOM thuần, không thư viện)
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.UI = (function () {
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const SCREENS = { title: 'sTitle', camp: 'sCamp', prep: 'sPrep', barracks: 'sBarracks', arena: 'sArena', help: 'sHelp', settings: 'sSettings', pause: 'sPause', result: 'sResult' };
  const TPL_IC = { wave: '☾', dash: '➤', spin: '✺', quake: '◎', rain: '⁂', upper: '⇑', fan: '⋔', buff: '✚', roar: '◉', tornado: '૭', pillar: '|||', beam: '═' };
  let cur = 'title', prep = { bi: 0, hero: 'luubi', hard: false }, barTab = 'forge', barHero = null, arenaHero = null, barFrom = 'title';

  function show(name) {
    cur = name;
    $('scr').classList.toggle('hide', !name);
    for (const k in SCREENS) $(SCREENS[k]).classList.toggle('hide', k !== name);
    document.querySelectorAll('[data-gold]').forEach(e => e.textContent = '🪙 ' + TQ.fmt(TQ.S.gold));
    if (name === 'title') renderTitle();
    if (name === 'camp') renderCamp();
    if (name === 'prep') renderPrep();
    if (name === 'barracks') renderBarracks();
    if (name === 'arena') renderArena();
    if (name === 'settings') renderSettings();
    TQ.Audio.play('ui');
  }
  function toast(s, t) { const e = $('toast'); e.textContent = s; e.classList.remove('hide'); clearTimeout(toast.h); toast.h = setTimeout(() => e.classList.add('hide'), t || 2200); }

  /* ---------- Tiêu đề: tranh hai tướng đối đầu ---------- */
  function renderTitle() {
    const c = $('titleArt'), g = c.getContext('2d'), t = performance.now() / 1000;
    const W = c.width, H = c.height;
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#2a0e0a'); sky.addColorStop(0.6, '#a8401c'); sky.addColorStop(1, '#f0a040');
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(W / 2, H * 0.62, 70, 0, Math.PI * 2); g.fill();
    g.fillStyle = '#4a1a10'; g.beginPath(); g.moveTo(0, H);
    for (let x = 0; x <= W; x += 16) g.lineTo(x, H * 0.72 - Math.sin(x * 0.02) * 20 - Math.sin(x * 0.05) * 8); g.lineTo(W, H); g.fill();
    g.fillStyle = '#1a0a06'; g.fillRect(0, H * 0.86, W, H);
    for (let i = 0; i < 18; i++) { const x = 20 + i * 36; g.fillStyle = '#2a120a'; g.beginPath(); g.arc(x, H * 0.84, 10, 0, 7); g.fill(); g.strokeStyle = '#2a120a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 6, H * 0.84); g.lineTo(x + 6, H * 0.84 - 34); g.stroke(); }
    const hero = TQ.HERO_BY_ID[TQ.S.last] || TQ.HEROES[1];
    TQ.Draw.portrait(g, hero.look, W * 0.3, H * 0.9, 1.35, t, 1);
    TQ.Draw.portrait(g, TQ.GENERALS.lubo.look, W * 0.7, H * 0.9, 1.35, t + 1, -1);
    const n = TQ.clearedCount();
    $('titleInfo').textContent = n ? `Đã qua ${n}/15 trận · ${TQ.fmt(TQ.S.stats.ko)} KO · ${TQ.S.stats.gens} tướng bị hạ` : 'Tiến trình tự lưu trên trình duyệt này.';
  }

  /* ---------- Chiến dịch ---------- */
  /* Có thể nâng cấp gì không (hiện chấm đỏ ở lối tắt Doanh trại) */
  function canUpgrade() {
    const C = TQ.CB, S = TQ.S, p = S.heroes[S.last] || S.heroes.luubi;
    const costs = [];
    if (p.wpn < C.WPN_MAX) costs.push(C.WPN_COST(p.wpn));
    if (S.armor < C.ARM_MAX) costs.push(C.ARM_COST(S.armor));
    if (S.horse < C.HORSE_MAX) costs.push(C.HORSE_COST(S.horse));
    for (const t of TQ.TREASURES) if (!S.treasures.includes(t.id)) costs.push(t.cost);
    return costs.some(c => S.gold >= c);
  }
  function openBarracks(from) { barFrom = from || 'title'; if (from === 'prep') barHero = prep.hero; show('barracks'); }
  function renderCamp() {
    $('campBar').querySelector('.dot').classList.toggle('hide', !canUpgrade());
    const n = TQ.clearedCount();
    $('campList').innerHTML = TQ.BATTLES.map((B, i) => {
      const c = TQ.S.camp[i] || {}, lock = i > n, st = c.stars || 0;
      const gens = [...B.gens, B.boss].map(g => TQ.GENERALS[g].name).join(', ');
      return `<button class="cb ${lock ? 'lock' : ''} ${i < 4 ? 'easy' : ''}" data-bi="${i}" ${lock ? 'disabled' : ''}>
        <span class="no">${i + 1}</span><b>${esc(B.name)}</b>
        <span class="st">${lock ? '🔒' : '★'.repeat(st) + '☆'.repeat(3 - st)}${c.hard ? '<em>Ác chiến ✓</em>' : `<em>Cấp ${B.lv}</em>`}</span>
        <small>${esc(TQ.FORMS[B.form].name)} · ${esc(gens)}</small></button>`;
    }).join('');
  }
  $('campList').addEventListener('click', e => { const b = e.target.closest('.cb'); if (!b || b.disabled) return; prep.bi = +b.dataset.bi; prep.hard = false; show('prep'); });

  /* ---------- Chuẩn bị: chọn tướng, độ khó, 4 chiêu ---------- */
  function heroCardsHTML(sel, showLock) {
    return TQ.HEROES.map(h => {
      const ok = TQ.heroUnlocked(h), p = TQ.S.heroes[h.id];
      if (!ok && !showLock) return '';
      return `<button class="hc ${sel === h.id ? 'on' : ''} ${ok ? '' : 'lock'}" data-h="${h.id}" ${ok ? '' : 'disabled'}>
        ${ok ? `<span class="lv">Cấp ${p.lv}</span>` : ''}<canvas width="160" height="150" data-por="${h.id}"></canvas>
        <b>${esc(h.name)}</b><small>${ok ? esc(h.title) : 'Mở sau trận ' + h.unlock}</small></button>`;
    }).join('');
  }
  function drawPortraits(root) {
    root.querySelectorAll('canvas[data-por]').forEach(c => {
      const g = c.getContext('2d'), h = TQ.HERO_BY_ID[c.dataset.por];
      g.clearRect(0, 0, c.width, c.height);
      const gr = g.createRadialGradient(80, 70, 10, 80, 70, 90); gr.addColorStop(0, TQ.EL[h.el][0] + '66'); gr.addColorStop(1, '#0000'); g.fillStyle = gr; g.fillRect(0, 0, 160, 150);
      TQ.Draw.portrait(g, h.look, 72, 140, 1.15, 0.3, 1);
    });
  }
  function renderPrep() {
    const B = TQ.BATTLES[prep.bi], c = TQ.S.camp[prep.bi] || {};
    if (!TQ.heroUnlocked(TQ.HERO_BY_ID[prep.hero])) prep.hero = 'luubi';
    $('prepTitle').textContent = `Trận ${prep.bi + 1}: ${B.name}`;
    $('prepStory').innerHTML = `${esc(B.story)}<br><b style="color:var(--gold)">Trận hình ${esc(TQ.FORMS[B.form].name)}</b> <span class="small">– ${esc(TQ.FORMS[B.form].desc)} Vị trí đồn và bản doanh thay đổi mỗi lần đánh.</span><br><span class="small">Phe địch: ${esc(TQ.FACTION[B.fac].name)} · Tướng: ${[...B.gens, B.boss].map(g => esc(TQ.GENERALS[g].name)).join(', ')} · Cấp đề xuất ${B.lv}${c.won ? ' · Đánh lại nhận 50% thưởng' : ''}</span>`;
    document.querySelectorAll('[data-diff]').forEach(b => { b.classList.toggle('on', +b.dataset.diff === (prep.hard ? 1 : 0)); if (b.dataset.diff === '1') { b.disabled = !c.won; b.title = c.won ? '' : 'Thắng trận ở mức Thường để mở'; } });
    $('prepStory').innerHTML += '<div class="lootline">Chiến lợi phẩm: ' + [...B.gens, B.boss].map(g => { const L = TQ.LOOT[g], lv = TQ.S.loot[g]; return `${L.icon} ${esc(L.name)}${lv ? ' (cấp ' + lv + ')' : ' (chưa có)'}`; }).join(' · ') + '</div>';
    $('heroCards').innerHTML = heroCardsHTML(prep.hero, true);
    drawPortraits($('heroCards'));
    renderQuickForge();
    renderSkillPick();
  }
  /* Rèn nhanh ngay trong màn hình chuẩn bị */
  function renderQuickForge() {
    const C = TQ.CB, S = TQ.S, h = TQ.HERO_BY_ID[prep.hero], p = S.heroes[prep.hero], st = TQ.heroStats(prep.hero);
    const item = (key, ic, label, lv, max, cost, note) => `<div class="qi"><b>${ic} ${label} +${lv}${pips(lv, max)}</b><button class="btn" data-q="${key}" ${lv >= max || S.gold < cost ? 'disabled' : ''}>${lv >= max ? 'Tối đa' : '🪙 ' + TQ.fmt(cost)}</button><small>${note}</small></div>`;
    $('quickForge').innerHTML = `<div class="qt"><span>Rèn nhanh · 🪙 ${TQ.fmt(S.gold)}</span><button class="btn sc" id="prepBar">⚒ Doanh trại ›</button></div>
      ${item('wpn', '⚔️', 'Vũ khí ' + esc(h.name), p.wpn, C.WPN_MAX, C.WPN_COST(p.wpn), 'Công hiện tại ' + TQ.fmt(st.atk))}
      ${item('arm', '🛡️', 'Giáp trận', S.armor, C.ARM_MAX, C.ARM_COST(S.armor), 'Máu ' + TQ.fmt(st.hp) + ' · Thủ ' + st.def)}
      ${item('horse', '🐎', 'Chiến mã', S.horse, C.HORSE_MAX, C.HORSE_COST(S.horse), 'Chạy nhanh hơn ở chiến trường')}
      <div class="qi" style="grid-column:1/-1"><small>Đang đeo: ${[...S.tEquip.map(id => { const t = TQ.TREASURES.find(x => x.id === id); return t.icon + ' ' + esc(t.name); }), ...S.lEquip.map(g => TQ.LOOT[g].icon + ' ' + esc(TQ.LOOT[g].name) + ' ' + S.loot[g])].join(' · ') || 'chưa có bảo vật'}</small></div>`;
  }
  $('quickForge').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.id === 'prepBar') { openBarracks('prep'); return; }
    if (buy(b.dataset.q, prep.hero)) { TQ.save(); renderPrep(); }
  });
  /* mua nâng cấp, trả về true nếu thành công */
  function buy(k, heroId) {
    const C = TQ.CB, S = TQ.S, p = S.heroes[heroId];
    let c = 0;
    if (k === 'wpn' && p.wpn < C.WPN_MAX) { c = C.WPN_COST(p.wpn); if (S.gold < c) return false; S.gold -= c; p.wpn++; toast('Rèn thành công! Vũ khí +' + p.wpn); }
    else if (k === 'arm' && S.armor < C.ARM_MAX) { c = C.ARM_COST(S.armor); if (S.gold < c) return false; S.gold -= c; S.armor++; toast('Giáp trận +' + S.armor); }
    else if (k === 'horse' && S.horse < C.HORSE_MAX) { c = C.HORSE_COST(S.horse); if (S.gold < c) return false; S.gold -= c; S.horse++; toast('Chiến mã +' + S.horse); }
    else return false;
    TQ.Audio.play('coin'); return true;
  }
  function renderSkillPick() {
    const h = TQ.HERO_BY_ID[prep.hero], p = TQ.S.heroes[h.id];
    $('skillPick').innerHTML = h.skills.map((s, i) => {
      const open = TQ.skillOpen(h.id, i), on = p.equip.includes(i);
      return `<button class="sk2 ${on ? 'on' : ''} ${open ? '' : 'lock'}" data-si="${i}" ${open ? '' : 'disabled'}>
        <span class="ic" style="background:${TQ.EL[s.el][0]}">${TPL_IC[s.tpl] || '✦'}</span><b>${esc(s.name)}${on ? ' · ' + 'UIOP'[p.equip.indexOf(i)] : ''}</b>
        <small>${open ? esc(s.desc) + ' Hồi ' + s.cd + 's.' : 'Mở ở cấp ' + TQ.CB.SKILL_UNLOCK_LV[i]}</small></button>`;
    }).join('') + `<div class="ultline" style="grid-column:1/-1">Vô Song / Tuyệt kỹ: <b>${esc(h.ult.name)}</b> – ${esc(h.ult.desc)}</div>
      <p class="hdesc" style="grid-column:1/-1">${esc(h.desc)}</p>`;
  }
  $('heroCards').addEventListener('click', e => { const b = e.target.closest('.hc'); if (!b || b.disabled) return; prep.hero = b.dataset.h; TQ.S.last = prep.hero; TQ.save(); renderPrep(); TQ.Audio.play('ui'); });
  $('skillPick').addEventListener('click', e => {
    const b = e.target.closest('.sk2'); if (!b || b.disabled) return;
    const p = TQ.S.heroes[prep.hero], i = +b.dataset.si, k = p.equip.indexOf(i);
    if (k >= 0) { if (p.equip.length > 1) p.equip.splice(k, 1); }
    else { if (p.equip.length >= 4) p.equip.shift(); p.equip.push(i); }
    TQ.save(); renderSkillPick(); TQ.Audio.play('ui');
  });
  document.querySelectorAll('[data-diff]').forEach(b => b.addEventListener('click', () => { if (b.disabled) return; prep.hard = b.dataset.diff === '1'; renderPrep(); }));
  $('goBattle').addEventListener('click', () => { TQ.S.last = prep.hero; TQ.save(); TQ.Main.startBattle(prep.bi, prep.hero, prep.hard); });

  /* ---------- Doanh trại ---------- */
  function pips(n, max) { let s = '<span class="pips">'; for (let i = 0; i < max; i++) s += `<i class="${i < n ? 'f' : ''}"></i>`; return s + '</span>'; }
  function renderBarracks() {
    document.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === barTab));
    $('barToBattle').classList.toggle('hide', barFrom !== 'prep');
    const C = TQ.CB, S = TQ.S, body = $('barBody');
    if (!barHero || !TQ.heroUnlocked(TQ.HERO_BY_ID[barHero])) barHero = S.last || 'luubi';
    if (barTab === 'forge') {
      const h = TQ.HERO_BY_ID[barHero], p = S.heroes[barHero];
      const wc = C.WPN_COST(p.wpn), ac = C.ARM_COST(S.armor), hc = C.HORSE_COST(S.horse);
      body.innerHTML = `<h3>Vũ khí của tướng</h3><div class="hcards">${heroCardsHTML(barHero, false)}</div>
        <div class="rows">
        <div class="urow"><span class="ic">⚔️</span><b>Rèn vũ khí ${esc(h.name)} +${p.wpn}${pips(p.wpn, C.WPN_MAX)}</b>
          <button class="btn" data-buy="wpn" ${p.wpn >= C.WPN_MAX || S.gold < wc ? 'disabled' : ''}>${p.wpn >= C.WPN_MAX ? 'Tối đa' : '🪙 ' + TQ.fmt(wc)}</button>
          <small>Mỗi cấp +${C.WPN_ATK * 100}% công cho riêng tướng này.</small></div>
        <div class="urow"><span class="ic">🛡️</span><b>Giáp trận +${S.armor}${pips(S.armor, C.ARM_MAX)}</b>
          <button class="btn" data-buy="arm" ${S.armor >= C.ARM_MAX || S.gold < ac ? 'disabled' : ''}>${S.armor >= C.ARM_MAX ? 'Tối đa' : '🪙 ' + TQ.fmt(ac)}</button>
          <small>Dùng chung mọi tướng. Mỗi cấp +${C.ARM_HP * 100}% máu, +${C.ARM_DEF} thủ.</small></div>
        <div class="urow"><span class="ic">🐎</span><b>Chiến mã +${S.horse}${pips(S.horse, C.HORSE_MAX)}</b>
          <button class="btn" data-buy="horse" ${S.horse >= C.HORSE_MAX || S.gold < hc ? 'disabled' : ''}>${S.horse >= C.HORSE_MAX ? 'Tối đa' : '🪙 ' + TQ.fmt(hc)}</button>
          <small>Mỗi cấp chạy nhanh hơn ${C.HORSE_SPD * 100}% ở chiến trường.</small></div>
        </div>`;
      drawPortraits(body);
    } else if (barTab === 'treasure') {
      body.innerHTML = `<p class="small">Đeo tối đa ${C.TREASURE_SLOTS} bảo vật, dùng chung cho mọi tướng.</p><div class="rows">` + TQ.TREASURES.map(t => {
        const own = S.treasures.includes(t.id), on = S.tEquip.includes(t.id);
        const btn = !own ? `<button class="btn" data-tr="${t.id}" ${S.gold < t.cost ? 'disabled' : ''}>🪙 ${TQ.fmt(t.cost)}</button>` : `<button class="btn ${on ? 'main' : ''}" data-te="${t.id}">${on ? 'Đang đeo' : 'Đeo'}</button>`;
        return `<div class="urow"><span class="ic">${t.icon}</span><b>${esc(t.name)}</b>${btn}<small>${esc(t.desc)}</small></div>`;
      }).join('') + '</div>';
    } else if (barTab === 'loot') {
      const owned = Object.keys(S.loot).length;
      body.innerHTML = `<p class="small">Mỗi tướng địch rơi một món riêng khi bị hạ lần đầu. Hạ lại tướng đó có ${Math.round(C.LOOT_UP_CHANCE * 100)}% nâng đồ lên cấp kế (tối đa 3, mỗi cấp +${C.LOOT_LV_BONUS * 100}% hiệu quả). Đấu trường cũng có thể rơi đồ. Đeo tối đa ${C.LOOT_SLOTS} món. Đã có ${owned}/20.</p><div class="rows">` + Object.entries(TQ.LOOT).map(([gid, L]) => {
        const lv = S.loot[gid] || 0, on = S.lEquip.includes(gid), src = TQ.GENERALS[gid].name;
        const bi = TQ.BATTLES.findIndex(B => B.boss === gid || B.gens.includes(gid));
        if (!lv) return `<div class="urow lk"><span class="ic">❔</span><b>${esc(L.name)}</b><span class="small">Chưa có</span><small>Rơi từ ${esc(src)} (trận ${bi + 1}) · ${esc(TQ.fxDesc(L.fx))}</small></div>`;
        return `<div class="urow"><span class="ic">${L.icon}</span><b>${esc(L.name)}<span class="lvtag">Cấp ${lv}</span></b><button class="btn ${on ? 'main' : ''}" data-le="${gid}">${on ? 'Đang đeo' : 'Đeo'}</button><small>${esc(TQ.fxDesc(L.fx, TQ.lootMult(lv)))} · từ ${esc(src)}</small></div>`;
      }).join('') + '</div>';
    } else {
      body.innerHTML = '<div class="rows">' + TQ.HEROES.map(h => {
        const ok = TQ.heroUnlocked(h), p = S.heroes[h.id];
        if (!ok) return `<div class="urow"><span class="ic">🔒</span><b>${esc(h.name)}</b><span></span><small>Mở sau khi thắng trận ${h.unlock}.</small></div>`;
        const st = TQ.heroStats(h.id), need = C.XP_NEED(p.lv);
        return `<div class="urow"><span class="ic" style="color:${TQ.EL[h.el][0]}">◆</span><b>${esc(h.name)} · Cấp ${p.lv}</b><span class="small">${p.lv >= C.HERO_LV_MAX ? 'Tối đa' : TQ.fmt(p.xp) + '/' + TQ.fmt(need) + ' KN'}</span>
          <small>Máu ${TQ.fmt(st.hp)} · Công ${TQ.fmt(st.atk)} · Thủ ${TQ.fmt(st.def)} · Vũ khí +${p.wpn}</small></div>`;
      }).join('') + `</div><h3>Thành tích</h3><div class="statgrid"><div>Tổng KO <b>${TQ.fmt(S.stats.ko)}</b></div><div>Tướng bị hạ <b>${S.stats.gens}</b></div><div>Kết liễu <b>${S.stats.finishers}</b></div><div>Thời gian chơi <b>${Math.floor(S.stats.playSec / 3600)}g ${Math.floor(S.stats.playSec / 60) % 60}p</b></div></div>`;
    }
    document.querySelectorAll('[data-gold]').forEach(e => e.textContent = '🪙 ' + TQ.fmt(S.gold));
  }
  document.querySelectorAll('[data-tab]').forEach(b => b.addEventListener('click', () => { barTab = b.dataset.tab; renderBarracks(); TQ.Audio.play('ui'); }));
  $('barBody').addEventListener('click', e => {
    const C = TQ.CB, S = TQ.S;
    const hc = e.target.closest('.hc'); if (hc && !hc.disabled) { barHero = hc.dataset.h; renderBarracks(); return; }
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.buy) buy(b.dataset.buy, barHero);
    if (b.dataset.le) { const id = b.dataset.le, k = S.lEquip.indexOf(id); if (k >= 0) S.lEquip.splice(k, 1); else { if (S.lEquip.length >= C.LOOT_SLOTS) S.lEquip.shift(); S.lEquip.push(id); } TQ.Audio.play('ui'); }
    if (b.dataset.tr) { const t = TQ.TREASURES.find(x => x.id === b.dataset.tr); if (S.gold >= t.cost) { S.gold -= t.cost; S.treasures.push(t.id); if (S.tEquip.length < C.TREASURE_SLOTS) S.tEquip.push(t.id); toast('Có được ' + t.name); TQ.Audio.play('coin'); } }
    if (b.dataset.te) { const id = b.dataset.te, k = S.tEquip.indexOf(id); if (k >= 0) S.tEquip.splice(k, 1); else { if (S.tEquip.length >= C.TREASURE_SLOTS) S.tEquip.shift(); S.tEquip.push(id); } TQ.Audio.play('ui'); }
    TQ.save(); renderBarracks();
  });

  /* ---------- Đấu trường ---------- */
  function renderArena() {
    if (!arenaHero || !TQ.heroUnlocked(TQ.HERO_BY_ID[arenaHero])) arenaHero = TQ.S.last || 'luubi';
    $('arenaHeroes').innerHTML = heroCardsHTML(arenaHero, false);
    drawPortraits($('arenaHeroes'));
    const met = TQ.metGenerals().length;
    $('arenaBest').textContent = `Kỷ lục: ${TQ.S.arenaBest}/${TQ.CB.ARENA_FIGHTS} trận thắng · Đã gặp ${met} tướng địch` + (met < 3 ? ' · Cần đánh qua ít nhất 2 trận chiến dịch để mở' : '');
    $('goArena').disabled = met < 3;
  }
  $('arenaHeroes').addEventListener('click', e => { const b = e.target.closest('.hc'); if (!b || b.disabled) return; arenaHero = b.dataset.h; renderArena(); });
  $('goArena').addEventListener('click', () => { TQ.S.last = arenaHero; TQ.save(); TQ.Main.startArena(arenaHero); });

  /* ---------- Cài đặt ---------- */
  function renderSettings() { $('setSound').checked = TQ.S.set.sound; $('setMusic').checked = TQ.S.set.music; $('setShake').checked = TQ.S.set.shake; $('resetAsk').classList.add('hide'); }
  $('setSound').onchange = e => { TQ.S.set.sound = e.target.checked; TQ.save(); };
  $('setMusic').onchange = e => { TQ.S.set.music = e.target.checked; TQ.save(); };
  $('setShake').onchange = e => { TQ.S.set.shake = e.target.checked; TQ.save(); };
  $('resetBtn').onclick = () => $('resetAsk').classList.remove('hide');
  $('resetNo').onclick = () => $('resetAsk').classList.add('hide');
  $('resetYes').onclick = () => { TQ.S = TQ.newSave(); TQ.ensureHeroes(); TQ.save(); toast('Đã xoá tiến trình'); show('title'); };

  /* điều hướng chung */
  document.querySelectorAll('[data-go]').forEach(b => b.addEventListener('click', () => { TQ.Audio.init(); if (b.dataset.go === 'barracks') openBarracks('title'); else show(b.dataset.go); }));
  $('campBar').addEventListener('click', () => openBarracks('camp'));
  $('barBack').addEventListener('click', () => show(barFrom));
  $('barToBattle').addEventListener('click', () => show('prep'));

  return { show, toast, esc, get cur() { return cur; }, renderTitle, openBarracks };
})();

/* Tướng địch đã gặp (để mở đấu trường) */
TQ.metGenerals = () => {
  const out = new Set();
  TQ.BATTLES.forEach((B, i) => { if (TQ.S.camp[i] && TQ.S.camp[i].won) [...B.gens, B.boss].forEach(g => out.add(g)); });
  return [...out];
};
