// =====================================================================
//  NINJA MÂY TRẮNG — DỮ LIỆU & CÂN BẰNG
//  File này chỉ chứa số liệu. Muốn chỉnh độ khó, tốc độ, máu, giá đồ…
//  thì sửa ở đây, không cần đụng tới logic.
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

// ---------------------------------------------------------------------
//  KHỐI HẰNG SỐ CÂN BẰNG (đơn vị: điểm ảnh, giây; 1 ô = 32 điểm ảnh)
// ---------------------------------------------------------------------
NJ.CB = {
  O: 32,                    // kích thước 1 ô gạch
  HANG: 18,                 // số hàng ô của mọi màn

  // ---- Vật lý ninja ----
  TRONG_LUC: 1900,          // gia tốc rơi
  ROI_TOI_DA: 720,          // tốc độ rơi tối đa
  CHAY: 210,                // tốc độ chạy tối đa
  TANG_TOC_DAT: 2200,       // gia tốc khi chạy trên đất
  TANG_TOC_KHONG: 1500,     // gia tốc khi đổi hướng trên không
  MA_SAT: 2600,             // phanh khi thả nút (đất thường)
  MA_SAT_BANG: 320,         // phanh trên băng (trơn)
  NHAY: 640,                // lực nhảy lần 1 (cao ~3,3 ô)
  NHAY_2: 560,              // lực nhảy lần 2 trên không (thêm ~2,5 ô)
  NHAY_THA_SOM: 0.45,       // thả nút nhảy sớm thì nhảy thấp (nhân vận tốc)
  COYOTE: 0.1,              // vẫn nhảy được ngay sau khi rời mép
  DEM_NHAY: 0.12,           // bấm nhảy hơi sớm trước khi chạm đất vẫn tính
  BAT_DAP: 470,             // nảy lên khi đạp đầu quái
  BAT_DAP_GIU: 660,         // nảy khi đạp quái mà đang giữ nút nhảy
  LO_XO: 1000,              // lực bật của lò xo (~8 ô)

  // ---- Kỹ năng ----
  LUOT_TOC: 640,            // Lướt: tốc độ
  LUOT_TG: 0.17,            // Lướt: thời gian
  LUOT_HOI: 0.45,           // Lướt: thời gian hồi
  TUONG_TRUOT: 110,         // Bám tường: tốc độ trượt xuống
  TUONG_NHAY_X: 260,        // Bám tường: lực bật ngang khi nhảy tường
  TUONG_KHOA: 0.16,         // Bám tường: khoá điều khiển ngang sau khi bật
  BONG_TG: 1.4,             // Hoá bóng: thời gian
  BONG_HOI: 4,              // Hoá bóng: thời gian hồi

  // ---- Phi tiêu ----
  PT_TOC: 540,              // tốc độ bay
  PT_TG: [0.5, 0.65, 0.8, 0.95],      // tầm bay (giây) theo cấp nâng "Phi tiêu xa"
  PT_HOI: [0.4, 0.33, 0.27, 0.21],    // thời gian giữa 2 lần ném theo cấp "Ném nhanh"
  PT_NAY_TG: 1.3,           // phi tiêu nảy bay lâu hơn
  PT_NAY_LAN: 3,            // số lần nảy tường

  // ---- Máu ----
  MAU_DAU: 3,               // số tim lúc đầu (nâng cấp thêm tới 6)
  BAT_TU_SAU_DON: 1.3,      // nhấp nháy bất tử sau khi bị đánh
  DAY_LUI_X: 220,
  DAY_LUI_Y: 330,
  NAM_CHAM: [0, 75, 140],   // bán kính hút xu theo cấp "Nam châm"

  // ---- Đường cong độ khó ----
  // Mỗi màn chính (0..39) có độ khó d từ 0 tới 1.
  // 30% đầu (12 màn: cả Rừng Tre + 4 màn đầu Thành Cổ) rất dễ: d = 0,05 → 0,25.
  // Từ màn 13 độ khó nhảy vọt lên 0,45 rồi tăng dần tới 1,0 ở màn cuối.
  SO_MAN_DE: 12,
  DK_DE: [0.05, 0.25],
  DK_KHO: [0.45, 1.0],
  DK_BI_MAT: [0.55, 0.95],  // màn bí mật của thế giới 1..5

  // Các thông số dưới đây đều là [giá trị khi d=0, giá trị khi d=1]
  DAI_MAN: [140, 380],      // độ dài màn (ô)
  TI_LE_QUAI: [0.18, 0.8],  // xác suất có quái trong một đoạn đường
  QUAI_TOI_DA: [1, 3],      // số quái tối đa trong một đoạn
  TOC_QUAI: [0.75, 1.45],   // hệ số tốc độ quái
  KHOANG_CP: [36, 85],      // khoảng cách giữa 2 đèn lồng lưu (ô)
  TIM_RAI: [0.4, 0.07],     // xác suất có cơm nắm (hồi 1 tim) trong một đoạn
  KHE_MAX: [3, 5],          // khe vực rộng nhất (ô); >3 phải nhảy 2 lần
  BAY_NHIEU: [0.15, 0.75],  // tỉ lệ chọn đoạn nguy hiểm (bẫy, bệ di động, đá sụp…)
  DE_HOI_DAY_MAU: 0.3,      // d dưới mức này: đèn lồng hồi đầy tim; trên: chỉ hồi 1 tim

  // ---- Trùm ----
  TRUM_MAU_NHAN: 1,         // nhân máu mọi trùm
  TRUM_TOC_NHAN: 1,         // nhân tốc độ mọi trùm
  TRUM_HOI_KHI_THUA: 0.3,   // ninja hết tim thì trùm hồi lại 30% máu tối đa

  // ---- Phần thưởng & mốc ----
  GIAY_MOI_O: 1 / 2.9,      // thời gian chuẩn huy hiệu tốc độ = số ô × hệ số này + 10
  CUON_MO_BI_MAT: 18,       // số cuộn bí kíp (trên 24) trong một thế giới để mở màn bí mật
  XU_HOAN_THANH: 20,        // xu thưởng khi qua màn lần đầu
  XU_CUON: 10,              // xu thưởng mỗi cuộn bí kíp
  XU_TOC_DO: 30,            // xu thưởng huy hiệu tốc độ
};

