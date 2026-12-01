/* =====================================================================
   DỮ LIỆU GAME: cây trồng, vật nuôi, máy chế biến, tự động hoá,
   dân làng và chuỗi nhiệm vụ.
   Muốn thêm cây / món mới: thêm 1 dòng vào bảng tương ứng.
   ===================================================================== */
window.NT = window.NT || {};

// Mùa: 0 Xuân, 1 Hạ, 2 Thu, 3 Đông
NT.SEASONS = [
  { name: 'Xuân', icon: '🌸', grass: '#7ccf62', grass2: '#6bbd54' },
  { name: 'Hạ',   icon: '☀️', grass: '#8ccc4c', grass2: '#7aba3e' },
  { name: 'Thu',  icon: '🍂', grass: '#b9c25a', grass2: '#a5ae4b' },
  { name: 'Đông', icon: '❄️', grass: '#a7c7a0', grass2: '#95b78f' }
];
var ALL = [0, 1, 2, 3];

NT.WEATHER = {
  nang: { name: 'Nắng', icon: '☀️' },
  mua:  { name: 'Mưa (tự tưới)', icon: '🌧️' },
  han:  { name: 'Hạn hán (đất mau khô)', icon: '🔥' },
  bao:  { name: 'Bão', icon: '⛈️' }
};

/* ---------- CÂY TRỒNG ----------
   time: giây lớn (khi đất ướt), seed: giá hạt, price: giá bán 1 nông sản,
   xp: điểm mỗi lần thu, seasons: mùa hợp, shape: kiểu vẽ,
   tree: cây ăn trái (lớn lần đầu = time, các lần sau = regrow, không cần tưới),
   item: tên nông sản nếu khác tên cây */
NT.CROPS = [
  { id: 'lua',   name: 'Lúa',        icon: '🌾', lv: 1,  time: 30,  seed: 1,   price: 3,  xp: 1,  seasons: ALL,       shape: 'grain', color: '#e8c547' },
  { id: 'ngo',   name: 'Ngô',        icon: '🌽', lv: 1,  time: 60,  seed: 2,   price: 5,  xp: 2,  seasons: [0, 1, 2], shape: 'tall',  color: '#f5c518' },
  { id: 'carot', name: 'Cà rốt',     icon: '🥕', lv: 2,  time: 90,  seed: 3,   price: 7,  xp: 2,  seasons: [0, 2, 3], shape: 'root',  color: '#f07f1f' },
  { id: 'luami', name: 'Lúa mì',     icon: '🌾', lv: 3,  time: 110, seed: 3,   price: 8,  xp: 3,  seasons: [2, 3, 0], shape: 'grain', color: '#d9a441' },
  { id: 'co',    name: 'Cỏ voi',     icon: '🌿', lv: 4,  time: 45,  seed: 1,   price: 3,  xp: 1,  seasons: ALL,       shape: 'grass', color: '#3f9b3a' },
  { id: 'cai',   name: 'Rau cải',    icon: '🥬', lv: 4,  time: 100, seed: 4,   price: 10, xp: 3,  seasons: [3, 0],    shape: 'leafy', color: '#5cc24a' },
  { id: 'cachua',name: 'Cà chua',    icon: '🍅', lv: 5,  time: 150, seed: 5,   price: 13, xp: 4,  seasons: [0, 1],    shape: 'bush',  color: '#e63b2e' },
  { id: 'mia',   name: 'Mía',        icon: '🎋', lv: 6,  time: 190, seed: 6,   price: 15, xp: 5,  seasons: [1, 2],    shape: 'cane',  color: '#7b4b8f' },
  { id: 'bido',  name: 'Bí đỏ',      icon: '🎃', lv: 8,  time: 240, seed: 8,   price: 20, xp: 6,  seasons: [2, 3],    shape: 'vine',  color: '#f08a24' },
  { id: 'dau',   name: 'Dâu tây',    icon: '🍓', lv: 10, time: 220, seed: 9,   price: 22, xp: 6,  seasons: [0, 3],    shape: 'bush',  color: '#e8304a' },
  { id: 'huongduong', name: 'Hướng dương', icon: '🌻', lv: 11, time: 170, seed: 6, price: 14, xp: 5, seasons: [1, 2], shape: 'flower', color: '#ffcc1a' },
  { id: 'khoai', name: 'Khoai lang', icon: '🍠', lv: 13, time: 260, seed: 9,   price: 24, xp: 7,  seasons: [2, 3],    shape: 'root',  color: '#a2466b' },
  { id: 'cam',   name: 'Cây cam',    icon: '🍊', lv: 14, time: 420, seed: 70,  price: 18, xp: 6,  seasons: [2, 3],    shape: 'tree',  color: '#ff9a1f', tree: true, regrow: 260, yield: 3, item: 'Cam' },
  { id: 'bong',  name: 'Bông',       icon: '☁️', lv: 16, time: 300, seed: 10,  price: 26, xp: 8,  seasons: [1, 2],    shape: 'cotton',color: '#ffffff' },
  { id: 'duahau',name: 'Dưa hấu',    icon: '🍉', lv: 17, time: 360, seed: 14,  price: 36, xp: 10, seasons: [1],       shape: 'vine',  color: '#2f8f3a' },
  { id: 'ot',    name: 'Ớt',         icon: '🌶️', lv: 19, time: 280, seed: 11,  price: 30, xp: 8,  seasons: [0, 1, 2], shape: 'bush',  color: '#d61f1f' },
  { id: 'xoai',  name: 'Cây xoài',   icon: '🥭', lv: 20, time: 540, seed: 110, price: 28, xp: 9,  seasons: [1],       shape: 'tree',  color: '#ffc531', tree: true, regrow: 320, yield: 3, item: 'Xoài' },
  { id: 'vai',   name: 'Cây vải',    icon: '🔴', lv: 24, time: 660, seed: 150, price: 38, xp: 12, seasons: [1],       shape: 'tree',  color: '#c9284a', tree: true, regrow: 380, yield: 3, item: 'Vải' }
];

