/* ==========================================================================
   ui.js — GIAO DIỆN MENU (HTML): màn chính, bản đồ, chuẩn bị bay, nhà chứa,
   nâng cấp, nhiệm vụ & thành tích, cài đặt, tạm dừng, kết quả.
   ========================================================================== */
var PD = globalThis.PD;

PD.UI = (function () {
  const $ = s => document.querySelector(s);
  let root, modal, toasts;
  let screen = 'title', arg = null;
  let mapHero = false, hangarTab = 'planes', resetArm = false;
  const S = () => PD.Save;
  const fmt = n => Math.floor(n).toLocaleString('vi-VN');

  function init() {
    root = $('#ui'); modal = $('#modal'); toasts = $('#toasts');
    root.addEventListener('click', onClick);
    modal.addEventListener('click', onClick);
  }

  function toast(msg, ms) {
    const el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    toasts.appendChild(el);
    setTimeout(() => el.classList.add('out'), ms || 2200);
    setTimeout(() => el.remove(), (ms || 2200) + 500);
  }

  /* ---------- thanh trên cùng ---------- */
  function topbar(title, back) {
    const d = S().d;
    return `<div class="topbar">
      ${back ? `<button class="back" data-act="go" data-arg="${back}" aria-label="Quay lại">◀</button>` : '<span></span>'}
      <h2>${title}</h2>
      <div class="wallet"><span>⭐ ${S().totalStars()}</span><span>🪙 ${fmt(d.coins)}</span></div>
    </div>`;
  }
  const starStr = n => '★'.repeat(n) + '☆'.repeat(3 - n);
  function diffLabel(D, hero) {
    if (hero) return '<b class="d4">Anh Hùng</b>';
    if (D < 0.6) return '<b class="d1">Dễ</b>';
    if (D < 1.0) return '<b class="d2">Vừa</b>';
    if (D < 1.4) return '<b class="d3">Khó</b>';
    return '<b class="d4">Rất khó</b>';
  }

  /* ======================================================================
     CÁC MÀN HÌNH
     ====================================================================== */
  const screens = {
    title() {
      const d = S().d;
      const claim = S().daily().list.some(x => !x.claimed && x.prog >= PD.DAILY.find(q => q.id === x.id).n);
      const endlessOk = S().isCleared(5, false);
      return `<div class="title-wrap">
        <div class="logo"><small>✈️</small>PHI ĐỘI<span>BẦU TRỜI</span></div>
        <div class="menu">
          <button class="btn big primary" data-act="go" data-arg="map">▶ Chơi Chiến Dịch</button>
          <button class="btn ${endlessOk ? '' : 'locked'}" data-act="endless">♾️ Vô Tận ${endlessOk ? '' : '<small>🔒 qua màn 1-6</small>'}</button>
          <div class="row2">
            <button class="btn" data-act="go" data-arg="hangar">✈️ Nhà Chứa</button>
            <button class="btn" data-act="go" data-arg="upgrades">🔧 Nâng Cấp</button>
          </div>
          <div class="row2">
            <button class="btn" data-act="go" data-arg="missions">🎯 Nhiệm Vụ ${claim ? '<i class="dot"></i>' : ''}</button>
            <button class="btn" data-act="go" data-arg="settings">⚙️ Cài Đặt</button>
          </div>
        </div>
        <div class="foot">⭐ ${S().totalStars()} / 180 &nbsp;·&nbsp; 🪙 ${fmt(d.coins)}${d.stats.endlessBest ? ' &nbsp;·&nbsp; ♾️ ' + timeStr(d.stats.endlessBest) : ''}</div>
      </div>`;
    },

    map() {
      const hero = mapHero && S().heroUnlocked();
      const top = S().unlockedUpTo(hero);
      let h = topbar('Bản Đồ', 'title');
      h += `<div class="tabs">
        <button class="${!hero ? 'on' : ''}" data-act="maptab" data-arg="n">Thường</button>
        <button class="${hero ? 'on' : ''} ${S().heroUnlocked() ? '' : 'locked'}" data-act="maptab" data-arg="h">🏆 Anh Hùng ${S().heroUnlocked() ? '' : '🔒'}</button>
      </div><div class="scroll" id="mapscroll">`;
      PD.REGIONS.forEach((R, r) => {
        let st = 0;
        for (let k = 0; k < 6; k++) st += S().starsOf(r * 6 + k, hero);
        const lockedReg = r * 6 > top;
        h += `<div class="region r${r} ${lockedReg ? 'dim' : ''}" id="reg${r}">
          <div class="rhead"><span>${R.icon} ${r + 1}. ${R.name}</span><span>⭐ ${st}/18</span></div><div class="levels">`;
        for (let k = 0; k < 6; k++) {
          const i = r * 6 + k, info = PD.levelInfo(i), s = S().starsOf(i, hero), lock = i > top;
          const ic = info.isBoss ? '💀' : info.isMini ? '👾' : '';
          h += `<button class="lvl ${lock ? 'locked' : ''} ${i === top && !s ? 'cur' : ''}" data-act="lvl" data-arg="${i}">
            <b>${lock ? '🔒' : info.code}</b><span class="ic">${ic}</span><span class="st">${lock ? '' : starStr(s)}</span></button>`;
        }
        h += `</div></div>`;
      });
      h += `</div>`;
      return h;
    },

    prep() {
      const i = arg.level, hero = arg.hero, info = PD.levelInfo(i), d = S().d;
      const D = PD.difficulty(i, hero);
      let h = topbar(info.code + (hero ? ' 🏆' : ''), 'map');
      h += `<div class="scroll"><div class="card prep">
        <h3>${info.name}</h3>
        <p>Vùng: ${info.reg.icon} ${info.reg.name} &nbsp;·&nbsp; Độ khó: ${diffLabel(D, hero)}</p>
        <p class="goals">⭐ Qua màn<br>⭐ Hạ ít nhất ${Math.round(PD.CB.STAR2_KILL_RATIO * 100)}% quái<br>⭐ Trúng đạn tối đa ${PD.CB.STAR3_MAX_HITS} lần
        <br><span class="have">Đã đạt: ${starStr(S().starsOf(i, hero))}</span></p>
      </div>`;
      // chọn máy bay
      h += `<div class="sect">Máy bay</div><div class="chips">`;
      for (const P of PD.PLANES) if (d.planes[P.id])
        h += `<button class="chip ${d.sel.plane === P.id ? 'on' : ''}" data-act="selplane" data-arg="${P.id}"><canvas data-plane="${P.id}" width="56" height="56"></canvas><span>${P.name}<small>Cấp ${d.planes[P.id]}</small></span></button>`;
      h += `</div>`;
      // drone
      const owned = PD.DRONES.filter(D => d.drones[D.id]);
      h += `<div class="sect">Drone (mang tối đa ${S().droneSlots()})</div><div class="chips">`;
      if (!owned.length) h += `<p class="muted">Hạ trùm phụ màn 1-3 để mở drone đầu tiên.</p>`;
      for (const D of owned)
        h += `<button class="chip ${d.sel.drones.includes(D.id) ? 'on' : ''}" data-act="seldrone" data-arg="${D.id}"><span class="em">${D.icon}</span><span>${D.name}<small>Cấp ${d.drones[D.id]}</small></span></button>`;
      h += `</div>`;
      // kỹ năng
      h += `<div class="sect">Kỹ năng đặc biệt</div><div class="chips">`;
      for (const K of PD.SKILLS) if (S().skillUnlocked(K))
        h += `<button class="chip ${d.sel.skill === K.id ? 'on' : ''}" data-act="selskill" data-arg="${K.id}"><span class="em">${K.icon}</span><span>${K.name}</span></button>`;
      h += `</div>`;
      h += `<p class="tip">💡 ${PD.TIPS[Math.floor(Math.random() * PD.TIPS.length)]}</p>
        <button class="btn big primary go" data-act="start">🚀 Cất cánh!</button></div>`;
      return h;
    },

    hangar() {
      const d = S().d, stars = S().totalStars();
      let h = topbar('Nhà Chứa', 'title');
      h += `<div class="tabs">
        <button class="${hangarTab === 'planes' ? 'on' : ''}" data-act="htab" data-arg="planes">✈️ Máy bay</button>
        <button class="${hangarTab === 'drones' ? 'on' : ''}" data-act="htab" data-arg="drones">🛸 Drone</button>
        <button class="${hangarTab === 'skills' ? 'on' : ''}" data-act="htab" data-arg="skills">✨ Kỹ năng</button>
      </div><div class="scroll">`;
      if (hangarTab === 'planes') {
        const maxDps = 13 * 0.72 * 1.25;
        for (const P of PD.PLANES) {
          const lvl = d.planes[P.id];
          const dps = P.rate * P.dmg;
          h += `<div class="card item ${lvl ? '' : 'notown'}">
            <canvas data-plane="${P.id}" width="72" height="72"></canvas>
            <div class="info"><h4>${P.name} ${lvl ? `<small>Cấp ${lvl}/${PD.PLANE_MAX_LVL}</small>` : ''}</h4>
              <p>${P.desc}</p>
              <div class="bars"><label>Hoả lực<i style="--v:${Math.min(1, dps / maxDps * 0.9)}"></i></label>
              <label>Tim<i style="--v:${(5 + P.hp) / 7}"></i></label>
              <label>Tốc độ<i style="--v:${P.speed / 1.15}"></i></label></div>
            </div><div class="acts">`;
          if (lvl) {
            h += d.sel.plane === P.id ? `<span class="tag">Đang dùng</span>` : `<button class="btn sm" data-act="hselplane" data-arg="${P.id}">Chọn</button>`;
            if (lvl < PD.PLANE_MAX_LVL) { const c = S().planeCost(P, lvl); h += `<button class="btn sm buy ${d.coins < c ? 'poor' : ''}" data-act="upplane" data-arg="${P.id}">⬆ 🪙${fmt(c)}</button>`; }
            else h += `<span class="tag gold">TỐI ĐA</span>`;
          } else {
            const ok = stars >= P.unlock.stars;
            h += `<span class="req ${ok ? 'ok' : ''}">⭐ ${P.unlock.stars}</span><button class="btn sm buy ${!ok || d.coins < P.unlock.coins ? 'poor' : ''}" data-act="buyplane" data-arg="${P.id}">Mua 🪙${fmt(P.unlock.coins)}</button>`;
          }
          h += `</div></div>`;
        }
      } else if (hangarTab === 'drones') {
        for (const D of PD.DRONES) {
          const lvl = d.drones[D.id], li = PD.levelInfo(D.unlockLevel);
          h += `<div class="card item ${lvl ? '' : 'notown'}"><div class="bigem">${D.icon}</div>
            <div class="info"><h4>${D.name} ${lvl ? `<small>Cấp ${lvl}/${PD.DRONE_MAX_LVL}</small>` : ''}</h4><p>${D.desc}</p>
            ${lvl ? '' : `<p class="muted">🔒 Hạ trùm phụ màn ${li.code} để mở</p>`}</div><div class="acts">`;
          if (lvl && lvl < PD.DRONE_MAX_LVL) { const c = PD.DRONE_COST[lvl]; h += `<button class="btn sm buy ${d.coins < c ? 'poor' : ''}" data-act="updrone" data-arg="${D.id}">⬆ 🪙${fmt(c)}</button>`; }
          else if (lvl) h += `<span class="tag gold">TỐI ĐA</span>`;
          h += `</div></div>`;
        }
        h += `<p class="muted center">Chọn drone mang theo ở màn hình Cất cánh. Khe drone thứ 2 mua ở mục Nâng Cấp.</p>`;
      } else {
        for (const K of PD.SKILLS) {
          const ok = S().skillUnlocked(K);
          h += `<div class="card item ${ok ? '' : 'notown'}"><div class="bigem">${K.icon}</div>
            <div class="info"><h4>${K.name}</h4><p>${K.desc}</p>${ok ? '' : `<p class="muted">🔒 Hạ trùm màn ${PD.levelInfo(K.unlockLevel).code} để mở</p>`}</div>
            <div class="acts">${ok ? (d.sel.skill === K.id ? '<span class="tag">Đang dùng</span>' : `<button class="btn sm" data-act="hselskill" data-arg="${K.id}">Chọn</button>`) : ''}</div></div>`;
        }
      }
      h += `</div>`;
      return h;
    },

    upgrades() {
      const d = S().d;
      let h = topbar('Nâng Cấp', 'title') + `<div class="scroll">`;
      for (const U of PD.UPGRADES) {
        const l = d.up[U.id] || 0, c = S().upgradeCost(U);
        const needLock = U.need === 'drone2' && S().ownedDrones() < 2;
        let pips = ''; for (let k = 0; k < U.cost.length; k++) pips += `<i class="${k < l ? 'on' : ''}"></i>`;
        h += `<div class="card item"><div class="bigem">${U.icon}</div>
          <div class="info"><h4>${U.name}</h4><p>${U.desc}</p><div class="pips">${pips}</div>
          ${needLock ? '<p class="muted">🔒 Cần mở ít nhất 2 drone</p>' : ''}</div>
          <div class="acts">${c === null ? '<span class="tag gold">TỐI ĐA</span>' : `<button class="btn sm buy ${d.coins < c || needLock ? 'poor' : ''}" data-act="buyup" data-arg="${U.id}">🪙${fmt(c)}</button>`}</div></div>`;
      }
      h += `</div>`;
      return h;
    },

    missions() {
      const d = S().d, dl = S().daily();
      let h = topbar('Nhiệm Vụ', 'title') + `<div class="scroll"><div class="sect">📅 Hôm nay</div>`;
      for (const x of dl.list) {
        const M = PD.DAILY.find(q => q.id === x.id), done = x.prog >= M.n;
        h += `<div class="card mission"><div class="info"><h4>${M.name.replace('{n}', M.n)}</h4>
          <div class="prog"><i style="--v:${Math.min(1, x.prog / M.n)}"></i><span>${Math.min(x.prog, M.n)}/${M.n}</span></div></div>
          <div class="acts">${x.claimed ? '<span class="tag">✓ Đã nhận</span>' : `<button class="btn sm buy ${done ? '' : 'poor'}" data-act="claim" data-arg="${x.id}">🪙${M.reward}</button>`}</div></div>`;
      }
      const n = PD.ACHIEVEMENTS.filter(A => d.ach[A.id]).length;
      h += `<div class="sect">🏅 Thành tích (${n}/${PD.ACHIEVEMENTS.length})</div><div class="achs">`;
      for (const A of PD.ACHIEVEMENTS)
        h += `<div class="ach ${d.ach[A.id] ? 'got' : ''}"><b>${d.ach[A.id] ? '🏅' : '🔒'} ${A.name}</b><span>${A.desc}</span><small>🪙 ${A.reward}</small></div>`;
      h += `</div></div>`;
      return h;
    },

    settings() {
      const s = S().d.settings;
      const tg = (k, label) => `<button class="toggle ${s[k] ? 'on' : ''}" data-act="toggle" data-arg="${k}"><span>${label}</span><i></i></button>`;
      return topbar('Cài Đặt', 'title') + `<div class="scroll">
        ${tg('sfx', '🔊 Hiệu ứng âm thanh')}${tg('music', '🎵 Nhạc nền')}${tg('vib', '📳 Rung (điện thoại)')}${tg('shake', '💥 Rung màn hình')}
        <div class="card help"><h4>Cách chơi</h4>
          <p>📱 <b>Điện thoại:</b> đặt ngón tay ở bất kỳ đâu rồi kéo, máy bay bay theo. Máy bay <b>tự bắn</b>. Nút 💣 thả bom, nút ✨ dùng kỹ năng.</p>
          <p>💻 <b>Máy tính:</b> phím mũi tên / WASD để bay (hoặc giữ chuột kéo). <b>X</b> hoặc phím cách: bom. <b>Z</b> hoặc C: kỹ năng. <b>P</b>/Esc: tạm dừng.</p>
          <p>🔴 Chỉ <b>chấm đỏ</b> giữa máy bay mới bị trúng đạn.</p>
          <p>🟩 Bắn hộp xanh chữ <b>P</b> để tăng sức mạnh (tối đa 5).</p>
          <p>⭐ Mỗi màn có 3 sao: qua màn, hạ ≥75% quái, trúng đạn tối đa 1 lần. Sao dùng để mở máy bay mới.</p>
        </div>
        <button class="btn danger" data-act="reset">${resetArm ? '⚠️ Bấm lần nữa để XOÁ HẾT' : '🗑️ Xoá tiến trình'}</button>
      </div>`;
    },

    result() {
      const r = arg.res, sum = arg.sum;
      const endless = r.mode === 'endless';
      const title = endless ? '♾️ Kết thúc Vô Tận' : r.win ? '🎉 HOÀN THÀNH!' : '💥 Máy bay bị bắn hạ';
      let h = `<div class="result ${r.win ? 'win' : 'lose'}"><h1>${title}</h1>`;
      if (!endless && r.win) h += `<div class="bigstars">${[0, 1, 2].map(k => `<span class="${k < r.stars ? 'on' : ''}" style="animation-delay:${0.2 + k * 0.25}s">★</span>`).join('')}</div>`;
      h += `<div class="card stats">`;
      if (endless) h += `<p><span>Thời gian sống ${sum.record ? '<span class="new">KỶ LỤC!</span>' : ''}</span><b>${timeStr(r.time)}</b></p><p><span>Điểm</span><b>${fmt(r.score)}</b></p>`;
      h += `<p><span>Quái đã hạ</span><b>${r.kills}${endless ? '' : ' / ' + r.spawned + ' (' + Math.round(r.killRatio * 100) + '%)'}</b></p>`;
      if (!endless) h += `<p><span>Trúng đạn</span><b>${r.hits} lần</b></p>`;
      h += `<p><span>Xu nhặt được</span><b>🪙 ${r.coins}</b></p>`;
      if (sum.bonus) h += `<p><span>Thưởng qua màn${sum.newStars ? ` (${sum.newStars} sao mới)` : ''}</span><b>🪙 ${sum.bonus}</b></p>`;
      h += `</div>`;
      for (const u of sum.unlocks) h += `<div class="unlock">${u}</div>`;
      for (const A of sum.ach) h += `<div class="unlock ach">🏅 Thành tích: ${A.name} (+🪙${A.reward})</div>`;
      if (!r.win && !endless) h += `<p class="tip">💡 Hãy nâng cấp máy bay ở Nhà Chứa, hoặc chơi lại màn cũ để kiếm thêm xu!</p>`;
      h += `<div class="menu">`;
      if (!endless && r.win && r.level < PD.TOTAL_LEVELS - 1) h += `<button class="btn big primary" data-act="next">Màn tiếp ▶</button>`;
      h += `<button class="btn ${!r.win ? 'primary' : ''}" data-act="retry">↻ Chơi lại</button>`;
      if (!r.win || endless) h += `<button class="btn" data-act="go" data-arg="hangar">✈️ Nhà Chứa</button>`;
      h += `<button class="btn" data-act="go" data-arg="${endless ? 'title' : 'map'}">${endless ? '🏠 Màn chính' : '🗺️ Bản đồ'}</button></div></div>`;
      return h;
    },
  };

  function timeStr(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }

  function show(name, a) {
    screen = name; if (a !== undefined) arg = a;
    if (name !== 'settings') resetArm = false;
    root.className = 'scr-' + name;
    root.innerHTML = screens[name]();
    drawPreviews(root);
    if (name === 'map') {
      const top = S().unlockedUpTo(mapHero && S().heroUnlocked());
      const el = document.getElementById('reg' + Math.floor(top / 6));
      if (el) el.scrollIntoView({ block: 'center' });
    }
  }
  function refresh() { const sc = root.querySelector('.scroll'), y = sc ? sc.scrollTop : 0; show(screen); const s2 = root.querySelector('.scroll'); if (s2) s2.scrollTop = y; }
  function hide() { root.className = 'hidden'; root.innerHTML = ''; }

  function drawPreviews(el) {
    for (const cv of el.querySelectorAll('canvas[data-plane]')) {
      const P = PD.PLANES.find(p => p.id === cv.dataset.plane);
      const c = cv.getContext('2d'), s = cv.width / 40;
      c.clearRect(0, 0, cv.width, cv.height);
      PD.Render.drawPlane(c, P, cv.width / 2, cv.height / 2 - 2, s, 0, 0.3);
    }
  }

  /* ---------- tạm dừng ---------- */
  function showPause() {
    const s = S().d.settings;
    modal.className = '';
    modal.innerHTML = `<div class="box"><h2>⏸ Tạm dừng</h2>
      <button class="btn big primary" data-act="resume">▶ Tiếp tục</button>
      <button class="btn" data-act="retry">↻ Chơi lại</button>
      <div class="row2"><button class="btn sm" data-act="toggle" data-arg="sfx">${s.sfx ? '🔊' : '🔇'} Âm thanh</button>
      <button class="btn sm" data-act="toggle" data-arg="music">${s.music ? '🎵' : '🚫'} Nhạc</button></div>
      <button class="btn" data-act="quit">🚪 Thoát</button></div>`;
  }
  function hideModal() { modal.className = 'hidden'; modal.innerHTML = ''; }

  /* ======================================================================
     XỬ LÝ BẤM NÚT
     ====================================================================== */
  function onClick(e) {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    PD.Audio.init();
    const act = b.dataset.act, a = b.dataset.arg, d = S().d;
    PD.Audio.play('click');
    switch (act) {
      case 'go': show(a); break;
      case 'maptab':
        if (a === 'h' && !S().heroUnlocked()) { toast('🔒 Phá đảo màn 5-6 chế độ Thường để mở Anh Hùng'); break; }
        mapHero = a === 'h'; show('map'); break;
      case 'lvl': {
        const i = +a, hero = mapHero && S().heroUnlocked();
        if (i > S().unlockedUpTo(hero)) { toast('🔒 Hãy qua màn trước đã!'); break; }
        show('prep', { level: i, hero }); break;
      }
      case 'selplane': d.sel.plane = a; S().save(); refresh(); break;
      case 'seldrone': {
        const L = d.sel.drones, k = L.indexOf(a);
        if (k >= 0) L.splice(k, 1); else { L.push(a); while (L.length > S().droneSlots()) L.shift(); }
        S().save(); refresh(); break;
      }
      case 'selskill': d.sel.skill = a; S().save(); refresh(); break;
      case 'start': PD.Main.startLevel(arg.level, arg.hero); break;
      case 'endless':
        if (!S().isCleared(5, false)) { toast('🔒 Qua màn 1-6 (trùm Đại Bàng Thép) để mở chế độ Vô Tận'); break; }
        PD.Main.startEndless(); break;
      case 'htab': hangarTab = a; show('hangar'); break;
      case 'hselplane': d.sel.plane = a; S().save(); refresh(); break;
      case 'hselskill': d.sel.skill = a; S().save(); refresh(); break;
      case 'buyplane': {
        const P = PD.PLANES.find(p => p.id === a);
        if (S().totalStars() < P.unlock.stars) { toast(`Cần ${P.unlock.stars} ⭐ (bạn có ${S().totalStars()})`); break; }
        if (S().buyPlane(P)) { PD.Audio.play('buy'); toast('✈️ Đã mua ' + P.name + '!'); } else toast('Chưa đủ xu 🪙');
        refresh(); break;
      }
      case 'upplane': {
        const P = PD.PLANES.find(p => p.id === a);
        if (S().upPlane(P)) { PD.Audio.play('buy'); toast(P.name + ' lên cấp ' + d.planes[P.id] + '!'); } else toast('Chưa đủ xu 🪙');
        refresh(); break;
      }
      case 'updrone': {
        const D = PD.DRONES.find(x => x.id === a);
        if (S().upDrone(D)) { PD.Audio.play('buy'); toast(D.name + ' lên cấp ' + d.drones[D.id] + '!'); } else toast('Chưa đủ xu 🪙');
        refresh(); break;
      }
      case 'buyup': {
        const U = PD.UPGRADES.find(x => x.id === a);
        if (U.need === 'drone2' && S().ownedDrones() < 2) { toast('🔒 Cần mở ít nhất 2 drone'); break; }
        if (S().buyUpgrade(U)) { PD.Audio.play('buy'); toast(U.icon + ' ' + U.name + ' cấp ' + d.up[U.id]); } else toast('Chưa đủ xu 🪙');
        refresh(); break;
      }
      case 'claim': {
        const n = S().claimDaily(a);
        if (n) { PD.Audio.play('buy'); toast('+🪙 ' + n); } else toast('Chưa hoàn thành nhiệm vụ');
        refresh(); break;
      }
      case 'toggle':
        d.settings[a] = !d.settings[a]; S().save(); PD.Main.applySettings();
        if (modal.className !== 'hidden') showPause(); else refresh();
        break;
      case 'reset':
        if (!resetArm) { resetArm = true; refresh(); break; }
        S().reset(); resetArm = false; PD.Main.applySettings(); toast('Đã xoá tiến trình'); show('title'); break;
      case 'resume': PD.Main.resume(); break;
      case 'retry': hideModal(); PD.Main.retry(); break;
      case 'quit': hideModal(); PD.Main.quit(); break;
      case 'next': show('prep', { level: arg.res.level + 1, hero: arg.res.hero }); break;
    }
  }

  return { init, show, hide, toast, showPause, hideModal, get screen() { return screen; } };
})();
