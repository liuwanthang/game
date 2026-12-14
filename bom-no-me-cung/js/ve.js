// =====================================================================
//  BOM NỔ MÊ CUNG — VẼ BẰNG CANVAS 2D
//  Nhân vật, quái, trùm, bom, lửa đều vẽ bằng hình khối (không dùng ảnh).
// =====================================================================
var HieuUng = []; // hạt hiệu ứng: sao, khói, chữ bay

function hinhTronVien(ctx, x, y, r, mau, vien, doDay) {
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
  if (mau) { ctx.fillStyle = mau; ctx.fill(); }
  if (vien) { ctx.lineWidth = doDay || r * 0.12; ctx.strokeStyle = vien; ctx.stroke(); }
}
function hinhElip(ctx, x, y, rx, ry, mau, vien, doDay) {
  ctx.beginPath(); ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  if (mau) { ctx.fillStyle = mau; ctx.fill(); }
  if (vien) { ctx.lineWidth = doDay || 2; ctx.strokeStyle = vien; ctx.stroke(); }
}
function hcnBo(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
}
function toiMau(hex, k) { // làm tối (k<0) hoặc sáng (k>0) màu hex
  var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  var f = function (c) { return Math.max(0, Math.min(255, Math.round(k < 0 ? c * (1 + k) : c + (255 - c) * k))); };
  return 'rgb(' + f(r) + ',' + f(g) + ',' + f(b) + ')';
}

// Mắt dễ thương nhìn theo hướng
function veMat(ctx, x, y, r, huong, khoangCach, gian) {
  var hx = huong === 1 ? 1 : huong === 3 ? -1 : 0, hy = huong === 2 ? 1 : huong === 0 ? -1 : 0;
  khoangCach = khoangCach || r * 1.3;
  for (var i = -1; i <= 1; i += 2) {
    var ex = x + i * khoangCach / 2;
    hinhElip(ctx, ex, y, r * 0.75, r, '#fff', '#2a2a2a', r * 0.18);
    if (gian) { // mắt giận cho trùm
      ctx.strokeStyle = '#2a2a2a'; ctx.lineWidth = r * 0.35;
      ctx.beginPath(); ctx.moveTo(ex - r * 0.9, y - r * (i < 0 ? 1.5 : 1.0)); ctx.lineTo(ex + r * 0.9, y - r * (i < 0 ? 1.0 : 1.5)); ctx.stroke();
    }
    hinhTronVien(ctx, ex + hx * r * 0.3, y + hy * r * 0.35, r * 0.45, '#1d1d1d');
    hinhTronVien(ctx, ex + hx * r * 0.3 - r * 0.15, y + hy * r * 0.35 - r * 0.18, r * 0.15, '#fff');
  }
}
function veMieng(ctx, x, y, r, cuoi) {
  ctx.strokeStyle = '#3a2020'; ctx.lineWidth = Math.max(1, r * 0.35); ctx.lineCap = 'round';
  ctx.beginPath();
  if (cuoi) ctx.arc(x, y - r * 0.4, r, 0.2 * Math.PI, 0.8 * Math.PI);
  else { ctx.moveTo(x - r * 0.6, y); ctx.lineTo(x + r * 0.6, y); }
  ctx.stroke();
}

// ---------------- Nhân vật người chơi ----------------
// nv: phần tử của NHAN_VAT; s: kích thước 1 ô (px)
function veNhanVat(ctx, nv, x, y, s, huong, buoc, tuyChon) {
  tuyChon = tuyChon || {};
  var r = s * 0.34, nhun = Math.sin(buoc) * s * 0.03, mau = nv.mau, phu = tuyChon.mauDoi || nv.phu;
  y -= s * 0.04;
  // bóng
  hinhElip(ctx, x, y + s * 0.38, s * 0.28, s * 0.08, 'rgba(0,0,0,0.22)');
  // chân
  var ch = Math.sin(buoc) * s * 0.07;
  hinhElip(ctx, x - r * 0.5, y + r * 0.95 + ch, r * 0.32, r * 0.22, toiMau(phu, -0.2));
  hinhElip(ctx, x + r * 0.5, y + r * 0.95 - ch, r * 0.32, r * 0.22, toiMau(phu, -0.2));
  var cy = y + nhun;
  // tai / phụ kiện phía sau
  if (nv.kieu === 'meo') {
    for (var i = -1; i <= 1; i += 2) {
      ctx.beginPath(); ctx.moveTo(x + i * r * 0.95, cy - r * 0.3); ctx.lineTo(x + i * r * 0.75, cy - r * 1.35); ctx.lineTo(x + i * r * 0.15, cy - r * 0.85); ctx.closePath();
      ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = toiMau(mau, -0.35); ctx.lineWidth = s * 0.025; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + i * r * 0.8, cy - r * 0.5); ctx.lineTo(x + i * r * 0.72, cy - r * 1.1); ctx.lineTo(x + i * r * 0.35, cy - r * 0.8); ctx.closePath();
      ctx.fillStyle = '#ffb3c6'; ctx.fill();
    }
  } else if (nv.kieu === 'tho') {
    for (var j = -1; j <= 1; j += 2) {
      ctx.save(); ctx.translate(x + j * r * 0.45, cy - r * 0.8); ctx.rotate(j * 0.18 + Math.sin(buoc * 0.5) * 0.06);
      hinhElip(ctx, 0, -r * 0.65, r * 0.28, r * 0.8, mau, toiMau(mau, -0.3), s * 0.025);
      hinhElip(ctx, 0, -r * 0.6, r * 0.14, r * 0.6, '#ff8fb3');
      ctx.restore();
    }
  } else if (nv.kieu === 'gau') {
    for (var k = -1; k <= 1; k += 2) { hinhTronVien(ctx, x + k * r * 0.75, cy - r * 0.8, r * 0.33, mau, toiMau(mau, -0.35), s * 0.025); hinhTronVien(ctx, x + k * r * 0.75, cy - r * 0.8, r * 0.17, '#e8b48a'); }
  } else if (nv.kieu === 'robot') {
    ctx.strokeStyle = '#5f7a99'; ctx.lineWidth = s * 0.03;
    ctx.beginPath(); ctx.moveTo(x, cy - r); ctx.lineTo(x, cy - r * 1.45); ctx.stroke();
    hinhTronVien(ctx, x, cy - r * 1.5, r * 0.18, (Math.sin(buoc * 2) > 0 ? '#ff5a5a' : '#ffd166'));
  }
  // thân
  if (nv.kieu === 'robot') {
    hcnBo(ctx, x - r, cy - r, r * 2, r * 2, r * 0.4);
    ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = toiMau(mau, -0.4); ctx.lineWidth = s * 0.03; ctx.stroke();
    hcnBo(ctx, x - r * 0.75, cy - r * 0.55, r * 1.5, r * 0.75, r * 0.25); ctx.fillStyle = '#28334a'; ctx.fill();
  } else {
    hinhTronVien(ctx, x, cy, r, mau, toiMau(mau === '#ffffff' ? '#c8d4e6' : mau, -0.3), s * 0.03);
  }
  // bụng
  if (nv.kieu === 'gau' || nv.kieu === 'ech') hinhElip(ctx, x, cy + r * 0.45, r * 0.55, r * 0.4, nv.kieu === 'gau' ? '#e8c39e' : '#d8f5b0');
  // mặt
  var mx = huong === 1 ? r * 0.18 : huong === 3 ? -r * 0.18 : 0;
  if (huong !== 0) {
    if (nv.kieu === 'robot') {
      hinhTronVien(ctx, x + mx - r * 0.35, cy - r * 0.18, r * 0.16, '#6ff');
      hinhTronVien(ctx, x + mx + r * 0.35, cy - r * 0.18, r * 0.16, '#6ff');
    } else if (nv.kieu === 'ech') {
      hinhTronVien(ctx, x - r * 0.5, cy - r * 0.85, r * 0.35, mau, toiMau(mau, -0.3), s * 0.02);
      hinhTronVien(ctx, x + r * 0.5, cy - r * 0.85, r * 0.35, mau, toiMau(mau, -0.3), s * 0.02);
      veMat(ctx, x + mx, cy - r * 0.85, r * 0.22, huong, r * 1.0);
      veMieng(ctx, x + mx, cy + r * 0.15, r * 0.45, true);
    } else {
      veMat(ctx, x + mx, cy - r * 0.15, r * 0.24, huong, r * 0.75);
      hinhTronVien(ctx, x + mx - r * 0.55, cy + r * 0.2, r * 0.13, 'rgba(255,120,150,0.55)');
      hinhTronVien(ctx, x + mx + r * 0.55, cy + r * 0.2, r * 0.13, 'rgba(255,120,150,0.55)');
      if (nv.kieu === 'gau') hinhTronVien(ctx, x + mx, cy + r * 0.12, r * 0.1, '#3a2020');
      veMieng(ctx, x + mx, cy + r * 0.32, r * 0.18, true);
      if (nv.kieu === 'meo') {
        ctx.strokeStyle = 'rgba(60,40,30,0.6)'; ctx.lineWidth = s * 0.012;
        for (var w = -1; w <= 1; w += 2) for (var l = 0; l < 2; l++) { ctx.beginPath(); ctx.moveTo(x + mx + w * r * 0.4, cy + r * 0.15 + l * r * 0.12); ctx.lineTo(x + mx + w * r * 0.95, cy + r * 0.05 + l * r * 0.2); ctx.stroke(); }
      }
    }
  }
  // mũ của Bé Bom
  if (nv.kieu === 'be') {
    ctx.beginPath(); ctx.arc(x, cy - r * 0.2, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); ctx.closePath();
    ctx.fillStyle = phu; ctx.fill();
    hinhTronVien(ctx, x, cy - r * 1.18, r * 0.2, '#ff5a8a');
  }
  // tay (chấm tròn)
  hinhTronVien(ctx, x - r * 1.0, cy + r * 0.3, r * 0.22, mau, toiMau(mau === '#ffffff' ? '#c8d4e6' : mau, -0.3), s * 0.02);
  hinhTronVien(ctx, x + r * 1.0, cy + r * 0.3, r * 0.22, mau, toiMau(mau === '#ffffff' ? '#c8d4e6' : mau, -0.3), s * 0.02);
  // vòng màu đội (chế độ đấu)
  if (tuyChon.mauDoi) { ctx.strokeStyle = tuyChon.mauDoi; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(x, y + s * 0.38, s * 0.3, 0, Math.PI * 2); ctx.stroke(); }
}

