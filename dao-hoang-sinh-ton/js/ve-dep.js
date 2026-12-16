// =====================================================================
//  ĐỒ HOẠ ĐẸP (lượt nâng cấp): địa hình bo tròn tự nhiên + chi tiết,
//  biển nhiều lớp thị sai, bọt sóng vỗ bờ, bóng mây trôi, ánh sáng động
//  (đuốc, lửa trại, nấm phát sáng, dung nham), hạt bay theo vùng,
//  mưa/tuyết/tro, hiệu ứng trúng đòn, màn hình tiêu đề thị sai.
//  Tắt trong Menu → "Đồ hoạ: Nhẹ" nếu máy yếu.
// =====================================================================

const DEP = {
  hat: [], toiCv: null, toiC: null, bo: [], boDao: -1, may: [], doHong: 0,
  TL_TOI: 0.5,            // độ phân giải lớp bóng tối (0,5 = một nửa màn hình cho nhẹ)
  HAT_TOI_DA: 260,        // số hạt bay tối đa
};
// Độ đậm màn đêm theo đảo (núi lửa có dung nham nên đỡ tối)
const DO_TOI_DAO = [0.82, 0.86, 0.86, 0.72];

function coGianDep() {
  if (typeof document === 'undefined') return;
  if (!DEP.toiCv) { DEP.toiCv = document.createElement('canvas'); DEP.toiC = DEP.toiCv.getContext('2d'); }
  DEP.toiCv.width = Math.max(1, Math.round(VE.W * DEP.TL_TOI)); DEP.toiCv.height = Math.max(1, Math.round(VE.H * DEP.TL_TOI));
  DEP.vien = null;
}

