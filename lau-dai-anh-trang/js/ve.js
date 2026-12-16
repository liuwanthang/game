'use strict';
/* ==========================================================================
   VẼ: nền, ô gạch, hiệp sĩ, quái, trùm, đạn, HUD, bản đồ — toàn bộ bằng Canvas 2D
   ========================================================================== */
const cv = document.getElementById('cv');
let c = cv.getContext('2d'); // 'let' vì ve-dep.js tạm đổi sang canvas phụ khi vẽ sẵn lớp tĩnh
let DPR = 1, UI_TL = 1;

function doiKichThuoc() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  const W = window.innerWidth, H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  const sc = Math.min(W / (CB.NHIN_NGANG * 16), H / (CB.NHIN_DOC * 16));
  G.view.scale = sc; G.view.w = W / sc; G.view.h = H / sc;
  // điện thoại xoay ngang: chừa ~110px phía dưới để nút ảo không che nhân vật
  G.view.duoi = (laCamUng() && W > H) ? Math.min(110 / sc, G.view.h * 0.3) : 0;
  UI_TL = kep(Math.min(W, H) / 420, 0.85, 1.5);
}

/* ---------- Tiện ích màu ---------- */
function doiMau(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k < 1) { r *= k; g *= k; b *= k; } else { r += (255 - r) * (k - 1); g += (255 - g) * (k - 1); b += (255 - b) * (k - 1); }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
const bamO = (x, y) => (((x * 73856093) ^ (y * 19349663)) >>> 0) % 1000 / 1000;
function tron(x, y, r, mau) { c.fillStyle = mau; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
function elip(x, y, rx, ry, mau) { c.fillStyle = mau; c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2); c.fill(); }
function hcn(x, y, w, h, mau) { c.fillStyle = mau; c.fillRect(x, y, w, h); }
function duong(pts, mau, lw) { c.strokeStyle = mau; c.lineWidth = lw || 1; c.beginPath(); c.moveTo(pts[0], pts[1]); for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]); c.stroke(); }
function tamGiac(x1, y1, x2, y2, x3, y3, mau) { c.fillStyle = mau; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fill(); }
function matTo(x, y, r, nhin) { tron(x, y, r, '#fff'); tron(x + (nhin || 0) * r * 0.35, y, r * 0.55, '#1a1a2a'); }

/* ---------- Khung hình chính ---------- */
function veKhung() {
  const W = cv.width, H = cv.height;
  c.setTransform(1, 0, 0, 1, 0, 0);
  if (!G.phong || G.trangThai === 'tieuDe') { veManTieuDe(W, H); return; }
  const p = G.phong, V = VUNG[Math.min(p.z, 7)];
  veNenTroi(W, H, p, V);
  const sc = G.view.scale * DPR;
  let rx = 0, ry = 0;
  if (G.rung > 0) { rx = ngau(-1, 1) * G.rung * 6; ry = ngau(-1, 1) * G.rung * 6; }
  const ox = Math.round((-G.cam.x + rx) * sc), oy = Math.round((-G.cam.y + ry) * sc);
  c.setTransform(sc, 0, 0, sc, ox, oy);
  const x0 = Math.max(0, Math.floor(G.cam.x / 16) - 1), y0 = Math.max(0, Math.floor(G.cam.y / 16) - 1);
  const x1 = Math.min(p.W - 1, Math.ceil((G.cam.x + G.view.w) / 16) + 1), y1 = Math.min(p.H - 1, Math.ceil((G.cam.y + G.view.h) / 16) + 1);
  // lớp tĩnh vẽ sẵn: tường sau, ô gạch, đồ trang trí (js/ve-dep.js)
  c.drawImage(layLopTinh(p, V), 0, 0, p.W * 16, p.H * 16);
  veLuaDuoc(p, G.dongHo);
  veDoVat(p, V);
  // bóng đổ + viền tối nhẹ cho nhân vật để nổi khối
  const P = G.nguoi;
  for (const q of G.quai) if (q.ai !== 'bay' && q.ai !== 'ma' && !q.d.bayLo) veBong(q.x + q.w / 2, q.y + q.h, q.w);
  if (G.trum && !G.trum.an) veBong(G.trum.x + G.trum.w / 2, G.trum.y + G.trum.h, G.trum.w);
  if (G.trangThai !== 'chet' && P.suongTG <= 0) veBong(P.x + P.w / 2, P.y + P.h, 14);
  for (const r of G.roi) veVatRoi(r);
  c.shadowColor = 'rgba(10,6,24,0.65)'; c.shadowOffsetX = c.shadowOffsetY = Math.max(1, sc * 0.9);
  for (const q of G.quai) veQuai(q);
  if (G.trum) veTrum(G.trum);
  if (G.trangThai !== 'chet') veNguoi(P);
  c.shadowColor = 'rgba(0,0,0,0)'; c.shadowOffsetX = c.shadowOffsetY = 0;
  for (const d of G.dan) veDan(d);
  veHat();
  veNuocVaCong(p, V, x0, y0, x1, y1);
  veHatMoiTruong(p);
  // ánh sáng (lớp tối + vùng sáng)
  veAnhSang(p, ox, oy, sc, W, H);
  c.setTransform(sc, 0, 0, sc, ox, oy);
  // chữ nổi
  c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const t of G.chu) {
    c.globalAlpha = Math.max(0, 1 - t.tg / 1.1);
    c.font = `bold ${Math.round(9 * t.to)}px system-ui, sans-serif`;
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(0,0,0,0.7)'; c.strokeText(t.text, t.x, t.y);
    c.fillStyle = t.mau; c.fillText(t.text, t.x, t.y);
  }
  c.globalAlpha = 1;
  c.setTransform(1, 0, 0, 1, 0, 0);
  // viền tối quanh màn hình
  const gr = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.4, W / 2, H / 2, Math.max(W, H) * 0.75);
  gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.45)');
  c.fillStyle = gr; c.fillRect(0, 0, W, H);
  veHUD(W, H);
}

