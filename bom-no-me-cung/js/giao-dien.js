// =====================================================================
//  BOM NỔ MÊ CUNG — GIAO DIỆN: các màn hình menu và hộp thoại
//  Mỗi nút có data-hd="tên hành động" và data-tham="tham số".
// =====================================================================
var elManHinh = document.getElementById('manHinh');
var HANH_DONG = {};
var DS_SAO = function (n) { return '⭐'.repeat(n) + '<span style="opacity:.3">' + '⭐'.repeat(3 - n) + '</span>'; };

function hienManHinh(html) {
  ManHinhChoPhim = null;
  elManHinh.innerHTML = html;
  elManHinh.scrollTop = 0;
  veCacMini();
}
function anManHinh() { elManHinh.innerHTML = ''; }

elManHinh.addEventListener('click', function (e) {
  var nut = e.target.closest('[data-hd]');
  if (!nut || nut.disabled) return;
  AmThanh.mo(); AmThanh.phat('nut');
  var f = HANH_DONG[nut.getAttribute('data-hd')];
  if (f) f(nut.getAttribute('data-tham'));
});

// Vẽ hình nhỏ vào các canvas có data-ve="nv:id" | "quai:loai" | "trum:i" | "bom"
function veCacMini() {
  elManHinh.querySelectorAll('canvas[data-ve]').forEach(function (cv) {
    var tl = window.devicePixelRatio || 1, kt = cv.clientWidth || 90;
    cv.width = kt * tl; cv.height = kt * tl;
    var ctx = cv.getContext('2d'); ctx.scale(tl, tl);
    var v = cv.getAttribute('data-ve').split(':');
    if (v[0] === 'nv') veNhanVat(ctx, nhanVatTheoId(v[1]), kt / 2, kt / 2 + kt * 0.04, kt * 0.95, 2, 0);
    else if (v[0] === 'quai') veQuai(ctx, QUAI[v[1]].hinh, QUAI[v[1]].mau, kt / 2, kt / 2 + kt * 0.05, kt * 0.9, 2, 0.5, { nho: QUAI[v[1]].nho, mau: 9, mauMax: 9 });
    else if (v[0] === 'trum') { var tr = TRUM[+v[1]]; veQuai(ctx, tr.hinh, tr.mau, kt / 2, kt * 0.58, kt * 0.72, 2, 0.5, { trum: true }); }
    else if (v[0] === 'bom') veBom(ctx, { px: 0, py: 0, t: 2, tuoi: 0, phe: 'nguoi' }, { x: 0, y: 0, o: kt }, 0);
  });
}

function thanhXu() {
  return '<div class="thanhXu"><span>🪙 ' + HoSo.xu + '</span><span>⭐ ' + tongSao() + '/192</span></div>';
}
function nutVe(hd) { return '<button class="nut xam nho nutVe" data-hd="' + (hd || 'trangChu') + '">⬅ Về</button>'; }

// ---------------- Trang chủ ----------------
HANH_DONG.trangChu = function () {
  dungTran();
  AmThanh.tatNhac();
  hienManHinh(
    '<div class="nen">' +
    '<div class="hang" style="margin-top:6px"><canvas data-ve="nv:' + HoSo.chon + '" style="width:110px;height:110px"></canvas><canvas data-ve="bom" style="width:80px;height:80px"></canvas></div>' +
    '<h1 class="tieuDe">Bom Nổ Mê Cung<small>Đặt bom · Phá thùng · Hạ quái</small></h1>' +
    thanhXu() +
    '<div class="cot">' +
    '<button class="nut to" data-hd="banDoTG">▶️ Phiêu Lưu</button>' +
    '<div class="hang"><button class="nut xanh" style="flex:1" data-hd="dauBot">🤖 Đấu Bot</button><button class="nut tim" style="flex:1" data-hd="dauDoi">👫 Đấu Đôi</button></div>' +
    '<div class="hang"><button class="nut cam" style="flex:1" data-hd="cuaHang">🛒 Cửa Hàng</button><button class="nut hong" style="flex:1" data-hd="soQuai">📖 Sổ Quái</button></div>' +
    '<button class="nut xam nho" data-hd="caiDat">⚙️ Cài Đặt</button>' +
    '</div>' +
    '<div class="goiY">Máy tính: phím mũi tên hoặc W A S D để đi, phím Cách (Space) để đặt bom, P để tạm dừng.</div>' +
    '</div>');
};

