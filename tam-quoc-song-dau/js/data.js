/* =====================================================================
   DỮ LIỆU GAME: nguyên tố, tướng, chiêu thức, tướng địch, lính, trận, bảo vật
   - dmg của chiêu: hệ số × công của tướng (ở chiến trường).
     Khi đối kháng, sát thương chiêu nhân thêm TQ.CB.DUEL_SKILL_MULT.
   - cd: hồi chiêu (giây).
   - tpl: kiểu chiêu (xem js/skills.js): wave, dash, spin, quake, rain, upper,
          fan, buff, roar, tornado, pillar, beam
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

/* Màu hiệu ứng theo nguyên tố: [màu chính, màu sáng, màu tối] */
TQ.EL = {
  fire:    ['#ff7a1a', '#fff1a0', '#a3260a'],
  thunder: ['#ffe14a', '#ffffff', '#8a6a00'],
  wind:    ['#5fe3b0', '#e8fff6', '#13775a'],
  ice:     ['#8fe3ff', '#ffffff', '#2a6fa0'],
  light:   ['#ffe9a0', '#ffffff', '#b08a20'],
  dark:    ['#b06cff', '#f0dcff', '#4a1a8a'],
  earth:   ['#d9a060', '#fff0d0', '#6a4420'],
  water:   ['#4ab0ff', '#e0f4ff', '#14508a'],
  blood:   ['#ff4a4a', '#ffd0d0', '#7a0a0a'],
  purple:  ['#c9a0ff', '#ffffff', '#5a2aa0'],
};

/* Phe phái: màu thân lính */
TQ.FACTION = {
  thuc:  { name: 'Thục',     body: '#3f8f4f', dark: '#1f5a2a', flag: '#2f9a4a' },
  khan:  { name: 'Khăn Vàng',body: '#c9a12a', dark: '#7a5a0a', flag: '#e8c02a' },
  dong:  { name: 'Đổng Trác',body: '#6a4a8a', dark: '#36204f', flag: '#7a3aa0' },
  vien:  { name: 'Viên Thiệu',body: '#b0742a', dark: '#5a3a10', flag: '#d08a2a' },
  nguy:  { name: 'Tào Ngụy', body: '#3a62b0', dark: '#1a2f6a', flag: '#2a5ad0' },
  ngo:   { name: 'Đông Ngô', body: '#c0392b', dark: '#6a1a12', flag: '#d8442a' },
};

/* ---------------------------------------------------------------------
   8 TƯỚNG CỦA NGƯỜI CHƠI (nhà Thục)
   look: body (áo), skin (mặt), helm (kiểu mũ), beard, wpn (vũ khí), cape
   --------------------------------------------------------------------- */
