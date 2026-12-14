// =====================================================================
//  BOM NỔ MÊ CUNG — TẠO BẢN ĐỒ
//  Mỗi màn được sinh từ "hạt giống" cố định nên lần nào chơi màn đó cũng giống nhau.
//  Ô: 0 = sàn, 1 = tường cứng, 2 = thùng phá được
// =====================================================================
var O_SAN = 0, O_TUONG = 1, O_THUNG = 2;

// Bộ sinh số ngẫu nhiên có hạt giống (mulberry32)
function taoRng(hat) {
  var a = hat >>> 0;
  var f = function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  f.so = function (a, b) { return a + Math.floor(f() * (b - a + 1)); }; // số nguyên trong [a,b]
  f.chon = function (ds) { return ds[Math.floor(f() * ds.length)]; };
  f.tron = function (ds) { for (var i = ds.length - 1; i > 0; i--) { var j = Math.floor(f() * (i + 1)); var t = ds[i]; ds[i] = ds[j]; ds[j] = t; } return ds; };
  return f;
}

function chonTheoTrongSo(rng, bang) {
  var tong = 0, k;
  for (k in bang) tong += bang[k];
  var r = rng() * tong;
  for (k in bang) { r -= bang[k]; if (r <= 0) return k; }
  return k;
}

// Khung cơ bản: viền tường + cột đá ở các ô (chẵn, chẵn)
function taoKhung(W, H) {
  var o = new Array(W * H);
  for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) {
    var vien = x === 0 || y === 0 || x === W - 1 || y === H - 1;
    o[y * W + x] = (vien || (x % 2 === 0 && y % 2 === 0)) ? O_TUONG : O_SAN;
  }
  return o;
}

// Khoảng cách đi bộ (bỏ qua thùng) từ một ô tới mọi ô
function khoangCachBFS(o, W, H, sx, sy) {
  var d = new Array(W * H).fill(-1), q = [sy * W + sx];
  d[q[0]] = 0;
  for (var i = 0; i < q.length; i++) {
    var c = q[i], cx = c % W, cy = (c / W) | 0;
    var ke = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var k = 0; k < 4; k++) {
      var nx = cx + ke[k][0], ny = cy + ke[k][1], n = ny * W + nx;
      if (nx < 0 || ny < 0 || nx >= W || ny >= H || o[n] === O_TUONG || d[n] >= 0) continue;
      d[n] = d[c] + 1; q.push(n);
    }
  }
  return d;
}

// Giấu vật phẩm và túi xu vào các thùng
function giauDo(rng, o, an, soVatPham, soXu, theGioi, batBuoc) {
  var thung = [];
  for (var i = 0; i < o.length; i++) if (o[i] === O_THUNG) thung.push(i);
  rng.tron(thung);
  var bang = {};
  for (var k in CB.TRONG_SO_VAT_PHAM) if ((VAT_PHAM_TU_THE_GIOI[k] || 0) <= theGioi) bang[k] = CB.TRONG_SO_VAT_PHAM[k];
  var j = 0;
  for (var v = 0; v < soVatPham && j < thung.length; v++, j++) {
    an[thung[j]] = (batBuoc && v < batBuoc.length) ? batBuoc[v] : chonTheoTrongSo(rng, bang);
  }
  for (var x = 0; x < soXu && j < thung.length; x++, j++) an[thung[j]] = 'xu';
}

