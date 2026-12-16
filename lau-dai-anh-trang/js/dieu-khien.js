'use strict';
/* ==========================================================================
   ĐIỀU KHIỂN: bàn phím (máy tính) + cần điều hướng & nút ảo (điện thoại)
   ========================================================================== */
const HANH_DONG = ['trai', 'phai', 'len', 'xuong', 'nhay', 'danh', 'phep', 'luot', 'dacBiet', 'thuoc', 'doiPhep', 'banDo', 'menu'];
const NUT = {};
const giuNut = {};       // phím/nút đang giữ (gộp mọi nguồn)
const giuTruoc = {};
const vuaBam = {};      // bấm rồi thả rất nhanh trong 1 khung hình vẫn được tính
for (const h of HANH_DONG) { NUT[h] = false; NUT[h + 'Moi'] = false; giuNut[h] = 0; giuTruoc[h] = false; }

const PHIM = {
  ArrowLeft: 'trai', KeyA: 'trai', ArrowRight: 'phai', KeyD: 'phai', ArrowUp: 'len', KeyW: 'len', ArrowDown: 'xuong', KeyS: 'xuong',
  KeyZ: 'nhay', Space: 'nhay', KeyJ: 'nhay', KeyX: 'danh', KeyK: 'danh', KeyC: 'phep', KeyL: 'phep',
  ShiftLeft: 'luot', ShiftRight: 'luot', KeyO: 'luot', KeyV: 'dacBiet', KeyU: 'dacBiet',
  KeyQ: 'thuoc', KeyE: 'doiPhep', Tab: 'doiPhep', KeyM: 'banDo', Escape: 'menu', KeyP: 'menu',
};
const phimDangGiu = {};

// Gọi đầu mỗi bước cập nhật: tính trạng thái giữ và "vừa bấm"
function docNut() {
  for (const h of HANH_DONG) {
    const g = giuNut[h] > 0;
    NUT[h] = g;
    NUT[h + 'Moi'] = NUT[h + 'Moi'] || vuaBam[h] || (g && !giuTruoc[h]);
    vuaBam[h] = false;
    giuTruoc[h] = g;
  }
}
// Gọi cuối mỗi bước: xoá cờ "vừa bấm"
function xoaNutMoi() { for (const h of HANH_DONG) NUT[h + 'Moi'] = false; }
function nhaHetNut() {
  for (const h of HANH_DONG) { giuNut[h] = 0; vuaBam[h] = false; NUT[h + 'Moi'] = false; }
  for (const k in phimDangGiu) delete phimDangGiu[k];
}

function ganBanPhim() {
  window.addEventListener('keydown', e => {
    const h = PHIM[e.code];
    if (!h) return;
    if (e.code === 'Tab' || e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    if (e.repeat || phimDangGiu[e.code]) return;
    phimDangGiu[e.code] = true;
    giuNut[h]++; vuaBam[h] = true;
    if (typeof khiBamNut === 'function') khiBamNut(h);
  });
  window.addEventListener('keyup', e => {
    const h = PHIM[e.code];
    if (!h || !phimDangGiu[e.code]) return;
    delete phimDangGiu[e.code];
    giuNut[h] = Math.max(0, giuNut[h] - 1);
  });
  window.addEventListener('blur', nhaHetNut);
}

// Nút ảo trên màn hình cảm ứng
function ganCamUng() {
  // Cần điều hướng
  const can = document.getElementById('canDieuHuong');
  const num = document.getElementById('numCan');
  let idCan = null;
  const huongCan = { trai: false, phai: false, len: false, xuong: false };
  function datHuong(h, v) {
    if (huongCan[h] === v) return;
    huongCan[h] = v;
    giuNut[h] = Math.max(0, giuNut[h] + (v ? 1 : -1));
    if (v) vuaBam[h] = true;
    if (v && typeof khiBamNut === 'function') khiBamNut(h);
  }
  function capNhatCan(e) {
    const r = can.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let dx = e.clientX - cx, dy = e.clientY - cy;
    const R = r.width / 2, d = Math.hypot(dx, dy);
    const nguong = R * 0.28;
    datHuong('trai', dx < -nguong);
    datHuong('phai', dx > nguong);
    datHuong('len', dy < -R * 0.45);
    datHuong('xuong', dy > R * 0.45);
    const k = Math.min(1, R * 0.6 / (d || 1));
    num.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
  }
  function thaCan() {
    idCan = null;
    for (const h of ['trai', 'phai', 'len', 'xuong']) datHuong(h, false);
    num.style.transform = '';
  }
  can.addEventListener('pointerdown', e => { e.preventDefault(); idCan = e.pointerId; can.setPointerCapture(e.pointerId); capNhatCan(e); });
  can.addEventListener('pointermove', e => { if (e.pointerId === idCan) capNhatCan(e); });
  can.addEventListener('pointerup', e => { if (e.pointerId === idCan) thaCan(); });
  can.addEventListener('pointercancel', e => { if (e.pointerId === idCan) thaCan(); });

  // Các nút hành động (data-nut="nhay"...)
  document.querySelectorAll('[data-nut]').forEach(el => {
    const h = el.dataset.nut;
    let dangGiu = false;
    const bam = e => { e.preventDefault(); if (dangGiu) return; dangGiu = true; giuNut[h]++; vuaBam[h] = true; el.classList.add('bam'); if (typeof khiBamNut === 'function') khiBamNut(h); };
    const tha = e => { if (!dangGiu) return; dangGiu = false; giuNut[h] = Math.max(0, giuNut[h] - 1); el.classList.remove('bam'); };
    el.addEventListener('pointerdown', bam);
    el.addEventListener('pointerup', tha);
    el.addEventListener('pointerleave', tha);
    el.addEventListener('pointercancel', tha);
    el.addEventListener('contextmenu', e => e.preventDefault());
  });
}

const laCamUng = () => ('ontouchstart' in window) || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