TQ.HEROES = [
  { id: 'luubi', name: 'Lưu Bị', title: 'Hoàng Thúc Nhân Đức', el: 'light',
    hp: 520, atk: 40, def: 22, spd: 1.0, unlock: 0,
    desc: 'Song kiếm cân bằng, có chiêu hồi máu. Dễ chơi nhất.',
    look: { body: '#3f8f4f', skin: '#f2c9a0', helm: 'crown', beard: 'short', wpn: 'kiem2', cape: '#e8c860' },
    skills: [
      { id: 'lb1', name: 'Song Kiếm Phong', tpl: 'wave', el: 'light', dmg: 2.2, cd: 5, n: 2, size: 46, speed: 560, desc: 'Phóng hai luồng kiếm khí chéo nhau.' },
      { id: 'lb2', name: 'Nhân Đức', tpl: 'buff', el: 'light', kind: 'heal', val: 0.22, cd: 18, desc: 'Hồi 22% máu.' },
      { id: 'lb3', name: 'Kiếm Vũ Liên Hoàn', tpl: 'spin', el: 'light', dmg: 0.7, cd: 8, r: 120, hits: 5, dur: 0.9, desc: 'Xoay song kiếm chém 5 lần quanh mình.' },
      { id: 'lb4', name: 'Phi Kiếm', tpl: 'fan', el: 'light', dmg: 1.4, cd: 7, n: 5, spread: 0.9, speed: 620, desc: 'Ném 5 thanh kiếm sáng hình quạt.' },
      { id: 'lb5', name: 'Song Long Đột', tpl: 'dash', el: 'wind', dmg: 3.0, cd: 9, dist: 300, desc: 'Lướt xuyên hàng địch cùng hai bóng rồng.' },
      { id: 'lb6', name: 'Thiên Kiếm Trận', tpl: 'rain', el: 'light', dmg: 2.0, cd: 14, n: 10, area: 170, desc: 'Gọi mưa kiếm trời giáng xuống phía trước.' },
    ],
    ult: { name: 'Đào Viên Kết Nghĩa', el: 'light', desc: 'Gọi hồn Quan Vũ, Trương Phi cùng đánh.', steps: [
      { tpl: 'spin', dmg: 1.2, r: 170, hits: 4, dur: 0.8, el: 'light', t: 0 },
      { tpl: 'wave', dmg: 4, n: 3, size: 80, speed: 700, el: 'wind', t: 0.6 },
      { tpl: 'quake', dmg: 4, r: 240, el: 'thunder', t: 1.1 },
      { tpl: 'rain', dmg: 2.5, n: 14, area: 220, el: 'light', t: 1.4 } ] } },

  { id: 'quanvu', name: 'Quan Vũ', title: 'Mỹ Nhiệm Công', el: 'wind',
    hp: 560, atk: 46, def: 22, spd: 0.95, unlock: 0,
    desc: 'Thanh Long Đao tầm xa, chém mạnh, chậm hơn một chút.',
    look: { body: '#2f7a3a', skin: '#c0392b', helm: 'greenhat', beard: 'long', wpn: 'dao', cape: '#1f5a2a' },
    skills: [
      { id: 'qv1', name: 'Thanh Long Trảm', tpl: 'wave', el: 'wind', dmg: 2.8, cd: 5, n: 1, size: 70, speed: 520, desc: 'Chém ra vầng trăng khuyết màu ngọc bích.' },
      { id: 'qv2', name: 'Yển Nguyệt Toàn Phong', tpl: 'spin', el: 'wind', dmg: 0.85, cd: 8, r: 140, hits: 4, dur: 0.8, desc: 'Xoay đao như cơn lốc.' },
      { id: 'qv3', name: 'Phá Trận Đao', tpl: 'dash', el: 'wind', dmg: 3.2, cd: 8, dist: 280, desc: 'Phi ngựa chém xuyên trận.' },
      { id: 'qv4', name: 'Long Vĩ Kích', tpl: 'upper', el: 'wind', dmg: 3.0, cd: 7, r: 130, desc: 'Hất tung kẻ địch lên trời.' },
      { id: 'qv5', name: 'Thanh Long Hống', tpl: 'beam', el: 'wind', dmg: 0.9, cd: 12, len: 420, w: 50, dur: 0.9, desc: 'Rồng xanh phun luồng khí dài.' },
      { id: 'qv6', name: 'Vạn Quân Đao', tpl: 'pillar', el: 'wind', dmg: 2.4, cd: 13, n: 6, gap: 70, desc: 'Sáu cột đao khí trồi lên thành hàng.' },
    ],
    ult: { name: 'Thanh Long Phá Thiên', el: 'wind', desc: 'Rồng xanh khổng lồ quét sạch chiến trường.', steps: [
      { tpl: 'wave', dmg: 4.5, n: 1, size: 130, speed: 600, el: 'wind', t: 0 },
      { tpl: 'wave', dmg: 4.5, n: 1, size: 130, speed: 600, el: 'wind', t: 0.35 },
      { tpl: 'beam', dmg: 1.6, len: 560, w: 90, dur: 1.1, el: 'wind', t: 0.8 },
      { tpl: 'quake', dmg: 5, r: 260, el: 'wind', t: 1.8 } ] } },

  { id: 'truongphi', name: 'Trương Phi', title: 'Vạn Nhân Địch', el: 'thunder',
    hp: 620, atk: 44, def: 26, spd: 0.92, unlock: 0,
    desc: 'Máu trâu, Bát Xà Mâu và sấm sét, tiếng hét làm địch choáng.',
    look: { body: '#30343c', skin: '#8a5a3a', helm: 'wild', beard: 'wild', wpn: 'mau', cape: '#5a2a2a' },
    skills: [
      { id: 'tp1', name: 'Hống Trường Bản', tpl: 'roar', el: 'thunder', dmg: 0.8, cd: 9, r: 170, stun: 1.6, desc: 'Hét vang làm địch xung quanh choáng.' },
      { id: 'tp2', name: 'Xà Mâu Đột', tpl: 'dash', el: 'thunder', dmg: 2.8, cd: 7, dist: 250, desc: 'Lao mâu xuyên thẳng phía trước.' },
      { id: 'tp3', name: 'Lôi Chấn', tpl: 'quake', el: 'thunder', dmg: 3.4, cd: 8, r: 150, desc: 'Nện mâu xuống đất gây chấn động sấm.' },
      { id: 'tp4', name: 'Bát Xà Loạn Vũ', tpl: 'spin', el: 'thunder', dmg: 0.75, cd: 9, r: 130, hits: 6, dur: 1.0, desc: 'Múa mâu loạn xạ 6 nhát.' },
      { id: 'tp5', name: 'Lôi Đình Vạn Quân', tpl: 'rain', el: 'thunder', dmg: 2.2, cd: 14, n: 12, area: 190, desc: 'Gọi sét đánh liên hồi.' },
      { id: 'tp6', name: 'Cuồng Nộ', tpl: 'buff', el: 'blood', kind: 'rage', val: 0.45, dur: 10, cd: 22, desc: 'Tăng 45% sát thương trong 10 giây.' },
    ],
    ult: { name: 'Thiên Lôi Trường Bản', el: 'thunder', desc: 'Tiếng hét xé trời và trận mưa sấm.', steps: [
      { tpl: 'roar', dmg: 1.5, r: 260, stun: 2.5, el: 'thunder', t: 0 },
      { tpl: 'rain', dmg: 2.8, n: 18, area: 240, el: 'thunder', t: 0.4 },
      { tpl: 'quake', dmg: 5.5, r: 280, el: 'thunder', t: 1.6 } ] } },

  { id: 'trieuvan', name: 'Triệu Vân', title: 'Thường Sơn Long Đảm', el: 'ice',
    hp: 500, atk: 44, def: 20, spd: 1.12, unlock: 2,
    desc: 'Nhanh nhất, thương dài, đột kích liên tục.',
    look: { body: '#dfe6ee', skin: '#f2c9a0', helm: 'silver', beard: 'none', wpn: 'thuong', cape: '#3a7ad0' },
    skills: [
      { id: 'tv1', name: 'Long Đảm Thương', tpl: 'dash', el: 'ice', dmg: 2.6, cd: 5, dist: 300, desc: 'Phóng thương lướt cực nhanh.' },
      { id: 'tv2', name: 'Bách Điểu Triều Phụng', tpl: 'fan', el: 'ice', dmg: 1.2, cd: 7, n: 7, spread: 0.5, speed: 700, desc: 'Đâm 7 mũi thương khí liên tục.' },
      { id: 'tv3', name: 'Phong Long', tpl: 'tornado', el: 'wind', dmg: 0.55, cd: 10, dur: 2.2, speed: 160, desc: 'Phóng cơn lốc hút địch vào.' },
      { id: 'tv4', name: 'Thất Tinh Thương', tpl: 'upper', el: 'ice', dmg: 3.0, cd: 7, r: 120, desc: 'Hất địch lên kèm bảy vì sao.' },
      { id: 'tv5', name: 'Bạch Long Xuyên Vân', tpl: 'beam', el: 'ice', dmg: 1.0, cd: 12, len: 480, w: 44, dur: 0.8, desc: 'Rồng trắng xuyên qua mọi thứ.' },
      { id: 'tv6', name: 'Trường Bản Phá Vây', tpl: 'spin', el: 'ice', dmg: 0.8, cd: 9, r: 150, hits: 5, dur: 0.9, desc: 'Xoay thương phá vòng vây.' },
    ],
    ult: { name: 'Thất Tiến Thất Xuất', el: 'ice', desc: 'Bảy lần xông vào, bảy lần thoát ra.', steps: [
      { tpl: 'dash', dmg: 2.2, dist: 260, el: 'ice', t: 0 }, { tpl: 'dash', dmg: 2.2, dist: -260, el: 'ice', t: 0.25 },
      { tpl: 'dash', dmg: 2.2, dist: 260, el: 'ice', t: 0.5 }, { tpl: 'dash', dmg: 2.2, dist: -260, el: 'ice', t: 0.75 },
      { tpl: 'dash', dmg: 2.2, dist: 260, el: 'ice', t: 1.0 }, { tpl: 'dash', dmg: 2.2, dist: -260, el: 'ice', t: 1.25 },
      { tpl: 'beam', dmg: 2.0, len: 560, w: 80, dur: 0.9, el: 'ice', t: 1.55 } ] } },

  { id: 'giacat', name: 'Gia Cát Lượng', title: 'Ngoạ Long', el: 'fire',
    hp: 440, atk: 50, def: 16, spd: 1.0, unlock: 8,
    desc: 'Quạt lông vũ, đánh xa bằng gió – lửa – sét. Máu mỏng.',
    look: { body: '#ece4c8', skin: '#f2d0a8', helm: 'scholar', beard: 'thin', wpn: 'quat', cape: '#5a6a8a' },
    skills: [
      { id: 'gc1', name: 'Phong Nhận', tpl: 'fan', el: 'wind', dmg: 1.4, cd: 4, n: 3, spread: 0.35, speed: 640, desc: 'Ba lưỡi gió sắc bén.' },
      { id: 'gc2', name: 'Hoả Kế', tpl: 'pillar', el: 'fire', dmg: 2.4, cd: 8, n: 6, gap: 65, desc: 'Lửa phụt lên thành hàng dài.' },
      { id: 'gc3', name: 'Lôi Trận', tpl: 'rain', el: 'thunder', dmg: 2.0, cd: 10, n: 10, area: 170, desc: 'Bày trận gọi sét.' },
      { id: 'gc4', name: 'Đông Phong', tpl: 'tornado', el: 'fire', dmg: 0.6, cd: 11, dur: 2.5, speed: 150, desc: 'Gió Đông thổi cơn lốc lửa.' },
      { id: 'gc5', name: 'Không Thành Kế', tpl: 'buff', el: 'light', kind: 'iron', val: 0.6, dur: 6, cd: 20, desc: 'Giảm 60% sát thương nhận trong 6 giây.' },
      { id: 'gc6', name: 'Thần Hoả', tpl: 'beam', el: 'fire', dmg: 1.1, cd: 12, len: 460, w: 56, dur: 1.0, desc: 'Luồng lửa thần thiêu rụi một đường.' },
    ],
    ult: { name: 'Bát Trận Đồ', el: 'fire', desc: 'Trận đồ tám cửa nhốt địch, gió Đông thổi lửa.', steps: [
      { tpl: 'roar', dmg: 1.0, r: 280, stun: 2.2, el: 'light', t: 0 },
      { tpl: 'pillar', dmg: 3, n: 8, gap: 60, el: 'fire', t: 0.5 },
      { tpl: 'rain', dmg: 2.6, n: 16, area: 240, el: 'fire', t: 0.9 },
      { tpl: 'tornado', dmg: 0.9, dur: 2, speed: 200, el: 'fire', t: 1.4 } ] } },

  { id: 'hoangtrung', name: 'Hoàng Trung', title: 'Lão Tướng', el: 'fire',
    hp: 540, atk: 48, def: 22, spd: 0.95, unlock: 11,
    desc: 'Đại đao và cung lửa. Bắn xa, chém mạnh.',
    look: { body: '#b07a3a', skin: '#e8c09a', helm: 'gold', beard: 'white', wpn: 'cung', cape: '#7a3a1a' },
    skills: [
      { id: 'ht1', name: 'Liên Châu Tiễn', tpl: 'fan', el: 'fire', dmg: 1.3, cd: 4, n: 5, spread: 0.25, speed: 820, desc: 'Bắn liền 5 mũi tên.' },
      { id: 'ht2', name: 'Hoả Tiễn Vũ', tpl: 'rain', el: 'fire', dmg: 2.0, cd: 9, n: 12, area: 180, desc: 'Mưa tên lửa trút xuống.' },
      { id: 'ht3', name: 'Bá Vương Đao', tpl: 'wave', el: 'fire', dmg: 3.0, cd: 6, n: 1, size: 76, speed: 480, desc: 'Chém ra vòng lửa lớn.' },
      { id: 'ht4', name: 'Xuyên Vân Tiễn', tpl: 'beam', el: 'fire', dmg: 1.3, cd: 10, len: 600, w: 30, dur: 0.5, desc: 'Một mũi tên xuyên mây.' },
      { id: 'ht5', name: 'Lão Tướng Hùng Tâm', tpl: 'buff', el: 'fire', kind: 'rage', val: 0.4, dur: 12, cd: 22, desc: 'Tăng 40% sát thương trong 12 giây.' },
      { id: 'ht6', name: 'Định Quân Trảm', tpl: 'dash', el: 'fire', dmg: 3.4, cd: 9, dist: 260, desc: 'Phóng ngựa chém một nhát chí mạng.' },
    ],
    ult: { name: 'Định Quân Sơn', el: 'fire', desc: 'Mưa tên lửa và một mũi thần tiễn.', steps: [
      { tpl: 'rain', dmg: 2.6, n: 22, area: 260, el: 'fire', t: 0 },
      { tpl: 'fan', dmg: 2.2, n: 9, spread: 1.2, speed: 820, el: 'fire', t: 0.9 },
      { tpl: 'beam', dmg: 2.6, len: 700, w: 70, dur: 0.7, el: 'fire', t: 1.4 } ] } },

  { id: 'masieu', name: 'Mã Siêu', title: 'Cẩm Mã Siêu', el: 'ice',
    hp: 540, atk: 47, def: 21, spd: 1.08, unlock: 12,
    desc: 'Kỵ binh Tây Lương, đột kích xa, băng giá làm chậm.',
    look: { body: '#e6e9ef', skin: '#f2c9a0', helm: 'lion', beard: 'none', wpn: 'thuong', cape: '#c0392b' },
    skills: [
      { id: 'ms1', name: 'Tây Lương Đột Kích', tpl: 'dash', el: 'ice', dmg: 2.8, cd: 5, dist: 360, desc: 'Xung phong một đoạn rất dài.' },
      { id: 'ms2', name: 'Sư Tử Hống', tpl: 'roar', el: 'ice', dmg: 1.0, cd: 9, r: 160, stun: 1.4, desc: 'Gầm như sư tử, đóng băng địch.' },
      { id: 'ms3', name: 'Băng Thương', tpl: 'fan', el: 'ice', dmg: 1.4, cd: 6, n: 5, spread: 0.7, speed: 640, desc: 'Phóng 5 mũi thương băng.' },
      { id: 'ms4', name: 'Thiết Kỵ Toàn Phong', tpl: 'spin', el: 'ice', dmg: 0.85, cd: 8, r: 150, hits: 5, dur: 0.9, desc: 'Xoay thương trên lưng ngựa.' },
      { id: 'ms5', name: 'Băng Phong', tpl: 'pillar', el: 'ice', dmg: 2.5, cd: 11, n: 6, gap: 70, desc: 'Cột băng trồi lên thành hàng.' },
      { id: 'ms6', name: 'Cẩm Mã Truy Phong', tpl: 'upper', el: 'ice', dmg: 3.2, cd: 7, r: 130, desc: 'Hất tung địch bằng mũi thương.' },
    ],
    ult: { name: 'Thiết Kỵ Tây Lương', el: 'ice', desc: 'Đoàn kỵ binh băng giá giẫm nát trận địa.', steps: [
      { tpl: 'dash', dmg: 3, dist: 380, el: 'ice', t: 0 },
      { tpl: 'fan', dmg: 2.4, n: 9, spread: 1.4, speed: 700, el: 'ice', t: 0.4 },
      { tpl: 'pillar', dmg: 3.2, n: 8, gap: 65, el: 'ice', t: 0.8 },
      { tpl: 'quake', dmg: 4.5, r: 260, el: 'ice', t: 1.5 } ] } },

  { id: 'khuongduy', name: 'Khương Duy', title: 'Kỳ Lân Nhi', el: 'purple',
    hp: 530, atk: 48, def: 22, spd: 1.04, unlock: 13,
    desc: 'Truyền nhân Gia Cát, vừa võ vừa phép sấm tím.',
    look: { body: '#4a6fb0', skin: '#f2c9a0', helm: 'silver', beard: 'none', wpn: 'kich', cape: '#8a5ad0' },
    skills: [
      { id: 'kd1', name: 'Kỳ Lân Thương', tpl: 'wave', el: 'purple', dmg: 2.6, cd: 4, n: 1, size: 64, speed: 600, desc: 'Phóng vầng sáng hình kỳ lân.' },
      { id: 'kd2', name: 'Thiên Thuỷ Lôi', tpl: 'rain', el: 'purple', dmg: 2.1, cd: 9, n: 11, area: 180, desc: 'Sấm tím đánh xuống.' },
      { id: 'kd3', name: 'Kỳ Lân Đột', tpl: 'dash', el: 'purple', dmg: 2.8, cd: 6, dist: 290, desc: 'Lướt chém kèm điện tím.' },
      { id: 'kd4', name: 'Bắc Phạt Trận', tpl: 'pillar', el: 'purple', dmg: 2.5, cd: 10, n: 6, gap: 70, desc: 'Trận pháp phụt cột sét.' },
      { id: 'kd5', name: 'Kế Thừa Thừa Tướng', tpl: 'buff', el: 'light', kind: 'haste', val: 0.35, dur: 10, cd: 22, desc: 'Tăng 35% tốc độ và hồi chiêu nhanh gấp đôi.' },
      { id: 'kd6', name: 'Lôi Long', tpl: 'beam', el: 'purple', dmg: 1.1, cd: 12, len: 480, w: 56, dur: 0.9, desc: 'Rồng sét tím lao thẳng.' },
    ],
    ult: { name: 'Kỳ Lân Giáng Thế', el: 'purple', desc: 'Kỳ lân sấm giáng xuống trận.', steps: [
      { tpl: 'wave', dmg: 4, n: 3, size: 100, speed: 640, el: 'purple', t: 0 },
      { tpl: 'rain', dmg: 2.6, n: 18, area: 240, el: 'purple', t: 0.5 },
      { tpl: 'beam', dmg: 1.8, len: 560, w: 80, dur: 0.9, el: 'purple', t: 1.2 } ] } },
];

