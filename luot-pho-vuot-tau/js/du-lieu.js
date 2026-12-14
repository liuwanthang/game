/* =====================================================================
   DỮ LIỆU: vùng chơi, trùm, nhân vật, ván trượt, vật phẩm, nhiệm vụ, Săn Chữ
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

/* ---------- 6 VÙNG ----------
   mo: số bộ nhiệm vụ cần xong để mở vùng
   vDau → vMax: tốc độ chạy (m/s). tgTang: hằng số thời gian (giây). Sau tgTang giây đã đạt 63% quãng tăng,
   sau 2×tgTang đạt 86%. Sau đó vẫn nhích thêm tới +12% (TANG_THEM trong can-bang.js)
   dDau → dCuoi: độ khó sinh vật cản (0 dễ → 1 rất khó)
   them: cộng thêm vào xác suất đặt tàu
   trum: chỉ số trùm trong LP.TRUM (-1 = không có), trumO: gặp trùm ở mét thứ mấy
   Màu: troi (trời trên/dưới), suong (sương xa), dat (đất hai bên), nen (nền đường ray),
        tavet (tà vẹt), tau (các màu thân tàu), nha (các màu tường nhà), mai (màu mái) */
LP.VUNG = [
  {
    id: 'pho-co', ten: 'Phố Cổ', mo: 0, mota: 'Phố cổ Hà Nội rợp bóng cây, tàu chạy chậm. Hợp để làm quen.',
    vDau: 10, vMax: 16, tgTang: 45, dDau: 0.0, dCuoi: 0.3, them: 0, trum: -1, trumO: 0,
    troi: ['#5fb8ff', '#dff4ff'], suong: '#cfe9f7', dat: '#8bbf5a', nen: '#a08c76', tavet: '#6b4a32', ray: '#c9d2da',
    tau: ['#e8473d', '#2e7bd6', '#f2b233', '#2fae6a'], nha: ['#f4d27a', '#f1b36b', '#e9e0c9', '#9fd0c7', '#f2a7a0'], mai: '#9a3b2a',
    canh: 'pho', dem: false, mat: { x: 0.78, y: 0.16, mau: '#fff6c2' },
  },
  {
    id: 'cho-noi', ten: 'Chợ Nổi', mo: 2, mota: 'Cầu gỗ giữa sông nước miền Tây, thuyền ghe tấp nập. Ngỗng Chúa rình ở mét 800.',
    vDau: 13, vMax: 21, tgTang: 42, dDau: 0.3, dCuoi: 0.6, them: 0, trum: 0, trumO: 800,
    troi: ['#45b0e8', '#ffe9b8'], suong: '#d9eee6', dat: '#3a9fb0', nen: '#9b6b3f', tavet: '#5d3a1e', ray: '#d6c9b4',
    tau: ['#2fae6a', '#f2b233', '#e8473d', '#1b8fa0'], nha: ['#e8c27a', '#7fc77f', '#f29c6b', '#6fc2d9'], mai: '#5a7d2f',
    canh: 'song', dem: false, mat: { x: 0.2, y: 0.2, mau: '#fff2b0' },
  },
  {
    id: 'ga-tau', ten: 'Ga Tàu', mo: 5, mota: 'Sân ga đông đúc, rất nhiều tàu. Học cách leo nóc tàu!',
    vDau: 15, vMax: 23.5, tgTang: 40, dDau: 0.4, dCuoi: 0.72, them: 0.12, trum: -1, trumO: 0,
    troi: ['#7aa7d9', '#f7d9b5'], suong: '#e3d9cf', dat: '#9a9a92', nen: '#8a8178', tavet: '#4b4038', ray: '#dfe5ea',
    tau: ['#3d5a99', '#d6453a', '#e7e2d6', '#f0a12b'], nha: ['#b9a58c', '#9aa6b3', '#c98d6b', '#d9cdb7'], mai: '#5b616b',
    canh: 'ga', dem: false, mat: { x: 0.7, y: 0.24, mau: '#ffd79a' },
  },
  {
    id: 'cong-truong', ten: 'Công Trường', mo: 8, mota: 'Cần cẩu, giàn giáo, cát bụi mịt mù. Chó Mực Khổng Lồ chờ ở mét 1100.',
    vDau: 16, vMax: 25, tgTang: 38, dDau: 0.5, dCuoi: 0.82, them: 0.04, trum: 1, trumO: 1100,
    troi: ['#f39a4a', '#ffe0a3'], suong: '#f3d2a2', dat: '#d6a95f', nen: '#8c7660', tavet: '#4a3a2c', ray: '#e1d2bd',
    tau: ['#f2b233', '#e8642a', '#4c7bd1', '#6f6f6f'], nha: ['#d9d2c5', '#c7b299', '#a9b3bf', '#e3c08a'], mai: '#7a4a2c',
    canh: 'cong', dem: false, mat: { x: 0.25, y: 0.3, mau: '#fff0c0' },
  },
  {
    id: 'ruong', ten: 'Ruộng Bậc Thang', mo: 12, mota: 'Đường ray vắt qua núi rừng Tây Bắc, sương sớm giăng kín.',
    vDau: 17, vMax: 27, tgTang: 36, dDau: 0.58, dCuoi: 0.92, them: 0.02, trum: -1, trumO: 0,
    troi: ['#8fc6e8', '#fde3ef'], suong: '#e7eef0', dat: '#7cbf4a', nen: '#8d7b62', tavet: '#4d3b28', ray: '#d4dbe0',
    tau: ['#d6453a', '#2e7bd6', '#eeeeee', '#2fae6a'], nha: ['#c99a6b', '#b07a4e', '#e3c79c'], mai: '#6b4a2a',
    canh: 'ruong', dem: false, mat: { x: 0.8, y: 0.12, mau: '#ffffff' },
  },
  {
    id: 'pho-dem', ten: 'Phố Đêm', mo: 16, mota: 'Phố đêm rực đèn lồng và bảng hiệu neon. Lân Khổng Lồ xuất hiện ở mét 1400.',
    vDau: 18, vMax: 29, tgTang: 34, dDau: 0.66, dCuoi: 1.0, them: 0.05, trum: 2, trumO: 1400,
    troi: ['#120b2e', '#4a2a6b'], suong: '#2a1d4a', dat: '#2b2540', nen: '#3a3448', tavet: '#1f1a2a', ray: '#9aa4d6',
    tau: ['#5a3fd1', '#d13f8a', '#1fb5c9', '#f2b233'], nha: ['#3b3360', '#4a3352', '#2f3b5c', '#553a3a'], mai: '#1d1730',
    canh: 'dem', dem: true, mat: { x: 0.8, y: 0.14, mau: '#fdf6d8' },
  },
];

