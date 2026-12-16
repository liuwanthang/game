'use strict';
/* ==========================================================================
   HIỆP SĨ NGUYỆT: di chuyển, nhảy, lướt, móc xích, hoá sương, chém, phép
   ========================================================================== */

function capNhatNguoi(dt) {
  const P = G.nguoi, I = NUT;
  P.batTu = Math.max(0, P.batTu - dt);
  P.luotHoi -= dt; P.suongHoi -= dt; P.danhHoi -= dt; P.phepHoi -= dt;
  P.dayLui -= dt; P.dayNgang -= dt; P.xuyenSan -= dt; P.khien -= dt;
  S.mana = Math.min(CS.manaMax, S.mana + CB.HOI_MANA_GIAY * CS.hoiMa * dt);

  if (I.thuocMoi) uongThuoc();
  if (I.doiPhepMoi) doiPhep();
  if (P.moc) { capNhatMoc(P, dt); return; }

  const dir = (I.phai ? 1 : 0) - (I.trai ? 1 : 0);
  P.trongNuoc = oGach(Math.floor((P.x + P.w / 2) / 16), Math.floor((P.y + P.h / 2) / 16)) === T_NUOC;
  const boi = P.trongNuoc && S.kn.lan;

  // --- Lướt ---
  if (I.luotMoi) {
    if (!S.kn.luot) goiY('Bạn chưa có Áo Choàng Gió (hạ trùm Hang Đá Ngầm).');
    else if (P.luotHoi <= 0 && !(P.daLuotKhong && !P.matDat)) {
      P.luotTG = CB.LUOT_TG; P.luotHoi = CB.LUOT_HOI;
      P.luotHuong = dir || P.huong; P.huong = P.luotHuong;
      if (!P.matDat) P.daLuotKhong = true;
      P.danhTG = 0;
      am('luot');
    }
  }
  if (P.luotTG > 0) {
    P.luotTG -= dt;
    if (P.luotTG <= 0 && dangTrongCong(P, 'gio')) P.luotTG = 0.03;
    P.vx = P.luotHuong * CB.LUOT_TOC; P.vy = 0;
    if (Math.random() < 0.6) G.hat.push({ x: P.x + P.w / 2, y: P.y + ngau(4, P.h - 4), vx: -P.luotHuong * 30, vy: 0, mau: '#bfe8ff', song: 0.25, tg: 0, r: 2 });
  } else if (P.dayLui <= 0) {
    let toc = (boi ? CB.BOI_TOC : CB.CHAY) * CS.toc * (P.trongNuoc && !boi ? CB.NUOC_CHAM : 1);
    let muc = dir * toc;
    if (P.dayNgang > 0 && !dir) muc = P.huong * toc;
    P.vx += (muc - P.vx) * Math.min(1, dt * (P.matDat ? 22 : 12));
    if (dir && P.danhTG <= 0) P.huong = dir;
  }
  // --- Trọng lực / bơi ---
  if (P.luotTG <= 0) {
    if (boi) {
      const dy = (I.xuong ? 1 : 0) - (I.len ? 1 : 0);
      P.vy += (dy * CB.BOI_TOC - P.vy) * Math.min(1, dt * 8);
    } else if (P.trongNuoc) {
      P.vy += CB.TRONG_LUC * CB.NUOC_TRONG_LUC * dt;
      if (P.vy > 110) P.vy = 110;
    } else {
      P.vy += CB.TRONG_LUC * dt;
      if (P.vy > CB.ROI_TOI_DA) P.vy = CB.ROI_TOI_DA;
    }
  }
  // --- Nhảy ---
  if (I.nhayMoi) P.demNhay = CB.NHO_NUT_NHAY; else P.demNhay -= dt;
  if (P.demNhay > 0) {
    if (I.xuong && P.matDat && P.tren === T_MOT) { P.xuyenSan = 0.25; P.y += 2; P.demNhay = 0; }
    else if (P.matDat || P.coyote > 0 || P.trongNuoc) {
      P.vy = -(P.trongNuoc && !P.matDat ? CB.NHAY * 0.8 : CB.NHAY);
      P.dangNhay = true; P.demNhay = 0; P.coyote = 0; P.matDat = false;
      am('nhay');
    } else if (I.nhayMoi && P.nhayCon > 0) {
      P.vy = -CB.NHAY_DOI; P.nhayCon--; P.dangNhay = true; P.demNhay = 0;
      hat(P.x + P.w / 2, P.y + P.h, '#ffffff', 8, 60, 0.35);
      am('nhayDoi');
    }
  }
  if (P.dangNhay && !I.nhay && P.vy < 0) { P.vy *= CB.CAT_NHAY; P.dangNhay = false; }
  if (P.vy >= 0) P.dangNhay = false;

  // --- Nút đặc biệt: móc xích hoặc hoá sương ---
  if (I.dacBietMoi) {
    const v = S.kn.moc ? vongGanNhat(P) : null;
    if (v) { P.moc = { v, treo: false }; P.luotTG = 0; P.suongTG = 0; am('moc'); return; }
    if (S.kn.suong && P.suongHoi <= 0) { P.suongTG = CB.SUONG_TG; P.suongHoi = CB.SUONG_TG + CB.SUONG_HOI; am('suong'); }
    else if (!S.kn.suong && !S.kn.moc) goiY('Nút Đặc biệt dùng cho Bùa Sương và Móc Xích (chưa có).');
  }
  if (P.suongTG > 0) {
    P.suongTG -= dt;
    if (P.suongTG <= 0 && dangTrongCong(P, 'song')) P.suongTG = 0.05;
  }
  // --- Chém, phép ---
  if (I.danhMoi && P.danhHoi <= 0 && P.suongTG <= 0) batDauDanh(P, I);
  if (I.phepMoi && P.suongTG <= 0) dungPhep();

  // --- Vật lý ---
  const truoc = P.matDat, vyTruoc = P.vy;
  diChuyen(P, dt, true);
  if (P.matDat) {
    P.coyote = CB.COYOTE; P.nhayCon = S.kn.nhayDoi ? 1 : 0; P.daLuotKhong = false;
    if (!truoc && vyTruoc > 300) hat(P.x + P.w / 2, P.y + P.h, '#cfc6b0', 6, 50, 0.3);
  } else P.coyote -= dt;
  if (P.trongNuoc) P.nhayCon = Math.max(P.nhayCon, S.kn.nhayDoi ? 1 : 0);
  // đứng trên cổng dưới sàn và bấm ↓ → nhắc cần năng lực gì
  if (P.matDat && P.tren === T_CONG && I.xuong) {
    const p = G.phong, ty = Math.floor((P.y + P.h + 2) / 16), tx = Math.floor((P.x + P.w / 2) / 16);
    const d = p.congO.get(ty * p.W + tx);
    if (d) G.chamCong = d;
  }

  if (P.danhTG > 0) { P.danhTG -= dt; xuLyDanh(P); }
  if (P.khien > 0) xuLyKhien(P, dt);
  if (P.suongTG <= 0 && chamO(P, T_GAI)) dapGai(P);
  // nhớ chỗ đứng an toàn để quay về khi dẫm gai
  if (P.matDat && P.tren !== T_CONG) {
    P.anToanTG += dt;
    if (P.anToanTG > 0.15 && !gaiGanChan(P)) { P.anToan = { x: P.x, y: P.y }; P.anToanTG = 0; }
  }
  P.buoc += Math.abs(P.vx) * dt;
}

