// =====================================================================
//  LOGIC CHÍNH: thời gian, đói khát, túi đồ, trang bị, chế tạo,
//  khai thác tài nguyên, câu cá, ngủ, trồng trọt, ra khơi, nhiệm vụ,
//  chế độ tự động (auto thu thập).
//  File này không đụng tới canvas/DOM nên chạy thử được bằng node.
// =====================================================================

let S = null;                 // trạng thái được lưu (xem taoMoi)
const R = {                   // trạng thái tạm, không lưu
  w: null, quai: [], dan: [], canh: [], chu: [], ctO: new Map(), nutMau: {}, lac: {},
  vung: null, cau: null, chet: false, batTu: 0, rung: 0, hoiDong: 0,
  demSinh: 0, demHoi: 0, demNV: 0, demLuu: 0, trum: null, bom: [],
  autoMuc: null, autoBo: {}, autoKet: 0, autoNe: 0, autoNeHuong: 1, autoLan: 0, autoTin: '',
  bao: () => {}, banner: () => {}, amThanh: () => {}, luu: () => {}, suKien: () => {},
};
const BO_DAO = [];
function layDao(i) { return BO_DAO[i] || (BO_DAO[i] = taoDao(i)); }
const ngauNhien = (a, b) => a + Math.random() * (b - a);
const soNguyen = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const kc = (a, b, c, d) => Math.hypot(a - c, b - d);
const kep = (v, a, b) => Math.max(a, Math.min(b, v));
const DOKHO = () => CB.DO_KHO[S.doKho] || CB.DO_KHO.thuong;

// ---------- Tạo ván mới ----------
function taoMoi(doKho) {
  S = {
    pb: 1, doKho: doKho || 'thuong', dao: 0, daoMo: 0, t: CB.GIAY_MOI_NGAY * 0.08, tgChoi: 0,
    p: { x: 0, y: 0, mau: 100, no: 85, nuoc: 85, doc: 0, hx: 0, hy: 1, duocCon: 0,
      trangBi: { vuKhi: null, giap: null, mu: null, den: null, giay: null, trangSuc: null } },
    tui: { quaMong: 2 }, tong: {}, daChe: {}, daHa: {}, soNau: 0, soCa: 0, nv: 0,
    khaiThac: [{}, {}, {}, {}], ct: [[], [], [], []], trum: {}, hoiSinh: null, auto: false, xong: false,
  };
  vaoDao(0, true);
}

// ---------- Thời gian & mùa ----------
const ngay = () => Math.floor(S.t / CB.GIAY_MOI_NGAY) + 1;
const phanNgay = () => (S.t % CB.GIAY_MOI_NGAY) / CB.GIAY_MOI_NGAY;
const muaSo = () => Math.floor((ngay() - 1) / CB.NGAY_MOI_MUA) % 4;
function laDem() { const p = phanNgay(); return p >= CB.BAT_DAU_DEM || p < 0.04; }
function doToi() {
  const p = phanNgay(), M = 0.86;
  if (p < 0.05) return M * (1 - p / 0.05) + 0.0;
  if (p < CB.BAT_DAU_CHANG_VANG) return 0;
  if (p < CB.BAT_DAU_DEM) return M * (p - CB.BAT_DAU_CHANG_VANG) / (CB.BAT_DAU_DEM - CB.BAT_DAU_CHANG_VANG);
  return M;
}
// Trời mưa: mùa Thu, một số ngày, từ sáng tới chiều
function troiMua() { const p = phanNgay(); return muaSo() === 2 && bam(ngay(), S.dao, 7) < 0.65 && p > 0.15 && p < 0.55; }

// ---------- Túi đồ ----------
const co = id => S.tui[id] || 0;
function them(id, n, hienChu) {
  if (!n) return;
  S.tui[id] = (S.tui[id] || 0) + n;
  S.tong[id] = (S.tong[id] || 0) + n;
  if (hienChu !== false) chuBay(S.p.x, S.p.y - 34, '+' + n + ' ' + VAT[id].icon, '#fff6c2');
  const v = VAT[id];
  if (v.loai === 'trang' && tuDongTrang(id)) R.bao('Đã trang bị ' + v.icon + ' ' + v.ten);
}
function bot(id, n) {
  S.tui[id] = (S.tui[id] || 0) - n;
  if (S.tui[id] <= 0) {
    delete S.tui[id];
    for (const o in S.p.trangBi) if (S.p.trangBi[o] === id) S.p.trangBi[o] = null;
  }
}
function chuBay(x, y, s, mau) { R.chu.push({ x, y, s, mau: mau || '#fff', t: 1.1 }); if (R.chu.length > 40) R.chu.shift(); }

