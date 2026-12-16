'use strict';
/* ==========================================================================
   QUÁI, TRÙM, ĐẠN VÀ VẬT RƠI
   ========================================================================== */

function taoQuai(key, x, y, z) {
  const d = QUAI[key], VB = CB.VUNG[Math.min(z, 7)], DK = doKho();
  const q = { key, d, ai: d.ai, w: d.w, h: d.h, x: x - d.w / 2, y: y - d.h, vx: 0, vy: 0, huong: Math.random() < 0.5 ? -1 : 1,
    mauMax: Math.max(1, Math.round(d.mau * VB.mau * DK.mauQuai)), cong: d.cong * VB.cong, toc: d.toc * VB.toc * DK.toc,
    nghi: VB.nghi / DK.toc, z, t: ngau(0, 1.5), tt: 'di', flash: 0, cham: 0, chay: 0, choang: 0, pha: Math.random() * 6, matDat: false };
  q.mau = q.mauMax;
  if (d.ai === 'bay' || d.ai === 'ma' || d.bayLo) { q.x = x - d.w / 2; q.y = y - d.h / 2; }
  if (d.ai === 'nhen') { q.y = y; q.tt = 'treo'; }
  if (d.ai === 'ca') { q.y = y; q.tt = 'boi'; }
  q.hx = q.x; q.hy = q.y;
  return q;
}