/* ---------- VẬT NUÔI ----------
   penCost: giá xây chuồng, cost: giá con đầu, feed: thức ăn (1 phần/lần),
   product: sản phẩm, time: giây cho 1 sản phẩm sau khi ăn */
NT.ANIMALS = [
  { id: 'ga',  name: 'Gà',  icon: '🐔', lv: 2,  penCost: 50,  cost: 20,  feed: 'camga',        product: 'trung',    time: 60,  pen: 'Chuồng gà' },
  { id: 'bo',  name: 'Bò',  icon: '🐄', lv: 5,  penCost: 200, cost: 80,  feed: 'thucan',     product: 'suabo',    time: 120, pen: 'Chuồng bò' },
  { id: 'vit', name: 'Vịt', icon: '🦆', lv: 7,  penCost: 260, cost: 60,  feed: 'camga',        product: 'trungvit', time: 90,  pen: 'Ao vịt' },
  { id: 'de',  name: 'Dê',  icon: '🐐', lv: 10, penCost: 450, cost: 150, feed: 'thucan',     product: 'suade',    time: 150, pen: 'Chuồng dê' },
  { id: 'ong', name: 'Ong', icon: '🐝', lv: 11, penCost: 520, cost: 200, feed: 'huongduong', product: 'matong',   time: 180, pen: 'Vườn ong' },
  { id: 'cuu', name: 'Cừu', icon: '🐑', lv: 14, penCost: 800, cost: 250, feed: 'thucan',     product: 'longcuu',  time: 200, pen: 'Chuồng cừu' }
];

