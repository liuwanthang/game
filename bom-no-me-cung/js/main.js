// =====================================================================
//  BOM NỔ MÊ CUNG — LUỒNG CHÍNH: vòng lặp, bố trí màn hình, điều khiển phím & cảm ứng
// =====================================================================
var cv = document.getElementById('cv'), ctx = cv.getContext('2d');
var elHud = document.getElementById('hud'), elDK = document.getElementById('dieuKhien');
var Tran = null, CauHinhTran = null, CheDo = null;
var dangChay = false, tamDung = false, daKetThuc = false;
var KH = { x: 0, y: 0, o: 40 };   // khung bàn chơi: góc trái trên + cỡ ô (px)
var Rung = 0;                      // rung màn hình khi bom nổ
var coCamUng = (window.matchMedia && matchMedia('(pointer: coarse)').matches) || ('ontouchstart' in window);
var BUOC = 1 / 60;

// ---------------- Nhập liệu ----------------
var NhapP = [{ dx: 0, dy: 0, bom: false, no: false }, { dx: 0, dy: 0, bom: false, no: false }];
var PhimHuong = [[], []];          // phím hướng đang giữ (phím bấm sau được ưu tiên)
var DpadHuong = [null, null];

function laHaiNguoi() { return CheDo && CheDo.kieu === 'dauDoi'; }

var PHIM_HUONG_1 = { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3, KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 };
var PHIM_HUONG_DOI = [{ KeyW: 0, KeyD: 1, KeyS: 2, KeyA: 3 }, { ArrowUp: 0, ArrowRight: 1, ArrowDown: 2, ArrowLeft: 3 }];
var PHIM_BOM_1 = ['Space', 'Enter', 'NumpadEnter', 'KeyJ', 'KeyF'], PHIM_NO_1 = ['KeyX', 'KeyK', 'KeyG', 'ShiftLeft', 'ShiftRight'];
var PHIM_BOM_DOI = [['KeyF', 'Space'], ['Enter', 'NumpadEnter', 'KeyL', 'Numpad0']], PHIM_NO_DOI = [['KeyG'], ['ShiftRight', 'KeyK']];

window.addEventListener('keydown', function (e) {
  AmThanh.mo();
  var c = e.code;
  if (c === 'Space' || c.indexOf('Arrow') === 0) e.preventDefault();
  // Ở menu: Enter / Space để bấm nút chính
  if (!dangChay || tamDung) {
    if ((c === 'Enter' || c === 'Space' || c === 'NumpadEnter') && ManHinhChoPhim && !e.repeat) { var f = ManHinhChoPhim; f(); }
    else if ((c === 'Escape' || c === 'KeyP') && tamDung && !e.repeat) HANH_DONG.tiepTuc();
    return;
  }
  if (c === 'Escape' || c === 'KeyP') { if (!e.repeat) moTamDung(); return; }
  if (e.repeat) return;
  if (laHaiNguoi()) {
    for (var p = 0; p < 2; p++) {
      if (PHIM_HUONG_DOI[p][c] !== undefined) themPhim(p, PHIM_HUONG_DOI[p][c]);
      if (PHIM_BOM_DOI[p].indexOf(c) >= 0) NhapP[p].bom = true;
      if (PHIM_NO_DOI[p].indexOf(c) >= 0) NhapP[p].no = true;
    }
  } else {
    if (PHIM_HUONG_1[c] !== undefined) themPhim(0, PHIM_HUONG_1[c]);
    if (PHIM_BOM_1.indexOf(c) >= 0) NhapP[0].bom = true;
    if (PHIM_NO_1.indexOf(c) >= 0) NhapP[0].no = true;
  }
});
window.addEventListener('keyup', function (e) {
  var c = e.code;
  if (laHaiNguoi()) { for (var p = 0; p < 2; p++) if (PHIM_HUONG_DOI[p][c] !== undefined) boPhim(p, PHIM_HUONG_DOI[p][c]); }
  else if (PHIM_HUONG_1[c] !== undefined) boPhim(0, PHIM_HUONG_1[c]);
});
window.addEventListener('blur', function () { PhimHuong = [[], []]; });
function themPhim(p, h) { boPhim(p, h); PhimHuong[p].push(h); }
function boPhim(p, h) { PhimHuong[p] = PhimHuong[p].filter(function (x) { return x !== h; }); }

