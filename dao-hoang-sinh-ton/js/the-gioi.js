// =====================================================================
//  THẾ GIỚI: sinh 4 hòn đảo bằng hạt giống cố định
//  (ai chơi cũng ra cùng một bản đồ) và tra cứu ô đất.
// =====================================================================

// Các loại ô đất
const T = { SAU: 0, NONG: 1, CAT: 2, CO: 3, RUNG: 4, BUN: 5, DA: 6, TRO: 7, NHAM: 8, HO: 9, TRANG: 10 };
const O_INFO = [
  { ten: 'Biển sâu', di: false, nuoc: true },
  { ten: 'Nước nông', di: true, cham: 0.55, nuoc: true },
  { ten: 'Cát', di: true },
  { ten: 'Cỏ', di: true },
  { ten: 'Rừng', di: true },
  { ten: 'Bùn', di: true, cham: 0.7 },
  { ten: 'Đá', di: true },
  { ten: 'Tro', di: true },
  { ten: 'Dung nham', di: false, nong: true },
  { ten: 'Hồ nước ngọt', di: false, nuoc: true, ngot: true },
  { ten: 'Bãi trống', di: true },
];

// ---------- Số ngẫu nhiên có hạt giống ----------
function rngTao(hat) {
  let a = hat >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// Băm 2 số nguyên ra số 0..1 (dùng cho trang trí, không cần lưu)
function bam(x, y, s) {
  let h = (x * 374761393 + y * 668265263 + (s || 0) * 982451653) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
// Nhiễu giá trị mượt (value noise) dạng lưới 64×64 lặp lại
function nhieuTao(rng) {
  const G = 64, v = new Float32Array(G * G);
  for (let i = 0; i < v.length; i++) v[i] = rng();
  const tron = t => t * t * (3 - 2 * t);
  return function (x, y) {
    const xi = Math.floor(x), yi = Math.floor(y), fx = tron(x - xi), fy = tron(y - yi);
    const a = v[((yi & 63) * G) + (xi & 63)], b = v[((yi & 63) * G) + ((xi + 1) & 63)];
    const c = v[(((yi + 1) & 63) * G) + (xi & 63)], d = v[(((yi + 1) & 63) * G) + ((xi + 1) & 63)];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
}
function fbm(n, x, y) { return n(x, y) * 0.55 + n(x * 2.1 + 17, y * 2.1 + 9) * 0.3 + n(x * 4.3 + 5, y * 4.3 + 31) * 0.15; }

// Bảng mật độ tài nguyên: DAY_NUT[đảo][loại ô] = [[loại nút, xác suất], …]
const DAY_NUT = [
  { // Đảo Bãi Cát
    [T.CAT]: [['cayDua', 0.05], ['voSoBai', 0.03], ['daNho', 0.025], ['canhKho', 0.035], ['duaRoi', 0.012]],
    [T.CO]: [['buiCo', 0.08], ['buiQua', 0.035], ['canhKho', 0.04], ['daNho', 0.03], ['cayGo', 0.05], ['tangDa', 0.012]],
    [T.RUNG]: [['cayGo', 0.15], ['buiQua', 0.03], ['canhKho', 0.04], ['buiCo', 0.03], ['tangDa', 0.015]],
    [T.DA]: [['tangDa', 0.13], ['daNho', 0.06]],
  },
  { // Đảo Rừng Rậm
    [T.CAT]: [['cayDua', 0.05], ['voSoBai', 0.02], ['daNho', 0.02], ['canhKho', 0.02]],
    [T.CO]: [['buiCo', 0.07], ['cayChuoi', 0.03], ['khomTre', 0.045], ['daNho', 0.025], ['buiQua', 0.02], ['dayLeoCay', 0.02]],
    [T.RUNG]: [['cayRung', 0.1], ['khomTre', 0.05], ['dayLeoCay', 0.05], ['namRung', 0.03], ['cayChuoi', 0.025], ['cayGo', 0.03], ['canhKho', 0.02], ['buiCo', 0.02], ['tangDa', 0.01], ['daNho', 0.015]],
    [T.DA]: [['tangDa', 0.14], ['daNho', 0.05]],
  },
  { // Đảo Đầm Lầy
    [T.CAT]: [['cayDuoc', 0.035], ['voSoBai', 0.02], ['daNho', 0.025], ['buiSay', 0.03]],
    [T.CO]: [['buiCo', 0.06], ['buiSay', 0.05], ['cayKho', 0.03], ['cayChuoi', 0.025], ['namRung', 0.02], ['quangSatMo', 0.01], ['dayLeoCay', 0.015]],
    [T.BUN]: [['buiSay', 0.08], ['moThan', 0.035], ['namSangMo', 0.035], ['cayDuoc', 0.05], ['cayKho', 0.03], ['quangSatMo', 0.008]],
    [T.NONG]: [['buiSay', 0.03]],
    [T.DA]: [['quangSatMo', 0.1], ['tangDa', 0.06], ['daNho', 0.03]],
  },
  { // Đảo Núi Lửa
    [T.CAT]: [['cayTro', 0.02], ['daNho', 0.03], ['voSoBai', 0.01]],
    [T.TRO]: [['cayTro', 0.04], ['daBazan', 0.04], ['moLuuHuynh', 0.03], ['quangSatMo', 0.018], ['daNho', 0.03], ['buiCo', 0.012], ['namRung', 0.01]],
    [T.DA]: [['daBazan', 0.06], ['moVoChai', 0.05], ['moVang', 0.04], ['moLuuHuynh', 0.025], ['quangSatMo', 0.03]],
  },
];

// Đất nền mặc định của từng đảo (dùng khi khắc đường đi)
const NEN_DAO = [T.CO, T.RUNG, T.CO, T.TRO];

// ---------- Sinh một hòn đảo ----------
function taoDao(i) {
  const N = CB.CANH_DAO, d = DAO[i], rng = rngTao(d.hat);
  const n1 = nhieuTao(rng), n2 = nhieuTao(rng), n3 = nhieuTao(rng);
  const o = new Uint8Array(N * N), cao = new Float32Array(N * N);
  const K = (x, y) => y * N + x;

  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const nx = (x - N / 2) / (N / 2), ny = (y - N / 2) / (N / 2);
    const dist = Math.sqrt(nx * nx + ny * ny * 1.05);
    let h = 1.05 - dist * 1.22 + (fbm(n1, x / 15, y / 15) - 0.5) * 0.75;
    if (x < 3 || y < 3 || x >= N - 3 || y >= N - 3) h = -1;
    cao[K(x, y)] = h;
    let t;
    if (h < 0.1) t = T.SAU;
    else if (h < 0.18) t = T.NONG;
    else if (h < (i === 0 ? 0.34 : 0.26)) t = T.CAT;
    else {
      const m = fbm(n2, x / 11, y / 11), r = fbm(n3, x / 9, y / 9);
      if (i === 0) t = m < 0.45 ? T.CO : m < 0.68 ? T.RUNG : (h > 0.55 ? T.DA : T.CO);
      else if (i === 1) t = m < 0.32 ? T.CO : (m > 0.64 && h > 0.42 ? T.DA : T.RUNG);
      else if (i === 2) {
        t = m < 0.36 ? T.CO : m < 0.64 ? T.BUN : (h > 0.42 ? T.NONG : T.BUN);
        if (r > 0.64 && t !== T.NONG) t = T.DA;
      } else {
        t = h > 0.64 ? T.DA : T.TRO;
        if (h > 0.45 && Math.abs(r - 0.5) < 0.022) t = T.NHAM;   // sông dung nham
        if (h > 0.95) t = T.NHAM;                                 // hồ dung nham trên đỉnh
      }
    }
    o[K(x, y)] = t;
  }

  const dat = t => O_INFO[t].di && t !== T.NONG;

  // Điểm cập bến: bãi cát phía nam
  let diemDo = null;
  for (let dx = 0; dx < 20 && !diemDo; dx++) for (const sx of [N / 2 + dx, N / 2 - dx]) {
    if (diemDo) break;
    for (let y = N - 4; y > N / 2; y--) {
      if (o[K(sx, y)] === T.CAT && dat(o[K(sx, y - 1)]) && dat(o[K(sx, y - 2)])) { diemDo = { tx: sx, ty: y - 1 }; break; }
    }
  }
  if (!diemDo) diemDo = { tx: N / 2, ty: N / 2 };

  // Sân trùm
  let san = null;
  if (d.trum) {
    if (i === 3) san = { tx: N / 2, ty: Math.floor(N / 2) - 2 };
    else {
      for (let y = 4; y < N / 2; y++) if (cao[K(N / 2, y)] > 0.5) { san = { tx: N / 2, ty: y + 6 }; break; }
      if (!san) san = { tx: N / 2, ty: 22 };
    }
    const R = CB.BAN_KINH_SAN_TRUM;
    for (let y = -R - 2; y <= R + 2; y++) for (let x = -R - 2; x <= R + 2; x++) {
      const dd = Math.sqrt(x * x + y * y), k = K(san.tx + x, san.ty + y);
      if (dd <= R + 0.3) o[k] = T.TRANG;
      else if (dd <= R + 2 && !O_INFO[o[k]].di) o[k] = NEN_DAO[i];
    }
  }

  // Hồ nước ngọt: một hồ gần chỗ cập bến, vài hồ rải rác
  const ho = [];
  const daoHo = (cx, cy, r) => {
    for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) {
      const tx = cx + x, ty = cy + y;
      if (tx < 4 || ty < 4 || tx >= N - 4 || ty >= N - 4) continue;
      if (x * x + y * y <= r * r && dat(o[K(tx, ty)])) o[K(tx, ty)] = T.HO;
    }
    ho.push({ tx: cx, ty: cy });
  };
  const xaSan = (x, y) => !san || Math.hypot(x - san.tx, y - san.ty) > CB.BAN_KINH_SAN_TRUM + 4;
  for (let thu = 0; thu < 300; thu++) {
    const g = rng() * Math.PI * 2, r = 8 + rng() * 5;
    const tx = Math.round(diemDo.tx + Math.cos(g) * r), ty = Math.round(diemDo.ty - Math.abs(Math.sin(g)) * r);
    if (tx > 4 && ty > 4 && tx < N - 4 && ty < N - 4 && dat(o[K(tx, ty)]) && cao[K(tx, ty)] > 0.36) { daoHo(tx, ty, 2.3); break; }
  }
  let them = 0;
  for (let thu = 0; thu < 600 && them < 4; thu++) {
    const tx = 6 + Math.floor(rng() * (N - 12)), ty = 6 + Math.floor(rng() * (N - 12)), h = cao[K(tx, ty)];
    if (h > 0.38 && h < 0.85 && dat(o[K(tx, ty)]) && xaSan(tx, ty) && ho.every(p => Math.hypot(p.tx - tx, p.ty - ty) > 14)) {
      daoHo(tx, ty, 2.2 + rng() * 1.1); them++;
    }
  }

  // Bảo đảm đi bộ được từ bến tới sân trùm và các hồ
  const khacDuong = (a, b) => {
    let x = a.tx, y = a.ty;
    for (let buoc = 0; buoc < 400 && (x !== b.tx || y !== b.ty); buoc++) {
      if (Math.abs(b.tx - x) > Math.abs(b.ty - y)) x += Math.sign(b.tx - x); else y += Math.sign(b.ty - y);
      for (const [ox, oy] of [[0, 0], [1, 0], [0, 1]]) {
        const k = K(x + ox, y + oy), t = o[k];
        if (!O_INFO[t].di || t === T.HO) {
          if (t === T.HO && Math.abs(x - b.tx) + Math.abs(y - b.ty) <= 3) continue;
          o[k] = (t === T.SAU || t === T.NONG) ? T.CAT : NEN_DAO[i];
        }
      }
    }
  };
  const loang = () => {
    const thay = new Uint8Array(N * N), hang = [K(diemDo.tx, diemDo.ty)];
    thay[hang[0]] = 1;
    while (hang.length) {
      const k = hang.pop(), x = k % N, y = (k / N) | 0;
      for (const [ox, oy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const k2 = K(x + ox, y + oy);
        if (!thay[k2] && O_INFO[o[k2]].di) { thay[k2] = 1; hang.push(k2); }
      }
    }
    return thay;
  };
  let toi = loang();
  if (san && !toi[K(san.tx, san.ty)]) { khacDuong(diemDo, san); toi = loang(); }
  for (const h of ho) {
    let ke = false;
    for (let y = -4; y <= 4 && !ke; y++) for (let x = -4; x <= 4; x++) if (toi[K(h.tx + x, h.ty + y)]) { ke = true; break; }
    if (!ke) { khacDuong(diemDo, h); toi = loang(); }
  }

  // Đường mòn từ bến tới sân trùm (tìm đường ngắn nhất, không đặt cây đá lên đó)
  const mon = new Uint8Array(N * N);
  if (san) {
    const truoc = new Int32Array(N * N).fill(-1), batDau = K(diemDo.tx, diemDo.ty), dich = K(san.tx, san.ty);
    const hang = [batDau]; truoc[batDau] = batDau;
    for (let h = 0; h < hang.length && truoc[dich] < 0; h++) {
      const k = hang[h], x = k % N, y = (k / N) | 0;
      for (const [ox, oy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
        const k2 = K(x + ox, y + oy);
        if (truoc[k2] < 0 && O_INFO[o[k2]].di && o[k2] !== T.NONG) { truoc[k2] = k; hang.push(k2); }
      }
    }
    for (let k = dich; truoc[k] >= 0 && k !== batDau; k = truoc[k]) { mon[k] = 1; if (o[k] !== T.CAT) o[k] = T.TRANG; }
  }

  // Rải tài nguyên
  const nut = [], nutO = new Int32Array(N * N).fill(-1);
  const bang = DAY_NUT[i];
  for (let y = 3; y < N - 3; y++) for (let x = 3; x < N - 3; x++) {
    const k = K(x, y), t = o[k], ds = bang[t];
    if (!ds || !toi[k] || mon[k]) continue;
    if (Math.abs(x - diemDo.tx) <= 2 && Math.abs(y - diemDo.ty) <= 2) continue;
    if (san && Math.hypot(x - san.tx, y - san.ty) <= CB.BAN_KINH_SAN_TRUM + 1) continue;
    let r = rng() / CB.MAT_DO_TAI_NGUYEN;
    for (const [loai, p] of ds) {
      if (r < p) {
        const id = nut.length;
        nut.push({ id, t: loai, tx: x, ty: y, x: (x + 0.5) * CB.O + (rng() - 0.5) * 8, y: (y + 0.5) * CB.O + (rng() - 0.5) * 6 });
        nutO[k] = id;
        break;
      }
      r -= p;
    }
  }

  return { i, N, o, cao, nut, nutO, diemDo, san, ho, toi };
}

// Tra loại ô (ngoài bản đồ = biển sâu)
function oTai(w, tx, ty) {
  if (tx < 0 || ty < 0 || tx >= w.N || ty >= w.N) return T.SAU;
  return w.o[ty * w.N + tx];
}
