'use strict';
/* ==========================================================================
   TẠO THẾ GIỚI: sơ đồ ~120 phòng của lâu đài + bố cục bên trong từng phòng
   --------------------------------------------------------------------------
   • Bản đồ là lưới "ô bản đồ" (mỗi ô = 30×17 ô gạch). Phòng chiếm 1×1, 2×1 hoặc 1×2 ô.
   • 7 vùng nằm trong 7 khu chữ nhật; vùng sau nối với vùng trước qua 1 cổng
     cần năng lực nhận từ trùm vùng trước → luôn chơi được theo đúng thứ tự.
   • Bản đồ tạo bằng hạt giống cố định (CB.HAT_GIONG) nên mọi người chơi cùng 1 lâu đài.
   ========================================================================== */

// Mã ô gạch
const T_RONG = 0, T_DAC = 1, T_MOT = 2, T_GAI = 3, T_NUOC = 4, T_CONG = 6;

// Khu chữ nhật (toạ độ ô bản đồ) của 7 vùng
const KHU = [
  { x0: 11, x1: 18, y0: 5,  y1: 9 },  // 1 Sân Lâu Đài (giữa)
  { x0: 19, x1: 27, y0: 5,  y1: 9 },  // 2 Thư Viện Cổ (phải)
  { x0: 15, x1: 27, y0: 10, y1: 14 }, // 3 Hang Đá Ngầm (dưới phải)
  { x0: 2,  x1: 14, y0: 10, y1: 14 }, // 4 Hồ Ngầm (dưới trái)
  { x0: 2,  x1: 10, y0: 5,  y1: 9 },  // 5 Vườn Treo (trái)
  { x0: 2,  x1: 13, y0: 0,  y1: 4 },  // 6 Tháp Đồng Hồ (trên trái)
  { x0: 14, x1: 26, y0: 0,  y1: 4 },  // 7 Đỉnh Tháp Trăng (trên phải)
];
// Lối từ vùng z sang vùng z+1: hướng và loại cổng
const LOI_RA = [
  { dx: 1, dy: 0, cong: 'tuong' }, { dx: 0, dy: 1, cong: 'da' }, { dx: -1, dy: 0, cong: 'gio' },
  { dx: 0, dy: -1, cong: 'thac' }, { dx: 0, dy: -1, cong: 'song' }, { dx: 1, dy: 0, cong: 'cot' },
];
// Đường tắt từ Sân Lâu Đài sang các vùng sau (cổng cần năng lực ≥ năng lực vào vùng đó)
const DUONG_TAT = [{ z: 2, cong: 'da' }, { z: 3, cong: 'thac' }, { z: 4, cong: 'thac' }, { z: 5, cong: 'song' }];

