// =====================================================================
//  BOM NỔ MÊ CUNG — BOT (máy chơi) cho chế độ Đấu Bot
//  Cũng dùng để chạy thử tự động (mô phỏng) khi kiểm tra độ khó.
//  Nguyên tắc: thấy nguy hiểm → chạy tới ô an toàn; chỉ đặt bom khi có đường thoát.
// =====================================================================

function botNghi(S, p, dt) {
  var ai = p.ai, cfg = CB.DAU.bot[p.mucDo] || CB.DAU.bot.vua;
  var nh = { dx: 0, dy: 0, bom: false, no: false };
  var W = S.W, cx = Math.round(p.x), cy = Math.round(p.y), k = cy * W + cx;
  ai.cho -= dt;
  var nguyHiemNgay = S.nguy[k] < Infinity;
  var keNguy = ai.ke !== null && ai.ke !== undefined && S.nguy[ai.ke] < 0.5;
  var quaiGan = S.kieu === 'phieuLuu' && banDoQuai(S)[k] < 1.0;
  if (ai.ke === null || ai.ke === undefined || ai.cho <= 0 || (nguyHiemNgay && !ai.dangChay) || keNguy || (quaiGan && !ai.dangChay)) {
    ai.cho = cfg.phanXa * (0.7 + S.rng() * 0.6);
    lapKeHoach(S, p, ai, cfg, nh);
  }
  // Bom bấm nút: đứng chỗ an toàn thì kích nổ
  if (p.dieuKhien) {
    var coBomDK = false, anToan = true;
    S.bom.forEach(function (b) {
      if (b.chu !== p.id || !b.dieuKhien) return;
      coBomDK = true;
      vungNo(S, b.x, b.y, b.tam, b.xuyen).forEach(function (c) { if (c.x === cx && c.y === cy) anToan = false; });
    });
    if (coBomDK && anToan) nh.no = true;
  }
  if (ai.ke !== null && ai.ke !== undefined) {
    var kx = ai.ke % W, ky = (ai.ke / W) | 0;
    if (Math.abs(p.x - kx) < 0.03 && Math.abs(p.y - ky) < 0.03) {
      p.x = kx; p.y = ky; ai.ke = null;
    } else {
      if (kx !== cx || Math.abs(p.x - kx) > 0.03 && ky === cy) nh.dx = Math.sign(kx - p.x);
      else nh.dy = Math.sign(ky - p.y);
      if (nh.dx && nh.dy) nh.dy = 0;
      nh.toiX = kx; nh.toiY = ky;
    }
  }
  return nh;
}

// Bản đồ "quái tới ô này mất bao lâu" (giây), tính lại mỗi khung hình khi cần
function banDoQuai(S) {
  if (S._tQuaiT === S.t && S._tQuai) return S._tQuai;
  var W = S.W, n = W * S.H, g = new Float32Array(n);
  for (var i = 0; i < n; i++) g[i] = Infinity;
  var ds = S.quai.filter(function (m) { return !m.chet; });
  if (S.trum && !S.trum.chet) ds.push(S.trum);
  ds.forEach(function (m) {
    var toc = Math.max(0.3, m.hanhVi && m.hanhVi.indexOf('lao') >= 0 ? Math.max(m.toc, Math.min(m.toc * CB.HE_SO_LAO, CB.TOC_LAO_TOI_DA)) : m.toc);
    var tre = m.cho > 0 && !m.chet ? m.cho : 0;
    if (S.dongBang > 0) tre += S.dongBang;
    var bat = Math.round(m.y) * W + Math.round(m.x), kc = {}, q = [bat];
    kc[bat] = 0;
    for (var j = 0; j < q.length; j++) {
      var c = q[j], t = tre + Math.max(0, kc[c] - 0.5) / toc;
      if (t < g[c]) g[c] = t;
      if (kc[c] >= 7) continue;
      var cx = c % W, cy = (c / W) | 0;
      for (var h = 0; h < 4; h++) {
        var nx = cx + HUONG[h][0], ny = cy + HUONG[h][1], k = ny * W + nx;
        if (kc[k] !== undefined || !quaiDiDuoc(S, m, nx, ny)) continue;
        kc[k] = kc[c] + 1; q.push(k);
      }
    }
    if (m.loai === 'trum') for (var h2 = 0; h2 < 4; h2++) { var kk = bat + HUONG[h2][1] * W + HUONG[h2][0]; g[kk] = Math.min(g[kk], tre); }
  });
  S._tQuai = g; S._tQuaiT = S.t;
  return g;
}

// Bản đồ nguy hiểm nếu bé đặt thêm 1 quả bom ở (x, y) — tính cả nổ dây chuyền
function nguyNeuDatBom(S, p, x, y) {
  S.bom.push({ x: x, y: y, t: CB.BOM_HEN_GIO, tam: p.tam, xuyen: p.xuyen, no: false, dieuKhien: false, chu: p.id });
  var g = tinhNguyHiem(S);
  S.bom.pop();
  return g;
}

