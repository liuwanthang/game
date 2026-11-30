// ===== Khởi động, sự kiện bàn phím/chuột =====
G.boot = function () {
  const cv = document.getElementById('game');
  G.canvas = cv; G.ctx = cv.getContext('2d');
  const resize = () => {
    G.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.floor(window.innerWidth * G.dpr); cv.height = Math.floor(window.innerHeight * G.dpr);
    cv.style.width = window.innerWidth + 'px'; cv.style.height = window.innerHeight + 'px';
  };
  window.addEventListener('resize', resize); resize();

  cv.addEventListener('pointerdown', (e) => {
    if (!G.running) return;
    document.getElementById('popmenu').hidden = true;
    if (e.button !== 0) return;
    G.onClick(e.clientX, e.clientY);
  });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  document.addEventListener('pointerdown', (e) => {
    G.ui._lastClick = { x: e.clientX, y: e.clientY };
    const pm = document.getElementById('popmenu');
    if (!pm.hidden && !pm.contains(e.target) && !e.target.closest('[data-act="inv"]')) pm.hidden = true;
  }, true);

  window.addEventListener('keydown', (e) => {
    if (!G.running) return;
    const tag = (e.target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
    G.keys[e.code] = true;
    const code = e.code;
    if (code.startsWith('Digit')) {
      const n = Number(code.slice(5)); const i = (n === 0 ? 9 : n - 1) + (e.shiftKey ? 10 : 0);
      G.useHotbar(i); e.preventDefault(); return;
    }
    switch (code) {
      case 'KeyZ': G.auto.toggle(); break;
      case 'KeyC': case 'KeyI': G.ui.open('char'); break;
      case 'KeyK': G.ui.open('skills'); break;
      case 'KeyL': G.ui.open('quest'); break;
      case 'KeyM': G.ui.open('map'); break;
      case 'KeyJ': G.ui.open('job'); break;
      case 'Tab': G.cycleTarget(); e.preventDefault(); break;
      case 'Space': { const t = G.targetable(G.P.target) && G.isEnemy(G.P, G.P.target) ? G.P.target : G.nearestEnemy(G.P, 400, (x) => x.kind !== 'cart' || G.S.job.cur === 'thief'); if (t) { G.P.target = t; G.P.autoAttack = true; G.P.moveTo = null; } e.preventDefault(); break; }
      case 'Escape':
        if (G.ui.assign) { G.ui.assign = null; document.body.classList.remove('assigning'); }
        else if (G.ui.panel) G.ui.close(); else G.ui.open('settings');
        break;
    }
  });
  window.addEventListener('keyup', (e) => { G.keys[e.code] = false; });
  window.addEventListener('blur', () => { G.keys = {}; });

  // Lưu khi ẩn/đóng tab
  document.addEventListener('visibilitychange', () => { if (document.hidden && G.running) G.doSave(); });
  window.addEventListener('pagehide', () => { if (G.running) G.doSave(); });

  // Nút menu
  const bind = (id, fn) => { const b = document.getElementById(id); if (b) b.onclick = fn; };
  bind('btnChar', () => G.ui.open('char'));
  bind('btnSkill', () => G.ui.open('skills'));
  bind('btnQuest', () => G.ui.open('quest'));
  bind('btnMap', () => G.ui.open('map'));
  bind('btnJob', () => G.ui.open('job'));
  bind('btnAuto', () => G.ui.open('auto'));
  bind('btnSet', () => G.ui.open('settings'));
  bind('autoQuick', () => G.auto.toggle());
  bind('quest', () => { if (G.qa.on) G.qa.stop(); else G.qa.start(); });

  G.ui.showTitle();
  // Vẽ nền tiêu đề
  const bg = () => {
    if (G.running) return;
    const c = G.ctx, w = cv.width / G.dpr, hh = cv.height / G.dpr; c.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
    const g = c.createLinearGradient(0, 0, 0, hh); g.addColorStop(0, '#2a1a12'); g.addColorStop(0.6, '#8a5a2a'); g.addColorStop(1, '#d8a860');
    c.fillStyle = g; c.fillRect(0, 0, w, hh);
    const t = performance.now() / 1000;
    c.fillStyle = 'rgba(255,220,150,0.8)'; c.beginPath(); c.arc(w * 0.75, hh * 0.38, 60, 0, 6.29); c.fill();
    for (let i = 0; i < 3; i++) { c.fillStyle = ['#6a4020', '#8a5a2a', '#b07a3a'][i]; c.beginPath(); c.moveTo(0, hh); for (let x = 0; x <= w; x += 20) c.lineTo(x, hh * (0.62 + i * 0.1) + Math.sin(x / (180 - i * 30) + i) * 30); c.lineTo(w, hh); c.fill(); }
    for (let k = 0; k < 5; k++) { // đoàn lạc đà
      const x = ((t * 18 + k * 46) % (w + 200)) - 100, y = hh * 0.8;
      G.drawPack(c, { x, y, face: 1, walk: t * 6 + k, moving: true, packType: 'camel', loaded: true }, t);
    }
    requestAnimationFrame(bg);
  };
  G.titleBg = bg;
  bg();
};
window.addEventListener('DOMContentLoaded', G.boot);