// ---------- Trang bị ----------
function diemTrang(v) {
  if (!v) return -1;
  switch (v.o) {
    case 'vuKhi': return v.danh;
    case 'giap': case 'mu': return v.thu * 100 + (v.mauThem || 0);
    case 'giay': return v.toc;
    case 'trangSuc': return v.mauThem;
    case 'den': return v.sang;
  }
  return 0;
}
function tuDongTrang(id) {
  const v = VAT[id], dang = S.p.trangBi[v.o];
  if (v.o === 'den') return false;               // đuốc: người chơi tự cầm khi trời tối (hoặc tự động lúc tối)
  if (v.xa && !co(v.xa)) { if (dang) return false; }
  if (!dang || diemTrang(v) > diemTrang(VAT[dang])) { S.p.trangBi[v.o] = id; return true; }
  return false;
}
function trangBi(id) {
  const v = VAT[id];
  if (!v || v.loai !== 'trang' || !co(id)) return;
  if (S.p.trangBi[v.o] === id) { S.p.trangBi[v.o] = null; R.bao('Đã tháo ' + v.ten); return; }
  S.p.trangBi[v.o] = id;
  if (id === 'duoc' && S.p.duocCon <= 0) S.p.duocCon = CB.DUOC_CHAY;
  R.bao('Đã trang bị ' + v.icon + ' ' + v.ten);
}
const tb = o => S.p.trangBi[o] ? VAT[S.p.trangBi[o]] : null;
function mauToiDa() { let m = CB.MAU_GOC; for (const o of ['mu', 'trangSuc', 'giap']) { const v = tb(o); if (v && v.mauThem) m += v.mauThem; } return m; }
function phongThu() { let t = 0; for (const o of ['giap', 'mu']) { const v = tb(o); if (v) t += v.thu; } return Math.min(0.72, t); }
function bacCong(cong) { let b = 0; for (const id in S.tui) { const v = VAT[id]; if (v.cong === cong && (v.bac || 1) > b) b = v.bac || 1; } return b; }
function congCu(cong) { let best = null; for (const id in S.tui) { const v = VAT[id]; if (v.cong === cong && (!best || (v.bac || v.muc || 1) > (best.bac || best.muc || 1))) best = v; } return best; }
function banKinhSang() {
  const v = tb('den'); let r = 70;                 // luôn thấy mờ mờ quanh người cho bé đỡ sợ
  if (v) r = v.sang;
  return r;
}
function tenCongCu(cong, bac) {
  for (const id in VAT) { const v = VAT[id]; if (v.cong === cong && v.bac === bac) return v.ten; }
  return cong;
}

// ---------- Ô đất, va chạm ----------
function nutSong(n) {
  const k = S.khaiThac[S.dao][n.id];
  if (k === undefined) return true;
  if (k <= ngay()) { delete S.khaiThac[S.dao][n.id]; return true; }
  return false;
}
function dungRaCT() {
  R.ctO = new Map();
  for (const c of S.ct[S.dao]) R.ctO.set(c.ty * R.w.N + c.tx, c);
}
function chan(tx, ty, bay) {
  const w = R.w, t = oTai(w, tx, ty);
  if (bay) return tx < 1 || ty < 1 || tx >= w.N - 1 || ty >= w.N - 1;
  if (!O_INFO[t].di) return true;
  const k = ty * w.N + tx, id = w.nutO[k];
  if (id >= 0) { const n = w.nut[id], d = NUT[n.t]; if (d.ran && (d.goc || nutSong(n))) return true; }
  const c = R.ctO.get(k);
  if (c && c.t !== 'luongDat' && c.t !== 'bayThu') return true;
  return false;
}
function vaCham(x, y, r, bay) {
  const O = CB.O;
  const diem = [[-r, -r * 0.4], [r, -r * 0.4], [-r, r * 0.6], [r, r * 0.6]];
  for (const [dx, dy] of diem) if (chan(Math.floor((x + dx) / O), Math.floor((y + dy) / O), bay)) return true;
  return false;
}
function diChuyen(e, dx, dy, bay) {
  let di = false;
  // Đang bị kẹt trong vật cản (vd. vừa dựng công trình sát người) thì cho đi xuyên ra ngoài
  if (vaCham(e.x, e.y, e.r, bay)) { e.x += dx; e.y += dy; return !!(dx || dy); }
  if (dx && !vaCham(e.x + dx, e.y, e.r, bay)) { e.x += dx; di = true; }
  if (dy && !vaCham(e.x, e.y + dy, e.r, bay)) { e.y += dy; di = true; }
  return di;
}
const oCua = (x, y) => oTai(R.w, Math.floor(x / CB.O), Math.floor(y / CB.O));
function ganCT(loai, x, y, banKinh) {
  for (const c of S.ct[S.dao]) if (c.t === loai && kc((c.tx + 0.5) * CB.O, (c.ty + 0.5) * CB.O, x, y) <= banKinh) return c;
  return null;
}
const ganLua = (x, y, r) => ganCT('luaTrai', x, y, r);
function ganDungNham(x, y) {
  const tx = Math.floor(x / CB.O), ty = Math.floor(y / CB.O);
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (oTai(R.w, tx + i, ty + j) === T.NHAM) return true;
  return false;
}

// ---------- Vào đảo ----------
function vaoDao(i, dauTien) {
  S.dao = i; S.daoMo = Math.max(S.daoMo, i);
  R.w = layDao(i);
  dungRaCT();
  R.quai = []; R.dan = []; R.canh = []; R.bom = []; R.nutMau = {}; R.cau = null; R.trum = null; R.autoMuc = null; R.autoBo = {};
  const d = R.w.diemDo;
  if (dauTien || !S.hoiSinh || S.hoiSinh.dao !== i) { S.p.x = (d.tx + 0.5) * CB.O; S.p.y = (d.ty + 0.5) * CB.O; }
  else { S.p.x = S.hoiSinh.x; S.p.y = S.hoiSinh.y; }
  if (typeof sinhQuaiBanDau === 'function') sinhQuaiBanDau();
  R.suKien('vaoDao', i);
}

