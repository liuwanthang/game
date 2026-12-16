// =====================================================================
//  GIAO DIỆN (HTML): thanh máu/no/nước, nhiệm vụ, thông báo, bảng chế tạo,
//  túi đồ, ra khơi, menu, màn hình tiêu đề, hồi sinh, kết thúc.
// =====================================================================
const UI = { bang: null, tabCT: 'tatCa', chonTui: null, demBao: 0, cu: {}, laCamUng: false };
const $ = id => document.getElementById(id);
const tamDung = () => !!UI.bang || !S;

// ---------- Mô tả vật phẩm ----------
const MO_TA_CT = {
  luaTrai: 'Nấu ăn, sưởi ấm. Sói sợ lửa không dám lại gần.',
  banCheTao: 'Mở thêm nhiều công thức chế tạo.',
  leuLa: 'Ngủ qua đêm (khi trời tối) và lưu chỗ hồi sinh.',
  luongDat: 'Gieo Hạt Giống, 1 ngày sau thu hoạch khoai lang.',
  hangRao: 'Chắn đường thú dữ.',
  bayThu: 'Gai nhọn làm bị thương thú dẫm phải.',
  loNung: 'Luyện quặng sắt thành Thỏi Sắt.',
};
function moTaVat(id) {
  const v = VAT[id]; if (!v) return '';
  switch (v.loai) {
    case 'an': {
      const p = [];
      if (v.an[0]) p.push((v.an[0] > 0 ? '+' : '') + v.an[0] + ' no');
      if (v.an[1]) p.push('+' + v.an[1] + ' nước');
      if (v.an[2]) p.push((v.an[2] > 0 ? '+' : '') + v.an[2] + ' máu');
      if (v.giaiDoc) p.push('giải độc');
      return p.join(', ');
    }
    case 'trang': {
      const p = [];
      if (v.danh) p.push('⚔️ Sát thương ' + v.danh + (v.xa ? ' (bắn xa, cần ' + VAT[v.xa].ten + ')' : ''));
      if (v.thu) p.push('🛡️ Giảm ' + Math.round(v.thu * 100) + '% sát thương');
      if (v.toc) p.push('👟 Chạy nhanh hơn ' + Math.round(v.toc * 100) + '%');
      if (v.mauThem) p.push('❤️ +' + v.mauThem + ' máu tối đa');
      if (v.hoiMau) p.push('Hồi máu dần');
      if (v.sang) p.push('💡 Soi sáng ' + (v.chay ? '(cháy ' + Math.round(CB.DUOC_CHAY / 60 * 10) / 10 + ' phút đêm)' : 'mãi mãi'));
      if (v.chiuNhiet) p.push('🔥 Chịu được hơi nóng núi lửa');
      if (v.am) p.push('Giữ ấm mùa Đông');
      if (v.o === 'mu') p.push('Che nắng mùa Hạ');
      return p.join(' · ');
    }
    case 'cu':
      if (v.cong === 'riu') return 'Chặt cây (bậc ' + v.bac + ')';
      if (v.cong === 'cuoc') return 'Đập đá, đào quặng (bậc ' + v.bac + ')';
      if (v.cong === 'can') return 'Câu cá ở bờ nước';
      if (v.cong === 'binh') return 'Múc ' + v.muc + ' Nước Sạch mỗi lần uống ở hồ';
      return '';
    case 'ct': return MO_TA_CT[id] || '';
    case 'thuyen': return v.den === 4 ? 'Vượt biển trở về nhà!' : 'Đi tới ' + DAO[v.den].ten;
    case 'ngoc': return 'Chìa khoá để đóng thuyền tới đảo tiếp theo';
    case 'dung': return v.no ? 'Ném nổ tung đá và quái (phím G)' : 'Đạn cho cung/nỏ';
    case 'tn': return 'Nguyên liệu';
  }
  return '';
}

