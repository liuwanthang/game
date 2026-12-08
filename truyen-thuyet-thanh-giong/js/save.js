/* =====================================================================
   LƯU / TẢI TIẾN TRÌNH (localStorage, khoá có tiền tố riêng "tg_")
   ===================================================================== */
'use strict';
(function () {
  var KEY = 'tg_save_v1', SKEY = 'tg_settings';
  TG.saveGame = function (s) {
    try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {}
  };
  TG.loadGame = function () {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var s = JSON.parse(raw);
      // bổ sung trường còn thiếu (khi game được cập nhật)
      var base = TG.newSave();
      for (var k in base) if (s[k] === undefined) s[k] = base[k];
      return s;
    } catch (e) { return null; }
  };
  TG.hasSave = function () { try { return !!localStorage.getItem(KEY); } catch (e) { return false; } };
  TG.deleteSave = function () { try { localStorage.removeItem(KEY); } catch (e) {} };
  TG.loadSettings = function () {
    try { return JSON.parse(localStorage.getItem(SKEY)) || { sfx: true, music: true }; } catch (e) { return { sfx: true, music: true }; }
  };
  TG.saveSettings = function (o) { try { localStorage.setItem(SKEY, JSON.stringify(o)); } catch (e) {} };
})();
