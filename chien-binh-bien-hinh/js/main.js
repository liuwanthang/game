/* =====================================================================
   KHỞI ĐỘNG & VÒNG LẶP CHÍNH
   ===================================================================== */
(function () {
  'use strict';
  var CB = window.CB;
  var cv = document.getElementById('cv');
  CB.R.init(cv);
  CB.input.init(cv);
  CB.App.init();
  window.addEventListener('resize', function () { CB.R.resize(); });
  window.addEventListener('orientationchange', function () { setTimeout(CB.R.resize, 200); });
  // tự tạm dừng khi chuyển tab
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && CB.App.screen === 'game' && CB.App.S && CB.App.S.phase !== 'win' && CB.App.S.phase !== 'lose') CB.App.show('pause');
  });
  var last = performance.now();
  function loop(now) {
    var dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    try { CB.App.tick(dt); } catch (e) { if (window.console) console.error(e); }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
})();
