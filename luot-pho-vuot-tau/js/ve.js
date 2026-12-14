/* =====================================================================
   VẼ CẢNH 3D PHỐI CẢNH BẰNG CANVAS 2D
   - Chiếu điểm 3D (x, y, z) lên màn hình, khối hộp có 3 mặt sáng/tối khác nhau
   - Sương mù xa, bầu trời, nhà cửa hai bên theo từng vùng, tàu, rào, xu, hiệu ứng hạt
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

(function () {
  var CB = LP.CB;
  var PI2 = Math.PI * 2;

  function hexRgb(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  var bangMau = {};
  function rgbOf(h) { return bangMau[h] || (bangMau[h] = hexRgb(h)); }
  // Ảnh quầng sáng vẽ sẵn (vẽ lại bằng drawImage cho nhanh, tránh tạo gradient mỗi khung hình)
  var khoSang = {};
  function anhSang(mau) {
    if (khoSang[mau]) return khoSang[mau];
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, mau + 'cc'); gr.addColorStop(0.35, mau + '55'); gr.addColorStop(1, mau + '00');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (khoSang[mau] = c);
  }
  function quangSang(g, x, y, r, mau, a) {
    if (r < 1) return;
    var op = g.globalCompositeOperation, al = g.globalAlpha;
    g.globalCompositeOperation = 'lighter'; g.globalAlpha = a == null ? 1 : a;
    g.drawImage(anhSang(mau), x - r, y - r, r * 2, r * 2);
    g.globalCompositeOperation = op; g.globalAlpha = al;
  }
  LP.quangSang = quangSang;
  LP.rgbOf = function (h) { return rgbOf(h); };
  function bam(i, k) { var x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); }
  LP.bam = bam;

  function Ve(cv) {
    this.cv = cv; this.g = cv.getContext('2d');
    this.hat = []; this.rung = 0; this.chop = 0; this.mauChop = '255,255,255';
    this.t = 0; this.camX = 0; this.camY = 5; this.cz = -7.5;
    this.vungI = -1;
    this.coKich();
  }
  LP.Ve = Ve;
  var V = Ve.prototype;

  /* ---------- Kích thước màn hình và ống kính ---------- */
  V.coKich = function () {
    var W = globalThis.innerWidth || 800, H = globalThis.innerHeight || 600;
    // Giới hạn số điểm ảnh để máy yếu vẫn mượt
    var dpr = Math.min(2, globalThis.devicePixelRatio || 1, Math.sqrt(2000000 / (W * H)));
    dpr = Math.max(1, dpr);
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    this.cv.style.width = W + 'px'; this.cv.style.height = H + 'px';
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.W = W; this.H = H; this.dpr = dpr;
    this.F = Math.min(0.78 * H, 0.98 * W);   // tiêu cự
    this.D = 7.2;                              // máy quay đứng sau nhân vật bao nhiêu mét
    this.hy0 = 0.37 * H;                       // đường chân trời
    this.camY0 = 0.43 * H * this.D / this.F;   // độ cao máy quay để nhân vật đứng ở ~80% màn hình
    this.cx = W / 2;
    this.troiCache = null; this.vien = null; this.vungI = -1;
  };

  /* ---------- Màu theo vùng ---------- */
  V.datVung = function (i) {
    if (this.vungI === i) return;
    this.vungI = i;
    var v = LP.VUNG[i]; this.v = v;
    this.suong = rgbOf(v.suong); this.dat = rgbOf(v.dat); this.nen = rgbOf(v.nen);
    this.tavet = rgbOf(v.tavet); this.ray = rgbOf(v.ray);
    this.troiCache = null; this.vien = null;
    // Núi/nhà xa ở chân trời (vẽ sẵn danh sách điểm)
    this.xa = [];
    for (var k = 0; k < 3; k++) {
      var ds = [], n = 26;
      for (var j = 0; j <= n; j++) {
        var h = v.canh === 'ruong' ? 0.35 + 0.55 * bam(j, k + 9) : v.canh === 'dem' || v.canh === 'ga' ? (bam(j, k) < 0.5 ? 0.2 : 0.5) + 0.4 * bam(j, k + 3) : 0.15 + 0.35 * bam(j, k + 5);
        ds.push(h);
      }
      this.xa.push(ds);
    }
  };

  // Màu có tô sáng f và hoà sương theo khoảng cách dz
  V.mau = function (c, f, dz) {
    var t = dz <= 26 ? 0 : (dz - 26) / (CB.TAM_NHIN - 26);
    if (t > 1) t = 1;
    t = t * t * (3 - 2 * t) * 0.97;
    var s = this.suong;
    var r = c[0] * f, g = c[1] * f, b = c[2] * f;
    if (r > 255) r = 255; if (g > 255) g = 255; if (b > 255) b = 255;
    return 'rgb(' + ((r + (s[0] - r) * t) | 0) + ',' + ((g + (s[1] - g) * t) | 0) + ',' + ((b + (s[2] - b) * t) | 0) + ')';
  };
  V.mauA = function (c, f, dz, a) {
    var m = this.mau(c, f, dz); return 'rgba' + m.slice(3, -1) + ',' + a + ')';
  };

  // Chiếu điểm 3D lên màn hình: [x, y, tỉ lệ]
  V.P = function (x, y, z) {
    var dz = z - this.cz; if (dz < 0.25) dz = 0.25;
    var s = this.F / dz;
    return [this.cx + (x - this.camX) * s, this.hy - (y - this.camY) * s, s];
  };
  V.da = function (p, mau) {
    var g = this.g; g.beginPath(); g.moveTo(p[0][0], p[0][1]);
    for (var i = 1; i < p.length; i++) g.lineTo(p[i][0], p[i][1]);
    g.closePath(); g.fillStyle = mau; g.fill();
  };
  // Tứ giác nằm trên mặt phẳng z = hằng (mặt trước)
  V.matTruoc = function (x0, x1, y0, y1, z, mau) {
    if (z < this.cz + 0.8) return;
    var a = this.P(x0, y0, z), b = this.P(x1, y1, z);
    this.g.fillStyle = mau; this.g.fillRect(a[0], b[1], b[0] - a[0], a[1] - b[1]);
  };
  // Tứ giác trên mặt phẳng x = hằng (mặt bên)
  V.matBen = function (x, y0, y1, z0, z1, mau) {
    var zn = this.cz + 0.8; if (z1 <= zn) return; if (z0 < zn) z0 = zn;
    this.da([this.P(x, y0, z0), this.P(x, y1, z0), this.P(x, y1, z1), this.P(x, y0, z1)], mau);
  };
  // Tứ giác nằm ngang (mặt đất, nóc)
  V.matNgang = function (x0, x1, y, z0, z1, mau) {
    var zn = this.cz + 0.8; if (z1 <= zn) return; if (z0 < zn) z0 = zn;
    this.da([this.P(x0, y, z0), this.P(x1, y, z0), this.P(x1, y, z1), this.P(x0, y, z1)], mau);
  };

  // Khối hộp có ánh sáng: mặt trước 1.0, nóc 1.15, hông trái 0.74, hông phải 0.9
  V.hop = function (x0, x1, y0, y1, z0, z1, c, boMatTruoc) {
    var zn = this.cz + 0.8; if (z1 <= zn) return false; if (z0 < zn) z0 = zn;
    var dzN = z0 - this.cz, dzM = (z0 + z1) / 2 - this.cz;
    var a = this.P(x0, y0, z0), b = this.P(x1, y0, z0), c2 = this.P(x1, y1, z0), d = this.P(x0, y1, z0);
    var e = this.P(x0, y0, z1), f = this.P(x1, y0, z1), gg = this.P(x1, y1, z1), h = this.P(x0, y1, z1);
    if (this.camX < x0) this.da([a, d, h, e], this.mau(c, 0.74, dzM));
    if (this.camX > x1) this.da([b, c2, gg, f], this.mau(c, 0.9, dzM));
    if (this.camY > y1) this.da([d, c2, gg, h], this.mau(c, 1.15, dzM));
    if (!boMatTruoc) { this.g.fillStyle = this.mau(c, 1.0, dzN); this.g.fillRect(a[0], c2[1], b[0] - a[0], a[1] - c2[1]); }
    return true;
  };

  // Dải màu theo chiều sâu cho mặt phẳng ngang ở độ cao y
  V.dai = function (c, f, y) {
    var yN = this.P(0, y, this.cz + 0.8)[1], yF = this.P(0, y, this.cz + CB.TAM_NHIN)[1];
    if (Math.abs(yN - yF) < 1) return this.mau(c, f, 50);
    var gr = this.g.createLinearGradient(0, yN, 0, yF);
    var ds = [0.8, 26, 45, 70, 100, 135, CB.TAM_NHIN];
    for (var i = 0; i < ds.length; i++) {
      var yy = this.P(0, y, this.cz + ds[i])[1];
      var o = (yy - yN) / (yF - yN);
      gr.addColorStop(Math.max(0, Math.min(1, o)), this.mau(c, f, ds[i]));
    }
    return gr;
  };

  /* =================================================================
     VẼ MỘT KHUNG HÌNH
     ================================================================= */
  V.ve = function (L, dt) {
    var g = this.g, p = L.p, W = this.W, H = this.H;
    this.t += dt;
    this.datVung(L.cfg.vung || 0);
    // Máy quay bám theo nhân vật
    var kx = p.x * 0.7;
    this.camX += (kx - this.camX) * Math.min(1, dt * 6);
    var ky = this.camY0 + p.y * 0.72;
    this.camY += (ky - this.camY) * Math.min(1, dt * 5);
    this.cz = p.z - this.D;
    this.hy = this.hy0;
    this.L = L;

    g.save();
    this.rx = this.ry = 0;
    if (this.rung > 0) {
      this.rung = Math.max(0, this.rung - dt * 2.5);
      var r = this.rung * 14;
      this.rx = (Math.random() - 0.5) * r; this.ry = (Math.random() - 0.5) * r;
      g.translate(this.rx, this.ry);
    }
    this.veTroi();
    this.veDat();
    this.veCanhVaVat(L);
    this.veHat(dt);
    g.restore();
    this.veHieuUng(L, dt);
  };

  /* ---------- Bầu trời ---------- */
  V.veTroi = function () {
    var g = this.g, W = this.W, hy = this.hy, v = this.v;
    if (!this.troiCache) {
      var gr = g.createLinearGradient(0, 0, 0, hy + 2);
      gr.addColorStop(0, v.troi[0]); gr.addColorStop(1, v.troi[1]);
      this.troiCache = gr;
    }
    g.fillStyle = this.troiCache; g.fillRect(-20, -20, W + 40, hy + 22);
    // Sao đêm
    if (v.dem) {
      for (var i = 0; i < 70; i++) {
        var sx = bam(i, 1) * W, sy = bam(i, 2) * hy * 0.85, nh = 0.5 + 0.5 * Math.sin(this.t * 2 + i);
        g.fillStyle = 'rgba(255,255,255,' + (0.3 + nh * 0.6) + ')'; g.fillRect(sx, sy, 1.6, 1.6);
      }
    }
    // Mặt trời/trăng có quầng sáng
    var mx = W * v.mat.x - this.camX * 3, my = hy * (0.3 + v.mat.y), mr = Math.min(W, this.H) * 0.06;
    quangSang(g, mx, my, mr * 4, '#fffbe0', v.dem ? 0.5 : 0.9);
    g.beginPath(); g.arc(mx, my, mr, 0, PI2); g.fillStyle = v.mat.mau; g.fill();
    if (v.dem) { g.beginPath(); g.arc(mx + mr * 0.35, my - mr * 0.2, mr * 0.85, 0, PI2); g.fillStyle = v.troi[0]; g.fill(); }
    // Mây trôi
    if (!v.dem) {
      for (var c = 0; c < 6; c++) {
        var cw = W * (0.12 + bam(c, 7) * 0.12);
        var x = ((bam(c, 4) * (W + cw * 2) + this.t * (6 + c * 2)) % (W + cw * 2)) - cw - this.camX * 2;
        var y = hy * (0.12 + bam(c, 5) * 0.55);
        g.fillStyle = 'rgba(255,255,255,' + (0.55 + bam(c, 6) * 0.3) + ')';
        for (var k = 0; k < 4; k++) { g.beginPath(); g.ellipse(x + k * cw * 0.25, y - Math.sin(k * 1.3) * cw * 0.06, cw * 0.2, cw * 0.11, 0, 0, PI2); g.fill(); }
      }
    }
    // Núi / phố xa ở chân trời (3 lớp, lớp xa nhạt hơn)
    for (var l = 0; l < 3; l++) {
      var ds = this.xa[l], cao = this.H * (0.16 - l * 0.035), lech = -this.camX * (4 + l * 3);
      var c1 = this.suong, c2 = rgbOf(v.canh === 'dem' ? '#0d0820' : v.canh === 'ruong' ? '#4c7a5a' : v.canh === 'song' ? '#5d8f7a' : v.canh === 'cong' ? '#b98a5a' : '#7d8ea6');
      var f = 0.35 + l * 0.22;
      var mm = [c1[0] + (c2[0] - c1[0]) * f, c1[1] + (c2[1] - c1[1]) * f, c1[2] + (c2[2] - c1[2]) * f];
      g.beginPath(); g.moveTo(-50, hy + 2);
      var buoc = (W + 100) / (ds.length - 1);
      var vuong = v.canh === 'dem' || v.canh === 'ga' || v.canh === 'pho';
      for (var j = 0; j < ds.length; j++) {
        var xx = -50 + j * buoc + lech % buoc, yy = hy - ds[j] * cao;
        if (vuong) { g.lineTo(xx, yy); g.lineTo(xx + buoc, yy); } else g.lineTo(xx, yy);
      }
      g.lineTo(W + 50, hy + 2); g.closePath();
      g.fillStyle = 'rgb(' + (mm[0] | 0) + ',' + (mm[1] | 0) + ',' + (mm[2] | 0) + ')'; g.fill();
      if (v.dem && l === 2) { // cửa sổ sáng của phố xa
        for (var w = 0; w < 50; w++) {
          var wx = bam(w, 11) * W, wy = hy - bam(w, 12) * cao * 0.7;
          g.fillStyle = 'rgba(255,214,120,' + (0.3 + 0.4 * bam(w, 13)) + ')'; g.fillRect(wx, wy, 2, 2);
        }
      }
    }
  };

  /* ---------- Mặt đất và đường ray ---------- */
  V.veDat = function () {
    var g = this.g, W = this.W, H = this.H, hy = this.hy, v = this.v;
    var zn = this.cz + 0.8, zf = this.cz + CB.TAM_NHIN;
    // Mặt đất hai bên
    g.fillStyle = this.dai(this.dat, 1, 0);
    g.fillRect(-20, hy, W + 40, H - hy + 20);
    this.veDatBen();
    // Nền đường ray (rộng 3 làn)
    var nenX = v.canh === 'song' ? 4.2 : 4.5;
    this.da([this.P(-nenX, 0, zn), this.P(nenX, 0, zn), this.P(nenX, 0, zf), this.P(-nenX, 0, zf)], this.dai(this.nen, 1, 0));
    // Tà vẹt
    var buoc = 1.5, z0 = Math.ceil(zn / buoc) * buoc, zMax = this.cz + 115;
    for (var l = 0; l < 3; l++) {
      var lx = LP.lanX(l);
      for (var z = z0; z < zMax; z += buoc) {
        var dz = z - this.cz;
        this.matNgang(lx - 1.0, lx + 1.0, 0.02, z, z + 0.38, this.mau(this.tavet, 1, dz));
      }
    }
    // Thanh ray
    var mauRay = this.dai(this.ray, 1.1, 0.12), mauBong = this.dai(this.ray, 0.55, 0.06);
    for (var k = 0; k < 3; k++) {
      var cxl = LP.lanX(k);
      [-0.72, 0.72].forEach(function (o) {
        var x = cxl + o;
        this.da([this.P(x - 0.07, 0.02, zn), this.P(x + 0.07, 0.02, zn), this.P(x + 0.07, 0.02, zf), this.P(x - 0.07, 0.02, zf)], mauBong);
        this.da([this.P(x - 0.05, 0.13, zn), this.P(x + 0.05, 0.13, zn), this.P(x + 0.05, 0.13, zf), this.P(x - 0.05, 0.13, zf)], mauRay);
      }, this);
    }
    // Bóng cảnh báo chỗ trùm sắp ném đồ xuống
    var L = this.L;
    for (var i = 0; i < L.nem.length; i++) {
      var n = L.nem[i], pr = this.P(n.x, 0.05, n.zDat), pr2 = this.P(n.x + 1.2, 0.05, n.zDat);
      var rr = pr2[0] - pr[0], nh = 0.5 + 0.5 * Math.sin(this.t * 18);
      g.beginPath(); g.ellipse(pr[0], pr[1], rr, rr * 0.3, 0, 0, PI2);
      g.fillStyle = 'rgba(255,40,40,' + (0.25 + 0.3 * nh) + ')'; g.fill();
      g.lineWidth = Math.max(1, rr * 0.08); g.strokeStyle = 'rgba(255,230,0,.9)'; g.stroke();
    }
  };

  // Chi tiết mặt đất hai bên theo vùng
  V.veDatBen = function () {
    var v = this.v, zn = this.cz + 0.8, zf = this.cz + CB.TAM_NHIN;
    var buoc = 6, z0 = Math.floor(zn / buoc) * buoc;
    if (v.canh === 'song') {
      // Sóng nước lấp lánh
      for (var z = z0; z < zf; z += 3) {
        var dz = z - this.cz; if (dz < 1) continue;
        for (var s = -1; s <= 1; s += 2) {
          var x = s * (6 + bam(Math.floor(z), s + 5) * 20) + Math.sin(this.t + z) * 0.5;
          this.matNgang(x - 0.8, x + 0.8, 0.01, z, z + 0.15, this.mauA([255, 255, 255], 1, dz, 0.45));
        }
      }
      // Cọc cầu gỗ
      for (var zc = Math.ceil(zn / 4) * 4; zc < this.cz + 90; zc += 4) {
        this.hop(-4.5, -4.2, -0.6, 0.25, zc, zc + 0.3, rgbOf('#5d3a1e'));
        this.hop(4.2, 4.5, -0.6, 0.25, zc, zc + 0.3, rgbOf('#5d3a1e'));
      }
    } else if (v.canh === 'ruong') {
      // Ruộng bậc thang: các dải xanh đậm nhạt
      for (var zr = z0; zr < zf; zr += buoc) {
        var dzr = zr - this.cz; if (dzr < 0) continue;
        var i = Math.floor(zr / buoc);
        for (var s2 = -1; s2 <= 1; s2 += 2) {
          var c = (i + (s2 > 0 ? 1 : 0)) % 2 ? [124, 191, 74] : [168, 214, 92];
          this.da([this.P(s2 * 4.8, 0, zr), this.P(s2 * 60, 0, zr), this.P(s2 * 60, 0, zr + buoc), this.P(s2 * 4.8, 0, zr + buoc)], this.mau(c, 1, dzr + 3));
          this.matNgang(s2 > 0 ? 4.8 : -60, s2 > 0 ? 60 : -4.8, 0.01, zr, zr + 0.35, this.mau([90, 140, 50], 1, dzr));
        }
      }
    } else if (v.canh === 'ga') {
      // Sân ga hai bên có vạch vàng
      for (var s3 = -1; s3 <= 1; s3 += 2) {
        var xa = s3 * 4.6, xb = s3 * 10;
        var x0 = Math.min(xa, xb), x1 = Math.max(xa, xb);
        this.hop(x0, x1, 0, 0.9, zn, zf, rgbOf('#b8b2a6'), true);
        var vx = s3 * 4.75;
        this.matNgang(Math.min(vx, vx + s3 * 0.3), Math.max(vx, vx + s3 * 0.3), 0.91, zn, zf, this.dai(rgbOf('#ffd23f'), 1, 0.9));
      }
    } else {
      // Bờ đá thấp hai bên đường ray
      var mauBo = v.canh === 'dem' ? rgbOf('#4a4560') : v.canh === 'cong' ? rgbOf('#b0a090') : rgbOf('#bdb3a3');
      this.hop(-4.9, -4.5, 0, 0.35, zn, zf, mauBo, true);
      this.hop(4.5, 4.9, 0, 0.35, zn, zf, mauBo, true);
      if (v.canh === 'dem') { // vệt đèn neon phản chiếu
        for (var zd = z0; zd < this.cz + 120; zd += buoc) {
          var dzd = zd - this.cz; if (dzd < 1) continue;
          var col = bam(Math.floor(zd / buoc), 3) < 0.5 ? [255, 60, 180] : [60, 220, 255];
          this.matNgang(-12, -5, 0.01, zd, zd + 1.2, this.mauA(col, 1, dzd, 0.18));
          this.matNgang(5, 12, 0.01, zd + 3, zd + 4.2, this.mauA(col, 1, dzd, 0.18));
        }
      }
    }
  };

  /* ---------- Cảnh hai bên + vật cản + nhân vật (sắp xếp xa → gần) ---------- */
  V.veCanhVaVat = function (L) {
    var ds = [], self = this, p = L.p, zf = this.cz + CB.TAM_NHIN, zn = this.cz + 0.5;
    // Tàu (để biết nóc tàu khi sắp thứ tự)
    var tau = [];
    for (var i = 0; i < L.vat.length; i++) {
      var o = L.vat[i];
      if (o.vo || o.z1 < zn || o.z0 > zf) continue;
      if (o.loai === 'tau') {
        tau.push(o);
        ds.push({ z: o.z0, f: this.veTau, o: o });
        if (o.doc) ds.push({ z: o.z0 - CB.DOC_DAI, f: this.veDoc, o: o });
      } else ds.push({ z: o.z0, f: this.veVat, o: o });
    }
    // Vật/nhân vật đang ở trên nóc tàu hoặc trên dốc phải vẽ SAU tàu và dốc (để không bị che)
    var D = CB.DOC_DAI;
    function khoaTrenNoc(x, y, z) {
      for (var j = 0; j < tau.length; j++) {
        var t = tau[j];
        if (Math.abs(x - t.x) > t.hw + 0.4) continue;
        var dau = t.doc ? t.z0 - D - 0.05 : t.z0 - 0.05;
        if (y > t.y1 - 0.7 && z >= t.z0 - 0.5 && z <= t.z1 + 0.5) return Math.min(z, dau);
        if (t.doc && z >= t.z0 - D - 0.3 && z < t.z0) {
          var hd = t.y1 * (z - (t.z0 - D)) / D;
          if (y >= hd - 0.5) return Math.min(z, dau);
        }
      }
      return z;
    }
    // Đồ nhặt
    for (var k = 0; k < L.do.length; k++) {
      var it = L.do[k];
      if (it.an || it.z < zn || it.z > zf) continue;
      ds.push({ z: it.y > 0.5 ? khoaTrenNoc(it.x, it.y, it.z) : it.z, f: this.veDo, o: it });
    }
    // Cảnh hai bên
    this.themCanhBen(ds);
    // Nhân vật
    ds.push({ z: khoaTrenNoc(p.x, p.y, p.z), f: this.veNguoiChoi, o: L });
    // Vật trùm đang ném
    for (var n = 0; n < L.nem.length; n++) ds.push({ z: L.nem[n].zDat - 0.01, f: this.veNem, o: L.nem[n] });
    ds.sort(function (a, b) { return b.z - a.z; });
    for (var q = 0; q < ds.length; q++) ds[q].f.call(this, ds[q].o, ds[q].z);
    // Ngỗng và trùm luôn ở gần máy quay nhất
    this.veNgongDuoi(L);
    this.veTrum(L);
  };

  /* ---------- Tàu ---------- */
  V.veTau = function (o) {
    var c = rgbOf(o.mau), x0 = o.x - o.hw, x1 = o.x + o.hw, z0 = o.z0, z1 = o.z1, H = o.y1;
    var dem = this.v.dem, g = this.g;
    this.hop(x0 + 0.15, x1 - 0.15, 0, 0.5, z0 + 0.3, z1 - 0.3, [40, 40, 46]);
    if (!this.hop(x0, x1, 0.45, H, z0, z1, c)) return;
    var dz = Math.max(1, z0 - this.cz), dzM = (z0 + z1) / 2 - this.cz;
    // Mặt bên nhìn thấy: sọc + cửa sổ
    var xs = this.camX < x0 ? x0 - 0.01 : this.camX > x1 ? x1 + 0.01 : null;
    if (xs != null) {
      var fs = this.camX < x0 ? 0.74 : 0.9;
      this.matBen(xs, 1.05, 1.3, z0, z1, this.mau([255, 255, 255], fs, dzM));
      var kinh = dem ? [255, 220, 130] : [70, 110, 150];
      for (var zz = z0 + 1.6; zz < z1 - 2; zz += 3.3) {
        if (zz - this.cz > 110) break;
        this.matBen(xs, 1.75, 2.75, zz, zz + 2.1, this.mau(kinh, dem ? 1 : fs * 1.1, zz - this.cz));
      }
    }
    // Nóc: dải giữa
    if (this.camY > H) this.matNgang(o.x - 0.5, o.x + 0.5, H + 0.01, z0 + 0.5, z1 - 0.5, this.mau(c, 0.85, dzM));
    // Mặt trước: kính lái, đèn
    if (z0 > this.cz + 0.8) {
      this.matTruoc(x0 + 0.25, x1 - 0.25, 1.9, 3.0, z0 - 0.01, this.mau(dem ? [40, 50, 90] : [60, 90, 130], 1, dz));
      this.matTruoc(x0 + 0.35, x1 - 0.35, 2.55, 2.9, z0 - 0.02, this.mau([255, 255, 255], 0.9, dz));
      this.matTruoc(x0 + 0.2, x1 - 0.2, 1.05, 1.3, z0 - 0.01, this.mau([255, 255, 255], 0.95, dz));
      var a = this.P(x0 + 0.45, 0.8, z0 - 0.02), b = this.P(x1 - 0.45, 0.8, z0 - 0.02), r = 0.17 * a[2];
      var sang = o.vz !== 0 || dem;
      [a, b].forEach(function (pt) {
        g.beginPath(); g.arc(pt[0], pt[1], r, 0, PI2); g.fillStyle = sang ? '#fff7c2' : '#d8d2b0'; g.fill();
        if (sang) quangSang(g, pt[0], pt[1], r * 6, '#fff0b4', 0.8);
      });
    }
  };

  // Dốc leo lên nóc tàu
  V.veDoc = function (o) {
    var x0 = o.x - o.hw + 0.08, x1 = o.x + o.hw - 0.08, za = o.z0 - CB.DOC_DAI, zb = o.z0, H = o.y1;
    var zn = this.cz + 0.8; if (zb <= zn) return;
    var ya = 0;
    if (za < zn) { ya = H * (zn - za) / CB.DOC_DAI; za = zn; }
    var dz = (za + zb) / 2 - this.cz, c = [242, 178, 51];
    var xs = this.camX < x0 ? x0 : this.camX > x1 ? x1 : null;
    if (xs != null) this.da([this.P(xs, 0, za), this.P(xs, ya, za), this.P(xs, H, zb), this.P(xs, 0, zb)], this.mau([90, 90, 96], 0.8, dz));
    this.da([this.P(x0, ya, za), this.P(x1, ya, za), this.P(x1, H, zb), this.P(x0, H, zb)], this.mau(c, 1.1, dz));
    // Vạch sọc đen chống trượt
    for (var i = 1; i < 7; i++) {
      var u = i / 7, z = o.z0 - CB.DOC_DAI + CB.DOC_DAI * u; if (z < za) continue;
      var y = H * u;
      this.da([this.P(x0, y, z), this.P(x1, y, z), this.P(x1, y + 0.12, z + 0.25), this.P(x0, y + 0.12, z + 0.25)], this.mau([50, 50, 50], 1, z - this.cz));
    }
    if (ya === 0) this.matTruoc(x0, x1, -0.01, 0.12, za, this.mau([40, 40, 40], 1, dz));
  };

  /* ---------- Rào và thùng ---------- */
  V.veVat = function (o) {
    var x = o.x, z0 = o.z0, z1 = o.z1, dz = Math.max(1, z0 - this.cz), g = this.g;
    if (o.trum != null) { this.veDoTrum(o.trum, o.loai, x, (z0 + z1) / 2, 0); return; }
    var dem = this.v.dem;
    if (o.loai === 'thap') {
      this.hop(x - 1.05, x - 0.9, 0, 0.6, z0, z1, [120, 120, 130]);
      this.hop(x + 0.9, x + 1.05, 0, 0.6, z0, z1, [120, 120, 130]);
      this.hop(x - 1.15, x + 1.15, 0.55, 1.0, z0, z1, [245, 245, 245]);
      for (var i = 0; i < 5; i += 2) this.matTruoc(x - 1.15 + i * 0.46, x - 1.15 + (i + 1) * 0.46, 0.55, 1.0, z0 - 0.01, this.mau([230, 60, 50], 1, dz));
      if (dem) this.den(x - 1.0, 1.08, z0, '#ff5040', 0.09);
    } else if (o.loai === 'treo') {
      this.hop(x - 1.2, x - 1.08, 0, 3.0, z0, z1, [150, 150, 160]);
      this.hop(x + 1.08, x + 1.2, 0, 3.0, z0, z1, [150, 150, 160]);
      this.hop(x - 1.15, x + 1.15, 1.25, 2.95, z0, z1, [255, 210, 63]);
      if (z0 > this.cz + 0.8) {
        this.matTruoc(x - 1.0, x + 1.0, 1.38, 2.82, z0 - 0.01, this.mau([40, 40, 40], 1, dz));
        this.matTruoc(x - 0.9, x + 0.9, 1.48, 2.72, z0 - 0.02, this.mau([255, 210, 63], 1, dz));
        // mũi tên chỉ xuống
        var a = this.P(x - 0.35, 2.5, z0 - 0.03), b = this.P(x + 0.35, 2.5, z0 - 0.03), c = this.P(x, 1.6, z0 - 0.03);
        var d1 = this.P(x - 0.14, 2.6, z0 - 0.03), d2 = this.P(x + 0.14, 2.1, z0 - 0.03);
        g.fillStyle = this.mau([40, 40, 40], 1, dz);
        g.fillRect(d1[0], d1[1], d2[0] - d1[0], d2[1] - d1[1]);
        this.da([[a[0], d2[1]], [b[0], d2[1]], c], g.fillStyle);
      }
      if (dem) this.den(x, 3.0, z0, '#ffd23f', 0.12);
    } else if (o.loai === 'cong') {
      this.hop(x - 1.15, x - 0.95, 0, 1.75, z0, z1, [90, 90, 100]);
      this.hop(x + 0.95, x + 1.15, 0, 1.75, z0, z1, [90, 90, 100]);
      this.hop(x - 1.15, x + 1.15, 0.85, 1.55, z0, z1, [255, 210, 63]);
      for (var j = 0; j < 6; j += 2) this.matTruoc(x - 1.15 + j * 0.383, x - 1.15 + (j + 1) * 0.383, 0.85, 1.55, z0 - 0.01, this.mau([35, 35, 35], 1, dz));
      this.den(x - 1.05, 1.85, z0, '#ff3030', 0.1); this.den(x + 1.05, 1.85, z0, Math.sin(this.t * 6) > 0 ? '#ff3030' : '#661010', 0.1);
    } else if (o.loai === 'khoi') {
      var k = (o.kieu + this.vungI) % 4;
      if (k === 0) { // chồng thùng gỗ
        this.hop(x - 1.1, x + 1.1, 0, 1.15, z0, z1, [201, 138, 75]);
        this.hop(x - 0.85, x + 0.75, 1.15, 2.3, z0 + 0.15, z1 - 0.1, [214, 155, 90]);
        this.matTruoc(x - 1.1, x + 1.1, 0.5, 0.62, z0 - 0.01, this.mau([140, 90, 45], 1, dz));
        this.matTruoc(x - 0.85, x + 0.75, 1.65, 1.77, z0 + 0.14, this.mau([140, 90, 45], 1, dz));
      } else if (k === 1) { // xe đẩy bánh mì có dù
        this.hop(x - 1.0, x + 1.0, 0.35, 1.3, z0, z1, [235, 90, 60]);
        this.hop(x - 0.95, x + 0.95, 1.3, 1.85, z0 + 0.1, z1 - 0.1, [210, 235, 245]);
        this.hop(x - 0.05, x + 0.05, 1.85, 2.15, z0 + 0.7, z0 + 0.8, [90, 90, 90]);
        this.hop(x - 1.25, x + 1.25, 2.15, 2.3, z0 - 0.2, z1 + 0.2, [255, 210, 63]);
        this.matTruoc(x - 1.0, x + 1.0, 0.35, 0.55, z0 - 0.01, this.mau([255, 255, 255], 1, dz));
        this.banhXe(x - 0.75, z0, dz); this.banhXe(x + 0.75, z0, dz);
      } else if (k === 2) { // khối bê tông sọc
        this.hop(x - 1.1, x + 1.1, 0, 2.3, z0, z1, [200, 200, 205]);
        for (var s = 0; s < 4; s++) this.matTruoc(x - 1.1, x + 1.1, 0.3 + s * 0.5, 0.52 + s * 0.5, z0 - 0.01, this.mau(s % 2 ? [255, 210, 63] : [230, 60, 50], 1, dz));
      } else { // chồng sọt tre
        this.hop(x - 1.05, x + 1.05, 0, 0.9, z0, z1, [190, 160, 90]);
        this.hop(x - 0.95, x + 0.95, 0.9, 1.65, z0 + 0.1, z1 - 0.1, [205, 175, 100]);
        this.hop(x - 0.8, x + 0.8, 1.65, 2.3, z0 + 0.2, z1 - 0.2, [190, 160, 90]);
        for (var q = 0; q < 3; q++) this.matTruoc(x - 1.0, x + 1.0, 0.25 + q * 0.75, 0.32 + q * 0.75, z0 - 0.01 + q * 0.1, this.mau([120, 95, 50], 1, dz));
      }
    }
  };
  V.banhXe = function (x, z, dz) {
    var p = this.P(x, 0.25, z - 0.02); var r = 0.25 * p[2];
    this.g.beginPath(); this.g.arc(p[0], p[1], r, 0, PI2); this.g.fillStyle = this.mau([40, 40, 40], 1, dz); this.g.fill();
    this.g.beginPath(); this.g.arc(p[0], p[1], r * 0.4, 0, PI2); this.g.fillStyle = this.mau([200, 200, 200], 1, dz); this.g.fill();
  };
  // Đèn nhỏ phát sáng
  V.den = function (x, y, z, mau, r) {
    if (z < this.cz + 0.8) return;
    var p = this.P(x, y, z), rr = Math.max(1, r * p[2]), g = this.g;
    g.beginPath(); g.arc(p[0], p[1], rr, 0, PI2); g.fillStyle = mau; g.fill();
    quangSang(g, p[0], p[1], rr * 5, mau, 0.8);
  };

  /* ---------- Đồ trùm ném: trứng, xương, trống ---------- */
  V.veDoTrum = function (i, loai, x, z, y) {
    var p = this.P(x, y, z), s = p[2], g = this.g, dz = z - this.cz;
    if (dz < 0.8) return;
    var to = loai === 'khoi' ? 1 : 0.62;
    if (i === 0) { // trứng ngỗng
      var r = 1.1 * to * s;
      var gr = g.createRadialGradient(p[0] - r * 0.3, p[1] - r * 1.3, r * 0.1, p[0], p[1] - r, r * 1.2);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, '#d9cfb8');
      g.beginPath(); g.ellipse(p[0], p[1] - r * 1.05, r * 0.82, r * 1.05, 0, 0, PI2); g.fillStyle = gr; g.fill();
      g.fillStyle = 'rgba(180,150,100,.5)';
      for (var k = 0; k < 4; k++) { g.beginPath(); g.arc(p[0] + (bam(k, 3) - 0.5) * r, p[1] - r * (0.6 + bam(k, 4) * 0.9), r * 0.08, 0, PI2); g.fill(); }
    } else if (i === 1) {
      if (loai === 'khoi') { // nhà chó
        this.hop(x - 1.05, x + 1.05, 0, 1.6, z - 0.8, z + 0.8, [200, 80, 60]);
        this.da([this.P(x - 1.2, 1.6, z - 0.8), this.P(x + 1.2, 1.6, z - 0.8), this.P(x, 2.4, z - 0.8)], this.mau([120, 60, 40], 1, dz));
        this.matTruoc(x - 0.45, x + 0.45, 0, 1.0, z - 0.81, this.mau([40, 20, 15], 1, dz));
      } else { // khúc xương
        var w = 1.1 * s, hh = 0.22 * s, cy = p[1] - 0.5 * s;
        g.fillStyle = '#f6efe0'; g.fillRect(p[0] - w * 0.8, cy - hh / 2, w * 1.6, hh);
        [-1, 1].forEach(function (d) { [-1, 1].forEach(function (e) { g.beginPath(); g.arc(p[0] + d * w * 0.82, cy + e * hh * 0.5, hh * 0.75, 0, PI2); g.fill(); }); });
      }
    } else { // trống lân và pháo giấy
      if (loai === 'khoi') {
        var rr = 1.0 * s, top = p[1] - 2.1 * s;
        g.fillStyle = '#c0392b'; g.fillRect(p[0] - rr, top, rr * 2, 1.8 * s);
        g.beginPath(); g.ellipse(p[0], top, rr, rr * 0.3, 0, 0, PI2); g.fillStyle = '#f6e3b4'; g.fill();
        g.fillStyle = '#ffd23f'; g.fillRect(p[0] - rr, top + 0.2 * s, rr * 2, 0.12 * s); g.fillRect(p[0] - rr, top + 1.5 * s, rr * 2, 0.12 * s);
      } else {
        for (var j = -2; j <= 2; j++) {
          g.fillStyle = j % 2 ? '#e8473d' : '#ff6b5a';
          g.fillRect(p[0] + j * 0.22 * s - 0.1 * s, p[1] - 0.95 * s, 0.2 * s, 0.9 * s);
        }
        g.fillStyle = '#ffd23f'; g.fillRect(p[0] - 0.6 * s, p[1] - 0.6 * s, 1.2 * s, 0.1 * s);
      }
    }
  };
  V.veNem = function (n) {
    var L = this.L, u = Math.min(1, n.t / n.T), tr = L.trum;
    var bx = tr ? this.trumX : n.x;
    var z = (L.p.z - 3) + (n.zDat - (L.p.z - 3)) * u;
    var x = bx + (n.x - bx) * u, y = 3.5 * (1 - u) + Math.sin(Math.PI * u) * 5;
    this.veDoTrum(n.i, n.loai, x, z, y);
  };

  /* ---------- Xu, vật phẩm, hộp quà, chữ ---------- */
  V.veDo = function (it) {
    var dz = it.z - this.cz; if (dz < 0.8) return;
    var p = this.P(it.x, it.y, it.z), s = p[2], g = this.g;
    if (it.loai === 'xu') {
      var r = 0.36 * s;
      if (r < 1.2) { g.fillStyle = this.mau([255, 200, 40], 1, dz); g.fillRect(p[0] - 1, p[1] - 1, 2, 2); return; }
      var w = Math.abs(Math.cos(this.t * 4 + it.z * 0.4)) * r + r * 0.12;
      g.beginPath(); g.ellipse(p[0], p[1], w, r, 0, 0, PI2);
      g.fillStyle = this.mau([214, 150, 20], 1, dz); g.fill();
      g.beginPath(); g.ellipse(p[0], p[1], w * 0.82, r * 0.82, 0, 0, PI2);
      g.fillStyle = this.mau([255, 214, 60], 1.05, dz); g.fill();
      if (w > r * 0.35) { g.fillStyle = this.mau([180, 120, 20], 1, dz); g.fillRect(p[0] - w * 0.22, p[1] - r * 0.22, w * 0.44, r * 0.44); }
      g.fillStyle = 'rgba(255,255,255,.7)'; g.fillRect(p[0] - w * 0.5, p[1] - r * 0.6, Math.max(1, w * 0.18), r * 0.35);
    } else if (it.loai === 'vp') {
      var vp = LP.VP[it.vp], r2 = 0.5 * s, yy = p[1] + Math.sin(this.t * 3) * 0.12 * s;
      quangSang(g, p[0], yy, r2 * 2.2, vp.mau, 0.9);
      var gr = g.createRadialGradient(p[0] - r2 * 0.3, yy - r2 * 0.35, r2 * 0.1, p[0], yy, r2);
      gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.4, vp.mau); gr.addColorStop(1, LP.sangToi(vp.mau, 0.6));
      g.beginPath(); g.arc(p[0], yy, r2, 0, PI2); g.fillStyle = gr; g.fill();
      if (r2 > 6) { g.font = Math.round(r2 * 1.1) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(vp.icon, p[0], yy + r2 * 0.05); }
    } else if (it.loai === 'hop') {
      var z0 = it.z - 0.45, z1 = it.z + 0.45, x = it.x, y0 = 0.2 + Math.abs(Math.sin(this.t * 3)) * 0.25;
      this.hop(x - 0.45, x + 0.45, y0, y0 + 0.9, z0, z1, [164, 107, 255]);
      this.matTruoc(x - 0.08, x + 0.08, y0, y0 + 0.9, z0 - 0.01, this.mau([255, 210, 63], 1, dz));
      this.matTruoc(x - 0.45, x + 0.45, y0 + 0.37, y0 + 0.53, z0 - 0.01, this.mau([255, 210, 63], 1, dz));
      var pt = this.P(x, y0 + 0.45, z0 - 0.02);
      if (pt[2] > 12) { g.font = 'bold ' + Math.round(pt[2] * 0.5) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText('?', pt[0], pt[1]); }
    } else if (it.loai === 'chu') {
      var r3 = 0.55 * s, y3 = p[1] + Math.sin(this.t * 3) * 0.1 * s;
      quangSang(g, p[0], y3, r3 * 2.4, '#ffdc50', 1);
      g.fillStyle = '#ffcf3a'; g.fillRect(p[0] - r3, y3 - r3, r3 * 2, r3 * 2);
      g.fillStyle = '#e8473d'; g.fillRect(p[0] - r3 * 0.85, y3 - r3 * 0.85, r3 * 1.7, r3 * 1.7);
      if (r3 > 5) { g.font = 'bold ' + Math.round(r3 * 1.4) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.fillText(it.ch, p[0], y3 + r3 * 0.08); }
    }
  };

  /* ---------- Nhà cửa và cây hai bên đường (sinh theo ô 10 m, cố định theo z) ---------- */
  V.themCanhBen = function (ds) {
    var O = 10, zn = this.cz, zf = this.cz + CB.TAM_NHIN;
    var i0 = Math.floor(zn / O) - 3, i1 = Math.floor(zf / O);   // lùi 3 ô để dây điện từ cột đã ra sau máy quay vẫn được vẽ
    for (var i = i0; i <= i1; i++) {
      for (var s = -1; s <= 1; s += 2) {
        var z = i * O;
        ds.push({ z: z + (s > 0 ? 0.01 : 0), f: this.veO, o: { i: i, s: s, z: z } });
        // Hàng nhà phía sau: luôn vẽ trước mọi thứ (tia nhìn tới đường ray không bao giờ đi qua nó)
        ds.push({ z: 100000 + z, f: this.veHangSau, o: { i: i, s: s, z: z } });
      }
    }
  };

  // V.veO (cảnh từng ô 10 m hai bên đường) và V.veHangSau nằm trong js/ve-pho.js

  V.cuaSo = function (s, xf, z0, z1, cao, dem, i) {
    if (z0 - this.cz > 120) return;
    var x = xf - s * 0.02, tang = Math.floor((cao - 1) / 2.6);
    var fs = s > 0 ? 0.74 : 0.9;
    for (var t = 0; t < tang; t++) {
      var y0 = 1.2 + t * 2.6;
      if (y0 + 1.4 > cao - 0.3) break;
      for (var c = 0; c < 3; c++) {
        var za = z0 + 0.8 + c * 2.8, zb = za + 1.5;
        if (zb > z1 - 0.3) break;
        var sang = dem && bam(i * 13 + t * 3 + c, s) < 0.6;
        var mau = sang ? [255, 210, 120] : dem ? [40, 40, 70] : [80, 110, 140];
        this.matBen(x, y0, y0 + 1.4, za, zb, this.mau(mau, sang ? 1 : fs, za - this.cz));
        if (!dem && t > 0) this.matBen(x - s * 0.01, y0 - 0.15, y0, za - 0.1, zb + 0.1, this.mau([60, 130, 80], fs, za - this.cz)); // bậu cửa xanh
      }
    }
  };
  V.mai = function (x0, x1, cao, z0, z1, c, s) {
    var dz = (z0 + z1) / 2 - this.cz, xm = (x0 + x1) / 2, h = 1.6;
    var xi = s > 0 ? x0 : x1; // mép mái phía đường ray
    this.da([this.P(xi - s * 0.3, cao, z0), this.P(xm, cao + h, z0), this.P(xm, cao + h, z1), this.P(xi - s * 0.3, cao, z1)], this.mau(c, 1.0, dz));
    if (z0 > this.cz + 0.8) this.da([this.P(x0 - 0.3, cao, z0), this.P(xm, cao + h, z0), this.P(x1 + 0.3, cao, z0)], this.mau(c, 0.8, z0 - this.cz));
  };
  V.cay = function (x, z, c) {
    var dz = z - this.cz; if (dz < 1) return;
    var g = this.g, goc = this.P(x, 0, z), s = goc[2];
    g.fillStyle = this.mau([110, 75, 45], 1, dz); g.fillRect(goc[0] - 0.15 * s, goc[1] - 2.2 * s, 0.3 * s, 2.2 * s);
    var tam = [[0, 3.2, 1.4], [-0.8, 2.6, 1.0], [0.8, 2.7, 1.0], [0, 4.0, 1.0]];
    for (var k = 0; k < tam.length; k++) {
      var t = tam[k];
      g.beginPath(); g.arc(goc[0] + t[0] * s, goc[1] - t[1] * s, t[2] * s, 0, PI2);
      g.fillStyle = this.mau(c, 0.85 + k * 0.1, dz); g.fill();
    }
  };
  V.dua = function (x, z) {
    var dz = z - this.cz; if (dz < 1) return;
    var g = this.g, p = this.P(x, 0, z), s = p[2];
    g.strokeStyle = this.mau([130, 95, 60], 1, dz); g.lineWidth = Math.max(1, 0.25 * s);
    g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[0] + 0.6 * s, p[1] - 3 * s, p[0] + 0.3 * s, p[1] - 6 * s); g.stroke();
    var dx = p[0] + 0.3 * s, dy = p[1] - 6 * s;
    g.strokeStyle = this.mau([60, 150, 60], 1, dz); g.lineWidth = Math.max(1, 0.3 * s);
    for (var k = 0; k < 6; k++) {
      var a = k / 6 * PI2 + Math.sin(this.t + x) * 0.1;
      g.beginPath(); g.moveTo(dx, dy); g.quadraticCurveTo(dx + Math.cos(a) * 1.5 * s, dy + Math.sin(a) * 1.2 * s - s, dx + Math.cos(a) * 2.6 * s, dy + Math.sin(a) * 1.2 * s + 0.6 * s); g.stroke();
    }
  };
  V.thuyen = function (x, z, i) {
    var c = rgbOf(['#2fae6a', '#2e7bd6', '#e8473d'][((i % 3) + 3) % 3]);
    var ln = 4.5;
    this.hop(x - 0.8, x + 0.8, 0, 0.6, z, z + ln, c);
    this.hop(x - 0.7, x + 0.7, 0.6, 1.5, z + 1.2, z + 3.3, [120, 80, 40]);
    // hàng hoá: dưa hấu, chuối
    var p = this.P(x, 0.8, z + 0.6), s = p[2], g = this.g, dz = z - this.cz;
    if (dz > 1) { g.fillStyle = this.mau([50, 140, 50], 1, dz); g.beginPath(); g.arc(p[0] - 0.3 * s, p[1], 0.3 * s, 0, PI2); g.fill(); g.fillStyle = this.mau([250, 210, 60], 1, dz); g.beginPath(); g.arc(p[0] + 0.3 * s, p[1], 0.25 * s, 0, PI2); g.fill(); }
  };
  V.cotDen = function (x, z) {
    this.hop(x - 0.08, x + 0.08, 0, 4.2, z, z + 0.16, [70, 70, 80]);
    this.den(x - Math.sign(x) * 0.4, 4.2, z, '#fff1b0', 0.18);
  };
  V.denLong = function (x, z, i) {
    var dz = z - this.cz; if (dz < 1) return;
    var mau = ['#ff3b3b', '#ffb02e', '#ff3db4'][((i % 3) + 3) % 3];
    for (var k = 0; k < 3; k++) {
      var y = 4.2 + Math.sin(this.t * 2 + i + k) * 0.1, zz = z + k * 2.5;
      var p = this.P(x, y, zz), s = p[2], g = this.g;
      if (zz - this.cz < 1) continue;
      quangSang(g, p[0], p[1], 1.4 * s, mau, 0.9);
      g.beginPath(); g.ellipse(p[0], p[1], 0.3 * s, 0.38 * s, 0, 0, PI2); g.fillStyle = mau; g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(p[0] - 0.18 * s, p[1] - 0.45 * s, 0.36 * s, 0.08 * s); g.fillRect(p[0] - 0.18 * s, p[1] + 0.37 * s, 0.36 * s, 0.08 * s);
    }
  };
  V.neon = function (x, y, z0, z1, mau) {
    var zn = this.cz + 0.8; if (z1 < zn) return;
    var g = this.g;
    var a = this.P(x, y, Math.max(z0, zn)), b = this.P(x, y + 1.3, Math.max(z0, zn)), c = this.P(x, y + 1.3, z1), d = this.P(x, y, z1);
    g.save();
    g.globalCompositeOperation = 'lighter';
    g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.lineTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.closePath();
    g.fillStyle = mau + '30'; g.fill();
    g.lineWidth = Math.max(3, 0.4 * a[2]); g.strokeStyle = mau + '40'; g.stroke();
    g.lineWidth = Math.max(1.5, 0.12 * a[2]); g.strokeStyle = mau; g.stroke();
    g.restore();
  };
  V.gianGiao = function (x, z0, z1, cao) {
    var g = this.g, dz = z0 - this.cz; if (dz < 1) return;
    g.strokeStyle = this.mau([90, 90, 100], 1, dz); g.lineWidth = 1.2;
    for (var y = 0; y <= cao; y += 2.5) { var a = this.P(x, y, z0), b = this.P(x, y, z1); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); }
    for (var z = z0; z <= z1; z += 2.6) { var c = this.P(x, 0, z), d = this.P(x, cao, z); g.beginPath(); g.moveTo(c[0], c[1]); g.lineTo(d[0], d[1]); g.stroke(); }
  };
  V.coc = function (x, z) {
    var dz = z - this.cz; if (dz < 1) return;
    var p = this.P(x, 0.35, z), s = p[2];
    this.da([[p[0] - 0.25 * s, p[1]], [p[0] + 0.25 * s, p[1]], [p[0], p[1] - 0.8 * s]], this.mau([255, 120, 30], 1, dz));
    this.g.fillStyle = this.mau([255, 255, 255], 1, dz); this.g.fillRect(p[0] - 0.13 * s, p[1] - 0.45 * s, 0.26 * s, 0.1 * s);
  };
  V.dongRom = function (x, z) {
    var dz = z - this.cz; if (dz < 1) return;
    var p = this.P(x, 0, z), s = p[2], g = this.g;
    g.beginPath(); g.ellipse(p[0], p[1] - 0.8 * s, 0.9 * s, 0.9 * s, 0, Math.PI, 0); g.lineTo(p[0] + 0.9 * s, p[1]); g.lineTo(p[0] - 0.9 * s, p[1]);
    g.fillStyle = this.mau([230, 190, 90], 1, dz); g.fill();
    g.fillStyle = this.mau([120, 80, 40], 1, dz); g.fillRect(p[0] - 0.05 * s, p[1] - 2.1 * s, 0.1 * s, 0.5 * s);
  };

  /* ---------- Nhân vật người chơi ---------- */
  V.veNguoiChoi = function (L) {
    var p = L.p, g = this.g, dz = p.z - this.cz;
    var de = L.chanDe(p.x, p.z, p.y + 0.01);
    // Bóng dưới chân
    var b = this.P(p.x, de + 0.02, p.z), sb = b[2];
    var cachDat = Math.max(0, p.y - de);
    g.beginPath(); g.ellipse(b[0], b[1], 0.5 * sb * (1 - Math.min(0.5, cachDat / 10)), 0.16 * sb, 0, 0, PI2);
    g.fillStyle = 'rgba(0,0,0,' + (0.32 * (1 - Math.min(0.8, cachDat / 8))) + ')'; g.fill();
    var pt = this.P(p.x, p.y, p.z), s = pt[2];
    var kieu = L.trangThai !== 'chay' ? 'nga' : L.vp.dieu > 0 ? 'bay' : p.tgLan > 0 ? 'lan' : !p.datChan ? 'nhay' : 'chay';
    if (L.cfg.demo && L.tocDo < 1) kieu = 'dung';
    // Nhấp nháy khi đang bất tử
    if (p.batTu > 0 && p.batTu < 50 && L.trangThai === 'chay' && Math.floor(this.t * 14) % 2) g.globalAlpha = 0.45;
    // Gió thần tốc: bóng mờ phía sau
    if (L.vp.gio > 0) {
      for (var k = 3; k >= 1; k--) {
        g.globalAlpha = 0.15 * (4 - k);
        LP.veNguoi(g, pt[0], pt[1] + k * 0.25 * s, s * (1 + k * 0.08), L.hinh, { kieu: kieu, pha: p.pha - k * 0.3, nghieng: p.nghieng });
      }
      g.globalAlpha = 1;
    }
    // Nén khi tiếp đất, duỗi khi bật nhảy
    var nen = 0, kd = this.t - (this.tDap || -9), kn = this.t - (this.tNhay || -9);
    if (kd < 0.16) nen = 0.16 * (1 - kd / 0.16);
    else if (kn < 0.14) nen = -0.12 * (1 - kn / 0.14);
    if (kieu === 'lan' && L.trangThai === 'chay' && Math.random() < 0.7) {
      this.hat.push({ x: p.x + (Math.random() - 0.5) * 0.7, y: p.y + 0.05, z: p.z - 0.2, vx: (Math.random() - 0.5) * 1.5, vy: 1 + Math.random(), vz: -1,
        song: 0.35, tuoi: 0, mau: this.v.dem ? 'rgba(200,190,255,.5)' : 'rgba(235,225,205,.75)', co: 0.12, tl: 2 });
    }
    LP.veNguoi(g, pt[0], pt[1], s, L.hinh, { kieu: kieu, pha: p.pha, nghieng: p.nghieng, van: L.van > 0 ? L.cfg.van : null, tg: kieu === 'nga' ? L.tgNga : this.t, huong: L.lyDo === 'bat' ? -1 : 1, nen: kieu === 'chay' || kieu === 'nhay' ? nen : 0 });
    if (kieu === 'bay') LP.veDieu(g, pt[0], pt[1] - 1.8 * s, s, this.t, pt[0] + 0.42 * s, pt[1] - 1.75 * s);
    g.globalAlpha = 1;
    // Khiên bong bóng
    if (L.vp.khien > 0) {
      var cy = pt[1] - 0.85 * s, r = 1.05 * s;
      g.save(); g.globalCompositeOperation = 'lighter';
      var gr = g.createRadialGradient(pt[0] - r * 0.3, cy - r * 0.3, r * 0.2, pt[0], cy, r);
      gr.addColorStop(0, 'rgba(160,230,255,.05)'); gr.addColorStop(0.85, 'rgba(120,210,255,.25)'); gr.addColorStop(1, 'rgba(200,240,255,.6)');
      g.beginPath(); g.arc(pt[0], cy, r, 0, PI2); g.fillStyle = gr; g.fill(); g.restore();
    }
    // Nam châm: vòng sáng đỏ
    if (L.vp.nam > 0) {
      g.strokeStyle = 'rgba(255,77,94,' + (0.4 + 0.3 * Math.sin(this.t * 10)) + ')'; g.lineWidth = Math.max(1, 0.05 * s);
      g.beginPath(); g.ellipse(b[0], b[1], 0.9 * s, 0.3 * s, 0, 0, PI2); g.stroke();
    }
  };

  /* ---------- Ngỗng rượt và trùm ---------- */
  V.veNgongDuoi = function (L) {
    var ng = L.ngong; if (L.cfg.demo) return;
    if (ng.d > 7) return;
    var p = L.p, z = p.z - ng.d, x = p.x * 0.6 + 0.9;
    if (z - this.cz < 0.9) return;
    var de = L.chanDe(x, z, p.y + 0.5);
    var pt = this.P(x, de, z);
    LP.veNgong(this.g, pt[0], pt[1], pt[2] * 1.25, this.t, false);
  };
  V.veTrum = function (L) {
    var tr = L.trum; if (!tr) { this.trumX = 0; return; }
    var lun = tr.pha === 'vao' ? Math.max(0, 1 - tr.t / 2) : tr.pha === 'thua' ? Math.min(1, tr.ra / 1.5) : 0;
    var p = L.p;
    var dich = Math.sin(L.t * 0.9) * 2.2;
    this.trumX = this.trumX == null ? dich : this.trumX + (dich - this.trumX) * 0.05;
    var z = p.z - 2.4 - lun * 2.5, dz = z - this.cz;
    if (dz < 0.9) return;
    var pt = this.P(this.trumX, -lun * 2, z), s = pt[2] * 1.05, t = this.t;
    var g = this.g;
    if (tr.i === 0) LP.veNgong(g, pt[0], pt[1], s * 2.6, t, true);
    else if (tr.i === 1) LP.veCho(g, pt[0], pt[1], s * 1.9, t);
    else LP.veLanSu(g, pt[0], pt[1], s * 1.8, t);
  };

  /* ---------- Hạt hiệu ứng ---------- */
  V.suKien = function (e) {
    var self = this;
    function phun(n, x, y, z, mau, toc, co, song, trongLuc) {
      for (var i = 0; i < n; i++) {
        var a = Math.random() * PI2, b = Math.random() * Math.PI;
        self.hat.push({ x: x, y: y, z: z, vx: Math.cos(a) * Math.sin(b) * toc, vy: Math.cos(b) * toc * 0.8 + toc * 0.4, vz: Math.sin(a) * Math.sin(b) * toc,
          song: song * (0.6 + Math.random() * 0.6), tuoi: 0, mau: mau[i % mau.length], co: co, tl: trongLuc == null ? 12 : trongLuc });
      }
    }
    switch (e.e) {
      case 'xu': phun(5, e.x, e.y, e.z, ['#ffe46b', '#fff6c0', '#ffb800'], 3, 0.09, 0.35, 0); break;
      case 'vp': phun(24, e.x, e.y, e.z, [LP.VP[e.vp].mau, '#ffffff'], 6, 0.12, 0.6, 2); break;
      case 'hop': phun(30, e.x, e.y, e.z, ['#ff4d5e', '#ffd23f', '#38c6ff', '#39c46b', '#a46bff'], 7, 0.12, 0.9); break;
      case 'chu': phun(26, e.x, e.y, e.z, ['#ffd23f', '#ffffff', '#e8473d'], 6, 0.12, 0.8, 2); break;
      case 'nhay': this.tNhay = this.t; break;
      case 'tangToc': this.tocBung = 1; break;
      case 'dap': this.tDap = this.t; phun(8, e.x, e.y + 0.1, e.z, ['rgba(255,255,255,.7)', 'rgba(220,210,190,.7)'], 2.5, 0.18, 0.4, 0); break;
      case 'vo': phun(16, e.o.x, 1, (e.o.z0 + e.o.z1) / 2, ['#c98a4b', '#f5f5f5', '#e8473d', '#ffd23f'], 7, 0.16, 0.8, 18); this.rung = Math.max(this.rung, 0.3); break;
      case 'khienVo': phun(24, e.x, e.y + 1, e.z, ['#9fe6ff', '#ffffff'], 6, 0.12, 0.6, 0); this.chopMan('160,230,255', 0.5); break;
      case 'vanVo': case 'vanXuoc': phun(18, e.x, e.y + 0.1, e.z, ['#ffd28a', '#ffffff', '#ff9f1c'], 6, 0.12, 0.6); this.rung = 0.5; break;
      case 'vap': this.rung = Math.max(this.rung, 0.35); phun(8, e.x, e.y + 0.6, e.z, ['#ffffff'], 3, 0.12, 0.4, 0); break;
      case 'nga': this.rung = 1; this.chopMan('255,255,255', 0.8); break;
      case 'roi': this.rung = Math.max(this.rung, 0.45); phun(14, e.x, 0.3, e.z, ['rgba(255,255,255,.8)', 'rgba(200,190,170,.8)'], 5, 0.25, 0.6, 3); break;
      case 'trumVao': this.rung = 0.8; break;
      case 'trumThua': this.chopMan('255,230,120', 0.6); break;
      case 'hoiSinh': this.chopMan('255,255,255', 0.7); break;
    }
  };
  V.chopMan = function (mau, a) { this.mauChop = mau; this.chop = a; };

  V.veHat = function (dt) {
    var g = this.g;
    for (var i = this.hat.length - 1; i >= 0; i--) {
      var h = this.hat[i];
      h.tuoi += dt;
      if (h.tuoi > h.song) { this.hat.splice(i, 1); continue; }
      h.vy -= h.tl * dt; h.x += h.vx * dt; h.y += h.vy * dt; h.z += h.vz * dt;
      if (h.z - this.cz < 0.8) continue;
      var p = this.P(h.x, h.y, h.z), r = Math.max(1, h.co * p[2] * (1 - h.tuoi / h.song * 0.5));
      g.globalAlpha = Math.max(0, 1 - h.tuoi / h.song);
      g.fillStyle = h.mau; g.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
    }
    g.globalAlpha = 1;
    if (this.hat.length > 400) this.hat.splice(0, this.hat.length - 400);
  };

  /* ---------- Hiệu ứng màn hình: vệt tốc độ, chớp sáng, viền tối ---------- */
  V.veHieuUng = function (L, dt) {
    var g = this.g, W = this.W, H = this.H;
    this.tocBung = Math.max(0, (this.tocBung || 0) - dt * 0.8);
    var nhanh = L.vp.gio > 0 ? 1 : Math.min(1, Math.max(0, (L.tocDo - 14) / 14) + this.tocBung * 0.6);
    if (L.cfg.demo) nhanh = 0;
    if (nhanh > 0 && L.trangThai === 'chay') {
      g.strokeStyle = 'rgba(255,255,255,' + (0.12 + 0.35 * nhanh) + ')'; g.lineWidth = 2;
      var cy = this.hy + H * 0.08;
      for (var i = 0; i < 18 * nhanh + 2; i++) {
        var a = Math.random() * PI2, r0 = Math.max(W, H) * (0.45 + Math.random() * 0.2), dai = 40 + 80 * nhanh;
        var x0 = this.cx + Math.cos(a) * r0, y0 = cy + Math.sin(a) * r0 * 0.75;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x0 + Math.cos(a) * dai, y0 + Math.sin(a) * dai * 0.75); g.stroke();
      }
    }
    if (!this.vien) {
      var gr = g.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, this.v && this.v.dem ? 'rgba(0,0,20,.55)' : 'rgba(0,0,30,.28)');
      this.vien = gr;
    }
    g.fillStyle = this.vien; g.fillRect(0, 0, W, H);
    if (this.chop > 0) {
      g.fillStyle = 'rgba(' + this.mauChop + ',' + this.chop + ')'; g.fillRect(0, 0, W, H);
      this.chop = Math.max(0, this.chop - dt * 2.2);
    }
  };
})();