/* ---------- Cập nhật quái thường ---------- */
function capNhatQuai(dt) {
  const P = G.nguoi, px = P.x + P.w / 2, py = P.y + P.h / 2;
  const p = G.phong, rw = p.W * 16, rh = p.H * 16;
  for (const q of G.quai) {
    if (q.chet) continue;
    q.t += dt; q.flash -= dt; q.cham -= dt;
    if (q.chay > 0) {
      q.chay -= dt; q.chayNhip = (q.chayNhip || 0) - dt;
      if (q.chayNhip <= 0) { q.chayNhip = 0.5; danhQuai(q, CS.cong * 0.15, q.x + q.w / 2, { khongDay: true }); if (q.chet) continue; }
    }
    const kt = q.cham > 0 ? 0.5 : 1;
    const qx = q.x + q.w / 2, qy = q.y + q.h / 2, dx = px - qx, dy = py - qy, kc = Math.hypot(dx, dy) || 1;
    const datDi = q.ai === 'bo' || q.ai === 'lao' || q.ai === 'nhay' || (q.ai === 'ban' && !q.d.bayLo) || (q.ai === 'nhen' && q.tt !== 'treo');
    if (q.choang > 0) {
      q.choang -= dt;
      if (datDi) { q.vy += CB.TRONG_LUC * dt; diChuyen(q, dt, false); }
      else { q.x += q.vx * dt * 0.5; q.y += q.vy * dt * 0.5; }
    } else switch (q.ai) {
      case 'bo': {
        if (q.d.nayNhay && q.matDat && q.t > 1.0) { q.vy = -200; q.t = 0; }
        q.vx = q.huong * q.toc * kt;
        q.vy += CB.TRONG_LUC * dt;
        diChuyen(q, dt, false);
        quayDauKhiCan(q);
        if (q.d.ban && kc < 210 && q.t > q.d.ban.tg * q.nghi) { q.t = 0; banQuai(q, dx, dy, kc); }
        break;
      }
      case 'ban': {
        q.huong = dx > 0 ? 1 : -1;
        if (q.d.bayLo) { q.y = q.hy + Math.sin(q.t * 1.5 + q.pha) * 18; }
        else { q.vx = 0; q.vy += CB.TRONG_LUC * dt; diChuyen(q, dt, false); }
        if (kc < 240 && q.t > q.d.ban.tg * q.nghi) { q.t = 0; banQuai(q, dx, dy, kc); }
        break;
      }
      case 'bay': {
        let tx, ty, toc = q.toc * kt;
        if (q.d.sa) {
          if (q.tt === 'di' && kc < 170 && dy > 10 && q.t > 2) { q.tt = 'sa'; q.t = 0; q.mx = px; q.my = py; }
          if (q.tt === 'sa') { tx = q.mx; ty = q.my; toc *= 2.6; if (q.t > 1.0 || Math.hypot(tx - qx, ty - qy) < 8) { q.tt = 've'; q.t = 0; } }
          else if (q.tt === 've') { tx = q.hx + q.w / 2; ty = q.hy + q.h / 2; if (q.t > 1.2) { q.tt = 'di'; q.t = 0; } }
        }
        if (tx === undefined) {
          if (q.d.duoi ? kc < 260 : kc < 120) { tx = px; ty = py - 6; }
          else { tx = q.hx + q.w / 2 + Math.sin(q.t * 0.7 + q.pha) * 50; ty = q.hy + q.h / 2 + Math.sin(q.t * 1.6 + q.pha) * 18; }
        }
        const ddx = tx - qx, ddy = ty - qy, dd = Math.hypot(ddx, ddy) || 1;
        q.vx += (ddx / dd * toc - q.vx) * Math.min(1, dt * 3);
        q.vy += (ddy / dd * toc - q.vy) * Math.min(1, dt * 3);
        q.x += q.vx * dt; q.y += q.vy * dt;
        q.huong = q.vx > 0 ? 1 : -1;
        if (q.d.ban && kc < 240 && q.t > q.d.ban.tg * q.nghi && q.tt === 'di') { q.t = 0; banQuai(q, dx, dy, kc); }
        break;
      }
      case 'ma': {
        const toc = q.toc * kt;
        q.vx = dx / kc * toc + Math.sin(q.t * 2 + q.pha) * 12; q.vy = dy / kc * toc + Math.cos(q.t * 1.7) * 10;
        if (kc > 320) { q.vx *= 0.2; q.vy *= 0.2; }
        q.x += q.vx * dt; q.y += q.vy * dt; q.huong = dx > 0 ? 1 : -1;
        if (q.d.ban && kc < 260 && q.t > q.d.ban.tg * q.nghi) { q.t = 0; banQuai(q, dx, dy, kc); }
        break;
      }
      case 'nhay': {
        q.vy += CB.TRONG_LUC * dt;
        if (q.matDat) {
          q.vx *= 0.8;
          if (q.t > 1.1 / kt) {
            q.t = 0; q.vy = -360;
            q.huong = kc < 230 ? (dx > 0 ? 1 : -1) : (Math.random() < 0.5 ? -1 : 1);
            q.vx = q.huong * q.toc * kt;
          }
        }
        diChuyen(q, dt, false);
        if (q.chamTrai || q.chamPhai) q.huong *= -1;
        break;
      }
      case 'lao': {
        q.vy += CB.TRONG_LUC * dt;
        if (q.tt === 'di') {
          q.vx = q.huong * q.toc * 0.6 * kt;
          if (Math.abs(dy) < 30 && Math.abs(dx) < 190 && Math.sign(dx) === q.huong) { q.tt = 'gong'; q.t = 0; }
        } else if (q.tt === 'gong') { q.vx = 0; if (q.t > 0.45) { q.tt = 'lao'; q.t = 0; } }
        else if (q.tt === 'lao') { q.vx = q.huong * q.toc * 3.2 * kt; if (q.t > 1.1) { q.tt = 'nghi'; q.t = 0; } }
        else { q.vx = 0; if (q.t > 0.7) { q.tt = 'di'; q.t = 0; } }
        diChuyen(q, dt, false);
        if (quayDauKhiCan(q) && q.tt === 'lao') { q.tt = 'nghi'; q.t = 0; }
        break;
      }
      case 'nhen': {
        if (q.tt === 'treo') {
          q.y = q.hy + Math.sin(q.t * 2) * 3;
          if (Math.abs(dx) < 34 && dy > 0) { q.tt = 'roi'; q.vy = 0; }
        } else {
          q.vy += CB.TRONG_LUC * dt;
          if (q.matDat) { q.ai = 'bo'; q.huong = dx > 0 ? 1 : -1; }
          diChuyen(q, dt, false);
        }
        break;
      }
      case 'ca': {
        if (q.tt === 'boi') {
          q.vx = q.huong * q.toc * kt;
          const truoc = oGach(Math.floor((q.huong > 0 ? q.x + q.w + 2 : q.x - 2) / 16), Math.floor(q.hy / 16));
          if (truoc !== T_NUOC) q.huong *= -1;
          q.x += q.vx * dt; q.y = q.hy + Math.sin(q.t * 3) * 3;
          if (Math.abs(dx) < 70 && dy < -6 && q.t > 1.4) { q.tt = 'nhay'; q.t = 0; q.vy = -400; q.vx = Math.sign(dx) * 60; }
        } else {
          q.vy += CB.TRONG_LUC * dt; q.x += q.vx * dt; q.y += q.vy * dt;
          if (q.vy > 0 && q.y >= q.hy) { q.y = q.hy; q.tt = 'boi'; q.t = 0; }
        }
        break;
      }
    }
    // giữ trong phòng
    q.x = kep(q.x, 4, rw - q.w - 4); q.y = kep(q.y, 4, rh - q.h - 4);
    // va chạm với hiệp sĩ
    if (giao(P, q) && nguoiBiDanh(q.cong, qx) && CS.phan) danhQuai(q, q.cong * CS.phan * 2, px, {});
  }
  G.quai = G.quai.filter(q => !q.chet);
}