// ---------------- Quái ----------------
function veQuai(ctx, hinh, mau, x, y, s, huong, pha, tuyChon) {
  tuyChon = tuyChon || {};
  var r = s * 0.33, t = pha || 0, gian = !!tuyChon.trum, vien = toiMau(mau === '#ffffff' ? '#b8c8dc' : mau, -0.35), dd = s * 0.03;
  hinhElip(ctx, x, y + s * 0.36, s * 0.26, s * 0.07, 'rgba(0,0,0,0.2)');
  switch (hinh) {
    case 'blob': {
      var co = Math.sin(t * 5) * 0.08;
      ctx.beginPath();
      ctx.moveTo(x - r * (1.1 + co), y + r * 0.8);
      ctx.bezierCurveTo(x - r * 1.2, y - r * (1.1 - co), x + r * 1.2, y - r * (1.1 - co), x + r * (1.1 + co), y + r * 0.8);
      ctx.closePath(); ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = vien; ctx.lineWidth = dd; ctx.stroke();
      hinhElip(ctx, x - r * 0.45, y - r * 0.35, r * 0.25, r * 0.15, 'rgba(255,255,255,0.5)');
      veMat(ctx, x, y + r * 0.05, r * 0.22, huong, r * 0.7, gian); veMieng(ctx, x, y + r * 0.45, r * 0.2, true);
      break;
    }
    case 'bong': {
      var lo = Math.sin(t * 3) * s * 0.05;
      ctx.strokeStyle = '#666'; ctx.lineWidth = s * 0.015;
      ctx.beginPath(); ctx.moveTo(x, y + r * 0.9 + lo); ctx.quadraticCurveTo(x + r * 0.4, y + r * 1.2, x, y + r * 1.5); ctx.stroke();
      hinhElip(ctx, x, y - r * 0.1 + lo, r * 0.9, r * 1.05, mau, vien, dd);
      hinhElip(ctx, x - r * 0.35, y - r * 0.5 + lo, r * 0.2, r * 0.3, 'rgba(255,255,255,0.6)');
      veMat(ctx, x, y - r * 0.1 + lo, r * 0.2, huong, r * 0.65, gian); veMieng(ctx, x, y + r * 0.35 + lo, r * 0.18, true);
      break;
    }
    case 'cua': {
      ctx.strokeStyle = vien; ctx.lineWidth = s * 0.03;
      for (var c = -1; c <= 1; c += 2) for (var l = 0; l < 3; l++) { ctx.beginPath(); ctx.moveTo(x + c * r * 0.6, y + r * 0.2 + l * r * 0.2); ctx.lineTo(x + c * r * 1.25, y + r * 0.5 + l * r * 0.25 + Math.sin(t * 12 + l) * s * 0.02); ctx.stroke(); }
      for (var cc = -1; cc <= 1; cc += 2) {
        var kh = Math.sin(t * 6) * 0.3;
        ctx.save(); ctx.translate(x + cc * r * 1.15, y - r * 0.35); ctx.rotate(cc * kh);
        hinhTronVien(ctx, 0, 0, r * 0.38, mau, vien, dd);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, r * 0.4, -0.5 - Math.PI / 2 * (cc < 0 ? 0 : 0), 0.4); ctx.closePath(); ctx.fillStyle = toiMau(mau, -0.25); ctx.fill();
        ctx.restore();
      }
      hinhElip(ctx, x, y + r * 0.1, r * 0.95, r * 0.7, mau, vien, dd);
      ctx.strokeStyle = vien; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.moveTo(x - r * 0.3, y - r * 0.5); ctx.lineTo(x - r * 0.3, y - r * 0.85); ctx.moveTo(x + r * 0.3, y - r * 0.5); ctx.lineTo(x + r * 0.3, y - r * 0.85); ctx.stroke();
      veMat(ctx, x, y - r * 0.9, r * 0.2, huong, r * 0.6, gian); veMieng(ctx, x, y + r * 0.35, r * 0.2, true);
      break;
    }
    case 'sua': {
      ctx.globalAlpha = 0.88;
      ctx.strokeStyle = mau; ctx.lineWidth = s * 0.045; ctx.lineCap = 'round';
      for (var tu = -2; tu <= 2; tu++) {
        ctx.beginPath(); ctx.moveTo(x + tu * r * 0.35, y + r * 0.3);
        ctx.quadraticCurveTo(x + tu * r * 0.35 + Math.sin(t * 6 + tu) * r * 0.3, y + r * 0.8, x + tu * r * 0.4, y + r * 1.2); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(x, y + r * 0.3, r * 1.0, Math.PI, 0); ctx.closePath(); ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = vien; ctx.lineWidth = dd; ctx.stroke();
      ctx.globalAlpha = 1;
      veMat(ctx, x, y - r * 0.15, r * 0.2, huong, r * 0.65, gian); veMieng(ctx, x, y + r * 0.15, r * 0.15, true);
      break;
    }
    case 'nam': {
      var nho = tuyChon.nho ? 0.72 : 1; r *= nho;
      hcnBo(ctx, x - r * 0.5, y - r * 0.1, r, r * 1.0, r * 0.3); ctx.fillStyle = '#fbeed6'; ctx.fill(); ctx.strokeStyle = '#c8b190'; ctx.lineWidth = dd; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y - r * 0.05, r * 1.1, Math.PI, 0); ctx.quadraticCurveTo(x, y + r * 0.25, x - r * 1.1, y - r * 0.05); ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = vien; ctx.stroke();
      hinhTronVien(ctx, x - r * 0.5, y - r * 0.55, r * 0.2, '#fff'); hinhTronVien(ctx, x + r * 0.35, y - r * 0.75, r * 0.25, '#fff'); hinhTronVien(ctx, x + r * 0.8, y - r * 0.25, r * 0.13, '#fff');
      veMat(ctx, x, y + r * 0.4, r * 0.18, huong, r * 0.55, gian); veMieng(ctx, x, y + r * 0.72, r * 0.14, true);
      break;
    }
    case 'oc': {
      var hh = huong === 3 ? -1 : 1;
      hinhElip(ctx, x, y + r * 0.6, r * 1.2, r * 0.35, '#b6e07a', '#6e9a3a', dd);
      ctx.strokeStyle = '#6e9a3a'; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.moveTo(x + hh * r * 0.8, y + r * 0.4); ctx.lineTo(x + hh * r * 0.9, y - r * 0.4); ctx.moveTo(x + hh * r * 1.1, y + r * 0.4); ctx.lineTo(x + hh * r * 1.3, y - r * 0.3); ctx.stroke();
      hinhTronVien(ctx, x + hh * r * 0.9, y - r * 0.45, r * 0.16, '#fff', '#222', s * 0.012); hinhTronVien(ctx, x + hh * r * 1.3, y - r * 0.35, r * 0.16, '#fff', '#222', s * 0.012);
      hinhTronVien(ctx, x + hh * r * 0.92, y - r * 0.45, r * 0.07, '#111'); hinhTronVien(ctx, x + hh * r * 1.32, y - r * 0.35, r * 0.07, '#111');
      hinhTronVien(ctx, x - hh * r * 0.2, y - r * 0.05, r * 0.85, mau, vien, dd);
      ctx.strokeStyle = vien; ctx.lineWidth = s * 0.03; ctx.beginPath();
      for (var a = 0; a < 12; a += 0.3) { var rr = r * 0.07 * a; ctx.lineTo(x - hh * r * 0.2 + Math.cos(a) * rr, y - r * 0.05 + Math.sin(a) * rr); }
      ctx.stroke();
      if (tuyChon.mau < tuyChon.mauMax) { ctx.strokeStyle = '#fff'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y - r * 0.4); ctx.lineTo(x - r * 0.2, y); ctx.lineTo(x - r * 0.4, y + r * 0.3); ctx.stroke(); }
      break;
    }
    case 'ran': {
      for (var sg = 3; sg >= 1; sg--) {
        var gx = x - (huong === 1 ? 1 : huong === 3 ? -1 : 0) * sg * r * 0.45 + (huong % 2 === 0 ? Math.sin(t * 8 + sg) * r * 0.3 : 0);
        var gy = y - (huong === 2 ? 1 : huong === 0 ? -1 : 0) * sg * r * 0.45 + (huong % 2 === 1 ? Math.sin(t * 8 + sg) * r * 0.3 : 0) + r * 0.2;
        hinhTronVien(ctx, gx, gy, r * (0.55 - sg * 0.06), sg % 2 ? mau : toiMau(mau, -0.2), vien, dd);
      }
      hinhTronVien(ctx, x, y, r * 0.75, mau, vien, dd);
      veMat(ctx, x, y - r * 0.15, r * 0.2, huong, r * 0.6, gian);
      ctx.strokeStyle = '#e0304a'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.moveTo(x, y + r * 0.35); ctx.lineTo(x, y + r * 0.6 + Math.sin(t * 15) * r * 0.1); ctx.stroke();
      break;
    }
    case 'bo': {
      ctx.strokeStyle = '#222'; ctx.lineWidth = s * 0.025;
      for (var bl = -1; bl <= 1; bl += 2) for (var b2 = 0; b2 < 3; b2++) { ctx.beginPath(); ctx.moveTo(x + bl * r * 0.6, y - r * 0.1 + b2 * r * 0.4); ctx.lineTo(x + bl * r * 1.15, y - r * 0.3 + b2 * r * 0.45 + Math.sin(t * 14 + b2) * s * 0.02); ctx.stroke(); }
      hinhElip(ctx, x, y + r * 0.15, r * 0.85, r * 0.95, mau, vien, dd);
      ctx.strokeStyle = vien; ctx.beginPath(); ctx.moveTo(x, y - r * 0.5); ctx.lineTo(x, y + r * 1.05); ctx.stroke();
      hinhElip(ctx, x - r * 0.4, y - r * 0.05, r * 0.18, r * 0.3, 'rgba(255,255,255,0.35)');
      hinhTronVien(ctx, x, y - r * 0.75, r * 0.5, '#2b2b3a');
      ctx.fillStyle = '#2b2b3a'; ctx.beginPath(); ctx.moveTo(x - r * 0.15, y - r * 1.05); ctx.lineTo(x, y - r * 1.55); ctx.lineTo(x + r * 0.15, y - r * 1.05); ctx.fill();
      veMat(ctx, x, y - r * 0.75, r * 0.17, huong, r * 0.5, true);
      break;
    }
    case 'chim': {
      hinhElip(ctx, x - r * 0.35, y + r * 0.95, r * 0.3, r * 0.15, '#ff9f1c'); hinhElip(ctx, x + r * 0.35, y + r * 0.95, r * 0.3, r * 0.15, '#ff9f1c');
      hinhElip(ctx, x, y + r * 0.1, r * 0.85, r * 1.0, mau, '#111', dd);
      hinhElip(ctx, x, y + r * 0.3, r * 0.6, r * 0.7, '#fff');
      hinhElip(ctx, x - r * 0.9, y + r * 0.2, r * 0.2, r * 0.5, mau); hinhElip(ctx, x + r * 0.9, y + r * 0.2, r * 0.2, r * 0.5, mau);
      veMat(ctx, x, y - r * 0.4, r * 0.17, huong, r * 0.55, gian);
      ctx.fillStyle = '#ff9f1c'; ctx.beginPath(); ctx.moveTo(x - r * 0.18, y - r * 0.15); ctx.lineTo(x + r * 0.18, y - r * 0.15); ctx.lineTo(x, y + r * 0.1); ctx.fill();
      break;
    }
    case 'tuyet': {
      hinhTronVien(ctx, x, y + r * 0.45, r * 0.8, '#fff', '#a9c2da', dd);
      hinhTronVien(ctx, x, y - r * 0.45, r * 0.6, '#fff', '#a9c2da', dd);
      ctx.fillStyle = '#e23b3b'; ctx.fillRect(x - r * 0.62, y - r * 0.05, r * 1.24, r * 0.22); ctx.fillRect(x + r * 0.2, y + r * 0.05, r * 0.22, r * 0.45);
      hinhTronVien(ctx, x, y + r * 0.45, r * 0.08, '#333'); hinhTronVien(ctx, x, y + r * 0.75, r * 0.08, '#333');
      veMat(ctx, x, y - r * 0.6, r * 0.15, huong, r * 0.5, gian);
      ctx.fillStyle = '#ff8c1a'; ctx.beginPath(); ctx.moveTo(x - r * 0.08, y - r * 0.4); ctx.lineTo(x + (huong === 3 ? -r * 0.5 : r * 0.5), y - r * 0.33); ctx.lineTo(x - r * 0.08, y - r * 0.26); ctx.fill();
      if (!gian) { ctx.fillStyle = '#333'; ctx.fillRect(x - r * 0.45, y - r * 1.05, r * 0.9, r * 0.12); ctx.fillRect(x - r * 0.3, y - r * 1.4, r * 0.6, r * 0.38); }
      break;
    }
    case 'lua': {
      var ch = Math.sin(t * 10) * r * 0.12;
      var gr = ctx.createRadialGradient(x, y + r * 0.3, r * 0.1, x, y, r * 1.3);
      gr.addColorStop(0, '#fff6a0'); gr.addColorStop(0.5, '#ffb02e'); gr.addColorStop(1, '#ff4a1a');
      ctx.beginPath(); ctx.moveTo(x, y - r * 1.3 - ch);
      ctx.quadraticCurveTo(x + r * 1.1, y - r * 0.2, x + r * 0.8, y + r * 0.6);
      ctx.quadraticCurveTo(x, y + r * 1.2, x - r * 0.8, y + r * 0.6);
      ctx.quadraticCurveTo(x - r * 1.1, y - r * 0.2, x, y - r * 1.3 + ch);
      ctx.fillStyle = gr; ctx.fill();
      veMat(ctx, x, y + r * 0.1, r * 0.18, huong, r * 0.55, gian); veMieng(ctx, x, y + r * 0.45, r * 0.15, true);
      break;
    }
    case 'da': {
      ctx.beginPath();
      var goc = [[-1, -0.6], [-0.4, -1.05], [0.5, -0.95], [1.05, -0.3], [0.95, 0.7], [0.2, 1.0], [-0.8, 0.85], [-1.1, 0.1]];
      goc.forEach(function (g, i) { var px = x + g[0] * r, py = y + g[1] * r + Math.sin(t * 4) * s * 0.01; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      ctx.closePath(); ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = '#4b4845'; ctx.lineWidth = dd; ctx.stroke();
      ctx.strokeStyle = '#5c5955'; ctx.lineWidth = s * 0.02; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y + r * 0.5); ctx.lineTo(x - r * 0.2, y + r * 0.2); ctx.lineTo(x - r * 0.3, y - r * 0.1); ctx.stroke();
      hinhTronVien(ctx, x - r * 0.35, y - r * 0.3, r * 0.17, '#ffcf3a'); hinhTronVien(ctx, x + r * 0.35, y - r * 0.3, r * 0.17, '#ffcf3a');
      if (tuyChon.mau < tuyChon.mauMax) { ctx.strokeStyle = '#2d2b29'; ctx.beginPath(); ctx.moveTo(x + r * 0.5, y - r * 0.8); ctx.lineTo(x + r * 0.2, y - r * 0.3); ctx.lineTo(x + r * 0.5, y + r * 0.2); ctx.stroke(); }
      break;
    }
    case 'keo': {
      ctx.globalAlpha = 0.9;
      hinhTronVien(ctx, x - r * 0.55, y - r * 0.75, r * 0.3, mau, vien, dd); hinhTronVien(ctx, x + r * 0.55, y - r * 0.75, r * 0.3, mau, vien, dd);
      hinhElip(ctx, x, y + r * 0.1, r * 0.9, r * 0.95 + Math.sin(t * 7) * r * 0.06, mau, vien, dd);
      hinhElip(ctx, x - r * 0.35, y - r * 0.3, r * 0.2, r * 0.3, 'rgba(255,255,255,0.55)');
      ctx.globalAlpha = 1;
      veMat(ctx, x, y - r * 0.05, r * 0.18, huong, r * 0.6, gian); veMieng(ctx, x, y + r * 0.35, r * 0.18, true);
      break;
    }
    case 'ma': {
      ctx.globalAlpha = 0.85;
      ctx.beginPath(); ctx.arc(x, y - r * 0.2, r * 0.9, Math.PI, 0);
      for (var mi = 0; mi <= 4; mi++) ctx.lineTo(x + r * 0.9 - mi * r * 0.45, y + r * 0.8 + (mi % 2 ? -r * 0.2 : 0) + Math.sin(t * 6 + mi) * r * 0.1);
      ctx.closePath(); ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = vien; ctx.lineWidth = dd; ctx.stroke();
      ctx.globalAlpha = 1;
      veMat(ctx, x, y - r * 0.25, r * 0.2, huong, r * 0.65, gian);
      hinhElip(ctx, x, y + r * 0.25, r * 0.15, r * 0.2, '#3a2050');
      break;
    }
    case 'saoHoa': {
      ctx.strokeStyle = mau; ctx.lineWidth = s * 0.025;
      ctx.beginPath(); ctx.moveTo(x - r * 0.3, y - r * 0.8); ctx.lineTo(x - r * 0.55, y - r * 1.35); ctx.moveTo(x + r * 0.3, y - r * 0.8); ctx.lineTo(x + r * 0.55, y - r * 1.35); ctx.stroke();
      hinhTronVien(ctx, x - r * 0.55, y - r * 1.4, r * 0.14, '#ffe14d'); hinhTronVien(ctx, x + r * 0.55, y - r * 1.4, r * 0.14, '#ffe14d');
      hinhElip(ctx, x, y + r * 0.7, r * 0.45, r * 0.4, toiMau(mau, -0.15));
      hinhElip(ctx, x, y - r * 0.1, r * 0.95, r * 0.8, mau, vien, dd);
      ctx.save(); ctx.translate(x - r * 0.38, y - r * 0.1); ctx.rotate(0.5); hinhElip(ctx, 0, 0, r * 0.22, r * 0.36, '#111'); ctx.restore();
      ctx.save(); ctx.translate(x + r * 0.38, y - r * 0.1); ctx.rotate(-0.5); hinhElip(ctx, 0, 0, r * 0.22, r * 0.36, '#111'); ctx.restore();
      hinhTronVien(ctx, x - r * 0.42, y - r * 0.22, r * 0.07, '#fff'); hinhTronVien(ctx, x + r * 0.34, y - r * 0.22, r * 0.07, '#fff');
      break;
    }
    case 'ufo': {
      var lb = Math.sin(t * 4) * s * 0.03;
      ctx.fillStyle = 'rgba(150,255,200,0.18)'; ctx.beginPath(); ctx.moveTo(x - r * 0.5, y + r * 0.3 + lb); ctx.lineTo(x + r * 0.5, y + r * 0.3 + lb); ctx.lineTo(x + r * 0.9, y + r * 1.2); ctx.lineTo(x - r * 0.9, y + r * 1.2); ctx.fill();
      hinhElip(ctx, x, y - r * 0.2 + lb, r * 0.55, r * 0.55, 'rgba(160,230,255,0.85)', '#5a8fb0', dd);
      hinhTronVien(ctx, x, y - r * 0.25 + lb, r * 0.28, '#7fe07f');
      hinhTronVien(ctx, x - r * 0.1, y - r * 0.3 + lb, r * 0.07, '#111'); hinhTronVien(ctx, x + r * 0.1, y - r * 0.3 + lb, r * 0.07, '#111');
      hinhElip(ctx, x, y + r * 0.15 + lb, r * 1.15, r * 0.38, mau, vien, dd);
      for (var u = -2; u <= 2; u++) hinhTronVien(ctx, x + u * r * 0.42, y + r * 0.18 + lb, r * 0.09, (Math.floor(t * 6) + u) % 2 ? '#ffe14d' : '#ff5a8a');
      break;
    }
    case 'rong': {
      var vc = Math.sin(t * 6) * 0.25;
      for (var cw = -1; cw <= 1; cw += 2) {
        ctx.save(); ctx.translate(x + cw * r * 0.7, y - r * 0.1); ctx.rotate(cw * (0.4 + vc));
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(cw * r * 1.0, -r * 0.8); ctx.lineTo(cw * r * 0.9, r * 0.1); ctx.lineTo(cw * r * 0.5, r * 0.3); ctx.closePath();
        ctx.fillStyle = '#ff9a4a'; ctx.fill(); ctx.strokeStyle = vien; ctx.lineWidth = dd; ctx.stroke(); ctx.restore();
      }
      hinhElip(ctx, x, y + r * 0.2, r * 0.9, r * 0.85, mau, vien, dd);
      hinhElip(ctx, x, y + r * 0.4, r * 0.55, r * 0.5, '#ffd08a');
      ctx.fillStyle = '#fff3c4';
      for (var hr = -1; hr <= 1; hr += 2) { ctx.beginPath(); ctx.moveTo(x + hr * r * 0.35, y - r * 0.5); ctx.lineTo(x + hr * r * 0.6, y - r * 1.15); ctx.lineTo(x + hr * r * 0.65, y - r * 0.45); ctx.fill(); }
      veMat(ctx, x, y - r * 0.25, r * 0.2, huong, r * 0.6, true);
      hinhTronVien(ctx, x - r * 0.15, y + r * 0.15, r * 0.06, '#5a1a10'); hinhTronVien(ctx, x + r * 0.15, y + r * 0.15, r * 0.06, '#5a1a10');
      break;
    }
    case 'phuThuy': {
      ctx.beginPath(); ctx.moveTo(x - r * 0.95, y + r * 1.0); ctx.lineTo(x, y - r * 0.4); ctx.lineTo(x + r * 0.95, y + r * 1.0); ctx.closePath();
      ctx.fillStyle = mau; ctx.fill(); ctx.strokeStyle = vien; ctx.lineWidth = dd; ctx.stroke();
      hinhTronVien(ctx, x, y - r * 0.2, r * 0.55, '#ffd9b3', '#c99a70', dd);
      veMat(ctx, x, y - r * 0.2, r * 0.15, huong, r * 0.45, true);
      ctx.beginPath(); ctx.moveTo(x - r * 0.85, y - r * 0.55); ctx.lineTo(x + r * 0.85, y - r * 0.55); ctx.lineTo(x + r * 0.1, y - r * 1.7); ctx.closePath();
      ctx.fillStyle = toiMau(mau, -0.25); ctx.fill();
      ctx.fillStyle = '#ffe14d'; ctx.font = (r * 0.5) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', x + r * 0.05, y - r * 0.95);
      ctx.strokeStyle = '#ff6fb0'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.moveTo(x + r * 0.8, y + r * 0.6); ctx.lineTo(x + r * 1.2, y - r * 0.2); ctx.stroke();
      hinhTronVien(ctx, x + r * 1.25, y - r * 0.3, r * 0.2, '#ff6fb0', '#fff', s * 0.02);
      break;
    }
  }
  // vương miện cho trùm
  if (tuyChon.trum && hinh !== 'phuThuy' && hinh !== 'rong') {
    var cy0 = y - r * 1.15;
    ctx.beginPath(); ctx.moveTo(x - r * 0.5, cy0 + r * 0.3); ctx.lineTo(x - r * 0.5, cy0 - r * 0.1); ctx.lineTo(x - r * 0.25, cy0 + r * 0.1);
    ctx.lineTo(x, cy0 - r * 0.25); ctx.lineTo(x + r * 0.25, cy0 + r * 0.1); ctx.lineTo(x + r * 0.5, cy0 - r * 0.1); ctx.lineTo(x + r * 0.5, cy0 + r * 0.3); ctx.closePath();
    ctx.fillStyle = '#ffd23f'; ctx.fill(); ctx.strokeStyle = '#c99400'; ctx.lineWidth = s * 0.015; ctx.stroke();
  }
}