// ---------- HUD ----------
function datRong(el, k) { const s = Math.max(0, Math.min(100, k)).toFixed(1) + '%'; if (el._w !== s) { el.style.width = s; el._w = s; } }
function datChu(el, s) { if (el._s !== s) { el.textContent = s; el._s = s; } }
function capNhatHUD() {
  if (!S) return;
  const P = S.p, mm = mauToiDa();
  datRong($('tMau'), P.mau / mm * 100); datRong($('tNo'), P.no); datRong($('tNuoc'), P.nuoc);
  datChu($('sMau'), Math.ceil(Math.max(0, P.mau)) + '/' + mm);
  $('tkMau').classList.toggle('nguy', P.mau < mm * 0.3);
  $('tkNo').classList.toggle('nguy', P.no < 20);
  $('tkNuoc').classList.toggle('nguy', P.nuoc < 20);
  const p = phanNgay(), gio = Math.floor((p * 24 + 6) % 24), phut = Math.floor(((p * 24 + 6) % 1) * 60 / 10) * 10;
  const m = MUA[muaSo()];
  let tt = DAO[S.dao].ten + ' · Ngày ' + ngay() + ' · ' + m.icon + ' ' + m.ten + ' · ' + (laDem() ? '🌙' : '☀️') + ' ' + gio + ':' + String(phut).padStart(2, '0');
  if (troiMua()) tt += ' · 🌧️';
  if (P.doc > 0) tt += ' · 🤢 Trúng độc';
  datChu($('trangThai'), tt);
  const nv = NHIEM_VU[S.nv];
  datChu($('nhiemVu'), nv ? '📜 ' + nv.ten + ': ' + nv.moTa + (tienDoNV(nv) ? ' (' + tienDoNV(nv) + ')' : '') : '🏝️ Bạn đã hoàn thành mọi nhiệm vụ!');
  datChu($('autoTin'), S.auto ? (R.autoTin || '🤖 Auto đang bật') : '');
  // Trùm
  const q = R.trum;
  if (q && q.thuc && q.mau > 0) {
    $('trumBar').classList.remove('an'); datChu($('trumTen'), q.d.ten); datRong($('trumMau'), q.mau / q.mauMax * 100);
  } else $('trumBar').classList.add('an');
  // Nút theo ngữ cảnh
  $('nutKhoi').classList.toggle('an', !(daoDiDuoc() > 0 && coTheRaKhoi()));
  $('nutBom').classList.toggle('an', !co('thuocNo'));
  $('nutAuto').classList.toggle('bat', !!S.auto);
  UI.demGoiY = (UI.demGoiY || 0) - 1;
  if (UI.demGoiY <= 0) { UI.demGoiY = 8; const g = goiYHanhDong(); datChu($('iconHD'), g[0]); datChu($('chuHD'), g[1]); datChu($('goiYPhim'), g[1] ? 'Space: ' + g[1] : ''); }
}
// Biểu tượng nút hành động theo thứ đang ở trước mặt
function goiYHanhDong() {
  const P = S.p;
  if (R.cau) return [R.cau.can ? '❗' : '🎣', R.cau.can ? 'Giật!' : 'Chờ cá...'];
  const vk = tb('vuKhi'), xa = vk && vk.xa && co(vk.xa) > 0;
  if (quaiGan(P.x, P.y, xa ? 300 : (vk ? vk.tam : 40) + 22)) return [xa ? '🏹' : '⚔️', 'Đánh'];
  const n = nutGan(P.x + P.hx * 16, P.y + P.hy * 16, CB.TAM_VOI);
  if (n) { const d = NUT[n.t]; return [d.cong === 'riu' ? '🪓' : d.cong === 'cuoc' ? '⛏️' : '🤲', d.cong === 'riu' ? 'Chặt' : d.cong === 'cuoc' ? 'Đập' : 'Hái']; }
  const c = ctGan(P.x, P.y, 52);
  if (c) return [VAT[c.t].icon, c.t === 'leuLa' ? 'Ngủ' : c.t === 'luongDat' ? 'Trồng' : 'Mở'];
  for (const d of [20, 36]) {
    const t = oCua(P.x + P.hx * d, P.y + P.hy * d);
    if (t === T.HO) return ['💧', 'Uống'];
    if (t === T.SAU || t === T.NONG) return ['🎣', 'Câu cá'];
  }
  return ['✋', ''];
}

// ---------- Thông báo ----------
function bao(msg) {
  const box = $('bao'), cu = [...box.children];
  if (cu.some(e => e.textContent === msg)) return;
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.removeChild(box.firstChild);
  setTimeout(() => { el.classList.add('mo'); setTimeout(() => el.remove(), 500); }, 2800);
}
function banner(a, b) {
  const el = $('banner');
  el.innerHTML = '<b></b><span></span>';
  el.firstChild.textContent = a; el.lastChild.textContent = b || '';
  el.classList.remove('hien'); void el.offsetWidth; el.classList.add('hien');
  clearTimeout(UI.tBanner); UI.tBanner = setTimeout(() => el.classList.remove('hien'), 3200);
}