// ---------------- Màn phiêu lưu (0..63) ----------------
function taoBanDoMan(chiSoMan) {
  var w = Math.floor(chiSoMan / 8), n = chiSoMan % 8;
  var tg = THE_GIOI[w], cb = CB.THE_GIOI[w];
  var rng = taoRng(1000 + chiSoMan * 7919);
  var W = tg.kichThuoc[0], H = tg.kichThuoc[1];
  var o = taoKhung(W, H);
  var laTrum = n === 7;

  // Đổi kiểu mê cung: vài màn bỏ bớt cột đá cho thoáng
  if (n >= 3 && !laTrum && rng() < 0.4) {
    for (var y = 2; y < H - 2; y += 2) for (var x = 2; x < W - 2; x += 2) if (rng() < 0.3) o[y * W + x] = O_SAN;
  }
  if (laTrum) { // màn trùm: bỏ vài cột ở giữa cho trùm có chỗ đi
    var gx = (W - 1) / 2, gy = (H - 1) / 2;
    for (var y2 = 2; y2 < H - 2; y2 += 2) for (var x2 = 2; x2 < W - 2; x2 += 2)
      if (Math.abs(x2 - gx) <= 2 && Math.abs(y2 - gy) <= 2) o[y2 * W + x2] = O_SAN;
  }

  var batDau = [1, H - 2]; // góc dưới trái
  var vungAnToan = function (x, y) { return Math.abs(x - batDau[0]) + Math.abs(y - batDau[1]) <= 2; };

  // Thùng
  var matDo = laTrum ? cb.gach * 0.45 : cb.gach;
  for (var i = 0; i < W * H; i++) {
    var cx = i % W, cy = (i / W) | 0;
    if (o[i] === O_SAN && !vungAnToan(cx, cy) && rng() < matDo) o[i] = O_THUNG;
  }

  // Cổng ra: ô xa nhất tính từ chỗ xuất phát
  var d = khoangCachBFS(o, W, H, batDau[0], batDau[1]);
  var xaNhat = 0, oCua = 0;
  for (var c = 0; c < W * H; c++) if (d[c] > xaNhat) { xaNhat = d[c]; oCua = c; }
  o[oCua] = O_SAN;

  // Ô đặc biệt
  var dacBiet = new Array(W * H).fill(0), cong = [];
  var oSanTrong = function () {
    var ds = [];
    for (var k = 0; k < W * H; k++) {
      var kx = k % W, ky = (k / W) | 0;
      if (o[k] !== O_TUONG && !vungAnToan(kx, ky) && k !== oCua && dacBiet[k] === 0) ds.push(k);
    }
    return rng.tron(ds);
  };
  if (tg.dacBiet === 'catLun') {
    var dsCat = oSanTrong();
    for (var s = 0; s < 10 + n; s++) { dacBiet[dsCat[s]] = 1; o[dsCat[s]] = O_SAN; }
  }
  if (tg.dacBiet === 'cong') {
    var dsCong = oSanTrong();
    // 2 cặp cổng, mỗi cặp ở 2 nửa bản đồ
    var trai = dsCong.filter(function (k) { return (k % W) < W / 2 - 1; });
    var phai = dsCong.filter(function (k) { return (k % W) > W / 2 + 1; });
    for (var p = 0; p < 2 && p < trai.length && p < phai.length; p++) {
      dacBiet[trai[p]] = 2; dacBiet[phai[p]] = 2; o[trai[p]] = O_SAN; o[phai[p]] = O_SAN;
      cong.push([trai[p], phai[p]]);
    }
  }

  // Quái
  var dsQuai = [];
  var soQuai = laTrum ? (w >= 2 ? 2 : 0) : Math.round(cb.soQuai[0] + (cb.soQuai[1] - cb.soQuai[0]) * n / 6);
  var oQuai = [];
  for (var q = 0; q < W * H; q++) {
    var qx = q % W, qy = (q / W) | 0;
    if (o[q] === O_SAN && dacBiet[q] === 0 && q !== oCua && Math.abs(qx - batDau[0]) + Math.abs(qy - batDau[1]) >= 6) oQuai.push(q);
  }
  // Nếu thiếu chỗ thì dọn bớt thùng ở xa
  if (oQuai.length < soQuai + 2) {
    for (var r = 0; r < W * H && oQuai.length < soQuai + 4; r++) {
      var rx = r % W, ry = (r / W) | 0;
      if (o[r] === O_THUNG && Math.abs(rx - batDau[0]) + Math.abs(ry - batDau[1]) >= 7) { o[r] = O_SAN; oQuai.push(r); }
    }
  }
  rng.tron(oQuai);
  var bangLoai = {};
  tg.quai.forEach(function (l) { bangLoai[l] = tg.quaiMoi.indexOf(l) >= 0 ? 3 : 1; });
  for (var m = 0; m < soQuai && m < oQuai.length; m++) {
    var loai;
    if (w === 0 && n === 0) loai = 'chamXanh';
    else if (m === 0 && n <= 1) loai = tg.quaiMoi[n];       // giới thiệu quái mới ở màn 1 và 2
    else if (m === 1 && n === 1) loai = tg.quaiMoi[0];
    else loai = chonTheoTrongSo(rng, bangLoai);
    dsQuai.push({ loai: loai, x: oQuai[m] % W, y: (oQuai[m] / W) | 0, ne: rng() < cb.ne });
  }

  // Trùm ở giữa phía trên
  var trum = null;
  if (laTrum) {
    var tx = (W - 1) / 2, ty = 2 + 1;
    if (ty % 2 === 0) ty++;
    o[ty * W + tx] = O_SAN; o[ty * W + tx - 1] = O_SAN; o[ty * W + tx + 1] = O_SAN;
    trum = { chiSo: tg.trum, x: tx, y: ty };
  }

  // Giấu đồ
  var an = {};
  giauDo(rng, o, an, laTrum ? cb.vatPham + 2 : cb.vatPham, cb.xuGiau, w, laTrum ? ['bomThem', 'luaThem', 'tim', 'bomThem'] : ['bomThem', 'luaThem']);

  return {
    W: W, H: H, o: o, an: an, dacBiet: dacBiet, cong: cong,
    batDau: [batDau], quai: dsQuai, trum: trum, cua: { x: oCua % W, y: (oCua / W) | 0 },
    theGioi: w, man: n, laTrum: laTrum
  };
}

// ---------------- Đấu trường (Đấu Bot / Đấu Đôi) ----------------
function taoDauTruong(hat, soNguoi) {
  var rng = taoRng(hat);
  var W = CB.DAU.kichThuoc[0], H = CB.DAU.kichThuoc[1];
  var o = taoKhung(W, H);
  var goc = [[1, H - 2], [W - 2, 1], [W - 2, H - 2], [1, 1]].slice(0, soNguoi); // người 1 góc dưới trái, người 2 góc trên phải
  var gan = function (x, y) {
    for (var i = 0; i < goc.length; i++) if (Math.abs(x - goc[i][0]) + Math.abs(y - goc[i][1]) <= 2) return true;
    return false;
  };
  for (var i = 0; i < W * H; i++) {
    var x = i % W, y = (i / W) | 0;
    if (o[i] === O_SAN && !gan(x, y) && rng() < CB.DAU.gach) o[i] = O_THUNG;
  }
  var an = {};
  giauDo(rng, o, an, CB.DAU.vatPham, 0, 1, ['bomThem', 'luaThem', 'bomThem', 'luaThem', 'giay']);
  // Đấu trường không có tim / túi xu / đồng hồ
  for (var k in an) if (an[k] === 'tim' || an[k] === 'tuiXuLon' || an[k] === 'dongHo') an[k] = rng() < 0.5 ? 'bomThem' : 'luaThem';
  var mauNen = rng.chon([0, 1, 2, 4, 6]);
  return {
    W: W, H: H, o: o, an: an, dacBiet: new Array(W * H).fill(0), cong: [],
    batDau: goc, quai: [], trum: null, cua: null, theGioi: mauNen, man: -1, laTrum: false
  };
}
