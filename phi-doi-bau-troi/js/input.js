/* ==========================================================================
   input.js — ĐIỀU KHIỂN: bàn phím, chuột, cảm ứng
   - Kéo ngón tay / giữ chuột kéo ở bất kỳ đâu: máy bay di chuyển theo (tương đối)
   - Bàn phím: mũi tên/WASD bay, X/Space = bom, Z/C/Shift = kỹ năng, P/Esc = tạm dừng
   ========================================================================== */
var PD = globalThis.PD;

PD.Input = (function () {
  const keys = {};
  let dx = 0, dy = 0, bomb = false, skill = false, pause = false;
  let ptr = null; // {id, x, y}
  let scale = 1;

  function init(canvas) {
    canvas.addEventListener('pointerdown', e => {
      if (ptr) return;
      ptr = { id: e.pointerId, x: e.clientX, y: e.clientY };
      try { canvas.setPointerCapture(e.pointerId); } catch (_) { }
      e.preventDefault();
    });
    canvas.addEventListener('pointermove', e => {
      if (!ptr || e.pointerId !== ptr.id) return;
      dx += (e.clientX - ptr.x) / scale;
      dy += (e.clientY - ptr.y) / scale;
      ptr.x = e.clientX; ptr.y = e.clientY;
      e.preventDefault();
    });
    const up = e => { if (ptr && e.pointerId === ptr.id) ptr = null; };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('lostpointercapture', up);
    canvas.addEventListener('contextmenu', e => e.preventDefault());

    addEventListener('keydown', e => {
      const k = e.key.toLowerCase();
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
      if (e.repeat) { keys[k] = true; return; }
      keys[k] = true;
      if (k === 'x' || k === ' ' || k === 'b') bomb = true;
      if (k === 'z' || k === 'c' || k === 'shift' || k === 'e') skill = true;
      if (k === 'p' || k === 'escape') pause = true;
    });
    addEventListener('keyup', e => { keys[e.key.toLowerCase()] = false; });
    addEventListener('blur', () => { for (const k in keys) keys[k] = false; ptr = null; });
  }

  // Lấy và xoá trạng thái nhập của khung hình này
  function consume() {
    const kx = (keys.arrowright || keys.d ? 1 : 0) - (keys.arrowleft || keys.a ? 1 : 0);
    const ky = (keys.arrowdown || keys.s ? 1 : 0) - (keys.arrowup || keys.w ? 1 : 0);
    const o = { dx, dy, kx, ky, bomb, skill };
    dx = dy = 0; bomb = skill = false;
    return o;
  }
  function takePause() { const p = pause; pause = false; return p; }
  function clear() { dx = dy = 0; bomb = skill = pause = false; ptr = null; }

  return {
    init, consume, takePause, clear,
    setScale(s) { scale = s; },
    pressBomb() { bomb = true; },
    pressSkill() { skill = true; },
  };
})();