// ---------- Bảng (overlay) ----------
function moBang(html, lop) {
  const l = $('lop');
  l.innerHTML = '<div class="bang ' + (lop || '') + '">' + html + '</div>';
  l.classList.add('hien');
  UI.bang = lop || 'bang';
  IN.giu = false; IN.bam = false;
}
function dongBang() { $('lop').classList.remove('hien'); $('lop').innerHTML = ''; UI.bang = null; }
function nutDong() { return '<button class="dong" data-lenh="dong" aria-label="Đóng">✕</button>'; }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function chipVat(id, n, du) { const v = VAT[id]; return '<span class="chip ' + (du ? 'du' : 'thieu') + '">' + v.icon + ' ' + esc(v.ten) + ' ' + co(id) + '/' + n + '</span>'; }

// Bảng chế tạo
function bangCheTao(tab) {
  if (tab) UI.tabCT = tab;
  const ds = CONG_THUC.filter(c => moCT(c) && (UI.tabCT === 'tatCa' || c.nhom === UI.tabCT));
  ds.sort((a, b) => (coTheChe(b) - coTheChe(a)) || (ganTram(b.tram) - ganTram(a.tram)) || a.so - b.so);
  const khoa = CONG_THUC.filter(c => !moCT(c)).length;
  let h = nutDong() + '<h2>🔨 Chế tạo</h2><div class="tabs">';
  for (const n of NHOM_CT) h += '<button class="tab ' + (UI.tabCT === n.id ? 'chon' : '') + '" data-lenh="tabCT" data-g="' + n.id + '">' + n.ten + '</button>';
  h += '</div><div class="dsCT">';
  for (const c of ds) {
    const v = VAT[c.ra], ok = coTheChe(c), gan = ganTram(c.tram);
    h += '<div class="the ' + (ok ? 'duoc' : '') + '"><div class="icon to">' + v.icon + '</div><div class="nd"><b>' + esc(v.ten) + (c.sl > 1 ? ' ×' + c.sl : '') + '</b>'
      + (co(c.ra) && v.loai !== 'tn' && v.loai !== 'an' && v.loai !== 'dung' ? ' <small class="co">(đã có ' + co(c.ra) + ')</small>' : '')
      + '<div class="mt">' + esc(moTaVat(c.ra)) + '</div><div class="nl">';
    for (const k in c.vao) h += chipVat(k, c.vao[k], co(k) >= c.vao[k]);
    if (c.can) for (const k in c.can) h += chipVat(k, c.can[k], co(k) >= c.can[k]).replace('chip', 'chip khoa');
    if (c.tram) h += '<span class="chip tram ' + (gan ? 'du' : 'thieu') + '">📍 gần ' + VAT[c.tram].icon + ' ' + VAT[c.tram].ten + '</span>';
    h += '</div></div><button class="nutChe" data-lenh="che" data-so="' + c.so + '" ' + (ok ? '' : 'disabled') + '>Chế</button></div>';
  }
  if (!ds.length) h += '<p class="trong">Chưa có công thức trong nhóm này.</p>';
  h += '</div>' + (khoa ? '<p class="ghiChu">🔒 Còn ' + khoa + ' công thức sẽ mở khi tới đảo mới.</p>' : '');
  const cuon = document.querySelector('.dsCT') ? document.querySelector('.dsCT').scrollTop : 0;
  moBang(h, 'cheTao');
  if (tab === undefined && cuon) document.querySelector('.dsCT').scrollTop = cuon;
}

