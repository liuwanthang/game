/* =====================================================================
 * ĐIỀU KHIỂN kiểu PES: bàn phím, cảm ứng (cần điều khiển ảo + 4 nút hình
 * thoi + Tăng tốc), tay cầm.
 * Kết quả đọc qua VD.DieuKhien.doc() → {dx, dy, a, b, c, d, doi, tangToc}
 *   Nút hình thoi (giống tay cầm):   trên  c = Chọc khe   / Gọi người áp sát
 *                         trái b = Sút / Xoạc        phải d = Chuyền bổng / Đổi người
 *                                   dưới  a = Chuyền     / Áp sát
 *   Tấn công: giữ nút để lấy lực, thả ra để thực hiện.
 *   dy dương = đi lên màn hình = vào sâu phía xa của sân
 * ===================================================================== */
(function (VD) {
  'use strict';
  const DK = {
    phim: new Set(),
    joy: { id: null, ox: 0, oy: 0, dx: 0, dy: 0 },
    nut: { a: false, b: false, c: false, d: false, tangToc: false },
    camUng: false,
    khiTamDung: null
  };
  VD.DieuKhien = DK;

  const MA_PHIM = {
    trai: ['ArrowLeft', 'KeyA'], phai: ['ArrowRight', 'KeyD'], len: ['ArrowUp', 'KeyW'], xuong: ['ArrowDown', 'KeyS'],
    a: ['KeyK'], b: ['KeyJ'], c: ['KeyI'], d: ['KeyL'], doi: ['KeyQ', 'KeyU'],
    tangToc: ['ShiftLeft', 'ShiftRight', 'Space']
  };
  const co = (ten) => MA_PHIM[ten].some((k) => DK.phim.has(k));

  DK.khoiTao = function (vungChoi) {
    window.addEventListener('keydown', (e) => {
      if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
      if (e.code === 'Escape' || e.code === 'KeyP') { if (DK.khiTamDung) DK.khiTamDung(); return; }
      DK.phim.add(e.code);
      if (DK.dangChoi && (e.code.startsWith('Arrow') || e.code === 'Space')) e.preventDefault();
    });
    window.addEventListener('keyup', (e) => DK.phim.delete(e.code));
    window.addEventListener('blur', () => { DK.phim.clear(); DK.thaHet(); });

    // Cần điều khiển ảo: chạm vào nửa trái màn hình ở bất kỳ đâu
    const joyNen = document.getElementById('joy');
    const joyNum = document.getElementById('joy-num');
    vungChoi.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse') return;
      DK.batCamUng();
      if (e.clientX > window.innerWidth * 0.5 || DK.joy.id !== null) return;
      DK.joy.id = e.pointerId; DK.joy.ox = e.clientX; DK.joy.oy = e.clientY; DK.joy.dx = DK.joy.dy = 0;
      document.body.classList.add('da-cham-joy');
      joyNen.style.left = e.clientX + 'px'; joyNen.style.top = e.clientY + 'px';
      joyNen.classList.add('hien');
      joyNum.style.transform = 'translate(-50%,-50%)';
      try { vungChoi.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ }
    });
    vungChoi.addEventListener('pointermove', (e) => {
      if (e.pointerId !== DK.joy.id) return;
      const R = 52;
      let dx = e.clientX - DK.joy.ox, dy = e.clientY - DK.joy.oy;
      const n = Math.hypot(dx, dy);
      if (n > R) { dx = dx / n * R; dy = dy / n * R; }
      DK.joy.dx = dx / R; DK.joy.dy = dy / R;
      joyNum.style.transform = 'translate(calc(-50% + ' + dx + 'px), calc(-50% + ' + dy + 'px))';
    });
    const tha = (e) => {
      if (e.pointerId !== DK.joy.id) return;
      DK.joy.id = null; DK.joy.dx = DK.joy.dy = 0;
      joyNen.classList.remove('hien');
      document.body.classList.remove('da-cham-joy');
    };
    vungChoi.addEventListener('pointerup', tha);
    vungChoi.addEventListener('pointercancel', tha);

    // Nút bấm ảo
    document.querySelectorAll('[data-nut]').forEach((el) => {
      const ten = el.dataset.nut;
      const xuong = (e) => {
        e.preventDefault(); e.stopPropagation(); DK.nut[ten] = true; el.classList.add('nhan');
        try { el.setPointerCapture(e.pointerId); } catch (_) { /* bỏ qua */ }
        try { if (navigator.vibrate) navigator.vibrate(12); } catch (_) { /* máy không hỗ trợ rung */ }
      };
      const len = (e) => { e.preventDefault(); DK.nut[ten] = false; el.classList.remove('nhan'); };
      el.addEventListener('pointerdown', xuong);
      el.addEventListener('pointerup', len);
      el.addEventListener('pointercancel', len);
      el.addEventListener('lostpointercapture', len);
      el.addEventListener('contextmenu', (e) => e.preventDefault());
    });
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) DK.batCamUng();
  };

  DK.batCamUng = function () {
    if (DK.camUng) return;
    DK.camUng = true;
    document.body.classList.add('cam-ung');
  };
  DK.thaHet = function () {
    for (const k in DK.nut) DK.nut[k] = false;
    DK.joy.id = null; DK.joy.dx = DK.joy.dy = 0;
    document.querySelectorAll('[data-nut]').forEach((el) => el.classList.remove('nhan'));
    const j = document.getElementById('joy'); if (j) j.classList.remove('hien');
  };

  // Đổi chữ trên nút theo tình huống (tấn công / phòng ngự)
  let cheDoCu = '';
  DK.capNhatNhan = function (coBong) {
    const che = coBong ? 'cong' : 'thu';
    if (che === cheDoCu) return;
    cheDoCu = che;
    const nhan = coBong ? { a: 'Chuyền', b: 'Sút', c: 'Chọc khe', d: 'Chuyền bổng' } : { a: 'Áp sát', b: 'Xoạc', c: 'Gọi người', d: 'Đổi người' };
    document.body.classList.toggle('phong-ngu', !coBong);
    for (const k in nhan) { const el = document.querySelector('[data-nut="' + k + '"] span'); if (el) el.textContent = nhan[k]; }
  };

  // Làm sáng nút nên bấm (do lõi trận tính ở t.goiY)
  let goiYCu = null;
  DK.capNhatGoiY = function (k) {
    if (k === goiYCu) return;
    if (goiYCu) { const el = document.querySelector('[data-nut="' + goiYCu + '"]'); if (el) el.classList.remove('goi-y'); }
    if (k) { const el = document.querySelector('[data-nut="' + k + '"]'); if (el) el.classList.add('goi-y'); }
    goiYCu = k;
  };
  DK.PHIM = { a: 'K', b: 'J', c: 'I', d: 'L' };

  DK.doc = function () {
    let dx = 0, dy = 0;
    if (co('trai')) dx -= 1; if (co('phai')) dx += 1;
    if (co('len')) dy += 1; if (co('xuong')) dy -= 1;
    if (DK.joy.id !== null) { dx += DK.joy.dx; dy -= DK.joy.dy; }
    const kq = { dx, dy, a: co('a') || DK.nut.a, b: co('b') || DK.nut.b, c: co('c') || DK.nut.c, d: co('d') || DK.nut.d,
      doi: co('doi'), tangToc: co('tangToc') || DK.nut.tangToc };
    // Tay cầm (nếu có)
    const gp = navigator.getGamepads ? Array.from(navigator.getGamepads()).find((x) => x) : null;
    if (gp) {
      const ax = gp.axes[0] || 0, ay = gp.axes[1] || 0;
      if (Math.hypot(ax, ay) > 0.2) { kq.dx += ax; kq.dy -= ay; }
      const b = (i) => gp.buttons[i] && gp.buttons[i].pressed;
      // A = Chuyền, X = Sút, Y = Chọc khe, B = Chuyền bổng, LB = Đổi người, RB/RT = Tăng tốc
      kq.a = kq.a || b(0); kq.b = kq.b || b(2); kq.c = kq.c || b(3); kq.d = kq.d || b(1);
      kq.doi = kq.doi || b(4); kq.tangToc = kq.tangToc || b(5) || b(7);
      if (b(12)) kq.dy += 1; if (b(13)) kq.dy -= 1; if (b(14)) kq.dx -= 1; if (b(15)) kq.dx += 1;
    }
    const n = Math.hypot(kq.dx, kq.dy);
    if (n > 1) { kq.dx /= n; kq.dy /= n; }
    if (n < 0.18) { kq.dx = 0; kq.dy = 0; }
    return kq;
  };
})(globalThis.VD = globalThis.VD || {});