/* ---------------------------------------------------------------------
   20 TƯỚNG ĐỊCH (gặp ở chiến trường → đối kháng)
   hpM/atkM/defM: hệ số so với chỉ số gốc TQ.CB.GEN_*
   ai: tính cách – 'rush' (lao vào), 'zone' (đánh xa), 'bal' (cân bằng), 'tank' (đỡ nhiều)
   skills: dùng chung kiểu chiêu với người chơi
   --------------------------------------------------------------------- */
TQ.GENERALS = {
  trinhvienchi: { name: 'Trình Viễn Chí', fac: 'khan', hpM: 0.9, atkM: 0.85, defM: 0.8, spd: 0.95, ai: 'rush',
    look: { body: '#c9a12a', skin: '#e0b080', helm: 'yellow', beard: 'short', wpn: 'riu', cape: '#7a5a0a' },
    skills: [ { name: 'Phủ Trảm', tpl: 'wave', el: 'earth', dmg: 2.0, cd: 6, n: 1, size: 50, speed: 420 },
              { name: 'Cuồng Phủ', tpl: 'spin', el: 'earth', dmg: 0.6, cd: 9, r: 110, hits: 3, dur: 0.7 } ],
    ult: { name: 'Hoàng Cân Loạn', el: 'earth', steps: [ { tpl: 'quake', dmg: 3, r: 200, el: 'earth', t: 0 }, { tpl: 'spin', dmg: 0.8, r: 140, hits: 4, dur: 0.8, el: 'earth', t: 0.4 } ] } },
  truongbao: { name: 'Trương Bảo', fac: 'khan', hpM: 0.85, atkM: 0.95, defM: 0.75, spd: 1.0, ai: 'zone',
    look: { body: '#d8b02a', skin: '#e8c09a', helm: 'taoist', beard: 'thin', wpn: 'truong', cape: '#5a3a0a' },
    skills: [ { name: 'Yêu Hoả', tpl: 'fan', el: 'fire', dmg: 1.2, cd: 5, n: 3, spread: 0.4, speed: 420 },
              { name: 'Phong Ma', tpl: 'tornado', el: 'wind', dmg: 0.45, cd: 10, dur: 2, speed: 140 } ],
    ult: { name: 'Thiên Hoả Chú', el: 'fire', steps: [ { tpl: 'rain', dmg: 2, n: 10, area: 180, el: 'fire', t: 0 } ] } },
  truonggiac: { name: 'Trương Giác', fac: 'khan', hpM: 1.05, atkM: 1.0, defM: 0.85, spd: 0.95, ai: 'zone',
    look: { body: '#e8c02a', skin: '#f0d0a0', helm: 'taoist', beard: 'long', wpn: 'truong', cape: '#8a1a1a' },
    skills: [ { name: 'Thái Bình Lôi', tpl: 'rain', el: 'thunder', dmg: 1.8, cd: 8, n: 8, area: 160 },
              { name: 'Hoàng Thiên Chú', tpl: 'wave', el: 'thunder', dmg: 2.0, cd: 5, n: 1, size: 56, speed: 460 },
              { name: 'Thiên Công Hộ Thể', tpl: 'buff', el: 'light', kind: 'iron', val: 0.4, dur: 5, cd: 18 } ],
    ult: { name: 'Hoàng Thiên Đương Lập', el: 'thunder', steps: [ { tpl: 'rain', dmg: 2.4, n: 14, area: 220, el: 'thunder', t: 0 }, { tpl: 'beam', dmg: 1.2, len: 460, w: 60, dur: 0.8, el: 'thunder', t: 1 } ] } },
  hoahung: { name: 'Hoa Hùng', fac: 'dong', hpM: 1.15, atkM: 1.05, defM: 1.0, spd: 0.92, ai: 'tank',
    look: { body: '#6a4a8a', skin: '#d8a070', helm: 'iron', beard: 'wild', wpn: 'riu', cape: '#36204f' },
    skills: [ { name: 'Đại Phủ Chấn', tpl: 'quake', el: 'earth', dmg: 2.6, cd: 7, r: 140 },
              { name: 'Phá Giáp', tpl: 'dash', el: 'earth', dmg: 2.4, cd: 8, dist: 220 } ],
    ult: { name: 'Tỵ Thuỷ Huyết Chiến', el: 'blood', steps: [ { tpl: 'dash', dmg: 2.5, dist: 260, el: 'blood', t: 0 }, { tpl: 'quake', dmg: 3.5, r: 220, el: 'earth', t: 0.5 } ] } },
  lubo: { name: 'Lữ Bố', fac: 'dong', hpM: 1.35, atkM: 1.3, defM: 1.15, spd: 1.1, ai: 'rush',
    look: { body: '#7a2a3a', skin: '#f0c8a0', helm: 'pheasant', beard: 'none', wpn: 'kich', cape: '#2a0a1a' },
    skills: [ { name: 'Phương Thiên Hoạ Kích', tpl: 'wave', el: 'dark', dmg: 2.4, cd: 4, n: 2, size: 60, speed: 560 },
              { name: 'Xích Thố Đột', tpl: 'dash', el: 'blood', dmg: 2.6, cd: 6, dist: 300 },
              { name: 'Vô Song Loạn Vũ', tpl: 'spin', el: 'dark', dmg: 0.8, cd: 8, r: 140, hits: 5, dur: 0.9 },
              { name: 'Thiên Hạ Đệ Nhất', tpl: 'upper', el: 'dark', dmg: 2.8, cd: 7, r: 120 } ],
    ult: { name: 'Thần Uy Vô Song', el: 'dark', steps: [ { tpl: 'dash', dmg: 2.5, dist: 300, el: 'dark', t: 0 }, { tpl: 'spin', dmg: 1, r: 180, hits: 5, dur: 0.9, el: 'dark', t: 0.4 }, { tpl: 'quake', dmg: 4.5, r: 260, el: 'dark', t: 1.4 } ] } },
  dongtrac: { name: 'Đổng Trác', fac: 'dong', hpM: 1.6, atkM: 1.0, defM: 1.3, spd: 0.8, ai: 'tank',
    look: { body: '#4a2a5a', skin: '#e0a880', helm: 'crown', beard: 'wild', wpn: 'chuy', cape: '#a02a2a', fat: true },
    skills: [ { name: 'Bạo Chính', tpl: 'quake', el: 'dark', dmg: 2.6, cd: 7, r: 160 },
              { name: 'Tây Lương Thiết Kỵ', tpl: 'fan', el: 'dark', dmg: 1.2, cd: 7, n: 4, spread: 0.6, speed: 460 },
              { name: 'Mỡ Dày', tpl: 'buff', el: 'earth', kind: 'iron', val: 0.45, dur: 6, cd: 16 } ],
    ult: { name: 'Lạc Dương Hoả Thiêu', el: 'fire', steps: [ { tpl: 'pillar', dmg: 2.5, n: 7, gap: 65, el: 'fire', t: 0 }, { tpl: 'quake', dmg: 3.5, r: 240, el: 'dark', t: 0.9 } ] } },
  truonglieu: { name: 'Trương Liêu', fac: 'nguy', hpM: 1.15, atkM: 1.15, defM: 1.05, spd: 1.08, ai: 'rush',
    look: { body: '#2a4a8a', skin: '#f0c8a0', helm: 'iron', beard: 'short', wpn: 'kich', cape: '#5a7ad0' },
    skills: [ { name: 'Liêu Lai Lai', tpl: 'dash', el: 'thunder', dmg: 2.5, cd: 5, dist: 300 },
              { name: 'Song Kích Lôi', tpl: 'wave', el: 'thunder', dmg: 2.0, cd: 5, n: 2, size: 50, speed: 540 },
              { name: 'Hợp Phì Uy', tpl: 'roar', el: 'thunder', dmg: 0.8, cd: 10, r: 150, stun: 1.0 } ],
    ult: { name: 'Bát Bách Phá Vạn', el: 'thunder', steps: [ { tpl: 'dash', dmg: 2.2, dist: 280, el: 'thunder', t: 0 }, { tpl: 'dash', dmg: 2.2, dist: -280, el: 'thunder', t: 0.3 }, { tpl: 'rain', dmg: 2.2, n: 12, area: 200, el: 'thunder', t: 0.7 } ] } },
  nhanluong: { name: 'Nhan Lương', fac: 'vien', hpM: 1.1, atkM: 1.1, defM: 1.0, spd: 0.98, ai: 'bal',
    look: { body: '#b0742a', skin: '#e0b080', helm: 'iron', beard: 'short', wpn: 'dao', cape: '#5a3a10' },
    skills: [ { name: 'Hà Bắc Đao', tpl: 'wave', el: 'earth', dmg: 2.2, cd: 5, n: 1, size: 60, speed: 480 },
              { name: 'Mãnh Hổ Xung', tpl: 'dash', el: 'earth', dmg: 2.4, cd: 7, dist: 260 },
              { name: 'Địa Chấn', tpl: 'quake', el: 'earth', dmg: 2.4, cd: 9, r: 150 } ],
    ult: { name: 'Hà Bắc Hùng Phong', el: 'earth', steps: [ { tpl: 'pillar', dmg: 2.6, n: 6, gap: 70, el: 'earth', t: 0 }, { tpl: 'wave', dmg: 3.2, n: 1, size: 90, speed: 520, el: 'earth', t: 0.7 } ] } },
  vanxu: { name: 'Văn Xú', fac: 'vien', hpM: 1.15, atkM: 1.05, defM: 1.05, spd: 1.0, ai: 'rush',
    look: { body: '#a0602a', skin: '#c89070', helm: 'wild', beard: 'wild', wpn: 'thuong', cape: '#4a2a0a' },
    skills: [ { name: 'Thiết Thương', tpl: 'fan', el: 'earth', dmg: 1.2, cd: 5, n: 4, spread: 0.4, speed: 560 },
              { name: 'Phá Phong', tpl: 'upper', el: 'earth', dmg: 2.6, cd: 7, r: 120 },
              { name: 'Cuồng Nộ', tpl: 'buff', el: 'blood', kind: 'rage', val: 0.35, dur: 8, cd: 18 } ],
    ult: { name: 'Diên Tân Phục Kích', el: 'earth', steps: [ { tpl: 'rain', dmg: 2.2, n: 12, area: 200, el: 'earth', t: 0 }, { tpl: 'dash', dmg: 3, dist: 300, el: 'earth', t: 0.9 } ] } },
  hahaudon: { name: 'Hạ Hầu Đôn', fac: 'nguy', hpM: 1.25, atkM: 1.15, defM: 1.1, spd: 1.0, ai: 'rush',
    look: { body: '#3a62b0', skin: '#f0c8a0', helm: 'iron', beard: 'short', wpn: 'kiem', cape: '#1a2f6a', patch: true },
    skills: [ { name: 'Độc Nhãn Trảm', tpl: 'wave', el: 'dark', dmg: 2.4, cd: 5, n: 1, size: 66, speed: 520 },
              { name: 'Bạt Thỉ Đạm Tình', tpl: 'buff', el: 'blood', kind: 'rage', val: 0.4, dur: 8, cd: 18 },
              { name: 'Nguỵ Võ Đột', tpl: 'dash', el: 'dark', dmg: 2.6, cd: 6, dist: 280 },
              { name: 'Hắc Phong', tpl: 'spin', el: 'dark', dmg: 0.75, cd: 9, r: 130, hits: 4, dur: 0.8 } ],
    ult: { name: 'Hắc Long Trảm', el: 'dark', steps: [ { tpl: 'wave', dmg: 3.5, n: 3, size: 80, speed: 600, el: 'dark', t: 0 }, { tpl: 'quake', dmg: 4, r: 240, el: 'dark', t: 0.8 } ] } },
  dienvi: { name: 'Điển Vi', fac: 'nguy', hpM: 1.5, atkM: 1.2, defM: 1.3, spd: 0.85, ai: 'tank',
    look: { body: '#2a3a6a', skin: '#b07a50', helm: 'wild', beard: 'wild', wpn: 'chuy', cape: '#1a1a3a', fat: true },
    skills: [ { name: 'Song Kích Chấn', tpl: 'quake', el: 'earth', dmg: 2.8, cd: 6, r: 150 },
              { name: 'Ác Lai', tpl: 'spin', el: 'earth', dmg: 0.9, cd: 9, r: 130, hits: 4, dur: 0.8 },
              { name: 'Thiết Bích', tpl: 'buff', el: 'earth', kind: 'iron', val: 0.5, dur: 6, cd: 16 } ],
    ult: { name: 'Cổ Chi Ác Lai', el: 'earth', steps: [ { tpl: 'quake', dmg: 3, r: 200, el: 'earth', t: 0 }, { tpl: 'quake', dmg: 3, r: 240, el: 'earth', t: 0.5 }, { tpl: 'quake', dmg: 4, r: 280, el: 'blood', t: 1.0 } ] } },
  taonhan: { name: 'Tào Nhân', fac: 'nguy', hpM: 1.4, atkM: 1.05, defM: 1.4, spd: 0.9, ai: 'tank',
    look: { body: '#3a52a0', skin: '#f0c8a0', helm: 'iron', beard: 'short', wpn: 'kiem', cape: '#5a6a8a', shield: true },
    skills: [ { name: 'Thiết Thuẫn Xung', tpl: 'dash', el: 'earth', dmg: 2.3, cd: 6, dist: 220 },
              { name: 'Bát Môn Kim Toả', tpl: 'pillar', el: 'earth', dmg: 2.2, cd: 9, n: 5, gap: 70 },
              { name: 'Kiên Thủ', tpl: 'buff', el: 'earth', kind: 'iron', val: 0.55, dur: 6, cd: 15 } ],
    ult: { name: 'Kim Toả Trận', el: 'earth', steps: [ { tpl: 'roar', dmg: 1, r: 200, stun: 1.2, el: 'earth', t: 0 }, { tpl: 'pillar', dmg: 3, n: 8, gap: 60, el: 'earth', t: 0.4 } ] } },
  huchu: { name: 'Hứa Chử', fac: 'nguy', hpM: 1.55, atkM: 1.25, defM: 1.25, spd: 0.88, ai: 'rush',
    look: { body: '#2a4a9a', skin: '#c08a60', helm: 'bald', beard: 'short', wpn: 'chuy', cape: '#1a2a5a', fat: true },
    skills: [ { name: 'Hổ Si', tpl: 'dash', el: 'earth', dmg: 2.8, cd: 6, dist: 240 },
              { name: 'Thiết Chuỳ Chấn', tpl: 'quake', el: 'earth', dmg: 3.0, cd: 7, r: 160 },
              { name: 'Cởi Giáp', tpl: 'buff', el: 'blood', kind: 'rage', val: 0.5, dur: 8, cd: 18 } ],
    ult: { name: 'Hổ Hầu Nộ', el: 'blood', steps: [ { tpl: 'roar', dmg: 1, r: 200, stun: 1.2, el: 'blood', t: 0 }, { tpl: 'spin', dmg: 1.1, r: 160, hits: 5, dur: 1, el: 'earth', t: 0.4 }, { tpl: 'quake', dmg: 4, r: 240, el: 'earth', t: 1.5 } ] } },
  hahauuyen: { name: 'Hạ Hầu Uyên', fac: 'nguy', hpM: 1.3, atkM: 1.3, defM: 1.1, spd: 1.15, ai: 'zone',
    look: { body: '#4a72c0', skin: '#f0c8a0', helm: 'iron', beard: 'short', wpn: 'cung', cape: '#1a3a7a' },
    skills: [ { name: 'Thần Tốc Tiễn', tpl: 'fan', el: 'wind', dmg: 1.3, cd: 4, n: 4, spread: 0.3, speed: 760 },
              { name: 'Phong Tiễn Vũ', tpl: 'rain', el: 'wind', dmg: 1.9, cd: 8, n: 10, area: 170 },
              { name: 'Tam Nhật Ngũ Bách', tpl: 'dash', el: 'wind', dmg: 2.4, cd: 6, dist: 320 } ],
    ult: { name: 'Định Quân Phong', el: 'wind', steps: [ { tpl: 'fan', dmg: 2, n: 9, spread: 1.2, speed: 760, el: 'wind', t: 0 }, { tpl: 'rain', dmg: 2.4, n: 16, area: 230, el: 'wind', t: 0.6 } ] } },
  chudu: { name: 'Chu Du', fac: 'ngo', hpM: 1.2, atkM: 1.35, defM: 1.05, spd: 1.08, ai: 'zone',
    look: { body: '#d0402a', skin: '#f6d6b0', helm: 'scholar', beard: 'none', wpn: 'kiem', cape: '#f0c040' },
    skills: [ { name: 'Hoả Long', tpl: 'wave', el: 'fire', dmg: 2.2, cd: 4, n: 1, size: 64, speed: 560 },
              { name: 'Xích Bích Hoả', tpl: 'pillar', el: 'fire', dmg: 2.4, cd: 8, n: 6, gap: 70 },
              { name: 'Liên Hoàn Kế', tpl: 'tornado', el: 'fire', dmg: 0.55, cd: 10, dur: 2.2, speed: 160 },
              { name: 'Hoả Vũ', tpl: 'rain', el: 'fire', dmg: 2.0, cd: 10, n: 10, area: 180 } ],
    ult: { name: 'Xích Bích Đại Hoả', el: 'fire', steps: [ { tpl: 'pillar', dmg: 2.8, n: 8, gap: 60, el: 'fire', t: 0 }, { tpl: 'rain', dmg: 2.6, n: 16, area: 240, el: 'fire', t: 0.6 }, { tpl: 'beam', dmg: 1.6, len: 520, w: 80, dur: 0.9, el: 'fire', t: 1.4 } ] } },
  camninh: { name: 'Cam Ninh', fac: 'ngo', hpM: 1.25, atkM: 1.3, defM: 1.05, spd: 1.15, ai: 'rush',
    look: { body: '#b0302a', skin: '#d8a070', helm: 'pirate', beard: 'short', wpn: 'dao', cape: '#3a1a1a' },
    skills: [ { name: 'Cẩm Phàm Tặc', tpl: 'dash', el: 'water', dmg: 2.6, cd: 5, dist: 300 },
              { name: 'Bách Kỵ Tập Doanh', tpl: 'spin', el: 'water', dmg: 0.8, cd: 8, r: 140, hits: 5, dur: 0.9 },
              { name: 'Thuỷ Long', tpl: 'wave', el: 'water', dmg: 2.2, cd: 5, n: 2, size: 56, speed: 540 } ],
    ult: { name: 'Hải Tặc Cuồng Phong', el: 'water', steps: [ { tpl: 'dash', dmg: 2.4, dist: 300, el: 'water', t: 0 }, { tpl: 'tornado', dmg: 0.9, dur: 2, speed: 200, el: 'water', t: 0.4 }, { tpl: 'quake', dmg: 4, r: 240, el: 'water', t: 1.2 } ] } },
  bangduc: { name: 'Bàng Đức', fac: 'nguy', hpM: 1.4, atkM: 1.35, defM: 1.2, spd: 1.0, ai: 'bal',
    look: { body: '#3a4a7a', skin: '#e0b080', helm: 'iron', beard: 'wild', wpn: 'dao', cape: '#5a2a2a' },
    skills: [ { name: 'Khiêng Quan Tài', tpl: 'buff', el: 'dark', kind: 'rage', val: 0.45, dur: 10, cd: 18 },
              { name: 'Tây Lương Đao', tpl: 'wave', el: 'dark', dmg: 2.4, cd: 5, n: 1, size: 70, speed: 500 },
              { name: 'Phàn Thành Chấn', tpl: 'quake', el: 'water', dmg: 2.8, cd: 8, r: 160 },
              { name: 'Lãnh Tiễn', tpl: 'fan', el: 'dark', dmg: 1.3, cd: 6, n: 3, spread: 0.3, speed: 700 } ],
    ult: { name: 'Tử Chiến Bất Khuất', el: 'dark', steps: [ { tpl: 'dash', dmg: 2.8, dist: 280, el: 'dark', t: 0 }, { tpl: 'pillar', dmg: 3, n: 7, gap: 65, el: 'water', t: 0.5 }, { tpl: 'quake', dmg: 4.2, r: 250, el: 'dark', t: 1.3 } ] } },
  luctot: { name: 'Lục Tốn', fac: 'ngo', hpM: 1.3, atkM: 1.45, defM: 1.1, spd: 1.12, ai: 'zone',
    look: { body: '#e04a2a', skin: '#f6d6b0', helm: 'scholar', beard: 'none', wpn: 'kiem2', cape: '#7a1a1a' },
    skills: [ { name: 'Liên Doanh Hoả', tpl: 'pillar', el: 'fire', dmg: 2.4, cd: 6, n: 7, gap: 65 },
              { name: 'Hoả Kiếm', tpl: 'fan', el: 'fire', dmg: 1.3, cd: 5, n: 5, spread: 0.6, speed: 620 },
              { name: 'Thiêu Doanh', tpl: 'rain', el: 'fire', dmg: 2.1, cd: 8, n: 12, area: 190 },
              { name: 'Thạch Binh Trận', tpl: 'roar', el: 'earth', dmg: 0.8, cd: 11, r: 160, stun: 1.2 } ],
    ult: { name: 'Hoả Thiêu Liên Doanh Bảy Trăm Dặm', el: 'fire', steps: [ { tpl: 'pillar', dmg: 3, n: 9, gap: 60, el: 'fire', t: 0 }, { tpl: 'tornado', dmg: 1.0, dur: 2.2, speed: 200, el: 'fire', t: 0.5 }, { tpl: 'rain', dmg: 2.8, n: 20, area: 260, el: 'fire', t: 1.2 } ] } },
  tumay: { name: 'Tư Mã Ý', fac: 'nguy', hpM: 1.45, atkM: 1.5, defM: 1.15, spd: 1.05, ai: 'zone',
    look: { body: '#2a2a4a', skin: '#e8d0b0', helm: 'scholar', beard: 'long', wpn: 'quat', cape: '#6a2aa0' },
    skills: [ { name: 'Hắc Lôi', tpl: 'rain', el: 'dark', dmg: 2.1, cd: 6, n: 11, area: 180 },
              { name: 'Lang Cố', tpl: 'beam', el: 'dark', dmg: 1.0, cd: 9, len: 480, w: 56, dur: 0.9 },
              { name: 'Ám Phong', tpl: 'tornado', el: 'dark', dmg: 0.6, cd: 9, dur: 2.2, speed: 170 },
              { name: 'Ẩn Nhẫn', tpl: 'buff', el: 'dark', kind: 'iron', val: 0.5, dur: 6, cd: 15 } ],
    ult: { name: 'Ngũ Trượng Nguyên Hắc Lôi', el: 'dark', steps: [ { tpl: 'roar', dmg: 1, r: 220, stun: 1.4, el: 'dark', t: 0 }, { tpl: 'rain', dmg: 2.8, n: 20, area: 260, el: 'dark', t: 0.4 }, { tpl: 'beam', dmg: 1.8, len: 560, w: 90, dur: 1, el: 'purple', t: 1.4 } ] } },
  taothao: { name: 'Tào Tháo', fac: 'nguy', hpM: 1.7, atkM: 1.5, defM: 1.3, spd: 1.05, ai: 'bal',
    look: { body: '#1a2a6a', skin: '#f0c8a0', helm: 'emperor', beard: 'short', wpn: 'kiem', cape: '#c02a2a' },
    skills: [ { name: 'Ỷ Thiên Kiếm', tpl: 'wave', el: 'dark', dmg: 2.5, cd: 4, n: 2, size: 66, speed: 580 },
              { name: 'Bá Vương Đột', tpl: 'dash', el: 'dark', dmg: 2.7, cd: 6, dist: 300 },
              { name: 'Gian Hùng Lôi', tpl: 'rain', el: 'purple', dmg: 2.2, cd: 8, n: 12, area: 190 },
              { name: 'Thiên Hạ Quy Tâm', tpl: 'buff', el: 'dark', kind: 'rage', val: 0.4, dur: 10, cd: 16 } ],
    ult: { name: 'Bá Đạo Thiên Hạ', el: 'dark', steps: [ { tpl: 'wave', dmg: 3.5, n: 3, size: 90, speed: 640, el: 'dark', t: 0 }, { tpl: 'pillar', dmg: 3, n: 8, gap: 60, el: 'purple', t: 0.5 }, { tpl: 'rain', dmg: 2.8, n: 18, area: 250, el: 'dark', t: 1.1 }, { tpl: 'quake', dmg: 4.5, r: 280, el: 'dark', t: 2.0 } ] } },
};