// Bộ sinh số ngẫu nhiên có hạt giống (mulberry32)
function rngTao(seed) {
  let a = seed >>> 0;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* ---------------- SƠ ĐỒ PHÒNG ---------------- */
function taoTheGioi() {
  for (let s = CB.HAT_GIONG; s < CB.HAT_GIONG + 400; s++) {
    const w = thuTaoTheGioi(s);
    if (w && kiemTraTienTrinh(w).ok) return w;
  }
  throw new Error('Không tạo được bản đồ lâu đài');
}

function thuTaoTheGioi(seed) {
  const rng = rngTao(seed);
  const ngau = n => Math.floor(rng() * n);
  const tron = a => { for (let i = a.length - 1; i > 0; i--) { const j = ngau(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const W = { phong: [], cua: [], luoi: new Map(), hat: seed };
  const k = (x, y) => x + ',' + y;
  const trongKhu = (x, y, z) => { const r = KHU[z]; return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; };
  const trong = (x, y) => !W.luoi.has(k(x, y));
  const moNhanh = p => p.loai === 'thuong' || p.loai === 'luu';

  function taoPhong(z, gx, gy, cw, ch, loai) {
    const p = { id: W.phong.length, z, gx, gy, cw, ch, loai, cua: [], ruong: null, sau: 0,
      seed: ((seed * 31 + W.phong.length * 7919) >>> 0) };
    W.phong.push(p);
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) W.luoi.set(k(gx + x, gy + y), p.id);
    return p;
  }
  function oCua(p) { const a = []; for (let y = 0; y < p.ch; y++) for (let x = 0; x < p.cw; x++) a.push([p.gx + x, p.gy + y]); return a; }
  function noi(pa, pb, ax, ay, bx, by, cong) {
    const d = { id: W.cua.length, a: pa.id, b: pb.id, gate: cong || null };
    W.cua.push(d);
    const h = bx > ax ? 'R' : bx < ax ? 'L' : by > ay ? 'B' : 'T';
    const nguoc = { R: 'L', L: 'R', T: 'B', B: 'T' };
    pa.cua.push({ d, huong: h, cx: ax - pa.gx, cy: ay - pa.gy, toi: pb.id });
    pb.cua.push({ d, huong: nguoc[h], cx: bx - pb.gx, cy: by - pb.gy, toi: pa.id });
    return d;
  }
  const daNoi = (p, q) => p.cua.some(c => c.toi === q.id);
  function datDuoc(z, gx, gy, cw, ch) {
    for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) {
      if (!trongKhu(gx + x, gy + y, z) || !trong(gx + x, gy + y)) return false;
    }
    return true;
  }
  // Các vị trí đặt được phòng cw×ch sát cạnh phòng p
  function viTriKe(p, cw, ch, z) {
    const res = [];
    for (const [cx, cy] of oCua(p)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + dx, ny = cy + dy;
      if (!trongKhu(nx, ny, z) || !trong(nx, ny)) continue;
      for (let ox = 0; ox < cw; ox++) for (let oy = 0; oy < ch; oy++) {
        const gx = nx - ox, gy = ny - oy;
        if (datDuoc(z, gx, gy, cw, ch)) res.push({ gx, gy, ax: cx, ay: cy, bx: nx, by: ny, ngang: dx !== 0 });
      }
    }
    return res;
  }
  function themPhong(z, ds, cw, ch, loai, chonGoc) {
    let goc = ds.filter(p => moNhanh(p) && p.cua.length < 5);
    goc = chonGoc ? chonGoc(goc) : tron(goc);
    for (const g of goc) {
      let c = viTriKe(g, cw, ch, z);
      if (!c.length) continue;
      const ng = c.filter(v => v.ngang);
      if (ng.length && rng() < 0.75) c = ng;
      const v = c[ngau(c.length)];
      const p = taoPhong(z, v.gx, v.gy, cw, ch, loai);
      p.sau = g.sau + 1;
      noi(g, p, v.ax, v.ay, v.bx, v.by, null);
      ds.push(p);
      return p;
    }
    return null;
  }
  function phatTrien(z, ds, so) {
    let thu = 0;
    while (ds.length < so && thu++ < 300) {
      const r = rng();
      const [cw, ch] = r < 0.55 ? [1, 1] : r < 0.82 ? [2, 1] : [1, 2];
      themPhong(z, ds, cw, ch, 'thuong', g => tron(g).slice(0, 3));
    }
  }
  // Phòng nghỉ + phòng trùm 2×1 nằm ngang ngay sau
  function datTrum(z, ds) {
    const goc = ds.filter(moNhanh).sort((a, b) => b.sau - a.sau);
    for (const g of goc) {
      for (const v of tron(viTriKe(g, 1, 1, z))) {
        for (const dx of tron([1, -1])) {
          const bx = dx > 0 ? v.bx + 1 : v.bx - 2;
          if (!datDuoc(z, bx, v.by, 2, 1)) continue;
          const s = taoPhong(z, v.gx, v.gy, 1, 1, 'luu'); s.sau = g.sau + 1;
          noi(g, s, v.ax, v.ay, v.bx, v.by, null); ds.push(s);
          const t = taoPhong(z, bx, v.by, 2, 1, 'trum'); t.trum = z; t.sau = s.sau + 1;
          noi(s, t, v.bx, v.by, dx > 0 ? bx : bx + 1, v.by, null); ds.push(t);
          return true;
        }
      }
    }
    return false;
  }
  // Phòng kho báu bị chặn bởi năng lực
  function datKho(z, ds, vat, thuTu) {
    const kns = z < 6 ? THU_TU_KHA_NANG.slice(z) : ['moc', 'suong', 'luot', 'lan', 'bua', 'nhayDoi'];
    for (const g of tron(ds.filter(moNhanh))) {
      for (const v of tron(viTriKe(g, 1, 1, z))) {
        const ok = kns.filter(kn => v.ngang || kn === 'bua' || kn === 'lan' || kn === 'suong');
        if (!ok.length) continue;
        let kn = ok[ngau(ok.length)];
        if (thuTu === 0 && ok.includes(kns[0])) kn = kns[0];
        else if (thuTu > 0) { const sau = ok.filter(x => x !== kns[0]); if (sau.length) kn = sau[ngau(sau.length)]; }
        const p = taoPhong(z, v.gx, v.gy, 1, 1, 'kho'); p.sau = g.sau + 1; p.ruong = vat;
        const cong = { kieu: CONG_CUA_KN[kn] };
        if (cong.kieu === 'tuong' || cong.kieu === 'cot') cong.xay = p.id;
        noi(g, p, v.ax, v.ay, v.bx, v.by, cong); ds.push(p);
        return true;
      }
    }
    return false;
  }
  // Tìm chỗ nối sang vùng sau, nếu chưa chạm khu vùng sau thì mọc thêm phòng về phía đó
  function timLoiRa(z, ds) {
    const L = LOI_RA[z], R = KHU[z + 1];
    const tx = (R.x0 + R.x1) / 2, ty = (R.y0 + R.y1) / 2;
    for (let lan = 0; lan < 14; lan++) {
      const c = [];
      for (const p of ds) if (moNhanh(p)) for (const [cx, cy] of oCua(p)) {
        const nx = cx + L.dx, ny = cy + L.dy;
        if (trongKhu(nx, ny, z + 1) && trong(nx, ny)) c.push({ p, ax: cx, ay: cy, bx: nx, by: ny, cong: L.cong });
      }
      if (c.length) { c.sort((a, b) => b.p.sau - a.p.sau); return c[ngau(Math.min(3, c.length))]; }
      const kc = p => Math.abs(p.gx - tx) + Math.abs(p.gy - ty);
      if (!themPhong(z, ds, 1, 1, 'thuong', g => g.sort((a, b) => kc(a) - kc(b)))) return null;
    }
    return null;
  }
  function taoVong(z, ds) {
    for (const p of ds) if (moNhanh(p)) for (const [cx, cy] of oCua(p)) for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const id = W.luoi.get(k(cx + dx, cy + dy));
      if (id === undefined) continue;
      const q = W.phong[id];
      if (q === p || q.z !== z || !moNhanh(q) || daNoi(p, q)) continue;
      if (rng() < (dx ? 0.35 : 0.15)) noi(p, q, cx, cy, cx + dx, cy + dy, null);
    }
  }

  // ---- Mọc từng vùng ----
  let vao = null;
  const vungDs = [];
  for (let z = 0; z < 7; z++) {
    const ds = [];
    let dau;
    if (z === 0) { dau = taoPhong(0, 14, 7, 1, 1, 'luu'); dau.batDau = true; }
    else {
      dau = taoPhong(z, vao.bx, vao.by, 1, 1, 'thuong'); dau.vaoVung = true;
      const cong = { kieu: vao.cong };
      if (cong.kieu === 'tuong' || cong.kieu === 'cot') cong.xay = dau.id;
      noi(vao.p, dau, vao.ax, vao.ay, vao.bx, vao.by, cong);
    }
    ds.push(dau);
    const so = CB.SO_PHONG_VUNG[z];
    phatTrien(z, ds, so - 7);
    if (z > 0) themPhong(z, ds, 1, 1, 'luu', g => tron(g.filter(p => p.sau >= 1 && p.sau <= 3)).concat(g.filter(p => p.sau < 1 || p.sau > 3)));
    if (!datTrum(z, ds)) return null;
    if (z % 2 === 0 && z <= 4) {
      const ch = themPhong(z, ds, 1, 1, 'cuaHang', g => tron(g.filter(p => p.sau >= 1 && p.sau <= 5)).concat(g.filter(p => p.sau > 5)));
      if (!ch) return null;
      ch.cuaHang = z / 2;
    }
    const thuong = [];
    let thuTu = 0;
    for (const s of KHO_BAU[z]) {
      if (s[0] === '!') { if (!datKho(z, ds, s.slice(1), thuTu++)) thuong.push(s.slice(1)); }
      else thuong.push(s);
    }
    if (z < 6) { vao = timLoiRa(z, ds); if (!vao) return null; }
    phatTrien(z, ds, so);
    taoVong(z, ds);
    // Rương trong phòng thường
    const choRuong = tron(ds.filter(p => p.loai === 'thuong' && !p.vaoVung && !p.ruong));
    if (choRuong.length < thuong.length) return null;
    thuong.forEach((vat, i) => { choRuong[i].ruong = vat; });
    vungDs.push(ds);
  }
  // ---- Điện Ánh Trăng (trên đỉnh vùng 7) ----
  let xong = false;
  for (const p of tron(vungDs[6].filter(moNhanh))) {
    for (const [cx, cy] of oCua(p)) {
      if (cy !== KHU[6].y0 || !trong(cx, cy - 1)) continue;
      for (const dx of [1, -1]) {
        const bx = dx > 0 ? cx + 1 : cx - 2;
        if (!trong(bx, cy - 1) || !trong(bx + 1, cy - 1)) continue;
        const s = taoPhong(7, cx, cy - 1, 1, 1, 'luu');
        noi(p, s, cx, cy, cx, cy - 1, { kieu: 'an' });
        const t = taoPhong(7, bx, cy - 1, 2, 1, 'trum'); t.trum = 7;
        noi(s, t, cx, cy - 1, dx > 0 ? bx : bx + 1, cy - 1, null);
        xong = true; break;
      }
      if (xong) break;
    }
    if (xong) break;
  }
  if (!xong) return null;
  // ---- Đường tắt từ Sân Lâu Đài ----
  for (const tat of DUONG_TAT) {
    const c = [];
    for (const p of vungDs[0]) if (moNhanh(p)) for (const [cx, cy] of oCua(p)) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const id = W.luoi.get(k(cx + dx, cy + dy));
      if (id === undefined) continue;
      const q = W.phong[id];
      if (q.z === tat.z && moNhanh(q) && !q.vaoVung && !daNoi(p, q)) c.push([p, q, cx, cy, cx + dx, cy + dy]);
    }
    if (c.length) { const v = c[ngau(c.length)]; noi(v[0], v[1], v[2], v[3], v[4], v[5], { kieu: tat.cong }); }
  }
  return W;
}

