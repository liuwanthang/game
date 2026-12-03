// =====================================================================
//  NINJA MÂY TRẮNG — ĐIỀU KHIỂN (bàn phím + nút cảm ứng)
//  Các lần "bấm" được chốt lại cho tới bước cập nhật kế tiếp, nên chạm
//  rất nhanh cũng không bị mất.
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const KEYS = {
    left: ['ArrowLeft', 'KeyA'],
    right: ['ArrowRight', 'KeyD'],
    jump: ['Space', 'KeyZ', 'ArrowUp', 'KeyW', 'KeyK'],
    attack: ['KeyX', 'KeyJ'],
    dash: ['KeyC', 'ShiftLeft', 'ShiftRight', 'KeyL'],
    skill: ['KeyV', 'KeyI'],
  };
  const held = { left: false, right: false, jump: false, attack: false, dash: false, skill: false };
  const kb = {}; // phím đang giữ
  const tc = {}; // nút cảm ứng đang giữ
  const latch = { jumpP: false, jumpR: false, attackP: false, dashP: false, skillP: false };

  const I = (NJ.Input = {
    mode: 'pc',
    onPause: null,
    onAnyKey: null,
    enabled: true,
  });

  function recompute(name) {
    const was = held[name];
    const now = !!(KEYS[name].some((k) => kb[k]) || tc[name]);
    held[name] = now;
    if (now && !was) {
      if (name === 'jump') latch.jumpP = true;
      if (name === 'attack') latch.attackP = true;
      if (name === 'dash') latch.dashP = true;
      if (name === 'skill') latch.skillP = true;
    }
    if (!now && was && name === 'jump') latch.jumpR = true;
  }
  function setMode(m) {
    if (I.mode === m) return;
    I.mode = m;
    if (NJ.Render) NJ.Render.inputMode = m;
    if (I.onMode) I.onMode(m);
  }

  // ---- Bàn phím ----
  addEventListener('keydown', (e) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { if (I.onPause) I.onPause(); e.preventDefault(); return; }
    let used = false;
    for (const n in KEYS) if (KEYS[n].includes(e.code)) {
      used = true;
      if (!e.repeat) { kb[e.code] = true; recompute(n); }
    }
    if (used) { e.preventDefault(); setMode('pc'); }
    if (I.onAnyKey) I.onAnyKey(e);
  });
  addEventListener('keyup', (e) => {
    for (const n in KEYS) if (KEYS[n].includes(e.code)) { kb[e.code] = false; recompute(n); }
  });
  addEventListener('blur', () => { I.clear(); });

  // ---- Cảm ứng ----
  // Nút ◀ ▶ dùng chung một vùng: trượt ngón tay qua lại để đổi hướng.
  I.bindTouch = function (root) {
    const dpad = root.querySelector('#dpad');
    const padPtr = new Map();
    const padUpdate = () => {
      let L = false, Rr = false;
      const r = dpad.getBoundingClientRect();
      for (const x of padPtr.values()) { if (x < r.left + r.width / 2) L = true; else Rr = true; }
      tc.left = L; tc.right = Rr;
      recompute('left'); recompute('right');
      dpad.querySelector('[data-k=left]').classList.toggle('on', L);
      dpad.querySelector('[data-k=right]').classList.toggle('on', Rr);
    };
    dpad.addEventListener('pointerdown', (e) => { e.preventDefault(); dpad.setPointerCapture(e.pointerId); padPtr.set(e.pointerId, e.clientX); setMode('dt'); padUpdate(); });
    dpad.addEventListener('pointermove', (e) => { if (padPtr.has(e.pointerId)) { padPtr.set(e.pointerId, e.clientX); padUpdate(); } });
    const padEnd = (e) => { padPtr.delete(e.pointerId); padUpdate(); };
    dpad.addEventListener('pointerup', padEnd); dpad.addEventListener('pointercancel', padEnd); dpad.addEventListener('lostpointercapture', padEnd);

    root.querySelectorAll('#acts [data-k]').forEach((b) => {
      const k = b.dataset.k;
      const ptrs = new Set();
      const up = (e) => { ptrs.delete(e.pointerId); if (!ptrs.size) { tc[k] = false; b.classList.remove('on'); recompute(k); } };
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); ptrs.add(e.pointerId); tc[k] = true; b.classList.add('on'); setMode('dt'); recompute(k); });
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
    });
    root.addEventListener('contextmenu', (e) => e.preventDefault());
  };
  addEventListener('touchstart', () => setMode('dt'), { passive: true });

  // Lấy trạng thái cho một bước cập nhật, rồi xoá các lần bấm đã chốt
  I.sample = function () {
    const r = {
      left: held.left, right: held.right, jump: held.jump,
      jumpP: latch.jumpP, jumpR: latch.jumpR,
      attackP: latch.attackP || held.attack, // giữ nút ném = ném liên tục
      dashP: latch.dashP, skillP: latch.skillP,
    };
    latch.jumpP = latch.jumpR = latch.attackP = latch.dashP = latch.skillP = false;
    return r;
  };
  I.clear = function () {
    for (const k in kb) kb[k] = false;
    for (const k in tc) tc[k] = false;
    for (const n in held) held[n] = false;
    for (const n in latch) latch[n] = false;
    document.querySelectorAll('#touch .on').forEach((b) => b.classList.remove('on'));
  };
})();
