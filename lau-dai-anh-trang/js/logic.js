'use strict';
/* ==========================================================================
   LOGIC CHUNG: trạng thái game, vật lý ô gạch, chuyển phòng, vật phẩm, cấp độ
   ========================================================================== */

// Trạng thái đang chạy (không lưu)
const G = {
  tg: null,          // thế giới (sơ đồ phòng)
  phong: null,       // phòng hiện tại
  nguoi: null,       // hiệp sĩ
  quai: [], dan: [], roi: [], hat: [], chu: [],
  ruong: null,       // rương trong phòng
  trum: null,        // trùm đang đánh
  trumCho: false,    // phòng trùm chưa bắt đầu
  khoaCua: null,     // các ô cửa đang khoá khi đánh trùm
  cam: { x: 0, y: 0 }, view: { w: 416, h: 240, scale: 3 },
  rung: 0, dongHo: 0,
  trangThai: 'tieuDe', // tieuDe | choi | menu | chet | ketThuc
  goiY: '', goiYTG: 0, banner: null, chamTuong: false, chamCong: null,
  tamDung: false,
};
let S = null;   // dữ liệu lưu (xem luu.js)
let CS = null;  // chỉ số đã tính từ cấp + trang bị

const ngau = (a, b) => a + Math.random() * (b - a);
const ngauNguyen = n => Math.floor(Math.random() * n);
const kep = (v, a, b) => v < a ? a : v > b ? b : v;
function am(ten) { if (typeof AT !== 'undefined') AT.phat(ten); }
function giaoDien(ham, ...ts) { if (typeof UI !== 'undefined' && UI[ham]) return UI[ham](...ts); }
const doKho = () => CB.DO_KHO[S.doKho] || CB.DO_KHO.thuong;

/* ---------- Chỉ số ---------- */
function tinhChiSo() {
  const vk = DO[S.mac.vk], giap = DO[S.mac.giap];
  const pks = [S.mac.pk1, S.mac.pk2].filter(Boolean).map(k => DO[k]);
  const tong = key => pks.reduce((a, d) => a + (d[key] || 0), 0);
  const tatCa = 1 + tong('tatCa');
  const c = S.cap;
  CS = {
    mauMax: Math.round((CB.MAU_GOC + CB.LEN_CAP_MAU * (c - 1) + CB.BINH_SINH_LUC * S.binhMau) * (1 + tong('mauPct')) * tatCa),
    manaMax: Math.round((CB.MANA_GOC + CB.BINH_MA_LUC * S.binhMana + (giap.mana || 0) + tong('mana')) * tatCa),
    cong: (CB.CONG_GOC + CB.LEN_CAP_CONG * (c - 1) + vk.cong) * (1 + tong('congPct')) * tatCa,
    thu: (CB.THU_GOC + CB.LEN_CAP_THU * (c - 1) + giap.thu) * tatCa,
    tam: vk.tam, tocDanh: vk.toc, hieuUng: vk.hieuUng || null, phan: giap.phan || 0,
    giamNhan: tong('giamNhan'), toc: 1 + tong('tocPct'), hutXu: pks.some(d => d.hutXu), xuPct: tong('xuPct'),
    mayMan: Math.max(1, tong('mayMan')), hutMau: tong('hutMau'), hoiMa: Math.max(1, tong('hoiMa')),
    matCu: pks.some(d => d.matCu), xpPct: tong('xpPct'), batTu: CB.BAT_TU_KHI_TRUNG + tong('batTu'),
  };
  if (S.mau == null || S.mau > CS.mauMax) S.mau = CS.mauMax;
  if (S.mana == null || S.mana > CS.manaMax) S.mana = CS.manaMax;
}

/* ---------- Bắt đầu / tiếp tục ---------- */
function khoiTaoTheGioi() { if (!G.tg) G.tg = taoTheGioi(); }

