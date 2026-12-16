'use strict';
/* ==========================================================================
   VÒNG LẶP CHÍNH: khởi động, bước cập nhật cố định 1/60 giây, vẽ, cập nhật nút HUD
   ========================================================================== */
const BUOC = 1 / 60;
let tichLuy = 0, lanTruoc = performance.now(), hudTG = 0;

function khoiDongGame() {
  doiKichThuoc();
  window.addEventListener('resize', () => { doiKichThuoc(); kiemTraXoay(); });
  window.addEventListener('orientationchange', () => setTimeout(() => { doiKichThuoc(); kiemTraXoay(); }, 200));
  ganBanPhim();
  ganCamUng();
  AT.datBat(UI.caiDat.nhac, UI.caiDat.amThanh);
  // Âm thanh chỉ bật được sau lần chạm/bấm đầu tiên
  const moAm = () => AT.khoiDong();
  window.addEventListener('pointerdown', moAm);
  window.addEventListener('keydown', moAm);
  // Rời tab → tạm dừng
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && G.trangThai === 'choi') { luuGame(); UI.moMenu(); }
  });
  khoiTaoTheGioi();
  UI.manTieuDe();
  kiemTraXoay();
  requestAnimationFrame(vongLap);
}

function kiemTraXoay() {
  const doc = window.innerHeight > window.innerWidth * 1.1;
  document.getElementById('xoayMay').classList.toggle('an', !(doc && laCamUng() && G.trangThai === 'choi'));
}

function vongLap(bayGio) {
  let dt = (bayGio - lanTruoc) / 1000;
  lanTruoc = bayGio;
  if (dt > 0.25) dt = 0.25;
  tichLuy += dt;
  let buoc = 0;
  while (tichLuy >= BUOC && buoc < 5) {
    docNut();
    if (G.trangThai === 'choi') {
      if (NUT.menuMoi) UI.moMenu();
      else if (NUT.banDoMoi) UI.moMenu('banDo');
      else capNhat(BUOC);
    }
    xoaNutMoi();
    tichLuy -= BUOC; buoc++;
  }
  if (buoc === 5) tichLuy = 0;
  try { veKhung(); } catch (e) { console.error(e); }
  hudTG -= dt;
  if (hudTG <= 0) { hudTG = 0.2; capNhatNutHUD(); }
  requestAnimationFrame(vongLap);
}

// Cập nhật số thuốc, phép đang chọn và ẩn/hiện nút theo năng lực đã có
function capNhatNutHUD() {
  if (!S || G.trangThai !== 'choi') return;
  document.getElementById('soThuoc').textContent = S.thuoc;
  document.getElementById('iconPhep').textContent = S.phep ? PHEP[S.phep].icon : '✨';
  document.getElementById('manaPhep').textContent = S.phep ? PHEP[S.phep].mana : '';
  const cd = UI.caiDat.hienNut;
  const hienCU = cd === 'bat' || (cd === 'tuDong' && laCamUng());
  document.getElementById('camUng').classList.toggle('an', !hienCU);
  document.getElementById('hudNut').classList.remove('an');
  document.getElementById('nutPhepCU').classList.toggle('an', !S.phep);
  document.getElementById('nutLuotCU').classList.toggle('an', !S.kn.luot);
  document.getElementById('nutDBCU').classList.toggle('an', !(S.kn.suong || S.kn.moc));
  kiemTraXoay();
}

khoiDongGame();
