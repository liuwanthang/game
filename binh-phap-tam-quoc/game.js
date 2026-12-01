/* =====================================================================
 * BINH PHÁP TAM QUỐC — game.js (luồng chính & giao diện)
 *
 * Cấu trúc thư mục:
 *   index.html, style.css, game.js (file này)
 *   js/data.js     — KHỐI HẰNG SỐ CÂN BẰNG (BP.CB), tướng, binh chủng, mưu kế, vật phẩm
 *   js/battles.js  — 30 trận + 6 thử thách (bản đồ ký tự)
 *   js/engine.js   — logic trận đánh & AI (chạy được bằng Node)
 *   js/render.js   — vẽ Canvas
 *
 * File này gồm: 1. Lưu trữ  2. Tiện ích  3. Màn hình tiêu đề  4. Chiến dịch
 *   5. Doanh trại  6. Cửa hàng  7. Chuẩn bị trận  8. Trận đánh (điều khiển,
 *   hoạt ảnh, lượt địch, auto)  9. Kết quả  10. Khởi động
 * ===================================================================== */
(function () {
  'use strict';
  const CB = BP.CB, E = BP.Engine, Rd = BP.Render;
  const $ = (q, el) => (el || document).querySelector(q);
  const $$ = (q, el) => Array.from((el || document).querySelectorAll(q));

  /* ===================================================================
   * 1. LƯU TRỮ (localStorage, tiền tố "bptq_")
   * ================================================================= */
  const KEY = 'bptq_save';
  const BKEY = 'bptq_battle';
  let SV = null; // dữ liệu lưu hiện tại

  function store(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* bỏ qua khi không có bộ nhớ */ } }
  function fetchStore(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }

  function newSave() {
    const sv = { v: 1, gold: CB.GOLD_START, gens: {}, inv: { dau: 4, giaido: 1 }, bag: {}, stars: {}, cleared: {}, opt: { speed: 1, autoEnd: true }, created: Date.now() };
    joinGenerals(sv, 1);
    return sv;
  }
  function loadSave() {
    const raw = fetchStore(KEY);
    if (!raw) return null;
    try {
      const sv = JSON.parse(raw);
      sv.opt = Object.assign({ speed: 1, autoEnd: true }, sv.opt || {});
      return sv;
    } catch (e) { return null; }
  }
  function persist() { if (SV) store(KEY, JSON.stringify(SV)); }

  // Thêm các tướng có join <= idx; trả về danh sách tên tướng mới
  function joinGenerals(sv, idx) {
    const lvs = Object.values(sv.gens).map((r) => r.lv);
    const avg = lvs.length ? Math.round(lvs.reduce((a, c) => a + c, 0) / lvs.length) : 1;
    const added = [];
    for (const gid of BP.GENERAL_ORDER) {
      const g = BP.GENERALS[gid];
      if (g.join > idx || sv.gens[gid]) continue;
      const rec = { lv: Math.max(1, lvs.length ? avg - 1 : 1), exp: 0, eq: {} };
      for (const it of g.start || []) rec.eq[BP.ITEMS[it].type] = it;
      sv.gens[gid] = rec;
      added.push(g.name);
    }
    return added;
  }
  function nextStoryIdx(sv) {
    for (const b of BP.STORY_BATTLES) if (!sv.cleared[b.id]) return b.idx;
    return 31;
  }
  function shopTier(sv) {
    const idx = Math.min(30, nextStoryIdx(sv));
    const ch = BP.STORY_BATTLES[idx - 1].ch;
    return ch >= 4 ? 4 : ch;
  }
  function isUnlocked(sv, b) {
    if (b.challenge) return !!sv.cleared[b.unlock];
    return b.idx === 1 || !!sv.cleared[BP.STORY_BATTLES[b.idx - 2].id];
  }

  /* ===================================================================
   * 2. TIỆN ÍCH GIAO DIỆN
   * ================================================================= */
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    for (const k in attrs || {}) {
      const v = attrs[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : document.createTextNode(String(c)));
    return el;
  }
  function show(id) {
    $$('.scr').forEach((s) => s.classList.toggle('on', s.id === id));
    if (id !== 'scr-battle') stopLoop();
  }
  function toast(msg, cls) {
    const t = h('div', { class: 'toast ' + (cls || '') }, msg);
    $('#toasts').append(t);
    const life = cls && cls.includes('long') ? 6500 : 2600;
    setTimeout(() => t.classList.add('out'), life);
    setTimeout(() => t.remove(), life + 500);
  }
  // Hộp thoại chung; buttons: [{label, cls, fn}] — fn trả về false để giữ hộp
  function modal(title, body, buttons, opt) {
    const m = $('#modal');
    const box = $('.box', m);
    box.className = 'box ' + ((opt && opt.cls) || '');
    box.innerHTML = '';
    if (title) box.append(h('h3', null, title));
    if (body) box.append(typeof body === 'string' ? h('div', { class: 'mbody', html: body }) : body);
    const row = h('div', { class: 'mbtns' });
    for (const b of buttons || [{ label: 'Đóng' }]) {
      row.append(h('button', { class: 'btn ' + (b.cls || ''), onclick: () => { if (!b.fn || b.fn() !== false) closeModal(); } }, b.label));
    }
    box.append(row);
    m.dataset.lock = opt && opt.lock ? '1' : '';
    m.classList.remove('hidden');
  }
  function closeModal() { $('#modal').classList.add('hidden'); }
  function portrait(u, size) {
    const c = h('canvas', { class: 'por', width: size || 48, height: size || 48 });
    c.style.width = (size || 48) + 'px';
    c.style.height = (size || 48) + 'px';
    requestAnimationFrame(() => Rd.portrait(c, u));
    return c;
  }
  function stars(arr) {
    return h('span', { class: 'stars' }, ...[0, 1, 2].map((i) => h('i', { class: arr && arr[i] ? 'on' : '' }, '★')));
  }
  function genUnitLike(gid) {
    const g = BP.GENERALS[gid];
    return { gid, side: 'me', cls: g.cls, look: g.look, lord: g.lord, name: g.name, fac: 'me' };
  }
  function itemStatText(it) {
    if (!it.s) return it.desc || '';
    const N = { atk: 'Công', def: 'Thủ', int: 'Trí', agi: 'Nhanh', hp: 'Binh', mp: 'Mưu', mov: 'Di chuyển', crit: 'Chí mạng' };
    return Object.entries(it.s).map(([k, v]) => N[k] + (v > 0 ? ' +' : ' ') + v).join(', ');
  }
  const WPN_NAMES = { sword: 'Kiếm', spear: 'Thương', bow: 'Cung', fan: 'Quạt', blade: 'Đao' };

  /* ===================================================================
   * 3. MÀN HÌNH TIÊU ĐỀ
   * ================================================================= */
  function renderTitle() {
    const has = !!loadSave();
    const el = $('#scr-title');
    el.innerHTML = '';
    const heroes = h('div', { class: 'heroes' }, portrait(genUnitLike('quanvu'), 96), portrait(genUnitLike('luubi'), 110), portrait(genUnitLike('truongphi'), 96));
    el.append(
      h('div', { class: 'title-wrap' },
        heroes,
        h('h1', null, 'Binh Pháp Tam Quốc'),
        h('p', { class: 'sub' }, 'Chiến thuật theo lượt · 30 trận · 12 tướng'),
        h('div', { class: 'menu' },
          has ? h('button', { class: 'btn big', onclick: () => { SV = loadSave(); renderCamp(); } }, 'Tiếp tục') : null,
          h('button', { class: 'btn big ' + (has ? 'ghost' : ''), onclick: () => {
            const go = () => { SV = newSave(); store(BKEY, null); persist(); playDialog(OPENING, () => renderCamp()); };
            if (has) modal('Chơi lại từ đầu?', 'Tiến trình hiện tại sẽ bị xoá.', [{ label: 'Huỷ', cls: 'ghost' }, { label: 'Chơi mới', cls: 'red', fn: go }]);
            else go();
          } }, 'Trò chơi mới'),
          h('button', { class: 'btn ghost', onclick: showHelp }, 'Hướng dẫn'),
        ),
        h('p', { class: 'foot' }, 'Tiến trình tự lưu trên trình duyệt này.'),
      ),
    );
    show('scr-title');
  }
  const OPENING = [
    ['', 'Cuối đời Đông Hán, triều chính thối nát, giặc Khăn Vàng nổi lên khắp nơi.'],
    ['Lưu Bị', 'Ta là Lưu Huyền Đức, dòng dõi nhà Hán. Nguyện cùng hai em kết nghĩa vườn đào, cứu nước giúp dân.'],
    ['Quan Vũ', 'Không cầu sinh cùng ngày, chỉ mong chết cùng ngày!'],
    ['Trương Phi', 'Đại ca, nhị ca! Ta đi đánh giặc thôi!'],
  ];
  function showHelp() {
    modal('Hướng dẫn', `
      <p><b>Mục tiêu:</b> đánh qua 30 trận (5 chương), thu phục 12 tướng. Mỗi trận có mục tiêu riêng ghi ở thanh trên cùng.</p>
      <p><b>Điều khiển:</b> chạm/click tướng → ô <span class="c-blue">xanh</span> là nơi đi được, ô <span class="c-red">đỏ</span> là tầm đánh. Chạm ô để đi, rồi chọn <i>Tấn công</i>, <i>Mưu kế</i>, <i>Vật phẩm</i> hoặc <i>Chờ</i>. Chạm lại mục tiêu (hoặc nút xác nhận) để ra đòn. <i>Huỷ</i> trả tướng về chỗ cũ khi chưa hành động.</p>
      <p><b>Bàn phím:</b> phím mũi tên di chuyển con trỏ · Enter chọn · Esc huỷ · E kết thúc lượt · A auto · D vùng nguy hiểm.</p>
      <p><b>Khắc chế:</b> Thương binh > Kỵ binh > Bộ binh, Cung, Mưu sĩ · Bộ binh > Thương binh · Võ sĩ > Cung, Mưu sĩ, Bộ binh · Cung > Võ sĩ. Khắc chế gây thêm 35% sát thương.</p>
      <p><b>Địa hình:</b> Rừng +20% thủ, Đồi +25% thủ (cung trên đồi bắn xa hơn), Thành +30% thủ & hồi binh, Làng hồi binh. Hoả kế mạnh ở rừng và trên thuyền.</p>
      <p><b>Auto lượt:</b> máy tự điều khiển các tướng chưa hành động rồi kết thúc lượt.</p>
      <p><b>Sao:</b> ★ thắng · ★ không tướng nào rút lui · ★ thắng trong số lượt quy định. Sao mới cho thêm vàng.</p>
      <p><b>Lên cấp:</b> cấp ${CB.PROMOTE_LV} thăng chức (cung binh bắn xa hơn). Thua trận vẫn giữ kinh nghiệm; có thể đánh lại trận đã qua để luyện binh.</p>`,
    [{ label: 'Đã hiểu' }], { cls: 'wide' });
  }

  /* ===================================================================
   * 4. CHIẾN DỊCH
   * ================================================================= */
  function renderCamp() {
    const el = $('#scr-camp');
    el.innerHTML = '';
    const top = h('div', { class: 'topbar' },
      h('button', { class: 'btn ghost sm', onclick: renderTitle }, '‹'),
      h('div', { class: 'ttl' }, 'Chiến dịch'),
      h('div', { class: 'gold' }, '💰 ' + SV.gold),
    );
    const nav = h('div', { class: 'navrow' },
      h('button', { class: 'btn', onclick: () => renderArmy() }, '⚔️ Doanh trại'),
      h('button', { class: 'btn', onclick: () => renderShop() }, '🏪 Cửa hàng'),
      h('button', { class: 'btn ghost', onclick: showSettings }, '⚙️'),
      h('button', { class: 'btn ghost', onclick: showHelp }, '?'),
    );
    el.append(top, nav);
    const body = h('div', { class: 'scroll' });
    // trận đang dở
    const snap = fetchStore(BKEY);
    if (snap) {
      let info = null;
      try { info = JSON.parse(snap); } catch (e) { /* hỏng */ }
      const b = info && BP.BATTLE_BY_ID[info.bid];
      if (b) {
        body.append(h('div', { class: 'resume' },
          h('div', null, h('b', null, 'Trận đang dở: '), b.name, ' (lượt ' + info.turn + ')'),
          h('div', { class: 'row' },
            h('button', { class: 'btn', onclick: () => resumeBattle(snap) }, 'Đánh tiếp'),
            h('button', { class: 'btn ghost sm', onclick: () => modal('Bỏ trận đang dở?', 'Tính là rút quân, không mất kinh nghiệm đã có.', [{ label: 'Huỷ', cls: 'ghost' }, { label: 'Bỏ', cls: 'red', fn: () => { store(BKEY, null); renderCamp(); } }]) }, 'Bỏ'),
          ),
        ));
      }
    }
    const nextIdx = nextStoryIdx(SV);
    let curEl = null;
    for (const ch of BP.CHAPTERS) {
      const list = BP.STORY_BATTLES.filter((b) => b.ch === ch.n);
      const sec = h('div', { class: 'chap' }, h('h2', null, 'Chương ' + ch.n + ' · ' + ch.name));
      const grid = h('div', { class: 'bgrid' });
      for (const b of list) {
        const un = isUnlocked(SV, b);
        const card = h('button', { class: 'bcard' + (un ? '' : ' locked') + (SV.cleared[b.id] ? ' done' : '') + (b.idx === nextIdx ? ' cur' : ''), disabled: !un, onclick: () => openPrep(b) },
          h('div', { class: 'bn' }, 'Trận ' + b.idx),
          h('div', { class: 'bt' }, b.name),
          h('div', { class: 'bs' }, un ? stars(SV.stars[b.id]) : '🔒', h('span', { class: 'blv' }, 'Cấp địch ~' + b.lv)),
        );
        if (b.idx === nextIdx) curEl = card;
        grid.append(card);
      }
      sec.append(grid);
      body.append(sec);
    }
    // thử thách
    const sec = h('div', { class: 'chap ch-chal' }, h('h2', null, 'Thử thách'));
    const grid = h('div', { class: 'bgrid' });
    for (const b of BP.CHALLENGES) {
      const un = isUnlocked(SV, b);
      const req = BP.BATTLE_BY_ID[b.unlock];
      grid.append(h('button', { class: 'bcard chal' + (un ? '' : ' locked') + (SV.cleared[b.id] ? ' done' : ''), disabled: !un, onclick: () => openPrep(b) },
        h('div', { class: 'bn' }, un ? 'Thử thách' : 'Mở sau trận ' + req.idx),
        h('div', { class: 'bt' }, b.name),
        h('div', { class: 'bs' }, un ? stars(SV.stars[b.id]) : '🔒', h('span', { class: 'blv' }, 'Cấp địch ~' + b.lv)),
      ));
    }
    sec.append(grid);
    body.append(sec);
    if (nextIdx > 30) body.prepend(h('div', { class: 'resume win' }, '🏆 Bạn đã thống nhất Tây Xuyên & Hán Trung! Hãy thử các trận thử thách.'));
    el.append(body);
    show('scr-camp');
    if (curEl) setTimeout(() => curEl.scrollIntoView({ block: 'center', behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' }), 30);
  }

  function showSettings() {
    const sp = SV.opt.speed;
    const body = h('div', null,
      h('p', null, 'Tốc độ hoạt ảnh:'),
      h('div', { class: 'row' }, ...[1, 2, 3].map((v) => h('button', { class: 'btn sm ' + (sp === v ? '' : 'ghost'), onclick: () => { SV.opt.speed = v; persist(); closeModal(); showSettings(); } }, 'x' + v))),
      h('label', { class: 'chk' }, h('input', { type: 'checkbox', checked: SV.opt.autoEnd, onchange: (e) => { SV.opt.autoEnd = e.target.checked; persist(); } }), ' Tự kết thúc lượt khi mọi tướng đã hành động'),
      h('p', { class: 'muted' }, 'Thời gian đã chơi được lưu trong trình duyệt này.'),
      h('button', { class: 'btn red sm', onclick: () => modal('Xoá toàn bộ tiến trình?', 'Không thể hoàn tác.', [{ label: 'Huỷ', cls: 'ghost' }, { label: 'Xoá', cls: 'red', fn: () => { store(KEY, null); store(BKEY, null); SV = null; renderTitle(); } }]) }, 'Xoá tiến trình'),
    );
    modal('Cài đặt', body, [{ label: 'Đóng' }]);
  }

  /* ===================================================================
   * 5. DOANH TRẠI (xem tướng, thay trang bị)
   * ================================================================= */
  let armyBack = null;
  function renderArmy(back) {
    if (back !== undefined) armyBack = back;
    const el = $('#scr-army');
    el.innerHTML = '';
    el.append(h('div', { class: 'topbar' },
      h('button', { class: 'btn ghost sm', onclick: () => (armyBack ? armyBack() : renderCamp()) }, '‹'),
      h('div', { class: 'ttl' }, 'Doanh trại'),
      h('div', { class: 'gold' }, '💰 ' + SV.gold),
    ));
    const list = h('div', { class: 'scroll glist' });
    for (const gid of BP.GENERAL_ORDER) {
      const rec = SV.gens[gid];
      if (!rec) continue;
      const g = BP.GENERALS[gid];
      const st = E.generalStats(gid, rec);
      list.append(h('button', { class: 'gcard', onclick: () => showGeneral(gid) },
        portrait(genUnitLike(gid), 56),
        h('div', { class: 'gi' },
          h('div', { class: 'gn' }, g.name, h('span', { class: 'lv' }, ' Lv ' + rec.lv)),
          h('div', { class: 'gc' }, st.clsName + ' · ' + BP.PASSIVES[g.pas].name),
          h('div', { class: 'gs' }, `Binh ${st.hp} · Công ${st.atk} · Thủ ${st.def} · Trí ${st.int}`),
          h('div', { class: 'ge' }, ['w', 'a', 'x'].map((sl) => (rec.eq[sl] ? BP.ITEMS[rec.eq[sl]].name : '—')).join(' · ')),
        ),
      ));
    }
    const locked = BP.GENERAL_ORDER.filter((g) => !SV.gens[g]).length;
    if (locked) list.append(h('p', { class: 'muted center' }, 'Còn ' + locked + ' tướng sẽ gia nhập theo cốt truyện.'));
    el.append(list);
    show('scr-army');
  }

  function showGeneral(gid) {
    const g = BP.GENERALS[gid], rec = SV.gens[gid];
    const st = E.generalStats(gid, rec);
    const cls = BP.CLASSES[g.cls];
    const body = h('div', { class: 'gdetail' },
      h('div', { class: 'ghead' }, portrait(genUnitLike(gid), 72),
        h('div', null,
          h('div', { class: 'gn' }, g.name, g.lord ? ' 👑' : ''),
          h('div', null, st.clsName + ' · Lv ' + rec.lv + (rec.lv >= CB.LEVEL_CAP ? ' (tối đa)' : '')),
          h('div', { class: 'bar' }, h('i', { style: 'width:' + rec.exp + '%' })),
          h('div', { class: 'muted' }, 'Kinh nghiệm ' + rec.exp + '/100' + (rec.lv < CB.PROMOTE_LV ? ' · Thăng chức ở cấp ' + CB.PROMOTE_LV + ': ' + cls.pro : '')),
        ),
      ),
      h('table', { class: 'stats' },
        h('tr', null, h('td', null, 'Binh'), h('td', null, st.hp), h('td', null, 'Mưu lực'), h('td', null, st.mp)),
        h('tr', null, h('td', null, 'Công'), h('td', null, st.atk), h('td', null, 'Thủ'), h('td', null, st.def)),
        h('tr', null, h('td', null, 'Trí'), h('td', null, st.int), h('td', null, 'Nhanh'), h('td', null, st.agi)),
        h('tr', null, h('td', null, 'Di chuyển'), h('td', null, st.mov), h('td', null, 'Tầm'), h('td', null, st.rng.join('–'))),
      ),
      h('p', null, h('b', null, 'Đặc kỹ ' + BP.PASSIVES[g.pas].name + ': '), BP.PASSIVES[g.pas].desc),
      h('div', { class: 'eqs' }, ...['w', 'a', 'x'].map((sl) => {
        const it = rec.eq[sl] && BP.ITEMS[rec.eq[sl]];
        return h('button', { class: 'eqslot', onclick: () => pickEquip(gid, sl) },
          h('span', { class: 'sl' }, BP.SLOT_NAMES[sl] + (sl === 'w' ? ' (' + WPN_NAMES[cls.wpn] + ')' : '')),
          h('b', null, it ? it.name : '— trống —'),
          h('span', { class: 'muted' }, it ? itemStatText(it) : 'Chạm để trang bị'),
        );
      })),
      h('div', { class: 'tacs' }, h('b', null, 'Mưu kế'),
        ...(g.tac || []).map(([id, lv]) => {
          const t = BP.TACTICS[id];
          return h('div', { class: 'tac ' + (rec.lv >= lv ? '' : 'lock') }, h('span', null, t.name + ' (' + t.mp + ' MP)'), h('span', { class: 'muted' }, rec.lv >= lv ? t.desc : 'Học ở cấp ' + lv));
        }),
        (g.tac || []).length ? null : h('div', { class: 'muted' }, 'Không có'),
      ),
    );
    modal(null, body, [{ label: 'Đóng', fn: () => { renderArmy(); } }], { cls: 'wide' });
  }

  function pickEquip(gid, slot) {
    const g = BP.GENERALS[gid], rec = SV.gens[gid];
    const wpn = BP.CLASSES[g.cls].wpn;
    const opts = Object.entries(SV.bag).filter(([id, n]) => n > 0 && BP.ITEMS[id].type === slot && (slot !== 'w' || BP.ITEMS[id].wpn === wpn));
    const body = h('div', { class: 'ilist' });
    if (rec.eq[slot]) body.append(h('button', { class: 'irow', onclick: () => { unequip(gid, slot); closeModal(); showGeneral(gid); } }, h('b', null, 'Tháo ' + BP.ITEMS[rec.eq[slot]].name), h('span', { class: 'muted' }, 'Cất vào kho')));
    if (!opts.length) body.append(h('p', { class: 'muted' }, 'Kho không có món phù hợp. Mua thêm ở Cửa hàng.'));
    for (const [id, n] of opts) {
      const it = BP.ITEMS[id];
      body.append(h('button', { class: 'irow', onclick: () => { unequip(gid, slot); SV.bag[id]--; rec.eq[slot] = id; persist(); closeModal(); showGeneral(gid); } },
        h('b', null, it.name + (it.legend ? ' ✦' : '') + ' ×' + n), h('span', { class: 'muted' }, itemStatText(it))));
    }
    modal(BP.SLOT_NAMES[slot] + ' cho ' + g.name, body, [{ label: 'Quay lại', cls: 'ghost', fn: () => { showGeneral(gid); return false; } }]);
  }
  function unequip(gid, slot) {
    const rec = SV.gens[gid];
    if (!rec.eq[slot]) return;
    SV.bag[rec.eq[slot]] = (SV.bag[rec.eq[slot]] || 0) + 1;
    delete rec.eq[slot];
    persist();
  }

  /* ===================================================================
   * 6. CỬA HÀNG
   * ================================================================= */
  let shopTab = 'con';
  function renderShop(back) {
    if (back !== undefined) armyBack = back;
    const el = $('#scr-shop');
    el.innerHTML = '';
    const tier = shopTier(SV);
    el.append(h('div', { class: 'topbar' },
      h('button', { class: 'btn ghost sm', onclick: () => (armyBack ? armyBack() : renderCamp()) }, '‹'),
      h('div', { class: 'ttl' }, 'Cửa hàng'),
      h('div', { class: 'gold' }, '💰 ' + SV.gold),
    ));
    const tabs = h('div', { class: 'tabs' }, ...[['con', 'Vật phẩm'], ['w', 'Vũ khí'], ['ax', 'Giáp & phụ kiện'], ['sell', 'Bán']].map(([k, n]) =>
      h('button', { class: 'tab ' + (shopTab === k ? 'on' : ''), onclick: () => { shopTab = k; renderShop(); } }, n)));
    el.append(tabs);
    const list = h('div', { class: 'scroll ilist' });
    if (shopTab === 'sell') {
      const owned = Object.entries(SV.bag).filter(([, n]) => n > 0);
      if (!owned.length) list.append(h('p', { class: 'muted center' }, 'Kho trống. Trang bị đang mặc phải tháo ra mới bán được.'));
      for (const [id, n] of owned) {
        const it = BP.ITEMS[id];
        const price = Math.round((it.price || 800) * CB.SELL_RATE);
        list.append(h('div', { class: 'irow' },
          h('div', null, h('b', null, it.name + ' ×' + n), h('div', { class: 'muted' }, itemStatText(it))),
          h('button', { class: 'btn sm', onclick: () => { SV.bag[id]--; SV.gold += price; persist(); renderShop(); } }, 'Bán ' + price),
        ));
      }
    } else {
      const items = Object.entries(BP.ITEMS).filter(([, it]) => it.tier > 0 && it.tier <= tier && (shopTab === 'con' ? it.type === 'con' : shopTab === 'w' ? it.type === 'w' : it.type === 'a' || it.type === 'x'));
      for (const [id, it] of items) {
        const have = it.type === 'con' ? SV.inv[id] || 0 : (SV.bag[id] || 0) + Object.values(SV.gens).filter((r) => Object.values(r.eq).includes(id)).length;
        list.append(h('div', { class: 'irow' },
          h('div', null, h('b', null, it.name), it.wpn ? h('span', { class: 'tag' }, WPN_NAMES[it.wpn]) : null, h('div', { class: 'muted' }, itemStatText(it) + ' · Đang có: ' + have)),
          h('button', { class: 'btn sm', disabled: SV.gold < it.price, onclick: () => {
            if (SV.gold < it.price) return;
            SV.gold -= it.price;
            if (it.type === 'con') SV.inv[id] = (SV.inv[id] || 0) + 1;
            else SV.bag[id] = (SV.bag[id] || 0) + 1;
            persist();
            toast('Đã mua ' + it.name);
            renderShop();
          } }, it.price + ' 💰'),
        ));
      }
      if (tier < 4) list.append(h('p', { class: 'muted center' }, 'Hàng tốt hơn sẽ có khi sang chương mới.'));
    }
    el.append(list);
    show('scr-shop');
  }

  /* ===================================================================
   * 7. CHUẨN BỊ TRẬN: cốt truyện + chọn tướng
   * ================================================================= */
  function speakerLook(name, b) {
    const gid = BP.GENERAL_ORDER.find((k) => BP.GENERALS[k].name === name);
    if (gid) return genUnitLike(gid);
    const foes = [].concat(b && b.boss ? [b.boss] : [], (b && b.gens) || []);
    const f = foes.find((x) => x.name === name);
    if (f) return { side: 'foe', fac: b.fac, cls: f.cls, look: f.look, boss: b.boss === f, name };
    return null;
  }
  function playDialog(lines, done, b) {
    if (!lines || !lines.length) return done();
    let i = 0;
    const box = $('#dialog');
    const step = () => {
      if (i >= lines.length) { box.classList.add('hidden'); box.onclick = null; done(); return; }
      const [who, text] = lines[i++];
      box.innerHTML = '';
      const u = who && speakerLook(who, b);
      box.append(
        h('div', { class: 'dl-in' },
          u ? portrait(u, 64) : h('div', { class: 'por-blank' }, '📜'),
          h('div', { class: 'dl-t' }, who ? h('div', { class: 'who' }, who) : null, h('div', null, text)),
        ),
        h('div', { class: 'dl-hint' }, 'Chạm để tiếp ▸', h('button', { class: 'btn ghost sm', onclick: (e) => { e.stopPropagation(); i = lines.length; step(); } }, 'Bỏ qua')),
      );
    };
    box.classList.remove('hidden');
    box.onclick = step;
    step();
  }

  let prepSel = [];
  function openPrep(b) {
    if (!b.challenge) joinGenerals(SV, b.idx);
    persist();
    // chọn sẵn: tướng bắt buộc + Lưu Bị + cấp cao nhất
    const avail = BP.GENERAL_ORDER.filter((g) => SV.gens[g] && (!b.only || b.force.includes(g)));
    const forced = forcedFor(b);
    prepSel = forced.slice();
    const rest = avail.filter((g) => !prepSel.includes(g)).sort((a, c) => SV.gens[c].lv - SV.gens[a].lv);
    while (prepSel.length < b.deploy && rest.length) prepSel.push(rest.shift());
    renderPrep(b);
    const firstTime = !SV.cleared[b.id];
    if (firstTime || b.challenge) playDialog(b.intro, () => {}, b);
  }
  function forcedFor(b) {
    const f = (b.force || []).slice();
    if (!b.challenge && !f.includes('luubi')) f.unshift('luubi');
    return f.filter((g) => SV.gens[g]);
  }
  function renderPrep(b) {
    const el = $('#scr-prep');
    el.innerHTML = '';
    const forced = forcedFor(b);
    el.append(h('div', { class: 'topbar' },
      h('button', { class: 'btn ghost sm', onclick: renderCamp }, '‹'),
      h('div', { class: 'ttl' }, (b.challenge ? 'Thử thách · ' : 'Trận ' + b.idx + ' · ') + b.name),
      h('div', { class: 'gold' }, '💰 ' + SV.gold),
    ));
    const body = h('div', { class: 'scroll' });
    const lose = E.loseText({ units: forced.includes('luubi') ? [{ lord: true }] : [] }, b);
    body.append(h('div', { class: 'brief' },
      h('div', null, h('b', null, '🎯 Mục tiêu: '), E.objectiveText(b)),
      h('div', null, h('b', null, '☠️ Thua khi: '), lose),
      h('div', null, h('b', null, '⭐ Sao 3: '), 'thắng trong ' + b.par + ' lượt · ', h('b', null, 'Địch: '), (BP.FACTIONS[b.fac] || {}).name + ', cấp ~' + b.lv),
      SV.cleared[b.id] ? h('div', { class: 'muted' }, 'Đã qua trận này: đánh lại để luyện binh (thưởng 30% vàng).') : null,
      h('div', { class: 'row' }, h('button', { class: 'btn ghost sm', onclick: () => playDialog(b.intro, () => {}, b) }, '📜 Xem lại cốt truyện')),
    ));
    body.append(h('h3', { class: 'sel-h' }, 'Chọn tướng xuất trận ', h('span', { class: 'cnt' }, prepSel.length + '/' + b.deploy)));
    const grid = h('div', { class: 'deploy' });
    for (const gid of BP.GENERAL_ORDER) {
      const rec = SV.gens[gid];
      if (!rec || (b.only && !b.force.includes(gid))) continue;
      const on = prepSel.includes(gid), lock = forced.includes(gid);
      const st = E.generalStats(gid, rec);
      grid.append(h('button', { class: 'dcard' + (on ? ' on' : '') + (lock ? ' lock' : ''), onclick: () => {
        if (lock) return toast('Tướng này bắt buộc xuất trận');
        if (on) prepSel = prepSel.filter((x) => x !== gid);
        else if (prepSel.length < b.deploy) prepSel.push(gid);
        else return toast('Tối đa ' + b.deploy + ' tướng');
        renderPrep(b);
      } }, portrait(genUnitLike(gid), 44), h('div', null, h('b', null, BP.GENERALS[gid].name), h('div', { class: 'muted' }, st.clsName + ' · Lv ' + rec.lv)), on ? h('span', { class: 'chk' }, '✔') : null));
    }
    body.append(grid);
    const inv = Object.entries(SV.inv).filter(([, n]) => n > 0).map(([id, n]) => BP.ITEMS[id].name + ' ×' + n).join(', ');
    body.append(h('p', { class: 'muted' }, '🎒 Mang theo: ' + (inv || 'không có vật phẩm')));
    el.append(body);
    el.append(h('div', { class: 'bottombar' },
      h('button', { class: 'btn ghost', onclick: () => renderArmy(() => renderPrep(b)) }, 'Doanh trại'),
      h('button', { class: 'btn ghost', onclick: () => renderShop(() => renderPrep(b)) }, 'Cửa hàng'),
      h('button', { class: 'btn big', disabled: !prepSel.length, onclick: () => startBattle(b) }, 'Xuất trận ⚔️'),
    ));
    show('scr-prep');
  }

  /* ===================================================================
   * 8. TRẬN ĐÁNH
   * ================================================================= */
  const B = {
    s: null, mode: 'idle', sel: null, origin: null, rc: null, target: null, tac: null, item: null,
    busy: false, danger: false, dangerSet: null, view: null, cursor: [0, 0], info: null, raf: 0,
  };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms / Rd.speed));
  function tween(ms, fn) {
    return new Promise((res) => {
      const t0 = performance.now(), d = Math.max(1, ms / Rd.speed);
      const step = () => {
        const p = Math.min(1, (performance.now() - t0) / d);
        fn(p);
        if (p < 1) requestAnimationFrame(step); else res();
      };
      requestAnimationFrame(step);
    });
  }
  function startLoop() {
    stopLoop();
    const frame = () => { Rd.draw(B.s); B.raf = requestAnimationFrame(frame); };
    B.raf = requestAnimationFrame(frame);
  }
  function stopLoop() { if (B.raf) cancelAnimationFrame(B.raf); B.raf = 0; }

  function startBattle(b) {
    const roster = prepSel.map((gid) => ({ gid, rec: SV.gens[gid] }));
    const s = E.createBattle(b, roster);
    s.inv = Object.assign({}, SV.inv);
    s.replay = !!SV.cleared[b.id];
    enterBattle(s, true);
  }
  function resumeBattle(snap) {
    const s = E.deserialize(snap);
    enterBattle(s, false);
  }
  function enterBattle(s, fresh) {
    B.s = s;
    B.mode = 'idle'; B.sel = null; B.view = null; B.danger = false; B.dangerSet = null; B.busy = false; B.info = null;
    const me = s.units.find((u) => u.side === 'me');
    B.cursor = me ? [me.x, me.y] : [0, 0];
    Rd.speed = SV.opt.speed || 1;
    Rd.fx = [];
    show('scr-battle');
    layout();
    startLoop();
    saveBattle();
    const b = E.battleDef(s);
    if (fresh) {
      Rd.showBanner('Lượt ' + s.turn, 'Quân ta hành động');
      if (b.tip) setTimeout(() => toast('💡 ' + b.tip, 'tip long'), 900);
    }
    renderHud();
    renderPanel();
  }
  function saveBattle() {
    if (!B.s || B.s.over) return;
    store(BKEY, E.serialize(B.s));
    // inventory dùng trong trận được ghi khi trận kết thúc
  }
  function layout() {
    const land = window.innerWidth > window.innerHeight * 1.05;
    document.body.classList.toggle('land', land);
    if (B.s) requestAnimationFrame(() => Rd.resize(B.s));
  }

  /* ---------- HUD trên cùng ---------- */
  function renderHud() {
    const s = B.s, b = E.battleDef(s);
    const lim = b.win === 'survive' ? b.turns : b.limit;
    const left = E.alive(s, 'foe').length;
    $('#b-top').innerHTML = '';
    $('#b-top').append(
      h('button', { class: 'btn ghost sm', onclick: battleMenu }, '☰'),
      h('div', { class: 'hud-mid' },
        h('div', { class: 'hud-t' }, h('b', null, 'Lượt ' + s.turn + '/' + lim), ' · ', b.name),
        h('div', { class: 'hud-o' }, '🎯 ' + E.objectiveText(b) + ' · Địch còn ' + left),
      ),
      h('button', { class: 'btn ghost sm' + (B.danger ? ' on' : ''), title: 'Vùng nguy hiểm (D)', onclick: toggleDanger }, '⚠️'),
    );
  }

  /* ---------- Bảng điều khiển ---------- */
  function unitCard(u) {
    const t = E.terrain(B.s, u.x, u.y);
    const st = [];
    const NM = { stun: 'Choáng', confuse: 'Hỗn loạn', root: 'Định thân', poison: 'Trúng độc', atkUp: 'Công↑', defUp: 'Thủ↑', movUp: 'Tốc↑', atkDown: 'Công↓', defDown: 'Thủ↓' };
    for (const k in u.st) st.push(NM[k] || k);
    const cnv = portrait(u, 46);
    return h('div', { class: 'ucard ' + u.side },
      cnv,
      h('div', { class: 'ui' },
        h('div', { class: 'un' }, u.name, h('span', { class: 'lv' }, ' Lv' + u.lv), u.boss ? h('span', { class: 'tag red' }, 'Chủ tướng') : null),
        h('div', { class: 'muted' }, (u.gid ? u.clsName : (BP.FACTIONS[u.fac] || {}).name + ' · ' + u.clsName) + ' · ' + t.name + (t.def ? ' +' + Math.round(t.def * 100) + '% thủ' : '')),
        h('div', { class: 'bars' },
          h('div', { class: 'bar hp' }, h('i', { style: 'width:' + (100 * u.hp) / u.mhp + '%' }), h('span', null, 'Binh ' + u.hp + '/' + u.mhp)),
          u.mmp ? h('div', { class: 'bar mp' }, h('i', { style: 'width:' + (100 * u.mp) / Math.max(1, u.mmp) + '%' }), h('span', null, 'Mưu ' + u.mp + '/' + u.mmp)) : null,
        ),
        h('div', { class: 'sts' }, `Công ${Math.round(E.eff(B.s, u, 'atk'))} · Thủ ${Math.round(E.eff(B.s, u, 'def'))} · Trí ${Math.round(E.eff(B.s, u, 'int'))} · Nhanh ${Math.round(E.eff(B.s, u, 'agi'))} · Đi ${E.effMov(B.s, u)}`),
        st.length ? h('div', { class: 'stl' }, st.join(' · ')) : null,
        u.gid && u.side === 'me' ? h('div', { class: 'xp' }, 'Exp ' + u.exp + '/100') : null,
      ),
    );
  }
  function terrainCard(x, y) {
    const t = E.terrain(B.s, x, y);
    const parts = [];
    if (t.cost >= 99) parts.push('Không đi được');
    else parts.push('Tốn ' + t.cost + (t.costKy ? ' (kỵ ' + t.costKy + ')' : '') + ' điểm di chuyển');
    if (t.def) parts.push('+' + Math.round(t.def * 100) + '% thủ');
    if (t.eva) parts.push('+' + t.eva + '% né');
    if (t.heal) parts.push('hồi ' + Math.round(t.heal * 100) + '% binh mỗi lượt');
    if (t.rangeUp) parts.push('cung bắn xa +1');
    if (t.id === 'forest' || t.id === 'ship') parts.push('dễ cháy');
    const x0 = B.s.xTile && B.s.xTile[0] === x && B.s.xTile[1] === y;
    return h('div', { class: 'tcard' }, h('b', null, t.name + (x0 ? ' · Ô đích X' : '')), h('div', { class: 'muted' }, parts.join(' · ')));
  }

  function renderPanel() {
    const p = $('#b-panel');
    p.innerHTML = '';
    const s = B.s;
    if (!s) return;
    const u = B.sel && E.byUid(s, B.sel);
    const infoU = B.info && E.byUid(s, B.info);
    const acts = h('div', { class: 'acts' });
    const btn = (label, fn, cls, dis) => h('button', { class: 'btn ' + (cls || ''), disabled: !!dis, onclick: fn }, label);

    if (B.busy) {
      p.append(infoU && infoU.hp > 0 ? unitCard(infoU) : h('div', { class: 'tcard' }, h('b', null, s.phase === 'me' ? 'Quân ta đang hành động…' : 'Quân địch đang hành động…')));
      if (s.phase === 'foe' || B.autoRun) p.append(h('div', { class: 'acts' }, btn('⏩ Nhanh x' + (Rd.speed >= 3 ? 1 : Rd.speed + 1), () => { Rd.speed = Rd.speed >= 3 ? 1 : Rd.speed + 1; SV.opt.speed = Rd.speed; persist(); renderPanel(); }, 'ghost sm')));
      return;
    }
    if (B.mode === 'idle') {
      if (infoU && infoU.hp > 0) p.append(unitCard(infoU));
      else if (B.infoTile) p.append(terrainCard(B.infoTile[0], B.infoTile[1]));
      else p.append(h('div', { class: 'tcard' }, h('b', null, 'Lượt của ta'), h('div', { class: 'muted' }, 'Chọn một tướng để ra lệnh. Còn ' + E.actOrder(s, 'me').length + ' tướng chưa hành động.')));
      acts.append(btn('Kết thúc lượt', () => confirmEnd(), 'red'), btn('🤖 Auto lượt', autoTurn), btn('⚠️ Nguy hiểm', toggleDanger, 'ghost' + (B.danger ? ' on' : '')));
    } else if (B.mode === 'selected') {
      p.append(unitCard(u));
      acts.append(h('div', { class: 'hint' }, 'Chạm ô xanh để di chuyển, hoặc chạm chính tướng để đứng tại chỗ.'), btn('Huỷ', cancel, 'ghost'));
    } else if (B.mode === 'moved') {
      p.append(unitCard(u));
      const targets = attackTargets(u);
      const canTac = (u.tac || []).some((id) => u.mp >= E.tacCost(u, id));
      const hasItem = Object.values(s.inv || {}).some((n) => n > 0);
      if (!BP.CLASSES[u.cls].noAttack) acts.append(btn('⚔️ Tấn công' + (targets.length ? ' (' + targets.length + ')' : ''), () => { B.mode = 'atk'; B.target = null; refreshHl(); renderPanel(); }, '', !targets.length));
      if ((u.tac || []).length) acts.append(btn('📜 Mưu kế', () => { B.mode = 'taclist'; renderPanel(); }, '', !canTac));
      acts.append(btn('🎒 Vật phẩm', () => { B.mode = 'itemlist'; renderPanel(); }, '', !hasItem));
      acts.append(btn('✋ Chờ', () => finishUnit(u), 'ghost'), btn('↩ Huỷ', cancel, 'ghost'));
    } else if (B.mode === 'atk') {
      if (B.target) {
        const d = E.byUid(s, B.target);
        p.append(forecastCard(u, d));
        acts.append(btn('⚔️ Tấn công!', () => doAttack(u, d), 'red'), btn('Quay lại', back, 'ghost'));
      } else {
        p.append(unitCard(u));
        acts.append(h('div', { class: 'hint' }, 'Chạm vào quân địch trong vùng đỏ.'), btn('Quay lại', back, 'ghost'));
      }
    } else if (B.mode === 'taclist') {
      const list = h('div', { class: 'tlist' });
      for (const id of u.tac) {
        const t = BP.TACTICS[id], c = E.tacCost(u, id);
        list.append(h('button', { class: 'trow', disabled: u.mp < c, onclick: () => { B.tac = id; B.mode = 'tac'; B.target = null; refreshHl(); renderPanel(); } },
          h('b', null, t.name), h('span', { class: 'mp' }, c + ' MP'), h('span', { class: 'muted' }, t.desc)));
      }
      p.append(h('div', { class: 'ph' }, u.name + ' · Mưu lực ' + u.mp + '/' + u.mmp), list);
      acts.append(btn('Quay lại', back, 'ghost'));
    } else if (B.mode === 'tac') {
      const t = BP.TACTICS[B.tac];
      if (B.target) {
        p.append(tacForecast(u, B.tac, B.target[0], B.target[1]));
        acts.append(btn('✨ Thi triển', () => doTactic(u, B.tac, B.target[0], B.target[1]), 'red'), btn('Quay lại', back, 'ghost'));
      } else {
        p.append(h('div', { class: 'tcard' }, h('b', null, t.name + ' (' + E.tacCost(u, B.tac) + ' MP)'), h('div', { class: 'muted' }, t.desc), h('div', { class: 'hint' }, 'Chạm ô mục tiêu trong vùng ' + (t.side === 'ally' ? 'xanh lá' : 'tím') + '.')));
        acts.append(btn('Quay lại', back, 'ghost'));
      }
    } else if (B.mode === 'itemlist') {
      const list = h('div', { class: 'tlist' });
      for (const [id, n] of Object.entries(s.inv)) {
        if (n <= 0) continue;
        const it = BP.ITEMS[id];
        list.append(h('button', { class: 'trow', onclick: () => { B.item = id; B.mode = 'item'; refreshHl(); renderPanel(); } }, h('b', null, it.name + ' ×' + n), h('span', { class: 'muted' }, it.desc)));
      }
      p.append(h('div', { class: 'ph' }, 'Vật phẩm (dùng cho bản thân hoặc tướng đứng cạnh)'), list);
      acts.append(btn('Quay lại', back, 'ghost'));
    } else if (B.mode === 'item') {
      p.append(h('div', { class: 'tcard' }, h('b', null, BP.ITEMS[B.item].name), h('div', { class: 'muted' }, BP.ITEMS[B.item].desc), h('div', { class: 'hint' }, 'Chạm tướng ta trong vùng xanh lá.')));
      acts.append(btn('Quay lại', back, 'ghost'));
    }
    p.append(acts);
  }

  function forecastCard(a, d) {
    const f = E.forecast(B.s, a, d);
    const row = (u, x, label) => h('div', { class: 'fc-r' },
      h('b', null, u.name), h('span', null, label),
      x ? h('span', { class: 'fc-n' }, x.dmg + ' sát thương') : h('span', { class: 'muted' }, 'không phản đòn'),
      x ? h('span', null, x.hit + '% trúng · ' + x.crit + '% chí mạng') : null,
      x && x.adv ? h('span', { class: 'tag' }, 'Khắc chế') : null,
    );
    return h('div', { class: 'fc' },
      row(a, f.a, '→ ' + d.name + ' (' + d.hp + '/' + d.mhp + ')'),
      row(d, f.d, 'phản đòn'),
      f.kill ? h('div', { class: 'kill' }, 'Có thể hạ gục nếu trúng!') : null,
    );
  }
  function tacForecast(u, id, x, y) {
    const t = BP.TACTICS[id];
    const tg = E.tacTargets(B.s, u, id, x, y);
    const box = h('div', { class: 'fc' }, h('b', null, t.name + ' (' + E.tacCost(u, id) + ' MP)'));
    if (!tg.length) box.append(h('div', { class: 'muted' }, 'Không có mục tiêu trong vùng ảnh hưởng.'));
    for (const d of tg) {
      const c = E.calcTac(B.s, u, id, d);
      const parts = [];
      if (c.dmg) parts.push(c.dmg + ' sát thương');
      if (c.heal) parts.push('+' + Math.min(c.heal, d.mhp - d.hp) + ' binh');
      if (c.chance != null) parts.push(c.chance + '% thành công');
      if (t.kind === 'buff') parts.push(t.desc);
      box.append(h('div', { class: 'fc-r' }, h('b', null, d.name), h('span', null, '(' + d.hp + '/' + d.mhp + ')'), h('span', { class: 'fc-n' }, parts.join(' · '))));
    }
    return box;
  }

  /* ---------- tô sáng ô ---------- */
  function ringTiles(x, y, r0, r1, out) {
    for (let dy = -r1; dy <= r1; dy++) for (let dx = -r1; dx <= r1; dx++) {
      const d = Math.abs(dx) + Math.abs(dy);
      if (d < r0 || d > r1) continue;
      if (E.inside(B.s, x + dx, y + dy)) out.add(E.key(x + dx, y + dy));
    }
  }
  function attackTargets(u) {
    return B.s.units.filter((o) => o.hp > 0 && o.side !== u.side && E.canAttackFrom(B.s, u, u.x, u.y, o));
  }
  function refreshHl() {
    const s = B.s;
    const hl = { cursor: B.cursor };
    if (B.danger) {
      if (!B.dangerSet) B.dangerSet = new Set(E.threatMap(s, 'me').keys());
      hl.danger = B.dangerSet;
    }
    const u = B.sel && E.byUid(s, B.sel);
    if (u) hl.sel = u.uid;
    if (B.mode === 'selected' && u) {
      hl.move = new Set(B.rc.stops.map((n) => E.key(n.x, n.y)));
      const atk = new Set();
      if (!BP.CLASSES[u.cls].noAttack) for (const n of B.rc.stops) { const r = E.attackRange(s, u, n.x, n.y); ringTiles(n.x, n.y, r[0], r[1], atk); }
      for (const k of hl.move) atk.delete(k);
      hl.atk = atk;
      if (B.hoverPath) hl.path = B.hoverPath;
    } else if (B.mode === 'atk' && u) {
      const r = E.attackRange(s, u, u.x, u.y);
      const atk = new Set();
      ringTiles(u.x, u.y, r[0], r[1], atk);
      hl.atk = atk;
      if (B.target) { const d = E.byUid(s, B.target); hl.target = [d.x, d.y]; }
    } else if (B.mode === 'tac' && u) {
      const t = BP.TACTICS[B.tac];
      const r = E.tacRange(u, B.tac);
      const set = new Set();
      ringTiles(u.x, u.y, r[0], r[1], set);
      hl.tac = set;
      hl.tacAlly = t.side === 'ally';
      if (B.target) hl.area = new Set(E.tacArea(s, B.tac, B.target[0], B.target[1]).map(([x, y]) => E.key(x, y)));
    } else if (B.mode === 'item' && u) {
      const set = new Set();
      ringTiles(u.x, u.y, 0, 1, set);
      hl.tac = set; hl.tacAlly = true;
    } else if (B.view) {
      // xem tầm của quân địch
      const f = E.byUid(s, B.view);
      if (f && f.hp > 0) {
        const rc = E.reach(s, f);
        hl.move = new Set(rc.stops.map((n) => E.key(n.x, n.y)));
        const atk = new Set();
        if (!BP.CLASSES[f.cls].noAttack) for (const n of rc.stops) { const r = E.attackRange(s, f, n.x, n.y); ringTiles(n.x, n.y, r[0], r[1], atk); }
        for (const k of hl.move) atk.delete(k);
        hl.atk = atk;
        hl.sel = f.uid;
      }
    }
    Rd.hl = hl;
  }

  /* ---------- nhập liệu ---------- */
  function tapTile(x, y) {
    const s = B.s;
    if (!s || B.busy || s.over || s.phase !== 'me') return;
    if (!E.inside(s, x, y)) return;
    B.cursor = [x, y];
    const o = E.unitAt(s, x, y);
    const u = B.sel && E.byUid(s, B.sel);
    switch (B.mode) {
      case 'idle':
        if (o && o.side === 'me' && !o.acted) return select(o);
        B.view = o && o.side === 'foe' ? (B.view === o.uid ? null : o.uid) : null;
        B.info = o ? o.uid : null;
        B.infoTile = o ? null : [x, y];
        break;
      case 'selected': {
        if (o === u) { B.origin = [u.x, u.y]; B.mode = 'moved'; break; }
        if (o && o.side === 'me' && !o.acted && o !== u) return select(o);
        const n = B.rc.map.get(E.key(x, y));
        if (n && B.rc.stops.includes(n)) { moveSelected(u, x, y); return; }
        // chạm địch trong tầm khi đứng yên → tấn công luôn
        if (o && o.side === 'foe' && E.canAttackFrom(s, u, u.x, u.y, o)) { B.origin = [u.x, u.y]; B.mode = 'atk'; B.target = o.uid; break; }
        cancel();
        return;
      }
      case 'moved':
        if (o && o.side === 'foe' && E.canAttackFrom(s, u, u.x, u.y, o) && !BP.CLASSES[u.cls].noAttack) { B.mode = 'atk'; B.target = o.uid; }
        else if (o) { B.info = o.uid; }
        break;
      case 'atk':
        if (o && o.side === 'foe' && E.canAttackFrom(s, u, u.x, u.y, o)) {
          if (B.target === o.uid) return doAttack(u, o);
          B.target = o.uid;
        }
        break;
      case 'tac': {
        const r = E.tacRange(u, B.tac);
        const d = Math.abs(x - u.x) + Math.abs(y - u.y);
        if (d < r[0] || d > r[1]) break;
        if (B.target && B.target[0] === x && B.target[1] === y && E.tacTargets(s, u, B.tac, x, y).length) return doTactic(u, B.tac, x, y);
        B.target = [x, y];
        break;
      }
      case 'item':
        if (o && o.side === 'me' && E.dist(o, u) <= 1) return doItem(u, B.item, o);
        break;
    }
    refreshHl();
    renderPanel();
  }
  function select(u) {
    B.sel = u.uid; B.view = null; B.info = u.uid;
    B.rc = E.reach(B.s, u);
    B.mode = 'selected';
    B.hoverPath = null;
    refreshHl();
    renderPanel();
  }
  async function moveSelected(u, x, y) {
    B.origin = [u.x, u.y];
    const path = E.pathTo(B.rc, x, y);
    B.busy = true;
    Rd.hl = { sel: u.uid };
    await animMove(u, path);
    E.moveUnit(B.s, u, x, y);
    B.busy = false;
    if (B.s.over) return finishBattle();
    B.mode = 'moved';
    B.dangerSet = null;
    refreshHl();
    renderPanel();
  }
  function cancel() {
    const u = B.sel && E.byUid(B.s, B.sel);
    if (u && B.origin && (B.mode === 'moved' || B.mode === 'atk' || B.mode === 'tac' || B.mode === 'taclist' || B.mode === 'itemlist' || B.mode === 'item')) {
      // hoàn tác bước đi
      u.x = u.dx = B.origin[0];
      u.y = u.dy = B.origin[1];
      u.moved = false;
    }
    B.mode = 'idle'; B.sel = null; B.origin = null; B.target = null; B.tac = null; B.item = null; B.hoverPath = null;
    B.dangerSet = null;
    refreshHl();
    renderPanel();
  }
  function back() {
    if (B.mode === 'atk' || B.mode === 'taclist' || B.mode === 'itemlist') B.mode = 'moved';
    else if (B.mode === 'tac') B.mode = 'taclist';
    else if (B.mode === 'item') B.mode = 'itemlist';
    B.target = null;
    refreshHl();
    renderPanel();
  }
  function toggleDanger() {
    B.danger = !B.danger;
    B.dangerSet = null;
    refreshHl();
    renderHud();
    renderPanel();
  }

  function bindInput() {
    const cv = $('#cv');
    Rd.init(cv);
    let down = null;
    cv.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
    cv.addEventListener('pointerup', (e) => {
      if (!down) return;
      const moved = Math.hypot(e.clientX - down[0], e.clientY - down[1]);
      down = null;
      if (moved > 14) return;
      const [x, y] = Rd.pick(e.clientX, e.clientY);
      tapTile(x, y);
    });
    cv.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse' || !B.s || B.busy) return;
      const [x, y] = Rd.pick(e.clientX, e.clientY);
      if (!E.inside(B.s, x, y)) return;
      if (B.cursor[0] === x && B.cursor[1] === y) return;
      B.cursor = [x, y];
      hoverPreview(x, y);
    });
    window.addEventListener('keydown', (e) => {
      if (!$('#scr-battle').classList.contains('on') || !B.s) return;
      if (!$('#modal').classList.contains('hidden')) { if (e.key === 'Escape') closeModal(); return; }
      if (!$('#dialog').classList.contains('hidden')) { if (e.key === 'Enter' || e.key === ' ') $('#dialog').click(); return; }
      const k = e.key;
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1] };
      if (mv[k]) {
        e.preventDefault();
        const nx = Math.max(0, Math.min(B.s.W - 1, B.cursor[0] + mv[k][0])), ny = Math.max(0, Math.min(B.s.H - 1, B.cursor[1] + mv[k][1]));
        B.cursor = [nx, ny];
        hoverPreview(nx, ny);
      } else if (k === 'Enter' || k === ' ') { e.preventDefault(); tapTile(B.cursor[0], B.cursor[1]); }
      else if (k === 'Escape' || k === 'Backspace') { if (B.mode === 'idle' || B.mode === 'selected' || B.mode === 'moved') cancel(); else back(); }
      else if (k === 'e' || k === 'E') { if (B.mode === 'idle') confirmEnd(); }
      else if (k === 'a' || k === 'A') { if (B.mode === 'idle') autoTurn(); }
      else if (k === 'd' || k === 'D') toggleDanger();
    });
    window.addEventListener('resize', layout);
    window.addEventListener('orientationchange', () => setTimeout(layout, 200));
  }
  function hoverPreview(x, y) {
    const s = B.s;
    if (B.mode === 'selected') {
      const n = B.rc.map.get(E.key(x, y));
      B.hoverPath = n && B.rc.stops.includes(n) ? E.pathTo(B.rc, x, y) : null;
    } else if (B.mode === 'tac') {
      const u = E.byUid(s, B.sel), r = E.tacRange(u, B.tac);
      const d = Math.abs(x - u.x) + Math.abs(y - u.y);
      if (d >= r[0] && d <= r[1]) { B.target = [x, y]; renderPanel(); }
    } else if (B.mode === 'idle') {
      const o = E.unitAt(s, x, y);
      B.info = o ? o.uid : null; B.infoTile = o ? null : [x, y];
      renderPanel();
    }
    refreshHl();
  }

  /* ---------- hoạt ảnh ---------- */
  async function animMove(u, path) {
    for (let i = 1; i < path.length; i++) {
      const [x0, y0] = path[i - 1], [x1, y1] = path[i];
      await tween(85, (p) => { u.dx = x0 + (x1 - x0) * p; u.dy = y0 + (y1 - y0) * p; });
    }
    if (path.length) { u.dx = path[path.length - 1][0]; u.dy = path[path.length - 1][1]; }
  }
  async function animEvents(ev) {
    const s = B.s;
    for (const e of ev) {
      if (e.k === 'hit') {
        const a = E.byUid(s, e.a), d = E.byUid(s, e.d);
        const dist = E.dist(a, d);
        if (dist > 1) {
          Rd.addArrow(a.x, a.y, d.x, d.y, 0.28 / Rd.speed);
          await wait(260);
        } else {
          const vx = (d.x - a.x) * 0.35, vy = (d.y - a.y) * 0.35;
          await tween(110, (p) => { a.ox = vx * p; a.oy = vy * p; });
        }
        if (e.miss) Rd.addFloat(d.x, d.y, 'Trượt', '#cfcfcf');
        else {
          d.flash = 1;
          Rd.addBurst(d.x, d.y, 'hit');
          Rd.addFloat(d.x, d.y, (e.crit ? '💥' : '') + '-' + e.dmg, e.crit ? '#ffcf3a' : d.side === 'me' ? '#ff7070' : '#ffffff', e.crit);
          if (e.stun) setTimeout(() => Rd.addFloat(d.x, d.y - 0.4, 'Choáng!', '#ffe040'), 200);
        }
        if (dist <= 1) await tween(110, (p) => { a.ox = (d.x - a.x) * 0.35 * (1 - p); a.oy = (d.y - a.y) * 0.35 * (1 - p); });
        a.ox = a.oy = 0;
        await wait(e.counter ? 260 : 200);
      } else if (e.k === 'die') {
        const d = E.byUid(s, e.u);
        d.fade = 1;
        Rd.addFloat(d.x, d.y - 0.3, d.side === 'me' ? 'Rút lui' : 'Tiêu diệt', d.side === 'me' ? '#ff8080' : '#ffd060');
        if (d.boss) toast('🏴 ' + d.name + ' đã bị đánh bại!', 'good');
        if (d.side === 'me' && d.gid) toast(d.name + ' rút lui khỏi trận', 'bad');
        await wait(260);
      } else if (e.k === 'tac') {
        const t = BP.TACTICS[e.id];
        const u = E.byUid(s, e.u);
        Rd.addFloat(u.x, u.y - 0.5, t.name, '#e8d0ff');
        await wait(220);
        const kind = t.kind === 'dmg' ? t.elem : t.kind === 'heal' ? 'heal' : t.kind === 'buff' ? 'buff' : 'debuff';
        for (const [x, y] of e.area) Rd.addBurst(x, y, kind);
        await wait(280);
        for (const hh of e.hits) {
          const d = E.byUid(s, hh.d);
          if (hh.dmg) { d.flash = 1; Rd.addFloat(d.x, d.y, '-' + hh.dmg, '#ffb0ff'); }
          if (hh.heal != null) Rd.addFloat(d.x, d.y, '+' + hh.heal, '#7fff9f');
          if (hh.buff) Rd.addFloat(d.x, d.y, { atk: 'Công ↑', def: 'Thủ ↑', mov: 'Tốc ↑', all: 'Công & Thủ ↑' }[hh.buff], '#80c8ff');
          if (hh.status) setTimeout(() => Rd.addFloat(d.x, d.y - 0.4, { stun: 'Choáng!', confuse: 'Hỗn loạn!', root: 'Định thân!', poison: 'Trúng độc!', atkDown: 'Công ↓', defDown: 'Thủ ↓' }[hh.status] || hh.status, '#ffe080'), 180);
          if (hh.miss) Rd.addFloat(d.x, d.y, 'Vô hiệu', '#cfcfcf');
        }
        await wait(380);
      } else if (e.k === 'item') {
        const it = BP.ITEMS[e.item];
        const u = E.byUid(s, e.u);
        Rd.addFloat(u.x, u.y - 0.5, it.name, '#fff0b0');
        for (const hh of e.hits) {
          const d = E.byUid(s, hh.d);
          Rd.addBurst(d.x, d.y, 'heal');
          if (hh.heal) Rd.addFloat(d.x, d.y, '+' + hh.heal, '#7fff9f');
          if (hh.mp) Rd.addFloat(d.x, d.y + 0.3, '+' + hh.mp + ' MP', '#80c0ff');
          if (hh.buff) Rd.addFloat(d.x, d.y + 0.3, 'Công ↑', '#80c8ff');
        }
        await wait(450);
      } else if (e.k === 'lvup') {
        const u = E.byUid(s, e.u);
        Rd.addFloat(u.x, u.y - 0.6, 'Lên cấp!', '#ffd84a', true);
        let msg = '⬆️ ' + u.name + ' lên cấp ' + e.lv;
        if (e.promo) msg += ' · Thăng chức ' + u.clsName + '!';
        if (e.learned && e.learned.length) msg += ' · Học ' + e.learned.map((t) => BP.TACTICS[t].name).join(', ');
        toast(msg, 'good');
        await wait(300);
      } else if (e.k === 'drop') {
        toast('🎁 Thu được: ' + BP.ITEMS[e.item].name, 'good');
      } else if (e.k === 'regen') {
        const u = E.byUid(s, e.u);
        if (e.amt > 0) Rd.addFloat(u.x, u.y, '+' + e.amt, '#7fff9f');
      } else if (e.k === 'poison') {
        const u = E.byUid(s, e.u);
        Rd.addBurst(u.x, u.y, 'poison');
        Rd.addFloat(u.x, u.y, '-' + e.dmg, '#9fe070');
      } else if (e.k === 'skip') {
        const u = E.byUid(s, e.u);
        Rd.addFloat(u.x, u.y - 0.3, e.why === 'stun' ? 'Choáng' : 'Hỗn loạn', '#ffe040');
      } else if (e.k === 'spawn') {
        const u = E.byUid(s, e.u);
        Rd.addBurst(u.x, u.y, 'ambush');
        Rd.addFloat(u.x, u.y, 'Viện binh!', '#ff9060');
      }
    }
  }

  /* ---------- hành động của người chơi ---------- */
  async function doAttack(u, d) {
    B.busy = true;
    Rd.hl = { sel: u.uid, target: [d.x, d.y] };
    renderPanel();
    const ev = E.attack(B.s, u, d);
    await animEvents(ev);
    B.busy = false;
    finishUnit(u);
  }
  async function doTactic(u, id, x, y) {
    B.busy = true;
    Rd.hl = { sel: u.uid, area: new Set(E.tacArea(B.s, id, x, y).map(([a, b]) => E.key(a, b))) };
    renderPanel();
    const ev = E.castTactic(B.s, u, id, x, y);
    await animEvents(ev);
    B.busy = false;
    finishUnit(u);
  }
  async function doItem(u, id, d) {
    B.busy = true;
    B.s.inv[id]--;
    const ev = E.useItem(B.s, u, id, d);
    await animEvents(ev);
    B.busy = false;
    finishUnit(u);
  }
  function finishUnit(u) {
    u.acted = true;
    B.mode = 'idle'; B.sel = null; B.origin = null; B.target = null; B.tac = null; B.item = null; B.info = null; B.infoTile = null;
    B.dangerSet = null;
    refreshHl();
    renderHud();
    if (B.s.over) return finishBattle();
    saveBattle();
    renderPanel();
    if (SV.opt.autoEnd && !E.actOrder(B.s, 'me').length) setTimeout(() => endTurn(), 350);
  }
  function confirmEnd() {
    const left = E.actOrder(B.s, 'me').length;
    if (!left) return endTurn();
    modal('Kết thúc lượt?', 'Còn ' + left + ' tướng chưa hành động.', [{ label: 'Huỷ', cls: 'ghost' }, { label: 'Kết thúc', cls: 'red', fn: () => { endTurn(); } }]);
  }

  // Thực thi kế hoạch của AI kèm hoạt ảnh
  async function execAnimated(u, p) {
    const s = B.s;
    if (!p) { u.acted = true; return; }
    B.info = u.uid;
    Rd.hl = { sel: u.uid };
    renderPanel();
    if (p.x !== u.x || p.y !== u.y) {
      const rc = E.reach(s, u);
      const path = E.pathTo(rc, p.x, p.y);
      await animMove(u, path.length ? path : [[u.x, u.y], [p.x, p.y]]);
      E.moveUnit(s, u, p.x, p.y);
      if (s.over) { u.acted = true; return; }
    } else if (p.act) await wait(120);
    let ev = [];
    if (p.act && p.act.t === 'atk') {
      const d = E.byUid(s, p.act.d);
      if (d && d.hp > 0 && E.canAttackFrom(s, u, u.x, u.y, d)) { Rd.hl = { sel: u.uid, target: [d.x, d.y] }; ev = E.attack(s, u, d); }
    } else if (p.act && p.act.t === 'tac') {
      Rd.hl = { sel: u.uid, area: new Set(E.tacArea(s, p.act.id, p.act.x, p.act.y).map(([a, b]) => E.key(a, b))) };
      ev = E.castTactic(s, u, p.act.id, p.act.x, p.act.y);
    }
    await animEvents(ev);
    u.acted = true;
    renderHud();
  }

  async function endTurn() {
    const s = B.s;
    if (B.busy || s.over || s.phase !== 'me') return;
    cancel();
    B.busy = true;
    B.view = null;
    renderPanel();
    let ev = E.toFoePhase(s);
    if (s.over) return finishBattle();
    Rd.showBanner('Lượt địch', (BP.FACTIONS[E.battleDef(s).fac] || {}).name, '#ff9a7a');
    await wait(800);
    await animEvents(ev);
    for (const u of E.actOrder(s, 'foe')) {
      if (s.over) break;
      if (u.hp <= 0 || u.acted) continue;
      const p = E.plan(s, u);
      // bỏ qua quân đứng yên không làm gì cho nhanh
      if (!p || (!p.act && p.x === u.x && p.y === u.y)) { u.acted = true; continue; }
      await execAnimated(u, p);
    }
    if (s.over) return finishBattle();
    ev = E.toNextTurn(s);
    renderHud();
    if (s.over) { await animEvents(ev); return finishBattle(); }
    const b = E.battleDef(s);
    const lim = b.win === 'survive' ? b.turns : b.limit;
    Rd.showBanner('Lượt ' + s.turn, s.turn >= lim - 1 && b.win !== 'survive' ? '⚠️ Sắp hết thời gian!' : 'Quân ta hành động');
    await wait(500);
    await animEvents(ev);
    Rd.hl = { cursor: B.cursor };
    B.busy = false;
    B.info = null;
    B.dangerSet = null;
    refreshHl();
    saveBattle();
    renderPanel();
  }

  // Auto: AI điều khiển các tướng chưa hành động rồi kết thúc lượt
  async function autoTurn() {
    const s = B.s;
    if (B.busy || s.over || s.phase !== 'me') return;
    cancel();
    B.busy = true;
    B.autoRun = true;
    renderPanel();
    let threat = E.threatMap(s, 'me');
    for (const u of E.actOrder(s, 'me')) {
      if (s.over) break;
      if (u.hp <= 0 || u.acted) continue;
      const p = E.plan(s, u, { threat });
      await execAnimated(u, p);
      threat = E.threatMap(s, 'me');
    }
    B.autoRun = false;
    B.busy = false;
    if (s.over) return finishBattle();
    await endTurn();
  }

  function battleMenu() {
    if (!B.s) return;
    const b = E.battleDef(B.s);
    modal('Quân lệnh', h('div', null,
      h('p', null, h('b', null, 'Mục tiêu: '), E.objectiveText(b)),
      h('p', null, h('b', null, 'Thua khi: '), E.loseText(B.s, b)),
      h('p', null, h('b', null, 'Sao 3: '), 'thắng trong ' + b.par + ' lượt'),
      b.tip ? h('p', { class: 'muted' }, '💡 ' + b.tip) : null,
      h('div', { class: 'row' }, h('span', null, 'Tốc độ: '), ...[1, 2, 3].map((v) => h('button', { class: 'btn sm ' + (Rd.speed === v ? '' : 'ghost'), onclick: () => { Rd.speed = v; SV.opt.speed = v; persist(); closeModal(); battleMenu(); } }, 'x' + v))),
    ), [
      { label: 'Tiếp tục' },
      { label: 'Lưu & thoát', cls: 'ghost', fn: () => { saveBattle(); SV.inv = Object.assign({}, SV.inv); persist(); stopLoop(); renderCamp(); } },
      { label: 'Rút quân', cls: 'red', fn: () => { modal('Rút quân?', 'Trận này tính là thua. Kinh nghiệm đã nhận vẫn được giữ.', [{ label: 'Huỷ', cls: 'ghost' }, { label: 'Rút quân', cls: 'red', fn: () => { B.s.over = 'lose'; B.s.retreat = true; finishBattle(); } }]); return false; } },
    ]);
  }

  /* ===================================================================
   * 9. KẾT QUẢ TRẬN
   * ================================================================= */
  let finishing = false;
  async function finishBattle() {
    if (finishing) return;
    finishing = true;
    const s = B.s, b = E.battleDef(s);
    B.busy = true;
    await wait(500);
    const win = s.over === 'win';
    store(BKEY, null);
    // --- cập nhật tướng: giữ kinh nghiệm dù thắng hay thua ---
    let tot = 0, n = 0;
    const lvUps = [];
    for (const u of s.units) {
      if (!u.gid || u.side !== 'me') continue;
      const rec = SV.gens[u.gid];
      if (u.lv > rec.lv) lvUps.push(u.name + ' → Lv ' + u.lv);
      rec.lv = u.lv; rec.exp = u.exp;
      tot += u.expGain; n++;
    }
    SV.inv = Object.assign({}, s.inv || SV.inv);
    const lines = [];
    let joined = [];
    if (win) {
      // tướng không xuất trận nhận một phần kinh nghiệm
      const bench = Math.round((tot / Math.max(1, n)) * CB.BENCH_EXP);
      for (const gid in SV.gens) {
        if (s.units.some((u) => u.gid === gid)) continue;
        const r = SV.gens[gid];
        if (r.lv >= CB.LEVEL_CAP) continue;
        r.exp += bench;
        while (r.exp >= CB.EXP_PER_LEVEL && r.lv < CB.LEVEL_CAP) { r.exp -= CB.EXP_PER_LEVEL; r.lv++; }
      }
      const st = E.stars(s);
      const old = SV.stars[b.id] || [0, 0, 0];
      const newStars = st.filter((v, i) => v && !old[i]).length;
      SV.stars[b.id] = st.map((v, i) => (v || old[i] ? 1 : 0));
      const first = !SV.cleared[b.id];
      let gold = Math.round(b.gold * (first ? 1 : 0.3)) + s.goldEarned + Math.round(newStars * b.gold * CB.STAR_BONUS / 3 * 2);
      SV.gold += gold;
      lines.push(h('div', { class: 'res-stars' }, stars(st), h('div', { class: 'muted' }, 'Thắng · ' + (s.lost ? s.lost + ' tướng rút lui' : 'không tướng nào rút lui') + ' · ' + s.turn + '/' + b.par + ' lượt')));
      lines.push(h('p', null, '💰 +' + gold + ' vàng' + (newStars ? ' (gồm thưởng ' + newStars + ' sao mới)' : '')));
      const got = [];
      if (first) {
        for (const id of b.items || []) { const it = BP.ITEMS[id]; if (it.type === 'con') SV.inv[id] = (SV.inv[id] || 0) + 1; else SV.bag[id] = (SV.bag[id] || 0) + 1; got.push(it.name); }
        for (const id of b.reward || []) { SV.bag[id] = (SV.bag[id] || 0) + 1; got.push('✦ ' + BP.ITEMS[id].name); }
      }
      for (const id of s.drops) { const it = BP.ITEMS[id]; if (it.type === 'con') SV.inv[id] = (SV.inv[id] || 0) + 1; else SV.bag[id] = (SV.bag[id] || 0) + 1; got.push(it.name); }
      if (got.length) lines.push(h('p', null, '🎁 ' + got.join(', ')));
      if (first && (b.reward || []).length) lines.push(h('p', { class: 'muted' }, 'Bảo vật nằm trong kho — vào Doanh trại để trang bị.'));
      SV.cleared[b.id] = true;
      if (!b.challenge) joined = joinGenerals(SV, b.idx + 1);
      if (joined.length) lines.push(h('p', { class: 'good' }, '🤝 Tướng mới gia nhập: ' + joined.join(', ')));
    } else {
      lines.push(h('p', null, s.retreat ? 'Quân ta đã rút lui.' : 'Thất bại: ' + E.loseText(s, b) + '.'));
      lines.push(h('p', { class: 'muted' }, 'Kinh nghiệm và cấp đã nhận vẫn được giữ lại. Hãy thử nâng trang bị, đổi đội hình, hoặc đánh lại trận cũ để luyện binh.'));
    }
    if (lvUps.length) lines.push(h('p', null, '⬆️ ' + lvUps.join(' · ')));
    persist();
    const done = () => {
      finishing = false;
      B.busy = false;
      const btns = win
        ? [{ label: 'Tiếp tục', fn: () => { stopLoop(); renderCamp(); } }]
        : [{ label: 'Về chiến dịch', cls: 'ghost', fn: () => { stopLoop(); renderCamp(); } }, { label: 'Đánh lại', fn: () => { stopLoop(); openPrep(b); } }];
      modal(win ? '🏆 Chiến thắng!' : '💀 Thất bại', h('div', null, ...lines), btns, { cls: win ? 'win' : 'lose', lock: true });
    };
    Rd.showBanner(win ? 'CHIẾN THẮNG' : 'THẤT BẠI', b.name, win ? '#ffd84a' : '#ff7a6a');
    await wait(1100);
    if (win && b.outro && !s.replay) playDialog(b.outro, done, b);
    else done();
  }

  /* ===================================================================
   * 10. KHỞI ĐỘNG
   * ================================================================= */
  function boot() {
    bindInput();
    $('#modal').addEventListener('click', (e) => { if (e.target.id === 'modal' && !B.busy && !$('#modal').dataset.lock) closeModal(); });
    renderTitle();
    // tải lại trang giữa trận: vào thẳng màn chiến dịch có nút "Đánh tiếp"
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  // Cho phép kiểm thử từ console
  globalThis.BPGame = { B, get SV() { return SV; }, renderCamp, openPrep, startBattle: (id) => { const b = BP.BATTLE_BY_ID[id]; openPrep(b); $('#dialog').classList.add('hidden'); startBattle(b); } };
})();
