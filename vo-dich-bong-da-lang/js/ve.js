/* =====================================================================
 * VẼ TRẬN ĐẤU — góc nhìn kiểu PES: camera đặt bên đường biên dọc,
 * cao trên khán đài, nhìn ngang sân; sân thu nhỏ dần về phía xa.
 * Mọi thứ vẽ bằng Canvas 2D, không dùng ảnh.
 * ===================================================================== */
(function (VD) {
  'use strict';
  const R = {
    cv: null, ctx: null, w: 0, h: 0, dpr: 1,
    D: 26,      // khoảng cách camera tới đường biên gần (m)
    CH: 19,     // độ cao camera (m)
    F: 800, chanTroi: 0, camX: 32, camXMuc: 32,
    cache: {}, thongBao: [], rung: 0, giay: 0, mua: [], hoaGiay: []
  };
  VD.Ve = R;

  /* ---------- Khởi tạo & co giãn ---------- */
  R.khoiTao = function (cv) {
    R.cv = cv; R.ctx = cv.getContext('2d');
    R.doiKichThuoc();
  };
  R.doiKichThuoc = function () {
    const cv = R.cv; if (!cv) return;
    R.dpr = Math.min(2, window.devicePixelRatio || 1);
    R.w = window.innerWidth; R.h = window.innerHeight;
    cv.width = Math.round(R.w * R.dpr); cv.height = Math.round(R.h * R.dpr);
    cv.style.width = R.w + 'px'; cv.style.height = R.h + 'px';
    tinhCamera();
  };
  function tinhCamera() {
    const CB = VD.CAN_BANG, W = CB.SAN_RONG;
    const heSo = R.CH * (1 / R.D - 1 / (R.D + W));
    const doc = R.h > R.w;                         // màn hình dọc
    const Fh = (R.h * (doc ? 0.46 : 0.76)) / heSo;
    const Fw = R.w * R.D / (doc ? 20 : 23);        // đường biên gần thấy ít nhất 20–25m
    R.F = Math.min(Fh, Fw);
    const nhip = R.F * heSo;                       // chiều cao sân trên màn hình (heSo đã gồm độ cao camera)
    const dayGan = doc ? R.h * 0.5 + nhip / 2 : R.h - R.h * 0.07;
    R.chanTroi = dayGan - R.CH * R.F / R.D;
    R.dayGan = dayGan; R.dayXa = dayGan - nhip;
  }

  // Chiếu điểm thế giới (x, y, z) lên màn hình → [sx, sy, tỉ lệ px/m]
  function chieu(x, y, z) {
    const d = y + R.D; const s = R.F / d;
    return [R.w / 2 + (x - R.camX) * s, R.chanTroi + (R.CH - z) * s, s];
  }
  R.chieu = chieu;

  /* ---------- Camera ---------- */
  function capNhatCamera(t, dt) {
    const b = t.bong;
    let muc = b.x + b.vx * 0.35;
    if (t.trangThai === 'banThang') muc = b.x;
    const nuaGan = (R.w / 2) / (R.F / R.D);
    const lo = nuaGan - 4, hi = t.L - nuaGan + 4;
    muc = lo > hi ? t.L / 2 : VD.kep(muc, lo, hi);
    R.camX += (muc - R.camX) * Math.min(1, dt * 2.6);
  }
  R.datCamera = (x) => { R.camX = x; };

  /* ---------- Nền: trời, khán đài, cây cối ---------- */
  function taoMauKhanGia(san, cao) {
    const key = san.ten + '_' + Math.round(cao);
    if (R.cache[key]) return R.cache[key];
    const c = document.createElement('canvas');
    const w = 600; c.width = w; c.height = Math.max(8, Math.round(cao));
    const g = c.getContext('2d');
    const rng = VD.taoRng(7);
    const H = c.height;
    if (san.kieu === 'lang') {
      // Bụi tre, mái nhà, người đứng xem
      g.fillStyle = '#4f7a35'; g.fillRect(0, H * 0.55, w, H * 0.45);
      for (let i = 0; i < 26; i++) {
        const x = rng() * w, hh = H * (0.5 + rng() * 0.5);
        g.fillStyle = ['#3f6b2a', '#4d8233', '#5c9440'][i % 3];
        g.beginPath(); g.ellipse(x, H - hh * 0.5, 14 + rng() * 22, hh * 0.55, 0, 0, Math.PI * 2); g.fill();
      }
      for (let i = 0; i < 5; i++) {
        const x = 40 + i * 120 + rng() * 40, y = H * 0.45, ww = 50 + rng() * 20;
        g.fillStyle = '#e8d8b0'; g.fillRect(x, y, ww, H * 0.35);
        g.fillStyle = '#a63d2a'; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + ww / 2, y - H * 0.25); g.lineTo(x + ww + 8, y); g.fill();
      }
      for (let i = 0; i < 70 * san.dong; i++) {
        const x = rng() * w, y = H * (0.78 + rng() * 0.15);
        g.fillStyle = ['#d62828', '#f77f00', '#003049', '#fcbf49', '#eae2b7', '#2a9d8f'][Math.floor(rng() * 6)];
        g.fillRect(x, y - 6, 4, 7); g.fillStyle = '#f1c27d'; g.fillRect(x + 0.5, y - 9, 3, 3);
      }
    } else if (san.kieu === 'bien') {
      g.fillStyle = '#e9d8a6'; g.fillRect(0, H * 0.6, w, H * 0.4);
      for (let i = 0; i < 9; i++) {
        const x = rng() * w, y = H * 0.62;
        g.strokeStyle = '#6b4f2a'; g.lineWidth = 4; g.beginPath(); g.moveTo(x, H); g.quadraticCurveTo(x + 8, y, x + 14, H * 0.15); g.stroke();
        g.fillStyle = '#2d6a4f';
        for (let k = 0; k < 5; k++) { g.beginPath(); g.ellipse(x + 14 + Math.cos(k * 1.3) * 14, H * 0.15 + Math.sin(k * 1.3) * 5, 16, 4, k * 1.3, 0, Math.PI * 2); g.fill(); }
      }
      for (let i = 0; i < 160 * san.dong; i++) {
        const x = rng() * w, y = H * (0.75 + rng() * 0.2);
        g.fillStyle = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#ffffff'][Math.floor(rng() * 5)];
        g.fillRect(x, y - 5, 3, 6);
      }
    } else {
      // Khán đài: các bậc + khán giả là chấm màu
      const bac = san.kieu === 'thap' ? 5 : san.kieu === 'hai-tang' ? 9 : 13;
      g.fillStyle = san.den ? '#2b2d42' : '#8d99ae'; g.fillRect(0, 0, w, H);
      for (let i = 0; i < bac; i++) {
        const y = (i / bac) * H;
        g.fillStyle = i % 2 ? (san.den ? '#3a3d55' : '#a3adbf') : (san.den ? '#30334a' : '#97a2b5');
        g.fillRect(0, y, w, H / bac);
      }
      if (san.kieu !== 'thap') {
        g.fillStyle = san.den ? '#1d1e2c' : '#6c7689'; g.fillRect(0, H * 0.46, w, H * 0.05);
      }
      const n = Math.round(w * H * 0.035 * san.dong);
      const mau = ['#e63946', '#f1faee', '#a8dadc', '#457b9d', '#ffb703', '#fb8500', '#2a9d8f', '#e9c46a', '#d00000', '#ffffff'];
      for (let i = 0; i < n; i++) {
        const x = rng() * w, y = rng() * H;
        g.fillStyle = mau[Math.floor(rng() * mau.length)];
        g.fillRect(x, y, 2.2, 2.6);
      }
    }
    R.cache[key] = c;
    return c;
  }

  function veNen(t, san) {
    const g = R.ctx, w = R.w;
    const W = t.W;
    // Trời
    const gr = g.createLinearGradient(0, 0, 0, R.dayXa);
    gr.addColorStop(0, san.troi[0]); gr.addColorStop(1, san.troi[1]);
    g.fillStyle = gr; g.fillRect(0, 0, w, R.dayXa + 2);
    if (san.den) {
      // sao
      const rng = VD.taoRng(3);
      g.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 0; i < 40; i++) g.fillRect(rng() * w, rng() * R.dayXa * 0.4, 1.5, 1.5);
    }
    // Khán đài / cảnh nền: dải từ chân bảng quảng cáo lên trên
    const yDuoi = chieu(0, W + 2.6, 0)[1];
    const yTren = chieu(0, W + 22, san.kieu === 'lon' ? 22 : san.kieu === 'hai-tang' ? 15 : san.kieu === 'thap' ? 7 : 9)[1];
    const cao = Math.max(8, yDuoi - yTren);
    if (san.kieu === 'bien') {
      // biển xanh phía xa
      g.fillStyle = '#219ebc'; g.fillRect(0, yTren + cao * 0.12, w, cao * 0.5);
      g.fillStyle = 'rgba(255,255,255,0.5)';
      for (let i = 0; i < 12; i++) g.fillRect(((i * 97 - R.camX * 2) % w + w) % w, yTren + cao * 0.2 + (i % 3) * 6, 30, 1.5);
    }
    if (san.kieu === 'lon') {
      // mái che
      g.fillStyle = '#0b0c16'; g.fillRect(0, yTren - 18, w, 20);
    }
    const mau = taoMauKhanGia(san, cao);
    const s = R.F / (W + 12 + R.D);
    const lech = (((-R.camX * s * 1.0) % mau.width) + mau.width) % mau.width;
    for (let x = lech - mau.width; x < w; x += mau.width) g.drawImage(mau, x, yTren, mau.width, cao);
    // Khán giả nhún nhảy khi có bàn thắng
    if (R.rung > 0 && san.kieu !== 'lang' && san.kieu !== 'bien') {
      g.fillStyle = 'rgba(255,255,255,' + (0.12 * Math.abs(Math.sin(R.giay * 20))) + ')';
      g.fillRect(0, yTren, w, cao);
    }
    // Cột đèn pha
    if (san.den) {
      for (const x of [-8, t.L + 8]) {
        const [a, b] = chieu(x, W + 14, 0), [c, d] = chieu(x, W + 14, 26);
        g.strokeStyle = '#555'; g.lineWidth = 3; g.beginPath(); g.moveTo(a, b); g.lineTo(c, d); g.stroke();
        g.fillStyle = '#fffbe6'; g.fillRect(c - 16, d - 10, 32, 12);
        const rg = g.createRadialGradient(c, d - 4, 2, c, d - 4, 90);
        rg.addColorStop(0, 'rgba(255,250,220,0.55)'); rg.addColorStop(1, 'rgba(255,250,220,0)');
        g.fillStyle = rg; g.fillRect(c - 90, d - 94, 180, 180);
      }
    }
  }

  const QUANG_CAO = ['VÔ ĐỊCH BÓNG ĐÁ LÀNG', 'PHỞ BÒ NÓNG', 'NƯỚC MÍA SẠCH', 'BÁNH MÌ GIÒN', 'CHÈ ĐẬU XANH', 'XE ĐẠP LÀNG', 'CÀ PHÊ SỮA ĐÁ', 'ĐÀI PHÁT THANH XÃ'];
  function veQuangCao(t, san) {
    if (san.kieu === 'lang') {
      // hàng rào tre thay bảng quảng cáo
      const g = R.ctx;
      for (let x = -10; x <= t.L + 10; x += 1.2) {
        const [a, b] = chieu(x, t.W + 2.4, 0), [, d] = chieu(x, t.W + 2.4, 1.1);
        g.strokeStyle = '#8a6d3b'; g.lineWidth = Math.max(1, (b - d) * 0.12);
        g.beginPath(); g.moveTo(a, b); g.lineTo(a, d); g.stroke();
      }
      const [a1, b1] = chieu(-10, t.W + 2.4, 0.8), [a2] = chieu(t.L + 10, t.W + 2.4, 0.8);
      R.ctx.strokeStyle = '#8a6d3b'; R.ctx.beginPath(); R.ctx.moveTo(a1, b1); R.ctx.lineTo(a2, b1); R.ctx.stroke();
      return;
    }
    const g = R.ctx; const y = t.W + 2.2;
    const dai = 8;
    for (let i = -2; i < t.L / dai + 2; i++) {
      const x0 = i * dai, x1 = x0 + dai - 0.1;
      const [a, b, s] = chieu(x0, y, 0), [c] = chieu(x1, y, 0), [, d] = chieu(x0, y, 0.9);
      if (c < -50 || a > R.w + 50) continue;
      const k = ((i % QUANG_CAO.length) + QUANG_CAO.length) % QUANG_CAO.length;
      g.fillStyle = ['#d62828', '#003049', '#f77f00', '#1d3557', '#2a9d8f', '#6a040f', '#264653', '#7209b7'][k];
      g.fillRect(a, d, c - a, b - d);
      g.fillStyle = san.den ? '#fff' : '#fefae0';
      g.font = 'bold ' + Math.max(6, (b - d) * 0.55) + 'px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(QUANG_CAO[k], (a + c) / 2, (b + d) / 2 + 1, (c - a) * 0.92);
    }
  }

  /* ---------- Mặt sân ---------- */
  function quad(g, p) {
    g.beginPath(); g.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
    g.closePath();
  }
  function veSan(t, san) {
    const g = R.ctx; const L = t.L, W = t.W;
    // nền cỏ ngoài sân
    const ngoai = [chieu(-14, -6, 0), chieu(L + 14, -6, 0), chieu(L + 14, W + 2.6, 0), chieu(-14, W + 2.6, 0)];
    g.fillStyle = san.co[1]; quad(g, ngoai); g.fill();
    // phần cỏ sát camera (màn hình dọc có thể còn trống bên dưới)
    const yDay = ngoai[0][1];
    if (yDay < R.h) { g.fillStyle = san.co[1]; g.fillRect(0, yDay - 1, R.w, R.h - yDay + 1); }
    g.fillStyle = 'rgba(0,0,0,0.08)'; quad(g, ngoai); g.fill();
    // sọc cỏ
    const soc = 4;
    for (let x = -12; x < L + 12; x += soc) {
      const k = Math.floor((x + 12) / soc);
      const p = [chieu(x, -6, 0), chieu(x + soc, -6, 0), chieu(x + soc, W + 2.6, 0), chieu(x, W + 2.6, 0)];
      if (p[1][0] < -10 && p[2][0] < -10) continue;
      if (p[0][0] > R.w + 10 && p[3][0] > R.w + 10) continue;
      g.fillStyle = san.co[k % 2]; quad(g, p); g.fill();
    }
    // vết cỏ mòn (sân làng)
    if (san.coMon > 0) {
      const rng = VD.taoRng(11);
      g.fillStyle = 'rgba(150,120,60,' + (0.35 * san.coMon + 0.1) + ')';
      for (let i = 0; i < 22; i++) {
        const x = i < 8 ? (i < 4 ? 3 + rng() * 8 : L - 3 - rng() * 8) : rng() * L;
        const y = i < 8 ? W / 2 + (rng() - 0.5) * 10 : rng() * W;
        const [sx, sy, s] = chieu(x, y, 0);
        g.beginPath(); g.ellipse(sx, sy, (1 + rng() * 2.5) * s, (0.6 + rng()) * s * 0.35, 0, 0, Math.PI * 2); g.fill();
      }
    }
    // vạch vôi
    g.strokeStyle = 'rgba(255,255,255,0.88)';
    const net = (s) => Math.max(1, s * 0.12);
    const duong = (pts) => {
      g.beginPath();
      pts.forEach((p, i) => { const [a, b] = chieu(p[0], p[1], 0); i ? g.lineTo(a, b) : g.moveTo(a, b); });
      g.stroke();
    };
    g.lineWidth = net(R.F / (R.D + W / 2));
    duong([[0, 0], [L, 0], [L, W], [0, W], [0, 0]]);
    duong([[L / 2, 0], [L / 2, W]]);
    const tron = (cx, cy, r, a0, a1) => {
      const pts = [];
      for (let i = 0; i <= 40; i++) { const a = a0 + (a1 - a0) * i / 40; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      duong(pts);
    };
    tron(L / 2, W / 2, 6, 0, Math.PI * 2);
    const CB = VD.CAN_BANG;
    const vd = CB.VONG_CAM_DAI, vr = CB.VONG_CAM_RONG / 2;
    duong([[0, W / 2 - vr], [vd, W / 2 - vr], [vd, W / 2 + vr], [0, W / 2 + vr]]);
    duong([[L, W / 2 - vr], [L - vd, W / 2 - vr], [L - vd, W / 2 + vr], [L, W / 2 + vr]]);
    duong([[0, W / 2 - 6], [4, W / 2 - 6], [4, W / 2 + 6], [0, W / 2 + 6]]);
    duong([[L, W / 2 - 6], [L - 4, W / 2 - 6], [L - 4, W / 2 + 6], [L, W / 2 + 6]]);
    tron(vd, W / 2, 4, -Math.PI / 2 + 0.75, Math.PI / 2 - 0.75);
    tron(L - vd, W / 2, 4, Math.PI / 2 + 0.75, Math.PI * 1.5 - 0.75);
    for (const [x, y] of [[0, 0], [L, 0], [0, W], [L, W]]) tron(x, y, 1, 0, Math.PI * 2);
    g.fillStyle = 'rgba(255,255,255,0.9)';
    for (const x of [L / 2, CB.CHAM_PHAT_DEN, L - CB.CHAM_PHAT_DEN]) {
      const [a, b, s] = chieu(x, W / 2, 0);
      g.beginPath(); g.ellipse(a, b, s * 0.2, s * 0.08, 0, 0, Math.PI * 2); g.fill();
    }
  }

  /* ---------- Khung thành ---------- */
  function veKhung(t, ben) {
    const g = R.ctx; const CB = VD.CAN_BANG;
    const gx = ben === 0 ? 0 : t.L, sau = ben === 0 ? -1.5 : t.L + 1.5;
    const y0 = t.W / 2 - t.G / 2, y1 = t.W / 2 + t.G / 2, H = t.H;
    // Lưới phồng ra quanh chỗ bóng chạm khi có bàn thắng
    const lr = R.luoiRung && R.luoiRung.ben === ben ? R.luoiRung : null;
    const P = (x, y, z) => {
      if (lr && Math.abs(x - gx) > 0.5) {
        const k = Math.exp(-((y - lr.y) ** 2 + (z - lr.z) ** 2) / 1.6) * Math.sin(lr.t * 14) * lr.t * 1.1;
        x += (ben === 0 ? -1 : 1) * k;
      }
      return chieu(x, y, z);
    };
    // lưới
    g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 1;
    for (let i = 0; i <= 12; i++) {
      const y = y0 + (y1 - y0) * i / 12;
      const a = P(sau, y, 0), b = P(sau, y, H * 0.85), c = P(gx, y, H);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.stroke();
    }
    for (let i = 0; i <= 6; i++) {
      const z = H * 0.85 * i / 6;
      const a = P(sau, y0, z), b = P(sau, y1, z);
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
      for (const y of [y0, y1]) {
        const c = P(sau, y, z), d = P(gx, y, z * H / (H * 0.85));
        g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke();
      }
    }
    // khung
    const s = R.F / (R.D + t.W / 2);
    g.strokeStyle = '#ffffff'; g.lineWidth = Math.max(2, s * 0.14); g.lineCap = 'round';
    const a = P(gx, y0, 0), b = P(gx, y0, H), c = P(gx, y1, H), d = P(gx, y1, 0);
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke();
    g.lineCap = 'butt';
  }

  /* ---------- Cầu thủ ---------- */
  const MAU_DA = ['#f1c27d', '#e0ac69', '#c68642', '#ffdbac', '#d4a373'];
  const MAU_TOC = ['#1b1b1b', '#2b1d14', '#3b2a20', '#111', '#4a3426'];
  function bam(str) { let h = 0; for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) | 0; return Math.abs(h); }

  function veCauThu(t, p, chon) {
    const g = R.ctx;
    const [sx, sy, u] = chieu(p.x, p.y, 0);
    if (sx < -60 || sx > R.w + 60) return;
    const d = t.doi[p.doi];
    const laTM = p.slot === 0;
    const ao = laTM ? (p.doi === 0 ? '#2ecc71' : '#f1c40f') : d.mau;
    const quan = laTM ? '#222' : d.phu;
    const h = bam(p.ten + p.so);
    const da = MAU_DA[h % MAU_DA.length], toc = MAU_TOC[(h >> 3) % MAU_TOC.length];
    const sanDem = R.sanHienTai && R.sanHienTai.den;
    // bóng đổ
    g.fillStyle = 'rgba(0,0,0,0.25)';
    if (sanDem) {
      for (const k of [-1, 1]) { g.beginPath(); g.ellipse(sx + k * u * 0.35, sy, u * 0.45, u * 0.12, k * 0.3, 0, Math.PI * 2); g.fill(); }
    } else { g.beginPath(); g.ellipse(sx + u * 0.15, sy, u * 0.45, u * 0.14, 0, 0, Math.PI * 2); g.fill(); }
    if (chon) {
      g.strokeStyle = '#ffe14d'; g.lineWidth = Math.max(1.5, u * 0.07);
      g.beginPath(); g.ellipse(sx, sy, u * 0.55, u * 0.2, 0, 0, Math.PI * 2); g.stroke();
    }
    // Vệt tốc độ khi vừa lắc người
    if (p.lachNguoi > 0) {
      g.strokeStyle = 'rgba(255,255,255,' + (p.lachNguoi * 1.4).toFixed(2) + ')'; g.lineWidth = Math.max(1, u * 0.06);
      const v = Math.hypot(p.vx, p.vy) || 1;
      for (const k of [-0.5, 0, 0.5]) {
        const ox = sx - p.vx / v * u * 0.5, oy = sy - u * (1.1 + k * 0.5);
        g.beginPath(); g.moveTo(ox, oy); g.lineTo(ox - p.vx / v * u * 0.9, oy); g.stroke();
      }
    }
    const huong = p.fx >= 0 ? 1 : -1;           // nhìn sang phải hay trái
    const mat = p.fy > 0.6 ? 'sau' : p.fy < -0.6 ? 'truoc' : 'ben';
    g.save();
    g.translate(sx, sy);
    // Tư thế
    let xoay = 0;
    if (p.truot) xoay = huong * 1.25;
    else if (p.nga > 0) xoay = huong * -0.5 * Math.min(1, p.nga * 2);
    else if (p.dangBay && laTM) xoay = (p.bayHuong || 1) * 0.9;
    if (xoay) g.rotate(xoay);
    const dangChay = Math.hypot(p.vx, p.vy) > 0.6;
    const vung = dangChay ? Math.sin(p.chay * 3) * 0.55 : 0;
    const anMung = t.trangThai === 'banThang' && t.doiVuaGhi === p.doi && !laTM;
    const lw = Math.max(1.2, u * 0.13);
    g.lineCap = 'round';
    // chân
    const hongY = -0.92 * u;
    const veChan = (goc, mau) => {
      g.strokeStyle = da; g.lineWidth = lw;
      const gx = Math.sin(goc) * 0.5 * u * huong, gy = hongY + Math.cos(goc) * 0.5 * u;
      g.beginPath(); g.moveTo(0, hongY); g.lineTo(gx, gy); g.stroke();
      g.strokeStyle = mau; g.beginPath(); g.moveTo(gx, gy); g.lineTo(gx + Math.sin(goc * 0.5) * 0.42 * u * huong, gy + 0.42 * u); g.stroke();
      g.fillStyle = '#111'; g.beginPath(); g.ellipse(gx + Math.sin(goc * 0.5) * 0.42 * u * huong + huong * u * 0.06, gy + 0.43 * u, u * 0.11, u * 0.05, 0, 0, Math.PI * 2); g.fill();
    };
    let goc1 = vung, goc2 = -vung;
    if (p.sutAnim > 0) goc1 = 1.1;
    veChan(goc2, quan === '#222' ? '#ddd' : quan);
    veChan(goc1, quan === '#222' ? '#ddd' : quan);
    // quần
    g.fillStyle = quan;
    g.fillRect(-0.2 * u, -1.05 * u, 0.4 * u, 0.25 * u);
    // tay sau
    const tay = (goc, truoc) => {
      g.strokeStyle = truoc ? da : shade(da);
      g.lineWidth = lw * 0.85;
      let gx = Math.sin(goc) * 0.5 * u * huong, gy = -1.38 * u + Math.cos(goc) * 0.5 * u;
      if (anMung || (laTM && p.dangBay)) { gx = huong * 0.15 * u * (truoc ? 1 : -1); gy = -2.0 * u; }
      if (laTM && p.camTay) { gx = huong * 0.35 * u; gy = -1.0 * u; }
      g.beginPath(); g.moveTo(0, -1.38 * u); g.lineTo(gx, gy); g.stroke();
      if (laTM) { g.fillStyle = '#eee'; g.beginPath(); g.arc(gx, gy, u * 0.08, 0, Math.PI * 2); g.fill(); }
    };
    tay(-vung * 0.8, false);
    // áo
    g.fillStyle = ao;
    bo(g, -0.24 * u, -1.5 * u, 0.48 * u, 0.5 * u, 0.08 * u); g.fill();
    // viền áo màu phụ
    g.fillStyle = laTM ? '#111' : d.phu;
    g.fillRect(-0.24 * u, -1.1 * u, 0.48 * u, 0.06 * u);
    if (u > 18 && mat === 'sau') {
      g.fillStyle = laTM ? '#111' : d.phu;
      g.font = 'bold ' + Math.round(u * 0.3) + 'px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(p.so), 0, -1.27 * u);
    }
    tay(vung * 0.8, true);
    // đầu
    g.fillStyle = da;
    g.beginPath(); g.arc(0, -1.68 * u, 0.17 * u, 0, Math.PI * 2); g.fill();
    g.fillStyle = toc;
    g.beginPath();
    if (mat === 'sau') g.arc(0, -1.7 * u, 0.175 * u, 0, Math.PI * 2);
    else g.arc(-huong * 0.03 * u, -1.74 * u, 0.17 * u, Math.PI * (huong > 0 ? 0.95 : 1.05), Math.PI * (huong > 0 ? 2.25 : -0.25), huong < 0);
    g.fill();
    if (mat !== 'sau' && u > 14) {
      g.fillStyle = '#222';
      g.beginPath(); g.arc(huong * 0.08 * u, -1.68 * u, Math.max(0.8, u * 0.025), 0, Math.PI * 2); g.fill();
    }
    g.restore();

    // Người sẽ được chọn khi bấm Đổi người (khi phòng ngự): tam giác rỗng trên đầu
    if (!chon && t.nguoiDoiTiep === p && d.laNguoi) {
      const y = sy - 2.05 * u;
      g.strokeStyle = 'rgba(255,225,77,0.9)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(sx - 5, y - 8); g.lineTo(sx + 5, y - 8); g.lineTo(sx, y); g.closePath(); g.stroke();
    }
    // Đồng đội đang chạy chỗ (khi đội người chơi có bóng): mũi tên nhỏ trên đầu chỉ hướng tấn công
    if (!chon && p.doi === 0 && d.laNguoi && p.vaiChay && (p.vaiChay === 'chayTiep' || (VD.VAI_CHAY[p.vaiChay] && VD.VAI_CHAY[p.vaiChay].tc))) {
      const y = sy - 2.05 * u, s3 = Math.max(4, u * 0.16);
      g.strokeStyle = p.butToc > 0 ? '#ffe14d' : 'rgba(255,255,255,0.85)'; g.lineWidth = Math.max(1.5, u * (p.butToc > 0 ? 0.09 : 0.06)); g.lineCap = 'round';
      for (const k of [0, 1]) {
        const x0 = sx - s3 * 0.6 + k * s3 * 0.9;
        g.beginPath(); g.moveTo(x0, y - s3); g.lineTo(x0 + s3 * 0.8, y - s3 * 0.5); g.lineTo(x0, y); g.stroke();
      }
    }
    // Thanh lực (kiểu PES: hiện dưới chân, màu theo loại nút)
    if (chon && t.sac >= 0) {
      const w = Math.max(44, u * 1.6), x = sx - w / 2, y = sy + u * 0.28;
      const v = Math.min(1, t.sac);
      const mau = { a: '#4cd964', b: v > 0.92 ? '#ff3b30' : '#ff7a59', c: '#4aa8ff', d: '#ffa53b' }[t.sacLoai || 'b'];
      g.fillStyle = 'rgba(0,0,0,0.65)'; bo(g, x - 2, y - 2, w + 4, 10, 4); g.fill();
      g.fillStyle = mau; g.fillRect(x, y, w * v, 6);
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1;
      for (const m of [0.33, 0.66]) { g.beginPath(); g.moveTo(x + w * m, y); g.lineTo(x + w * m, y + 6); g.stroke(); }
      if (t.sacLoai && VD.TEN_SAC) {
        const ten = t.sacLoai === 'b' && t.ngamSut ? { dat: 'Đặt lòng', thuong: 'Sút', cang: 'Sút căng', lop: 'Lốp bóng' }[t.ngamSut.kieu] : VD.TEN_SAC[t.sacLoai];
        g.font = 'bold 10px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(ten, sx, y + 9);
        g.fillStyle = '#fff'; g.fillText(ten, sx, y + 9);
      }
    }
    // Máy tính: gợi ý phím nên bấm ngay trên đầu cầu thủ
    if (chon && R.goiYPhim && t.goiY && VD.DieuKhien) {
      const coB = t.bong.chu === p;
      const ten = coB || t.nguoiNhan === p ? { a: 'Chuyền', b: 'Sút!', c: 'Chọc khe', d: 'Bổng' }[t.goiY] : { a: 'Áp sát', b: 'Tắc!', c: 'Gọi người', d: 'Đổi' }[t.goiY];
      const chu = VD.DieuKhien.PHIM[t.goiY] + ' · ' + ten;
      const y = sy - 2.05 * u - (t.sac >= 0 ? 44 : 30);
      g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const w = g.measureText(chu).width + 12;
      const nhay = 0.75 + 0.25 * Math.sin(R.giay * 8);
      g.globalAlpha = nhay;
      g.fillStyle = t.goiY === 'b' ? '#e63946' : t.goiY === 'c' ? '#2176d6' : '#2ea043';
      bo(g, sx - w / 2, y - 8, w, 16, 8); g.fill();
      g.fillStyle = '#fff'; g.fillText(chu, sx, y);
      g.globalAlpha = 1;
    }
    if (chon) {
      // mũi tên & tên
      const y = sy - 2.05 * u - (t.sac >= 0 ? 10 : 0);
      g.fillStyle = '#ffe14d'; g.strokeStyle = '#000'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(sx - 6, y - 9); g.lineTo(sx + 6, y - 9); g.lineTo(sx, y); g.closePath(); g.fill(); g.stroke();
      g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'bottom';
      const ten = p.so + ' ' + p.ten.split(' ').slice(-1)[0];
      g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText(ten, sx, y - 10);
      g.fillStyle = '#fff'; g.fillText(ten, sx, y - 10);
    }
  }
  function bo(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  R.bo = bo;
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.round(((n >> 16) & 255) * 0.8), gg = Math.round(((n >> 8) & 255) * 0.8), b = Math.round((n & 255) * 0.8);
    return 'rgb(' + r + ',' + gg + ',' + b + ')';
  }

  /* ---------- Bóng ---------- */
  function veBong(t) {
    const g = R.ctx; const b = t.bong;
    // Vệt bóng khi bóng bay nhanh (sút căng, chuyền dài)
    const v = Math.hypot(b.vx, b.vy);
    R.vet = R.vet || [];
    if (!b.chu && v > 16) R.vet.push([b.x, b.y, b.z]); else if (R.vet.length) R.vet.shift();
    if (R.vet.length > 9) R.vet.shift();
    R.vet.forEach((q, i) => {
      const [vx, vy, s2] = chieu(q[0], q[1], q[2] + 0.13);
      g.fillStyle = 'rgba(255,255,255,' + (0.05 + i * 0.035).toFixed(3) + ')';
      g.beginPath(); g.arc(vx, vy, Math.max(2, s2 * 0.15) * (0.5 + i / 18), 0, Math.PI * 2); g.fill();
    });
    const [hx, hy, s] = chieu(b.x, b.y, 0);
    g.fillStyle = 'rgba(0,0,0,' + Math.max(0.1, 0.3 - b.z * 0.04) + ')';
    g.beginPath(); g.ellipse(hx, hy, s * 0.2, s * 0.07, 0, 0, Math.PI * 2); g.fill();
    const [bx, by] = chieu(b.x, b.y, b.z + 0.13);
    const r = Math.max(3, s * 0.17);
    g.fillStyle = '#fff'; g.strokeStyle = '#222'; g.lineWidth = 1;
    g.beginPath(); g.arc(bx, by, r, 0, Math.PI * 2); g.fill(); g.stroke();
    g.fillStyle = '#222';
    for (let i = 0; i < 3; i++) {
      const a = b.xoay + i * 2.1;
      g.beginPath(); g.arc(bx + Math.cos(a) * r * 0.5, by + Math.sin(a) * r * 0.5, r * 0.28, 0, Math.PI * 2); g.fill();
    }
  }

  /* ---------- HUD: tỉ số, radar, thông báo ---------- */
  function veHud(t, opts) {
    const g = R.ctx;
    const phut = VD.phutHienThi(t);
    const nho = R.w < 560;
    // Bảng tỉ số
    const x = 10, y = 10 + (opts.antoanTren || 0);
    const tenA = rutGon(t.doi[0].ten, nho ? 8 : 14), tenB = rutGon(t.doi[1].ten, nho ? 8 : 14);
    g.font = 'bold ' + (nho ? 12 : 14) + 'px system-ui, sans-serif';
    const wa = g.measureText(tenA).width, wb = g.measureText(tenB).width;
    const W = wa + wb + (nho ? 120 : 140);
    g.fillStyle = 'rgba(10,20,30,0.82)'; bo(g, x, y, W, 28, 6); g.fill();
    g.textBaseline = 'middle';
    let cx = x + 8;
    g.fillStyle = t.doi[0].mau; g.fillRect(cx, y + 7, 5, 14); cx += 10;
    g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(tenA, cx, y + 15); cx += wa + 8;
    g.fillStyle = '#ffe14d'; g.fillText(t.doi[0].banThang + ' - ' + t.doi[1].banThang, cx, y + 15); cx += 40;
    g.fillStyle = '#fff'; g.fillText(tenB, cx, y + 15); cx += wb + 6;
    g.fillStyle = t.doi[1].mau; g.fillRect(cx, y + 7, 5, 14); cx += 12;
    g.fillStyle = '#9fe870'; g.fillText(phut + "'", cx, y + 15);

    // Bảng luân lưu
    if (t.luanLuu) {
      const ll = t.luanLuu, so = Math.max(5, ll.ket[0].length, ll.ket[1].length);
      const pw = 120 + so * 22, px = R.w / 2 - pw / 2, py = 10;
      g.fillStyle = 'rgba(10,20,30,0.88)'; bo(g, px, py, pw, 66, 10); g.fill();
      g.font = '900 12px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillStyle = '#ffe14d'; g.fillText('LOẠT SÚT LUÂN LƯU', R.w / 2, py + 12);
      for (const di of [0, 1]) {
        const yy = py + 31 + di * 21;
        g.textAlign = 'left'; g.font = 'bold 12px system-ui, sans-serif'; g.fillStyle = '#fff';
        g.fillText(rutGon(t.doi[di].ten, 10), px + 10, yy);
        for (let i = 0; i < so; i++) {
          const k = ll.ket[di][i], cx = px + 100 + i * 22;
          g.beginPath(); g.arc(cx, yy, 7, 0, Math.PI * 2);
          if (k === true) { g.fillStyle = '#34c759'; g.fill(); }
          else if (k === false) { g.fillStyle = '#ff3b30'; g.fill(); }
          else { g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.5; g.stroke(); }
        }
      }
    }
    // Thanh thế trận (ngay dưới bảng tỉ số): lệch về đội đang ép sân
    {
      const bw = W, bx0 = x, by0 = y + 31, giua = bx0 + bw / 2;
      g.fillStyle = 'rgba(10,20,30,0.7)'; g.fillRect(bx0, by0, bw, 5);
      const v = VD.kep(t.theTran || 0, -1, 1);
      g.fillStyle = v >= 0 ? t.doi[0].mau : t.doi[1].mau;
      if (v >= 0) g.fillRect(giua - bw / 2 * v, by0, bw / 2 * v, 5);
      else g.fillRect(giua, by0, bw / 2 * -v, 5);
      g.fillStyle = '#fff'; g.fillRect(giua - 0.5, by0 - 1, 1, 7);
    }
    // Radar (bản đồ nhỏ)
    const rw = nho ? 110 : 150, rh = rw * t.W / t.L;
    // Màn hình dọc: radar lên góc trên bên trái cho khỏi vướng cụm nút
    const doc = R.h > R.w;
    // điện thoại nằm ngang màn hình hẹp: dời radar sang trái để khỏi đè nút Tăng tốc
    const rx = doc ? 10 : (opts.antoanDuoi && R.w < 900 ? R.w * 0.3 - rw / 2 : R.w / 2 - rw / 2), ry = doc ? 10 + (opts.antoanTren || 0) + 44 : R.h - rh - (opts.antoanDuoi || 0) - 8;
    g.fillStyle = 'rgba(20,60,30,0.55)'; g.fillRect(rx, ry, rw, rh);
    g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 1; g.strokeRect(rx, ry, rw, rh);
    g.beginPath(); g.moveTo(rx + rw / 2, ry); g.lineTo(rx + rw / 2, ry + rh); g.stroke();
    const kx = rw / t.L, ky = rh / t.W;
    // khung camera
    const nua = (R.w / 2) / (R.F / (R.D + t.W / 2));
    g.strokeStyle = 'rgba(255,255,255,0.25)';
    const kx0 = Math.max(0, (R.camX - nua) * kx), kx1 = Math.min(rw, (R.camX + nua) * kx);
    g.strokeRect(rx + kx0, ry, kx1 - kx0, rh);
    for (const p of t.cauThu) {
      g.fillStyle = p === t.dieuKhien ? '#ffe14d' : t.doi[p.doi].mau;
      const px = rx + p.x * kx, py = ry + rh - p.y * ky;
      g.beginPath(); g.arc(px, py, p === t.dieuKhien ? 3.2 : 2.4, 0, Math.PI * 2); g.fill();
      g.strokeStyle = 'rgba(0,0,0,0.5)'; g.stroke();
    }
    g.fillStyle = '#fff';
    g.beginPath(); g.arc(rx + t.bong.x * kx, ry + rh - t.bong.y * ky, 2, 0, Math.PI * 2); g.fill();

    // Thể lực người đang điều khiển
    const c = t.dieuKhien;
    if (c && t.doi[0].laNguoi) {
      const bw = rw, bx = rx, by = ry - 9;
      g.fillStyle = 'rgba(0,0,0,0.5)'; g.fillRect(bx, by, bw, 5);
      g.fillStyle = c.theLuc > 50 ? '#34c759' : c.theLuc > 20 ? '#ffcc00' : '#ff3b30';
      g.fillRect(bx, by, bw * c.theLuc / 100, 5);
    }

    // Thông báo giữa màn hình
    const tb = R.thongBao;
    for (let i = tb.length - 1; i >= 0; i--) { tb[i].t -= opts.dt; if (tb[i].t <= 0) tb.splice(i, 1); }
    tb.forEach((m, i) => {
      const a = Math.min(1, m.t * 2, (m.tong - m.t) * 6 + 0.2);
      g.globalAlpha = a;
      // màn hình thấp (điện thoại nằm ngang): chữ nhỏ hơn để không che sân
      const thap = R.h < 500;
      const co = m.to ? Math.min(64, R.w / 9, R.h * (thap ? 0.1 : 0.14)) : (nho || thap ? 14 : 19);
      if (m.to && thap) g.globalAlpha = a * 0.9;
      g.font = '900 ' + co + 'px system-ui, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      const yy = m.to ? R.h * 0.36 : R.h * 0.2 + i * 30;
      g.lineWidth = m.to ? 8 : 4; g.strokeStyle = 'rgba(0,0,0,0.75)'; g.strokeText(m.chu, R.w / 2, yy);
      g.fillStyle = m.mau || '#fff'; g.fillText(m.chu, R.w / 2, yy);
      if (m.phu) {
        g.font = 'bold ' + (nho || thap ? 12 : 18) + 'px system-ui, sans-serif';
        g.lineWidth = 4; g.strokeText(m.phu, R.w / 2, yy + co * 0.8);
        g.fillStyle = '#fff'; g.fillText(m.phu, R.w / 2, yy + co * 0.8);
      }
      g.globalAlpha = 1;
    });
  }
  function rutGon(s, n) { return s.length > n ? s.slice(0, n - 1) + '…' : s; }

  R.bao = function (chu, opt) {
    opt = opt || {};
    const tong = opt.t || 1.6;
    if (!opt.to) R.thongBao = R.thongBao.filter((m) => m.to);
    R.thongBao.push({ chu, t: tong, tong, to: !!opt.to, mau: opt.mau, phu: opt.phu });
  };

  /* ---------- Hiệu ứng ---------- */
  function veMua(dt) {
    const g = R.ctx;
    while (R.mua.length < 140) R.mua.push({ x: Math.random() * R.w, y: Math.random() * R.h, v: 500 + Math.random() * 300 });
    g.strokeStyle = 'rgba(200,220,255,0.35)'; g.lineWidth = 1;
    g.beginPath();
    for (const m of R.mua) {
      m.y += m.v * dt; m.x -= m.v * dt * 0.15;
      if (m.y > R.h) { m.y = -10; m.x = Math.random() * (R.w + 60); }
      g.moveTo(m.x, m.y); g.lineTo(m.x + 3, m.y - 14);
    }
    g.stroke();
    g.fillStyle = 'rgba(40,50,70,0.15)'; g.fillRect(0, 0, R.w, R.h);
  }
  function veHoaGiay(dt) {
    const g = R.ctx;
    for (let i = R.hoaGiay.length - 1; i >= 0; i--) {
      const h = R.hoaGiay[i];
      h.vy += 300 * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.t -= dt; h.a += dt * 8;
      if (h.t <= 0 || h.y > R.h) { R.hoaGiay.splice(i, 1); continue; }
      g.fillStyle = h.m; g.save(); g.translate(h.x, h.y); g.rotate(h.a); g.fillRect(-4, -2, 8, 4); g.restore();
    }
  }
  R.rungManHinh = function (giay, manh) { R.rungCam = Math.max(R.rungCam || 0, giay); R.rungManh = Math.max(manh, R.rungCam > 0 ? (R.rungManh || 0) : 0); };
  R.giamChuyenDong = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  R.banHoaGiay = function (mau) {
    for (let i = 0; i < 90; i++) {
      R.hoaGiay.push({ x: R.w / 2 + (Math.random() - 0.5) * R.w * 0.6, y: R.h * 0.3, vx: (Math.random() - 0.5) * 500, vy: -200 - Math.random() * 400,
        t: 2.5, a: Math.random() * 6, m: [mau, '#ffe14d', '#ffffff', '#ff5d8f', '#4cc9f0'][i % 5] });
    }
  };

  /* ---------- Vẽ một khung hình ---------- */
  R.veTran = function (t, dt, opts) {
    opts = opts || {};
    const g = R.ctx;
    R.giay += dt;
    if (R.rung > 0) R.rung -= dt;
    g.setTransform(R.dpr, 0, 0, R.dpr, 0, 0);
    // Rung màn hình (sút căng, trúng cột, bàn thắng)
    if (R.rungCam > 0 && !R.giamChuyenDong) {
      R.rungCam -= dt;
      const m = R.rungManh * Math.min(1, R.rungCam * 6);
      g.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }
    if (R.luoiRung) { R.luoiRung.t -= dt; if (R.luoiRung.t <= 0) R.luoiRung = null; }
    capNhatCamera(t, dt);
    const san = VD.SAN[opts.san || 0];
    R.sanHienTai = san;
    R.goiYPhim = !!opts.goiYPhim;
    veNen(t, san);
    veQuangCao(t, san);
    veSan(t, san);
    // sắp xếp theo độ sâu: xa vẽ trước
    // Dấu ngắm trên khung thành khi đang giữ nút Sút (màu/tên theo kiểu sút)
    if (opts.hienChon && t.ngamSut && t.sacLoai === 'b') {
      const gx = t.doi[0].huong > 0 ? t.L : 0;
      const ns = t.ngamSut, mau = { dat: '#4cd964', thuong: '#ffcc00', cang: '#ff3b30', lop: '#4aa8ff' }[ns.kieu];
      const z = ns.kieu === 'lop' ? 1.7 : ns.kieu === 'dat' ? 0.5 : 1.0;
      const [a3, b3, s3] = chieu(gx, ns.y, z);
      const r3 = Math.max(10, s3 * 0.45);
      g.globalAlpha = 0.25 + 0.15 * Math.sin(R.giay * 10); g.fillStyle = mau;
      g.beginPath(); g.arc(a3, b3, r3, 0, Math.PI * 2); g.fill(); g.globalAlpha = 1;
      g.strokeStyle = mau; g.lineWidth = 2.5;
      g.beginPath(); g.arc(a3, b3, r3, 0, Math.PI * 2); g.stroke();
      g.beginPath(); g.moveTo(a3 - r3 * 1.5, b3); g.lineTo(a3 + r3 * 1.5, b3); g.moveTo(a3, b3 - r3 * 1.5); g.lineTo(a3, b3 + r3 * 1.5); g.stroke();
    }
    // Đánh dấu người sắp nhận / điểm rơi khi đang giữ nút chuyền
    if (opts.hienChon && t.nham && t.sacLoai && t.sacLoai !== 'b') {
      const nx = t.nham.r ? t.nham.r.x : t.nham.diem.x, ny = t.nham.r ? t.nham.r.y : t.nham.diem.y;
      const [a2, b2, s2] = chieu(nx, ny, 0);
      // Màu theo độ an toàn của đường chuyền: xanh = an toàn, vàng = có rủi ro, đỏ = dễ bị cắt
      const an = t.nham.an != null ? t.nham.an : 0.3, kip = t.nham.kip != null ? t.nham.kip : 0;
      const mauAT = an > 0.2 && kip > -0.15 ? '#4cd964' : an > -0.15 && kip > -0.35 ? '#ffcc00' : '#ff3b30';
      g.strokeStyle = mauAT; g.lineWidth = Math.max(2, s2 * 0.09);
      g.setLineDash([5, 4]);
      g.beginPath(); g.ellipse(a2, b2, s2 * 0.75, s2 * 0.26, 0, 0, Math.PI * 2); g.stroke();
      g.setLineDash([]);
      if (t.nham.tat) {
        g.font = 'bold 11px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'top';
        g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.7)'; g.strokeText('Tạt', a2, b2 + s2 * 0.3);
        g.fillStyle = '#fff'; g.fillText('Tạt', a2, b2 + s2 * 0.3);
      }
    }
    const ds = [];
    for (const p of t.cauThu) ds.push({ y: p.y, ve: () => veCauThu(t, p, opts.hienChon && p === t.dieuKhien) });
    ds.push({ y: t.bong.y - 0.05, ve: () => veBong(t) });
    for (const ben of [0, 1]) ds.push({ y: t.W / 2 + t.G / 2 + 0.05, ve: () => veKhung(t, ben) });
    ds.sort((a, b) => b.y - a.y);
    for (const d of ds) d.ve();
    if (san.den) {
      const vg = g.createRadialGradient(R.w / 2, R.h / 2, R.h * 0.3, R.w / 2, R.h / 2, R.w * 0.8);
      vg.addColorStop(0, 'rgba(0,0,20,0)'); vg.addColorStop(1, 'rgba(0,0,20,0.35)');
      g.fillStyle = vg; g.fillRect(0, 0, R.w, R.h);
    }
    if (opts.mua) veMua(dt);
    veHoaGiay(dt);
    if (opts.phatLai) {
      // Khung phát lại: viền đen trên dưới + nhãn
      const vien = Math.round(R.h * 0.07);
      g.fillStyle = 'rgba(0,0,0,0.85)'; g.fillRect(0, 0, R.w, vien); g.fillRect(0, R.h - vien, R.w, vien);
      g.font = '900 ' + Math.max(14, vien * 0.5) + 'px system-ui, sans-serif'; g.textBaseline = 'middle';
      g.textAlign = 'left'; g.fillStyle = (R.giay * 2) % 2 < 1 ? '#ff3b30' : '#8a1f1a';
      g.beginPath(); g.arc(20, vien / 2, 6, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#fff'; g.fillText('PHÁT LẠI', 34, vien / 2);
      g.textAlign = 'right'; g.font = 'bold 12px system-ui, sans-serif'; g.fillStyle = 'rgba(255,255,255,0.75)';
      g.fillText('Chạm / bấm nút bất kỳ để bỏ qua', R.w - 70, R.h - vien / 2);
      return;
    }
    if (!opts.anHud) veHud(t, Object.assign({ dt }, opts));
  };
})(globalThis.VD = globalThis.VD || {});
