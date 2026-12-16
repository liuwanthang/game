'use strict';
/* ==========================================================================
   ĐỒ HOẠ NÂNG CAO
   • Lớp tĩnh của phòng (tường sau, ô gạch chi tiết, đồ trang trí) vẽ sẵn vào canvas phụ
   • Ánh sáng: lớp tối có vùng sáng quanh hiệp sĩ, đuốc, đạn, tượng…
   • Hạt môi trường theo vùng (đom đóm, bụi sách, bọt nước, lá, tinh thể…)
   • Bóng đổ dưới nhân vật, tia lửa khi trúng đòn
   ========================================================================== */

// Độ tối của từng vùng (0 = sáng hẳn, 1 = tối đen)
const DO_TOI_VUNG = [0.34, 0.56, 0.68, 0.58, 0.34, 0.52, 0.3, 0.58];
const VUNG_NGOAI_TROI = [true, false, false, false, true, false, true, false];

/* ---------- Lớp tĩnh vẽ sẵn ---------- */
const lopTinh = { phong: null, k: 0, cv: null, ban: -1 };
let banLopTinh = 0;                       // tăng lên khi ô gạch thay đổi (phá đá) để vẽ lại
function lamMoiLopTinh() { banLopTinh++; }

function layLopTinh(p, V) {
  const k = Math.min(3, Math.max(1, Math.ceil(G.view.scale * DPR)));
  if (lopTinh.phong === p && lopTinh.k === k && lopTinh.ban === banLopTinh) return lopTinh.cv;
  const cvs = lopTinh.cv || document.createElement('canvas');
  cvs.width = p.W * 16 * k; cvs.height = p.H * 16 * k;
  const g = cvs.getContext('2d');
  g.setTransform(k, 0, 0, k, 0, 0);
  g.clearRect(0, 0, p.W * 16, p.H * 16);
  const cu = c; c = g;
  try { veTuongSau(p, V); veBoTuong(p, V); veOGachDep(p, V); veTrangTriTinh(p, V); }
  finally { c = cu; }
  Object.assign(lopTinh, { phong: p, k, cv: cvs, ban: banLopTinh });
  return cvs;
}

const laDac = (p, x, y) => x < 0 || y < 0 || x >= p.W || y >= p.H || p.t[y * p.W + x] === T_DAC;
const laTrong = (p, x, y) => x >= 0 && y >= 0 && x < p.W && y < p.H && (p.t[y * p.W + x] === T_RONG || p.t[y * p.W + x] === T_NUOC);
function gradDoc(y0, y1, m0, m1) { const g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, m0); g.addColorStop(1, m1); return g; }