// Khoảng cách (Manhattan) tới quái gần nhất
function khoangCachQuai(S, x, y) {
  var d = 99;
  S.quai.forEach(function (m) { if (!m.chet) d = Math.min(d, Math.abs(m.x - x) + Math.abs(m.y - y)); });
  if (S.trum && !S.trum.chet) d = Math.min(d, Math.abs(S.trum.x - x) + Math.abs(S.trum.y - y) - 0.5);
  return d;
}

// Những ô có kẻ địch (người khác hoặc quái) và vùng sát bên
function oKeDich(S, p) {
  var ds = [];
  if (S.kieu === 'phieuLuu') {
    S.quai.forEach(function (m) { if (!m.chet) { ds.push([Math.round(m.x), Math.round(m.y)]); ds.push([m.tx, m.ty]); } });
    if (S.trum && !S.trum.chet) { ds.push([Math.round(S.trum.x), Math.round(S.trum.y)]); ds.push([S.trum.tx, S.trum.ty]); }
  } else {
    S.nguoi.forEach(function (n) { if (n.song && n !== p) ds.push([Math.round(n.x), Math.round(n.y)]); });
  }
  return ds;
}

// BFS từ ô hiện tại; laDich(n) trả true khi gặp đích. Trả về {buoc, dich, kc} hoặc null
function botBFS(S, p, laDich, cam, nguyThem, boQuaQuai) {
  var W = S.W, bat = Math.round(p.y) * W + Math.round(p.x);
  var tq = S.kieu === 'phieuLuu' && !boQuaQuai ? banDoQuai(S) : null;
  var truoc = {}, kc = {}, q = [bat];
  truoc[bat] = -1; kc[bat] = 0;
  if (laDich(bat, 0)) return { buoc: null, dich: bat, kc: 0 };
  for (var i = 0; i < q.length; i++) {
    var c = q[i], x = c % W, y = (c / W) | 0;
    for (var h = 0; h < 4; h++) {
      var nx = x + HUONG[h][0], ny = y + HUONG[h][1], n = ny * W + nx;
      if (truoc[n] !== undefined || !nguoiDiDuoc(S, nx, ny) || cam[n]) continue;
      var tDen = (kc[c] + 1) / p.toc;
      var g = Math.min(S.nguy[n], nguyThem ? nguyThem[n] : Infinity);
      if (g < Infinity && !(g > tDen + 0.55)) continue; // tới nơi lúc đang/ sắp có lửa
      if (tq && tq[n] < tDen + 0.45) continue;          // quái tới đó trước bé
      truoc[n] = c; kc[n] = kc[c] + 1; q.push(n);
      if (laDich(n, kc[n])) {
        var b = n;
        while (truoc[b] !== bat && truoc[b] !== -1) b = truoc[b];
        return { buoc: b, dich: n, kc: kc[n] };
      }
    }
  }
  return null;
}