// ---------------------------------------------------------------------
//  KỸ NĂNG (mở khoá khi hạ trùm của thế giới tương ứng)
// ---------------------------------------------------------------------
NJ.KY_NANG = [
  { id: 'dash',   ten: 'Lướt Gió',     icon: '💨', theGioi: 0,
    moTa: 'Lướt thật nhanh về phía trước, kể cả trên không. Lướt vào tường nứt để phá vỡ!' },
  { id: 'wall',   ten: 'Bám Tường',    icon: '🧗', theGioi: 1,
    moTa: 'Chạm tường khi đang rơi để bám và trượt chậm. Bấm nhảy để bật sang bên kia. Nhảy qua lại giữa hai bức tường để leo lên cao!' },
  { id: 'bounce', ten: 'Phi Tiêu Nảy', icon: '✨', theGioi: 2,
    moTa: 'Phi tiêu thành màu vàng, nảy khỏi tường 3 lần và xuyên qua quái. Chỉ phi tiêu vàng mới làm chuông vàng kêu và mở cổng!' },
  { id: 'shadow', ten: 'Hoá Bóng',     icon: '👤', theGioi: 3,
    moTa: 'Biến thành bóng đen trong chốc lát: không bị đau, đi xuyên qua quái và xuyên qua tường bóng tím.' },
];

