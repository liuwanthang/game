// =====================================================================
//  DỮ LIỆU: vật phẩm, tài nguyên trên bản đồ, công thức chế tạo,
//  động vật / quái, các đảo và nhiệm vụ.
// =====================================================================

// ---------- VẬT PHẨM ----------
// loai: tn = tài nguyên, an = đồ ăn uống, trang = trang bị, cu = công cụ,
//       ct = công trình (đặt xuống đất), thuyen = thuyền, ngoc = ngọc trùm, dung = đạn/đồ dùng
// an: [no, nước, máu]
const VAT = {
  // Tài nguyên đảo 1
  canh:   { ten: 'Cành Cây', icon: '🥢', loai: 'tn' },
  go:     { ten: 'Gỗ', icon: '🪵', loai: 'tn' },
  da:     { ten: 'Đá', icon: '🪨', loai: 'tn' },
  co:     { ten: 'Cỏ Khô', icon: '🌾', loai: 'tn' },
  dayThung:{ ten: 'Dây Thừng', icon: '🪢', loai: 'tn' },
  voSo:   { ten: 'Vỏ Sò', icon: '🐚', loai: 'tn' },
  long:   { ten: 'Lông Chim', icon: '🪶', loai: 'tn' },
  hatGiong:{ ten: 'Hạt Giống', icon: '🌰', loai: 'tn' },
  // Tài nguyên đảo 2
  tre:    { ten: 'Tre', icon: '🎋', loai: 'tn' },
  dayLeo: { ten: 'Dây Leo', icon: '🌿', loai: 'tn' },
  goCung: { ten: 'Gỗ Cứng', icon: '🪵', loai: 'tn', vien: '#7a3b12' },
  daThu:  { ten: 'Da Thú', icon: '🟫', loai: 'tn' },
  // Tài nguyên đảo 3
  say:    { ten: 'Cây Sậy', icon: '🌱', loai: 'tn' },
  than:   { ten: 'Than Bùn', icon: '⚫', loai: 'tn' },
  quangSat:{ ten: 'Quặng Sắt', icon: '🪨', loai: 'tn', vien: '#8aa4c8' },
  thoiSat:{ ten: 'Thỏi Sắt', icon: '🔩', loai: 'tn' },
  namSang:{ ten: 'Nấm Phát Sáng', icon: '🍄', loai: 'tn', vien: '#38e0d0' },
  nocDoc: { ten: 'Nọc Độc', icon: '🧪', loai: 'tn' },
  // Tài nguyên đảo 4
  luuHuynh:{ ten: 'Lưu Huỳnh', icon: '🟨', loai: 'tn' },
  daVoChai:{ ten: 'Đá Vỏ Chai', icon: '🔮', loai: 'tn' },
  vang:   { ten: 'Vàng', icon: '🪙', loai: 'tn' },
  vayLua: { ten: 'Vảy Lửa', icon: '🔥', loai: 'tn' },

  // Ngọc trùm (chìa khoá để đóng thuyền tiếp theo, không bị tiêu hao)
  ngocRung:{ ten: 'Ngọc Rừng Xanh', icon: '💚', loai: 'ngoc' },
  ngocDam: { ten: 'Ngọc Đầm Lầy', icon: '💙', loai: 'ngoc' },
  ngocLua: { ten: 'Ngọc Núi Lửa', icon: '❤️', loai: 'ngoc' },

  // Đồ ăn uống [no, nước, máu]
  quaMong:{ ten: 'Quả Mọng', icon: '🫐', loai: 'an', an: [8, 3, 0] },
  dua:    { ten: 'Quả Dừa', icon: '🥥', loai: 'an', an: [6, 22, 0] },
  thitSong:{ ten: 'Thịt Sống', icon: '🥩', loai: 'an', an: [10, 0, -6] },
  thitNuong:{ ten: 'Thịt Nướng', icon: '🍖', loai: 'an', an: [32, 0, 6] },
  caSong: { ten: 'Cá Tươi', icon: '🐟', loai: 'an', an: [8, 2, -4] },
  caNuong:{ ten: 'Cá Nướng', icon: '🍢', loai: 'an', an: [26, 4, 6] },
  trung:  { ten: 'Trứng', icon: '🥚', loai: 'an', an: [8, 0, 0] },
  trungNuong:{ ten: 'Trứng Nướng', icon: '🍳', loai: 'an', an: [20, 0, 4] },
  chuoi:  { ten: 'Chuối', icon: '🍌', loai: 'an', an: [14, 6, 0] },
  chuoiNuong:{ ten: 'Chuối Nướng', icon: '🍠', loai: 'an', an: [24, 4, 5] },
  nam:    { ten: 'Nấm Rừng', icon: '🍄', loai: 'an', an: [5, 0, -8] },
  namNuong:{ ten: 'Nấm Nướng', icon: '🧆', loai: 'an', an: [12, 0, 6] },
  khoai:  { ten: 'Khoai Lang', icon: '🥔', loai: 'an', an: [12, 0, 0] },
  khoaiNuong:{ ten: 'Khoai Nướng', icon: '🍠', loai: 'an', an: [28, 0, 4] },
  nuocSach:{ ten: 'Nước Sạch', icon: '💧', loai: 'an', an: [0, 30, 0] },
  canhCa: { ten: 'Canh Cá', icon: '🍲', loai: 'an', an: [40, 30, 12] },
  xienThit:{ ten: 'Xiên Thịt Rau', icon: '🍢', loai: 'an', an: [45, 5, 10] },
  lauRung:{ ten: 'Lẩu Rừng', icon: '🥘', loai: 'an', an: [70, 40, 25] },
  bangGac:{ ten: 'Băng Gạc', icon: '🩹', loai: 'an', an: [0, 0, 25] },
  thuocHoiMau:{ ten: 'Thuốc Hồi Máu', icon: '❤️‍🩹', loai: 'an', an: [0, 0, 60] },
  traThaoMoc:{ ten: 'Trà Thảo Mộc', icon: '🍵', loai: 'an', an: [4, 30, 15] },
  thuocGiaiDoc:{ ten: 'Thuốc Giải Độc', icon: '💊', loai: 'an', an: [0, 5, 10], giaiDoc: true },

  // Công cụ (không cần cầm, có trong túi là dùng được)
  riuDa:  { ten: 'Rìu Đá', icon: '🪓', loai: 'cu', cong: 'riu', bac: 1 },
  cuocDa: { ten: 'Cuốc Đá', icon: '⛏️', loai: 'cu', cong: 'cuoc', bac: 1 },
  riuCung:{ ten: 'Rìu Gỗ Cứng', icon: '🪓', loai: 'cu', cong: 'riu', bac: 2, vien: '#7a3b12' },
  cuocCung:{ ten: 'Cuốc Gỗ Cứng', icon: '⛏️', loai: 'cu', cong: 'cuoc', bac: 2, vien: '#7a3b12' },
  riuSat: { ten: 'Rìu Sắt', icon: '🪓', loai: 'cu', cong: 'riu', bac: 3, vien: '#8aa4c8' },
  cuocSat:{ ten: 'Cuốc Sắt', icon: '⛏️', loai: 'cu', cong: 'cuoc', bac: 3, vien: '#8aa4c8' },
  canCau: { ten: 'Cần Câu', icon: '🎣', loai: 'cu', cong: 'can', bac: 1 },
  batDua: { ten: 'Bát Dừa', icon: '🥣', loai: 'cu', cong: 'binh', muc: 1 },
  binhTre:{ ten: 'Bình Tre', icon: '🧴', loai: 'cu', cong: 'binh', muc: 3 },

  // Trang bị: o = ô trang bị
  gayGo:  { ten: 'Gậy Gỗ', icon: '🏏', loai: 'trang', o: 'vuKhi', danh: 9, tam: 44 },
  giaoDa: { ten: 'Giáo Đá', icon: '🔱', loai: 'trang', o: 'vuKhi', danh: 15, tam: 54 },
  chuyGo: { ten: 'Chuỳ Gỗ Cứng', icon: '🔨', loai: 'trang', o: 'vuKhi', danh: 26, tam: 48 },
  cungTre:{ ten: 'Cung Tre', icon: '🏹', loai: 'trang', o: 'vuKhi', danh: 20, tam: 44, xa: 'muiTen' },
  kiemSat:{ ten: 'Kiếm Sắt', icon: '🗡️', loai: 'trang', o: 'vuKhi', danh: 40, tam: 54 },
  noSat:  { ten: 'Nỏ Sắt', icon: '🏹', loai: 'trang', o: 'vuKhi', danh: 46, tam: 44, xa: 'muiTenSat', vien: '#8aa4c8' },
  kiemVoChai:{ ten: 'Kiếm Vỏ Chai', icon: '⚔️', loai: 'trang', o: 'vuKhi', danh: 68, tam: 58 },
  aoCo:   { ten: 'Áo Cỏ', icon: '👘', loai: 'trang', o: 'giap', thu: 0.1 },
  giapDa: { ten: 'Giáp Da', icon: '🦺', loai: 'trang', o: 'giap', thu: 0.25, am: true },
  giapSat:{ ten: 'Giáp Sắt', icon: '🛡️', loai: 'trang', o: 'giap', thu: 0.4, am: true },
  aoChiuNhiet:{ ten: 'Áo Chịu Nhiệt', icon: '🧥', loai: 'trang', o: 'giap', thu: 0.48, am: true, chiuNhiet: true },
  muLa:   { ten: 'Mũ Lá', icon: '👒', loai: 'trang', o: 'mu', thu: 0.03 },
  muDa:   { ten: 'Mũ Da', icon: '🎩', loai: 'trang', o: 'mu', thu: 0.08 },
  muSat:  { ten: 'Mũ Sắt', icon: '⛑️', loai: 'trang', o: 'mu', thu: 0.12 },
  muVang: { ten: 'Mũ Vàng', icon: '👑', loai: 'trang', o: 'mu', thu: 0.15, mauThem: 15 },
  duoc:   { ten: 'Đuốc', icon: '🔥', loai: 'trang', o: 'den', sang: 150, chay: true },
  denLong:{ ten: 'Đèn Nấm', icon: '🏮', loai: 'trang', o: 'den', sang: 210 },
  giayCo: { ten: 'Dép Cỏ', icon: '🩴', loai: 'trang', o: 'giay', toc: 0.1 },
  giayDa: { ten: 'Giày Da', icon: '👢', loai: 'trang', o: 'giay', toc: 0.18 },
  vongSo: { ten: 'Vòng Vỏ Sò', icon: '📿', loai: 'trang', o: 'trangSuc', mauThem: 10 },
  buaHoMenh:{ ten: 'Bùa Hộ Mệnh', icon: '🧿', loai: 'trang', o: 'trangSuc', mauThem: 30, hoiMau: 0.6 },

  // Đạn & đồ dùng
  muiTen: { ten: 'Mũi Tên', icon: '➶', loai: 'dung' },
  muiTenSat:{ ten: 'Mũi Tên Sắt', icon: '➹', loai: 'dung' },
  thuocNo:{ ten: 'Thuốc Nổ', icon: '🧨', loai: 'dung', no: 90 },

  // Công trình
  luaTrai:{ ten: 'Lửa Trại', icon: '🔥', loai: 'ct' },
  banCheTao:{ ten: 'Bàn Chế Tạo', icon: '🛠️', loai: 'ct' },
  leuLa:  { ten: 'Lều Lá', icon: '⛺', loai: 'ct' },
  luongDat:{ ten: 'Luống Đất', icon: '🟫', loai: 'ct' },
  hangRao:{ ten: 'Hàng Rào', icon: '🚧', loai: 'ct' },
  bayThu: { ten: 'Bẫy Gai', icon: '🪤', loai: 'ct' },
  loNung: { ten: 'Lò Nung', icon: '🧱', loai: 'ct' },

  // Thuyền: den = đi tới được đảo số mấy (0..3), 4 = về nhà
  thuyenDocMoc:{ ten: 'Thuyền Độc Mộc', icon: '🛶', loai: 'thuyen', den: 1 },
  thuyenBuom:{ ten: 'Thuyền Buồm Tre', icon: '⛵', loai: 'thuyen', den: 2 },
  thuyenSat:{ ten: 'Thuyền Đáy Sắt', icon: '🚤', loai: 'thuyen', den: 3 },
  beLon:  { ten: 'Bè Lớn Vượt Biển', icon: '🚢', loai: 'thuyen', den: 4 },
};
// Điền id cho tiện tra cứu
for (const k in VAT) VAT[k].id = k;

