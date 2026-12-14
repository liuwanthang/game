// =====================================================================
//  BOM NỔ MÊ CUNG — LOGIC TRẬN ĐẤU (không vẽ, không DOM → chạy được trong node)
//  Toạ độ: tâm ô (x, y) là số nguyên; nhân vật di chuyển mượt giữa các ô.
// =====================================================================
var HUONG = [[0, -1], [1, 0], [0, 1], [-1, 0]]; // 0 lên, 1 phải, 2 xuống, 3 trái

// ---------------- Tạo trận ----------------
// cauHinh = { kieu: 'phieuLuu'|'dauBot'|'dauDoi', banDo, nguoi: [...], bomMinhDau, tocQuai, mauTrum, hat }
function taoTran(cauHinh) {
  var bd = cauHinh.banDo;
  var S = {
    kieu: cauHinh.kieu, W: bd.W, H: bd.H, o: bd.o.slice(), an: Object.assign({}, bd.an),
    dacBiet: bd.dacBiet.slice(), cong: bd.cong, theGioi: bd.theGioi, man: bd.man, laTrum: bd.laTrum,
    nguoi: [], quai: [], trum: null, bom: [], lua: [], canhBao: [], dan: [], vp: [], thungVo: [],
    cua: bd.cua ? { x: bd.cua.x, y: bd.cua.y, mo: false } : null,
    t: 0, dongBang: 0, suKien: [], ketThuc: null, demKetThuc: -1,
    timMat: 0, quaiHa: 0, nhap: {}, bomMinhDau: !!cauHinh.bomMinhDau,
    tocQuai: cauHinh.tocQuai || 1, rng: taoRng(cauHinh.hat || 12345), idTiep: 1,
    oLua: {}, nguy: null
  };
  var cbTG = CB.THE_GIOI[Math.max(0, Math.min(7, bd.theGioi))];
  // Người chơi
  cauHinh.nguoi.forEach(function (n, i) {
    var bd0 = bd.batDau[i] || bd.batDau[0];
    S.nguoi.push({
      id: i, ten: n.ten, nv: n.nhanVat, mau: n.mau, x: bd0[0], y: bd0[1], huong: 2, dangDi: false, buoc: 0,
      tim: n.chiSo.tim, timMax: n.chiSo.tim, bom: n.chiSo.bom, tam: n.chiSo.tam, toc: n.chiSo.toc,
      daBom: !!n.chiSo.daBom, xuyen: false, dieuKhien: false, namCham: false,
      khien: 0, batTu: S.kieu === 'phieuLuu' ? CB.BAT_TU_LUC_VAO : 0, song: true, laBot: !!n.laBot, mucDo: n.mucDo || 'vua',
      ai: { cho: 0, dich: null, ke: null }, xu: 0, congO: -1, tChet: 0
    });
    S.nhap[i] = { dx: 0, dy: 0, bom: false, no: false };
  });
  // Quái
  bd.quai.forEach(function (q) { themQuai(S, q.loai, q.x, q.y, q.ne, Math.max(CB.KHOI_DONG_TOI_THIEU, cbTG.khoiDong)); });
  // Trùm
  if (bd.trum) {
    var tr = TRUM[bd.trum.chiSo], cbt = CB.TRUM[bd.trum.chiSo];
    var mau = Math.max(3, Math.round(cbt.mau * (cauHinh.mauTrum || 1)));
    S.trum = {
      chiSo: bd.trum.chiSo, loai: 'trum', x: bd.trum.x, y: bd.trum.y, fx: bd.trum.x, fy: bd.trum.y, tx: bd.trum.x, ty: bd.trum.y,
      huong: 2, toc: cbt.toc * S.tocQuai, mau: mau, mauMax: mau, batTu: 0, cho: 2.0, lao: false,
      xuyen: !!tr.xuyen, hanhVi: [tr.hanhVi].concat(tr.kiNang.indexOf('lao') >= 0 ? ['lao'] : []), tam: 99,
      cd: {}, giaiDoan: 1, chet: false, tChet: 0, ne: false
    };
    tr.kiNang.forEach(function (k, i) { S.trum.cd[k] = cbt.cd * (0.6 + i * 0.35); });
  }
  return S;
}

function themQuai(S, loai, x, y, ne, khoiDong) {
  var dl = QUAI[loai], cbq = CB.QUAI[loai];
  var m = {
    id: S.idTiep++, loai: loai, x: x, y: y, fx: x, fy: y, tx: x, ty: y, huong: S.rng.so(0, 3),
    toc: cbq.toc * CB.THE_GIOI[Math.max(0, Math.min(7, S.theGioi))].toc * S.tocQuai,
    mau: cbq.mau, mauMax: cbq.mau, batTu: 0, cho: khoiDong || 0, lao: false, xuyen: !!dl.xuyen,
    hanhVi: dl.hanhVi, tam: cbq.tam || 5, cd: (cbq.cd || 3) * (0.5 + S.rng()), ne: !!ne, chet: false, tChet: 0, pha: S.rng() * 6
  };
  S.quai.push(m);
  return m;
}