function huongHienTai(p) {
  var h = DpadHuong[p];
  if (h === null || h === undefined) h = PhimHuong[p].length ? PhimHuong[p][PhimHuong[p].length - 1] : -1;
  return h;
}

// D-pad cảm ứng: bấm rồi trượt ngón tay để đổi hướng
function ganDpad(p) {
  var el = document.getElementById('dpad' + (p + 1)), id = null;
  var mt = el.querySelectorAll('.mt'); // len, phai, xuong, trai
  function tinh(e) {
    var r = el.getBoundingClientRect(), dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    // Người 2 ở màn hình dọc bị xoay 180°
    if (el.closest('.bo').classList.contains('xoay')) { dx = -dx; dy = -dy; }
    var h = null;
    if (Math.abs(dx) + Math.abs(dy) > r.width * 0.12) h = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
    DpadHuong[p] = h;
    mt.forEach(function (m, i) { m.classList.toggle('bam', i === h); });
  }
  el.addEventListener('pointerdown', function (e) {
    e.preventDefault(); AmThanh.mo(); coCamUng = true;
    id = e.pointerId; try { el.setPointerCapture(id); } catch (er) { }
    tinh(e);
  });
  el.addEventListener('pointermove', function (e) { if (e.pointerId === id) tinh(e); });
  var tha = function (e) { if (e.pointerId !== id) return; id = null; DpadHuong[p] = null; mt.forEach(function (m) { m.classList.remove('bam'); }); };
  el.addEventListener('pointerup', tha); el.addEventListener('pointercancel', tha);
}
function ganNut(idNut, p, loai) {
  var el = document.getElementById(idNut);
  el.addEventListener('pointerdown', function (e) { e.preventDefault(); AmThanh.mo(); NhapP[p][loai] = true; el.classList.add('bam'); });
  var tha = function () { el.classList.remove('bam'); };
  el.addEventListener('pointerup', tha); el.addEventListener('pointercancel', tha); el.addEventListener('pointerleave', tha);
}
ganDpad(0); ganDpad(1);
ganNut('nutBom1', 0, 'bom'); ganNut('nutBom2', 1, 'bom'); ganNut('nutNo1', 0, 'no'); ganNut('nutNo2', 1, 'no');
document.getElementById('nutDung').addEventListener('click', function () { moTamDung(); });
window.addEventListener('touchstart', function () { if (!coCamUng) { coCamUng = true; boTri(); } }, { passive: true });