// Kiểm tra: đi theo đúng thứ tự trùm → năng lực thì tới được mọi phòng
function kiemTraTienTrinh(W) {
  const kn = {};
  let manh = 0, den = new Set([0]);
  const quaDuoc = g => {
    if (!g) return true;
    if (g.kieu === 'an') return manh >= 7;
    return !!kn[CONG[g.kieu].kn];
  };
  for (let vong = 0; vong < 20; vong++) {
    const hang = [0]; den = new Set([0]);
    while (hang.length) {
      const p = W.phong[hang.pop()];
      for (const c of p.cua) if (!den.has(c.toi) && quaDuoc(c.d.gate)) { den.add(c.toi); hang.push(c.toi); }
    }
    let moi = false; const manhCu = manh; manh = 0;
    for (const id of den) {
      const p = W.phong[id];
      if (p.loai === 'trum' && p.trum < 7) {
        manh++;
        const t = TRUM[p.trum];
        if (t.kn && !kn[t.kn]) { kn[t.kn] = true; moi = true; }
      }
    }
    if (!moi && manh === manhCu) break;
  }
  return { ok: den.size === W.phong.length, den: den.size, tong: W.phong.length };
}

/* ---------------- BÊN TRONG MỘT PHÒNG ---------------- */
// Tạo khi người chơi bước vào lần đầu (luôn giống nhau nhờ hạt giống của phòng)
function taoNoiThat(p) {
  if (p.t) return p;
  const W = p.cw * CB.O_NGANG, H = p.ch * CB.O_DOC;
  for (let lan = 0; lan < 40; lan++) {
    const kq = thuNoiThat(p, W, H, rngTao(p.seed + lan * 7919), lan >= 25);
    if (kq) { Object.assign(p, kq); p.lanTao = lan; return p; }
  }
  Object.assign(p, thuNoiThat(p, W, H, rngTao(p.seed), true, true));
  return p;
}