// ---------- TÀI NGUYÊN TRÊN BẢN ĐỒ ----------
// cong: cần công cụ gì (null = tay không), bac: bậc công cụ tối thiểu
// mau: số nhát; roi: {vật: [ít, nhiều]}; moc: số ngày mọc lại (0 = không mọc lại)
// goc: true = sau khi hái vẫn còn gốc (bụi trống); ran: chặn đường đi
const NUT = {
  buiCo:   { ten: 'Bụi cỏ', cong: null, mau: 1, roi: { co: [2, 3] }, moc: 1 },
  canhKho: { ten: 'Cành khô', cong: null, mau: 1, roi: { canh: [2, 3] }, moc: 1 },
  daNho:   { ten: 'Đá cuội', cong: null, mau: 1, roi: { da: [1, 2] }, moc: 2 },
  voSoBai: { ten: 'Vỏ sò', cong: null, mau: 1, roi: { voSo: [1, 2] }, moc: 2 },
  buiQua:  { ten: 'Bụi quả mọng', cong: null, mau: 1, roi: { quaMong: [2, 3] }, moc: 2, goc: true, ran: true },
  duaRoi:  { ten: 'Dừa rụng', cong: null, mau: 1, roi: { dua: [1, 1] }, moc: 2 },
  cayDua:  { ten: 'Cây dừa', cong: 'riu', bac: 1, mau: 4, roi: { go: [2, 2], dua: [1, 2] }, moc: 3, ran: true },
  cayGo:   { ten: 'Cây gỗ', cong: 'riu', bac: 1, mau: 5, roi: { go: [2, 3], canh: [0, 1] }, moc: 3, ran: true },
  tangDa:  { ten: 'Tảng đá', cong: 'cuoc', bac: 1, mau: 6, roi: { da: [2, 3] }, moc: 4, ran: true },
  // Đảo 2
  cayRung: { ten: 'Cây rừng', cong: 'riu', bac: 2, mau: 7, roi: { goCung: [2, 3], go: [1, 2] }, moc: 4, ran: true },
  khomTre: { ten: 'Khóm tre', cong: 'riu', bac: 1, mau: 3, roi: { tre: [2, 3] }, moc: 2, ran: true },
  dayLeoCay:{ ten: 'Bụi dây leo', cong: null, mau: 2, roi: { dayLeo: [1, 2] }, moc: 2, goc: true, ran: true },
  cayChuoi:{ ten: 'Cây chuối', cong: null, mau: 1, roi: { chuoi: [1, 2] }, moc: 2, goc: true, ran: true },
  namRung: { ten: 'Nấm rừng', cong: null, mau: 1, roi: { nam: [1, 2] }, moc: 2 },
  // Đảo 3
  cayKho:  { ten: 'Cây khô', cong: 'riu', bac: 1, mau: 3, roi: { go: [2, 3], canh: [1, 2] }, moc: 3, ran: true },
  buiSay:  { ten: 'Bụi sậy', cong: null, mau: 1, roi: { say: [2, 3] }, moc: 1 },
  moThan:  { ten: 'Mỏ than bùn', cong: 'cuoc', bac: 1, mau: 4, roi: { than: [2, 3] }, moc: 3, ran: true },
  quangSatMo:{ ten: 'Mạch quặng sắt', cong: 'cuoc', bac: 2, mau: 8, roi: { quangSat: [2, 3] }, moc: 4, ran: true },
  namSangMo:{ ten: 'Nấm phát sáng', cong: null, mau: 1, roi: { namSang: [1, 2] }, moc: 2, sang: true },
  cayDuoc: { ten: 'Cây đước', cong: 'riu', bac: 2, mau: 6, roi: { goCung: [2, 3] }, moc: 4, ran: true },
  // Đảo 4
  daBazan: { ten: 'Đá bazan', cong: 'cuoc', bac: 2, mau: 6, roi: { da: [4, 5] }, moc: 4, ran: true },
  moLuuHuynh:{ ten: 'Mỏ lưu huỳnh', cong: 'cuoc', bac: 2, mau: 5, roi: { luuHuynh: [2, 3] }, moc: 4, ran: true },
  moVoChai:{ ten: 'Đá vỏ chai', cong: 'cuoc', bac: 3, mau: 9, roi: { daVoChai: [1, 2] }, moc: 5, ran: true },
  moVang:  { ten: 'Mạch vàng', cong: 'cuoc', bac: 3, mau: 9, roi: { vang: [1, 2] }, moc: 5, ran: true },
  cayTro:  { ten: 'Cây tro', cong: 'riu', bac: 1, mau: 3, roi: { go: [2, 3], than: [0, 1] }, moc: 3, ran: true },
};
for (const k in NUT) NUT[k].id = k;