/* ---------- SẢN PHẨM (không phải cây) ---------- */
NT.PRODUCTS = [
  // thức ăn chăn nuôi
  { id: 'camga',    name: 'Cám gà',          icon: '🟫', price: 4,   xp: 1 },
  { id: 'thucan',   name: 'Thức ăn gia súc', icon: '🟩', price: 5,   xp: 1 },
  // sản phẩm vật nuôi
  { id: 'trung',    name: 'Trứng gà',   icon: '🥚', price: 8,   xp: 2 },
  { id: 'suabo',    name: 'Sữa bò',     icon: '🥛', price: 16,  xp: 4 },
  { id: 'trungvit', name: 'Trứng vịt',  icon: '🥚', price: 12,  xp: 3 },
  { id: 'suade',    name: 'Sữa dê',     icon: '🍶', price: 20,  xp: 5 },
  { id: 'matong',   name: 'Mật ong',    icon: '🍯', price: 25,  xp: 6 },
  { id: 'longcuu',  name: 'Lông cừu',   icon: '🧶', price: 24,  xp: 6 },
  // chế biến
  { id: 'banhmi',   name: 'Bánh mì',    icon: '🥖', price: 34,  xp: 6 },
  { id: 'banhngo',  name: 'Bánh ngô',   icon: '🫓', price: 42,  xp: 7 },
  { id: 'banhbi',   name: 'Bánh bí đỏ', icon: '🥧', price: 80,  xp: 12 },
  { id: 'bo',       name: 'Bơ',         icon: '🧈', price: 45,  xp: 7 },
  { id: 'phomai',   name: 'Phô mai',    icon: '🧀', price: 66,  xp: 10 },
  { id: 'suachua',  name: 'Sữa chua dê',icon: '🥣', price: 56,  xp: 9 },
  { id: 'duong',    name: 'Đường',      icon: '🍚', price: 58,  xp: 8 },
  { id: 'keomat',   name: 'Kẹo mật ong',icon: '🍬', price: 115, xp: 16 },
  { id: 'mutdau',   name: 'Mứt dâu',    icon: '🍓', price: 170, xp: 22 },
  { id: 'mutcam',   name: 'Mứt cam',    icon: '🍊', price: 160, xp: 21 },
  { id: 'tuongot',  name: 'Tương ớt',   icon: '🌶️', price: 165, xp: 22 },
  { id: 'nuoccam',  name: 'Nước cam',   icon: '🧃', price: 75,  xp: 11 },
  { id: 'nuocduahau', name: 'Nước dưa hấu', icon: '🍹', price: 105, xp: 14 },
  { id: 'sinhtoxoai', name: 'Sinh tố xoài', icon: '🥤', price: 110, xp: 15 },
  { id: 'len',      name: 'Len',        icon: '🧶', price: 66,  xp: 9 },
  { id: 'khanlen',  name: 'Khăn len',   icon: '🧣', price: 175, xp: 22 },
  { id: 'aobong',   name: 'Áo bông',    icon: '👕', price: 205, xp: 26 },
  { id: 'banhkem',  name: 'Bánh kem',   icon: '🎂', price: 215, xp: 27 },
  { id: 'banhbao',  name: 'Bánh bao',   icon: '🥟', price: 95,  xp: 13 },
  { id: 'chevai',   name: 'Chè vải',    icon: '🍧', price: 235, xp: 29 }
];

/* ---------- MÁY CHẾ BIẾN ----------
   recipes: out = sản phẩm, n = số lượng ra, in = nguyên liệu, time = giây */
