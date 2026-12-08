/* =====================================================================
   TRỐNG ĐỒNG NHỊP PHÁCH — data.js
   Dữ liệu game: KHỐI CÂN BẰNG, vùng đất, 30 bài nhạc, cửa hàng, nhiệm vụ.
   File này không đụng tới DOM nên chạy được cả trong Node (để kiểm thử).
   ===================================================================== */
'use strict';

/* ---------------------------------------------------------------------
   1. KHỐI CÂN BẰNG — chỉnh độ khó ở đây
   - Mỗi bài có chỉ số thứ tự 0..29. Các bài trước KNEE_SONG là "30% đầu":
     nốt thưa, trừ máu nhẹ, dễ làm quen (khoảng 10 phút chơi đầu tiên).
   - Từ KNEE_SONG trở đi độ dày nốt và mức trừ máu tăng hẳn.
   - Đơn vị thời gian: giây. "step" = nốt móc kép (1/4 phách).
   --------------------------------------------------------------------- */
const BALANCE = {
  KNEE_SONG: 9,                        // bài thứ 10 (chỉ số 9) là mốc độ khó tăng vọt

  // Số nốt mỗi giây (NPS) mục tiêu: [bài đầu nhóm, bài cuối nhóm]
  // early = bài 0..KNEE_SONG-1, late = bài KNEE_SONG..29
  NPS: {
    de:     { early: [0.85, 1.25], late: [1.75, 2.7] },
    thuong: { early: [1.35, 2.0],  late: [2.9, 4.7] },
    kho:    { early: [2.1, 2.9],   late: [4.3, 7.2] },
  },
  // Khoảng cách tối thiểu giữa 2 nốt liên tiếp (tính bằng step và bằng giây)
  MIN_GAP_STEPS: {
    de:     { early: 4, late: 2 },
    thuong: { early: 2, late: 2 },
    kho:    { early: 2, late: 1 },
  },
  MIN_GAP_SEC: { de: 0.30, thuong: 0.15, kho: 0.085 },
  // Hai nốt liền nhau cùng một làn phải cách nhau ít nhất (giây)
  JACK_MIN_SEC: { de: 0.55, thuong: 0.32, kho: 0.17 },
  // Nốt giữ: nốt nhạc dài từ bao nhiêu step thì thành nốt giữ; tỉ lệ tối đa
  HOLD_MIN_STEPS: { de: 8, thuong: 6, kho: 4 },
  HOLD_MAX_RATIO: { de: 0.10, thuong: 0.14, kho: 0.16 },
  // Tỉ lệ nốt đôi (2 làn cùng lúc): [early, late]
  CHORD_RATE: { de: [0, 0.03], thuong: [0, 0.08], kho: [0.05, 0.17] },

  // Cửa sổ chấm điểm (± giây quanh vạch trống)
  WINDOWS: {
    de:     { perfect: 0.065, great: 0.115, good: 0.165 },
    thuong: { perfect: 0.052, great: 0.098, good: 0.145 },
    kho:    { perfect: 0.045, great: 0.088, good: 0.130 },
  },
  HOLD_RELEASE_GRACE: 0.14,            // thả nốt giữ sớm hơn đuôi chừng này vẫn tính trọn

  // Thanh "Hơi trống" (máu)
  HEALTH_MAX: 100,
  HEAL: { perfect: 1.2, great: 0.7, good: 0.2 },
  // Mỗi lần trượt trừ bao nhiêu: [early, late đầu, late cuối]
  DRAIN: {
    de:     [2.0, 4.5, 6.5],
    thuong: [3.0, 7.0, 9.5],
    kho:    [4.0, 9.0, 12.0],
  },

  // Điểm: tối đa 1.000.000 = 900.000 độ chính xác + 100.000 liên hoàn
  SCORE_ACC: 900000,
  SCORE_COMBO: 100000,
  JUDGE_VALUE: { perfect: 1, great: 0.75, good: 0.45, miss: 0 },
  GRADES: [['S', 950000], ['A', 890000], ['B', 790000], ['C', 680000], ['D', 0]],

  // Xu thưởng
  COIN_BASE: 70,                       // bài đầu, mức Dễ, 1.000.000 điểm
  COIN_DIFF: { de: 1, thuong: 1.5, kho: 2.2 },
  COIN_SONG_GROWTH: 0.045,             // mỗi bài sau thêm 4,5%
  COIN_FIRST_CLEAR: { de: 30, thuong: 60, kho: 120 },
  COIN_FAIL_RATIO: 0.25,               // thua vẫn được 25% xu
  COIN_DUO: 40,                        // mỗi người chơi trong Đấu đôi
  COIN_MEDLEY: 350,                    // × số thứ tự vùng

  // Mở vùng: tổng số sao cần có (sao: qua bài = 1, hạng A = 2, hạng S = 3, tính riêng mỗi mức)
  REGION_STARS: [0, 8, 24, 45, 70, 100],

  // Thời lượng bài (giây) mục tiêu: [bài đầu, bài cuối]
  SONG_SECONDS: [80, 135],
  LEAD_IN: 2.4,                        // giây đếm ngược trước nốt đầu

  // Tốc độ rơi nốt: thời gian một nốt đi từ đỉnh tới vạch = BASE - speed*STEP
  TRAVEL_BASE: 2.6,
  TRAVEL_STEP: 0.2,

  PRACTICE_RATE: 0.75,                 // chế độ Luyện tập: chậm 75%, không tính thưởng
  MEDLEY_SONGS: [0, 2, 4],             // Liên khúc: bài 1, 3, 5 của vùng, mức Thường
};

