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
      thongKe: { sut: [0, 0], trungDich: [0, 0], kiemSoat: [0, 0], phamLoi: [0, 0] },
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
          banTrongTran: 0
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
    b.chu = p; b.vz = 0; b.z = 0;
    t.chamCuoi = p.doi; t.chamCuoiNguoi = p;
    p.mien = Math.max(p.mien, 0.3);
    p.giuBong = 0; p.dangBay = false;
    t.nguoiNhan = null;
    t.dangSut = null;
    if (p.doi === 0 && t.doi[0].laNguoi) t.dieuKhien = p;
  }

  /* ---------- Đặt bóng: ném biên, phạt góc, phát bóng, đá phạt ---------- */
  function datBong(t, doiIdx, x, y, kieu) {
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
  function batDauPhatDen(t, doiSut) {
    const d = t.doi[doiSut]; const dt = t.doi[1 - doiSut];
    const gx = khungDich(t, doiSut);
    const bx = gx - d.huong * CB.CHAM_PHAT_DEN;
    let nguoiSut = null;
    for (const p of d.cauThu) if (p.slot > 0 && (!nguoiSut || p.cs.sut > nguoiSut.cs.sut)) nguoiSut = p;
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
    suKien(t, 'phatDen', { doi: doiSut });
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
    for (let i = 0; i <= soBuoc; i++) {
      kq.push([x, y, z]);
      // tích phân thô theo bước lớn
      const n = 4, h = buoc / n;
      for (let j = 0; j < n; j++) {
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
      // Độ trống: khoảng cách nhỏ nhất từ đối thủ tới đường chuyền và tới người nhận
      let trong = 12;
      for (const o of t.doi[1 - p.doi].cauThu) {
        const kr = khoangCach(o.x, o.y, r.x, r.y);
        trong = Math.min(trong, kr);
        // khoảng cách tới đoạn thẳng p→r
        const ux = (r.x - p.x) / k, uy = (r.y - p.y) / k;
        const s = (o.x - p.x) * ux + (o.y - p.y) * uy;
        if (s > 1 && s < k - 1) {
          const vuong = Math.abs((o.x - p.x) * uy - (o.y - p.y) * ux);
          trong = Math.min(trong, vuong * 1.4);
        }
      }
      const tien = (r.x - p.x) * d.huong;
      let diem = tien * (kieu === 'khe' ? 1.1 : 0.45) + Math.min(trong, 8) * 2.2 - k * 0.12;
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
    b.chu = null;
    b.x = p.x + p.fx * 0.6; b.y = p.y + p.fy * 0.6;
    p.khoa = 0.32; p.sutAnim = 0.3; p.camTay = false; p.giuBong = 0;
    t.chamCuoi = p.doi; t.chamCuoiNguoi = p;
    t.datBongMien = false;
    for (const q of t.cauThu) if (q.mien > 0.5) q.mien = 0;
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
    let tx = 0, ty = 0, T = 0.6, bong = kieu === 'bong';
    // lặp vài lần: điểm đón phụ thuộc thời gian bóng lăn
    for (let lap = 0; lap < 3; lap++) {
      if (r) {
        const dan = kieu === 'khe' ? 0.5 : 0.65;          // người nhận sẽ tự chạy đón nên chỉ dẫn trước một phần
        tx = r.x + r.vx * T * dan; ty = r.y + r.vy * T * dan;
        if (kieu === 'khe') { const xa = 3 + 9 * luc; tx += kx * xa; ty += ky * xa; }
      } else { tx = o.diem.x; ty = o.diem.y; }
      tx = kep(tx, 0.8, t.L - 0.8); ty = kep(ty, 0.8, t.W - 0.8);
      const k = Math.max(1.5, khoangCach(p.x, p.y, tx, ty));
      if (bong) T = 0.5 + k * 0.026 + luc * 0.12;
      else T = Math.log((vEnd + K * k) / vEnd) / K;
    }
    const k0 = khoangCach(p.x, p.y, tx, ty);
    // Chọc khe dài mà có người chắn đường → tự chuyển thành bổng qua đầu
    if (kieu === 'khe' && (k0 > 16 || luc > 0.85)) {
      for (const q of t.doi[1 - p.doi].cauThu) {
        const ux = (tx - p.x) / k0, uy = (ty - p.y) / k0;
        const s2 = (q.x - p.x) * ux + (q.y - p.y) * uy;
        if (s2 > 2 && s2 < k0 - 2 && Math.abs((q.x - p.x) * uy - (q.y - p.y) * ux) < 2.0) { bong = true; break; }
      }
    }
    // Sai số: người chơi chuyền chuẩn hơn AI; dồn lực quá tay thì lệch hơn
    const heSo = d.laNguoi ? 0.45 : 1;
    const kemCS = 1 - p.cs.chuyen / 100;
    const saiSo = randn(t.rng) * (CB.SAI_SO_CHUYEN * kemCS * heSo + (aiSaiSo || 0) + Math.max(0, luc - 0.92) * 0.1);
    const ang = Math.atan2(ty - p.y, tx - p.x) + saiSo;
    p.fx = Math.cos(ang); p.fy = Math.sin(ang);
    daBong(t, p);
    const k = Math.max(1, khoangCach(b.x, b.y, tx, ty));
    const saiLuc = 1 + randn(t.rng) * 0.06 * kemCS * heSo;
    if (bong) {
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
    // Người vừa chuyền chạy tiếp lên phía trước để có thể nhận lại (bật tường)
    if (p.slot > 0 && kieu !== 'bong' && (d.laNguoi || t.rng() < 0.3 + 0.6 * d.ai.s)) {
      const gx = khungDich(t, p.doi);
      const x = d.huong > 0 ? Math.min(p.x + 11, gx - 4) : Math.max(p.x - 11, gx + 4);
      p.chayTiep = { hen: 1.5, x, y: kep(lerp(p.y, t.W / 2, 0.35) + (p.y > ty ? 2 : -2), 1.5, t.W - 1.5) };
    }
    t.daThuCat = new Set();
    if (r) r.mien = 0;
    if (p.doi === 0 && d.laNguoi && r) t.dieuKhien = r;
    suKien(t, 'chuyen', { doi: p.doi, kieu: bong ? 'bong' : kieu, luc });
  }

  /* Người chơi chọn người nhận theo hướng bấm + lực (giống PES: chạm nhẹ = người gần, giữ lâu = người xa).
   * Trả về { r } hoặc { r: null, diem } (chuyền vào khoảng trống). */
  function chonNham(t, c, hx, hy, kieu, luc) {
    const d = t.doi[c.doi];
    const hn = Math.hypot(hx, hy) || 1; hx /= hn; hy /= hn;
    const dMong = kieu === 'bong' ? lerp(12, 48, luc) : kieu === 'khe' ? lerp(8, 38, luc) : lerp(5, 32, luc);
    let tot = null, diemTot = -1e9;
    for (const r of d.cauThu) {
      if (r === c) continue;
      if (r.slot === 0 && kieu !== 'ngan') continue;
      const vx = r.x - c.x, vy = r.y - c.y, k = Math.hypot(vx, vy);
      if (k < 2.5) continue;
      const cos = (vx * hx + vy * hy) / k;
      if (cos < 0.42) continue;                          // ngoài hình nón ~65°
      let trong = 6;
      for (const q of t.doi[1 - c.doi].cauThu) {
        trong = Math.min(trong, khoangCach(q.x, q.y, r.x, r.y));
        if (kieu !== 'bong') {
          const ux = vx / k, uy = vy / k;
          const s2 = (q.x - c.x) * ux + (q.y - c.y) * uy;
          if (s2 > 1 && s2 < k - 1) trong = Math.min(trong, Math.abs((q.x - c.x) * uy - (q.y - c.y) * ux) * 1.3);
        }
      }
      let diem = -Math.acos(Math.min(1, cos)) * 26 - Math.abs(k - dMong) * 0.85 + trong * 1.4;
      if (kieu === 'khe') diem += (r.x - c.x) * d.huong * 0.15;
      if (r.vaiChay && (r.vaiChay === 'chayTiep' || VAI_CHAY[r.vaiChay].tc)) diem += kieu === 'ngan' ? 2 : 5;
      if (r.slot === 0) diem -= 14;
      if (diem > diemTot) { diemTot = diem; tot = r; }
    }
    if (tot) return { r: tot };
    return { r: null, diem: { x: kep(c.x + hx * dMong, 1, t.L - 1), y: kep(c.y + hy * dMong, 1, t.W - 1) } };
  }

  /* ---------- Sút bóng ---------- */
  function sut(t, p, luc, ngamY, aiSaiSo) {
    const b = t.bong; const d = t.doi[p.doi];
    const gx = khungDich(t, p.doi);
    const ty = ngamY;
    const kc = khoangCach(p.x, p.y, gx, ty);
    let saiSo = randn(t.rng) * (CB.SAI_SO_SUT * (1 - p.cs.sut / 100) + (aiSaiSo || 0) + Math.max(0, luc - 0.85) * 0.18 + kc * 0.003);
    const ang = Math.atan2(ty - p.y, gx - p.x) + saiSo;
    p.fx = Math.cos(ang); p.fy = Math.sin(ang);
    daBong(t, p);
    const v = lerp(CB.LUC_SUT_MIN, CB.LUC_SUT_MAX, luc) * (0.72 + 0.28 * p.cs.sut / 100);
    b.vx = Math.cos(ang) * v; b.vy = Math.sin(ang) * v;
    // độ bổng: xa thì cần nâng; sút quá căng dễ bay vọt xà
    b.vz = 1.0 + luc * 2.6 + kc * 0.09 + Math.max(0, luc - 0.9) * 32 + Math.abs(randn(t.rng)) * 0.8;
    t.thongKe.sut[p.doi]++;
    // Có trúng khung thành không (bỏ qua thủ môn)?
    const dd = duDoanBong(t, 0.05, 50);
    let trung = false;
    for (let i = 1; i < dd.length; i++) {
      const [x, y, z] = dd[i];
      if ((d.huong > 0 && x >= t.L) || (d.huong < 0 && x <= 0)) {
        trung = Math.abs(y - t.W / 2) < t.G / 2 && z < t.H; break;
      }
    }
    if (trung) t.thongKe.trungDich[p.doi]++;
    t.dangSut = { doi: p.doi, nguoi: p, kc, trung };
    t.nguoiNhan = null;
    suKien(t, 'sut', { doi: p.doi, luc });
  }

  /* ---------- Tắc bóng ---------- */
  function tacBong(t, q, o) {
    let tile = 0.42 + (q.cs.thu - o.cs.re) / 170 + (q.doi === 0 && t.doKho === 'de' ? 0.15 : 0);
    if (t.doi[q.doi].laNguoi && !t.doi[o.doi].laNguoi) tile += (0.55 - t.doi[o.doi].ai.s) * 0.35;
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
      suKien(t, 'tacBong', { doi: q.doi, thanhCong: true });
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
      // Bấm nút nào thì bắt đầu sạc thanh lực của nút đó
      if (!t.sacLoai) {
        for (const k of ['b', 'a', 'c', 'd']) if (E(k)) { t.sacLoai = k; t.sac = 0; break; }
      }
      if (t.sacLoai) {
        const k = t.sacLoai;
        const tg = k === 'b' ? CB.THOI_GIAN_SAC_SUT : CB.THOI_GIAN_SAC_CHUYEN;
        if (nhap[k]) {
          t.sac = Math.min(k === 'b' ? 1.05 : 1, t.sac + dt / tg);
          if (k !== 'b') {
            const [hx, hy] = huongChuyen(k);
            t.nham = chonNham(t, c, hx, hy, KIEU_NUT[k], t.sac);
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
    } else {
      t.sac = -1; t.sacLoai = null; t.nham = null;
      // Đổi người: nút Chuyền bổng (khi phòng ngự) hoặc phím đổi người riêng
      if (E('d') || E('doi')) {
        let best = null, bd = 1e9;
        for (const p of d.cauThu) {
          if (p === c || p.slot === 0) continue;
          let k = khoangCach(p.x, p.y, b.x, b.y);
          if (n > 0.2) k -= ((p.x - c.x) * dx + (p.y - c.y) * dy) * 0.15;
          if (k < bd) { bd = k; best = p; }
        }
        if (best) { t.dieuKhien = best; c.mx = c.my = 0; c.chayNhanh = false; c = best; suKien(t, 'doiNguoi'); }
      }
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
        const gan = gauNhatBong(t, 0, true);
        const kc = khoangCach(c.x, c.y, b.x, b.y), kg = khoangCach(gan.x, gan.y, b.x, b.y);
        if (gan !== c && kc > kg + 7 && n < 0.2) {
          t.cho[0] += dt;
          if (t.cho[0] > 0.5) { t.dieuKhien = gan; t.cho[0] = 0; }
        } else if (gan !== c && kc > kg + 14) {
          t.cho[0] += dt;
          if (t.cho[0] > 1.2) { t.dieuKhien = gan; t.cho[0] = 0; }
        } else t.cho[0] = 0;
      }
    }

    function huongChuyen(k) {
      if (n > 0.2) return [dx, dy];
      if (k === 'c') return [d.huong, 0];
      return [c.fx, c.fy];
    }

    function thucHien() {
      const k = t.sacLoai, luc = kep(t.sac, 0, 1);
      t.sacLoai = null; t.sac = -1; t.nham = null;
      if (k === 'b') {
        if (c.camTay) {
          // thủ môn: nút Sút = phát bóng dài lên phía trên
          const nh = chonNham(t, c, d.huong, 0, 'bong', Math.max(0.7, luc));
          chuyen(t, c, nh.r, 'bong', 0, { luc: Math.max(0.7, luc), diem: nh.diem });
        } else banSut(luc);
        return;
      }
      const [hx, hy] = huongChuyen(k);
      let kieu = KIEU_NUT[k];
      const nh = chonNham(t, c, hx, hy, kieu, luc);
      if (c.camTay && kieu === 'ngan' && nh.r && khoangCach(c.x, c.y, nh.r.x, nh.r.y) > 22) kieu = 'bong';
      chuyen(t, c, nh.r, kieu, 0, { luc, hx, hy, diem: nh.diem });
    }

    function banSut(luc) {
      const gx = khungDich(t, 0);
      let ngam;
      if (Math.abs(dy) > 0.25) ngam = t.W / 2 + kep(dy, -1, 1) * (t.G / 2 - 0.32);
      else ngam = t.W / 2 + (c.y < t.W / 2 ? 1 : -1) * 0.9;   // không bấm hướng: sút về góc xa
      if (khoangCach(c.x, c.y, gx, t.W / 2) > 40) {
        // ở quá xa: biến thành phát bóng dài lên phía trước
        const nh = chonNham(t, c, d.huong, 0, 'bong', Math.max(0.6, luc));
        chuyen(t, c, nh.r, 'bong', 0, { luc: Math.max(0.6, luc), diem: nh.diem });
      } else sut(t, c, Math.min(1, luc), ngam, 0);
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
    giuLuoi2: { tc: false, uu: { HV: 0, TV: 10, TD: 30 } }
  };
  VD.VAI_CHAY = VAI_CHAY;
  function cacVaiChay(f, rong) {
    if (f < 0.38) return ['hoTroTruoc', 'chayCanhXa', 'hoTroSau', 'doBien', 'giuLuoi', 'giuLuoi2'];
    if (f > 0.68 && rong) return ['cotXa', 'cotGan', 'hoTroTruoc', 'hoTroSau', 'giuLuoi', 'giuLuoi2'];
    if (f > 0.68) return ['chayCanhXa', 'chayCheo', 'hoTroTruoc', 'hoTroSau', 'giuLuoi', 'giuLuoi2'];
    return ['chayCanhXa', 'hoTroTruoc', 'chayCheo', 'hoTroSau', 'giuLuoi', 'giuLuoi2'];
  }
  function diemVai(t, vai, cx, cy, h, gx, ben) {
    const W = t.W, L = t.L;
    const chan = (x) => (h > 0 ? Math.min(x, gx - 3.5) : Math.max(x, gx + 3.5));   // không chạy lọt vào khung thành
    let x, y;
    switch (vai) {
      case 'chayCanhXa': x = chan(cx + h * 9); y = W / 2 - ben * W * 0.17; break;
      case 'chayCheo': x = chan(cx + h * 15); y = W / 2 + ben * W * 0.06; break;
      case 'cotGan': x = gx - h * 5; y = W / 2 + ben * 2.8; break;
      case 'cotXa': x = gx - h * 6.5; y = W / 2 - ben * 3.8; break;
      case 'hoTroTruoc': x = chan(cx + h * 6); y = cy - ben * 7.5; break;
      case 'hoTroSau': x = cx - h * 7; y = lerp(cy, W / 2, 0.55); break;
      case 'doBien': x = chan(cx + h * 7); y = W / 2 + ben * W * 0.4; break;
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
    if (cc.muc && cc.chu === c && t.thoiGian < cc.hen) return;
    cc.chu = c; cc.hen = t.thoiGian + 0.4 + t.rng() * 0.15;
    const h = d.huong, gx = khungDich(t, doi);
    const f = h > 0 ? cx / t.L : 1 - cx / t.L;
    const lech = cy - t.W / 2;
    const rong = Math.abs(lech) > t.W * 0.22;
    const ben = Math.abs(lech) > t.W * 0.1 ? Math.sign(lech) : (cc.ben || 1);
    cc.ben = ben;
    const daChon = [];
    for (const p of d.cauThu) if (p.chayTiep && p.chayTiep.hen > 0) daChon.push([p.chayTiep.x, p.chayTiep.y]);
    const conLai = d.cauThu.filter((p) => p !== c && p.slot > 0 && !(p.chayTiep && p.chayTiep.hen > 0));
    const vais = cacVaiChay(f, rong).slice(0, conLai.length);
    const muc = new Map();
    for (const vai of vais) {
      const goc = diemVai(t, vai, cx, cy, h, gx, ben);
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
    if (p.aiHen <= 0 && t.trangThai === 'dangDa') {
      p.aiHen = ai.phanXa * (0.7 + t.rng() * 0.6);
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
        let tile = 0.1 + (tamSut - dGoal) / tamSut * 0.55;
        if (gan < 2) tile += 0.1;
        // có hậu vệ chắn đường sút thì ngại sút
        for (const o of t.doi[1 - p.doi].cauThu) {
          if (o.slot === 0) continue;
          const ux = (gx - p.x) / dGoal, uy = (gy - p.y) / dGoal;
          const s2 = (o.x - p.x) * ux + (o.y - p.y) * uy;
          if (s2 > 0.5 && s2 < dGoal && Math.abs((o.x - p.x) * uy - (o.y - p.y) * ux) < 1.3) { tile *= 0.45; break; }
        }
        if (t.rng() < tile) {
          // Ngắm góc xa thủ môn
          const tm = t.doi[1 - p.doi].cauThu[0];
          const ben = tm.y > gy ? -1 : 1;
          const ngam = gy + ben * (t.G / 2 - 0.35) * (0.45 + t.rng() * 0.55);
          const luc = kep(0.5 + dGoal / 40 + t.rng() * 0.3, 0.45, 0.95);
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
        suKien(t, 'cotDoc');
        return;
      }
      if (yc > y0 && yc < y1 && Math.abs(zc - t.H) < 0.14) {
        b.x = vach + (ben === 0 ? 0.15 : -0.15); b.vx = -b.vx * 0.5; b.vz = -Math.abs(b.vz) - 1;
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
    const d = t.doi[doiGhi];
    d.banThang++;
    let nguoi = t.chamCuoiNguoi;
    const phanLuoi = nguoi && nguoi.doi !== doiGhi;
    const kc = t.dangSut ? t.dangSut.kc : (nguoi ? khoangCach(nguoi.x, nguoi.y, khungDich(t, doiGhi), t.W / 2) : 0);
    if (nguoi && !phanLuoi) nguoi.banTrongTran++;
    const ghi = { doi: doiGhi, ten: nguoi ? nguoi.ten : '?', id: nguoi && nguoi.ref ? nguoi.ref.id : null, phut: Math.max(1, VD.phutHienThi(t)), phanLuoi, kc };
    t.ghiBan.push(ghi);
    t.doiVuaGhi = doiGhi;
    t.trangThai = 'banThang'; t.hen = CB.THOI_GIAN_AN_MUNG;
    t.dangSut = null; t.sac = -1; t.phatDen = null;
    suKien(t, 'banThang', ghi);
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
        suKien(t, 'cuuThua', { doi: p.doi, ten: p.ten });
        t.dangSut = null; t.phatDen = null;
        return;
      }
      const laSut = !!t.dangSut && t.dangSut.doi !== p.doi;
      ganChu(t, p); p.camTay = true; p.giuBong = 0; p.mien = 99; p.dangBay = false;
      t.datBongMien = true; t.kieuDatBong = 'tm';
      for (const q of t.cauThu) if (q.doi !== p.doi && khoangCach(q.x, q.y, p.x, p.y) < 4) { const k = khoangCach(q.x, q.y, p.x, p.y) || 1; q.x = p.x + (q.x - p.x) / k * 4; q.y = p.y + (q.y - p.y) / k * 4; }
      if (laSut) suKien(t, 'batBong', { doi: p.doi, ten: p.ten });
      return;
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
    if (!o || o.mien > 0 || o.camTay) return;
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
        suKien(t, 'cuopBong', { doi: q.doi });
        return;
      }
    }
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
