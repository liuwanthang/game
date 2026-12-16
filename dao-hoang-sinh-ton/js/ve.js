// =====================================================================
//  VẼ BẰNG CANVAS 2D: camera, ô đất (vẽ sẵn theo từng khối để nhẹ máy),
//  cây cối đá sỏi (vẽ sẵn thành ảnh nhỏ), công trình, nhân vật, quái,
//  mũi tên chỉ đường và bản đồ nhỏ.
//  Các hiệu ứng đẹp (ánh sáng, hạt bay, sóng biển, thời tiết…) ở ve-dep.js.
// =====================================================================

const VE = {
  Z: 1.6, dpr: 1, W: 800, H: 600, camX: 0, camY: 0, t: 0, dep: true, fy: 0.5,
  khoi: new Map(), anh: new Map(), banDoNho: [], hienBanDo: true, banDoTo: false,
};
const KHOI = 12;          // mỗi khối ô đất 12 × 12 ô
const TL_KHOI = 2;        // vẽ khối ở độ phân giải gấp 2 cho nét
const TAU = Math.PI * 2;

// ---------- Tiện ích vẽ ----------
function tron(c, x, y, r) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
function eli(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU); c.fill(); }
function hcnTron(c, x, y, w, h, r) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
  c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function mauHex(h) { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
function sangToi(h, k) { // k > 0 sáng hơn, k < 0 tối hơn
  const [r, g, b] = mauHex(h), f = v => Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k));
  return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}
function gradDoc(c, y0, y1, a, b) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }
function gradTron(c, x, y, r0, r1, a, b) { const g = c.createRadialGradient(x, y, r0, x, y, r1); g.addColorStop(0, a); g.addColorStop(1, b); return g; }

// ---------- Màu ô đất theo đảo và mùa ----------
function mauO(t, dao, mua) {
  const dong = mua === 3 && dao < 3;
  switch (t) {
    case T.CAT: return dao === 3 ? '#8a7f74' : '#ecd49a';
    case T.CO: return dong ? '#a9c3a0' : mua === 2 ? (dao === 2 ? '#8f9446' : '#a8b64e') : mua === 1 ? '#8cc04e' : (dao === 2 ? '#7e9a4f' : '#78c357');
    case T.RUNG: return dong ? '#7f9e7c' : mua === 2 ? '#7f8f3a' : (dao === 1 ? '#3f8a3b' : '#4e9a42');
    case T.BUN: return '#6c5a3c';
    case T.DA: return dao === 3 ? '#4a4142' : '#9c978d';
    case T.TRO: return '#5e5552';
    case T.NHAM: return '#e8501a';
    case T.HO: return dao === 3 ? '#3cc6c0' : '#3a9fd8';
    case T.TRANG: return dao === 3 ? '#6e5e55' : '#c9a66b';
    case T.NONG: return '#62c4c8';
  }
  return '#000';
}

// ---------- Khối ô đất vẽ sẵn ----------
function layKhoi(cx, cy) {
  const mua = muaSo(), key = S.dao + '_' + cx + '_' + cy + '_' + mua + '_' + (VE.dep ? 1 : 0);
  let cv = VE.khoi.get(key);
  if (cv) { VE.khoi.delete(key); VE.khoi.set(key, cv); return cv; }
  cv = veKhoi(cx, cy, mua);
  VE.khoi.set(key, cv);
  while (VE.khoi.size > 18) VE.khoi.delete(VE.khoi.keys().next().value);
  return cv;
}
function veKhoi(cx, cy, mua) {
  const O = CB.O, w = R.w, cv = document.createElement('canvas');
  cv.width = cv.height = KHOI * O * TL_KHOI;
  const c = cv.getContext('2d');
  c.scale(TL_KHOI, TL_KHOI);
  for (let j = 0; j < KHOI; j++) for (let i = 0; i < KHOI; i++) {
    const tx = cx * KHOI + i, ty = cy * KHOI + j, t = oTai(w, tx, ty), x = i * O, y = j * O;
    if (t === T.SAU) continue;
    if (VE.dep && typeof veODep === 'function') veODep(c, t, tx, ty, x, y, mua);
    else { c.fillStyle = mauO(t, S.dao, mua); c.fillRect(x, y, O + 0.5, O + 0.5); }
  }
  if (VE.dep && typeof veVienKhoi === 'function') veVienKhoi(c, cx, cy, mua);
  return cv;
}
function veNenDat(c) {
  const O = CB.O, S0 = KHOI * O;
  const x0 = Math.floor((VE.camX - VE.W / 2 / VE.Z) / S0), x1 = Math.floor((VE.camX + VE.W / 2 / VE.Z) / S0);
  const y0 = Math.floor((VE.camY - VE.H * VE.fy / VE.Z) / S0), y1 = Math.floor((VE.camY + VE.H * (1 - VE.fy) / VE.Z) / S0);
  const n = Math.ceil(R.w.N / KHOI);
  for (let cy = Math.max(0, y0); cy <= Math.min(n - 1, y1); cy++) for (let cx = Math.max(0, x0); cx <= Math.min(n - 1, x1); cx++) {
    c.drawImage(layKhoi(cx, cy), cx * S0, cy * S0, S0, S0);
  }
}