// ---------------- Tiện ích ô ----------------
function trongBan(S, x, y) { return x >= 0 && y >= 0 && x < S.W && y < S.H; }
function oCua(S, x, y) { return trongBan(S, x, y) ? S.o[y * S.W + x] : O_TUONG; }
function bomTai(S, x, y) {
  for (var i = 0; i < S.bom.length; i++) if (S.bom[i].x === x && S.bom[i].y === y && !S.bom[i].no) return S.bom[i];
  return null;
}
function nguoiDiDuoc(S, x, y) { return oCua(S, x, y) === O_SAN && !bomTai(S, x, y); }

// Các ô bị lửa của 1 quả bom (không thay đổi bản đồ)
function vungNo(S, bx, by, tam, xuyen) {
  var ds = [{ x: bx, y: by, k: 'tam' }];
  for (var h = 0; h < 4; h++) {
    for (var i = 1; i <= tam; i++) {
      var x = bx + HUONG[h][0] * i, y = by + HUONG[h][1] * i, o = oCua(S, x, y);
      if (o === O_TUONG) break;
      ds.push({ x: x, y: y, k: h % 2 === 0 ? 'doc' : 'ngang', cuoi: i === tam });
      if (o === O_THUNG && !xuyen) { ds[ds.length - 1].cuoi = true; break; }
      if (bomTai(S, x, y)) break;
    }
  }
  return ds;
}

// Bản đồ nguy hiểm: mỗi ô còn bao nhiêu giây nữa thì có lửa (Infinity = an toàn)
function tinhNguyHiem(S) {
  var n = S.W * S.H, g = new Float32Array(n);
  for (var i = 0; i < n; i++) g[i] = Infinity;
  for (var f = 0; f < S.lua.length; f++) g[S.lua[f].y * S.W + S.lua[f].x] = 0;
  for (var c = 0; c < S.canhBao.length; c++) {
    var cb = S.canhBao[c], k = cb.y * S.W + cb.x;
    g[k] = Math.min(g[k], cb.t);
  }
  // Đạn của quái: các ô phía trước viên đạn
  for (var d = 0; d < S.dan.length; d++) {
    var dn = S.dan[d];
    for (var b2 = 0; b2 <= 8; b2++) {
      var ox = Math.round(dn.x + dn.dx * b2), oy = Math.round(dn.y + dn.dy * b2);
      if (oCua(S, ox, oy) !== O_SAN) break;
      var kd = oy * S.W + ox, td = Math.max(0, b2 - 0.5) / dn.toc;
      if (td < g[kd]) g[kd] = td;
    }
  }
  // Bom: lặp vài lần để tính nổ dây chuyền
  var tg = S.bom.map(function (b) { return b.dieuKhien ? Math.min(b.t, 2.5) : Math.max(0, b.t); });
  for (var lap = 0; lap < 3; lap++) {
    for (var j = 0; j < S.bom.length; j++) {
      var b = S.bom[j];
      if (b.no) continue;
      var vung = vungNo(S, b.x, b.y, b.tam, b.xuyen);
      for (var v = 0; v < vung.length; v++) {
        var kk = vung[v].y * S.W + vung[v].x;
        if (tg[j] < g[kk]) g[kk] = tg[j];
        for (var j2 = 0; j2 < S.bom.length; j2++) if (j2 !== j && S.bom[j2].x === vung[v].x && S.bom[j2].y === vung[v].y && tg[j] < tg[j2]) tg[j2] = tg[j];
      }
    }
  }
  return g;
}

// ---------------- Vòng cập nhật chính ----------------
function capNhatTran(S, dt) {
  if (S.ketThuc) return;
  S.t += dt;
  S.oLua = {};
  for (var f = 0; f < S.lua.length; f++) S.oLua[S.lua[f].y * S.W + S.lua[f].x] = S.lua[f];
  S.nguy = tinhNguyHiem(S);
  if (S.dongBang > 0) S.dongBang -= dt;

  // Người chơi (người thật hoặc bot)
  for (var i = 0; i < S.nguoi.length; i++) {
    var p = S.nguoi[i];
    if (!p.song) { p.tChet += dt; continue; }
    var nh = p.laBot && typeof botNghi === 'function' ? botNghi(S, p, dt) : S.nhap[p.id];
    capNhatNguoi(S, p, nh, dt);
  }
  capNhatBom(S, dt);
  capNhatLua(S, dt);
  for (var q = 0; q < S.quai.length; q++) capNhatQuai(S, S.quai[q], dt);
  if (S.trum) capNhatTrum(S, S.trum, dt);
  capNhatDan(S, dt);
  capNhatVatPham(S, dt);
  vaCham(S);
  // Dọn quái đã hạ xong hoạt cảnh
  S.quai = S.quai.filter(function (m) { return !(m.chet && m.tChet > 0.6); });
  S.thungVo = S.thungVo.filter(function (tv) { tv.t -= dt; return tv.t > 0; });
  kiemTraKetThuc(S, dt);
}

