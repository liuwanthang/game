/* =====================================================================
   VÒNG LẶP GAME + ĐIỀU KHIỂN (bàn phím, cần gạt, nút cảm ứng)
   Chế độ: menu · field (chiến trường) · trans (chuyển cảnh) · duel (đối kháng)
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.Main = (function () {
  const $ = id => document.getElementById(id);
  const cv = $('cv'), g = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1, mode = 'menu', paused = false, F = null, D = null, ctx = null, trans = null, last = 0, time = 0, hudTick = 0;
  TQ.load();

  /* ---------- Kích thước màn hình ---------- */
  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1); W = innerWidth; H = innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  }
  addEventListener('resize', resize); resize();

  /* ---------- Điều khiển ---------- */
  const held = {}, pressed = new Set(), joy = { x: 0, y: 0, id: null };
  const KEY = { KeyJ: 'a', KeyK: 'b', KeyL: 'g', KeyU: 's0', KeyI: 's1', KeyO: 's2', KeyP: 's3', Digit1: 's0', Digit2: 's1', Digit3: 's2', Digit4: 's3', Space: 'ult', KeyZ: 'a', KeyX: 'b', KeyC: 'g' };
  const DIRK = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down' };
  addEventListener('keydown', e => {
    TQ.Audio.init();
    if (e.code === 'Escape' || e.code === 'Enter' && paused) { if (mode !== 'menu') togglePause(); e.preventDefault(); return; }
    if (e.code === 'KeyT' && mode === 'field') { toggleAuto(); return; }
    const k = KEY[e.code] || DIRK[e.code];
    if (k) { if (!held[k]) pressed.add(k); held[k] = true; if (mode !== 'menu') e.preventDefault(); }
  });
  addEventListener('keyup', e => { const k = KEY[e.code] || DIRK[e.code]; if (k) held[k] = false; });
  addEventListener('blur', () => { for (const k in held) held[k] = false; });
  // nút cảm ứng
  document.querySelectorAll('.pb').forEach(b => {
    const k = b.dataset.k;
    b.addEventListener('pointerdown', e => { e.preventDefault(); TQ.Audio.init(); b.setPointerCapture(e.pointerId); held[k] = true; pressed.add(k); b.classList.add('down'); });
    const up = () => { held[k] = false; b.classList.remove('down'); };
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
  });
  // cần gạt nổi: chạm đâu ở nửa trái thì gốc cần gạt đặt ở đó
  const joyEl = $('joy'), base = $('joyBase'), knob = $('joyKnob');
  joyEl.addEventListener('pointerdown', e => {
    e.preventDefault(); TQ.Audio.init(); joy.id = e.pointerId; joyEl.setPointerCapture(e.pointerId);
    const r = joyEl.getBoundingClientRect(); joy.cx = e.clientX; joy.cy = e.clientY;
    base.style.left = (e.clientX - r.left) + 'px'; base.style.top = (e.clientY - r.top) + 'px'; joyMove(e);
  });
  function joyMove(e) {
    if (e.pointerId !== joy.id) return;
    let dx = e.clientX - joy.cx, dy = e.clientY - joy.cy; const d = Math.hypot(dx, dy), R = 52;
    if (d > R) { dx *= R / d; dy *= R / d; }
    joy.x = dx / R; joy.y = dy / R; knob.style.transform = `translate(${dx}px,${dy}px)`;
    const up = joy.y < -0.6; if (up && !joy.wasUp) pressed.add('jup'); joy.wasUp = up;
  }
  joyEl.addEventListener('pointermove', joyMove);
  const joyEnd = e => { if (e.pointerId !== joy.id) return; joy.id = null; joy.x = joy.y = 0; joy.wasUp = false; knob.style.transform = ''; };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);
  const isTouch = matchMedia('(pointer: coarse)').matches || 'ontouchstart' in window;

  function moveVec() {
    let x = (held.right ? 1 : 0) - (held.left ? 1 : 0), y = (held.down ? 1 : 0) - (held.up ? 1 : 0);
    if (joy.id !== null) { x = joy.x; y = joy.y; }
    return { x, y };
  }
  function fieldInput() {
    const m = moveVec();
    const inp = { mx: m.x, my: m.y, a: pressed.has('a') || !!held.a, b: pressed.has('b'), g: pressed.has('g'), s: [0, 1, 2, 3].map(i => pressed.has('s' + i)), ult: pressed.has('ult') };
    inp.manual = Math.hypot(m.x, m.y) > 0.2 || inp.a || inp.b || inp.g || inp.s.some(x => x) || inp.ult;
    return inp;
  }
  function duelInput() {
    const c = D.f[0].ctrl, jx = joy.id !== null ? joy.x : 0, jy = joy.id !== null ? joy.y : 0;
    c.left = !!held.left || jx < -0.4; c.right = !!held.right || jx > 0.4;
    c.down = !!held.down || jy > 0.55; c.up = !!held.up || jy < -0.6;
    c.G = !!held.g;
    if (pressed.has('a')) c.L = true; if (pressed.has('b')) c.H = true;
    for (let i = 0; i < 4; i++) if (pressed.has('s' + i)) c.S[i] = true;
    if (pressed.has('ult')) c.ult = true;
    if (pressed.has('up') || pressed.has('jup')) c.upE = true;
  }

  /* ---------- Bắt đầu trận ---------- */
  function startBattle(bi, heroId, hard) {
    TQ.Audio.init();
    F = TQ.Field.create(bi, heroId, hard);
    ctx = { kind: 'camp', bi, heroId, hard };
    enterField();
    TQ.UI.toast(TQ.BATTLES[bi].sub + ' — ' + TQ.F_TIP(bi), 3200);
  }
  TQ.F_TIP = bi => bi === 0 ? 'Chém lính, hạ Đội trưởng, đứng trong đồn để chiếm.' : bi === 4 ? 'Từ đây địch mạnh hơn nhiều. Nhớ đỡ đòn!' : 'Chiếm đồn để mở cổng bản doanh.';
  function enterField() {
    mode = 'field'; paused = false;
    TQ.UI.show(null);
    $('hud').classList.remove('hide'); $('duelPause').classList.add('hide');
    $('pad').classList.toggle('hide', !isTouch); document.body.classList.remove('duel');
    document.querySelector('.pb.g span').textContent = 'LƯỚT';
    $('autoBtn').classList.toggle('on', F.auto);
    setSkillLabels(F.P.skills);
    $('hName').textContent = F.P.h.name; $('hLv').textContent = 'Cấp ' + TQ.S.heroes[F.P.id].lv;
    TQ.Audio.musicOn = true;
    pressed.clear();
  }
  function setSkillLabels(skills) {
    document.querySelectorAll('.pb.sk').forEach((b, i) => { const s = skills[i]; b.querySelector('span').textContent = s ? s.name : '—'; b.classList.toggle('off', !s); });
  }
  function startDuel(foeGid, foeSt, heroId, opts) {
    const h = TQ.HERO_BY_ID[heroId], st = TQ.heroStats(heroId), gd = TQ.GENERALS[foeGid];
    D = TQ.Duel.create({
      hero: { name: h.name, look: h.look, el: h.el, st, skills: TQ.equipped(heroId), ult: h.ult, startRage: Math.max(st.startRage, opts.rage || 0) },
      foe: { name: gd.name, look: gd.look, el: gd.skills[0].el, st: foeSt, skills: gd.skills.concat([null, null, null, null]).slice(0, 4), ult: gd.ult, ai: foeSt.ai },
      bi: opts.bi, theme: opts.theme,
    });
    D.f[1].gid = foeGid;
    mode = 'duel'; paused = false; TQ.UI.show(null);
    $('hud').classList.add('hide'); $('duelPause').classList.remove('hide');
    $('pad').classList.toggle('hide', !isTouch); document.body.classList.add('duel');
    document.querySelector('.pb.g span').textContent = 'ĐỠ';
    setSkillLabels(D.f[0].skills);
    pressed.clear();
    if (isTouch && H > W) { $('rotateHint').classList.remove('hide'); setTimeout(() => $('rotateHint').classList.add('hide'), 3500); }
  }
  function duelFromField(gen) {
    const bi = F.bi, power = TQ.CB.GENERAL_POWER[bi] * (gen.boss ? 1 : TQ.CB.SUB_GENERAL_POWER);
    const st = TQ.genStats(gen.gid, bi, F.hard, null, power);
    startDuel(gen.gid, st, F.P.id, { bi, theme: F.theme, rage: Math.round(F.rage * 0.5) });
    ctx.gen = gen;
  }

  /* ---------- Đấu trường ---------- */
  function startArena(heroId) {
    TQ.Audio.init();
    const pool = TQ.metGenerals();
    const order = []; for (let i = 0; i < TQ.CB.ARENA_FIGHTS; i++) order.push(pool[Math.floor(Math.random() * pool.length)]);
    ctx = { kind: 'arena', heroId, i: 0, order, gold: 0, xp: 0, loot: [] };
    nextArena();
  }
  function nextArena() {
    const i = ctx.i, hs = TQ.heroStats(ctx.heroId);
    const ref = { hp: hs.hp, atk: hs.atk, def: hs.def }, aiIdx = Math.min(14, 2 + i);
    const st = TQ.genStats(ctx.order[i], aiIdx, false, ref, TQ.CB.ARENA_POWER(i));
    const themes = Object.keys(TQ.THEMES);
    startDuel(ctx.order[i], st, ctx.heroId, { bi: aiIdx, theme: themes[i % themes.length] });
    TQ.UI.toast(`Đấu trường – trận ${i + 1}/${TQ.CB.ARENA_FIGHTS}`, 1800);
  }

  /* ---------- Kết thúc ---------- */
  function afterDuel() {
    const res = D.done; D = null;
    if (res.won) { TQ.S.stats.gens++; if (res.finisher) TQ.S.stats.finishers++; }
    TQ.save();
    if (ctx.kind === 'camp') {
      TQ.Field.duelDone(F, ctx.gen, res.won, res.finisher);
      enterField();
      if (F.result) finishBattle();
    } else {
      if (res.won) {
        const i = ctx.i, gold = Math.round(TQ.CB.ARENA_GOLD(i) * (1 + TQ.tfx('gold'))), xp = Math.round((60 + i * 30) * (1 + TQ.S.heroes[ctx.heroId].lv * 0.12));
        ctx.gold += gold + (res.finisher ? 20 : 0); ctx.xp += xp;
        const lt = TQ.awardLoot(ctx.order[ctx.i], TQ.CB.ARENA_LOOT_CHANCE); if (lt) { ctx.loot.push(lt); TQ.save(); TQ.UI.toast(`${lt.icon} Chiến lợi phẩm: ${lt.name}${lt.isNew ? '' : ' cấp ' + lt.lv}`, 2400); }
        ctx.i++;
        if (ctx.i >= TQ.CB.ARENA_FIGHTS) return endArena(true);
        nextArena();
      } else endArena(false);
    }
  }
  function endArena(all) {
    mode = 'menu'; hideGame();
    const S = TQ.S, wins = ctx.i;
    ctx.xp = Math.round(ctx.xp * (1 + TQ.tfx('xp')));
    S.gold += ctx.gold; const ups = TQ.giveXPAll(ctx.heroId, ctx.xp);
    const rec = wins > S.arenaBest; if (rec) S.arenaBest = wins;
    TQ.save();
    showResult(all ? 'Vô địch đấu trường!' : 'Đấu trường kết thúc', Math.min(3, Math.floor(wins / 3)), [
      ['Trận thắng', wins + '/' + TQ.CB.ARENA_FIGHTS + (rec ? ' (kỷ lục mới!)' : '')], ['Vàng', '+' + TQ.fmt(ctx.gold)], ['Kinh nghiệm', '+' + TQ.fmt(ctx.xp) + (ups ? ` · lên ${ups} cấp!` : '')]], ctx.loot.map(l => `${l.icon} Chiến lợi phẩm: ${l.name}${l.isNew ? ' (mới)' : ' lên cấp ' + l.lv}`), 'arena');
  }
  function finishBattle() {
    const C = TQ.CB, S = TQ.S, bi = F.bi, win = F.result === 'win', prev = S.camp[bi] || {};
    const rep = prev.won && !(F.hard && !prev.hard) ? C.REPLAY_REWARD : 1, hm = F.hard ? C.HARD_REWARD : 1;
    const koNeed = 100 + bi * 30;
    const stars = win ? 1 + (F.ko >= koNeed ? 1 : 0) + (F.lostDuels === 0 ? 1 : 0) : 0;
    let xp = F.xp * (win ? 1 : 0.5), gold = F.gold * (win ? 1 : 0.5);
    if (win) { xp += (C.XP_WIN_BASE + C.XP_WIN_PER_BATTLE * bi) * rep * hm; gold += (C.GOLD_WIN_BASE + C.GOLD_WIN_PER_BATTLE * bi) * rep * hm; }
    gold = Math.round(gold * (1 + TQ.tfx('gold'))); xp = Math.round(xp * (1 + TQ.tfx('xp')));
    const lv0 = S.heroes[F.P.id].lv;
    const ups = TQ.giveXPAll(F.P.id, xp);
    S.gold += gold; S.stats.ko += F.ko; S.stats.playSec += Math.round(F.time);
    let newHeroes = [];
    if (win) { S.camp[bi] = { won: true, stars: Math.max(prev.stars || 0, stars), hard: prev.hard || F.hard }; newHeroes = TQ.syncNewHeroes(); }
    TQ.save();
    const unlockSkill = TQ.CB.SKILL_UNLOCK_LV.map((l, i) => l > lv0 && l <= S.heroes[F.P.id].lv ? TQ.HERO_BY_ID[F.P.id].skills[i].name : null).filter(Boolean);
    const notes = [];
    for (const l of F.loot) notes.push(`${l.icon} Chiến lợi phẩm: ${l.name}${l.isNew ? ' (mới – đã tự đeo nếu còn chỗ)' : ' lên cấp ' + l.lv}`);
    if (ups) notes.push(`${F.P.h.name} lên cấp ${S.heroes[F.P.id].lv}!`);
    if (unlockSkill.length) notes.push('Chiêu mới: ' + unlockSkill.join(', '));
    newHeroes.forEach(h => notes.push(`Tướng mới gia nhập: ${h.name} (cấp ${S.heroes[h.id].lv})`));
    if (win && bi === 3) notes.push('Từ trận sau, quân địch mạnh hơn hẳn. Hãy rèn đồ ở Doanh trại!');
    if (win && bi === TQ.BATTLES.length - 1) notes.push('Bạn đã hoàn thành chiến dịch! Thử Ác chiến và Đấu trường.');
    mode = 'menu'; hideGame();
    showResult(win ? 'Đại thắng!' : 'Thất bại', stars, [
      ['Thời gian', fmtT(F.time)], ['Hạ lính', TQ.fmt(F.ko) + (win ? ` (cần ${koNeed} cho ★)` : '')], ['Thua đối kháng', F.lostDuels + (win ? ' (0 lần cho ★)' : '')],
      ['Kinh nghiệm', '+' + TQ.fmt(xp)], ['Vàng', '+' + TQ.fmt(gold)]], notes, 'camp');
    if (win) TQ.Audio.play('lvup');
  }
  function showResult(title, stars, rows, notes, back) {
    TQ.UI.show('result');
    $('resTitle').textContent = title;
    $('resStars').innerHTML = [0, 1, 2].map(i => `<span class="${i < stars ? 'on' : ''}">★</span>`).join('');
    $('resBody').innerHTML = rows.map(r => `<div class="rl"><span>${TQ.UI.esc(r[0])}</span><b>${TQ.UI.esc(r[1])}</b></div>`).join('') + notes.map(n => `<div class="new">${TQ.UI.esc(n)}</div>`).join('');
    $('resNext').onclick = () => TQ.UI.show(back);
    $('resBar').onclick = () => TQ.UI.openBarracks(back);
  }
  const fmtT = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  function hideGame() { $('hud').classList.add('hide'); $('pad').classList.add('hide'); $('duelPause').classList.add('hide'); TQ.Audio.musicOn = false; }

  /* ---------- Tạm dừng / auto ---------- */
  function togglePause() {
    if (mode === 'menu') return;
    paused = !paused;
    if (paused) { TQ.UI.show('pause'); $('soundBtn').textContent = 'Âm thanh: ' + (TQ.S.set.sound ? 'bật' : 'tắt'); $('quitBtn').textContent = ctx && ctx.kind === 'arena' ? 'Rời đấu trường' : 'Rút quân (bỏ trận)'; }
    else TQ.UI.show(null);
  }
  function toggleAuto() { if (!F) return; F.auto = !F.auto; $('autoBtn').classList.toggle('on', F.auto); TQ.UI.toast(F.auto ? 'Auto: BẬT – tự đánh, chiếm đồn, dừng trước tướng địch' : 'Auto: TẮT', 1600); }
  $('pauseBtn').onclick = togglePause; $('duelPause').onclick = togglePause;
  $('autoBtn').onclick = toggleAuto;
  $('resumeBtn').onclick = togglePause;
  $('soundBtn').onclick = () => { TQ.S.set.sound = !TQ.S.set.sound; TQ.S.set.music = TQ.S.set.sound; TQ.save(); $('soundBtn').textContent = 'Âm thanh: ' + (TQ.S.set.sound ? 'bật' : 'tắt'); };
  $('quitBtn').onclick = () => {
    paused = false;
    if (ctx && ctx.kind === 'arena' && D) { D = null; endArena(false); return; }
    mode = 'menu'; D = null; hideGame(); F = null; TQ.UI.show('camp');
  };

  /* ---------- HUD chiến trường (DOM) ---------- */
  function hud() {
    const P = F.P;
    $('hpF').style.width = (P.hp / P.maxHp * 100) + '%'; $('hpT').textContent = TQ.fmt(P.hp) + ' / ' + TQ.fmt(P.maxHp);
    $('rgF').style.width = F.rage + '%'; $('rgT').textContent = F.rage >= 100 ? 'VÔ SONG SẴN SÀNG – Space' : 'Nộ ' + Math.floor(F.rage) + '%';
    $('rgF').parentNode.classList.toggle('full', F.rage >= 100);
    $('koT').textContent = TQ.fmt(F.ko); $('tmT').textContent = fmtT(F.time); $('gdT').textContent = TQ.fmt(F.gold);
    const html = F.obj.map(o => `<li class="${o.done ? 'done' : ''}">${TQ.UI.esc(o.s)}</li>`).join('');
    if (html !== hud.last) { $('objs').innerHTML = html; hud.last = html; }
    $('autoMsg').classList.toggle('hide', !(F.auto && F.autoMsg)); $('autoMsg').textContent = F.autoMsg;
    padCds(P.skills, P.cds, F.rage, P.st.cdr);
  }
  function padCds(skills, cds, rage, cdr) {
    if (!isTouch) return;
    document.querySelectorAll('.pb.sk').forEach((b, i) => { const s = skills[i]; const full = s ? s.cd * (mode === 'duel' ? TQ.CB.DUEL_CD_MULT : 1) * (1 - (cdr || 0)) : 1; b.querySelector('i').style.setProperty('--cd', s && cds[i] > 0 ? (cds[i] / full * 100) + '%' : '0%'); });
    document.querySelector('.pb.ult').classList.toggle('ready', rage >= 100);
    document.querySelector('.pb.ult i').style.setProperty('--cd', (100 - rage) + '%');
  }

  /* ---------- Vòng lặp ---------- */
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0); last = now; time += dt;
    g.setTransform(DPR, 0, 0, DPR, 0, 0);
    if (mode === 'menu') { menuBg(); pressed.clear(); return; }
    if (!paused) {
      if (mode === 'field') {
        TQ.Field.update(F, dt, fieldInput());
        TQ.Audio.tick(dt, 1);
        if (F.pendingDuel && !trans) { trans = { t: 1.1, gen: F.pendingDuel }; mode = 'trans'; TQ.Audio.play('gong'); }
        else if (F.result) { finishBattle(); pressed.clear(); return; }
      } else if (mode === 'trans') {
        trans.t -= dt; TQ.Field.stepFx(F, dt);
        if (trans.t <= 0) { const gen = trans.gen; trans = null; duelFromField(gen); }
      } else if (mode === 'duel') {
        duelInput();
        TQ.Duel.update(D, dt);
        TQ.Audio.tick(dt, 2);
        if (D && D.done) { afterDuel(); pressed.clear(); return; }
      }
    }
    pressed.clear();
    // vẽ
    if (mode === 'field' || mode === 'trans') {
      TQ.Draw.field(g, F, W, H, time);
      const mw = Math.min(150, W * 0.3); TQ.Draw.minimap(g, F, W - mw - 10, W < 640 ? 122 : 10, mw);
      TQ.Draw.fieldCine(g, F, W, H, time);
      drawMsgs();
      if (mode === 'trans') drawTrans();
      if (++hudTick % 2 === 0 && mode === 'field') hud();
    } else if (mode === 'duel' && D) {
      TQ.Draw.duel(g, D, W, H, time, isTouch && W > H ? Math.min(230, W * 0.28) : 0);
      if (++hudTick % 3 === 0) { const f = D.f[0]; padCds(f.skills, f.cds, f.rage, f.st.cdr); }
    }
  }
  function drawMsgs() {
    g.textAlign = 'center';
    F.msg.forEach((m, i) => { g.globalAlpha = Math.min(1, m.t * 2); g.font = '700 15px "Be Vietnam Pro",system-ui,sans-serif'; g.lineWidth = 4; g.strokeStyle = '#000'; const y = H * 0.22 + i * 22; g.strokeText(m.s, W / 2, y); g.fillStyle = m.col; g.fillText(m.s, W / 2, y); });
    g.globalAlpha = 1;
  }
  function drawTrans() {
    const k = 1 - trans.t / 1.1, ge = trans.gen;
    g.fillStyle = `rgba(0,0,0,${Math.min(0.85, k * 1.4)})`; g.fillRect(0, 0, W, H);
    const bw = W * Math.min(1, k * 3);
    g.fillStyle = '#8e1f16'; g.fillRect((W - bw) / 2, H * 0.4, bw, H * 0.2);
    g.textAlign = 'center'; g.font = `700 ${Math.min(W / 10, 64)}px "Oswald","Arial Narrow",sans-serif`; g.fillStyle = '#ffd98a';
    g.fillText('GIAO CHIẾN', W / 2, H * 0.5 + 4);
    g.font = `700 ${Math.min(W / 24, 22)}px "Be Vietnam Pro",system-ui,sans-serif`; g.fillStyle = '#fff';
    g.fillText(`${F.P.h.name}  ⚔  ${ge.def.name}`, W / 2, H * 0.5 + Math.min(W / 10, 64) * 0.6);
  }
  // nền menu: mây chiều chuyển động nhẹ
  function menuBg() {
    const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1a0c08'); gr.addColorStop(1, '#3a160c');
    g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.fillStyle = 'rgba(255,140,60,.06)';
    for (let i = 0; i < 6; i++) { const x = ((time * 12 + i * 260) % (W + 400)) - 200; g.beginPath(); g.ellipse(x, H * (0.2 + i * 0.12), 220, 30, 0, 0, 7); g.fill(); }
  }

  requestAnimationFrame(frame);
  TQ.UI.show('title');
  return { startBattle, startArena, get F() { return F; }, get D() { return D; }, get mode() { return mode; } };
})();