// ---------------- Chọn thế giới ----------------
HANH_DONG.banDoTG = function () {
  var html = '<div class="nen">' + nutVe() + '<h2 class="h2">🗺️ Chọn Thế Giới</h2>' + thanhXu() + '<div class="luoiTG">';
  THE_GIOI.forEach(function (tg, w) {
    var mo = theGioiMo(w), sao = 0;
    for (var i = 0; i < 8; i++) sao += HoSo.sao[w * 8 + i];
    html += '<button class="oTG' + (mo ? '' : ' khoa') + '" style="background:' + tg.mau.nen + '" data-hd="' + (mo ? 'chonMan' : 'khoaTG') + '" data-tham="' + w + '">' +
      '<span class="ic">' + tg.icon + '</span>' + (w + 1) + '. ' + tg.ten + '<small>⭐ ' + sao + '/24</small></button>';
  });
  hienManHinh(html + '</div></div>');
};
HANH_DONG.khoaTG = function () { thongBao('🔒 Hạ trùm thế giới trước để mở nhé!'); };

HANH_DONG.chonMan = function (w) {
  w = +w;
  var tg = THE_GIOI[w];
  var html = '<div class="nen" style="background:radial-gradient(circle at 50% 0%,' + toiMau(tg.mau.nen, 0.35) + ',' + tg.mau.nen + ')">' + nutVe('banDoTG') +
    '<h2 class="h2">' + tg.icon + ' ' + tg.ten + '</h2>' + thanhXu() + '<div class="luoiMan">';
  for (var n = 0; n < 8; n++) {
    var cs = w * 8 + n, mo = cs <= HoSo.manMo, laTrum = n === 7;
    html += '<button class="oMan' + (!mo ? ' khoa' : laTrum ? ' trum' : HoSo.daQua[cs] ? ' qua' : '') + '" data-hd="' + (mo ? 'gioiThieuMan' : 'khoaMan') + '" data-tham="' + cs + '">' +
      (mo ? (laTrum ? '👑' : (n + 1)) : '🔒') + '<small>' + (mo ? '⭐'.repeat(HoSo.sao[cs]) + '☆'.repeat(3 - HoSo.sao[cs]) : '') + '</small></button>';
  }
  html += '</div><div class="goiY">⭐ Qua màn · ⭐ Không mất tim · ⭐ Nhanh hơn ' + CB.THE_GIOI[w].chuan + ' giây</div>';
  if (w >= 1) html += '<div class="goiY">Gặp quái mới: ' + tg.quaiMoi.map(function (q) { return QUAI[q].ten; }).join(', ') + '</div>';
  hienManHinh(html + '</div>');
};
HANH_DONG.khoaMan = function () { thongBao('🔒 Qua màn trước đã nhé!'); };