// Quay đầu khi gặp tường, mép vực hoặc gai. Trả về true nếu vừa quay.
function quayDauKhiCan(q) {
  if (q.chamTrai || q.chamPhai) { q.huong *= -1; return true; }
  if (!q.matDat) return false;
  const tx = Math.floor((q.huong > 0 ? q.x + q.w + 1 : q.x - 1) / 16);
  const duoi = oGach(tx, Math.floor((q.y + q.h + 2) / 16));
  const ngang = oGach(tx, Math.floor((q.y + q.h - 4) / 16));
  if ((duoi !== T_DAC && duoi !== T_MOT && duoi !== T_CONG) || ngang === T_GAI) { q.huong *= -1; return true; }
  return false;
}

function banQuai(q, dx, dy, kc) {
  const cx = q.x + q.w / 2, cy = q.y + q.h / 2, sat = q.cong * 0.9, k = q.d.ban.kieu;
  am('ban');
  if (k === 'thang') taoDan({ x: cx, y: cy, vx: dx / kc * 150, vy: dy / kc * 150, r: 5, sat, song: 3, kieu: 'cau', mau: q.d.c2 });
  else if (k === 'cung') taoDan({ x: cx, y: q.y, vx: kep(dx * 0.95, -170, 170), vy: -270, trongLuc: 600, r: 5, sat, song: 3, kieu: 'hat', mau: q.d.c1 });
  else if (k === 'xuong') taoDan({ x: cx, y: q.y + 4, vx: Math.sign(dx) * 115, vy: -320, trongLuc: 700, r: 5, sat, song: 3, kieu: 'xuong' });
  else if (k === 'tu') for (const [vx, vy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) taoDan({ x: cx, y: cy, vx: vx * 110, vy: vy * 110, r: 5, sat, song: 2.5, kieu: 'bong', mau: q.d.c1 });
  else if (k === 'vong') for (let i = 0; i < 8; i++) { const g = i * Math.PI / 4 + q.t; taoDan({ x: cx, y: cy, vx: Math.cos(g) * 100, vy: Math.sin(g) * 100, r: 5, sat, song: 3, kieu: 'cau', mau: q.d.c2, xuyenTuong: true }); }
}

/* ---------- Gây sát thương cho quái/trùm ---------- */
function danhQuai(q, sat, tuX, opt) {
  opt = opt || {};
  if (q.chet || (q.laTrum && (q.tt === 'vao' || q.tt === 'chet' || q.an))) return;
  let s = sat;
  if (q.d.giap && !q.laTrum && !opt.tuTren) {
    const phiaTruoc = Math.sign(tuX - (q.x + q.w / 2)) === q.huong;
    if (phiaTruoc && q.tt !== 'lao' && q.tt !== 'gong') { s *= 0.3; hat(q.x + q.w / 2 + q.huong * q.w / 2, q.y + q.h / 2, '#ffe66a', 4, 80, 0.2); am('keng'); }
  }
  s = Math.max(1, Math.round(s));
  q.mau -= s; q.flash = 0.12;
  chuNoi(q.x + q.w / 2 + ngau(-6, 6), q.y - 2, (opt.chiMang ? s + '!' : '' + s), opt.chiMang ? '#ffe66a' : '#ffffff', opt.chiMang ? 1.3 : 1);
  if (!q.laTrum && !opt.khongDay) {
    q.vx = Math.sign(q.x + q.w / 2 - tuX || 1) * 130; q.choang = 0.16;
    if (q.ai !== 'bay' && q.ai !== 'ma') q.vy = -90; else q.vy = 0;
  }
  if (opt.vuKhi && CS.hieuUng === 'cham') q.cham = 2;
  if (opt.vuKhi && CS.hieuUng === 'chay') q.chay = 2.5;
  if (opt.cham) q.cham = 2;
  am('trung');
  if (typeof tiaLuaTrung === 'function') tiaLuaTrung(q.x + q.w / 2 + ngau(-3, 3), q.y + q.h / 2 + ngau(-3, 3), opt.chiMang ? '#ffe66a' : null);
  if (q.mau <= 0) { if (q.laTrum) trumChet(q); else quaiChet(q); }
}

function quaiChet(q) {
  q.chet = true;
  S.giet++;
  const cx = q.x + q.w / 2, cy = q.y + q.h / 2, VB = CB.VUNG[Math.min(q.z, 7)];
  hat(cx, cy, q.d.c1, 14, 110, 0.6);
  hat(cx, cy, '#ffffff', 6, 60, 0.4);
  am('chetQuai');
  themXP(q.d.xp * VB.xp);
  let xu = Math.round(q.d.xu * VB.xu * (1 + CS.xuPct) * ngau(0.7, 1.3));
  const so = Math.min(5, Math.max(1, Math.ceil(xu / Math.max(1, VB.xu))));
  for (let i = 0; i < so; i++) { const gt = Math.round(xu / (so - i)); xu -= gt; if (gt > 0) roiVat(cx, cy, 'xu', gt); }
  if (Math.random() < CB.TI_LE_ROI_BONG * CS.mayMan) roiVat(cx, cy, Math.random() < 0.5 ? 'bongMau' : 'bongMana', 0);
  if (Math.random() < CB.TI_LE_ROI_DO * CS.mayMan) roiVat(cx, cy, 'thuoc', 0);
  if (CS.hutMau) S.mau = Math.min(CS.mauMax, S.mau + Math.round(CS.mauMax * CS.hutMau));
}

/* ---------- Đạn ---------- */
function taoDan(o) {
  const d = Object.assign({ tg: 0, r: 5, sat: 1, cuaNguoi: false, song: 2, kieu: 'cau', daTrung: new Map() }, o);
  G.dan.push(d);
  return d;
}
function capNhatDan(dt) {
  const P = G.nguoi;
  const ds = G.trum ? G.quai.concat([G.trum]) : G.quai;
  for (const d of G.dan) {
    d.tg += dt;
    if (d.tg > d.song) { d.chet = true; continue; }
    if (d.canhBao && d.tg < d.canhBao) continue; // đang báo trước
    if (d.kieu === 'set') continue;               // tia sét chỉ để vẽ
    if (d.trongLuc) d.vy += d.trongLuc * dt;
    if (d.quayVe) {
      d.vx -= d.quayVe * 700 * dt;
      if (Math.sign(d.vx) !== d.quayVe) {
        const ddx = P.x + P.w / 2 - d.x, ddy = P.y + 10 - d.y, dd = Math.hypot(ddx, ddy) || 1;
        d.vy = ddy / dd * Math.abs(d.vx);
        if (dd < 14) { d.chet = true; continue; }
      }
    }
    d.x += d.vx * dt; d.y += d.vy * dt;
    if (!d.hcn && !d.xuyenTuong) {
      const v = oGach(Math.floor(d.x / 16), Math.floor(d.y / 16));
      if (v === T_DAC || (v === T_CONG && d.cuaNguoi)) { d.chet = true; hat(d.x, d.y, d.mau || '#ffd', 4, 60, 0.25); continue; }
    }
    const hop = d.hcn ? { x: d.x, y: d.y, w: d.w, h: d.h } : { x: d.x - d.r, y: d.y - d.r, w: d.r * 2, h: d.r * 2 };
    if (d.cuaNguoi) {
      for (const [q, t] of d.daTrung) if (t < G.dongHo) d.daTrung.delete(q);
      for (const q of ds) {
        if (q.chet || d.daTrung.has(q) || !giao(hop, q)) continue;
        danhQuai(q, d.sat, d.x, { cham: d.cham });
        if (d.kieu === 'lua') hat(d.x, d.y, '#ff9a3a', 8, 90, 0.3);
        if (d.xuyen) d.daTrung.set(q, G.dongHo + 0.3);
        else { d.chet = true; break; }
      }
    } else if (giao(hop, P)) {
      if (nguoiBiDanh(d.sat, d.hcn ? d.x + d.w / 2 : d.x) && !d.hcn) d.chet = true;
    }
  }
  G.dan = G.dan.filter(d => !d.chet);
}

/* ---------- Vật rơi: xu, quả cầu hồi máu/mana, thuốc ---------- */
function roiVat(x, y, loai, gt) {
  G.roi.push({ x: x - 4, y: y - 4, w: 8, h: 8, vx: ngau(-70, 70), vy: ngau(-220, -120), loai, gt, tg: 0 });
}
function capNhatRoi(dt) {
  const P = G.nguoi, px = P.x + P.w / 2, py = P.y + P.h / 2;
  for (const r of G.roi) {
    r.tg += dt;
    const kc = Math.hypot(px - r.x - 4, py - r.y - 4);
    if (r.tg > 0.35 && ((r.loai === 'xu' && CS.hutXu && kc < 150) || kc < 26)) {
      r.x += (px - r.x - 4) * Math.min(1, dt * 10); r.y += (py - r.y - 4) * Math.min(1, dt * 10);
    } else {
      r.vy += CB.TRONG_LUC * 0.7 * dt; r.vx *= 0.98;
      diChuyen(r, dt, false);
      if (r.matDat) r.vx *= 0.8;
    }
    if (r.tg > 0.3 && giao(r, P)) {
      r.chet = true;
      if (r.loai === 'xu') { S.xu += r.gt; am('xu'); }
      else if (r.loai === 'bongMau') { const h = Math.round(CS.mauMax * 0.12); S.mau = Math.min(CS.mauMax, S.mau + h); chuNoi(px, P.y, '+' + h, '#6aff8a'); am('hoi'); }
      else if (r.loai === 'bongMana') { S.mana = Math.min(CS.manaMax, S.mana + 8); chuNoi(px, P.y, '+8', '#6ac8ff'); am('hoi'); }
      else if (r.loai === 'thuoc') { if (S.thuoc < CB.THUOC_TOI_DA) { S.thuoc++; chuNoi(px, P.y, '+1 🧪', '#ffffff'); } else { S.xu += 20; } am('xu'); }
    }
    if (r.tg > 15) r.chet = true;
  }
  G.roi = G.roi.filter(r => !r.chet);
}

/* ==========================================================================
   TRÙM
   ========================================================================== */
function khoaCuaPhong(khoa) {
  const p = G.phong;
  if (khoa) {
    G.khoaCua = [];
    for (const c of p.cua) {
      if (c.huong !== 'L' && c.huong !== 'R') continue;
      const x = c.huong === 'L' ? 0 : p.W - 1;
      for (let y = c.cy * 17 + 12; y <= c.cy * 17 + 14; y++) { const i = y * p.W + x; G.khoaCua.push({ i, v: p.t[i], x, y }); p.t[i] = T_DAC; }
    }
  } else if (G.khoaCua) {
    for (const k of G.khoaCua) p.t[k.i] = k.v;
    G.khoaCua = null;
  }
}

function batDauTrum() {
  const p = G.phong, i = p.trum, d = TRUM[i], DK = doKho(), P = G.nguoi;
  G.trumCho = false;
  const T = { laTrum: true, i, d, w: d.w, h: d.h, x: 0, y: 0, vx: 0, vy: 0, huong: -1,
    mauMax: Math.round(CB.TRUM_MAU[i] * DK.mauQuai), cong: CB.TRUM_CONG[i], toc: d.toc * DK.toc,
    tt: 'vao', t: 0, b: 0, flash: 0, cham: 0, chay: 0, gd: 1, matDat: false, z: p.z, chieuCu: null, an: false };
  T.mau = T.mauMax;
  const ben = (P.x < p.W * 8) ? 0.75 : 0.25;
  T.x = p.W * 16 * ben - T.w / 2;
  T.y = d.bay ? 50 : p.S * 16 - T.h;
  T.huong = P.x < T.x ? -1 : 1;
  G.trum = T;
  khoaCuaPhong(true);
  G.banner = { text: d.ten, phu: d.loi, tg: 0, song: 3.2 };
  G.rung = 0.4;
  am('trum');
  if (typeof AT !== 'undefined') AT.nhac('trum');
}

function capNhatTrum(dt) {
  const P = G.nguoi;
  if (G.trumCho) { if (P.x > 60 && P.x < G.phong.W * 16 - 70) batDauTrum(); return; }
  const T = G.trum;
  if (!T) return;
  T.t += dt; T.flash -= dt; T.cham -= dt;
  if (T.chay > 0) { T.chay -= dt; T.chayNhip = (T.chayNhip || 0) - dt; if (T.chayNhip <= 0) { T.chayNhip = 0.5; danhQuai(T, CS.cong * 0.15, T.x, { khongDay: true }); } }
  const p = G.phong, rw = p.W * 16, san = p.S * 16;
  if (T.tt === 'chet') {
    if (Math.random() < 0.4) hat(T.x + ngau(0, T.w), T.y + ngau(0, T.h), Math.random() < 0.5 ? T.d.c1 : '#ffffff', 6, 140, 0.6);
    if (T.t > 1.8) ketThucTrum(T);
    return;
  }
  const px = P.x + P.w / 2, py = P.y + P.h / 2, cx = T.x + T.w / 2, cy = T.y + T.h / 2;
  if (T.tt === 'vao') {
    if (!T.d.bay) { T.vy += CB.TRONG_LUC * dt; diChuyen(T, dt, false); }
    if (T.t > 1.5) { T.tt = 'nghi'; T.t = 0; }
    return;
  }
  if (T.gd === 1 && T.mau < T.mauMax / 2) {
    T.gd = 2; G.rung = 0.5; am('trum');
    G.banner = { text: T.d.ten + ' nổi giận!', phu: '', tg: 0, song: 1.6 };
  }
  const kt = T.cham > 0 ? 0.6 : 1;
  if (T.tt === 'nghi') {
    const nghi = (T.gd === 1 ? CB.TRUM_NGHI : CB.TRUM_NGHI_GD2) / doKho().toc;
    T.huong = px > cx ? 1 : -1;
    if (T.d.bay) {
      const tx = px - T.w / 2 + (cx > px ? 90 : -90), ty = 72 + Math.sin(T.t * 2) * 14;
      T.vx = (tx - T.x) * 1.5; T.vy = (ty - T.y) * 2;
    } else {
      T.vx = Math.abs(px - cx) > 70 ? T.huong * T.toc * 0.45 * kt : 0;
    }
    if (T.t > nghi) {
      const ds = T.d.chieu.concat(T.gd === 2 ? T.d.chieu2 : []);
      let c = ds[ngauNguyen(ds.length)];
      if (c === T.chieuCu && ds.length > 1) c = ds[(ds.indexOf(c) + 1) % ds.length];
      T.chieu = c; T.chieuCu = c; T.tt = 'chieu'; T.t = 0; T.b = 0;
    }
  } else if (T.tt === 'chieu') {
    if (CHIEU_TRUM[T.chieu](T, dt, px, py, cx, cy, rw, san, kt)) { T.tt = 'nghi'; T.t = 0; T.vx = 0; }
  }
  // vật lý
  if (T.d.bay) {
    T.x += T.vx * dt; T.y += T.vy * dt;
    T.x = kep(T.x, 16, rw - T.w - 16); T.y = kep(T.y, 18, san - T.h);
  } else {
    T.vy += CB.TRONG_LUC * dt;
    diChuyen(T, dt, false);
  }
  if (!T.an && giao(P, T)) {
    if (nguoiBiDanh(T.cong, cx) && CS.phan) danhQuai(T, T.cong * CS.phan * 2, px, {});
  }
}

// Các chiêu của trùm: trả về true khi xong chiêu
const CHIEU_TRUM = {
  lao(T, dt, px, py, cx, cy, rw, san, kt) {
    if (T.b === 0) { T.vx = 0; T.huong = px > cx ? 1 : -1; T.flash = 0.05; if (T.t > 0.6) { T.b = 1; T.t = 0; } }
    else if (T.b === 1) {
      T.vx = T.huong * T.toc * 3.2 * kt;
      if (T.chamTrai || T.chamPhai || T.t > 2.2) {
        T.b = 2; T.t = 0; T.vx = 0; G.rung = 0.35; am('dam');
        for (let i = 0; i < (T.gd === 2 ? 5 : 3); i++) taoDan({ x: ngau(40, rw - 40), y: 24, vx: 0, vy: 0, trongLuc: 600, r: 6, sat: T.cong * CB.TRUM_DAN_NHAN, song: 3, kieu: 'da', canhBao: 0.5 });
      }
    } else if (T.t > 0.6) return true;
    return false;
  },
  nhay(T, dt, px, py, cx, cy, rw, san) {
    if (T.b === 0) { T.vx = 0; if (T.t > 0.35) { T.vy = -560; T.vx = (px - cx) / 0.75; T.b = 1; T.t = 0; } }
    else if (T.b === 1) {
      if (T.matDat && T.t > 0.1) {
        T.vx = 0; G.rung = 0.4; am('dam');
        for (const h of [-1, 1]) taoDan({ hcn: true, x: cx - 7, y: san - 14, w: 14, h: 14, vx: h * 230, vy: 0, sat: T.cong * CB.TRUM_DAN_NHAN, song: 1.8, kieu: 'song' });
        T.b = 2; T.t = 0;
      }
    } else if (T.t > 0.5) return true;
    return false;
  },
  banQuat(T, dt, px, py, cx, cy) {
    if (T.b === 0 && T.t > 0.45) {
      const n = T.gd === 2 ? 7 : 5, g0 = Math.atan2(py - cy, px - cx);
      for (let i = 0; i < n; i++) { const g = g0 + (i - (n - 1) / 2) * 0.22; taoDan({ x: cx, y: cy, vx: Math.cos(g) * 170, vy: Math.sin(g) * 170, r: 6, sat: T.cong * CB.TRUM_DAN_NHAN, song: 3, kieu: 'cau', mau: T.d.c2 }); }
      am('ban'); T.b = 1; T.t = 0;
    }
    return T.b === 1 && T.t > 0.5;
  },
  banVong(T, dt, px, py, cx, cy) {
    const n = T.gd === 2 ? 16 : 12;
    const ban = lech => { for (let i = 0; i < n; i++) { const g = i * Math.PI * 2 / n + lech; taoDan({ x: cx, y: cy, vx: Math.cos(g) * 125, vy: Math.sin(g) * 125, r: 6, sat: T.cong * CB.TRUM_DAN_NHAN, song: 3.5, kieu: 'cau', mau: T.d.c2, xuyenTuong: true }); } am('ban'); };
    if (T.b === 0 && T.t > 0.45) { ban(0); T.b = 1; T.t = 0; }
    else if (T.b === 1 && T.gd === 2 && T.t > 0.4) { ban(Math.PI / n); T.b = 2; T.t = 0; }
    return T.b >= 1 && T.t > 0.8;
  },
  mua(T, dt, px, py, cx, cy, rw) {
    if (T.b === 0 && T.t > 0.3) {
      const n = T.gd === 2 ? 12 : 8;
      for (let i = 0; i < n; i++) taoDan({ x: i === 0 ? px : ngau(30, rw - 30), y: 22, vx: 0, vy: 40, trongLuc: 500, r: 7, sat: T.cong * CB.TRUM_DAN_NHAN, song: 3.5, kieu: 'da', canhBao: 0.7 + i * 0.05, mau: T.d.c2 });
      T.b = 1; T.t = 0;
    }
    return T.b === 1 && T.t > 1.1;
  },
  goiQuai(T, dt, px, py, cx, cy) {
    if (T.b === 0 && T.t > 0.5) {
      const ds = VUNG[Math.min(T.z, 6)].quai;
      if (G.quai.length < 3) for (let i = 0; i < 2; i++) {
        let k = ds[ngauNguyen(ds.length)];
        if (QUAI[k].ai === 'ca' || QUAI[k].ai === 'nhen') k = 'doi';
        const q = taoQuai(k, cx + (i ? 40 : -40), Math.min(cy, G.phong.S * 16 - 4), T.z);
        q.hx = q.x; q.hy = Math.min(q.y, G.phong.S * 16 - 60);
        G.quai.push(q); hat(q.x + q.w / 2, q.y + q.h / 2, '#b05aff', 12, 90, 0.5);
      }
      am('phep'); T.b = 1; T.t = 0;
    }
    return T.b === 1 && T.t > 0.6;
  },
  tia(T, dt, px, py, cx, cy, rw) {
    if (T.b === 0) {
      T.vx = 0;
      const y = kep(py - 8, 30, G.phong.S * 16 - 18);
      taoDan({ hcn: true, x: 16, y, w: rw - 32, h: 16, vx: 0, vy: 0, sat: T.cong * 1.1, song: 1.3, kieu: 'tia', canhBao: 0.85, mau: T.d.c2 });
      T.b = 1; T.t = 0; am('sac');
    }
    return T.t > 1.4;
  },
  gaiDat(T, dt, px, py, cx, cy, rw, san) {
    if (T.b === 0 && T.t > 0.3) {
      for (const o of [-70, 0, 70]) taoDan({ hcn: true, x: kep(px + o - 10, 20, rw - 40), y: san - 38, w: 20, h: 38, vx: 0, vy: 0, sat: T.cong * CB.TRUM_DAN_NHAN, song: 1.25, kieu: 'gaiDat', canhBao: 0.7, mau: T.d.c1 });
      T.b = 1; T.t = 0;
    }
    return T.b === 1 && T.t > 1.2;
  },
  baySa(T, dt, px, py, cx, cy, rw, san) {
    if (T.b === 0) {
      T.vx = (px - cx) * 2; T.vy = (50 - T.y) * 3;
      if (T.t > 0.6) { T.b = 1; T.t = 0; T.mx = px; T.my = Math.min(py, san - T.h / 2); const dx = T.mx - cx, dy = T.my - cy, d = Math.hypot(dx, dy) || 1; T.vx = dx / d * T.toc * 3; T.vy = dy / d * T.toc * 3; }
    } else if (T.b === 1) {
      if (T.t > 0.9 || cy >= T.my - 4 || T.y + T.h >= san - 2) { T.b = 2; T.t = 0; G.rung = 0.15; }
    } else {
      T.vy = -T.toc * 1.6; T.vx *= 0.97;
      if (T.t > 0.7) return true;
    }
    return false;
  },
  lua(T, dt, px, py, cx, cy) {
    T.vx *= 0.9; T.vy *= 0.9;
    if (T.t > 0.35 && T.b < 7 && T.t > 0.35 + T.b * 0.11) {
      const g = Math.atan2(py - cy, px - cx) + (T.b - 3) * 0.12;
      taoDan({ x: cx + T.huong * T.w / 3, y: cy, vx: Math.cos(g) * 210, vy: Math.sin(g) * 210, r: 7, sat: T.cong * CB.TRUM_DAN_NHAN, song: 2, kieu: 'lua2' });
      T.b++; am('lua');
    }
    return T.t > 1.4;
  },
  dichChuyen(T, dt, px, py, cx, cy, rw) {
    if (T.b === 0) { T.an = true; T.vx = T.vy = 0; if (T.t > 0.45) { let x; do { x = ngau(40, rw - 40 - T.w); } while (Math.abs(x - px) < 150); T.x = x; T.y = ngau(70, 130); T.b = 1; T.t = 0; } }
    else if (T.b === 1) { if (T.t > 0.35) { T.an = false; T.b = 2; T.t = 0; } }
    else return CHIEU_TRUM.banQuat(T, dt, px, py, T.x + T.w / 2, T.y + T.h / 2) ;
    return false;
  },
};

function trumChet(T) {
  T.tt = 'chet'; T.t = 0; T.an = false;
  G.dan = G.dan.filter(d => d.cuaNguoi);
  for (const q of G.quai) { q.chet = true; hat(q.x + q.w / 2, q.y + q.h / 2, q.d.c1, 8, 80, 0.4); }
  G.rung = 1.2;
  am('trumChet');
}
function ketThucTrum(T) {
  const i = T.i, VB = CB.VUNG[Math.min(T.z, 7)];
  hat(T.x + T.w / 2, T.y + T.h / 2, '#ffffff', 60, 200, 1);
  G.trum = null;
  S.trum[i] = true;
  khoaCuaPhong(false);
  themXP(60 * VB.xp);
  S.xu += Math.round(40 * VB.xu);
  const qua = [];
  if (i < 7) qua.push({ k: 'manh', mo: nhanVatPham('manh') });
  if (T.d.kn) qua.push({ k: T.d.kn, mo: nhanVatPham(T.d.kn) });
  if (T.d.roi) qua.push({ k: T.d.roi, mo: nhanVatPham(T.d.roi) });
  S.mau = CS.mauMax; S.mana = CS.manaMax;
  luuGame();
  if (typeof AT !== 'undefined') AT.nhac(Math.min(G.phong.z, 7));
  if (i === 7) { S.xong = true; luuGame(); setTimeout(() => giaoDien('ketThuc'), 600); }
  else giaoDien('hienPhanThuong', qua, T.d.ten);
}
