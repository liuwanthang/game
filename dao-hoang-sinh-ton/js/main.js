// =====================================================================
//  VÒNG LẶP CHÍNH: co giãn canvas theo màn hình, nối logic ↔ giao diện,
//  vẽ màn hình tiêu đề khi chưa vào game.
// =====================================================================
(function () {
  const cv = document.getElementById('cv'), ctx = cv.getContext('2d');

  function coGian() {
    const W = window.innerWidth, H = window.innerHeight;
    VE.dpr = Math.min(2, window.devicePixelRatio || 1);
    cv.width = Math.round(W * VE.dpr); cv.height = Math.round(H * VE.dpr);
    VE.W = W; VE.H = H;
    VE.Z = kep(Math.min(W, H) / 360, 1, 2.1);
    VE.fy = (UI.laCamUng && H > W) ? 0.4 : 0.5;
    if (typeof coGianDep === 'function') coGianDep();
  }
  window.addEventListener('resize', coGian);
  window.addEventListener('orientationchange', () => setTimeout(coGian, 200));

  // Cài đặt đã lưu (?dep=0 để xem bản đồ hoạ nhẹ)
  const cd = docCaiDat();
  AM.bat = cd.tiengDong; CB.RUNG_MAN_HINH = cd.rung ? 1 : 0;
  VE.dep = cd.doHoa !== false;
  try { const q = new URLSearchParams(location.search); if (q.get('dep') === '0') VE.dep = false; } catch (e) { /* bỏ qua */ }

  // Nối logic với giao diện
  R.bao = bao; R.banner = banner; R.amThanh = phatAm;
  R.suKien = (e, d) => {
    if (e === 'chet') setTimeout(() => { if (R.chet) bangChet(); }, 700);
    else if (e === 'veNha') setTimeout(bangVeNha, 300);
    else if (e === 'moCheTao') bangCheTao('tatCa');
    else if (e === 'vaoDao') { VE.khoi.clear(); VE.anh.clear(); if (S) { VE.camX = S.p.x; VE.camY = S.p.y; } }
    if (typeof hieuUngSuKien === 'function') hieuUngSuKien(e, d);
  };

  khoiTaoUI();
  caiDieuKhien(xuLyPhim);
  coGian();
  manHinhTieuDe();

  // Lưu khi rời trang
  const luuNgay = () => { if (S) luuGame(); };
  document.addEventListener('visibilitychange', () => { if (document.hidden) luuNgay(); });
  window.addEventListener('pagehide', luuNgay);

  let truoc = performance.now();
  function khung(now) {
    let dt = (now - truoc) / 1000; truoc = now;
    if (dt > 0.1) dt = 0.1;
    try {
      const coGame = !!S;
      document.body.classList.toggle('trongGame', coGame);
      if (coGame) {
        if (!tamDung() && !R.chet) capNhat(dt, { mx: IN.mx, my: IN.my, bam: IN.bam, giu: IN.giu });
        IN.bam = false;
        veTheGioi(ctx, tamDung() ? dt * 0.3 : dt);
        capNhatHUD();
      } else {
        IN.bam = false;
        ctx.setTransform(VE.dpr, 0, 0, VE.dpr, 0, 0);
        if (typeof veCanhTieuDe === 'function' && VE.dep) veCanhTieuDe(ctx, dt);
        else { ctx.fillStyle = gradDoc(ctx, 0, VE.H, '#ffd9a0', '#2f86c8'); ctx.fillRect(0, 0, VE.W, VE.H); }
      }
    } catch (e) {
      console.error(e);
    }
    requestAnimationFrame(khung);
  }
  requestAnimationFrame(khung);
})();
