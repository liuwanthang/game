/* =====================================================================
   CHIẾN TUYẾN NGÀN NĂM — LƯU TIẾN TRÌNH, MENU, BẢNG ĐIỀU KHIỂN TRONG TRẬN
   ===================================================================== */
(function (CT) {
  'use strict';
  var B = CT.BAL, D = CT.Draw, A = CT.Audio;
  var UI = CT.UI = { battle: null, towerOpen: false, towerSel: -1, prevScr: 'title', mapEra: 0 };
  function $(id) { return document.getElementById(id); }
  function h(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function fmt(n) { n = Math.floor(n); return n >= 10000 ? (n / 1000).toFixed(n >= 100000 ? 0 : 1) + 'k' : String(n); }
  function tstr(s) { s = Math.max(0, Math.floor(s)); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2); }
  UI.fmt = fmt;

  /* =================== LƯU TIẾN TRÌNH (localStorage, tiền tố ctnn_) =================== */
  var KEY = 'ctnn_save';
  var Save = CT.Save = { d: null };
  Save.def = function () {
    return { v: 1, diff: 'thuong', gems: 0, stars: {}, chal: {}, upg: {}, equip: ['meteor'], music: 0.7, sfx: 0.8,
      survBest: 0, survEra: 0, survKills: 0, auto: false, speed: 1, plays: 0, wins: 0 };
  };
  Save.load = function () {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
    var def = Save.def();
    if (!d || typeof d !== 'object') d = def;
    for (var k in def) if (d[k] === undefined) d[k] = def[k];
    Save.d = d;
  };
  Save.save = function () { try { localStorage.setItem(KEY, JSON.stringify(Save.d)); } catch (e) { } };
  Save.reset = function () { try { localStorage.removeItem(KEY); } catch (e) { } Save.d = Save.def(); };

  /* ------------------------- Điều kiện mở khoá ------------------------- */
  function won(i) { return (Save.d.stars[i] || 0) > 0; }
  UI.battleOpen = function (i) { return i === 0 || won(i - 1); };
  UI.eraOpen = function (e) { return e === 0 || won(e * 8 - 1); };
  UI.spellOpen = function (sp) { return sp.unlock < 0 || won(sp.unlock); };
  UI.chalOpen = function (c) { return won(c.after); };
  UI.survOpen = function () { return won(7); };
  function lastOpenEra() { for (var e = 4; e >= 0; e--) if (UI.eraOpen(e)) return e; return 0; }

  /* =================== ĐIỀU HƯỚNG MÀN HÌNH =================== */
  var SCR = { title: 'sTitle', map: 'sMap', academy: 'sAcademy', settings: 'sSettings', help: 'sHelp' };
  UI.cur = 'title';
  UI.show = function (name) {
    if (name === 'back') name = UI.prevScr || 'title';
    if (name === 'survival') { UI.openSurvival(); return; }
    if (name !== UI.cur && (UI.cur === 'title' || UI.cur === 'map')) UI.prevScr = UI.cur;
    for (var k in SCR) $(SCR[k]).classList.toggle('hidden', k !== name);
    UI.cur = name;
    if (name === 'map') UI.renderMap();
    if (name === 'academy') UI.renderAcademy();
    if (name === 'settings') UI.renderSettings();
    if (name === 'title') UI.renderTitle();
    UI.updateGems();
    if (!UI.battle) A.play('menu');
  };
  UI.hideScreens = function () { for (var k in SCR) $(SCR[k]).classList.add('hidden'); UI.cur = null; };
  UI.updateGems = function () {
    var g = document.querySelectorAll('.gems');
    for (var i = 0; i < g.length; i++) g[i].textContent = fmt(Save.d.gems);
  };
  UI.renderTitle = function () {
    var st = 0; for (var k in Save.d.stars) st += Save.d.stars[k];
    $('titleFoot').textContent = '⭐ ' + st + '/120 sao · 💎 ' + fmt(Save.d.gems) + ' ngọc · Độ khó: ' + B.DIFF[Save.d.diff].name +
      (Save.d.survBest ? ' · Sinh tồn: ' + tstr(Save.d.survBest) : '');
    var so = UI.survOpen();
    $('mSurv').classList.toggle('off', !so); $('mSurv2').classList.toggle('off', !so);
  };

  /* =================== BẢN ĐỒ CHIẾN DỊCH =================== */
  UI.renderMap = function () {
    var e = UI.mapEra, ed = CT.ERAS[e];
    var tabs = $('eraTabs'); tabs.innerHTML = '';
    CT.ERAS.forEach(function (x, j) {
      var b = h('button', 'tab' + (j === e ? ' on' : '') + (UI.eraOpen(j) ? '' : ' lock'), x.icon + ' ' + x.short);
      b.onclick = function () { if (!UI.eraOpen(j)) { UI.toast('Hạ trùm ' + CT.ERAS[j - 1].boss.n + ' để mở ' + x.name); return; } A.sfx('click'); UI.mapEra = j; UI.renderMap(); };
      tabs.appendChild(b);
    });
    $('mapTitle').textContent = ed.icon + ' ' + ed.name;
    $('mapIntro').textContent = ed.intro;
    var nodes = $('mapNodes'); nodes.innerHTML = '';
    var nextI = -1;
    for (var i = 0; i < 40; i++) if (UI.battleOpen(i) && !won(i)) { nextI = i; break; }
    for (var k = 0; k < 8; k++) {
      (function (bt) {
        var open = UI.battleOpen(bt.i), st = Save.d.stars[bt.i] || 0;
        var n = h('button', 'node' + (bt.boss ? ' boss' : '') + (open ? '' : ' lock') + (bt.i === nextI ? ' next' : ''));
        n.innerHTML = '<div class="no">' + (bt.boss ? '👑' : (bt.i + 1)) + '</div><div class="nm">' + bt.name + '</div><div class="st">' +
          (open ? stars(st) : '🔒') + '</div>';
        n.onclick = function () { if (!open) { UI.toast('Thắng trận trước để mở'); return; } A.sfx('click'); UI.openPre({ type: 'battle', i: bt.i }); };
        nodes.appendChild(n);
      })(CT.BATTLES[e * 8 + k]);
    }
    var ch = $('mapChal'); ch.innerHTML = '';
    CT.CHALLENGES.filter(function (c) { return c.era === e; }).forEach(function (c) {
      var open = UI.chalOpen(c), st = Save.d.chal[c.id] || 0;
      var d = h('button', 'chal' + (open ? '' : ' lock'));
      d.innerHTML = '<b>🏆 Thử thách: ' + c.n + '</b> ' + (open ? stars(st) : '🔒 thắng trận ' + (c.after + 1)) + '<br>' + c.desc + '<br><span class="small">Thưởng 💎 ' + c.gems + '</span>';
      d.onclick = function () { if (!open) { UI.toast('Thắng trận ' + (c.after + 1) + ' để mở thử thách này'); return; } A.sfx('click'); UI.openPre({ type: 'chal', id: c.id }); };
      ch.appendChild(d);
    });
    UI.renderTitle();
  };
  function stars(n) { var s = ''; for (var i = 0; i < 3; i++) s += i < n ? '★' : '<i>★</i>'; return s; }

  /* =================== CỬA SỔ NỔI =================== */
  UI.modal = function (html) { $('mbox').innerHTML = html; $('modal').classList.remove('hidden'); return $('mbox'); };
  UI.closeModal = function () { $('modal').classList.add('hidden'); };
  UI.toast = function (msg) { UI.banner(msg, '', 1.6, true); };

  /* ------------------------- Trước trận ------------------------- */
  UI.openPre = function (o) {
    var isC = o.type === 'chal', c = isC ? CT.CHALLENGES.filter(function (x) { return x.id === o.id; })[0] : null;
    var bt = isC ? CT.BATTLES[c.base] : CT.BATTLES[o.i], ed = CT.ERAS[bt.era];
    var mods = isC ? c.mods : {};
    var U = CT.upgEffect(Save.d.upg), slots = U.spellSlots;
    var html = '<h2>' + (isC ? '🏆 ' + c.n : (bt.boss ? '👑 ' : 'Trận ' + (bt.i + 1) + ': ') + bt.name) + '</h2>' +
      '<div class="era">' + ed.icon + ' ' + ed.name + ' · Độ khó ' + B.DIFF[Save.d.diff].name + '</div>' +
      '<div class="desc">' + (isC ? c.desc : (bt.tip || (bt.boss ? 'Trùm ' + ed.boss.n + ' xuất trận! Hạ trùm để phá khiên thành địch.' : ed.intro))) + '</div>' +
      '<div class="small">Quân địch:</div><div class="foes" id="preFoes"></div>';
    var crit = mods.survive ? ['Trụ vững ' + tstr(mods.survive), 'Thành còn ≥ 50% máu', 'Thành còn ≥ 80% máu']
      : ['Phá thành địch', 'Thành ta còn ≥ 50% máu', 'Thắng trong ' + tstr(B.PAR_TIME(bt.k))];
    if (mods.timeLimit) crit[0] = 'Phá thành trong ' + tstr(mods.timeLimit);
    html += '<div class="crit">' + crit.map(function (x) { return '<div>' + x + '</div>'; }).join('') + '</div>';
    if (mods.noSpells) html += '<div class="small">Trận này không được dùng phép.</div>';
    else html += '<div class="small">Chọn tối đa ' + slots + ' phép mang theo:</div><div class="spsel" id="preSp"></div>';
    html += '<div class="acts sticky"><button class="btn" id="preNo">Đóng</button><button class="btn big gold" id="preGo">⚔️ Xuất Trận</button></div>';
    var box = UI.modal(html);
    var foes = $('preFoes'), n = isC && mods.only ? 6 : bt.enemyUnits;
    for (var i = 0; i < n; i++) { var cv = D.portrait(bt.era, i, 92, 1); var cp = document.createElement('canvas'); cp.width = cp.height = 92; cp.getContext('2d').drawImage(cv, 0, 0); foes.appendChild(cp); }
    if (bt.boss || mods.bosses) { var bc = document.createElement('canvas'); bc.width = bc.height = 140; bc.className = 'bossp'; bc.getContext('2d').drawImage(D.bossPortrait(bt.era, 140), 0, 0); foes.appendChild(bc); }
    if (!mods.noSpells) {
      var eq = Save.d.equip.filter(function (id) { var s = CT.findSpell(id); return s && UI.spellOpen(s); }).slice(0, slots);
      Save.d.equip = eq;
      var spBox = $('preSp');
      var draw = function () {
        spBox.innerHTML = '';
        CT.SPELLS.forEach(function (sp) {
          var open = UI.spellOpen(sp), on = eq.indexOf(sp.id) >= 0;
          var b = h('button', 'sp' + (on ? ' on' : '') + (open ? '' : ' lock'), '<span class="e">' + (open ? sp.icon : '🔒') + '</span>' + (open ? sp.n : 'Trận ' + (sp.unlock + 1)));
          b.title = open ? sp.n + ': ' + sp.desc + ' (hồi ' + sp.cd + ' giây)' : 'Thắng trận ' + (sp.unlock + 1) + ' để mở';
          b.onclick = function () {
            if (!open) { UI.toast('Thắng trận ' + (sp.unlock + 1) + ' để mở ' + sp.n); return; }
            A.sfx('click');
            var j = eq.indexOf(sp.id);
            if (j >= 0) eq.splice(j, 1); else { if (eq.length >= slots) eq.shift(); eq.push(sp.id); }
            Save.d.equip = eq; Save.save(); draw();
          };
          spBox.appendChild(b);
        });
      };
      draw();
    }
    $('preNo').onclick = function () { A.sfx('click'); UI.closeModal(); };
    $('preGo').onclick = function () {
      A.sfx('click'); UI.closeModal();
      if (isC) UI.startBattle({ mode: 'challenge', chal: c });
      else UI.startBattle({ mode: 'campaign', battle: bt });
    };
  };
  UI.openSurvival = function () {
    if (!UI.survOpen()) { UI.toast('Hạ Vua Ma Mút (trận 8) để mở Sinh Tồn'); return; }
    var U = CT.upgEffect(Save.d.upg);
    var eq = Save.d.equip.filter(function (id) { var s = CT.findSpell(id); return s && UI.spellOpen(s); }).slice(0, U.spellSlots);
    UI.modal('<h2>♾️ Sinh Tồn: Vượt Ngàn Năm</h2><div class="desc">Bắt đầu từ Thời Đồ Đá. Hạ địch lấy kinh nghiệm để <b>Tiến hoá</b> lên thời đại mới. Địch cũng tiến hoá theo thời gian và mạnh dần mãi. Trụ được bao lâu?</div>' +
      '<div class="small">Kỷ lục: ' + (Save.d.survBest ? tstr(Save.d.survBest) + ' · ' + CT.ERAS[Save.d.survEra].name : 'chưa có') + '</div>' +
      '<div class="small">Mỗi 20 giây trụ được = 1 💎 ngọc. Phép mang theo: ' + (eq.map(function (id) { return CT.findSpell(id).icon; }).join(' ') || 'không') + ' (chọn ở màn trước trận)</div>' +
      '<div class="acts"><button class="btn" id="svNo">Đóng</button><button class="btn big gold" id="svGo">♾️ Bắt Đầu</button></div>');
    $('svNo').onclick = function () { UI.closeModal(); };
    $('svGo').onclick = function () { UI.closeModal(); UI.startBattle({ mode: 'survival' }); };
  };

  /* =================== HỌC VIỆN =================== */
  UI.renderAcademy = function () {
    var g = $('upGrid'); g.innerHTML = '';
    CT.UPGRADES.forEach(function (u) {
      var lv = Save.d.upg[u.id] || 0, max = lv >= u.max, cost = CT.upgCost(u, lv);
      var d = h('div', 'up');
      var bars = ''; for (var i = 0; i < u.max; i++) bars += '<i' + (i < lv ? ' class="f"' : '') + '></i>';
      d.innerHTML = '<div class="ic">' + u.icon + '</div><div class="nm">' + u.n + ' <span class="small">' + lv + '/' + u.max + '</span></div><div class="ds">' + u.desc + '</div><div class="lv">' + bars + '</div>';
      var b = h('button', 'btn ' + (max ? 'off' : Save.d.gems >= cost ? 'green' : 'off'), max ? 'Tối đa' : 'Nâng cấp 💎 ' + cost);
      b.onclick = function () {
        if (max) return;
        if (Save.d.gems < cost) { A.sfx('deny'); UI.toast('Chưa đủ ngọc. Thắng trận để kiếm thêm 💎'); return; }
        Save.d.gems -= cost; Save.d.upg[u.id] = lv + 1; Save.save(); A.sfx('upgrade');
        UI.renderAcademy(); UI.updateGems();
      };
      d.appendChild(b);
      g.appendChild(d);
    });
  };

  /* =================== CÀI ĐẶT =================== */
  UI.renderSettings = function () {
    var seg = $('segDiff'); seg.innerHTML = '';
    ['de', 'thuong', 'kho'].forEach(function (k) {
      var b = h('button', Save.d.diff === k ? 'on' : '', B.DIFF[k].name);
      b.onclick = function () { Save.d.diff = k; Save.save(); A.sfx('click'); UI.renderSettings(); };
      seg.appendChild(b);
    });
    $('diffHint').textContent = { de: 'Dễ: địch ít và yếu hơn, hợp với bé mới chơi. Ngọc thưởng ×0,85.', thuong: 'Thường: như thiết kế. Từ trận 13 trở đi khá khó, cần nâng cấp ở Học Viện.', kho: 'Khó: địch đông và khoẻ hơn. Ngọc thưởng ×1,4.' }[Save.d.diff];
    $('volM').value = Math.round(Save.d.music * 100);
    $('volS').value = Math.round(Save.d.sfx * 100);
    var br = $('bReset'); br.textContent = '🗑️ Xoá'; br.dataset.n = '0';
  };
  function bindSettings() {
    $('volM').oninput = function () { Save.d.music = this.value / 100; A.setVolumes(Save.d.music, Save.d.sfx); Save.save(); };
    $('volS').oninput = function () { Save.d.sfx = this.value / 100; A.setVolumes(Save.d.music, Save.d.sfx); Save.save(); };
    $('volS').onchange = function () { A.sfx('coin'); };
    $('bReset').onclick = function () {
      if (this.dataset.n !== '1') { this.dataset.n = '1'; this.textContent = 'Bấm lần nữa để xoá hết!'; return; }
      Save.reset(); Save.save(); UI.renderSettings(); UI.toast('Đã xoá tiến trình');
    };
  }

  /* =================== VÀO TRẬN =================== */
  UI.startBattle = function (opt) {
    opt.diff = Save.d.diff; opt.upg = Save.d.upg; opt.auto = false;
    opt.equip = Save.d.equip.filter(function (id) { var s = CT.findSpell(id); return s && UI.spellOpen(s); });
    opt.seed = (Math.random() * 1e9) | 0;
    var b = new CT.Battle(opt);
    UI.battle = b; UI.lastOpt = opt; UI.resultShown = false; UI.towerOpen = false; UI.towerSel = -1;
    UI.setAuto(Save.d.auto);
    b.speed = Save.d.speed || 1;
    CT.Scene.clearFx();
    UI.hideScreens(); UI.closeModal();
    $('hud').classList.remove('hidden'); $('panel').classList.remove('hidden');
    UI.buildPanel();
    CT.Main.resetCam();
    A.play(CT.ERAS[b.sides[0].era].theme);
    A.setBoss(false);
    $('hSpd').textContent = 'x' + b.speed; $('bSpeed').classList.toggle('on', b.speed > 1);
    var tip = b.def && b.def.tip && opt.mode === 'campaign' ? b.def.tip : (opt.mode === 'survival' ? 'Hạ địch lấy kinh nghiệm, đủ thì bấm 🧬 Tiến hoá!' : null);
    if (tip) { $('tip').textContent = '💡 ' + tip; $('tip').classList.remove('hidden'); clearTimeout(UI._tipT); UI._tipT = setTimeout(function () { $('tip').classList.add('hidden'); }, 9000); }
    else $('tip').classList.add('hidden');
    var title = opt.mode === 'survival' ? '♾️ Sinh Tồn' : opt.mode === 'challenge' ? '🏆 ' + opt.chal.n : (b.def.boss ? '👑 ' : '') + b.def.name;
    UI.banner(title, CT.ERAS[b.era].name, 2.2);
    Save.d.plays++; Save.save();
  };
  UI.leaveBattle = function () {
    UI.battle = null;
    $('hud').classList.add('hidden'); $('panel').classList.add('hidden'); $('tip').classList.add('hidden'); $('info').classList.add('hidden');
    A.setBoss(false);
    UI.closeModal();
    CT.Main.newDemo();
    UI.show('map');
  };
  UI.setAuto = function (on) {
    var b = UI.battle; Save.d.auto = on; Save.save();
    $('bAuto').classList.toggle('on', on);
    if (b) b.ai[0] = on ? new CT.AutoAI(b, b.sides[0]) : null;
  };

  /* =================== BẢNG ĐIỀU KHIỂN TRONG TRẬN =================== */
  var KEYS = ['1', '2', '3', '4', '5', '6'], SKEYS = ['Q', 'W', 'E', 'R'];
  UI.buildPanel = function () {
    var b = UI.battle, s = b.sides[0];
    var gu = $('gUnits'); gu.innerHTML = '';
    UI.unitBtns = [];
    for (var j = 0; j < 6; j++) {
      (function (idx) {
        var bt = h('button', 'pb');
        bt.innerHTML = '<span class="key">' + KEYS[idx] + '</span><span class="badge hidden"></span><span class="cost"></span><span class="prog hidden"></span>';
        bindHold(bt, function () { UI.train(idx); }, function () { UI.showInfo(idx); });
        gu.appendChild(bt);
        UI.unitBtns.push(bt);
      })(j);
    }
    UI.refreshPortraits();
    var ge = $('gEco'); ge.innerHTML = '';
    UI.btnTower = ecoBtn('🏰', 'Tháp', function () { UI.toggleTower(); });
    UI.btnMine = ecoBtn('⛏️', 'Khai mỏ', function () { UI.mine(); });
    UI.btnDrill = ecoBtn('⚔️', 'Luyện binh', function () { UI.drill(); });
    ge.appendChild(UI.btnTower); ge.appendChild(UI.btnMine); ge.appendChild(UI.btnDrill);
    if (b.mode === 'survival') { UI.btnEvo = ecoBtn('🧬', 'Tiến hoá', function () { UI.evolve(); }); UI.btnEvo.classList.add('evo'); ge.appendChild(UI.btnEvo); }
    else UI.btnEvo = null;
    if (!s.towerAvail.length) UI.btnTower.classList.add('hidden');
    var gs = $('gSpells'); gs.innerHTML = '';
    UI.spellBtns = [];
    s.spells.forEach(function (sp, k) {
      var d = CT.findSpell(sp.id);
      var bt = h('button', 'pb', '<span class="key">' + SKEYS[k] + '</span><span class="em">' + d.icon + '</span><span class="cdv"></span><span class="cdt"></span><span class="cost sm">' + d.s + '</span>');
      bt.title = d.n + ': ' + d.desc;
      bt.onclick = function () { UI.cast(k); };
      gs.appendChild(bt); UI.spellBtns.push(bt);
    });
    $('gTower').classList.add('hidden'); $('gUnits').classList.remove('hidden');
    UI.updatePanel(true);
  };
  UI.refreshPortraits = function () {
    var b = UI.battle, s = b.sides[0];
    UI.unitBtns.forEach(function (bt, idx) {
      var old = bt.querySelector('canvas'); if (old) old.remove();
      var avail = s.avail.indexOf(idx) >= 0;
      bt.classList.toggle('hidden', !avail && !(b.def && idx < 6 && idx >= b.def.units && false));
      if (!avail) { bt.classList.add('hidden'); return; }
      var cv = D.portrait(s.era, idx, 96, 0), cp = document.createElement('canvas');
      cp.width = cp.height = 96; cp.getContext('2d').drawImage(cv, 0, 0);
      bt.insertBefore(cp, bt.firstChild);
      bt.title = CT.ERAS[s.era].units[idx].n;
    });
  };
  function ecoBtn(em, lbl, fn) {
    var bt = h('button', 'pb', '<span class="em">' + em + '</span><span class="cost">' + lbl + '</span>');
    bt.onclick = fn;
    return bt;
  }
  // Bấm = luyện quân; giữ = xem thông tin
  function bindHold(el, tap, hold) {
    var timer = null, held = false;
    el.addEventListener('pointerdown', function (e) {
      held = false; clearTimeout(timer);
      timer = setTimeout(function () { held = true; hold(); }, 450);
    });
    function end(e) { clearTimeout(timer); if (held) { $('info').classList.add('hidden'); held = false; } }
    el.addEventListener('pointerup', function (e) { var wasHeld = held; end(); if (!wasHeld) tap(); });
    el.addEventListener('pointerleave', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  }
  UI.showInfo = function (idx) {
    var b = UI.battle, s = b.sides[0], ud = CT.ERAS[s.era].units[idx], R = CT.ROLES[ud.role], pow = B.ERA_POW[s.era];
    var hp = Math.round(R.hp * pow * (ud.hpMul || 1) * s.mods.hp * (1 + s.drill * B.DRILL.per));
    var dmg = Math.round(R.dmg * pow * (ud.dmgMul || 1) * s.mods.dmg * (1 + s.drill * B.DRILL.per));
    $('info').innerHTML = '<b>' + ud.n + '</b> · ' + R.n + '<br>❤️ ' + hp + ' &nbsp; ⚔️ ' + dmg + ' &nbsp; 🎯 ' + (ud.range || R.range) + ' &nbsp; 🪙 ' + CT.unitCost(s.era, idx) + '<br>' + CT.ROLE_TIP[ud.role];
    $('info').classList.remove('hidden');
  };

  /* ------------------------- Lệnh ------------------------- */
  UI.train = function (idx) {
    var b = UI.battle; if (!b || b.result) return;
    var r = b.train(0, idx);
    if (r === true) A.sfx('click');
    else { A.sfx('deny'); if (r === 'full') UI.toast('Hàng chờ đã đầy (5)'); else if (r === 'gold') flash(UI.unitBtns[idx]); }
    UI.updatePanel(true);
  };
  UI.mine = function () {
    var b = UI.battle; if (!b) return;
    var s = b.sides[0];
    if (s.mineLv >= B.MINE.length) { UI.toast('Mỏ đã tối đa'); return; }
    if (b.upgradeMine(0)) { A.sfx('upgrade'); UI.toast('⛏️ Khai mỏ cấp ' + s.mineLv + ': vàng ×' + B.MINE[s.mineLv - 1].mul); } else { A.sfx('deny'); flash(UI.btnMine); }
    UI.updatePanel(true);
  };
  UI.drill = function () {
    var b = UI.battle; if (!b) return;
    var s = b.sides[0];
    if (s.drill >= B.DRILL.max) { UI.toast('Luyện binh đã tối đa'); return; }
    if (b.upgradeDrill(0)) { A.sfx('upgrade'); UI.toast('⚔️ Luyện binh cấp ' + s.drill + ': quân mới +' + Math.round(s.drill * B.DRILL.per * 100) + '%'); } else { A.sfx('deny'); flash(UI.btnDrill); }
    UI.updatePanel(true);
  };
  UI.evolve = function () {
    var b = UI.battle; if (!b) return;
    var s = b.sides[0];
    if (s.era >= 4) { UI.toast('Đã ở thời đại cuối'); return; }
    if (!b.evolve(0)) { A.sfx('deny'); UI.toast('Cần ' + fmt(B.EVOLVE_XP[s.era]) + ' kinh nghiệm (đang có ' + fmt(s.xp) + ')'); }
  };
  UI.cast = function (k) {
    var b = UI.battle; if (!b || b.result) return;
    var sp = b.sides[0].spells[k];
    if (!sp) return;
    if (sp.cd > 0) { A.sfx('deny'); return; }
    b.cast(0, k);
    UI.updatePanel(true);
  };
  function flash(el) { if (!el) return; el.animate([{ transform: 'translateX(-3px)' }, { transform: 'translateX(3px)' }, { transform: 'none' }], { duration: 200 }); }

  /* ------------------------- Tháp ------------------------- */
  UI.toggleTower = function (force) {
    UI.towerOpen = force != null ? force : !UI.towerOpen;
    UI.towerSel = -1;
    $('gTower').classList.toggle('hidden', !UI.towerOpen);
    $('gUnits').classList.toggle('hidden', UI.towerOpen);
    UI.btnTower.classList.toggle('sel', UI.towerOpen);
    A.sfx('click');
    UI.renderTower();
  };
  UI.renderTower = function () {
    var b = UI.battle, s = b.sides[0], g = $('gTower');
    g.innerHTML = '';
    var back = h('button', 'pb', '<span class="em">◀</span><span class="cost">Quân</span>');
    back.onclick = function () { UI.toggleTower(false); };
    g.appendChild(back);
    UI.towerBtns = [];
    for (var k = 0; k < s.slots; k++) {
      (function (k) {
        var tw = s.towers[k], tt = tw ? CT.TOWER_TYPES[tw.type] : null;
        var bt = h('button', 'pb' + (UI.towerSel === k ? ' sel' : ''), '<span class="em">' + (tw ? ['🎯', '💥', '❄️', '⚡'][tw.type] : '➕') + '</span><span class="lbl">' + (tw ? 'Cấp ' + (tw.lv + 1) : '') + '</span><span class="cost">' + (tw ? CT.ERAS[s.era].towers[tw.type].split(' ').slice(-1)[0] : 'Ô ' + (k + 1)) + '</span>');
        bt.title = tw ? CT.ERAS[s.era].towers[tw.type] + ' (' + tt.n + ')' : 'Ô tháp trống';
        bt.onclick = function () { A.sfx('click'); UI.towerSel = UI.towerSel === k ? -1 : k; UI.renderTower(); };
        g.appendChild(bt);
      })(k);
    }
    if (UI.towerSel >= 0) {
      g.appendChild(h('span', 'sep'));
      var tw = s.towers[UI.towerSel];
      if (!tw) {
        s.towerAvail.forEach(function (ty) {
          var tt = CT.TOWER_TYPES[ty], c = CT.towerCost(s.era, ty, 0);
          var bt = h('button', 'pb' + (s.gold >= c ? '' : ' no'), '<span class="em">' + ['🎯', '💥', '❄️', '⚡'][ty] + '</span><span class="lbl">' + tt.n + '</span><span class="cost">🪙' + fmt(c) + '</span>');
          bt.dataset.cost = c;
          bt.title = CT.ERAS[s.era].towers[ty] + ': ' + tt.tip;
          bt.onclick = function () {
            if (b.buildTower(0, UI.towerSel, ty)) { A.sfx('build'); UI.towerSel = -1; UI.renderTower(); }
            else { A.sfx('deny'); flash(bt); }
          };
          g.appendChild(bt);
          UI.towerBtns.push(bt);
        });
      } else {
        var cu = CT.towerCost(s.era, tw.type, Math.min(2, tw.lv + 1));
        var up = h('button', 'pb' + (tw.lv < 2 && s.gold >= cu ? '' : ' no'), '<span class="em">⬆️</span><span class="lbl">Nâng cấp</span><span class="cost">' + (tw.lv >= 2 ? 'Tối đa' : '🪙' + fmt(cu)) + '</span>');
        up.dataset.cost = tw.lv >= 2 ? 1e12 : cu;
        up.onclick = function () { if (b.upgradeTower(0, UI.towerSel)) { A.sfx('upgrade'); UI.renderTower(); } else { A.sfx('deny'); flash(up); } };
        var sell = h('button', 'pb', '<span class="em">💰</span><span class="lbl">Bán</span><span class="cost">+' + fmt(tw.spent * 0.5) + '</span>');
        sell.onclick = function () { b.sellTower(0, UI.towerSel); A.sfx('coin'); UI.towerSel = -1; UI.renderTower(); };
        g.appendChild(up); g.appendChild(sell);
        UI.towerBtns.push(up);
      }
    }
  };

  /* ------------------------- Cập nhật bảng (10 lần/giây) ------------------------- */
  UI.updatePanel = function (force) {
    var b = UI.battle; if (!b) return;
    var now = performance.now();
    if (!force && now - (UI._pt || 0) < 100) return;
    UI._pt = now;
    var s = b.sides[0];
    $('hGold').textContent = fmt(s.gold);
    $('hInc').textContent = '+' + s.income.toFixed(s.income < 10 ? 1 : 0) + '/s';
    var obj;
    if (b.mode === 'survival') obj = '⏱ ' + tstr(b.t) + ' · 🧬 ' + fmt(s.xp) + (s.era < 4 ? '/' + fmt(B.EVOLVE_XP[s.era]) : '');
    else if (b.mods.survive) obj = '🛡️ Trụ: ' + tstr(b.mods.survive - b.t);
    else if (b.mods.timeLimit) obj = '⏳ ' + tstr(b.mods.timeLimit - b.t);
    else obj = '⏱ ' + tstr(b.t) + (b.def && b.t <= B.PAR_TIME(b.def.k) ? ' ⭐' : '');
    $('hObj').textContent = obj;
    // Nút quân
    var cnt = [0, 0, 0, 0, 0, 0];
    for (var i = 0; i < s.queue.length; i++) cnt[s.queue[i]]++;
    UI.unitBtns.forEach(function (bt, idx) {
      if (bt.classList.contains('hidden')) return;
      var c = CT.unitCost(s.era, idx);
      bt.querySelector('.cost').textContent = '🪙' + fmt(c);
      bt.classList.toggle('no', s.gold < c);
      var bd = bt.querySelector('.badge');
      bd.classList.toggle('hidden', !cnt[idx]); bd.textContent = cnt[idx];
      var pg = bt.querySelector('.prog');
      if (s.queue.length && s.queue[0] === idx) { pg.classList.remove('hidden'); pg.style.width = Math.min(100, s.trainT / b.trainTime(s, idx) * 100) + '%'; }
      else pg.classList.add('hidden');
    });
    var mc = CT.mineCost(s.era, s.mineLv);
    UI.btnMine.querySelector('.cost').textContent =  s.mineLv >= B.MINE.length ? 'Tối đa' : '🪙' + fmt(mc);
    UI.btnMine.classList.toggle('no', s.gold < mc);
    UI.btnMine.title = 'Khai mỏ cấp ' + s.mineLv + '/3: tăng vàng mỗi giây';
    var dc = CT.drillCost(s.era, s.drill);
    UI.btnDrill.querySelector('.cost').textContent = s.drill >= B.DRILL.max ? 'Tối đa' : '🪙' + fmt(dc);
    UI.btnDrill.classList.toggle('no', s.gold < dc);
    UI.btnDrill.title = 'Luyện binh cấp ' + s.drill + '/' + B.DRILL.max + ': quân mới +15% máu và sát thương';
    if (UI.btnEvo) {
      var can = b.canEvolve(s);
      UI.btnEvo.classList.toggle('ready', can); UI.btnEvo.classList.toggle('no', !can);
      UI.btnEvo.querySelector('.cost').textContent = s.era >= 4 ? 'Tối đa' : Math.min(100, Math.floor(s.xp / B.EVOLVE_XP[s.era] * 100)) + '%';
    }
    // Phép
    UI.spellBtns.forEach(function (bt, k) {
      var sp = s.spells[k], r = sp.cd > 0 ? sp.cd / sp.max : 0;
      bt.querySelector('.cdv').style.height = (r * 100) + '%';
      bt.querySelector('.cdt').textContent = sp.cd > 0 ? Math.ceil(sp.cd) : '';
      bt.classList.toggle('ready', sp.cd <= 0);
    });
    if (UI.towerOpen && UI.towerBtns) UI.towerBtns.forEach(function (bt) { bt.classList.toggle('no', s.gold < +bt.dataset.cost); });
    // Có thể xây tháp → nút Tháp sáng lên
    var freeSlot = false; for (i = 0; i < s.slots; i++) if (!s.towers[i]) freeSlot = true;
    UI.btnTower.classList.toggle('ready', !UI.towerOpen && freeSlot && s.towerAvail.length && s.gold >= CT.towerCost(s.era, s.towerAvail[0], 0));
  };

  /* =================== THÔNG BÁO GIỮA MÀN HÌNH =================== */
  UI.banner = function (txt, sub, dur, small) {
    var el = $('banner');
    el.innerHTML = txt + (sub ? '<small>' + sub + '</small>' : '');
    el.style.fontSize = small ? 'clamp(15px, 2.6vw, 24px)' : '';
    el.classList.add('show');
    clearTimeout(UI._bt);
    UI._bt = setTimeout(function () { el.classList.remove('show'); }, (dur || 2) * 1000);
  };

  /* =================== TẠM DỪNG =================== */
  UI.pause = function () {
    var b = UI.battle; if (!b || b.result) return;
    UI.paused = true;
    UI.modal('<h2>⏸️ Tạm Dừng</h2><div class="desc">' + (b.def ? b.def.name : 'Sinh Tồn') + ' · ' + tstr(b.t) + '</div>' +
      '<div class="row" style="display:flex;gap:8px;justify-content:center;align-items:center;margin:8px 0">🎵 <input type="range" id="pvM" min="0" max="100" value="' + Math.round(Save.d.music * 100) + '"> 🔊 <input type="range" id="pvS" min="0" max="100" value="' + Math.round(Save.d.sfx * 100) + '"></div>' +
      '<div class="acts"><button class="btn red" id="pQuit">🏳️ Rời trận</button><button class="btn" id="pRe">🔄 Chơi lại</button><button class="btn big gold" id="pGo">▶ Tiếp tục</button></div>');
    $('pvM').oninput = function () { Save.d.music = this.value / 100; A.setVolumes(Save.d.music, Save.d.sfx); Save.save(); };
    $('pvS').oninput = function () { Save.d.sfx = this.value / 100; A.setVolumes(Save.d.music, Save.d.sfx); Save.save(); };
    $('pGo').onclick = function () { UI.paused = false; UI.closeModal(); };
    $('pRe').onclick = function () { UI.paused = false; UI.startBattle(UI.lastOpt); };
    $('pQuit').onclick = function () {
      UI.paused = false;
      if (b.mode === 'survival') { b.result = { win: false, survival: true, time: b.t, kills: b.sides[0].kills, era: b.sides[0].era }; UI.showResult(); }
      else UI.leaveBattle();
    };
  };

  /* =================== KẾT QUẢ =================== */
  UI.showResult = function () {
    var b = UI.battle, r = b.result, D0 = B.DIFF[Save.d.diff], html = '', gems = 0, unlocks = [];
    if (UI.resultShown) return;
    UI.resultShown = true;
    var spOpenBefore = CT.SPELLS.filter(UI.spellOpen).map(function (x) { return x.id; });
    var survBefore = UI.survOpen();
    if (r.survival) {
      gems = Math.floor(r.time / B.SURV_GEMS_PER * D0.gems);
      var rec = r.time > Save.d.survBest;
      if (rec) { Save.d.survBest = Math.floor(r.time); Save.d.survEra = r.era; }
      Save.d.survKills = Math.max(Save.d.survKills, r.kills);
      html = '<h2>♾️ Hết Ngàn Năm!</h2><div class="desc">Trụ được <b>' + tstr(r.time) + '</b> · Tới ' + CT.ERAS[r.era].name + ' · Hạ ' + r.kills + ' quân địch</div>' +
        (rec ? '<div class="unlock">🏅 Kỷ lục mới!</div>' : '<div class="small">Kỷ lục: ' + tstr(Save.d.survBest) + '</div>');
      A.sfx('win');
    } else {
      var isC = b.mode === 'challenge';
      if (isC) {
        var c = b.opt.chal, old = Save.d.chal[c.id] || 0;
        if (r.win) { gems = Math.round(c.gems * D0.gems * (old ? 0.25 : 1)); Save.d.chal[c.id] = Math.max(old, r.stars); }
      } else {
        var i = b.def.i, base = B.gemsFirst(i) * D0.gems, o2 = Save.d.stars[i] || 0;
        if (r.win) {
          var ns = Math.max(o2, r.stars);
          gems = Math.round((o2 ? base * B.GEMS_REPLAY : base) + (ns - o2) * B.GEMS_STAR);
          Save.d.stars[i] = ns;
          Save.d.wins++;
        } else gems = Math.round(base * B.GEMS_LOSE);
      }
      html = '<h2 class="' + (r.win ? '' : 'lose') + '">' + (r.win ? '🏆 Chiến Thắng!' : '💀 Thất Bại') + '</h2>' +
        '<div class="stars">' + [0, 1, 2].map(function (k) { return k < r.stars ? '<b style="animation-delay:' + (0.2 + k * 0.25) + 's">★</b>' : '<i>★</i>'; }).join('') + '</div>' +
        '<div class="small">⏱ ' + tstr(r.time) + ' · 🏰 ' + Math.round(r.ratio * 100) + '% · ⚔️ hạ ' + r.kills + ' quân</div>';
      if (!r.win) html += '<div class="desc">Mẹo: nâng cấp ở 🏛️ Học Viện, dùng quân khắc chế, xây tháp và giữ phép cho Đợt tấn công lớn.</div>';
      A.sfx(r.win ? 'win' : 'lose');
    }
    Save.d.gems += gems;
    CT.SPELLS.forEach(function (sp) { if (UI.spellOpen(sp) && spOpenBefore.indexOf(sp.id) < 0) { unlocks.push('✨ Phép mới: ' + sp.icon + ' ' + sp.n); if (Save.d.equip.length < CT.upgEffect(Save.d.upg).spellSlots) Save.d.equip.push(sp.id); } });
    if (!survBefore && UI.survOpen()) unlocks.push('♾️ Mở chế độ Sinh Tồn');
    if (b.def && r.win && b.def.boss && b.def.era < 4 && b.mode === 'campaign') unlocks.push('🌅 Mở ' + CT.ERAS[b.def.era + 1].name + '!');
    if (b.def && r.win && b.mode === 'campaign') CT.CHALLENGES.forEach(function (c) { if (c.after === b.def.i) unlocks.push('🏆 Mở thử thách: ' + c.n); });
    if (b.def && r.win && b.def.i === 39 && b.mode === 'campaign') unlocks.push('🎉 Bạn đã chinh phục cả Ngàn Năm! Thử các thử thách và Sinh Tồn nhé.');
    Save.save();
    html += (gems ? '<div class="reward">+' + gems + ' 💎</div>' : '') + unlocks.map(function (u) { return '<div class="unlock">' + u + '</div>'; }).join('');
    var nextOk = b.mode === 'campaign' && r.win && b.def.i < 39;
    html += '<div class="acts"><button class="btn" id="rMap">🗺️ Bản đồ</button><button class="btn" id="rAca">🏛️ Học Viện</button><button class="btn" id="rRe">🔄 Đánh lại</button>' +
      (nextOk ? '<button class="btn big gold" id="rNext">Trận tiếp ▶</button>' : '') + '</div>';
    UI.modal(html);
    $('rMap').onclick = function () { UI.leaveBattle(); };
    $('rAca').onclick = function () { UI.leaveBattle(); UI.prevScr = 'map'; UI.show('academy'); };
    $('rRe').onclick = function () { UI.startBattle(UI.lastOpt); };
    if (nextOk) $('rNext').onclick = function () {
      var nb = CT.BATTLES[b.def.i + 1];
      UI.leaveBattle(); UI.mapEra = nb.era; UI.renderMap(); UI.openPre({ type: 'battle', i: nb.i });
    };
  };

  /* =================== KHỞI ĐỘNG =================== */
  UI.init = function () {
    Save.load();
    A.musicVol = Save.d.music; A.sfxVol = Save.d.sfx;
    UI.mapEra = lastOpenEra();
    var go = document.querySelectorAll('[data-go]');
    for (var i = 0; i < go.length; i++) go[i].addEventListener('click', function () { A.init(); A.sfx('click'); UI.show(this.dataset.go); });
    $('bPause').onclick = function () { UI.pause(); };
    $('bAuto').onclick = function () { UI.setAuto(!Save.d.auto); A.sfx('click'); UI.toast(Save.d.auto ? '🤖 Auto: máy tự luyện quân, xây tháp, dùng phép' : '🤖 Đã tắt Auto'); };
    $('bSpeed').onclick = function () {
      var b = UI.battle; if (!b) return;
      b.speed = b.speed > 1 ? 1 : 2; Save.d.speed = b.speed; Save.save();
      $('hSpd').textContent = 'x' + b.speed; $('bSpeed').classList.toggle('on', b.speed > 1); A.sfx('click');
    };
    $('modal').addEventListener('pointerdown', function (e) { if (e.target === this && UI.battle && UI.paused) { UI.paused = false; UI.closeModal(); } });
    bindSettings();
    // Âm thanh chỉ bật được sau lần chạm đầu tiên
    var unlock = function () { A.init(); A.setVolumes(Save.d.music, Save.d.sfx); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
    UI.show('title');
  };

})(window.CT = window.CT || {});