/* ---------- Nền trời & cảnh xa (thị sai) ---------- */
function veNenTroi(W, H, p, V) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, V.troi[0]); g.addColorStop(1, V.troi[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const sc = G.view.scale * DPR;
  const px = -G.cam.x * sc * 0.25, py = -G.cam.y * sc * 0.15;
  const t = G.dongHo, k = sc;
  // sao
  if (['lauDai', 'dinh', 'dien', 'vuon'].includes(V.nenVe)) {
    for (let i = 0; i < 60; i++) {
      const sx = ((bamO(i, 1) * W * 2 + px * 0.3) % W + W) % W, sy = bamO(i, 7) * H * 0.7;
      c.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 1.3 + i));
      hcn(sx, sy, 1.5 * DPR, 1.5 * DPR, '#fff');
    }
    c.globalAlpha = 1;
  }
  // mặt trăng
  if (['lauDai', 'dinh', 'dien', 'vuon', 'sach'].includes(V.nenVe)) {
    const mx = W * 0.78 + px * 0.2, my = H * 0.22 + py * 0.2, mr = 34 * k * 0.5;
    const gl = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3);
    gl.addColorStop(0, 'rgba(255,250,220,0.35)'); gl.addColorStop(1, 'rgba(255,250,220,0)');
    c.fillStyle = gl; c.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
    const manh = S ? S.manh : 0;
    tron(mx, my, mr, V.nenVe === 'dien' ? '#ffe9a0' : '#fff6d8');
    // trăng khuyết dần đầy theo số mảnh
    c.globalAlpha = 0.85; tron(mx + mr * (0.3 + manh * 0.17), my - mr * 0.15, mr * Math.max(0, 0.95 - manh * 0.12), V.troi[0]); c.globalAlpha = 1;
  }
  const den = 'rgba(0,0,0,0.35)';
  const lap = (buoc, f) => { const b = buoc * k; const s = ((px % b) + b) % b; for (let x = s - b; x < W + b; x += b) f(x); };
  switch (V.nenVe) {
    case 'lauDai':
      lap(140, x => { hcn(x, H * 0.45 + py, 50 * k, H, den); for (let i = 0; i < 4; i++) hcn(x + i * 14 * k, H * 0.45 + py - 8 * k, 8 * k, 8 * k, den); hcn(x + 70 * k, H * 0.6 + py, 70 * k, H, 'rgba(0,0,0,0.25)'); hcn(x + 15 * k, H * 0.5 + py, 8 * k, 12 * k, 'rgba(255,220,120,0.35)'); });
      break;
    case 'sach':
      lap(110, x => {
        hcn(x, 0, 70 * k, H, 'rgba(40,20,10,0.45)');
        for (let r = 0; r < 8; r++) for (let i = 0; i < 9; i++) {
          const h = (14 + bamO(i, r) * 8) * k;
          hcn(x + (4 + i * 7) * k, (r * 40 + 36) * k - h + py, 5 * k, h, ['rgba(160,60,50,0.4)', 'rgba(60,90,150,0.4)', 'rgba(70,120,60,0.4)', 'rgba(180,150,70,0.4)'][(i + r) % 4]);
        }
      });
      break;
    case 'hang': case 'ho':
      lap(90, x => { tamGiac(x, 0, x + 30 * k, 0, x + 15 * k, (40 + bamO(x | 0, 2) * 30) * k + py * 0.5, den); tamGiac(x + 45 * k, 0, x + 60 * k, 0, x + 52 * k, 26 * k, 'rgba(0,0,0,0.25)'); });
      lap(170, x => { c.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2 + x); tamGiac(x, H * 0.85 + py, x + 10 * k, H * 0.7 + py, x + 20 * k, H * 0.85 + py, V.nenVe === 'ho' ? '#6fe0d0' : '#b08cff'); c.globalAlpha = 1; });
      if (V.nenVe === 'ho') for (let i = 0; i < 14; i++) { const bx = (bamO(i, 3) * W + px * 0.5) % W, by = H - ((t * 30 + bamO(i, 4) * H) % H); c.globalAlpha = 0.35; tron((bx + W) % W, by, 3 * k * 0.5, '#bff'); c.globalAlpha = 1; }
      break;
    case 'vuon':
      lap(120, x => { for (let i = 0; i < 6; i++) { const yy = i * 22 * k + py; tron(x + Math.sin(t + i + x) * 4 * k, yy, 7 * k, 'rgba(20,60,25,0.55)'); } hcn(x - 1, 0, 2 * k, H * 0.6, 'rgba(20,60,25,0.5)'); tron(x + 50 * k, H * 0.8 + py, 18 * k, 'rgba(255,120,170,0.18)'); });
      break;
    case 'dongHo':
      lap(200, x => { veBanhRangNen(x + 60 * k, H * 0.45 + py, 50 * k, t * 0.3, 'rgba(0,0,0,0.3)'); veBanhRangNen(x + 140 * k, H * 0.75 + py, 32 * k, -t * 0.5, 'rgba(0,0,0,0.25)'); });
      break;
    case 'dinh':
      lap(160, x => { elip(x + 40 * k, H * 0.7 + py, 60 * k, 14 * k, 'rgba(255,255,255,0.08)'); elip(x + 110 * k, H * 0.85 + py, 70 * k, 16 * k, 'rgba(255,255,255,0.06)'); });
      break;
    case 'dien':
      lap(130, x => { hcn(x, 0, 22 * k, H, 'rgba(0,0,0,0.3)'); hcn(x + 50 * k, H * 0.1 + py, 24 * k, 60 * k, 'rgba(160,40,60,0.35)'); tamGiac(x + 50 * k, H * 0.1 + py + 60 * k, x + 74 * k, H * 0.1 + py + 60 * k, x + 62 * k, H * 0.1 + py + 72 * k, 'rgba(160,40,60,0.35)'); });
      break;
  }
}
function veBanhRangNen(x, y, r, g, mau) {
  c.save(); c.translate(x, y); c.rotate(g); c.fillStyle = mau;
  c.beginPath(); c.arc(0, 0, r * 0.8, 0, Math.PI * 2); c.fill();
  for (let i = 0; i < 10; i++) { c.rotate(Math.PI / 5); c.fillRect(-r * 0.12, -r, r * 0.24, r * 0.3); }
  c.restore();
}
function veNuocVaCong(p, V, x0, y0, x1, y1) {
  const t = G.dongHo;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const v = p.t[y * p.W + x], X = x * 16, Y = y * 16;
    if (v === T_NUOC) {
      const mat = y > 0 && p.t[(y - 1) * p.W + x] !== T_NUOC;
      c.globalAlpha = 0.5; hcn(X, Y, 16, 16, V.nuoc); c.globalAlpha = 1;
      if (mat) { const s = Math.sin(t * 3 + x) * 1.5; c.globalAlpha = 0.8; hcn(X, Y + 1 + s, 16, 2, '#bfefff'); c.globalAlpha = 1; }
    } else if (v === T_CONG) {
      const d = p.congO.get(y * p.W + x);
      if (d) veCong(d.gate.kieu, X, Y, x, y, t);
    }
  }
  // cửa phòng trùm đang khoá
  if (G.khoaCua) for (const k of G.khoaCua) {
    hcn(k.x * 16, k.y * 16, 16, 16, '#2a2a34');
    for (let i = 0; i < 3; i++) hcn(k.x * 16 + 2 + i * 5, k.y * 16, 2.5, 16, '#8a8a9a');
    hcn(k.x * 16, k.y * 16 + 7, 16, 2, '#8a8a9a');
  }
}
function veCong(kieu, X, Y, x, y, t) {
  switch (kieu) {
    case 'da':
      hcn(X, Y, 16, 16, '#7a6a5a'); hcn(X + 1, Y + 1, 14, 14, '#9a8a76');
      duong([X + 3, Y + 2, X + 7, Y + 8, X + 5, Y + 14], '#3a2a20', 1.2); duong([X + 7, Y + 8, X + 13, Y + 10], '#3a2a20', 1);
      break;
    case 'gio':
      c.globalAlpha = 0.25; hcn(X, Y, 16, 16, '#bfe8ff'); c.globalAlpha = 0.85;
      for (let i = 0; i < 2; i++) { const yy = Y + ((t * 60 + i * 8 + x * 5) % 16); duong([X, yy, X + 6, yy - 2, X + 12, yy, X + 16, yy - 1], '#e8f8ff', 1.2); }
      c.globalAlpha = 1; break;
    case 'thac':
      c.globalAlpha = S.kn.lan ? 0.35 : 0.75; hcn(X, Y, 16, 16, '#3a9ae0');
      for (let i = 0; i < 4; i++) { const yy = Y + ((t * 120 + i * 13 + x * 7) % 16); hcn(X + i * 4 + 1, yy, 1.5, 5, '#dff6ff'); }
      c.globalAlpha = 1; break;
    case 'song':
      for (let i = 0; i < 3; i++) hcn(X + 2 + i * 5, Y, 2.5, 16, '#5a5a6a');
      hcn(X, Y + 2, 16, 2, '#7a7a8a'); hcn(X, Y + 12, 16, 2, '#7a7a8a');
      break;
    case 'an': {
      const mo = S.manh >= 7;
      c.globalAlpha = mo ? 0.25 : 0.7 + 0.2 * Math.sin(t * 3); hcn(X, Y, 16, 16, '#7a3ac8');
      c.globalAlpha = 1; if ((x + y) % 2 === 0) { tron(X + 8, Y + 8, 4, '#ffe08a'); tron(X + 10, Y + 7, 3.5, '#7a3ac8'); }
      break;
    }
  }
}

/* ---------- Đồ vật trong phòng: tượng, mèo buôn, rương, vòng móc ---------- */
function veDoVat(p, V) {
  const t = G.dongHo, P = G.nguoi;
  if (p.tuong) {
    const x = p.tuong.x, y = p.tuong.y;
    hcn(x - 12, y - 8, 24, 8, '#8a8aa0'); hcn(x - 9, y - 12, 18, 4, '#a0a0b8');
    hcn(x - 4, y - 34, 8, 22, '#c8c8dc');
    tron(x, y - 38, 5, '#d8d8ec');
    const sang = 0.5 + 0.3 * Math.sin(t * 2);
    c.globalAlpha = sang * 0.6; tron(x, y - 50, 16, '#bfe8ff'); c.globalAlpha = 1;
    tron(x, y - 50, 8, '#fff6c0'); tron(x + 3.5, y - 52, 7, '#c8c8dc');
    if (Math.abs(P.x + P.w / 2 - x) < 22 && Math.abs(P.y + P.h - y) < 30) veNhacNut(x, y - 66, '↑ Tượng Trăng');
  }
  if (p.meo) {
    const x = p.meo.x, y = p.meo.y;
    hcn(x - 26, y - 14, 52, 14, '#7a4a2a'); hcn(x - 28, y - 16, 56, 3, '#a06a3a');
    hcn(x - 24, y - 40, 3, 26, '#5a3a20'); hcn(x + 21, y - 40, 3, 26, '#5a3a20');
    hcn(x - 28, y - 46, 56, 7, '#c84a3a'); for (let i = 0; i < 7; i++) hcn(x - 28 + i * 8, y - 46, 4, 7, '#f0e0c0');
    const nh = Math.sin(t * 2) * 1;
    elip(x, y - 22 + nh, 9, 8, '#f0a040');
    tron(x, y - 31 + nh, 7, '#f0a040');
    tamGiac(x - 7, y - 34 + nh, x - 2, y - 37 + nh, x - 6, y - 43 + nh, '#f0a040');
    tamGiac(x + 7, y - 34 + nh, x + 2, y - 37 + nh, x + 6, y - 43 + nh, '#f0a040');
    tron(x - 2.5, y - 32 + nh, 1.3, '#1a1a1a'); tron(x + 2.5, y - 32 + nh, 1.3, '#1a1a1a');
    hcn(x - 8, y - 42 + nh, 16, 3, '#3a2a6a'); hcn(x - 5, y - 48 + nh, 10, 6, '#3a2a6a');
    tron(x - 16, y - 20, 3, '#ff6a8a'); tron(x + 15, y - 20, 3, '#6ad0ff'); tron(x + 9, y - 19, 2.5, '#ffe66a');
    if (Math.abs(P.x + P.w / 2 - x) < 26 && Math.abs(P.y + P.h - y) < 30) veNhacNut(x, y - 58, '↑ Mua đồ');
  }
  if (G.ruong) {
    const r = G.ruong, x = r.x, y = r.y;
    hcn(x, y + 5, 20, 11, '#8a5a2a'); hcn(x, y + 9, 20, 2, '#d8a040');
    if (r.mo) { hcn(x, y - 1, 20, 4, '#6a4a20'); c.globalAlpha = 0.5; tron(x + 10, y + 4, 8, '#fff6a0'); c.globalAlpha = 1; }
    else {
      hcn(x, y, 20, 6, '#a06a30'); hcn(x, y, 20, 1.5, '#d8a040');
      hcn(x + 8, y + 4, 4, 5, '#ffd25a');
      c.globalAlpha = 0.3 + 0.3 * Math.sin(t * 4); tron(x + 10, y + 6, 12, '#fff6a0'); c.globalAlpha = 1;
    }
  }
  for (const v of p.vong) {
    c.globalAlpha = 0.3 + 0.2 * Math.sin(t * 3); tron(v.x, v.y, 10, '#ffe66a'); c.globalAlpha = 1;
    c.strokeStyle = '#ffd25a'; c.lineWidth = 2.5; c.beginPath(); c.arc(v.x, v.y, 6, 0, Math.PI * 2); c.stroke();
    hcn(v.x - 1, v.y - 14, 2, 8, '#8a7a5a');
  }
}
function veNhacNut(x, y, text) {
  c.font = 'bold 7px system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width + 8;
  c.globalAlpha = 0.8; hcn(x - w / 2, y - 6, w, 12, '#1a1a2a'); c.globalAlpha = 1;
  c.fillStyle = '#fff'; c.fillText(text, x, y + 0.5);
}

