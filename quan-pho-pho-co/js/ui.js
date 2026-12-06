/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — ui.js
 * Các màn hình HTML: mở đầu, bản đồ quán, chuẩn bị ca, tạm dừng,
 * kết quả, cửa hàng, nhiệm vụ, cài đặt. Icon đều vẽ bằng canvas (art.js).
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const A = QP.Art;
  const UI = (QP.UI = {});
  const B = QP.BALANCE;
  let root, toastBox;
  UI.current = null;
  UI.mapLoc = 0;
  UI.shopTab = 'bep';

  const ic = (name, cls, px) => `<img class="ic ${cls || ''}" src="${A.iconURL(name, px || 96)}" alt="">`;
  const fmt = (n) => Math.round(n).toLocaleString('vi-VN');
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  UI.init = function (handlers) {
    root = document.getElementById('ui');
    toastBox = document.getElementById('toasts');
    UI.h = handlers;
    root.addEventListener('click', (e) => {
      const el = e.target.closest('[data-act]');
      if (!el || el.disabled) return;
      QP.Audio.play('click');
      handlers.act(el.dataset.act, el.dataset);
    });
  };

  UI.toast = function (html, ms) {
    const d = document.createElement('div');
    d.className = 'toast';
    d.innerHTML = html;
    toastBox.appendChild(d);
    setTimeout(() => d.classList.add('out'), ms || 1800);
    setTimeout(() => d.remove(), (ms || 1800) + 500);
  };

  UI.hide = function () {
    root.innerHTML = '';
    UI.current = null;
  };

  function set(name, html) {
    root.innerHTML = html;
    UI.current = name;
  }

  /* ---------------- Màn mở đầu ---------------- */
  UI.title = function () {
    set('title', `
      <div class="screen title">
        <div class="logo pop">
          <img class="logo-bowl" src="${A.iconURL('bowl', 220)}" alt="">
          <h1><span>Quán Phở</span><span class="l2">Phố Cổ</span></h1>
          <p class="sub">Nấu phở, bánh mì, chè… phục vụ khách thật nhanh!</p>
        </div>
        <button class="btn big wobble" data-act="play">${ic('play', 'btn-ic')} Vào bếp!</button>
        <div class="row small-row">
          <button class="btn round" data-act="settings" title="Cài đặt">${ic('gear')}</button>
        </div>
        <small class="hint-text">Máy tính: dùng chuột · Điện thoại: chạm · Phím 1–4: nấu nhanh · P: tạm dừng</small>
      </div>`);
  };

  /* ---------------- Bản đồ quán ---------------- */
  UI.map = function (save) {
    const total = QP.totalStars(save);
    const qn = QP.questsReadyCount(save);
    const tabs = QP.LOCATIONS.map((L, i) => {
      const open = QP.isLocUnlocked(save, i);
      return `<button class="loctab ${i === UI.mapLoc ? 'on' : ''} ${open ? '' : 'locked'}" data-act="loc" data-i="${i}">
        ${ic('loc' + i, 'loc-ic', 120)}
        <span class="ln">${esc(L.name)}</span>
        <span class="ls">${ic('star', 'tiny')} ${QP.starsInLoc(save, i)}/36</span>
        ${open ? '' : ic('lock', 'lock-ic')}
      </button>`;
    }).join('');
    const li = UI.mapLoc;
    const L = QP.LOCATIONS[li];
    let body;
    if (!QP.isLocUnlocked(save, li)) {
      const prevDone = li > 0 && (save.stars[(li - 1) + '-11'] || 0) > 0;
      body = `<div class="locked-msg">${ic('lock', 'big-ic')}
        <p>Để mở <b>${esc(L.name)}</b> cần:</p>
        <ul>
          <li class="${prevDone ? 'ok' : ''}">${prevDone ? ic('check', 'tiny') : '•'} Qua ca 12 của ${esc(QP.LOCATIONS[li - 1].name)}</li>
          <li class="${total >= B.STAR_GATE[li] ? 'ok' : ''}">${total >= B.STAR_GATE[li] ? ic('check', 'tiny') : '•'} Có ít nhất ${B.STAR_GATE[li]} ${ic('star', 'tiny')} (đang có ${total})</li>
        </ul>
        <p class="muted">Mẹo: chơi lại các ca cũ để lấy đủ 3 sao!</p></div>`;
    } else {
      const cells = [];
      for (let i = 0; i < B.SHIFTS_PER_LOC; i++) {
        const open = QP.isShiftUnlocked(save, li, i);
        const st = save.stars[li + '-' + i] || 0;
        const boss = i === B.SHIFTS_PER_LOC - 1;
        const fresh = QP.newDishesAt(li, i);
        cells.push(`<button class="shift ${open ? '' : 'locked'} ${boss ? 'boss' : ''} ${st ? 'done' : ''}" data-act="shift" data-i="${i}" ${open ? '' : 'disabled'}>
          <span class="num">${i + 1}</span>
          ${boss ? '<span class="tag">Ca lớn</span>' : fresh.length && open && !st ? '<span class="tag new">Món mới</span>' : ''}
          <span class="stars">${[0, 1, 2].map((k) => ic(k < st ? 'star' : 'starEmpty', 'tiny')).join('')}</span>
          ${open ? '' : ic('lock', 'lock-ic')}
        </button>`);
      }
      const endless = QP.isEndlessUnlocked(save, li);
      body = `<div class="loc-head"><div><h2>${esc(L.name)}</h2><p class="muted">${esc(L.sub)}</p></div>
        <button class="btn purple ${endless ? '' : 'disabled'}" data-act="endless" ${endless ? '' : 'disabled'}>${ic('infinity', 'btn-ic')} Vô tận ${endless ? `<small>Kỷ lục ${save.endless[li] || 0} khách</small>` : '<small>Mở sau ca 12</small>'}</button></div>
        <div class="grid">${cells.join('')}</div>`;
    }
    set('map', `
      <div class="screen map">
        <div class="topbar">
          <span class="pill">${ic('coin', 'pill-ic')} <b>${fmt(save.coins)}</b></span>
          <span class="pill">${ic('star', 'pill-ic')} <b>${total}</b></span>
          <span class="grow"></span>
          <button class="btn small orange" data-act="shop">${ic('shop', 'btn-ic')}<span class="lbl">Cửa hàng</span></button>
          <button class="btn small blue" data-act="quests">${ic('quest', 'btn-ic')}<span class="lbl">Nhiệm vụ</span>${qn ? `<span class="badge">${qn}</span>` : ''}</button>
          <button class="btn round" data-act="settings" title="Cài đặt">${ic('gear')}</button>
        </div>
        <div class="loctabs">${tabs}</div>
        <div class="locpanel panel">${body}</div>
      </div>`);
  };

  /* Công thức một món: bếp + topping */
  function recipe(dishId) {
    const d = QP.DISHES[dishId];
    const isSrc = !!QP.SOURCES[d.base];
    const parts = isSrc ? [`<span class="rc">${ic('dish:' + dishId, '', 96)}<small>Chạm ${esc(QP.SOURCES[d.base].name)}</small></span>`]
      : [`<span class="rc">${ic('cooker:' + d.base, '', 96)}<small>${esc(QP.STATIONS[d.base].name)}</small></span>`].concat(d.tops.map((t) => `<b class="plus">+</b><span class="rc">${ic('top:' + t, '', 96)}<small>${esc(QP.TOPPINGS[t].name)}</small></span>`));
    return `<div class="recipe">
      <div class="dish">${ic('dish:' + dishId, 'dish-ic', 128)}<b>${esc(d.name)}</b><small>${ic('coin', 'tiny')} ${d.price}</small></div>
      <div class="steps">${parts.join('')}</div>
    </div>`;
  }
  UI.recipe = recipe;

  const TIPS = [
    'Khách nào sắp hết tim thì phục vụ trước nhé!',
    'Nấu sẵn vài phần khi chưa có khách để đỡ vội.',
    'Phục vụ liên tục để được thưởng Combo!',
    'Món nướng chín rồi thì lấy ra ngay kẻo cháy.',
    'Chạm thùng rác rồi chạm món để bỏ món làm sai.',
    'Ghé Cửa hàng nâng cấp bếp để nấu nhanh hơn.',
    'Trang trí quán giúp khách kiên nhẫn và boa nhiều hơn.',
    'Vua Đầu Bếp rất khó tính nhưng boa cực nhiều!',
  ];

  /* ---------------- Chuẩn bị ca ---------------- */
  UI.pre = function (save, loc, idx) {
    const P = QP.shiftParams(loc, idx);
    const T = QP.shiftTargets(loc, idx);
    const L = QP.LOCATIONS[loc];
    const fresh = QP.newDishesAt(loc, idx);
    const menu = QP.menuAt(loc, idx);
    const best = save.best[loc + '-' + idx] || 0;
    const hard = P.g >= B.EASY_SHIFTS && P.d > 0.5;
    set('pre', `
      <div class="modal"><div class="panel pre pop">
        <div class="ribbon">Ca ${idx + 1}${P.boss ? ' · Ca lớn' : ''}</div>
        <h2>${esc(L.name)}</h2>
        <div class="goals">${T.map((t, i) => `<div class="goal">${[0, 1, 2].map((k) => ic(k <= i ? 'star' : 'starEmpty', 'tiny')).join('')}<b>${ic('coin', 'tiny')} ${fmt(t)}</b></div>`).join('')}</div>
        <p class="muted">Thời gian ${Math.floor(P.duration / 60)}:${String(P.duration % 60).padStart(2, '0')} · ${hard ? '<b class="hot">Khách đông, ít kiên nhẫn!</b>' : 'Khách vui vẻ, từ từ thôi'}${best ? ` · Kỷ lục ${fmt(best)}` : ''}</p>
        ${fresh.length ? `<h3 class="new-h">Món mới!</h3>${fresh.map(recipe).join('')}` : `<details><summary>Thực đơn hôm nay (${menu.length} món)</summary>${menu.map(recipe).join('')}</details>`}
        <p class="tip">${ic('chef', 'tiny')} ${TIPS[(loc * 12 + idx) % TIPS.length]}</p>
        <div class="row">
          <button class="btn ghost" data-act="map">${ic('home', 'btn-ic')} Bản đồ</button>
          <button class="btn big green wobble" data-act="start">${ic('play', 'btn-ic')} Mở quán!</button>
        </div>
      </div></div>`);
  };

  UI.preEndless = function (save, loc) {
    const L = QP.LOCATIONS[loc];
    set('pre', `
      <div class="modal"><div class="panel pre pop">
        <div class="ribbon purple">Vô tận</div>
        <h2>${esc(L.name)}</h2>
        <p>Khách đến ngày càng đông. Để <b>${B.ENDLESS_LIVES} khách</b> bỏ về là kết thúc.</p>
        <p>Nhận ${Math.round(B.ENDLESS_COIN_RATE * 100)}% số tiền kiếm được. Kỷ lục: <b>${save.endless[loc] || 0} khách</b></p>
        <details><summary>Thực đơn (${QP.menuAt(loc, 11).length} món)</summary>${QP.menuAt(loc, 11).map(recipe).join('')}</details>
        <div class="row">
          <button class="btn ghost" data-act="map">${ic('home', 'btn-ic')} Bản đồ</button>
          <button class="btn big purple wobble" data-act="startEndless">${ic('play', 'btn-ic')} Bắt đầu</button>
        </div>
      </div></div>`);
  };

  /* ---------------- Tạm dừng ---------------- */
  UI.pause = function (save, S) {
    const menu = S.P.menu;
    set('pause', `
      <div class="modal"><div class="panel pause pop">
        <div class="ribbon">Tạm dừng</div>
        <div class="row">
          <button class="btn big green" data-act="resume">${ic('play', 'btn-ic')} Chơi tiếp</button>
        </div>
        <div class="row">
          <button class="btn" data-act="restart">${ic('retry', 'btn-ic')} Chơi lại</button>
          <button class="btn ghost" data-act="quit">${ic('home', 'btn-ic')} Bản đồ</button>
        </div>
        <div class="row">
          <button class="btn round" data-act="toggleSound">${ic(save.settings.sound ? 'sound' : 'soundOff')}</button>
          <button class="btn round" data-act="toggleMusic">${ic(save.settings.music ? 'music' : 'musicOff')}</button>
        </div>
        <details open><summary>Sổ công thức</summary>${menu.map(recipe).join('')}</details>
      </div></div>`);
  };

  /* ---------------- Kết quả ---------------- */
  UI.result = function (save, S, res) {
    const endless = S.mode === 'endless';
    const win = endless || res.stars > 0;
    const nextOk = !endless && S.idx < B.SHIFTS_PER_LOC - 1 && QP.isShiftUnlocked(save, S.loc, S.idx + 1);
    const nextLoc = !endless && S.idx === B.SHIFTS_PER_LOC - 1 && S.loc < QP.LOCATIONS.length - 1;
    set('result', `
      <div class="modal"><div class="panel result pop ${win ? 'win' : 'lose'}">
        <div class="ribbon ${win ? '' : 'gray'}">${endless ? 'Vô tận' : win ? (res.stars === 3 ? 'Tuyệt vời!' : 'Hoàn thành!') : 'Chưa đạt rồi…'}</div>
        ${endless ? `<div class="big-num">${res.served} <small>khách</small></div>${res.newBest ? '<div class="newbest">Kỷ lục mới!</div>' : ''}`
          : `<div class="stars-big">${[0, 1, 2].map((k) => `<span class="sb s${k} ${k < res.stars ? 'got' : ''}">${ic(k < res.stars ? 'star' : 'starEmpty', '', 160)}</span>`).join('')}</div>`}
        <div class="earn">${ic('coin', 'pill-ic')} +${fmt(res.earn)}</div>
        <div class="stats">
          <span>${ic('heart', 'tiny')} Khách vui: <b>${res.served}</b></span>
          <span>${ic('heartEmpty', 'tiny')} Bỏ về: <b>${res.lost}</b></span>
          <span>${ic('fire', 'tiny')} Combo cao nhất: <b>${res.maxCombo}</b></span>
        </div>
        ${!endless && !win ? `<p class="muted">Cần ${fmt(S.P.targets[0])} xu để đạt 1 sao. Thử nâng cấp bếp ở Cửa hàng nhé!</p>` : ''}
        ${res.newBest && !endless && win ? '<div class="newbest">Kỷ lục mới!</div>' : ''}
        <div class="row">
          <button class="btn ghost" data-act="quit">${ic('home', 'btn-ic')} Bản đồ</button>
          <button class="btn" data-act="${endless ? 'startEndless' : 'restart'}">${ic('retry', 'btn-ic')} Chơi lại</button>
          ${nextOk ? `<button class="btn green wobble" data-act="next">${ic('next', 'btn-ic')} Ca tiếp</button>` : ''}
          ${nextLoc && QP.isLocUnlocked(save, S.loc + 1) ? `<button class="btn green wobble" data-act="nextLoc">${ic('next', 'btn-ic')} Quán mới</button>` : ''}
        </div>
      </div></div>`);
  };

  /* ---------------- Cửa hàng ---------------- */
  UI.shop = function (save) {
    const tab = UI.shopTab;
    let items = '';
    if (tab === 'bep') {
      const stations = Object.keys(QP.STATIONS).filter((sid) => QP.LOCATIONS.some((L, li) => L.stations.includes(sid) && QP.isLocUnlocked(save, li)));
      items = stations.map((sid) => {
        const ups = QP.UPGRADES.filter((u) => u.station === sid);
        return `<div class="shop-group">
          <div class="sg-head">${ic('cooker:' + sid, 'sg-ic', 120)}<b>${esc(QP.STATIONS[sid].name)}</b></div>
          <div class="sg-items">${ups.map((u) => {
            const st = QP.upgradeState(save, u);
            const icon = u.kind === 'slot' ? 'plus' : u.kind === 'warm' ? 'fire' : 'speed';
            return `<div class="item ${st}">${ic(icon, 'it-ic')}<div class="it-t"><b>${esc(u.name)}</b><small>${esc(u.desc)}</small></div>
              ${st === 'owned' ? `<span class="owned">${ic('check', 'tiny')} Đã có</span>` : st === 'locked' ? `<span class="owned muted">Cần "Nấu nhanh"</span>` : `<button class="btn small ${st === 'buy' ? 'green' : 'disabled'}" data-act="buy" data-kind="upg" data-id="${u.id}" ${st === 'buy' ? '' : 'disabled'}>${ic('coin', 'tiny')} ${fmt(u.cost)}</button>`}
            </div>`;
          }).join('')}</div></div>`;
      }).join('');
    } else if (tab === 'deco') {
      items = QP.LOCATIONS.map((L, li) => {
        if (!QP.isLocUnlocked(save, li)) return '';
        return `<div class="shop-group"><div class="sg-head">${ic('loc' + li, 'sg-ic', 120)}<b>${esc(L.name)}</b></div><div class="sg-items">${QP.DECOS.filter((d) => d.loc === li).map((d) => {
          const owned = save.deco[d.id];
          const can = save.coins >= d.cost;
          const fx = [d.pat ? `+${Math.round(d.pat * 100)}% kiên nhẫn` : '', d.tip ? `+${Math.round(d.tip * 100)}% tiền boa` : ''].filter(Boolean).join(', ');
          return `<div class="item ${owned ? 'owned' : ''}">${ic('decoicon:' + d.kind, 'it-ic', 120)}<div class="it-t"><b>${esc(d.name)}</b><small>${fx}</small></div>
            ${owned ? `<span class="owned">${ic('check', 'tiny')} Đã có</span>` : `<button class="btn small ${can ? 'green' : 'disabled'}" data-act="buy" data-kind="deco" data-id="${d.id}" ${can ? '' : 'disabled'}>${ic('coin', 'tiny')} ${fmt(d.cost)}</button>`}</div>`;
        }).join('')}</div></div>`;
      }).join('');
    } else {
      items = `<div class="sg-items">${QP.HELPERS.map((h) => {
        const owned = save.helpers[h.id];
        const open = QP.isLocUnlocked(save, h.loc);
        const can = open && save.coins >= h.cost;
        return `<div class="item ${owned ? 'owned' : ''}">${ic(h.id === 'cun' ? 'dog' : 'person:' + h.id, 'it-ic big', 140)}<div class="it-t"><b>${esc(h.name)}</b><small>${esc(h.desc)}</small></div>
          ${owned ? `<span class="owned">${ic('check', 'tiny')} Đã thuê</span>` : !open ? `<span class="owned muted">${ic('lock', 'tiny')} Mở ở ${esc(QP.LOCATIONS[h.loc].name)}</span>` : `<button class="btn small ${can ? 'green' : 'disabled'}" data-act="buy" data-kind="helper" data-id="${h.id}" ${can ? '' : 'disabled'}>${ic('coin', 'tiny')} ${fmt(h.cost)}</button>`}</div>`;
      }).join('')}</div>`;
    }
    set('shop', `
      <div class="modal"><div class="panel shop pop">
        <div class="ribbon orange">Cửa hàng</div>
        <button class="btn round close" data-act="map">${ic('close')}</button>
        <div class="pill center">${ic('coin', 'pill-ic')} <b>${fmt(save.coins)}</b></div>
        <div class="tabs">
          <button class="tab ${tab === 'bep' ? 'on' : ''}" data-act="shopTab" data-tab="bep">${ic('upgrade', 'tiny')} Bếp</button>
          <button class="tab ${tab === 'deco' ? 'on' : ''}" data-act="shopTab" data-tab="deco">${ic('deco', 'tiny')} Trang trí</button>
          <button class="tab ${tab === 'helper' ? 'on' : ''}" data-act="shopTab" data-tab="helper">${ic('helper', 'tiny')} Phụ bếp</button>
        </div>
        <div class="scroll">${items}</div>
      </div></div>`);
  };

  /* ---------------- Nhiệm vụ ---------------- */
  UI.quests = function (save) {
    const rows = QP.QUESTS.map((q) => {
      const v = Math.min(q.n, QP.questValue(save, q));
      const done = save.claimed[q.id];
      const ready = QP.questReady(save, q);
      return `<div class="item quest ${done ? 'owned' : ''} ${ready ? 'ready' : ''}">
        ${ic(done ? 'check' : 'quest', 'it-ic')}
        <div class="it-t"><b>${esc(q.text)}</b><div class="bar"><i style="width:${(v / q.n) * 100}%"></i></div><small>${fmt(v)} / ${fmt(q.n)}</small></div>
        ${done ? `<span class="owned">Đã nhận</span>` : `<button class="btn small ${ready ? 'green wobble' : 'disabled'}" data-act="claim" data-id="${q.id}" ${ready ? '' : 'disabled'}>${ic('coin', 'tiny')} ${fmt(q.reward)}</button>`}
      </div>`;
    }).join('');
    set('quests', `
      <div class="modal"><div class="panel shop pop">
        <div class="ribbon blue">Nhiệm vụ</div>
        <button class="btn round close" data-act="map">${ic('close')}</button>
        <div class="scroll">${rows}</div>
      </div></div>`);
  };

  /* ---------------- Cài đặt ---------------- */
  UI.settings = function (save, back, confirmReset) {
    const s = save.settings;
    set('settings', `
      <div class="modal"><div class="panel pop settings">
        <div class="ribbon">Cài đặt</div>
        <button class="btn round close" data-act="${back}">${ic('close')}</button>
        <div class="set-row"><span>Hiệu ứng âm thanh</span><button class="btn round" data-act="toggleSound">${ic(s.sound ? 'sound' : 'soundOff')}</button></div>
        <div class="set-row"><span>Nhạc nền</span><button class="btn round" data-act="toggleMusic">${ic(s.music ? 'music' : 'musicOff')}</button></div>
        <div class="set-row"><span>Bàn tay gợi ý (5 ca đầu &amp; ca đầu mỗi quán)</span><button class="btn small ${s.hints ? 'green' : 'ghost'}" data-act="toggleHints">${s.hints ? 'Bật' : 'Tắt'}</button></div>
        <div class="help">
          <h3>Cách chơi</h3>
          <ol>
            <li>Chạm <b>bếp</b> (nồi, lò…) để nấu phần nền.</li>
            <li>Khi món chín, chạm <b>khay topping</b> để thêm thịt, trứng, rau…</li>
            <li>Chạm vào <b>món đã xong</b> để mang cho khách đang gọi.</li>
            <li>Đồ uống, tráng miệng có sẵn: chạm là mang đi ngay.</li>
            <li>Món nướng để lâu sẽ <b>cháy</b>: chạm món cháy để bỏ đi.</li>
            <li>Kiếm đủ xu để đạt 1–3 sao. Đủ sao sẽ mở quán mới!</li>
          </ol>
        </div>
        <div class="set-row danger"><span>Xoá toàn bộ tiến trình</span>
          <button class="btn small ${confirmReset ? 'red wobble' : 'ghost'}" data-act="${confirmReset ? 'resetYes' : 'reset'}">${confirmReset ? 'Chắc chắn xoá?' : 'Xoá'}</button></div>
      </div></div>`);
  };
})(typeof window !== 'undefined' ? window : globalThis);