function lapKeHoach(S, p, ai, cfg, nh) {
  var W = S.W, cx = Math.round(p.x), cy = Math.round(p.y), k = cy * W + cx;
  var keDich = oKeDich(S, p);
  // Ô cấm: chỗ quái đứng và sát bên (chỉ ở chế độ phiêu lưu)
  var cam = {};
  if (S.kieu === 'phieuLuu') keDich.forEach(function (o) {
    cam[o[1] * W + o[0]] = true;
  });
  delete cam[k];
  ai.dangChay = false;

  // 1) Đang đứng chỗ nguy hiểm → chạy tới ô an toàn gần nhất
  if (S.nguy[k] < Infinity) {
    var r = botBFS(S, p, function (n) { return S.nguy[n] === Infinity && !cam[n]; }, cam);
    if (!r) r = botBFS(S, p, function (n) { return S.nguy[n] === Infinity; }, {});
    if (!r) r = botBFS(S, p, function (n) { return S.nguy[n] === Infinity; }, {}, null, true); // liều chạy qua gần quái
    ai.ke = r ? r.buoc : null; ai.dangChay = true;
    return;
  }

  // Quái tới gần → tránh ra chỗ xa quái (đặt bom chặn nếu có thể)
  var tq = S.kieu === 'phieuLuu' ? banDoQuai(S) : null;
  if (tq && tq[k] < 1.0) {
    var dangDat0 = 0;
    for (var i0 = 0; i0 < S.bom.length; i0++) if (S.bom[i0].chu === p.id) dangDat0++;
    var tranh = botBFS(S, p, function (n) {
      var x = n % W, y = (n / W) | 0;
      return tq[n] >= 1.8 && S.nguy[n] === Infinity;
    }, {});
    if (!tranh) tranh = botBFS(S, p, function (n) { return tq[n] >= 1.0 && S.nguy[n] === Infinity; }, {});
    if (tranh && dangDat0 < p.bom && !bomTai(S, cx, cy) && S.rng() < cfg.hamBom) {
      var them0 = nguyNeuDatBom(S, p, cx, cy);
      var thoat0 = botBFS(S, p, function (n, kc) { return them0[n] === Infinity && tq[n] > 1.2 && kc / p.toc < CB.BOM_HEN_GIO - 0.6; }, {}, them0);
      if (thoat0) { nh.bom = true; ai.ke = thoat0.buoc; ai.dangChay = true; ai.cho = 0.05; return; }
    }
    if (tranh && tranh.buoc !== null) { ai.ke = tranh.buoc; ai.dangChay = true; ai.cho = 0.25; return; }
  }

  // Cửa ra đã mở → đi vào
  if (S.cua && S.cua.mo) {
    var dc = S.cua.y * W + S.cua.x;
    var rc = botBFS(S, p, function (n) { return n === dc; }, cam);
    if (rc) { ai.ke = rc.buoc; return; }
  }

  // 2) Có nên đặt bom ở đây?
  var dangDat = 0;
  for (var i = 0; i < S.bom.length; i++) if (S.bom[i].chu === p.id) dangDat++;
  if (dangDat < p.bom && !bomTai(S, cx, cy) && (S.kieu !== 'phieuLuu' || dangDat === 0)) {
    var vung = vungNo(S, cx, cy, p.tam, p.xuyen), coIch = false, trungDich = false;
    vung.forEach(function (c) {
      if (oCua(S, c.x, c.y) === O_THUNG) coIch = true;
      keDich.forEach(function (o) { if (o[0] === c.x && o[1] === c.y) trungDich = true; });
    });
    if ((trungDich && S.rng() < cfg.hamBom + 0.3) || (coIch && S.rng() < 0.9)) {
      // Kiểm tra đường thoát
      var them = nguyNeuDatBom(S, p, cx, cy);
      var thoat = botBFS(S, p, function (n, kc) {
        return them[n] === Infinity && !cam[n] && (!tq || tq[n] > kc / p.toc + 1.2) && kc / p.toc < CB.BOM_HEN_GIO - 0.6;
      }, cam, them);
      if (thoat || S.rng() < cfg.sai) {
        nh.bom = true;
        ai.ke = thoat ? thoat.buoc : null; ai.dangChay = true;
        ai.cho = 0.05;
        return;
      }
    }
  }

  // 3) Chọn đích: vật phẩm → ô đặt bom có ích → đi lung tung
  var coVatPham = {};
  S.vp.forEach(function (v) { coVatPham[Math.round(v.iy) * W + Math.round(v.ix)] = true; });
  var r2 = botBFS(S, p, function (n, kc) { return coVatPham[n] && kc <= 10; }, cam);
  if (!r2) {
    // Ô "có ích": đặt bom ở đó sẽ trúng thùng hoặc kẻ địch
    var coIch2 = {};
    var danhDau = function (ox, oy) {
      for (var h = 0; h < 4; h++) for (var d = 1; d <= p.tam; d++) {
        var x = ox + HUONG[h][0] * d, y = oy + HUONG[h][1] * d, o = oCua(S, x, y);
        if (o !== O_SAN) break;
        coIch2[y * W + x] = true;
      }
    };
    keDich.forEach(function (o) { danhDau(o[0], o[1]); });
    if (S.kieu !== 'phieuLuu' || S.rng() < 0.85) {
      for (var j = 0; j < W * S.H; j++) if (S.o[j] === O_THUNG) {
        var jx = j % W, jy = (j / W) | 0;
        for (var h2 = 0; h2 < 4; h2++) if (oCua(S, jx + HUONG[h2][0], jy + HUONG[h2][1]) === O_SAN) coIch2[(jy + HUONG[h2][1]) * W + jx + HUONG[h2][0]] = true;
      }
    }
    r2 = botBFS(S, p, function (n) { return coIch2[n] && S.nguy[n] === Infinity && !cam[n] && n !== k; }, cam);
    if (!r2 && S.kieu === 'phieuLuu') {
      // Không có gì để làm: tiến lại gần quái
      var mt = keDich[0];
      if (mt) r2 = botBFS(S, p, function (n) { var x = n % W, y = (n / W) | 0; return Math.abs(x - mt[0]) + Math.abs(y - mt[1]) <= 3; }, cam);
    }
  }
  if (r2 && r2.buoc !== null) { ai.ke = r2.buoc; return; }
  // Đi lung tung sang ô an toàn bên cạnh
  var cac = [];
  for (var h3 = 0; h3 < 4; h3++) {
    var nx = cx + HUONG[h3][0], ny = cy + HUONG[h3][1], n = ny * W + nx;
    if (nguoiDiDuoc(S, nx, ny) && S.nguy[n] === Infinity && !cam[n]) cac.push(n);
  }
  ai.ke = cac.length && S.rng() < 0.5 ? S.rng.chon(cac) : null;
}