// ---------- 1. Địa hình: vẽ chồng các lớp bo tròn ----------
const THU_TU_LOP = [T.NONG, T.CAT, T.BUN, T.TRO, T.DA, T.CO, T.RUNG, T.TRANG, T.HO, T.NHAM];
function veODep() { /* mọi thứ vẽ trong veVienKhoi để các ô hoà vào nhau */ }
function veVienKhoi(c, cx, cy, mua) {
  const O = CB.O, w = R.w, x0 = cx * KHOI, y0 = cy * KHOI, d = S.dao;
  c.clearRect(-2, -2, KHOI * O + 4, KHOI * O + 4);
  // Vẽ một lớp: mỗi ô là hình vuông bo góc, chồm ra ngoài m px để các ô hoà vào nhau
  const veLop = (laLop, mau, m, bo, dy) => {
    c.fillStyle = mau; c.beginPath();
    let co = false;
    for (let j = -1; j <= KHOI; j++) for (let i = -1; i <= KHOI; i++) {
      if (!laLop(oTai(w, x0 + i, y0 + j))) continue;
      co = true;
      const x = i * O, y = j * O + (dy || 0);
      c.moveTo(x - m + bo, y - m);
      c.arcTo(x + O + m, y - m, x + O + m, y + O + m, bo);
      c.arcTo(x + O + m, y + O + m, x - m, y + O + m, bo);
      c.arcTo(x - m, y + O + m, x - m, y - m, bo);
      c.arcTo(x - m, y - m, x + O + m, y - m, bo);
      c.closePath();
    }
    if (co) c.fill();
  };
  const laDat = t => t !== T.SAU && t !== T.NONG && t !== T.HO && t !== T.NHAM;
  // Bờ đất ướt + mép đất (2.5D) lộ ra ở phía dưới
  veLop(laDat, d === 3 ? '#3a3030' : '#b08a52', 8, 14, 5);
  veLop(laDat, d === 3 ? '#5a4c44' : '#d8b878', 9, 14, 0);
  // Hồ nước và dung nham: ghép các hình tròn lớn chồng lên nhau cho mép mềm mại
  const veTron = (L, mau, r) => {
    c.fillStyle = mau; c.beginPath(); let co = false;
    for (let j = -2; j <= KHOI + 1; j++) for (let i = -2; i <= KHOI + 1; i++) {
      if (oTai(w, x0 + i, y0 + j) !== L) continue;
      co = true; const x = (i + 0.5) * O, y = (j + 0.5) * O;
      c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU);
    }
    if (co) c.fill();
  };
  for (const L of THU_TU_LOP) {
    if (L === T.HO || L === T.NHAM) {
      veTron(L, L === T.HO ? (d === 3 ? '#9a8a70' : '#b09a62') : '#5a2a1a', O * 0.98);
      veTron(L, mauO(L, d, mua), O * 0.86);
    } else veLop(t => t === L, L === T.NONG ? 'rgba(120,225,225,0.55)' : mauO(L, d, mua), 6, 12, 0);
  }
  // Lòng hồ sâu hơn ở giữa
  const giuaHo = (tx, ty) => oTai(w, tx, ty) === T.HO && oTai(w, tx - 1, ty) === T.HO && oTai(w, tx + 1, ty) === T.HO && oTai(w, tx, ty - 1) === T.HO && oTai(w, tx, ty + 1) === T.HO;
  c.fillStyle = d === 3 ? '#24a39c' : '#2a86c6'; c.beginPath();
  for (let j = -2; j <= KHOI + 1; j++) for (let i = -2; i <= KHOI + 1; i++) if (giuaHo(x0 + i, y0 + j)) { const x = i * O, y = j * O; c.moveTo(x + O / 2 + 30, y + O / 2); c.arc(x + O / 2, y + O / 2, 30, 0, TAU); }
  c.fill();
  // Chi tiết từng ô
  for (let j = 0; j < KHOI; j++) for (let i = 0; i < KHOI; i++) {
    const tx = x0 + i, ty = y0 + j, t = oTai(w, tx, ty), x = i * O, y = j * O;
    const h1 = bam(tx, ty, 1), h2 = bam(tx, ty, 2), h3 = bam(tx, ty, 3);
    // vệt màu loang nhẹ
    if (t !== T.SAU && t !== T.NONG) {
      c.fillStyle = h1 < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.03)';
      eli(c, x + h2 * O, y + h3 * O, 14 + h1 * 12, 9 + h2 * 7);
    }
    switch (t) {
      case T.CAT:
        c.fillStyle = 'rgba(170,130,70,0.35)';
        for (let k = 0; k < 4; k++) tron(c, x + bam(tx, ty, 10 + k) * O, y + bam(tx, ty, 20 + k) * O, 0.9);
        if (h1 < 0.12 && d < 3) { c.fillStyle = '#fff3e6'; eli(c, x + h2 * O, y + h3 * O, 2.4, 1.6); }
        if (h1 > 0.7) { c.strokeStyle = 'rgba(200,160,100,0.35)'; c.lineWidth = 1; c.beginPath(); c.arc(x + 16, y + 30, 14, Math.PI * 1.2, Math.PI * 1.8); c.stroke(); }
        break;
      case T.CO: case T.RUNG: {
        const dong = mua === 3 && d < 3;
        c.strokeStyle = t === T.RUNG ? 'rgba(20,70,20,0.35)' : 'rgba(40,110,30,0.35)'; c.lineWidth = 1;
        for (let k = 0; k < 5; k++) {
          const gx = x + bam(tx, ty, 30 + k) * O, gy = y + bam(tx, ty, 40 + k) * O;
          c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - 1.5, gy - 4); c.moveTo(gx + 1.5, gy); c.lineTo(gx + 2.5, gy - 3.5); c.stroke();
        }
        if (t === T.CO && h1 < 0.18 && !dong) {
          const hoa = mua === 2 ? '#f0a030' : ['#ffffff', '#ffe066', '#ff8fb1', '#b39dff'][Math.floor(h2 * 4)];
          for (let k = 0; k < 3; k++) { const fx = x + bam(tx, ty, 50 + k) * O, fy = y + bam(tx, ty, 60 + k) * O; c.fillStyle = hoa; tron(c, fx, fy, 1.8); c.fillStyle = '#ffcf3a'; tron(c, fx, fy, 0.7); }
        }
        if (t === T.RUNG && h1 > 0.6) { c.fillStyle = 'rgba(20,60,15,0.12)'; eli(c, x + h3 * O, y + h2 * O, 11, 6); }
        if (dong && h3 < 0.55) { c.fillStyle = 'rgba(245,250,255,0.75)'; eli(c, x + h1 * O, y + h2 * O, 8 + h3 * 8, 4 + h3 * 3); }
        break;
      }
      case T.BUN:
        if (h1 < 0.3) { c.fillStyle = 'rgba(70,90,60,0.55)'; eli(c, x + 8 + h2 * 16, y + 8 + h3 * 16, 7, 4); c.fillStyle = 'rgba(200,230,255,0.25)'; eli(c, x + 6 + h2 * 16, y + 7 + h3 * 16, 3, 1.2); }
        c.fillStyle = 'rgba(40,30,15,0.3)'; for (let k = 0; k < 3; k++) tron(c, x + bam(tx, ty, 70 + k) * O, y + bam(tx, ty, 80 + k) * O, 1.6);
        break;
      case T.DA: case T.TRO:
        c.strokeStyle = t === T.TRO ? 'rgba(30,20,20,0.35)' : 'rgba(60,55,50,0.35)'; c.lineWidth = 1;
        if (h1 < 0.22) { c.globalAlpha = 0.6; c.beginPath(); c.moveTo(x + h2 * O, y + 6 + h3 * 6); c.lineTo(x + h2 * O + (h3 - 0.5) * 14, y + 14 + h2 * 8); c.stroke(); c.globalAlpha = 1; }
        c.fillStyle = t === T.TRO ? 'rgba(160,150,140,0.25)' : 'rgba(255,255,255,0.18)';
        for (let k = 0; k < 3; k++) tron(c, x + bam(tx, ty, 90 + k) * O, y + bam(tx, ty, 95 + k) * O, 1.4);
        if (t === T.TRO && h3 < 0.08) { c.fillStyle = 'rgba(255,120,40,0.7)'; tron(c, x + h1 * O, y + h2 * O, 1.5); }
        break;
      case T.TRANG:
        c.fillStyle = 'rgba(120,90,50,0.3)'; for (let k = 0; k < 4; k++) tron(c, x + bam(tx, ty, 100 + k) * O, y + bam(tx, ty, 110 + k) * O, 1.3);
        break;
      case T.HO: {
        if (h1 < 0.18 && d < 3) { c.fillStyle = '#4f9a42'; c.beginPath(); c.arc(x + 16, y + 16, 5, 0.4, Math.PI * 2 - 0.1); c.lineTo(x + 16, y + 16); c.fill(); if (h2 < 0.4) { c.fillStyle = '#ff9ac0'; tron(c, x + 18, y + 14, 2); } }
        if (d === 3 && h1 < 0.3) { c.fillStyle = 'rgba(255,255,255,0.35)'; tron(c, x + h2 * O, y + h3 * O, 2.5); }
        break;
      }
      case T.NHAM:
        c.fillStyle = 'rgba(90,20,10,0.55)';
        for (let k = 0; k < 2; k++) { const px = x + bam(tx, ty, 120 + k) * O, py = y + bam(tx, ty, 130 + k) * O; c.beginPath(); c.moveTo(px - 7, py); c.lineTo(px - 2, py - 5); c.lineTo(px + 6, py - 3); c.lineTo(px + 7, py + 3); c.lineTo(px, py + 5); c.closePath(); c.fill(); }
        c.fillStyle = 'rgba(255,230,120,0.6)'; tron(c, x + h1 * O, y + h2 * O, 2);
        break;
    }
  }
}