/* ---------------------------------------------------------------------
   10 LOẠI LÍNH (ở chiến trường)
   hp/atk: hệ số × TQ.CB.SOLDIER_* × sức mạnh trận · r: bán kính · spd: px/giây
   kind: melee (cận chiến), ranged (bắn), charge (lao tới), lob (ném lửa)
   minB: trận đầu tiên xuất hiện (0..14)
   --------------------------------------------------------------------- */
TQ.SOLDIERS = {
  giao:    { name: 'Bộ binh giáo', hp: 1.0, atk: 1.0, r: 13, spd: 78, kind: 'melee', range: 34, cd: 1.5, wpn: 'giao', minB: 0, xp: 1 },
  kiem:    { name: 'Kiếm thuẫn binh', hp: 1.6, atk: 1.1, r: 14, spd: 70, kind: 'melee', range: 30, cd: 1.3, wpn: 'kiem', shieldFront: 0.5, minB: 1, xp: 2 },
  cung:    { name: 'Cung thủ', hp: 0.8, atk: 0.9, r: 12, spd: 70, kind: 'ranged', range: 330, cd: 2.4, wpn: 'cung', shot: 'arrow', minB: 1, xp: 2 },
  dao:     { name: 'Đạo sĩ', hp: 0.9, atk: 1.2, r: 13, spd: 64, kind: 'ranged', range: 280, cd: 2.8, wpn: 'truong', shot: 'orb', minB: 0, xp: 2 },
  ky:      { name: 'Kỵ binh', hp: 1.8, atk: 1.4, r: 17, spd: 120, kind: 'charge', range: 40, cd: 2.6, wpn: 'giao', horse: true, minB: 3, xp: 3 },
  phu:     { name: 'Phủ binh', hp: 3.2, atk: 1.9, r: 19, spd: 60, kind: 'melee', range: 42, cd: 2.0, wpn: 'riu', minB: 4, xp: 4 },
  no:      { name: 'Nỏ binh', hp: 1.0, atk: 0.8, r: 13, spd: 66, kind: 'ranged', range: 360, cd: 3.0, wpn: 'no', shot: 'bolt3', minB: 4, xp: 3 },
  hoa:     { name: 'Hoả binh', hp: 1.0, atk: 1.6, r: 13, spd: 66, kind: 'lob', range: 300, cd: 3.4, wpn: 'binh', shot: 'firepot', minB: 6, xp: 3 },
  thuan:   { name: 'Đại thuẫn binh', hp: 3.0, atk: 1.0, r: 17, spd: 55, kind: 'melee', range: 32, cd: 1.6, wpn: 'thuan', shieldFront: 0.85, minB: 7, xp: 4 },
  doitruong:{ name: 'Đội trưởng', hp: 7.0, atk: 2.0, r: 20, spd: 82, kind: 'melee', range: 46, cd: 1.6, wpn: 'dao', captain: true, minB: 0, xp: 25 },
};