// ---------- Ảnh vẽ sẵn cho tài nguyên ----------
// trangThai: 'song' (còn), 'goc' (đã hái, còn gốc/bụi trống), 'coc' (gốc cây bị chặt)
function layAnh(loai, trangThai) {
  const mua = muaSo(), key = loai + '_' + trangThai + '_' + mua + '_' + S.dao + (VE.dep ? 'd' : '');
  let a = VE.anh.get(key);
  if (a) return a;
  const W = 96, H = 112, SC = 2, cv = document.createElement('canvas');
  cv.width = W * SC; cv.height = H * SC;
  const c = cv.getContext('2d');
  c.scale(SC, SC); c.translate(W / 2, H - 16);
  veNut(c, loai, trangThai, mua);
  a = { cv, w: W, h: H, ox: W / 2, oy: H - 16 };
  VE.anh.set(key, a);
  return a;
}
const NUT_CAY = { cayGo: 1, cayDua: 1, cayRung: 1, cayKho: 1, cayDuoc: 1, cayTro: 1, khomTre: 1 };
function veNut(c, loai, tt, mua) {
  const dep = VE.dep, dong = mua === 3 && S.dao < 3, thu = mua === 2;
  const bong = () => { c.fillStyle = 'rgba(0,0,0,0.22)'; eli(c, 0, 2, 14, 5); };
  if (tt === 'coc') { // gốc cây
    if (dep) bong();
    c.fillStyle = loai === 'khomTre' ? '#7fae4a' : '#7a5230'; hcnTron(c, -7, -8, 14, 10, 3); c.fill();
    c.fillStyle = loai === 'khomTre' ? '#b9d87a' : '#c79a62'; eli(c, 0, -8, 7, 3);
    if (dep) { c.strokeStyle = 'rgba(90,60,30,.6)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -8, 4, 1.6, 0, 0, TAU); c.stroke(); }
    return;
  }
  switch (loai) {
    case 'cayGo': case 'cayRung': case 'cayDuoc': {
      const to = loai === 'cayRung' ? 1.3 : 1;
      if (dep) { c.fillStyle = 'rgba(0,0,0,0.25)'; eli(c, 4, 2, 22 * to, 8 * to); }
      if (loai === 'cayDuoc') { // rễ đước
        c.strokeStyle = '#5b4126'; c.lineWidth = 2.5;
        for (const k of [-12, -6, 6, 12]) { c.beginPath(); c.moveTo(0, -14); c.quadraticCurveTo(k, -12, k * 1.2, 0); c.stroke(); }
      }
      c.fillStyle = dep ? gradDoc(c, -40, 0, '#6b4424', '#4a2c14') : '#5b3a1e';
      c.fillRect(-4 * to, -34 * to, 8 * to, 34 * to);
      if (loai === 'cayRung') { c.beginPath(); c.moveTo(-12, 0); c.lineTo(-4, -16); c.lineTo(4, -16); c.lineTo(12, 0); c.fill(); }
      const la = dong ? ['#6f8f6a', '#8fae88', '#d8e4e0'] : thu ? ['#b5761f', '#d79b2a', '#f2c25a']
        : loai === 'cayRung' ? ['#1f5e26', '#2f7a2f', '#4f9d3c'] : loai === 'cayDuoc' ? ['#2f6f45', '#3f8a55', '#62a86a'] : ['#2f7d32', '#43a047', '#7cc95a'];
      const tan = [[-14, -40, 15], [13, -42, 14], [0, -56, 17], [-6, -46, 14], [8, -52, 12]];
      for (let k = 0; k < tan.length; k++) {
        const [x, y, r] = tan[k];
        c.fillStyle = dep ? gradTron(c, x - r * 0.35, y - r * 0.45, r * 0.15, r * 1.1, la[2], la[k < 2 ? 0 : 1]) : la[1];
        tron(c, x * to, y * to, r * to);
      }
      if (dep) {
        c.fillStyle = 'rgba(255,255,255,0.18)'; tron(c, -4 * to, -62 * to, 6 * to);
        if (dong) { c.fillStyle = '#f4f8ff'; eli(c, 0, -68 * to, 12 * to, 4 * to); eli(c, -14 * to, -52 * to, 8, 3); eli(c, 13 * to, -54 * to, 8, 3); }
      }
      if (tt === 'song' && loai === 'cayGo' && mua === 1) { c.fillStyle = '#e8473c'; tron(c, -8, -44, 2.5); tron(c, 6, -50, 2.5); tron(c, 12, -38, 2.5); }
      break;
    }
    case 'cayDua': {
      if (dep) { c.fillStyle = 'rgba(0,0,0,0.22)'; eli(c, 14, 2, 22, 6); }
      c.strokeStyle = '#9a7246'; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(-4, -30, 8, -58); c.stroke();
      if (dep) { c.strokeStyle = '#6e4e2c'; c.lineWidth = 1; for (let k = 1; k < 9; k++) { const y = -k * 6.5; c.beginPath(); c.moveTo(-3 + k * 0.6, y); c.lineTo(3 + k * 0.9, y - 1); c.stroke(); } }
      const la = dong ? '#8fae88' : thu ? '#b9a240' : '#3f9a3c';
      c.strokeStyle = la; c.lineWidth = 4.5;
      for (const [dx, dy] of [[-26, -50], [26, -52], [-20, -70], [24, -72], [-30, -60], [32, -62], [0, -78]]) {
        c.beginPath(); c.moveTo(8, -58); c.quadraticCurveTo(8 + dx * 0.5, -64 + (dy + 58) * 0.2 - 10, 8 + dx, dy + 8); c.stroke();
      }
      if (dep) { c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(8, -58); c.quadraticCurveTo(-2, -76, -12, -64); c.stroke(); }
      if (tt === 'song') { c.fillStyle = '#6b4a22'; tron(c, 4, -55, 4); tron(c, 11, -54, 4); tron(c, 7, -50, 4); }
      break;
    }
    case 'cayKho': case 'cayTro': {
      if (dep) bong();
      c.strokeStyle = loai === 'cayTro' ? '#4a4040' : '#6a5440'; c.lineCap = 'round';
      c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -36); c.stroke();
      c.lineWidth = 3;
      for (const [a, b, d, e] of [[0, -24, -14, -38], [0, -30, 12, -46], [0, -36, -4, -54], [-8, -31, -16, -30], [6, -40, 16, -40]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
      if (loai === 'cayTro') { c.fillStyle = '#ff7a2a'; for (const [x, y] of [[-14, -38], [12, -46], [-4, -54]]) tron(c, x, y, 2); }
      else if (dep) { c.fillStyle = '#7c8f4a'; tron(c, -14, -38, 3); tron(c, 12, -46, 3); }
      break;
    }
    case 'khomTre': {
      if (dep) bong();
      const xs = [-10, -4, 3, 9, 14];
      for (let k = 0; k < xs.length; k++) {
        const h = 46 + (k % 3) * 10, x = xs[k];
        c.fillStyle = dep ? gradDoc(c, -h, 0, '#9ccf5a', '#5f9a32') : '#7cb342'; c.fillRect(x - 2.2, -h, 4.4, h);
        c.fillStyle = '#4f7f2a'; for (let y = -8; y > -h; y -= 9) c.fillRect(x - 2.6, y, 5.2, 1.4);
        c.fillStyle = dong ? '#9fbf9a' : '#6fae3a';
        c.beginPath(); c.ellipse(x + 5, -h + 4, 7, 2.2, -0.5, 0, TAU); c.fill();
        c.beginPath(); c.ellipse(x - 5, -h + 10, 7, 2.2, 0.5, 0, TAU); c.fill();
      }
      break;
    }
    case 'buiQua': case 'dayLeoCay': case 'cayChuoi': {
      if (dep) bong();
      if (loai === 'cayChuoi') {
        c.fillStyle = '#6f8f3a'; c.fillRect(-3, -26, 6, 26);
        c.fillStyle = dong ? '#8fae88' : '#58a83a';
        for (const [g, l] of [[-2.4, 26], [-0.7, 24], [0.6, 26], [2.5, 24], [-1.6, 20]]) {
          c.save(); c.translate(0, -26); c.rotate(g); c.beginPath(); c.ellipse(0, -l / 2, 6, l / 2, 0, 0, TAU); c.fill();
          if (dep) { c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -l); c.stroke(); }
          c.restore();
        }
        if (tt === 'song') { c.fillStyle = '#f2d23c'; for (let k = 0; k < 5; k++) { c.beginPath(); c.ellipse(4 + k % 2 * 3, -22 + k * 3, 2.2, 4, 0.4, 0, TAU); c.fill(); } }
        break;
      }
      const g = loai === 'dayLeoCay' ? '#3f7f32' : (dong ? '#7f9a7c' : '#3f8a3a');
      for (const [x, y, r] of [[-9, -9, 10], [9, -9, 10], [0, -16, 12]]) {
        c.fillStyle = dep ? gradTron(c, x - 3, y - 4, 1, r, sangToi(g, 0.35), g) : g; tron(c, x, y, r);
      }
      if (loai === 'dayLeoCay') {
        c.strokeStyle = tt === 'song' ? '#8fd14f' : '#5f7f3a'; c.lineWidth = 1.6;
        for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(-10 + k * 7, -14 + (k % 2) * 6, 4, 0, Math.PI * 1.5); c.stroke(); }
      } else if (tt === 'song') {
        c.fillStyle = '#3f5fd8'; for (const [x, y] of [[-8, -12], [4, -20], [10, -8], [-2, -6], [-12, -18], [8, -15]]) tron(c, x, y, 2.6);
        if (dep) { c.fillStyle = 'rgba(255,255,255,.7)'; for (const [x, y] of [[-8, -12], [4, -20], [10, -8]]) tron(c, x - 0.8, y - 0.8, 0.8); }
      }
      break;
    }
    case 'buiCo': case 'buiSay': {
      c.strokeStyle = loai === 'buiSay' ? '#8a9a4a' : (dong ? '#b8c8b0' : thu ? '#c9a640' : '#6fb53e'); c.lineWidth = 1.8; c.lineCap = 'round';
      const h = loai === 'buiSay' ? 30 : 16;
      for (let k = -4; k <= 4; k++) { c.beginPath(); c.moveTo(k * 1.6, 0); c.quadraticCurveTo(k * 2.6, -h * 0.6, k * 3.6, -h + Math.abs(k) * 2); c.stroke(); }
      if (loai === 'buiSay') { c.fillStyle = '#7a4a24'; for (const k of [-3, 1, 4]) { c.beginPath(); c.ellipse(k * 3.6, -h + Math.abs(k) * 2 - 2, 1.8, 4.5, 0, 0, TAU); c.fill(); } }
      break;
    }
    case 'canhKho': {
      c.strokeStyle = '#7a5530'; c.lineWidth = 2.4; c.lineCap = 'round';
      for (const [a, b, d, e] of [[-10, -2, 8, -6], [-6, -8, 10, 0], [-2, 1, 2, -10]]) { c.beginPath(); c.moveTo(a, b); c.lineTo(d, e); c.stroke(); }
      break;
    }
    case 'daNho': {
      for (const [x, y, r] of [[-6, -3, 4.5], [4, -2, 5.5], [0, -7, 3.5]]) {
        c.fillStyle = dep ? gradTron(c, x - 1.5, y - 2, 0.5, r, '#d6d2ca', '#7f7b73') : '#9a958c'; eli(c, x, y, r, r * 0.75);
      }
      break;
    }
    case 'voSoBai': {
      c.fillStyle = '#f5b7b1'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 7, Math.PI * 1.1, Math.PI * 1.9); c.closePath(); c.fill();
      c.strokeStyle = '#d98880'; c.lineWidth = 0.8; for (let k = 0; k < 5; k++) { const a = Math.PI * (1.15 + k * 0.17); c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 7, Math.sin(a) * 7); c.stroke(); }
      c.fillStyle = '#fff3e0'; tron(c, 9, -2, 2);
      break;
    }
    case 'duaRoi': { c.fillStyle = '#6b4a22'; tron(c, 0, -4, 5); c.fillStyle = '#8b6a3a'; tron(c, -1.5, -5.5, 1.6); break; }
    case 'namRung': {
      for (const [x, s] of [[-5, 1], [5, 0.8]]) {
        c.fillStyle = '#f3e7d0'; c.fillRect(x - 1.5 * s, -8 * s, 3 * s, 8 * s);
        c.fillStyle = '#d93b2b'; c.beginPath(); c.ellipse(x, -8 * s, 7 * s, 5 * s, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#fff'; tron(c, x - 2 * s, -10 * s, 1.2); tron(c, x + 2.5 * s, -9 * s, 1);
      }
      break;
    }
    case 'namSangMo': {
      for (const [x, s] of [[-6, 1], [4, 1.2], [9, 0.7]]) {
        c.fillStyle = '#d9fff8'; c.fillRect(x - 1.2 * s, -9 * s, 2.4 * s, 9 * s);
        c.fillStyle = tt === 'song' ? '#38e0d0' : '#4f7f7a'; c.beginPath(); c.ellipse(x, -9 * s, 6 * s, 4.5 * s, 0, Math.PI, 0); c.fill();
        if (tt === 'song') { c.fillStyle = '#c6fff8'; tron(c, x - 1.5 * s, -11 * s, 1.2); }
      }
      break;
    }
    case 'tangDa': case 'quangSatMo': case 'daBazan': case 'moLuuHuynh': case 'moVoChai': case 'moVang': case 'moThan': {
      if (dep) { c.fillStyle = 'rgba(0,0,0,0.25)'; eli(c, 3, 1, 19, 6); }
      const goc = loai === 'daBazan' ? '#3f3a3c' : loai === 'moThan' ? '#4a3a2a' : loai === 'moVoChai' ? '#2a2333' : '#8f8a82';
      const pts = loai === 'daBazan' ? [[-16, 0], [-16, -18], [-8, -26], [0, -22], [8, -30], [16, -22], [16, 0]]
        : [[-17, 0], [-19, -10], [-10, -22], [2, -25], [14, -18], [18, -6], [15, 0]];
      c.beginPath(); c.moveTo(pts[0][0], pts[0][1]); for (const p of pts) c.lineTo(p[0], p[1]); c.closePath();
      c.fillStyle = dep ? gradTron(c, -5, -20, 2, 26, sangToi(goc, 0.35), sangToi(goc, -0.25)) : goc; c.fill();
      if (dep) {
        c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-17, -10); c.lineTo(-10, -21); c.lineTo(2, -24); c.stroke();
        c.strokeStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.moveTo(-2, -16); c.lineTo(3, -9); c.lineTo(0, -3); c.stroke();
      }
      if (loai === 'daBazan') { c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = 1; for (const x of [-8, 0, 8]) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -22); c.stroke(); } }
      const dom = { quangSatMo: '#d9864a', moLuuHuynh: '#f5e03a', moVoChai: '#b48cff', moVang: '#ffd23a', moThan: '#1f1a16' }[loai];
      if (dom) {
        c.fillStyle = dom;
        for (const [x, y, r] of [[-8, -12, 3], [5, -16, 3.5], [9, -7, 2.5], [-2, -6, 2.2], [-11, -4, 2]]) {
          if (loai === 'moVoChai' || loai === 'moLuuHuynh') { c.beginPath(); c.moveTo(x, y - r * 1.6); c.lineTo(x + r, y); c.lineTo(x, y + r * 0.6); c.lineTo(x - r, y); c.closePath(); c.fill(); }
          else tron(c, x, y, r);
        }
        if (dep && loai !== 'moThan') { c.fillStyle = 'rgba(255,255,255,.7)'; tron(c, 4, -17, 1); tron(c, -9, -13, 0.9); }
      }
      if (dep && dong && loai === 'tangDa') { c.fillStyle = '#f4f8ff'; eli(c, -3, -22, 10, 3); }
      break;
    }
  }
}

