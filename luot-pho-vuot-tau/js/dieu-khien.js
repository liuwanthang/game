/* =====================================================================
   ĐIỀU KHIỂN: vuốt (cảm ứng/chuột), bàn phím, chạm 2 lần để dùng ván
   Gửi lệnh qua hàm guiLenh('trai'|'phai'|'len'|'xuong'|'van'|'dung')
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

LP.DieuKhien = function (vung, guiLenh) {
  var NGUONG = 28;          // điểm ảnh tối thiểu để tính là vuốt
  var bd = null, daVuot = false, lanCham = 0;

  vung.addEventListener('pointerdown', function (e) {
    bd = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId };
    daVuot = false;
    try { vung.setPointerCapture(e.pointerId); } catch (er) { }
  });
  vung.addEventListener('pointermove', function (e) {
    if (!bd || daVuot || e.pointerId !== bd.id) return;
    var dx = e.clientX - bd.x, dy = e.clientY - bd.y;
    var nguong = Math.max(NGUONG, Math.min(innerWidth, innerHeight) * 0.045);
    if (Math.abs(dx) < nguong && Math.abs(dy) < nguong) return;
    daVuot = true;
    if (Math.abs(dx) > Math.abs(dy)) guiLenh(dx < 0 ? 'trai' : 'phai');
    else guiLenh(dy < 0 ? 'len' : 'xuong');
  });
  function tha(e) {
    if (!bd || e.pointerId !== bd.id) return;
    var now = performance.now();
    if (!daVuot && now - bd.t < 300) {
      if (now - lanCham < 330) { guiLenh('van'); lanCham = 0; }
      else lanCham = now;
    }
    bd = null;
  }
  vung.addEventListener('pointerup', tha);
  vung.addEventListener('pointercancel', function () { bd = null; });

  var PHIM = {
    ArrowLeft: 'trai', KeyA: 'trai', ArrowRight: 'phai', KeyD: 'phai',
    ArrowUp: 'len', KeyW: 'len', Space: 'len', ArrowDown: 'xuong', KeyS: 'xuong',
    KeyB: 'van', ShiftLeft: 'van', ShiftRight: 'van', KeyE: 'van',
    KeyP: 'dung', Escape: 'dung', Enter: 'enter',
  };
  addEventListener('keydown', function (e) {
    var l = PHIM[e.code];
    if (!l) return;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.repeat && l !== 'trai' && l !== 'phai') return;
    if (l === 'len' || l === 'xuong' || l === 'trai' || l === 'phai' || l === 'enter') e.preventDefault();
    if (l === 'enter' && e.target && e.target.tagName === 'BUTTON') return; // để nút tự xử lý
    guiLenh(l);
  });
};