// ---------- Mỗi khung hình ----------
// vao = { mx, my: hướng cần điều khiển (-1..1), bam: vừa bấm hành động, giu: đang giữ }
function capNhat(dt, vao) {
  if (!S || R.chet || S.xong) return;
  dt = Math.min(dt, 0.05);
  S.t += dt; S.tgChoi += dt;
  const P = S.p;
  P.r = CB.BAN_KINH;
  R.batTu = Math.max(0, R.batTu - dt);
  R.rung = Math.max(0, R.rung - dt * 3);
  R.hoiDong = Math.max(0, (R.hoiDong || 0) - dt);
  if (R.vung) { R.vung.t -= dt; if (R.vung.t <= 0) R.vung = null; }
  for (const k in R.lac) { R.lac[k] -= dt; if (R.lac[k] <= 0) delete R.lac[k]; }

  // --- Điều khiển: người chơi hoặc auto ---
  let mx = vao.mx || 0, my = vao.my || 0, bam = vao.bam, giu = vao.giu;
  const coTay = Math.abs(mx) + Math.abs(my) > 0.15;
  if (coTay) { R.autoMuc = null; }
  if (S.auto && !coTay && !bam) {
    const a = capNhatAuto(dt);
    if (a) { mx = a.mx; my = a.my; bam = a.bam; }
  } else R.autoTin = '';

  // --- Di chuyển ---
  if (Math.abs(mx) + Math.abs(my) > 0.15) {
    const l = Math.hypot(mx, my), m = Math.min(1, l);
    P.hx = mx / l; P.hy = my / l;
    if (R.cau) { R.cau = null; R.bao('Đã thu cần câu'); }
    const t = oCua(P.x, P.y), cham = O_INFO[t].cham || 1, g = tb('giay');
    const toc = CB.TOC_DO * (1 + (g ? g.toc : 0)) * cham * m * (R.autoLan > 0 ? 1.1 : 1);
    R.dangDi = diChuyen(P, P.hx * toc * dt, P.hy * toc * dt, false);
  } else R.dangDi = false;

  // --- Hành động ---
  if (bam || (giu && R.hoiDong <= 0 && !R.cau)) hanhDong(!!bam);

  // --- Câu cá ---
  if (R.cau) capNhatCau(dt);

  // --- Sinh tồn ---
  capNhatSinhTon(dt);

  // --- Quái, đạn, bom ---
  if (typeof capNhatQuai === 'function') capNhatQuai(dt);
  capNhatBom(dt);

  // --- Chữ bay ---
  for (const c of R.chu) { c.t -= dt; c.y -= 26 * dt; }
  R.chu = R.chu.filter(c => c.t > 0);

  // --- Nhiệm vụ & tự lưu ---
  R.demNV -= dt; if (R.demNV <= 0) { R.demNV = 0.5; kiemTraNV(); }
  R.demLuu -= dt; if (R.demLuu <= 0) { R.demLuu = CB.GIAY_TU_LUU; R.luu(); }
}

function capNhatSinhTon(dt) {
  const P = S.p, k = DOKHO(), dem = laDem(), mua = muaSo();
  let giamNo = CB.GIAM_NO * k.giam, giamNuoc = CB.GIAM_NUOC * k.giam;
  const giap = tb('giap');
  if (mua === 3 && dem && !ganLua(P.x, P.y, 130) && !(giap && giap.am)) giamNo *= CB.NHAN_DOI_DEM_DONG;
  if (mua === 1 && !dem && !tb('mu')) giamNuoc *= CB.NHAN_KHAT_MUA_HA;
  if (S.dao === 3 && !(giap && giap.chiuNhiet)) giamNuoc *= CB.NHAN_KHAT_NUI_LUA;
  if (troiMua()) giamNuoc *= 0.4;
  P.no = Math.max(0, P.no - giamNo * dt);
  P.nuoc = Math.max(0, P.nuoc - giamNuoc * dt);
  const mmax = mauToiDa();
  let dm = 0;
  if (P.no <= 0 || P.nuoc <= 0) dm -= CB.MAT_MAU_KHI_KIET;
  else if (P.no > 50 && P.nuoc > 50) dm += CB.HOI_MAU;
  const ts = tb('trangSuc'); if (ts && ts.hoiMau) dm += ts.hoiMau;
  if (P.doc > 0) { P.doc -= dt; dm -= CB.MAT_MAU_DOC; }
  if (S.dao === 3 && ganDungNham(P.x, P.y) && !(giap && giap.chiuNhiet)) {
    dm -= CB.MAT_MAU_NONG;
    if (Math.random() < dt * 0.6) R.bao('🔥 Nóng quá! Cần Áo Chịu Nhiệt để lại gần dung nham.');
  }
  P.mau = Math.min(mmax, P.mau + dm * dt);
  if (P.mau <= 0) chet();
  // Đuốc cháy dần khi trời tối
  if (P.trangBi.den === 'duoc' && doToi() > 0.25) {
    if (P.duocCon <= 0) P.duocCon = CB.DUOC_CHAY;
    P.duocCon -= dt;
    if (P.duocCon <= 0) {
      bot('duoc', 1);
      if (co('duoc')) { P.trangBi.den = 'duoc'; P.duocCon = CB.DUOC_CHAY; R.bao('Đuốc tàn, châm cây mới 🔥'); }
      else { P.trangBi.den = null; R.bao('Đuốc đã tàn! Hãy chế thêm đuốc.'); }
    }
  }
  // Trời tối mà chưa cầm đèn thì tự cầm (cho bé đỡ quên)
  if (doToi() > 0.4 && !P.trangBi.den) {
    if (co('denLong')) P.trangBi.den = 'denLong';
    else if (co('duoc')) { P.trangBi.den = 'duoc'; if (P.duocCon <= 0) P.duocCon = CB.DUOC_CHAY; }
  }
}

