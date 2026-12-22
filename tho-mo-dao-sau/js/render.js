/* =========================================================
   THỢ MỎ ĐÀO SÂU — VẼ THẾ GIỚI
   - Đất được vẽ sẵn theo từng "chunk" 8 hàng vào canvas phụ (cache),
     chỉ vẽ lại chunk nào vừa bị đào.
   - Ô đất kiểu khối giả 3D: mặt trước + mặt trên + mặt bên.
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM;
  const { T, BAL, LAYERS, MINERALS, World } = TM;
  const S = TM.Sprites;
  const TAU = Math.PI * 2;
  const CH = 8;              // số hàng mỗi chunk
  const DEPTH = 0.2;         // độ dày mặt trên (tính theo ô)
  const SKEW = 0.12;         // độ lệch mặt bên (giả phối cảnh)

  function R(canvas) {
    this.cv = canvas;
    this.ctx = canvas.getContext('2d');
    this.chunks = new Map();
    this.particles = [];
    this.texts = [];
    this.shake = 0;
    this.cam = { x: 16, y: 0 };
    this.t = 0;
    this.resize();
  }
  TM.Renderer = R;

  R.prototype.resize = function () {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = window.innerWidth, h = window.innerHeight;
    this.dpr = dpr; this.W = w; this.H = h;
    this.cv.width = Math.round(w * dpr); this.cv.height = Math.round(h * dpr);
    this.cv.style.width = w + 'px'; this.cv.style.height = h + 'px';
    // kích thước ô: điện thoại dọc thấy ~10 ô ngang, máy tính thấy nhiều hơn
    const minDim = Math.min(w, h);
    this.TS = Math.max(34, Math.min(72, Math.round(minDim / (w < h ? 9.5 : 9))));
    const res = Math.min(64, Math.round(this.TS * dpr));
    if (res !== this.res) { this.res = res; this.buildSprites(); this.chunks.clear(); }
    this.portrait = h > w;
  };

  /* ---------------- SPRITE Ô ĐẤT ---------------- */
  function noiseRng(seed) { let a = seed; return () => { a = (a * 1103515245 + 12345) & 0x7fffffff; return a / 0x7fffffff; }; }
  R.prototype.buildSprites = function () {
    const r = this.res;
    this.spr = {};
    const mk = (fn, n = 3) => { const out = []; for (let v = 0; v < n; v++) { const c = document.createElement('canvas'); c.width = c.height = r; fn(c.getContext('2d'), r, v); out.push(c); } return out; };
    // khối đá theo bảng màu [sáng, giữa, tối]
    const rock = (pal, speck) => (ctx, r, v) => {
      const g = ctx.createLinearGradient(0, 0, r, r);
      g.addColorStop(0, pal[0]); g.addColorStop(0.55, pal[1]); g.addColorStop(1, pal[2]);
      ctx.fillStyle = g; ctx.fillRect(0, 0, r, r);
      const rnd = noiseRng(v * 977 + pal[1].length * 13 + 7);
      for (let i = 0; i < 9; i++) {
        const x = rnd() * r, y = rnd() * r, s = r * (0.05 + rnd() * 0.1);
        ctx.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,0.13)' : 'rgba(255,255,255,0.1)';
        ctx.beginPath(); ctx.ellipse(x, y, s, s * 0.7, rnd() * 3, 0, TAU); ctx.fill();
      }
      if (speck) { for (let i = 0; i < 4; i++) { ctx.fillStyle = speck; ctx.fillRect(rnd() * r, rnd() * r, r * 0.05, r * 0.05); } }
      // vát cạnh: sáng trên-trái, tối dưới-phải
      ctx.fillStyle = 'rgba(255,255,255,0.18)'; ctx.fillRect(0, 0, r, r * 0.06); ctx.fillRect(0, 0, r * 0.06, r);
      ctx.fillStyle = 'rgba(0,0,0,0.22)'; ctx.fillRect(0, r * 0.93, r, r * 0.07); ctx.fillRect(r * 0.93, 0, r * 0.07, r);
    };
    const L = LAYERS;
    this.spr[T.DIRT] = mk(rock(L[0].rock));
    this.spr[T.GRASS] = this.spr[T.DIRT];
    this.spr[T.CLAY] = mk(rock(L[0].rock2, 'rgba(255,220,180,0.25)'));
    this.spr[T.STONE] = mk(rock(L[1].rock));
    this.spr[T.CRYS] = mk(rock(L[2].rock, 'rgba(230,200,255,0.6)'));
    this.spr[T.BASALT] = mk(rock(L[3].rock, 'rgba(255,140,60,0.55)'));
    this.spr[T.CORE] = mk(rock(L[4].rock, 'rgba(160,255,250,0.6)'));
    this.spr[T.BEDROCK] = mk(rock(['#3a3448', '#26212f', '#15121b']), 1);
    this.spr[T.SEAL] = mk((ctx, r) => {
      rock(['#6b5a9a', '#45386e', '#2a2048'])(ctx, r, 0);
      ctx.strokeStyle = 'rgba(255,215,100,0.8)'; ctx.lineWidth = r * 0.06;
      ctx.beginPath(); ctx.arc(r / 2, r / 2, r * 0.22, 0, TAU); ctx.moveTo(r / 2, r * 0.15); ctx.lineTo(r / 2, r * 0.85); ctx.moveTo(r * 0.15, r / 2); ctx.lineTo(r * 0.85, r / 2); ctx.stroke();
    }, 1);
  };
  R.prototype.baseRock = function (y) {
    const l = Math.max(0, Math.min(4, Math.floor(y / BAL.LAYER_ROWS)));
    if (l === 0) return y < 50 ? T.DIRT : T.CLAY;
    return TM.LAYER_ROCK[l];
  };
  R.prototype.topColor = function (t, y) {
    if (t === T.GRASS) return '#7bd651';
    const l = Math.max(0, Math.min(4, Math.floor(y / BAL.LAYER_ROWS)));
    if (t === T.BEDROCK) return '#4a4458';
    if (t === T.SEAL) return '#8b78c4';
    const pal = (t === T.CLAY) ? LAYERS[0].rock2 : LAYERS[l].rock;
    return S.lighten(pal[0], 0.25);
  };
  R.prototype.sideColor = function (t, y) {
    const l = Math.max(0, Math.min(4, Math.floor(y / BAL.LAYER_ROWS)));
    if (t === T.BEDROCK) return '#100d15';
    if (t === T.SEAL) return '#221a3a';
    const pal = (t === T.CLAY) ? LAYERS[0].rock2 : LAYERS[l].rock;
    return S.darken(pal[2], 0.3);
  };
  const isBlock = t => t !== T.EMPTY && t !== T.LAVA && t !== T.CHEST && t !== T.BOULDER && !(t >= T.NUG && t < T.NUG + 20);

  /* ---------------- VẼ 1 CHUNK VÀO CANVAS PHỤ ---------------- */
  R.prototype.renderChunk = function (world, ci) {
    const r = this.res, W = world.W;
    const top = Math.ceil(r * DEPTH) + 2, side = Math.ceil(r * SKEW) + 2;
    let c = this.chunks.get(ci);
    if (!c) { c = { cv: document.createElement('canvas') }; c.cv.width = W * r + side; c.cv.height = CH * r + top; this.chunks.set(ci, c); }
    c.top = top;
    const ctx = c.cv.getContext('2d');
    ctx.clearRect(0, 0, c.cv.width, c.cv.height);
    const y0 = ci * CH;
    const d = r * DEPTH, sk = r * SKEW;
    const solidish = (x, y) => y < 0 ? false : isBlock(world.get(x, y));
    // lượt 0: bóng tối góc trong hang (ambient occlusion)
    for (let y = y0; y < y0 + CH; y++) for (let x = 0; x < W; x++) {
      const t = world.get(x, y);
      if (isBlock(t)) continue;
      const px = x * r, py = (y - y0) * r + top;
      if (t === T.LAVA) {
        const g = ctx.createLinearGradient(0, py, 0, py + r);
        g.addColorStop(0, '#ffdd55'); g.addColorStop(0.4, '#ff7a1a'); g.addColorStop(1, '#c02000');
        ctx.fillStyle = g; ctx.fillRect(px, py + r * 0.25, r, r * 0.75);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      if (solidish(x, y - 1)) { const g = ctx.createLinearGradient(0, py, 0, py + r * 0.45); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, r, r * 0.45); }
      if (solidish(x - 1, y)) { const g = ctx.createLinearGradient(px, 0, px + r * 0.35, 0); g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px, py, r * 0.35, r); }
      if (solidish(x + 1, y)) { const g = ctx.createLinearGradient(px + r, 0, px + r * 0.7, 0); g.addColorStop(0, 'rgba(0,0,0,0.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(px + r * 0.7, py, r * 0.3, r); }
    }
    // lượt 1: mặt trên + mặt bên của khối
    for (let y = y0; y < y0 + CH; y++) for (let x = 0; x < W; x++) {
      const t = world.get(x, y);
      if (!isBlock(t)) continue;
      const px = x * r, py = (y - y0) * r + top;
      if (!solidish(x, y - 1)) {
        ctx.fillStyle = this.topColor(t, y);
        ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px + r, py); ctx.lineTo(px + r + sk, py - d); ctx.lineTo(px + sk, py - d); ctx.closePath(); ctx.fill();
        if (t === T.GRASS) { ctx.fillStyle = '#5ab83a'; for (let i = 0; i < 5; i++) { const gx = px + (i + 0.5) * r / 5; ctx.beginPath(); ctx.moveTo(gx - r * 0.05, py); ctx.lineTo(gx + sk * 0.5, py - d - r * 0.1 * ((x + i) % 3)); ctx.lineTo(gx + r * 0.05, py); ctx.fill(); } }
      }
      if (!solidish(x + 1, y)) {
        ctx.fillStyle = this.sideColor(t, y);
        ctx.beginPath(); ctx.moveTo(px + r, py); ctx.lineTo(px + r + sk, py - d); ctx.lineTo(px + r + sk, py + r - d); ctx.lineTo(px + r, py + r); ctx.closePath(); ctx.fill();
      }
    }
    // lượt 2: mặt trước
    for (let y = y0; y < y0 + CH; y++) for (let x = 0; x < W; x++) {
      const t = world.get(x, y);
      const px = x * r, py = (y - y0) * r + top;
      const v = (x * 7 + y * 13) % 3;
      if (t === T.CHEST) { this.drawChest(ctx, px + r / 2, py + r / 2, r); continue; }
      if (t === T.BOULDER) { this.drawBoulder(ctx, px + r / 2, py + r / 2, r, y); continue; }
      if (!isBlock(t)) continue;
      let base = t;
      if (t >= T.ORE && t < T.ORE + 20) base = this.baseRock(y);
      if (t === T.GAS) base = this.baseRock(y);
      const sp = this.spr[base] || this.spr[T.DIRT];
      ctx.drawImage(sp[v % sp.length], px, py, r, r);
      if (t === T.GRASS) { ctx.fillStyle = '#6cc845'; ctx.fillRect(px, py, r, r * 0.16); ctx.fillStyle = '#4fa830'; for (let i = 0; i < 4; i++) ctx.beginPath(), ctx.arc(px + (i + 0.5) * r / 4, py + r * 0.16, r * 0.08, 0, Math.PI), ctx.fill(); }
      if (t >= T.ORE && t < T.ORE + 20) {
        ctx.save(); ctx.translate(px + r / 2, py + r / 2); S.gem(ctx, t - T.ORE, r, 0); ctx.restore();
      }
      if (t === T.GAS) {
        for (let i = 0; i < 4; i++) { const bx = px + r * (0.2 + ((i * 37 + x * 11) % 60) / 100), by = py + r * (0.25 + ((i * 53 + y * 7) % 55) / 100); S.ball(ctx, bx, by, r * (0.07 + (i % 2) * 0.04), '#d59cff', '#7a2fc0'); }
      }
    }
    c.dirty = false;
    return c;
  };
  R.prototype.drawChest = function (ctx, x, y, r) {
    S.shadow(ctx, x, y + r * 0.42, r * 0.45, 0.4);
    S.rr(ctx, x - r * 0.4, y - r * 0.1, r * 0.8, r * 0.5, r * 0.06);
    const g = ctx.createLinearGradient(0, y - r * 0.1, 0, y + r * 0.4); g.addColorStop(0, '#c9822f'); g.addColorStop(1, '#7a4416');
    ctx.fillStyle = g; ctx.fill(); S.outline(ctx, r * 0.03);
    ctx.beginPath(); ctx.moveTo(x - r * 0.4, y - r * 0.1); ctx.quadraticCurveTo(x, y - r * 0.55, x + r * 0.4, y - r * 0.1); ctx.closePath();
    const g2 = ctx.createLinearGradient(0, y - r * 0.45, 0, y - r * 0.1); g2.addColorStop(0, '#e8a04a'); g2.addColorStop(1, '#a35a1e');
    ctx.fillStyle = g2; ctx.fill(); S.outline(ctx, r * 0.03);
    ctx.fillStyle = '#ffd34a'; ctx.fillRect(x - r * 0.42, y - r * 0.12, r * 0.84, r * 0.07); ctx.fillRect(x - r * 0.05, y - r * 0.4, r * 0.1, r * 0.8);
    S.ball(ctx, x, y + r * 0.05, r * 0.08, '#fff3a0', '#c08a00');
  };
  R.prototype.drawBoulder = function (ctx, x, y, r, yy) {
    const l = Math.max(0, Math.min(4, Math.floor(yy / BAL.LAYER_ROWS)));
    const pal = LAYERS[l].rock;
    S.shadow(ctx, x, y + r * 0.44, r * 0.45, 0.45);
    S.ball(ctx, x, y + r * 0.02, r * 0.46, S.lighten(pal[1], 0.1), S.darken(pal[2], 0.3));
    ctx.beginPath(); ctx.arc(x, y + r * 0.02, r * 0.46, 0, TAU); S.outline(ctx, r * 0.03);
    ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = r * 0.03;
    ctx.beginPath(); ctx.moveTo(x - r * 0.2, y - r * 0.2); ctx.lineTo(x - r * 0.05, y); ctx.lineTo(x - r * 0.15, y + r * 0.2); ctx.stroke();
  };

  /* ---------------- KHUNG HÌNH ---------------- */
  R.prototype.draw = function (g, dt) {
    const ctx = this.ctx, W = this.W, H = this.H, p = g.p;
    this.t += dt;
    this.g = g;
    // camera đi theo xe (điện thoại dọc: xe ở cao hơn để không bị nút che)
    this.camFy = this.portrait ? 0.4 : 0.47;
    // khi đánh trùm: thu nhỏ để thấy cả bé lẫn trùm
    let zt = 1;
    if (g.boss) {
      const need = Math.abs(g.boss.x - p.x) + 5;
      zt = Math.min(W / this.TS / need, H * 0.92 / (12 * this.TS));
      zt = Math.max(0.55, Math.min(1, zt));
    }
    if (this.titleMode) zt = this.portrait ? 0.8 : 0.9;
    this.z = (this.z || 1) + (zt - (this.z || 1)) * Math.min(1, dt * 3);
    const TS = this.TS * this.z;
    this.TSe = TS;
    const halfW = W / 2 / TS;
    let tx = p.x, ty = p.y;
    if (g.boss) { const a = g.arena(g.boss.l); tx = (p.x * 2 + g.boss.x) / 3; ty = (a.y0 + a.y1) / 2 + 0.3; }
    if (this.titleMode) { tx = 16; ty = this.portrait ? -1.2 : -0.6; }
    if (BAL.W > W / TS) tx = Math.max(halfW, Math.min(BAL.W - halfW, tx)); else tx = BAL.W / 2;
    const k = Math.min(1, dt * 6);
    this.cam.x += (tx - this.cam.x) * k; this.cam.y += (ty - this.cam.y) * Math.min(1, dt * 8);
    if (Math.abs(ty - this.cam.y) > 12 || !this.camInit) { this.cam.y = ty; this.cam.x = tx; this.camInit = true; }
    this.shake = Math.max(0, this.shake - dt * 2.5);
    this.hurtFlash = Math.max(0, (this.hurtFlash || 0) - dt * 1.6);
    const sx = (Math.random() - 0.5) * this.shake * TS * 0.22, sy = (Math.random() - 0.5) * this.shake * TS * 0.22;

    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.save(); ctx.translate(sx, sy);
    const ox = W / 2 - this.cam.x * TS, oy = H * this.camFy - this.cam.y * TS;
    this.ox = ox; this.oy = oy;
    this.drawBackground(g, ox, oy, TS);
    if (oy > -TS * 2) this.drawTown(g, ctx, ox, oy, TS);
    this.drawTerrain(g, ctx, ox, oy, TS);
    this.drawDecor(g, ctx, ox, oy, TS);
    this.drawObjects(g, ctx, ox, oy, TS, dt);
    this.drawParticles(ctx, ox, oy, TS, dt);
    ctx.restore();
    this.drawLight(g, ctx, ox + sx, oy + sy, TS);
    this.drawGlows(g, ctx, ox + sx, oy + sy, TS);
    this.drawMotes(g, ctx, dt, TS);
    this.drawTexts(ctx, ox + sx, oy + sy, TS, dt);
    this.drawVignette(ctx);
  };

  /* ---------------- NỀN: TRỜI + LỚP THỊ SAI DƯỚI LÒNG ĐẤT ---------------- */
  // Mỗi tầng một tấm nền vách hang vẽ sẵn (lặp liền mạch), cuộn chậm hơn đất => cảm giác sâu
  R.prototype.bgPattern = function (l) {
    this.bgs = this.bgs || [];
    if (this.bgs[l]) return this.bgs[l];
    const N = 320, c = document.createElement('canvas'); c.width = c.height = N;
    const x = c.getContext('2d'), L = LAYERS[l];
    const rnd = noiseRng(l * 7919 + 17);
    const gr = x.createLinearGradient(0, 0, 0, N); gr.addColorStop(0, L.bg[0]); gr.addColorStop(1, L.bg[1]);
    x.fillStyle = gr; x.fillRect(0, 0, N, N);
    const wrap = (fn) => { for (const dx of [-N, 0, N]) for (const dy of [-N, 0, N]) { x.save(); x.translate(dx, dy); fn(); x.restore(); } };
    // đá cuội trên vách
    for (let i = 0; i < 46; i++) {
      const px = rnd() * N, py = rnd() * N, r = 10 + rnd() * 26, rot = rnd() * 3;
      wrap(() => {
        const g = x.createRadialGradient(px - r * 0.3, py - r * 0.35, r * 0.1, px, py, r);
        g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.6, 'rgba(255,255,255,0.03)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
        x.fillStyle = g; x.beginPath(); x.ellipse(px, py, r, r * 0.72, rot, 0, TAU); x.fill();
      });
    }
    // chi tiết riêng từng tầng
    for (let i = 0; i < 14; i++) {
      const px = rnd() * N, py = rnd() * N, s = 0.6 + rnd() * 0.8;
      wrap(() => {
        if (l === 0) { // rễ cây
          x.strokeStyle = 'rgba(120,70,30,0.55)'; x.lineWidth = 3 * s; x.lineCap = 'round';
          x.beginPath(); x.moveTo(px, py); x.bezierCurveTo(px + 20 * s, py + 15, px - 10, py + 30 * s, px + 12, py + 50 * s); x.stroke();
          x.lineWidth = 1.5 * s; x.beginPath(); x.moveTo(px + 6, py + 20 * s); x.lineTo(px + 22 * s, py + 26 * s); x.stroke();
        } else if (l === 1) { // thạch nhũ
          x.fillStyle = 'rgba(190,205,225,0.16)';
          x.beginPath(); x.moveTo(px - 9 * s, py); x.lineTo(px, py + 34 * s); x.lineTo(px + 9 * s, py); x.fill();
          x.fillStyle = 'rgba(140,200,255,0.25)'; x.beginPath(); x.arc(px, py + 38 * s, 2.5 * s, 0, TAU); x.fill();
        } else if (l === 2) { // pha lê phát sáng
          for (let k = 0; k < 3; k++) {
            x.save(); x.translate(px + k * 7 * s, py); x.rotate((k - 1) * 0.35);
            const g = x.createLinearGradient(-5, 0, 5, 0); g.addColorStop(0, 'rgba(230,190,255,0.5)'); g.addColorStop(1, 'rgba(140,80,230,0.35)');
            x.fillStyle = g; x.beginPath(); x.moveTo(-5 * s, 0); x.lineTo(0, -22 * s * (1 + k % 2)); x.lineTo(5 * s, 0); x.fill(); x.restore();
          }
        } else if (l === 3) { // khe dung nham
          x.strokeStyle = 'rgba(255,120,40,0.55)'; x.lineWidth = 2.5 * s; x.shadowColor = '#ff6a00'; x.shadowBlur = 8;
          x.beginPath(); x.moveTo(px, py); x.lineTo(px + 14 * s, py + 10 * s); x.lineTo(px + 8 * s, py + 24 * s); x.lineTo(px + 22 * s, py + 34 * s); x.stroke(); x.shadowBlur = 0;
        } else { // mạch ngọc xanh
          x.strokeStyle = 'rgba(120,255,240,0.4)'; x.lineWidth = 2 * s; x.shadowColor = '#7ffcff'; x.shadowBlur = 6;
          x.beginPath(); x.arc(px, py, 14 * s, rnd() * 3, rnd() * 3 + 2); x.stroke(); x.shadowBlur = 0;
          x.fillStyle = 'rgba(180,255,250,0.5)'; x.beginPath(); x.arc(px + 10, py - 6, 2.5 * s, 0, TAU); x.fill();
        }
      });
    }
    // phủ tối để nền lùi ra xa
    x.fillStyle = 'rgba(0,0,0,0.28)'; x.fillRect(0, 0, N, N);
    this.bgs[l] = c;
    return c;
  };

  R.prototype.drawBackground = function (g, ox, oy, TS) {
    const ctx = this.ctx, W = this.W, H = this.H;
    const groundY = oy; // y màn hình của mặt đất (hàng 0)
    // dưới lòng đất: vẽ nền từng tầng trong vùng của nó, thị sai 0.55
    const par = 0.55;
    for (let l = 0; l < BAL.LAYERS; l++) {
      const top = oy + l * BAL.LAYER_ROWS * TS, bot = oy + (l + 1) * BAL.LAYER_ROWS * TS;
      if (bot < 0 || top > H) continue;
      const pat = this.bgPattern(l);
      const sc = TS / 44, N = pat.width * sc;
      const y0 = Math.max(0, top), y1 = Math.min(H, bot);
      ctx.save(); ctx.beginPath(); ctx.rect(0, y0, W, y1 - y0); ctx.clip();
      const offX = ((-this.cam.x * TS * par) % N + N) % N - N, offY = ((-this.cam.y * TS * par) % N + N) % N - N;
      for (let yy = offY; yy < H; yy += N) for (let xx = offX; xx < W; xx += N) ctx.drawImage(pat, xx, yy, N + 1, N + 1);
      ctx.restore();
    }
    if (groundY > 0) this.drawSky(ctx, W, Math.min(H, groundY), TS);
  };

  R.prototype.drawSky = function (ctx, W, h, TS) {
    const t = this.t;
    const gr = ctx.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, '#3aa6ff'); gr.addColorStop(0.6, '#8fd3ff'); gr.addColorStop(1, '#e3f6ff');
    ctx.fillStyle = gr; ctx.fillRect(0, 0, W, h);
    // mặt trời có quầng sáng
    const sx = W * 0.82 - this.cam.x * TS * 0.05, sy = Math.max(TS * 1.4, h - TS * 6.5);
    const sg = ctx.createRadialGradient(sx, sy, 0, sx, sy, TS * 2.6);
    sg.addColorStop(0, 'rgba(255,255,220,1)'); sg.addColorStop(0.25, 'rgba(255,240,150,0.95)'); sg.addColorStop(0.4, 'rgba(255,230,120,0.35)'); sg.addColorStop(1, 'rgba(255,230,120,0)');
    ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(sx, sy, TS * 2.6, 0, TAU); ctx.fill();
    // mây trôi (thị sai 0.15)
    for (let i = 0; i < 6; i++) {
      const cx = ((i * 260 + t * (8 + i * 3) - this.cam.x * TS * 0.15) % (W + 400) + W + 400) % (W + 400) - 200;
      const cy = h - TS * (4.5 + (i % 3) * 1.6) - TS * 1.5;
      cloud(ctx, cx, cy, TS / 60 * (0.7 + (i % 3) * 0.25));
    }
    // núi xa và đồi gần (thị sai)
    hills(ctx, W, h - TS * 0.1, TS * 3.4, this.cam.x * TS * 0.2, '#8fb8e8', '#7aa5dc', 0.012, 7);
    hills(ctx, W, h - TS * 0.1, TS * 2.0, this.cam.x * TS * 0.4, '#7fcf6a', '#5fb34c', 0.02, 3);
  };
  function cloud(ctx, x, y, s) {
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.beginPath();
    ctx.arc(x, y, 34 * s, 0, TAU); ctx.arc(x + 38 * s, y - 14 * s, 42 * s, 0, TAU); ctx.arc(x + 80 * s, y, 32 * s, 0, TAU);
    ctx.rect(x, y - 2 * s, 80 * s, 34 * s); ctx.fill();
    ctx.fillStyle = 'rgba(190,215,240,0.6)'; ctx.fillRect(x - 10 * s, y + 22 * s, 100 * s, 10 * s);
  }
  function hills(ctx, W, base, amp, off, c1, c2, freq, seed) {
    const g = ctx.createLinearGradient(0, base - amp, 0, base);
    g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(0, base);
    for (let x = 0; x <= W + 10; x += 10) {
      const u = (x + off) * freq;
      const y = base - amp * (0.55 + 0.3 * Math.sin(u + seed) + 0.15 * Math.sin(u * 2.7 + seed * 2));
      ctx.lineTo(x, y);
    }
    ctx.lineTo(W, base); ctx.closePath(); ctx.fill();
  }

  /* ---------------- LÀNG TRÊN MẶT ĐẤT ---------------- */
  R.prototype.drawTown = function (g, ctx, ox, oy, TS) {
    const t = this.t;
    const gy = oy - TS * DEPTH; // mặt cỏ
    const X = x => ox + x * TS;
    // cây
    for (const [x, s] of [[1.6, 1.1], [8.4, 0.9], [13.2, 0.8], [20.2, 1.0], [27.5, 1.2], [29.6, 0.8]]) tree(ctx, X(x), gy, TS * s, t + x);
    // CỬA HÀNG
    house(ctx, X(2.6), gy, 4.4 * TS, 2.4 * TS, '#ffe3b0', '#d9534f', TS, { awning: true, sign: '🏪 CỬA HÀNG' });
    // TRẠM XĂNG
    ctx.save();
    const fx = X(9.6), fw = 3 * TS;
    S.rr(ctx, fx, gy - 2.1 * TS, fw, 0.35 * TS, TS * 0.08); ctx.fillStyle = '#3d7be2'; ctx.fill(); S.outline(ctx, TS * 0.03);
    ctx.fillStyle = '#e8eef8'; ctx.fillRect(fx + TS * 0.2, gy - 1.75 * TS, TS * 0.18, 1.75 * TS); ctx.fillRect(fx + fw - TS * 0.38, gy - 1.75 * TS, TS * 0.18, 1.75 * TS);
    S.rr(ctx, fx + TS * 1.0, gy - 1.2 * TS, TS * 0.8, 1.2 * TS, TS * 0.12);
    const pg = ctx.createLinearGradient(fx + TS, 0, fx + 1.8 * TS, 0); pg.addColorStop(0, '#ff6b6b'); pg.addColorStop(1, '#c43a3a');
    ctx.fillStyle = pg; ctx.fill(); S.outline(ctx, TS * 0.03);
    ctx.fillStyle = '#fff'; S.rr(ctx, fx + TS * 1.15, gy - 1.05 * TS, TS * 0.5, TS * 0.32, TS * 0.06); ctx.fill();
    ctx.fillStyle = '#333'; ctx.font = `900 ${TS * 0.22}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('⛽', fx + TS * 1.4, gy - 0.82 * TS);
    ctx.fillStyle = '#fff'; ctx.font = `900 ${TS * 0.24}px system-ui`; ctx.fillText('XĂNG', fx + fw / 2, gy - 1.85 * TS);
    ctx.restore();
    // THÁP GIẾNG MỎ (thang máy) — có bánh xe quay
    const ex = X(14.3), ew = 4.4 * TS;
    ctx.save();
    ctx.strokeStyle = '#8a5a2b'; ctx.lineWidth = TS * 0.16; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(ex + TS * 0.4, gy); ctx.lineTo(ex + ew / 2, gy - 3.2 * TS); ctx.lineTo(ex + ew - TS * 0.4, gy);
    ctx.moveTo(ex + TS * 0.9, gy - 1.2 * TS); ctx.lineTo(ex + ew - TS * 0.9, gy - 1.2 * TS);
    ctx.moveTo(ex + TS * 1.3, gy - 2.2 * TS); ctx.lineTo(ex + ew - TS * 1.3, gy - 2.2 * TS); ctx.stroke();
    ctx.strokeStyle = '#c98a4a'; ctx.lineWidth = TS * 0.06;
    ctx.beginPath(); ctx.moveTo(ex + TS * 0.4, gy); ctx.lineTo(ex + ew / 2, gy - 3.2 * TS); ctx.stroke();
    const wx = ex + ew / 2, wy = gy - 3.2 * TS;
    ctx.translate(wx, wy); ctx.rotate(t * 1.5);
    ctx.strokeStyle = '#5a5f6b'; ctx.lineWidth = TS * 0.08;
    ctx.beginPath(); ctx.arc(0, 0, TS * 0.5, 0, TAU); ctx.stroke();
    for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 4); ctx.beginPath(); ctx.moveTo(-TS * 0.5, 0); ctx.lineTo(TS * 0.5, 0); ctx.stroke(); }
    ctx.restore();
    S.ball(ctx, wx, wy, TS * 0.12, '#ffd34a', '#a87000');
    ctx.strokeStyle = 'rgba(60,40,20,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(wx + TS * 0.5, wy); ctx.lineTo(wx + TS * 0.5, gy - TS * 0.2); ctx.stroke();
    // NHÀ BÉ
    house(ctx, X(21.6), gy, 4 * TS, 2.2 * TS, '#ffe6f2', '#9b5de5', TS, { chimney: true, round: true, sign: '🏠 NHÀ BÉ' });
    // khói ống khói
    for (let i = 0; i < 4; i++) {
      const k = ((t * 0.4 + i / 4) % 1);
      ctx.fillStyle = `rgba(255,255,255,${0.55 * (1 - k)})`;
      ctx.beginPath(); ctx.arc(X(24.8) + Math.sin(k * 6 + i) * TS * 0.2, gy - 3.3 * TS - k * TS * 1.8, TS * (0.15 + k * 0.3), 0, TAU); ctx.fill();
    }
    // hàng rào + hoa
    ctx.fillStyle = '#fff4dc';
    for (let x = 26.2; x < 30.8; x += 0.45) { S.rr(ctx, X(x), gy - TS * 0.55, TS * 0.14, TS * 0.55, TS * 0.05); ctx.fill(); }
    ctx.fillRect(X(26.2), gy - TS * 0.42, TS * 4.6, TS * 0.08);
    for (const [x, c] of [[1.1, '#ff6b8b'], [7.4, '#ffd23f'], [8.0, '#ff9de0'], [12.9, '#ff6b8b'], [19.4, '#ffd23f'], [20.9, '#b06cff'], [26.6, '#ff6b8b'], [28.1, '#ffd23f']]) flower(ctx, X(x), gy, TS * 0.5, c, t);
  };
  function tree(ctx, x, gy, s, t) {
    S.shadow(ctx, x, gy, s * 0.7, 0.25);
    ctx.fillStyle = '#8a5a2b'; S.rr(ctx, x - s * 0.12, gy - s * 1.2, s * 0.24, s * 1.2, s * 0.06); ctx.fill();
    const sw = Math.sin(t * 1.3) * s * 0.03;
    S.ball(ctx, x - s * 0.35 + sw, gy - s * 1.35, s * 0.45, '#6fd65a', '#2f8a2a');
    S.ball(ctx, x + s * 0.35 + sw, gy - s * 1.4, s * 0.42, '#6fd65a', '#2f8a2a');
    S.ball(ctx, x + sw, gy - s * 1.85, s * 0.55, '#86e46e', '#3a9a30');
    ctx.fillStyle = '#ff6b6b'; for (const [dx, dy] of [[-0.3, -1.5], [0.2, -1.95], [0.4, -1.3]]) { ctx.beginPath(); ctx.arc(x + dx * s + sw, gy + dy * s, s * 0.07, 0, TAU); ctx.fill(); }
  }
  function flower(ctx, x, gy, s, c, t) {
    const sw = Math.sin(t * 2 + x) * s * 0.08;
    ctx.strokeStyle = '#3a9a30'; ctx.lineWidth = s * 0.08; ctx.beginPath(); ctx.moveTo(x, gy); ctx.lineTo(x + sw, gy - s * 0.6); ctx.stroke();
    ctx.fillStyle = c; for (let i = 0; i < 5; i++) { const a = i * TAU / 5; ctx.beginPath(); ctx.arc(x + sw + Math.cos(a) * s * 0.13, gy - s * 0.6 + Math.sin(a) * s * 0.13, s * 0.1, 0, TAU); ctx.fill(); }
    ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(x + sw, gy - s * 0.6, s * 0.07, 0, TAU); ctx.fill();
  }
  function house(ctx, x, gy, w, h, wall, roof, TS, o) {
    S.shadow(ctx, x + w / 2, gy, w * 0.6, 0.25);
    // tường có gradient + mặt bên tối (giả 3D)
    ctx.fillStyle = S.darken(wall, 0.25);
    ctx.beginPath(); ctx.moveTo(x + w, gy); ctx.lineTo(x + w + TS * 0.3, gy - TS * 0.25); ctx.lineTo(x + w + TS * 0.3, gy - h - TS * 0.25); ctx.lineTo(x + w, gy - h); ctx.fill();
    const g = ctx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, wall); g.addColorStop(1, S.darken(wall, 0.08));
    ctx.fillStyle = g; ctx.fillRect(x, gy - h, w, h);
    ctx.strokeStyle = 'rgba(60,30,10,0.35)'; ctx.lineWidth = 2; ctx.strokeRect(x, gy - h, w, h);
    // mái
    ctx.beginPath(); ctx.moveTo(x - TS * 0.3, gy - h); ctx.lineTo(x + w / 2, gy - h - TS * 1.1); ctx.lineTo(x + w + TS * 0.3, gy - h); ctx.closePath();
    const rg = ctx.createLinearGradient(0, gy - h - TS, 0, gy - h); rg.addColorStop(0, S.lighten(roof, 0.25)); rg.addColorStop(1, S.darken(roof, 0.15));
    ctx.fillStyle = rg; ctx.fill(); S.outline(ctx, TS * 0.04);
    ctx.strokeStyle = 'rgba(0,0,0,0.15)'; ctx.lineWidth = TS * 0.03;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x - TS * 0.3 + i * (w / 2 + TS * 0.3) / 4, gy - h - i * TS * 1.1 / 4); ctx.lineTo(x + w + TS * 0.3 - i * (w / 2 + TS * 0.3) / 4, gy - h - i * TS * 1.1 / 4); ctx.stroke(); }
    if (o.chimney) { ctx.fillStyle = '#b5523a'; ctx.fillRect(x + w * 0.75, gy - h - TS * 1.0, TS * 0.35, TS * 0.6); }
    // cửa
    S.rr(ctx, x + w / 2 - TS * 0.35, gy - TS * 1.15, TS * 0.7, TS * 1.15, TS * 0.3); ctx.fillStyle = '#8a4f22'; ctx.fill(); S.outline(ctx, TS * 0.03);
    S.ball(ctx, x + w / 2 + TS * 0.18, gy - TS * 0.55, TS * 0.06, '#ffd34a', '#a87000');
    // cửa sổ sáng ấm
    for (const wx of [x + TS * 0.35, x + w - TS * 1.05]) {
      if (o.round) { ctx.beginPath(); ctx.arc(wx + TS * 0.35, gy - h + TS * 0.75, TS * 0.33, 0, TAU); }
      else S.rr(ctx, wx, gy - h + TS * 0.45, TS * 0.7, TS * 0.6, TS * 0.08);
      const wg = ctx.createLinearGradient(0, gy - h + TS * 0.4, 0, gy - h + TS * 1.1); wg.addColorStop(0, '#fff8c8'); wg.addColorStop(1, '#ffc94a');
      ctx.fillStyle = wg; ctx.fill(); ctx.lineWidth = TS * 0.06; ctx.strokeStyle = '#fff'; ctx.stroke();
    }
    if (o.awning) {
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? '#fff' : '#ff5d5d';
        const ax = x - TS * 0.15 + i * (w + TS * 0.3) / 8;
        ctx.beginPath(); ctx.moveTo(ax, gy - h + TS * 0.05); ctx.lineTo(ax + (w + TS * 0.3) / 8, gy - h + TS * 0.05); ctx.lineTo(ax + (w + TS * 0.3) / 8, gy - h + TS * 0.35);
        ctx.arc(ax + (w + TS * 0.3) / 16, gy - h + TS * 0.35, (w + TS * 0.3) / 16, 0, Math.PI); ctx.fill();
      }
    }
    if (o.sign) {
      S.rr(ctx, x + w / 2 - TS * 1.15, gy - h - TS * 0.55, TS * 2.3, TS * 0.48, TS * 0.12);
      ctx.fillStyle = '#fff6dc'; ctx.fill(); S.outline(ctx, TS * 0.03);
      ctx.fillStyle = '#6a3000'; ctx.font = `900 ${TS * 0.24}px system-ui, sans-serif`; ctx.textAlign = 'center';
      ctx.fillText(o.sign, x + w / 2, gy - h - TS * 0.22);
    }
  }

  /* ---------------- ĐẤT ---------------- */
  R.prototype.drawTerrain = function (g, ctx, ox, oy, TS) {
    const w = g.world;
    for (const ci of w.dirty) { if (this.chunks.has(ci)) this.chunks.get(ci).dirty = true; }
    w.dirty.clear();
    const y0 = Math.floor((-oy) / TS) - 1, y1 = Math.ceil((this.H - oy) / TS) + 1;
    this.vy0 = y0; this.vy1 = y1;
    const c0 = Math.max(0, Math.floor(y0 / CH)), c1 = Math.min(Math.floor((w.H - 1) / CH), Math.floor(y1 / CH));
    const scale = TS / this.res;
    let built = 0;
    for (let ci = c0; ci <= c1; ci++) {
      let c = this.chunks.get(ci);
      if (!c || c.dirty) { if (built > 3 && c) { /* để khung sau */ } else { c = this.renderChunk(w, ci); built++; } }
      c.used = this.t;
      ctx.drawImage(c.cv, ox, oy + ci * CH * TS - c.top * scale, c.cv.width * scale, c.cv.height * scale);
    }
    // giữ tối đa ~12 chunk trong bộ nhớ (mỗi chunk vài MB)
    if (this.chunks.size > 12) for (const [k, c] of this.chunks) if (this.t - c.used > 1) this.chunks.delete(k);
    // vết nứt khi đang đào
    const d = g.p.dig;
    if (d) {
      const k = d.t / d.dur, px = ox + d.tx * TS, py = oy + d.ty * TS;
      ctx.strokeStyle = 'rgba(20,10,0,0.75)'; ctx.lineWidth = Math.max(1.5, TS * 0.045); ctx.lineCap = 'round';
      ctx.beginPath();
      const n = 2 + Math.floor(k * 6);
      for (let i = 0; i < n; i++) { const a = i * 2.4 + d.tx; ctx.moveTo(px + TS / 2, py + TS / 2); ctx.lineTo(px + TS / 2 + Math.cos(a) * TS * 0.25 * k, py + TS / 2 + Math.sin(a) * TS * 0.25 * k); ctx.lineTo(px + TS / 2 + Math.cos(a + 0.4) * TS * 0.48 * k, py + TS / 2 + Math.sin(a + 0.4) * TS * 0.48 * k); }
      ctx.stroke();
    }
    // cục quặng rơi (nhấp nhô) — chỉ quét vùng nhìn thấy
    const vy0 = Math.max(0, y0), vy1 = Math.min(w.H - 1, y1);
    for (let y = vy0; y <= vy1; y++) for (let x = 0; x < w.W; x++) {
      const t = w.tiles[y * w.W + x];
      if (t >= T.NUG && t < T.NUG + 20) {
        const bx = ox + (x + 0.5) * TS, by = oy + (y + 0.62) * TS + Math.sin(this.t * 3 + x) * TS * 0.06;
        S.shadow(ctx, bx, oy + (y + 0.98) * TS, TS * 0.3, 0.35);
        ctx.save(); ctx.translate(bx, by); S.gem(ctx, t - T.NUG, TS * 0.85, this.t); ctx.restore();
      }
    }
    // đá tảng sắp rơi: chấm than + bụi
    for (const b of g.pending) {
      const px = ox + (b.tx + 0.5) * TS + Math.sin(this.t * 60) * TS * 0.04, py = oy + (b.ty + 0.5) * TS;
      ctx.fillStyle = '#ffde59'; ctx.font = `900 ${TS * 0.55}px system-ui`; ctx.textAlign = 'center';
      ctx.lineWidth = TS * 0.08; ctx.strokeStyle = '#5a2a00'; ctx.strokeText('!', px, py - TS * 0.55); ctx.fillText('!', px, py - TS * 0.55);
      if (Math.random() < 0.3) this.burst(b.tx + 0.5 + (Math.random() - 0.5) * 0.8, b.ty + 1, 1, ['#a08060'], { speed: 0.5, up: 0, g: 6, size: 0.05 });
    }
  };

  /* ---------------- ĐỒ TRANG TRÍ TRONG HANG ---------------- */
  R.prototype.drawDecor = function (g, ctx, ox, oy, TS) {
    const w = g.world, t = this.t;
    this.lights = [];
    const y0 = this.vy0 - 2, y1 = this.vy1 + 2;
    for (const d of w.decor) {
      if (d.y < y0 || d.y > y1) continue;
      if (w.get(d.x, d.y) !== T.EMPTY || !World.isSolid(w.get(d.x, d.y + 1))) continue;
      const x = ox + (d.x + 0.5) * TS + (d.r - 0.5) * TS * 0.5, y = oy + (d.y + 1) * TS - TS * DEPTH * 0.5;
      const l = d.layer;
      ctx.save(); ctx.translate(x, y);
      if (d.kind === 'plant') {
        if (l === 0) { // nấm đỏ chấm trắng
          ctx.fillStyle = '#fff0d8'; S.rr(ctx, -TS * 0.05, -TS * 0.25, TS * 0.1, TS * 0.25, TS * 0.03); ctx.fill();
          ctx.beginPath(); ctx.arc(0, -TS * 0.24, TS * 0.17, Math.PI, 0); ctx.fillStyle = '#ff5d5d'; ctx.fill(); S.outline(ctx, TS * 0.02);
          ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(-TS * 0.07, -TS * 0.3, TS * 0.03, 0, TAU); ctx.arc(TS * 0.06, -TS * 0.33, TS * 0.025, 0, TAU); ctx.fill();
        } else if (l === 1) { // nấm phát sáng xanh
          for (const [dx, s] of [[-0.12, 0.8], [0.08, 1]]) {
            ctx.fillStyle = '#d0e8ff'; ctx.fillRect(dx * TS - TS * 0.02, -TS * 0.22 * s, TS * 0.04, TS * 0.22 * s);
            ctx.beginPath(); ctx.ellipse(dx * TS, -TS * 0.22 * s, TS * 0.1 * s, TS * 0.06 * s, 0, Math.PI, TAU); ctx.fillStyle = '#6fd8ff'; ctx.fill();
          }
          this.lights.push({ x: d.x + 0.5, y: d.y + 0.8, r: 1.6, c: '#6fd8ff' });
        } else if (l === 2) { // cụm pha lê
          for (const [dx, h, rot] of [[-0.12, 0.45, -0.3], [0.02, 0.6, 0], [0.15, 0.4, 0.35]]) {
            ctx.save(); ctx.translate(dx * TS, 0); ctx.rotate(rot);
            const gg = ctx.createLinearGradient(-TS * 0.06, 0, TS * 0.06, 0); gg.addColorStop(0, '#f2dcff'); gg.addColorStop(1, '#9a4fff');
            ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(-TS * 0.06, 0); ctx.lineTo(-TS * 0.06, -TS * h * 0.75); ctx.lineTo(0, -TS * h); ctx.lineTo(TS * 0.06, -TS * h * 0.75); ctx.lineTo(TS * 0.06, 0); ctx.fill();
            ctx.restore();
          }
          this.lights.push({ x: d.x + 0.5, y: d.y + 0.7, r: 1.9, c: '#c48bff' });
        } else if (l === 3) { // lỗ phun hơi lửa
          S.ball(ctx, 0, -TS * 0.08, TS * 0.18, '#5a2a20', '#2a0f08', TS * 0.1);
          ctx.fillStyle = `rgba(255,${120 + Math.sin(t * 5 + d.x) * 60 | 0},40,0.9)`; ctx.beginPath(); ctx.ellipse(0, -TS * 0.13, TS * 0.07, TS * 0.03, 0, 0, TAU); ctx.fill();
          if (Math.random() < 0.05) this.burst(d.x + 0.5, d.y + 0.8, 1, ['#ffb03d', '#ff6a00'], { speed: 0.6, up: 2, g: -1.5, size: 0.06, life: 1 });
          this.lights.push({ x: d.x + 0.5, y: d.y + 0.85, r: 1.4, c: '#ff8a3d' });
        } else { // cây san hô ngọc phát sáng
          ctx.strokeStyle = '#7ffcff'; ctx.lineWidth = TS * 0.05; ctx.lineCap = 'round';
          const sw = Math.sin(t * 1.5 + d.x) * 0.15;
          for (const a of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(Math.sin(a + sw) * TS * 0.2, -TS * 0.25, Math.sin(a + sw) * TS * 0.3, -TS * 0.45); ctx.stroke(); S.ball(ctx, Math.sin(a + sw) * TS * 0.3, -TS * 0.47, TS * 0.05, '#e0ffff', '#3fc2b8'); }
          this.lights.push({ x: d.x + 0.5, y: d.y + 0.6, r: 1.8, c: '#7ffcff' });
        }
      } else {
        // sỏi đá nhỏ
        const pal = LAYERS[l].rock;
        S.ball(ctx, -TS * 0.12, -TS * 0.07, TS * 0.1, pal[0], pal[2], TS * 0.07);
        S.ball(ctx, TS * 0.08, -TS * 0.05, TS * 0.07, pal[0], pal[2], TS * 0.05);
      }
      ctx.restore();
    }
    // trạm thang máy + đuốc phòng trùm
    const s0 = Math.floor(y0 / BAL.LAYER_ROWS), s1 = Math.floor(y1 / BAL.LAYER_ROWS);
    for (let l = Math.max(0, s0); l <= Math.min(4, s1); l++) {
      const a = l * BAL.LAYER_ROWS;
      for (const [tx, ty] of [[3.3, a + 89], [28.7, a + 89], [3.3, a + 94], [28.7, a + 94]]) this.torch(ctx, ox + tx * TS, oy + ty * TS, TS, l);
      if (l > 0) {
        // trạm thang máy ở đầu tầng
        const bx = ox + 15.9 * TS, by = oy + (a + 2) * TS - TS * DEPTH * 0.5;
        ctx.save(); ctx.translate(bx, by);
        ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-TS * 1.6, -TS * 1.9, TS * 0.14, TS * 1.9); ctx.fillRect(TS * 1.6, -TS * 1.9, TS * 0.14, TS * 1.9); ctx.fillRect(-TS * 1.6, -TS * 1.95, TS * 3.34, TS * 0.14);
        S.rr(ctx, -TS * 0.9, -TS * 1.75, TS * 1.8, TS * 0.4, TS * 0.1); ctx.fillStyle = '#fff6dc'; ctx.fill(); S.outline(ctx, TS * 0.03);
        ctx.fillStyle = '#6a3000'; ctx.font = `900 ${TS * 0.24}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('🛗 ' + (l * 200) + ' m', 0, -TS * 1.47);
        ctx.restore();
        this.lights.push({ x: 15.9, y: a + 0.6, r: 3.2, c: '#ffd88a' });
        S.ball(ctx, bx, by - TS * 1.85, TS * 0.1, '#fff6b0', '#ffb800');
      }
    }
  };
  R.prototype.torch = function (ctx, x, y, TS, l) {
    ctx.fillStyle = '#6b4220'; S.rr(ctx, x - TS * 0.05, y - TS * 0.05, TS * 0.1, TS * 0.4, TS * 0.03); ctx.fill();
    ctx.save(); ctx.translate(x, y - TS * 0.05); fire(ctx, TS * 0.22, this.t + x); ctx.restore();
    this.lights.push({ x: (x - this.ox) / TS, y: (y - this.oy) / TS, r: 3, c: '#ffb050', flick: true });
  };

  /* ---------------- VẬT THỂ, QUÁI, XE ---------------- */
  // tìm khoảng cách tới nền bên dưới để vẽ bóng đổ
  R.prototype.groundBelow = function (g, x, y, max) {
    const w = g.world, tx = Math.floor(x);
    for (let k = 0; k < (max || 4); k++) { const ty = Math.floor(y) + k + 1; if (ty >= 0 && World.isSolid(w.get(tx, ty))) return ty; }
    return null;
  };
  R.prototype.drawObjects = function (g, ctx, ox, oy, TS, dt) {
    const t = this.t, p = g.p;
    const vis = (x, y) => { const sx = ox + x * TS, sy = oy + y * TS; return sx > -TS * 3 && sx < this.W + TS * 3 && sy > -TS * 3 && sy < this.H + TS * 3; };
    for (const f of g.falling) if (vis(f.x, f.y)) this.drawBoulder(ctx, ox + f.x * TS, oy + f.y * TS, TS, f.y);
    for (const f of g.fires) if (vis(f.x, f.y)) { ctx.save(); ctx.translate(ox + f.x * TS, oy + (f.y + 0.3) * TS); fire(ctx, TS * 0.45, t + f.x); ctx.restore(); this.lights.push({ x: f.x, y: f.y, r: 1.6, c: '#ff8a3d' }); }
    for (const b of g.bombs) {
      ctx.save(); ctx.translate(ox + b.x * TS, oy + b.y * TS);
      const blink = b.t < 0.6 && Math.floor(t * 16) % 2;
      S.shadow(ctx, 0, TS * 0.25, TS * 0.25, 0.4);
      S.ball(ctx, 0, 0, TS * (b.big ? 0.3 : 0.24), blink ? '#ff6b6b' : (b.big ? '#d94a3a' : '#4a4a5a'), '#15151c');
      if (b.big) { ctx.fillStyle = '#fff'; ctx.font = `900 ${TS * 0.18}px system-ui`; ctx.textAlign = 'center'; ctx.fillText('TNT', 0, TS * 0.06); }
      ctx.strokeStyle = '#c9a26b'; ctx.lineWidth = TS * 0.05; ctx.beginPath(); ctx.moveTo(0, -TS * 0.22); ctx.quadraticCurveTo(TS * 0.1, -TS * 0.35, TS * 0.05, -TS * 0.42); ctx.stroke();
      ctx.restore();
      if (Math.random() < 0.6) this.burst(b.x + 0.05, b.y - 0.44, 1, ['#fff3a0', '#ffb03d'], { speed: 1.5, up: 1, g: 2, size: 0.04, life: 0.3 });
      this.lights.push({ x: b.x, y: b.y - 0.4, r: 1.3, c: '#ffcf6b' });
    }
    for (const m of g.monsters) if (vis(m.x, m.y)) {
      const gy = this.groundBelow(g, m.x, m.y, 3);
      if (gy != null) S.shadow(ctx, ox + m.x * TS, oy + gy * TS, TS * 0.35 * (1 - (gy - m.y) / 4), 0.35);
      ctx.save(); ctx.translate(ox + m.x * TS, oy + m.y * TS);
      S.monster(ctx, m, TS, t); ctx.restore();
      if (m.type === 'firebug') this.lights.push({ x: m.x, y: m.y, r: 1.3, c: '#ff7a3d' });
      if (m.type === 'ghost') this.lights.push({ x: m.x, y: m.y, r: 1.5, c: '#b5fff6' });
    }
    if (g.boss) {
      const b = g.boss, a = g.arena(b.l);
      const B = TM.BOSSES[b.l];
      if (!b.under) S.shadow(ctx, ox + b.x * TS, oy + a.y1 * TS - TS * DEPTH * 0.4, TS * B.size * 0.55 * Math.max(0.3, 1 - (a.y1 - b.y - b.r) / 8), 0.4);
      ctx.save(); ctx.translate(ox + b.x * TS, oy + b.y * TS); S.boss(ctx, b, TS, t); ctx.restore();
      if (b.under && Math.random() < 0.5) this.burst(b.x + (Math.random() - 0.5), a.y1 - 0.1, 1, LAYERS[b.l].rock, { speed: 2, up: 3, size: 0.07 });
      this.lights.push({ x: b.x, y: b.y, r: 3.5, c: B.color });
    }
    for (const q of g.projs) {
      ctx.save(); ctx.translate(ox + q.x * TS, oy + q.y * TS); S.proj(ctx, q, TS, t); ctx.restore();
      if (q.kind === 'lava') this.lights.push({ x: q.x, y: q.y, r: 1.4, c: '#ff8a3d' });
      if (q.kind === 'shard') this.lights.push({ x: q.x, y: q.y, r: 1.0, c: '#e0c0ff' });
    }
    // xe khoan
    const px = p.x, py = p.y;
    if (p.state !== 'lift') {
      const gy = this.groundBelow(g, px, py, 5);
      if (gy != null && gy > -1) S.shadow(ctx, ox + px * TS, oy + gy * TS - TS * DEPTH * 0.5, TS * 0.45 * Math.max(0.3, 1 - (gy - py - 0.4) / 5), 0.45);
    } else {
      // bóng bay kéo lên
      const bx = ox + px * TS, by = oy + (py - 1.45) * TS;
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 1.5;
      for (const dx of [-0.3, 0, 0.3]) { ctx.beginPath(); ctx.moveTo(bx + dx * TS, by + TS * 0.35); ctx.lineTo(bx, by + TS * 1.05); ctx.stroke(); }
      for (const [dx, dy, col] of [[-0.32, 0, '#ff6b8b'], [0.32, 0, '#ffd23f'], [0, -0.28, '#5ab8ff']]) {
        S.ball(ctx, bx + dx * TS, by + dy * TS + Math.sin(t * 4 + dx * 5) * TS * 0.04, TS * 0.3, col, S.darken(col, 0.35), TS * 0.36);
      }
    }
    // khói ống xả & bụi khoan
    this.puffT = (this.puffT || 0) - dt;
    if (p.state === 'play' || p.state === 'town') {
      const moving = Math.abs(p.vx) > 0.5 || g.input.u;
      if (this.puffT <= 0 && (moving || p.dig)) {
        this.puffT = 0.09;
        this.particles.push({ x: px - p.face * 0.45, y: py + 0.05, vx: -p.face * 0.8, vy: -0.6, g: -0.5, life: 0.6, r: 0.08, c: 'rgba(220,220,230,0.7)', grow: 0.25 });
      }
      if (p.dig && Math.random() < 0.7) {
        const d = p.dig, L = LAYERS[Math.max(0, Math.min(4, Math.floor(d.ty / BAL.LAYER_ROWS)))];
        const tipx = p.fdown ? px : px + p.face * 0.62, tipy = p.fdown ? py + 0.62 : py + 0.1;
        this.burst(tipx, tipy, 1, [L.rock[0], L.rock[1], '#fff3c0'], { speed: 3.5, up: 1.5, size: 0.06, life: 0.45 });
      }
    }
    ctx.save(); ctx.translate(ox + px * TS, oy + py * TS);
    S.car(ctx, TS, { face: p.face, fdown: p.fdown, costume: g.save.costume, t, spin: p.drilling ? t * 40 : 0, fly: g.input.u && p.state !== 'lift', hurt: p.inv > 0, shield: p.shield > 0 });
    ctx.restore();
    if (g.input.u && p.state === 'play' && Math.random() < 0.5) this.burst(px, py - 0.55, 1, ['rgba(255,255,255,0.6)'], { speed: 1, up: -1, g: 3, size: 0.05, life: 0.3 });
  };

  function fire(ctx, s, t) {
    for (let i = 0; i < 3; i++) {
      const h = s * (0.8 + Math.sin(t * 12 + i * 2) * 0.2);
      ctx.fillStyle = ['#ff3d00', '#ff9a1a', '#ffe066'][i];
      ctx.beginPath(); ctx.moveTo(-s * (0.5 - i * 0.12), 0); ctx.quadraticCurveTo(Math.sin(t * 9 + i) * s * 0.15, -h * (1 - i * 0.2) * 1.4, s * (0.5 - i * 0.12), 0); ctx.closePath(); ctx.fill();
    }
  }

  /* ---------------- ÁNH SÁNG ----------------
     Một lớp tối độ phân giải thấp, "khoét" các vùng sáng (đèn pha, đuốc, dung nham…),
     rồi phủ lên. Sau đó vẽ quầng sáng cộng màu (lighter) cho lung linh. */
  R.prototype.glowSprite = function (color) {
    this.glowCache = this.glowCache || {};
    if (this.glowCache[color]) return this.glowCache[color];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, color); gr.addColorStop(0.35, color.length === 7 ? color + '88' : color); gr.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.glowCache[color] = c;
    return c;
  };
  R.prototype.drawLight = function (g, ctx, ox, oy, TS) {
    const p = g.p, W = this.W, H = this.H;
    // độ tối theo độ sâu (mờ dần từ mặt đất)
    const depth = this.cam.y;
    if (depth < 1) return;
    const l = Math.max(0, Math.min(4, Math.floor(depth / BAL.LAYER_ROWS)));
    let dark = BAL.DARK[l + 1];
    if (depth < 12) dark *= depth / 12;
    const sc = 0.33;
    if (!this.lc) { this.lc = document.createElement('canvas'); }
    const lw = Math.ceil(W * sc), lh = Math.ceil(H * sc);
    if (this.lc.width !== lw || this.lc.height !== lh) { this.lc.width = lw; this.lc.height = lh; }
    const x = this.lc.getContext('2d');
    x.globalCompositeOperation = 'source-over';
    x.clearRect(0, 0, lw, lh);
    const tint = ['#0a0604', '#05070c', '#0a0520', '#140402', '#021014'][l];
    x.fillStyle = tint; x.globalAlpha = dark; x.fillRect(0, 0, lw, lh); x.globalAlpha = 1;
    x.globalCompositeOperation = 'destination-out';
    const hole = (wx, wy, r, a) => {
      const cx = (ox + wx * TS) * sc, cy = (oy + wy * TS) * sc, rr = r * TS * sc;
      if (cx < -rr || cy < -rr || cx > lw + rr || cy > lh + rr) return;
      const gr = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
      gr.addColorStop(0, `rgba(0,0,0,${a})`); gr.addColorStop(0.55, `rgba(0,0,0,${a * 0.75})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
      x.fillStyle = gr; x.fillRect(cx - rr, cy - rr, rr * 2, rr * 2);
    };
    const R0 = (p.flare > 0 ? BAL.FLARE_R : BAL.LIGHT_R);
    hole(p.x, p.y, R0, 1);
    // chùm đèn pha phía trước
    if (p.state === 'play') {
      const dx = p.fdown ? 0 : p.face, dy = p.fdown ? 1 : 0.1;
      hole(p.x + dx * 2.2, p.y + dy * 2.2, 2.6, 0.8);
    }
    for (const L of this.lights) hole(L.x, L.y, L.r * (L.flick ? 1 + Math.sin(this.t * 13 + L.x * 7) * 0.08 : 1), 0.9);
    // dung nham trong khung nhìn
    const w = g.world;
    this.lavaSeen = [];
    for (let yy = Math.max(0, this.vy0); yy <= Math.min(w.H - 1, this.vy1); yy++) for (let xx = 0; xx < w.W; xx++) {
      if (w.tiles[yy * w.W + xx] === T.LAVA) { hole(xx + 0.5, yy + 0.6, 2.2, 0.85); if (this.lavaSeen.length < 40) this.lavaSeen.push([xx, yy]); }
    }
    x.globalCompositeOperation = 'source-over';
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.lc, 0, 0, W, H);
  };
  R.prototype.drawGlows = function (g, ctx, ox, oy, TS) {
    const t = this.t, p = g.p, w = g.world;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const glow = (wx, wy, r, c, a) => { const s = r * TS; ctx.globalAlpha = a; ctx.drawImage(this.glowSprite(c), ox + wx * TS - s, oy + wy * TS - s, s * 2, s * 2); };
    if (p.y > 1) {
      // đèn trên mũ + đèn pha
      glow(p.x + (p.fdown ? 0 : p.face * 0.3), p.y - 0.25, 0.9, '#fff2b0', 0.35);
      if (p.flare > 0) glow(p.x, p.y - 1.2, 2.2 + Math.sin(t * 20) * 0.1, '#ffe0f0', 0.5);
    }
    for (const L of this.lights) glow(L.x, L.y, L.r * 0.55, L.c, 0.28);
    for (const [xx, yy] of this.lavaSeen || []) glow(xx + 0.5, yy + 0.6 + Math.sin(t * 3 + xx) * 0.05, 1.0, '#ff7a1a', 0.35);
    // lấp lánh trên quặng (giúp bé dễ thấy đá quý trong bóng tối)
    ctx.globalAlpha = 1;
    for (let yy = Math.max(0, this.vy0); yy <= Math.min(w.H - 1, this.vy1); yy++) for (let xx = 0; xx < w.W; xx++) {
      const tt = w.tiles[yy * w.W + xx];
      if (!(tt >= T.ORE && tt < T.NUG + 20)) continue;
      const k = (tt - T.ORE) % 20, m = MINERALS[k];
      const ph = Math.sin(t * 2.2 + xx * 1.7 + yy * 2.9);
      if (k % 4 >= 2 || p.flare > 0) glow(xx + 0.5, yy + 0.5, 0.55, m.c1, 0.16 + 0.08 * ph);
      if (ph > 0.93) {
        const s = (ph - 0.93) / 0.07;
        const sx = ox + (xx + 0.3 + ((xx * 7) % 5) / 10) * TS, sy = oy + (yy + 0.3 + ((yy * 3) % 4) / 10) * TS;
        ctx.globalAlpha = s; ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.moveTo(sx, sy - TS * 0.16); ctx.lineTo(sx + TS * 0.03, sy - TS * 0.03); ctx.lineTo(sx + TS * 0.16, sy); ctx.lineTo(sx + TS * 0.03, sy + TS * 0.03);
        ctx.lineTo(sx, sy + TS * 0.16); ctx.lineTo(sx - TS * 0.03, sy + TS * 0.03); ctx.lineTo(sx - TS * 0.16, sy); ctx.lineTo(sx - TS * 0.03, sy - TS * 0.03); ctx.fill();
      }
    }
    // hạt cộng màu (tia lửa)
    ctx.restore();
  };

  /* ---------------- HẠT BAY LƠ LỬNG THEO VÙNG ---------------- */
  R.prototype.drawMotes = function (g, ctx, dt, TS) {
    const W = this.W, H = this.H;
    this.motes = this.motes || [];
    const depth = this.cam.y;
    const kind = depth < 2 ? 'petal' : LAYERS[Math.max(0, Math.min(4, Math.floor(depth / BAL.LAYER_ROWS)))].mote;
    if (this.moteKind !== kind) { this.moteKind = kind; this.motes = []; }
    while (this.motes.length < 34) this.motes.push({ x: Math.random() * W, y: Math.random() * H, ph: Math.random() * 10, s: 0.5 + Math.random() });
    ctx.save();
    if (kind !== 'petal' && kind !== 'dust') ctx.globalCompositeOperation = 'lighter';
    const t = this.t, cdx = (this.lastCamX == null ? 0 : (this.cam.x - this.lastCamX) * TS * 0.8), cdy = (this.lastCamY == null ? 0 : (this.cam.y - this.lastCamY) * TS * 0.8);
    this.lastCamX = this.cam.x; this.lastCamY = this.cam.y;
    for (const m of this.motes) {
      let vx = 0, vy = 0, c = '#fff', r = 2 * m.s, a = 0.6;
      if (kind === 'petal') { vx = 18 * m.s; vy = 14; c = ['#ffb3d1', '#fff', '#ffe066'][Math.floor(m.ph) % 3]; a = 0.85; r = 3 * m.s; }
      else if (kind === 'dust') { vx = Math.sin(t * 0.5 + m.ph) * 6; vy = 5; c = '#e8c9a0'; a = 0.35; }
      else if (kind === 'drip') { vy = 60 * m.s; c = '#9fd8ff'; a = 0.5; r = 1.6 * m.s; }
      else if (kind === 'sparkle') { vx = Math.sin(t + m.ph) * 8; vy = -6; c = '#e0b0ff'; a = 0.4 + 0.4 * Math.sin(t * 4 + m.ph); }
      else if (kind === 'ember') { vx = Math.sin(t * 2 + m.ph) * 12; vy = -30 * m.s; c = '#ff9a3d'; a = 0.7; r = 2.2 * m.s; }
      else if (kind === 'firefly') { vx = Math.sin(t * 0.8 + m.ph) * 20; vy = Math.cos(t * 0.7 + m.ph * 2) * 14; c = '#9ffff0'; a = 0.3 + 0.6 * Math.max(0, Math.sin(t * 2.5 + m.ph)); r = 2.5 * m.s; }
      m.x += vx * dt - cdx * 0.3; m.y += vy * dt - cdy * 0.3;
      if (m.x < -10) m.x += W + 20; if (m.x > W + 10) m.x -= W + 20;
      if (m.y < -10) m.y += H + 20; if (m.y > H + 10) m.y -= H + 20;
      ctx.globalAlpha = Math.max(0, Math.min(1, a));
      ctx.fillStyle = c;
      ctx.beginPath();
      if (kind === 'petal') ctx.ellipse(m.x, m.y, r, r * 0.55, t * 2 + m.ph, 0, TAU);
      else if (kind === 'drip') ctx.ellipse(m.x, m.y, r * 0.6, r * 2, 0, 0, TAU);
      else ctx.arc(m.x, m.y, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };

  /* ---------------- VIỀN TỐI + CHỚP ĐỎ KHI BỊ ĐAU ---------------- */
  R.prototype.drawVignette = function (ctx) {
    const W = this.W, H = this.H;
    if (!this.vig || this.vig.w !== W || this.vig.h !== H) {
      const c = document.createElement('canvas'); c.width = Math.ceil(W / 2); c.height = Math.ceil(H / 2);
      const x = c.getContext('2d');
      const gr = x.createRadialGradient(c.width / 2, c.height / 2, Math.min(c.width, c.height) * 0.35, c.width / 2, c.height / 2, Math.max(c.width, c.height) * 0.75);
      gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.42)');
      x.fillStyle = gr; x.fillRect(0, 0, c.width, c.height);
      this.vig = { c, w: W, h: H };
    }
    ctx.drawImage(this.vig.c, 0, 0, W, H);
    if (this.hurtFlash > 0) {
      ctx.save(); ctx.globalAlpha = this.hurtFlash; ctx.globalCompositeOperation = 'source-over';
      const gr = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.7);
      gr.addColorStop(0, 'rgba(255,0,40,0)'); gr.addColorStop(1, 'rgba(255,0,40,0.55)');
      ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
  };

  /* ---------------- HẠT & CHỮ BAY ---------------- */
  R.prototype.burst = function (x, y, n, colors, o) {
    o = o || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU, sp = (o.speed || 3) * (0.4 + Math.random());
      this.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 1), g: o.g == null ? 10 : o.g, life: (o.life || 0.6) * (0.6 + Math.random() * 0.6), max: 1, r: (o.size || 0.08) * (0.6 + Math.random()), c: colors[i % colors.length], spark: o.spark });
    }
  };
  R.prototype.drawParticles = function (ctx, ox, oy, TS, dt) {
    const ps = this.particles;
    for (let i = ps.length - 1; i >= 0; i--) {
      const q = ps[i];
      q.life -= dt; if (q.life <= 0) { ps.splice(i, 1); continue; }
      q.vy += q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt;
      if (q.grow) q.r += q.grow * dt;
      ctx.globalAlpha = Math.min(1, q.life * 3);
      ctx.fillStyle = q.c;
      if (q.spark) { ctx.strokeStyle = q.c; ctx.lineWidth = q.r * TS; ctx.beginPath(); ctx.moveTo(ox + q.x * TS, oy + q.y * TS); ctx.lineTo(ox + (q.x - q.vx * 0.04) * TS, oy + (q.y - q.vy * 0.04) * TS); ctx.stroke(); continue; }
      ctx.beginPath(); ctx.arc(ox + q.x * TS, oy + q.y * TS, q.r * TS, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (ps.length > 600) ps.splice(0, ps.length - 600);
  };
  R.prototype.text = function (x, y, s, c, big) { this.texts.push({ x, y, s, c: c || '#fff', life: 1.2, big }); };
  R.prototype.drawTexts = function (ctx, ox, oy, TS, dt) {
    ctx.textAlign = 'center';
    for (let i = this.texts.length - 1; i >= 0; i--) {
      const q = this.texts[i];
      q.life -= dt; q.y -= dt * 1.2;
      if (q.life <= 0) { this.texts.splice(i, 1); continue; }
      ctx.globalAlpha = Math.min(1, q.life * 2);
      ctx.font = `900 ${TS * (q.big ? 0.55 : 0.38)}px system-ui, sans-serif`;
      ctx.lineWidth = TS * 0.08; ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(q.s, ox + q.x * TS, oy + q.y * TS);
      ctx.fillStyle = q.c; ctx.fillText(q.s, ox + q.x * TS, oy + q.y * TS);
    }
    ctx.globalAlpha = 1;
  };

  // Phản ứng với sự kiện game: hạt, rung, chữ
  R.prototype.onEvent = function (e, g) {
    const L = LAYERS[Math.max(0, Math.min(4, Math.floor((e.y || 0) / BAL.LAYER_ROWS)))];
    switch (e.type) {
      case 'dug': this.burst(e.x, e.y, 8, L.rock, { speed: 3 }); break;
      case 'ore': { const m = MINERALS[e.k]; this.burst(e.x, e.y, 10, [m.c1, '#fff'], { speed: 4, up: 2 }); this.text(e.x, e.y - 0.4, '+' + m.value, '#ffe066'); break; }
      case 'chest': this.burst(e.x, e.y, 24, ['#ffd34a', '#fff3a0', '#ff9a1a'], { speed: 5, up: 3 }); this.text(e.x, e.y - 0.6, '+' + e.coins + ' 🪙', '#ffe066', true); break;
      case 'gas': this.burst(e.x, e.y, 20, ['#d59cff', '#a259ff', '#fff'], { speed: 4, g: -2 }); this.shake = Math.max(this.shake, 0.6); break;
      case 'hurt': this.hurtFlash = 0.6; this.shake = Math.max(this.shake, 0.8); this.burst(e.x, e.y, 10, ['#ff5d5d', '#ffd0d0'], { speed: 4 }); this.text(e.x, e.y - 0.7, '-' + Math.round(e.dmg), '#ff6b6b'); break;
      case 'hitMon': this.burst(e.x, e.y, 10, ['#fff', '#ffe066', '#ffb03d'], { speed: 7, spark: true, size: 0.05, life: 0.35 }); this.text(e.x, e.y - 0.5, '-' + e.dmg, '#fff'); break;
      case 'kill': this.burst(e.x, e.y, 18, ['#fff', '#ffd34a', '#ff9de0'], { speed: 5 }); this.text(e.x, e.y - 0.4, '+' + e.coins + ' 🪙', '#ffe066'); break;
      case 'hitBoss': this.burst(e.x, e.y, 12, ['#fff', '#ffe066', '#ffb03d'], { speed: 8, spark: true, size: 0.06, life: 0.35 }); this.text(e.x + (Math.random() - 0.5), e.y - 1, '-' + Math.round(e.dmg), e.dmg > 20 ? '#ffb3ff' : '#fff', e.dmg > 20); this.shake = Math.max(this.shake, 0.25); break;
      case 'boom': this.burst(e.x, e.y, 24, ['#fff3a0', '#ffb03d'], { speed: 10, spark: true, size: 0.07, life: 0.5 }); this.burst(e.x, e.y, 40, ['#fff3a0', '#ff9a1a', '#ff3d00', '#555'], { speed: 7 + e.r * 3, life: 0.8, size: 0.14 }); this.shake = Math.max(this.shake, 1.2 + e.r * 0.4); break;
      case 'smash': case 'thud': this.burst(e.x, e.y, 12, L.rock, { speed: 3 }); this.shake = Math.max(this.shake, 0.5); break;
      case 'bossSlam': this.shake = Math.max(this.shake, e.big ? 1.6 : 1); this.burst(e.x, e.y, 20, L.rock, { speed: 5 }); break;
      case 'bossDown': this.burst(e.x, e.y, 80, ['#fff', '#ffd34a', '#ff6b8b', '#5ab8ff', '#7bd651'], { speed: 9, life: 1.4, size: 0.12 }); this.shake = 2; break;
      case 'projHit': this.burst(e.x, e.y, 6, ['#fff', '#ccc'], { speed: 3 }); break;
      case 'bump': this.text(e.x, e.y - 0.6, e.text, '#ffd0a0'); break;
      case 'full': this.text(e.x, e.y - 0.6, 'Túi đầy!', '#ffd0a0'); break;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