/* ---------------------------------------------------------------------
   2. VÙNG ĐẤT — mỗi vùng có màu, kiểu phông nền và kiểu trống riêng
   --------------------------------------------------------------------- */
const REGIONS = [
  { id: 'lang',  name: 'Làng Quê Yên Bình',  short: 'Làng Quê',  icon: '🌾',
    sky: ['#ffd9a0', '#fff3d6'], ground: '#7cb342', accent: '#e9a23b', deco: 'village', drum: 'que',
    desc: 'Đồng lúa, luỹ tre, tiếng sáo diều. Nhịp chậm rãi để làm quen.' },
  { id: 'cho',   name: 'Chợ Phiên Vùng Cao', short: 'Chợ Phiên', icon: '⛰️',
    sky: ['#9fd3ff', '#e8f6ff'], ground: '#5d8f3a', accent: '#d94f70', deco: 'highland', drum: 'cho',
    desc: 'Ruộng bậc thang, tiếng khèn gọi bạn, váy hoa rực rỡ.' },
  { id: 'hoi',   name: 'Lễ Hội Mùa Xuân',    short: 'Lễ Hội',    icon: '🏮',
    sky: ['#1b1440', '#4a1f5c'], ground: '#2a1636', accent: '#ff5d5d', deco: 'festival', drum: 'hoi',
    desc: 'Đèn lồng, pháo hoa, múa lân. Nhịp rộn ràng hơn hẳn!' },
  { id: 'kinh',  name: 'Kinh Thành Cố Đô',   short: 'Cố Đô',     icon: '🏯',
    sky: ['#3b2a6b', '#d98aa8'], ground: '#3a2547', accent: '#f2c14e', deco: 'palace', drum: 'cung',
    desc: 'Nhã nhạc cung đình, thuyền rồng trên sông trăng.' },
  { id: 'rung',  name: 'Núi Rừng Đại Ngàn',  short: 'Đại Ngàn',  icon: '🌳',
    sky: ['#0f3d2e', '#3f8f6b'], ground: '#123524', accent: '#9be564', deco: 'forest', drum: 'rung',
    desc: 'Cồng chiêng bên suối, thác reo, mưa rừng dồn dập.' },
  { id: 'den',   name: 'Đền Hùng Trống Đồng', short: 'Đền Hùng', icon: '🥁',
    sky: ['#1a0f08', '#5a3416'], ground: '#2b1a0c', accent: '#ffcf5a', deco: 'bronze', drum: 'den',
    desc: 'Hồi trống đồng hào hùng. Thử thách cuối cùng!' },
];

