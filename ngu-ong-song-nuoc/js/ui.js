/* =====================================================================
   NGƯ ÔNG SÔNG NƯỚC — GIAO DIỆN HTML (thanh trên, nút dưới, các bảng)
   ---------------------------------------------------------------------
   Các phần:
   A. Tiện ích (định dạng tiền, giờ)
   B. Thanh trên & thanh dưới (cập nhật mỗi khung hình nếu có thay đổi)
   C. Bảng: Bản đồ, Cửa hàng, Bách khoa, Nhiệm vụ, Cài đặt, Chọn mồi
   D. Thẻ cá vừa câu, thông báo nhỏ (toast)
   ===================================================================== */
(function () {
  var NGO = window.NGO, G = NGO.G;
  var UI = NGO.UI = {};
  var $ = function (id) { return document.getElementById(id); };

  /* ------------------------- A. TIỆN ÍCH ------------------------- */
  UI.fmt = function (n) { return Math.floor(n).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };
  UI.clock = function (h) {
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 10) * 10;
    return (hh < 10 ? '0' : '') + hh + ':' + (mm < 10 ? '0' : '') + mm;
  };
  var PERIOD_ICON = { dawn: '🌅', day: '🌞', dusk: '🌇', night: '🌙' };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ------------------- B. THANH TRÊN & THANH DƯỚI ------------------- */
  var last = {};
  function setText(id, txt) { if (last[id] !== txt) { last[id] = txt; $(id).textContent = txt; } }
  function setHTML(id, html) { if (last[id] !== html) { last[id] = html; $(id).innerHTML = html; } }

  UI.update = function () {
    var s = G.save;
    setText('money', '🪙 ' + UI.fmt(s.money));
    setText('zone-name', NGO.zone().name);
    var p = NGO.period();
    setText('clock', PERIOD_ICON[p] + ' ' + UI.clock(s.clock));
    setText('weather', NGO.WEATHER_ICON[s.weather] + ' ' + NGO.weatherName(s.weather));
    // nút chính
    var lab = '🎣 Thả câu', urgent = false, t = G.target;
    switch (G.fs) {
      case 'charge': lab = '🎯 Thả tay!'; break;
      case 'fly': lab = '…'; break;
      case 'sink': lab = (t && t.state === 'bite') ? '❗ GIẬT!' : '✋ Dừng'; urgent = t && t.state === 'bite'; break;
      case 'wait':
        if (t && t.state === 'bite') { lab = '❗ GIẬT!'; urgent = true; }
        else if (t && (t.state === 'approach' || t.state === 'nibble')) lab = '🤫 Chờ đã…';
        else lab = '↩️ Thu dây';
        break;
      case 'retrieve': lab = '…'; break;
      case 'reel': lab = G.holding ? '💪 Đang kéo' : '👆 Giữ để kéo'; break;
      case 'card': lab = '👍 Tiếp'; break;
    }
    setText('btn-act-label', lab);
    var cls = 'act' + (urgent ? ' urgent' : '') + (G.fs === 'reel' && G.holding ? ' hold' : '');
    if (last.actCls !== cls) { last.actCls = cls; $('btn-act').className = cls; }
    var b = NGO.BAIT_BY_ID[s.bait];
    setHTML('btn-bait', '<span class="ico">' + b.icon + '</span><small>' + esc(b.name) + '</small>');
    var rod = NGO.rod();
    setHTML('rod-info', '<b>' + esc(rod.name) + '</b><small>Bền ' + rod.strength + ' · Dây ' + rod.line + 'm</small>');
    var busy = G.fs === 'reel' || G.fs === 'card';
    if (last.busy !== busy) { last.busy = busy; document.body.classList.toggle('busy', busy); }
  };

  /* ------------------------- C. CÁC BẢNG ------------------------- */
  var current = null;
  UI.isOpen = function () { return !!current; };
  UI.open = function (name, arg) {
    if (G.fs === 'reel') { UI.toast('Đang kéo cá, chưa mở được!'); return; }
    current = name; G.paused = true; G.holding = false;
    if (G.fs === 'charge') NGO.resetLine();
    $('modal').classList.remove('hidden');
    UI.render(arg);
  };
  UI.close = function () {
    current = null; G.paused = false;
    $('modal').classList.add('hidden');
    $('panel').innerHTML = '';
  };
  UI.render = function (arg) {
    var fn = { map: renderMap, shop: renderShop, codex: renderCodex, quest: renderQuest, settings: renderSettings, bait: renderBait }[current];
    if (fn) fn(arg);
  };

  function panel(title, body) {
    $('panel').innerHTML = '<div class="ph"><h2>' + title + '</h2><button class="x" data-close aria-label="Đóng">✕</button></div><div class="pb">' + body + '</div>';
  }

  // ---- Bản đồ ----
  function renderMap() {
    var html = '<p class="muted">Mua phương tiện ở Cửa hàng để tới vùng mới. Càng xa cá càng to, càng khoẻ.</p><div class="list">';
    NGO.ZONES.forEach(function (z) {
      var v = NGO.VEHICLES[z.vehicle], ok = G.save.vehicle >= z.vehicle, here = G.save.zone === z.id;
      var n = NGO.zoneCodexCount(z.id);
      html += '<div class="item' + (here ? ' here' : '') + (ok ? '' : ' locked') + '">' +
        '<div class="ii" style="background:linear-gradient(' + z.water[0] + ',' + z.water[1] + ')">' + (ok ? v.icon : '🔒') + '</div>' +
        '<div class="it"><b>' + (z.id + 1) + '. ' + esc(z.name) + '</b><small>Sâu ' + z.depth + ' m · Bách khoa ' + n + '/11' +
        (ok ? '' : ' · Cần: ' + v.icon + ' ' + esc(v.name)) + '</small></div>' +
        (here ? '<span class="tag">Đang ở đây</span>' : ok ? '<button class="btn" data-travel="' + z.id + '">Đi</button>' : '') + '</div>';
    });
    panel('🗺️ Bản đồ', html + '</div>');
  }

  // ---- Cửa hàng ----
  var shopTab = 'rod';
  function renderShop(tab) {
    if (tab) shopTab = tab;
    var tabs = [['rod', '🎣 Cần câu'], ['bait', '🪱 Mồi'], ['veh', '🛶 Phương tiện'], ['gear', '🎒 Phụ kiện']];
    var html = '<div class="tabs">' + tabs.map(function (t) { return '<button class="' + (t[0] === shopTab ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div><div class="list">';
    var s = G.save;
    function row(kind, id, icon, name, desc, price, extraBtn) {
      var owned = NGO.owns(kind, id), can = NGO.canBuy(kind, id);
      var btn = extraBtn || (owned ? '<span class="tag">Đã có</span>' :
        '<button class="btn buy" ' + (can ? '' : 'disabled') + ' data-buy="' + kind + ':' + id + '">🪙 ' + UI.fmt(price) + '</button>');
      return '<div class="item' + (owned ? ' owned' : '') + '"><div class="ii">' + icon + '</div><div class="it"><b>' + esc(name) + '</b><small>' + desc + '</small></div>' + btn + '</div>';
    }
    if (shopTab === 'rod') {
      NGO.RODS.forEach(function (r) {
        var owned = NGO.owns('rod', r.id);
        var extra = owned ? (s.rod === r.id ? '<span class="tag on">Đang dùng</span>' : '<button class="btn" data-userod="' + r.id + '">Dùng</button>') : null;
        html += row('rod', r.id, '<i class="rodico" style="background:' + r.color + '"></i>', r.name,
          'Độ bền dây <b>' + r.strength + '</b> · Cuốn ' + r.reel + ' m/s · Dài ' + r.line + ' m', r.price, extra);
      });
      html += '<p class="muted">Độ bền dây càng cao thì cá khoẻ càng khó làm đứt dây.</p>';
    } else if (shopTab === 'bait') {
      NGO.BAITS.forEach(function (b) {
        var owned = NGO.owns('bait', b.id);
        var extra = owned ? (s.bait === b.id ? '<span class="tag on">Đang dùng</span>' : '<button class="btn" data-usebait="' + b.id + '">Dùng</button>') : null;
        html += row('bait', b.id, b.icon, b.name, esc(b.desc) + ' <i>(mua 1 lần, dùng mãi)</i>', b.price, extra);
      });
    } else if (shopTab === 'veh') {
      NGO.VEHICLES.forEach(function (v) {
        if (v.id === 0) return;
        var z = NGO.ZONES.filter(function (z) { return z.vehicle === v.id; })[0];
        var desc = 'Mở vùng: <b>' + esc(z.name) + '</b>' + (v.id > s.vehicle + 1 ? ' · Cần mua ' + esc(NGO.VEHICLES[v.id - 1].name) + ' trước' : '');
        html += row('veh', v.id, v.icon, v.name, desc, v.price);
      });
    } else {
      NGO.GEAR.forEach(function (g) { html += row('gear', g.id, g.icon, g.name, esc(g.desc), g.price); });
    }
    panel('🛒 Cửa hàng <span class="money">🪙 ' + UI.fmt(s.money) + '</span>', html + '</div>');
  }

  // ---- Bách khoa cá ----
  var codexZone = 0;
  function condText(f) {
    var t = [];
    if (f.time !== 'all') t.push(NGO.TIME_NAME[f.time]);
    if (f.weather !== 'all') t.push(f.zone === 5 ? { sun: 'Trời nắng', rain: 'Tuyết rơi', storm: 'Bão tuyết' }[f.weather] : NGO.WEATHER_NAME[f.weather]);
    t.push(f.depth[0] >= 0.6 ? 'Sát đáy' : f.depth[1] <= 0.6 ? 'Gần mặt nước' : 'Mọi tầng nước');
    return t.join(' · ');
  }
  function renderCodex(zid) {
    if (zid !== undefined) codexZone = +zid;
    var total = NGO.zoneCodexCount(-1);
    var html = '<div class="tabs">' + NGO.ZONES.map(function (z) {
      var n = NGO.zoneCodexCount(z.id);
      return '<button class="' + (z.id === codexZone ? 'on' : '') + '" data-czone="' + z.id + '">' + (z.id + 1) + ' <small>' + n + '/11</small></button>';
    }).join('') + '</div><p class="muted"><b>' + esc(NGO.ZONES[codexZone].name) + '</b> · Đã câu ' + total + '/66 loài. Cá dài từ 90% cỡ tối đa được 👑 Kỷ lục.</p><div class="grid">';
    NGO.FISH.filter(function (f) { return f.zone === codexZone; }).forEach(function (f) {
      var rec = G.save.codex[f.id], legend = f.rarity === 5;
      var locked = legend && !NGO.legendUnlocked(f.zone);
      var baits = f.baits.map(function (b) { return NGO.BAIT_BY_ID[b].icon; }).join('');
      html += '<div class="card' + (rec ? ' got' : '') + (legend ? ' legend' : '') + '">' +
        '<canvas width="120" height="64" data-fish="' + f.id + '" data-got="' + (rec ? 1 : 0) + '"></canvas>' +
        '<b style="color:' + NGO.RARITY_DARK[f.rarity] + '">' + (rec ? esc(f.name) : '???') + '</b>' +
        '<small>' + NGO.RARITY_NAME[f.rarity] + ' · ' + f.min + '–' + f.max + ' cm</small>' +
        (rec ? '<small>Đã câu ' + rec.n + ' · Dài nhất ' + rec.max + ' cm' + (rec.max >= f.min + (f.max - f.min) * NGO.BAL.RECORD_FRAC ? ' 👑' : '') + '</small>' : '') +
        '<small class="cond">' + (locked ? '🔒 Câu đủ 10 loài của vùng để gặp cá này' : esc(condText(f)) + ' · Mồi ' + baits) + '</small></div>';
    });
    panel('📖 Bách khoa cá', html + '</div>');
    // vẽ cá vào các ô
    var cards = $('panel').querySelectorAll('canvas[data-fish]');
    for (var i = 0; i < cards.length; i++) {
      var cv = cards[i], c = cv.getContext('2d'), sp = NGO.FISH_BY_ID[cv.getAttribute('data-fish')];
      var got = cv.getAttribute('data-got') === '1';
      var len = sp.shape === 'dai' ? 104 : sp.shape === 'muc' ? 92 : 84;
      if (!got) { c.globalAlpha = 1; }
      NGO.R.drawFish(c, sp, 62, 32, len, 1, 0.3, got ? 'color' : 'shadow');
    }
  }

  // ---- Nhiệm vụ ----
  function renderQuest() {
    var done = G.save.quest.done.length, act = NGO.activeQuests();
    var html = '<p class="muted">Giúp dân làng để nhận thưởng. Đã xong ' + done + '/' + NGO.QUESTS.length + ' nhiệm vụ.</p><div class="list">';
    if (!act.length) html += '<div class="item"><div class="ii">🏆</div><div class="it"><b>Bạn đã giúp cả làng!</b><small>Hãy săn hết cá huyền thoại và cá kỷ lục nhé.</small></div></div>';
    act.forEach(function (i) {
      var Q = NGO.QUESTS[i], p = Math.min(Q.n, NGO.questProgress(i));
      html += '<div class="item quest"><div class="ii">🧑‍🌾</div><div class="it"><b>' + esc(Q.who) + ': ' + esc(Q.text) + '</b>' +
        '<div class="bar"><i style="width:' + Math.round(p / Q.n * 100) + '%"></i><span>' + p + '/' + Q.n + '</span></div></div>' +
        '<span class="tag">🪙 ' + UI.fmt(Q.reward) + '</span></div>';
    });
    panel('📜 Nhiệm vụ', html + '</div>');
  }

  // ---- Cài đặt ----
  var resetArm = false;
  function renderSettings() {
    var s = G.save, st = s.stats;
    var h = Math.floor(st.playSec / 3600), m = Math.floor(st.playSec % 3600 / 60);
    var html = '<div class="list">' +
      '<div class="item"><div class="ii">🔊</div><div class="it"><b>Âm thanh</b></div><button class="btn" data-toggle="sound">' + (s.settings.sound ? 'Bật' : 'Tắt') + '</button></div>' +
      '<div class="item"><div class="ii">💡</div><div class="it"><b>Chữ gợi ý trên màn hình</b></div><button class="btn" data-toggle="hints">' + (s.settings.hints === false ? 'Tắt' : 'Bật') + '</button></div>' +
      '</div><h3>Thành tích</h3><div class="stats">' +
      '<div>🐟 Cá đã câu<b>' + UI.fmt(st.caught) + '</b></div><div>📖 Bách khoa<b>' + NGO.zoneCodexCount(-1) + '/66</b></div>' +
      '<div>👑 Cá kỷ lục<b>' + st.records + '</b></div><div>💨 Cá thoát<b>' + st.escaped + '</b></div>' +
      '<div>🪙 Tổng tiền kiếm<b>' + UI.fmt(st.earned) + '</b></div><div>⏱️ Thời gian chơi<b>' + h + ' giờ ' + m + ' phút</b></div></div>' +
      '<h3>Phím tắt (máy tính)</h3><p class="muted">Space/Enter: câu · B: đổi mồi · M: bản đồ · S: cửa hàng · C: bách khoa · Q: nhiệm vụ · W: chờ · Esc: đóng</p>' +
      '<button class="btn danger" data-reset>' + (resetArm ? 'Bấm lần nữa để XOÁ HẾT' : 'Chơi lại từ đầu') + '</button>';
    panel('⚙️ Cài đặt', html);
  }

  // ---- Chọn mồi ----
  function renderBait() {
    var zid = G.save.zone, html = '<p class="muted">Mỗi loài cá thích mồi khác nhau. Cá ở vùng này thích:</p><div class="list">';
    G.save.baits.forEach(function (bid) {
      var b = NGO.BAIT_BY_ID[bid];
      var fans = NGO.FISH.filter(function (f) { return f.zone === zid && f.baits.indexOf(bid) >= 0 && (f.rarity < 5 || NGO.legendUnlocked(zid)); })
        .map(function (f) { return G.save.codex[f.id] ? f.name : '???'; });
      html += '<div class="item' + (G.save.bait === bid ? ' here' : '') + '"><div class="ii">' + b.icon + '</div><div class="it"><b>' + esc(b.name) + '</b><small>' +
        (fans.length ? esc(fans.join(', ')) : 'Không có cá nào ở đây thích mồi này') + '</small></div>' +
        (G.save.bait === bid ? '<span class="tag on">Đang dùng</span>' : '<button class="btn" data-usebait="' + bid + '">Dùng</button>') + '</div>';
    });
    var notOwned = NGO.BAITS.filter(function (b) { return !NGO.owns('bait', b.id); }).length;
    if (notOwned) html += '<p class="muted">Còn ' + notOwned + ' loại mồi nữa ở <a href="#" data-goshop="bait">Cửa hàng</a>.</p>';
    panel('🪱 Chọn mồi', html + '</div>');
  }

  // Bấm trong bảng
  function onPanelClick(e) {
    var el = e.target.closest('[data-close],[data-travel],[data-buy],[data-tab],[data-czone],[data-userod],[data-usebait],[data-toggle],[data-reset],[data-goshop]');
    if (!el) return;
    e.preventDefault();
    NGO.A.unlock();
    if (el.hasAttribute('data-close')) return UI.close();
    if (el.hasAttribute('data-travel')) { NGO.travel(+el.getAttribute('data-travel')); return UI.close(); }
    if (el.hasAttribute('data-buy')) {
      var p = el.getAttribute('data-buy').split(':');
      if (NGO.buy(p[0], p[1])) {
        NGO.A.buy();
        var it = NGO.itemOf(p[0], p[1]);
        UI.toast('Đã mua ' + (it.icon || '🎣') + ' ' + it.name + '!', 'good');
        if (p[0] === 'veh') UI.toast('Mở <b>Bản đồ</b> để tới vùng mới!', 'info');
      }
      return UI.render();
    }
    if (el.hasAttribute('data-tab')) return renderShop(el.getAttribute('data-tab'));
    if (el.hasAttribute('data-czone')) return renderCodex(el.getAttribute('data-czone'));
    if (el.hasAttribute('data-userod')) { NGO.selectRod(+el.getAttribute('data-userod')); return UI.render(); }
    if (el.hasAttribute('data-usebait')) { NGO.selectBait(el.getAttribute('data-usebait')); return current === 'bait' ? UI.close() : UI.render(); }
    if (el.hasAttribute('data-goshop')) { current = 'shop'; return renderShop(el.getAttribute('data-goshop')); }
    if (el.hasAttribute('data-toggle')) {
      var k = el.getAttribute('data-toggle'), st = G.save.settings;
      if (k === 'sound') st.sound = !st.sound;
      if (k === 'hints') st.hints = st.hints === false ? true : false;
      NGO.R.showHints = st.hints !== false;
      NGO.saveGame(); return UI.render();
    }
    if (el.hasAttribute('data-reset')) {
      if (!resetArm) { resetArm = true; return UI.render(); }
      resetArm = false; NGO.resetGame(); UI.close(); UI.toast('Đã bắt đầu lại từ đầu.', 'info');
    }
  }

  /* ------------------- D. THẺ CÁ & THÔNG BÁO ------------------- */
  UI.showCard = function (c) {
    var sp = c.sp, el = $('card');
    var tags = '';
    if (c.isNew) tags += '<span class="badge new">LOÀI MỚI!</span>';
    if (c.record) tags += '<span class="badge rec">👑 KỶ LỤC</span>';
    if (c.best) tags += '<span class="badge best">To nhất của bạn</span>';
    el.innerHTML = '<div class="cardbox r' + sp.rarity + '">' +
      '<div class="rar" style="background:' + NGO.RARITY_DARK[sp.rarity] + '">' + NGO.RARITY_NAME[sp.rarity] + '</div>' +
      '<canvas id="card-cv" width="300" height="150"></canvas>' +
      '<h2>' + esc(sp.name) + '</h2><div class="tags">' + tags + '</div>' +
      '<div class="nums"><div>📏<b>' + c.cm.toFixed(1) + ' cm</b></div><div>⚖️<b>' + (c.kg < 1 ? Math.round(c.kg * 1000) + ' g' : c.kg.toFixed(c.kg < 10 ? 2 : 1) + ' kg') + '</b></div>' +
      '<div>🪙<b>+' + UI.fmt(c.price) + '</b></div></div>' +
      (c.bonus ? '<div class="bonus">Thưởng loài mới: +' + UI.fmt(c.bonus) + ' 🪙</div>' : '') +
      '<button class="btn big" data-cardok>👍 Tuyệt vời!</button></div>';
    el.classList.remove('hidden');
    var cv = $('card-cv'), ctx = cv.getContext('2d');
    var t0 = performance.now();
    (function anim() {
      if (el.classList.contains('hidden') || !document.getElementById('card-cv')) return;
      var t = (performance.now() - t0) / 1000;
      ctx.clearRect(0, 0, 300, 150);
      var len = sp.shape === 'dai' ? 250 : sp.shape === 'muc' ? 220 : 200;
      NGO.R.drawFish(ctx, sp, 150, 75 + Math.sin(t * 3) * 4, len, 1, t * 0.6, 'color');
      requestAnimationFrame(anim);
    })();
  };
  UI.hideCard = function () { $('card').classList.add('hidden'); $('card').innerHTML = ''; };

  UI.toast = function (html, type) {
    var box = $('toasts'), d = document.createElement('div');
    d.className = 'toast ' + (type || '');
    d.innerHTML = html;
    box.appendChild(d);
    while (box.children.length > 4) box.removeChild(box.firstChild);
    setTimeout(function () { d.classList.add('out'); }, 2600);
    setTimeout(function () { if (d.parentNode) d.parentNode.removeChild(d); }, 3100);
  };

  UI.init = function () {
    $('panel').addEventListener('click', onPanelClick);
    $('modal').addEventListener('click', function (e) { if (e.target.id === 'modal') UI.close(); });
    $('card').addEventListener('click', function () { NGO.dismissCard(); });
    var btns = document.querySelectorAll('[data-open]');
    for (var i = 0; i < btns.length; i++) btns[i].addEventListener('click', function (e) {
      NGO.A.unlock(); UI.open(this.getAttribute('data-open'));
    });
    $('btn-bait').addEventListener('click', function () { NGO.A.unlock(); UI.open('bait'); });
    $('btn-wait').addEventListener('click', function () { UI.wait(); });
  };

  UI.wait = function () {
    if (G.fs === 'reel' || G.fs === 'card' || G.paused) return;
    NGO.waitHours();
    var s = G.save;
    UI.toast('⏩ Đã chờ tới ' + UI.clock(s.clock) + ' · ' + NGO.PERIOD_NAME[NGO.period()] + ' · ' + NGO.WEATHER_ICON[s.weather] + ' ' + NGO.weatherName(s.weather), 'info');
  };
})();