/* ---------- Hiệp sĩ ---------- */
function veNguoi(P) {
  const t = G.dongHo;
  if (P.batTu > 0 && Math.floor(t * 20) % 2 === 0 && P.suongTG <= 0) return;
  const x = P.x + P.w / 2, y = P.y, h = P.huong;
  if (P.moc) duong([x, y + 8, P.moc.v.x, P.moc.v.y], '#d8c070', 1.5);
  if (P.suongTG > 0) {
    c.globalAlpha = 0.55;
    for (let i = 0; i < 6; i++) tron(x + Math.sin(t * 6 + i) * 5, y + 4 + i * 3, 5 - i * 0.3, '#cfe6ff');
    c.globalAlpha = 1; tron(x - 2, y + 8, 1.2, '#2a3a6a'); tron(x + 2, y + 8, 1.2, '#2a3a6a');
    return;
  }
  if (P.luotTG > 0) { c.globalAlpha = 0.3; veThanNguoi(x - h * 10, y, h, 0, false); veThanNguoi(x - h * 20, y, h, 0, false); c.globalAlpha = 1; }
  const buoc = P.matDat && Math.abs(P.vx) > 20 ? Math.sin(P.buoc * 0.25) : 0;
  veThanNguoi(x, y, h, buoc, true);
  if (P.khien > 0) for (let i = 0; i < 3; i++) {
    const g = P.khienGoc + i * Math.PI * 2 / 3;
    c.globalAlpha = 0.4; tron(x + Math.cos(g) * 30, y + 11 + Math.sin(g) * 30, 8, '#9fd8ff'); c.globalAlpha = 1;
    tron(x + Math.cos(g) * 30, y + 11 + Math.sin(g) * 30, 4.5, '#e8f8ff');
  }
}
function veThanNguoi(x, y, h, buoc, day) {
  const P = G.nguoi, t = G.dongHo;
  const dung = P.matDat && Math.abs(P.vx) < 20;
  const tho = dung ? Math.sin(t * 3) * 0.5 : 0;
  y += tho;
  const vien = 'rgba(20,14,40,0.9)';
  // áo choàng bay theo tốc độ
  const bay = Math.min(7, Math.abs(P.vx) / 25) + Math.sin(t * 6) * 0.8 + (P.vy < -50 ? 2 : 0);
  const gc = c.createLinearGradient(x, y + 8, x - h * 8, y + 22); gc.addColorStop(0, '#c03a7a'); gc.addColorStop(1, '#5a1840');
  c.fillStyle = gc; c.beginPath(); c.moveTo(x - h * 1, y + 8);
  c.quadraticCurveTo(x - h * (5 + bay * 0.6), y + 14, x - h * (6 + bay), y + 21 + Math.sin(t * 8) * 0.8);
  c.lineTo(x - h * 0.5, y + 19); c.closePath(); c.fill();
  // chân + ủng
  const c1 = buoc * 2.2, c2 = -buoc * 2.2;
  hcn(x - 4 + c1, y + 16, 3, 4, '#2a2a5a'); hcn(x + 1 + c2, y + 16, 3, 4, '#2a2a5a');
  hcn(x - 4.5 + c1, y + 19.5, 4, 2.5, '#5a3218'); hcn(x + 0.5 + c2, y + 19.5, 4, 2.5, '#5a3218');
  hcn(x - 4.5 + c1, y + 19.5, 4, 0.8, '#8a5a30'); hcn(x + 0.5 + c2, y + 19.5, 4, 0.8, '#8a5a30');
  // thân áo xanh có huy hiệu trăng
  const ga = c.createLinearGradient(x - 5, 0, x + 5, 0); ga.addColorStop(0, '#5a8af0'); ga.addColorStop(1, '#2a4ab0');
  c.fillStyle = ga; c.beginPath(); c.moveTo(x - 5, y + 9); c.lineTo(x + 5, y + 9); c.lineTo(x + 5.5, y + 17); c.lineTo(x - 5.5, y + 17); c.closePath(); c.fill();
  c.strokeStyle = vien; c.lineWidth = 0.7; c.stroke();
  tron(x + h * 0.8, y + 12, 1.8, '#ffe07a'); tron(x + h * 1.5, y + 11.6, 1.5, '#3a6ad8');
  hcn(x - 5.5, y + 15, 11, 1.8, '#6a3a1a'); hcn(x - 1, y + 14.8, 2.2, 2.2, '#ffd25a');
  elip(x - h * 3.5, y + 9.5, 2.6, 1.8, '#c8ccd8');
  // đầu
  tron(x, y + 5, 5, '#ffdcc0');
  c.strokeStyle = vien; c.lineWidth = 0.7; c.beginPath(); c.arc(x, y + 5, 5, 0.2, Math.PI - 0.2); c.stroke();
  tron(x + h * 3, y + 7, 1.2, 'rgba(255,120,120,0.45)');
  const chop = (t % 3.3) < 0.12;
  if (chop) hcn(x + h * 2 - 1, y + 5.8, 2, 0.6, '#1a1a2a');
  else { tron(x + h * 2, y + 5.6, 1.15, '#1a1a2a'); tron(x + h * 2.3, y + 5.2, 0.4, '#fff'); }
  // mũ sắt
  const gm = c.createLinearGradient(0, y - 2, 0, y + 5); gm.addColorStop(0, '#f0f2f8'); gm.addColorStop(1, '#8a90a4');
  c.fillStyle = gm; c.beginPath(); c.arc(x, y + 4, 5.7, Math.PI, 0); c.lineTo(x + 5.7, y + 5); c.lineTo(x - 5.7, y + 5); c.closePath(); c.fill();
  c.strokeStyle = vien; c.lineWidth = 0.7; c.stroke();
  hcn(x - 5.7, y + 3.4, 11.4, 1.6, '#6a7086'); hcn(x - 3, y - 1, 2, 1, 'rgba(255,255,255,0.8)');
  // chùm lông mũ
  const lp = Math.sin(t * 5) * 0.8 + Math.min(3, Math.abs(P.vx) / 50);
  c.fillStyle = '#ffb02a'; c.beginPath(); c.moveTo(x - h * 0.5, y - 1.5); c.quadraticCurveTo(x - h * (5 + lp), y - 6, x - h * (9 + lp), y + 0.5); c.quadraticCurveTo(x - h * 5, y - 1.5, x - h * 2, y + 0.5); c.fill();
  c.fillStyle = '#ffe07a'; c.beginPath(); c.moveTo(x - h * 0.5, y - 1.5); c.quadraticCurveTo(x - h * (4 + lp), y - 4.5, x - h * (7 + lp), y - 0.5); c.lineTo(x - h * 2, y); c.fill();
  if (!day) return;
  // kiếm
  const vk = DO[S.mac.vk];
  if (P.danhTG > 0) {
    const tien = 1 - P.danhTG / P.danhTong, tam = CS.tam;
    c.save(); c.translate(x, y + 11);
    let g0, g1;
    if (P.danhKieu === 'len') { g0 = h > 0 ? -0.2 : Math.PI + 0.2; g1 = -Math.PI / 2 - h * 0.9; }
    else if (P.danhKieu === 'xuong') { g0 = h > 0 ? 0.2 : Math.PI - 0.2; g1 = Math.PI / 2 + h * 0.9; }
    else { g0 = h > 0 ? -1.3 : Math.PI + 1.3; g1 = h > 0 ? 0.9 : Math.PI - 0.9; }
    const g = g0 + (g1 - g0) * Math.min(1, tien * 1.6);
    if (tien < 0.75) { c.globalAlpha = 0.35 * (1 - tien); c.strokeStyle = vk.hieuUng === 'chay' ? '#ff9a3a' : vk.hieuUng === 'cham' ? '#9fe8ff' : '#ffffff'; c.lineWidth = 6; c.beginPath(); c.arc(0, 0, tam * 0.8, Math.min(g0, g), Math.max(g0, g)); c.stroke(); c.globalAlpha = 1; }
    c.rotate(g); veLuoiKiem(tam, vk); c.restore();
  } else {
    c.save(); c.translate(x + h * 5, y + 14); c.rotate(h > 0 ? -0.5 : Math.PI + 0.5); veLuoiKiem(14, vk); c.restore();
  }
}
function veLuoiKiem(dai, vk) {
  const mau = { kiemGo: '#b08a5a', daoGam: '#d8dce8', riuChien: '#a0a4b0', kiemLua: '#ff8a4a', kiemBang: '#9fe8ff', kiemTrang: '#fff6c0', kiemBac: '#e8ecf8' }[S.mac.vk] || '#d8dce8';
  hcn(0, -1, 4, 2, '#6a4a2a'); hcn(4, -3, 2, 6, '#d8b040');
  hcn(6, -1.5, dai - 8, 3, mau);
  tamGiac(dai - 2, -1.5, dai - 2, 1.5, dai + 2, 0, mau);
  if (S.mac.vk === 'riuChien') { c.fillStyle = mau; c.beginPath(); c.arc(dai - 6, 0, 6, -1.6, 1.6); c.fill(); }
  if (S.mac.vk === 'giaoDai') tamGiac(dai - 4, -4, dai - 4, 4, dai + 4, 0, '#e8ecf8');
}