// ---------------- Người chơi ----------------
function capNhatNguoi(S, p, nh, dt) {
  if (p.batTu > 0) p.batTu -= dt;
  if (p.khien > 0) p.khien -= dt;
  nh = nh || { dx: 0, dy: 0 };
  var cx = Math.round(p.x), cy = Math.round(p.y), k = cy * S.W + cx;
  var toc = p.toc * (S.dacBiet[k] === 1 ? 0.6 : 1);
  var dx = nh.dx || 0, dy = nh.dy || 0;
  if (dx !== 0 && dy !== 0) dy = 0;
  p.dangDi = false;
  if (dx || dy) {
    p.huong = dx > 0 ? 1 : dx < 0 ? 3 : dy > 0 ? 2 : 0;
    var qd = toc * dt;
    if (nh.toiX !== undefined) qd = Math.min(qd, Math.abs(nh.toiX - p.x) + Math.abs(nh.toiY - p.y) + 0.001);
    var x0 = p.x, y0 = p.y;
    diChuyenNguoi(S, p, dx, dy, qd);
    p.dangDi = Math.abs(p.x - x0) + Math.abs(p.y - y0) > 1e-4;
    if (p.dangDi) p.buoc += dt * 10;
  }
  // Đặt bom
  if (nh.bom) { nh.bom = false; datBom(S, p); }
  // Kích nổ bom điều khiển
  if (nh.no) {
    nh.no = false;
    for (var b = 0; b < S.bom.length; b++) if (S.bom[b].chu === p.id && S.bom[b].dieuKhien && !S.bom[b].no) { S.bom[b].t = 0; S.bom[b].dieuKhien = false; break; }
  }
  // Cổng dịch chuyển
  cx = Math.round(p.x); cy = Math.round(p.y); k = cy * S.W + cx;
  if (S.dacBiet[k] === 2 && p.congO !== k && Math.abs(p.x - cx) < 0.2 && Math.abs(p.y - cy) < 0.2) {
    for (var c = 0; c < S.cong.length; c++) {
      var dich = S.cong[c][0] === k ? S.cong[c][1] : S.cong[c][1] === k ? S.cong[c][0] : -1;
      if (dich >= 0 && !bomTai(S, dich % S.W, (dich / S.W) | 0)) {
        S.suKien.push({ k: 'cong', x: p.x, y: p.y });
        p.x = dich % S.W; p.y = (dich / S.W) | 0; p.congO = dich;
        S.suKien.push({ k: 'cong', x: p.x, y: p.y });
        break;
      }
    }
  } else if (S.dacBiet[k] !== 2) p.congO = -1;
  // Cửa ra
  if (S.cua && S.cua.mo && cx === S.cua.x && cy === S.cua.y && !S.ketThuc && S.demKetThuc < 0) {
    S.demKetThuc = 0.8; S.thang = true; p.vaoCua = true;
    S.suKien.push({ k: 'vaoCua', x: cx, y: cy });
  }
}

// Di chuyển theo ô có "trượt góc" để bé dễ rẽ vào ngõ
function diChuyenNguoi(S, p, dx, dy, qd) {
  var ngang = dx !== 0, s = ngang ? dx : dy;
  // a = trục di chuyển, b = trục vuông góc
  var a = ngang ? p.x : p.y, b = ngang ? p.y : p.x;
  var ca = Math.round(a), cbb = Math.round(b);
  var di = function (ta, tb) { return ngang ? nguoiDiDuoc(S, ta, tb) : nguoiDiDuoc(S, tb, ta); };
  var lech = b - cbb;
  if (Math.abs(lech) > 0.02) {
    if (di(ca + s, cbb)) {
      var m = Math.min(qd, Math.abs(lech)); b -= Math.sign(lech) * m; qd -= m;
    } else {
      var cb2 = cbb + Math.sign(lech);
      if (Math.abs(lech) > 0.18 && di(ca + s, cb2) && di(ca, cb2)) {
        var m2 = Math.min(qd, 1 - Math.abs(lech)); b += Math.sign(lech) * m2; qd -= m2;
      } else {
        thuDaBom(S, p, ngang ? ca + s : cbb, ngang ? cbb : ca + s, dx, dy);
      }
    }
    if (Math.abs(b - Math.round(b)) > 0.02) { ganToaDo(p, ngang, a, b); return; }
    b = Math.round(b);
  } else b = cbb;
  ca = Math.round(a);
  var moi = a + s * qd;
  if (!di(ca + s, b)) {
    moi = s > 0 ? Math.min(moi, Math.max(a, ca)) : Math.max(moi, Math.min(a, ca));
    if (Math.abs(a - ca) < 0.12) thuDaBom(S, p, ngang ? ca + s : b, ngang ? b : ca + s, dx, dy);
  }
  ganToaDo(p, ngang, moi, b);
}
function ganToaDo(p, ngang, a, b) { if (ngang) { p.x = a; p.y = b; } else { p.y = a; p.x = b; } }

function thuDaBom(S, p, x, y, dx, dy) {
  if (!p.daBom) return;
  var bm = bomTai(S, x, y);
  if (bm && !bm.truot) { bm.truot = [dx, dy]; S.suKien.push({ k: 'daBom', x: x, y: y }); }
}

function datBom(S, p) {
  var x = Math.round(p.x), y = Math.round(p.y);
  if (oCua(S, x, y) !== O_SAN || bomTai(S, x, y)) return false;
  var dang = 0;
  for (var i = 0; i < S.bom.length; i++) if (S.bom[i].chu === p.id && !S.bom[i].no) dang++;
  if (dang >= p.bom) return false;
  S.bom.push({
    x: x, y: y, px: x, py: y, t: p.dieuKhien ? CB.BOM_DIEU_KHIEN_TOI_DA : CB.BOM_HEN_GIO, tam: p.tam, xuyen: p.xuyen,
    chu: p.id, phe: 'nguoi', dieuKhien: p.dieuKhien, truot: null, no: false, tuoi: 0
  });
  S.suKien.push({ k: 'datBom', x: x, y: y });
  return true;
}