// ---------- Công trình ----------
function veCongTrinh(c, ct) {
  const O = CB.O, x = (ct.tx + 0.5) * O, y = (ct.ty + 0.5) * O, t = VE.t, dep = VE.dep;
  c.save(); c.translate(x, y + 10);
  if (dep && ct.t !== 'luongDat' && ct.t !== 'bayThu') { c.fillStyle = 'rgba(0,0,0,.22)'; eli(c, 2, 0, 17, 6); }
  switch (ct.t) {
    case 'luaTrai': {
      c.fillStyle = '#8a8580'; for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; eli(c, Math.cos(a) * 11, -4 + Math.sin(a) * 5, 4, 3); }
      c.strokeStyle = '#5b3a1e'; c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(-8, -1); c.lineTo(8, -8); c.moveTo(8, -1); c.lineTo(-8, -8); c.stroke();
      for (let k = 0; k < 3; k++) {
        const h = 16 + Math.sin(t * 9 + k * 2) * 4, w = 7 - k * 1.5;
        c.fillStyle = ['#ff8a1f', '#ffc23a', '#fff2a0'][k];
        c.beginPath(); c.moveTo(-w, -5); c.quadraticCurveTo(-w * 0.6, -h * 0.6, Math.sin(t * 7 + k) * 2, -5 - h + k * 3); c.quadraticCurveTo(w * 0.6, -h * 0.6, w, -5); c.fill();
      }
      break;
    }
    case 'banCheTao': {
      c.fillStyle = '#6b4424'; c.fillRect(-14, -12, 3, 12); c.fillRect(11, -12, 3, 12);
      c.fillStyle = dep ? gradDoc(c, -20, -12, '#b07a45', '#8a5a2c') : '#9a6a3a'; hcnTron(c, -17, -20, 34, 9, 2); c.fill();
      c.fillStyle = '#9a958c'; c.fillRect(-10, -25, 7, 5); c.fillStyle = '#5b3a1e'; c.fillRect(2, -24, 10, 2.5); c.fillStyle = '#c0c0c0'; c.fillRect(10, -27, 4, 7);
      break;
    }
    case 'leuLa': {
      c.fillStyle = dep ? gradDoc(c, -40, 0, '#7cb342', '#3f7a2a') : '#5f9a32';
      c.beginPath(); c.moveTo(-22, 0); c.lineTo(0, -38); c.lineTo(22, 0); c.closePath(); c.fill();
      c.fillStyle = '#2a3a1a'; c.beginPath(); c.moveTo(-7, 0); c.lineTo(0, -18); c.lineTo(7, 0); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(30,60,20,.6)'; c.lineWidth = 1.2;
      for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(-22 + k * 4.4, -k * 7.6 + 0); c.lineTo(22 - k * 4.4, -k * 7.6); c.stroke(); }
      c.strokeStyle = '#5b3a1e'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -38); c.lineTo(0, -44); c.stroke();
      break;
    }
    case 'luongDat': {
      c.fillStyle = '#6b4a2c'; hcnTron(c, -15, -14, 30, 20, 3); c.fill();
      c.fillStyle = '#5a3c22'; for (let k = 0; k < 3; k++) c.fillRect(-13, -11 + k * 6, 26, 2.5);
      if (ct.gieo) {
        const k = kep((ngay() - ct.gieo + phanNgay()) / CB.NGAY_LON_CAY_TRONG, 0.15, 1);
        c.fillStyle = '#5fb83a';
        for (const [px, py] of [[-8, -8], [0, -8], [8, -8], [-4, -2], [4, -2]]) { c.beginPath(); c.ellipse(px, py - 3 * k, 2.5 * k + 1, 5 * k + 1, 0, 0, TAU); c.fill(); }
        if (k >= 1) { c.fillStyle = '#c0632f'; tron(c, -10, -1, 2.5); tron(c, 9, -2, 2.5); }
      }
      break;
    }
    case 'hangRao': {
      c.fillStyle = '#8a5a2c';
      for (const px of [-13, 0, 13]) { c.fillRect(px - 2, -22, 4, 22); c.beginPath(); c.moveTo(px - 2, -22); c.lineTo(px, -26); c.lineTo(px + 2, -22); c.fill(); }
      c.fillStyle = '#a8743c'; c.fillRect(-16, -18, 32, 3); c.fillRect(-16, -9, 32, 3);
      break;
    }
    case 'bayThu': {
      c.fillStyle = '#6b4a2c'; hcnTron(c, -12, -9, 24, 10, 2); c.fill();
      c.fillStyle = (ct.hoi || 0) > 0 ? '#c94a3a' : '#d9d2c0';
      for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 5 - 2, -5); c.lineTo(k * 5, -14); c.lineTo(k * 5 + 2, -5); c.fill(); }
      break;
    }
    case 'loNung': {
      c.fillStyle = dep ? gradDoc(c, -36, 0, '#a8583a', '#6e3424') : '#8a4a30';
      c.beginPath(); c.moveTo(-16, 0); c.lineTo(-13, -30); c.quadraticCurveTo(0, -42, 13, -30); c.lineTo(16, 0); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(0,0,0,.25)'; c.lineWidth = 1;
      for (let k = 1; k < 5; k++) { c.beginPath(); c.moveTo(-15, -k * 7); c.lineTo(15, -k * 7); c.stroke(); }
      c.fillStyle = '#2a1a14'; c.beginPath(); c.arc(0, -6, 7, Math.PI, 0); c.lineTo(7, 0); c.lineTo(-7, 0); c.fill();
      c.fillStyle = 'rgba(255,' + (140 + Math.sin(t * 6) * 40 | 0) + ',40,0.9)'; c.beginPath(); c.arc(0, -3, 5, Math.PI, 0); c.lineTo(5, 0); c.lineTo(-5, 0); c.fill();
      c.fillStyle = '#5a5250'; c.fillRect(6, -44, 6, 10);
      break;
    }
  }
  c.restore();
}