/* ---------- Quái ---------- */
function veQuai(q) {
  const f = q.flash > 0;
  const m1 = f ? '#ffffff' : q.d.c1, m2 = f ? '#ffffff' : q.d.c2;
  const x = q.x, y = q.y, w = q.w, h = q.h, cx = x + w / 2, cy = y + h / 2, t = G.dongHo + q.pha, hg = q.huong;
  if (q.cham > 0) { c.globalAlpha = 0.3; tron(cx, cy, Math.max(w, h) * 0.7, '#9fe8ff'); c.globalAlpha = 1; }
  if (q.chay > 0 && Math.random() < 0.3) G.hat.push({ x: cx + ngau(-5, 5), y: y + 2, vx: 0, vy: -30, mau: '#ff8a3a', song: 0.4, tg: 0, r: 2 });
  if (q.tt === 'gong') { c.globalAlpha = 0.5; tron(cx, cy, Math.max(w, h) * 0.8, '#ff4a4a'); c.globalAlpha = 1; }
  switch (q.d.ve) {
    case 'slime': { const s = Math.sin(t * 6) * 1.5; elip(cx, y + h - 5 + s / 2, w / 2 + s, h / 2 - s / 2 + 1, m1); elip(cx - 2, y + h - 8, 3, 2, 'rgba(255,255,255,0.5)'); matTo(cx - 3 + hg, y + h - 6, 2, hg); matTo(cx + 3 + hg, y + h - 6, 2, hg); break; }
    case 'doi': { const v = Math.sin(t * 14) * 5; tamGiac(cx, cy, cx - 9, cy - 3 + v, cx - 5, cy + 3, m2); tamGiac(cx, cy, cx + 9, cy - 3 + v, cx + 5, cy + 3, m2); tron(cx, cy, 4.5, m1); tamGiac(cx - 3, cy - 3, cx - 1, cy - 3, cx - 2.5, cy - 7, m1); tamGiac(cx + 3, cy - 3, cx + 1, cy - 3, cx + 2.5, cy - 7, m1); tron(cx - 1.5, cy - 0.5, 1, '#ffe66a'); tron(cx + 1.5, cy - 0.5, 1, '#ffe66a'); break; }
    case 'chuot': { elip(cx, y + h - 4, 7, 4, m1); tron(cx + hg * 7, y + h - 6, 3.5, m1); tron(cx + hg * 6, y + h - 10, 2, m2); tron(cx + hg * 10, y + h - 6, 1, '#ff8aa0'); tron(cx + hg * 8, y + h - 7, 0.9, '#111'); duong([cx - hg * 7, y + h - 4, cx - hg * 12, y + h - 7 + Math.sin(t * 8) * 2], m2, 1); hcn(cx - 4, y + h - 1, 2, 1, m2); hcn(cx + 2, y + h - 1, 2, 1, m2); break; }
    case 'nam': { hcn(cx - 3, y + 6, 6, h - 6, m2); c.fillStyle = m1; c.beginPath(); c.ellipse(cx, y + 7, 8, 7, 0, Math.PI, 0); c.fill(); tron(cx - 3, y + 3, 1.5, '#fff'); tron(cx + 3, y + 4, 1.2, '#fff'); tron(cx - 1.5 + hg, y + 10, 1, '#111'); tron(cx + 1.5 + hg, y + 10, 1, '#111'); break; }
    case 'sach': { const v = Math.abs(Math.sin(t * 8)) * 5; hcn(cx - 1, cy - 5, 2, 10, m2); c.fillStyle = m1; c.beginPath(); c.moveTo(cx, cy - 5); c.lineTo(cx - 8, cy - 5 - v); c.lineTo(cx - 8, cy + 5 - v); c.lineTo(cx, cy + 5); c.fill(); c.beginPath(); c.moveTo(cx, cy - 5); c.lineTo(cx + 8, cy - 5 - v); c.lineTo(cx + 8, cy + 5 - v); c.lineTo(cx, cy + 5); c.fill(); tron(cx - 3, cy - v / 2, 1.2, '#ff4a4a'); tron(cx + 3, cy - v / 2, 1.2, '#ff4a4a'); break; }
    case 'xuong': { tron(cx, y + 4, 4, m1); tron(cx - 1.5 + hg, y + 4, 1, '#111'); tron(cx + 1.5 + hg, y + 4, 1, '#111'); hcn(cx - 1, y + 8, 2, 8, m1); for (let i = 0; i < 3; i++) hcn(cx - 4, y + 9 + i * 2.5, 8, 1, m1); const b = Math.sin(t * 6) * 2; duong([cx, y + 16, cx - 3 + b, y + h], m1, 1.5); duong([cx, y + 16, cx + 3 - b, y + h], m1, 1.5); duong([cx, y + 10, cx + hg * 6, y + 14], m1, 1.5); break; }
    case 'nen': { hcn(cx - 4, y + 8, 8, h - 8, m1); hcn(cx - 4, y + 8, 8, 2, m2); const n = Math.sin(t * 10); c.fillStyle = m2; c.beginPath(); c.moveTo(cx, y + n); c.quadraticCurveTo(cx + 4, y + 6, cx, y + 8); c.quadraticCurveTo(cx - 4, y + 6, cx, y + n); c.fill(); tron(cx - 1.5, y + 12, 1, '#2a1a1a'); tron(cx + 1.5, y + 12, 1, '#2a1a1a'); break; }
    case 'ma': { c.globalAlpha = 0.85; c.fillStyle = m1; c.beginPath(); c.arc(cx, cy - 1, 7, Math.PI, 0); for (let i = 0; i <= 4; i++) c.lineTo(cx + 7 - i * 3.5, cy + 7 + ((i % 2) ? -2 : 1) + Math.sin(t * 6 + i)); c.fill(); c.globalAlpha = 1; tron(cx - 2.5 + hg, cy - 1, 1.6, '#1a2a4a'); tron(cx + 2.5 + hg, cy - 1, 1.6, '#1a2a4a'); elip(cx + hg, cy + 3, 1.5, 1, '#1a2a4a'); break; }
    case 'bo': { c.fillStyle = m1; c.beginPath(); c.ellipse(cx, y + h - 3, w / 2, h - 3, 0, Math.PI, 0); c.fill(); duong([cx, y + 2, cx, y + h - 3], m2, 1); hcn(x, y + h - 3, w, 3, m2); tron(cx + hg * (w / 2), y + h - 4, 3, m2); tron(cx + hg * (w / 2 + 1), y + h - 5, 0.9, '#ffe66a'); for (let i = 0; i < 3; i++) hcn(x + 3 + i * 6, y + h - 1, 1.5, 2, m2); hcn(cx + hg * (w / 2 - 3) - 1, y + 2, 3, h - 4, doiMau(q.d.c1, 1.3)); break; }
    case 'golem': { hcn(x + 2, y + 6, w - 4, h - 10, m1); hcn(x + 5, y, w - 10, 8, m2 === '#ffffff' ? m2 : doiMau(q.d.c1, 1.1)); tron(cx - 3 + hg * 2, y + 4, 1.4, '#ffe66a'); tron(cx + 3 + hg * 2, y + 4, 1.4, '#ffe66a'); hcn(x, y + 8, 4, 9, m2); hcn(x + w - 4, y + 8, 4, 9, m2); hcn(x + 4, y + h - 4, 5, 4, m2); hcn(x + w - 9, y + h - 4, 5, 4, m2); break; }
    case 'nhen': { if (q.tt === 'treo') duong([cx, 0, cx, y + 2], 'rgba(255,255,255,0.5)', 0.8); for (let i = 0; i < 4; i++) { const b = Math.sin(t * 10 + i) * 1.5; duong([cx, cy, cx - 6 - i, cy - 4 + i * 3 + b, cx - 8 - i, cy + 2 + i * 2], m1, 1.2); duong([cx, cy, cx + 6 + i, cy - 4 + i * 3 - b, cx + 8 + i, cy + 2 + i * 2], m1, 1.2); } tron(cx, cy, 5, m1); tron(cx, cy - 1, 2.5, m2); tron(cx - 1.5, cy + 2, 1, '#ff4a4a'); tron(cx + 1.5, cy + 2, 1, '#ff4a4a'); break; }
    case 'cua': { elip(cx, y + h - 5, w / 2 - 2, 5, m1); const k = Math.sin(t * 5) * 2; tron(x + 2, y + 2 + k, 4, m1); tron(x + w - 2, y + 2 - k, 4, m1); hcn(x + 1, y + 1 + k, 2, 2, m2); hcn(x + w - 3, y + 1 - k, 2, 2, m2); duong([cx - 3, y + h - 9, cx - 3, y + h - 13], m1, 1); duong([cx + 3, y + h - 9, cx + 3, y + h - 13], m1, 1); tron(cx - 3, y + h - 13, 1.5, '#fff'); tron(cx + 3, y + h - 13, 1.5, '#fff'); for (let i = 0; i < 3; i++) { duong([x + 5 + i * 2, y + h - 2, x + 3 + i * 2, y + h], m2, 1); duong([x + w - 5 - i * 2, y + h - 2, x + w - 3 - i * 2, y + h], m2, 1); } break; }
    case 'ech': { elip(cx, y + h - 4, 7, 4.5, m1); elip(cx, y + h - 3, 5, 2.5, m2); tron(cx - 3, y + h - 9, 2.5, m1); tron(cx + 3, y + h - 9, 2.5, m1); tron(cx - 3, y + h - 9, 1.2, '#111'); tron(cx + 3, y + h - 9, 1.2, '#111'); hcn(x, y + h - 2, 4, 2, m1); hcn(x + w - 4, y + h - 2, 4, 2, m1); break; }
    case 'ca': { elip(cx, cy, w / 2 - 2, h / 2, m1); tamGiac(cx - hg * (w / 2 - 3), cy, cx - hg * (w / 2 + 3), cy - 5, cx - hg * (w / 2 + 3), cy + 5, m1); tron(cx + hg * 4, cy - 1, 1.5, '#fff'); tron(cx + hg * 4.5, cy - 1, 0.8, '#111'); for (let i = 0; i < 3; i++) tamGiac(cx + hg * (3 + i * 2), cy + 2, cx + hg * (4 + i * 2), cy + 4, cx + hg * (5 + i * 2), cy + 2, m2); break; }
    case 'sua': { c.globalAlpha = 0.35; tron(cx, cy, 11, m1); c.globalAlpha = 0.85; c.fillStyle = m1; c.beginPath(); c.arc(cx, cy, 7, Math.PI, 0); c.fill(); for (let i = 0; i < 4; i++) duong([cx - 5 + i * 3.3, cy, cx - 5 + i * 3.3 + Math.sin(t * 5 + i) * 2, cy + 9], m1, 1.2); c.globalAlpha = 1; tron(cx - 2, cy - 2, 1, '#fff'); tron(cx + 2, cy - 2, 1, '#fff'); break; }
    case 'hoa': { duong([cx, y + h, cx + Math.sin(t * 2) * 2, y + 8], '#3a8a3a', 3); elip(cx - 5, y + h - 4, 4, 2, '#3a8a3a'); const r = 7; for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3 + t * 0.5; tron(cx + Math.cos(g) * r, y + 8 + Math.sin(g) * r, 4, m1); } tron(cx, y + 8, 5, '#ffe66a'); const mo = q.t < 0.3 ? 3 : 1; elip(cx + hg * 1, y + 9, 3, mo, '#5a1a2a'); break; }
    case 'ong': { c.globalAlpha = 0.5; elip(cx - 2, cy - 5 + Math.sin(t * 30), 4, 2.5, '#ffffff'); elip(cx + 2, cy - 5 - Math.sin(t * 30), 4, 2.5, '#ffffff'); c.globalAlpha = 1; elip(cx, cy, 6, 4, m1); hcn(cx - 2, cy - 4, 1.5, 8, m2); hcn(cx + 1, cy - 4, 1.5, 8, m2); tamGiac(cx - hg * 6, cy - 1, cx - hg * 6, cy + 1, cx - hg * 9, cy, m2); tron(cx + hg * 4, cy - 1, 1, '#111'); break; }
    case 'tho': { elip(cx, y + h - 5, 6, 5, m1); tron(cx + hg * 4, y + h - 10, 4, m1); elip(cx + hg * 3, y + 2, 1.5, 4, m1); elip(cx + hg * 5.5, y + 2.5, 1.5, 4, m1); tron(cx + hg * 5.5, y + h - 11, 1, '#c0304a'); for (let i = 0; i < 3; i++) tamGiac(cx - hg * (1 + i * 2.5), y + h - 9, cx - hg * (3 + i * 2.5), y + h - 9, cx - hg * (2 + i * 2.5), y + h - 14, m2); break; }
    case 'linh': { hcn(cx - 4, y + 6, 8, 10, m2); hcn(cx - 4, y + 16, 3, 6, '#2a2a3a'); hcn(cx + 1, y + 16, 3, 6, '#2a2a3a'); tron(cx, y + 4, 3.5, '#f0d8c0'); hcn(cx - 3.5, y - 4, 7, 6, '#1a1a2a'); hcn(cx - 4, y + 1, 8, 1, '#d8b040'); hcn(cx + hg * 5 - 2, y + 6, 4, 12, m1); duong([cx - hg * 5, y + 18, cx - hg * 5, y - 2], '#c8ccd8', 1.5); break; }
    case 'banhRang': { c.save(); c.translate(cx, cy); c.rotate(t * 6 * hg); c.fillStyle = m1; c.beginPath(); c.arc(0, 0, 6, 0, Math.PI * 2); c.fill(); for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-1.5, -8, 3, 3); } tron(0, 0, 2.5, m2); c.restore(); tron(cx - 2, cy - 1, 1, '#fff'); tron(cx + 2, cy - 1, 1, '#fff'); break; }
    case 'cuMay': { const v = Math.sin(t * 12) * 3; elip(cx - 7, cy + v, 4, 6, m1); elip(cx + 7, cy - v, 4, 6, m1); elip(cx, cy, 7, 7, m1); tron(cx - 3, cy - 2, 3, m2); tron(cx + 3, cy - 2, 3, m2); tron(cx - 3, cy - 2, 1.2, '#111'); tron(cx + 3, cy - 2, 1.2, '#111'); tamGiac(cx - 1, cy + 1, cx + 1, cy + 1, cx, cy + 4, '#d8a040'); tamGiac(cx - 6, cy - 6, cx - 3, cy - 6, cx - 6, cy - 10, m1); tamGiac(cx + 6, cy - 6, cx + 3, cy - 6, cx + 6, cy - 10, m1); break; }
    case 'hiepSi': { hcn(cx - 5, y + 7, 10, 11, m1); hcn(cx - 4, y + 18, 3, 6, m1); hcn(cx + 1, y + 18, 3, 6, m1); hcn(cx - 4.5, y, 9, 8, doiMau(q.d.c1, 1.3)); hcn(cx - 3 + hg, y + 3, 6, 1.5, m2); hcn(cx + hg * 6 - 2.5, y + 7, 5, 11, doiMau(q.d.c1, 0.8)); tron(cx + hg * 6, y + 12, 1.5, m2); duong([cx - hg * 5, y + 16, cx - hg * 9, y + 2], '#c8c8e8', 2); break; }
    case 'mat': { for (let i = 0; i < 5; i++) duong([cx, cy, cx + Math.cos(i * 1.25 + t) * 12, cy + Math.sin(i * 1.25 + t) * 12], m1, 1.5); tron(cx, cy, 8, m1); tron(cx, cy, 6, '#f8e8f0'); const P = G.nguoi; const g = Math.atan2(P.y - cy, P.x - cx); tron(cx + Math.cos(g) * 2.5, cy + Math.sin(g) * 2.5, 3, m2); tron(cx + Math.cos(g) * 3, cy + Math.sin(g) * 3, 1.3, '#111'); break; }
    default: hcn(x, y, w, h, m1);
  }
  // thanh máu nhỏ khi đã trúng đòn
  if (q.mau < q.mauMax) { hcn(cx - 8, y - 5, 16, 2, 'rgba(0,0,0,0.6)'); hcn(cx - 8, y - 5, 16 * Math.max(0, q.mau / q.mauMax), 2, '#ff5a5a'); }
}