// ---------------- Bố trí màn hình ----------------
function boTri() {
  var tl = window.devicePixelRatio || 1, w = window.innerWidth, h = window.innerHeight;
  cv.width = Math.round(w * tl); cv.height = Math.round(h * tl);
  ctx.setTransform(tl, 0, 0, tl, 0, 0);
  var tren = 58, duoi = 8, trai = 8, phai = 8;
  var doc = h > w, hai = laHaiNguoi();
  var bo1 = document.getElementById('bo1'), bo2 = document.getElementById('bo2');
  bo2.classList.toggle('an', !hai);
  bo2.classList.remove('xoay'); bo2.style.transform = '';
  if (Tran && coCamUng) {
    elDK.classList.remove('an');
    var dp, nut;
    if (doc) {
      var vung = Math.max(180, Math.min(h * (hai ? 0.27 : 0.34), 300));
      dp = Math.min(vung * 0.86, w * 0.44, 200); nut = dp * 0.66;
      duoi = vung + 4;
      datDK(bo1, dp, nut, 'doc');
      if (hai) { tren = vung + 62; datDK(bo2, dp, nut, 'doc', 62); bo2.classList.add('xoay'); bo2.style.transform = 'rotate(180deg)'; }
    } else {
      var ben = Math.max(140, Math.min(w * 0.21, 240));
      dp = Math.min(ben * 0.95, h * 0.45, 190); nut = dp * 0.62;
      trai = ben; phai = ben;
      datDK(bo1, dp, nut, hai ? 'trai' : 'ngang');
      if (hai) datDK(bo2, dp, nut, 'phai');
    }
  } else elDK.classList.add('an');
  if (Tran && Tran.trum) tren += 22;
  var rong = w - trai - phai, cao = h - tren - duoi;
  if (Tran) {
    var o = Math.floor(Math.min(rong / Tran.W, cao / Tran.H, 76));
    KH.o = Math.max(12, o);
    KH.x = Math.round(trai + (rong - KH.o * Tran.W) / 2);
    KH.y = Math.round(tren + (cao - KH.o * Tran.H) / 2);
  }
}
// Đặt vị trí d-pad và nút bom trong 1 bộ điều khiển
function datDK(bo, dp, nut, kieu, dayThem) {
  var dpad = bo.querySelector('.dpad'), cac = bo.querySelector('.cacNut');
  bo.style.position = 'absolute'; bo.style.inset = '0';
  bo.style.setProperty('--dpad', dp + 'px'); bo.style.setProperty('--nut', nut + 'px');
  var le = 14, day = dayThem ? dayThem + 'px' : 'max(14px, env(safe-area-inset-bottom))';
  dpad.style.left = dpad.style.right = dpad.style.bottom = dpad.style.top = '';
  cac.style.left = cac.style.right = cac.style.bottom = cac.style.top = '';
  cac.style.flexDirection = 'row';
  if (kieu === 'doc' || kieu === 'ngang') {
    dpad.style.left = le + 'px'; dpad.style.bottom = day;
    cac.style.right = le + 'px'; cac.style.bottom = 'calc(' + day + ' + ' + (dp - nut) / 2 + 'px)';
  } else { // 2 người màn ngang: mỗi người 1 bên, nút bom phía trên d-pad
    var canh = kieu === 'trai' ? 'left' : 'right';
    dpad.style[canh] = le + 'px'; dpad.style.bottom = day;
    cac.style[canh] = (le + (dp - nut) / 2) + 'px'; cac.style.bottom = 'calc(' + day + ' + ' + (dp + 16) + 'px)';
    cac.style.flexDirection = 'column-reverse';
  }
}
window.addEventListener('resize', boTri);
window.addEventListener('orientationchange', function () { setTimeout(boTri, 200); });

// ---------------- Bắt đầu / dừng trận ----------------
function batDauPhieuLuu(cs) {
  CheDo = { kieu: 'phieuLuu', cs: cs };
  CauHinhTran = cauHinhPhieuLuu(cs);
  khoiDongTran();
  var w = Math.floor(cs / 8);
  if (w === 0 && LOI_NHAC[cs % 8]) setTimeout(function () { if (dangChay) thongBao(LOI_NHAC[cs % 8], 3.5); }, 600);
}

function batDauDau(kieu) {
  var hai = kieu === 'doi';
  CheDo = { kieu: hai ? 'dauDoi' : 'dauBot', mucDo: CaiDatDau.mucDo, soBot: hai ? CaiDatDau.botThem : CaiDatDau.soBot };
  var soNguoi = (hai ? 2 : 1) + CheDo.soBot;
  var ds = [];
  var cs1 = chiSoNguoiChoi(HoSo.chon, false); cs1.tim = CB.DAU.tim;
  ds.push({ ten: hai ? 'Người 1' : 'Bé', nhanVat: HoSo.chon, mau: MAU_DOI[0], chiSo: cs1 });
  if (hai) { var id2 = nhanVatNguoi2(), cs2 = chiSoNguoiChoi(id2, false); cs2.tim = CB.DAU.tim; ds.push({ ten: 'Người 2', nhanVat: id2, mau: MAU_DOI[1], chiSo: cs2 }); }
  var dsNV = NHAN_VAT.map(function (n) { return n.id; });
  for (var b = 0; b < CheDo.soBot; b++) {
    var nv = dsNV[(b * 2 + 1 + Math.floor(Math.random() * 6)) % dsNV.length], csb = chiSoNguoiChoi(nv, false);
    csb.tim = CB.DAU.tim;
    ds.push({ ten: 'Máy ' + (b + 1), nhanVat: nv, mau: MAU_DOI[ds.length], chiSo: csb, laBot: true, mucDo: hai ? 'de' : CheDo.mucDo });
  }
  CauHinhTran = { kieu: CheDo.kieu, banDo: taoDauTruong(Math.floor(Math.random() * 1e9), soNguoi), hat: Math.floor(Math.random() * 1e9), nguoi: ds };
  khoiDongTran();
}