// ---------------- Giới thiệu màn ----------------
HANH_DONG.gioiThieuMan = function (cs) {
  cs = +cs;
  var w = Math.floor(cs / 8), n = cs % 8, tg = THE_GIOI[w];
  var bd = taoBanDoMan(cs);
  var loai = [];
  bd.quai.forEach(function (q) { if (loai.indexOf(q.loai) < 0) loai.push(q.loai); });
  var moi = loai.filter(function (l) { return !HoSo.daGap[l]; });
  var html = '<div class="nen mo"><div class="the gioiThieu">' +
    '<div class="h2" style="color:#263049;text-shadow:none">' + tg.icon + ' ' + (w + 1) + '-' + (n + 1) + (n === 7 ? ' 👑 Trùm' : '') + '</div>';
  if (n === 7) {
    var tr = TRUM[tg.trum];
    html += '<div class="dsQuai"><div class="quaiMoi" style="width:200px"><canvas data-ve="trum:' + tg.trum + '" style="width:130px;height:130px"></canvas><div>' + tr.ten + '</div><div class="moTa">' + tr.moTa + '</div></div></div>';
  }
  if (moi.length) {
    html += '<div class="loiNhac">Quái mới!</div><div class="dsQuai">';
    moi.forEach(function (l) { html += '<div class="quaiMoi"><canvas data-ve="quai:' + l + '"></canvas><div>' + QUAI[l].ten + '</div><div class="moTa">' + QUAI[l].moTa + '</div></div>'; });
    html += '</div>';
  }
  var nhac = w === 0 ? LOI_NHAC[n] : (n === 7 ? LOI_NHAC[7] : null);
  if (nhac) html += '<div class="loiNhac">' + nhac + '</div>';
  if (!HoSo.caiDat.de && w + 1 >= CB.BOM_MINH_GAY_DAU_TU_THE_GIOI && !HoSo.daBaoBomDau) {
    html += '<div class="canhBao">⚠️ Từ thế giới này, lửa bom của bé cũng làm bé đau!<br>Đặt bom xong nhớ chạy nấp sau góc tường nhé.</div>';
  }
  html += '<div class="hang" style="margin-top:10px"><button class="nut to" data-hd="choiMan" data-tham="' + cs + '">Bắt đầu ▶️</button></div>' +
    '<div class="hang" style="margin-top:10px"><button class="nut xam nho" data-hd="chonMan" data-tham="' + w + '">⬅ Chọn màn</button></div>' +
    '</div></div>';
  hienManHinh(html);
  ManHinhChoPhim = function () { HANH_DONG.choiMan(cs); };
};
HANH_DONG.choiMan = function (cs) {
  cs = +cs;
  var bd = taoBanDoMan(cs);
  bd.quai.forEach(function (q) { HoSo.daGap[q.loai] = true; });
  if (bd.trum) HoSo.daGap['trum' + bd.trum.chiSo] = true;
  if (Math.floor(cs / 8) + 1 >= CB.BOM_MINH_GAY_DAU_TU_THE_GIOI && !HoSo.caiDat.de) HoSo.daBaoBomDau = true;
  luuHoSo();
  ManHinhChoPhim = null;
  batDauPhieuLuu(cs);
};

// ---------------- Kết quả ----------------
function hienThang(cs, kq) {
  var w = Math.floor(cs / 8), cuoi = cs === SO_MAN - 1, trum = cs % 8 === 7;
  var html = '<div class="nen mo"><div class="the" style="text-align:center">' +
    '<div class="h2" style="color:#2ec46b;text-shadow:none">' + (cuoi ? '🏆 Vô Địch Mê Cung! 🏆' : trum ? '👑 Hạ Trùm Rồi!' : '🎉 Giỏi Quá!') + '</div><div class="sao3">';
  for (var i = 0; i < 3; i++) html += '<span class="' + (i < kq.sao ? '' : 'tat') + '" style="animation-delay:' + (0.2 + i * 0.25) + 's">⭐</span>';
  html += '</div>' +
    '<div class="dongKQ">🪙 +' + kq.xu + ' xu</div>' +
    '<div class="dongKQ" style="font-size:15px;color:#5a6480">' + (kq.timMat === 0 ? '❤️ Không mất tim nào!' : '💔 Mất ' + kq.timMat + ' tim') + ' · ⏱️ ' + Math.round(kq.thoiGian) + ' giây' + (kq.thoiGian <= kq.chuan ? ' (nhanh!)' : ' (mốc ⭐: ' + kq.chuan + ' giây)') + '</div>';
  if (trum && kq.lanDau && !cuoi) html += '<div class="canhBao">🗺️ Mở thế giới mới: ' + THE_GIOI[w + 1].icon + ' ' + THE_GIOI[w + 1].ten + '!</div>';
  if (cuoi) html += '<div class="canhBao">Bé đã đi hết 64 màn! Thử lấy đủ 192 ⭐ hoặc Đấu Bot mức Khó nhé.</div>';
  html += '<div class="cot" style="margin:12px auto 0">';
  if (!cuoi) html += '<button class="nut to" data-hd="gioiThieuMan" data-tham="' + (cs + 1) + '">Màn tiếp ▶️</button>';
  html += '<div class="hang"><button class="nut cam" style="flex:1" data-hd="choiMan" data-tham="' + cs + '">🔁 Chơi lại</button><button class="nut xanh" style="flex:1" data-hd="cuaHang" data-tham="sau">🛒 Cửa hàng</button></div>' +
    '<button class="nut xam nho" data-hd="chonMan" data-tham="' + (cuoi ? w : Math.floor((cs + 1) / 8)) + '">🗺️ Bản đồ</button></div></div></div>';
  hienManHinh(html);
  ManHinhChoPhim = cuoi ? null : function () { HANH_DONG.gioiThieuMan(cs + 1); };
  DieuHuongSau = { cs: cs + 1 };
}