/* ---------- Trùm ---------- */
function veTrum(T) {
  if (T.an) return;
  const f = T.flash > 0 || (T.tt === 'chieu' && T.b === 0 && Math.floor(G.dongHo * 12) % 2 === 0 && T.chieu !== 'baySa');
  const m1 = f ? '#ffffff' : T.d.c1, m2 = f ? '#ffe0e0' : T.d.c2;
  const x = T.x, y = T.y, w = T.w, h = T.h, cx = x + w / 2, cy = y + h / 2, t = G.dongHo, hg = T.huong;
  if (T.tt === 'chet') c.globalAlpha = Math.max(0, 1 - T.t / 1.8);
  if (T.tt === 'vao') c.globalAlpha = Math.min(1, T.t / 0.8);
  switch (T.d.ve) {
    case 'buNhin': {
      duong([cx, y + 14, cx, y + h], '#6a4a2a', 3);
      hcn(cx - 11, y + 14, 22, 16, m1); for (let i = 0; i < 5; i++) duong([cx - 10 + i * 5, y + 30, cx - 11 + i * 5, y + 36], '#d6b060', 1.5);
      hcn(cx - 4, y + 18, 6, 5, '#8a3a2a'); duong([cx - 18, y + 18 + Math.sin(t * 4) * 2, cx + 18, y + 18 - Math.sin(t * 4) * 2], '#6a4a2a', 3);
      tron(cx, y + 8, 8, '#e8d8a8'); duong([cx - 4, y + 11, cx + 4, y + 11], '#5a3a2a', 1); for (let i = 0; i < 4; i++) hcn(cx - 3.5 + i * 2.2, y + 10, 0.8, 2.5, '#5a3a2a');
      tron(cx - 3 + hg, y + 7, 1.5, '#1a1a1a'); tron(cx + 3 + hg, y + 7, 1.5, '#1a1a1a');
      hcn(cx - 13, y + 1, 26, 3, '#a8782a'); c.fillStyle = '#c8982a'; c.beginPath(); c.moveTo(cx - 7, y + 2); c.lineTo(cx, y - 8); c.lineTo(cx + 7, y + 2); c.fill();
      duong([cx + hg * 18, y + 18, cx + hg * 24, y + 2], '#a0a4b0', 2.5);
      break;
    }
    case 'cuMeo': {
      const v = Math.sin(t * 10) * 7;
      tamGiac(cx - 8, cy, cx - 26, cy - 6 + v, cx - 12, cy + 12, doiMau(T.d.c1, 0.8)); tamGiac(cx + 8, cy, cx + 26, cy - 6 + v, cx + 12, cy + 12, doiMau(T.d.c1, 0.8));
      elip(cx, cy + 2, 15, 16, m1); elip(cx, cy + 6, 9, 10, '#e8d0a8');
      tron(cx - 6, cy - 5, 6, '#f8f0e0'); tron(cx + 6, cy - 5, 6, '#f8f0e0'); tron(cx - 6, cy - 5, 4, m2); tron(cx + 6, cy - 5, 4, m2); tron(cx - 6, cy - 5, 2, '#111'); tron(cx + 6, cy - 5, 2, '#111');
      tamGiac(cx - 2, cy, cx + 2, cy, cx, cy + 4, '#d8a040');
      hcn(cx - 11, y - 3, 22, 3, '#2a2a3a'); hcn(cx - 6, y - 7, 12, 5, '#2a2a3a'); duong([cx + 9, y - 2, cx + 12, y + 6], '#ffd25a', 1); tron(cx + 12, y + 7, 1.5, '#ffd25a');
      break;
    }
    case 'golemVua': {
      hcn(x + 6, y + 14, w - 12, h - 24, m1); hcn(x + 12, y + 2, w - 24, 14, doiMau(T.d.c1, 1.1));
      hcn(x - 2, y + 16, 10, 22, doiMau(T.d.c1, 0.85)); hcn(x + w - 8, y + 16, 10, 22, doiMau(T.d.c1, 0.85));
      hcn(x + 10, y + h - 10, 10, 10, doiMau(T.d.c1, 0.8)); hcn(x + w - 20, y + h - 10, 10, 10, doiMau(T.d.c1, 0.8));
      tron(cx - 5 + hg * 2, y + 9, 2.5, '#ffe66a'); tron(cx + 5 + hg * 2, y + 9, 2.5, '#ffe66a');
      for (let i = 0; i < 3; i++) tamGiac(cx - 10 + i * 10, y + 3, cx - 4 + i * 10, y + 3, cx - 7 + i * 10, y - 9, m2);
      duong([x + 12, y + 24, x + 22, y + 34, x + 18, y + 44], 'rgba(0,0,0,0.3)', 2);
      break;
    }
    case 'cuaHoang': {
      elip(cx, cy + 6, w / 2 - 6, h / 2 - 6, m1);
      const k = Math.sin(t * 4) * 3;
      tron(x + 4, y + 6 + k, 9, m1); tron(x + w - 4, y + 6 - k, 9, m1); hcn(x, y + 2 + k, 5, 6, '#5a1a10'); hcn(x + w - 5, y + 2 - k, 5, 6, '#5a1a10');
      for (let i = 0; i < 4; i++) { duong([x + 12 + i * 4, y + h - 6, x + 8 + i * 4, y + h], '#8a2a20', 2); duong([x + w - 12 - i * 4, y + h - 6, x + w - 8 - i * 4, y + h], '#8a2a20', 2); }
      duong([cx - 6, cy, cx - 6, y + 2], m1, 2); duong([cx + 6, cy, cx + 6, y + 2], m1, 2); tron(cx - 6, y + 2, 3, '#fff'); tron(cx + 6, y + 2, 3, '#fff'); tron(cx - 6 + hg, y + 2, 1.5, '#111'); tron(cx + 6 + hg, y + 2, 1.5, '#111');
      for (let i = 0; i < 3; i++) tamGiac(cx - 9 + i * 6, cy - 2, cx - 5 + i * 6, cy - 2, cx - 7 + i * 6, cy - 9, m2);
      break;
    }
    case 'hoaHau': {
      for (let i = 0; i < 3; i++) duong([cx - 6 + i * 6, y + h, cx - 6 + i * 6 + Math.sin(t * 2 + i) * 4, y + 24], '#2a7a2a', 4);
      duong([cx - 6, y + 34, cx - 22, y + 22 + Math.sin(t * 3) * 5], '#2a7a2a', 3); duong([cx + 6, y + 34, cx + 22, y + 22 - Math.sin(t * 3) * 5], '#2a7a2a', 3);
      for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 + Math.sin(t) * 0.1; elip(cx + Math.cos(g) * 14, y + 18 + Math.sin(g) * 14, 8, 8, m1); }
      tron(cx, y + 18, 11, '#ffe6a0'); tron(cx - 4 + hg, y + 16, 2, '#2a1a2a'); tron(cx + 4 + hg, y + 16, 2, '#2a1a2a'); elip(cx, y + 22, 3, 1.5, '#8a2a4a');
      for (let i = 0; i < 5; i++) tamGiac(cx - 10 + i * 5, y + 6, cx - 7 + i * 5, y + 6, cx - 8.5 + i * 5, y - 2, m2);
      break;
    }
    case 'nguoiMay': {
      hcn(x + 6, y + 16, w - 12, h - 26, m1); hcn(x + 12, y + 2, w - 24, 14, doiMau(T.d.c1, 1.15));
      hcn(x, y + 18, 7, 20, doiMau(T.d.c1, 0.8)); hcn(x + w - 7, y + 18, 7, 20, doiMau(T.d.c1, 0.8));
      hcn(x + 10, y + h - 10, 8, 10, '#5a4a2a'); hcn(x + w - 18, y + h - 10, 8, 10, '#5a4a2a');
      tron(cx, y + 30, 9, '#f8f0d8'); duong([cx, y + 30, cx + Math.cos(t * 2) * 7, y + 30 + Math.sin(t * 2) * 7], '#2a2a2a', 1.5); duong([cx, y + 30, cx + Math.cos(t * 0.3) * 5, y + 30 + Math.sin(t * 0.3) * 5], '#2a2a2a', 2);
      hcn(cx - 7, y + 7, 14, 4, '#1a1a2a'); hcn(cx - 5 + hg * 2, y + 8, 4, 2, m2); hcn(cx + 1 + hg * 2, y + 8, 4, 2, m2);
      veBanhRangNen(cx, y - 2, 6, t * 3, '#d8b040');
      break;
    }
    case 'rong': {
      const v = Math.sin(t * 6) * 10;
      c.fillStyle = doiMau(T.d.c1, 0.75); c.beginPath(); c.moveTo(cx - 6, cy - 4); c.lineTo(cx - 34, cy - 22 + v); c.lineTo(cx - 26, cy + 4); c.lineTo(cx - 16, cy - 2 + v / 2); c.lineTo(cx - 8, cy + 6); c.fill();
      c.beginPath(); c.moveTo(cx + 6, cy - 4); c.lineTo(cx + 34, cy - 22 + v); c.lineTo(cx + 26, cy + 4); c.lineTo(cx + 16, cy - 2 + v / 2); c.lineTo(cx + 8, cy + 6); c.fill();
      elip(cx, cy + 2, 20, 12, m1);
      duong([cx - hg * 16, cy + 4, cx - hg * 28, cy + 10, cx - hg * 36, cy + 4 + Math.sin(t * 3) * 4], m1, 5);
      tron(cx + hg * 20, cy - 4, 9, m1); elip(cx + hg * 27, cy - 2, 6, 4, m1);
      tamGiac(cx + hg * 16, cy - 10, cx + hg * 19, cy - 11, cx + hg * 12, cy - 20, '#d8c8a8'); tamGiac(cx + hg * 22, cy - 11, cx + hg * 25, cy - 10, cx + hg * 24, cy - 21, '#d8c8a8');
      tron(cx + hg * 22, cy - 6, 2, m2); hcn(cx - 12, cy + 2, 24, 3, doiMau(T.d.c1, 1.3));
      if (T.chieu === 'lua' && T.tt === 'chieu') { c.globalAlpha = 0.6; tron(cx + hg * 33, cy - 2, 4 + Math.random() * 3, '#ff9a3a'); c.globalAlpha = 1; }
      break;
    }
    case 'vua': {
      c.globalAlpha *= 0.4; tron(cx, cy, 34 + Math.sin(t * 3) * 3, '#6a2aa0'); c.globalAlpha = T.tt === 'chet' ? Math.max(0, 1 - T.t / 1.8) : 1;
      c.fillStyle = m1; c.beginPath(); c.moveTo(cx - 8, y + 12); c.lineTo(cx - 18, y + h + Math.sin(t * 4) * 3); c.lineTo(cx + 18, y + h - Math.sin(t * 4) * 3); c.lineTo(cx + 8, y + 12); c.fill();
      c.fillStyle = '#5a1030'; c.beginPath(); c.moveTo(cx - 8, y + 12); c.lineTo(cx - 22 - hg * 4, y + h - 4 + Math.sin(t * 3) * 4); c.lineTo(cx - 12, y + h); c.fill();
      tron(cx, y + 10, 8, '#2a1a3a'); tron(cx - 3 + hg, y + 10, 1.8, m2); tron(cx + 3 + hg, y + 10, 1.8, m2);
      hcn(cx - 8, y, 16, 4, m2); for (let i = 0; i < 4; i++) tamGiac(cx - 8 + i * 5.3, y, cx - 4 + i * 5.3, y, cx - 6 + i * 5.3, y - 6, m2); tron(cx, y - 2, 1.8, '#ff4a6a');
      duong([cx + hg * 12, y + 18, cx + hg * 14, y + h - 4], '#c8b060', 2); tron(cx + hg * 12, y + 17, 4, m2);
      break;
    }
  }
  c.globalAlpha = 1;
}

