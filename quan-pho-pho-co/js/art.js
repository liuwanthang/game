/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — art.js
 * Mọi hình vẽ bằng Canvas 2D (giả 3D: đổ bóng, gradient ánh sáng):
 *   1. Tiện ích vẽ (bo góc, đổ bóng, pha màu)
 *   2. Món ăn (25 món, topping, trạng thái cháy)
 *   3. Trạm nấu, khay topping, nguồn đồ uống, thùng rác
 *   4. Nhân vật chibi (8 kiểu khách, 4 phụ bếp, đầu bếp)
 *   5. Phông nền 5 quán + đồ trang trí
 *   6. Icon giao diện (không dùng emoji) → ảnh dataURL cho HTML
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const A = (QP.Art = {});
  const PI = Math.PI, TAU = PI * 2;

  /* =================== 1. TIỆN ÍCH =================== */
  function rr(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  function ell(ctx, x, y, rx, ry, rot) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, TAU);
  }
  function hexRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // amt > 0: pha trắng, amt < 0: pha đen
  function shade(hex, amt) {
    const [r, g, b] = hexRgb(hex);
    const t = amt > 0 ? 255 : 0, p = Math.abs(amt);
    return `rgb(${Math.round(r + (t - r) * p)},${Math.round(g + (t - g) * p)},${Math.round(b + (t - b) * p)})`;
  }
  function rgba(hex, a) {
    const [r, g, b] = hexRgb(hex);
    return `rgba(${r},${g},${b},${a})`;
  }
  function lg(ctx, x0, y0, x1, y1, stops) {
    const g = ctx.createLinearGradient(x0, y0, x1, y1);
    stops.forEach((c, i) => g.addColorStop(Array.isArray(c) ? c[0] : i / (stops.length - 1), Array.isArray(c) ? c[1] : c));
    return g;
  }
  function rg(ctx, x, y, r0, x1, y1, r1, stops) {
    const g = ctx.createRadialGradient(x, y, r0, x1, y1, r1);
    stops.forEach((c, i) => g.addColorStop(Array.isArray(c) ? c[0] : i / (stops.length - 1), Array.isArray(c) ? c[1] : c));
    return g;
  }
  function shadow(ctx, x, y, rx, ry, a) {
    ctx.save();
    ctx.fillStyle = rg(ctx, x, y, 0, x, y, rx, [`rgba(0,0,0,${a || 0.28})`, 'rgba(0,0,0,0)']);
    ctx.scale(1, ry / rx);
    ell(ctx, x, y * (rx / ry), rx, rx);
    ctx.restore();
    ctx.save();
    ctx.fillStyle = `rgba(0,0,0,${(a || 0.28) * 0.6})`;
    ell(ctx, x, y, rx * 0.8, ry * 0.8);
    ctx.globalAlpha = 0.6;
    ctx.fill();
    ctx.restore();
  }
  A.rr = rr; A.ell = ell; A.shade = shade; A.rgba = rgba; A.lg = lg; A.rg = rg; A.shadow = shadow;

  // Bộ đệm ảnh: vẽ một lần ra canvas phụ, lần sau chỉ dán lại → nhẹ máy
  const cache = new Map();
  A.cached = function (key, w, h, scale, fn) {
    let c = cache.get(key);
    if (!c) {
      if (typeof document === 'undefined') return null;
      c = document.createElement('canvas');
      c.width = Math.ceil(w * scale);
      c.height = Math.ceil(h * scale);
      const cx = c.getContext('2d');
      cx.scale(scale, scale);
      fn(cx);
      cache.set(key, c);
      if (cache.size > 600) cache.delete(cache.keys().next().value);
    }
    return c;
  };
  A.clearCache = () => cache.clear();

  /* =================== 2. MÓN ĂN ===================
   * Mọi hàm vẽ món nhận (ctx, x, y, s): tâm (x,y), kích cỡ s (~ đường kính).
   */
  const BURNT = '#2a1d16';

  function plate(ctx, x, y, s, rim) {
    shadow(ctx, x, y + s * 0.26, s * 0.5, s * 0.13, 0.25);
    ell(ctx, x, y + s * 0.2, s * 0.5, s * 0.18);
    ctx.fillStyle = lg(ctx, x, y + s * 0.02, x, y + s * 0.38, ['#ffffff', rim || '#d9dee6']);
    ctx.fill();
    ell(ctx, x, y + s * 0.18, s * 0.38, s * 0.12);
    ctx.fillStyle = lg(ctx, x, y + s * 0.06, x, y + s * 0.3, ['#eef1f5', '#ffffff']);
    ctx.fill();
  }

  // Bát: vẽ thân bát, trả về elip mặt nước để vẽ đồ bên trong
  function bowl(ctx, x, y, s, c1, c2, band) {
    const ty = y - s * 0.06, rx = s * 0.47, ry = s * 0.16;
    shadow(ctx, x, y + s * 0.36, s * 0.36, s * 0.09, 0.3);
    ctx.beginPath();
    ctx.moveTo(x - rx, ty);
    ctx.bezierCurveTo(x - rx * 0.98, ty + s * 0.3, x - s * 0.22, ty + s * 0.4, x, ty + s * 0.41);
    ctx.bezierCurveTo(x + s * 0.22, ty + s * 0.4, x + rx * 0.98, ty + s * 0.3, x + rx, ty);
    ctx.closePath();
    ctx.fillStyle = lg(ctx, x - rx, ty, x + rx, ty, [shade(c1, 0.35), c1, shade(c1, -0.25)]);
    ctx.fill();
    if (band) {
      ctx.save();
      ctx.clip();
      ctx.strokeStyle = band;
      ctx.lineWidth = s * 0.035;
      ctx.beginPath();
      ctx.ellipse(x, ty + s * 0.06, rx * 0.99, ry * 1.05, 0, 0.05, PI - 0.05);
      ctx.stroke();
      ctx.lineWidth = s * 0.02;
      for (let i = -3; i <= 3; i++) {
        const px = x + i * s * 0.11, py = ty + s * 0.22 - Math.abs(i) * s * 0.012;
        ell(ctx, px, py, s * 0.025, s * 0.025);
        ctx.fillStyle = band;
        ctx.fill();
      }
      ctx.restore();
    }
    // chân bát
    ell(ctx, x, ty + s * 0.4, s * 0.16, s * 0.04);
    ctx.fillStyle = shade(c1, -0.3);
    ctx.fill();
    // miệng bát
    ell(ctx, x, ty, rx, ry);
    ctx.fillStyle = c2 || '#ffffff';
    ctx.fill();
    ctx.lineWidth = s * 0.025;
    ctx.strokeStyle = shade(c1, 0.55);
    ctx.stroke();
    return { x, y: ty + s * 0.01, rx: rx * 0.88, ry: ry * 0.82 };
  }

  function clipEll(ctx, e) {
    ctx.save();
    ell(ctx, e.x, e.y, e.rx, e.ry);
    ctx.clip();
  }

  // Lớp nước dùng + sợi phở/mì
  function broth(ctx, e, c1, c2, noodle, thick) {
    clipEll(ctx, e);
    ctx.fillStyle = rg(ctx, e.x - e.rx * 0.3, e.y - e.ry * 0.4, 0, e.x, e.y, e.rx * 1.1, [c1, c2]);
    ctx.fillRect(e.x - e.rx, e.y - e.ry, e.rx * 2, e.ry * 2);
    ctx.strokeStyle = noodle;
    ctx.lineCap = 'round';
    ctx.lineWidth = e.rx * (thick ? 0.12 : 0.06);
    for (let i = 0; i < 7; i++) {
      const yy = e.y - e.ry * 0.7 + (i * e.ry * 1.4) / 6;
      ctx.beginPath();
      ctx.moveTo(e.x - e.rx, yy);
      for (let k = 1; k <= 6; k++) ctx.lineTo(e.x - e.rx + (k * e.rx * 2) / 6, yy + Math.sin(k * 1.7 + i) * e.ry * 0.18);
      ctx.stroke();
    }
    ctx.restore();
  }

  // ---- Các miếng topping vẽ trên mặt bát ----
  function beefSlice(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ell(ctx, 0, 0, r, r * 0.55);
    ctx.fillStyle = lg(ctx, -r, -r, r, r, ['#d98d74', '#a8553c']);
    ctx.fill();
    ctx.strokeStyle = '#8a3f2a';
    ctx.lineWidth = r * 0.12;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,220,0.6)';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.moveTo(-r * 0.5, -r * 0.1);
    ctx.quadraticCurveTo(0, -r * 0.3, r * 0.5, 0);
    ctx.stroke();
    ctx.restore();
  }
  function chickenPiece(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    rr(ctx, -r, -r * 0.5, r * 2, r, r * 0.4);
    ctx.fillStyle = lg(ctx, 0, -r * 0.5, 0, r * 0.5, ['#fff1cf', '#e8c27a']);
    ctx.fill();
    ctx.fillStyle = 'rgba(230,170,80,0.7)';
    rr(ctx, -r, -r * 0.5, r * 2, r * 0.28, r * 0.3);
    ctx.fill();
    ctx.restore();
  }
  function scallion(ctx, e, n, seed) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2.39 + seed) % TAU;
      const rr2 = ((i * 0.37 + 0.2) % 0.85) * 1;
      const px = e.x + Math.cos(a) * e.rx * rr2, py = e.y + Math.sin(a) * e.ry * rr2;
      ell(ctx, px, py, e.rx * 0.07, e.ry * 0.12);
      ctx.fillStyle = i % 2 ? '#5bbf4a' : '#86d66b';
      ctx.fill();
      ell(ctx, px, py, e.rx * 0.03, e.ry * 0.05);
      ctx.fillStyle = '#e9f9d9';
      ctx.fill();
    }
  }
  function shrimp(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#ff7a45';
    ctx.lineWidth = r * 0.55;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.6, PI * 0.15, PI * 1.25);
    ctx.stroke();
    ctx.strokeStyle = '#ffb38f';
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.62, PI * 0.3, PI * 1.1);
    ctx.stroke();
    // đuôi
    ctx.fillStyle = '#e8512a';
    ctx.beginPath();
    ctx.moveTo(r * 0.5, r * 0.3);
    ctx.lineTo(r * 1.0, r * 0.1);
    ctx.lineTo(r * 0.9, r * 0.6);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  function charSiu(ctx, x, y, r, rot) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ell(ctx, 0, 0, r, r * 0.6);
    ctx.fillStyle = '#f0b5a0';
    ctx.fill();
    ctx.lineWidth = r * 0.22;
    ctx.strokeStyle = '#c0392b';
    ctx.stroke();
    ctx.restore();
  }
  function leaf(ctx, x, y, r, rot, c) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(rot);
    ctx.beginPath();
    ctx.moveTo(-r, 0);
    ctx.quadraticCurveTo(0, -r * 0.6, r, 0);
    ctx.quadraticCurveTo(0, r * 0.6, -r, 0);
    ctx.fillStyle = c || '#4caf50';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.45)';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.moveTo(-r * 0.8, 0);
    ctx.lineTo(r * 0.8, 0);
    ctx.stroke();
    ctx.restore();
  }
  function friedEgg(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * TAU, k = 1 + Math.sin(i * 2.1) * 0.12;
      const px = x + Math.cos(a) * r * k, py = y + Math.sin(a) * r * 0.62 * k;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = lg(ctx, x, y - r, x, y + r, ['#ffffff', '#f1ece0']);
    ctx.fill();
    ctx.strokeStyle = 'rgba(214,160,80,0.5)';
    ctx.lineWidth = r * 0.06;
    ctx.stroke();
    ell(ctx, x + r * 0.05, y - r * 0.05, r * 0.38, r * 0.3);
    ctx.fillStyle = rg(ctx, x - r * 0.1, y - r * 0.15, 0, x, y, r * 0.4, ['#ffe27a', '#ffb31a']);
    ctx.fill();
    ell(ctx, x - r * 0.08, y - r * 0.14, r * 0.1, r * 0.06);
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();
  }

  // ---- Ly thuỷ tinh ----
  function glassPath(ctx, x, y, s, tall) {
    const top = y - s * (tall ? 0.46 : 0.4), bot = y + s * 0.34;
    const tw = s * 0.27, bw = s * 0.2;
    ctx.beginPath();
    ctx.moveTo(x - tw, top);
    ctx.lineTo(x - bw, bot);
    ctx.quadraticCurveTo(x, bot + s * 0.05, x + bw, bot);
    ctx.lineTo(x + tw, top);
    ctx.closePath();
    return { top, bot, tw, bw };
  }
  // layers: [{c, h(0..1 tính từ đáy)}...]; trả về hình học của ly
  function glass(ctx, x, y, s, layers, opt) {
    opt = opt || {};
    shadow(ctx, x, y + s * 0.36, s * 0.26, s * 0.07, 0.3);
    const g = glassPath(ctx, x, y, s, opt.tall);
    ctx.fillStyle = 'rgba(230,245,255,0.35)';
    ctx.fill();
    ctx.save();
    glassPath(ctx, x, y, s, opt.tall);
    ctx.clip();
    const H = g.bot - g.top;
    let acc = 0;
    for (const L of layers) {
      const y1 = g.bot - acc * H, y0 = g.bot - (acc + L.h) * H;
      ctx.fillStyle = L.g ? lg(ctx, 0, y0, 0, y1, L.g) : L.c;
      ctx.fillRect(x - s, y0, s * 2, y1 - y0 + 1);
      if (L.dots) {
        for (let i = 0; i < L.dots.n; i++) {
          const px = x - g.tw * 0.8 + ((i * 37) % 100) / 100 * g.tw * 1.6;
          const py = y0 + ((i * 53) % 100) / 100 * (y1 - y0);
          rr(ctx, px - s * 0.04, py - s * 0.04, s * 0.08, s * 0.08, s * 0.02);
          ctx.fillStyle = L.dots.c[i % L.dots.c.length];
          ctx.fill();
        }
      }
      acc += L.h;
    }
    if (opt.ice) {
      for (let i = 0; i < 4; i++) {
        const px = x - s * 0.13 + (i % 2) * s * 0.15 + (i > 1 ? s * 0.04 : 0);
        const py = g.top + s * 0.1 + Math.floor(i / 2) * s * 0.13;
        rr(ctx, px - s * 0.07, py - s * 0.06, s * 0.14, s * 0.12, s * 0.035);
        ctx.fillStyle = 'rgba(255,255,255,0.55)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.9)';
        ctx.lineWidth = s * 0.012;
        ctx.stroke();
      }
    }
    ctx.restore();
    // viền + ánh sáng
    glassPath(ctx, x, y, s, opt.tall);
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = s * 0.022;
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    ctx.moveTo(x - g.tw * 0.75, g.top + s * 0.05);
    ctx.lineTo(x - g.bw * 0.6, g.bot - s * 0.05);
    ctx.lineTo(x - g.bw * 0.35, g.bot - s * 0.05);
    ctx.lineTo(x - g.tw * 0.5, g.top + s * 0.05);
    ctx.fill();
    ell(ctx, x, g.top, g.tw, s * 0.05);
    ctx.strokeStyle = 'rgba(255,255,255,0.95)';
    ctx.lineWidth = s * 0.02;
    ctx.stroke();
    if (opt.straw) {
      ctx.save();
      ctx.lineCap = 'round';
      ctx.lineWidth = s * 0.05;
      ctx.strokeStyle = opt.straw;
      ctx.beginPath();
      ctx.moveTo(x + s * 0.05, g.top + s * 0.25);
      ctx.lineTo(x + s * 0.16, g.top - s * 0.2);
      ctx.lineTo(x + s * 0.26, g.top - s * 0.26);
      ctx.stroke();
      ctx.restore();
    }
    return g;
  }

  /* ---- Vẽ từng loại nền món ---- */
  const ITEM = {};

  ITEM.pho = function (ctx, x, y, s, tops) {
    const e = bowl(ctx, x, y, s, '#ffffff', '#fff', '#2f6db5');
    broth(ctx, e, '#f4c77a', '#c98a2e', '#fff8e6');
    clipEll(ctx, e);
    if (tops.includes('bo')) { beefSlice(ctx, e.x - e.rx * 0.35, e.y - e.ry * 0.1, e.rx * 0.32, -0.3); beefSlice(ctx, e.x + e.rx * 0.05, e.y + e.ry * 0.2, e.rx * 0.32, 0.25); beefSlice(ctx, e.x + e.rx * 0.45, e.y - e.ry * 0.2, e.rx * 0.28, -0.1); }
    if (tops.includes('ga')) { chickenPiece(ctx, e.x - e.rx * 0.3, e.y + e.ry * 0.15, e.rx * 0.22, 0.2); chickenPiece(ctx, e.x + e.rx * 0.3, e.y - e.ry * 0.15, e.rx * 0.22, -0.3); chickenPiece(ctx, e.x + e.rx * 0.05, e.y - e.ry * 0.45, e.rx * 0.18, 0.1); }
    if (tops.includes('hanh')) scallion(ctx, e, 14, 1);
    ctx.restore();
  };
  ITEM.mi = function (ctx, x, y, s, tops) {
    const e = bowl(ctx, x, y, s, '#2d6fb8', '#f6efe0', '#ffffff');
    broth(ctx, e, '#f7c55a', '#e09a2a', '#ffd84d', true);
    clipEll(ctx, e);
    // bánh tráng mè
    ell(ctx, e.x + e.rx * 0.55, e.y - e.ry * 0.5, e.rx * 0.35, e.ry * 0.5, 0.3);
    ctx.fillStyle = '#f1d9a6';
    ctx.fill();
    for (let i = 0; i < 6; i++) { ell(ctx, e.x + e.rx * (0.45 + (i % 3) * 0.1), e.y - e.ry * (0.65 - Math.floor(i / 3) * 0.3), 1.2, 0.8); ctx.fillStyle = '#5b3a1e'; ctx.fill(); }
    if (tops.includes('xaxiu')) { charSiu(ctx, e.x - e.rx * 0.35, e.y, e.rx * 0.28, -0.3); charSiu(ctx, e.x + e.rx * 0.05, e.y + e.ry * 0.3, e.rx * 0.28, 0.2); }
    if (tops.includes('tom')) { shrimp(ctx, e.x - e.rx * 0.3, e.y + e.ry * 0.1, e.rx * 0.3, 0.4); shrimp(ctx, e.x + e.rx * 0.15, e.y + e.ry * 0.25, e.rx * 0.3, -0.5); }
    if (tops.includes('rau')) { leaf(ctx, e.x - e.rx * 0.55, e.y - e.ry * 0.4, e.rx * 0.25, 0.5); leaf(ctx, e.x - e.rx * 0.1, e.y - e.ry * 0.55, e.rx * 0.22, -0.4, '#66bb6a'); leaf(ctx, e.x + e.rx * 0.45, e.y + e.ry * 0.3, e.rx * 0.22, 0.9, '#43a047'); }
    ctx.restore();
  };
  ITEM.banhmi = function (ctx, x, y, s, tops, burnt) {
    // giấy gói
    shadow(ctx, x, y + s * 0.25, s * 0.48, s * 0.1, 0.25);
    ctx.save();
    ctx.translate(x, y + s * 0.05);
    ctx.rotate(-0.12);
    rr(ctx, -s * 0.44, -s * 0.05, s * 0.88, s * 0.26, s * 0.05);
    ctx.fillStyle = '#f3ead7';
    ctx.fill();
    ctx.strokeStyle = '#d8c7a3';
    ctx.lineWidth = s * 0.012;
    for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.12, -s * 0.05); ctx.lineTo(i * s * 0.12 + s * 0.05, s * 0.21); ctx.stroke(); }
    // ổ bánh
    const L = s * 0.47, H = s * 0.17;
    ctx.beginPath();
    ctx.moveTo(-L, 0);
    ctx.bezierCurveTo(-L, -H * 1.3, L, -H * 1.3, L, 0);
    ctx.bezierCurveTo(L * 1.02, H * 0.9, -L * 1.02, H * 0.9, -L, 0);
    ctx.closePath();
    ctx.fillStyle = burnt ? lg(ctx, 0, -H, 0, H, ['#4a3426', BURNT]) : lg(ctx, 0, -H, 0, H, ['#ffd27f', '#e39a3b', '#b8692a']);
    ctx.fill();
    if (tops.length && !burnt) {
      // khe bánh có nhân
      ctx.beginPath();
      ctx.moveTo(-L * 0.8, -H * 0.15);
      ctx.quadraticCurveTo(0, -H * 0.75, L * 0.8, -H * 0.15);
      ctx.quadraticCurveTo(0, H * 0.05, -L * 0.8, -H * 0.15);
      ctx.fillStyle = '#7a4a2a';
      ctx.fill();
      if (tops.includes('pate')) {
        ctx.strokeStyle = '#9b5f3c';
        ctx.lineWidth = H * 0.35;
        ctx.beginPath();
        ctx.moveTo(-L * 0.7, -H * 0.25);
        ctx.quadraticCurveTo(0, -H * 0.62, L * 0.7, -H * 0.25);
        ctx.stroke();
      }
      if (tops.includes('trung')) {
        friedEgg(ctx, -L * 0.15, -H * 0.62, H * 0.75);
      }
      if (tops.length >= 2) {
        leaf(ctx, L * 0.45, -H * 0.55, H * 0.6, -0.6, '#43a047');
        ell(ctx, L * 0.2, -H * 0.5, H * 0.14, H * 0.1);
        ctx.fillStyle = '#e53935';
        ctx.fill();
      }
    }
    // khía bánh
    ctx.strokeStyle = burnt ? '#120c09' : 'rgba(255,236,190,0.9)';
    ctx.lineWidth = s * 0.025;
    ctx.lineCap = 'round';
    if (!tops.length || burnt) for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * L * 0.35 - L * 0.1, -H * 0.55); ctx.lineTo(i * L * 0.35 + L * 0.1, -H * 0.85); ctx.stroke(); }
    ell(ctx, -L * 0.3, -H * 0.7, L * 0.3, H * 0.12, -0.05);
    ctx.fillStyle = 'rgba(255,255,255,0.3)';
    ctx.fill();
    ctx.restore();
  };
  ITEM.caphe = function (ctx, x, y, s) {
    glass(ctx, x, y, s, [{ h: 0.3, g: ['#5a321b', '#f3e0bd'] }, { h: 0.5, g: ['#8a5530', '#4a2814'] }], { ice: true, straw: '#ffffff' });
  };
  ITEM.che = function (ctx, x, y, s, tops) {
    const L = [];
    if (tops.includes('dauxanh')) L.push({ h: 0.28, g: ['#f7d96b', '#e8b931'] });
    if (tops.includes('thach')) L.push({ h: 0.24, c: '#d8f0ff', dots: { n: 9, c: ['#56c271', '#ef5b5b', '#3b3b3b', '#56c271'] } });
    L.push({ h: tops.includes('cotdua') ? 0.3 : 0.42, g: ['#e9f7ff', '#c8e8fb'] });
    if (tops.includes('cotdua')) L.push({ h: 0.12, c: '#fffdf4' });
    const g = glass(ctx, x, y, s, L, { tall: true, straw: '#ff6f91' });
    if (tops.includes('cotdua')) {
      ell(ctx, x, g.top + s * 0.02, g.tw * 0.9, s * 0.06);
      ctx.fillStyle = '#fffdf4';
      ctx.fill();
    }
  };
  ITEM.xeo = function (ctx, x, y, s, tops, burnt) {
    plate(ctx, x, y, s, '#cfe3d4');
    ctx.save();
    ctx.translate(x, y + s * 0.1);
    ctx.beginPath();
    ctx.ellipse(0, 0, s * 0.4, s * 0.2, 0, PI, TAU);
    ctx.quadraticCurveTo(0, s * 0.12, -s * 0.4, 0);
    ctx.closePath();
    ctx.fillStyle = burnt ? lg(ctx, 0, -s * 0.2, 0, s * 0.1, ['#4a3426', BURNT]) : lg(ctx, 0, -s * 0.2, 0, s * 0.1, ['#ffe066', '#f4b41a', '#d98c12']);
    ctx.fill();
    if (!burnt) {
      for (let i = 0; i < 7; i++) { ell(ctx, -s * 0.28 + i * s * 0.09, -s * 0.08 - Math.sin(i) * s * 0.04, s * 0.025, s * 0.016); ctx.fillStyle = 'rgba(160,90,20,0.55)'; ctx.fill(); }
      if (tops.includes('tom')) { shrimp(ctx, -s * 0.12, -s * 0.13, s * 0.11, 0.3); shrimp(ctx, s * 0.14, -s * 0.11, s * 0.11, -0.4); }
      // giá đỗ
      ctx.strokeStyle = '#fbf6e3';
      ctx.lineWidth = s * 0.02;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.3 + i * s * 0.17, s * 0.02); ctx.quadraticCurveTo(-s * 0.25 + i * s * 0.17, s * 0.08, -s * 0.18 + i * s * 0.17, s * 0.05); ctx.stroke(); }
    }
    ctx.restore();
  };
  ITEM.mia = function (ctx, x, y, s) {
    const g = glass(ctx, x, y, s, [{ h: 0.7, g: ['#e8ef7a', '#b9c93a'] }, { h: 0.08, c: '#fbfde8' }], { ice: true, straw: '#4caf50' });
    ell(ctx, x - g.tw * 0.75, g.top + s * 0.02, s * 0.08, s * 0.08);
    ctx.fillStyle = '#ffa726';
    ctx.fill();
    ell(ctx, x - g.tw * 0.75, g.top + s * 0.02, s * 0.05, s * 0.05);
    ctx.fillStyle = '#ffe0a3';
    ctx.fill();
  };
  ITEM.bao = function (ctx, x, y, s) {
    plate(ctx, x, y, s, '#e6d3b1');
    const by = y + s * 0.08;
    ctx.beginPath();
    ctx.moveTo(x - s * 0.34, by + s * 0.08);
    ctx.bezierCurveTo(x - s * 0.36, by - s * 0.32, x + s * 0.36, by - s * 0.32, x + s * 0.34, by + s * 0.08);
    ctx.quadraticCurveTo(x, by + s * 0.16, x - s * 0.34, by + s * 0.08);
    ctx.fillStyle = rg(ctx, x - s * 0.1, by - s * 0.2, 0, x, by, s * 0.4, ['#ffffff', '#fbf3e4', '#e7d6bb']);
    ctx.fill();
    ctx.strokeStyle = 'rgba(190,160,120,0.6)';
    ctx.lineWidth = s * 0.018;
    for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.moveTo(x, by - s * 0.2); ctx.quadraticCurveTo(x + (i - 2) * s * 0.08, by - s * 0.15, x + (i - 2) * s * 0.14, by - s * 0.05); ctx.stroke(); }
    ell(ctx, x, by - s * 0.21, s * 0.035, s * 0.025);
    ctx.fillStyle = '#ef5350';
    ctx.fill();
  };
  ITEM.suon = function (ctx, x, y, s, tops, burnt) {
    plate(ctx, x, y, s, '#d8dde5');
    const cy = y + s * 0.12;
    // cơm tấm
    ell(ctx, x - s * 0.14, cy - s * 0.02, s * 0.2, s * 0.11);
    ctx.fillStyle = rg(ctx, x - s * 0.18, cy - s * 0.08, 0, x - s * 0.14, cy, s * 0.22, ['#ffffff', '#efe9dc']);
    ctx.fill();
    for (let i = 0; i < 10; i++) { ell(ctx, x - s * 0.28 + ((i * 29) % 100) / 100 * s * 0.28, cy - s * 0.08 + ((i * 47) % 100) / 100 * s * 0.12, s * 0.012, s * 0.008); ctx.fillStyle = '#dcd3c0'; ctx.fill(); }
    // sườn
    ctx.save();
    ctx.translate(x + s * 0.15, cy - s * 0.01);
    ctx.rotate(-0.2);
    ctx.beginPath();
    ctx.moveTo(-s * 0.18, -s * 0.06);
    ctx.bezierCurveTo(-s * 0.1, -s * 0.15, s * 0.2, -s * 0.12, s * 0.2, 0);
    ctx.bezierCurveTo(s * 0.2, s * 0.1, -s * 0.1, s * 0.1, -s * 0.18, s * 0.04);
    ctx.closePath();
    ctx.fillStyle = burnt ? lg(ctx, 0, -s * 0.1, 0, s * 0.1, ['#3e2a1f', BURNT]) : lg(ctx, 0, -s * 0.1, 0, s * 0.1, ['#d2783a', '#9b4a1c']);
    ctx.fill();
    ctx.strokeStyle = burnt ? '#0d0806' : 'rgba(60,25,10,0.7)';
    ctx.lineWidth = s * 0.018;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.08 - s * 0.03, -s * 0.08); ctx.lineTo(i * s * 0.08 + s * 0.03, s * 0.07); ctx.stroke(); }
    if (!burnt) { ell(ctx, -s * 0.02, -s * 0.06, s * 0.08, s * 0.02); ctx.fillStyle = 'rgba(255,220,170,0.5)'; ctx.fill(); }
    ctx.restore();
    // dưa leo, cà chua
    ell(ctx, x - s * 0.32, cy + s * 0.08, s * 0.05, s * 0.035); ctx.fillStyle = '#7cb342'; ctx.fill();
    ell(ctx, x - s * 0.32, cy + s * 0.08, s * 0.035, s * 0.022); ctx.fillStyle = '#e6f4c9'; ctx.fill();
    ell(ctx, x - s * 0.22, cy + s * 0.11, s * 0.045, s * 0.03); ctx.fillStyle = '#e53935'; ctx.fill();
    if (tops.includes('bi')) {
      ctx.strokeStyle = '#f3dfb5';
      ctx.lineWidth = s * 0.014;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.24 + i * s * 0.02, cy - s * 0.06); ctx.lineTo(x - s * 0.18 + i * s * 0.015, cy + s * 0.04); ctx.stroke(); }
    }
    if (tops.includes('trungop')) friedEgg(ctx, x - s * 0.1, cy - s * 0.07, s * 0.13);
  };
  ITEM.sinhto = function (ctx, x, y, s, tops) {
    const col = tops.includes('xoai') ? ['#ffc94a', '#ff9f1a'] : tops.includes('boa') ? ['#c5e384', '#8bc34a'] : tops.includes('dau') ? ['#ff9ab8', '#f05a8a'] : ['#fbf6ee', '#eadfcd'];
    const g = glass(ctx, x, y, s, [{ h: 0.82, g: col }], { straw: '#ff5c8a' });
    // kem tươi
    for (let i = 0; i < 3; i++) { ell(ctx, x - s * 0.1 + i * s * 0.1, g.top - s * 0.02 - (i === 1 ? s * 0.05 : 0), s * 0.09, s * 0.07); ctx.fillStyle = '#fffaf2'; ctx.fill(); }
    if (tops.includes('dau')) { ell(ctx, x + s * 0.02, g.top - s * 0.12, s * 0.06, s * 0.07); ctx.fillStyle = '#e53950'; ctx.fill(); leaf(ctx, x + s * 0.02, g.top - s * 0.19, s * 0.04, 0, '#43a047'); }
    if (tops.includes('xoai')) { rr(ctx, x - s * 0.04, g.top - s * 0.16, s * 0.1, s * 0.08, s * 0.02); ctx.fillStyle = '#ffb300'; ctx.fill(); }
    if (tops.includes('boa')) { ell(ctx, x + s * 0.02, g.top - s * 0.12, s * 0.07, s * 0.05, 0.4); ctx.fillStyle = '#9ccc65'; ctx.fill(); ell(ctx, x + s * 0.03, g.top - s * 0.12, s * 0.025, s * 0.025); ctx.fillStyle = '#6d4c41'; ctx.fill(); }
  };
  ITEM.trada = function (ctx, x, y, s) {
    glass(ctx, x, y, s, [{ h: 0.78, g: ['#e8a85c', '#b8661f'] }], { ice: true });
  };
  ITEM.trachanh = function (ctx, x, y, s) {
    const g = glass(ctx, x, y, s, [{ h: 0.78, g: ['#ffe17a', '#e9a93a'] }], { ice: true, straw: '#ffeb3b' });
    const lx = x + g.tw * 0.7, ly = g.top;
    ell(ctx, lx, ly, s * 0.11, s * 0.11);
    ctx.fillStyle = '#f9d71c';
    ctx.fill();
    ell(ctx, lx, ly, s * 0.085, s * 0.085);
    ctx.fillStyle = '#fff59d';
    ctx.fill();
    ctx.strokeStyle = '#f9d71c';
    ctx.lineWidth = s * 0.012;
    for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(lx, ly); ctx.lineTo(lx + Math.cos((i * PI) / 3) * s * 0.085, ly + Math.sin((i * PI) / 3) * s * 0.085); ctx.stroke(); }
  };
  ITEM.flan = function (ctx, x, y, s) {
    plate(ctx, x, y, s, '#c9d7ea');
    const by = y + s * 0.14, rx = s * 0.22, h = s * 0.2;
    ctx.beginPath();
    ctx.moveTo(x - rx, by);
    ctx.lineTo(x - rx * 0.8, by - h);
    ctx.lineTo(x + rx * 0.8, by - h);
    ctx.lineTo(x + rx, by);
    ctx.ellipse(x, by, rx, rx * 0.35, 0, 0, PI);
    ctx.closePath();
    ctx.fillStyle = lg(ctx, x - rx, 0, x + rx, 0, ['#ffe9a8', '#ffd36b', '#f0b43c']);
    ctx.fill();
    ell(ctx, x, by - h, rx * 0.8, rx * 0.28);
    ctx.fillStyle = lg(ctx, x, by - h - rx * 0.3, x, by - h + rx * 0.3, ['#c77a2c', '#8a4413']);
    ctx.fill();
    ctx.fillStyle = '#9a4f17';
    for (let i = 0; i < 3; i++) { rr(ctx, x - rx * 0.5 + i * rx * 0.45, by - h, rx * 0.12, h * (0.35 + (i % 2) * 0.25), rx * 0.06); ctx.fill(); }
  };

  /* Vẽ một món (nền + topping). opt: {burnt, alpha} */
  A.drawItem = function (ctx, base, tops, x, y, s, opt) {
    const f = ITEM[base];
    if (!f) return;
    ctx.save();
    if (opt && opt.alpha != null) ctx.globalAlpha *= opt.alpha;
    f(ctx, x, y, s, tops || [], opt && opt.burnt);
    if (opt && opt.burnt) {
      ctx.globalAlpha *= 0.55;
      ell(ctx, x, y, s * 0.42, s * 0.26);
      ctx.fillStyle = rg(ctx, x, y, 0, x, y, s * 0.42, ['rgba(20,10,5,0.7)', 'rgba(20,10,5,0)']);
      ctx.fill();
    }
    ctx.restore();
  };
  /* Bản có bộ đệm (dùng cho bong bóng gọi món, khe nấu) */
  A.itemImg = function (base, tops, s, burnt, dpr) {
    const key = 'it|' + base + '|' + (tops || []).slice().sort().join(',') + '|' + Math.round(s) + '|' + (burnt ? 1 : 0) + '|' + dpr;
    return A.cached(key, s * 1.4, s * 1.4, dpr, (c) => A.drawItem(c, base, tops, s * 0.7, s * 0.72, s, { burnt }));
  };
  A.drawDish = function (ctx, dishId, x, y, s) {
    const d = QP.DISHES[dishId];
    A.drawItem(ctx, d.base, d.tops, x, y, s);
  };

  /* Khay topping */
  A.drawTopping = function (ctx, top, x, y, s) {
    // khay 3D
    shadow(ctx, x, y + s * 0.3, s * 0.48, s * 0.1, 0.3);
    rr(ctx, x - s * 0.46, y - s * 0.1, s * 0.92, s * 0.42, s * 0.12);
    ctx.fillStyle = lg(ctx, 0, y - s * 0.1, 0, y + s * 0.32, ['#f7f9fb', '#b9c3cf']);
    ctx.fill();
    ell(ctx, x, y - s * 0.06, s * 0.42, s * 0.16);
    ctx.fillStyle = lg(ctx, 0, y - s * 0.2, 0, y + s * 0.1, ['#9aa7b5', '#dfe6ee']);
    ctx.fill();
    const e = { x, y: y - s * 0.1, rx: s * 0.36, ry: s * 0.13 };
    ctx.save();
    switch (top) {
      case 'bo': beefSlice(ctx, x - s * 0.15, e.y, s * 0.17, -0.3); beefSlice(ctx, x + s * 0.12, e.y + s * 0.02, s * 0.17, 0.3); beefSlice(ctx, x, e.y - s * 0.07, s * 0.16, 0); break;
      case 'ga': chickenPiece(ctx, x - s * 0.14, e.y, s * 0.12, 0.2); chickenPiece(ctx, x + s * 0.14, e.y + s * 0.02, s * 0.12, -0.2); chickenPiece(ctx, x, e.y - s * 0.07, s * 0.12, 0); break;
      case 'hanh': scallion(ctx, { x, y: e.y - s * 0.03, rx: s * 0.38, ry: s * 0.16 }, 16, 2); break;
      case 'pate':
        ell(ctx, x, e.y - s * 0.02, s * 0.27, s * 0.12);
        ctx.fillStyle = lg(ctx, 0, e.y - s * 0.14, 0, e.y + s * 0.1, ['#b57a52', '#7d4b2c']);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,220,190,0.5)'; ctx.lineWidth = s * 0.02;
        ctx.beginPath(); ctx.arc(x, e.y - s * 0.02, s * 0.12, PI * 1.1, PI * 1.8); ctx.stroke();
        break;
      case 'trung': case 'trungop': friedEgg(ctx, x - s * 0.1, e.y, s * 0.2); friedEgg(ctx, x + s * 0.15, e.y - s * 0.03, s * 0.17); break;
      case 'dauxanh':
        ell(ctx, x, e.y - s * 0.02, s * 0.3, s * 0.12);
        ctx.fillStyle = rg(ctx, x - s * 0.05, e.y - s * 0.08, 0, x, e.y, s * 0.3, ['#ffe58a', '#e8b931']);
        ctx.fill(); break;
      case 'thach':
        for (let i = 0; i < 7; i++) { const px = x - s * 0.24 + (i % 4) * s * 0.15, py = e.y - s * 0.07 + Math.floor(i / 4) * s * 0.09; rr(ctx, px - s * 0.05, py - s * 0.04, s * 0.1, s * 0.08, s * 0.02); ctx.fillStyle = ['#56c271', '#ef5b5b', '#3b3b3b'][i % 3]; ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(px - s * 0.035, py - s * 0.03, s * 0.03, s * 0.02); }
        break;
      case 'cotdua':
        ell(ctx, x, e.y - s * 0.02, s * 0.3, s * 0.12);
        ctx.fillStyle = '#fffdf4'; ctx.fill();
        ell(ctx, x - s * 0.08, e.y - s * 0.05, s * 0.1, s * 0.03); ctx.fillStyle = '#ffffff'; ctx.fill();
        break;
      case 'tom': shrimp(ctx, x - s * 0.12, e.y, s * 0.14, 0.3); shrimp(ctx, x + s * 0.14, e.y - s * 0.02, s * 0.14, -0.4); break;
      case 'xaxiu': charSiu(ctx, x - s * 0.13, e.y, s * 0.14, -0.2); charSiu(ctx, x + s * 0.12, e.y - s * 0.02, s * 0.14, 0.3); break;
      case 'rau': leaf(ctx, x - s * 0.15, e.y, s * 0.16, 0.4); leaf(ctx, x + s * 0.12, e.y - s * 0.03, s * 0.15, -0.5, '#66bb6a'); leaf(ctx, x, e.y - s * 0.08, s * 0.14, 1.4, '#2e7d32'); break;
      case 'bi':
        ctx.strokeStyle = '#f3dfb5'; ctx.lineWidth = s * 0.025;
        for (let i = 0; i < 12; i++) { ctx.beginPath(); ctx.moveTo(x - s * 0.25 + i * s * 0.04, e.y - s * 0.1); ctx.quadraticCurveTo(x - s * 0.2 + i * s * 0.04, e.y, x - s * 0.22 + i * s * 0.045, e.y + s * 0.06); ctx.stroke(); }
        break;
      case 'xoai':
        for (let i = 0; i < 5; i++) { rr(ctx, x - s * 0.24 + i * s * 0.1, e.y - s * 0.06 + (i % 2) * s * 0.05, s * 0.1, s * 0.09, s * 0.025); ctx.fillStyle = i % 2 ? '#ffb300' : '#ffca28'; ctx.fill(); }
        break;
      case 'boa':
        ell(ctx, x - s * 0.1, e.y, s * 0.16, s * 0.1, 0.3); ctx.fillStyle = '#558b2f'; ctx.fill();
        ell(ctx, x - s * 0.1, e.y, s * 0.13, s * 0.08, 0.3); ctx.fillStyle = '#c5e1a5'; ctx.fill();
        ell(ctx, x - s * 0.1, e.y, s * 0.05, s * 0.05); ctx.fillStyle = '#6d4c41'; ctx.fill();
        ell(ctx, x + s * 0.17, e.y - s * 0.02, s * 0.12, s * 0.08, -0.3); ctx.fillStyle = '#558b2f'; ctx.fill();
        ell(ctx, x + s * 0.17, e.y - s * 0.02, s * 0.09, s * 0.06, -0.3); ctx.fillStyle = '#dcedc8'; ctx.fill();
        break;
      case 'dau':
        for (let i = 0; i < 3; i++) {
          const px = x - s * 0.15 + i * s * 0.15, py = e.y - (i === 1 ? s * 0.05 : 0);
          ctx.beginPath(); ctx.moveTo(px, py + s * 0.09); ctx.bezierCurveTo(px - s * 0.12, py, px - s * 0.06, py - s * 0.08, px, py - s * 0.06); ctx.bezierCurveTo(px + s * 0.06, py - s * 0.08, px + s * 0.12, py, px, py + s * 0.09);
          ctx.fillStyle = '#e53950'; ctx.fill();
          leaf(ctx, px, py - s * 0.07, s * 0.04, 0, '#43a047');
        }
        break;
    }
    ctx.restore();
  };
  A.toppingImg = function (top, s, dpr) {
    return A.cached('tp|' + top + '|' + Math.round(s) + '|' + dpr, s * 1.1, s * 0.9, dpr, (c) => A.drawTopping(c, top, s * 0.55, s * 0.4, s));
  };

  /* =================== 3. TRẠM NẤU =================== */
  function steam(ctx, x, y, s, t, n, a) {
    ctx.save();
    for (let i = 0; i < (n || 3); i++) {
      const p = (t * 0.6 + i / (n || 3)) % 1;
      ctx.globalAlpha = (a || 0.6) * Math.sin(p * PI);
      ell(ctx, x + Math.sin(p * 6 + i * 2) * s * 0.12 + (i - 1) * s * 0.15, y - p * s * 0.7, s * (0.08 + p * 0.1), s * (0.08 + p * 0.1));
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    ctx.restore();
  }
  A.steam = steam;

  function flame(ctx, x, y, w, t, blue) {
    for (let i = 0; i < 5; i++) {
      const fx = x - w / 2 + (i + 0.5) * (w / 5);
      const h = w * 0.16 * (0.75 + 0.25 * Math.sin(t * 14 + i * 1.7));
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.05, y);
      ctx.quadraticCurveTo(fx, y - h * 1.8, fx + w * 0.05, y);
      ctx.fillStyle = blue ? 'rgba(80,150,255,0.85)' : 'rgba(255,140,30,0.9)';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(fx - w * 0.025, y);
      ctx.quadraticCurveTo(fx, y - h, fx + w * 0.025, y);
      ctx.fillStyle = blue ? 'rgba(200,230,255,0.9)' : 'rgba(255,230,120,0.95)';
      ctx.fill();
    }
  }

  function pot(ctx, x, y, w, h, t, busy, c1, brothC) {
    // bếp
    shadow(ctx, x, y + h * 0.46, w * 0.42, h * 0.08, 0.35);
    rr(ctx, x - w * 0.36, y + h * 0.22, w * 0.72, h * 0.24, h * 0.06);
    ctx.fillStyle = lg(ctx, 0, y + h * 0.22, 0, y + h * 0.46, ['#5b6470', '#2f353d']);
    ctx.fill();
    if (busy) flame(ctx, x, y + h * 0.24, w * 0.5, t, true);
    // nồi
    const rx = w * 0.3, top = y - h * 0.28, bot = y + h * 0.22;
    ctx.beginPath();
    ctx.moveTo(x - rx, top);
    ctx.lineTo(x - rx, bot);
    ctx.ellipse(x, bot, rx, rx * 0.25, 0, PI, 0, true);
    ctx.lineTo(x + rx, top);
    ctx.closePath();
    ctx.fillStyle = lg(ctx, x - rx, 0, x + rx, 0, [shade(c1, -0.35), shade(c1, 0.45), c1, shade(c1, -0.4)]);
    ctx.fill();
    // quai
    ctx.strokeStyle = shade(c1, -0.45);
    ctx.lineWidth = h * 0.06;
    ctx.beginPath(); ctx.arc(x - rx - h * 0.04, top + h * 0.12, h * 0.07, PI * 0.5, PI * 1.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + rx + h * 0.04, top + h * 0.12, h * 0.07, -PI * 0.5, PI * 0.5); ctx.stroke();
    ell(ctx, x, top, rx, rx * 0.25);
    ctx.fillStyle = shade(c1, 0.3);
    ctx.fill();
    ell(ctx, x, top + h * 0.015, rx * 0.88, rx * 0.2);
    ctx.fillStyle = rg(ctx, x - rx * 0.3, top, 0, x, top, rx, [shade(brothC, 0.25), brothC]);
    ctx.fill();
    // bong bóng sôi
    if (busy) for (let i = 0; i < 4; i++) { const p = (t * 1.3 + i * 0.27) % 1; ell(ctx, x - rx * 0.6 + i * rx * 0.4, top + Math.sin(i * 3) * rx * 0.06, rx * 0.06 * p + 1, rx * 0.04 * p + 1); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill(); }
    steam(ctx, x, top - h * 0.05, h, t, 3, busy ? 0.75 : 0.25);
  }

  const COOKER = {};
  COOKER.pho = (ctx, x, y, w, h, t, b) => pot(ctx, x, y, w, h, t, b, '#b8c4cf', '#d9a04a');
  COOKER.mi = (ctx, x, y, w, h, t, b) => pot(ctx, x, y, w, h, t, b, '#c9773c', '#f0b234');
  COOKER.banhmi = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.42, h * 0.08, 0.35);
    const bw = w * 0.7, bh = h * 0.78;
    rr(ctx, x - bw / 2, y - bh / 2, bw, bh, h * 0.1);
    ctx.fillStyle = lg(ctx, 0, y - bh / 2, 0, y + bh / 2, ['#c85a3c', '#8e3420']);
    ctx.fill();
    rr(ctx, x - bw / 2, y - bh / 2, bw, bh * 0.16, h * 0.08);
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fill();
    rr(ctx, x - bw * 0.38, y - bh * 0.22, bw * 0.6, bh * 0.52, h * 0.05);
    ctx.fillStyle = b ? rg(ctx, x - bw * 0.08, y, 0, x - bw * 0.08, y, bw * 0.4, ['#ffd36b', '#ff7a1a', '#7a2a10']) : '#3a1f17';
    ctx.fill();
    ctx.strokeStyle = '#d9d9d9';
    ctx.lineWidth = h * 0.03;
    ctx.stroke();
    if (b) { ctx.globalAlpha = 0.6 + 0.3 * Math.sin(t * 8); ctx.fillStyle = 'rgba(255,180,60,0.25)'; ctx.fill(); ctx.globalAlpha = 1; }
    for (let i = 0; i < 2; i++) { ell(ctx, x + bw * 0.34, y - bh * 0.12 + i * bh * 0.3, h * 0.06, h * 0.06); ctx.fillStyle = '#eee'; ctx.fill(); }
  };
  COOKER.caphe = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.38, h * 0.08, 0.35);
    const bw = w * 0.56;
    rr(ctx, x - bw / 2, y - h * 0.4, bw, h * 0.84, h * 0.14);
    ctx.fillStyle = lg(ctx, x - bw / 2, 0, x + bw / 2, 0, ['#a8392a', '#ef6a4f', '#c4402c']);
    ctx.fill();
    rr(ctx, x - bw * 0.42, y - h * 0.46, bw * 0.84, h * 0.12, h * 0.05);
    ctx.fillStyle = lg(ctx, 0, y - h * 0.46, 0, y - h * 0.34, ['#ffffff', '#9aa4ad']);
    ctx.fill();
    // phin nhỏ
    rr(ctx, x - h * 0.12, y - h * 0.15, h * 0.24, h * 0.14, h * 0.03);
    ctx.fillStyle = lg(ctx, x - h * 0.12, 0, x + h * 0.12, 0, ['#8a949e', '#f1f4f7', '#7d8790']);
    ctx.fill();
    rr(ctx, x - h * 0.15, y + h * 0.12, h * 0.3, h * 0.24, h * 0.04);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
    if (b) {
      const p = (t * 3) % 1;
      ell(ctx, x, y + p * h * 0.15, h * 0.025, h * 0.035);
      ctx.fillStyle = '#4a2814';
      ctx.fill();
      steam(ctx, x, y + h * 0.1, h * 0.7, t, 2, 0.5);
    }
    ell(ctx, x + bw * 0.3, y - h * 0.25, h * 0.05, h * 0.05);
    ctx.fillStyle = b ? '#7CFF7C' : '#2e7d32';
    ctx.fill();
  };
  COOKER.che = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.44, h * 0.08, 0.35);
    const bw = w * 0.82;
    rr(ctx, x - bw / 2, y + h * 0.1, bw, h * 0.34, h * 0.06);
    ctx.fillStyle = lg(ctx, 0, y + h * 0.1, 0, y + h * 0.44, ['#b07a4a', '#7a4f2b']);
    ctx.fill();
    rr(ctx, x - bw / 2 + 3, y - h * 0.4, bw - 6, h * 0.52, h * 0.08);
    ctx.fillStyle = 'rgba(220,240,255,0.45)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    const cols = ['#f2c94c', '#56c271', '#fffdf4'];
    for (let i = 0; i < 3; i++) {
      const jx = x - bw * 0.28 + i * bw * 0.28, jy = y - h * 0.08;
      rr(ctx, jx - bw * 0.1, jy - h * 0.2, bw * 0.2, h * 0.28, h * 0.05);
      ctx.fillStyle = cols[i];
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.4)';
      ctx.fillRect(jx - bw * 0.07, jy - h * 0.17, bw * 0.03, h * 0.2);
    }
    if (b) for (let i = 0; i < 3; i++) { const p = (t * 1.5 + i / 3) % 1; ctx.globalAlpha = Math.sin(p * PI); drawSparkle(ctx, x - bw * 0.3 + i * bw * 0.3, y - h * 0.3 - p * h * 0.2, h * 0.06, '#fff'); ctx.globalAlpha = 1; }
  };
  COOKER.xeo = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.42, h * 0.08, 0.35);
    rr(ctx, x - w * 0.34, y + h * 0.18, w * 0.68, h * 0.26, h * 0.06);
    ctx.fillStyle = lg(ctx, 0, y + h * 0.18, 0, y + h * 0.44, ['#5b6470', '#2f353d']);
    ctx.fill();
    if (b) flame(ctx, x, y + h * 0.2, w * 0.45, t, false);
    ell(ctx, x, y + h * 0.05, w * 0.3, h * 0.16);
    ctx.fillStyle = lg(ctx, 0, y - h * 0.1, 0, y + h * 0.2, ['#5a5a5a', '#151515']);
    ctx.fill();
    ell(ctx, x, y + h * 0.03, w * 0.25, h * 0.12);
    ctx.fillStyle = b ? '#f4b41a' : '#2a2a2a';
    ctx.fill();
    ctx.strokeStyle = '#3b3b3b';
    ctx.lineWidth = h * 0.06;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + w * 0.29, y + h * 0.02); ctx.lineTo(x + w * 0.46, y - h * 0.1); ctx.stroke();
    if (b) for (let i = 0; i < 5; i++) { const p = (t * 2 + i * 0.2) % 1; ell(ctx, x - w * 0.18 + i * w * 0.09, y + h * 0.02 - p * h * 0.06, 2, 2); ctx.fillStyle = `rgba(255,255,255,${1 - p})`; ctx.fill(); }
  };
  COOKER.mia = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.38, h * 0.08, 0.35);
    // cây mía
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(x - w * 0.1 + i * w * 0.08, y - h * 0.2);
      ctx.rotate(-0.25 + i * 0.2 + (b ? Math.sin(t * 20 + i) * 0.04 : 0));
      rr(ctx, -h * 0.04, -h * 0.4, h * 0.08, h * 0.45, h * 0.03);
      ctx.fillStyle = lg(ctx, -h * 0.04, 0, h * 0.04, 0, ['#7a9a3a', '#c5d86d', '#6b8a2a']);
      ctx.fill();
      ctx.fillStyle = '#5a7322';
      for (let k = 0; k < 3; k++) ctx.fillRect(-h * 0.04, -h * 0.35 + k * h * 0.13, h * 0.08, h * 0.015);
      ctx.restore();
    }
    rr(ctx, x - w * 0.3, y - h * 0.2, w * 0.6, h * 0.62, h * 0.1);
    ctx.fillStyle = lg(ctx, x - w * 0.3, 0, x + w * 0.3, 0, ['#2e8b57', '#5fd38d', '#2b7a4b']);
    ctx.fill();
    for (let i = 0; i < 2; i++) {
      ell(ctx, x - w * 0.1 + i * w * 0.2, y - h * 0.02, h * 0.1, h * 0.1);
      ctx.fillStyle = lg(ctx, 0, y - h * 0.12, 0, y + h * 0.08, ['#eceff1', '#90a4ae']);
      ctx.fill();
      ctx.save();
      ctx.translate(x - w * 0.1 + i * w * 0.2, y - h * 0.02);
      ctx.rotate((b ? t * 8 : 0) * (i ? -1 : 1));
      ctx.fillStyle = '#607d8b';
      ctx.fillRect(-h * 0.08, -h * 0.015, h * 0.16, h * 0.03);
      ctx.restore();
    }
    rr(ctx, x - w * 0.06, y + h * 0.18, w * 0.12, h * 0.07, h * 0.02);
    ctx.fillStyle = '#cfd8dc';
    ctx.fill();
    if (b) { ell(ctx, x, y + h * 0.3 + ((t * 4) % 1) * h * 0.06, h * 0.02, h * 0.03); ctx.fillStyle = '#c0ca33'; ctx.fill(); }
  };
  COOKER.bao = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.4, h * 0.08, 0.35);
    for (let i = 0; i < 2; i++) {
      const ty = y + h * 0.12 - i * h * 0.26;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.32, ty - h * 0.1);
      ctx.lineTo(x - w * 0.32, ty + h * 0.12);
      ctx.ellipse(x, ty + h * 0.12, w * 0.32, h * 0.08, 0, PI, 0, true);
      ctx.lineTo(x + w * 0.32, ty - h * 0.1);
      ctx.closePath();
      ctx.fillStyle = lg(ctx, x - w * 0.32, 0, x + w * 0.32, 0, ['#a87a3d', '#e9c27a', '#b5853f']);
      ctx.fill();
      ctx.strokeStyle = 'rgba(110,70,20,0.6)';
      ctx.lineWidth = h * 0.02;
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x - w * 0.32, ty - h * 0.05 + k * h * 0.06); ctx.lineTo(x + w * 0.32, ty - h * 0.05 + k * h * 0.06); ctx.stroke(); }
    }
    ell(ctx, x, y - h * 0.24, w * 0.32, h * 0.09);
    ctx.fillStyle = lg(ctx, 0, y - h * 0.33, 0, y - h * 0.15, ['#f1d18f', '#c4934c']);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(x, y - h * 0.24, w * 0.3, h * 0.2, 0, PI, TAU);
    ctx.fillStyle = lg(ctx, 0, y - h * 0.44, 0, y - h * 0.24, ['#f1d18f', '#c08a42']);
    ctx.fill();
    steam(ctx, x, y - h * 0.4, h, t, 3, b ? 0.8 : 0.2);
  };
  COOKER.suon = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.44, h * 0.08, 0.35);
    rr(ctx, x - w * 0.4, y - h * 0.05, w * 0.8, h * 0.45, h * 0.08);
    ctx.fillStyle = lg(ctx, 0, y - h * 0.05, 0, y + h * 0.4, ['#4a4f57', '#1d2126']);
    ctx.fill();
    ell(ctx, x, y - h * 0.05, w * 0.4, h * 0.12);
    ctx.fillStyle = '#2a2d33';
    ctx.fill();
    for (let i = 0; i < 9; i++) {
      const cx = x - w * 0.3 + (i % 5) * w * 0.15 + Math.floor(i / 5) * w * 0.07, cy = y - h * 0.07 + Math.floor(i / 5) * h * 0.05;
      ell(ctx, cx, cy, w * 0.06, h * 0.035);
      const glow = b ? 0.6 + 0.4 * Math.sin(t * 6 + i) : 0.25;
      ctx.fillStyle = `rgba(255,${Math.round(80 + 80 * glow)},30,${glow})`;
      ctx.fill();
    }
    ctx.strokeStyle = '#b0b7bf';
    ctx.lineWidth = h * 0.02;
    for (let i = -4; i <= 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * w * 0.085, y - h * 0.15); ctx.lineTo(x + i * w * 0.085, y + h * 0.04); ctx.stroke(); }
    steam(ctx, x, y - h * 0.15, h, t, 3, b ? 0.55 : 0.12);
  };
  COOKER.sinhto = function (ctx, x, y, w, h, t, b) {
    shadow(ctx, x, y + h * 0.44, w * 0.32, h * 0.08, 0.35);
    const jx = x + (b ? Math.sin(t * 40) * 1.5 : 0);
    rr(ctx, x - w * 0.22, y + h * 0.16, w * 0.44, h * 0.28, h * 0.08);
    ctx.fillStyle = lg(ctx, 0, y + h * 0.16, 0, y + h * 0.44, ['#4e5d6c', '#25303b']);
    ctx.fill();
    ell(ctx, x + w * 0.1, y + h * 0.3, h * 0.04, h * 0.04);
    ctx.fillStyle = b ? '#ff5252' : '#90a4ae';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(jx - w * 0.2, y - h * 0.4);
    ctx.lineTo(jx - w * 0.14, y + h * 0.16);
    ctx.lineTo(jx + w * 0.14, y + h * 0.16);
    ctx.lineTo(jx + w * 0.2, y - h * 0.4);
    ctx.closePath();
    ctx.fillStyle = 'rgba(220,240,255,0.5)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    const lvl = y - h * 0.05;
    ctx.fillStyle = b ? `hsl(${(t * 120) % 360},70%,70%)` : '#f5e6c8';
    ctx.fillRect(jx - w * 0.3, lvl + (b ? Math.sin(t * 25) * 3 : 0), w * 0.6, h * 0.3);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, jx - w * 0.21, y - h * 0.46, w * 0.42, h * 0.08, h * 0.03);
    ctx.fillStyle = '#37474f';
    ctx.fill();
  };

  A.drawCooker = function (ctx, id, x, y, w, h, t, busy) {
    const f = COOKER[id];
    if (f) f(ctx, x, y, w, h, t, busy);
  };

  /* Nguồn đồ uống/tráng miệng: bình lớn + ly bày sẵn */
  A.drawSource = function (ctx, id, x, y, w, h, t) {
    shadow(ctx, x, y + h * 0.42, w * 0.45, h * 0.09, 0.3);
    if (id === 'flan') {
      // tủ mát nhỏ
      rr(ctx, x - w * 0.42, y - h * 0.42, w * 0.84, h * 0.82, h * 0.1);
      ctx.fillStyle = lg(ctx, x - w * 0.42, 0, x + w * 0.42, 0, ['#9ed8f0', '#e8f7ff', '#8cc7e0']);
      ctx.fill();
      rr(ctx, x - w * 0.36, y - h * 0.34, w * 0.72, h * 0.6, h * 0.06);
      ctx.fillStyle = 'rgba(255,255,255,0.55)';
      ctx.fill();
      for (let i = 0; i < 2; i++) A.drawItem(ctx, 'flan', [], x - w * 0.17 + i * w * 0.34, y - h * 0.06, Math.min(w * 0.36, h * 0.5));
      return;
    }
    // bình nước lớn
    const jw = w * 0.34, jx = x - w * 0.18;
    rr(ctx, jx - jw / 2, y - h * 0.44, jw, h * 0.7, jw * 0.3);
    ctx.fillStyle = 'rgba(220,240,255,0.5)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = id === 'trada' ? lg(ctx, 0, y - h * 0.3, 0, y + h * 0.3, ['#e8a85c', '#a5561a']) : lg(ctx, 0, y - h * 0.3, 0, y + h * 0.3, ['#ffe17a', '#e0a030']);
    ctx.fillRect(jx - jw, y - h * 0.3 + Math.sin(t * 2) * 2, jw * 2, h);
    ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.stroke();
    rr(ctx, jx - jw * 0.15, y + h * 0.1, jw * 0.3, h * 0.08, 3);
    ctx.fillStyle = '#e53935';
    ctx.fill();
    A.drawItem(ctx, id, [], x + w * 0.2, y + h * 0.05, Math.min(w * 0.42, h * 0.62));
  };

  A.drawTrash = function (ctx, x, y, s, t, open) {
    shadow(ctx, x, y + s * 0.42, s * 0.36, s * 0.08, 0.3);
    ctx.beginPath();
    ctx.moveTo(x - s * 0.3, y - s * 0.2);
    ctx.lineTo(x - s * 0.24, y + s * 0.4);
    ctx.lineTo(x + s * 0.24, y + s * 0.4);
    ctx.lineTo(x + s * 0.3, y - s * 0.2);
    ctx.closePath();
    ctx.fillStyle = lg(ctx, x - s * 0.3, 0, x + s * 0.3, 0, ['#2e7d32', '#66bb6a', '#2e7d32']);
    ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.2)';
    ctx.lineWidth = s * 0.03;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(x + i * s * 0.12, y - s * 0.1); ctx.lineTo(x + i * s * 0.1, y + s * 0.32); ctx.stroke(); }
    ctx.save();
    ctx.translate(x - s * 0.32, y - s * 0.22);
    ctx.rotate(open ? -0.6 + Math.sin(t * 10) * 0.08 : 0);
    rr(ctx, 0, -s * 0.08, s * 0.64, s * 0.1, s * 0.04);
    ctx.fillStyle = '#1b5e20';
    ctx.fill();
    rr(ctx, s * 0.24, -s * 0.15, s * 0.16, s * 0.08, s * 0.03);
    ctx.fill();
    ctx.restore();
  };

  function drawSparkle(ctx, x, y, r, c) {
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4, rad = i % 2 ? r * 0.35 : r;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.fillStyle = c || '#fff';
    ctx.fill();
  }
  A.sparkle = drawSparkle;

  /* =================== 4. NHÂN VẬT CHIBI =================== */
  const LOOKS = {
    normal:  { skin: '#f6d1b0', hair: '#2d1f1a', hs: 'short', shirt: '#4a90d9' },
    granny:  { skin: '#f0c8a6', hair: '#e3e3e3', hs: 'bun', shirt: '#8e5ea2', acc: ['glasses'] },
    student: { skin: '#f8d6b8', hair: '#1e1a18', hs: 'spiky', shirt: '#ffffff', acc: ['scarf', 'backpack'] },
    worker:  { skin: '#e0ae86', hair: '#2b2016', hs: 'short', shirt: '#ff8c2a', acc: ['vest', 'helmet'] },
    office:  { skin: '#f8d5bd', hair: '#4a2a1a', hs: 'long', shirt: '#ff8fb1', acc: ['bow'] },
    tourist: { skin: '#ffe0cc', hair: '#f2c94c', hs: 'short', shirt: '#26c6da', acc: ['flowers', 'sunhat', 'camera'] },
    shipper: { skin: '#e8b892', hair: '#2b2016', hs: 'short', shirt: '#18a558', acc: ['shipHelmet'] },
    critic:  { skin: '#f3cfae', hair: '#5a4a42', hs: 'short', shirt: '#ffffff', acc: ['chefCoat', 'chefHat', 'mustache'] },
    // phụ bếp + đầu bếp
    chef:    { skin: '#f8d6b8', hair: '#2b1a12', hs: 'pigtails', shirt: '#ffffff', acc: ['chefCoat', 'chefHat', 'apron'] },
    ti:      { skin: '#f8d6b8', hair: '#1e1a18', hs: 'spiky', shirt: '#ffd54f', acc: ['chefHat', 'apron'] },
    mai:     { skin: '#f5ccaa', hair: '#2b1a12', hs: 'long', shirt: '#e57373', acc: ['nonla', 'apron'] },
    ba:      { skin: '#e3b48f', hair: '#bdbdbd', hs: 'short', shirt: '#90caf9', acc: ['towel', 'mustache'] },
  };
  A.LOOKS = LOOKS;

  /* Vẽ người: (x, y) = điểm giữa thắt lưng (bị quầy che bên dưới), s = tỉ lệ.
   * st: {t, mood:'ok'|'yum'|'happy'|'angry'|'worried', bob, blink, wave}
   */
  A.drawPerson = function (ctx, lookId, x, y, s, st) {
    const L = LOOKS[lookId] || LOOKS.normal;
    const acc = L.acc || [];
    const t = st.t || 0;
    const mood = st.mood || 'ok';
    const bob = st.bob || 0;
    ctx.save();
    ctx.translate(x, y + bob);
    ctx.scale(s * (1 + (st.squash || 0)), s * (1 - (st.squash || 0)));

    // ---- tóc phía sau (vẽ trước thân để không che áo) ----
    {
      const hy0 = -100 + Math.sin(t * 3) * 1.2;
      ctx.fillStyle = L.hair;
      if (L.hs === 'long') { rr(ctx, -41, hy0 - 20, 82, 70, 30); ctx.fill(); }
      if (L.hs === 'bun') { ell(ctx, 0, hy0 - 40, 16, 14); ctx.fill(); }
      if (L.hs === 'pigtails') { ell(ctx, -40, hy0 + 8, 12, 18, 0.3); ctx.fill(); ell(ctx, 40, hy0 + 8, 12, 18, -0.3); ctx.fill(); }
    }
    // ---- thân ----
    if (acc.includes('backpack')) { rr(ctx, -34, -64, 68, 56, 16); ctx.fillStyle = '#3f51b5'; ctx.fill(); }
    ctx.beginPath();
    ctx.moveTo(-30, 30);
    ctx.lineTo(-32, -38);
    ctx.quadraticCurveTo(-30, -66, 0, -68);
    ctx.quadraticCurveTo(30, -66, 32, -38);
    ctx.lineTo(30, 30);
    ctx.closePath();
    ctx.fillStyle = lg(ctx, -32, 0, 32, 0, [shade(L.shirt, 0.25), L.shirt, shade(L.shirt, -0.22)]);
    ctx.fill();
    if (acc.includes('flowers')) for (let i = 0; i < 5; i++) drawSparkle(ctx, -18 + (i % 3) * 16, -50 + Math.floor(i / 3) * 22 + (i % 2) * 6, 6, i % 2 ? '#ffeb3b' : '#ff7043');
    if (acc.includes('vest')) { ctx.fillStyle = '#e8e8e8'; ctx.fillRect(-31, -30, 62, 6); ctx.fillRect(-31, -14, 62, 6); }
    if (acc.includes('chefCoat')) { ctx.fillStyle = '#cfd8dc'; for (let i = 0; i < 3; i++) { ell(ctx, -8, -50 + i * 14, 2.6, 2.6); ctx.fill(); ell(ctx, 8, -50 + i * 14, 2.6, 2.6); ctx.fill(); } }
    if (acc.includes('apron')) { rr(ctx, -20, -40, 40, 70, 10); ctx.fillStyle = lookId === 'mai' ? '#fff3e0' : '#ff8a65'; ctx.fill(); }
    if (acc.includes('scarf')) {
      ctx.fillStyle = '#e53935';
      ctx.beginPath(); ctx.moveTo(-14, -64); ctx.lineTo(14, -64); ctx.lineTo(0, -52); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-2, -55); ctx.lineTo(-9, -30); ctx.lineTo(0, -32); ctx.closePath(); ctx.fill();
    }
    if (acc.includes('towel')) { ctx.fillStyle = '#fafafa'; rr(ctx, -30, -66, 18, 40, 6); ctx.fill(); }
    if (acc.includes('camera')) {
      ctx.strokeStyle = '#333'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.moveTo(-22, -62); ctx.lineTo(4, -30); ctx.lineTo(22, -62); ctx.stroke();
      rr(ctx, -10, -36, 26, 18, 4); ctx.fillStyle = '#263238'; ctx.fill();
      ell(ctx, 3, -27, 6, 6); ctx.fillStyle = '#90caf9'; ctx.fill();
    }
    // tay
    const wave = st.wave ? Math.sin(t * 12) * 0.5 : 0;
    const swing = st.walking ? Math.sin(t * 12) * 6 : 0;
    ctx.fillStyle = shade(L.shirt, -0.1);
    ell(ctx, -33, -30 + swing, 10, 16, 0.25);
    ctx.fill();
    ctx.save();
    ctx.translate(33, -40);
    ctx.rotate(-wave - (st.wave ? 2.2 : -0.25));
    ell(ctx, 0, 12 - swing, 10, 16);
    ctx.fill();
    ell(ctx, 0, 28 - swing, 8, 8);
    ctx.fillStyle = L.skin;
    ctx.fill();
    ctx.restore();
    ell(ctx, -36, -16 + swing, 8, 8);
    ctx.fillStyle = L.skin;
    ctx.fill();

    // ---- đầu ----
    const hy = -100 + Math.sin(t * 3) * 1.2;
    // tai
    ell(ctx, -37, hy + 4, 7, 9); ctx.fillStyle = shade(L.skin, -0.08); ctx.fill();
    ell(ctx, 37, hy + 4, 7, 9); ctx.fill();
    // mặt
    ell(ctx, 0, hy, 38, 36);
    ctx.fillStyle = rg(ctx, -12, hy - 14, 4, 0, hy, 42, [shade(L.skin, 0.25), L.skin, shade(L.skin, -0.12)]);
    ctx.fill();
    if (mood === 'angry') { ctx.fillStyle = 'rgba(255,60,40,0.28)'; ell(ctx, 0, hy + 4, 37, 33); ctx.fill(); }
    // tóc trước
    ctx.fillStyle = L.hair;
    ctx.beginPath();
    if (L.hs === 'spiky') {
      ctx.moveTo(-38, hy - 2);
      for (let i = 0; i <= 8; i++) ctx.lineTo(-38 + i * 9.5, hy - 30 - (i % 2 ? 12 : 0) - Math.sin(i) * 3);
      ctx.lineTo(38, hy - 2);
      ctx.quadraticCurveTo(20, hy - 16, 0, hy - 14);
      ctx.quadraticCurveTo(-20, hy - 16, -38, hy - 2);
    } else {
      ctx.moveTo(-39, hy + 2);
      ctx.bezierCurveTo(-42, hy - 44, 42, hy - 44, 39, hy + 2);
      ctx.quadraticCurveTo(30, hy - 18, 8, hy - 16);
      ctx.quadraticCurveTo(-4, hy - 8, -14, hy - 16);
      ctx.quadraticCurveTo(-30, hy - 16, -39, hy + 2);
    }
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ell(ctx, -14, hy - 28, 12, 5, -0.3);
    ctx.fill();

    // ---- mặt: mắt, má, miệng ----
    const blink = st.blink;
    ctx.fillStyle = '#2b1d16';
    ctx.strokeStyle = '#2b1d16';
    ctx.lineCap = 'round';
    ctx.lineWidth = 3.2;
    if (mood === 'happy' || mood === 'yum') {
      for (const ex of [-13, 13]) { ctx.beginPath(); ctx.arc(ex, hy + 4, 6, PI * 1.15, PI * 1.85); ctx.stroke(); }
    } else if (blink) {
      for (const ex of [-13, 13]) { ctx.beginPath(); ctx.moveTo(ex - 5, hy + 2); ctx.lineTo(ex + 5, hy + 2); ctx.stroke(); }
    } else {
      for (const ex of [-13, 13]) {
        ell(ctx, ex, hy + 1, 5, 6.5);
        ctx.fillStyle = '#2b1d16';
        ctx.fill();
        ell(ctx, ex + 1.6, hy - 1.6, 1.9, 2.1);
        ctx.fillStyle = '#ffffff';
        ctx.fill();
      }
    }
    // lông mày
    ctx.lineWidth = 2.6;
    if (mood === 'angry') { ctx.beginPath(); ctx.moveTo(-20, hy - 12); ctx.lineTo(-7, hy - 7); ctx.moveTo(20, hy - 12); ctx.lineTo(7, hy - 7); ctx.stroke(); }
    else if (mood === 'worried') { ctx.beginPath(); ctx.moveTo(-19, hy - 7); ctx.lineTo(-8, hy - 11); ctx.moveTo(19, hy - 7); ctx.lineTo(8, hy - 11); ctx.stroke(); }
    // má hồng
    ctx.fillStyle = 'rgba(255,120,130,0.38)';
    ell(ctx, -23, hy + 13, 7, 4.5); ctx.fill();
    ell(ctx, 23, hy + 13, 7, 4.5); ctx.fill();
    // miệng
    ctx.lineWidth = 2.8;
    if (mood === 'yum' || mood === 'happy') {
      ctx.beginPath();
      ctx.moveTo(-8, hy + 15);
      ctx.quadraticCurveTo(0, hy + 28, 8, hy + 15);
      ctx.closePath();
      ctx.fillStyle = '#c2185b';
      ctx.fill();
      ell(ctx, 0, hy + 21, 4, 2.5); ctx.fillStyle = '#ff8a9a'; ctx.fill();
    } else if (mood === 'angry') {
      ctx.beginPath(); ctx.arc(0, hy + 24, 7, PI * 1.2, PI * 1.8); ctx.stroke();
    } else if (mood === 'worried') {
      ctx.beginPath(); ctx.moveTo(-7, hy + 19); ctx.quadraticCurveTo(-3, hy + 16, 0, hy + 19); ctx.quadraticCurveTo(3, hy + 22, 7, hy + 19); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.arc(0, hy + 14, 6, PI * 0.2, PI * 0.8); ctx.stroke();
    }
    if (acc.includes('mustache')) {
      ctx.fillStyle = L.hair;
      ctx.beginPath(); ctx.ellipse(-7, hy + 12, 8, 3.5, 0.25, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.ellipse(7, hy + 12, 8, 3.5, -0.25, 0, TAU); ctx.fill();
    }
    if (acc.includes('glasses')) {
      ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 2;
      ell(ctx, -13, hy + 2, 9, 8); ctx.stroke();
      ell(ctx, 13, hy + 2, 9, 8); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-4, hy + 1); ctx.lineTo(4, hy + 1); ctx.stroke();
    }
    // mồ hôi khi sốt ruột
    if (mood === 'worried' || mood === 'angry') {
      const p = (t * 1.5) % 1;
      ctx.fillStyle = 'rgba(120,200,255,0.9)';
      ctx.beginPath();
      ctx.moveTo(32, hy - 18 + p * 10);
      ctx.quadraticCurveTo(38, hy - 6 + p * 10, 32, hy - 4 + p * 10);
      ctx.quadraticCurveTo(26, hy - 6 + p * 10, 32, hy - 18 + p * 10);
      ctx.fill();
    }
    if (mood === 'angry') {
      // gân giận
      ctx.strokeStyle = '#e53935'; ctx.lineWidth = 3;
      const ax = -26, ay = hy - 26;
      ctx.beginPath(); ctx.moveTo(ax - 6, ay - 2); ctx.lineTo(ax - 2, ay - 2); ctx.lineTo(ax - 2, ay - 6); ctx.moveTo(ax + 6, ay - 2); ctx.lineTo(ax + 2, ay - 2); ctx.lineTo(ax + 2, ay - 6);
      ctx.moveTo(ax - 6, ay + 2); ctx.lineTo(ax - 2, ay + 2); ctx.lineTo(ax - 2, ay + 6); ctx.moveTo(ax + 6, ay + 2); ctx.lineTo(ax + 2, ay + 2); ctx.lineTo(ax + 2, ay + 6); ctx.stroke();
    }

    // ---- mũ, phụ kiện đầu ----
    if (acc.includes('helmet')) {
      ctx.beginPath(); ctx.ellipse(0, hy - 18, 42, 30, 0, PI, TAU); ctx.fillStyle = lg(ctx, 0, hy - 48, 0, hy - 18, ['#fff176', '#fbc02d']); ctx.fill();
      rr(ctx, -46, hy - 22, 92, 8, 4); ctx.fillStyle = '#f9a825'; ctx.fill();
    }
    if (acc.includes('shipHelmet')) {
      ctx.beginPath(); ctx.ellipse(0, hy - 10, 44, 38, 0, PI, TAU); ctx.fillStyle = lg(ctx, 0, hy - 48, 0, hy - 10, ['#4cd47f', '#118a43']); ctx.fill();
      rr(ctx, -44, hy - 14, 88, 7, 3); ctx.fillStyle = '#0d6e35'; ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('GO', 0, hy - 28);
    }
    if (acc.includes('sunhat')) {
      ell(ctx, 0, hy - 20, 58, 12); ctx.fillStyle = '#f5deb3'; ctx.fill();
      ctx.beginPath(); ctx.ellipse(0, hy - 22, 32, 24, 0, PI, TAU); ctx.fillStyle = '#f0d29a'; ctx.fill();
      ctx.fillStyle = '#ef5350'; ctx.fillRect(-32, hy - 28, 64, 6);
    }
    if (acc.includes('chefHat')) {
      rr(ctx, -26, hy - 46, 52, 18, 4); ctx.fillStyle = '#f5f5f5'; ctx.fill();
      ctx.fillStyle = '#ffffff';
      ell(ctx, -16, hy - 56, 16, 15); ctx.fill(); ell(ctx, 16, hy - 56, 16, 15); ctx.fill(); ell(ctx, 0, hy - 66, 18, 17); ctx.fill();
      ctx.strokeStyle = '#e0e0e0'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(-10, hy - 46); ctx.lineTo(-10, hy - 30); ctx.moveTo(10, hy - 46); ctx.lineTo(10, hy - 30); ctx.stroke();
    }
    if (acc.includes('nonla')) {
      ctx.beginPath(); ctx.moveTo(-60, hy - 18); ctx.lineTo(0, hy - 72); ctx.lineTo(60, hy - 18); ctx.quadraticCurveTo(0, hy - 8, -60, hy - 18);
      ctx.fillStyle = lg(ctx, -60, 0, 60, 0, ['#e6c77a', '#fff3c4', '#d9b25e']); ctx.fill();
      ctx.strokeStyle = 'rgba(150,110,40,0.5)'; ctx.lineWidth = 1.2;
      for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-60 * (1 - i / 4) , hy - 18 - 54 * (i / 4)); ctx.lineTo(60 * (1 - i / 4), hy - 18 - 54 * (i / 4)); ctx.stroke(); }
    }
    if (acc.includes('bow')) {
      ctx.fillStyle = '#ff4081';
      ctx.beginPath(); ctx.moveTo(22, hy - 30); ctx.lineTo(10, hy - 40); ctx.lineTo(10, hy - 20); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(22, hy - 30); ctx.lineTo(34, hy - 40); ctx.lineTo(34, hy - 20); ctx.closePath(); ctx.fill();
      ell(ctx, 22, hy - 30, 4, 4); ctx.fill();
    }
    ctx.restore();
  };

  /* Cún Vàng */
  A.drawDog = function (ctx, x, y, s, t, act) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    shadow(ctx, 0, 4, 34, 8, 0.25);
    const wag = Math.sin(t * (act ? 22 : 8)) * 0.5;
    ctx.save(); ctx.translate(24, -18); ctx.rotate(-0.8 + wag);
    rr(ctx, -4, -22, 8, 24, 4); ctx.fillStyle = '#e0a44a'; ctx.fill(); ctx.restore();
    ell(ctx, 0, -16, 28, 18); ctx.fillStyle = lg(ctx, 0, -34, 0, 2, ['#ffd27f', '#e09b3d']); ctx.fill();
    ell(ctx, -10, -2, 6, 5); ctx.fillStyle = '#e09b3d'; ctx.fill(); ell(ctx, 12, -2, 6, 5); ctx.fill();
    const hy = -40 + (act ? Math.abs(Math.sin(t * 10)) * -4 : 0);
    ell(ctx, -18, hy - 4, 9, 16, 0.4); ctx.fillStyle = '#b5762e'; ctx.fill();
    ell(ctx, 18, hy - 4, 9, 16, -0.4); ctx.fill();
    ell(ctx, 0, hy, 22, 20); ctx.fillStyle = rg(ctx, -6, hy - 8, 2, 0, hy, 24, ['#ffe2a8', '#e9a84f']); ctx.fill();
    ell(ctx, 0, hy + 8, 11, 8); ctx.fillStyle = '#fff3dc'; ctx.fill();
    ell(ctx, 0, hy + 4, 4, 3); ctx.fillStyle = '#3e2723'; ctx.fill();
    ell(ctx, -8, hy - 4, 3, 3.6); ctx.fill(); ell(ctx, 8, hy - 4, 3, 3.6); ctx.fill();
    ctx.fillStyle = '#fff'; ell(ctx, -7, hy - 5, 1, 1.2); ctx.fill(); ell(ctx, 9, hy - 5, 1, 1.2); ctx.fill();
    if (act) { ell(ctx, 0, hy + 14, 4, 5); ctx.fillStyle = '#ff6f91'; ctx.fill(); }
    rr(ctx, -12, hy + 14, 24, 5, 2); ctx.fillStyle = '#e53935'; ctx.fill();
    ctx.restore();
  };

  /* =================== 5. PHÔNG NỀN QUÁN =================== */
  // Bầu trời theo thời gian trong ca: p = 0..1
  function sky(ctx, x, y, w, h, theme, p) {
    const sets = {
      ganh: [['#8fd3ff', '#d9f2ff'], ['#ffb27a', '#ffe0b8']],
      phoco: [['#9ad7ff', '#e3f5ff'], ['#ff9f7a', '#ffd9b0']],
      benthanh: [['#7ec8ff', '#ffffff'], ['#ffa86b', '#ffe3c2']],
      hoian: [['#ffb26b', '#ffe0a8'], ['#3b2a6b', '#c46b8a']],
      saigon: [['#1b1f4b', '#3a2f7a'], ['#0b0d2b', '#2a1f55']],
    }[theme];
    const a = sets[0], b = sets[1];
    const mix = (c1, c2) => {
      const x1 = hexRgb(c1), x2 = hexRgb(c2);
      return `rgb(${x1.map((v, i) => Math.round(v + (x2[i] - v) * p)).join(',')})`;
    };
    ctx.fillStyle = lg(ctx, 0, y, 0, y + h, [mix(a[0], b[0]), mix(a[1], b[1])]);
    ctx.fillRect(x, y, w, h);
  }

  function lantern(ctx, x, y, s, c, t) {
    const sw = Math.sin(t * 1.5 + x) * 0.08;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(sw);
    ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.9); ctx.lineTo(0, -s * 0.5); ctx.stroke();
    ctx.shadowColor = c; ctx.shadowBlur = s * 0.6;
    ell(ctx, 0, 0, s * 0.42, s * 0.5);
    ctx.fillStyle = rg(ctx, -s * 0.1, -s * 0.1, 0, 0, 0, s * 0.5, [shade(c, 0.5), c, shade(c, -0.25)]);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = rgba('#000000', 0.15); ctx.lineWidth = 1;
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.ellipse(0, 0, Math.abs(i) * s * 0.25 + 0.5, s * 0.5, 0, 0, TAU); ctx.stroke(); }
    ctx.fillStyle = '#f9a825';
    ctx.fillRect(-s * 0.2, -s * 0.55, s * 0.4, s * 0.1);
    ctx.fillRect(-s * 0.2, s * 0.45, s * 0.4, s * 0.1);
    ctx.strokeStyle = '#f9a825';
    for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.06, s * 0.55); ctx.lineTo(i * s * 0.07, s * 0.85); ctx.stroke(); }
    ctx.restore();
  }
  A.lantern = lantern;

  function signboard(ctx, x, y, w, h, text, bg, fg) {
    shadow(ctx, x + w / 2, y + h + 6, w * 0.45, 6, 0.2);
    rr(ctx, x, y, w, h, h * 0.2);
    ctx.fillStyle = lg(ctx, 0, y, 0, y + h, [shade(bg, 0.15), bg, shade(bg, -0.25)]);
    ctx.fill();
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3;
    rr(ctx, x + 5, y + 5, w - 10, h - 10, h * 0.15);
    ctx.stroke();
    ctx.fillStyle = fg;
    ctx.font = `900 ${Math.round(h * 0.5)}px "Baloo 2", "Nunito", system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2 + 2);
  }

  function windowFrame(ctx, x, y, w, h, frame, theme, p, t) {
    rr(ctx, x - 8, y - 8, w + 16, h + 16, 8);
    ctx.fillStyle = shade(frame, -0.2);
    ctx.fill();
    ctx.save();
    rr(ctx, x, y, w, h, 4);
    ctx.clip();
    sky(ctx, x, y, w, h, theme, p);
    // cảnh xa: nhà phố
    for (let i = 0; i < 5; i++) {
      const bx = x + i * w * 0.22 - 10, bh = h * (0.35 + ((i * 37) % 30) / 100);
      ctx.fillStyle = theme === 'saigon' ? '#2a2f5a' : ['#f6c26b', '#e98b6d', '#8fc3a6', '#f1e3b0', '#b9a3d6'][i];
      ctx.globalAlpha = 0.85;
      ctx.fillRect(bx, y + h - bh, w * 0.2, bh);
      ctx.globalAlpha = 1;
      ctx.fillStyle = theme === 'saigon' ? '#ffe082' : 'rgba(255,255,255,0.5)';
      for (let k = 0; k < 3; k++) ctx.fillRect(bx + 6 + (k % 2) * 14, y + h - bh + 8 + k * 16, 8, 10);
    }
    ctx.restore();
    ctx.strokeStyle = frame;
    ctx.lineWidth = 6;
    ctx.strokeRect(x, y, w, h);
    ctx.beginPath(); ctx.moveTo(x + w / 2, y); ctx.lineTo(x + w / 2, y + h); ctx.moveTo(x, y + h / 2); ctx.lineTo(x + w, y + h / 2); ctx.stroke();
  }

  /* Vẽ tường/bối cảnh phía sau khách. p: tiến độ ca 0..1 (đổi màu trời) */
  A.drawBackground = function (ctx, theme, W, H, cy, t, p, decos) {
    decos = decos || [];
    if (theme === 'ganh') {
      sky(ctx, 0, 0, W, cy, theme, p);
      // mặt trời / mây
      ell(ctx, W * 0.82, cy * 0.22, 40, 40); ctx.fillStyle = 'rgba(255,240,150,0.9)'; ctx.fill();
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 330 + t * 12) % (W + 300)) - 150, cyy = 50 + (i % 2) * 40;
        ctx.fillStyle = 'rgba(255,255,255,0.85)';
        ell(ctx, cx, cyy, 50, 18); ctx.fill(); ell(ctx, cx + 30, cyy - 12, 30, 20); ctx.fill(); ell(ctx, cx - 25, cyy - 6, 26, 15); ctx.fill();
      }
      // hồ + tháp rùa + cầu
      ctx.fillStyle = lg(ctx, 0, cy * 0.55, 0, cy, ['#5fb7c9', '#3a8fa6']);
      ctx.fillRect(0, cy * 0.58, W, cy * 0.42);
      ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
      for (let i = 0; i < 12; i++) { const wx = ((i * 113 + t * 20) % W); ctx.beginPath(); ctx.moveTo(wx, cy * 0.7 + (i % 4) * 14); ctx.lineTo(wx + 26, cy * 0.7 + (i % 4) * 14); ctx.stroke(); }
      const tx = W * 0.6, ty = cy * 0.6;
      ctx.fillStyle = '#7a8a6a'; ell(ctx, tx, ty + 6, 70, 10); ctx.fill();
      ctx.fillStyle = '#efe3c6'; ctx.fillRect(tx - 26, ty - 46, 52, 48);
      ctx.fillRect(tx - 18, ty - 70, 36, 26); ctx.fillRect(tx - 10, ty - 88, 20, 20);
      ctx.fillStyle = '#b8724a'; ctx.fillRect(tx - 30, ty - 50, 60, 6); ctx.fillRect(tx - 22, ty - 74, 44, 5); ctx.fillRect(tx - 14, ty - 92, 28, 5);
      ctx.fillStyle = '#6b5b45'; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(tx - 14 + i * 14, ty - 20, 5, PI, 0); ctx.fillRect(tx - 19 + i * 14, ty - 20, 10, 14); ctx.fill(); }
      // cầu Thê Húc
      ctx.strokeStyle = '#e53935'; ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(-10, cy * 0.66); ctx.quadraticCurveTo(W * 0.18, cy * 0.42, W * 0.36, cy * 0.66); ctx.stroke();
      ctx.lineWidth = 3;
      for (let i = 1; i < 10; i++) { const bx = -10 + i * (W * 0.37) / 10, by = cy * 0.66 - Math.sin((i / 10) * PI) * cy * 0.19; ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx, by - 16); ctx.stroke(); }
      // cây
      for (const tx2 of [W * 0.05, W * 0.93]) {
        ctx.fillStyle = '#6d4c41'; ctx.fillRect(tx2 - 8, cy * 0.4, 16, cy * 0.6);
        for (let i = 0; i < 4; i++) { ell(ctx, tx2 + Math.cos(i * 1.6) * 40, cy * 0.32 + Math.sin(i * 1.6) * 24, 52, 42); ctx.fillStyle = ['#4caf50', '#66bb6a', '#388e3c', '#81c784'][i]; ctx.fill(); }
      }
      // ô dù đỏ
      ctx.save(); ctx.translate(W * 0.5, cy * 0.12);
      ctx.beginPath(); ctx.moveTo(-W * 0.32, 60); ctx.quadraticCurveTo(0, -30, W * 0.32, 60); ctx.closePath();
      ctx.fillStyle = lg(ctx, 0, -20, 0, 60, ['#ff6b5b', '#d93a2b']); ctx.fill();
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 6; i++) { ctx.beginPath(); ctx.moveTo(-W * 0.32 + i * W * 0.107, 60); ctx.quadraticCurveTo(-W * 0.32 + (i + 0.5) * W * 0.107, 70, -W * 0.32 + (i + 1) * W * 0.107, 60); ctx.fillStyle = i % 2 ? '#ffffff' : '#ff6b5b'; ctx.fill(); }
      ctx.restore();
      signboard(ctx, W * 0.5 - 120, cy * 0.12 + 62, 240, 52, 'PHỞ GÁNH', '#ffe082', '#c62828');
    } else if (theme === 'phoco') {
      ctx.fillStyle = lg(ctx, 0, 0, 0, cy, ['#f7d384', '#e9b75a']);
      ctx.fillRect(0, 0, W, cy);
      // vệt tường cũ
      ctx.fillStyle = 'rgba(170,110,40,0.12)';
      for (let i = 0; i < 9; i++) { ell(ctx, (i * 173) % W, (i * 97) % cy, 60, 24); ctx.fill(); }
      windowFrame(ctx, W * 0.08, cy * 0.2, W * 0.16, cy * 0.42, '#3d8b5a', 'phoco', p, t);
      windowFrame(ctx, W * 0.76, cy * 0.2, W * 0.16, cy * 0.42, '#3d8b5a', 'phoco', p, t);
      // cửa chớp
      for (const wx of [W * 0.08 - 34, W * 0.24 + 8, W * 0.76 - 34, W * 0.92 + 8]) { rr(ctx, wx, cy * 0.2 - 8, 26, cy * 0.42 + 16, 4); ctx.fillStyle = '#2f7a4c'; ctx.fill(); ctx.fillStyle = '#3d9a60'; for (let k = 0; k < 8; k++) ctx.fillRect(wx + 3, cy * 0.2 + k * cy * 0.05, 20, 4); }
      signboard(ctx, W * 0.5 - 170, Math.max(84, cy * 0.08), 340, 66, 'PHỞ GIA TRUYỀN', '#c62828', '#ffe082');
      // kệ gỗ + bát
      ctx.fillStyle = '#8d5a33'; ctx.fillRect(W * 0.36, cy * 0.52, W * 0.28, 10);
      for (let i = 0; i < 5; i++) A.drawItem(ctx, 'pho', [], W * 0.39 + i * W * 0.055, cy * 0.47, 36);
    } else if (theme === 'benthanh') {
      sky(ctx, 0, 0, W, cy, theme, p);
      // tháp đồng hồ chợ
      const tx = W * 0.5;
      ctx.fillStyle = '#f3e7c9'; ctx.fillRect(tx - 60, cy * 0.15, 120, cy * 0.6);
      ctx.fillStyle = '#d9c7a0'; ctx.fillRect(tx - 80, cy * 0.5, 160, cy * 0.3);
      ell(ctx, tx, cy * 0.3, 30, 30); ctx.fillStyle = '#ffffff'; ctx.fill(); ctx.strokeStyle = '#5d4037'; ctx.lineWidth = 3; ctx.stroke();
      ctx.beginPath(); ctx.moveTo(tx, cy * 0.3); ctx.lineTo(tx + Math.cos(t * 0.5) * 20, cy * 0.3 + Math.sin(t * 0.5) * 20); ctx.moveTo(tx, cy * 0.3); ctx.lineTo(tx, cy * 0.3 - 14); ctx.stroke();
      ctx.fillStyle = '#b84a3a'; ctx.beginPath(); ctx.moveTo(tx - 70, cy * 0.15); ctx.lineTo(tx, cy * 0.02); ctx.lineTo(tx + 70, cy * 0.15); ctx.fill();
      // các sạp
      const cols = ['#e53935', '#1e88e5', '#43a047', '#fb8c00', '#8e24aa'];
      for (let i = 0; i < 6; i++) {
        const sx = i * W / 5 - W * 0.06, sw = W * 0.2;
        if (Math.abs(sx + sw / 2 - tx) < 90) continue;
        ctx.fillStyle = '#efe6d6'; ctx.fillRect(sx, cy * 0.45, sw, cy * 0.55);
        for (let k = 0; k < 6; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : cols[i % 5]; ctx.beginPath(); ctx.moveTo(sx + (k * sw) / 6, cy * 0.4); ctx.lineTo(sx + ((k + 1) * sw) / 6, cy * 0.4); ctx.lineTo(sx + ((k + 1) * sw) / 6, cy * 0.52); ctx.quadraticCurveTo(sx + ((k + 0.5) * sw) / 6, cy * 0.56, sx + (k * sw) / 6, cy * 0.52); ctx.fill(); }
        for (let k = 0; k < 4; k++) { ell(ctx, sx + 20 + k * 22, cy * 0.75, 10, 10); ctx.fillStyle = ['#ffca28', '#ef5350', '#66bb6a', '#ffa726'][(k + i) % 4]; ctx.fill(); }
      }
      signboard(ctx, W * 0.5 - 150, cy * 0.62, 300, 54, 'CHỢ BẾN THÀNH', '#1565c0', '#ffffff');
    } else if (theme === 'hoian') {
      sky(ctx, 0, 0, W, cy * 0.4, theme, p);
      ctx.fillStyle = lg(ctx, 0, cy * 0.2, 0, cy, ['#f8cf4a', '#e9ad28']);
      ctx.fillRect(0, cy * 0.22, W, cy * 0.78);
      ctx.fillStyle = 'rgba(160,100,20,0.15)';
      for (let i = 0; i < 10; i++) { ell(ctx, (i * 151) % W, cy * 0.3 + ((i * 71) % (cy * 0.6)), 50, 20); ctx.fill(); }
      // mái ngói
      ctx.fillStyle = '#8d3b2a';
      ctx.beginPath(); ctx.moveTo(-20, cy * 0.26); ctx.lineTo(W + 20, cy * 0.26); ctx.lineTo(W, cy * 0.16); ctx.lineTo(0, cy * 0.16); ctx.fill();
      ctx.strokeStyle = '#6d2a1d'; ctx.lineWidth = 2;
      for (let i = 0; i < W; i += 18) { ctx.beginPath(); ctx.moveTo(i, cy * 0.16); ctx.lineTo(i - 4, cy * 0.26); ctx.stroke(); }
      // cửa gỗ
      for (const dx of [W * 0.06, W * 0.8]) { rr(ctx, dx, cy * 0.36, W * 0.14, cy * 0.64, 6); ctx.fillStyle = '#7b4a26'; ctx.fill(); ctx.strokeStyle = '#5d3418'; ctx.lineWidth = 4; for (let k = 0; k < 3; k++) ctx.strokeRect(dx + 10, cy * 0.4 + k * cy * 0.18, W * 0.14 - 20, cy * 0.14); }
      // hoa giấy
      for (let i = 0; i < 26; i++) { ell(ctx, W * 0.22 + ((i * 47) % (W * 0.2)), cy * 0.28 + ((i * 29) % 50), 9, 7); ctx.fillStyle = i % 3 ? '#ec407a' : '#f48fb1'; ctx.fill(); }
      const lc = ['#e53935', '#fdd835', '#43a047', '#1e88e5', '#8e24aa', '#fb8c00'];
      for (let i = 0; i < 9; i++) lantern(ctx, W * 0.08 + i * W * 0.105, cy * 0.36 + (i % 2) * 22, 26, lc[i % 6], t);
      signboard(ctx, W * 0.5 - 180, cy * 0.5, 360, 56, 'MÌ QUẢNG · CAO LẦU', '#4e342e', '#ffd54f');
    } else if (theme === 'saigon') {
      sky(ctx, 0, 0, W, cy, theme, p);
      // sao
      for (let i = 0; i < 40; i++) { ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i)); ctx.fillStyle = '#fff'; ctx.fillRect((i * 131) % W, (i * 53) % (cy * 0.5), 2, 2); }
      ctx.globalAlpha = 1;
      ell(ctx, W * 0.85, cy * 0.15, 26, 26); ctx.fillStyle = '#fff6c9'; ctx.fill();
      // toà nhà
      for (let i = 0; i < 12; i++) {
        const bx = i * W / 11 - 20, bw = W / 13, bh = cy * (0.35 + ((i * 53) % 40) / 100);
        ctx.fillStyle = i % 2 ? '#22285a' : '#2c3470';
        ctx.fillRect(bx, cy - bh, bw, bh);
        for (let r = 0; r < bh / 22; r++) for (let c = 0; c < 3; c++) { if (((i + r * 3 + c) * 7) % 5 < 2) continue; ctx.fillStyle = (r + c + i) % 4 ? '#ffd54f' : '#80deea'; ctx.fillRect(bx + 8 + c * (bw - 16) / 3, cy - bh + 10 + r * 22, 8, 10); }
      }
      // tháp Bitexco cách điệu
      const tx = W * 0.62;
      ctx.fillStyle = '#3b4aa0';
      ctx.beginPath(); ctx.moveTo(tx - 30, cy); ctx.lineTo(tx - 20, cy * 0.1); ctx.quadraticCurveTo(tx, cy * 0.02, tx + 22, cy * 0.12); ctx.lineTo(tx + 30, cy); ctx.fill();
      ell(ctx, tx + 26, cy * 0.4, 22, 6); ctx.fillStyle = '#5c6bc0'; ctx.fill();
      ctx.fillStyle = 'rgba(128,222,234,0.6)'; for (let r = 0; r < 18; r++) ctx.fillRect(tx - 18, cy * 0.15 + r * cy * 0.045, 36, 3);
      // lan can
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(0, cy * 0.8, W, 4);
      for (let i = 0; i < W; i += 30) ctx.fillRect(i, cy * 0.8, 3, cy * 0.2);
      signboard(ctx, W * 0.5 - 150, Math.max(84, cy * 0.08), 300, 58, 'SKY BISTRO', '#311b92', '#ffd740');
    }
    // đồ trang trí đã mua
    decos.forEach((d, i) => A.drawDeco(ctx, d.kind, theme, W, cy, i, t));
  };

  /* Đồ trang trí: i = vị trí 0..2 */
  A.drawDeco = function (ctx, kind, theme, W, cy, i, t, at) {
    const pos = at || [[W * 0.035, cy * 0.98], [W * 0.965, cy * 0.98], [W * 0.5, cy * 0.06]][i];
    const [x, y] = pos;
    switch (kind) {
      case 'stool':
        for (const dx of [-0, 0]) { rr(ctx, x - 22 + dx, y - 50, 44, 12, 5); ctx.fillStyle = '#e53935'; ctx.fill(); ctx.fillStyle = '#c62828'; ctx.fillRect(x - 18, y - 38, 6, 38); ctx.fillRect(x + 12, y - 38, 6, 38); }
        break;
      case 'radio':
        rr(ctx, x - 28, y - 56, 56, 40, 8); ctx.fillStyle = '#8d6e63'; ctx.fill();
        ell(ctx, x - 10, y - 36, 10, 10); ctx.fillStyle = '#3e2723'; ctx.fill();
        ctx.fillStyle = '#ffe082'; ctx.fillRect(x + 4, y - 48, 18, 8);
        for (let k = 0; k < 2; k++) { const p = (t + k * 0.5) % 1; ctx.globalAlpha = 1 - p; ctx.fillStyle = '#5d4037'; ctx.font = '16px sans-serif'; ctx.fillText('♪', x + 20 + p * 16, y - 60 - p * 30); }
        ctx.globalAlpha = 1;
        break;
      case 'plant': case 'flowers': {
        const pc = theme === 'hoian' ? '#ec407a' : kind === 'flowers' ? '#ff7043' : null;
        rr(ctx, x - 20, y - 36, 40, 36, 8); ctx.fillStyle = lg(ctx, x - 20, 0, x + 20, 0, ['#a1887f', '#d7a77f', '#8d6e63']); ctx.fill();
        for (let k = 0; k < 6; k++) { const a = -PI / 2 + (k - 2.5) * 0.4 + Math.sin(t * 1.5 + k) * 0.05; leaf(ctx, x + Math.cos(a) * 26, y - 40 + Math.sin(a) * 26, 18, a, k % 2 ? '#43a047' : '#66bb6a'); }
        if (pc || kind === 'flowers') for (let k = 0; k < 5; k++) { ell(ctx, x - 20 + k * 10, y - 66 + (k % 2) * 10, 7, 7); ctx.fillStyle = k % 2 ? (pc || '#ffca28') : '#fff176'; ctx.fill(); }
        break;
      }
      case 'lantern': for (let k = -1; k <= 1; k++) lantern(ctx, x + k * 40 * (i === 2 ? 3 : 0.6), y - (i === 2 ? -40 : 120), 22, ['#e53935', '#fdd835', '#e53935'][k + 1], t); break;
      case 'painting':
        rr(ctx, x - 34, y - 160, 68, 54, 4); ctx.fillStyle = '#6d4c41'; ctx.fill();
        ctx.fillStyle = '#fff8e1'; ctx.fillRect(x - 28, y - 154, 56, 42);
        ell(ctx, x - 6, y - 130, 12, 8); ctx.fillStyle = '#ef6c00'; ctx.fill();
        ell(ctx, x + 8, y - 136, 7, 7); ctx.fillStyle = '#ef6c00'; ctx.fill();
        ctx.fillStyle = '#43a047'; ctx.fillRect(x - 24, y - 118, 48, 4);
        break;
      case 'fan':
        ctx.save(); ctx.translate(x, y + 30);
        ctx.fillStyle = '#795548'; ctx.fillRect(-3, -40, 6, 30);
        ctx.rotate(t * 8);
        for (let k = 0; k < 4; k++) { ctx.rotate(PI / 2); ell(ctx, 40, 0, 40, 9); ctx.fillStyle = '#a1887f'; ctx.fill(); }
        ctx.restore();
        ell(ctx, x, y + 30, 10, 10); ctx.fillStyle = '#5d4037'; ctx.fill();
        break;
      case 'awning':
        for (let k = 0; k < 8; k++) { ctx.fillStyle = k % 2 ? '#ffffff' : '#43a047'; ctx.fillRect(x - 120 + k * 30, y - 10, 30, 26); }
        break;
      case 'cat': {
        const wv = Math.sin(t * 6) * 0.6;
        ell(ctx, x, y - 30, 22, 26); ctx.fillStyle = '#fffaf0'; ctx.fill();
        ell(ctx, x, y - 66, 20, 18); ctx.fill();
        ctx.beginPath(); ctx.moveTo(x - 18, y - 74); ctx.lineTo(x - 14, y - 92); ctx.lineTo(x - 4, y - 80); ctx.moveTo(x + 18, y - 74); ctx.lineTo(x + 14, y - 92); ctx.lineTo(x + 4, y - 80); ctx.fill();
        ctx.fillStyle = '#2b1d16'; ctx.beginPath(); ctx.arc(x - 7, y - 66, 4, PI, 0); ctx.arc(x + 7, y - 66, 4, PI, 0); ctx.fill();
        ctx.save(); ctx.translate(x + 18, y - 48); ctx.rotate(-1.2 + wv); ell(ctx, 0, -12, 7, 14); ctx.fillStyle = '#fffaf0'; ctx.fill(); ctx.restore();
        rr(ctx, x - 12, y - 46, 24, 6, 3); ctx.fillStyle = '#e53935'; ctx.fill();
        ell(ctx, x, y - 38, 5, 5); ctx.fillStyle = '#fdd835'; ctx.fill();
        break;
      }
      case 'lights':
        ctx.strokeStyle = '#333'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(0, 40); ctx.quadraticCurveTo(W / 2, 110, W, 40); ctx.stroke();
        for (let k = 0; k < 20; k++) { const u = k / 19, lx = u * W, ly = 40 + 4 * u * (1 - u) * 70 + 6; ell(ctx, lx, ly, 5, 6); ctx.fillStyle = `hsla(${(k * 50 + t * 60) % 360},90%,65%,${0.6 + 0.4 * Math.sin(t * 4 + k)})`; ctx.fill(); }
        break;
      case 'piano':
        rr(ctx, x - 50, y - 70, 100, 70, 8); ctx.fillStyle = '#1a1a1a'; ctx.fill();
        ctx.fillStyle = '#fff'; ctx.fillRect(x - 44, y - 40, 88, 14);
        ctx.fillStyle = '#000'; for (let k = 0; k < 8; k++) if (k % 3 !== 2) ctx.fillRect(x - 40 + k * 11, y - 40, 6, 8);
        break;
    }
  };

  /* Quầy gỗ phía trước khách */
  A.drawCounterBar = function (ctx, theme, W, y, h) {
    const wood = { ganh: '#b07a45', phoco: '#8d5a33', benthanh: '#a0522d', hoian: '#7b4a26', saigon: '#3e2f5b' }[theme];
    const top = { ganh: '#d9a66b', phoco: '#b5794a', benthanh: '#c97a47', hoian: '#a06a3c', saigon: '#6a5a9b' }[theme];
    ctx.fillStyle = lg(ctx, 0, y, 0, y + h * 0.35, [shade(top, 0.25), top]);
    ctx.beginPath(); ctx.moveTo(-10, y + h * 0.35); ctx.lineTo(10, y); ctx.lineTo(W - 10, y); ctx.lineTo(W + 10, y + h * 0.35); ctx.closePath(); ctx.fill();
    ctx.fillStyle = lg(ctx, 0, y + h * 0.35, 0, y + h, [wood, shade(wood, -0.3)]);
    ctx.fillRect(-10, y + h * 0.35, W + 20, h * 0.65);
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, y + h * 0.35, W, 2);
    ctx.strokeStyle = 'rgba(0,0,0,0.12)'; ctx.lineWidth = 2;
    for (let i = 0; i < W; i += 90) { ctx.beginPath(); ctx.moveTo(i, y + h * 0.4); ctx.lineTo(i, y + h); ctx.stroke(); }
  };

  /* Mặt bếp phía người chơi */
  A.drawKitchen = function (ctx, theme, W, y, H) {
    const c = { ganh: ['#e8c99a', '#c9a06a'], phoco: ['#e9edf1', '#b9c2cb'], benthanh: ['#f1e3cf', '#d3b78f'], hoian: ['#d8b98c', '#b38b5a'], saigon: ['#cfd6e6', '#8d97b5'] }[theme];
    ctx.fillStyle = lg(ctx, 0, y, 0, H, c);
    ctx.fillRect(0, y, W, H - y);
    // gạch / vân
    ctx.strokeStyle = 'rgba(0,0,0,0.06)';
    ctx.lineWidth = 2;
    for (let yy = y + 30; yy < H; yy += 46) { ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
    ctx.fillStyle = lg(ctx, 0, y, 0, y + 16, ['rgba(0,0,0,0.25)', 'rgba(0,0,0,0)']);
    ctx.fillRect(0, y, W, 16);
  };

  /* =================== 6. ICON GIAO DIỆN =================== */
  const ICON = {};
  function star(ctx, x, y, r, c1, c2, stroke) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -PI / 2 + (i * PI) / 5, rad = i % 2 ? r * 0.48 : r;
      ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad);
    }
    ctx.closePath();
    ctx.lineJoin = 'round';
    if (stroke) { ctx.lineWidth = r * 0.22; ctx.strokeStyle = stroke; ctx.stroke(); }
    ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.4, 0, x, y, r, [c1, c2]);
    ctx.fill();
  }
  A.star = star;
  function heart(ctx, x, y, r, c1, c2) {
    ctx.beginPath();
    ctx.moveTo(x, y + r * 0.8);
    ctx.bezierCurveTo(x - r * 1.3, y - r * 0.1, x - r * 0.6, y - r * 1.05, x, y - r * 0.35);
    ctx.bezierCurveTo(x + r * 0.6, y - r * 1.05, x + r * 1.3, y - r * 0.1, x, y + r * 0.8);
    ctx.fillStyle = rg(ctx, x - r * 0.3, y - r * 0.4, 0, x, y, r * 1.1, [c1, c2]);
    ctx.fill();
  }
  A.heart = heart;
  function coin(ctx, x, y, r) {
    ell(ctx, x, y + r * 0.12, r, r);
    ctx.fillStyle = '#c77c0a';
    ctx.fill();
    ell(ctx, x, y, r, r);
    ctx.fillStyle = rg(ctx, x - r * 0.35, y - r * 0.35, 0, x, y, r, ['#fff3a0', '#ffc928', '#f0a10a']);
    ctx.fill();
    ell(ctx, x, y, r * 0.68, r * 0.68);
    ctx.strokeStyle = 'rgba(190,110,0,0.6)';
    ctx.lineWidth = r * 0.1;
    ctx.stroke();
    ctx.fillStyle = '#d98a00';
    ctx.font = `900 ${r * 0.95}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('đ', x, y + r * 0.04);
  }
  A.coin = coin;

  function btnCircle(ctx, s, c) {
    ell(ctx, s / 2, s / 2 + s * 0.04, s * 0.46, s * 0.46);
    ctx.fillStyle = shade(c, -0.35);
    ctx.fill();
    ell(ctx, s / 2, s / 2, s * 0.46, s * 0.46);
    ctx.fillStyle = rg(ctx, s * 0.35, s * 0.3, 0, s / 2, s / 2, s * 0.5, [shade(c, 0.35), c]);
    ctx.fill();
  }
  function whiteStroke(ctx, s, fn, w) {
    ctx.strokeStyle = '#ffffff';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = s * (w || 0.09);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    fn();
  }

  ICON.coin = (c, s) => coin(c, s / 2, s / 2 - s * 0.04, s * 0.42);
  ICON.star = (c, s) => star(c, s / 2, s / 2 + s * 0.03, s * 0.46, '#fff59d', '#ffb300', '#e08e00');
  ICON.starEmpty = (c, s) => star(c, s / 2, s / 2 + s * 0.03, s * 0.46, '#d7dbe0', '#9aa3ad', '#7d8791');
  ICON.heart = (c, s) => heart(c, s / 2, s / 2 + s * 0.04, s * 0.42, '#ff8a9a', '#e5304a');
  ICON.heartEmpty = (c, s) => heart(c, s / 2, s / 2 + s * 0.04, s * 0.42, '#d5d8dc', '#9aa3ad');
  ICON.clock = function (c, s) {
    ell(c, s / 2, s / 2, s * 0.44, s * 0.44); c.fillStyle = rg(c, s * 0.35, s * 0.3, 0, s / 2, s / 2, s * 0.46, ['#ffffff', '#cfe3ff']); c.fill();
    c.lineWidth = s * 0.07; c.strokeStyle = '#3f7fd6'; c.stroke();
    c.lineCap = 'round'; c.strokeStyle = '#1f3d6b'; c.beginPath(); c.moveTo(s / 2, s / 2); c.lineTo(s / 2, s * 0.24); c.moveTo(s / 2, s / 2); c.lineTo(s * 0.68, s * 0.58); c.stroke();
  };
  ICON.pause = (c, s) => { btnCircle(c, s, '#ff9f43'); c.fillStyle = '#fff'; rr(c, s * 0.33, s * 0.28, s * 0.12, s * 0.44, s * 0.04); c.fill(); rr(c, s * 0.55, s * 0.28, s * 0.12, s * 0.44, s * 0.04); c.fill(); };
  ICON.play = (c, s) => { btnCircle(c, s, '#2ecc71'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s * 0.4, s * 0.28); c.lineTo(s * 0.72, s * 0.5); c.lineTo(s * 0.4, s * 0.72); c.closePath(); c.lineJoin = 'round'; c.lineWidth = s * 0.06; c.strokeStyle = '#fff'; c.stroke(); c.fill(); };
  ICON.home = (c, s) => { btnCircle(c, s, '#4aa3ff'); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.26, s * 0.5); c.lineTo(s * 0.5, s * 0.28); c.lineTo(s * 0.74, s * 0.5); c.stroke(); rr(c, s * 0.33, s * 0.47, s * 0.34, s * 0.26, s * 0.03); c.fill(); }); };
  ICON.retry = (c, s) => { btnCircle(c, s, '#a66bff'); whiteStroke(c, s, () => { c.beginPath(); c.arc(s / 2, s / 2, s * 0.2, -PI * 0.2, PI * 1.45); c.stroke(); c.beginPath(); c.moveTo(s * 0.62, s * 0.24); c.lineTo(s * 0.7, s * 0.4); c.lineTo(s * 0.53, s * 0.42); c.closePath(); c.fill(); c.stroke(); }); };
  ICON.next = (c, s) => { btnCircle(c, s, '#2ecc71'); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.3, s * 0.5); c.lineTo(s * 0.7, s * 0.5); c.moveTo(s * 0.55, s * 0.34); c.lineTo(s * 0.71, s * 0.5); c.lineTo(s * 0.55, s * 0.66); c.stroke(); }, 0.1); };
  ICON.close = (c, s) => { btnCircle(c, s, '#ff6b6b'); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.34, s * 0.34); c.lineTo(s * 0.66, s * 0.66); c.moveTo(s * 0.66, s * 0.34); c.lineTo(s * 0.34, s * 0.66); c.stroke(); }, 0.1); };
  ICON.gear = (c, s) => {
    btnCircle(c, s, '#8395a7');
    c.fillStyle = '#fff';
    c.beginPath();
    for (let i = 0; i < 16; i++) { const a = (i * PI) / 8, r = i % 2 ? s * 0.22 : s * 0.29; c.lineTo(s / 2 + Math.cos(a) * r, s / 2 + Math.sin(a) * r); }
    c.closePath(); c.fill();
    ell(c, s / 2, s / 2, s * 0.09, s * 0.09); c.fillStyle = '#8395a7'; c.fill();
  };
  function speaker(c, s) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s * 0.26, s * 0.42); c.lineTo(s * 0.36, s * 0.42); c.lineTo(s * 0.5, s * 0.3); c.lineTo(s * 0.5, s * 0.7); c.lineTo(s * 0.36, s * 0.58); c.lineTo(s * 0.26, s * 0.58); c.closePath(); c.fill(); }
  ICON.sound = (c, s) => { btnCircle(c, s, '#10ac84'); speaker(c, s); whiteStroke(c, s, () => { c.beginPath(); c.arc(s * 0.5, s * 0.5, s * 0.13, -0.8, 0.8); c.stroke(); c.beginPath(); c.arc(s * 0.5, s * 0.5, s * 0.23, -0.8, 0.8); c.stroke(); }, 0.06); };
  ICON.soundOff = (c, s) => { btnCircle(c, s, '#8395a7'); speaker(c, s); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.58, s * 0.4); c.lineTo(s * 0.74, s * 0.6); c.moveTo(s * 0.74, s * 0.4); c.lineTo(s * 0.58, s * 0.6); c.stroke(); }, 0.07); };
  function note(c, s) { c.fillStyle = '#fff'; ell(c, s * 0.38, s * 0.66, s * 0.09, s * 0.07, -0.3); c.fill(); ell(c, s * 0.64, s * 0.6, s * 0.09, s * 0.07, -0.3); c.fill(); c.fillRect(s * 0.44, s * 0.3, s * 0.05, s * 0.37); c.fillRect(s * 0.7, s * 0.25, s * 0.05, s * 0.36); c.beginPath(); c.moveTo(s * 0.44, s * 0.3); c.lineTo(s * 0.75, s * 0.24); c.lineTo(s * 0.75, s * 0.33); c.lineTo(s * 0.44, s * 0.39); c.fill(); }
  ICON.music = (c, s) => { btnCircle(c, s, '#ee5a9f'); note(c, s); };
  ICON.musicOff = (c, s) => { btnCircle(c, s, '#8395a7'); note(c, s); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.25, s * 0.25); c.lineTo(s * 0.75, s * 0.75); c.stroke(); }, 0.07); };
  ICON.lock = (c, s) => {
    c.lineWidth = s * 0.1; c.strokeStyle = '#8a96a3'; c.beginPath(); c.arc(s / 2, s * 0.42, s * 0.16, PI, 0); c.lineTo(s * 0.66, s * 0.5); c.moveTo(s * 0.34, s * 0.5); c.lineTo(s * 0.34, s * 0.42); c.stroke();
    rr(c, s * 0.24, s * 0.46, s * 0.52, s * 0.4, s * 0.08); c.fillStyle = lg(c, 0, s * 0.46, 0, s * 0.86, ['#ffd54f', '#f9a825']); c.fill();
    ell(c, s / 2, s * 0.62, s * 0.05, s * 0.05); c.fillStyle = '#8d5a00'; c.fill(); c.fillRect(s * 0.48, s * 0.62, s * 0.04, s * 0.12);
  };
  ICON.check = (c, s) => { ell(c, s / 2, s / 2, s * 0.44, s * 0.44); c.fillStyle = rg(c, s * 0.35, s * 0.3, 0, s / 2, s / 2, s * 0.46, ['#7bed9f', '#20bf6b']); c.fill(); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.3, s * 0.52); c.lineTo(s * 0.44, s * 0.66); c.lineTo(s * 0.72, s * 0.36); c.stroke(); }, 0.11); };
  ICON.map = (c, s) => {
    c.beginPath(); c.moveTo(s * 0.12, s * 0.24); c.lineTo(s * 0.37, s * 0.14); c.lineTo(s * 0.63, s * 0.24); c.lineTo(s * 0.88, s * 0.14); c.lineTo(s * 0.88, s * 0.76); c.lineTo(s * 0.63, s * 0.86); c.lineTo(s * 0.37, s * 0.76); c.lineTo(s * 0.12, s * 0.86); c.closePath();
    c.fillStyle = lg(c, 0, 0, s, 0, ['#ffe9a8', '#ffd36b', '#ffe9a8', '#ffd36b']); c.fill(); c.strokeStyle = '#c98a1e'; c.lineWidth = s * 0.04; c.stroke();
    c.setLineDash([s * 0.05, s * 0.04]); c.strokeStyle = '#e74c3c'; c.beginPath(); c.moveTo(s * 0.22, s * 0.7); c.quadraticCurveTo(s * 0.45, s * 0.4, s * 0.7, s * 0.42); c.stroke(); c.setLineDash([]);
    heart(c, s * 0.72, s * 0.38, s * 0.1, '#ff8a9a', '#e5304a');
  };
  ICON.shop = (c, s) => {
    rr(c, s * 0.16, s * 0.42, s * 0.68, s * 0.44, s * 0.06); c.fillStyle = lg(c, 0, s * 0.42, 0, s * 0.86, ['#ffe0b2', '#ffb74d']); c.fill();
    for (let i = 0; i < 5; i++) { c.fillStyle = i % 2 ? '#ffffff' : '#ff5252'; c.beginPath(); c.moveTo(s * (0.1 + i * 0.16), s * 0.2); c.lineTo(s * (0.26 + i * 0.16), s * 0.2); c.lineTo(s * (0.26 + i * 0.16), s * 0.4); c.arc(s * (0.18 + i * 0.16), s * 0.4, s * 0.08, 0, PI); c.closePath(); c.fill(); }
    rr(c, s * 0.42, s * 0.58, s * 0.16, s * 0.28, s * 0.03); c.fillStyle = '#8d5a33'; c.fill();
  };
  ICON.quest = (c, s) => {
    rr(c, s * 0.2, s * 0.14, s * 0.6, s * 0.74, s * 0.08); c.fillStyle = lg(c, 0, s * 0.14, 0, s * 0.88, ['#ffffff', '#e3ecf7']); c.fill(); c.strokeStyle = '#4a6fa5'; c.lineWidth = s * 0.04; c.stroke();
    rr(c, s * 0.36, s * 0.08, s * 0.28, s * 0.12, s * 0.04); c.fillStyle = '#4a6fa5'; c.fill();
    for (let i = 0; i < 3; i++) { ICON_check_small(c, s * 0.33, s * (0.35 + i * 0.17), s * 0.07); c.fillStyle = '#9fb3cc'; c.fillRect(s * 0.44, s * (0.33 + i * 0.17), s * 0.26, s * 0.045); }
  };
  function ICON_check_small(c, x, y, r) { c.strokeStyle = '#20bf6b'; c.lineWidth = r * 0.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - r, y); c.lineTo(x - r * 0.2, y + r * 0.7); c.lineTo(x + r, y - r * 0.7); c.stroke(); }
  ICON.upgrade = (c, s) => { btnCircle(c, s, '#ff9f43'); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.5, s * 0.72); c.lineTo(s * 0.5, s * 0.3); c.moveTo(s * 0.32, s * 0.46); c.lineTo(s * 0.5, s * 0.28); c.lineTo(s * 0.68, s * 0.46); c.stroke(); }, 0.11); };
  ICON.speed = (c, s) => { btnCircle(c, s, '#feca57'); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(s * 0.56, s * 0.16); c.lineTo(s * 0.3, s * 0.54); c.lineTo(s * 0.48, s * 0.54); c.lineTo(s * 0.42, s * 0.84); c.lineTo(s * 0.7, s * 0.44); c.lineTo(s * 0.52, s * 0.44); c.closePath(); c.fill(); };
  ICON.plus = (c, s) => { btnCircle(c, s, '#54a0ff'); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.5, s * 0.3); c.lineTo(s * 0.5, s * 0.7); c.moveTo(s * 0.3, s * 0.5); c.lineTo(s * 0.7, s * 0.5); c.stroke(); }, 0.12); };
  ICON.fire = (c, s) => { btnCircle(c, s, '#ff6b6b'); c.fillStyle = '#ffe082'; c.beginPath(); c.moveTo(s * 0.5, s * 0.18); c.bezierCurveTo(s * 0.82, s * 0.45, s * 0.75, s * 0.8, s * 0.5, s * 0.8); c.bezierCurveTo(s * 0.25, s * 0.8, s * 0.2, s * 0.5, s * 0.4, s * 0.38); c.quadraticCurveTo(s * 0.42, s * 0.55, s * 0.5, s * 0.55); c.quadraticCurveTo(s * 0.45, s * 0.35, s * 0.5, s * 0.18); c.fill(); };
  ICON.infinity = (c, s) => { btnCircle(c, s, '#5f27cd'); whiteStroke(c, s, () => { c.beginPath(); c.moveTo(s * 0.5, s * 0.5); c.bezierCurveTo(s * 0.62, s * 0.3, s * 0.82, s * 0.38, s * 0.8, s * 0.5); c.bezierCurveTo(s * 0.82, s * 0.62, s * 0.62, s * 0.7, s * 0.5, s * 0.5); c.bezierCurveTo(s * 0.38, s * 0.3, s * 0.18, s * 0.38, s * 0.2, s * 0.5); c.bezierCurveTo(s * 0.18, s * 0.62, s * 0.38, s * 0.7, s * 0.5, s * 0.5); c.stroke(); }, 0.08); };
  ICON.trash = (c, s) => A.drawTrash(c, s / 2, s * 0.48, s * 0.9, 0, false);
  ICON.bowl = (c, s) => { ITEM.pho(c, s / 2, s * 0.5, s * 0.92, ['bo', 'hanh']); steam(c, s / 2, s * 0.32, s * 0.7, 0.3, 3, 0.7); };
  ICON.chef = (c, s) => A.drawPerson(c, 'chef', s / 2, s * 0.98, s / 190, { t: 0, mood: 'happy' });
  ICON.deco = (c, s) => lantern(c, s / 2, s * 0.55, s * 0.6, '#e53935', 0);
  ICON.helper = (c, s) => A.drawPerson(c, 'ti', s / 2, s * 0.98, s / 190, { t: 0, mood: 'happy' });
  ICON.dog = (c, s) => A.drawDog(c, s / 2, s * 0.92, s / 80, 0, false);
  ICON.hand = function (c, s) {
    c.save(); c.translate(s * 0.5, s * 0.5); c.rotate(-0.35);
    c.fillStyle = '#ffe0c2'; c.strokeStyle = '#5d4037'; c.lineWidth = s * 0.04; c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-s * 0.08, -s * 0.4); c.quadraticCurveTo(0, -s * 0.48, s * 0.08, -s * 0.4); c.lineTo(s * 0.08, -s * 0.08);
    c.quadraticCurveTo(s * 0.3, -s * 0.12, s * 0.3, s * 0.08); c.lineTo(s * 0.28, s * 0.26); c.quadraticCurveTo(s * 0.2, s * 0.42, 0, s * 0.42); c.quadraticCurveTo(-s * 0.2, s * 0.42, -s * 0.24, s * 0.2);
    c.lineTo(-s * 0.3, -s * 0.02); c.quadraticCurveTo(-s * 0.28, -s * 0.1, -s * 0.2, -s * 0.06); c.lineTo(-s * 0.08, s * 0.04); c.closePath();
    c.fill(); c.stroke(); c.restore();
  };
  // Icon từng quán = món đặc trưng
  ICON.loc0 = (c, s) => ITEM.pho(c, s / 2, s * 0.52, s * 0.9, ['bo', 'hanh']);
  ICON.loc1 = (c, s) => ITEM.banhmi(c, s / 2, s * 0.5, s * 0.95, ['pate', 'trung']);
  ICON.loc2 = (c, s) => ITEM.che(c, s / 2, s * 0.55, s * 0.95, ['dauxanh', 'thach', 'cotdua']);
  ICON.loc3 = (c, s) => ITEM.mi(c, s / 2, s * 0.52, s * 0.9, ['tom', 'rau']);
  ICON.loc4 = (c, s) => ITEM.suon(c, s / 2, s * 0.45, s * 0.95, ['trungop', 'bi']);

  A.drawIcon = function (ctx, name, x, y, s) {
    const f = ICON[name];
    if (!f) return;
    ctx.save();
    ctx.translate(x - s / 2, y - s / 2);
    f(ctx, s);
    ctx.restore();
  };
  const urlCache = {};
  A.iconURL = function (name, px) {
    px = px || 64;
    const k = name + '|' + px;
    if (urlCache[k]) return urlCache[k];
    if (typeof document === 'undefined') return '';
    const c = document.createElement('canvas');
    c.width = c.height = px;
    const cx = c.getContext('2d');
    if (name.startsWith('dish:')) A.drawDish(cx, name.slice(5), px / 2, px * 0.52, px * 0.82);
    else if (name.startsWith('cooker:')) A.drawCooker(cx, name.slice(7), px / 2, px / 2, px * 0.95, px * 0.85, 0.5, false);
    else if (name.startsWith('top:')) A.drawTopping(cx, name.slice(4), px / 2, px * 0.48, px * 0.9);
    else if (name.startsWith('person:')) A.drawPerson(cx, name.slice(7), px / 2, px * 0.98, px / 190, { t: 0, mood: 'happy' });
    else if (name.startsWith('decoicon:')) {
      // Vẽ đồ trang trí ra canvas lớn, tự cắt vừa khung rồi thu nhỏ vào icon
      const kind = name.slice(9);
      const big = document.createElement('canvas');
      big.width = big.height = 420;
      const bx = big.getContext('2d');
      if (kind === 'lights') { for (let k = 0; k < 5; k++) { ell(bx, 130 + k * 40, 210 + Math.sin(k) * 20, 14, 16); bx.fillStyle = `hsl(${k * 70},90%,62%)`; bx.fill(); } }
      else if (kind === 'awning') { for (let k = 0; k < 6; k++) { bx.fillStyle = k % 2 ? '#ffffff' : '#43a047'; bx.fillRect(120 + k * 30, 180, 30, 60); } }
      else A.drawDeco(bx, kind, 'hoian', 0, 0, 0, 0.3, [210, 300]);
      const d = bx.getImageData(0, 0, 420, 420).data;
      let x0 = 420, y0 = 420, x1 = 0, y1 = 0;
      for (let yy = 0; yy < 420; yy += 2) for (let xx = 0; xx < 420; xx += 2) if (d[(yy * 420 + xx) * 4 + 3] > 20) { if (xx < x0) x0 = xx; if (xx > x1) x1 = xx; if (yy < y0) y0 = yy; if (yy > y1) y1 = yy; }
      if (x1 > x0) {
        const w = x1 - x0 + 4, h = y1 - y0 + 4, k = (px * 0.9) / Math.max(w, h);
        cx.drawImage(big, x0 - 2, y0 - 2, w, h, (px - w * k) / 2, (px - h * k) / 2, w * k, h * k);
      }
    } else if (ICON[name]) ICON[name](cx, px);
    return (urlCache[k] = c.toDataURL());
  };
  A.ICON_NAMES = Object.keys(ICON);
  /* Icon cho canvas (có bộ đệm) */
  A.iconImg = function (name, s, dpr) {
    return A.cached('ic|' + name + '|' + Math.round(s) + '|' + dpr, s, s, dpr, (c) => ICON[name] && ICON[name](c, s));
  };
})(typeof window !== 'undefined' ? window : globalThis);