/* ---------- 3 TRÙM RƯỢT ĐUỔI ----------
   tg: phải sống sót bao nhiêu giây · cach: giây giữa 2 lần ném
   lan: số làn bị ném mỗi lần [lúc đầu, về cuối] · phanUng: giây từ lúc thấy bóng tới khi tới chỗ rơi */
LP.TRUM = [
  { ten: 'Ngỗng Chúa', loai: 'ngong', tg: 35, cach: 2.0, lan: [1, 1], phanUng: 1.6, vat: 'Trứng ngỗng khổng lồ' },
  { ten: 'Chó Mực Khổng Lồ', loai: 'cho', tg: 45, cach: 1.6, lan: [1, 2], phanUng: 1.3, vat: 'Khúc xương to' },
  { ten: 'Lân Khổng Lồ', loai: 'lan', tg: 55, cach: 1.3, lan: [1, 2], phanUng: 1.1, vat: 'Pháo giấy và trống' },
];

/* ---------- 6 VẬT PHẨM HỖ TRỢ (nâng cấp 10 cấp) ----------
   goc: số giây ở cấp 0 · buoc: thêm mỗi cấp */
LP.VP = {
  nam:  { ten: 'Nam Châm', icon: '🧲', mau: '#ff4d5e', goc: 9, buoc: 1.5, mota: 'Hút mọi đồng xu ở gần' },
  giay: { ten: 'Giày Lò Xo', icon: '👟', mau: '#39c46b', goc: 9, buoc: 1.5, mota: 'Nhảy siêu cao, lên thẳng nóc tàu' },
  dieu: { ten: 'Diều Bay', icon: '🪁', mau: '#ffb02e', goc: 7, buoc: 1, mota: 'Bay trên cao nhặt xu, không lo vật cản' },
  x2:   { ten: 'Nhân Đôi Điểm', icon: '✨', mau: '#a46bff', goc: 10, buoc: 2, mota: 'Điểm được nhân đôi' },
  khien:{ ten: 'Khiên Bong Bóng', icon: '🫧', mau: '#38c6ff', goc: 14, buoc: 2, mota: 'Đỡ giúp 1 lần đâm vào vật cản' },
  gio:  { ten: 'Gió Thần Tốc', icon: '💨', mau: '#9ff0ff', goc: 3.5, buoc: 0.4, mota: 'Lao vút đi, xuyên qua mọi vật cản' },
};
LP.VP_DS = ['nam', 'giay', 'dieu', 'x2', 'khien', 'gio'];

