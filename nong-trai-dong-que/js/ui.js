/* =====================================================================
   GIAO DIỆN HTML: thanh trạng thái, túi hạt, nhiệm vụ, các bảng
   (đơn hàng, xây dựng, chợ, chuồng, máy, menu), thông báo.
   ===================================================================== */
(function () {
  var L = NT.logic, B = NT.BALANCE;
  var U = NT.ui = {};
  var $ = function (id) { return document.getElementById(id); };
  var G;                      // đối tượng game (state, sfx…) do main.js truyền vào
  var openPanel = null, openArg = null, buildTab = 'dat';
  var esc = function (t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var fmt = L.fmt;
  function item(id) { return NT.ITEMS[id]; }
  /* Icon 3D (js/icons.js) */
  function ic(key, cls) { return NT.icons ? NT.icons.html(key, cls, '') : ''; }
  function iit(id, cls) { return NT.icons ? NT.icons.item(id, cls) : NT.ITEMS[id].icon; }
  function secs(t) { t = Math.max(0, Math.ceil(t)); return t >= 60 ? Math.floor(t / 60) + 'p' + (t % 60 ? String(t % 60).padStart(2, '0') : '') : t + 's'; }
  function inputsHtml(s, inp) {
    return Object.keys(inp).map(function (k) {
      var have = s.inv[k] || 0, ok = have >= inp[k];
      return '<span class="need ' + (ok ? 'ok' : 'miss') + '">' + iit(k) + ' ' + have + '/' + inp[k] + '</span>';
    }).join(' ');
  }
  function btn(label, act, arg, opts) {
    opts = opts || {};
    return '<button class="btn ' + (opts.cls || '') + '" data-act="' + act + '" data-arg="' + esc(arg == null ? '' : arg) + '"' + (opts.disabled ? ' disabled' : '') + '>' + label + '</button>';
  }

  /* ---------- KHỞI TẠO ---------- */
  U.init = function (game) {
    G = game;
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-act]');
      if (b && !b.disabled) { e.preventDefault(); U.handle(b.dataset.act, b.dataset.arg); return; }
      var o = e.target.closest('[data-open]');
      if (o) { e.preventDefault(); U.open(o.dataset.open, o.dataset.arg); return; }
      if (e.target.id === 'modal') U.close();
    });
    $('modal-close').addEventListener('click', U.close);
    // gắn icon 3D cho các nút có data-ic
    Array.prototype.forEach.call(document.querySelectorAll('[data-ic]'), function (el) { el.innerHTML = ic(el.dataset.ic, 'btnic'); });
  };

  /* ---------- THÔNG BÁO NHỎ ---------- */
  U.toast = function (msg, type) {
    var box = $('toasts');
    // không lặp lại thông báo giống hệt đang hiện
    for (var i = 0; i < box.children.length; i++) if (box.children[i].dataset.msg === msg) return;
    var d = document.createElement('div');
    d.className = 'toast ' + (type || 'info');
    d.dataset.msg = msg;
    d.textContent = msg;
    box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); }, type === 'level' ? 4200 : 2800);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, type === 'level' ? 4700 : 3300);
  };

  /* Chạy 1 hành động logic, báo lỗi nếu có, vẽ lại bảng */
  U.run = function (r, okMsg, snd) {
    if (r === true) { if (okMsg) U.toast(okMsg, 'good'); G.sfx(snd || 'ok'); }
    else if (typeof r === 'string') { U.toast(r, 'bad'); G.sfx('bad'); }
    U.renderPanel(true);
    U.refresh(true);
    return r === true;
  };

  /* ---------- XỬ LÝ NÚT ---------- */
  U.handle = function (act, arg) {
    var s = G.s;
    switch (act) {
      case 'seed': s.seed = arg; G.sfx('tap'); U.refresh(true); break;
      case 'fulfill': U.run(L.fulfill(s, +arg)) && G.sfx('coin'); break;
      case 'discard':
        if (G.confirmKey !== 'd' + arg) { G.confirmKey = 'd' + arg; U.toast('Bấm Huỷ lần nữa để bỏ đơn (mất ' + B.REP_DISCARD + ' uy tín)', 'info'); break; }
        G.confirmKey = null; U.run(L.discard(s, +arg)); break;
      case 'claim': U.run(L.claimQuest(s)) && G.sfx('coin'); break;
      case 'buyPlot': U.run(L.buyPlot(s), 'Đã mở thêm 1 ô đất', 'build'); break;
      case 'storage': U.run(L.upgradeStorage(s), 'Kho đã được nâng cấp', 'build'); break;
      case 'buildPen': U.run(L.buildPen(s, arg), 'Đã xây ' + NT.ANIMAL[arg].pen, 'build'); break;
      case 'buyAnimal': U.run(L.buyAnimal(s, arg), 'Đã mua 1 con ' + NT.ANIMAL[arg].name.toLowerCase(), arg); break;
      case 'upPen': U.run(L.upgradePen(s, arg), 'Chuồng rộng hơn rồi', 'build'); break;
      case 'feed': U.run(L.feedPen(s, arg), null, 'feed') && G.sfx(arg); break;
      case 'collectPen': U.run(L.collectPen(s, arg), null, 'harvest') && G.sfx(arg); break;
      case 'buildM': U.run(L.buildMachine(s, arg), 'Đã dựng ' + NT.MACHINE[arg].name, 'build'); break;
      case 'upM': U.run(L.upgradeMachine(s, arg), 'Thêm 1 ô hàng chờ', 'build'); break;
      case 'make': var pr = arg.split('|'); U.run(L.queueRecipe(s, pr[0], pr[1]), null, 'plant'); break;
      case 'collectM': U.run(L.collectMachine(s, arg), null, 'harvest'); break;
      case 'sell1': U.run(L.sell(s, arg, 1)) && G.sfx('coin'); break;
      case 'sellAll': U.run(L.sell(s, arg, s.inv[arg] || 0)) && G.sfx('coin'); break;
      case 'buyFeed': U.run(L.buyFeed(s, arg, 3), null, 'coin'); break;
      case 'buyAuto': U.run(L.buyAuto(s, arg), 'Đã có ' + NT.AUTO[arg].name, arg === 'cho' ? 'dog' : 'build'); break;
      case 'toggleAuto': U.run(L.toggleAuto(s, arg)); break;
      case 'tab': buildTab = arg; U.renderPanel(); break;
      case 'sound': G.settings.sound = !G.settings.sound; G.saveSettings(); G.applySound(); U.renderPanel(); U.refresh(true); break;
      case 'music': G.settings.music = !G.settings.music; G.saveSettings(); G.applySound(); U.renderPanel(); U.refresh(true); break;
      case 'mute': var on = !(G.settings.sound || G.settings.music); G.settings.sound = on; G.settings.music = on; G.saveSettings(); G.applySound(); U.refresh(true); if (on) G.sfx('ok'); break;
      case 'reset':
        if (G.confirmKey !== 'reset') { G.confirmKey = 'reset'; U.toast('Bấm "Chơi lại từ đầu" lần nữa để xoá tiến trình', 'bad'); break; }
        G.confirmKey = null; G.reset(); U.close(); break;
      case 'center': G.recenter(); U.close(); break;
    }
  };

  /* ---------- THANH TRẠNG THÁI + TÚI HẠT ---------- */
  var lastSig = '', lastSeedSig = '', hudTimer = 0;
  U.hints = function (s) {
    var n = 0; s.orders.forEach(function (o) { if (L.canFulfill(s, o)) n++; });
    var pr = L.questProgress(s);
    return { orders: n, quest: !!(pr && pr.done) };
  };
  U.refresh = function (force) {
    var s = G.s;
    var need = L.xpNeed(s.level), pct = s.level >= B.MAX_LEVEL ? 100 : Math.min(100, s.xp / need * 100);
    var se = NT.SEASONS[L.season(s)], w = NT.WEATHER[s.weather];
    var sig = [s.coins, s.level, Math.floor(pct), s.day, s.weather, L.storageUsed(s), s.rep, s.night, G.settings.sound, G.settings.music].join('|');
    if (sig !== lastSig || force) {
      lastSig = sig;
      $('h-coins').innerHTML = ic('coin') + ' <b>' + fmt(s.coins) + '</b>';
      $('h-lvl').innerHTML = '<span>' + ic('star') + ' Cấp ' + s.level + '</span><i><u style="width:' + pct.toFixed(1) + '%"></u></i>';
      $('h-lvl').title = s.level >= B.MAX_LEVEL ? 'Cấp tối đa' : fmt(s.xp) + ' / ' + fmt(need) + ' XP';
      $('h-day').innerHTML = ic('s' + L.season(s)) + ' <span class="sname">' + se.name + ' </span>' + L.dayInSeason(s) + '/' + B.DAYS_PER_SEASON + ' ' + ic('w_' + s.weather) + (s.night ? ic('moon') : '');
      $('h-day').title = 'Ngày ' + s.day + ' · ' + w.name;
      var used = L.storageUsed(s), cap = L.storageCap(s);
      $('h-store').innerHTML = ic('crate') + ' ' + used + '/' + cap;
      $('h-store').classList.toggle('warn', used >= cap * 0.9);
      $('h-rep').innerHTML = ic('heart') + ' ' + s.rep;
      $('h-snd').innerHTML = ic(G.settings.sound || G.settings.music ? 'sound' : 'mute');
    }
    // nhiệm vụ
    var pr = L.questProgress(s), qc = $('quest-card');
    var qsig = pr ? [s.questIdx, pr.cur, pr.done, pr.locked].join('|') : 'none';
    if (qc.dataset.sig !== qsig || force) {
      qc.dataset.sig = qsig;
      if (!pr) qc.innerHTML = '🏆 Đã xong mọi nhiệm vụ!';
      else qc.innerHTML = '<span class="qi">' + ic('v_' + pr.q.who, 'face') + '</span><span class="qt">' + esc(L.questGoal(pr.q)) +
        (pr.locked ? ' <em>(cấp ' + pr.q.lv + ')</em>' : '') + '<i><u style="width:' + (pr.cur / pr.n * 100) + '%"></u></i></span>' +
        (pr.done ? '<b class="claim">Nhận!</b>' : '<span class="qn">' + pr.cur + '/' + pr.n + '</span>');
      qc.classList.toggle('done', !!(pr && pr.done));
    }
    // huy hiệu nút
    var h = U.hints(s);
    $('b-orders').dataset.badge = h.orders || '';
    $('b-quest').dataset.badge = h.quest ? '!' : '';
    // túi hạt
    var seedSig = s.level + '|' + s.seed + '|' + L.season(s) + '|' + (s.coins < 200 ? s.coins : 'r');
    if (seedSig !== lastSeedSig || force) {
      lastSeedSig = seedSig;
      var html = NT.CROPS.filter(function (c) { return c.lv <= s.level + 1; }).map(function (c, idx) {
        var locked = c.lv > s.level, inS = L.inSeason(s, c.id);
        return '<button class="seed' + (s.seed === c.id ? ' sel' : '') + (locked ? ' locked' : '') + (inS ? '' : ' off') + '" ' +
          (locked ? 'disabled' : 'data-act="seed" data-arg="' + c.id + '"') + ' title="' + esc(c.name + ' · ' + secs(c.time) + (inS ? '' : ' · trái mùa, lớn chậm')) + '">' +
          '<span class="si">' + iit(c.id, 'big') + '</span><span class="sn">' + esc(c.name) + '</span>' +
          '<span class="sp">' + (locked ? ic('lock') + ' cấp ' + c.lv : c.seed + ' xu' + (inS ? '' : ' ⚠')) + '</span>' +
          (idx < 9 && !locked ? '<kbd>' + (idx + 1) + '</kbd>' : '') + '</button>';
      }).join('');
      $('seedbar').innerHTML = html;
      var sel = $('seedbar').querySelector('.sel');
      if (sel && sel.scrollIntoView && force !== 'noscroll') try { sel.scrollIntoView({ block: 'nearest', inline: 'nearest' }); } catch (e) { }
    }
  };
  U.tick = function (dt) {
    hudTimer += dt;
    if (hudTimer > 0.25) { hudTimer = 0; U.refresh(); if (openPanel) U.renderPanel(true); }
  };

  /* ---------- BẢNG (MODAL) ---------- */
  U.isOpen = function () { return !!openPanel; };
  U.open = function (name, arg) {
    if (name === 'house') name = 'menu';
    if (name === 'barn') name = 'market';
    openPanel = name; openArg = arg; G.confirmKey = null;
    $('modal').classList.remove('hidden');
    U.renderPanel();
    G.sfx('open');
  };
  U.close = function () { openPanel = null; $('modal').classList.add('hidden'); };

  var lastPanelHtml = '';
  U.renderPanel = function (keepScroll) {
    if (!openPanel) return;
    var s = G.s, title = '', html = '';
    switch (openPanel) {
      case 'orders': title = ic('clipboard') + ' Bảng đơn hàng'; html = panelOrders(s); break;
      case 'quest': title = ic('scroll') + ' Nhiệm vụ'; html = panelQuest(s); break;
      case 'build': title = ic('hammer') + ' Xây dựng'; html = panelBuild(s); break;
      case 'market': title = ic('market') + ' Chợ &amp; Kho'; html = panelMarket(s); break;
      case 'pen': title = ic('a_' + openArg) + ' ' + NT.ANIMAL[openArg].pen; html = panelPen(s, openArg); break;
      case 'machine': title = ic('m_' + openArg) + ' ' + NT.MACHINE[openArg].name; html = panelMachine(s, openArg); break;
      case 'menu': title = ic('house') + ' Nhà của bạn'; html = panelMenu(s); break;
      case 'help': title = ic('scroll') + ' Cách chơi'; html = panelHelp(); break;
    }
    if (keepScroll && html === lastPanelHtml) return;
    lastPanelHtml = html;
    var body = $('modal-body'), st = body.scrollTop;
    $('modal-title').innerHTML = title;
    body.innerHTML = html;
    if (keepScroll) body.scrollTop = st; else body.scrollTop = 0;
  };

  function panelOrders(s) {
    var out = '<p class="note">Giao đơn được nhiều tiền hơn bán chợ. Uy tín ' + ic('heart') + ' ' + s.rep + ' → thưởng x' + L.repMult(s).toFixed(2) +
      (L.hazard(s) > 0 ? '. Đơn quá hạn mất ' + B.REP_ORDER_FAIL + ' uy tín.' : '. Hiện đơn chưa có hạn chót.') + '</p><div class="cards">';
    s.orders.forEach(function (o, i) {
      if (o.cool > 0) { out += '<div class="card empty">🚚 Đơn mới sau ' + secs(o.cool) + '</div>'; return; }
      var v = NT.VILLAGERS[o.who], can = L.canFulfill(s, o);
      out += '<div class="card order' + (can ? ' ready' : '') + '"><div class="who">' + ic('v_' + o.who, 'face') + ' <b>' + v.name + '</b></div><div class="items">' +
        o.items.map(function (x) { var hv = s.inv[x.id] || 0; return '<span class="need ' + (hv >= x.n ? 'ok' : 'miss') + '" title="' + esc(item(x.id).name) + '">' + iit(x.id) + ' ' + esc(item(x.id).name) + ' ' + hv + '/' + x.n + '</span>'; }).join('') +
        '</div><div class="rew">' + ic('coin') + ' ' + fmt(o.coins) + ' · ' + ic('star') + ' ' + o.xp + '</div>' +
        (o.time != null ? '<div class="timer' + (o.time < 60 ? ' hot' : '') + '"><u style="width:' + (o.time / o.total * 100) + '%"></u><span>' + ic('clock') + ' ' + secs(o.time) + '</span></div>' : '') +
        '<div class="row">' + btn('Giao hàng', 'fulfill', i, { cls: 'pri', disabled: !can }) + btn('Huỷ', 'discard', i, { cls: 'ghost' }) + '</div></div>';
    });
    return out + '</div>';
  }

  function panelQuest(s) {
    var pr = L.questProgress(s);
    if (!pr) return '<div class="big">🏆</div><p class="center">Bạn đã hoàn thành toàn bộ ' + NT.QUESTS.length + ' nhiệm vụ. Nông trại huyền thoại!</p>';
    var v = NT.VILLAGERS[pr.q.who];
    return '<div class="quest"><div class="face">' + ic('v_' + pr.q.who, 'portrait') + '</div><div><b>' + v.name + '</b> <small>' + v.role + '</small><p>“' + esc(pr.q.text) + '”</p></div></div>' +
      '<div class="goal"><b>Mục tiêu:</b> ' + esc(L.questGoal(pr.q)) + '<div class="bar"><u style="width:' + (pr.cur / pr.n * 100) + '%"></u><span>' + pr.cur + '/' + pr.n + '</span></div>' +
      '<div>Thưởng: ' + ic('coin') + ' ' + fmt(pr.q.c) + (pr.q.xp ? ' · ' + ic('star') + ' ' + pr.q.xp : '') + '</div></div>' +
      (pr.locked ? '<p class="note">Đạt cấp ' + pr.q.lv + ' để nhận nhiệm vụ này.</p>' : btn(pr.done ? 'Nhận thưởng' : 'Chưa xong', 'claim', '', { cls: 'pri wide', disabled: !pr.done })) +
      '<p class="note">Nhiệm vụ ' + (s.questIdx + 1) + '/' + NT.QUESTS.length + (pr.q.t === 'deliver' ? ' · Hàng sẽ bị lấy khỏi kho khi nhận thưởng.' : '') + '</p>';
  }

  function row(icon, name, desc, right) {
    return '<div class="lrow"><span class="li">' + icon + '</span><div class="lt"><b>' + name + '</b><small>' + desc + '</small></div><div class="lr">' + right + '</div></div>';
  }
  function costBtn(act, arg, cost, s, label) {
    return btn((label || 'Mua') + ' ' + ic('coin') + fmt(cost), act, arg, { cls: 'pri', disabled: s.coins < cost });
  }
  function panelBuild(s) {
    var tabs = [['dat', 'Đất & Kho'], ['chuong', 'Chuồng'], ['may', 'Máy'], ['auto', 'Tự động']];
    var out = '<div class="tabs">' + tabs.map(function (t) { return btn(t[1], 'tab', t[0], { cls: buildTab === t[0] ? 'on' : '' }); }).join('') + '</div>';
    if (buildTab === 'dat') {
      var open = L.openCount(s), lim = L.plotLimit(s);
      out += row(ic('plot', 'big'), 'Ô đất mới', open + '/' + B.MAX_PLOTS + ' ô · cấp này mở tối đa ' + lim,
        open >= B.MAX_PLOTS ? '<em>Đã đủ</em>' : open >= lim ? '<em>Lên cấp</em>' : costBtn('buyPlot', '', L.plotCost(s), s));
      out += row(ic('crate', 'big'), 'Nâng kho', 'Sức chứa ' + L.storageCap(s) + ' → ' + (L.storageCap(s) + B.STORAGE_STEP),
        s.storageLv >= B.STORAGE_MAX_LEVEL ? '<em>Tối đa</em>' : costBtn('storage', '', L.storageCost(s), s, 'Nâng'));
    } else if (buildTab === 'chuong') {
      NT.ANIMALS.forEach(function (a) {
        var pen = s.pens[a.id];
        if (!pen.built) out += row(ic('a_' + a.id, 'big'), a.pen, 'Ăn ' + iit(a.feed) + ' ' + item(a.feed).name + ' → ' + iit(a.product) + ' ' + item(a.product).name + ' mỗi ' + secs(a.time),
          s.level < a.lv ? '<em>' + ic('lock') + ' Cấp ' + a.lv + '</em>' : costBtn('buildPen', a.id, a.penCost, s, 'Xây'));
        else out += row(ic('a_' + a.id, 'big'), a.pen + ' (' + pen.list.length + '/' + pen.cap + ')', 'Mua thêm hoặc nới chuồng',
          (pen.list.length < pen.cap ? costBtn('buyAnimal', a.id, L.animalCost(s, a.id), s, '+1 ' + a.name) : '') +
          (pen.cap < B.PEN_MAX_CAP ? costBtn('upPen', a.id, L.penUpgradeCost(s, a.id), s, 'Nới') : ''));
      });
    } else if (buildTab === 'may') {
      NT.MACHINES.forEach(function (m) {
        var st = s.machines[m.id];
        var desc = m.recipes.map(function (r) { return iit(r.out); }).join(' ');
        if (!st.built) out += row(ic('m_' + m.id, 'big'), m.name, 'Làm ra: ' + desc, s.level < m.lv ? '<em>' + ic('lock') + ' Cấp ' + m.lv + '</em>' : costBtn('buildM', m.id, m.cost, s, 'Dựng'));
        else out += row(ic('m_' + m.id, 'big'), m.name, 'Hàng chờ ' + st.slots + '/' + B.MACHINE_SLOTS_MAX + ' · ' + desc,
          st.slots < B.MACHINE_SLOTS_MAX ? costBtn('upM', m.id, L.slotCost(s, m.id), s, '+1 ô') : '<em>Tối đa</em>');
      });
    } else {
      NT.AUTOS.forEach(function (a) {
        var st = s.autos[a.id];
        var desc = a.desc + (a.wage ? ' Tiền công ' + a.wage + ' xu/ngày.' : '');
        out += row(ic('au_' + a.id, 'big'), a.name, desc, !st.owned ? (s.level < a.lv ? '<em>' + ic('lock') + ' Cấp ' + a.lv + '</em>' : costBtn('buyAuto', a.id, a.cost, s)) :
          btn(st.on ? '✅ Đang bật' : '⏸ Đang tắt', 'toggleAuto', a.id, { cls: st.on ? 'on' : '' }));
      });
    }
    return out;
  }

  function panelMarket(s) {
    var used = L.storageUsed(s), cap = L.storageCap(s);
    var out = '<div class="goal">' + ic('crate') + ' Kho: <b>' + used + '/' + cap + '</b>' +
      (s.storageLv < B.STORAGE_MAX_LEVEL ? ' ' + costBtn('storage', '', L.storageCost(s), s, 'Nâng kho') : '') +
      '<p class="note">Bán ở chợ được ' + Math.round(B.MARKET_SELL_MULT * 100) + '% giá gốc. Giao đơn hàng lời hơn nhiều.</p></div>';
    var ids = Object.keys(s.inv).filter(function (k) { return s.inv[k] > 0; });
    var order = { crop: 0, feed: 1, animal: 2, product: 3 };
    ids.sort(function (a, b) { return (order[item(a).kind] - order[item(b).kind]) || item(a).price - item(b).price; });
    if (!ids.length) out += '<p class="center note">Kho trống.</p>';
    out += ids.map(function (k) {
      var it = item(k), p = Math.round(it.price * B.MARKET_SELL_MULT);
      return row(iit(k, 'big'), esc(it.name) + ' ×' + s.inv[k], p + ' xu/cái', btn('Bán 1', 'sell1', k) + btn('Bán hết · ' + fmt(p * s.inv[k]), 'sellAll', k, { cls: 'ghost' }));
    }).join('');
    out += '<h3>Mua thức ăn (đắt, dùng khi thiếu)</h3>';
    ['camga', 'thucan'].forEach(function (k) {
      out += row(iit(k, 'big'), item(k).name + ' ×3', 'Có ' + (s.inv[k] || 0), costBtn('buyFeed', k, L.feedPrice(k) * 3, s));
    });
    return out;
  }

  function panelPen(s, id) {
    var a = NT.ANIMAL[id], pen = s.pens[id];
    if (!pen.built) return '<p class="center">' + ic('a_' + id, 'big') + ' ' + a.pen + ': ăn ' + item(a.feed).name + ', cho ' + item(a.product).name + ' mỗi ' + secs(a.time) + '.</p>' +
      (s.level < a.lv ? '<p class="note center">🔒 Cần cấp ' + a.lv + '</p>' : costBtn('buildPen', id, a.penCost, s, 'Xây chuồng'));
    var ready = L.penReady(s, id), hungry = L.penHungry(s, id);
    var out = '<div class="animals">' + pen.list.map(function (an) {
      var st = an.ready ? '✅ Xong' : an.fed ? '⏳ ' + secs(a.time - an.t) : '🍽️ Đói';
      return '<div class="an ' + (an.ready ? 'ok' : an.fed ? '' : 'miss') + '"><span>' + ic('a_' + id, 'big') + '</span><small>' + st + '</small></div>';
    }).join('') + '</div>';
    if (!pen.list.length) out += '<p class="note center">Chuồng trống, mua con đầu tiên nào!</p>';
    out += '<div class="row">' + btn('Thu ' + iit(a.product) + ' ' + ready, 'collectPen', id, { cls: 'pri', disabled: !ready }) +
      btn('Cho ăn ' + iit(a.feed) + ' (có ' + (s.inv[a.feed] || 0) + ')', 'feed', id, { disabled: !hungry }) + '</div>';
    out += '<p class="note">Mỗi con ăn 1 ' + item(a.feed).name + ' cho 1 ' + item(a.product).name + ' sau ' + secs(a.time) + '. ' +
      (a.feed === 'camga' ? 'Cám xay từ 2 lúa + 1 ngô ở Máy xay.' : a.feed === 'thucan' ? 'Thức ăn gia súc xay từ 2 cỏ voi + 1 ngô.' : 'Ong ăn hoa hướng dương.') + '</p>';
    out += '<div class="row">' + (pen.list.length < pen.cap ? costBtn('buyAnimal', id, L.animalCost(s, id), s, '+1 ' + a.name) : '') +
      (pen.cap < B.PEN_MAX_CAP ? costBtn('upPen', id, L.penUpgradeCost(s, id), s, 'Nới chuồng') : '') + '</div>';
    return out;
  }

  function panelMachine(s, id) {
    var m = NT.MACHINE[id], st = s.machines[id];
    if (!st.built) return '<p class="center">' + ic('m_' + id, 'big') + ' Làm ra: ' + m.recipes.map(function (r) { return iit(r.out) + ' ' + item(r.out).name; }).join(', ') + '</p>' +
      (s.level < m.lv ? '<p class="note center">🔒 Cần cấp ' + m.lv + '</p>' : costBtn('buildM', id, m.cost, s, 'Dựng máy'));
    var out = '<div class="queue">';
    for (var q = 0; q < st.slots; q++) {
      var idx = q - st.done.length, rid = q < st.done.length ? st.done[q] : (idx < st.queue.length ? st.queue[idx].r : null);
      var lab = q < st.done.length ? 'Xong' : idx === 0 && rid ? secs(st.queue[0].t) : rid ? 'Chờ' : 'Trống';
      out += '<div class="slot ' + (q < st.done.length ? 'ok' : rid ? 'busy' : '') + '"><span>' + (rid ? iit(rid, 'big') : '·') + '</span><small>' + lab + '</small></div>';
    }
    out += '</div><div class="row">' + btn('Lấy thành phẩm (' + st.done.length + ')', 'collectM', id, { cls: 'pri', disabled: !st.done.length }) +
      (st.slots < B.MACHINE_SLOTS_MAX ? costBtn('upM', id, L.slotCost(s, id), s, '+1 ô chờ') : '') + '</div>';
    var full = st.queue.length + st.done.length >= st.slots;
    out += m.recipes.map(function (r) {
      var it = item(r.out);
      if (r.lv > s.level) return row(iit(r.out, 'big'), esc(it.name), ic('lock') + ' Cần cấp ' + r.lv, '');
      return row(iit(r.out, 'big'), esc(it.name) + (r.n > 1 ? ' ×' + r.n : ''), inputsHtml(s, r.in) + ' · ' + ic('clock') + ' ' + secs(r.time) + ' · ' + ic('coin') + it.price,
        btn('Làm', 'make', id + '|' + r.id, { cls: 'pri', disabled: full || !L.canMake(s, r) }));
    }).join('');
    return out;
  }

  function panelMenu(s) {
    var st = s.stats;
    return '<div class="stats">' +
      '<div>📅 Ngày <b>' + s.day + '</b> · ' + NT.SEASONS[L.season(s)].name + ' · ' + NT.WEATHER[s.weather].name + '</div>' +
      '<div>⏱ Đã chơi <b>' + Math.floor(s.playTime / 3600) + 'g ' + Math.floor(s.playTime % 3600 / 60) + 'p</b></div>' +
      '<div>💰 Đã kiếm <b>' + fmt(st.earned) + '</b> xu</div>' +
      '<div>📋 Đơn đã giao <b>' + st.orders + '</b> · quá hạn ' + st.fails + '</div>' +
      '<div>🐛 Cây héo vì sâu <b>' + st.withered + '</b> · 🦊 cáo bắt ' + st.foxed + '</div>' +
      '<div>⚠️ Mức nguy hiểm <b>' + Math.round(L.hazard(s) * 100) + '%</b></div></div>' +
      '<div class="row">' + btn('❓ Cách chơi', 'noop', '', { cls: 'pri' }).replace('data-act="noop" data-arg=""', 'data-open="help"') +
      btn(G.settings.music ? '🎵 Nhạc nền: bật' : '🎵 Nhạc nền: tắt', 'music', '', { cls: G.settings.music ? 'on' : '' }) + btn(G.settings.sound ? '🔊 Tiếng động: bật' : '🔇 Tiếng động: tắt', 'sound', '', { cls: G.settings.sound ? 'on' : '' }) + btn('🎯 Về giữa ruộng', 'center', '') + '</div>' +
      '<p class="note">Tiến trình tự lưu trên trình duyệt này mỗi ' + B.AUTOSAVE_SECONDS + ' giây.</p>' +
      btn('Chơi lại từ đầu', 'reset', '', { cls: 'danger' });
  }

  function panelHelp() {
    return '<ul class="help">' +
      '<li><b>Ruộng:</b> chọn hạt ở thanh dưới, rồi <b>chạm hoặc kéo ngón tay</b> qua các ô đất. Một lần chạm sẽ tự làm việc cần làm: gieo (kèm tưới) → tưới khi đất khô 💧 → thu hoạch khi chín ✦ → diệt sâu 🐛 → dọn cây chết.</li>' +
      '<li><b>Đất ướt</b> (màu sẫm) cây mới lớn. Trời mưa tự tưới, hạn hán đất khô rất nhanh. Cây trái mùa (⚠) lớn chậm một nửa.</li>' +
      '<li><b>Vật nuôi:</b> chạm vào chuồng để cho ăn và nhặt sản phẩm. Gà, vịt ăn cám; bò, dê, cừu ăn thức ăn gia súc; ong ăn hoa hướng dương.</li>' +
      '<li><b>Máy:</b> chạm vào máy để chọn món, rồi lấy thành phẩm khi có bong bóng.</li>' +
      '<li><b>Đơn hàng</b> trả nhiều tiền và XP hơn bán chợ. Sau ~10 phút đầu sẽ có hạn chót, sâu bệnh, quạ, cáo, hạn hán và bão.</li>' +
      '<li><b>Tự động hoá</b> (Xây dựng → Tự động): bù nhìn, vòi tưới, chó, người làm thuê, máy phun thuốc, đầu bếp.</li>' +
      '<li><b>Điều khiển:</b> kéo chỗ trống để di chuyển bản đồ, chụm 2 ngón hoặc lăn chuột để phóng to. Máy tính: phím 1–9 chọn hạt, mũi tên/WASD di chuyển, +/− phóng to, O đơn hàng, Q nhiệm vụ, B xây dựng, M chợ, Esc đóng.</li>' +
      '<li><b>Âm thanh:</b> nút 🔊 trên cùng bật/tắt nhanh; vào Menu để bật/tắt riêng nhạc nền và tiếng động. Chạm vào chuồng để nghe tiếng con vật!</li>' +
      '<li>Game chỉ chạy khi đang mở. Tiến trình tự lưu.</li></ul>';
  }
})();