// Bảng túi đồ
const TEN_O = { vuKhi: 'Vũ khí', giap: 'Áo giáp', mu: 'Mũ', den: 'Đèn', giay: 'Giày', trangSuc: 'Trang sức' };
const THU_TU_LOAI = { trang: 0, cu: 1, an: 2, dung: 3, thuyen: 4, ngoc: 5, tn: 6 };
function bangTui() {
  let h = nutDong() + '<h2>🎒 Túi đồ</h2><div class="oTrang">';
  for (const o in TEN_O) {
    const id = S.p.trangBi[o];
    h += '<div class="oTB ' + (id ? 'co' : '') + '" data-lenh="chonTui" data-id="' + (id || '') + '"><div class="icon">' + (id ? VAT[id].icon : '·') + '</div><small>' + TEN_O[o] + '</small></div>';
  }
  h += '</div><div class="chiSo">❤️ ' + Math.ceil(S.p.mau) + '/' + mauToiDa() + ' · 🛡️ ' + Math.round(phongThu() * 100) + '% · ⚔️ ' + (tb('vuKhi') ? tb('vuKhi').danh : CB.SAT_THUONG_TAY) + ' · 🪓 bậc ' + bacCong('riu') + ' · ⛏️ bậc ' + bacCong('cuoc') + '</div><div class="luoi">';
  const ids = Object.keys(S.tui).sort((a, b) => (THU_TU_LOAI[VAT[a].loai] - THU_TU_LOAI[VAT[b].loai]) || VAT[a].ten.localeCompare(VAT[b].ten));
  for (const id of ids) {
    const v = VAT[id], dang = Object.values(S.p.trangBi).includes(id);
    h += '<button class="oVat ' + (UI.chonTui === id ? 'chon ' : '') + (dang ? 'dang' : '') + '" data-lenh="chonTui" data-id="' + id + '"' + (v.vien ? ' style="box-shadow: inset 0 0 0 2px ' + v.vien + '"' : '') + '><span class="icon">' + v.icon + '</span><b>' + S.tui[id] + '</b></button>';
  }
  if (!ids.length) h += '<p class="trong">Túi trống trơn. Hãy đi nhặt cành cây, đá, cỏ!</p>';
  h += '</div><div class="chiTiet">';
  const id = UI.chonTui && S.tui[UI.chonTui] ? UI.chonTui : null;
  if (id) {
    const v = VAT[id];
    h += '<div class="icon to">' + v.icon + '</div><div class="nd"><b>' + esc(v.ten) + '</b> ×' + S.tui[id] + '<div class="mt">' + esc(moTaVat(id)) + '</div></div>';
    if (v.loai === 'an') h += '<button class="nutChe" data-lenh="an" data-id="' + id + '">Ăn / Uống</button>';
    if (v.loai === 'trang') h += '<button class="nutChe" data-lenh="trangBi" data-id="' + id + '">' + (S.p.trangBi[v.o] === id ? 'Tháo' : 'Trang bị') + '</button>';
    if (id === 'thuocNo') h += '<button class="nutChe" data-lenh="bom">Ném</button>';
  } else h += '<p class="ghiChu">Chạm vào một món để xem và dùng.</p>';
  h += '</div>';
  moBang(h, 'tui');
}

// Bảng ra khơi
function bangRaKhoi() {
  const m = daoDiDuoc();
  let h = nutDong() + '<h2>⛵ Ra khơi</h2><p class="ghiChu">Chọn hòn đảo muốn tới. Tiến trình ở mỗi đảo (công trình, cây đã chặt) được giữ nguyên.</p><div class="dsDao">';
  for (let i = 0; i < DAO.length; i++) {
    const d = DAO[i], duoc = i <= m, dang = i === S.dao;
    h += '<button class="dao ' + (dang ? 'dang' : '') + '" data-lenh="khoi" data-i="' + i + '" ' + (!duoc || dang ? 'disabled' : '') + ' style="--m:' + d.mau + '"><b>' + (i + 1) + '. ' + d.ten + '</b><small>' + (dang ? 'Bạn đang ở đây' : duoc ? d.moTa : '🔒 Cần thuyền tốt hơn') + '</small></button>';
  }
  if (m >= 4) h += '<button class="dao venha" data-lenh="khoi" data-i="4"><b>🏠 Vượt biển về nhà</b><small>Kết thúc hành trình!</small></button>';
  h += '</div>';
  moBang(h, 'khoi');
}

