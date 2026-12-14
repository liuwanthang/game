/* =====================================================================
 * LÕI TRẬN ĐẤU: vật lý bóng, di chuyển cầu thủ, AI, luật (ném biên,
 * phạt góc, phạt đền, bàn thắng, hết giờ).
 * Không vẽ gì, không đụng DOM — chạy được trong node để kiểm thử.
 *
 * Hệ toạ độ (mét): x dọc sân 0..SAN_DAI (khung thành đội 0 ở x = 0),
 * y ngang sân 0..SAN_RONG (y = 0 là đường biên gần camera), z là độ cao.
 * Đội 0 (đội nhà / người chơi) luôn tấn công sang phải (+x).
 * ===================================================================== */
(function (VD) {
  'use strict';
  const CB = VD.CAN_BANG;
  const kep = VD.kep;
  const lerp = (a, b, t) => a + (b - a) * t;
  const khoangCach = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

  /* ---------- Thông số AI theo sức mạnh s ---------- */
  VD.thongSoAI = function (s) {
    s = kep(s, 0, CB.S_TOI_DA);
    const o = {};
    for (const k in CB.AI_YEU) o[k] = lerp(CB.AI_YEU[k], CB.AI_MANH[k], s);
    o.phanXa = Math.max(0.08, o.phanXa);
    o.tmPhanXa = Math.max(0.07, o.tmPhanXa);
    o.saiSoChuyen = Math.max(0, o.saiSoChuyen);
    o.saiSoSut = Math.max(0, o.saiSoSut);
    o.soNguoiPressing = s >= 0.5 ? 2 : 1;
    o.s = s;
    return o;
  };

  /* ---------- Tạo trận ----------
   * cfg = {
   *   doi: [ {ten, mau, phu, cauThu:[7 cầu thủ theo thứ tự ô sơ đồ], soDo, s}, {...} ],
   *   nguoi: true nếu đội 0 do người điều khiển, phutMoiHiep, yTe (cấp phòng y tế đội 0),
   *   doKho: 'de'|'thuong'|'kho', tuDoiNguoi: true, hatGiong
   * } */
  VD.taoTran = function (cfg) {
    const t = {
      L: CB.SAN_DAI, W: CB.SAN_RONG, G: CB.KHUNG_THANH_RONG, H: CB.KHUNG_THANH_CAO,
      rng: VD.taoRng(cfg.hatGiong || (Date.now() & 0xffffff)),
      nguoi: cfg.nguoi !== false,
      doKho: cfg.doKho || 'thuong',
      tuDoiNguoi: cfg.tuDoiNguoi !== false,
      doi: [], cauThu: [],
      bong: { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, chu: null, xoay: 0 },
      trangThai: 'giaoBong', hen: 1.2,
      dongHo: 0, hiep: 1,
      thoiGianHiep: (cfg.phutMoiHiep || CB.PHUT_MOI_HIEP_MAC_DINH) * 60,
      chamCuoi: -1, chamCuoiNguoi: null,
      nguoiNhan: null,
      datBongMien: false,
      ghiBan: [],
      thongKe: { sut: [0, 0], trungDich: [0, 0], kiemSoat: [0, 0], phamLoi: [0, 0], lac: [0, 0], xg: [0, 0] },
      theTran: 0,
      suKien: [],
      dieuKhien: null,
      nhapTruoc: { a: false, b: false, c: false, d: false, doi: false },
      sacLoai: null, nham: null, diemNhan: null,
      cc: [{ muc: null }, { muc: null }],   // kết quả chạy chỗ của từng đội
      km: [{ muc: null }, { muc: null }],   // phân công kèm người của từng đội
      sac: -1,
      phatDen: null,
      dangSut: null,
      goiPressing: false,
      hoiTheLuc: 1 + (cfg.yTe || 0) * CB.Y_TE_HOI_THE_LUC,
      thoiGian: 0,
      tamDung: 0,
      duDoan: [],
      cho: [0, 0]   // thời gian chờ tự chuyển người
    };
    for (let i = 0; i < 2; i++) {
      const c = cfg.doi[i];
      const d = {
        i, ten: c.ten, mau: c.mau, phu: c.phu, huong: i === 0 ? 1 : -1,
        soDo: VD.SO_DO[c.soDo] || VD.SO_DO['2-3-1'],
        ai: VD.thongSoAI(c.s != null ? c.s : 0.5),
        laNguoi: i === 0 && t.nguoi,
        banThang: 0, cauThu: []
      };
      // Thủ môn đội người chơi dùng phản xạ cố định
      d.aiTM = d.laNguoi ? VD.thongSoAI(CB.AI_DONG_DOI + 0.15) : d.ai;
      if (d.laNguoi) { d.aiTM = Object.assign({}, d.aiTM, { tmPhanXa: CB.TM_PHAN_XA_NGUOI }); }
      c.cauThu.slice(0, 7).forEach((ref, slot) => {
        const nhanToc = d.laNguoi ? (t.doKho === 'de' ? 1.06 : 1) : d.ai.tocDoNhan;
        const p = {
          ref, ten: ref.ten, so: ref.so, vt: slot === 0 ? 'TM' : d.soDo.vt[slot], cs: ref.cs,
          doi: i, slot, x: 0, y: 0, vx: 0, vy: 0, fx: d.huong, fy: 0,
          mx: 0, my: 0, tocDoMong: 1, chayNhanh: false,
          tocDoMax: (CB.TOC_DO_CO_BAN + ref.cs.toc / 100 * CB.TOC_DO_THEO_CHI_SO) * nhanToc,
          theLuc: 100, nga: 0, truot: null, khoa: 0, mien: 0, aiHen: 0, aiHuong: null, aiNhanh: false,
          chay: 0, sutAnim: 0, bay: 0, bayHuong: 0, phanUng: 0, camTay: false, giuBong: 0,
          banTrongTran: 0,
          // thống kê từng người trong trận (để chấm điểm)
          tk: { chuyen: 0, chuyenTrung: 0, sut: 0, trung: 0, ban: 0, kienTao: 0, tac: 0, cuu: 0, lac: 0 }
        };
        d.cauThu.push(p); t.cauThu.push(p);
      });
      t.doi.push(d);
    }
    batDauGiaoBong(t, 0);
    return t;
  };

  /* ---------- Tiện ích hình học ---------- */
  function khungNha(t, doi) { return t.doi[doi].huong > 0 ? 0 : t.L; }
  function khungDich(t, doi) { return t.doi[doi].huong > 0 ? t.L : 0; }
  VD.trongVongCam = function (t, x, y, doiPhongThu) {
    const gx = khungNha(t, doiPhongThu);
    return Math.abs(x - gx) < CB.VONG_CAM_DAI && Math.abs(y - t.W / 2) < CB.VONG_CAM_RONG / 2;
  };
  function randn(rng) { return (rng() + rng() + rng() - 1.5) * 1.15; }
  function suKien(t, loai, du) { t.suKien.push(Object.assign({ loai }, du || {})); if (t.suKien.length > 40) t.suKien.shift(); }

  /* ---------- Vị trí theo sơ đồ ---------- */
  function viTriSoDo(t, p, coBong) {
    const d = t.doi[p.doi];
    const [fx, fy] = d.soDo.o[p.slot];
    const b = t.bong;
    const tienDo = d.huong > 0 ? b.x / t.L : 1 - b.x / t.L;   // bóng đang ở đâu so với hướng tấn công của đội
    let f;
    if (coBong) f = fx + 0.1 + (tienDo - 0.45) * 0.42;
    else f = fx - 0.04 + (tienDo - 0.55) * 0.42;
    if (!coBong && p.vt === 'HV') f = Math.min(f, tienDo - 0.06);   // hậu vệ luôn đứng giữa bóng và khung thành
    f = kep(f, 0.07, 0.9);
    const x = d.huong > 0 ? f * t.L : (1 - f) * t.L;
    let y = t.W * (0.1 + fy * 0.8) + (b.y - t.W / 2) * 0.35;
    y = kep(y, 1.5, t.W - 1.5);
    return [x, y];
  }

  /* ---------- Giao bóng ---------- */
  function batDauGiaoBong(t, doiGiao) {
    const b = t.bong;
    b.x = t.L / 2; b.y = t.W / 2; b.z = 0; b.vx = b.vy = b.vz = 0; b.chu = null;
    for (const p of t.cauThu) {
      const d = t.doi[p.doi];
      const [fx, fy] = d.soDo.o[p.slot];
      const f = Math.min(fx, 0.44);
      p.x = d.huong > 0 ? f * t.L : (1 - f) * t.L;
      p.y = t.W * (0.1 + fy * 0.8);
      p.vx = p.vy = 0; p.fx = d.huong; p.fy = 0; p.nga = 0; p.truot = null; p.khoa = 0; p.bay = 0; p.camTay = false;
    }
    // Người giao bóng: cầu thủ dâng cao nhất của đội giao
    const doi = t.doi[doiGiao];
    let nguoi = null;
    for (const p of doi.cauThu) if (p.slot > 0 && (!nguoi || (p.x - nguoi.x) * doi.huong > 0)) nguoi = p;
    nguoi.x = t.L / 2 - doi.huong * 0.6; nguoi.y = t.W / 2;
    ganChu(t, nguoi);
    nguoi.mien = 2;
    t.datBongMien = true;
    t.trangThai = 'giaoBong'; t.hen = 1.1;
    t.nguoiNhan = null; t.sac = -1; t.sacLoai = null; t.nham = null; t.phatDen = null; t.dangSut = null;
    if (t.cc) { t.cc[0].muc = t.cc[1].muc = null; t.km[0].muc = t.km[1].muc = null; }
    for (const p of t.cauThu) { p.chayTiep = null; p.vaiChay = null; }
    if (doiGiao === 0 && doi.laNguoi) t.dieuKhien = nguoi;
    else if (t.doi[0].laNguoi) t.dieuKhien = gauNhatBong(t, 0, true);
  }

  function gauNhatBong(t, doi, boTM) {
    let tot = null, dt = 1e9;
    for (const p of t.doi[doi].cauThu) {
      if (boTM && p.slot === 0) continue;
      const d = khoangCach(p.x, p.y, t.bong.x, t.bong.y);
      if (d < dt) { dt = d; tot = p; }
    }
    return tot;
  }

  function ganChu(t, p) {
    const b = t.bong;
    b.chu = p; b.vz = 0; b.z = 0; b.cong = null;
    t.chamCuoi = p.doi; t.chamCuoiNguoi = p;
    p.mien = Math.max(p.mien, 0.3);
    p.giuBong = 0; p.dangBay = false; p.daBoi = false;
    // Đường chuyền thành công → ghi nhận; người nhận nhớ ai chuyền cho mình (để tính kiến tạo)
    const nc = t.nguoiChuyenCuoi;
    if (nc && nc !== p) {
      if (nc.doi === p.doi && t.thoiGian - t.lucChuyenCuoi < 5) { nc.tk.chuyenTrung++; p.kienTaoBoi = nc; p.lucKienTao = t.thoiGian; }
      t.nguoiChuyenCuoi = null;
    }
    t.nguoiNhan = null;
    t.dangSut = null;
    if (p.doi === 0 && t.doi[0].laNguoi) t.dieuKhien = p;
  }

  /* ---------- Đặt bóng: ném biên, phạt góc, phát bóng, đá phạt ---------- */
  function datBong(t, doiIdx, x, y, kieu) {
    if (t.luanLuu) { ketQuaCu(t, false); return; }   // luân lưu: bóng ra ngoài = sút hỏng
    const b = t.bong; const d = t.doi[doiIdx];
    x = kep(x, 0.3, t.L - 0.3); y = kep(y, 0, t.W);
    let nguoi;
    if (kieu === 'phatBong') nguoi = d.cauThu[0];
    else {
      let best = 1e9;
      for (const p of d.cauThu) {
        if (p.slot === 0) continue;
        const k = khoangCach(p.x, p.y, x, y);
        if (k < best) { best = k; nguoi = p; }
      }
    }
    b.x = x; b.y = y; b.z = 0; b.vx = b.vy = b.vz = 0;
    // Hướng mặt: vào trong sân và về phía khung thành đối thủ
    let hx = d.huong, hy = 0;
    if (kieu === 'nemBien') { hy = y < t.W / 2 ? 1 : -1; hx = d.huong * 0.6; }
    if (kieu === 'phatGoc') { hy = y < t.W / 2 ? 1 : -1; hx = -d.huong * 0.3; }
    const n = Math.hypot(hx, hy); hx /= n; hy /= n;
    nguoi.x = x - hx * 0.55; nguoi.y = y - hy * 0.55; nguoi.fx = hx; nguoi.fy = hy;
    for (const p of t.cauThu) { p.vx = p.vy = 0; p.truot = null; p.nga = 0; p.bay = 0; }
    ganChu(t, nguoi);
    nguoi.mien = 4; nguoi.aiHen = 0.5 + t.rng() * 0.5;
    nguoi.camTay = kieu === 'phatBong';
    t.datBongMien = true;
    // Đẩy đối thủ ra xa
    const r = kieu === 'nemBien' ? 3.5 : 7;
    for (const p of t.cauThu) {
      if (p.doi === doiIdx) continue;
      const k = khoangCach(p.x, p.y, x, y);
      if (k < r) {
        const ux = k > 0.01 ? (p.x - x) / k : -d.huong, uy = k > 0.01 ? (p.y - y) / k : 0;
        p.x = x + ux * r; p.y = y + uy * r;
        p.x = kep(p.x, -1, t.L + 1); p.y = kep(p.y, -1, t.W + 1);
      }
    }
    t.trangThai = 'datBong'; t.hen = CB.THOI_GIAN_DAT_BONG;
    t.kieuDatBong = kieu; t.phatDen = null; t.dangSut = null; t.sacLoai = null; t.nham = null;
    t.sac = -1;
    suKien(t, kieu, { doi: doiIdx });
  }

  /* ---------- Phạt đền ---------- */
  function batDauPhatDen(t, doiSut, chiDinh) {
    const d = t.doi[doiSut]; const dt = t.doi[1 - doiSut];
    const gx = khungDich(t, doiSut);
    const bx = gx - d.huong * CB.CHAM_PHAT_DEN;
    let nguoiSut = chiDinh || null;
    if (!nguoiSut) for (const p of d.cauThu) if (p.slot > 0 && (!nguoiSut || p.cs.sut > nguoiSut.cs.sut)) nguoiSut = p;
    // Mọi người đứng ngoài vòng cấm
    for (const p of t.cauThu) {
      p.vx = p.vy = 0; p.truot = null; p.nga = 0; p.bay = 0;
      if (p.slot === 0) continue;
      const vx = gx - d.huong * (CB.VONG_CAM_DAI + 1.5 + t.rng() * 4);
      p.x = vx; p.y = t.W / 2 + (t.rng() - 0.5) * 18;
    }
    const tm = dt.cauThu[0];
    tm.x = gx + d.huong * 0.3; tm.y = t.W / 2; tm.fx = -d.huong; tm.fy = 0;
    const b = t.bong;
    b.x = bx; b.y = t.W / 2; b.z = 0; b.vx = b.vy = b.vz = 0;
    nguoiSut.x = bx - d.huong * 0.6; nguoiSut.y = t.W / 2; nguoiSut.fx = d.huong; nguoiSut.fy = 0;
    ganChu(t, nguoiSut);
    nguoiSut.mien = 99;
    t.phatDen = { doi: doiSut, nguoiSut, tm, doan: [-1, 0, 1][Math.floor(t.rng() * 3)], hen: 1.4 + t.rng() * 0.8 };
    t.trangThai = 'phatDen'; t.hen = 0.8; t.sac = -1; t.sacLoai = null; t.nham = null;
    if (t.doi[0].laNguoi) t.dieuKhien = doiSut === 0 ? nguoiSut : tm;
    suKien(t, 'phatDen', { doi: doiSut, luanLuu: !!t.luanLuu, ten: nguoiSut.ten });
  }

  /* ---------- Phạm lỗi ---------- */
  function phamLoi(t, keLoi, nanNhan) {
    t.thongKe.phamLoi[keLoi.doi]++;
    nanNhan.nga = 0.7;
    suKien(t, 'phamLoi', { doi: keLoi.doi, ten: keLoi.ten });
    if (VD.trongVongCam(t, nanNhan.x, nanNhan.y, keLoi.doi)) batDauPhatDen(t, nanNhan.doi);
    else datBong(t, nanNhan.doi, nanNhan.x, nanNhan.y, 'phat');
  }

  /* ---------- Dự đoán đường bóng (dùng chung cho AI và thủ môn) ---------- */
  function duDoanBong(t, buoc, soBuoc) {
    const b = t.bong;
    let x = b.x, y = b.y, z = b.z, vx = b.vx, vy = b.vy, vz = b.vz;
    const kq = [];
    if (b.chu) {
      for (let i = 0; i <= soBuoc; i++) kq.push([b.x + b.chu.vx * buoc * i, b.y + b.chu.vy * buoc * i, 0]);
      return kq;
    }
    const g = CB.TRONG_LUC;
    let cg = b.cong ? { ax: b.cong.ax, ay: b.cong.ay, t: b.cong.t } : null;
    for (let i = 0; i <= soBuoc; i++) {
      kq.push([x, y, z]);
      // tích phân thô theo bước lớn
      const n = 4, h = buoc / n;
      for (let j = 0; j < n; j++) {
        if (cg && cg.t > 0) { vx += cg.ax * h; vy += cg.ay * h; cg.t -= h; }
        vz -= g * h; x += vx * h; y += vy * h; z += vz * h;
        if (z <= 0) { z = 0; if (vz < -1.5) { vz = -vz * CB.DO_NAY; vx *= 0.85; vy *= 0.85; } else vz = 0; }
        const k = z < 0.05 ? CB.MA_SAT_LAN : CB.MA_SAT_KHONG_KHI;
        const f = Math.exp(-k * h); vx *= f; vy *= f;
      }
    }
    return kq;
  }

  // Thời điểm & điểm sớm nhất cầu thủ p chạm được bóng
  function diemChan(t, p) {
    const dd = t.duDoan; const buoc = 0.1;
    const sp = p.tocDoMax * 1.1;
    for (let i = 0; i < dd.length; i++) {
      const [x, y, z] = dd[i];
      const k = khoangCach(p.x, p.y, x, y) - CB.BAN_KINH_NHAN_BONG;
      if (k <= sp * buoc * i + 0.1 && z < 1.8) return { t: i * buoc, x, y };
    }
    const c = dd[dd.length - 1];
    return { t: 3 + khoangCach(p.x, p.y, c[0], c[1]) / sp, x: c[0], y: c[1] };
  }

  /* ---------- Chuyền bóng ---------- */
  // Chọn người nhận tốt nhất. huong (tuỳ chọn): hướng người chơi đang bấm
  function chonNguoiNhan(t, p, hx, hy, kieu) {
    const d = t.doi[p.doi];
    let tot = null, diemTot = -1e9;
    const coHuong = hx !== undefined && (hx !== 0 || hy !== 0);
    for (const r of d.cauThu) {
      if (r === p) continue;
      const k = khoangCach(p.x, p.y, r.x, r.y);
      if (k < 3 || k > (kieu === 'khe' ? 45 : 38)) continue;
      // Độ an toàn thật của đường chuyền (đối thủ có kịp cắt không, người nhận có kịp tới không)
      const dd = timDiemDon(t, p, r, kieu === 'khe' ? 'khe' : 'ngan', kep(k / 34, 0.25, 0.85), d.huong, 0, null);
      const anToan = kep(dd.an, -1.5, 1.5) * 14 + Math.min(dd.kip, 0.4) * 10 - (dd.kip < -0.25 ? 12 : 0) - (dd.an < -0.15 ? 12 : 0);
      const tien = (dd.tx - p.x) * d.huong;
      let diem = tien * (kieu === 'khe' ? 1.1 : 0.45) + anToan - k * 0.12;
      if (r.slot === 0) diem -= 25;   // hạn chế chuyền về thủ môn
      if (r.vaiChay && (r.vaiChay === 'chayTiep' || VAI_CHAY[r.vaiChay].tc)) diem += kieu === 'khe' ? 6 : 2;
      if (coHuong) {
        const dot = ((r.x - p.x) * hx + (r.y - p.y) * hy) / (k * Math.hypot(hx, hy));
        diem += dot * 40;
        if (dot < 0.35) diem -= 60;
      }
      if (diem > diemTot) { diemTot = diem; tot = r; }
    }
    return tot ? { r: tot, diem: diemTot } : null;
  }

  function daBong(t, p) {
    // gọi khi cầu thủ p đá bóng đi: tháo bóng khỏi chân
    const b = t.bong;
    b.chu = null; b.cong = null;
    b.x = p.x + p.fx * 0.6; b.y = p.y + p.fy * 0.6;
    p.khoa = 0.32; p.sutAnim = 0.3; p.camTay = false; p.giuBong = 0;
    t.chamCuoi = p.doi; t.chamCuoiNguoi = p;
    t.datBongMien = false;
    for (const q of t.cauThu) if (q.mien > 0.5) q.mien = 0;
  }

  /* ---------- ĐÁNH GIÁ ĐƯỜNG CHUYỀN ----------
   * Mô phỏng nhanh đường bóng từ người chuyền tới điểm (tx, ty):
   *   T  = số giây bóng tới nơi
   *   an = đối thủ nhanh nhất tới đường bóng chậm hơn bóng bao nhiêu giây (dương = an toàn)
   * Bóng sệt có thể bị cắt dọc đường; bóng bổng chỉ tranh chấp ở điểm rơi. */
  function anToanChuyen(t, p, tx, ty, bong, vEnd) {
    const K = CB.MA_SAT_LAN, k = Math.max(1, khoangCach(p.x, p.y, tx, ty));
    const ux = (tx - p.x) / k, uy = (ty - p.y) / k;
    const dich = t.doi[1 - p.doi].cauThu;
    let an = 3, T;
    if (bong) {
      T = 0.5 + k * 0.026 + 0.06;
      for (const q of dich) {
        const tq = Math.max(0, khoangCach(q.x, q.y, tx, ty) - 1) / (q.tocDoMax * 1.05) + 0.3;
        an = Math.min(an, tq - T);
      }
    } else {
      const v0 = vEnd + K * k;
      T = Math.log(v0 / vEnd) / K;
      for (let i = 1; i <= 8; i++) {
        const sd = k * i / 8, ts = -Math.log(Math.max(0.02, 1 - K * sd / v0)) / K;
        const x = p.x + ux * sd, y = p.y + uy * sd;
        for (const q of dich) {
          const tam = q.slot === 0 && VD.trongVongCam(t, x, y, q.doi) ? 1.3 : CB.BAN_KINH_NHAN_BONG;
          const tq = Math.max(0, khoangCach(q.x, q.y, x, y) - tam) / (q.tocDoMax * 1.05) + (i <= 2 ? 0.08 : 0.25);
          an = Math.min(an, tq - ts);
        }
      }
    }
    return { T, an };
  }
  // Thời gian người nhận tới điểm (tx, ty)
  function tgToi(r, tx, ty) { return Math.max(0, khoangCach(r.x, r.y, tx, ty) - 0.9) / (r.tocDoMax * 1.1); }
  // Hướng chạy của người nhận: theo vai chạy chỗ (nếu đang chạy) hoặc theo vận tốc
  function huongChayCua(t, r, macX, macY) {
    const m = t.cc && t.cc[r.doi].muc ? t.cc[r.doi].muc.get(r) : null;
    if (m && VAI_CHAY[m.vai].tc) { const k = khoangCach(r.x, r.y, m.x, m.y); if (k > 1.5) return [(m.x - r.x) / k, (m.y - r.y) / k]; }
    if (r.chayTiep) { const k = khoangCach(r.x, r.y, r.chayTiep.x, r.chayTiep.y); if (k > 1.5) return [(r.chayTiep.x - r.x) / k, (r.chayTiep.y - r.y) / k]; }
    const v = Math.hypot(r.vx, r.vy);
    if (v > 1.5) return [r.vx / v, r.vy / v];
    return [macX, macY];
  }
  /* Chọn điểm đón tốt nhất cho một đường chuyền tới r: thử nhiều điểm dọc đường chạy của r,
   * cân bằng giữa an toàn (đối thủ không kịp cắt), người nhận kịp tới, và tiến lên phía trước.
   * xaMong: khoảng dẫn trước người chơi muốn (theo thanh lực), null = AI tự chọn. */
  function timDiemDon(t, p, r, kieu, luc, kx, ky, xaMong) {
    const d = t.doi[p.doi];
    const vEnd = kieu === 'khe' ? 2.5 + 3.5 * luc : 3.5 + 6.5 * luc;
    const [hx, hy] = huongChayCua(t, r, kx, ky);
    const ds = kieu === 'khe' ? [2, 3.5, 5, 6.5, 8, 10, 12, 14] : [0, 1.2, 2.5, 4];
    let tot = null;
    for (const xa of ds) {
      for (const bongThu of kieu === 'bong' ? [true] : kieu === 'khe' ? [false, true] : [false]) {
        let tx = r.x + hx * xa, ty = r.y + hy * xa;
        tx = kep(tx, 1, t.L - 1); ty = kep(ty, 1, t.W - 1);
        const at = anToanChuyen(t, p, tx, ty, bongThu, vEnd);
        // người nhận chạy tới trong lúc bóng lăn: thêm phần vận tốc hiện tại vào điểm đón
        const kip = at.T - tgToi(r, tx, ty);                 // dương = người nhận tới trước bóng
        let diem = kep(at.an, -1.5, 1.5) * 18 + Math.min(kip, 0.4) * 22 - (kip < -0.25 ? 30 : 0);
        diem += (tx - r.x) * d.huong * (kieu === 'khe' ? 0.7 : 0.25);   // dẫn bóng về phía trước thì tốt
        if (xaMong != null) diem -= Math.abs(xa - xaMong) * (kieu === 'khe' ? 0.9 : 2);
        if (bongThu && kieu === 'khe') diem -= 4;              // bổng khó khống chế hơn
        if (!tot || diem > tot.diem) tot = { tx, ty, bong: bongThu, diem, an: at.an, kip };
      }
    }
    return tot;
  }

  /* Chuyền bóng có tính trước điểm đón:
   *  kieu 'ngan' = chuyền sệt, 'khe' = chọc khe vào khoảng trống trước mặt người nhận, 'bong' = chuyền bổng/tạt
   *  o = { luc: 0..1 (thanh lực), hx, hy (hướng người chơi bấm), diem: {x,y} khi chuyền vào khoảng trống } */
  function chuyen(t, p, r, kieu, aiSaiSo, o) {
    o = o || {};
    const b = t.bong; const d = t.doi[p.doi];
    const K = CB.MA_SAT_LAN, KA = CB.MA_SAT_KHONG_KHI, g = CB.TRONG_LUC;
    let luc = o.luc;
    if (luc == null) luc = r ? kep(khoangCach(p.x, p.y, r.x, r.y) / 34, 0.25, 0.85) : 0.5;
    // hướng chọc khe: trộn hướng tấn công với hướng bấm
    let kx = d.huong, ky = 0;
    if (kieu === 'khe' && (o.hx || o.hy)) { kx = d.huong * 0.6 + o.hx * 0.4; ky = o.hy * 0.55; }
    const kn = Math.hypot(kx, ky) || 1; kx /= kn; ky /= kn;
    const vEnd = kieu === 'khe' ? 2.5 + 3.5 * luc : 3.5 + 6.5 * luc;   // tốc độ bóng khi tới chân
    let tx, ty, T, bong = kieu === 'bong';
    if (r && o.tat) {
      const [hx2, hy2] = huongChayCua(t, r, kx, ky);
      tx = kep(r.x + hx2 * 1.5, 1, t.L - 1); ty = kep(r.y + hy2 * 1.5, 1, t.W - 1); bong = true;
    } else if (r) {
      // Chọn điểm đón theo đường chạy của người nhận, tránh chỗ hậu vệ kịp cắt
      const xaMong = o.luc != null && kieu === 'khe' ? 3 + 9 * luc : (o.luc != null ? null : null);
      const dd = timDiemDon(t, p, r, kieu, luc, kx, ky, xaMong);
      tx = dd.tx; ty = dd.ty; bong = dd.bong || kieu === 'bong';
    } else { tx = kep(o.diem.x, 0.8, t.L - 0.8); ty = kep(o.diem.y, 0.8, t.W - 0.8); }
    // Sai số: người chơi chuyền chuẩn hơn AI; dồn lực quá tay thì lệch hơn
    const heSo = d.laNguoi ? 0.45 : 1;
    const kemCS = 1 - p.cs.chuyen / 100;
    const saiSo = randn(t.rng) * (CB.SAI_SO_CHUYEN * kemCS * heSo + (aiSaiSo || 0) + Math.max(0, luc - 0.92) * 0.1);
    const ang = Math.atan2(ty - p.y, tx - p.x) + saiSo;
    p.fx = Math.cos(ang); p.fy = Math.sin(ang);
    daBong(t, p);
    const k = Math.max(1, khoangCach(b.x, b.y, tx, ty));
    const saiLuc = 1 + randn(t.rng) * 0.06 * kemCS * heSo;
    if (bong && o.tat) {
      // Tạt bóng: bóng đi qua điểm đón ở độ cao ~1,5m để đánh đầu / vô lê
      T = 0.55 + k * 0.03;
      const vh = k * KA / (1 - Math.exp(-KA * T)) * saiLuc;
      b.vx = Math.cos(ang) * vh; b.vy = Math.sin(ang) * vh; b.vz = (1.5 - 0.3 + g * T * T / 2) / T;
    } else if (bong) {
      T = 0.5 + k * 0.026 + luc * 0.12;
      const dBay = k * 0.93;                         // rơi xuống ngay trước điểm đón rồi nảy nhẹ
      const vh = dBay * KA / (1 - Math.exp(-KA * T)) * saiLuc;
      b.vx = Math.cos(ang) * vh; b.vy = Math.sin(ang) * vh; b.vz = g * T / 2;
    } else {
      const v0 = kep((vEnd + K * k) * saiLuc, 6, 30);
      b.vx = Math.cos(ang) * v0; b.vy = Math.sin(ang) * v0; b.vz = 0;
    }
    // Chuyền vào khoảng trống: đồng đội gần điểm rơi nhất sẽ chạy tới
    if (!r) {
      let gan = null, kg = 1e9;
      for (const q of d.cauThu) { if (q === p || q.slot === 0) continue; const kk = khoangCach(q.x, q.y, tx, ty); if (kk < kg) { kg = kk; gan = q; } }
      r = gan;
    }
    t.nguoiNhan = r; t.diemNhan = { x: tx, y: ty }; t.lucChuyen = t.thoiGian; t.doiChuyen = p.doi;
    p.tk.chuyen++; t.nguoiChuyenCuoi = p; t.lucChuyenCuoi = t.thoiGian;
    // Người vừa chuyền chạy tiếp lên phía trước để có thể nhận lại (bật tường)
    if (p.slot > 0 && kieu !== 'bong' && (d.laNguoi || t.rng() < 0.3 + 0.6 * d.ai.s)) {
      const gx = khungDich(t, p.doi);
      const x = d.huong > 0 ? Math.min(p.x + 11, gx - 4) : Math.max(p.x - 11, gx + 4);
      p.chayTiep = { hen: 1.5, x, y: kep(lerp(p.y, t.W / 2, 0.35) + (p.y > ty ? 2 : -2), 1.5, t.W - 1.5) };
    }
    t.daThuCat = new Set();
    if (r) r.mien = 0;
    if (p.doi === 0 && d.laNguoi && r) t.dieuKhien = r;
    suKien(t, 'chuyen', { doi: p.doi, kieu: bong ? 'bong' : kieu, luc, ten: p.ten, nhan: r ? r.ten : '' });
  }

  /* Đang ở vùng tạt bóng (1/3 cuối, sát biên dọc)? Trả về đồng đội tốt nhất trong vòng cấm để tạt vào. */
  function timNguoiTat(t, c) {
    const d = t.doi[c.doi], gx = khungDich(t, c.doi);
    const f = d.huong > 0 ? c.x / t.L : 1 - c.x / t.L;
    if (f < 0.68 || Math.abs(c.y - t.W / 2) < t.W * 0.2) return null;
    let tot = null, bd = -1e9;
    for (const r of d.cauThu) {
      if (r === c || r.slot === 0) continue;
      const kg = khoangCach(r.x, r.y, gx, t.W / 2);
      if (kg > 15) continue;
      let trong = 5;
      for (const q of t.doi[1 - c.doi].cauThu) trong = Math.min(trong, khoangCach(q.x, q.y, r.x, r.y));
      const diem = trong * 2 - kg * 0.6 + (r.vaiChay === 'cotXa' || r.vaiChay === 'cotGan' ? 3 : 0);
      if (diem > bd) { bd = diem; tot = r; }
    }
    return tot;
  }
  VD._timNguoiTat = timNguoiTat;

  /* Người chơi chọn người nhận theo hướng bấm + lực (giống PES: chạm nhẹ = người gần, giữ lâu = người xa).
   * Trả về { r } hoặc { r: null, diem } (chuyền vào khoảng trống). */
  function chonNham(t, c, hx, hy, kieu, luc) {
    const d = t.doi[c.doi];
    const hn = Math.hypot(hx, hy) || 1; hx /= hn; hy /= hn;
    const dMong = kieu === 'bong' ? lerp(12, 48, luc) : kieu === 'khe' ? lerp(8, 38, luc) : lerp(5, 32, luc);
    let tot = null, diemTot = -1e9, ddTot = null, tot2 = null;
    for (const r of d.cauThu) {
      if (r === c) continue;
      if (r.slot === 0 && kieu !== 'ngan') continue;
      const vx = r.x - c.x, vy = r.y - c.y, k = Math.hypot(vx, vy);
      if (k < 2.5) continue;
      const cos = (vx * hx + vy * hy) / k;
      if (cos < (kieu === 'khe' ? 0.26 : 0.42)) continue;  // ngoài hình nón ~65° (chọc khe ~75°)
      // an toàn thật của đường chuyền tới người này (cùng thuật toán với lúc chuyền)
      const dd = timDiemDon(t, c, r, kieu, luc, hx, hy, kieu === 'khe' ? 3 + 9 * luc : null);
      const anToan = kep(dd.an, -1.5, 1.5) * 7 + Math.min(dd.kip, 0.4) * 6 - (dd.kip < -0.25 ? 8 : 0);
      let diem = -Math.acos(Math.min(1, cos)) * 26 - Math.abs(k - dMong) * 0.85 + anToan;
      if (kieu === 'khe') diem += (r.x - c.x) * d.huong * 0.15;
      if (r.vaiChay && (r.vaiChay === 'chayTiep' || VAI_CHAY[r.vaiChay].tc)) diem += kieu === 'ngan' ? 2 : 5;
      if (r.slot === 0) diem -= 14;
      if (diem > diemTot) { diemTot = diem; tot = r; ddTot = dd; }
    }
    if (tot) return { r: tot, an: ddTot.an, kip: ddTot.kip };
    // Không có ai ở hướng bấm: chuyền vào khoảng trống — chọn điểm rơi mà đồng đội tới trước đối thủ
    const vEnd = kieu === 'khe' ? 2.5 + 3.5 * luc : 3.5 + 6.5 * luc;
    let best = null;
    for (const f of [0.7, 0.85, 1, 1.15]) for (const lech of [-0.35, 0, 0.35]) {
      const cs = Math.cos(lech), sn = Math.sin(lech);
      const ux = hx * cs - hy * sn, uy = hx * sn + hy * cs;
      const x = kep(c.x + ux * dMong * f, 1, t.L - 1), y = kep(c.y + uy * dMong * f, 1, t.W - 1);
      let tTa = 9;
      for (const q of d.cauThu) if (q !== c && q.slot > 0) tTa = Math.min(tTa, tgToi(q, x, y));
      const at = anToanChuyen(t, c, x, y, kieu === 'bong', vEnd);
      const diem = kep(at.an, -1.5, 1.5) * 10 + Math.min(at.T - tTa, 0.4) * 12 - Math.abs(lech) * 8 - Math.abs(f - 1) * 6;
      if (!best || diem > best.diem) best = { diem, x, y, an: at.an, kip: at.T - tTa };
    }
    return { r: null, diem: { x: best.x, y: best.y }, an: best.an, kip: best.kip };
  }

  /* ---------- Sút bóng ---------- */
  /* ---------- xG: xác suất một cú sút từ (x, y) thành bàn ----------
   * Dựa trên góc nhìn khung thành, khoảng cách, số hậu vệ chắn đường và vị trí thủ môn. */
  VD.xG = function (t, doi, x, y, dau) {
    const gx = khungDich(t, doi), W2 = t.W / 2, G2 = t.G / 2;
    const d = Math.max(0.5, khoangCach(x, y, gx, W2));
    const a1 = Math.atan2(W2 - G2 - y, Math.abs(gx - x)), a2 = Math.atan2(W2 + G2 - y, Math.abs(gx - x));
    const goc = Math.abs(a2 - a1);
    let xg = 1 / (1 + Math.exp(-(-2.45 + 3.2 * goc - 0.06 * d)));
    let chan = 0;
    for (const q of t.doi[1 - doi].cauThu) {
      if (q.slot === 0) continue;
      const ux = (gx - x) / d, uy = (W2 - y) / d, s2 = (q.x - x) * ux + (q.y - y) * uy;
      if (s2 > 0.3 && s2 < d && Math.abs((q.x - x) * uy - (q.y - y) * ux) < 1.2) chan++;
    }
    xg *= Math.pow(0.65, chan);
    const tm = t.doi[1 - doi].cauThu[0];
    const tmLech = Math.abs(tm.y - (y + (W2 - y) * Math.min(1, Math.abs(tm.x - x) / d)));   // thủ môn lệch khỏi đường bóng
    xg *= 1 + Math.min(0.8, Math.max(0, tmLech - 1) * 0.25);
    if (dau) xg *= 0.7;
    return kep(xg, 0.01, 0.95);
  };

  /* Kiểu sút theo lực (giống PES):
   *   'dat'  — lực nhẹ (< 0,45): sút đặt lòng, chính xác, sát cột, bóng xoáy cong vào trong
   *   'lop'  — lực nhẹ khi thủ môn lao ra xa khung thành: lốp bóng qua đầu
   *   'thuong' / 'cang' — lực vừa / căng: nhanh hơn nhưng kém chính xác hơn */
  function kieuSut(t, p, luc) {
    if (luc >= 0.45) return luc > 0.82 ? 'cang' : 'thuong';
    const gx = khungDich(t, p.doi), tm = t.doi[1 - p.doi].cauThu[0];
    const tmRa = Math.abs(tm.x - gx), kTm = khoangCach(p.x, p.y, tm.x, tm.y);
    return tmRa > 3.2 && kTm < 14 && kTm > 3 ? 'lop' : 'dat';
  }
  VD.kieuSut = kieuSut;

  function sut(t, p, luc, ngamY, aiSaiSo, kieuEp) {
    const b = t.bong; const d = t.doi[p.doi];
    const gx = khungDich(t, p.doi);
    const kieu = kieuEp || kieuSut(t, p, luc);
    let ty = ngamY;
    if (kieu === 'dat') ty = t.W / 2 + Math.sign(ngamY - t.W / 2 || 1) * (t.G / 2 - 0.38);   // đặt sát cột
    if (kieu === 'lop') ty = t.W / 2 + (ngamY - t.W / 2) * 0.4;
    const kc = khoangCach(p.x, p.y, gx, ty);
    // sai số: tư thế (đang chạy nước rút), áp lực hậu vệ, khoảng cách
    let apLuc = 0;
    for (const q of t.doi[1 - p.doi].cauThu) if (q.slot > 0) apLuc = Math.max(apLuc, 1 - khoangCach(q.x, q.y, p.x, p.y) / 2.2);
    const chayNhanh = Math.hypot(p.vx, p.vy) > p.tocDoMax * 1.1 ? 0.03 : 0;
    let heSoSai = kieu === 'dat' ? 0.55 : kieu === 'lop' ? 1.3 : 1;
    let saiSo = randn(t.rng) * heSoSai * (CB.SAI_SO_SUT * (1 - p.cs.sut / 100) + (aiSaiSo || 0) + Math.max(0, luc - 0.85) * 0.18 + kc * 0.003 + apLuc * 0.05 + chayNhanh);
    let ang = Math.atan2(ty - p.y, gx - p.x) + saiSo;
    let cong = 0;
    if (kieu === 'dat') {
      // xoáy cong: nhắm ra ngoài một chút, bóng cong dần vào trong
      const T0 = kc / 20;
      cong = -Math.sign(ty - t.W / 2) * 3.2;                    // gia tốc ngang (m/s²) hướng vào giữa khung
      const lechRa = 0.5 * Math.abs(cong) * T0 * T0 * 0.8;
      ang = Math.atan2(ty + Math.sign(ty - t.W / 2) * lechRa - p.y, gx - p.x) + saiSo;
    }
    p.fx = Math.cos(ang); p.fy = Math.sin(ang);
    daBong(t, p);
    let v = lerp(CB.LUC_SUT_MIN, CB.LUC_SUT_MAX, luc) * (0.72 + 0.28 * p.cs.sut / 100);
    if (kieu === 'dat') v = Math.max(v, 19 + p.cs.sut * 0.05);
    if (kieu === 'lop') {
      // lốp: bóng vượt qua đầu thủ môn rồi rơi vào khung thành ở độ cao ~1,5m
      const T = 0.85 + kc * 0.028;
      const vh = kc * CB.MA_SAT_KHONG_KHI / (1 - Math.exp(-CB.MA_SAT_KHONG_KHI * T));
      b.vx = Math.cos(ang) * vh; b.vy = Math.sin(ang) * vh;
      b.vz = (1.4 + CB.TRONG_LUC * T * T / 2) / T;
    } else {
      b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v;
      // độ bổng: xa thì cần nâng; sút quá căng dễ bay vọt xà; đặt lòng thì đi sệt/thấp
      b.vz = kieu === 'dat' ? CB.TRONG_LUC * (kc / v) / 2 * 0.9 : 1.0 + luc * 2.6 + kc * 0.09 + Math.max(0, luc - 0.9) * 32 + Math.abs(randn(t.rng)) * 0.8;
    }
    if (cong) {
      const u = Math.hypot(b.vx, b.vy) || 1;
      // gia tốc vuông góc với hướng bay, hướng về giữa khung thành
      const px = -b.vy / u, py = b.vx / u;
      const dau = Math.sign(px * 0 + py * (t.W / 2 - ty)) || 1;
      b.cong = { ax: px * Math.abs(cong) * dau, ay: py * Math.abs(cong) * dau, t: 1.2 };
    }
    if (!t.luanLuu) { t.thongKe.sut[p.doi]++; p.tk.sut++; t.thongKe.xg[p.doi] += VD.xG(t, p.doi, p.x, p.y); }
    // Có trúng khung thành không (bỏ qua thủ môn)?
    const dd = duDoanBong(t, 0.05, 50);
    let trung = false;
    for (let i = 1; i < dd.length; i++) {
      const [x, y, z] = dd[i];
      if ((d.huong > 0 && x >= t.L) || (d.huong < 0 && x <= 0)) {
        trung = Math.abs(y - t.W / 2) < t.G / 2 && z < t.H; break;
      }
    }
    if (trung && !t.luanLuu) { t.thongKe.trungDich[p.doi]++; p.tk.trung++; }
    t.dangSut = { doi: p.doi, nguoi: p, kc, trung, motCham: !!t.sutMotCham, kieu };
    t.sutMotCham = false;
    t.nguoiNhan = null;
    suKien(t, 'sut', { doi: p.doi, luc, ten: p.ten, kc, trung, kieu });
    t.theTran += (p.doi === 0 ? 1 : -1) * (trung ? 0.14 : 0.07);
  }

  /* ---------- Đánh đầu / vô lê ---------- */
  function dutDiemTrenKhong(t, p) {
    const b = t.bong, d = t.doi[p.doi], gx = khungDich(t, p.doi);
    const tm = t.doi[1 - p.doi].cauThu[0];
    const ben = tm.y > t.W / 2 ? -1 : 1;
    const ngam = t.W / 2 + ben * (t.G / 2 - 0.55);
    const dau = b.z > 1.25;                                   // cao → đánh đầu, thấp → vô lê
    const kc = khoangCach(p.x, p.y, gx, ngam);
    const saiSo = randn(t.rng) * ((dau ? 0.1 : 0.14) * (1 - p.cs.sut / 100) + (d.laNguoi ? 0 : d.ai.saiSoSut * 0.6) + kc * 0.004 + 0.02);
    const ang = Math.atan2(ngam - p.y, gx - p.x) + saiSo;
    const z0 = b.z;
    p.fx = Math.cos(ang); p.fy = Math.sin(ang);
    daBong(t, p);
    b.z = z0;
    const v = dau ? 13 + p.cs.sut * 0.07 : 19 + p.cs.sut * 0.09;
    b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v;
    b.vz = dau ? -1.2 - z0 * 0.6 + kc * 0.15 : 0.6 + kc * 0.08 - z0 * 0.4;
    t.sacLoai = null; t.sac = -1; t.nham = null; t.chamMot = false;
    if (!t.luanLuu) { t.thongKe.sut[p.doi]++; p.tk.sut++; t.thongKe.xg[p.doi] += VD.xG(t, p.doi, p.x, p.y, dau); }
    const dd = duDoanBong(t, 0.05, 40);
    let trung = false;
    for (let i = 1; i < dd.length; i++) {
      const [x, y, z] = dd[i];
      if ((d.huong > 0 && x >= t.L) || (d.huong < 0 && x <= 0)) { trung = Math.abs(y - t.W / 2) < t.G / 2 && z < t.H; break; }
    }
    if (trung) { t.thongKe.trungDich[p.doi]++; p.tk.trung++; }
    t.dangSut = { doi: p.doi, nguoi: p, kc, trung, motCham: true, kieu: dau ? 'dau' : 'vole' };
    t.nguoiNhan = null;
    suKien(t, dau ? 'dauDau' : 'voLe', { doi: p.doi, ten: p.ten, trung });
    t.theTran += (p.doi === 0 ? 1 : -1) * 0.12;
  }

  /* ---------- Lắc người (kỹ thuật rê bóng) ---------- */
  function batDauLac(t, p, dx, dy) {
    const v = Math.max(3, Math.hypot(p.vx, p.vy));
    p.vx = dx * v; p.vy = dy * v; p.fx = dx; p.fy = dy;
    p.lachNguoi = CB.LAC_NGUOI_THOI_GIAN; p.hoiLac = CB.LAC_NGUOI_HOI;
    if (p.lsHuong) p.lsHuong.length = 0;
    let gan = false;
    for (const q of t.doi[1 - p.doi].cauThu) if (q.slot > 0 && khoangCach(q.x, q.y, p.x, p.y) < 3.5) gan = true;
    if (gan) { t.thongKe.lac = t.thongKe.lac || [0, 0]; t.thongKe.lac[p.doi]++; p.tk.lac++; suKien(t, 'lachNguoi', { doi: p.doi, ten: p.ten }); }
  }

  /* ---------- Tắc bóng ---------- */
  function tacBong(t, q, o) {
    let tile = 0.42 + (q.cs.thu - o.cs.re) / 170 + (q.doi === 0 && t.doKho === 'de' ? 0.15 : 0);
    if (t.doi[q.doi].laNguoi && !t.doi[o.doi].laNguoi) tile += (0.55 - t.doi[o.doi].ai.s) * 0.35;
    if (o.lachNguoi > 0) tile -= 0.3;   // vừa lắc người: khó tắc
    tile = kep(tile, 0.12, 0.92);
    if (t.rng() < tile) {
      o.nga = 0.35;
      const b = t.bong;
      if (t.rng() < 0.55) { b.chu = null; ganChu(t, q); }
      else {
        b.chu = null;
        const a = Math.atan2(q.y - o.y, q.x - o.x) + (t.rng() - 0.5) * 1.6;
        b.vx = Math.cos(a) * 5; b.vy = Math.sin(a) * 5; b.vz = 1.5;
        t.chamCuoi = q.doi; t.chamCuoiNguoi = q; q.khoa = 0.15;
      }
      q.tk.tac++;
      suKien(t, 'tacBong', { doi: q.doi, thanhCong: true, ten: q.ten });
      return true;
    }
    q.nga = 0.5;
    suKien(t, 'tacBong', { doi: q.doi, thanhCong: false });
    return false;
  }

  function batDauTruot(t, q, hx, hy) {
    const n = Math.hypot(hx, hy) || 1;
    q.truot = { t: 0.45, dx: hx / n, dy: hy / n, cham: false };
    q.fx = hx / n; q.fy = hy / n;
    suKien(t, 'truot', { doi: q.doi });
  }

  /* ---------- Điều khiển của người chơi (bố cục nút kiểu PES) ----------
   * Tấn công:  a = Chuyền sệt, b = Sút, c = Chọc khe, d = Chuyền bổng — đều GIỮ để lấy lực, THẢ để thực hiện
   * Phòng ngự: a = Áp sát (giữ), b = Xoạc/tắc, c = Gọi đồng đội áp sát (giữ), d hoặc doi = Đổi người */
  function luuNhap(t, nhap) {
    t.nhapTruoc = { a: !!nhap.a, b: !!nhap.b, c: !!nhap.c, d: !!nhap.d, doi: !!nhap.doi };
  }
  const KIEU_NUT = { a: 'ngan', c: 'khe', d: 'bong' };
  VD.TEN_SAC = { a: 'Chuyền', b: 'Sút', c: 'Chọc khe', d: 'Chuyền bổng' };

  /* Đổi người thông minh: "chi phí" để một cầu thủ đội nhà vào xử lý bóng.
   * Đối phương cầm bóng → ai tới được điểm chắn phía khung thành nhanh nhất (người đã bị vượt qua bị phạt).
   * Bóng tự do → ai chạm bóng sớm nhất. */
  function chiPhiDoi(t, p) {
    const b = t.bong, d = t.doi[p.doi];
    const o = b.chu && b.chu.doi !== p.doi ? b.chu : null;
    if (o) {
      const gx = khungNha(t, p.doi);
      const k = khoangCach(o.x, o.y, gx, t.W / 2) || 1;
      const cx = o.x + (gx - o.x) / k * 1.5, cy = o.y + (t.W / 2 - o.y) / k * 1.5;
      let cost = khoangCach(p.x, p.y, cx, cy);
      if ((p.x - o.x) * d.huong > 2) cost += 6 + (p.x - o.x) * d.huong * 0.5;   // đã bị vượt qua
      return cost;
    }
    return diemChan(t, p).t * 7;
  }
  function chonNguoiDoi(t, c, dx, dy, n) {
    let best = null, bd = 1e9;
    for (const p of t.doi[c.doi].cauThu) {
      if (p === c || p.slot === 0 || p.nga > 0) continue;
      let cost = chiPhiDoi(t, p);
      if (n > 0.2) cost -= ((p.x - c.x) * dx + (p.y - c.y) * dy) * 0.2;
      if (cost < bd) { bd = cost; best = p; }
    }
    return best;
  }

  function xuLyNguoiChoi(t, dt, nhap) {
    const d = t.doi[0];
    if (!d.laNguoi) return;
    let c = t.dieuKhien;
    if (!c || c.doi !== 0) c = t.dieuKhien = gauNhatBong(t, 0, true);
    const b = t.bong;
    const truoc = t.nhapTruoc;
    const E = (k) => !!nhap[k] && !truoc[k];
    const coBong = b.chu === c;
    let dx = nhap.dx || 0, dy = nhap.dy || 0;
    const n = Math.hypot(dx, dy);
    if (n > 1) { dx /= n; dy /= n; }
    t.goiPressing = false;
    if (c.hoiTac > 0) c.hoiTac -= dt;

    // Phạt đền: chỉ ngắm & sút (người sút) hoặc chọn hướng bay (thủ môn)
    if (t.trangThai === 'phatDen') {
      c.mx = c.my = 0;
      if (t.phatDen.doi === 0 && coBong && t.hen <= 0) {
        if (nhap.b) { if (t.sac < 0) { t.sac = 0; t.sacLoai = 'b'; } t.sac = Math.min(1.05, t.sac + dt / CB.THOI_GIAN_SAC_SUT); }
        if ((!nhap.b && truoc.b && t.sac >= 0) || t.sac >= 1.05) {
          const ngam = t.W / 2 + kep(dy, -1, 1) * (t.G / 2 - 0.7);
          sut(t, c, Math.min(0.9, t.sac), ngam, -0.05);
          t.sac = -1; t.sacLoai = null; t.trangThai = 'dangDa'; c.mien = 0;
        }
      } else if (t.phatDen.doi === 1) {
        t.phatDen.doanNguoi = dy > 0.3 ? 1 : dy < -0.3 ? -1 : 0;
      }
      return;
    }

    if (c.nga > 0 || c.truot) { c.mx = c.my = 0; }
    else { c.mx = dx; c.my = dy; c.tocDoMong = 1; }
    c.chayNhanh = !!nhap.tangToc;

    if (coBong) {
      if (c.camTay) c.giuBong += dt;
      t.nguoiDoiTiep = null;
      // ---- Lắc người: đổi hướng gắt (>~100°) khi đang dẫn bóng → bứt tốc ngắn, khó bị cướp ----
      c.lsHuong = c.lsHuong || [];
      if (n > 0.5) c.lsHuong.push([dx, dy]); else c.lsHuong.length = 0;
      if (c.lsHuong.length > 10) c.lsHuong.shift();
      if (!c.camTay && c.lsHuong.length >= 6 && (c.hoiLac || 0) <= 0 && Math.hypot(c.vx, c.vy) > 2.2) {
        const cu = c.lsHuong[0];
        if (cu[0] * dx + cu[1] * dy < 0.25) batDauLac(t, c, dx, dy);   // đổi hướng gắt hơn ~75°
      }
      // Bấm nút nào thì bắt đầu sạc thanh lực của nút đó
      if (!t.sacLoai) {
        for (const k of ['b', 'a', 'c', 'd']) if (E(k)) { t.sacLoai = k; t.sac = 0; break; }
      }
      if (t.sacLoai) {
        const k = t.sacLoai;
        const tg = k === 'b' ? CB.THOI_GIAN_SAC_SUT : CB.THOI_GIAN_SAC_CHUYEN;
        if (t.chamMot) {
          // Chạm một: đã bấm & thả trong lúc bóng đang tới → đá ngay khi chạm bóng
          thucHien(true);
        } else if (nhap[k]) {
          t.sac = Math.min(k === 'b' ? 1.05 : 1, t.sac + dt / tg);
          if (k === 'b' && !c.camTay) {
            // dấu ngắm trên khung thành: điểm sẽ sút tới + kiểu sút theo lực hiện tại
            const ng = tinhNgam(), ks = kieuSut(t, c, Math.min(1, t.sac));
            t.ngamSut = { y: ks === 'dat' ? t.W / 2 + Math.sign(ng - t.W / 2 || 1) * (t.G / 2 - 0.38) : ng, kieu: ks };
          }
          if (k !== 'b') {
            const [hx, hy] = huongChuyen(k);
            // Chuyền bổng ở vùng tạt: báo trước người trong vòng cấm sẽ nhận quả tạt
            const rTat = k === 'd' && !c.camTay ? timNguoiTat(t, c) : null;
            const vaoTrong = n < 0.2 || ((t.W / 2 - c.y) * dy > 0) || dx * d.huong > 0.3;
            t.nham = rTat && vaoTrong ? { r: rTat, an: 0.5, kip: 0.2, tat: true } : chonNham(t, c, hx, hy, KIEU_NUT[k], t.sac);
          }
          if (k === 'b' && t.sac >= 1.05) thucHien();
        } else thucHien();
      } else if (c.camTay && c.giuBong > 5) {
        // Thủ môn ôm bóng quá lâu: tự phát bóng
        const nh = chonNham(t, c, d.huong, 0, 'ngan', 0.5);
        chuyen(t, c, nh.r, 'ngan', 0, { luc: 0.5, diem: nh.diem });
      } else if (t.datBongMien && c.mien > 0 && t.trangThai === 'dangDa') {
        c.giuBong += dt;
        if (c.giuBong > 6) { const nh = chonNham(t, c, d.huong, 0, 'ngan', 0.4); chuyen(t, c, nh.r, 'ngan', 0, { luc: 0.4, diem: nh.diem }); }
      }
    } else if (!b.chu && t.nguoiNhan === c && t.trangThai === 'dangDa') {
      t.nguoiDoiTiep = null;
      // ---- Đang chờ nhận đường chuyền: có thể bấm trước để chuyền/sút một chạm ----
      if (!t.sacLoai) {
        for (const k of ['b', 'a', 'c', 'd']) if (E(k)) { t.sacLoai = k; t.sac = 0; t.chamMot = false; break; }
      }
      if (t.sacLoai) {
        const k = t.sacLoai;
        if (nhap[k] && !t.chamMot) t.sac = Math.min(1, t.sac + dt / (k === 'b' ? CB.THOI_GIAN_SAC_SUT : CB.THOI_GIAN_SAC_CHUYEN));
        else t.chamMot = true;
        if (k !== 'b') { const [hx, hy] = huongChuyen(k); t.nham = chonNham(t, c, hx, hy, KIEU_NUT[k], Math.max(0.2, t.sac)); }
      }
      // tự chạy ra đón bóng (nếu không bấm hướng)
      if (n < 0.3 && c.nga <= 0 && !c.truot) { const toi = diemChan(t, c); diToi(c, toi.x, toi.y, !!nhap.tangToc); }
    } else {
      t.sac = -1; t.sacLoai = null; t.nham = null; t.chamMot = false; t.ngamSut = null;
      // Đổi người: nút Chuyền bổng (khi phòng ngự) hoặc phím đổi người riêng
      if (E('d') || E('doi')) {
        const best = chonNguoiDoi(t, c, dx, dy, n);
        if (best) { t.dieuKhien = best; c.mx = c.my = 0; c.chayNhanh = false; c = best; suKien(t, 'doiNguoi'); }
      }
      // người sẽ được đổi tới nếu bấm Đổi người (để vẽ dấu báo)
      t.nguoiDoiTiep = chonNguoiDoi(t, c, dx, dy, n);
      // Xoạc / tắc
      if (E('b') && c.nga <= 0 && !c.truot) {
        const o = b.chu;
        if (o && o.doi === 1 && khoangCach(c.x, c.y, o.x, o.y) < 1.6 && o.mien <= 0) tacBong(t, c, o);
        else {
          const hx = n > 0.2 ? dx : b.x - c.x, hy = n > 0.2 ? dy : b.y - c.y;
          batDauTruot(t, c, hx, hy);
        }
      }
      // Gọi đồng đội áp sát
      if (nhap.c) t.goiPressing = true;
      const o = b.chu;
      if (nhap.a && c.nga <= 0 && !c.truot && n < 0.35) {
        // Áp sát: tự chạy chắn giữa người cầm bóng và khung thành, sát thì tự tắc
        if (o && o.doi === 1) {
          const gx = khungNha(t, 0);
          const kk = khoangCach(o.x, o.y, gx, t.W / 2) || 1;
          diToi(c, o.x + (gx - o.x) / kk * 0.8, o.y + (t.W / 2 - o.y) / kk * 0.8, !!nhap.tangToc);
          c.chayNhanh = !!nhap.tangToc;
          if (khoangCach(c.x, c.y, o.x, o.y) < 1.4 && (c.hoiTac || 0) <= 0 && o.mien <= 0) { tacBong(t, c, o); c.hoiTac = 0.9; }
        } else if (!o) {
          const toi = diemChan(t, c);
          diToi(c, toi.x, toi.y, true);
        }
      } else if (!o && t.nguoiNhan === c && n < 0.3 && c.nga <= 0 && !c.truot) {
        // Đang chờ nhận đường chuyền: tự chạy ra đón bóng
        const toi = diemChan(t, c);
        diToi(c, toi.x, toi.y, !!nhap.tangToc);
      }
      c.apSat = !!nhap.a;
      // Tự đổi người khi người đang điều khiển ở quá xa bóng
      if (t.tuDoiNguoi && (!b.chu || b.chu.doi === 1) && !t.nguoiNhan && !nhap.a) {
        const gan = t.nguoiDoiTiep || c;
        const kc = chiPhiDoi(t, c), kg = chiPhiDoi(t, gan);
        if (gan !== c && kc > kg + 6 && n < 0.2) {
          t.cho[0] += dt;
          if (t.cho[0] > 0.4) { t.dieuKhien = gan; t.cho[0] = 0; }
        } else if (gan !== c && kc > kg + 13) {
          t.cho[0] += dt;
          if (t.cho[0] > 1.2) { t.dieuKhien = gan; t.cho[0] = 0; }
        } else t.cho[0] = 0;
      }
    }

    // ---- Gợi ý nút theo tình huống (nút sẽ sáng nhấp nháy) ----
    t.goiY = tinhGoiY();
    function tinhGoiY() {
      const o = b.chu;
      const gx = khungDich(t, 0);
      // nên sút khi cơ hội ghi bàn (xG) đủ tốt
      const cuaSut = (px, py) => VD.xG(t, 0, px, py) > 0.12;
      if (o === c && !c.camTay) {
        if (cuaSut(c.x, c.y)) return 'b';
        for (const r of d.cauThu) {
          if (r === c || !r.vaiChay || (r.vaiChay !== 'chayTiep' && !VAI_CHAY[r.vaiChay].tc)) continue;
          if ((r.x - c.x) * d.huong < 3) continue;
          let thong = true;
          const k = khoangCach(c.x, c.y, r.x, r.y);
          for (const q of t.doi[1].cauThu) {
            const ux = (r.x - c.x) / k, uy = (r.y - c.y) / k, s2 = (q.x - c.x) * ux + (q.y - c.y) * uy;
            if (s2 > 1 && s2 < k && Math.abs((q.x - c.x) * uy - (q.y - c.y) * ux) < 1.8) { thong = false; break; }
          }
          if (thong) return 'c';
        }
        for (const q of t.doi[1].cauThu) if (khoangCach(q.x, q.y, c.x, c.y) < 2.3) return 'a';
        return null;
      }
      if (!o && t.nguoiNhan === c) return cuaSut(t.diemNhan ? t.diemNhan.x : c.x, t.diemNhan ? t.diemNhan.y : c.y) ? 'b' : null;
      if (o && o.doi === 1) {
        const k = khoangCach(c.x, c.y, o.x, o.y);
        if (k < 1.5 && o.mien <= 0) return 'b';
        if (k < 6) return 'a';
      }
      return null;
    }

    function huongChuyen(k) {
      if (n > 0.2) return [dx, dy];
      if (k === 'c') return [d.huong, 0];
      return [c.fx, c.fy];
    }

    function thucHien(motCham) {
      // chạm một: tận dụng đà bóng nên lực tối thiểu cao hơn (sút ≥ 0,65; chuyền ≥ 0,25)
      const k = t.sacLoai, luc = kep(Math.max(t.sac, motCham ? (k === 'b' ? 0.65 : 0.25) : 0), 0, 1);
      t.ngamSut = null;
      t.sacLoai = null; t.sac = -1; t.nham = null; t.chamMot = false;
      if (motCham) suKien(t, 'motCham', { nut: k });
      if (k === 'b') {
        if (c.camTay) {
          // thủ môn: nút Sút = phát bóng dài lên phía trên
          const nh = chonNham(t, c, d.huong, 0, 'bong', Math.max(0.7, luc));
          chuyen(t, c, nh.r, 'bong', 0, { luc: Math.max(0.7, luc), diem: nh.diem });
        } else banSut(luc, motCham);
        return;
      }
      const [hx, hy] = huongChuyen(k);
      let kieu = KIEU_NUT[k];
      if (kieu === 'bong' && !c.camTay) {
        const r = timNguoiTat(t, c);
        const vaoTrong = n < 0.2 || ((t.W / 2 - c.y) * dy > 0) || dx * d.huong > 0.3;
        if (r && vaoTrong) { chuyen(t, c, r, 'bong', 0, { luc: Math.max(0.5, luc), tat: true }); suKien(t, 'tat', { doi: 0, ten: c.ten }); return; }
      }
      const nh = chonNham(t, c, hx, hy, kieu, luc);
      if (c.camTay && kieu === 'ngan' && nh.r && khoangCach(c.x, c.y, nh.r.x, nh.r.y) > 22) kieu = 'bong';
      chuyen(t, c, nh.r, kieu, motCham ? 0.03 : 0, { luc, hx, hy, diem: nh.diem });
    }

    function tinhNgam() {
      if (Math.abs(dy) > 0.25) return t.W / 2 + kep(dy, -1, 1) * (t.G / 2 - 0.32);
      // Hỗ trợ ngắm: không bấm hướng thì tự chọn góc trống hơn (xa thủ môn)
      const tm = t.doi[1].cauThu[0];
      const ben = Math.abs(tm.y - t.W / 2) < 0.4 ? (c.y < t.W / 2 ? 1 : -1) : (tm.y > t.W / 2 ? -1 : 1);
      return t.W / 2 + ben * (t.G / 2 - CB.HO_TRO_NGAM_CACH_COT);
    }
    function banSut(luc, motCham) {
      const gx = khungDich(t, 0);
      const ngam = tinhNgam();
      if (khoangCach(c.x, c.y, gx, t.W / 2) > 40) {
        // ở quá xa: biến thành phát bóng dài lên phía trước
        const nh = chonNham(t, c, d.huong, 0, 'bong', Math.max(0.6, luc));
        chuyen(t, c, nh.r, 'bong', 0, { luc: Math.max(0.6, luc), diem: nh.diem });
      } else { t.sutMotCham = !!motCham; sut(t, c, Math.min(1, luc), ngam, motCham ? 0.025 : 0); }
    }
  }

  /* ---------- CHẠY CHỖ THÔNG MINH khi đội đang có bóng ----------
   * Mỗi ~0,4 giây, mỗi đội tính lại "vai chạy chỗ" cho các cầu thủ không cầm bóng, theo
   * vị trí người cầm bóng (đã lên tới đâu, đang ở cánh nào):
   *   chayCanhXa  — tiền đạo dạt sang phía cánh xa (người cầm bóng ở cánh phải → chạy sang trái)
   *   chayCheo    — chạy chéo vào khoảng trống sau lưng hậu vệ, sẵn sàng đón chọc khe
   *   cotGan/cotXa— khi bóng ở biên gần đường biên ngang: chiếm cột gần, cột xa để đón tạt
   *   hoTroTruoc  — đứng chéo phía trước tạo góc chuyền vào trung lộ
   *   hoTroSau    — lùi sau làm điểm chuyền về an toàn
   *   doBien      — chồng biên (overlap) ở cánh có bóng
   *   giuLuoi     — hậu vệ dâng theo nhưng giữ khoảng cách bọc lót
   * Mỗi điểm đích được tinh chỉnh tới chỗ trống nhất quanh đó (xa đối thủ, đường chuyền thông,
   * không chen chúc với đồng đội). Đội máy dùng nhiều hay ít tuỳ sức mạnh AI. */
  const VAI_CHAY = {
    chayCanhXa: { tc: true, uu: { TD: 0, TV: 6, HV: 28 } },
    chayCheo: { tc: true, uu: { TD: 0, TV: 4, HV: 24 } },
    cotGan: { tc: true, uu: { TD: 0, TV: 5, HV: 26 } },
    cotXa: { tc: true, uu: { TD: 0, TV: 5, HV: 26 } },
    hoTroTruoc: { tc: false, uu: { TV: 0, TD: 4, HV: 14 } },
    hoTroSau: { tc: false, uu: { TV: 0, HV: 4, TD: 16 } },
    doBien: { tc: false, uu: { TV: 2, HV: 3, TD: 9 } },
    giuLuoi: { tc: false, uu: { HV: 0, TV: 10, TD: 30 } },
    giuLuoi2: { tc: false, uu: { HV: 0, TV: 10, TD: 30 } },
    doBoi: { tc: true, uu: { TD: 0, TV: 4, HV: 30 } },
    xuongDon: { tc: false, uu: { TV: 0, TD: 3, HV: 8 } }   // xuống đón bóng khi người cầm bóng bị áp sát     // lao vào đá bồi (gán trực tiếp, không nằm trong danh sách vai)
  };
  VD.VAI_CHAY = VAI_CHAY;
  function cacVaiChay(f, rong, biEp) {
    let ds;
    if (f < 0.38) ds = ['hoTroTruoc', 'chayCanhXa', 'hoTroSau', 'doBien', 'giuLuoi', 'giuLuoi2'];
    else if (f > 0.68 && rong) ds = ['cotXa', 'cotGan', 'hoTroTruoc', 'hoTroSau', 'giuLuoi', 'giuLuoi2'];
    else if (f > 0.68) ds = ['chayCanhXa', 'chayCheo', 'hoTroTruoc', 'doBien', 'hoTroSau', 'giuLuoi'];   // trung lộ: thêm người chồng biên giữ độ rộng
    else ds = ['chayCanhXa', 'hoTroTruoc', 'chayCheo', 'hoTroSau', 'giuLuoi', 'giuLuoi2'];
    // Bị áp sát: một người xuống đón bóng làm điểm thoát pressing
    if (biEp) ds = ds.map((v) => (v === 'hoTroSau' ? 'xuongDon' : v));
    return ds;
  }
  function diemVai(t, vai, cx, cy, h, gx, ben, nhip) {
    const W = t.W, L = t.L;
    const chan = (x) => (h > 0 ? Math.min(x, gx - 3.5) : Math.max(x, gx + 3.5));   // không chạy lọt vào khung thành
    // Nhịp chạy: chưa tới lúc thì đứng ngang hậu vệ cuối; khi người cầm bóng ngẩng lên (không bị áp sát,
    // hướng lên trên) hoặc đang giữ nút Chọc khe → bứt tốc chạy ra sau lưng hàng thủ
    const sauLung = (dx) => {
      if (!nhip) return chan(cx + h * dx);
      const truoc = h > 0 ? Math.max(cx + h * 4, nhip.vach + 1) : Math.min(cx + h * 4, nhip.vach - 1);   // đứng lấn vai hậu vệ cuối
      return chan(nhip.chay ? nhip.vach + h * 7 : truoc);
    };
    let x, y;
    switch (vai) {
      case 'chayCanhXa': x = sauLung(9); y = W / 2 - ben * W * 0.17; break;
      case 'chayCheo': x = sauLung(15); y = W / 2 + ben * W * 0.06; break;
      case 'cotGan': x = gx - h * 5; y = W / 2 + ben * 2.8; break;
      case 'cotXa': x = gx - h * 6.5; y = W / 2 - ben * 3.8; break;
      case 'hoTroTruoc': x = chan(cx + h * 6); y = cy - ben * 7.5; break;
      case 'hoTroSau': x = cx - h * 7; y = lerp(cy, W / 2, 0.55); break;
      case 'doBien': x = chan(cx + h * 7); y = W / 2 + (Math.abs(cy - W / 2) < W * 0.15 ? (cy > W / 2 ? -1 : 1) : ben) * W * 0.4; break;
      case 'xuongDon': {
        // đứng cách người cầm bóng ~7m, phía tránh xa người áp sát, hơi lùi về sân nhà
        let ax = cx - nhip.epX, ay = cy - nhip.epY;
        const n = Math.hypot(ax, ay) || 1; ax = ax / n - h * 0.4; ay /= n;
        const m = Math.hypot(ax, ay) || 1;
        x = cx + ax / m * 7; y = cy + ay / m * 7;
        break;
      }
      default: {
        // giữ lưới: dâng theo nhưng cách người cầm bóng ~15m, không quá nửa sân đối phương
        x = h > 0 ? Math.max(L * 0.12, Math.min(cx - 15, L * 0.5)) : Math.min(L * 0.88, Math.max(cx + 15, L * 0.5));
        y = W / 2 + (vai === 'giuLuoi' ? -6 : 6) + (cy - W / 2) * 0.25;
      }
    }
    return [kep(x, 1, L - 1), kep(y, 1.5, W - 1.5)];
  }
  function timKhoangTrong(t, doi, goc, cx, cy, daChon, tanCong, gx) {
    const dich = t.doi[1 - doi].cauThu;
    let best = goc, bd = -1e9;
    for (const ox of [-3, 0, 3]) for (const oy of [-3.5, 0, 3.5]) {
      const x = kep(goc[0] + ox, 1, t.L - 1), y = kep(goc[1] + oy, 1.5, t.W - 1.5);
      let trong = 8, lan = 6;
      const k = Math.max(0.5, khoangCach(cx, cy, x, y));
      for (const o of dich) {
        trong = Math.min(trong, khoangCach(o.x, o.y, x, y));
        const ux = (x - cx) / k, uy = (y - cy) / k;
        const s2 = (o.x - cx) * ux + (o.y - cy) * uy;
        if (s2 > 1 && s2 < k - 1) lan = Math.min(lan, Math.abs((o.x - cx) * uy - (o.y - cy) * ux));
      }
      let diem = Math.min(trong, 7) + Math.min(lan, 5) * 0.8 - Math.hypot(ox, oy) * 0.35;
      for (const q of daChon) { const kq = khoangCach(q[0], q[1], x, y); if (kq < 7) diem -= (7 - kq) * 1.4; }
      if (khoangCach(cx, cy, x, y) < 4) diem -= 6;          // đừng chạy chắn đường người cầm bóng
      if (tanCong) diem -= khoangCach(x, y, gx, t.W / 2) * 0.04;
      if (diem > bd) { bd = diem; best = [x, y]; }
    }
    return best;
  }
  function tinhChayCho(t, doi) {
    const d = t.doi[doi], b = t.bong, cc = t.cc[doi];
    let c = null, cx = 0, cy = 0;
    if (b.chu && b.chu.doi === doi) { c = b.chu; cx = c.x; cy = c.y; }
    else if (!b.chu && t.nguoiNhan && t.nguoiNhan.doi === doi && t.diemNhan) { c = t.nguoiNhan; cx = t.diemNhan.x; cy = t.diemNhan.y; }
    if (!c || c.slot === 0 && c.camTay && false) { cc.muc = null; cc.chu = null; return; }
    const h = d.huong, gx = khungDich(t, doi);
    // Vạch hậu vệ cuối của đối phương & thời điểm bứt tốc
    let vach = h > 0 ? 0 : t.L;
    for (const q of t.doi[1 - doi].cauThu) if (q.slot > 0) vach = h > 0 ? Math.max(vach, q.x) : Math.min(vach, q.x);
    let tuDo = 99;
    for (const q of t.doi[1 - doi].cauThu) tuDo = Math.min(tuDo, khoangCach(q.x, q.y, c.x, c.y));
    const ngangLen = b.chu === c && c.fx * h > 0.2 && tuDo > (d.laNguoi ? 2.3 : 3.2) && khoangCach(cx, cy, gx, t.W / 2) < 40;
    const chay = ngangLen || (d.laNguoi && t.sacLoai === 'c') || (!b.chu && t.nguoiNhan === c);
    let kEp0 = 99;
    for (const q of t.doi[1 - doi].cauThu) kEp0 = Math.min(kEp0, khoangCach(q.x, q.y, cx, cy));
    const doiNhip = cc.chay !== chay || cc.biEp !== (b.chu === c && kEp0 < 2.6);
    cc.biEp = b.chu === c && kEp0 < 2.6;
    if (cc.muc && cc.chu === c && t.thoiGian < cc.hen && !doiNhip) return;
    if (doiNhip && chay && cc.muc) for (const [q, m] of cc.muc) if (VAI_CHAY[m.vai].tc) q.butToc = 0.6;   // bứt tốc
    cc.chay = chay;
    cc.chu = c; cc.hen = t.thoiGian + 0.4 + t.rng() * 0.15;
    const f = h > 0 ? cx / t.L : 1 - cx / t.L;
    const lech = cy - t.W / 2;
    const rong = Math.abs(lech) > t.W * 0.22;
    const ben = Math.abs(lech) > t.W * 0.1 ? Math.sign(lech) : (cc.ben || 1);
    cc.ben = ben;
    const daChon = [];
    for (const p of d.cauThu) if (p.chayTiep && p.chayTiep.hen > 0) daChon.push([p.chayTiep.x, p.chayTiep.y]);
    const conLai = d.cauThu.filter((p) => p !== c && p.slot > 0 && !(p.chayTiep && p.chayTiep.hen > 0));
    let ep = null, kEp = 99;
    for (const q of t.doi[1 - doi].cauThu) { const kq = khoangCach(q.x, q.y, cx, cy); if (kq < kEp) { kEp = kq; ep = q; } }
    const biEp = b.chu === c && kEp < 2.6;
    const vais = cacVaiChay(f, rong, biEp).slice(0, conLai.length);
    const muc = new Map();
    for (const vai of vais) {
      const goc = diemVai(t, vai, cx, cy, h, gx, ben, { vach, chay, epX: ep ? ep.x : cx - h, epY: ep ? ep.y : cy });
      let best = null, bc = 1e9;
      for (const p of conLai) {
        const u = VAI_CHAY[vai].uu[p.vt]; const cost = khoangCach(p.x, p.y, goc[0], goc[1]) * 0.6 + (u == null ? 10 : u);
        if (cost < bc) { bc = cost; best = p; }
      }
      if (!best) break;
      conLai.splice(conLai.indexOf(best), 1);
      const diem = timKhoangTrong(t, doi, goc, cx, cy, daChon, VAI_CHAY[vai].tc, gx);
      daChon.push(diem);
      muc.set(best, { x: diem[0], y: diem[1], vai });
    }
    cc.muc = muc;
  }

  /* ---------- KÈM NGƯỜI khi đối phương có bóng ----------
   * Mỗi ~0,3 giây: xếp các cầu thủ tấn công của đối phương (trừ người cầm bóng) theo mức nguy hiểm
   * (gần khung thành mình, đang chạy chỗ), rồi gán cho mỗi người một hậu vệ/tiền vệ gần nhất còn rảnh. */
  function tinhKemNguoi(t, doi) {
    const d = t.doi[doi], b = t.bong, km = t.km[doi];
    const doiThu = 1 - doi;
    const coBong = b.chu ? b.chu.doi === doiThu : (t.chamCuoi === doiThu);
    if (!coBong) { km.muc = null; return; }
    if (km.muc && t.thoiGian < km.hen) return;
    km.hen = t.thoiGian + 0.3;
    const gx = khungNha(t, doi);
    const nguyHiem = t.doi[doiThu].cauThu.filter((o) => o.slot > 0 && o !== b.chu)
      .map((o) => ({ o, d: khoangCach(o.x, o.y, gx, t.W / 2) - (o.vaiChay && o.vaiChay !== 'giuLuoi' && o.vaiChay !== 'giuLuoi2' ? 6 : 0) }))
      .sort((a, c) => a.d - c.d);
    const ranh = d.cauThu.filter((p) => p.slot > 0);
    const muc = new Map();
    for (const { o } of nguyHiem) {
      let best = null, bc = 1e9;
      for (const p of ranh) {
        const cost = khoangCach(p.x, p.y, o.x, o.y) + (p.vt === 'TD' ? 12 : 0);
        if (cost < bc) { bc = cost; best = p; }
      }
      if (!best) break;
      ranh.splice(ranh.indexOf(best), 1);
      muc.set(best, o);
    }
    km.muc = muc;
  }

  /* ---------- AI ---------- */
  function diToi(p, x, y, nhanh, tocDo) {
    const k = khoangCach(p.x, p.y, x, y);
    if (k < 0.25) { p.mx = p.my = 0; return; }
    p.mx = (x - p.x) / k; p.my = (y - p.y) / k;
    p.tocDoMong = (tocDo || 1) * Math.min(1, k / 1.6 + 0.15);
    p.chayNhanh = !!nhanh && k > 3;
  }

  function aiThuMon(t, p, dt) {
    const d = t.doi[p.doi]; const ai = d.aiTM; const b = t.bong;
    const gx = khungNha(t, p.doi); const h = d.huong;
    p.chayNhanh = false;
    if (b.chu === p) {
      // Ôm bóng: chờ một chút rồi phát bóng
      p.mx = p.my = 0;
      if (d.laNguoi && t.dieuKhien === p) return;   // người chơi tự xử lý
      p.giuBong += dt;
      if (p.giuBong > 1.0 + t.rng() * 0.6) {
        const nn = chonNguoiNhan(t, p, h, 0, 'ngan');
        if (nn) chuyen(t, p, nn.r, khoangCach(p.x, p.y, nn.r.x, nn.r.y) > 18 ? 'bong' : 'ngan', ai.saiSoChuyen);
        else { p.fx = h; p.fy = 0; daBong(t, p); b.vx = h * 20; b.vy = (t.rng() - 0.5) * 6; b.vz = 9; }
      }
      return;
    }
    // Có cú sút đang bay về khung thành?
    let cat = null;
    if (!b.chu && (b.vx * -h) > 6) {
      const tg = (gx - b.x) / b.vx;
      if (tg > 0 && tg < 1.8) {
        const yc = b.y + b.vy * tg;
        if (Math.abs(yc - t.W / 2) < t.G / 2 + 1.5) cat = { y: yc, tg };
      }
    }
    if (t.phatDen && t.phatDen.doi !== p.doi) {
      // Phạt đền: đoán hướng
      if (!cat) { diToi(p, gx + h * 0.3, t.W / 2); p.mx *= 0.2; p.my *= 0.2; return; }
      let doan = t.phatDen.doan;
      if (d.laNguoi && t.phatDen.doanNguoi !== undefined) doan = t.phatDen.doanNguoi;
      cat.y = t.W / 2 + doan * (t.G / 2 - 0.5);
      p.phanUng = 1;
    }
    if (cat) {
      p.phanUng += dt;
      if (p.phanUng < ai.tmPhanXa) { p.mx = p.my = 0; return; }
      const tx = gx + h * 0.5, ty = kep(cat.y, t.W / 2 - t.G / 2 - 0.4, t.W / 2 + t.G / 2 + 0.4);
      const k = khoangCach(p.x, p.y, tx, ty);
      const v = (CB.TM_TOC_DO_BAY + p.cs.thu * CB.TM_TOC_DO_THEO_THU) * ai.tmTocDo;
      if (k > 0.05) {
        p.vx = (tx - p.x) / k * Math.min(v, k / dt);
        p.vy = (ty - p.y) / k * Math.min(v, k / dt);
      }
      p.mx = p.my = 0; p.bay = Math.max(p.bay, 0.15); p.bayHuong = Math.sign(ty - p.y) || 0;
      p.dangBay = true;
      return;
    }
    p.phanUng = 0; p.dangBay = false;
    // Bóng lăn trong vòng cấm và mình là người tới sớm nhất → lao ra
    if (!b.chu && VD.trongVongCam(t, b.x, b.y, p.doi)) {
      const toi = diemChan(t, p);
      let ganNhat = true;
      for (const q of t.cauThu) if (q !== p && q.slot > 0 && diemChan(t, q).t < toi.t - 0.15) { ganNhat = false; break; }
      if (ganNhat) { diToi(p, toi.x, toi.y, true); return; }
    }
    // Đứng chắn góc
    const kcBong = khoangCach(b.x, b.y, gx, t.W / 2);
    const ra = kcBong < 20 ? kep((20 - kcBong) * 0.12, 0, 1.8) : 0;
    let tx = gx + h * (0.8 + ra);
    let ty = t.W / 2 + (b.y - t.W / 2) * (0.25 + ra * 0.06);
    ty = kep(ty, t.W / 2 - t.G / 2 + 0.3, t.W / 2 + t.G / 2 - 0.3);
    diToi(p, tx, ty, false, 0.8);
  }

  function aiCamBong(t, p, dt) {
    const d = t.doi[p.doi]; const ai = d.ai;
    const gx = khungDich(t, p.doi), gy = t.W / 2;
    const dGoal = khoangCach(p.x, p.y, gx, gy);
    p.aiHen -= dt;
    // Bị áp sát?
    let gan = 99, nguoiGan = null;
    for (const o of t.doi[1 - p.doi].cauThu) {
      const k = khoangCach(p.x, p.y, o.x, o.y);
      if (k < gan) { gan = k; nguoiGan = o; }
    }
    // Vừa đoạt bóng bật ra gần khung thành → dứt điểm ngay không chần chừ
    const boi = t.batRa && t.batRa.doi === p.doi && t.thoiGian - t.batRa.tg < 2.5;
    if (boi && dGoal < 14 && t.trangThai === 'dangDa' && !p.daBoi) { p.aiHen = 0; p.daBoi = true; }
    if (p.aiHen <= 0 && t.trangThai === 'dangDa') {
      p.aiHen = ai.phanXa * (0.7 + t.rng() * 0.6);
      if (boi && dGoal < 14) {
        const tm = t.doi[1 - p.doi].cauThu[0];
        sut(t, p, 0.75, gy + (tm.y > gy ? -1 : 1) * (t.G / 2 - 0.5), ai.saiSoSut);
        return;
      }
      if (t.datBongMien && p.mien > 0) {
        // Đá phạt / ném biên / phạt góc: chuyền đi
        const kieu = t.kieuDatBong === 'phatGoc' ? 'bong' : 'ngan';
        let nn = chonNguoiNhan(t, p, kieu === 'bong' ? (gx - p.x) : d.huong, kieu === 'bong' ? (gy - p.y) : 0, kieu === 'bong' ? 'khe' : 'ngan');
        if (!nn) nn = chonNguoiNhan(t, p, 0, 0, 'ngan');
        if (nn) chuyen(t, p, nn.r, kieu === 'bong' || khoangCach(p.x, p.y, nn.r.x, nn.r.y) > 22 ? 'bong' : 'ngan', ai.saiSoChuyen);
        return;
      }
      const tamSut = ai.tamSut * (0.7 + 0.3 * p.cs.sut / 100);
      const lech = Math.abs(p.y - gy);
      if (dGoal < tamSut && lech < dGoal * 0.95 + 2) {
        // Quyết định sút theo xG: AI mạnh kiên nhẫn chờ cơ hội tốt, AI yếu sút bừa hơn
        const xg = VD.xG(t, p.doi, p.x, p.y);
        const nguong = 0.04 + 0.08 * ai.s;
        let tile = kep((xg - nguong) * 2.0 + 0.03, 0.01, 0.75);
        if (gan < 2) tile += 0.12;                 // bị áp sát sát người: sút luôn kẻo mất bóng
        if (t.rng() < tile) {
          // Ngắm góc xa thủ môn
          const tm = t.doi[1 - p.doi].cauThu[0];
          const ben = tm.y > gy ? -1 : 1;
          const ngam = gy + ben * (t.G / 2 - 0.35) * (0.45 + t.rng() * 0.55);
          let luc = kep(0.5 + dGoal / 40 + t.rng() * 0.3, 0.45, 0.95);
          // AI mạnh biết sút đặt lòng khi gần, lốp khi thủ môn lao ra
          if (dGoal < 15 && t.rng() < 0.15 + 0.35 * ai.s) luc = 0.35;
          sut(t, p, luc, ngam, ai.saiSoSut);
          return;
        }
      }
      if (gan < 2.6 && t.rng() < 0.45 + ai.s * 0.4) {
        const nn = chonNguoiNhan(t, p, undefined, undefined, 'ngan');
        if (nn && nn.diem > -10) { chuyen(t, p, nn.r, 'ngan', ai.saiSoChuyen); return; }
      }
      if (t.rng() < 0.12 + ai.s * 0.12) {
        const kieu = t.rng() < 0.4 ? 'khe' : 'ngan';
        const nn = chonNguoiNhan(t, p, undefined, undefined, kieu);
        if (nn && nn.diem > 8 && (nn.r.x - p.x) * d.huong > 2) { chuyen(t, p, nn.r, kieu, ai.saiSoChuyen); return; }
      }
      // Ở vùng tạt và có đồng đội trong vòng cấm → tạt bóng
      const rTat = timNguoiTat(t, p);
      if (rTat && t.rng() < 0.18 + 0.22 * ai.s) { chuyen(t, p, rTat, 'bong', ai.saiSoChuyen * 0.6, { luc: 0.6, tat: true }); suKien(t, 'tat', { doi: p.doi, ten: p.ten }); return; }
      // Bị áp sát sát người: AI mạnh có thể lắc người thoát pressing
      if (nguoiGan && gan < 2.2 && (p.hoiLac || 0) <= 0 && t.rng() < 0.3 * ai.s) {
        const ax = (p.x - nguoiGan.x) / gan, ay = (p.y - nguoiGan.y) / gan;
        const ben = t.rng() < 0.5 ? 1 : -1;
        let hx2 = -ay * ben + d.huong * 0.5, hy2 = ax * ben;
        const nn = Math.hypot(hx2, hy2) || 1; hx2 /= nn; hy2 /= nn;
        batDauLac(t, p, hx2, hy2); p.aiHuong = [hx2, hy2];
        return;
      }
      // Dẫn bóng: hướng về khung thành, né người gần nhất
      let hx = (gx - p.x) / dGoal, hy = (gy - p.y) / dGoal;
      if (nguoiGan && gan < 6) {
        const ax = (p.x - nguoiGan.x) / gan, ay = (p.y - nguoiGan.y) / gan;
        const w = (6 - gan) / 6 * 1.3;
        hx += ax * w * 0.4; hy += ay * w;
      }
      hy += (t.rng() - 0.5) * 0.5;
      const n = Math.hypot(hx, hy); p.aiHuong = [hx / n, hy / n];
      p.aiNhanh = t.rng() < ai.tangTocAI;
    }
    if (p.mien > 0 && t.datBongMien) { p.mx = p.my = 0; return; }
    const h = p.aiHuong || [d.huong, 0];
    p.mx = h[0]; p.my = h[1]; p.tocDoMong = 0.95; p.chayNhanh = p.aiNhanh && p.theLuc > 25;
    // tránh chạy ra biên
    if (p.y < 2 && p.my < 0) p.my = 0.3;
    if (p.y > t.W - 2 && p.my > 0) p.my = -0.3;
  }

  function aiCauThu(t, p, dt, vaiTro) {
    const d = t.doi[p.doi]; const ai = d.ai; const b = t.bong;
    if (p.nga > 0 || p.truot) { p.mx = p.my = 0; return; }
    if (b.chu === p) { aiCamBong(t, p, dt); return; }
    const doiCoBong = b.chu ? b.chu.doi === p.doi : t.chamCuoi === p.doi;
    p.chayNhanh = false; p.tocDoMong = 1;

    if (vaiTro === 'duoi') {
      // Lao tới điểm đón bóng
      const toi = p._toi || diemChan(t, p);
      diToi(p, toi.x, toi.y, true);
      return;
    }
    if (vaiTro === 'ep1' && b.chu) {
      const o = b.chu;
      const gx = khungNha(t, p.doi);
      // đứng giữa người cầm bóng và khung thành
      const k = khoangCach(o.x, o.y, gx, t.W / 2) || 1;
      const tx = o.x + (gx - o.x) / k * 0.9, ty = o.y + (t.W / 2 - o.y) / k * 0.9;
      diToi(p, tx, ty, t.rng() < ai.tangTocAI + 0.3);
      p.aiHen -= dt;
      if (p.aiHen <= 0) {
        p.aiHen = ai.phanXa * (0.7 + t.rng() * 0.6);
        if (o.mien <= 0 && khoangCach(p.x, p.y, o.x, o.y) < 1.6 && t.rng() < ai.tranhBong) tacBong(t, p, o);
      }
      return;
    }
    if (vaiTro === 'ep2' && b.chu) {
      const o = b.chu; const gx = khungNha(t, p.doi);
      const tx = lerp(o.x, gx, 0.25), ty = lerp(o.y, t.W / 2, 0.3);
      diToi(p, tx, ty, false);
      return;
    }
    // Đá bồi: bóng vừa bật ra sau cứu thua / cột → tiền đạo, tiền vệ gần khung thành lao vào điểm nóng
    if (t.batRa && !b.chu && t.batRa.doi === p.doi && t.thoiGian - t.batRa.tg < 1.8 && p.vt !== 'HV') {
      const gx = khungDich(t, p.doi);
      if (khoangCach(p.x, p.y, gx, t.W / 2) < 26) {
        const toi = diemChan(t, p);
        const kb = khoangCach(toi.x, toi.y, gx, t.W / 2);
        const tx = kb < 18 ? toi.x : gx - d.huong * 6, ty = kb < 18 ? toi.y : t.W / 2 + (p.y > t.W / 2 ? 2.5 : -2.5);
        p.vaiChay = 'doBoi';
        diToi(p, tx, ty, true);
        return;
      }
    }
    // Chuyền xong chạy tiếp (phối hợp bật tường)
    if (doiCoBong && p.chayTiep && p.chayTiep.hen > 0) {
      p.vaiChay = 'chayTiep';
      diToi(p, p.chayTiep.x, p.chayTiep.y, true);
      return;
    }
    if (!doiCoBong) p.chayTiep = null;
    // Đứng theo sơ đồ
    let [tx, ty] = viTriSoDo(t, p, doiCoBong);
    let chayGap = false;
    const m = doiCoBong && t.cc[p.doi].muc ? t.cc[p.doi].muc.get(p) : null;
    p.vaiChay = m ? m.vai : null;
    if (m) {
      // Chạy chỗ thông minh: đội người chơi dùng hết, đội máy dùng nhiều hơn khi mạnh hơn
      const w = d.laNguoi ? 1 : CB.CHAY_CHO_AI[0] + CB.CHAY_CHO_AI[1] * Math.min(1, ai.s);
      tx = lerp(tx, m.x, w); ty = lerp(ty, m.y, w);
      chayGap = VAI_CHAY[m.vai].tc && khoangCach(p.x, p.y, tx, ty) > 3;
    } else if (doiCoBong) {
      // Tiền đạo chạy chỗ: tìm khoảng trống tránh hậu vệ gần nhất
      if (p.vt === 'TD' || p.vt === 'TV') {
        let gan = 99, o2 = null;
        for (const o of t.doi[1 - p.doi].cauThu) {
          const k = khoangCach(tx, ty, o.x, o.y);
          if (k < gan) { gan = k; o2 = o; }
        }
        if (o2 && gan < 4) ty += (ty > o2.y ? 1 : -1) * (4 - gan);
      }
    } else {
      // Kèm người theo phân công: đứng chắn phía khung thành của cầu thủ mình kèm
      const o2 = t.km[p.doi].muc ? t.km[p.doi].muc.get(p) : null;
      if (o2) {
        const gx = khungNha(t, p.doi);
        const kg = khoangCach(o2.x, o2.y, gx, t.W / 2) || 1;
        const lui = 1.4 + Math.min(2.5, kg * 0.06);             // đứng lùi về phía khung thành 1,5–4m
        const mx = o2.x + (gx - o2.x) / kg * lui + o2.vx * 0.25, my = o2.y + (t.W / 2 - o2.y) / kg * lui + o2.vy * 0.25;
        // càng gần khung thành nhà càng phải kèm chặt
        const nguyHiem = kep(1.2 - kg / 40, 0.3, 1);
        const w = kep((d.laNguoi ? CB.KEM_DONG_DOI : ai.kem) * (0.6 + 0.6 * nguyHiem), 0, 1);
        tx = lerp(tx, mx, w); ty = lerp(ty, my, w);
        if (w > 0.4 && khoangCach(p.x, p.y, tx, ty) > 4) chayGap = true;
      }
    }
    // Khi đối phương đặt bóng: giữ khoảng cách
    if (t.datBongMien && b.chu && b.chu.doi !== p.doi) {
      const k = khoangCach(tx, ty, b.x, b.y);
      if (k < 6) { tx = b.x + (tx - b.x) / (k || 1) * 6; ty = b.y + (ty - b.y) / (k || 1) * 6; }
    }
    tx = kep(tx, 0.5, t.L - 0.5); ty = kep(ty, 0.5, t.W - 0.5);
    const xa = khoangCach(p.x, p.y, tx, ty);
    diToi(p, tx, ty, chayGap || (xa > 10 && t.rng() < 0.5), chayGap ? 1 : 0.9);
  }

  // Gán vai trò cho từng cầu thủ trong mỗi đội
  function phanVaiTro(t) {
    const b = t.bong;
    const vai = new Map();
    for (const d of t.doi) {
      const ds = d.cauThu.filter((p) => p.slot > 0 && p.nga <= 0 && !p.truot);
      if (!b.chu) {
        // Đội đang phòng ngự cần thời gian phản xạ trước khi lao ra cắt đường chuyền
        const treP = d.laNguoi ? 0.12 : d.ai.phanXa * 1.1 + 0.08;
        if (t.nguoiNhan && t.doiChuyen !== d.i && t.thoiGian - (t.lucChuyen || 0) < treP) continue;
        // Bóng tự do: người đến sớm nhất của đội đuổi theo (người được chuyền tới được ưu tiên)
        let best = null, bt = 1e9;
        for (const p of ds) {
          const toi = diemChan(t, p);
          p._toi = toi;
          let tt = toi.t;
          if (t.nguoiNhan === p) tt -= 0.6;
          if (tt < bt) { bt = tt; best = p; }
        }
        if (best) vai.set(best, 'duoi');
      } else if (b.chu.doi !== d.i) {
        // Đối phương cầm bóng: 1–2 người áp sát
        const sx = ds.slice().sort((a, c) => khoangCach(a.x, a.y, b.x, b.y) - khoangCach(c.x, c.y, b.x, b.y));
        let soEp = d.ai.soNguoiPressing;
        // Đội người chơi: 1 đồng đội tự bọc lót (giữ nút Pressing hoặc mức Dễ thì lao vào tranh bóng)
        const epManh = d.laNguoi && (t.goiPressing || t.doKho === 'de');
        if (d.laNguoi) soEp = 1;
        let k = 0;
        for (const p of sx) {
          if (k >= soEp) break;
          if (d.laNguoi && p === t.dieuKhien) continue;
          vai.set(p, d.laNguoi ? (epManh ? 'ep1' : 'ep2') : (k === 0 ? 'ep1' : 'ep2'));
          k++;
        }
      }
    }
    return vai;
  }

  /* ---------- Cập nhật một bước ---------- */
  VD.capNhatTran = function (t, dt, nhap) {
    nhap = nhap || {};
    t.thoiGian += dt;
    const b = t.bong;
    if (t.trangThai === 'ketThuc' || t.trangThai === 'nghiHiep') { luuNhap(t, nhap); return; }
    // ---- Loạt sút luân lưu ----
    if (t.trangThai === 'luanLuuCho') {
      t.hen -= dt;
      if (t.hen <= 0) tiepLuanLuu(t);
      luuNhap(t, nhap); return;
    }
    if (t.luanLuu && t.trangThai === 'dangDa') {
      const ll = t.luanLuu, b = t.bong;
      ll.tg += dt;
      t.duDoan = duDoanBong(t, 0.1, 22);
      vatLyBong(t, dt, false);
      if (t.trangThai === 'dangDa') {
        const tm = t.doi[1 - ll.dangSut].cauThu[0];
        aiThuMon(t, tm, dt); diChuyen(t, tm, dt);
        nhanBong(t, dt);
        if (b.chu || ll.tg > 2.6 || (Math.hypot(b.vx, b.vy) < 1 && b.z < 0.2 && ll.tg > 0.6)) ketQuaCu(t, false);
      }
      luuNhap(t, nhap); return;
    }

    if (t.trangThai === 'banThang') {
      t.hen -= dt;
      vatLyBong(t, dt, true);
      for (const p of t.cauThu) {
        const ghi = p.doi === t.doiVuaGhi;
        if (ghi && p.slot > 0) diToi(p, t.L / 2 + (p.doi === 0 ? 8 : -8), t.W * 0.3 + p.slot * 2, false, 0.7);
        else { p.mx = p.my = 0; }
        diChuyen(t, p, dt);
      }
      if (t.hen <= 0) batDauGiaoBong(t, 1 - t.doiVuaGhi);
      luuNhap(t, nhap);
      return;
    }

    if (t.trangThai === 'giaoBong' || t.trangThai === 'datBong') {
      t.hen -= dt;
      // Đứng yên, chỉ cho người chơi xoay hướng nhìn
      if (t.hen <= 0) t.trangThai = 'dangDa';
      luuNhap(t, nhap);
      if (b.chu) ganBongVaoChan(t);
      return;
    }

    if (t.trangThai === 'phatDen') {
      t.hen -= dt;
      if (t.doi[0].laNguoi) xuLyNguoiChoi(t, dt, nhap);
      const pd = t.phatDen;
      if (pd && t.trangThai === 'phatDen' && !(pd.doi === 0 && t.doi[0].laNguoi)) {
        pd.hen -= dt;
        if (pd.hen <= 0) {
          const p = pd.nguoiSut; const ai = t.doi[p.doi].ai;
          const ben = t.rng() < 0.5 ? -1 : 1;
          const ngam = t.W / 2 + ben * (t.G / 2 - 0.4) * (0.5 + t.rng() * 0.5);
          sut(t, p, 0.65 + t.rng() * 0.3, ngam, ai.saiSoSut * 0.5);
          p.mien = 0; t.trangThai = 'dangDa';
          if (t.doi[0].laNguoi && pd.doi === 1) t.dieuKhien = gauNhatBong(t, 0, true);
        }
      }
      if (b.chu) ganBongVaoChan(t);
      luuNhap(t, nhap);
      return;
    }

    /* ----- Đang đá ----- */
    t.duDoan = duDoanBong(t, 0.1, 22);
    if (t.doi[0].laNguoi) xuLyNguoiChoi(t, dt, nhap);
    const vai = phanVaiTro(t);
    tinhChayCho(t, 0); tinhChayCho(t, 1);
    tinhKemNguoi(t, 0); tinhKemNguoi(t, 1);
    for (const p of t.cauThu) {
      if (p.doi === 0 && t.doi[0].laNguoi && p === t.dieuKhien) continue;
      if (p.slot === 0) aiThuMon(t, p, dt);
      else aiCauThu(t, p, dt, vai.get(p));
    }
    for (const p of t.cauThu) diChuyen(t, p, dt);
    tachNhau(t);
    if (b.chu) ganBongVaoChan(t);
    else vatLyBong(t, dt, false);
    if (t.datBongMien && b.chu && b.chu.mien <= 0 && !b.chu.camTay) t.datBongMien = false;
    if (t.trangThai === 'dangDa') {
      nhanBong(t, dt);
      cuopBongChamThan(t, dt);
      if (t.phatDen && t.bong.chu) t.phatDen = null;
    }
    // Thống kê kiểm soát bóng
    if (b.chu) t.thongKe.kiemSoat[b.chu.doi] += dt;
    // Thế trận: nghiêng về đội đang cầm bóng ở phần sân đối phương, nguội dần về 0
    if (b.chu) {
      const tien = t.doi[b.chu.doi].huong > 0 ? b.x / t.L : 1 - b.x / t.L;
      if (tien > 0.5) t.theTran += (b.chu.doi === 0 ? 1 : -1) * (tien - 0.5) * 0.25 * dt;
    }
    t.theTran = kep(t.theTran * Math.exp(-0.06 * dt), -1, 1);
    if (t.dangSut) { t.dangSut.tg = (t.dangSut.tg || 0) + dt; if (t.dangSut.tg > 3) t.dangSut = null; }

    // Đồng hồ
    if (t.trangThai === 'dangDa') {
      t.dongHo += dt;
      if (t.dongHo >= t.thoiGianHiep * t.hiep) {
        if (t.hiep === 1) { t.trangThai = 'nghiHiep'; suKien(t, 'hetHiep1'); }
        else { t.trangThai = 'ketThuc'; suKien(t, 'ketThuc'); }
      }
    }
    luuNhap(t, nhap);
  };

  // Gọi sau giờ nghỉ giữa hiệp
  VD.tiepTucHiep2 = function (t) {
    if (t.trangThai !== 'nghiHiep') return;
    t.hiep = 2;
    for (const p of t.cauThu) p.theLuc = Math.min(100, p.theLuc + 35);
    batDauGiaoBong(t, 1);
  };

  VD.phutHienThi = function (t) {
    return Math.min(90, Math.floor(t.dongHo / (t.thoiGianHiep * 2) * 90));
  };

  /* ---------- Di chuyển cầu thủ ---------- */
  function diChuyen(t, p, dt) {
    if (p.khoa > 0) p.khoa -= dt;
    if (p.mien > 0 && p.mien < 50) p.mien -= dt;
    if (p.sutAnim > 0) p.sutAnim -= dt;
    if (p.chayTiep) { p.chayTiep.hen -= dt; if (p.chayTiep.hen <= 0) p.chayTiep = null; }
    if (p.lachNguoi > 0) p.lachNguoi -= dt;
    if (p.butToc > 0) p.butToc -= dt;
    if (p.hoiLac > 0) p.hoiLac -= dt;
    if (p.bay > 0) p.bay -= dt;
    if (p.truot) {
      const tr = p.truot;
      tr.t -= dt;
      const v = 9.5 * Math.min(1, tr.t / 0.2 + 0.3);
      p.vx = tr.dx * v; p.vy = tr.dy * v;
      if (tr.t <= 0) { p.truot = null; p.nga = 0.45; }
    } else if (p.nga > 0) {
      p.nga -= dt;
      p.vx *= Math.exp(-6 * dt); p.vy *= Math.exp(-6 * dt);
    } else if (p.dangBay) {
      // thủ môn bay người: vận tốc đã đặt trực tiếp trong aiThuMon
    } else {
      let sp = p.tocDoMax * (0.8 + 0.2 * p.theLuc / 100);
      const nhanh = p.chayNhanh && p.theLuc > 3;
      if (nhanh) sp *= CB.HE_SO_TANG_TOC;
      if (t.bong.chu === p) sp *= CB.HE_SO_DAN_BONG + p.cs.re * 0.0009;
      if (p.lachNguoi > 0) sp *= CB.LAC_NGUOI_TANG_TOC;
      if (p.butToc > 0) sp *= 1.12;
      if (t.trangThai === 'banThang') sp *= 0.6;
      const dvx = p.mx * sp * p.tocDoMong, dvy = p.my * sp * p.tocDoMong;
      const a = Math.min(1, dt * (t.bong.chu === p ? 6 : 8));
      p.vx += (dvx - p.vx) * a; p.vy += (dvy - p.vy) * a;
      const v = Math.hypot(p.vx, p.vy);
      if (nhanh && v > 1) p.theLuc = Math.max(0, p.theLuc - CB.TIEU_HAO_TANG_TOC * dt);
      else p.theLuc = Math.min(100, p.theLuc + CB.HOI_THE_LUC * (p.doi === 0 ? t.hoiTheLuc : 1) * dt);
    }
    p.x += p.vx * dt; p.y += p.vy * dt;
    p.x = kep(p.x, -2.5, t.L + 2.5); p.y = kep(p.y, -1.8, t.W + 1.8);
    const v = Math.hypot(p.vx, p.vy);
    if (v > 0.4 && !p.truot && !p.dangBay) { p.fx = p.vx / v; p.fy = p.vy / v; }
    p.chay += v * dt * 1.5;

    // Trượt chân: chạm bóng hoặc phạm lỗi
    if (p.truot && !p.truot.cham) {
      const b = t.bong;
      const kb = khoangCach(p.x + p.fx * 0.4, p.y + p.fy * 0.4, b.x, b.y);
      if (kb < 0.95 && b.z < 0.7 && !(b.chu && b.chu.doi === p.doi)) {
        p.truot.cham = true;
        const o = b.chu;
        if (o) { o.nga = 0.5; b.chu = null; }
        const a = Math.atan2(p.fy, p.fx) + (t.rng() - 0.5) * 0.8;
        b.vx = Math.cos(a) * 7.5; b.vy = Math.sin(a) * 7.5; b.vz = 1;
        t.chamCuoi = p.doi; t.chamCuoiNguoi = p; t.nguoiNhan = null; p.khoa = 0.2;
        suKien(t, 'tacBong', { doi: p.doi, thanhCong: true });
      } else if (b.chu && b.chu.doi !== p.doi && b.chu.mien <= 0) {
        const o = b.chu;
        if (khoangCach(p.x, p.y, o.x, o.y) < 0.8) {
          p.truot.cham = true;
          phamLoi(t, p, o);
        }
      }
    }
  }

  function tachNhau(t) {
    const ds = t.cauThu;
    for (let i = 0; i < ds.length; i++) {
      for (let j = i + 1; j < ds.length; j++) {
        const a = ds[i], c = ds[j];
        const dx = c.x - a.x, dy = c.y - a.y;
        const k = Math.hypot(dx, dy);
        if (k < 0.8 && k > 0.001) {
          const day = (0.8 - k) * 0.5;
          const ux = dx / k, uy = dy / k;
          a.x -= ux * day; a.y -= uy * day; c.x += ux * day; c.y += uy * day;
        }
      }
    }
  }

  /* ---------- Bóng ---------- */
  function ganBongVaoChan(t) {
    const b = t.bong, p = b.chu;
    if (p.camTay) { b.x = p.x + p.fx * 0.25; b.y = p.y + p.fy * 0.25; b.z = 1.0; }
    else {
      const nhip = 0.45 + 0.12 * Math.sin(p.chay * 2.2);
      b.x = p.x + p.fx * nhip; b.y = p.y + p.fy * nhip; b.z = 0;
    }
    b.vx = p.vx; b.vy = p.vy; b.vz = 0;
    b.xoay += Math.hypot(p.vx, p.vy) * 0.05;
  }

  function vatLyBong(t, dt, trongLuoi) {
    const b = t.bong;
    const ox = b.x, oy = b.y, oz = b.z;
    if (b.cong) { b.vx += b.cong.ax * dt; b.vy += b.cong.ay * dt; b.cong.t -= dt; if (b.cong.t <= 0 || b.z === 0 && Math.hypot(b.vx, b.vy) < 6) b.cong = null; }
    b.vz -= CB.TRONG_LUC * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.z <= 0) {
      b.z = 0;
      if (b.vz < -1.5) { b.vz = -b.vz * CB.DO_NAY; b.vx *= 0.86; b.vy *= 0.86; }
      else b.vz = 0;
    }
    const k = b.z < 0.05 ? CB.MA_SAT_LAN : CB.MA_SAT_KHONG_KHI;
    const f = Math.exp(-k * dt);
    b.vx *= f; b.vy *= f;
    if (b.z === 0 && Math.hypot(b.vx, b.vy) < 0.25) { b.vx = b.vy = 0; }
    b.xoay += Math.hypot(b.vx, b.vy) * dt * 3;

    if (trongLuoi) {
      // Bóng đã vào lưới: giữ trong lưới
      const sau = 1.4;
      if (b.x < 0) { if (b.x < -sau) { b.x = -sau; b.vx = -b.vx * 0.2; } }
      else if (b.x > t.L) { if (b.x > t.L + sau) { b.x = t.L + sau; b.vx = -b.vx * 0.2; } }
      const y0 = t.W / 2 - t.G / 2, y1 = t.W / 2 + t.G / 2;
      if ((b.x < 0 || b.x > t.L)) {
        if (b.y < y0 + 0.1) { b.y = y0 + 0.1; b.vy = Math.abs(b.vy) * 0.2; }
        if (b.y > y1 - 0.1) { b.y = y1 - 0.1; b.vy = -Math.abs(b.vy) * 0.2; }
        if (b.z > t.H - 0.1) { b.z = t.H - 0.1; b.vz = -Math.abs(b.vz) * 0.2; }
      }
      return;
    }

    // Qua vạch vôi cuối sân?
    for (const ben of [0, 1]) {
      const vach = ben === 0 ? 0 : t.L;
      const qua = ben === 0 ? (ox >= 0 && b.x < 0) : (ox <= t.L && b.x > t.L);
      if (!qua) continue;
      const tt = (vach - ox) / ((b.x - ox) || 1e-6);
      const yc = oy + (b.y - oy) * tt, zc = oz + (b.z - oz) * tt;
      const y0 = t.W / 2 - t.G / 2, y1 = t.W / 2 + t.G / 2;
      const dCot = Math.min(Math.abs(yc - y0), Math.abs(yc - y1));
      if (dCot < 0.18 && zc < t.H + 0.1) {
        // Trúng cột dọc
        b.x = vach + (ben === 0 ? 0.15 : -0.15); b.vx = -b.vx * 0.55; b.vy += (t.rng() - 0.5) * 4;
        t.batRa = { tg: t.thoiGian, doi: ben === 0 ? 1 : 0 };
        suKien(t, 'cotDoc');
        return;
      }
      if (yc > y0 && yc < y1 && Math.abs(zc - t.H) < 0.14) {
        b.x = vach + (ben === 0 ? 0.15 : -0.15); b.vx = -b.vx * 0.5; b.vz = -Math.abs(b.vz) - 1;
        t.batRa = { tg: t.thoiGian, doi: ben === 0 ? 1 : 0 };
        suKien(t, 'xaNgang');
        return;
      }
      if (yc > y0 && yc < y1 && zc < t.H) { banThang(t, ben === 0 ? 1 : 0); return; }
      // Ra ngoài biên ngang
      const doiThu = ben === 0 ? 0 : 1;     // đội phòng ngự khung thành bên này
      if (t.chamCuoi === doiThu) datBong(t, 1 - doiThu, ben === 0 ? 0.5 : t.L - 0.5, yc < t.W / 2 ? 0.5 : t.W - 0.5, 'phatGoc');
      else datBong(t, doiThu, ben === 0 ? 4 : t.L - 4, t.W / 2, 'phatBong');
      return;
    }
    // Ra biên dọc
    if (b.y < -0.2 || b.y > t.W + 0.2) {
      const doi = t.chamCuoi === 0 ? 1 : 0;
      datBong(t, doi, b.x, b.y < 0 ? 0 : t.W, 'nemBien');
    }
  }

  function banThang(t, doiGhi) {
    if (t.luanLuu) { ketQuaCu(t, true); return; }
    const d = t.doi[doiGhi];
    d.banThang++;
    let nguoi = t.chamCuoiNguoi;
    const phanLuoi = nguoi && nguoi.doi !== doiGhi;
    const kc = t.dangSut ? t.dangSut.kc : (nguoi ? khoangCach(nguoi.x, nguoi.y, khungDich(t, doiGhi), t.W / 2) : 0);
    if (nguoi && !phanLuoi) { nguoi.banTrongTran++; nguoi.tk.ban++; }
    const ghi = { doi: doiGhi, ten: nguoi ? nguoi.ten : '?', id: nguoi && nguoi.ref ? nguoi.ref.id : null, phut: Math.max(1, VD.phutHienThi(t)), phanLuoi, kc, motCham: !!(t.dangSut && t.dangSut.motCham) };
    // Kiến tạo: người chuyền cuối cho người ghi bàn trong vòng 10 giây
    if (nguoi && !phanLuoi && nguoi.kienTaoBoi && nguoi.kienTaoBoi.doi === doiGhi && t.thoiGian - nguoi.lucKienTao < 10) {
      const kt = nguoi.kienTaoBoi; kt.tk.kienTao++;
      ghi.kienTao = kt.ten; ghi.kienTaoId = kt.ref ? kt.ref.id : null;
    }
    t.ghiBan.push(ghi);
    t.doiVuaGhi = doiGhi;
    t.trangThai = 'banThang'; t.hen = CB.THOI_GIAN_AN_MUNG;
    t.dangSut = null; t.sac = -1; t.phatDen = null;
    suKien(t, 'banThang', ghi);
    t.theTran += doiGhi === 0 ? 0.3 : -0.3;
  }

  /* ---------- Khống chế bóng ---------- */
  function nhanBong(t, dt) {
    const b = t.bong;
    if (b.chu) return;
    let best = null, bd = 1e9;
    const vb = Math.hypot(b.vx, b.vy);
    for (const p of t.cauThu) {
      if (p.khoa > 0 || p.nga > 0 || p.truot) continue;
      const k = khoangCach(p.x, p.y, b.x, b.y);
      const laTM = p.slot === 0 && VD.trongVongCam(t, p.x, p.y, p.doi);
      const tam = laTM ? CB.TM_TAM_VOI + p.cs.thu * CB.TM_TAM_VOI_THEO_THU + (p.dangBay ? 0.25 : 0) : CB.BAN_KINH_NHAN_BONG;
      const cao = laTM ? t.H + 0.3 : 1.8;
      // bóng bay cao lệch xa người thủ môn (góc chữ A) thì không với tới
      const voiDuoc = !laTM || b.z < 1.7 || k < tam * 0.55;
      if (k < tam && b.z < cao && voiDuoc && k < bd) { bd = k; best = p; }
    }
    if (!best) return;
    const p = best;
    const laTM = p.slot === 0 && VD.trongVongCam(t, p.x, p.y, p.doi);
    const vTuongDoi = Math.hypot(b.vx - p.vx, b.vy - p.vy);
    if (laTM) {
      // Thủ môn: bắt dính hoặc đẩy ra
      const nguong = 13 + p.cs.thu * 0.14;
      const huongVe = (b.vx * t.doi[p.doi].huong) < 0;   // bóng đang bay về khung thành nhà
      if (huongVe && vTuongDoi > nguong && t.rng() > p.cs.thu / 140) {
        const h = t.doi[p.doi].huong;
        b.vx = h * (4 + t.rng() * 5); b.vy = (t.rng() - 0.5) * 14 + (b.y > t.W / 2 ? 3 : -3); b.vz = 3 + t.rng() * 3;
        t.chamCuoi = p.doi; t.chamCuoiNguoi = p; p.khoa = 0.5; t.nguoiNhan = null;
        p.tk.cuu++;
        t.batRa = { tg: t.thoiGian, doi: 1 - p.doi };      // bóng bật ra: đội tấn công có cơ hội đá bồi
        suKien(t, 'cuuThua', { doi: p.doi, ten: p.ten });
        t.dangSut = null; t.phatDen = null;
        return;
      }
      const laSut = !!t.dangSut && t.dangSut.doi !== p.doi;
      ganChu(t, p); p.camTay = true; p.giuBong = 0; p.mien = 99; p.dangBay = false;
      t.datBongMien = true; t.kieuDatBong = 'tm';
      for (const q of t.cauThu) if (q.doi !== p.doi && khoangCach(q.x, q.y, p.x, p.y) < 4) { const k = khoangCach(q.x, q.y, p.x, p.y) || 1; q.x = p.x + (q.x - p.x) / k * 4; q.y = p.y + (q.y - p.y) / k * 4; }
      if (laSut) { p.tk.cuu++; suKien(t, 'batBong', { doi: p.doi, ten: p.ten }); }
      return;
    }
    // Bóng bổng tới cầu thủ tấn công gần khung thành: đánh đầu / vô lê ngay (người chơi: đã bấm Sút trước)
    if (b.z > 0.55 && b.z < 2.5 && t.chamCuoi === p.doi) {
      const gx2 = khungDich(t, p.doi);
      if (khoangCach(p.x, p.y, gx2, t.W / 2) < 15) {
        const dp = t.doi[p.doi];
        const muon = dp.laNguoi && p === t.dieuKhien ? t.sacLoai === 'b' : (!dp.laNguoi || p !== t.dieuKhien) && !dp.laNguoi && t.rng() < 0.35 + 0.5 * dp.ai.s;
        if (muon) {
          // Tranh chấp trên không: hậu vệ đứng sát có thể nhảy lên phá bóng trước
          let hv = null, kh = 1.4;
          for (const q of t.doi[1 - p.doi].cauThu) { const kq = khoangCach(q.x, q.y, p.x, p.y); if (q.slot > 0 && kq < kh) { kh = kq; hv = q; } }
          if (hv && t.rng() < 0.3 + (hv.cs.thu - p.cs.sut) / 200 + (t.doi[hv.doi].laNguoi ? 0.1 : t.doi[hv.doi].ai.s * 0.15)) {
            const h = t.doi[hv.doi].huong;
            b.vx = h * (7 + t.rng() * 5); b.vy = (t.rng() - 0.5) * 12; b.vz = 4 + t.rng() * 3;
            t.chamCuoi = hv.doi; t.chamCuoiNguoi = hv; hv.khoa = 0.3; p.khoa = 0.3; t.nguoiNhan = null;
            suKien(t, 'phaBong', { doi: hv.doi, ten: hv.ten });
            return;
          }
          dutDiemTrenKhong(t, p); return;
        }
      }
    }
    // Ngay sau khi chuyền: người áp sát chỉ chặn được nếu thật sự đứng chắn TRƯỚC đường bóng
    if (t.nguoiNhan && t.doiChuyen !== p.doi && t.thoiGian - (t.lucChuyen || 0) < 0.2) {
      const vb2 = Math.hypot(b.vx, b.vy) || 1, ux = b.vx / vb2, uy = b.vy / vb2;
      const truoc = (p.x - b.x) * ux + (p.y - b.y) * uy, ngang = Math.abs((p.x - b.x) * uy - (p.y - b.y) * ux);
      if (truoc < -0.1 || ngang > 0.6) { p.khoa = 0.15; return; }
    }
    // Cắt đường chuyền của đối phương: bóng lăn nhanh qua chân không phải lúc nào cũng chặn được
    if (t.nguoiNhan && t.doiChuyen !== p.doi && t.daThuCat && !t.daThuCat.has(p) && vTuongDoi > 8) {
      t.daThuCat.add(p);
      const dp = t.doi[p.doi];
      const tile = dp.laNguoi ? (p === t.dieuKhien ? 0.95 : 0.75) : 0.45 + dp.ai.s * 0.4;
      if (t.rng() > tile) { p.khoa = 0.3; return; }
    }
    // Cầu thủ thường: bóng quá nhanh thì có thể bật ra
    const nguong = 17 + p.cs.re * 0.1;
    if (vTuongDoi > nguong && t.rng() > 0.35) {
      b.vx = -b.vx * 0.25 + (t.rng() - 0.5) * 6; b.vy = -b.vy * 0.25 + (t.rng() - 0.5) * 6; b.vz = 1.5 + t.rng() * 2;
      t.chamCuoi = p.doi; t.chamCuoiNguoi = p; p.khoa = 0.3;
      suKien(t, 'chanBong', { doi: p.doi });
      t.dangSut = null;
      return;
    }
    ganChu(t, p); p.camTay = false;
    if (t.phatDen) t.phatDen = null;
  }

  function cuopBongChamThan(t, dt) {
    const b = t.bong; const o = b.chu;
    if (!o || o.mien > 0 || o.camTay || o.lachNguoi > 0) return;
    for (const q of t.doi[1 - o.doi].cauThu) {
      if (q.nga > 0 || q.truot || q.slot === 0) continue;
      const k = khoangCach(q.x, q.y, b.x, b.y);
      if (k > 0.85) continue;
      const d = t.doi[q.doi];
      let heSo;
      if (d.laNguoi) heSo = q === t.dieuKhien ? 1.0 : 0.5;
      else heSo = d.ai.camCuop;
      if (!d.laNguoi && t.doi[o.doi].laNguoi && t.doKho === 'de') heSo *= 0.6;
      // người chơi cướp bóng của AI yếu dễ hơn, AI mạnh giữ bóng chắc hơn
      if (d.laNguoi && !t.doi[o.doi].laNguoi) heSo *= 1.7 - t.doi[o.doi].ai.s;
      const tile = CB.CHAM_THAN_CUOP_BONG * heSo * kep(0.6 + (q.cs.thu - o.cs.re) / 100, 0.2, 1.5);
      if (t.rng() < tile * dt) {
        o.nga = 0.25;
        b.chu = null;
        ganChu(t, q);
        q.tk.tac++;
        suKien(t, 'cuopBong', { doi: q.doi });
        return;
      }
    }
  }

  /* ---------- Chấm điểm cầu thủ sau trận (thang 3–10, kiểu báo thể thao) ---------- */
  VD.diemCauThu = function (t, p) {
    const k = p.tk, ta = t.doi[p.doi].banThang, dich = t.doi[1 - p.doi].banThang;
    let d = 6.0 + k.ban * 1.1 + k.kienTao * 0.8 + k.chuyenTrung * 0.035 - (k.chuyen - k.chuyenTrung) * 0.08
      + k.trung * 0.15 + k.tac * 0.18 + k.lac * 0.1 + k.cuu * 0.45;
    if (p.slot === 0) d -= dich * 0.35; else if (p.vt === 'HV') d -= dich * 0.15;
    if (ta > dich) d += 0.4; else if (ta < dich) d -= 0.3;
    return Math.round(kep(d, 3, 10) * 10) / 10;
  };
  VD.bangDiem = function (t) {
    const ds = t.cauThu.map((p) => ({ id: p.ref ? p.ref.id : null, ten: p.ten, so: p.so, vt: p.vt, doi: p.doi, diem: VD.diemCauThu(t, p), ban: p.tk.ban, kt: p.tk.kienTao }));
    const motm = ds.slice().sort((a, b) => b.diem - a.diem)[0];
    return { ds, motm };
  };

  /* ---------- LOẠT SÚT LUÂN LƯU (cúp hoà sau 2 hiệp) ----------
   * 5 lượt mỗi đội, đội người chơi sút trước; hoà thì đá từng cặp tới khi phân thắng bại.
   * Người chơi tự sút (lên/xuống chọn góc, giữ & thả Sút) và tự bắt (lên/xuống đoán hướng). */
  VD.batDauLuanLuu = function (t) {
    const thuTu = (d) => d.cauThu.filter((p) => p.slot > 0).sort((a, b) => b.cs.sut - a.cs.sut).concat([d.cauThu[0]]);
    t.luanLuu = { ket: [[], []], dangSut: 0, tg: 0, thuTu: [thuTu(t.doi[0]), thuTu(t.doi[1])] };
    t.trangThai = 'luanLuuCho'; t.hen = 1.8;
    suKien(t, 'batDauLuanLuu');
  };
  function luanLuuXong(ll) {
    const a = ll.ket[0], b = ll.ket[1];
    const ga = a.filter(Boolean).length, gb = b.filter(Boolean).length;
    if (a.length <= 5 && b.length <= 5) {
      if (ga + (5 - a.length) < gb || gb + (5 - b.length) < ga) return true;
      return a.length === 5 && b.length === 5 && ga !== gb;
    }
    return a.length === b.length && ga !== gb;
  }
  function tiepLuanLuu(t) {
    const ll = t.luanLuu;
    if (luanLuuXong(ll)) {
      t.ketQuaLuanLuu = [ll.ket[0].filter(Boolean).length, ll.ket[1].filter(Boolean).length];
      t.trangThai = 'ketThuc';
      suKien(t, 'ketThucLuanLuu', { ta: t.ketQuaLuanLuu[0], dich: t.ketQuaLuanLuu[1] });
      return;
    }
    const doi = ll.ket[0].length > ll.ket[1].length ? 1 : 0;
    ll.dangSut = doi; ll.tg = 0;
    const ds = ll.thuTu[doi];
    batDauPhatDen(t, doi, ds[ll.ket[doi].length % ds.length]);
  }
  function ketQuaCu(t, vao) {
    const ll = t.luanLuu;
    if (t.trangThai === 'luanLuuCho') return;
    const nguoi = ll.thuTu[ll.dangSut][ll.ket[ll.dangSut].length % ll.thuTu[ll.dangSut].length];
    ll.ket[ll.dangSut].push(vao);
    t.bong.chu = null; t.phatDen = null; t.dangSut = null;
    t.trangThai = 'luanLuuCho'; t.hen = 1.7;
    suKien(t, 'luanLuuKet', { doi: ll.dangSut, vao, ten: nguoi.ten });
  }

  // Lộ một số hàm nội bộ để kiểm thử / gỡ lỗi
  VD._noi = { batDauPhatDen, datBong, batDauGiaoBong };

  /* ---------- Mô phỏng nhanh kết quả (không cần đá) ---------- */
  function poisson(rng, l) {
    const L = Math.exp(-l); let k = 0, p = 1;
    do { k++; p *= rng(); } while (p > L);
    return k - 1;
  }
  VD.moPhongNhanh = function (diemA, diemB, rng) {
    const lech = (diemA - diemB) / 10;
    const la = kep(1.4 * Math.exp(lech * 0.55), 0.15, 6);
    const lb = kep(1.4 * Math.exp(-lech * 0.55), 0.15, 6);
    return { a: poisson(rng, la), b: poisson(rng, lb) };
  };
})(globalThis.VD = globalThis.VD || {});