/* Lính theo phe (lính Khăn Vàng có đạo sĩ, các phe khác không) */
TQ.FACTION_SOLDIERS = {
  khan: ['giao', 'dao', 'kiem', 'cung', 'phu', 'hoa'],
  dong: ['giao', 'kiem', 'cung', 'ky', 'phu', 'no', 'thuan'],
  vien: ['giao', 'kiem', 'cung', 'ky', 'phu', 'no', 'hoa', 'thuan'],
  nguy: ['giao', 'kiem', 'cung', 'ky', 'phu', 'no', 'hoa', 'thuan'],
  ngo:  ['giao', 'kiem', 'cung', 'no', 'hoa', 'thuan', 'phu'],
};

/* ---------------------------------------------------------------------
   15 TRẬN CHIẾN DỊCH
   theme: kiểu bản đồ · fac: phe địch · gens: tướng phụ (canh các đồn) · boss: chủ tướng
   outposts: số đồn địch · story: lời dẫn
   --------------------------------------------------------------------- */
TQ.BATTLES = [
  { name: 'Trác Quận', sub: 'Khăn Vàng nổi dậy', theme: 'plain', fac: 'khan', gens: [], boss: 'trinhvienchi', outposts: 2, lv: 1, form: 'nhatTu',
    story: 'Năm 184, giặc Khăn Vàng nổi lên khắp nơi. Ba anh em vừa kết nghĩa vườn đào lần đầu ra trận.' },
  { name: 'Quảng Tông', sub: 'Diệt anh em họ Trương', theme: 'plain', fac: 'khan', gens: ['truongbao'], boss: 'truonggiac', outposts: 3, lv: 3, form: 'hacDuc',
    story: 'Trương Giác tự xưng Thiên Công Tướng Quân, dùng yêu thuật gọi sét. Hãy phá trận pháp của hắn.' },
  { name: 'Tỵ Thuỷ Quan', sub: 'Chư hầu thảo Đổng', theme: 'pass', fac: 'dong', gens: [], boss: 'hoahung', outposts: 3, lv: 5, form: 'truongXa',
    story: 'Hoa Hùng đã chém nhiều tướng chư hầu. Quan Vũ xin ra trận khi chén rượu còn ấm.' },
  { name: 'Hổ Lao Quan', sub: 'Ba anh em đánh Lữ Bố', theme: 'pass', fac: 'dong', gens: [], boss: 'lubo', outposts: 3, lv: 7, form: 'phongThi',
    story: '"Người có Lữ Bố, ngựa có Xích Thố". Hắn mạnh hơn bất kỳ ai bạn từng gặp — hãy cẩn thận.' },
  { name: 'Mi Ổ', sub: 'Thành luỹ của bạo chúa', theme: 'city', fac: 'dong', gens: ['lubo'], boss: 'dongtrac', outposts: 4, lv: 9, form: 'thanhTri',
    story: 'Đổng Trác rút về thành Mi Ổ kiên cố. Từ đây chiến trận sẽ khốc liệt hơn nhiều.' },
  { name: 'Hạ Bì', sub: 'Lữ Bố mạt lộ', theme: 'river', fac: 'dong', gens: ['truonglieu'], boss: 'lubo', outposts: 4, lv: 11, form: 'thuyYem',
    story: 'Nước sông bao vây Hạ Bì. Lữ Bố dốc toàn lực cho trận chiến cuối cùng.' },
  { name: 'Bạch Mã', sub: 'Chém Nhan Lương, giết Văn Xú', theme: 'desert', fac: 'vien', gens: ['nhanluong'], boss: 'vanxu', outposts: 4, lv: 13, form: 'hacDuc',
    story: 'Quân Viên Thiệu đông như kiến. Hai mãnh tướng Hà Bắc chặn đường.' },
  { name: 'Qua Ngũ Quan', sub: 'Đơn đao phó hội', theme: 'pass', fac: 'nguy', gens: [], boss: 'hahaudon', outposts: 5, lv: 15, form: 'nguQuan',
    story: 'Vượt năm cửa ải về với anh trai. Hạ Hầu Đôn đuổi theo chặn đường.' },
  { name: 'Tân Dã', sub: 'Hoả thiêu Tân Dã', theme: 'forest', fac: 'nguy', gens: ['dienvi'], boss: 'taonhan', outposts: 4, lv: 17, form: 'phucKich',
    story: 'Gia Cát Lượng vừa xuống núi. Dụ quân Tào vào thành rồi phóng hoả.' },
  { name: 'Trường Bản', sub: 'Đơn kỵ cứu chúa', theme: 'plain', fac: 'nguy', gens: ['truonglieu'], boss: 'huchu', outposts: 5, lv: 19, form: 'cauDon',
    story: 'Trăm vạn quân Tào truy kích. Phải phá vây, giữ cầu Trường Bản.' },
  { name: 'Nam Quận', sub: 'Tranh Kinh Châu', theme: 'river', fac: 'ngo', gens: ['camninh'], boss: 'chudu', outposts: 5, lv: 21, form: 'giangPhong',
    story: 'Sau Xích Bích, Đông Ngô muốn chiếm Kinh Châu. Chu Du đích thân cầm quân.' },
  { name: 'Phàn Thành', sub: 'Thuỷ yêm thất quân', theme: 'river', fac: 'nguy', gens: ['taonhan'], boss: 'bangduc', outposts: 5, lv: 23, form: 'thanhHao',
    story: 'Mưa lũ dâng cao. Bàng Đức khiêng quan tài ra trận, quyết tử với Quan Vũ.' },
  { name: 'Định Quân Sơn', sub: 'Lão tướng lập công', theme: 'mountain', fac: 'nguy', gens: ['hahaudon'], boss: 'hahauuyen', outposts: 5, lv: 26, form: 'sonDinh',
    story: 'Chiếm lấy núi cao, chờ thời cơ đổ xuống chém Hạ Hầu Uyên.' },
  { name: 'Di Lăng', sub: 'Lửa thiêu liên doanh', theme: 'forest', fac: 'ngo', gens: ['camninh', 'chudu'], boss: 'luctot', outposts: 6, lv: 28, form: 'lienDoanh',
    story: 'Báo thù cho Quan Vũ. Nhưng Lục Tốn trẻ tuổi đã chuẩn bị sẵn biển lửa.' },
  { name: 'Hán Trung', sub: 'Trận quyết chiến', theme: 'snow', fac: 'nguy', gens: ['tumay', 'huchu'], boss: 'taothao', outposts: 6, lv: 30, form: 'batQuai',
    story: 'Tào Tháo dẫn toàn quân đến Hán Trung. Thắng trận này, thiên hạ chia ba.' },
];

