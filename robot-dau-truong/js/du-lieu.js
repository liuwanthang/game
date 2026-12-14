/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — DỮ LIỆU
   Hệ (nguyên tố), 80 linh kiện, 5 giải đấu với 40 đối thủ, 20 nhiệm vụ,
   màu sơn. Chỉ số ở đây là chỉ số GỐC ở bậc 1; bậc cao hơn được nhân
   CB.HE_SO_BAC (xem can-bang.js).
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  /* ---------- Hệ & khắc chế: Lửa → Thép → Điện → Lửa ---------- */
  RDT.HE = {
    lua:  { ten: 'Lửa',  icon: '🔥', mau: '#ff6b2c' },
    giap: { ten: 'Thép', icon: '🛡️', mau: '#b9c3cf' },
    dien: { ten: 'Điện', icon: '⚡', mau: '#3cc8ff' }
  };
  // RDT.KHAC[a] = hệ mà a khắc chế
  RDT.KHAC = { lua: 'giap', giap: 'dien', dien: 'lua' };
  // Hệ khắc chế được hệ h
  RDT.heKhac = function (h) {
    for (var k in RDT.KHAC) if (RDT.KHAC[k] === h) return k;
    return null;
  };

  /* ---------- Các ô lắp ráp ---------- */
  RDT.O = [
    { id: 'khung', ten: 'Khung', loai: 'khung', icon: '🟫' },
    { id: 'chan',  ten: 'Chân',  loai: 'chan',  icon: '🦿' },
    { id: 'tay1',  ten: 'Tay trước', loai: 'vukhi', icon: '🔨' },
    { id: 'tay2',  ten: 'Tay sau',   loai: 'vukhi', icon: '🔫' },
    { id: 'loi',   ten: 'Lõi',   loai: 'loi',   icon: '🔋' },
    { id: 'dau',   ten: 'Đầu',   loai: 'dau',   icon: '🤖' },
    { id: 'pk',    ten: 'Phụ kiện', loai: 'pk', icon: '🧰' }
  ];
  RDT.TEN_LOAI = { khung: 'Khung', chan: 'Chân', vukhi: 'Vũ khí', loi: 'Lõi', dau: 'Đầu', pk: 'Phụ kiện' };

  /* ---------- Kiểu vũ khí: tầm đánh, cách bắn ---------- */
  // canChien: đánh gần. kieu: cách gây sát thương trong tran-dau.js
  RDT.KIEU_VK = {
    bua:    { ten: 'Búa',      tam: 70,  canChien: true,  kieu: 'can',   day: 22, chuanBi: 0.25 },
    cua:    { ten: 'Cưa',      tam: 65,  canChien: true,  kieu: 'can',   day: 0,  chuanBi: 0.05 },
    kiem:   { ten: 'Kiếm',     tam: 85,  canChien: true,  kieu: 'can',   day: 8,  chuanBi: 0.15 },
    sung:   { ten: 'Súng',     tam: 460, canChien: false, kieu: 'dan',   tocDo: 900 },
    phao:   { ten: 'Pháo',     tam: 560, canChien: false, kieu: 'phao',  day: 15 },
    lua:    { ten: 'Phun lửa', tam: 170, canChien: false, kieu: 'phun' },
    tesla:  { ten: 'Tesla',    tam: 240, canChien: false, kieu: 'set' },
    laser:  { ten: 'Laser',    tam: 640, canChien: false, kieu: 'tia',   chuanBi: 0.45 },
    tenlua: { ten: 'Tên lửa',  tam: 720, canChien: false, kieu: 'tenlua' }
  };

  /* ---------- Tuyệt chiêu & phụ kiện: tên và mô tả ---------- */
  RDT.ULT_TEN = {
    quatai: ['Quá Tải', 'Đánh mạnh và nhanh hơn trong 5 giây'],
    tenlua: ['Mưa Tên Lửa', 'Phóng 8 tên lửa đuổi theo đối thủ'],
    emp: ['Xung EMP', 'Làm đối thủ choáng 2 giây và gây sát thương Điện'],
    hoiphuc: ['Hồi Phục', 'Hồi 20% máu và dập lửa'],
    sieupao: ['Siêu Pháo', 'Nạp năng lượng rồi bắn tia Lửa cực mạnh'],
    lachan: ['Lá Chắn Thép', 'Không mất máu 3 giây, dội lại một nửa sát thương']
  };
  RDT.PK_NGAN = { khien: 'Khiên', sua: 'Sửa chữa', min: 'Mìn', khoi: 'Bom khói', namcham: 'Nam châm', phanluc: 'Lướt', gai: 'Giáp gai', tangtoc: 'Tăng tốc' };
  RDT.PK_TEN = {
    khien: 'Bật khiên chặn 70% sát thương trong 3 giây',
    sua: 'Sửa nhanh, hồi 12% máu',
    min: 'Ném mìn nổ khi đối thủ chạm vào',
    khoi: 'Thả khói: đối thủ dễ đánh trượt trong 3 giây',
    namcham: 'Hút đối thủ lại gần và làm choáng một chút',
    phanluc: 'Lướt nhanh, không trúng đòn trong chốc lát',
    gai: 'Giáp gai: dội lại 60% sát thương trong 4 giây',
    tangtoc: 'Vũ khí bắn nhanh gấp đôi trong 4 giây'
  };

  /* ---------- 80 LINH KIỆN ---------- */
  var LK = {};
  function them(o) { LK[o.id] = o; }

  // KHUNG (14): máu, giáp, khối lượng, hệ, dáng vẽ
  // dang: hop (hộp vuông), tron (tròn), cao (cao gầy), nem (hình nêm)
  [
    ['k_hop',    'Khung Hộp Thiếc',     1, 'giap', 'hop',  100, 0.05, 20],
    ['k_bep',    'Khung Bếp Than',      1, 'lua',  'tron',  92, 0.03, 18],
    ['k_pin',    'Khung Pin Con Thỏ',   1, 'dien', 'cao',   86, 0.03, 14],
    ['k_thep',   'Khung Thép Lá',       2, 'giap', 'hop',  112, 0.10, 26],
    ['k_lo',     'Khung Lò Rèn',        2, 'lua',  'tron', 104, 0.06, 22],
    ['k_tu',     'Khung Tụ Điện',       2, 'dien', 'cao',   96, 0.05, 18],
    ['k_tank',   'Khung Xe Tăng',       3, 'giap', 'nem',  130, 0.14, 34],
    ['k_nuilua', 'Khung Núi Lửa',       3, 'lua',  'hop',  116, 0.08, 26],
    ['k_sam',    'Khung Sấm Sét',       3, 'dien', 'tron', 106, 0.07, 22],
    ['k_titan',  'Khung Titan',         4, 'giap', 'hop',  138, 0.16, 36],
    ['k_phuong', 'Khung Phượng Hoàng',  4, 'lua',  'nem',  124, 0.10, 28],
    ['k_plasma', 'Khung Plasma',        4, 'dien', 'cao',  114, 0.09, 24],
    ['k_rong',   'Khung Rồng Thép',     5, 'giap', 'nem',  148, 0.18, 38],
    ['k_sao',    'Khung Lõi Sao',       5, 'dien', 'tron', 130, 0.12, 28]
  ].forEach(function (a) {
    them({ id: a[0], ten: a[1], bac: a[2], loai: 'khung', he: a[3], dang: a[4], mau: a[5], giap: a[6], kl: a[7] });
  });

  // CHÂN (12): kiểu, tốc độ, tải trọng, né, máu thêm
  // kieu: banh (bánh xe), xich (bánh xích), chan (2 chân), nhen (chân nhện), bay (đệm bay)
  [
    ['c_banh1', 'Bánh Xe Đẩy',     1, 'banh', 110, 33, 0.03, 10],
    ['c_chan1', 'Chân Lò Xo',      1, 'chan',  92, 34, 0.07, 14],
    ['c_xich1', 'Xích Máy Cày',    1, 'xich',  72, 46, 0.00, 24],
    ['c_banh2', 'Bánh Xe Đua',     2, 'banh', 135, 38, 0.04, 14],
    ['c_nhen2', 'Chân Nhện',       2, 'nhen', 100, 42, 0.12, 16],
    ['c_xich3', 'Xích Bọc Thép',   3, 'xich',  80, 60, 0.02, 38],
    ['c_chan3', 'Chân Kangaroo',   3, 'chan', 112, 52, 0.10, 24],
    ['c_bay4',  'Đệm Bay',         4, 'bay',  140, 52, 0.14, 20],
    ['c_nhen4', 'Chân Nhện Thép',  4, 'nhen', 116, 60, 0.15, 30],
    ['c_xich5', 'Xích Titan',      5, 'xich',  90, 78, 0.04, 58],
    ['c_bay5',  'Phản Lực Mây',    5, 'bay',  160, 64, 0.18, 30],
    ['c_chan5', 'Chân Thần Tốc',   5, 'chan', 140, 70, 0.14, 36]
  ].forEach(function (a) {
    them({ id: a[0], ten: a[1], bac: a[2], loai: 'chan', kieu: a[3], tocDo: a[4], tai: a[5], ne: a[6], mau: a[7], kl: 0 });
  });

  // VŨ KHÍ (24): kiểu, hệ, sát thương mỗi đòn, hồi chiêu (giây), khối lượng, tỉ lệ choáng (hệ Điện)
  [
    ['v_bua1',    'Búa Gỗ',            1, 'bua',    'giap', 4.2, 1.4,  8, 0],
    ['v_cua1',    'Cưa Tay',           1, 'cua',    'giap', 1.5, 0.5,  6, 0],
    ['v_na1',     'Súng Ná Su',        1, 'sung',   'giap', 1.8, 0.8,  4, 0],
    ['v_lua1',    'Bật Lửa Khổng Lồ',  1, 'lua',    'lua',  0.36, 0.15, 6, 0],
    ['v_chich1',  'Gậy Chích Điện',    1, 'kiem',   'dien', 2.6, 1.0,  5, 0.12],
    ['v_phao1',   'Pháo Bắp Rang',     1, 'phao',   'lua',  5.0, 2.2,  8, 0],
    ['v_cua2',    'Cưa Máy',           2, 'cua',    'giap', 1.7, 0.5,  8, 0],
    ['v_dinh2',   'Súng Bắn Đinh',     2, 'sung',   'giap', 1.3, 0.45, 6, 0],
    ['v_tesla2',  'Cuộn Tesla',        2, 'tesla',  'dien', 6.0, 2.2,  8, 0.25],
    ['v_phun2',   'Súng Phun Lửa',     2, 'lua',    'lua',  0.42, 0.15, 8, 0],
    ['v_tenlua2', 'Tên Lửa Mini',      2, 'tenlua', 'lua',  2.2, 3.0,  9, 0],
    ['v_bua3',    'Búa Thủy Lực',      3, 'bua',    'giap', 5.2, 1.5, 12, 0],
    ['v_kiem3',   'Kiếm Điện',         3, 'kiem',   'dien', 3.0, 0.9,  8, 0.12],
    ['v_laser3',  'Súng Laser Đỏ',     3, 'laser',  'lua',  7.0, 2.8,  9, 0],
    ['v_phao3',   'Pháo Đá',           3, 'phao',   'giap', 6.5, 2.4, 12, 0],
    ['v_tesla3',  'Tháp Sét Mini',     3, 'tesla',  'dien', 6.5, 2.2, 10, 0.28],
    ['v_cua4',    'Lưỡi Cưa Kép',      4, 'cua',    'giap', 1.6, 0.45, 11, 0],
    ['v_lua4',    'Rồng Phun Lửa',     4, 'lua',    'lua',  0.5, 0.15, 10, 0],
    ['v_tenlua4', 'Bầy Tên Lửa Sét',   4, 'tenlua', 'dien', 2.0, 3.2, 12, 0.08],
    ['v_sung4',   'Súng Máy Gatling',  4, 'sung',   'giap', 1.0, 0.3, 12, 0],
    ['v_kiem5',   'Gươm Plasma',       5, 'kiem',   'lua',  3.4, 0.85, 10, 0],
    ['v_laser5',  'Pháo Laser Sao',    5, 'laser',  'dien', 9.0, 2.8, 12, 0.15],
    ['v_bua5',    'Búa Sấm Sét',       5, 'bua',    'dien', 6.0, 1.5, 14, 0.2],
    ['v_phao5',   'Siêu Pháo Thép',    5, 'phao',   'giap', 8.0, 2.4, 14, 0]
  ].forEach(function (a) {
    them({ id: a[0], ten: a[1], bac: a[2], loai: 'vukhi', kieu: a[3], he: a[4], st: a[5], hoi: a[6], kl: a[7], choang: a[8] });
  });

  // LÕI (12): công suất (cộng vào tải trọng), hồi năng lượng/giây, tuyệt chiêu
  [
    ['l_pin1',   'Pin Đèn Pin',       1, 14, 6.0, 'quatai'],
    ['l_acquy1', 'Ắc Quy Xe Máy',     1, 18, 5.0, 'hoiphuc'],
    ['l_dong2',  'Lõi Đồng Đỏ',       2, 22, 6.0, 'tenlua'],
    ['l_hoi2',   'Lõi Hơi Nước',      2, 26, 5.0, 'lachan'],
    ['l_tu3',    'Lõi Tụ Sét',        3, 28, 6.5, 'emp'],
    ['l_lua3',   'Lõi Lò Phản Ứng',   3, 30, 5.5, 'sieupao'],
    ['l_xanh3',  'Lõi Lục Bảo',       3, 32, 5.2, 'hoiphuc'],
    ['l_tim4',   'Lõi Tử Tinh',       4, 36, 7.0, 'quatai'],
    ['l_bang4',  'Lõi Băng Hà',       4, 40, 6.0, 'lachan'],
    ['l_sao4',   'Lõi Sao Băng',      4, 38, 6.5, 'tenlua'],
    ['l_mt5',    'Lõi Mặt Trời',      5, 46, 7.0, 'sieupao'],
    ['l_vt5',    'Lõi Vũ Trụ',        5, 50, 7.5, 'emp']
  ].forEach(function (a) {
    them({ id: a[0], ten: a[1], bac: a[2], loai: 'loi', congSuat: a[3], hoiNL: a[4], ult: a[5], kl: 6 });
  });

  // ĐẦU (10): kiểu vẽ, chí mạng, chính xác (giảm né của đối thủ), máu thêm, khối lượng
  [
    ['d_xo',     'Đầu Xô Nước',     1, 'mu',    0.05, 0.00,  6, 3],
    ['d_den',    'Đầu Đèn Pin',     1, 'mot',   0.08, 0.05,  2, 2],
    ['d_kinh2',  'Kính Bảo Hộ',     2, 'kinh',  0.10, 0.05,  8, 3],
    ['d_anten2', 'Ăng-ten Dò Sóng', 2, 'anten', 0.06, 0.12,  6, 2],
    ['d_mot3',   'Mắt Thần',        3, 'mot',   0.14, 0.08, 10, 3],
    ['d_sung3',  'Mũ Sừng Trâu',    3, 'sung',  0.08, 0.04, 20, 5],
    ['d_radar4', 'Radar Xoay',      4, 'anten', 0.12, 0.16, 12, 3],
    ['d_mu4',    'Mũ Hiệp Sĩ',      4, 'mu',    0.10, 0.06, 28, 6],
    ['d_ai5',    'Đầu Trí Tuệ',     5, 'kinh',  0.20, 0.15, 20, 3],
    ['d_rong5',  'Đầu Rồng',        5, 'sung',  0.16, 0.10, 35, 6]
  ].forEach(function (a) {
    them({ id: a[0], ten: a[1], bac: a[2], loai: 'dau', kieu: a[3], chiMang: a[4], chinhXac: a[5], mau: a[6], kl: a[7] });
  });

  // PHỤ KIỆN (8): kiểu, hồi chiêu (giây), khối lượng
  [
    ['p_khien',   'Khiên Năng Lượng', 1, 'khien',   12, 4],
    ['p_sua',     'Bộ Sửa Chữa',      1, 'sua',     15, 4],
    ['p_min',     'Mìn Từ Tính',      2, 'min',     10, 5],
    ['p_khoi',    'Bom Khói',         2, 'khoi',    13, 3],
    ['p_namcham', 'Nam Châm Hút',     3, 'namcham', 10, 6],
    ['p_phanluc', 'Tên Lửa Đẩy',      3, 'phanluc',  8, 5],
    ['p_gai',     'Giáp Gai',         4, 'gai',     14, 7],
    ['p_tangtoc', 'Bộ Tăng Tốc',      5, 'tangtoc', 14, 4]
  ].forEach(function (a) {
    them({ id: a[0], ten: a[1], bac: a[2], loai: 'pk', kieu: a[3], hoi: a[4], kl: a[5] });
  });

  RDT.LK = LK;
  RDT.DS_LK = Object.keys(LK).map(function (k) { return LK[k]; });

  /* ---------- Robot ban đầu của người chơi ---------- */
  RDT.BAT_DAU = {
    khung: 'k_hop', chan: 'c_banh1', tay1: 'v_bua1', tay2: 'v_na1',
    loi: 'l_pin1', dau: 'd_xo', pk: 'p_khien'
  };

  /* ---------- 5 GIẢI ĐẤU, 40 ĐỐI THỦ ----------
     Mỗi đối thủ: tên, màu sơn, linh kiện [khung, chân, tay1, tay2, lõi, đầu, phụ kiện], lời chào.
     Cấp nâng cấp và hệ số sức mạnh nằm ở CB.DOI_THU (can-bang.js). */
  function dt(ten, mau, p, loi) {
    return { ten: ten, mau: mau, lk: { khung: p[0], chan: p[1], tay1: p[2], tay2: p[3], loi: p[4], dau: p[5], pk: p[6] }, loi: loi };
  }
  RDT.GIAI = [
    {
      ten: 'Giải Sân Sau', mo_ta: 'Sân sau nhà bác thợ sửa xe. Nơi mọi nhà vô địch bắt đầu!',
      nen: ['#9fd9ff', '#e8f6ff'], san: '#7bbf4a', icon: '🏡',
      doiThu: [
        dt('Thùng Rác Lắc Lư', '#6f9f6a', ['k_hop', 'c_banh1', 'v_na1', null, 'l_pin1', 'd_xo', null], 'Tớ chỉ muốn được đổ rác thôi…'),
        dt('Nồi Cơm Điện', '#f2f2f2', ['k_pin', 'c_chan1', 'v_chich1', null, 'l_pin1', 'd_den', null], 'Cơm chín rồi! Đấu thôi!'),
        dt('Xe Đẩy Tí Hon', '#f6c343', ['k_hop', 'c_banh1', 'v_cua1', null, 'l_pin1', 'd_xo', null], 'Vèo vèo vèo!'),
        dt('Quạt Máy Nổi Giận', '#4aa3df', ['k_pin', 'c_chan1', 'v_chich1', 'v_na1', 'l_acquy1', 'd_den', null], 'Gió cấp 3 đây!'),
        dt('Ấm Siêu Tốc', '#e05a47', ['k_bep', 'c_banh1', 'v_lua1', null, 'l_pin1', 'd_xo', 'p_sua'], 'Sôi sùng sục rồi đấy!'),
        dt('Máy Giặt Xoay Vòng', '#d0e4f0', ['k_hop', 'c_xich1', 'v_bua1', 'v_na1', 'l_acquy1', 'd_xo', 'p_khien'], 'Vắt khô cậu luôn!'),
        dt('Lò Nướng Bánh', '#c76b3a', ['k_bep', 'c_chan1', 'v_phao1', 'v_lua1', 'l_pin1', 'd_den', 'p_sua'], 'Bánh nóng giòn ra lò!'),
        dt('Vua Đồng Nát', '#8a6d4b', ['k_hop', 'c_xich1', 'v_bua1', 'v_phao1', 'l_acquy1', 'd_den', 'p_khien'], 'Ta là vua của mọi đống sắt vụn! Ha ha!')
      ]
    },
    {
      ten: 'Giải Thành Phố', mo_ta: 'Đấu trường giữa quảng trường, đèn sáng rực.',
      nen: ['#ffb37a', '#ffe2c2'], san: '#8d8d97', icon: '🏙️',
      doiThu: [
        dt('Đèn Giao Thông', '#e2b93b', ['k_tu', 'c_chan1', 'v_tesla2', 'v_na1', 'l_pin1', 'd_anten2', 'p_khien'], 'Đèn đỏ! Đứng lại!'),
        dt('Xe Rác Thép', '#3f8f5a', ['k_thep', 'c_xich1', 'v_cua2', 'v_dinh2', 'l_hoi2', 'd_xo', 'p_sua'], 'Dọn sạch cậu!'),
        dt('Lò Bánh Mì', '#d99a4e', ['k_lo', 'c_banh2', 'v_phun2', 'v_phao1', 'l_dong2', 'd_kinh2', 'p_khoi'], 'Bánh mì nóng đây!'),
        dt('Robot Giao Hàng', '#ff8a3d', ['k_tu', 'c_banh2', 'v_dinh2', 'v_tenlua2', 'l_dong2', 'd_anten2', 'p_min'], 'Giao hàng tận… mặt!'),
        dt('Cột Điện Nhảy Múa', '#6a6f7a', ['k_tu', 'c_nhen2', 'v_tesla2', 'v_chich1', 'l_pin1', 'd_kinh2', 'p_khien'], 'Rẹt rẹt! Tớ đang nhảy!'),
        dt('Máy Xúc Mini', '#f5b700', ['k_thep', 'c_xich1', 'v_bua1', 'v_cua2', 'l_hoi2', 'd_kinh2', 'p_sua'], 'Xúc một phát là xong!'),
        dt('Cẩu Tháp Con', '#ffcf3f', ['k_lo', 'c_nhen2', 'v_tenlua2', 'v_phun2', 'l_dong2', 'd_anten2', 'p_min'], 'Nhìn lên đây này!'),
        dt('Thị Trưởng Thép', '#2d4b8f', ['k_thep', 'c_banh2', 'v_cua2', 'v_tesla2', 'l_hoi2', 'd_kinh2', 'p_khien'], 'Thành phố này là của ta!')
      ]
    },
    {
      ten: 'Giải Quốc Gia', mo_ta: 'Sân vận động lớn, cả nước đang xem!',
      nen: ['#7dd0a4', '#d7f5e4'], san: '#5f7a52', icon: '🏟️',
      doiThu: [
        dt('Trâu Sắt', '#5b5148', ['k_tank', 'c_xich1', 'v_bua3', 'v_dinh2', 'l_hoi2', 'd_sung3', 'p_khien'], 'Ủm bò! Húc đây!'),
        dt('Rắn Lửa', '#e24b2a', ['k_nuilua', 'c_nhen2', 'v_phun2', 'v_laser3', 'l_lua3', 'd_mot3', 'p_khoi'], 'Xì xì… nóng lắm đó!'),
        dt('Sấm Sét Miền Trung', '#4b6ef2', ['k_sam', 'c_chan3', 'v_tesla3', 'v_kiem3', 'l_tu3', 'd_kinh2', 'p_namcham'], 'Đùng đoàng!'),
        dt('Hổ Máy', '#f08a1d', ['k_nuilua', 'c_chan3', 'v_kiem3', 'v_cua2', 'l_xanh3', 'd_sung3', 'p_phanluc'], 'Gừ… gừ…'),
        dt('Đại Bàng Thép', '#9aa5b5', ['k_thep', 'c_chan3', 'v_phao3', 'v_laser3', 'l_lua3', 'd_mot3', 'p_phanluc'], 'Ta nhìn thấy hết!'),
        dt('Bão Cát', '#d8b46a', ['k_sam', 'c_banh2', 'v_tesla3', 'v_tenlua2', 'l_tu3', 'd_anten2', 'p_khoi'], 'Cát bay mù mịt!'),
        dt('Kỵ Sĩ Đồng', '#b87333', ['k_tank', 'c_xich3', 'v_bua3', 'v_phao3', 'l_xanh3', 'd_sung3', 'p_khien'], 'Vì danh dự!'),
        dt('Tướng Quân Sắt', '#7a1f1f', ['k_tank', 'c_xich3', 'v_kiem3', 'v_laser3', 'l_lua3', 'd_mot3', 'p_namcham'], 'Chưa ai qua được ta!')
      ]
    },
    {
      ten: 'Giải Châu Lục', mo_ta: 'Đấu trường trên núi tuyết, đối thủ khắp nơi đổ về.',
      nen: ['#9db8ff', '#eef2ff'], san: '#d9e3f0', icon: '🏔️',
      doiThu: [
        dt('Ninja Điện', '#283044', ['k_plasma', 'c_nhen4', 'v_kiem3', 'v_tesla3', 'l_tu3', 'd_radar4', 'p_phanluc'], 'Nhanh như chớp!'),
        dt('Gấu Bắc Cực', '#eaf3ff', ['k_titan', 'c_xich3', 'v_cua4', 'v_bua3', 'l_bang4', 'd_mu4', 'p_sua'], 'Ôm cái nào!'),
        dt('Samurai Lửa', '#c0392b', ['k_phuong', 'c_chan3', 'v_kiem3', 'v_lua4', 'l_tim4', 'd_mot3', 'p_khoi'], 'Một nhát là đủ.'),
        dt('Đấu Sĩ Sa Mạc', '#d4a24c', ['k_titan', 'c_bay4', 'v_sung4', 'v_phao3', 'l_sao4', 'd_radar4', 'p_min'], 'Nắng gió sa mạc đây!'),
        dt('Kangaroo Thép', '#8c6d52', ['k_titan', 'c_chan3', 'v_bua3', 'v_cua4', 'l_tim4', 'd_mu4', 'p_namcham'], 'Bật nhảy… đấm!'),
        dt('Sói Tuyết', '#9fb4c8', ['k_plasma', 'c_bay4', 'v_tenlua4', 'v_tesla3', 'l_sao4', 'd_radar4', 'p_khoi'], 'Hú… u… u!'),
        dt('Pharaoh Vàng', '#e8c547', ['k_phuong', 'c_nhen4', 'v_laser3', 'v_lua4', 'l_bang4', 'd_mu4', 'p_gai'], 'Lời nguyền kim tự tháp!'),
        dt('Hoàng Đế Bánh Răng', '#5a3d8a', ['k_titan', 'c_nhen4', 'v_cua4', 'v_tenlua4', 'l_tim4', 'd_radar4', 'p_gai'], 'Mọi bánh răng phải quỳ xuống!')
      ]
    },
    {
      ten: 'Siêu Cúp Vũ Trụ', mo_ta: 'Đấu trường trên trạm vũ trụ. Trận chung kết của mọi trận chung kết!',
      nen: ['#1a1446', '#3a2c7a'], san: '#4a4f6a', icon: '🚀',
      doiThu: [
        dt('Vệ Tinh Lạc', '#c9d1e0', ['k_sao', 'c_bay4', 'v_laser5', 'v_tenlua4', 'l_vt5', 'd_radar4', 'p_khien'], 'Bíp… bíp… đã khóa mục tiêu.'),
        dt('Sao Chổi Đỏ', '#ff5640', ['k_phuong', 'c_bay5', 'v_kiem5', 'v_lua4', 'l_mt5', 'd_ai5', 'p_phanluc'], 'Đuôi ta toàn lửa!'),
        dt('Người Sao Hỏa', '#c1440e', ['k_rong', 'c_nhen4', 'v_phao5', 'v_sung4', 'l_bang4', 'd_rong5', 'p_sua'], 'Chào người Trái Đất!'),
        dt('Thiên Thạch', '#6b5e55', ['k_rong', 'c_xich5', 'v_bua5', 'v_cua4', 'l_tim4', 'd_mu4', 'p_namcham'], 'RẦM!'),
        dt('Bóng Ma Tinh Vân', '#a77bff', ['k_sao', 'c_bay5', 'v_tesla3', 'v_laser5', 'l_vt5', 'd_ai5', 'p_khoi'], 'Cậu có thấy ta không?'),
        dt('Hố Đen Nhỏ', '#191925', ['k_rong', 'c_chan5', 'v_bua5', 'v_phao5', 'l_mt5', 'd_rong5', 'p_namcham'], 'Lại đây… lại đây…'),
        dt('Siêu Tân Tinh', '#ffd447', ['k_sao', 'c_chan5', 'v_kiem5', 'v_laser5', 'l_mt5', 'd_ai5', 'p_tangtoc'], 'Ta sắp phát nổ… vì vui!'),
        dt('Rô-bốt Vô Cực', '#e6e6ff', ['k_rong', 'c_bay5', 'v_kiem5', 'v_tenlua4', 'l_vt5', 'd_ai5', 'p_gai'], 'Ta là trận cuối cùng. Hãy cho ta thấy sức mạnh!')
      ]
    }
  ];

  /* ---------- 20 NHIỆM VỤ ----------
     dem: tên bộ đếm trong save.tk (thống kê) hoặc hàm tính, can: số cần đạt, thuong: ốc vít */
  RDT.NHIEM_VU = [
    { id: 'nv1',  ten: 'Thắng trận đầu tiên',            dem: 'thang',     can: 1,   thuong: 60 },
    { id: 'nv2',  ten: 'Thắng 10 trận',                   dem: 'thang',     can: 10,  thuong: 150 },
    { id: 'nv3',  ten: 'Thắng 40 trận',                   dem: 'thang',     can: 40,  thuong: 900 },
    { id: 'nv4',  ten: 'Thắng 120 trận',                  dem: 'thang',     can: 120, thuong: 6000 },
    { id: 'nv5',  ten: 'Hạ Vua Đồng Nát (trùm giải 1)',   dem: 'giai',      can: 1,   thuong: 200 },
    { id: 'nv6',  ten: 'Hạ Thị Trưởng Thép (trùm giải 2)', dem: 'giai',     can: 2,   thuong: 700 },
    { id: 'nv7',  ten: 'Hạ Tướng Quân Sắt (trùm giải 3)', dem: 'giai',      can: 3,   thuong: 2000 },
    { id: 'nv8',  ten: 'Hạ Hoàng Đế Bánh Răng (trùm giải 4)', dem: 'giai',  can: 4,   thuong: 5000 },
    { id: 'nv9',  ten: 'Nâng một linh kiện lên +3',        dem: 'capCao',    can: 3,   thuong: 100 },
    { id: 'nv10', ten: 'Nâng một linh kiện lên +6',        dem: 'capCao',    can: 6,   thuong: 500 },
    { id: 'nv11', ten: 'Nâng một linh kiện lên +10',       dem: 'capCao',    can: 10,  thuong: 4000 },
    { id: 'nv12', ten: 'Sở hữu 15 linh kiện',              dem: 'soLK',      can: 15,  thuong: 300 },
    { id: 'nv13', ten: 'Sở hữu 40 linh kiện',              dem: 'soLK',      can: 40,  thuong: 2500 },
    { id: 'nv14', ten: 'Dùng tuyệt chiêu 25 lần',          dem: 'ult',       can: 25,  thuong: 250 },
    { id: 'nv15', ten: 'Dùng phụ kiện 60 lần',             dem: 'pk',        can: 60,  thuong: 400 },
    { id: 'nv16', ten: 'Thắng 10 trận bằng vũ khí khắc hệ đối thủ', dem: 'khac', can: 10, thuong: 600 },
    { id: 'nv17', ten: 'Thu 30 ngôi sao',                  dem: 'sao',       can: 30,  thuong: 500 },
    { id: 'nv18', ten: 'Thu 100 ngôi sao',                 dem: 'sao',       can: 100, thuong: 6000 },
    { id: 'nv19', ten: 'Đạt hạng 10 ở Leo Hạng',           dem: 'hang',      can: 10,  thuong: 1000 },
    { id: 'nv20', ten: 'Đạt hạng 30 ở Leo Hạng',           dem: 'hang',      can: 30,  thuong: 8000 }
  ];

  /* ---------- Màu sơn (mở bằng ngôi sao) ---------- */
  RDT.SON = [
    { mau: '#e74c3c', sao: 0 },  { mau: '#3498db', sao: 0 },  { mau: '#2ecc71', sao: 5 },
    { mau: '#f1c40f', sao: 10 }, { mau: '#9b59b6', sao: 20 }, { mau: '#ff7eb6', sao: 30 },
    { mau: '#1abc9c', sao: 45 }, { mau: '#34495e', sao: 60 }, { mau: '#ffffff', sao: 80 },
    { mau: '#ffb000', sao: 100 }
  ];
})();