var SoLanThua = {};
function hienThua(cs, kq) {
  SoLanThua[cs] = (SoLanThua[cs] || 0) + 1;
  var html = '<div class="nen mo"><div class="the" style="text-align:center">' +
    '<div class="h2" style="color:#ff5a5a;text-shadow:none">Ôi! Thử lại nhé 💪</div>' +
    '<div style="font-size:60px">🙈</div>' +
    (kq.xu ? '<div class="dongKQ">Bé vẫn giữ được 🪙 ' + kq.xu + ' xu</div>' : '') +
    '<div class="dongKQ" style="font-size:15px;color:#5a6480">Mẹo: đặt bom rồi chạy nấp sau góc tường. Mua thêm tim, bom trong Cửa hàng.</div>';
  if (SoLanThua[cs] >= 3 && !HoSo.caiDat.de) html += '<div class="canhBao">Khó quá? Bật <b>Chế độ Dễ</b>: thêm 2 tim, quái chậm hơn, bom của bé không làm bé đau.<br><button class="nut hong nho" style="margin:8px auto 0" data-hd="batDe" data-tham="' + cs + '">Bật Chế độ Dễ</button></div>';
  html += '<div class="cot" style="margin:12px auto 0"><button class="nut to" data-hd="choiMan" data-tham="' + cs + '">🔁 Thử lại</button>' +
    '<div class="hang"><button class="nut xanh" style="flex:1" data-hd="cuaHang" data-tham="sau">🛒 Cửa hàng</button><button class="nut xam" style="flex:1" data-hd="chonMan" data-tham="' + Math.floor(cs / 8) + '">🗺️ Bản đồ</button></div></div></div></div>';
  hienManHinh(html);
  ManHinhChoPhim = function () { HANH_DONG.choiMan(cs); };
  DieuHuongSau = { cs: cs };
}
HANH_DONG.batDe = function (cs) { HoSo.caiDat.de = true; luuHoSo(); thongBao('Đã bật Chế độ Dễ 🌈'); HANH_DONG.choiMan(cs); };