function khoiDongTran() {
  CauHinhTran.hat = Math.floor(Math.random() * 1e9);
  Tran = taoTran(CauHinhTran);
  HieuUng = [];
  NhapP = [{ dx: 0, dy: 0, bom: false, no: false }, { dx: 0, dy: 0, bom: false, no: false }];
  PhimHuong = [[], []]; DpadHuong = [null, null];
  anManHinh(); ManHinhChoPhim = null;
  elHud.classList.remove('an');
  dangChay = true; tamDung = false; daKetThuc = false; HudCu = '';
  boTri();
  AmThanh.mo(); AmThanh.batNhac(Tran.theGioi);
}

function choiLaiTran() {
  if (!CheDo) return HANH_DONG.trangChu();
  if (CheDo.kieu === 'phieuLuu') batDauPhieuLuu(CheDo.cs);
  else batDauDau(CheDo.kieu === 'dauDoi' ? 'doi' : 'bot');
}

function dungTran() {
  dangChay = false; tamDung = false; Tran = null;
  elHud.classList.add('an'); elDK.classList.add('an');
  AmThanh.tatNhac();
}

function moTamDung() {
  if (!dangChay || tamDung || daKetThuc) return;
  tamDung = true;
  AmThanh.tatNhac();
  hienTamDung();
}
function tiepTucTran() {
  if (!Tran) return;
  tamDung = false; ManHinhChoPhim = null;
  PhimHuong = [[], []];
  if (HoSo.caiDat.nhac) AmThanh.batNhac(Tran.theGioi);
}
document.addEventListener('visibilitychange', function () { if (document.hidden) moTamDung(); });

// ---------------- Kết thúc trận ----------------
function ketThucTran() {
  daKetThuc = true; dangChay = false;
  AmThanh.tatNhac();
  elDK.classList.add('an'); elHud.classList.add('an');
  var S = Tran;
  if (S.kieu === 'phieuLuu') {
    if (S.ketThuc.thang) { AmThanh.phat('thang'); hienThang(CheDo.cs, ghiKetQuaMan(CheDo.cs, S)); }
    else { AmThanh.phat('thua'); hienThua(CheDo.cs, ghiThuaMan(S)); }
  } else {
    var thuong = 0;
    if (S.kieu === 'dauBot' && S.nguoiThang === 0) {
      thuong = CB.DAU.xuThang * CheDo.soBot * ({ de: 1, vua: 2, kho: 3 }[CheDo.mucDo] || 1);
      HoSo.xu += thuong; HoSo.thongKe.botThang++; luuHoSo();
    }
    AmThanh.phat(S.nguoiThang === 0 || S.kieu === 'dauDoi' ? 'thang' : 'thua');
    hienKetQuaDau(S, thuong);
  }
}