// ---------- CÔNG THỨC CHẾ TẠO (60) ----------
// tram: cần đứng gần công trình nào (null = chế ngay trên tay)
// dao: mở khi đã tới đảo số mấy (0..3); can: vật cần có nhưng không bị tiêu hao
// sl: số lượng nhận được; nhom: nhóm hiển thị
const CONG_THUC = [
  // ----- Tay không (đảo 1) -----
  { ra: 'dayThung', nhom: 'cu', tram: null, dao: 0, vao: { co: 3 } },
  { ra: 'riuDa', nhom: 'cu', tram: null, dao: 0, vao: { canh: 2, da: 2 } },
  { ra: 'cuocDa', nhom: 'cu', tram: null, dao: 0, vao: { canh: 2, da: 3 } },
  { ra: 'gayGo', nhom: 'vk', tram: null, dao: 0, vao: { canh: 4 } },
  { ra: 'duoc', nhom: 'cu', tram: null, dao: 0, vao: { canh: 2, co: 2 } },
  { ra: 'luaTrai', nhom: 'ct', tram: null, dao: 0, vao: { go: 3, da: 4 } },
  { ra: 'banCheTao', nhom: 'ct', tram: null, dao: 0, vao: { go: 5, da: 3 } },
  { ra: 'batDua', nhom: 'cu', tram: null, dao: 0, vao: { dua: 1 } },
  { ra: 'aoCo', nhom: 'vk', tram: null, dao: 0, vao: { co: 8, dayThung: 2 } },
  { ra: 'muLa', nhom: 'vk', tram: null, dao: 0, vao: { co: 6, dayThung: 1 } },
  // ----- Bàn chế tạo (đảo 1) -----
  { ra: 'giaoDa', nhom: 'vk', tram: 'banCheTao', dao: 0, vao: { canh: 3, da: 3, dayThung: 1 } },
  { ra: 'canCau', nhom: 'cu', tram: 'banCheTao', dao: 0, vao: { canh: 3, dayThung: 2 } },
  { ra: 'leuLa', nhom: 'ct', tram: 'banCheTao', dao: 0, vao: { go: 6, co: 8, dayThung: 3 } },
  { ra: 'luongDat', nhom: 'ct', tram: 'banCheTao', dao: 0, vao: { go: 3, co: 4 } },
  { ra: 'hangRao', nhom: 'ct', tram: 'banCheTao', dao: 0, vao: { go: 2 } },
  { ra: 'bayThu', nhom: 'ct', tram: 'banCheTao', dao: 0, vao: { canh: 4, dayThung: 2 } },
  { ra: 'giayCo', nhom: 'vk', tram: 'banCheTao', dao: 0, vao: { co: 6, dayThung: 2 } },
  { ra: 'vongSo', nhom: 'vk', tram: 'banCheTao', dao: 0, vao: { voSo: 6, dayThung: 1 } },
  { ra: 'bangGac', sl: 2, nhom: 'an', tram: 'banCheTao', dao: 0, vao: { co: 3, dayThung: 1 } },
  { ra: 'thuyenDocMoc', nhom: 'th', tram: 'banCheTao', dao: 0, vao: { go: 16, canh: 10, dayThung: 6, da: 4 } },
  // ----- Lửa trại: nấu ăn -----
  { ra: 'thitNuong', nhom: 'an', tram: 'luaTrai', dao: 0, vao: { thitSong: 1 } },
  { ra: 'caNuong', nhom: 'an', tram: 'luaTrai', dao: 0, vao: { caSong: 1 } },
  { ra: 'trungNuong', nhom: 'an', tram: 'luaTrai', dao: 0, vao: { trung: 1 } },
  { ra: 'khoaiNuong', nhom: 'an', tram: 'luaTrai', dao: 0, vao: { khoai: 1 } },
  { ra: 'canhCa', nhom: 'an', tram: 'luaTrai', dao: 0, can: { batDua: 1 }, vao: { caSong: 2, nuocSach: 1 } },
  { ra: 'chuoiNuong', nhom: 'an', tram: 'luaTrai', dao: 1, vao: { chuoi: 1 } },
  { ra: 'namNuong', nhom: 'an', tram: 'luaTrai', dao: 1, vao: { nam: 1 } },
  { ra: 'xienThit', nhom: 'an', tram: 'luaTrai', dao: 1, vao: { thitSong: 1, khoai: 1, canh: 1 } },
  { ra: 'lauRung', nhom: 'an', tram: 'luaTrai', dao: 1, can: { binhTre: 1 }, vao: { thitSong: 2, nam: 2, nuocSach: 2 } },
  // ----- Bàn chế tạo (đảo 2: Rừng Rậm) -----
  { ra: 'riuCung', nhom: 'cu', tram: 'banCheTao', dao: 1, vao: { tre: 3, da: 4, dayLeo: 2 } },
  { ra: 'cuocCung', nhom: 'cu', tram: 'banCheTao', dao: 1, vao: { goCung: 3, da: 5, dayLeo: 2 } },
  { ra: 'chuyGo', nhom: 'vk', tram: 'banCheTao', dao: 1, vao: { goCung: 5, da: 4, dayLeo: 2 } },
  { ra: 'cungTre', nhom: 'vk', tram: 'banCheTao', dao: 1, vao: { tre: 6, dayLeo: 4 } },
  { ra: 'muiTen', sl: 10, nhom: 'vk', tram: 'banCheTao', dao: 1, vao: { tre: 2, da: 1, long: 1 } },
  { ra: 'giapDa', nhom: 'vk', tram: 'banCheTao', dao: 1, vao: { daThu: 5, dayLeo: 3 } },
  { ra: 'muDa', nhom: 'vk', tram: 'banCheTao', dao: 1, vao: { daThu: 2, dayLeo: 1 } },
  { ra: 'giayDa', nhom: 'vk', tram: 'banCheTao', dao: 1, vao: { daThu: 3, dayLeo: 2 } },
  { ra: 'binhTre', nhom: 'cu', tram: 'banCheTao', dao: 1, vao: { tre: 3, dayLeo: 1 } },
  { ra: 'thuyenBuom', nhom: 'th', tram: 'banCheTao', dao: 1, can: { ngocRung: 1 }, vao: { tre: 20, goCung: 12, dayLeo: 10, daThu: 4 } },
  // ----- Đảo 3: Đầm Lầy, lò nung -----
  { ra: 'loNung', nhom: 'ct', tram: 'banCheTao', dao: 2, vao: { da: 14, goCung: 4, than: 2 } },
  { ra: 'thoiSat', nhom: 'tn', tram: 'loNung', dao: 2, vao: { quangSat: 2, than: 1 } },
  { ra: 'riuSat', nhom: 'cu', tram: 'banCheTao', dao: 2, vao: { thoiSat: 3, goCung: 2 } },
  { ra: 'cuocSat', nhom: 'cu', tram: 'banCheTao', dao: 2, vao: { thoiSat: 3, goCung: 2 } },
  { ra: 'kiemSat', nhom: 'vk', tram: 'banCheTao', dao: 2, vao: { thoiSat: 5, daThu: 1 } },
  { ra: 'giapSat', nhom: 'vk', tram: 'banCheTao', dao: 2, vao: { thoiSat: 8, daThu: 3 } },
  { ra: 'muSat', nhom: 'vk', tram: 'banCheTao', dao: 2, vao: { thoiSat: 3 } },
  { ra: 'denLong', nhom: 'cu', tram: 'banCheTao', dao: 2, vao: { thoiSat: 2, namSang: 3 } },
  { ra: 'thuocGiaiDoc', sl: 2, nhom: 'an', tram: 'luaTrai', dao: 2, vao: { say: 2, namSang: 1 } },
  { ra: 'thuocHoiMau', nhom: 'an', tram: 'luaTrai', dao: 2, vao: { chuoi: 2, namSang: 1, nuocSach: 1 } },
  { ra: 'traThaoMoc', sl: 2, nhom: 'an', tram: 'luaTrai', dao: 2, vao: { say: 2, nuocSach: 1 } },
  { ra: 'noSat', nhom: 'vk', tram: 'banCheTao', dao: 2, vao: { thoiSat: 4, goCung: 3, dayLeo: 3 } },
  { ra: 'muiTenSat', sl: 10, nhom: 'vk', tram: 'banCheTao', dao: 2, vao: { tre: 2, thoiSat: 1 } },
  { ra: 'thuyenSat', nhom: 'th', tram: 'banCheTao', dao: 2, can: { ngocDam: 1 }, vao: { thoiSat: 12, goCung: 15, say: 10, daThu: 4 } },
  // ----- Đảo 4: Núi Lửa -----
  { ra: 'aoChiuNhiet', nhom: 'vk', tram: 'banCheTao', dao: 3, vao: { vayLua: 5, thoiSat: 4, daThu: 4 } },
  { ra: 'kiemVoChai', nhom: 'vk', tram: 'banCheTao', dao: 3, vao: { daVoChai: 5, thoiSat: 2, vang: 1 } },
  { ra: 'thuocNo', sl: 2, nhom: 'vk', tram: 'banCheTao', dao: 3, vao: { luuHuynh: 2, than: 2 } },
  { ra: 'muVang', nhom: 'vk', tram: 'banCheTao', dao: 3, vao: { vang: 4, thoiSat: 1 } },
  { ra: 'buaHoMenh', nhom: 'vk', tram: 'banCheTao', dao: 3, vao: { vang: 3, daVoChai: 2, namSang: 2 } },
  { ra: 'thoiSat', id: 'thoiSat3', sl: 3, nhom: 'tn', tram: 'loNung', dao: 3, vao: { quangSat: 4, luuHuynh: 1, than: 1 } },
  { ra: 'beLon', nhom: 'th', tram: 'banCheTao', dao: 3, can: { ngocRung: 1, ngocDam: 1, ngocLua: 1 },
    vao: { goCung: 30, thoiSat: 15, dayLeo: 15, vayLua: 6, daVoChai: 4 } },
];
CONG_THUC.forEach((c, i) => { c.id = c.id || c.ra; c.so = i; c.sl = c.sl || 1; });

