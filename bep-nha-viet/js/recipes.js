/* =========================================================================
   BẾP NHÀ VIỆT – recipes.js
   50 MÓN ĂN + 12 MÂM CƠM. Mỗi món là danh sách bước, viết bằng các hàm
   dựng bước ngắn gọn bên dưới (rua, thai, bam, phi, nau…).
   Thời gian "real" của mỗi bước là thời gian nấu THẬT (giây), dùng cho
   đồng hồ bếp và phần công thức để nấu ngoài đời.
   Vị trí: 'b0' bếp trái, 'b1' bếp phải, 'bowl' tô trộn, 'plate' đĩa/tô ăn,
   'tray' rổ/khay sơ chế.
   ========================================================================= */
(function () {
  'use strict';
  var G = (typeof window !== 'undefined' ? window : globalThis).BNV;
  var N = G.N;

  function L(ids) {
    var a = ids.map(N);
    if (a.length <= 1) return a.join('');
    return a.slice(0, -1).join(', ') + ' và ' + a[a.length - 1];
  }
  function X(o, d) { o = o || {}; for (var k in d) if (o[k] === undefined) o[k] = d[k]; return o; }

  /* ---------- CÁC HÀM DỰNG BƯỚC ---------- */
  // Rửa (kỳ cọ dưới vòi nước). o.muoi: rửa với muối
  function rua(id, o) { o = o || {}; return X(o, { type: 'wash', ing: id, salt: !!o.muoi, real: 90,
    text: 'Rửa ' + N(id) + (o.muoi ? ' với muối cho sạch, khử mùi' : ' thật sạch') }); }
  // Vo gạo / đãi đậu
  function vo(id, o) { return rua(id, X(o, { text: 'Vo sạch ' + N(id) + ', chắt bỏ nước đục', real: 60 })); }
  // Chờ (ngâm, ướp, để nguội…) – tua nhanh
  function doi(phut, text, o) { return X(o, { type: 'wait', real: phut * 60, text: text }); }
  function ngam(id, phut, voi, o) { return X(o, { type: 'wait', ing: id, station: 'bowl', real: phut * 60,
    text: 'Ngâm ' + N(id) + ' trong ' + (voi || 'nước') + ' ' + fmtPhut(phut) }); }
  // Gọt / bóc vỏ
  function got(id, n, o) { var b = G.ING[id].s === 'bulb' || G.ING[id].s === 'shrimp';
    return X(o, { type: 'peel', ing: id, n: n || 5, real: 60, text: (b ? 'Bóc vỏ ' : 'Gọt vỏ ') + N(id) }); }
  // Thái / cắt (vuốt dao theo vạch)
  function thai(id, n, kieu, o) { return X(o, { type: 'slice', ing: id, n: n || 6, kieu: kieu || 'lát mỏng', real: 15 * (n || 6),
    text: 'Thái ' + N(id) + ' ' + (kieu || 'lát mỏng') }); }
  function cat(id, n, kieu, o) { return thai(id, n, kieu, X(o, { text: 'Cắt ' + N(id) + ' ' + (kieu || 'khúc') })); }
  // Chặt (chạm dao phay vào vạch)
  function chat(id, n, kieu, o) { return X(o, { type: 'slice', mode: 'chop', ing: id, n: n || 5, kieu: kieu || 'miếng vừa ăn',
    real: 25 * (n || 5), text: 'Chặt ' + N(id) + ' ' + (kieu || 'miếng vừa ăn') }); }
  // Băm nhỏ (gõ liên tục)
  function bam(id, n, o) { return X(o, { type: 'mince', ing: id, n: n || 22, real: 90, text: 'Băm nhỏ ' + N(id) }); }
  // Đập dập (canh lực)
  function dap(id, n, o) { return X(o, { type: 'smash', ing: id, n: n || 1, real: 10 * (n || 1), text: 'Đập dập ' + N(id) }); }
  function dapTrung(n, vao, o) { return X(o, { type: 'smash', ing: 'trung', crack: true, into: vao, n: n, real: 12 * n,
    text: 'Đập ' + n + ' quả trứng vào {' + vao + '}' }); }
  // Ướp: chọn đúng lọ gia vị, bóp đều, chờ ngấm
  function uop(id, spices, phut, o) { return X(o, { type: 'marinate', ing: id, spices: spices, wait: (phut || 0) * 60,
    real: 60 + (phut || 0) * 60, text: 'Ướp ' + N(id) + ' với ' + L(spices) + (phut ? ', để ' + fmtPhut(phut) + ' cho ngấm' : '') }); }
  // Nêm / rót: giữ để rót, thả tay đúng vạch. items: [[id, 'lượng'], …]
  function nem(items, vao, o) { var it = items.map(function (a) { return { ing: a[0], amt: a[1] }; });
    return X(o, { type: 'pour', items: it, into: vao, real: 12 * it.length,
      text: (it.length === 1 && G.ING[it[0].ing].k === 'liquid' && /nước|dầu/.test(N(it[0].ing)) ? 'Cho ' : 'Nêm ') +
        it.map(function (x) { return x.amt + ' ' + N(x.ing); }).join(', ') + ' vào {' + vao + '}' }); }
  function do_(id, amt, vao, o) { return nem([[id, amt]], vao, X(o, { text: 'Cho ' + amt + ' ' + N(id) + ' vào {' + vao + '}' })); }
  // Bắc nồi/chảo lên bếp và bật lửa
  function bac(v, b, heat, o) { return X(o, { type: 'stove', vessel: v, burner: b, heat: heat, real: 20,
    text: 'Bắc ' + G.VESSEL[v].n + ' lên bếp ' + (b ? 'phải' : 'trái') + ', bật lửa ' + G.HEAT[heat] }); }
  // Chỉnh lửa / tắt bếp
  function lua(b, heat, o) { return X(o, { type: 'stove', burner: b, heat: heat, real: 5,
    text: heat ? 'Chỉnh lửa ' + G.HEAT[heat] : 'Tắt bếp' }); }
  // Phi thơm (canh màu vàng)
  function phi(id, b, o) { return X(o, { type: 'fry', ing: id, burner: b, sides: 1, verb: 'phi', real: 60,
    text: 'Phi ' + N(id) + ' đến khi vàng thơm' }); }
  // Chiên / rán / áp chảo / nướng (canh màu, bấm Lật)
  function chien(id, b, sides, phut, o) { return X(o, { type: 'fry', ing: id, burner: b, sides: sides || 2, real: (phut || 5) * 60,
    text: 'Chiên ' + N(id) + ' vàng đều ' + ((sides || 2) > 1 ? 'hai mặt' : '') }); }
  // Xào / đảo / rang (đảo liên tục để không cháy)
  function xao(ids, b, phut, o) { return X(o, { type: 'stir', ings: ids, burner: b, real: (phut || 3) * 60,
    text: 'Xào ' + L(ids) + ' trên lửa lớn, đảo đều tay' }); }
  function khuay(b, phut, text, o) { return X(o, { type: 'stir', ings: [], burner: b, tool: 'muoi', real: phut * 60, text: text }); }
  // Nấu lâu: Đun sôi, Luộc, Ninh, Hầm, Kho, Hấp, Nấu, Om – tua nhanh + xử lý sự cố
  function nau(verb, b, phut, o) {
    var pool = { 'Đun sôi': ['boil'], 'Luộc': ['foam', 'boil'], 'Ninh': ['foam', 'boil', 'dry'], 'Hầm': ['foam', 'boil', 'dry'],
      'Kho': ['flip', 'dry', 'boil'], 'Hấp': ['dry'], 'Nấu': ['stir', 'boil'], 'Om': ['flip', 'dry'], 'Trụng': ['boil'], 'Rim': ['flip', 'dry'] }[verb] || ['boil'];
    return X(o, { type: 'simmer', verb: verb, burner: b, real: phut * 60, pool: pool, ev: [],
      text: verb + ' ' + fmtPhut(phut) }); }
  // Cho nguyên liệu vào (kéo thả)
  function cho(ids, vao, o) { return X(o, { type: 'add', ings: ids, into: vao, real: 10 * ids.length,
    text: 'Cho ' + L(ids) + ' vào {' + vao + '}' }); }
  // Trộn / đánh / khuấy trong tô
  function tron(vao, n, o) { return X(o, { type: 'mix', into: vao || 'bowl', n: n || 3, real: 60, text: 'Trộn đều' }); }
  // Múc / vớt / bày ra
  function muc(tu, den, o) { return X(o, { type: 'transfer', from: tu, to: den, n: 3, real: 45,
    text: (den === 'tray' ? 'Vớt ra rổ' : 'Múc ra {' + den + '}') }); }
  // Rắc / trang trí
  function rac(ids, n, o) { return X(o, { type: 'garnish', ings: ids, n: n || 5, real: 30, text: 'Rắc ' + L(ids) + ' lên trên' }); }
  // Cuốn / gói (vuốt theo mũi tên)
  function cuon(n, res, o) { return X(o, { type: 'roll', n: n || 2, result: res, seq: ['up', 'left', 'right', 'up'], real: 50 * (n || 2),
    text: 'Cuốn ' + n + ' ' + N(res) + ' thật chặt tay' }); }

  function fmtPhut(p) { if (p >= 60) { var h = Math.floor(p / 60), m = p % 60; return h + ' giờ' + (m ? ' ' + m + ' phút' : ''); } return p + ' phút'; }
  G.fmtPhut = fmtPhut;

  /* ---------- DANH SÁCH MÓN ---------- */
  var R = [];
  function M(o) { R.push(o); }

  /* ============================== BỮA SÁNG ============================== */
  M({ id: 'banh-mi-op-la', name: 'Bánh mì trứng ốp la', meal: 'sang', tier: 1, icon: '🍳', serve: 'dia', serves: 1,
    desc: 'Bữa sáng nhanh gọn: trứng ốp la viền giòn, lòng đỏ lòng đào, ăn cùng bánh mì nóng và pate.',
    ing: [['trung', '2 quả'], ['banhmi', '1 ổ'], ['pate', '2 thìa canh'], ['dualeo', '1/2 quả'], ['hanhla', '1 nhánh'], ['dau', '1 thìa canh'], ['nuoctuong', '1 thìa cà phê'], ['tieu', '1 chút'], ['tuongot', 'tuỳ thích']],
    tips: ['Chảo phải nóng dầu rồi mới đập trứng thì viền trứng mới giòn.', 'Muốn lòng đỏ chín tới, đậy nắp 30 giây cuối.'],
    steps: [
      rua('hanhla'), thai('hanhla', 5, 'nhỏ'), rua('dualeo'), thai('dualeo', 6, 'lát xéo'),
      bac('chao', 0, 2), do_('dau', '1 thìa canh', 'b0'), dapTrung(2, 'b0'),
      chien('trung', 0, 1, 3, { text: 'Chiên trứng đến khi lòng trắng se lại, viền vàng giòn' }),
      nem([['nuoctuong', '1 thìa cà phê'], ['tieu', '1 chút']], 'b0'), lua(0, 0),
      muc('b0', 'plate', { text: 'Xúc trứng ra đĩa' }),
      cho(['banhmi', 'pate', 'dualeo'], 'plate', { text: 'Xếp bánh mì, pate và dưa leo ra đĩa' }),
      rac(['hanhla', 'tieu'], 4)
    ] });

  M({ id: 'chao-ga', name: 'Cháo gà', meal: 'sang', tier: 1, icon: '🥣', serve: 'to', serves: 3,
    desc: 'Cháo gà ta nấu từ nước luộc gà, gạo nở bung, thơm gừng và hành.',
    ing: [['ga', '1/2 con (~700 g)'], ['gao', '120 g'], ['gung', '1 củ nhỏ'], ['hanhtim', '2 củ'], ['hanhla', '2 nhánh'], ['nuoc', '2 lít'], ['muoi', '1 thìa cà phê'], ['nuocmam', '1 thìa canh'], ['tieu', '1/2 thìa cà phê']],
    tips: ['Rang sơ gạo trước khi nấu thì cháo thơm và nhanh nhừ hơn.', 'Luộc gà bằng nước lạnh, lửa vừa để thịt không bị nứt da.'],
    steps: [
      rua('ga', { muoi: 1 }), vo('gao'), dap('gung'),
      bac('noilon', 0, 3), do_('nuoc', '2 lít', 'b0'), cho(['ga', 'gung'], 'b0'),
      nau('Luộc', 0, 30, { ev: ['foam'], text: 'Luộc gà 30 phút, hớt bọt cho nước trong' }),
      muc('b0', 'tray', { only: ['ga'], text: 'Vớt gà ra, để nguội rồi xé phay' }),
      cho(['gao'], 'b0'), lua(0, 1),
      nau('Nấu', 0, 30, { ev: ['stir'], text: 'Nấu cháo lửa nhỏ 30 phút, thỉnh thoảng khuấy để không dính đáy' }),
      got('hanhtim'), thai('hanhtim', 5), thai('hanhla', 6, 'nhỏ'),
      nem([['muoi', '1 thìa cà phê'], ['nuocmam', '1 thìa canh']], 'b0'), lua(0, 0),
      muc('b0', 'plate', { text: 'Múc cháo ra tô' }), cho(['ga'], 'plate', { text: 'Xếp thịt gà xé lên trên' }),
      rac(['hanhla', 'tieu'], 5)
    ] });

  M({ id: 'mien-ga', name: 'Miến gà', meal: 'sang', tier: 1, icon: '🍜', serve: 'to', serves: 3,
    desc: 'Nước dùng gà ngọt thanh, sợi miến dai, thêm hành phi thơm lừng.',
    ing: [['ga', '1/2 con'], ['mien', '200 g'], ['moc', '5 tai'], ['hanhtim', '3 củ'], ['hanhla', '2 nhánh'], ['rauthom', '1 nắm'], ['nuoc', '2 lít'], ['dau', '1 thìa canh'], ['muoi', '1 thìa cà phê'], ['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê'], ['tieu', '1 chút']],
    tips: ['Ngâm miến bằng nước ấm 10 phút, không ngâm lâu kẻo nát.', 'Trụng miến ngay trước khi ăn, không thả cả nồi.'],
    steps: [
      rua('ga', { muoi: 1 }), bac('noilon', 0, 3), do_('nuoc', '2 lít', 'b0'), cho(['ga'], 'b0'),
      nau('Luộc', 0, 25, { ev: ['foam'], text: 'Luộc gà 25 phút, hớt bọt' }),
      muc('b0', 'tray', { only: ['ga'], text: 'Vớt gà ra, xé sợi' }),
      ngam('mien', 10, 'nước ấm'), ngam('moc', 15, 'nước ấm'), thai('moc', 5, 'sợi'),
      got('hanhtim'), thai('hanhtim', 5),
      bac('chao', 1, 2), do_('dau', '1 thìa canh', 'b1'), phi('hanhtim', 1),
      muc('b1', 'b0', { text: 'Trút hành phi vào nồi nước dùng' }), lua(1, 0),
      nem([['muoi', '1 thìa cà phê'], ['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê']], 'b0'),
      cho(['mien', 'moc'], 'b0'), nau('Trụng', 0, 2, { text: 'Trụng miến và mộc nhĩ 2 phút' }), lua(0, 0),
      muc('b0', 'plate'), cho(['ga'], 'plate', { text: 'Xếp gà xé lên tô miến' }), rac(['hanhla', 'rauthom', 'tieu'], 5)
    ] });

  M({ id: 'xoi-xeo', name: 'Xôi xéo', meal: 'sang', tier: 2, icon: '🍚', serve: 'dia', serves: 3,
    desc: 'Xôi nếp dẻo vàng nghệ, phủ đậu xanh nghiền và hành phi giòn kiểu Hà Nội.',
    ing: [['gaonep', '500 g'], ['dauxanh', '150 g'], ['hanhtim', '6 củ'], ['dau', '100 ml'], ['muoi', '1 thìa cà phê'], ['duong', '1 thìa canh'], ['nuoc', '1 lít']],
    tips: ['Ngâm nếp ít nhất 4 tiếng (tốt nhất qua đêm) để xôi dẻo.', 'Phi hành bằng lửa vừa, vớt ra khi vừa vàng vì hành còn sẫm thêm khi để nguội.'],
    steps: [
      vo('gaonep'), ngam('gaonep', 240, 'nước pha chút muối'), vo('dauxanh'), ngam('dauxanh', 120, 'nước ấm'),
      bac('xuhap', 0, 3), do_('nuoc', '1 lít', 'b0', { text: 'Đổ 1 lít nước vào nồi dưới xửng' }), cho(['dauxanh'], 'b0'),
      nau('Hấp', 0, 30, { text: 'Hấp đậu xanh 30 phút đến khi bở' }), muc('b0', 'bowl', { text: 'Cho đậu ra tô' }),
      bam('dauxanh', 26, { text: 'Nghiền nhuyễn đậu xanh' }), nem([['muoi', '1/2 thìa cà phê']], 'bowl'),
      cho(['gaonep'], 'b0'), nau('Hấp', 0, 35, { ev: ['dry'], text: 'Hấp xôi 35 phút, giữa chừng xới đều và rưới chút nước' }),
      got('hanhtim'), thai('hanhtim', 8, 'lát thật mỏng'),
      bac('chao', 1, 2), do_('dau', '100 ml', 'b1'), phi('hanhtim', 1, { text: 'Phi hành thật vàng giòn' }), lua(1, 0), lua(0, 0),
      muc('b0', 'plate', { text: 'Xới xôi ra đĩa' }), cho(['dauxanh'], 'plate', { text: 'Rải đậu xanh nghiền lên xôi' }),
      muc('b1', 'plate', { text: 'Rưới mỡ hành phi lên trên' })
    ] });

  M({ id: 'banh-mi-chao', name: 'Bánh mì chảo', meal: 'sang', tier: 2, icon: '🍳', serve: 'dia', serves: 1,
    desc: 'Chảo gang nóng xèo xèo với trứng, pate, xúc xích, chả và sốt cà chua, chấm bánh mì.',
    ing: [['trung', '2 quả'], ['pate', '2 thìa canh'], ['lapxuong', '1 cây'], ['chalua', '3 lát'], ['cachua', '1 quả'], ['hanhtay', '1/4 củ'], ['banhmi', '1 ổ'], ['bo', '1 thìa canh'], ['tuongcachua', '2 thìa canh'], ['tieu', '1 chút'], ['nuoctuong', '1 thìa cà phê']],
    tips: ['Làm nóng chảo gang thật kỹ trước khi cho bơ.', 'Bày mọi thứ sẵn cạnh bếp vì trứng chín rất nhanh.'],
    steps: [
      rua('cachua'), thai('cachua', 6, 'múi cau'), got('hanhtay'), thai('hanhtay', 6, 'múi cau'),
      thai('lapxuong', 7, 'lát xéo'), thai('chalua', 4, 'miếng vuông'),
      bac('chao', 0, 3), cho(['bo'], 'b0'), xao(['lapxuong', 'hanhtay'], 0, 2, { text: 'Áp chảo lạp xưởng với hành tây' }),
      cho(['cachua'], 'b0'), nem([['tuongcachua', '2 thìa canh']], 'b0'), lua(0, 2),
      dapTrung(2, 'b0'), cho(['pate', 'chalua'], 'b0', { text: 'Xếp pate và chả lụa quanh trứng' }),
      chien('trung', 0, 1, 2, { text: 'Để trứng chín tới, lòng trắng vừa se' }),
      nem([['nuoctuong', '1 thìa cà phê'], ['tieu', '1 chút']], 'b0'), lua(0, 0),
      muc('b0', 'plate', { text: 'Bưng cả chảo ra bàn' }), cho(['banhmi'], 'plate'), rac(['tieu'], 3)
    ] });

  M({ id: 'chao-suon', name: 'Cháo sườn', meal: 'sang', tier: 2, icon: '🥣', serve: 'to', serves: 3,
    desc: 'Cháo sườn Hà Nội: gạo xay mịn nấu sánh với nước sườn ngọt, ăn kèm quẩy.',
    ing: [['suon', '500 g'], ['gao', '150 g'], ['hanhtim', '2 củ'], ['hanhla', '2 nhánh'], ['nuoc', '2.5 lít'], ['muoi', '1 thìa cà phê'], ['hatnem', '1 thìa canh'], ['nuocmam', '1 thìa canh'], ['tieu', '1/2 thìa cà phê']],
    tips: ['Chần sườn qua nước sôi 3 phút rồi đổ bỏ nước đầu cho nước dùng trong.', 'Gạo ngâm rồi xay hoặc giã dập để cháo mịn kiểu Hà Nội.'],
    steps: [
      rua('suon', { muoi: 1 }), chat('suon', 5, 'miếng nhỏ'),
      bac('noilon', 0, 3), do_('nuoc', '2.5 lít', 'b0'), cho(['suon'], 'b0'),
      nau('Ninh', 0, 60, { ev: ['foam', 'foam'], text: 'Ninh sườn 1 giờ, hớt bọt liên tục' }),
      vo('gao'), ngam('gao', 60, 'nước'), bam('gao', 24, { text: 'Giã dập gạo cho mịn' }),
      cho(['gao'], 'b0'), lua(0, 1),
      nau('Nấu', 0, 40, { ev: ['stir', 'stir'], text: 'Nấu cháo lửa nhỏ 40 phút, khuấy đều tay' }),
      got('hanhtim'), thai('hanhtim', 5), thai('hanhla', 6, 'nhỏ'),
      nem([['muoi', '1 thìa cà phê'], ['hatnem', '1 thìa canh'], ['nuocmam', '1 thìa canh']], 'b0'), lua(0, 0),
      muc('b0', 'plate'), rac(['hanhla', 'tieu'], 5)
    ] });

  M({ id: 'pho-ga', name: 'Phở gà', meal: 'sang', tier: 3, icon: '🍜', serve: 'to', serves: 4,
    desc: 'Phở gà Hà Nội: nước dùng trong veo từ gà ta và xương, gừng hành nướng, thêm lá chanh.',
    ing: [['ga', '1 con (~1.5 kg)'], ['xuongheo', '500 g'], ['banhpho', '800 g'], ['gung', '1 củ'], ['hanhtay', '1 củ'], ['hanhtim', '4 củ'], ['giavipho', '1 gói'], ['lachanh', '5 lá'], ['hanhla', '3 nhánh'], ['ngo', '1 nắm'], ['nuoc', '4 lít'], ['muoi', '1 thìa canh'], ['nuocmam', '3 thìa canh'], ['duong', '1 thìa cà phê']],
    tips: ['Nướng gừng và hành tím đến cháy vỏ rồi cạo sạch, nước phở sẽ thơm và ngọt.', 'Luộc gà xong ngâm ngay vào nước đá để da giòn, vàng đẹp.'],
    steps: [
      rua('ga', { muoi: 1 }), rua('xuongheo', { muoi: 1 }),
      bac('noilon', 0, 3), do_('nuoc', '4 lít', 'b0'), cho(['xuongheo'], 'b0'),
      nau('Ninh', 0, 60, { ev: ['foam', 'foam'], text: 'Ninh xương 1 giờ, hớt bọt' }),
      bac('vi', 1, 2), cho(['gung', 'hanhtim'], 'b1', { text: 'Đặt gừng và hành tím lên vỉ' }),
      chien('gung', 1, 2, 10, { text: 'Nướng gừng, hành đến khi cháy xém vỏ, thơm' }), lua(1, 0),
      bac('chao', 1, 1), cho(['giavipho'], 'b1'), xao(['giavipho'], 1, 2, { text: 'Rang thơm quế, hồi, thảo quả' }), lua(1, 0),
      muc('b1', 'b0', { text: 'Cho gia vị rang vào túi lọc, thả vào nồi' }),
      cho(['ga', 'gung', 'hanhtim'], 'b0'), nau('Luộc', 0, 35, { ev: ['foam'], text: 'Luộc gà 35 phút' }),
      muc('b0', 'tray', { only: ['ga'], text: 'Vớt gà ngâm nước đá, xé thịt' }),
      nem([['muoi', '1 thìa canh'], ['nuocmam', '3 thìa canh'], ['duong', '1 thìa cà phê']], 'b0'),
      thai('lachanh', 6, 'sợi thật mảnh'), thai('hanhla', 6, 'nhỏ'),
      cho(['banhpho'], 'plate', { text: 'Trụng bánh phở, cho vào tô' }), cho(['ga'], 'plate', { text: 'Xếp thịt gà lên' }),
      muc('b0', 'plate', { text: 'Chan nước dùng thật nóng' }), rac(['lachanh', 'hanhla', 'ngo'], 6)
    ] });

  M({ id: 'hu-tieu-nam-vang', name: 'Hủ tiếu Nam Vang', meal: 'sang', tier: 3, icon: '🍜', serve: 'to', serves: 4,
    desc: 'Hủ tiếu dai, nước dùng xương ngọt thanh, tôm, thịt băm, trứng cút… đặc sản Sài Gòn.',
    ing: [['xuongheo', '1 kg'], ['hutieu', '600 g'], ['tom', '300 g'], ['thitbam', '200 g'], ['thitheo', '300 g'], ['hanhtim', '4 củ'], ['toi', '1 củ'], ['cantay', '2 nhánh'], ['gia', '200 g'], ['hanhla', '2 nhánh'], ['nuoc', '4 lít'], ['muoi', '1 thìa canh'], ['duong', '1 thìa canh'], ['nuocmam', '2 thìa canh'], ['dau', '2 thìa canh'], ['tieu', '1 chút']],
    tips: ['Thêm 1 củ cải trắng khi hầm xương để nước ngọt tự nhiên.', 'Phi tỏi vàng rồi lấy cả dầu tỏi rưới lên tô, đó là linh hồn của món.'],
    steps: [
      rua('xuongheo', { muoi: 1 }), bac('noilon', 0, 3), do_('nuoc', '4 lít', 'b0'), cho(['xuongheo'], 'b0'),
      nau('Hầm', 0, 90, { ev: ['foam', 'foam'], text: 'Hầm xương 1 giờ 30 phút, hớt bọt' }),
      rua('thitheo'), cho(['thitheo'], 'b0'), nau('Luộc', 0, 20, { text: 'Luộc thịt nạc trong nồi nước dùng 20 phút' }),
      muc('b0', 'tray', { only: ['thitheo'], text: 'Vớt thịt ra' }), thai('thitheo', 8, 'lát mỏng'),
      got('tom', 5), cho(['tom'], 'b0'), nau('Luộc', 0, 3, { text: 'Thả tôm luộc 3 phút' }), muc('b0', 'tray', { only: ['tom'] }),
      bam('toi'), bac('chao', 1, 2), do_('dau', '2 thìa canh', 'b1'), phi('toi', 1), lua(1, 0),
      nem([['muoi', '1 thìa canh'], ['duong', '1 thìa canh'], ['nuocmam', '2 thìa canh']], 'b0'),
      cho(['hutieu', 'gia'], 'plate', { text: 'Trụng hủ tiếu và giá, cho vào tô' }),
      cho(['thitheo', 'tom', 'thitbam'], 'plate', { text: 'Xếp thịt, tôm, thịt băm lên trên' }),
      muc('b0', 'plate', { text: 'Chan nước dùng' }), muc('b1', 'plate', { text: 'Rưới tỏi phi' }), rac(['cantay', 'hanhla', 'tieu'], 6)
    ] });

  M({ id: 'bun-rieu-cua', name: 'Bún riêu cua', meal: 'sang', tier: 4, icon: '🦀', serve: 'to', serves: 4,
    desc: 'Riêu cua đồng nổi từng tảng, nước dùng chua nhẹ vị cà chua, thêm đậu phụ rán và mắm tôm.',
    ing: [['cuaxay', '500 g'], ['bun', '800 g'], ['cachua', '4 quả'], ['dauphu', '3 bìa'], ['hanhtim', '4 củ'], ['me', '1 thìa canh'], ['mamtom', '1 thìa canh'], ['hanhla', '2 nhánh'], ['rauthom', '1 nắm'], ['nuoc', '3 lít'], ['muoi', '1 thìa cà phê'], ['nuocmam', '2 thìa canh'], ['dau', '4 thìa canh'], ['hatnem', '1 thìa canh']],
    tips: ['Lọc cua bằng nước lạnh, khuấy một chiều và đun lửa vừa để riêu kết tảng đẹp.', 'Tuyệt đối không khuấy mạnh khi riêu đã nổi lên.'],
    steps: [
      ngam('cuaxay', 5, 'nước lạnh', { text: 'Khuấy cua xay với 3 lít nước lạnh, lọc lấy nước' }),
      bac('noilon', 0, 2), muc('bowl', 'b0', { text: 'Đổ nước cua vào nồi' }), nem([['muoi', '1 thìa cà phê']], 'b0'),
      nau('Đun sôi', 0, 15, { ev: ['stir', 'boil'], text: 'Đun lửa vừa 15 phút, khuấy nhẹ một chiều đến khi riêu nổi' }), lua(0, 1),
      rua('cachua'), thai('cachua', 6, 'múi cau'), thai('hanhtim', 5),
      cat('dauphu', 5, 'miếng vuông'), bac('chao', 1, 3), do_('dau', '4 thìa canh', 'b1'),
      chien('dauphu', 1, 2, 6, { text: 'Rán đậu phụ vàng đều các mặt' }), muc('b1', 'tray', { only: ['dauphu'], text: 'Gắp đậu ra' }), lua(1, 2),
      phi('hanhtim', 1), xao(['cachua'], 1, 3, { text: 'Cho cà chua vào xào mềm' }),
      muc('b1', 'b0', { text: 'Trút cà chua vào nồi riêu' }),
      nem([['me', '1 thìa canh'], ['mamtom', '1 thìa canh'], ['nuocmam', '2 thìa canh'], ['hatnem', '1 thìa canh']], 'b0'),
      cho(['dauphu'], 'b0'), lua(0, 0),
      cho(['bun'], 'plate', { text: 'Cho bún vào tô' }), muc('b0', 'plate', { text: 'Chan riêu, cà chua, đậu phụ' }), rac(['hanhla', 'rauthom'], 6)
    ] });

  M({ id: 'banh-canh-cua', name: 'Bánh canh cua', meal: 'sang', tier: 3, icon: '🦀', serve: 'to', serves: 4,
    desc: 'Sợi bánh canh bột lọc dai, nước dùng sánh đỏ màu dầu điều, nhiều thịt cua và tôm.',
    ing: [['xuongheo', '700 g'], ['banhcanh', '800 g'], ['thitcua', '250 g'], ['tom', '300 g'], ['hanhtim', '4 củ'], ['toi', '3 tép'], ['daudieu', '2 thìa canh'], ['botnang', '2 thìa canh'], ['hanhla', '2 nhánh'], ['ngo', '1 nắm'], ['nuoc', '3 lít'], ['muoi', '1 thìa cà phê'], ['nuocmam', '2 thìa canh'], ['duong', '1 thìa cà phê'], ['tieu', '1 chút']],
    tips: ['Pha bột năng với nước nguội, vừa đổ vừa khuấy để nước dùng sánh mà không vón.', 'Xào thịt cua với dầu điều và hành tỏi trước cho thơm và lên màu.'],
    steps: [
      rua('xuongheo', { muoi: 1 }), bac('noilon', 0, 3), do_('nuoc', '3 lít', 'b0'), cho(['xuongheo'], 'b0'),
      nau('Hầm', 0, 60, { ev: ['foam', 'foam'], text: 'Hầm xương 1 giờ, hớt bọt' }),
      got('tom', 5), got('hanhtim'), bam('hanhtim'), got('toi'), bam('toi'),
      bac('chao', 1, 2), do_('daudieu', '2 thìa canh', 'b1'), phi('hanhtim', 1, { text: 'Phi thơm hành tỏi với dầu điều' }),
      xao(['thitcua', 'tom'], 1, 3, { text: 'Xào thịt cua và tôm cho săn lại' }), muc('b1', 'b0', { text: 'Cho cua, tôm vào nồi' }), lua(1, 0),
      nem([['muoi', '1 thìa cà phê'], ['nuocmam', '2 thìa canh'], ['duong', '1 thìa cà phê']], 'b0'),
      cho(['banhcanh'], 'b0'), nau('Nấu', 0, 6, { ev: ['stir'], text: 'Thả bánh canh, nấu 6 phút đến khi sợi trong' }),
      nem([['botnang', '2 thìa canh pha nước']], 'b0', { text: 'Vừa đổ nước bột năng vừa khuấy cho sánh' }),
      khuay(0, 2, 'Khuấy đều 2 phút cho nước sánh mịn'), lua(0, 0),
      muc('b0', 'plate'), rac(['hanhla', 'ngo', 'tieu'], 6)
    ] });

  M({ id: 'mi-quang', name: 'Mì Quảng tôm thịt', meal: 'sang', tier: 4, icon: '🍜', serve: 'to', serves: 4,
    desc: 'Sợi mì vàng, ít nước mà đậm, tôm thịt rim nghệ, đậu phộng rang, bánh tráng mè.',
    ing: [['miquang', '800 g'], ['bachi', '400 g'], ['tom', '400 g'], ['trung', '4 quả'], ['xuongheo', '500 g'], ['hanhtim', '5 củ'], ['toi', '1 củ'], ['daudieu', '2 thìa canh'], ['dauphong', '80 g'], ['rauthom', '1 nắm'], ['xalach', '1 cây'], ['nuoc', '1.5 lít'], ['nuocmam', '3 thìa canh'], ['duong', '1 thìa canh'], ['hatnem', '1 thìa canh'], ['tieu', '1 chút']],
    tips: ['Nước mì Quảng chỉ xâm xấp, không chan ngập như phở.', 'Ướp tôm thịt ít nhất 20 phút với nước mắm, hành tỏi, tiêu trước khi rim.'],
    steps: [
      rua('xuongheo', { muoi: 1 }), bac('noi', 0, 3), do_('nuoc', '1.5 lít', 'b0'), cho(['xuongheo'], 'b0'),
      nau('Hầm', 0, 60, { ev: ['foam'], text: 'Hầm xương 1 giờ làm nước dùng' }),
      rua('bachi', { muoi: 1 }), thai('bachi', 8, 'miếng mỏng'), got('tom', 5),
      bam('hanhtim'), bam('toi'),
      uop('bachi', ['nuocmam', 'hanhtim', 'toi', 'tieu', 'hatnem'], 20),
      bac('chao', 1, 2), do_('daudieu', '2 thìa canh', 'b1'), muc('bowl', 'b1', { text: 'Cho thịt ướp vào chảo' }),
      xao(['bachi', 'tom'], 1, 5, { text: 'Rim thịt và tôm đến khi săn, thấm màu' }),
      muc('b1', 'b0', { text: 'Đổ phần nhân vào nồi nước dùng' }), lua(1, 0),
      dapTrung(4, 'b0', { text: 'Thả 4 quả trứng luộc bóc vỏ vào nồi' }),
      nem([['nuocmam', '1 thìa canh'], ['duong', '1 thìa canh']], 'b0'), nau('Rim', 0, 10, { text: 'Rim liu riu 10 phút' }), lua(0, 0),
      cat('xalach', 5, 'nhỏ'),
      cho(['xalach', 'miquang'], 'plate', { text: 'Lót rau sống, cho mì vào tô' }),
      muc('b0', 'plate', { text: 'Chan nước xâm xấp cùng tôm thịt' }), rac(['dauphong', 'rauthom'], 6)
    ] });

  M({ id: 'bun-bo-hue', name: 'Bún bò Huế', meal: 'sang', tier: 4, icon: '🌶️', serve: 'to', serves: 5,
    desc: 'Nước dùng cay nồng thơm sả, mắm ruốc, màu đỏ sa tế, bắp bò và giò heo mềm.',
    ing: [['bogiotron', '700 g'], ['gioheo', '1 cái'], ['xuongbo', '1 kg'], ['bunbo', '1 kg'], ['sa', '6 cây'], ['mamruoc', '2 thìa canh'], ['hanhtim', '5 củ'], ['toi', '1 củ'], ['daudieu', '3 thìa canh'], ['otbot', '1 thìa canh'], ['hanhtay', '1 củ'], ['hanhla', '3 nhánh'], ['bapchuoi', '1 bắp'], ['rauthom', '1 nắm'], ['nuoc', '5 lít'], ['muoi', '1 thìa canh'], ['duong', '2 thìa canh'], ['nuocmam', '3 thìa canh']],
    tips: ['Hoà mắm ruốc với nước, để lắng rồi chỉ lấy phần nước trong cho vào nồi.', 'Bắp bò luộc xong ngâm nước lạnh rồi mới thái để thịt không bị khô.'],
    steps: [
      rua('xuongbo', { muoi: 1 }), rua('gioheo', { muoi: 1 }), chat('gioheo', 4, 'khoanh dày'),
      bac('noilon', 0, 3), do_('nuoc', '5 lít', 'b0'), cho(['xuongbo', 'gioheo', 'bogiotron'], 'b0'),
      nau('Ninh', 0, 120, { ev: ['foam', 'foam', 'foam'], text: 'Ninh xương, giò, bắp bò 2 giờ, hớt bọt kỹ' }),
      dap('sa', 2), cho(['sa'], 'b0'),
      muc('b0', 'tray', { only: ['bogiotron'], text: 'Vớt bắp bò ra ngâm nước lạnh' }), thai('bogiotron', 8, 'lát mỏng'),
      bam('hanhtim'), bam('toi'), bam('sa', 20, { text: 'Băm nhuyễn 2 cây sả làm sa tế' }),
      bac('chao', 1, 1), do_('daudieu', '3 thìa canh', 'b1'), phi('sa', 1, { text: 'Phi sả, hành, tỏi với dầu điều' }),
      nem([['otbot', '1 thìa canh']], 'b1', { text: 'Thêm ớt bột, tắt bếp ngay kẻo khét' }), lua(1, 0), muc('b1', 'b0', { text: 'Cho sa tế vào nồi' }),
      nem([['mamruoc', '2 thìa canh (lọc lấy nước trong)'], ['muoi', '1 thìa canh'], ['duong', '2 thìa canh'], ['nuocmam', '3 thìa canh']], 'b0'),
      cho(['bunbo'], 'plate', { text: 'Trụng bún cho vào tô' }), cho(['bogiotron', 'gioheo'], 'plate', { text: 'Xếp bắp bò, giò heo' }),
      muc('b0', 'plate', { text: 'Chan nước dùng nóng' }), rac(['hanhla', 'bapchuoi', 'rauthom'], 7)
    ] });

  M({ id: 'pho-bo', name: 'Phở bò', meal: 'sang', tier: 4, icon: '🍜', serve: 'to', serves: 6,
    desc: 'Phở bò truyền thống: xương ống ninh nhiều giờ, thơm quế hồi, gừng hành nướng, thịt tái chín.',
    ing: [['xuongbo', '2 kg'], ['bonam', '500 g'], ['thitbo', '300 g'], ['banhpho', '1.2 kg'], ['gung', '1 củ lớn'], ['hanhtay', '2 củ'], ['hanhtim', '5 củ'], ['giavipho', '1 gói (quế, hồi, thảo quả, đinh hương)'], ['hanhla', '4 nhánh'], ['ngo', '1 nắm'], ['chanh', '2 quả'], ['ot', '2 quả'], ['nuoc', '6 lít'], ['muoi', '1.5 thìa canh'], ['nuocmam', '4 thìa canh'], ['duong', '1 thìa canh']],
    tips: ['Chần xương 5 phút, đổ nước đầu, rửa sạch rồi mới ninh thì nước phở mới trong.', 'Ninh lửa thật nhỏ, nước chỉ lăn tăn; sôi mạnh sẽ làm nước đục.', 'Thịt tái thái mỏng ngang thớ, chan nước thật sôi để chín tới.'],
    steps: [
      rua('xuongbo', { muoi: 1 }), bac('noilon', 0, 3), do_('nuoc', '6 lít', 'b0'), cho(['xuongbo'], 'b0'),
      nau('Đun sôi', 0, 10, { ev: ['foam', 'foam'], text: 'Chần xương, hớt sạch bọt bẩn' }), lua(0, 1),
      bac('vi', 1, 2), cho(['gung', 'hanhtay', 'hanhtim'], 'b1', { text: 'Đặt gừng, hành lên vỉ' }),
      chien('gung', 1, 2, 12, { text: 'Nướng gừng, hành cháy xém vỏ' }), muc('b1', 'b0', { text: 'Cạo vỏ cháy, thả gừng hành vào nồi' }),
      bac('chao', 1, 1), cho(['giavipho'], 'b1'), xao(['giavipho'], 1, 2, { text: 'Rang thơm quế, hồi, thảo quả' }), lua(1, 0),
      muc('b1', 'b0', { text: 'Cho gia vị vào túi vải, thả vào nồi' }), cho(['bonam'], 'b0'),
      nau('Ninh', 0, 300, { ev: ['foam', 'foam', 'dry'], text: 'Ninh lửa nhỏ 5 giờ, nước lăn tăn, hớt bọt' }),
      muc('b0', 'tray', { only: ['bonam'], text: 'Vớt nạm ra để nguội' }), thai('bonam', 7, 'lát mỏng'),
      thai('thitbo', 9, 'lát thật mỏng ngang thớ', { text: 'Thái thịt bò tái thật mỏng, ngang thớ' }),
      nem([['muoi', '1.5 thìa canh'], ['nuocmam', '4 thìa canh'], ['duong', '1 thìa canh']], 'b0'),
      cho(['banhpho'], 'plate', { text: 'Trụng bánh phở, cho vào tô' }),
      cho(['bonam', 'thitbo'], 'plate', { text: 'Xếp nạm chín và thịt tái lên trên' }),
      muc('b0', 'plate', { text: 'Chan nước dùng đang sôi lên thịt tái' }), rac(['hanhla', 'ngo'], 6)
    ] });

  M({ id: 'banh-cuon', name: 'Bánh cuốn nhân thịt', meal: 'sang', tier: 4, icon: '🥟', serve: 'dia', serves: 3,
    desc: 'Lớp bánh mỏng tráng trên nồi hơi, nhân thịt mộc nhĩ, rắc hành phi, chấm nước mắm chua ngọt.',
    ing: [['botgao', '400 g'], ['botnang', '50 g'], ['thitbam', '300 g'], ['moc', '10 tai'], ['hanhtim', '5 củ'], ['chalua', '1 khoanh'], ['nuoc', '1 lít'], ['dau', '3 thìa canh'], ['nuocmam', '4 thìa canh'], ['duong', '3 thìa canh'], ['chanh', '1 quả'], ['tieu', '1 chút'], ['rauthom', '1 nắm']],
    tips: ['Bột pha loãng để nghỉ 30 phút, khuấy đều trước mỗi lần tráng.', 'Tráng lớp thật mỏng, đậy nắp 30–45 giây là bánh chín trong.'],
    steps: [
      nem([['botgao', '400 g'], ['botnang', '50 g'], ['nuoc', '1 lít']], 'bowl', { text: 'Pha bột gạo, bột năng với 1 lít nước' }),
      tron('bowl', 3, { text: 'Khuấy bột thật mịn' }), doi(30, 'Để bột nghỉ 30 phút'),
      ngam('moc', 15, 'nước ấm'), bam('moc', 18), got('hanhtim'), bam('hanhtim'),
      bac('chao', 1, 2), do_('dau', '1 thìa canh', 'b1'), phi('hanhtim', 1),
      xao(['thitbam', 'moc'], 1, 5, { text: 'Xào thịt băm với mộc nhĩ đến khi săn' }),
      nem([['nuocmam', '1 thìa canh'], ['tieu', '1 chút']], 'b1'), lua(1, 0), muc('b1', 'tray', { text: 'Múc nhân ra rổ' }),
      bac('xuhap', 0, 3), nem([['botlong', '1 muôi']], 'b0', { text: 'Múc một muôi bột, tráng thật mỏng trên khuôn' }),
      nau('Hấp', 0, 1, { text: 'Đậy nắp hấp 45 giây cho bánh chín trong' }),
      cuon(3, 'banhcuon', { text: 'Dỡ bánh, cho nhân vào, cuốn 3 chiếc', seq: ['up', 'left', 'right', 'up'] }), lua(0, 0),
      nem([['nuocmam', '3 thìa canh'], ['duong', '3 thìa canh'], ['nuoc', '6 thìa canh'], ['chanh', '1/2 quả']], 'bowl', { text: 'Pha nước chấm: mắm, đường, nước, chanh' }),
      thai('chalua', 4, 'lát'), cho(['banhcuon', 'chalua'], 'plate', { text: 'Xếp bánh cuốn và chả ra đĩa' }),
      rac(['hanhtim', 'rauthom'], 6, { text: 'Rắc hành phi và rau thơm' })
    ] });

  /* ============================== BỮA TRƯA ============================== */
  M({ id: 'rau-muong-xao-toi', name: 'Rau muống xào tỏi', meal: 'trua', tier: 1, icon: '🥬', serve: 'dia', serves: 3,
    desc: 'Món rau quốc dân: rau muống xanh giòn, thơm nức tỏi phi.',
    ing: [['raumuong', '1 bó (~500 g)'], ['toi', '1 củ'], ['dau', '2 thìa canh'], ['nuocmam', '1 thìa canh'], ['hatnem', '1/2 thìa cà phê'], ['nuoc', '1.5 lít']],
    tips: ['Chần rau qua nước sôi có chút muối rồi ngâm nước đá để rau xanh giòn.', 'Xào lửa thật lớn, thật nhanh, không đậy nắp.'],
    steps: [
      rua('raumuong'), cat('raumuong', 5, 'khúc vừa ăn', { text: 'Nhặt và ngắt rau muống thành khúc' }), got('toi'), dap('toi'), bam('toi', 16),
      bac('noi', 0, 3), do_('nuoc', '1.5 lít', 'b0'), nau('Đun sôi', 0, 6, { text: 'Đun sôi nước' }), cho(['raumuong'], 'b0'),
      nau('Trụng', 0, 1, { text: 'Chần rau 1 phút' }), muc('b0', 'tray', { text: 'Vớt rau ngâm nước lạnh, để ráo' }), lua(0, 0),
      bac('chao', 1, 3), do_('dau', '2 thìa canh', 'b1'), phi('toi', 1), cho(['raumuong'], 'b1'),
      xao(['raumuong'], 1, 2, { text: 'Xào rau thật nhanh tay trên lửa lớn' }),
      nem([['nuocmam', '1 thìa canh'], ['hatnem', '1/2 thìa cà phê']], 'b1'), lua(1, 0), muc('b1', 'plate')
    ] });

  M({ id: 'trung-chien-hanh', name: 'Trứng chiên hành', meal: 'trua', tier: 1, icon: '🍳', serve: 'dia', serves: 2,
    desc: 'Trứng chiên phồng vàng, thơm hành lá, chấm nước mắm ớt ăn với cơm nóng.',
    ing: [['trung', '4 quả'], ['hanhla', '3 nhánh'], ['nuocmam', '1 thìa cà phê'], ['tieu', '1 chút'], ['dau', '2 thìa canh']],
    tips: ['Đánh trứng thật kỹ cho bông thì trứng chiên sẽ phồng.', 'Để lửa vừa, lật khi mặt dưới vàng và mặt trên vừa se.'],
    steps: [
      rua('hanhla'), thai('hanhla', 7, 'nhỏ'), dapTrung(4, 'bowl'), cho(['hanhla'], 'bowl'),
      nem([['nuocmam', '1 thìa cà phê'], ['tieu', '1 chút']], 'bowl'), tron('bowl', 4, { text: 'Đánh trứng thật bông' }),
      bac('chao', 0, 2), do_('dau', '2 thìa canh', 'b0'), muc('bowl', 'b0', { text: 'Đổ trứng vào chảo, láng đều' }),
      chien('trung', 0, 2, 4, { text: 'Chiên trứng vàng mặt dưới rồi lật' }), lua(0, 0), muc('b0', 'plate'), cat('trung', 4, 'miếng vuông', { text: 'Cắt trứng thành miếng vừa ăn' })
    ] });

  M({ id: 'canh-rau-ngot', name: 'Canh rau ngót thịt băm', meal: 'trua', tier: 1, icon: '🥣', serve: 'to', serves: 3,
    desc: 'Canh thanh mát, ngọt nước thịt, rau ngót vò mềm xanh mướt.',
    ing: [['raungot', '1 bó (300 g)'], ['thitbam', '150 g'], ['hanhtim', '2 củ'], ['nuoc', '1.2 lít'], ['dau', '1 thìa canh'], ['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê'], ['tieu', '1 chút']],
    tips: ['Vò nhẹ rau ngót trước khi nấu để rau nhanh mềm và ngọt.', 'Rau ngót cho vào khi nước sôi, nấu 2–3 phút là vừa, đừng đậy nắp kẻo rau vàng.'],
    steps: [
      rua('raungot'), bam('raungot', 14, { text: 'Tuốt lá rau ngót, vò sơ' }), got('hanhtim'), bam('hanhtim', 14),
      uop('thitbam', ['nuocmam', 'tieu', 'hanhtim'], 10),
      bac('noi', 0, 2), do_('dau', '1 thìa canh', 'b0'), muc('bowl', 'b0', { text: 'Cho thịt vào nồi' }),
      xao(['thitbam'], 0, 2, { text: 'Xào thịt săn lại' }), do_('nuoc', '1.2 lít', 'b0'),
      nau('Đun sôi', 0, 8, { text: 'Đun sôi, hớt bọt' }), cho(['raungot'], 'b0'), nau('Nấu', 0, 3, { text: 'Nấu rau 3 phút' }),
      nem([['hatnem', '1 thìa cà phê'], ['nuocmam', '1/2 thìa canh']], 'b0'), lua(0, 0), muc('b0', 'plate')
    ] });

  M({ id: 'dau-phu-sot-ca', name: 'Đậu phụ sốt cà chua', meal: 'trua', tier: 1, icon: '🍅', serve: 'dia', serves: 3,
    desc: 'Đậu rán vàng giòn ngoài mềm trong, rim trong sốt cà chua chua ngọt.',
    ing: [['dauphu', '4 bìa'], ['cachua', '3 quả'], ['hanhtim', '2 củ'], ['hanhla', '2 nhánh'], ['dau', '4 thìa canh'], ['nuocmam', '1 thìa canh'], ['duong', '1 thìa cà phê'], ['hatnem', '1/2 thìa cà phê'], ['nuoc', '100 ml']],
    tips: ['Thấm khô đậu bằng khăn trước khi rán để dầu không bắn.', 'Xào cà chua với chút muối cho nhanh ra nước, sốt đỏ đẹp.'],
    steps: [
      cat('dauphu', 5, 'miếng vuông'), rua('cachua'), thai('cachua', 6, 'hạt lựu'), got('hanhtim'), bam('hanhtim', 14), thai('hanhla', 5, 'khúc'),
      bac('chao', 0, 3), do_('dau', '4 thìa canh', 'b0'), cho(['dauphu'], 'b0'),
      chien('dauphu', 0, 2, 6, { text: 'Rán đậu vàng hai mặt' }), muc('b0', 'tray', { only: ['dauphu'], text: 'Gắp đậu ra' }), lua(0, 2),
      phi('hanhtim', 0), xao(['cachua'], 0, 3, { text: 'Xào cà chua nhừ' }),
      nem([['nuocmam', '1 thìa canh'], ['duong', '1 thìa cà phê'], ['nuoc', '100 ml']], 'b0'),
      cho(['dauphu'], 'b0'), nau('Rim', 0, 5, { text: 'Rim đậu trong sốt 5 phút' }), lua(0, 0), muc('b0', 'plate'), rac(['hanhla'], 4)
    ] });

  M({ id: 'thit-luoc', name: 'Thịt ba chỉ luộc chấm mắm tỏi', meal: 'trua', tier: 1, icon: '🥓', serve: 'dia', serves: 3,
    desc: 'Ba chỉ luộc vừa chín tới, da giòn, thái mỏng chấm nước mắm tỏi ớt.',
    ing: [['bachi', '500 g'], ['hanhtim', '2 củ'], ['gung', '1 nhánh'], ['toi', '3 tép'], ['ot', '1 quả'], ['chanh', '1/2 quả'], ['nuoc', '2 lít'], ['muoi', '1 thìa cà phê'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh']],
    tips: ['Luộc xong ngâm thịt vào nước đá 5 phút, thịt sẽ trắng và giòn bì.', 'Thử chín bằng đũa: xiên không thấy nước hồng chảy ra là được.'],
    steps: [
      rua('bachi', { muoi: 1 }), got('hanhtim'), dap('hanhtim'), dap('gung'),
      bac('noi', 0, 3), do_('nuoc', '2 lít', 'b0'), cho(['bachi', 'hanhtim', 'gung'], 'b0'),
      nem([['muoi', '1 thìa cà phê']], 'b0'), nau('Luộc', 0, 25, { ev: ['foam'], text: 'Luộc thịt 25 phút, hớt bọt' }), lua(0, 0),
      muc('b0', 'tray', { only: ['bachi'], text: 'Vớt thịt ngâm nước đá' }), thai('bachi', 9, 'lát mỏng'),
      got('toi'), bam('toi', 16), bam('ot', 12),
      nem([['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['chanh', '1/2 quả']], 'bowl', { text: 'Pha nước mắm tỏi ớt' }),
      cho(['bachi'], 'plate', { text: 'Xếp thịt ra đĩa' })
    ] });

  M({ id: 'canh-bi-do', name: 'Canh bí đỏ thịt băm', meal: 'trua', tier: 1, icon: '🎃', serve: 'to', serves: 3,
    desc: 'Bí đỏ bở ngọt, nước canh vàng óng, thơm hành ngò.',
    ing: [['bido', '500 g'], ['thitbam', '150 g'], ['hanhtim', '2 củ'], ['hanhla', '2 nhánh'], ['ngo', '1 nhánh'], ['nuoc', '1.2 lít'], ['dau', '1 thìa canh'], ['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê'], ['tieu', '1 chút']],
    tips: ['Cắt bí miếng vừa, đều nhau để chín đồng loạt.', 'Nấu lửa vừa, bí vừa mềm là tắt bếp để miếng bí không nát.'],
    steps: [
      got('bido', 6), cat('bido', 6, 'miếng vừa ăn'), rua('bido'), got('hanhtim'), bam('hanhtim', 14),
      bac('noi', 0, 2), do_('dau', '1 thìa canh', 'b0'), phi('hanhtim', 0), cho(['thitbam'], 'b0'),
      xao(['thitbam'], 0, 2, { text: 'Xào thịt săn lại' }), do_('nuoc', '1.2 lít', 'b0'), cho(['bido'], 'b0'),
      nau('Nấu', 0, 12, { ev: ['foam'], text: 'Nấu 12 phút đến khi bí mềm' }),
      nem([['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê']], 'b0'), thai('hanhla', 5, 'nhỏ'), lua(0, 0),
      muc('b0', 'plate'), rac(['hanhla', 'ngo', 'tieu'], 5)
    ] });

  M({ id: 'thit-kho-trung', name: 'Thịt kho trứng', meal: 'trua', tier: 2, icon: '🥚', serve: 'dia', serves: 4,
    desc: 'Thịt kho tàu nước dừa: thịt mềm rục, trứng thấm màu cánh gián, nước kho sánh bóng.',
    ing: [['bachi', '700 g'], ['trung', '6 quả'], ['nuocdua', '1 lít'], ['hanhtim', '4 củ'], ['toi', '4 tép'], ['nuocmau', '2 thìa canh'], ['nuocmam', '4 thìa canh'], ['duong', '2 thìa canh'], ['muoi', '1/2 thìa cà phê'], ['tieu', '1 chút']],
    tips: ['Dùng nước dừa tươi thay nước lọc, thịt kho sẽ ngọt tự nhiên, nước kho trong.', 'Kho lửa liu riu, không đảo nhiều để thịt giữ miếng vuông đẹp.'],
    steps: [
      rua('bachi', { muoi: 1 }), cat('bachi', 6, 'miếng vuông 4 cm'), got('hanhtim'), bam('hanhtim', 14), bam('toi', 14),
      uop('bachi', ['nuocmam', 'duong', 'hanhtim', 'toi', 'tieu'], 30),
      bac('noi', 1, 3), do_('nuoc', '1 lít', 'b1'), cho(['trung'], 'b1', { text: 'Cho trứng vào luộc' }),
      nau('Luộc', 1, 10, { text: 'Luộc trứng 10 phút' }), muc('b1', 'tray', { text: 'Vớt trứng, ngâm nước lạnh' }), lua(1, 0),
      got('trung', 4, { text: 'Bóc vỏ trứng' }),
      bac('noi', 0, 3), muc('bowl', 'b0', { text: 'Cho thịt vào nồi' }), xao(['bachi'], 0, 4, { text: 'Đảo thịt cho săn và ra mỡ' }),
      nem([['nuocmau', '2 thìa canh']], 'b0'), do_('nuocdua', '1 lít', 'b0', { text: 'Đổ nước dừa ngập thịt' }),
      nau('Đun sôi', 0, 10, { ev: ['foam'], text: 'Đun sôi, hớt bọt' }), cho(['trung'], 'b0'), lua(0, 1),
      nau('Kho', 0, 90, { ev: ['flip'], text: 'Kho lửa liu riu 1 giờ 30 phút' }),
      nem([['nuocmam', '1 thìa canh'], ['muoi', '1/2 thìa cà phê']], 'b0', { text: 'Nêm lại cho vừa' }), lua(0, 0), muc('b0', 'plate')
    ] });

  M({ id: 'suon-xao-chua-ngot', name: 'Sườn xào chua ngọt', meal: 'trua', tier: 2, icon: '🍖', serve: 'dia', serves: 3,
    desc: 'Sườn non rán vàng, áo lớp sốt chua ngọt đỏ bóng, rắc mè thơm.',
    ing: [['suon', '600 g'], ['hanhtim', '3 củ'], ['toi', '4 tép'], ['cachua', '1 quả'], ['hanhla', '1 nhánh'], ['giam', '2 thìa canh'], ['duong', '3 thìa canh'], ['nuocmam', '2 thìa canh'], ['tuongcachua', '3 thìa canh'], ['dau', '5 thìa canh'], ['nuoc', '1.5 lít'], ['muoi', '1 thìa cà phê']],
    tips: ['Luộc sơ sườn 5 phút trước khi rán để sườn mềm mà không bị khô.', 'Pha sẵn sốt: 1 giấm – 1.5 đường – 1 nước mắm – 1.5 tương cà.'],
    steps: [
      rua('suon', { muoi: 1 }), chat('suon', 6, 'miếng 3–4 cm'), got('hanhtim'), bam('hanhtim', 14), got('toi'), bam('toi', 14),
      bac('noi', 1, 3), do_('nuoc', '1.5 lít', 'b1'), cho(['suon'], 'b1'), nau('Luộc', 1, 8, { ev: ['foam'], text: 'Luộc sơ sườn 8 phút' }),
      muc('b1', 'tray', { text: 'Vớt sườn, để ráo' }), lua(1, 0),
      bac('chao', 0, 3), do_('dau', '5 thìa canh', 'b0'), cho(['suon'], 'b0'), chien('suon', 0, 2, 8, { text: 'Rán sườn vàng đều' }),
      nem([['giam', '2 thìa canh'], ['duong', '3 thìa canh'], ['nuocmam', '2 thìa canh'], ['tuongcachua', '3 thìa canh']], 'bowl', { text: 'Pha bát sốt chua ngọt' }),
      lua(0, 2), phi('toi', 0, { text: 'Cho hành tỏi vào phi thơm' }), muc('bowl', 'b0', { text: 'Đổ bát sốt vào chảo' }),
      xao(['suon'], 0, 5, { text: 'Đảo sườn cho sốt sánh lại, bám đều' }), lua(0, 0), muc('b0', 'plate'), rac(['hanhla'], 4)
    ] });

  M({ id: 'ga-kho-gung', name: 'Gà kho gừng', meal: 'trua', tier: 2, icon: '🍗', serve: 'dia', serves: 4,
    desc: 'Gà ta kho săn với thật nhiều gừng, cay ấm, nước kho keo lại bóng bẩy.',
    ing: [['ga', '1/2 con (~800 g)'], ['gung', '1 củ lớn'], ['hanhtim', '3 củ'], ['toi', '3 tép'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['nuocmau', '1 thìa canh'], ['tieu', '1/2 thìa cà phê'], ['dau', '2 thìa canh'], ['nuoc', '150 ml']],
    tips: ['Thái gừng sợi, một nửa ướp gà, một nửa phi thơm lúc kho.', 'Kho đến khi nước cạn sệt, thịt gà săn vàng là đạt.'],
    steps: [
      rua('ga', { muoi: 1 }), chat('ga', 6, 'miếng vừa ăn'), got('gung', 5), thai('gung', 8, 'sợi'),
      got('hanhtim'), bam('hanhtim', 14), got('toi'), bam('toi', 14),
      uop('ga', ['nuocmam', 'duong', 'tieu', 'gung', 'hanhtim'], 30),
      bac('noidat', 0, 2), do_('dau', '2 thìa canh', 'b0'), phi('toi', 0), muc('bowl', 'b0', { text: 'Cho gà vào nồi' }),
      xao(['ga'], 0, 5, { text: 'Đảo gà cho săn lại' }), nem([['nuocmau', '1 thìa canh'], ['nuoc', '150 ml']], 'b0'), lua(0, 1),
      nau('Kho', 0, 25, { ev: ['flip', 'dry'], text: 'Kho lửa nhỏ 25 phút, thỉnh thoảng trở mặt' }), lua(0, 0),
      muc('b0', 'plate'), rac(['gung', 'tieu'], 4)
    ] });

  M({ id: 'bo-xao-hanh-tay', name: 'Bò xào hành tây', meal: 'trua', tier: 2, icon: '🥩', serve: 'dia', serves: 3,
    desc: 'Thịt bò mềm ngọt, hành tây giòn, xào lửa lớn thật nhanh tay.',
    ing: [['thitbo', '400 g'], ['hanhtay', '1 củ'], ['toi', '4 tép'], ['hanhla', '2 nhánh'], ['dauhao', '1 thìa canh'], ['nuoctuong', '1 thìa canh'], ['tieu', '1/2 thìa cà phê'], ['dau', '3 thìa canh'], ['botnang', '1 thìa cà phê'], ['duong', '1/2 thìa cà phê']],
    tips: ['Thái bò ngang thớ, mỏng tay. Ướp thêm 1 thìa dầu để thịt không ra nước.', 'Xào bò lửa lớn chưa tới 1 phút rồi trút ra, xào hành xong mới trộn lại.'],
    steps: [
      rua('thitbo'), thai('thitbo', 9, 'lát mỏng ngang thớ'), got('toi'), bam('toi', 14),
      uop('thitbo', ['dauhao', 'nuoctuong', 'tieu', 'botnang', 'toi'], 15),
      got('hanhtay'), thai('hanhtay', 6, 'múi cau'), cat('hanhla', 5, 'khúc'),
      bac('chao', 0, 3), do_('dau', '2 thìa canh', 'b0'), muc('bowl', 'b0', { text: 'Cho bò vào chảo thật nóng' }),
      xao(['thitbo'], 0, 1, { text: 'Xào bò lửa lớn 1 phút, vừa tái' }), muc('b0', 'tray', { text: 'Trút bò ra' }),
      do_('dau', '1 thìa canh', 'b0'), cho(['hanhtay'], 'b0'), xao(['hanhtay'], 0, 2, { text: 'Xào hành tây vừa chín' }),
      cho(['thitbo', 'hanhla'], 'b0'), xao(['thitbo'], 0, 1, { text: 'Đảo nhanh bò với hành' }),
      nem([['duong', '1/2 thìa cà phê']], 'b0'), lua(0, 0), muc('b0', 'plate'), rac(['tieu'], 4)
    ] });

  M({ id: 'com-chien-duong-chau', name: 'Cơm chiên Dương Châu', meal: 'trua', tier: 2, icon: '🍛', serve: 'dia', serves: 3,
    desc: 'Cơm chiên tơi hạt vàng ươm với trứng, lạp xưởng, tôm, đậu, cà rốt.',
    ing: [['comnguoi', '3 chén'], ['trung', '2 quả'], ['lapxuong', '2 cây'], ['tom', '150 g'], ['carot', '1/2 củ'], ['hanhla', '2 nhánh'], ['toi', '3 tép'], ['dau', '3 thìa canh'], ['nuoctuong', '1 thìa canh'], ['hatnem', '1 thìa cà phê'], ['tieu', '1 chút']],
    tips: ['Dùng cơm nguội để qua đêm trong tủ lạnh, hạt khô nên chiên tơi.', 'Chảo phải thật nóng, đảo liên tục và không đậy nắp.'],
    steps: [
      got('tom', 4), cat('tom', 4, 'hạt lựu'), got('carot', 5), thai('carot', 7, 'hạt lựu'), thai('lapxuong', 7, 'hạt lựu'),
      thai('hanhla', 6, 'nhỏ'), got('toi'), bam('toi', 14), dapTrung(2, 'bowl'), tron('bowl', 3, { text: 'Đánh tan trứng' }),
      bac('chao', 0, 3), do_('dau', '3 thìa canh', 'b0'), phi('toi', 0), cho(['lapxuong', 'tom', 'carot'], 'b0'),
      xao(['lapxuong', 'tom', 'carot'], 0, 2, { text: 'Xào lạp xưởng, tôm, cà rốt' }), cho(['comnguoi'], 'b0'),
      xao(['comnguoi'], 0, 4, { text: 'Cho cơm vào đảo tơi, không để khét đáy' }), muc('bowl', 'b0', { text: 'Đổ trứng vào, đảo nhanh cho trứng bám hạt cơm' }),
      xao(['trung'], 0, 2, { text: 'Đảo đến khi hạt cơm vàng đều, săn lại' }),
      nem([['nuoctuong', '1 thìa canh'], ['hatnem', '1 thìa cà phê']], 'b0'), cho(['hanhla'], 'b0'), lua(0, 0), muc('b0', 'plate'), rac(['tieu'], 3)
    ] });

  M({ id: 'ca-kho-to', name: 'Cá kho tộ', meal: 'trua', tier: 3, icon: '🐟', serve: 'dia', serves: 4,
    desc: 'Cá kho trong tộ đất, nước màu cánh gián, tiêu cay, ớt thơm – đậm đà miền Tây.',
    ing: [['cabasa', '600 g'], ['hanhtim', '4 củ'], ['toi', '4 tép'], ['ot', '2 quả'], ['hanhla', '2 nhánh'], ['nuocmau', '2 thìa canh'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['tieu', '1 thìa cà phê'], ['dau', '2 thìa canh'], ['nuocdua', '200 ml']],
    tips: ['Chà cá với muối và nước ấm để sạch nhớt, hết tanh.', 'Kho lửa thật nhỏ, nước kho sệt lại sóng sánh là đạt, đừng đảo kẻo nát cá.'],
    steps: [
      rua('cabasa', { muoi: 1 }), cat('cabasa', 4, 'khúc dày 3 cm'), got('hanhtim'), bam('hanhtim', 14), got('toi'), bam('toi', 14),
      thai('ot', 5, 'lát'), uop('cabasa', ['nuocmam', 'duong', 'tieu', 'hanhtim', 'nuocmau'], 30),
      bac('noidat', 0, 2), do_('dau', '2 thìa canh', 'b0'), phi('toi', 0),
      muc('bowl', 'b0', { text: 'Xếp cá vào tộ' }), chien('cabasa', 0, 2, 4, { text: 'Áp cá cho săn hai mặt' }),
      do_('nuocdua', '200 ml', 'b0'), nau('Đun sôi', 0, 5, { ev: ['foam'], text: 'Đun sôi, hớt bọt' }), lua(0, 1),
      nau('Kho', 0, 40, { ev: ['flip', 'dry'], text: 'Kho lửa liu riu 40 phút cho nước sánh' }),
      nem([['tieu', '1/2 thìa cà phê']], 'b0', { text: 'Rắc thêm tiêu' }), cho(['ot'], 'b0'), thai('hanhla', 5, 'khúc'), lua(0, 0),
      muc('b0', 'plate', { text: 'Bưng cả tộ ra bàn' }), rac(['hanhla', 'tieu'], 4)
    ] });

  M({ id: 'canh-chua-ca-loc', name: 'Canh chua cá lóc', meal: 'trua', tier: 3, icon: '🍲', serve: 'to', serves: 4,
    desc: 'Vị chua thanh của me, ngọt của dứa, cà chua, bạc hà, đậu bắp và cá lóc béo.',
    ing: [['calo', '1 con (~700 g)'], ['me', '2 thìa canh'], ['thom', '1/4 quả'], ['cachua', '2 quả'], ['daubap', '5 trái'], ['bacha', '2 cây'], ['gia', '100 g'], ['ngo', '1 nắm'], ['toi', '1 củ'], ['ot', '1 quả'], ['nuoc', '1.5 lít'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['muoi', '1/2 thìa cà phê'], ['dau', '3 thìa canh']],
    tips: ['Dầm me với nước ấm rồi lọc lấy nước, bỏ hạt.', 'Cho cá vào khi nước sôi, không khuấy để cá không tanh, không nát.'],
    steps: [
      rua('calo', { muoi: 1 }), cat('calo', 5, 'khúc 2 cm'), thai('cachua', 6, 'múi cau'),
      got('thom', 5), thai('thom', 6, 'lát'), cat('daubap', 5, 'lát xéo'), thai('bacha', 6, 'lát xéo'),
      bam('toi', 14), bac('noi', 0, 3), do_('nuoc', '1.5 lít', 'b0'),
      nem([['me', '2 thìa canh (dầm lấy nước)']], 'b0'), cho(['thom', 'cachua'], 'b0'), nau('Đun sôi', 0, 6, { text: 'Đun sôi với dứa, cà chua' }),
      cho(['calo'], 'b0'), nau('Nấu', 0, 8, { ev: ['foam'], pool: ['foam', 'boil'], text: 'Nấu cá 8 phút, hớt bọt, không khuấy' }),
      nem([['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['muoi', '1/2 thìa cà phê']], 'b0'),
      cho(['daubap', 'bacha', 'gia'], 'b0'), lua(0, 0),
      bac('chao', 1, 2), do_('dau', '3 thìa canh', 'b1'), phi('toi', 1), lua(1, 0),
      muc('b0', 'plate'), muc('b1', 'plate', { text: 'Rưới tỏi phi lên tô canh' }), rac(['ngo', 'ot'], 5)
    ] });

  M({ id: 'tom-rang-thit', name: 'Tôm rang thịt ba chỉ', meal: 'trua', tier: 3, icon: '🦐', serve: 'dia', serves: 3,
    desc: 'Tôm đỏ au, thịt ba chỉ cháy cạnh, rim nước mắm đường keo lại thơm lừng.',
    ing: [['tom', '300 g'], ['bachi', '300 g'], ['hanhtim', '3 củ'], ['toi', '3 tép'], ['hanhla', '2 nhánh'], ['nuocmam', '2 thìa canh'], ['duong', '1.5 thìa canh'], ['nuocmau', '1 thìa cà phê'], ['tieu', '1/2 thìa cà phê'], ['dau', '1 thìa canh']],
    tips: ['Rang thịt ra mỡ trước, dùng chính mỡ đó rang tôm cho thơm.', 'Lửa lớn lúc đầu, nhỏ dần khi cho nước mắm đường để không khét.'],
    steps: [
      rua('tom'), got('tom', 4, { text: 'Cắt râu, bỏ chỉ lưng tôm' }), rua('bachi', { muoi: 1 }), thai('bachi', 8, 'miếng mỏng'),
      got('hanhtim'), bam('hanhtim', 14), got('toi'), bam('toi', 14), cat('hanhla', 5, 'khúc'),
      uop('tom', ['nuocmam', 'duong', 'tieu', 'hanhtim'], 15),
      bac('chao', 0, 3), do_('dau', '1 thìa canh', 'b0'), cho(['bachi'], 'b0'),
      xao(['bachi'], 0, 6, { text: 'Rang thịt đến khi ra mỡ, cháy cạnh' }), phi('toi', 0), muc('bowl', 'b0', { text: 'Cho tôm vào' }),
      xao(['tom', 'bachi'], 0, 4, { text: 'Rang tôm đỏ au, săn lại' }), nem([['nuocmau', '1 thìa cà phê']], 'b0'), lua(0, 1),
      nau('Rim', 0, 5, { ev: ['flip'], text: 'Rim lửa nhỏ 5 phút cho keo lại' }), cho(['hanhla'], 'b0'), lua(0, 0), muc('b0', 'plate'), rac(['tieu'], 3)
    ] });

  M({ id: 'bun-cha', name: 'Bún chả Hà Nội', meal: 'trua', tier: 4, icon: '🍢', serve: 'to', serves: 4,
    desc: 'Chả miếng và chả viên nướng than thơm lừng, ngâm trong nước chấm chua ngọt, ăn với bún và rau.',
    ing: [['bachi', '500 g'], ['thitbam', '400 g'], ['bun', '1 kg'], ['hanhtim', '6 củ'], ['toi', '1 củ'], ['nuocmam', '6 thìa canh'], ['duong', '5 thìa canh'], ['matong', '1 thìa canh'], ['nuocmau', '1 thìa canh'], ['tieu', '1 thìa cà phê'], ['dau', '1 thìa canh'], ['giam', '2 thìa canh'], ['carot', '1/2 củ'], ['dudu', '1 miếng'], ['rauthom', '1 nắm'], ['xalach', '1 cây'], ['nuoc', '500 ml']],
    tips: ['Ướp thịt với nước màu và mật ong để chả lên màu cánh gián đẹp.', 'Nước chấm pha theo tỉ lệ 1 mắm – 1 đường – 1 giấm – 5 nước, hâm ấm.'],
    steps: [
      rua('bachi', { muoi: 1 }), thai('bachi', 9, 'miếng mỏng'), got('hanhtim'), bam('hanhtim', 18), bam('toi', 16),
      uop('bachi', ['nuocmam', 'duong', 'matong', 'nuocmau', 'tieu', 'hanhtim'], 60),
      uop('thitbam', ['nuocmam', 'duong', 'tieu', 'hanhtim', 'dau'], 30, { text: 'Ướp thịt xay, nặn thành viên dẹt' }),
      bac('vi', 0, 3), muc('bowl', 'b0', { text: 'Xếp thịt và chả viên lên vỉ' }),
      chien('bachi', 0, 2, 12, { text: 'Nướng chả vàng xém cạnh, lật đều tay' }), lua(0, 0), muc('b0', 'tray', { text: 'Gắp chả ra' }),
      got('carot', 4), thai('carot', 6, 'lát mỏng'), got('dudu', 4), thai('dudu', 6, 'lát mỏng'),
      bac('xoong', 1, 2), nem([['nuoc', '500 ml'], ['nuocmam', '4 thìa canh'], ['duong', '4 thìa canh'], ['giam', '2 thìa canh']], 'b1', { text: 'Pha nước chấm: nước, mắm, đường, giấm' }),
      nau('Đun sôi', 1, 3, { text: 'Hâm ấm nước chấm' }), lua(1, 0), cho(['carot', 'dudu'], 'b1', { text: 'Thả đu đủ, cà rốt vào nước chấm' }),
      cho(['bachi'], 'b1', { text: 'Thả chả vào bát nước chấm' }), muc('b1', 'plate', { text: 'Múc chả và nước chấm ra bát' }),
      rua('xalach'), rac(['rauthom', 'toi', 'tieu'], 5, { text: 'Thêm rau thơm, tỏi ớt, tiêu' })
    ] });

  M({ id: 'com-tam-suon', name: 'Cơm tấm sườn nướng', meal: 'trua', tier: 4, icon: '🍚', serve: 'dia', serves: 4,
    desc: 'Cơm tấm Sài Gòn: sườn cốt lết nướng mật ong, mỡ hành, đồ chua và nước mắm kẹo.',
    ing: [['comtam', '500 g'], ['cotlet', '4 miếng'], ['sa', '2 cây'], ['hanhtim', '4 củ'], ['toi', '4 tép'], ['hanhla', '4 nhánh'], ['matong', '2 thìa canh'], ['nuocmam', '5 thìa canh'], ['duong', '4 thìa canh'], ['dauhao', '1 thìa canh'], ['tieu', '1 thìa cà phê'], ['dau', '4 thìa canh'], ['dualeo', '1 quả'], ['cachua', '1 quả'], ['nuoc', '700 ml']],
    tips: ['Dần mỏng sườn bằng sống dao để thịt mềm và thấm nhanh.', 'Ướp sườn ít nhất 2 giờ (tốt nhất qua đêm), nướng lửa than vừa, lật thường xuyên.'],
    steps: [
      rua('cotlet'), dap('cotlet', 3, { text: 'Dần mỏng sườn bằng sống dao' }), bam('sa', 18), bam('hanhtim', 16), bam('toi', 16),
      uop('cotlet', ['nuocmam', 'duong', 'matong', 'dauhao', 'tieu', 'sa', 'hanhtim'], 120),
      bac('noi', 1, 2), do_('nuoc', '700 ml', 'b1'), cho(['comtam'], 'b1'), 
      nau('Nấu', 1, 25, { ev: ['boil'], text: 'Nấu cơm tấm 25 phút' }), lua(1, 0),
      bac('vi', 0, 2), muc('bowl', 'b0', { text: 'Xếp sườn lên vỉ' }), chien('cotlet', 0, 2, 15, { text: 'Nướng sườn vàng cánh gián, lật đều' }), lua(0, 0),
      thai('hanhla', 7, 'nhỏ'), bac('xoong', 1, 1), do_('dau', '4 thìa canh', 'b1'), cho(['hanhla'], 'b1'),
      nau('Đun sôi', 1, 1, { text: 'Làm mỡ hành: đun dầu nóng rồi trút hành vào' }), lua(1, 0),
      thai('dualeo', 6, 'lát'), 
      cho(['comtam', 'cotlet', 'dualeo', 'cachua'], 'plate', { text: 'Bày cơm, sườn, dưa leo, cà chua ra đĩa' }),
      muc('b1', 'plate', { text: 'Rưới mỡ hành lên cơm' }), rac(['tieu'], 3)
    ] });

  /* ============================== BỮA TỐI ============================== */
  M({ id: 'ga-luoc', name: 'Gà luộc lá chanh', meal: 'toi', tier: 1, icon: '🐔', serve: 'dia', serves: 4,
    desc: 'Gà ta luộc da vàng óng, thịt ngọt, rắc lá chanh thái chỉ, chấm muối tiêu chanh.',
    ing: [['ga', '1 con (~1.5 kg)'], ['gung', '1 củ'], ['hanhtim', '3 củ'], ['lachanh', '10 lá'], ['chanh', '1 quả'], ['nuoc', '4 lít'], ['muoi', '1 thìa canh'], ['tieu', '1 thìa cà phê'], ['ot', '1 quả']],
    tips: ['Cho gà vào khi nước còn lạnh, đun sôi rồi hạ lửa nhỏ để da không nứt.', 'Tắt bếp, ngâm gà thêm 10 phút trong nồi rồi vớt ra ngâm nước đá.'],
    steps: [
      rua('ga', { muoi: 1 }), dap('gung'), got('hanhtim'), dap('hanhtim'),
      bac('noilon', 0, 3), do_('nuoc', '4 lít', 'b0'), cho(['ga', 'gung', 'hanhtim'], 'b0'), nem([['muoi', '1 thìa canh']], 'b0'),
      nau('Luộc', 0, 30, { ev: ['foam'], text: 'Luộc gà lửa nhỏ 30 phút, hớt bọt' }), lua(0, 0), doi(10, 'Ngâm gà trong nồi thêm 10 phút'),
      muc('b0', 'tray', { only: ['ga'], text: 'Vớt gà ngâm nước đá' }), chat('ga', 6, 'miếng vừa ăn'),
      rua('lachanh'), thai('lachanh', 8, 'sợi thật mảnh'), cho(['ga'], 'plate', { text: 'Xếp gà ra đĩa' }), rac(['lachanh'], 6),
      nem([['muoi', '1 thìa cà phê'], ['tieu', '1 thìa cà phê'], ['chanh', '1/2 quả']], 'bowl', { text: 'Pha muối tiêu chanh' })
    ] });

  M({ id: 'ca-tim-mo-hanh', name: 'Cà tím nướng mỡ hành', meal: 'toi', tier: 1, icon: '🍆', serve: 'dia', serves: 3,
    desc: 'Cà tím nướng mềm thơm khói, rưới mỡ hành, rắc đậu phộng và nước mắm chua ngọt.',
    ing: [['catim', '2 quả'], ['hanhla', '4 nhánh'], ['dauphong', '2 thìa canh'], ['toi', '3 tép'], ['ot', '1 quả'], ['dau', '3 thìa canh'], ['nuocmam', '2 thìa canh'], ['duong', '1.5 thìa canh'], ['chanh', '1/2 quả'], ['nuoc', '4 thìa canh']],
    tips: ['Nướng cà đến khi vỏ cháy xém, ruột mềm, rồi bóc vỏ khi còn ấm.', 'Ngâm cà tím đã bóc vào nước muối loãng để không bị thâm.'],
    steps: [
      rua('catim'), bac('vi', 0, 2), cho(['catim'], 'b0', { text: 'Đặt cà tím lên vỉ' }), chien('catim', 0, 2, 12, { text: 'Nướng cà tím đến khi vỏ xém, mềm' }), lua(0, 0),
      got('catim', 6, { text: 'Bóc vỏ cà tím khi còn ấm' }), cat('catim', 4, 'dọc thành thanh'), thai('hanhla', 7, 'nhỏ'),
      bac('xoong', 1, 2), do_('dau', '3 thìa canh', 'b1'), cho(['hanhla'], 'b1'), nau('Đun sôi', 1, 1, { text: 'Làm mỡ hành' }), lua(1, 0),
      got('toi'), bam('toi', 14), nem([['nuocmam', '2 thìa canh'], ['duong', '1.5 thìa canh'], ['chanh', '1/2 quả'], ['nuoc', '4 thìa canh']], 'bowl', { text: 'Pha nước mắm chua ngọt' }),
      cho(['catim'], 'plate', { text: 'Xếp cà ra đĩa' }), muc('b1', 'plate', { text: 'Rưới mỡ hành' }), rac(['dauphong', 'ot'], 5)
    ] });

  M({ id: 'thit-rang-chay-canh', name: 'Thịt rang cháy cạnh', meal: 'toi', tier: 2, icon: '🥓', serve: 'dia', serves: 3,
    desc: 'Thịt ba chỉ rang đến khi cháy cạnh vàng giòn, thơm hành tím, mặn ngọt đưa cơm.',
    ing: [['bachi', '500 g'], ['hanhtim', '4 củ'], ['nuocmam', '2 thìa canh'], ['duong', '1 thìa canh'], ['nuocmau', '1 thìa cà phê'], ['tieu', '1/2 thìa cà phê'], ['hanhla', '2 nhánh']],
    tips: ['Không cần dầu, để thịt tự ra mỡ mới rang được cháy cạnh.', 'Chắt bớt mỡ thừa trước khi nêm nước mắm đường.'],
    steps: [
      rua('bachi', { muoi: 1 }), thai('bachi', 9, 'lát mỏng vừa'), got('hanhtim'), thai('hanhtim', 6, 'lát'),
      bac('chao', 0, 3), cho(['bachi'], 'b0'), xao(['bachi'], 0, 8, { text: 'Rang thịt đến khi ra mỡ, cháy cạnh' }),
      lua(0, 2), cho(['hanhtim'], 'b0'), xao(['hanhtim'], 0, 1, { text: 'Cho hành tím vào đảo thơm' }),
      nem([['nuocmam', '2 thìa canh'], ['duong', '1 thìa canh'], ['nuocmau', '1 thìa cà phê']], 'b0'),
      xao(['bachi'], 0, 3, { text: 'Đảo đến khi nước keo lại, bám đều miếng thịt' }), cat('hanhla', 5, 'khúc'), cho(['hanhla'], 'b0'),
      lua(0, 0), muc('b0', 'plate'), rac(['tieu'], 3)
    ] });

  M({ id: 'dau-hu-nhoi-thit', name: 'Đậu hũ nhồi thịt sốt cà', meal: 'toi', tier: 2, icon: '🍅', serve: 'dia', serves: 3,
    desc: 'Đậu rán vàng, bên trong nhồi thịt mộc nhĩ, rim sốt cà chua đậm đà.',
    ing: [['dauphu', '4 bìa'], ['thitbam', '200 g'], ['moc', '3 tai'], ['cachua', '3 quả'], ['hanhtim', '3 củ'], ['hanhla', '2 nhánh'], ['nuocmam', '2 thìa canh'], ['duong', '1 thìa cà phê'], ['tieu', '1 chút'], ['dau', '5 thìa canh'], ['nuoc', '150 ml']],
    tips: ['Rạch một đường giữa miếng đậu rán, nhồi nhân vừa phải kẻo bung.', 'Rim lửa nhỏ, nghiêng chảo rưới sốt lên mặt đậu.'],
    steps: [
      ngam('moc', 15, 'nước ấm'), bam('moc', 16), got('hanhtim'), bam('hanhtim', 14), thai('hanhla', 6, 'nhỏ'),
      uop('thitbam', ['nuocmam', 'tieu', 'moc', 'hanhla'], 10, { text: 'Trộn thịt với mộc nhĩ, hành, nước mắm, tiêu' }),
      cat('dauphu', 4, 'miếng chữ nhật'), bac('chao', 0, 3), do_('dau', '5 thìa canh', 'b0'), cho(['dauphu'], 'b0'),
      chien('dauphu', 0, 2, 6, { text: 'Rán đậu vàng đều' }), muc('b0', 'tray', { only: ['dauphu'], text: 'Gắp đậu ra' }),
      muc('bowl', 'tray', { text: 'Rạch đậu, nhồi thịt vào giữa' }), chien('thitbam', 0, 2, 5, { text: 'Áp chảo mặt nhân cho chín' }),
      rua('cachua'), thai('cachua', 6, 'hạt lựu'), lua(0, 2), phi('hanhtim', 0), xao(['cachua'], 0, 3, { text: 'Xào cà chua nhừ' }),
      nem([['nuocmam', '1 thìa canh'], ['duong', '1 thìa cà phê'], ['nuoc', '150 ml']], 'b0'), cho(['dauphu'], 'b0'),
      nau('Rim', 0, 8, { ev: ['flip'], text: 'Rim đậu trong sốt 8 phút' }), lua(0, 0), muc('b0', 'plate'), rac(['hanhla'], 4)
    ] });

  M({ id: 'muc-xao-chua-ngot', name: 'Mực xào chua ngọt', meal: 'toi', tier: 2, icon: '🦑', serve: 'dia', serves: 3,
    desc: 'Mực giòn sần sật với dứa, cà chua, hành tây trong sốt chua ngọt.',
    ing: [['muc', '500 g'], ['thom', '1/4 quả'], ['cachua', '1 quả'], ['hanhtay', '1/2 củ'], ['dualeo', '1/2 quả'], ['toi', '3 tép'], ['hanhla', '1 nhánh'], ['tuongcachua', '2 thìa canh'], ['duong', '1 thìa canh'], ['nuocmam', '1 thìa canh'], ['giam', '1 thìa canh'], ['dau', '2 thìa canh']],
    tips: ['Khía vảy rồng mặt trong thân mực, xào sẽ cuộn lại đẹp và thấm sốt.', 'Mực chỉ xào 2–3 phút, lâu sẽ dai.'],
    steps: [
      rua('muc', { muoi: 1 }), got('muc', 4, { text: 'Lột màng, bỏ túi mực' }), cat('muc', 6, 'khoanh tròn'),
      got('thom', 4), thai('thom', 6, 'miếng mỏng'), thai('cachua', 5, 'múi cau'), thai('hanhtay', 5, 'múi cau'), thai('dualeo', 5, 'lát xéo'),
      got('toi'), bam('toi', 14), bac('chao', 0, 3), do_('dau', '2 thìa canh', 'b0'), phi('toi', 0),
      cho(['muc'], 'b0'), xao(['muc'], 0, 2, { text: 'Xào mực lửa lớn 2 phút, trút ra' }), muc('b0', 'tray', { text: 'Trút mực ra đĩa' }),
      cho(['hanhtay', 'thom', 'cachua', 'dualeo'], 'b0'), xao(['thom', 'cachua'], 0, 2, { text: 'Xào rau củ vừa chín' }),
      nem([['tuongcachua', '2 thìa canh'], ['duong', '1 thìa canh'], ['nuocmam', '1 thìa canh'], ['giam', '1 thìa canh']], 'b0'),
      cho(['muc'], 'b0'), xao(['muc'], 0, 1, { text: 'Cho mực vào đảo nhanh cho thấm sốt' }), lua(0, 0), muc('b0', 'plate'), rac(['hanhla'], 4)
    ] });

  M({ id: 'canh-cua-mong-toi', name: 'Canh cua rau mồng tơi', meal: 'toi', tier: 3, icon: '🦀', serve: 'to', serves: 4,
    desc: 'Canh cua đồng mát lành, riêu cua vàng béo, rau mồng tơi, mướp, ăn cùng cà pháo.',
    ing: [['cuaxay', '400 g'], ['mongtoi', '1 bó'], ['raungot', '1 nắm'], ['hanhtim', '2 củ'], ['nuoc', '1.5 lít'], ['muoi', '1 thìa cà phê'], ['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê']],
    tips: ['Đun lửa vừa và dùng đũa khuấy nhẹ một chiều đến khi gạch cua nổi, rồi ngừng khuấy.', 'Cho rau vào sau cùng, nấu 2 phút rồi tắt bếp.'],
    steps: [
      nem([['nuoc', '1.5 lít']], 'bowl', { text: 'Hoà cua xay với 1.5 lít nước' }), cho(['cuaxay'], 'bowl'), tron('bowl', 3, { text: 'Bóp đều cua, lọc lấy nước' }),
      nem([['muoi', '1 thìa cà phê']], 'bowl'), rua('mongtoi'), cat('mongtoi', 5, 'khúc vừa ăn'), rua('raungot'),
      bac('noi', 0, 2), muc('bowl', 'b0', { text: 'Đổ nước cua vào nồi' }),
      nau('Đun sôi', 0, 12, { ev: ['stir', 'boil', 'stir'], text: 'Đun lửa vừa, khuấy nhẹ đến khi riêu nổi' }), lua(0, 1),
      cho(['mongtoi', 'raungot'], 'b0'), nau('Nấu', 0, 3, { text: 'Nấu rau 3 phút' }),
      nem([['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê']], 'b0'), lua(0, 0), muc('b0', 'plate')
    ] });

  M({ id: 'ca-ro-phi-sot-ca', name: 'Cá rô phi sốt cà chua', meal: 'toi', tier: 3, icon: '🐟', serve: 'dia', serves: 3,
    desc: 'Cá rán giòn da, sốt cà chua đỏ sánh, thơm hành lá thì là.',
    ing: [['carophi', '1 con (~700 g)'], ['cachua', '3 quả'], ['hanhtim', '2 củ'], ['toi', '3 tép'], ['hanhla', '2 nhánh'], ['thila', '1 nhánh'], ['dau', '6 thìa canh'], ['nuocmam', '2 thìa canh'], ['duong', '1 thìa canh'], ['muoi', '1 thìa cà phê'], ['nuoc', '100 ml']],
    tips: ['Khứa vài đường trên thân cá, thấm thật khô trước khi rán để không bắn dầu.', 'Chỉ lật cá một lần khi mặt dưới đã vàng giòn.'],
    steps: [
      rua('carophi', { muoi: 1 }), cat('carophi', 3, 'khứa chéo thân cá', { text: 'Khứa chéo thân cá' }), uop('carophi', ['muoi', 'tieu'], 10),
      bac('chao', 0, 3), do_('dau', '6 thìa canh', 'b0'), muc('bowl', 'b0', { text: 'Thả cá vào chảo dầu nóng' }),
      chien('carophi', 0, 2, 12, { text: 'Rán cá vàng giòn hai mặt' }), muc('b0', 'tray', { only: ['carophi'], text: 'Gắp cá ra' }),
      rua('cachua'), thai('cachua', 7, 'hạt lựu'), got('hanhtim'), bam('hanhtim', 14), bam('toi', 14),
      lua(0, 2), phi('hanhtim', 0), xao(['cachua'], 0, 4, { text: 'Xào cà chua nhừ thành sốt' }),
      nem([['nuocmam', '2 thìa canh'], ['duong', '1 thìa canh'], ['nuoc', '100 ml']], 'b0'), cho(['carophi'], 'b0'), lua(0, 1),
      nau('Rim', 0, 6, { ev: ['flip'], text: 'Rim cá trong sốt 6 phút, rưới sốt lên mặt' }),
      cat('hanhla', 5, 'khúc'), cat('thila', 5, 'khúc'), cho(['hanhla', 'thila'], 'b0'), lua(0, 0), muc('b0', 'plate')
    ] });

  M({ id: 'canh-kho-qua', name: 'Canh khổ qua nhồi thịt', meal: 'toi', tier: 3, icon: '🥒', serve: 'to', serves: 4,
    desc: 'Khổ qua nhồi thịt mộc nhĩ, hầm mềm, nước canh ngọt, vị đắng nhẹ thanh mát.',
    ing: [['khoqua', '3 trái'], ['thitbam', '300 g'], ['moc', '5 tai'], ['hanhla', '2 nhánh'], ['hanhtim', '2 củ'], ['ngo', '1 nhánh'], ['nuoc', '1.5 lít'], ['nuocmam', '2 thìa canh'], ['hatnem', '1 thìa cà phê'], ['tieu', '1/2 thìa cà phê']],
    tips: ['Cạo ruột trắng sạch và ngâm khổ qua nước muối loãng để bớt đắng.', 'Nấu lửa nhỏ, không đậy kín nắp để khổ qua giữ màu xanh.'],
    steps: [
      rua('khoqua'), cat('khoqua', 4, 'khúc 4 cm'), got('khoqua', 4, { text: 'Cạo sạch ruột khổ qua' }), ngam('khoqua', 10, 'nước muối loãng'),
      ngam('moc', 15, 'nước ấm'), bam('moc', 16), got('hanhtim'), bam('hanhtim', 14), thai('hanhla', 6, 'nhỏ'),
      uop('thitbam', ['nuocmam', 'tieu', 'moc', 'hanhtim', 'hanhla'], 10, { text: 'Trộn nhân thịt với mộc nhĩ, hành, nước mắm, tiêu' }),
      muc('bowl', 'tray', { text: 'Nhồi nhân thịt vào từng khúc khổ qua' }),
      bac('noi', 0, 3), do_('nuoc', '1.5 lít', 'b0'), nau('Đun sôi', 0, 6, { text: 'Đun sôi nước' }), cho(['khoqua'], 'b0'), lua(0, 1),
      nau('Hầm', 0, 30, { ev: ['foam'], text: 'Hầm lửa nhỏ 30 phút, hớt bọt' }),
      nem([['nuocmam', '1 thìa canh'], ['hatnem', '1 thìa cà phê']], 'b0'), lua(0, 0), muc('b0', 'plate'), rac(['hanhla', 'ngo', 'tieu'], 5)
    ] });

  M({ id: 'bo-luc-lac', name: 'Bò lúc lắc', meal: 'toi', tier: 3, icon: '🥩', serve: 'dia', serves: 3,
    desc: 'Thịt bò cắt hạt lựu áp chảo lửa lớn, xém cạnh, mềm bên trong, ăn với xà lách cà chua.',
    ing: [['thitbo', '500 g'], ['hanhtay', '1 củ'], ['toi', '1 củ'], ['xalach', '1 cây'], ['cachua', '2 quả'], ['bo', '1 thìa canh'], ['dauhao', '1 thìa canh'], ['nuoctuong', '1 thìa canh'], ['duong', '1 thìa cà phê'], ['tieu', '1 thìa cà phê'], ['dau', '2 thìa canh'], ['muoiot', 'để chấm']],
    tips: ['Thấm khô thịt bò, chảo phải thật nóng để bò xém mặt mà không ra nước.', 'Lắc chảo thay vì đảo, mỗi mặt chỉ áp 30 giây.'],
    steps: [
      rua('thitbo'), cat('thitbo', 6, 'hạt lựu 2.5 cm'), got('toi'), bam('toi', 16),
      uop('thitbo', ['dauhao', 'nuoctuong', 'duong', 'tieu', 'toi'], 30),
      got('hanhtay'), cat('hanhtay', 5, 'miếng vuông'), rua('xalach'), rua('cachua'), thai('cachua', 6, 'lát'),
      bac('chao', 0, 3), do_('dau', '2 thìa canh', 'b0'), muc('bowl', 'b0', { text: 'Thả bò vào chảo thật nóng' }),
      chien('thitbo', 0, 2, 3, { text: 'Áp chảo bò xém mặt, lắc chảo đổi mặt' }), cho(['hanhtay', 'bo'], 'b0'),
      xao(['thitbo', 'hanhtay'], 0, 1, { text: 'Lắc chảo thật nhanh với bơ và hành tây' }), lua(0, 0),
      cho(['xalach', 'cachua'], 'plate', { text: 'Lót xà lách, cà chua ra đĩa' }), muc('b0', 'plate', { text: 'Xúc bò lên trên' }), rac(['tieu'], 3)
    ] });

  M({ id: 'ga-rang-muoi', name: 'Gà rang muối', meal: 'toi', tier: 3, icon: '🍗', serve: 'dia', serves: 4,
    desc: 'Gà chiên giòn vàng, rang với muối, tỏi, lá chanh, ớt – thơm nức cả nhà.',
    ing: [['ga', '1/2 con (~800 g)'], ['toi', '1 củ'], ['lachanh', '10 lá'], ['ot', '2 quả'], ['sa', '2 cây'], ['botnang', '3 thìa canh'], ['muoi', '1.5 thìa cà phê'], ['hatnem', '1 thìa cà phê'], ['duong', '1/2 thìa cà phê'], ['dau', '500 ml']],
    tips: ['Lăn gà qua bột năng mỏng rồi chiên 2 lần: lần 1 cho chín, lần 2 lửa lớn cho giòn.', 'Rang muối, tỏi, lá chanh lửa nhỏ rồi mới cho gà vào đảo nhanh.'],
    steps: [
      rua('ga', { muoi: 1 }), chat('ga', 7, 'miếng nhỏ'), uop('ga', ['muoi', 'hatnem', 'duong'], 20),
      nem([['botnang', '3 thìa canh']], 'bowl', { text: 'Lăn gà qua bột năng' }), tron('bowl', 2, { text: 'Áo bột đều các miếng gà' }),
      bac('chao', 0, 3), do_('dau', '500 ml', 'b0'), muc('bowl', 'b0', { text: 'Thả gà vào chảo dầu' }),
      chien('ga', 0, 2, 10, { text: 'Chiên gà vàng chín đều' }), muc('b0', 'tray', { text: 'Vớt gà để ráo dầu' }),
      got('toi'), bam('toi', 16), bam('sa', 16), thai('lachanh', 7, 'sợi mảnh'), thai('ot', 5, 'lát'),
      bac('chao', 1, 1), phi('toi', 1, { text: 'Phi tỏi, sả lửa nhỏ đến vàng' }), cho(['lachanh', 'ot'], 'b1'),
      nem([['muoi', '1 thìa cà phê']], 'b1'), cho(['ga'], 'b1'), xao(['ga'], 1, 2, { text: 'Đảo nhanh gà với muối, tỏi, lá chanh' }),
      lua(1, 0), lua(0, 0), muc('b1', 'plate')
    ] });

  M({ id: 'bo-kho', name: 'Bò kho', meal: 'toi', tier: 4, icon: '🥘', serve: 'to', serves: 5,
    desc: 'Bò kho sả, hoa hồi, nước dừa, cà rốt – thịt mềm rục, nước sánh đỏ, chấm bánh mì.',
    ing: [['bonam', '1 kg'], ['carot', '2 củ'], ['sa', '4 cây'], ['hanhtim', '4 củ'], ['toi', '1 củ'], ['gung', '1 nhánh'], ['giavipho', '3 hoa hồi, 1 thanh quế'], ['daudieu', '2 thìa canh'], ['nuocdua', '1 lít'], ['nguvi', '1 thìa cà phê'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['muoi', '1 thìa cà phê'], ['tuongcachua', '2 thìa canh'], ['botnang', '1 thìa canh'], ['banhmi', '4 ổ'], ['rauthom', '1 nắm']],
    tips: ['Ướp bò với ngũ vị hương và sả ít nhất 1 giờ.', 'Xào bò săn lại rồi mới đổ nước dừa, hầm lửa nhỏ đến khi mềm.'],
    steps: [
      rua('bonam', { muoi: 1 }), cat('bonam', 6, 'miếng vuông 3 cm'), bam('sa', 18), bam('hanhtim', 16), bam('toi', 16),
      uop('bonam', ['nguvi', 'nuocmam', 'duong', 'sa', 'hanhtim', 'toi'], 60),
      bac('noi', 0, 3), do_('daudieu', '2 thìa canh', 'b0'), phi('toi', 0, { text: 'Phi thơm tỏi, sả với dầu điều' }),
      muc('bowl', 'b0', { text: 'Cho bò vào nồi' }), xao(['bonam'], 0, 5, { text: 'Xào bò săn lại, thấm màu' }),
      nem([['tuongcachua', '2 thìa canh']], 'b0'), cho(['giavipho'], 'b0'), do_('nuocdua', '1 lít', 'b0'),
      nau('Đun sôi', 0, 10, { ev: ['foam'], text: 'Đun sôi, hớt bọt' }), lua(0, 1),
      nau('Hầm', 0, 90, { ev: ['dry', 'foam'], text: 'Hầm lửa nhỏ 1 giờ 30 phút đến khi bò mềm' }),
      cat('carot', 6, 'khúc lăn'), cho(['carot'], 'b0'), nau('Nấu', 0, 15, { text: 'Nấu thêm 15 phút cho cà rốt mềm' }),
      nem([['botnang', '1 thìa canh pha nước'], ['muoi', '1 thìa cà phê']], 'b0', { text: 'Thêm bột năng cho sánh, nêm lại' }), lua(0, 0),
      muc('b0', 'plate'), cho(['banhmi'], 'plate', { text: 'Dọn kèm bánh mì' }), rac(['rauthom'], 5)
    ] });

  M({ id: 'cha-gio', name: 'Chả giò (nem rán)', meal: 'toi', tier: 4, icon: '🌯', serve: 'dia', serves: 4,
    desc: 'Nem rán vàng giòn rụm, nhân thịt, tôm, miến, mộc nhĩ, cà rốt, chấm nước mắm chua ngọt.',
    ing: [['thitbam', '400 g'], ['tom', '200 g'], ['mien', '50 g'], ['moc', '5 tai'], ['carot', '1 củ'], ['hanhtim', '3 củ'], ['trung', '1 quả'], ['vonem', '20 lá'], ['dau', '500 ml'], ['nuocmam', '4 thìa canh'], ['duong', '3 thìa canh'], ['tieu', '1 thìa cà phê'], ['chanh', '1 quả'], ['xalach', '1 cây'], ['rauthom', '1 nắm']],
    tips: ['Nhân phải khô ráo, vắt kiệt nước miến và rau để nem không bị bục.', 'Chiên lửa vừa, dầu ngập nem; chiên 2 lần cho giòn lâu.'],
    steps: [
      ngam('mien', 10, 'nước ấm'), cat('mien', 4, 'khúc ngắn'), ngam('moc', 15, 'nước ấm'), bam('moc', 16),
      got('carot', 4), thai('carot', 8, 'sợi'), got('tom', 4), bam('tom', 18), got('hanhtim'), bam('hanhtim', 14),
      cho(['thitbam', 'tom', 'mien', 'moc', 'carot', 'hanhtim'], 'bowl', { text: 'Cho toàn bộ nhân vào tô' }), dapTrung(1, 'bowl'),
      nem([['nuocmam', '1 thìa canh'], ['tieu', '1 thìa cà phê']], 'bowl'), tron('bowl', 4, { text: 'Trộn nhân thật đều, quện chặt' }),
      cuon(4, 'chagio', { text: 'Đặt nhân lên lá nem, gấp mép và cuộn chặt 4 cuốn', seq: ['up', 'left', 'right', 'up'] }),
      bac('chao', 0, 2), do_('dau', '500 ml', 'b0'), nau('Đun sôi', 0, 3, { text: 'Đun nóng dầu' }), cho(['chagio'], 'b0'),
      chien('chagio', 0, 2, 12, { text: 'Chiên nem vàng đều, lăn trở nhẹ tay' }), muc('b0', 'tray', { text: 'Vớt nem để ráo dầu' }), lua(0, 0),
      nem([['nuocmam', '3 thìa canh'], ['duong', '3 thìa canh'], ['chanh', '1/2 quả'], ['nuoc', '6 thìa canh']], 'bowl', { text: 'Pha nước mắm chua ngọt' }),
      cat('chagio', 4, 'đôi'), cho(['chagio', 'xalach', 'rauthom'], 'plate', { text: 'Bày nem với rau sống ra đĩa' })
    ] });

  M({ id: 'banh-xeo', name: 'Bánh xèo', meal: 'toi', tier: 4, icon: '🥞', serve: 'dia', serves: 4,
    desc: 'Vỏ bánh vàng giòn rụm nghệ và nước cốt dừa, nhân tôm thịt giá đỗ, cuốn rau chấm mắm.',
    ing: [['botbanhxeo', '300 g'], ['cotdua', '200 ml'], ['nuoc', '500 ml'], ['bachi', '250 g'], ['tom', '250 g'], ['gia', '200 g'], ['hanhla', '3 nhánh'], ['hanhtim', '2 củ'], ['dau', '6 thìa canh'], ['xalach', '1 cây'], ['rauthom', '1 nắm'], ['nuocmam', '3 thìa canh'], ['duong', '3 thìa canh'], ['chanh', '1 quả'], ['muoi', '1/2 thìa cà phê']],
    tips: ['Bột để nghỉ 30 phút; chảo thật nóng, láng bột thật mỏng mới giòn.', 'Nghe tiếng "xèo" là chảo đủ nóng. Đậy nắp 1 phút rồi mở ra cho bánh giòn.'],
    steps: [
      nem([['botbanhxeo', '300 g'], ['cotdua', '200 ml'], ['nuoc', '500 ml']], 'bowl', { text: 'Pha bột với nước cốt dừa và nước' }),
      thai('hanhla', 6, 'nhỏ'), cho(['hanhla'], 'bowl'), tron('bowl', 3, { text: 'Khuấy bột mịn' }), doi(30, 'Để bột nghỉ 30 phút'),
      rua('bachi', { muoi: 1 }), thai('bachi', 8, 'lát mỏng'), got('tom', 4), rua('gia'), got('hanhtim'), thai('hanhtim', 5),
      bac('chao', 0, 3), do_('dau', '2 thìa canh', 'b0'), phi('hanhtim', 0), cho(['bachi', 'tom'], 'b0'),
      xao(['bachi', 'tom'], 0, 2, { text: 'Xào tôm thịt săn lại' }),
      nem([['botlong', '1 muôi']], 'b0', { text: 'Đổ một muôi bột, xoay chảo láng thật mỏng' }), cho(['gia'], 'b0'),
      nau('Hấp', 0, 1, { text: 'Đậy nắp 1 phút cho bánh chín' }), chien('bachi', 0, 1, 3, { text: 'Mở nắp, chiên đến khi vỏ bánh vàng giòn' }),
      cuon(1, 'banhcuon', { text: 'Gấp đôi bánh xèo', seq: ['left'] }), lua(0, 0), muc('b0', 'plate'),
      nem([['nuocmam', '3 thìa canh'], ['duong', '3 thìa canh'], ['chanh', '1/2 quả']], 'bowl', { text: 'Pha nước mắm chua ngọt' }),
      cho(['xalach', 'rauthom'], 'plate', { text: 'Dọn kèm rau sống' })
    ] });

  M({ id: 'lau-thai', name: 'Lẩu Thái hải sản', meal: 'toi', tier: 4, icon: '🍲', serve: 'to', serves: 5,
    desc: 'Nồi lẩu chua cay đậm vị sả, riềng, lá chanh, nước cốt dừa, đầy tôm mực nấm.',
    ing: [['xuongheo', '700 g'], ['tom', '400 g'], ['muc', '400 g'], ['nam', '200 g'], ['cachua', '3 quả'], ['sa', '4 cây'], ['rieng', '1 nhánh'], ['lachanh', '8 lá'], ['ot', '3 quả'], ['giavilau', '1 gói'], ['cotdua', '200 ml'], ['chanh', '1 quả'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['muoi', '1 thìa cà phê'], ['nuoc', '3 lít'], ['bun', '500 g'], ['raumuong', '1 bó']],
    tips: ['Đập dập sả, riềng để nước lẩu thơm mạnh; chanh vắt sau cùng kẻo đắng.', 'Nhúng hải sản vừa chín là vớt, lâu sẽ dai.'],
    steps: [
      rua('xuongheo', { muoi: 1 }), bac('noilon', 0, 3), do_('nuoc', '3 lít', 'b0'), cho(['xuongheo'], 'b0'),
      nau('Hầm', 0, 60, { ev: ['foam', 'foam'], text: 'Hầm xương 1 giờ, hớt bọt' }),
      rua('sa'), dap('sa', 2), dap('rieng'), cho(['sa', 'rieng', 'lachanh'], 'b0'),
      rua('cachua'), thai('cachua', 6, 'múi cau'), cho(['cachua'], 'b0'), nau('Nấu', 0, 15, { text: 'Nấu 15 phút cho thơm' }),
      nem([['giavilau', '1 gói'], ['nuocmam', '3 thìa canh'], ['duong', '2 thìa canh'], ['cotdua', '200 ml']], 'b0'),
      rua('tom'), got('tom', 4, { text: 'Cắt râu tôm' }), rua('muc', { muoi: 1 }), cat('muc', 6, 'khoanh'), cat('nam', 4, 'đôi'),
      nem([['chanh', '1 quả']], 'b0', { text: 'Vắt chanh vào nồi' }), cho(['tom', 'muc', 'nam'], 'b0'),
      nau('Nấu', 0, 4, { ev: ['boil'], text: 'Nhúng hải sản 4 phút' }), lua(0, 1),
      muc('b0', 'plate', { text: 'Múc lẩu ra nồi lẩu bàn' }), rac(['ot', 'lachanh'], 6)
    ] });

  /* ============================== ĂN VẶT & CHÈ ============================== */
  M({ id: 'goi-cuon', name: 'Gỏi cuốn tôm thịt', meal: 'anvat', tier: 1, icon: '🌯', serve: 'dia', serves: 3,
    desc: 'Bánh tráng cuốn tôm, thịt, bún và rau thơm, chấm tương đậu phộng béo bùi.',
    ing: [['tom', '200 g'], ['bachi', '200 g'], ['bun', '200 g'], ['banhtrang', '10 lá'], ['xalach', '1 cây'], ['rauthom', '1 nắm'], ['hanhla', '3 nhánh'], ['nuoc', '1.5 lít'], ['muoi', '1/2 thìa cà phê'], ['dauphong', '2 thìa canh'], ['tuongot', 'tuỳ thích']],
    tips: ['Nhúng bánh tráng qua nước thật nhanh, đặt ra đĩa vài giây là dẻo.', 'Xếp tôm mặt đỏ ra ngoài để cuốn nhìn đẹp mắt.'],
    steps: [
      rua('bachi', { muoi: 1 }), bac('noi', 0, 3), do_('nuoc', '1.5 lít', 'b0'), cho(['bachi'], 'b0'), nem([['muoi', '1/2 thìa cà phê']], 'b0'),
      nau('Luộc', 0, 20, { text: 'Luộc thịt 20 phút' }), muc('b0', 'tray', { only: ['bachi'], text: 'Vớt thịt ra' }), thai('bachi', 8, 'lát mỏng'),
      cho(['tom'], 'b0'), nau('Luộc', 0, 3, { text: 'Luộc tôm 3 phút' }), muc('b0', 'tray', { text: 'Vớt tôm' }), lua(0, 0),
      got('tom', 4), cat('tom', 4, 'đôi theo chiều dọc'), rua('xalach'), rua('rauthom'),
      cuon(3, 'goicuon', { text: 'Xếp rau, bún, thịt, tôm lên bánh tráng, cuốn chặt 3 cuốn' }),
      cho(['goicuon'], 'plate', { text: 'Xếp gỏi cuốn ra đĩa' }), rac(['dauphong'], 4, { text: 'Rắc đậu phộng lên chén tương' })
    ] });

  M({ id: 'che-chuoi', name: 'Chè chuối nước cốt dừa', meal: 'anvat', tier: 1, icon: '🍌', serve: 'chen', serves: 4,
    desc: 'Chuối sứ chín ngọt, bột báng, nước cốt dừa béo thơm, rắc đậu phộng.',
    ing: [['chuoi', '6 quả'], ['cotdua', '400 ml'], ['botnang', '2 thìa canh'], ['duong', '4 thìa canh'], ['muoi', '1 chút'], ['dauphong', '2 thìa canh'], ['nuoc', '600 ml']],
    tips: ['Ướp chuối với chút đường 15 phút cho chuối dẻo và ngả màu hồng.', 'Nấu lửa nhỏ và khuấy đều khi cho nước cốt dừa để không bị tách dầu.'],
    steps: [
      got('chuoi', 4), cat('chuoi', 4, 'khúc xéo'), uop('chuoi', ['duong', 'muoi'], 15),
      bac('noi', 0, 2), do_('nuoc', '600 ml', 'b0'), nau('Đun sôi', 0, 5, { text: 'Đun sôi nước' }), muc('bowl', 'b0', { text: 'Cho chuối vào nồi' }),
      nau('Nấu', 0, 8, { ev: ['stir'], text: 'Nấu chuối 8 phút' }), lua(0, 1), do_('cotdua', '400 ml', 'b0'),
      nem([['duong', '3 thìa canh'], ['botnang', '2 thìa canh pha nước']], 'b0'), khuay(0, 2, 'Khuấy đều đến khi chè sánh'),
      lua(0, 0), muc('b0', 'plate'), rac(['dauphong'], 4)
    ] });

  M({ id: 'nom-du-du', name: 'Nộm đu đủ', meal: 'anvat', tier: 1, icon: '🥗', serve: 'dia', serves: 3,
    desc: 'Đu đủ xanh giòn, cà rốt, rau thơm trộn nước mắm chua ngọt, rắc đậu phộng.',
    ing: [['dudu', '1/2 quả'], ['carot', '1 củ'], ['rauthom', '1 nắm'], ['toi', '3 tép'], ['ot', '1 quả'], ['chanh', '1 quả'], ['nuocmam', '2 thìa canh'], ['duong', '2 thìa canh'], ['giam', '1 thìa canh'], ['dauphong', '3 thìa canh'], ['muoi', '1 thìa cà phê']],
    tips: ['Bóp đu đủ với muối rồi xả nước lạnh, vắt ráo để nộm giòn.', 'Trộn nộm ngay trước khi ăn để không bị ra nước.'],
    steps: [
      got('dudu', 6), thai('dudu', 10, 'sợi'), got('carot', 4), thai('carot', 8, 'sợi'),
      uop('dudu', ['muoi'], 10, { text: 'Bóp đu đủ với muối, để 10 phút rồi xả nước, vắt ráo' }),
      got('toi'), bam('toi', 14), bam('ot', 10),
      nem([['nuocmam', '2 thìa canh'], ['duong', '2 thìa canh'], ['giam', '1 thìa canh'], ['chanh', '1/2 quả']], 'bowl', { text: 'Thêm nước mắm, đường, giấm, chanh' }),
      cho(['carot', 'rauthom', 'toi', 'ot'], 'bowl'), tron('bowl', 3, { text: 'Trộn đều nộm' }), doi(5, 'Để 5 phút cho ngấm'),
      muc('bowl', 'plate'), rac(['dauphong', 'rauthom'], 5)
    ] });

  M({ id: 'che-dau-den', name: 'Chè đậu đen', meal: 'anvat', tier: 1, icon: '🫘', serve: 'chen', serves: 4,
    desc: 'Đậu đen ninh bở mà vẫn nguyên hạt, nước chè ngọt thanh, ăn nóng hay với đá đều ngon.',
    ing: [['dauden', '200 g'], ['duong', '150 g'], ['muoi', '1 chút'], ['nuoc', '1.5 lít'], ['cotdua', '100 ml']],
    tips: ['Ngâm đậu đen 4 tiếng để nhanh mềm, nở đều.', 'Cho đường khi đậu đã mềm, cho sớm đậu sẽ bị cứng.'],
    steps: [
      vo('dauden', { text: 'Đãi sạch đậu đen, bỏ hạt lép' }), ngam('dauden', 240, 'nước'),
      bac('noi', 0, 3), do_('nuoc', '1.5 lít', 'b0'), cho(['dauden'], 'b0'),
      nau('Đun sôi', 0, 8, { ev: ['foam'], text: 'Đun sôi, hớt bọt' }), lua(0, 1),
      nau('Ninh', 0, 50, { ev: ['dry'], text: 'Ninh lửa nhỏ 50 phút đến khi đậu bở' }),
      nem([['duong', '150 g'], ['muoi', '1 chút']], 'b0'), nau('Nấu', 0, 10, { ev: ['stir'], text: 'Nấu thêm 10 phút cho đậu ngấm đường' }),
      lua(0, 0), muc('b0', 'plate'), nem([['cotdua', '2 thìa canh']], 'plate', { text: 'Rưới nước cốt dừa lên chén chè' })
    ] });

  M({ id: 'che-bap', name: 'Chè bắp', meal: 'anvat', tier: 2, icon: '🌽', serve: 'chen', serves: 4,
    desc: 'Bắp nếp ngọt dẻo nấu cùng bột báng, nước cốt dừa béo thơm – món chè miền Nam.',
    ing: [['bap', '3 trái'], ['botnang', '2 thìa canh'], ['duong', '120 g'], ['cotdua', '300 ml'], ['muoi', '1 chút'], ['nuoc', '1.2 lít']],
    tips: ['Dùng lõi bắp nấu lấy nước trước thì chè ngọt tự nhiên hơn.', 'Vừa rót bột năng vừa khuấy để chè sánh mịn, không vón cục.'],
    steps: [
      got('bap', 5, { text: 'Lột vỏ, bỏ râu bắp' }), rua('bap'), cat('bap', 6, 'tuốt hạt', { text: 'Dùng dao tuốt hạt bắp' }),
      bac('noi', 0, 3), do_('nuoc', '1.2 lít', 'b0'), cho(['bap'], 'b0'),
      nau('Nấu', 0, 20, { ev: ['foam'], text: 'Nấu bắp 20 phút cho mềm' }), lua(0, 1),
      nem([['duong', '120 g'], ['muoi', '1 chút']], 'b0'), nem([['botnang', '2 thìa canh pha nước']], 'b0', { text: 'Rót nước bột năng vào nồi' }),
      khuay(0, 3, 'Khuấy đều tay đến khi chè sánh trong'), lua(0, 0),
      bac('xoong', 1, 1), do_('cotdua', '300 ml', 'b1'), nem([['muoi', '1 chút']], 'b1'), nau('Đun sôi', 1, 2, { text: 'Đun nước cốt dừa vừa sôi' }), lua(1, 0),
      muc('b0', 'plate'), muc('b1', 'plate', { text: 'Chan nước cốt dừa lên chè' })
    ] });

  M({ id: 'banh-flan', name: 'Bánh flan', meal: 'anvat', tier: 3, icon: '🍮', serve: 'chen', serves: 6,
    desc: 'Bánh flan mềm mịn, béo vị trứng sữa, lớp caramel đắng nhẹ óng ánh.',
    ing: [['trung', '5 quả'], ['suatuoi', '400 ml'], ['suadac', '150 ml'], ['duong', '100 g'], ['vani', 'vài giọt'], ['nuoc', '1 lít']],
    tips: ['Thắng đường lửa nhỏ, không khuấy, đến màu cánh gián thì tắt bếp ngay.', 'Lọc hỗn hợp trứng sữa qua rây và hấp lửa nhỏ, hé nắp để bánh không rỗ.'],
    steps: [
      bac('xoong', 1, 1), nem([['duong', '60 g'], ['nuoc', '2 thìa canh']], 'b1', { text: 'Cho đường và chút nước vào xoong' }),
      nau('Đun sôi', 1, 6, { ev: ['boil'], text: 'Thắng đường đến màu cánh gián, không khuấy' }), lua(1, 0),
      muc('b1', 'plate', { text: 'Rót caramel vào đáy khuôn' }),
      dapTrung(5, 'bowl'), tron('bowl', 3, { text: 'Đánh tan trứng nhẹ tay, không tạo bọt' }),
      bac('xoong', 1, 1), nem([['suatuoi', '400 ml'], ['suadac', '150 ml']], 'b1'), nau('Đun sôi', 1, 3, { text: 'Hâm ấm sữa, không để sôi' }), lua(1, 0),
      muc('b1', 'bowl', { text: 'Từ từ đổ sữa ấm vào trứng, vừa đổ vừa khuấy' }), nem([['vani', 'vài giọt']], 'bowl'),
      tron('bowl', 2, { text: 'Khuấy nhẹ rồi lọc qua rây' }), muc('bowl', 'plate', { text: 'Rót hỗn hợp vào khuôn' }),
      bac('xuhap', 0, 2), do_('nuoc', '1 lít', 'b0', { text: 'Đổ nước vào nồi hấp' }), cho(['trung'], 'b0', { text: 'Xếp khuôn flan vào xửng' }), lua(0, 1),
      nau('Hấp', 0, 25, { ev: ['boil', 'dry'], text: 'Hấp lửa nhỏ 25 phút, hé nắp' }), lua(0, 0),
      doi(120, 'Để nguội rồi cho vào tủ lạnh 2 giờ'), muc('b0', 'plate', { text: 'Lật khuôn ra đĩa' })
    ] });

  /* ---------- HOÀN THIỆN: thay {b0}/{b1}/… bằng tên dụng cụ, tính tổng thời gian ---------- */
  var SERVE = { to: 'tô', dia: 'đĩa', chen: 'chén' };
  R.forEach(function (r, ri) {
    var ves = [null, null];
    r.order = ri;
    r.steps.forEach(function (s, i) {
      s.idx = i;
      if (s.type === 'stove' && s.vessel) ves[s.burner] = s.vessel;
      var repl = { b0: ves[0] ? G.VESSEL[ves[0]].n : 'nồi', b1: ves[1] ? G.VESSEL[ves[1]].n : 'chảo', bowl: 'tô trộn', plate: SERVE[r.serve] || 'đĩa', tray: 'rổ' };
      s.text = s.text.replace(/\{(\w+)\}/g, function (_, k) { return repl[k] || k; });
      s.text = s.text.charAt(0).toUpperCase() + s.text.slice(1);
      s.vesselAt = [ves[0], ves[1]];
    });
    r.realTotal = r.steps.reduce(function (a, s) { return a + s.real; }, 0);
  });
  G.RECIPES = R;
  G.RECIPE = {}; R.forEach(function (r) { G.RECIPE[r.id] = r; });

  /* ---------- 12 MÂM CƠM (nấu liền 3 món, có giới hạn thời gian) ---------- */
  G.MAM = [
    { id: 'm1', ten: 'Cơm nhà giản dị', meal: 'trua', dishes: ['trung-chien-hanh', 'canh-rau-ngot', 'rau-muong-xao-toi'] },
    { id: 'm2', ten: 'Bữa sáng ấm bụng', meal: 'sang', dishes: ['banh-mi-op-la', 'chao-ga', 'goi-cuon'] },
    { id: 'm3', ten: 'Cơm tối ngày mưa', meal: 'toi', dishes: ['ga-luoc', 'canh-bi-do', 'ca-tim-mo-hanh'] },
    { id: 'm4', ten: 'Cơm chiều miền Bắc', meal: 'toi', dishes: ['thit-luoc', 'dau-phu-sot-ca', 'canh-rau-ngot'] },
    { id: 'm5', ten: 'Mâm cơm Tết', meal: 'trua', dishes: ['thit-kho-trung', 'canh-kho-qua', 'cha-gio'] },
    { id: 'm6', ten: 'Bữa trưa miền Tây', meal: 'trua', dishes: ['ca-kho-to', 'canh-chua-ca-loc', 'rau-muong-xao-toi'] },
    { id: 'm7', ten: 'Cuối tuần sum vầy', meal: 'toi', dishes: ['suon-xao-chua-ngot', 'canh-cua-mong-toi', 'nom-du-du'] },
    { id: 'm8', ten: 'Đãi khách', meal: 'toi', dishes: ['bo-luc-lac', 'ga-rang-muoi', 'lau-thai'] },
    { id: 'm9', ten: 'Cơm văn phòng', meal: 'trua', dishes: ['com-chien-duong-chau', 'bo-xao-hanh-tay', 'canh-bi-do'] },
    { id: 'm10', ten: 'Chợ quê', meal: 'toi', dishes: ['thit-rang-chay-canh', 'ca-ro-phi-sot-ca', 'canh-cua-mong-toi'] },
    { id: 'm11', ten: 'Tiệc chè ngọt', meal: 'anvat', dishes: ['che-chuoi', 'che-bap', 'banh-flan'] },
    { id: 'm12', ten: 'Đại tiệc Bếp trưởng', meal: 'toi', dishes: ['bo-kho', 'tom-rang-thit', 'banh-xeo'] }
  ];
})();