NT.MACHINES = [
  { id: 'mayxay', name: 'Máy xay thức ăn', icon: '⚙️', lv: 2, cost: 60, color: '#9b6a3c', recipes: [
    { out: 'camga',  n: 3, lv: 2, time: 25, in: { lua: 2, ngo: 1 } },
    { out: 'thucan', n: 3, lv: 5, time: 35, in: { co: 2, ngo: 1 } }
  ]},
  { id: 'lobanh', name: 'Lò bánh', icon: '🔥', lv: 4, cost: 150, color: '#c0563a', recipes: [
    { out: 'banhmi',  n: 1, lv: 4, time: 60,  in: { luami: 3 } },
    { out: 'banhngo', n: 1, lv: 5, time: 90,  in: { ngo: 2, trung: 2 } },
    { out: 'banhbi',  n: 1, lv: 9, time: 150, in: { bido: 1, trung: 1, luami: 2 } }
  ]},
  { id: 'xuongsua', name: 'Xưởng bơ sữa', icon: '🧈', lv: 6, cost: 300, color: '#5a8fc9', recipes: [
    { out: 'bo',      n: 1, lv: 6,  time: 90,  in: { suabo: 2 } },
    { out: 'phomai',  n: 1, lv: 7,  time: 120, in: { suabo: 3 } },
    { out: 'suachua', n: 1, lv: 11, time: 100, in: { suade: 2 } }
  ]},
  { id: 'xuongduong', name: 'Xưởng đường', icon: '🍚', lv: 8, cost: 420, color: '#d9d2c3', recipes: [
    { out: 'duong',  n: 1, lv: 8,  time: 80,  in: { mia: 3 } },
    { out: 'keomat', n: 1, lv: 12, time: 120, in: { matong: 1, duong: 1 } }
  ]},
  { id: 'noimut', name: 'Nồi mứt', icon: '🍯', lv: 12, cost: 650, color: '#b83a5c', recipes: [
    { out: 'mutdau',  n: 1, lv: 12, time: 150, in: { dau: 3, duong: 1 } },
    { out: 'mutcam',  n: 1, lv: 15, time: 150, in: { cam: 3, duong: 1 } },
    { out: 'tuongot', n: 1, lv: 19, time: 160, in: { ot: 3, cachua: 2 } }
  ]},
  { id: 'mayep', name: 'Máy ép nước', icon: '🧃', lv: 15, cost: 950, color: '#f0a030', recipes: [
    { out: 'nuoccam',    n: 1, lv: 15, time: 100, in: { cam: 3 } },
    { out: 'nuocduahau', n: 1, lv: 17, time: 110, in: { duahau: 2 } },
    { out: 'sinhtoxoai', n: 1, lv: 21, time: 120, in: { xoai: 2, suabo: 1 } }
  ]},
  { id: 'khungdet', name: 'Khung dệt', icon: '🧵', lv: 16, cost: 1250, color: '#7a5cc4', recipes: [
    { out: 'len',     n: 1, lv: 16, time: 120, in: { longcuu: 2 } },
    { out: 'khanlen', n: 1, lv: 17, time: 180, in: { len: 2 } },
    { out: 'aobong',  n: 1, lv: 18, time: 240, in: { bong: 3, len: 1 } }
  ]},
  { id: 'bepbanh', name: 'Bếp bánh ngọt', icon: '🎂', lv: 22, cost: 2200, color: '#e76fa8', recipes: [
    { out: 'banhkem', n: 1, lv: 22, time: 240, in: { luami: 2, trung: 2, bo: 1, duong: 1 } },
    { out: 'banhbao', n: 1, lv: 23, time: 200, in: { luami: 3, trungvit: 2, carot: 2 } },
    { out: 'chevai',  n: 1, lv: 25, time: 180, in: { vai: 3, duong: 1 } }
  ]}
];

/* ---------- TỰ ĐỘNG HOÁ (mở dần theo cấp) ----------
   wage: tiền công mỗi ngày trong game khi đang bật */
NT.AUTOS = [
  { id: 'buncho',  name: 'Bù nhìn',          icon: '🧑‍🌾', lv: 5,  cost: 150,  wage: 0,  desc: 'Đuổi quạ, không cho quạ ăn cây chín.' },
  { id: 'voituoi', name: 'Vòi tưới tự động', icon: '🚿', lv: 7,  cost: 450,  wage: 0,  desc: 'Tự tưới các ô đất khô mỗi 12 giây.' },
  { id: 'cho',     name: 'Chó giữ nhà',      icon: '🐕', lv: 9,  cost: 520,  wage: 0,  desc: 'Đuổi cáo ban đêm, bảo vệ gà vịt.' },
  { id: 'lamthue', name: 'Người làm thuê',   icon: '👨‍🌾', lv: 12, cost: 1000, wage: 45, desc: 'Tự thu hoạch, gieo lại cùng loại hạt, nhặt sản phẩm và cho vật nuôi ăn.' },
  { id: 'phunthuoc', name: 'Máy phun thuốc', icon: '🧪', lv: 13, cost: 900,  wage: 0,  desc: 'Tự diệt sâu (vẫn tốn tiền thuốc).' },
  { id: 'daubep',  name: 'Đầu bếp',          icon: '👩‍🍳', lv: 18, cost: 1800, wage: 70, desc: 'Tự lấy hàng ở máy và nấu lại món vừa làm nếu đủ nguyên liệu.' }
];