/* ---------------------------------------------------------------------
   3. 30 BÀI NHẠC — nhạc được sáng tác tự động từ các thông số này
   scale: thang âm ngũ cung (bac = điệu Bắc, nam = điệu Nam, xuan = vui tươi, oan = buồn)
   lead:  nhạc cụ chính (sao = sáo trúc, danbau = đàn bầu, tranh = đàn tranh, ken = kèn bầu)
   energy: 0..1, độ sôi động của tiết tấu
   --------------------------------------------------------------------- */
const SONGS = [
  // Vùng 1 — Làng Quê (dễ)
  { name: 'Thả Diều Đầu Làng',     bpm: 84,  scale: 'xuan', root: 67, lead: 'sao',    energy: 0.15 },
  { name: 'Gió Đồng Lúa Chín',     bpm: 88,  scale: 'bac',  root: 65, lead: 'tranh',  energy: 0.2 },
  { name: 'Trâu Về Chiều Tà',      bpm: 80,  scale: 'nam',  root: 62, lead: 'danbau', energy: 0.2 },
  { name: 'Bến Đò Nắng Mai',       bpm: 92,  scale: 'xuan', root: 69, lead: 'sao',    energy: 0.28 },
  { name: 'Ru Em Dưới Luỹ Tre',    bpm: 86,  scale: 'oan',  root: 64, lead: 'danbau', energy: 0.3 },
  // Vùng 2 — Chợ Phiên
  { name: 'Phiên Chợ Tinh Mơ',     bpm: 98,  scale: 'bac',  root: 67, lead: 'ken',    energy: 0.32 },
  { name: 'Khèn Gọi Bạn',          bpm: 102, scale: 'xuan', root: 64, lead: 'ken',    energy: 0.36 },
  { name: 'Váy Hoa Xuống Núi',     bpm: 104, scale: 'xuan', root: 69, lead: 'sao',    energy: 0.4 },
  { name: 'Ruộng Bậc Thang',       bpm: 96,  scale: 'nam',  root: 62, lead: 'tranh',  energy: 0.42 },
  { name: 'Đêm Lửa Bản Xa',        bpm: 110, scale: 'oan',  root: 64, lead: 'danbau', energy: 0.55 },
  // Vùng 3 — Lễ Hội
  { name: 'Đua Thuyền Rồng',       bpm: 116, scale: 'bac',  root: 67, lead: 'ken',    energy: 0.58 },
  { name: 'Múa Lân Đầu Năm',       bpm: 120, scale: 'xuan', root: 65, lead: 'sao',    energy: 0.62 },
  { name: 'Pháo Hoa Giao Thừa',    bpm: 124, scale: 'xuan', root: 69, lead: 'tranh',  energy: 0.66 },
  { name: 'Kéo Co Hội Làng',       bpm: 118, scale: 'nam',  root: 62, lead: 'ken',    energy: 0.64 },
  { name: 'Đánh Đu Ngày Xuân',     bpm: 128, scale: 'bac',  root: 64, lead: 'sao',    energy: 0.7 },
  // Vùng 4 — Cố Đô
  { name: 'Sông Hương Đêm Trăng',  bpm: 104, scale: 'oan',  root: 62, lead: 'danbau', energy: 0.6 },
  { name: 'Ngọ Môn Rộn Ràng',      bpm: 126, scale: 'bac',  root: 67, lead: 'ken',    energy: 0.7 },
  { name: 'Nhã Nhạc Cung Đình',    bpm: 112, scale: 'nam',  root: 65, lead: 'tranh',  energy: 0.68 },
  { name: 'Thuyền Rồng Ngự Giá',   bpm: 130, scale: 'xuan', root: 69, lead: 'sao',    energy: 0.74 },
  { name: 'Cửa Thành Bình Minh',   bpm: 134, scale: 'bac',  root: 64, lead: 'ken',    energy: 0.78 },
  // Vùng 5 — Đại Ngàn
  { name: 'Thác Bạc Reo Vang',     bpm: 136, scale: 'xuan', root: 67, lead: 'tranh',  energy: 0.78 },
  { name: 'Voi Rừng Trẩy Hội',     bpm: 128, scale: 'nam',  root: 62, lead: 'ken',    energy: 0.8 },
  { name: 'Chim Hót Đầu Non',      bpm: 142, scale: 'xuan', root: 72, lead: 'sao',    energy: 0.82 },
  { name: 'Mưa Rừng Tây Nguyên',   bpm: 146, scale: 'oan',  root: 64, lead: 'danbau', energy: 0.85 },
  { name: 'Cồng Chiêng Bên Suối',  bpm: 140, scale: 'bac',  root: 65, lead: 'tranh',  energy: 0.88 },
  // Vùng 6 — Đền Hùng
  { name: 'Mặt Trời Trống Đồng',   bpm: 148, scale: 'bac',  root: 64, lead: 'ken',    energy: 0.88 },
  { name: 'Lạc Hồng Bay Lên',      bpm: 152, scale: 'xuan', root: 69, lead: 'sao',    energy: 0.9 },
  { name: 'Bánh Chưng Bánh Dày',   bpm: 144, scale: 'nam',  root: 62, lead: 'tranh',  energy: 0.92 },
  { name: 'Hồi Trống Giữ Nước',    bpm: 158, scale: 'oan',  root: 64, lead: 'danbau', energy: 0.95 },
  { name: 'Hào Khí Văn Lang',      bpm: 164, scale: 'bac',  root: 67, lead: 'ken',    energy: 1.0 },
];
SONGS.forEach((s, i) => {
  s.idx = i;
  s.id = 's' + (i + 1);
  s.region = Math.floor(i / 5);
  s.seed = 1009 + i * 7919;
});