// ---------- Nhân vật chính: bé An ----------
function veNguoi(c) {
  const P = S.p, t = VE.t, dep = VE.dep;
  const di = R.dangDi, buoc = di ? Math.sin(t * 13) : 0;
  const ngang = Math.abs(P.hx) > Math.abs(P.hy) * 0.8, len = !ngang && P.hy < 0, lat = ngang && P.hx < 0 ? -1 : 1;
  const tho = dep ? Math.sin(t * 2.5) * 0.6 : 0;
  c.save(); c.translate(P.x, P.y);
  if (R.batTu > 0 && Math.floor(t * 20) % 2 === 0) c.globalAlpha = 0.55;
  c.fillStyle = 'rgba(0,0,0,.28)'; eli(c, 0, 1, 10, 4);
  c.scale(lat, 1);
  // chân
  c.fillStyle = '#e0a874';
  c.fillRect(-5, -9 + Math.max(0, buoc) * -2, 4, 9); c.fillRect(1, -9 + Math.max(0, -buoc) * -2, 4, 9);
  c.fillStyle = '#4a3020'; c.fillRect(-5.5, -1 + Math.max(0, buoc) * -2, 5, 2); c.fillRect(0.5, -1 + Math.max(0, -buoc) * -2, 5, 2);
  // quần
  c.fillStyle = '#3f6fb0'; hcnTron(c, -6.5, -14, 13, 7, 2); c.fill();
  // áo theo giáp
  const giap = S.p.trangBi.giap;
  const ao = { aoCo: '#9bbf4a', giapDa: '#8a5a2c', giapSat: '#9aa4b0', aoChiuNhiet: '#d9572a' }[giap] || '#f0a030';
  c.fillStyle = dep ? gradDoc(c, -27, -12, sangToi(ao, 0.25), sangToi(ao, -0.15)) : ao;
  hcnTron(c, -7.5, -27 + tho * 0.3, 15, 14, 4); c.fill();
  if (!giap) { c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-7, -22 + tho * 0.3, 14, 2); c.fillRect(-7, -17 + tho * 0.3, 14, 2); }
  if (giap === 'giapSat') { c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-6, -25, 3, 10); }
  // tay + vũ khí
  const vk = tb('vuKhi'), v = R.vung;
  let goc = di ? buoc * 0.5 : 0.2;
  if (v) { const k = 1 - v.t / 0.2; goc = -1.6 + k * 3.0; }
  c.save(); c.translate(4, -23 + tho * 0.3); c.rotate(goc);
  c.fillStyle = '#e0a874'; c.fillRect(-1.8, 0, 3.6, 9);
  if (vk || (v && v.khai)) veVuKhi(c, v && v.khai ? null : S.p.trangBi.vuKhi);
  c.restore();
  // đầu
  const dy = -33 + tho * 0.4;
  c.fillStyle = '#f0bd88'; tron(c, 0, dy, 8.5);
  c.fillStyle = '#4a2a14';
  if (len) { tron(c, 0, dy - 1, 8.8); }
  else {
    c.beginPath(); c.arc(0, dy - 1.5, 8.8, Math.PI * 1.05, Math.PI * 2.05); c.fill();
    c.beginPath(); c.moveTo(-6, dy - 7); c.lineTo(-1, dy - 13); c.lineTo(2, dy - 7); c.fill();
    const chop = dep && (t % 3.6) < 0.12;
    c.fillStyle = '#2a1a10';
    if (ngang) { if (chop) c.fillRect(3, dy, 3, 1); else tron(c, 4.5, dy + 0.5, 1.5); }
    else { if (chop) { c.fillRect(-4.5, dy, 3, 1); c.fillRect(1.5, dy, 3, 1); } else { tron(c, -3, dy + 0.5, 1.5); tron(c, 3, dy + 0.5, 1.5); } }
    c.fillStyle = 'rgba(240,120,110,.5)'; tron(c, ngang ? 2 : -5, dy + 4, 1.8); if (!ngang) tron(c, 5, dy + 4, 1.8);
  }
  veMu(c, S.p.trangBi.mu, dy);
  c.restore();
  // đuốc trên tay khi trời tối
  if (S.p.trangBi.den && doToi() > 0.2) {
    const den = S.p.trangBi.den, hx = P.x - 10 * lat, hy = P.y - 30;
    c.fillStyle = '#5b3a1e'; c.fillRect(hx - 1.5, hy, 3, 12);
    if (den === 'duoc') { c.fillStyle = '#ff9a2a'; eli(c, hx, hy - 3 + Math.sin(t * 15) * 0.8, 4, 6); c.fillStyle = '#ffe680'; eli(c, hx, hy - 2, 2, 3.5); }
    else { c.fillStyle = '#38e0d0'; tron(c, hx, hy - 2, 4.5); c.fillStyle = '#d9fff8'; tron(c, hx - 1, hy - 3, 1.6); }
  }
}
function veVuKhi(c, id) {
  c.save(); c.translate(0, 9);
  if (!id) { // khai thác: cầm rìu/cuốc
    c.fillStyle = '#7a5230'; c.fillRect(-1.2, -2, 2.4, 14); c.fillStyle = '#9aa0a8'; c.fillRect(-4, 9, 8, 4);
  } else if (id === 'gayGo' || id === 'chuyGo') {
    c.fillStyle = '#8a5a2c'; c.fillRect(-1.5, -2, 3, 18); if (id === 'chuyGo') { c.fillStyle = '#6b4424'; tron(c, 0, 17, 5); }
  } else if (id === 'giaoDa') {
    c.fillStyle = '#8a5a2c'; c.fillRect(-1, -6, 2, 26); c.fillStyle = '#9a958c'; c.beginPath(); c.moveTo(-3, 20); c.lineTo(0, 28); c.lineTo(3, 20); c.fill();
  } else if (id === 'cungTre' || id === 'noSat') {
    c.strokeStyle = id === 'noSat' ? '#7f8a96' : '#8fb84a'; c.lineWidth = 2; c.beginPath(); c.arc(0, 6, 9, -1.2, 1.2); c.stroke();
    c.strokeStyle = '#eee'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(Math.cos(-1.2) * 9, 6 + Math.sin(-1.2) * 9); c.lineTo(Math.cos(1.2) * 9, 6 + Math.sin(1.2) * 9); c.stroke();
  } else {
    const kim = id === 'kiemVoChai' ? '#5a3a8a' : '#c8d0da';
    c.fillStyle = '#6b4424'; c.fillRect(-1.5, -2, 3, 6); c.fillStyle = '#d9b44a'; c.fillRect(-4, 3, 8, 2);
    c.fillStyle = kim; c.beginPath(); c.moveTo(-2, 5); c.lineTo(2, 5); c.lineTo(1.2, 22); c.lineTo(0, 25); c.lineTo(-1.2, 22); c.fill();
    if (id === 'kiemVoChai') { c.fillStyle = 'rgba(200,160,255,.7)'; c.fillRect(-0.4, 6, 0.8, 16); }
  }
  c.restore();
}
function veMu(c, id, dy) {
  if (!id) return;
  if (id === 'muLa') { c.fillStyle = '#e2c46a'; eli(c, 0, dy - 6, 13, 3.5); c.fillStyle = '#d4b04a'; c.beginPath(); c.ellipse(0, dy - 7, 7, 6, 0, Math.PI, 0); c.fill(); c.fillStyle = '#c0392b'; c.fillRect(-7, dy - 8, 14, 1.5); }
  else if (id === 'muDa') { c.fillStyle = '#7a4a24'; c.beginPath(); c.ellipse(0, dy - 6, 9.5, 7, 0, Math.PI, 0); c.fill(); c.fillRect(-10, dy - 6.5, 20, 2.5); }
  else if (id === 'muSat') { c.fillStyle = '#9aa4b0'; c.beginPath(); c.ellipse(0, dy - 4, 9.5, 9, 0, Math.PI, 0); c.fill(); c.fillStyle = '#c8d0da'; c.fillRect(-1, dy - 13, 2, 9); }
  else if (id === 'muVang') { c.fillStyle = '#ffcf3a'; c.beginPath(); c.moveTo(-8, dy - 6); for (let k = 0; k < 5; k++) { c.lineTo(-8 + k * 4 + 2, dy - 14); c.lineTo(-8 + k * 4 + 4, dy - 8); } c.lineTo(8, dy - 6); c.fill(); c.fillStyle = '#e8473c'; tron(c, 0, dy - 9, 1.5); }
}

