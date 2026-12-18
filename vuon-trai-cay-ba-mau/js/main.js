/* =====================================================================
 * KHỞI ĐỘNG & ĐIỀU PHỐI: canvas, vòng lặp, chuyển màn hình, điều khiển
 * chuột/cảm ứng/bàn phím, phần thưởng, nhiệm vụ hằng ngày, lưu.
 * ===================================================================== */
(function (G) {
  'use strict';
  var CB = G.CB, UI = G.UI, AM = G.AM, TG = G.TRO_GIUP;
  function $(id) { return document.getElementById(id); }

  var app = {
    cv: $('cv'), g: null, dpr: 1, W: 0, H: 0, t: 0,
    luu: G.LUU.doc(),
    manHinh: 'tieuDe',
    choi: null,
    khuVuon: new G.KhuVuon(),
    khuXem: 0,
    nen: null, nenKey: '',
    quaRoi: [],
  };
  app.g = app.cv.getContext('2d');
  app.khuXem = app.luu.khu;
  AM.bat(app.luu.caiDat.am);
  G.app = app;

  app.luuLai = function () { G.LUU.ghi(app.luu); };

  // ================= KÍCH THƯỚC =================
  app.doiCo = function () {
    app.W = window.innerWidth; app.H = window.innerHeight;
    app.dpr = Math.min(window.devicePixelRatio || 1, 2);
    app.cv.width = Math.round(app.W * app.dpr); app.cv.height = Math.round(app.H * app.dpr);
    app.nenKey = '';
    if (app.choi) app.choi.boCuc(app.rectBan());
  };
  app.rectBan = function () {
    var r = $('vungBan').getBoundingClientRect();
    var pad = 6;
    return { x: r.left + pad, y: r.top + pad, w: Math.max(50, r.width - pad * 2), h: Math.max(50, r.height - pad * 2) };
  };
  app.layNen = function (vung) {
    var W = app.cv.width, H = app.cv.height, key = vung + ':' + W + 'x' + H;
    if (app.nenKey !== key) { app.nen = G.taoNen(vung, W, H); app.nenKey = key; }
    return app.nen;
  };

  // ================= CHUYỂN MÀN HÌNH =================
  function hien(ten) {
    app.manHinh = ten;
    ['mhTieuDe', 'mhVuon', 'mhChoi'].forEach(function (id) { $(id).classList.toggle('an', id !== { tieuDe: 'mhTieuDe', vuon: 'mhVuon', choi: 'mhChoi' }[ten]); });
  }
  app.veVuon = function () {
    app.choi = null;
    hien('vuon');
    app.khuXem = app.luu.khu;
    app.khuVuon.k = app.khuXem; app.khuVuon.panX = 0.5; app.khuVuon.nenKey = '';
    app.capNhatVuon();
    var khu = G.KHU_VUON[app.luu.khu];
    if (!app.luu.khuDaXem[app.luu.khu]) {
      app.luu.khuDaXem[app.luu.khu] = 1; app.luuLai();
      setTimeout(function () { UI.truyen(khu.ten, khu.truyen); }, 250);
    }
  };
  app.capNhatVuon = function () {
    var L = app.luu, khu = G.KHU_VUON[app.khuXem];
    $('soSao').textContent = L.sao; $('soXu').textContent = L.xu;
    $('tenKhu').textContent = (app.khuXem + 1) + '. ' + khu.ten;
    var xong = khu.mon.filter(function (m) { return L.vuon[m.id] != null; }).length;
    $('tienDoKhu').textContent = xong + '/8 món đã sửa';
    $('khuTruoc').disabled = app.khuXem <= 0;
    $('khuSau').disabled = app.khuXem >= L.khu;
    $('nutChoiMan').textContent = L.manMo > G.TONG_MAN ? '🏆 Chọn màn' : 'Màn ' + L.manMo;
    var coTheSua = G.KHU_VUON[L.khu].mon.some(function (m) { return L.vuon[m.id] == null && L.sao >= m.gia; });
    $('chamSua').classList.toggle('hien', coTheSua);
    var nv = app.nhiemVuNgay();
    $('chamNgay').classList.toggle('hien', nv.ds.some(function (q) { return q.tien >= q.n && !q.nhan; }));
  };

  app.vaoMan = function (so, khoiDau) {
    var L = app.luu;
    if (khoiDau) {
      if (L.tg.khoiDau > 0) L.tg.khoiDau--;
      else if (L.xu >= CB.GIA.khoiDau) L.xu -= CB.GIA.khoiDau;
      else { UI.thongBao('Không đủ xu cho Khởi đầu hoa'); khoiDau = false; }
    }
    // tặng trợ giúp khi mới mở khoá
    var qua = [];
    Object.keys(TG).forEach(function (k) {
      if (TG[k].man <= so && !L.tgDaTang[k] && k !== 'themLuot') {
        L.tgDaTang[k] = 1; L.tg[k] += CB.TRO_GIUP_TANG_KHI_MO;
        qua.push(TG[k].icon + ' ' + TG[k].ten);
      }
    });
    if (qua.length) setTimeout(function () { UI.thongBao('Quà mở khoá: ' + CB.TRO_GIUP_TANG_KHI_MO + ' × ' + qua.join(', ') + '!'); }, 600);
    app.luuLai();
    hien('choi');
    app.choi = new G.Choi(app, so, { khoiDau: khoiDau });
    UI.dungHud(app.choi);
    requestAnimationFrame(function () { if (app.choi) { app.choi.boCuc(app.rectBan()); } });
    app.choi.boCuc(app.rectBan());
    L.tk.luot++;
  };
  app.batDauChoi = function () {};
  app.capNhatHud = function () { if (app.choi) UI.capNhatHud(app.choi); };
  app.viTriMucTieu = function (i) {
    var e = $('mt' + i); if (!e) return null;
    var r = e.querySelector('canvas').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  };
  var nayCho = 0;
  app.nayMucTieu = function () { if (app.t - nayCho > 0.15) { nayCho = app.t; UI.nayMucTieu(); } };
  app.truTroGiup = function (k) { app.luu.tg[k] = Math.max(0, app.luu.tg[k] - 1); app.luuLai(); app.capNhatHud(); };

  var HUONG_DAN_TG = { bua: 'Chạm vào ô muốn đập', doiCho: 'Chạm 2 quả cạnh nhau để đổi chỗ', caoHang: 'Chạm vào hàng muốn phá', xengCot: 'Chạm vào cột muốn phá' };
  app.bamTroGiup = function (k) {
    var c = app.choi, L = app.luu; if (!c) return;
    AM.nut();
    if (L.manMo < TG[k].man && c.soMan < TG[k].man) { UI.thongBao(TG[k].ten + ' mở ở màn ' + TG[k].man); return; }
    if (L.tg[k] <= 0) { UI.cuaHang(k); return; }
    if (c.chonCongCu(k)) UI.thongBao(HUONG_DAN_TG[k]);
    app.capNhatHud();
  };

  // ================= KẾT THÚC MÀN =================
  app.ketThuc = function (thang, choi) {
    var L = app.luu, so = choi.soMan;
    if (!thang) { AM.thua(); UI.ketQua(false, choi); return; }
    var hoa = choi.soHoa(), sao = 0;
    var cu = L.hoa[so] || 0;
    if (!cu) sao += CB.SAO_QUA_MAN;
    if (hoa === 3 && cu < 3) sao += CB.SAO_THUONG_3_HOA;
    L.hoa[so] = Math.max(cu, hoa);
    L.sao += sao;
    L.xu += choi.thuongXu;
    if (so >= L.manMo) L.manMo = so + 1;
    L.tk.thang++;
    app.ghiThongKe(choi, true, hoa);
    app.luuLai();
    UI.ketQua(true, choi, { hoa: hoa, sao: sao, xu: choi.thuongXu });
  };
  app.muaThemLuot = function (choi, gia) {
    var L = app.luu;
    if (L.tg.themLuot > 0) L.tg.themLuot--;
    else if (L.xu >= gia) L.xu -= gia;
    else { UI.thongBao('Chưa đủ xu (cần ' + gia + ' 🪙)'); return false; }
    choi.lanMuaLuot++;
    choi.themLuot(CB.THEM_LUOT_SO);
    AM.xu();
    app.luuLai();
    return true;
  };
  app.thuaHan = function (choi) {
    if (!choi || choi.daGhi) return;
    app.luu.tk.thua++;
    app.ghiThongKe(choi, false, 0);
    app.luuLai();
  };
  app.ghiThongKe = function (choi, thang, hoa) {
    if (choi.daGhi) return; choi.daGhi = true;
    var st = choi.board.stats, nv = app.nhiemVuNgay();
    nv.ds.forEach(function (q) {
      var loai = G.NHIEM_VU_NGAY[q.i].loai, them = 0;
      if (loai.indexOf('quaMau') === 0) them = st.mau[+loai.slice(6)];
      else if (loai === 'thang') them = thang ? 1 : 0;
      else if (loai === 'taoSoc') them = st.soc;
      else if (loai === 'taoBom') them = st.bom;
      else if (loai === 'taoCV') them = st.cv;
      else if (loai === 'taoOng') them = st.ong;
      else if (loai === 'phaBang') them = st.bang;
      else if (loai === 'baHoa') them = thang && hoa === 3 ? 1 : 0;
      q.tien = Math.min(q.n, q.tien + them);
    });
  };

  // ================= NHIỆM VỤ HẰNG NGÀY =================
  function homNay() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  app.nhiemVuNgay = function () {
    var L = app.luu, d = homNay();
    if (!L.ngay || L.ngay.d !== d) {
      var h = 0; for (var i = 0; i < d.length; i++) h = (h * 31 + d.charCodeAt(i)) | 0;
      var r = G.taoRng(h), chon = [], ds = G.NHIEM_VU_NGAY;
      while (chon.length < 3) {
        var k = Math.floor(r() * ds.length);
        var dup = chon.some(function (x) { return x === k || (ds[x].loai.indexOf('quaMau') === 0 && ds[k].loai.indexOf('quaMau') === 0); });
        if (!dup) chon.push(k);
      }
      L.ngay = { d: d, ds: chon.map(function (k) { return { i: k, n: ds[k].n, tien: 0, nhan: false }; }) };
      app.luuLai();
    }
    return L.ngay;
  };
  app.nhanNhiemVu = function (i) {
    var L = app.luu, q = app.nhiemVuNgay().ds[i];
    if (!q || q.nhan || q.tien < q.n) return;
    var th = G.NHIEM_VU_NGAY[q.i].thuong;
    q.nhan = true;
    if (th.xu) L.xu += th.xu;
    if (th.sao) L.sao += th.sao;
    if (th.tg) L.tg[th.tg]++;
    AM.sua();
    app.luuLai(); app.capNhatVuon();
  };

  // ================= CỬA HÀNG, VƯỜN, CÀI ĐẶT =================
  app.muaTroGiup = function (k) {
    var L = app.luu, gia = CB.GIA[k];
    if (L.xu < gia) { UI.thongBao('Chưa đủ xu. Qua màn để nhận thêm 🪙'); AM.sai(); return false; }
    L.xu -= gia; L.tg[k]++;
    AM.xu(); app.luuLai();
    UI.thongBao('Đã mua 1 ' + TG[k].icon + ' ' + TG[k].ten);
    if (app.manHinh === 'vuon') app.capNhatVuon(); else app.capNhatHud();
    return true;
  };
  app.suaMon = function (m, kieu) {
    var L = app.luu, moi = L.vuon[m.id] == null;
    if (moi) {
      if (L.sao < m.gia) { UI.thongBao('Chưa đủ ★'); return; }
      L.sao -= m.gia;
    }
    L.vuon[m.id] = kieu;
    app.khuVuon.lapLanh(m, app.t);
    // cuộn tới món vừa sửa (màn hình dọc)
    var kh = app.khuVuon.kh;
    if (kh) {
      var vw = 1000 * kh.s, W = app.cv.width;
      if (vw > W) app.khuVuon.panX = Math.max(0, Math.min(1, (W / 2 - m.x * kh.s) / (W - vw)));
    }
    AM.sua();
    app.luuLai(); app.capNhatVuon();
    // hoàn thành khu?
    var khu = G.KHU_VUON[L.khu];
    if (moi && app.khuXem === L.khu && khu.mon.every(function (x) { return L.vuon[x.id] != null; })) {
      setTimeout(function () {
        UI.truyen('Hoàn thành ' + khu.ten + '!', khu.xong, function () {
          if (L.khu < G.KHU_VUON.length - 1) {
            L.khu++; app.luuLai();
            app.khuXem = L.khu; app.khuVuon.k = L.khu; app.khuVuon.nenKey = ''; app.khuVuon.panX = 0.5;
            app.capNhatVuon();
            L.khuDaXem[L.khu] = 1; app.luuLai();
            var kn = G.KHU_VUON[L.khu];
            setTimeout(function () { UI.truyen(kn.ten, kn.truyen); }, 200);
          }
        });
      }, 900);
    }
  };
  app.datCaiDat = function (k, v) {
    app.luu.caiDat[k] = v;
    if (k === 'am') AM.bat(v);
    app.luuLai();
  };
  app.xoaTienTrinh = function () {
    G.LUU.xoa();
    app.luu = G.LUU.doc();
    app.khuXem = 0;
    app.veVuon();
  };

  // ================= NÚT DOM =================
  $('nutBatDau').onclick = function () { AM.mo(); AM.nut(); app.veVuon(); };
  $('nutCaiDatTD').onclick = function () { AM.mo(); UI.caiDat(); };
  $('nutCaiDat').onclick = function () { AM.nut(); UI.caiDat(); };
  $('nutChoiMan').onclick = function () {
    AM.nut();
    if (app.luu.manMo > G.TONG_MAN) UI.chonMan(); else UI.truocMan(app.luu.manMo);
  };
  $('nutNhiemVu').onclick = function () { AM.nut(); UI.suaVuon(); };
  $('nutChonMan').onclick = function () { AM.nut(); UI.chonMan(); };
  $('nutHangNgay').onclick = function () { AM.nut(); UI.hangNgay(); };
  $('nutCuaHang').onclick = function () { AM.nut(); UI.cuaHang(); };
  $('nutDung').onclick = function () { AM.nut(); if (app.choi) UI.tamDung(app.choi); };
  $('khuTruoc').onclick = function () { if (app.khuXem > 0) { app.khuXem--; doiKhu(); } };
  $('khuSau').onclick = function () { if (app.khuXem < app.luu.khu) { app.khuXem++; doiKhu(); } };
  function doiKhu() { AM.nut(); app.khuVuon.k = app.khuXem; app.khuVuon.nenKey = ''; app.khuVuon.panX = 0.5; app.capNhatVuon(); }

  // ================= CẢM ỨNG / CHUỘT =================
  var keoVuon = null;
  app.cv.addEventListener('pointerdown', function (e) {
    AM.mo();
    if (UI.dangMoHop()) return;
    try { app.cv.setPointerCapture(e.pointerId); } catch (er) {}
    if (app.manHinh === 'choi' && app.choi) app.choi.nhan(e.clientX, e.clientY);
    else if (app.manHinh === 'vuon') keoVuon = { x: e.clientX, y: e.clientY, pan: app.khuVuon.panX, da: false };
  });
  app.cv.addEventListener('pointermove', function (e) {
    if (app.manHinh === 'choi' && app.choi) app.choi.keoDi(e.clientX, e.clientY);
    else if (keoVuon && app.khuVuon.kh) {
      var dx = e.clientX - keoVuon.x;
      if (Math.abs(dx) > 8) keoVuon.da = true;
      var kh = app.khuVuon.kh, vw = 1000 * kh.s, W = app.cv.width;
      if (keoVuon.da && vw > W) {
        app.khuVuon.panX = Math.max(0, Math.min(1, keoVuon.pan + dx * app.dpr / (W - vw)));
      }
    }
  });
  function tha(e) {
    if (app.manHinh === 'choi' && app.choi) app.choi.tha();
    if (keoVuon && !keoVuon.da && app.manHinh === 'vuon' && !UI.dangMoHop()) {
      var m = app.khuVuon.cham(e.clientX * app.dpr, e.clientY * app.dpr, app.luu.vuon);
      if (m && app.khuXem === app.luu.khu) {
        AM.nut();
        if (app.luu.sao >= m.gia) UI.chonKieu(m); else UI.thongBao(m.ten + ': cần ' + m.gia + ' ★ (bạn có ' + app.luu.sao + ')');
      }
    }
    keoVuon = null;
  }
  app.cv.addEventListener('pointerup', tha);
  app.cv.addEventListener('pointercancel', tha);
  window.addEventListener('keydown', function (e) {
    if (app.manHinh !== 'choi' || !app.choi) return;
    if (e.key === 'Escape') { if (UI.dangMoHop()) UI.dongHop(true); else UI.tamDung(app.choi); }
    else if ((e.key === 'h' || e.key === 'H') && !UI.dangMoHop()) app.choi.goiYNgay();
  });
  window.addEventListener('resize', app.doiCo);
  window.addEventListener('orientationchange', function () { setTimeout(app.doiCo, 200); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) app.luuLai(); });

  // ================= VÒNG LẶP VẼ =================
  var truoc = 0;
  function khung(ts) {
    var dt = truoc ? Math.min(0.05, (ts - truoc) / 1000) : 0.016;
    truoc = ts; app.t += dt;
    var g = app.g, W = app.cv.width, H = app.cv.height;
    g.setTransform(1, 0, 0, 1, 0, 0);
    try {
      if (app.manHinh === 'tieuDe') veTieuDe(g, W, H, dt);
      else if (app.manHinh === 'vuon') app.khuVuon.ve(g, W, H, app.t, dt, app.luu.vuon);
      else if (app.manHinh === 'choi' && app.choi) {
        var nen = app.layNen(app.choi.level.vung);
        nen.ve(g, app.t, dt);
        g.setTransform(app.dpr, 0, 0, app.dpr, 0, 0);
        app.choi.capNhat(dt);
        if (app.choi) app.choi.ve(g);
        g.setTransform(1, 0, 0, 1, 0, 0);
        nen.veTruoc(g, app.t, dt);
      }
    } catch (err) { if (window.console) console.error(err); }
    requestAnimationFrame(khung);
  }
  // màn hình tiêu đề: trái cây rơi lơ lửng
  function veTieuDe(g, W, H, dt) {
    var nen = app.layNen(0);
    nen.ve(g, app.t, dt);
    var S = Math.round(Math.min(W, H) * 0.11);
    if (app.quaRoi.length < 14) app.quaRoi.push({ x: Math.random() * W, y: -S - Math.random() * H, v: H * (0.05 + Math.random() * 0.08), c: Math.floor(Math.random() * 6), r: Math.random() * 6, vr: (Math.random() - 0.5) * 1.5, s: 0.6 + Math.random() * 0.6 });
    app.quaRoi.forEach(function (q) {
      q.y += q.v * dt; q.r += q.vr * dt;
      if (q.y > H + S) { q.y = -S; q.x = Math.random() * W; }
      var spr = G.HV.quaSprite(q.c, S), s = S * q.s;
      g.save(); g.globalAlpha = 0.9; g.translate(q.x, q.y); g.rotate(q.r); g.drawImage(spr, -s / 2, -s / 2, s, s); g.restore();
    });
    nen.veTruoc(g, app.t, dt);
  }

  app.doiCo();
  hien('tieuDe');
  requestAnimationFrame(khung);
})(window.VTC = window.VTC || {});
