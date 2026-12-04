/* ==========================================================================
   render.js — VẼ mọi thứ bằng Canvas 2D (không dùng ảnh có sẵn)
   Nền 5 vùng đất, máy bay, quái, trùm, đạn, hiệu ứng, thanh trạng thái (HUD).
   ========================================================================== */
var PD = globalThis.PD;

(function () {
  const TAU = Math.PI * 2;
  const hash = (j, s) => { const v = Math.sin(j * 12.9898 + s * 78.233) * 43758.5453; return v - Math.floor(v); };

  /* ---------- hình cơ bản ---------- */
  function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill(); }
  function ellipse(c, x, y, rx, ry, fill, rot) { c.beginPath(); c.ellipse(x, y, rx, ry, rot || 0, 0, TAU); c.fillStyle = fill; c.fill(); }
  function poly(c, pts, fill, stroke, lw) {
    c.beginPath(); c.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
    c.closePath();
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw || 1; c.stroke(); }
  }
  function heart(c, x, y, s, fill) {
    c.beginPath();
    c.moveTo(x, y + s * 0.35);
    c.bezierCurveTo(x - s * 1.1, y - s * 0.4, x - s * 0.45, y - s * 1.05, x, y - s * 0.45);
    c.bezierCurveTo(x + s * 0.45, y - s * 1.05, x + s * 1.1, y - s * 0.4, x, y + s * 0.35);
    c.fillStyle = fill; c.fill();
  }

  /* ======================================================================
     NỀN THEO VÙNG
     ====================================================================== */
  function layer(scroll, k, S, H, fn) {
    const off = scroll * k;
    const j0 = Math.floor(off / S) - 1, j1 = Math.floor((off + H) / S) + 2;
    for (let j = j0; j <= j1; j++) fn(j, H - (j * S - off));
  }

  function drawBg(c, region, scroll, x0, x1, H, t) {
    const R = PD.REGIONS[region], w = x1 - x0;
    const g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, R.sky1); g.addColorStop(1, R.sky2);
    c.fillStyle = g; c.fillRect(x0, -60, w, H + 120);
    switch (region) {
      case 0: { // Biển Mây
        layer(scroll, 0.35, 90, H, (j, y) => {
          const x = x0 + hash(j, 1) * w, s = 0.5 + hash(j, 2) * 0.5;
          c.globalAlpha = 0.45; cloud(c, x, y, 40 * s); c.globalAlpha = 1;
        });
        layer(scroll, 1.1, 170, H, (j, y) => {
          if (hash(j, 3) < 0.3) return;
          const x = x0 + hash(j, 4) * w, s = 0.8 + hash(j, 5) * 0.8;
          c.globalAlpha = 0.85; cloud(c, x, y, 50 * s); c.globalAlpha = 1;
        });
        break;
      }
      case 1: { // Đại Dương
        c.strokeStyle = 'rgba(255,255,255,0.18)'; c.lineWidth = 2;
        layer(scroll, 0.7, 26, H, (j, y) => {
          const x = x0 + hash(j, 7) * w;
          c.beginPath(); c.moveTo(x - 14, y); c.quadraticCurveTo(x, y - 5, x + 14, y); c.stroke();
        });
        layer(scroll, 1, 260, H, (j, y) => {
          if (hash(j, 8) < 0.35) return;
          const x = x0 + hash(j, 9) * w, s = 0.6 + hash(j, 10) * 0.8;
          ellipse(c, x, y, 52 * s, 36 * s, 'rgba(120,220,255,0.35)');
          ellipse(c, x, y, 40 * s, 27 * s, '#f3dc9b');
          ellipse(c, x + 3, y - 2, 30 * s, 19 * s, '#43a047');
          ellipse(c, x - 6 * s, y - 6 * s, 12 * s, 8 * s, '#66bb6a');
        });
        break;
      }
      case 2: { // Sa Mạc
        layer(scroll, 1, 70, H, (j, y) => {
          c.strokeStyle = 'rgba(150,100,40,0.25)'; c.lineWidth = 6;
          c.beginPath();
          const ph = hash(j, 11) * TAU;
          for (let x = x0; x <= x1 + 10; x += 20) { const yy = y + Math.sin(x / 50 + ph) * 10; if (x === x0) c.moveTo(x, yy); else c.lineTo(x, yy); }
          c.stroke();
        });
        layer(scroll, 1, 120, H, (j, y) => {
          const x = x0 + hash(j, 12) * w;
          if (hash(j, 13) < 0.5) { // xương rồng
            c.fillStyle = '#558b2f';
            c.fillRect(x - 3, y - 12, 6, 24); c.fillRect(x - 11, y - 4, 8, 4); c.fillRect(x - 11, y - 12, 4, 10);
            c.fillRect(x + 3, y - 2, 8, 4); c.fillRect(x + 7, y - 10, 4, 10);
          } else { ellipse(c, x, y, 14, 9, '#a1887f'); ellipse(c, x - 3, y - 3, 8, 5, '#bcaaa4'); }
        });
        break;
      }
      case 3: { // Núi Lửa
        layer(scroll, 1, 200, H, (j, y) => {
          const ph = hash(j, 14) * TAU, cx = x0 + hash(j, 15) * w;
          c.strokeStyle = '#ff6d00'; c.lineWidth = 14; c.lineCap = 'round';
          c.beginPath();
          for (let k = -3; k <= 3; k++) { const yy = y + k * 22, xx = cx + Math.sin(k * 0.8 + ph) * 30; if (k === -3) c.moveTo(xx, yy); else c.lineTo(xx, yy); }
          c.stroke();
          c.strokeStyle = '#ffd180'; c.lineWidth = 5; c.stroke();
          c.lineCap = 'butt';
        });
        layer(scroll, 1, 90, H, (j, y) => {
          const x = x0 + hash(j, 16) * w, s = 0.6 + hash(j, 17) * 0.8;
          poly(c, [x - 16 * s, y + 8 * s, x - 6 * s, y - 12 * s, x + 10 * s, y - 8 * s, x + 18 * s, y + 8 * s], '#3e2723');
        });
        // tàn lửa bay lên
        for (let i = 0; i < 18; i++) {
          const x = x0 + hash(i, 18) * w, y = H - ((t * (30 + hash(i, 19) * 40) + hash(i, 20) * H) % (H + 20));
          circle(c, x, y, 1.5 + hash(i, 21) * 1.5, 'rgba(255,171,64,0.7)');
        }
        break;
      }
      case 4: { // Vũ Trụ
        layer(scroll, 0.15, 500, H, (j, y) => {
          if (hash(j, 22) < 0.5) return;
          const x = x0 + hash(j, 23) * w, r = 30 + hash(j, 24) * 40;
          const gg = c.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
          const hue = Math.floor(hash(j, 25) * 360);
          gg.addColorStop(0, `hsl(${hue},60%,65%)`); gg.addColorStop(1, `hsl(${hue},50%,20%)`);
          circle(c, x, y, r, gg);
        });
        for (const [k, S, sz, a] of [[0.2, 9, 1, 0.5], [0.5, 15, 1.4, 0.75], [1.2, 30, 2, 1]]) {
          layer(scroll, k, S, H, (j, y) => { circle(c, x0 + hash(j, 26 + k) * w, y, sz, `rgba(255,255,255,${a})`); });
        }
        break;
      }
    }
  }
  function cloud(c, x, y, s) {
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(x, y, s * 0.5, 0, TAU); c.arc(x + s * 0.45, y + s * 0.1, s * 0.4, 0, TAU);
    c.arc(x - s * 0.45, y + s * 0.12, s * 0.38, 0, TAU); c.arc(x + s * 0.1, y - s * 0.25, s * 0.38, 0, TAU);
    c.fill();
  }

  /* ======================================================================
     MÁY BAY NGƯỜI CHƠI (mũi hướng lên)
     ====================================================================== */
  function drawPlane(c, P, x, y, s, bank, t) {
    c.save();
    c.translate(x, y);
    c.scale(s * (1 - Math.abs(bank) * 0.22), s);
    // lửa động cơ
    const fl = 6 + Math.sin(t * 40) * 2;
    ellipse(c, 0, 14 + fl * 0.5, 3.5, fl, 'rgba(255,160,0,0.9)');
    ellipse(c, 0, 13 + fl * 0.3, 2, fl * 0.6, '#fff8e1');
    const c1 = P.c1, c2 = P.c2, c3 = P.c3;
    switch (P.shape) {
      case 'swept':
        poly(c, [0, -6, -20, 10, -20, 14, 0, 8, 20, 14, 20, 10], c2);
        poly(c, [0, -4, -17, 10, 0, 6, 17, 10], c1);
        break;
      case 'needle':
        poly(c, [0, -2, -12, 12, 0, 9, 12, 12], c2);
        poly(c, [-5, 10, -9, 17, 9, 17, 5, 10], c2);
        break;
      case 'delta':
        poly(c, [0, -14, -19, 14, 0, 9, 19, 14], c2);
        poly(c, [0, -10, -15, 12, 0, 7, 15, 12], c1);
        poly(c, [-17, 8, -22, 2, -19, 14], c3); poly(c, [17, 8, 22, 2, 19, 14], c3);
        break;
      case 'heavy':
        c.fillStyle = c2; c.fillRect(-24, -2, 48, 10);
        c.fillStyle = c1; c.fillRect(-22, 0, 44, 6);
        for (const ex of [-17, -9, 9, 17]) ellipse(c, ex, 6, 3, 6, c2);
        poly(c, [-9, 12, -14, 18, 14, 18, 9, 12], c2);
        break;
      case 'phoenix': {
        const fl2 = Math.sin(t * 8) * 2;
        poly(c, [0, -4, -10, 0, -24, -6 + fl2, -20, 4, -26, 6 + fl2, -14, 10, 0, 8], c2);
        poly(c, [0, -4, 10, 0, 24, -6 + fl2, 20, 4, 26, 6 + fl2, 14, 10, 0, 8], c2);
        poly(c, [0, -2, -16, 2, -10, 7, 0, 6, 10, 7, 16, 2], c1);
        poly(c, [-6, 10, 0, 22, 6, 10], c3);
        break;
      }
      default: // basic
        poly(c, [-3, -2, -19, 6, -19, 11, -3, 8, 3, 8, 19, 11, 19, 6, 3, -2], c2);
        poly(c, [-3, 0, -16, 7, -3, 6, 3, 6, 16, 7, 3, 0], c1);
        poly(c, [-3, 10, -9, 16, 9, 16, 3, 10], c2);
    }
    // thân
    ellipse(c, 0, 0, P.shape === 'heavy' ? 7 : 5, P.shape === 'needle' ? 18 : 15, c1);
    ellipse(c, -1.5, 0, 2, 12, 'rgba(255,255,255,0.35)');
    // buồng lái
    ellipse(c, 0, -5, 2.8, 5, '#1a237e');
    ellipse(c, -0.8, -6.5, 1, 2.2, '#9fa8da');
    c.restore();
  }

  /* ======================================================================
     QUÁI THƯỜNG (12 loại + mảnh đá + hộp tiếp tế)
     ====================================================================== */
  function drawEnemy(c, e, g, t) {
    const r = e.r;
    c.save();
    c.translate(e.x, e.y);
    if (e.fade < 1) c.globalAlpha = e.fade;
    switch (e.type) {
      case 'ong': {
        const wv = Math.sin(t * 50 + e.seed) * 0.3;
        ellipse(c, -8, -3, 8, 4, 'rgba(255,255,255,0.7)', -0.4 + wv);
        ellipse(c, 8, -3, 8, 4, 'rgba(255,255,255,0.7)', 0.4 - wv);
        ellipse(c, 0, 0, 7, 10, '#fdd835');
        c.fillStyle = '#212121'; c.fillRect(-7, -2, 14, 2.5); c.fillRect(-6, 3, 12, 2.5);
        poly(c, [-2, 9, 0, 14, 2, 9], '#212121');
        circle(c, -3, -6, 1.8, '#d50000'); circle(c, 3, -6, 1.8, '#d50000');
        break;
      }
      case 'chim': {
        const fl = Math.sin(t * 10 + e.seed) * 5;
        poly(c, [0, -2, -16, -6 + fl, -12, 4, 0, 4], '#78909c');
        poly(c, [0, -2, 16, -6 + fl, 12, 4, 0, 4], '#78909c');
        ellipse(c, 0, 0, 6, 11, '#546e7a');
        poly(c, [-3, 9, 0, 15, 3, 9], '#ffb300');
        circle(c, 0, 4, 2.2, '#ff1744');
        break;
      }
      case 'tiemkich': {
        poly(c, [0, 14, -15, -6, -15, -10, 0, -6, 15, -10, 15, -6], '#b71c1c');
        poly(c, [0, 12, -11, -6, 0, -3, 11, -6], '#e53935');
        ellipse(c, 0, 0, 4, 13, '#c62828');
        ellipse(c, 0, 5, 2.4, 4, '#ffeb3b');
        ellipse(c, 0, -14, 2.5, 4 + Math.sin(t * 40) * 1.5, 'rgba(255,145,0,0.9)');
        break;
      }
      case 'khicau': {
        c.strokeStyle = '#5d4037'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(-8, 10); c.lineTo(-5, 20); c.moveTo(8, 10); c.lineTo(5, 20); c.stroke();
        c.fillStyle = '#795548'; c.fillRect(-7, 18, 14, 8);
        circle(c, 0, -2, r * 0.75, '#e53935');
        c.save(); c.beginPath(); c.arc(0, -2, r * 0.75, 0, TAU); c.clip();
        c.fillStyle = '#fff'; for (let i = -2; i <= 2; i += 2) c.fillRect(i * 5 - 2.5, -20, 5, 40);
        c.restore();
        ellipse(c, -4, -8, 3, 5, 'rgba(255,255,255,0.4)');
        break;
      }
      case 'phao': {
        const land = g.region === 2 || g.region === 3;
        if (land) { // xe tăng
          c.fillStyle = '#4e342e'; c.fillRect(-14, -12, 6, 24); c.fillRect(8, -12, 6, 24);
          c.fillStyle = g.region === 2 ? '#a1887f' : '#5d4037'; c.fillRect(-9, -10, 18, 20);
        } else { // tàu pháo
          poly(c, [0, -18, 10, -6, 10, 14, -10, 14, -10, -6], '#607d8b');
          poly(c, [0, -14, 7, -5, 7, 11, -7, 11, -7, -5], '#90a4ae');
        }
        const a = Math.atan2(g.p.y - e.y, g.p.x - e.x);
        c.rotate(a - Math.PI / 2);
        c.fillStyle = '#263238'; c.fillRect(-2.5, 0, 5, 16);
        circle(c, 0, 0, 6.5, '#37474f'); circle(c, 0, 0, 3, '#ff7043');
        break;
      }
      case 'min': {
        c.rotate(t * 1.5 + e.seed);
        c.fillStyle = '#424242';
        for (let i = 0; i < 8; i++) { c.rotate(TAU / 8); c.fillRect(-1.5, -r - 3, 3, 6); }
        circle(c, 0, 0, r * 0.8, '#616161');
        circle(c, 0, 0, 3.5, Math.sin(t * 8) > 0 ? '#ff1744' : '#b71c1c');
        break;
      }
      case 'diabay': {
        ellipse(c, 0, 2, r, r * 0.45, '#9e9e9e');
        ellipse(c, 0, 1, r * 0.92, r * 0.3, '#bdbdbd');
        ellipse(c, 0, -3, r * 0.45, r * 0.4, 'rgba(129,212,250,0.9)');
        for (let i = 0; i < 5; i++) circle(c, -r * 0.7 + i * r * 0.35, 4, 1.6, (Math.floor(t * 6) + i) % 2 ? '#76ff03' : '#ffeb3b');
        break;
      }
      case 'bo': {
        c.strokeStyle = '#1b1b1b'; c.lineWidth = 2;
        for (let i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(-10, i * 6); c.lineTo(-17, i * 7 + 3); c.moveTo(10, i * 6); c.lineTo(17, i * 7 + 3); c.stroke(); }
        ellipse(c, 0, 0, 12, 15, '#2e7d32');
        ellipse(c, 0, 0, 10, 13, '#43a047');
        c.strokeStyle = '#1b5e20'; c.beginPath(); c.moveTo(0, -13); c.lineTo(0, 13); c.stroke();
        ellipse(c, 0, 13, 6, 4, '#1b5e20');
        circle(c, -2.5, 15, 1.4, '#ff5252'); circle(c, 2.5, 15, 1.4, '#ff5252');
        ellipse(c, -4, -5, 2.5, 5, 'rgba(255,255,255,0.3)');
        break;
      }
      case 'nembom': {
        poly(c, [-r, -4, r, -4, r * 0.8, 4, -r * 0.8, 4], '#455a64');
        poly(c, [-10, -14, 10, -14, 6, -8, -6, -8], '#37474f');
        ellipse(c, 0, 0, 7, r * 0.8, '#546e7a');
        for (const ex of [-14, 14]) { ellipse(c, ex, 2, 3.5, 7, '#263238'); }
        ellipse(c, 0, 12, 3, 4, '#ffca28');
        break;
      }
      case 'phaodai': {
        const pts = [];
        for (let i = 0; i < 6; i++) { const a = i * TAU / 6 + Math.PI / 6; pts.push(Math.cos(a) * r, Math.sin(a) * r); }
        poly(c, pts, '#5d4037', '#3e2723', 3);
        circle(c, 0, 0, r * 0.55, '#8d6e63');
        c.save(); c.rotate(t * 1.2);
        for (let i = 0; i < 3; i++) { c.rotate(TAU / 3); c.fillStyle = '#263238'; c.fillRect(-2.5, 0, 5, r * 0.75); }
        c.restore();
        circle(c, 0, 0, 6, '#ff3d00');
        break;
      }
      case 'sua': {
        c.globalAlpha *= 0.85;
        c.strokeStyle = 'rgba(178,235,242,0.8)'; c.lineWidth = 2;
        for (let i = -2; i <= 2; i++) {
          c.beginPath(); c.moveTo(i * 4, 2);
          for (let k = 1; k <= 4; k++) c.lineTo(i * 4 + Math.sin(t * 5 + k + i) * 3, 2 + k * 5);
          c.stroke();
        }
        c.beginPath(); c.arc(0, 2, r, Math.PI, 0); c.closePath(); c.fillStyle = 'rgba(128,222,234,0.85)'; c.fill();
        circle(c, 0, -3, 4, '#e1f5fe');
        break;
      }
      case 'thienthach': case 'da': {
        c.rotate(t * (e.type === 'da' ? 3 : 1) + e.seed);
        const pts = [];
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8, rr = r * (0.8 + hash(i, e.seed) * 0.3); pts.push(Math.cos(a) * rr, Math.sin(a) * rr); }
        poly(c, pts, '#6d4c41', '#4e342e', 2);
        circle(c, -r * 0.3, -r * 0.2, r * 0.22, '#5d4037');
        circle(c, r * 0.3, r * 0.3, r * 0.16, '#5d4037');
        break;
      }
      case 'tiepte': {
        const sp = t * 30;
        c.strokeStyle = '#cfd8dc'; c.lineWidth = 2;
        for (const px of [-12, 12]) { c.beginPath(); c.moveTo(px - 7 * Math.cos(sp), -12); c.lineTo(px + 7 * Math.cos(sp), -12); c.stroke(); }
        c.fillStyle = '#2e7d32'; c.fillRect(-12, -9, 24, 20);
        c.fillStyle = '#66bb6a'; c.fillRect(-10, -7, 20, 16);
        c.fillStyle = '#fff'; c.font = 'bold 14px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText('P', 0, 1.5);
        break;
      }
    }
    // chớp trắng khi trúng đạn
    if (e.flash > 0) { c.globalAlpha = 0.6; circle(c, 0, 0, r * 0.9, '#fff'); }
    c.restore();
    // thanh máu cho quái to
    if (e.maxHp > 15 * g.hpS && e.hp < e.maxHp) {
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(e.x - r, e.y - r - 8, r * 2, 4);
      c.fillStyle = '#76ff03'; c.fillRect(e.x - r, e.y - r - 8, r * 2 * Math.max(0, e.hp / e.maxHp), 4);
    }
  }

  /* ======================================================================
     TRÙM (10 hình dạng, mỗi trùm một kiểu)
     ====================================================================== */
  function drawBoss(c, B, g, t) {
    const D = B.B, r = B.r, c1 = D.c1, c2 = D.c2, c3 = D.c3;
    c.save();
    c.translate(B.x, B.y);
    if (B.dying) c.translate((Math.random() - 0.5) * 6, (Math.random() - 0.5) * 6);
    const pulse = 0.5 + 0.5 * Math.sin(t * 6);
    const core = (x, y, rr) => { circle(c, x, y, rr + 3, c2); circle(c, x, y, rr, c3); circle(c, x - rr * 0.3, y - rr * 0.3, rr * 0.35, 'rgba(255,255,255,0.7)'); };
    switch (D.shape) {
      case 'gunship':
        poly(c, [-r, -10, r, -10, r * 0.8, 12, -r * 0.8, 12], c2);
        poly(c, [-r * 0.9, -6, r * 0.9, -6, r * 0.7, 8, -r * 0.7, 8], c1);
        ellipse(c, 0, 4, 14, r * 0.9, c2);
        for (const x of [-24, 24]) { circle(c, x, 0, 7, c2); c.fillStyle = '#263238'; c.fillRect(x - 2, 0, 4, 14); }
        core(0, 10, 6 + pulse * 2);
        break;
      case 'eagle': {
        const fl = Math.sin(t * 3) * 6;
        poly(c, [0, -10, -r * 1.3, -20 + fl, -r * 1.1, 0, -r * 1.25, 10 + fl, -r * 0.5, 18, 0, 14], c1, c2, 3);
        poly(c, [0, -10, r * 1.3, -20 + fl, r * 1.1, 0, r * 1.25, 10 + fl, r * 0.5, 18, 0, 14], c1, c2, 3);
        ellipse(c, 0, 0, 16, r * 0.8, c2);
        poly(c, [-8, r * 0.6, 0, r * 0.95, 8, r * 0.6], '#ffb300');
        circle(c, -6, r * 0.45, 3, c3); circle(c, 6, r * 0.45, 3, c3);
        core(0, -10, 7 + pulse * 2);
        break;
      }
      case 'sub':
        ellipse(c, 0, 0, r * 0.55, r * 1.1, c2);
        ellipse(c, 0, 0, r * 0.45, r, c1);
        c.fillStyle = c2; c.fillRect(-r * 0.8, -6, r * 1.6, 10);
        c.fillStyle = '#263238'; c.fillRect(-8, -r * 0.4, 16, 22);
        for (let i = -1; i <= 1; i++) circle(c, i * 10, r * 0.55, 3.5, c3);
        core(0, 0, 6 + pulse * 2);
        break;
      case 'octo': {
        c.strokeStyle = c1; c.lineWidth = 7; c.lineCap = 'round';
        for (let i = 0; i < 6; i++) {
          const bx = -r * 0.7 + i * r * 0.28;
          c.beginPath(); c.moveTo(bx, 10);
          for (let k = 1; k <= 5; k++) c.lineTo(bx + Math.sin(t * 3 + i + k * 0.8) * 8, 10 + k * 9);
          c.stroke();
        }
        c.lineCap = 'butt';
        ellipse(c, 0, -6, r, r * 0.75, c2);
        ellipse(c, 0, -8, r * 0.9, r * 0.65, c1);
        for (let i = -2; i <= 2; i++) circle(c, i * 15, -r * 0.35, 4, c3);
        core(0, 0, 9 + pulse * 3);
        break;
      }
      case 'tank':
        c.fillStyle = '#3e2723'; c.fillRect(-r, -r * 0.7, r * 0.45, r * 1.4); c.fillRect(r * 0.55, -r * 0.7, r * 0.45, r * 1.4);
        c.fillStyle = '#5d4037';
        for (let y = -r * 0.7 + ((t * 30) % 8); y < r * 0.7; y += 8) { c.fillRect(-r, y, r * 0.45, 3); c.fillRect(r * 0.55, y, r * 0.45, 3); }
        c.fillStyle = c1; c.fillRect(-r * 0.6, -r * 0.6, r * 1.2, r * 1.2);
        c.save(); c.rotate(Math.atan2(g.p.y - B.y, g.p.x - B.x) - Math.PI / 2);
        c.fillStyle = c2; c.fillRect(-4, 0, 8, r * 1.1); c.restore();
        circle(c, 0, 0, r * 0.42, c2);
        core(0, 0, 7 + pulse * 2);
        break;
      case 'scorpion': {
        c.strokeStyle = c2; c.lineWidth = 5;
        for (let i = 0; i < 4; i++) {
          const yy = -14 + i * 9, w = Math.sin(t * 6 + i) * 4;
          c.beginPath(); c.moveTo(-18, yy); c.lineTo(-r * 0.95, yy + 6 + w); c.moveTo(18, yy); c.lineTo(r * 0.95, yy + 6 - w); c.stroke();
        }
        // càng
        for (const s of [-1, 1]) {
          c.save(); c.translate(s * 26, r * 0.55); c.rotate(s * (0.3 + Math.sin(t * 2) * 0.2));
          ellipse(c, 0, 10, 9, 14, c1); poly(c, [-8, 18, -3, 32, 0, 20, 3, 32, 8, 18], c2);
          c.restore();
        }
        ellipse(c, 0, 0, 24, r * 0.75, c1);
        // đuôi cong qua lưng
        c.strokeStyle = c1; c.lineWidth = 10; c.beginPath(); c.moveTo(0, -r * 0.6);
        c.quadraticCurveTo(r * 0.5 * Math.sin(t), -r * 1.3, 0, -r * 0.9); c.stroke();
        circle(c, 0, -r * 0.9, 7, c3);
        core(0, 6, 7 + pulse * 2);
        break;
      }
      case 'golem': {
        for (const s of [-1, 1]) { ellipse(c, s * r * 0.85, 4 + Math.sin(t * 2 + s) * 4, 12, 16, c1); }
        const pts = [-r * 0.6, -r * 0.7, r * 0.6, -r * 0.7, r * 0.75, r * 0.2, r * 0.4, r * 0.8, -r * 0.4, r * 0.8, -r * 0.75, r * 0.2];
        poly(c, pts, c1, c2, 4);
        c.strokeStyle = c3; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-r * 0.4, -r * 0.4); c.lineTo(-r * 0.1, 0); c.lineTo(-r * 0.3, r * 0.5); c.moveTo(r * 0.4, -r * 0.3); c.lineTo(r * 0.15, r * 0.2); c.stroke();
        circle(c, -10, r * 0.3, 4, c3); circle(c, 10, r * 0.3, 4, c3);
        core(0, -6, 7 + pulse * 2);
        break;
      }
      case 'dragon': {
        const fl = Math.sin(t * 2.5) * 8;
        poly(c, [0, -8, -r * 1.35, -r * 0.5 + fl, -r * 1.1, 0, -r * 0.9, r * 0.25 + fl, -14, 10], c2);
        poly(c, [0, -8, r * 1.35, -r * 0.5 + fl, r * 1.1, 0, r * 0.9, r * 0.25 + fl, 14, 10], c2);
        poly(c, [0, -6, -r * 1.1, -r * 0.4 + fl, -12, 8], c1);
        poly(c, [0, -6, r * 1.1, -r * 0.4 + fl, 12, 8], c1);
        ellipse(c, 0, 0, 17, r * 0.85, c1);
        ellipse(c, 0, r * 0.7, 12, 15, c1);
        poly(c, [-8, r * 0.6, -14, r * 0.35, -6, r * 0.5], '#fff'); poly(c, [8, r * 0.6, 14, r * 0.35, 6, r * 0.5], '#fff');
        circle(c, -5, r * 0.72, 2.6, c3); circle(c, 5, r * 0.72, 2.6, c3);
        core(0, -6, 7 + pulse * 2);
        break;
      }
      case 'eye': {
        c.strokeStyle = c1; c.lineWidth = 4;
        for (let i = 0; i < 8; i++) {
          const a = i * TAU / 8 + t * 0.4;
          c.beginPath(); c.moveTo(Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8);
          c.lineTo(Math.cos(a + 0.2) * r * 1.25, Math.sin(a + 0.2) * r * 1.25); c.stroke();
        }
        circle(c, 0, 0, r * 0.95, c2);
        circle(c, 0, 0, r * 0.82, '#f3e5f5');
        const a = Math.atan2(g.p.y - B.y, g.p.x - B.x);
        circle(c, Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.3, r * 0.42, c1);
        circle(c, Math.cos(a) * r * 0.36, Math.sin(a) * r * 0.36, r * 0.2 + pulse * 2, c3);
        circle(c, Math.cos(a) * r * 0.3 - 5, Math.sin(a) * r * 0.3 - 5, 4, '#fff');
        break;
      }
      case 'fortress': {
        const pts = [];
        for (let i = 0; i < 8; i++) { const a = i * TAU / 8 + Math.PI / 8; pts.push(Math.cos(a) * r, Math.sin(a) * r * 0.8); }
        poly(c, pts, c2, c1, 4);
        c.save(); c.rotate(t * 0.6);
        for (let i = 0; i < 4; i++) { c.rotate(TAU / 4); c.fillStyle = c1; c.fillRect(-5, r * 0.35, 10, r * 0.5); circle(c, 0, r * 0.85, 6, c3); }
        c.restore();
        circle(c, 0, 0, r * 0.45, c1);
        core(0, 0, 11 + pulse * 3);
        break;
      }
    }
    if (B.flash > 0 && Math.floor(t * 30) % 3 === 0) { c.globalAlpha = 0.18; circle(c, 0, 0, r * 0.8, '#fff'); }
    c.restore();
  }

  /* ======================================================================
     ĐẠN, VẬT PHẨM, DRONE, HIỆU ỨNG
     ====================================================================== */
  const EB_COL = ['#ff4081', '#b388ff', '#ff9100', '#18ffff'];
  function drawEnemyBullets(c, g) {
    for (const b of g.eb) {
      circle(c, b.x, b.y, b.r + 1.5, EB_COL[b.k] || EB_COL[0]);
      circle(c, b.x, b.y, b.r * 0.55, '#fff');
    }
  }
  const PB_COL = { b: '#00b0ff', o: '#ff9100', l: '#ffea00', r: '#ff3d00', c: '#1de9b6', p: '#d500f9', f: '#ffc400', d: '#40c4ff', m: '#ff6d00' };
  function drawPlayerBullets(c, g) {
    for (const b of g.pb) {
      const col = PB_COL[b.k] || '#fff';
      if (b.k === 'l') { c.fillStyle = col; c.fillRect(b.x - 2.5, b.y - 13, 5, 26); c.fillStyle = '#fff'; c.fillRect(b.x - 1, b.y - 11, 2, 22); continue; }
      if (b.k === 'm') {
        const a = Math.atan2(b.vy, b.vx);
        c.save(); c.translate(b.x, b.y); c.rotate(a);
        ellipse(c, -7, 0, 6, 2.5, 'rgba(255,200,120,0.6)');
        ellipse(c, 0, 0, 5, 2.5, col); c.restore();
        continue;
      }
      if (b.k === 'c') { circle(c, b.x, b.y, b.r, col); circle(c, b.x, b.y, b.r * 0.5, '#fff'); continue; }
      const ang = Math.atan2(b.vx, -b.vy);
      ellipse(c, b.x, b.y, b.r * 1.0, b.r * 2.5, col, ang);
      ellipse(c, b.x, b.y, b.r * 0.45, b.r * 1.6, '#fff', ang);
    }
  }
  function drawItems(c, g, t) {
    for (const it of g.items) {
      const bob = Math.sin(t * 5 + it.x) * 1.5;
      switch (it.k) {
        case 'coin': {
          const r = it.v >= 5 ? 7 : 5, sx = Math.abs(Math.cos(t * 4 + it.x));
          ellipse(c, it.x, it.y + bob, r * Math.max(0.25, sx), r, '#ffb300');
          ellipse(c, it.x, it.y + bob, r * 0.6 * Math.max(0.25, sx), r * 0.6, '#ffe082');
          break;
        }
        case 'P':
          circle(c, it.x, it.y + bob, 12, 'rgba(118,255,3,0.35)');
          circle(c, it.x, it.y + bob, 9, '#64dd17');
          c.fillStyle = '#fff'; c.font = 'bold 13px system-ui,sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
          c.fillText('P', it.x, it.y + bob + 1);
          break;
        case 'heart':
          circle(c, it.x, it.y + bob, 12, 'rgba(255,82,82,0.3)');
          heart(c, it.x, it.y + bob + 2, 9, '#ff1744');
          break;
        case 'bomb':
          circle(c, it.x, it.y + bob, 12, 'rgba(255,255,255,0.3)');
          circle(c, it.x, it.y + bob + 1, 7, '#212121');
          c.fillStyle = '#ffab00'; c.fillRect(it.x + 2, it.y + bob - 9, 3, 5);
          break;
      }
    }
  }
  function drawDrones(c, g, t) {
    for (const dr of g.drones) {
      if (dr.id === 'khien') continue;
      const D = PD.DRONES.find(d => d.id === dr.id);
      if (dr.id === 'laser' && dr.beam > 0) {
        const w = 6 + Math.sin(t * 50) * 2;
        c.fillStyle = 'rgba(234,128,252,0.45)'; c.fillRect(dr.x - w, 0, w * 2, dr.y);
        c.fillStyle = '#fff'; c.fillRect(dr.x - w * 0.3, 0, w * 0.6, dr.y);
      }
      circle(c, dr.x, dr.y, 7, '#37474f');
      circle(c, dr.x, dr.y, 5, D ? D.color : '#fff');
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1.5;
      const sp = t * 25;
      c.beginPath(); c.moveTo(dr.x - 8 * Math.cos(sp), dr.y - 8); c.lineTo(dr.x + 8 * Math.cos(sp), dr.y - 8); c.stroke();
    }
    for (const o of g.shieldOrbs()) {
      circle(c, o.x, o.y, 11, 'rgba(128,203,196,0.35)');
      circle(c, o.x, o.y, 7, '#80cbc4');
      circle(c, o.x - 2, o.y - 2, 2.5, '#fff');
    }
  }
  function drawLasers(c, g, t) {
    for (const L of g.lasers) {
      if (L.warn > 0) {
        if (Math.floor(t * 12) % 2) {
          c.fillStyle = 'rgba(255,23,68,0.22)'; c.fillRect(L.x - L.w / 2, L.y0, L.w, g.H);
          c.fillStyle = 'rgba(255,23,68,0.9)'; c.fillRect(L.x - 1, L.y0, 2, g.H);
        }
        c.fillStyle = '#ff1744'; c.font = 'bold 18px system-ui,sans-serif'; c.textAlign = 'center';
        c.fillText('!', L.x, g.H - 30);
      } else {
        const w = L.w * (0.85 + Math.sin(t * 60) * 0.15);
        c.fillStyle = 'rgba(255,64,129,0.55)'; c.fillRect(L.x - w / 2, L.y0, w, g.H);
        c.fillStyle = 'rgba(255,255,255,0.95)'; c.fillRect(L.x - w / 5, L.y0, w / 2.5, g.H);
      }
    }
  }
  function drawFx(c, g) {
    for (const f of g.fx) {
      const a = Math.max(0, f.life / f.max);
      c.globalAlpha = a;
      if (f.type === 'spark') { c.fillStyle = f.c; c.fillRect(f.x - f.size / 2, f.y - f.size / 2, f.size, f.size); }
      else if (f.type === 'boom') { circle(c, f.x, f.y, f.r, f.c); }
      else { c.strokeStyle = f.c; c.lineWidth = 4; c.beginPath(); c.arc(f.x, f.y, f.r, 0, TAU); c.stroke(); }
    }
    c.globalAlpha = 1;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    for (const tx of g.texts) {
      c.globalAlpha = Math.min(1, tx.life * 2);
      c.font = 'bold 14px system-ui,sans-serif';
      c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.strokeText(tx.s, tx.x, tx.y);
      c.fillStyle = tx.c; c.fillText(tx.s, tx.x, tx.y);
    }
    c.globalAlpha = 1;
  }

  /* ======================================================================
     HUD: tim, bom, điểm, xu, tiến độ, thanh máu trùm, thông báo
     ====================================================================== */
  function txt(c, s, x, y, size, col, align) {
    c.font = `bold ${size}px system-ui,-apple-system,"Segoe UI",sans-serif`;
    c.textAlign = align || 'left'; c.textBaseline = 'middle';
    c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,0.55)'; c.strokeText(s, x, y);
    c.fillStyle = col; c.fillText(s, x, y);
  }
  function drawHud(c, g, t, topPad) {
    const W = g.W, p = g.p, y0 = 14 + topPad;
    // tim
    // (chừa chỗ góc trái cho nút tạm dừng)
    for (let i = 0; i < p.maxHp; i++) heart(c, 50 + (i % 6) * 15, y0 + 2 + Math.floor(i / 6) * 14, 6.5, i < p.hp ? '#ff1744' : 'rgba(0,0,0,0.35)');
    // sức mạnh
    txt(c, 'P' + p.power, 12, y0 + 30, 13, '#b2ff59');
    // điểm & xu
    txt(c, g.stats.score.toLocaleString('vi-VN'), W - 10, y0, 15, '#fff', 'right');
    txt(c, '🪙 ' + g.stats.coins, W - 10, y0 + 20, 13, '#ffd54f', 'right');
    // tiến độ màn / thời gian vô tận
    if (g.mode === 'campaign') {
      c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(W / 2 - 60, y0 - 4, 120, 6);
      c.fillStyle = '#69f0ae'; c.fillRect(W / 2 - 60, y0 - 4, 120 * g.progress, 6);
      txt(c, g.lv.info.code, W / 2, y0 + 12, 12, '#fff', 'center');
    } else {
      const s = Math.floor(g.t), m = Math.floor(s / 60);
      txt(c, '⏱ ' + m + ':' + String(s % 60).padStart(2, '0'), W / 2, y0 + 2, 15, '#fff', 'center');
    }
    // máu trùm
    const B = g.boss;
    if (B && !B.entering) {
      const bw = W - 40, by = y0 + 38;
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillRect(20, by, bw, 10);
      c.fillStyle = B.mini ? '#ffab40' : '#ff1744'; c.fillRect(20, by, bw * Math.max(0, B.hp / B.maxHp), 10);
      const n = B.B.phases.length;
      c.fillStyle = 'rgba(255,255,255,0.6)';
      for (let i = 1; i < n; i++) c.fillRect(20 + bw * (1 - i / n) - 1, by, 2, 10);
      txt(c, B.B.name, W / 2, by + 20, 12, '#fff', 'center');
    }
    // thông báo giữa màn
    if (g.banner) {
      const b = g.banner, a = Math.min(1, b.t * 2, (b.max - b.t) * 4 + 0.2);
      c.globalAlpha = Math.max(0, a);
      const y = g.H * 0.4;
      c.font = `bold ${b.big ? 22 : 16}px system-ui,sans-serif`;
      const lines = wrap(c, b.text, W - 40);
      const h = lines.length * (b.big ? 28 : 22) + 16;
      c.fillStyle = b.big ? 'rgba(183,28,28,0.75)' : 'rgba(0,0,0,0.55)';
      roundRect(c, 14, y - h / 2, W - 28, h, 12); c.fill();
      lines.forEach((ln, i) => txt(c, ln, W / 2, y - h / 2 + 8 + (i + 0.5) * (b.big ? 28 : 22), b.big ? 22 : 16, '#fff', 'center'));
      c.globalAlpha = 1;
    }
  }
  function wrap(c, s, maxW) {
    const words = s.split(' '), out = []; let cur = '';
    for (const w of words) { const n = cur ? cur + ' ' + w : w; if (c.measureText(n).width > maxW && cur) { out.push(cur); cur = w; } else cur = n; }
    if (cur) out.push(cur);
    return out;
  }
  function roundRect(c, x, y, w, h, r) {
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }

  /* ======================================================================
     VẼ CẢ KHUNG HÌNH
     v = { scale, ox, oy, cw, ch, topPad }
     ====================================================================== */
  function draw(c, g, v, t) {
    c.setTransform(v.dpr, 0, 0, v.dpr, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, v.cw, v.ch);
    c.save();
    let sx = 0, sy = 0;
    if (g.shake > 0 && v.shakeOn) { sx = (Math.random() - 0.5) * g.shake; sy = (Math.random() - 0.5) * g.shake; }
    c.translate(v.ox + sx * v.scale, v.oy + sy * v.scale);
    c.scale(v.scale, v.scale);
    const x0 = -v.ox / v.scale - 10, x1 = (v.cw - v.ox) / v.scale + 10;
    drawBg(c, g.region, g.scroll, x0, x1, g.H, t);
    // làm tối vùng ngoài khung chơi (màn hình ngang)
    if (x0 < -12) {
      c.fillStyle = 'rgba(0,0,0,0.45)';
      c.fillRect(x0, -60, -x0, g.H + 120); c.fillRect(g.W, -60, x1 - g.W, g.H + 120);
      c.fillStyle = 'rgba(255,255,255,0.15)'; c.fillRect(-2, -60, 2, g.H + 120); c.fillRect(g.W, -60, 2, g.H + 120);
    }
    // quái mặt đất vẽ trước
    for (const e of g.enemies) if (e.mv === 'scroll') drawEnemy(c, e, g, t);
    drawItems(c, g, t);
    for (const e of g.enemies) if (e.mv !== 'scroll') drawEnemy(c, e, g, t);
    if (g.boss) drawBoss(c, g.boss, g, t);
    drawPlayerBullets(c, g);
    drawDrones(c, g, t);
    // máy bay người chơi
    const p = g.p;
    if (p.alive) {
      const blink = p.inv > 0 && Math.floor(t * 14) % 2 === 0;
      if (g.skillT > 0 && g.skill === 'bao') circle(c, p.x, p.y, 26 + Math.sin(t * 20) * 3, 'rgba(255,145,0,0.25)');
      c.globalAlpha = blink ? 0.35 : 1;
      drawPlane(c, g.plane, p.x, p.y, 1, p.bank, t);
      c.globalAlpha = 1;
      if (g.skillT > 0 && g.skill === 'khienthan') {
        c.strokeStyle = 'rgba(128,216,255,0.9)'; c.lineWidth = 3;
        c.beginPath(); c.arc(p.x, p.y, 40, 0, TAU); c.stroke();
        circle(c, p.x, p.y, 40, 'rgba(128,216,255,0.18)');
      }
      // "tim" máy bay: chấm duy nhất bị trúng đạn
      circle(c, p.x, p.y, PD.CB.HITBOX + 1.5, '#ff1744');
      circle(c, p.x, p.y, PD.CB.HITBOX - 1, '#fff');
    }
    drawLasers(c, g, t);
    drawEnemyBullets(c, g);
    drawFx(c, g);
    if (g.skillT > 0 && g.skill === 'dongho') { c.fillStyle = 'rgba(80,140,255,0.13)'; c.fillRect(x0, -60, x1 - x0, g.H + 120); }
    if (g.flash > 0) { c.fillStyle = `rgba(255,255,255,${g.flash * 0.6})`; c.fillRect(x0, -60, x1 - x0, g.H + 120); }
    drawHud(c, g, t, v.topPad || 0);
    c.restore();
  }

  PD.Render = { draw, drawPlane, drawEnemy, drawBoss, drawBg, heart };
})();