// ---------- Quái ----------
function veQuai(c, q) {
  const t = q.anim, dep = VE.dep, d = q.d;
  c.save(); c.translate(q.x, q.y);
  let a = q.mo;
  if (q.chetT > 0) { a *= q.chetT / 0.45; c.translate(0, -(0.45 - q.chetT) * 30); }
  if (a < 1) c.globalAlpha = Math.max(0, a);
  if (q.an) { // cá sấu chúa lặn: chỉ thấy gợn nước
    c.strokeStyle = 'rgba(200,240,255,.7)'; c.lineWidth = 2;
    for (let k = 0; k < 3; k++) { const r = ((t * 30 + k * 12) % 36) + 6; c.globalAlpha = 1 - r / 42; c.beginPath(); c.ellipse(0, 0, r * 1.4, r * 0.6, 0, 0, TAU); c.stroke(); }
    c.restore(); return;
  }
  const bongR = q.r * (d.trum ? 1.1 : 1);
  c.fillStyle = 'rgba(0,0,0,' + (0.28 - Math.min(0.15, q.z / 300)) + ')'; eli(c, 0, 1, bongR, bongR * 0.38);
  c.translate(0, -q.z);
  const gong = q.gong > 0 ? 1 + Math.sin(t * 40) * 0.06 : 1;
  c.scale(q.huong * gong, gong);
  const buoc = q.dangDi ? Math.sin(t * 12) : 0;
  const ve = VE_QUAI[q.loai];
  if (ve) ve(c, t, buoc, q);
  if (q.nhay > 0) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,255,255,' + (q.nhay * 4) + ')'; eli(c, 0, -q.r, q.r * 1.1, q.r); c.globalCompositeOperation = 'source-over'; }
  c.restore();
  // thanh máu nhỏ
  if (!d.trum && q.mau < q.mauMax && q.mau > 0) {
    const w = 26;
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(q.x - w / 2, q.y - q.r * 2 - 14 - q.z, w, 4);
    c.fillStyle = d.kieu === 'hien' ? '#8fe06a' : '#ff5a4a'; c.fillRect(q.x - w / 2, q.y - q.r * 2 - 14 - q.z, w * q.mau / q.mauMax, 4);
  }
  if (q.gong > 0 && !d.trum) { c.fillStyle = '#ff3b30'; c.font = 'bold 14px sans-serif'; c.textAlign = 'center'; c.fillText('!', q.x, q.y - q.r * 2 - 18 - q.z); }
}
function mat(c, x, y, r, mau) { c.fillStyle = '#fff'; tron(c, x, y, r); c.fillStyle = mau || '#1a1a1a'; tron(c, x + r * 0.3, y, r * 0.55); }
const VE_QUAI = {
  gaRung(c, t, b) {
    c.fillStyle = '#8a4a24'; c.fillRect(-2, -4, 1.5, 4 + b); c.fillRect(1, -4, 1.5, 4 - b);
    c.fillStyle = '#c0602a'; eli(c, 0, -10, 9, 7);
    c.fillStyle = '#2a6a3a'; c.beginPath(); c.moveTo(-7, -12); c.quadraticCurveTo(-16, -22, -12, -8); c.fill();
    c.fillStyle = '#d0702a'; tron(c, 7, -17, 5); c.fillStyle = '#e0302a'; c.fillRect(5, -24, 4, 4); c.fillStyle = '#f2c23a'; c.beginPath(); c.moveTo(11, -17); c.lineTo(15, -15.5); c.lineTo(11, -14); c.fill();
    mat(c, 8.5, -18, 1.4);
  },
  cuaBien(c, t, b) {
    c.strokeStyle = '#b0301a'; c.lineWidth = 1.8;
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(-6, -5 + k * 2); c.lineTo(-12, -1 + k * 3 + b); c.moveTo(6, -5 + k * 2); c.lineTo(12, -1 + k * 3 - b); c.stroke(); }
    c.fillStyle = VE.dep ? gradTron(c, -2, -9, 1, 11, '#ff7a5a', '#c0301a') : '#e0482a'; eli(c, 0, -6, 10, 6.5);
    const kep = Math.sin(t * 6) * 0.3;
    c.fillStyle = '#e0482a'; c.save(); c.translate(10, -10); c.rotate(-0.5 + kep); eli(c, 3, 0, 4.5, 3); c.restore();
    c.save(); c.translate(-10, -10); c.rotate(0.5 - kep); eli(c, -3, 0, 4.5, 3); c.restore();
    c.strokeStyle = '#7a1a0a'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, -11); c.lineTo(-3, -15); c.moveTo(3, -11); c.lineTo(3, -15); c.stroke();
    mat(c, -3, -16, 1.8); mat(c, 3, -16, 1.8);
  },
  haiAu(c, t) {
    const v = Math.sin(t * 10) * 7;
    c.fillStyle = '#f5f5f5'; eli(c, 0, -6, 8, 4);
    c.strokeStyle = '#e0e0e0'; c.lineWidth = 3; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-2, -7); c.quadraticCurveTo(-8, -14 - v, -15, -8 - v); c.moveTo(2, -7); c.quadraticCurveTo(8, -14 - v, 15, -8 - v); c.stroke();
    c.fillStyle = '#f5f5f5'; tron(c, 7, -8, 3.5); c.fillStyle = '#f2a23a'; c.beginPath(); c.moveTo(10, -8); c.lineTo(14, -7); c.lineTo(10, -6.5); c.fill(); c.fillStyle = '#222'; tron(c, 8, -9, 0.9);
  },
  soiDem(c, t, b) { veSoi(c, t, b, '#3a3f5a', '#585f80', '#ffdf3a'); },
  lonRung(c, t, b) {
    c.fillStyle = '#4a3020'; for (const x of [-9, -4, 4, 9]) c.fillRect(x - 1.5, -6, 3, 6 + (x > 0 ? b : -b) * 1.5);
    c.fillStyle = VE.dep ? gradTron(c, -2, -16, 2, 16, '#8a6040', '#5a3a24') : '#6e4a30'; eli(c, -1, -11, 14, 9);
    c.fillStyle = '#3a2416'; c.beginPath(); c.moveTo(-10, -18); for (let k = 0; k < 6; k++) c.lineTo(-8 + k * 3, -21 + (k % 2) * 3); c.lineTo(8, -17); c.fill();
    c.fillStyle = '#7a5236'; eli(c, 12, -11, 6.5, 6); c.fillStyle = '#d0a080'; eli(c, 17, -10, 3, 3);
    c.fillStyle = '#f2ead8'; c.beginPath(); c.moveTo(15, -8); c.lineTo(18, -14); c.lineTo(16.5, -8); c.fill();
    mat(c, 12, -14, 1.6);
  },
  khi(c, t, b, q) {
    c.fillStyle = '#7a4a2a'; c.lineWidth = 2.5; c.strokeStyle = '#7a4a2a';
    c.beginPath(); c.moveTo(-6, -10); c.quadraticCurveTo(-16, -14, -12, -24 + Math.sin(t * 3) * 3); c.stroke();
    c.fillRect(-5, -7, 3, 7 + b); c.fillRect(2, -7, 3, 7 - b);
    eli(c, 0, -12, 7, 7);
    tron(c, 0, -22, 7); c.fillStyle = '#e8c098'; eli(c, 2, -21, 5, 4.5); tron(c, -6, -23, 2.5);
    mat(c, 1, -23, 1.5); mat(c, 4.5, -23, 1.5);
    c.fillStyle = '#5a2a1a'; c.fillRect(1, -18.5, 4, 1);
  },
  ranXanh(c, t) {
    c.strokeStyle = '#3f9a3a'; c.lineWidth = 6; c.lineCap = 'round';
    c.beginPath(); for (let k = 0; k <= 12; k++) { const x = -14 + k * 2, y = -4 + Math.sin(t * 8 + k * 0.7) * 3; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    c.strokeStyle = '#a8e06a'; c.lineWidth = 1.5; c.setLineDash([2, 3]); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#3f9a3a'; eli(c, 11, -7 + Math.sin(t * 8 + 9) * 3, 6, 4.5);
    mat(c, 13, -9 + Math.sin(t * 8 + 9) * 3, 1.4, '#c03020');
    if (Math.sin(t * 5) > 0.5) { c.strokeStyle = '#e0302a'; c.lineWidth = 1; c.beginPath(); c.moveTo(16, -6); c.lineTo(20, -6); c.lineTo(22, -8); c.moveTo(20, -6); c.lineTo(22, -4); c.stroke(); }
  },
  baoDom(c, t, b) {
    c.fillStyle = '#c08a2a'; for (const x of [-10, -5, 5, 10]) c.fillRect(x - 1.5, -7, 3, 7 + (x > 0 ? b : -b) * 2);
    c.fillStyle = VE.dep ? gradTron(c, 0, -16, 2, 16, '#f2c45a', '#c08a2a') : '#e0a83a'; eli(c, 0, -12, 15, 7);
    c.strokeStyle = '#c08a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -13); c.quadraticCurveTo(-24, -18, -22, -8 + Math.sin(t * 4) * 3); c.stroke();
    c.fillStyle = '#e0a83a'; tron(c, 14, -16, 6.5); c.beginPath(); c.moveTo(10, -21); c.lineTo(12, -26); c.lineTo(15, -21); c.fill();
    c.fillStyle = '#4a2a10'; for (const [x, y] of [[-8, -14], [-2, -10], [4, -15], [-5, -16], [8, -11], [1, -16]]) tron(c, x, y, 1.6);
    mat(c, 16, -17, 1.5, '#2a6a2a');
  },
  echDoc(c, t, b, q) {
    const z = q.z > 1;
    c.fillStyle = '#2a8a5a';
    if (z) { c.fillRect(-9, -4, 5, 2); c.fillRect(4, -4, 5, 2); } else { eli(c, -8, -3, 5, 3); eli(c, 8, -3, 5, 3); }
    c.fillStyle = VE.dep ? gradTron(c, -2, -12, 1, 12, '#8ff06a', '#2a9a4a') : '#4ac05a'; eli(c, 0, -8, 10, 7.5);
    c.fillStyle = '#ff5a2a'; for (const [x, y] of [[-4, -10], [3, -7], [-1, -4], [5, -12]]) tron(c, x, y, 1.6);
    c.fillStyle = '#2a9a4a'; tron(c, -4, -15, 3.5); tron(c, 4, -15, 3.5); mat(c, -4, -15.5, 2); mat(c, 4, -15.5, 2);
    c.strokeStyle = '#1a5a2a'; c.lineWidth = 1; c.beginPath(); c.arc(0, -9, 4, 0.2, Math.PI - 0.2); c.stroke();
  },
  muoi(c, t) {
    const v = Math.sin(t * 40) * 4;
    c.fillStyle = 'rgba(220,240,255,.6)'; eli(c, -4, -12 - v, 7, 3); eli(c, 4, -12 + v, 7, 3);
    c.fillStyle = '#4a3a3a'; eli(c, -2, -6, 7, 3.5); c.fillStyle = '#6a2a2a'; tron(c, 6, -7, 3.5);
    c.strokeStyle = '#2a1a1a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(9, -7); c.lineTo(16, -4); c.stroke();
    c.beginPath(); for (const x of [-4, 0, 3]) { c.moveTo(x, -4); c.lineTo(x - 2, 3); } c.stroke();
    c.fillStyle = '#ff3a2a'; tron(c, 7, -8, 1.3);
  },
  caSauCon(c, t, b) { veCaSau(c, t, b, 1); },
  doiLua(c, t) {
    const v = Math.sin(t * 14) * 8;
    c.fillStyle = '#5a1a14';
    c.beginPath(); c.moveTo(-3, -8); c.quadraticCurveTo(-12, -16 - v, -20, -8 - v); c.lineTo(-14, -6); c.lineTo(-10, -3 - v * 0.3); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(3, -8); c.quadraticCurveTo(12, -16 - v, 20, -8 - v); c.lineTo(14, -6); c.lineTo(10, -3 - v * 0.3); c.closePath(); c.fill();
    c.fillStyle = VE.dep ? gradTron(c, 0, -9, 1, 8, '#ff9a3a', '#8a2a14') : '#c0402a'; eli(c, 0, -8, 5.5, 6.5);
    c.beginPath(); c.moveTo(-4, -13); c.lineTo(-3, -18); c.lineTo(-1, -13); c.moveTo(4, -13); c.lineTo(3, -18); c.lineTo(1, -13); c.fill();
    c.fillStyle = '#ffe03a'; tron(c, -2, -10, 1.3); tron(c, 2, -10, 1.3);
  },
  kyDaLua(c, t, b) {
    c.fillStyle = '#7a2a14'; for (const x of [-10, -4, 5, 11]) { c.beginPath(); c.ellipse(x, -2 + (x > 0 ? b : -b), 3, 2, 0, 0, TAU); c.fill(); }
    c.strokeStyle = '#a8401a'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, -6); c.quadraticCurveTo(-24, -4 + Math.sin(t * 4) * 4, -30, -8); c.stroke();
    c.fillStyle = VE.dep ? gradTron(c, 0, -12, 2, 16, '#e8602a', '#8a2a14') : '#c0482a'; eli(c, 0, -7, 15, 6.5);
    c.fillStyle = '#ffb03a'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 5 - 2, -12); c.lineTo(k * 5, -17 - (k % 2 ? 0 : 2)); c.lineTo(k * 5 + 2, -12); c.fill(); }
    c.fillStyle = '#c0482a'; eli(c, 16, -8, 7, 4.5); mat(c, 18, -10, 1.6, '#ffd03a');
    c.fillStyle = '#ffd03a'; tron(c, 23, -7, 1);
  },
  nguoiDa(c, t, b) {
    const da = VE.dep ? gradTron(c, -4, -30, 3, 26, '#8a8580', '#4a4542') : '#6a6560';
    c.fillStyle = '#4a4542'; c.fillRect(-11, -12, 8, 12 + b * 2); c.fillRect(3, -12, 8, 12 - b * 2);
    c.fillStyle = da; hcnTron(c, -15, -38, 30, 28, 6); c.fill();
    c.fillStyle = '#5a5552'; hcnTron(c, -24, -36 + b * 3, 10, 22, 4); c.fill(); hcnTron(c, 14, -36 - b * 3, 10, 22, 4); c.fill();
    c.fillStyle = '#6a6560'; hcnTron(c, -9, -50, 18, 14, 4); c.fill();
    c.fillStyle = '#b48cff'; c.beginPath(); c.moveTo(-6, -30); c.lineTo(-2, -24); c.lineTo(-7, -20); c.fill(); c.beginPath(); c.moveTo(6, -32); c.lineTo(9, -26); c.lineTo(4, -25); c.fill();
    c.fillStyle = '#ff8a2a'; c.fillRect(-5, -45, 3, 2.5); c.fillRect(2, -45, 3, 2.5);
  },
  ranLua(c, t) {
    c.strokeStyle = '#c0301a'; c.lineWidth = 7; c.lineCap = 'round';
    c.beginPath(); for (let k = 0; k <= 12; k++) { const x = -15 + k * 2.2, y = -4 + Math.sin(t * 8 + k * 0.7) * 3; if (k) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke();
    c.strokeStyle = '#ffb03a'; c.lineWidth = 2; c.setLineDash([3, 3]); c.stroke(); c.setLineDash([]);
    c.fillStyle = '#c0301a'; eli(c, 12, -7 + Math.sin(t * 8 + 9) * 3, 6.5, 5); mat(c, 14, -9 + Math.sin(t * 8 + 9) * 3, 1.5, '#ffd03a');
    c.fillStyle = '#ffd03a'; c.beginPath(); c.moveTo(8, -12); c.lineTo(10, -17); c.lineTo(12, -12); c.fill();
  },
  // ----- Trùm -----
  khiDotChua(c, t, b, q) {
    const tho = Math.sin(t * 2) * 1.2;
    c.fillStyle = '#2a2a2e';
    c.fillRect(-16, -14, 10, 14 + b * 2); c.fillRect(6, -14, 10, 14 - b * 2);
    c.fillStyle = VE.dep ? gradTron(c, -6, -40, 4, 34, '#5a5a66', '#1e1e24') : '#3a3a44';
    eli(c, 0, -30 + tho, 26, 22);
    c.fillStyle = '#8a8a96'; eli(c, 2, -26 + tho, 13, 13);
    c.fillStyle = '#2a2a32'; hcnTron(c, -36, -44 + b * 3, 14, 40, 6); c.fill(); hcnTron(c, 22, -44 - b * 3, 14, 40, 6); c.fill();
    c.fillStyle = '#3a3a44'; tron(c, 6, -56 + tho, 14);
    c.fillStyle = '#9a8a80'; eli(c, 9, -52 + tho, 9, 7);
    c.fillStyle = '#2a2a32'; c.fillRect(-4, -66 + tho, 20, 5);
    mat(c, 4, -58 + tho, 2.4, '#c0201a'); mat(c, 12, -58 + tho, 2.4, '#c0201a');
    c.fillStyle = '#f2ead8'; c.fillRect(5, -49 + tho, 2, 3); c.fillRect(11, -49 + tho, 2, 3);
    c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(-4, -68); c.lineTo(-2, -76); c.lineTo(2, -70); c.lineTo(6, -78); c.lineTo(10, -70); c.lineTo(14, -76); c.lineTo(16, -68); c.fill();
    c.fillStyle = '#3cd070'; tron(c, 6, -71, 2);
  },
  caSauChua(c, t, b) { c.scale(2.1, 2.1); veCaSau(c, t, b, 2); },
  rongDungNham(c, t, b, q) {
    const v = Math.sin(t * 3) * 6;
    c.fillStyle = '#5a1a10';
    c.beginPath(); c.moveTo(-6, -40); c.quadraticCurveTo(-40, -80 - v, -70, -50 - v); c.lineTo(-50, -44); c.lineTo(-40, -30 - v * 0.4); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,90,30,.35)'; c.beginPath(); c.moveTo(-10, -40); c.quadraticCurveTo(-38, -70 - v, -60, -50 - v); c.lineTo(-40, -36); c.closePath(); c.fill();
    c.strokeStyle = '#7a2414'; c.lineWidth = 12; c.lineCap = 'round'; c.beginPath(); c.moveTo(-20, -18); c.quadraticCurveTo(-48, -10 + Math.sin(t * 2) * 6, -60, -26); c.stroke();
    c.fillStyle = '#5a1a10'; for (const x of [-16, -6, 8, 18]) c.fillRect(x - 3.5, -16, 7, 16 + (x > 0 ? b : -b) * 2);
    c.fillStyle = VE.dep ? gradTron(c, 0, -36, 4, 34, '#d8502a', '#6a1a10') : '#a8341a'; eli(c, 0, -26, 28, 17);
    c.fillStyle = '#ffb03a'; eli(c, 4, -20, 16, 8);
    c.fillStyle = '#9a2a14'; c.beginPath(); c.moveTo(18, -34); c.quadraticCurveTo(30, -60, 30, -66); c.lineTo(42, -60); c.quadraticCurveTo(34, -46, 28, -30); c.fill();
    c.fillStyle = '#b8341a'; eli(c, 40, -64, 14, 10); eli(c, 50, -60, 9, 6);
    c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(34, -72); c.lineTo(30, -84); c.lineTo(40, -74); c.fill(); c.beginPath(); c.moveTo(42, -73); c.lineTo(44, -86); c.lineTo(48, -72); c.fill();
    mat(c, 44, -67, 2.6, '#ff3a1a');
    c.fillStyle = '#ffcf3a'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(k * 9 - 4, -40); c.lineTo(k * 9, -50 - (k % 2 ? 0 : 4)); c.lineTo(k * 9 + 4, -40); c.fill(); }
    if (q.chieu === 'phun' || q.chieu === 'lua') { c.fillStyle = 'rgba(255,200,60,.9)'; tron(c, 58, -58, 4 + Math.random() * 3); }
  },
};
function veSoi(c, t, b, toi, sang, mat0) {
  c.fillStyle = toi; for (const x of [-9, -4, 5, 10]) c.fillRect(x - 1.6, -8, 3.2, 8 + (x > 0 ? b : -b) * 2);
  c.strokeStyle = toi; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, -13); c.quadraticCurveTo(-20, -14, -22, -6 + Math.sin(t * 5) * 2); c.stroke();
  c.fillStyle = VE.dep ? gradTron(c, 0, -16, 2, 15, sang, toi) : toi; eli(c, -1, -13, 13, 7);
  c.fillStyle = toi; eli(c, 12, -18, 6.5, 5.5); c.beginPath(); c.moveTo(16, -18); c.lineTo(23, -15); c.lineTo(16, -14); c.fill();
  c.beginPath(); c.moveTo(8, -21); c.lineTo(9, -28); c.lineTo(12, -22); c.fill();
  c.fillStyle = mat0; tron(c, 14, -19, 1.7);
  if (VE.dep) { c.globalCompositeOperation = 'lighter'; c.fillStyle = 'rgba(255,230,80,.35)'; tron(c, 14, -19, 4); c.globalCompositeOperation = 'source-over'; }
}
function veCaSau(c, t, b, lon) {
  const xanh = lon > 1 ? '#3f6a3a' : '#4f8a3f';
  c.fillStyle = sangToi(xanh, -0.25); for (const x of [-9, 6]) { eli(c, x, -2 + b, 3.5, 2.2); eli(c, x + 3, -1 - b, 3.5, 2.2); }
  c.strokeStyle = xanh; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.moveTo(-10, -6); c.quadraticCurveTo(-20, -4 + Math.sin(t * 4) * 3, -26, -6); c.stroke();
  c.fillStyle = VE.dep ? gradTron(c, 0, -10, 1, 14, sangToi(xanh, 0.3), sangToi(xanh, -0.2)) : xanh; eli(c, 0, -6, 14, 6);
  c.fillStyle = sangToi(xanh, -0.3); for (let k = -3; k <= 3; k++) { c.beginPath(); c.moveTo(k * 3.5 - 1.5, -10); c.lineTo(k * 3.5, -13); c.lineTo(k * 3.5 + 1.5, -10); c.fill(); }
  c.fillStyle = xanh; hcnTron(c, 10, -10, 16, 6, 3); c.fill();
  c.fillStyle = '#f2ead8'; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(13 + k * 3.5, -4); c.lineTo(14.5 + k * 3.5, -2); c.lineTo(16 + k * 3.5, -4); c.fill(); }
  mat(c, 13, -11, 1.6, lon > 1 ? '#e0301a' : '#d0a020');
  if (lon > 1) { c.fillStyle = '#3cc0ff'; tron(c, 0, -14, 2); }
}

