/* =====================================================================
   LƯU TIẾN TRÌNH (localStorage, khoá có tiền tố "lpvt_")
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

LP.KHOA_LUU = 'lpvt_luu_v1';

LP.luuMacDinh = function () {
  var nc = {};
  LP.VP_DS.forEach(function (k) { nc[k] = 0; });
  return {
    xu: 0,
    tim: LP.CB.TIM_BAN_DAU,
    luotVan: LP.CB.VAN_BAN_DAU,
    bo: 0,                    // số bộ nhiệm vụ đã xong (hệ số điểm = bo + 1)
    nv: [0, 0, 0],            // tiến độ cộng dồn của 3 nhiệm vụ đang làm
    nvXong: [false, false, false],
    nvCo: ['ti'],             // nhân vật đã có
    nvChon: 'ti',
    vanCo: ['go'],
    vanChon: 'go',
    nangCap: nc,
    vungChon: 0,
    kyLuc: { diem: 0, met: 0 },
    kyLucVung: [0, 0, 0, 0, 0, 0],
    huyChuong: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    trumHa: [0, 0, 0],        // số lần thoát khỏi mỗi trùm
    tong: { met: 0, xu: 0, luot: 0, nhay: 0, lan: 0 },
    sanChu: { ngay: '', co: 0, xong: false },
    caiDat: { de: false, nhac: true, tiengDong: true },
    daHuongDan: false,
  };
};

LP.docLuu = function () {
  var mac = LP.luuMacDinh();
  try {
    var s = globalThis.localStorage && localStorage.getItem(LP.KHOA_LUU);
    if (!s) return mac;
    var d = JSON.parse(s);
    // Gộp với mặc định để bản lưu cũ vẫn chạy khi thêm trường mới
    for (var k in mac) {
      if (d[k] === undefined) d[k] = mac[k];
      else if (mac[k] && typeof mac[k] === 'object' && !Array.isArray(mac[k])) {
        for (var k2 in mac[k]) if (d[k][k2] === undefined) d[k][k2] = mac[k][k2];
      }
    }
    return d;
  } catch (e) { return mac; }
};

LP.ghiLuu = function (d) {
  try { if (globalThis.localStorage) localStorage.setItem(LP.KHOA_LUU, JSON.stringify(d)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ }
};

LP.xoaLuu = function () {
  try { if (globalThis.localStorage) localStorage.removeItem(LP.KHOA_LUU); } catch (e) { }
};

/* ---------- Nhiệm vụ ---------- */
// Lấy 3 nhiệm vụ của bộ hiện tại (sau bộ 20 thì tự sinh)
LP.layBoNV = function (bo) {
  if (bo < LP.NHIEM_VU.length) return LP.NHIEM_VU[bo];
  var i = bo - LP.NHIEM_VU.length, he = 1 + i * 0.15, ds = LP.NV_VO_TAN, out = [];
  for (var j = 0; j < 3; j++) {
    var m = ds[(i * 3 + j * 4) % ds.length];
    out.push({ k: m.k, n: Math.round(m.n * he / 10) * 10 || m.n, luot: m.luot });
  }
  return out;
};

// Giá trị một chỉ số trong thống kê của lượt chạy
LP.giaTriNV = function (m, tk) {
  if (m.vung != null && tk.vung !== m.vung) return 0;
  if (m.k === 'trum') {
    if (m.trum != null) return tk.trumThang === m.trum ? 1 : 0;
    return tk.trumThang >= 0 ? 1 : 0;
  }
  return tk[m.k] || 0;
};

// Tiến độ hiện tại (đã tính cả lượt đang chạy, chưa ghi)
LP.tienDoNV = function (luu, i, tk) {
  var m = LP.layBoNV(luu.bo)[i];
  var v = tk ? LP.giaTriNV(m, tk) : 0;
  if (m.luot) return Math.max(luu.nv[i], v);
  return luu.nv[i] + v;
};

// Ghi kết quả lượt chạy vào nhiệm vụ. Trả về danh sách sự kiện (xong nhiệm vụ, xong bộ)
LP.chotNV = function (luu, tk) {
  var sk = [];
  var bo = LP.layBoNV(luu.bo);
  for (var i = 0; i < 3; i++) {
    if (luu.nvXong[i]) continue;
    var m = bo[i];
    var v = LP.giaTriNV(m, tk);
    luu.nv[i] = m.luot ? Math.max(luu.nv[i], v) : luu.nv[i] + v;
    if (luu.nv[i] >= m.n) { luu.nvXong[i] = true; sk.push({ loai: 'nv', m: m }); }
  }
  if (luu.nvXong[0] && luu.nvXong[1] && luu.nvXong[2]) {
    var thuong = Math.min(3000, LP.CB.BO_NV_XU[0] + LP.CB.BO_NV_XU[1] * luu.bo);
    luu.xu += thuong;
    luu.bo++;
    luu.nv = [0, 0, 0];
    luu.nvXong = [false, false, false];
    sk.push({ loai: 'bo', xu: thuong, heSo: Math.min(LP.CB.HE_SO_MAX, luu.bo + 1) });
    // Mở vùng mới?
    LP.VUNG.forEach(function (v, vi) { if (v.mo === luu.bo) sk.push({ loai: 'vung', vung: vi }); });
  }
  return sk;
};

LP.heSo = function (luu) { return Math.min(LP.CB.HE_SO_MAX, luu.bo + 1); };
LP.vungMo = function (luu, i) { return luu.bo >= LP.VUNG[i].mo; };

/* ---------- Săn Chữ hằng ngày ---------- */
LP.ngayHomNay = function () {
  var d = new Date();
  return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate();
};
LP.tuHomNay = function () {
  var s = LP.ngayHomNay(), h = 0;
  for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return LP.TU[h % LP.TU.length];
};
LP.capNhatNgay = function (luu) {
  var n = LP.ngayHomNay();
  if (luu.sanChu.ngay !== n) luu.sanChu = { ngay: n, co: 0, xong: false };
};

/* ---------- Thời lượng vật phẩm theo cấp nâng cấp và nhân vật ---------- */
LP.thoiLuongVP = function (luu, k) {
  var vp = LP.VP[k];
  var nv = LP.NV.find(function (c) { return c.id === luu.nvChon; }) || LP.NV[0];
  return vp.goc + vp.buoc * (luu.nangCap[k] || 0) + (nv.tai[k] || 0);
};
