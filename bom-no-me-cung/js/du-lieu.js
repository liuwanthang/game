// =====================================================================
//  BOM NỔ MÊ CUNG — DỮ LIỆU: thế giới, quái, trùm, vật phẩm, nhân vật
//  (chỉ là mô tả & màu sắc; số liệu cân bằng nằm trong can-bang.js)
// =====================================================================

// ---------------- 8 thế giới ----------------
// kichThuoc: [rộng, cao] số ô (luôn lẻ); dacBiet: ô đặc biệt của thế giới
// mau: bảng màu để vẽ (nền, sàn 2 màu, tường, thùng, viền thùng)
var THE_GIOI = [
  { ten: 'Đồng Cỏ Xanh', icon: '🌼', kichThuoc: [11, 9], dacBiet: null,
    quaiMoi: ['chamXanh', 'bongBay'], quai: ['chamXanh', 'bongBay'], trum: 0,
    mau: { nen: '#7fcf5b', san1: '#a8e07f', san2: '#9cd873', tuong: '#8c97a6', tuongSang: '#b5bfcc', thung: '#d79a4f', thungVien: '#a86b2b', kieuThung: 'thung' } },
  { ten: 'Bãi Biển Vui', icon: '🏖️', kichThuoc: [11, 9], dacBiet: null,
    quaiMoi: ['cuaCon', 'suaHong'], quai: ['chamXanh', 'bongBay', 'cuaCon', 'suaHong'], trum: 1,
    mau: { nen: '#5cc6e8', san1: '#f6e3a8', san2: '#efd893', tuong: '#9a8f86', tuongSang: '#c7bdb3', thung: '#f29ab0', thungVien: '#c96682', kieuThung: 'vo' } },
  { ten: 'Rừng Nấm', icon: '🍄', kichThuoc: [13, 11], dacBiet: null,
    quaiMoi: ['namLun', 'ocSen'], quai: ['bongBay', 'cuaCon', 'suaHong', 'namLun', 'ocSen'], trum: 2,
    mau: { nen: '#3f8a4a', san1: '#78b86a', san2: '#6dae60', tuong: '#6b5a4a', tuongSang: '#94806c', thung: '#59a34a', thungVien: '#2f6e2a', kieuThung: 'bui' } },
  { ten: 'Sa Mạc Nắng', icon: '🌵', kichThuoc: [13, 11], dacBiet: 'catLun',
    quaiMoi: ['ranCat', 'boHung'], quai: ['suaHong', 'namLun', 'ocSen', 'ranCat', 'boHung'], trum: 3,
    mau: { nen: '#e8b45a', san1: '#f5d99a', san2: '#eccd88', tuong: '#b07a48', tuongSang: '#d39c66', thung: '#c98f4f', thungVien: '#8e5a26', kieuThung: 'thung' } },
  { ten: 'Xứ Tuyết', icon: '⛄', kichThuoc: [13, 11], dacBiet: null,
    quaiMoi: ['chimCanhCut', 'nguoiTuyet'], quai: ['ocSen', 'ranCat', 'boHung', 'chimCanhCut', 'nguoiTuyet'], trum: 4,
    mau: { nen: '#a9d4f0', san1: '#f2f8ff', san2: '#e3eef9', tuong: '#7d9bb8', tuongSang: '#a9c2da', thung: '#9fd8f2', thungVien: '#5aa2c8', kieuThung: 'bang' } },
  { ten: 'Núi Lửa', icon: '🌋', kichThuoc: [15, 11], dacBiet: null,
    quaiMoi: ['domLua', 'nguoiDa'], quai: ['ranCat', 'boHung', 'nguoiTuyet', 'domLua', 'nguoiDa'], trum: 5,
    mau: { nen: '#5a2a24', san1: '#8a5a4a', san2: '#7f5143', tuong: '#3d3a3f', tuongSang: '#5f5b63', thung: '#b5523a', thungVien: '#7a2e1c', kieuThung: 'da' } },
  { ten: 'Lâu Đài Kẹo', icon: '🍭', kichThuoc: [15, 13], dacBiet: null,
    quaiMoi: ['keoDeo', 'maKeo'], quai: ['chimCanhCut', 'nguoiTuyet', 'domLua', 'nguoiDa', 'keoDeo', 'maKeo'], trum: 6,
    mau: { nen: '#f6a8c8', san1: '#ffe6f0', san2: '#fbd9e7', tuong: '#b57bd1', tuongSang: '#d3a4ea', thung: '#ffd166', thungVien: '#d99a1e', kieuThung: 'keo' } },
  { ten: 'Vũ Trụ Sao', icon: '🚀', kichThuoc: [15, 13], dacBiet: 'cong',
    quaiMoi: ['nguoiSaoHoa', 'ufoTiHon'], quai: ['boHung', 'domLua', 'nguoiDa', 'keoDeo', 'maKeo', 'nguoiSaoHoa', 'ufoTiHon'], trum: 7,
    mau: { nen: '#141a3a', san1: '#2d3566', san2: '#283060', tuong: '#5d6aa8', tuongSang: '#8a96d6', thung: '#7a5cc9', thungVien: '#4b3492', kieuThung: 'thienThach' } }
];