// ---------------------------------------------------------------------
//  THẾ GIỚI (màu sắc, quái, đặc điểm riêng)
// ---------------------------------------------------------------------
NJ.THE_GIOI = [
  { id: 0, ten: 'Rừng Tre',          icon: '🎋', trum: 'gau',
    troi: ['#9fe3ff', '#e6fbff'], nui: '#8cc9a0', nui2: '#5fae7a',
    dat: '#7a5233', datToi: '#5b3b22', co: '#5cc94a', coSang: '#8be36f', gach: '#6b4a2e',
    quaiDat: ['soc', 'ech'], quaiBay: ['ong'], quaiDB: [],
    dacBiet: [] },
  { id: 1, ten: 'Thành Cổ',          icon: '🏯', trum: 'tuong',
    troi: ['#ffb46b', '#ffe3b0'], nui: '#c98f5f', nui2: '#a56b45',
    dat: '#8f8a83', datToi: '#6b6660', co: '#b9b2a6', coSang: '#d9d2c4', gach: '#7a746c',
    quaiDat: ['linh', 'soc'], quaiBay: ['doi'], quaiDB: ['cung'],
    dacBiet: ['bayTen'] },
  { id: 2, ten: 'Núi Lửa',           icon: '🌋', trum: 'rong',
    troi: ['#5a1f22', '#c9533a'], nui: '#4a2626', nui2: '#341b1b',
    dat: '#4b4040', datToi: '#332b2b', co: '#7a6a62', coSang: '#ff9a3c', gach: '#3e3535',
    quaiDat: ['slime', 'rua'], quaiBay: ['ong'], quaiDB: ['lua'],
    dacBiet: ['dung'] },
  { id: 3, ten: 'Núi Tuyết',         icon: '🏔️', trum: 'yeu',
    troi: ['#b8d8ff', '#f2f8ff'], nui: '#c9dcf2', nui2: '#9fbbe0',
    dat: '#6f8db0', datToi: '#4f6a8a', co: '#ffffff', coSang: '#e6f3ff', gach: '#5d7a9c',
    quaiDat: ['cut', 'cut'], quaiBay: ['doiBang'], quaiDB: ['tuyet'],
    dacBiet: ['bang', 'nhuBang'] },
  { id: 4, ten: 'Lâu Đài Bóng Tối',  icon: '🏰', trum: 'ninja',
    troi: ['#160f2e', '#3d2a6b'], nui: '#2a2048', nui2: '#1d1636',
    dat: '#3a3352', datToi: '#27223a', co: '#5d527f', coSang: '#8f7fd0', gach: '#2f2945',
    quaiDat: ['ninja', 'linh'], quaiBay: ['ma', 'doi'], quaiDB: ['nhen'],
    dacBiet: ['cua', 'bayTen'] },
];