// ---------- Vòng cảnh báo, đạn, vung tay, câu cá, bom ----------
function veCanh(c) {
  for (const k of R.canh) {
    if (k.t <= 0) continue;
    const p = 1 - k.t / k.tMax;
    c.save();
    if (k.loai === 'non') {
      c.translate(k.x, k.y);
      c.fillStyle = 'rgba(255,60,30,' + (0.15 + p * 0.25) + ')';
      c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, k.r, k.goc - k.rong, k.goc + k.rong); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,120,40,.35)'; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, k.r * p, k.goc - k.rong, k.goc + k.rong); c.closePath(); c.fill();
    } else {
      c.fillStyle = 'rgba(255,40,30,' + (0.12 + p * 0.18) + ')'; eli(c, k.x, k.y, k.r, k.r * 0.6);
      c.fillStyle = 'rgba(255,90,40,.35)'; eli(c, k.x, k.y, k.r * p, k.r * 0.6 * p);
      c.strokeStyle = 'rgba(255,60,40,.9)'; c.lineWidth = 2; c.beginPath(); c.ellipse(k.x, k.y, k.r, k.r * 0.6, 0, 0, TAU); c.stroke();
    }
    c.restore();
  }
}
function veDan(c) {
  for (const b of R.dan) {
    c.save(); c.translate(b.x, b.y);
    if (b.loai === 'ten') {
      c.rotate(Math.atan2(b.vy, b.vx)); c.strokeStyle = '#8a5a2c'; c.lineWidth = 2; c.beginPath(); c.moveTo(-10, 0); c.lineTo(6, 0); c.stroke();
      c.fillStyle = '#ccc'; c.beginPath(); c.moveTo(6, -3); c.lineTo(11, 0); c.lineTo(6, 3); c.fill();
      c.fillStyle = '#eee'; c.fillRect(-12, -2, 4, 1.2); c.fillRect(-12, 1, 4, 1.2);
    } else if (b.loai === 'dua') { c.rotate(VE.t * 10); c.fillStyle = '#6b4a22'; tron(c, 0, 0, b.r); c.fillStyle = '#8b6a3a'; tron(c, -2, -2, 2.5); }
    else if (b.loai === 'nuoc') { c.fillStyle = 'rgba(120,200,255,.9)'; tron(c, 0, 0, b.r); c.fillStyle = '#fff'; tron(c, -3, -3, 2.5); }
    else { c.fillStyle = '#ff7a1a'; tron(c, 0, 0, b.r); c.fillStyle = '#ffe680'; tron(c, 0, 0, b.r * 0.5); }
    c.restore();
  }
}
function veVung(c) {
  const v = R.vung; if (!v || v.khai) return;
  const P = S.p, g = Math.atan2(v.hy, v.hx), k = 1 - v.t / 0.2;
  c.save(); c.translate(P.x, P.y - 16);
  c.strokeStyle = 'rgba(255,255,255,' + (0.7 * (1 - k)) + ')'; c.lineWidth = 5; c.lineCap = 'round';
  c.beginPath(); c.arc(0, 0, v.tam * 0.8, g - 1.1 + k * 0.4, g + 1.1 * k); c.stroke();
  c.restore();
}
function veCau(c) {
  const k = R.cau; if (!k) return;
  const P = S.p, t = VE.t, nhap = k.can ? Math.sin(t * 30) * 2 : Math.sin(t * 3);
  c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 1;
  c.beginPath(); c.moveTo(P.x + P.hx * 14, P.y - 34); c.quadraticCurveTo((P.x + k.x) / 2, Math.min(P.y, k.y) - 30, k.x, k.y + nhap); c.stroke();
  c.fillStyle = '#e0302a'; tron(c, k.x, k.y + nhap, 3.5); c.fillStyle = '#fff'; tron(c, k.x, k.y - 2 + nhap, 2);
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(k.x, k.y + 3, 8 + Math.sin(t * 4) * 2, 3, 0, 0, TAU); c.stroke();
  if (k.can) { c.fillStyle = '#ffe03a'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center'; c.fillText('❗', P.x, P.y - 52 + Math.sin(t * 20) * 2); }
}
function veBom(c) {
  for (const b of R.bom) {
    c.fillStyle = '#8a2a1a'; hcnTron(c, b.x - 5, b.y - 14, 10, 14, 2); c.fill();
    if (Math.floor(VE.t * 12) % 2) { c.fillStyle = '#ffe03a'; tron(c, b.x, b.y - 18, 3); }
    c.strokeStyle = 'rgba(255,60,40,.6)'; c.lineWidth = 2; c.beginPath(); c.ellipse(b.x, b.y, VAT.thuocNo.no, VAT.thuocNo.no * 0.6, 0, 0, TAU); c.stroke();
  }
}

// ---------- Khung hình chính ----------
function veTheGioi(c, dt) {
  VE.t += dt;
  const O = CB.O, P = S.p;
  // camera bám theo người chơi
  VE.camX += (P.x - VE.camX) * Math.min(1, dt * 8);
  VE.camY += (P.y - 14 - VE.camY) * Math.min(1, dt * 8);
  let rx = 0, ry = 0;
  if (R.rung > 0 && CB.RUNG_MAN_HINH) { rx = (Math.random() - 0.5) * R.rung * 10; ry = (Math.random() - 0.5) * R.rung * 10; }
  const Z = VE.Z, d = VE.dpr;
  c.setTransform(d, 0, 0, d, 0, 0);
  // Biển
  if (VE.dep && typeof veBien === 'function') veBien(c);
  else { c.fillStyle = S.dao === 3 ? '#2a5a7a' : '#2f86c8'; c.fillRect(0, 0, VE.W, VE.H); }
  // Toạ độ thế giới
  const ox = VE.W / 2 - VE.camX * Z + rx, oy = VE.H * VE.fy - VE.camY * Z + ry;
  c.setTransform(Z * d, 0, 0, Z * d, ox * d, oy * d);
  VE.ox = ox; VE.oy = oy;
  veNenDat(c);
  if (VE.dep && typeof veSongBo === 'function') veSongBo(c);
  // vùng nhìn thấy
  const x0 = VE.camX - VE.W / 2 / Z - 64, x1 = VE.camX + VE.W / 2 / Z + 64;
  const y0 = VE.camY - VE.H * VE.fy / Z - 40, y1 = VE.camY + VE.H * (1 - VE.fy) / Z + 110;
  // Công trình nằm sát đất
  for (const ct of S.ct[S.dao]) if (ct.t === 'luongDat' || ct.t === 'bayThu') veCongTrinh(c, ct);
  if (R.w.san && typeof veSanTrum === 'function') veSanTrum(c);
  veCanh(c);
  // Gom các thứ cần sắp xếp theo chiều sâu (y)
  const ds = [];
  const w = R.w, tx0 = Math.max(0, Math.floor(x0 / O)), tx1 = Math.min(w.N - 1, Math.floor(x1 / O));
  const ty0 = Math.max(0, Math.floor(y0 / O)), ty1 = Math.min(w.N - 1, Math.floor(y1 / O));
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const id = w.nutO[ty * w.N + tx]; if (id < 0) continue;
    const n = w.nut[id], song = nutSong(n), dn = NUT[n.t];
    let tt = 'song';
    if (!song) { if (dn.goc) tt = 'goc'; else if (NUT_CAY[n.t]) tt = 'coc'; else continue; }
    ds.push({ y: n.y, k: 0, n, tt });
  }
  for (const ct of S.ct[S.dao]) if (ct.t !== 'luongDat' && ct.t !== 'bayThu') {
    const y = (ct.ty + 0.5) * O + 10; if (y > y0 && y < y1) ds.push({ y, k: 1, ct });
  }
  for (const q of R.quai) if (q.x > x0 && q.x < x1 && q.y > y0 && q.y < y1) ds.push({ y: q.y, k: 2, q });
  ds.push({ y: P.y, k: 3 });
  ds.sort((a, b) => a.y - b.y);
  for (const o of ds) {
    if (o.k === 0) {
      const a = layAnh(o.n.t, o.tt), lac = R.lac[o.n.id] || 0;
      const lat = (o.n.id * 2654435761 >>> 0) % 2 ? 1 : -1;
      const gio = VE.dep && NUT_CAY[o.n.t] && o.tt === 'song' ? Math.sin(VE.t * 1.3 + o.n.x * 0.05) * 0.025 : 0;
      // Cây che mất bé An thì làm mờ đi
      const che = NUT_CAY[o.n.t] && o.tt === 'song' && o.n.y > P.y && o.n.y - P.y < 80 && Math.abs(o.n.x - P.x) < 30;
      if (che) c.globalAlpha = 0.5;
      if (lac || gio) {
        c.save(); c.translate(o.n.x, o.n.y); c.rotate(Math.sin(lac * 60) * lac * 0.5 + gio); c.scale(lat, 1);
        c.drawImage(a.cv, -a.ox, -a.oy, a.w, a.h); c.restore();
      } else if (lat < 0) { c.save(); c.translate(o.n.x, o.n.y); c.scale(-1, 1); c.drawImage(a.cv, -a.ox, -a.oy, a.w, a.h); c.restore(); }
      else c.drawImage(a.cv, o.n.x - a.ox, o.n.y - a.oy, a.w, a.h);
      c.globalAlpha = 1;
      if (o.tt === 'song' && R.nutMau[o.n.id] !== undefined) {
        const dn = NUT[o.n.t], k = R.nutMau[o.n.id] / dn.mau;
        c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(o.n.x - 12, o.n.y + 4, 24, 3.5);
        c.fillStyle = '#ffd23a'; c.fillRect(o.n.x - 12, o.n.y + 4, 24 * k, 3.5);
      }
    } else if (o.k === 1) veCongTrinh(c, o.ct);
    else if (o.k === 2) veQuai(c, o.q);
    else veNguoi(c);
  }
  veBom(c); veDan(c); veVung(c); veCau(c);
  if (VE.dep && typeof veHatTheGioi === 'function') veHatTheGioi(c, dt);
  // Chữ bay
  c.textAlign = 'center';
  for (const ch of R.chu) {
    c.globalAlpha = Math.min(1, ch.t * 2);
    c.font = 'bold 13px system-ui, sans-serif';
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(ch.s, ch.x, ch.y); c.fillStyle = ch.mau; c.fillText(ch.s, ch.x, ch.y);
  }
  c.globalAlpha = 1;
  // Màn hình (ánh sáng, thời tiết, mũi tên, bản đồ nhỏ)
  c.setTransform(d, 0, 0, d, 0, 0);
  if (VE.dep && typeof veAnhSang === 'function') veAnhSang(c);
  else { const k = doToi(); if (k > 0) { c.fillStyle = 'rgba(10,16,48,' + (k * 0.8) + ')'; c.fillRect(0, 0, VE.W, VE.H); } }
  if (VE.dep && typeof veThoiTiet === 'function') veThoiTiet(c, dt);
  veMuiTen(c);
  if (VE.hienBanDo) veBanDoNho(c);
}

