/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — LUỒNG CHÍNH
   Vòng lặp khung hình, vào/ra trận, điều khiển (phím + nút cảm ứng),
   co giãn canvas theo màn hình.
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
  var W = 0, H = 0, dpr = 1;
  var $ = function (id) { return document.getElementById(id); };

  RDT.save = RDT.taiSave();
  RDT.amThanh.batTat(RDT.save.caiDat.amThanh);

  var G = RDT.Game = {
    trangThai: 'menu',   // 'menu' | 'tran'
    tran: null, ve: null, ctx: null,
    tocDo: 1, demNguoc: 0, tamDung: false, daXuLyKQ: false, choKQ: 0
  };

  /* ---------------- Co giãn canvas ---------------- */
  function doiCo() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
  }
  window.addEventListener('resize', doiCo);
  doiCo();

  function uiDuoi() { var e = $('tranNut'); return e ? e.offsetHeight + 6 : 90; }

  /* ---------------- Vào trận / về sảnh ---------------- */
  G.vaoTran = function (c) {
    var sv = RDT.save;
    var csA = RDT.chiSoNguoiChoi(sv);
    var csB = c.loai === 'giai' ? RDT.chiSoDoiThu(c.g, c.i) : RDT.chiSoLeoHang(c.hang);
    G.tran = new RDT.TranDau(csA, csB, { auto: sv.caiDat.auto });
    G.ve = new RDT.VeTran(c.loai === 'giai' ? c.g : 5);
    G.ctx = c;
    G.tocDo = sv.caiDat.tocDo;
    G.demNguoc = 3.4; G.tamDung = false; G.daXuLyKQ = false; G.choKQ = 0; G.daNhacUlt = false;
    G.trangThai = 'tran';
    document.body.classList.add('dangTran');
    $('manHinh').innerHTML = '';
    RDT.UI.xemTruoc = [];
    capNhatNut();
  };
  G.veSanh = function (tab) {
    G.trangThai = 'menu';
    document.body.classList.remove('dangTran');
    RDT.UI.sanh(tab);
  };

  function ketThucTran() {
    G.daXuLyKQ = true;
    var kq = G.tran.ketQua();
    var ra = RDT.ketThucTran(RDT.save, G.ctx, kq);
    RDT.ghiSave(RDT.save);
    RDT.UI.ketQua(G.ctx, kq, ra);
  }

  /* ---------------- Âm thanh theo sự kiện trận ---------------- */
  function phatTieng(e) {
    var A = RDT.amThanh;
    switch (e.loai) {
      case 'trung': A.phat(e.crit ? 'chiMang' : 'trung'); break;
      case 'cham': A.phat('cham'); break;
      case 'ban': A.phat(e.kieu === 'sung' ? 'ban' : e.kieu); break;
      case 'set': A.phat('set'); break;
      case 'tia': A.phat('tia'); break;
      case 'no': if (!e.nho) A.phat('no'); break;
      case 'ne': A.phat('ne'); break;
      case 'ult': A.phat('ult'); break;
      case 'pk': A.phat('pk'); break;
      case 'hoi': A.phat('hoi'); break;
      case 'chet': A.phat('no'); break;
    }
  }

  /* ---------------- Vòng lặp ---------------- */
  var truoc = performance.now();
  function vong(now) {
    var dt = Math.min(0.05, Math.max(0, (now - truoc) / 1000));
    truoc = now;
    try {
      if (G.trangThai === 'tran') buocTran(dt);
      else veMenu(now / 1000);
    } catch (err) { console.error(err); }
    requestAnimationFrame(vong);
  }

  function buocTran(dt) {
    var t = G.tran;
    if (!G.tamDung && !RDT.UI.hopMo() || (G.daXuLyKQ)) {
      if (G.demNguoc > 0) {
        var cu = Math.ceil(G.demNguoc - 0.4);
        G.demNguoc -= dt;
        var moi = Math.ceil(G.demNguoc - 0.4);
        if (moi !== cu) RDT.amThanh.phat(moi > 0 ? 'dem' : 'batDau');
        G.ve.capNhat(dt);
      } else {
        var k = t.ketThuc ? Math.min(G.tocDo, 0.4) : G.tocDo;   // chậm lại khi kết thúc
        if (G.ve.dungHinh > 0) G.ve.dungHinh -= dt;   // khựng hình một chút khi chí mạng
        else t.capNhat(dt * k);
        for (var i = 0; i < t.sk.length; i++) { G.ve.suKien(t.sk[i], t); phatTieng(t.sk[i]); }
        t.sk.length = 0;
        G.ve.capNhat(dt * k);
        if (t.ketThuc && !G.daXuLyKQ) { G.choKQ += dt; if (G.choKQ > 1.8) ketThucTran(); }
      }
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    G.ve.ve(ctx, W, H, t, uiDuoi());
    // đếm ngược
    if (G.demNguoc > 0) {
      var n = Math.ceil(G.demNguoc - 0.4);
      var p = (G.demNguoc - 0.4) % 1;
      ctx.save();
      ctx.textAlign = 'center'; ctx.font = '900 ' + Math.round(70 + p * 40) + 'px system-ui, sans-serif';
      ctx.lineWidth = 8; ctx.strokeStyle = '#000'; ctx.fillStyle = n > 0 ? '#fff' : '#ffe14a';
      var txt = n > 0 ? String(n) : 'ĐẤU!';
      ctx.strokeText(txt, W / 2, H * 0.42); ctx.fillText(txt, W / 2, H * 0.42);
      ctx.restore();
    }
    capNhatNut();
  }

  // Vẽ các robot xem trước trong menu
  function veMenu(T) {
    var ds = RDT.UI.xemTruoc;
    for (var i = ds.length - 1; i >= 0; i--) {
      var m = ds[i];
      if (!m.c.isConnected) { ds.splice(i, 1); continue; }
      if (m.c.offsetParent === null) continue;
      RDT.UI.veXemTruoc(m, T + i * 0.7);
    }
  }

  /* ---------------- Nút trong trận ---------------- */
  var nut = {
    ult: $('nutUlt'), pk: $('nutPK'), auto: $('nutAuto'), toc: $('nutTocDo'), dung: $('nutDung')
  };
  function capNhatNut() {
    if (G.trangThai !== 'tran' || !G.tran) return;
    var r = G.tran.r[0];
    var nl = r.cs.loi ? Math.min(1, r.nl / CB.NANG_LUONG_TOI_DA) : 0;
    nut.ult.style.setProperty('--p', nl);
    nut.ult.classList.toggle('san', nl >= 1 && !G.tran.ketThuc);
    // Mấy trận đầu: nhắc người chơi mới bấm tuyệt chiêu
    if (nl >= 1 && !G.tran.auto[0] && !G.daNhacUlt && RDT.save.tk.ult < 3 && !G.tran.ketThuc) {
      G.daNhacUlt = true;
      RDT.UI.bao('⚡ Năng lượng đầy! Bấm nút Tuyệt chiêu (phím Q)', 'tot');
    }
    nut.ult.querySelector('small').textContent = r.cs.loi ? RDT.ULT_TEN[r.cs.loi.ult][0] : 'Không có lõi';
    if (r.cs.pk) {
      var pkP = 1 - r.pkCd / r.cs.pk.hoi;
      nut.pk.style.setProperty('--p', Math.max(0, Math.min(1, pkP)));
      nut.pk.classList.toggle('san', r.pkCd <= 0 && !G.tran.ketThuc);
      nut.pk.querySelector('small').textContent = RDT.PK_NGAN[r.cs.pk.kieu];
      nut.pk.style.visibility = 'visible';
    } else nut.pk.style.visibility = 'hidden';
    nut.auto.classList.toggle('bat', G.tran.auto[0]);
    nut.auto.querySelector('small').textContent = G.tran.auto[0] ? 'Auto: BẬT' : 'Auto: TẮT';
    nut.toc.querySelector('b').textContent = 'x' + G.tocDo;
  }

  function lenhUlt() { if (G.tran && !G.tran.ketThuc && G.demNguoc <= 0) G.tran.yeuCau[0].ult = true; }
  function lenhPK() { if (G.tran && !G.tran.ketThuc && G.demNguoc <= 0) G.tran.yeuCau[0].pk = true; }
  function lenhAuto() {
    if (!G.tran) return;
    G.tran.auto[0] = !G.tran.auto[0];
    RDT.save.caiDat.auto = G.tran.auto[0]; RDT.ghiSave(RDT.save);
    RDT.amThanh.phat('bam');
  }
  function lenhTocDo() {
    G.tocDo = G.tocDo % 3 + 1;
    RDT.save.caiDat.tocDo = G.tocDo; RDT.ghiSave(RDT.save);
    RDT.amThanh.phat('bam');
  }
  function lenhDung() {
    if (!G.tran || G.tran.ketThuc || RDT.UI.hopMo()) return;
    G.tamDung = true;
    RDT.amThanh.phat('bam');
    RDT.UI.hop('<h2>⏸ Tạm dừng</h2><div class="hang"><button class="nut lon vang" id="tdTiep">▶ Chơi tiếp</button></div>' +
      '<div class="hang"><button class="nut" id="tdHD">📖 Hướng dẫn</button><button class="nut do" id="tdBo">🏳️ Bỏ cuộc</button></div>', 'khoa');
    $('tdTiep').onclick = function () { RDT.amThanh.phat('bam'); RDT.UI.dongHop(); G.tamDung = false; };
    $('tdHD').onclick = function () { RDT.UI.huongDan(function () { lenhDungLai(); }); };
    $('tdBo').onclick = function () {
      RDT.UI.dongHop(); G.tamDung = false;
      G.tran.r[0].hp = -1; G.demNguoc = 0;
    };
  }
  function lenhDungLai() { G.tamDung = false; lenhDung(); }

  // Dùng pointerdown để bấm nhạy trên điện thoại
  function gan(el, fn) {
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); RDT.amThanh.moKhoa(); fn(); });
  }
  gan(nut.ult, lenhUlt); gan(nut.pk, lenhPK); gan(nut.auto, lenhAuto); gan(nut.toc, lenhTocDo); gan(nut.dung, lenhDung);

  document.addEventListener('keydown', function (e) {
    RDT.amThanh.moKhoa();
    var k = e.key.toLowerCase();
    if (G.trangThai === 'tran' && !RDT.UI.hopMo()) {
      if (k === 'q' || k === ' ') { lenhUlt(); e.preventDefault(); }
      else if (k === 'w' || k === 'e') lenhPK();
      else if (k === 'a') lenhAuto();
      else if (k === 'f') lenhTocDo();
      else if (k === 'p' || k === 'escape') lenhDung();
    } else if (k === 'escape' && RDT.UI.hopMo() && !$('hop').classList.contains('khoa')) {
      RDT.UI.dongHop();
    }
  });

  // Rời tab khi đang đấu → tự tạm dừng
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && G.trangThai === 'tran' && G.tran && !G.tran.ketThuc) lenhDung();
  });
  // Mở khoá âm thanh ở lần chạm đầu tiên (trình duyệt điện thoại yêu cầu)
  document.addEventListener('pointerdown', function () { RDT.amThanh.moKhoa(); }, { once: true });

  /* ---------------- Bắt đầu ---------------- */
  RDT.UI.manChao();
  requestAnimationFrame(vong);
})();
