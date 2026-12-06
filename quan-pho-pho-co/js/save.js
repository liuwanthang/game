/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — save.js
 * Tự lưu tiến trình vào localStorage. Mọi khoá có tiền tố "qppc_"
 * để không ghi đè dữ liệu của các game khác cùng tên miền.
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const KEY = 'qppc_save_v1';
  const Store = (QP.Store = {});

  function storage() {
    try { return G.localStorage || null; } catch (e) { return null; }
  }

  /* Gộp dữ liệu cũ vào khung mặc định (phòng khi thêm trường mới) */
  function merge(base, data) {
    for (const k in data) {
      if (data[k] && typeof data[k] === 'object' && !Array.isArray(data[k]) && base[k] && typeof base[k] === 'object') merge(base[k], data[k]);
      else base[k] = data[k];
    }
    return base;
  }

  Store.load = function () {
    const st = storage();
    const save = QP.newSave();
    if (!st) return save;
    try {
      const raw = st.getItem(KEY);
      if (raw) merge(save, JSON.parse(raw));
    } catch (e) { /* dữ liệu hỏng → dùng mặc định */ }
    return save;
  };

  /* Dựng lại save từ dữ liệu thô (vd: bản chụp của Claude) */
  Store.fromData = function (data) {
    const save = QP.newSave();
    try { merge(save, JSON.parse(JSON.stringify(data))); } catch (e) { /* bỏ qua */ }
    return save;
  };

  Store.save = function (save) {
    const st = storage();
    if (!st) return;
    try { st.setItem(KEY, JSON.stringify(save)); } catch (e) { /* hết chỗ / chế độ riêng tư */ }
  };

  Store.reset = function () {
    const st = storage();
    if (st) try { st.removeItem(KEY); } catch (e) { /* bỏ qua */ }
    return QP.newSave();
  };
})(typeof window !== 'undefined' ? window : globalThis);