function taoNguoi() {
  return { x: 0, y: 0, w: 10, h: 22, vx: 0, vy: 0, huong: 1, matDat: false, coyote: 0, demNhay: 0, nhayCon: 0, dangNhay: false,
    luotTG: 0, luotHoi: 0, luotHuong: 1, daLuotKhong: false, suongTG: 0, suongHoi: 0, moc: null,
    danhTG: 0, danhTong: 0.28, danhKieu: 'ngang', danhDaTrung: new Set(), danhHoi: 0, phepHoi: 0, khien: 0, khienGoc: 0,
    batTu: 0, dayLui: 0, trongNuoc: false, anToan: null, anToanTG: 0, dayNgang: 0, xuyenSan: 0, buoc: 0, tren: null };
}

function batDauMoi(doKhoChon) {
  khoiTaoTheGioi();
  S = taoDuLieuMoi(doKhoChon);
  tinhChiSo();
  G.nguoi = taoNguoi();
  hoiSinhTaiTuong(true);
  G.trangThai = 'choi';
}
function tiepTuc() {
  khoiTaoTheGioi();
  tinhChiSo();
  G.nguoi = taoNguoi();
  hoiSinhTaiTuong(true);
  G.trangThai = 'choi';
}
function hoiSinhTaiTuong(dayMau) {
  const p = taoNoiThat(G.tg.phong[S.tuong] || G.tg.phong[0]);
  if (dayMau) { S.mau = CS.mauMax; S.mana = CS.manaMax; }
  const P = G.nguoi;
  vaoPhong(p.id, p.tuong.x - P.w / 2, p.tuong.y - P.h);
}

