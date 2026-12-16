// =====================================================================
//  ĐỘNG VẬT, QUÁI & TRÙM: sinh quái, trí khôn đơn giản, đánh nhau,
//  đạn bay, các chiêu của 3 trùm (có vòng cảnh báo đỏ để kịp né).
// =====================================================================

function taoQuai(loai, x, y) {
  const d = QUAI[loai], k = DOKHO();
  const hs = loai === 'soiDem' ? CB.HE_SO_DAO[S.dao] : { mau: 1, danh: 1 };
  const mau = d.mau * hs.mau * (d.trum ? k.trumMau : k.quaiMau);
  return {
    loai, d, x, y, r: d.r, mau, mauMax: mau, danh: d.danh * hs.danh * k.quaiDanh, toc: d.toc,
    vx: 0, vy: 0, wx: 0, wy: 0, tg: 0, huong: 1, nhay: 0, gong: 0, hoi: 0, so: 0, gian: false,
    anim: Math.random() * 10, mo: 0, tan: false, z: 0, an: false, chetT: 0, dangDi: false,
  };
}

// Loài nào sống ở loại đất nào
function hopMoiTruong(loai, t) {
  switch (loai) {
    case 'cuaBien': case 'haiAu': return t === T.CAT || t === T.NONG;
    case 'caSauCon': return t === T.BUN || t === T.NONG;
    case 'echDoc': return t === T.BUN || t === T.CO;
    default: return t !== T.NONG && t !== T.SAU && t !== T.HO && t !== T.NHAM;
  }
}
function oNgauNhienCho(loai, xaNguoi) {
  const w = R.w, N = w.N, O = CB.O;
  for (let k = 0; k < 120; k++) {
    const tx = 3 + Math.floor(Math.random() * (N - 6)), ty = 3 + Math.floor(Math.random() * (N - 6)), kk = ty * N + tx;
    if (!w.toi[kk] || !hopMoiTruong(loai, w.o[kk]) || chan(tx, ty, false)) continue;
    const x = (tx + 0.5) * O, y = (ty + 0.5) * O;
    if (kc(x, y, S.p.x, S.p.y) < xaNguoi) continue;
    if (w.san && kc(tx, ty, w.san.tx, w.san.ty) < CB.BAN_KINH_SAN_TRUM + 3) continue;
    if (ganLua(x, y, 170)) continue;
    return { x, y };
  }
  return null;
}
function oGanNguoi(loai) {
  const O = CB.O;
  for (let k = 0; k < 40; k++) {
    const g = Math.random() * Math.PI * 2, r = ngauNhien(380, 520);
    const x = S.p.x + Math.cos(g) * r, y = S.p.y + Math.sin(g) * r;
    const tx = Math.floor(x / O), ty = Math.floor(y / O);
    if (tx < 3 || ty < 3 || tx >= R.w.N - 3 || ty >= R.w.N - 3) continue;
    if (!R.w.toi[ty * R.w.N + tx] || chan(tx, ty, false) || oTai(R.w, tx, ty) === T.NONG) continue;
    if (ganLua(x, y, 170)) continue;
    if (R.w.san && kc(tx, ty, R.w.san.tx, R.w.san.ty) < CB.BAN_KINH_SAN_TRUM + 3) continue;
    return { x, y };
  }
  return null;
}

function sinhQuaiBanDau() {
  const d = DAO[S.dao];
  for (const [loai, n] of d.quai) for (let i = 0; i < n; i++) {
    const o = oNgauNhienCho(loai, 7 * CB.O);
    if (o) R.quai.push(taoQuai(loai, o.x, o.y));
  }
  if (d.trum && !S.trum[d.trum]) {
    const s = R.w.san, q = taoQuai(d.trum, (s.tx + 0.5) * CB.O, (s.ty + 0.5) * CB.O);
    q.thuc = false; q.tc = 1; q.deTu = 0;
    R.quai.push(q); R.trum = q;
  }
  R.demHoi = CB.GIAY_HOI_QUAI; R.demSinh = 4;
}
function datLaiTrum(q) {
  const s = R.w.san;
  q.x = (s.tx + 0.5) * CB.O; q.y = (s.ty + 0.5) * CB.O;
  q.mau = q.mauMax; q.thuc = false; q.chieu = null; q.an = false; q.z = 0; q.gong = 0; q.tc = 1;
  R.canh = [];
  R.quai = R.quai.filter(o => !o.deTu);
}

