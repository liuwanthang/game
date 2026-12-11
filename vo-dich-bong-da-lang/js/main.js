/* =====================================================================
 * LUỒNG CHÍNH: khởi động, vòng lặp khung hình, bắt đầu/kết thúc trận,
 * xử lý các nút bấm trong giao diện (data-act).
 * ===================================================================== */
(function (VD) {
  'use strict';
  const CB = VD.CAN_BANG;
  const UI = VD.UI, R = VD.Ve, DK = VD.DieuKhien, AT = VD.AmThanh;
  const $ = (s) => document.querySelector(s);

  const G = VD.Game = {
    sn: null, cd: null, cheDo: 'chinh', tab: 'tran',
    tran: null, tranInfo: null, nen: null, tamDung: false, choKetQua: 0, giayTran: 0
  };

  /* ---------- Khởi động ---------- */
  function khoiDong() {
    G.cd = VD.Luu.docCaiDat();
    AT.bat = G.cd.amThanh;
    G.sn = VD.Luu.doc();
    R.khoiTao($('#cv'));
    DK.khoiTao($('#vung-choi'));
    DK.khiTamDung = () => { if (G.cheDo === 'tran') batTamDung(); };
    window.addEventListener('resize', () => R.doiKichThuoc());
    window.addEventListener('orientationchange', () => setTimeout(() => R.doiKichThuoc(), 200));
    document.addEventListener('visibilitychange', () => { if (document.hidden && G.cheDo === 'tran' && !G.tamDung) batTamDung(); });
    $('#ui').addEventListener('click', xuLyBam);
    $('#nut-dung').addEventListener('click', (e) => { e.stopPropagation(); batTamDung(); });
    // mở âm thanh ở lần chạm đầu tiên (yêu cầu của trình duyệt)
    const mo = () => { AT.mo(); window.removeEventListener('pointerdown', mo); window.removeEventListener('keydown', mo); };
    window.addEventListener('pointerdown', mo); window.addEventListener('keydown', mo);
    taoTranNen();
    UI.manChinh();
    requestAnimationFrame(vongLap);
  }

  /* ---------- Trận chạy nền ở màn hình chính ---------- */
  function taoTranNen() {
    const rng = VD.taoRng(Date.now() & 0xffff);
    const ds = VD.DOI_AI;
    const a = ds[Math.floor(rng() * ds.length)], b = ds[Math.floor(rng() * ds.length)];
    const doi = (d, seed) => {
      const ct = VD.taoDoiHinhCauThu(VD.taoRng(seed), 55, 70);
      return { ten: d[0], mau: d[1], phu: d[2], cauThu: VD.chonDoiHinhTuDong(ct, '2-3-1'), soDo: '2-3-1', s: 0.7 };
    };
    G.nen = VD.taoTran({ doi: [doi(a, 1), doi(b === a ? ds[0] : b, 2)], nguoi: false, phutMoiHiep: 30, hatGiong: Date.now() & 0xffff });
    G.nenSan = Math.floor(rng() * 6);
    R.datCamera(32);
  }

  /* ---------- Vòng lặp ---------- */
  let truoc = performance.now(), duBuoc = 0;
  const BUOC = 1 / 60;
  function vongLap(now) {
    let dt = Math.min(0.1, (now - truoc) / 1000);
    truoc = now;
    if (G.cheDo === 'tran' && G.tran) {
      const t = G.tran;
      if (!G.tamDung) {
        duBuoc += dt;
        let n = 0;
        while (duBuoc >= BUOC && n < 6) {
          const nhap = DK.doc();
          VD.capNhatTran(t, BUOC, nhap);
          duBuoc -= BUOC; n++;
          xuLySuKien(t);
          if (t.trangThai === 'nghiHiep' || t.trangThai === 'ketThuc') break;
        }
        if (n >= 6) duBuoc = 0;
        G.giayTran += dt;
        DK.capNhatNhan(t.bong.chu && t.bong.chu.doi === 0);
        if (G.tranInfo.loai === 'lamQuen') UI.capNhatNhac(G.giayTran);
        if (t.trangThai === 'nghiHiep' && !G.daBaoNghi) {
          G.daBaoNghi = true; AT.coi('dai'); DK.thaHet();
          setTimeout(() => { if (G.tran === t) { G.tamDung = true; anDieuKhien(true); UI.nghiHiep(t); } }, 900);
        }
        if (t.trangThai === 'ketThuc') {
          G.choKetQua += dt;
          if (G.choKetQua > 1.8 && !G.daXong) { G.daXong = true; ketThucTran(false); }
        }
      } else dt = 0.0001;
      R.veTran(t, dt, { san: G.tranInfo.san, hienChon: true, mua: G.muaTran, antoanDuoi: DK.camUng ? 4 : 0 });
    } else if (G.nen) {
      // trận nền ở menu
      duBuoc += dt;
      let n = 0;
      while (duBuoc >= BUOC && n < 4) { VD.capNhatTran(G.nen, BUOC, null); duBuoc -= BUOC; n++; G.nen.suKien.length = 0; }
      if (n >= 4) duBuoc = 0;
      if (G.nen.trangThai === 'ketThuc' || G.nen.trangThai === 'nghiHiep') taoTranNen();
      R.veTran(G.nen, dt, { san: G.nenSan, anHud: true });
    }
    requestAnimationFrame(vongLap);
  }

  /* ---------- Sự kiện trong trận → chữ & âm thanh ---------- */
  function xuLySuKien(t) {
    const nguoi = t.doi[0];
    for (const e of t.suKien) {
      switch (e.loai) {
        case 'chuyen': AT.da(0.2); break;
        case 'sut': AT.da(0.5 + e.luc * 0.5); break;
        case 'tacBong': if (e.thanhCong) AT.da(0.25); break;
        case 'banThang': {
          const ta = e.doi === 0;
          R.bao(ta ? 'VÀOOOO!' : 'Bàn thua…', { to: true, t: 2.4, mau: ta ? '#ffe14d' : '#ff8a8a', phu: (e.phanLuoi ? 'Phản lưới — ' : '') + e.ten + ' ' + e.phut + "'" });
          AT.reo(ta ? 1 : 0.5, 3); AT.coi('ngan');
          if (ta) { R.banHoaGiay(nguoi.mau); R.rung = 2.2; }
          break;
        }
        case 'cuuThua': R.bao('Cứu thua!', { mau: '#9fe870' }); AT.reo(0.5, 1.2); break;
        case 'batBong': R.bao('Thủ môn bắt gọn'); break;
        case 'cotDoc': R.bao('Trúng cột dọc!', { mau: '#ffcc00' }); AT.reo(0.6, 1.5); AT.da(0.9); break;
        case 'xaNgang': R.bao('Trúng xà ngang!', { mau: '#ffcc00' }); AT.reo(0.6, 1.5); AT.da(0.9); break;
        case 'phatGoc': R.bao('Phạt góc'); AT.coi('ngan'); break;
        case 'nemBien': R.bao('Ném biên'); break;
        case 'phatBong': R.bao('Phát bóng'); break;
        case 'phat': R.bao('Đá phạt'); break;
        case 'phamLoi': AT.coi('ngan'); R.bao('Phạm lỗi! (' + e.ten + ')', { mau: '#ff8a5c' }); break;
        case 'phatDen': R.bao('PHẠT ĐỀN!', { to: true, t: 1.6, mau: '#ff5d5d', phu: e.doi === 0 ? 'Bấm lên/xuống chọn góc, giữ rồi thả Sút' : 'Bấm lên/xuống để đoán hướng bay người' }); AT.coi('dai'); break;
        case 'hetHiep1': R.bao('Hết hiệp 1', { to: true, t: 1.5 }); break;
        case 'ketThuc': R.bao('Hết giờ!', { to: true, t: 1.8 }); AT.coi('ket'); break;
      }
    }
    t.suKien.length = 0;
  }

  /* ---------- Bắt đầu / kết thúc trận ---------- */
  function batDauTran(tranInfo) {
    const sn = G.sn;
    G.tranInfo = tranInfo;
    const cfg = VD.cauHinhTran(sn, tranInfo, G.cd);
    if (tranInfo.loai === 'giaoHuu') cfg.doi[1].s = VD.tinhSucManhAI(sn, tranInfo);
    G.tran = VD.taoTran(cfg);
    G.muaTran = cfg.mua;
    G.cheDo = 'tran'; G.tamDung = false; G.choKetQua = 0; G.daXong = false; G.daBaoNghi = false; G.giayTran = 0;
    R.thongBao = []; R.hoaGiay = []; R.datCamera(32);
    UI.an();
    anDieuKhien(false);
    AT.mo(); AT.nenKhanGia(true, VD.SAN[tranInfo.san].dong + 0.3); AT.coi('dai');
    R.bao(tranInfo.ten, { t: 2.2 });
    if (DK.camUng && window.innerHeight > window.innerWidth) UI.toast('📱 Xoay ngang màn hình để nhìn sân rộng hơn');
    DK.dangChoi = true;
  }

  function anDieuKhien(an) {
    document.body.classList.toggle('dang-choi', !an);
    if (an) DK.thaHet();
  }

  // Kết thúc trận (boCuoc: thua 0-3; moPhongConLai: mô phỏng nốt)
  function ketThucTran(cheDo) {
    const t = G.tran, tran = G.tranInfo, sn = G.sn;
    let a = t.doi[0].banThang, b = t.doi[1].banThang;
    let moPhong = false;
    const ghiBan = t.ghiBan.slice();
    if (cheDo === 'boCuoc') { a = 0; b = 3; ghiBan.length = 0; }
    if (cheDo === 'moPhong') {
      const conLai = Math.max(0, 1 - t.dongHo / (t.thoiGianHiep * 2));
      const rng = VD.taoRng(Date.now() & 0xffffff);
      const r = VD.moPhongNhanh(VD.layDoi(sn, 'nguoi').diem, VD.layDoi(sn, tran.doiThu).diem, rng);
      for (let i = 0; i < r.a; i++) if (rng() < conLai) { a++; ghiBan.push({ doi: 0, ten: 'Mô phỏng', phut: 90, kc: 0 }); }
      for (let i = 0; i < r.b; i++) if (rng() < conLai) { b++; ghiBan.push({ doi: 1, ten: 'Mô phỏng', phut: 90, kc: 0 }); }
      moPhong = conLai > 0.5;
    }
    let pen = null;
    if (tran.loai === 'cup' && a === b) pen = luanLuu();
    const kq = { a, b, ghiBan, moPhong, pen };
    const nvTruoc = VD.soNhiemVuChoNhan(sn);
    const tom = VD.ghiKetQua(sn, tran, kq);
    ghiGanDay(sn, tran, a, b);
    VD.Luu.ghi(sn);
    G.cheDo = 'ketQua'; G.tamDung = true; DK.dangChoi = false;
    anDieuKhien(true);
    AT.nenKhanGia(false);
    UI.capNhatNhac(-1);
    UI.ketQua({ t, tom, tran, kq, nvMoi: VD.soNhiemVuChoNhan(sn) - nvTruoc });
  }

  function luanLuu() {
    const rng = VD.taoRng(Date.now() & 0xffffff);
    let p1 = 0, p2 = 0;
    for (let k = 0; k < 5; k++) { if (rng() < 0.78) p1++; if (rng() < 0.72) p2++; }
    while (p1 === p2) { if (rng() < 0.78) p1++; if (rng() < 0.72) p2++; }
    return [p1, p2];
  }

  function ghiGanDay(sn, tran, a, b) {
    if (tran.loai === 'giaoHuu' || tran.loai === 'lamQuen') return;
    sn.ganDay = sn.ganDay || [];
    sn.ganDay.unshift({ a, b, doi: VD.layDoi(sn, tran.doiThu).ten });
    if (sn.ganDay.length > 5) sn.ganDay.pop();
  }

  function moPhongTuTruSo() {
    const sn = G.sn; const tran = VD.tranTiepTheo(sn);
    if (!tran) return;
    const rng = VD.taoRng(Date.now() & 0xffffff);
    const r = VD.moPhongNhanh(VD.layDoi(sn, 'nguoi').diem, VD.layDoi(sn, tran.doiThu).diem, rng);
    const ghiBan = [];
    for (let i = 0; i < r.a; i++) ghiBan.push({ doi: 0, ten: VD.chon(rng, VD.layDoi(sn, 'nguoi').chinh.slice(1)).ten, phut: 1 + Math.floor(rng() * 90), kc: 0 });
    for (let i = 0; i < r.b; i++) ghiBan.push({ doi: 1, ten: VD.chon(rng, VD.layDoi(sn, tran.doiThu).chinh.slice(1)).ten, phut: 1 + Math.floor(rng() * 90), kc: 0 });
    ghiBan.sort((x, y) => x.phut - y.phut);
    const pen = tran.loai === 'cup' && r.a === r.b ? luanLuu() : null;
    const kq = { a: r.a, b: r.b, ghiBan, moPhong: true, pen };
    const nvTruoc = VD.soNhiemVuChoNhan(sn);
    const tom = VD.ghiKetQua(sn, tran, kq);
    ghiGanDay(sn, tran, r.a, r.b);
    VD.Luu.ghi(sn);
    G.cheDo = 'ketQua';
    UI.ketQua({ t: null, tom, tran, kq, nvMoi: VD.soNhiemVuChoNhan(sn) - nvTruoc });
  }

  function batTamDung() {
    if (G.cheDo !== 'tran' || G.tamDung) return;
    G.tamDung = true;
    anDieuKhien(true);
    UI.tamDung(G.tranInfo.loai === 'lamQuen');
  }

  function veTruSo(tab) {
    G.cheDo = 'truSo'; G.tran = null; G.tamDung = false;
    DK.dangChoi = false;
    anDieuKhien(true);
    UI.truSo(tab);
  }

  /* ---------- Xử lý nút bấm trong giao diện ---------- */
  function xuLyBam(e) {
    const el = e.target.closest('[data-act]');
    if (!el) return;
    const act = el.dataset.act, d = el.dataset;
    const sn = G.sn;
    AT.mo(); AT.bam();
    const luu = () => VD.Luu.ghi(G.sn);
    switch (act) {
      case 'tiepTuc': veTruSo('tran'); break;
      case 'moTaoMoi': UI.taoMoi(); break;
      case 'veChinh': G.cheDo = 'chinh'; G.tran = null; anDieuKhien(true); UI.manChinh(); break;
      case 'chonAo': G.taoAo = +d.i; UI.taoMoi(); break;
      case 'chonKho': G.taoKho = d.k; UI.taoMoi(); break;
      case 'lapDoi': {
        const ten = ($('#ten-doi').value || '').trim() || 'Làng Đông';
        G.sn = VD.taoSuNghiep({ tenDoi: ten.slice(0, 18), ao: G.taoAo || 0, doKho: G.taoKho || 'thuong' });
        luu(); G.tab = 'tran'; veTruSo('tran');
        UI.toast('Chào mừng ' + ten + '! Đá trận làm quen trước nhé.');
        break;
      }
      case 'huongDan': UI.huongDan(false); break;
      case 'dongHuongDan': G.sn && G.cheDo === 'truSo' ? veTruSo() : UI.manChinh(); break;
      case 'caiDat': UI.caiDat(); break;
      case 'dongCaiDat': G.xacNhanXoa = false; if (G.quayLaiCaiDat === 'truSo' && G.sn) veTruSo(); else UI.manChinh(); break;
      case 'cdPhut': G.cd.phutMoiHiep = +d.v; VD.Luu.ghiCaiDat(G.cd); UI.caiDat(G.quayLaiCaiDat); break;
      case 'cdKho': sn.doKho = d.k; luu(); UI.caiDat(G.quayLaiCaiDat); break;
      case 'cdAm': G.cd.amThanh = d.v === '1'; AT.datBat(G.cd.amThanh); VD.Luu.ghiCaiDat(G.cd); UI.caiDat(G.quayLaiCaiDat); break;
      case 'cdDoi': G.cd.tuDoiNguoi = d.v === '1'; VD.Luu.ghiCaiDat(G.cd); UI.caiDat(G.quayLaiCaiDat); break;
      case 'xoaSN':
        if (!G.xacNhanXoa) { G.xacNhanXoa = true; UI.caiDat(G.quayLaiCaiDat); }
        else { G.xacNhanXoa = false; VD.Luu.xoa(); G.sn = null; G.cheDo = 'chinh'; UI.manChinh(); UI.toast('Đã xoá sự nghiệp'); }
        break;
      case 'tab': G.xacNhanBan = null; veTruSo(d.k); break;
      case 'daTran': { const tr = VD.tranTiepTheo(sn); if (tr) batDauTran(tr); break; }
      case 'moPhong': moPhongTuTruSo(); break;
      case 'giaoHuu': UI.giaoHuu(); break;
      case 'daGiaoHuu': {
        const dt = VD.layDoi(sn, d.id);
        batDauTran({ loai: 'giaoHuu', doiThu: d.id, nha: true, san: 5, hang: dt.hang, ten: 'Giao hữu với ' + dt.ten });
        break;
      }
      case 'ketThucMua': { const tom = VD.ketThucMua(sn); luu(); G.cheDo = 'tongKet'; UI.ketThucMua(tom); break; }
      case 'veTruSo': veTruSo('tran'); break;
      case 'hiep2':
        VD.tiepTucHiep2(G.tran); G.tamDung = false; UI.an(); anDieuKhien(false); AT.coi('dai');
        break;
      case 'tiepTucTran': G.tamDung = false; UI.an(); anDieuKhien(false); break;
      case 'moPhongConLai': if (G.tranInfo.loai === 'giaoHuu' || G.tranInfo.loai === 'lamQuen') ketThucTran(false); else ketThucTran('moPhong'); break;
      case 'boTran': ketThucTran(G.tranInfo.loai === 'lamQuen' || G.tranInfo.loai === 'giaoHuu' ? false : 'boCuoc'); break;
      case 'batTatAm': G.cd.amThanh = !AT.bat; AT.datBat(G.cd.amThanh); VD.Luu.ghiCaiDat(G.cd); UI.tamDung(G.tranInfo.loai === 'lamQuen'); if (G.cd.amThanh) AT.nenKhanGia(true); break;
      case 'huongDanTrongTran': UI.huongDan(true); break;
      case 'quayTamDung': UI.tamDung(G.tranInfo.loai === 'lamQuen'); break;
      // Đội hình
      case 'soDo': { const loi = VD.doiSoDo(sn, d.k); if (loi) UI.toast(loi, 'loi'); else luu(); UI.truSo('doi'); break; }
      case 'chonCT': {
        if (!d.id) break;
        if (G.chonCT && G.chonCT !== d.id) { VD.doiCho(sn, G.chonCT, d.id); G.chonCT = null; luu(); UI.toast('Đã đổi chỗ'); }
        else G.chonCT = G.chonCT === d.id ? null : d.id;
        UI.truSo('doi');
        break;
      }
      case 'tuXep': sn.doiNguoi.doiHinh = VD.chonDoiHinhTuDong(sn.doiNguoi.cauThu, sn.doiNguoi.soDo).map((c) => c.id); G.chonCT = null; luu(); UI.truSo('doi'); break;
      // Chuyển nhượng
      case 'mua': {
        const loi = VD.muaCauThu(sn, d.id);
        if (loi) UI.toast(loi, 'loi');
        else { luu(); UI.toast('Đã chiêu mộ! Vào Đội hình để xếp vào sân'); }
        UI.truSo('cho'); break;
      }
      case 'ban': {
        if (G.xacNhanBan !== d.id) { G.xacNhanBan = d.id; UI.truSo('cho'); break; }
        G.xacNhanBan = null;
        const loi = VD.banCauThu(sn, d.id);
        if (loi) UI.toast(loi, 'loi'); else { luu(); UI.toast('Đã bán cầu thủ'); }
        UI.truSo('cho'); break;
      }
      // Luyện tập
      case 'chonTap': G.tapCT = d.id; UI.truSo('tap'); break;
      case 'tap': {
        const r = VD.luyenTap(sn, G.tapCT, d.k);
        if (r.loi) UI.toast(r.loi, 'loi');
        else { luu(); UI.toast(r.tang > 0 ? VD.TEN_CHI_SO[d.k] + ' +' + r.tang : 'Không tăng được (chạm tiềm năng)'); }
        UI.truSo('tap'); break;
      }
      case 'nangCap': { const loi = VD.nangCapCoSo(sn, d.k); if (loi) UI.toast(loi, 'loi'); else { luu(); UI.toast('Đã nâng cấp ' + VD.CO_SO[d.k].ten); } UI.truSo('coso'); break; }
      case 'nhanNv': { const tien = VD.nhanThuongNhiemVu(sn, d.id); if (tien) { luu(); UI.toast('+' + tien + ' xu'); } UI.truSo('nv'); break; }
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', khoiDong);
  else khoiDong();
})(globalThis.VD = globalThis.VD || {});
