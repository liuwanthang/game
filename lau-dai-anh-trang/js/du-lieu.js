'use strict';
/* ==========================================================================
   DỮ LIỆU GAME: vùng đất, năng lực, quái, trùm, trang bị, phép, rương, cửa hàng
   ========================================================================== */

// ---------- 7 vùng + Điện Ánh Trăng ----------
// troi: 2 màu nền trời • gach/gachToi: màu tường • vien: màu viền trang trí • nen: màu sàn gỗ một chiều
// nhac: các nốt (MIDI) cho nhạc nền vùng
const VUNG = [
  { ten: 'Sân Lâu Đài',     troi: ['#141c38', '#2e3f73'], gach: '#5d6b80', gachToi: '#3b4558', vien: '#8fd16a', nen: '#8a6440', nuoc: '#3a7ad0', nenVe: 'lauDai',
    quai: ['slime', 'slime', 'doi', 'chuot', 'nam'], nhac: [60, 64, 67, 72, 67, 64, 62, 65] },
  { ten: 'Thư Viện Cổ',     troi: ['#1c1426', '#41284a'], gach: '#7a5a44', gachToi: '#4e3628', vien: '#d8b064', nen: '#9a6a3a', nuoc: '#3a7ad0', nenVe: 'sach',
    quai: ['sachBay', 'xuong', 'maNen', 'boMa', 'doi'], nhac: [57, 60, 64, 62, 60, 59, 57, 52] },
  { ten: 'Hang Đá Ngầm',    troi: ['#0c0d12', '#25242f'], gach: '#5a5560', gachToi: '#36323c', vien: '#b08cff', nen: '#6a5a4a', nuoc: '#3a6ab0', nenVe: 'hang',
    quai: ['buGiap', 'doiLua', 'golem', 'nhen', 'xuong'], nhac: [50, 53, 57, 55, 53, 50, 48, 45] },
  { ten: 'Hồ Ngầm',         troi: ['#071724', '#14405a'], gach: '#3e6470', gachToi: '#24414c', vien: '#6fe0d0', nen: '#5a6a6a', nuoc: '#2a8ad0', nenVe: 'ho',
    quai: ['cua', 'ech', 'caRang', 'sua', 'doiLua'], nhac: [62, 65, 69, 72, 69, 65, 64, 60] },
  { ten: 'Vườn Treo',       troi: ['#0f2416', '#2a5a30'], gach: '#6a7a4a', gachToi: '#3e4a2c', vien: '#ff7ab0', nen: '#7a5a30', nuoc: '#3a9ac0', nenVe: 'vuon',
    quai: ['hoa', 'ong', 'thoGai', 'ech', 'nhen'], nhac: [65, 69, 72, 76, 74, 72, 69, 67] },
  { ten: 'Tháp Đồng Hồ',    troi: ['#20160c', '#4f381a'], gach: '#8a7048', gachToi: '#5a462a', vien: '#ffd25a', nen: '#6a4a2a', nuoc: '#3a7ad0', nenVe: 'dongHo',
    quai: ['linhThiec', 'banhRang', 'cuMay', 'boMa', 'golem'], nhac: [55, 59, 62, 67, 66, 62, 59, 57] },
  { ten: 'Đỉnh Tháp Trăng', troi: ['#0b0a22', '#2c2468'], gach: '#6c6a9a', gachToi: '#403e68', vien: '#dcdcff', nen: '#5a5a8a', nuoc: '#4a6ad0', nenVe: 'dinh',
    quai: ['hiepSi', 'mat', 'cuMay', 'ong', 'linhThiec'], nhac: [59, 62, 66, 71, 69, 66, 64, 62] },
  { ten: 'Điện Ánh Trăng',  troi: ['#180920', '#3e1446'], gach: '#8a7aa0', gachToi: '#4a3a60', vien: '#ffe08a', nen: '#6a5a8a', nuoc: '#4a6ad0', nenVe: 'dien',
    quai: ['hiepSi', 'mat'], nhac: [48, 51, 55, 58, 56, 55, 51, 50] },
];