/* ---------- 10 NHÂN VẬT ----------
   gia: xu để mua (-1 = mở bằng thành tích) · tai: điểm mạnh
   hinh: màu da, tóc, áo, sọc áo, quần, giày, kiểu mũ, màu mũ, balo, kiểu tóc */
LP.NV = [
  { id: 'ti', ten: 'Tí', gia: 0, mota: 'Cậu bé lanh lợi phố cổ.', tai: {},
    hinh: { da: '#f6c9a0', toc: '#2b1d14', ao: '#e94b3c', soc: '#ffd23f', quan: '#2f5fa8', giay: '#ffffff', mu: 'luoi', mauMu: '#ffd23f', balo: '#3aa655', kieuToc: 'ngan' } },
  { id: 'na', ten: 'Na', gia: 1500, mota: '+10% xu cuối lượt.', tai: { xu: 0.1 },
    hinh: { da: '#f8d0ab', toc: '#1d1410', ao: '#ff7eb6', soc: '#ffffff', quan: '#6c4bd6', giay: '#ffd23f', mu: 'no', mauMu: '#ff3d7f', balo: '#ffd23f', kieuToc: 'bim' } },
  { id: 'bin', ten: 'Bin', gia: 3000, mota: 'Nam Châm lâu hơn 2 giây.', tai: { nam: 2 },
    hinh: { da: '#e9b48a', toc: '#3b2a1a', ao: '#2fb5ff', soc: '#0d5fa8', quan: '#333a44', giay: '#ff4d5e', mu: 'nguoc', mauMu: '#ff4d5e', balo: '#ff9f1c', kieuToc: 'ngan' } },
  { id: 'su', ten: 'Su', gia: 5000, mota: 'Giày Lò Xo lâu hơn 2 giây.', tai: { giay: 2 },
    hinh: { da: '#f6c9a0', toc: '#5a2e14', ao: '#39c46b', soc: '#e9ffe0', quan: '#1d6b45', giay: '#ffffff', mu: 'bang', mauMu: '#ffffff', balo: '#ff7eb6', kieuToc: 'duoi' } },
  { id: 'com', ten: 'Cốm', gia: 8000, mota: 'Vào lượt có sẵn Khiên Bong Bóng.', tai: { khienDau: true },
    hinh: { da: '#f3c69c', toc: '#1d1410', ao: '#9ad94c', soc: '#4c8a1f', quan: '#f2b233', giay: '#2e7bd6', mu: 'nonla', mauMu: '#f1dca0', balo: '#c98a4b', kieuToc: 'ngan' } },
  { id: 'mit', ten: 'Mít', gia: 12000, mota: 'Diều Bay lâu hơn 2 giây.', tai: { dieu: 2 },
    hinh: { da: '#e3a97c', toc: '#2b1d14', ao: '#ffb02e', soc: '#ff6b1a', quan: '#5b3a1e', giay: '#3aa655', mu: 'phi', mauMu: '#8a5a2b', balo: '#e94b3c', kieuToc: 'xu' } },
  { id: 'bo', ten: 'Bơ', gia: 17000, mota: 'Nhân Đôi Điểm lâu hơn 3 giây.', tai: { x2: 3 },
    hinh: { da: '#f8d0ab', toc: '#d9a441', ao: '#a46bff', soc: '#ffd23f', quan: '#2d2a5a', giay: '#ffffff', mu: 'no', mauMu: '#ffd23f', balo: '#38c6ff', kieuToc: 'dai' } },
  { id: 'gao', ten: 'Gạo', gia: 23000, mota: 'Ván trượt dùng lâu thêm 10 giây.', tai: { van: 10 },
    hinh: { da: '#f6c9a0', toc: '#141414', ao: '#ffffff', soc: '#e94b3c', quan: '#e94b3c', giay: '#141414', mu: 'mu-bao', mauMu: '#e94b3c', balo: '#141414', kieuToc: 'ngan' } },
  { id: 'kem', ten: 'Kem', gia: 32000, mota: '+20% xu, hồi sinh miễn phí 1 lần mỗi lượt.', tai: { xu: 0.2, hoiSinh: 1 },
    hinh: { da: '#fbe0c8', toc: '#f2e6d0', ao: '#9fe6ff', soc: '#ffffff', quan: '#7fb7ff', giay: '#ff9fd0', mu: 'tai-tho', mauMu: '#ffffff', balo: '#ff9fd0', kieuToc: 'dai' } },
  { id: 'bong', ten: 'Bống Rồng Con', gia: -1, mota: 'Mở khi hạ cả 3 trùm. +30% xu, Nam Châm và Giày lâu hơn 2 giây.', tai: { xu: 0.3, nam: 2, giay: 2 },
    hinh: { da: '#f6c9a0', toc: '#2b1d14', ao: '#2fae6a', soc: '#ffd23f', quan: '#1d6b45', giay: '#ffd23f', mu: 'rong', mauMu: '#2fae6a', balo: '#ffd23f', kieuToc: 'ngan' } },
];

