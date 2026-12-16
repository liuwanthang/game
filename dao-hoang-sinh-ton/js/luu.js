// =====================================================================
//  LƯU TIẾN TRÌNH bằng localStorage. Khoá có tiền tố riêng "dhst_"
//  để không đè lên các game khác cùng tên miền.
// =====================================================================
const KHOA_LUU = 'dhst_luu_v1';
const KHOA_CAI_DAT = 'dhst_cai_dat';

function luuGame() {
  if (!S) return false;
  try { localStorage.setItem(KHOA_LUU, JSON.stringify(S)); return true; } catch (e) { return false; }
}
function docLuu() {
  try {
    const s = localStorage.getItem(KHOA_LUU);
    if (!s) return null;
    const d = JSON.parse(s);
    return d && d.pb === 1 && d.p ? d : null;
  } catch (e) { return null; }
}
function taiGame() {
  const d = docLuu();
  if (!d) return false;
  S = d;
  // Bổ sung trường còn thiếu (phòng bản lưu cũ)
  S.khaiThac = S.khaiThac || [{}, {}, {}, {}];
  S.ct = S.ct || [[], [], [], []];
  S.trum = S.trum || {}; S.tong = S.tong || {}; S.daChe = S.daChe || {}; S.daHa = S.daHa || {};
  const x = S.p.x, y = S.p.y;
  vaoDao(S.dao, false);
  if (x && y && !vaCham(x, y, CB.BAN_KINH, false)) { S.p.x = x; S.p.y = y; }
  return true;
}
function xoaLuu() { try { localStorage.removeItem(KHOA_LUU); } catch (e) { /* bỏ qua */ } }
function docCaiDat() {
  try { return Object.assign({ tiengDong: true, rung: true }, JSON.parse(localStorage.getItem(KHOA_CAI_DAT) || '{}')); }
  catch (e) { return { tiengDong: true, rung: true }; }
}
function luuCaiDat(c) { try { localStorage.setItem(KHOA_CAI_DAT, JSON.stringify(c)); } catch (e) { /* bỏ qua */ } }
R.luu = luuGame;
