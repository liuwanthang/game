/* =====================================================================
 * DỮ LIỆU GAME: tên cầu thủ, đội bóng, sân, sơ đồ, nhiệm vụ…
 * Không phụ thuộc trình duyệt (chạy được trong node để kiểm thử).
 * ===================================================================== */
(function (VD) {
  'use strict';

  /* ---------- Bộ sinh số ngẫu nhiên có hạt giống (để dữ liệu ổn định) ---------- */
  VD.taoRng = function (hat) {
    let a = (hat >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  VD.ngauNhienNguyen = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
  VD.chon = (rng, mang) => mang[Math.floor(rng() * mang.length)];
  VD.kep = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* ---------- Tên cầu thủ ---------- */
  const HO = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Huỳnh', 'Phan', 'Vũ', 'Võ', 'Đặng', 'Bùi', 'Đỗ',
    'Hồ', 'Ngô', 'Dương', 'Lý', 'Đào', 'Đinh', 'Lưu', 'Mai', 'Trịnh', 'Tạ', 'Cao', 'Lâm', 'Châu', 'Kiều'];
  const TEN = ['An', 'Bảo', 'Bình', 'Cường', 'Dũng', 'Duy', 'Đạt', 'Đức', 'Giang', 'Hải', 'Hào', 'Hiếu',
    'Hoà', 'Hùng', 'Huy', 'Khang', 'Khánh', 'Khoa', 'Kiên', 'Lâm', 'Long', 'Lộc', 'Minh', 'Nam', 'Nghĩa',
    'Nhân', 'Phát', 'Phong', 'Phúc', 'Quân', 'Quang', 'Sơn', 'Tài', 'Tâm', 'Thắng', 'Thành', 'Thịnh',
    'Toàn', 'Trí', 'Trung', 'Tuấn', 'Tùng', 'Việt', 'Vinh', 'Hưng', 'Lực', 'Mạnh', 'Tiến', 'Thái',
    'Khôi', 'Đông', 'Tú', 'Sang', 'Lợi', 'Tín', 'Kha', 'Nhật', 'Bách', 'Hiển', 'Định'];
  VD.taoTen = (rng) => VD.chon(rng, HO) + ' ' + VD.chon(rng, TEN);

  /* ---------- Vị trí & chỉ số ----------
   * 5 chỉ số: toc (Tốc độ), sut (Sút), chuyen (Chuyền), re (Rê bóng), thu (Phòng thủ / bắt bóng) */
  VD.VI_TRI = {
    TM: { ten: 'Thủ môn', ngan: 'TM', mau: '#e9b949' },
    HV: { ten: 'Hậu vệ', ngan: 'HV', mau: '#4a90d9' },
    TV: { ten: 'Tiền vệ', ngan: 'TV', mau: '#45b36b' },
    TD: { ten: 'Tiền đạo', ngan: 'TĐ', mau: '#e0574f' }
  };
  VD.TEN_CHI_SO = { toc: 'Tốc độ', sut: 'Sút', chuyen: 'Chuyền', re: 'Rê bóng', thu: 'Phòng thủ' };
  VD.CAC_CHI_SO = ['toc', 'sut', 'chuyen', 're', 'thu'];

  // Trọng số tính chỉ số tổng theo vị trí
  const TRONG_SO = {
    TM: { thu: 0.65, toc: 0.15, chuyen: 0.15, re: 0.05, sut: 0 },
    HV: { thu: 0.45, toc: 0.2, chuyen: 0.2, re: 0.1, sut: 0.05 },
    TV: { chuyen: 0.35, re: 0.25, toc: 0.15, thu: 0.1, sut: 0.15 },
    TD: { sut: 0.4, re: 0.25, toc: 0.25, chuyen: 0.1, thu: 0 }
  };
  // Độ lệch chỉ số đặc trưng của từng vị trí khi sinh cầu thủ
  const HO_SO = {
    TM: { thu: 14, toc: -4, chuyen: -2, re: -16, sut: -22 },
    HV: { thu: 10, toc: 0, chuyen: 0, re: -6, sut: -12 },
    TV: { chuyen: 9, re: 5, toc: 0, thu: -5, sut: -3 },
    TD: { sut: 11, re: 6, toc: 6, thu: -18, chuyen: -4 }
  };

  VD.chiSoTong = function (ct) {
    const w = TRONG_SO[ct.vt];
    let s = 0;
    for (const k of VD.CAC_CHI_SO) s += (ct.cs[k] || 0) * (w[k] || 0);
    return Math.round(s);
  };

  VD.giaCauThu = function (ct) {
    const CB = VD.CAN_BANG;
    const ovr = VD.chiSoTong(ct);
    let gia = CB.GIA_CO_BAN * Math.pow(2, (ovr - 30) / CB.GIA_BUOC);
    gia *= 1 + Math.max(0, (ct.tiemNang - ovr)) / 60;   // còn nhiều tiềm năng thì đắt hơn
    return Math.round(gia / 10) * 10;
  };

  let demId = 1;
  VD.datDemId = (n) => { demId = Math.max(demId, n); };
  VD.taoCauThu = function (rng, vt, muc) {
    const hs = HO_SO[vt];
    const ct = { id: 'c' + (demId++), ten: VD.taoTen(rng), vt, cs: {}, tuoi: VD.ngauNhienNguyen(rng, 18, 33), so: 0 };
    for (const k of VD.CAC_CHI_SO) ct.cs[k] = muc + hs[k] + VD.ngauNhienNguyen(rng, -6, 6);
    // Kéo các chỉ số để chỉ số tổng đúng mức mong muốn
    const lech = muc - VD.chiSoTong(Object.assign({}, ct, { cs: ct.cs }));
    for (const k of VD.CAC_CHI_SO) ct.cs[k] = VD.kep(Math.round(ct.cs[k] + lech), 10, 99);
    const ovr = VD.chiSoTong(ct);
    ct.tiemNang = VD.kep(ovr + VD.ngauNhienNguyen(rng, 4, 22) - Math.max(0, ct.tuoi - 27), ovr + 2, 99);
    return ct;
  };

  // Một đội 9 người: 1 TM, 3 HV, 3 TV, 2 TĐ (dự bị lấy từ đây luôn)
  VD.CO_CAU_DOI = ['TM', 'HV', 'HV', 'HV', 'TV', 'TV', 'TV', 'TD', 'TD'];
  VD.taoDoiHinhCauThu = function (rng, mucTu, mucDen) {
    const ds = VD.CO_CAU_DOI.map((vt) => VD.taoCauThu(rng, vt, VD.ngauNhienNguyen(rng, mucTu, mucDen)));
    ds.forEach((c, i) => { c.so = [1, 2, 4, 5, 6, 8, 10, 9, 11][i]; });
    return ds;
  };

  /* ---------- Sơ đồ chiến thuật 7 người (TM + 6) ----------
   * Toạ độ (fx, fy): fx từ khung thành nhà (0) tới khung thành đối thủ (1), fy ngang sân 0..1 */
  VD.SO_DO = {
    '2-3-1': { ten: '2-3-1 Cân bằng', moTa: 'Cân bằng công thủ', vt: ['TM', 'HV', 'HV', 'TV', 'TV', 'TV', 'TD'],
      o: [[0.03, 0.5], [0.2, 0.3], [0.2, 0.7], [0.45, 0.15], [0.43, 0.5], [0.45, 0.85], [0.72, 0.5]] },
    '3-2-1': { ten: '3-2-1 Phòng ngự', moTa: 'Hàng thủ 3 người chắc chắn', vt: ['TM', 'HV', 'HV', 'HV', 'TV', 'TV', 'TD'],
      o: [[0.03, 0.5], [0.2, 0.2], [0.17, 0.5], [0.2, 0.8], [0.44, 0.35], [0.44, 0.65], [0.72, 0.5]] },
    '2-2-2': { ten: '2-2-2 Tấn công', moTa: 'Hai tiền đạo đá cặp', vt: ['TM', 'HV', 'HV', 'TV', 'TV', 'TD', 'TD'],
      o: [[0.03, 0.5], [0.2, 0.3], [0.2, 0.7], [0.45, 0.3], [0.45, 0.7], [0.7, 0.35], [0.7, 0.65]] },
    '3-1-2': { ten: '3-1-2 Phản công', moTa: 'Thủ chắc, đá dài cho 2 tiền đạo', vt: ['TM', 'HV', 'HV', 'HV', 'TV', 'TD', 'TD'],
      o: [[0.03, 0.5], [0.2, 0.2], [0.17, 0.5], [0.2, 0.8], [0.42, 0.5], [0.7, 0.35], [0.7, 0.65]] },
    '1-3-2': { ten: '1-3-2 Tổng lực', moTa: 'Dồn lên tấn công, hở phía sau', vt: ['TM', 'HV', 'TV', 'TV', 'TV', 'TD', 'TD'],
      o: [[0.03, 0.5], [0.22, 0.5], [0.44, 0.2], [0.44, 0.5], [0.44, 0.8], [0.7, 0.35], [0.7, 0.65]], hangMo: 1 }
  };

  /* ---------- Áo đấu cho người chơi chọn ---------- */
  VD.AO_DAU = [
    { mau: '#d7263d', phu: '#ffffff', ten: 'Đỏ trắng' },
    { mau: '#1b6ac9', phu: '#ffffff', ten: 'Xanh dương' },
    { mau: '#f4c20d', phu: '#1d3b8b', ten: 'Vàng xanh' },
    { mau: '#1e9e55', phu: '#ffffff', ten: 'Xanh lá' },
    { mau: '#ffffff', phu: '#1a1a1a', ten: 'Trắng đen' },
    { mau: '#7b2cbf', phu: '#ffd166', ten: 'Tím vàng' },
    { mau: '#ff7f11', phu: '#202020', ten: 'Cam đen' },
    { mau: '#111827', phu: '#e5e7eb', ten: 'Đen bạc' }
  ];

  /* ---------- 4 hạng đấu, 31 đội AI (+ đội người chơi = 32) ---------- */
  VD.GIAI = [
    { ten: 'Hạng Xã', ngan: 'Xã', san: 0 },
    { ten: 'Hạng Huyện', ngan: 'Huyện', san: 1 },
    { ten: 'Hạng Tỉnh', ngan: 'Tỉnh', san: 2 },
    { ten: 'Vô Địch Quốc Gia', ngan: 'Quốc gia', san: 3 }
  ];
  VD.TEN_CUP = 'Cúp Làng Quê';
  VD.DOI_AI = [
    // Hạng Xã (7 đội — đội thứ 8 là của người chơi)
    ['Xóm Chài', '#2a9d8f', '#ffffff'], ['Thôn Bến Đò', '#8d5524', '#f1e0c5'], ['Làng Gốm', '#c0582b', '#fff3e0'],
    ['Xóm Đồi', '#6a994e', '#f2e8cf'], ['Làng Tre', '#2d6a4f', '#d8f3dc'], ['Thôn Cầu Tre', '#5e548e', '#ffffff'],
    ['Làng Sen', '#e56b97', '#ffffff'],
    // Hạng Huyện
    ['Trâu Vàng', '#e9c46a', '#3d2b1f'], ['Diều Sáo', '#48cae4', '#03045e'], ['Lúa Xanh', '#80b918', '#1b4332'],
    ['Cò Trắng', '#f8f9fa', '#3a86ff'], ['Bến Sông', '#0077b6', '#caf0f8'], ['Chợ Phiên', '#f3722c', '#ffffff'],
    ['Núi Đá', '#6c757d', '#f8f9fa'], ['Gió Lào', '#bc4749', '#f2e8cf'],
    // Hạng Tỉnh
    ['Sóng Biển', '#0096c7', '#ffffff'], ['Hổ Xám', '#495057', '#ffba08'], ['Đại Bàng Núi', '#5a189a', '#ffffff'],
    ['Sao Mai', '#ffd60a', '#d00000'], ['Ngựa Ô', '#212529', '#e63946'], ['Sư Tử Đá', '#a68a64', '#3c2f2f'],
    ['Phượng Đỏ', '#d00000', '#ffd60a'], ['Hải Âu', '#e0fbfc', '#3d5a80'],
    // Quốc gia
    ['Rồng Vàng', '#ffb703', '#9b2226'], ['Kỳ Lân', '#9d4edd', '#f7f7ff'], ['Bạch Hổ', '#f1faee', '#1d3557'],
    ['Thần Ưng', '#14213d', '#fca311'], ['Sấm Sét', '#3a0ca3', '#f72585'], ['Hoả Long', '#e85d04', '#370617'],
    ['Huyền Vũ', '#004b23', '#ccff33'], ['Thiên Mã', '#0353a4', '#fdfcdc']
  ];

  /* ---------- 6 sân vận động ---------- */
  VD.SAN = [
    { ten: 'Bãi Cỏ Đầu Làng', troi: ['#8ecae6', '#d8f3ff'], co: ['#5d9b3a', '#548f33'], coMon: 0.35, kieu: 'lang', den: false, dong: 0.25 },
    { ten: 'Sân Vận Động Xã', troi: ['#f7b267', '#fde4c3'], co: ['#3f9a3d', '#388c37'], coMon: 0.12, kieu: 'thap', den: false, dong: 0.45 },
    { ten: 'Sân Vận Động Huyện', troi: ['#ff7b54', '#ffd56b'], co: ['#2f8f3a', '#2a8034'], coMon: 0.05, kieu: 'hai-tang', den: false, dong: 0.65 },
    { ten: 'SVĐ Tỉnh', troi: ['#0b132b', '#1c2541'], co: ['#2e9a45', '#27893d'], coMon: 0, kieu: 'hai-tang', den: true, dong: 0.8 },
    { ten: 'SVĐ Quốc Gia', troi: ['#03071e', '#14213d'], co: ['#2fa84f', '#289545'], coMon: 0, kieu: 'lon', den: true, dong: 0.95 },
    { ten: 'Sân Ven Biển', troi: ['#4cc9f0', '#caf0f8'], co: ['#43a047', '#3b9140'], coMon: 0.08, kieu: 'bien', den: false, dong: 0.5 }
  ];
  VD.SAN_CUP = 5;           // các vòng cúp đá ở sân ven biển
  VD.SAN_CHUNG_KET = 4;     // chung kết cúp ở SVĐ Quốc Gia

  /* ---------- Cơ sở vật chất ---------- */
  VD.CO_SO = {
    sanTap: { ten: 'Sân tập', icon: '🏃', moTa: 'Giảm chi phí luyện tập, cấp 3+ tăng thêm 1 điểm mỗi lần tập' },
    khanDai: { ten: 'Khán đài', icon: '🏟️', moTa: 'Tăng tiền thưởng mỗi trận' },
    yTe: { ten: 'Phòng y tế', icon: '🩺', moTa: 'Cầu thủ hồi thể lực nhanh hơn trong trận' }
  };

  /* ---------- Nhiệm vụ (25) ----------
   * loai: tên trường trong thống kê sự nghiệp (tk), can: mốc cần đạt, thuong: tiền */
  VD.NHIEM_VU = [
    { id: 'thang1', ten: 'Trận thắng đầu tiên', loai: 'thang', can: 1, thuong: 150 },
    { id: 'thang10', ten: 'Thắng 10 trận', loai: 'thang', can: 10, thuong: 400 },
    { id: 'thang30', ten: 'Thắng 30 trận', loai: 'thang', can: 30, thuong: 1200 },
    { id: 'thang60', ten: 'Thắng 60 trận', loai: 'thang', can: 60, thuong: 3000 },
    { id: 'ban10', ten: 'Ghi 10 bàn', loai: 'banThang', can: 10, thuong: 200 },
    { id: 'ban50', ten: 'Ghi 50 bàn', loai: 'banThang', can: 50, thuong: 800 },
    { id: 'ban150', ten: 'Ghi 150 bàn', loai: 'banThang', can: 150, thuong: 2500 },
    { id: 'sach5', ten: 'Giữ sạch lưới 5 trận', loai: 'sachLuoi', can: 5, thuong: 500 },
    { id: 'sach15', ten: 'Giữ sạch lưới 15 trận', loai: 'sachLuoi', can: 15, thuong: 1500 },
    { id: 'hattrick', ten: 'Một cầu thủ lập hat-trick', loai: 'hattrick', can: 1, thuong: 500 },
    { id: 'dam3', ten: 'Thắng cách biệt 3 bàn', loai: 'thangDam', can: 1, thuong: 350 },
    { id: 'xa', ten: 'Ghi bàn từ ngoài vòng cấm', loai: 'banXa', can: 1, thuong: 300 },
    { id: 'xa10', ten: 'Ghi 10 bàn từ ngoài vòng cấm', loai: 'banXa', can: 10, thuong: 1200 },
    { id: 'batbai5', ten: 'Bất bại 5 trận liên tiếp', loai: 'batBaiDaiNhat', can: 5, thuong: 600 },
    { id: 'batbai12', ten: 'Bất bại 12 trận liên tiếp', loai: 'batBaiDaiNhat', can: 12, thuong: 2000 },
    { id: 'datay20', ten: 'Tự đá 20 trận (không mô phỏng)', loai: 'daTay', can: 20, thuong: 700 },
    { id: 'mua1', ten: 'Chiêu mộ cầu thủ đầu tiên', loai: 'muaCauThu', can: 1, thuong: 150 },
    { id: 'mua6', ten: 'Chiêu mộ 6 cầu thủ', loai: 'muaCauThu', can: 6, thuong: 700 },
    { id: 'tap10', ten: 'Luyện tập 10 lần', loai: 'luyenTap', can: 10, thuong: 250 },
    { id: 'tap50', ten: 'Luyện tập 50 lần', loai: 'luyenTap', can: 50, thuong: 1200 },
    { id: 'coso3', ten: 'Nâng một cơ sở lên cấp 3', loai: 'coSoMax', can: 3, thuong: 600 },
    { id: 'sao75', ten: 'Có cầu thủ chỉ số tổng 75+', loai: 'chiSoMax', can: 75, thuong: 1000 },
    { id: 'len1', ten: 'Lên Hạng Huyện', loai: 'hangCao', can: 1, thuong: 500 },
    { id: 'len2', ten: 'Lên Hạng Tỉnh', loai: 'hangCao', can: 2, thuong: 1000 },
    { id: 'len3', ten: 'Lên Vô Địch Quốc Gia', loai: 'hangCao', can: 3, thuong: 2000 },
    { id: 'cup', ten: 'Vô địch Cúp Làng Quê', loai: 'cup', can: 1, thuong: 800 },
    { id: 'vdqg', ten: 'Vô địch Quốc Gia', loai: 'vdqg', can: 1, thuong: 5000 },
    { id: 'kho', ten: 'Thắng 5 trận ở mức Khó', loai: 'thangKho', can: 5, thuong: 1500 }
  ];
})(globalThis.VD = globalThis.VD || {});