// ---------------- Bom ----------------
function capNhatBom(S, dt) {
  for (var i = 0; i < S.bom.length; i++) {
    var b = S.bom[i];
    b.tuoi += dt;
    b.t -= dt;
    if (b.truot) truotBom(S, b, dt);
  }
  // Nổ (lặp để nổ dây chuyền ngay trong khung hình)
  var coNo = true;
  while (coNo) {
    coNo = false;
    for (var j = 0; j < S.bom.length; j++) if (!S.bom[j].no && S.bom[j].t <= 0) { noBom(S, S.bom[j]); coNo = true; }
  }
  S.bom = S.bom.filter(function (b) { return !b.no; });
}

function truotBom(S, b, dt) {
  var nx = b.x + b.truot[0], ny = b.y + b.truot[1];
  var chan = oCua(S, nx, ny) !== O_SAN || bomTai(S, nx, ny);
  if (!chan) {
    for (var i = 0; i < S.nguoi.length; i++) if (S.nguoi[i].song && Math.round(S.nguoi[i].x) === nx && Math.round(S.nguoi[i].y) === ny) chan = true;
    for (var q = 0; q < S.quai.length; q++) if (!S.quai[q].chet && Math.round(S.quai[q].x) === nx && Math.round(S.quai[q].y) === ny) chan = true;
    if (S.trum && !S.trum.chet && Math.round(S.trum.x) === nx && Math.round(S.trum.y) === ny) chan = true;
  }
  var buoc = CB.BOM_TRUOT_TOC_DO * dt;
  if (chan) {
    // trượt nốt về tâm ô hiện tại rồi dừng
    b.px += Math.sign(b.x - b.px) * Math.min(buoc, Math.abs(b.x - b.px));
    b.py += Math.sign(b.y - b.py) * Math.min(buoc, Math.abs(b.y - b.py));
    if (Math.abs(b.px - b.x) < 1e-3 && Math.abs(b.py - b.y) < 1e-3) b.truot = null;
    return;
  }
  b.px += b.truot[0] * buoc; b.py += b.truot[1] * buoc;
  if (Math.abs(b.px - b.x) >= 0.5 || Math.abs(b.py - b.y) >= 0.5) { b.x = nx; b.y = ny; }
}

function noBom(S, b) {
  b.no = true;
  var vung = vungNo(S, b.x, b.y, b.tam, b.xuyen);
  for (var i = 0; i < vung.length; i++) {
    var c = vung[i], k = c.y * S.W + c.x;
    if (S.o[k] === O_THUNG) {
      S.o[k] = O_SAN;
      S.thungVo.push({ x: c.x, y: c.y, t: 0.45 });
      S.suKien.push({ k: 'voThung', x: c.x, y: c.y });
      if (S.an[k]) { S.vp.push({ x: c.x, y: c.y, ix: c.x, iy: c.y, loai: S.an[k], tuoi: 0 }); delete S.an[k]; }
    }
    var bk = bomTai(S, c.x, c.y);
    if (bk && bk !== b) { bk.t = 0; bk.dieuKhien = false; }
    // Đạn của quái bị lửa thiêu
    S.dan = S.dan.filter(function (d) { return !(Math.round(d.x) === c.x && Math.round(d.y) === c.y && b.phe === 'nguoi'); });
    S.lua.push({ x: c.x, y: c.y, t: CB.LUA_TON_TAI, phe: b.phe, chu: b.chu, k: c.k, cuoi: c.cuoi });
  }
  S.suKien.push({ k: 'no', x: b.x, y: b.y, to: b.tam });
}

// ---------------- Lửa: gây sát thương ----------------
function capNhatLua(S, dt) {
  for (var i = 0; i < S.lua.length; i++) {
    var f = S.lua[i];
    // Người chơi
    for (var n = 0; n < S.nguoi.length; n++) {
      var p = S.nguoi[n];
      if (!p.song || Math.round(p.x) !== f.x || Math.round(p.y) !== f.y) continue;
      if (f.phe === 'quai') lamDau(S, p, 'luaQuai');
      else if (S.kieu !== 'phieuLuu' || (S.bomMinhDau && f.chu === p.id)) lamDau(S, p, 'bom');
    }
    if (f.phe !== 'nguoi') continue;
    // Quái
    for (var q = 0; q < S.quai.length; q++) {
      var m = S.quai[q];
      if (m.chet || m.batTu > 0 || Math.round(m.x) !== f.x || Math.round(m.y) !== f.y) continue;
      trungQuai(S, m, f.chu);
    }
    // Trùm (to hơn nên dễ trúng hơn)
    var tr = S.trum;
    if (tr && !tr.chet && tr.batTu <= 0 && Math.abs(tr.x - f.x) < 0.8 && Math.abs(tr.y - f.y) < 0.8) trungTrum(S, tr, f.chu);
  }
  for (var j = 0; j < S.lua.length; j++) S.lua[j].t -= dt;
  S.lua = S.lua.filter(function (f) { return f.t > 0; });
  // Cảnh báo phun lửa → thành lửa thật
  for (var c = 0; c < S.canhBao.length; c++) {
    var cb = S.canhBao[c];
    cb.t -= dt;
    if (cb.t <= 0) S.lua.push({ x: cb.x, y: cb.y, t: CB.LUA_TON_TAI + 0.15, phe: 'quai', chu: -1, k: cb.k, cuoi: false });
  }
  S.canhBao = S.canhBao.filter(function (cb) { return cb.t > 0; });
}

