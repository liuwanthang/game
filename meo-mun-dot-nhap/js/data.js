/*
 * MÈO MUN ĐỘT NHẬP - DỮ LIỆU (tên vùng, kẻ canh, kỹ năng, đồ trang trí, lời hướng dẫn)
 */
(function (root) {
  'use strict';

  // ---------- 5 khu vực, mỗi khu 12 màn (màn 12 là màn trùm) ----------
  const ZONES = [
    { id: 1, name: 'Nhà Bà Tư', sub: 'Căn nhà gỗ ven sông, chậu cây khắp nơi', boss: 'Bà Tư Khó Tính',
      floor: ['#a36d42', '#966339'], wall: ['#4e3524', '#c9ab7e', '#8a6c48'], sky: ['#1b2348', '#3a3d75'], hide: 'chậu cây', accent: '#ffcf6b' },
    { id: 2, name: 'Chợ Đêm', sub: 'Đèn lồng, quầy hàng và những thúng tre', boss: 'Chú Ba Chủ Sạp',
      floor: ['#5b5a63', '#4e4d56'], wall: ['#8e3a2a', '#b5523b', '#6a2a1c'], sky: ['#2a1640', '#6b2a52'], hide: 'thúng tre', accent: '#ff7a59' },
    { id: 3, name: 'Bến Cá', sub: 'Cầu gỗ, kênh nước và thùng hàng', boss: 'Ông Năm Gác Bến',
      floor: ['#86704f', '#78633f'], wall: ['#4f5d66', '#7a8b94', '#4a5860'], sky: ['#0f2a3f', '#245a73'], hide: 'đống lưới', accent: '#7fe0ff' },
    { id: 4, name: 'Tàu Cá Đêm', sub: 'Boong tàu ướt trơn, ống chui bí mật', boss: 'Thuyền Trưởng Râu Đỏ',
      floor: ['#9a6b3f', '#8a5e35'], wall: ['#8e9aa6', '#e2e6ea', '#a8b2bc'], sky: ['#091a33', '#1b3d6b'], hide: 'cuộn dây thừng', accent: '#9fd0ff' },
    { id: 5, name: 'Dinh Bá Hộ', sub: 'Dinh thự sang trọng, rô-bốt tuần tra', boss: 'Ông Bá Hộ Mắt Cú',
      floor: ['#d8cdb8', '#bfb39c'], wall: ['#4b3163', '#7d5a9c', '#4b3163'], sky: ['#1a0f2e', '#4a2a6b'], hide: 'bụi hoa', accent: '#ffd76b' },
  ];

  const LEVEL_NAMES = [
    'Bữa Sáng Của Mun', 'Bác Bảo Vệ Đi Tuần', 'Chó Mực Ngủ Gật', 'Meo Một Tiếng', 'Hành Lang Dài', 'Bếp Nhà Bà Tư',
    'Gác Xép Bụi Bặm', 'Hai Chú Chó Canh', 'Lối Ra Cửa Sổ', 'Phòng Khách Lớn', 'Ba Bác Bảo Vệ', 'Trùm: Bà Tư Khó Tính',
    'Nhảy Qua Quầy Hàng', 'Dãy Sạp Vải', 'Đèn Rọi Chợ Đêm', 'Gặm Dây Đèn', 'Thúng Tre Bí Mật', 'Thằng Tí Chạy Nhanh',
    'Ngõ Đèn Lồng', 'Chợ Cá Lúc Nửa Đêm', 'Hai Đứa Trẻ Tinh Mắt', 'Sạp Hải Sản', 'Mê Cung Gánh Hàng', 'Trùm: Chú Ba Chủ Sạp',
    'Thùng Hàng Trôi Sông', 'Cầu Gỗ Cũ', 'Ngỗng Trắng Canh Bến', 'Kho Lưới', 'Cuộn Len Thần Kỳ', 'Bầy Ngỗng Ồn Ào',
    'Kho Đông Lạnh', 'Bến Thuyền Thúng', 'Lưới Giăng Khắp Nơi', 'Hai Khoang Cá', 'Đêm Trăng Trên Bến', 'Trùm: Ông Năm Gác Bến',
    'Boong Tàu Trơn Trượt', 'Mưa Trên Boong', 'Ống Chui Bí Mật', 'Khoang Máy', 'Đứng Hình Như Tượng', 'Khoang Hàng Ướt',
    'Hai Ống Chui', 'Sóng Lớn', 'Phòng Chỉ Huy', 'Kho Cá Ngừ', 'Đuôi Tàu', 'Trùm: Thuyền Trưởng Râu Đỏ',
    'Rô-bốt Hút Bụi', 'Phòng Tranh', 'Thư Viện Cổ', 'Vườn Ngỗng', 'Hầm Rượu', 'Hai Rô-bốt Bận Rộn',
    'Phòng Ăn Sang Trọng', 'Hành Lang Gương', 'Phòng Ngủ Bá Hộ', 'Sân Thượng', 'Kho Báu Cá Vàng', 'Trùm: Ông Bá Hộ Mắt Cú',
  ];

  // ---------- Kẻ canh ----------
  const GUARDS = {
    bv: { name: 'Bác Bảo Vệ', info: 'Đi tuần theo đường cố định, soi đèn pin thẳng phía trước 4 ô. Nghe tiếng meo sẽ quay lại nhìn.' },
    quay: { name: 'Chú Gác Cổng', info: 'Đứng yên một chỗ, quay đầu theo nhịp, nhìn xa 3 ô.' },
    cho: { name: 'Chó Mực', info: 'Ngủ rồi thức theo nhịp. Khi thức, đánh hơi 8 ô xung quanh: nấp trong bụi cũng không thoát!' },
    den: { name: 'Đèn Rọi', info: 'Chiếu rất xa (5 ô), không bị tiếng meo đánh lừa. Đến sát bên và dùng Gặm Dây để tắt.' },
    ti: { name: 'Thằng Tí', info: 'Chạy 2 ô mỗi lượt nhưng chỉ nhìn gần 2 ô.' },
    ngong: { name: 'Ngỗng Trắng', info: 'Mắt ở hai bên đầu nên nhìn sang trái và phải 2 ô, phía trước chỉ 1 ô.' },
    robot: { name: 'Rô-bốt Hút Bụi', info: 'Không có mắt, chạy thẳng tới khi đụng vật cản thì rẽ phải. Bị nó chạm vào là lộ!' },
    boss: { name: 'Trùm', info: 'Soi một chùm sáng rộng 3 ô, xa 4 ô. Tiếng meo chỉ làm trùm đứng lại 1 lượt.' },
  };

  // ---------- Kỹ năng ----------
  const SKILLS = {
    meo: { name: 'Kêu Meo', key: 'M', icon: '♪', info: 'Kẻ canh trong vòng 4 ô quay về phía Mun và đứng im 2 lượt. Nhớ nấp trước khi kêu!' },
    nhay: { name: 'Nhảy Xa', key: 'J', icon: '⤴', info: 'Nhảy 2 ô theo một hướng, vượt qua quầy hàng, kênh nước hẹp, thùng hay bụi cây.' },
    gam: { name: 'Gặm Dây', key: 'G', icon: '✂', info: 'Đứng sát bên Đèn Rọi để gặm đứt dây, đèn tắt luôn.' },
    push: { name: 'Đẩy Thùng', key: '', icon: '▣', info: 'Đi vào thùng gỗ để đẩy nó. Thùng che tầm nhìn, chặn đường kẻ canh, rơi xuống nước thành cầu.' },
    len: { name: 'Lăn Len', key: 'Y', icon: '◎', info: 'Đặt cuộn len vào ô bên cạnh. Kẻ canh nào giẫm phải sẽ rối len, đứng im và không nhìn được 3 lượt.' },
    dung: { name: 'Đứng Hình', key: 'P', icon: '❄', info: 'Mun đứng im như bức tượng mèo trong 1 lượt: không ai nhìn thấy (nhưng chó vẫn ngửi ra).' },
  };

  // ---------- Hướng dẫn khi gặp lần đầu ----------
  const TUTORIAL = {
    basic: { title: 'Chào Mun!', text: 'Lấy cá lớn rồi mang về ổ. Mỗi lần Mun đi 1 bước, kẻ canh cũng đi 1 bước. Ô sáng vàng đỏ là nơi họ đang nhìn: đừng bước vào! Viền nét đứt là chỗ họ sẽ nhìn ở lượt sau.' },
    bush: { title: 'Chỗ nấp', text: 'Đứng trong chậu cây, thúng, đống lưới... thì không ai nhìn thấy Mun. Nhưng đừng để họ giẫm trúng!' },
    exit: { title: 'Lối ra khác', text: 'Màn này lối ra (cửa sổ có rèm) ở chỗ khác. Lấy cá rồi chạy tới đó.' },
    fish2: { title: 'Hai con cá lớn', text: 'Phải lấy đủ cả hai con cá lớn mới về được.' },
    collar: { title: 'Vòng cổ', text: 'Có một chiếc vòng cổ giấu trong màn. Nhặt rồi về ổ để thêm vào Tủ Đồ.' },
    water: { title: 'Kênh nước', text: 'Mèo không bơi được. Nhảy qua kênh hẹp hoặc đẩy thùng xuống nước làm cầu.' },
    fence: { title: 'Quầy hàng thấp', text: 'Không đi qua được nhưng không che tầm nhìn. Dùng Nhảy Xa để vượt qua.' },
    slip: { title: 'Sàn ướt', text: 'Bước lên vũng nước là Mun trượt thẳng tới khi gặp chỗ khô hoặc vật cản.' },
    pipe: { title: 'Ống chui', text: 'Bước vào miệng ống là chui ra ở miệng ống cùng số.' },
  };

  // ---------- Tủ đồ ----------
  // Vòng cổ: mỗi màn có vòng cổ sẽ mở khoá một chiếc theo thứ tự
  const COLLARS = [
    ['Vòng Đỏ', '#e84a4a'], ['Vòng Xanh Lá', '#4ac25a'], ['Vòng Xanh Dương', '#4a8ae8'], ['Vòng Vàng', '#f2c94c'],
    ['Vòng Tím', '#9b59d6'], ['Vòng Hồng', '#ff7eb6'], ['Vòng Cam', '#ff9a3c'], ['Vòng Bạc', '#c9d1d9'],
    ['Vòng Ngọc', '#2ad1b8'], ['Vòng Sọc Kẹo', '#ff5a7a'], ['Vòng Hoa Sen', '#ffb3d1'], ['Vòng Lá Tre', '#7ccf5a'],
    ['Vòng Biển', '#2a9df4'], ['Vòng San Hô', '#ff7f6b'], ['Vòng Sóng', '#5ec8f2'], ['Vòng Ngọc Trai', '#f3efe2'],
    ['Vòng Đêm', '#3a3f8f'], ['Vòng Sao', '#ffe066'], ['Vòng Mây', '#e6eefc'], ['Vòng Cầu Vồng', 'rainbow'],
    ['Vòng Hổ Phách', '#e0a030'], ['Vòng Ruby', '#c2185b'], ['Vòng Lục Bảo', '#1b9e5a'], ['Vòng Sapphire', '#1f4fd1'],
    ['Vòng Hoàng Gia', '#b28dff'], ['Vòng Lửa', '#ff5a1f'], ['Vòng Vàng Ròng', '#ffd700'],
  ];
  // Mũ: mua bằng cá nhỏ
  const HATS = [
    { id: 'none', name: 'Không đội', price: 0 },
    { id: 'nonla', name: 'Nón Lá', price: 15 },
    { id: 'no', name: 'Nơ Hồng', price: 20 },
    { id: 'ninja', name: 'Khăn Ninja', price: 30 },
    { id: 'thamtu', name: 'Mũ Thám Tử', price: 45 },
    { id: 'phuthuy', name: 'Mũ Phù Thuỷ', price: 60 },
    { id: 'vuongmien', name: 'Vương Miện', price: 90 },
  ];

  // Phần thưởng cá nhỏ (tiền trong game)
  const REWARD = { PER_SMALL_FISH: 2, STAR1: 3, STAR2: 2, STAR3: 3 };

  const API = { ZONES, LEVEL_NAMES, GUARDS, SKILLS, TUTORIAL, COLLARS, HATS, REWARD };
  root.MeoData = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
