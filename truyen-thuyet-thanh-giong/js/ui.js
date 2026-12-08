/* =====================================================================
   GIAO DIỆN: thanh trạng thái, hộp thoại, menu, bản đồ, màn hình chính
   ===================================================================== */
'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var UI = TG.UI = {
    queue: [], cur: null, menuOpen: false, tab: 'items', shakeT: 0, lastHud: '', game: null,
  };

  /* ---------- API cho game ---------- */
  UI.api = {
    toast: function (m) { UI.toast(m); },
    dialog: function (d) { UI.queue.push(d); if (!UI.cur) UI.nextDialog(); },
    banner: function (t) { UI.banner(t); },
    hud: function () { UI.hud(); },
    sfx: function (n) { TG.Audio.sfx(n); },
    bossBar: function (name, f) { UI.bossBar(name, f); },
    onEnding: function () { UI.ending(); },
    onDeath: function (lost) { UI.toast('Gióng ngất đi… ' + (lost ? 'Đánh rơi ' + lost + ' xu.' : ''), 2200); },
    shake: function (t) { UI.shakeT = Math.max(UI.shakeT, t); },
  };
  UI.blocking = function () { return !!UI.cur || UI.menuOpen; };

  /* ---------- Thông báo nhỏ ---------- */
  UI.toast = function (msg, ms) {
    var el = document.createElement('div');
    el.className = 'toast'; el.textContent = msg;
    $('toasts').appendChild(el);
    while ($('toasts').children.length > 3) $('toasts').removeChild($('toasts').firstChild);
    setTimeout(function () { el.classList.add('out'); }, (ms || 2600));
    setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, (ms || 2600) + 400);
  };
  UI.banner = function (t) {
    var el = $('banner');
    el.textContent = t;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
  };
  UI.bossBar = function (name, f) {
    var el = $('bossbar');
    if (!name) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    $('bossname').textContent = name;
    $('bossfill').style.width = Math.max(0, f * 100) + '%';
  };

  /* ---------- Thanh trạng thái ---------- */
  UI.hud = function () {
    var g = UI.game; if (!g) return;
    var s = g.save, room = g.room;
    var inD = room && room.map !== 'ow';
    var key = [s.hp, s.hearts, s.coins, s.sel, inD ? (s.keys[room.map] || 0) : -1, inD ? s.bosskey[room.map] : 0, s.potions, s.bottles, Object.keys(s.items).length].join('|');
    if (key === UI.lastHud) return;
    UI.lastHud = key;
    // tim
    var h = '';
    for (var i = 0; i < s.hearts; i++) {
      var v = Math.max(0, Math.min(2, s.hp - i * 2));
      h += '<i class="ht h' + v + '"></i>';
    }
    $('hearts').innerHTML = h;
    var info = '<span class="chip"><img src="' + TG.iconURL.coin + '">' + s.coins + '</span>';
    if (s.bottles) info += '<span class="chip"><img src="' + TG.iconURL.potion + '">' + s.potions + '/' + s.bottles + '</span>';
    if (inD) {
      info += '<span class="chip"><img src="' + TG.iconURL.key + '">' + (s.keys[room.map] || 0) + '</span>';
      if (s.bosskey[room.map]) info += '<span class="chip"><img src="' + TG.iconURL.bosskey + '"></span>';
    }
    $('hudinfo').innerHTML = info;
    var slot = $('slot');
    if (s.sel && s.items[s.sel]) slot.innerHTML = '<img src="' + TG.iconURL[s.sel] + '"><b>K</b>';
    else slot.innerHTML = '<span class="empty">—</span><b>K</b>';
    var bi = $('btn-item');
    if (bi) bi.innerHTML = s.sel && s.items[s.sel] ? '<img src="' + TG.iconURL[s.sel] + '">' : 'Đồ';
  };

  /* ---------- Hộp thoại ---------- */
  UI.nextDialog = function () {
    UI.cur = UI.queue.shift() || null;
    var box = $('dialog');
    if (!UI.cur) { box.classList.add('hidden'); return; }
    UI.cur.page = 0;
    box.classList.remove('hidden');
    TG.Input.clear();
    UI.showPage();
  };
  UI.showPage = function () {
    var d = UI.cur, box = $('dialog');
    var icon = d.icon && TG.iconURL[d.icon] ? '<img class="dicon" src="' + TG.iconURL[d.icon] + '">' : '';
    var last = d.page >= d.lines.length - 1;
    var html = '<div class="dname">' + icon + (d.title || '') + '</div><div class="dtext" id="dtext"></div>';
    if (last && d.choices && d.choices.length) {
      html += '<div class="dchoices">';
      d.choices.forEach(function (c, i) { html += '<button class="dbtn" data-i="' + i + '">' + (i + 1) + '. ' + c.label + '</button>'; });
      html += '</div>';
    } else html += '<div class="dnext">▼</div>';
    box.innerHTML = html;
    d.full = d.lines[d.page] || '';
    d.shown = 0;
    d.sel = 0;
    Array.prototype.forEach.call(box.querySelectorAll('.dbtn'), function (b) {
      b.addEventListener('click', function (e) { e.stopPropagation(); UI.choose(+b.getAttribute('data-i')); });
    });
    UI.markChoice();
  };
  UI.markChoice = function () {
    var bs = $('dialog').querySelectorAll('.dbtn');
    Array.prototype.forEach.call(bs, function (b, i) { b.classList.toggle('sel', i === UI.cur.sel); });
  };
  UI.choose = function (i) {
    var d = UI.cur; if (!d || !d.choices) return;
    var c = d.choices[i]; if (!c) return;
    TG.Audio.sfx('menu');
    UI.nextDialog();
    if (c.act) c.act();
    if (d.done) d.done();
    UI.hud();
  };
  UI.advance = function () {
    var d = UI.cur; if (!d) return;
    if (d.shown < d.full.length) { d.shown = d.full.length; $('dtext').textContent = d.full; return; }
    if (d.page < d.lines.length - 1) { d.page++; UI.showPage(); TG.Audio.sfx('tick'); return; }
    if (d.choices && d.choices.length) { UI.choose(d.sel); return; }
    UI.nextDialog();
    if (d.done) d.done();
  };
  UI.updateDialog = function (dt) {
    var d = UI.cur, I = TG.Input;
    if (d.shown < d.full.length) {
      d.shown = Math.min(d.full.length, d.shown + dt * 60);
      var el = $('dtext'); if (el) el.textContent = d.full.slice(0, Math.floor(d.shown));
    }
    var dir = I.dirPressed();
    if (d.choices && (dir === 'up' || dir === 'down') && d.page >= d.lines.length - 1) {
      d.sel = (d.sel + (dir === 'down' ? 1 : d.choices.length - 1)) % d.choices.length; UI.markChoice(); TG.Audio.sfx('menu');
    }
    if (d.choices && d.page >= d.lines.length - 1 && d.shown >= d.full.length) {
      if (I.take('c1')) return UI.choose(0); if (I.take('c2')) return UI.choose(1); if (I.take('c3')) return UI.choose(2);
    }
    if (I.takeOk()) UI.advance();
    I.take('item'); I.take('menu');
  };

  /* ---------- Menu ---------- */
  UI.openMenu = function (tab) {
    UI.menuOpen = true; UI.tab = tab || UI.tab || 'items';
    $('menu').classList.remove('hidden');
    TG.Input.clear();
    TG.Audio.sfx('menu');
    UI.renderMenu();
  };
  UI.closeMenu = function () {
    UI.menuOpen = false;
    $('menu').classList.add('hidden');
    TG.Input.clear();
    if (UI.game) UI.game.autosave();
  };
  var TABS = [['items', 'Túi đồ'], ['map', 'Bản đồ'], ['quests', 'Nhiệm vụ'], ['sys', 'Hệ thống']];
  UI.renderMenu = function () {
    var g = UI.game, s = g.save, m = $('menu');
    var html = '<div class="tabs">';
    TABS.forEach(function (t) { html += '<button class="tab' + (UI.tab === t[0] ? ' on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; });
    html += '<button class="tab close" data-close="1">✕</button></div><div class="mbody">';
    if (UI.tab === 'items') {
      html += '<div class="goal"><b>Mục tiêu:</b> ' + TG.mainGoal(s) + '</div><div class="igrid">';
      ['non', 'den', 'giay', 'gang', 'phao', 'roi', 'giap', 'ngua'].forEach(function (id) {
        var has = s.items[id], I = TG.ITEMS[id];
        html += '<div class="icell' + (has ? '' : ' no') + (s.sel === id ? ' sel' : '') + '" data-item="' + id + '">' +
          (has ? '<img src="' + TG.iconURL[id] + '"><span>' + I.name + '</span>' : '<div class="q">?</div><span>???</span>') + '</div>';
      });
      html += '</div><div class="stats">';
      html += '<div><img src="' + TG.iconURL.heart + '"> ' + s.hearts + ' tim · Mảnh tim ' + s.pieces + '/4 (đã tìm ' + s.piecesTotal + '/' + TG.TOTAL_HEART_PIECES + ')</div>';
      html += '<div><img src="' + TG.iconURL.iron + '"> Mảnh Sắt Thần: ' + s.iron + '/6</div>';
      html += '<div><img src="' + TG.iconURL.staff + '"> ' + (s.items.roi ? 'Roi Sắt' : 'Gậy Tre') + ' · độ sắc +' + s.staffLv + ' · sát thương ' + g.staffDmg() + '</div>';
      html += '<div><img src="' + TG.iconURL.potion + '"> Bình thuốc: ' + s.potions + '/' + s.bottles + ' · <img src="' + TG.iconURL.coin + '"> ' + s.coins + ' xu</div>';
      html += '</div><div class="hint">Chạm vào bảo vật (Nón Lá, Đèn Dầu, Giày Cỏ) để chọn dùng với nút ĐỒ.</div>';
      if (g.selItemInfo) html += '';
    } else if (UI.tab === 'map') {
      html += '<canvas id="mapcv" width="544" height="352"></canvas><div class="maplegend" id="maplegend"></div>';
    } else if (UI.tab === 'quests') {
      var log = TG.questLog(s);
      if (!log.length) html += '<p class="hint">Chưa nhận nhiệm vụ nào. Hãy nói chuyện với dân làng (bấm nút ĐÁNH khi đứng trước họ).</p>';
      log.forEach(function (q) {
        html += '<div class="quest' + (q.done ? ' done' : '') + '"><b>' + q.name + '</b> <small>(' + q.giver + ')</small><br>' + q.prog + '</div>';
      });
      var total = TG.QUEST_ORDER.length, done = log.filter(function (q) { return q.done; }).length;
      html += '<p class="hint">Hoàn thành ' + done + '/' + total + ' nhiệm vụ.</p>';
    } else if (UI.tab === 'sys') {
      var inD = g.room.map !== 'ow';
      var tm = Math.floor(s.stats.time / 60);
      html += '<div class="sysrow"><button class="mbtn" data-sys="sfx">Âm thanh: ' + (TG.Audio.sfxOn ? 'BẬT' : 'TẮT') + '</button>' +
        '<button class="mbtn" data-sys="music">Nhạc nền: ' + (TG.Audio.musicOn ? 'BẬT' : 'TẮT') + '</button></div>';
      html += '<div class="sysrow">';
      if (!inD) html += '<button class="mbtn" data-sys="home">🏠 Về Làng Phù Đổng</button>';
      else html += '<button class="mbtn" data-sys="exit">🚪 Ra cửa hang</button>';
      html += '<button class="mbtn" data-sys="title">Lưu &amp; về màn hình chính</button></div>';
      html += '<p class="hint">Thời gian chơi: ' + Math.floor(tm / 60) + ' giờ ' + (tm % 60) + ' phút · Ngất đi: ' + s.stats.deaths + ' lần · Quái đã hạ: ' + s.stats.kills + '</p>';
      html += '<div class="help"><b>Cách chơi</b><br>Máy tính: Mũi tên/WASD đi · J hoặc Space: đánh, nói chuyện, mở rương · K: dùng bảo vật · L: đổi bảo vật · Esc: menu · M: bản đồ.<br>Điện thoại: kéo bên trái để đi · nút ⚔ đánh · nút ĐỒ dùng bảo vật · nút ⇄ đổi bảo vật.<br>Đi thẳng vào cửa khoá để mở bằng chìa. Đẩy khối đá lên nút nhấn. Trò chơi tự lưu.</div>';
    }
    html += '</div>';
    m.innerHTML = html;
    Array.prototype.forEach.call(m.querySelectorAll('[data-tab]'), function (b) { b.onclick = function () { UI.tab = b.getAttribute('data-tab'); TG.Audio.sfx('menu'); UI.renderMenu(); }; });
    var cl = m.querySelector('[data-close]'); if (cl) cl.onclick = function () { UI.closeMenu(); };
    Array.prototype.forEach.call(m.querySelectorAll('[data-item]'), function (b) {
      b.onclick = function () {
        var id = b.getAttribute('data-item');
        if (s.items[id] && TG.ITEMS[id].active) { s.sel = id; TG.Audio.sfx('tick'); UI.hud(); UI.renderMenu(); }
        else if (s.items[id]) UI.toast(TG.ITEMS[id].name + ': ' + TG.ITEMS[id].desc, 3500);
      };
    });
    Array.prototype.forEach.call(m.querySelectorAll('[data-sys]'), function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-sys');
        if (a === 'sfx') { TG.Audio.sfxOn = !TG.Audio.sfxOn; TG.Audio.applySettings(); TG.saveSettings({ sfx: TG.Audio.sfxOn, music: TG.Audio.musicOn }); }
        if (a === 'music') { TG.Audio.musicOn = !TG.Audio.musicOn; TG.Audio.applySettings(); TG.saveSettings({ sfx: TG.Audio.sfxOn, music: TG.Audio.musicOn }); }
        if (a === 'home') { UI.closeMenu(); var st = TG.START; g.trans = { t: 0, dur: 0.5, fade: true }; g.enterRoom('ow', st.rx + ',' + st.ry, null, st.x * 16 + 8, st.y * 16 + 8, 's'); g.autosave(); return; }
        if (a === 'exit') {
          if (g.boss) { UI.toast('Không thể rời đi khi đang đánh trùm!'); return; }
          UI.closeMenu(); var P = TG.parseDungeon(g.room.map); g.trans = { t: 0, dur: 0.5, fade: true }; g.enterRoom(g.room.map, P.entrance, null, 8 * 16 + 8, 8 * 16 + 8, 'n'); g.autosave(); return;
        }
        if (a === 'title') { UI.closeMenu(); g.autosave(); TG.Main.toTitle(); return; }
        UI.renderMenu();
      };
    });
    if (UI.tab === 'map') UI.drawMap();
  };
  UI.updateMenu = function () {
    var I = TG.Input;
    if (I.take('menu') || I.take('map') && UI.tab === 'map') { UI.closeMenu(); return; }
    var d = I.dirPressed();
    if (d === 'left' || d === 'right') {
      var i = TABS.findIndex(function (t) { return t[0] === UI.tab; });
      i = (i + (d === 'right' ? 1 : TABS.length - 1)) % TABS.length;
      UI.tab = TABS[i][0]; TG.Audio.sfx('menu'); UI.renderMenu();
    }
    if (I.take('swap') && UI.game) { UI.game.swapItem(); UI.renderMenu(); }
    I.take('atk'); I.take('item'); I.take('ok');
  };

  /* ---------- Bản đồ ---------- */
  UI.drawMap = function () {
    var g = UI.game, s = g.save, cv = $('mapcv'); if (!cv) return;
    var c = cv.getContext('2d');
    c.fillStyle = '#e8dcc0'; c.fillRect(0, 0, cv.width, cv.height);
    var room = g.room, leg = '';
    if (room.map === 'ow') {
      var cw = 62, ch = 50, ox = (cv.width - cw * 8) / 2, oy = (cv.height - ch * 6) / 2;
      for (var y = 0; y < 6; y++) for (var x = 0; x < 8; x++) {
        var r = TG.cellRegion(x, y); if (!r) continue;
        var vis = s.visited['ow:' + x + ',' + y];
        c.fillStyle = vis ? TG.REGIONS[r].color : '#cbbd9e';
        c.fillRect(ox + x * cw + 2, oy + y * ch + 2, cw - 4, ch - 4);
        if (vis) {
          var f = TG.FEATURES[x + ',' + y];
          if (f && f.dungeon) {
            var done = s.bossDone[f.dungeon];
            c.fillStyle = done ? '#2e7d32' : '#4a2b1a'; c.beginPath(); c.arc(ox + x * cw + cw / 2, oy + y * ch + ch / 2, 9, Math.PI, 0); c.fill();
            c.fillRect(ox + x * cw + cw / 2 - 9, oy + y * ch + ch / 2, 18, 6);
            if (done) { c.fillStyle = '#fff'; c.font = 'bold 12px sans-serif'; c.textAlign = 'center'; c.fillText('✓', ox + x * cw + cw / 2, oy + y * ch + ch / 2 + 4); }
          }
          if (TG.SAFE_SCREENS[x + ',' + y]) { c.fillStyle = '#b23a2e'; c.fillRect(ox + x * cw + 10, oy + y * ch + 12, 14, 10); c.fillRect(ox + x * cw + 36, oy + y * ch + 26, 14, 10); }
        }
        // đường nối
        c.fillStyle = vis ? '#f5ecd5' : '#bfb193';
        if (TG.owLinked(x, y, 'e')) c.fillRect(ox + x * cw + cw - 4, oy + y * ch + ch / 2 - 4, 8, 8);
        if (TG.owLinked(x, y, 's')) c.fillRect(ox + x * cw + cw / 2 - 4, oy + y * ch + ch - 4, 8, 8);
      }
      if (Math.floor(g.time * 3) % 2 === 0 || true) {
        c.fillStyle = '#e53935'; c.beginPath();
        c.arc(ox + room.rx * cw + g.player.x / TG.W * cw, oy + room.ry * ch + g.player.y / TG.H * ch, 5, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke();
      }
      leg = '<b>' + TG.REGIONS[room.region].name + '</b> · Chấm đỏ là bạn. Cửa hang có dấu ✓ là đã hạ trùm.';
    } else {
      var P = TG.parseDungeon(room.map), D = TG.DUNGEONS[room.map];
      var maxX = 0, maxY = 0;
      for (var k in P.rooms) { maxX = Math.max(maxX, P.rooms[k].cx); maxY = Math.max(maxY, P.rooms[k].cy); }
      var w = 80, h = 56, ox2 = (cv.width - w * (maxX + 1)) / 2, oy2 = (cv.height - h * (maxY + 1)) / 2;
      for (k in P.rooms) {
        var rm = P.rooms[k], vis2 = s.visited[room.map + ':' + k];
        var isBoss = rm.type === 'b';
        if (!vis2 && !isBoss) continue;
        var rx = ox2 + rm.cx * w, ry = oy2 + rm.cy * h;
        c.fillStyle = vis2 ? '#8d7b68' : '#b9a98e';
        c.fillRect(rx + 4, ry + 4, w - 8, h - 8);
        for (var dir in rm.doors) {
          var dd = rm.doors[dir]; if (dd.to === 'out') continue;
          c.fillStyle = dd.kind === 'L' ? '#ffb300' : dd.kind === 'X' ? '#e53935' : '#d7ccb5';
          if (dir === 'e') c.fillRect(rx + w - 6, ry + h / 2 - 5, 12, 10);
          if (dir === 's') c.fillRect(rx + w / 2 - 5, ry + h - 6, 10, 12);
        }
        c.font = 'bold 18px sans-serif'; c.textAlign = 'center'; c.fillStyle = '#fff';
        if (isBoss) c.fillText(s.bossDone[room.map] ? '✓' : '☠', rx + w / 2, ry + h / 2 + 6);
        else if (rm.type === 'i' && !s.items[D.item]) c.fillText('★', rx + w / 2, ry + h / 2 + 6);
        if (k === room.key) { c.fillStyle = '#e53935'; c.beginPath(); c.arc(rx + 4 + (w - 8) * g.player.x / TG.W, ry + 4 + (h - 8) * g.player.y / TG.H, 6, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); }
      }
      leg = '<b>' + D.name + '</b> · Chìa nhỏ: ' + (s.keys[room.map] || 0) + (s.bosskey[room.map] ? ' · Đã có Chìa Khoá Lớn' : '') + ' · ☠ phòng trùm, ★ bảo vật. Cửa vàng = cửa khoá.';
    }
    $('maplegend').innerHTML = leg;
  };

  /* ---------- Màn hình chính ---------- */
  UI.showTitle = function () {
    var t = $('title');
    t.classList.remove('hidden');
    var has = TG.hasSave();
    var html = '<div class="tbox"><canvas id="titlecv" width="480" height="300"></canvas>' +
      '<h1>Truyền Thuyết<br><span>Thánh Gióng</span></h1>' +
      '<p class="sub">Phiêu lưu qua 6 vùng đất, 6 hang động. Tìm 6 Mảnh Sắt Thần để rèn Ngựa Sắt, Roi Sắt, Áo Giáp Sắt và đánh tan giặc Ân!</p><div class="tbtns">';
    if (has) html += '<button class="big" id="t-cont">▶ Chơi tiếp</button>';
    html += '<button class="big' + (has ? ' alt' : '') + '" id="t-new">' + (has ? 'Chơi lại từ đầu' : '▶ Bắt đầu') + '</button></div>' +
      '<p class="keys">Máy tính: Mũi tên/WASD đi · J/Space đánh · K bảo vật · L đổi · Esc menu<br>Điện thoại: kéo nửa trái để đi, bấm nút bên phải</p></div>';
    t.innerHTML = html;
    UI.drawTitleArt();
    if (has) $('t-cont').onclick = function () { TG.Audio.unlock(); TG.Main.start(false); };
    $('t-new').onclick = function () {
      TG.Audio.unlock();
      if (has && !confirmNew()) return;
      TG.Main.start(true);
    };
    function confirmNew() { return window.confirm('Chơi lại từ đầu sẽ xoá tiến trình cũ. Bạn chắc chứ?'); }
  };
  UI.hideTitle = function () { $('title').classList.add('hidden'); };
  UI.drawTitleArt = function () {
    var cv = $('titlecv'); if (!cv) return;
    var c = cv.getContext('2d');
    var t = performance.now() / 1000;
    // trời, núi, ruộng
    var gr = c.createLinearGradient(0, 0, 0, 300); gr.addColorStop(0, '#ffb36b'); gr.addColorStop(0.55, '#ffd9a0'); gr.addColorStop(1, '#a5d46a');
    c.fillStyle = gr; c.fillRect(0, 0, 480, 300);
    c.fillStyle = '#fff3c4'; c.beginPath(); c.arc(370, 90, 40, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#7d6b8f'; c.beginPath(); c.moveTo(0, 210); c.lineTo(90, 120); c.lineTo(170, 190); c.lineTo(260, 100); c.lineTo(360, 200); c.lineTo(480, 140); c.lineTo(480, 300); c.lineTo(0, 300); c.fill();
    c.fillStyle = '#5b8f3d'; c.fillRect(0, 225, 480, 75);
    c.fillStyle = '#4f8236'; for (var i = 0; i < 12; i++) c.fillRect(i * 44, 240 + (i % 2) * 14, 30, 3);
    // tre
    for (i = 0; i < 6; i++) { c.fillStyle = i % 2 ? '#558b2f' : '#7cb342'; c.fillRect(20 + i * 9, 100 + (i % 3) * 10, 6, 150); }
    for (i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#558b2f' : '#7cb342'; c.fillRect(420 + i * 9, 110 + (i % 3) * 8, 6, 140); }
    // Gióng cưỡi ngựa sắt
    c.save(); c.translate(240, 205); c.scale(4, 4);
    var fake = { player: { x: 0, y: 0, dir: 'e', moving: true, walkT: t, atk: 0, inv: 0, z: 0 }, save: { items: { ngua: 1, giap: 1, roi: 1 } }, time: t, state: 'play' };
    TG.drawPlayer(c, fake);
    c.restore();
  };

  /* ---------- Kết thúc ---------- */
  UI.ending = function () {
    var g = UI.game, s = g.save;
    TG.Audio.music('village');
    var tm = Math.floor(s.stats.time / 60);
    var el = $('ending');
    el.classList.remove('hidden');
    el.innerHTML = '<div class="tbox"><h1>Đất nước thái bình!</h1>' +
      '<p>Tướng Giặc Ân bại trận, quân giặc tan tác bỏ chạy. Gióng cưỡi Ngựa Sắt phi lên đỉnh Núi Sóc, cởi áo giáp sắt để lại rồi cả người lẫn ngựa bay thẳng lên trời.</p>' +
      '<p>Vua nhớ công ơn, phong Gióng là <b>Phù Đổng Thiên Vương</b>. Những bụi tre đằng ngà, những ao hồ nối nhau vẫn còn đến ngày nay.</p>' +
      '<p class="stat">Thời gian: ' + Math.floor(tm / 60) + ' giờ ' + (tm % 60) + ' phút · Mảnh tim: ' + s.piecesTotal + '/' + TG.TOTAL_HEART_PIECES + ' · Ngất đi: ' + s.stats.deaths + ' lần · Quái đã hạ: ' + s.stats.kills + '</p>' +
      '<p>Bạn có thể tiếp tục khám phá để tìm hết mảnh tim và làm các nhiệm vụ còn lại.</p>' +
      '<div class="tbtns"><button class="big" id="e-cont">Tiếp tục khám phá</button></div></div>';
    $('e-cont').onclick = function () {
      el.classList.add('hidden');
      g.exitDungeon();
      TG.Main.paused = false;
    };
    TG.Main.paused = true;
  };
})();