// ---------------- 16 loại quái ----------------
// hanhVi: langThang (đi lung tung), ngang (chỉ đi ngang), duoi (đuổi theo bé),
//         lao (thấy bé thì lao tới), nem (ném cục tuyết), dichChuyen (biến mất rồi hiện chỗ khác)
// xuyen: đi xuyên qua thùng; tach: khi bị hạ thì tách thành 2 con nhỏ
var QUAI = {
  chamXanh:    { ten: 'Chấm Xanh',     mau: '#4cc96b', hinh: 'blob',    hanhVi: ['langThang'], moTa: 'Đi lung tung, rất chậm.' },
  bongBay:     { ten: 'Bóng Bay',      mau: '#ff6f91', hinh: 'bong',    hanhVi: ['langThang'], moTa: 'Bay lơ lửng khắp nơi.' },
  cuaCon:      { ten: 'Cua Con',       mau: '#ff7a45', hinh: 'cua',     hanhVi: ['ngang'],     moTa: 'Chỉ bò ngang, khá nhanh!' },
  suaHong:     { ten: 'Sứa Hồng',      mau: '#e58cff', hinh: 'sua',     hanhVi: ['langThang'], xuyen: true, moTa: 'Bơi xuyên qua thùng.' },
  namLun:      { ten: 'Nấm Lùn',       mau: '#e84a4a', hinh: 'nam',     hanhVi: ['langThang'], tach: 'namNho', moTa: 'Bị nổ thì tách thành 2 nấm con.' },
  namNho:      { ten: 'Nấm Con',       mau: '#ff8a7a', hinh: 'nam',     hanhVi: ['langThang'], nho: true, moTa: 'Nhỏ xíu mà nhanh.' },
  ocSen:       { ten: 'Ốc Sên',        mau: '#f0c14b', hinh: 'oc',      hanhVi: ['duoi'],      moTa: 'Vỏ cứng, phải nổ 2 lần.' },
  ranCat:      { ten: 'Rắn Cát',       mau: '#c9a227', hinh: 'ran',     hanhVi: ['duoi'],      moTa: 'Thấy bé là bò theo.' },
  boHung:      { ten: 'Bọ Hung',       mau: '#3f7fd8', hinh: 'bo',      hanhVi: ['langThang', 'lao'], moTa: 'Thấy bé thẳng hàng là lao tới!' },
  chimCanhCut: { ten: 'Chim Cánh Cụt', mau: '#33384d', hinh: 'chim',    hanhVi: ['langThang', 'lao'], moTa: 'Trượt băng siêu nhanh.' },
  nguoiTuyet:  { ten: 'Người Tuyết',   mau: '#ffffff', hinh: 'tuyet',   hanhVi: ['langThang', 'nem'], moTa: 'Ném cục tuyết. Nổ 3 lần mới hạ.' },
  domLua:      { ten: 'Đốm Lửa',       mau: '#ff9a1f', hinh: 'lua',     hanhVi: ['langThang'], xuyen: true, moTa: 'Nhanh, bay xuyên thùng.' },
  nguoiDa:     { ten: 'Người Đá',      mau: '#8d8a86', hinh: 'da',      hanhVi: ['duoi'],      moTa: 'Cứng đầu, nổ 3 lần mới hạ.' },
  keoDeo:      { ten: 'Kẹo Dẻo',       mau: '#7bdc5a', hinh: 'keo',     hanhVi: ['langThang', 'dichChuyen'], moTa: 'Thoắt ẩn thoắt hiện.' },
  maKeo:       { ten: 'Ma Kẹo',        mau: '#c9b6ff', hinh: 'ma',      hanhVi: ['duoi'],      xuyen: true, moTa: 'Bay xuyên thùng đuổi theo bé.' },
  nguoiSaoHoa: { ten: 'Người Sao Hoả', mau: '#6ee06e', hinh: 'saoHoa',  hanhVi: ['duoi', 'dichChuyen'], moTa: 'Thông minh, biết dịch chuyển.' },
  ufoTiHon:    { ten: 'UFO Tí Hon',    mau: '#9aa6b8', hinh: 'ufo',     hanhVi: ['langThang', 'lao'], xuyen: true, moTa: 'Bay vèo vèo xuyên thùng.' }
};
// Thứ tự 16 loại (dùng cho sổ tay quái)
var DS_QUAI = ['chamXanh', 'bongBay', 'cuaCon', 'suaHong', 'namLun', 'ocSen', 'ranCat', 'boHung',
  'chimCanhCut', 'nguoiTuyet', 'domLua', 'nguoiDa', 'keoDeo', 'maKeo', 'nguoiSaoHoa', 'ufoTiHon'];