function thuNoiThat(p, W, H, rng, toiGian, boQuaKiemTra) {
  const ngau = n => Math.floor(rng() * n);
  const t = new Uint8Array(W * H).fill(T_DAC);
  const cam = new Uint8Array(W * H);  // 1 = vùng cấm trang trí (quanh cửa)
  const camHH = new Uint8Array(W);    // cột cấm bậc thang (quanh tường chặn cần năng lực)
  const lay = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? T_DAC : t[y * W + x];
  const dat = (x, y, v) => { if (x >= 0 && y >= 0 && x < W && y < H) t[y * W + x] = v; };
  const camHcn = (x0, y0, x1, y1) => {
    for (let y = Math.max(0, y0); y <= Math.min(H - 1, y1); y++)
      for (let x = Math.max(0, x0); x <= Math.min(W - 1, x1); x++) cam[y * W + x] = 1;
  };
  const S = H - 2; // hàng mặt sàn
  for (let y = 1; y <= H - 3; y++) for (let x = 1; x <= W - 2; x++) t[y * W + x] = T_RONG;

  const congO = new Map();
  const neo = [];    // các chỗ đứng cần tới được (trước cửa)
  const vong = [];   // vòng móc
  let boQuaNeo = null;

  for (const c of p.cua) {
    const G = c.d.gate, kieu = G && G.kieu;
    const hinhHoc = kieu === 'tuong' || kieu === 'cot';
    if (c.huong === 'L' || c.huong === 'R') {
      const r0 = c.cy * 17 + 12, s = c.cy * 17 + 15;
      const xe = c.huong === 'L' ? 0 : W - 1, hx = c.huong === 'L' ? 1 : -1;
      for (let y = r0; y <= r0 + 2; y++) dat(xe, y, T_RONG);
      if (c.cy < p.ch - 1) for (let i = 1; i <= 6; i++) dat(xe + hx * i, s, T_MOT);
      const a = { x0: c.huong === 'L' ? 1 : W - 7, x1: c.huong === 'L' ? 6 : W - 2, r: s, cua: c };
      neo.push(a);
      camHcn(Math.min(xe, xe + hx * 7), r0 - 4, Math.max(xe, xe + hx * 7), s);
      if (kieu && !hinhHoc) {
        for (let i = 0; i < 3; i++) for (let y = r0; y <= r0 + 2; y++) {
          const x = xe + hx * i; dat(x, y, T_CONG); congO.set(y * W + x, c.d);
        }
      }
      if (hinhHoc && G.xay === p.id) {
        const dinh = kieu === 'tuong' ? S - 6 : 4;
        for (let i = 2; i <= 4; i++) for (let y = dinh; y <= S - 1; y++) dat(xe + hx * i, y, T_DAC);
        camHcn(Math.min(xe, xe + hx * 9), 0, Math.max(xe, xe + hx * 9), H - 1);
        for (let i = 0; i <= 9; i++) camHH[xe + hx * i] = 1;
        if (kieu === 'cot') vong.push({ x: (xe + hx * 3 + 0.5) * 16, y: 2 * 16 + 8 });
        boQuaNeo = a; a.chan = true;
      }
    } else if (c.huong === 'T') {
      const c0 = c.cx * 30 + 13;
      for (let x = c0; x <= c0 + 3; x++) dat(x, 0, T_RONG);
      for (let x = c0 - 1; x <= c0 + 4; x++) dat(x, 4, T_MOT);
      neo.push({ x0: c0 - 1, x1: c0 + 4, r: 4, cua: c });
      camHcn(c0 - 3, 0, c0 + 6, 6);
      if (kieu) for (let x = c0; x <= c0 + 3; x++) for (let y = 0; y <= 1; y++) { dat(x, y, T_CONG); congO.set(y * W + x, c.d); }
    } else {
      const c0 = c.cx * 30 + 13;
      for (let x = c0; x <= c0 + 3; x++) for (let y = H - 2; y <= H - 1; y++) dat(x, y, T_RONG);
      neo.push({ x0: c0 - 2, x1: c0 + 5, r: S, cua: c });
      camHcn(c0 - 3, S - 5, c0 + 6, H - 1);
      if (kieu) for (let x = c0; x <= c0 + 3; x++) for (let y = H - 2; y <= H - 1; y++) { dat(x, y, T_CONG); congO.set(y * W + x, c.d); }
    }
  }

  // Bậc thang (sàn một chiều) dẫn từ đất lên các cửa trên cao
  function datSan(px, r, w) {
    for (let x = px; x < px + w; x++) if (x >= 1 && x <= W - 2 && (lay(x, r) === T_RONG || lay(x, r) === T_NUOC)) dat(x, r, T_MOT);
  }
  for (const a of neo) {
    if (a.r > S - 4) continue;
    let goc, h;
    if (a.x0 <= 1) { goc = a.x1 + 1; h = 1; }
    else if (a.x1 >= W - 2) { goc = a.x0 - 1; h = -1; }
    else { goc = Math.round((a.x0 + a.x1) / 2); h = rng() < 0.5 ? 1 : -1; }
    const hang = [];
    for (let r = a.r + 3; r <= S - 3; r += 3) hang.push(r);
    const cuoi = hang.length ? hang[hang.length - 1] : a.r;
    if (S - cuoi > 3) hang.push(S - 3);
    for (let i = 0; i < hang.length; i++) {
      const r = hang[i];
      let cx = goc + (i % 2 === 0 ? 0 : h * 4);
      cx = Math.max(3, Math.min(W - 4, cx));
      // tránh cột cấm quanh tường chặn
      let lap = 0;
      while (lap++ < 12 && [-2, -1, 0, 1, 2].some(d => camHH[cx + d])) cx += (cx < W / 2 ? 1 : -1);
      datSan(cx - 2, r, 5);
    }
  }

  // Đồ trang trí, chướng ngại theo loại phòng
  const VB = CB.VUNG[Math.min(p.z, 7)];
  const o = (x, y) => y * W + x;
  const trongCam = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (x < 1 || x > W - 2 || y < 1 || y > H - 1 || cam[o(x, y)]) return true;
    return false;
  };
  const trongHet = (x0, y0, x1, y1) => {
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (lay(x, y) !== T_RONG) return false;
    return true;
  };
  const oBC = p.cw * p.ch;
  if (p.loai === 'trum') {
    for (const f of [0.22, 0.5, 0.78]) datSan(Math.round(W * f) - 3, S - 3, 6);
    if (p.z >= 1) for (const f of [0.36, 0.64]) datSan(Math.round(W * f) - 2, S - 6, 4);
  } else if (!toiGian && p.loai === 'thuong') {
    // sàn gỗ lơ lửng
    const n = oBC * (2 + ngau(3));
    for (let i = 0; i < n; i++) {
      const w = 3 + ngau(5), x = 2 + ngau(W - 4 - w), r = 3 + ngau(Math.max(1, S - 6));
      if (trongCam(x, r - 1, x + w - 1, r + 1) || !trongHet(x - 1, r - 2, x + w, r + 1)) continue;
      datSan(x, r, w);
    }
    // khối đá trên sàn (cao 1–2 ô)
    const n2 = oBC * ngau(3);
    for (let i = 0; i < n2; i++) {
      const w = 2 + ngau(3), h = 1 + ngau(2), x = 3 + ngau(W - 6 - w);
      if (trongCam(x - 1, S - h - 2, x + w, S) || !trongHet(x - 1, S - h - 2, x + w, S - 1)) continue;
      for (let y = S - h; y <= S - 1; y++) for (let xx = x; xx < x + w; xx++) dat(xx, y, T_DAC);
    }
    // khối đá lơ lửng (từ vùng 3)
    if (p.z >= 2) {
      const n3 = oBC * ngau(3);
      for (let i = 0; i < n3; i++) {
        const w = 2 + ngau(3), h = 1 + ngau(2), x = 3 + ngau(W - 6 - w), y = 4 + ngau(Math.max(1, S - 10));
        if (trongCam(x - 1, y - 2, x + w, y + h + 2) || !trongHet(x - 1, y - 3, x + w, y + h + 2)) continue;
        for (let yy = y; yy < y + h; yy++) for (let xx = x; xx < x + w; xx++) dat(xx, yy, T_DAC);
      }
    }
    // bẫy gai
    if (rng() < VB.gai * 1.6) {
      const n4 = oBC * (1 + ngau(2 + (p.z >= 2 ? 1 : 0)));
      for (let i = 0; i < n4; i++) {
        const w = 1 + ngau(p.z >= 2 ? 3 : 2), x = 3 + ngau(W - 6 - w);
        if (trongCam(x - 2, S - 1, x + w + 1, S)) continue;
        let ok = true;
        for (let xx = x - 2; xx <= x + w + 1; xx++) if (lay(xx, S - 1) !== T_RONG || lay(xx, S) !== T_DAC || lay(xx, S - 2) !== T_RONG) ok = false;
        if (!ok) continue;
        for (let xx = x; xx < x + w; xx++) dat(xx, S - 1, T_GAI);
      }
    }
  }
  // nước ngập (Hồ Ngầm)
  if (p.z === 3 && p.loai === 'thuong' && rng() < 0.6) {
    for (let y = S - 2; y <= S - 1; y++) for (let x = 1; x <= W - 2; x++) if (lay(x, y) === T_RONG) dat(x, y, T_NUOC);
  }
  if (p.loai === 'kho' || p.loai === 'luu' || p.loai === 'cuaHang') {
    if (!toiGian) {
      const x = 4 + ngau(4);
      if (!trongCam(x, S - 4, x + 4, S - 2)) datSan(x, S - 3, 4);
      const x2 = W - 9 - ngau(4);
      if (!trongCam(x2, S - 4, x2 + 4, S - 2)) datSan(x2, S - 3, 4);
    }
  }

  // ---- Kiểm tra đi lại được (mô phỏng nhảy cao ~3 ô, xa ~4 ô) ----
  const ran = (x, y) => { const v = lay(x, y); return v === T_DAC || v === T_MOT || v === T_CONG; };
  const thoang = (x, y) => { const v = lay(x, y); return v === T_RONG || v === T_NUOC || v === T_CONG; };
  const dung = (x, r) => x >= 0 && x < W && r >= 1 && r < H && ran(x, r) && thoang(x, r - 1) && thoang(x, r - 2);
  function lan(batDau) {
    const den = new Uint8Array(W * H), hang = [];
    for (const [x, r] of batDau) if (dung(x, r) && !den[o(x, r)]) { den[o(x, r)] = 1; hang.push([x, r]); }
    while (hang.length) {
      const [x, r] = hang.pop();
      for (let dx = -5; dx <= 5; dx++) {
        const nx = x + dx;
        if (nx < 0 || nx >= W) continue;
        for (let r2 = Math.max(1, r - 3); r2 < H; r2++) {
          if (den[o(nx, r2)] || !dung(nx, r2)) continue;
          const len = r - r2, adx = Math.abs(dx);
          let ok = true;
          if (len > 0) {
            if (adx > (len === 3 ? 3 : 4)) continue;
            for (let y = r2 - 2; y <= r - 1; y++) if (lay(x, y) === T_DAC || lay(x, y) === T_GAI) ok = false;
            const sx = Math.sign(dx);
            for (let xx = x; xx !== nx && ok; xx += sx) if (lay(xx, r2 - 1) === T_DAC || lay(xx, r2 - 2) === T_DAC) ok = false;
          } else {
            const roi = -len;
            if (adx > Math.min(5 + (roi >> 1), 6)) continue;
            const sx = Math.sign(dx);
            for (let xx = x; xx !== nx && ok; xx += sx) if (lay(xx, r - 1) === T_DAC || lay(xx, r - 2) === T_DAC) ok = false;
            for (let y = r - 2; y <= r2 - 1 && ok; y++) if (lay(nx, y) === T_DAC || lay(nx, y) === T_GAI) ok = false;
          }
          if (!ok) continue;
          den[o(nx, r2)] = 1; hang.push([nx, r2]);
        }
      }
    }
    return den;
  }
  const diemNeo = a => { const d = []; for (let x = a.x0; x <= a.x1; x++) d.push([x, a.r]); return d; };
  const toi = (den, a) => diemNeo(a).some(([x, r]) => dung(x, r) && den[o(x, r)]);
  const neoKT = neo.filter(a => a !== boQuaNeo);

  // Vị trí tượng / mèo buôn / rương
  // cột giữa phòng để đặt tượng/mèo/rương, tránh lỗ sàn và vùng quanh cửa
  let cx = Math.floor(W / 2);
  timCot: for (const xetCam of [true, false]) {
    for (let d = 0; d < W - 6; d++) {
      const c1 = Math.floor(W / 2) + (d % 2 ? -1 : 1) * Math.ceil(d / 2);
      if (c1 < 3 || c1 > W - 4) continue;
      if ([-2, -1, 0, 1, 2].every(k => lay(c1 + k, S) === T_DAC && lay(c1 + k, S - 1) === T_RONG && (!xetCam || !cam[o(c1 + k, S - 1)]))) { cx = c1; break timCot; }
    }
  }
  let tuong = null, meo = null, ruongVT = null;
  if (p.loai === 'luu') tuong = { x: cx * 16, y: S * 16 };
  if (p.loai === 'cuaHang') meo = { x: cx * 16, y: S * 16 };
  let dsDung = [];
  const goc = neoKT.length ? lan(diemNeo(neoKT[0])) : lan([[cx, S]]);
  for (let r = 1; r < H; r++) for (let x = 1; x < W - 1; x++) if (goc[o(x, r)]) dsDung.push([x, r]);
  if (p.ruong) {
    if (p.loai === 'kho') ruongVT = { x: cx * 16, y: S * 16 };
    else {
      const cao = dsDung.filter(([x, r]) => !cam[o(x, r - 1)] && lay(x, r - 1) === T_RONG).sort((a, b) => a[1] - b[1]);
      const chon = cao[Math.floor(rng() * Math.max(1, Math.floor(cao.length * 0.3)))] || [cx, S];
      ruongVT = { x: chon[0] * 16, y: chon[1] * 16 };
    }
  }
  if (!boQuaKiemTra) {
    for (const a of neoKT) {
      const den = lan(diemNeo(a));
      for (const b of neoKT) if (b !== a && !toi(den, b)) return null;
      if (ruongVT && !den[o(Math.floor(ruongVT.x / 16), ruongVT.y / 16)]) return null;
      if (tuong && !den[o(cx, S)]) return null;
      if (meo && !den[o(cx, S)]) return null;
    }
  }
  // Chỗ sinh quái: chỗ đứng được, cách xa các cửa
  const xaCua = (x, r) => !cam[o(x, r - 1)] && neo.every(a => Math.abs(x - (a.x0 + a.x1) / 2) + Math.abs(r - a.r) > 9);
  const diemQuai = dsDung.filter(([x, r]) => xaCua(x, r) && lay(x, r - 1) !== T_GAI && lay(x - 1, r) !== T_RONG && lay(x + 1, r) !== T_RONG)
    .map(([x, r]) => ({ x: x * 16 + 8, y: r * 16 }));
  const diemBay = [];
  for (let i = 0; i < 40; i++) {
    const x = 3 + Math.floor(rng() * (W - 6)), y = 3 + Math.floor(rng() * (H - 7));
    if (lay(x, y) === T_RONG && lay(x, y + 1) === T_RONG && !cam[o(x, y)] && xaCua(x, y)) diemBay.push({ x: x * 16 + 8, y: y * 16 + 8 });
  }
  const diemTran = [];
  for (let x = 3; x < W - 3; x++) if (lay(x, 1) === T_RONG && lay(x, 0) === T_DAC && !cam[o(x, 1)] && xaCua(x, 6)) diemTran.push({ x: x * 16 + 8, y: 16 });
  const diemNuoc = [];
  for (let x = 3; x < W - 3; x++) if (lay(x, S - 1) === T_NUOC && xaCua(x, S)) diemNuoc.push({ x: x * 16 + 8, y: (S - 1) * 16 + 4 });

  return { W, H, t, congO, vong, tuong, meo, ruongVT, diemQuai, diemBay, diemTran, diemNuoc, S };
}