// ---------------- Ô bản đồ ----------------
function veThung(ctx, kieu, x, y, s, m) {
  var p = s * 0.06;
  switch (kieu) {
    case 'vo':
      ctx.beginPath(); ctx.moveTo(x + s / 2, y + s - p * 1.5);
      ctx.lineTo(x + p, y + s * 0.35); ctx.quadraticCurveTo(x + s / 2, y - p, x + s - p, y + s * 0.35); ctx.closePath();
      ctx.fillStyle = m.thung; ctx.fill(); ctx.strokeStyle = m.thungVien; ctx.lineWidth = s * 0.04; ctx.stroke();
      ctx.beginPath(); for (var i = -2; i <= 2; i++) { ctx.moveTo(x + s / 2, y + s - p * 2); ctx.lineTo(x + s / 2 + i * s * 0.17, y + s * 0.2); } ctx.stroke();
      break;
    case 'bui':
      [[0.3, 0.6, 0.27], [0.7, 0.6, 0.27], [0.5, 0.38, 0.3], [0.5, 0.68, 0.25]].forEach(function (c) { hinhTronVien(ctx, x + c[0] * s, y + c[1] * s, c[2] * s, m.thung, m.thungVien, s * 0.035); });
      [[0.3, 0.6, 0.27], [0.7, 0.6, 0.27], [0.5, 0.38, 0.3]].forEach(function (c) { hinhTronVien(ctx, x + c[0] * s, y + c[1] * s, c[2] * s * 0.85, m.thung); });
      hinhTronVien(ctx, x + s * 0.35, y + s * 0.35, s * 0.05, '#ff6b6b'); hinhTronVien(ctx, x + s * 0.68, y + s * 0.55, s * 0.05, '#ff6b6b');
      break;
    case 'bang':
      hcnBo(ctx, x + p, y + p, s - 2 * p, s - 2 * p, s * 0.12); ctx.fillStyle = m.thung; ctx.fill(); ctx.strokeStyle = m.thungVien; ctx.lineWidth = s * 0.04; ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fillRect(x + s * 0.22, y + s * 0.18, s * 0.12, s * 0.4); ctx.fillRect(x + s * 0.4, y + s * 0.18, s * 0.06, s * 0.2);
      break;
    case 'da':
      ctx.beginPath(); ctx.moveTo(x + p, y + s * 0.45); ctx.lineTo(x + s * 0.3, y + p); ctx.lineTo(x + s * 0.75, y + p * 1.5); ctx.lineTo(x + s - p, y + s * 0.5); ctx.lineTo(x + s * 0.8, y + s - p); ctx.lineTo(x + s * 0.2, y + s - p); ctx.closePath();
      ctx.fillStyle = m.thung; ctx.fill(); ctx.strokeStyle = m.thungVien; ctx.lineWidth = s * 0.04; ctx.stroke();
      ctx.strokeStyle = '#ffb347'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.moveTo(x + s * 0.3, y + s * 0.3); ctx.lineTo(x + s * 0.45, y + s * 0.55); ctx.lineTo(x + s * 0.65, y + s * 0.5); ctx.moveTo(x + s * 0.45, y + s * 0.55); ctx.lineTo(x + s * 0.4, y + s * 0.8); ctx.stroke();
      break;
    case 'keo':
      ctx.fillStyle = m.thung; ctx.strokeStyle = m.thungVien; ctx.lineWidth = s * 0.035;
      ctx.beginPath(); ctx.moveTo(x + p, y + s * 0.3); ctx.lineTo(x + s * 0.25, y + s / 2); ctx.lineTo(x + p, y + s * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + s - p, y + s * 0.3); ctx.lineTo(x + s * 0.75, y + s / 2); ctx.lineTo(x + s - p, y + s * 0.7); ctx.closePath(); ctx.fill(); ctx.stroke();
      hinhElip(ctx, x + s / 2, y + s / 2, s * 0.3, s * 0.3, m.thung, m.thungVien, s * 0.035);
      ctx.strokeStyle = '#ff6fb0'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(x + s / 2, y + s / 2, s * 0.17, 0.3, 2.6); ctx.stroke();
      break;
    case 'thienThach':
      hinhTronVien(ctx, x + s / 2, y + s / 2, s * 0.42, m.thung, m.thungVien, s * 0.04);
      hinhTronVien(ctx, x + s * 0.38, y + s * 0.4, s * 0.1, m.thungVien); hinhTronVien(ctx, x + s * 0.62, y + s * 0.62, s * 0.07, m.thungVien); hinhTronVien(ctx, x + s * 0.62, y + s * 0.33, s * 0.05, m.thungVien);
      break;
    default: // thùng gỗ
      hcnBo(ctx, x + p, y + p, s - 2 * p, s - 2 * p, s * 0.08); ctx.fillStyle = m.thung; ctx.fill(); ctx.strokeStyle = m.thungVien; ctx.lineWidth = s * 0.05; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x + p * 2, y + p * 2); ctx.lineTo(x + s - p * 2, y + s - p * 2); ctx.moveTo(x + s - p * 2, y + p * 2); ctx.lineTo(x + p * 2, y + s - p * 2); ctx.lineWidth = s * 0.04; ctx.stroke();
      ctx.strokeRect(x + p * 2, y + p * 2, s - p * 4, s - p * 4);
  }
}