// ---------- Mỗi khung hình ----------
function capNhatQuai(dt) {
  const P = S.p, dem = laDem();
  // Bổ sung quái ban ngày
  R.demHoi -= dt;
  if (R.demHoi <= 0) {
    R.demHoi = CB.GIAY_HOI_QUAI;
    for (const [loai, n] of DAO[S.dao].quai) {
      if (R.quai.filter(q => q.loai === loai && !q.deTu).length < n) {
        const o = oNgauNhienCho(loai, 380);
        if (o) R.quai.push(taoQuai(loai, o.x, o.y));
      }
    }
  }
  // Quái đêm
  if (dem && ngay() >= CB.SOI_TU_DEM) {
    R.demSinh -= dt;
    if (R.demSinh <= 0) {
      R.demSinh = CB.GIAY_SINH_QUAI_DEM[S.dao];
      const soDem = R.quai.filter(q => q.d.dem && !q.tan).length;
      if (soDem < CB.QUAI_DEM_TOI_DA[S.dao]) {
        const ds = DAO[S.dao].dem, loai = ds[Math.floor(Math.random() * ds.length)];
        const o = oGanNguoi(loai);
        if (o) { const q = taoQuai(loai, o.x, o.y); q.d = Object.assign({}, q.d, { dem: true }); R.quai.push(q); }
      }
    }
  } else if (!dem) {
    for (const q of R.quai) if (q.d.dem && !q.tan) q.tan = true;
  }

  for (const q of R.quai) {
    if (q.chetT > 0) { q.chetT -= dt; continue; }
    if (q.mau <= 0) continue;
    q.anim += dt;
    q.nhay = Math.max(0, q.nhay - dt);
    q.hoi = Math.max(0, q.hoi - dt);
    q.mo = Math.min(1, q.mo + dt * 2);
    if (q.tan) { q.mo = Math.max(0, q.mo - dt * 3); if (q.mo <= 0) q.xoa = true; }
    if (q.d.trum) { capNhatTrum(q, dt); continue; }
    if (kc(q.x, q.y, P.x, P.y) > 950 && !q.deTu) continue;   // quái ở xa: đứng ngủ cho nhẹ máy
    capNhatThu(q, dt);
  }
  R.quai = R.quai.filter(q => !q.xoa && !(q.mau <= 0 && q.chetT <= 0));

  // Bẫy gai
  for (const c of S.ct[S.dao]) {
    if (c.t !== 'bayThu') continue;
    c.hoi = Math.max(0, (c.hoi || 0) - dt);
    if (c.hoi > 0) continue;
    const bx = (c.tx + 0.5) * CB.O, by = (c.ty + 0.5) * CB.O;
    for (const q of R.quai) if (q.mau > 0 && !q.d.bay && !q.an && kc(q.x, q.y, bx, by) < 20 + q.r) {
      thuongQuai(q, 30 * CB.HE_SO_DAO[S.dao].mau, 0, 0); c.hoi = 2.5; break;
    }
  }

  // Vòng cảnh báo của trùm
  for (const c of R.canh) {
    c.t -= dt;
    if (c.t <= 0 && !c.xong) {
      c.xong = true;
      let trung = false;
      const d = kc(P.x, P.y, c.x, c.y);
      if (c.loai === 'non') {
        const g = Math.atan2(P.y - c.y, P.x - c.x);
        let lech = Math.abs(((g - c.goc) + Math.PI * 3) % (Math.PI * 2) - Math.PI);
        trung = d <= c.r && lech <= c.rong;
      } else trung = d <= c.r + CB.BAN_KINH;
      if (trung) danhNguoi(c.dmg, c.nguon);
      R.rung = Math.max(R.rung, 0.3 * CB.RUNG_MAN_HINH);
      R.suKien('canhNo', c);
    }
  }
  R.canh = R.canh.filter(c => c.t > -0.25);

  // Đạn bay
  for (const b of R.dan) {
    b.x += b.vx * dt; b.y += b.vy * dt; b.song -= dt;
    if (b.ban === 'nguoi') {
      for (const q of R.quai) {
        if (q.mau <= 0 || q.an || q.tan) continue;
        if (kc(b.x, b.y, q.x, q.y - 8) < q.r + b.r + 4) { thuongQuai(q, b.dmg, b.vx / 460, b.vy / 460); b.song = 0; break; }
      }
    } else if (kc(b.x, b.y, P.x, P.y - 10) < b.r + CB.BAN_KINH + 2) { danhNguoi(b.dmg, b.nguon); b.song = 0; }
  }
  R.dan = R.dan.filter(b => b.song > 0);
}