/* ---------- Ô gạch & va chạm ---------- */
function oGach(tx, ty) {
  const p = G.phong;
  if (tx < 0 || ty < 0 || tx >= p.W || ty >= p.H) return T_RONG;
  return p.t[ty * p.W + tx];
}
// Hiệp sĩ có đi qua được cổng này lúc này không?
function quaCong(d) {
  if (!d || !d.gate) return true;
  const k = d.gate.kieu, P = G.nguoi;
  if (k === 'da') return !!S.congVo[d.id];
  if (k === 'gio') return P.luotTG > 0;
  if (k === 'thac') return !!S.kn.lan;
  if (k === 'song') return P.suongTG > 0;
  if (k === 'an') return S.manh >= 7;
  return true;
}
function ranTai(tx, ty, laNguoi) {
  const v = oGach(tx, ty);
  if (v === T_DAC) return true;
  if (v === T_CONG) {
    if (!laNguoi) return true;
    const d = G.phong.congO.get(ty * G.phong.W + tx);
    if (quaCong(d)) return false;
    if (laNguoi === true) G.chamCong = d; // chỉ nhắc khi đi ngang hoặc nhảy đập đầu vào cổng
    return true;
  }
  return false;
}
// Di chuyển một vật hình chữ nhật có va chạm với ô gạch
function diChuyen(o, dt, laNguoi) {
  o.chamTrai = o.chamPhai = o.chamTran = false;
  const O = 16;
  // ngang
  o.x += o.vx * dt;
  const y0 = Math.floor(o.y / O), y1 = Math.floor((o.y + o.h - 0.01) / O);
  if (o.vx > 0) {
    const tx = Math.floor((o.x + o.w - 0.01) / O);
    for (let ty = y0; ty <= y1; ty++) if (ranTai(tx, ty, laNguoi)) { o.x = tx * O - o.w; o.vx = 0; o.chamPhai = true; break; }
  } else if (o.vx < 0) {
    const tx = Math.floor(o.x / O);
    for (let ty = y0; ty <= y1; ty++) if (ranTai(tx, ty, laNguoi)) { o.x = (tx + 1) * O; o.vx = 0; o.chamTrai = true; break; }
  }
  // dọc
  const dayCu = o.y + o.h;
  o.y += o.vy * dt;
  const x0 = Math.floor(o.x / O), x1 = Math.floor((o.x + o.w - 0.01) / O);
  o.matDat = false;
  if (o.vy >= 0) {
    const ty = Math.floor((o.y + o.h) / O);
    for (let tx = x0; tx <= x1; tx++) {
      const v = oGach(tx, ty);
      const mot = v === T_MOT && dayCu <= ty * O + 1 && !(o.xuyenSan > 0);
      if (ranTai(tx, ty, laNguoi ? 'xuong' : false) || mot) {
        o.y = ty * O - o.h; o.vy = 0; o.matDat = true; o.tren = v; break;
      }
    }
  } else {
    const ty = Math.floor(o.y / O);
    for (let tx = x0; tx <= x1; tx++) if (ranTai(tx, ty, laNguoi)) { o.y = (ty + 1) * O; o.vy = 0; o.chamTran = true; break; }
  }
}
// Vật có chạm loại ô nào không (thu nhỏ hộp 2 đơn vị)
function chamO(o, loai) {
  const x0 = Math.floor((o.x + 2) / 16), x1 = Math.floor((o.x + o.w - 2) / 16);
  const y0 = Math.floor((o.y + 2) / 16), y1 = Math.floor((o.y + o.h - 2) / 16);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (oGach(x, y) === loai) return true;
  return false;
}
const giao = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/* ---------- Vào phòng ---------- */
function vaoPhong(id, x, y, giuVanToc) {
  if (G.khoaCua) khoaCuaPhong(false); // rời phòng trùm giữa trận (gục ngã, dịch chuyển) → mở lại cửa
  const p = taoNoiThat(G.tg.phong[id]);
  for (const [i, d] of p.congO) if (S.congVo[d.id]) p.t[i] = T_RONG; // cổng đá đã phá
  G.phong = p;
  const P = G.nguoi;
  P.x = x; P.y = y;
  if (!giuVanToc) { P.vx = 0; P.vy = 0; }
  P.anToan = null; P.moc = null;
  G.quai = []; G.dan = []; G.roi = []; G.hat = []; G.chu = [];
  G.trum = null; G.khoaCua = null; G.trumCho = false; G.chamTuong = true;
  G.ruong = (p.ruong && !S.ruong[id] && p.ruongVT) ? { x: p.ruongVT.x - 10, y: p.ruongVT.y - 16, w: 20, h: 16, vat: p.ruong, id } : null;
  if (!S.tham[id]) { S.tham[id] = 1; }
  if (G.vungTruoc !== undefined && G.vungTruoc !== p.z && !G.trumCho) G.banner = { text: VUNG[Math.min(p.z, 7)].ten, phu: '', tg: 0, song: 2.2 };
  G.vungTruoc = p.z;
  if (p.loai === 'trum' && !S.trum[p.trum]) G.trumCho = true;
  else sinhQuaiPhong(p);
  if (typeof AT !== 'undefined') AT.nhac(p.loai === 'trum' && G.trumCho ? 'trum' : Math.min(p.z, 7));
  datCamera(true);
  luuGame();
}

function sinhQuaiPhong(p) {
  if (p.loai !== 'thuong' && p.loai !== 'kho') return;
  const VB = CB.VUNG[Math.min(p.z, 7)];
  let so = p.loai === 'kho' ? (p.z >= 2 ? 1 : 0) : Math.round(p.cw * p.ch * VB.matDo * ngau(0.7, 1.3));
  const ds = VUNG[p.z].quai;
  for (let i = 0; i < so; i++) {
    let key = ds[ngauNguyen(ds.length)];
    const d = QUAI[key];
    let diem;
    if (d.ai === 'nhen') diem = p.diemTran;
    else if (d.ai === 'ca') diem = p.diemNuoc;
    else if (d.ai === 'bay' || d.ai === 'ma' || d.bayLo) diem = p.diemBay;
    else diem = p.diemQuai;
    if (!diem || !diem.length) { key = 'doi'; if (p.z >= 2) key = 'doiLua'; diem = p.diemBay; }
    if (!diem || !diem.length) continue;
    const v = diem[ngauNguyen(diem.length)];
    G.quai.push(taoQuai(key, v.x, v.y, p.z));
  }
}

