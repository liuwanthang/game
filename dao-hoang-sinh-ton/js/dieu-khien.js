// =====================================================================
//  ĐIỀU KHIỂN: bàn phím, chuột và cảm ứng (cần điều hướng + nút ảo)
// =====================================================================
const IN = { mx: 0, my: 0, bam: false, giu: false, phim: {}, can: null };
const PHIM_DI = {
  ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1],
  ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0],
};
const PHIM_HANH_DONG = { Space: 1, KeyJ: 1, Enter: 1 };

function tinhHuongPhim() {
  let x = 0, y = 0;
  for (const k in IN.phim) if (IN.phim[k] && PHIM_DI[k]) { x += PHIM_DI[k][0]; y += PHIM_DI[k][1]; }
  if (IN.can) return;
  const l = Math.hypot(x, y);
  IN.mx = l ? x / l : 0; IN.my = l ? y / l : 0;
}

function caiDieuKhien(xuLyPhim) {
  window.addEventListener('keydown', e => {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (PHIM_DI[e.code] || PHIM_HANH_DONG[e.code]) e.preventDefault();
    if (e.repeat) { if (PHIM_HANH_DONG[e.code]) return; }
    IN.phim[e.code] = true;
    if (PHIM_HANH_DONG[e.code] && !e.repeat) { IN.bam = true; IN.giu = true; }
    tinhHuongPhim();
    if (!e.repeat) xuLyPhim(e.code);
  });
  window.addEventListener('keyup', e => {
    IN.phim[e.code] = false;
    if (PHIM_HANH_DONG[e.code]) IN.giu = false;
    tinhHuongPhim();
  });
  window.addEventListener('blur', () => { IN.phim = {}; IN.giu = false; tinhHuongPhim(); });

  // ----- Cần điều hướng cảm ứng (chạm vào nửa trái màn hình ở đâu cũng được) -----
  const vung = document.getElementById('vungCan'), can = document.getElementById('canDieuHuong'), num = document.getElementById('numCan');
  const R0 = 46;
  const bat = (id, x, y) => {
    IN.can = { id, x0: x, y0: y };
    can.style.left = (x - 60) + 'px'; can.style.top = (y - 60) + 'px'; can.classList.add('dang');
    num.style.transform = 'translate(0px,0px)';
  };
  const keo = (x, y) => {
    const c = IN.can; let dx = x - c.x0, dy = y - c.y0; const l = Math.hypot(dx, dy);
    if (l > R0) { dx = dx / l * R0; dy = dy / l * R0; }
    num.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    const m = Math.min(1, l / R0);
    IN.mx = l > 6 ? dx / (Math.hypot(dx, dy) || 1) * m : 0; IN.my = l > 6 ? dy / (Math.hypot(dx, dy) || 1) * m : 0;
  };
  const tha = () => { IN.can = null; IN.mx = 0; IN.my = 0; can.classList.remove('dang'); num.style.transform = ''; can.style.left = ''; can.style.top = ''; tinhHuongPhim(); };
  vung.addEventListener('pointerdown', e => { e.preventDefault(); vung.setPointerCapture(e.pointerId); bat(e.pointerId, e.clientX, e.clientY); keo(e.clientX, e.clientY); });
  vung.addEventListener('pointermove', e => { if (IN.can && IN.can.id === e.pointerId) { e.preventDefault(); keo(e.clientX, e.clientY); } });
  const ket = e => { if (IN.can && IN.can.id === e.pointerId) tha(); };
  vung.addEventListener('pointerup', ket); vung.addEventListener('pointercancel', ket);

  // ----- Nút hành động: bấm để làm, giữ để làm liên tục -----
  const nut = document.getElementById('nutHanhDong');
  nut.addEventListener('pointerdown', e => { e.preventDefault(); nut.setPointerCapture(e.pointerId); IN.bam = true; IN.giu = true; nut.classList.add('an-xuong'); });
  const nha = () => { IN.giu = false; nut.classList.remove('an-xuong'); };
  nut.addEventListener('pointerup', nha); nut.addEventListener('pointercancel', nha);

  // Chặn menu chuột phải và thu phóng bằng chạm đúp trên vùng chơi
  document.addEventListener('contextmenu', e => { if (e.target.tagName === 'CANVAS') e.preventDefault(); });
  document.addEventListener('dblclick', e => e.preventDefault(), { passive: false });
}
