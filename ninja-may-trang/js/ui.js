// =====================================================================
//  NINJA MÂY TRẮNG — GIAO DIỆN (màn hình chính, bản đồ, cửa hàng, bảng)
//  Viết bằng DOM để chữ rõ nét và dễ bấm trên điện thoại.
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const $ = (s) => document.querySelector(s);
  const S = () => NJ.Save;
  const ui = () => $('#ui'), modal = () => $('#modal');
  let actions = {};

  const U = (NJ.UI = { screen: '' });

  function fmtTime(t) { const m = Math.floor(t / 60), s = Math.floor(t % 60); return m + ':' + (s < 10 ? '0' : '') + s; }
  U.fmtTime = fmtTime;
  const xuIcon = '<span class="xu-i"></span>';

  // Gắn xử lý bấm cho mọi phần tử có data-act
  function bind(root) {
    root.onclick = (e) => {
      const b = e.target.closest('[data-act]');
      if (!b || b.disabled) return;
      NJ.Audio.unlock(); NJ.Audio.play('click');
      const [act, arg] = b.dataset.act.split(':');
      if (actions[act]) actions[act](arg, b);
    };
  }
  U.init = function (acts) {
    actions = acts;
    bind(ui()); bind(modal());
  };
  U.hide = function () { ui().classList.add('hidden'); ui().innerHTML = ''; U.screen = ''; };
  U.closeModal = function () { modal().classList.add('hidden'); modal().innerHTML = ''; };
  function show(html, name) { ui().innerHTML = html; ui().classList.remove('hidden'); U.screen = name; ui().scrollTop = 0; }
  function showModal(html) { modal().innerHTML = '<div class="box">' + html + '</div>'; modal().classList.remove('hidden'); }
  U.modalOpen = () => !modal().classList.contains('hidden');

  U.toast = function (text) {
    const t = document.createElement('div');
    t.className = 'toast'; t.textContent = text;
    $('#toasts').appendChild(t);
    setTimeout(() => t.classList.add('out'), 1800);
    setTimeout(() => t.remove(), 2300);
  };

  // ---------------------------------------------------------------
  //  MÀN HÌNH TIÊU ĐỀ
  // ---------------------------------------------------------------
  U.title = function () {
    const d = S().d;
    const started = Object.keys(d.man).length > 0;
    show(`
      <div class="title">
        <canvas id="title-ninja" width="160" height="160"></canvas>
        <h1>Ninja Mây Trắng</h1>
        <p class="sub">Chạy, nhảy, ném phi tiêu qua 5 vùng đất.<br>Hạ 5 trùm và tìm hết 135 cuộn bí kíp!</p>
        <button class="big" data-act="map">${started ? '▶ Chơi tiếp' : '▶ Bắt đầu'}</button>
        <div class="row">
          <button data-act="settings">⚙️ Cài đặt</button>
          <button data-act="help">❓ Cách chơi</button>
        </div>
        <p class="hint">${d.tongXu ? '📜 ' + S().tongCuon() + '/135 · 🪙 ' + d.xu : ''}</p>
      </div>`, 'title');
    animTitle();
  };
  function animTitle() {
    const cv = $('#title-ninja');
    if (!cv) return;
    const c = cv.getContext('2d');
    const cos = NJ.TRANG_PHUC.find((x) => x.id === S().d.trangPhuc) || NJ.TRANG_PHUC[0];
    const t = performance.now() / 1000;
    c.clearRect(0, 0, 160, 160);
    NJ.ve.ell(c, 80, 140, 40, 8, 'rgba(0,0,0,0.15)');
    NJ.Render.drawNinjaIcon(c, 80, 138 - Math.abs(Math.sin(t * 3)) * 14, 4, cos, t);
    requestAnimationFrame(animTitle);
  }

  U.help = function () {
    const pc = NJ.Input.mode === 'pc';
    showModal(`
      <h2>❓ Cách chơi</h2>
      <table class="keys">
        <tr><td>${pc ? '← →  hoặc  A D' : '◀ ▶'}</td><td>Chạy</td></tr>
        <tr><td>${pc ? 'Z / Phím cách / ↑' : 'Nút ⤒'}</td><td>Nhảy (bấm thêm lần nữa trên không để nhảy 2 lần)</td></tr>
        <tr><td>${pc ? 'X' : 'Nút ✦'}</td><td>Ném phi tiêu (giữ để ném liên tục)</td></tr>
        <tr><td>${pc ? 'C' : 'Nút 💨'}</td><td>Lướt (sau khi hạ trùm 1)</td></tr>
        <tr><td>${pc ? 'V' : 'Nút 👤'}</td><td>Hoá Bóng (sau khi hạ trùm 4)</td></tr>
        <tr><td>${pc ? 'Esc / P' : 'Nút ⏸'}</td><td>Tạm dừng</td></tr>
      </table>
      <p>🏮 Chạm đèn lồng để lưu chỗ hồi sinh. 🍙 Cơm nắm hồi 1 tim.</p>
      <p>📜 Mỗi màn có 3 cuộn bí kíp. Có cuộn cần kỹ năng mới mở được, hãy quay lại sau nhé!</p>
      <p>⭐ Gom ${NJ.CB.CUON_MO_BI_MAT} cuộn trong một vùng đất để mở màn bí mật.</p>
      <button class="big" data-act="closeModal">Đã hiểu!</button>`);
  };

  // ---------------------------------------------------------------
  //  BẢN ĐỒ CHỌN MÀN
  // ---------------------------------------------------------------
  U.map = function (w) {
    const d = S().d;
    if (w == null) w = d.tgCuoi || 0;
    if (!S().moTG(w)) w = 0;
    d.tgCuoi = w;
    const sk = S().kyNang();
    const tabs = NJ.THE_GIOI.map((th, k) => {
      const open = S().moTG(k);
      return `<button class="tab ${k === w ? 'on' : ''}" data-act="${open ? 'map:' + k : 'lockedWorld:' + k}" style="--c:${th.co}">
        <span class="ti">${open ? th.icon : '🔒'}</span><span class="tn">${th.ten}</span><span class="tc">📜 ${S().cuonTG(k)}/27</span></button>`;
    }).join('');
    let lv = '';
    for (let i = 0; i <= 8; i++) {
      const id = w + '-' + i, m = d.man[id], open = S().moMan(w, i);
      const boss = i === 7, bonus = i === 8;
      const req = NJ.yeuCauCuon(w, i);
      const cuon = [0, 1, 2].map((s) => {
        const got = m && m.cuon[s];
        const need = req[s] && !sk[req[s]];
        const icon = NJ.KY_NANG.find((k) => k.id === req[s]);
        return `<span class="sc ${got ? 'got' : ''}">${got ? '📜' : need ? icon.icon : '·'}</span>`;
      }).join('');
      const label = bonus ? '⭐' : (w + 1) + '-' + (i + 1);
      const sub = bonus ? (open ? 'Bí mật' : `Cần ${NJ.CB.CUON_MO_BI_MAT} 📜`) : boss ? 'Trùm' : '';
      lv += `<button class="lv ${open ? '' : 'locked'} ${m && m.xong ? 'done' : ''} ${boss ? 'boss' : ''} ${bonus ? 'bonus' : ''}" data-act="${open ? 'play:' + id : 'lockedLevel:' + id}">
        <span class="ln">${open ? label : '🔒'}</span>
        ${sub ? `<span class="ls">${boss && open ? '👹 ' : ''}${sub}</span>` : ''}
        <span class="lc">${cuon}</span>
        <span class="lb">${m && m.xong ? '✔' : ''}${m && m.toc ? ' ⚡' : ''}</span>
      </button>`;
    }
    const th = NJ.THE_GIOI[w];
    const skillOwned = NJ.KY_NANG.filter((k) => sk[k.id]).map((k) => k.icon).join(' ') || 'chưa có';
    show(`
      <div class="map">
        <div class="bar">
          <button class="sq" data-act="title">←</button>
          <h2>${th.icon} ${th.ten}</h2>
          <span class="pill">${xuIcon} ${d.xu}</span>
        </div>
        <div class="tabs">${tabs}</div>
        <div class="levels">${lv}</div>
        <p class="tip">Kỹ năng: ${skillOwned} · Biểu tượng trong ô màn = cuộn cần kỹ năng đó</p>
        <div class="bar bottom">
          <button data-act="shop">🏪 Cửa hàng</button>
          <button data-act="skills">🥋 Kỹ năng</button>
          <button data-act="settings">⚙️</button>
        </div>
      </div>`, 'map');
  };

  // ---------------------------------------------------------------
  //  CỬA HÀNG
  // ---------------------------------------------------------------
  U.shop = function (tab) {
    tab = tab || 'up';
    const d = S().d;
    let body = '';
    if (tab === 'up') {
      body = NJ.NANG_CAP.map((u) => {
        const lvl = d.nangCap[u.id] || 0, max = u.gia.length;
        const price = u.gia[lvl];
        const dots = Array.from({ length: max }, (_, k) => `<i class="${k < lvl ? 'on' : ''}"></i>`).join('');
        const btn = lvl >= max ? `<button disabled>Tối đa</button>`
          : `<button data-act="buy:${u.id}" ${d.xu < price ? 'disabled' : ''}>${xuIcon} ${price}</button>`;
        return `<div class="card"><span class="ci">${u.icon}</span><div class="cb"><b>${u.ten}</b><span>${u.moTa}</span><span class="dots">${dots}</span></div>${btn}</div>`;
      }).join('');
    } else {
      const tc = S().tongCuon();
      body = '<div class="cos">' + NJ.TRANG_PHUC.map((c) => {
        const own = d.coTP.includes(c.id), on = d.trangPhuc === c.id;
        let btn;
        if (on) btn = '<button disabled>Đang mặc</button>';
        else if (own) btn = `<button data-act="wear:${c.id}">Mặc</button>`;
        else if (c.cuon) btn = tc >= c.cuon ? `<button data-act="unlock:${c.id}">Nhận</button>` : `<button disabled>Cần ${c.cuon} 📜</button>`;
        else btn = `<button data-act="buyCos:${c.id}" ${d.xu < c.gia ? 'disabled' : ''}>${xuIcon} ${c.gia}</button>`;
        return `<div class="cc ${on ? 'on' : ''}"><canvas data-cos="${c.id}" width="96" height="96"></canvas><b>${c.ten}</b>${btn}</div>`;
      }).join('') + '</div>';
    }
    show(`
      <div class="shop">
        <div class="bar">
          <button class="sq" data-act="map">←</button>
          <h2>🏪 Cửa hàng</h2>
          <span class="pill">${xuIcon} ${d.xu}</span>
        </div>
        <div class="tabs2">
          <button class="${tab === 'up' ? 'on' : ''}" data-act="shop:up">Nâng cấp</button>
          <button class="${tab === 'cos' ? 'on' : ''}" data-act="shop:cos">Trang phục</button>
        </div>
        ${body}
        <p class="tip">Xu nhặt được trong màn vẫn được giữ kể cả khi thoát giữa chừng.</p>
      </div>`, 'shop');
    document.querySelectorAll('canvas[data-cos]').forEach((cv) => {
      const cos = NJ.TRANG_PHUC.find((x) => x.id === cv.dataset.cos);
      const c = cv.getContext('2d');
      NJ.Render.drawNinjaIcon(c, 48, 88, 2.6, cos, 1.3);
    });
  };

  // ---------------------------------------------------------------
  //  KỸ NĂNG
  // ---------------------------------------------------------------
  U.skills = function () {
    const sk = S().kyNang();
    const pc = NJ.Input.mode === 'pc';
    const keys = { dash: pc ? 'Phím C' : 'Nút 💨', wall: pc ? 'Chạm tường + Z' : 'Chạm tường + ⤒', bounce: pc ? 'Phím X' : 'Nút ✦', shadow: pc ? 'Phím V' : 'Nút 👤' };
    const body = NJ.KY_NANG.map((k, i) => `
      <div class="card ${sk[k.id] ? '' : 'locked'}">
        <span class="ci">${sk[k.id] ? k.icon : '🔒'}</span>
        <div class="cb"><b>${k.ten}</b><span>${sk[k.id] ? k.moTa : 'Hạ ' + NJ.TRUM[NJ.THE_GIOI[i].trum].ten + ' (' + NJ.THE_GIOI[i].ten + ') để mở.'}</span>
        ${sk[k.id] ? `<span class="key">${keys[k.id]}</span>` : ''}</div>
      </div>`).join('');
    show(`
      <div class="shop">
        <div class="bar"><button class="sq" data-act="map">←</button><h2>🥋 Kỹ năng</h2><span></span></div>
        ${body}
        <p class="tip">Có kỹ năng mới thì quay lại các màn cũ: nhiều cuộn bí kíp đang chờ bạn!</p>
      </div>`, 'skills');
  };

  // ---------------------------------------------------------------
  //  CÀI ĐẶT
  // ---------------------------------------------------------------
  U.settings = function (confirmReset) {
    const d = S().d;
    showModal(`
      <h2>⚙️ Cài đặt</h2>
      <div class="opt"><span>Âm thanh</span><button data-act="toggle:am">${d.am ? 'Bật' : 'Tắt'}</button></div>
      <div class="opt"><span>Nhạc nền</span><button data-act="toggle:nhac">${d.nhac ? 'Bật' : 'Tắt'}</button></div>
      <div class="opt"><span>Nút cảm ứng</span><button data-act="toggle:nut">${{ auto: 'Tự động', on: 'Luôn hiện', off: 'Ẩn' }[d.nut]}</button></div>
      <div class="opt"><span>Xoá toàn bộ tiến trình</span>${confirmReset
        ? '<button class="danger" data-act="reset:yes">Chắc chắn xoá</button>'
        : '<button data-act="reset">Xoá…</button>'}</div>
      <p class="tip">Đã chơi ${fmtTime(d.tgChoi)} · ${d.chet} lần ngã</p>
      <button class="big" data-act="closeModal">Xong</button>`);
  };

  // ---------------------------------------------------------------
  //  TẠM DỪNG
  // ---------------------------------------------------------------
  U.pause = function (g) {
    const d = S().d;
    showModal(`
      <h2>⏸ Tạm dừng</h2>
      <p>Màn ${g.lv.ten} · ⏱ ${fmtTime(g.time)} · 🪙 ${g.coinsGot} · 📜 ${g.scrolls.filter(Boolean).length}/3</p>
      <button class="big" data-act="resume">▶ Chơi tiếp</button>
      <div class="row">
        <button data-act="restart">↻ Chơi lại</button>
        <button data-act="quit">🗺️ Bản đồ</button>
      </div>
      <div class="row">
        <button data-act="toggle:am">🔊 ${d.am ? 'Bật' : 'Tắt'}</button>
        <button data-act="toggle:nhac">🎵 ${d.nhac ? 'Bật' : 'Tắt'}</button>
        <button data-act="help">❓</button>
      </div>`);
  };

  // ---------------------------------------------------------------
  //  KẾT QUẢ MÀN
  // ---------------------------------------------------------------
  U.result = function (r) {
    const sc = [0, 1, 2].map((s) => `<span class="big-sc ${r.cuon[s] ? 'got' : ''} ${r.moi[s] ? 'new' : ''}">${r.cuon[s] ? '📜' : '·'}</span>`).join('');
    const lines = [];
    lines.push(`<div class="rl"><span>⏱ Thời gian</span><b>${fmtTime(r.tg)}</b></div>`);
    lines.push(`<div class="rl"><span>⚡ Huy hiệu tốc độ (dưới ${fmtTime(r.par)})</span><b>${r.toc ? '✔' + (r.tocMoi ? ' +' + NJ.CB.XU_TOC_DO + '🪙' : '') : '—'}</b></div>`);
    lines.push(`<div class="rl"><span>🪙 Xu nhặt được</span><b>${r.xu}</b></div>`);
    if (r.thuong) lines.push(`<div class="rl"><span>🎁 Thưởng qua màn lần đầu</span><b>+${r.thuong}</b></div>`);
    if (r.chet) lines.push(`<div class="rl"><span>💫 Số lần ngã</span><b>${r.chet}</b></div>`);
    showModal(`
      <h2>${r.boss ? '🏆 Hạ trùm rồi!' : '🎉 Qua màn!'}</h2>
      <p class="lvname">${r.ten}</p>
      <div class="scs">${sc}</div>
      ${lines.join('')}
      ${r.khoa ? `<p class="tip">Còn cuộn cần kỹ năng ${r.khoa} — quay lại sau nhé!</p>` : ''}
      <div class="row">
        ${r.next ? `<button class="big" data-act="next">▶ Màn tiếp</button>` : ''}
      </div>
      <div class="row">
        <button data-act="restart">↻ Chơi lại</button>
        <button data-act="quit">🗺️ Bản đồ</button>
      </div>`);
  };

  U.newSkill = function (k) {
    const pc = NJ.Input.mode === 'pc';
    const how = { dash: pc ? 'Bấm C' : 'Bấm nút 💨', wall: pc ? 'Chạm tường khi đang rơi rồi bấm Z' : 'Chạm tường khi đang rơi rồi bấm ⤒', bounce: pc ? 'Ném bằng phím X như cũ' : 'Ném bằng nút ✦ như cũ', shadow: pc ? 'Bấm V' : 'Bấm nút 👤' }[k.id];
    showModal(`
      <div class="newsk">${k.icon}</div>
      <h2>Kỹ năng mới: ${k.ten}!</h2>
      <p>${k.moTa}</p>
      <p class="key">${how}</p>
      <p class="tip">Vùng đất mới đã mở. Các màn cũ còn cuộn bí kíp cần kỹ năng này!</p>
      <button class="big" data-act="closeSkill">Tuyệt vời!</button>`);
  };

  U.ending = function () {
    const d = S().d;
    showModal(`
      <div class="newsk">🏆</div>
      <h2>Bạn đã cứu vùng đất Mây Trắng!</h2>
      <p>Ninja Bóng Đêm đã bị đánh bại. Cảm ơn bạn đã chơi!</p>
      <p>📜 ${S().tongCuon()}/135 cuộn bí kíp · 🪙 ${d.xu} xu · ⏱ ${fmtTime(d.tgChoi)}</p>
      <p class="tip">Hãy tìm hết cuộn bí kíp, mở 5 màn bí mật và lấy huy hiệu ⚡ ở mọi màn!</p>
      <button class="big" data-act="closeSkill">Về bản đồ</button>`);
  };

  U.info = function (html) {
    showModal(html + '<button class="big" data-act="closeModal">OK</button>');
  };
})();