// Mũi tên vàng chỉ tới mục tiêu nhiệm vụ khi nó ở ngoài màn hình
function veMuiTen(c) {
  const m = mucTieuChiDuong(); if (!m) return;
  const sx = VE.ox + m.x * VE.Z, sy = VE.oy + m.y * VE.Z, pad = 46;
  if (sx > pad && sx < VE.W - pad && sy > pad && sy < VE.H - pad) {
    c.fillStyle = '#ffd23a'; c.font = 'bold 22px sans-serif'; c.textAlign = 'center';
    c.fillText('⬇', sx, sy - 30 + Math.sin(VE.t * 5) * 4); return;
  }
  const cx = VE.W / 2, cy = VE.H * VE.fy, g = Math.atan2(sy - cy, sx - cx);
  const r = Math.min(VE.W, VE.H) * 0.5 - pad;
  const x = kep(cx + Math.cos(g) * r * 1.6, pad, VE.W - pad), y = kep(cy + Math.sin(g) * r * 1.6, pad + 30, VE.H - pad - 60);
  c.save(); c.translate(x, y); c.rotate(g);
  c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.moveTo(18, 2); c.lineTo(-10, -12); c.lineTo(-4, 2); c.lineTo(-10, 16); c.fill();
  c.fillStyle = '#ffd23a'; c.beginPath(); c.moveTo(18, 0); c.lineTo(-10, -14); c.lineTo(-4, 0); c.lineTo(-10, 14); c.fill();
  c.restore();
}