// ---------- 2. Biển nhiều lớp thị sai ----------
function veBien(c) {
  const t = VE.t, W = VE.W, H = VE.H, Z = VE.Z, d = S.dao, toi = doToi();
  const tren = d === 3 ? '#2a4f6a' : '#2a8fd0', duoi = d === 3 ? '#1a3348' : '#1c63a8';
  c.fillStyle = gradDoc(c, 0, H, tren, duoi); c.fillRect(0, 0, W, H);
  // Lớp sâu (thị sai 0,8): mảng tối loang lổ trôi chậm
  const lop = (heSo, buoc, ve) => {
    const ox = (VE.camX * Z * heSo) % buoc, oy = (VE.camY * Z * heSo) % buoc;
    for (let y = -buoc; y < H + buoc; y += buoc) for (let x = -buoc; x < W + buoc; x += buoc) {
      const gx = Math.floor((x + VE.camX * Z * heSo) / buoc), gy = Math.floor((y + VE.camY * Z * heSo) / buoc);
      ve(x - ox, y - oy, bam(gx, gy, 7), bam(gx, gy, 8));
    }
  };
  c.fillStyle = 'rgba(10,40,90,0.22)';
  lop(0.8, 150, (x, y, a, b) => { eli(c, x + a * 120 + Math.sin(t * 0.3 + a * 6) * 10, y + b * 120, 50 + a * 40, 20 + b * 14); });
  // Lớp sóng lăn tăn (thị sai 1): khớp với mặt đất
  c.strokeStyle = 'rgba(255,255,255,' + (0.22 - toi * 0.12) + ')'; c.lineWidth = 1.6 * Z / 1.6;
  const b = 46 * Z;
  lop(1, b, (x, y, a, bb) => {
    const p = (t * 0.6 + a * 6) % 1, s = Math.sin(p * Math.PI);
    if (s < 0.15) return;
    c.globalAlpha = s;
    c.beginPath(); c.arc(x + a * b, y + bb * b, 7 * Z, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
  });
  c.globalAlpha = 1;
  // Lấp lánh nắng
  if (toi < 0.3) {
    c.fillStyle = 'rgba(255,255,230,0.8)';
    lop(1, 90, (x, y, a, bb) => { const s = Math.sin(t * 3 + a * 20); if (s > 0.93) tron(c, x + a * 90, y + bb * 90, 1.6 * (s - 0.9) * 10); });
  }
}

// Bọt sóng vỗ bờ: tính sẵn các cạnh bờ của mỗi đảo
function tinhBo() {
  if (DEP.boDao === S.dao) return;
  DEP.boDao = S.dao; DEP.bo = [];
  const w = R.w, O = CB.O;
  for (let y = 1; y < w.N - 1; y++) for (let x = 1; x < w.N - 1; x++) {
    const t = w.o[y * w.N + x];
    if (t !== T.SAU && t !== T.NONG) continue;
    for (const [dx, dy, h] of [[0, -1, 0], [0, 1, 1], [-1, 0, 2], [1, 0, 3]]) {
      const n = w.o[(y + dy) * w.N + x + dx];
      if (n !== T.SAU && n !== T.NONG && n !== T.HO && n !== T.NHAM) DEP.bo.push({ x: (x + 0.5) * O, y: (y + 0.5) * O, h, k: bam(x, y, h) });
    }
  }
}
function veSongBo(c) {
  tinhBo();
  const t = VE.t, O = CB.O, x0 = VE.camX - VE.W / 2 / VE.Z - O, x1 = VE.camX + VE.W / 2 / VE.Z + O;
  const y0 = VE.camY - VE.H * VE.fy / VE.Z - O, y1 = VE.camY + VE.H * (1 - VE.fy) / VE.Z + O;
  c.lineCap = 'round';
  for (const b of DEP.bo) {
    if (b.x < x0 || b.x > x1 || b.y < y0 || b.y > y1) continue;
    const p = (t * 0.45 + b.k) % 1, lui = Math.sin(p * Math.PI) * 7;
    c.strokeStyle = 'rgba(255,255,255,' + (0.55 - p * 0.45) + ')'; c.lineWidth = 2.2 - p * 1.2;
    c.beginPath();
    const h = O / 2;
    if (b.h === 0) { c.moveTo(b.x - h, b.y - h + 3 + lui); c.quadraticCurveTo(b.x, b.y - h + 6 + lui, b.x + h, b.y - h + 3 + lui); }
    else if (b.h === 1) { c.moveTo(b.x - h, b.y + h - 3 - lui); c.quadraticCurveTo(b.x, b.y + h - 6 - lui, b.x + h, b.y + h - 3 - lui); }
    else if (b.h === 2) { c.moveTo(b.x - h + 3 + lui, b.y - h); c.quadraticCurveTo(b.x - h + 6 + lui, b.y, b.x - h + 3 + lui, b.y + h); }
    else { c.moveTo(b.x + h - 3 - lui, b.y - h); c.quadraticCurveTo(b.x + h - 6 - lui, b.y, b.x + h - 3 - lui, b.y + h); }
    c.stroke();
  }
  // Dung nham cuộn sóng và hồ nước lấp lánh
  const w = R.w, tx0 = Math.max(0, Math.floor(x0 / O)), tx1 = Math.min(w.N - 1, Math.floor(x1 / O));
  const ty0 = Math.max(0, Math.floor(y0 / O)), ty1 = Math.min(w.N - 1, Math.floor(y1 / O));
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const k = w.o[ty * w.N + tx];
    if (k === T.NHAM) {
      const s = Math.sin(t * 2 + tx * 0.9 + ty * 1.3);
      c.fillStyle = 'rgba(255,' + (150 + s * 60 | 0) + ',40,' + (0.25 + s * 0.15) + ')';
      eli(c, (tx + 0.5) * O + Math.sin(t + ty) * 4, (ty + 0.5) * O, 9, 5);
    } else if (k === T.HO) {
      const s = Math.sin(t * 2.5 + bam(tx, ty, 5) * 9);
      if (s > 0.6) { c.strokeStyle = 'rgba(255,255,255,' + ((s - 0.6) * 1.2) + ')'; c.lineWidth = 1; c.beginPath(); c.moveTo((tx + 0.3) * O, (ty + 0.5) * O); c.lineTo((tx + 0.6) * O, (ty + 0.5) * O); c.stroke(); }
    }
  }
}