/* ---------- Đạn, vật rơi ---------- */
function veDan(d) {
  const t = G.dongHo;
  if (d.canhBao && d.tg < d.canhBao) {
    const nhap = 0.3 + 0.4 * Math.abs(Math.sin(t * 14));
    c.globalAlpha = nhap;
    if (d.hcn) hcn(d.x, d.y + (d.kieu === 'gaiDat' ? d.h - 4 : d.h / 2 - 1), d.w, d.kieu === 'gaiDat' ? 4 : 2, '#ff4a4a');
    else { tron(d.x, d.y, 6, '#ff4a4a'); duong([d.x, d.y, d.x, d.y + 30], '#ff4a4a', 1); }
    c.globalAlpha = 1; return;
  }
  switch (d.kieu) {
    case 'lua': c.globalAlpha = 0.5; tron(d.x, d.y, d.r + 3, '#ff6a2a'); c.globalAlpha = 1; tron(d.x, d.y, d.r, '#ffb84a'); tron(d.x, d.y, d.r * 0.5, '#fff6c0'); break;
    case 'lua2': c.globalAlpha = 0.5; tron(d.x, d.y, d.r + 3, '#c03aff'); c.globalAlpha = 1; tron(d.x, d.y, d.r, '#ff6a3a'); tron(d.x, d.y, d.r * 0.4, '#fff0a0'); break;
    case 'riu': c.save(); c.translate(d.x, d.y); c.rotate(d.tg * 15); hcn(-1, -7, 2, 14, '#8a5a2a'); c.fillStyle = '#d8dce8'; c.beginPath(); c.arc(0, -5, 6, -0.2, Math.PI + 0.2); c.fill(); c.restore(); break;
    case 'boom': c.save(); c.translate(d.x, d.y); c.rotate(d.tg * 18); c.fillStyle = '#fff2b0'; c.beginPath(); c.arc(0, 0, 7, 0.4, Math.PI * 1.6); c.arc(2, 0, 5, Math.PI * 1.6, 0.4, true); c.fill(); c.restore(); break;
    case 'bang': tamGiac(d.x + Math.sign(d.vx) * 6, d.y, d.x - Math.sign(d.vx) * 4, d.y - 3, d.x - Math.sign(d.vx) * 4, d.y + 3, '#bff4ff'); break;
    case 'sao': c.globalAlpha = 0.5; tron(d.x, d.y, 9, '#fff6a0'); c.globalAlpha = 1; veNgoiSao(d.x, d.y, 6, '#ffe66a', d.tg * 8); duong([d.x, d.y, d.x - d.vx * 0.05, d.y - 18], 'rgba(255,240,160,0.6)', 2); break;
    case 'set': c.globalAlpha = 1 - d.tg / d.song; { let px = d.x, py = d.y; const pts = [px, py]; for (let yy = d.y; yy > G.cam.y - 20; yy -= 14) { px = d.x + ngau(-8, 8); pts.push(px, yy - 14); } duong(pts, '#fff6a0', 3); duong(pts, '#ffffff', 1.2); } tron(d.x, d.y, 12, 'rgba(255,255,200,0.6)'); c.globalAlpha = 1; break;
    case 'xuong': c.save(); c.translate(d.x, d.y); c.rotate(d.tg * 12); hcn(-5, -1, 10, 2, '#ece8dc'); tron(-5, 0, 1.8, '#ece8dc'); tron(5, 0, 1.8, '#ece8dc'); c.restore(); break;
    case 'hat': tron(d.x, d.y, d.r, d.mau || '#e04a7a'); tron(d.x - 1, d.y - 1, d.r * 0.4, '#fff'); break;
    case 'bong': c.globalAlpha = 0.7; tron(d.x, d.y, d.r, d.mau || '#d08af0'); c.globalAlpha = 1; tron(d.x - 1.5, d.y - 1.5, 1.5, '#fff'); break;
    case 'da': tron(d.x, d.y, d.r, '#8a7a6a'); tron(d.x - 2, d.y - 2, d.r * 0.4, '#b0a090'); break;
    case 'song': c.globalAlpha = 0.8; tamGiac(d.x, d.y + d.h, d.x + d.w, d.y + d.h, d.x + d.w / 2, d.y, '#ffe0a0'); c.globalAlpha = 1; break;
    case 'tia': { const a = 1 - Math.max(0, (d.tg - d.canhBao) / (d.song - d.canhBao)); c.globalAlpha = 0.5 * a; hcn(d.x, d.y - 4, d.w, d.h + 8, d.mau || '#5ad0ff'); c.globalAlpha = a; hcn(d.x, d.y + 3, d.w, d.h - 6, '#ffffff'); c.globalAlpha = 1; break; }
    case 'gaiDat': for (let i = 0; i < 3; i++) tamGiac(d.x + i * d.w / 3, d.y + d.h, d.x + (i + 1) * d.w / 3, d.y + d.h, d.x + (i + 0.5) * d.w / 3, d.y, d.mau || '#3a9a3a'); break;
    default: c.globalAlpha = 0.45; tron(d.x, d.y, d.r + 2.5, d.mau || '#ff6a8a'); c.globalAlpha = 1; tron(d.x, d.y, d.r * 0.7, '#fff'); break;
  }
}
function veNgoiSao(x, y, r, mau, g) {
  c.fillStyle = mau; c.beginPath();
  for (let i = 0; i < 10; i++) { const rr = i % 2 ? r * 0.45 : r, a = (g || 0) + i * Math.PI / 5 - Math.PI / 2; c.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  c.fill();
}
function veVatRoi(r) {
  if (r.tg > 12 && Math.floor(r.tg * 8) % 2) return;
  const x = r.x + 4, y = r.y + 4, t = G.dongHo;
  if (r.loai === 'xu') { const s = Math.abs(Math.cos(t * 5 + r.x)); elip(x, y, 3.5 * s + 0.6, 3.5, '#ffd25a'); elip(x, y, 2 * s + 0.3, 2, '#fff2a0'); }
  else if (r.loai === 'bongMau') { c.globalAlpha = 0.4; tron(x, y, 6, '#ff4a6a'); c.globalAlpha = 1; tron(x, y, 3.5, '#ff7a8a'); }
  else if (r.loai === 'bongMana') { c.globalAlpha = 0.4; tron(x, y, 6, '#4a8aff'); c.globalAlpha = 1; tron(x, y, 3.5, '#7ab8ff'); }
  else if (r.loai === 'thuoc') { hcn(x - 3, y - 1, 6, 5, '#ff5a7a'); hcn(x - 1.5, y - 5, 3, 4, '#d8f0ff'); hcn(x - 2, y - 6, 4, 1.5, '#8a5a2a'); }
}

/* ---------- HUD ---------- */
function veHUD(W, H) {
  const k = UI_TL * DPR;
  c.setTransform(k, 0, 0, k, 0, 0);
  const w = W / k, h = H / k;
  const P = G.nguoi;
  // thanh máu / mana
  const x = 10, y = 10, bw = 120;
  const khung = (kx, ky, kw, kh) => {
    c.beginPath(); if (c.roundRect) c.roundRect(kx, ky, kw, kh, 8); else c.rect(kx, ky, kw, kh);
    c.fillStyle = 'rgba(14,10,34,0.72)'; c.fill(); c.strokeStyle = 'rgba(184,168,255,0.45)'; c.lineWidth = 1; c.stroke();
  };
  khung(x - 5, y - 5, bw + 54, 42);
  c.font = 'bold 11px system-ui, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'left';
  c.fillStyle = '#ffe66a'; c.fillText('Cấp ' + S.cap, x, y + 4);
  const thanh = (yy, gt, max, mau, nen) => {
    const bo = (w, f) => { c.beginPath(); if (c.roundRect) c.roundRect(x + 44, yy, Math.max(0.1, w), 8, 3); else c.rect(x + 44, yy, w, 8); c.fillStyle = f; c.fill(); };
    bo(bw, nen);
    const w = bw * Math.max(0, Math.min(1, gt / max));
    const g = c.createLinearGradient(0, yy, 0, yy + 8); g.addColorStop(0, doiMau(mau, 1.35)); g.addColorStop(0.5, mau); g.addColorStop(1, doiMau(mau, 0.7));
    if (w > 0.5) bo(w, g);
    c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 0.8; c.beginPath(); if (c.roundRect) c.roundRect(x + 44, yy, bw, 8, 3); else c.rect(x + 44, yy, bw, 8); c.stroke();
  };
  thanh(y, S.mau, CS.mauMax, '#ff4a5a', '#3a1018');
  thanh(y + 12, S.mana, CS.manaMax, '#4a8aff', '#101a3a');
  const xpCan = CB.XP_CAP(S.cap);
  hcn(x + 44, y + 24, bw, 3, '#1a1a1a'); hcn(x + 44, y + 24, bw * Math.min(1, S.xp / xpCan), 3, '#ffe66a');
  c.font = 'bold 8px system-ui, sans-serif'; c.fillStyle = '#fff'; c.textAlign = 'center';
  c.fillText(Math.ceil(S.mau) + '/' + CS.mauMax, x + 44 + bw / 2, y + 4.5);
  c.fillText(Math.floor(S.mana) + '/' + CS.manaMax, x + 44 + bw / 2, y + 16.5);
  c.textAlign = 'left'; c.font = '10px system-ui, sans-serif'; c.fillStyle = '#ffd25a';
  c.fillText('💰 ' + S.xu, x, y + 16); c.fillStyle = '#dde'; c.fillText('🌙 ' + S.manh + '/7', x, y + 28);
  // năng lực đã có
  let ix = x;
  c.font = '11px system-ui, sans-serif';
  for (const kn of THU_TU_KHA_NANG) if (S.kn[kn]) { c.fillText(KHA_NANG[kn].icon, ix, y + 44); ix += 15; }
  // bản đồ nhỏ góc phải (dưới các nút)
  veBanDoNho(w - 92, 52, 84, 56);
  // thanh máu trùm
  if (G.trum && G.trum.tt !== 'chet') {
    const T = G.trum, tw = Math.min(320, w - 40);
    const tx = (w - tw) / 2, ty = h - (laCamUng() ? 150 : 34);
    c.globalAlpha = 0.7; hcn(tx - 4, ty - 14, tw + 8, 26, '#0a0a18'); c.globalAlpha = 1;
    c.fillStyle = '#fff'; c.font = 'bold 10px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(T.d.ten, w / 2, ty - 6);
    hcn(tx, ty, tw, 7, '#3a1018'); hcn(tx, ty, tw * Math.max(0, T.mau / T.mauMax), 7, T.gd === 2 ? '#ff7a2a' : '#c03aff');
  }
  // banner
  if (G.banner) {
    const b = G.banner, a = Math.min(1, b.tg * 3, (b.song - b.tg) * 2);
    c.globalAlpha = a * 0.75; hcn(0, h * 0.3 - 26, w, b.phu ? 56 : 40, '#0a0a18'); c.globalAlpha = a;
    c.textAlign = 'center'; c.fillStyle = '#ffe66a'; c.font = 'bold 22px Georgia, serif'; c.fillText(b.text, w / 2, h * 0.3 - 6);
    if (b.phu) { c.fillStyle = '#ddd'; c.font = 'italic 11px Georgia, serif'; c.fillText('“' + b.phu + '”', w / 2, h * 0.3 + 16); }
    c.globalAlpha = 1;
  }
  // gợi ý
  if (G.goiYTG > 0 && G.goiY) {
    c.font = 'bold 11px system-ui, sans-serif'; c.textAlign = 'center';
    const tw = Math.min(w - 20, c.measureText(G.goiY).width + 20), ty = h - (laCamUng() ? 178 : 64);
    c.globalAlpha = Math.min(1, G.goiYTG * 2) * 0.8; hcn((w - tw) / 2, ty - 11, tw, 22, '#0a0a18');
    c.globalAlpha = Math.min(1, G.goiYTG * 2); c.fillStyle = '#fff';
    veChuXuongDong(G.goiY, w / 2, ty, w - 30, 12);
    c.globalAlpha = 1;
  }
}
function veChuXuongDong(text, x, y, maxW, lh) {
  if (c.measureText(text).width <= maxW) { c.fillText(text, x, y); return; }
  const tu = text.split(' '); let dong = '', ds = [];
  for (const t of tu) { const thu = dong ? dong + ' ' + t : t; if (c.measureText(thu).width > maxW && dong) { ds.push(dong); dong = t; } else dong = thu; }
  ds.push(dong);
  ds.forEach((d, i) => c.fillText(d, x, y + (i - (ds.length - 1) / 2) * lh));
}

/* ---------- Bản đồ ---------- */
function oDaBiet(p) { return S.tham[p.id] || p.cua.some(cu => S.tham[cu.toi] && !(cu.d.gate && cu.d.gate.kieu === 'an' && S.manh < 7)); }
function veBanDoNho(x, y, w, h) {
  const p = G.phong, o = 9;
  const P = G.nguoi;
  const cxo = p.gx + (P.x + P.w / 2) / (CB.O_NGANG * 16), cyo = p.gy + (P.y + P.h / 2) / (CB.O_DOC * 16);
  c.save();
  c.globalAlpha = 0.65; hcn(x, y, w, h, '#0a0a18'); c.globalAlpha = 1;
  c.beginPath(); c.rect(x, y, w, h); c.clip();
  const ox = x + w / 2 - cxo * o, oy = y + h / 2 - cyo * o * 0.6;
  for (const q of G.tg.phong) {
    if (!oDaBiet(q)) continue;
    const rx = ox + q.gx * o, ry = oy + q.gy * o * 0.6, rw = q.cw * o - 1, rh = q.ch * o * 0.6 - 1;
    if (rx > x + w || ry > y + h || rx + rw < x || ry + rh < y) continue;
    if (S.tham[q.id]) hcn(rx, ry, rw, rh, doiMau(VUNG[Math.min(q.z, 7)].vien, 0.55));
    else { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.7; c.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); }
    if (q === p) { c.strokeStyle = '#fff'; c.lineWidth = 1; c.strokeRect(rx, ry, rw, rh); }
    if (S.tham[q.id] && q.loai === 'luu') tron(rx + rw / 2, ry + rh / 2, 1.6, '#bfe8ff');
    if (S.tham[q.id] && q.loai === 'trum' && !S.trum[q.trum]) tron(rx + rw / 2, ry + rh / 2, 1.8, '#ff4a4a');
  }
  if (Math.floor(G.dongHo * 3) % 2 === 0) tron(x + w / 2, y + h / 2, 1.8, '#ffe66a');
  c.restore();
  c.strokeStyle = 'rgba(255,255,255,0.3)'; c.lineWidth = 1; c.strokeRect(x, y, w, h);
}