// ---------------- 8 trùm ----------------
// kiNang: goi (gọi quái con), lao (lao tới), datBom (đặt bom), nem (ném đạn 4 hướng),
//         phunLua (phun lửa cả hàng/cột, có cảnh báo), dichChuyen
var TRUM = [
  { ten: 'Vua Chấm Xanh',       hinh: 'blob',   mau: '#33b558', hanhVi: 'langThang', kiNang: ['goi'], linh: 'chamXanh', moTa: 'Gọi Chấm Xanh tới giúp.' },
  { ten: 'Cua Khổng Lồ',        hinh: 'cua',    mau: '#ff5a2a', hanhVi: 'langThang', kiNang: ['lao'], moTa: 'Thấy bé là lao tới thật nhanh!' },
  { ten: 'Nấm Mẹ',              hinh: 'nam',    mau: '#c92f4a', hanhVi: 'duoi',      kiNang: ['goi'], linh: 'namLun', moTa: 'Sinh ra Nấm Lùn liên tục.' },
  { ten: 'Bọ Cạp Vàng',         hinh: 'bo',     mau: '#e0a81e', hanhVi: 'duoi',      kiNang: ['datBom'], moTa: 'Đặt bom đuổi theo bé.' },
  { ten: 'Người Tuyết Khổng Lồ',hinh: 'tuyet',  mau: '#ffffff', hanhVi: 'langThang', kiNang: ['nem', 'goi'], linh: 'chimCanhCut', moTa: 'Ném tuyết 4 hướng.' },
  { ten: 'Rồng Lửa Con',        hinh: 'rong',   mau: '#e8432a', hanhVi: 'langThang', kiNang: ['phunLua', 'datBom'], moTa: 'Phun lửa cả một hàng!' },
  { ten: 'Phù Thuỷ Kẹo',        hinh: 'phuThuy',mau: '#9b59d0', hanhVi: 'langThang', kiNang: ['dichChuyen', 'goi', 'nem'], linh: 'maKeo', moTa: 'Biến mất, gọi Ma Kẹo.' },
  { ten: 'Đĩa Bay Mẹ',          hinh: 'ufo',    mau: '#8f9bb3', hanhVi: 'duoi', xuyen: true, kiNang: ['phunLua', 'goi', 'dichChuyen', 'datBom'], linh: 'ufoTiHon', moTa: 'Trùm cuối: đủ mọi chiêu!' }
];

