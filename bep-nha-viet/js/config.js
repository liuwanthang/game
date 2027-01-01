/* =========================================================================
   BẾP NHÀ VIỆT – config.js
   Khối HẰNG SỐ CÂN BẰNG + bảng nguyên liệu, dụng cụ nấu.
   Muốn chỉnh độ khó: sửa BAL bên dưới (không cần đụng vào logic).
   ========================================================================= */
(function () {
  'use strict';
  var G = (typeof window !== 'undefined' ? window : globalThis).BNV = (typeof window !== 'undefined' ? window : globalThis).BNV || {};

  /* ---------------------------------------------------------------------
     1. CÂN BẰNG ĐỘ KHÓ
     Mỗi món có "bậc" (tier) 1–4. Bậc 1 = 15 món đầu (30% nội dung), rất dễ.
     Từ bậc 2 trở đi độ khó tăng RÕ RỆT: cửa sổ canh giờ hẹp lại, lửa nhanh
     hơn, có sự cố bất ngờ (trào nồi, cạn nước…), lọ gia vị "gây nhiễu".
       win     : hệ số độ rộng cửa sổ chấp nhận (canh vàng, nêm, thái…) – nhỏ = khó
       spd     : hệ số tốc độ (chín nhanh, khét nhanh, rót nhanh) – lớn = khó
       evt     : số sự cố ngẫu nhiên thêm trong các bước ninh/kho/luộc
       decoy   : số lọ gia vị sai đặt lẫn vào khi ướp
       hideGuide: ẩn vạch hướng dẫn khi thái (chỉ còn vạch mờ ở mép)
       hideWin : ẩn vùng "vừa chín" trên thanh màu, phải nhìn màu thức ăn
       strict  : phải cho nguyên liệu đúng thứ tự công thức
       evTime  : số giây được phép để xử lý một sự cố
     --------------------------------------------------------------------- */
  G.BAL = {
    tiers: {
      1: { ten: 'Dễ',      win: 1.75, spd: 0.75, evt: 0, decoy: 0, hideGuide: false, hideWin: false, strict: false, evTime: 6.0 },
      2: { ten: 'Vừa',     win: 0.82, spd: 1.15, evt: 1, decoy: 1, hideGuide: false, hideWin: false, strict: true,  evTime: 3.2 },
      3: { ten: 'Khó',     win: 0.62, spd: 1.40, evt: 2, decoy: 2, hideGuide: true,  hideWin: true,  strict: true,  evTime: 2.6 },
      4: { ten: 'Rất khó', win: 0.50, spd: 1.60, evt: 3, decoy: 3, hideGuide: true,  hideWin: true,  strict: true,  evTime: 2.2 },
      5: { ten: 'Bếp trưởng', win: 0.42, spd: 1.75, evt: 4, decoy: 3, hideGuide: true, hideWin: true, strict: true, evTime: 2.1 } // dùng cho Thử thách hôm nay
    },
    // Số sao cần để mở khoá từng bậc (tối đa 150 sao cho 50 món)
    unlock: { 1: 0, 2: 18, 3: 45, 4: 80 },
    // Ngưỡng chất lượng trung bình để được 2 sao, 3 sao
    star: { two: 0.72, three: 0.9 },
    // Trọng số từng loại thao tác khi tính điểm món (thao tác cần khéo tay tính nhiều hơn)
    weight: { wash: 0.25, wait: 0, peel: 0.25, stove: 0.15, mix: 0.25, transfer: 0.35, add: 0.5, garnish: 0.6,
              slice: 1, mince: 0.9, smash: 1, marinate: 1, pour: 1.1, fry: 1.5, stir: 1.2, simmer: 1.3, roll: 1 },
    hintCost: 0.06,      // mỗi lần Gợi ý trừ chất lượng bước hiện tại
    autoQ: 0.45,         // bước bấm "Tự làm" chỉ được tối đa chất lượng này; món có bước tự làm tối đa 2 sao
    wash:   { dist: 1500, perTier: 260 },     // quãng đường kỳ rửa (px thế giới)
    peel:   { minLen: 0.45 },                  // nét vuốt phải dài ít nhất 45% bề ngang nguyên liệu
    slice:  { tol: 0.42 },                     // sai số cho phép so với vạch (tỉ lệ khoảng cách 2 vạch) khi win = 1
    mince:  { rate: 4.0, perTier: 4 },         // nhát băm/giây cần đạt; mỗi bậc thêm 4 nhát
    smash:  { spd: 1.1, zone: 0.2, center: 0.78 },
    pour:   { rate: 0.40, zone: 0.17, center: 0.6 },
    fry:    { rate: 0.21, win: 0.30, burn: 1.6, heatMul: [0, 0.55, 1, 1.45] },
    stir:   { scorch: 0.34, cool: 0.0042, play: [5, 9], warn: 0.7 },
    simmer: { rate: 240, play: [3.2, 9] },     // 240 giây thật = 1 giây chơi, kẹp trong [3.2, 9] giây
    wait:   { rate: 360, play: [1.6, 4.2] },
    activeMul: 10,       // bước thao tác: đồng hồ bếp chạy nhanh gấp 10 lần
    ffMul: 3,            // giữ nút Tua nhanh: nhanh gấp 3
    mix:    { rot: 3 },
    garnish:{ r: 46 },
    mam:    { timeMul: 1.35 },                 // giới hạn thời gian Mâm cơm = tổng thời gian chuẩn × hệ số
    ranks: [ [0, 'Phụ bếp'], [12, 'Đầu bếp tập sự'], [35, 'Đầu bếp gia đình'], [65, 'Đầu bếp'], [100, 'Bếp phó'], [130, 'Bếp trưởng'], [150, 'Đại đầu bếp'] ]
  };

  /* ---------------------------------------------------------------------
     2. BỮA ĂN
     --------------------------------------------------------------------- */
  G.MEALS = [
    { id: 'sang',  ten: 'Bữa sáng', icon: '🌅', sky: 'sang' },
    { id: 'trua',  ten: 'Bữa trưa', icon: '☀️', sky: 'trua' },
    { id: 'toi',   ten: 'Bữa tối',  icon: '🌙', sky: 'toi' },
    { id: 'anvat', ten: 'Ăn vặt & Chè', icon: '🍧', sky: 'chieu' }
  ];
  G.HEAT = ['tắt', 'nhỏ', 'vừa', 'lớn'];

  /* ---------------------------------------------------------------------
     3. DỤNG CỤ NẤU (đặt lên bếp)
     --------------------------------------------------------------------- */
  G.VESSEL = {
    noi:    { n: 'nồi',       r: 118, style: 'metal' },
    noilon: { n: 'nồi lớn',   r: 132, style: 'metal' },
    xoong:  { n: 'xoong nhỏ', r: 100, style: 'metal' },
    chao:   { n: 'chảo',      r: 124, style: 'pan' },
    noidat: { n: 'nồi đất',   r: 104, style: 'clay' },
    xuhap:  { n: 'xửng hấp',  r: 124, style: 'steam' },
    vi:     { n: 'vỉ nướng',  r: 124, style: 'grill' }
  };

  /* ---------------------------------------------------------------------
     4. NGUYÊN LIỆU
     n: tên; s: hình dáng để vẽ; c: màu chính; c2: màu phụ (ruột/mỡ/vỏ)
     k: 'solid' | 'liquid' | 'powder'
     Hình dáng: slab (miếng thịt), ribs, bone, chicken, fish, shrimp, squid,
     crab, egg, tofu, bulb, stalk, leafy, herb, round, long, root, cabbage,
     pumpkin, corn, noodle, grain, bread, sheet, mince, sausage, mushroom,
     pineapple, sprout, paste, roll
     --------------------------------------------------------------------- */
  var I = {
    // --- Thịt, cá, trứng ---
    thitbo:   { n: 'thịt bò', s: 'slab', c: '#b3343a', c2: '#f1d2cc' },
    bonam:    { n: 'nạm bò', s: 'slab', c: '#a8383a', c2: '#f4e2d2' },
    xuongbo:  { n: 'xương ống bò', s: 'bone', c: '#efe3cf', c2: '#c0524e' },
    thitheo:  { n: 'thịt heo nạc', s: 'slab', c: '#e0827f', c2: '#f7d9cf' },
    bachi:    { n: 'thịt ba chỉ', s: 'slab', c: '#e28a88', c2: '#fbeee6', stripe: 1 },
    suon:     { n: 'sườn non', s: 'ribs', c: '#df8a84', c2: '#f4ece0' },
    cotlet:   { n: 'sườn cốt lết', s: 'slab', c: '#dc8580', c2: '#f7efe4' },
    thitbam:  { n: 'thịt heo xay', s: 'mince', c: '#e39a97', c2: '#f6d8d2' },
    xuongheo: { n: 'xương heo', s: 'bone', c: '#f1e6d6', c2: '#d98a84' },
    ga:       { n: 'gà ta', s: 'chicken', c: '#f3d5a4', c2: '#e9b97c' },
    ucga:     { n: 'ức gà', s: 'slab', c: '#f3c6b6', c2: '#fbe6dc' },
    calo:     { n: 'cá lóc', s: 'fish', c: '#4c5a4a', c2: '#e9e4dc' },
    carophi:  { n: 'cá rô phi', s: 'fish', c: '#7c8794', c2: '#eeeae2' },
    cabasa:   { n: 'cá basa', s: 'fish', c: '#9aa3ad', c2: '#f3efe8' },
    tom:      { n: 'tôm', s: 'shrimp', c: '#9eb3b8', c2: '#f08a4b' },
    muc:      { n: 'mực ống', s: 'squid', c: '#efe6e6', c2: '#b77a8a' },
    cuaxay:   { n: 'cua đồng xay', s: 'mince', c: '#8a6a4e', c2: '#c9a17a' },
    thitcua:  { n: 'thịt cua', s: 'mince', c: '#f4e5d4', c2: '#f08a5b' },
    trung:    { n: 'trứng gà', s: 'egg', c: '#f2dfc4', c2: '#f7b733' },
    dauphu:   { n: 'đậu phụ', s: 'tofu', c: '#f6ecd0', c2: '#e9d9aa' },
    chalua:   { n: 'chả lụa', s: 'sausage', c: '#efe1cd', c2: '#c9b293' },
    pate:     { n: 'pate gan', s: 'paste', c: '#9a6a4e', c2: '#b88a6a' },
    lapxuong: { n: 'lạp xưởng', s: 'sausage', c: '#b3322e', c2: '#f0c0a8' },
    gioheo:   { n: 'giò heo', s: 'bone', c: '#f0d2c0', c2: '#e6b8a0' },
    bogiotron:{ n: 'bắp bò', s: 'slab', c: '#a63a3a', c2: '#e9c8be' },
    // --- Rau củ, gia vị tươi ---
    toi:      { n: 'tỏi', s: 'bulb', c: '#f4efe4', c2: '#fffaf0' },
    hanhtim:  { n: 'hành tím', s: 'bulb', c: '#a75a7a', c2: '#f0d6e2' },
    hanhtay:  { n: 'hành tây', s: 'bulb', c: '#e9cfa0', c2: '#faf3e6', big: 1 },
    hanhla:   { n: 'hành lá', s: 'stalk', c: '#4fa84a', c2: '#f2f6e6' },
    sa:       { n: 'sả', s: 'stalk', c: '#b9cf85', c2: '#f4f1da' },
    gung:     { n: 'gừng', s: 'root', c: '#d9b377', c2: '#f4e1a8' },
    rieng:    { n: 'riềng', s: 'root', c: '#e0b9a0', c2: '#f6ead8' },
    ot:       { n: 'ớt', s: 'long', c: '#d92b2b', c2: '#f6d2a0', small: 1 },
    cachua:   { n: 'cà chua', s: 'round', c: '#e0402e', c2: '#f38a6a' },
    carot:    { n: 'cà rốt', s: 'long', c: '#ef8a2a', c2: '#f7b25a' },
    bapcai:   { n: 'bắp cải', s: 'cabbage', c: '#b5d48a', c2: '#e8f2d2' },
    raumuong: { n: 'rau muống', s: 'leafy', c: '#3f9a3c', c2: '#b8d88a' },
    raungot:  { n: 'rau ngót', s: 'leafy', c: '#2f7f34', c2: '#8fc46a' },
    mongtoi:  { n: 'rau mồng tơi', s: 'leafy', c: '#2e7a2e', c2: '#9ad070' },
    bido:     { n: 'bí đỏ', s: 'pumpkin', c: '#e88a2a', c2: '#f7c25a' },
    khoqua:   { n: 'khổ qua', s: 'long', c: '#6aa84a', c2: '#e9f2d8', bumpy: 1 },
    catim:    { n: 'cà tím', s: 'long', c: '#5b2f6e', c2: '#f1ead0' },
    dudu:     { n: 'đu đủ xanh', s: 'long', c: '#5f9a3a', c2: '#f2efc8', big: 1 },
    dualeo:   { n: 'dưa leo', s: 'long', c: '#3f8a3a', c2: '#e9f4d8' },
    gia:      { n: 'giá đỗ', s: 'sprout', c: '#f4f1de', c2: '#d9e6a0' },
    rauthom:  { n: 'rau thơm', s: 'herb', c: '#3e9a44', c2: '#7cc46a' },
    ngo:      { n: 'ngò rí', s: 'herb', c: '#4aa84a', c2: '#8fd07a' },
    lachanh:  { n: 'lá chanh', s: 'herb', c: '#2d6e32', c2: '#5a9a4a' },
    xalach:   { n: 'xà lách', s: 'leafy', c: '#8fc45a', c2: '#d8ecb0' },
    chanh:    { n: 'chanh', s: 'round', c: '#6fb43a', c2: '#d8ec8a', small: 1 },
    me:       { n: 'me chua', s: 'paste', c: '#7a4a2a', c2: '#a8703a' },
    thom:     { n: 'dứa', s: 'pineapple', c: '#e9b83a', c2: '#f7dc6a' },
    dauxanh:  { n: 'đậu xanh cà vỏ', s: 'grain', c: '#f1cf4a', c2: '#e6b83a' },
    dauden:   { n: 'đậu đen', s: 'grain', c: '#2a2530', c2: '#4a4050' },
    bap:      { n: 'bắp nếp', s: 'corn', c: '#f3e2a0', c2: '#8fb84a' },
    chuoi:    { n: 'chuối sứ', s: 'long', c: '#e9d24a', c2: '#fbf3d0' },
    nam:      { n: 'nấm rơm', s: 'mushroom', c: '#7a6a5a', c2: '#e9e2d2' },
    moc:      { n: 'mộc nhĩ', s: 'mushroom', c: '#3a2a24', c2: '#5a4238', flat: 1 },
    daubap:   { n: 'đậu bắp', s: 'long', c: '#6aa84a', c2: '#e6f0c8' },
    bacha:    { n: 'bạc hà (dọc mùng)', s: 'stalk', c: '#b8d8a8', c2: '#eef6e6' },
    bapchuoi: { n: 'bắp chuối bào', s: 'sprout', c: '#efe1d8', c2: '#c98aa0' },
    thila:    { n: 'thì là', s: 'herb', c: '#5aa84a', c2: '#a8d87a' },
    cantay:   { n: 'cần tây', s: 'stalk', c: '#7ab85a', c2: '#dcefc8' },
    hanhphi:  { n: 'hành phi', s: 'grain', c: '#c98a3a', c2: '#a8692a' },
    dauphong: { n: 'đậu phộng rang', s: 'grain', c: '#d9a86a', c2: '#b8834a' },
    khoaimon: { n: 'khoai môn', s: 'root', c: '#a89a8a', c2: '#ece2e8' },
    cuden:    { n: 'củ đậu', s: 'round', c: '#d9c4a0', c2: '#fbf8f0' },
    // --- Tinh bột ---
    gao:      { n: 'gạo tẻ', s: 'grain', c: '#f7f4ec', c2: '#e6e0d0' },
    gaonep:   { n: 'gạo nếp', s: 'grain', c: '#fbfaf4', c2: '#ece6d8' },
    comnguoi: { n: 'cơm nguội', s: 'grain', c: '#faf7ef', c2: '#e9e3d4' },
    comtam:   { n: 'gạo tấm', s: 'grain', c: '#f6f1e6', c2: '#e3dccb' },
    banhpho:  { n: 'bánh phở', s: 'noodle', c: '#f7f3ea', c2: '#e9e2d2', flat: 1 },
    bun:      { n: 'bún tươi', s: 'noodle', c: '#fbf9f2', c2: '#ece8dc' },
    bunbo:    { n: 'bún sợi to', s: 'noodle', c: '#faf6ec', c2: '#e6e0d0', thick: 1 },
    hutieu:   { n: 'hủ tiếu dai', s: 'noodle', c: '#f1ede2', c2: '#dcd6c8' },
    miquang:  { n: 'mì Quảng', s: 'noodle', c: '#f2cf5a', c2: '#e6b83a', flat: 1 },
    mien:     { n: 'miến dong', s: 'noodle', c: '#cfc4b4', c2: '#b8ac98' },
    banhcanh: { n: 'bánh canh bột lọc', s: 'noodle', c: '#f1ece2', c2: '#d9d2c2', thick: 1 },
    banhmi:   { n: 'bánh mì', s: 'bread', c: '#d9943a', c2: '#f4dca0' },
    banhtrang:{ n: 'bánh tráng', s: 'sheet', c: '#f4efe4', c2: '#e6dcc8' },
    vonem:    { n: 'bánh đa nem', s: 'sheet', c: '#f1e6d0', c2: '#dccaa8' },
    // --- Món trung gian (do người chơi làm ra) ---
    goicuon:  { n: 'cuốn gỏi', s: 'roll', c: '#f4efe4', c2: '#f08a6a' },
    chagio:   { n: 'cuốn chả giò', s: 'roll', c: '#f1e2c4', c2: '#d9a86a' },
    banhcuon: { n: 'bánh cuốn', s: 'roll', c: '#f7f4ee', c2: '#8a6a5a' },
    nuocmamchua: { n: 'nước mắm chua ngọt', k: 'liquid', c: '#e0a050', s: 'paste' },
    // --- Chất lỏng (rót/nêm) ---
    nuoc:     { n: 'nước', k: 'liquid', c: '#d2e5ea', jar: 'jug' },
    dau:      { n: 'dầu ăn', k: 'liquid', c: '#f2cd4a', jar: 'bottle' },
    nuocmam:  { n: 'nước mắm', k: 'liquid', c: '#b8702a', jar: 'bottle' },
    nuoctuong:{ n: 'nước tương', k: 'liquid', c: '#3a2416', jar: 'bottle' },
    dauhao:   { n: 'dầu hào', k: 'liquid', c: '#4a2e1e', jar: 'bottle' },
    giam:     { n: 'giấm', k: 'liquid', c: '#f4efd0', jar: 'bottle' },
    nuocdua:  { n: 'nước dừa tươi', k: 'liquid', c: '#eef2e4', jar: 'jug' },
    cotdua:   { n: 'nước cốt dừa', k: 'liquid', c: '#fbf8ef', jar: 'jug' },
    nuocmau:  { n: 'nước màu', k: 'liquid', c: '#5a2a10', jar: 'bottle' },
    suadac:   { n: 'sữa đặc', k: 'liquid', c: '#f6ecd0', jar: 'jar' },
    suatuoi:  { n: 'sữa tươi', k: 'liquid', c: '#fbfbf6', jar: 'jug' },
    tuongcachua: { n: 'tương cà', k: 'liquid', c: '#c8301e', jar: 'bottle' },
    tuongot:  { n: 'tương ớt', k: 'liquid', c: '#d8401e', jar: 'bottle' },
    mamtom:   { n: 'mắm tôm', k: 'liquid', c: '#8a6a7a', jar: 'jar' },
    mamruoc:  { n: 'mắm ruốc', k: 'liquid', c: '#a87a7a', jar: 'jar' },
    daudieu:  { n: 'dầu điều', k: 'liquid', c: '#e0501e', jar: 'bottle' },
    matong:   { n: 'mật ong', k: 'liquid', c: '#e0a020', jar: 'jar' },
    nuocdung: { n: 'nước dùng', k: 'liquid', c: '#e8c88a', jar: 'jug' },
    botlong:  { n: 'bột pha loãng', k: 'liquid', c: '#f8f4ea', jar: 'jug' },
    nuoccot:  { n: 'nước cốt', k: 'liquid', c: '#e6b86a', jar: 'jug' },
    // --- Bột, gia vị khô ---
    muoi:     { n: 'muối', k: 'powder', c: '#ffffff', jar: 'jar' },
    duong:    { n: 'đường', k: 'powder', c: '#fbf8ef', jar: 'jar' },
    tieu:     { n: 'tiêu xay', k: 'powder', c: '#3a3430', jar: 'jar' },
    hatnem:   { n: 'hạt nêm', k: 'powder', c: '#e9c88a', jar: 'jar' },
    botngot:  { n: 'bột ngọt', k: 'powder', c: '#ffffff', jar: 'jar' },
    nguvi:    { n: 'ngũ vị hương', k: 'powder', c: '#7a4a2a', jar: 'jar' },
    otbot:    { n: 'ớt bột', k: 'powder', c: '#d8401e', jar: 'jar' },
    botnang:  { n: 'bột năng', k: 'powder', c: '#fbfbf8', jar: 'jar' },
    botgao:   { n: 'bột gạo', k: 'powder', c: '#f7f5ee', jar: 'jar' },
    botbanhxeo:{ n: 'bột bánh xèo', k: 'powder', c: '#f4d860', jar: 'jar' },
    bottoi:   { n: 'tỏi phi', k: 'powder', c: '#d9a040', jar: 'jar' },
    giavipho: { n: 'quế, hồi, thảo quả', s: 'grain', c: '#7a3a1e', c2: '#a8582a' },
    giavilau: { n: 'gói gia vị lẩu Thái', k: 'liquid', c: '#e0602a', jar: 'jar' },
    muoiot:   { n: 'muối ớt', k: 'powder', c: '#e8a090', jar: 'jar' },
    bo:       { n: 'bơ', s: 'tofu', c: '#f6dc7a', c2: '#fbeaa0' },
    vani:     { n: 'vani', k: 'liquid', c: '#4a2a1a', jar: 'bottle' },
    caramen:  { n: 'đường thắng', k: 'liquid', c: '#8a4a12', jar: 'jar' }
  };
  // Gán mặc định
  Object.keys(I).forEach(function (id) {
    var o = I[id]; o.id = id;
    if (!o.k) o.k = 'solid';
    if (!o.c2) o.c2 = o.c;
    if (!o.jar) o.jar = 'jar';
  });
  G.ING = I;

  // Các lọ gia vị có thể đặt "gây nhiễu" khi ướp
  G.DECOY_POOL = ['muoi', 'duong', 'tieu', 'hatnem', 'nuocmam', 'nuoctuong', 'dauhao', 'nguvi', 'otbot', 'giam', 'tuongot', 'matong'];

  G.N = function (id) { return (I[id] && I[id].n) || id; };
})();