function lamDau(S, p, nguon) {
  if (!p.song || p.batTu > 0 || p.khien > 0 || S.demKetThuc >= 0 && S.thang) return;
  p.tim -= 1; p.batTu = CB.BAT_TU_SAU_KHI_TRUNG;
  S.timMat++;
  S.suKien.push({ k: 'dau', x: p.x, y: p.y, id: p.id, nguon: nguon });
  if (p.tim <= 0) { p.song = false; p.tChet = 0; S.suKien.push({ k: 'nguoiNga', x: p.x, y: p.y, id: p.id }); }
}

function trungQuai(S, m, chu) {
  m.mau -= 1; m.batTu = 0.8;
  if (m.mau > 0) { S.suKien.push({ k: 'quaiDau', x: m.x, y: m.y }); return; }
  m.chet = true; m.tChet = 0;
  S.quaiHa++;
  var p = S.nguoi[chu];
  if (p && !QUAI[m.loai].nho) p.xu += CB.XU.quai;
  S.suKien.push({ k: 'quaiHa', x: m.x, y: m.y, mau: QUAI[m.loai].mau });
  var tach = QUAI[m.loai].tach;
  if (tach) {
    for (var i = 0; i < 2; i++) {
      var con = themQuai(S, tach, Math.round(m.x), Math.round(m.y), m.ne, 0.9);
      con.batTu = 0.9; con.huong = i === 0 ? m.huong : (m.huong + 2) % 4;
    }
  }
}

function trungTrum(S, tr, chu) {
  tr.mau -= 1; tr.batTu = CB.TRUM_BAT_TU;
  S.suKien.push({ k: 'trumDau', x: tr.x, y: tr.y });
  if (tr.giaiDoan === 1 && tr.mau <= tr.mauMax * CB.TRUM_NOI_GIAN) {
    tr.giaiDoan = 2; tr.toc *= 1.2;
    S.suKien.push({ k: 'trumNoiGian', x: tr.x, y: tr.y });
  }
  if (tr.mau <= 0) {
    tr.chet = true; tr.tChet = 0;
    var p = S.nguoi[chu];
    if (p) p.xu += CB.XU.quai * 5;
    S.suKien.push({ k: 'trumHa', x: tr.x, y: tr.y });
    // Quái con biến mất theo
    S.quai.forEach(function (m) { if (!m.chet) { m.chet = true; m.tChet = 0; S.suKien.push({ k: 'quaiHa', x: m.x, y: m.y, mau: QUAI[m.loai].mau }); } });
  }
}

// ---------------- Quái ----------------
function quaiDiDuoc(S, m, x, y) {
  var o = oCua(S, x, y);
  if (o === O_TUONG || (o === O_THUNG && !m.xuyen)) return false;
  if (bomTai(S, x, y)) return false;
  return true;
}

function nguoiGanNhat(S, x, y) {
  var tot = null, d = 1e9;
  for (var i = 0; i < S.nguoi.length; i++) {
    var p = S.nguoi[i];
    if (!p.song) continue;
    var dd = Math.abs(p.x - x) + Math.abs(p.y - y);
    if (dd < d) { d = dd; tot = p; }
  }
  return tot;
}

// Thẳng hàng và không bị chắn? Trả về hướng hoặc -1
function thangHang(S, m, p, tam, xuyen) {
  var mx = Math.round(m.x), my = Math.round(m.y), px = Math.round(p.x), py = Math.round(p.y);
  if (mx !== px && my !== py) return -1;
  var d = Math.abs(mx - px) + Math.abs(my - py);
  if (d === 0 || d > tam) return -1;
  var h = mx === px ? (py > my ? 2 : 0) : (px > mx ? 1 : 3);
  for (var i = 1; i < d; i++) {
    var x = mx + HUONG[h][0] * i, y = my + HUONG[h][1] * i, o = oCua(S, x, y);
    if (o === O_TUONG || (o === O_THUNG && !xuyen) || bomTai(S, x, y)) return -1;
  }
  return h;
}

// Tìm bước đầu tiên trên đường ngắn nhất tới (gx, gy)
function buocToi(S, m, gx, gy, gioiHan) {
  var W = S.W, bat = m.ty * W + m.tx, dich = gy * W + gx;
  if (bat === dich) return -1;
  var truoc = {}, q = [bat];
  truoc[bat] = -1;
  for (var i = 0; i < q.length && q.length < (gioiHan || 400); i++) {
    var c = q[i], cx = c % W, cy = (c / W) | 0;
    for (var h = 0; h < 4; h++) {
      var nx = cx + HUONG[h][0], ny = cy + HUONG[h][1], n = ny * W + nx;
      if (truoc[n] !== undefined || !quaiDiDuoc(S, m, nx, ny)) continue;
      if (m.ne && S.nguy[n] < 1.2) continue;
      truoc[n] = c; q.push(n);
      if (n === dich) {
        var b = n;
        while (truoc[b] !== bat) b = truoc[b];
        var bx = b % W, by = (b / W) | 0;
        return bx > m.tx ? 1 : bx < m.tx ? 3 : by > m.ty ? 2 : 0;
      }
    }
  }
  return -1;
}