// ---------- Hành động theo ngữ cảnh ----------
function quaiGan(x, y, r) {
  let best = null, bd = r;
  for (const q of R.quai) {
    if (q.mau <= 0 || q.an || q.tan) continue;
    const d = kc(x, y, q.x, q.y) - q.r;
    if (d < bd) { bd = d; best = q; }
  }
  return best;
}
function nutGan(x, y, r) {
  const w = R.w, O = CB.O, tx = Math.floor(x / O), ty = Math.floor(y / O);
  let best = null, bd = r;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
    const X = tx + i, Y = ty + j;
    if (X < 0 || Y < 0 || X >= w.N || Y >= w.N) continue;
    const id = w.nutO[Y * w.N + X];
    if (id < 0) continue;
    const n = w.nut[id];
    if (!nutSong(n)) continue;
    const d = kc(x, y, n.x, n.y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
function hanhDong(moiBam) {
  const P = S.p;
  if (R.cau) { if (moiBam) giatCan(); return; }
  if (R.hoiDong > 0) return;
  const vk = tb('vuKhi');
  const xa = vk && vk.xa && co(vk.xa) > 0;
  // 1) Quái ở gần → đánh
  const q = quaiGan(P.x, P.y, xa ? 300 : (vk ? vk.tam : 40) + 22);
  if (q) {
    const l = kc(P.x, P.y, q.x, q.y) || 1;
    P.hx = (q.x - P.x) / l; P.hy = (q.y - P.y) / l;
    if (xa) banTen(q, vk); else vung();
    return;
  }
  // 2) Tài nguyên trong tầm với
  const tx = P.x + P.hx * 16, ty = P.y + P.hy * 16;
  const n = nutGan(tx, ty, CB.TAM_VOI);
  if (n) { khaiThacNut(n); return; }
  // 3) Công trình gần
  const c = ctGan(P.x, P.y, 52);
  if (c && moiBam) { dungCT(c); return; }
  // 4) Nước phía trước
  for (const d of [20, 36]) {
    const t = oCua(P.x + P.hx * d, P.y + P.hy * d);
    if (t === T.HO && moiBam) { uongNuoc(); return; }
    if ((t === T.SAU || t === T.NONG) && moiBam && oCua(P.x, P.y) !== T.NONG) { batDauCau(P.x + P.hx * (d + 26), P.y + P.hy * (d + 26)); return; }
  }
  if (oCua(P.x, P.y) === T.NONG && moiBam) { batDauCau(P.x + P.hx * 50, P.y + P.hy * 50); return; }
  // 5) Vung tay
  vung();
}
function ctGan(x, y, r) {
  let best = null, bd = r;
  for (const c of S.ct[S.dao]) { const d = kc((c.tx + 0.5) * CB.O, (c.ty + 0.5) * CB.O, x, y); if (d < bd) { bd = d; best = c; } }
  return best;
}
function vung() {
  const P = S.p, vk = tb('vuKhi');
  const tam = vk ? vk.tam : 40;
  let dmg = vk ? (vk.xa ? 7 : vk.danh) : CB.SAT_THUONG_TAY;
  R.hoiDong = CB.HOI_CHIEU_DANH;
  R.vung = { t: 0.2, hx: P.hx, hy: P.hy, tam };
  R.amThanh('vung');
  for (const q of R.quai) {
    if (q.mau <= 0 || q.an || q.tan) continue;
    const dx = q.x - P.x, dy = q.y - P.y, d = Math.hypot(dx, dy) || 1;
    if (d > tam + q.r) continue;
    const cos = (dx * P.hx + dy * P.hy) / d;
    if (cos > 0.25 || d < q.r + 16) thuongQuai(q, dmg * ngauNhien(0.9, 1.1), P.hx, P.hy);
  }
}
function banTen(q, vk) {
  const P = S.p, l = kc(P.x, P.y, q.x, q.y) || 1, v = 460;
  bot(vk.xa, 1);
  const dmg = vk.danh * (vk.xa === 'muiTenSat' ? 1.15 : 1);
  R.dan.push({ x: P.x, y: P.y - 12, vx: (q.x - P.x) / l * v, vy: (q.y - P.y) / l * v, ban: 'nguoi', dmg, r: 5, song: 0.9, loai: 'ten' });
  R.hoiDong = 0.5;
  R.amThanh('ban');
  if (!co(vk.xa)) R.bao('Hết ' + VAT[vk.xa].ten + '! Chế thêm ở bàn chế tạo.');
}
function khaiThacNut(n) {
  const d = NUT[n.t];
  let luc = 1;
  if (d.cong) {
    const b = bacCong(d.cong);
    if (b < d.bac) { R.bao('Cần ' + tenCongCu(d.cong, d.bac) + ' để khai thác ' + d.ten.toLowerCase()); R.hoiDong = 0.5; return false; }
    luc = 1 + (b - d.bac);
  }
  R.hoiDong = 0.45;
  R.vung = { t: 0.16, hx: S.p.hx, hy: S.p.hy, tam: 30, khai: true };
  const con = (R.nutMau[n.id] !== undefined ? R.nutMau[n.id] : d.mau) - luc;
  R.lac[n.id] = 0.22;
  R.suKien('khai', n);
  R.amThanh(d.cong === 'cuoc' ? 'dap' : d.cong === 'riu' ? 'chat' : 'hai');
  if (con > 0) { R.nutMau[n.id] = con; return true; }
  delete R.nutMau[n.id];
  for (const v in d.roi) { const [a, b] = d.roi[v]; them(v, soNguyen(a, b)); }
  if (n.t === 'buiCo' && Math.random() < CB.CHANCE_HAT_GIONG) them('hatGiong', 1);
  S.khaiThac[S.dao][n.id] = d.moc ? ngay() + d.moc : 1e9;
  R.suKien('xongNut', n);
  return true;
}
function uongNuoc() {
  const P = S.p;
  P.nuoc = Math.min(100, P.nuoc + CB.UONG_HO);
  chuBay(P.x, P.y - 34, '+' + CB.UONG_HO + ' 💧', '#9fe0ff');
  const b = congCu('binh');
  if (b) them('nuocSach', b.muc, true);
  R.hoiDong = 0.5;
  R.amThanh('uong');
  R.suKien('uong');
}

// ---------- Câu cá ----------
function batDauCau(x, y) {
  if (!co('canCau')) { R.bao('Cần có 🎣 Cần Câu để câu cá (chế ở Bàn Chế Tạo).'); R.hoiDong = 0.5; return; }
  R.cau = { x, y, t: 0, cho: ngauNhien(CB.CHO_CA_CAN[0], CB.CHO_CA_CAN[1]), can: false };
  R.hoiDong = 0.3;
  R.amThanh('quang');
}
function capNhatCau(dt) {
  const c = R.cau;
  c.t += dt;
  if (!c.can && c.t >= c.cho) { c.can = true; c.tc = CB.CUA_SO_GIAT; R.amThanh('ca'); R.suKien('caCan'); }
  if (c.can) { c.tc -= dt; if (c.tc <= 0) { R.cau = null; R.bao('Cá chạy mất rồi! Bấm khi thấy dấu ❗'); } }
}
function giatCan() {
  const c = R.cau; R.cau = null; R.hoiDong = 0.35;
  if (!c.can) { R.bao('Sớm quá, cá chưa cắn câu!'); return; }
  const r = Math.random();
  if (r < 0.86) { them('caSong', 1); S.soCa++; R.amThanh('duoc'); }
  else if (r < 0.94) { them(S.dao >= 2 ? 'say' : 'voSo', 2); }
  else { // rương trôi dạt
    const qua = [['dayThung', 3], ['go', 4], ['da', 4], ['bangGac', 1], ['dayLeo', 3], ['thoiSat', 1], ['vang', 1]];
    const [v, s] = qua[Math.min(qua.length - 1, soNguyen(0, 3 + S.dao))];
    R.bao('🎁 Câu được rương trôi dạt!'); them(v, s);
  }
}

// ---------- Ăn uống ----------
function an(id) {
  const v = VAT[id];
  if (!v || v.loai !== 'an' || !co(id)) return false;
  const P = S.p;
  P.no = kep(P.no + v.an[0], 0, 100);
  P.nuoc = kep(P.nuoc + v.an[1], 0, 100);
  P.mau = kep(P.mau + v.an[2], 0, mauToiDa());
  if (v.giaiDoc) P.doc = 0;
  if (v.an[2] < 0 && P.mau <= 0) P.mau = 1;
  bot(id, 1);
  chuBay(P.x, P.y - 40, v.icon, '#fff');
  if (v.an[2] < 0) R.bao('Ăn đồ sống hơi đau bụng! Nướng ở lửa trại sẽ ngon hơn.');
  R.amThanh('an');
  return true;
}
function chonMonAn() {
  const P = S.p, mmax = mauToiDa();
  let best = null, bd = 0;
  for (const id in S.tui) {
    const v = VAT[id]; if (v.loai !== 'an') continue;
    const [n, w, m] = v.an;
    let d = Math.min(n, 100 - P.no) * (P.no < 50 ? 1.4 : 1) + Math.min(w, 100 - P.nuoc) * (P.nuoc < 50 ? 1.4 : 1)
      + Math.min(m, mmax - P.mau) * (P.mau < mmax * 0.5 ? 1.6 : 0.6);
    if (m < 0) d += m * 1.5;
    if (v.giaiDoc && P.doc > 0) d += 40;
    if (d > bd) { bd = d; best = id; }
  }
  return best;
}
function anNhanh() {
  const id = chonMonAn();
  if (!id) { R.bao('Không có gì ăn được! Hái quả, câu cá, săn thú nhé.'); return false; }
  return an(id);
}

// ---------- Chế tạo ----------
function moCT(c) { return c.dao <= S.daoMo; }
function thieuCT(c) {
  const thieu = [];
  for (const v in c.vao) if (co(v) < c.vao[v]) thieu.push(v);
  if (c.can) for (const v in c.can) if (co(v) < c.can[v]) thieu.push(v);
  return thieu;
}
function ganTram(tram) { return !tram || !!ganCT(tram, S.p.x, S.p.y, CB.O * 3.5); }
function coTheChe(c) { return moCT(c) && ganTram(c.tram) && thieuCT(c).length === 0; }
function viTriDat() {
  const P = S.p, O = CB.O, ptx = Math.floor(P.x / O), pty = Math.floor(P.y / O);
  const thu = [[Math.round(P.hx), Math.round(P.hy)]];
  for (let r = 1; r <= 2; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (Math.max(Math.abs(i), Math.abs(j)) === r) thu.push([i, j]);
  for (const [i, j] of thu) {
    if (!i && !j) continue;
    const tx = ptx + i, ty = pty + j, t = oTai(R.w, tx, ty);
    if (!O_INFO[t].di || t === T.NONG) continue;
    const k = ty * R.w.N + tx, id = R.w.nutO[k];
    if (id >= 0) { const n = R.w.nut[id]; if (nutSong(n) || NUT[n.t].goc) continue; }
    if (R.ctO.has(k)) continue;
    // không dựng đè lên người bé An (hộp va chạm chồm sang ô bên cạnh)
    const r = CB.BAN_KINH + 3;
    if (P.x + r > tx * O && P.x - r < (tx + 1) * O && P.y + r > ty * O && P.y - r < (ty + 1) * O) continue;
    if (R.w.san && kc(tx, ty, R.w.san.tx, R.w.san.ty) < CB.BAN_KINH_SAN_TRUM + 1) continue;
    return { tx, ty };
  }
  return null;
}
function cheTao(c) {
  if (!moCT(c)) return false;
  if (!ganTram(c.tram)) { R.bao('Cần đứng gần ' + VAT[c.tram].icon + ' ' + VAT[c.tram].ten); return false; }
  if (thieuCT(c).length) { R.bao('Chưa đủ nguyên liệu'); return false; }
  const v = VAT[c.ra];
  let cho = null;
  if (v.loai === 'ct') { cho = viTriDat(); if (!cho) { R.bao('Không còn chỗ trống để dựng. Ra chỗ thoáng hơn nhé!'); return false; } }
  for (const k in c.vao) bot(k, c.vao[k]);
  S.daChe[c.ra] = (S.daChe[c.ra] || 0) + c.sl;
  if (c.tram === 'luaTrai') S.soNau += c.sl;
  if (cho) {
    const ct = { t: c.ra, tx: cho.tx, ty: cho.ty };
    S.ct[S.dao].push(ct); dungRaCT();
    if (c.ra === 'leuLa') { S.hoiSinh = { dao: S.dao, x: (cho.tx + 0.5) * CB.O, y: (cho.ty + 1.3) * CB.O }; }
    R.bao('Đã dựng ' + v.icon + ' ' + v.ten);
    R.suKien('dung', ct);
  } else {
    them(c.ra, c.sl);
    if (v.loai === 'thuyen') R.bao(v.icon + ' ' + v.ten + ' đã sẵn sàng! Ra bờ biển bấm ⛵ để ra khơi.');
  }
  R.amThanh('che');
  kiemTraNV();
  R.luu();
  return true;
}
function dungCT(c) {
  const v = VAT[c.t];
  if (c.t === 'leuLa') return nguLeu(c);
  if (c.t === 'luongDat') return chamLuong(c);
  if (c.t === 'luaTrai' || c.t === 'banCheTao' || c.t === 'loNung') { R.suKien('moCheTao', c.t); return; }
  R.bao(v.icon + ' ' + v.ten);
}
function nguLeu(c) {
  const p = phanNgay();
  S.hoiSinh = { dao: S.dao, x: (c.tx + 0.5) * CB.O, y: (c.ty + 1.3) * CB.O };
  if (!(p >= CB.BAT_DAU_CHANG_VANG - 0.04 || p < 0.04)) { R.bao('⛺ Đã lưu chỗ hồi sinh. Trời tối mới ngủ được.'); R.luu(); return; }
  if (R.quai.some(q => q.mau > 0 && !q.tan && (q.d.kieu === 'du' || q.gian) && kc(q.x, q.y, S.p.x, S.p.y) < 230)) { R.bao('Có thú dữ ở gần, chưa ngủ được!'); return; }
  const D = CB.GIAY_MOI_NGAY;
  S.t = (p < 0.04 ? Math.floor(S.t / D) : Math.floor(S.t / D) + 1) * D + 0.06 * D;
  const P = S.p;
  P.no = Math.max(8, P.no - 15); P.nuoc = Math.max(8, P.nuoc - 15);
  P.mau = Math.min(mauToiDa(), P.mau + 40);
  R.quai = R.quai.filter(q => !q.d.dem);
  R.bao('🌅 Một đêm yên giấc. Ngày ' + ngay() + ' bắt đầu!');
  R.suKien('ngu');
  R.luu();
}
function chamLuong(c) {
  if (c.gieo) {
    const con = c.gieo + CB.NGAY_LON_CAY_TRONG - ngay();
    if (con <= 0) { c.gieo = 0; them('khoai', soNguyen(2, 3)); if (Math.random() < 0.6) them('hatGiong', 1); R.amThanh('hai'); }
    else R.bao('🌱 Cây đang lớn, ' + con + ' ngày nữa thu hoạch.');
    return;
  }
  if (!co('hatGiong')) { R.bao('Cần 🌰 Hạt Giống (nhổ bụi cỏ để tìm).'); return; }
  bot('hatGiong', 1); c.gieo = ngay(); R.bao('Đã gieo hạt. Ngày mai có khoai lang 🥔');
}

// ---------- Bom (Thuốc Nổ) ----------
function nemBom() {
  if (!co('thuocNo')) return;
  bot('thuocNo', 1);
  const P = S.p;
  R.bom.push({ x: P.x + P.hx * 110, y: P.y + P.hy * 110, t: 1.1 });
  R.amThanh('quang');
}
function capNhatBom(dt) {
  for (const b of R.bom) {
    b.t -= dt;
    if (b.t <= 0) {
      const r = VAT.thuocNo.no;
      R.rung = 0.8 * CB.RUNG_MAN_HINH; R.amThanh('no'); R.suKien('no', b);
      for (const q of R.quai) if (q.mau > 0 && !q.an && kc(q.x, q.y, b.x, b.y) < r + q.r) thuongQuai(q, 160, 0, 0);
      for (const n of R.w.nut) {
        if (NUT[n.t].cong === 'cuoc' && nutSong(n) && kc(n.x, n.y, b.x, b.y) < r) {
          khaiThacNutBom(n);
        }
      }
    }
  }
  R.bom = R.bom.filter(b => b.t > 0);
}
function khaiThacNutBom(n) {
  const d = NUT[n.t];
  delete R.nutMau[n.id];
  for (const v in d.roi) { const [a, b] = d.roi[v]; them(v, soNguyen(a, b)); }
  S.khaiThac[S.dao][n.id] = ngay() + d.moc;
}

// ---------- Ra khơi ----------
function coTheRaKhoi() {
  const P = S.p, t = oCua(P.x, P.y);
  if (t !== T.CAT && t !== T.NONG) return false;
  const O = CB.O, tx = Math.floor(P.x / O), ty = Math.floor(P.y / O);
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (oTai(R.w, tx + i, ty + j) === T.SAU) return true;
  return false;
}
function daoDiDuoc() {
  let m = 0;
  for (const id in S.tui) { const v = VAT[id]; if (v.loai === 'thuyen' && v.den > m) m = v.den; }
  return m;
}
function raKhoi(i) {
  if (i === 4) { if (daoDiDuoc() < 4) return false; S.xong = true; kiemTraNV(); R.luu(); R.suKien('veNha'); return true; }
  if (i > daoDiDuoc() || i === S.dao) return false;
  vaoDao(i, true);
  S.hoiSinh = null;
  R.banner(DAO[i].ten, DAO[i].moTa);
  kiemTraNV();
  R.luu();
  return true;
}

// ---------- Bị hạ & hồi sinh ----------
function chet() {
  if (R.chet) return;
  R.chet = true; R.cau = null;
  R.suKien('chet');
}
function hoiSinh() {
  const k = DOKHO(), P = S.p;
  const mat = [];
  if (k.matDo > 0) for (const id in S.tui) {
    const v = VAT[id]; if (v.loai !== 'tn' && v.loai !== 'an') continue;
    const n = Math.floor(S.tui[id] * k.matDo);
    if (n > 0) { bot(id, n); mat.push(n + ' ' + v.icon); }
  }
  const D = R.w.diemDo;
  if (S.hoiSinh && S.hoiSinh.dao === S.dao) { P.x = S.hoiSinh.x; P.y = S.hoiSinh.y; }
  else { P.x = (D.tx + 0.5) * CB.O; P.y = (D.ty + 0.5) * CB.O; }
  P.mau = mauToiDa() * 0.7; P.no = Math.max(P.no, 50); P.nuoc = Math.max(P.nuoc, 50); P.doc = 0;
  R.quai = R.quai.filter(q => q.d.trum || kc(q.x, q.y, P.x, P.y) > 420);
  if (R.trum) datLaiTrum(R.trum);
  R.chet = false; R.batTu = 2;
  R.luu();
  return mat;
}

// ---------- Nhiệm vụ ----------
function nvXong(nv) {
  switch (nv.kieu) {
    case 'nhat': return (S.tong[nv.vat] || 0) >= nv.sl;
    case 'che': return (S.daChe[nv.vat] || 0) >= nv.sl;
    case 'nau': return S.soNau >= nv.sl;
    case 'cau': return S.soCa >= nv.sl;
    case 'haNhieu': return nv.vat.reduce((s, v) => s + (S.daHa[v] || 0), 0) >= nv.sl;
    case 'dao': return S.daoMo >= nv.dao;
    case 'trum': return !!S.trum[nv.vat];
    case 'venha': return S.xong;
  }
  return false;
}
function tienDoNV(nv) {
  switch (nv.kieu) {
    case 'nhat': return Math.min(nv.sl, S.tong[nv.vat] || 0) + '/' + nv.sl;
    case 'nau': return Math.min(nv.sl, S.soNau) + '/' + nv.sl;
    case 'cau': return Math.min(nv.sl, S.soCa) + '/' + nv.sl;
    case 'haNhieu': return Math.min(nv.sl, nv.vat.reduce((s, v) => s + (S.daHa[v] || 0), 0)) + '/' + nv.sl;
  }
  return '';
}
function kiemTraNV() {
  for (let lan = 0; lan < 3; lan++) {
    const nv = NHIEM_VU[S.nv];
    if (!nv || !nvXong(nv)) return;
    S.nv++;
    for (const v in nv.thuong) them(v, nv.thuong[v], false);
    const qua = Object.keys(nv.thuong).map(v => nv.thuong[v] + ' ' + VAT[v].icon).join(', ');
    R.banner('✅ Xong: ' + nv.ten, qua ? 'Phần thưởng: ' + qua : 'Tuyệt vời!');
    R.amThanh('nhiemVu');
  }
}
// Mục tiêu để vẽ mũi tên chỉ đường (sân trùm hoặc bờ biển khi có thuyền)
function mucTieuChiDuong() {
  const nv = NHIEM_VU[S.nv];
  if (!nv) return null;
  if (nv.kieu === 'trum' && R.w.san && DAO[S.dao].trum === nv.vat) return { x: (R.w.san.tx + 0.5) * CB.O, y: (R.w.san.ty + 0.5) * CB.O };
  if ((nv.kieu === 'dao' && daoDiDuoc() >= nv.dao) || (nv.kieu === 'venha' && daoDiDuoc() >= 4)) {
    const d = R.w.diemDo; return { x: (d.tx + 0.5) * CB.O, y: (d.ty + 1.5) * CB.O };
  }
  return null;
}

// ---------- Auto thu thập ----------
// Tự đi tới tài nguyên gần nhất mà đủ công cụ để khai thác.
// Gặp thú dữ thì dừng lại để người chơi tự đánh; đói khát thì tự ăn.
function capNhatAuto(dt) {
  const P = S.p;
  if (R.cau || R.chet) return null;
  const nguy = R.quai.find(q => q.mau > 0 && !q.tan && !q.an && (q.d.kieu === 'du' || q.gian) && kc(q.x, q.y, P.x, P.y) < 170 && (!q.d.trum || q.thuc));
  if (nguy) { R.autoTin = '⚠️ Có ' + nguy.d.ten + '! Auto tạm dừng, hãy tự đánh.'; R.autoMuc = null; return null; }
  if ((P.no < 30 || P.nuoc < 30 || P.mau < mauToiDa() * 0.35) && R.hoiDong <= 0) {
    const id = chonMonAn();
    if (id && VAT[id].an[2] >= 0) { an(id); R.hoiDong = 0.6; }
  }
  R.autoLan = Math.max(0, R.autoLan - dt);
  // Chọn mục tiêu
  let n = R.autoMuc !== null ? R.w.nut[R.autoMuc] : null;
  if (n && !nutSong(n)) n = null;
  if (!n) {
    R.autoKet = 0;
    let bd = 11 * CB.O;
    for (const m of R.w.nut) {
      if (R.autoBo[m.id] && R.autoBo[m.id] > S.t) continue;
      const d = NUT[m.t];
      if (d.cong && bacCong(d.cong) < d.bac) continue;
      if (Math.abs(m.x - P.x) > bd || Math.abs(m.y - P.y) > bd) continue;
      if (!nutSong(m)) continue;
      if (R.w.san && R.trum && kc(m.tx, m.ty, R.w.san.tx, R.w.san.ty) < CB.BAN_KINH_SAN_TRUM + 3) continue;
      const dd = kc(m.x, m.y, P.x, P.y);
      if (dd < bd) { bd = dd; n = m; }
    }
    if (!n) { R.autoTin = 'Auto: gần đây hết tài nguyên, hãy đi chỗ khác.'; return null; }
    R.autoMuc = n.id; R.autoGanNhat = 1e9; R.autoKet = 0;
  }
  R.autoTin = '🤖 Auto: ' + NUT[n.t].ten.toLowerCase();
  const dx = n.x - P.x, dy = n.y - P.y, d = Math.hypot(dx, dy);
  if (d <= CB.TAM_VOI - 6) {
    P.hx = dx / (d || 1); P.hy = dy / (d || 1);
    if (R.hoiDong <= 0) { khaiThacNut(n); R.hoiDong = 0.7; }
    return { mx: 0, my: 0, bam: false };
  }
  // Kẹt đường thì né sang bên, kẹt lâu thì bỏ qua mục tiêu này
  if (d < R.autoGanNhat - 6) { R.autoGanNhat = d; R.autoKet = 0; }
  else R.autoKet += dt;
  if (R.autoKet > 3.2) { R.autoBo[n.id] = S.t + 60; R.autoMuc = null; return null; }
  let mx = dx / d, my = dy / d;
  if (R.autoKet > 0.7) {
    if (R.autoNe <= 0) { R.autoNe = 0.6; R.autoNeHuong = Math.random() < 0.5 ? 1 : -1; }
    R.autoNe -= dt;
    const nx = -my * R.autoNeHuong, ny = mx * R.autoNeHuong;
    mx = nx * 0.85 + mx * 0.15; my = ny * 0.85 + my * 0.15;
  }
  return { mx, my, bam: false };
}
