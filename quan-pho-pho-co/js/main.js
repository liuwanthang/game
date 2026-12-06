/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — main.js
 * Luồng chính: vòng lặp khung hình, điều khiển (chuột/cảm ứng/phím),
 * chuyển màn hình, xử lý sự kiện game → âm thanh + hiệu ứng, lưu game.
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const A = QP.Art, R = QP.Render, UI = QP.UI, AU = QP.Audio;
  const B = QP.BALANCE;

  const cv = document.getElementById('cv');
  const ctx = cv.getContext('2d');
  let save = QP.Store.load();
  let S = null;              // ca đang chơi
  let L = null;              // bố cục hiện tại
  let mode = 'menu';         // 'menu' | 'play' | 'paused' | 'over'
  let clock = 0;             // thời gian thực (giây) cho hoạt ảnh
  let W = 0, H = 0, dpr = 1, scale = 1, offX = 0, offY = 0, VW = 1280, VH = 720, portrait = false;
  let pxScale = 1;           // độ phân giải cho ảnh đệm
  let menuTheme = 'phoco';
  let settingsBack = 'map';
  const view = { coinShown: 0, starPop: [0, 0, 0], helperAct: {}, press: {}, decos: [], hint: null, shake: 0 };

  AU.setSound(save.settings.sound);
  AU.setMusic(save.settings.music);

  /* ---------------- Kích thước màn hình ---------------- */
  function resize() {
    dpr = Math.min(2, G.devicePixelRatio || 1);
    W = G.innerWidth;
    H = G.innerHeight;
    cv.width = Math.round(W * dpr);
    cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px';
    cv.style.height = H + 'px';
    portrait = W / H < 1.05;
    // Kích thước ảo: giữ cạnh nhỏ nhất, kéo dài cạnh còn lại theo màn hình
    if (portrait) { VW = 720; VH = 1280; if (H / W > VH / VW) VH = Math.round((VW * H) / W); else VW = Math.round((VH * W) / H); }
    else { VW = 1280; VH = 720; if (W / H > VW / VH) VW = Math.round((VH * W) / H); else VH = Math.round((VW * H) / W); }
    scale = Math.min(W / VW, H / VH);
    offX = (W - VW * scale) / 2;
    offY = (H - VH * scale) / 2;
    const ps = Math.round(scale * dpr * 4) / 4;
    if (ps !== pxScale) { pxScale = ps; A.clearCache(); }
    if (S) relayout();
  }
  function relayout() {
    L = R.layout(S, portrait, VW, VH);
  }
  G.addEventListener('resize', resize);
  G.addEventListener('orientationchange', () => setTimeout(resize, 200));

  /* ---------------- Màn hình ---------------- */
  function goTitle() { mode = 'menu'; S = null; UI.title(); }
  function goMap() {
    mode = 'menu'; S = null;
    // mặc định mở quán cao nhất đã mở
    if (UI.mapLoc == null) UI.mapLoc = 0;
    menuTheme = QP.LOCATIONS[UI.mapLoc].theme;
    UI.map(save);
  }
  function startShift(loc, idx, endless) {
    S = QP.createShift(save, loc, idx, endless ? 'endless' : 'shift');
    view.coinShown = 0;
    view.starPop = [0, 0, 0];
    view.helperAct = {};
    view.press = {};
    view.hint = null;
    view.decos = QP.DECOS.filter((d) => d.loc === loc && save.deco[d.id]);
    view.lastStars = 0;
    R.parts.length = 0;
    relayout();
    mode = 'play';
    UI.hide();
  }
  function endShift() {
    mode = 'over';
    const res = QP.finishShift(save, S);
    QP.Store.save(save);
    UI.result(save, S, res);
    // âm thanh + hiệu ứng sao
    if (S.mode === 'endless' || res.stars > 0) {
      AU.play('win');
      for (let k = 0; k < res.stars; k++) setTimeout(() => AU.play('star', k), 500 + k * 380);
      if (res.stars === 3) for (let i = 0; i < 3; i++) setTimeout(() => R.burst('confetti', VW * (0.2 + i * 0.3), VH * 0.3, 40, { colors: ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb'], speed: 420, up: 260, life: 2.2, size: 14, grav: 380 }), 400 + i * 300);
    } else AU.play('lose');
    const qn = QP.questsReadyCount(save);
    if (qn) setTimeout(() => UI.toast(`<img src="${A.iconURL('quest', 64)}"> Có ${qn} nhiệm vụ nhận thưởng!`), 1500);
    if (res.firstClear && S.idx === B.SHIFTS_PER_LOC - 1 && S.loc < QP.LOCATIONS.length - 1) {
      if (QP.isLocUnlocked(save, S.loc + 1)) setTimeout(() => UI.toast(`Mở khoá <b>${QP.LOCATIONS[S.loc + 1].name}</b>!`, 3000), 1200);
      else setTimeout(() => UI.toast(`Cần ${B.STAR_GATE[S.loc + 1]} sao để mở quán mới`, 3000), 1200);
    }
  }
  function pauseGame() {
    if (mode !== 'play') return;
    mode = 'paused';
    UI.pause(save, S);
  }

  /* ---------------- Nút bấm giao diện ---------------- */
  UI.init({
    act(a, d) {
      AU.init();
      switch (a) {
        case 'play':
          // mở sẵn quán cao nhất
          for (let i = QP.LOCATIONS.length - 1; i >= 0; i--) if (QP.isLocUnlocked(save, i)) { UI.mapLoc = i; break; }
          if (!save.tutorialDone) { UI.mapLoc = 0; UI.pre(save, 0, 0); view.preLoc = 0; view.preIdx = 0; }
          else goMap();
          break;
        case 'map': goMap(); break;
        case 'loc': UI.mapLoc = +d.i; menuTheme = QP.LOCATIONS[UI.mapLoc].theme; UI.map(save); break;
        case 'shift': view.preLoc = UI.mapLoc; view.preIdx = +d.i; UI.pre(save, UI.mapLoc, +d.i); break;
        case 'endless': view.preLoc = UI.mapLoc; UI.preEndless(save, UI.mapLoc); break;
        case 'start': startShift(view.preLoc, view.preIdx, false); break;
        case 'startEndless': startShift(view.preLoc, 0, true); break;
        case 'resume': mode = 'play'; UI.hide(); break;
        case 'restart':
          if (S && S.mode === 'endless') startShift(S.loc, 0, true);
          else if (S) { view.preLoc = S.loc; view.preIdx = S.idx; UI.pre(save, S.loc, S.idx); mode = 'menu'; }
          break;
        case 'quit': goMap(); break;
        case 'next': view.preLoc = S.loc; view.preIdx = S.idx + 1; UI.mapLoc = S.loc; mode = 'menu'; UI.pre(save, S.loc, S.idx + 1); break;
        case 'nextLoc': UI.mapLoc = S.loc + 1; view.preLoc = S.loc + 1; view.preIdx = 0; mode = 'menu'; UI.pre(save, S.loc + 1, 0); break;
        case 'shop': UI.shop(save); break;
        case 'shopTab': UI.shopTab = d.tab; UI.shop(save); break;
        case 'buy':
          if (QP.buy(save, d.kind, d.id)) {
            AU.play('buy');
            QP.Store.save(save);
            UI.shop(save);
            UI.toast('Đã mua!');
          }
          break;
        case 'quests': UI.quests(save); break;
        case 'claim':
          if (QP.claimQuest(save, d.id)) { AU.play('coin'); QP.Store.save(save); UI.quests(save); UI.toast(`<img src="${A.iconURL('coin', 64)}"> Nhận thưởng!`); }
          break;
        case 'settings': settingsBack = UI.current === 'title' ? 'backTitle' : 'map'; UI.settings(save, settingsBack); break;
        case 'backTitle': goTitle(); break;
        case 'toggleSound':
          save.settings.sound = !save.settings.sound; AU.setSound(save.settings.sound); QP.Store.save(save);
          if (UI.current === 'pause') UI.pause(save, S); else UI.settings(save, settingsBack);
          break;
        case 'toggleMusic':
          save.settings.music = !save.settings.music; AU.setMusic(save.settings.music); QP.Store.save(save);
          if (UI.current === 'pause') UI.pause(save, S); else UI.settings(save, settingsBack);
          break;
        case 'toggleHints': save.settings.hints = !save.settings.hints; QP.Store.save(save); UI.settings(save, settingsBack); break;
        case 'reset': UI.settings(save, settingsBack, true); break;
        case 'resetYes': save = QP.Store.reset(); UI.mapLoc = 0; UI.toast('Đã xoá tiến trình'); goTitle(); break;
      }
    },
  });

  /* ---------------- Điều khiển trong ca ---------------- */
  function toVirtual(cx, cy) { return { x: (cx - offX) / scale, y: (cy - offY) / scale }; }
  function doAction(a) {
    if (!S || mode !== 'play' || !a) return;
    if (a.k === 'pause') { pauseGame(); return; }
    const r = QP.act(S, a);
    if (a.k === 'src' && r.ok) view.press[a.id] = 0.25;
    if (a.k === 'trash') AU.play('tap');
  }
  cv.addEventListener('pointerdown', (e) => {
    AU.init();
    if (mode !== 'play') return;
    e.preventDefault();
    const p = toVirtual(e.clientX, e.clientY);
    doAction(R.hitTest(S, L, p.x, p.y));
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  G.addEventListener('keydown', (e) => {
    if (e.key === 'p' || e.key === 'P' || e.key === 'Escape') {
      if (mode === 'play') pauseGame();
      else if (mode === 'paused') { mode = 'play'; UI.hide(); }
      return;
    }
    if (mode !== 'play') return;
    const n = parseInt(e.key, 10);
    if (n >= 1 && n <= S.stations.length) doAction({ k: 'cook', s: n - 1 });
    if (e.key === 't' || e.key === 'T') doAction({ k: 'trash' });
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseGame(); });

  /* ---------------- Sự kiện game → âm thanh, hiệu ứng ---------------- */
  function coinTarget() { return { x: L.pause.x + L.pause.w + 40, y: 38 }; }
  function headPos(c) {
    const p = R.customerPos(c, L);
    return { x: p.x, y: p.y + p.bob - 110 * L.pScale };
  }
  function handleEvents() {
    for (const ev of S.events) {
      switch (ev.type) {
        case 'arrive': ev.c.arriveT = clock; AU.play('arrive'); break;
        case 'cook': {
          AU.play('cook');
          const c = R.slotCenter(L, ev.s, ev.i);
          R.burst('spark', c.x, c.y, 6, { speed: 120, up: 60, life: 0.5, size: 10, color: '#fff7c2', grav: 0 });
          break;
        }
        case 'ready': {
          AU.play('ready');
          const c = R.slotCenter(L, ev.s, ev.i);
          R.burst('spark', c.x, c.y, 8, { speed: 160, up: 80, life: 0.6, size: 12, color: '#fff59d', grav: 100 });
          break;
        }
        case 'top': {
          AU.play('top');
          const c = R.slotCenter(L, ev.s, ev.i);
          R.burst('spark', c.x, c.y, 5, { speed: 100, up: 60, life: 0.4, size: 9, color: '#ffffff', grav: 0 });
          break;
        }
        case 'serve': {
          AU.play('serve');
          const h = headPos(ev.c);
          for (let i = 0; i < 3; i++) R.addPart({ kind: 'heart', x: h.x + (i - 1) * 22, y: h.y, vx: (i - 1) * 30, vy: -120 - i * 20, life: 0.9, size: 11, grav: -40 });
          break;
        }
        case 'pay': {
          AU.play('coin');
          const h = headPos(ev.c);
          const ct = coinTarget();
          R.coinFly(h.x, h.y, Math.min(8, 3 + Math.floor(ev.total / 15)), ct.x, ct.y);
          R.text(h.x, h.y - 30, '+' + ev.total, '#ffe066', 34);
          if (ev.tip > 0) R.text(h.x, h.y + 4, 'Boa ' + ev.tip, '#9ff5c4', 22, 1.1);
          if (ev.combo >= 2) { AU.play('combo', ev.combo); R.text(VW / 2, L.counterY - 160, 'Combo x' + ev.combo + '!', '#ffd23f', 46, 1.2); }
          if (ev.c.type === 'critic') { R.burst('confetti', h.x, h.y, 30, { colors: ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff'], speed: 300, up: 200, life: 1.6, size: 12, grav: 400 }); R.text(h.x, h.y - 70, 'Tuyệt hảo!', '#ffffff', 34); }
          R.burst('star', h.x, h.y, 5, { speed: 220, up: 160, life: 0.9, size: 12, grav: 500 });
          setTimeout(() => { view.coinTarget = 1; }, 600);
          break;
        }
        case 'angry': {
          AU.play('angry');
          const h = headPos(ev.c);
          R.burst('puff', h.x, h.y - 30, 6, { speed: 60, up: 40, life: 0.9, size: 16, color: '#8d8d8d', grav: -30 });
          R.text(h.x, h.y - 60, 'Hừm!', '#ff8a80', 34);
          view.shake = 0.25;
          break;
        }
        case 'burnt': {
          AU.play('burnt');
          const c = R.slotCenter(L, ev.s, ev.i);
          R.burst('smoke', c.x, c.y, 8, { speed: 60, up: 60, life: 1.2, size: 10, grav: -40 });
          R.text(c.x, c.y - 40, 'Cháy rồi!', '#ff8a80', 26);
          break;
        }
        case 'trash': {
          AU.play('trash');
          const c = R.slotCenter(L, ev.s, ev.i);
          R.burst('puff', c.x, c.y, 6, { speed: 90, up: 30, life: 0.5, size: 10, color: '#cfd8dc', grav: 0 });
          if (ev.helper) view.helperAct[ev.helper] = 0.8;
          break;
        }
        case 'nope': AU.play('nope'); view.shake = 0.12; break;
        case 'helper': AU.play('helper'); view.helperAct[ev.id] = 0.8; break;
      }
    }
    S.events.length = 0;
  }

  /* ---------------- Vòng lặp ---------------- */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    if (S && (mode === 'play' || mode === 'over' || mode === 'paused')) {
      if (mode === 'play') {
        QP.update(S, dt);
        handleEvents();
        if (S.done) endShift();
      }
      // tiền chạy số
      view.coinShown += (S.coins - view.coinShown) * Math.min(1, dt * 6);
      if (Math.abs(S.coins - view.coinShown) < 0.5) view.coinShown = S.coins;
      S.P.targets.forEach((tg, i) => {
        if (S.mode === 'shift' && view.coinShown >= tg && view.lastStars <= i) { view.lastStars = i + 1; view.starPop[i] = 0.5; AU.play('star', i); }
        view.starPop[i] = Math.max(0, view.starPop[i] - dt);
      });
      for (const k in view.helperAct) view.helperAct[k] = Math.max(0, view.helperAct[k] - dt);
      for (const k in view.press) view.press[k] = Math.max(0, view.press[k] - dt);
      // gợi ý
      const g = S.loc * B.SHIFTS_PER_LOC + S.idx;
      const wantHint = S.mode === 'shift' && (S.tutorial || (save.settings.hints && (g < B.EASY_SHIFTS || S.idx === 0)));
      view.hint = wantHint && mode === 'play' && (S.tutorial || S.lastAction > B.HINT_IDLE) ? QP.hint(S) : null;
      R.updateParts(dt);
      view.shake = Math.max(0, view.shake - dt);

      ctx.fillStyle = '#2b1a10';
      ctx.fillRect(0, 0, cv.width, cv.height);
      const sh = view.shake > 0 ? Math.sin(clock * 90) * 4 * (view.shake / 0.25) : 0;
      ctx.setTransform(scale * dpr, 0, 0, scale * dpr, (offX + sh * scale) * dpr, offY * dpr);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, VW, VH);
      ctx.clip();
      R.drawGame(ctx, S, L, clock, pxScale, view);
      if (view.hint) drawHintBanner();
      ctx.restore();
    } else {
      // màn menu: vẽ cảnh quán + đầu bếp
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      R.drawMenuScene(ctx, W, H, clock, menuTheme);
      R.updateParts(dt);
      R.drawParts(ctx);
    }
    requestAnimationFrame(frame);
  }

  // Dòng chữ hướng dẫn kèm bàn tay
  function drawHintBanner() {
    const a = view.hint;
    let text = '';
    if (a.k === 'cook') text = 'Chạm ' + S.stations[a.s].def.name + ' để nấu';
    else if (a.k === 'top') text = 'Món chín rồi! Chạm ' + QP.TOPPINGS[a.top].name + ' để thêm vào';
    else if (a.k === 'slot') text = S.stations[a.s].slots[a.i].st === 'burnt' ? 'Chạm món cháy để bỏ đi' : 'Chạm món đã xong để mang cho khách';
    else if (a.k === 'src') text = 'Chạm ' + QP.SOURCES[a.id].name + ' để mang cho khách';
    if (!text) return;
    ctx.save();
    ctx.font = `900 ${portrait ? 30 : 26}px "Baloo 2","Nunito",system-ui,sans-serif`;
    const w = ctx.measureText(text).width + 40;
    const x = VW / 2 - w / 2, y = L.hudH + (portrait ? 60 : 4);
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    A.rr(ctx, x, y, w, 46, 23);
    ctx.fill();
    ctx.strokeStyle = '#ff9f43';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#7a3e12';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, VW / 2, y + 24);
    ctx.restore();
  }

  // Icon tab trình duyệt vẽ bằng canvas
  try {
    const link = document.createElement('link');
    link.rel = 'icon';
    link.href = A.iconURL('bowl', 64);
    document.head.appendChild(link);
  } catch (e) { /* bỏ qua */ }

  /* Khởi động. Khi chạy trong Claude (artifact), giữ tiến trình qua các lần
   * cập nhật trang bằng window.claude.hot (nếu có); ngoài ra dùng localStorage. */
  function start(data) {
    if (data && data.save) { save = QP.Store.fromData(data.save); AU.setSound(save.settings.sound); AU.setMusic(save.settings.music); }
    resize();
    goTitle();
    requestAnimationFrame(frame);
  }
  const hot = G.claude && G.claude.hot;
  if (hot && hot.snapshot) { try { hot.snapshot(() => ({ save })); } catch (e) { /* bỏ qua */ } }
  if (hot && hot.ready) hot.ready(start);
  else start((hot && hot.data) || {});

  // Cho phép test tự động truy cập trạng thái
  G.__qp = { get S() { return S; }, get save() { return save; }, get mode() { return mode; }, get L() { return L; } };
})(window);