// ---------- 3. Sân trùm: cột đá, đuốc, hoa văn ----------
function veSanTrum(c) {
  const s = R.w.san, O = CB.O, cx = (s.tx + 0.5) * O, cy = (s.ty + 0.5) * O, r = CB.BAN_KINH_SAN_TRUM * O, t = VE.t;
  c.strokeStyle = 'rgba(80,50,30,0.35)'; c.lineWidth = 3; c.setLineDash([10, 8]);
  c.beginPath(); c.ellipse(cx, cy, r - 8, r - 8, 0, 0, TAU); c.stroke(); c.setLineDash([]);
  c.strokeStyle = 'rgba(80,50,30,0.25)'; c.beginPath(); c.ellipse(cx, cy, r * 0.45, r * 0.45, 0, 0, TAU); c.stroke();
  for (let k = 0; k < 8; k++) {
    const g = k / 8 * TAU + 0.2, x = cx + Math.cos(g) * (r + 6), y = cy + Math.sin(g) * (r + 6);
    c.fillStyle = 'rgba(0,0,0,.25)'; eli(c, x + 2, y + 2, 8, 3);
    c.fillStyle = S.dao === 3 ? '#3f3a3c' : '#8a8580'; hcnTron(c, x - 6, y - 22, 12, 22, 3); c.fill();
    c.fillStyle = 'rgba(255,255,255,.2)'; c.fillRect(x - 5, y - 20, 3, 17);
    if (k % 2 === 0) {
      c.fillStyle = '#ff9a2a'; eli(c, x, y - 27 + Math.sin(t * 12 + k) * 1, 4, 6);
      c.fillStyle = '#ffe680'; eli(c, x, y - 26, 2, 3.5);
    }
  }
}