function gaiGanChan(P) {
  const ty = Math.floor((P.y + P.h - 4) / 16);
  for (let x = Math.floor(P.x / 16) - 1; x <= Math.floor((P.x + P.w) / 16) + 1; x++) if (oGach(x, ty) === T_GAI) return true;
  return false;
}
function dangTrongCong(P, kieu) {
  const p = G.phong;
  for (let y = Math.floor(P.y / 16); y <= Math.floor((P.y + P.h - 0.01) / 16); y++)
    for (let x = Math.floor(P.x / 16); x <= Math.floor((P.x + P.w - 0.01) / 16); x++) {
      if (oGach(x, y) !== T_CONG) continue;
      const d = p.congO.get(y * p.W + x);
      if (d && d.gate.kieu === kieu) return true;
    }
  return false;
}
function vongGanNhat(P) {
  let tot = null, kc = CB.MOC_TAM;
  for (const v of G.phong.vong) {
    const d = Math.hypot(v.x - (P.x + P.w / 2), v.y - (P.y + P.h / 2));
    if (d < kc) { kc = d; tot = v; }
  }
  return tot;
}
// Móc xích: bay thẳng tới vòng (xuyên qua mọi thứ), treo lơ lửng tới khi bấm Nhảy
function capNhatMoc(P, dt) {
  const m = P.moc, I = NUT;
  const tx = m.v.x - P.w / 2, ty = m.v.y + 4;
  P.vx = 0; P.vy = 0;
  if (!m.treo) {
    const dx = tx - P.x, dy = ty - P.y, d = Math.hypot(dx, dy);
    if (d < 6) { m.treo = true; P.x = tx; P.y = ty; }
    else { const s = Math.min(d, CB.MOC_TOC * dt); P.x += dx / d * s; P.y += dy / d * s; }
    return;
  }
  P.nhayCon = S.kn.nhayDoi ? 1 : 0; P.daLuotKhong = false;
  const dir = (I.phai ? 1 : 0) - (I.trai ? 1 : 0);
  if (I.nhayMoi) { P.moc = null; P.vy = -CB.NHAY; P.dangNhay = true; am('nhay'); }
  else if (I.xuongMoi || I.dacBietMoi) P.moc = null;
  else if (dir) { P.moc = null; P.vx = dir * CB.CHAY; P.huong = dir; }
}