// Tường phía sau theo chủ đề vùng
function veTuongSau(p, V) {
  const W = p.W * 16, H = p.H * 16, z = Math.min(p.z, 7);
  const r = (i, j) => bamO(i + p.id * 31, j + p.id * 17);
  if (z === 0) { // tường thành xa có vòm cửa
    c.fillStyle = 'rgba(20,24,44,0.55)'; c.fillRect(0, H * 0.45, W, H);
    for (let x = 0; x < W; x += 64) {
      c.fillStyle = 'rgba(10,12,28,0.55)'; c.beginPath(); c.moveTo(x + 14, H); c.lineTo(x + 14, H * 0.62); c.arc(x + 32, H * 0.62, 18, Math.PI, 0); c.lineTo(x + 50, H); c.fill();
      c.fillStyle = 'rgba(20,24,44,0.55)'; c.fillRect(x, H * 0.45 - 8, 14, 8); c.fillRect(x + 32, H * 0.45 - 8, 14, 8);
    }
    return;
  }
  if (z === 4) { // giàn hoa và dây leo
    c.strokeStyle = 'rgba(60,40,20,0.45)'; c.lineWidth = 2;
    for (let x = 8; x < W; x += 40) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke(); }
    for (let y = 20; y < H; y += 40) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    for (let i = 0; i < W / 14; i++) {
      const x = r(i, 1) * W, dai = 30 + r(i, 2) * 90;
      c.strokeStyle = 'rgba(40,110,50,0.55)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 0);
      for (let y = 0; y < dai; y += 6) c.lineTo(x + Math.sin(y * 0.15 + i) * 3, y);
      c.stroke();
      for (let y = 8; y < dai; y += 12) { c.fillStyle = 'rgba(70,150,70,0.6)'; c.beginPath(); c.ellipse(x + Math.sin(y * 0.15 + i) * 3 + 3, y, 3, 1.6, 0.5, 0, Math.PI * 2); c.fill(); }
      if (r(i, 3) > 0.6) { c.fillStyle = ['#ff8ac0', '#ffe07a', '#c8a0ff'][i % 3]; c.globalAlpha = 0.7; c.beginPath(); c.arc(x, dai, 3, 0, Math.PI * 2); c.fill(); c.globalAlpha = 1; }
    }
    return;
  }
  if (z === 6) { // cờ bay trên đỉnh tháp
    for (let x = 60; x < W; x += 150) {
      c.fillStyle = 'rgba(80,80,130,0.5)'; c.fillRect(x, 16, 3, 90);
      c.fillStyle = 'rgba(150,140,230,0.45)'; c.beginPath(); c.moveTo(x + 3, 20); c.quadraticCurveTo(x + 30, 30, x + 40, 26); c.lineTo(x + 34, 40); c.quadraticCurveTo(x + 20, 44, x + 3, 44); c.fill();
    }
    return;
  }
  // Các vùng trong nhà: tường kín
  const nen = { 1: ['#2c1c16', '#1a100c'], 2: ['#1a1822', '#0e0d14'], 3: ['#10303a', '#0a1c24'], 5: ['#30220e', '#1a1208'], 7: ['#2a1634', '#160a1e'] }[z];
  c.fillStyle = gradDoc(0, H, nen[0], nen[1]); c.fillRect(0, 0, W, H);
  if (z === 1) { // thư viện: kệ sách + cửa sổ vòm
    for (let x = 0, i = 0; x < W; x += 128, i++) {
      // cửa sổ
      const wx = x + 84, wy = 40;
      c.fillStyle = gradDoc(wy, wy + 70, '#2a3a7a', '#141a40'); c.beginPath(); c.moveTo(wx, wy + 70); c.lineTo(wx, wy + 16); c.arc(wx + 14, wy + 16, 14, Math.PI, 0); c.lineTo(wx + 28, wy + 70); c.fill();
      c.strokeStyle = '#5a3a24'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(wx + 14, wy + 2); c.lineTo(wx + 14, wy + 70); c.moveTo(wx, wy + 40); c.lineTo(wx + 28, wy + 40); c.stroke();
      c.fillStyle = 'rgba(255,250,210,0.05)'; c.beginPath(); c.moveTo(wx, wy + 20); c.lineTo(wx + 28, wy + 20); c.lineTo(wx + 70, H); c.lineTo(wx + 20, H); c.fill();
      // kệ sách
      c.fillStyle = '#3a2418'; c.fillRect(x + 6, 10, 70, H - 20);
      for (let ke = 0; ke < Math.floor((H - 30) / 30); ke++) {
        const ky = 18 + ke * 30;
        let bx = x + 10;
        while (bx < x + 70) {
          const bw = 3 + Math.floor(r(bx, ky) * 4), bh = 16 + r(ky, bx) * 9;
          c.fillStyle = ['#7a2a24', '#2a4a7a', '#3a6a3a', '#8a6a2a', '#5a2a6a', '#2a6a6a'][Math.floor(r(bx * 3, ky) * 6)];
          c.fillRect(bx, ky + 26 - bh, bw, bh);
          c.fillStyle = 'rgba(255,220,140,0.25)'; c.fillRect(bx, ky + 26 - bh + 3, bw, 1.2);
          bx += bw + 0.6;
        }
        c.fillStyle = '#5a3a24'; c.fillRect(x + 6, ky + 26, 70, 4);
      }
      c.fillStyle = '#4a2e1e'; c.fillRect(x + 6, 10, 4, H - 20); c.fillRect(x + 72, 10, 4, H - 20);
    }
  } else if (z === 2) { // hang: đá lởm chởm + cụm pha lê
    for (let i = 0; i < W * H / 900; i++) {
      c.fillStyle = `rgba(${60 + r(i, 1) * 30},${55 + r(i, 2) * 25},${70 + r(i, 3) * 30},0.25)`;
      c.beginPath(); c.ellipse(r(i, 4) * W, r(i, 5) * H, 8 + r(i, 6) * 20, 5 + r(i, 7) * 12, r(i, 8) * 3, 0, Math.PI * 2); c.fill();
    }
    for (let i = 0; i < W / 70; i++) {
      const x = r(i, 9) * W, y = H - 36 - r(i, 10) * 60;
      for (let j = 0; j < 4; j++) {
        const h = 10 + r(i, j) * 16, g = (j - 1.5) * 0.3;
        c.fillStyle = j % 2 ? 'rgba(176,140,255,0.55)' : 'rgba(210,180,255,0.55)';
        c.beginPath(); c.moveTo(x + j * 4, y); c.lineTo(x + j * 4 + Math.sin(g) * h - 3, y - h * Math.cos(g)); c.lineTo(x + j * 4 + 4, y); c.fill();
      }
    }
  } else if (z === 3) { // hồ ngầm: khối đá lớn ẩm + rêu rủ
    for (let y = 0; y < H; y += 24) for (let x = (y / 24) % 2 ? -20 : 0; x < W; x += 40) {
      c.fillStyle = `rgba(${20 + r(x, y) * 20},${60 + r(y, x) * 20},${70 + r(x, y) * 20},0.35)`;
      c.fillRect(x + 1, y + 1, 38, 22);
    }
    for (let i = 0; i < W / 18; i++) {
      const x = r(i, 11) * W, dai = 10 + r(i, 12) * 40;
      c.strokeStyle = 'rgba(80,170,140,0.45)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x, 16); c.lineTo(x + Math.sin(i) * 3, 16 + dai); c.stroke();
    }
  } else if (z === 5) { // tháp đồng hồ: bánh răng lớn + ống đồng
    for (let i = 0; i < W / 120; i++) {
      const x = 60 + i * 120 + r(i, 1) * 30, y = 40 + r(i, 2) * (H - 100), rr = 22 + r(i, 3) * 26;
      veBanhRangNen(x, y, rr, r(i, 4) * 3, 'rgba(120,90,40,0.35)');
      c.fillStyle = 'rgba(40,28,12,0.5)'; c.beginPath(); c.arc(x, y, rr * 0.3, 0, Math.PI * 2); c.fill();
    }
    for (let y = 60; y < H - 40; y += 110) {
      c.fillStyle = 'rgba(150,110,50,0.35)'; c.fillRect(0, y, W, 6);
      for (let x = 30; x < W; x += 90) { c.fillStyle = 'rgba(190,150,70,0.45)'; c.fillRect(x, y - 2, 8, 10); }
    }
  } else if (z === 7) { // điện: cột đá vân, cờ đỏ, cửa sổ vòm
    for (let x = 30; x < W; x += 120) {
      c.fillStyle = 'rgba(90,60,110,0.5)'; c.fillRect(x, 0, 20, H);
      c.fillStyle = 'rgba(255,224,138,0.4)'; c.fillRect(x - 2, 20, 24, 4); c.fillRect(x - 2, H - 40, 24, 4);
      const bx = x + 50;
      c.fillStyle = 'rgba(150,30,50,0.6)'; c.beginPath(); c.moveTo(bx, 24); c.lineTo(bx + 26, 24); c.lineTo(bx + 26, 100); c.lineTo(bx + 13, 90); c.lineTo(bx, 100); c.fill();
      c.fillStyle = 'rgba(255,224,138,0.7)'; c.beginPath(); c.arc(bx + 13, 52, 7, 0, Math.PI * 2); c.fill();
      c.fillStyle = 'rgba(150,30,50,0.6)'; c.beginPath(); c.arc(bx + 16, 50, 6, 0, Math.PI * 2); c.fill();
    }
  }
  // phủ tối nhẹ để tường sau lùi ra xa, cảnh chơi phía trước nổi rõ hơn
  c.fillStyle = 'rgba(8,6,16,0.32)'; c.fillRect(0, 0, W, H);
}