function veBanDo(ctx, S, kh, mauTG) {
  var s = kh.o, m = mauTG;
  for (var y = 0; y < S.H; y++) for (var x = 0; x < S.W; x++) {
    var k = y * S.W + x, px = kh.x + x * s, py = kh.y + y * s, o = S.o[k];
    if (o === O_TUONG) continue;
    ctx.fillStyle = (x + y) % 2 ? m.san1 : m.san2;
    ctx.fillRect(px, py, s + 0.5, s + 0.5);
    if (S.dacBiet[k] === 1) { // cát lún
      hinhElip(ctx, px + s / 2, py + s / 2, s * 0.42, s * 0.36, 'rgba(160,100,40,0.35)');
      ctx.strokeStyle = 'rgba(120,70,20,0.45)'; ctx.lineWidth = s * 0.03; ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, s * 0.2, 0, Math.PI * 1.5); ctx.stroke();
    } else if (S.dacBiet[k] === 2) { // cổng dịch chuyển
      var cap = 0;
      for (var c = 0; c < S.cong.length; c++) if (S.cong[c][0] === k || S.cong[c][1] === k) cap = c;
      var mc = cap === 0 ? '#3de0ff' : '#ff6bf0';
      for (var v = 0; v < 3; v++) { ctx.strokeStyle = mc; ctx.globalAlpha = 0.9 - v * 0.25; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(px + s / 2, py + s / 2, s * (0.38 - v * 0.1), S.t * 3 + v, S.t * 3 + v + 4.5); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  }
  // Cửa cầu vồng
  if (S.cua) veCua(ctx, kh.x + S.cua.x * s, kh.y + S.cua.y * s, s, S.cua.mo, S.t);
  // Tường + thùng
  for (var y2 = 0; y2 < S.H; y2++) for (var x2 = 0; x2 < S.W; x2++) {
    var k2 = y2 * S.W + x2, px2 = kh.x + x2 * s, py2 = kh.y + y2 * s;
    if (S.o[k2] === O_TUONG) {
      ctx.fillStyle = toiMau(m.tuong, -0.25); ctx.fillRect(px2, py2, s + 0.5, s + 0.5);
      hcnBo(ctx, px2 + s * 0.04, py2 + s * 0.02, s * 0.92, s * 0.86, s * 0.14); ctx.fillStyle = m.tuong; ctx.fill();
      hcnBo(ctx, px2 + s * 0.14, py2 + s * 0.1, s * 0.6, s * 0.22, s * 0.1); ctx.fillStyle = m.tuongSang; ctx.fill();
    } else if (S.o[k2] === O_THUNG) veThung(ctx, m.kieuThung, px2, py2, s, m);
  }
  // Thùng đang vỡ
  S.thungVo.forEach(function (tv) {
    var a = tv.t / 0.45, px3 = kh.x + tv.x * s, py3 = kh.y + tv.y * s;
    ctx.globalAlpha = a; ctx.save(); ctx.translate(px3 + s / 2, py3 + s / 2); ctx.scale(0.5 + a * 0.5, 0.5 + a * 0.5); ctx.rotate((1 - a) * 0.8);
    veThung(ctx, m.kieuThung, -s / 2, -s / 2, s, m); ctx.restore(); ctx.globalAlpha = 1;
  });
}

function veCua(ctx, x, y, s, mo, t) {
  var cx = x + s / 2, cy = y + s * 0.72;
  var mau = ['#ff4d4d', '#ff9f1c', '#ffe14d', '#4cd964', '#3da5ff', '#a35cff'];
  if (mo) { ctx.save(); ctx.globalAlpha = 0.35 + 0.25 * Math.sin(t * 6); hinhTronVien(ctx, cx, y + s / 2, s * 0.55, '#fff7a8'); ctx.restore(); }
  for (var i = 0; i < mau.length; i++) {
    ctx.strokeStyle = mo ? mau[i] : ['#999', '#aaa', '#bbb', '#aaa', '#999', '#888'][i];
    ctx.lineWidth = s * 0.055;
    ctx.beginPath(); ctx.arc(cx, cy, s * (0.42 - i * 0.055), Math.PI, 0); ctx.stroke();
  }
  if (!mo) { // ổ khoá
    hcnBo(ctx, cx - s * 0.12, cy - s * 0.12, s * 0.24, s * 0.2, s * 0.04); ctx.fillStyle = '#d9a400'; ctx.fill();
    ctx.strokeStyle = '#d9a400'; ctx.lineWidth = s * 0.04; ctx.beginPath(); ctx.arc(cx, cy - s * 0.12, s * 0.08, Math.PI, 0); ctx.stroke();
  } else {
    for (var k = 0; k < 3; k++) {
      var g = t * 2 + k * 2.1;
      ctx.fillStyle = '#fff'; ctx.font = (s * 0.22) + 'px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('✦', cx + Math.cos(g) * s * 0.3, y + s * 0.4 + Math.sin(g) * s * 0.2);
    }
  }
}

function veVatPham(ctx, v, kh, t) {
  var s = kh.o, x = kh.x + v.ix * s + s / 2, y = kh.y + v.iy * s + s / 2 + Math.sin(t * 4 + v.ix) * s * 0.05;
  var dl = VAT_PHAM[v.loai];
  var sc = Math.min(1, v.tuoi * 4);
  if (v.loai === 'xu') {
    var rx = s * 0.22 * Math.abs(Math.cos(t * 3 + v.ix));
    hinhElip(ctx, x, y, Math.max(s * 0.04, rx) * sc, s * 0.22 * sc, '#ffd23f', '#c99400', s * 0.03);
    return;
  }
  hinhTronVien(ctx, x, y, s * 0.38 * sc, dl.mau, '#fff', s * 0.05);
  hinhTronVien(ctx, x - s * 0.12, y - s * 0.14, s * 0.08 * sc, 'rgba(255,255,255,0.5)');
  ctx.font = Math.round(s * 0.42 * sc) + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(dl.icon, x, y + s * 0.02);
}

function veBom(ctx, b, kh, t) {
  var s = kh.o, x = kh.x + b.px * s + s / 2, y = kh.y + b.py * s + s / 2;
  var nhanh = b.dieuKhien ? 3 : 4 + (CB.BOM_HEN_GIO - Math.max(0, b.t)) * 6;
  var sc = 1 + Math.sin(b.tuoi * nhanh) * 0.07;
  var r = s * 0.33 * sc;
  hinhElip(ctx, x, y + s * 0.33, s * 0.25, s * 0.07, 'rgba(0,0,0,0.25)');
  var mauBom = b.phe === 'quai' ? '#6b1f6b' : '#26283a';
  if (b.t < 0.6 && !b.dieuKhien && Math.floor(b.tuoi * 14) % 2) mauBom = '#d23a3a';
  hinhTronVien(ctx, x, y + s * 0.03, r, mauBom, '#0e0f18', s * 0.03);
  hinhTronVien(ctx, x - r * 0.35, y - r * 0.3, r * 0.22, 'rgba(255,255,255,0.45)');
  if (b.dieuKhien) { ctx.strokeStyle = '#ff3b3b'; ctx.lineWidth = s * 0.05; ctx.beginPath(); ctx.arc(x, y + s * 0.03, r * 0.6, 0, Math.PI * 2); ctx.stroke(); }
  // mắt nhỏ dễ thương
  hinhTronVien(ctx, x - r * 0.3, y + r * 0.1, r * 0.12, '#fff'); hinhTronVien(ctx, x + r * 0.3, y + r * 0.1, r * 0.12, '#fff');
  // ngòi + tia lửa
  ctx.strokeStyle = '#8b6a3a'; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x + r * 0.5, y - r * 0.7); ctx.quadraticCurveTo(x + r * 0.8, y - r * 1.2, x + r * 1.0, y - r * 1.05); ctx.stroke();
  var tl = s * (0.1 + 0.05 * Math.sin(t * 30));
  ctx.fillStyle = '#ffde59'; ctx.beginPath();
  for (var i = 0; i < 10; i++) { var g = i * Math.PI / 5, rr = i % 2 ? tl * 0.4 : tl; ctx.lineTo(x + r * 1.0 + Math.cos(g) * rr, y - r * 1.05 + Math.sin(g) * rr); }
  ctx.fill();
}