// Menu
function bangMenu() {
  const cd = docCaiDat();
  moBang(nutDong() + '<h2>☰ Tạm dừng</h2><div class="dsNut">'
    + '<button data-lenh="dong">▶️ Chơi tiếp</button>'
    + '<button data-lenh="huongDan">📖 Hướng dẫn</button>'
    + '<button data-lenh="amThanh">' + (cd.tiengDong ? '🔊 Âm thanh: Bật' : '🔇 Âm thanh: Tắt') + '</button>'
    + '<button data-lenh="doHoa">' + (VE.dep ? '✨ Đồ hoạ: Đẹp' : '⚡ Đồ hoạ: Nhẹ') + '</button>'
    + '<button data-lenh="rung">' + (cd.rung ? '📳 Rung màn hình: Bật' : '📴 Rung màn hình: Tắt') + '</button>'
    + '<button data-lenh="veTieuDe">💾 Lưu và về màn hình chính</button>'
    + '</div><p class="ghiChu">Độ khó: ' + DOKHO().ten + ' · Đã chơi ' + Math.floor(S.tgChoi / 60) + ' phút. Game tự lưu mỗi ' + CB.GIAY_TU_LUU + ' giây.</p>', 'menu');
}
function bangHuongDan(quayLai) {
  moBang(nutDong() + '<h2>📖 Hướng dẫn</h2><div class="huongDan">'
    + '<p>Bé <b>An</b> bị dạt vào một hòn đảo hoang. Hãy thu thập, chế tạo, ăn uống đầy đủ, vượt qua 4 hòn đảo và hạ 3 trùm để đóng <b>Bè Lớn</b> trở về nhà!</p>'
    + '<table><tr><th>Việc</th><th>Máy tính</th><th>Điện thoại</th></tr>'
    + '<tr><td>Đi lại</td><td>WASD / phím mũi tên</td><td>Kéo ở nửa trái màn hình</td></tr>'
    + '<tr><td>Hành động: đánh, chặt, hái, uống, câu cá, mở bàn</td><td>Space / J (giữ để làm liên tục)</td><td>Nút tròn lớn bên phải</td></tr>'
    + '<tr><td>Ăn món phù hợp nhất</td><td>E</td><td>🍖</td></tr>'
    + '<tr><td>Chế tạo · Túi đồ</td><td>C · I</td><td>🔨 · 🎒</td></tr>'
    + '<tr><td>Auto thu thập</td><td>R</td><td>🤖</td></tr>'
    + '<tr><td>Ném thuốc nổ · Ra khơi · Bản đồ</td><td>G · B · M</td><td>🧨 · ⛵ · chạm bản đồ nhỏ</td></tr></table>'
    + '<ul><li>❤️ Máu tự hồi khi <b>no</b> 🍗 và <b>đủ nước</b> 💧 (trên một nửa). Đói hoặc khát hết thì mất máu.</li>'
    + '<li>Uống nước ở <b>hồ nước ngọt</b> (màu xanh trong đất liền). Có Bát Dừa thì múc thêm Nước Sạch mang theo.</li>'
    + '<li>Đồ sống ăn hơi đau bụng: hãy <b>nướng ở Lửa Trại</b>. Sói Bóng Đêm sợ lửa.</li>'
    + '<li>Ban đêm có thú dữ. Ngủ trong <b>Lều Lá</b> để qua đêm nhanh và lưu chỗ hồi sinh.</li>'
    + '<li>4 mùa: Hạ nắng (đội mũ đỡ khát), Thu mưa, Đông lạnh (ở gần lửa hoặc mặc giáp da).</li>'
    + '<li>Trùm có <b>vòng đỏ</b> báo trước đòn đánh: chạy ra khỏi vòng để né. Chạy xa quá trùm sẽ hồi máu.</li>'
    + '<li>Bật 🤖 Auto để bé An tự chặt cây, đập đá, hái quả gần đó. Gặp thú dữ, auto dừng lại để bạn tự đánh.</li></ul></div>'
    + (quayLai ? '<button class="nutChe rong" data-lenh="veTieuDe">⬅ Quay lại</button>' : ''), 'huongDanBang');
}