// Bóng tối trên tường sau ngay dưới trần và cạnh tường (tạo chiều sâu)
function veBoTuong(p) {
  for (let y = 1; y < p.H; y++) for (let x = 0; x < p.W; x++) {
    if (!laTrong(p, x, y) && p.t[y * p.W + x] !== T_MOT) continue;
    const X = x * 16, Y = y * 16;
    if (laDac(p, x, y - 1)) { c.fillStyle = gradDoc(Y, Y + 10, 'rgba(0,0,0,0.45)', 'rgba(0,0,0,0)'); c.fillRect(X, Y, 16, 10); }
    if (laDac(p, x - 1, y)) { const g = c.createLinearGradient(X, 0, X + 8, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X, Y, 8, 16); }
    if (laDac(p, x + 1, y)) { const g = c.createLinearGradient(X + 16, 0, X + 8, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(X + 8, Y, 8, 16); }
  }
}

// Ô gạch chi tiết: viên gạch có cạnh sáng/tối, khối đặc tối dần vào trong, mặt trên theo chủ đề
function veOGachDep(p, V) {
  const kieu = V.nenVe;
  const tong = [doiMau(V.gach, 0.86), doiMau(V.gach, 0.95), V.gach, doiMau(V.gach, 1.06)];
  const sau1 = doiMau(V.gachToi, 0.85), sau2 = doiMau(V.gachToi, 0.6);
  for (let y = 0; y < p.H; y++) for (let x = 0; x < p.W; x++) {
    const v = p.t[y * p.W + x], X = x * 16, Y = y * 16;
    if (v === T_DAC) {
      const tr = !laDac(p, x, y - 1), du = !laDac(p, x, y + 1), tt = !laDac(p, x - 1, y), tp = !laDac(p, x + 1, y);
      const lo = tr || du || tt || tp;
      if (!lo) {
        let gan = false;
        for (let dy = -2; dy <= 2 && !gan; dy++) for (let dx = -2; dx <= 2; dx++) if (!laDac(p, x + dx, y + dy)) { gan = true; break; }
        c.fillStyle = gan ? sau1 : sau2; c.fillRect(X, Y, 16, 16);
        if (bamO(x, y) < 0.12) { c.fillStyle = 'rgba(255,255,255,0.04)'; c.fillRect(X + 3, Y + 4, 6, 4); }
        continue;
      }
      // 2 hàng gạch, so le
      for (let hang = 0; hang < 2; hang++) {
        const lech = ((y * 2 + hang) % 2) ? 8 : 0;
        for (let bx = -lech; bx < 16; bx += 16) {
          const x0 = Math.max(0, bx), x1 = Math.min(16, bx + 16);
          if (x1 - x0 < 1) continue;
          const by = Y + hang * 8;
          c.fillStyle = tong[Math.floor(bamO(x * 2 + bx, y * 2 + hang) * 4)];
          c.fillRect(X + x0, by, x1 - x0, 8);
          c.fillStyle = 'rgba(255,255,255,0.13)'; c.fillRect(X + x0, by, x1 - x0, 1);
          c.fillStyle = 'rgba(0,0,0,0.28)'; c.fillRect(X + x0, by + 7, x1 - x0, 1);
          if (bx + 16 <= 16) { c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(X + bx + 15, by, 1, 8); }
        }
      }
      // đổ sáng từ trên xuống
      c.fillStyle = gradDoc(Y, Y + 16, 'rgba(255,255,255,0.06)', 'rgba(0,0,0,0.12)'); c.fillRect(X, Y, 16, 16);
      if (bamO(x, y) > 0.86) { c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(X + 4, Y + 2); c.lineTo(X + 7, Y + 7); c.lineTo(X + 5, Y + 12); c.stroke(); }
      if (du) { c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(X, Y + 13, 16, 3); }
      if (tt) { c.fillStyle = 'rgba(255,255,255,0.08)'; c.fillRect(X, Y, 1.5, 16); }
      if (tp) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(X + 14.5, Y, 1.5, 16); }
      if (tr) veMatTren(kieu, V, X, Y, x, y);
      if (du && (kieu === 'hang' || kieu === 'ho') && bamO(x, y) < 0.3) {
        c.fillStyle = tong[2]; c.beginPath(); c.moveTo(X + 3, Y + 16); c.lineTo(X + 9, Y + 16); c.lineTo(X + 6, Y + 23 + bamO(y, x) * 6); c.fill();
      }
      if (du && kieu === 'vuon' && bamO(x, y) < 0.4) {
        const dai = 6 + bamO(y, x) * 16;
        c.strokeStyle = '#3a8a3a'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(X + 8, Y + 16); c.quadraticCurveTo(X + 11, Y + 16 + dai / 2, X + 7, Y + 16 + dai); c.stroke();
        c.fillStyle = '#5ab85a'; c.beginPath(); c.ellipse(X + 9, Y + 16 + dai * 0.6, 2.5, 1.3, 0.6, 0, Math.PI * 2); c.fill();
      }
    } else if (v === T_MOT) {
      const trai = x > 0 && p.t[y * p.W + x - 1] === T_MOT, phai = x < p.W - 1 && p.t[y * p.W + x + 1] === T_MOT;
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(X, Y + 6, 16, 2);
      c.fillStyle = gradDoc(Y, Y + 6, doiMau(V.nen, 1.25), doiMau(V.nen, 0.8)); c.fillRect(X, Y, 16, 6);
      c.fillStyle = 'rgba(0,0,0,0.18)'; c.fillRect(X + 2, Y + 2.5, 9, 0.6); c.fillRect(X + 6, Y + 4, 8, 0.6);
      c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(X + 15.4, Y, 0.6, 6);
      c.fillStyle = '#c8c0b0'; c.fillRect(X + 2, Y + 1.5, 1.2, 1.2); c.fillRect(X + 12.5, Y + 1.5, 1.2, 1.2);
      if (!trai) { c.fillStyle = doiMau(V.nen, 0.6); c.fillRect(X + 1, Y + 6, 2.5, 7); c.fillStyle = '#7a7a86'; c.beginPath(); c.moveTo(X + 1, Y + 6); c.lineTo(X + 7, Y + 6); c.lineTo(X + 1, Y + 11); c.fill(); }
      if (!phai) { c.fillStyle = doiMau(V.nen, 0.6); c.fillRect(X + 12.5, Y + 6, 2.5, 7); c.fillStyle = '#7a7a86'; c.beginPath(); c.moveTo(X + 15, Y + 6); c.lineTo(X + 9, Y + 6); c.lineTo(X + 15, Y + 11); c.fill(); }
    } else if (v === T_GAI) {
      c.fillStyle = '#4a4a56'; c.fillRect(X, Y + 13, 16, 3);
      for (let i = 0; i < 4; i++) {
        const sx = X + i * 4;
        c.fillStyle = '#e8ecf4'; c.beginPath(); c.moveTo(sx, Y + 13); c.lineTo(sx + 2, Y + 3); c.lineTo(sx + 2, Y + 13); c.fill();
        c.fillStyle = '#8a8ea4'; c.beginPath(); c.moveTo(sx + 2, Y + 3); c.lineTo(sx + 4, Y + 13); c.lineTo(sx + 2, Y + 13); c.fill();
        c.fillStyle = '#c04a4a'; c.fillRect(sx + 1.6, Y + 3, 0.8, 1.6);
      }
    }
  }
}

