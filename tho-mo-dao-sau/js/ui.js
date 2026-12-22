/* =========================================================
   THỢ MỎ ĐÀO SÂU — GIAO DIỆN, ĐIỀU KHIỂN, LƯU, VÒNG LẶP CHÍNH
   ========================================================= */
(function () {
  'use strict';
  const TM = window.TM;
  const { BAL, UPGRADES, ITEMS, MINERALS, COSTUMES, BOSSES, GOALS, LAYERS } = TM;
  const $ = id => document.getElementById(id);
  const A = TM.Audio;
  const SAVE_KEY = 'tmds_save';

  /* ---------------- LƯU / ĐỌC (localStorage, luôn bọc try/catch) ---------------- */
  function loadSave() {
    try {
      const s = localStorage.getItem(SAVE_KEY);
      if (!s) return null;
      const o = JSON.parse(s);
      if (!o || o.v !== 1) return null;
      // bổ sung trường thiếu nếu bản lưu cũ
      const base = TM.newSave(o.seed);
      for (const k in base) if (o[k] === undefined) o[k] = base[k];
      for (const k in base.up) if (o.up[k] === undefined) o.up[k] = 0;
      for (const k in base.items) if (o.items[k] === undefined) o.items[k] = 0;
      for (const k in base.stats) if (o.stats[k] === undefined) o.stats[k] = 0;
      return o;
    } catch (e) { return null; }
  }
  function writeSave() {
    if (!game) return;
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(game.serialize())); } catch (e) { /* hết chỗ hoặc bị chặn */ }
  }
  function clearSave() { try { localStorage.removeItem(SAVE_KEY); } catch (e) { /* bỏ qua */ } }

  /* ---------------- KHỞI TẠO ---------------- */
  const cv = $('game');
  const ren = new TM.Renderer(cv);
  TM.ren = ren;
  let game = null, mode = 'title', paused = false, last = performance.now(), saveT = 0;
  const isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  if (isTouch) document.body.classList.add('touch');

  function newGame() {
    const seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0;
    game = new TM.Game(TM.newSave(seed));
    TM.game = game;
  }
  function boot() {
    const s = loadSave();
    game = new TM.Game(s || TM.newSave((Date.now() ^ (Math.random() * 1e9)) >>> 0));
    TM.game = game;
    A.setMuted(!!game.save.muted);
    updateTitle();
  }
  function updateTitle() {
    const s = game.save;
    const fresh = s.stats.time < 5;
    $('b-play').textContent = fresh ? '▶ Chơi' : '▶ Chơi tiếp';
    $('b-reset').classList.toggle('hidden', fresh);
    $('title-stats').textContent = fresh ? '' : `Sâu nhất ${s.stats.maxDepth} m · ${s.found.filter(n => n).length}/20 khoáng · ${s.bosses}/5 trùm`;
    $('b-sound').textContent = A.muted ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật';
  }

  /* ---------------- CHUYỂN MÀN ---------------- */
  function startPlay() {
    A.init(); A.play('click');
    mode = 'play';
    $('title').classList.add('hidden');
    $('hud').classList.remove('hidden'); $('controls').classList.remove('hidden');
    if (game.save.stats.time < 5) {
      showHint('Bấm ⬇️ để khoan xuống đất. Tìm đá quý mang về bán nhé!', '⛏️', 6);
    }
    buildItems();
  }
  function toTitle() {
    writeSave();
    mode = 'title'; paused = false;
    hideAllModals();
    $('title').classList.remove('hidden');
    $('hud').classList.add('hidden'); $('controls').classList.add('hidden');
    updateTitle();
  }
  function hideAllModals() { for (const id of ['shop', 'pause', 'dialog']) $(id).classList.add('hidden'); paused = false; }

  /* ---------------- BÀN PHÍM ---------------- */
  const keys = {};
  const KEYMAP = { ArrowLeft: 'l', KeyA: 'l', ArrowRight: 'r', KeyD: 'r', ArrowUp: 'u', KeyW: 'u', ArrowDown: 'd', KeyS: 'd' };
  window.addEventListener('keydown', e => {
    if (KEYMAP[e.code]) { keys[KEYMAP[e.code]] = 1; e.preventDefault(); }
    if (e.repeat) return;
    if (mode === 'title' && (e.code === 'Enter' || e.code === 'Space')) { startPlay(); return; }
    if (mode !== 'play') return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (!$('shop').classList.contains('hidden')) closeShop(); else togglePause(); }
    if (paused) return;
    if (e.code === 'Space') { useItem('bomb'); e.preventDefault(); }
    if (e.code === 'KeyH') pressHome();
    if (e.code === 'KeyB' || e.code === 'Enter') { if (game.p.state === 'town') openShop(); }
    const n = { Digit1: 'fuelcan', Digit2: 'repair', Digit3: 'bomb', Digit4: 'tnt', Digit5: 'flare', Digit6: 'shield' }[e.code];
    if (n) useItem(n);
  });
  window.addEventListener('keyup', e => { if (KEYMAP[e.code]) keys[KEYMAP[e.code]] = 0; });
  window.addEventListener('blur', () => { for (const k in keys) keys[k] = 0; pad.l = pad.r = pad.u = pad.d = 0; });

  /* ---------------- CẦN ĐIỀU KHIỂN CẢM ỨNG ---------------- */
  const pad = { l: 0, r: 0, u: 0, d: 0, id: null };
  const dp = $('dpad'), knob = $('knob');
  function padMove(e) {
    const r = dp.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = (e.clientX - cx) / (r.width / 2), dy = (e.clientY - cy) / (r.height / 2);
    const len = Math.hypot(dx, dy);
    if (len > 1) { dx /= len; dy /= len; }
    knob.style.transform = `translate(${dx * r.width * 0.3}px, ${dy * r.height * 0.3}px)`;
    const dead = 0.28;
    pad.l = dx < -dead ? 1 : 0; pad.r = dx > dead ? 1 : 0;
    pad.u = dy < -0.4 ? 1 : 0; pad.d = dy > 0.4 ? 1 : 0;
    // xuống thẳng thì bỏ trái/phải để dễ đào xuống
    if (pad.d && Math.abs(dx) < 0.5) pad.l = pad.r = 0;
    for (const k of ['up', 'down', 'left', 'right']) dp.querySelector('.' + k).classList.toggle('on', !!pad[k[0]]);
  }
  function padEnd() {
    pad.l = pad.r = pad.u = pad.d = 0; pad.id = null; knob.style.transform = '';
    dp.querySelectorAll('.arrow').forEach(a => a.classList.remove('on'));
  }
  dp.addEventListener('pointerdown', e => { pad.id = e.pointerId; dp.setPointerCapture(e.pointerId); padMove(e); A.init(); e.preventDefault(); });
  dp.addEventListener('pointermove', e => { if (e.pointerId === pad.id) padMove(e); });
  dp.addEventListener('pointerup', e => { if (e.pointerId === pad.id) padEnd(); });
  dp.addEventListener('pointercancel', padEnd);
  dp.addEventListener('lostpointercapture', padEnd);

  /* ---------------- NÚT HÀNH ĐỘNG ---------------- */
  const tap = (el, fn) => el.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); A.init(); fn(e); });
  tap($('b-home'), pressHome);
  tap($('b-bomb'), () => useItem('bomb'));
  tap($('b-shop'), () => openShop());
  tap($('b-menu'), togglePause);
  function pressHome() {
    if (game.goHome()) A.play('lift');
    else if (game.p.state === 'town') openShop();
  }
  function useItem(k) {
    if (game.p.state === 'town') { if (k === 'bomb') return; }
    if (game.useItem(k)) A.play(k === 'bomb' || k === 'tnt' ? 'click' : 'buy');
    else A.play('bump');
    buildItems();
  }
  const ITEM_BAR = ['fuelcan', 'repair', 'tnt', 'flare', 'shield'];
  function buildItems() {
    const box = $('items');
    if (!box.children.length) {
      for (const k of ITEM_BAR) {
        const it = ITEMS.find(i => i.key === k);
        const b = document.createElement('button');
        b.className = 'item'; b.dataset.k = k; b.title = it.name; b.innerHTML = `${it.icon}<b>0</b>`;
        tap(b, () => useItem(k));
        box.appendChild(b);
      }
    }
    for (const b of box.children) { const n = game.save.items[b.dataset.k]; b.querySelector('b').textContent = n; b.disabled = !n; }
    $('bomb-n').textContent = game.save.items.bomb;
  }

  /* ---------------- HUD ---------------- */
  const hudCache = {};
  function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
  function updateHud() {
    const g = game, p = g.p;
    const hp = p.hp / g.maxHp(), fu = p.fuel / g.maxFuel();
    $('hp-fill').style.width = (hp * 100).toFixed(1) + '%';
    $('fuel-fill').style.width = (fu * 100).toFixed(1) + '%';
    $('hp-fill').classList.toggle('low', hp < 0.3);
    $('fuel-fill').classList.toggle('low', fu < 0.25);
    setText('cargo', `${g.cargo.length}/${g.cargoMax()}`);
    setText('coins', g.save.coins.toLocaleString('vi-VN'));
    setText('depth', g.depthM() + ' m');
    const hot = p.hot > 0;
    $('temp-chip').classList.toggle('hidden', !hot);
    if (hot) setText('temp', Math.round(g.temp()) + '°');
    const goal = GOALS[g.save.goal];
    setText('goal', goal ? `${goal.icon} ${goal.text} (${Math.min(goal.n, g.goalProgress(goal))}/${goal.n})` : '🏆 Bé là Thợ Mỏ giỏi nhất!');
    const inTown = p.state === 'town';
    $('b-home').classList.toggle('hidden', inTown);
    $('b-shop').classList.toggle('hidden', !inTown);
    $('b-home').classList.toggle('glow', !inTown && (fu < 0.2 || g.cargo.length >= g.cargoMax() || hp < 0.3));
    if (g.boss) {
      $('bossbar').classList.remove('hidden');
      setText('boss-name', BOSSES[g.boss.l].name);
      $('boss-fill').style.width = Math.max(0, g.boss.hp / g.boss.max * 100) + '%';
    } else $('bossbar').classList.add('hidden');
  }

  /* ---------------- THÔNG BÁO ---------------- */
  function toast(html, cls, gemK) {
    const d = document.createElement('div');
    d.className = 'toast ' + (cls || '');
    if (gemK != null) d.appendChild(gemCanvas(gemK, 68));
    const s = document.createElement('span'); s.innerHTML = html; d.appendChild(s);
    $('toasts').appendChild(d);
    while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
    setTimeout(() => d.remove(), 3200);
  }
  let hintT = 0;
  function showHint(text, icon, sec) {
    $('hint-text').textContent = text; $('hint-ico').textContent = icon || '💡';
    $('hint').classList.remove('hidden'); hintT = sec || 4.5;
  }
  function gemCanvas(k, size, unknown) {
    const c = document.createElement('canvas'); c.width = c.height = size;
    const x = c.getContext('2d'); x.translate(size / 2, size / 2);
    TM.Sprites.gem(x, k, size * 1.5, 0);
    if (unknown) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = '#5a4a3a'; x.fillRect(0, 0, size, size); }
    return c;
  }

  /* ---------------- SỰ KIỆN TỪ GAME ---------------- */
  function handleEvents() {
    const g = game;
    for (const e of g.events) {
      ren.onEvent(e, g);
      switch (e.type) {
        case 'digStart': break;
        case 'dug': A.play('dig'); break;
        case 'ore': A.play('ore'); break;
        case 'newMineral': A.play('newMineral'); toast(`Khoáng mới: <b>${MINERALS[e.k].name}</b>!`, '', e.k); break;
        case 'chest': A.play('coin'); toast(`Rương báu! +${e.coins} 🪙 và ${ITEMS.find(i => i.key === e.item).icon}`); buildItems(); break;
        case 'gas': A.play('gas'); break;
        case 'hurt': A.play('hurt'); if (navigator.vibrate) try { navigator.vibrate(40); } catch (er) { /* */ } break;
        case 'hitMon': case 'hitBoss': A.play('hit'); break;
        case 'kill': A.play('kill'); break;
        case 'boom': A.play('boom'); break;
        case 'bump': A.play('bump'); break;
        case 'bossSlam': A.play('slam'); break;
        case 'lift':
          if (e.reason === 'fuel') toast('Hết xăng rồi! Bóng bay đưa bé về nhà 🎈');
          else if (e.reason === 'hp') toast('Ối, xe hỏng rồi! Bóng bay đưa bé về nhà 🎈');
          A.play('lift'); break;
        case 'home':
          A.play('home'); writeSave();
          setTimeout(() => openShop(e), 250);
          break;
        case 'hint': showHint(e.text, e.icon); break;
        case 'goal': A.play('coin'); toast(`${e.icon} Xong: ${e.text}${e.reward ? ` +${e.reward} 🪙` : ''}`); break;
        case 'bossStart': A.play('boss'); toast(`⚠️ ${e.name} xuất hiện!`, 'boss'); showHint('Khoan vào trùm lúc nó đứng yên hoặc choáng ⭐! Né lúc nó tấn công nhé', '👑', 6); break;
        case 'bossDown':
          A.play('bossDown');
          toast(`🎉 Hạ được ${e.name}! +${e.coins} 🪙`, 'boss');
          if (e.costume) setTimeout(() => toast(`👕 Mở trang phục mới: ${COSTUMES.find(c => c.key === e.costume).name}!`, 'boss'), 1200);
          if (e.l < BAL.LAYERS - 1) setTimeout(() => toast(`🛗 Mở thang máy tới ${(e.l + 1) * 200} m`), 2400);
          writeSave();
          break;
        case 'sealOpen': break;
        case 'victory': setTimeout(showVictory, 2500); break;
        case 'elevator': toast(`🛗 Trạm ${e.k * 200} m – ${LAYERS[e.k].name}`); break;
      }
    }
    g.events.length = 0;
  }

  /* ---------------- CỬA HÀNG ---------------- */
  let tab = 'up', lastHome = null;
  function openShop(homeEv) {
    if (mode !== 'play') return;
    if (homeEv) lastHome = homeEv;
    paused = true;
    $('shop').classList.remove('hidden');
    const h = lastHome;
    $('sold').innerHTML = h && h.sold ? `Bán ${h.sold} cục quặng: <b>+${h.value} 🪙</b>` : '🏪 Cửa hàng thợ mỏ';
    lastHome = null;
    renderTab();
    renderGo();
  }
  function closeShop() { $('shop').classList.add('hidden'); paused = false; }
  document.querySelectorAll('.tab').forEach(b => tap(b, () => { tab = b.dataset.tab; A.play('click'); renderTab(); }));
  function renderGo() {
    const row = $('go-row');
    const s = game.save;
    row.innerHTML = '';
    if (s.bosses === 0) {
      const b = document.createElement('button'); b.className = 'btn big go'; b.textContent = '⛏️ Đi đào!';
      tap(b, () => { closeShop(); game.descend(0); });
      row.appendChild(b); return;
    }
    const t = document.createElement('div'); t.className = 'section-t'; t.style.margin = '0 0 4px'; t.textContent = '🛗 Đi thang máy xuống:'; row.appendChild(t);
    const st = document.createElement('div'); st.className = 'stations';
    for (let k = 0; k <= Math.min(s.bosses, BAL.LAYERS - 1); k++) {
      const b = document.createElement('button'); b.className = 'btn' + (k === Math.min(s.bosses, 4) ? ' big' : '');
      const need = BAL.DIG_REQ[TM.LAYER_HARD[k]];
      const ok = game.drillLvl() >= need;
      b.innerHTML = k === 0 ? '🌳 Mặt đất' : `${k * 200} m · ${LAYERS[k].short}` + (ok ? '' : `<br><small>🔩 cần mũi khoan cấp ${need}</small>`);
      b.disabled = !ok;
      tap(b, () => { if (!ok) { A.play('bump'); return; } closeShop(); game.descend(k); A.play('lift'); });
      st.appendChild(b);
    }
    row.appendChild(st);
  }
  function renderTab() {
    document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
    $('shop-coins').textContent = game.save.coins.toLocaleString('vi-VN');
    const body = $('tab-body'); body.innerHTML = '';
    const s = game.save;
    if (tab === 'up') {
      const grid = document.createElement('div'); grid.className = 'grid';
      for (const u of UPGRADES) {
        const lv = s.up[u.key], cost = game.upgradeCost(u.key);
        const c = document.createElement('div'); c.className = 'card';
        const cur = fmtVal(u, lv), nxt = cost != null ? fmtVal(u, lv + 1) : null;
        c.innerHTML = `<div class="ic">${u.icon}</div><div class="info"><div class="nm">${u.name}</div>
          <div class="dots">${u.val.map((_, i) => `<i class="${i <= lv ? 'on' : ''}"></i>`).join('')}</div>
          <div class="ds">${cur}${nxt ? ' → <b>' + nxt + '</b>' : ''}</div></div>`;
        const b = document.createElement('button');
        b.className = 'buy' + (cost == null ? ' max' : '');
        b.innerHTML = cost == null ? '⭐ Tối đa' : `${cost.toLocaleString('vi-VN')} 🪙`;
        b.disabled = cost == null || s.coins < cost;
        tap(b, () => { if (game.buyUpgrade(u.key)) { A.play('upgrade'); toast(`${u.icon} ${u.name} lên cấp ${s.up[u.key] + 1}!`); renderTab(); renderGo(); writeSave(); } else A.play('bump'); });
        c.appendChild(b); grid.appendChild(c);
      }
      body.appendChild(grid);
    } else if (tab === 'items') {
      const grid = document.createElement('div'); grid.className = 'grid';
      for (const it of ITEMS) {
        const c = document.createElement('div'); c.className = 'card';
        c.innerHTML = `<div class="ic">${it.icon}</div><div class="info"><div class="nm">${it.name} <small>(có ${s.items[it.key]})</small></div><div class="ds">${it.desc}</div></div>`;
        const b = document.createElement('button'); b.className = 'buy';
        b.innerHTML = s.items[it.key] >= TM.ITEM_MAX ? 'Đầy' : `${it.price} 🪙`;
        b.disabled = s.coins < it.price || s.items[it.key] >= TM.ITEM_MAX;
        tap(b, () => { if (game.buyItem(it.key)) { A.play('buy'); renderTab(); buildItems(); } else A.play('bump'); });
        c.appendChild(b); grid.appendChild(c);
      }
      body.appendChild(grid);
      const p = document.createElement('p'); p.className = 'ds'; p.style.marginTop = '10px';
      p.textContent = 'Mẹo: 💣 Bom phá đất và làm trùm đau. Bom không làm bé đau đâu!';
      body.appendChild(p);
    } else if (tab === 'look') {
      const grid = document.createElement('div'); grid.className = 'grid';
      for (const c of COSTUMES) {
        const own = s.owned.includes(c.key);
        const d = document.createElement('div'); d.className = 'card look' + (s.costume === c.key ? ' sel' : '');
        const cvs = document.createElement('canvas'); cvs.width = 240; cvs.height = 200;
        const x = cvs.getContext('2d'); x.translate(120, 118);
        TM.Sprites.car(x, 150, { face: 1, costume: c.key, t: 1 });
        if (!own) { x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(60,40,30,0.85)'; x.fillRect(0, 0, 240, 200); }
        d.appendChild(cvs);
        const n = document.createElement('div'); n.className = 'nm'; n.textContent = c.name; d.appendChild(n);
        const b = document.createElement('button'); b.className = 'buy';
        const how = { free: '', boss1: 'Hạ trùm 1 để mở', boss3: 'Hạ trùm 3 để mở', boss5: 'Hạ trùm 5 để mở' }[c.unlock];
        b.textContent = !own ? '🔒 ' + how : s.costume === c.key ? '✅ Đang mặc' : 'Mặc';
        b.disabled = !own || s.costume === c.key;
        tap(b, () => { if (game.setCostume(c.key)) { A.play('buy'); renderTab(); writeSave(); } });
        d.appendChild(b); grid.appendChild(d);
      }
      body.appendChild(grid);
    } else if (tab === 'book') {
      const found = s.found.filter(n => n).length;
      const t = document.createElement('div'); t.className = 'section-t'; t.textContent = `💎 Khoáng đã tìm: ${found}/20`; t.style.marginTop = '0'; body.appendChild(t);
      for (let l = 0; l < 5; l++) {
        const h = document.createElement('div'); h.className = 'ds'; h.style.fontWeight = '900'; h.style.margin = '8px 0 4px';
        h.textContent = `Tầng ${l + 1}: ${LAYERS[l].name} (${l * 200}–${(l + 1) * 200} m)`; body.appendChild(h);
        const g = document.createElement('div'); g.className = 'minerals';
        MINERALS.forEach((m, k) => {
          if (m.layer !== l) return;
          const d = document.createElement('div'); d.className = 'mn' + (s.found[k] ? '' : ' unk');
          d.appendChild(gemCanvas(k, 108, !s.found[k]));
          const n = document.createElement('div'); n.textContent = s.found[k] ? `${m.name} ×${s.found[k]}` : '???';
          const v = document.createElement('div'); v.style.color = '#b07800'; v.textContent = s.found[k] ? `${m.value} 🪙` : '';
          d.appendChild(n); d.appendChild(v); g.appendChild(d);
        });
        body.appendChild(g);
      }
      const bt = document.createElement('div'); bt.className = 'section-t'; bt.textContent = `👑 Trùm đã hạ: ${s.bosses}/5`; body.appendChild(bt);
      const bl = document.createElement('div'); bl.className = 'ds';
      bl.innerHTML = BOSSES.map((b, i) => `${i < s.bosses ? '✅' : '❔'} ${i < s.bosses ? b.name : 'Trùm ' + (i + 1)} (${(i + 1) * 200} m)`).join('<br>');
      body.appendChild(bl);
      const st = document.createElement('p'); st.className = 'ds';
      st.innerHTML = `<br>⏱️ Đã chơi ${Math.floor(s.stats.time / 60)} phút · 🪨 bán ${s.stats.sold} cục · 👾 hạ ${s.stats.kills} quái · 🎁 ${s.stats.chests}/15 rương`;
      body.appendChild(st);
    }
  }
  function fmtVal(u, lv) {
    const v = u.val[lv];
    switch (u.key) {
      case 'drill': return `cấp ${lv + 1}, đánh ${u.dmg[lv]}`;
      case 'fuel': return `${v} lít`;
      case 'hull': return `${v} máu`;
      case 'cargo': return `${v} cục`;
      case 'cooler': return `chịu ${v}°`;
      case 'engine': return `tốc độ ${v}`;
    }
    return v;
  }

  /* ---------------- TẠM DỪNG / HỘP THOẠI ---------------- */
  function togglePause() {
    if ($('pause').classList.contains('hidden')) { paused = true; $('pause').classList.remove('hidden'); $('b-sound2').textContent = A.muted ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật'; }
    else { $('pause').classList.add('hidden'); paused = false; }
  }
  tap($('b-resume'), togglePause);
  tap($('b-quit'), toTitle);
  tap($('b-sound2'), () => { toggleSound(); $('b-sound2').textContent = A.muted ? '🔇 Âm thanh: Tắt' : '🔊 Âm thanh: Bật'; });
  tap($('b-help'), () => dialog(`<div class="help"><p>⬇️ Khoan xuống, ◀ ▶ khoan ngang, ⬆️ bay lên.</p><p>💎 Đào đá quý, đầy túi thì bấm 🏠 về nhà bán lấy 🪙.</p><p>⬆️ Mua nâng cấp để đào đá cứng hơn và đi sâu hơn.</p><p>🪨 Đá tảng rơi khi đào phía dưới. 💨 Đất bong bóng tím sẽ nổ.</p><p>👑 Mỗi 200 m có 1 trùm. Khoan vào nó lúc nó choáng ⭐. Bom 💣 đánh trùm rất đau!</p><p>❤️ Hết máu hay ⛽ hết xăng thì bóng bay đưa bé về nhà, không mất gì cả.</p></div>`, [['Đã hiểu!', null]]));
  function toggleSound() { A.setMuted(!A.muted); game.save.muted = A.muted; writeSave(); updateTitle(); }
  function dialog(html, btns) {
    $('dialog-body').innerHTML = html;
    const row = $('dialog-btns'); row.innerHTML = '';
    for (const [label, fn, cls] of btns) {
      const b = document.createElement('button'); b.className = 'btn ' + (cls || ''); b.textContent = label;
      tap(b, () => { $('dialog').classList.add('hidden'); if (fn) fn(); });
      row.appendChild(b);
    }
    $('dialog').classList.remove('hidden');
  }
  function showVictory() {
    paused = true;
    dialog(`🎉🏆🎉<br>Bé đã tới <b>Lõi Trái Đất</b> và hạ cả 5 trùm!<br>Bé là Thợ Mỏ giỏi nhất!<br><small>Bé vẫn có thể đào tiếp, tìm đủ khoáng và nâng cấp tối đa.</small>`, [['Đào tiếp ⛏️', () => { paused = false; }, 'big']]);
  }

  /* ---------------- MÀN HÌNH TIÊU ĐỀ ---------------- */
  tap($('b-play'), startPlay);
  tap($('b-sound'), () => { A.init(); toggleSound(); });
  tap($('b-reset'), () => dialog('Chơi lại từ đầu? Mọi tiến trình sẽ mất hết đó!', [['Thôi', null, 'ghost'], ['Chơi lại', () => { clearSave(); newGame(); updateTitle(); buildItemsReset(); }]]));
  function buildItemsReset() { $('items').innerHTML = ''; }

  /* ---------------- VÒNG LẶP ---------------- */
  window.addEventListener('resize', () => ren.resize());
  window.addEventListener('orientationchange', () => setTimeout(() => ren.resize(), 200));
  document.addEventListener('visibilitychange', () => { if (document.hidden) { writeSave(); for (const k in keys) keys[k] = 0; } });
  window.addEventListener('pagehide', writeSave);

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (mode === 'play' && !paused) {
      game.input.l = keys.l || pad.l; game.input.r = keys.r || pad.r;
      game.input.u = keys.u || pad.u; game.input.d = keys.d || pad.d;
      game.update(dt);
      handleEvents();
      saveT += dt; if (saveT > 12) { saveT = 0; writeSave(); }
      if (hintT > 0) { hintT -= dt; if (hintT <= 0) $('hint').classList.add('hidden'); }
      updateHud();
      if (Math.floor(now / 500) !== Math.floor((now - dt * 1000) / 500)) buildItems();
    } else if (mode === 'title') {
      // cảnh nền màn hình tiêu đề: xe đứng ở làng
      game.input.l = game.input.r = game.input.u = game.input.d = 0;
    }
    ren.titleMode = mode === 'title';
    ren.draw(game, dt);
    requestAnimationFrame(frame);
  }
  boot();
  requestAnimationFrame(frame);
  TM.ui = { startPlay, openShop, toTitle, writeSave, get paused() { return paused; } };
})();