// Màn hình tiêu đề
function manHinhTieuDe() {
  const d = docLuu();
  let h = '<div class="tieuDe"><h1>Đảo Hoang<br><span>Sinh Tồn</span></h1><p class="phu">Thu thập · Chế tạo · Vượt 4 hòn đảo · Trở về nhà</p><div class="dsNut">';
  if (d) h += '<button class="chinh" data-lenh="tiep">▶️ Chơi tiếp<small>' + DAO[d.dao].ten + ' · Ngày ' + (Math.floor(d.t / CB.GIAY_MOI_NGAY) + 1) + ' · ' + (CB.DO_KHO[d.doKho] || CB.DO_KHO.thuong).ten + '</small></button>';
  h += '<button class="' + (d ? '' : 'chinh') + '" data-lenh="moi">🌴 Chơi mới</button><button data-lenh="huongDanTD">📖 Hướng dẫn</button></div>'
    + '<p class="nho">Vẽ tay bằng canvas · Tiến trình tự lưu trên máy này</p></div>';
  moBang(h, 'manTieuDe');
  UI.bang = 'tieuDe';
}
function bangChonDoKho() {
  const coLuu = !!docLuu();
  moBang('<button class="dong" data-lenh="veTieuDe">✕</button><h2>🌴 Chọn độ khó</h2>' + (coLuu ? '<p class="canhBao">⚠️ Chơi mới sẽ xoá tiến trình đang lưu.</p>' : '') + '<div class="dsNut kho">'
    + '<button data-lenh="batDau" data-k="de">😊 Dễ<small>Quái yếu, đói khát chậm, chết không mất đồ. Hợp với bé.</small></button>'
    + '<button class="chinh" data-lenh="batDau" data-k="thuong">🙂 Thường<small>Thử thách vừa phải. Gục ngã mất 20% nguyên liệu.</small></button>'
    + '<button data-lenh="batDau" data-k="kho">😤 Khó<small>Quái mạnh, trùm trâu. Gục ngã mất 40% nguyên liệu.</small></button></div>', 'doKho');
  UI.bang = 'tieuDe';
}
function bangChet() {
  moBang('<h2>😵 Bé An kiệt sức rồi!</h2><p>Đừng lo, nghỉ một chút rồi đứng dậy nào.</p><button class="nutChe rong" data-lenh="hoiSinh">💪 Hồi sinh</button>', 'chet');
}
function bangVeNha() {
  const ha = Object.values(S.daHa).reduce((a, b) => a + b, 0), che = Object.values(S.daChe).reduce((a, b) => a + b, 0);
  moBang('<div class="ketThuc"><h2>🏠 Về nhà rồi!</h2><p>Sau ' + ngay() + ' ngày trên đảo hoang, bé An đã đóng chiếc Bè Lớn, vượt biển và trở về với gia đình. Thật dũng cảm!</p>'
    + '<div class="thongKe"><div>⏱️ ' + Math.floor(S.tgChoi / 60) + ' phút chơi</div><div>🔨 ' + che + ' món đã chế</div><div>⚔️ ' + ha + ' con thú đã hạ</div><div>🎣 ' + S.soCa + ' con cá</div></div>'
    + '<div class="dsNut"><button class="chinh" data-lenh="choiTiepSauKetThuc">🌴 Tiếp tục khám phá đảo</button><button data-lenh="veTieuDe">🏠 Màn hình chính</button></div></div>', 'veNha');
}

// ---------- Xử lý nút bấm ----------
function xuLyLenh(el) {
  const l = el.dataset.lenh;
  moAmThanh();
  switch (l) {
    case 'dong': dongBang(); break;
    case 'tabCT': bangCheTao(el.dataset.g); break;
    case 'che': { const c = CONG_THUC[+el.dataset.so]; if (cheTao(c)) { const v = VAT[c.ra]; if (v.loai === 'ct') { dongBang(); } else bangCheTao(); } else bangCheTao(); break; }
    case 'chonTui': UI.chonTui = el.dataset.id || null; bangTui(); break;
    case 'an': an(el.dataset.id); bangTui(); break;
    case 'trangBi': trangBi(el.dataset.id); bangTui(); break;
    case 'bom': dongBang(); nemBom(); break;
    case 'khoi': { const i = +el.dataset.i; dongBang(); raKhoi(i); break; }
    case 'huongDan': bangHuongDan(false); break;
    case 'huongDanTD': bangHuongDan(true); UI.bang = 'tieuDe'; break;
    case 'amThanh': { const cd = docCaiDat(); cd.tiengDong = !cd.tiengDong; luuCaiDat(cd); AM.bat = cd.tiengDong; if (AM.bat) moAmThanh(); bangMenu(); break; }
    case 'rung': { const cd = docCaiDat(); cd.rung = !cd.rung; luuCaiDat(cd); CB.RUNG_MAN_HINH = cd.rung ? 1 : 0; bangMenu(); break; }
    case 'doHoa': { VE.dep = !VE.dep; const cd = docCaiDat(); cd.doHoa = VE.dep; luuCaiDat(cd); VE.khoi.clear(); VE.anh.clear(); bangMenu(); break; }
    case 'veTieuDe': if (S) luuGame(); S = null; manHinhTieuDe(); break;
    case 'tiep': if (taiGame()) { dongBang(); banner(DAO[S.dao].ten, 'Ngày ' + ngay() + ' · Chào mừng trở lại!'); } break;
    case 'moi': bangChonDoKho(); break;
    case 'batDau': xoaLuu(); taoMoi(el.dataset.k); dongBang(); luuGame(); banner('🏝️ ' + DAO[0].ten, 'Nhặt cành cây trên bãi cát để bắt đầu!'); break;
    case 'hoiSinh': { const mat = hoiSinh(); dongBang(); if (mat.length) bao('Bị rơi mất: ' + mat.join(', ')); break; }
    case 'choiTiepSauKetThuc': S.xong = false; S.daVeNha = true; dongBang(); break;
  }
}