// ---------- 6 năng lực mở lối (nhận khi hạ trùm vùng 1→6) ----------
const KHA_NANG = {
  nhayDoi: { ten: 'Giày Mây', viec: 'Nhảy Đôi', icon: '☁️', mo: 'Đang ở trên không, bấm Nhảy thêm 1 lần nữa. Giờ bạn vượt được những bức tường cao!' },
  bua:     { ten: 'Búa Sấm',  viec: 'Phá Đá',   icon: '🔨', mo: 'Đòn đánh giờ đập vỡ được khối đá nứt. Với đá dưới chân: giữ ↓ rồi bấm Đánh.' },
  luot:    { ten: 'Áo Choàng Gió', viec: 'Lướt', icon: '💨', mo: 'Bấm nút Lướt (Shift) để lao thật nhanh, xuyên qua luồng gió dữ và không bị trúng đòn khi đang lướt.' },
  lan:     { ten: 'Ngọc Lặn', viec: 'Bơi Lặn',  icon: '💧', mo: 'Bơi tự do dưới nước theo mọi hướng và vượt qua thác nước xiết.' },
  suong:   { ten: 'Bùa Sương', viec: 'Hoá Sương', icon: '🌫️', mo: 'Bấm nút Đặc biệt (V) để hoá thành sương trong chốc lát: lọt qua song sắt và không bị trúng đòn.' },
  moc:     { ten: 'Móc Xích', viec: 'Móc Câu',  icon: '⛓️', mo: 'Đứng gần vòng móc vàng, bấm nút Đặc biệt (V) để tự kéo mình lên. Bấm Nhảy để buông ra.' },
};
const THU_TU_KHA_NANG = ['nhayDoi', 'bua', 'luot', 'lan', 'suong', 'moc'];

// ---------- Các loại cổng chặn đường ----------
const CONG = {
  tuong: { kn: 'nhayDoi', goiY: 'Bức tường quá cao. Cần Giày Mây để nhảy đôi.' },
  da:    { kn: 'bua',     goiY: 'Khối đá nứt chắn lối. Cần Búa Sấm để đập vỡ.' },
  gio:   { kn: 'luot',    goiY: 'Luồng gió dữ thổi ngược. Cần Áo Choàng Gió để lướt xuyên qua.' },
  thac:  { kn: 'lan',     goiY: 'Thác nước xiết đẩy bạn ra. Cần Ngọc Lặn.' },
  song:  { kn: 'suong',   goiY: 'Song sắt chắc chắn. Cần Bùa Sương để hoá sương lọt qua.' },
  cot:   { kn: 'moc',     goiY: 'Cột đá cao chót vót. Cần Móc Xích để bám vòng vàng.' },
  an:    { kn: null,      goiY: 'Phong ấn Mặt Trăng. Cần đủ 7 Mảnh Trăng.' },
  khoa:  { kn: null,      goiY: 'Cửa đã khoá! Hạ trùm để mở.' },
};
// năng lực → loại cổng tương ứng
const CONG_CUA_KN = { nhayDoi: 'tuong', bua: 'da', luot: 'gio', lan: 'thac', suong: 'song', moc: 'cot' };