const NHOM_CT = [
  { id: 'tatCa', ten: 'Tất cả' },
  { id: 'cu', ten: 'Công cụ' },
  { id: 'vk', ten: 'Vũ khí & Giáp' },
  { id: 'an', ten: 'Nấu ăn' },
  { id: 'ct', ten: 'Công trình' },
  { id: 'tn', ten: 'Luyện' },
  { id: 'th', ten: 'Thuyền' },
];

// ---------- ĐỘNG VẬT & QUÁI ----------
// kieu: hien (hiền, bỏ chạy), trungLap (đánh lại khi bị đánh), du (hung dữ)
// bay: bay qua nước/vật cản; doc: cắn gây độc; dem: chỉ xuất hiện ban đêm
// mau, danh: chỉ số gốc (đã tính sẵn độ khó theo đảo, trừ Sói Đêm)
const QUAI = {
  gaRung:  { ten: 'Gà Rừng', kieu: 'hien', mau: 18, danh: 0, toc: 80, r: 10, roi: { thitSong: [1, 1], long: [1, 2], trung: [0, 1] } },
  cuaBien: { ten: 'Cua Biển', kieu: 'du', mau: 22, danh: 4, toc: 55, r: 10, tam: 90, roi: { thitSong: [0, 1], voSo: [1, 1] } },
  haiAu:   { ten: 'Hải Âu', kieu: 'hien', mau: 12, danh: 0, toc: 110, r: 9, bay: true, roi: { long: [1, 2] } },
  soiDem:  { ten: 'Sói Bóng Đêm', kieu: 'du', mau: 40, danh: 7, toc: 115, r: 12, dem: true, roi: { thitSong: [1, 1], daThu: [0, 1] } },
  lonRung: { ten: 'Lợn Rừng', kieu: 'trungLap', mau: 110, danh: 16, toc: 105, r: 13, roi: { thitSong: [2, 2], daThu: [1, 2] } },
  khi:     { ten: 'Khỉ Tinh Nghịch', kieu: 'du', mau: 70, danh: 12, toc: 135, r: 10, roi: { chuoi: [1, 1], daThu: [0, 1], long: [0, 1] } },
  ranXanh: { ten: 'Rắn Lục', kieu: 'du', mau: 60, danh: 13, toc: 85, r: 10, doc: true, roi: { nocDoc: [1, 1], daThu: [0, 1] } },
  baoDom:  { ten: 'Báo Đốm', kieu: 'du', mau: 150, danh: 22, toc: 150, r: 13, dem: true, roi: { daThu: [2, 3], thitSong: [1, 1] } },
  echDoc:  { ten: 'Ếch Độc', kieu: 'du', mau: 130, danh: 20, toc: 95, r: 10, doc: true, nhay: true, roi: { nocDoc: [1, 1], thitSong: [0, 1] } },
  muoi:    { ten: 'Muỗi Khổng Lồ', kieu: 'du', mau: 70, danh: 16, toc: 140, r: 9, bay: true, doc: true, roi: { nocDoc: [0, 1], long: [0, 1] } },
  caSauCon:{ ten: 'Cá Sấu Con', kieu: 'du', mau: 260, danh: 32, toc: 95, r: 14, roi: { daThu: [2, 3], thitSong: [1, 2] } },
  doiLua:  { ten: 'Dơi Lửa', kieu: 'du', mau: 180, danh: 34, toc: 150, r: 10, bay: true, roi: { luuHuynh: [0, 1], long: [0, 1] } },
  kyDaLua: { ten: 'Kỳ Đà Lửa', kieu: 'du', mau: 420, danh: 52, toc: 100, r: 14, roi: { vayLua: [1, 2], thitSong: [1, 1] } },
  nguoiDa: { ten: 'Người Đá', kieu: 'trungLap', mau: 700, danh: 70, toc: 60, r: 17, roi: { daVoChai: [1, 2], vang: [0, 1], da: [2, 3] } },
  ranLua:  { ten: 'Rắn Lửa', kieu: 'du', mau: 300, danh: 46, toc: 110, r: 11, roi: { vayLua: [1, 1], nocDoc: [1, 1] } },
  // ----- Trùm -----
  khiDotChua: { ten: 'Khỉ Đột Chúa', trum: true, kieu: 'du', mau: 1100, danh: 30, toc: 110, r: 26, roi: { ngocRung: [1, 1], daThu: [4, 4], chuoi: [4, 4] } },
  caSauChua:  { ten: 'Cá Sấu Chúa', trum: true, kieu: 'du', mau: 2400, danh: 48, toc: 100, r: 30, roi: { ngocDam: [1, 1], daThu: [6, 6], thoiSat: [3, 3] } },
  rongDungNham:{ ten: 'Rồng Dung Nham', trum: true, kieu: 'du', mau: 4200, danh: 66, toc: 105, r: 32, roi: { ngocLua: [1, 1], vayLua: [6, 6], vang: [4, 4] } },
};
for (const k in QUAI) QUAI[k].id = k;