// ---------------- Sự kiện trong trận → âm thanh & hiệu ứng ----------------
var TEN_VP_NGAN = { bomThem: '+1 💣', luaThem: '+1 🔥', sieuLua: '+3 🔥', giay: 'Nhanh! 👟', tim: '+1 ❤️', khien: 'Khiên 🛡️', daBom: 'Đá bom 🦶', xuyenGach: 'Bom xuyên 💥', dongHo: 'Quái đứng im ⏰', bomDieuKhien: 'Bấm 💥 để nổ', namCham: 'Nam châm 🧲', tuiXuLon: '+20 🪙', xu: '+3 🪙' };
function xuLySuKien(S) {
  for (var i = 0; i < S.suKien.length; i++) {
    var e = S.suKien[i];
    switch (e.k) {
      case 'datBom': AmThanh.phat('datBom'); break;
      case 'no': AmThanh.phat('no'); Rung = Math.min(0.25, Rung + 0.12); themHieuUng('khoi', e.x, e.y, { so: 4 }); break;
      case 'voThung': AmThanh.phat('voThung'); themHieuUng('khoi', e.x, e.y, { so: 3 }); break;
      case 'nhat':
        AmThanh.phat(e.loai === 'xu' || e.loai === 'tuiXuLon' ? 'xu' : 'nhat');
        themHieuUng('chu', e.x, e.y - 0.4, { chu: TEN_VP_NGAN[e.loai] || '', mau: '#fff' });
        if (e.loai !== 'xu') themHieuUng('sao', e.x, e.y, { so: 6 });
        break;
      case 'quaiHa': AmThanh.phat('quaiHa'); themHieuUng('sao', e.x, e.y, { so: 10 }); if (S.kieu === 'phieuLuu') themHieuUng('chu', e.x, e.y - 0.3, { chu: '+' + CB.XU.quai + ' 🪙', mau: '#ffe14d' }); break;
      case 'quaiDau': case 'trumDau': AmThanh.phat('quaiDau'); themHieuUng('sao', e.x, e.y, { so: 5 }); break;
      case 'trumHa': AmThanh.phat('thang'); themHieuUng('sao', e.x, e.y, { so: 30 }); thongBao('👑 Hạ trùm rồi! Chạy vào cổng 🌈'); break;
      case 'trumNoiGian': AmThanh.phat('trumNoiGian'); thongBao('😡 Trùm nổi giận! Cẩn thận!'); break;
      case 'dau':
        AmThanh.phat('dau'); themHieuUng('chu', e.x, e.y - 0.5, { chu: '💔', co: 1.3 });
        if (navigator.vibrate && S.nguoi[e.id] && !S.nguoi[e.id].laBot) try { navigator.vibrate(90); } catch (er) { }
        if (S.kieu === 'phieuLuu' && e.nguon === 'bom' && S.timMat === 1) thongBao('Ui! Lửa bom làm bé đau. Đặt bom xong chạy nấp nhé!', 3);
        break;
      case 'nguoiNga': if (S.kieu !== 'phieuLuu') thongBao(S.nguoi[e.id].ten + ' bị loại!'); break;
      case 'moCua': AmThanh.phat('moCua'); themHieuUng('sao', e.x, e.y, { so: 16 }); thongBao('🌈 Cổng mở rồi! Chạy vào cổng nào!'); break;
      case 'vaoCua': AmThanh.phat('cong'); themHieuUng('sao', e.x, e.y, { so: 20 }); break;
      case 'nem': AmThanh.phat('nem'); break;
      case 'phunLua': AmThanh.phat('phunLua'); break;
      case 'bienMat': case 'goi': AmThanh.phat('bienMat'); themHieuUng('khoi', e.x, e.y, { so: 5 }); break;
      case 'cong': AmThanh.phat('cong'); themHieuUng('sao', e.x, e.y, { so: 6, mau: '#3de0ff' }); break;
      case 'daBom': AmThanh.phat('daBom'); break;
    }
  }
  S.suKien.length = 0;
}