// ---------- 24 loại quái ----------
// ai: bo (đi tuần) • bay (bay lượn) • ma (bay xuyên tường đuổi theo) • ban (đứng bắn) • nhay (nhảy vồ)
//     lao (thấy là lao tới) • nhen (treo trần rồi rơi xuống) • ca (bơi dưới nước, nhảy vọt)
// mau/cong: chỉ số gốc (nhân với hệ số vùng ở can-bang.js) • toc: tốc độ • w,h: kích thước
// ban: { kieu: thang|cung|vong|xuong|tu, tg: giây giữa 2 lần bắn } • giap: đỡ đòn phía trước
const QUAI = {
  // Vùng 1
  slime:     { ten: 'Thạch Nhầy Xanh',  ai: 'bo', nayNhay: true, mau: 10, cong: 4, toc: 30, xp: 3, xu: 1, w: 14, h: 12, ve: 'slime', c1: '#6ad65a', c2: '#2f8a3a' },
  doi:       { ten: 'Dơi Nhỏ',          ai: 'bay', mau: 7,  cong: 4, toc: 45, xp: 3, xu: 1, w: 14, h: 10, ve: 'doi', c1: '#8a6ac0', c2: '#3e2a66' },
  chuot:     { ten: 'Chuột Cống',       ai: 'bo', mau: 8,  cong: 4, toc: 70, xp: 3, xu: 2, w: 16, h: 10, ve: 'chuot', c1: '#9a9aa6', c2: '#5a5a66' },
  nam:       { ten: 'Nấm Lùn',          ai: 'ban', ban: { kieu: 'cung', tg: 2.8 }, mau: 12, cong: 4, toc: 0, xp: 4, xu: 2, w: 14, h: 14, ve: 'nam', c1: '#e0503a', c2: '#f5e6c8' },
  // Vùng 2
  sachBay:   { ten: 'Sách Bay',         ai: 'bay', mau: 10, cong: 4, toc: 55, xp: 3, xu: 1, w: 16, h: 12, ve: 'sach', c1: '#3a6ac8', c2: '#f0e6c0' },
  xuong:     { ten: 'Bộ Xương',         ai: 'bo', ban: { kieu: 'xuong', tg: 2.8 }, mau: 13, cong: 5, toc: 35, xp: 4, xu: 2, w: 12, h: 22, ve: 'xuong', c1: '#ece8dc', c2: '#7a7468' },
  maNen:     { ten: 'Ma Nến',           ai: 'ban', ban: { kieu: 'thang', tg: 2.3 }, mau: 9, cong: 5, toc: 0, xp: 4, xu: 2, w: 12, h: 18, ve: 'nen', c1: '#f0e0b0', c2: '#ff9a3a' },
  boMa:      { ten: 'Bóng Ma Nhỏ',      ai: 'ma', mau: 9,  cong: 4, toc: 32, xp: 4, xu: 2, w: 16, h: 16, ve: 'ma', c1: '#d6ebff', c2: '#7aa0d0' },
  // Vùng 3
  buGiap:    { ten: 'Bọ Giáp Đá',       ai: 'bo', giap: true, mau: 14, cong: 4, toc: 40, xp: 4, xu: 2, w: 20, h: 12, ve: 'bo', c1: '#4a6a8a', c2: '#2a3a4a' },
  doiLua:    { ten: 'Dơi Lửa',          ai: 'bay', sa: true, mau: 9, cong: 5, toc: 70, xp: 4, xu: 2, w: 14, h: 10, ve: 'doi', c1: '#e8602a', c2: '#7a2a10' },
  golem:     { ten: 'Golem Đá Nhỏ',     ai: 'lao', mau: 18, cong: 6, toc: 40, xp: 5, xu: 3, w: 20, h: 22, ve: 'golem', c1: '#8a8070', c2: '#5a5040' },
  nhen:      { ten: 'Nhện Hang',        ai: 'nhen', mau: 10, cong: 5, toc: 60, xp: 4, xu: 2, w: 16, h: 12, ve: 'nhen', c1: '#4a3a5a', c2: '#d04a6a' },
  // Vùng 4
  cua:       { ten: 'Cua Đỏ',           ai: 'bo', giap: true, mau: 13, cong: 5, toc: 50, xp: 4, xu: 2, w: 20, h: 12, ve: 'cua', c1: '#e04a3a', c2: '#8a2a20' },
  ech:       { ten: 'Ếch Độc',          ai: 'nhay', mau: 11, cong: 5, toc: 110, xp: 4, xu: 2, w: 16, h: 12, ve: 'ech', c1: '#4ad08a', c2: '#f0e04a' },
  caRang:    { ten: 'Cá Răng Cưa',      ai: 'ca', mau: 10, cong: 6, toc: 70, xp: 4, xu: 2, w: 18, h: 10, ve: 'ca', c1: '#5a8ac0', c2: '#f4f4f4' },
  sua:       { ten: 'Sứa Phát Sáng',    ai: 'ban', bayLo: true, ban: { kieu: 'tu', tg: 2.6 }, mau: 9, cong: 5, toc: 0, xp: 4, xu: 2, w: 16, h: 16, ve: 'sua', c1: '#d08af0', c2: '#ffffff' },
  // Vùng 5
  hoa:       { ten: 'Hoa Ăn Thịt',      ai: 'ban', ban: { kieu: 'cung', tg: 2.0 }, mau: 14, cong: 5, toc: 0, xp: 5, xu: 3, w: 18, h: 20, ve: 'hoa', c1: '#e04a7a', c2: '#3a8a3a' },
  ong:       { ten: 'Ong Bắp Cày',      ai: 'bay', duoi: true, mau: 9, cong: 5, toc: 95, xp: 4, xu: 2, w: 14, h: 12, ve: 'ong', c1: '#f0c83a', c2: '#2a2a2a' },
  thoGai:    { ten: 'Thỏ Gai',          ai: 'nhay', mau: 12, cong: 6, toc: 130, xp: 5, xu: 2, w: 14, h: 16, ve: 'tho', c1: '#f4e6ee', c2: '#8a4a6a' },
  // Vùng 6
  linhThiec: { ten: 'Lính Thiếc',       ai: 'lao', giap: true, mau: 16, cong: 6, toc: 45, xp: 5, xu: 3, w: 14, h: 22, ve: 'linh', c1: '#9ab0c8', c2: '#c03a3a' },
  banhRang:  { ten: 'Bánh Răng Lăn',    ai: 'bo', mau: 11, cong: 6, toc: 120, xp: 4, xu: 2, w: 16, h: 16, ve: 'banhRang', c1: '#d0a040', c2: '#7a5a20' },
  cuMay:     { ten: 'Cú Máy',           ai: 'bay', ban: { kieu: 'thang', tg: 2.6 }, mau: 11, cong: 5, toc: 50, xp: 5, xu: 3, w: 18, h: 16, ve: 'cuMay', c1: '#b08a5a', c2: '#ffd25a' },
  // Vùng 7
  hiepSi:    { ten: 'Hiệp Sĩ Bóng Đêm', ai: 'lao', giap: true, mau: 20, cong: 7, toc: 55, xp: 6, xu: 3, w: 16, h: 24, ve: 'hiepSi', c1: '#3a3a5a', c2: '#b05aff' },
  mat:       { ten: 'Mắt Bóng Tối',     ai: 'ma', ban: { kieu: 'vong', tg: 3.2 }, mau: 13, cong: 6, toc: 35, xp: 6, xu: 3, w: 18, h: 18, ve: 'mat', c1: '#2a1a3a', c2: '#ff4a6a' },
};