/* Kiểu bản đồ: màu nền + vật trang trí */
TQ.THEMES = {
  plain:    { amb: 'leaf', name: 'Bình nguyên', g1: '#5f7f3a', g2: '#557535', g3: '#6a8a42', deco: ['tree', 'rock', 'bush'], sky: ['#9ec8e8', '#e8d8a8'], hill: '#4a6a3a' },
  pass:     { amb: 'dust', name: 'Cửa ải', g1: '#7a6a52', g2: '#6f604a', g3: '#86765c', deco: ['rock', 'rock', 'tree'], sky: ['#c8b8a0', '#f0d8a0'], hill: '#5a4a3a' },
  city:     { amb: 'night', name: 'Thành trì', g1: '#6a6a70', g2: '#626268', g3: '#74747a', deco: ['lantern', 'rock', 'tree'], sky: ['#3a2a4a', '#a04a3a'], hill: '#2a2030' },
  river:    { amb: 'rain', name: 'Sông nước', g1: '#4f7a5a', g2: '#467252', g3: '#5a8564', deco: ['reed', 'tree', 'rock'], sky: ['#7ab0d0', '#d0e0e8'], hill: '#3a5a50', water: true },
  desert:   { amb: 'dust', name: 'Hoàng thổ', g1: '#b89a5a', g2: '#ad9052', g3: '#c4a666', deco: ['rock', 'bush'], sky: ['#e8b070', '#f8e0a8'], hill: '#8a6a3a' },
  forest:   { amb: 'ember', name: 'Rừng rậm', g1: '#3f6a32', g2: '#37602c', g3: '#48753a', deco: ['tree', 'tree', 'bush'], sky: ['#2a3a2a', '#c86a2a'], hill: '#223a22' },
  mountain: { amb: 'cloud', name: 'Núi cao', g1: '#6a7262', g2: '#606858', g3: '#767e6c', deco: ['rock', 'tree', 'rock'], sky: ['#8aa0b8', '#e0e8f0'], hill: '#4a5262' },
  snow:     { amb: 'snow', name: 'Tuyết trắng', g1: '#d8e0e8', g2: '#cdd6e0', g3: '#e4eaf0', deco: ['pine', 'rock'], sky: ['#6a7a9a', '#c8d4e4'], hill: '#8a9ab0' },
};