function veLua(ctx, S, kh) {
  var s = kh.o;
  S.canhBao.forEach(function (c) {
    ctx.fillStyle = 'rgba(255,40,40,' + (0.2 + 0.25 * (Math.floor(c.t * 8) % 2)) + ')';
    ctx.fillRect(kh.x + c.x * s + 2, kh.y + c.y * s + 2, s - 4, s - 4);
  });
  S.lua.forEach(function (f) {
    var x = kh.x + f.x * s + s / 2, y = kh.y + f.y * s + s / 2;
    var a = Math.min(1, f.t / 0.2), d = s * (0.32 + 0.1 * a);
    var quai = f.phe === 'quai';
    var ngoai = quai ? '#b02cff' : '#ff6a00', giua = quai ? '#ff7af0' : '#ffb000', trong = '#fff7c0';
    ctx.globalAlpha = 0.95;
    [[ngoai, 1], [giua, 0.68], [trong, 0.36]].forEach(function (l) {
      ctx.fillStyle = l[0];
      var w = d * l[1];
      if (f.k === 'tam') { ctx.beginPath(); ctx.arc(x, y, w * 1.15, 0, Math.PI * 2); ctx.fill(); }
      else if (f.k === 'ngang') { hcnBo(ctx, x - s / 2 - 1, y - w, s + 2, w * 2, w * 0.9); ctx.fill(); }
      else { hcnBo(ctx, x - w, y - s / 2 - 1, w * 2, s + 2, w * 0.9); ctx.fill(); }
    });
    ctx.globalAlpha = 1;
  });
}