// ---------- 8 trùm ----------
// chieu: các chiêu giai đoạn 1 • chieu2: thêm chiêu khi còn dưới 50% máu
// kn: năng lực nhận được • roi: trang bị rơi ra • (trùm 1→7 còn rơi 1 Mảnh Trăng)
const TRUM = [
  { ten: 'Hiệp Sĩ Bù Nhìn',   ve: 'buNhin',  w: 30, h: 40, bay: false, toc: 70,  chieu: ['lao', 'nhay'], chieu2: ['banQuat'], kn: 'nhayDoi', roi: 'buaHoiMa',
    c1: '#d6b060', c2: '#8a3a2a', loi: 'Rơm rạ ta sẽ đè bẹp ngươi, hiệp sĩ tí hon!' },
  { ten: 'Cú Mèo Thông Thái', ve: 'cuMeo',   w: 36, h: 34, bay: true,  toc: 90,  chieu: ['baySa', 'banQuat'], chieu2: ['goiQuai'], kn: 'bua', roi: 'aoPhapSu',
    c1: '#8a6a4a', c2: '#ffd25a', loi: 'Hú hú! Ngươi đã đọc đủ sách để thắng ta chưa?' },
  { ten: 'Vua Golem Đá',      ve: 'golemVua', w: 48, h: 52, bay: false, toc: 60, chieu: ['nhay', 'mua', 'lao'], chieu2: ['banQuat'], kn: 'luot', roi: 'nhanHutMau',
    c1: '#8a8070', c2: '#b08cff', loi: 'ĐÁ... SẼ... NGHIỀN... NÁT!' },
  { ten: 'Cua Hoàng Đế',      ve: 'cuaHoang', w: 56, h: 36, bay: false, toc: 110, chieu: ['lao', 'banQuat', 'nhay'], chieu2: ['banVong'], kn: 'lan', roi: 'kiemBac',
    c1: '#e04a3a', c2: '#ffd25a', loi: 'Cả hồ nước này là của ta! Kẹp kẹp!' },
  { ten: 'Nữ Hoàng Hoa Gai',  ve: 'hoaHau',  w: 44, h: 56, bay: false, toc: 0,   chieu: ['mua', 'banVong', 'gaiDat'], chieu2: ['goiQuai'], kn: 'suong', roi: 'dongHoCat',
    c1: '#e04a7a', c2: '#3a9a3a', loi: 'Khu vườn của ta không chào đón kẻ lạ!' },
  { ten: 'Người Máy Đồng Hồ', ve: 'nguoiMay', w: 44, h: 56, bay: false, toc: 80, chieu: ['tia', 'lao', 'banVong'], chieu2: ['mua'], kn: 'moc', roi: 'giapRong',
    c1: '#c8a050', c2: '#5ad0ff', loi: 'TÍCH TẮC. THỜI GIAN CỦA NGƯƠI ĐÃ HẾT.' },
  { ten: 'Rồng Bóng Đêm',     ve: 'rong',    w: 64, h: 40, bay: true,  toc: 120, chieu: ['baySa', 'lua', 'mua'], chieu2: ['banVong'], kn: null, roi: 'vuongMienTrang',
    c1: '#3a2a6a', c2: '#ff6a3a', loi: 'Mảnh trăng cuối cùng nằm trong móng vuốt ta!' },
  { ten: 'Vua Bóng Đêm',      ve: 'vua',     w: 36, h: 52, bay: true,  toc: 100, chieu: ['dichChuyen', 'banVong', 'tia', 'gaiDat'], chieu2: ['mua', 'goiQuai', 'lua'], kn: null, roi: null,
    c1: '#1a1028', c2: '#ffe08a', loi: 'Ngươi mang Mặt Trăng tới tận tay ta sao? Hay lắm!' },
];

