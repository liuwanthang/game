/*
 * MÈO MUN ĐỘT NHẬP - VẼ BẰNG CANVAS 2D
 * Mọi nhân vật, kẻ canh, đồ vật đều vẽ bằng code (không dùng ảnh có sẵn).
 *
 *   PHẦN 1  Bố cục & lớp nền dựng sẵn (sàn, tường, trang trí) -> vẽ 1 lần vào canvas phụ
 *   PHẦN 2  Vẽ khung hình: nước động, vật phẩm, tầm nhìn, nhân vật theo từng hàng
 *   PHẦN 3  Ánh sáng ban đêm (lớp tối khoét vùng sáng) + quầng sáng cộng màu
 *   PHẦN 4  Hạt bay theo vùng, hiệu ứng (meo, tia lửa, bắn nước, chữ bay)
 *   PHẦN 5  Hình nhân vật: mèo Mun, bác bảo vệ, chó, ngỗng, rô-bốt, trùm...
 *   PHẦN 6  Màn hình tiêu đề (nền thị sai nhiều lớp), nền menu, ảnh minh hoạ
 */
(function (root) {
  'use strict';
  const C = root.MeoCore, D = root.MeoData, T = C.T;
  const DX = C.DX, DY = C.DY;

  // Độ tối ban đêm của từng khu (0 = sáng, 1 = tối đen)
  const DARK = [0.42, 0.5, 0.5, 0.55, 0.38];

  const R = {
    cv: null, cx: null, w: 0, h: 0, dpr: 1, ts: 32, wallH: 12, ox: 0, oy: 0,
    P: null, zone: null, zi: 0, floorL: null, wallL: null, lightL: null, lamps: [],
    fx: [], parts: [], shake: 0, flash: 0, selGuard: -1, lastT: 0,
  };

  R.init = function (canvas) { R.cv = canvas; R.cx = canvas.getContext('2d'); };

  R.resize = function (w, h) {
    R.dpr = Math.min(2, root.devicePixelRatio || 1);
    R.w = w; R.h = h;
    R.cv.width = Math.round(w * R.dpr); R.cv.height = Math.round(h * R.dpr);
    R.cv.style.width = w + 'px'; R.cv.style.height = h + 'px';
    if (R.P) R.layout();
  };

  // ======================= PHẦN 1: BỐ CỤC & LỚP NỀN =======================
  R.layout = function () {
    const P = R.P, pad = 4;
    if (R.w < 40 || R.h < 40) return;
    const ts = Math.max(12, Math.floor(Math.min((R.w - pad * 2) / P.W, (R.h - pad * 2) / (P.H + 0.4))));
    R.ts = ts; R.wallH = Math.round(ts * 0.3);
    R.ox = Math.round((R.w - ts * P.W) / 2);
    R.oy = Math.round((R.h - ts * P.H - R.wallH) / 2) + R.wallH;
    R.buildStatic();
    R.parts = [];
  };

  R.setLevel = function (P, zoneIndex) {
    R.P = P; R.zi = zoneIndex; R.zone = D.ZONES[zoneIndex];
    R.fx = []; R.shake = 0; R.flash = 0; R.selGuard = -1;
    R.layout();
  };

  const cxOf = (c) => R.ox + (c % R.P.W) * R.ts + R.ts / 2;
  const cyOf = (c) => R.oy + (c / R.P.W | 0) * R.ts + R.ts / 2;
  R.cellCenter = (c) => [cxOf(c), cyOf(c)];
  R.cellAt = function (px, py) {
    const x = Math.floor((px - R.ox) / R.ts), y = Math.floor((py - R.oy) / R.ts);
    if (x < 0 || y < 0 || x >= R.P.W || y >= R.P.H) return -1;
    return x + y * R.P.W;
  };
  // số giả ngẫu nhiên cố định theo ô (để hoa văn không nhấp nháy)
  const hash = (a, b) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const shade = (hex, k) => {
    const n = parseInt(hex.slice(1), 16);
    let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  };
  function mkCanvas() {
    const c = document.createElement('canvas');
    c.width = R.cv.width; c.height = R.cv.height;
    const g = c.getContext('2d'); g.scale(R.dpr, R.dpr);
    return [c, g];
  }

  R.buildStatic = function () {
    const P = R.P, ts = R.ts, z = R.zone, zi = R.zi;
    // ---- lớp sàn ----
    const [fc, g] = mkCanvas();
    const sky = g.createLinearGradient(0, 0, 0, R.h);
    sky.addColorStop(0, z.sky[0]); sky.addColorStop(1, z.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, R.w, R.h);
    for (let i = 0; i < 60; i++) { // sao trên nền ngoài bản đồ
      g.fillStyle = 'rgba(255,255,255,' + (0.2 + hash(i, 7) * 0.5) + ')';
      g.fillRect(hash(i, 1) * R.w, hash(i, 2) * R.h, 1.5, 1.5);
    }
    for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
      const c = x + y * P.W, t = P.tile[c];
      if (t === T.WALL) continue;
      const px = R.ox + x * ts, py = R.oy + y * ts;
      drawFloorTile(g, zi, px, py, ts, x, y);
      if (t === T.SLIP) drawPuddle(g, px, py, ts, x, y);
      if (t === T.PIPE) drawPipe(g, px, py, ts, c);
    }
    // bóng đổ dưới chân tường (ambient occlusion)
    for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
      const c = x + y * P.W; if (P.tile[c] === T.WALL) continue;
      const px = R.ox + x * ts, py = R.oy + y * ts;
      const wall = (xx, yy) => xx < 0 || yy < 0 || xx >= P.W || yy >= P.H || P.tile[xx + yy * P.W] === T.WALL;
      if (wall(x, y - 1)) { const gr = g.createLinearGradient(0, py, 0, py + ts * 0.45); gr.addColorStop(0, 'rgba(0,0,0,0.45)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px, py, ts, ts * 0.45); }
      if (wall(x - 1, y)) { const gr = g.createLinearGradient(px, 0, px + ts * 0.25, 0); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px, py, ts * 0.25, ts); }
      if (wall(x + 1, y)) { const gr = g.createLinearGradient(px + ts, 0, px + ts * 0.75, 0); gr.addColorStop(0, 'rgba(0,0,0,0.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(px + ts * 0.75, py, ts * 0.25, ts); }
    }
    // ổ mèo & lối ra vẽ sẵn
    drawNest(g, P.start);
    if (P.exit !== P.start) drawExitMark(g, P.exit);
    R.floorL = fc;

    // ---- lớp tường + quầy thấp (vẽ theo từng hàng để nhân vật bị che đúng) ----
    const [wc, wg] = mkCanvas();
    R.lamps = [];
    for (let y = 0; y < P.H; y++) for (let x = 0; x < P.W; x++) {
      const c = x + y * P.W, t = P.tile[c];
      if (t === T.WALL) drawWallBlock(wg, c, x, y);
      else if (t === T.FENCE) drawFence(wg, c, x, y);
    }
    R.wallL = wc;
    // lớp ánh sáng (nửa độ phân giải cho nhẹ)
    const lc = document.createElement('canvas');
    lc.width = Math.ceil(R.w / 2); lc.height = Math.ceil(R.h / 2);
    R.lightL = lc;
  };

  // ---- sàn từng khu ----
  function drawFloorTile(g, zi, px, py, ts, x, y) {
    const z = D.ZONES[zi], v = hash(x, y);
    const base = (x + y) % 2 ? z.floor[0] : z.floor[1];
    g.fillStyle = shade(base, (v - 0.5) * 0.12); g.fillRect(px, py, ts, ts);
    g.save(); g.beginPath(); g.rect(px, py, ts, ts); g.clip();
    if (zi === 0 || zi === 3) { // ván gỗ ngang
      const n = 3, hh = ts / n;
      for (let k = 0; k < n; k++) {
        const yy = py + k * hh, off = ((hash(x * 3 + k, y) * 3) | 0) * ts / 3;
        g.fillStyle = shade(base, (hash(x + k, y * 2) - 0.5) * 0.18); g.fillRect(px, yy, ts, hh);
        g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(px, yy + 0.5); g.lineTo(px + ts, yy + 0.5); g.stroke();
        g.beginPath(); g.moveTo(px + off, yy); g.lineTo(px + off, yy + hh); g.stroke();
        g.strokeStyle = 'rgba(255,220,170,0.08)';
        g.beginPath(); g.moveTo(px, yy + hh * 0.55); g.bezierCurveTo(px + ts * 0.3, yy + hh * 0.3, px + ts * 0.6, yy + hh * 0.8, px + ts, yy + hh * 0.5); g.stroke();
      }
      if (zi === 3) { g.fillStyle = 'rgba(40,90,120,0.12)'; g.fillRect(px, py, ts, ts); }
    } else if (zi === 1) { // đá cuội
      for (let k = 0; k < 5; k++) {
        const sx = px + hash(x * 7 + k, y) * ts, sy = py + hash(x, y * 7 + k) * ts, r = ts * (0.12 + hash(k, x + y) * 0.1);
        g.fillStyle = shade(base, 0.08 + hash(k, x) * 0.1);
        g.beginPath(); g.ellipse(sx, sy, r * 1.3, r, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.ellipse(sx, sy + r * 0.4, r * 1.2, r * 0.5, 0, 0, Math.PI); g.fill();
      }
    } else if (zi === 2) { // cầu gỗ dọc có khe
      const n = 3, ww = ts / n;
      for (let k = 0; k < n; k++) {
        g.fillStyle = shade(base, (hash(x * 5 + k, y) - 0.5) * 0.2); g.fillRect(px + k * ww + 1, py, ww - 2, ts);
        g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(px + k * ww, py, 1.5, ts);
        g.fillStyle = 'rgba(30,30,30,0.6)'; g.fillRect(px + k * ww + ww / 2 - 1, py + 3, 2, 2); g.fillRect(px + k * ww + ww / 2 - 1, py + ts - 5, 2, 2);
      }
    } else { // đá cẩm thạch
      g.strokeStyle = 'rgba(120,100,80,0.18)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(px + hash(x, y + 1) * ts, py); g.quadraticCurveTo(px + ts * 0.5, py + ts * hash(y, x), px + ts, py + hash(x + 2, y) * ts); g.stroke();
      const gr = g.createLinearGradient(px, py, px + ts, py + ts);
      gr.addColorStop(0, 'rgba(255,255,255,0.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.08)');
      g.fillStyle = gr; g.fillRect(px, py, ts, ts);
      g.strokeStyle = 'rgba(160,130,60,0.35)'; g.strokeRect(px + 0.5, py + 0.5, ts - 1, ts - 1);
    }
    g.restore();
  }
  function drawPuddle(g, px, py, ts, x, y) {
    const gr = g.createRadialGradient(px + ts * 0.45, py + ts * 0.4, 1, px + ts / 2, py + ts / 2, ts * 0.6);
    gr.addColorStop(0, 'rgba(170,220,255,0.75)'); gr.addColorStop(1, 'rgba(70,140,210,0.35)');
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(px + ts / 2, py + ts / 2, ts * 0.52, ts * 0.46, hash(x, y), 0, 7); g.fill();
    g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.2;
    g.beginPath(); g.arc(px + ts * 0.38, py + ts * 0.36, ts * 0.12, Math.PI, Math.PI * 1.6); g.stroke();
  }
  const PIPE_COL = { 1: '#ff8a3d', 2: '#4ad3ff', 3: '#b77bff', 4: '#7ce36a' };
  function drawPipe(g, px, py, ts, c) {
    const cx = px + ts / 2, cy = py + ts / 2, P = R.P;
    const ch = P.pipeId ? P.pipeId[c] : 0;
    const col = PIPE_COL[ch] || '#ff8a3d';
    g.fillStyle = '#2a2f36'; g.beginPath(); g.ellipse(cx, cy, ts * 0.4, ts * 0.34, 0, 0, 7); g.fill();
    g.strokeStyle = col; g.lineWidth = ts * 0.08; g.stroke();
    const gr = g.createRadialGradient(cx, cy, 0, cx, cy, ts * 0.32);
    gr.addColorStop(0, '#000'); gr.addColorStop(1, '#3a4048');
    g.fillStyle = gr; g.beginPath(); g.ellipse(cx, cy, ts * 0.3, ts * 0.25, 0, 0, 7); g.fill();
    g.fillStyle = col; g.font = 'bold ' + (ts * 0.3 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch || '', cx, cy + 1);
  }

  // ---- tường: mặt trên + mặt trước có hoa văn theo khu ----
  function drawWallBlock(g, c, x, y) {
    const P = R.P, ts = R.ts, h = R.wallH, z = R.zone, zi = R.zi;
    const px = R.ox + x * ts, py = R.oy + y * ts;
    const isW = (xx, yy) => xx < 0 || yy < 0 || xx >= P.W || yy >= P.H || P.tile[xx + yy * P.W] === T.WALL;
    const below = !isW(x, y + 1);
    if (below) {
      // mặt trước
      const fy = py + ts - h;
      const gr = g.createLinearGradient(0, fy, 0, fy + h);
      gr.addColorStop(0, z.wall[1]); gr.addColorStop(1, z.wall[2]);
      g.fillStyle = gr; g.fillRect(px, fy, ts, h);
      g.save(); g.beginPath(); g.rect(px, fy, ts, h); g.clip();
      if (zi === 1) { // gạch
        g.strokeStyle = 'rgba(0,0,0,0.3)'; g.lineWidth = 1;
        for (let r = 0; r < 3; r++) { const yy = fy + r * h / 3; g.beginPath(); g.moveTo(px, yy); g.lineTo(px + ts, yy); g.stroke();
          for (let k = 0; k < 3; k++) { const xx = px + (k + (r % 2) * 0.5) * ts / 2; g.beginPath(); g.moveTo(xx, yy); g.lineTo(xx, yy + h / 3); g.stroke(); } }
      } else if (zi === 0 || zi === 2) { // ván ốp
        g.strokeStyle = 'rgba(0,0,0,0.25)';
        for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(px + k * ts / 4, fy); g.lineTo(px + k * ts / 4, fy + h); g.stroke(); }
      } else if (zi === 3) { // vách tàu có đinh tán
        g.fillStyle = 'rgba(0,0,0,0.25)';
        for (let k = 0; k < 3; k++) { g.beginPath(); g.arc(px + (k + 0.5) * ts / 3, fy + h * 0.3, 1.3, 0, 7); g.fill(); }
        g.fillStyle = '#c23b3b'; g.fillRect(px, fy + h * 0.7, ts, h * 0.3);
      } else { // giấy dán tường viền vàng
        g.fillStyle = 'rgba(255,215,107,0.5)'; g.fillRect(px, fy + h * 0.15, ts, 1.5); g.fillRect(px, fy + h * 0.8, ts, 1.5);
        g.fillStyle = 'rgba(255,255,255,0.08)'; for (let k = 0; k < 3; k++) g.fillRect(px + k * ts / 3 + 2, fy + h * 0.25, ts / 6, h * 0.5);
      }
      g.restore();
      // trang trí: cửa sổ / đèn lồng / phao / tranh
      const v = hash(x * 13, y * 7);
      if (v < 0.16 && x > 0 && x < P.W - 1) {
        drawWallDecor(g, zi, px, fy, ts, h, v);
        R.lamps.push({ x: px + ts / 2, y: py + ts + ts * 0.2, r: ts * 2.4, col: zi === 0 ? 'warm' : zi === 1 ? 'red' : zi === 4 ? 'gold' : 'cyan' });
      }
      g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(px, py + ts - 2, ts, 2);
    }
    // mặt trên (mái / đỉnh tường) có hoa văn theo khu
    const tx = px, ty = py - h;
    const tgr = g.createLinearGradient(0, ty, 0, ty + ts);
    tgr.addColorStop(0, shade(z.wall[0], 0.1)); tgr.addColorStop(1, shade(z.wall[0], -0.1));
    g.fillStyle = tgr; g.fillRect(tx, ty, ts, ts);
    g.save(); g.beginPath(); g.rect(tx, ty, ts, ts); g.clip();
    if (zi === 0) { // xà gỗ
      g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1;
      for (let k = 1; k < 3; k++) { g.beginPath(); g.moveTo(tx, ty + k * ts / 3); g.lineTo(tx + ts, ty + k * ts / 3); g.stroke(); }
      g.strokeStyle = 'rgba(255,220,170,0.08)'; g.beginPath(); g.moveTo(tx, ty + ts * 0.15); g.lineTo(tx + ts, ty + ts * 0.2); g.stroke();
    } else if (zi === 1) { // mái ngói vảy cá
      g.strokeStyle = 'rgba(0,0,0,0.28)'; g.lineWidth = 1;
      for (let r = 0; r < 4; r++) for (let k = -1; k < 4; k++) { g.beginPath(); g.arc(tx + (k + (r % 2) * 0.5) * ts / 3, ty + r * ts / 4, ts / 6, 0, Math.PI); g.stroke(); }
    } else if (zi === 2) { // đá phiến
      g.strokeStyle = 'rgba(0,0,0,0.25)';
      g.beginPath(); g.moveTo(tx, ty + ts * 0.5); g.lineTo(tx + ts, ty + ts * 0.5); g.moveTo(tx + ts * (0.3 + hash(x, y) * 0.4), ty); g.lineTo(tx + ts * (0.3 + hash(x, y) * 0.4), ty + ts * 0.5); g.moveTo(tx + ts * hash(y, x), ty + ts * 0.5); g.lineTo(tx + ts * hash(y, x), ty + ts); g.stroke();
    } else if (zi === 3) { // nóc cabin có đinh tán
      g.fillStyle = 'rgba(0,0,0,0.18)';
      for (let k = 0; k < 2; k++) for (let j = 0; j < 2; j++) { g.beginPath(); g.arc(tx + (k + 0.5) * ts / 2, ty + (j + 0.5) * ts / 2, 1.3, 0, 7); g.fill(); }
    } else { // đỉnh tường hoa văn vàng
      g.strokeStyle = 'rgba(255,215,107,0.25)'; g.lineWidth = 1;
      g.beginPath(); g.moveTo(tx + ts / 2, ty + ts * 0.2); g.lineTo(tx + ts * 0.8, ty + ts / 2); g.lineTo(tx + ts / 2, ty + ts * 0.8); g.lineTo(tx + ts * 0.2, ty + ts / 2); g.closePath(); g.stroke();
    }
    g.restore();
    // cạnh sáng / tối tạo khối
    g.fillStyle = 'rgba(255,255,255,0.25)';
    if (!isW(x, y - 1)) g.fillRect(px, py - h, ts, 2);
    if (!isW(x - 1, y)) g.fillRect(px, py - h, 2, ts);
    g.fillStyle = 'rgba(0,0,0,0.22)';
    if (!isW(x + 1, y)) g.fillRect(px + ts - 2, py - h, 2, ts);
    if (!below) g.fillRect(px, py - h + ts - 1, ts, 1);
  }
  function drawWallDecor(g, zi, px, fy, ts, h, v) {
    const cx = px + ts / 2;
    if (zi === 0) { // đèn dầu treo tường
      g.fillStyle = '#5a3b1c'; g.fillRect(cx - 1, fy + 1, 2, h * 0.3);
      g.fillStyle = '#ffd27a'; g.beginPath(); g.ellipse(cx, fy + h * 0.6, ts * 0.1, h * 0.3, 0, 0, 7); g.fill();
      g.fillStyle = '#8a5a2a'; g.fillRect(cx - ts * 0.12, fy + h * 0.85, ts * 0.24, h * 0.12);
    } else if (zi === 1) { // đèn lồng đỏ
      g.strokeStyle = '#3a1a10'; g.beginPath(); g.moveTo(cx, fy); g.lineTo(cx, fy + h * 0.2); g.stroke();
      g.fillStyle = '#e8402a'; g.beginPath(); g.ellipse(cx, fy + h * 0.55, ts * 0.16, h * 0.36, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd35a'; g.fillRect(cx - ts * 0.08, fy + h * 0.18, ts * 0.16, 2); g.fillRect(cx - ts * 0.08, fy + h * 0.9, ts * 0.16, 2);
    } else if (zi === 2) { // phao cứu sinh
      g.strokeStyle = '#ff6b4a'; g.lineWidth = h * 0.22; g.beginPath(); g.arc(cx, fy + h * 0.5, h * 0.32, 0, 7); g.stroke();
      g.strokeStyle = '#fff'; g.lineWidth = h * 0.22; g.beginPath(); g.arc(cx, fy + h * 0.5, h * 0.32, 0.3, 1.0); g.arc(cx, fy + h * 0.5, h * 0.32, 3.4, 4.1); g.stroke();
    } else if (zi === 3) { // cửa sổ tròn
      g.fillStyle = '#b9c2cc'; g.beginPath(); g.arc(cx, fy + h * 0.45, h * 0.4, 0, 7); g.fill();
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(cx, fy + h * 0.45, h * 0.28, 0, 7); g.fill();
    } else { // khung tranh vàng
      g.fillStyle = '#d9a93a'; g.fillRect(cx - ts * 0.22, fy + h * 0.1, ts * 0.44, h * 0.75);
      g.fillStyle = v < 0.08 ? '#3b6e4a' : '#2f4f8a'; g.fillRect(cx - ts * 0.17, fy + h * 0.2, ts * 0.34, h * 0.55);
      g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(cx + ts * 0.06, fy + h * 0.38, h * 0.1, 0, 7); g.fill();
    }
  }
  function drawFence(g, c, x, y) {
    const ts = R.ts, px = R.ox + x * ts, py = R.oy + y * ts, zi = R.zi;
    const top = py + ts * 0.12, hh = ts * 0.62;
    // bóng
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(px + 2, py + ts * 0.72, ts - 2, ts * 0.18);
    if (zi === 1) { // quầy hàng: thân gỗ + mặt quầy có hàng hoá
      g.fillStyle = '#7a4a24'; g.fillRect(px + 1, top + hh * 0.35, ts - 2, hh * 0.65);
      g.fillStyle = '#5c3518'; for (let k = 1; k < 3; k++) g.fillRect(px + k * ts / 3, top + hh * 0.35, 1.5, hh * 0.65);
      g.fillStyle = '#c98f4f'; g.fillRect(px, top, ts, hh * 0.38);
      g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(px, top, ts, 2);
      const goods = ['#ff6b4a', '#ffd35a', '#7ccf5a', '#ff9a3c', '#c56bff'];
      for (let k = 0; k < 3; k++) { g.fillStyle = goods[(x * 3 + y + k) % 5]; g.beginPath(); g.arc(px + ts * (0.22 + k * 0.28), top + hh * 0.12, ts * 0.09, 0, 7); g.fill(); }
    } else { // hàng rào gỗ thấp
      g.fillStyle = '#9a6a38';
      for (let k = 0; k < 3; k++) g.fillRect(px + ts * (0.12 + k * 0.32), top, ts * 0.14, hh);
      g.fillStyle = '#b98249'; g.fillRect(px, top + hh * 0.25, ts, hh * 0.16); g.fillRect(px, top + hh * 0.62, ts, hh * 0.16);
    }
  }

  // ======================= PHẦN 2: VẼ KHUNG HÌNH =======================
  R.draw = function (v) {
    const g = R.cx, P = R.P;
    if (!P) return;
    const time = v.time, dt = Math.min(0.05, Math.max(0, time - (R.lastT || time))); R.lastT = time;
    const s = v.s, ts = R.ts;
    // rung màn hình khi bị phát hiện
    let sx = 0, sy = 0;
    if (R.shake > 0) { sx = (Math.random() - 0.5) * R.shake; sy = (Math.random() - 0.5) * R.shake; R.shake = Math.max(0, R.shake - dt * 30); }
    g.setTransform(R.dpr, 0, 0, R.dpr, R.dpr * sx, R.dpr * sy);
    g.drawImage(R.floorL, 0, 0, R.w, R.h);

    // nước động & cầu thùng
    for (let c = 0; c < P.N; c++) if (P.tile[c] === T.WATER) drawWater(g, c, time, s.bridges.indexOf(c) >= 0);
    // vũng nước lấp lánh
    for (let c = 0; c < P.N; c++) if (P.tile[c] === T.SLIP) {
      const [x, y] = R.cellCenter(c), k = (time * 0.6 + c * 0.37) % 1;
      g.fillStyle = 'rgba(255,255,255,' + (0.5 * Math.sin(k * Math.PI)) + ')';
      g.beginPath(); g.ellipse(x - ts * 0.25 + k * ts * 0.5, y - ts * 0.1, ts * 0.08, ts * 0.03, 0.4, 0, 7); g.fill();
    }
    // đường đi tuần mờ
    if (v.paths) drawPatrolPaths(g, P, s);
    // vật phẩm
    P.items.forEach((it, i) => { if (!(s.items & (1 << i))) drawItem(g, it, time); });
    // ô đang bị nhìn
    const pulse = 0.5 + 0.5 * Math.sin(time * 5);
    const visAll = [];
    for (let i = 0; i < P.guards.length; i++) visAll.push(v.anim ? [] : C.vision(P, s, i));
    for (let i = 0; i < P.guards.length; i++) {
      const isDog = P.guards[i].t === 'cho';
      for (const c of visAll[i]) {
        const px = R.ox + (c % P.W) * ts, py = R.oy + (c / P.W | 0) * ts;
        g.fillStyle = isDog ? 'rgba(255,90,60,' + (0.16 + 0.1 * pulse) + ')' : 'rgba(255,70,50,' + (0.2 + 0.08 * pulse) + ')';
        g.fillRect(px + 1, py + 1, ts - 2, ts - 2);
        if (P.tile[c] === T.BUSH) continue;
        g.strokeStyle = 'rgba(255,90,70,' + (0.45 + 0.3 * pulse) + ')'; g.lineWidth = 1.5;
        g.strokeRect(px + 2, py + 2, ts - 4, ts - 4);
      }
    }

    // ---- tường vẽ trước, rồi từng hàng: bụi, thùng, len, nhân vật (để nhân vật không bị tường che mất) ----
    g.drawImage(R.wallL, 0, 0, R.w, R.h);
    const ents = entityList(v);
    const gOn = {}; // ô có kẻ canh đứng: không vẽ lớp bụi phía trước để khỏi che họ
    for (let i = 0; i < P.guards.length; i++) gOn[C.gCell(P, s, i)] = 1;
    for (let y = -1; y < P.H; y++) {
      if (y >= 0) {
        for (let x = 0; x < P.W; x++) { const c = x + y * P.W; if (P.tile[c] === T.BUSH) drawBush(g, c, time, false); }
        for (const c of s.yarn) if ((c / P.W | 0) === y) drawYarn(g, c, time);
        for (const c of s.crates) if ((c / P.W | 0) === y) drawCrate(g, c);
      }
      for (const e of ents) if (e.row === y) e.draw();
      if (y >= 0) for (let x = 0; x < P.W; x++) { const c = x + y * P.W; if (P.tile[c] === T.BUSH && !gOn[c]) drawBush(g, c, time, true, c === s.cat && !(v.anim)); }
    }

    // ---- PHẦN 3: ánh sáng ----
    drawLighting(g, v, visAll, time);
    // ---- PHẦN 4: hạt bay & hiệu ứng ----
    updateParticles(g, dt, time);
    drawFx(g, dt, v);

    // lớp giao diện trên bản đồ
    if (v.preview) {
      g.setLineDash([4, 3]); g.lineWidth = 1.6;
      for (let i = 0; i < P.guards.length; i++) for (const c of C.vision(P, v.preview, i)) {
        g.strokeStyle = 'rgba(255,225,140,0.85)';
        g.strokeRect(R.ox + (c % P.W) * ts + 4, R.oy + (c / P.W | 0) * ts + 4, ts - 8, ts - 8);
      }
      g.setLineDash([]);
    }
    if (v.hint) drawHint(g, v.hint, time);
    if (v.dirMode) drawDirMode(g, v.dirMode, time);
    if (R.flash > 0) { g.fillStyle = 'rgba(255,40,40,' + R.flash * 0.35 + ')'; g.fillRect(-20, -20, R.w + 40, R.h + 40); R.flash = Math.max(0, R.flash - dt * 2.5); }
    if (v.won) { g.fillStyle = 'rgba(255,220,120,0.12)'; g.fillRect(0, 0, R.w, R.h); }
  };

  function drawWater(g, c, time, bridged) {
    const P = R.P, ts = R.ts, px = R.ox + (c % P.W) * ts, py = R.oy + (c / P.W | 0) * ts;
    const gr = g.createLinearGradient(0, py, 0, py + ts);
    gr.addColorStop(0, '#1d5f8f'); gr.addColorStop(1, '#174b74');
    g.fillStyle = gr; g.fillRect(px, py, ts, ts);
    g.strokeStyle = 'rgba(160,220,255,0.35)'; g.lineWidth = 1.3;
    for (let k = 0; k < 2; k++) {
      const yy = py + ts * (0.3 + k * 0.4), ph = time * 2 + c + k * 2;
      g.beginPath();
      for (let xx = 0; xx <= ts; xx += 3) { const yv = yy + Math.sin(ph + xx * 0.35) * 1.8; if (xx === 0) g.moveTo(px + xx, yv); else g.lineTo(px + xx, yv); }
      g.stroke();
    }
    const tw = (Math.sin(time * 3 + c * 1.7) + 1) / 2;
    g.fillStyle = 'rgba(255,255,255,' + tw * 0.5 + ')'; g.fillRect(px + hash(c, 3) * ts, py + hash(c, 4) * ts, 2, 1.5);
    if (bridged) { // thùng chìm làm cầu
      g.fillStyle = '#7a5a33'; g.fillRect(px + 2, py + 3, ts - 4, ts - 6);
      g.fillStyle = '#9b7444'; for (let k = 0; k < 3; k++) g.fillRect(px + 3, py + 4 + k * (ts - 8) / 3, ts - 6, (ts - 8) / 3 - 2);
      g.strokeStyle = 'rgba(160,220,255,0.4)'; g.strokeRect(px + 2, py + 3, ts - 4, ts - 6);
    }
  }

  function drawPatrolPaths(g, P, s) {
    const ts = R.ts;
    P.guards.forEach((G, i) => {
      if (!G.seq || G.seq.length < 2) return;
      g.fillStyle = R.selGuard === i ? 'rgba(255,230,150,0.75)' : 'rgba(255,255,255,0.16)';
      const uniq = [...new Set(G.seq)];
      for (const c of uniq) { const [x, y] = R.cellCenter(c); g.beginPath(); g.arc(x, y + ts * 0.2, ts * 0.05, 0, 7); g.fill(); }
    });
  }

  // Danh sách nhân vật kèm vị trí đang chuyển động
  function entityList(v) {
    const P = R.P, s = v.s, a = v.anim, out = [];
    const k = a ? a.t : 1;
    for (let i = 0; i < P.guards.length; i++) {
      const c1 = C.gCell(P, s, i);
      const c0 = a ? C.gCell(P, a.from, i) : c1;
      let x = lerp(cxOf(c0), cxOf(c1), k), y = lerp(cyOf(c0), cyOf(c1), k);
      // Thằng Tí đi 2 ô: đi qua ô giữa thay vì cắt chéo
      if (a && P.guards[i].t === 'ti' && c0 !== c1) {
        const G = P.guards[i], i0 = a.from.g[P.gOff[i]], mid = G.seq[(i0 + 1) % G.seq.length];
        if (mid !== c1) {
          if (k < 0.5) { x = lerp(cxOf(c0), cxOf(mid), k * 2); y = lerp(cyOf(c0), cyOf(mid), k * 2); }
          else { x = lerp(cxOf(mid), cxOf(c1), k * 2 - 1); y = lerp(cyOf(mid), cyOf(c1), k * 2 - 1); }
        }
      }
      const moving = a && c0 !== c1;
      out.push({ row: Math.round((y - R.oy - R.ts / 2) / R.ts), draw: () => drawGuard(R.cx, P, s, i, x, y - R.ts * 0.06, v, moving) });
    }
    // mèo
    let cx = cxOf(s.cat), cy = cyOf(s.cat), dir = R.catDir == null ? 2 : R.catDir, jump = 0, fade = 1;
    if (a && a.ev && a.ev.path.length > 1) {
      const p = a.ev.path, seg = (p.length - 1) * k, si = Math.min(p.length - 2, Math.floor(seg)), f = seg - si;
      if (a.ev.pipe && si === p.length - 2) { cx = cxOf(p[si + 1]); cy = cyOf(p[si + 1]); fade = f; }
      else {
        cx = lerp(cxOf(p[si]), cxOf(p[si + 1]), f); cy = lerp(cyOf(p[si]), cyOf(p[si + 1]), f);
        const dx = cxOf(p[si + 1]) - cxOf(p[si]), dy = cyOf(p[si + 1]) - cyOf(p[si]);
        if (dx || dy) dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
      }
      if (a.ev.jump) jump = Math.sin(k * Math.PI) * R.ts * 0.6;
    }
    R.catDir = dir;
    const caught = !!v.caught;
    cy -= R.ts * 0.06;
    out.push({ row: Math.round((cy + R.ts * 0.06 - R.oy - R.ts / 2) / R.ts + 0.01), draw: () => {
      const inBush = !a && R.P.tile[s.cat] === T.BUSH;
      drawShadow(R.cx, cx, cy + R.ts * 0.28, R.ts * 0.3 * (1 - jump / R.ts * 0.6));
      R.cx.globalAlpha = fade;
      drawCatAt(R.cx, cx, cy - jump, R.ts, { dir, t: v.time, collar: v.cos && v.cos.collar, hat: v.cos && v.cos.hat,
        moving: !!a, pose: a ? a.ev && a.ev.pose : false, hidden: inBush, scared: caught, glow: true });
      R.cx.globalAlpha = 1;
    } });
    return out;
  }
  const lerp = (a, b, t) => a + (b - a) * t;

  // ---------- đồ vật ----------
  function drawShadow(g, x, y, r) {
    g.fillStyle = 'rgba(0,0,0,0.32)';
    g.beginPath(); g.ellipse(x, y, r, r * 0.38, 0, 0, 7); g.fill();
  }
  // Bụi nấp: vẽ 2 lớp (sau và trước nhân vật) để Mun "chui" vào trong
  function drawBush(g, c, time, front, catInside) {
    const [x, y] = R.cellCenter(c), ts = R.ts, zi = R.zi;
    const sw = Math.sin(time * 1.6 + c) * ts * 0.02;
    if (!front) { drawShadow(g, x, y + ts * 0.3, ts * 0.42); }
    if (zi === 0) { // chậu cây
      if (front) {
        g.fillStyle = '#b5532f'; g.beginPath(); g.moveTo(x - ts * 0.3, y + ts * 0.05); g.lineTo(x + ts * 0.3, y + ts * 0.05); g.lineTo(x + ts * 0.22, y + ts * 0.36); g.lineTo(x - ts * 0.22, y + ts * 0.36); g.closePath(); g.fill();
        g.fillStyle = '#d06a3d'; g.fillRect(x - ts * 0.33, y + ts * 0.02, ts * 0.66, ts * 0.08);
        leaves(g, x + sw, y - ts * 0.05, ts, ['#2f8a45', '#3fa856', '#62c46e'], 5, catInside ? 0.7 : 1, true);
      } else leaves(g, x + sw, y - ts * 0.2, ts, ['#226b35', '#2f8a45'], 4, 1, false);
    } else if (zi === 1) { // thúng tre
      if (front) {
        g.fillStyle = '#c99a52'; g.beginPath(); g.ellipse(x, y + ts * 0.12, ts * 0.42, ts * 0.26, 0, 0, Math.PI); g.lineTo(x - ts * 0.42, y - ts * 0.05); g.ellipse(x, y - ts * 0.05, ts * 0.42, ts * 0.12, 0, Math.PI, 0, true); g.closePath(); g.fill();
        g.strokeStyle = '#8a6430'; g.lineWidth = 1; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(x + k * ts * 0.16, y - ts * 0.08); g.lineTo(x + k * ts * 0.14, y + ts * 0.34); g.stroke(); }
        g.beginPath(); g.moveTo(x - ts * 0.42, y + ts * 0.1); g.quadraticCurveTo(x, y + ts * 0.2, x + ts * 0.42, y + ts * 0.1); g.stroke();
      } else { g.fillStyle = '#7a5a2a'; g.beginPath(); g.ellipse(x, y - ts * 0.05, ts * 0.42, ts * 0.13, 0, 0, 7); g.fill();
        g.fillStyle = '#ff9a3c'; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + (k - 1.5) * ts * 0.16, y - ts * 0.12, ts * 0.08, 0, 7); g.fill(); } }
    } else if (zi === 2) { // đống lưới
      if (front) {
        g.fillStyle = '#4f6d6a'; g.beginPath(); g.ellipse(x, y + ts * 0.08, ts * 0.44, ts * 0.3, 0, Math.PI * 1.05, Math.PI * 1.95, true); g.fill();
        g.strokeStyle = 'rgba(200,230,220,0.45)'; g.lineWidth = 0.8;
        for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(x + k * ts * 0.12, y - ts * 0.15); g.lineTo(x + k * ts * 0.12 + ts * 0.1, y + ts * 0.34); g.stroke(); g.beginPath(); g.moveTo(x + k * ts * 0.12, y - ts * 0.15); g.lineTo(x + k * ts * 0.12 - ts * 0.1, y + ts * 0.34); g.stroke(); }
        g.fillStyle = '#ffb02e'; g.beginPath(); g.arc(x + ts * 0.25, y - ts * 0.08, ts * 0.06, 0, 7); g.fill();
      } else { g.fillStyle = '#3c5754'; g.beginPath(); g.ellipse(x, y - ts * 0.1, ts * 0.36, ts * 0.22, 0, 0, 7); g.fill(); }
    } else if (zi === 3) { // cuộn dây thừng
      if (front) {
        for (let k = 0; k < 3; k++) { g.strokeStyle = k % 2 ? '#c9a46a' : '#b08a52'; g.lineWidth = ts * 0.1; g.beginPath(); g.ellipse(x, y + ts * 0.2 - k * ts * 0.12, ts * (0.4 - k * 0.04), ts * 0.14, 0, 0, Math.PI); g.stroke(); }
      } else { g.fillStyle = '#9b7a48'; g.beginPath(); g.ellipse(x, y - ts * 0.05, ts * 0.38, ts * 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#6b4f2a'; g.beginPath(); g.ellipse(x, y - ts * 0.05, ts * 0.14, ts * 0.07, 0, 0, 7); g.fill(); }
    } else { // bụi hoa
      if (front) {
        leaves(g, x + sw, y, ts, ['#2f7a4a', '#3d9a5a', '#58b66a'], 5, catInside ? 0.7 : 1, true);
        const fl = ['#ff7eb6', '#ffd35a', '#ffffff'];
        for (let k = 0; k < 4; k++) { g.fillStyle = fl[(c + k) % 3]; g.beginPath(); g.arc(x + sw + Math.cos(k * 1.7 + c) * ts * 0.25, y - ts * 0.05 + Math.sin(k * 2.3) * ts * 0.15, ts * 0.06, 0, 7); g.fill(); }
      } else leaves(g, x + sw, y - ts * 0.15, ts, ['#225c38', '#2f7a4a'], 4, 1, false);
    }
    if (front && catInside) { // đôi mắt Mun ló ra
      const bl = Math.sin(time * 2.1) > 0.96 ? 0.2 : 1;
      g.fillStyle = '#ffe14d';
      g.beginPath(); g.ellipse(x - ts * 0.09, y - ts * 0.02, ts * 0.05, ts * 0.045 * bl, 0, 0, 7); g.ellipse(x + ts * 0.09, y - ts * 0.02, ts * 0.05, ts * 0.045 * bl, 0, 0, 7); g.fill();
    }
  }
  function leaves(g, x, y, ts, cols, n, alpha, front) {
    g.globalAlpha = alpha;
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2;
      g.fillStyle = cols[k % cols.length];
      g.beginPath(); g.arc(x + Math.cos(a) * ts * 0.2, y + Math.sin(a) * ts * 0.12 - (front ? 0 : ts * 0.05), ts * 0.2, 0, 7); g.fill();
    }
    g.fillStyle = cols[cols.length - 1];
    g.beginPath(); g.arc(x - ts * 0.06, y - ts * 0.08, ts * 0.12, 0, 7); g.fill();
    g.globalAlpha = 1;
  }
  function drawCrate(g, c) {
    const [x, y] = R.cellCenter(c), ts = R.ts;
    const w = ts * 0.84, top = y - ts * 0.62, hh = ts * 0.9;
    drawShadow(g, x, y + ts * 0.3, ts * 0.45);
    g.fillStyle = '#9b6a32'; g.fillRect(x - w / 2, top + ts * 0.3, w, hh - ts * 0.3); // mặt trước
    g.fillStyle = '#c48a46'; g.fillRect(x - w / 2, top, w, ts * 0.32); // mặt trên
    g.strokeStyle = '#5e3c17'; g.lineWidth = 2;
    g.strokeRect(x - w / 2, top + ts * 0.3, w, hh - ts * 0.3);
    g.beginPath(); g.moveTo(x - w / 2, top + ts * 0.3); g.lineTo(x + w / 2, top + hh); g.moveTo(x + w / 2, top + ts * 0.3); g.lineTo(x - w / 2, top + hh); g.stroke();
    g.fillStyle = 'rgba(255,255,255,0.25)'; g.fillRect(x - w / 2, top, w, 2);
  }
  function drawYarn(g, c, time) {
    const [x, y] = R.cellCenter(c), ts = R.ts;
    drawShadow(g, x, y + ts * 0.2, ts * 0.22);
    g.fillStyle = '#ff6fa8'; g.beginPath(); g.arc(x, y, ts * 0.22, 0, 7); g.fill();
    g.strokeStyle = '#c23f7a'; g.lineWidth = 1.2;
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x, y, ts * 0.22, k * 0.8 + 0.3, k * 0.8 + 1.6); g.stroke(); }
    g.beginPath(); g.moveTo(x + ts * 0.15, y + ts * 0.15); g.quadraticCurveTo(x + ts * 0.4, y + ts * 0.3 + Math.sin(time * 3) * 3, x + ts * 0.45, y + ts * 0.05); g.stroke();
  }
  function drawNest(g, c) {
    const [x, y] = R.cellCenter(c), ts = R.ts;
    drawShadow(g, x, y + ts * 0.22, ts * 0.46);
    g.fillStyle = '#9a5a2a'; g.beginPath(); g.ellipse(x, y + ts * 0.08, ts * 0.44, ts * 0.32, 0, 0, 7); g.fill();
    g.strokeStyle = '#6b3c18'; g.lineWidth = 1; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x, y + ts * 0.08, Math.max(1, ts * 0.44 - k * ts / 40), Math.max(1, ts * 0.32 - k * ts / 40), 0, 0.2 + k, 1 + k); g.stroke(); }
    g.fillStyle = '#e85a6a'; g.beginPath(); g.ellipse(x, y + ts * 0.05, ts * 0.32, ts * 0.21, 0, 0, 7); g.fill();
    g.fillStyle = '#ff8a96'; g.beginPath(); g.ellipse(x - ts * 0.06, y + ts * 0.01, ts * 0.18, ts * 0.1, 0, 0, 7); g.fill();
  }
  function drawExitMark(g, c) {
    const [x, y] = R.cellCenter(c), ts = R.ts;
    // cửa sổ có rèm, ánh trăng hắt vào
    const gr = g.createRadialGradient(x, y, 1, x, y, ts * 0.6);
    gr.addColorStop(0, 'rgba(190,230,255,0.75)'); gr.addColorStop(1, 'rgba(190,230,255,0)');
    g.fillStyle = gr; g.fillRect(x - ts * 0.6, y - ts * 0.6, ts * 1.2, ts * 1.2);
    g.strokeStyle = '#dfe9ff'; g.lineWidth = 2;
    g.strokeRect(x - ts * 0.3, y - ts * 0.3, ts * 0.6, ts * 0.6);
    g.beginPath(); g.moveTo(x, y - ts * 0.3); g.lineTo(x, y + ts * 0.3); g.moveTo(x - ts * 0.3, y); g.lineTo(x + ts * 0.3, y); g.stroke();
    g.fillStyle = '#7fe0a0'; g.font = 'bold ' + (ts * 0.24 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('RA', x, y + ts * 0.42);
  }
  function drawItem(g, it, time) {
    const [x, y0] = R.cellCenter(it.cell), ts = R.ts;
    const y = y0 + Math.sin(time * 3 + it.cell) * ts * 0.05 - ts * 0.05;
    drawShadow(g, x, y0 + ts * 0.28, ts * (it.kind === 'F' ? 0.3 : 0.18));
    if (it.kind === 'c') {
      g.strokeStyle = '#ff4d6d'; g.lineWidth = ts * 0.09; g.beginPath(); g.ellipse(x, y, ts * 0.22, ts * 0.16, 0, 0, 7); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(x, y, ts * 0.22, ts * 0.16, 0, 3.6, 4.6); g.stroke();
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(x, y + ts * 0.18, ts * 0.08, 0, 7); g.fill();
      g.fillStyle = '#a07a10'; g.fillRect(x - 1, y + ts * 0.2, 2, ts * 0.05);
      sparkle(g, x + ts * 0.25, y - ts * 0.2, ts * 0.08, time * 4 + it.cell);
      return;
    }
    const big = it.kind === 'F', s = ts * (big ? 0.3 : 0.18);
    const tilt = Math.sin(time * 2 + it.cell) * 0.15;
    g.save(); g.translate(x, y); g.rotate(tilt);
    const gr = g.createLinearGradient(0, -s, 0, s);
    if (big) { gr.addColorStop(0, '#ffe27a'); gr.addColorStop(1, '#ff9a1c'); } else { gr.addColorStop(0, '#d8f2ff'); gr.addColorStop(1, '#6fbfef'); }
    g.fillStyle = gr;
    g.beginPath(); g.ellipse(0, 0, s, s * 0.55, 0, 0, 7); g.fill();
    g.beginPath(); g.moveTo(s * 0.8, 0); g.lineTo(s * 1.45, -s * 0.5); g.lineTo(s * 1.35, 0); g.lineTo(s * 1.45, s * 0.5); g.closePath(); g.fill();
    g.fillStyle = '#222'; g.beginPath(); g.arc(-s * 0.55, -s * 0.1, s * 0.12, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 1; g.beginPath(); g.arc(-s * 0.2, 0, s * 0.45, -0.9, 0.9); g.stroke();
    g.restore();
    if (big) sparkle(g, x + ts * 0.22, y - ts * 0.18, ts * 0.09, time * 3 + it.cell);
  }
  function sparkle(g, x, y, r, ph) {
    const k = (Math.sin(ph) + 1) / 2;
    if (k < 0.3) return;
    g.fillStyle = 'rgba(255,255,230,' + k + ')';
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r * 0.25, y); g.lineTo(x, y + r); g.lineTo(x - r * 0.25, y); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(x - r, y); g.lineTo(x, y + r * 0.25); g.lineTo(x + r, y); g.lineTo(x, y - r * 0.25); g.closePath(); g.fill();
  }

  // ---------- kẻ canh trên bản đồ ----------
  function drawGuard(g, P, s, i, x, y, v, moving) {
    const G = P.guards[i], ts = R.ts, d = C.gFace(P, s, i), t = v.time, o = P.gOff[i];
    const frozen = G.seq || G.t === 'quay' ? s.g[o + 1] > 0 : false;
    const tangled = (G.seq && s.g[o + 3] > 0) || (G.t === 'robot' && s.g[o + 2] > 0);
    const caughtMe = v.caught && v.caught.by === i;
    if (G.t === 'cho') return drawDog(g, x, y, ts, { awake: C.dogAwake(P, s, i), t, alert: caughtMe, ph: s.g[o], sl: G.sl, aw: G.aw });
    if (G.t === 'den') return drawLamp(g, x, y, ts, { dir: d, off: !!s.g[o + 3], t });
    if (G.t === 'robot') { drawRobot(g, x, y, ts, { dir: d, t, tangled }); if (tangled) drawTangle(g, x, y, ts, t); if (caughtMe) bubble(g, x, y - ts * 0.6, '!', '#ff4040', ts); return; }
    drawShadow(g, x, y + ts * 0.3, ts * 0.32);
    if (G.t === 'ngong') drawGoose(g, x, y, ts, { dir: d, t, moving, idx: i });
    else drawPerson(g, x, y, ts, { type: G.t, dir: d, t, moving, idx: i, zone: R.zi });
    if (tangled) drawTangle(g, x, y - ts * 0.2, ts, t);
    if (caughtMe) bubble(g, x, y - ts * (G.t === 'boss' ? 1.05 : 0.85), '!', '#ff4040', ts);
    else if (frozen) bubble(g, x, y - ts * (G.t === 'boss' ? 1.05 : 0.85), '?', '#ffd35a', ts);
  }
  function bubble(g, x, y, ch, col, ts) {
    g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, ts * 0.2, 0, 7); g.fill();
    g.beginPath(); g.moveTo(x - ts * 0.06, y + ts * 0.15); g.lineTo(x, y + ts * 0.3); g.lineTo(x + ts * 0.06, y + ts * 0.15); g.fill();
    g.fillStyle = col; g.font = '900 ' + (ts * 0.32 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(ch, x, y + 1);
  }
  function drawTangle(g, x, y, ts, t) {
    g.strokeStyle = '#ff6fa8'; g.lineWidth = 1.6;
    for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(x, y, ts * (0.3 + k * 0.04), ts * 0.14, t * 2 + k, 0, 7); g.stroke(); }
  }

  // ======================= PHẦN 3: ÁNH SÁNG =======================
  let blob = null;
  function lightBlob() {
    if (blob) return blob;
    blob = document.createElement('canvas'); blob.width = blob.height = 128;
    const g = blob.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.6)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return blob;
  }
  const tinted = {};
  function tintBlob(col) {
    if (tinted[col]) return tinted[col];
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    return (tinted[col] = c);
  }
  const LAMP_COL = { warm: 'rgba(255,190,90,0.55)', red: 'rgba(255,90,60,0.5)', cyan: 'rgba(120,220,255,0.45)', gold: 'rgba(255,215,120,0.5)' };

  function drawLighting(g, v, visAll, time) {
    const P = R.P, s = v.s, ts = R.ts, L = R.lightL, lg = L.getContext('2d');
    const sc = 0.5, b = lightBlob();
    lg.setTransform(1, 0, 0, 1, 0, 0);
    lg.globalCompositeOperation = 'source-over';
    lg.clearRect(0, 0, L.width, L.height);
    lg.fillStyle = 'rgba(6,8,32,' + DARK[R.zi] + ')';
    lg.fillRect(0, 0, L.width, L.height);
    lg.globalCompositeOperation = 'destination-out';
    const hole = (x, y, r, a) => { lg.globalAlpha = a; lg.drawImage(b, (x - r) * sc, (y - r) * sc, r * 2 * sc, r * 2 * sc); };
    // ánh sáng chung quanh vùng chơi để bé vẫn nhìn rõ
    for (let c = 0; c < P.N; c += 1) if (P.tile[c] !== T.WALL && ((c % P.W) + (c / P.W | 0)) % 2 === 0) hole(cxOf(c), cyOf(c), ts * 1.1, 0.3);
    // đèn tường
    const flick = 0.9 + Math.sin(time * 7) * 0.05 + Math.sin(time * 13) * 0.03;
    for (const l of R.lamps) hole(l.x, l.y, l.r * flick, 0.9);
    // mèo, vật phẩm, ổ, lối ra
    const [mx, my] = R.cellCenter(s.cat);
    hole(mx, my, ts * 2.2, 0.85);
    P.items.forEach((it, i) => { if (!(s.items & (1 << i))) hole(cxOf(it.cell), cyOf(it.cell), ts * (it.kind === 'F' ? 1.4 : 0.9), 0.8); });
    hole(cxOf(P.exit), cyOf(P.exit), ts * 1.3, 0.8);
    // chùm đèn pin của kẻ canh
    for (let i = 0; i < P.guards.length; i++) for (const c of visAll[i]) hole(cxOf(c), cyOf(c), ts * 0.95, 0.95);
    lg.globalAlpha = 1;
    g.drawImage(L, 0, 0, L.width, L.height, 0, 0, L.width / sc, L.height / sc);

    // quầng sáng cộng màu
    g.globalCompositeOperation = 'lighter';
    for (const l of R.lamps) { const tb = tintBlob(LAMP_COL[l.col]); const r = l.r * 0.8 * flick; g.globalAlpha = 0.5; g.drawImage(tb, l.x - r, l.y - r, r * 2, r * 2); }
    const warm = tintBlob('rgba(255,230,150,0.55)'), red = tintBlob('rgba(255,80,60,0.6)');
    for (let i = 0; i < P.guards.length; i++) {
      const isDog = P.guards[i].t === 'cho';
      for (const c of visAll[i]) { g.globalAlpha = 0.35; g.drawImage(isDog ? red : warm, cxOf(c) - ts * 0.7, cyOf(c) - ts * 0.7, ts * 1.4, ts * 1.4); }
    }
    const gold = tintBlob('rgba(255,200,80,0.6)');
    P.items.forEach((it, i) => { if (it.kind === 'F' && !(s.items & (1 << i))) { const r = ts * (0.8 + Math.sin(time * 3) * 0.1); g.globalAlpha = 0.6; g.drawImage(gold, cxOf(it.cell) - r, cyOf(it.cell) - r, r * 2, r * 2); } });
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
  }

  // ======================= PHẦN 4: HẠT BAY & HIỆU ỨNG =======================
  function updateParticles(g, dt, time) {
    const P = R.P, ts = R.ts, zi = R.zi;
    const want = Math.min(40, Math.round(P.W * P.H / 4));
    while (R.parts.length < want) R.parts.push(newPart(true));
    g.globalCompositeOperation = zi === 3 ? 'source-over' : 'lighter';
    for (const p of R.parts) {
      p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (zi === 3) { // mưa phùn trên boong
        g.strokeStyle = 'rgba(170,210,255,0.45)'; g.lineWidth = 1;
        g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03); g.stroke();
      } else {
        const a = Math.max(0, Math.min(1, p.life, (p.max - p.life))) * (0.5 + 0.5 * Math.sin(time * 4 + p.ph));
        g.fillStyle = p.col.replace('A', a.toFixed(2));
        g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill();
      }
      if (p.life <= 0 || p.y > R.h + 10 || p.y < -10) Object.assign(p, newPart(false));
    }
    g.globalCompositeOperation = 'source-over';
  }
  function newPart(init) {
    const P = R.P, ts = R.ts, zi = R.zi;
    const x = R.ox + Math.random() * P.W * ts, y = R.oy + Math.random() * P.H * ts;
    const max = 3 + Math.random() * 4;
    if (zi === 0) return { x, y, vx: (Math.random() - 0.5) * 6, vy: -2 - Math.random() * 4, r: 1 + Math.random(), life: max, max, ph: Math.random() * 6, col: 'rgba(255,230,180,A)' };
    if (zi === 1) return { x, y, vx: (Math.random() - 0.5) * 10, vy: -10 - Math.random() * 10, r: 1 + Math.random() * 1.2, life: max, max, ph: Math.random() * 6, col: 'rgba(255,150,70,A)' };
    if (zi === 2) return { x, y, vx: (Math.random() - 0.5) * 14, vy: (Math.random() - 0.5) * 10, r: 1.5 + Math.random(), life: max, max, ph: Math.random() * 6, col: 'rgba(190,255,140,A)' };
    if (zi === 3) return { x: x + 30, y: init ? y : R.oy - 10, vx: -40, vy: 260 + Math.random() * 80, r: 1, life: 4, max: 4, ph: 0 };
    return { x, y, vx: (Math.random() - 0.5) * 4, vy: -3 - Math.random() * 3, r: 0.8 + Math.random(), life: max, max, ph: Math.random() * 6, col: 'rgba(255,240,170,A)' };
  }

  R.addFx = function (f) {
    f.t = 0;
    if (f.type === 'burst' || f.type === 'splash' || f.type === 'spark') {
      const [x, y] = R.cellCenter(f.c);
      f.ps = [];
      const n = f.type === 'spark' ? 14 : 18;
      for (let k = 0; k < n; k++) {
        const a = Math.random() * Math.PI * 2, sp = (f.type === 'splash' ? 60 : 90) * (0.5 + Math.random());
        f.ps.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (f.type === 'splash' ? 80 : 30), life: 0.5 + Math.random() * 0.4 });
      }
    }
    R.fx.push(f);
  };
  function drawFx(g, dt, v) {
    const ts = R.ts;
    for (let i = R.fx.length - 1; i >= 0; i--) {
      const f = R.fx[i]; f.t += dt;
      if (f.type === 'meow') { // vòng sóng âm
        const [x, y] = R.cellCenter(f.c), rad = C.CFG.MEOW_RADIUS * ts;
        for (let k = 0; k < 3; k++) {
          const p = f.t * 1.4 - k * 0.18; if (p < 0 || p > 1) continue;
          g.strokeStyle = 'rgba(255,210,90,' + (1 - p) + ')'; g.lineWidth = 3;
          g.beginPath(); g.arc(x, y, p * rad, 0, 7); g.stroke();
        }
        g.fillStyle = 'rgba(255,230,140,' + Math.max(0, 1 - f.t) + ')'; g.font = '900 ' + (ts * 0.5 | 0) + 'px sans-serif'; g.textAlign = 'center';
        g.fillText('Meo~', x, y - ts * 0.7 - f.t * 20);
        if (f.t > 1.1) R.fx.splice(i, 1);
      } else if (f.type === 'pose') {
        const [x, y] = R.cellCenter(f.c);
        g.strokeStyle = 'rgba(180,230,255,' + Math.max(0, 1 - f.t * 1.5) + ')'; g.lineWidth = 2;
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3 + f.t; g.beginPath(); g.moveTo(x, y - ts * 0.2); g.lineTo(x + Math.cos(a) * ts * 0.6, y - ts * 0.2 + Math.sin(a) * ts * 0.6); g.stroke(); }
        if (f.t > 0.7) R.fx.splice(i, 1);
      } else if (f.ps) {
        let alive = false;
        for (const p of f.ps) {
          p.life -= dt; if (p.life <= 0) continue; alive = true;
          p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 220 * dt;
          g.fillStyle = f.type === 'splash' ? 'rgba(170,220,255,' + p.life + ')' : f.type === 'spark' ? 'rgba(255,220,90,' + p.life * 1.5 + ')' : (f.color || '#fff');
          g.globalAlpha = Math.min(1, p.life * 2);
          g.beginPath(); g.arc(p.x, p.y, f.type === 'spark' ? 1.6 : 2.4, 0, 7); g.fill();
          g.globalAlpha = 1;
        }
        if (!alive) R.fx.splice(i, 1);
      } else if (f.type === 'text') {
        const [x, y] = R.cellCenter(f.c), a = Math.max(0, 1 - f.t / 1.2);
        g.globalAlpha = a; g.font = '900 ' + (ts * 0.42 | 0) + 'px sans-serif'; g.textAlign = 'center';
        g.lineWidth = 4; g.strokeStyle = 'rgba(0,0,0,0.6)'; g.strokeText(f.text, x, y - ts * 0.6 - f.t * 30);
        g.fillStyle = f.color; g.fillText(f.text, x, y - ts * 0.6 - f.t * 30);
        g.globalAlpha = 1;
        if (f.t > 1.2) R.fx.splice(i, 1);
      } else if (f.type === 'tangle') { if (f.t > 0.3) R.fx.splice(i, 1); }
      else R.fx.splice(i, 1);
    }
  }

  function drawHint(g, h, time) {
    const ts = R.ts, b = 0.6 + 0.4 * Math.sin(time * 6);
    h.forEach((st, k) => {
      const [x, y] = R.cellCenter(st.c);
      g.fillStyle = 'rgba(110,231,160,' + (0.35 * b) + ')'; g.beginPath(); g.arc(x, y, ts * 0.38, 0, 7); g.fill();
      paw(g, x, y + ts * 0.05, ts * 0.22, 'rgba(120,255,170,0.95)');
      g.fillStyle = '#0c3a20'; g.font = '900 ' + (ts * 0.26 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(String(k + 1), x, y + ts * 0.07);
      if (st.a.length === 1 && 'URDL'.indexOf(st.a) < 0 || st.a.length === 2) {
        const lab = { W: '⏸', M: '♪', P: '❄', G: '✂' }[st.a] || (st.a[0] === 'J' ? '⤴' : '◎');
        g.fillStyle = '#eaffef'; g.font = '900 ' + (ts * 0.3 | 0) + 'px sans-serif'; g.fillText(lab, x + ts * 0.3, y - ts * 0.3);
      }
    });
  }
  function paw(g, x, y, r, col) {
    g.fillStyle = col;
    g.beginPath(); g.ellipse(x, y + r * 0.3, r * 0.6, r * 0.5, 0, 0, 7); g.fill();
    for (let k = 0; k < 4; k++) { const a = -2.4 + k * 0.55; g.beginPath(); g.arc(x + Math.cos(a) * r * 0.85, y + Math.sin(a) * r * 0.75, r * 0.22, 0, 7); g.fill(); }
  }
  function drawDirMode(g, dm, time) {
    const ts = R.ts, b = 0.5 + 0.5 * Math.sin(time * 8);
    for (let d = 0; d < 4; d++) {
      const t = dm.targets[d]; if (t < 0) continue;
      const [x, y] = R.cellCenter(t);
      g.fillStyle = 'rgba(255,224,102,' + (0.25 + 0.25 * b) + ')'; g.fillRect(x - ts * 0.45, y - ts * 0.45, ts * 0.9, ts * 0.9);
      g.strokeStyle = '#ffe066'; g.lineWidth = 3; g.strokeRect(x - ts * 0.42, y - ts * 0.42, ts * 0.84, ts * 0.84);
      g.fillStyle = '#3a2200'; g.font = '900 ' + (ts * 0.45 | 0) + 'px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(['▲', '▶', '▼', '◀'][d], x, y + 1);
    }
  }

  // ======================= PHẦN 5: HÌNH NHÂN VẬT =======================
  // Mèo Mun. o: { dir, t, collar, hat, moving, pose, hidden, scared }
  function drawCatAt(g, x, y, ts, o) {
    if (o.hidden) return; // đang nấp: chỉ hiện đôi mắt (vẽ trong drawBush)
    const t = o.t || 0, dir = o.dir == null ? 2 : o.dir;
    const breath = 1 + Math.sin(t * 2.4) * 0.025;
    const s = ts / 40; // tỉ lệ (thiết kế cho ô 40px)
    g.save(); g.translate(x, y + ts * 0.12);
    if (o.scared) g.translate(0, -Math.abs(Math.sin(t * 20)) * 3);
    const flip = dir === 3 ? -1 : 1;
    g.scale(s * flip, s * breath);
    const fur = o.pose ? '#8a93a3' : '#17171f', fur2 = o.pose ? '#a7b0bf' : '#2a2a38';
    // đuôi vẫy
    const tw = Math.sin(t * 3) * 0.5;
    g.strokeStyle = fur; g.lineWidth = 4.5; g.lineCap = 'round';
    g.beginPath();
    if (dir === 1 || dir === 3) { g.moveTo(-10, 2); g.quadraticCurveTo(-22, -4 + tw * 6, -18, -18 + tw * 4); }
    else { g.moveTo(8, 4); g.quadraticCurveTo(20, 0 + tw * 6, 16, -14 + tw * 5); }
    g.stroke();
    // thân
    g.fillStyle = fur;
    g.beginPath(); g.ellipse(0, 2, dir === 1 || dir === 3 ? 13 : 10, 9, 0, 0, 7); g.fill();
    // chân
    const step = o.moving ? Math.sin(t * 20) * 2 : 0;
    g.fillRect(-8, 7, 4, 5 + step); g.fillRect(4, 7, 4, 5 - step);
    // đầu
    const hx = dir === 1 || dir === 3 ? 8 : 0, hy = -9;
    g.beginPath(); g.arc(hx, hy, 9.5, 0, 7); g.fill();
    // tai
    g.beginPath(); g.moveTo(hx - 9, hy - 3); g.lineTo(hx - 7, hy - 15); g.lineTo(hx - 1, hy - 8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(hx + 9, hy - 3); g.lineTo(hx + 7, hy - 15); g.lineTo(hx + 1, hy - 8); g.closePath(); g.fill();
    g.fillStyle = '#e88aa0';
    g.beginPath(); g.moveTo(hx - 7.5, hy - 5); g.lineTo(hx - 6.5, hy - 12); g.lineTo(hx - 3, hy - 8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(hx + 7.5, hy - 5); g.lineTo(hx + 6.5, hy - 12); g.lineTo(hx + 3, hy - 8); g.closePath(); g.fill();
    // viền sáng (ánh trăng)
    g.strokeStyle = fur2; g.lineWidth = 1.5; g.beginPath(); g.arc(hx, hy, 9, 3.6, 5.2); g.stroke();
    // vòng cổ
    if (o.collar) {
      const col = o.collar === 'rainbow' ? (() => { const gr = g.createLinearGradient(hx - 8, 0, hx + 8, 0); ['#f55', '#fb3', '#5d5', '#5af', '#a5f'].forEach((c, k) => gr.addColorStop(k / 4, c)); return gr; })() : o.collar;
      g.strokeStyle = col; g.lineWidth = 3; g.beginPath(); g.ellipse(hx, hy + 8, 7.5, 2.5, 0, 0, Math.PI); g.stroke();
      g.fillStyle = '#ffd34d'; g.beginPath(); g.arc(hx, hy + 11.5, 2.2, 0, 7); g.fill();
    }
    // mặt
    if (dir !== 0) {
      const blink = (Math.sin(t * 1.3) > 0.985 || Math.sin(t * 0.7 + 2) > 0.995) ? 0.15 : 1;
      const ex = dir === 2 ? [-3.8, 3.8] : [1.5, 6.5];
      for (const e of ex) {
        g.fillStyle = o.pose ? '#cfd6e0' : '#ffe14d';
        g.beginPath(); g.ellipse(hx + e - (dir === 2 ? 0 : 3), hy - 1, 2.6, 3 * blink, 0, 0, 7); g.fill();
        if (!o.pose && blink > 0.5) { g.fillStyle = '#111'; g.beginPath(); g.ellipse(hx + e - (dir === 2 ? 0 : 3) + (dir === 1 || dir === 3 ? 0.6 : 0), hy - 1, 0.9, 2.4, 0, 0, 7); g.fill(); }
      }
      g.fillStyle = '#ff9aac'; g.beginPath(); g.arc(hx + (dir === 2 ? 0 : 4), hy + 3, 1.2, 0, 7); g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 0.7;
      g.beginPath(); g.moveTo(hx + (dir === 2 ? -3 : 5), hy + 3); g.lineTo(hx + (dir === 2 ? -11 : 13), hy + 2); g.moveTo(hx + (dir === 2 ? 3 : 5), hy + 4); g.lineTo(hx + (dir === 2 ? 11 : 13), hy + 5); g.stroke();
      if (o.scared) { g.fillStyle = '#fff'; g.font = 'bold 10px sans-serif'; g.fillText('!', hx + 10, hy - 14); }
    }
    // mũ
    drawHat(g, o.hat, hx, hy, dir);
    g.restore();
  }
  function drawHat(g, hat, hx, hy, dir) {
    if (!hat || hat === 'none') return;
    if (hat === 'nonla') {
      g.fillStyle = '#e8d28f'; g.beginPath(); g.moveTo(hx - 14, hy - 7); g.lineTo(hx, hy - 20); g.lineTo(hx + 14, hy - 7); g.closePath(); g.fill();
      g.strokeStyle = '#b89a50'; g.lineWidth = 0.8; for (let k = 1; k < 4; k++) { g.beginPath(); g.moveTo(hx - 14 + k * 3.5, hy - 7 - k * 3.2); g.lineTo(hx + 14 - k * 3.5, hy - 7 - k * 3.2); g.stroke(); }
    } else if (hat === 'no') {
      g.fillStyle = '#ff6fa8'; g.beginPath(); g.moveTo(hx + 4, hy - 12); g.lineTo(hx - 4, hy - 17); g.lineTo(hx - 3, hy - 8); g.closePath(); g.moveTo(hx + 4, hy - 12); g.lineTo(hx + 12, hy - 17); g.lineTo(hx + 11, hy - 8); g.closePath(); g.fill();
      g.beginPath(); g.arc(hx + 4, hy - 12, 2.5, 0, 7); g.fill();
    } else if (hat === 'ninja') {
      g.fillStyle = '#c0392b'; g.fillRect(hx - 10, hy - 8, 20, 4);
      g.beginPath(); g.moveTo(hx - 10, hy - 7); g.quadraticCurveTo(hx - 18, hy - 10, hx - 20, hy - 2); g.lineTo(hx - 16, hy - 4); g.closePath(); g.fill();
    } else if (hat === 'thamtu') {
      g.fillStyle = '#8a6a3a'; g.beginPath(); g.ellipse(hx, hy - 9, 12, 4, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(hx, hy - 13, 8, 6, 0, Math.PI, 0); g.fill();
      g.fillStyle = '#5a4020'; g.fillRect(hx - 8, hy - 12, 16, 2);
    } else if (hat === 'phuthuy') {
      g.fillStyle = '#5b3fa8'; g.beginPath(); g.moveTo(hx - 13, hy - 8); g.lineTo(hx + 4, hy - 30); g.lineTo(hx + 13, hy - 8); g.closePath(); g.fill();
      g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(hx + 2, hy - 16, 2, 0, 7); g.fill();
    } else if (hat === 'vuongmien') {
      g.fillStyle = '#ffd34d'; g.beginPath(); g.moveTo(hx - 9, hy - 9); g.lineTo(hx - 9, hy - 18); g.lineTo(hx - 4.5, hy - 13); g.lineTo(hx, hy - 20); g.lineTo(hx + 4.5, hy - 13); g.lineTo(hx + 9, hy - 18); g.lineTo(hx + 9, hy - 9); g.closePath(); g.fill();
      g.fillStyle = '#e84a4a'; g.beginPath(); g.arc(hx, hy - 12, 1.8, 0, 7); g.fill();
    }
  }

  // Người (bác bảo vệ, chú gác cổng, Thằng Tí, các trùm)
  const STYLE = {
    bv: { shirt: '#2f4fa8', pants: '#1f2a4a', hat: 'cap', hatCol: '#1c2a5a', skin: '#f1c49a' },
    quay: { shirt: '#3f8a4a', pants: '#2a3a2a', hat: 'helmet', hatCol: '#2f6a38', skin: '#e9b98c' },
    ti: { shirt: '#ff9a3c', pants: '#3a5aa8', hat: 'kidcap', hatCol: '#e8402a', skin: '#f6cfa6', small: true },
  };
  const BOSS = [
    { shirt: '#7a3a8a', pants: '#3a1f4a', hat: 'bun', hatCol: '#d8d8d8', skin: '#f1c49a', name: 'Bà Tư' },
    { shirt: '#c0392b', pants: '#2a2a2a', hat: 'cap', hatCol: '#222', skin: '#e0a878', name: 'Chú Ba' },
    { shirt: '#2a6f8a', pants: '#24384a', hat: 'nonla', hatCol: '#e8d28f', skin: '#d99a6a', name: 'Ông Năm' },
    { shirt: '#1f2a4a', pants: '#14182a', hat: 'captain', hatCol: '#fff', skin: '#f1c49a', beard: '#d0402a', name: 'Thuyền Trưởng' },
    { shirt: '#5a2a7a', pants: '#2a1a3a', hat: 'khandong', hatCol: '#1a1a1a', skin: '#f1c49a', beard: '#ddd', name: 'Bá Hộ' },
  ];
  function drawPerson(g, x, y, ts, o) {
    const st = o.type === 'boss' ? BOSS[o.zone] : STYLE[o.type];
    const t = o.t, dir = o.dir;
    const sc = (o.type === 'boss' ? 1.25 : st.small ? 0.85 : 1) * ts / 40;
    g.save(); g.translate(x, y + ts * 0.2); g.scale(dir === 3 ? -sc : sc, sc);
    const bob = o.moving ? Math.abs(Math.sin(t * 18)) * 2 : Math.sin(t * 2 + o.idx) * 0.6;
    const leg = o.moving ? Math.sin(t * 18) * 3 : 0;
    // chân
    g.fillStyle = st.pants; g.fillRect(-6, -6, 5, 10 + leg); g.fillRect(1, -6, 5, 10 - leg);
    g.fillStyle = '#222'; g.fillRect(-7, 3 + leg, 6, 3); g.fillRect(1, 3 - leg, 6, 3);
    g.translate(0, -bob);
    // áo
    const gr = g.createLinearGradient(-10, -24, 10, -4);
    gr.addColorStop(0, shade(st.shirt, 0.18)); gr.addColorStop(1, shade(st.shirt, -0.2));
    g.fillStyle = gr; roundRect(g, -10, -24, 20, 20, 6); g.fill();
    if (o.type === 'bv') { g.fillStyle = '#ffd35a'; g.fillRect(dir === 2 ? -6 : 2, -20, 4, 4); }
    if (o.type === 'boss' && o.zone === 4) { g.fillStyle = '#ffd35a'; g.fillRect(-1, -24, 2, 20); }
    // tay cầm đèn pin hướng nhìn
    g.fillStyle = st.skin;
    if (dir === 1 || dir === 3) { g.fillRect(4, -16, 9, 4); g.fillStyle = '#555'; g.fillRect(12, -17, 6, 6); g.fillStyle = '#fff6b0'; g.fillRect(17, -16, 2, 4); }
    else if (dir === 2) { g.fillRect(6, -14, 4, 7); g.fillStyle = '#555'; g.fillRect(5, -8, 6, 5); g.fillStyle = '#fff6b0'; g.fillRect(6, -4, 4, 2); }
    else { g.fillRect(-11, -18, 4, 8); }
    // đầu
    const hx = 0, hy = -32;
    g.fillStyle = st.skin; g.beginPath(); g.arc(hx, hy, 9, 0, 7); g.fill();
    if (st.beard) { g.fillStyle = st.beard; g.beginPath(); g.ellipse(hx + (dir === 2 ? 0 : 3), hy + 6, 6, 5, 0, 0, Math.PI); g.fill(); }
    if (dir !== 0) {
      const blink = Math.sin(t * 1.1 + o.idx * 2) > 0.97 ? 0.2 : 1;
      g.fillStyle = '#222';
      if (dir === 2) { g.beginPath(); g.ellipse(hx - 3.5, hy, 1.4, 1.8 * blink, 0, 0, 7); g.ellipse(hx + 3.5, hy, 1.4, 1.8 * blink, 0, 0, 7); g.fill();
        g.fillStyle = 'rgba(220,90,90,0.35)'; g.beginPath(); g.arc(hx - 5.5, hy + 3, 1.8, 0, 7); g.arc(hx + 5.5, hy + 3, 1.8, 0, 7); g.fill(); }
      else { g.beginPath(); g.ellipse(hx + 4.5, hy, 1.4, 1.8 * blink, 0, 0, 7); g.fill(); }
      if (o.type === 'boss') { g.strokeStyle = '#222'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(hx - 6, hy - 4); g.lineTo(hx - 1.5, hy - 2.5); g.moveTo(hx + 6, hy - 4); g.lineTo(hx + 1.5, hy - 2.5); g.stroke(); }
    } else { g.fillStyle = shade(st.skin, -0.25); g.beginPath(); g.arc(hx, hy + 1, 8, 0, Math.PI); g.fill(); }
    // mũ
    g.fillStyle = st.hatCol;
    if (st.hat === 'cap') { g.beginPath(); g.arc(hx, hy - 2, 9.5, Math.PI, 0); g.fill(); if (dir !== 0) { g.fillRect(dir === 2 ? hx - 8 : hx, hy - 4, dir === 2 ? 16 : 13, 3); } g.fillStyle = '#ffd35a'; if (dir === 2) g.fillRect(hx - 1.5, hy - 9, 3, 3); }
    else if (st.hat === 'helmet') { g.beginPath(); g.arc(hx, hy - 1, 10.5, Math.PI, 0); g.fill(); g.fillStyle = 'rgba(255,255,255,0.3)'; g.fillRect(hx - 6, hy - 9, 3, 6); }
    else if (st.hat === 'kidcap') { g.beginPath(); g.arc(hx, hy - 2, 9.5, Math.PI, 0); g.fill(); g.fillRect(hx - 13, hy - 4, 8, 3); }
    else if (st.hat === 'bun') { g.beginPath(); g.arc(hx, hy - 3, 9.5, Math.PI, 0); g.fill(); g.beginPath(); g.arc(hx - (dir === 2 ? 0 : 7), hy - 12, 5, 0, 7); g.fill(); g.fillStyle = '#c94a7a'; g.fillRect(hx - 2, hy - 15, 8, 1.5); }
    else if (st.hat === 'nonla') { g.beginPath(); g.moveTo(hx - 17, hy - 3); g.lineTo(hx, hy - 20); g.lineTo(hx + 17, hy - 3); g.closePath(); g.fill(); g.strokeStyle = '#b89a50'; g.lineWidth = 1; g.beginPath(); g.moveTo(hx - 11, hy - 8); g.lineTo(hx + 11, hy - 8); g.stroke(); }
    else if (st.hat === 'captain') { g.fillRect(hx - 10, hy - 12, 20, 7); g.fillStyle = '#1f2a4a'; g.fillRect(hx - 11, hy - 6, 22, 3); g.fillStyle = '#ffd35a'; g.beginPath(); g.arc(hx, hy - 9, 2, 0, 7); g.fill(); }
    else if (st.hat === 'khandong') { g.beginPath(); g.ellipse(hx, hy - 6, 11, 6, 0, Math.PI, 0); g.fill(); g.strokeStyle = '#3a3a3a'; g.lineWidth = 1; for (let k = 0; k < 3; k++) { g.beginPath(); g.ellipse(hx, hy - 6 + k * 1.5, 11, 6, 0, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); } }
    g.restore();
  }
  function roundRect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }

  function drawDog(g, x, y, ts, o) {
    const s = ts / 40;
    drawShadow(g, x, y + ts * 0.28, ts * 0.38);
    g.save(); g.translate(x, y + ts * 0.15); g.scale(s, s);
    const fur = '#1c1c22';
    if (!o.awake) { // nằm cuộn tròn ngủ
      const br = Math.sin(o.t * 2) * 0.8;
      g.fillStyle = fur; g.beginPath(); g.ellipse(0, 0, 15, 9 + br, 0, 0, 7); g.fill();
      g.beginPath(); g.ellipse(-9, -3, 8, 7, 0, 0, 7); g.fill();
      g.fillStyle = '#2c2c36'; g.beginPath(); g.ellipse(-14, -8, 4, 6, -0.6, 0, 7); g.fill();
      g.strokeStyle = '#555'; g.lineWidth = 1; g.beginPath(); g.moveTo(-12, -3); g.lineTo(-8, -3); g.stroke();
      g.fillStyle = '#c0392b'; g.fillRect(-4, -4, 3, 7);
      g.fillStyle = '#cfe4ff'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center';
      const z = (o.t * 0.8) % 1;
      g.globalAlpha = 1 - z; g.fillText('z', 6 + z * 6, -14 - z * 10); g.globalAlpha = 1;
      g.font = 'bold 7px sans-serif'; g.fillText('z', 3, -10);
      // đếm lượt tới khi thức dậy
      const left = o.sl - o.ph;
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = 'bold 9px sans-serif'; g.fillText('⏰' + left, 14, 10);
    } else { // ngồi dậy, tai dựng, mũi đánh hơi
      const sn = Math.sin(o.t * 10) * 0.8;
      g.fillStyle = fur; g.beginPath(); g.ellipse(0, 0, 11, 11, 0, 0, 7); g.fill();
      g.beginPath(); g.arc(0, -13, 9, 0, 7); g.fill();
      g.beginPath(); g.moveTo(-8, -18); g.lineTo(-6, -27); g.lineTo(-2, -19); g.fill(); g.beginPath(); g.moveTo(8, -18); g.lineTo(6, -27); g.lineTo(2, -19); g.fill();
      g.fillStyle = '#3a3a46'; g.beginPath(); g.ellipse(0, -9 + sn * 0.3, 5, 4, 0, 0, 7); g.fill();
      g.fillStyle = '#000'; g.beginPath(); g.arc(0, -11 + sn * 0.3, 2, 0, 7); g.fill();
      g.fillStyle = '#ffdd55'; g.beginPath(); g.arc(-4, -15, 1.6, 0, 7); g.arc(4, -15, 1.6, 0, 7); g.fill();
      g.fillStyle = '#c0392b'; g.fillRect(-7, -5, 14, 3);
      g.fillStyle = 'rgba(255,255,255,0.8)'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center';
      g.fillText('⏰' + (o.sl + o.aw - o.ph), 15, 10);
      if (o.alert) { g.fillStyle = '#ff4040'; g.font = '900 14px sans-serif'; g.fillText('!', 0, -32); }
    }
    g.restore();
  }
  function drawLamp(g, x, y, ts, o) {
    const s = ts / 40;
    drawShadow(g, x, y + ts * 0.3, ts * 0.3);
    g.save(); g.translate(x, y + ts * 0.3); g.scale(s, s);
    // chân đế + cột đèn
    g.fillStyle = '#3a3f4a'; g.beginPath(); g.ellipse(0, 0, 11, 4.5, 0, 0, 7); g.fill();
    const pg = g.createLinearGradient(-3, 0, 3, 0); pg.addColorStop(0, '#5a606c'); pg.addColorStop(0.5, '#9aa2b0'); pg.addColorStop(1, '#4a505a');
    g.fillStyle = pg; g.fillRect(-2.5, -34, 5, 34);
    // dây điện (gặm được)
    g.strokeStyle = o.off ? '#777' : '#222'; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(2, -6); g.quadraticCurveTo(10, 0, 14, -2); g.stroke();
    // đầu đèn xoay theo hướng chiếu
    g.save(); g.translate(0, -36);
    const ang = [-Math.PI / 2, 0, Math.PI / 2, Math.PI][o.dir];
    g.rotate(ang);
    if (!o.off) { // chùm sáng nhỏ ở miệng đèn
      const bg = g.createRadialGradient(14, 0, 1, 14, 0, 18);
      bg.addColorStop(0, 'rgba(255,250,190,0.9)'); bg.addColorStop(1, 'rgba(255,250,190,0)');
      g.fillStyle = bg; g.beginPath(); g.moveTo(10, -6); g.lineTo(32, -14); g.lineTo(32, 14); g.lineTo(10, 6); g.closePath(); g.fill();
    }
    const hg = g.createLinearGradient(0, -8, 0, 8); hg.addColorStop(0, '#59616e'); hg.addColorStop(1, '#262a31');
    g.fillStyle = hg; roundRect(g, -8, -8, 20, 16, 4); g.fill();
    g.fillStyle = o.off ? '#4a4a4a' : '#fff6b0'; g.beginPath(); g.ellipse(12, 0, 3.5, 7, 0, 0, 7); g.fill();
    g.restore();
    if (o.off) { // dây bị gặm đứt, tia lửa nhỏ
      g.strokeStyle = '#ffcc33'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(9, -6); g.lineTo(12, -10); g.moveTo(11, -4); g.lineTo(15, -6); g.stroke();
      g.fillStyle = '#ccc'; g.font = 'bold 9px sans-serif'; g.textAlign = 'center'; g.fillText('tắt', 0, 12);
    }
    g.restore();
  }
  function drawGoose(g, x, y, ts, o) {
    const s = ts / 40, dir = o.dir;
    g.save(); g.translate(x, y + ts * 0.2); g.scale(dir === 3 ? -s : s, s);
    const bob = o.moving ? Math.abs(Math.sin(o.t * 16)) * 2 : 0;
    g.fillStyle = '#e49a2a'; g.fillRect(-5, -4, 3, 6); g.fillRect(2, -4, 3, 6);
    g.translate(0, -bob);
    g.fillStyle = '#f7f7f2'; g.beginPath(); g.ellipse(0, -10, 13, 9, 0, 0, 7); g.fill();
    g.fillStyle = '#ddd'; g.beginPath(); g.ellipse(-3, -11, 8, 5, 0.2, 0, 7); g.fill();
    // cổ & đầu
    const nx = dir === 1 || dir === 3 ? 8 : 0, ny = dir === 0 ? -20 : -24;
    g.strokeStyle = '#f7f7f2'; g.lineWidth = 5; g.lineCap = 'round';
    g.beginPath(); g.moveTo(nx * 0.4, -14); g.quadraticCurveTo(nx, -18, nx, ny); g.stroke();
    g.fillStyle = '#f7f7f2'; g.beginPath(); g.arc(nx, ny, 5, 0, 7); g.fill();
    g.fillStyle = '#ff8a1c';
    if (dir === 2) { g.beginPath(); g.moveTo(nx - 2.5, ny + 1); g.lineTo(nx + 2.5, ny + 1); g.lineTo(nx, ny + 7); g.closePath(); g.fill(); g.fillStyle = '#222'; g.fillRect(nx - 4, ny - 2, 1.6, 1.6); g.fillRect(nx + 2.4, ny - 2, 1.6, 1.6); }
    else if (dir !== 0) { g.beginPath(); g.moveTo(nx + 3, ny - 1); g.lineTo(nx + 10, ny + 1); g.lineTo(nx + 3, ny + 3); g.closePath(); g.fill(); g.fillStyle = '#222'; g.fillRect(nx, ny - 2.5, 1.8, 1.8); }
    g.restore();
  }
  function drawRobot(g, x, y, ts, o) {
    const s = ts / 34;
    drawShadow(g, x, y + ts * 0.2, ts * 0.36);
    g.save(); g.translate(x, y + ts * 0.05); g.scale(s, s);
    const gr = g.createLinearGradient(0, -12, 0, 8);
    gr.addColorStop(0, '#e6ebf0'); gr.addColorStop(1, '#8a96a3');
    g.fillStyle = '#4a525c'; g.beginPath(); g.ellipse(0, 3, 15, 8, 0, 0, 7); g.fill();
    g.fillStyle = gr; g.beginPath(); g.ellipse(0, 0, 15, 8, 0, 0, 7); g.fill();
    g.fillStyle = '#5a6470'; g.beginPath(); g.ellipse(0, -2, 7, 3.5, 0, 0, 7); g.fill();
    const dx = DX[o.dir] * 10, dy = DY[o.dir] * 4;
    const blink = Math.sin(o.t * 6) > 0;
    g.fillStyle = o.tangled ? '#ff6fa8' : blink ? '#3cf' : '#08a';
    g.beginPath(); g.arc(dx, dy - 1, 2.4, 0, 7); g.fill();
    // chổi quay
    g.strokeStyle = '#aaa'; g.lineWidth = 1;
    for (let k = 0; k < 3; k++) { const a = o.t * 12 + k * 2.1; g.beginPath(); g.moveTo(dx * 1.2, dy + 4); g.lineTo(dx * 1.2 + Math.cos(a) * 5, dy + 4 + Math.sin(a) * 2); g.stroke(); }
    g.restore();
  }

  // ======================= PHẦN 6: TIÊU ĐỀ & MENU =======================
  // Cảnh đêm nhiều lớp thị sai: trời sao, trăng, mây, mái nhà xa - gần, Mun ngồi trên mái
  function skyline(g, w, h, baseY, col, seed, scale, offset, windows) {
    g.fillStyle = col;
    const step = 40 * scale;
    let x = -((offset % (step * 8)) + step * 8) % (step * 8) - step * 8;
    g.beginPath(); g.moveTo(-10, h);
    let i = Math.floor(-offset / step);
    const pts = [];
    while (x < w + step * 2) {
      const bh = (30 + hash(i, seed) * 90) * scale, bw = step * (0.8 + hash(seed, i) * 1.2);
      const top = baseY - bh;
      g.lineTo(x, top + 12 * scale); g.lineTo(x + bw * 0.5, top); g.lineTo(x + bw, top + 12 * scale);
      pts.push([x, top, bw, bh, i]);
      x += bw; i++;
    }
    g.lineTo(w + 10, h); g.closePath(); g.fill();
    if (windows) for (const [bx, top, bw, bh, ii] of pts) {
      for (let k = 0; k < 3; k++) {
        if (hash(ii, k + seed) < 0.55) continue;
        g.fillStyle = 'rgba(255,210,120,' + (0.5 + 0.4 * hash(k, ii)) + ')';
        g.fillRect(bx + bw * (0.2 + k * 0.22), top + 20 * scale + (k % 2) * 14 * scale, 6 * scale, 8 * scale);
      }
    }
  }

  R.drawTitle = function (cv, t, cos) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, k = Math.min(w, h) / 600;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0b0f2e'); sky.addColorStop(0.6, '#26306e'); sky.addColorStop(1, '#4a3d7a');
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    // sao lấp lánh
    for (let i = 0; i < 140; i++) {
      const a = 0.3 + 0.7 * Math.abs(Math.sin(t * (0.5 + hash(i, 9)) + i));
      g.fillStyle = 'rgba(255,255,240,' + a + ')';
      const sz = hash(i, 5) < 0.1 ? 2.2 * k : 1.2 * k;
      g.fillRect(hash(i, 1) * w, hash(i, 2) * h * 0.7, sz, sz);
    }
    // trăng & quầng
    const mx = w * 0.78, my = h * 0.2, mr = 48 * k;
    const halo = g.createRadialGradient(mx, my, mr * 0.5, mx, my, mr * 4);
    halo.addColorStop(0, 'rgba(255,240,190,0.45)'); halo.addColorStop(1, 'rgba(255,240,190,0)');
    g.fillStyle = halo; g.fillRect(mx - mr * 4, my - mr * 4, mr * 8, mr * 8);
    g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(mx, my, mr, 0, 7); g.fill();
    g.fillStyle = 'rgba(220,200,140,0.5)'; g.beginPath(); g.arc(mx - mr * 0.3, my - mr * 0.2, mr * 0.18, 0, 7); g.arc(mx + mr * 0.25, my + mr * 0.3, mr * 0.12, 0, 7); g.fill();
    // mây trôi
    for (let i = 0; i < 4; i++) {
      const cx = ((t * (8 + i * 4) * k + i * w * 0.4) % (w + 300 * k)) - 150 * k, cy = h * (0.12 + i * 0.09);
      g.fillStyle = 'rgba(180,190,255,' + (0.12 + i * 0.03) + ')';
      for (let j = 0; j < 4; j++) { g.beginPath(); g.ellipse(cx + j * 30 * k, cy + Math.sin(j) * 6 * k, 40 * k, 14 * k, 0, 0, 7); g.fill(); }
    }
    // các lớp mái nhà (xa -> gần) trôi với tốc độ khác nhau
    skyline(g, w, h, h * 0.66, '#1e2558', 3, 1.1 * k, t * 6 * k, true);
    skyline(g, w, h, h * 0.76, '#161b45', 7, 1.5 * k, t * 14 * k, true);
    // đom đóm
    g.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 18; i++) {
      const fx = (hash(i, 3) * w + Math.sin(t * 0.6 + i) * 40 * k), fy = h * 0.55 + hash(i, 4) * h * 0.4 + Math.cos(t * 0.8 + i * 2) * 20 * k;
      const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i));
      const gr = g.createRadialGradient(fx, fy, 0, fx, fy, 8 * k);
      gr.addColorStop(0, 'rgba(230,255,150,' + a + ')'); gr.addColorStop(1, 'rgba(230,255,150,0)');
      g.fillStyle = gr; g.fillRect(fx - 8 * k, fy - 8 * k, 16 * k, 16 * k);
    }
    g.globalCompositeOperation = 'source-over';
    // mái ngói gần nhất (đứng yên) với Mun ngồi
    const ry = h * 0.86;
    g.fillStyle = '#7a3428'; g.beginPath(); g.moveTo(0, ry); g.lineTo(w, ry - 30 * k); g.lineTo(w, h); g.lineTo(0, h); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.25)'; g.lineWidth = 2 * k;
    for (let x = 0; x < w; x += 24 * k) { g.beginPath(); g.moveTo(x, ry - 30 * k * x / w); g.lineTo(x + 10 * k, h); g.stroke(); }
    g.fillStyle = '#a2483a'; g.beginPath(); g.moveTo(0, ry); g.lineTo(w, ry - 30 * k); g.lineTo(w, ry - 22 * k); g.lineTo(0, ry + 8 * k); g.closePath(); g.fill();
    let catX = w * 0.22, catY = ry - 30 * k * 0.22 - 4 * k, catS = 120 * k;
    if (h > w * 1.2) { // màn hình dọc: Mun ngồi trên chóp mái phía trên, không bị nút che
      catX = w * 0.3; catY = h * 0.33; catS = 150 * k;
      g.fillStyle = '#121638';
      g.beginPath(); g.moveTo(catX - 120 * k, catY + 70 * k); g.lineTo(catX, catY - 2 * k); g.lineTo(catX + 120 * k, catY + 70 * k); g.closePath(); g.fill();
      g.fillStyle = '#7a3428'; g.fillRect(catX - 6 * k, catY - 4 * k, 12 * k, 6 * k);
    }
    drawShadow(g, catX, catY, 30 * k);
    drawCatAt(g, catX, catY - 28 * catS / 120, catS, { dir: 2, t, collar: cos && cos.collar, hat: cos && cos.hat });
    // xương cá bên cạnh
    g.strokeStyle = '#e8e2d0'; g.lineWidth = 3 * k; const bx = catX + 80 * k, by = catY - 4 * k;
    g.beginPath(); g.moveTo(bx - 20 * k, by); g.lineTo(bx + 18 * k, by); g.stroke();
    for (let j = 0; j < 4; j++) { g.beginPath(); g.moveTo(bx - 10 * k + j * 7 * k, by - 7 * k); g.lineTo(bx - 10 * k + j * 7 * k, by + 7 * k); g.stroke(); }
    g.beginPath(); g.arc(bx - 24 * k, by, 5 * k, 0, 7); g.stroke();
  };

  R.drawMenuBg = function (cv, zi, t) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, z = D.ZONES[zi], k = Math.min(w, h) / 600;
    const sky = g.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, z.sky[0]); sky.addColorStop(1, z.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 80; i++) { g.fillStyle = 'rgba(255,255,240,' + (0.2 + 0.5 * hash(i, 4)) + ')'; g.fillRect(hash(i, 1) * w, hash(i, 2) * h * 0.6, 1.5 * k, 1.5 * k); }
    g.fillStyle = 'rgba(255,243,196,0.9)'; g.beginPath(); g.arc(w * 0.85, h * 0.12, 30 * k, 0, 7); g.fill();
    skyline(g, w, h, h * 0.8, 'rgba(0,0,0,0.25)', zi + 2, 1.4 * k, zi * 300, true);
    skyline(g, w, h, h * 0.92, 'rgba(0,0,0,0.35)', zi + 9, 1.9 * k, zi * 500, false);
  };

  R.drawCatPortrait = function (cv, t, cos) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height;
    g.clearRect(0, 0, w, h);
    const gr = g.createRadialGradient(w / 2, h * 0.45, 10, w / 2, h * 0.5, w * 0.6);
    gr.addColorStop(0, 'rgba(255,220,140,0.35)'); gr.addColorStop(1, 'rgba(255,220,140,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    drawShadow(g, w / 2, h * 0.8, w * 0.22);
    drawCatAt(g, w / 2, h * 0.58, w * 0.62, { dir: 2, t, collar: cos.collar, hat: cos.hat });
  };

  // Ảnh minh hoạ trong thẻ hướng dẫn
  R.drawIllustration = function (cv, key, zi, cos) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height, ts = 70, t = performance.now() / 1000;
    const gr = g.createRadialGradient(w / 2, h / 2, 10, w / 2, h / 2, w * 0.6);
    gr.addColorStop(0, '#3b4590'); gr.addColorStop(1, '#1a1f4c');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
    const x = w / 2, y = h / 2 + 10;
    const k = key.replace(/^[gs]_/, '');
    const saveZ = R.zi, saveP = R.P; R.zi = zi;
    if (key.startsWith('g_')) {
      if (k === 'cho') drawDog(g, x, y, ts, { awake: true, t, sl: 2, aw: 2, ph: 2 });
      else if (k === 'den') drawLamp(g, x, y, ts, { dir: 1, off: false, t });
      else if (k === 'robot') drawRobot(g, x, y, ts, { dir: 1, t });
      else if (k === 'ngong') { drawShadow(g, x, y + ts * 0.3, ts * 0.3); drawGoose(g, x, y, ts, { dir: 2, t }); }
      else { drawShadow(g, x, y + ts * 0.3, ts * 0.3); drawPerson(g, x, y, ts, { type: k, dir: 2, t, idx: 0, zone: zi }); }
      g.fillStyle = 'rgba(255,80,60,0.35)';
      if (k !== 'robot' && k !== 'cho') for (let j = 1; j <= 2; j++) g.fillRect(x + ts * 0.5 + (j - 1) * 34, y - 10, 30, 30);
    } else {
      drawShadow(g, x, y + ts * 0.3, ts * 0.3);
      drawCatAt(g, x, y, ts, { dir: 2, t, collar: cos && cos.collar, hat: cos && cos.hat, pose: k === 'dung' });
      g.fillStyle = '#ffe14d'; g.font = '900 34px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      const sym = { meo: '♪', nhay: '⤴', gam: '✂', push: '▣', len: '◎', dung: '❄', basic: '🐟', bush: '🌿', exit: '🪟', fish2: '🐟🐟', collar: '🎀', water: '🌊', fence: '🧺', slip: '💧', pipe: '🕳️' }[k];
      if (sym) g.fillText(sym, x + 70, y - 30);
    }
    R.zi = saveZ; R.P = saveP;
  };

  R.drawCatAt = drawCatAt;
  root.MeoRender = R;
})(window);
