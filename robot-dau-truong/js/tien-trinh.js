/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — TIẾN TRÌNH & LƯU
   Tính chỉ số robot từ linh kiện, tạo đối thủ, thưởng sau trận, cửa hàng,
   nâng cấp, nhiệm vụ, leo hạng, lưu bằng localStorage (khoá "rdt_…").
   Không đụng tới canvas / DOM nên chạy được trong node để thử.
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  var KHOA_LUU = 'rdt_save_v1';

  /* =================== CHỈ SỐ ROBOT =================== */

  // Hệ số sức mạnh của một linh kiện theo bậc và cấp nâng cấp
  function heSo(lk, cap) {
    return CB.HE_SO_BAC[lk.bac - 1] * (1 + CB.NANG_CAP_TANG * (cap || 0));
  }
  RDT.heSo = heSo;

  /* build = { khung:{id,cap}, chan:{id,cap}, tay1:{id,cap}|null, tay2, loi, dau, pk|null }
     tuyChon = { heSo: nhân máu & sát thương (cho đối thủ), ten, mau } */
  RDT.tinhChiSo = function (build, tuyChon) {
    tuyChon = tuyChon || {};
    var m = tuyChon.heSo || 1;
    var L = RDT.LK;
    function lay(o) { return build[o] && build[o].id ? { lk: L[build[o].id], cap: build[o].cap || 0 } : null; }
    var kh = lay('khung'), ch = lay('chan'), lo = lay('loi'), da = lay('dau'), pk = lay('pk');
    var vks = [lay('tay1'), lay('tay2')];

    var mau = (kh.lk.mau * heSo(kh.lk, kh.cap) + ch.lk.mau * heSo(ch.lk, ch.cap) +
      (da ? da.lk.mau * heSo(da.lk, da.cap) : 0)) * CB.MAU_NHAN * m;

    var giap = kh.lk.giap + kh.cap * CB.NANG_CAP_GIAP + (ch.lk.kieu === 'xich' ? CB.CHAN_XICH_GIAP : 0);
    giap = Math.min(CB.GIAP_TOI_DA, giap);

    var kl = kh.lk.kl + (lo ? lo.lk.kl : 0) + (da ? da.lk.kl : 0) + (pk ? pk.lk.kl : 0);
    vks.forEach(function (v) { if (v) kl += v.lk.kl; });
    var tai = ch.lk.tai * (1 + CB.NANG_CAP_TAI * ch.cap) + (lo ? lo.lk.congSuat * (1 + CB.NANG_CAP_TAI * lo.cap) : 0);

    var quaTai = kl > tai ? kl / tai : 1;  // >1 nghĩa là quá tải
    var tocDo = ch.lk.tocDo * (1 + CB.NANG_CAP_TOC_DO * ch.cap) * Math.pow(1 / quaTai, CB.QUA_TAI_TOC_DO_MU);
    var nhanHoi = 1 + (quaTai - 1) * CB.QUA_TAI_HOI_CHIEU;

    var vuKhi = [];
    vks.forEach(function (v, i) {
      if (!v) return;
      var k = RDT.KIEU_VK[v.lk.kieu];
      vuKhi.push({
        id: v.lk.id, ten: v.lk.ten, kieu: v.lk.kieu, cach: k.kieu, canChien: k.canChien,
        he: v.lk.he, tam: k.tam, st: v.lk.st * heSo(v.lk, v.cap) * m,
        hoi: v.lk.hoi * nhanHoi, choang: v.lk.choang, day: k.day || 0,
        chuanBi: k.chuanBi || 0, tocDoDan: k.tocDo || 0, tay: i
      });
    });

    var dpsGoc = 0;
    vuKhi.forEach(function (v) { dpsGoc += v.st / v.hoi; });

    return {
      ten: tuyChon.ten || 'Robot', mau: tuyChon.mau || '#e74c3c',
      build: build,
      he: kh.lk.he, dang: kh.lk.dang, kieuChan: ch.lk.kieu, kieuDau: da ? da.lk.kieu : 'mu',
      mauToiDa: mau, giap: giap, tocDo: tocDo, kl: kl, tai: tai, quaTai: quaTai,
      ne: ch.lk.ne + ch.cap * 0.004,
      chiMang: (da ? da.lk.chiMang + da.cap * CB.NANG_CAP_CHI_MANG : 0),
      chinhXac: (da ? da.lk.chinhXac + da.cap * 0.004 : 0),
      vuKhi: vuKhi, dps: dpsGoc,
      loi: lo ? { ult: lo.lk.ult, hoiNL: lo.lk.hoiNL * (1 + 0.02 * lo.cap), sucManh: heSo(lo.lk, lo.cap) * m } : null,
      pk: pk ? { kieu: pk.lk.kieu, hoi: pk.lk.hoi * (1 - CB.NANG_CAP_HOI_CHIEU * pk.cap), sucManh: heSo(pk.lk, pk.cap) * m } : null,
      nuaRong: { hop: 42, tron: 40, cao: 34, nem: 46 }[kh.lk.dang] || 40
    };
  };

  // "Sức mạnh" để so sánh nhanh: căn bậc 2 của (máu hiệu dụng x sát thương/giây)
  RDT.sucManh = function (cs) {
    var mauHD = cs.mauToiDa / (1 - cs.giap) / (1 - cs.ne * 0.6);
    var dps = cs.dps * (1 + cs.chiMang * (CB.CHI_MANG_NHAN - 1));
    var ult = cs.loi ? cs.loi.sucManh * 2 : 0;
    return Math.round(Math.sqrt(mauHD * (dps + ult)) * 10);
  };

  /* =================== LƯU TRÒ CHƠI =================== */
  RDT.saveMoi = function () {
    var s = {
      phienBan: 1,
      oc: 120,
      so_huu: {},            // id linh kiện → cấp nâng cấp
      lap: {},               // ô → id linh kiện
      son: RDT.SON[0].mau,
      tenRobot: 'Tia Chớp Nhí',
      thang: [0, 0, 0, 0, 0], // số đối thủ đã hạ ở mỗi giải (mở theo thứ tự)
      sao: {},               // "g-i" → số sao tốt nhất (0..3)
      hang: 1,               // hạng leo hạng hiện tại (đánh thắng hạng này để lên)
      hangCao: 0,
      tk: { thang: 0, thua: 0, ult: 0, pk: 0, khac: 0, tran: 0, giayChoi: 0 },
      nvNhan: {},            // nhiệm vụ đã nhận thưởng
      caiDat: { amThanh: true, tocDo: 1, auto: false },
      daXemHuongDan: false
    };
    for (var o in RDT.BAT_DAU) { s.so_huu[RDT.BAT_DAU[o]] = 0; s.lap[o] = RDT.BAT_DAU[o]; }
    return s;
  };

  RDT.taiSave = function () {
    try {
      var t = globalThis.localStorage && localStorage.getItem(KHOA_LUU);
      if (t) {
        var s = JSON.parse(t), m = RDT.saveMoi();
        // Bổ sung trường mới nếu bản lưu cũ thiếu
        for (var k in m) if (s[k] === undefined) s[k] = m[k];
        for (var k2 in m.tk) if (s.tk[k2] === undefined) s.tk[k2] = 0;
        for (var k3 in m.caiDat) if (s.caiDat[k3] === undefined) s.caiDat[k3] = m.caiDat[k3];
        return s;
      }
    } catch (e) { /* bản lưu hỏng → chơi mới */ }
    return RDT.saveMoi();
  };
  RDT.ghiSave = function (s) {
    try { if (globalThis.localStorage) localStorage.setItem(KHOA_LUU, JSON.stringify(s)); } catch (e) { }
  };
  RDT.xoaSave = function () {
    try { if (globalThis.localStorage) localStorage.removeItem(KHOA_LUU); } catch (e) { }
  };

  /* =================== ROBOT NGƯỜI CHƠI & ĐỐI THỦ =================== */
  RDT.buildNguoiChoi = function (s) {
    var b = {};
    RDT.O.forEach(function (o) {
      var id = s.lap[o.id];
      b[o.id] = id ? { id: id, cap: s.so_huu[id] || 0 } : null;
    });
    return b;
  };
  RDT.chiSoNguoiChoi = function (s) {
    return RDT.tinhChiSo(RDT.buildNguoiChoi(s), { ten: s.tenRobot, mau: s.son });
  };

  RDT.chiSoDoiThu = function (g, i) {
    var d = RDT.GIAI[g].doiThu[i], cb = CB.DOI_THU[g][i];
    var b = {};
    for (var o in d.lk) b[o] = d.lk[o] ? { id: d.lk[o], cap: cb[0] } : null;
    var cs = RDT.tinhChiSo(b, { heSo: cb[1], ten: d.ten, mau: d.mau });
    cs.trum = i === 7;
    return cs;
  };

  // Ngẫu nhiên có hạt giống (để đối thủ leo hạng cố định theo hạng)
  function rngHat(h) {
    var x = (h * 2654435761) >>> 0;
    return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return (x % 100000) / 100000; };
  }
  // Đổi màu HSL sang mã #rrggbb (ve.js cần mã hex để pha sáng/tối)
  function hslHex(h, s, l) {
    var f = function (n) {
      var k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
      var c = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
      return ('0' + Math.round(c * 255).toString(16)).slice(-2);
    };
    return '#' + f(0) + f(8) + f(4);
  }
  var TEN_LEO_HANG = ['Bu Lông', 'Đinh Ốc', 'Lò Xo', 'Bánh Răng', 'Tua Bin', 'Pít Tông', 'Mỏ Hàn', 'Cờ Lê',
    'Tuốc Nơ Vít', 'Ống Bô', 'Chong Chóng', 'Ăng Ten', 'Bóng Đèn', 'Nam Châm', 'Ổ Bi', 'Dây Cót'];
  var HO_LEO_HANG = ['Sắt', 'Nhí', 'Siêu', 'Thép', 'Lửa', 'Sét', 'Xoay', 'Vàng', 'Bạc', 'Gỉ'];
  RDT.chiSoLeoHang = function (h) {
    var r = rngHat(h + 7);
    var bac = Math.min(5, 1 + Math.floor((h - 1) / CB.LEO_HANG_MOI_BAC));
    var trongBac = (h - 1) % CB.LEO_HANG_MOI_BAC;
    var vuot = Math.max(0, h - CB.LEO_HANG_MOI_BAC * 5);       // quá bậc 5: tiếp tục mạnh lên
    var cap = Math.min(10, 1 + trongBac + Math.floor(vuot / 2));
    var hs = CB.LEO_HANG_HE_SO_GOC + CB.LEO_HANG_HE_SO_TANG * trongBac + vuot * 0.03;
    function chon(loai, bacMin) {
      var ds = RDT.DS_LK.filter(function (l) { return l.loai === loai && l.bac <= bac && l.bac >= bacMin; });
      return ds[Math.floor(r() * ds.length)].id;
    }
    var lo = Math.max(1, bac - 1);
    var b = {
      khung: { id: chon('khung', bac), cap: cap }, chan: { id: chon('chan', lo), cap: cap },
      tay1: { id: chon('vukhi', bac), cap: cap }, tay2: { id: chon('vukhi', lo), cap: cap },
      loi: { id: chon('loi', lo), cap: cap }, dau: { id: chon('dau', lo), cap: cap },
      pk: { id: chon('pk', 1), cap: cap }
    };
    if (b.tay2.id === b.tay1.id) b.tay2 = null;
    var ten = TEN_LEO_HANG[Math.floor(r() * TEN_LEO_HANG.length)] + ' ' + HO_LEO_HANG[Math.floor(r() * HO_LEO_HANG.length)];
    var mau = hslHex(Math.floor(r() * 360), 0.6, 0.55);
    var cs = RDT.tinhChiSo(b, { heSo: hs, ten: ten, mau: mau });
    cs.bacLeoHang = bac;
    return cs;
  };

  /* =================== MỞ KHOÁ =================== */
  // Giải g mở khi đã hạ trùm giải g-1
  RDT.giaiMo = function (s, g) { return g === 0 || s.thang[g - 1] >= 8; };
  RDT.bacCuaHang = function (s) { var b = 1; for (var g = 1; g < 5; g++) if (RDT.giaiMo(s, g)) b = g + 1; return b; };
  RDT.leoHangMo = function (s) { return s.thang[0] >= 8; };
  RDT.tongSao = function (s) { var t = 0; for (var k in s.sao) t += s.sao[k]; return t; };

  /* =================== CỬA HÀNG & NÂNG CẤP =================== */
  RDT.giaMua = function (lk) { return Math.round(CB.GIA_MUA_GOC * Math.pow(CB.HE_SO_BAC[lk.bac - 1], 1.05) / 5) * 5; };
  RDT.giaNangCap = function (lk, cap) {
    if (cap >= CB.NANG_CAP_TOI_DA) return Infinity;
    return Math.round(CB.GIA_NANG_CAP_GOC * CB.HE_SO_BAC[lk.bac - 1] * Math.pow(CB.GIA_NANG_CAP_TANG, cap));
  };
  RDT.mua = function (s, id) {
    var lk = RDT.LK[id], gia = RDT.giaMua(lk);
    if (s.so_huu[id] !== undefined || s.oc < gia || lk.bac > RDT.bacCuaHang(s)) return false;
    s.oc -= gia; s.so_huu[id] = 0; return true;
  };
  RDT.nangCap = function (s, id) {
    var lk = RDT.LK[id], cap = s.so_huu[id];
    if (cap === undefined) return false;
    var gia = RDT.giaNangCap(lk, cap);
    if (s.oc < gia) return false;
    s.oc -= gia; s.so_huu[id] = cap + 1; return true;
  };
  // Lắp linh kiện vào ô; vũ khí không được lắp 2 tay cùng lúc
  RDT.lap = function (s, o, id) {
    var oDef = RDT.O.find(function (x) { return x.id === o; });
    if (id === null) {
      if (o === 'pk') { s.lap.pk = null; return true; }
      if (o === 'tay2' || o === 'tay1') {
        var khac = o === 'tay1' ? 'tay2' : 'tay1';
        if (!s.lap[khac]) return false; // phải còn ít nhất 1 vũ khí
        s.lap[o] = null; return true;
      }
      return false;
    }
    var lk = RDT.LK[id];
    if (!lk || s.so_huu[id] === undefined || lk.loai !== oDef.loai) return false;
    if (oDef.loai === 'vukhi') {
      var kia = o === 'tay1' ? 'tay2' : 'tay1';
      if (s.lap[kia] === id) s.lap[kia] = s.lap[o]; // đổi chỗ 2 tay
    }
    s.lap[o] = id; return true;
  };

  /* =================== THƯỞNG SAU TRẬN ===================
     ctx = { loai:'giai'|'leo', g, i, hang }
     kq  = { thang:bool, tiLeMau:0..1, giay, khacHe:bool, ult, pk } */
  RDT.ketThucTran = function (s, ctx, kq, rnd) {
    rnd = rnd || Math.random;
    var ra = { oc: 0, lk: null, doiLK: 0, sao: 0, saoMoi: 0, moGiai: false, moLeoHang: false, lenHang: false };
    s.tk.tran++; s.tk.ult += kq.ult || 0; s.tk.pk += kq.pk || 0; s.tk.giayChoi += kq.giay || 0;
    if (kq.thang) { s.tk.thang++; if (kq.khacHe) s.tk.khac++; } else s.tk.thua++;

    if (ctx.loai === 'giai') {
      var g = ctx.g, i = ctx.i, bac = CB.HE_SO_BAC[g];
      var goc = CB.OC_THANG_GOC * bac * (1 + CB.OC_TANG_MOI_DOI_THU * i) * (i === 7 ? CB.OC_TRUM_NHAN : 1);
      var lanDau = s.thang[g] === i; // đối thủ mới nhất chưa hạ
      if (kq.thang) {
        // Sao: thắng, còn ≥50% máu, thắng nhanh
        var sao = 1 + (kq.tiLeMau >= CB.SAO_MAU_CON ? 1 : 0) + (kq.giay <= CB.SAO_GIAY ? 1 : 0);
        var key = g + '-' + i, cu = s.sao[key] || 0;
        if (sao > cu) { ra.saoMoi = sao - cu; s.sao[key] = sao; }
        ra.sao = sao;
        if (lanDau) {
          ra.oc = Math.round(goc);
          s.thang[g] = i + 1;
          if (i === 7 && g < 4) ra.moGiai = true;
          if (i === 7 && g === 0) ra.moLeoHang = true;
          // Rơi linh kiện chắc chắn: ưu tiên linh kiện của đối thủ mà mình chưa có
          ra.lk = roiLK(s, g, i, rnd, true);
        } else {
          ra.oc = Math.round(goc * CB.OC_DAU_LAI_TI_LE);
          if (rnd() < CB.ROI_LK_DAU_LAI) ra.lk = roiLK(s, g, i, rnd, false);
        }
      } else {
        // Thua: thưởng theo lượng máu đã đánh mất của đối thủ (bỏ cuộc sớm thì gần như 0)
        ra.oc = Math.round(goc * CB.OC_THUA_TI_LE * (lanDau ? 1 : CB.OC_DAU_LAI_TI_LE) * (1 - (kq.tiLeMauDich || 0)));
      }
    } else if (ctx.loai === 'leo') {
      var cs = RDT.chiSoLeoHang(ctx.hang), b2 = CB.HE_SO_BAC[cs.bacLeoHang - 1];
      var goc2 = CB.OC_THANG_GOC * b2 * CB.LEO_HANG_OC_NHAN * (1 + 0.04 * ((ctx.hang - 1) % CB.LEO_HANG_MOI_BAC));
      if (kq.thang) {
        ra.oc = Math.round(goc2);
        if (ctx.hang === s.hang) { s.hang++; ra.lenHang = true; }
        s.hangCao = Math.max(s.hangCao, ctx.hang);
        if (rnd() < 0.25) {
          var ds = RDT.DS_LK.filter(function (l) { return l.bac <= Math.min(cs.bacLeoHang, RDT.bacCuaHang(s)) && s.so_huu[l.id] === undefined; });
          if (ds.length) { var lk = ds[Math.floor(rnd() * ds.length)]; s.so_huu[lk.id] = 0; ra.lk = lk.id; }
        }
      } else ra.oc = Math.round(goc2 * CB.OC_THUA_TI_LE * (1 - (kq.tiLeMauDich || 0)));
    }
    s.oc += ra.oc;
    return ra;
  };

  function roiLK(s, g, i, rnd, chacChan) {
    var d = RDT.GIAI[g].doiThu[i];
    var ds = [];
    for (var o in d.lk) if (d.lk[o] && s.so_huu[d.lk[o]] === undefined && ds.indexOf(d.lk[o]) < 0) ds.push(d.lk[o]);
    if (!ds.length) {
      // Đã có hết đồ của đối thủ → linh kiện bất kỳ cùng bậc chưa có
      ds = RDT.DS_LK.filter(function (l) { return l.bac <= g + 1 && s.so_huu[l.id] === undefined; }).map(function (l) { return l.id; });
    }
    if (!ds.length) {
      // Có hết rồi → đổi ra ốc
      var gia = Math.round(RDT.giaMua({ bac: g + 1 }) * CB.DOI_TRUNG_LAP);
      s.oc += gia;
      return null;
    }
    // Ưu tiên linh kiện bậc cao nhất của đối thủ
    ds.sort(function (a, b) { return RDT.LK[b].bac - RDT.LK[a].bac; });
    var id = chacChan ? ds[0] : ds[Math.floor(rnd() * ds.length)];
    s.so_huu[id] = 0;
    return id;
  }

  /* =================== NHIỆM VỤ =================== */
  RDT.tienDoNV = function (s, nv) {
    switch (nv.dem) {
      case 'giai': var n = 0; for (var g = 0; g < 5; g++) if (s.thang[g] >= 8) n = g + 1; return n;
      case 'capCao': var c = 0; for (var id in s.so_huu) c = Math.max(c, s.so_huu[id]); return c;
      case 'soLK': return Object.keys(s.so_huu).length;
      case 'sao': return RDT.tongSao(s);
      case 'hang': return s.hangCao;
      default: return s.tk[nv.dem] || 0;
    }
  };
  RDT.nvXong = function (s, nv) { return RDT.tienDoNV(s, nv) >= nv.can; };
  RDT.nhanNV = function (s, id) {
    var nv = RDT.NHIEM_VU.find(function (x) { return x.id === id; });
    if (!nv || s.nvNhan[id] || !RDT.nvXong(s, nv)) return false;
    s.nvNhan[id] = true; s.oc += nv.thuong; return true;
  };
  RDT.soNVChoNhan = function (s) {
    return RDT.NHIEM_VU.filter(function (nv) { return !s.nvNhan[nv.id] && RDT.nvXong(s, nv); }).length;
  };
})();