// ---------- 30 trang bị ----------
// vk (vũ khí): cong, tam (tầm chém), toc (nhân tốc độ chém), hieuUng
// giap: thu, mana • pk (phụ kiện): các hiệu ứng đặc biệt
const DO = {
  // 9 vũ khí
  kiemGo:   { ten: 'Kiếm Gỗ',          loai: 'vk', cong: 2,  tam: 22, toc: 1.0, icon: '🗡️', mo: 'Thanh kiếm tập luyện.' },
  daoGam:   { ten: 'Dao Găm',          loai: 'vk', cong: 4,  tam: 17, toc: 1.5, icon: '🔪', mo: 'Ngắn nhưng chém rất nhanh.' },
  kiemSat:  { ten: 'Kiếm Sắt',         loai: 'vk', cong: 7,  tam: 24, toc: 1.0, icon: '🗡️', mo: 'Kiếm chắc chắn của lính gác.' },
  giaoDai:  { ten: 'Giáo Dài',         loai: 'vk', cong: 10, tam: 38, toc: 0.85, icon: '🔱', mo: 'Tầm đánh rất xa.' },
  riuChien: { ten: 'Rìu Chiến',        loai: 'vk', cong: 17, tam: 26, toc: 0.7, icon: '🪓', mo: 'Chậm mà cực mạnh.' },
  kiemBac:  { ten: 'Kiếm Bạc',         loai: 'vk', cong: 22, tam: 27, toc: 1.05, icon: '⚔️', mo: 'Sáng loáng, cân bằng.' },
  kiemBang: { ten: 'Kiếm Băng',        loai: 'vk', cong: 28, tam: 28, toc: 1.0, hieuUng: 'cham', icon: '❄️', mo: 'Làm quái chậm lại.' },
  kiemLua:  { ten: 'Kiếm Lửa',         loai: 'vk', cong: 35, tam: 28, toc: 1.05, hieuUng: 'chay', icon: '🔥', mo: 'Đốt quái mất máu thêm.' },
  kiemTrang:{ ten: 'Kiếm Ánh Trăng',   loai: 'vk', cong: 47, tam: 33, toc: 1.15, icon: '🌙', mo: 'Thanh kiếm huyền thoại.' },
  // 8 áo giáp
  aoVai:    { ten: 'Áo Vải',           loai: 'giap', thu: 0,  icon: '👕', mo: 'Áo mặc thường ngày.' },
  aoDa:     { ten: 'Áo Da',            loai: 'giap', thu: 3,  icon: '🦺', mo: 'Nhẹ nhàng, dễ chạy nhảy.' },
  giapXich: { ten: 'Giáp Xích',        loai: 'giap', thu: 6,  icon: '🛡️', mo: 'Những vòng sắt đan chặt.' },
  aoPhapSu: { ten: 'Áo Choàng Pháp Sư',loai: 'giap', thu: 5,  mana: 12, icon: '🧥', mo: '+12 mana tối đa.' },
  giapBac:  { ten: 'Giáp Bạc',         loai: 'giap', thu: 10, icon: '🛡️', mo: 'Bền và sáng.' },
  giapGai:  { ten: 'Giáp Gai',         loai: 'giap', thu: 13, phan: 0.3, icon: '🌵', mo: 'Phản lại 30% sát thương cho quái chạm vào bạn.' },
  giapRong: { ten: 'Giáp Rồng',        loai: 'giap', thu: 19, icon: '🐉', mo: 'Vảy rồng cứng như thép.' },
  giapTrang:{ ten: 'Giáp Ánh Trăng',   loai: 'giap', thu: 27, mana: 10, icon: '✨', mo: 'Bộ giáp huyền thoại.' },
  // 13 phụ kiện
  nhanSucManh:   { ten: 'Nhẫn Sức Mạnh',   loai: 'pk', congPct: 0.15, icon: '💍', mo: '+15% sức công.' },
  buaHoMenh:     { ten: 'Bùa Hộ Mệnh',     loai: 'pk', giamNhan: 0.12, icon: '🧿', mo: 'Giảm 12% sát thương nhận vào.' },
  vongSinhLuc:   { ten: 'Vòng Sinh Lực',   loai: 'pk', mauPct: 0.2, icon: '❤️', mo: '+20% máu tối đa.' },
  nhanMaLuc:     { ten: 'Nhẫn Ma Lực',     loai: 'pk', mana: 15, icon: '🔮', mo: '+15 mana tối đa.' },
  giayNhanh:     { ten: 'Giày Nhanh',      loai: 'pk', tocPct: 0.15, icon: '👟', mo: 'Chạy nhanh hơn 15%.' },
  namChamXu:     { ten: 'Nam Châm Xu',     loai: 'pk', hutXu: true, xuPct: 0.2, icon: '🧲', mo: 'Hút xu từ xa, +20% xu.' },
  buaMayMan:     { ten: 'Bùa May Mắn',     loai: 'pk', mayMan: 2, icon: '🍀', mo: 'Quái rơi quả hồi phục và thuốc nhiều gấp đôi.' },
  nhanHutMau:    { ten: 'Nhẫn Hút Máu',    loai: 'pk', hutMau: 0.04, icon: '🩸', mo: 'Hạ quái hồi 4% máu tối đa.' },
  buaHoiMa:      { ten: 'Bùa Hồi Ma',      loai: 'pk', hoiMa: 2.5, icon: '💠', mo: 'Mana hồi nhanh gấp 2,5 lần.' },
  matCu:         { ten: 'Mắt Cú',          loai: 'pk', matCu: true, icon: '🦉', mo: 'Hiện mọi rương chưa mở trên bản đồ.' },
  nhanKinhNghiem:{ ten: 'Nhẫn Kinh Nghiệm',loai: 'pk', xpPct: 0.25, icon: '📿', mo: '+25% kinh nghiệm.' },
  dongHoCat:     { ten: 'Đồng Hồ Cát',     loai: 'pk', batTu: 0.6, icon: '⏳', mo: 'Bất tử lâu hơn 0,6 giây sau khi trúng đòn.' },
  vuongMienTrang:{ ten: 'Vương Miện Trăng',loai: 'pk', tatCa: 0.1, icon: '👑', mo: '+10% công, thủ, máu và mana.' },
};