// Động vật thường
function capNhatThu(q, dt) {
  const P = S.p, dx = P.x - q.x, dy = P.y - q.y, d = Math.hypot(dx, dy) || 1, d0 = q.d;
  let mx = 0, my = 0, toc = q.toc;
  const hung = (d0.kieu === 'du' || (d0.kieu === 'trungLap' && q.gian)) && !q.tan && !R.chet;
  if (q.tan) { mx = -dx / d; my = -dy / d; toc *= 1.2; }
  else if (d0.kieu === 'hien' && (d < 100 || q.so > 0)) { q.so -= dt; mx = -dx / d; my = -dy / d; toc *= 1.25; }
  else if (hung && d < (d0.tam || CB.TAM_PHAT_HIEN) * (q.gian ? 2 : 1) * (d0.dem ? 1.6 : 1)) {
    const lua = d0.dem ? ganLua(q.x, q.y, 105) : null;
    if (lua) { const lx = (lua.tx + 0.5) * CB.O, ly = (lua.ty + 0.5) * CB.O, l = kc(q.x, q.y, lx, ly) || 1; mx = (q.x - lx) / l; my = (q.y - ly) / l; }
    else if (q.gong > 0) {
      q.gong -= dt;
      if (q.gong <= 0) { if (d < q.r + CB.BAN_KINH + 18) danhNguoi(q.danh, q); q.hoi = 1.1; }
    } else if (d < q.r + CB.BAN_KINH + 8 && q.hoi <= 0) q.gong = CB.GIAY_GONG_DON;
    else if (d > q.r + CB.BAN_KINH + 2) { mx = dx / d; my = dy / d; }
  } else {
    q.tg -= dt;
    if (q.tg <= 0) {
      q.tg = ngauNhien(1, 3.5);
      const g = Math.random() * Math.PI * 2, dung = Math.random() < 0.4;
      q.wx = dung ? 0 : Math.cos(g); q.wy = dung ? 0 : Math.sin(g);
    }
    mx = q.wx; my = q.wy; toc *= 0.4;
  }
  // Kiểu di chuyển riêng
  if (d0.nhay) { const c = (q.anim % 0.9); if (c > 0.5) { mx = 0; my = 0; } else toc *= 1.5; q.z = c < 0.5 ? Math.sin(c / 0.5 * Math.PI) * 8 : 0; }
  if (d0.bay) { q.z = 14 + Math.sin(q.anim * 6) * 3; mx += Math.sin(q.anim * 3.3) * 0.3; my += Math.cos(q.anim * 2.7) * 0.3; }
  if (mx || my) q.huong = mx < 0 ? -1 : 1;
  // Không cho thú đi bộ lội ra biển sâu, cua chỉ quanh bãi cát
  const vx = (mx * toc + q.vx) * dt, vy = (my * toc + q.vy) * dt;
  if (d0.bay || oCua(q.x + vx * 4, q.y + vy * 4) !== T.SAU) q.dangDi = diChuyen(q, vx, vy, !!d0.bay);
  else { q.tg = 0; q.dangDi = false; }
  q.vx *= Math.pow(0.004, dt); q.vy *= Math.pow(0.004, dt);
}