function veDan(ctx, d, kh, t) {
  var s = kh.o, x = kh.x + d.x * s + s / 2, y = kh.y + d.y * s + s / 2;
  hinhTronVien(ctx, x, y, s * 0.17, '#ffffff', '#9fc4e6', s * 0.03);
  hinhTronVien(ctx, x - s * 0.05, y - s * 0.05, s * 0.05, '#e6f3ff');
}

// ---------------- Hiệu ứng (sao, khói, chữ) ----------------
function themHieuUng(kieu, x, y, tuyChon) {
  tuyChon = tuyChon || {};
  var so = kieu === 'sao' ? (tuyChon.so || 8) : kieu === 'khoi' ? (tuyChon.so || 5) : 1;
  for (var i = 0; i < so; i++) {
    var g = Math.random() * Math.PI * 2, v = 1 + Math.random() * 2.5;
    HieuUng.push({
      kieu: kieu, x: x, y: y, vx: Math.cos(g) * v * (kieu === 'chu' ? 0 : 1), vy: Math.sin(g) * v * (kieu === 'chu' ? 0 : 1) - (kieu === 'chu' ? 1.2 : 0),
      t: 0, song: kieu === 'chu' ? 1.1 : 0.5 + Math.random() * 0.4, mau: tuyChon.mau || ['#ffe14d', '#ff6fb0', '#6fe0ff', '#9dff6f'][i % 4],
      chu: tuyChon.chu || '', co: tuyChon.co || 1
    });
  }
}
function capNhatHieuUng(dt) {
  for (var i = 0; i < HieuUng.length; i++) {
    var h = HieuUng[i];
    h.t += dt; h.x += h.vx * dt; h.y += h.vy * dt;
    if (h.kieu !== 'chu') { h.vx *= 0.92; h.vy *= 0.92; }
  }
  HieuUng = HieuUng.filter(function (h) { return h.t < h.song; });
}
function veHieuUng(ctx, kh) {
  var s = kh.o;
  HieuUng.forEach(function (h) {
    var x = kh.x + h.x * s + s / 2, y = kh.y + h.y * s + s / 2, a = 1 - h.t / h.song;
    ctx.globalAlpha = Math.max(0, a);
    if (h.kieu === 'sao') {
      ctx.fillStyle = h.mau; ctx.beginPath();
      var r = s * 0.13 * (0.5 + a);
      for (var i = 0; i < 10; i++) { var g = i * Math.PI / 5 + h.t * 4, rr = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(g) * rr, y + Math.sin(g) * rr); }
      ctx.fill();
    } else if (h.kieu === 'khoi') {
      hinhTronVien(ctx, x, y, s * (0.15 + (1 - a) * 0.25), 'rgba(240,240,240,0.8)');
    } else if (h.kieu === 'chu') {
      ctx.font = 'bold ' + Math.round(s * 0.42 * h.co) + 'px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.lineWidth = s * 0.08; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeText(h.chu, x, y);
      ctx.fillStyle = h.mau; ctx.fillText(h.chu, x, y);
    }
  });
  ctx.globalAlpha = 1;
}

