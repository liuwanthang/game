/* =====================================================================
   ui.js — Các màn hình HTML: trang chủ, hành trình (chọn vùng/bài),
   đấu đôi, liên khúc, nhiệm vụ, cửa hàng, cài đặt, đo độ trễ,
   tạm dừng, kết quả. Gọi hành động qua đối tượng Game (main.js).
   ===================================================================== */
'use strict';

const UI = (() => {
  const root = () => document.getElementById('ui');
  const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
  const S = () => Game.save;

  function show(html) {
    root().innerHTML = html;
    root().scrollTop = 0;
  }
  function closeModal() { const m = document.querySelector('.modal'); if (m) m.remove(); }
  function modal(html, sticky) {
    closeModal();
    const d = document.createElement('div');
    d.className = 'modal';
    d.innerHTML = `<div class="panel">${html}</div>`;
    if (!sticky) d.addEventListener('pointerdown', (e) => { if (e.target === d) closeModal(); });
    root().appendChild(d);
    return d;
  }
  function bind(sel, fn, scope = document) {
    scope.querySelectorAll(sel).forEach(el => el.addEventListener('click', (e) => { Sound.sfx('click'); fn(el, e); }));
  }
  function toast(msg, ms = 2600) {
    const box = document.getElementById('toasts');
    const d = document.createElement('div');
    d.className = 'toast'; d.textContent = msg;
    box.appendChild(d);
    setTimeout(() => d.remove(), ms);
  }

  const starStr = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
  const coinPill = () => `<span class="pill">🪙 ${fmt(S().coins)}</span>`;
  const starPill = () => `<span class="pill">⭐ ${Logic.totalStars(S())}/270</span>`;

  function claimable() {
    const st = Logic.summaryStats(S(), BALANCE, SONGS, REGIONS);
    return MISSIONS.filter(m => !S().claimed[m.id] && m.v(st) >= m.goal).length;
  }

  /* ------------------------------- Trang chủ ------------------------------- */
  function home() {
    Game.setMenuRegion(S().last.region || 0);
    const c = claimable();
    show(`<div class="screen home">
      <div class="logo">
        <canvas id="logoCv" width="280" height="280"></canvas>
        <h1>Trống Đồng<br>Nhịp Phách</h1>
        <p>Gõ trống đúng nhịp theo nhạc dân gian · 30 bài · 6 vùng đất</p>
      </div>
      <div class="stats">${coinPill()} ${starPill()}</div>
      <div class="menu">
        <button class="wide" id="bPlay">🥁 Hành trình</button>
        <button id="bDuo">👨‍👧 Đấu đôi</button>
        <button id="bMedley">🎼 Liên khúc</button>
        <button id="bMis">📜 Nhiệm vụ${c ? `<span class="badge">${c}</span>` : ''}</button>
        <button id="bShop">🛍️ Cửa hàng</button>
        <button class="ghost" id="bHow">❓ Cách chơi</button>
        <button class="ghost" id="bSet">⚙️ Cài đặt</button>
      </div>
    </div>`);
    const lc = document.getElementById('logoCv').getContext('2d');
    let rot = 0;
    const spin = () => {
      if (!document.getElementById('logoCv')) return;
      lc.clearRect(0, 0, 280, 280);
      Render.drumFace(lc, 140, 140, 130, ['#d99a45', '#6b3b0c', '#ffe6a6'], rot, 0);
      rot += 0.004;
      requestAnimationFrame(spin);
    };
    spin();
    bind('#bPlay', () => journey(S().last.region || 0));
    bind('#bDuo', () => duoSetup());
    bind('#bMedley', () => medleyList());
    bind('#bMis', () => missions());
    bind('#bShop', () => shop('drum'));
    bind('#bSet', () => settings());
    bind('#bHow', () => howTo());
  }

  function howTo(onDone) {
    const m = modal(`<h3>Cách chơi</h3>
      <div class="howto">
        <p>🥁 Nốt rơi từ trên xuống 4 làn. Khi nốt chạm <b>mặt trống</b> ở vạch dưới, hãy gõ đúng làn đó.</p>
        <p>📱 <b>Điện thoại:</b> chạm vào làn (chạm ở đâu trong cột cũng được, dùng nhiều ngón cùng lúc).<br>
        💻 <b>Máy tính:</b> phím <kbd>D</kbd> <kbd>F</kbd> <kbd>J</kbd> <kbd>K</kbd> (hoặc 4 phím mũi tên).</p>
        <p>〰️ <b>Nốt dài:</b> giữ tay cho tới hết đuôi nốt. <b>Nốt đôi</b> (có viền trắng): gõ 2 làn cùng lúc.</p>
        <p>❤️ Thanh <b>Hơi trống</b> giảm khi trượt nốt. Hết hơi là thua bài. Gõ trúng sẽ hồi lại.</p>
        <p>⭐ Qua bài = 1 sao, hạng A = 2 sao, hạng S = 3 sao (tính riêng mỗi mức Dễ/Thường/Khó). Gom sao để mở vùng mới.</p>
        <p>👨‍👧 <b>Đấu đôi:</b> 2 người chung một máy. Người 1: <kbd>A</kbd><kbd>S</kbd><kbd>D</kbd><kbd>F</kbd>, người 2: <kbd>J</kbd><kbd>K</kbd><kbd>L</kbd><kbd>;</kbd> hoặc phím mũi tên. Trên điện thoại/máy tính bảng: mỗi người chạm một nửa màn hình.</p>
        <p>🎧 Nếu thấy nốt lệch với tiếng nhạc (hay gặp với loa/tai nghe Bluetooth), vào <b>Cài đặt → Đo độ trễ</b>.</p>
      </div>
      <div class="row end"><button id="hOk">Đã hiểu!</button></div>`);
    bind('#hOk', () => { closeModal(); if (onDone) onDone(); }, m);
  }

  /* ------------------------------ Hành trình ------------------------------- */
  function journey(regionIdx) {
    const save = S();
    save.last.region = regionIdx;
    Game.setMenuRegion(regionIdx);
    const reg = REGIONS[regionIdx];
    const unlocked = Logic.regionUnlocked(save, BALANCE, SONGS, regionIdx);
    const tabs = REGIONS.map((r, i) => {
      const u = Logic.regionUnlocked(save, BALANCE, SONGS, i);
      return `<button class="${i === regionIdx ? 'on' : ''} ${u ? '' : 'locked'}" data-r="${i}">${u ? r.icon : '🔒'} ${esc(r.short)}</button>`;
    }).join('');
    let list = '';
    if (!unlocked) {
      const need = BALANCE.REGION_STARS[regionIdx];
      const prev = SONGS[regionIdx * 5 - 1];
      list = `<div class="panel lockmsg">🔒 Vùng này chưa mở.<br><br>
        Cần: qua bài <b>${esc(prev.name)}</b> ${Logic.songCleared(save, prev) ? '✅' : '❌'}<br>
        và có <b>${need} ⭐</b> (đang có ${Logic.totalStars(save)}) ${Logic.totalStars(save) >= need ? '✅' : '❌'}</div>`;
    } else {
      for (let i = regionIdx * 5; i < regionIdx * 5 + 5; i++) {
        const s = SONGS[i];
        const u = Logic.songUnlocked(save, BALANCE, SONGS, i);
        const b = save.best[s.id] || {};
        const stars = DIFFS.map(d => `<span class="dstar">${DIFF_NAMES[d]} ${starStr(b[d] ? b[d].stars : 0)}</span>`).join('<br>');
        const m = Math.round(Game.songLength(i));
        list += `<div class="song ${u ? '' : 'locked'}" data-s="${i}">
          <div class="num">${u ? i + 1 : '🔒'}</div>
          <div class="info"><div class="name">${esc(s.name)}</div>
            <div class="meta">${LEAD_NAMES[s.lead]} · ${s.bpm} nhịp/phút · ${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}</div></div>
          <div class="stars">${stars}</div>
        </div>`;
      }
    }
    show(`<div class="screen">
      <div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Hành trình</h2>${starPill()} ${coinPill()}</div>
      <div class="tabs">${tabs}</div>
      <div class="wrap">
        <div class="panel region-head"><div class="ic">${reg.icon}</div><div><h3>${esc(reg.name)}</h3><p>${esc(reg.desc)}</p></div></div>
        ${list}
      </div>
    </div>`);
    bind('#bBack', home);
    bind('.tabs button', (el) => journey(+el.dataset.r));
    bind('.song', (el) => {
      const i = +el.dataset.s;
      if (!Logic.songUnlocked(save, BALANCE, SONGS, i)) { toast('Qua bài trước để mở bài này'); return; }
      songPanel(i);
    });
    const tabOn = document.querySelector('.tabs .on');
    if (tabOn) tabOn.scrollIntoView({ inline: 'center', block: 'nearest' });
  }

  function songPanel(i) {
    const save = S();
    const s = SONGS[i];
    let diff = save.last.diff || 'de';
    let practice = false;
    const info = Game.songInfo(i);
    const render = () => {
      const b = (save.best[s.id] || {})[diff];
      const m = modal(`<h3>${i + 1}. ${esc(s.name)}</h3>
        <div class="muted">${REGIONS[s.region].icon} ${esc(REGIONS[s.region].name)} · ${LEAD_NAMES[s.lead]} · ${s.bpm} nhịp/phút</div>
        <div class="diffs">${DIFFS.map(d => `<button data-d="${d}" class="${d === diff ? 'on' : ''}">${DIFF_NAMES[d]}<small>Cấp ${info[d].level} · ${info[d].notes} nốt</small><small>${starStr(((save.best[s.id] || {})[d] || {}).stars || 0)}</small></button>`).join('')}</div>
        <div class="panel" style="padding:10px;background:rgba(255,255,255,0.05)">
          ${b ? `Kỷ lục: <b>${fmt(b.score)}</b> · Hạng <b>${b.grade}</b> ${b.fc ? '<span class="tag gold">Toàn liên hoàn</span>' : ''}${b.ap ? '<span class="tag gold">Hoàn hảo</span>' : ''}` : 'Chưa chơi mức này.'}
        </div>
        <label class="check"><input type="checkbox" id="cPr" ${practice ? 'checked' : ''}> Luyện tập (chậm ${Math.round(BALANCE.PRACTICE_RATE * 100)}%, không thua, không tính điểm)</label>
        <div class="row end"><button class="ghost" id="bX">Đóng</button><button class="red" id="bGo">▶ Bắt đầu</button></div>`);
      bind('.diffs button', (el) => { diff = el.dataset.d; render(); }, m);
      m.querySelector('#cPr').addEventListener('change', (e) => { practice = e.target.checked; });
      bind('#bX', closeModal, m);
      bind('#bGo', () => {
        save.last.diff = diff; save.last.song = i;
        closeModal();
        Game.start({ mode: practice ? 'practice' : 'single', songIdx: i, diffs: [diff] });
      }, m);
    };
    render();
  }

  /* ------------------------------- Đấu đôi --------------------------------- */
  function duoSetup() {
    const save = S();
    const unlocked = SONGS.filter(s => Logic.songUnlocked(save, BALANCE, SONGS, s.idx));
    let song = Math.min(save.last.song || 0, unlocked.length - 1);
    if (!Logic.songUnlocked(save, BALANCE, SONGS, song)) song = 0;
    const d = ['de', 'de'];
    const render = () => {
      show(`<div class="screen">
        <div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Đấu đôi</h2>${coinPill()}</div>
        <div class="wrap">
          <div class="panel muted">Hai người chơi chung một máy, cùng một bài. Mỗi người tự chọn mức khó (bố mẹ chọn Khó, bé chọn Dễ cũng được!). Không ai bị thua giữa chừng, ai nhiều điểm hơn sẽ thắng.<br>
          💻 Người 1: <b>A S D F</b> · Người 2: <b>J K L ;</b> hoặc phím mũi tên<br>📱 Mỗi người chạm nửa màn hình của mình.</div>
          ${[0, 1].map(p => `<div class="panel"><b>Người ${p + 1}</b> chọn mức:
            <div class="diffs" style="margin-top:8px">${DIFFS.map(x => `<button data-p="${p}" data-d="${x}" class="${d[p] === x ? 'on' : ''}">${DIFF_NAMES[x]}</button>`).join('')}</div></div>`).join('')}
          <div class="panel"><b>Chọn bài</b> (các bài đã mở)</div>
          ${unlocked.map(s => `<div class="song" data-s="${s.idx}" style="${s.idx === song ? 'outline:3px solid #ffd36b' : ''}">
            <div class="num">${s.idx + 1}</div><div class="info"><div class="name">${esc(s.name)}</div><div class="meta">${REGIONS[s.region].short} · ${s.bpm} nhịp/phút</div></div></div>`).join('')}
          <div class="row center"><button class="red" id="bGo">▶ Bắt đầu đấu đôi</button></div>
        </div></div>`);
      bind('#bBack', home);
      bind('.diffs button', (el) => { d[+el.dataset.p] = el.dataset.d; const y = root().scrollTop; render(); root().scrollTop = y; });
      bind('.song', (el) => { song = +el.dataset.s; const y = root().scrollTop; render(); root().scrollTop = y; });
      bind('#bGo', () => Game.start({ mode: 'duo', songIdx: song, diffs: d.slice() }));
    };
    render();
  }

  /* ------------------------------- Liên khúc ------------------------------- */
  function medleyList() {
    const save = S();
    const rows = REGIONS.map((r, i) => {
      const u = Logic.medleyUnlocked(save, SONGS, i);
      const m = save.medley[i];
      const names = BALANCE.MEDLEY_SONGS.map(k => SONGS[i * 5 + k].name).join(' → ');
      return `<div class="panel">
        <div class="row"><div class="grow"><b>${r.icon} Liên khúc ${esc(r.short)}</b><div class="muted">${esc(names)}</div>
        <div class="muted">${m && m.won ? `✅ Đã thắng · kỷ lục ${fmt(m.bestScore)}` : `Thưởng lần đầu: 🪙 ${BALANCE.COIN_MEDLEY * (i + 1)}`}</div></div>
        <button data-r="${i}" ${u ? '' : 'disabled'}>${u ? '▶ Chơi' : '🔒'}</button></div>
        ${u ? '' : '<div class="muted" style="margin-top:6px">Mở khi đã qua cả 5 bài của vùng ở mức Thường (hoặc Khó).</div>'}
      </div>`;
    }).join('');
    show(`<div class="screen">
      <div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Liên khúc</h2>${coinPill()}</div>
      <div class="wrap">
        <div class="panel muted">Chơi liền 3 bài của một vùng ở mức <b>Thường</b>. Thanh Hơi trống <b>không hồi lại</b> giữa các bài — giữ sức tới cuối!</div>
        ${rows}
      </div></div>`);
    bind('#bBack', home);
    bind('.panel button[data-r]', (el) => Game.start({ mode: 'medley', region: +el.dataset.r, step: 0 }));
  }

  /* ------------------------------- Nhiệm vụ -------------------------------- */
  function missions() {
    const save = S();
    const st = Logic.summaryStats(save, BALANCE, SONGS, REGIONS);
    const rows = MISSIONS.map(m => {
      const v = Math.min(m.goal, m.v(st));
      const done = v >= m.goal, got = !!save.claimed[m.id];
      return `<div class="mission ${got ? 'done' : ''}">
        <div class="grow"><b>${esc(m.name)}</b><span class="muted">${esc(m.desc)} · ${fmt(v)}/${fmt(m.goal)}</span>
        <div class="bar"><i style="width:${(v / m.goal) * 100}%"></i></div></div>
        ${got ? '✅' : `<button class="small" data-m="${m.id}" ${done ? '' : 'disabled'}>🪙 ${m.reward}</button>`}
      </div>`;
    }).join('');
    show(`<div class="screen">
      <div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Nhiệm vụ</h2>${coinPill()}</div>
      <div class="wrap">${rows}</div></div>`);
    bind('#bBack', home);
    bind('button[data-m]', (el) => {
      const m = MISSIONS.find(x => x.id === el.dataset.m);
      if (save.claimed[m.id]) return;
      save.claimed[m.id] = 1; save.coins += m.reward;
      Game.persist();
      Sound.sfx('coin');
      toast(`+${m.reward} 🪙 ${m.name}`);
      const y = root().scrollTop; missions(); root().scrollTop = y;
    });
  }

  /* ------------------------------- Cửa hàng -------------------------------- */
  function drawItem(cv, it) {
    const c = cv.getContext('2d');
    c.clearRect(0, 0, 144, 144);
    if (it.cat === 'drum') Render.drumFace(c, 72, 72, 62, it.colors, 0, 0);
    else if (it.cat === 'note') Render.note(c, it.id, 72, 72, 46, Render.LANE_COLORS[(SHOP.indexOf(it)) % 4], false);
    else {
      c.font = '64px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const ic = { f_song: '🌀', f_phao: '🎆', f_dao: '🌸', f_set: '⚡', f_dom: '✨', h_mo: '🪵', h_phach: '🎋', h_trong: '🥁', h_tat: '🔇' };
      c.fillText(ic[it.id] || '?', 72, 76);
    }
  }

  function shop(cat) {
    const save = S();
    const tabs = Object.entries(SHOP_CATS).map(([k, v]) => `<button data-c="${k}" class="${k === cat ? 'on' : ''}">${v}</button>`).join('');
    const items = SHOP.filter(i => i.cat === cat).map(it => {
      const own = !!save.owned[it.id], eq = save.equip[cat] === it.id;
      return `<div class="item ${eq ? 'eq' : ''}"><canvas width="144" height="144" data-i="${it.id}"></canvas><div class="nm">${esc(it.name)}</div>
        ${eq ? '<span class="muted">Đang dùng</span>' : own ? `<button class="small" data-e="${it.id}">Dùng</button>` : `<button class="small" data-b="${it.id}" ${save.coins >= it.price ? '' : 'disabled'}>🪙 ${fmt(it.price)}</button>`}
        ${(cat === 'hit' && it.id !== 'h_tat') ? `<button class="small ghost" data-t="${it.id}">🔊 Nghe</button>` : ''}
      </div>`;
    }).join('');
    show(`<div class="screen">
      <div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Cửa hàng</h2>${coinPill()}</div>
      <div class="tabs">${tabs}</div>
      <div class="wrap"><div class="muted">Đồ trang trí giúp màn chơi đẹp hơn, không làm game dễ hay khó hơn.</div><div class="items">${items}</div></div></div>`);
    document.querySelectorAll('.item canvas').forEach(cv => drawItem(cv, SHOP.find(s => s.id === cv.dataset.i)));
    bind('#bBack', home);
    bind('.tabs button', (el) => shop(el.dataset.c));
    bind('button[data-e]', (el) => { save.equip[cat] = el.dataset.e; Game.persist(); shop(cat); });
    bind('button[data-t]', (el) => { Sound.init(); Sound.sfx(el.dataset.t); });
    bind('button[data-b]', (el) => {
      const it = SHOP.find(s => s.id === el.dataset.b);
      if (save.coins < it.price || save.owned[it.id]) return;
      save.coins -= it.price; save.owned[it.id] = 1; save.equip[cat] = it.id; save.stats.itemsBought++;
      Game.persist();
      Sound.sfx('coin');
      toast(`Đã mua: ${it.name}`);
      shop(cat);
    });
  }

  /* ------------------------------- Cài đặt --------------------------------- */
  function settings() {
    const save = S(), st = save.settings;
    show(`<div class="screen">
      <div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Cài đặt</h2></div>
      <div class="wrap"><div class="panel">
        <div class="set"><label>Tốc độ nốt rơi: <span id="vSp">${st.speed}</span></label><input type="range" min="1" max="10" step="1" value="${st.speed}" id="rSp"><span class="muted">Số lớn = nốt rơi nhanh, các nốt giãn xa nhau, dễ nhìn hơn khi bài dày.</span></div>
        <div class="set"><label>Âm lượng nhạc: <span id="vMu">${Math.round(st.music * 100)}</span>%</label><input type="range" min="0" max="1" step="0.05" value="${st.music}" id="rMu"></div>
        <div class="set"><label>Âm lượng tiếng gõ: <span id="vSf">${Math.round(st.sfx * 100)}</span>%</label><input type="range" min="0" max="1" step="0.05" value="${st.sfx}" id="rSf"></div>
        <div class="set"><label>Độ trễ âm thanh: <span id="vOf">${st.offset}</span> ms</label><input type="range" min="-250" max="250" step="5" value="${st.offset}" id="rOf">
          <span class="muted">Số dương nếu bạn thường gõ muộn hơn tiếng nhạc (loa/tai nghe Bluetooth).</span>
          <div class="row"><button class="small" id="bCal">🎯 Đo độ trễ tự động</button></div></div>
        <div class="set"><label class="check"><input type="checkbox" id="cKey" ${st.keyHints ? 'checked' : ''}> Hiện chữ phím dưới mặt trống</label></div>
        <div class="set" style="border:none"><button class="small red" id="bReset" style="align-self:flex-start">Xoá toàn bộ tiến trình</button></div>
      </div></div></div>`);
    const rng = (id, key, out, f = (v) => v) => {
      const el = document.getElementById(id);
      el.addEventListener('input', () => {
        st[key] = parseFloat(el.value);
        document.getElementById(out).textContent = f(st[key]);
        Sound.setVolumes(st.music, st.sfx);
        Game.persist();
      });
    };
    rng('rSp', 'speed', 'vSp');
    rng('rMu', 'music', 'vMu', v => Math.round(v * 100));
    rng('rSf', 'sfx', 'vSf', v => Math.round(v * 100));
    rng('rOf', 'offset', 'vOf');
    document.getElementById('cKey').addEventListener('change', (e) => { st.keyHints = e.target.checked; Game.persist(); });
    bind('#bBack', home);
    bind('#bCal', calibrate);
    let armed = false;
    bind('#bReset', (el) => {
      if (!armed) { armed = true; el.textContent = 'Bấm lần nữa để xoá hẳn'; return; }
      Game.resetSave();
      toast('Đã xoá tiến trình');
      home();
    });
  }

  // Đo độ trễ: gõ theo 16 tiếng tích, lấy độ lệch trung bình
  function calibrate() {
    Sound.init();
    const N = 16, IV = 0.6;
    show(`<div class="screen"><div class="topbar"><button class="back ghost" id="bBack">←</button><h2>Đo độ trễ</h2></div>
      <div class="wrap"><div class="panel calib">
        <p>Bấm nút tròn (hoặc phím cách) <b>đúng lúc nghe tiếng tích</b>. Có ${N} tiếng, 4 tiếng đầu để làm quen.</p>
        <button class="pad red" id="pad">GÕ</button>
        <div id="cOut" class="muted">Chuẩn bị…</div>
      </div></div></div>`);
    const ctx = Sound.ctx;
    const ticks = Sound.metronome(N, IV, 1.0);
    const diffs = [];
    const lat = Sound.outputLatency();
    const tap = (ts) => {
      const now = ctx.currentTime - Math.min(0.1, Math.max(0, (performance.now() - ts) / 1000));
      let best = null;
      ticks.forEach((t, i) => { if (i >= 4 && (best == null || Math.abs(now - t) < Math.abs(now - ticks[best]))) best = i; });
      const d = now - ticks[best] - lat;
      if (Math.abs(d) < 0.3) diffs.push(d);
      document.getElementById('cOut').textContent = `Đã gõ ${diffs.length} lần`;
    };
    const pad = document.getElementById('pad');
    pad.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(e.timeStamp); });
    const key = (e) => { if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) tap(e.timeStamp); } };
    window.addEventListener('keydown', key);
    const finish = setTimeout(() => {
      window.removeEventListener('keydown', key);
      if (!document.getElementById('cOut')) return;
      if (diffs.length < 6) { document.getElementById('cOut').textContent = 'Chưa đủ lần gõ, thử lại nhé.'; return; }
      diffs.sort((a, b) => a - b);
      const mid = diffs.slice(2, diffs.length - 2);
      const avg = mid.reduce((a, b) => a + b, 0) / mid.length;
      const ms = Math.round(avg * 1000 / 5) * 5;
      S().settings.offset = Math.max(-250, Math.min(250, ms));
      Game.persist();
      document.getElementById('cOut').innerHTML = `Độ trễ đo được: <b>${ms} ms</b>. Đã lưu!`;
    }, (1.0 + N * IV + 0.6) * 1000);
    bind('#bBack', () => { clearTimeout(finish); window.removeEventListener('keydown', key); settings(); });
  }

  /* --------------------------- Tạm dừng, kết quả --------------------------- */
  function pauseMenu() {
    const m = modal(`<h3>Tạm dừng</h3>
      <div class="row center"><button id="pRes">▶ Chơi tiếp</button><button class="ghost" id="pRe">↻ Chơi lại</button><button class="red" id="pQuit">Thoát</button></div>`, true);
    bind('#pRes', () => { closeModal(); Game.resume(); }, m);
    bind('#pRe', () => { closeModal(); Game.restart(); }, m);
    bind('#pQuit', () => { closeModal(); Game.quit(); }, m);
  }

  function counts(r) {
    return `<div class="counts"><div style="color:#ffe066"><b>${r.counts.perfect}</b>Hoàn hảo</div><div style="color:#7cf29a"><b>${r.counts.great}</b>Tốt</div>
      <div style="color:#7cc8ff"><b>${r.counts.good}</b>Được</div><div style="color:#ff9b8b"><b>${r.counts.miss}</b>Trượt</div></div>`;
  }

  /**
   * data: {mode, song, diff, res, rec, practice, next}
   */
  function results(data) {
    const { song, res, rec } = data;
    const tags = [];
    if (data.practice) tags.push('<span class="tag">Luyện tập</span>');
    if (rec && rec.newRecord && res.cleared) tags.push('<span class="tag gold">Kỷ lục mới!</span>');
    if (res.allPerfect) tags.push('<span class="tag gold">Hoàn hảo tuyệt đối</span>');
    else if (res.fullCombo) tags.push('<span class="tag gold">Toàn liên hoàn</span>');
    if (rec && rec.firstClear) tags.push('<span class="tag">Lần đầu qua bài</span>');
    const tip = res.early + res.late > 10 ? (res.early > res.late * 1.6 ? 'Mẹo: bạn hay gõ hơi sớm.' : res.late > res.early * 1.6 ? 'Mẹo: bạn hay gõ hơi muộn. Nếu dùng loa Bluetooth, thử Cài đặt → Đo độ trễ.' : '') : '';
    show(`<div class="screen"><div class="wrap" style="max-width:520px">
      <div class="panel result">
        <div class="muted">${esc(song.name)} · ${DIFF_NAMES[data.diff]}</div>
        <div class="grade ${res.grade}">${res.grade === 'F' ? 'Chưa qua' : res.grade}</div>
        <div class="score">${fmt(res.score)}</div>
        <div>${tags.join(' ')}</div>
        ${res.cleared ? '' : '<p>Hết hơi trống rồi! Thử lại, hoặc chọn mức dễ hơn / chế độ Luyện tập nhé.</p>'}
        ${counts(res)}
        <p>Liên hoàn cao nhất: <b>${res.maxCombo}</b> · Độ chính xác: <b>${(res.accuracy * 100).toFixed(1)}%</b></p>
        ${rec && !data.practice ? `<p>🪙 +${rec.coins} ${rec.starsGained ? ` · ⭐ +${rec.starsGained}` : ''}</p>` : ''}
        ${tip ? `<p class="muted">${tip}</p>` : ''}
        <div class="row center">
          <button class="ghost" id="rList">☰ Danh sách</button>
          <button id="rAgain">↻ Chơi lại</button>
          ${data.next != null ? '<button class="red" id="rNext">Bài tiếp ▶</button>' : ''}
        </div>
      </div></div></div>`);
    bind('#rList', () => journey(song.region));
    bind('#rAgain', () => Game.restart());
    bind('#rNext', () => { closeModal(); songPanel(data.next); });
  }

  function duoResults(data) {
    const [a, b] = data.res;
    const win = a.score === b.score ? -1 : a.score > b.score ? 0 : 1;
    show(`<div class="screen"><div class="wrap" style="max-width:640px">
      <div class="panel result"><div class="muted">${esc(data.song.name)}</div>
      <h2 style="margin:6px 0">${win < 0 ? '🤝 Hoà nhau!' : `🏆 Người ${win + 1} thắng!`}</h2>
      <div class="duo-res">${data.res.map((r, i) => `<div class="panel ${win === i ? 'winner' : ''}">
        <b>Người ${i + 1}</b> · ${DIFF_NAMES[data.diffs[i]]}
        <div class="grade ${r.grade}" style="font-size:56px">${r.grade}</div>
        <div class="score" style="font-size:22px">${fmt(r.score)}</div>
        ${counts(r)}<div class="muted">Liên hoàn ${r.maxCombo}</div></div>`).join('')}</div>
      <p>🪙 +${data.coins} mỗi người (cộng vào ví chung)</p>
      <div class="row center"><button class="ghost" id="rBack">← Đấu đôi</button><button class="red" id="rAgain">↻ Đấu lại</button></div>
      </div></div></div>`);
    bind('#rBack', duoSetup);
    bind('#rAgain', () => Game.restart());
  }

  function medleyInterlude(region, step, health) {
    const s = SONGS[region * 5 + BALANCE.MEDLEY_SONGS[step]];
    show(`<div class="screen home"><div class="panel result" style="max-width:420px">
      <div class="muted">Liên khúc ${esc(REGIONS[region].short)} · bài ${step + 1}/${BALANCE.MEDLEY_SONGS.length}</div>
      <h2>${esc(s.name)}</h2><p>Hơi trống còn: <b>${Math.round(health)}%</b></p><p class="muted">Chuẩn bị…</p></div></div>`);
  }

  function medleyResults(data) {
    const total = data.list.reduce((a, r) => a + r.score, 0);
    show(`<div class="screen"><div class="wrap" style="max-width:520px"><div class="panel result">
      <div class="muted">Liên khúc ${esc(REGIONS[data.region].name)}</div>
      <div class="grade ${data.won ? 'S' : 'F'}" style="font-size:54px">${data.won ? 'Chiến thắng!' : 'Chưa qua'}</div>
      ${data.list.map((r, i) => `<p>${esc(SONGS[data.region * 5 + BALANCE.MEDLEY_SONGS[i]].name)}: <b>${fmt(r.score)}</b> (${r.grade})</p>`).join('')}
      <div class="score">Tổng: ${fmt(total)}</div>
      ${data.bonus ? `<p>🎁 Thưởng liên khúc: 🪙 +${data.bonus}</p>` : ''}
      <p>🪙 +${data.coins} từ các bài</p>
      <div class="row center"><button class="ghost" id="rBack">← Liên khúc</button><button class="red" id="rAgain">↻ Chơi lại</button></div>
    </div></div></div>`);
    bind('#rBack', medleyList);
    bind('#rAgain', () => Game.start({ mode: 'medley', region: data.region, step: 0 }));
  }

  return {
    home, journey, songPanel, duoSetup, medleyList, missions, shop, settings, howTo,
    pauseMenu, results, duoResults, medleyInterlude, medleyResults, toast, closeModal, clear: () => show(''),
  };
})();