// ---------- Gây sát thương ----------
function thuongQuai(q, dmg, hx, hy) {
  if (q.an || q.mau <= 0 || q.tan) return;
  dmg = Math.max(1, dmg);
  q.mau -= dmg; q.nhay = 0.14;
  chuBay(q.x + ngauNhien(-6, 6), q.y - q.r - 16 - q.z, String(Math.round(dmg)), '#ffd36b');
  if (!q.d.trum) { q.vx += hx * 260; q.vy += hy * 260; q.gong = 0; }
  if (q.d.kieu === 'hien') q.so = 3;
  q.gian = true;
  if (q.d.trum && !q.thuc) { q.thuc = true; R.banner('⚠️ ' + q.d.ten, 'Trùm đã thức giấc!'); }
  R.rung = Math.max(R.rung, 0.12 * CB.RUNG_MAN_HINH);
  R.suKien('trung', q);
  R.amThanh('trung');
  if (q.mau <= 0) quaiChet(q);
}
function quaiChet(q) {
  q.mau = 0; q.chetT = 0.45;
  S.daHa[q.loai] = (S.daHa[q.loai] || 0) + 1;
  for (const v in q.d.roi) { const [a, b] = q.d.roi[v]; them(v, soNguyen(a, b)); }
  R.suKien('chetQuai', q);
  if (q.d.trum) {
    S.trum[q.loai] = true; R.trum = null; R.canh = [];
    R.quai.forEach(o => { if (o.deTu) o.tan = true; });
    R.banner('🏆 Đã hạ ' + q.d.ten + '!', 'Nhận ' + VAT[Object.keys(q.d.roi)[0]].icon + ' ' + VAT[Object.keys(q.d.roi)[0]].ten);
    R.amThanh('thang');
    kiemTraNV(); R.luu();
  }
}
function danhNguoi(dmg, nguon) {
  if (R.batTu > 0 || R.chet) return;
  const P = S.p, thuc = dmg * (1 - phongThu());
  P.mau -= thuc; R.batTu = 0.55;
  R.rung = Math.max(R.rung, 0.35 * CB.RUNG_MAN_HINH);
  chuBay(P.x, P.y - 44, '-' + Math.round(thuc), '#ff6b6b');
  if (nguon && nguon.d && nguon.d.doc) { if (P.doc <= 0) R.bao('🤢 Bị trúng độc! Ăn 💊 Thuốc Giải Độc hoặc chờ hết.'); P.doc = CB.THOI_GIAN_DOC; }
  if (nguon && nguon.x !== undefined) {
    const l = kc(P.x, P.y, nguon.x, nguon.y) || 1;
    diChuyen(P, (P.x - nguon.x) / l * 16, (P.y - nguon.y) / l * 16, false);
  }
  R.suKien('biDanh', { dmg: thuc, nguon }); R.amThanh('dau');
  if (P.mau <= 0) chet();
}