function khoiTaoUI() {
  document.body.addEventListener('click', e => {
    const el = e.target.closest('[data-lenh]');
    if (el && !el.disabled) { e.preventDefault(); xuLyLenh(el); }
  });
  // Nút HUD và nút phụ cảm ứng
  const gan = (id, f) => $(id).addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); moAmThanh(); if (S && !R.chet) f(); });
  gan('nutTui', () => UI.bang === 'tui' ? dongBang() : (UI.chonTui = null, bangTui()));
  gan('nutCT', () => UI.bang === 'cheTao' ? dongBang() : bangCheTao());
  gan('nutKhoi', () => bangRaKhoi());
  gan('nutMenu', () => UI.bang ? dongBang() : bangMenu());
  gan('nutAn', () => anNhanh());
  gan('nutAuto', () => { S.auto = !S.auto; bao(S.auto ? '🤖 Bật auto thu thập' : 'Tắt auto'); });
  gan('nutBom', () => nemBom());
  // Chạm bản đồ nhỏ để phóng to
  $('cv').addEventListener('pointerdown', e => {
    const k = VE.banDoKhung; if (!k || !S) return;
    if (VE.banDoTo || (e.clientX >= k.x && e.clientX <= k.x + k.w && e.clientY >= k.y && e.clientY <= k.y + k.h)) VE.banDoTo = !VE.banDoTo;
  });
  // Đổi giao diện cảm ứng khi chạm lần đầu
  const dungCamUng = v => { UI.laCamUng = v; VE.camUng = v; document.body.classList.toggle('camUng', v); };
  dungCamUng(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  window.addEventListener('touchstart', () => { if (!UI.laCamUng) dungCamUng(true); }, { passive: true });
}

// Phím tắt (gọi từ dieu-khien.js)
function xuLyPhim(code) {
  moAmThanh();
  if (code === 'Escape') { if (UI.bang && UI.bang !== 'tieuDe' && UI.bang !== 'chet' && UI.bang !== 'veNha') dongBang(); else if (S && !UI.bang) bangMenu(); return; }
  if (!S || R.chet || (UI.bang && UI.bang !== 'cheTao' && UI.bang !== 'tui')) return;
  if (code === 'KeyC') UI.bang === 'cheTao' ? dongBang() : bangCheTao();
  else if (code === 'KeyI' || code === 'Tab') UI.bang === 'tui' ? dongBang() : (UI.chonTui = null, bangTui());
  else if (UI.bang) return;
  else if (code === 'KeyE' || code === 'KeyF') anNhanh();
  else if (code === 'KeyR') { S.auto = !S.auto; bao(S.auto ? '🤖 Bật auto thu thập' : 'Tắt auto'); }
  else if (code === 'KeyM') VE.banDoTo = !VE.banDoTo;
  else if (code === 'KeyG') nemBom();
  else if (code === 'KeyB') { if (daoDiDuoc() > 0 && coTheRaKhoi()) bangRaKhoi(); else bao(daoDiDuoc() ? 'Ra sát bờ biển mới ra khơi được.' : 'Chưa có thuyền.'); }
}