// ---------------- Tạm dừng ----------------
function hienTamDung() {
  var laPL = Tran && Tran.kieu === 'phieuLuu';
  hienManHinh('<div class="nen mo"><div class="the" style="text-align:center"><div class="h2" style="color:#263049;text-shadow:none">⏸ Tạm dừng</div>' +
    '<div class="dongCD">🔊 Âm thanh <button class="congTac' + (HoSo.caiDat.amThanh ? ' bat' : '') + '" data-hd="doiCD" data-tham="amThanh"></button></div>' +
    '<div class="dongCD">🎵 Nhạc <button class="congTac' + (HoSo.caiDat.nhac ? ' bat' : '') + '" data-hd="doiCD" data-tham="nhac"></button></div>' +
    '<div class="cot" style="margin:12px auto 0"><button class="nut to" data-hd="tiepTuc">▶️ Chơi tiếp</button>' +
    '<button class="nut cam" data-hd="choiLai">🔁 Chơi lại</button>' +
    '<button class="nut xam nho" data-hd="' + (laPL ? 'veBanDoTuTran' : 'trangChu') + '">' + (laPL ? '🗺️ Bản đồ' : '🏠 Trang chủ') + '</button></div></div></div>');
  ManHinhChoPhim = function () { HANH_DONG.tiepTuc(); };
}
HANH_DONG.tiepTuc = function () { anManHinh(); tiepTucTran(); };
HANH_DONG.choiLai = function () { choiLaiTran(); };
HANH_DONG.veBanDoTuTran = function () { var cs = Tran ? Tran.man + Tran.theGioi * 8 : 0; dungTran(); HANH_DONG.chonMan(Math.floor(cs / 8)); };
HANH_DONG.doiCD = function (k) {
  HoSo.caiDat[k] = !HoSo.caiDat[k]; luuHoSo();
  if (k === 'nhac') { if (HoSo.caiDat.nhac && Tran) AmThanh.batNhac(Tran.theGioi); else AmThanh.tatNhac(); }
  var nut = elManHinh.querySelector('[data-tham="' + k + '"]');
  if (nut) nut.classList.toggle('bat', !!HoSo.caiDat[k]);
};

// ---------------- Cửa hàng ----------------
var TabCuaHang = 'nangCap', CuaHangSau = false;
HANH_DONG.cuaHang = function (tham) {
  if (tham === 'sau') CuaHangSau = true; else if (tham !== 'giu') CuaHangSau = false;
  dungTran();
  var html = '<div class="nen">' + nutVe(CuaHangSau ? 'quayLaiSauCH' : 'trangChu') + '<h2 class="h2">🛒 Cửa Hàng</h2>' + thanhXu() +
    '<div class="tab"><button class="nut nho ' + (TabCuaHang === 'nangCap' ? 'cam' : 'xam') + '" data-hd="tabCH" data-tham="nangCap">⬆️ Nâng cấp</button>' +
    '<button class="nut nho ' + (TabCuaHang === 'nhanVat' ? 'cam' : 'xam') + '" data-hd="tabCH" data-tham="nhanVat">🧸 Nhân vật</button></div><div class="the">';
  if (TabCuaHang === 'nangCap') {
    [['bom', '💣', 'Thêm bom', 'Đặt nhiều bom cùng lúc'], ['tamNo', '🔥', 'Lửa xa hơn', 'Bom nổ xa thêm 1 ô'], ['tocDo', '👟', 'Chạy nhanh', 'Chạy nhanh hơn'], ['tim', '❤️', 'Thêm tim', 'Thêm 1 trái tim mỗi màn']].forEach(function (d) {
      var bac = HoSo.nangCap[d[0]], max = CB.CUA_HANG[d[0]].length, gia = giaNangCap(d[0]), cham = '';
      for (var i = 0; i < max; i++) cham += '<span class="cham' + (i < bac ? ' co' : '') + '"></span>';
      html += '<div class="dongNC"><div class="ic">' + d[1] + '</div><div class="ten">' + d[2] + '<small>' + d[3] + '</small>' + cham + '</div>' +
        (gia < 0 ? '<b>Tối đa ✅</b>' : '<button class="nut nho' + (HoSo.xu >= gia ? '' : ' xam') + '" data-hd="muaNC" data-tham="' + d[0] + '">🪙 ' + gia + '</button>') + '</div>';
    });
  } else {
    html += '<div class="luoiNV">';
    NHAN_VAT.forEach(function (nv) {
      var co = HoSo.nhanVat.indexOf(nv.id) >= 0, dang = HoSo.chon === nv.id, gia = CB.GIA_NHAN_VAT[nv.id];
      html += '<div class="oNV' + (dang ? ' dang' : '') + '"><canvas data-ve="nv:' + nv.id + '"></canvas><div>' + nv.ten + '</div><small>' + nv.moTa + '</small>' +
        (dang ? '<b>✅ Đang chơi</b>' : '<button class="nut nho' + (co || HoSo.xu >= gia ? '' : ' xam') + '" data-hd="muaNV" data-tham="' + nv.id + '">' + (co ? 'Chọn' : '🪙 ' + gia) + '</button>') + '</div>';
    });
    html += '</div>';
  }
  hienManHinh(html + '</div></div>');
};
HANH_DONG.tabCH = function (t) { TabCuaHang = t; HANH_DONG.cuaHang('giu'); };
HANH_DONG.muaNC = function (l) { if (muaNangCap(l)) { AmThanh.phat('nhat'); thongBao('Nâng cấp xong! 🎉'); } else thongBao('Chưa đủ xu 🪙 — chơi thêm màn nhé!'); HANH_DONG.cuaHang('giu'); };
HANH_DONG.muaNV = function (id) { var co = HoSo.nhanVat.indexOf(id) >= 0; if (muaNhanVat(id)) { AmThanh.phat('nhat'); thongBao(co ? 'Đổi nhân vật 👍' : 'Có bạn mới rồi! 🎉'); } else thongBao('Chưa đủ xu 🪙'); HANH_DONG.cuaHang('giu'); };
HANH_DONG.quayLaiSauCH = function () { if (DieuHuongSau) HANH_DONG.gioiThieuMan(Math.min(SO_MAN - 1, DieuHuongSau.cs)); else HANH_DONG.trangChu(); };
var DieuHuongSau = null;