// Mặt trên ô gạch: cỏ, thảm, pha lê, rêu, hoa, tấm đồng, tuyết, viền vàng
function veMatTren(kieu, V, X, Y, x, y) {
  const h = bamO(x, y);
  switch (kieu) {
    case 'lauDai': case 'vuon':
      c.fillStyle = doiMau(V.vien, 0.7); c.fillRect(X, Y, 16, 4);
      c.fillStyle = V.vien; c.fillRect(X, Y, 16, 2.5);
      for (let i = 0; i < 4; i++) { const gx = X + 1 + i * 4 + h * 2; c.beginPath(); c.moveTo(gx, Y + 1); c.lineTo(gx + 1, Y - 3 - bamO(i, x) * 2); c.lineTo(gx + 2, Y + 1); c.fill(); }
      if (kieu === 'vuon' && h > 0.7) { c.fillStyle = ['#ff8ac0', '#ffe07a', '#fff'][Math.floor(h * 30) % 3]; c.beginPath(); c.arc(X + 8, Y - 2, 2, 0, Math.PI * 2); c.fill(); c.fillStyle = '#ffd25a'; c.fillRect(X + 7.5, Y - 2.5, 1, 1); }
      if (kieu === 'lauDai' && h > 0.9) { c.fillStyle = '#fff'; c.beginPath(); c.arc(X + 6, Y - 2, 1.4, 0, Math.PI * 2); c.fill(); }
      break;
    case 'sach':
      c.fillStyle = '#7a2a2a'; c.fillRect(X, Y, 16, 3); c.fillStyle = V.vien; c.fillRect(X, Y + 3, 16, 1);
      if (x % 4 === 0) { c.fillStyle = V.vien; c.fillRect(X + 6, Y, 4, 1); }
      break;
    case 'hang':
      c.fillStyle = 'rgba(176,140,255,0.5)'; c.fillRect(X, Y, 16, 1.5);
      if (h > 0.68) { c.fillStyle = V.vien; c.beginPath(); c.moveTo(X + 3, Y); c.lineTo(X + 6, Y - 8 - h * 4); c.lineTo(X + 9, Y); c.fill(); c.fillStyle = '#e8dcff'; c.beginPath(); c.moveTo(X + 6, Y - 8 - h * 4); c.lineTo(X + 7.5, Y); c.lineTo(X + 6, Y); c.fill(); }
      break;
    case 'ho':
      c.fillStyle = '#2a6a5a'; c.fillRect(X, Y, 16, 3); c.fillStyle = V.vien; c.globalAlpha = 0.6; c.fillRect(X, Y, 16, 1); c.globalAlpha = 1;
      if (h > 0.75) { c.fillStyle = '#3a8a6a'; c.beginPath(); c.ellipse(X + 8, Y, 4, 2, 0, Math.PI, 0); c.fill(); }
      break;
    case 'dongHo':
      c.fillStyle = '#b8903a'; c.fillRect(X, Y, 16, 3); c.fillStyle = '#ffe08a'; c.fillRect(X, Y, 16, 1);
      c.fillStyle = '#6a4a1a'; c.beginPath(); c.arc(X + 4, Y + 1.8, 0.9, 0, Math.PI * 2); c.arc(X + 12, Y + 1.8, 0.9, 0, Math.PI * 2); c.fill();
      break;
    case 'dinh':
      c.fillStyle = '#e8ecff'; c.fillRect(X, Y, 16, 3); c.beginPath(); c.ellipse(X + 8, Y + 1, 9, 2.5, 0, Math.PI, 0); c.fill();
      if (h > 0.8) { c.fillStyle = '#b8d8ff'; c.fillRect(X + 4, Y + 3, 1, 3); }
      break;
    default:
      c.fillStyle = V.vien; c.fillRect(X, Y, 16, 2); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(X, Y + 2, 16, 1);
  }
}