// ---------- CÁC ĐẢO ----------
// quai: [loài, số lượng ban ngày]; dem: loài xuất hiện ban đêm
const DAO = [
  { ten: 'Đảo Bãi Cát', hat: 1307, mau: '#f2d58c', trum: null,
    quai: [['gaRung', 9], ['cuaBien', 10], ['haiAu', 6]], dem: ['soiDem'],
    moTa: 'Bãi cát trắng, rừng dừa và những chú cua nghịch ngợm.' },
  { ten: 'Đảo Rừng Rậm', hat: 2711, mau: '#3f8f3a', trum: 'khiDotChua',
    quai: [['lonRung', 9], ['khi', 8], ['ranXanh', 8], ['gaRung', 5]], dem: ['soiDem', 'baoDom'],
    moTa: 'Rừng nhiệt đới rậm rạp, tre, chuối và bầy khỉ tinh nghịch.' },
  { ten: 'Đảo Đầm Lầy', hat: 3907, mau: '#5d7a4a', trum: 'caSauChua',
    quai: [['echDoc', 10], ['muoi', 8], ['caSauCon', 7], ['lonRung', 3]], dem: ['soiDem', 'muoi'],
    moTa: 'Bùn lầy, sậy cao và nấm phát sáng. Coi chừng độc!' },
  { ten: 'Đảo Núi Lửa', hat: 4513, mau: '#7a3a2a', trum: 'rongDungNham',
    quai: [['kyDaLua', 8], ['doiLua', 8], ['nguoiDa', 5], ['ranLua', 7]], dem: ['soiDem', 'doiLua'],
    moTa: 'Dung nham, tro bụi, kim loại quý và Rồng Dung Nham.' },
];

