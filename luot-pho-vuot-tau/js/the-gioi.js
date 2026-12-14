/* =====================================================================
   LOGIC MỘT LƯỢT CHẠY (không dùng canvas, chạy được cả trong Node để thử)
   - Sinh đường ray, tàu, rào, xu, vật phẩm
   - Vật lý nhảy/trượt/đổi làn, va chạm, ngỗng đuổi, trùm rượt
   Toạ độ: x ngang (làn 0,1,2 ở x = -2.6, 0, 2.6), y cao, z hướng chạy (mét)
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

(function () {
  var CB = LP.CB;

  // Bộ sinh số ngẫu nhiên có hạt giống (để thử nghiệm lặp lại được)
  function taoRng(hat) {
    var a = hat >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function lanX(l) { return (l - 1) * CB.LAN_RONG; }
  LP.lanX = lanX;

  /* cfg: {vung, de, heSo, tl:{nam,giay,...} thời lượng vật phẩm, van: dữ liệu ván, luotVan,
          tai: điểm mạnh nhân vật, chu: chữ cần nhặt hôm nay hoặc null, huongDan, demo, hat} */
  function Luot(cfg) {
    this.cfg = cfg;
    this.vung = LP.VUNG[cfg.vung || 0];
    this.rng = taoRng(cfg.hat != null ? cfg.hat : (Math.random() * 4294967296));
    this.p = {
      lan: 1, lanTruoc: 1, x: 0, xTruoc: 0, y: 0, vy: 0, z: 0,
      datChan: true, tgLan: 0, choLan: false, nhayKhong: 0, batTu: 0, pha: 0, nghieng: 0,
    };
    this.t = 0;
    this.tocDo = this.vung.vDau * (cfg.de ? CB.DE_TOC_DO : 1);
    this.diem = 0;
    this.xu = 0;
    this.tk = { vung: cfg.vung || 0, xu: 0, met: 0, diem: 0, nhay: 0, lan: 0, doiLan: 0, vp: 0, noc: 0, hop: 0, van: 0, chu: 0, trumThang: -1 };
    this.vat = [];      // vật cản: tàu, rào...
    this.do = [];       // đồ nhặt: xu, vật phẩm, hộp, chữ
    this.vp = { nam: 0, giay: 0, dieu: 0, x2: 0, khien: 0, gio: 0 };
    this.van = 0; this.vanBen = 0; this.luotVan = cfg.luotVan || 0;
    this.ngong = { d: 2.2, tg: 0, mo: cfg.demo ? 0 : 2.2 };
    this.trum = null; this.trumXong = false;
    this.nem = [];
    this.sk = [];
    this.trangThai = 'chay';
    this.tgNga = 0; this.lyDo = '';
    this.soLanHoiSinh = 0;
    this.hoiSinhFree = (cfg.de ? CB.DE_HOI_SINH_FREE : 0) + ((cfg.tai && cfg.tai.hoiSinh) || 0);
    this.cham = 1;
    this.goiY = []; this.goiYHien = null; this.daLam = {};
    this.thuongHop = [];
    var r = this.rng;
    this.g = {
      z: 48, zTruoc: 24, an: 1, chan: [[], [], []], cheDo: 'thuong', yen: 0,
      vpZ: 140 + r() * 120, hopZ: CB.HOP_MOI[0] * 0.6 + r() * 300,
      chuZ: cfg.chu ? CB.CHU_O[0] + r() * (CB.CHU_O[1] - CB.CHU_O[0]) : Infinity,
    };
    if (cfg.tai && cfg.tai.khienDau) this.vp.khien = cfg.tl.khien;
    if (cfg.huongDan) this.taoHuongDan();
    if (cfg.demo) { this.tocDo = 8; this.g.cheDo = 'demo'; this.p.batTu = 1e9; }
    this.sinh();
  }
  LP.Luot = Luot;
  LP.taoLuot = function (cfg) { return new Luot(cfg); };

  var P = Luot.prototype;

  /* ---------- Độ khó và tốc độ theo thời gian ---------- */
  // Tăng nhanh lúc đầu rồi chậm dần (đường cong mũ): 1 - e^(-t/tgTang)
  P.tienDo = function () { return 1 - Math.exp(-this.t / this.vung.tgTang); };
  P.doKho = function () { var v = this.vung; return v.dDau + (v.dCuoi - v.dDau) * this.tienDo(); };
  P.tocDoMucTieu = function () {
    if (this.cfg.demo) return 8;
    var v = this.vung;
    var s = (v.vDau + (v.vMax - v.vDau) * this.tienDo()) * (1 + CB.TANG_THEM * Math.min(1, this.t / CB.TANG_THEM_TG)) * (this.cfg.de ? CB.DE_TOC_DO : 1);
    if (this.vp.gio > 0) s *= 1.9;
    return s;
  };
  P.heSoDiem = function () { return (this.cfg.heSo || 1) * (this.vp.x2 > 0 ? 2 : 1); };
  P.boQua = function () { return this.vp.dieu > 0 || this.vp.gio > 0; }; // xuyên vật cản

  /* ---------- Sinh vật cản ---------- */
  P.chan = function (l, a, b) {
    var ds = this.g.chan[l];
    for (var i = 0; i < ds.length; i++) if (ds[i].a < b && ds[i].b > a) return true;
    return false;
  };
  P.themChan = function (l, a, b) { this.g.chan[l].push({ a: a, b: b }); };

  P.themVat = function (loai, l, z, them) {
    var o = { loai: loai, lan: l, x: lanX(l), hw: 1.15, vz: 0, vo: false, kieu: Math.floor(this.rng() * 4) };
    if (loai === 'thap') { o.z0 = z - 0.25; o.z1 = z + 0.25; o.y0 = 0; o.y1 = 1.0; }
    else if (loai === 'treo') { o.z0 = z - 0.2; o.z1 = z + 0.2; o.y0 = 1.15; o.y1 = 3.0; }
    else if (loai === 'cong') { o.z0 = z - 0.2; o.z1 = z + 0.2; o.y0 = 0.85; o.y1 = 1.55; }
    else if (loai === 'khoi') { o.z0 = z - 0.8; o.z1 = z + 0.8; o.y0 = 0; o.y1 = 2.3; o.hw = 1.1; this.themChan(l, z - 0.9, z + 0.9); }
    if (them) for (var k in them) o[k] = them[k];
    this.vat.push(o);
    return o;
  };

  P.themTau = function (l, z, dai, chay, doc) {
    var o = { loai: 'tau', lan: l, x: lanX(l), hw: CB.TAU_NUA_RONG, y0: 0, y1: CB.TAU_CAO, vz: 0, vo: false, doc: false,
      mau: this.vung.tau[Math.floor(this.rng() * this.vung.tau.length)], kieu: Math.floor(this.rng() * 3) };
    if (chay) {
      var vt = LP.noiSuy(CB.V_TAU_CHAY, this.doKho()) * (this.cfg.de ? 0.8 : 1);
      var k = Math.max(10, z - this.p.z), v = Math.max(1, this.tocDo);
      var zt = z + vt * k / v;
      o.z0 = zt; o.z1 = zt + dai; o.vz = -vt;
      this.themChan(l, z - 1, zt + dai + 2);
    } else {
      o.z0 = z; o.z1 = z + dai; o.doc = !!doc;
      this.themChan(l, z - (doc ? CB.DOC_DAI + 0.5 : 0.8), z + dai + 0.8);
      // Xu trên nóc tàu (và dọc dốc)
      if (doc || this.rng() < 0.35) {
        var y = CB.TAU_CAO + 0.9;
        if (doc) for (var zz = z - CB.DOC_DAI + 1; zz < z; zz += CB.XU_CACH) this.themXu(l, zz, 0.9 + CB.TAU_CAO * (zz - (z - CB.DOC_DAI)) / CB.DOC_DAI);
        for (var zc = z + 2; zc < z + dai - 1; zc += CB.XU_CACH) this.themXu(l, zc, y);
      }
    }
    this.vat.push(o);
    return o;
  };

  P.themXu = function (l, z, y) { this.do.push({ loai: 'xu', lan: l, x: lanX(l), y: y, z: z, an: false, hut: false }); };
  P.themHangXu = function (l, a, b, y) { for (var z = a; z <= b; z += CB.XU_CACH) this.themXu(l, z, y == null ? 0.9 : y); };
  P.themCungXu = function (l, z) { // vòng cung xu trên rào thấp
    for (var i = -3; i <= 3; i++) { var u = i / 3.4; this.themXu(l, z + i * 1.6, 0.9 + 1.7 * (1 - u * u)); }
  };

  P.chonVP = function () {
    var ds = ['nam', 'nam', 'giay', 'giay', 'dieu', 'x2', 'x2', 'khien', 'gio'];
    return ds[Math.floor(this.rng() * ds.length)];
  };

  // Sinh thêm đường phía trước cho tới SINH_TRUOC mét
  P.sinh = function () {
    var g = this.g, lim = this.p.z + CB.SINH_TRUOC, n = 0;
    while (g.z < lim && n++ < 60) this.hang(g.z);
  };

  // Sinh một "hàng" vật cản ở toạ độ z
  P.hang = function (z) {
    var g = this.g, r = this.rng, d = this.doKho(), v = Math.max(this.tocDo, 8), self = this;
    var thua = this.cfg.de ? CB.DE_THUA : 1;

    // Chế độ chỉ có xu: demo, đang bay diều/gió thần tốc
    if (g.cheDo === 'demo' || z < g.yen) {
      var l0 = Math.floor(r() * 3);
      if (r() < 0.8) this.themHangXu(l0, z, z + 14);
      g.zTruoc = z; g.z = z + 18;
      return;
    }
    // Trong lúc bị trùm rượt: đường thưa, trùm ném đồ
    if (g.cheDo === 'trum') {
      if (r() < 0.7) this.themHangXu(g.an, g.zTruoc + 3, z - 3);
      if (r() < 0.3) {
        var lt = Math.floor(r() * 3);
        this.themVat(r() < 0.5 ? 'thap' : 'treo', lt, z);
      }
      if (r() < 0.4) g.an = Math.floor(r() * 3);
      g.zTruoc = z; g.z = z + v * 1.3;
      return;
    }

    // 1) Chọn làn an toàn mới (cách làn cũ tối đa 1 làn, đường chuyển phải trống)
    var a = g.zTruoc + 1.5, ung = [];
    for (var c = g.an - 1; c <= g.an + 1; c++) {
      if (c < 0 || c > 2) continue;
      var lo = Math.min(c, g.an), hi = Math.max(c, g.an), ok = true;
      for (var l = lo; l <= hi; l++) if (this.chan(l, a, z + 1)) ok = false;
      if (ok) ung.push(c);
    }
    var moi = g.an;
    if (ung.length === 0) {
      // Hiếm: tìm làn nào trống ở z, nếu không thì bỏ qua hàng này
      moi = [0, 1, 2].find(function (l) { return !self.chan(l, z - 1, z + 1); });
      if (moi == null) { g.z = z + 6; return; }
    } else {
      var khac = ung.filter(function (x) { return x !== g.an; });
      if (ung.indexOf(g.an) < 0 || (khac.length && r() < LP.noiSuy(CB.P_DOI_LAN, d))) moi = khac[Math.floor(r() * khac.length)];
    }
    var tu = Math.min(g.an, moi), den = Math.max(g.an, moi);

    // 2) Đặt vật cản ở các làn còn lại
    var pTau = LP.noiSuy(CB.P_TAU, d) + this.vung.them, pVat = LP.noiSuy(CB.P_VAT_CAN, d);
    for (var ln = 0; ln < 3; ln++) {
      if (ln === moi) continue;
      if (this.chan(ln, z - 1, z + 1)) continue;
      var trenDuong = ln >= tu && ln <= den;
      // Làn này còn sang được làn an toàn trước hàng không? Nếu không thì chỉ đặt rào nhảy/trượt được
      var lo2 = Math.min(ln, moi), hi2 = Math.max(ln, moi), sangDuoc = true;
      for (var q = lo2; q <= hi2; q++) if (q !== moi && q !== ln && this.chan(q, a, z - 0.5)) sangDuoc = false;
      if (this.chan(ln, a, z - 1)) sangDuoc = false;
      var x = r();
      if (!sangDuoc && r() >= LP.noiSuy(CB.P_BAY, d)) {
        if (x < pVat) this.themVat(x < pVat * 0.5 ? 'thap' : 'treo', ln, z);
        continue;
      }
      if (x < pTau) {
        var dai = CB.TAU_DAI[0] + (CB.TAU_DAI[1] - CB.TAU_DAI[0]) * r() * (0.5 + d * 0.5);
        var chay = d >= 0.3 && r() < LP.noiSuy(CB.P_TAU_CHAY, d);
        if (chay) {
          if (!this.chan(ln, z - 1, z + dai * 3)) this.themTau(ln, z, dai, true, false);
        } else {
          var doc = !trenDuong && r() < LP.noiSuy(CB.P_DOC, d);
          var tuZ = z - (doc ? CB.DOC_DAI + 1 : 1);
          if (doc && this.chan(ln, tuZ, z + dai + 1)) doc = false;
          if (!this.chan(ln, z - 1, z + dai + 1)) this.themTau(ln, z, dai, false, doc);
        }
      } else if (x < pTau + pVat) {
        var y = r(), loai = y < 0.38 ? 'khoi' : y < 0.66 ? 'thap' : y < 0.88 ? 'treo' : 'cong';
        this.themVat(loai, ln, z);
      }
    }

    // 3) Làn an toàn: có thể có rào phải nhảy/trượt
    var raoAnToan = null;
    if (r() < LP.noiSuy(CB.P_LAN_AN_TOAN_CO_RAO, d)) {
      var w = r(); raoAnToan = w < 0.45 ? 'thap' : w < 0.8 ? 'treo' : 'cong';
      this.themVat(raoAnToan, moi, z);
    }

    // 4) Đồ nhặt trên đường an toàn
    var giua = (g.zTruoc + z) / 2, coDo = false;
    if (z > g.vpZ) {
      this.do.push({ loai: 'vp', vp: this.chonVP(), lan: moi, x: lanX(moi), y: 1.1, z: giua, an: false });
      g.vpZ = z + CB.VP_MOI[0] + r() * (CB.VP_MOI[1] - CB.VP_MOI[0]); coDo = true;
    } else if (z > g.hopZ) {
      this.do.push({ loai: 'hop', lan: moi, x: lanX(moi), y: 0.75, z: giua, an: false });
      g.hopZ = z + CB.HOP_MOI[0] + r() * (CB.HOP_MOI[1] - CB.HOP_MOI[0]); coDo = true;
    } else if (z > g.chuZ) {
      this.do.push({ loai: 'chu', ch: this.cfg.chu, lan: moi, x: lanX(moi), y: 1.2, z: giua, an: false });
      g.chuZ = Infinity; coDo = true;
    }
    if (!coDo && r() < CB.P_HANG_XU) {
      if (raoAnToan === 'thap' && r() < 0.6) this.themCungXu(moi, z);
      else this.themHangXu(moi, g.zTruoc + 4, z - (raoAnToan ? 3 : 1));
    }

    g.an = moi; g.zTruoc = z;
    var khoang = LP.noiSuy(CB.KHOANG_HANG, d) * thua;
    g.z = z + Math.max(14, v * khoang * (0.9 + r() * 0.4));
  };

  // Xoá vật cản/đồ trong khoảng [tu, den] (dùng khi bay diều, gió, gặp trùm, hồi sinh)
  P.donDuong = function (tu, den, caXu) {
    this.vat = this.vat.filter(function (o) { return !(o.z1 > tu && o.z0 < den) || (o.vz !== 0 && o.z0 < tu); });
    if (caXu) this.do = this.do.filter(function (it) { return it.z < tu || it.z > den; });
    for (var l = 0; l < 3; l++) {
      this.g.chan[l] = this.g.chan[l].filter(function (iv) { return !(iv.a < den && iv.b > tu); });
    }
  };

  /* ---------- Hướng dẫn lượt đầu ---------- */
  P.taoHuongDan = function () {
    this.themVat('khoi', 1, 60);
    this.themHangXu(0, 40, 70); this.themHangXu(2, 40, 70);
    this.goiY.push({ z: 60, chu: 'Vuốt ← hoặc → (phím ← →) để đổi làn', can: 'doiLan', lan: 1, dung: 9 });
    [0, 1, 2].forEach(function (l) { this.themVat('thap', l, 112); this.themCungXu(l, 112); }, this);
    this.goiY.push({ z: 112, chu: 'Vuốt ↑ (phím ↑ hoặc Space) để nhảy qua rào', can: 'nhay', dung: 3.6 });
    [0, 1, 2].forEach(function (l) { this.themVat('treo', l, 165); }, this);
    this.themHangXu(1, 150, 180);
    this.goiY.push({ z: 165, chu: 'Vuốt ↓ (phím ↓) để trượt người dưới biển báo', can: 'lan', dung: 3.8 });
    this.themTau(0, 215, 30, false, false);
    this.themTau(2, 215, 30, false, false);
    this.themTau(1, 222, 26, false, true);
    this.goiY.push({ z: 207, chu: 'Về làn giữa rồi chạy lên dốc để leo lên nóc tàu!', can: 'giua', dung: 6 });
    this.g.z = 275; this.g.zTruoc = 252; this.g.an = 1;
    this.g.vpZ = 300;
  };

  /* ---------- Điều khiển ---------- */
  P.lenh = function (c) {
    if (this.trangThai !== 'chay' || this.cfg.demo) return;
    var p = this.p;
    if (c === 'trai' || c === 'phai') {
      var moi = p.lan + (c === 'trai' ? -1 : 1);
      if (moi < 0 || moi > 2) { this.sk.push({ e: 'bien' }); return; }
      p.lanTruoc = p.lan; p.lan = moi; this.tk.doiLan++; this.daLam.doiLan = this.t;
      this.sk.push({ e: 'doiLan' });
    } else if (c === 'len') {
      if (this.vp.dieu > 0) return;
      var vt = this.van > 0 ? this.cfg.van.tai : {};
      var coThe = p.datChan || (vt.doi && p.nhayKhong < 1);
      if (!coThe) return;
      if (!p.datChan) p.nhayKhong++;
      var v = CB.V_NHAY * (this.vp.giay > 0 ? CB.GIAY_LO_XO : 1) * (vt.nhay || 1);
      p.vy = v; p.datChan = false; p.tgLan = 0; p.choLan = false;
      this.tk.nhay++; this.daLam.nhay = this.t;
      this.sk.push({ e: 'nhay', cao: this.vp.giay > 0 });
    } else if (c === 'xuong') {
      if (this.vp.dieu > 0) return;
      this.tk.lan++; this.daLam.lan = this.t;
      if (!p.datChan) { p.vy = Math.min(p.vy, CB.V_LAO_XUONG); p.choLan = true; }
      else p.tgLan = CB.TG_LAN;
      this.sk.push({ e: 'lan' });
    } else if (c === 'van') {
      if (this.van > 0 || this.luotVan <= 0) { if (this.luotVan <= 0 && this.van <= 0) this.sk.push({ e: 'hetVan' }); return; }
      this.luotVan--;
      var tai = this.cfg.van.tai;
      this.van = this.vanMax = CB.VAN_TG + (tai.tg || 0) + ((this.cfg.tai && this.cfg.tai.van) || 0);
      this.vanBen = tai.ben ? 1 : 0;
      this.tk.van++;
      this.sk.push({ e: 'van' });
    }
  };

  /* ---------- Cập nhật mỗi khung hình ---------- */
  P.capNhat = function (dt) {
    if (this.trangThai === 'nga') {
      this.tgNga += dt;
      if (this.lyDo === 'bat') this.ngong.d = Math.max(0.6, this.ngong.d - dt * 6);
      if (this.tgNga > 1.2) { this.trangThai = 'het'; this.sk.push({ e: 'het' }); }
      return;
    }
    if (this.trangThai !== 'chay') return;

    // Gợi ý hướng dẫn: chạy chậm khi tới gần, dừng hẳn ở đúng điểm cần thao tác cho tới khi bé làm
    this.cham = 1; this.goiYHien = null;
    for (var i = 0; i < this.goiY.length; i++) {
      var gy = this.goiY[i];
      if (gy.xong) continue;
      var kc = gy.z - this.p.z;
      if (kc < -1) { gy.xong = true; continue; }
      if (kc < 32) {
        this.goiYHien = gy.chu;
        if (gy.can) {
          var p0 = this.p;
          var chuaLam = gy.can === 'doiLan' ? p0.lan === gy.lan : gy.can === 'giua' ? p0.lan !== 1 : gy.can === 'nhay' ? p0.datChan : p0.tgLan <= 0;
          if (chuaLam && kc <= gy.dung) this.cham = 0;          // dừng hình chờ thao tác
          else if (chuaLam && kc < gy.dung + 14) this.cham = 0.55;
        }
      }
      break;
    }
    dt *= this.cham;

    this.t += dt;
    var muc = this.tocDoMucTieu();
    this.tocDo += (muc - this.tocDo) * Math.min(1, dt * (this.vp.gio > 0 ? 4 : 1.5));

    // Báo "Tăng tốc!" mỗi khi nhanh thêm một mốc
    if (!this.cfg.demo && this.vp.gio <= 0) {
      var moc = Math.floor((this.tocDo / (this.cfg.de ? CB.DE_TOC_DO : 1) - this.vung.vDau) / CB.MOC_TANG_TOC);
      if (this.mocTocDo == null) this.mocTocDo = moc;
      if (moc > this.mocTocDo) { this.mocTocDo = moc; this.sk.push({ e: 'tangToc', v: this.tocDo }); }
    }
    // Còi tàu khi tàu chạy ngược tới gần
    for (var ti = 0; ti < this.vat.length; ti++) {
      var tt = this.vat[ti];
      if (tt.vz && !tt.coi && tt.z0 - this.p.z < 75 && tt.z0 > this.p.z) { tt.coi = true; this.sk.push({ e: 'coi' }); }
    }

    // Chia nhỏ bước để không xuyên qua vật mỏng
    var buoc = Math.max(1, Math.ceil(this.tocDo * dt / 0.3));
    var h = dt / buoc;
    for (var s = 0; s < buoc && this.trangThai === 'chay'; s++) this.buoc(h);

    // Hẹn giờ vật phẩm
    for (var k in this.vp) {
      if (this.vp[k] > 0) {
        this.vp[k] -= dt;
        if (this.vp[k] <= 0) {
          this.vp[k] = 0;
          if (k === 'dieu') { this.p.batTu = Math.max(this.p.batTu, 1.2); this.p.vy = 0; }
          if (k === 'gio') this.p.batTu = Math.max(this.p.batTu, 0.8);
          this.sk.push({ e: 'hetVP', vp: k });
        }
      }
    }
    if (this.van > 0) { this.van -= dt; if (this.van <= 0) { this.van = 0; this.sk.push({ e: 'hetVanTg' }); } }
    if (this.p.batTu > 0) this.p.batTu -= dt;

    // Ngỗng đuổi
    var ng = this.ngong;
    if (ng.tg > 0) ng.tg -= dt;
    if (ng.mo > 0) ng.mo -= dt;
    var dich = (ng.tg > 0 || ng.mo > 0) ? 2.2 : 18;
    ng.d += (dich - ng.d) * Math.min(1, dt * (dich < ng.d ? 3 : 0.8));

    // Trùm
    this.capNhatTrum(dt);

    // Điểm
    this.tk.met = this.p.z;
    this.diem += this.tocDo * dt * this.heSoDiem();
    this.tk.diem = Math.floor(this.diem);

    // Sinh thêm và dọn vật đã qua
    this.sinh();
    var zp = this.p.z;
    if (this.vat.length > 60) this.vat = this.vat.filter(function (o) { return o.z1 > zp - 12; });
    if (this.do.length > 200) this.do = this.do.filter(function (it) { return !it.an && it.z > zp - 6; });
    for (var l = 0; l < 3; l++) if (this.g.chan[l].length > 30) this.g.chan[l] = this.g.chan[l].filter(function (iv) { return iv.b > zp - 20; });
    this.p.pha += dt * this.tocDo * 0.55;

    // Demo: tự đổi làn để nhặt xu cho đẹp
    if (this.cfg.demo) {
      if (!this.demoT || this.t > this.demoT) {
        this.demoT = this.t + 1.5 + this.rng() * 2;
        var p = this.p; p.lanTruoc = p.lan;
        p.lan = Math.max(0, Math.min(2, p.lan + (this.rng() < 0.5 ? -1 : 1)));
      }
    }
  };

  // Một bước nhỏ vật lý
  P.buoc = function (h) {
    var p = this.p, v = this.tocDo;
    // Ngang
    p.xTruoc = p.x;
    var tx = lanX(p.lan), st = CB.LAN_RONG / CB.TG_DOI_LAN * h;
    if (Math.abs(tx - p.x) <= st) p.x = tx; else p.x += Math.sign(tx - p.x) * st;
    p.nghieng += ((tx - p.x) * 0.5 - p.nghieng) * Math.min(1, h * 12);
    // Tiến
    p.z += v * h;
    for (var i = 0; i < this.vat.length; i++) {
      var o = this.vat[i];
      if (o.vz) { o.z0 += o.vz * h; o.z1 += o.vz * h; }
    }
    // Dọc
    var de = this.chanDe(p.x, p.z, p.y);
    if (this.vp.dieu > 0) {
      p.y += (7.5 - p.y) * Math.min(1, h * 3); p.vy = 0; p.datChan = false;
    } else {
      p.vy -= CB.TRONG_LUC * h;
      p.y += p.vy * h;
      if (p.y <= de) {
        if (!p.datChan && p.vy < -9) this.sk.push({ e: 'dap', x: p.x, y: de, z: p.z });
        p.y = de; p.vy = 0; p.datChan = true; p.nhayKhong = 0;
        if (p.choLan) { p.choLan = false; p.tgLan = CB.TG_LAN; }
      } else if (p.y > de + 0.03) p.datChan = false;
    }
    if (p.tgLan > 0) p.tgLan -= h;
    if (p.datChan && p.y > 3) this.tk.noc += v * h;

    this.vaCham();
    this.nhatDo(h);
    this.capNhatNem(h);
  };

  // Độ cao mặt đỡ dưới chân (đất = 0, nóc tàu, dốc)
  P.chanDe = function (x, z, y) {
    var s = 0, D = CB.DOC_DAI;
    for (var i = 0; i < this.vat.length; i++) {
      var o = this.vat[i];
      if (o.loai !== 'tau' || o.vo) continue;
      if (Math.abs(x - o.x) > o.hw + 0.1) continue;
      if (z >= o.z0 - 0.3 && z <= o.z1 + 0.3) { if (y >= o.y1 - 0.6) s = Math.max(s, o.y1); }
      else if (o.doc && z < o.z0 && z >= o.z0 - D) {
        var hd = o.y1 * (z - (o.z0 - D)) / D;
        if (y >= hd - 0.9) s = Math.max(s, hd);
      }
    }
    return s;
  };

  P.vaCham = function () {
    var p = this.p, CBh = p.tgLan > 0 ? CB.CAO_LAN : CB.CAO_DUNG;
    if (this.boQua() || this.cfg.demo) {
      // Gió thần tốc: đâm vỡ vật cản cho vui
      if (this.vp.gio > 0) for (var j = 0; j < this.vat.length; j++) {
        var q = this.vat[j];
        if (!q.vo && q.loai !== 'tau' && p.z > q.z0 - 0.3 && p.z < q.z1 && Math.abs(p.x - q.x) < q.hw + CB.NUA_RONG) { q.vo = true; this.sk.push({ e: 'vo', o: q }); }
      }
      return;
    }
    for (var i = 0; i < this.vat.length; i++) {
      var o = this.vat[i];
      if (o.vo) continue;
      var z0 = o.z0, y1 = o.y1;
      // Dốc của tàu: va bên hông khi còn thấp
      if (o.doc && p.z < o.z0 && p.z > o.z0 - CB.DOC_DAI) {
        var hd = o.y1 * (p.z - (o.z0 - CB.DOC_DAI)) / CB.DOC_DAI;
        if (Math.abs(p.x - o.x) < o.hw + CB.NUA_RONG && p.y < hd - 0.9 && Math.abs(p.xTruoc - o.x) >= o.hw + CB.NUA_RONG) {
          this.vap(); return;
        }
      }
      if (!(p.z + CB.NUA_SAU > z0 && p.z - CB.NUA_SAU < o.z1)) continue;
      var gioiHan = o.hw + CB.NUA_RONG;
      if (Math.abs(p.x - o.x) >= gioiHan) continue;
      if (!(p.y < y1 - 0.08 && p.y + CBh > o.y0)) continue;
      var truoc = Math.abs(p.xTruoc - o.x) < gioiHan;
      var dangDoiLan = Math.abs(lanX(p.lan) - p.x) > 0.01 || p.x !== p.xTruoc;
      var sat = Math.abs(p.x - o.x) > gioiHan - 0.45;
      if (!truoc || (dangDoiLan && sat && o.vz === 0)) {
        // Va bên hông: vấp, bật ra khỏi vật cản về làn phía bên kia
        var phai = p.xTruoc > o.x || (p.xTruoc === o.x && p.x > o.x);
        p.lan = Math.max(0, Math.min(2, o.lan + (phai ? 1 : -1)));
        if (p.lan === o.lan) p.lan = o.lan + (phai ? -1 : 1);
        p.lanTruoc = p.lan;
        p.x = o.x + (phai ? 1 : -1) * (gioiHan + 0.02);
        p.xTruoc = p.x;
        this.vap();
        return;
      }
      this.dam(o);
      return;
    }
  };

  P.vap = function () {
    var p = this.p;
    if (p.batTu > 0) return;
    this.sk.push({ e: 'vap', x: p.x, y: p.y, z: p.z });
    if (this.ngong.tg > 0) { this.nga('bat'); return; }
    this.ngong.tg = CB.TG_NGONG_DUOI;
    p.batTu = 0.45;
  };

  P.dam = function (o) {
    var p = this.p;
    if (p.batTu > 0) return;
    if (this.vp.khien > 0) {
      this.vp.khien = 0; this.pha(o); p.batTu = CB.TG_BAT_TU;
      this.sk.push({ e: 'khienVo', x: p.x, y: p.y, z: p.z }); return;
    }
    if (this.van > 0) {
      if (this.vanBen > 0) { this.vanBen--; this.sk.push({ e: 'vanXuoc', x: p.x, y: p.y, z: p.z }); }
      else { this.van = 0; this.sk.push({ e: 'vanVo', x: p.x, y: p.y, z: p.z }); }
      this.pha(o); p.batTu = CB.TG_BAT_TU; return;
    }
    this.nga('dam', o);
  };

  // Phá vật cản khi có khiên/ván. Với tàu: bật người lên nóc tàu.
  P.pha = function (o) {
    if (o.loai === 'tau') { this.p.y = o.y1 + 0.05; this.p.vy = 6; this.p.datChan = false; }
    else { o.vo = true; this.sk.push({ e: 'vo', o: o }); }
  };

  P.nga = function (lyDo, o) {
    this.trangThai = 'nga'; this.tgNga = 0; this.lyDo = lyDo;
    this.sk.push({ e: 'nga', lyDo: lyDo, x: this.p.x, y: this.p.y, z: this.p.z });
  };

  P.giaHoiSinh = function () {
    if (this.hoiSinhFree > 0) return 0;
    var bang = CB.HOI_SINH_TIM;
    return bang[Math.min(this.soLanHoiSinh, bang.length - 1)];
  };

  P.hoiSinh = function () {
    var p = this.p;
    if (this.hoiSinhFree > 0) this.hoiSinhFree--; else this.soLanHoiSinh++;
    this.trangThai = 'chay';
    p.batTu = CB.TG_BAT_TU_HOI_SINH;
    this.donDuong(p.z - 3, p.z + 40, false);
    this.vat = this.vat.filter(function (o) { return !(o.vz && o.z0 < p.z + 60); });
    p.y = this.chanDe(p.x, p.z, 99); p.vy = 0; p.tgLan = 0;
    this.ngong.tg = 0; this.ngong.mo = 0; this.ngong.d = 18;
    if (this.g.zTruoc < p.z + 40) { this.g.zTruoc = p.z + 40; this.g.an = p.lan; if (this.g.z < p.z + 55) this.g.z = p.z + 55; }
    this.sk.push({ e: 'hoiSinh' });
  };

  /* ---------- Nhặt đồ ---------- */
  P.nhatDo = function (h) {
    var p = this.p, cao = p.tgLan > 0 ? CB.CAO_LAN : CB.CAO_DUNG;
    var vt = this.van > 0 ? this.cfg.van.tai : {};
    var hutXa = this.vp.nam > 0 ? CB.TAM_NAM_CHAM : (vt.hut ? 9 : 0);
    for (var i = 0; i < this.do.length; i++) {
      var it = this.do[i];
      if (it.an) continue;
      var dz = it.z - p.z;
      if (dz < -2 || dz > 40) continue;
      if (it.loai === 'xu' && hutXa > 0 && dz < hutXa && dz > -1.5) it.hut = true;
      if (it.hut) {
        var f = Math.min(1, h * 14);
        it.x += (p.x - it.x) * f; it.y += (p.y + 0.9 - it.y) * f; it.z += (p.z + 0.3 - it.z) * f;
        dz = it.z - p.z;
      }
      if (Math.abs(dz) < 1.0 && Math.abs(it.x - p.x) < 1.05 && it.y > p.y - 0.5 && it.y < p.y + cao + 0.8) {
        it.an = true;
        this.anDo(it);
      }
    }
  };

  P.anDo = function (it) {
    if (this.cfg.demo) return;
    if (it.loai === 'xu') {
      var n = (this.van > 0 && this.cfg.van.tai.xu) ? 2 : 1;
      this.xu += n; this.tk.xu += n;
      this.sk.push({ e: 'xu', x: it.x, y: it.y, z: it.z });
    } else if (it.loai === 'vp') {
      this.batVP(it.vp);
      this.tk.vp++;
      this.sk.push({ e: 'vp', vp: it.vp, x: it.x, y: it.y, z: it.z });
    } else if (it.loai === 'hop') {
      this.tk.hop++;
      var r = this.rng(), dem = 0, th = LP.HOP[0];
      for (var i = 0; i < LP.HOP.length; i++) { dem += LP.HOP[i].p; if (r < dem) { th = LP.HOP[i]; break; } }
      var q = { loai: th.loai, n: th.n || Math.round((th.min + this.rng() * (th.max - th.min)) / 10) * 10 };
      this.thuongHop.push(q);
      this.sk.push({ e: 'hop', q: q, x: it.x, y: it.y, z: it.z });
    } else if (it.loai === 'chu') {
      this.tk.chu++;
      this.sk.push({ e: 'chu', ch: it.ch, x: it.x, y: it.y, z: it.z });
    }
  };

  P.batVP = function (k) {
    var tl = this.cfg.tl[k];
    var p = this.p;
    this.vp[k] = tl;
    if (k === 'dieu') {
      var xa = this.tocDo * tl;
      this.donDuong(p.z + 12, p.z + xa + 30, true);
      // Đường xu trên trời, đổi làn mỗi 45 m
      var l = p.lan;
      for (var z = p.z + 18; z < p.z + xa; z += CB.XU_CACH) {
        if (Math.floor((z - p.z) / 45) !== Math.floor((z - CB.XU_CACH - p.z) / 45)) l = Math.max(0, Math.min(2, l + (this.rng() < 0.5 ? -1 : 1)));
        this.themXu(l, z, 7.6);
      }
      this.g.yen = p.z + xa + 30;
      if (this.g.z < this.g.yen) { this.g.z = this.g.yen; }
      this.g.zTruoc = this.g.yen - 12; this.g.an = 1;
      p.tgLan = 0;
    } else if (k === 'gio') {
      var xa2 = this.tocDo * 1.9 * tl + 20;
      this.donDuong(p.z + 16, p.z + xa2 + 25, false);
      this.g.yen = p.z + xa2 + 25;
      if (this.g.z < this.g.yen) this.g.z = this.g.yen;
      this.g.zTruoc = this.g.yen - 12; this.g.an = p.lan;
    }
  };

  /* ---------- Trùm rượt đuổi ---------- */
  P.capNhatTrum = function (dt) {
    var v = this.vung, p = this.p;
    if (!this.trum && !this.trumXong && v.trum >= 0 && p.z >= v.trumO && !this.cfg.demo && !this.cfg.huongDan) {
      this.trum = { i: v.trum, t: 0, tiep: 2.6, pha: 'vao', ra: 0 };
      this.g.cheDo = 'trum';
      this.donDuong(p.z + 45, p.z + 400, false);
      this.g.z = Math.max(this.g.z, p.z + 50); this.g.zTruoc = p.z + 45;
      this.sk.push({ e: 'trumVao', i: v.trum });
    }
    var tr = this.trum;
    if (!tr) return;
    var B = LP.TRUM[tr.i];
    tr.t += dt;
    if (tr.pha === 'vao' && tr.t > 2.2) tr.pha = 'danh';
    if (tr.pha === 'danh') {
      if (tr.t >= B.tg) {
        tr.pha = 'thua'; this.trumXong = true; this.tk.trumThang = tr.i; this.g.cheDo = 'thuong';
        this.sk.push({ e: 'trumThua', i: tr.i });
      } else {
        tr.tiep -= dt;
        if (tr.tiep <= 0) {
          var tienDo = tr.t / B.tg;
          tr.tiep = B.cach * (1 - 0.3 * tienDo);
          this.nemDo(B, tienDo);
        }
      }
    } else if (tr.pha === 'thua') {
      tr.ra += dt;
      if (tr.ra > 3) this.trum = null;
    }
  };

  P.nemDo = function (B, tienDo) {
    var k = tienDo < 0.5 ? B.lan[0] : B.lan[1];
    var ds = [0, 1, 2];
    for (var i = 2; i > 0; i--) { var j = Math.floor(this.rng() * (i + 1)); var t = ds[i]; ds[i] = ds[j]; ds[j] = t; }
    var T = 0.9, pu = B.phanUng * (this.cfg.de ? 1.25 : 1);
    var zDat = this.p.z + this.tocDo * (T + pu);
    for (var n = 0; n < k; n++) {
      var loai = this.rng() < 0.55 ? 'thap' : 'khoi';
      if (k === 2 && n === 1) loai = 'thap';     // ném 2 làn thì 1 vật nhảy qua được
      this.nem.push({ lan: ds[n], x: lanX(ds[n]), t: 0, T: T, zDat: zDat, loai: loai, i: this.trum.i });
    }
    this.sk.push({ e: 'nem' });
  };

  P.capNhatNem = function (h) {
    for (var i = this.nem.length - 1; i >= 0; i--) {
      var n = this.nem[i];
      n.t += h;
      if (n.t >= n.T) {
        // Dọn vật cản cũ cùng làn ở chỗ rơi để không chồng lên nhau
        this.vat = this.vat.filter(function (o) { return !(o.lan === n.lan && o.z1 > n.zDat - 2 && o.z0 < n.zDat + 2); });
        this.themVat(n.loai, n.lan, n.zDat, { trum: n.i });
        this.nem.splice(i, 1);
        this.sk.push({ e: 'roi', x: n.x, z: n.zDat });
      }
    }
  };

  // Lấy và xoá danh sách sự kiện (cho âm thanh, hiệu ứng, giao diện)
  P.laySK = function () { var s = this.sk; this.sk = []; return s; };
})();
