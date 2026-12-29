/* =====================================================================
   MÀN HÌNH MENU: tiêu đề, chọn phe, bản đồ chiến dịch, xưởng, kết quả
   ===================================================================== */
(function () {
  'use strict';
  var CB = window.CB;
  var App = CB.App = { screen: 'title', S: null, profile: null, settings: null, faction: null, tab: 'upg', resultDone: false };
  var ov, gameUi;

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function stars(n, max) { var s = ''; for (var i = 0; i < (max || 3); i++) s += i < n ? '★' : '☆'; return s; }
  function totalStars(p) { return p.stars.reduce(function (a, b) { return a + b; }, 0); }

  App.init = function () {
    ov = $('ov'); gameUi = $('gameUi');
    App.settings = CB.loadSettings();
    CB.R.gfxHi = App.settings.gfx !== 'lo';
    CB.R.shake = App.settings.shake;
    CB.sfx.setEnabled(App.settings.sound);
    var last = CB.store.get('lastFaction', null);
    if (last === 'hv' || last === 'hg') App.faction = last;
    ov.addEventListener('click', onClick);
    App.show('title');
  };

  /* ---------- Chuyển màn hình ---------- */
  App.show = function (name, arg) {
    App.screen = name;
    var overGame = name === 'story' && arg && arg.overGame;
    // rời trận thì bỏ trạng thái trận (trừ khi đang xem truyện kết thúc đè lên trận)
    if (['game', 'pause', 'result'].indexOf(name) < 0 && !overGame) App.S = null;
    var inGame = name === 'game';
    gameUi.style.display = inGame ? '' : 'none';
    ov.style.display = inGame ? 'none' : '';
    ov.className = 'ov sc-' + name + (name === 'pause' || name === 'result' || overGame ? ' dim' : '');
    CB.input.enabled = true;
    switch (name) {
      case 'title': ov.innerHTML = titleHtml(); break;
      case 'faction': ov.innerHTML = factionHtml(); break;
      case 'map': ov.innerHTML = mapHtml(); break;
      case 'brief': ov.innerHTML = briefHtml(arg); break;
      case 'hangar': ov.innerHTML = hangarHtml(); break;
      case 'story': ov.innerHTML = storyHtml(arg); break;
      case 'result': ov.innerHTML = resultHtml(arg); break;
      case 'pause': ov.innerHTML = pauseHtml(); break;
      case 'settings': ov.innerHTML = settingsHtml(arg); break;
      case 'game': ov.innerHTML = ''; updateGameButtons(true); break;
    }
    ov.scrollTop = 0;
    drawPreviews();
  };

  /* ---------- HTML các màn ---------- */
  function titleHtml() {
    return '<div class="panel center title-box">' +
      '<canvas class="hero" width="520" height="260" data-hero="1"></canvas>' +
      '<h1 class="logo"><span>CHIẾN BINH</span><b>BIẾN HÌNH</b></h1>' +
      '<p class="sub">Lõi Sáng &amp; Hắc Giáp</p>' +
      '<button class="btn big glow" data-act="play">▶ CHƠI</button>' +
      '<div class="row"><button class="btn" data-act="settings">⚙ Cài đặt</button><button class="btn" data-act="howto">❓ Cách chơi</button></div>' +
      '<p class="foot">Tiến trình tự lưu trên máy này</p></div>';
  }
  function factionHtml() {
    var h = '<div class="panel wide"><h2>Chọn phe của bạn</h2><div class="cards">';
    ['hv', 'hg'].forEach(function (f) {
      var F = CB.FACTIONS[f], p = CB.loadProfile(f);
      var prog = p.done ? '🏆 Đã phá đảo' : 'Màn ' + (p.unlocked + 1) + '/11';
      h += '<div class="card fac fac-' + f + '" data-act="pick" data-f="' + f + '">' +
        '<canvas class="prev" width="180" height="140" data-robot="' + f + '"></canvas>' +
        '<h3>' + F.name + '</h3><p>' + esc(F.desc) + '</p>' +
        '<div class="prog">' + prog + ' · ⭐ ' + totalStars(p) + '/33 · 🔩 ' + p.bolts + '</div>' +
        '<button class="btn">Chọn ' + F.name + '</button></div>';
    });
    return h + '</div><button class="btn ghost" data-act="title">← Quay lại</button></div>';
  }
  function mapHtml() {
    var p = App.profile, F = CB.FACTIONS[p.faction], L = CB.LEVELS[p.faction];
    var h = '<div class="panel wide"><div class="bar"><h2>' + (p.faction === 'hv' ? '🛡 ' : '⛓ ') + 'Chiến dịch ' + F.name + '</h2>' +
      '<span class="bolts">🔩 ' + p.bolts + '</span></div>' +
      '<div class="row"><button class="btn" data-act="hangar">🔧 Xưởng</button><button class="btn" data-act="faction">⇄ Đổi phe</button><button class="btn" data-act="settings">⚙</button><button class="btn" data-act="story-intro">📜</button></div>' +
      '<div class="levels">';
    for (var i = 0; i < L.length; i++) {
      var lv = L[i], lock = i > p.unlocked, z = CB.ZONES[lv.zone];
      h += '<button class="lvl z-' + z.key + (lock ? ' lock' : '') + (lv.final ? ' final' : '') + (i === p.unlocked && !p.done ? ' cur' : '') + '" data-act="' + (lock ? 'locked' : 'brief') + '" data-i="' + i + '">' +
        '<span class="n">' + (lv.final ? '👑' : i + 1) + '</span><span class="nm">' + esc(lv.name) + '</span>' +
        '<span class="st">' + (lock ? '🔒' : stars(p.stars[i])) + '</span></button>';
    }
    h += '</div><p class="hint">Mức: <b>' + CB.BAL.modes[App.settings.diff].name + '</b> · Thấy khó? Mua nâng cấp ở Xưởng, chơi lại màn cũ để kiếm bu-lông, hoặc chọn mức Dễ trong ⚙.</p></div>';
    return h;
  }
  function briefHtml(i) {
    var p = App.profile, lv = CB.LEVELS[p.faction][i], z = CB.ZONES[lv.zone];
    var foe = p.faction === 'hv' ? 'hv' : 'hg';
    var bosses = lv.bosses.map(function (b) { var B = CB.BOSSES[b[0]]; return B.names[foe] + (b[1] > 1 && b[0] !== 'captain' ? ' MK-II' : ''); }).join(' + ');
    var prev = i > 0 ? CB.ENEMY_UNLOCK[i - 1] : [];
    var news = CB.ENEMY_UNLOCK[i].filter(function (k) { return prev.indexOf(k) < 0; }).map(function (k) { return CB.ENEMIES[k].name; });
    var c = CB.BAL.curve[i], dl = c < 0.8 ? 1 : c < 1.3 ? 2 : c < 1.6 ? 3 : c < 1.85 ? 4 : 5;
    var eq = p.equip;
    var sk = eq.s.map(function (s) { return s ? CB.SKILLS[s].icon + ' ' + CB.SKILLS[s].name : '—'; }).join(', ');
    var haz = { sand: '🏜 Cát lún làm chậm', water: '🌊 Kênh nước (chỉ Phi Cơ bay qua)', lava: '🌋 Dung nham gây bỏng', elec: '⚡ Sàn điện bật tắt' }[z.hazard];
    return '<div class="panel"><h2>' + (lv.final ? '👑 ' : 'Màn ' + (i + 1) + ': ') + esc(lv.name) + '</h2>' +
      '<p class="zone">' + esc(z.name) + '</p><p class="story">' + esc(lv.story) + '</p>' +
      '<ul class="info"><li>Trùm: <b>' + esc(bosses) + '</b></li>' +
      (news.length ? '<li>Địch mới: ' + esc(news.join(', ')) + '</li>' : '') +
      (haz ? '<li>' + haz + '</li>' : '') +
      '<li>Độ khó: <span class="diff">' + stars(dl, 5) + '</span></li>' +
      '<li>Dạng xe: <b>' + CB.VEHICLES[eq.veh].name + '</b> · Kỹ năng: ' + sk + '</li>' +
      (p.stars[i] ? '<li>Kỷ lục: ' + stars(p.stars[i]) + (p.best[i] ? ' · ' + fmtTime(p.best[i]) : '') + '</li>' : '') + '</ul>' +
      '<button class="btn big glow" data-act="start" data-i="' + i + '">⚔ BẮT ĐẦU</button>' +
      '<div class="row"><button class="btn" data-act="hangar">🔧 Xưởng</button><button class="btn ghost" data-act="map">← Bản đồ</button></div></div>';
  }
  function hangarHtml() {
    var p = App.profile, tab = App.tab, h = '<div class="panel wide"><div class="bar"><h2>🔧 Xưởng</h2><span class="bolts">🔩 ' + p.bolts + '</span></div>' +
      '<div class="tabs"><button class="tab' + (tab === 'upg' ? ' on' : '') + '" data-act="tab" data-t="upg">Nâng cấp</button>' +
      '<button class="tab' + (tab === 'veh' ? ' on' : '') + '" data-act="tab" data-t="veh">Dạng xe</button>' +
      '<button class="tab' + (tab === 'skill' ? ' on' : '') + '" data-act="tab" data-t="skill">Kỹ năng</button></div><div class="list">';
    if (tab === 'upg') {
      CB.UPG_ORDER.forEach(function (k) {
        var u = CB.UPGRADES[k], l = CB.upgLevel(p, k), max = u.cost.length, avail = CB.upgAvailable(p, k), cost = CB.upgCost(p, k);
        var dots = ''; for (var i = 0; i < max; i++) dots += '<i class="' + (i < l ? 'on' : '') + '"></i>';
        h += '<div class="item' + (avail ? '' : ' lock') + '"><span class="ic">' + u.icon + '</span><div class="tx"><b>' + u.name + '</b><span class="dots">' + dots + '</span><small>' + esc(u.desc) + '</small></div>' +
          (!avail ? '<span class="tag">🔒 Mở sau</span>' : cost == null ? '<span class="tag max">TỐI ĐA</span>' :
            '<button class="btn buy' + (p.bolts >= cost ? '' : ' poor') + '" data-act="buy" data-k="' + k + '">🔩 ' + cost + '</button>') + '</div>';
      });
    } else if (tab === 'veh') {
      CB.VEH_ORDER.forEach(function (k) {
        var V = CB.VEHICLES[k], own = p.vehs.indexOf(k) >= 0, on = p.equip.veh === k;
        h += '<div class="item' + (own ? '' : ' lock') + (on ? ' sel' : '') + '"><canvas class="vprev" width="96" height="64" data-veh="' + k + '"></canvas><div class="tx"><b>' + V.name + '</b><small>' + esc(V.desc) + '</small></div>' +
          (own ? (on ? '<span class="tag max">ĐANG DÙNG</span>' : '<button class="btn" data-act="veh" data-k="' + k + '">Dùng</button>') : '<span class="tag">🔒 Thắng thêm màn</span>') + '</div>';
      });
    } else {
      if (!p.skills.length) h += '<p class="hint">Thắng màn 1 để mở kỹ năng đầu tiên.</p>';
      CB.SKILL_ORDER.forEach(function (k) {
        var S2 = CB.SKILLS[k], own = p.skills.indexOf(k) >= 0, slot = p.equip.s.indexOf(k);
        h += '<div class="item' + (own ? '' : ' lock') + (slot >= 0 ? ' sel' : '') + '"><span class="ic">' + S2.icon + '</span><div class="tx"><b>' + S2.name + '</b><small>' + esc(S2.desc) + ' Hồi chiêu ' + S2.cd + ' giây.</small></div>' +
          (own ? '<div class="slots"><button class="btn' + (slot === 0 ? ' on' : '') + '" data-act="slot" data-k="' + k + '" data-s="0">Ô 1</button><button class="btn' + (slot === 1 ? ' on' : '') + '" data-act="slot" data-k="' + k + '" data-s="1">Ô 2</button></div>' : '<span class="tag">🔒</span>') + '</div>';
      });
    }
    return h + '</div><button class="btn ghost" data-act="back">← Quay lại</button></div>';
  }
  function storyHtml(arg) {
    var lines = arg.lines.map(function (l, i) { return '<p style="animation-delay:' + (i * 0.6) + 's">' + esc(l) + '</p>'; }).join('');
    return '<div class="panel story-box"><h2>' + esc(arg.title) + '</h2>' + (arg.crown ? '<canvas class="hero" width="520" height="220" data-hero="' + arg.crown + '"></canvas>' : '') +
      '<div class="lines">' + lines + '</div><button class="btn big glow" data-act="' + arg.next + '">Tiếp tục ▶</button></div>';
  }
  function resultHtml(r) {
    var S = App.S, p = App.profile, win = r.win;
    var tips = ['Mua Giáp Thép và Nòng Súng ở Xưởng để mạnh hơn.', 'Biến thành Xe Tải để húc địch và chịu đòn tốt hơn.', 'Nhìn vạch đỏ dưới đất để né đòn của trùm.', 'Chơi lại màn cũ để kiếm thêm bu-lông.', 'Có thể chọn mức Dễ trong Cài đặt.', 'Kỹ năng Hồi Phục và Khiên rất hữu ích khi đánh trùm.'];
    var h = '<div class="panel center"><h2 class="' + (win ? 'win' : 'lose') + '">' + (win ? 'CHIẾN THẮNG!' : 'THẤT BẠI') + '</h2>';
    if (win) h += '<div class="bigstars">' + stars(r.stars) + '</div>';
    h += '<ul class="info"><li>Thời gian: ' + fmtTime(S.stats.time) + ' · Hạ ' + S.stats.kills + ' địch</li>' +
      '<li>Bu-lông nhặt được: 🔩 ' + r.bolts + (r.bonus ? ' + thưởng ' + r.bonus : '') + '</li>' +
      '<li>Tổng: 🔩 ' + p.bolts + '</li></ul>';
    if (r.unlocks.length) h += '<div class="unlocks">' + r.unlocks.map(function (u) { return '<div>✨ ' + esc(u) + '</div>'; }).join('') + '</div>';
    if (!win) h += '<p class="hint">💡 ' + tips[Math.floor(Math.random() * tips.length)] + '</p>';
    h += '<div class="col">';
    var next = S.idx + 1;
    if (win && next <= 10) h += '<button class="btn big glow" data-act="brief" data-i="' + next + '">Màn tiếp ▶</button>';
    h += '<button class="btn' + (win ? '' : ' big glow') + '" data-act="start" data-i="' + S.idx + '">↻ Chơi lại</button>' +
      '<div class="row"><button class="btn" data-act="hangar">🔧 Xưởng</button><button class="btn ghost" data-act="map">Bản đồ</button></div></div></div>';
    return h;
  }
  function pauseHtml() {
    var s = App.settings;
    return '<div class="panel center"><h2>Tạm dừng</h2>' +
      '<button class="btn big glow" data-act="resume">▶ Tiếp tục</button>' +
      '<div class="row"><button class="btn" data-act="tog" data-k="auto">Tự bắn: ' + (s.auto ? 'BẬT' : 'TẮT') + '</button>' +
      '<button class="btn" data-act="tog" data-k="sound">Âm thanh: ' + (s.sound ? 'BẬT' : 'TẮT') + '</button>' +
      '<button class="btn" data-act="tog" data-k="gfx">Đồ hoạ: ' + (s.gfx === 'lo' ? 'THẤP' : 'CAO') + '</button></div>' +
      '<div class="row"><button class="btn" data-act="start" data-i="' + App.S.idx + '">↻ Chơi lại</button><button class="btn ghost" data-act="quit">Về bản đồ</button></div>' +
      controlsHelp() + '</div>';
  }
  function settingsHtml(back) {
    var s = App.settings;
    var d = ['de', 'thuong', 'kho'].map(function (k) { return '<button class="btn' + (s.diff === k ? ' on' : '') + '" data-act="diff" data-k="' + k + '">' + CB.BAL.modes[k].name + '</button>'; }).join('');
    return '<div class="panel"><h2>⚙ Cài đặt</h2>' +
      '<div class="set"><span>Mức chơi</span><div class="row">' + d + '</div></div>' +
      '<div class="set"><span>Tự bắn khi vào trận</span><button class="btn" data-act="tog" data-k="auto">' + (s.auto ? 'BẬT' : 'TẮT') + '</button></div>' +
      '<div class="set"><span>Âm thanh</span><button class="btn" data-act="tog" data-k="sound">' + (s.sound ? 'BẬT' : 'TẮT') + '</button></div>' +
      '<div class="set"><span>Rung màn hình</span><button class="btn" data-act="tog" data-k="shake">' + (s.shake ? 'BẬT' : 'TẮT') + '</button></div>' +
      '<div class="set"><span>Đồ hoạ (máy yếu chọn Thấp)</span><button class="btn" data-act="tog" data-k="gfx">' + (s.gfx === 'lo' ? 'THẤP' : 'CAO') + '</button></div>' +
      (App.profile ? '<div class="set"><span>Xoá tiến trình phe ' + CB.FACTIONS[App.profile.faction].name + '</span><button class="btn danger" data-act="wipe">' + (App.wipeArm ? 'Bấm lần nữa để XOÁ' : 'Xoá') + '</button></div>' : '') +
      '<button class="btn ghost" data-act="back">← Quay lại</button></div>';
  }
  function controlsHelp() {
    return '<div class="help"><b>Máy tính:</b> WASD/mũi tên chạy · Chuột ngắm, giữ chuột trái để bắn · CÁCH biến hình · Q/E kỹ năng · F bật/tắt tự bắn · P tạm dừng<br>' +
      '<b>Điện thoại:</b> nửa trái kéo để chạy · nửa phải kéo để ngắm và bắn · nút 🔄 biến hình · nút kỹ năng bên phải</div>';
  }
  function howtoHtml() {
    return '<div class="panel"><h2>❓ Cách chơi</h2><ul class="info">' +
      '<li>Hạ quân địch để nạp <b>VẠCH CAM</b> 🤖 bên trái màn hình.</li>' +
      '<li>Khi vạch cam lên tới trên cùng, bạn hoá <b>ROBOT KHỔNG LỒ</b> và trùm của màn xuất hiện: đó là trận chung kết của màn!</li>' +
      '<li>Trong trận trùm, vạch cam lại nạp dần: đầy 80% là được khổng lồ lần nữa.</li>' +
      '<li><b>Biến hình</b> thành xe để chạy nhanh và húc địch. Xe Tải chịu đòn giỏi, Phi Cơ bay qua nước và dung nham, Xe Tăng bắn đạn nổ.</li>' +
      '<li><b>Phe Hộ Vệ</b>: Lõi Sáng hồi sinh bạn 1 lần mỗi màn.</li>' +
      '<li><b>Phe Hắc Giáp</b>: mạnh hơn 15% nhưng thỉnh thoảng bị Chúa Tể giật xiềng: bấm liên tục để phá xiềng!</li>' +
      '<li>Vạch đỏ và vòng tròn đỏ dưới đất là đòn sắp đánh tới: hãy né!</li>' +
      '<li>Nhặt 🔩 bu-lông để mua nâng cấp ở Xưởng.</li></ul>' + controlsHelp() +
      '<button class="btn ghost" data-act="title">← Quay lại</button></div>';
  }
  function fmtTime(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  /* ---------- Xử lý bấm ---------- */
  function onClick(e) {
    var b = e.target.closest('[data-act]');
    if (!b) return;
    CB.sfx.unlock(); CB.sfx.play({ t: 'click' });
    var act = b.getAttribute('data-act'), i = +b.getAttribute('data-i'), k = b.getAttribute('data-k');
    var p = App.profile;
    switch (act) {
      case 'title': App.show('title'); break;
      case 'play': App.show('faction'); break;
      case 'howto': ov.innerHTML = howtoHtml(); break;
      case 'faction': App.show('faction'); break;
      case 'pick':
        var f = b.getAttribute('data-f');
        App.faction = f; App.profile = CB.loadProfile(f); CB.store.set('lastFaction', f);
        if (!App.profile.seenIntro) { App.profile.seenIntro = true; CB.saveProfile(App.profile); App.show('story', { title: CB.FACTIONS[f].hero, lines: CB.STORY[f].intro, next: 'map' }); }
        else App.show('map');
        break;
      case 'story-intro': App.show('story', { title: CB.FACTIONS[p.faction].hero, lines: CB.STORY[p.faction].intro, next: 'map' }); break;
      case 'map': App.show('map'); break;
      case 'locked': b.classList.add('shake'); setTimeout(function () { b.classList.remove('shake'); }, 400); break;
      case 'brief': App.show('brief', i); App.lastBrief = i; break;
      case 'hangar': App.backTo = App.screen === 'brief' ? ['brief', App.lastBrief] : App.screen === 'result' ? ['map'] : ['map']; App.show('hangar'); break;
      case 'tab': App.tab = b.getAttribute('data-t'); App.show('hangar'); break;
      case 'buy': if (CB.buyUpgrade(p, k)) { CB.saveProfile(p); CB.sfx.play({ t: 'heal' }); } App.show('hangar'); break;
      case 'veh': p.equip.veh = k; CB.saveProfile(p); App.show('hangar'); break;
      case 'slot':
        var s = +b.getAttribute('data-s');
        if (p.equip.s[s] === k) p.equip.s[s] = null;
        else { var o = 1 - s; if (p.equip.s[o] === k) p.equip.s[o] = p.equip.s[s]; p.equip.s[s] = k; }
        CB.saveProfile(p); App.show('hangar'); break;
      case 'back':
        var bt = App.backTo || ['title'];
        App.backTo = null;
        if (App.screen === 'settings' && App.settingsBack) { var sb = App.settingsBack; App.settingsBack = null; App.show(sb[0], sb[1]); }
        else App.show(bt[0], bt[1]);
        break;
      case 'settings': App.settingsBack = [App.screen, App.screen === 'brief' ? App.lastBrief : undefined]; App.wipeArm = false; App.show('settings'); break;
      case 'diff': App.settings.diff = k; CB.saveSettings(App.settings); App.show('settings'); break;
      case 'tog':
        var st = App.settings;
        if (k === 'gfx') { st.gfx = st.gfx === 'lo' ? 'hi' : 'lo'; st.gfxLocked = true; } else st[k] = !st[k];
        CB.saveSettings(st);
        CB.R.gfxHi = st.gfx !== 'lo'; CB.R.shake = st.shake; CB.sfx.setEnabled(st.sound);
        if (k === 'gfx' && App.S) CB.R.reset();
        if (k === 'auto' && App.S) App.S.auto = st.auto;
        App.show(App.screen === 'pause' ? 'pause' : 'settings');
        break;
      case 'wipe':
        if (!App.wipeArm) { App.wipeArm = true; App.show('settings'); }
        else { App.wipeArm = false; CB.store.del(p.faction); App.profile = CB.loadProfile(p.faction); App.settingsBack = null; App.show('map'); }
        break;
      case 'start': App.startLevel(i); break;
      case 'resume': App.show('game'); break;
      case 'quit': App.S = null; App.show('map'); break;
    }
  }

  /* ---------- Vào trận ---------- */
  App.startLevel = function (i) {
    CB.sfx.unlock();
    App.S = CB.newGame(App.profile, i, App.settings);
    App.S.profileDone = App.profile.done;
    App.resultDone = false;
    CB.R.reset();
    CB.input.reset();
    App.show('game');
  };

  /* Gọi mỗi khung hình khi đang chơi */
  App.tick = function (dt) {
    var S = App.S;
    if (App.screen === 'game' && S) {
      var inp = CB.input.poll(S);
      if (inp.pause && S.phase !== 'win' && S.phase !== 'lose') { App.show('pause'); return; }
      if (inp.auto) { S.auto = !S.auto; App.settings.auto = S.auto; CB.saveSettings(App.settings); }
      autoQuality(dt);
      CB.update(S, dt, inp);
      CB.R.handleEvents(S);
      S.ev.length = 0;
      CB.R.frame(S, dt);
      updateGameButtons(false);
      if ((S.phase === 'win' || S.phase === 'lose') && S.endT > 1.6 && !App.resultDone) {
        App.resultDone = true;
        var r = CB.finishLevel(App.profile, S);
        CB.saveProfile(App.profile);
        App.lastResult = r;
        if (r.win && S.lv.final && r.ending) {
          App.show('story', { title: S.faction === 'hv' ? 'Huyền Thoại Hộ Vệ' : 'Chúa Tể Mới', lines: CB.STORY[S.faction].ending, next: 'showresult', crown: S.faction, overGame: true });
        } else App.show('result', r);
      }
    } else if (S && (App.screen === 'pause' || App.screen === 'result' || App.screen === 'story')) {
      CB.R.frame(S, 0);
    } else {
      CB.R.menuBg(dt, App.screen);
      animPreviews(dt);
    }
  };
  // nút "Tiếp tục" sau cảnh kết thúc
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-act="showresult"]');
    if (b) { App.show('result', App.lastResult); App.lastResult = null; }
  });

  /* ---------- Tự hạ đồ hoạ nếu máy chạy chậm ---------- */
  var slowT = 0, fastT = 0;
  function autoQuality(dt) {
    if (!CB.R.gfxHi || App.settings.gfxLocked) return;
    if (dt > 1 / 36) slowT += dt; else fastT += dt;
    if (fastT > 6) { slowT = Math.max(0, slowT - 1); fastT = 0; }
    if (slowT > 4) {
      slowT = 0;
      App.settings.gfx = 'lo'; App.settings.gfxLocked = true; CB.saveSettings(App.settings);
      CB.R.gfxHi = false; CB.R.reset();
      if (App.S) App.S.banner = { text: 'Đã chuyển đồ hoạ Thấp cho mượt hơn', t: 2.5, plain: true };
    }
  }

  /* ---------- Nút cảm ứng trong trận ---------- */
  var lastBtn = {};
  function updateGameButtons(force) {
    var S = App.S;
    if (!S) return;
    var p = S.p, V = CB.VEHICLES[p.veh];
    var tl = p.ctrlT > 0 ? '⛓ PHÁ XIỀNG' : p.giantT > 0 ? '🤖 KHỔNG LỒ' : p.form === 'robot' ? '🔄 ' + V.name : '🔄 Robot';
    setTxt('bTrans', '<span class="ic">' + tl.split(' ')[0] + '</span><span class="lb">' + tl.split(' ').slice(1).join(' ') + '</span><kbd>Cách</kbd>', force);
    for (var i = 0; i < 2; i++) {
      var k = p.skills[i], el = $('bS' + (i + 1));
      if (!k) { if (force || lastBtn['s' + i] !== 'none') { el.style.display = 'none'; lastBtn['s' + i] = 'none'; } continue; }
      el.style.display = '';
      var cd = Math.max(0, p.cd[i]), D = CB.SKILLS[k];
      var key = k + Math.ceil(cd);
      if (force || lastBtn['s' + i] !== key) {
        el.innerHTML = '<span class="ic">' + D.icon + '</span>' + (cd > 0 ? '<span class="cd">' + Math.ceil(cd) + '</span>' : '') + '<kbd>' + (i ? 'E' : 'Q') + '</kbd>';
        lastBtn['s' + i] = key;
      }
      el.style.setProperty('--cdp', (cd / D.cd * 100).toFixed(0) + '%');
      el.classList.toggle('ready', cd <= 0);
    }
    setTxt('bAuto', 'TỰ BẮN<br><b>' + (S.auto ? 'BẬT' : 'TẮT') + '</b><kbd>F</kbd>', force);
    $('bAuto').classList.toggle('on', S.auto);
  }
  function setTxt(id, html, force) { if (force || lastBtn[id] !== html) { $(id).innerHTML = html; lastBtn[id] = html; } }

  /* ---------- Hình xem trước trong menu ---------- */
  var prevT = 0;
  function drawPreviews() { animPreviews(0); }
  function animPreviews(dt) {
    prevT += dt;
    var list = ov.querySelectorAll('canvas[data-robot],canvas[data-veh],canvas[data-hero]');
    for (var i = 0; i < list.length; i++) {
      var c = list[i], x = c.getContext('2d');
      x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, c.width, c.height);
      var f = c.getAttribute('data-robot'), v = c.getAttribute('data-veh'), h = c.getAttribute('data-hero');
      if (f) {
        CB.R.glow(x, 90, 74, 70, CB.FACTIONS[f].pal.core, 0.25);
        CB.R.drawRobot(x, 90, 74, 2.4, -Math.PI / 2 + Math.sin(prevT * 1.5) * 0.25, -Math.PI / 2, prevT * 4, CB.FACTIONS[f].pal, { faction: f, moving: true });
      } else if (v) {
        var pal = CB.FACTIONS[App.profile ? App.profile.faction : 'hv'].pal;
        CB.R.drawVehicle(x, 48, 32, 1.4, 0, Math.sin(prevT) * 0.5, v, pal, { walk: prevT * 3 });
      } else if (h) {
        // màn tiêu đề: hai robot đối mặt nhau; cảnh kết: một robot với vương miện
        if (h === '1') {
          CB.R.glow(x, 160, 130, 110, '#ffd166', 0.3); CB.R.glow(x, 360, 130, 110, '#b5ff3d', 0.25);
          CB.R.drawRobot(x, 160, 130, 3.4, 0 + Math.sin(prevT * 2) * 0.1, 0, prevT * 3, CB.FACTIONS.hv.pal, { faction: 'hv', moving: false });
          CB.R.drawRobot(x, 360, 130, 3.4, Math.PI + Math.sin(prevT * 2 + 1) * 0.1, Math.PI, prevT * 3, CB.FACTIONS.hg.pal, { faction: 'hg', moving: false });
          x.globalCompositeOperation = 'lighter';
          CB.R.glow(x, 260, 130, 40 + Math.sin(prevT * 8) * 8, '#ff8a3c', 0.8);
          x.globalCompositeOperation = 'source-over';
        } else {
          CB.R.glow(x, 260, 110, 120, CB.FACTIONS[h].pal.core, 0.35);
          CB.R.drawRobot(x, 260, 110, 4, -Math.PI / 2, -Math.PI / 2, 0, CB.FACTIONS[h].pal, { faction: h, crown: h === 'hg' });
        }
      }
    }
  }
})();