/* ---------- 8 VÁN TRƯỢT ----------
   tai: nhay (nhân độ cao), tg (thêm giây), xu (xu x2 khi lướt), doi (nhảy 2 lần), hut (tự hút xu), ben (chịu thêm 1 lần đâm) */
LP.VAN = [
  { id: 'go', ten: 'Ván Gỗ', gia: 0, mau: ['#c98a4b', '#8a5a2b'], sang: '#ffd28a', tai: {}, mota: 'Ván cơ bản: đỡ 1 lần đâm.' },
  { id: 'song', ten: 'Ván Sóng Biển', gia: 2000, mau: ['#2fb5ff', '#ffffff'], sang: '#9fe6ff', tai: { nhay: 1.15 }, mota: 'Nhảy cao hơn 30%.' },
  { id: 'chuoi', ten: 'Ván Lá Chuối', gia: 4000, mau: ['#5cc93b', '#2c7a1f'], sang: '#c8ff8a', tai: { tg: 10 }, mota: 'Dùng lâu hơn 10 giây.' },
  { id: 'sao', ten: 'Ván Ngôi Sao', gia: 6500, mau: ['#ffd23f', '#ff8a00'], sang: '#fff3a0', tai: { xu: true }, mota: 'Xu nhặt khi đang lướt được nhân đôi.' },
  { id: 'may', ten: 'Ván Mây', gia: 9000, mau: ['#ffffff', '#b8d8ff'], sang: '#ffffff', tai: { doi: true }, mota: 'Nhảy thêm 1 lần trên không.' },
  { id: 'sen', ten: 'Ván Hoa Sen', gia: 12000, mau: ['#ff8fc0', '#ffffff'], sang: '#ffd0e6', tai: { hut: true }, mota: 'Tự hút xu ở gần.' },
  { id: 'lua', ten: 'Ván Lửa', gia: 16000, mau: ['#ff4d1a', '#ffd23f'], sang: '#ffb050', tai: { ben: true }, mota: 'Đâm 2 lần mới vỡ.' },
  { id: 'rong', ten: 'Ván Rồng Vàng', gia: 24000, mau: ['#ffcc00', '#d4141a'], sang: '#fff09a', tai: { nhay: 1.15, tg: 10, doi: true }, mota: 'Nhảy cao, lâu hơn 10 giây, nhảy 2 lần.' },
];

