// =====================================================================
//  NINJA MÂY TRẮNG — TẠO MÀN CHƠI
//  Mỗi màn được ghép từ các "đoạn" (chạy, khe vực, bệ nổi, gai, lò xo…)
//  bằng bộ số ngẫu nhiên có hạt giống cố định, nên màn luôn giống nhau
//  mỗi lần chơi. Độ khó d (0..1) quyết định độ rộng khe, số quái, bẫy…
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const CB = NJ.CB;
  const R = CB.HANG;

  // ---- Mã ô gạch ----
  const T = (NJ.T = {
    EMPTY: 0,   // trống
    SOLID: 1,   // đất / gạch
    ONEWAY: 2,  // bệ gỗ: nhảy xuyên từ dưới lên, đứng được ở trên
    SPIKE: 3,   // gai dưới đất
    CRACK: 4,   // tường nứt (Lướt để phá)
    SHADOW: 5,  // tường bóng tím (Hoá Bóng để đi xuyên)
    GATE: 6,    // cổng gỗ (mở bằng chuông vàng)
    CRUMBLE: 7, // đá sụp: đứng lâu sẽ rơi
    LAVA: 8,    // dung nham
    ICE: 9,     // băng trơn
    SPRING: 10, // lò xo
    CSPIKE: 11, // gai treo trên trần
  });

  NJ.SO_THE_GIOI = 5;
  NJ.MAN_MOI_TG = 8;      // 8 màn chính / thế giới, màn thứ 8 là trùm
  NJ.TONG_MAN_CHINH = NJ.SO_THE_GIOI * NJ.MAN_MOI_TG;
  const GY_MIN = 6, GY_MAX = 14;

  // ---- Bộ số ngẫu nhiên có hạt giống ----
  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  NJ.mulberry32 = mulberry32;
  const lerp = (a, b, t) => a + (b - a) * t;
  const L = (arr, d) => lerp(arr[0], arr[1], d);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  NJ.lerp = lerp; NJ.L = L; NJ.clamp = clamp;

  // ---- Độ khó của từng màn ----
  // i = 0..7 là màn chính, i = 8 là màn bí mật của thế giới
  NJ.doKho = function (w, i) {
    if (i >= NJ.MAN_MOI_TG) return L(CB.DK_BI_MAT, w / (NJ.SO_THE_GIOI - 1));
    const n = w * NJ.MAN_MOI_TG + i;
    if (n < CB.SO_MAN_DE) return L(CB.DK_DE, n / (CB.SO_MAN_DE - 1));
    return L(CB.DK_KHO, (n - CB.SO_MAN_DE) / (NJ.TONG_MAN_CHINH - 1 - CB.SO_MAN_DE));
  };

  // Kỹ năng người chơi chắc chắn đã có khi tới thế giới w (đã hạ trùm các thế giới trước)
  NJ.kyNangCo = function (w) {
    return NJ.KY_NANG.filter((k) => k.theGioi < w).map((k) => k.id);
  };
  NJ.kyNangSau = function (w) {
    return NJ.KY_NANG.filter((k) => k.theGioi >= w).map((k) => k.id);
  };

  // Cuộn bí kíp nào cần kỹ năng gì (null = không cần)
  NJ.yeuCauCuon = function (w, i) {
    const A = NJ.kyNangCo(w), F = NJ.kyNangSau(w);
    if (i >= NJ.MAN_MOI_TG) return [null, A[0] || null, F[0] || A[A.length - 1]];
    const r1 = A.length && i % 2 === 1 ? A[(i >> 1) % A.length] : null;
    const r2 = F.length ? F[i % F.length] : A[i % A.length];
    return [null, r1, r2];
  };

  // =================================================================
  //  BỘ GHÉP MÀN
  // =================================================================
  class Builder {
    constructor(w, i, d, seed) {
      this.w = w; this.i = i; this.d = d;
      this.rnd = mulberry32(seed);
      this.th = NJ.THE_GIOI[w];
      this.cols = []; this.ents = []; this.bridges = [];
      this.x = 0; this.gy = 13;
      this.lastCP = 0; this.lastHeart = 0;
      this.skills = NJ.kyNangCo(w);
      this.lava = this.th.dacBiet.includes('dung');
      this.iceWorld = this.th.dacBiet.includes('bang');
      this.easyEnemies = w === 0 && i <= 1;
    }
    r() { return this.rnd(); }
    ri(a, b) { return a + Math.floor(this.rnd() * (b - a + 1)); }
    pick(arr) { return arr[Math.floor(this.rnd() * arr.length)]; }
    has(sk) { return this.skills.includes(sk); }

    col(x) {
      while (this.cols.length <= x) this.cols.push(new Uint8Array(R));
      return this.cols[x];
    }
    set(x, y, t) { if (y >= 0 && y < R) this.col(x)[y] = t; }
    get(x, y) { return y >= 0 && y < R && x < this.cols.length ? this.cols[x][y] : 0; }
    ground(x, gy) { const c = this.col(x); for (let y = gy; y < R; y++) c[y] = T.SOLID; }
    pitCol(x) {
      this.col(x);
      if (this.lava) { this.set(x, R - 1, T.LAVA); this.set(x, R - 2, T.LAVA); }
    }
    pit(w) { for (let k = 0; k < w; k++) this.pitCol(this.x + k); this.x += w; }
    ent(o) { this.ents.push(o); return o; }
    setGy(v) { this.gy = clamp(v, GY_MIN, GY_MAX); }

    // ---- Vật phẩm ----
    coinLine(x, n, row) { for (let k = 0; k < n; k++) this.ent({ k: 'coin', tx: x + k + 0.5, ty: row + 0.5 }); }
    coinArc(x0, w, row) {
      const n = Math.max(2, w);
      for (let k = 0; k < n; k++) {
        const t = (k + 0.5) / n;
        this.ent({ k: 'coin', tx: x0 + t * w, ty: row + 0.5 - Math.sin(t * Math.PI) * 1.6 });
      }
    }
    sign(key, x, gy) { this.ent({ k: 'sign', key, tx: x + 0.5, ty: gy }); }

    // ---- Quái ----
    groundEnemyType() {
      if (this.easyEnemies) return 'soc';
      return this.pick(this.th.quaiDat);
    }
    maybeEnemies(x, span) {
      if (span < 2) return;
      if (this.r() >= L(CB.TI_LE_QUAI, this.d)) return;
      const n = this.ri(1, Math.round(L(CB.QUAI_TOI_DA, this.d)));
      for (let k = 0; k < n; k++) {
        if (!this.easyEnemies && this.th.quaiBay.length && this.r() < 0.25) {
          this.ent({ k: 'q', q: this.pick(this.th.quaiBay), tx: x + this.ri(0, span - 1) + 0.5, ty: this.gy - this.ri(2, 4) });
        } else {
          this.ent({ k: 'q', q: this.groundEnemyType(), tx: x + this.ri(0, span - 1) + 0.5, ty: this.gy });
        }
      }
    }
    maybeHeart(x) {
      const gap = lerp(45, 150, this.d);
      if (x - this.lastHeart > gap && this.r() < 0.5 + L(CB.TIM_RAI, this.d)) {
        this.ent({ k: 'heart', tx: x + 0.5, ty: this.gy - 1.5 });
        this.lastHeart = x;
      }
    }

    // =============================================================
    //  CÁC ĐOẠN ĐƯỜNG
    // =============================================================
    run(len, o = {}) {
      const x0 = this.x;
      const ice = this.iceWorld && !o.noIce && this.r() < 0.35;
      for (let k = 0; k < len; k++) {
        this.ground(x0 + k, this.gy);
        if (ice) this.set(x0 + k, this.gy, T.ICE);
      }
      this.x += len;
      if (!o.noCoins && len >= 4 && this.r() < 0.55) this.coinLine(x0 + 1, Math.min(len - 2, 5), this.gy - 1 - (this.r() < 0.4 ? 1 : 0));
      if (!o.safe && len >= 6) this.maybeEnemies(x0 + 2, len - 3);
      if (!o.safe && len >= 4) this.maybeHeart(x0 + 1);
    }
    step() {
      const maxUp = this.d < 0.3 ? 2 : 3;
      const up = this.r() < 0.5;
      const dy = up ? -this.ri(1, maxUp) : this.ri(1, 3);
      this.setGy(this.gy + dy);
      this.run(this.ri(4, 7));
    }
    gap() {
      const maxG = Math.round(L(CB.KHE_MAX, this.d));
      const w = this.ri(2, maxG);
      const x0 = this.x;
      this.pit(w);
      if (this.r() < 0.6) this.coinArc(x0, w, this.gy - 2);
      if (this.lava && w >= 3 && this.r() < 0.6) this.ent({ k: 'q', q: 'lua', tx: x0 + w / 2, ty: R - 2 });
      if (this.r() < 0.5) this.setGy(this.gy + this.ri(-1, 1));
      this.run(this.ri(3, 6));
    }
    platforms() {
      const n = this.ri(2, 3 + Math.round(this.d * 2));
      const maxG = Math.min(4, Math.round(L(CB.KHE_MAX, this.d)));
      const maxUp = this.d < 0.3 ? 2 : 3;
      let surf = this.gy;
      for (let k = 0; k < n; k++) {
        const g = this.ri(2, maxG);
        const gx = this.x;
        this.pit(g);
        if (this.lava && g >= 3 && this.r() < 0.4) this.ent({ k: 'q', q: 'lua', tx: gx + g / 2, ty: R - 2 });
        const py = clamp(surf + this.ri(-maxUp, 2), 5, 14);
        const pw = this.ri(2, this.d < 0.4 ? 4 : 3);
        for (let m = 0; m < pw; m++) { this.pitCol(this.x + m); this.set(this.x + m, py, T.ONEWAY); }
        if (this.r() < 0.5) this.coinLine(this.x, pw, py - 1);
        if (this.d > 0.5 && this.th.quaiBay.length && this.r() < this.d * 0.35)
          this.ent({ k: 'q', q: this.pick(this.th.quaiBay), tx: this.x + pw / 2, ty: py - 3 });
        this.x += pw; surf = py;
      }
      this.pit(this.ri(2, maxG));
      this.setGy(Math.max(surf - 1, Math.min(surf + 2, this.gy)));
      this.run(this.ri(3, 5));
    }
    pillars() {
      const n = this.ri(2, 4);
      const maxG = Math.round(L(CB.KHE_MAX, this.d)) - 1;
      const maxUp = this.d < 0.3 ? 2 : 3;
      let prev = this.gy;
      for (let k = 0; k < n; k++) {
        this.pit(this.ri(1, Math.max(2, maxG)));
        const pw = this.d < 0.4 ? 2 : this.ri(1, 2);
        const top = clamp(prev + this.ri(-maxUp, 2), 7, 14);
        for (let m = 0; m < pw; m++) this.ground(this.x + m, top);
        if (this.r() < 0.5) this.ent({ k: 'coin', tx: this.x + pw / 2, ty: top - 1.5 });
        this.x += pw; prev = top;
      }
      this.pit(this.ri(2, Math.max(2, maxG)));
      this.setGy(clamp(prev + this.ri(-1, 1), prev - 1, prev + 2));
      this.run(this.ri(3, 5));
    }
    spikes() {
      const sl = this.d < 0.3 ? this.ri(1, 3) : this.ri(2, 5);
      this.run(3, { safe: true, noCoins: true });
      const x0 = this.x;
      for (let k = 0; k < sl; k++) { this.ground(x0 + k, this.gy); this.set(x0 + k, this.gy - 1, T.SPIKE); }
      this.x += sl;
      this.coinArc(x0 - 1, sl + 2, this.gy - 2);
      this.run(3, { safe: true, noCoins: true });
    }
    flyers() {
      if (!this.th.quaiBay.length || this.easyEnemies) return this.run(8);
      const len = this.ri(8, 12);
      const x0 = this.x;
      this.run(len, { safe: true });
      const n = this.ri(1, this.d < 0.5 ? 1 : 2);
      for (let k = 0; k < n; k++)
        this.ent({ k: 'q', q: this.pick(this.th.quaiBay), tx: x0 + 3 + this.ri(0, len - 5) + 0.5, ty: this.gy - this.ri(2, 4) });
    }
    moving() {
      const w = this.ri(7, 10);
      const x0 = this.x;
      this.pit(w);
      this.ent({ k: 'plat', tx: x0, ty: this.gy, w: 3, x1: x0, x2: x0 + w - 3, sp: lerp(50, 90, this.d) });
      this.bridges.push({ x0, x1: x0 + w - 1, row: this.gy });
      if (this.lava && this.r() < 0.5) this.ent({ k: 'q', q: 'lua', tx: x0 + w / 2, ty: R - 2 });
      this.run(this.ri(3, 5));
    }
    crumble() {
      const w = this.ri(5, 8);
      const x0 = this.x;
      this.pit(w);
      const hole = this.d > 0.5 && w >= 6 ? x0 + this.ri(2, w - 3) : -1;
      for (let k = 0; k < w; k++) if (x0 + k !== hole) this.set(x0 + k, this.gy, T.CRUMBLE);
      this.coinLine(x0 + 1, w - 2, this.gy - 2);
      this.run(this.ri(3, 5));
    }
    springWall() {
      if (this.gy < 11) { this.setGy(this.gy + 3); this.run(3, { safe: true }); }
      const h = this.ri(5, 6);
      this.run(3, { safe: true, noCoins: true });
      this.ground(this.x, this.gy); this.set(this.x, this.gy, T.SPRING);
      this.ent({ k: 'coin', tx: this.x + 0.5, ty: this.gy - 4 });
      this.ent({ k: 'coin', tx: this.x + 0.5, ty: this.gy - 6 });
      this.x += 1;
      this.run(1, { safe: true, noCoins: true });
      this.gy = Math.max(3, this.gy - h);
      this.run(this.ri(5, 7));
    }
    shooterPost() {
      const sh = this.th.quaiDB.find((q) => q === 'cung' || q === 'tuyet');
      if (!sh) return this.run(8);
      this.run(this.ri(5, 7));
      const x0 = this.x;
      const h = this.ri(1, 2);
      for (let k = 0; k < 3; k++) this.ground(x0 + k, this.gy - h);
      this.ent({ k: 'q', q: sh, tx: x0 + 1.5, ty: this.gy - h });
      this.x += 3;
      this.run(this.ri(3, 5));
    }
    arrowTrap() {
      this.run(this.ri(7, 9), { safe: true });
      const old = this.gy;
      this.setGy(this.gy - this.ri(2, 3));
      const x0 = this.x;
      this.ent({ k: 'trap', tx: x0, ty: old - 1, dir: -1, ky: lerp(2.6, 1.6, this.d), pha: this.r() * 2 });
      this.run(this.ri(4, 6));
    }
    icicles() {
      const len = this.ri(8, 12);
      const x0 = this.x;
      this.run(len, { safe: true, noIce: true });
      for (let k = 0; k < len; k++) { this.set(x0 + k, this.gy - 6, T.SOLID); this.set(x0 + k, this.gy - 5, T.SOLID); }
      const n = this.ri(2, 3 + Math.round(this.d));
      for (let k = 0; k < n; k++) this.ent({ k: 'icicle', tx: x0 + 1 + Math.floor(((k + 0.5) / n) * (len - 2)) + 0.5, ty: this.gy - 4 });
      this.run(3, { safe: true });
    }
    saws() {
      const len = this.ri(8, 12);
      const x0 = this.x;
      this.run(len, { safe: true, noIce: true });
      this.ent({ k: 'saw', tx: x0 + 2, ty: this.gy, x1: x0 + 2, x2: x0 + len - 2, sp: lerp(60, 120, this.d) });
      this.run(3, { safe: true });
    }
    spiders() {
      const len = this.ri(8, 11);
      const x0 = this.x;
      this.run(len, { safe: true });
      const n = this.ri(1, 2);
      for (let k = 0; k < n; k++) this.ent({ k: 'q', q: 'nhen', tx: x0 + 3 + k * 4 + 0.5, ty: this.gy - 6 });
    }
    ceilingRun() {
      const len = this.ri(9, 13);
      const x0 = this.x;
      this.run(len, { safe: true, noIce: true });
      for (let k = 0; k < len; k++) {
        for (let y = 0; y <= this.gy - 5; y++) this.set(x0 + k, y, T.SOLID);
        if (k > 1 && k < len - 2 && k % 3 !== 0) this.set(x0 + k, this.gy - 4, T.CSPIKE);
      }
      this.maybeEnemies(x0 + 3, len - 5);
      this.run(3, { safe: true });
    }
    // ---- Đoạn cần kỹ năng (chỉ xuất hiện khi chắc chắn đã có kỹ năng) ----
    dashGap() {
      this.run(3, { safe: true });
      const w = Math.round(L(CB.KHE_MAX, this.d)) + this.ri(2, 3);
      const x0 = this.x;
      this.pit(w);
      this.coinLine(x0 + 1, w - 2, this.gy - 2);
      this.run(this.ri(3, 5));
    }
    crackWall() {
      this.run(3, { safe: true });
      for (let k = 0; k < 2; k++) {
        this.ground(this.x + k, this.gy);
        for (let y = 0; y < this.gy; y++) this.set(this.x + k, y, T.CRACK);
      }
      this.x += 2;
      this.run(this.ri(3, 5));
    }
    chimney(h) {
      h = h || this.ri(6, 7);
      if (this.gy - h < 3) { this.setGy(h + 3); this.run(3, { safe: true }); }
      this.run(3, { safe: true });
      const hx = this.x, top = this.gy - h;
      this.ground(hx, this.gy); this.ground(hx + 1, this.gy); this.ground(hx + 2, this.gy);
      for (let y = top; y <= this.gy - 3; y++) this.set(hx, y, T.SOLID);
      this.ent({ k: 'coin', tx: hx + 2, ty: this.gy - 3 });
      this.ent({ k: 'coin', tx: hx + 2, ty: top + 1 });
      this.x += 3;
      this.gy = top;
      this.run(this.ri(4, 6));
    }
    bellGate() {
      this.run(3, { safe: true });
      const x0 = this.x;
      for (let k = 0; k < 6; k++) this.ground(x0 + k, this.gy);
      this.ent({ k: 'bell', tx: x0 + 1.5, ty: this.gy - 2.5, gate: { x0: x0 + 4, x1: x0 + 5, y0: 0, y1: this.gy - 1 } });
      for (let k = 4; k < 6; k++) for (let y = 0; y < this.gy; y++) this.set(x0 + k, y, T.GATE);
      this.x += 6;
      this.run(this.ri(3, 5));
    }
    shadowWall() {
      this.run(3, { safe: true });
      for (let k = 0; k < 2; k++) {
        this.ground(this.x + k, this.gy);
        for (let y = 0; y < this.gy; y++) this.set(this.x + k, y, T.SHADOW);
      }
      this.x += 2;
      this.run(this.ri(3, 5));
    }

    // =============================================================
    //  CUỘN BÍ KÍP
    // =============================================================
    scroll(s, req) {
      if (!req) return s === 0 || this.r() < 0.5 ? this.sHigh(s) : this.sFar(s);
      if (req === 'wall') return this.sTower(s);
      return this.sBox(s, req);
    }
    // Thang bệ gỗ dẫn lên cao, cuộn ở đỉnh (không cần kỹ năng)
    sHigh(s) {
      if (this.gy < 10) { this.setGy(this.gy + 3); this.run(3, { safe: true }); }
      const x0 = this.x;
      const dy = this.d < 0.4 ? 2 : 3;
      this.run(12, { safe: true, noCoins: true });
      let row = this.gy, x = x0 + 1, last = null;
      for (let k = 0; k < 3; k++) {
        row -= dy;
        if (row < 2) break;
        this.set(x, row, T.ONEWAY); this.set(x + 1, row, T.ONEWAY);
        last = { x, row };
        x += this.d < 0.4 ? 3 : 4;
      }
      this.ent({ k: 'scroll', s, tx: last.x + 1, ty: last.row - 1 });
      this.run(2, { safe: true });
    }
    // Cuộn treo trên bãi gai, phải nhảy khéo từ bệ này sang bệ kia
    sFar(s) {
      this.run(2, { safe: true, noCoins: true });
      const x0 = this.x;
      const n = 9;
      for (let k = 0; k < n; k++) { this.ground(x0 + k, this.gy); this.set(x0 + k, this.gy - 1, T.SPIKE); }
      for (const px of [1, 5]) { this.set(x0 + px, this.gy - 3, T.ONEWAY); this.set(x0 + px + 1, this.gy - 3, T.ONEWAY); }
      this.ent({ k: 'scroll', s, tx: x0 + 4, ty: this.gy - 5.5 });
      this.x += n;
      this.run(3, { safe: true });
    }
    // Phòng kín trên cao, cửa là tường nứt / tường bóng / cổng chuông
    sBox(s, req) {
      if (this.gy < 10) { this.setGy(10); this.run(3, { safe: true }); }
      const x0 = this.x, gy = this.gy;
      this.run(14, { safe: true, noCoins: true });
      this.set(x0 + 2, gy - 3, T.ONEWAY); this.set(x0 + 3, gy - 3, T.ONEWAY);
      for (let k = 4; k <= 6; k++) this.set(x0 + k, gy - 5, T.ONEWAY);
      for (let k = 7; k <= 11; k++) { this.set(x0 + k, gy - 9, T.SOLID); this.set(x0 + k, gy - 5, T.SOLID); }
      const bar = req === 'dash' ? T.CRACK : req === 'shadow' ? T.SHADOW : T.GATE;
      for (let y = gy - 8; y <= gy - 6; y++) { this.set(x0 + 7, y, bar); this.set(x0 + 11, y, T.SOLID); }
      if (req === 'bounce')
        this.ent({ k: 'bell', tx: x0 + 4.5, ty: gy - 7, gate: { x0: x0 + 7, x1: x0 + 7, y0: gy - 8, y1: gy - 6 } });
      this.ent({ k: 'scroll', s, tx: x0 + 9.5, ty: gy - 6.5 });
      this.ent({ k: 'coin', tx: x0 + 8.5, ty: gy - 6.5 });
      this.ent({ k: 'coin', tx: x0 + 10.5, ty: gy - 6.5 });
      this.run(2, { safe: true });
    }
    // Hai cột treo lơ lửng, cuộn trên đỉnh cột phải. Phải bám tường leo lên
    sTower(s) {
      if (this.gy < 12) { this.setGy(12); this.run(3, { safe: true }); }
      const x0 = this.x, gy = this.gy;
      this.run(12, { safe: true, noCoins: true });
      for (let y = gy - 10; y <= gy - 3; y++) {
        this.set(x0 + 4, y, T.SOLID);
        this.set(x0 + 7, y, T.SOLID); this.set(x0 + 8, y, T.SOLID);
      }
      this.ent({ k: 'scroll', s, tx: x0 + 8, ty: gy - 11 });
      this.ent({ k: 'coin', tx: x0 + 6, ty: gy - 6 });
      this.run(2, { safe: true });
    }

    checkpoint() {
      const x0 = this.x;
      this.run(5, { safe: true, noIce: true });
      this.ent({ k: 'cp', tx: x0 + 2.5, ty: this.gy });
      this.lastCP = x0;
    }

    // Chọn ngẫu nhiên đoạn tiếp theo theo trọng số
    feature() {
      const d = this.d, bay = L(CB.BAY_NHIEU, d), sp = this.th.dacBiet;
      const W = [
        ['run', 3], ['step', 2], ['gap', 2], ['platforms', 1.2 + d], ['spikes', 1.3],
        ['flyers', this.th.quaiBay.length && !this.easyEnemies ? 1 : 0],
        ['pillars', d > 0.2 ? 1 : 0],
        ['moving', d > 0.15 ? 1.5 * bay : 0],
        ['crumble', d > 0.3 ? 1.5 * bay : 0],
        ['springWall', 0.7],
        ['shooterPost', this.th.quaiDB.some((q) => q === 'cung' || q === 'tuyet') ? 1 : 0],
        ['arrowTrap', sp.includes('bayTen') ? 1.3 * bay : 0],
        ['icicles', sp.includes('nhuBang') ? 1.3 : 0],
        ['saws', sp.includes('cua') ? 1.6 * bay : 0],
        ['spiders', this.th.quaiDB.includes('nhen') ? 1.1 : 0],
        ['ceilingRun', d > 0.5 ? 0.9 : 0],
        ['dashGap', this.has('dash') ? 0.6 : 0],
        ['crackWall', this.has('dash') ? 0.45 : 0],
        ['chimney', this.has('wall') ? 0.6 : 0],
        ['bellGate', this.has('bounce') ? 0.6 : 0],
        ['shadowWall', this.has('shadow') ? 0.6 : 0],
      ];
      let tot = 0;
      for (const [, w] of W) tot += w;
      let r = this.r() * tot;
      for (const [name, w] of W) {
        r -= w;
        if (r <= 0) return name === 'run' ? this.run(this.ri(5, 10)) : this[name]();
      }
      return this.run(6);
    }

    // Màn hướng dẫn đầu tiên
    tutorial() {
      this.sign('nhay', this.x + 2, this.gy);
      this.run(6, { safe: true });
      this.setGy(this.gy - 2); this.run(6, { safe: true });
      this.pit(2); this.run(6, { safe: true });
      this.sign('nhay2', this.x + 2, this.gy);
      this.run(5, { safe: true, noCoins: true });
      this.setGy(this.gy - 4); this.run(6, { safe: true });
      this.setGy(this.gy + 4); this.run(3, { safe: true });
      this.sign('nem', this.x + 1, this.gy);
      this.run(4, { safe: true });
      this.ent({ k: 'q', q: 'soc', tx: this.x + 4, ty: this.gy });
      this.run(8, { safe: true });
      this.sign('dap', this.x + 1, this.gy);
      this.run(3, { safe: true });
      this.ent({ k: 'q', q: 'soc', tx: this.x + 4, ty: this.gy });
      this.run(8, { safe: true });
      this.sign('den', this.x + 1, this.gy);
      this.run(2, { safe: true, noCoins: true });
      this.checkpoint();
      this.sign('cuon', this.x + 1, this.gy);
      this.run(3, { safe: true, noCoins: true });
    }

    // Đấu trường trùm
    arena(bossId) {
      if (this.gy > 11) { this.setGy(11); }
      this.run(4, { safe: true });
      this.sign('trum', this.x - 2, this.gy);
      this.checkpoint();
      this.run(3, { safe: true, noCoins: true });
      const ax = this.x, AW = 24, floor = 15;
      for (let k = 0; k < AW; k++) this.ground(ax + k, floor);
      for (let k = 4; k <= 7; k++) this.set(ax + k, 11, T.ONEWAY);
      for (let k = AW - 8; k <= AW - 5; k++) this.set(ax + k, 11, T.ONEWAY);
      for (let k = 10; k <= 13; k++) this.set(ax + k, 8, T.ONEWAY);
      for (let k = 0; k < 3; k++) for (let y = 0; y < R; y++) this.set(ax + AW + k, y, T.SOLID);
      this.x = ax + AW + 3;
      this.arenaInfo = { x0: ax, x1: ax + AW, floor };
      this.ent({ k: 'boss', id: bossId, tx: ax + AW - 5, ty: floor });
    }
  }

  // =================================================================
  //  TẠO MỘT MÀN
  // =================================================================
  const cache = {};
  NJ.taoMan = function (w, i) {
    const key = w + '-' + i;
    if (cache[key]) return cache[key];
    const d = NJ.doKho(w, i);
    const b = new Builder(w, i, d, 7919 * (w + 1) + 104729 * (i + 1) + 2024);
    const isBoss = i === NJ.MAN_MOI_TG - 1;
    const isBonus = i >= NJ.MAN_MOI_TG;
    const req = NJ.yeuCauCuon(w, i);
    const len = isBoss ? 70 + Math.round(40 * d) : Math.round(L(CB.DAI_MAN, d) * (isBonus ? 1.15 : 1));

    // Đoạn mở đầu
    b.run(8, { safe: true, noCoins: true });
    if (w === 0 && i === 0) b.sign('chay', 4, b.gy);
    if (i === 0 && w > 0) {
      const sk = NJ.KY_NANG[w - 1].id;
      b.sign(sk, b.x - 2, b.gy);
      if (w === 3) b.sign('bang', b.x - 6, b.gy);
      if (sk === 'dash') { b.crackWall(); b.dashGap(); }
      if (sk === 'wall') b.chimney(6);
      if (sk === 'bounce') b.bellGate();
      if (sk === 'shadow') b.shadowWall();
    }
    if (w === 0 && i === 0) b.tutorial();
    if (w === 0 && i === 1) { b.sign('loxo', b.x + 2, b.gy); b.springWall(); }
    b.lastCP = 0;

    // Vị trí 3 cuộn bí kíp
    const at = [0.22, 0.52, 0.8].map((f) => Math.round(len * f));
    let ns = 0;
    const cpGap = L(CB.KHOANG_CP, d);
    while (b.x < len) {
      if (ns < 3 && b.x >= at[ns]) { b.scroll(ns, req[ns]); ns++; continue; }
      if (b.x - b.lastCP >= cpGap) { b.checkpoint(); continue; }
      b.feature();
    }
    while (ns < 3) { b.scroll(ns, req[ns]); ns++; }

    // Đoạn kết
    if (isBoss) {
      b.arena(NJ.THE_GIOI[w].trum);
    } else {
      if (b.gy < 9) b.setGy(10);
      b.run(4, { safe: true });
      b.run(12, { safe: true, noIce: true, noCoins: true });
      b.ent({ k: 'goal', tx: b.x - 6, ty: b.gy });
      for (let k = 0; k < 2; k++) for (let y = 0; y < R; y++) b.set(b.x + k, y, T.SOLID);
      b.x += 2;
    }

    // Gộp các cột thành mảng ô (hàng × cột)
    const W = b.cols.length;
    const tiles = new Uint8Array(W * R);
    for (let x = 0; x < W; x++) for (let y = 0; y < R; y++) tiles[y * W + x] = b.cols[x][y];
    const par = Math.round(W * CB.GIAY_MOI_O + 10 + (isBoss ? 45 : 0));
    const lv = {
      id: key, w, i, d, W, H: R, tiles, ents: b.ents, req,
      start: { tx: 3, ty: firstGround(tiles, W, 3) },
      boss: isBoss ? NJ.THE_GIOI[w].trum : null, arena: b.arenaInfo || null,
      bridges: b.bridges, par, skills: b.skills,
      ten: isBonus ? 'Bí mật ' + (w + 1) : (w + 1) + '-' + (i + 1),
    };
    cache[key] = lv;
    return lv;
  };

  function firstGround(tiles, W, x) {
    for (let y = 0; y < R; y++) if (tiles[y * W + x] === T.SOLID) return y;
    return R - 1;
  }
})();