// Bản đồ nhỏ góc dưới phải (vẽ sẵn mỗi đảo một lần)
function layBanDo(i) {
  if (VE.banDoNho[i]) return VE.banDoNho[i];
  const w = layDao(i), cv = document.createElement('canvas');
  cv.width = cv.height = w.N * 2;
  const c = cv.getContext('2d');
  for (let y = 0; y < w.N; y++) for (let x = 0; x < w.N; x++) {
    const t = w.o[y * w.N + x];
    c.fillStyle = t === T.SAU ? 'rgba(30,90,160,.55)' : mauO(t, i, 0);
    c.fillRect(x * 2, y * 2, 2, 2);
  }
  return (VE.banDoNho[i] = cv);
}
function veBanDoNho(c) {
  const cv = layBanDo(S.dao), to = VE.banDoTo;
  const sz = to ? Math.min(VE.W, VE.H) * 0.8 : Math.min(130, Math.max(84, Math.min(VE.W, VE.H) * (VE.camUng ? 0.22 : 0.24)));
  const x = to ? (VE.W - sz) / 2 : VE.W - sz - 10, y = to ? (VE.H - sz) / 2 : (VE.camUng ? (VE.H < 500 ? 58 : 66) : VE.H - sz - 10);
  VE.banDoKhung = { x, y, w: sz, h: sz };
  c.save();
  c.globalAlpha = 0.92;
  c.fillStyle = 'rgba(10,30,50,.65)'; hcnTron(c, x - 4, y - 4, sz + 8, sz + 8, 10); c.fill();
  c.drawImage(cv, x, y, sz, sz);
  const k = sz / (R.w.N * CB.O);
  for (const ct of S.ct[S.dao]) { c.fillStyle = '#ffb03a'; c.fillRect(x + (ct.tx + 0.5) * CB.O * k - 1.5, y + (ct.ty + 0.5) * CB.O * k - 1.5, 3, 3); }
  if (R.w.san && R.trum) { c.font = (to ? 20 : 12) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('💀', x + (R.w.san.tx + 0.5) * CB.O * k, y + (R.w.san.ty + 1) * CB.O * k); }
  const d = R.w.diemDo; c.font = (to ? 18 : 11) + 'px sans-serif'; c.textAlign = 'center'; c.fillText('⛵', x + (d.tx + 0.5) * CB.O * k, y + (d.ty + 2) * CB.O * k);
  c.fillStyle = '#fff'; tron(c, x + S.p.x * k, y + S.p.y * k, to ? 5 : 3.2);
  c.fillStyle = '#e8473c'; tron(c, x + S.p.x * k, y + S.p.y * k, to ? 3.4 : 2);
  c.restore();
}