/* ---------- Chém ---------- */
function batDauDanh(P, I) {
  // chém xuống: khi đang ở trên không, hoặc khi đứng trên cổng dưới sàn (để đập đá nứt)
  P.danhKieu = I.len ? 'len' : (I.xuong && (!P.matDat || P.tren === T_CONG)) ? 'xuong' : 'ngang';
  P.danhTong = 0.28 / CS.tocDanh;
  P.danhTG = P.danhTong; P.danhHoi = P.danhTong * 0.92;
  P.danhDaTrung = new Set();
  am('chem');
}
function hopDanh(P) {
  const tam = CS.tam;
  if (P.danhKieu === 'len') return { x: P.x + P.w / 2 - 15, y: P.y - tam + 4, w: 30, h: tam };
  if (P.danhKieu === 'xuong') return { x: P.x + P.w / 2 - 13, y: P.y + P.h - 4, w: 26, h: tam };
  return { x: P.huong > 0 ? P.x + P.w - 2 : P.x - tam + 2, y: P.y - 1, w: tam, h: 22 };
}
function satThuongNguoi(nhan) {
  let s = CS.cong * nhan * ngau(0.9, 1.1);
  const cm = Math.random() < CB.CHI_MANG;
  if (cm) s *= 1.5;
  return { s, cm };
}
function xuLyDanh(P) {
  if (P.danhTG < P.danhTong * 0.35) return;
  const hb = hopDanh(P);
  let trung = false;
  const ds = G.trum ? G.quai.concat([G.trum]) : G.quai;
  for (const q of ds) {
    if (q.chet || P.danhDaTrung.has(q) || !giao(hb, q)) continue;
    P.danhDaTrung.add(q);
    const st = satThuongNguoi(1);
    danhQuai(q, st.s, P.x + P.w / 2, { tuTren: P.danhKieu === 'xuong', vuKhi: true, chiMang: st.cm });
    trung = true;
  }
  // chém vỡ đạn của quái
  for (const d of G.dan) if (!d.cuaNguoi && !d.hcn && !d.chet && giao(hb, { x: d.x - d.r, y: d.y - d.r, w: d.r * 2, h: d.r * 2 })) {
    d.chet = true; hat(d.x, d.y, '#ffffff', 5, 60, 0.25);
  }
  // nảy khi chém xuống trúng quái hoặc gai
  if (P.danhKieu === 'xuong' && !P.danhDaTrung.has('nay')) {
    let gai = false;
    for (let y = Math.floor(hb.y / 16); y <= Math.floor((hb.y + hb.h) / 16); y++)
      for (let x = Math.floor(hb.x / 16); x <= Math.floor((hb.x + hb.w) / 16); x++) if (oGach(x, y) === T_GAI) gai = true;
    if (trung || gai) { P.vy = -CB.NAY_KHI_CHEM_XUONG; P.nhayCon = S.kn.nhayDoi ? 1 : 0; P.daLuotKhong = false; P.danhDaTrung.add('nay'); }
  }
  // Búa Sấm: đập vỡ cổng đá nứt
  const p = G.phong;
  for (let y = Math.floor(hb.y / 16); y <= Math.floor((hb.y + hb.h) / 16); y++)
    for (let x = Math.floor(hb.x / 16); x <= Math.floor((hb.x + hb.w) / 16); x++) {
      if (oGach(x, y) !== T_CONG) continue;
      const d = p.congO.get(y * p.W + x);
      if (!d || d.gate.kieu !== 'da') continue;
      if (S.kn.bua) { phaDa(d); return; }
      if (!P.danhDaTrung.has('keng')) { P.danhDaTrung.add('keng'); am('keng'); goiY(CONG.da.goiY); hat(x * 16 + 8, y * 16 + 8, '#ffe66a', 5, 60, 0.2); }
    }
}
function phaDa(d) {
  S.congVo[d.id] = true;
  const p = G.phong;
  for (const [i, dd] of p.congO) if (dd === d) {
    p.t[i] = T_RONG;
    hat((i % p.W) * 16 + 8, Math.floor(i / p.W) * 16 + 8, '#9a8a7a', 4, 120, 0.6);
  }
  G.rung = 0.3;
  if (typeof lamMoiLopTinh === 'function') lamMoiLopTinh(); // vẽ lại lớp ô gạch
  am('vo');
  luuGame();
}
function xuLyKhien(P, dt) {
  P.khienGoc += dt * 5;
  const ds = G.trum ? G.quai.concat([G.trum]) : G.quai;
  for (let i = 0; i < 3; i++) {
    const g = P.khienGoc + i * Math.PI * 2 / 3;
    const ox = P.x + P.w / 2 + Math.cos(g) * 30, oy = P.y + P.h / 2 + Math.sin(g) * 30;
    for (const q of ds) {
      if (q.chet || (q.khienHoi || 0) > G.dongHo) continue;
      if (giao({ x: ox - 6, y: oy - 6, w: 12, h: 12 }, q)) {
        q.khienHoi = G.dongHo + 0.35;
        danhQuai(q, CS.cong * PHEP.khienXoay.nhan, ox, {});
      }
    }
    for (const d of G.dan) if (!d.cuaNguoi && !d.hcn && Math.hypot(d.x - ox, d.y - oy) < 10) d.chet = true;
  }
}

