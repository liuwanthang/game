/* =====================================================================
   TRẬN HÌNH & BẢN ĐỒ CHIẾN TRƯỜNG
   Mỗi trận có một "trận hình" cố định (giữ thế trận: đồn chắn đường, bản doanh
   nằm sau cùng), nhưng mỗi lần chơi bản đồ được lật ngẫu nhiên và xê dịch,
   nên vị trí xuất phát, đồn và bản doanh luôn khác nhau.
   Toạ độ trong khuôn mẫu là tỉ lệ 0..1 theo chiều rộng/cao bản đồ.
   lines: dải địa hình chắn đường (river = sông, cliff = vách núi, wall = tường thành,
          palisade = hàng rào gỗ) · gaps: chỗ hở (cầu, cổng) trên dải đó
   Cũng chứa bộ tìm đường lưới (BFS) dùng cho AUTO.
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.FORMS = {
  nhatTu:     { name: 'Nhất Tự Trận', desc: 'Các đồn dàn hai hàng chắn ngang đường tiến.' },
  hacDuc:     { name: 'Hạc Dực Trận', desc: 'Đồn xếp hình cánh hạc dang rộng, ôm lấy bản doanh.' },
  truongXa:   { name: 'Trường Xà Trận', desc: 'Hẻm núi dài uốn khúc như rắn, đồn nối đuôi nhau.' },
  phongThi:   { name: 'Phong Thỉ Trận', desc: 'Mũi tên nhọn chĩa ra, bản doanh nấp sau tường ải có hai cổng.' },
  thanhTri:   { name: 'Thành Trì', desc: 'Bản doanh giữa thành vuông bốn cổng, đồn canh bốn góc.' },
  thuyYem:    { name: 'Thuỷ Thành', desc: 'Nước lũ bao quanh bản doanh, chỉ vào được qua cầu.' },
  nguQuan:    { name: 'Ngũ Quan', desc: 'Bốn lớp tường ải nối tiếp, mỗi cổng có đồn trấn giữ.' },
  phucKich:   { name: 'Phục Kích', desc: 'Bạn bị vây giữa rừng, đồn địch bủa vây bốn phía.' },
  cauDon:     { name: 'Cầu Độc Mộc', desc: 'Sông lớn chắn ngang, chỉ có hai cây cầu.' },
  giangPhong: { name: 'Trường Giang', desc: 'Vượt sông lớn từ bờ nam lên bờ bắc qua ba bến.' },
  thanhHao:   { name: 'Thành Hào', desc: 'Thành vuông có hào nước bao quanh.' },
  sonDinh:    { name: 'Sơn Đỉnh', desc: 'Đường núi ngoằn ngoèo, bản doanh trên đỉnh.' },
  lienDoanh:  { name: 'Liên Doanh', desc: 'Doanh trại nối nhau thành chuỗi dài xuyên rừng.' },
  batQuai:    { name: 'Bát Quái Trận', desc: 'Tám cửa quanh bản doanh, chỉ hai cửa mở lối vào.' },
};

TQ.Maps = (function () {
  /* Khuôn mẫu: W,H (px) · s: xuất phát · q: bản doanh · p: chỗ đặt đồn (xếp từ gần → xa bản doanh)
     lines: [{t: kiểu, pts: [[x,y]...], gaps: [[x,y,bán kính,'bridge'|'gate']]}] · trees: cụm rừng [x,y,r] */
  const T = {
    nhatTu: () => ({ W: 3200, H: 1900, s: [0.06, 0.5], q: [0.93, 0.5],
      p: [[0.25, 0.28], [0.25, 0.72], [0.45, 0.3], [0.45, 0.7], [0.66, 0.28], [0.66, 0.72], [0.8, 0.5]] }),
    hacDuc: () => ({ W: 3400, H: 2400, s: [0.06, 0.5], q: [0.88, 0.5],
      p: [[0.32, 0.12], [0.32, 0.88], [0.5, 0.2], [0.5, 0.8], [0.66, 0.3], [0.66, 0.7], [0.72, 0.5]] }),
    truongXa: () => ({ W: 4400, H: 1600, s: [0.04, 0.5], q: [0.94, 0.5],
      p: [[0.16, 0.3], [0.3, 0.7], [0.46, 0.3], [0.58, 0.72], [0.72, 0.3], [0.84, 0.7]],
      lines: [{ t: 'cliff', pts: [[0, 0.06], [0.25, 0.1], [0.5, 0.05], [0.75, 0.1], [1, 0.06]] }, { t: 'cliff', pts: [[0, 0.94], [0.25, 0.9], [0.5, 0.95], [0.75, 0.9], [1, 0.94]] },
        { t: 'cliff', pts: [[0.38, 0.06], [0.38, 0.58]] }, { t: 'cliff', pts: [[0.52, 0.94], [0.52, 0.42]] }, { t: 'cliff', pts: [[0.66, 0.06], [0.66, 0.58]] }] }),
    phongThi: () => ({ W: 3600, H: 2200, s: [0.06, 0.5], q: [0.88, 0.5],
      p: [[0.28, 0.5], [0.4, 0.25], [0.4, 0.75], [0.54, 0.5], [0.74, 0.2], [0.74, 0.8]],
      lines: [{ t: 'wall', pts: [[0.64, 0], [0.64, 1]], gaps: [[0.64, 0.3, 120, 'gate'], [0.64, 0.7, 120, 'gate']] }] }),
    thanhTri: () => ({ W: 3200, H: 3200, s: [0.08, 0.92], q: [0.5, 0.5],
      p: [[0.2, 0.62], [0.38, 0.85], [0.2, 0.2], [0.8, 0.8], [0.8, 0.2], [0.5, 0.15]],
      lines: [{ t: 'wall', pts: [[0.3, 0.3], [0.7, 0.3], [0.7, 0.7], [0.3, 0.7], [0.3, 0.3]], gaps: [[0.5, 0.3, 110, 'gate'], [0.7, 0.5, 110, 'gate'], [0.5, 0.7, 110, 'gate'], [0.3, 0.5, 110, 'gate']] }] }),
    thanhHao: () => ({ W: 3400, H: 3400, s: [0.07, 0.93], q: [0.5, 0.5],
      p: [[0.2, 0.7], [0.3, 0.9], [0.15, 0.3], [0.85, 0.75], [0.8, 0.15], [0.5, 0.1]],
      lines: [{ t: 'wall', pts: [[0.33, 0.33], [0.67, 0.33], [0.67, 0.67], [0.33, 0.67], [0.33, 0.33]], gaps: [[0.5, 0.33, 110, 'gate'], [0.5, 0.67, 110, 'gate'], [0.33, 0.5, 110, 'gate'], [0.67, 0.5, 110, 'gate']] },
        { t: 'river', pts: [[0.25, 0.25], [0.75, 0.25], [0.75, 0.75], [0.25, 0.75], [0.25, 0.25]], gaps: [[0.5, 0.25, 110, 'bridge'], [0.25, 0.5, 110, 'bridge'], [0.5, 0.75, 110, 'bridge']] }] }),
    thuyYem: () => ({ W: 3400, H: 2600, s: [0.06, 0.5], q: [0.64, 0.5],
      p: [[0.22, 0.25], [0.22, 0.75], [0.4, 0.15], [0.4, 0.85], [0.88, 0.2], [0.88, 0.8]],
      lines: [{ t: 'river', ring: [0.64, 0.5, 600], gaps: [[Math.PI, 0, 110, 'bridge'], [-Math.PI / 2, 0, 110, 'bridge'], [Math.PI / 4, 0, 110, 'bridge']] }] }),
    nguQuan: () => ({ W: 4800, H: 1800, s: [0.04, 0.5], q: [0.94, 0.5],
      p: [[0.14, 0.5], [0.3, 0.72], [0.46, 0.28], [0.62, 0.72], [0.78, 0.28]],
      lines: [0.22, 0.38, 0.54, 0.7].map((x, i) => ({ t: 'wall', pts: [[x, 0], [x, 1]], gaps: [[x, i % 2 ? 0.28 : 0.72, 120, 'gate']] })) }),
    phucKich: () => ({ W: 3200, H: 3200, s: [0.45, 0.55], q: [0.88, 0.12],
      p: [[0.2, 0.55], [0.45, 0.85], [0.75, 0.75], [0.2, 0.2], [0.5, 0.2], [0.78, 0.42]],
      trees: [[0.3, 0.35, 260], [0.65, 0.6, 240], [0.3, 0.75, 200], [0.62, 0.32, 200], [0.12, 0.9, 200], [0.9, 0.92, 220]] }),
    cauDon: () => ({ W: 3800, H: 2400, s: [0.05, 0.5], q: [0.9, 0.5],
      p: [[0.22, 0.25], [0.36, 0.7], [0.58, 0.25], [0.6, 0.75], [0.78, 0.5]],
      lines: [{ t: 'river', pts: [[0.46, 0], [0.5, 0.25], [0.44, 0.5], [0.5, 0.75], [0.46, 1]], gaps: [[0.47, 0.37, 110, 'bridge'], [0.47, 0.86, 110, 'bridge']] }] }),
    giangPhong: () => ({ W: 3000, H: 3600, s: [0.5, 0.94], q: [0.5, 0.08],
      p: [[0.25, 0.72], [0.75, 0.7], [0.5, 0.6], [0.2, 0.3], [0.8, 0.3], [0.5, 0.25]],
      lines: [{ t: 'river', pts: [[0, 0.45], [0.25, 0.5], [0.5, 0.44], [0.75, 0.5], [1, 0.45]], gaps: [[0.14, 0.475, 110, 'bridge'], [0.5, 0.44, 110, 'bridge'], [0.86, 0.475, 110, 'bridge']] }] }),
    sonDinh: () => ({ W: 2600, H: 4200, s: [0.5, 0.95], q: [0.5, 0.07],
      p: [[0.3, 0.82], [0.75, 0.64], [0.25, 0.44], [0.75, 0.25], [0.3, 0.2]],
      lines: [{ t: 'cliff', pts: [[0, 0.74], [0.66, 0.74]] }, { t: 'cliff', pts: [[0.34, 0.54], [1, 0.54]] }, { t: 'cliff', pts: [[0, 0.34], [0.66, 0.34]] }, { t: 'cliff', pts: [[0.34, 0.15], [1, 0.15]] }] }),
    lienDoanh: () => ({ W: 4600, H: 2800, s: [0.05, 0.88], q: [0.93, 0.12],
      p: [[0.18, 0.74], [0.32, 0.64], [0.46, 0.52], [0.6, 0.42], [0.73, 0.32], [0.84, 0.22]],
      trees: [[0.2, 0.3, 300], [0.45, 0.2, 260], [0.35, 0.92, 260], [0.65, 0.75, 300], [0.85, 0.6, 260], [0.08, 0.5, 200]] }),
    batQuai: () => ({ W: 3600, H: 3600, s: [0.07, 0.93], q: [0.5, 0.5],
      p: [0, 1, 2, 3, 4, 5, 6, 7].map(i => { const a = Math.PI * 0.75 + i * Math.PI / 4; return [0.5 + Math.cos(a) * 0.34, 0.5 + Math.sin(a) * 0.34]; }),
      lines: [{ t: 'palisade', ring: [0.5, 0.5, 520], gaps: [[Math.PI * 0.75, 0, 120, 'gate'], [-Math.PI * 0.25, 0, 120, 'gate']] }] }),
  };

  /* Dựng bản đồ cho trận bi. R: hàm ngẫu nhiên. Trả về bố cục đã đổi ra px. */
  function build(bi, R) {
    const B = TQ.BATTLES[bi], key = B.form || 'nhatTu';
    const t = T[key]();
    const W = t.W, H = t.H;
    // lật ngẫu nhiên để mỗi lần chơi mỗi khác (vẫn giữ nguyên thế trận)
    const fx = R() < 0.5, fy = R() < 0.5;
    const J = (v, amt) => v + (R() - 0.5) * amt;
    const P = (x, y, j) => ({ x: (fx ? 1 - x : x) * W + (j ? J(0, j) : 0), y: (fy ? 1 - y : y) * H + (j ? J(0, j) : 0) });
    const start = P(t.s[0], t.s[1], 0), hq = P(t.q[0], t.q[1], 0);
    clampIn(start, W, H, 180); clampIn(hq, W, H, 260);
    // chọn đồn đều theo thứ tự từ gần → xa bản doanh
    const n = B.outposts, list = t.p;
    const posts = [];
    for (let i = 0; i < n; i++) {
      const k = list.length <= n ? i % list.length : Math.round(i * (list.length - 1) / Math.max(1, n - 1)); const c = list[k]; const p = P(c[0], c[1], 140);
      // giữ khoảng cách: đồn cách bản doanh ≥ 650, cách chỗ xuất phát ≥ 520, cách nhau ≥ 380
      push(p, hq, 650); push(p, start, 520); for (const o of posts) push(p, o, 380);
      clampIn(p, W, H, 140); posts.push(p);
    }
    // dải địa hình → chuỗi vật cản tròn
    const obs = [], gapsOut = [];
    for (const L of t.lines || []) {
      const rad = L.t === 'river' ? 70 : L.t === 'wall' ? 34 : L.t === 'palisade' ? 22 : 46;
      let pts, gaps;
      if (L.ring) {
        const c = P(L.ring[0], L.ring[1], 0), Rr = L.ring[2];
        pts = []; for (let i = 0; i <= 64; i++) { const a = i / 64 * Math.PI * 2; pts.push({ x: c.x + Math.cos(a) * Rr, y: c.y + Math.sin(a) * Rr }); }
        gaps = (L.gaps || []).map(g => { let a = g[0]; if (fx) a = Math.PI - a; if (fy) a = -a; return { x: c.x + Math.cos(a) * Rr, y: c.y + Math.sin(a) * Rr, r: g[2], k: g[3], a: a + Math.PI / 2 }; });
      } else {
        pts = L.pts.map(p => P(p[0], p[1], 0));
        gaps = (L.gaps || []).map(g => { const q = P(g[0], g[1], 0); return { x: q.x, y: q.y, r: g[2], k: g[3] }; });
        // hướng của dải tại chỗ hở (để vẽ cầu/cổng)
        for (const g of gaps) { let best = 0, bd = 1e9; for (let i = 0; i < pts.length - 1; i++) { const m = { x: (pts[i].x + pts[i + 1].x) / 2, y: (pts[i].y + pts[i + 1].y) / 2 }; const d = Math.hypot(m.x - g.x, m.y - g.y); if (d < bd) { bd = d; best = i; } } g.a = Math.atan2(pts[best + 1].y - pts[best].y, pts[best + 1].x - pts[best].x); }
      }
      const step = rad * 0.9;
      for (let i = 0; i < pts.length - 1; i++) {
        const a = pts[i], b = pts[i + 1], len = Math.hypot(b.x - a.x, b.y - a.y), k = Math.max(1, Math.round(len / step));
        for (let j = 0; j <= k; j++) {
          const x = a.x + (b.x - a.x) * j / k, y = a.y + (b.y - a.y) * j / k;
          if (gaps.some(g => Math.hypot(g.x - x, g.y - y) < g.r + rad * 0.6)) continue;
          if (x < -rad || y < -rad || x > W + rad || y > H + rad) continue;
          obs.push({ x, y, r: rad * (L.t === 'river' ? 1 : 0.95 + R() * 0.15), type: L.t, line: true });
        }
      }
      for (const g of gaps) gapsOut.push({ x: g.x, y: g.y, r: g.r, k: g.k, a: g.a, t: L.t });
    }
    // dọn vật cản đè lên đồn / xuất phát / bản doanh
    const keep = [start, hq, ...posts];
    const obs2 = obs.filter(o => !keep.some((p, i) => Math.hypot(p.x - o.x, p.y - o.y) < o.r + (i === 1 ? 230 : 120)));
    // cụm rừng
    const trees = (t.trees || []).map(c => { const p = P(c[0], c[1], 80); return { x: p.x, y: p.y, r: c[2] }; });
    return { key, W, H, start, hq, posts, obs: obs2, gaps: gapsOut, trees };
  }
  function push(p, o, min) { const dx = p.x - o.x, dy = p.y - o.y, d = Math.hypot(dx, dy); if (d < min) { const k = d > 1 ? min / d : 1; p.x = o.x + (d > 1 ? dx * k : min); p.y = o.y + (d > 1 ? dy * k : 0); } }
  function clampIn(p, W, H, m) { p.x = Math.max(m, Math.min(W - m, p.x)); p.y = Math.max(m, Math.min(H - m, p.y)); }

  /* ---------- Lưới tìm đường cho AUTO (BFS 8 hướng) ---------- */
  const CELL = 40;
  function makeGrid(F) {
    const gw = Math.ceil(F.W / CELL), gh = Math.ceil(F.H / CELL), g = new Uint8Array(gw * gh);
    for (const o of F.obstacles) {
      const rr = o.r * (o.type === 'water' || o.type === 'river' ? 0.9 : 0.85) + 18;
      const x0 = Math.max(0, Math.floor((o.x - rr) / CELL)), x1 = Math.min(gw - 1, Math.floor((o.x + rr) / CELL));
      const y0 = Math.max(0, Math.floor((o.y - rr) / CELL)), y1 = Math.min(gh - 1, Math.floor((o.y + rr) / CELL));
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const cx = (x + 0.5) * CELL, cy = (y + 0.5) * CELL; if ((cx - o.x) ** 2 + (cy - o.y) ** 2 < rr * rr) g[y * gw + x] = 1; }
    }
    return { gw, gh, g };
  }
  /* blocked(x,y) thêm: hàng rào bản doanh khi cổng đóng */
  function path(F, from, to, extraBlock) {
    const G = F.grid || (F.grid = makeGrid(F)), { gw, gh, g } = G;
    const cx = v => Math.max(0, Math.min(gw - 1, Math.floor(v / CELL))), cy = v => Math.max(0, Math.min(gh - 1, Math.floor(v / CELL)));
    const sx = cx(from.x), sy = cy(from.y), tx = cx(to.x), ty = cy(to.y);
    const blocked = i => { if (g[i]) return true; if (!extraBlock) return false; const x = (i % gw + 0.5) * CELL, y = (Math.floor(i / gw) + 0.5) * CELL; return extraBlock(x, y); };
    const prev = new Int32Array(gw * gh).fill(-1), q = new Int32Array(gw * gh);
    const s = sy * gw + sx, goal = ty * gw + tx; let h = 0, tl = 0;
    q[tl++] = s; prev[s] = s;
    const D = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
    let found = -1, bestI = s, bestD = 1e9;
    while (h < tl) {
      const i = q[h++]; if (i === goal) { found = i; break; }
      const x = i % gw, y = (i / gw) | 0;
      const dd = Math.abs(x - tx) + Math.abs(y - ty); if (dd < bestD) { bestD = dd; bestI = i; }
      for (const [dx, dy] of D) {
        const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
        const j = ny * gw + nx; if (prev[j] !== -1) continue;
        if (j !== goal && blocked(j)) continue;
        if (dx && dy && (blocked(y * gw + nx) || blocked(ny * gw + x))) continue;
        prev[j] = i; q[tl++] = j;
      }
    }
    let end = found >= 0 ? found : bestI;
    const out = []; let guard = 0;
    while (end !== s && guard++ < 5000) { out.push({ x: (end % gw + 0.5) * CELL, y: ((end / gw | 0) + 0.5) * CELL }); end = prev[end]; }
    out.reverse();
    return { pts: out, ok: found >= 0 };
  }
  /* Kiểm tra mọi đồn và bản doanh đều đi tới được từ chỗ xuất phát */
  function reachable(F) {
    for (const o of F.outposts) { if (o.base) continue; const r = path(F, F.outposts[0], o); if (!r.ok) return false; }
    return true;
  }
  return { build, path, reachable, makeGrid, CELL };
})();