/* ---------------------------------------------------------------------
   8 BẢO VẬT (mua ở Doanh trại, đeo tối đa TQ.CB.TREASURE_SLOTS món)
   --------------------------------------------------------------------- */
TQ.TREASURES = [
  { id: 'hophu', name: 'Hổ Phù', icon: '🐯', cost: 600, desc: '+12% sát thương.', fx: { dmg: 0.12 } },
  { id: 'kimgiap', name: 'Kim Ti Giáp', icon: '🛡️', cost: 600, desc: 'Giảm 12% sát thương nhận.', fx: { tough: 0.12 } },
  { id: 'binhthu', name: 'Tôn Tử Binh Pháp', icon: '📜', cost: 900, desc: 'Giảm 18% thời gian hồi chiêu.', fx: { cdr: 0.18 } },
  { id: 'ruouda', name: 'Rượu Đào Viên', icon: '🍶', cost: 800, desc: 'Nộ tăng nhanh hơn 30%.', fx: { rage: 0.3 } },
  { id: 'ngoclong', name: 'Ngọc Thanh Long', icon: '💎', cost: 1000, desc: '+12% tỉ lệ chí mạng.', fx: { crit: 0.12 } },
  { id: 'ngocboi', name: 'Ngọc Bội Hồi Xuân', icon: '🟢', cost: 900, desc: 'Chiến trường: hồi 3% máu mỗi 20 KO. Đối kháng: hồi máu chậm.', fx: { regen: 1 } },
  { id: 'lenhbai', name: 'Lệnh Bài Tướng Quân', icon: '🏅', cost: 700, desc: '+30% vàng nhận được.', fx: { gold: 0.3 } },
  { id: 'linhdan', name: 'Linh Đơn', icon: '🔮', cost: 1200, desc: 'Vào đối kháng với sẵn 50% nộ.', fx: { startRage: 50 } },
];