/* ---------- Bị đánh, dẫm gai ---------- */
function nguoiBiDanh(raw, tuX) {
  const P = G.nguoi;
  if (G.trangThai !== 'choi' || P.batTu > 0 || P.suongTG > 0 || P.luotTG > 0) return false;
  const sat = Math.max(1, Math.round(raw * doKho().nhan * (1 - CS.giamNhan) - CS.thu * CB.THU_GIAM));
  S.mau -= sat;
  P.batTu = CS.batTu;
  P.moc = null;
  P.vx = (P.x + P.w / 2 < tuX ? -1 : 1) * 170; P.vy = -230; P.dayLui = 0.22;
  chuNoi(P.x + P.w / 2, P.y, '-' + sat, '#ff6a6a');
  G.rung = 0.2;
  am('dau');
  if (S.mau <= 0) { S.mau = 0; chet(); }
  return true;
}
function dapGai(P) {
  if (P.batTu > 0.6) return;
  const sat = Math.max(1, Math.round(CS.mauMax * CB.GAI_MAT_MAU * doKho().nhan));
  S.mau -= sat;
  chuNoi(P.x + P.w / 2, P.y, '-' + sat, '#ff6a6a');
  am('dau');
  G.rung = 0.2;
  if (S.mau <= 0) { S.mau = 0; chet(); return; }
  P.batTu = 1.0; P.vx = 0; P.vy = 0; P.luotTG = 0;
  if (P.anToan) { P.x = P.anToan.x; P.y = P.anToan.y; }
  else { P.vy = -400; }
}