function quaiChonHuong(S, m) {
  var W = S.W, cac = [];
  for (var h = 0; h < 4; h++) if (quaiDiDuoc(S, m, m.tx + HUONG[h][0], m.ty + HUONG[h][1])) cac.push(h);
  if (m.ne) {
    var dangNguy = S.nguy[m.ty * W + m.tx] < Infinity;
    var an = cac.filter(function (h) { return S.nguy[(m.ty + HUONG[h][1]) * W + m.tx + HUONG[h][0]] === Infinity; });
    if (an.length) cac = an;
    else if (!dangNguy) cac = [];
    else cac = cac.filter(function (h) { return S.nguy[(m.ty + HUONG[h][1]) * W + m.tx + HUONG[h][0]] > 0.3; });
  }
  if (!cac.length) return -1;
  var nguoc = (m.huong + 2) % 4;
  var p = nguoiGanNhat(S, m.x, m.y);
  // Lao tới khi thấy bé thẳng hàng
  m.lao = false;
  if (p && m.hanhVi.indexOf('lao') >= 0) {
    var hl = thangHang(S, m, p, m.tam, m.xuyen);
    if (hl >= 0 && cac.indexOf(hl) >= 0) { m.lao = true; return hl; }
  }
  // Đuổi theo
  if (p && m.hanhVi.indexOf('duoi') >= 0 && Math.abs(p.x - m.x) + Math.abs(p.y - m.y) <= m.tam) {
    var hb = buocToi(S, m, Math.round(p.x), Math.round(p.y));
    if (hb >= 0 && cac.indexOf(hb) >= 0 && S.rng() < 0.85) return hb;
  }
  // Chỉ đi ngang
  if (m.hanhVi.indexOf('ngang') >= 0) {
    var ng = cac.filter(function (h) { return h === 1 || h === 3; });
    if (ng.length) return ng.indexOf(m.huong) >= 0 ? m.huong : ng[0];
  }
  // Đi lung tung: ưu tiên đi tiếp, ít khi quay đầu
  if (cac.indexOf(m.huong) >= 0 && S.rng() < 0.72) return m.huong;
  var khongNguoc = cac.filter(function (h) { return h !== nguoc; });
  return S.rng.chon(khongNguoc.length ? khongNguoc : cac);
}

function dichChuyenNgauNhien(S, m) {
  var p = nguoiGanNhat(S, m.x, m.y), ds = [];
  for (var k = 0; k < S.W * S.H; k++) {
    var x = k % S.W, y = (k / S.W) | 0;
    if (S.o[k] !== O_SAN || bomTai(S, x, y) || S.nguy[k] < Infinity) continue;
    if (p && Math.abs(p.x - x) + Math.abs(p.y - y) < 4) continue;
    ds.push(k);
  }
  if (!ds.length) return;
  var c = S.rng.chon(ds);
  S.suKien.push({ k: 'bienMat', x: m.x, y: m.y });
  m.x = m.fx = m.tx = c % S.W; m.y = m.fy = m.ty = (c / S.W) | 0;
  m.cho = 0.5;
  S.suKien.push({ k: 'bienMat', x: m.x, y: m.y });
}

// Di chuyển một bước giữa các ô (dùng chung cho quái và trùm)
function buocQuai(S, m, dt) {
  if (m.batTu > 0) m.batTu -= dt;
  if (m.dangGong > 0) m.dangGong -= dt;
  if (m.cho > 0) { m.cho -= dt; return; }
  if (S.dongBang > 0) return;
  var toi = Math.abs(m.x - m.tx) < 1e-3 && Math.abs(m.y - m.ty) < 1e-3;
  if (toi) {
    m.x = m.tx; m.y = m.ty;
    var h = quaiChonHuong(S, m);
    if (h < 0) { m.cho = 0.25; m.lao = false; return; }
    // Trước khi lao: đứng rung một chút (hiện dấu !) để bé kịp né
    if (m.lao && !m.daCanhBao) { m.daCanhBao = true; m.huong = h; m.lao = false; m.cho = CB.LAO_CANH_BAO; m.dangGong = CB.LAO_CANH_BAO; return; }
    if (!m.lao) m.daCanhBao = false;
    m.huong = h; m.fx = m.tx; m.fy = m.ty;
    m.tx += HUONG[h][0]; m.ty += HUONG[h][1];
  } else if (bomTai(S, m.tx, m.ty) && (Math.round(m.x) !== m.tx || Math.round(m.y) !== m.ty)) {
    // Bom vừa xuất hiện chắn đường → quay lại
    var t = m.tx; m.tx = m.fx; m.fx = t; t = m.ty; m.ty = m.fy; m.fy = t;
    m.huong = (m.huong + 2) % 4; m.lao = false;
  }
  var k = Math.round(m.y) * S.W + Math.round(m.x);
  var toc = (m.lao ? Math.max(m.toc, Math.min(m.toc * CB.HE_SO_LAO, CB.TOC_LAO_TOI_DA)) : m.toc) * (S.dacBiet[k] === 1 ? 0.6 : 1);
  var buoc = toc * dt;
  var dx = m.tx - m.x, dy = m.ty - m.y, d = Math.abs(dx) + Math.abs(dy);
  if (d <= buoc) { m.x = m.tx; m.y = m.ty; }
  else { m.x += Math.sign(dx) * buoc; m.y += Math.sign(dy) * buoc; }
}