/* ---------- Chuyển phòng qua cửa ---------- */
function kiemTraRaPhong() {
  const P = G.nguoi, p = G.phong;
  const cx = P.x + P.w / 2, cy = P.y + P.h / 2;
  let h = null;
  if (cx < 0) h = 'L'; else if (cx > p.W * 16) h = 'R'; else if (cy < 0) h = 'T'; else if (cy > p.H * 16) h = 'B';
  if (!h) return;
  const CW = CB.O_NGANG * 16, CH = CB.O_DOC * 16;
  const lx = kep(Math.floor(cx / CW), 0, p.cw - 1), ly = kep(Math.floor(cy / CH), 0, p.ch - 1);
  const gx = p.gx + lx + (h === 'L' ? -1 : h === 'R' ? 1 : 0);
  const gy = p.gy + ly + (h === 'T' ? -1 : h === 'B' ? 1 : 0);
  const id = G.tg.luoi.get(gx + ',' + gy);
  if (id === undefined) { P.x = kep(P.x, 2, p.W * 16 - P.w - 2); P.y = kep(P.y, 2, p.H * 16 - P.h - 2); return; }
  const q = taoNoiThat(G.tg.phong[id]);
  const ox = (gx - q.gx) * CW, oy = (gy - q.gy) * CH;
  let nx, ny;
  if (h === 'L') { nx = q.W * 16 - P.w - 1; ny = oy + (cy - ly * CH) - P.h / 2; }
  else if (h === 'R') { nx = 1; ny = oy + (cy - ly * CH) - P.h / 2; }
  else if (h === 'T') { nx = ox + (cx - lx * CW) - P.w / 2; ny = q.H * 16 - P.h - 1; P.vy = -CB.DAY_LEN_PHONG_TREN; P.dayNgang = 0.35; P.nhayCon = S.kn.nhayDoi ? 1 : 0; }
  else { nx = ox + (cx - lx * CW) - P.w / 2; ny = 1; }
  vaoPhong(id, nx, ny, true);
}

/* ---------- Camera ---------- */
function datCamera(ngay) {
  const P = G.nguoi, p = G.phong, V = G.view;
  const rw = p.W * 16, rh = p.H * 16;
  const them = V.duoi || 0; // chừa chỗ phía dưới cho nút cảm ứng (điện thoại xoay ngang)
  let tx = P.x + P.w / 2 - V.w / 2 + P.huong * 20, ty = P.y + P.h / 2 - V.h / 2 - 10 + them * 0.7;
  tx = rw <= V.w ? (rw - V.w) / 2 : kep(tx, 0, rw - V.w);
  ty = rh + them <= V.h ? (rh - V.h) / 2 + Math.min(them, (V.h - rh) / 2) : kep(ty, 0, rh - V.h + them);
  if (ngay) { G.cam.x = tx; G.cam.y = ty; }
  else { G.cam.x += (tx - G.cam.x) * 0.15; G.cam.y += (ty - G.cam.y) * 0.15; }
}

/* ---------- Hiệu ứng ---------- */
function hat(x, y, mau, so, toc, song) {
  for (let i = 0; i < so; i++) {
    const g = Math.random() * Math.PI * 2, v = (toc || 80) * ngau(0.3, 1);
    G.hat.push({ x, y, vx: Math.cos(g) * v, vy: Math.sin(g) * v - 30, mau, song: (song || 0.5) * ngau(0.6, 1.2), tg: 0, r: ngau(1, 2.5) });
  }
}
function chuNoi(x, y, text, mau, to) { G.chu.push({ x, y, text, mau: mau || '#fff', tg: 0, to: to || 1 }); }
function goiY(text) { if (G.goiYTG <= 0 || G.goiY !== text) { G.goiY = text; G.goiYTG = 3; } }