// Bản đồ lớn trong Menu (vẽ lên canvas riêng)
function veBanDoLon(cvs) {
  const g = cvs.getContext('2d');
  const r = cvs.getBoundingClientRect();
  const d = Math.min(2, window.devicePixelRatio || 1);
  cvs.width = Math.max(10, r.width * d); cvs.height = Math.max(10, r.height * d);
  g.setTransform(d, 0, 0, d, 0, 0);
  const W = r.width, H = r.height;
  g.fillStyle = '#0c0c1c'; g.fillRect(0, 0, W, H);
  // chỉ phóng theo vùng đã biết (tối thiểu 10×7 ô) để bản đồ không quá nhỏ lúc đầu
  let x0 = 99, x1 = -99, y0 = 99, y1 = -99;
  for (const p of G.tg.phong) if (oDaBiet(p) || (CS.matCu && p.ruong)) { x0 = Math.min(x0, p.gx); x1 = Math.max(x1, p.gx + p.cw); y0 = Math.min(y0, p.gy); y1 = Math.max(y1, p.gy + p.ch); }
  if (x1 - x0 < 10) { const m = (x0 + x1) / 2; x0 = m - 5; x1 = m + 5; }
  if (y1 - y0 < 7) { const m = (y0 + y1) / 2; y0 = m - 3.5; y1 = m + 3.5; }
  x0 -= 0.5; x1 += 0.5; y0 -= 0.5; y1 += 0.5;
  const ow = (W - 20) / (x1 - x0), oh = (H - 20) / (y1 - y0);
  const o = Math.min(ow, oh / 0.62);
  const ox = (W - (x1 - x0) * o) / 2 - x0 * o, oy = (H - (y1 - y0) * o * 0.62) / 2 - y0 * o * 0.62;
  const PX = (gx) => ox + gx * o, PY = (gy) => oy + gy * o * 0.62;
  g.lineWidth = 1;
  for (const p of G.tg.phong) {
    if (!oDaBiet(p)) continue;
    const rx = PX(p.gx) + 1, ry = PY(p.gy) + 1, rw = p.cw * o - 2, rh = p.ch * o * 0.62 - 2;
    if (S.tham[p.id]) { g.fillStyle = doiMau(VUNG[Math.min(p.z, 7)].vien, 0.5); g.fillRect(rx, ry, rw, rh); }
    else { g.strokeStyle = 'rgba(255,255,255,0.35)'; g.setLineDash([2, 2]); g.strokeRect(rx + 0.5, ry + 0.5, rw - 1, rh - 1); g.setLineDash([]); }
    // cửa
    if (S.tham[p.id]) for (const cu of p.cua) {
      const gate = cu.d.gate;
      g.fillStyle = gate && !(gate.kieu === 'da' && S.congVo[cu.d.id]) ? '#ff6a6a' : '#e8e8f0';
      const cx = PX(p.gx + cu.cx), cy = PY(p.gy + cu.cy), cw = o, ch = o * 0.62;
      if (cu.huong === 'L') g.fillRect(cx - 1, cy + ch * 0.6, 3, ch * 0.25);
      if (cu.huong === 'R') g.fillRect(cx + cw - 2, cy + ch * 0.6, 3, ch * 0.25);
      if (cu.huong === 'T') g.fillRect(cx + cw * 0.4, cy - 1, cw * 0.2, 3);
      if (cu.huong === 'B') g.fillRect(cx + cw * 0.4, cy + ch - 2, cw * 0.2, 3);
    }
    g.font = Math.max(8, o * 0.38) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const mx = rx + rw / 2, my = ry + rh / 2;
    if (S.tham[p.id]) {
      if (p.loai === 'luu') g.fillText('🌙', mx, my);
      else if (p.loai === 'cuaHang') g.fillText('🐱', mx, my);
      else if (p.loai === 'trum' && !S.trum[p.trum]) g.fillText('💀', mx, my);
    }
    if (p.ruong && !S.ruong[p.id] && (S.tham[p.id] || CS.matCu)) g.fillText('⭐', mx + (p.loai === 'luu' ? o * 0.3 : 0), my);
    if (p === G.phong && Math.floor(Date.now() / 400) % 2 === 0) { g.strokeStyle = '#ffe66a'; g.lineWidth = 2; g.strokeRect(rx - 1, ry - 1, rw + 2, rh + 2); g.lineWidth = 1; }
  }
  if (CS.matCu) for (const p of G.tg.phong) if (!oDaBiet(p) && p.ruong && !S.ruong[p.id]) { g.fillText('⭐', PX(p.gx) + p.cw * o / 2, PY(p.gy) + p.ch * o * 0.31); }
}