/* ---------- NHIỆM VỤ: 20 bộ × 3 = 60 nhiệm vụ ----------
   k: chỉ số theo dõi · n: mục tiêu · luot: true = trong 1 lượt, false = cộng dồn
   vung: chỉ tính ở vùng đó · trum: hạ trùm số mấy
   Xong cả 3 nhiệm vụ của một bộ: hệ số điểm +1 và nhận xu. */
LP.NHIEM_VU = [
  [{ k: 'xu', n: 50, luot: true }, { k: 'nhay', n: 10 }, { k: 'met', n: 300, luot: true }],
  [{ k: 'lan', n: 10 }, { k: 'vp', n: 1 }, { k: 'diem', n: 1500, luot: true }],
  [{ k: 'met', n: 500, luot: true, vung: 1 }, { k: 'xu', n: 150, luot: true }, { k: 'van', n: 1 }],
  [{ k: 'noc', n: 100 }, { k: 'doiLan', n: 100 }, { k: 'hop', n: 1 }],
  [{ k: 'trum', n: 1, trum: 0 }, { k: 'xu', n: 600 }, { k: 'diem', n: 6000, luot: true }],
  [{ k: 'met', n: 800, luot: true, vung: 2 }, { k: 'nhay', n: 25, luot: true }, { k: 'vp', n: 3, luot: true }],
  [{ k: 'lan', n: 20, luot: true }, { k: 'xu', n: 300, luot: true }, { k: 'chu', n: 2 }],
  [{ k: 'met', n: 2000, luot: true }, { k: 'van', n: 3 }, { k: 'noc', n: 150, luot: true }],
  [{ k: 'met', n: 1000, luot: true, vung: 3 }, { k: 'xu', n: 2000 }, { k: 'hop', n: 3 }],
  [{ k: 'trum', n: 1, trum: 1 }, { k: 'diem', n: 25000, luot: true }, { k: 'doiLan', n: 80, luot: true }],
  [{ k: 'xu', n: 500, luot: true }, { k: 'nhay', n: 300 }, { k: 'lan', n: 200 }],
  [{ k: 'met', n: 3000, luot: true }, { k: 'vp', n: 5, luot: true }, { k: 'noc', n: 1000 }],
  [{ k: 'met', n: 1500, luot: true, vung: 4 }, { k: 'xu', n: 5000 }, { k: 'van', n: 5 }],
  [{ k: 'diem', n: 45000, luot: true }, { k: 'xu', n: 700, luot: true }, { k: 'hop', n: 5 }],
  [{ k: 'nhay', n: 60, luot: true }, { k: 'lan', n: 50, luot: true }, { k: 'chu', n: 5 }],
  [{ k: 'met', n: 4000, luot: true }, { k: 'noc', n: 400, luot: true }, { k: 'vp', n: 10 }],
  [{ k: 'met', n: 2000, luot: true, vung: 5 }, { k: 'xu', n: 1000, luot: true }, { k: 'doiLan', n: 1000 }],
  [{ k: 'trum', n: 1, trum: 2 }, { k: 'diem', n: 70000, luot: true }, { k: 'xu', n: 10000 }],
  [{ k: 'met', n: 5000, luot: true }, { k: 'xu', n: 1500, luot: true }, { k: 'trum', n: 5 }],
  [{ k: 'met', n: 3000, luot: true, vung: 5 }, { k: 'diem', n: 100000, luot: true }, { k: 'met', n: 50000 }],
];