/* ---------- Kinh nghiệm, xu, vật phẩm ---------- */
function themXP(n) {
  S.xp += Math.round(n * (1 + CS.xpPct));
  let len = false;
  while (S.cap < CB.CAP_TOI_DA && S.xp >= CB.XP_CAP(S.cap)) {
    S.xp -= CB.XP_CAP(S.cap); S.cap++; len = true;
  }
  if (len) {
    const cu = CS.mauMax;
    tinhChiSo();
    S.mau = Math.min(CS.mauMax, S.mau + (CS.mauMax - cu) + Math.round(CS.mauMax * CB.HOI_MAU_LEN_CAP));
    const P = G.nguoi;
    chuNoi(P.x + P.w / 2, P.y - 10, 'LÊN CẤP ' + S.cap + '!', '#ffe66a', 1.4);
    hat(P.x + P.w / 2, P.y + P.h / 2, '#ffe66a', 24, 140, 0.8);
    am('lenCap');
  }
}
function themXu(n) { S.xu += n; }

// Nhận một vật phẩm (từ rương, trùm, cửa hàng). Trả về câu mô tả.
function nhanVatPham(k, z) {
  if (k === 'mau') { S.binhMau++; tinhChiSo(); S.mau = CS.mauMax; return 'Máu tối đa +' + CB.BINH_SINH_LUC + '!'; }
  if (k === 'mana') { S.binhMana++; tinhChiSo(); S.mana = CS.manaMax; return 'Mana tối đa +' + CB.BINH_MA_LUC + '!'; }
  if (k === 'thuoc') { S.thuoc = Math.min(CB.THUOC_TOI_DA, S.thuoc + 1); return 'Bấm 🧪 (phím Q) để uống, hồi 50% máu.'; }
  if (k === 'manh') { S.manh++; return 'Đã có ' + S.manh + '/7 Mảnh Trăng.'; }
  if (k.startsWith('xu')) {
    const n = Math.round(CB.XU_RUONG * CB.VUNG[Math.min(z || 0, 7)].xu);
    S.xu += n; return '+' + n + ' xu';
  }
  if (k.startsWith('p:')) {
    const id = k.slice(2);
    S.phepCo[id] = true;
    if (!S.phep) S.phep = id;
    return PHEP[id].mo + ' Bấm nút Phép (phím C) để dùng, tốn ' + PHEP[id].mana + ' mana.';
  }
  if (KHA_NANG[k]) { S.kn[k] = true; return KHA_NANG[k].mo; }
  if (DO[k]) {
    S.do[k] = true;
    const d = DO[k];
    // tự mặc nếu tốt hơn món đang dùng
    if (d.loai === 'vk' && d.cong > DO[S.mac.vk].cong) S.mac.vk = k;
    else if (d.loai === 'giap' && d.thu > DO[S.mac.giap].thu) S.mac.giap = k;
    else if (d.loai === 'pk' && !S.mac.pk1) S.mac.pk1 = k;
    else if (d.loai === 'pk' && !S.mac.pk2) S.mac.pk2 = k;
    tinhChiSo();
    return d.mo + ' (Đổi trang bị trong Menu ☰)';
  }
  return '';
}

function moRuong() {
  const r = G.ruong;
  if (!r || r.mo) return;
  r.mo = true;
  S.ruong[r.id] = true;
  am('ruong');
  hat(r.x + 10, r.y + 4, '#ffe66a', 30, 120, 0.8);
  const moTa = nhanVatPham(r.vat, G.phong.z);
  luuGame();
  giaoDien('hienNhanDo', r.vat, moTa);
}