// ---------- 8 phép (bấm nút Phép, tốn mana) ----------
const PHEP = {
  cauLua:    { ten: 'Cầu Lửa',       mana: 4,  nhan: 1.5, icon: '🔥', mo: 'Bắn quả cầu lửa bay thẳng.' },
  riuBay:    { ten: 'Rìu Bay',       mana: 5,  nhan: 2.0, icon: '🪓', mo: 'Ném rìu vòng cung lên cao, xuyên qua quái.' },
  boomerang: { ten: 'Boomerang Trăng', mana: 5, nhan: 1.3, icon: '🌙', mo: 'Bay ra rồi quay về, trúng nhiều lần.' },
  bangTien:  { ten: 'Băng Tiễn',     mana: 6,  nhan: 1.1, icon: '❄️', mo: 'Bắn 3 mũi băng toả ra, làm chậm quái.' },
  setTroi:   { ten: 'Sét Trời',      mana: 7,  nhan: 2.6, icon: '⚡', mo: 'Sét đánh trúng quái gần nhất.' },
  khienXoay: { ten: 'Khiên Xoay',    mana: 10, nhan: 0.8, icon: '🛡️', mo: '3 quả cầu xoay quanh người trong 6 giây.' },
  muaSao:    { ten: 'Mưa Sao',       mana: 12, nhan: 1.6, icon: '🌠', mo: 'Gọi 6 ngôi sao rơi xuống quanh bạn.' },
  hoiPhuc:   { ten: 'Hồi Phục',      mana: 14, nhan: 0.3, icon: '💚', mo: 'Hồi 30% máu tối đa.' },
};