// Mẫu nhiệm vụ cho các bộ sau bộ 20 (Siêu Thử Thách, mục tiêu tăng dần)
LP.NV_VO_TAN = [
  { k: 'met', n: 3000, luot: true }, { k: 'xu', n: 900, luot: true }, { k: 'diem', n: 90000, luot: true },
  { k: 'nhay', n: 50, luot: true }, { k: 'lan', n: 40, luot: true }, { k: 'noc', n: 300, luot: true },
  { k: 'vp', n: 5, luot: true }, { k: 'hop', n: 3 }, { k: 'trum', n: 2 }, { k: 'xu', n: 6000 },
];

// Lời mô tả nhiệm vụ
LP.moTaNV = function (m) {
  var vung = m.vung != null ? ' ở ' + LP.VUNG[m.vung].ten : '';
  var trong = m.luot ? ' trong 1 lượt' : '';
  var n = m.n.toLocaleString('vi-VN');
  switch (m.k) {
    case 'xu': return 'Nhặt ' + n + ' xu' + trong + vung;
    case 'met': return 'Chạy ' + n + ' m' + trong + vung;
    case 'diem': return 'Đạt ' + n + ' điểm' + trong + vung;
    case 'nhay': return 'Nhảy ' + n + ' lần' + trong;
    case 'lan': return 'Trượt người ' + n + ' lần' + trong;
    case 'doiLan': return 'Đổi làn ' + n + ' lần' + trong;
    case 'vp': return 'Nhặt ' + n + ' vật phẩm hỗ trợ' + trong;
    case 'noc': return 'Chạy ' + n + ' m trên nóc tàu' + trong;
    case 'hop': return 'Mở ' + n + ' hộp quà bí ẩn' + trong;
    case 'van': return 'Dùng ván trượt ' + n + ' lần' + trong;
    case 'chu': return 'Nhặt ' + n + ' chữ Săn Chữ' + trong;
    case 'trum': return m.trum != null ? 'Thoát khỏi ' + LP.TRUM[m.trum].ten : 'Thoát khỏi trùm ' + n + ' lần';
  }
  return '?';
};

/* ---------- SĂN CHỮ HẰNG NGÀY ---------- */
LP.TU = [
  { w: 'PHOCO', ten: 'Phố Cổ' }, { w: 'AODAI', ten: 'Áo Dài' }, { w: 'NONLA', ten: 'Nón Lá' },
  { w: 'XICHLO', ten: 'Xích Lô' }, { w: 'BANHMI', ten: 'Bánh Mì' }, { w: 'DIEUSAO', ten: 'Diều Sáo' },
  { w: 'LONGDEN', ten: 'Lồng Đèn' }, { w: 'HOASEN', ten: 'Hoa Sen' }, { w: 'DONGXU', ten: 'Đồng Xu' },
  { w: 'TAUHOA', ten: 'Tàu Hoả' }, { w: 'CHONOI', ten: 'Chợ Nổi' }, { w: 'TRONGDONG', ten: 'Trống Đồng' },
  { w: 'CAYDUA', ten: 'Cây Dừa' }, { w: 'BANHCHUNG', ten: 'Bánh Chưng' },
];

/* ---------- HỘP QUÀ BÍ ẨN ----------
   p: tỉ lệ · loai: phần thưởng */
LP.HOP = [
  { p: 0.45, loai: 'xu', min: 60, max: 250 },
  { p: 0.2, loai: 'xu', min: 300, max: 600 },
  { p: 0.17, loai: 'van', n: 1 },
  { p: 0.14, loai: 'tim', n: 1 },
  { p: 0.04, loai: 'xu', min: 1500, max: 1500 },
];