// Đồ trang trí tĩnh + vị trí đuốc (lưu vào p.duoc cho ánh sáng và lửa động)
function veTrangTriTinh(p, V) {
  if (!p.duoc) {
    p.duoc = [];
    let truoc = -99;
    for (let x = 4; x < p.W - 4; x++) {
      if (x - truoc < 9 || bamO(x, p.id) > 0.35) continue;
      for (let y = p.H - 2; y > 5; y--) {
        if (laDac(p, x, y) && laTrong(p, x, y - 1) && laTrong(p, x, y - 2) && laTrong(p, x, y - 3) && laTrong(p, x, y - 4) && laTrong(p, x - 1, y - 3) && laTrong(p, x + 1, y - 3)) {
          if (p.tuong && Math.abs(p.tuong.x - x * 16) < 40) break;
          if (p.meo && Math.abs(p.meo.x - x * 16) < 50) break;
          p.duoc.push({ x: x * 16 + 8, y: (y - 3) * 16 + 4, san: y * 16, cot: VUNG_NGOAI_TROI[Math.min(p.z, 7)] });
          truoc = x; break;
        }
      }
    }
  }
  for (const d of p.duoc) {
    if (d.cot) { // cột đèn lồng ngoài trời
      c.fillStyle = '#1e1a2a'; c.fillRect(d.x - 1.5, d.y + 6, 3, d.san - d.y - 6);
      c.fillRect(d.x - 4, d.san - 3, 8, 3);
      c.fillStyle = '#2a2436'; c.fillRect(d.x - 5, d.y - 4, 10, 2); c.fillRect(d.x - 4, d.y + 5, 8, 2);
      c.fillStyle = 'rgba(255,220,140,0.35)'; c.fillRect(d.x - 3.5, d.y - 2, 7, 7);
      c.strokeStyle = '#2a2436'; c.lineWidth = 1; c.strokeRect(d.x - 3.5, d.y - 2, 7, 7);
    } else { // giá đuốc gắn tường
      c.fillStyle = '#3a3440'; c.fillRect(d.x - 1.5, d.y + 2, 3, 9);
      c.fillStyle = '#5a5060'; c.beginPath(); c.moveTo(d.x - 4, d.y + 1); c.lineTo(d.x + 4, d.y + 1); c.lineTo(d.x + 2, d.y + 5); c.lineTo(d.x - 2, d.y + 5); c.fill();
      c.fillStyle = '#2a242e'; c.fillRect(d.x - 3, d.y + 11, 6, 2);
    }
  }
  // mạng nhện ở góc trần (thư viện, hang)
  if (p.z === 1 || p.z === 2) {
    for (let x = 1; x < p.W - 1; x++) for (const y of [1]) {
      if (!laTrong(p, x, y) || bamO(x, p.id + 3) > 0.12) continue;
      const X = x * 16, Y = y * 16;
      c.strokeStyle = 'rgba(220,220,230,0.25)'; c.lineWidth = 0.5;
      for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 14 * Math.cos(i * 0.5), Y + 14 * Math.sin(i * 0.5)); c.stroke(); }
      for (let rr = 4; rr < 14; rr += 4) { c.beginPath(); c.arc(X, Y, rr, 0, Math.PI / 2); c.stroke(); }
    }
  }
}

