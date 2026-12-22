/* =========================================================
   THỢ MỎ ĐÀO SÂU — VẼ NHÂN VẬT, QUÁI, TRÙM, ĐÁ QUÝ (Canvas 2D)
   Mọi hàm vẽ quanh gốc toạ độ (0,0); s = số điểm ảnh cho 1 ô.
   Phong cách chibi "giả 3D": tô gradient tròn, điểm sáng, viền tối, bóng đổ.
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM;
  const TAU = Math.PI * 2;

  /* ---------- công cụ vẽ ---------- */
  // Hình cầu bóng bẩy: sáng ở góc trên-trái, tối ở dưới-phải
  function ball(ctx, x, y, r, c1, c2, ry) {
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r * 1.05);
    g.addColorStop(0, lighten(c1, 0.45)); g.addColorStop(0.45, c1); g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.ellipse(x, y, r, ry || r, 0, 0, TAU); ctx.fill();
  }
  function outline(ctx, w) { ctx.lineWidth = w; ctx.strokeStyle = 'rgba(20,12,30,0.55)'; ctx.stroke(); }
  function hex(c) { const n = parseInt(c.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
  function lighten(c, k) { if (c[0] !== '#') return c; const [r, g, b] = hex(c); return `rgb(${r + (255 - r) * k | 0},${g + (255 - g) * k | 0},${b + (255 - b) * k | 0})`; }
  function darken(c, k) { if (c[0] !== '#') return c; const [r, g, b] = hex(c); return `rgb(${r * (1 - k) | 0},${g * (1 - k) | 0},${b * (1 - k) | 0})`; }
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  function shine(ctx, x, y, rx, ry, a) {
    ctx.fillStyle = `rgba(255,255,255,${a || 0.55})`;
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, -0.5, 0, TAU); ctx.fill();
  }
  // Mắt to dễ thương (chớp mắt theo thời gian)
  function eye(ctx, x, y, r, t, look) {
    const blink = (Math.sin(t * 1.7 + x) > 0.985) ? 0.15 : 1;
    ctx.fillStyle = '#1b1030';
    ctx.beginPath(); ctx.ellipse(x + (look || 0) * r * 0.2, y, r * 0.78, r * blink, 0, 0, TAU); ctx.fill();
    if (blink > 0.5) {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(x - r * 0.25 + (look || 0) * r * 0.2, y - r * 0.35, r * 0.32, 0, TAU); ctx.fill();
      ctx.beginPath(); ctx.arc(x + r * 0.25 + (look || 0) * r * 0.2, y + r * 0.3, r * 0.14, 0, TAU); ctx.fill();
    }
  }
  function blush(ctx, x, y, r) { ctx.fillStyle = 'rgba(255,110,140,0.45)'; ctx.beginPath(); ctx.ellipse(x, y, r, r * 0.6, 0, 0, TAU); ctx.fill(); }
  function shadow(ctx, x, y, rx, a) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, rx);
    g.addColorStop(0, `rgba(0,0,0,${a || 0.35})`); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(x, y, rx, rx * 0.32, 0, 0, TAU); ctx.fill();
  }

  /* ---------- ĐÁ QUÝ / KHOÁNG ---------- */
  function gem(ctx, k, s, t) {
    const m = TM.MINERALS[k];
    const r = s * 0.34;
    ctx.save();
    if (m.shape === 'lump') {
      // cục quặng tròn có mấu
      ctx.beginPath();
      for (let i = 0; i < 7; i++) {
        const a = i / 7 * TAU, rad = r * (0.8 + 0.25 * Math.sin(i * 2.3 + k));
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad * 0.85);
      }
      ctx.closePath();
      const g = ctx.createRadialGradient(-r * 0.3, -r * 0.35, 0, 0, 0, r * 1.1);
      g.addColorStop(0, lighten(m.c1, 0.5)); g.addColorStop(0.5, m.c1); g.addColorStop(1, m.c2);
      ctx.fillStyle = g; ctx.fill(); outline(ctx, s * 0.03);
      shine(ctx, -r * 0.3, -r * 0.35, r * 0.25, r * 0.13, 0.7);
    } else if (m.shape === 'gem' || m.shape === 'rainbow') {
      // đá cắt giác: mặt trên phẳng, nhiều mặt
      const w = r * 1.05, h = r * 0.95;
      const fill = m.shape === 'rainbow' ? (() => { const g = ctx.createLinearGradient(-w, -h, w, h); ['#ff6b8b', '#ffd23f', '#5dffa0', '#40c8ff', '#b06cff'].forEach((c, i) => g.addColorStop(i / 4, c)); return g; })() : null;
      ctx.beginPath(); ctx.moveTo(-w * 0.55, -h * 0.6); ctx.lineTo(w * 0.55, -h * 0.6); ctx.lineTo(w, -h * 0.1); ctx.lineTo(0, h); ctx.lineTo(-w, -h * 0.1); ctx.closePath();
      if (fill) ctx.fillStyle = fill; else { const g = ctx.createLinearGradient(0, -h, 0, h); g.addColorStop(0, lighten(m.c1, 0.3)); g.addColorStop(1, m.c2); ctx.fillStyle = g; }
      ctx.fill(); outline(ctx, s * 0.03);
      // mặt cắt
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.beginPath(); ctx.moveTo(-w * 0.55, -h * 0.6); ctx.lineTo(w * 0.55, -h * 0.6); ctx.lineTo(w * 0.3, -h * 0.1); ctx.lineTo(-w * 0.3, -h * 0.1); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.beginPath(); ctx.moveTo(w * 0.3, -h * 0.1); ctx.lineTo(w, -h * 0.1); ctx.lineTo(0, h); ctx.closePath(); ctx.fill();
      shine(ctx, -w * 0.3, -h * 0.4, r * 0.18, r * 0.08, 0.9);
    } else if (m.shape === 'crystal') {
      // cụm tinh thể nhọn
      const cols = [[-0.45, 0.8, -0.25], [0.05, 1.15, 0], [0.45, 0.75, 0.3]];
      for (const [ox, hh, rot] of cols) {
        ctx.save(); ctx.translate(ox * r, r * 0.55); ctx.rotate(rot);
        const w = r * 0.32, h = r * hh * 1.5;
        ctx.beginPath(); ctx.moveTo(-w, 0); ctx.lineTo(-w, -h * 0.7); ctx.lineTo(0, -h); ctx.lineTo(w, -h * 0.7); ctx.lineTo(w, 0); ctx.closePath();
        const g = ctx.createLinearGradient(-w, 0, w, 0); g.addColorStop(0, lighten(m.c1, 0.4)); g.addColorStop(0.5, m.c1); g.addColorStop(1, m.c2);
        ctx.fillStyle = g; ctx.fill(); outline(ctx, s * 0.025);
        ctx.fillStyle = 'rgba(255,255,255,0.45)'; ctx.fillRect(-w * 0.6, -h * 0.65, w * 0.35, h * 0.55);
        ctx.restore();
      }
    } else if (m.shape === 'shell') {
      // hoá thạch ốc xoắn
      ball(ctx, 0, 0, r * 0.95, m.c1, m.c2);
      ctx.strokeStyle = darken(m.c2, 0.2); ctx.lineWidth = s * 0.035;
      ctx.beginPath();
      for (let a = 0; a < TAU * 2.2; a += 0.2) { const rad = r * 0.08 + a * r * 0.06; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 0, r * 0.95, 0, TAU); outline(ctx, s * 0.03);
    } else if (m.shape === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.48 : r * 1.05; ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
      ctx.closePath();
      const g = ctx.createRadialGradient(-r * 0.2, -r * 0.3, 0, 0, 0, r); g.addColorStop(0, '#fff'); g.addColorStop(0.4, m.c1); g.addColorStop(1, m.c2);
      ctx.fillStyle = g; ctx.fill(); outline(ctx, s * 0.03);
    }
    ctx.restore();
  }

  /* ---------- XE KHOAN + BÉ CHIBI ---------- */
  // o: {face, fdown, costume, t, spin, fly, hurt, dig, shield}
  function car(ctx, s, o) {
    const c = TM.COSTUMES.find(c => c.key === o.costume) || TM.COSTUMES[0];
    const t = o.t || 0, f = o.face || 1;
    const bob = Math.sin(t * 4) * s * 0.015;
    ctx.save();
    if (o.hurt) ctx.globalAlpha = (Math.floor(t * 20) % 2) ? 0.45 : 1;
    // cánh quạt khi bay
    if (o.fly) {
      ctx.save(); ctx.translate(0, -s * 0.62 + bob);
      ctx.fillStyle = '#6b7280'; ctx.fillRect(-s * 0.025, 0, s * 0.05, s * 0.14);
      const w = Math.abs(Math.cos(t * 30)) * s * 0.42 + s * 0.05;
      ctx.fillStyle = 'rgba(220,230,255,0.85)';
      ctx.beginPath(); ctx.ellipse(0, 0, w, s * 0.045, 0, 0, TAU); ctx.fill(); outline(ctx, s * 0.015);
      ball(ctx, 0, 0, s * 0.05, '#ffcc33', '#c08000');
      ctx.restore();
    }
    // mũi khoan
    const spin = o.spin || 0;
    ctx.save();
    if (o.fdown) { ctx.translate(0, s * 0.36); ctx.rotate(Math.PI / 2); }
    else { ctx.translate(f * s * 0.36, s * 0.08); if (f < 0) ctx.scale(-1, 1); }
    drill(ctx, s, spin);
    ctx.restore();
    // xích bánh
    ctx.save(); ctx.translate(0, s * 0.28);
    rr(ctx, -s * 0.38, -s * 0.09, s * 0.76, s * 0.2, s * 0.1);
    const tg = ctx.createLinearGradient(0, -s * 0.09, 0, s * 0.11); tg.addColorStop(0, '#5b5f6e'); tg.addColorStop(1, '#24262e');
    ctx.fillStyle = tg; ctx.fill(); outline(ctx, s * 0.02);
    for (let i = 0; i < 4; i++) {
      const wx = -s * 0.27 + i * s * 0.18;
      ball(ctx, wx, s * 0.01, s * 0.065, '#c9ced8', '#5a5f6b');
      ctx.strokeStyle = '#3b3f4a'; ctx.lineWidth = s * 0.015;
      const a = spin * 0.5 + i;
      ctx.beginPath(); ctx.moveTo(wx + Math.cos(a) * s * 0.05, s * 0.01 + Math.sin(a) * s * 0.05); ctx.lineTo(wx - Math.cos(a) * s * 0.05, s * 0.01 - Math.sin(a) * s * 0.05); ctx.stroke();
    }
    ctx.restore();
    // thân xe
    ctx.save(); ctx.translate(0, bob);
    rr(ctx, -s * 0.36, -s * 0.12, s * 0.72, s * 0.36, s * 0.13);
    const bg = ctx.createLinearGradient(0, -s * 0.12, 0, s * 0.24); bg.addColorStop(0, lighten(c.car, 0.35)); bg.addColorStop(0.5, c.car); bg.addColorStop(1, c.car2);
    ctx.fillStyle = bg; ctx.fill(); outline(ctx, s * 0.025);
    ctx.fillStyle = 'rgba(255,255,255,0.35)'; rr(ctx, -s * 0.3, -s * 0.09, s * 0.5, s * 0.06, s * 0.03); ctx.fill();
    // đèn pha
    ball(ctx, f * s * 0.3, s * 0.02, s * 0.06, '#fff8c0', '#e0a800');
    // ống xả
    ctx.fillStyle = '#7a7f8c'; rr(ctx, -f * s * 0.42 - s * 0.04, -s * 0.02, s * 0.08, s * 0.08, s * 0.02); ctx.fill();
    // ngôi sao trang trí
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    star5(ctx, -f * s * 0.12, s * 0.09, s * 0.055);
    ctx.restore();
    // kính buồng lái (phía sau) + bé
    ctx.save(); ctx.translate(0, -s * 0.22 + bob);
    kid(ctx, s, c, t, f);
    // vòm kính
    ctx.beginPath(); ctx.arc(0, s * 0.05, s * 0.31, Math.PI, 0); ctx.closePath();
    const gl = ctx.createLinearGradient(-s * 0.3, -s * 0.25, s * 0.3, s * 0.05);
    gl.addColorStop(0, 'rgba(200,235,255,0.35)'); gl.addColorStop(1, 'rgba(120,180,255,0.12)');
    ctx.fillStyle = gl; ctx.fill(); ctx.lineWidth = s * 0.02; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath(); ctx.ellipse(-s * 0.15, -s * 0.12, s * 0.06, s * 0.025, -0.8, 0, TAU); ctx.fill();
    ctx.restore();
    // khiên bong bóng
    if (o.shield) {
      const g = ctx.createRadialGradient(-s * 0.2, -s * 0.25, s * 0.1, 0, 0, s * 0.7);
      g.addColorStop(0, 'rgba(255,255,255,0.35)'); g.addColorStop(0.7, 'rgba(140,220,255,0.12)'); g.addColorStop(1, 'rgba(140,200,255,0.5)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -s * 0.05, s * 0.7, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }
  function star5(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rad = i % 2 ? r * 0.45 : r; ctx.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); }
    ctx.closePath(); ctx.fill();
  }
  function drill(ctx, s, spin) {
    const L = s * 0.34, H = s * 0.2;
    ctx.beginPath(); ctx.moveTo(0, -H); ctx.lineTo(L, 0); ctx.lineTo(0, H); ctx.closePath();
    const g = ctx.createLinearGradient(0, -H, 0, H); g.addColorStop(0, '#f2f4f8'); g.addColorStop(0.45, '#aab2c0'); g.addColorStop(1, '#565d6b');
    ctx.fillStyle = g; ctx.fill(); outline(ctx, s * 0.02);
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(60,64,80,0.55)'; ctx.lineWidth = s * 0.03;
    const off = (spin * 0.08) % 1;
    for (let i = -1; i < 5; i++) {
      const x = (i + off) * L * 0.25;
      ctx.beginPath(); ctx.moveTo(x, -H); ctx.lineTo(x + L * 0.18, H); ctx.stroke();
    }
    ctx.restore();
    // vòng gắn
    rr(ctx, -s * 0.05, -H * 1.05, s * 0.07, H * 2.1, s * 0.02);
    ctx.fillStyle = '#ffcc33'; ctx.fill(); outline(ctx, s * 0.015);
  }
  function kid(ctx, s, c, t, f) {
    const hr = s * 0.2;
    // thân (áo)
    ball(ctx, 0, s * 0.1, s * 0.14, c.suit, darken(c.suit, 0.35), s * 0.1);
    // đầu
    ball(ctx, 0, -s * 0.06, hr, c.skin, darken(c.skin, 0.2));
    ctx.beginPath(); ctx.arc(0, -s * 0.06, hr, 0, TAU); outline(ctx, s * 0.018);
    // tóc mái
    ctx.fillStyle = c.hair;
    ctx.beginPath(); ctx.ellipse(-s * 0.04 * f, -s * 0.13, hr * 0.9, hr * 0.35, 0, Math.PI, TAU); ctx.fill();
    // mũ bảo hộ
    ctx.beginPath(); ctx.arc(0, -s * 0.1, hr * 1.06, Math.PI * 1.02, Math.PI * 1.98); ctx.closePath();
    const hg = ctx.createLinearGradient(0, -s * 0.32, 0, -s * 0.1); hg.addColorStop(0, lighten(c.helmet, 0.5)); hg.addColorStop(1, darken(c.helmet, 0.15));
    ctx.fillStyle = hg; ctx.fill(); outline(ctx, s * 0.018);
    ctx.fillStyle = darken(c.helmet, 0.2); rr(ctx, -hr * 1.15, -s * 0.12, hr * 2.3, s * 0.035, s * 0.015); ctx.fill();
    // đèn trên mũ
    ball(ctx, f * s * 0.02, -s * 0.27, s * 0.045, '#fffbd0', '#ffb300');
    // tai/đồ trang trí theo trang phục
    if (c.ears === 'bunny') {
      for (const sx of [-1, 1]) { ctx.save(); ctx.translate(sx * s * 0.09, -s * 0.3); ctx.rotate(sx * 0.25); ball(ctx, 0, -s * 0.08, s * 0.045, c.helmet, darken(c.helmet, 0.3), s * 0.11); ctx.fillStyle = '#ffd1e8'; ctx.beginPath(); ctx.ellipse(0, -s * 0.08, s * 0.02, s * 0.07, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    } else if (c.ears === 'dino') {
      ctx.fillStyle = '#ffe07a';
      for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * s * 0.07 - s * 0.035, -s * 0.3 + Math.abs(i) * s * 0.02); ctx.lineTo(i * s * 0.07, -s * 0.38 + Math.abs(i) * s * 0.03); ctx.lineTo(i * s * 0.07 + s * 0.035, -s * 0.3 + Math.abs(i) * s * 0.02); ctx.fill(); }
    } else if (c.ears === 'antenna') {
      ctx.strokeStyle = '#c7cfe0'; ctx.lineWidth = s * 0.015;
      ctx.beginPath(); ctx.moveTo(-s * 0.08, -s * 0.28); ctx.lineTo(-s * 0.13, -s * 0.38); ctx.stroke();
      ball(ctx, -s * 0.13, -s * 0.39, s * 0.025, '#ff6b8b', '#c0204a');
    }
    // mặt
    eye(ctx, -s * 0.07 + f * s * 0.02, -s * 0.04, s * 0.042, t, f);
    eye(ctx, s * 0.07 + f * s * 0.02, -s * 0.04, s * 0.042, t + 0.3, f);
    blush(ctx, -s * 0.12, s * 0.02, s * 0.03); blush(ctx, s * 0.12, s * 0.02, s * 0.03);
    ctx.strokeStyle = '#7a2a2a'; ctx.lineWidth = s * 0.015; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(f * s * 0.02, s * 0.02, s * 0.03, 0.2, Math.PI - 0.2); ctx.stroke();
  }

  /* ---------- QUÁI VẬT NHỎ ---------- */
  function monster(ctx, m, s, t) {
    const d = TM.MONSTERS[m.type];
    const f = m.face || 1;
    ctx.save();
    if (m.flash > 0) ctx.filter = 'brightness(2.2)';
    ctx.scale(f, 1);
    const tt = t + (m.hx || 0);
    if (m.type === 'worm') {
      for (let i = 3; i >= 0; i--) {
        const x = -i * s * 0.17, y = Math.sin(tt * 6 + i) * s * 0.05 + s * 0.12;
        ball(ctx, x, y, s * (0.2 - i * 0.02), d.color, d.color2);
        ctx.beginPath(); ctx.arc(x, y, s * (0.2 - i * 0.02), 0, TAU); outline(ctx, s * 0.02);
      }
      eye(ctx, s * 0.02, s * 0.05, s * 0.05, tt); eye(ctx, s * 0.12, s * 0.05, s * 0.05, tt + 1);
      blush(ctx, s * 0.12, s * 0.16, s * 0.03);
    } else if (m.type === 'bat') {
      const fl = Math.sin(tt * 14) * 0.6;
      for (const sx of [-1, 1]) {
        ctx.save(); ctx.scale(sx, 1); ctx.rotate(fl * 0.5);
        ctx.beginPath(); ctx.moveTo(s * 0.1, 0); ctx.quadraticCurveTo(s * 0.35, -s * 0.3, s * 0.5, -s * 0.05);
        ctx.quadraticCurveTo(s * 0.4, 0, s * 0.42, s * 0.08); ctx.quadraticCurveTo(s * 0.3, s * 0.02, s * 0.25, s * 0.12); ctx.closePath();
        ctx.fillStyle = d.color2; ctx.fill(); outline(ctx, s * 0.02); ctx.restore();
      }
      ball(ctx, 0, 0, s * 0.22, d.color, d.color2);
      ctx.beginPath(); ctx.arc(0, 0, s * 0.22, 0, TAU); outline(ctx, s * 0.02);
      ctx.fillStyle = d.color2; ctx.beginPath(); ctx.moveTo(-s * 0.15, -s * 0.15); ctx.lineTo(-s * 0.1, -s * 0.3); ctx.lineTo(-s * 0.03, -s * 0.18); ctx.fill();
      ctx.beginPath(); ctx.moveTo(s * 0.15, -s * 0.15); ctx.lineTo(s * 0.1, -s * 0.3); ctx.lineTo(s * 0.03, -s * 0.18); ctx.fill();
      eye(ctx, -s * 0.07, -s * 0.02, s * 0.05, tt); eye(ctx, s * 0.07, -s * 0.02, s * 0.05, tt + 1);
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-s * 0.04, s * 0.08); ctx.lineTo(-s * 0.02, s * 0.13); ctx.lineTo(0, s * 0.08); ctx.fill();
    } else if (m.type === 'spider' || m.type === 'firebug') {
      const leg = Math.sin(tt * 12);
      ctx.strokeStyle = d.color2; ctx.lineWidth = s * 0.05; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) {
        const bx = sx * s * 0.12 + (i - 1) * s * 0.06, a = leg * (i % 2 ? 1 : -1) * 0.3;
        ctx.beginPath(); ctx.moveTo(bx, s * 0.12); ctx.lineTo(bx + sx * s * 0.18, s * 0.08 + a * s * 0.1); ctx.lineTo(bx + sx * s * 0.25, s * 0.32); ctx.stroke();
      }
      if (m.type === 'spider') {
        ball(ctx, -s * 0.12, s * 0.06, s * 0.22, d.color, d.color2);
        ctx.fillStyle = 'rgba(255,255,255,0.5)';
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-s * 0.2 + i * s * 0.08, -s * 0.05); ctx.lineTo(-s * 0.17 + i * s * 0.08, -s * 0.2); ctx.lineTo(-s * 0.14 + i * s * 0.08, -s * 0.05); ctx.fill(); }
        ball(ctx, s * 0.12, s * 0.1, s * 0.15, lighten(d.color, 0.2), d.color2);
      } else {
        ball(ctx, -s * 0.05, s * 0.08, s * 0.25, d.color, d.color2, s * 0.2);
        ctx.strokeStyle = 'rgba(80,10,0,0.6)'; ctx.lineWidth = s * 0.02;
        ctx.beginPath(); ctx.moveTo(-s * 0.05, -s * 0.12); ctx.lineTo(-s * 0.05, s * 0.28); ctx.stroke();
        ctx.fillStyle = 'rgba(255,230,120,0.8)';
        ctx.beginPath(); ctx.arc(-s * 0.15, s * 0.02, s * 0.04, 0, TAU); ctx.arc(s * 0.03, 0, s * 0.03, 0, TAU); ctx.fill();
        ball(ctx, s * 0.2, s * 0.12, s * 0.12, '#5a2a1a', '#2a0f08');
      }
      eye(ctx, s * 0.15, s * 0.07, s * 0.04, tt); eye(ctx, s * 0.25, s * 0.08, s * 0.035, tt + 1);
    } else if (m.type === 'ghost') {
      const wob = Math.sin(tt * 3) * s * 0.04;
      ctx.translate(0, wob);
      ctx.beginPath(); ctx.moveTo(-s * 0.3, s * 0.05);
      ctx.quadraticCurveTo(-s * 0.32, -s * 0.38, 0, -s * 0.38); ctx.quadraticCurveTo(s * 0.32, -s * 0.38, s * 0.3, s * 0.05);
      for (let i = 0; i < 4; i++) ctx.quadraticCurveTo(s * (0.22 - i * 0.15), s * (0.35 + Math.sin(tt * 8 + i) * 0.05), s * (0.15 - i * 0.15), s * 0.25);
      ctx.closePath();
      const g = ctx.createRadialGradient(-s * 0.1, -s * 0.2, s * 0.05, 0, 0, s * 0.45);
      g.addColorStop(0, '#f0fffd'); g.addColorStop(0.5, d.color); g.addColorStop(1, d.color2);
      ctx.fillStyle = g; ctx.fill(); outline(ctx, s * 0.02);
      ctx.fillStyle = 'rgba(40,120,120,0.5)';
      ctx.beginPath(); ctx.arc(-s * 0.15, -s * 0.22, s * 0.05, 0, TAU); ctx.arc(s * 0.12, s * 0.12, s * 0.04, 0, TAU); ctx.fill();
      eye(ctx, -s * 0.08, -s * 0.08, s * 0.06, tt); eye(ctx, s * 0.1, -s * 0.08, s * 0.06, tt + 1);
      ctx.fillStyle = '#2a5a5a'; ctx.beginPath(); ctx.ellipse(s * 0.01, s * 0.06, s * 0.04, s * 0.03, 0, 0, TAU); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------- TRÙM ---------- */
  function boss(ctx, b, s, t) {
    const B = TM.BOSSES[b.l];
    const S = s * B.size;
    const f = b.face || 1;
    ctx.save();
    if (b.flash > 0) ctx.filter = 'brightness(2)';
    if (b.state === 'intro') ctx.globalAlpha = Math.min(1, b.st / 1.0);
    if (b.under) {
      // ụ đất di chuyển
      ctx.fillStyle = '#7a4f2e';
      ctx.beginPath(); ctx.ellipse(0, S * 0.45, S * 0.45, S * 0.18 + Math.sin(t * 20) * S * 0.02, 0, Math.PI, TAU); ctx.fill();
      ctx.restore(); return;
    }
    const wob = Math.sin(t * 3) * S * 0.02;
    ctx.scale(f, 1);
    if (b.key === 'mole') {
      ball(ctx, 0, wob + S * 0.05, S * 0.45, B.color, B.color2, S * 0.42);
      ball(ctx, S * 0.08, S * 0.15 + wob, S * 0.28, '#d9b89a', '#a5805e', S * 0.25);
      // móng vuốt
      for (const sx of [-1, 1]) { ctx.fillStyle = '#ffd7c9'; ctx.beginPath(); ctx.ellipse(sx * S * 0.38, S * 0.32, S * 0.12, S * 0.08, 0, 0, TAU); ctx.fill(); outline(ctx, S * 0.015); }
      // mũi hồng
      ball(ctx, S * 0.38, S * 0.0 + wob, S * 0.08, '#ff8fb0', '#d0506f');
      eye(ctx, S * 0.12, -S * 0.12 + wob, S * 0.05, t); eye(ctx, S * 0.28, -S * 0.1 + wob, S * 0.045, t + 1);
      crown(ctx, S * 0.05, -S * 0.42 + wob, S * 0.22);
    } else if (b.key === 'spider') {
      if (b.state === 'crawl' || b.state === 'climb') { ctx.strokeStyle = 'rgba(230,240,255,0.6)'; ctx.lineWidth = S * 0.02; ctx.beginPath(); ctx.moveTo(0, -S * 0.3); ctx.lineTo(0, -S * 3); ctx.stroke(); }
      const leg = Math.sin(t * 10);
      ctx.strokeStyle = B.color2; ctx.lineWidth = S * 0.06; ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) for (const sx of [-1, 1]) {
        const a = (i - 1.5) * 0.35 + leg * 0.12 * (i % 2 ? 1 : -1);
        ctx.beginPath(); ctx.moveTo(sx * S * 0.15, 0);
        ctx.lineTo(sx * S * (0.45 + Math.cos(a) * 0.05), -S * 0.2 + a * S * 0.3);
        ctx.lineTo(sx * S * 0.62, S * 0.4 + a * S * 0.2); ctx.stroke();
      }
      ball(ctx, -S * 0.12, -S * 0.05, S * 0.36, B.color, B.color2);
      ball(ctx, S * 0.2, S * 0.08, S * 0.24, lighten(B.color, 0.15), B.color2);
      ctx.fillStyle = '#ff4d6d';
      for (const [ex, ey] of [[0.18, 0.02], [0.3, 0.04], [0.22, 0.12], [0.33, 0.13]]) { ctx.beginPath(); ctx.arc(ex * S, ey * S, S * 0.035, 0, TAU); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(S * 0.17, 0, S * 0.012, 0, TAU); ctx.arc(S * 0.29, S * 0.02, S * 0.012, 0, TAU); ctx.fill();
    } else if (b.key === 'dragon') {
      const fl = Math.sin(t * 8);
      for (const sx of [-1, 1]) {
        ctx.save(); ctx.translate(-S * 0.05, -S * 0.1); ctx.rotate(sx * (0.4 + fl * 0.3) - (sx < 0 ? Math.PI : 0) * 0);
        ctx.scale(1, sx);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-S * 0.2, -S * 0.55); ctx.lineTo(-S * 0.45, -S * 0.35); ctx.lineTo(-S * 0.5, -S * 0.05); ctx.closePath();
        ctx.fillStyle = 'rgba(214,166,255,0.75)'; ctx.fill(); outline(ctx, S * 0.015); ctx.restore();
      }
      // đuôi
      ctx.fillStyle = B.color2; ctx.beginPath(); ctx.moveTo(-S * 0.3, S * 0.05); ctx.quadraticCurveTo(-S * 0.6, S * 0.3 + fl * S * 0.05, -S * 0.75, S * 0.05); ctx.lineTo(-S * 0.3, -S * 0.05); ctx.fill();
      ball(ctx, -S * 0.05, S * 0.05, S * 0.32, B.color, B.color2, S * 0.26);
      ball(ctx, S * 0.3, -S * 0.12, S * 0.2, lighten(B.color, 0.1), B.color2);
      // sừng pha lê
      ctx.fillStyle = '#f0e0ff';
      for (const [x, y, h] of [[0.25, -0.28, 0.16], [0.36, -0.3, 0.12], [-0.1, -0.22, 0.12], [0.05, -0.25, 0.14]]) { ctx.beginPath(); ctx.moveTo(x * S - S * 0.04, y * S); ctx.lineTo(x * S, (y - h) * S); ctx.lineTo(x * S + S * 0.04, y * S); ctx.fill(); }
      eye(ctx, S * 0.35, -S * 0.15, S * 0.05, t);
      ctx.fillStyle = '#4a1a8a'; ctx.beginPath(); ctx.arc(S * 0.47, -S * 0.08, S * 0.02, 0, TAU); ctx.fill();
    } else if (b.key === 'crab') {
      const cl = Math.sin(t * 6) * 0.15;
      ctx.strokeStyle = B.color2; ctx.lineWidth = S * 0.05; ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) for (const sx of [-1, 1]) { ctx.beginPath(); ctx.moveTo(sx * S * 0.2, S * 0.15); ctx.lineTo(sx * S * (0.45 + i * 0.05), S * (0.2 + i * 0.05)); ctx.lineTo(sx * S * (0.5 + i * 0.06), S * 0.45); ctx.stroke(); }
      for (const sx of [-1, 1]) {
        ctx.save(); ctx.translate(sx * S * 0.45, -S * 0.15); ctx.rotate(sx * cl);
        ball(ctx, 0, 0, S * 0.18, B.color, B.color2);
        ctx.fillStyle = '#2a0a00'; ctx.beginPath(); ctx.moveTo(0, -S * 0.02); ctx.lineTo(sx * S * 0.2, -S * 0.06); ctx.lineTo(0, S * 0.04); ctx.fill();
        ctx.restore();
      }
      ball(ctx, 0, S * 0.05, S * 0.4, B.color, B.color2, S * 0.28);
      ctx.fillStyle = 'rgba(255,220,120,0.7)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(-S * 0.25 + i * S * 0.12, S * 0.05 + Math.sin(i) * S * 0.05, S * 0.03, 0, TAU); ctx.fill(); }
      for (const sx of [-0.1, 0.1]) { ctx.strokeStyle = B.color2; ctx.lineWidth = S * 0.03; ctx.beginPath(); ctx.moveTo(sx * S, -S * 0.15); ctx.lineTo(sx * S * 1.3, -S * 0.32); ctx.stroke(); eye(ctx, sx * S * 1.3, -S * 0.34, S * 0.05, t); }
    } else if (b.key === 'golem') {
      for (const sx of [-1, 1]) { ball(ctx, sx * S * 0.4, S * 0.05 + (b.state === 'fist' ? -S * 0.1 : 0), S * 0.17, B.color, B.color2); }
      ball(ctx, -S * 0.15, S * 0.38, S * 0.13, B.color, B.color2); ball(ctx, S * 0.15, S * 0.38, S * 0.13, B.color, B.color2);
      ctx.beginPath(); rr(ctx, -S * 0.32, -S * 0.3, S * 0.64, S * 0.62, S * 0.16);
      const g = ctx.createLinearGradient(-S * 0.3, -S * 0.3, S * 0.3, S * 0.3); g.addColorStop(0, lighten(B.color, 0.3)); g.addColorStop(1, B.color2);
      ctx.fillStyle = g; ctx.fill(); outline(ctx, S * 0.02);
      ctx.strokeStyle = 'rgba(10,40,45,0.5)'; ctx.lineWidth = S * 0.015;
      ctx.beginPath(); ctx.moveTo(-S * 0.2, -S * 0.25); ctx.lineTo(-S * 0.1, -S * 0.05); ctx.lineTo(-S * 0.22, S * 0.1); ctx.moveTo(S * 0.25, -S * 0.1); ctx.lineTo(S * 0.15, S * 0.15); ctx.stroke();
      // lõi phát sáng
      const glow = b.weak ? 1 : 0.5 + Math.sin(t * 4) * 0.2;
      const cg = ctx.createRadialGradient(0, S * 0.08, 0, 0, S * 0.08, S * 0.16);
      cg.addColorStop(0, `rgba(255,255,255,${glow})`); cg.addColorStop(0.5, `rgba(127,252,255,${glow})`); cg.addColorStop(1, 'rgba(127,252,255,0)');
      ctx.fillStyle = cg; ctx.beginPath(); ctx.arc(0, S * 0.08, S * 0.16, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff6a0';
      ctx.fillRect(S * 0.02, -S * 0.17, S * 0.08, S * 0.05); ctx.fillRect(S * 0.16, -S * 0.17, S * 0.08, S * 0.05);
    }
    // ngôi sao choáng khi yếu
    if (b.weak) {
      ctx.fillStyle = '#ffe66b';
      for (let i = 0; i < 3; i++) { const a = t * 4 + i * TAU / 3; star5(ctx, Math.cos(a) * S * 0.3, -S * 0.5 + Math.sin(a) * S * 0.08, S * 0.07); }
    }
    ctx.restore();
  }
  function crown(ctx, x, y, w) {
    ctx.beginPath(); ctx.moveTo(x - w, y + w * 0.4); ctx.lineTo(x - w, y - w * 0.2); ctx.lineTo(x - w * 0.5, y + w * 0.1); ctx.lineTo(x, y - w * 0.45); ctx.lineTo(x + w * 0.5, y + w * 0.1); ctx.lineTo(x + w, y - w * 0.2); ctx.lineTo(x + w, y + w * 0.4); ctx.closePath();
    const g = ctx.createLinearGradient(0, y - w * 0.5, 0, y + w * 0.4); g.addColorStop(0, '#fff3a0'); g.addColorStop(1, '#e0a000');
    ctx.fillStyle = g; ctx.fill(); outline(ctx, w * 0.08);
    ctx.fillStyle = '#ff4d6d'; ctx.beginPath(); ctx.arc(x, y + w * 0.12, w * 0.12, 0, TAU); ctx.fill();
  }

  /* ---------- ĐẠN CỦA TRÙM ---------- */
  function proj(ctx, q, s, t) {
    const r = q.r * s;
    if (q.kind === 'clod' || q.kind === 'mole') ball(ctx, 0, 0, r, '#a0703f', '#5a3a1f');
    else if (q.kind === 'web') { ctx.strokeStyle = 'rgba(240,245,255,0.9)'; ctx.lineWidth = s * 0.03; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 4 + t * 3; ctx.beginPath(); ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r); ctx.lineTo(-Math.cos(a) * r, -Math.sin(a) * r); ctx.stroke(); } ctx.beginPath(); ctx.arc(0, 0, r * 0.6, 0, TAU); ctx.stroke(); }
    else if (q.kind === 'shard') { ctx.rotate(Math.atan2(q.vy, q.vx)); ctx.beginPath(); ctx.moveTo(r * 1.4, 0); ctx.lineTo(0, -r * 0.6); ctx.lineTo(-r, 0); ctx.lineTo(0, r * 0.6); ctx.closePath(); ctx.fillStyle = '#e8d0ff'; ctx.fill(); outline(ctx, s * 0.02); }
    else if (q.kind === 'lava') ball(ctx, 0, 0, r, '#ffd06b', '#ff3d00');
    else if (q.kind === 'rock') { ball(ctx, 0, 0, r, '#7fb8b0', '#2c5c5a'); }
    else if (q.kind === 'fist') { ball(ctx, 0, 0, r, '#5fc8c0', '#2a7a80'); ctx.fillStyle = 'rgba(255,255,255,0.4)'; ctx.fillRect(-r * 0.5, -r * 0.6, r * 0.2, r * 0.8); }
    else ball(ctx, 0, 0, r, '#ffffff', '#888888');
  }

  TM.Sprites = { ball, gem, car, monster, boss, proj, shadow, lighten, darken, rr, star5, eye, blush, outline };
})(typeof window !== 'undefined' ? window : globalThis);
