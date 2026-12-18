/* =====================================================================
 * MÀN CHƠI — nhận thao tác, chạy hoạt ảnh (đổi chỗ, nổ, rơi), hiệu ứng
 * (tia sọc, vụ nổ, ong bay, hạt bụi, rung màn hình) và vẽ bàn cờ.
 * Logic thuần nằm ở logic.js; file này chỉ điều phối và vẽ.
 * ===================================================================== */
(function (G) {
  'use strict';
  var CB = G.CB, HV = G.HV, QUA = G.QUA, AM = G.AM;

  function Choi(app, soMan, tuyChon) {
    this.app = app;
    this.soMan = soMan;
    this.level = G.layMan(soMan);
    tuyChon = tuyChon || {};
    var moves = G.soLuot(this.level, app.luu.caiDat.doKho);
    this.board = new G.Board(this.level, { moves: moves });
    this.movesBanDau = moves;
    this.trangThai = 'vao';
    this.tg = 0;               // đồng hồ trạng thái
    this.t = 0;
    this.chon = null;          // ô đang chọn [r,c]
    this.keo = null;           // đang kéo
    this.congCu = null;        // trợ giúp đang dùng
    this.doiChoCC = null;      // ô đầu tiên khi dùng găng đổi chỗ
    this.hieuUng = [];         // hiệu ứng (ghost, tia, vòng nổ, chữ điểm...)
    this.hat = [];             // hạt bụi
    this.bay = [];             // vật bay về ô mục tiêu
    this.rung = 0;
    this.choNghi = 0;          // thời gian đứng yên (cho gợi ý)
    this.goiY = null;
    this.ketQua = null;
    this.thuongXu = 0;
    this.lanMuaLuot = 0;
    this.tre = {};             // độ trễ hiệu ứng theo ô (ong bay tới)
    this.flash = 0;
    this.ketThucBao = false;
    this.khoiDau = !!tuyChon.khoiDau;
    this._topRow = [];
    for (var c = 0; c < this.board.cols; c++) {
      var tr = -1;
      for (var r = 0; r < this.board.rows; r++) if (this.board.cells[r][c].ex) { tr = r; break; }
      this._topRow.push(tr);
    }
    // vị trí hiển thị ban đầu: quả rơi từ trên xuống khi vào màn
    var self = this;
    this._moiQuan(function (p, r, c) { p.vx = c; p.vy = r - self.board.rows - 1 - (self.board.rows - r) * 0.15; p.vel = 0; });
  }
  var P = Choi.prototype;

  P._moiQuan = function (fn) {
    var b = this.board;
    for (var r = 0; r < b.rows; r++) for (var c = 0; c < b.cols; c++) {
      var p = b.cells[r][c].p; if (p) fn(p, r, c);
    }
  };

  // ================= BỐ CỤC =================
  P.boCuc = function (rect) {
    var b = this.board;
    var S = Math.floor(Math.min(rect.w / (b.cols + 0.5), rect.h / (b.rows + 0.5))); // chừa chỗ cho viền lá
    S = Math.max(20, Math.min(S, 96));
    this.S = S;
    this.ox = Math.round(rect.x + (rect.w - S * b.cols) / 2);
    this.oy = Math.round(rect.y + (rect.h - S * b.rows) / 2);
    this.banCache = null;
    var dpr = this.app.dpr;
    HV.xoaCache(Math.round(S * dpr));
  };

  // nền bàn cờ vẽ sẵn: ô sáng/tối xen kẽ, viền phát sáng
  P._veBanCache = function () {
    var b = this.board, S = this.S, dpr = this.app.dpr, pad = Math.round(S * 0.6);
    var cv = document.createElement('canvas');
    cv.width = Math.ceil((S * b.cols + pad * 2) * dpr); cv.height = Math.ceil((S * b.rows + pad * 2) * dpr);
    var g = cv.getContext('2d');
    g.scale(dpr, dpr); g.translate(pad, pad);
    var r, c;
    function moi(fn) { for (r = 0; r < b.rows; r++) for (c = 0; c < b.cols; c++) if (b.cells[r][c].ex) fn(r, c); }
    function ex(rr, cc) { return b.inside(rr, cc); }
    // bóng đổ của cả bàn
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.4)'; g.shadowBlur = S * 0.4; g.shadowOffsetY = S * 0.12;
    g.fillStyle = '#2f5a24';
    moi(function (r, c) { HV.oVuong(g, c * S - S * 0.17, r * S - S * 0.17, S * 1.34, S * 1.34, S * 0.3); g.fill(); });
    g.restore();
    // viền nhiều lớp: lá xanh đậm → xanh tươi (đổ khối) → kem sáng
    g.fillStyle = '#2f5a24';
    moi(function (r, c) { HV.oVuong(g, c * S - S * 0.17, r * S - S * 0.17, S * 1.34, S * 1.34, S * 0.3); g.fill(); });
    var grV = g.createLinearGradient(0, -S * 0.2, 0, b.rows * S + S * 0.2);
    grV.addColorStop(0, '#9ccc65'); grV.addColorStop(1, '#558b2f');
    g.fillStyle = grV;
    moi(function (r, c) { HV.oVuong(g, c * S - S * 0.13, r * S - S * 0.15, S * 1.26, S * 1.26, S * 0.27); g.fill(); });
    g.fillStyle = '#fff8e1';
    moi(function (r, c) { HV.oVuong(g, c * S - S * 0.06, r * S - S * 0.06, S * 1.12, S * 1.12, S * 0.2); g.fill(); });
    // ô: sáng/tối xen kẽ, có cạnh sáng phía trên và bóng phía dưới
    moi(function (r, c) {
      var gr = g.createLinearGradient(0, r * S, 0, r * S + S);
      var sang = (r + c) % 2 === 0;
      gr.addColorStop(0, sang ? 'rgba(241,251,232,1)' : 'rgba(219,240,208,1)');
      gr.addColorStop(1, sang ? 'rgba(222,241,208,1)' : 'rgba(198,227,188,1)');
      g.fillStyle = gr;
      HV.oVuong(g, c * S + S * 0.03, r * S + S * 0.03, S * 0.94, S * 0.94, S * 0.16); g.fill();
      g.fillStyle = 'rgba(255,255,255,0.55)';
      HV.oVuong(g, c * S + S * 0.08, r * S + S * 0.06, S * 0.84, S * 0.1, S * 0.05); g.fill();
      g.fillStyle = 'rgba(60,110,40,0.12)';
      HV.oVuong(g, c * S + S * 0.06, r * S + S * 0.84, S * 0.88, S * 0.1, S * 0.05); g.fill();
    });
    // chùm lá + hoa ở các góc lồi của bàn
    var dem = 0;
    moi(function (r, c) {
      var goc = [];
      if (!ex(r - 1, c) && !ex(r, c - 1) && !ex(r - 1, c - 1)) goc.push([c * S - S * 0.12, r * S - S * 0.12, -2.4]);
      if (!ex(r - 1, c) && !ex(r, c + 1) && !ex(r - 1, c + 1)) goc.push([c * S + S * 1.12, r * S - S * 0.12, -0.7]);
      if (!ex(r + 1, c) && !ex(r, c - 1) && !ex(r + 1, c - 1)) goc.push([c * S - S * 0.12, r * S + S * 1.12, 2.4]);
      if (!ex(r + 1, c) && !ex(r, c + 1) && !ex(r + 1, c + 1)) goc.push([c * S + S * 1.12, r * S + S * 1.12, 0.7]);
      goc.forEach(function (q) {
        if (dem++ > 14) return;
        HV.la(g, q[0], q[1], S * 0.42, q[2] - 0.5, '#8bc34a');
        HV.la(g, q[0], q[1], S * 0.38, q[2] + 0.5, '#7cb342');
        var mau = ['#ff8fab', '#fff176', '#ffffff', '#ffb74d'][(r * 3 + c) % 4];
        g.fillStyle = mau;
        for (var k = 0; k < 5; k++) { var a = k * 1.2566; HV.tron(g, q[0] + Math.cos(a) * S * 0.07, q[1] + Math.sin(a) * S * 0.07, S * 0.06); g.fill(); }
        g.fillStyle = '#ffca28'; HV.tron(g, q[0], q[1], S * 0.045); g.fill();
      });
    });
    // mũi tên chỗ thu hạt dẻ
    if (b.seedsNeed > 0) {
      for (c = 0; c < b.cols; c++) {
        var br = -1;
        for (r = b.rows - 1; r >= 0; r--) if (b.cells[r][c].ex) { br = r; break; }
        if (br < 0) continue;
        var x = c * S + S / 2, y = br * S + S * 1.02;
        g.fillStyle = '#8d5524';
        g.beginPath(); g.moveTo(x - S * 0.16, y); g.lineTo(x + S * 0.16, y); g.lineTo(x, y + S * 0.16); g.closePath(); g.fill();
      }
    }
    this.banCache = { cv: cv, pad: pad };
  };

  // ================= ĐIỀU KHIỂN =================
  P.oTai = function (x, y) {
    var c = Math.floor((x - this.ox) / this.S), r = Math.floor((y - this.oy) / this.S);
    if (!this.board.inside(r, c)) return null;
    return [r, c];
  };
  P.coTheBam = function () { return this.trangThai === 'cho'; };

  P.nhan = function (x, y) {
    this.choNghi = 0; this.goiY = null;
    if (!this.coTheBam()) return;
    var o = this.oTai(x, y);
    if (!o) { this.chon = null; return; }
    if (this.congCu) { this._dungCongCu(o); return; }
    this.keo = { o: o, x: x, y: y, da: false };
    if (this.chon && Math.abs(this.chon[0] - o[0]) + Math.abs(this.chon[1] - o[1]) === 1) {
      var a = this.chon; this.chon = null; this.keo = null;
      this._batDauDoi(a, o);
      return;
    }
    this.chon = o;
    AM.nut();
  };
  P.keoDi = function (x, y) {
    if (!this.keo || this.keo.da || !this.coTheBam()) return;
    var dx = x - this.keo.x, dy = y - this.keo.y, nguong = this.S * 0.32;
    if (Math.abs(dx) < nguong && Math.abs(dy) < nguong) return;
    var o = this.keo.o, d;
    if (Math.abs(dx) > Math.abs(dy)) d = [o[0], o[1] + (dx > 0 ? 1 : -1)];
    else d = [o[0] + (dy > 0 ? 1 : -1), o[1]];
    this.keo.da = true; this.chon = null;
    this._batDauDoi(o, d);
  };
  P.tha = function () { this.keo = null; };

  P._batDauDoi = function (a, b, mien) {
    if (!this.board.canSwap(a[0], a[1], b[0], b[1])) { if (this.board.inside(b[0], b[1])) AM.sai(); return; }
    this.doi = { a: a, b: b, pa: this.board.cells[a[0]][a[1]].p, pb: this.board.cells[b[0]][b[1]].p, mien: !!mien };
    this.trangThai = 'doi'; this.tg = 0;
    AM.doiCho();
  };

  P.chonCongCu = function (ten) {
    if (this.trangThai !== 'cho') return false;
    if (this.congCu === ten) { this.congCu = null; this.doiChoCC = null; return false; }
    this.congCu = ten; this.doiChoCC = null; this.chon = null;
    return true;
  };

  P._dungCongCu = function (o) {
    var ten = this.congCu, app = this.app;
    if (ten === 'doiCho') {
      if (!this.doiChoCC) { this.doiChoCC = o; this.chon = o; return; }
      var a = this.doiChoCC;
      if (Math.abs(a[0] - o[0]) + Math.abs(a[1] - o[1]) !== 1 || !this.board.canSwap(a[0], a[1], o[0], o[1])) { this.doiChoCC = o; this.chon = o; return; }
      this.doiChoCC = null; this.chon = null; this.congCu = null;
      app.truTroGiup('doiCho');
      this._batDauDoi(a, o, true);
      return;
    }
    var ok = this.board.useTool(ten, o[0], o[1]);
    if (!ok) { AM.sai(); return; }
    this.congCu = null;
    app.truTroGiup(ten);
    this._xuLySuKien();
    this.trangThai = 'pha'; this.tg = 0; this.sauPha = 'roi';
  };

  P.goiYNgay = function () {
    if (this.trangThai !== 'cho') return;
    this.goiY = this.board.hintMove();
    this.choNghi = 0;
  };

  // ================= VÒNG CẬP NHẬT =================
  P.capNhat = function (dt) {
    this.t += dt; this.tg += dt;
    var b = this.board;
    this._capNhatViTri(dt);
    this._capNhatHieuUng(dt);
    this.rung = Math.max(0, this.rung - dt * 2.2);
    this.flash = Math.max(0, this.flash - dt * 2);

    switch (this.trangThai) {
      case 'vao':
        if (!this._dangChay() && this.tg > 0.3) {
          if (this.khoiDau) {
            this.khoiDau = false;
            var a = b.makeRandomSpecial('bomb'), c2 = b.makeRandomSpecial(Math.random() < 0.5 ? 'rowS' : 'colS');
            [a, c2].forEach(function (rc) { if (rc) { var p = b.cells[rc[0]][rc[1]].p; p.born = this.t; this._vongSang(rc[0], rc[1], '#fff59d'); } }, this);
            AM.dacBiet();
          }
          this.trangThai = 'cho'; this.tg = 0;
          this.app.batDauChoi && this.app.batDauChoi();
        }
        break;
      case 'cho':
        this.choNghi += dt;
        if (!this.goiY && this.choNghi > CB.GIAY_TU_GOI_Y) this.goiY = b.hintMove();
        break;
      case 'doi':
        if (this.tg >= CB.THOI_GIAN_DOI_CHO) {
          var d = this.doi;
          var ok = b.trySwap(d.a[0], d.a[1], d.b[0], d.b[1], d.mien);
          if (!ok) { this.trangThai = 'doiLai'; this.tg = 0; AM.sai(); break; }
          // đặt vị trí hiển thị theo ô mới
          [d.pa, d.pb].forEach(function (p) {
            for (var r = 0; r < b.rows; r++) for (var c = 0; c < b.cols; c++) if (b.cells[r][c].p === p) { p.vx = c; p.vy = r; p.vel = 0; }
          });
          this.doi = null;
          this.app.capNhatHud();
          this._xuLySuKien();
          this.trangThai = 'pha'; this.tg = 0; this.sauPha = 'roi';
        }
        break;
      case 'doiLai':
        if (this.tg >= CB.THOI_GIAN_DOI_CHO * 1.6) { this.doi = null; this.trangThai = 'cho'; this.tg = 0; }
        break;
      case 'pha':
        if (this.tg >= CB.THOI_GIAN_NO + this._treToiDa()) {
          this.tre = {};
          b.settle();
          this._xuLySuKien();
          this.trangThai = 'roi'; this.tg = 0;
        }
        break;
      case 'roi':
        if (!this._dangChay() && this.tg > 0.05) {
          if (b.cascadeStep()) {
            this._xuLySuKien();
            this.trangThai = 'pha'; this.tg = 0;
          } else if (this.dangThuong) {
            this._buocThuong();
          } else {
            var kq = b.endTurn();
            this._xuLySuKien();
            this.app.capNhatHud();
            if (kq === 'win') this._batDauThuong();
            else if (kq === 'lose') { this.trangThai = 'thua'; this.tg = 0; }
            else { this.trangThai = 'cho'; this.tg = 0; this.choNghi = 0; }
          }
        }
        break;
      case 'thuong':
        if (this.tg > 0.16) { this.tg = 0; this._buocThuong(); }
        break;
      case 'thua':
        if (this.tg > 0.7 && !this.ketThucBao) { this.ketThucBao = true; this.app.ketThuc(false, this); }
        break;
      case 'thang':
        if (this.tg > 0.6 && !this.ketThucBao) { this.ketThucBao = true; this.app.ketThuc(true, this); }
        break;
    }
  };

  // ---------- giai đoạn thưởng "Vườn Bội Thu" ----------
  P._batDauThuong = function () {
    this.dangThuong = true;
    this.luotDu = this.board.moves;
    this.thuongXu = CB.XU_QUA_MAN + this.luotDu * CB.XU_MOI_LUOT_DU;
    this.trangThai = 'thuong'; this.tg = 0;
    this.chuLon('Vườn Bội Thu!', '#ffeb3b');
    AM.thang();
  };
  P._buocThuong = function () {
    var b = this.board;
    if (b.moves > 0) {
      var rc = b.makeRandomSpecial(Math.random() < 0.5 ? 'rowS' : 'colS');
      b.moves--;
      b.score += CB.DIEM_LUOT_THUA;
      this.app.capNhatHud();
      if (rc) { var p = b.cells[rc[0]][rc[1]].p; p.born = this.t; this._vongSang(rc[0], rc[1], '#ffffff'); AM.xu(); }
      this.trangThai = 'thuong'; this.tg = 0;
      return;
    }
    if (b.bonusActivate()) {
      this._xuLySuKien();
      this.app.capNhatHud();
      this.trangThai = 'pha'; this.tg = 0;
      return;
    }
    this.dangThuong = false;
    this.trangThai = 'thang'; this.tg = 0;
  };

  // mua thêm lượt sau khi thua
  P.themLuot = function (n) {
    var b = this.board;
    b.moves += n;
    b.lost = null;
    // đặt lại đồng hồ quả hẹn giờ
    this._moiQuan(function (p) {
      if (p.tmOut) { p.tm = 5; p.tmOut = 0; }
      else if (p.tm > 0 && p.tm < 5) p.tm = 5;
    });
    this.trangThai = 'cho'; this.tg = 0; this.ketThucBao = false;
    if (!b.hasValidMove()) { b.shuffle(); this._xuLySuKien(); }
    this.app.capNhatHud();
  };

  // ================= VỊ TRÍ HIỂN THỊ =================
  P._capNhatViTri = function (dt) {
    var b = this.board, gmax = CB.TOC_DO_ROI_TOI_DA, ga = CB.TOC_DO_ROI;
    for (var r = 0; r < b.rows; r++) for (var c = 0; c < b.cols; c++) {
      var p = b.cells[r][c].p;
      if (!p) continue;
      if (p.vx == null) {
        if (p.spawnOff) { p.vx = c; p.vy = this._topRow[c] - p.spawnOff; p.vel = 0; p.spawnOff = 0; }
        else { p.vx = c; p.vy = r; p.vel = 0; }
      }
      if (p.tw) { // di chuyển đều (xáo trộn)
        var dx = c - p.vx, dy = r - p.vy, d = Math.hypot(dx, dy), sp = 7 * dt;
        if (d <= sp) { p.vx = c; p.vy = r; p.tw = false; } else { p.vx += dx / d * sp; p.vy += dy / d * sp; }
        continue;
      }
      if (p.vy < r) {
        p.vel = Math.min(gmax, (p.vel || 0) + ga * dt);
        p.vy += p.vel * dt;
        if (p.vy >= r) { p.vy = r; if (p.vel > 4) p.nay = this.t; p.vel = 0; }
      } else if (p.vy > r) {
        p.vy = Math.max(r, p.vy - 9 * dt);
      }
      if (p.vx !== c) {
        var s = 8 * dt;
        p.vx = Math.abs(c - p.vx) <= s ? c : p.vx + Math.sign(c - p.vx) * s;
      }
    }
  };
  P._dangChay = function () {
    var b = this.board;
    for (var r = 0; r < b.rows; r++) for (var c = 0; c < b.cols; c++) {
      var p = b.cells[r][c].p;
      if (p && (p.vx !== c || p.vy !== r)) return true;
    }
    return false;
  };
  P._treToiDa = function () { var m = 0; for (var k in this.tre) m = Math.max(m, this.tre[k]); return m; };

  // ================= SỰ KIỆN TỪ LOGIC → HIỆU ỨNG =================
  P._xuLySuKien = function () {
    var b = this.board, ev = b.events, self = this, S = this.S;
    b.events = [];
    var tong = 0, sx = 0, sy = 0, n = 0, coPop = false;
    ev.forEach(function (e) {
      var key = e.r * 64 + e.c, tre = self.tre[key] || 0;
      switch (e.t) {
        case 'pop':
          coPop = true;
          self.hieuUng.push({ k: 'ghost', p: e.p, x: e.c, y: e.r, t: -tre, life: CB.THOI_GIAN_NO });
          self._bui(e.r, e.c, QUA[e.p.c] ? QUA[e.p.c].mau : '#fff', 6, tre);
          tong += e.pts; sx += e.c; sy += e.r; n++;
          self._bayVeMucTieu('color', e.p.c, e.r, e.c, e.p, tre);
          break;
        case 'merge':
          e.cells.forEach(function (rc) { if (rc[0] !== e.r || rc[1] !== e.c) self._bui(rc[0], rc[1], QUA[e.p.c].sang, 3, 0); });
          self.hieuUng.push({ k: 'ghost', p: e.p, x: e.c, y: e.r, t: 0, life: CB.THOI_GIAN_NO });
          self._bayVeMucTieu('color', e.p.c, e.r, e.c, e.p, 0);
          break;
        case 'create':
          e.p.born = self.t + 0.05; e.p.vx = e.c; e.p.vy = e.r; e.p.vel = 0;
          self._vongSang(e.r, e.c, QUA[e.p.c].sang);
          self._bui(e.r, e.c, '#fffde7', 8, 0, false, true);
          AM.dacBiet();
          break;
        case 'line':
          self.hieuUng.push({ k: 'tia', dir: e.dir, r: e.r, c: e.c, t: -tre, life: 0.4, mau: e.color >= 0 ? QUA[e.color].sang : '#fff', rong: e.wide });
          self.rung = Math.max(self.rung, 0.25);
          AM.soc();
          break;
        case 'boom':
          self.hieuUng.push({ k: 'no', r: e.r, c: e.c, rad: e.rad, t: -tre, life: 0.45, mau: e.color >= 0 ? QUA[e.color].sang : '#fff' });
          self._bui(e.r, e.c, '#fff59d', 12, tre, false, true);
          self.rung = Math.max(self.rung, e.rad > 3 ? 0.7 : 0.4);
          self.flash = Math.max(self.flash, e.rad > 3 ? 0.35 : 0.15);
          AM.no();
          break;
        case 'rainbow':
          self.hieuUng.push({ k: 'cauvong', r: e.r, c: e.c, t: 0, life: 0.6, mau: QUA[e.color] ? QUA[e.color].mau : '#fff' });
          self.rung = Math.max(self.rung, 0.4);
          AM.cauVong();
          break;
        case 'flash':
          self.flash = 0.8; self.rung = 1;
          AM.cauVong(); AM.no();
          break;
        case 'bee':
          var tk = e.tr * 64 + e.tc;
          self.tre[tk] = Math.max(self.tre[tk] || 0, tre + 0.35);
          self.hieuUng.push({ k: 'ong', x0: e.c, y0: e.r, x1: e.tc, y1: e.tr, t: -tre, life: 0.35, c: e.color });
          AM.ong();
          break;
        case 'blk':
          self._buiVatCan(e.k, e.r, e.c, tre);
          if (e.hp <= 0) self.hieuUng.push({ k: 'ghost', p: { k: e.k, hp: 1, c: -1, id: 0 }, x: e.c, y: e.r, t: -tre, life: CB.THOI_GIAN_NO });
          else { var bp = b.cells[e.r][e.c].p; if (bp) bp.nay = self.t + tre; }
          self._bayVeMucTieu(e.k, -1, e.r, e.c, null, tre, e.hp > 0);
          AM.vo();
          break;
        case 'ice':
          self._bui(e.r, e.c, '#e1f5fe', 7, tre, true);
          if (e.ice <= 0) self._bayVeMucTieu('ice', -1, e.r, e.c, null, tre);
          AM.vo();
          break;
        case 'unlock':
          self._bui(e.r, e.c, '#7cb342', 6, tre, true);
          self._bayVeMucTieu('lock', -1, e.r, e.c, null, tre);
          AM.vo();
          break;
        case 'giftOpen':
          e.p.born = self.t + tre; e.p.vx = e.c; e.p.vy = e.r;
          for (var k = 0; k < 4; k++) self._bui(e.r, e.c, ['#ffd54f', '#ef5350', '#4fc3f7', '#aed581'][k], 4, tre, true);
          AM.dacBiet();
          break;
        case 'seed':
          self._bayVeMucTieu('seed', -1, e.r, e.c, e.p, 0);
          self.chuNho('+1 hạt dẻ', e.r, e.c, '#ffe0b2');
          AM.hat();
          break;
        case 'spawn':
          e.p.vx = e.c; e.p.vy = self._topRow[e.c] - e.off; e.p.vel = 0; e.p.spawnOff = 0;
          break;
        case 'mudGrow':
          var mp = b.cells[e.r][e.c].p; if (mp) mp.born = self.t;
          self._bui(e.r, e.c, '#6d4c41', 6, 0);
          break;
        case 'timerOut':
          self.flash = 0.6; self.rung = 1;
          self.hieuUng.push({ k: 'no', r: e.r, c: e.c, rad: 2, t: 0, life: 0.5, mau: '#ff5252' });
          AM.no();
          break;
        case 'shuffle':
          self._moiQuan(function (p) { p.tw = true; });
          self.chuLon('Xáo trộn!', '#ffffff');
          break;
        case 'tool':
          self.hieuUng.push({ k: 'congcu', tool: e.tool, r: e.r, c: e.c, t: 0, life: 0.5 });
          self.rung = Math.max(self.rung, 0.35);
          if (e.tool !== 'bua') self.hieuUng.push({ k: 'tia', dir: e.tool === 'caoHang' ? 'h' : 'v', r: e.r, c: e.c, t: 0, life: 0.45, mau: '#fff59d', rong: true });
          AM.no();
          break;
      }
    });
    if (coPop) {
      AM.pop(b.cascade);
      if (n) this.hieuUng.push({ k: 'diem', x: sx / n, y: sy / n, txt: '+' + tong, t: 0, life: 0.9, mau: '#fff' });
      if (b.cascade >= 2 && !this.dangThuong) {
        var chu = ['', '', 'Tuyệt!', 'Tuyệt vời!', 'Xuất sắc!', 'Thần kỳ!'][Math.min(5, b.cascade)];
        if (chu) this.chuLon(chu, ['#fff176', '#ffcc80', '#f48fb1', '#80deea'][b.cascade % 4]);
      }
    }
    this.app.capNhatHud();
  };

  // ================= HIỆU ỨNG =================
  P._bui = function (r, c, mau, n, tre, manh, sao) {
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2, v = 1.5 + Math.random() * 3;
      this.hat.push({ x: c + 0.5, y: r + 0.5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, t: -(tre || 0), life: 0.45 + Math.random() * 0.35, s: 0.05 + Math.random() * 0.07, m: mau, manh: manh, sao: sao, rot: Math.random() * 6 });
    }
    if (this.hat.length > 260) this.hat.splice(0, this.hat.length - 260);
  };
  P._buiVatCan = function (k, r, c, tre) {
    var mau = { crate: '#c48a4a', mud: '#6d4c41', stone: '#b0bec5', gift: '#ef5350' }[k] || '#fff';
    this._bui(r, c, mau, 7, tre, true);
  };
  P._vongSang = function (r, c, mau) {
    this.hieuUng.push({ k: 'vong', r: r, c: c, t: 0, life: 0.45, mau: mau });
  };
  P.chuLon = function (txt, mau) {
    this.hieuUng.push({ k: 'chuLon', txt: txt, t: 0, life: 1.3, mau: mau });
  };
  P.chuNho = function (txt, r, c, mau) {
    this.hieuUng.push({ k: 'diem', x: c, y: r, txt: txt, t: 0, life: 1, mau: mau });
  };
  // vật bay về biểu tượng mục tiêu trên HUD
  P._bayVeMucTieu = function (loai, mau, r, c, p, tre, chuaXong) {
    if (chuaXong) return;
    var b = this.board, idx = -1;
    b.goals.forEach(function (g, i) { if (g.t === loai && (loai !== 'color' || g.c === mau)) idx = i; });
    if (idx < 0 || this.bay.length > 24) return;
    var dich = this.app.viTriMucTieu ? this.app.viTriMucTieu(idx) : null;
    if (!dich) return;
    this.bay.push({ p: p || { k: loai === 'ice' ? 'ice' : loai === 'lock' ? 'f' : loai, c: mau >= 0 ? mau : 0, hp: 1, id: 0, sp: null }, loai: loai,
      x0: this.ox + (c + 0.5) * this.S, y0: this.oy + (r + 0.5) * this.S, x1: dich.x, y1: dich.y, t: -(tre || 0) - 0.12, life: 0.55 });
  };

  P._capNhatHieuUng = function (dt) {
    var i;
    for (i = this.hieuUng.length - 1; i >= 0; i--) { var h = this.hieuUng[i]; h.t += dt; if (h.t > h.life) this.hieuUng.splice(i, 1); }
    for (i = this.hat.length - 1; i >= 0; i--) {
      var p = this.hat[i]; p.t += dt;
      if (p.t < 0) continue;
      if (p.t > p.life) { this.hat.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; p.rot += dt * 8;
    }
    for (i = this.bay.length - 1; i >= 0; i--) { var f = this.bay[i]; f.t += dt; if (f.t > f.life) { this.bay.splice(i, 1); this.app.nayMucTieu && this.app.nayMucTieu(); } }
  };

  // ================= VẼ =================
  P.ve = function (g) {
    var b = this.board, S = this.S, t = this.t, self = this;
    if (!S) return;
    if (!this.banCache) this._veBanCache();
    g.save();
    if (this.rung > 0) {
      var m = this.rung * S * 0.12;
      g.translate((Math.random() - 0.5) * m, (Math.random() - 0.5) * m);
    }
    // ánh sáng: làm tối nhẹ xung quanh để bàn cờ nổi bật
    var bcx = this.ox + b.cols * S / 2, bcy = this.oy + b.rows * S / 2, rr0 = Math.hypot(b.cols, b.rows) * S * 0.5;
    var sg = g.createRadialGradient(bcx, bcy, rr0 * 0.9, bcx, bcy, rr0 * 1.9);
    sg.addColorStop(0, 'rgba(10,20,5,0)'); sg.addColorStop(1, 'rgba(10,20,5,' + (this.level.vung === 4 ? 0.45 : 0.22) + ')');
    g.fillStyle = sg; g.fillRect(-50, -50, this.app.W + 100, this.app.H + 100);
    var bc = this.banCache;
    g.drawImage(bc.cv, this.ox - bc.pad, this.oy - bc.pad, bc.cv.width / this.app.dpr, bc.cv.height / this.app.dpr);
    var ox = this.ox, oy = this.oy, r, c;
    // lớp băng
    for (r = 0; r < b.rows; r++) for (c = 0; c < b.cols; c++) {
      var cell = b.cells[r][c];
      if (cell.ex && cell.ice > 0) g.drawImage(HV.bangSprite(cell.ice, Math.round(S * this.app.dpr)), ox + c * S, oy + r * S, S, S);
    }
    // ô được chọn
    var sel = this.chon;
    if (sel) {
      g.save(); g.strokeStyle = this.congCu === 'doiCho' ? '#4fc3f7' : '#fff59d'; g.lineWidth = S * 0.07;
      g.shadowColor = g.strokeStyle; g.shadowBlur = S * 0.25;
      HV.oVuong(g, ox + sel[1] * S + S * 0.05, oy + sel[0] * S + S * 0.05, S * 0.9, S * 0.9, S * 0.18); g.stroke();
      g.restore();
    }
    // quân cờ (cắt phần phía trên bàn để quả mới sinh "chui" ra từ mép trên)
    g.save();
    g.beginPath(); g.rect(ox - S, oy - S * 0.02, b.cols * S + S * 2, b.rows * S + S * 2); g.clip();
    var SPX = Math.round(S * this.app.dpr);
    var doi = this.doi, k = 0;
    if (doi) {
      var f = this.trangThai === 'doi' ? Math.min(1, this.tg / CB.THOI_GIAN_DOI_CHO) : Math.sin(Math.min(1, this.tg / (CB.THOI_GIAN_DOI_CHO * 1.6)) * Math.PI) * 0.45;
      k = f * f * (3 - 2 * f);
      if (this.trangThai !== 'doi') k = f;
    }
    var gy = this.goiY && this.trangThai === 'cho' ? this.goiY : null;
    for (r = 0; r < b.rows; r++) for (c = 0; c < b.cols; c++) {
      var p = b.cells[r][c].p;
      if (!p || p.vx == null) continue;
      var x = ox + (p.vx + 0.5) * S, y = oy + (p.vy + 0.5) * S, sc = 1;
      if (p.k === 'f' && p.vy === r) y += Math.sin(t * 2.2 + p.id * 1.7) * S * 0.012; // thở nhẹ
      if (doi && (p === doi.pa || p === doi.pb)) {
        var tu = p === doi.pa ? doi.a : doi.b, toi = p === doi.pa ? doi.b : doi.a;
        x = ox + (tu[1] + (toi[1] - tu[1]) * k + 0.5) * S; y = oy + (tu[0] + (toi[0] - tu[0]) * k + 0.5) * S;
        sc = 1 + Math.sin(k * Math.PI) * 0.12;
      }
      if (p.born != null) { var bf = (t - p.born) / 0.35; if (bf < 0) sc = 0.01; else if (bf < 1) sc *= 0.3 + 0.7 * bf + Math.sin(bf * Math.PI) * 0.35; else p.born = null; }
      var cx = 1, cy = 1;
      if (p.nay != null) { var nf = (t - p.nay) / 0.18; if (nf >= 0 && nf < 1) { cy = 1 - Math.sin(nf * Math.PI) * 0.12; cx = 1 + Math.sin(nf * Math.PI) * 0.08; y += Math.sin(nf * Math.PI) * S * 0.06; } else if (nf >= 1) p.nay = null; }
      if (gy && ((gy[0] === r && gy[1] === c) || (gy[2] === r && gy[3] === c))) {
        var w = Math.sin(t * 10) * S * 0.06;
        if (gy[0] === gy[2]) x += (c === Math.min(gy[1], gy[3]) ? w : -w); else y += (r === Math.min(gy[0], gy[2]) ? w : -w);
        sc *= 1.06;
      }
      if (cx !== 1 || cy !== 1) { g.save(); g.translate(x, y + S * 0.4); g.scale(cx, cy); g.translate(-x, -(y + S * 0.4)); HV.vePiece(g, p, x, y, S, t, sc); g.restore(); }
      else HV.vePiece(g, p, x, y, S, t, sc);
      // vật cản bị đánh rung nhẹ
    }
    g.restore();
    // hiệu ứng
    this._veHieuUng(g, SPX);
    g.restore();
    // vật bay về HUD (không rung)
    this.bay.forEach(function (f) {
      if (f.t < 0) return;
      var u = Math.min(1, f.t / f.life), e = u * u;
      var x = f.x0 + (f.x1 - f.x0) * e, y = f.y0 + (f.y1 - f.y0) * e - Math.sin(u * Math.PI) * S * 1.2;
      var sc2 = 0.8 - u * 0.35;
      if (f.loai === 'ice') g.drawImage(HV.bangSprite(1, SPX), x - S * sc2 / 2, y - S * sc2 / 2, S * sc2, S * sc2);
      else if (f.loai === 'lock') g.drawImage(HV.dayLeoSprite(SPX), x - S * sc2 / 2, y - S * sc2 / 2, S * sc2, S * sc2);
      else HV.vePiece(g, f.p.k === 'f' ? { k: 'f', c: f.p.c, sp: null, id: 0 } : f.p, x, y, S, t, sc2);
    });
    if (this.flash > 0) { g.fillStyle = 'rgba(255,255,240,' + Math.min(0.6, this.flash) + ')'; g.fillRect(0, 0, this.app.W, this.app.H); }
  };

  P._veHieuUng = function (g, SPX) {
    var S = this.S, ox = this.ox, oy = this.oy, b = this.board, t = this.t;
    var i, h;
    // ghost: quả co lại + sáng lên
    for (i = 0; i < this.hieuUng.length; i++) {
      h = this.hieuUng[i];
      if (h.k !== 'ghost' || h.t < 0) continue;
      var u = h.t / h.life;
      var x = ox + (h.x + 0.5) * S, y = oy + (h.y + 0.5) * S;
      g.save(); g.globalAlpha = 1 - u * 0.6;
      HV.vePiece(g, h.p, x, y, S, t, (1 + u * 0.25) * (1 - u * u));
      g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = (1 - u) * 0.7;
      var gr = g.createRadialGradient(x, y, 0, x, y, S * 0.6);
      gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(x - S * 0.6, y - S * 0.6, S * 1.2, S * 1.2);
      g.restore();
    }
    // hạt bụi
    g.save(); g.globalCompositeOperation = 'lighter';
    for (i = 0; i < this.hat.length; i++) {
      var p = this.hat[i];
      if (p.t < 0) continue;
      var a = 1 - p.t / p.life;
      g.globalAlpha = a; g.fillStyle = p.m;
      var px = ox + p.x * S, py = oy + p.y * S, s = p.s * S;
      if (p.sao) HV.veSao4(g, px, py, s * 0.9);
      else if (p.manh) { g.save(); g.translate(px, py); g.rotate(p.rot); g.fillRect(-s, -s * 0.5, s * 2, s); g.restore(); }
      else { g.beginPath(); g.arc(px, py, s, 0, Math.PI * 2); g.fill(); }
    }
    g.restore();
    // tia sọc, vụ nổ, ong...
    for (i = 0; i < this.hieuUng.length; i++) {
      h = this.hieuUng[i];
      if (h.t < 0) continue;
      var u2 = h.t / h.life;
      g.save();
      if (h.k === 'tia') {
        g.globalCompositeOperation = 'lighter';
        var day = S * (h.rong ? 0.9 : 0.55) * (1 - u2);
        var gr2;
        if (h.dir === 'h') {
          var yy = oy + (h.r + 0.5) * S;
          gr2 = g.createLinearGradient(0, yy - day, 0, yy + day);
          gr2.addColorStop(0, 'rgba(255,255,255,0)'); gr2.addColorStop(0.5, h.mau); gr2.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr2; g.globalAlpha = 1 - u2;
          var w = b.cols * S * Math.min(1, u2 * 4 + 0.2), cxx = ox + (h.c + 0.5) * S;
          g.fillRect(cxx - w, yy - day, w * 2, day * 2);
          g.fillStyle = 'rgba(255,255,255,' + (1 - u2) + ')'; g.fillRect(cxx - w, yy - day * 0.15, w * 2, day * 0.3);
        } else {
          var xx = ox + (h.c + 0.5) * S;
          gr2 = g.createLinearGradient(xx - day, 0, xx + day, 0);
          gr2.addColorStop(0, 'rgba(255,255,255,0)'); gr2.addColorStop(0.5, h.mau); gr2.addColorStop(1, 'rgba(255,255,255,0)');
          g.fillStyle = gr2; g.globalAlpha = 1 - u2;
          var hh = b.rows * S * Math.min(1, u2 * 4 + 0.2), cyy = oy + (h.r + 0.5) * S;
          g.fillRect(xx - day, cyy - hh, day * 2, hh * 2);
          g.fillStyle = 'rgba(255,255,255,' + (1 - u2) + ')'; g.fillRect(xx - day * 0.15, cyy - hh, day * 0.3, hh * 2);
        }
      } else if (h.k === 'no') {
        g.globalCompositeOperation = 'lighter';
        var cx = ox + (h.c + 0.5) * S, cy = oy + (h.r + 0.5) * S, R = S * (h.rad + 0.5) * (0.3 + u2 * 0.9);
        var gr3 = g.createRadialGradient(cx, cy, 0, cx, cy, R);
        gr3.addColorStop(0, 'rgba(255,255,255,' + (1 - u2) + ')'); gr3.addColorStop(0.4, h.mau); gr3.addColorStop(1, 'rgba(255,200,100,0)');
        g.globalAlpha = 1 - u2; g.fillStyle = gr3; g.beginPath(); g.arc(cx, cy, R, 0, Math.PI * 2); g.fill();
        g.strokeStyle = '#fff'; g.lineWidth = S * 0.12 * (1 - u2); g.beginPath(); g.arc(cx, cy, R * 1.05, 0, Math.PI * 2); g.stroke();
      } else if (h.k === 'vong') {
        g.globalCompositeOperation = 'lighter';
        g.globalAlpha = 1 - u2; g.strokeStyle = h.mau; g.lineWidth = S * 0.1 * (1 - u2);
        g.beginPath(); g.arc(ox + (h.c + 0.5) * S, oy + (h.r + 0.5) * S, S * (0.3 + u2 * 0.7), 0, Math.PI * 2); g.stroke();
      } else if (h.k === 'cauvong') {
        g.globalCompositeOperation = 'lighter';
        var cx2 = ox + (h.c + 0.5) * S, cy2 = oy + (h.r + 0.5) * S;
        for (var j = 0; j < 6; j++) {
          g.globalAlpha = (1 - u2) * 0.6; g.strokeStyle = QUA[j].mau; g.lineWidth = S * 0.15;
          g.beginPath(); g.arc(cx2, cy2, S * (0.5 + u2 * 6) + j * S * 0.15, 0, Math.PI * 2); g.stroke();
        }
      } else if (h.k === 'ong') {
        var e = Math.min(1, u2), bx = ox + (h.x0 + (h.x1 - h.x0) * e + 0.5) * S, by = oy + (h.y0 + (h.y1 - h.y0) * e + 0.5) * S - Math.sin(e * Math.PI) * S * 1.4;
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.5;
        var gr4 = g.createRadialGradient(bx, by, 0, bx, by, S * 0.6);
        gr4.addColorStop(0, 'rgba(255,240,150,0.9)'); gr4.addColorStop(1, 'rgba(255,240,150,0)');
        g.fillStyle = gr4; g.fillRect(bx - S * 0.6, by - S * 0.6, S * 1.2, S * 1.2);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1;
        g.drawImage(HV.ongSprite(h.c >= 0 ? h.c : 2, SPX), bx - S * 0.45, by - S * 0.45, S * 0.9, S * 0.9);
      } else if (h.k === 'congcu') {
        var cx3 = ox + (h.c + 0.5) * S, cy3 = oy + (h.r + 0.5) * S;
        g.globalAlpha = 1 - u2;
        g.font = Math.round(S * 1.1) + 'px system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.translate(cx3, cy3 - S * 0.3); g.rotate(-0.6 + u2 * 1.2);
        g.fillText(G.TRO_GIUP[h.tool].icon, 0, 0);
      } else if (h.k === 'diem') {
        g.globalAlpha = 1 - u2 * u2;
        g.font = 'bold ' + Math.round(S * 0.42) + 'px system-ui, sans-serif'; g.textAlign = 'center';
        g.lineWidth = S * 0.11; g.lineJoin = 'round'; g.strokeStyle = '#6a3300'; g.fillStyle = h.mau === '#fff' ? '#fff59d' : h.mau;
        var dy = oy + (h.y + 0.5) * S - u2 * S * 0.9;
        g.strokeText(h.txt, ox + (h.x + 0.5) * S, dy); g.fillText(h.txt, ox + (h.x + 0.5) * S, dy);
      } else if (h.k === 'chuLon') {
        var W = this.app.W, H = this.app.H;
        var sc = u2 < 0.15 ? u2 / 0.15 * 1.15 : u2 < 0.25 ? 1.15 - (u2 - 0.15) : 1;
        g.globalAlpha = u2 > 0.75 ? (1 - u2) / 0.25 : 1;
        g.translate(ox + b.cols * S / 2, oy + b.rows * S * 0.42); g.scale(sc, sc);
        var fs = Math.round(Math.min(W, H) * 0.09);
        g.font = '900 ' + fs + 'px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.lineWidth = fs * 0.18; g.strokeStyle = '#6a2c00'; g.lineJoin = 'round'; g.strokeText(h.txt, 0, 0);
        var gr5 = g.createLinearGradient(0, -fs / 2, 0, fs / 2); gr5.addColorStop(0, '#ffffff'); gr5.addColorStop(1, h.mau);
        g.fillStyle = gr5; g.fillText(h.txt, 0, 0);
      }
      g.restore();
    }
  };

  // Số hoa (1–3) theo điểm
  P.soHoa = function () {
    var sc = this.board.score, base = this.level.sc || 3000;
    if (sc >= base * CB.NGUONG_3_SAO) return 3;
    if (sc >= base * CB.NGUONG_2_SAO) return 2;
    return 1;
  };

  G.Choi = Choi;
})(window.VTC = window.VTC || {});