/* ---------- Cập nhật chung mỗi khung hình ---------- */
function capNhat(dt) {
  if (G.trangThai !== 'choi') return;
  G.dongHo += dt;
  S.tg += dt;
  G.chamCong = null;
  capNhatNguoi(dt);
  if (G.trangThai !== 'choi') return;
  capNhatQuai(dt);
  capNhatTrum(dt);
  capNhatDan(dt);
  capNhatRoi(dt);
  // rương
  if (G.ruong && !G.ruong.mo && giao(G.nguoi, G.ruong)) moRuong();
  // tượng nghỉ
  const p = G.phong, P = G.nguoi;
  if (p.tuong) {
    const gan = Math.abs(P.x + P.w / 2 - p.tuong.x) < 22 && Math.abs(P.y + P.h - p.tuong.y) < 30;
    if (gan && !G.chamTuong) { G.chamTuong = true; nghiTaiTuong(false); }
    if (!gan) G.chamTuong = false;
    if (gan && NUT.lenMoi) giaoDien('moTuong');
  }
  if (p.meo) {
    const gan = Math.abs(P.x + P.w / 2 - p.meo.x) < 26 && Math.abs(P.y + P.h - p.meo.y) < 30;
    if (gan && NUT.lenMoi) giaoDien('moCuaHang', p.cuaHang);
  }
  if (G.chamCong && G.chamCong.gate) {
    const k = G.chamCong.gate.kieu;
    goiY(k === 'da' && S.kn.bua ? 'Đánh vào khối đá nứt để đập vỡ! (đá dưới chân: giữ ↓ + Đánh)' :
      k === 'gio' && S.kn.luot ? 'Bấm Lướt (Shift) để xuyên qua luồng gió!' :
      k === 'song' && S.kn.suong ? 'Bấm Đặc biệt (V) để hoá sương rồi đi qua song sắt!' : CONG[k].goiY);
  }
  // hạt, chữ nổi
  for (const h of G.hat) { h.tg += dt; h.x += h.vx * dt; h.y += h.vy * dt; if (!h.nhe) h.vy += 200 * dt; }
  G.hat = G.hat.filter(h => h.tg < h.song);
  for (const c of G.chu) { c.tg += dt; c.y -= 30 * dt; }
  G.chu = G.chu.filter(c => c.tg < 1.1);
  if (G.goiYTG > 0) G.goiYTG -= dt;
  if (G.banner) { G.banner.tg += dt; if (G.banner.tg > G.banner.song) G.banner = null; }
  if (G.rung > 0) G.rung = Math.max(0, G.rung - dt);
  kiemTraRaPhong();
  datCamera(false);
}

function nghiTaiTuong(moMenu) {
  S.mau = CS.mauMax; S.mana = CS.manaMax;
  S.tuong = G.phong.id; S.tuongThay[G.phong.id] = true;
  luuGame();
  const P = G.nguoi;
  chuNoi(P.x + P.w / 2, P.y - 8, 'Đã hồi phục & lưu', '#9ff0ff');
  hat(G.phong.tuong.x, G.phong.tuong.y - 20, '#bfe8ff', 20, 90, 0.9);
  am('nghi');
  if (moMenu) giaoDien('moTuong');
}

function dichChuyenToi(id) {
  const p = taoNoiThat(G.tg.phong[id]);
  S.tuong = id;
  const P = G.nguoi;
  vaoPhong(id, p.tuong.x - P.w / 2, p.tuong.y - P.h);
  G.chamTuong = true;
  am('dichChuyen');
}

function chet() {
  G.trangThai = 'chet';
  S.chet++;
  am('chet');
  const P = G.nguoi;
  hat(P.x + P.w / 2, P.y + P.h / 2, '#ffffff', 40, 160, 1);
  luuGame();
  setTimeout(() => giaoDien('hienChet'), 900);
}
function hoiSinh() {
  G.nguoi = taoNguoi();
  hoiSinhTaiTuong(true);
  G.trangThai = 'choi';
}