/* ---------------------------------------------------------------------
   CHIẾN LỢI PHẨM RIÊNG CỦA 20 TƯỚNG ĐỊCH
   Hạ tướng lần đầu chắc chắn rơi đồ. Hạ lại tướng đó có cơ hội nâng đồ lên cấp 2, 3
   (TQ.CB.LOOT_UP_CHANCE). Mỗi cấp tăng hiệu quả thêm TQ.CB.LOOT_LV_BONUS.
   fx: dmg (sát thương), hp (máu), tough (giảm sát thương nhận), crit, cdr (giảm hồi chiêu),
       rage (nộ nhanh), spd (tốc chạy), gold, xp, startRage, ultDmg (sát thương Vô Song), regen
   --------------------------------------------------------------------- */
TQ.LOOT = {
  trinhvienchi: { name: 'Khăn Vàng Hộ Mệnh', icon: '🎗️', fx: { hp: 0.08 } },
  truongbao:    { name: 'Phù Chú Yêu Thuật', icon: '📿', fx: { cdr: 0.08 } },
  truonggiac:   { name: 'Thái Bình Yếu Thuật', icon: '📘', fx: { rage: 0.2 } },
  hoahung:      { name: 'Đại Phủ Hoa Hùng', icon: '🪓', fx: { dmg: 0.07 } },
  lubo:         { name: 'Xích Thố', icon: '🐎', fx: { spd: 0.15, dmg: 0.05 } },
  dongtrac:     { name: 'Kho Vàng Mi Ổ', icon: '💰', fx: { gold: 0.3 } },
  truonglieu:   { name: 'Lệnh Kỳ Liêu Lai', icon: '🚩', fx: { startRage: 25 } },
  nhanluong:    { name: 'Đao Hà Bắc', icon: '🗡️', fx: { crit: 0.07 } },
  vanxu:        { name: 'Thiết Thương Văn Xú', icon: '🔱', fx: { dmg: 0.05, crit: 0.04 } },
  hahaudon:     { name: 'Mắt Ưng Độc Nhãn', icon: '👁️', fx: { crit: 0.09 } },
  dienvi:       { name: 'Song Kích Ác Lai', icon: '⚔️', fx: { tough: 0.08, dmg: 0.04 } },
  taonhan:      { name: 'Thiết Thuẫn Kim Toả', icon: '🛡️', fx: { tough: 0.11 } },
  huchu:        { name: 'Giáp Trần Hổ Si', icon: '💪', fx: { hp: 0.12 } },
  hahauuyen:    { name: 'Cung Thần Tốc', icon: '🏹', fx: { spd: 0.12, cdr: 0.05 } },
  chudu:        { name: 'Cầm Chu Lang', icon: '🎼', fx: { rage: 0.25 } },
  camninh:      { name: 'Chuông Cẩm Phàm', icon: '🔔', fx: { xp: 0.25 } },
  bangduc:      { name: 'Quan Tài Bàng Đức', icon: '⚰️', fx: { dmg: 0.14, hp: -0.06 } },
  luctot:       { name: 'Hoả Thư Liên Doanh', icon: '🔥', fx: { ultDmg: 0.3 } },
  tumay:        { name: 'Lang Cố Ẩn Nhẫn', icon: '🐺', fx: { regen: 1, cdr: 0.06 } },
  taothao:      { name: 'Ỷ Thiên Kiếm', icon: '⚜️', fx: { dmg: 0.1, crit: 0.05 } },
};
/* Mô tả hiệu ứng đồ (dùng cho giao diện) */
TQ.FX_TEXT = { dmg: 'sát thương', hp: 'máu', tough: 'giảm sát thương nhận', crit: 'chí mạng', cdr: 'giảm hồi chiêu', rage: 'nộ nhanh', spd: 'tốc chạy', gold: 'vàng', xp: 'kinh nghiệm', startRage: 'nộ khi vào đối kháng', ultDmg: 'sát thương Vô Song', regen: 'hồi máu chậm' };

/* Bảng tra nhanh */
TQ.HERO_BY_ID = {};
for (const h of TQ.HEROES) TQ.HERO_BY_ID[h.id] = h;