// ---------------- Thanh trên cùng ----------------
var HudCu = '';
function capNhatHud() {
  var S = Tran, p = S.nguoi[0], ten, tim, chiSo = '', xu = '', quai = '';
  if (S.kieu === 'phieuLuu') {
    var w = S.theGioi;
    ten = THE_GIOI[w].icon + ' ' + (w + 1) + '-' + (S.man + 1);
    tim = p.tim > 0 ? '❤️'.repeat(Math.min(8, p.tim)) + '🤍'.repeat(Math.max(0, Math.min(8, p.timMax) - p.tim)) : '💔';
    chiSo = '💣' + p.bom + ' 🔥' + p.tam + (p.daBom ? ' 🦶' : '') + (p.xuyen ? ' 💥' : '') + (p.namCham ? ' 🧲' : '') + (p.khien > 0 ? ' 🛡️' + Math.ceil(p.khien) : '') + (S.dongBang > 0 ? ' ⏰' + Math.ceil(S.dongBang) : '');
    xu = '🪙 ' + (HoSo.xu + p.xu);
    var con = S.quai.filter(function (m) { return !m.chet; }).length + (S.trum && !S.trum.chet ? 1 : 0);
    quai = S.cua && S.cua.mo ? '🌈 Vào cổng!' : '👾 ' + con;
  } else {
    var conLai = Math.max(0, Math.ceil(CB.DAU.thoiGian - S.t));
    ten = '⏱️ ' + Math.floor(conLai / 60) + ':' + ('0' + conLai % 60).slice(-2);
    tim = S.nguoi.map(function (n) { return '<span style="color:' + n.mau + '">●</span>' + (n.song ? '❤️' + n.tim : '💤'); }).join(' ');
    if (!laHaiNguoi()) chiSo = '💣' + p.bom + ' 🔥' + p.tam;
  }
  var moi = ten + '|' + tim + '|' + chiSo + '|' + xu + '|' + quai;
  if (moi === HudCu) return;
  HudCu = moi;
  document.getElementById('hudTen').textContent = ten;
  document.getElementById('hudTim').innerHTML = tim;
  document.getElementById('hudChiSo').textContent = chiSo;
  document.getElementById('hudXu').textContent = xu;
  document.getElementById('hudQuai').textContent = quai;
  document.getElementById('nutNo1').classList.toggle('an', !p.dieuKhien);
  if (S.nguoi[1]) document.getElementById('nutNo2').classList.toggle('an', !S.nguoi[1].dieuKhien || S.nguoi[1].laBot);
}

// ---------------- Vòng lặp ----------------
var tgTruoc = 0, tichLuy = 0;
function khung(tg) {
  var dt = Math.min(0.05, (tg - tgTruoc) / 1000 || 0);
  tgTruoc = tg;
  if (Tran && dangChay && !tamDung) {
    tichLuy += dt;
    var lan = 0;
    while (tichLuy >= BUOC && lan < 4) {
      for (var p = 0; p < 2; p++) {
        var h = huongHienTai(p), n = Tran.nhap[p];
        if (!n) continue;
        n.dx = h === 1 ? 1 : h === 3 ? -1 : 0; n.dy = h === 2 ? 1 : h === 0 ? -1 : 0;
        if (NhapP[p].bom) { n.bom = true; NhapP[p].bom = false; }
        if (NhapP[p].no) { n.no = true; NhapP[p].no = false; }
      }
      capNhatTran(Tran, BUOC);
      xuLySuKien(Tran);
      capNhatHieuUng(BUOC);
      tichLuy -= BUOC; lan++;
      if (Tran.ketThuc) { ketThucTran(); break; }
    }
    if (tichLuy > BUOC * 4) tichLuy = 0;
    if (Tran && !daKetThuc) capNhatHud();
  }
  ve(dt);
  requestAnimationFrame(khung);
}

function ve(dt) {
  var w = window.innerWidth, h = window.innerHeight;
  if (!Tran) { ctx.fillStyle = '#2b6fd6'; ctx.fillRect(0, 0, w, h); return; }
  ctx.save();
  if (Rung > 0 && !tamDung) { Rung -= dt; var r = KH.o * 0.08 * Math.min(1, Rung * 5); ctx.translate((Math.random() - 0.5) * r, (Math.random() - 0.5) * r); }
  veTran(ctx, Tran, KH, w, h);
  ctx.restore();
}

// ---------------- Khởi động ----------------
taiHoSo();
boTri();
HANH_DONG.trangChu();
requestAnimationFrame(khung);