/* ---------- Lửa đuốc (động) ---------- */
function veLuaDuoc(p, t) {
  for (const d of p.duoc || []) {
    const nh = Math.sin(t * 14 + d.x) * 0.8 + Math.sin(t * 23 + d.y) * 0.5;
    if (d.cot) {
      c.fillStyle = '#ffd27a'; c.beginPath(); c.arc(d.x, d.y + 1.5 + nh * 0.2, 2.2, 0, Math.PI * 2); c.fill();
      continue;
    }
    c.fillStyle = '#ff7a2a'; c.beginPath(); c.moveTo(d.x - 3.5, d.y + 1); c.quadraticCurveTo(d.x - 3 + nh, d.y - 6, d.x + nh * 0.6, d.y - 9 - nh); c.quadraticCurveTo(d.x + 3 + nh, d.y - 5, d.x + 3.5, d.y + 1); c.fill();
    c.fillStyle = '#ffd25a'; c.beginPath(); c.moveTo(d.x - 2, d.y + 1); c.quadraticCurveTo(d.x - 1.5, d.y - 3, d.x + nh * 0.4, d.y - 5 - nh * 0.5); c.quadraticCurveTo(d.x + 2, d.y - 3, d.x + 2, d.y + 1); c.fill();
    if (Math.random() < 0.04) G.hat.push({ x: d.x + ngau(-2, 2), y: d.y - 6, vx: ngau(-8, 8), vy: -40, mau: '#ffb84a', song: 0.7, tg: 0, r: 1.2, sang: true, nhe: true });
  }
}