/* ---------- Thuốc, phép ---------- */
function uongThuoc() {
  if (S.thuoc <= 0) { goiY('Hết thuốc! Mua ở cửa hàng của Bà Mèo.'); return; }
  if (S.mau >= CS.mauMax) { goiY('Máu đang đầy.'); return; }
  S.thuoc--;
  const hoi = Math.round(CS.mauMax * CB.THUOC_HOI);
  S.mau = Math.min(CS.mauMax, S.mau + hoi);
  const P = G.nguoi;
  chuNoi(P.x + P.w / 2, P.y - 6, '+' + hoi, '#6aff8a');
  hat(P.x + P.w / 2, P.y + P.h / 2, '#6aff8a', 16, 80, 0.6);
  am('hoi');
}
function doiPhep() {
  const ds = Object.keys(PHEP).filter(k => S.phepCo[k]);
  if (!ds.length) { goiY('Chưa có phép nào.'); return; }
  const i = ds.indexOf(S.phep);
  S.phep = ds[(i + 1) % ds.length];
  goiY('Phép: ' + PHEP[S.phep].ten + ' (' + PHEP[S.phep].mana + ' mana)');
  am('chon');
}
function dungPhep() {
  const P = G.nguoi;
  if (!S.phep) { goiY('Chưa có phép. Tìm trong rương hoặc mua ở cửa hàng!'); return; }
  if (P.phepHoi > 0) return;
  const ph = PHEP[S.phep];
  if (S.mana < ph.mana) { goiY('Không đủ mana!'); am('keng'); return; }
  S.mana -= ph.mana; P.phepHoi = 0.35;
  const cx = P.x + P.w / 2, cy = P.y + 9, h = P.huong, sat = CS.cong * ph.nhan;
  am('phep');
  switch (S.phep) {
    case 'cauLua': taoDan({ x: cx + h * 8, y: cy, vx: h * 300, vy: 0, r: 6, sat, cuaNguoi: true, song: 1.2, kieu: 'lua' }); break;
    case 'riuBay': taoDan({ x: cx, y: cy - 4, vx: h * 170, vy: -400, trongLuc: 950, r: 8, sat, cuaNguoi: true, song: 1.8, kieu: 'riu', xuyen: true, xuyenTuong: true }); break;
    case 'boomerang': taoDan({ x: cx + h * 8, y: cy, vx: h * 340, vy: 0, r: 7, sat, cuaNguoi: true, song: 2.2, kieu: 'boom', xuyen: true, xuyenTuong: true, quayVe: h }); break;
    case 'bangTien': for (const g of [-0.22, 0, 0.22]) taoDan({ x: cx + h * 8, y: cy, vx: Math.cos(g) * 320 * h, vy: Math.sin(g) * 320, r: 5, sat, cuaNguoi: true, song: 0.9, kieu: 'bang', cham: true }); break;
    case 'setTroi': {
      let tot = null, kc = 280;
      for (const q of (G.trum ? G.quai.concat([G.trum]) : G.quai)) {
        const d = Math.hypot(q.x + q.w / 2 - cx, q.y + q.h / 2 - cy);
        if (d < kc && !q.chet) { kc = d; tot = q; }
      }
      const tx = tot ? tot.x + tot.w / 2 : cx + h * 80;
      const ty = tot ? tot.y + tot.h / 2 : cy;
      G.dan.push({ x: tx, y: ty, vx: 0, vy: 0, r: 0, sat: 0, cuaNguoi: true, song: 0.3, tg: 0, kieu: 'set', xuyenTuong: true, daTrung: new Map(), hieuUng: true });
      if (tot) danhQuai(tot, sat, cx, {});
      G.rung = 0.15;
      break;
    }
    case 'khienXoay': P.khien = 6; break;
    case 'muaSao':
      for (let i = 0; i < 6; i++) taoDan({ x: cx + ngau(-130, 130), y: G.cam.y - 10 - i * 30, vx: ngau(-20, 20), vy: 420, r: 7, sat, cuaNguoi: true, song: 2.5, kieu: 'sao', xuyenTuong: true });
      break;
    case 'hoiPhuc': {
      const hoi = Math.round(CS.mauMax * 0.3);
      S.mau = Math.min(CS.mauMax, S.mau + hoi);
      chuNoi(cx, P.y - 6, '+' + hoi, '#6aff8a');
      hat(cx, P.y + P.h / 2, '#6aff8a', 20, 90, 0.7);
      break;
    }
  }
}