// ---------------------------------------------------------------------
//  QUÁI VẬT
//  ai: kiểu hành động  |  hp: máu  |  toc: tốc độ cơ bản (nhân TOC_QUAI)
//  dap: đạp lên đầu được không  |  xu: xu rơi ra  |  batTu: không giết được
// ---------------------------------------------------------------------
NJ.QUAI = {
  soc:    { ten: 'Sóc Tre',        ai: 'walker',  w: 24, h: 20, hp: 1, toc: 55,  dap: true,  xu: 1, mau: '#c8783a' },
  ech:    { ten: 'Ếch Xanh',       ai: 'hopper',  w: 24, h: 18, hp: 1, toc: 70,  dap: true,  xu: 1, mau: '#46b04a', nhay: 520, chuKy: 1.7 },
  ong:    { ten: 'Ong Vàng',       ai: 'flyer',   w: 22, h: 18, hp: 1, toc: 1.6, dap: true,  xu: 1, mau: '#ffcc22', bienDo: 54 },
  linh:   { ten: 'Lính Gỗ',        ai: 'walker',  w: 24, h: 30, hp: 2, toc: 50,  dap: true,  xu: 2, mau: '#a0703c' },
  cung:   { ten: 'Bù Nhìn Cung',   ai: 'shooter', w: 24, h: 30, hp: 2, toc: 0,   dap: true,  xu: 2, mau: '#c9a86a', dan: 'ten', tocDan: 230, chuKy: 2.4, tam: 300 },
  doi:    { ten: 'Dơi Đêm',        ai: 'swooper', w: 24, h: 16, hp: 1, toc: 170, dap: true,  xu: 1, mau: '#5b4a7a', tam: 160 },
  slime:  { ten: 'Slime Lửa',      ai: 'walker',  w: 24, h: 18, hp: 1, toc: 45,  dap: true,  xu: 1, mau: '#ff7a2a' },
  rua:    { ten: 'Rùa Gai',        ai: 'walker',  w: 30, h: 22, hp: 3, toc: 38,  dap: false, xu: 3, mau: '#6f7f5a' },
  lua:    { ten: 'Cầu Lửa',        ai: 'lavaJumper', w: 20, h: 20, hp: 0, toc: 0, dap: false, xu: 0, mau: '#ffb22a', batTu: true, chuKy: 2.3, nhay: 820 },
  cut:    { ten: 'Cánh Cụt Trượt', ai: 'slider',  w: 24, h: 24, hp: 1, toc: 120, dap: true,  xu: 1, mau: '#2c3e5a' },
  tuyet:  { ten: 'Người Tuyết',    ai: 'shooter', w: 28, h: 32, hp: 2, toc: 0,   dap: true,  xu: 2, mau: '#ffffff', dan: 'bong', tocDan: 210, chuKy: 2.3, tam: 320 },
  doiBang:{ ten: 'Dơi Băng',       ai: 'swooper', w: 24, h: 16, hp: 1, toc: 200, dap: true,  xu: 1, mau: '#2f6fc0', tam: 170 },
  ninja:  { ten: 'Ninja Đen',      ai: 'ninja',   w: 22, h: 28, hp: 2, toc: 85,  dap: true,  xu: 3, mau: '#222233', chuKy: 2.2, tocDan: 260 },
  ma:     { ten: 'Hồn Ma',         ai: 'ghost',   w: 26, h: 26, hp: 2, toc: 42,  dap: false, xu: 2, mau: '#d9d2ff', tam: 230 },
  nhen:   { ten: 'Nhện Treo',      ai: 'spider',  w: 24, h: 20, hp: 1, toc: 260, dap: true,  xu: 2, mau: '#4a2b5e' },
};

// ---------------------------------------------------------------------
//  TRÙM (máu nhân thêm CB.TRUM_MAU_NHAN)
// ---------------------------------------------------------------------
NJ.TRUM = {
  gau:   { ten: 'Gấu Tre Khổng Lồ',  mau: 16, w: 70, h: 64, toc: 70,  mauSac: '#7b5230' },
  tuong: { ten: 'Tướng Giáp Đá',     mau: 22, w: 60, h: 72, toc: 65,  mauSac: '#8f8a83' },
  rong:  { ten: 'Rồng Lửa Con',      mau: 22, w: 76, h: 50, toc: 150, mauSac: '#e0442a' },
  yeu:   { ten: 'Yêu Tinh Tuyết',    mau: 26, w: 60, h: 70, toc: 80,  mauSac: '#e8f4ff' },
  ninja: { ten: 'Ninja Bóng Đêm',    mau: 32, w: 30, h: 40, toc: 140, mauSac: '#1a1030' },
};

// ---------------------------------------------------------------------
//  CỬA HÀNG NÂNG CẤP (giá theo từng cấp)
// ---------------------------------------------------------------------
NJ.NANG_CAP = [
  { id: 'tim',     ten: 'Thêm Tim',     icon: '❤️', moTa: 'Thêm 1 tim tối đa.',            gia: [150, 450, 1000] },
  { id: 'xa',      ten: 'Phi Tiêu Xa',  icon: '🎯', moTa: 'Phi tiêu bay xa hơn.',          gia: [100, 260, 550] },
  { id: 'nhanh',   ten: 'Ném Nhanh',    icon: '⚡', moTa: 'Ném phi tiêu liên tục hơn.',    gia: [120, 300, 650] },
  { id: 'namcham', ten: 'Nam Châm Xu',  icon: '🧲', moTa: 'Tự hút xu ở gần.',              gia: [200, 520] },
];