const MUA = [
  { ten: 'Xuân', icon: '🌸' },
  { ten: 'Hạ', icon: '☀️' },
  { ten: 'Thu', icon: '🍂' },
  { ten: 'Đông', icon: '❄️' },
];

// ---------- NHIỆM VỤ (20) ----------
// kieu: nhat (có đủ trong túi / đã nhặt tổng), che (đã chế tạo), ha (đã hạ), dao (đã tới đảo), ngay, trum, venha
const NHIEM_VU = [
  { ten: 'Nhặt cành khô', moTa: 'Nhặt 6 Cành Cây trên bãi cát.', kieu: 'nhat', vat: 'canh', sl: 6, thuong: { quaMong: 4 } },
  { ten: 'Rìu đầu tiên', moTa: 'Nhặt đá rồi chế Rìu Đá (nút 🔨).', kieu: 'che', vat: 'riuDa', sl: 1, thuong: { dua: 2 } },
  { ten: 'Đốn cây', moTa: 'Chặt cây lấy 8 Gỗ.', kieu: 'nhat', vat: 'go', sl: 8, thuong: { co: 4 } },
  { ten: 'Ngọn lửa ấm', moTa: 'Dựng Lửa Trại để nấu ăn và sưởi ấm.', kieu: 'che', vat: 'luaTrai', sl: 1, thuong: { thitSong: 2 } },
  { ten: 'Bàn chế tạo', moTa: 'Dựng Bàn Chế Tạo để mở thêm nhiều công thức.', kieu: 'che', vat: 'banCheTao', sl: 1, thuong: { dayThung: 2 } },
  { ten: 'Vũ khí tự vệ', moTa: 'Chế Giáo Đá ở bàn chế tạo.', kieu: 'che', vat: 'giaoDa', sl: 1, thuong: { bangGac: 2 } },
  { ten: 'Bữa ăn nóng', moTa: 'Nướng 3 món ăn bên lửa trại.', kieu: 'nau', sl: 3, thuong: { duoc: 1 } },
  { ten: 'Ngư phủ nhí', moTa: 'Chế Cần Câu và câu được 3 con cá.', kieu: 'cau', sl: 3, thuong: { dayThung: 3 } },
  { ten: 'Mái nhà nhỏ', moTa: 'Dựng Lều Lá. Ngủ trong lều để qua đêm và lưu chỗ hồi sinh.', kieu: 'che', vat: 'leuLa', sl: 1, thuong: { thitNuong: 2 } },
  { ten: 'Thợ săn bãi biển', moTa: 'Hạ 6 Cua Biển hoặc Sói Bóng Đêm.', kieu: 'haNhieu', vat: ['cuaBien', 'soiDem'], sl: 6, thuong: { voSo: 4 } },
  { ten: 'Ra khơi', moTa: 'Đóng Thuyền Độc Mộc rồi ra bờ biển bấm ⛵ để sang Đảo Rừng Rậm.', kieu: 'dao', dao: 1, thuong: { chuoi: 3 } },
  { ten: 'Cung thủ rừng xanh', moTa: 'Chế Cung Tre và 10 Mũi Tên.', kieu: 'che', vat: 'cungTre', sl: 1, thuong: { muiTen: 10 } },
  { ten: 'Giáp da', moTa: 'Săn Lợn Rừng lấy da, chế Giáp Da.', kieu: 'che', vat: 'giapDa', sl: 1, thuong: { thitNuong: 3 } },
  { ten: 'Vua Rừng Xanh', moTa: 'Hạ Khỉ Đột Chúa ở phía bắc đảo (theo mũi tên vàng).', kieu: 'trum', vat: 'khiDotChua', thuong: { bangGac: 4 } },
  { ten: 'Thuyền buồm', moTa: 'Đóng Thuyền Buồm Tre và sang Đảo Đầm Lầy.', kieu: 'dao', dao: 2, thuong: { thuocGiaiDoc: 2 } },
  { ten: 'Thợ rèn', moTa: 'Dựng Lò Nung và luyện 6 Thỏi Sắt.', kieu: 'nhat', vat: 'thoiSat', sl: 6, thuong: { than: 3 } },
  { ten: 'Chúa Đầm Lầy', moTa: 'Hạ Cá Sấu Chúa ở phía bắc đầm lầy.', kieu: 'trum', vat: 'caSauChua', thuong: { thuocHoiMau: 3 } },
  { ten: 'Đảo lửa', moTa: 'Đóng Thuyền Đáy Sắt và sang Đảo Núi Lửa. Nhớ chế Áo Chịu Nhiệt!', kieu: 'dao', dao: 3, thuong: { nuocSach: 6 } },
  { ten: 'Rồng Dung Nham', moTa: 'Hạ Rồng Dung Nham trong miệng núi lửa.', kieu: 'trum', vat: 'rongDungNham', thuong: { thuocHoiMau: 3 } },
  { ten: 'Về nhà!', moTa: 'Đóng Bè Lớn Vượt Biển (gỗ cứng, dây leo có nhiều ở Đảo Rừng Rậm), ra bờ biển bấm ⛵ để về nhà.', kieu: 'venha', thuong: {} },
];