// ---------------- Sổ quái ----------------
HANH_DONG.soQuai = function () {
  var html = '<div class="nen">' + nutVe() + '<h2 class="h2">📖 Sổ Quái</h2><div class="the"><div class="luoiSo">';
  DS_QUAI.forEach(function (l) {
    var gap = HoSo.daGap[l];
    html += '<div class="oSo' + (gap ? '' : ' chua') + '">' + (gap ? '<canvas data-ve="quai:' + l + '"></canvas><div>' + QUAI[l].ten + '</div><div style="font-weight:600;font-size:12px;color:#5a6480">' + QUAI[l].moTa + '</div>' : '<div style="font-size:54px;padding:12px">❓</div><div>Chưa gặp</div>') + '</div>';
  });
  html += '</div></div><h2 class="h2">👑 Trùm</h2><div class="the"><div class="luoiSo">';
  TRUM.forEach(function (tr, i) {
    var gap = HoSo.daGap['trum' + i];
    html += '<div class="oSo' + (gap ? '' : ' chua') + '">' + (gap ? '<canvas data-ve="trum:' + i + '"></canvas><div>' + tr.ten + '</div>' : '<div style="font-size:54px;padding:12px">❓</div><div>Thế giới ' + (i + 1) + '</div>') + '</div>';
  });
  hienManHinh(html + '</div></div><div class="goiY">Đã hạ ' + HoSo.thongKe.quaiHa + ' quái · ' + HoSo.thongKe.trumHa + ' trùm · thắng Bot ' + HoSo.thongKe.botThang + ' lần</div></div>');
};

