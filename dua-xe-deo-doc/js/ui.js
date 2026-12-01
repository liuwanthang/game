/* =========================================================================
 * ĐUA XE ĐÈO DỐC — GIAO DIỆN MENU (HTML)
 * Màn hình: menu · giải đấu · danh sách chặng · trước khi đua · garage ·
 *           đua tính giờ · cài đặt · cách chơi · tạm dừng · kết quả
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});
  const CB = DX.CB;
  const UI = (DX.UI = { cur: null, arg: null, garageI: 0, ttCup: 0 });
  const root = document.getElementById('ui');
  const S = () => DX.Save;
  const D = () => DX.Save.data;
  const money = (n) => Math.round(n).toLocaleString('vi-VN');
  const fmt = (t) => DX.Render.fmtTime(t);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const stars = (n, max) => '<span class="stars">' + '★'.repeat(n) + '<i>' + '★'.repeat((max || 3) - n) + '</i></span>';
  const HAZ_TXT = { water: '💧 Vũng nước: chậm và hơi trơn', oil: '🛢️ Vũng dầu: rất trơn, dễ xoay xe', sand: '🏜️ Bãi cát: xe chậm hẳn', ice: '🧊 Mảng băng: rất trơn' };

  // Thanh trên cùng: nút quay lại + tiền
  function topbar(title, back) {
    return `<div class="topbar">
      ${back ? `<button class="btn ghost sm" data-a="go" data-v="${back}">← Quay lại</button>` : '<span></span>'}
      <h2>${title}</h2>
      <div class="wallet">💰 ${money(D().money)}</div>
    </div>`;
  }

  /* ---------------------------------------------------------------------
   * CÁC MÀN HÌNH
   * ------------------------------------------------------------------- */
  const screens = {};

  screens.menu = function () {
    const d = D();
    // chặng nên chơi tiếp: chặng mở khoá đầu tiên chưa về nhất
    let next = -1;
    for (let i = 0; i < 30; i++) if (S().stageOpen(i) && !d.stages[i].won) { next = i; break; }
    const nextP = next >= 0 ? DX.stageParams(next) : null;
    return `<div class="panel menu">
      <div class="logo"><span class="l1">ĐUA XE</span><span class="l2">ĐÈO DỐC</span></div>
      <div class="chips"><span>💰 ${money(d.money)}</span><span>⭐ ${S().totalStars()}/90</span><span>🎚️ ${CB.DIFF[d.settings.diff].name}</span></div>
      ${nextP ? `<button class="btn big primary" data-a="prerace" data-v="${next}">▶ Chặng ${next + 1}: ${esc(nextP.name)}</button>` : ''}
      <button class="btn big" data-a="go" data-v="cups">🏁 Giải đấu</button>
      <div class="row2">
        <button class="btn" data-a="go" data-v="tt">⏱️ Tính giờ</button>
        <button class="btn" data-a="go" data-v="garage">🚗 Garage</button>
      </div>
      <div class="row2">
        <button class="btn" data-a="go" data-v="settings">⚙️ Cài đặt</button>
        <button class="btn" data-a="go" data-v="help">❓ Cách chơi</button>
      </div>
    </div>`;
  };

  screens.cups = function () {
    const d = D();
    let h = topbar('Giải đấu', 'menu') + '<div class="list">';
    DX.CUPS.forEach((c, k) => {
      const open = S().cupOpen(k);
      const th = DX.THEMES[c.theme];
      const need = [];
      if (!open) {
        if (S().totalStars() < CB.CUP_STARS[k]) need.push(`cần ${CB.CUP_STARS[k]}⭐ (có ${S().totalStars()})`);
        if (!d.stages[k * 6 - 1].top3) need.push(`về top 3 chặng ${k * 6} (${DX.STAGE_NAMES[k - 1][5]})`);
      }
      h += `<button class="card cup ${open ? '' : 'locked'}" ${open ? `data-a="go" data-v="stages:${k}"` : ''} style="--c:${th.bg};--c2:${th.road}">
        <div class="cup-icon">${c.icon}</div>
        <div class="cup-txt"><b>${k + 1}. ${c.name}</b><small>${c.desc}</small>
        ${open ? `<small>⭐ ${S().cupStars(k)}/18 ${d.cupBonus[k] ? '· 🏆 Vô địch' : ''}</small>` : `<small class="lock">🔒 ${need.join(' và ')}</small>`}</div>
      </button>`;
    });
    return h + '</div>';
  };

  screens.stages = function (k) {
    k = +k;
    const d = D();
    const cup = DX.CUPS[k];
    let h = topbar(cup.icon + ' ' + cup.name, 'cups') + '<div class="grid">';
    for (let j = 0; j < 6; j++) {
      const i = k * 6 + j;
      const open = S().stageOpen(i);
      const st = d.stages[i];
      const p = DX.stageParams(i);
      h += `<button class="card stage ${open ? '' : 'locked'}" ${open ? `data-a="prerace" data-v="${i}"` : ''}>
        <canvas data-track="${i}" width="160" height="100"></canvas>
        <b>${i + 1}. ${esc(p.name)}</b>
        <small>${open ? stars(st.stars) + (st.best ? ' · ' + fmt(st.best) : '') : '🔒 Về top 3 chặng trước'}</small>
      </button>`;
    }
    return h + '</div>';
  };

  screens.prerace = function (i) {
    i = +i;
    const d = D();
    const p = DX.stageParams(i);
    const T = DX.buildTrack(i);
    const st = d.stages[i];
    const ai = DX.stageAI(i);
    const diff = CB.DIFF[d.settings.diff];
    const myPI = DX.powerIndex(S().playerStats());
    const aiPI = DX.powerIndex(DX.aiStats(ai.perf * diff.ai * (1 + CB.AI_SPREAD / 2)));
    const ratio = myPI / aiPI;
    const verdict = ratio >= 1.06 ? ['ok', 'Xe bạn đủ mạnh để về nhất'] : ratio >= 0.97 ? ['mid', 'Ngang ngửa: cần lái khéo, dùng nitro'] : ['bad', 'Đối thủ mạnh hơn: nên nâng cấp xe trong Garage'];
    const base = DX.stageReward(i);
    const portrait = window.innerHeight > window.innerWidth && DX.Game.ui && (window.matchMedia('(pointer: coarse)').matches);
    UI.lastPrerace = i;
    return topbar(`Chặng ${i + 1}`, 'stages:' + p.cupI) + `<div class="panel pre">
      <h3>${esc(p.name)} <small>${p.cup.icon} ${p.cup.name}</small></h3>
      <canvas data-track="${i}" data-big="1" width="320" height="190"></canvas>
      <div class="facts">
        <span>🔁 ${p.laps} vòng</span><span>📏 ${(T.length / 1000 * 0.6).toFixed(1)} km/vòng</span><span>${stars(st.stars)}</span>${st.best ? `<span>⏱️ ${fmt(st.best)}</span>` : ''}
      </div>
      ${p.hazard ? `<div class="note">${HAZ_TXT[p.hazard]}</div>` : ''}
      <div class="power ${verdict[0]}">
        <div><small>Xe của bạn</small><b>${myPI}</b><small>${esc(DX.CARS[d.car].name)}</small></div>
        <div class="vs">VS</div>
        <div><small>Đối thủ mạnh nhất</small><b>${aiPI}</b><small>${i < CB.EASY_STAGES ? 'Chặng làm quen' : 'Độ khó ' + diff.name}</small></div>
      </div>
      <div class="verdict ${verdict[0]}">${verdict[1]}</div>
      <div class="rewards">
        <div>🥇 Về nhất: <b>${money(base * diff.reward)}</b>${st.won ? '' : ` + lần đầu <b>${money(base * CB.FIRST_WIN_BONUS * diff.reward)}</b>`}</div>
        <div>⭐ top 3 · ⭐⭐ về nhất · ⭐⭐⭐ về nhất và đâm rào ≤ ${CB.CLEAN_WALL_HITS} lần</div>
      </div>
      ${portrait ? '<div class="note">📱 Xoay ngang điện thoại để nhìn đường rộng hơn</div>' : ''}
      <button class="btn big primary" data-a="race" data-v="${i}">🏁 Đua!</button>
      <div class="row2"><button class="btn" data-a="go" data-v="garage">🚗 Garage</button><button class="btn" data-a="ttgo" data-v="${i}">⏱️ Đua tính giờ</button></div>
    </div>`;
  };

  // ---- Garage ----
  const MAX = (() => {
    const L = DX.CARS[DX.CARS.length - 1];
    const s = DX.carStats(L, { dc: 10, hs: 10, lop: 10, nitro: 10, than: 10 });
    return { top: s.top, acc: s.acc, grip: s.grip, nitro: s.nitroCap, off: 0.92 };
  })();
  function bar(label, v, max, v2) {
    const a = Math.min(100, (v / max) * 100), b = v2 ? Math.min(100, (v2 / max) * 100) : a;
    return `<div class="bar"><span>${label}</span><div><i style="width:${b}%" class="next"></i><i style="width:${a}%"></i></div></div>`;
  }
  screens.garage = function () {
    const d = D();
    const gi = UI.garageI;
    const car = DX.CARS[gi];
    const owned = S().owned(gi);
    const up = S().carUp(gi);
    const st = DX.carStats(car, up);
    const pi = DX.powerIndex(st);
    const cupOk = S().cupOpen(car.cup);
    let action;
    if (d.car === gi) action = '<button class="btn" disabled>✔ Đang dùng</button>';
    else if (owned) action = `<button class="btn primary" data-a="select" data-v="${gi}">Chọn xe này</button>`;
    else if (!cupOk) action = `<button class="btn" disabled>🔒 Mở ${DX.CUPS[car.cup].name} để mua</button>`;
    else action = `<button class="btn primary" data-a="buy" data-v="${gi}" ${d.money < car.price ? 'disabled' : ''}>Mua 💰 ${money(car.price)}</button>`;
    let h = topbar('Garage', UI.garageBack || 'menu') + `<div class="panel garage">
      <div class="carousel">
        <button class="btn ghost arrow" data-a="gcar" data-v="-1">◀</button>
        <div class="showcase"><canvas data-car="${gi}" width="300" height="150"></canvas>
          <b>${esc(car.name)}</b><small>Xe ${gi + 1}/8 · Sức mạnh <b>${pi}</b></small></div>
        <button class="btn ghost arrow" data-a="gcar" data-v="1">▶</button>
      </div>
      <div class="dots">${DX.CARS.map((c, k) => `<i class="${k === gi ? 'on' : ''} ${S().owned(k) ? 'own' : ''}"></i>`).join('')}</div>
      <div class="act">${action}</div>
      <div class="bars">
        ${bar('Tốc độ', st.top, MAX.top)}
        ${bar('Tăng tốc', st.acc, MAX.acc)}
        ${bar('Bám đường', st.grip, MAX.grip)}
        ${bar('Nitro', st.nitroCap, MAX.nitro)}
        ${bar('Đường xấu', st.off, MAX.off)}
      </div>`;
    if (owned) {
      h += '<h4>Nâng cấp</h4><div class="ups">';
      DX.PARTS.forEach((P, k) => {
        const l = up[P.id];
        const cost = l < CB.UP_MAX ? DX.upgradeCost(gi, k, l) : 0;
        h += `<div class="up"><div class="up-name">${P.icon} <b>${P.name}</b><small>${P.desc}</small>
            <div class="pips">${Array.from({ length: CB.UP_MAX }, (_, q) => `<i class="${q < l ? 'on' : ''}"></i>`).join('')}</div></div>
          ${l < CB.UP_MAX ? `<button class="btn sm ${d.money >= cost ? 'primary' : ''}" data-a="upgrade" data-v="${k}" ${d.money < cost ? 'disabled' : ''}>💰 ${money(cost)}</button>` : '<span class="max">TỐI ĐA</span>'}
        </div>`;
      });
      h += '</div><h4>Màu sơn</h4><div class="paints">' +
        DX.PAINTS.map((c) => `<button class="sw ${S().paint(gi) === c ? 'on' : ''}" style="background:${c}" data-a="paint" data-v="${c}" aria-label="màu"></button>`).join('') + '</div>';
      h += '<p class="tip">Nâng cấp gắn với từng xe. Mua xe mới sẽ bắt đầu lại từ cấp 0 nhưng chỉ số gốc cao hơn.</p>';
    } else h += `<p class="tip">Mua xe để nâng cấp. ${car.off > 0.7 ? 'Xe này chạy đường xấu (cát, cỏ) rất tốt.' : ''}</p>`;
    return h + '</div>';
  };

  // ---- Đua tính giờ ----
  screens.tt = function () {
    const d = D();
    const maxK = S().maxCupOpen();
    if (UI.ttCup > maxK) UI.ttCup = maxK;
    const k = UI.ttCup;
    let h = topbar('Đua tính giờ', 'menu') + '<div class="tabs">';
    for (let c = 0; c <= maxK; c++) h += `<button class="tab ${c === k ? 'on' : ''}" data-a="ttcup" data-v="${c}">${DX.CUPS[c].icon}</button>`;
    h += `</div><p class="tip center">Chạy một mình, phá kỷ lục để nhận huy chương. Mỗi huy chương lần đầu được thưởng tiền.</p><div class="list">`;
    for (let j = 0; j < 6; j++) {
      const i = k * 6 + j;
      const open = S().stageOpen(i);
      const p = DX.stageParams(i);
      const tt = d.tt[i];
      if (!open) { h += `<div class="card tt locked"><b>${i + 1}. ${esc(p.name)}</b><small>🔒 Chưa mở</small></div>`; continue; }
      const m = DX.medalTimes(i);
      h += `<button class="card tt" data-a="ttgo" data-v="${i}">
        <canvas data-track="${i}" width="90" height="60"></canvas>
        <div><b>${i + 1}. ${esc(p.name)}</b>
        <small>🥇 ${fmt(m[2])} · 🥈 ${fmt(m[1])} · 🥉 ${fmt(m[0])}</small>
        <small>Kỷ lục: ${tt.best ? fmt(tt.best) : '—'} ${['', '🥉', '🥈', '🥇'][tt.medal]}</small></div>
      </button>`;
    }
    return h + '</div>';
  };

  // ---- Cài đặt ----
  function seg(key, opts) {
    const v = D().settings[key];
    return `<div class="seg">${opts.map(([val, label]) => `<button class="${v === val ? 'on' : ''}" data-a="set" data-v="${key}:${JSON.stringify(val)}">${label}</button>`).join('')}</div>`;
  }
  screens.settings = function () {
    return topbar('Cài đặt', UI.settingsBack || 'menu') + `<div class="panel settings">
      <label>Độ khó <small>Đổi bất cứ lúc nào. Dễ: đối thủ chậm hơn 10%, thưởng ×0,85. Khó: đối thủ nhanh hơn, thưởng ×1,3.</small></label>
      ${seg('diff', [['de', 'Dễ'], ['thuong', 'Thường'], ['kho', 'Khó']])}
      <label>Tự động ga <small>Xe tự chạy, chỉ cần lái và phanh. Hợp với trẻ nhỏ và điện thoại.</small></label>
      ${seg('autoGas', [[true, 'Bật'], [false, 'Tắt']])}
      <label>Chấm gợi ý trên đường <small>Xanh: giữ ga · Vàng: nhả ga · Đỏ: phanh gấp.</small></label>
      ${seg('hint', [[true, 'Bật'], [false, 'Tắt']])}
      <label>Camera <small>Xoay theo xe: mũi xe luôn hướng lên trên.</small></label>
      ${seg('camRot', [[false, 'Cố định'], [true, 'Xoay theo xe']])}
      <label>Nút cảm ứng</label>
      ${seg('touch', [['auto', 'Tự động'], ['on', 'Luôn hiện'], ['off', 'Ẩn']])}
      <label>Tên tay đua</label>
      ${seg('names', [[true, 'Hiện'], [false, 'Ẩn']])}
      <label>Âm thanh</label>
      ${seg('sound', [[true, 'Bật'], [false, 'Tắt']])}
      <button class="btn danger" data-a="reset">🗑️ Xoá tiến trình, chơi lại từ đầu</button>
    </div>`;
  };

  screens.help = function () {
    return topbar('Cách chơi', 'menu') + `<div class="panel help">
      <h4>Điều khiển</h4>
      <table>
        <tr><th></th><th>Máy tính</th><th>Điện thoại</th></tr>
        <tr><td>Lái</td><td>← → hoặc A D</td><td>Nút ◀ ▶ bên trái</td></tr>
        <tr><td>Ga</td><td>↑ hoặc W</td><td>Nút GA (hoặc bật Tự động ga)</td></tr>
        <tr><td>Phanh / lùi</td><td>↓ hoặc S</td><td>Nút PHANH</td></tr>
        <tr><td>Drift</td><td>Space hoặc Z</td><td>Nút DRIFT</td></tr>
        <tr><td>Nitro</td><td>Shift, N hoặc X</td><td>Nút NITRO</td></tr>
        <tr><td>Tạm dừng</td><td>Esc hoặc P</td><td>Nút ⏸ góc phải</td></tr>
      </table>
      <h4>Mẹo</h4>
      <ul>
        <li><b>Drift</b> (giữ Drift + bẻ lái) giúp ôm cua gắt và <b>nạp nitro</b>. Nitro đầy thì dùng ngay ở đoạn thẳng.</li>
        <li>Đi qua <b>mũi tên vàng</b> để tăng tốc, nhặt <b>xu</b> để có thêm tiền.</li>
        <li>Phanh <i>trước</i> khi vào cua, rồi tăng ga khi ra cua. Chấm đỏ phía trước nghĩa là bạn đang quá nhanh.</li>
        <li>Đâm rào làm mất tốc độ. Về nhất mà đâm rào ≤ ${CB.CLEAN_WALL_HITS} lần được ⭐⭐⭐.</li>
        <li>Thua vẫn được tiền theo thứ hạng. Đua lại chặng cũ để kiếm tiền nâng cấp xe.</li>
        <li>3 chặng đầu là chặng làm quen. Từ chặng 4, đối thủ mạnh lên rõ rệt.</li>
        <li>Thấy khó quá thì chuyển sang độ khó <b>Dễ</b> trong Cài đặt.</li>
      </ul>
      <h4>Tiến trình</h4>
      <p>5 giải × 6 chặng = 30 chặng, 8 xe, mỗi xe 5 bộ phận × 10 cấp. Gom sao để mở giải mới. Tiến trình tự lưu trên trình duyệt này.</p>
    </div>`;
  };

  screens.pause = function () {
    return `<div class="panel small">
      <h3>Tạm dừng</h3>
      <button class="btn big primary" data-a="resume">▶ Tiếp tục</button>
      <button class="btn" data-a="restart">🔁 Đua lại</button>
      <button class="btn" data-a="psettings">⚙️ Cài đặt</button>
      <button class="btn" data-a="quit">🚪 Thoát</button>
    </div>`;
  };

  screens.result = function (R) {
    const race = DX.Game.race;
    const i = R.info.stage;
    const p = DX.stageParams(i);
    let h = '<div class="panel result">';
    if (R.kind === 'race') {
      const res = R.res;
      const title = res.place === 1 ? '🏆 VỀ NHẤT!' : res.place <= 3 ? '🎉 Hạng ' + res.place : 'Hạng ' + res.place;
      h += `<h2 class="${res.place === 1 ? 'gold' : ''}">${title}</h2><div class="bigstars">${stars(res.stars)}</div>
        <small class="center">${esc(p.name)} · ${fmt(res.time)} · đâm rào ${res.wallHits} lần${res.newBest ? ' · ⏱️ Kỷ lục mới!' : ''}</small>
        <table class="standing">`;
      const order = race.order;
      const lead = order[0].finishTime;
      order.forEach((c, k) => {
        h += `<tr class="${c.isPlayer ? 'me' : ''}"><td>${k + 1}</td><td><i class="dot" style="background:${c.color}"></i>${esc(c.name)}</td><td>${k === 0 ? fmt(c.finishTime) : '+' + (c.finishTime - lead).toFixed(1) + 's'}</td></tr>`;
      });
      h += '</table>';
      h += '<div class="lines">' + res.lines.map((l) => `<div><span>${l[0]}</span><b>+${money(l[1])}</b></div>`).join('') +
        `<div class="total"><span>Tổng</span><b>💰 +${money(res.money)}</b></div></div>`;
      if (R.notes.length) h += '<div class="notes">' + R.notes.map((n) => `<div>${n}</div>`).join('') + '</div>';
      if (res.place > 3) h += `<p class="tip center">Mẹo: đua lại các chặng trước để kiếm tiền, rồi nâng cấp xe trong Garage.</p>`;
      const nextOpen = i < 29 && S().stageOpen(i + 1);
      h += `<div class="row2">
          ${nextOpen ? `<button class="btn primary" data-a="prerace" data-v="${i + 1}">Chặng tiếp ▶</button>` : `<button class="btn primary" data-a="race" data-v="${i}">🔁 Đua lại</button>`}
          ${nextOpen ? `<button class="btn" data-a="race" data-v="${i}">🔁 Đua lại</button>` : `<button class="btn" data-a="gogarage">🚗 Garage</button>`}
        </div>
        <div class="row2"><button class="btn" data-a="${nextOpen ? 'gogarage' : 'go'}" data-v="stages:${p.cupI}">${nextOpen ? '🚗 Garage' : '📋 Danh sách chặng'}</button><button class="btn" data-a="go" data-v="menu">🏠 Menu</button></div>`;
    } else {
      const res = R.res;
      h += `<h2 class="${res.medal === 3 ? 'gold' : ''}">${['⏱️ Về đích', '🥉 Huy chương Đồng', '🥈 Huy chương Bạc', '🥇 Huy chương Vàng'][res.medal]}</h2>
        <div class="bigtime">${fmt(res.time)}</div>
        <small class="center">${esc(p.name)}${res.newBest ? ' · Kỷ lục mới!' : ''}</small>
        <div class="medals"><span>🥇 ${fmt(res.medals[2])}</span><span>🥈 ${fmt(res.medals[1])}</span><span>🥉 ${fmt(res.medals[0])}</span></div>`;
      if (res.lines.length) h += '<div class="lines">' + res.lines.map((l) => `<div><span>${l[0]}</span><b>+${money(l[1])}</b></div>`).join('') + '</div>';
      h += `<div class="row2"><button class="btn primary" data-a="ttgo" data-v="${i}">🔁 Thử lại</button><button class="btn" data-a="go" data-v="tt">📋 Danh sách</button></div>
        <button class="btn" data-a="go" data-v="menu">🏠 Menu</button>`;
    }
    return h + '</div>';
  };

  /* ---------------------------------------------------------------------
   * HÀNH ĐỘNG KHI BẤM NÚT
   * ------------------------------------------------------------------- */
  const actions = {
    go(v) {
      const [name, arg] = v.split(':');
      if (DX.Game.race && name !== 'pause') DX.Game.quit();
      if (name === 'garage') UI.garageI = D().car;
      UI.show(name, arg);
    },
    gogarage() { if (DX.Game.race) DX.Game.quit(); UI.garageI = D().car; UI.garageBack = 'prerace:' + (UI.lastPrerace || 0); UI.show('garage'); },
    prerace(v) { if (DX.Game.race) DX.Game.quit(); UI.show('prerace', v); },
    race(v) { DX.Game.start(+v, 'race'); },
    ttgo(v) { DX.Game.start(+v, 'tt'); },
    ttcup(v) { UI.ttCup = +v; UI.show('tt'); },
    gcar(v) { UI.garageI = (UI.garageI + +v + 8) % 8; UI.show('garage'); },
    select(v) { D().car = +v; S().write(); DX.Audio.sfx('click'); UI.show('garage'); },
    buy(v) {
      const c = DX.CARS[+v];
      if (D().money < c.price || S().owned(+v)) return;
      D().money -= c.price;
      D().cars[+v] = { up: { dc: 0, hs: 0, lop: 0, nitro: 0, than: 0 }, paint: c.color };
      D().car = +v;
      S().write(); DX.Audio.sfx('buy');
      UI.toast('Đã mua ' + c.name + '!');
      UI.show('garage');
    },
    upgrade(v) {
      const gi = UI.garageI, k = +v, P = DX.PARTS[k];
      const up = D().cars[gi].up;
      if (up[P.id] >= CB.UP_MAX) return;
      const cost = DX.upgradeCost(gi, k, up[P.id]);
      if (D().money < cost) return;
      D().money -= cost; up[P.id]++;
      S().write(); DX.Audio.sfx('buy');
      UI.show('garage');
    },
    paint(v) { D().cars[UI.garageI].paint = v; S().write(); UI.show('garage'); },
    set(v) {
      const i = v.indexOf(':');
      const key = v.slice(0, i), val = JSON.parse(v.slice(i + 1));
      D().settings[key] = val;
      if (key === 'sound') DX.Audio.setOn(val);
      S().write();
      DX.Game.refreshControls();
      UI.show('settings');
    },
    reset() {
      UI.confirm('Xoá toàn bộ tiền, xe và sao đã đạt? Không thể hoàn tác.', () => { S().reset(); UI.toast('Đã xoá tiến trình'); UI.show('menu'); });
    },
    resume() { DX.Game.pause(false); },
    restart() { const r = DX.Game.raceInfo; DX.Game.start(r.stage, r.mode); },
    psettings() { UI.settingsBack = 'pause'; UI.show('settings'); },
    quit() {
      const r = DX.Game.raceInfo;
      DX.Game.quit();
      if (r.mode === 'tt') UI.show('tt'); else UI.show('prerace', r.stage);
    },
  };

  root.addEventListener('click', (e) => {
    const b = e.target.closest('[data-a]');
    if (!b || b.disabled) return;
    DX.Audio.unlock();
    const f = actions[b.dataset.a];
    if (f) f(b.dataset.v);
  });

  /* ---------------------------------------------------------------------
   * HIỂN THỊ
   * ------------------------------------------------------------------- */
  UI.show = function (name, arg) {
    // quay lại từ Cài đặt khi đang tạm dừng
    if (name === 'pause' && !DX.Game.race) name = 'menu';
    if (UI.cur === 'settings' && name !== 'settings') UI.settingsBack = null;
    if (UI.cur === 'garage' && name !== 'garage') UI.garageBack = null;
    if (name === 'prerace' && arg == null) arg = UI.lastPrerace || 0;
    UI.cur = name; UI.arg = arg;
    root.innerHTML = `<div class="scr scr-${name}">${screens[name](arg)}</div>`;
    root.classList.remove('hidden');
    root.classList.toggle('dim', name === 'pause' || name === 'result');
    paintCanvases();
    const sc = root.querySelector('.scr');
    if (sc) sc.scrollTop = 0;
  };
  UI.hide = function () { root.classList.add('hidden'); root.innerHTML = ''; UI.cur = null; };

  // Vẽ ảnh xem trước đường đua và xe vào các canvas trong menu
  function paintCanvases() {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    root.querySelectorAll('canvas[data-track]').forEach((c) => {
      const i = +c.dataset.track;
      const T = DX.buildTrack(i);
      const th = DX.THEMES[T.theme];
      const w = c.width, h = c.height;
      c.style.aspectRatio = w + '/' + h;
      c.width = w * dpr; c.height = h * dpr;
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.fillStyle = th.bg; g.fillRect(0, 0, w, h);
      DX.Render.drawTrackShape(g, T, 4, 4, w - 8, h - 8, { lw: c.dataset.big ? 5 : 3, col: th.road === '#3c3f46' ? '#c8c8d8' : '#fff', edge: th.road });
    });
    root.querySelectorAll('canvas[data-car]').forEach((c) => {
      const i = +c.dataset.car;
      const w = c.width, h = c.height;
      c.style.aspectRatio = w + '/' + h;
      c.width = w * dpr; c.height = h * dpr;
      const g = c.getContext('2d');
      g.scale(dpr, dpr);
      g.translate(w / 2, h / 2);
      g.scale(4.2, 4.2);
      g.rotate(-0.35);
      DX.Render.drawCar(g, DX.CARS[i].shape, S().owned(i) ? S().paint(i) : DX.CARS[i].color, { steer: 0.4 });
    });
  }

  UI.toast = function (msg) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.textContent = msg;
    document.getElementById('toasts').appendChild(t);
    setTimeout(() => t.remove(), 2200);
  };

  UI.confirm = function (msg, yes) {
    const m = document.getElementById('modal');
    m.innerHTML = `<div class="box"><p>${esc(msg)}</p><div class="row2"><button class="btn danger" id="m-yes">Đồng ý</button><button class="btn" id="m-no">Huỷ</button></div></div>`;
    m.classList.remove('hidden');
    m.querySelector('#m-yes').onclick = () => { m.classList.add('hidden'); yes(); };
    m.querySelector('#m-no').onclick = () => m.classList.add('hidden');
  };
})(typeof window !== 'undefined' ? window : globalThis);
