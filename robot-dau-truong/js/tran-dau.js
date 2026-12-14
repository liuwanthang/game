/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — LOGIC TRẬN ĐẤU
   Hai robot tự di chuyển, tự đánh. Người chơi (bên 0) có thể bấm
   Tuyệt chiêu / Phụ kiện, hoặc bật Auto để máy tự dùng.
   Không vẽ gì ở đây: chỉ cập nhật trạng thái và đẩy "sự kiện" (this.sk)
   để ve.js vẽ hiệu ứng và am-thanh.js phát tiếng.
   Đơn vị: x tính bằng điểm thế giới (đấu trường 0..1000), thời gian bằng giây.
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  var BUOC = 1 / 60;   // bước mô phỏng cố định

  function taoRobot(cs, ben) {
    var canChien = cs.vuKhi.some(function (v) { return v.canChien; });
    var tamMin = 9999, tamMax = 0;
    cs.vuKhi.forEach(function (v) {
      if (!v.canChien) tamMin = Math.min(tamMin, v.tam);
      tamMax = Math.max(tamMax, v.tam);
    });
    return {
      ben: ben, cs: cs, hw: cs.nuaRong,
      x: CB.VI_TRI_DAU[ben], huong: ben === 0 ? 1 : -1, vx: 0,
      hp: cs.mauToiDa, nl: 0,
      canChien: canChien, tamMax: tamMax,
      khoangMuon: canChien ? 8 : Math.max(90, tamMin * 0.6),
      vk: cs.vuKhi.map(function (v, i) { return { cd: 0.4 + i * 0.3, chuanBi: 0 }; }),
      pkCd: 2,
      // trạng thái
      choang: 0, mienChoang: 0, chay: { dps: 0, t: 0 }, khien: 0, batTu: 0, lachan: 0,
      gai: 0, quaTai: 0, biKhoi: 0, tangToc: 0, luot: 0,
      napPhao: 0, tenLuaCon: 0, tenLuaHen: 0,
      chet: false,
      // hoạt ảnh (ve.js đọc)
      anim: { di: 0, dangDi: 0, vung: [0, 0], giat: [0, 0], trung: 0, ne: 0, phun: [0, 0], nap: [0, 0] },
      tk: { st: 0, ult: 0, pk: 0, khacHe: false }
    };
  }

  RDT.TranDau = function (csA, csB, tuyChon) {
    tuyChon = tuyChon || {};
    this.r = [taoRobot(csA, 0), taoRobot(csB, 1)];
    this.t = 0;
    this.dan = [];
    this.min = [];
    this.sk = [];
    this.auto = [!!tuyChon.auto, true];
    this.yeuCau = [{ ult: false, pk: false }, { ult: false, pk: false }];
    this.rnd = tuyChon.rnd || Math.random;
    this.ketThuc = null;
    this.tre = 0;          // thời gian còn dư chưa mô phỏng
    this.sauKetThuc = 0;
  };
  var P = RDT.TranDau.prototype;

  P.khoangCach = function () {
    var a = this.r[0], b = this.r[1];
    return Math.abs(a.x - b.x) - a.hw - b.hw;
  };
  P.kichTinh = function () {
    return this.t > CB.GIAY_KICH_TINH ? 1 + (this.t - CB.GIAY_KICH_TINH) * CB.KICH_TINH_TANG : 1;
  };

  // Cập nhật theo thời gian thực (dt có thể lớn hơn 1 bước)
  P.capNhat = function (dt) {
    this.tre += Math.min(dt, 0.25);
    while (this.tre >= BUOC) { this.tre -= BUOC; this.buoc(BUOC); }
  };

  P.buoc = function (dt) {
    if (this.ketThuc) {
      this.sauKetThuc += dt;
      this.capNhatDan(dt);
      return;
    }
    this.t += dt;
    var self = this;
    this.r.forEach(function (r) { self.capNhatTrangThai(r, dt); });
    this.r.forEach(function (r) { self.raQuyetDinh(r, dt); });
    this.r.forEach(function (r) { self.diChuyen(r, dt); });
    this.r.forEach(function (r) { self.danhVuKhi(r, dt); });
    this.r.forEach(function (r) { self.capNhatUlt(r, dt); });
    this.capNhatDan(dt);
    this.capNhatMin(dt);
    this.tachRa();
    this.kiemTraKetThuc();
  };

  /* ---------------- Trạng thái mỗi robot ---------------- */
  P.capNhatTrangThai = function (r, dt) {
    var a = r.anim;
    a.trung = Math.max(0, a.trung - dt);
    a.ne = Math.max(0, a.ne - dt);
    for (var i = 0; i < 2; i++) {
      a.vung[i] = Math.max(0, a.vung[i] - dt);
      a.giat[i] = Math.max(0, a.giat[i] - dt);
      a.phun[i] = Math.max(0, a.phun[i] - dt);
    }
    if (r.choang > 0) { r.choang -= dt; if (r.choang <= 0) { r.choang = 0; r.mienChoang = CB.MIEN_CHOANG_GIAY; } }
    else r.mienChoang = Math.max(0, r.mienChoang - dt);
    ['khien', 'batTu', 'lachan', 'gai', 'quaTai', 'biKhoi', 'tangToc', 'luot'].forEach(function (k) { r[k] = Math.max(0, r[k] - dt); });
    // Cháy
    if (r.chay.t > 0) {
      r.chay.t -= dt;
      if (r.batTu <= 0) {
        var d = r.chay.dps * dt * this.kichTinh();
        r.hp -= d;
      }
    }
    // Năng lượng
    if (r.cs.loi && r.napPhao <= 0 && r.tenLuaCon <= 0) r.nl = Math.min(CB.NANG_LUONG_TOI_DA, r.nl + r.cs.loi.hoiNL * dt);
    if (r.cs.pk) r.pkCd = Math.max(0, r.pkCd - dt);
    // Hướng nhìn
    var e = this.r[1 - r.ben];
    r.huong = e.x >= r.x ? 1 : -1;
  };

  /* ---------------- Dùng tuyệt chiêu / phụ kiện ---------------- */
  P.coTheUlt = function (r) { return r.cs.loi && r.nl >= CB.NANG_LUONG_TOI_DA && r.choang <= 0 && !r.chet; };
  P.coThePK = function (r) { return r.cs.pk && r.pkCd <= 0 && r.choang <= 0 && !r.chet; };

  P.raQuyetDinh = function (r, dt) {
    var yc = this.yeuCau[r.ben];
    if (yc.ult) { yc.ult = false; if (this.coTheUlt(r)) this.dungUlt(r); }
    if (yc.pk) { yc.pk = false; if (this.coThePK(r)) this.dungPK(r); }
    if (!this.auto[r.ben]) return;

    var e = this.r[1 - r.ben], g = this.khoangCach(), tl = r.hp / r.cs.mauToiDa;
    var eDangUlt = e.napPhao > 0 || e.tenLuaCon > 0 || e.quaTai > 0;
    if (this.coTheUlt(r)) {
      var u = r.cs.loi.ult, dung = false;
      if (u === 'hoiphuc') dung = tl < CB.AI_HOI_MAU_DUOI;
      else if (u === 'lachan') dung = eDangUlt || e.nl >= 95 || tl < 0.7;
      else if (u === 'quatai') dung = g <= r.tamMax + 30;
      else dung = e.batTu <= 0 && e.lachan <= 0 && e.khien <= 0.3;
      if (dung) this.dungUlt(r);
    }
    if (this.coThePK(r)) {
      var k = r.cs.pk.kieu, d2 = false;
      if (k === 'khien') d2 = eDangUlt || (tl < 0.6 && this.coDanToi(r));
      else if (k === 'sua') d2 = tl < 0.55;
      else if (k === 'min') d2 = g < 200;
      else if (k === 'khoi') d2 = g <= e.tamMax && (e.quaTai > 0 || tl < 0.8);
      else if (k === 'namcham') d2 = r.canChien && g > 120;
      else if (k === 'phanluc') d2 = r.canChien ? g > 170 : g < 50;
      else if (k === 'gai') d2 = g < 110 || eDangUlt;
      else if (k === 'tangtoc') d2 = g <= r.tamMax;
      if (d2) this.dungPK(r);
    }
  };
  P.coDanToi = function (r) {
    return this.dan.some(function (d) { return d.ben !== r.ben && Math.abs(d.x - r.x) < 220; });
  };

  P.dungUlt = function (r) {
    var e = this.r[1 - r.ben], U = CB.ULT, sm = r.cs.loi.sucManh, u = r.cs.loi.ult;
    r.nl = 0; r.tk.ult++;
    this.sk.push({ loai: 'ult', ben: r.ben, ult: u, x: r.x });
    if (u === 'quatai') r.quaTai = U.quatai.giay;
    else if (u === 'tenlua') { r.tenLuaCon = U.tenlua.so; r.tenLuaHen = 0; }
    else if (u === 'emp') {
      this.trung(r, e, U.emp.satThuong * sm, 'dien', { khongNe: true, laUlt: true });
      if (e.batTu <= 0 && e.lachan <= 0) { e.choang = U.emp.choang; }
      this.sk.push({ loai: 'emp', ben: r.ben, x: e.x });
    }
    else if (u === 'hoiphuc') {
      r.hp = Math.min(r.cs.mauToiDa, r.hp + r.cs.mauToiDa * U.hoiphuc.tiLe);
      r.chay.t = 0;
      this.sk.push({ loai: 'hoi', ben: r.ben, x: r.x, d: r.cs.mauToiDa * U.hoiphuc.tiLe });
    }
    else if (u === 'sieupao') { r.napPhao = U.sieupao.nap; }
    else if (u === 'lachan') { r.lachan = U.lachan.giay; r.batTu = U.lachan.giay; }
  };

  P.dungPK = function (r) {
    var e = this.r[1 - r.ben], K = CB.PK, pk = r.cs.pk;
    r.pkCd = pk.hoi; r.tk.pk++;
    this.sk.push({ loai: 'pk', ben: r.ben, kieu: pk.kieu, x: r.x });
    switch (pk.kieu) {
      case 'khien': r.khien = K.khien.giay; break;
      case 'sua':
        r.hp = Math.min(r.cs.mauToiDa, r.hp + r.cs.mauToiDa * K.sua.tiLe);
        this.sk.push({ loai: 'hoi', ben: r.ben, x: r.x, d: r.cs.mauToiDa * K.sua.tiLe });
        break;
      case 'min':
        var g = this.khoangCach();
        var mx = g < 220 ? e.x : r.x + r.huong * (r.hw + g * 0.5);
        this.min.push({ x: mx, ben: r.ben, t: 8, st: K.min.satThuong * pk.sucManh, no: false });
        break;
      case 'khoi': e.biKhoi = K.khoi.giay; break;
      case 'namcham':
        var dich = r.x + r.huong * (r.hw + e.hw + 6);
        e.vx = (dich - e.x) * 6;
        if (e.batTu <= 0) e.choang = Math.max(e.choang, K.namcham.choang);
        break;
      case 'phanluc':
        var dir = r.canChien ? r.huong : -r.huong;
        var qd = r.canChien ? Math.max(0, this.khoangCach() - 5) : K.phanluc.quangDuong;
        r.vx = dir * qd * 6;
        r.luot = K.phanluc.batTu;
        break;
      case 'gai': r.gai = K.gai.giay; break;
      case 'tangtoc': r.tangToc = K.tangtoc.giay; break;
    }
  };

  /* ---------------- Di chuyển ---------------- */
  P.diChuyen = function (r, dt) {
    var e = this.r[1 - r.ben], g = this.khoangCach();
    var v = 0;
    if (r.choang <= 0 && r.napPhao <= 0 && !r.chet) {
      if (g > r.khoangMuon + 12) v = r.cs.tocDo * r.huong;
      else if (!r.canChien && g < r.khoangMuon - 30) {
        var lui = -r.huong;
        var mep = lui < 0 ? r.x - r.hw - CB.DAU_TRUONG_TRAI : CB.DAU_TRUONG_PHAI - (r.x + r.hw);
        if (mep > 10) v = lui * r.cs.tocDo * 0.8;
      }
    }
    r.x += (v + r.vx) * dt;
    r.vx *= Math.exp(-6 * dt);
    if (Math.abs(r.vx) < 2) r.vx = 0;
    r.anim.dangDi = v !== 0 ? 1 : 0;
    r.anim.di += Math.abs(v) * dt * 0.06 * (v * r.huong >= 0 ? 1 : -1);
    // tường
    r.x = Math.max(CB.DAU_TRUONG_TRAI + r.hw, Math.min(CB.DAU_TRUONG_PHAI - r.hw, r.x));
  };

  P.tachRa = function () {
    var a = this.r[0], b = this.r[1];
    var g = this.khoangCach();
    if (g < 0) {
      var d = -g / 2 + 0.01, s = a.x <= b.x ? 1 : -1;
      a.x -= s * d; b.x += s * d;
      // dồn vào tường
      var L = CB.DAU_TRUONG_TRAI, R = CB.DAU_TRUONG_PHAI;
      [a, b].forEach(function (r) { r.x = Math.max(L + r.hw, Math.min(R - r.hw, r.x)); });
      g = this.khoangCach();
      if (g < 0) { if (a.x <= b.x) { if (a.x - a.hw <= L + 1) b.x -= g; else a.x += g; } else { if (b.x - b.hw <= L + 1) a.x -= g; else b.x += g; } }
    }
  };

  /* ---------------- Vũ khí ---------------- */
  P.danhVuKhi = function (r, dt) {
    if (r.chet) return;
    var e = this.r[1 - r.ben], g = this.khoangCach();
    var nhanh = (r.tangToc > 0 ? 1 / CB.PK.tangtoc.hoiChieu : 1) * (r.quaTai > 0 ? 1 / CB.ULT.quatai.hoiChieu : 1);
    for (var i = 0; i < r.cs.vuKhi.length; i++) {
      var w = r.cs.vuKhi[i], s = r.vk[i];
      if (r.choang > 0 || r.napPhao > 0) { s.chuanBi = 0; continue; }
      s.cd -= dt * nhanh;
      if (s.chuanBi > 0) {
        s.chuanBi -= dt;
        if (s.chuanBi <= 0) { s.chuanBi = 0; this.khaiHoa(r, e, w, i); }
        continue;
      }
      if (s.cd <= 0 && g <= w.tam) {
        s.cd = w.hoi;
        if (w.chuanBi > 0) {
          s.chuanBi = w.chuanBi;
          if (w.cach === 'can') r.anim.vung[w.tay] = w.chuanBi + 0.18;
          if (w.cach === 'tia') r.anim.nap[w.tay] = w.chuanBi;
        } else this.khaiHoa(r, e, w, i);
      }
    }
  };

  // Thực hiện một đòn của vũ khí w
  P.khaiHoa = function (r, e, w, i) {
    var g = this.khoangCach(), tay = w.tay;
    var o = { day: w.day, choang: w.choang, chayDps: w.he === 'lua' ? (w.st / w.hoi) * CB.CHAY_TI_LE : 0 };
    var nongY = tay === 0 ? 62 : 74;
    switch (w.cach) {
      case 'can':
        if (w.chuanBi <= 0.06) r.anim.vung[tay] = 0.2;
        if (g <= w.tam + 20) { o.canChien = true; this.trung(r, e, w.st, w.he, o); this.sk.push({ loai: 'cham', kieu: w.kieu, x: r.x + r.huong * r.hw, ben: r.ben }); }
        else this.sk.push({ loai: 'hut', ben: r.ben });
        break;
      case 'dan':
        r.anim.giat[tay] = 0.12;
        this.dan.push({ kieu: 'dan', ben: r.ben, x: r.x + r.huong * (r.hw + 30), y: nongY, vx: r.huong * w.tocDoDan, st: w.st, he: w.he, o: o, t: 0 });
        this.sk.push({ loai: 'ban', kieu: 'sung', ben: r.ben });
        break;
      case 'phao':
        r.anim.giat[tay] = 0.25;
        var T = Math.max(0.5, Math.min(1.1, g / 520));
        var dich = e.x;
        this.dan.push({ kieu: 'phao', ben: r.ben, x0: r.x + r.huong * (r.hw + 20), y0: nongY + 10, x1: dich, T: T, t: 0, x: r.x, y: nongY, st: w.st, he: w.he, o: o });
        this.sk.push({ loai: 'ban', kieu: 'phao', ben: r.ben });
        break;
      case 'phun':
        r.anim.phun[tay] = 0.2;
        if (g <= w.tam) { o.neNua = true; this.trung(r, e, w.st, w.he, o); }
        break;
      case 'set':
        r.anim.giat[tay] = 0.15;
        this.sk.push({ loai: 'set', ben: r.ben, x1: r.x + r.huong * (r.hw + 20), x2: e.x });
        o.neNua = true;
        this.trung(r, e, w.st, w.he, o);
        break;
      case 'tia':
        r.anim.giat[tay] = 0.2;
        this.sk.push({ loai: 'tia', ben: r.ben, x1: r.x + r.huong * (r.hw + 30), x2: e.x, y: nongY, he: w.he, lon: false });
        if (g <= w.tam + 30) { o.neNua = true; this.trung(r, e, w.st, w.he, o); }
        break;
      case 'tenlua':
        r.anim.giat[tay] = 0.2;
        var soQua = RDT.LK[w.id].bac >= 4 ? 4 : 3; // bầy tên lửa bậc 4 bắn 4 quả
        for (var k = 0; k < soQua; k++) {
          this.dan.push({ kieu: 'tenlua', ben: r.ben, x: r.x + r.huong * (r.hw + 10), y: nongY + 10 + k * 6, vx: r.huong * (120 + k * 40), vy: 160 + k * 50, st: w.st, he: w.he, o: o, t: -k * 0.12 });
        }
        this.sk.push({ loai: 'ban', kieu: 'tenlua', ben: r.ben });
        break;
    }
  };

  /* ---------------- Tuyệt chiêu kéo dài (Siêu Pháo, Mưa Tên Lửa) ---------------- */
  P.capNhatUlt = function (r, dt) {
    var e = this.r[1 - r.ben];
    if (r.napPhao > 0) {
      if (r.choang > 0) { r.napPhao = 0; return; }
      r.napPhao -= dt;
      if (r.napPhao <= 0) {
        r.napPhao = 0;
        this.sk.push({ loai: 'tia', ben: r.ben, x1: r.x + r.huong * (r.hw + 30), x2: e.x, y: 70, he: 'lua', lon: true });
        this.trung(r, e, CB.ULT.sieupao.satThuong * r.cs.loi.sucManh, 'lua', { khongNe: true, laUlt: true, day: 60 });
      }
    }
    if (r.tenLuaCon > 0) {
      r.tenLuaHen -= dt;
      if (r.tenLuaHen <= 0) {
        r.tenLuaHen = 0.12; r.tenLuaCon--;
        this.dan.push({ kieu: 'tenlua', ben: r.ben, x: r.x, y: 120, vx: -r.huong * 60 + (this.rnd() - 0.5) * 80, vy: 380 + this.rnd() * 120, st: CB.ULT.tenlua.satThuong * r.cs.loi.sucManh, he: 'lua', o: { neNua: true, laUlt: true }, t: 0, ult: true });
        this.sk.push({ loai: 'ban', kieu: 'tenlua', ben: r.ben });
      }
    }
  };

  /* ---------------- Đạn bay ---------------- */
  P.capNhatDan = function (dt) {
    var self = this, con = [];
    this.dan.forEach(function (d) {
      var e = self.r[1 - d.ben], a = self.r[d.ben];
      d.t += dt;
      var trungDich = false, bo = false;
      if (d.kieu === 'dan') {
        d.x += d.vx * dt;
        if (!e.chet && ((d.vx > 0 && d.x >= e.x - e.hw && d.x <= e.x + e.hw) || (d.vx < 0 && d.x <= e.x + e.hw && d.x >= e.x - e.hw))) trungDich = true;
        if (d.x < 0 || d.x > 1000) bo = true;
      } else if (d.kieu === 'phao') {
        var k = Math.min(1, d.t / d.T);
        d.x = d.x0 + (d.x1 - d.x0) * k;
        d.y = d.y0 + Math.sin(k * Math.PI) * (120 + Math.abs(d.x1 - d.x0) * 0.25) - k * (d.y0 - 30);
        if (k >= 1) {
          bo = true;
          self.sk.push({ loai: 'no', x: d.x, y: 30, lon: false, he: d.he });
          if (!e.chet && Math.abs(e.x - d.x1) <= e.hw + 45) trungDich = true;
        }
      } else if (d.kieu === 'tenlua') {
        if (d.t < 0) { d.x = a.x + a.huong * (a.hw + 10); con.push(d); return; }
        // bay lên rồi lao về phía đối thủ
        var tx = e.x, ty = 70;
        var ax = (tx - d.x) * 6 - d.vx * 1.6, ay = (ty - d.y) * 5 - d.vy * 1.4;
        if (d.t < 0.35) ay = -200;
        d.vx += ax * dt; d.vy += ay * dt;
        d.x += d.vx * dt; d.y += d.vy * dt;
        if (d.y < 10) d.y = 10;
        if (!e.chet && Math.abs(d.x - e.x) < e.hw && d.y < 150) trungDich = true;
        if (d.t > 3.5) bo = true;
      }
      if (trungDich && !self.ketThuc) {
        bo = true;
        self.trung(a, e, d.st, d.he, d.o || {});
        if (d.kieu !== 'phao') self.sk.push({ loai: 'no', x: d.x, y: d.y, lon: d.kieu === 'tenlua', he: d.he, nho: d.kieu === 'dan' });
      } else if (trungDich) bo = true;
      if (!bo) con.push(d);
    });
    this.dan = con;
  };

  P.capNhatMin = function (dt) {
    var self = this;
    this.min = this.min.filter(function (m) {
      m.t -= dt;
      var e = self.r[1 - m.ben], a = self.r[m.ben];
      if (!e.chet && Math.abs(e.x - m.x) < e.hw + 8) {
        self.trung(a, e, m.st, 'giap', { khongNe: true, day: 40 });
        self.sk.push({ loai: 'no', x: m.x, y: 20, lon: true, he: 'giap' });
        return false;
      }
      return m.t > 0;
    });
  };

  /* ---------------- Gây sát thương ---------------- */
  RDT.nhanHe = function (heDanh, heThu) {
    if (RDT.KHAC[heDanh] === heThu) return CB.KHAC_CHE_MANH;
    if (RDT.KHAC[heThu] === heDanh) return CB.KHAC_CHE_YEU;
    return 1;
  };

  P.trung = function (a, e, st, he, o) {
    if (e.chet || this.ketThuc) return;
    o = o || {};
    // Bất tử (Lá Chắn Thép / lướt)
    if (e.luot > 0) { this.sk.push({ loai: 'ne', ben: e.ben, x: e.x }); return; }
    if (e.batTu > 0) {
      this.sk.push({ loai: 'chan', ben: e.ben, x: e.x });
      if (e.lachan > 0 && !o.phanXa) {
        var dPx = st * (1 - a.cs.giap) * CB.ULT.lachan.phanDon;
        a.hp -= dPx;
        this.sk.push({ loai: 'trung', ben: a.ben, x: a.x, d: dPx, crit: false, nhan: 1, he: he });
      }
      return;
    }
    // Né
    if (!o.khongNe) {
      var ne = e.cs.ne * (o.neNua ? 0.5 : 1) - a.cs.chinhXac + (a.biKhoi > 0 ? CB.PK.khoi.truot : 0);
      if (this.rnd() < ne) { e.anim.ne = 0.35; this.sk.push({ loai: 'ne', ben: e.ben, x: e.x }); return; }
    }
    var nhan = RDT.nhanHe(he, e.cs.he);
    var crit = !o.laUlt && this.rnd() < a.cs.chiMang;
    var d = st * nhan * (crit ? CB.CHI_MANG_NHAN : 1) * (1 - e.cs.giap) * this.kichTinh();
    if (a.quaTai > 0) d *= CB.ULT.quatai.satThuong;
    if (e.khien > 0) d *= 1 - CB.PK.khien.chan;
    e.hp -= d;
    // loé sáng khi trúng đòn đáng kể (tia lửa nhỏ liên tục thì không loé để khỏi nhấp nháy)
    e.anim.trung = (crit || d > e.cs.mauToiDa * 0.02) ? 0.12 : Math.max(e.anim.trung, 0.03);
    a.tk.st += d;
    if (nhan > 1) a.tk.khacHe = true;
    this.sk.push({ loai: 'trung', ben: e.ben, x: e.x, d: d, crit: crit, nhan: nhan, he: he, ult: !!o.laUlt });
    // Giáp gai dội lại
    if (e.gai > 0 && !o.phanXa) {
      var dg = d * CB.PK.gai.phanDon;
      a.hp -= dg;
      this.sk.push({ loai: 'trung', ben: a.ben, x: a.x, d: dg, crit: false, nhan: 1, he: 'giap' });
    }
    // Cháy
    if (o.chayDps > 0) { e.chay.dps = e.chay.t > 0 ? Math.max(e.chay.dps, o.chayDps) : o.chayDps; e.chay.t = CB.CHAY_GIAY; }
    // Choáng
    if (o.choang > 0 && e.mienChoang <= 0 && e.choang <= 0 && this.rnd() < o.choang) {
      e.choang = CB.CHOANG_GIAY;
      this.sk.push({ loai: 'choang', ben: e.ben, x: e.x });
    }
    // Đẩy lùi (chân xích không bị đẩy)
    if (o.day && e.cs.kieuChan !== 'xich') e.vx += a.huong * o.day * 6;
    // Năng lượng
    a.nl = Math.min(CB.NANG_LUONG_TOI_DA, a.nl + CB.NL_KHI_DANH * d / e.cs.mauToiDa);
    e.nl = Math.min(CB.NANG_LUONG_TOI_DA, e.nl + CB.NL_KHI_BI_DANH * d / e.cs.mauToiDa);
  };

  /* ---------------- Kết thúc ---------------- */
  P.kiemTraKetThuc = function () {
    var a = this.r[0], b = this.r[1];
    var aChet = a.hp <= 0, bChet = b.hp <= 0;
    var thang = -1;
    if (aChet || bChet) {
      if (aChet && bChet) thang = a.hp / a.cs.mauToiDa >= b.hp / b.cs.mauToiDa ? 0 : 1;
      else thang = aChet ? 1 : 0;
    } else if (this.t >= CB.GIAY_TOI_DA) {
      thang = a.hp / a.cs.mauToiDa >= b.hp / b.cs.mauToiDa ? 0 : 1;
    }
    if (thang < 0) return;
    var thua = this.r[1 - thang];
    thua.chet = true; thua.hp = Math.max(0, thua.hp);
    this.r[thang].hp = Math.max(1, this.r[thang].hp);
    this.ketThuc = { thang: thang, giay: this.t, hetGio: !aChet && !bChet };
    this.sk.push({ loai: 'chet', ben: thua.ben, x: thua.x });
  };

  // Kết quả cho người chơi (bên 0)
  P.ketQua = function () {
    var a = this.r[0], b = this.r[1];
    return {
      thang: this.ketThuc.thang === 0,
      tiLeMau: Math.max(0, a.hp / a.cs.mauToiDa),
      tiLeMauDich: Math.max(0, b.hp / b.cs.mauToiDa),
      giay: this.t,
      khacHe: a.tk.khacHe,
      ult: a.tk.ult, pk: a.tk.pk, st: a.tk.st
    };
  };

  /* Mô phỏng nhanh cả trận (dùng cho thử nghiệm cân bằng) */
  RDT.moPhongNhanh = function (csA, csB, tuyChon) {
    var t = new RDT.TranDau(csA, csB, tuyChon);
    var n = 0;
    while (!t.ketThuc && n < 60 * 200) { t.buoc(BUOC); t.sk.length = 0; n++; }
    return t.ketQua();
  };
})();