// Trang phục: màu băng đô + màu áo. Mở bằng xu hoặc bằng số cuộn bí kíp.
NJ.TRANG_PHUC = [
  { id: 'trang', ten: 'Mây Trắng',  ao: '#f4f7ff', bang: '#e8443a', gia: 0 },
  { id: 'xanh',  ten: 'Lá Tre',     ao: '#e9fbe4', bang: '#2fae4a', gia: 120 },
  { id: 'bien',  ten: 'Sóng Biển',  ao: '#e4f2ff', bang: '#2a7fe0', gia: 200 },
  { id: 'vang',  ten: 'Nắng Vàng',  ao: '#fff8e0', bang: '#f2b31b', gia: 300 },
  { id: 'hong',  ten: 'Hoa Đào',    ao: '#ffeef4', bang: '#f06ba0', gia: 400 },
  { id: 'tim',   ten: 'Hoa Cà',     ao: '#f3ecff', bang: '#8a5cf0', gia: 500 },
  { id: 'den',   ten: 'Đêm Đen',    ao: '#3a3a4a', bang: '#ff4a4a', cuon: 40 },
  { id: 'lua',   ten: 'Rồng Lửa',   ao: '#ffe2c8', bang: '#ff6a00', cuon: 70 },
  { id: 'cau',   ten: 'Cầu Vồng',   ao: '#ffffff', bang: 'cauvong', cuon: 100 },
  { id: 'vua',   ten: 'Ninja Vàng', ao: '#ffe680', bang: '#c0392b', cuon: 120 },
];

// ---------------------------------------------------------------------
//  BIỂN HƯỚNG DẪN (chữ hiện khi ninja đứng gần). {pc} cho máy tính, {dt} cho điện thoại
// ---------------------------------------------------------------------
NJ.BIEN = {
  chay:   { pc: 'Bấm ← → (hoặc A D) để chạy', dt: 'Giữ nút ◀ ▶ để chạy' },
  nhay:   { pc: 'Bấm Z hoặc Phím cách để nhảy', dt: 'Bấm nút NHẢY ⤒' },
  nhay2:  { pc: 'Đang bay, bấm nhảy lần nữa để nhảy 2 lần!', dt: 'Đang bay, bấm NHẢY lần nữa để nhảy 2 lần!' },
  nem:    { pc: 'Bấm X để ném phi tiêu', dt: 'Bấm nút ✦ để ném phi tiêu' },
  dap:    { pc: 'Nhảy lên đầu quái để đạp nó!', dt: 'Nhảy lên đầu quái để đạp nó!' },
  cuon:   { pc: 'Tìm 3 cuộn bí kíp 📜 giấu trong mỗi màn', dt: 'Tìm 3 cuộn bí kíp 📜 giấu trong mỗi màn' },
  den:    { pc: 'Chạm đèn lồng để lưu chỗ hồi sinh', dt: 'Chạm đèn lồng để lưu chỗ hồi sinh' },
  dich:   { pc: 'Chạy tới cổng đỏ để qua màn!', dt: 'Chạy tới cổng đỏ để qua màn!' },
  loxo:   { pc: 'Nhảy lên lò xo để bật thật cao', dt: 'Nhảy lên lò xo để bật thật cao' },
  dash:   { pc: 'Bấm C để Lướt. Lướt vào tường nứt để phá!', dt: 'Bấm nút 💨 để Lướt. Lướt vào tường nứt để phá!' },
  wall:   { pc: 'Chạm tường rồi bấm nhảy để bật lên. Leo qua lại!', dt: 'Chạm tường rồi bấm NHẢY để bật lên. Leo qua lại!' },
  bounce: { pc: 'Ném phi tiêu vàng trúng chuông để mở cổng', dt: 'Ném phi tiêu vàng trúng chuông để mở cổng' },
  shadow: { pc: 'Bấm V để Hoá Bóng và đi xuyên tường tím', dt: 'Bấm nút 👤 để Hoá Bóng và đi xuyên tường tím' },
  trum:   { pc: 'Cẩn thận! Trùm ở phía trước!', dt: 'Cẩn thận! Trùm ở phía trước!' },
  bang:   { pc: 'Băng rất trơn, chạy chậm thôi!', dt: 'Băng rất trơn, chạy chậm thôi!' },
};
