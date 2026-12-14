/* =====================================================================
   LUỒNG CHÍNH: vòng lặp khung hình, bắt đầu/kết thúc lượt, chốt phần thưởng
   Trạng thái: menu → choi ⇄ dung → hoisinh → ketqua
   ===================================================================== */
(function () {
  var CB = LP.CB;
  var cv = document.getElementById('cv');
  var ve = new LP.Ve(cv);
  var hudEl = document.getElementById('hud');
  var G = { luu: LP.docLuu(), L: null, demo: null, trangThai: 'menu', hsT: 0, nvDaBao: [false, false, false], kiemT: 0 };
  LP.capNhatNgay(G.luu);
  LP.AmThanh.caiDat(G.luu.caiDat.nhac, G.luu.caiDat.tiengDong);

  function nvChon() { return LP.NV.find(function (c) { return c.id === G.luu.nvChon; }) || LP.NV[0]; }
  function vanChon() { return LP.VAN.find(function (c) { return c.id === G.luu.vanChon; }) || LP.VAN[0]; }
  function thoiLuong() { var tl = {}; LP.VP_DS.forEach(function (k) { tl[k] = LP.thoiLuongVP(G.luu, k); }); return tl; }

  /* ---------- Cảnh nền ở menu (nhân vật chạy nhặt xu) ---------- */
  G.doiVungDemo = function (vi) {
    G.demo = LP.taoLuot({ vung: vi, demo: true, tl: thoiLuong(), van: vanChon(), tai: {} });
    G.demo.hinh = nvChon().hinh;
  };

  /* ---------- Bắt đầu lượt ---------- */
  G.batDau = function () {
    var l = G.luu, vi = l.vungChon;
    if (!LP.vungMo(l, vi)) return;
    LP.capNhatNgay(l);
    var tu = LP.tuHomNay();
    var cfg = {
      vung: vi, de: l.caiDat.de, heSo: LP.heSo(l), tl: thoiLuong(), van: vanChon(), luotVan: l.luotVan,
      tai: nvChon().tai, chu: l.sanChu.xong ? null : tu.w[l.sanChu.co], huongDan: !l.daHuongDan && vi === 0,
    };
    G.L = LP.taoLuot(cfg);
    G.L.hinh = nvChon().hinh;
    G.trangThai = 'choi';
    G.nvDaBao = [false, false, false];
    LP.UI.an(); LP.UI.datLaiHud();
    hudEl.classList.remove('an');
    ve.hat = [];
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    LP.AmThanh.mo();
    LP.AmThanh.batDauNhac(vi);
    LP.AmThanh.phat('ngong');
    if (cfg.huongDan) LP.UI.bao('Con ngỗng của bác Ba sổng chuồng! Chạy mau!', 'lon');
  };

  G.tiepTuc = function () {
    if (G.trangThai !== 'dung') return;
    G.trangThai = 'choi'; LP.UI.an();
    if (G.L.trangThai === 'chay') LP.AmThanh.batDauNhac(G.L.cfg.vung);
  };
  function tamDung() { if (G.trangThai !== 'choi') return; G.trangThai = 'dung'; LP.AmThanh.dungNhac(); LP.UI.tamDung(); }

  G.hoiSinh = function () {
    var L = G.L; if (!L || G.trangThai !== 'hoisinh') return;
    var gia = L.giaHoiSinh();
    if (gia > G.luu.tim) { LP.AmThanh.phat('loi'); return; }
    G.luu.tim -= gia; LP.ghiLuu(G.luu);
    L.hoiSinh();
    G.trangThai = 'choi'; LP.UI.an();
    LP.AmThanh.phat('hoiSinh');
    LP.AmThanh.batDauNhac(L.cfg.vung);
  };

  /* ---------- Kết thúc lượt: cộng xu, kỷ lục, huy chương, trùm, nhiệm vụ ---------- */
  G.ketThuc = function () {
    var L = G.L; if (!L || G.trangThai === 'ketqua' || G.trangThai === 'menu') return;
    var l = G.luu, nv = nvChon(), vi = L.cfg.vung, ghi = [];
    var xuThem = Math.floor(L.xu * (nv.tai.xu || 0));
    l.xu += L.xu + xuThem;
    l.luotVan = L.luotVan;
    L.thuongHop.forEach(function (q) {
      if (q.loai === 'xu') l.xu += q.n; else if (q.loai === 'van') l.luotVan += q.n; else l.tim += q.n;
    });
    var met = Math.floor(L.p.z), diem = Math.floor(L.diem);
    l.tong.met += met; l.tong.xu += L.xu; l.tong.luot++; l.tong.nhay += L.tk.nhay; l.tong.lan += L.tk.lan;
    var kyLuc = diem > l.kyLuc.diem;
    if (kyLuc) l.kyLuc.diem = diem;
    l.kyLuc.met = Math.max(l.kyLuc.met, met);
    l.kyLucVung[vi] = Math.max(l.kyLucVung[vi], met);
    for (var k = 0; k < 3; k++) {
      if (!l.huyChuong[vi][k] && met >= CB.HUY_CHUONG_M[k]) {
        l.huyChuong[vi][k] = 1; l.xu += CB.HUY_CHUONG_XU[k];
        ghi.push(['🥉', '🥈', '🥇'][k] + ' Huy chương ' + LP.VUNG[vi].ten + ' ' + CB.HUY_CHUONG_M[k] + ' m · +' + CB.HUY_CHUONG_XU[k] + ' xu');
      }
    }
    if (L.tk.trumThang >= 0) {
      var ti = L.tk.trumThang, lanDau = !l.trumHa[ti];
      l.trumHa[ti]++;
      var th = lanDau ? CB.TRUM_XU : CB.TRUM_XU_LAI;
      l.xu += th;
      ghi.push('🏆 Thoát khỏi ' + LP.TRUM[ti].ten + ' · +' + th + ' xu' + (lanDau ? ' · +1 ❤️' : ''));
      if (lanDau) l.tim++;
      if (lanDau && l.trumHa.every(function (x) { return x > 0; })) ghi.push('🐉 Mở được Bống Rồng Con trong cửa hàng!');
    }
    var sk = LP.chotNV(l, L.tk);
    sk.forEach(function (s) {
      if (s.loai === 'nv') ghi.push('✅ ' + LP.moTaNV(s.m));
      else if (s.loai === 'bo') ghi.push('⭐ Xong bộ nhiệm vụ! Hệ số ✖' + s.heSo + ' · +' + s.xu + ' xu');
      else if (s.loai === 'vung') ghi.push('🗺️ Mở vùng mới: ' + LP.VUNG[s.vung].ten);
    });
    L.thuongHop.forEach(function (q) { ghi.push('🎁 Hộp quà: ' + (q.loai === 'xu' ? '+' + q.n + ' xu' : q.loai === 'van' ? '+1 lượt ván' : '+1 tim')); });
    if (L.cfg.huongDan && L.p.z > 230) l.daHuongDan = true;
    if (!L.cfg.huongDan && vi === 0) l.daHuongDan = true;
    LP.ghiLuu(l);
    G.trangThai = 'ketqua';
    hudEl.classList.add('an');
    document.getElementById('goiY').className = '';
    LP.UI.ketQua({ diem: diem, met: met, xu: L.xu, xuThem: xuThem, heSo: L.cfg.heSo, kyLuc: kyLuc && diem > 0, ghiChu: ghi });
  };

  G.veTrangChu = function () {
    G.trangThai = 'menu'; G.L = null;
    hudEl.classList.add('an');
    LP.AmThanh.dungNhac();
    if (!G.demo || G.demo.cfg.vung !== G.luu.vungChon) G.doiVungDemo(G.luu.vungChon);
    G.demo.hinh = nvChon().hinh;
    LP.UI.trangChu();
  };

  /* ---------- Sự kiện trong lượt ---------- */
  var TEN_VP = function (k) { return LP.VP[k].icon + ' ' + LP.VP[k].ten; };
  function xuLySK(L) {
    var ds = L.laySK(), A = LP.AmThanh, l = G.luu;
    for (var i = 0; i < ds.length; i++) {
      var e = ds[i];
      ve.suKien(e);
      switch (e.e) {
        case 'xu': A.phat('xu'); break;
        case 'nhay': A.phat(e.cao ? 'nhayCao' : 'nhay'); break;
        case 'lan': A.phat('lan'); break;
        case 'doiLan': A.phat('doiLan'); break;
        case 'dap': A.phat('dap'); break;
        case 'vap': A.phat('vap'); A.phat('ngong'); break;
        case 'nga': A.phat('nga'); A.dungNhac(); break;
        case 'vo': A.phat('vo'); break;
        case 'van': A.phat('van'); LP.UI.bao('🛹 Lướt ván! Đỡ được 1 lần đâm'); break;
        case 'vanVo': A.phat('vanVo'); LP.UI.bao('Ván vỡ rồi!'); break;
        case 'vanXuoc': A.phat('vanVo'); LP.UI.bao('Ván Lửa còn chịu 1 lần nữa'); break;
        case 'khienVo': A.phat('khienVo'); break;
        case 'hetVan': LP.UI.bao('Hết lượt ván. Mua thêm ở cửa hàng nhé'); break;
        case 'vp': A.phat('vp'); LP.UI.bao(TEN_VP(e.vp)); break;
        case 'hop':
          A.phat('hop');
          LP.UI.bao('🎁 ' + (e.q.loai === 'xu' ? '+' + e.q.n + ' xu' : e.q.loai === 'van' ? '+1 lượt ván' : '+1 tim ❤️'), 'vang');
          break;
        case 'chu':
          A.phat('chu');
          var tu = LP.tuHomNay();
          l.sanChu.co = Math.min(tu.w.length, l.sanChu.co + 1);
          if (l.sanChu.co >= tu.w.length && !l.sanChu.xong) {
            l.sanChu.xong = true; l.xu += CB.SAN_CHU_XU;
            LP.UI.bao('🔤 Xong Săn Chữ "' + tu.ten + '"! +' + CB.SAN_CHU_XU + ' xu', 'vang');
          } else LP.UI.bao('🔤 Chữ ' + e.ch + ' · ' + tu.w.slice(0, l.sanChu.co) + '_'.repeat(tu.w.length - l.sanChu.co));
          LP.ghiLuu(l);
          break;
        case 'trumVao': A.phat('trum'); LP.UI.bao('👹 ' + LP.TRUM[e.i].ten + ' đuổi tới! Né đồ nó ném trong ' + LP.TRUM[e.i].tg + ' giây', 'lon'); break;
        case 'trumThua': A.phat('thang'); LP.UI.bao('🏆 ' + LP.TRUM[e.i].ten + ' mệt lả rồi! Bạn đã thoát!', 'vang'); break;
        case 'nem': A.phat('nem'); break;
        case 'coi': A.phat('coi'); break;
        case 'tangToc': A.phat('tangToc'); LP.UI.bao('⚡ Tăng tốc! ' + Math.round(e.v * 3.6) + ' km/h', 'toc'); break;
        case 'roi': A.phat('roi'); break;
        case 'het': moHoiSinh(); break;
      }
    }
  }
  function moHoiSinh() {
    G.trangThai = 'hoisinh'; G.hsT = 0;
    document.getElementById('goiY').className = '';
    LP.UI.hoiSinh(G.L.giaHoiSinh());
  }
  // Báo ngay khi vừa xong một nhiệm vụ trong lượt
  function kiemNV(L) {
    var l = G.luu, bo = LP.layBoNV(l.bo);
    for (var i = 0; i < 3; i++) {
      if (l.nvXong[i] || G.nvDaBao[i]) continue;
      if (LP.tienDoNV(l, i, L.tk) >= bo[i].n) {
        G.nvDaBao[i] = true; LP.AmThanh.phat('nv');
        LP.UI.bao('✅ Xong nhiệm vụ: ' + LP.moTaNV(bo[i]), 'xanh');
      }
    }
  }

  /* ---------- Điều khiển ---------- */
  function guiLenh(c) {
    if (G.trangThai === 'choi') {
      if (c === 'dung') tamDung();
      else if (c !== 'enter') G.L.lenh(c);
    } else if (G.trangThai === 'dung' && c === 'dung') G.tiepTuc();
    else if (c === 'enter') LP.UI.nutChinh();
  }
  LP.DieuKhien(cv, guiLenh);
  document.getElementById('nutDung').addEventListener('click', function () { tamDung(); });
  document.getElementById('nutVan').addEventListener('pointerdown', function (e) { e.stopPropagation(); if (G.trangThai === 'choi') G.L.lenh('van'); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) tamDung(); });
  addEventListener('resize', function () { ve.coKich(); });
  addEventListener('blur', function () { tamDung(); });

  /* ---------- Vòng lặp ---------- */
  var truoc = performance.now();
  function vong(now) {
    var dt = Math.min(0.05, Math.max(0, (now - truoc) / 1000)); truoc = now;
    try {
      if (G.trangThai === 'choi') {
        G.L.capNhat(dt);
        LP.AmThanh.tocDoNhac(G.L.tienDo());
        xuLySK(G.L);
        G.kiemT += dt;
        if (G.kiemT > 0.3) { G.kiemT = 0; kiemNV(G.L); }
        LP.UI.capNhatHud(G.L);
        ve.ve(G.L, dt);
      } else if (G.trangThai === 'menu') {
        G.demo.capNhat(dt); G.demo.laySK();
        ve.ve(G.demo, dt);
      } else {
        if (G.trangThai === 'hoisinh') {
          G.hsT += dt;
          LP.UI.capNhatDemNguoc(Math.max(0, 1 - G.hsT / 7));
          if (G.hsT > 7) G.ketThuc();
        }
        if (G.L) ve.ve(G.L, G.trangThai === 'dung' ? 0 : dt); else ve.ve(G.demo, dt);
      }
    } catch (err) { console.error(err); }
    requestAnimationFrame(vong);
  }

  LP.UI.khoiTao(G);
  G.doiVungDemo(G.luu.vungChon);
  LP.UI.trangChu();
  requestAnimationFrame(vong);
  LP.G = G; // để gỡ lỗi trong console
})();
