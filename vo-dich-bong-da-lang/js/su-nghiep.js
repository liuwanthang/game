/* =====================================================================
 * SỰ NGHIỆP: mùa giải, lịch thi đấu, bảng xếp hạng, cúp, lên/xuống hạng,
 * chuyển nhượng, luyện tập, cơ sở vật chất, nhiệm vụ.
 * Không đụng DOM — chạy được trong node để kiểm thử.
 * ===================================================================== */
(function (VD) {
  'use strict';
  const CB = VD.CAN_BANG;
  const kep = VD.kep;
  const SO_VONG = 14;            // 8 đội đá vòng tròn 2 lượt
  const VONG_CUP_SAU = [4, 8, 12]; // cúp chen vào sau các vòng giải này

  /* ---------- Đội hình ---------- */
  // Chọn 7 người đá chính hợp với sơ đồ (ưu tiên đúng vị trí, chỉ số cao)
  VD.chonDoiHinhTuDong = function (cauThu, soDo) {
    const sd = VD.SO_DO[soDo] || VD.SO_DO['2-3-1'];
    const da = new Set(); const kq = [];
    for (const vt of sd.vt) {
      let best = null;
      for (const c of cauThu) if (!da.has(c) && c.vt === vt && (!best || VD.chiSoTong(c) > VD.chiSoTong(best))) best = c;
      if (!best) for (const c of cauThu) if (!da.has(c) && c.vt !== 'TM' && (!best || VD.chiSoTong(c) > VD.chiSoTong(best))) best = c;
      if (!best) for (const c of cauThu) if (!da.has(c)) { best = c; break; }
      da.add(best); kq.push(best);
    }
    return kq;
  };

  VD.diemDoi = function (ds) {
    if (!ds.length) return 0;
    return Math.round(ds.reduce((s, c) => s + VD.chiSoTong(c), 0) / ds.length);
  };

  /* ---------- Tạo sự nghiệp mới ---------- */
  VD.taoSuNghiep = function (opt) {
    const hat = opt.hatGiong || (Date.now() % 1e9);
    const rng = VD.taoRng(hat);
    VD.datDemId(1);
    const ao = VD.AO_DAU[opt.ao || 0];
    const sn = {
      phienBan: 1, hatGiong: hat, demRng: 0,
      tenDoi: opt.tenDoi || 'Làng Đông', mau: ao.mau, phu: ao.phu, ao: opt.ao || 0,
      doKho: opt.doKho || 'thuong',
      mua: 1, hang: 0, tien: CB.TIEN_BAN_DAU, diemTap: 6,
      coSo: { sanTap: 0, khanDai: 0, yTe: 0 },
      tk: { tran: 0, thang: 0, hoa: 0, thua: 0, banThang: 0, banThua: 0, sachLuoi: 0, hattrick: 0, thangDam: 0,
        banXa: 0, batBai: 0, batBaiDaiNhat: 0, daTay: 0, muaCauThu: 0, luyenTap: 0, coSoMax: 0, chiSoMax: 0,
        hangCao: 0, cup: 0, vdqg: 0, thangKho: 0 },
      daNhan: {}, lamQuen: true, lichSu: [], tinTuc: []
    };
    // Đội của người chơi
    const [a, b] = CB.CHI_SO_DOI_NGUOI_BAN_DAU;
    const ct = VD.taoDoiHinhCauThu(rng, a, b);
    sn.doiNguoi = { cauThu: ct, soDo: '2-3-1', doiHinh: VD.chonDoiHinhTuDong(ct, '2-3-1').map((c) => c.id) };
    // 31 đội AI, chia 4 hạng (Hạng Xã có 7 đội AI)
    sn.doiAI = [];
    let idx = 0;
    for (let h = 0; h < 4; h++) {
      const soDoi = h === 0 ? 7 : 8;
      const [lo, hi] = CB.CHI_SO_DOI_THEO_HANG[h];
      for (let k = 0; k < soDoi; k++) {
        const [ten, mau, phu] = VD.DOI_AI[idx];
        const muc = Math.round(lo + (hi - lo) * (k / (soDoi - 1)));
        const soDo = VD.chon(rng, ['2-3-1', '3-2-1', '2-2-2', '3-1-2']);
        sn.doiAI.push({ id: 'a' + idx, ten, mau, phu, hang: h, soDo, cauThu: VD.taoDoiHinhCauThu(rng, muc - 3, muc + 3) });
        idx++;
      }
    }
    sn.cho = taoCho(sn, rng);
    batDauMua(sn);
    return sn;
  };

  function rngSN(sn) {
    // RNG có hạt giống thay đổi theo mỗi lần dùng (để tải lại vẫn ổn định)
    sn.demRng = (sn.demRng || 0) + 1;
    return VD.taoRng((sn.hatGiong * 31 + sn.demRng * 7919) >>> 0);
  }

  /* ---------- Tra cứu đội ---------- */
  VD.layDoi = function (sn, id) {
    if (id === 'nguoi') {
      const dn = sn.doiNguoi;
      const ds = dn.doiHinh.map((i) => dn.cauThu.find((c) => c.id === i)).filter(Boolean);
      return { id, ten: sn.tenDoi, mau: sn.mau, phu: sn.phu, soDo: dn.soDo, chinh: ds, cauThu: dn.cauThu, diem: VD.diemDoi(ds), hang: sn.hang };
    }
    const d = sn.doiAI.find((x) => x.id === id);
    const chinh = VD.chonDoiHinhTuDong(d.cauThu, d.soDo);
    return { id, ten: d.ten, mau: d.mau, phu: d.phu, soDo: d.soDo, chinh, cauThu: d.cauThu, diem: VD.diemDoi(chinh), hang: d.hang };
  };
  VD.cacDoiTrongHang = function (sn, h) {
    const ds = sn.doiAI.filter((d) => d.hang === h).map((d) => d.id);
    if (h === sn.hang) ds.push('nguoi');
    return ds;
  };

  /* ---------- Mùa giải ---------- */
  function lichVongTron(ids) {
    // Phương pháp xoay vòng cho 8 đội → 7 vòng, mỗi vòng 4 cặp
    const n = ids.length, a = ids.slice(), vong = [];
    for (let r = 0; r < n - 1; r++) {
      const cap = [];
      for (let i = 0; i < n / 2; i++) {
        const x = a[i], y = a[n - 1 - i];
        cap.push(r % 2 === 0 ? [x, y] : [y, x]);
      }
      vong.push(cap);
      a.splice(1, 0, a.pop());
    }
    return vong;
  }

  function batDauMua(sn) {
    const rng = rngSN(sn);
    const ids = VD.cacDoiTrongHang(sn, sn.hang);
    // xáo trộn
    for (let i = ids.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [ids[i], ids[j]] = [ids[j], ids[i]]; }
    let luot1 = lichVongTron(ids);
    // Hai vòng đầu gặp 2 đội yếu nhất (giúp làm quen)
    const doiThuCua = (v) => { const c = v.find((p) => p.includes('nguoi')); return c[0] === 'nguoi' ? c[1] : c[0]; };
    luot1.sort((v1, v2) => VD.layDoi(sn, doiThuCua(v1)).diem - VD.layDoi(sn, doiThuCua(v2)).diem);
    const yeu = luot1.slice(0, 2), conLai = luot1.slice(2);
    for (let i = conLai.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [conLai[i], conLai[j]] = [conLai[j], conLai[i]]; }
    luot1 = yeu.concat(conLai);
    const luot2 = luot1.map((v) => v.map(([x, y]) => [y, x]));
    sn.vongGiai = luot1.concat(luot2);
    sn.bxh = {};
    for (const id of ids) sn.bxh[id] = { tran: 0, thang: 0, hoa: 0, thua: 0, bt: 0, bb: 0, diem: 0 };
    // Lịch của người chơi
    sn.lich = [];
    for (let v = 0; v < SO_VONG; v++) {
      sn.lich.push({ loai: 'giai', vong: v });
      const c = VONG_CUP_SAU.indexOf(v + 1);
      if (c >= 0) sn.lich.push({ loai: 'cup', vong: c });
    }
    sn.buoc = 0;
    // Cúp: người chơi + 3 đội cùng hạng + 4 đội hạng trên (ở hạng cao nhất thì lấy hạng dưới)
    const cung = VD.cacDoiTrongHang(sn, sn.hang).filter((x) => x !== 'nguoi');
    const hk = sn.hang < 3 ? sn.hang + 1 : sn.hang - 1;
    const khac = VD.cacDoiTrongHang(sn, hk);
    const xao = (m) => { for (let i = m.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [m[i], m[j]] = [m[j], m[i]]; } return m; };
    const doiCup = ['nguoi'].concat(xao(cung).slice(0, 3), xao(khac).slice(0, 4));
    // xếp nhánh: người chơi gặp đội cùng hạng ở tứ kết
    const nhanh = [doiCup[0], doiCup[1], doiCup[4], doiCup[2], doiCup[5], doiCup[3], doiCup[6], doiCup[7]];
    sn.cup = { conLai: nhanh, vong: 0, biLoai: false, voDich: null, ketQua: [] };
    sn.ketThucMua = false;
  }

  VD.TEN_VONG_CUP = ['Tứ kết', 'Bán kết', 'Chung kết'];

  // Trận tiếp theo của người chơi (null nếu hết mùa)
  VD.tranTiepTheo = function (sn) {
    if (sn.lamQuen) {
      const yeu = sn.doiAI.filter((d) => d.hang === 0).map((d) => VD.layDoi(sn, d.id)).sort((a, b) => a.diem - b.diem)[0];
      return { loai: 'lamQuen', doiThu: yeu.id, nha: true, san: 0, ten: 'Giao hữu làm quen' };
    }
    while (sn.buoc < sn.lich.length) {
      const f = sn.lich[sn.buoc];
      if (f.loai === 'giai') {
        const cap = sn.vongGiai[f.vong].find((c) => c.includes('nguoi'));
        const nha = cap[0] === 'nguoi';
        return { loai: 'giai', vong: f.vong, doiThu: nha ? cap[1] : cap[0], nha, san: nha ? VD.GIAI[sn.hang].san : Math.min(5, VD.GIAI[sn.hang].san), ten: VD.GIAI[sn.hang].ten + ' — Vòng ' + (f.vong + 1) };
      }
      if (f.loai === 'cup') {
        if (sn.cup.biLoai || sn.cup.vong !== f.vong) {
          // Người chơi đã bị loại: các trận cúp tự mô phỏng
          moPhongVongCup(sn, null);
          sn.buoc++;
          continue;
        }
        const i = sn.cup.conLai.indexOf('nguoi');
        const doiThu = sn.cup.conLai[i % 2 === 0 ? i + 1 : i - 1];
        return { loai: 'cup', vong: f.vong, doiThu, nha: true, san: f.vong === 2 ? VD.SAN_CHUNG_KET : VD.SAN_CUP, ten: VD.TEN_CUP + ' — ' + VD.TEN_VONG_CUP[f.vong] };
      }
    }
    return null;
  };

  /* ---------- Sức mạnh AI của trận ---------- */
  VD.tinhSucManhAI = function (sn, tran) {
    let s;
    if (tran.loai === 'lamQuen') s = CB.S_TRAN_LAM_QUEN;
    else if (tran.loai === 'giaoHuu') s = (CB.S_THEO_HANG[tran.hang].tu + CB.S_THEO_HANG[tran.hang].den) / 2;
    else if (sn.tk.tran < CB.S_TRAN_DAU.length && sn.mua === 1) s = CB.S_TRAN_DAU[sn.tk.tran];
    else {
      const r = CB.S_THEO_HANG[sn.hang];
      const tien = tran.loai === 'giai' ? tran.vong / (SO_VONG - 1) : (VONG_CUP_SAU[tran.vong] - 1) / (SO_VONG - 1);
      s = r.tu + (r.den - r.tu) * tien;
      if (tran.loai === 'cup') s += CB.S_CUP_CONG;
      if (sn.hang === 3) s += CB.S_CONG_MOI_MUA_DINH * (sn.muaODinh || 0);
    }
    const dk = CB.DO_KHO[sn.doKho] || CB.DO_KHO.thuong;
    return kep(s * dk.nhan + dk.cong, 0, CB.S_TOI_DA);
  };

  /* ---------- Cấu hình trận cho lõi trận đấu ---------- */
  VD.cauHinhTran = function (sn, tran, caiDat) {
    const nguoi = VD.layDoi(sn, 'nguoi');
    const dt = VD.layDoi(sn, tran.doiThu);
    let mauKhach = dt.mau, phuKhach = dt.phu;
    // Trùng màu áo thì đội khách mặc áo phụ
    if (giongMau(mauKhach, nguoi.mau)) { mauKhach = dt.phu; phuKhach = dt.mau; }
    return {
      doi: [
        { ten: nguoi.ten, mau: nguoi.mau, phu: nguoi.phu, cauThu: nguoi.chinh, soDo: nguoi.soDo, s: CB.AI_DONG_DOI },
        { ten: dt.ten, mau: mauKhach, phu: phuKhach, cauThu: dt.chinh, soDo: dt.soDo, s: VD.tinhSucManhAI(sn, tran) }
      ],
      nguoi: true, doKho: sn.doKho, yTe: sn.coSo.yTe,
      phutMoiHiep: (caiDat && caiDat.phutMoiHiep) || CB.PHUT_MOI_HIEP_MAC_DINH,
      tuDoiNguoi: caiDat ? caiDat.tuDoiNguoi !== false : true,
      san: tran.san, mua: tran.loai !== 'lamQuen' && sn.hang >= 1 && ((sn.mua * 7 + (tran.vong || 0) * 13) % 6 === 0)
    };
  };
  function giongMau(a, b) {
    const h = (s) => [1, 3, 5].map((i) => parseInt(s.substr(i, 2), 16));
    const [r1, g1, b1] = h(a), [r2, g2, b2] = h(b);
    return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2) < 150;
  }

  /* ---------- Thử thách trận (3 mục tiêu phụ mỗi trận tự đá, có thưởng) ---------- */
  const THU_THACH = {
    thang: { ten: 'Thắng trận', kt: (k) => k.a > k.b || (!!k.pen && k.pen[0] > k.pen[1]) },
    cach2: { ten: 'Thắng cách biệt từ 2 bàn', kt: (k) => k.a - k.b >= 2 },
    ghi2: { ten: 'Ghi ít nhất 2 bàn', kt: (k) => k.a >= 2 },
    sach: { ten: 'Giữ sạch lưới', kt: (k) => k.b === 0 },
    kienTao: { ten: 'Ghi một bàn có kiến tạo', kt: (k) => k.ghiBan.some((g) => g.doi === 0 && g.kienTao) },
    xa: { ten: 'Ghi bàn từ ngoài vòng cấm', kt: (k) => k.ghiBan.some((g) => g.doi === 0 && !g.phanLuoi && g.kc > CB.VONG_CAM_DAI + 0.5) },
    motCham: { ten: 'Ghi bàn bằng cú sút một chạm', kt: (k) => k.ghiBan.some((g) => g.doi === 0 && g.motCham) },
    kiemSoat: { ten: 'Kiểm soát bóng trên 55%', kt: (k) => k.kiemSoat > 0.55 },
    trung5: { ten: 'Có 5 cú sút trúng đích', kt: (k) => k.trungDich >= 5 },
    lac3: { ten: 'Lắc người qua đối thủ 3 lần', kt: (k) => k.lac >= 3 },
    khongLoi: { ten: 'Không phạm lỗi nào', kt: (k) => k.phamLoi === 0 },
    som: { ten: 'Ghi bàn trước phút 30', kt: (k) => k.ghiBan.some((g) => g.doi === 0 && g.phut <= 30) }
  };
  VD.THU_THACH = THU_THACH;
  VD.thuThachTran = function (sn, tran) {
    if (tran.loai === 'giaoHuu') return [];
    if (tran.loai === 'lamQuen') return ['thang', 'kienTao', 'lac3'];
    const rng = VD.taoRng((sn.hatGiong * 7 + sn.mua * 131 + (sn.buoc || 0) * 17) >>> 0);
    const chinh = VD.chon(rng, sn.hang >= 2 ? ['thang', 'cach2', 'sach'] : ['thang', 'ghi2', 'thang']);
    const phu = Object.keys(THU_THACH).filter((k) => !['thang', 'cach2', 'ghi2', 'sach'].includes(k) || k === 'sach' && chinh !== 'sach');
    const kq = [chinh];
    while (kq.length < 3) { const k = VD.chon(rng, phu); if (!kq.includes(k)) kq.push(k); }
    return kq;
  };
  VD.thuongThuThach = (sn, tran) => (tran.loai === 'lamQuen' ? 50 : CB.THUONG_THU_THACH[sn.hang]);

  /* ---------- Ghi nhận kết quả ---------- */
  function capNhatBxh(sn, nha, khach, a, b) {
    const x = sn.bxh[nha], y = sn.bxh[khach];
    if (!x || !y) return;
    x.tran++; y.tran++; x.bt += a; x.bb += b; y.bt += b; y.bb += a;
    if (a > b) { x.thang++; y.thua++; x.diem += 3; }
    else if (a < b) { y.thang++; x.thua++; y.diem += 3; }
    else { x.hoa++; y.hoa++; x.diem++; y.diem++; }
  }

  function moPhongCap(sn, idA, idB, rng) {
    const A = VD.layDoi(sn, idA), B = VD.layDoi(sn, idB);
    return VD.moPhongNhanh(A.diem + 1, B.diem, rng);
  }

  function moPhongVongCup(sn, kqNguoi) {
    const c = sn.cup; if (c.voDich) return;
    const rng = rngSN(sn);
    const moi = [];
    for (let i = 0; i < c.conLai.length; i += 2) {
      const x = c.conLai[i], y = c.conLai[i + 1];
      let a, b, pen = null;
      if (kqNguoi && (x === 'nguoi' || y === 'nguoi')) {
        if (x === 'nguoi') { a = kqNguoi.a; b = kqNguoi.b; } else { a = kqNguoi.b; b = kqNguoi.a; }
        if (kqNguoi.pen) pen = x === 'nguoi' ? kqNguoi.pen : [kqNguoi.pen[1], kqNguoi.pen[0]];
      } else {
        const r = moPhongCap(sn, x, y, rng); a = r.a; b = r.b;
      }
      if (a === b && !pen) {
        // luân lưu
        let p1 = 0, p2 = 0;
        for (let k = 0; k < 5; k++) { if (rng() < 0.75) p1++; if (rng() < 0.75) p2++; }
        while (p1 === p2) { if (rng() < 0.75) p1++; if (rng() < 0.75) p2++; }
        pen = [p1, p2];
      }
      const thang = a > b || (a === b && pen[0] > pen[1]) ? x : y;
      c.ketQua.push({ vong: c.vong, x, y, a, b, pen });
      moi.push(thang);
      if ((x === 'nguoi' || y === 'nguoi') && thang !== 'nguoi') c.biLoai = true;
    }
    c.conLai = moi;
    c.vong++;
    if (moi.length === 1) {
      c.voDich = moi[0];
      if (c.voDich === 'nguoi') {
        sn.tk.cup++;
        const th = CB.THUONG_VO_DICH_CUP[sn.hang];
        sn.tien += th;
        tin(sn, '🏆 Vô địch ' + VD.TEN_CUP + '! Thưởng ' + th + ' xu');
      }
    }
  }

  function tin(sn, s) { sn.tinTuc.unshift(s); if (sn.tinTuc.length > 12) sn.tinTuc.pop(); }

  VD.tienThuongTran = function (sn, a, b, moPhong) {
    const h = sn.hang;
    let tien = CB.THUONG_THANG[h] * (a > b ? 1 : a === b ? CB.HE_SO_HOA : CB.HE_SO_THUA) + a * CB.THUONG_MOI_BAN[h];
    tien *= 1 + sn.coSo.khanDai * CB.KHAN_DAI_THUONG;
    if (moPhong) tien *= CB.HE_SO_MO_PHONG;
    return Math.round(tien);
  };

  /* kq = { a: bàn người chơi, b: bàn đối thủ, ghiBan: [{doi, id, kc, phanLuoi}], moPhong: bool, pen: [x,y] (cúp) } */
  VD.ghiKetQua = function (sn, tran, kq) {
    const a = kq.a, b = kq.b;
    const tk = sn.tk;
    const tom = { a, b, tien: 0, diemTap: 0, tinMoi: [] };
    // Thử thách trận (chỉ khi tự đá)
    if (kq.dauHieu && !kq.moPhong) {
      const ds = VD.thuThachTran(sn, tran);
      const moi = VD.thuongThuThach(sn, tran);
      tom.thuThach = ds.map((id) => ({ id, ten: THU_THACH[id].ten, dat: !!THU_THACH[id].kt(Object.assign({ a, b, ghiBan: kq.ghiBan || [], pen: kq.pen }, kq.dauHieu)) }));
      const soDat = tom.thuThach.filter((x) => x.dat).length;
      tom.tienThuThach = Math.round(soDat * moi * (soDat === 3 ? 1 + CB.THUONG_DU_3_THU_THACH : 1));
      sn.tien += tom.tienThuThach;
      sn.tk.thuThach = (sn.tk.thuThach || 0) + soDat;
    }
    if (tran.loai === 'lamQuen') {
      sn.lamQuen = false;
      tom.tien = 100; sn.tien += 100; tom.diemTap = 3; sn.diemTap += 3;
      if (!kq.moPhong) tk.daTay++;
      return tom;
    }
    if (tran.loai === 'giaoHuu') { if (!kq.moPhong) tk.daTay++; return tom; }
    tk.tran++;
    if (!kq.moPhong) tk.daTay++;
    tk.banThang += a; tk.banThua += b;
    if (a > b) { tk.thang++; if (sn.doKho === 'kho' && !kq.moPhong) tk.thangKho++; if (a - b >= 3) tk.thangDam++; }
    else if (a === b) tk.hoa++; else tk.thua++;
    if (b === 0) tk.sachLuoi++;
    if (a >= b) { tk.batBai++; tk.batBaiDaiNhat = Math.max(tk.batBaiDaiNhat, tk.batBai); } else tk.batBai = 0;
    const demBan = {};
    for (const g of kq.ghiBan || []) {
      if (g.doi !== 0 || g.phanLuoi) continue;
      demBan[g.id] = (demBan[g.id] || 0) + 1;
      if (g.kc > CB.VONG_CAM_DAI + 0.5) tk.banXa++;
    }
    for (const id in demBan) if (demBan[id] >= 3) tk.hattrick++;
    // Thống kê mùa của từng cầu thủ đội nhà: số trận, bàn, kiến tạo, điểm trung bình
    const diemCT = {};
    for (const x of kq.cauThu || []) diemCT[x.id] = x.diem;
    for (const id of sn.doiNguoi.doiHinh) {
      const c = sn.doiNguoi.cauThu.find((x) => x.id === id);
      if (!c) continue;
      if (!c.tkMua || c.tkMua.mua !== sn.mua) c.tkMua = { mua: sn.mua, tran: 0, ban: 0, kt: 0, diem: 0 };
      c.tkMua.tran++;
      c.tkMua.diem += diemCT[id] != null ? diemCT[id] : 6.2 + (a - b) * 0.15;
    }
    for (const g of kq.ghiBan || []) {
      if (g.doi !== 0 || g.phanLuoi) continue;
      const c = sn.doiNguoi.cauThu.find((x) => x.id === g.id);
      if (c && c.tkMua && c.tkMua.mua === sn.mua) c.tkMua.ban++;
      const k = g.kienTaoId && sn.doiNguoi.cauThu.find((x) => x.id === g.kienTaoId);
      if (k && k.tkMua && k.tkMua.mua === sn.mua) k.tkMua.kt++;
    }
    // Thưởng
    tom.tien = VD.tienThuongTran(sn, a, b, kq.moPhong);
    tom.diemTap = CB.DIEM_TAP_MOI_TRAN + (a > b ? CB.DIEM_TAP_THANG : 0);
    sn.tien += tom.tien; sn.diemTap += tom.diemTap;

    if (tran.loai === 'giai') {
      const cap = sn.vongGiai[tran.vong];
      const rng = rngSN(sn);
      for (const [x, y] of cap) {
        if (x === 'nguoi') capNhatBxh(sn, x, y, a, b);
        else if (y === 'nguoi') capNhatBxh(sn, x, y, b, a);
        else { const r = moPhongCap(sn, x, y, rng); capNhatBxh(sn, x, y, r.a, r.b); }
      }
    } else if (tran.loai === 'cup') {
      moPhongVongCup(sn, { a, b, pen: kq.pen });
      tom.cup = { thang: !sn.cup.biLoai, voDich: sn.cup.voDich === 'nguoi' };
    }
    sn.buoc++;
    // Làm mới chợ cầu thủ sau mỗi 4 vòng
    if (tran.loai === 'giai' && (tran.vong + 1) % 4 === 0) { sn.cho = taoCho(sn, rngSN(sn)); tin(sn, '🔄 Chợ cầu thủ có người mới'); }
    capNhatChiSoMax(sn);
    if (!VD.tranTiepTheo(sn)) sn.ketThucMua = true;
    return tom;
  };

  /* ---------- Bảng xếp hạng ---------- */
  VD.bangXepHang = function (sn) {
    return Object.keys(sn.bxh).map((id) => Object.assign({ id, ten: VD.layDoi(sn, id).ten }, sn.bxh[id]))
      .sort((x, y) => y.diem - x.diem || (y.bt - y.bb) - (x.bt - x.bb) || y.bt - x.bt || x.ten.localeCompare(y.ten));
  };

  /* ---------- Kết thúc mùa ---------- */
  VD.ketThucMua = function (sn) {
    // Hoàn tất các vòng cúp còn lại (nếu có)
    while (!sn.cup.voDich) moPhongVongCup(sn, null);
    const rng = rngSN(sn);
    const bang = VD.bangXepHang(sn);
    const viTri = bang.findIndex((r) => r.id === 'nguoi') + 1;
    const hangCu = sn.hang;
    const tom = { mua: sn.mua, hang: hangCu, viTri, bang, cupVoDich: sn.cup.voDich, nguoiVoDichCup: sn.cup.voDich === 'nguoi' };
    // Thưởng cuối mùa theo thứ hạng
    const thuong = Math.round(CB.THUONG_CUOI_MUA[hangCu] * Math.max(0.3, 1.2 - (viTri - 1) * 0.12));
    sn.tien += thuong; tom.thuong = thuong;
    if (viTri === 1 && hangCu === 3) { sn.tk.vdqg++; }
    // Lên / xuống hạng cho mọi hạng
    const bangTheoHang = [];
    for (let h = 0; h < 4; h++) {
      if (h === hangCu) bangTheoHang[h] = bang.map((r) => r.id);
      else {
        // các hạng khác: xếp hạng theo sức mạnh + ngẫu nhiên (mô phỏng gọn)
        bangTheoHang[h] = VD.cacDoiTrongHang(sn, h).filter((x) => x !== 'nguoi')
          .map((id) => ({ id, d: VD.layDoi(sn, id).diem + rng() * 10 })).sort((a, b) => b.d - a.d).map((x) => x.id);
      }
    }
    const hangMoi = {};
    for (let h = 0; h < 4; h++) {
      const ds = bangTheoHang[h];
      ds.forEach((id, i) => {
        let nh = h;
        if (h < 3 && i < 2) nh = h + 1;
        if (h > 0 && i >= ds.length - 2) nh = h - 1;
        hangMoi[id] = nh;
      });
    }
    for (const d of sn.doiAI) d.hang = hangMoi[d.id];
    sn.hang = hangMoi.nguoi;
    tom.lenHang = sn.hang > hangCu; tom.xuongHang = sn.hang < hangCu;
    sn.tk.hangCao = Math.max(sn.tk.hangCao, sn.hang);
    if (sn.hang === 3 && hangCu === 3) sn.muaODinh = (sn.muaODinh || 0) + 1;
    // Các đội AI: cân lại sức mạnh theo hạng mới + phát triển nhẹ
    for (const d of sn.doiAI) {
      const [lo, hi] = CB.CHI_SO_DOI_THEO_HANG[d.hang];
      const hien = VD.diemDoi(VD.chonDoiHinhTuDong(d.cauThu, d.soDo));
      const muc = kep(hien + VD.ngauNhienNguyen(rng, -1, 2), lo, hi + (d.hang === 3 ? (sn.muaODinh || 0) * 2 : 0));
      const lech = muc - hien;
      for (const c of d.cauThu) { c.tuoi++; for (const k of VD.CAC_CHI_SO) c.cs[k] = kep(c.cs[k] + lech, 10, 99); }
    }
    for (const c of sn.doiNguoi.cauThu) c.tuoi++;
    sn.lichSu.push({ mua: sn.mua, hang: hangCu, viTri, cup: tom.nguoiVoDichCup });
    tin(sn, tom.lenHang ? '⬆️ Lên ' + VD.GIAI[sn.hang].ten + '!' : tom.xuongHang ? '⬇️ Xuống ' + VD.GIAI[sn.hang].ten : 'Mùa ' + sn.mua + ' kết thúc: hạng ' + viTri);
    sn.mua++;
    sn.cho = taoCho(sn, rngSN(sn));
    batDauMua(sn);
    return tom;
  };

  /* ---------- Chợ cầu thủ ---------- */
  function taoCho(sn, rng) {
    const [lo, hi] = CB.CHI_SO_DOI_THEO_HANG[sn.hang];
    const vts = ['TM', 'HV', 'HV', 'TV', 'TV', 'TV', 'TD', 'TD', 'HV', 'TD'];
    const ds = [];
    for (let i = 0; i < CB.SO_CAU_THU_CHO; i++) {
      const muc = VD.ngauNhienNguyen(rng, lo - 4, hi + 3) + (i === 0 ? 4 : 0);
      const c = VD.taoCauThu(rng, vts[i % vts.length], muc);
      c.tuoi = VD.ngauNhienNguyen(rng, 18, 30);
      ds.push(c);
    }
    return ds;
  }

  VD.muaCauThu = function (sn, id) {
    const c = sn.cho.find((x) => x.id === id);
    if (!c) return 'Không tìm thấy cầu thủ';
    if (sn.doiNguoi.cauThu.length >= CB.SO_CAU_THU_TOI_DA) return 'Đội đã đủ ' + CB.SO_CAU_THU_TOI_DA + ' người, hãy bán bớt';
    const gia = VD.giaCauThu(c);
    if (sn.tien < gia) return 'Không đủ tiền';
    sn.tien -= gia;
    sn.cho = sn.cho.filter((x) => x !== c);
    const dung = new Set(sn.doiNguoi.cauThu.map((x) => x.so));
    let so = 2; while (dung.has(so)) so++;
    c.so = so;
    sn.doiNguoi.cauThu.push(c);
    sn.tk.muaCauThu++;
    capNhatChiSoMax(sn);
    return null;
  };

  VD.banCauThu = function (sn, id) {
    const dn = sn.doiNguoi;
    if (dn.cauThu.length <= 7) return 'Đội cần ít nhất 7 người';
    const c = dn.cauThu.find((x) => x.id === id);
    if (!c) return 'Không tìm thấy cầu thủ';
    if (c.vt === 'TM' && dn.cauThu.filter((x) => x.vt === 'TM').length <= 1) return 'Phải giữ ít nhất 1 thủ môn';
    sn.tien += Math.round(VD.giaCauThu(c) * CB.HE_SO_BAN);
    dn.cauThu = dn.cauThu.filter((x) => x !== c);
    if (dn.doiHinh.includes(id)) dn.doiHinh = VD.chonDoiHinhTuDong(dn.cauThu, dn.soDo).map((x) => x.id);
    return null;
  };

  // Đổi chỗ 2 cầu thủ (đá chính ↔ dự bị hoặc đổi ô trong đội hình)
  VD.doiCho = function (sn, id1, id2) {
    const dh = sn.doiNguoi.doiHinh;
    const i1 = dh.indexOf(id1), i2 = dh.indexOf(id2);
    if (i1 >= 0 && i2 >= 0) { dh[i1] = id2; dh[i2] = id1; }
    else if (i1 >= 0) dh[i1] = id2;
    else if (i2 >= 0) dh[i2] = id1;
  };

  VD.doiSoDo = function (sn, soDo) {
    const sd = VD.SO_DO[soDo];
    if (!sd) return;
    if (sd.hangMo && sn.hang < sd.hangMo) return 'Mở khoá ở ' + VD.GIAI[sd.hangMo].ten;
    sn.doiNguoi.soDo = soDo;
    return null;
  };

  /* ---------- Luyện tập ---------- */
  VD.giaLuyenTap = function (sn) {
    return Math.round(CB.LUYEN_TAP_TIEN[sn.hang] * (1 - sn.coSo.sanTap * CB.SAN_TAP_TIET_KIEM));
  };
  VD.luyenTap = function (sn, id, chiSo) {
    const c = sn.doiNguoi.cauThu.find((x) => x.id === id);
    if (!c) return { loi: 'Không tìm thấy cầu thủ' };
    const gia = VD.giaLuyenTap(sn);
    if (sn.diemTap < CB.LUYEN_TAP_DIEM) return { loi: 'Cần ' + CB.LUYEN_TAP_DIEM + ' điểm tập (đá thêm trận để nhận)' };
    if (sn.tien < gia) return { loi: 'Không đủ tiền' };
    if (VD.chiSoTong(c) >= c.tiemNang) return { loi: c.ten + ' đã đạt tiềm năng tối đa' };
    if (c.cs[chiSo] >= 99) return { loi: 'Chỉ số đã tối đa' };
    const rng = rngSN(sn);
    let tang = VD.ngauNhienNguyen(rng, CB.LUYEN_TAP_TANG[0], CB.LUYEN_TAP_TANG[1]) + (sn.coSo.sanTap >= 3 ? 1 : 0);
    const cu = c.cs[chiSo];
    c.cs[chiSo] = Math.min(99, cu + tang);
    // không vượt tiềm năng
    while (VD.chiSoTong(c) > c.tiemNang && c.cs[chiSo] > cu) c.cs[chiSo]--;
    tang = c.cs[chiSo] - cu;
    sn.tien -= gia; sn.diemTap -= CB.LUYEN_TAP_DIEM;
    sn.tk.luyenTap++;
    capNhatChiSoMax(sn);
    return { tang };
  };

  /* ---------- Cơ sở vật chất ---------- */
  VD.giaNangCap = (sn, k) => (sn.coSo[k] >= 5 ? null : CB.CO_SO_GIA[sn.coSo[k]]);
  VD.nangCapCoSo = function (sn, k) {
    const gia = VD.giaNangCap(sn, k);
    if (gia == null) return 'Đã tối đa';
    if (sn.tien < gia) return 'Không đủ tiền';
    sn.tien -= gia; sn.coSo[k]++;
    sn.tk.coSoMax = Math.max(sn.tk.coSoMax, sn.coSo[k]);
    return null;
  };

  function capNhatChiSoMax(sn) {
    for (const c of sn.doiNguoi.cauThu) sn.tk.chiSoMax = Math.max(sn.tk.chiSoMax, VD.chiSoTong(c));
  }

  /* ---------- Nhiệm vụ ---------- */
  VD.trangThaiNhiemVu = function (sn) {
    return VD.NHIEM_VU.map((nv) => {
      const co = sn.tk[nv.loai] || 0;
      return Object.assign({}, nv, { co: Math.min(co, nv.can), xong: co >= nv.can, daNhan: !!sn.daNhan[nv.id] });
    });
  };
  VD.nhanThuongNhiemVu = function (sn, id) {
    const nv = VD.trangThaiNhiemVu(sn).find((x) => x.id === id);
    if (!nv || !nv.xong || nv.daNhan) return 0;
    sn.daNhan[id] = true; sn.tien += nv.thuong;
    return nv.thuong;
  };
  VD.soNhiemVuChoNhan = (sn) => VD.trangThaiNhiemVu(sn).filter((n) => n.xong && !n.daNhan).length;

  /* ---------- Phục hồi bộ đếm id khi tải game ---------- */
  VD.phucHoiSuNghiep = function (sn) {
    let max = 0;
    const quet = (ds) => ds.forEach((c) => { const n = parseInt(String(c.id).slice(1), 10); if (n > max) max = n; });
    quet(sn.doiNguoi.cauThu); quet(sn.cho);
    sn.doiAI.forEach((d) => quet(d.cauThu));
    VD.datDemId(max + 1);
    return sn;
  };
})(globalThis.VD = globalThis.VD || {});