// ---------- 4. Hạt bay ----------
function themHat(h) { if (DEP.hat.length < DEP.HAT_TOI_DA) DEP.hat.push(h); }
function bungHat(x, y, n, mau, toc, kieu) {
  for (let k = 0; k < n; k++) {
    const g = Math.random() * TAU, v = toc * (0.4 + Math.random() * 0.8);
    themHat({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v - toc * 0.3, g: kieu === 'khoi' ? -20 : 260, song: 0.5 + Math.random() * 0.4, max: 0.9, r: 1.5 + Math.random() * 2, mau, kieu: kieu || 'manh' });
  }
}
function hieuUngSuKien(e, d) {
  if (!VE.dep || typeof S === 'undefined' || !S) return;
  switch (e) {
    case 'khai': {
      const loai = d.t, cong = NUT[loai].cong;
      const mau = cong === 'cuoc' ? (loai === 'moVang' ? '#ffd23a' : loai === 'moLuuHuynh' ? '#f5e03a' : loai === 'moVoChai' ? '#b48cff' : '#b8b2a8') : cong === 'riu' ? '#c79a62' : '#7cc95a';
      bungHat(d.x, d.y - 14, 6, mau, 90, cong === 'riu' || !cong ? 'la' : 'manh');
      break;
    }
    case 'xongNut': bungHat(d.x, d.y - 16, 10, NUT_CAY[d.t] ? '#5fae3a' : '#d9cfb0', 120, 'la'); bungHat(d.x, d.y - 6, 5, 'rgba(200,190,170,0.6)', 40, 'khoi'); break;
    case 'trung': bungHat(d.x, d.y - d.r - d.z, 7, '#fff2a0', 150, 'tia'); break;
    case 'chetQuai': bungHat(d.x, d.y - d.r, 14, 'rgba(240,240,240,0.8)', 70, 'khoi'); bungHat(d.x, d.y - d.r, 10, '#ffd23a', 140, 'sao'); break;
    case 'biDanh': DEP.doHong = 0.5; bungHat(S.p.x, S.p.y - 20, 6, '#ff6a5a', 120, 'tia'); break;
    case 'canhNo': {
      const lua = R.trum && R.trum.loai === 'rongDungNham';
      bungHat(d.x, d.y, 16, lua ? '#ff8a2a' : 'rgba(210,190,150,0.8)', 160, lua ? 'tia' : 'khoi');
      break;
    }
    case 'no': bungHat(d.x, d.y, 26, '#ffb03a', 260, 'tia'); bungHat(d.x, d.y, 16, 'rgba(90,80,70,0.7)', 90, 'khoi'); break;
    case 'uong': bungHat(S.p.x + S.p.hx * 26, S.p.y + S.p.hy * 26, 8, '#9fe0ff', 70, 'giot'); break;
    case 'caCan': if (R.cau) bungHat(R.cau.x, R.cau.y, 8, '#e0f6ff', 80, 'giot'); break;
    case 'dung': bungHat((d.tx + 0.5) * CB.O, (d.ty + 0.8) * CB.O, 12, 'rgba(200,180,140,0.7)', 70, 'khoi'); break;
    case 'trumThuc': R.rung = 1; break;
  }
}
// Hạt môi trường theo từng đảo
function sinhHatMoiTruong(dt) {
  const d = S.dao, dem = doToi() > 0.4, W = VE.W / VE.Z, H = VE.H / VE.Z;
  const x = VE.camX + (Math.random() - 0.5) * W * 1.1, y = VE.camY + (Math.random() - 0.5) * H * 1.1;
  const t = oCua(x, y);
  if (dem) {
    if (d < 3 && Math.random() < dt * (d === 1 ? 6 : 3.5) && t !== T.SAU) themHat({ x, y, vx: 0, vy: 0, g: 0, song: 4, max: 4, r: 1.6, mau: d === 2 ? '#9fffe0' : '#e8ff7a', kieu: 'dom', p: Math.random() * 9 });
  } else {
    if (d === 0 && Math.random() < dt * 0.8 && (t === T.CO || t === T.RUNG)) themHat({ x, y, vx: 20, vy: 0, g: 0, song: 6, max: 6, r: 3, mau: ['#ffd23a', '#ff9ac0', '#ffffff', '#8fd0ff'][Math.floor(Math.random() * 4)], kieu: 'buom', p: Math.random() * 9 });
    if (d === 1 && Math.random() < dt * 2.5 && t !== T.SAU) themHat({ x, y: y - 80, vx: 14, vy: 18, g: 0, song: 5, max: 5, r: 3, mau: muaSo() === 2 ? '#d79b2a' : '#4f9d3c', kieu: 'roiLa', p: Math.random() * 9 });
  }
  if (d === 2 && Math.random() < dt * 5 && (t === T.BUN || t === T.NONG)) themHat({ x, y, vx: 0, vy: -6, g: 0, song: 1.2, max: 1.2, r: 1.5 + Math.random() * 2.5, mau: 'rgba(200,240,220,0.7)', kieu: 'bot' });
  if (d === 2 && Math.random() < dt * 1.2) themHat({ x, y, vx: 6, vy: 0, g: 0, song: 6, max: 6, r: 30 + Math.random() * 30, mau: 'rgba(220,240,230,0.07)', kieu: 'suong' });
  if (d === 3) {
    if (Math.random() < dt * 8) themHat({ x, y: y - H * 0.6, vx: 10, vy: 22, g: 0, song: 5, max: 5, r: 1.4, mau: 'rgba(150,140,135,0.8)', kieu: 'tro', p: Math.random() * 9 });
    if (Math.random() < dt * 5) themHat({ x, y, vx: 0, vy: -30, g: 0, song: 2, max: 2, r: 1.4, mau: '#ffb03a', kieu: 'than', p: Math.random() * 9 });
  }
  // Khói & tàn lửa ở lửa trại, lò nung
  for (const ct of S.ct[S.dao]) {
    if ((ct.t === 'luaTrai' || ct.t === 'loNung') && Math.random() < dt * 3) {
      const cx = (ct.tx + 0.5) * CB.O, cy = (ct.ty + 0.5) * CB.O + (ct.t === 'loNung' ? -34 : -6);
      if (Math.abs(cx - VE.camX) < W && Math.abs(cy - VE.camY) < H) {
        themHat({ x: cx + (Math.random() - 0.5) * 6, y: cy - 10, vx: (Math.random() - 0.5) * 10, vy: -40, g: 0, song: 1.1, max: 1.1, r: 1.3, mau: '#ffcf5a', kieu: 'than', p: Math.random() * 9 });
        if (Math.random() < 0.5) themHat({ x: cx, y: cy - 14, vx: 6, vy: -22, g: 0, song: 2.2, max: 2.2, r: 4, mau: 'rgba(120,120,120,0.35)', kieu: 'khoi' });
      }
    }
  }
}
function veHatTheGioi(c, dt) {
  sinhHatMoiTruong(dt);
  const t = VE.t;
  for (const h of DEP.hat) {
    h.song -= dt;
    if (h.kieu === 'dom') { h.x += Math.sin(t * 1.3 + h.p) * 12 * dt; h.y += Math.cos(t * 1.1 + h.p) * 10 * dt; }
    else if (h.kieu === 'buom') { h.x += (Math.sin(t * 0.7 + h.p) * 30) * dt; h.y += Math.cos(t * 1.9 + h.p) * 24 * dt; }
    else if (h.kieu === 'roiLa' || h.kieu === 'tro') { h.x += (h.vx + Math.sin(t * 2 + h.p) * 15) * dt; h.y += h.vy * dt; }
    else { h.vy += h.g * dt; h.x += h.vx * dt; h.y += h.vy * dt; if (h.kieu === 'manh' || h.kieu === 'la' || h.kieu === 'tia' || h.kieu === 'sao') { h.vx *= 0.96; } }
  }
  DEP.hat = DEP.hat.filter(h => h.song > 0);
  for (const h of DEP.hat) {
    const a = Math.max(0, Math.min(1, h.song / h.max * 1.5));
    switch (h.kieu) {
      case 'dom': {
        const s = 0.5 + Math.sin(t * 4 + h.p) * 0.5;
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = h.mau; c.globalAlpha = a * s * 0.35; tron(c, h.x, h.y, 5); c.globalAlpha = a * s; tron(c, h.x, h.y, h.r);
        c.globalCompositeOperation = 'source-over'; break;
      }
      case 'than': c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.fillStyle = h.mau; tron(c, h.x + Math.sin(t * 5 + h.p) * 2, h.y, h.r); c.globalCompositeOperation = 'source-over'; break;
      case 'buom': {
        const v = Math.abs(Math.sin(t * 14 + h.p)) * h.r;
        c.globalAlpha = a; c.fillStyle = h.mau; eli(c, h.x - v * 0.6, h.y, v, h.r * 0.8); eli(c, h.x + v * 0.6, h.y, v, h.r * 0.8);
        c.fillStyle = '#3a2a1a'; c.fillRect(h.x - 0.5, h.y - 2, 1, 4); break;
      }
      case 'roiLa': c.globalAlpha = a; c.fillStyle = h.mau; c.save(); c.translate(h.x, h.y); c.rotate(t * 2 + h.p); eli(c, 0, 0, h.r, h.r * 0.45); c.restore(); break;
      case 'khoi': case 'suong': c.globalAlpha = a * 0.8; c.fillStyle = h.mau; tron(c, h.x, h.y, h.r * (h.kieu === 'khoi' ? 1 + (1 - h.song / h.max) * 2 : 1)); break;
      case 'tia': c.globalCompositeOperation = 'lighter'; c.globalAlpha = a; c.strokeStyle = h.mau; c.lineWidth = 1.6; c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(h.x - h.vx * 0.04, h.y - h.vy * 0.04); c.stroke(); c.globalCompositeOperation = 'source-over'; break;
      case 'sao': c.globalAlpha = a; c.fillStyle = h.mau; c.save(); c.translate(h.x, h.y); c.rotate(t * 4); c.fillRect(-h.r, -0.6, h.r * 2, 1.2); c.fillRect(-0.6, -h.r, 1.2, h.r * 2); c.restore(); break;
      case 'giot': case 'bot': c.globalAlpha = a; c.strokeStyle = h.mau; c.fillStyle = h.mau; if (h.kieu === 'bot') { c.lineWidth = 1; c.beginPath(); c.arc(h.x, h.y, h.r, 0, TAU); c.stroke(); } else tron(c, h.x, h.y, h.r); break;
      default: c.globalAlpha = a; c.fillStyle = h.mau; c.fillRect(h.x - h.r / 2, h.y - h.r / 2, h.r, h.r);
    }
  }
  c.globalAlpha = 1;
}