// ---------------- Vẽ cả trận ----------------
function veTran(ctx, S, kh, rong, cao) {
  var mauTG = THE_GIOI[Math.max(0, Math.min(7, S.theGioi))].mau;
  ctx.fillStyle = mauTG.nen; ctx.fillRect(0, 0, rong, cao);
  if (S.theGioi === 7) { // sao lấp lánh cho Vũ Trụ
    for (var i = 0; i < 60; i++) { var sx = (i * 97.3) % rong, sy = (i * 53.7) % cao; ctx.fillStyle = 'rgba(255,255,255,' + (0.3 + 0.3 * Math.sin(S.t * 2 + i)) + ')'; ctx.fillRect(sx, sy, 2, 2); }
  }
  var s = kh.o, t = S.t;
  veBanDo(ctx, S, kh, mauTG);
  S.vp.forEach(function (v) { veVatPham(ctx, v, kh, t); });
  S.bom.forEach(function (b) { veBom(ctx, b, kh, t); });
  veLua(ctx, S, kh);
  // Sắp xếp theo y để vẽ chồng đúng
  var ds = [];
  S.quai.forEach(function (m) { ds.push({ y: m.y, l: 'q', o: m }); });
  if (S.trum) ds.push({ y: S.trum.y, l: 't', o: S.trum });
  S.nguoi.forEach(function (p) { ds.push({ y: p.y, l: 'n', o: p }); });
  ds.sort(function (a, b) { return a.y - b.y; });
  ds.forEach(function (d) {
    var e = d.o, x = kh.x + e.x * s + s / 2, y = kh.y + e.y * s + s / 2;
    if (d.l === 'q') {
      var dl = QUAI[e.loai];
      ctx.save();
      if (e.chet) { var a = 1 - e.tChet / 0.6; ctx.globalAlpha = Math.max(0, a); ctx.translate(x, y); ctx.scale(1 + (1 - a), Math.max(0.05, a)); ctx.translate(-x, -y); }
      else if (e.batTu > 0 && Math.floor(e.batTu * 12) % 2) ctx.globalAlpha = 0.4;
      if (S.dongBang > 0 && !e.chet) { hinhTronVien(ctx, x, y, s * 0.45, 'rgba(160,220,255,0.5)'); }
      var rungX = e.dangGong > 0 ? Math.sin(t * 60) * s * 0.05 : 0;
      veQuai(ctx, dl.hinh, dl.mau, x + rungX, y, s, e.huong, e.pha, { nho: dl.nho, mau: e.mau, mauMax: e.mauMax });
      ctx.restore();
      if (e.dangGong > 0 && !e.chet) { // dấu ! báo sắp lao
        ctx.font = 'bold ' + Math.round(s * 0.55) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = s * 0.08; ctx.lineJoin = 'round'; ctx.strokeStyle = '#fff'; ctx.strokeText('!', x, y - s * 0.62); ctx.fillStyle = '#e23b3b'; ctx.fillText('!', x, y - s * 0.62);
      }
    } else if (d.l === 't') {
      var tr = TRUM[e.chiSo];
      ctx.save();
      if (e.chet) { var a2 = 1 - Math.min(1, e.tChet / 1.2); ctx.globalAlpha = a2; }
      else if (e.batTu > 0 && Math.floor(e.batTu * 12) % 2) ctx.globalAlpha = 0.45;
      if (e.giaiDoan === 2 && !e.chet) hinhTronVien(ctx, x, y, s * 0.85, 'rgba(255,60,60,' + (0.15 + 0.1 * Math.sin(t * 8)) + ')');
      veQuai(ctx, tr.hinh, tr.mau, x + (e.dangGong > 0 ? Math.sin(t * 60) * s * 0.06 : 0), y - s * 0.15, s * 1.7, e.huong, t, { trum: true });
      ctx.restore();
    } else {
      var nv = nhanVatTheoId(e.nv);
      ctx.save();
      if (!e.song) { var a3 = Math.max(0, 1 - e.tChet / 1.0); ctx.globalAlpha = a3; ctx.translate(x, y); ctx.rotate(e.tChet * 6); ctx.translate(-x, -y); }
      else if (e.batTu > 0 && Math.floor(e.batTu * 10) % 2) ctx.globalAlpha = 0.35;
      if (e.vaoCua) { ctx.translate(x, y); var sc = Math.max(0.05, S.demKetThuc / 0.8); ctx.scale(sc, sc); ctx.translate(-x, -y); }
      if (e.khien > 0) { ctx.strokeStyle = 'rgba(90,160,255,' + (0.5 + 0.3 * Math.sin(t * 10)) + ')'; ctx.lineWidth = s * 0.06; ctx.beginPath(); ctx.arc(x, y, s * 0.48, 0, Math.PI * 2); ctx.stroke(); }
      veNhanVat(ctx, nv, x, y, s, e.huong, e.buoc, { mauDoi: S.kieu !== 'phieuLuu' ? e.mau : null });
      ctx.restore();
      if (S.kieu !== 'phieuLuu' && e.song) { // tên trên đầu
        ctx.font = 'bold ' + Math.round(s * 0.26) + 'px system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
        ctx.lineWidth = 3; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.strokeText(e.ten, x, y - s * 0.45); ctx.fillStyle = e.mau; ctx.fillText(e.ten, x, y - s * 0.45);
      }
    }
  });
  S.dan.forEach(function (d) { veDan(ctx, d, kh, t); });
  veHieuUng(ctx, kh);
  // Thanh máu trùm
  if (S.trum && !S.trum.chet) {
    var tr2 = S.trum, w = Math.min(rong * 0.6, s * 7), bx = (rong - w) / 2, by = kh.y - s * 0.55;
    if (by < 4) by = kh.y + 4;
    hcnBo(ctx, bx - 3, by - 3, w + 6, s * 0.32 + 6, 8); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    hcnBo(ctx, bx, by, w * tr2.mau / tr2.mauMax, s * 0.32, 6); ctx.fillStyle = tr2.giaiDoan === 2 ? '#ff3b3b' : '#ff9f1c'; ctx.fill();
    ctx.font = 'bold ' + Math.round(s * 0.26) + 'px system-ui,sans-serif'; ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('👑 ' + TRUM[tr2.chiSo].ten, rong / 2, by + s * 0.16);
  }
}
