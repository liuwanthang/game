// =====================================================================
//  BOM NỔ MÊ CUNG — TIẾN TRÌNH & LƯU (localStorage, khoá có tiền tố "bnmc_")
// =====================================================================
var KHOA_LUU = 'bnmc_hoso_v1';
var SO_MAN = 64;

function hoSoMoi() {
  return {
    v: 1, xu: 0, manMo: 0, sao: new Array(SO_MAN).fill(0), daQua: new Array(SO_MAN).fill(false),
    nangCap: { bom: 0, tamNo: 0, tocDo: 0, tim: 0 },
    nhanVat: ['beBom'], chon: 'beBom',
    caiDat: { amThanh: true, nhac: true, de: false },
    thongKe: { quaiHa: 0, trumHa: 0, botThang: 0, thoiGian: 0 },
    daGap: {},          // quái đã gặp (cho sổ tay quái)
    daBaoBomDau: false  // đã báo "bom làm bé đau" khi tới thế giới 3
  };
}

var HoSo = hoSoMoi();

function taiHoSo() {
  try {
    var s = localStorage.getItem(KHOA_LUU);
    if (s) {
      var d = JSON.parse(s), moi = hoSoMoi();
      for (var k in moi) if (d[k] === undefined) d[k] = moi[k];
      ['nangCap', 'caiDat', 'thongKe'].forEach(function (k) { for (var j in moi[k]) if (d[k][j] === undefined) d[k][j] = moi[k][j]; });
      HoSo = d;
    }
  } catch (e) { /* trình duyệt chặn bộ nhớ: chơi không lưu */ }
  return HoSo;
}

function luuHoSo() {
  try { localStorage.setItem(KHOA_LUU, JSON.stringify(HoSo)); } catch (e) { }
}

function xoaHoSo() {
  HoSo = hoSoMoi();
  luuHoSo();
}

function nhanVatTheoId(id) {
  for (var i = 0; i < NHAN_VAT.length; i++) if (NHAN_VAT[i].id === id) return NHAN_VAT[i];
  return NHAN_VAT[0];
}

// Chỉ số khởi đầu của bé = cơ bản + nâng cấp + nhân vật (+ chế độ Dễ)
function chiSoNguoiChoi(idNhanVat, choPhieuLuu) {
  var nv = nhanVatTheoId(idNhanVat || HoSo.chon), t = nv.thuong, nc = choPhieuLuu ? HoSo.nangCap : { bom: 0, tamNo: 0, tocDo: 0, tim: 0 };
  var de = choPhieuLuu && HoSo.caiDat.de;
  return {
    tim: Math.min(CB.TIM_TOI_DA, CB.TIM_CO_BAN + nc.tim + (t.tim || 0) + (de ? CB.CHE_DO_DE.timThem : 0)),
    bom: CB.BOM_CO_BAN + nc.bom + (t.bom || 0),
    tam: CB.TAM_NO_CO_BAN + nc.tamNo + (t.tam || 0),
    toc: Math.min(CB.TOC_DO_TOI_DA, CB.TOC_DO_CO_BAN + (nc.tocDo + (t.toc || 0)) * CB.TOC_DO_MOI_BAC),
    daBom: !!t.daBom
  };
}

// Cấu hình trận phiêu lưu cho màn chiSo
function cauHinhPhieuLuu(chiSo) {
  var bd = taoBanDoMan(chiSo), de = HoSo.caiDat.de;
  var nv = nhanVatTheoId(HoSo.chon);
  return {
    kieu: 'phieuLuu', banDo: bd, hat: 777 + chiSo * 31 + Math.floor(Math.random() * 1000),
    bomMinhDau: !de && (bd.theGioi + 1) >= CB.BOM_MINH_GAY_DAU_TU_THE_GIOI,
    tocQuai: de ? CB.CHE_DO_DE.tocQuai : 1,
    mauTrum: de ? CB.CHE_DO_DE.mauTrum : 1,
    nguoi: [{ ten: 'Bé', nhanVat: nv.id, mau: nv.phu, chiSo: chiSoNguoiChoi(nv.id, true) }]
  };
}

// Tính sao & xu sau khi qua màn; trả về thông tin để hiện màn hình kết quả
function ghiKetQuaMan(chiSo, S) {
  var w = Math.floor(chiSo / 8), cb = CB.THE_GIOI[w];
  var p = S.nguoi[0];
  var sao = 1 + (S.timMat === 0 ? 1 : 0) + (S.t <= cb.chuan ? 1 : 0);
  var saoCu = HoSo.sao[chiSo], saoMoi = Math.max(0, sao - saoCu);
  var xu = p.xu + saoMoi * CB.XU.sao;
  var lanDau = !HoSo.daQua[chiSo];
  if (lanDau) xu += CB.XU.quaManLanDau + 5 * w + (chiSo % 8 === 7 ? CB.XU.trum : 0);
  HoSo.xu += xu;
  HoSo.sao[chiSo] = Math.max(saoCu, sao);
  HoSo.daQua[chiSo] = true;
  HoSo.manMo = Math.max(HoSo.manMo, Math.min(SO_MAN - 1, chiSo + 1));
  HoSo.thongKe.quaiHa += S.quaiHa;
  if (chiSo % 8 === 7 && lanDau) HoSo.thongKe.trumHa++;
  HoSo.thongKe.thoiGian += Math.round(S.t);
  luuHoSo();
  return { sao: sao, xu: xu, lanDau: lanDau, timMat: S.timMat, thoiGian: S.t, chuan: cb.chuan };
}

function ghiThuaMan(S) {
  // Thua vẫn giữ xu đã nhặt (cho bé đỡ buồn)
  HoSo.xu += S.nguoi[0].xu;
  HoSo.thongKe.quaiHa += S.quaiHa;
  HoSo.thongKe.thoiGian += Math.round(S.t);
  luuHoSo();
  return { xu: S.nguoi[0].xu };
}

function tongSao() { return HoSo.sao.reduce(function (a, b) { return a + b; }, 0); }
function theGioiMo(w) { return HoSo.manMo >= w * 8; }

// Cửa hàng
function giaNangCap(loai) {
  var bac = HoSo.nangCap[loai], ds = CB.CUA_HANG[loai];
  return bac < ds.length ? ds[bac] : -1;
}
function muaNangCap(loai) {
  var gia = giaNangCap(loai);
  if (gia < 0 || HoSo.xu < gia) return false;
  HoSo.xu -= gia; HoSo.nangCap[loai]++; luuHoSo();
  return true;
}
function muaNhanVat(id) {
  if (HoSo.nhanVat.indexOf(id) >= 0) { HoSo.chon = id; luuHoSo(); return true; }
  var gia = CB.GIA_NHAN_VAT[id];
  if (HoSo.xu < gia) return false;
  HoSo.xu -= gia; HoSo.nhanVat.push(id); HoSo.chon = id; luuHoSo();
  return true;
}
