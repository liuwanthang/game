// =====================================================================
//  NINJA MÂY TRẮNG — LƯU TIẾN TRÌNH (localStorage, khoá có tiền tố "nmt_")
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const KEY = 'nmt_save';
  const fresh = () => ({
    v: 1,
    xu: 0,                       // xu hiện có
    man: {},                     // '0-0': { xong, cuon:[0,0,0], tg (giây tốt nhất), toc (huy hiệu tốc độ) }
    trum: [false, false, false, false, false], // đã hạ trùm thế giới nào (mở kỹ năng)
    nangCap: { tim: 0, xa: 0, nhanh: 0, namcham: 0 },
    trangPhuc: 'trang', coTP: ['trang'],
    am: true, nhac: true, nut: 'auto', // nút cảm ứng: auto / on / off
    tgChoi: 0, chet: 0, tongXu: 0,
    tgCuoi: 0, thayTG: [],       // thế giới đang chọn ở bản đồ; đã xem giới thiệu kỹ năng
  });

  const S = (NJ.Save = { d: fresh() });

  S.load = function () {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) S.d = Object.assign(fresh(), JSON.parse(raw));
    } catch (e) { S.d = fresh(); }
    return S.d;
  };
  S.save = function () { try { localStorage.setItem(KEY, JSON.stringify(S.d)); } catch (e) { /* bộ nhớ đầy hoặc bị chặn */ } };
  S.reset = function () { S.d = fresh(); S.save(); };

  S.man = function (id) {
    if (!S.d.man[id]) S.d.man[id] = { xong: false, cuon: [0, 0, 0], tg: 0, toc: false };
    return S.d.man[id];
  };
  S.kyNang = function () {
    const k = {};
    NJ.KY_NANG.forEach((s, i) => { k[s.id] = !!S.d.trum[i]; });
    return k;
  };
  S.cuonTG = function (w) {
    let n = 0;
    for (let i = 0; i <= 8; i++) { const m = S.d.man[w + '-' + i]; if (m) n += m.cuon.reduce((a, b) => a + b, 0); }
    return n;
  };
  S.tongCuon = function () { let n = 0; for (let w = 0; w < 5; w++) n += S.cuonTG(w); return n; };
  S.moTG = function (w) { return w === 0 || !!S.d.trum[w - 1]; };
  S.moMan = function (w, i) {
    if (!S.moTG(w)) return false;
    if (i === 8) return S.cuonTG(w) >= NJ.CB.CUON_MO_BI_MAT;
    if (i === 0) return true;
    return !!(S.d.man[w + '-' + (i - 1)] && S.d.man[w + '-' + (i - 1)].xong);
  };
})();