// ---------- TRÙM ----------
function capNhatTrum(q, dt) {
  const P = S.p, O = CB.O, s = R.w.san, cx = (s.tx + 0.5) * O, cy = (s.ty + 0.5) * O;
  const dP = kc(P.x, P.y, cx, cy);
  if (!q.thuc) {
    if (dP < CB.BAN_KINH_SAN_TRUM * O && !R.chet) {
      q.thuc = true; q.tc = 1.4;
      R.banner('⚠️ ' + q.d.ten, 'Trùm đã thức giấc! Né vòng đỏ nhé.');
      R.amThanh('trum'); R.suKien('trumThuc', q);
    }
    return;
  }
  if (dP > CB.TRUM_HOI_LAI_KHI_XA * O || R.chet) { if (!R.chet) R.bao(q.d.ten + ' quay về hang và hồi sức.'); datLaiTrum(q); return; }
  const g2 = q.mau < q.mauMax * 0.5;
  const dx = P.x - q.x, dy = P.y - q.y, d = Math.hypot(dx, dy) || 1;
  if (!q.chieu || q.chieu !== 'lao') q.huong = dx < 0 ? -1 : 1;

  if (q.chieu) {
    q.ct -= dt;
    xuLyChieu(q, dt, dx, dy, d, g2);
    if (q.ct <= 0) { q.an = false; q.z = 0; q.chieu = null; q.tc = g2 ? ngauNhien(1.1, 1.8) : ngauNhien(1.8, 2.6); }
    return;
  }
  if (q.gong > 0) {
    q.gong -= dt;
    if (q.gong <= 0) { if (d < q.r + CB.BAN_KINH + 28) danhNguoi(q.danh, q); q.hoi = 0.9; R.suKien('canhNo', { x: q.x + dx / d * q.r, y: q.y + dy / d * q.r, r: 30, loai: 'tron' }); }
    return;
  }
  if (d < q.r + CB.BAN_KINH + 14 && q.hoi <= 0) { q.gong = 0.5; return; }
  q.tc -= dt;
  if (q.tc <= 0) { batDauChieu(q, g2, dx, dy, d); return; }
  const toc = q.toc * (g2 ? 1.15 : 1);
  if (d > q.r + CB.BAN_KINH + 6) { q.dangDi = diChuyen(q, dx / d * toc * dt, dy / d * toc * dt, false); }
  giuTrongSan(q);
}
function giuTrongSan(q) {
  const O = CB.O, s = R.w.san, cx = (s.tx + 0.5) * O, cy = (s.ty + 0.5) * O, R0 = (CB.BAN_KINH_SAN_TRUM + 1.5) * O;
  const d = kc(q.x, q.y, cx, cy);
  if (d > R0) { q.x = cx + (q.x - cx) / d * R0; q.y = cy + (q.y - cy) / d * R0; }
}
function canhTron(x, y, r, t, dmg, nguon) { R.canh.push({ loai: 'tron', x, y, r, t, tMax: t, dmg, nguon }); }
function banDan(q, goc, toc, dmg, loai, r) {
  R.dan.push({ x: q.x, y: q.y - q.r * 0.6, vx: Math.cos(goc) * toc, vy: Math.sin(goc) * toc, ban: 'quai', dmg, r: r || 9, song: 3, loai, nguon: q });
}
function goiDeTu(q, loai, n) {
  if (R.quai.filter(o => o.deTu && o.mau > 0).length >= 4) return;
  for (let i = 0; i < n; i++) {
    const g = Math.random() * Math.PI * 2, e = taoQuai(loai, q.x + Math.cos(g) * 60, q.y + Math.sin(g) * 60);
    e.deTu = true; e.gian = true;
    if (vaCham(e.x, e.y, e.r, !!e.d.bay)) { e.x = q.x; e.y = q.y; }
    R.quai.push(e);
  }
}
function batDauChieu(q, g2, dx, dy, d) {
  const P = S.p, goc = Math.atan2(dy, dx);
  let ds;
  if (q.loai === 'khiDotChua') ds = ['nhay', 'nem', 'nhay', ...(g2 ? ['goi'] : [])];
  else if (q.loai === 'caSauChua') ds = ['lan', 'quat', 'phun', ...(g2 ? ['goi', 'lan'] : [])];
  else ds = ['lua', 'phun', 'mua', 'lao', ...(g2 ? ['goi', 'mua'] : [])];
  let c = ds[Math.floor(Math.random() * ds.length)];
  if (c === q.cu && Math.random() < 0.7) c = ds[(ds.indexOf(c) + 1) % ds.length];
  q.cu = c; q.chieu = c; q.dem = 0; q.daCanh = false;
  switch (c) {
    case 'nhay':
      q.ct = 1.0; q.tu = { x: q.x, y: q.y }; q.den = { x: P.x, y: P.y };
      canhTron(P.x, P.y, 78, 1.0, q.danh * 1.4, q); break;
    case 'nem':
      q.ct = 0.9;
      for (let k = -1; k <= 1; k++) banDan(q, goc + k * 0.28, 250, q.danh * 0.7, 'dua', 9);
      if (g2) for (let k = -2; k <= 2; k += 2) banDan(q, goc + k * 0.2, 190, q.danh * 0.6, 'dua', 9);
      break;
    case 'goi':
      q.ct = 0.7; goiDeTu(q, q.loai === 'khiDotChua' ? 'khi' : q.loai === 'caSauChua' ? 'caSauCon' : 'doiLua', 2); break;
    case 'lan':
      q.ct = 2.3; q.an = true; break;
    case 'quat':
      q.ct = 0.95; canhTron(q.x, q.y, 118, 0.9, q.danh * 1.1, q); break;
    case 'phun':
      if (q.loai === 'caSauChua') { q.ct = 0.6; for (let k = -2; k <= 2; k++) banDan(q, goc + k * 0.22, 230, q.danh * 0.6, 'nuoc', 10); }
      else { q.ct = 1.15; R.canh.push({ loai: 'non', x: q.x, y: q.y, goc, rong: 0.5, r: 250, t: 1.0, tMax: 1.0, dmg: q.danh * 1.5, nguon: q }); }
      break;
    case 'lua':
      q.ct = 1.5; break;
    case 'mua':
      q.ct = 1.1;
      for (let k = 0; k < (g2 ? 9 : 7); k++) {
        const g = Math.random() * Math.PI * 2, r = k === 0 ? 0 : ngauNhien(30, 150);
        canhTron(P.x + Math.cos(g) * r, P.y + Math.sin(g) * r, 52, 1.0 + k * 0.12, q.danh * 1.1, q);
      }
      break;
    case 'lao':
      q.ct = 0.95; q.lx = dx / d; q.ly = dy / d; q.daCham = false; q.choLao = 0.35; break;
  }
}
function xuLyChieu(q, dt, dx, dy, d, g2) {
  const P = S.p;
  switch (q.chieu) {
    case 'nhay': {
      const k = kep(1 - q.ct / 1.0, 0, 1);
      q.x = q.tu.x + (q.den.x - q.tu.x) * k; q.y = q.tu.y + (q.den.y - q.tu.y) * k;
      q.z = Math.sin(k * Math.PI) * 70;
      break;
    }
    case 'lan':
      if (q.ct > 0.6) { diChuyen(q, dx / d * q.toc * 1.45 * dt, dy / d * q.toc * 1.45 * dt, false); giuTrongSan(q); }
      else if (!q.daCanh) { q.daCanh = true; canhTron(q.x, q.y, 88, 0.6, q.danh * 1.5, q); }
      if (q.ct < 0.05) q.an = false;
      break;
    case 'lua':
      q.dem -= dt;
      if (q.dem <= 0) {
        q.dem = g2 ? 0.32 : 0.45;
        const g = Math.atan2(dy, dx);
        for (let k = -1; k <= 1; k++) banDan(q, g + k * 0.25, 240, q.danh * 0.65, 'lua', 11);
      }
      break;
    case 'lao':
      if (q.choLao > 0) { q.choLao -= dt; break; }
      diChuyen(q, q.lx * 430 * dt, q.ly * 430 * dt, false); giuTrongSan(q);
      if (!q.daCham && kc(q.x, q.y, P.x, P.y) < q.r + CB.BAN_KINH + 8) { q.daCham = true; danhNguoi(q.danh * 1.3, q); }
      break;
  }
}
