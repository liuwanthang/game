/* =====================================================================
 * BÌNH LUẬN VIÊN: biến sự kiện trong trận thành câu bình luận chữ chạy.
 * Câu quan trọng (bàn thắng, cứu thua…) luôn hiện; câu thường giới hạn
 * khoảng 1 câu / 2,5 giây để khỏi rối mắt.
 * ===================================================================== */
(function (VD) {
  'use strict';
  const MAU = {
    banThangTa: ['VÀOOO! {ten} đưa bóng vào lưới!', '{ten} lạnh lùng kết thúc! Khán đài như vỡ tung!', 'Không thể cản phá! {ten} ghi bàn!'],
    banThangXa: ['SIÊU PHẨM! {ten} sút xa {kc}m găm thẳng góc lưới!', 'Cú sút từ {kc}m của {ten}! Quá đẹp!'],
    banThua: ['Bàn thua… {ten} đã chọc thủng lưới đội nhà.', '{ten} ghi bàn cho đối thủ. Phải tập trung hơn!'],
    phanLuoi: ['Ôi không! Phản lưới nhà…', 'Bóng chạm chân {ten} đổi hướng vào lưới!'],
    cuuThua: ['Cứu thua xuất sắc của {ten}!', '{ten} bay người cản phá ngoạn mục!', 'Phản xạ tuyệt vời từ {ten}!'],
    batBong: ['{ten} bắt gọn bóng.', 'Thủ môn {ten} không gặp khó khăn.'],
    cotDoc: ['Trúng cột dọc! Chỉ thiếu vài phân!', 'Bóng dội cột! Khán giả ôm đầu tiếc nuối!'],
    xaNgang: ['Dội xà ngang! Quá đen đủi!', 'Bóng đập xà bật ra!'],
    sutCang: ['{ten} tung cú sút như trời giáng!', 'Sút căng từ {ten}!'],
    sutTruot: ['{ten} sút… nhưng bóng đi ra ngoài.', 'Cú dứt điểm của {ten} chệch khung thành.'],
    chocKhe: ['Đường chọc khe tuyệt đẹp của {ten} cho {nhan}!', '{ten} xé toang hàng thủ bằng một đường chọc khe!'],
    bong: ['{ten} vẩy bóng bổng tìm {nhan}.', 'Đường tạt của {ten}!'],
    lachNguoi: ['{ten} lắc người qua hậu vệ đầy kỹ thuật!', 'Pha xử lý khéo léo của {ten}!', '{ten} đảo chân loại bỏ đối thủ!'],
    motCham: ['Phối hợp một chạm đẹp mắt!', 'Đá một chạm tinh tế!'],
    tat: ['{ten} tạt bóng vào vòng cấm!', 'Quả tạt hiểm hóc của {ten}!'],
    dauDau: ['{ten} bật cao đánh đầu!', 'Cú đánh đầu của {ten}!'],
    voLe: ['{ten} vô lê!', 'Cú vô lê như búa bổ của {ten}!'],
    phaBong: ['{ten} bật cao phá bóng giải nguy!', 'Hậu vệ {ten} chiến thắng trong pha không chiến!'],
    tacTa: ['{ten} tắc bóng gọn gàng!', 'Pha cản phá quyết đoán của {ten}!'],
    tacDich: ['{ten} đoạt lại bóng cho đối thủ.'],
    phamLoi: ['Phạm lỗi! Trọng tài thổi còi.', 'Pha vào bóng quá tay của {ten}.'],
    phatDen: ['PHẠT ĐỀN! Khoảnh khắc nghẹt thở!'],
    phatGoc: ['Phạt góc. Các cầu thủ dâng cao.'],
    hetHiep1: ['Hết hiệp một! Hai đội vào nghỉ.'],
    ketThuc: ['Trọng tài thổi còi kết thúc trận đấu!'],
    luanLuu: ['Hai đội bước vào loạt sút luân lưu cân não!'],
    llVao: ['{ten} sút thành công!', '{ten} không run chân, VÀO!'],
    llTruot: ['{ten} sút hỏng!', 'Bị cản phá! {ten} gục mặt.']
  };
  const BL = { cuoi: 0, dong: [] };
  VD.BinhLuan = BL;
  function chon(m) { return m[Math.floor(Math.random() * m.length)]; }
  function dien(m, e) { return chon(m).replace(/\{(\w+)\}/g, (_, k) => (e[k] != null ? (k === 'kc' ? Math.round(e[k]) : e[k]) : '')); }

  // Trả về câu bình luận (hoặc null) cho một sự kiện của lõi trận
  BL.cau = function (e, giay) {
    let m = null, quanTrong = false;
    switch (e.loai) {
      case 'banThang': quanTrong = true; m = e.phanLuoi ? MAU.phanLuoi : e.doi === 0 ? (e.kc > 14 ? MAU.banThangXa : MAU.banThangTa) : MAU.banThua; break;
      case 'cuuThua': quanTrong = true; m = MAU.cuuThua; break;
      case 'batBong': m = MAU.batBong; break;
      case 'cotDoc': quanTrong = true; m = MAU.cotDoc; break;
      case 'xaNgang': quanTrong = true; m = MAU.xaNgang; break;
      case 'sut': if (e.luc > 0.88) m = MAU.sutCang; else if (!e.trung && e.kc < 20) m = MAU.sutTruot; break;
      case 'chuyen': if (e.kieu === 'khe' && e.doi === 0) m = MAU.chocKhe; else if (e.kieu === 'bong' && e.doi === 0 && e.luc > 0.5) m = MAU.bong; break;
      case 'lachNguoi': m = MAU.lachNguoi; break;
      case 'motCham': m = MAU.motCham; break;
      case 'tat': if (e.doi === 0) m = MAU.tat; break;
      case 'dauDau': quanTrong = true; m = MAU.dauDau; break;
      case 'phaBong': m = MAU.phaBong; break;
      case 'voLe': quanTrong = true; m = MAU.voLe; break;
      case 'tacBong': if (e.thanhCong) m = e.doi === 0 ? MAU.tacTa : MAU.tacDich; break;
      case 'phamLoi': quanTrong = true; m = MAU.phamLoi; break;
      case 'phatDen': if (e.luanLuu) return null; quanTrong = true; m = MAU.phatDen; break;
      case 'phatGoc': m = MAU.phatGoc; break;
      case 'hetHiep1': quanTrong = true; m = MAU.hetHiep1; break;
      case 'ketThuc': quanTrong = true; m = MAU.ketThuc; break;
      case 'batDauLuanLuu': quanTrong = true; m = MAU.luanLuu; break;
      case 'luanLuuKet': quanTrong = true; m = e.vao ? MAU.llVao : MAU.llTruot; break;
    }
    if (!m) return null;
    if (!quanTrong && giay - BL.cuoi < 2.5) return null;
    BL.cuoi = giay;
    return { chu: dien(m, e), quanTrong };
  };

  // Hiện câu lên ô bình luận (DOM #binh-luan)
  BL.hien = function (cau) {
    const hop = document.getElementById('binh-luan');
    if (!hop) return;
    const el = document.createElement('div');
    el.className = 'bl' + (cau.quanTrong ? ' qt' : '');
    el.textContent = '🎙️ ' + cau.chu;
    hop.prepend(el);
    while (hop.children.length > 2) hop.lastChild.remove();
    setTimeout(() => el.classList.add('mo'), 3200);
    setTimeout(() => el.remove(), 3800);
  };
  BL.xoa = function () { const hop = document.getElementById('binh-luan'); if (hop) hop.innerHTML = ''; BL.cuoi = 0; };
})(globalThis.VD = globalThis.VD || {});
