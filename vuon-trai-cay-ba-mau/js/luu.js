/* =====================================================================
 * LƯU TIẾN TRÌNH — localStorage, tiền tố khoá "vtc_" (riêng game này).
 * Mọi lệnh đọc/ghi đều bọc try/catch (trình duyệt có thể chặn bộ nhớ).
 * ===================================================================== */
(function (G) {
  'use strict';
  var KHOA = 'vtc_luu_v1';
  var CB = G.CB;

  function macDinh() {
    return {
      manMo: 1,              // màn cao nhất đã mở
      sao: 0,                // sao để sửa vườn
      xu: CB.XU_BAT_DAU,
      hoa: {},               // số hoa (1..3) đạt được mỗi màn
      tg: { bua: 0, doiCho: 0, caoHang: 0, xengCot: 0, khoiDau: 0, themLuot: 0 }, // trợ giúp đang có
      tgDaTang: {},          // trợ giúp đã được tặng khi mở khoá
      vuon: {},              // { idMon: kiểu }
      khu: 0,                // khu vườn đang làm
      khuDaXem: {},          // đã xem truyện mở đầu khu
      meoDaXem: {},          // đã xem mẹo màn
      ngay: null,            // nhiệm vụ hằng ngày
      caiDat: { am: true, doKho: 'thuong' },
      tk: { thang: 0, thua: 0, luot: 0 },
    };
  }

  function doc() {
    var d = macDinh();
    try {
      var s = window.localStorage.getItem(KHOA);
      if (s) {
        var o = JSON.parse(s);
        for (var k in o) d[k] = o[k];
        var md = macDinh();
        ['tg', 'caiDat', 'tk'].forEach(function (k2) { for (var x in md[k2]) if (d[k2][x] == null) d[k2][x] = md[k2][x]; });
      }
    } catch (e) { /* bộ nhớ bị chặn: chơi không lưu */ }
    return d;
  }
  function ghi(d) {
    try { window.localStorage.setItem(KHOA, JSON.stringify(d)); return true; } catch (e) { return false; }
  }
  function xoa() {
    try { window.localStorage.removeItem(KHOA); } catch (e) {}
  }

  G.LUU = { doc: doc, ghi: ghi, xoa: xoa, macDinh: macDinh };
})(window.VTC = window.VTC || {});