const DIFFS = ['de', 'thuong', 'kho'];
const DIFF_NAMES = { de: 'Dễ', thuong: 'Thường', kho: 'Khó' };
const LEAD_NAMES = { sao: 'Sáo trúc', danbau: 'Đàn bầu', tranh: 'Đàn tranh', ken: 'Kèn bầu' };

/* ---------------------------------------------------------------------
   4. CỬA HÀNG — đồ trang trí (không ảnh hưởng độ khó)
   --------------------------------------------------------------------- */
const SHOP = [
  // Mặt trống ở vạch đánh
  { id: 'd_ngoclu',  cat: 'drum', name: 'Trống đồng Ngọc Lũ', price: 0,    colors: ['#c98b3a', '#7a4b17', '#ffd98a'] },
  { id: 'd_com',     cat: 'drum', name: 'Trống cơm',          price: 300,  colors: ['#d8b07a', '#8a5a2b', '#fff1d0'] },
  { id: 'd_sen',     cat: 'drum', name: 'Trống hoa sen',      price: 600,  colors: ['#f48fb1', '#ad1457', '#ffe0ec'] },
  { id: 'd_ngoc',    cat: 'drum', name: 'Trống ngọc bích',    price: 900,  colors: ['#4dd0a1', '#0b6e4f', '#d8fff0'] },
  { id: 'd_rong',    cat: 'drum', name: 'Trống rồng đỏ',      price: 1300, colors: ['#ff5d5d', '#8b0000', '#ffd0a0'] },
  { id: 'd_vang',    cat: 'drum', name: 'Trống mặt trời vàng', price: 2000, colors: ['#ffd54a', '#b8860b', '#fffbe0'] },
  // Kiểu nốt
  { id: 'n_dong',    cat: 'note', name: 'Nốt đồng tròn',      price: 0 },
  { id: 'n_sen',     cat: 'note', name: 'Nốt hoa sen',        price: 250 },
  { id: 'n_sao',     cat: 'note', name: 'Nốt ngôi sao',       price: 450 },
  { id: 'n_banh',    cat: 'note', name: 'Nốt bánh chưng',     price: 700 },
  { id: 'n_long',    cat: 'note', name: 'Nốt đèn lồng',       price: 1000 },
  { id: 'n_ca',      cat: 'note', name: 'Nốt cá chép',        price: 1500 },
  // Hiệu ứng khi đánh trúng
  { id: 'f_song',    cat: 'fx',   name: 'Vòng sóng',          price: 0 },
  { id: 'f_phao',    cat: 'fx',   name: 'Pháo hoa',           price: 350 },
  { id: 'f_dao',     cat: 'fx',   name: 'Cánh hoa đào',       price: 650 },
  { id: 'f_set',     cat: 'fx',   name: 'Tia sét',            price: 950 },
  { id: 'f_dom',     cat: 'fx',   name: 'Đom đóm',            price: 1300 },
  // Tiếng gõ khi chạm
  { id: 'h_mo',      cat: 'hit',  name: 'Tiếng mõ',           price: 0 },
  { id: 'h_phach',   cat: 'hit',  name: 'Phách tre',          price: 200 },
  { id: 'h_trong',   cat: 'hit',  name: 'Trống con',          price: 400 },
  { id: 'h_tat',     cat: 'hit',  name: 'Tắt tiếng gõ',       price: 0 },
];
const SHOP_CATS = { drum: 'Mặt trống', note: 'Kiểu nốt', fx: 'Hiệu ứng', hit: 'Tiếng gõ' };