// ---------------- Cài đặt ----------------
var XacNhanXoa = false;
HANH_DONG.caiDat = function () {
  hienManHinh('<div class="nen">' + nutVe() + '<h2 class="h2">⚙️ Cài Đặt</h2><div class="the">' +
    '<div class="dongCD"><div>🔊 Âm thanh</div><button class="congTac' + (HoSo.caiDat.amThanh ? ' bat' : '') + '" data-hd="doiCD" data-tham="amThanh"></button></div>' +
    '<div class="dongCD"><div>🎵 Nhạc nền</div><button class="congTac' + (HoSo.caiDat.nhac ? ' bat' : '') + '" data-hd="doiCD" data-tham="nhac"></button></div>' +
    '<div class="dongCD"><div>🌈 Chế độ Dễ<small>Thêm 2 tim, quái chậm hơn, trùm ít máu hơn, bom của bé không làm bé đau.</small></div><button class="congTac' + (HoSo.caiDat.de ? ' bat' : '') + '" data-hd="doiCD" data-tham="de"></button></div>' +
    '<div class="dongCD"><div>🗑️ Xoá dữ liệu<small>Chơi lại từ đầu (mất hết xu, sao, nhân vật).</small></div><button class="nut hong nho" data-hd="xoaDL">' + (XacNhanXoa ? 'Bấm lần nữa để xoá' : 'Xoá') + '</button></div>' +
    '</div><div class="goiY">Phím tắt: mũi tên / WASD đi · Space, Enter, J đặt bom · X hoặc K kích nổ bom bấm nút · P hoặc Esc tạm dừng.<br>Đấu Đôi: Người 1 dùng W A S D + F (bom), G (nổ); Người 2 dùng mũi tên + Enter (bom), Shift phải (nổ).</div></div>');
};
HANH_DONG.xoaDL = function () {
  if (!XacNhanXoa) { XacNhanXoa = true; HANH_DONG.caiDat(); setTimeout(function () { XacNhanXoa = false; }, 4000); return; }
  XacNhanXoa = false; xoaHoSo(); thongBao('Đã xoá. Bắt đầu lại nào!'); HANH_DONG.trangChu();
};

// ---------------- Đấu Bot / Đấu Đôi ----------------
var CaiDatDau = { soBot: 1, mucDo: 'de', botThem: 0 };
HANH_DONG.dauBot = function () {
  var nutSo = '', nutMuc = '';
  [1, 2, 3].forEach(function (n) { nutSo += '<button class="nut xanh' + (CaiDatDau.soBot === n ? ' dang' : '') + '" data-hd="chonDau" data-tham="soBot:' + n + '">' + n + ' 🤖</button>'; });
  [['de', 'Dễ'], ['vua', 'Vừa'], ['kho', 'Khó']].forEach(function (m) { nutMuc += '<button class="nut cam' + (CaiDatDau.mucDo === m[0] ? ' dang' : '') + '" data-hd="chonDau" data-tham="mucDo:' + m[0] + '">' + m[1] + '</button>'; });
  hienManHinh('<div class="nen">' + nutVe() + '<h2 class="h2">🤖 Đấu Bot</h2><div class="the" style="text-align:center">' +
    '<canvas data-ve="nv:' + HoSo.chon + '" style="width:100px;height:100px"></canvas>' +
    '<div class="dongKQ">Số bot</div><div class="chon">' + nutSo + '</div>' +
    '<div class="dongKQ" style="margin-top:10px">Bot giỏi cỡ nào?</div><div class="chon">' + nutMuc + '</div>' +
    '<div class="goiY" style="color:#5a6480;margin:10px auto">Mỗi người có ' + CB.DAU.tim + ' tim. Ai trụ lại cuối cùng thì thắng! Thắng được thưởng xu 🪙</div>' +
    '<button class="nut to" style="margin:auto" data-hd="vaoDau" data-tham="bot">Vào đấu ▶️</button></div></div>');
  ManHinhChoPhim = function () { HANH_DONG.vaoDau('bot'); };
};
HANH_DONG.dauDoi = function () {
  var nutBot = '';
  [0, 1, 2].forEach(function (n) { nutBot += '<button class="nut xanh' + (CaiDatDau.botThem === n ? ' dang' : '') + '" data-hd="chonDau" data-tham="botThem:' + n + '">' + (n ? '+' + n + ' 🤖' : 'Không') + '</button>'; });
  hienManHinh('<div class="nen">' + nutVe() + '<h2 class="h2">👫 Đấu Đôi</h2><div class="the" style="text-align:center">' +
    '<div class="hang"><div><canvas data-ve="nv:' + HoSo.chon + '" style="width:90px;height:90px"></canvas><div class="dongKQ" style="color:' + MAU_DOI[0] + '">Người 1</div></div>' +
    '<div style="font-size:34px;font-weight:900">VS</div>' +
    '<div><canvas data-ve="nv:' + nhanVatNguoi2() + '" style="width:90px;height:90px"></canvas><div class="dongKQ" style="color:' + MAU_DOI[1] + '">Người 2</div></div></div>' +
    '<div class="dongKQ">Thêm bot (mức Dễ)</div><div class="chon">' + nutBot + '</div>' +
    '<div class="goiY" style="color:#5a6480;margin:10px auto">Điện thoại/máy tính bảng: Người 1 dùng nút bên trái (hoặc phía dưới), Người 2 dùng nút bên phải (hoặc phía trên).<br>Bàn phím: Người 1 W A S D + F · Người 2 mũi tên + Enter.</div>' +
    '<button class="nut to" style="margin:auto" data-hd="vaoDau" data-tham="doi">Vào đấu ▶️</button></div></div>');
  ManHinhChoPhim = function () { HANH_DONG.vaoDau('doi'); };
};
function nhanVatNguoi2() {
  for (var i = 0; i < NHAN_VAT.length; i++) if (NHAN_VAT[i].id !== HoSo.chon && HoSo.nhanVat.indexOf(NHAN_VAT[i].id) >= 0) return NHAN_VAT[i].id;
  return HoSo.chon === 'meoCam' ? 'beBom' : 'meoCam';
}
HANH_DONG.chonDau = function (t) {
  var p = t.split(':');
  CaiDatDau[p[0]] = p[0] === 'mucDo' ? p[1] : +p[1];
  if (p[0] === 'botThem') HANH_DONG.dauDoi(); else HANH_DONG.dauBot();
};
HANH_DONG.vaoDau = function (kieu) { ManHinhChoPhim = null; batDauDau(kieu); };

