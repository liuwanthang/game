/* =====================================================================
   render.js — Mọi hình vẽ Canvas 2D: mặt trống đồng, nốt, phông nền
   từng vùng, đường đàn 4 làn, hiệu ứng, chữ chấm điểm, HUD trong canvas.
   ===================================================================== */
'use strict';

const Render = (() => {
  const LANE_COLORS = ['#ff5a4e', '#ffc93c', '#3ed18f', '#4aa8ff'];
  const JUDGE_TEXT = { perfect: 'HOÀN HẢO', great: 'TỐT', good: 'ĐƯỢC', miss: 'TRƯỢT' };
  const JUDGE_COLOR = { perfect: '#ffe066', great: '#7cf29a', good: '#7cc8ff', miss: '#ff7b7b' };
  const KEYS_1P = ['D', 'F', 'J', 'K'];
  const KEYS_2P = [['A', 'S', 'D', 'F'], ['J', 'K', 'L', ';']];

  let cv, ctx, W = 0, H = 0, DPR = 1;
  let bgCache = null, bgKey = '';
  const particles = [];
  const ambient = [];

  function init(canvas) {
    cv = canvas;
    ctx = cv.getContext('2d');
    resize();
  }

  function resize() {
    DPR = Math.min(2, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    bgKey = '';
  }

  /* ------------------------------ Bố cục ------------------------------------ */
  function layout(n) {
    const top = W < 640 ? 104 : 70;   // màn hẹp: chừa chỗ cho tên bài phía trên
    const judgeY = H - Math.max(78, Math.min(150, H * 0.17));
    const hws = [];
    if (n === 1) {
      const w = W > H ? Math.min(480, Math.max(320, W * 0.46)) : Math.min(480, W - 16);
      hws.push({ x: (W - w) / 2, w, laneW: w / 4, top, judgeY, cx: W / 2 });
    } else {
      const w = Math.min(430, W / 2 - 14);
      for (let i = 0; i < 2; i++) {
        const cx = W * (i ? 0.75 : 0.25);
        hws.push({ x: cx - w / 2, w, laneW: w / 4, top, judgeY, cx });
      }
    }
    return hws;
  }

  // Toạ độ chạm → (người chơi, làn)
  function hitTest(hws, x) {
    if (hws.length === 1) {
      const h = hws[0];
      const lane = Math.floor((x - h.x) / h.laneW);
      return { p: 0, lane: Math.max(0, Math.min(3, lane)) };
    }
    const p = x < W / 2 ? 0 : 1;
    const h = hws[p];
    const lane = Math.floor((x - h.x) / h.laneW);
    return { p, lane: Math.max(0, Math.min(3, lane)) };
  }

  /* --------------------------- Mặt trống đồng ------------------------------- */
  // Hoạ tiết mặt trời 14 cánh + các vành đồng tâm, giống mặt trống đồng Đông Sơn
  function drumFace(c, x, y, r, colors, rot = 0, lit = 0) {
    const [body, dark, light] = colors;
    c.save();
    c.translate(x, y);
    // viền ngoài
    const g = c.createRadialGradient(0, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, light); g.addColorStop(0.55, body); g.addColorStop(1, dark);
    c.fillStyle = g;
    c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    c.lineWidth = Math.max(1, r * 0.06); c.strokeStyle = dark;
    c.stroke();
    // các vành
    c.strokeStyle = 'rgba(60,30,5,0.55)';
    c.lineWidth = Math.max(0.8, r * 0.03);
    for (const k of [0.86, 0.68, 0.5]) { c.beginPath(); c.arc(0, 0, r * k, 0, Math.PI * 2); c.stroke(); }
    // chấm tròn trên vành
    if (r > 14) {
      c.fillStyle = 'rgba(60,30,5,0.45)';
      const n = 18;
      for (let i = 0; i < n; i++) {
        const a = rot * 0.5 + (i / n) * Math.PI * 2;
        c.beginPath(); c.arc(Math.cos(a) * r * 0.77, Math.sin(a) * r * 0.77, r * 0.035, 0, Math.PI * 2); c.fill();
      }
    }
    // ngôi sao 14 cánh
    c.rotate(rot);
    c.fillStyle = lit ? '#fff6c8' : light;
    c.beginPath();
    const rays = 14, ro = r * 0.46, ri = r * 0.16;
    for (let i = 0; i < rays * 2; i++) {
      const a = (i / (rays * 2)) * Math.PI * 2;
      const rr = i % 2 ? ri : ro;
      c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
    }
    c.closePath(); c.fill();
    c.fillStyle = dark;
    c.beginPath(); c.arc(0, 0, r * 0.1, 0, Math.PI * 2); c.fill();
    if (lit) {
      c.globalCompositeOperation = 'lighter';
      c.fillStyle = `rgba(255,240,180,${0.45 * lit})`;
      c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }

  /* -------------------------------- Nốt ------------------------------------- */
  function note(c, style, x, y, r, color, dim) {
    c.save();
    c.translate(x, y);
    if (dim) c.globalAlpha = 0.4;
    switch (style) {
      case 'n_sen': {
        c.fillStyle = color;
        for (let i = 0; i < 8; i++) {
          c.save(); c.rotate(i * Math.PI / 4);
          c.beginPath(); c.ellipse(0, -r * 0.5, r * 0.28, r * 0.52, 0, 0, Math.PI * 2); c.fill();
          c.restore();
        }
        c.fillStyle = '#fff1a8'; c.beginPath(); c.arc(0, 0, r * 0.34, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#d9a400';
        for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.arc(Math.cos(a) * r * 0.18, Math.sin(a) * r * 0.18, r * 0.05, 0, 7); c.fill(); }
        break;
      }
      case 'n_sao': {
        c.fillStyle = color; c.strokeStyle = '#fff'; c.lineWidth = Math.max(1.5, r * 0.1);
        c.beginPath();
        for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5; const rr = i % 2 ? r * 0.45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        c.closePath(); c.fill(); c.stroke();
        break;
      }
      case 'n_banh': {
        const s = r * 0.85;
        c.fillStyle = '#2e8b3a'; c.strokeStyle = color; c.lineWidth = Math.max(2, r * 0.18);
        roundRect(c, -s, -s, s * 2, s * 2, r * 0.18); c.fill(); c.stroke();
        c.strokeStyle = '#e8d8a8'; c.lineWidth = Math.max(1, r * 0.08);
        c.beginPath(); c.moveTo(-s * 0.35, -s); c.lineTo(-s * 0.35, s); c.moveTo(s * 0.35, -s); c.lineTo(s * 0.35, s);
        c.moveTo(-s, -s * 0.35); c.lineTo(s, -s * 0.35); c.moveTo(-s, s * 0.35); c.lineTo(s, s * 0.35); c.stroke();
        break;
      }
      case 'n_long': {
        c.fillStyle = color;
        c.beginPath(); c.ellipse(0, 0, r * 0.95, r * 0.75, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(120,20,0,0.5)'; c.lineWidth = Math.max(1, r * 0.07);
        for (const k of [-0.5, 0, 0.5]) { c.beginPath(); c.ellipse(0, 0, r * 0.95 * Math.abs(k) + 0.5, r * 0.75, 0, 0, Math.PI * 2); c.stroke(); }
        c.fillStyle = '#ffd34a';
        c.fillRect(-r * 0.4, -r * 0.9, r * 0.8, r * 0.22); c.fillRect(-r * 0.4, r * 0.68, r * 0.8, r * 0.22);
        c.fillStyle = 'rgba(255,255,200,0.5)'; c.beginPath(); c.ellipse(-r * 0.3, -r * 0.2, r * 0.18, r * 0.3, 0, 0, 7); c.fill();
        break;
      }
      case 'n_ca': {
        c.fillStyle = color;
        c.beginPath(); c.ellipse(r * 0.1, 0, r * 0.75, r * 0.5, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(-r * 0.5, 0); c.lineTo(-r * 1.0, -r * 0.5); c.lineTo(-r * 0.85, 0); c.lineTo(-r * 1.0, r * 0.5); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.35)';
        c.beginPath(); c.ellipse(r * 0.1, -r * 0.15, r * 0.45, r * 0.18, 0, 0, 7); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); c.arc(r * 0.5, -r * 0.1, r * 0.14, 0, 7); c.fill();
        c.fillStyle = '#222'; c.beginPath(); c.arc(r * 0.53, -r * 0.1, r * 0.07, 0, 7); c.fill();
        break;
      }
      default: { // n_dong: nốt đồng tròn
        const g = c.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
        g.addColorStop(0, '#fff3c4'); g.addColorStop(0.5, '#d49a45'); g.addColorStop(1, '#7a4a14');
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.fill();
        c.fillStyle = color; c.beginPath(); c.arc(0, 0, r * 0.62, 0, Math.PI * 2); c.fill();
        c.fillStyle = 'rgba(255,255,255,0.85)';
        c.beginPath();
        for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; const rr = i % 2 ? r * 0.12 : r * 0.34; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); }
        c.closePath(); c.fill();
      }
    }
    c.restore();
  }

  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* ----------------------------- Phông nền ---------------------------------- */
  function mountains(c, baseY, amp, color, seed, step = 40) {
    const r = Music.rng(seed);
    c.fillStyle = color;
    c.beginPath(); c.moveTo(0, H);
    let y = baseY;
    for (let x = 0; x <= W + step; x += step) {
      y = baseY - amp * (0.4 + 0.6 * Math.abs(Math.sin(x / (W * 0.23) + seed))) - r() * amp * 0.25;
      c.lineTo(x, y);
    }
    c.lineTo(W, H); c.closePath(); c.fill();
  }

  function buildBg(region) {
    const off = document.createElement('canvas');
    off.width = Math.max(1, Math.round(W)); off.height = Math.max(1, Math.round(H));
    const c = off.getContext('2d');
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, region.sky[0]); g.addColorStop(1, region.sky[1]);
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    const r = Music.rng(region.id.length * 101 + 7);
    const swap = (fn) => { const keep = ctx; ctx = c; fn(); ctx = keep; };

    switch (region.deco) {
      case 'village': {
        c.fillStyle = 'rgba(255,240,200,0.9)'; c.beginPath(); c.arc(W * 0.82, H * 0.18, Math.min(W, H) * 0.07, 0, 7); c.fill();
        swap(() => { mountains(c, H * 0.55, H * 0.12, '#a9c88a', 3); });
        // ruộng lúa
        for (let i = 0; i < 12; i++) {
          const y = H * 0.55 + i * i * H * 0.004 + i * H * 0.01;
          c.fillStyle = i % 2 ? '#8cc152' : '#a0d468';
          c.fillRect(0, y, W, H);
        }
        // luỹ tre
        for (let k = 0; k < 7; k++) {
          const bx = r() * W, by = H * 0.56;
          for (let j = 0; j < 7; j++) {
            c.strokeStyle = '#4e7d2e'; c.lineWidth = 3;
            const h = H * (0.12 + r() * 0.08);
            c.beginPath(); c.moveTo(bx + j * 4, by); c.quadraticCurveTo(bx + j * 4 + 8, by - h * 0.6, bx + j * 6 + (r() - 0.5) * 30, by - h); c.stroke();
          }
          c.fillStyle = 'rgba(78,125,46,0.8)';
          for (let j = 0; j < 14; j++) { c.beginPath(); c.ellipse(bx + (r() - 0.3) * 40, by - H * (0.1 + r() * 0.1), 10, 4, r() * 3, 0, 7); c.fill(); }
        }
        break;
      }
      case 'highland': {
        swap(() => {
          mountains(c, H * 0.42, H * 0.2, '#7aa6c2', 5);
          mountains(c, H * 0.55, H * 0.2, '#5d8f5a', 9);
          mountains(c, H * 0.7, H * 0.16, '#4a7a3a', 13);
        });
        // ruộng bậc thang: các đường cong
        c.strokeStyle = 'rgba(220,240,150,0.5)'; c.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          const y = H * 0.6 + i * H * 0.03;
          c.beginPath();
          for (let x = 0; x <= W; x += 20) c.lineTo(x, y + Math.sin(x / 90 + i) * 10);
          c.stroke();
        }
        break;
      }
      case 'festival': {
        for (let i = 0; i < 90; i++) { c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.6})`; c.fillRect(r() * W, r() * H * 0.6, 1.5, 1.5); }
        swap(() => { mountains(c, H * 0.8, H * 0.08, '#140c24', 2); });
        // chùa
        c.fillStyle = '#1a0f2c';
        const px = W * 0.12, py = H * 0.8;
        for (let k = 0; k < 3; k++) {
          const ww = 120 - k * 30, yy = py - k * 50;
          c.fillRect(px - ww / 2 + 15, yy - 40, ww - 30, 40);
          c.beginPath(); c.moveTo(px - ww / 2 - 10, yy - 38); c.quadraticCurveTo(px, yy - 70, px + ww / 2 + 10, yy - 38); c.closePath(); c.fill();
        }
        break;
      }
      case 'palace': {
        c.fillStyle = 'rgba(255,250,230,0.95)'; c.beginPath(); c.arc(W * 0.78, H * 0.2, Math.min(W, H) * 0.06, 0, 7); c.fill();
        // cổng thành
        const gy = H * 0.66;
        c.fillStyle = '#2a1840';
        c.fillRect(0, gy, W, H * 0.06);
        for (const cx of [W * 0.2, W * 0.5, W * 0.8]) {
          c.fillRect(cx - 70, gy - 50, 140, 50);
          c.beginPath(); c.moveTo(cx - 95, gy - 45); c.quadraticCurveTo(cx, gy - 90, cx + 95, gy - 45); c.lineTo(cx + 80, gy - 55); c.quadraticCurveTo(cx, gy - 95, cx - 80, gy - 55); c.closePath(); c.fill();
          c.beginPath(); c.moveTo(cx - 65, gy - 90); c.quadraticCurveTo(cx, gy - 125, cx + 65, gy - 90); c.closePath(); c.fill();
          c.fillRect(cx - 45, gy - 95, 90, 12);
        }
        // sông
        const rg = c.createLinearGradient(0, gy + H * 0.06, 0, H);
        rg.addColorStop(0, '#5b3f8a'); rg.addColorStop(1, '#22163a');
        c.fillStyle = rg; c.fillRect(0, gy + H * 0.06, W, H);
        c.strokeStyle = 'rgba(255,240,200,0.35)'; c.lineWidth = 2;
        for (let i = 0; i < 18; i++) { const y = gy + H * 0.08 + r() * H * 0.25; const x = W * 0.78 + (r() - 0.5) * 60; c.beginPath(); c.moveTo(x - 20, y); c.lineTo(x + 20, y); c.stroke(); }
        break;
      }
      case 'forest': {
        // thác nước
        c.fillStyle = 'rgba(220,250,255,0.5)';
        c.fillRect(W * 0.7, H * 0.1, W * 0.05, H * 0.6);
        for (let layer = 0; layer < 3; layer++) {
          c.fillStyle = ['#1f5a40', '#17462f', '#0e2f1f'][layer];
          for (let i = 0; i < 16; i++) {
            const x = r() * W, base = H * (0.55 + layer * 0.15), h = H * (0.2 + r() * 0.15);
            c.beginPath(); c.moveTo(x, base - h); c.lineTo(x - h * 0.3, base); c.lineTo(x + h * 0.3, base); c.closePath(); c.fill();
          }
          c.fillRect(0, H * (0.55 + layer * 0.15), W, H);
        }
        break;
      }
      case 'bronze': {
        const rg = c.createRadialGradient(W / 2, H * 0.45, 10, W / 2, H * 0.45, Math.max(W, H) * 0.7);
        rg.addColorStop(0, 'rgba(255,190,90,0.35)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        c.fillStyle = rg; c.fillRect(0, 0, W, H);
        // chim Lạc bay vòng
        c.fillStyle = 'rgba(255,200,120,0.18)';
        for (let i = 0; i < 10; i++) {
          const a = i / 10 * Math.PI * 2, R = Math.min(W, H) * 0.42;
          const x = W / 2 + Math.cos(a) * R, y = H * 0.45 + Math.sin(a) * R;
          c.save(); c.translate(x, y); c.rotate(a + Math.PI / 2);
          c.beginPath(); c.moveTo(0, -18); c.lineTo(6, 4); c.lineTo(22, 10); c.lineTo(4, 8); c.lineTo(0, 22); c.lineTo(-4, 8); c.lineTo(-22, 10); c.lineTo(-6, 4); c.closePath(); c.fill();
          c.restore();
        }
        break;
      }
    }
    return off;
  }

  function background(regionIdx, t, beat, beatPulse) {
    const region = REGIONS[regionIdx] || REGIONS[0];
    const key = region.id + W + 'x' + H;
    if (key !== bgKey) { bgCache = buildBg(region); bgKey = key; ambient.length = 0; }
    ctx.drawImage(bgCache, 0, 0, W, H);
    // mặt trời trống đồng xoay chậm phía sau
    const R = Math.min(W, H) * 0.42 * (1 + beatPulse * 0.03);
    ctx.save();
    ctx.globalAlpha = region.deco === 'bronze' ? 0.32 : 0.12;
    drumFace(ctx, W / 2, H * 0.45, R, ['#e0a450', '#6b3b0c', '#ffe6a6'], t * 0.05, 0);
    ctx.restore();
    // hạt bay lơ lửng (đom đóm, cánh hoa, bụi nắng)
    if (!ambient.length) for (let i = 0; i < 26; i++) ambient.push({ x: Math.random() * W, y: Math.random() * H, s: 1 + Math.random() * 2.5, v: 6 + Math.random() * 14, p: Math.random() * 6 });
    const night = region.deco === 'festival' || region.deco === 'forest' || region.deco === 'bronze' || region.deco === 'palace';
    for (const a of ambient) {
      const y = (a.y - t * a.v) % H; const yy = y < 0 ? y + H : y;
      const x = a.x + Math.sin(t * 0.7 + a.p) * 14;
      ctx.fillStyle = night ? `rgba(255,230,120,${0.35 + 0.35 * Math.sin(t * 2 + a.p)})` : 'rgba(255,255,255,0.45)';
      ctx.beginPath(); ctx.arc(x, yy, a.s * (1 + beatPulse * 0.4), 0, 7); ctx.fill();
    }
    // pháo hoa theo ô nhịp ở vùng Lễ Hội
    if (region.deco === 'festival' && beat != null) {
      const bar = Math.floor(beat / 4), ph = (beat % 4) / 4;
      if (bar >= 0 && ph < 0.6) {
        const rr = Music.rng(bar * 13 + 5);
        const fx = W * (0.1 + rr() * 0.8), fy = H * (0.12 + rr() * 0.25);
        const col = LANE_COLORS[bar % 4];
        ctx.strokeStyle = col; ctx.globalAlpha = 1 - ph / 0.6; ctx.lineWidth = 2;
        for (let i = 0; i < 14; i++) {
          const a = i / 14 * Math.PI * 2, d = 10 + ph * 90;
          ctx.beginPath(); ctx.moveTo(fx + Math.cos(a) * d * 0.6, fy + Math.sin(a) * d * 0.6); ctx.lineTo(fx + Math.cos(a) * d, fy + Math.sin(a) * d); ctx.stroke();
        }
        ctx.globalAlpha = 1;
      }
    }
  }

  /* ------------------------------ Hiệu ứng ---------------------------------- */
  function spawnHit(x, y, judge, fx, laneColor) {
    if (judge === 'miss') return;
    const n = judge === 'perfect' ? 1 : 0.6;
    switch (fx) {
      case 'f_phao':
        for (let i = 0; i < 16 * n; i++) { const a = Math.random() * 7, s = 80 + Math.random() * 160; particles.push({ k: 'dot', x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 60, g: 260, life: 0.7, max: 0.7, c: LANE_COLORS[i % 4], r: 3 }); }
        break;
      case 'f_dao':
        for (let i = 0; i < 9 * n; i++) particles.push({ k: 'petal', x: x + (Math.random() - 0.5) * 30, y, vx: (Math.random() - 0.5) * 80, vy: -60 - Math.random() * 90, g: 60, life: 1.1, max: 1.1, c: '#ffb3c8', r: 6, rot: Math.random() * 6 });
        break;
      case 'f_set':
        particles.push({ k: 'bolt', x, y, life: 0.25, max: 0.25, c: '#bfe8ff', seed: Math.random() * 1000 });
        particles.push({ k: 'ring', x, y, life: 0.25, max: 0.25, c: '#bfe8ff', r: 10 });
        break;
      case 'f_dom':
        for (let i = 0; i < 8 * n; i++) particles.push({ k: 'glow', x: x + (Math.random() - 0.5) * 40, y: y - Math.random() * 10, vx: (Math.random() - 0.5) * 30, vy: -30 - Math.random() * 50, g: 0, life: 1.2, max: 1.2, c: '#fff59a', r: 3 + Math.random() * 2 });
        break;
      default:
        particles.push({ k: 'ring', x, y, life: 0.35, max: 0.35, c: laneColor, r: 12 });
        if (judge === 'perfect') particles.push({ k: 'ring', x, y, life: 0.5, max: 0.5, c: '#fff4b0', r: 6 });
    }
  }

  function drawParticles(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) { particles.splice(i, 1); continue; }
      const k = p.life / p.max;
      if (p.vx != null) { p.vy += (p.g || 0) * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
      ctx.globalAlpha = Math.min(1, k * 1.5);
      if (p.k === 'ring') {
        ctx.strokeStyle = p.c; ctx.lineWidth = 4 * k + 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r + (1 - k) * 46, 0, 7); ctx.stroke();
      } else if (p.k === 'dot') {
        ctx.fillStyle = p.c; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      } else if (p.k === 'glow') {
        ctx.fillStyle = p.c; ctx.shadowColor = p.c; ctx.shadowBlur = 10;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill(); ctx.shadowBlur = 0;
      } else if (p.k === 'petal') {
        p.rot += dt * 4;
        ctx.fillStyle = p.c; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
        ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.5, 0, 0, 7); ctx.fill(); ctx.restore();
      } else if (p.k === 'bolt') {
        const r = Music.rng(Math.floor(p.seed + (1 - k) * 8));
        ctx.strokeStyle = p.c; ctx.lineWidth = 3; ctx.shadowColor = '#9fd8ff'; ctx.shadowBlur = 12;
        ctx.beginPath(); ctx.moveTo(p.x, p.y);
        let yy = p.y, xx = p.x;
        for (let s = 0; s < 6; s++) { yy -= 22; xx += (r() - 0.5) * 30; ctx.lineTo(xx, yy); }
        ctx.stroke(); ctx.shadowBlur = 0;
      }
    }
    ctx.globalAlpha = 1;
  }

  /* ------------------------------ Màn chơi ---------------------------------- */
  /**
   * g: trạng thái màn chơi từ main.js
   *  { hws, players[], t, travel, bpm, regionIdx, equip, keyHints, dt, duration, title, pops[] }
   */
  function drawGame(g) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const beat = g.t >= 0 ? g.t * g.bpm / 60 : null;
    const pulse = beat != null ? Math.pow(1 - (beat % 1), 3) : 0;
    background(g.regionIdx, g.clock, beat, pulse);
    const drumItem = SHOP.find(s => s.id === g.equip.drum) || SHOP[0];

    g.hws.forEach((h, pi) => {
      const P = g.players[pi];
      const pps = (h.judgeY - h.top + 40) / g.travel;
      // nền đường đàn
      ctx.fillStyle = 'rgba(12,8,20,0.62)';
      roundRect(ctx, h.x, h.top - 58, h.w, H - h.top + 70, 14); ctx.fill();
      // vạch phách/ô nhịp
      if (g.bpm) {
        const spb = 60 / g.bpm;
        const b0 = Math.ceil((g.t) / spb), b1 = Math.floor((g.t + g.travel) / spb);
        for (let b = Math.max(0, b0); b <= b1; b++) {
          const y = h.judgeY - (b * spb - g.t) * pps;
          ctx.fillStyle = b % 4 === 0 ? 'rgba(255,220,150,0.28)' : 'rgba(255,255,255,0.08)';
          ctx.fillRect(h.x + 4, y - (b % 4 === 0 ? 1.5 : 0.5), h.w - 8, b % 4 === 0 ? 3 : 1);
        }
      }
      // phân làn + ánh sáng khi bấm
      for (let l = 0; l < 4; l++) {
        const lx = h.x + l * h.laneW;
        if (l) { ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(lx - 0.5, h.top, 1, H - h.top); }
        if (P.pressed[l]) {
          const lg = ctx.createLinearGradient(0, h.judgeY, 0, h.judgeY - h.w * 0.9);
          lg.addColorStop(0, hexA(LANE_COLORS[l], 0.45)); lg.addColorStop(1, hexA(LANE_COLORS[l], 0));
          ctx.fillStyle = lg; ctx.fillRect(lx + 2, h.judgeY - h.w * 0.9, h.laneW - 4, h.w * 0.9);
        }
      }
      // vạch đánh
      ctx.fillStyle = 'rgba(255,215,130,0.9)';
      ctx.fillRect(h.x + 6, h.judgeY - 2, h.w - 12, 4);
      // mặt trống ở vạch
      const rr = Math.min(h.laneW * 0.42, 46);
      for (let l = 0; l < 4; l++) {
        const cx = h.x + (l + 0.5) * h.laneW;
        const lit = P.flash ? P.flash[l] : 0;
        const sc = P.pressed[l] ? 0.9 : 1;
        drumFace(ctx, cx, h.judgeY, rr * sc, drumItem.colors, g.clock * 0.3, lit);
        ctx.strokeStyle = LANE_COLORS[l]; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(cx, h.judgeY, rr * sc + 2, 0, 7); ctx.stroke();
        if (g.keyHints) {
          const keys = g.players.length === 1 ? KEYS_1P : KEYS_2P[pi];
          ctx.fillStyle = 'rgba(255,255,255,0.75)'; ctx.font = `bold ${Math.round(rr * 0.5)}px system-ui, sans-serif`;
          ctx.textAlign = 'center'; ctx.textBaseline = 'top';
          ctx.fillText(keys[l], cx, h.judgeY + rr + 6);
        }
      }
      // nốt (cắt gọn trong đường đàn, không tràn lên phần chữ phía trên)
      ctx.save();
      ctx.beginPath(); ctx.rect(h.x, h.top - 6, h.w, H - h.top + 6); ctx.clip();
      const nr = Math.min(h.laneW * 0.36, 38);
      const tMax = g.t + g.travel;
      const notes = P.notes;
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        if (n.t > tMax) break;
        const end = n.end || n.t;
        if (end < g.t - 0.3 && !n.holding) continue;
        if (n.judged && !n.end) continue;
        if (n.end && n.tail) continue;
        const cx = h.x + (n.lane + 0.5) * h.laneW;
        const col = LANE_COLORS[n.lane];
        let yHead = h.judgeY - (n.t - g.t) * pps;
        if (n.end) {
          const missed = n.judged === 'miss';
          if (n.holding) yHead = h.judgeY;
          const yTail = h.judgeY - (n.end - g.t) * pps;
          if (yHead < yTail) continue;
          ctx.fillStyle = missed ? 'rgba(120,120,120,0.45)' : hexA(col, n.holding ? 0.85 : 0.55);
          roundRect(ctx, cx - nr * 0.42, yTail, nr * 0.84, Math.max(0, yHead - yTail), nr * 0.4); ctx.fill();
          ctx.fillStyle = missed ? 'rgba(200,200,200,0.4)' : 'rgba(255,255,255,0.65)';
          ctx.fillRect(cx - nr * 0.1, yTail + 4, nr * 0.2, Math.max(0, yHead - yTail - 8));
          if (yTail > -nr) note(ctx, g.equip.note, cx, yTail, nr * 0.6, col, missed);
          if (n.judged && !n.holding) continue;
        }
        if (yHead < -nr || yHead > H + nr) continue;
        note(ctx, g.equip.note, cx, yHead, nr, col, false);
        if (n.chord) { ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, yHead, nr + 3, 0, 7); ctx.stroke(); }
      }
      ctx.restore();
      // HUD: thanh hơi trống + điểm
      const bw = h.w - 20, bx = h.x + 10, by = h.top - 46;
      ctx.fillStyle = 'rgba(0,0,0,0.45)'; roundRect(ctx, bx, by, bw, 12, 6); ctx.fill();
      const hp = Math.max(0, P.health) / 100;
      ctx.fillStyle = hp > 0.5 ? '#5fd38d' : hp > 0.25 ? '#ffc93c' : '#ff5a4e';
      roundRect(ctx, bx, by, Math.max(6, bw * hp), 12, 6); ctx.fill();
      ctx.fillStyle = '#fff'; ctx.font = 'bold 15px system-ui, sans-serif'; ctx.textBaseline = 'top';
      ctx.textAlign = 'left';
      ctx.fillText(g.players.length > 1 ? `Người ${pi + 1} · ${DIFF_NAMES[P.chart.diff]}` : '🥁 Hơi trống', bx, by + 17);
      ctx.textAlign = 'right';
      ctx.fillText(Logic.score(P).toLocaleString('vi-VN'), bx + bw, by + 17);
      // liên hoàn
      if (P.combo >= 5) {
        const pop = P.comboPop || 0;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(Math.min(64, h.w * 0.14) * (1 + pop * 0.25))}px system-ui, sans-serif`;
        ctx.fillStyle = 'rgba(255,240,200,0.6)';
        ctx.strokeStyle = 'rgba(80,30,0,0.35)'; ctx.lineWidth = 4;
        const cy = h.top + (h.judgeY - h.top) * 0.36;
        ctx.strokeText(P.combo, h.cx, cy); ctx.fillText(P.combo, h.cx, cy);
        ctx.font = 'bold 14px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,240,200,0.8)';
        ctx.fillText('LIÊN HOÀN', h.cx, cy + Math.min(64, h.w * 0.14) * 0.62);
      }
      // chữ chấm điểm
      if (P.pop && P.pop.life > 0) {
        const k = P.pop.life / 0.5;
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(Math.min(34, h.w * 0.08) * (1 + (1 - k) * 0.15))}px system-ui, sans-serif`;
        ctx.fillStyle = JUDGE_COLOR[P.pop.judge];
        ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 4;
        const y = h.top + (h.judgeY - h.top) * 0.55 - (1 - k) * 10;
        ctx.strokeText(JUDGE_TEXT[P.pop.judge], h.cx, y); ctx.fillText(JUDGE_TEXT[P.pop.judge], h.cx, y);
        if (P.pop.dir && P.pop.judge !== 'perfect' && P.pop.judge !== 'miss') {
          ctx.font = 'bold 13px system-ui, sans-serif'; ctx.fillStyle = 'rgba(255,255,255,0.8)';
          ctx.fillText(P.pop.dir < 0 ? 'sớm' : 'muộn', h.cx, y + 24);
        }
        ctx.globalAlpha = 1;
      }
      // đã thua
      if (P.failed) {
        ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(h.x, h.top - 58, h.w, H - h.top + 58);
        ctx.fillStyle = '#ffb4a8'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = `900 ${Math.round(Math.min(30, h.w * 0.08))}px system-ui, sans-serif`;
        ctx.fillText('Hết hơi trống!', h.cx, H * 0.45);
      }
    });

    drawParticles(g.dt);

    // tiến độ bài + tên bài
    ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(0, 0, W, 4);
    ctx.fillStyle = '#ffd36b'; ctx.fillRect(0, 0, W * Math.max(0, Math.min(1, g.t / g.duration)), 4);
    ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 4;
    ctx.fillText(g.title, 12, 12);
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillText(g.subtitle, 12, 31);
    ctx.shadowBlur = 0;

    // đếm ngược: "Sẵn sàng…" khi nhạc chưa vào, rồi 3-2-1 trước nốt đầu tiên
    const spb = 60 / g.bpm, until = g.firstT - g.t;
    let txt = null;
    if (g.t < 0) txt = 'Sẵn sàng…';
    else if (until > 0.05 && until <= spb * 3) txt = String(Math.ceil(until / spb));
    if (txt) {
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '900 64px system-ui, sans-serif';
      ctx.fillStyle = '#fff3c4'; ctx.strokeStyle = 'rgba(80,30,0,0.7)'; ctx.lineWidth = 6;
      ctx.strokeText(txt, W / 2, H * 0.4); ctx.fillText(txt, W / 2, H * 0.4);
    }
  }

  function hexA(hex, a) {
    const n = parseInt(hex.slice(1), 16);
    return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`;
  }

  // Nền ở các màn hình menu
  function drawMenu(regionIdx, clock) {
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    const beat = clock * 1.5;
    background(regionIdx, clock, beat, Math.pow(1 - (beat % 1), 3) * 0.5);
    drawParticles(1 / 60);
  }

  return {
    init, resize, layout, hitTest, drawGame, drawMenu, drumFace, note, spawnHit, LANE_COLORS,
    get W() { return W; }, get H() { return H; },
  };
})();