// ---------- Rương trong từng vùng ----------
// "!" = đặt trong phòng kho báu bị chặn bởi năng lực (phải quay lại sau)
// mau = Bình Sinh Lực • mana = Bình Ma Lực • p:xxx = phép • xu = túi xu
const KHO_BAU = [
  ['p:cauLua', 'kiemSat', 'buaHoMenh', 'mau', '!mau', '!mana', 'xu'],
  ['p:riuBay', 'giapXich', 'nhanSucManh', 'mau', 'mana', '!matCu', '!mau', 'xu'],
  ['p:boomerang', 'riuChien', 'vongSinhLuc', 'mau', 'mana', '!mau', 'xu'],
  ['p:setTroi', 'giapBac', 'nhanMaLuc', 'mau', 'mana', '!mau', 'xu'],
  ['p:khienXoay', 'giapGai', 'mau', 'mana', '!mau', '!mana', 'xu'],
  ['p:hoiPhuc', 'kiemLua', 'mau', '!mana', '!mau', 'xu', 'xu'],
  ['kiemTrang', 'giapTrang', '!mana', 'xu', 'xu'],
];

// ---------- 3 cửa hàng của Bà Mèo Buôn ----------
const CUA_HANG = [
  { vung: 0, hang: [{ k: 'thuoc' }, { k: 'daoGam', gia: 60 }, { k: 'aoDa', gia: 50 }, { k: 'giayNhanh', gia: 120 }] },
  { vung: 2, hang: [{ k: 'thuoc' }, { k: 'giaoDai', gia: 600 }, { k: 'p:bangTien', gia: 500 }, { k: 'namChamXu', gia: 400 }, { k: 'buaMayMan', gia: 450 }] },
  { vung: 4, hang: [{ k: 'thuoc' }, { k: 'kiemBang', gia: 3000 }, { k: 'p:muaSao', gia: 2500 }, { k: 'nhanKinhNghiem', gia: 2000 }] },
];

// ---------- Lời dẫn truyện ----------
const CAU_CHUYEN = [
  'Đêm Trung Thu năm ấy, Vua Bóng Đêm đã đánh cắp Mặt Trăng và đập nó thành 7 mảnh.',
  'Mỗi mảnh được giao cho một tên trùm canh giữ trong Lâu Đài Ánh Trăng.',
  'Hiệp sĩ nhỏ Nguyệt cầm thanh kiếm gỗ, bước qua cổng lâu đài…',
  'Hãy tìm 7 Mảnh Trăng, mở Điện Ánh Trăng và mang ánh sáng trở lại!',
];

// Tên hiển thị của một món đồ bất kỳ (trang bị, phép, bình…)
function tenVatPham(k) {
  if (!k) return '';
  if (k === 'mau') return 'Bình Sinh Lực';
  if (k === 'mana') return 'Bình Ma Lực';
  if (k === 'thuoc') return 'Bình Thuốc';
  if (k === 'manh') return 'Mảnh Trăng';
  if (k.startsWith('xu')) return 'Túi Xu';
  if (k.startsWith('p:')) return 'Phép ' + PHEP[k.slice(2)].ten;
  if (KHA_NANG[k]) return KHA_NANG[k].ten;
  return DO[k] ? DO[k].ten : k;
}
function iconVatPham(k) {
  if (k === 'mau') return '❤️';
  if (k === 'mana') return '🔷';
  if (k === 'thuoc') return '🧪';
  if (k === 'manh') return '🌙';
  if (k.startsWith('xu')) return '💰';
  if (k.startsWith('p:')) return PHEP[k.slice(2)].icon;
  if (KHA_NANG[k]) return KHA_NANG[k].icon;
  return DO[k] ? DO[k].icon : '❔';
}
