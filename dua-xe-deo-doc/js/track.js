/* =========================================================================
 * ĐUA XE ĐÈO DỐC — ĐƯỜNG ĐUA
 * Sinh 30 đường đua từ "hạt giống" cố định (mỗi lần chơi đường giống hệt nhau),
 * kiểm tra đường không tự cắt nhau, tính đường đua lý tưởng cho AI,
 * đặt mũi tên tăng tốc, xu, vũng dầu/cát/băng và đồ trang trí.
 * Không dùng DOM → chạy được bằng Node để kiểm thử.
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});
  const CB = DX.CB;

  const SP = 10; // khoảng cách giữa 2 điểm trên tim đường (px)

  // Bộ sinh số ngẫu nhiên có hạt giống (mulberry32)
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  DX.rng = rng;

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  /* Thông số của chặng i (0..29) */
  function stageParams(i) {
    const cupI = Math.floor(i / 6);
    const cup = DX.CUPS[cupI];
    const t = (i % 6) / 5;
    return {
      index: i, cupI, cup,
      name: DX.STAGE_NAMES[cupI][i % 6],
      width: lerp(cup.width[0], cup.width[1], t),
      len: lerp(cup.len[0], cup.len[1], t),
      twist: lerp(cup.twist[0], cup.twist[1], t),
      grip: cup.grip,
      hazard: cup.hazard,
      theme: cup.theme,
      laps: i < CB.EASY_STAGES ? CB.LAPS_EASY : CB.LAPS,
      seed: 1013 + i * 7919,
    };
  }
  DX.stageParams = stageParams;

  /* Sinh tim đường: đường cong kín r(θ) = R·(1 + Σ aₖ·cos(kθ+φₖ)) rồi chia đều mỗi SP px */
  function makeCenterline(p, r, twist) {
    const harm = [];
    for (let k = 2; k <= 7; k++) {
      const amp = twist * (0.05 + 0.16 * r()) * (k <= 3 ? 1.0 : k <= 5 ? 0.75 : 0.45);
      harm.push({ k, amp, ph: r() * Math.PI * 2 });
    }
    const sx = 1 + (r() - 0.5) * 0.7;
    const sy = 1 / sx;
    const M = 900;
    const raw = [];
    for (let j = 0; j < M; j++) {
      const th = (j / M) * Math.PI * 2;
      let rr = 1;
      for (const h of harm) rr += h.amp * Math.cos(h.k * th + h.ph);
      rr = Math.max(0.32, rr);
      raw.push({ x: Math.cos(th) * rr * sx, y: Math.sin(th) * rr * sy });
    }
    // chu vi → co giãn cho đúng chiều dài mong muốn
    let per = 0;
    for (let j = 0; j < M; j++) {
      const a = raw[j], b = raw[(j + 1) % M];
      per += Math.hypot(b.x - a.x, b.y - a.y);
    }
    const scale = p.len / per;
    for (const q of raw) { q.x *= scale; q.y *= scale; }
    if (r() < 0.5) raw.reverse(); // đổi chiều chạy cho đa dạng
    // chia lại đều từng SP px
    const pts = [];
    let carry = 0;
    for (let j = 0; j < M; j++) {
      const a = raw[j], b = raw[(j + 1) % M];
      const L = Math.hypot(b.x - a.x, b.y - a.y);
      let d = carry;
      while (d < L) {
        const t = d / L;
        pts.push({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t });
        d += SP;
      }
      carry = d - L;
    }
    return pts;
  }

  /* Tính tiếp tuyến, pháp tuyến, độ cong cho từng điểm */
  function computeGeometry(pts) {
    const N = pts.length;
    for (let i = 0; i < N; i++) {
      const a = pts[(i - 1 + N) % N], b = pts[(i + 1) % N];
      let tx = b.x - a.x, ty = b.y - a.y;
      const L = Math.hypot(tx, ty) || 1;
      tx /= L; ty /= L;
      pts[i].tx = tx; pts[i].ty = ty;
      pts[i].nx = -ty; pts[i].ny = tx; // pháp tuyến bên trái
    }
    for (let i = 0; i < N; i++) {
      // độ cong có dấu: dương = rẽ về phía pháp tuyến (trái)
      const a = pts[(i - 3 + N) % N], b = pts[(i + 3) % N];
      let da = Math.atan2(b.ty, b.tx) - Math.atan2(a.ty, a.tx);
      while (da > Math.PI) da -= Math.PI * 2;
      while (da < -Math.PI) da += Math.PI * 2;
      pts[i].curv = da / (6 * SP);
    }
  }

  /* Kiểm tra: không đoạn nào của đường chạy quá sát đoạn khác, không có cua quá gắt */
  function validate(pts, width) {
    const N = pts.length;
    const clear = 2 * (width + CB.WALL_MARGIN) + 30;
    const clear2 = clear * clear;
    const gap = Math.ceil((clear * 1.8) / SP);
    for (let i = 0; i < N; i++) {
      if (Math.abs(pts[i].curv) > 1 / (width * 1.3)) return false;
    }
    for (let i = 0; i < N; i += 2) {
      const a = pts[i];
      for (let j = i + gap; j < N; j += 2) {
        if (N - j + i < gap) break;
        const b = pts[j];
        const dx = a.x - b.x, dy = a.y - b.y;
        if (dx * dx + dy * dy < clear2) return false;
      }
    }
    return true;
  }

  /* Chọn vạch xuất phát ở đoạn thẳng nhất, rồi xoay mảng để điểm 0 = vạch đích */
  function chooseStart(pts) {
    const N = pts.length;
    let best = 0, bestScore = 1e9;
    for (let i = 0; i < N; i++) {
      let m = 0;
      for (let k = -40; k <= 18; k++) m = Math.max(m, Math.abs(pts[(i + k + N) % N].curv));
      if (m < bestScore) { bestScore = m; best = i; }
    }
    return pts.slice(best).concat(pts.slice(0, best));
  }

  /* Xây dựng đầy đủ một đường đua cho chặng i */
  const cache = {};
  function build(i) {
    if (cache[i]) return cache[i];
    const p = stageParams(i);
    let pts = null;
    let twist = p.twist;
    for (let attempt = 0; attempt < 400 && !pts; attempt++) {
      const r = rng(p.seed + attempt * 131);
      const cand = makeCenterline(p, r, twist);
      computeGeometry(cand);
      if (validate(cand, p.width)) pts = cand;
      if (attempt % 60 === 59) twist *= 0.9; // khó quá thì giảm độ ngoằn ngoèo
    }
    if (!pts) throw new Error('Không sinh được đường cho chặng ' + i);
    pts = chooseStart(pts);
    computeGeometry(pts);
    const N = pts.length;
    for (let k = 0; k < N; k++) pts[k].s = k * SP;

    // Đường đua lý tưởng: lệch vào phía trong cua (làm mượt độ cong ±22 điểm)
    const W = 22;
    for (let k = 0; k < N; k++) {
      let s = 0;
      for (let j = -W; j <= W; j++) s += pts[(k + j + N) % N].curv * (1 - Math.abs(j) / (W + 1));
      s /= W;
      pts[k].line = clamp(s * p.width * 1.6, -0.62, 0.62) * p.width;
    }
    // Bán kính cua và tốc độ an toàn tham khảo (được AI và gợi ý phanh dùng)
    for (let k = 0; k < N; k++) {
      let c = 0;
      for (let j = -2; j <= 2; j++) c = Math.max(c, Math.abs(pts[(k + j + N) % N].curv));
      pts[k].rad = c > 1e-5 ? 1 / c : 1e5;
    }

    const T = {
      ...p, pts, N, SP, length: N * SP,
      objects: [], deco: [],
    };
    placeObjects(T);
    placeDeco(T);
    // khung bao (để vẽ bản đồ nhỏ)
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (const q of pts) { minX = Math.min(minX, q.x); minY = Math.min(minY, q.y); maxX = Math.max(maxX, q.x); maxY = Math.max(maxY, q.y); }
    T.bounds = { minX, minY, maxX, maxY };
    cache[i] = T;
    return T;
  }
  DX.buildTrack = build;

  /* Đặt mũi tên tăng tốc, xu và mặt đường đặc biệt */
  function placeObjects(T) {
    const r = rng(T.seed ^ 0x5bd1e995);
    const { pts, N, width } = T;
    const used = [];
    const free = (idx, span) => used.every((u) => {
      let d = Math.abs(u - idx); d = Math.min(d, N - d); return d > span;
    });
    const at = (idx, off) => {
      const q = pts[idx % N];
      return { x: q.x + q.nx * off, y: q.y + q.ny * off };
    };
    // điểm thẳng (để đặt mũi tên tăng tốc)
    const straight = [];
    for (let k = 60; k < N - 30; k++) if (pts[k].rad > 900) straight.push(k);
    // 1) Mũi tên tăng tốc
    const nBoost = 2 + Math.min(3, Math.floor(T.index / 7));
    for (let n = 0, tries = 0; n < nBoost && tries < 200 && straight.length; tries++) {
      const idx = straight[Math.floor(r() * straight.length)];
      if (!free(idx, 45)) continue;
      used.push(idx);
      const off = (r() - 0.5) * width * 0.9;
      const q = pts[idx];
      T.objects.push({ type: 'boost', idx, ...at(idx, off), r: 24, ang: Math.atan2(q.ty, q.tx) });
      n++;
    }
    // 2) Mặt đường đặc biệt (dầu/cát/băng/nước) — tăng dần theo chặng trong giải
    if (T.hazard) {
      const nh = 3 + (T.index % 6) + Math.floor(T.cupI / 2);
      for (let n = 0, tries = 0; n < nh && tries < 300; tries++) {
        const idx = 50 + Math.floor(r() * (N - 70));
        if (!free(idx, 18)) continue;
        used.push(idx);
        const q = pts[idx];
        // ở cua thì đặt lệch về đường lý tưởng để buộc người chơi né
        const off = clamp(q.line + (r() - 0.5) * width * 0.8, -width * 0.75, width * 0.75);
        const big = T.hazard === 'sand' || T.hazard === 'ice' ? 1.35 : 1;
        T.objects.push({ type: T.hazard, idx, ...at(idx, off), r: (22 + r() * 16) * big, ang: r() * Math.PI, seed: r() });
        n++;
      }
    }
    // 3) Xu: từng hàng 5 đồng
    const nCoin = 6 + Math.floor(T.index / 5);
    for (let n = 0, tries = 0; n < nCoin && tries < 200; tries++) {
      const idx = 40 + Math.floor(r() * (N - 100));
      if (!free(idx, 8)) continue;
      used.push(idx);
      const base = (r() - 0.5) * width * 1.2;
      const drift = (r() - 0.5) * width * 0.3;
      for (let c = 0; c < 5; c++) {
        const k = (idx + c * 4) % N;
        T.objects.push({ type: 'coin', idx: k, ...at(k, base + drift * c), r: 11 });
      }
      n++;
    }
    T.objects.sort((a, b) => a.idx - b.idx);
  }

  /* Đồ trang trí hai bên đường (chỉ để vẽ) */
  function placeDeco(T) {
    const r = rng(T.seed ^ 0x27d4eb2d);
    const th = DX.THEMES[T.theme];
    const { pts, width } = T;
    let minX = 1e9, minY = 1e9, maxX = -1e9, maxY = -1e9;
    for (const q of pts) { minX = Math.min(minX, q.x); minY = Math.min(minY, q.y); maxX = Math.max(maxX, q.x); maxY = Math.max(maxY, q.y); }
    const pad = 700;
    minX -= pad; minY -= pad; maxX += pad; maxY += pad;
    const area = (maxX - minX) * (maxY - minY);
    const count = Math.min(800, Math.floor(area / 45000));
    const keep = width + CB.WALL_MARGIN + 36;
    const sample = pts.filter((_, k) => k % 3 === 0);
    const distTrack = (x, y) => {
      let m = 1e18;
      for (const q of sample) { const dx = q.x - x, dy = q.y - y; const d = dx * dx + dy * dy; if (d < m) m = d; }
      return Math.sqrt(m);
    };
    // hồ nước / biển (vùng Ven Biển) và đèn đường (Phố Đêm) đặt trước
    if (T.theme === 'bien') {
      for (let n = 0, tries = 0; n < 7 && tries < 200; tries++) {
        const x = minX + r() * (maxX - minX), y = minY + r() * (maxY - minY);
        const rad = 160 + r() * 260;
        if (distTrack(x, y) < keep + rad) continue;
        T.deco.push({ type: 'pond', x, y, s: rad, seed: r() });
        n++;
      }
    }
    if (T.theme === 'pho') {
      // đèn đường dọc hai bên
      for (let k = 0; k < pts.length; k += 26) {
        const q = pts[k];
        const side = (k / 26) % 2 ? 1 : -1;
        const off = side * (width + CB.WALL_MARGIN + 14);
        T.deco.push({ type: 'lamp', x: q.x + q.nx * off, y: q.y + q.ny * off, s: 1, seed: r() });
      }
    }
    for (let n = 0, tries = 0; n < count && tries < count * 4; tries++) {
      const x = minX + r() * (maxX - minX), y = minY + r() * (maxY - minY);
      const type = th.deco[Math.floor(r() * th.deco.length)];
      if (type === 'lamp') continue;
      const s = 0.7 + r() * 0.8;
      if (distTrack(x, y) < keep + 30 * s) continue;
      T.deco.push({ type, x, y, s, seed: r() });
      n++;
    }
    // vẽ từ trên xuống dưới cho có chiều sâu
    T.deco.sort((a, b) => (a.type === 'pond' ? -1e9 : a.y) - (b.type === 'pond' ? -1e9 : b.y));
  }

  /* Tìm điểm gần nhất trên tim đường.
   * hint: chỉ số lần trước (tìm quanh đó cho nhanh); -1 = tìm toàn bộ.
   * Trả về {idx, d} với d = độ lệch ngang có dấu (dương = bên trái). */
  function nearest(T, x, y, hint) {
    const { pts, N } = T;
    let best = 0, bd = 1e18;
    if (hint == null || hint < 0) {
      for (let k = 0; k < N; k += 3) {
        const dx = pts[k].x - x, dy = pts[k].y - y;
        const d = dx * dx + dy * dy;
        if (d < bd) { bd = d; best = k; }
      }
      hint = best;
    }
    bd = 1e18;
    for (let j = -24; j <= 24; j++) {
      const k = (hint + j + N) % N;
      const dx = pts[k].x - x, dy = pts[k].y - y;
      const d = dx * dx + dy * dy;
      if (d < bd) { bd = d; best = k; }
    }
    const q = pts[best];
    const d = (x - q.x) * q.nx + (y - q.y) * q.ny;
    const along = (x - q.x) * q.tx + (y - q.y) * q.ty; // để tiến trình mượt hơn
    return { idx: best, d, along };
  }
  DX.nearest = nearest;
  DX.TRACK_SP = SP;
})(typeof window !== 'undefined' ? window : globalThis);