function capNhatQuai(S, m, dt) {
  if (m.chet) { m.tChet += dt; return; }
  m.pha += dt;
  buocQuai(S, m, dt);
  if (S.dongBang > 0 || m.cho > 0) return;
  // Kỹ năng riêng
  if (m.hanhVi.indexOf('nem') >= 0 || m.hanhVi.indexOf('dichChuyen') >= 0) {
    m.cd -= dt;
    if (m.cd <= 0) {
      var p = nguoiGanNhat(S, m.x, m.y);
      if (m.hanhVi.indexOf('nem') >= 0 && p) {
        var h = thangHang(S, m, p, m.tam, false);
        if (h >= 0) { banDan(S, Math.round(m.x), Math.round(m.y), h); m.cd = CB.QUAI[m.loai].cd; }
        else m.cd = 0.3;
      } else if (m.hanhVi.indexOf('dichChuyen') >= 0) {
        m.cd = CB.QUAI[m.loai].cd;
        if (S.rng() < 0.6) dichChuyenNgauNhien(S, m);
      }
    }
  }
}

function banDan(S, x, y, h) {
  S.dan.push({ x: x, y: y, dx: HUONG[h][0], dy: HUONG[h][1], toc: CB.DAN_TOC, tuoi: 0 });
  S.suKien.push({ k: 'nem', x: x, y: y });
}

// ---------------- Trùm ----------------
function capNhatTrum(S, tr, dt) {
  if (tr.chet) { tr.tChet += dt; return; }
  buocQuai(S, tr, dt);
  if (S.dongBang > 0) return;
  var dl = TRUM[tr.chiSo], cbt = CB.TRUM[tr.chiSo];
  var heSo = tr.giaiDoan === 2 ? 0.7 : 1;
  for (var k in tr.cd) {
    tr.cd[k] -= dt;
    if (tr.cd[k] > 0) continue;
    tr.cd[k] = cbt.cd * heSo * (0.85 + S.rng() * 0.3);
    var x = Math.round(tr.x), y = Math.round(tr.y), p = nguoiGanNhat(S, tr.x, tr.y);
    if (k === 'goi') {
      var dem = S.quai.filter(function (m) { return !m.chet && m.loai === dl.linh; }).length;
      if (dem < cbt.toiDaLinh) {
        var o = [[x, y]];
        for (var h = 0; h < 4; h++) if (oCua(S, x + HUONG[h][0], y + HUONG[h][1]) === O_SAN) o.push([x + HUONG[h][0], y + HUONG[h][1]]);
        var c = S.rng.chon(o);
        var con = themQuai(S, dl.linh, c[0], c[1], tr.chiSo >= 3, 0.8);
        con.batTu = 0.8;
        S.suKien.push({ k: 'goi', x: c[0], y: c[1] });
      }
    } else if (k === 'datBom') {
      if (!bomTai(S, x, y) && oCua(S, x, y) === O_SAN) {
        S.bom.push({ x: x, y: y, px: x, py: y, t: CB.BOM_HEN_GIO, tam: tr.giaiDoan === 2 ? 3 : 2, xuyen: false, chu: -1, phe: 'quai', dieuKhien: false, truot: null, no: false, tuoi: 0 });
        S.suKien.push({ k: 'datBom', x: x, y: y });
      }
    } else if (k === 'nem') {
      for (var h2 = 0; h2 < 4; h2++) banDan(S, x, y, h2);
    } else if (k === 'phunLua' && p) {
      var theoHang = S.rng() < 0.5, px = Math.round(p.x), py = Math.round(p.y);
      for (var i = 1; i < (theoHang ? S.W : S.H) - 1; i++) {
        var cx = theoHang ? i : px, cy = theoHang ? py : i;
        if (oCua(S, cx, cy) === O_TUONG) continue;
        S.canhBao.push({ x: cx, y: cy, t: CB.CANH_BAO_LUA, k: theoHang ? 'ngang' : 'doc' });
      }
      S.suKien.push({ k: 'phunLua', x: x, y: y });
    } else if (k === 'dichChuyen') {
      if (S.rng() < 0.7) dichChuyenNgauNhien(S, tr);
    }
  }
}

