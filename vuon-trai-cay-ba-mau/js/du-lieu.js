/* =====================================================================
 * DỮ LIỆU GAME: trái cây, kẹo đặc biệt, vật cản, trợ giúp, khu vườn,
 * món trang trí, nhiệm vụ hằng ngày.
 * ===================================================================== */
(function (G) {
  'use strict';

  // 6 loại trái cây (mỗi loại một màu và một hình dáng riêng để dễ phân biệt)
  var QUA = [
    { ten: 'Táo đỏ',      mau: '#e53935', sang: '#ff8a80', toi: '#8e1b1b' },
    { ten: 'Cam',         mau: '#fb8c00', sang: '#ffcc80', toi: '#a0522d' },
    { ten: 'Khế vàng',    mau: '#fdd835', sang: '#fff59d', toi: '#b08c00' },
    { ten: 'Lê xanh',     mau: '#7cb342', sang: '#ccff90', toi: '#33691e' },
    { ten: 'Việt quất',   mau: '#3f7fe0', sang: '#9fc3ff', toi: '#1a3a80' },
    { ten: 'Nho tím',     mau: '#8e44ad', sang: '#d7a6f0', toi: '#4a1a63' },
  ];

  // Kẹo đặc biệt
  var DAC_BIET = {
    rowS:    { ten: 'Quả sọc ngang', mo: 'Ghép 4 quả thành hàng dọc → phá cả một hàng ngang.' },
    colS:    { ten: 'Quả sọc dọc',   mo: 'Ghép 4 quả thành hàng ngang → phá cả một cột.' },
    bomb:    { ten: 'Bom hoa',        mo: 'Ghép hình chữ L hoặc T → nổ một vùng quanh nó.' },
    rainbow: { ten: 'Cầu vồng',       mo: 'Ghép 5 quả thẳng hàng → đổi chỗ với một quả để phá hết quả cùng màu.' },
    bee:     { ten: 'Ong mật',        mo: 'Ghép 4 quả thành hình vuông → ong bay tới chỗ cần phá nhất.' },
  };

  // Vật cản (8 loại) — màn đầu tiên xuất hiện và lời giới thiệu
  var VAT_CAN = {
    ice:   { ten: 'Băng',        man: 3,  mo: 'Băng nằm dưới quả. Ghép quả ngay trên ô băng để làm vỡ băng (băng dày cần 2 lần).' },
    crate: { ten: 'Thùng gỗ',    man: 8,  mo: 'Thùng gỗ chặn ô. Ghép quả sát bên cạnh để đập thùng, mỗi lần mất 1 lớp.' },
    lock:  { ten: 'Dây leo',     man: 14, mo: 'Quả bị dây leo quấn không đổi chỗ được. Ghép quả đó để cắt dây.' },
    seed:  { ten: 'Hạt dẻ',      man: 20, mo: 'Đưa hạt dẻ rơi xuống hàng dưới cùng (có mũi tên) để thu về giỏ.' },
    gift:  { ten: 'Hộp quà',     man: 26, mo: 'Ghép sát bên hộp quà để mở: bên trong có quả đặc biệt!' },
    mud:   { ten: 'Bùn lan',     man: 50, mo: 'Bùn lan sang ô bên cạnh sau mỗi lượt bạn không phá được vũng bùn nào. Ghép sát bên để dọn.' },
    stone: { ten: 'Đá thần',     man: 65, mo: 'Đá thần chỉ vỡ khi trúng hiệu ứng của quả đặc biệt (sọc, bom, ong, cầu vồng).' },
    timer: { ten: 'Quả hẹn giờ', man: 80, mo: 'Quả có đồng hồ đếm lùi theo lượt. Phá nó trước khi về 0, nếu không sẽ thua màn!' },
  };

  // Trợ giúp (6 loại). man = màn mở khoá.
  var TRO_GIUP = {
    bua:     { ten: 'Búa gỗ',         icon: '🔨', man: 6,  mo: 'Đập vỡ 1 ô bất kỳ.' },
    doiCho:  { ten: 'Găng đổi chỗ',   icon: '🧤', man: 10, mo: 'Đổi chỗ 2 quả cạnh nhau, không cần tạo hàng.' },
    caoHang: { ten: 'Cào cỏ',         icon: '🧹', man: 16, mo: 'Phá cả một hàng ngang.' },
    xengCot: { ten: 'Xẻng',           icon: '🪏', man: 22, mo: 'Phá cả một cột dọc.' },
    khoiDau: { ten: 'Khởi đầu hoa',   icon: '🎁', man: 12, mo: 'Dùng trước màn: bắt đầu với 1 bom hoa và 1 quả sọc.', truocMan: true },
    themLuot:{ ten: '+5 lượt',        icon: '➕', man: 1,  mo: 'Khi hết lượt: chơi thêm 5 lượt.', anTrongMan: true },
  };

  // 5 khu vườn, mỗi khu 8 món trang trí. gia = số sao cần.
  // x, y: vị trí trong khung vườn ảo 1000 × 600. Ba kiểu (bien) chọn màu.
  var KHU_VUON = [
    {
      id: 'san', ten: 'Sân Trước Nhà', man: [1, 30],
      truyen: 'Bà Tư nhờ bé Na sửa lại khoảng sân trước nhà đã cũ. Cùng làm cho sân sáng sủa lại nào!',
      xong: 'Sân trước đẹp như mới! Bà Tư dắt bé Na ra phía sau, nơi có cái ao sen bị bỏ quên.',
      mon: [
        { id: 'loiDi',   ten: 'Lối đi lát đá',    gia: 1, x: 500, y: 470 },
        { id: 'hangRao', ten: 'Hàng rào tre',     gia: 1, x: 500, y: 330 },
        { id: 'cong',    ten: 'Cổng gỗ',          gia: 2, x: 500, y: 300 },
        { id: 'chauHoa', ten: 'Chậu hoa',         gia: 2, x: 300, y: 450 },
        { id: 'hopThu',  ten: 'Hộp thư',          gia: 3, x: 700, y: 400 },
        { id: 'gheDa',   ten: 'Ghế đá',           gia: 3, x: 180, y: 520 },
        { id: 'denLong', ten: 'Đèn lồng',         gia: 4, x: 820, y: 330 },
        { id: 'gieng',   ten: 'Giếng nước',       gia: 4, x: 860, y: 500 },
      ],
    },
    {
      id: 'ao', ten: 'Ao Sen', man: [31, 60],
      truyen: 'Ao sen ngày xưa bà hay ngồi ngắm giờ đầy rong rêu. Làm sạch ao và trồng lại sen nhé!',
      xong: 'Ao sen nở rộ, cá bơi tung tăng. Phía xa là vườn cây ăn trái của ông ngày trước…',
      mon: [
        { id: 'matAo',   ten: 'Làm sạch mặt ao',  gia: 2, x: 500, y: 430 },
        { id: 'daVen',   ten: 'Đá ven ao',        gia: 2, x: 500, y: 520 },
        { id: 'hoaSen',  ten: 'Hoa sen',          gia: 3, x: 420, y: 430 },
        { id: 'cauTre',  ten: 'Cầu tre',          gia: 3, x: 560, y: 410 },
        { id: 'caKoi',   ten: 'Đàn cá',           gia: 3, x: 330, y: 470 },
        { id: 'cayLieu', ten: 'Cây liễu',         gia: 4, x: 150, y: 360 },
        { id: 'denDa',   ten: 'Đèn đá',           gia: 4, x: 820, y: 470 },
        { id: 'choiCau', ten: 'Chòi câu cá',      gia: 5, x: 820, y: 340 },
      ],
    },
    {
      id: 'vuon', ten: 'Vườn Cây Ăn Trái', man: [61, 90],
      truyen: 'Vườn của ông có đủ táo, cam, khế, nho. Trồng lại cây để vườn sai trái như xưa!',
      xong: 'Vườn sai trĩu quả! Bà muốn dựng một nhà kính trồng hoa cho cả nhà.',
      mon: [
        { id: 'cayTao',  ten: 'Cây táo',          gia: 3, x: 180, y: 330 },
        { id: 'cayCam',  ten: 'Cây cam',          gia: 3, x: 400, y: 300 },
        { id: 'cayKhe',  ten: 'Cây khế',          gia: 3, x: 620, y: 310 },
        { id: 'gianNho', ten: 'Giàn nho',         gia: 4, x: 840, y: 330 },
        { id: 'thang',   ten: 'Thang hái quả',    gia: 4, x: 470, y: 420 },
        { id: 'xeCut',   ten: 'Xe cút kít',       gia: 4, x: 300, y: 500 },
        { id: 'buNhin',  ten: 'Bù nhìn',          gia: 5, x: 720, y: 470 },
        { id: 'roQua',   ten: 'Rổ trái cây',      gia: 5, x: 540, y: 530 },
      ],
    },
    {
      id: 'kinh', ten: 'Nhà Kính Hoa', man: [91, 120],
      truyen: 'Dựng nhà kính để trồng hồng, hướng dương và đón bướm về chơi.',
      xong: 'Nhà kính rực rỡ sắc hoa! Chỉ còn ngọn đồi phía sau, nơi ngắm hoàng hôn đẹp nhất.',
      mon: [
        { id: 'khungKinh', ten: 'Khung nhà kính', gia: 3, x: 500, y: 300 },
        { id: 'keCay',     ten: 'Kệ cây',         gia: 3, x: 500, y: 400 },
        { id: 'hoaHong',   ten: 'Hoa hồng',       gia: 4, x: 230, y: 470 },
        { id: 'huongDuong',ten: 'Hoa hướng dương',gia: 4, x: 780, y: 440 },
        { id: 'voiTuoi',   ten: 'Vòi tưới',       gia: 4, x: 640, y: 520 },
        { id: 'xichDu',    ten: 'Xích đu',        gia: 5, x: 120, y: 420 },
        { id: 'toChim',    ten: 'Tổ chim',        gia: 5, x: 900, y: 260 },
        { id: 'buom',      ten: 'Đàn bướm',       gia: 5, x: 400, y: 220 },
      ],
    },
    {
      id: 'doi', ten: 'Chòi Đồi Hoàng Hôn', man: [121, 150],
      truyen: 'Lên đồi dựng chòi nghỉ để cả nhà cùng ngắm hoàng hôn.',
      xong: 'Khu vườn đã hoàn thành! Cả nhà quây quần trên đồi, pháo hoa rực trời. Cảm ơn bạn đã giúp bà Tư!',
      mon: [
        { id: 'bacDa',   ten: 'Bậc đá lên đồi',   gia: 3, x: 300, y: 500 },
        { id: 'choi',    ten: 'Chòi nghỉ',        gia: 4, x: 520, y: 330 },
        { id: 'banTra',  ten: 'Bàn trà',          gia: 4, x: 520, y: 440 },
        { id: 'coiXay',  ten: 'Cối xay gió',      gia: 4, x: 830, y: 300 },
        { id: 'hoaDao',  ten: 'Cây hoa đào',      gia: 5, x: 170, y: 330 },
        { id: 'denDay',  ten: 'Đèn dây',          gia: 5, x: 520, y: 260 },
        { id: 'dieu',    ten: 'Diều sáo',         gia: 5, x: 740, y: 200 },
        { id: 'phaoHoa', ten: 'Pháo hoa',         gia: 6, x: 380, y: 190 },
      ],
    },
  ];

  // Tên ba kiểu màu cho món trang trí
  var BIEN_THE = ['Mộc mạc', 'Tươi sáng', 'Cổ điển'];

  // Nhiệm vụ hằng ngày: loai, mô tả, mục tiêu cơ bản, phần thưởng
  var NHIEM_VU_NGAY = [
    { loai: 'quaMau0',  mo: 'Phá {n} quả táo đỏ',   n: 120, thuong: { xu: 60 } },
    { loai: 'quaMau1',  mo: 'Phá {n} quả cam',       n: 120, thuong: { xu: 60 } },
    { loai: 'quaMau2',  mo: 'Phá {n} quả khế',       n: 120, thuong: { xu: 60 } },
    { loai: 'quaMau3',  mo: 'Phá {n} quả lê xanh',   n: 120, thuong: { xu: 60 } },
    { loai: 'quaMau4',  mo: 'Phá {n} quả việt quất', n: 120, thuong: { xu: 60 } },
    { loai: 'quaMau5',  mo: 'Phá {n} quả nho',       n: 120, thuong: { xu: 60 } },
    { loai: 'thang',    mo: 'Thắng {n} màn',         n: 3,   thuong: { xu: 80, sao: 1 } },
    { loai: 'taoSoc',   mo: 'Tạo {n} quả sọc',       n: 8,   thuong: { tg: 'bua' } },
    { loai: 'taoBom',   mo: 'Tạo {n} bom hoa',       n: 5,   thuong: { tg: 'caoHang' } },
    { loai: 'taoCV',    mo: 'Tạo {n} cầu vồng',      n: 2,   thuong: { tg: 'doiCho' } },
    { loai: 'taoOng',   mo: 'Tạo {n} ong mật',       n: 6,   thuong: { tg: 'xengCot' } },
    { loai: 'phaBang',  mo: 'Phá {n} lớp băng',      n: 40,  thuong: { xu: 70 } },
    { loai: 'baHoa',    mo: 'Đạt 3 hoa ở {n} màn',   n: 2,   thuong: { xu: 100, sao: 1 } },
  ];

  G.QUA = QUA;
  G.DAC_BIET = DAC_BIET;
  G.VAT_CAN = VAT_CAN;
  G.TRO_GIUP = TRO_GIUP;
  G.KHU_VUON = KHU_VUON;
  G.BIEN_THE = BIEN_THE;
  G.NHIEM_VU_NGAY = NHIEM_VU_NGAY;
})(typeof window !== 'undefined' ? (window.VTC = window.VTC || {}) : (global.VTC = global.VTC || {}));