/* ---------- Màn hình tiêu đề (nền động) ---------- */
function veManTieuDe(W, H) {
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#0b0a22'); g.addColorStop(1, '#3a2a6a');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  const t = performance.now() / 1000;
  for (let i = 0; i < 90; i++) { c.globalAlpha = 0.3 + 0.7 * Math.abs(Math.sin(t + i)); hcn(bamO(i, 1) * W, bamO(i, 2) * H * 0.75, 2 * DPR, 2 * DPR, '#fff'); }
  c.globalAlpha = 1;
  const mr = Math.min(W, H) * 0.12, mx = W * 0.5, my = H * 0.3;
  const gl = c.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 3);
  gl.addColorStop(0, 'rgba(255,250,220,0.4)'); gl.addColorStop(1, 'rgba(255,250,220,0)');
  c.fillStyle = gl; c.fillRect(mx - mr * 3, my - mr * 3, mr * 6, mr * 6);
  tron(mx, my, mr, '#fff6d8');
  // lâu đài
  const s = Math.min(W, H) / 300;
  c.fillStyle = '#0a0818';
  const nen = H * 0.72;
  c.fillRect(0, nen, W, H - nen);
  const thap = [[-110, 70, 26], [-60, 110, 30], [0, 150, 36], [60, 110, 30], [110, 70, 26]];
  for (const [dx, hh, ww] of thap) {
    const x = W / 2 + dx * s, y = nen - hh * s;
    c.fillRect(x - ww * s / 2, y, ww * s, hh * s);
    tamGiac(x - ww * s / 2 - 3 * s, y, x + ww * s / 2 + 3 * s, y, x, y - ww * s * 0.9, '#0a0818');
    c.fillStyle = 'rgba(255,220,120,0.6)'; c.fillRect(x - 3 * s, y + hh * s * 0.3, 6 * s, 9 * s); c.fillStyle = '#0a0818';
  }
  c.fillRect(W / 2 - 140 * s, nen - 40 * s, 280 * s, 40 * s);
}