// ---------- 5. Ánh sáng ----------
function nguonSang() {
  const ds = [], O = CB.O, P = S.p, t = VE.t;
  const chay = S.p.trangBi.den === 'duoc';
  ds.push({ x: P.x, y: P.y - 20, r: banKinhSang() * (chay ? 1 + Math.sin(t * 13) * 0.04 : 1), m: chay ? '255,170,80' : S.p.trangBi.den ? '120,255,235' : null });
  for (const ct of S.ct[S.dao]) {
    if (ct.t === 'luaTrai') ds.push({ x: (ct.tx + 0.5) * O, y: (ct.ty + 0.5) * O, r: 210 + Math.sin(t * 9 + ct.tx) * 10, m: '255,150,60' });
    else if (ct.t === 'loNung') ds.push({ x: (ct.tx + 0.5) * O, y: (ct.ty + 0.5) * O + 6, r: 120, m: '255,120,50' });
  }
  const w = R.w, x0 = VE.camX - VE.W / 2 / VE.Z - 80, x1 = VE.camX + VE.W / 2 / VE.Z + 80;
  const y0 = VE.camY - VE.H * VE.fy / VE.Z - 80, y1 = VE.camY + VE.H * (1 - VE.fy) / VE.Z + 80;
  const tx0 = Math.max(0, Math.floor(x0 / O)), tx1 = Math.min(w.N - 1, Math.floor(x1 / O)), ty0 = Math.max(0, Math.floor(y0 / O)), ty1 = Math.min(w.N - 1, Math.floor(y1 / O));
  let nham = 0;
  for (let ty = ty0; ty <= ty1; ty++) for (let tx = tx0; tx <= tx1; tx++) {
    const k = ty * w.N + tx;
    if (w.o[k] === T.NHAM && (tx + ty) % 2 === 0 && nham++ < 70) ds.push({ x: (tx + 0.5) * O, y: (ty + 0.5) * O, r: 70, m: '255,90,30', yeu: true });
    const id = w.nutO[k];
    if (id >= 0 && w.nut[id].t === 'namSangMo' && nutSong(w.nut[id])) ds.push({ x: w.nut[id].x, y: w.nut[id].y - 8, r: 75 + Math.sin(t * 2 + id) * 6, m: '70,240,220' });
  }
  if (R.w.san && R.trum) for (let k = 0; k < 8; k += 2) {
    const g = k / 8 * TAU + 0.2, rr = CB.BAN_KINH_SAN_TRUM * O + 6;
    ds.push({ x: (R.w.san.tx + 0.5) * O + Math.cos(g) * rr, y: (R.w.san.ty + 0.5) * O + Math.sin(g) * rr - 27, r: 90, m: '255,160,60' });
  }
  for (const b of R.dan) if (b.loai === 'lua') ds.push({ x: b.x, y: b.y, r: 60, m: '255,140,40' });
  for (const q of R.quai) if (q.loai === 'rongDungNham' && q.mau > 0) ds.push({ x: q.x, y: q.y - 30, r: 160, m: '255,110,40' });
  else if ((q.loai === 'doiLua' || q.loai === 'ranLua' || q.loai === 'kyDaLua') && q.mau > 0) ds.push({ x: q.x, y: q.y - 10, r: 45, m: '255,120,40', yeu: true });
  for (const h of DEP.hat) if (h.kieu === 'dom' && DEP.hat.length < 200) ds.push({ x: h.x, y: h.y, r: 18, m: null, yeu: true });
  return ds;
}
function veAnhSang(c) {
  const toi = doToi() * DO_TOI_DAO[S.dao], p = phanNgay(), W = VE.W, H = VE.H, Z = VE.Z;
  // Ám màu theo giờ: bình minh, hoàng hôn
  let am = null;
  if (p > 0.04 && p < 0.12) am = 'rgba(255,170,110,' + (0.18 * (1 - (p - 0.04) / 0.08)) + ')';
  else if (p > 0.55 && p < CB.BAT_DAU_DEM) am = 'rgba(255,120,60,' + (0.22 * Math.sin((p - 0.55) / (CB.BAT_DAU_DEM - 0.55) * Math.PI)) + ')';
  if (am) { c.fillStyle = am; c.fillRect(0, 0, W, H); }
  if (S.dao === 3) { c.fillStyle = 'rgba(255,80,30,0.07)'; c.fillRect(0, 0, W, H); }
  if (S.dao === 2) { c.fillStyle = 'rgba(80,140,90,0.06)'; c.fillRect(0, 0, W, H); }
  if (muaSo() === 3 && S.dao < 3) { c.fillStyle = 'rgba(180,210,255,0.07)'; c.fillRect(0, 0, W, H); }
  const ds = nguonSang();
  // Màn đêm có lỗ sáng
  if (toi > 0.02) {
    const k = DEP.TL_TOI, l = DEP.toiC, cw = DEP.toiCv.width, ch = DEP.toiCv.height;
    l.globalCompositeOperation = 'source-over';
    l.clearRect(0, 0, cw, ch);
    l.fillStyle = 'rgba(8,14,40,' + toi + ')'; l.fillRect(0, 0, cw, ch);
    l.globalCompositeOperation = 'destination-out';
    for (const s of ds) {
      const x = (VE.ox + s.x * Z) * k, y = (VE.oy + s.y * Z) * k, r = s.r * Z * k;
      if (x < -r || y < -r || x > cw + r || y > ch + r) continue;
      const g = l.createRadialGradient(x, y, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(0,0,0,' + (s.yeu ? 0.6 : 1) + ')'); g.addColorStop(0.55, 'rgba(0,0,0,' + (s.yeu ? 0.3 : 0.7) + ')'); g.addColorStop(1, 'rgba(0,0,0,0)');
      l.fillStyle = g; l.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.drawImage(DEP.toiCv, 0, 0, W, H);
  }
  // Quầng sáng màu (cộng màu)
  c.globalCompositeOperation = 'lighter';
  const manh = 0.12 + toi * 0.35;
  for (const s of ds) {
    if (!s.m) continue;
    const x = VE.ox + s.x * Z, y = VE.oy + s.y * Z, r = s.r * Z * (s.yeu ? 0.6 : 0.7);
    if (x < -r || y < -r || x > W + r || y > H + r) continue;
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + s.m + ',' + (manh * (s.yeu ? 0.7 : 1)) + ')'); g.addColorStop(1, 'rgba(' + s.m + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  c.globalCompositeOperation = 'source-over';
  // Viền tối mép màn hình + chớp đỏ khi bị đánh / máu thấp
  if (!DEP.vien || DEP.vien.w !== W || DEP.vien.h !== H) {
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.max(W, H) * 0.75);
    g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.35)');
    DEP.vien = { w: W, h: H, g };
  }
  c.fillStyle = DEP.vien.g; c.fillRect(0, 0, W, H);
  DEP.doHong = Math.max(0, DEP.doHong - 1 / 60);
  const yeu = S.p.mau < mauToiDa() * 0.3 ? 0.25 + Math.sin(VE.t * 5) * 0.12 : 0;
  const hong = Math.max(DEP.doHong, yeu);
  if (hong > 0.01) {
    const g = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
    g.addColorStop(0, 'rgba(255,0,0,0)'); g.addColorStop(1, 'rgba(220,20,20,' + hong * 0.8 + ')');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
  }
}

// ---------- 6. Bóng mây trôi (thị sai 1,2) & thời tiết ----------
function veThoiTiet(c, dt) {
  const W = VE.W, H = VE.H, Z = VE.Z, t = VE.t;
  if (!DEP.may.length) for (let k = 0; k < 5; k++) DEP.may.push({ x: Math.random() * 2000, y: Math.random() * 1400, r: 120 + Math.random() * 120 });
  if (doToi() < 0.5 && S.dao !== 3) {
    for (const m of DEP.may) {
      const x = ((m.x + t * 12 - VE.camX * Z * 1.2) % 2400 + 2400) % 2400 - 300, y = ((m.y + t * 4 - VE.camY * Z * 1.2) % 1800 + 1800) % 1800 - 300;
      const r = m.r * Z * 0.9;
      if (x < -r || x > W + r || y < -r || y > H + r) continue;
      const g = c.createRadialGradient(x, y, r * 0.1, x, y, r);
      g.addColorStop(0, 'rgba(10,30,50,0.10)'); g.addColorStop(0.6, 'rgba(10,30,50,0.06)'); g.addColorStop(1, 'rgba(10,30,50,0)');
      c.save(); c.translate(x, y); c.scale(1, 0.55); c.translate(-x, -y); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
    }
  }
  const mua = troiMua(), tuyet = muaSo() === 3 && S.dao < 3;
  if (mua) {
    c.fillStyle = 'rgba(30,50,80,0.18)'; c.fillRect(0, 0, W, H);
    c.strokeStyle = 'rgba(200,220,255,0.45)'; c.lineWidth = 1.2; c.beginPath();
    for (let k = 0; k < 90; k++) {
      const x = (bam(k, 1, 3) * W + t * 120 * (1 + bam(k, 2, 3))) % (W + 40) - 20, y = (bam(k, 3, 3) * H + t * 700 * (0.8 + bam(k, 4, 3) * 0.4)) % (H + 40) - 20;
      c.moveTo(x, y); c.lineTo(x - 4, y + 14);
    }
    c.stroke();
  } else if (tuyet) {
    c.fillStyle = 'rgba(255,255,255,0.85)';
    for (let k = 0; k < 70; k++) {
      const x = ((bam(k, 1, 5) * W + Math.sin(t + k) * 20 + t * 15) % W + W) % W, y = (bam(k, 2, 5) * H + t * 40 * (0.6 + bam(k, 3, 5))) % H;
      tron(c, x, y, 1 + bam(k, 4, 5) * 1.8);
    }
  }
}

// ---------- 7. Màn hình tiêu đề nhiều lớp thị sai ----------
function veCanhTieuDe(c, dt) {
  VE.t += dt;
  const W = VE.W, H = VE.H, t = VE.t, pan = Math.sin(t * 0.08) * 60;
  // Trời hoàng hôn
  c.fillStyle = gradDoc(c, 0, H * 0.62, '#4a6fd0', '#ffb47a'); c.fillRect(0, 0, W, H);
  const sx = W * 0.68 - pan * 0.05, sy = H * 0.5;
  let g = c.createRadialGradient(sx, sy, 10, sx, sy, Math.max(W, H) * 0.6); g.addColorStop(0, 'rgba(255,230,160,0.9)'); g.addColorStop(0.15, 'rgba(255,190,120,0.4)'); g.addColorStop(1, 'rgba(255,150,100,0)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  c.fillStyle = '#fff3c8'; tron(c, sx, sy, Math.min(W, H) * 0.07);
  // Mây xa (thị sai 0,1)
  c.fillStyle = 'rgba(255,220,200,0.55)';
  for (let k = 0; k < 6; k++) { const x = ((k * 260 + t * 8 - pan * 0.1) % (W + 300)) - 150, y = H * (0.12 + (k % 3) * 0.08); eli(c, x, y, 90, 16); eli(c, x + 50, y - 8, 60, 14); }
  // Đảo xa (thị sai 0,25)
  const ngang = H * 0.6;
  c.fillStyle = '#6a5a8a';
  for (const [k, w2, h2] of [[0.15, 160, 50], [0.45, 110, 34], [0.85, 200, 70]]) { const x = W * k - pan * 0.25; c.beginPath(); c.ellipse(x, ngang, w2, h2, 0, Math.PI, 0); c.fill(); }
  c.fillStyle = '#8a4a6a'; c.beginPath(); c.moveTo(W * 0.85 - pan * 0.25 - 30, ngang - 60); c.lineTo(W * 0.85 - pan * 0.25, ngang - 80); c.lineTo(W * 0.85 - pan * 0.25 + 30, ngang - 60); c.fill();
  // Biển (thị sai 0,5 → 0,9)
  c.fillStyle = gradDoc(c, ngang, H, '#3a7fc0', '#1a4f8a'); c.fillRect(0, ngang, W, H - ngang);
  c.fillStyle = 'rgba(255,220,150,0.35)';
  for (let k = 0; k < 14; k++) { const y = ngang + 6 + k * k * 1.8; eli(c, sx + Math.sin(t * 2 + k) * 8, y, 40 - k * 2 + Math.sin(t * 3 + k) * 6, 1.6); }
  for (const [lop, he] of [[0, 0.5], [1, 0.9]]) {
    c.strokeStyle = 'rgba(255,255,255,' + (0.18 + lop * 0.12) + ')'; c.lineWidth = 1.5 + lop;
    for (let k = 0; k < 18; k++) {
      const y = ngang + 20 + lop * 60 + (k % 6) * (12 + lop * 16), x = ((k * 173 + t * (20 + lop * 25) - pan * he) % (W + 100) + W + 100) % (W + 100) - 50;
      c.beginPath(); c.arc(x, y, 10 + lop * 6, Math.PI * 1.15, Math.PI * 1.85); c.stroke();
    }
  }
  // Bãi cát gần (thị sai 1,2)
  const bx = -pan * 1.2;
  c.fillStyle = '#e8c88a'; c.beginPath(); c.moveTo(bx - 100, H); c.quadraticCurveTo(bx + W * 0.25, H * 0.74, bx + W * 0.6, H * 0.86); c.quadraticCurveTo(bx + W * 0.9, H * 0.95, bx + W + 200, H * 0.9); c.lineTo(bx + W + 200, H); c.fill();
  c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(bx + W * 0.2, H * 0.79 + Math.sin(t * 1.5) * 3); c.quadraticCurveTo(bx + W * 0.4, H * 0.8 + Math.sin(t * 1.5) * 3, bx + W * 0.62, H * 0.865 + Math.sin(t * 1.5) * 3); c.stroke();
  // Cây dừa đung đưa
  const px = bx + W * 0.12, py = H * 0.97, lac = Math.sin(t * 1.2) * 6;
  c.strokeStyle = '#6b4424'; c.lineWidth = 14; c.lineCap = 'round';
  c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + 30, py - H * 0.25, px + 70 + lac, py - H * 0.45); c.stroke();
  c.strokeStyle = '#2f6a2a'; c.lineWidth = 10;
  for (const [dx, dy] of [[-110, -10], [110, 10], [-80, 50], [90, 60], [-40, -60], [50, -55], [0, 70]]) {
    c.beginPath(); c.moveTo(px + 70 + lac, py - H * 0.45); c.quadraticCurveTo(px + 70 + lac + dx * 0.5, py - H * 0.45 - 40, px + 70 + lac + dx + Math.sin(t * 1.5 + dx) * 5, py - H * 0.45 + dy); c.stroke();
  }
  c.fillStyle = '#5a3a1a'; tron(c, px + 64 + lac, py - H * 0.43, 9); tron(c, px + 78 + lac, py - H * 0.43, 9);
  // Bè gỗ và lửa trại trên bãi
  const fx = bx + W * 0.42, fy = H * 0.86;
  c.fillStyle = '#8a5a2c'; for (let k = 0; k < 5; k++) { hcnTron(c, bx + W * 0.66 + k * 16, H * 0.88, 14, 46, 6); c.fill(); }
  c.fillStyle = '#5b3a1e'; c.fillRect(fx - 18, fy - 4, 36, 6);
  for (let k = 0; k < 3; k++) { const h = 30 + Math.sin(t * 9 + k * 2) * 6; c.fillStyle = ['#ff8a1f', '#ffc23a', '#fff2a0'][k]; c.beginPath(); c.moveTo(fx - 12 + k * 3, fy - 2); c.quadraticCurveTo(fx, fy - h, fx + 12 - k * 3, fy - 2); c.fill(); }
  g = c.createRadialGradient(fx, fy - 10, 5, fx, fy - 10, 140); g.addColorStop(0, 'rgba(255,170,80,0.35)'); g.addColorStop(1, 'rgba(255,170,80,0)');
  c.globalCompositeOperation = 'lighter'; c.fillStyle = g; c.fillRect(fx - 140, fy - 150, 280, 280); c.globalCompositeOperation = 'source-over';
  // Hải âu
  c.strokeStyle = '#3a2a3a'; c.lineWidth = 2;
  for (let k = 0; k < 4; k++) { const x = ((t * (30 + k * 6) + k * 300) % (W + 200)) - 100, y = H * (0.2 + k * 0.05) + Math.sin(t + k) * 10, v = Math.sin(t * 6 + k) * 5; c.beginPath(); c.moveTo(x - 10, y - v); c.quadraticCurveTo(x - 4, y - 6, x, y); c.quadraticCurveTo(x + 4, y - 6, x + 10, y - v); c.stroke(); }
}
