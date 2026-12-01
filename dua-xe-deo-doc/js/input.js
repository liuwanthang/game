/* =========================================================================
 * ĐUA XE ĐÈO DỐC — ĐIỀU KHIỂN
 * Bàn phím: ←/→ hoặc A/D lái · ↑/W ga · ↓/S phanh/lùi · Space drift · Shift/N nitro · Esc/P tạm dừng
 * Cảm ứng: nút ảo (nhiều ngón cùng lúc, trượt ngón giữa các nút được).
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});
  const I = (DX.Input = {
    keys: { left: false, right: false, gas: false, brake: false, drift: false, nitro: false },
    touch: {},            // pointerId → tên nút
    steer: 0,             // giá trị lái đã làm mượt
    usedTouch: false,     // đã từng chạm màn hình
    onPause: null,
  });

  const KEYMAP = {
    ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
    ArrowUp: 'gas', KeyW: 'gas', ArrowDown: 'brake', KeyS: 'brake',
    Space: 'drift', ShiftLeft: 'nitro', ShiftRight: 'nitro', KeyN: 'nitro', KeyX: 'nitro', KeyZ: 'drift',
  };

  I.init = function (touchLayer) {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' || e.code === 'KeyP') { if (I.onPause) I.onPause(); return; }
      const k = KEYMAP[e.code];
      if (k) {
        I.keys[k] = true;
        if (DX.Game && DX.Game.racing()) e.preventDefault();
      }
    });
    window.addEventListener('keyup', (e) => {
      const k = KEYMAP[e.code];
      if (k) I.keys[k] = false;
    });
    window.addEventListener('blur', () => { for (const k in I.keys) I.keys[k] = false; I.touch = {}; I.refreshButtons(); });

    // Nút cảm ứng
    I.layer = touchLayer;
    const pick = (e) => {
      const el = document.elementFromPoint(e.clientX, e.clientY);
      const b = el && el.closest ? el.closest('[data-k]') : null;
      return b ? b.dataset.k : null;
    };
    const down = (e) => {
      I.usedTouch = true;
      const k = pick(e);
      if (k) { I.touch[e.pointerId] = k; e.preventDefault(); I.refreshButtons(); }
    };
    const move = (e) => {
      if (!(e.pointerId in I.touch)) return;
      const k = pick(e);
      // chỉ cho trượt giữa các nút cùng nhóm (lái ↔ lái) để tránh bấm nhầm
      const old = I.touch[e.pointerId];
      if (k && k !== old && ((old === 'left' || old === 'right') === (k === 'left' || k === 'right'))) {
        I.touch[e.pointerId] = k; I.refreshButtons();
      }
      e.preventDefault();
    };
    const up = (e) => { if (e.pointerId in I.touch) { delete I.touch[e.pointerId]; I.refreshButtons(); } };
    touchLayer.addEventListener('pointerdown', down);
    touchLayer.addEventListener('pointermove', move);
    touchLayer.addEventListener('pointerup', up);
    touchLayer.addEventListener('pointercancel', up);
    touchLayer.addEventListener('lostpointercapture', up);
    touchLayer.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('touchstart', () => { I.usedTouch = true; }, { passive: true });
  };

  I.held = function (k) {
    if (I.keys[k]) return true;
    for (const id in I.touch) if (I.touch[id] === k) return true;
    return false;
  };

  I.refreshButtons = function () {
    if (!I.layer) return;
    I.layer.querySelectorAll('[data-k]').forEach((b) => b.classList.toggle('on', I.held(b.dataset.k)));
  };

  I.reset = function () { for (const k in I.keys) I.keys[k] = false; I.touch = {}; I.steer = 0; I.refreshButtons(); };

  /* Đọc điều khiển cho một bước mô phỏng */
  I.read = function (dt, autoGas) {
    const l = I.held('left'), r = I.held('right');
    const target = (r ? 1 : 0) - (l ? 1 : 0);
    // làm mượt tay lái: nhanh khi đổi hướng, về giữa nhanh khi thả
    const rate = target === 0 ? 10 : Math.sign(target) !== Math.sign(I.steer) ? 12 : 7;
    I.steer += Math.max(-rate * dt, Math.min(rate * dt, target - I.steer));
    const brake = I.held('brake');
    let gas = I.held('gas');
    if (autoGas && !brake) gas = true;
    return { steer: I.steer, throttle: gas ? 1 : 0, brake: brake ? 1 : 0, drift: I.held('drift'), nitro: I.held('nitro') };
  };
})(typeof window !== 'undefined' ? window : globalThis);