/* ---------- DÂN LÀNG ---------- */
NT.VILLAGERS = {
  ongsau: { name: 'Ông Sáu', icon: '👴', role: 'Trưởng làng' },
  batu:   { name: 'Bà Tư',   icon: '👵', role: 'Bán tạp hoá' },
  bena:   { name: 'Bé Na',   icon: '👧', role: 'Cháu gái nhà bên' },
  chuba:  { name: 'Chú Ba',  icon: '👨‍🔧', role: 'Thợ rèn' },
  colan:  { name: 'Cô Lan',  icon: '👩‍🏫', role: 'Cô giáo làng' },
  anhteo: { name: 'Anh Tèo', icon: '🧔', role: 'Lái buôn' }
};

/* ---------- CHUỖI NHIỆM VỤ ----------
   t: got (thu được, tính từ lúc nhận), deliver (giao, bị trừ khỏi kho),
      plots, build (máy hoặc chuồng), animals, orders, level, auto */
NT.QUESTS = [
  { who: 'ongsau', lv: 1,  t: 'got', item: 'lua', n: 6, c: 30, xp: 10, text: 'Chào cháu về làng! Ruộng nhà ông để lại đó. Gieo lúa, tưới nước rồi gặt cho ông 6 bó lúa nhé.' },
  { who: 'batu',   lv: 1,  t: 'got', item: 'ngo', n: 4, c: 30, xp: 10, text: 'Bà cần ngô để nấu chè. Cháu trồng giúp bà ít ngô được không?' },
  { who: 'ongsau', lv: 1,  t: 'plots', n: 8, c: 40, xp: 15, text: 'Ruộng nhỏ quá. Mua thêm đất cho đủ 8 ô đi cháu (nút 🏗️ Xây dựng).' },
  { who: 'bena',   lv: 2,  t: 'build', id: 'ga', c: 40, xp: 15, text: 'Anh chị ơi, nuôi gà đi! Em thích gà con lắm.' },
  { who: 'chuba',  lv: 2,  t: 'build', id: 'mayxay', c: 50, xp: 15, text: 'Gà phải ăn cám. Chú rèn cho cháu cái Máy xay thức ăn, cháu dựng lên nhé.' },
  { who: 'bena',   lv: 2,  t: 'got', item: 'camga', n: 6, c: 40, xp: 20, text: 'Xay 6 phần cám từ lúa và ngô cho đàn gà nha!' },
  { who: 'bena',   lv: 2,  t: 'got', item: 'trung', n: 5, c: 50, xp: 20, text: 'Gà ăn no sẽ đẻ trứng. Nhặt 5 quả trứng cho em xem!' },
  { who: 'batu',   lv: 2,  t: 'deliver', item: 'carot', n: 3, c: 60, xp: 25, text: 'Tiệm bà hết cà rốt rồi. Cháu mang cho bà 3 củ nhé.' },
  { who: 'anhteo', lv: 2,  t: 'orders', n: 3, c: 80, xp: 30, text: 'Dân làng hay đặt hàng ở Bảng đơn hàng. Giao đơn được nhiều tiền hơn bán chợ đấy. Làm thử 3 đơn xem!' },
  { who: 'chuba',  lv: 4,  t: 'build', id: 'lobanh', c: 60, xp: 25, text: 'Có lúa mì rồi thì phải có Lò bánh. Dựng lò đi cháu.' },
  { who: 'colan',  lv: 4,  t: 'got', item: 'banhmi', n: 3, c: 90, xp: 35, text: 'Cô muốn có bánh mì cho học trò ăn sáng. Cháu nướng 3 ổ nhé.' },
  { who: 'ongsau', lv: 4,  t: 'level', n: 5, c: 100, xp: 0, text: 'Từ giờ sâu bệnh, quạ, hạn hán sẽ bắt đầu xuất hiện. Cố lên cấp 5 nhé cháu!' },
  { who: 'anhteo', lv: 5,  t: 'animals', id: 'bo', n: 2, c: 100, xp: 35, text: 'Sữa bò bán được giá lắm. Nuôi 2 con bò đi, cho ăn Thức ăn gia súc làm từ cỏ voi và ngô.' },
  { who: 'batu',   lv: 5,  t: 'auto', id: 'buncho', c: 60, xp: 30, text: 'Quạ hay ăn trộm lúa chín lắm. Dựng con bù nhìn là yên tâm.' },
  { who: 'bena',   lv: 5,  t: 'deliver', item: 'suabo', n: 4, c: 120, xp: 40, text: 'Mẹ em cần 4 chai sữa bò. Anh chị giúp em với!' },
  { who: 'chuba',  lv: 6,  t: 'build', id: 'xuongsua', c: 100, xp: 40, text: 'Sữa nhiều thì làm bơ, làm phô mai. Dựng Xưởng bơ sữa đi.' },
  { who: 'colan',  lv: 6,  t: 'got', item: 'bo', n: 3, c: 140, xp: 50, text: 'Lớp cô làm bánh cần 3 hũ bơ.' },
  { who: 'ongsau', lv: 6,  t: 'plots', n: 16, c: 120, xp: 50, text: 'Nông trại đang lớn dần. Mở rộng lên 16 ô đất nhé.' },
  { who: 'anhteo', lv: 6,  t: 'orders', n: 12, c: 180, xp: 60, text: 'Mối làm ăn của anh cần người giao hàng đều. Hoàn thành thêm 12 đơn!' },
  { who: 'chuba',  lv: 7,  t: 'auto', id: 'voituoi', c: 100, xp: 50, text: 'Tưới tay mỏi lắm. Chú làm cho cháu hệ thống Vòi tưới tự động.' },
  { who: 'batu',   lv: 8,  t: 'got', item: 'duong', n: 5, c: 200, xp: 70, text: 'Dựng Xưởng đường, ép mía làm 5 bao đường cho bà.' },
  { who: 'ongsau', lv: 8,  t: 'level', n: 10, c: 250, xp: 0, text: 'Cấp 10 là có dâu tây, có dê. Cố lên!' },
  { who: 'bena',   lv: 10, t: 'animals', id: 'de', n: 3, c: 200, xp: 80, text: 'Dê con dễ thương ghê. Nuôi 3 con dê nha!' },
  { who: 'colan',  lv: 10, t: 'got', item: 'dau', n: 10, c: 220, xp: 80, text: 'Hội chợ trường cần 10 quả dâu tây. Dâu hợp mùa Xuân và Đông đấy.' },
  { who: 'chuba',  lv: 10, t: 'auto', id: 'cho', c: 150, xp: 60, text: 'Đêm nào cũng có cáo rình gà. Nuôi một con chó giữ nhà đi!' },
  { who: 'anhteo', lv: 11, t: 'got', item: 'matong', n: 6, c: 260, xp: 90, text: 'Mật ong rừng hết rồi, giờ khách chỉ tin mật ong nhà nuôi. Lấy 6 hũ mật ong (ong ăn hoa hướng dương).' },
  { who: 'batu',   lv: 12, t: 'got', item: 'mutdau', n: 4, c: 350, xp: 110, text: 'Tết sắp tới, nấu 4 hũ mứt dâu cho bà bày bán.' },
  { who: 'ongsau', lv: 12, t: 'auto', id: 'lamthue', c: 200, xp: 80, text: 'Nhiều việc quá thì thuê người làm. Họ lấy tiền công mỗi ngày, cháu tính toán cho kỹ.' },
  { who: 'colan',  lv: 12, t: 'deliver', item: 'keomat', n: 6, c: 500, xp: 140, text: 'Thưởng cho học trò giỏi: 6 gói kẹo mật ong.' },
  { who: 'bena',   lv: 14, t: 'animals', id: 'cuu', n: 3, c: 300, xp: 120, text: 'Mùa đông lạnh, nuôi 3 con cừu lấy lông làm len nha!' },
  { who: 'anhteo', lv: 15, t: 'got', item: 'nuoccam', n: 6, c: 450, xp: 150, text: 'Quán cà phê trên phố muốn nhập 6 chai nước cam ép.' },
  { who: 'chuba',  lv: 16, t: 'got', item: 'len', n: 5, c: 450, xp: 160, text: 'Dựng Khung dệt rồi kéo 5 cuộn len nhé.' },
  { who: 'ongsau', lv: 16, t: 'level', n: 18, c: 600, xp: 0, text: 'Cả làng trông vào cháu đấy. Lên cấp 18 nào!' },
  { who: 'batu',   lv: 18, t: 'deliver', item: 'aobong', n: 4, c: 900, xp: 260, text: 'Mấy cụ trong làng cần 4 cái áo bông cho mùa đông.' },
  { who: 'anhteo', lv: 18, t: 'orders', n: 40, c: 900, xp: 280, text: 'Làm ăn lớn rồi! Hoàn thành thêm 40 đơn hàng.' },
  { who: 'colan',  lv: 18, t: 'auto', id: 'daubep', c: 400, xp: 150, text: 'Thuê một đầu bếp đứng máy, cháu đỡ phải chạy qua chạy lại.' },
  { who: 'bena',   lv: 20, t: 'got', item: 'xoai', n: 12, c: 800, xp: 260, text: 'Em mê xoài lắm! Hái cho em 12 quả xoài (trồng vào mùa Hạ nha).' },
  { who: 'chuba',  lv: 22, t: 'got', item: 'banhkem', n: 5, c: 1200, xp: 360, text: 'Đám cưới con chú cần 5 cái bánh kem. Trông cậy cả vào cháu!' },
  { who: 'ongsau', lv: 22, t: 'plots', n: 48, c: 1500, xp: 400, text: 'Mua hết đất quanh làng, mở rộng lên đủ 48 ô.' },
  { who: 'anhteo', lv: 25, t: 'deliver', item: 'chevai', n: 6, c: 1800, xp: 500, text: 'Đơn hàng lớn nhất năm: 6 ly chè vải cho lễ hội.' },
  { who: 'ongsau', lv: 25, t: 'level', n: 30, c: 3000, xp: 0, text: 'Cấp 30 — Nông trại huyền thoại của làng! Ông tự hào về cháu.' }
];