/* ---------------------------------------------------------------------
   5. NHIỆM VỤ — v(st) trả về giá trị hiện tại; đạt goal thì nhận thưởng
   st = thống kê tổng hợp (xem Logic.summaryStats)
   --------------------------------------------------------------------- */
const MISSIONS = [
  { id: 'm1',  name: 'Hồi trống đầu tiên',       desc: 'Chơi 1 bài bất kỳ',               goal: 1,     v: s => s.plays,        reward: 50 },
  { id: 'm2',  name: 'Bé tập gõ',                desc: 'Qua 3 bài khác nhau',             goal: 3,     v: s => s.clearsUnique, reward: 80 },
  { id: 'm3',  name: 'Tay trống khá',            desc: 'Đạt hạng A lần đầu',              goal: 1,     v: s => s.aCount,       reward: 100 },
  { id: 'm4',  name: 'Tay trống giỏi',           desc: 'Đạt hạng S lần đầu',              goal: 1,     v: s => s.sCount,       reward: 200 },
  { id: 'm5',  name: 'Liên hoàn 50',             desc: 'Đạt liên hoàn 50 nốt',            goal: 50,    v: s => s.maxCombo,     reward: 80 },
  { id: 'm6',  name: 'Liên hoàn 150',            desc: 'Đạt liên hoàn 150 nốt',           goal: 150,   v: s => s.maxCombo,     reward: 150 },
  { id: 'm7',  name: 'Liên hoàn 300',            desc: 'Đạt liên hoàn 300 nốt',           goal: 300,   v: s => s.maxCombo,     reward: 350 },
  { id: 'm8',  name: 'Không sót nốt nào',        desc: 'Toàn liên hoàn 1 bài',            goal: 1,     v: s => s.fcCount,      reward: 150 },
  { id: 'm9',  name: 'Năm lần trọn vẹn',         desc: 'Toàn liên hoàn 5 lần',            goal: 5,     v: s => s.fcCount,      reward: 400 },
  { id: 'm10', name: 'Hoàn hảo tuyệt đối',       desc: 'Mọi nốt đều Hoàn hảo trong 1 bài', goal: 1,    v: s => s.apCount,      reward: 500 },
  { id: 'm11', name: 'Lên chợ phiên',            desc: 'Mở vùng Chợ Phiên',               goal: 2,     v: s => s.regions,      reward: 100 },
  { id: 'm12', name: 'Đi trẩy hội',              desc: 'Mở vùng Lễ Hội',                  goal: 3,     v: s => s.regions,      reward: 150 },
  { id: 'm13', name: 'Về kinh thành',            desc: 'Mở vùng Cố Đô',                   goal: 4,     v: s => s.regions,      reward: 200 },
  { id: 'm14', name: 'Vào đại ngàn',             desc: 'Mở vùng Đại Ngàn',                goal: 5,     v: s => s.regions,      reward: 250 },
  { id: 'm15', name: 'Về Đất Tổ',                desc: 'Mở vùng Đền Hùng',                goal: 6,     v: s => s.regions,      reward: 300 },
  { id: 'm16', name: 'Hào khí Văn Lang',         desc: 'Qua bài cuối ở mức Khó',          goal: 1,     v: s => s.lastKho,      reward: 1000 },
  { id: 'm17', name: 'Không ngại khó',           desc: 'Qua 5 bài ở mức Khó',             goal: 5,     v: s => s.clearsKho,    reward: 250 },
  { id: 'm18', name: 'Bậc thầy trống',           desc: 'Qua 15 bài ở mức Khó',            goal: 15,    v: s => s.clearsKho,    reward: 600 },
  { id: 'm19', name: 'Rổ sao nhỏ',               desc: 'Thu 30 sao',                      goal: 30,    v: s => s.stars,        reward: 150 },
  { id: 'm20', name: 'Rổ sao lớn',               desc: 'Thu 90 sao',                      goal: 90,    v: s => s.stars,        reward: 400 },
  { id: 'm21', name: 'Trời sao',                 desc: 'Thu 180 sao',                     goal: 180,   v: s => s.stars,        reward: 800 },
  { id: 'm22', name: 'Nghìn hồi trống',          desc: 'Gõ trúng 1.000 nốt',              goal: 1000,  v: s => s.hits,         reward: 100 },
  { id: 'm23', name: 'Vạn hồi trống',            desc: 'Gõ trúng 10.000 nốt',             goal: 10000, v: s => s.hits,         reward: 500 },
  { id: 'm24', name: 'Đôi tay vàng',             desc: 'Có 2.000 nốt Hoàn hảo',           goal: 2000,  v: s => s.perfects,     reward: 300 },
  { id: 'm25', name: 'Giữ nhịp bền bỉ',          desc: 'Giữ trọn 100 nốt dài',            goal: 100,   v: s => s.holdsDone,    reward: 200 },
  { id: 'm26', name: 'Cả nhà cùng chơi',         desc: 'Chơi Đấu đôi 1 lần',              goal: 1,     v: s => s.duoPlays,     reward: 100 },
  { id: 'm27', name: 'Đội trống gia đình',       desc: 'Chơi Đấu đôi 5 lần',              goal: 5,     v: s => s.duoPlays,     reward: 250 },
  { id: 'm28', name: 'Liên khúc đầu tiên',       desc: 'Thắng 1 Liên khúc',               goal: 1,     v: s => s.medleyWins,   reward: 300 },
  { id: 'm29', name: 'Nghệ nhân liên khúc',      desc: 'Thắng 4 Liên khúc',               goal: 4,     v: s => s.medleyWins,   reward: 700 },
  { id: 'm30', name: 'Sắm sửa',                  desc: 'Mua 5 món ở Cửa hàng',            goal: 5,     v: s => s.itemsBought,  reward: 200 },
];

if (typeof module !== 'undefined') {
  module.exports = { BALANCE, REGIONS, SONGS, DIFFS, DIFF_NAMES, LEAD_NAMES, SHOP, SHOP_CATS, MISSIONS };
}
