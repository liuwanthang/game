/* =========================================================================
 * ĐUA XE ĐÈO DỐC — VẼ (Canvas 2D)
 * Xe, đường đua, cây cối, hiệu ứng khói/bụi/vệt lốp, bản đồ nhỏ và HUD.
 * Mọi thứ đều vẽ bằng code, không dùng ảnh.
 * ========================================================================= */
(function (G) {
  'use strict';
  const DX = (G.DX = G.DX || {});
  const CB = DX.CB;
  const R = (DX.Render = {});

  /* ---------- Tiện ích màu ---------- */
  function hexRgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h.split('').map((c) => c + c).join('');
    const n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // amt > 0: sáng hơn, amt < 0: tối hơn
  function shade(h, amt) {
    const [r, g, b] = hexRgb(h);
    const f = (c) => Math.round(amt >= 0 ? c + (255 - c) * amt : c * (1 + amt));
    return `rgb(${f(r)},${f(g)},${f(b)})`;
  }
  function rgba(h, a) { const [r, g, b] = hexRgb(h); return `rgba(${r},${g},${b},${a})`; }
  R.shade = shade;

  function rrect(ctx, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }
  R.rrect = rrect;

  /* =====================================================================
   * 1. VẼ XE (nhìn từ trên xuống, mũi xe hướng +x, tâm ở gốc toạ độ)
   * o: {steer, brake, nitro, night, drift}
   * =================================================================== */
  const SHAPES = {
    //        dài, rộng, mui(bắt đầu, kết thúc theo tỉ lệ thân), bo góc
    hatch:  { L: 40, W: 21, roof: [-0.42, 0.16], r: 7 },
    sedan:  { L: 46, W: 21, roof: [-0.25, 0.14], r: 6 },
    pickup: { L: 48, W: 23, roof: [0.0, 0.26], r: 5 },
    coupe:  { L: 45, W: 20, roof: [-0.24, 0.06], r: 7 },
    rally:  { L: 44, W: 22, roof: [-0.3, 0.12], r: 6 },
    sport:  { L: 46, W: 21, roof: [-0.2, 0.08], r: 8 },
    super:  { L: 48, W: 23, roof: [-0.14, 0.1], r: 9 },
    legend: { L: 50, W: 23, roof: [-0.16, 0.08], r: 10 },
  };
  R.SHAPES = SHAPES;

  function drawCar(ctx, shape, color, o) {
    o = o || {};
    const S = SHAPES[shape] || SHAPES.hatch;
    const L = S.L, W = S.W, hl = L / 2, hw = W / 2;
    // bóng đổ
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    rrect(ctx, -hl + 3, -hw + 4, L, W, S.r);
    ctx.fill();
    // bánh xe (bánh trước xoay theo tay lái)
    ctx.fillStyle = '#151515';
    const wl = L * 0.2, ww = 5;
    const wx = [hl - L * 0.24, -hl + L * 0.2];
    for (let k = 0; k < 2; k++) {
      for (const sy of [-1, 1]) {
        ctx.save();
        ctx.translate(wx[k], sy * (hw - 1));
        if (k === 0) ctx.rotate((o.steer || 0) * 0.45);
        ctx.fillRect(-wl / 2, -ww / 2, wl, ww);
        ctx.restore();
      }
    }
    // lửa nitro
    if (o.nitro) {
      const fl = 14 + Math.random() * 10;
      const gr = ctx.createLinearGradient(-hl, 0, -hl - fl, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0.95)');
      gr.addColorStop(0.3, 'rgba(90,200,255,0.9)');
      gr.addColorStop(1, 'rgba(60,80,255,0)');
      ctx.fillStyle = gr;
      for (const sy of [-0.28, 0.28]) {
        ctx.beginPath();
        ctx.moveTo(-hl + 1, sy * W - 3);
        ctx.lineTo(-hl - fl, sy * W);
        ctx.lineTo(-hl + 1, sy * W + 3);
        ctx.fill();
      }
    }
    // thân xe
    const body = ctx.createLinearGradient(0, -hw, 0, hw);
    body.addColorStop(0, shade(color, 0.25));
    body.addColorStop(0.5, color);
    body.addColorStop(1, shade(color, -0.3));
    ctx.fillStyle = body;
    ctx.strokeStyle = shade(color, -0.55);
    ctx.lineWidth = 1;
    if (shape === 'super' || shape === 'legend') {
      // dáng nêm: mũi hẹp, đuôi rộng
      ctx.beginPath();
      ctx.moveTo(hl, -hw * 0.55);
      ctx.quadraticCurveTo(hl + 2, 0, hl, hw * 0.55);
      ctx.lineTo(hl * 0.3, hw);
      ctx.lineTo(-hl + 3, hw);
      ctx.quadraticCurveTo(-hl - 1, 0, -hl + 3, -hw);
      ctx.lineTo(hl * 0.3, -hw);
      ctx.closePath();
    } else rrect(ctx, -hl, -hw, L, W, S.r);
    ctx.fill();
    ctx.stroke();

    // thùng xe bán tải
    if (shape === 'pickup') {
      ctx.fillStyle = shade(color, -0.35);
      rrect(ctx, -hl + 3, -hw + 3, L * 0.42, W - 6, 2);
      ctx.fill();
      ctx.strokeStyle = shade(color, -0.6);
      ctx.beginPath();
      for (let k = 1; k < 4; k++) { const x = -hl + 3 + (L * 0.42 * k) / 4; ctx.moveTo(x, -hw + 4); ctx.lineTo(x, hw - 4); }
      ctx.stroke();
    }
    // sọc trang trí
    if (shape === 'sport' || shape === 'rally' || shape === 'legend') {
      ctx.fillStyle = shape === 'legend' ? 'rgba(255,215,90,0.85)' : 'rgba(255,255,255,0.8)';
      ctx.fillRect(-hl + 2, -2.5, L - 4, 2);
      ctx.fillRect(-hl + 2, 0.5, L - 4, 2);
    }
    // mui & kính
    const r0 = S.roof[0] * L, r1 = S.roof[1] * L;
    ctx.fillStyle = '#1d2a3a';
    rrect(ctx, r0 - 2, -hw + 3, r1 - r0 + 9, W - 6, 4); // kính trước + sau
    ctx.fill();
    ctx.fillStyle = shade(color, 0.08);
    rrect(ctx, r0 + 2, -hw + 3.5, r1 - r0, W - 7, 3); // mui
    ctx.fill();
    ctx.fillStyle = 'rgba(160,210,255,0.35)';
    ctx.fillRect(r1 + 2, -hw + 5, 4, W - 10); // phản chiếu kính lái
    // hộp hút gió rally / số xe
    if (shape === 'rally') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(r0 + (r1 - r0) / 2 + 2, 0, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#222'; ctx.font = 'bold 6px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText('7', r0 + (r1 - r0) / 2 + 2, 0.5);
    }
    // cánh gió sau
    if (shape === 'sport' || shape === 'super' || shape === 'legend' || shape === 'coupe') {
      ctx.fillStyle = shade(color, -0.5);
      ctx.fillRect(-hl - 1, -hw + 1, 4, W - 2);
    }
    // đèn pha & đèn hậu
    ctx.fillStyle = '#fff6c8';
    ctx.fillRect(hl - 3, -hw + 2, 2.5, 4);
    ctx.fillRect(hl - 3, hw - 6, 2.5, 4);
    ctx.fillStyle = o.brake ? '#ff2a2a' : '#8a1010';
    ctx.fillRect(-hl + 0.5, -hw + 2, 2, 4);
    ctx.fillRect(-hl + 0.5, hw - 6, 2, 4);
    if (o.brake) {
      ctx.fillStyle = 'rgba(255,40,40,0.35)';
      ctx.beginPath(); ctx.arc(-hl, -hw + 4, 6, 0, Math.PI * 2); ctx.arc(-hl, hw - 4, 6, 0, Math.PI * 2); ctx.fill();
    }
  }
  R.drawCar = drawCar;

  // Ánh đèn pha trong đêm (vẽ với chế độ 'lighter')
  function drawHeadlight(ctx, shape) {
    const S = SHAPES[shape] || SHAPES.hatch;
    const hl = S.L / 2;
    const g = ctx.createRadialGradient(hl, 0, 4, hl + 90, 0, 130);
    g.addColorStop(0, 'rgba(255,240,180,0.28)');
    g.addColorStop(1, 'rgba(255,240,180,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(hl, -6);
    ctx.lineTo(hl + 190, -70);
    ctx.lineTo(hl + 190, 70);
    ctx.lineTo(hl, 6);
    ctx.fill();
  }

  /* =====================================================================
   * 2. ĐỒ TRANG TRÍ
   * =================================================================== */
  function drawDeco(ctx, d, t, night) {
    const s = d.s;
    ctx.save();
    ctx.translate(d.x, d.y);
    switch (d.type) {
      case 'pine':
      case 'snowpine': {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(8 * s, 10 * s, 26 * s, 14 * s, 0, 0, Math.PI * 2); ctx.fill();
        const cols = d.type === 'pine' ? ['#1f5a2c', '#2b7038', '#3a8a46'] : ['#2b5a48', '#3a6e5a', '#f4f8fb'];
        for (let k = 0; k < 3; k++) {
          const r = (26 - k * 7) * s;
          ctx.fillStyle = cols[k];
          ctx.beginPath();
          for (let a = 0; a < 16; a++) {
            const ang = (a / 16) * Math.PI * 2 + d.seed * 6;
            const rr = a % 2 ? r * 0.62 : r;
            ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr - k * 3 * s);
          }
          ctx.closePath(); ctx.fill();
        }
        if (d.type === 'snowpine') { ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(-3 * s, -9 * s, 6 * s, 0, Math.PI * 2); ctx.fill(); }
        break;
      }
      case 'tree': {
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.ellipse(7 * s, 9 * s, 24 * s, 15 * s, 0, 0, Math.PI * 2); ctx.fill();
        const base = night ? '#24402c' : '#3f8f3a';
        ctx.fillStyle = shade(base, -0.15);
        ctx.beginPath(); ctx.arc(0, 0, 22 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = base;
        ctx.beginPath(); ctx.arc(-5 * s, -5 * s, 15 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = shade(base, 0.2);
        ctx.beginPath(); ctx.arc(-8 * s, -9 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'palm': {
        ctx.fillStyle = 'rgba(0,0,0,0.18)';
        ctx.beginPath(); ctx.ellipse(10 * s, 10 * s, 26 * s, 12 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#2f8a3a'; ctx.lineWidth = 6 * s; ctx.lineCap = 'round';
        for (let a = 0; a < 6; a++) {
          const ang = (a / 6) * Math.PI * 2 + d.seed * 4 + Math.sin(t * 1.5 + d.seed * 9) * 0.05;
          ctx.beginPath(); ctx.moveTo(0, 0);
          ctx.quadraticCurveTo(Math.cos(ang) * 16 * s, Math.sin(ang) * 16 * s - 6 * s, Math.cos(ang) * 28 * s, Math.sin(ang) * 28 * s);
          ctx.stroke();
        }
        ctx.fillStyle = '#7a5a2a'; ctx.beginPath(); ctx.arc(0, 0, 5 * s, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'rock': {
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.ellipse(4 * s, 5 * s, 16 * s, 10 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#8a8580';
        ctx.beginPath();
        for (let a = 0; a < 7; a++) {
          const ang = (a / 7) * Math.PI * 2;
          const rr = (11 + 5 * Math.sin(a * 3 + d.seed * 20)) * s;
          ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.8);
        }
        ctx.closePath(); ctx.fill();
        ctx.fillStyle = '#a8a39c'; ctx.beginPath(); ctx.arc(-3 * s, -3 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'hut': {
        ctx.fillStyle = 'rgba(0,0,0,0.2)'; ctx.fillRect(-18 * s + 5, -14 * s + 5, 36 * s, 28 * s);
        ctx.fillStyle = '#c98a3a'; ctx.fillRect(-18 * s, -14 * s, 36 * s, 28 * s);
        ctx.fillStyle = '#a8702a'; ctx.fillRect(-18 * s, -1 * s, 36 * s, 2 * s);
        ctx.strokeStyle = '#8a5a20'; ctx.lineWidth = 1; ctx.strokeRect(-18 * s, -14 * s, 36 * s, 28 * s);
        break;
      }
      case 'house': {
        const w = 44 * s, h = 34 * s;
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w / 2 + 6, -h / 2 + 6, w, h);
        const cols = ['#5a4a6a', '#4a5a6a', '#6a4a4a', '#4a6a5a'];
        ctx.fillStyle = cols[Math.floor(d.seed * 4)];
        ctx.fillRect(-w / 2, -h / 2, w, h);
        ctx.fillStyle = 'rgba(255,255,255,0.08)'; ctx.fillRect(-w / 2, -h / 2, w, h / 2);
        // cửa sổ sáng đèn
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) {
          const on = Math.sin(i * 7 + j * 3 + d.seed * 50) > -0.2;
          ctx.fillStyle = on ? (night ? '#ffd46a' : '#bcd') : '#223';
          ctx.fillRect(-w / 2 + 5 + i * (w - 10) / 4, -h / 2 + 5 + j * (h - 10) / 3, (w - 10) / 4 - 4, (h - 10) / 3 - 4);
        }
        break;
      }
      case 'lamp': {
        ctx.fillStyle = '#555'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#ffe9a0'; ctx.beginPath(); ctx.arc(0, 0, 2.5, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'cactus': {
        ctx.fillStyle = 'rgba(0,0,0,0.2)';
        ctx.beginPath(); ctx.ellipse(6 * s, 6 * s, 14 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#3f8a4a';
        ctx.beginPath(); ctx.arc(0, 0, 8 * s, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(-10 * s, -3 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(9 * s, 3 * s, 5 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#6ab86a'; ctx.beginPath(); ctx.arc(-2 * s, -2 * s, 3 * s, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'dune': {
        ctx.fillStyle = 'rgba(160,100,40,0.25)';
        ctx.beginPath(); ctx.ellipse(0, 0, 60 * s, 22 * s, d.seed * 3, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,230,180,0.3)';
        ctx.beginPath(); ctx.ellipse(-8 * s, -6 * s, 40 * s, 10 * s, d.seed * 3, 0, Math.PI * 2); ctx.fill();
        break;
      }
      case 'snowman': {
        ctx.fillStyle = 'rgba(0,0,0,0.15)';
        ctx.beginPath(); ctx.ellipse(5 * s, 6 * s, 14 * s, 8 * s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(0, 0, 11 * s, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(0, -10 * s, 7 * s, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f07a1a'; ctx.fillRect(0, -11 * s, 6 * s, 2 * s);
        ctx.fillStyle = '#d33'; ctx.fillRect(-6 * s, -5 * s, 12 * s, 3 * s);
        break;
      }
      case 'pond': {
        ctx.fillStyle = '#2f8fd0';
        ctx.beginPath();
        for (let a = 0; a <= 20; a++) {
          const ang = (a / 20) * Math.PI * 2;
          const rr = s * (1 + 0.18 * Math.sin(a * 3 + d.seed * 30));
          ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.8);
        }
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 3;
        for (let k = 0; k < 3; k++) {
          const yy = (-0.3 + k * 0.3) * s, ph = Math.sin(t * 1.2 + k + d.seed * 7) * 20;
          ctx.beginPath(); ctx.moveTo(-0.4 * s + ph, yy); ctx.lineTo(-0.2 * s + ph, yy); ctx.stroke();
        }
        break;
      }
    }
    ctx.restore();
  }

  /* =====================================================================
   * 3. ĐƯỜNG ĐUA (tạo Path2D một lần rồi dùng lại)
   * =================================================================== */
  function trackPaths(T) {
    if (T._paths) return T._paths;
    const pts = T.pts;
    const full = new Path2D();
    full.moveTo(pts[0].x, pts[0].y);
    for (let k = 1; k < pts.length; k++) full.lineTo(pts[k].x, pts[k].y);
    full.closePath();
    // các đoạn cua (để vẽ vỉa đỏ trắng)
    const curbs = new Path2D();
    let inSeg = false;
    for (let k = 0; k <= pts.length; k++) {
      const p = pts[k % pts.length];
      const isCurve = p.rad < 650;
      if (isCurve && !inSeg) { curbs.moveTo(p.x, p.y); inSeg = true; }
      else if (isCurve) curbs.lineTo(p.x, p.y);
      else inSeg = false;
    }
    T._paths = { full, curbs };
    return T._paths;
  }

  // Họa tiết nền (lấm tấm) cho từng vùng
  const patCache = {};
  function groundPattern(ctx, theme) {
    if (patCache[theme]) return patCache[theme];
    const th = DX.THEMES[theme];
    const c = document.createElement('canvas');
    c.width = c.height = 256;
    const g = c.getContext('2d');
    g.fillStyle = th.bg; g.fillRect(0, 0, 256, 256);
    const r = DX.rng(theme.length * 999);
    for (let k = 0; k < 40; k++) {
      g.fillStyle = rgba(th.bg2, 0.6);
      g.beginPath(); g.ellipse(r() * 256, r() * 256, 10 + r() * 30, 6 + r() * 16, r() * 3, 0, Math.PI * 2); g.fill();
    }
    for (let k = 0; k < 260; k++) {
      g.fillStyle = r() < 0.5 ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.07)';
      g.fillRect(r() * 256, r() * 256, 2, 2);
    }
    patCache[theme] = ctx.createPattern(c, 'repeat');
    return patCache[theme];
  }

  function drawTrack(ctx, T, view, t) {
    const th = DX.THEMES[T.theme];
    const P = trackPaths(T);
    const w = T.width, M = CB.WALL_MARGIN;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    // rào chắn + vùng đệm
    ctx.strokeStyle = th.wall; ctx.lineWidth = 2 * (w + M) + 26; ctx.stroke(P.full);
    ctx.strokeStyle = th.night ? '#666' : '#f4f4f4'; ctx.lineWidth = 2 * (w + M) + 18; ctx.stroke(P.full);
    ctx.strokeStyle = th.night ? '#e0b020' : '#d23a2a'; ctx.lineCap = 'butt';
    ctx.setLineDash([16, 16]); ctx.stroke(P.full); ctx.setLineDash([]); ctx.lineCap = 'round';
    ctx.strokeStyle = th.runoff; ctx.lineWidth = 2 * (w + M); ctx.stroke(P.full);
    // viền trắng mép đường
    ctx.strokeStyle = '#f2f2f2'; ctx.lineWidth = 2 * w + 6; ctx.stroke(P.full);
    // vỉa đỏ trắng ở khúc cua
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2 * w + 18; ctx.lineCap = 'butt'; ctx.stroke(P.curbs);
    ctx.strokeStyle = th.curb; ctx.setLineDash([20, 20]); ctx.stroke(P.curbs); ctx.setLineDash([]);
    ctx.lineCap = 'round';
    // mặt đường
    ctx.strokeStyle = th.road; ctx.lineWidth = 2 * w; ctx.stroke(P.full);
    ctx.strokeStyle = 'rgba(255,255,255,0.035)'; ctx.lineWidth = w; ctx.stroke(P.full);
    // vạch giữa
    ctx.strokeStyle = rgba(th.line, 0.55); ctx.lineWidth = 4; ctx.setLineDash([34, 46]); ctx.stroke(P.full); ctx.setLineDash([]);

    // vạch xuất phát (ô cờ)
    const p0 = T.pts[0];
    ctx.save();
    ctx.translate(p0.x, p0.y);
    ctx.rotate(Math.atan2(p0.ty, p0.tx));
    const sq = 10, n = Math.ceil((2 * w) / sq);
    for (let i = 0; i < n; i++) for (let j = 0; j < 2; j++) {
      ctx.fillStyle = (i + j) % 2 ? '#111' : '#fff';
      ctx.fillRect(j * sq - sq, -w + i * sq, sq, Math.min(sq, w - (-w + i * sq)));
    }
    // ô xuất phát trên lưới
    ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2;
    for (let row = 0; row < 4; row++) for (let col = 0; col < 2; col++) {
      const x = -50 - row * 60 - (col ? 25 : 0) - 8, y = (col ? -1 : 1) * w * 0.38;
      ctx.beginPath(); ctx.moveTo(x + 26, y - 14); ctx.lineTo(x, y - 14); ctx.lineTo(x, y + 14); ctx.lineTo(x + 26, y + 14); ctx.stroke();
    }
    ctx.restore();
  }

  function drawObjects(ctx, race, view, t) {
    const T = race.track;
    T.objects.forEach((o, k) => {
      if (Math.abs(o.x - view.x) > view.r + 60 || Math.abs(o.y - view.y) > view.r + 60) return;
      ctx.save();
      ctx.translate(o.x, o.y);
      switch (o.type) {
        case 'coin': {
          if (race.coinsTaken.has(k)) break;
          const sx = Math.abs(Math.cos(t * 4 + o.idx));
          ctx.scale(0.3 + 0.7 * sx, 1);
          ctx.fillStyle = '#b8860b'; ctx.beginPath(); ctx.arc(1, 1, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = '#fff3a0'; ctx.beginPath(); ctx.arc(-3, -3, 3.5, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'boost': {
          ctx.rotate(o.ang);
          ctx.fillStyle = 'rgba(255,140,0,0.9)';
          rrect(ctx, -30, -22, 60, 44, 6); ctx.fill();
          const ph = (t * 3) % 1;
          for (let k2 = 0; k2 < 3; k2++) {
            const x = -20 + k2 * 16 + ph * 6;
            ctx.fillStyle = k2 === Math.floor(t * 6) % 3 ? '#fff' : '#ffe066';
            ctx.beginPath(); ctx.moveTo(x, -14); ctx.lineTo(x + 10, 0); ctx.lineTo(x, 14); ctx.lineTo(x - 5, 14); ctx.lineTo(x + 5, 0); ctx.lineTo(x - 5, -14); ctx.fill();
          }
          break;
        }
        case 'oil': {
          ctx.rotate(o.ang);
          ctx.fillStyle = 'rgba(10,10,14,0.85)';
          blob(ctx, o.r, o.seed);
          ctx.fillStyle = 'rgba(120,90,255,0.25)'; ctx.beginPath(); ctx.ellipse(-o.r * 0.2, -o.r * 0.2, o.r * 0.5, o.r * 0.2, 0.5, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = 'rgba(80,255,200,0.18)'; ctx.beginPath(); ctx.ellipse(o.r * 0.2, o.r * 0.1, o.r * 0.4, o.r * 0.15, -0.3, 0, Math.PI * 2); ctx.fill();
          break;
        }
        case 'sand': {
          ctx.rotate(o.ang);
          ctx.fillStyle = 'rgba(226,180,110,0.9)'; blob(ctx, o.r, o.seed);
          ctx.fillStyle = 'rgba(190,140,80,0.6)';
          for (let k2 = 0; k2 < 10; k2++) ctx.fillRect(Math.sin(k2 * 7.3) * o.r * 0.6, Math.cos(k2 * 3.1) * o.r * 0.5, 3, 2);
          break;
        }
        case 'ice': {
          ctx.rotate(o.ang);
          ctx.fillStyle = 'rgba(190,235,255,0.75)'; blob(ctx, o.r, o.seed);
          ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(-o.r * 0.5, -o.r * 0.2); ctx.lineTo(o.r * 0.3, -o.r * 0.4); ctx.moveTo(-o.r * 0.2, o.r * 0.3); ctx.lineTo(o.r * 0.5, o.r * 0.1); ctx.stroke();
          break;
        }
        case 'water': {
          ctx.rotate(o.ang);
          ctx.fillStyle = 'rgba(60,130,200,0.55)'; blob(ctx, o.r, o.seed);
          ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 1.5;
          const rr = ((t * 0.8 + o.seed) % 1) * o.r * 0.7;
          ctx.beginPath(); ctx.ellipse(0, 0, rr, rr * 0.6, 0, 0, Math.PI * 2); ctx.stroke();
          break;
        }
      }
      ctx.restore();
    });
  }
  function blob(ctx, r, seed) {
    ctx.beginPath();
    for (let a = 0; a <= 16; a++) {
      const ang = (a / 16) * Math.PI * 2;
      const rr = r * (1 + 0.2 * Math.sin(a * 2.7 + seed * 40));
      ctx.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr * 0.72);
    }
    ctx.closePath(); ctx.fill();
  }

  /* =====================================================================
   * 4. HIỆU ỨNG: vệt lốp, khói, bụi, tia lửa, tuyết rơi
   * =================================================================== */
  const FX = (DX.FX = { parts: [], skids: [], snow: [] });
  FX.reset = function () { FX.parts.length = 0; FX.skids.length = 0; };
  FX.puff = function (x, y, vx, vy, col, size, life) {
    if (FX.parts.length > 400) FX.parts.shift();
    FX.parts.push({ x, y, vx, vy, col, size, life, max: life });
  };
  FX.skid = function (c, x1, y1, x2, y2) {
    if (FX.skids.length > 900) FX.skids.shift();
    FX.skids.push(x1, y1, x2, y2);
    if (FX.skids.length > 3600) FX.skids.splice(0, 4);
  };
  FX.update = function (dt) {
    for (let k = FX.parts.length - 1; k >= 0; k--) {
      const p = FX.parts[k];
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.96; p.vy *= 0.96;
      p.life -= dt;
      if (p.life <= 0) FX.parts.splice(k, 1);
    }
  };
  FX.drawSkids = function (ctx) {
    const s = FX.skids;
    if (!s.length) return;
    ctx.strokeStyle = 'rgba(20,20,20,0.28)'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k < s.length; k += 4) { ctx.moveTo(s[k], s[k + 1]); ctx.lineTo(s[k + 2], s[k + 3]); }
    ctx.stroke();
  };
  FX.drawParts = function (ctx) {
    for (const p of FX.parts) {
      const a = p.life / p.max;
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (1.6 - a * 0.6), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  };

  /* =====================================================================
   * 5. VẼ TOÀN BỘ MÀN ĐUA
   * cam: {x, y, zoom, rot}; W, H: kích thước canvas theo điểm ảnh thật
   * =================================================================== */
  R.drawRace = function (ctx, race, cam, W, H, t, opts) {
    const T = race.track;
    const th = DX.THEMES[T.theme];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.fillStyle = th.bg; ctx.fillRect(0, 0, W, H);

    // ma trận camera
    ctx.save();
    ctx.translate(W / 2, H * (cam.rot != null ? 0.62 : 0.5));
    ctx.scale(cam.zoom, cam.zoom);
    if (cam.rot != null) ctx.rotate(cam.rot);
    ctx.translate(-cam.x, -cam.y);
    const view = { x: cam.x, y: cam.y, r: Math.hypot(W, H) / cam.zoom * 0.62 };

    // nền có hoạ tiết
    ctx.fillStyle = groundPattern(ctx, T.theme);
    ctx.fillRect(view.x - view.r, view.y - view.r, view.r * 2, view.r * 2);

    // hồ nước nằm dưới đường
    for (const d of T.deco) if (d.type === 'pond' && Math.abs(d.x - view.x) < view.r + d.s * 1.3 && Math.abs(d.y - view.y) < view.r + d.s * 1.3) drawDeco(ctx, d, t, th.night);

    drawTrack(ctx, T, view, t);
    FX.drawSkids(ctx);
    drawObjects(ctx, race, view, t);

    // xe (xe người chơi vẽ sau cùng để luôn nổi)
    const cars = race.cars.slice().sort((a, b) => (a.isPlayer ? 1 : 0) - (b.isPlayer ? 1 : 0));
    for (const c of cars) {
      if (Math.abs(c.x - view.x) > view.r + 60 || Math.abs(c.y - view.y) > view.r + 60) continue;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(c.h);
      drawCar(ctx, c.def.shape, c.color, { steer: c.steerVis, brake: c.braking, nitro: c.nitroOn });
      ctx.restore();
      // tên tay đua phía trên xe (khi gần người chơi)
      if (!c.isPlayer && opts && opts.names) {
        ctx.save();
        ctx.translate(c.x, c.y);
        if (cam.rot != null) ctx.rotate(-cam.rot);
        ctx.scale(1 / cam.zoom, 1 / cam.zoom);
        ctx.font = '600 11px system-ui, sans-serif'; ctx.textAlign = 'center';
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(c.name, 1, -28 * cam.zoom + 1);
        ctx.fillStyle = '#fff'; ctx.fillText(c.name, 0, -28 * cam.zoom);
        ctx.restore();
      }
    }
    FX.drawParts(ctx);

    // đồ trang trí (vẽ sau xe để tán cây có thể che bóng)
    for (const d of T.deco) {
      if (d.type === 'pond') continue;
      if (Math.abs(d.x - view.x) > view.r + 60 || Math.abs(d.y - view.y) > view.r + 60) continue;
      drawDeco(ctx, d, t, th.night);
    }

    // ánh sáng ban đêm
    if (th.night) {
      ctx.globalCompositeOperation = 'lighter';
      for (const d of T.deco) {
        if (d.type !== 'lamp') continue;
        if (Math.abs(d.x - view.x) > view.r + 120 || Math.abs(d.y - view.y) > view.r + 120) continue;
        const g = ctx.createRadialGradient(d.x, d.y, 2, d.x, d.y, 110);
        g.addColorStop(0, 'rgba(255,210,120,0.35)'); g.addColorStop(1, 'rgba(255,210,120,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(d.x, d.y, 110, 0, Math.PI * 2); ctx.fill();
      }
      for (const c of race.cars) {
        if (Math.abs(c.x - view.x) > view.r + 200 || Math.abs(c.y - view.y) > view.r + 200) continue;
        ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.h); drawHeadlight(ctx, c.def.shape); ctx.restore();
      }
      ctx.globalCompositeOperation = 'source-over';
    }
    ctx.restore();

    // tuyết rơi (toạ độ màn hình)
    if (th.snow) {
      if (FX.snow.length < 90) for (let k = 0; k < 90; k++) FX.snow.push({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2.5, v: 0.05 + Math.random() * 0.08 });
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const f of FX.snow) {
        f.y += f.v * 0.016; f.x += Math.sin(t + f.s * 3) * 0.0006;
        if (f.y > 1) { f.y = 0; f.x = Math.random(); }
        ctx.beginPath(); ctx.arc(f.x * W, f.y * H, f.s * (W / 900 + 0.6), 0, Math.PI * 2); ctx.fill();
      }
    }
    if (th.night) {
      // làm tối nhẹ các góc màn hình
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, 'rgba(0,0,20,0)'); g.addColorStop(1, 'rgba(0,0,20,0.45)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
  };

  /* Đường gợi ý: chấm màu phía trước xe (xanh = giữ ga, vàng = nhả ga, đỏ = phanh) */
  R.drawHint = function (ctx, race, cam, W, H) {
    const c = race.player, T = race.track;
    if (!c || c.finished) return;
    ctx.save();
    ctx.translate(W / 2, H * (cam.rot != null ? 0.62 : 0.5));
    ctx.scale(cam.zoom, cam.zoom);
    if (cam.rot != null) ctx.rotate(cam.rot);
    ctx.translate(-cam.x, -cam.y);
    const st = c.stats;
    const sp = c.speed;
    for (let j = 6; j < 46; j += 3) {
      const idx = (c.idx + j) % T.N;
      const p = T.pts[idx];
      // tốc độ an toàn tại điểm này, cộng quãng phanh
      let need = 1e9;
      for (let k = j; k < j + 40; k += 2) {
        const q = T.pts[(c.idx + k) % T.N];
        const vc = DX.cornerSpeed(q.rad + T.width * 0.45, st.steer);
        need = Math.min(need, Math.sqrt(vc * vc + 2 * CB.BRAKE * 0.7 * (k - j) * T.SP));
      }
      const col = sp > need + 40 ? '#ff3b30' : sp > need - 10 ? '#ffcc00' : '#34c759';
      ctx.globalAlpha = 0.55 * (1 - j / 50);
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(p.x + p.nx * p.line, p.y + p.ny * p.line, 6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  };

  /* =====================================================================
   * 6. BẢN ĐỒ NHỎ & ẢNH XEM TRƯỚC ĐƯỜNG ĐUA
   * =================================================================== */
  R.drawTrackShape = function (ctx, T, x, y, w, h, opts) {
    opts = opts || {};
    const b = T.bounds;
    const sc = Math.min(w / (b.maxX - b.minX), h / (b.maxY - b.minY)) * 0.86;
    const ox = x + w / 2 - ((b.minX + b.maxX) / 2) * sc;
    const oy = y + h / 2 - ((b.minY + b.maxY) / 2) * sc;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.beginPath();
    for (let k = 0; k < T.N; k += 3) {
      const p = T.pts[k];
      if (k === 0) ctx.moveTo(ox + p.x * sc, oy + p.y * sc); else ctx.lineTo(ox + p.x * sc, oy + p.y * sc);
    }
    ctx.closePath();
    ctx.strokeStyle = opts.edge || 'rgba(0,0,0,0.5)'; ctx.lineWidth = (opts.lw || 4) + 3; ctx.stroke();
    ctx.strokeStyle = opts.col || '#fff'; ctx.lineWidth = opts.lw || 4; ctx.stroke();
    // vạch xuất phát
    const p0 = T.pts[0];
    ctx.fillStyle = '#ff3b30';
    ctx.beginPath(); ctx.arc(ox + p0.x * sc, oy + p0.y * sc, (opts.lw || 4) * 0.9, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    return { sc, ox, oy };
  };

  R.drawMinimap = function (ctx, race, x, y, size) {
    const T = race.track;
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    rrect(ctx, x, y, size, size, 10); ctx.fill();
    const m = R.drawTrackShape(ctx, T, x, y, size, size, { lw: Math.max(2, size / 45), col: 'rgba(255,255,255,0.85)' });
    for (const c of race.cars) {
      if (c.isPlayer) continue;
      ctx.fillStyle = c.color; ctx.strokeStyle = '#000'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(m.ox + c.x * m.sc, m.oy + c.y * m.sc, size / 40 + 1.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    const p = race.player;
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#ff3b30'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(m.ox + p.x * m.sc, m.oy + p.y * m.sc, size / 28 + 2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  };

  /* =====================================================================
   * 7. HUD (đơn vị: điểm ảnh CSS, đã nhân tỉ lệ dpr bên ngoài)
   * =================================================================== */
  function fmtTime(s) {
    if (!isFinite(s)) return '--:--.-';
    const m = Math.floor(s / 60), r = s - m * 60;
    return m + ':' + (r < 10 ? '0' : '') + r.toFixed(1);
  }
  R.fmtTime = fmtTime;

  function textOut(ctx, s, x, y, fill, stroke, lw) {
    ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke || 'rgba(0,0,0,0.65)'; ctx.lineJoin = 'round';
    ctx.strokeText(s, x, y); ctx.fillStyle = fill || '#fff'; ctx.fillText(s, x, y);
  }

  R.drawHUD = function (ctx, race, W, H, ui) {
    const p = race.player;
    const sc = ui.scale;
    ctx.save();
    ctx.scale(sc, sc);
    const w = W / sc, h = H / sc;
    const pad = 12 + (ui.safeTop || 0);
    ctx.textBaseline = 'top';
    // Hạng / vòng
    ctx.textAlign = 'left';
    if (race.mode === 'race') {
      ctx.font = '900 38px system-ui, sans-serif';
      textOut(ctx, String(p.place), 14, pad, p.place === 1 ? '#ffd23f' : '#fff');
      const pw = ctx.measureText(String(p.place)).width;
      ctx.font = '800 18px system-ui, sans-serif';
      textOut(ctx, '/' + race.cars.length, 16 + pw, pad + 16);
    } else {
      ctx.font = '800 20px system-ui, sans-serif';
      textOut(ctx, 'Tính giờ', 14, pad + 6, '#9fe0ff');
    }
    ctx.font = '800 16px system-ui, sans-serif';
    const lap = Math.min(race.laps, Math.max(1, p.lapCount + 1));
    textOut(ctx, 'Vòng ' + lap + '/' + race.laps, 14, pad + 44);
    ctx.font = '600 14px system-ui, sans-serif';
    textOut(ctx, fmtTime(race.time), 14, pad + 64, '#dfe');

    // Bản đồ nhỏ (góc phải, dưới nút tạm dừng)
    const ms = Math.min(130, Math.max(84, Math.min(w, h) * 0.24));
    R.drawMinimap(ctx, race, w - ms - 12, pad + 44, ms);

    // Đồng hồ tốc độ + thanh nitro (giữa dưới)
    const kmh = Math.round(p.speed * 0.42);
    // điện thoại dọc: đưa đồng hồ lên trên cụm nút cảm ứng
    const cx = w / 2, by = h - (ui.touch ? (w < 560 ? 190 : 22) : 18);
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.font = '900 30px system-ui, sans-serif';
    textOut(ctx, String(kmh), cx, by - 16);
    ctx.font = '700 11px system-ui, sans-serif';
    textOut(ctx, 'km/h', cx, by - 3, '#cde', null, 3);
    const nb = Math.min(150, w * 0.26);
    const fr = p.nitro / p.stats.nitroCap;
    ctx.fillStyle = 'rgba(0,0,0,0.5)'; rrect(ctx, cx - nb / 2, by + 2, nb, 9, 4.5); ctx.fill();
    const ng = ctx.createLinearGradient(cx - nb / 2, 0, cx + nb / 2, 0);
    ng.addColorStop(0, '#3a7bff'); ng.addColorStop(1, '#7af0ff');
    ctx.fillStyle = ng; rrect(ctx, cx - nb / 2 + 1, by + 3, Math.max(0, (nb - 2) * fr), 7, 3.5); ctx.fill();
    if (fr >= 0.99 || p.nitroOn) { ctx.font = '800 10px system-ui'; textOut(ctx, p.nitroOn ? 'NITRO!' : 'NITRO ĐẦY', cx, by + 24, '#7af0ff', null, 3); }

    // Thông báo giữa màn hình
    ctx.textBaseline = 'middle';
    if (race.state === 'countdown') {
      const n = Math.ceil(race.countdown);
      ctx.font = '900 90px system-ui, sans-serif';
      textOut(ctx, String(n), cx, h * 0.38, '#ffd23f', null, 8);
    }
    if (ui.msg && ui.msgT > 0) {
      ctx.globalAlpha = Math.min(1, ui.msgT * 2);
      ctx.font = '900 ' + (ui.msgBig ? 56 : 30) + 'px system-ui, sans-serif';
      textOut(ctx, ui.msg, cx, h * 0.3, ui.msgCol || '#fff', null, 6);
      ctx.globalAlpha = 1;
    }
    if (p.wrong && race.state === 'race') {
      ctx.font = '900 28px system-ui, sans-serif';
      textOut(ctx, '⟲ Ngược chiều!', cx, h * 0.42, '#ff5a4a', null, 6);
    }
    ctx.restore();
  };
})(typeof window !== 'undefined' ? window : globalThis);