// ---------------- Đạn của quái ----------------
function capNhatDan(S, dt) {
  for (var i = 0; i < S.dan.length; i++) {
    var d = S.dan[i];
    d.tuoi += dt;
    d.x += d.dx * d.toc * dt; d.y += d.dy * d.toc * dt;
    var tx = Math.round(d.x + d.dx * 0.3), ty = Math.round(d.y + d.dy * 0.3);
    if (oCua(S, tx, ty) !== O_SAN || (bomTai(S, tx, ty) && d.tuoi > 0.2)) d.het = true;
    for (var n = 0; n < S.nguoi.length; n++) {
      var p = S.nguoi[n];
      if (p.song && Math.abs(p.x - d.x) < 0.5 && Math.abs(p.y - d.y) < 0.5) { lamDau(S, p, 'dan'); d.het = true; }
    }
  }
  S.dan = S.dan.filter(function (d) { return !d.het; });
}

// ---------------- Vật phẩm ----------------
function capNhatVatPham(S, dt) {
  for (var i = 0; i < S.vp.length; i++) {
    var v = S.vp[i];
    v.tuoi += dt;
    for (var n = 0; n < S.nguoi.length; n++) {
      var p = S.nguoi[n];
      if (!p.song) continue;
      var dx = p.x - v.ix, dy = p.y - v.iy, d = Math.sqrt(dx * dx + dy * dy);
      if (p.namCham && d < CB.NAM_CHAM_TAM && d > 0.05) {
        var b = Math.min(d, 5 * dt); v.ix += dx / d * b; v.iy += dy / d * b;
      }
      if (d < 0.5 && !v.daNhat) { v.daNhat = true; nhatDo(S, p, v.loai); }
    }
  }
  S.vp = S.vp.filter(function (v) { return !v.daNhat; });
}

function nhatDo(S, p, loai) {
  switch (loai) {
    case 'bomThem': p.bom = Math.min(p.bom + 1, CB.BOM_TOI_DA); break;
    case 'luaThem': p.tam = Math.min(p.tam + 1, CB.TAM_NO_TOI_DA); break;
    case 'sieuLua': p.tam = Math.min(p.tam + 3, CB.TAM_NO_TOI_DA); break;
    case 'giay': p.toc = Math.min(p.toc + CB.TOC_DO_MOI_BAC, CB.TOC_DO_TOI_DA); break;
    case 'tim': p.tim = Math.min(p.tim + 1, CB.TIM_TOI_DA); p.timMax = Math.max(p.timMax, p.tim); break;
    case 'khien': p.khien = CB.KHIEN_GIAY; break;
    case 'daBom': p.daBom = true; break;
    case 'xuyenGach': p.xuyen = true; break;
    case 'bomDieuKhien': p.dieuKhien = true; break;
    case 'namCham': p.namCham = true; break;
    case 'dongHo': S.dongBang = CB.DONG_HO_GIAY; break;
    case 'tuiXuLon': p.xu += CB.XU.tuiXuLon; break;
    case 'xu': p.xu += CB.XU.tuiXu; break;
  }
  S.suKien.push({ k: 'nhat', x: p.x, y: p.y, loai: loai, id: p.id });
}

// ---------------- Va chạm quái ↔ người ----------------
function vaCham(S) {
  for (var n = 0; n < S.nguoi.length; n++) {
    var p = S.nguoi[n];
    if (!p.song) continue;
    for (var q = 0; q < S.quai.length; q++) {
      var m = S.quai[q];
      if (m.chet || m.cho > 0 && m.batTu > 0) continue;
      if (Math.abs(m.x - p.x) < CB.VA_CHAM_QUAI && Math.abs(m.y - p.y) < CB.VA_CHAM_QUAI) lamDau(S, p, 'quai:' + m.loai);
    }
    var tr = S.trum;
    if (tr && !tr.chet && Math.abs(tr.x - p.x) < 0.85 && Math.abs(tr.y - p.y) < 0.85) lamDau(S, p, 'trum');
  }
}

// ---------------- Thắng / thua ----------------
function kiemTraKetThuc(S, dt) {
  if (S.demKetThuc >= 0) {
    S.demKetThuc -= dt;
    if (S.demKetThuc < 0) S.ketThuc = { thang: !!S.thang, nguoiThang: S.nguoiThang, hoa: !!S.hoa };
    return;
  }
  var song = S.nguoi.filter(function (p) { return p.song; });
  if (S.kieu === 'phieuLuu') {
    var conQuai = S.quai.some(function (m) { return !m.chet; }) || (S.trum && !S.trum.chet);
    if (!conQuai && S.cua && !S.cua.mo) { S.cua.mo = true; S.suKien.push({ k: 'moCua', x: S.cua.x, y: S.cua.y }); }
    if (!song.length) { S.thang = false; S.demKetThuc = 1.4; }
  } else {
    if (song.length <= 1) {
      S.thang = true; S.nguoiThang = song.length ? song[0].id : -1; S.hoa = !song.length;
      S.demKetThuc = 1.5;
    } else if (S.t >= CB.DAU.thoiGian) {
      var maxTim = Math.max.apply(null, song.map(function (p) { return p.tim; }));
      var top = song.filter(function (p) { return p.tim === maxTim; });
      S.thang = true; S.hoa = top.length > 1; S.nguoiThang = top.length === 1 ? top[0].id : -1;
      S.demKetThuc = 0.5;
    }
  }
}

// Cho node: xuất các hàm khi chạy thử
if (typeof module !== 'undefined') module.exports = { taoTran: taoTran, capNhatTran: capNhatTran };