/* ---------- Ánh sáng ---------- */
const cvSang = document.createElement('canvas');
const gSang = cvSang.getContext('2d');
function veAnhSang(p, ox, oy, sc, W, H) {
  const z = Math.min(p.z, 7);
  const q = 0.5, aw = Math.ceil(W * q), ah = Math.ceil(H * q);
  if (cvSang.width !== aw || cvSang.height !== ah) { cvSang.width = aw; cvSang.height = ah; }
  const t = G.dongHo;
  let toi = DO_TOI_VUNG[z];
  if (G.dan.some(d => d.kieu === 'set')) toi *= 0.3;
  gSang.globalCompositeOperation = 'source-over';
  gSang.clearRect(0, 0, aw, ah);
  gSang.fillStyle = z === 3 ? `rgba(2,14,24,${toi})` : z === 4 ? `rgba(4,14,8,${toi})` : `rgba(6,4,18,${toi})`;
  gSang.fillRect(0, 0, aw, ah);
  gSang.globalCompositeOperation = 'destination-out';
  const k = sc * q;
  const den = (wx, wy, r, manh) => {
    const sx = wx * sc + ox, sy = wy * sc + oy;
    const X = sx * q, Y = sy * q, R = r * k;
    if (X < -R || Y < -R || X > aw + R || Y > ah + R) return;
    const g = gSang.createRadialGradient(X, Y, 0, X, Y, R);
    g.addColorStop(0, `rgba(0,0,0,${manh})`); g.addColorStop(0.55, `rgba(0,0,0,${manh * 0.6})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    gSang.fillStyle = g; gSang.fillRect(X - R, Y - R, R * 2, R * 2);
  };
  const P = G.nguoi;
  if (G.trangThai !== 'chet') den(P.x + P.w / 2, P.y + P.h / 2, 120, 1);
  for (const d of p.duoc || []) den(d.x, d.y - 2, 88 + Math.sin(t * 9 + d.x) * 4, 0.95);
  if (p.tuong) den(p.tuong.x, p.tuong.y - 40, 96, 0.9);
  if (p.meo) den(p.meo.x, p.meo.y - 30, 90, 0.9);
  if (G.ruong && !G.ruong.mo) den(G.ruong.x + 10, G.ruong.y + 6, 44, 0.7);
  for (const v of p.vong) den(v.x, v.y, 44, 0.7);
  for (const d of G.dan) den(d.hcn ? d.x + d.w / 2 : d.x, d.hcn ? d.y + d.h / 2 : d.y, d.cuaNguoi ? 46 : 34, 0.85);
  for (const r of G.roi) if (r.loai !== 'xu') den(r.x + 4, r.y + 4, 20, 0.6);
  if (G.trum && !G.trum.an) den(G.trum.x + G.trum.w / 2, G.trum.y + G.trum.h / 2, 90, 0.8);
  for (const qq of G.quai) if (qq.d.ve === 'nen' || qq.d.ve === 'sua' || qq.d.ve === 'mat') den(qq.x + qq.w / 2, qq.y + qq.h / 2, 40, 0.7);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.imageSmoothingEnabled = true;
  c.drawImage(cvSang, 0, 0, W, H);
  // quầng sáng cộng màu cho lửa, phép
  c.globalCompositeOperation = 'lighter';
  const quang = (wx, wy, r, mau, a) => {
    const sx = wx * sc + ox, sy = wy * sc + oy, R = r * sc;
    if (sx < -R || sy < -R || sx > W + R || sy > H + R) return;
    const g = c.createRadialGradient(sx, sy, 0, sx, sy, R);
    g.addColorStop(0, mau.replace('A', a)); g.addColorStop(1, mau.replace('A', 0));
    c.fillStyle = g; c.fillRect(sx - R, sy - R, R * 2, R * 2);
  };
  for (const d of p.duoc || []) quang(d.x, d.y - 3, 26, 'rgba(255,150,60,A)', 0.28 + Math.sin(t * 11 + d.x) * 0.04);
  for (const d of G.dan) {
    if (d.canhBao && d.tg < d.canhBao) continue;
    const m = d.kieu === 'lua' || d.kieu === 'lua2' ? 'rgba(255,140,50,A)' : d.kieu === 'bang' ? 'rgba(140,220,255,A)' : d.kieu === 'sao' || d.kieu === 'set' ? 'rgba(255,240,160,A)' : d.cuaNguoi ? 'rgba(255,230,180,A)' : 'rgba(255,90,140,A)';
    quang(d.hcn ? d.x + d.w / 2 : d.x, d.hcn ? d.y + d.h / 2 : d.y, d.hcn ? 30 : 16, m, 0.35);
  }
  if (p.tuong) quang(p.tuong.x, p.tuong.y - 50, 30, 'rgba(160,210,255,A)', 0.25);
  c.globalCompositeOperation = 'source-over';
}

/* ---------- Hạt môi trường ---------- */
let hatMT = [], hatMTPhong = null, mtLanTruoc = 0;
function veHatMoiTruong(p) {
  const t = G.dongHo, dt = Math.min(0.05, Math.max(0, t - mtLanTruoc)); mtLanTruoc = t;
  if (hatMTPhong !== p) { hatMT = []; hatMTPhong = p; }
  const z = Math.min(p.z, 7);
  const V = G.view, x0 = G.cam.x, y0 = G.cam.y;
  const so = 34;
  while (hatMT.length < so) {
    hatMT.push({ x: x0 + Math.random() * V.w, y: y0 + Math.random() * V.h, pha: Math.random() * 7, tg: Math.random() * 6, song: 5 + Math.random() * 6 });
  }
  for (const h of hatMT) {
    h.tg += dt;
    const a = Math.min(1, h.tg, h.song - h.tg);
    if (h.tg > h.song || h.x < x0 - 30 || h.x > x0 + V.w + 30 || h.y < y0 - 30 || h.y > y0 + V.h + 30) {
      h.x = x0 + Math.random() * V.w; h.y = y0 + Math.random() * V.h; h.tg = 0; h.song = 5 + Math.random() * 6; continue;
    }
    c.globalAlpha = Math.max(0, a) * 0.8;
    switch (z) {
      case 0: case 4: // đom đóm
        h.x += Math.sin(t * 0.8 + h.pha) * 10 * dt; h.y += Math.cos(t * 0.6 + h.pha) * 8 * dt;
        c.globalAlpha *= 0.5 + 0.5 * Math.sin(t * 3 + h.pha);
        tron(h.x, h.y, 2.4, z === 0 ? 'rgba(200,255,140,0.35)' : 'rgba(255,200,240,0.35)'); tron(h.x, h.y, 1, z === 0 ? '#e8ffb0' : '#ffd8f0');
        break;
      case 1: // bụi sách lơ lửng
        h.x += Math.sin(t * 0.3 + h.pha) * 4 * dt; h.y += 3 * dt;
        hcn(h.x, h.y, 1, 1, '#ffe8b0'); break;
      case 2: // tinh thể lấp lánh
        h.y -= 4 * dt; c.globalAlpha *= Math.abs(Math.sin(t * 2 + h.pha));
        hcn(h.x - 1.5, h.y, 3, 0.6, '#d8c8ff'); hcn(h.x, h.y - 1.5, 0.6, 3, '#d8c8ff'); break;
      case 3: // bọt nước
        h.y -= 14 * dt; h.x += Math.sin(t * 2 + h.pha) * 6 * dt;
        c.strokeStyle = 'rgba(190,250,255,0.7)'; c.lineWidth = 0.6; c.beginPath(); c.arc(h.x, h.y, 1.6, 0, Math.PI * 2); c.stroke(); break;
      case 5: // tàn lửa vàng
        h.y -= 10 * dt; h.x += Math.sin(t + h.pha) * 5 * dt;
        tron(h.x, h.y, 0.9, '#ffd25a'); break;
      case 6: // bông tuyết
        h.y += 12 * dt; h.x += Math.sin(t * 0.8 + h.pha) * 8 * dt;
        tron(h.x, h.y, 1.1, '#f0f4ff'); break;
      default: // linh hồn tím
        h.y -= 8 * dt; h.x += Math.sin(t * 1.5 + h.pha) * 8 * dt;
        tron(h.x, h.y, 2, 'rgba(200,120,255,0.35)'); tron(h.x, h.y, 0.9, '#f0c8ff');
    }
  }
  c.globalAlpha = 1;
}

/* ---------- Bóng đổ dưới chân ---------- */
function veBong(x, chan, w) {
  const p = G.phong, tx = Math.floor(x / 16);
  let ty = Math.floor(chan / 16);
  for (let i = 0; i < 7; i++, ty++) {
    const v = oGach(tx, ty);
    if (v === T_DAC || v === T_MOT || v === T_CONG) {
      const d = ty * 16 - chan;
      if (d < -2) continue;
      const k = Math.max(0, 1 - d / 100);
      c.globalAlpha = 0.35 * k;
      elip(x, ty * 16 + 0.5, w * 0.6 * (0.5 + 0.5 * k), 2.2 * k + 0.5, '#000');
      c.globalAlpha = 1;
      return;
    }
  }
}

/* ---------- Tia lửa khi trúng đòn ---------- */
function tiaLuaTrung(x, y, mau) {
  for (let i = 0; i < 7; i++) {
    const g = Math.random() * Math.PI * 2, v = ngau(80, 190);
    G.hat.push({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v, mau: mau || '#fff2b0', song: ngau(0.15, 0.3), tg: 0, r: 1.6, sang: true, vet: true });
  }
  G.hat.push({ x, y, vx: 0, vy: 0, mau: '#ffffff', song: 0.12, tg: 0, r: 9, sang: true, vong: true, nhe: true });
}
function veHat() {
  for (const h of G.hat) {
    const a = Math.max(0, 1 - h.tg / h.song);
    if (h.sang) {
      c.globalCompositeOperation = 'lighter';
      c.globalAlpha = a;
      if (h.vong) { c.strokeStyle = h.mau; c.lineWidth = 1.5; c.beginPath(); c.arc(h.x, h.y, h.r * (0.4 + h.tg / h.song), 0, Math.PI * 2); c.stroke(); }
      else if (h.vet) { c.strokeStyle = h.mau; c.lineWidth = h.r; c.beginPath(); c.moveTo(h.x, h.y); c.lineTo(h.x - h.vx * 0.03, h.y - h.vy * 0.03); c.stroke(); }
      else tron(h.x, h.y, h.r, h.mau);
      c.globalCompositeOperation = 'source-over';
    } else {
      c.globalAlpha = a;
      tron(h.x, h.y, h.r * 0.75, h.mau);
    }
  }
  c.globalAlpha = 1;
}
