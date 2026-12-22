/*
 * MÈO MUN ĐỘT NHẬP - ĐIỀU KHIỂN GAME
 *   1. LƯU     : đọc/ghi tiến trình (localStorage, tiền tố "mmdn_")
 *   2. MÀN HÌNH: tiêu đề, chọn màn, tủ đồ
 *   3. CHƠI    : lượt đi, lùi lại, gợi ý, thắng / bị phát hiện
 *   4. ĐIỀU KHIỂN: bàn phím, nút ảo, chạm / vuốt trên bản đồ
 *   5. VÒNG LẶP VẼ
 */
(function () {
  'use strict';
  const C = window.MeoCore, D = window.MeoData, R = window.MeoRender, A = window.MeoAudio;
  const LEVELS = window.MEO_LEVELS;
  const $ = (id) => document.getElementById(id);
  const CFG = C.CFG;
  const ANIM_MS = 150;
  R.init(document.getElementById('cv'));

  // Màn nào có vòng cổ -> vòng cổ số mấy
  const COLLAR_OF = {};
  (function () { let k = 0; for (const L of LEVELS) if (L.map.some((r) => r.indexOf('c') >= 0)) COLLAR_OF[L.id] = k++; })();

  // ======================= 1. LƯU TIẾN TRÌNH =======================
  const KEY = 'mmdn_save_v1';
  const Save = {
    d: null,
    def() {
      return { unlocked: 1, last: 1, stars: {}, best: {}, fishGot: {}, coins: 0, collars: [], hats: ['none'],
        hat: 'none', collar: -1, seen: {}, hints: {}, settings: { sound: true, preview: true, paths: true } };
    },
    load() {
      let d = null;
      try { const raw = localStorage.getItem(KEY); if (raw) d = JSON.parse(raw); } catch (e) { d = null; }
      this.d = Object.assign(this.def(), d || {});
      this.d.settings = Object.assign(this.def().settings, this.d.settings || {});
    },
    save() { try { localStorage.setItem(KEY, JSON.stringify(this.d)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ } },
    reset() { try { localStorage.removeItem(KEY); } catch (e) { /* bỏ qua */ } this.d = this.def(); },
  };
  Save.load();
  A.on = Save.d.settings.sound;

  const totalStars = () => Object.values(Save.d.stars).reduce((a, s) => a + (s & 1) + (s >> 1 & 1) + (s >> 2 & 1), 0);
  const starsOf = (id) => Save.d.stars[id] || 0;

  // ======================= 2. MÀN HÌNH =======================
  let screen = 'title';
  function show(id) {
    document.querySelectorAll('.screen').forEach((e) => e.classList.toggle('active', e.id === 'scr-' + id));
    screen = id;
    if (id === 'title') refreshTitle();
    if (id === 'map') refreshMap();
    if (id === 'shop') refreshShop();
    if (id === 'game') setTimeout(onResize, 0);
  }

  function refreshTitle() {
    const n = Math.min(Save.d.unlocked, LEVELS.length);
    $('b-continue').textContent = Save.d.unlocked <= 1 && !Save.d.stars[1] ? '▶ Bắt đầu chơi' : '▶ Chơi tiếp (Màn ' + Math.min(Save.d.last || n, 60) + ')';
    $('title-stats').textContent = '⭐ ' + totalStars() + '/180   🐟 ' + Save.d.coins + '   🎀 ' + Save.d.collars.length + '/' + D.COLLARS.length;
  }

  let mapZone = 0;
  function refreshMap() {
    $('map-stats').textContent = '⭐ ' + totalStars() + '/180  🐟 ' + Save.d.coins;
    const tabs = $('zone-tabs'); tabs.innerHTML = '';
    D.ZONES.forEach((z, i) => {
      const locked = Save.d.unlocked < i * 12 + 1;
      const b = document.createElement('button');
      b.className = 'zone-tab' + (i === mapZone ? ' on' : '') + (locked ? ' locked' : '');
      b.textContent = (locked ? '🔒 ' : '') + (i + 1) + '. ' + z.name;
      b.onclick = () => { A.click(); mapZone = i; refreshMap(); };
      tabs.appendChild(b);
    });
    const z = D.ZONES[mapZone];
    let zs = 0; for (let k = 1; k <= 12; k++) { const s = starsOf(mapZone * 12 + k); zs += (s & 1) + (s >> 1 & 1) + (s >> 2 & 1); }
    $('zone-head').innerHTML = '<h2>' + z.name + '</h2><p>' + z.sub + ' · Trùm: ' + z.boss + ' · ⭐ ' + zs + '/36</p>';
    const grid = $('level-grid'); grid.innerHTML = '';
    for (let k = 1; k <= 12; k++) {
      const id = mapZone * 12 + k, L = LEVELS[id - 1];
      const locked = id > Save.d.unlocked, st = starsOf(id);
      const b = document.createElement('button');
      b.className = 'lv' + (k === 12 ? ' boss' : '') + (locked ? ' locked' : '') + (id === Save.d.unlocked ? ' cur' : '');
      b.title = L.name;
      const coll = COLLAR_OF[id] != null ? (Save.d.collars.indexOf(COLLAR_OF[id]) >= 0 ? '🎀' : '·') : '';
      b.innerHTML = (k === 12 ? '<span class="tag">👑</span>' : coll ? '<span class="tag">' + coll + '</span>' : '') +
        (locked ? '🔒' : id) + '<span class="st">' + [1, 2, 4].map((m) => '<span class="' + (st & m ? 'on' : '') + '">★</span>').join('') + '</span>';
      if (!locked) b.onclick = () => { A.click(); startLevel(id); };
      grid.appendChild(b);
    }
    drawMenuBg($('mapcv'), mapZone);
  }

  function refreshShop() {
    $('shop-stats').textContent = '🐟 ' + Save.d.coins + '  🎀 ' + Save.d.collars.length + '/' + D.COLLARS.length;
    const hl = $('hat-list'); hl.innerHTML = '';
    D.HATS.forEach((h) => {
      const own = Save.d.hats.indexOf(h.id) >= 0;
      const b = document.createElement('button');
      b.className = 'chip' + (Save.d.hat === h.id ? ' on' : '');
      b.textContent = h.name + (own ? '' : ' · ' + h.price + '🐟');
      b.onclick = () => {
        if (own) { Save.d.hat = h.id; Save.save(); A.click(); }
        else if (Save.d.coins >= h.price) { Save.d.coins -= h.price; Save.d.hats.push(h.id); Save.d.hat = h.id; Save.save(); A.pick(); }
        else { A.bad(); alertCard('Chưa đủ cá', 'Cần ' + h.price + ' 🐟. Hãy lấy cá nhỏ và giành sao trong các màn nhé!'); }
        refreshShop();
      };
      hl.appendChild(b);
    });
    const cl = $('collar-list'); cl.innerHTML = '';
    const none = document.createElement('button');
    none.className = 'chip' + (Save.d.collar === -1 ? ' on' : ''); none.textContent = 'Không đeo';
    none.onclick = () => { Save.d.collar = -1; Save.save(); refreshShop(); };
    cl.appendChild(none);
    D.COLLARS.forEach((c, i) => {
      const own = Save.d.collars.indexOf(i) >= 0;
      const b = document.createElement('button');
      b.className = 'chip' + (own ? '' : ' locked') + (Save.d.collar === i ? ' on' : '');
      const col = c[1] === 'rainbow' ? 'linear-gradient(90deg,#f55,#fb3,#5d5,#5af,#a5f)' : c[1];
      b.innerHTML = '<span class="dot" style="background:' + col + '"></span>' + (own ? c[0] : '???');
      b.onclick = () => {
        if (!own) { const lv = Object.keys(COLLAR_OF).find((k) => COLLAR_OF[k] === i); alertCard('Vòng cổ bí ẩn', 'Tìm thấy ở Màn ' + lv + '. Nhặt vòng cổ rồi về ổ an toàn là có!'); return; }
        Save.d.collar = i; Save.save(); A.click(); refreshShop();
      };
      cl.appendChild(b);
    });
    drawMenuBg($('shopbg'), 4);
  }

  function cosmetics() {
    return { collar: Save.d.collar >= 0 ? D.COLLARS[Save.d.collar][1] : null, hat: Save.d.hat };
  }

  // ======================= 3. CHƠI =======================
  const G = {
    L: null, P: null, s: null, hist: [], acts: [], anim: null, queue: null, over: null,
    hint: null, dirMode: null, preview: null, caughtInfo: null, hintsUsed: 0, busy: false, fxText: [],
  };

  function startLevel(id) {
    const L = LEVELS[id - 1];
    G.L = L; G.P = C.parse(L); G.s = C.initState(G.P);
    G.hist = []; G.acts = []; G.anim = null; G.queue = null; G.over = null;
    G.hint = null; G.dirMode = null; G.caughtInfo = null; G.hintsUsed = 0;
    Save.d.last = id; Save.save();
    show('game');
    R.setLevel(G.P, L.zone - 1);
    onResize();
    buildSkillPad();
    updateHud(); updatePreview();
    showTutorials(L);
  }

  function featuresOf(L, P) {
    const f = [];
    if (L.id === 1) f.push('basic');
    const has = (ch) => L.map.some((r) => r.indexOf(ch) >= 0);
    if (has('*')) f.push('bush');
    for (const g of L.guards) f.push('g_' + g.t);
    for (const k of ['meo', 'nhay', 'len', 'dung']) if (L.skills[k] > 0) f.push('s_' + k);
    if (L.skills.gam) f.push('s_gam');
    if (has('B')) f.push('s_push');
    if (has('~')) f.push('water');
    if (has('=')) f.push('fence');
    if (has('_')) f.push('slip');
    if (/[1-4]/.test(L.map.join(''))) f.push('pipe');
    if (has('E')) f.push('exit');
    if (P.items.filter((i) => i.kind === 'F').length > 1) f.push('fish2');
    if (has('c')) f.push('collar');
    return [...new Set(f)];
  }

  function showTutorials(L) {
    const list = featuresOf(L, G.P).filter((k) => !Save.d.seen[k]);
    const next = () => {
      const k = list.shift();
      if (!k) { closeModal(); toast(L.id + '. ' + L.name, 1800); return; }
      Save.d.seen[k] = 1; Save.save();
      let title, text, ill = k;
      if (k.startsWith('g_')) {
        const t = k.slice(2), info = D.GUARDS[t];
        title = t === 'boss' ? 'Trùm: ' + D.ZONES[L.zone - 1].boss : info.name; text = info.info;
      } else if (k.startsWith('s_')) {
        const sk = D.SKILLS[k.slice(2)];
        title = 'Kỹ năng mới: ' + sk.name; text = sk.info + (sk.key ? ' (Phím ' + sk.key + ')' : '');
      } else { const t = D.TUTORIAL[k]; title = t.title; text = t.text; }
      openModal('<canvas class="ill" width="240" height="180"></canvas><h2>' + title + '</h2><p>' + text + '</p><div class="row"><button class="btn big" id="tut-ok">Hiểu rồi!</button></div>');
      const cv = document.querySelector('#modal-card canvas.ill');
      if (cv && R.drawIllustration) R.drawIllustration(cv, ill, L.zone - 1, cosmetics());
      $('tut-ok').onclick = () => { A.click(); next(); };
    };
    if (list.length) next(); else toast(L.id + '. ' + L.name, 1800);
  }

  function updateHud() {
    const L = G.L, P = G.P, s = G.s;
    $('hud-name').textContent = L.id + '. ' + L.name;
    const optN = P.items.filter((i) => i.kind === 'o').length;
    let got = 0; P.items.forEach((it, i) => { if (it.kind === 'o' && (s.items & (1 << i))) got++; });
    const bigN = P.items.filter((i) => i.kind === 'F').length;
    let bigGot = 0; P.items.forEach((it, i) => { if (it.kind === 'F' && (s.items & (1 << i))) bigGot++; });
    $('hud-info').innerHTML = 'Lượt <b>' + s.t + '</b>/' + L.par + ' · 🐠 ' + bigGot + '/' + bigN + (optN ? ' · 🐟 ' + got + '/' + optN : '') + ' · ' + '★'.repeat(0) + '💡' + Math.max(0, CFG.HINT_FREE_PER_LEVEL - G.hintsUsed) + ' miễn phí';
    // nút kỹ năng
    document.querySelectorAll('.sk').forEach((b) => {
      const k = b.dataset.k;
      let n = k === 'gam' ? -1 : s.ch[['meo', 'nhay', 'len', 'dung'].indexOf(k)];
      const ct = b.querySelector('.ct');
      if (ct) ct.textContent = n;
      b.classList.toggle('off', n === 0);
      b.classList.toggle('sel', !!(G.dirMode && G.dirMode.k === k));
    });
    $('b-undo').disabled = !G.hist.length;
    document.querySelector('.dpad').classList.toggle('dirmode', !!G.dirMode);
  }

  function buildSkillPad() {
    const pad = $('pad-skill'); pad.innerHTML = '';
    const sk = G.L.skills;
    const list = ['meo', 'nhay', 'len', 'dung'].filter((k) => sk[k] > 0);
    if (sk.gam && G.P.hasCam) list.push('gam');
    for (const k of list) {
      const info = D.SKILLS[k];
      const b = document.createElement('button');
      b.className = 'sk'; b.dataset.k = k;
      b.innerHTML = '<span class="ic">' + info.icon + '</span><span class="nm">' + info.name + '</span>' + (k === 'gam' ? '' : '<span class="ct">0</span>');
      b.onclick = () => skillPress(k);
      pad.appendChild(b);
    }
    if (!list.length) {
      const d = document.createElement('div');
      d.style.cssText = 'color:#8f95c9;font-weight:800;font-size:13px;text-align:center;max-width:160px';
      d.textContent = 'Đi từng bước, nấp vào chỗ kín, chờ kẻ canh quay đi.';
      pad.appendChild(d);
    }
  }

  function skillPress(k) {
    if (G.over || G.anim) return;
    A.click();
    if (k === 'meo') return act('M');
    if (k === 'dung') return act('P');
    if (k === 'gam') return act('G');
    if (G.dirMode && G.dirMode.k === k) { G.dirMode = null; updateHud(); return; }
    const n = G.s.ch[k === 'nhay' ? 1 : 2];
    if (n <= 0) { toast('Đã hết lượt dùng ' + D.SKILLS[k].name); A.bad(); return; }
    const targets = [0, 1, 2, 3].map((d) => {
      const a = (k === 'nhay' ? 'J' : 'Y') + C.DIRS[d];
      const r = C.step(G.P, G.s, a, false, true);
      if (r.r === 'bad') return -1;
      return k === 'nhay' ? r.s.cat : C.nb(G.P, G.s.cat, d);
    });
    if (targets.every((t) => t < 0)) { toast(k === 'nhay' ? 'Không có chỗ nào nhảy tới được' : 'Không có ô trống bên cạnh để đặt len'); A.bad(); return; }
    G.dirMode = { k, targets };
    toast('Chọn hướng ' + (k === 'nhay' ? 'nhảy' : 'đặt cuộn len'), 1400);
    updateHud();
  }

  function act(a) {
    if (G.over) return;
    if (G.anim) { G.queue = a; return; }
    if (G.dirMode && 'URDL'.indexOf(a) >= 0 && a.length === 1) {
      a = (G.dirMode.k === 'nhay' ? 'J' : 'Y') + a; G.dirMode = null;
    } else if (G.dirMode) G.dirMode = null;
    const r = C.step(G.P, G.s, a, true);
    if (r.r === 'bad') {
      A.bad();
      if (a === 'G') toast('Phải đứng sát bên Đèn Rọi mới gặm dây được');
      else if (a[0] === 'J') toast('Không nhảy hướng đó được');
      else if (a[0] === 'Y') toast('Không đặt len ở đó được');
      R.nudge && R.nudge(a);
      updateHud();
      return;
    }
    const prev = G.s;
    G.hist.push(prev); G.acts.push(a);
    G.s = r.s;
    G.anim = { from: prev, ev: r.ev, t0: performance.now(), dur: r.ev && r.ev.path.length > 2 ? ANIM_MS * Math.min(3, r.ev.path.length - 1) * 0.8 : ANIM_MS, r };
    // âm thanh & hiệu ứng
    const ev = r.ev;
    if (ev.meow) { A.meow(); R.addFx && R.addFx({ type: 'meow', c: prev.cat }); }
    else if (ev.jump) A.jump();
    else if (ev.pose) { A.pose(); R.addFx && R.addFx({ type: 'pose', c: prev.cat }); }
    else if (ev.gnaw.length) { A.gnaw(); ev.gnaw.forEach((i) => R.addFx && R.addFx({ type: 'spark', c: G.P.guards[i].cell })); }
    else if (ev.yarn >= 0) A.yarn();
    else if (a === 'W') A.wait();
    else A.step();
    if (ev.push) { if (ev.sink >= 0) { A.splash(); R.addFx && R.addFx({ type: 'splash', c: ev.sink }); } else A.push(); }
    if (ev.pipe) A.pipe();
    if (ev.tangle.length) { A.tangle(); ev.tangle.forEach((i) => R.addFx && R.addFx({ type: 'tangle', i })); }
    for (const ii of ev.pick) {
      const it = G.P.items[ii];
      if (it.kind === 'F') { A.big(); R.addFx && R.addFx({ type: 'text', c: it.cell, text: 'Cá lớn!', color: '#ffcf5a' }); }
      else if (it.kind === 'o') { A.pick(); R.addFx && R.addFx({ type: 'text', c: it.cell, text: '+🐟', color: '#9fd8ff' }); }
      else { A.big(); R.addFx && R.addFx({ type: 'text', c: it.cell, text: 'Vòng cổ!', color: '#ff7eb6' }); }
      R.addFx && R.addFx({ type: 'burst', c: it.cell, color: it.kind === 'F' ? '#ffcf5a' : it.kind === 'o' ? '#9fd8ff' : '#ff7eb6' });
    }
    // gợi ý: nếu đi đúng gợi ý thì bỏ bước đó, sai thì xoá gợi ý
    if (G.hint) { if (G.hint.acts[0] === a) { G.hint.acts.shift(); G.hint.steps.shift(); if (!G.hint.acts.length) G.hint = null; } else G.hint = null; }
    if (r.r === 'win') G.over = 'win';
    else if (r.r === 'caught') { G.over = 'caught'; G.caughtInfo = { by: r.by, how: r.how }; }
    updateHud();
  }

  function finishAnim() {
    const r = G.anim.r;
    G.anim = null;
    if (r.r === 'win') { onWin(); return; }
    if (r.r === 'caught') { onCaught(r); return; }
    updatePreview();
    if (G.queue) { const q = G.queue; G.queue = null; act(q); }
  }

  function updatePreview() {
    if (!Save.d.settings.preview || G.over) { G.preview = null; return; }
    const r = C.step(G.P, G.s, 'W', false, true);
    G.preview = r.s;
  }

  function undo() {
    if (G.anim) return;
    if (!G.hist.length) return;
    A.click();
    G.s = G.hist.pop(); G.acts.pop();
    G.over = null; G.caughtInfo = null; G.hint = null; G.dirMode = null;
    closeModal();
    updateHud(); updatePreview();
  }
  function restart() {
    if (G.anim) return;
    A.click();
    G.s = C.initState(G.P); G.hist = []; G.acts = []; G.over = null; G.caughtInfo = null; G.hint = null; G.dirMode = null;
    closeModal(); updateHud(); updatePreview();
  }

  function onCaught(r) {
    A.caught();
    R.shake = 10; R.flash = 1;
    const G0 = G.P.guards[r.by];
    const who = G0.t === 'boss' ? D.ZONES[G.L.zone - 1].boss : D.GUARDS[G0.t].name;
    const how = r.how === 'touch' ? 'đụng trúng Mun' : G0.t === 'cho' ? 'đánh hơi thấy Mun' : 'nhìn thấy Mun';
    setTimeout(() => {
      if (G.over !== 'caught') return;
      openModal('<h2>Ối! Bị phát hiện!</h2><p><b>' + who + '</b> đã ' + how + '.</p><p style="color:#b8bde6;font-size:14px">Mẹo: viền nét đứt cho biết lượt sau họ sẽ nhìn đâu.</p>' +
        '<div class="row"><button class="btn big" id="c-undo">↶ Lùi 1 bước</button><button class="btn" id="c-restart">⟳ Chơi lại</button></div>' +
        '<div class="row"><button class="btn ghost" id="c-hint">💡 Gợi ý</button><button class="btn ghost" id="c-menu">🗺️ Chọn màn</button></div>');
      $('c-undo').onclick = undo;
      $('c-restart').onclick = restart;
      $('c-hint').onclick = () => { undo(); setTimeout(hint, 50); };
      $('c-menu').onclick = () => { closeModal(); show('map'); };
    }, 650);
  }

  function onWin() {
    A.win();
    const L = G.L, P = G.P, s = G.s;
    const s2 = (s.items & P.optMask) === P.optMask;
    const s3 = s.t <= L.par;
    const mask = 1 | (s2 ? 2 : 0) | (s3 ? 4 : 0);
    const old = starsOf(L.id);
    let coins = 0;
    if (!(old & 1)) coins += D.REWARD.STAR1;
    if ((mask & 2) && !(old & 2)) coins += D.REWARD.STAR2;
    if ((mask & 4) && !(old & 4)) coins += D.REWARD.STAR3;
    // cá nhỏ lần đầu lấy được
    const got = Save.d.fishGot[L.id] || 0;
    let newFish = 0;
    P.items.forEach((it, i) => { if (it.kind === 'o' && (s.items & (1 << i)) && !(got & (1 << i))) newFish++; });
    Save.d.fishGot[L.id] = got | (s.items & P.optMask);
    coins += newFish * D.REWARD.PER_SMALL_FISH;
    Save.d.coins += coins;
    Save.d.stars[L.id] = old | mask;
    Save.d.best[L.id] = Math.min(Save.d.best[L.id] || 999, s.t);
    let collarMsg = '';
    if ((s.items & P.collarMask) && COLLAR_OF[L.id] != null && Save.d.collars.indexOf(COLLAR_OF[L.id]) < 0) {
      Save.d.collars.push(COLLAR_OF[L.id]);
      collarMsg = '<p>🎀 Nhận <b>' + D.COLLARS[COLLAR_OF[L.id]][0] + '</b>! Vào Tủ đồ để đeo.</p>';
    }
    const firstClear = Save.d.unlocked === L.id;
    if (L.id < LEVELS.length) Save.d.unlocked = Math.max(Save.d.unlocked, L.id + 1);
    Save.d.last = Math.min(LEVELS.length, L.id + 1);
    Save.save();
    const optN = P.items.filter((i) => i.kind === 'o').length;
    const zoneDone = L.id % 12 === 0 && firstClear;
    const st = (on) => '<span class="' + (on ? 'on' : 'off') + '">★</span>';
    setTimeout(() => {
      openModal('<h2>' + (L.id % 12 === 0 ? '👑 Hạ trùm rồi!' : 'Mun về ổ an toàn!') + '</h2>' +
        '<div class="stars">' + st(1) + st(s2) + st(s3) + '</div>' +
        '<div class="goals"><div>' + '✔ Mang cá lớn về' + '</div>' +
        '<div>' + (s2 ? '✔' : '✘') + ' Lấy hết cá nhỏ' + (optN ? '' : ' (màn này không có)') + '</div>' +
        '<div>' + (s3 ? '✔' : '✘') + ' Xong trong ' + L.par + ' lượt (bạn: ' + s.t + ')</div></div>' +
        (coins ? '<p>Thưởng: <b>+' + coins + ' 🐟</b></p>' : '') + collarMsg +
        (zoneDone && L.id < 60 ? '<p>Mở khu mới: <b>' + D.ZONES[L.zone].name + '</b>!</p>' : '') +
        (L.id === 60 ? '<p>🎉 Mun đã đột nhập thành công cả 5 khu! Thử giành đủ 180 sao nhé!</p>' : '') +
        '<div class="row">' + (L.id < 60 ? '<button class="btn big" id="w-next">Màn tiếp ▶</button>' : '') +
        '<button class="btn" id="w-again">⟳ Chơi lại</button><button class="btn" id="w-map">🗺️</button></div>');
      if ($('w-next')) $('w-next').onclick = () => { closeModal(); startLevel(L.id + 1); };
      $('w-again').onclick = () => { closeModal(); startLevel(L.id); };
      $('w-map').onclick = () => { closeModal(); mapZone = Math.floor(Math.min(59, L.id) / 12); show('map'); };
    }, 500);
  }

  // ----- Gợi ý -----
  function hint() {
    if (G.anim || G.over) return;
    if (G.dirMode) { G.dirMode = null; updateHud(); }
    const free = G.hintsUsed < CFG.HINT_FREE_PER_LEVEL;
    if (!free && Save.d.coins < CFG.HINT_COST) { A.bad(); toast('Cần ' + CFG.HINT_COST + ' 🐟 để xem gợi ý (đã dùng hết lượt miễn phí)'); return; }
    let path = null;
    const sol = G.L.sol.split(',');
    if (G.acts.every((a, i) => sol[i] === a)) path = sol.slice(G.acts.length);
    const finish = (p) => {
      if (!p || !p.length) { toast('Từ chỗ này khó thoát lắm! Thử lùi lại vài bước hoặc chơi lại nhé.', 2600); return; }
      if (!free) Save.d.coins -= CFG.HINT_COST;
      G.hintsUsed++; Save.d.hints[G.L.id] = (Save.d.hints[G.L.id] || 0) + 1; Save.save();
      const acts = p.slice(0, CFG.HINT_STEPS);
      // tính ô mèo sẽ tới để vẽ số thứ tự
      let s = G.s; const steps = [];
      for (const a of acts) { const r = C.step(G.P, s, a, false); steps.push({ c: r.s.cat, a }); s = r.s; }
      G.hint = { acts, steps };
      toast('Gợi ý: ' + acts.map(actName).join(' → '), 3200);
      updateHud();
    };
    if (path) finish(path);
    else {
      toast('Mun đang nghĩ...', 800);
      setTimeout(() => {
        const r = C.solve(G.P, G.s, { cap: CFG.SOLVER_CAP });
        finish(r.path);
      }, 40);
    }
  }
  function actName(a) {
    const dn = { U: 'Lên', R: 'Phải', D: 'Xuống', L: 'Trái' };
    if (dn[a]) return dn[a];
    if (a === 'W') return 'Chờ';
    if (a === 'M') return 'Kêu Meo';
    if (a === 'P') return 'Đứng Hình';
    if (a === 'G') return 'Gặm Dây';
    if (a[0] === 'J') return 'Nhảy ' + dn[a[1]];
    if (a[0] === 'Y') return 'Len ' + dn[a[1]];
    return a;
  }

  // ======================= HỘP THOẠI =======================
  function openModal(html) { $('modal-card').innerHTML = html; $('modal').classList.add('show'); }
  function closeModal() { $('modal').classList.remove('show'); }
  const modalOpen = () => $('modal').classList.contains('show');
  function alertCard(t, p) {
    openModal('<h2>' + t + '</h2><p>' + p + '</p><div class="row"><button class="btn big" id="a-ok">OK</button></div>');
    $('a-ok').onclick = closeModal;
  }
  let toastT = 0;
  function toast(msg, ms) {
    const t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), ms || 2000);
  }

  function pauseMenu() {
    if (G.anim) return;
    openModal('<h2>Tạm dừng</h2><p>' + G.L.id + '. ' + G.L.name + '</p>' +
      '<div class="row"><button class="btn big" id="p-go">▶ Chơi tiếp</button></div>' +
      '<div class="row"><button class="btn" id="p-restart">⟳ Chơi lại</button><button class="btn" id="p-map">🗺️ Chọn màn</button></div>' +
      '<div class="row"><button class="btn" id="p-help">📖 Kẻ canh & kỹ năng</button><button class="btn" id="p-set">⚙️ Cài đặt</button></div>' +
      '<div class="row"><button class="btn ghost" id="p-home">🏠 Màn hình chính</button></div>');
    $('p-go').onclick = () => { closeModal(); if (G.over === 'caught') onCaught({ by: G.caughtInfo.by, how: G.caughtInfo.how }); };
    $('p-restart').onclick = restart;
    $('p-map').onclick = () => { closeModal(); mapZone = G.L.zone - 1; show('map'); };
    $('p-help').onclick = helpCard;
    $('p-set').onclick = () => settingsCard(pauseMenu);
    $('p-home').onclick = () => { closeModal(); show('title'); };
  }
  function helpCard() {
    let h = '<h2>Sổ tay của Mun</h2><div class="list">';
    h += '<div><b>Luật chơi:</b> Mun đi 1 bước thì mọi kẻ canh cũng đi 1 bước. Bước vào ô sáng đỏ (đang bị nhìn) là lộ. Viền nét đứt: chỗ họ nhìn ở lượt sau. Bấm vào kẻ canh để xem cách họ canh gác.</div>';
    for (const k in D.GUARDS) if (Save.d.seen['g_' + k]) h += '<div><b>' + D.GUARDS[k].name + ':</b> ' + D.GUARDS[k].info + '</div>';
    for (const k in D.SKILLS) if (Save.d.seen['s_' + k]) h += '<div><b>' + D.SKILLS[k].icon + ' ' + D.SKILLS[k].name + (D.SKILLS[k].key ? ' (' + D.SKILLS[k].key + ')' : '') + ':</b> ' + D.SKILLS[k].info + '</div>';
    h += '<div><b>Bàn phím:</b> mũi tên/WASD đi · Space chờ · M meo · J + hướng nhảy · Y + hướng len · P đứng hình · G gặm dây · Z lùi · R chơi lại · H gợi ý</div>';
    h += '</div><div class="row"><button class="btn big" id="h-ok">Đóng</button></div>';
    openModal(h);
    $('h-ok').onclick = () => (screen === 'game' ? pauseMenu() : closeModal());
  }
  function settingsCard(back) {
    const st = Save.d.settings;
    const row = (id, name, on) => '<div class="toggle"><span>' + name + '</span><button class="btn ' + (on ? 'ok' : '') + '" id="' + id + '">' + (on ? 'Bật' : 'Tắt') + '</button></div>';
    openModal('<h2>Cài đặt</h2>' + row('t-sound', '🔊 Âm thanh', st.sound) + row('t-prev', '👀 Hiện chỗ kẻ canh sẽ nhìn ở lượt sau', st.preview) + row('t-path', '👣 Hiện đường đi tuần', st.paths) +
      '<div class="row"><button class="btn big" id="t-ok">Xong</button></div><div class="row"><button class="btn danger" id="t-reset">Xoá tiến trình</button></div>');
    $('t-sound').onclick = () => { st.sound = !st.sound; A.on = st.sound; Save.save(); settingsCard(back); };
    $('t-prev').onclick = () => { st.preview = !st.preview; Save.save(); if (G.P) updatePreview(); settingsCard(back); };
    $('t-path').onclick = () => { st.paths = !st.paths; Save.save(); settingsCard(back); };
    $('t-ok').onclick = () => (back ? back() : closeModal());
    $('t-reset').onclick = () => {
      openModal('<h2>Xoá hết tiến trình?</h2><p>Sao, cá, vòng cổ và mũ sẽ mất hết.</p><div class="row"><button class="btn danger" id="r-yes">Xoá</button><button class="btn" id="r-no">Thôi</button></div>');
      $('r-yes').onclick = () => { Save.reset(); A.on = true; closeModal(); show('title'); };
      $('r-no').onclick = () => settingsCard(back);
    };
  }

  // ======================= 4. ĐIỀU KHIỂN =======================
  document.addEventListener('keydown', (e) => {
    A.unlock();
    if (screen !== 'game') {
      if (e.key === 'Escape' && modalOpen()) closeModal();
      return;
    }
    if (modalOpen()) {
      if (G.over === 'caught' && (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace')) { e.preventDefault(); undo(); }
      else if (G.over === 'caught' && (e.key === 'r' || e.key === 'R')) restart();
      else if (e.key === 'Enter') { const b = document.querySelector('#modal-card .btn.big'); if (b) b.click(); }
      else if (e.key === 'Escape' && !G.over) closeModal();
      return;
    }
    const k = e.key;
    const map = { ArrowUp: 'U', ArrowDown: 'D', ArrowLeft: 'L', ArrowRight: 'R', w: 'U', s: 'D', a: 'L', d: 'R', W: 'U', S: 'D', A: 'L', D: 'R' };
    if (map[k]) { e.preventDefault(); pressDp(map[k]); act(map[k]); return; }
    if (k === ' ' || k === '.') { e.preventDefault(); pressDp('W'); act('W'); return; }
    if (k === 'm' || k === 'M') return skillIf('meo');
    if (k === 'j' || k === 'J') return skillIf('nhay');
    if (k === 'y' || k === 'Y') return skillIf('len');
    if (k === 'p' || k === 'P') return skillIf('dung');
    if (k === 'g' || k === 'G') return skillIf('gam');
    if (k === 'z' || k === 'Z' || k === 'Backspace' || k === 'u' || k === 'U') { e.preventDefault(); return undo(); }
    if (k === 'r' || k === 'R') return restart();
    if (k === 'h' || k === 'H') return hint();
    if (k === 'Escape') { if (G.dirMode) { G.dirMode = null; updateHud(); } else pauseMenu(); }
  });
  function skillIf(k) { if (document.querySelector('.sk[data-k="' + k + '"]')) skillPress(k); }
  function pressDp(a) {
    const b = document.querySelector('.dp[data-a="' + a + '"]');
    if (b) { b.classList.add('press'); setTimeout(() => b.classList.remove('press'), 110); }
  }

  // nút ảo: bấm giữ để đi liên tục
  document.querySelectorAll('.dp').forEach((b) => {
    let rep = 0;
    const start = (e) => {
      e.preventDefault(); A.unlock();
      act(b.dataset.a);
      clearInterval(rep);
      if (b.dataset.a !== 'W') rep = setInterval(() => { if (!G.anim && !G.over) act(b.dataset.a); }, 260);
    };
    const stop = () => clearInterval(rep);
    b.addEventListener('pointerdown', start);
    b.addEventListener('pointerup', stop); b.addEventListener('pointerleave', stop); b.addEventListener('pointercancel', stop);
  });

  // chạm / vuốt trên bản đồ
  const cv = $('cv');
  let tStart = null;
  cv.addEventListener('pointerdown', (e) => { A.unlock(); tStart = { x: e.offsetX, y: e.offsetY, t: performance.now() }; });
  cv.addEventListener('pointerup', (e) => {
    if (!tStart || !G.P || G.over) return;
    const dx = e.offsetX - tStart.x, dy = e.offsetY - tStart.y;
    tStart = null;
    if (Math.hypot(dx, dy) > 24) { // vuốt
      act(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'R' : 'L') : (dy > 0 ? 'D' : 'U'));
      return;
    }
    const c = R.cellAt(e.offsetX, e.offsetY);
    if (c < 0) return;
    if (G.dirMode) {
      const d = G.dirMode.targets.indexOf(c);
      if (d >= 0) act(C.DIRS[d]); else { G.dirMode = null; updateHud(); }
      return;
    }
    // bấm vào kẻ canh -> xem thông tin
    for (let i = 0; i < G.P.guards.length; i++) {
      if (C.gCell(G.P, G.s, i) === c) {
        const t = G.P.guards[i].t;
        toast((t === 'boss' ? D.ZONES[G.L.zone - 1].boss + ': ' : D.GUARDS[t].name + ': ') + D.GUARDS[t].info, 3800);
        R.selGuard = i; setTimeout(() => { if (R.selGuard === i) R.selGuard = -1; }, 3800);
        return;
      }
    }
    const W = G.P.W, cx = G.s.cat % W, cy = G.s.cat / W | 0, tx = c % W, ty = c / W | 0;
    if (c === G.s.cat) { act('W'); return; }
    if (Math.abs(tx - cx) + Math.abs(ty - cy) === 1) act(tx > cx ? 'R' : tx < cx ? 'L' : ty > cy ? 'D' : 'U');
    else if (tx === cx || ty === cy) act(tx > cx ? 'R' : tx < cx ? 'L' : ty > cy ? 'D' : 'U');
  });

  $('b-pause').onclick = () => { A.click(); pauseMenu(); };
  $('b-undo').onclick = undo;
  $('b-restart').onclick = restart;
  $('b-hint').onclick = () => { A.unlock(); hint(); };
  $('b-continue').onclick = () => { A.unlock(); A.click(); startLevel(Math.min(Save.d.last || 1, Save.d.unlocked)); };
  $('b-levels').onclick = () => { A.unlock(); A.click(); mapZone = Math.floor((Math.min(Save.d.unlocked, 60) - 1) / 12); show('map'); };
  $('b-shop').onclick = () => { A.unlock(); A.click(); show('shop'); };
  $('b-settings').onclick = () => { A.click(); settingsCard(null); };
  $('b-map-back').onclick = () => { A.click(); show('title'); };
  $('b-shop-back').onclick = () => { A.click(); show('title'); };
  $('modal').addEventListener('pointerdown', (e) => { if (e.target.id === 'modal' && !G.over && screen !== 'game') closeModal(); });

  // ======================= 5. VÒNG LẶP VẼ =======================
  function onResize() {
    const st = $('stage');
    if (screen === 'game' && st.clientWidth) R.resize(st.clientWidth, st.clientHeight);
    const bg = $('bgcv');
    if (bg) { bg.width = innerWidth * Math.min(2, devicePixelRatio || 1); bg.height = innerHeight * Math.min(2, devicePixelRatio || 1); }
    if (screen === 'map') drawMenuBg($('mapcv'), mapZone);
    if (screen === 'shop') drawMenuBg($('shopbg'), 4);
  }
  addEventListener('resize', onResize);
  addEventListener('orientationchange', () => setTimeout(onResize, 200));
  if (window.ResizeObserver) new ResizeObserver(onResize).observe($('stage'));

  function drawMenuBg(cv, zi) {
    if (!cv) return;
    const dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = cv.clientWidth * dpr; cv.height = cv.clientHeight * dpr;
    if (R.drawMenuBg) R.drawMenuBg(cv, zi, performance.now() / 1000);
    else { const g = cv.getContext('2d'); const z = D.ZONES[zi]; const gr = g.createLinearGradient(0, 0, 0, cv.height); gr.addColorStop(0, z.sky[0]); gr.addColorStop(1, z.sky[1]); g.fillStyle = gr; g.fillRect(0, 0, cv.width, cv.height); }
  }

  function frame(now) {
    const t = now / 1000;
    if (screen === 'game' && G.P) {
      let anim = null;
      if (G.anim) {
        const k = Math.min(1, (now - G.anim.t0) / G.anim.dur);
        anim = { from: G.anim.from, ev: G.anim.ev, t: easeInOut(k) };
        if (k >= 1) { finishAnim(); anim = null; }
      }
      R.draw({ s: G.s, anim, time: t, preview: G.anim ? null : G.preview, hint: G.hint && G.hint.steps, dirMode: G.dirMode,
        caught: G.over === 'caught' ? G.caughtInfo : null, won: G.over === 'win', cos: cosmetics(), paths: Save.d.settings.paths, L: G.L });
    } else if (screen === 'title') {
      const bg = $('bgcv');
      if (R.drawTitle) R.drawTitle(bg, t, cosmetics());
      else drawMenuBg(bg, 0);
    } else if (screen === 'shop') {
      const sc = $('shopcv');
      if (R.drawCatPortrait) R.drawCatPortrait(sc, t, cosmetics());
    }
    requestAnimationFrame(frame);
  }
  const easeInOut = (k) => k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  show('title');
  onResize();
  requestAnimationFrame(frame);
  // cho phép kiểm thử tự động
  window.MeoGame = { G, startLevel, act, undo, restart, hint, Save, show };
})();