/* ---------- BẢNG TRA NHANH (tự tạo, không cần sửa) ---------- */
NT.ITEMS = {};
NT.CROPS.forEach(function (c) { NT.ITEMS[c.id] = { id: c.id, name: c.item || c.name, icon: c.icon, price: c.price, xp: c.xp, kind: 'crop', lv: c.lv }; });
NT.PRODUCTS.forEach(function (p) { NT.ITEMS[p.id] = Object.assign({ kind: 'product', lv: 99 }, p); });
NT.CROP = {}; NT.CROPS.forEach(function (c) { NT.CROP[c.id] = c; });
NT.ANIMAL = {}; NT.ANIMALS.forEach(function (a) { NT.ANIMAL[a.id] = a; NT.ITEMS[a.product].lv = a.lv; NT.ITEMS[a.product].kind = 'animal'; });
NT.MACHINE = {}; NT.MACHINES.forEach(function (m) {
  NT.MACHINE[m.id] = m;
  m.recipes.forEach(function (r) { r.id = r.out; NT.ITEMS[r.out].lv = Math.min(NT.ITEMS[r.out].lv, r.lv); NT.ITEMS[r.out].machine = m.id; });
});
NT.AUTO = {}; NT.AUTOS.forEach(function (a) { NT.AUTO[a.id] = a; });
NT.ITEMS.camga.kind = 'feed'; NT.ITEMS.thucan.kind = 'feed';