function hienKetQuaDau(S, thuong) {
  var tg = S.nguoiThang >= 0 ? S.nguoi[S.nguoiThang] : null;
  var beThang = tg && !tg.laBot;
  var html = '<div class="nen mo"><div class="the" style="text-align:center">' +
    '<div class="h2" style="color:' + (tg ? tg.mau : '#263049') + ';text-shadow:none">' + (S.hoa ? '🤝 Hoà!' : tg ? '🏆 ' + tg.ten + ' thắng!' : 'Hoà!') + '</div>' +
    (tg ? '<canvas data-ve="nv:' + tg.nv + '" style="width:110px;height:110px"></canvas>' : '<div style="font-size:60px">🤝</div>') +
    (thuong ? '<div class="dongKQ">🪙 +' + thuong + ' xu</div>' : '') +
    (!beThang && S.kieu === 'dauBot' ? '<div class="dongKQ" style="font-size:15px;color:#5a6480">Mẹo: nhặt 💣 và 🔥 trong thùng trước rồi mới đi đánh nhau!</div>' : '') +
    '<div class="cot" style="margin:12px auto 0"><button class="nut to" data-hd="vaoDau" data-tham="' + (S.kieu === 'dauBot' ? 'bot' : 'doi') + '">🔁 Đấu lại</button>' +
    '<button class="nut xam nho" data-hd="trangChu">🏠 Trang chủ</button></div></div></div>';
  hienManHinh(html);
  ManHinhChoPhim = function () { HANH_DONG.vaoDau(S.kieu === 'dauBot' ? 'bot' : 'doi'); };
}

// ---------------- Thông báo nổi ----------------
function thongBao(chu, giay) {
  var el = document.createElement('div');
  el.className = 'tb'; el.textContent = chu;
  var hop = document.getElementById('thongBao');
  hop.appendChild(el);
  while (hop.children.length > 3) hop.removeChild(hop.firstChild);
  setTimeout(function () { if (el.parentNode) el.parentNode.removeChild(el); }, (giay || 2.2) * 1000);
}
var ManHinhChoPhim = null; // hành động khi bấm Enter/Space ở màn hình menu