// ---------------- 12 vật phẩm ----------------
var VAT_PHAM = {
  bomThem:      { ten: 'Thêm Bom',       icon: '💣', mau: '#4a6cff', moTa: 'Đặt thêm 1 quả bom cùng lúc' },
  luaThem:      { ten: 'Lửa To',         icon: '🔥', mau: '#ff7a1a', moTa: 'Nổ xa thêm 1 ô' },
  giay:         { ten: 'Giày Nhanh',     icon: '👟', mau: '#2ab0a0', moTa: 'Chạy nhanh hơn' },
  tim:          { ten: 'Trái Tim',       icon: '❤️', mau: '#ff4d6d', moTa: 'Thêm 1 tim' },
  khien:        { ten: 'Khiên',          icon: '🛡️', mau: '#5a8dee', moTa: 'Không bị đau trong 10 giây' },
  daBom:        { ten: 'Đá Bom',         icon: '🦶', mau: '#a0662a', moTa: 'Đi vào bom để đá bom trượt đi' },
  xuyenGach:    { ten: 'Bom Xuyên',      icon: '💥', mau: '#d33fd3', moTa: 'Lửa xuyên qua nhiều thùng' },
  dongHo:       { ten: 'Đồng Hồ',        icon: '⏰', mau: '#ffb020', moTa: 'Quái đứng im 6 giây' },
  bomDieuKhien: { ten: 'Bom Bấm Nút',    icon: '🔴', mau: '#e23b3b', moTa: 'Bom chỉ nổ khi bé bấm nút 💥' },
  namCham:      { ten: 'Nam Châm',       icon: '🧲', mau: '#e04848', moTa: 'Hút xu và đồ lại gần' },
  sieuLua:      { ten: 'Lửa Vàng',       icon: '🌟', mau: '#ffc400', moTa: 'Nổ xa thêm 3 ô' },
  tuiXuLon:     { ten: 'Túi Xu To',      icon: '💰', mau: '#e0a800', moTa: 'Được 20 xu' },
  xu:           { ten: 'Xu',             icon: '🪙', mau: '#ffcc00', moTa: 'Đồng xu' }
};
var DS_VAT_PHAM = ['bomThem', 'luaThem', 'giay', 'tim', 'khien', 'daBom', 'xuyenGach', 'dongHo', 'bomDieuKhien', 'namCham', 'sieuLua', 'tuiXuLon'];
// Vật phẩm mở dần theo thế giới (chỉ số thế giới bắt đầu xuất hiện, đếm từ 0)
var VAT_PHAM_TU_THE_GIOI = { bomThem: 0, luaThem: 0, giay: 0, tim: 0, tuiXuLon: 0, khien: 1, daBom: 1, dongHo: 2, namCham: 2, xuyenGach: 3, bomDieuKhien: 4, sieuLua: 5 };

// ---------------- 6 nhân vật ----------------
// kieu: dáng vẽ; thuong: chỉ số cộng thêm (bom, tam, toc (bậc), tim, daBom)
var NHAN_VAT = [
  { id: 'beBom',    ten: 'Bé Bom',    kieu: 'be',    mau: '#ffffff', phu: '#3d8bff', thuong: {},            moTa: 'Bé Bom dũng cảm' },
  { id: 'meoCam',   ten: 'Mèo Cam',   kieu: 'meo',   mau: '#ffa94d', phu: '#e8742a', thuong: { toc: 1 },    moTa: 'Chạy nhanh hơn' },
  { id: 'thoHong',  ten: 'Thỏ Hồng',  kieu: 'tho',   mau: '#ffc2d6', phu: '#ff7aa8', thuong: { tam: 1 },    moTa: 'Nổ xa thêm 1 ô' },
  { id: 'echXanh',  ten: 'Ếch Xanh',  kieu: 'ech',   mau: '#7ed957', phu: '#3fa83a', thuong: { bom: 1 },    moTa: 'Thêm 1 quả bom' },
  { id: 'gauNau',   ten: 'Gấu Nâu',   kieu: 'gau',   mau: '#b07a4f', phu: '#7a4e2c', thuong: { tim: 1 },    moTa: 'Thêm 1 trái tim' },
  { id: 'robotBac', ten: 'Robot Bạc', kieu: 'robot', mau: '#cfd8e3', phu: '#5f7a99', thuong: { daBom: 1, bom: 1 }, moTa: 'Biết đá bom, thêm 1 bom' }
];
// Màu cho người chơi 2 và các bot trong chế độ đấu
var MAU_DOI = ['#3d8bff', '#ff5a5a', '#2ec46b', '#ffb020'];

// Lời nhắc cho các màn đầu (bé 4–6 tuổi): hiện ở đầu màn
var LOI_NHAC = {
  0: 'Đi tới thùng gỗ rồi bấm 💣 để đặt bom!',
  1: 'Hạ hết quái thì Cổng Cầu Vồng sẽ mở 🌈',
  2: 'Nhặt 🔥 để bom nổ xa hơn nhé!',
  3: 'Nhặt 💣 để đặt được nhiều bom cùng lúc!',
  7: 'Trùm đó! Nổ trúng nhiều lần mới hạ được.'
};
