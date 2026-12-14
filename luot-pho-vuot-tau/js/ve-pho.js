/* =====================================================================
   CẢNH PHỐ VIỆT NAM HAI BÊN ĐƯỜNG RAY
   - Nhà ống nhiều tầng: ban công, cửa chớp xanh, bồn nước inox, cục nóng điều hoà, phơi đồ
   - Biển hiệu quán xá (bia hơi, trà đá, phở, cafe đường tàu...) vẽ chữ theo phối cảnh
   - Biển vẫy vuông góc mặt phố, biển chữ A, ghế nhựa, xe máy dựng trên vỉa hè
   - Cột điện bê tông với dây điện chằng chịt, dây vắt ngang đường ray
   Mỗi vùng một kiểu: Phố Cổ, Phố Đêm, Ga Tàu, Công Trường, Chợ Nổi, Ruộng Bậc Thang
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

(function () {
  var V = LP.Ve.prototype, CB = LP.CB;
  var bam = LP.bam, rgb = LP.rgbOf;

  /* ---------- Dữ liệu biển hiệu ---------- */
  var QUAN = ['BIA HƠI', 'TRÀ ĐÁ', 'PHỞ BÒ', 'CAFE ĐƯỜNG TÀU', 'BÚN CHẢ', 'BÁNH MÌ', 'CƠM BÌNH DÂN', 'SỬA XE MÁY',
    'TẠP HOÁ', 'BÁNH CUỐN', 'NƯỚC MÍA', 'CHÈ BỐN MÙA', 'XÔI XÉO', 'MIẾN LƯƠN', 'CAFE TRỨNG', 'HỚT TÓC',
    'BÚN BÒ HUẾ', 'PHỞ CUỐN', 'BÚN ĐẬU', 'BÁNH GIÒ', 'NHÀ NGHỈ', 'PHOTO', 'KEM QUE', 'CHÁO SƯỜN'];
  var QUAN_DEM = ['KARAOKE', 'BIA HƠI', 'LẨU NƯỚNG', 'ỐC ĐÊM', 'NHÀ NGHỈ', 'CAFE', 'BÚN ĐẬU', 'PHỞ ĐÊM',
    'NƯỚNG NGÓI', 'TRÀ CHANH', 'CHÈ', 'XIÊN QUE', 'BIA TƯƠI', 'CHÁO LÒNG'];
  var BIEN_VAY = ['PHỞ', 'BIA', 'CAFE', 'TRÀ ĐÁ', 'BÚN', 'CƠM', 'XE', 'CHÈ', 'KEM', 'NHÀ NGHỈ', 'KARAOKE', 'BÁNH MÌ'];
  var BIEN_A = ['TRÀ ĐÁ', 'BIA HƠI', 'CAFE', 'NƯỚC MÍA', 'BÁNH MÌ', 'PHỞ'];
  var QUAN_SONG = ['HỦ TIẾU', 'CÀ PHÊ VÕNG', 'TRÁI CÂY', 'BÁNH XÈO', 'CHÁO CÁ', 'BÚN RIÊU', 'NƯỚC DỪA', 'CHỢ NỔI'];
  var BIEN_GA = ['GA TÀU', 'PHÒNG CHỜ', 'LỐI RA →', 'SÂN GA 1', 'BÁN VÉ', 'KHO HÀNG'];
  var BIEN_CONG = ['CÔNG TRÌNH ĐANG THI CÔNG', 'AN TOÀN LÀ TRÊN HẾT', 'CẤM VÀO', 'ĐỘI MŨ BẢO HỘ'];
  var BIEN_RUONG = ['HOMESTAY', 'MẬT ONG RỪNG', 'CƠM LAM', 'THỔ CẨM', 'CHÈ SHAN'];
  // [màu nền, màu chữ]
  var MAU_BIEN = [['#d71920', '#ffe14d'], ['#1d4fa3', '#ffffff'], ['#ffd23f', '#c0161c'], ['#0a7d3b', '#ffffff'],
    ['#ffffff', '#d71920'], ['#f26b1d', '#ffffff'], ['#6a1b9a', '#ffe14d'], ['#0e8ecf', '#ffffff']];
  var NEON = ['#ff3db4', '#3de0ff', '#ffe14d', '#7dff6a', '#ff5a3d'];
  var MAU_NHA = ['#f4d27a', '#f1b36b', '#e9e0c9', '#9fd0c7', '#f2a7a0', '#f6e7b0', '#c9e3f2', '#e8c9a0', '#d8e8b8'];
  var MAU_NHA_DEM = ['#3b3360', '#4a3352', '#2f3b5c', '#553a3a', '#3a4a4a'];
  function chon(ds, r) { return ds[Math.floor(r * ds.length) % ds.length]; }

  /* ---------- Chữ theo phối cảnh trên mặt bên (mặt phẳng x = hằng) ----------
     Chữ chạy dọc theo z. Đứng giữa đường quay mặt vào nhà bên phải thì phía trước (z lớn) nằm bên tay trái,
     nên chữ nhà bên phải đọc từ xa về gần, nhà bên trái đọc từ gần ra xa. */
  var doRong = {};
  V.chuMatBen = function (chu, x, y, za, zb, cao, mau, s) {
    var zn = this.cz + 1.5;
    if (za < zn) return;
    var dz = (za + zb) / 2 - this.cz;
    if (dz > 68) return;   // xa quá thì chỉ còn mảng màu biển hiệu (đỡ tốn máy)
    var g = this.g, dpr = this.dpr;
    g.font = '900 100px "Arial Black", "Segoe UI", system-ui, sans-serif';
    var ds = [], tong = 0;
    for (var i = 0; i < chu.length; i++) {
      var c = chu[i], w = doRong[c] || (doRong[c] = g.measureText(c).width);
      ds.push(w); tong += w;
    }
    var L = zb - za, m = Math.min(L * 0.92 / tong, cao / 72);   // mét / điểm ảnh chữ
    var bd = (L - tong * m) / 2;
    g.save();
    g.fillStyle = this.mau(rgb(mau), 1, dz);
    g.textAlign = 'left'; g.textBaseline = 'middle';
    var cum = 0;
    for (var k = 0; k < chu.length; k++) {
      var a = bd + cum * m, b = a + ds[k] * m; cum += ds[k];
      if (chu[k] === ' ') continue;
      var z1 = s > 0 ? zb - a : za + a, z2 = s > 0 ? zb - b : za + b;
      var p1 = this.P(x, y, z1), p2 = this.P(x, y, z2);
      var sc = this.P(x, y, (z1 + z2) / 2)[2];
      g.setTransform(dpr * (p2[0] - p1[0]) / ds[k], dpr * (p2[1] - p1[1]) / ds[k], 0, dpr * m * sc,
        dpr * (p1[0] + this.rx), dpr * (p1[1] + this.ry));
      g.fillText(chu[k], 0, 0);
    }
    g.restore();
  };
  // Chữ trên mặt quay về phía máy quay (mặt phẳng z = hằng)
  V.chuMatTruoc = function (chu, x, y, z, cao, mau, rong) {
    var dz = z - this.cz; if (dz < 1.2 || dz > 100) return;
    var p = this.P(x, y, z), co = cao * p[2];
    if (co < 4) return;
    var g = this.g;
    g.font = '900 ' + co.toFixed(1) + 'px "Arial Black", "Segoe UI", system-ui, sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = this.mau(rgb(mau), 1, dz);
    g.fillText(chu, p[0], p[1], rong * p[2]);
  };

  /* ---------- Nhà ống ----------
     k: hạt giống, s: bên (+1 phải, -1 trái), z0..z1: bề ngang mặt tiền */
  V.nhaOng = function (k, s, z0, z1, dem) {
    var r1 = bam(k, 1), r2 = bam(k, 2), r3 = bam(k, 3), r4 = bam(k, 4), r5 = bam(k, 5), r6 = bam(k, 6);
    var tang = dem ? 3 + Math.floor(r1 * 5) : 2 + Math.floor(r1 * 3);
    var cao = tang * 3.1 + 0.4;
    var xf = s * (5.95 + r2 * 0.5);
    var xa = s > 0 ? xf : -15, xb = s > 0 ? 15 : xf;
    var mau = rgb(chon(dem ? MAU_NHA_DEM : MAU_NHA, r3));
    if (!this.hop(xa, xb, 0, cao, z0, z1, mau)) return;
    var mat = xf - s * 0.02, fs = s > 0 ? 0.74 : 0.9, dz = (z0 + z1) / 2 - this.cz, gan = dz < 90;
    // Tầng trệt: cửa hàng mở hoặc cửa cuốn
    if (gan) {
      if (r4 < 0.22) {
        this.matBen(mat, 0, 2.45, z0 + 0.25, z1 - 0.25, this.mau([168, 172, 178], fs, dz));
        if (dz < 60) for (var c = 0.3; c < 2.4; c += 0.35) this.matBen(mat - s * 0.01, c, c + 0.05, z0 + 0.25, z1 - 0.25, this.mau([120, 124, 130], fs, dz));
      } else {
        this.matBen(mat, 0, 2.45, z0 + 0.25, z1 - 0.25, this.mau(dem ? [255, 196, 120] : [70, 52, 42], dem ? 1 : fs, dz));
        if (!dem && dz < 70) this.matBen(mat - s * 0.01, 1.7, 2.45, z0 + 0.25, z1 - 0.25, this.mau([255, 230, 170], 0.9, dz)); // đèn trong quán
      }
    }
    // Biển hiệu ngang trên cửa
    var ten = chon(dem ? QUAN_DEM : QUAN, r5), mb = chon(MAU_BIEN, r6);
    var yb0 = dem ? 2.55 : 2.6, yb1 = dem ? 3.85 : 3.45;
    this.matBen(mat - s * 0.04, yb0, yb1, z0 + 0.12, z1 - 0.12, this.mau(rgb(dem ? '#151025' : mb[0]), dem ? 1 : fs * 1.12, dz));
    if (dem) {
      var mn = chon(NEON, r6);
      this.neon(mat - s * 0.06, yb0, z0 + 0.15, z1 - 0.15, mn);
      this.chuMatBen(ten, mat - s * 0.07, (yb0 + yb1) / 2, z0 + 0.3, z1 - 0.3, 0.75, mn, s);
    } else this.chuMatBen(ten, mat - s * 0.06, (yb0 + yb1) / 2, z0 + 0.3, z1 - 0.3, 0.55, mb[1], s);
    // Các tầng trên: cửa chớp, ban công, phơi đồ, điều hoà
    if (gan) {
      for (var f = 1; f < tang; f++) {
        var y = f * 3.1, rb = bam(k, 10 + f);
        var sang = dem && bam(k, 20 + f) < 0.7;
        var mauCua = sang ? [255, 214, 130] : dem ? [40, 40, 70] : [52, 128, 86];
        this.matBen(mat, y + 0.6, y + 2.4, z0 + 0.7, z0 + 1.9, this.mau(mauCua, sang ? 1 : fs, dz));
        this.matBen(mat, y + 0.6, y + 2.4, z1 - 1.9, z1 - 0.7, this.mau(mauCua, sang ? 1 : fs, dz));
        if (!dem && dz < 60) { // nan chớp
          this.matBen(mat - s * 0.01, y + 1.45, y + 1.55, z0 + 0.7, z0 + 1.9, this.mau([30, 90, 60], fs, dz));
          this.matBen(mat - s * 0.01, y + 1.45, y + 1.55, z1 - 1.9, z1 - 0.7, this.mau([30, 90, 60], fs, dz));
        }
        if (rb < 0.65) { // ban công
          var xo = mat - s * 0.75;
          this.hop(Math.min(mat, xo), Math.max(mat, xo), y, y + 0.14, z0 + 0.35, z1 - 0.35, [205, 200, 192]);
          this.matBen(xo, y + 0.14, y + 1.0, z0 + 0.35, z1 - 0.35, this.mauA([40, 40, 45], 1, dz, 0.55));
          this.matBen(xo, y + 0.9, y + 1.0, z0 + 0.35, z1 - 0.35, this.mau([60, 60, 66], 1, dz));
          if (bam(k, 30 + f) < 0.5) this.chauCay(xo + s * 0.2, y + 0.9, z0 + 0.8 + bam(k, 40 + f) * 2.5);
          if (!dem && bam(k, 50 + f) < 0.35) this.phoiDo(xo + s * 0.15, y + 1.9, z0 + 0.8, z1 - 0.8, k + f);
        } else if (bam(k, 60 + f) < 0.4) { // cục nóng điều hoà
          var xm = mat - s * 0.45;
          this.hop(Math.min(mat, xm), Math.max(mat, xm), y + 0.3, y + 0.85, z0 + 2.2, z0 + 3.0, [232, 232, 228]);
        }
      }
    }
    // Mái: bồn nước inox hoặc mái ngói nhỏ
    if (r1 < 0.55) {
      var xt = s * (Math.abs(xf) + 2.5), zt = (z0 + z1) / 2;
      this.hop(xt - 0.55, xt + 0.55, cao + 0.4, cao + 1.5, zt - 0.55, zt + 0.55, [205, 212, 220]);
      this.hop(xt - 0.6, xt + 0.6, cao, cao + 0.4, zt - 0.6, zt + 0.6, [120, 120, 125]);
    } else if (!dem) this.mai(xa, xb, cao, z0, z1, rgb('#9a3b2a'), s);
    // Biển vẫy vuông góc mặt phố (quay về phía người chơi)
    if (bam(k, 7) < 0.55 && dz < 105 && tang > 1) {
      var tb = chon(BIEN_VAY, bam(k, 8)), mv = chon(MAU_BIEN, bam(k, 9));
      var xv0 = mat - s * 0.15, xv1 = mat - s * 1.45, zv = z0 + 0.25, yv = 3.55;
      this.hop(Math.min(xv0, xv1), Math.max(xv0, xv1), yv, yv + 1.05, zv, zv + 0.12, rgb(dem ? '#151025' : mv[0]));
      if (dem) this.den((xv0 + xv1) / 2, yv + 0.52, zv - 0.02, chon(NEON, bam(k, 9)), 0.5);
      this.chuMatTruoc(tb, (xv0 + xv1) / 2, yv + 0.53, zv - 0.03, 0.55, dem ? '#ffffff' : mv[1], 1.15);
    }
  };

  V.chauCay = function (x, y, z) {
    var dz = z - this.cz; if (dz < 1.5) return;
    var p = this.P(x, y, z), s = p[2], g = this.g;
    g.fillStyle = this.mau([190, 90, 50], 1, dz); g.fillRect(p[0] - 0.15 * s, p[1] - 0.25 * s, 0.3 * s, 0.25 * s);
    g.fillStyle = this.mau([60, 150, 70], 1, dz);
    g.beginPath(); g.arc(p[0], p[1] - 0.4 * s, 0.25 * s, 0, 6.2832); g.fill();
  };
  V.phoiDo = function (x, y, za, zb, k) {
    var dz = za - this.cz; if (dz < 1.5 || dz > 70) return;
    var mau = [[255, 90, 90], [90, 160, 255], [255, 220, 80], [255, 255, 255], [120, 220, 140]];
    var a = this.P(x, y, za), b = this.P(x, y, zb), g = this.g;
    g.strokeStyle = this.mau([60, 60, 60], 1, dz); g.lineWidth = 1;
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    for (var i = 0; i < 4; i++) {
      var z = za + 0.3 + i * (zb - za - 0.6) / 3;
      this.matBen(x, y - 0.55, y, z - 0.25, z + 0.25, this.mau(mau[(k + i) % mau.length], 1, z - this.cz));
    }
  };

  /* ---------- Vỉa hè: ghế nhựa, bàn thấp, biển chữ A, xe máy ---------- */
  V.ghe = function (x, z, mau) {
    this.hop(x - 0.17, x + 0.17, 0.3, 0.38, z - 0.17, z + 0.17, mau);
    this.hop(x - 0.15, x + 0.15, 0, 0.3, z - 0.15, z + 0.15, [mau[0] * 0.8, mau[1] * 0.8, mau[2] * 0.8]);
  };
  V.bienA = function (x, z, chu, mau) {
    var dz = z - this.cz; if (dz < 1.5) return;
    this.hop(x - 0.32, x + 0.32, 0.05, 0.95, z, z + 0.08, rgb(mau[0]));
    this.hop(x - 0.34, x - 0.3, 0, 1.0, z - 0.02, z + 0.1, [90, 70, 50]);
    this.hop(x + 0.3, x + 0.34, 0, 1.0, z - 0.02, z + 0.1, [90, 70, 50]);
    this.chuMatTruoc(chu, x, 0.55, z - 0.01, 0.2, mau[1], 0.58);
  };
  // Xe máy dựng dọc vỉa hè, nhìn từ phía sau
  V.xeMay = function (x, z, mau) {
    var dz = z - this.cz; if (dz < 1.5) return;
    var p = this.P(x, 0, z), s = p[2], g = this.g;
    var c = this.mau(mau, 1, dz), den = this.mau([30, 30, 34], 1, dz);
    g.fillStyle = den; g.fillRect(p[0] - 0.07 * s, p[1] - 0.6 * s, 0.14 * s, 0.6 * s);            // bánh sau
    g.fillStyle = c; g.beginPath();
    if (g.roundRect) g.roundRect(p[0] - 0.27 * s, p[1] - 0.95 * s, 0.54 * s, 0.45 * s, 0.12 * s); else g.rect(p[0] - 0.27 * s, p[1] - 0.95 * s, 0.54 * s, 0.45 * s);
    g.fill();
    g.fillStyle = den; g.fillRect(p[0] - 0.2 * s, p[1] - 1.02 * s, 0.4 * s, 0.1 * s);             // yên
    g.fillStyle = this.mau([230, 40, 40], 1, dz); g.fillRect(p[0] - 0.08 * s, p[1] - 0.6 * s, 0.16 * s, 0.07 * s); // đèn hậu
    g.strokeStyle = den; g.lineWidth = Math.max(1, 0.04 * s);
    g.beginPath(); g.moveTo(p[0] - 0.38 * s, p[1] - 1.2 * s); g.lineTo(p[0] + 0.38 * s, p[1] - 1.2 * s); g.stroke(); // ghi đông
    g.beginPath(); g.moveTo(p[0] - 0.3 * s, p[1] - 1.2 * s); g.lineTo(p[0] - 0.36 * s, p[1] - 1.42 * s); g.moveTo(p[0] + 0.3 * s, p[1] - 1.2 * s); g.lineTo(p[0] + 0.36 * s, p[1] - 1.42 * s); g.stroke(); // gương
  };
  V.viaHe = function (k, s, z0, z1, ten) {
    var r = bam(k, 70), x = s * 5.3;
    var quanAn = /BIA|TRÀ|PHỞ|CAFE|BÚN|CƠM|CHÈ|XÔI|MIẾN|BÁNH|NƯỚC|CHÁO|KEM/.test(ten);
    if (quanAn && r < 0.75) {
      var mauGhe = bam(k, 71) < 0.5 ? [220, 40, 40] : [40, 110, 210];
      this.hop(x - 0.3, x + 0.3, 0, 0.45, z0 + 1.6, z0 + 2.4, [120, 85, 55]); // bàn thấp
      this.ghe(x, z0 + 1.1, mauGhe); this.ghe(x, z0 + 2.9, mauGhe); this.ghe(x + s * 0.4, z0 + 2.0, mauGhe);
      if (bam(k, 72) < 0.6) this.bienA(s * 5.05, z0 + 3.6, chon(BIEN_A, bam(k, 73)), chon(MAU_BIEN, bam(k, 74)));
    } else if (r < 0.9) {
      this.xeMay(x, z0 + 1.5, chon([[220, 40, 40], [30, 30, 30], [240, 240, 240], [40, 90, 200], [230, 180, 40]], bam(k, 75)));
      if (bam(k, 76) < 0.5) this.xeMay(x + s * 0.1, z0 + 3.2, chon([[30, 30, 30], [180, 30, 60], [90, 90, 100]], bam(k, 77)));
    }
  };

  /* ---------- Cột điện bê tông + dây điện chằng chịt ----------
     Cột ở z, dây nối sang cột tiếp theo ở z + buoc; có khi vắt ngang đường ray */
  V.cotDien = function (x, z, buoc, i, coDen, go) {
    var dz = z - this.cz; if (dz < -buoc || dz > CB.TAM_NHIN) return;
    var s = Math.sign(x), H = go ? 7 : 8.6, g = this.g;
    var ya = H - 0.9;
    // Dây sang cột kế tiếp: 3 dây trên xà, 4–6 dây thấp chùng (vẽ cả khi cột đã ra sau máy quay)
    var day = [[x - 0.7, ya + 0.15, 0.6], [x + 0.7, ya + 0.15, 0.7], [x, ya + 0.15, 0.5]];
    var nThap = go ? 1 : dz > 80 ? 1 : 4 + Math.floor(bam(i, 34) * 3);
    for (var d = 0; d < nThap; d++) day.push([x + (d - 2) * 0.06, 5.7 - d * 0.12, 0.9 + bam(i * 7 + d, 35) * 1.1]);
    var sGiua = this.F / Math.max(3, dz + buoc / 2);
    g.lineWidth = Math.max(1, Math.min(2.2, 0.03 * sGiua));
    g.strokeStyle = this.mau([25, 25, 28], 1, Math.max(1, dz + buoc / 2));
    for (var j = 0; j < day.length; j++) this.soiDay(day[j][0], day[j][1], z, day[j][0], day[j][1], z + buoc, day[j][2]);
    if (dz < 0.6) return;
    var mauCot = go ? [120, 85, 55] : [175, 172, 165];
    this.hop(x - 0.15, x + 0.15, 0, H, z - 0.15, z + 0.15, mauCot);
    this.hop(x - 0.8, x + 0.8, ya, ya + 0.14, z - 0.07, z + 0.07, [110, 110, 112]); // xà ngang
    if (!go && bam(i, 33) < 0.35) this.hop(x + s * 0.2, x + s * 0.75, 4.8, 6.0, z - 0.25, z + 0.25, [120, 130, 125]); // biến áp
    if (coDen) { // cần đèn đường vươn ra phía đường ray
      this.hop(Math.min(x, x - s * 1.4), Math.max(x, x - s * 1.4), 6.3, 6.4, z - 0.05, z + 0.05, [90, 90, 95]);
      this.den(x - s * 1.4, 6.2, z, '#fff1b0', 0.16);
    }
    // Cuộn dây quấn quanh cột
    var pc = this.P(x, 5.6, z), sc = pc[2];
    if (!go && dz < 80) {
      g.strokeStyle = this.mau([25, 25, 28], 1, dz); g.lineWidth = Math.max(1, Math.min(3, 0.05 * sc));
      for (var c = 0; c < 3; c++) { g.beginPath(); g.ellipse(pc[0] + (c - 1) * 0.08 * sc, pc[1] + c * 0.05 * sc, 0.35 * sc, 0.16 * sc, 0, 0, 6.2832); g.stroke(); }
    }
    // Dây vắt ngang đường ray
    if (s < 0 && bam(i, 36) < 0.4) {
      g.lineWidth = Math.max(1, Math.min(2.5, 0.03 * sc));
      this.soiDay(x + 0.7, ya + 0.15, z, -x - 0.7, ya + 0.15, z, 1.1);
      this.soiDay(x, 5.6, z, -x, 5.6, z + 0.3, 1.4);
    }
  };
  // Một sợi dây chùng (đường cong võng xuống giữa)
  V.soiDay = function (x0, y0, z0, x1, y1, z1, vong) {
    var zn = this.cz + 0.8; if (z1 < zn) return;
    var g = this.g, n = 7; g.beginPath(); var dau = true;
    for (var k = 0; k <= n; k++) {
      var t = k / n, z = z0 + (z1 - z0) * t;
      if (z < zn) continue;
      var p = this.P(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t - vong * 4 * t * (1 - t), z);
      if (dau) { g.moveTo(p[0], p[1]); dau = false; } else g.lineTo(p[0], p[1]);
    }
    g.stroke();
  };

  /* =================================================================
     MỖI Ô 10 M MỘT BÊN ĐƯỜNG
     ================================================================= */
  V.veO = function (o) {
    var v = this.v, i = o.i, s = o.s, z = o.z, r1 = bam(i, s + 2), r2 = bam(i, s + 7), r3 = bam(i, s + 13);
    var canh = v.canh, dz = z - this.cz;
    var nha = v.nha, mauNha = rgb(nha[Math.floor(r2 * nha.length)]);
    function X(a, b) { return s > 0 ? [a, b] : [-b, -a]; }
    var cotO = i % 2 === 0; // cột điện mỗi 20 m

    if (canh === 'pho' || canh === 'dem') {
      var dem = canh === 'dem';
      for (var h = 1; h >= 0; h--) {   // nhà xa vẽ trước, nhà gần vẽ sau
        var k = i * 2 + h + (s > 0 ? 7919 : 0), za = z + h * 5 + 0.02, zb = za + 4.96;
        if (!dem && bam(k, 90) < 0.08) { // ngõ nhỏ có cổng
          var xg = s * 6.1;
          this.hop(Math.min(xg, xg + s * 0.4), Math.max(xg, xg + s * 0.4), 0, 2.4, za, zb, rgb('#d9c3a0'));
          this.matBen(xg - s * 0.02, 0, 2.1, za + 1.4, zb - 1.4, this.mau([90, 60, 40], s > 0 ? 0.74 : 0.9, dz + 3));
          this.chuMatBen('NGÕ ' + (3 + Math.floor(bam(k, 91) * 90)), xg - s * 0.04, 2.25, za + 1.2, zb - 1.2, 0.22, '#ffffff', s);
          this.cay(s * 9, za + 2.5, [60, 150, 60]);
          continue;
        }
        this.nhaOng(k, s, za, zb, dem);
        if (dz < 62) this.viaHe(k, s, za, zb, chon(dem ? QUAN_DEM : QUAN, bam(k, 5)));
      }
      if (!dem && !cotO && r2 < 0.3) this.cay(s * 5.15, z + 5, [70, 150, 70]);
      if (cotO) this.cotDien(s * 4.95, z + 1, 20, i * 3 + (s > 0 ? 1 : 0), true, false);
      if (dem && !cotO) this.denLong(s * 5.2, z + 2, i);
    } else if (canh === 'song') {
      if (r1 < 0.7) {
        var xs = X(8 + r3 * 4, 14 + r3 * 4);
        this.hop(xs[0], xs[1], 0, 0.6, z + 1, z + 8, [93, 58, 30]);
        this.hop(xs[0] + 0.3, xs[1] - 0.3, 0.6, 3.4, z + 1.3, z + 7.7, mauNha);
        this.cuaSo(s, s > 0 ? xs[0] + 0.3 : xs[1] - 0.3, z + 1.3, z + 7.7, 3.4, false, i);
        this.mai(xs[0], xs[1], 3.4, z + 1, z + 8, rgb(v.mai), s);
        var mbS = chon(MAU_BIEN, r2), xsf = (s > 0 ? xs[0] + 0.3 : xs[1] - 0.3) - s * 0.05;
        this.matBen(xsf, 2.4, 3.2, z + 1.6, z + 7.4, this.mau(rgb(mbS[0]), s > 0 ? 0.85 : 1, dz));
        this.chuMatBen(chon(QUAN_SONG, r3), xsf - s * 0.02, 2.8, z + 1.8, z + 7.2, 0.5, mbS[1], s);
      }
      if (r2 < 0.7) this.thuyen(s * (5.8 + r3 * 1.5), z + 3 + Math.sin(this.t * 0.5 + i) * 0.5, i);
      if (r3 < 0.5) this.dua(s * (7 + r1 * 6), z + 6);
    } else if (canh === 'ga') {
      // Mái ga: cột và tấm mái, biển treo dưới mái
      var xa = X(5.2, 10);
      this.hop(s > 0 ? 5.4 : -5.6, s > 0 ? 5.6 : -5.4, 0.9, 5.2, z + 4.9, z + 5.1, [120, 125, 135]);
      this.hop(xa[0] - s * 0.4, xa[1], 5.2, 5.5, z, z + 10, [196, 70, 58]);
      if (i % 3 === 0) {
        var xb0 = s * 5.3, xb1 = s * 7.7;
        this.hop(Math.min(xb0, xb1), Math.max(xb0, xb1), 4.1, 4.8, z + 5.2, z + 5.3, rgb('#1d4fa3'));
        this.chuMatTruoc(chon(BIEN_GA, bam(i, s + 40)), s * 6.5, 4.45, z + 5.18, 0.4, '#ffffff', 2.2);
      }
      var xk = X(11, 18), caoK = 7 + r2 * 6;
      this.hop(xk[0], xk[1], 0, caoK, z + 0.5, z + 9.5, mauNha);
      this.cuaSo(s, s > 0 ? xk[0] : xk[1], z + 0.5, z + 9.5, caoK, false, i);
      if (i % 3 === 1) { // ki-ốt bán nước trên sân ga
        var xq = X(7.4, 8.6);
        this.hop(xq[0], xq[1], 0.9, 2.9, z + 2, z + 4, [240, 240, 235]);
        this.bienA(s * 6.6, z + 1.6, chon(BIEN_A, r3), chon(MAU_BIEN, r1));
      } else if (i % 3 === 2) {
        var xgh = X(6.5, 7.3);
        this.hop(xgh[0], xgh[1], 0.9, 1.4, z + 2, z + 4, [60, 110, 170]);
      }
      if (cotO) this.cotDien(s * 10.6, z + 3, 20, i * 3 + (s > 0 ? 1 : 0), false, false);
    } else if (canh === 'cong') {
      // Hàng rào tôn xanh có khẩu hiệu
      var xr = s * 6.0;
      this.hop(Math.min(xr, xr + s * 0.1), Math.max(xr, xr + s * 0.1), 0, 2.4, z + 0.02, z + 9.98, [40, 110, 190]);
      this.matBen(xr - s * 0.01, 2.2, 2.4, z + 0.02, z + 9.98, this.mau([255, 255, 255], s > 0 ? 0.8 : 1, dz));
      if (i % 2 === 0) this.chuMatBen(chon(BIEN_CONG, bam(i, s + 3)), xr - s * 0.02, 1.2, z + 0.3, z + 19.7, 0.75, '#ffffff', s);
      if (r1 < 0.45) {
        var xc = X(7.5, 14), caoc = 8 + r2 * 10;
        this.hop(xc[0], xc[1], 0, caoc * 0.6, z + 1, z + 9, [200, 195, 185]);
        this.gianGiao(s > 0 ? xc[0] - 0.3 : xc[1] + 0.3, z + 1, z + 9, caoc);
      } else if (r1 < 0.62) {
        var xx = s * (11 + r3 * 4);
        this.hop(xx - 0.4, xx + 0.4, 0, 22, z + 4.6, z + 5.4, [242, 178, 51]);
        this.hop(xx - (s > 0 ? 12 : 4), xx + (s > 0 ? 4 : 12), 21, 22, z + 4.6, z + 5.4, [242, 178, 51]);
        var dau = this.P(xx - s * 9, 21, z + 5), cuoi = this.P(xx - s * 9, 14 + Math.sin(this.t + i), z + 5);
        this.g.strokeStyle = this.mau([40, 40, 40], 1, dz); this.g.lineWidth = 1;
        this.g.beginPath(); this.g.moveTo(dau[0], dau[1]); this.g.lineTo(cuoi[0], cuoi[1]); this.g.stroke();
        this.hop(xx - s * 9 - 0.6, xx - s * 9 + 0.6, 13 + Math.sin(this.t + i), 14 + Math.sin(this.t + i), z + 4.4, z + 5.6, [120, 90, 60]);
      }
      if (i % 2 === 1) this.coc(s * 4.75, z + 2);
      if (cotO) this.cotDien(s * 5.2, z + 5, 20, i * 3 + (s > 0 ? 1 : 0), false, false);
    } else if (canh === 'ruong') {
      if (r1 < 0.3) {
        var xh = X(9 + r3 * 8, 13 + r3 * 8);
        this.hop(xh[0], xh[1], 0, 1.2, z + 2, z + 6, [93, 58, 30]);
        this.hop(xh[0] + 0.2, xh[1] - 0.2, 1.2, 3.2, z + 2.2, z + 5.8, mauNha);
        this.mai(xh[0] - 0.4, xh[1] + 0.4, 3.2, z + 1.6, z + 6.4, rgb(v.mai), s);
        if (r2 < 0.6) {
          var xhf = (s > 0 ? xh[0] + 0.2 : xh[1] - 0.2) - s * 0.04;
          this.matBen(xhf, 2.2, 2.9, z + 2.5, z + 5.5, this.mau([120, 80, 40], s > 0 ? 0.85 : 1, dz));
          this.chuMatBen(chon(BIEN_RUONG, r3), xhf - s * 0.02, 2.55, z + 2.6, z + 5.4, 0.4, '#ffe9b0', s);
        }
      } else if (r1 < 0.75) this.cay(s * (6 + r2 * 10), z + 5, [50, 130, 60]);
      if (r3 < 0.35) this.dongRom(s * (5.6 + r2 * 2), z + 2);
      if (i % 3 === 0) this.cotDien(s * 5.6, z + 4, 30, i * 3 + (s > 0 ? 1 : 0), false, true);
    }
  };

  // Hàng nhà/cây phía sau để khoảng giữa các toà nhà không bị trống
  V.veHangSau = function (o) {
    var v = this.v, canh = v.canh, i = o.i, s = o.s, z = o.z + 5, r1 = bam(i, s + 21), r2 = bam(i, s + 23);
    if (z - this.cz > CB.TAM_NHIN - 5) return;
    if (canh === 'song') { if (r1 < 0.75) this.dua(s * (12 + r2 * 9), z); return; }
    if (canh === 'ruong') { if (r1 < 0.65) this.cay(s * (13 + r2 * 14), z, [50, 120, 55]); return; }
    var x0 = s > 0 ? 16 : -26, x1 = s > 0 ? 26 : -16;
    var cao = canh === 'dem' ? 18 + r1 * 22 : canh === 'ga' ? 13 + r1 * 9 : canh === 'cong' ? 14 + r1 * 16 : 12 + r1 * 9;
    var c = rgb(v.nha[Math.floor(r2 * v.nha.length)]);
    c = [c[0] * 0.9, c[1] * 0.9, c[2] * 0.95];
    this.hop(x0, x1, 0, cao, z, z + 9.9, c);
    var xi = s > 0 ? x0 : x1;
    if (canh === 'dem') this.cuaSo(s, xi, z, z + 9.9, cao, true, i + 500);
    else if (canh === 'pho') { this.cuaSo(s, xi, z, z + 9.9, cao, false, i + 500); this.mai(x0, x1, cao, z, z + 9.9, rgb(v.mai), s); }
    else if (canh === 'cong' && r2 < 0.5) this.gianGiao(xi - s * 0.3, z, z + 9.9, cao);
    else this.cuaSo(s, xi, z, z + 9.9, cao, false, i + 500);
    // Biển quảng cáo lớn trên nóc nhà phía sau
    if ((canh === 'pho' || canh === 'dem') && r1 > 0.72) {
      var mb = chon(MAU_BIEN, r2), xq = xi - s * 0.1;
      this.matBen(xq, cao + 0.5, cao + 2.6, z + 1, z + 8.9, this.mau(rgb(canh === 'dem' ? '#151025' : mb[0]), 1, z - this.cz));
      var ten = chon(canh === 'dem' ? QUAN_DEM : QUAN, r1 * 7 % 1);
      if (canh === 'dem') this.neon(xq - s * 0.02, cao + 0.5, z + 1, z + 8.9, chon(NEON, r2));
      this.chuMatBen(ten, xq - s * 0.05, cao + 1.55, z + 1.3, z + 8.6, 1.3, canh === 'dem' ? chon(NEON, r2) : mb[1], s);
    }
  };
})();
