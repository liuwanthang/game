// =====================================================================
//  NINJA MÂY TRẮNG — VẼ BẰNG CANVAS 2D
//  Mọi nhân vật, quái, ô gạch đều vẽ bằng hình khối, không dùng ảnh.
//  Toạ độ thế giới: 1 ô = 32 đơn vị. Hàm draw() nhận khung nhìn và game.
// =====================================================================
var NJ = (globalThis.NJ = globalThis.NJ || {});

(function () {
  const CB = NJ.CB, T = NJ.T, O = CB.O;
  const TAU = Math.PI * 2;

  const R = (NJ.Render = {
    cam: { x: 0, y: 0, shake: 0 },
    tileCache: null, tileKey: '',
    inputMode: 'pc',
  });

  // Số giả ngẫu nhiên cố định theo vị trí (để trang trí không nhấp nháy)
  function hash(x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function rr(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function circle(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); }
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fill(); }
  NJ.ve = { rr, circle, ell, hash };

  // ---------------------------------------------------------------
  //  BỘ ĐỆM Ô GẠCH (vẽ sẵn mỗi loại ô ra canvas nhỏ đúng độ phân giải)
  // ---------------------------------------------------------------
  function makeTiles(th, px) {
    const mk = (fn) => {
      const cv = document.createElement('canvas');
      cv.width = cv.height = px;
      const c = cv.getContext('2d');
      c.scale(px / O, px / O);
      fn(c);
      return cv;
    };
    const t = {};
    t.fill = mk((c) => {
      c.fillStyle = th.dat; c.fillRect(0, 0, 32, 32);
      c.fillStyle = th.datToi;
      for (let k = 0; k < 4; k++) c.fillRect(4 + ((k * 11) % 24), 6 + ((k * 7) % 20), 5, 3);
      c.fillStyle = 'rgba(0,0,0,0.08)'; c.fillRect(0, 30, 32, 2);
    });
    t.top = mk((c) => {
      c.fillStyle = th.dat; c.fillRect(0, 0, 32, 32);
      c.fillStyle = th.datToi; c.fillRect(6, 18, 6, 3); c.fillRect(20, 24, 5, 3);
      c.fillStyle = th.co; c.fillRect(0, 0, 32, 10);
      c.fillStyle = th.coSang; c.fillRect(0, 0, 32, 3);
      c.fillStyle = th.co;
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(k * 8, 9); c.lineTo(k * 8 + 4, 14); c.lineTo(k * 8 + 8, 9); c.fill(); }
    });
    t.brick = mk((c) => {
      c.fillStyle = th.gach; c.fillRect(0, 0, 32, 32);
      c.strokeStyle = th.datToi; c.lineWidth = 2;
      c.strokeRect(1, 1, 30, 14); c.strokeRect(-15, 17, 30, 14); c.strokeRect(17, 17, 30, 14);
    });
    t.oneway = mk((c) => {
      c.fillStyle = '#b07a43'; rr(c, 0, 0, 32, 11, 3); c.fill();
      c.fillStyle = '#d29a5c'; c.fillRect(2, 1, 28, 3);
      c.fillStyle = '#7a4f28'; c.fillRect(6, 11, 4, 5); c.fillRect(22, 11, 4, 5);
    });
    t.crumble = mk((c) => {
      c.fillStyle = '#a8957c'; rr(c, 0, 0, 32, 14, 3); c.fill();
      c.strokeStyle = '#6e5e4a'; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(8, 0); c.lineTo(12, 7); c.lineTo(9, 14); c.moveTo(22, 0); c.lineTo(19, 8); c.lineTo(24, 14); c.stroke();
    });
    t.spike = mk((c) => {
      c.fillStyle = '#c9d2dc';
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(k * 8, 32); c.lineTo(k * 8 + 4, 12); c.lineTo(k * 8 + 8, 32); c.fill(); }
      c.fillStyle = '#8a96a6';
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(k * 8 + 4, 12); c.lineTo(k * 8 + 8, 32); c.lineTo(k * 8 + 5, 32); c.fill(); }
    });
    t.cspike = mk((c) => {
      c.fillStyle = '#c9d2dc';
      for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(k * 8, 0); c.lineTo(k * 8 + 4, 20); c.lineTo(k * 8 + 8, 0); c.fill(); }
    });
    t.crack = mk((c) => {
      c.fillStyle = '#b89a72'; c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#9c7f5a'; c.fillRect(0, 0, 32, 3); c.fillRect(0, 0, 3, 32);
      c.strokeStyle = '#5a4430'; c.lineWidth = 2;
      c.beginPath(); c.moveTo(4, 6); c.lineTo(14, 14); c.lineTo(10, 24); c.moveTo(14, 14); c.lineTo(26, 10); c.lineTo(28, 22); c.stroke();
    });
    t.gate = mk((c) => {
      c.fillStyle = '#8a5a2c'; c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#6a4220'; c.fillRect(0, 0, 32, 2); c.fillRect(0, 14, 32, 4);
      c.fillStyle = '#e0b040'; c.fillRect(3, 3, 4, 4); c.fillRect(25, 3, 4, 4); c.fillRect(3, 24, 4, 4); c.fillRect(25, 24, 4, 4);
      c.fillStyle = '#5a3818'; c.fillRect(15, 0, 2, 32);
    });
    t.ice = mk((c) => {
      c.fillStyle = th.dat; c.fillRect(0, 0, 32, 32);
      c.fillStyle = '#bfe6ff'; c.fillRect(0, 0, 32, 12);
      c.fillStyle = '#ffffff'; c.fillRect(3, 2, 12, 3); c.fillRect(20, 5, 7, 2);
    });
    return t;
  }

  // ---------------------------------------------------------------
  //  NỀN TRỜI & CẢNH XA (cuộn chậm hơn để tạo chiều sâu)
  // ---------------------------------------------------------------
  function drawBackground(c, g, vw, vh, cam, s) {
    const th = NJ.THE_GIOI[g.lv.w];
    const grd = c.createLinearGradient(0, 0, 0, vh);
    grd.addColorStop(0, th.troi[0]); grd.addColorStop(1, th.troi[1]);
    c.fillStyle = grd; c.fillRect(0, 0, vw, vh);
    const w = g.lv.w, t = g.time;
    // Mặt trời / mặt trăng
    if (w === 4) { circle(c, vw * 0.8, vh * 0.2, 40 * s, '#f4eedc'); circle(c, vw * 0.8 - 12 * s, vh * 0.2 - 6 * s, 36 * s, th.troi[0]); }
    else if (w === 2) { circle(c, vw * 0.75, vh * 0.25, 50 * s, 'rgba(255,140,60,0.35)'); }
    else circle(c, vw * 0.82, vh * 0.18, 34 * s, w === 1 ? '#ffe7a0' : '#fff6c8');
    // Mây
    if (w !== 4) {
      c.fillStyle = w === 2 ? 'rgba(80,40,40,0.5)' : 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 6; k++) {
        const x = ((k * 330 - cam.x * 0.1 * s + t * 8 * s) % (vw + 300) + vw + 300) % (vw + 300) - 150;
        const y = (30 + (k * 53) % 120) * s;
        c.beginPath(); c.ellipse(x, y, 60 * s, 16 * s, 0, 0, TAU); c.ellipse(x + 30 * s, y - 10 * s, 36 * s, 16 * s, 0, 0, TAU); c.fill();
      }
    }
    // Dãy núi xa
    const layer = (col, f, base, amp, seed) => {
      c.fillStyle = col; c.beginPath(); c.moveTo(0, vh);
      const off = cam.x * f;
      for (let x = 0; x <= vw + 20; x += 20) {
        const wx = (x / s + off) / 90;
        const y = base + (Math.sin(wx + seed) * 0.6 + Math.sin(wx * 2.3 + seed * 2) * 0.3 + Math.sin(wx * 0.5) * 0.5) * amp;
        c.lineTo(x, y);
      }
      c.lineTo(vw, vh); c.fill();
    };
    const yb = vh - (cam.y > 0 ? 0 : 0);
    layer(th.nui, 0.15, yb * 0.55, 50 * s, 1);
    // Cảnh giữa theo thế giới
    const mid = 0.35;
    const off = cam.x * mid * s;
    if (w === 0) { // rừng tre
      for (let k = 0; k < 22; k++) {
        const x = ((k * 97 * s - off) % (vw + 200) + vw + 200) % (vw + 200) - 100;
        c.fillStyle = k % 2 ? '#6fbf6a' : '#5aa85a';
        c.fillRect(x, 0, 9 * s, vh);
        c.fillStyle = '#4c8f4c';
        for (let y = (k * 37) % 60; y < vh; y += 60 * s) c.fillRect(x - 1, y, 11 * s, 3 * s);
      }
    } else if (w === 1) { // mái thành
      for (let k = 0; k < 6; k++) {
        const x = ((k * 260 * s - off) % (vw + 400) + vw + 400) % (vw + 400) - 200;
        const y = vh * 0.5 + (k % 3) * 20 * s;
        c.fillStyle = '#8a5a3c'; c.fillRect(x + 20 * s, y, 100 * s, vh);
        c.fillStyle = '#5a2e22';
        c.beginPath(); c.moveTo(x, y + 10 * s); c.lineTo(x + 70 * s, y - 34 * s); c.lineTo(x + 140 * s, y + 10 * s); c.fill();
        c.beginPath(); c.moveTo(x + 15 * s, y - 34 * s); c.lineTo(x + 70 * s, y - 64 * s); c.lineTo(x + 125 * s, y - 34 * s); c.fill();
        c.fillStyle = '#ffd88a'; c.fillRect(x + 60 * s, y + 20 * s, 18 * s, 22 * s);
      }
    } else if (w === 2) { // núi lửa
      const x = vw * 0.5 - ((cam.x * 0.08 * s) % vw);
      c.fillStyle = '#3a1c1c';
      c.beginPath(); c.moveTo(x - 260 * s, vh); c.lineTo(x - 50 * s, vh * 0.35); c.lineTo(x + 50 * s, vh * 0.35); c.lineTo(x + 260 * s, vh); c.fill();
      circle(c, x, vh * 0.33, (22 + Math.sin(t * 3) * 4) * s, 'rgba(255,120,40,0.6)');
      for (let k = 0; k < 4; k++) circle(c, x + Math.sin(t + k) * 20 * s, vh * 0.3 - ((t * 30 + k * 40) % 160) * s, (10 + k * 4) * s, 'rgba(60,40,40,0.35)');
    } else if (w === 3) { // rừng thông tuyết
      for (let k = 0; k < 14; k++) {
        const x = ((k * 140 * s - off) % (vw + 300) + vw + 300) % (vw + 300) - 150;
        const y = vh * 0.62 + (k % 3) * 18 * s;
        c.fillStyle = '#6a8fb0';
        for (let j = 0; j < 3; j++) { c.beginPath(); c.moveTo(x - (36 - j * 8) * s, y - j * 26 * s); c.lineTo(x, y - (50 + j * 26) * s); c.lineTo(x + (36 - j * 8) * s, y - j * 26 * s); c.fill(); }
        c.fillStyle = '#ffffff';
        c.beginPath(); c.moveTo(x - 10 * s, y - 92 * s); c.lineTo(x, y - 102 * s); c.lineTo(x + 10 * s, y - 92 * s); c.fill();
      }
      c.fillStyle = 'rgba(255,255,255,0.8)';
      for (let k = 0; k < 40; k++) {
        const x = (hash(k, 3) * vw + t * 20 * s + Math.sin(t + k) * 10) % vw;
        const y = (hash(k, 7) * vh + t * 40 * s) % vh;
        c.fillRect(x, y, 3 * s, 3 * s);
      }
    } else { // lâu đài bóng tối
      for (let k = 0; k < 5; k++) {
        const x = ((k * 300 * s - off) % (vw + 400) + vw + 400) % (vw + 400) - 200;
        const y = vh * 0.45 + (k % 2) * 30 * s;
        c.fillStyle = '#241b3e';
        c.fillRect(x, y, 70 * s, vh); c.fillRect(x + 90 * s, y + 40 * s, 50 * s, vh);
        c.beginPath(); c.moveTo(x - 6 * s, y); c.lineTo(x + 35 * s, y - 60 * s); c.lineTo(x + 76 * s, y); c.fill();
        c.fillStyle = '#ffcf6a'; c.fillRect(x + 28 * s, y + 30 * s, 12 * s, 16 * s);
      }
    }
    layer(th.nui2, 0.5, vh * 0.85, 30 * s, 4);
  }

  // ---------------------------------------------------------------
  //  NINJA MÂY TRẮNG
  // ---------------------------------------------------------------
  function bangColor(cos, t) {
    if (cos.bang === 'cauvong') return `hsl(${(t * 200) % 360},90%,55%)`;
    return cos.bang;
  }
  function drawNinja(c, p, g, cos) {
    if (p.dead) return;
    if (p.inv > 0 && !p.shadow && Math.floor(g.time * 16) % 2 === 0) return;
    const t = g.time;
    const cx = p.x + p.w / 2, by = p.y + p.h;
    c.save();
    c.translate(cx, by);
    let sx = p.face, sy = 1;
    if (p.landT > 0) { sy = 0.85; }
    if (p.dashT > 0) { sy = 0.8; }
    c.scale(sx * (p.dashT > 0 ? 1.25 : 1), sy);
    if (p.shadow) c.globalAlpha = 0.65;
    const ao = p.shadow ? '#3a2266' : cos.ao;
    const ao2 = p.shadow ? '#2a1850' : shade(cos.ao);
    const band = p.shadow ? '#a07aff' : bangColor(cos, t);
    // Khăn bay phía sau
    const wave = Math.sin(t * 14) * 3;
    c.strokeStyle = band; c.lineWidth = 3.5; c.lineCap = 'round';
    c.beginPath(); c.moveTo(-6, -24); c.quadraticCurveTo(-14, -26 + wave, -20, -20 - wave); c.stroke();
    c.beginPath(); c.moveTo(-6, -23); c.quadraticCurveTo(-12, -18 + wave, -18, -14 + wave); c.stroke();
    // Chân
    const run = p.onGround && Math.abs(p.vx) > 20;
    const ph = p.runT * 1.4;
    const l1 = run ? Math.sin(ph) * 5 : 0, l2 = run ? -Math.sin(ph) * 5 : 0;
    c.fillStyle = ao2;
    if (!p.onGround && p.wallDir === 0) { rr(c, -7, -8, 6, 7, 2); c.fill(); rr(c, 1, -10, 6, 7, 2); c.fill(); }
    else { rr(c, -6 + l1, -7, 6, 7, 2); c.fill(); rr(c, 1 + l2, -7, 6, 7, 2); c.fill(); }
    // Thân
    c.fillStyle = ao; rr(c, -8, -17, 16, 11, 4); c.fill();
    c.fillStyle = band; c.fillRect(-8, -10, 16, 2.5);
    // Tay
    c.fillStyle = ao2;
    if (p.throwAnim > 0) { rr(c, 4, -16, 10, 4, 2); c.fill(); }
    else { const a = run ? Math.sin(ph) * 3 : 0; circle(c, 7, -12 + a, 3, ao2); circle(c, -7, -12 - a, 3, ao2); }
    // Đầu
    circle(c, 0, -24, 10.5, ao);
    c.fillStyle = '#ffe0c4'; rr(c, -5, -28, 14, 7, 3); c.fill();
    c.fillStyle = band; c.fillRect(-10.5, -33, 21, 3.5);
    // Mắt
    c.fillStyle = '#222';
    if (p.inv > 0 && !p.shadow) { c.fillRect(0, -25.5, 3, 1.5); c.fillRect(5, -25.5, 3, 1.5); }
    else { rr(c, 0.5, -27, 2.6, 3.6, 1.2); c.fill(); rr(c, 5.5, -27, 2.6, 3.6, 1.2); c.fill(); }
    c.restore();
  }
  function shade(hex) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, (n >> 16) - 40), g = Math.max(0, ((n >> 8) & 255) - 40), b = Math.max(0, (n & 255) - 30);
    return `rgb(${r},${g},${b})`;
  }

  // ---------------------------------------------------------------
  //  QUÁI
  // ---------------------------------------------------------------
  function eyes(c, x, y, dir, r, col) {
    circle(c, x, y, r, '#fff'); circle(c, x + dir * r * 0.35, y, r * 0.55, col || '#222');
  }
  function drawEnemy(c, e, g) {
    if (!e.alive || e.hidden) return;
    const cx = e.x + e.w / 2, by = e.y + e.h, t = g.time + e.hx * 0.01, d = e.dir;
    c.save();
    if (e.flash > 0) c.globalAlpha = 0.5;
    const col = e.clone ? '#4a2a7a' : e.def.mau;
    switch (e.q) {
      case 'soc': {
        ell(c, cx - d * 9, by - 16, 7, 11, '#a85f2a');
        ell(c, cx - d * 11, by - 24, 6, 5, '#c8783a');
        ell(c, cx, by - 8, 10, 8, col);
        circle(c, cx + d * 7, by - 13, 6, col);
        ell(c, cx + d * 4, by - 19, 2.5, 3.5, col);
        eyes(c, cx + d * 9, by - 14, d, 2.2);
        const f = Math.sin(t * 16) * 2;
        ell(c, cx - 4 + f, by - 1, 3, 2, '#7a4520'); ell(c, cx + 4 - f, by - 1, 3, 2, '#7a4520');
        break;
      }
      case 'ech': {
        const j = e.onGround ? 0 : 3;
        ell(c, cx, by - 8 - j, 12, 8 + j, col);
        ell(c, cx, by - 6 - j, 8, 4, '#b7f0a0');
        eyes(c, cx - 5, by - 16 - j, d, 3.5); eyes(c, cx + 5, by - 16 - j, d, 3.5);
        c.strokeStyle = '#225522'; c.lineWidth = 1.5; c.beginPath(); c.arc(cx, by - 10 - j, 5, 0.2, Math.PI - 0.2); c.stroke();
        break;
      }
      case 'ong': case 'doiBang': case 'doi': {
        if (e.q === 'ong') {
          const wv = Math.sin(t * 40) * 4;
          ell(c, cx - 3, e.y + 1 - wv * 0.3, 6, 4 + wv * 0.4, 'rgba(255,255,255,0.8)');
          ell(c, cx, e.y + 10, 11, 8, col);
          c.fillStyle = '#332'; c.fillRect(cx - 3, e.y + 3, 3, 14); c.fillRect(cx + 3, e.y + 3, 3, 14);
          eyes(c, cx + d * 6, e.y + 8, d, 2.5);
          c.fillStyle = '#332'; c.beginPath(); c.moveTo(cx - d * 11, e.y + 9); c.lineTo(cx - d * 16, e.y + 10); c.lineTo(cx - d * 11, e.y + 12); c.fill();
        } else {
          const wv = Math.sin(t * (e.st === 'idle' ? 8 : 22)) * 7;
          c.fillStyle = col;
          c.beginPath(); c.moveTo(cx, e.y + 8); c.lineTo(cx - 16, e.y + 2 + wv); c.lineTo(cx - 10, e.y + 12); c.lineTo(cx - 4, e.y + 10); c.fill();
          c.beginPath(); c.moveTo(cx, e.y + 8); c.lineTo(cx + 16, e.y + 2 + wv); c.lineTo(cx + 10, e.y + 12); c.lineTo(cx + 4, e.y + 10); c.fill();
          circle(c, cx, e.y + 9, 7, col);
          circle(c, cx - 3, e.y + 8, 1.8, '#ff4a4a'); circle(c, cx + 3, e.y + 8, 1.8, '#ff4a4a');
        }
        break;
      }
      case 'linh': {
        c.fillStyle = '#7a5230'; c.fillRect(cx + d * 10, by - 34, 2.5, 30);
        c.fillStyle = '#ccc'; c.beginPath(); c.moveTo(cx + d * 11, by - 40); c.lineTo(cx + d * 8, by - 33); c.lineTo(cx + d * 14, by - 33); c.fill();
        rr(c, cx - 9, by - 22, 18, 18, 4); c.fillStyle = col; c.fill();
        c.fillStyle = '#c03a2a'; c.fillRect(cx - 9, by - 15, 18, 4);
        circle(c, cx, by - 25, 7, '#e8c79a');
        c.fillStyle = '#5a5a66'; c.beginPath(); c.arc(cx, by - 27, 8, Math.PI, 0); c.fill();
        eyes(c, cx + d * 3, by - 24, d, 2);
        c.fillStyle = '#5a3a20'; c.fillRect(cx - 7, by - 4, 5, 4); c.fillRect(cx + 2, by - 4, 5, 4);
        break;
      }
      case 'cung': {
        c.fillStyle = '#8a6a3a'; c.fillRect(cx - 1.5, by - 30, 3, 30);
        c.fillRect(cx - 12, by - 22, 24, 3);
        rr(c, cx - 8, by - 24, 16, 14, 3); c.fillStyle = '#c9a86a'; c.fill();
        circle(c, cx, by - 27, 7, '#e8d29a');
        c.fillStyle = '#c99a3a'; c.beginPath(); c.moveTo(cx - 13, by - 29); c.lineTo(cx, by - 38); c.lineTo(cx + 13, by - 29); c.fill();
        eyes(c, cx + d * 3, by - 27, d, 1.8);
        c.strokeStyle = '#5a3a1a'; c.lineWidth = 2; c.beginPath(); c.arc(cx + d * 12, by - 20, 9, d > 0 ? -1.3 : Math.PI - 1.3, d > 0 ? 1.3 : Math.PI + 1.3); c.stroke();
        break;
      }
      case 'slime': {
        const sq = 1 + Math.sin(t * 6) * 0.12;
        c.fillStyle = col; c.beginPath(); c.ellipse(cx, by - 8 * sq, 12 / sq, 9 * sq, 0, Math.PI, 0); c.lineTo(cx + 12 / sq, by); c.lineTo(cx - 12 / sq, by); c.fill();
        circle(c, cx - 3, by - 14 * sq, 3, '#ffd07a');
        eyes(c, cx + d * 3 - 3, by - 9, d, 2.5); eyes(c, cx + d * 3 + 3, by - 9, d, 2.5);
        break;
      }
      case 'rua': {
        ell(c, cx + d * 13, by - 8, 5, 5, '#9aa86a');
        c.fillStyle = col; c.beginPath(); c.ellipse(cx, by - 6, 15, 13, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#d9d2c4';
        for (let k = -2; k <= 2; k++) { const a = Math.PI + (k + 2.5) * (Math.PI / 6); const x = cx + Math.cos(a) * 14, y = by - 6 + Math.sin(a) * 12; c.beginPath(); c.moveTo(x - 3, y + 2); c.lineTo(x + Math.cos(a) * 7, y + Math.sin(a) * 7); c.lineTo(x + 3, y + 2); c.fill(); }
        eyes(c, cx + d * 14, by - 9, d, 1.8);
        c.fillStyle = '#5a6a3a'; c.fillRect(cx - 12, by - 6, 24, 4);
        break;
      }
      case 'lua': {
        const r = 10 + Math.sin(t * 20) * 1.5;
        circle(c, cx, e.y + 10, r + 4, 'rgba(255,90,20,0.45)');
        circle(c, cx, e.y + 10, r, '#ff8a1a'); circle(c, cx, e.y + 8, r * 0.6, '#ffe04a');
        eyes(c, cx - 3, e.y + 9, 0, 2); eyes(c, cx + 3, e.y + 9, 0, 2);
        break;
      }
      case 'cut': {
        c.save(); c.translate(cx, by - 10); c.rotate(d * 1.2);
        ell(c, 0, 0, 10, 13, col); ell(c, d * 2, 2, 6, 9, '#fff');
        c.restore();
        circle(c, cx + d * 9, by - 15, 6, col);
        eyes(c, cx + d * 11, by - 16, d, 2);
        c.fillStyle = '#ff9a2a'; c.beginPath(); c.moveTo(cx + d * 14, by - 15); c.lineTo(cx + d * 20, by - 13); c.lineTo(cx + d * 14, by - 11); c.fill();
        break;
      }
      case 'tuyet': {
        circle(c, cx, by - 9, 11, '#fff'); circle(c, cx, by - 24, 8, '#fff');
        c.fillStyle = '#334'; c.fillRect(cx - 8, by - 34, 16, 3); c.fillRect(cx - 5, by - 42, 10, 9);
        c.fillStyle = '#ff8a2a'; c.beginPath(); c.moveTo(cx, by - 24); c.lineTo(cx + d * 9, by - 23); c.lineTo(cx, by - 21); c.fill();
        circle(c, cx - 3, by - 27, 1.5, '#222'); circle(c, cx + 3, by - 27, 1.5, '#222');
        c.strokeStyle = '#6a4a2a'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + d * 8, by - 14); c.lineTo(cx + d * 18, by - (e.shoot > 0 ? 26 : 18)); c.stroke();
        break;
      }
      case 'ninja': {
        const run = Math.sin(t * 14) * 4;
        ell(c, cx, by - 16, 16, 20, 'rgba(210,190,255,0.22)');
        c.fillStyle = col; rr(c, cx - 5 + run * 0.5, by - 7, 5, 7, 2); c.fill(); rr(c, cx + 1 - run * 0.5, by - 7, 5, 7, 2); c.fill();
        rr(c, cx - 8, by - 17, 16, 11, 4); c.fill();
        circle(c, cx, by - 23, 10, col);
        c.fillStyle = e.clone ? '#b48aff' : '#ff3a3a'; c.fillRect(cx - 10, by - 32, 20, 3);
        c.fillStyle = '#ff4a4a'; c.fillRect(cx + d * 2, by - 25, 3, 2); c.fillRect(cx + d * 7 - 1, by - 25, 3, 2);
        break;
      }
      case 'ma': {
        c.globalAlpha *= 0.85;
        c.fillStyle = col; c.beginPath(); c.arc(cx, e.y + 12, 12, Math.PI, 0);
        for (let k = 0; k <= 4; k++) c.lineTo(cx + 12 - k * 6, e.y + 24 + (k % 2 ? -4 : 0) + Math.sin(t * 6 + k) * 2);
        c.fill();
        circle(c, cx - 4, e.y + 11, 2.5, '#333'); circle(c, cx + 4, e.y + 11, 2.5, '#333');
        ell(c, cx, e.y + 17, 3, 2, '#333');
        break;
      }
      case 'nhen': {
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(cx, e.y); c.lineTo(cx, e.hy - 9 * O); c.stroke();
        c.strokeStyle = '#2a1a3a'; c.lineWidth = 2;
        for (let k = 0; k < 4; k++) {
          const a = Math.sin(t * 10 + k) * 2;
          c.beginPath(); c.moveTo(cx, e.y + 10); c.lineTo(cx - 13, e.y + 4 + k * 4 + a); c.lineTo(cx - 15, e.y + 10 + k * 4); c.stroke();
          c.beginPath(); c.moveTo(cx, e.y + 10); c.lineTo(cx + 13, e.y + 4 + k * 4 - a); c.lineTo(cx + 15, e.y + 10 + k * 4); c.stroke();
        }
        circle(c, cx, e.y + 10, 9, col);
        circle(c, cx - 3, e.y + 12, 2, '#ff4a4a'); circle(c, cx + 3, e.y + 12, 2, '#ff4a4a');
        break;
      }
    }
    c.restore();
  }

  // ---------------------------------------------------------------
  //  TRÙM
  // ---------------------------------------------------------------
  function drawBoss(c, b, g) {
    if (b.dead && b.deadT > 2.2) return;
    const t = g.time, f = b.face;
    const cx = b.x + b.w / 2, by = b.y + b.h;
    c.save();
    if (b.flash > 0) c.globalAlpha = 0.55;
    if (b.dead) c.globalAlpha = Math.max(0, 1 - b.deadT / 2.2);
    if (b.id === 'ninja') c.globalAlpha *= b.alpha;
    const telegraph = (b.st === 'wind' || b.st === 'aim' || (b.st === 'slash' && b.t < 0.85) || (b.st === 'icicles' && b.shots === 0));
    const shakeX = telegraph ? Math.sin(t * 60) * 2 : 0;
    c.translate(shakeX, 0);
    switch (b.id) {
      case 'gau': {
        const st = b.st === 'stun';
        ell(c, cx, by - 26, 34, 28, '#7b5230');
        ell(c, cx, by - 22, 22, 18, '#c8a070');
        circle(c, cx + f * 22, by - 50, 20, '#7b5230');
        circle(c, cx + f * 10, by - 66, 8, '#7b5230'); circle(c, cx + f * 32, by - 64, 8, '#7b5230');
        circle(c, cx + f * 10, by - 66, 4, '#c8a070'); circle(c, cx + f * 32, by - 64, 4, '#c8a070');
        ell(c, cx + f * 34, by - 44, 8, 6, '#c8a070'); circle(c, cx + f * 39, by - 46, 3, '#222');
        if (st) {
          c.strokeStyle = '#222'; c.lineWidth = 2;
          for (const ex of [16, 28]) { c.beginPath(); c.moveTo(cx + f * ex - 3, by - 55); c.lineTo(cx + f * ex + 3, by - 49); c.moveTo(cx + f * ex + 3, by - 55); c.lineTo(cx + f * ex - 3, by - 49); c.stroke(); }
          for (let k = 0; k < 3; k++) { const a = t * 4 + k * 2.1; drawStar(c, cx + f * 22 + Math.cos(a) * 22, by - 74 + Math.sin(a) * 6, 5, '#ffe04a'); }
        } else {
          eyes(c, cx + f * 16, by - 53, f, 4); eyes(c, cx + f * 28, by - 53, f, 4);
          c.strokeStyle = '#3a2210'; c.lineWidth = 3;
          c.beginPath(); c.moveTo(cx + f * 11, by - 61); c.lineTo(cx + f * 20, by - 58); c.moveTo(cx + f * 33, by - 61); c.lineTo(cx + f * 25, by - 58); c.stroke();
        }
        const leg = b.st === 'charge' ? Math.sin(t * 30) * 6 : Math.sin(t * 8) * 3 * (b.vx ? 1 : 0);
        ell(c, cx - 18 + leg, by - 5, 10, 6, '#5b3a20'); ell(c, cx + 18 - leg, by - 5, 10, 6, '#5b3a20');
        c.fillStyle = '#5cb84a'; c.save(); c.translate(cx - f * 28, by - 36); c.rotate(-f * 0.4); c.fillRect(-3, -30, 6, 50);
        c.fillStyle = '#3a8a3a'; c.fillRect(-4, -10, 8, 3); c.fillRect(-4, 8, 8, 3); c.restore();
        break;
      }
      case 'tuong': {
        c.fillStyle = '#6b6660'; rr(c, cx - 22, by - 52, 44, 44, 8); c.fill();
        c.fillStyle = '#8f8a83'; rr(c, cx - 18, by - 48, 36, 18, 5); c.fill();
        c.fillStyle = '#b03a2a'; c.fillRect(cx - 22, by - 28, 44, 6);
        circle(c, cx, by - 60, 14, '#c9b49a');
        c.fillStyle = '#4a4640'; c.beginPath(); c.arc(cx, by - 63, 16, Math.PI, 0); c.fill();
        c.fillStyle = '#e0b040'; c.beginPath(); c.moveTo(cx - 4, by - 79); c.lineTo(cx, by - 92); c.lineTo(cx + 4, by - 79); c.fill();
        eyes(c, cx + f * 4, by - 59, f, 3, '#a00'); eyes(c, cx + f * 10, by - 59, f, 3, '#a00');
        c.fillStyle = '#4a4640'; c.fillRect(cx - 18, by - 8, 14, 8); c.fillRect(cx + 4, by - 8, 14, 8);
        if (b.guard) {
          c.fillStyle = '#a07a40'; rr(c, cx + f * 22 - 9, by - 66, 18, 56, 6); c.fill();
          c.fillStyle = '#e0b040'; circle(c, cx + f * 22, by - 38, 6, '#e0b040');
        } else {
          c.fillStyle = '#7a5230'; c.fillRect(cx + f * 26 - 2, by - 80, 4, 74);
        }
        break;
      }
      case 'rong': {
        const wv = Math.sin(t * (b.st === 'rest' ? 3 : 10)) * 14;
        c.fillStyle = '#a02a1a';
        c.beginPath(); c.moveTo(cx - 6, by - 32); c.lineTo(cx - 40, by - 50 - wv); c.lineTo(cx - 20, by - 24); c.fill();
        c.beginPath(); c.moveTo(cx + 6, by - 32); c.lineTo(cx + 40, by - 50 - wv); c.lineTo(cx + 20, by - 24); c.fill();
        ell(c, cx, by - 22, 26, 18, '#e0442a');
        ell(c, cx, by - 18, 16, 10, '#ffb06a');
        c.fillStyle = '#e0442a'; c.beginPath(); c.moveTo(cx - f * 22, by - 20); c.lineTo(cx - f * 44, by - 30 + Math.sin(t * 5) * 6); c.lineTo(cx - f * 22, by - 12); c.fill();
        circle(c, cx + f * 26, by - 34, 14, '#e0442a');
        ell(c, cx + f * 38, by - 30, 8, 6, '#ff7a4a');
        c.fillStyle = '#ffe0a0'; c.beginPath(); c.moveTo(cx + f * 20, by - 46); c.lineTo(cx + f * 16, by - 58); c.lineTo(cx + f * 26, by - 47); c.fill();
        c.beginPath(); c.moveTo(cx + f * 30, by - 46); c.lineTo(cx + f * 32, by - 58); c.lineTo(cx + f * 36, by - 45); c.fill();
        if (b.st === 'rest') { c.strokeStyle = '#222'; c.lineWidth = 2; c.beginPath(); c.moveTo(cx + f * 24, by - 37); c.lineTo(cx + f * 32, by - 37); c.stroke(); drawStar(c, cx + f * 26, by - 64 + Math.sin(t * 5) * 3, 5, '#ffe04a'); }
        else eyes(c, cx + f * 29, by - 37, f, 3.5, '#a00');
        if (b.st === 'spit' || b.st === 'aim') circle(c, cx + f * 44, by - 30, 5 + Math.sin(t * 30) * 2, 'rgba(255,200,60,0.8)');
        break;
      }
      case 'yeu': {
        const up = b.st === 'icicles' && b.t < 1.2;
        ell(c, cx, by - 30, 28, 30, '#e8f4ff');
        ell(c, cx + f * 4, by - 46, 16, 14, '#6fa8dc');
        eyes(c, cx + f * 0, by - 48, f, 4, '#06a'); eyes(c, cx + f * 10, by - 48, f, 4, '#06a');
        c.fillStyle = '#fff'; c.fillRect(cx + f * 0 - 5, by - 38, 14 * f, 3);
        c.fillStyle = '#e8f4ff';
        if (up) { ell(c, cx - 26, by - 70, 8, 18, '#e8f4ff'); ell(c, cx + 26, by - 70, 8, 18, '#e8f4ff'); }
        else { ell(c, cx - 28, by - 26, 8, 18, '#e8f4ff'); ell(c, cx + 28, by - 26, 8, 18, '#e8f4ff'); }
        ell(c, cx - 14, by - 4, 11, 6, '#cfe0f2'); ell(c, cx + 14, by - 4, 11, 6, '#cfe0f2');
        c.fillStyle = '#ffffff'; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(cx + k * 8 - 4, by - 58); c.lineTo(cx + k * 8, by - 66 - (k % 2 ? 0 : 4)); c.lineTo(cx + k * 8 + 4, by - 58); c.fill(); }
        break;
      }
      case 'ninja': {
        const sl = b.st === 'slash' && b.t > 0.85;
        ell(c, cx, by - 22, 24, 28, 'rgba(210,190,255,0.22)');
        c.strokeStyle = '#a07aff'; c.lineWidth = 4; c.lineCap = 'round';
        const wv = Math.sin(t * 12) * 4;
        c.beginPath(); c.moveTo(cx - f * 6, by - 33); c.quadraticCurveTo(cx - f * 20, by - 34 + wv, cx - f * 30, by - 26 - wv); c.stroke();
        c.fillStyle = '#1a1030'; rr(c, cx - 7, by - 10, 6, 10, 2); c.fill(); rr(c, cx + 1, by - 10, 6, 10, 2); c.fill();
        rr(c, cx - 11, by - 24, 22, 16, 5); c.fill();
        circle(c, cx, by - 31, 12, '#1a1030');
        c.fillStyle = '#a07aff'; c.fillRect(cx - 12, by - 40, 24, 4);
        c.fillStyle = '#ffe04a'; c.fillRect(cx + f * 2 - 2, by - 33, 4, 2.5); c.fillRect(cx + f * 8 - 2, by - 33, 4, 2.5);
        c.strokeStyle = '#ccd'; c.lineWidth = 3;
        if (sl) { c.beginPath(); c.moveTo(cx + f * 8, by - 18); c.lineTo(cx + f * 34, by - 22); c.stroke(); }
        else { c.beginPath(); c.moveTo(cx - f * 8, by - 26); c.lineTo(cx - f * 4, by - 46); c.stroke(); }
        break;
      }
    }
    c.restore();
    // Đường báo chém của Ninja Bóng Đêm
    if (b.id === 'ninja' && b.st === 'slash' && b.t < 0.85) {
      c.fillStyle = `rgba(160,122,255,${0.25 + Math.sin(t * 20) * 0.15})`;
      c.fillRect(b.ax0, b.floorY - 40, b.ax1 - b.ax0, 40);
    }
  }
  function drawStar(c, x, y, r, col) {
    c.fillStyle = col; c.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
    c.fill();
  }
  function drawShuriken(c, x, y, rot, r, col, col2) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = col; c.beginPath();
    for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr2 = k % 2 ? r * 0.35 : r; c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
    c.fill();
    circle(c, 0, 0, r * 0.22, col2);
    c.restore();
  }

  // ---------------------------------------------------------------
  //  VẼ Ô GẠCH TRONG KHUNG NHÌN
  // ---------------------------------------------------------------
  function drawTiles(c, g, x0, x1, y0, y1, tc) {
    const W = g.W, H = g.H, tl = g.tiles, t = g.time, w = g.lv.w;
    const brickWorld = w === 1 || w === 4;
    for (let ty = Math.max(0, y0); ty <= Math.min(H - 1, y1); ty++) {
      for (let tx = Math.max(0, x0); tx <= Math.min(W - 1, x1); tx++) {
        const v = tl[ty * W + tx];
        if (!v) continue;
        const X = tx * O, Y = ty * O;
        switch (v) {
          case T.SOLID: {
            const above = ty > 0 ? tl[(ty - 1) * W + tx] : 0;
            const top = !(above === T.SOLID || above === T.ICE || above === T.CRACK || above === T.SPRING);
            c.drawImage(top ? tc.top : brickWorld && (tx + ty) % 3 === 0 ? tc.brick : tc.fill, X, Y, O + 0.6, O + 0.6);
            if (top && ty > 0 && above === 0) {
              const h = hash(tx, ty);
              if (h < 0.18 && w === 0) { circle(c, X + 10 + h * 50, Y - 3, 3, h < 0.09 ? '#ff7aa8' : '#ffe14a'); circle(c, X + 10 + h * 50, Y - 3, 1.2, '#fff'); }
              else if (h > 0.9 && (w === 1 || w === 4)) { c.fillStyle = '#5a3a20'; c.fillRect(X + 14, Y - 16, 4, 16); circle(c, X + 16, Y - 20, 5 + Math.sin(t * 12 + tx) * 1.2, w === 4 ? '#a07aff' : '#ffb347'); }
              else if (h > 0.88 && w === 3) { ell(c, X + 16, Y - 2, 12, 4, '#ffffff'); }
              else if (h > 0.9 && w === 2) { c.fillStyle = '#ff7a2a'; c.fillRect(X + 4 + h * 20, Y + 2, 3, 6); }
            }
            break;
          }
          case T.ONEWAY: c.drawImage(tc.oneway, X, Y, O, O); break;
          case T.SPIKE: c.drawImage(tc.spike, X, Y, O, O); break;
          case T.CSPIKE: c.drawImage(tc.cspike, X, Y, O, O); break;
          case T.CRACK: c.drawImage(tc.crack, X, Y, O + 0.6, O + 0.6); break;
          case T.GATE: c.drawImage(tc.gate, X, Y, O + 0.6, O + 0.6); break;
          case T.ICE: c.drawImage(tc.ice, X, Y, O + 0.6, O + 0.6); break;
          case T.CRUMBLE: {
            const cr = g.crumbles.get(ty * W + tx);
            const sx = cr && cr.st === 'shake' ? Math.sin(t * 60 + tx) * 1.5 : 0;
            c.drawImage(tc.crumble, X + sx, Y, O, O);
            break;
          }
          case T.SHADOW: {
            const a = 0.55 + Math.sin(t * 3 + ty * 0.7) * 0.15;
            c.fillStyle = `rgba(110,60,200,${a})`; c.fillRect(X, Y, O + 0.5, O + 0.5);
            c.strokeStyle = 'rgba(200,170,255,0.6)'; c.lineWidth = 1.5;
            c.beginPath(); c.arc(X + 16, Y + 16, 7 + Math.sin(t * 4 + tx + ty) * 2, t * 2, t * 2 + 4); c.stroke();
            break;
          }
          case T.LAVA: {
            const above = ty > 0 ? tl[(ty - 1) * W + tx] : 0;
            c.fillStyle = '#ff6a1a'; c.fillRect(X, Y, O + 0.5, O + 0.5);
            if (above !== T.LAVA) {
              c.fillStyle = '#ffc23a';
              c.beginPath(); c.moveTo(X, Y + 6);
              for (let k = 0; k <= 4; k++) c.lineTo(X + k * 8, Y + 4 + Math.sin(t * 4 + tx * 2 + k) * 3);
              c.lineTo(X + O, Y + 12); c.lineTo(X, Y + 12); c.fill();
              if (hash(tx, Math.floor(t * 2)) < 0.15) circle(c, X + 16, Y + 2 - ((t * 40) % 10), 3, '#ffe07a');
            }
            break;
          }
          case T.SPRING: {
            const pl = g.player;
            const near = pl.onGround === false && pl.spring && Math.abs(pl.x + 10 - (X + 16)) < 30 && pl.y > Y - 100;
            const h = near ? 6 : 12;
            c.drawImage(tc.top, X, Y, O + 0.6, O + 0.6);
            c.strokeStyle = '#555'; c.lineWidth = 2.5;
            c.beginPath(); for (let k = 0; k <= 4; k++) c.lineTo(X + (k % 2 ? 10 : 22), Y - 2 - (k * h) / 4); c.stroke();
            c.fillStyle = '#e8443a'; rr(c, X + 3, Y - h - 6, 26, 6, 3); c.fill();
            c.fillStyle = '#ffd84a'; c.fillRect(X + 8, Y - h - 5, 16, 2);
            break;
          }
        }
      }
    }
  }

  // ---------------------------------------------------------------
  //  VẼ MỘT KHUNG HÌNH
  //  view = { w, h } kích thước CSS px của vùng chơi; dpr = mật độ điểm ảnh
  // ---------------------------------------------------------------
  R.scaleFor = function (vw, vh) { return Math.min(vh / (13 * O), vw / (12 * O)); };

  R.resetCam = function (g, vw, vh) {
    const s = R.scaleFor(vw, vh);
    const p = g.player;
    R.cam.x = p.x - vw / s * 0.4; R.cam.y = p.y - vh / s * 0.55; R.cam.shake = 0;
    clampCam(g, vw / s, vh / s);
  };
  function clampCam(g, ww, wh) {
    const cam = R.cam;
    cam.x = Math.max(0, Math.min(g.W * O - ww, cam.x));
    if (wh >= g.H * O) cam.y = g.H * O - wh;
    else cam.y = Math.max(0, Math.min(g.H * O - wh, cam.y));
  }

  R.draw = function (ctx, g, view, dpr, cos, dt, hud) {
    const vw = view.w, vh = view.h;
    const s = R.scaleFor(vw, vh);
    const ww = vw / s, wh = vh / s;
    const cam = R.cam, p = g.player;
    // Camera đi theo ninja, nhìn trước theo hướng chạy
    const ahead = p.face * ww * 0.12;
    let tx = p.x + p.w / 2 - ww * 0.45 + ahead, ty = p.y - wh * 0.55;
    if (g.boss && g.boss.active && !g.boss.dead) {
      // Đánh trùm: cố gắng nhìn thấy cả đấu trường
      const ar = g.lv.arena, a0 = ar.x0 * O - O, a1 = ar.x1 * O + O;
      if (ww >= a1 - a0) tx = (a0 + a1) / 2 - ww / 2;
      else tx = Math.max(a0, Math.min(a1 - ww, tx));
      ty = ar.floor * O + O - wh;
    }
    cam.x += (tx - cam.x) * Math.min(1, dt * 5);
    cam.y += (ty - cam.y) * Math.min(1, dt * 4);
    clampCam(g, ww, wh);
    let shx = 0, shy = 0;
    if (cam.shake > 0) { cam.shake -= dt; shx = (Math.random() - 0.5) * 10 * cam.shake; shy = (Math.random() - 0.5) * 10 * cam.shake; }

    // Bộ đệm ô gạch theo độ phân giải hiện tại
    const px = Math.max(8, Math.ceil(O * s * dpr));
    const key = g.lv.w + ':' + px;
    if (R.tileKey !== key) { R.tileCache = makeTiles(NJ.THE_GIOI[g.lv.w], px); R.tileKey = key; }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    drawBackground(ctx, g, vw, vh, cam, s);

    const k = s * dpr;
    const ox = Math.round((-cam.x + shx) * k), oy = Math.round((-cam.y + shy) * k);
    ctx.setTransform(k, 0, 0, k, ox, oy);
    const x0 = Math.floor(cam.x / O) - 1, x1 = Math.ceil((cam.x + ww) / O) + 1;
    const y0 = Math.floor(cam.y / O) - 1, y1 = Math.ceil((cam.y + wh) / O) + 1;
    const vis = (x, m) => x > cam.x - (m || 64) && x < cam.x + ww + (m || 64);

    // Đèn lồng, biển báo, cổng đích (sau ô gạch)
    for (const cp of g.cps) if (vis(cp.x)) drawLantern(ctx, cp, g.time);
    for (const sg of g.signs) if (vis(sg.x)) drawSign(ctx, sg);
    if (g.goal && vis(g.goal.x, 120)) drawGoal(ctx, g.goal, g.time);

    drawTiles(ctx, g, x0, x1, y0, y1, R.tileCache);

    // Bệ di động
    for (const pl of g.plats) if (vis(pl.x, 120)) {
      ctx.strokeStyle = 'rgba(80,50,20,0.5)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(pl.x + 6, pl.y); ctx.lineTo(pl.x + 6, pl.y - 200); ctx.moveTo(pl.x + pl.w - 6, pl.y); ctx.lineTo(pl.x + pl.w - 6, pl.y - 200); ctx.stroke();
      ctx.fillStyle = '#9a6a3a'; rr(ctx, pl.x, pl.y, pl.w, pl.h, 4); ctx.fill();
      ctx.fillStyle = '#c99a5a'; ctx.fillRect(pl.x + 3, pl.y + 2, pl.w - 6, 3);
    }
    // Bẫy tên
    for (const tr of g.traps) if (vis(tr.x)) {
      ctx.fillStyle = '#4a4640'; rr(ctx, tr.x + 2, tr.y + 6, O - 4, O - 12, 4); ctx.fill();
      const hot = tr.t > tr.ky - 0.5;
      circle(ctx, tr.x + (tr.dir < 0 ? 6 : O - 6), tr.y + O / 2, 5, hot ? '#ff4a2a' : '#222');
    }
    // Nhũ băng
    for (const ic of g.icicles) if (ic.st !== 'gone' && vis(ic.x)) {
      const sx = ic.st === 'shake' ? Math.sin(g.time * 70) * 2 : 0;
      ctx.fillStyle = '#bfe6ff'; ctx.beginPath(); ctx.moveTo(ic.x - 9 + sx, ic.y); ctx.lineTo(ic.x + sx, ic.y + 30); ctx.lineTo(ic.x + 9 + sx, ic.y); ctx.fill();
      ctx.fillStyle = '#ffffff'; ctx.fillRect(ic.x - 4 + sx, ic.y + 2, 3, 10);
    }
    // Chuông vàng
    for (const b of g.bells) if (vis(b.x)) drawBell(ctx, b, g.time);
    // Xu
    for (const cn of g.coins) if (!cn.taken && vis(cn.x)) {
      const sw = Math.abs(Math.cos(g.time * 4 + cn.x * 0.05));
      ell(ctx, cn.x, cn.y, 7 * sw + 1, 8, '#e8a817');
      ell(ctx, cn.x, cn.y, 5 * sw + 0.5, 6, '#ffd84a');
    }
    // Vật phẩm
    for (const it of g.items) if (!it.taken && vis(it.x)) {
      const bob = Math.sin(g.time * 3 + it.x) * 3;
      if (it.k === 'heart') drawRiceBall(ctx, it.x, it.y + bob);
      else drawScroll(ctx, it.x, it.y + bob, g.time, it.old);
    }
    // Quái
    for (const e of g.enemies) if (vis(e.x, 100)) drawEnemy(ctx, e, g);
    if (g.boss) drawBoss(ctx, g.boss, g);
    // Lưỡi cưa
    for (const sw of g.saws) if (vis(sw.x)) {
      ctx.fillStyle = '#3a3a44'; ctx.fillRect(sw.x1 - 4, sw.y + 6, sw.x2 - sw.x1 + 8, 4);
      ctx.save(); ctx.translate(sw.x, sw.y); ctx.rotate(sw.rot);
      ctx.fillStyle = '#c9d2dc'; ctx.beginPath();
      for (let q = 0; q < 16; q++) { const a = q * Math.PI / 8, r2 = q % 2 ? sw.r * 0.75 : sw.r; ctx.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); }
      ctx.fill(); circle(ctx, 0, 0, 4, '#555'); ctx.restore();
    }
    // Ninja
    drawNinja(ctx, p, g, cos);
    // Phi tiêu của ninja
    for (const st of g.stars) drawShuriken(ctx, st.x, st.y, st.rot, 8, st.gold ? '#ffd84a' : '#d9dee6', st.gold ? '#b8860b' : '#556');
    // Đạn của quái và trùm
    for (const pr of g.projs) drawProj(ctx, pr, g);
    // Hạt hiệu ứng
    for (const f of g.fx) {
      ctx.globalAlpha = Math.max(0, f.life / f.max);
      ctx.fillStyle = f.c; ctx.fillRect(f.x - f.s / 2, f.y - f.s / 2, f.s, f.s);
    }
    ctx.globalAlpha = 1;
    // Chữ nổi
    ctx.textAlign = 'center'; ctx.font = 'bold 14px system-ui, sans-serif';
    for (const q of g.pops) {
      ctx.globalAlpha = Math.min(1, q.life * 2);
      ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillText(q.text, q.x + 1, q.y + 1);
      ctx.fillStyle = q.c; ctx.fillText(q.text, q.x, q.y);
    }
    ctx.globalAlpha = 1;
    // Lời nhắc trên biển báo
    if (hud !== false) for (const sg of g.signs) {
      if (Math.abs(sg.x - (p.x + 10)) < 3 * O && Math.abs(sg.y - (p.y + p.h)) < 4 * O) drawBubble(ctx, sg, ww, cam);
    }

    // ---- Giao diện trên màn hình ----
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    if (hud !== false) drawHUD(ctx, g, vw, vh);
  };

  function drawLantern(c, cp, t) {
    c.fillStyle = '#5a3a20'; c.fillRect(cp.x - 2, cp.y - 64, 4, 64);
    c.fillRect(cp.x - 2, cp.y - 64, 16, 3);
    const lit = cp.active;
    if (lit) circle(c, cp.x + 12, cp.y - 44, 20 + Math.sin(t * 5) * 2, 'rgba(255,180,80,0.3)');
    c.fillStyle = lit ? '#ff4a3a' : '#8a3a30'; rr(c, cp.x + 3, cp.y - 56, 18, 22, 8); c.fill();
    c.fillStyle = lit ? '#ffd27a' : '#5a2a20'; c.fillRect(cp.x + 6, cp.y - 48, 12, 6);
    c.fillStyle = '#2a1a10'; c.fillRect(cp.x + 7, cp.y - 58, 10, 3); c.fillRect(cp.x + 7, cp.y - 35, 10, 3);
  }
  function drawSign(c, sg) {
    c.fillStyle = '#7a5230'; c.fillRect(sg.x - 2, sg.y - 34, 4, 34);
    c.fillStyle = '#c99a5a'; rr(c, sg.x - 14, sg.y - 40, 28, 18, 3); c.fill();
    c.fillStyle = '#5a3a20'; c.font = 'bold 13px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('!', sg.x, sg.y - 26);
  }
  function drawBubble(c, sg, ww, cam) {
    const txt = (NJ.BIEN[sg.key] || {})[R.inputMode] || '';
    if (!txt) return;
    c.font = 'bold 13px system-ui, sans-serif';
    const words = txt.split(' '), lines = [];
    let line = '';
    for (const w of words) { const tt = line ? line + ' ' + w : w; if (c.measureText(tt).width > 210) { lines.push(line); line = w; } else line = tt; }
    lines.push(line);
    const bw = Math.max(...lines.map((l) => c.measureText(l).width)) + 20, bh = lines.length * 17 + 12;
    let bx = sg.x - bw / 2;
    bx = Math.max(cam.x + 4, Math.min(cam.x + ww - bw - 4, bx));
    const by = sg.y - 52 - bh;
    c.fillStyle = 'rgba(255,255,255,0.95)'; rr(c, bx, by, bw, bh, 8); c.fill();
    c.strokeStyle = '#5a3a20'; c.lineWidth = 2; c.stroke();
    c.fillStyle = '#3a2a1a'; c.textAlign = 'left';
    lines.forEach((l, i) => c.fillText(l, bx + 10, by + 20 + i * 17));
  }
  function drawGoal(c, gl, t) {
    const x = gl.x, y = gl.y;
    c.fillStyle = '#d8362a';
    c.fillRect(x - 34, y - 86, 8, 86); c.fillRect(x + 26, y - 86, 8, 86);
    c.fillRect(x - 40, y - 70, 80, 7);
    c.fillStyle = '#2a1a1a'; rr(c, x - 50, y - 96, 100, 11, 4); c.fill();
    c.fillStyle = '#d8362a'; c.fillRect(x - 46, y - 88, 92, 4);
    c.fillStyle = '#ffd84a'; rr(c, x - 10, y - 82, 20, 12, 2); c.fill();
    for (let k = 0; k < 3; k++) drawStar(c, x - 20 + k * 20, y - 110 + Math.sin(t * 3 + k) * 4, 4, 'rgba(255,230,120,0.9)');
  }
  function drawBell(c, b, t) {
    const sw = b.sw > 0 ? Math.sin(t * 30) * 0.5 * b.sw : Math.sin(t * 2) * 0.08;
    c.strokeStyle = '#7a5230'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(b.x, b.y - 18); c.lineTo(b.x, b.y - 40); c.stroke();
    c.save(); c.translate(b.x, b.y - 18); c.rotate(sw);
    c.fillStyle = b.rung ? '#b0a080' : '#f2c230';
    c.beginPath(); c.moveTo(-12, 26); c.quadraticCurveTo(-12, 0, 0, 0); c.quadraticCurveTo(12, 0, 12, 26); c.closePath(); c.fill();
    c.fillStyle = b.rung ? '#8a7a60' : '#c89a10'; c.fillRect(-13, 24, 26, 4);
    circle(c, 0, 30, 3.5, '#7a5a10');
    if (!b.rung) { c.fillStyle = 'rgba(255,255,255,0.6)'; c.fillRect(-7, 6, 3, 12); }
    c.restore();
    if (!b.rung) circle(c, b.x, b.y, 22 + Math.sin(t * 4) * 2, 'rgba(255,220,80,0.15)');
  }
  function drawRiceBall(c, x, y) {
    c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(x, y - 11); c.quadraticCurveTo(x + 13, y + 9, x + 9, y + 10); c.lineTo(x - 9, y + 10); c.quadraticCurveTo(x - 13, y + 9, x, y - 11); c.fill();
    c.fillStyle = '#1f3a2a'; c.fillRect(x - 6, y + 2, 12, 8);
    circle(c, x - 3, y - 1, 1.3, '#222'); circle(c, x + 3, y - 1, 1.3, '#222');
    c.fillStyle = '#ff8aa0'; c.fillRect(x - 6, y + 1, 2, 1.5); c.fillRect(x + 4, y + 1, 2, 1.5);
  }
  function drawScroll(c, x, y, t, old) {
    c.save();
    if (old) c.globalAlpha = 0.45;
    circle(c, x, y, 18 + Math.sin(t * 4) * 2, 'rgba(255,225,120,0.3)');
    c.fillStyle = '#f6e7c0'; rr(c, x - 12, y - 8, 24, 16, 3); c.fill();
    c.fillStyle = '#8a5a2c'; rr(c, x - 15, y - 10, 5, 20, 2); c.fill(); rr(c, x + 10, y - 10, 5, 20, 2); c.fill();
    c.fillStyle = '#d8362a'; c.fillRect(x - 2, y - 8, 4, 16);
    c.fillStyle = '#5a3a20'; c.fillRect(x - 8, y - 3, 4, 1.5); c.fillRect(x + 4, y + 1, 4, 1.5);
    c.restore();
  }
  function drawProj(c, pr, g) {
    if (pr.delay > 0) { // bóng cảnh báo đá / băng sắp rơi
      const a = 0.3 + Math.sin(g.time * 20) * 0.15;
      ell(c, pr.x, pr.warnY - 3, 16, 5, `rgba(0,0,0,${a})`);
      c.fillStyle = `rgba(255,60,60,${a + 0.2})`; c.font = 'bold 16px system-ui'; c.textAlign = 'center'; c.fillText('!', pr.x, pr.warnY - 14);
      return;
    }
    switch (pr.k) {
      case 'ten': case 'giao': {
        const a = Math.atan2(pr.vy, pr.vx);
        c.save(); c.translate(pr.x, pr.y); c.rotate(a);
        const L2 = pr.k === 'giao' ? 30 : 20;
        c.fillStyle = '#7a5230'; c.fillRect(-L2, -1.5, L2, 3);
        c.fillStyle = '#ccc'; c.beginPath(); c.moveTo(0, -5); c.lineTo(8, 0); c.lineTo(0, 5); c.fill();
        c.fillStyle = '#e8e0d0'; c.fillRect(-L2, -4, 6, 8);
        c.restore(); break;
      }
      case 'bong': circle(c, pr.x, pr.y, pr.r, '#ffffff'); circle(c, pr.x - 3, pr.y - 3, pr.r * 0.4, '#e6f3ff'); break;
      case 'lan': {
        circle(c, pr.x, pr.y, pr.r, '#f4faff');
        c.save(); c.translate(pr.x, pr.y); c.rotate((pr.spin || 0) * Math.sign(pr.vx));
        c.fillStyle = '#cfe0f2'; c.fillRect(-pr.r * 0.6, -2, pr.r * 1.2, 4); c.restore();
        break;
      }
      case 'pt': circle(c, pr.x, pr.y, 10, 'rgba(255,80,80,0.25)'); drawShuriken(c, pr.x, pr.y, pr.spin || 0, 8, '#e6dcff', '#5a2a8a'); break;
      case 'lua':
        circle(c, pr.x, pr.y, pr.r + 4, 'rgba(255,90,20,0.4)'); circle(c, pr.x, pr.y, pr.r, '#ff7a1a'); circle(c, pr.x, pr.y, pr.r * 0.5, '#ffe04a');
        break;
      case 'da':
        c.fillStyle = '#7a746c'; c.beginPath(); c.moveTo(pr.x - 13, pr.y); c.lineTo(pr.x - 6, pr.y - 12); c.lineTo(pr.x + 10, pr.y - 10); c.lineTo(pr.x + 13, pr.y + 4); c.lineTo(pr.x, pr.y + 12); c.fill();
        break;
      case 'bang':
        c.fillStyle = '#bfe6ff'; c.beginPath(); c.moveTo(pr.x - 9, pr.y - 16); c.lineTo(pr.x, pr.y + 16); c.lineTo(pr.x + 9, pr.y - 16); c.fill();
        break;
      case 'song': {
        const col = pr.fire ? 'rgba(255,120,40,0.85)' : 'rgba(220,200,160,0.85)';
        c.fillStyle = col;
        c.beginPath(); c.moveTo(pr.x - 14, pr.y + 12); c.quadraticCurveTo(pr.x, pr.y - 16 - Math.sin(g.time * 20) * 3, pr.x + 14, pr.y + 12); c.fill();
        break;
      }
    }
  }

  // ---------------------------------------------------------------
  //  HUD: tim, xu, cuộn bí kíp, đồng hồ, thanh máu trùm
  // ---------------------------------------------------------------
  function heart(c, x, y, r, full) {
    c.fillStyle = full ? '#ff4a5a' : 'rgba(255,255,255,0.18)';
    c.beginPath(); c.moveTo(x, y + r * 0.9);
    c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.6, y - r * 1.3, x, y - r * 0.4);
    c.bezierCurveTo(x + r * 0.6, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
    c.fill();
    if (full) { c.fillStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.arc(x - r * 0.45, y - r * 0.35, r * 0.22, 0, TAU); c.fill(); }
  }
  function drawHUD(c, g, vw, vh) {
    const p = g.player;
    const pad = 12, top = 12 + (NJ.safeTop || 0);
    c.font = 'bold 18px system-ui, sans-serif'; c.textBaseline = 'middle';
    // Tấm nền tối phía sau HUD để không lẫn vào trời / tuyết / dung nham
    c.fillStyle = 'rgba(15,20,35,0.6)';
    rr(c, pad - 4, top - 6, Math.max(100, g.maxHearts * 28 + 10), 96, 12); c.fill();
    for (let k = 0; k < g.maxHearts; k++) heart(c, pad + 14 + k * 28, top + 14, 11, k < p.hearts);
    // Xu
    const y2 = top + 42;
    circle(c, pad + 12, y2, 9, '#e8a817'); circle(c, pad + 12, y2, 6, '#ffd84a');
    c.textAlign = 'left'; c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillText('' + g.coinsGot, pad + 27, y2 + 1.5);
    c.fillStyle = '#fff'; c.fillText('' + g.coinsGot, pad + 26, y2);
    // Cuộn bí kíp
    for (let k = 0; k < 3; k++) {
      const x = pad + 14 + k * 30, y = top + 70;
      const got = g.scrolls[k], old = g.daCuon[k];
      c.fillStyle = 'rgba(255,255,255,0.12)'; rr(c, x - 13, y - 12, 26, 24, 7); c.fill();
      c.strokeStyle = 'rgba(255,255,255,0.45)'; c.lineWidth = 1.5; c.stroke();
      if (!got && !old) continue;
      c.globalAlpha = got ? 1 : 0.45;
      c.fillStyle = '#f6e7c0'; rr(c, x - 7, y - 5, 14, 10, 2); c.fill();
      c.fillStyle = '#8a5a2c'; c.fillRect(x - 9, y - 7, 3, 14); c.fillRect(x + 6, y - 7, 3, 14);
      c.fillStyle = '#d8362a'; c.fillRect(x - 1.5, y - 5, 3, 10);
      c.globalAlpha = 1;
    }
    // Tên màn + đồng hồ (góc phải, chừa chỗ nút dừng)
    const tm = g.time, mm = Math.floor(tm / 60), ss = Math.floor(tm % 60);
    const tt = `${g.lv.ten}  ⏱ ${mm}:${ss < 10 ? '0' : ''}${ss}`;
    c.textAlign = 'right'; c.font = 'bold 15px system-ui, sans-serif';
    const tw = c.measureText(tt).width;
    c.fillStyle = 'rgba(15,20,35,0.6)'; rr(c, vw - 72 - tw, top, tw + 16, 28, 10); c.fill();
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.fillText(tt, vw - 63, top + 15);
    c.fillStyle = tm <= g.lv.par ? '#fff' : '#ffd0a0'; c.fillText(tt, vw - 64, top + 14);
    // Hồi chiêu kỹ năng (chỉ máy tính, điện thoại đã có nút)
    if (R.inputMode === 'pc') {
      let x = pad + 14;
      const yk = vh - 26;
      const sk = [];
      if (g.sk.dash) sk.push(['💨 C', p.dashCd > 0 ? p.dashCd / CB.LUOT_HOI : 0]);
      if (g.sk.shadow) sk.push(['👤 V', p.shadowCd > 0 ? p.shadowCd / (CB.BONG_HOI + CB.BONG_TG) : 0]);
      c.font = 'bold 13px system-ui, sans-serif'; c.textAlign = 'center';
      for (const [lb, cd] of sk) {
        c.fillStyle = 'rgba(15,20,35,0.75)'; rr(c, x - 12, yk - 16, 52, 30, 8); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 1.5; c.stroke();
        if (cd > 0) { c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x - 12, yk - 16, 52 * (1 - cd), 30); }
        c.fillStyle = '#fff'; c.fillText(lb, x + 14, yk);
        x += 60;
      }
    }
    // Thanh máu trùm
    const b = g.boss;
    if (b && b.active && !b.dead) {
      const bw = Math.min(360, vw - 180), bx = (vw - bw) / 2, by = top + 44;
      c.fillStyle = 'rgba(0,0,0,0.55)'; rr(c, bx - 4, by - 4, bw + 8, 20, 8); c.fill();
      c.fillStyle = '#ff4a3a'; rr(c, bx, by, bw * Math.max(0, b.hp / b.max), 12, 5); c.fill();
      c.font = 'bold 14px system-ui, sans-serif'; c.textAlign = 'center';
      c.fillStyle = 'rgba(0,0,0,0.5)'; c.fillText(b.def.ten, vw / 2 + 1, by - 13);
      c.fillStyle = '#fff'; c.fillText(b.def.ten, vw / 2, by - 14);
    }
    c.textBaseline = 'alphabetic';
  }

  // Vẽ ninja nhỏ cho màn hình chọn trang phục / tiêu đề
  R.drawNinjaIcon = function (c, x, y, scale, cos, t) {
    const fake = { x: -10, y: -28, w: 20, h: 28, face: 1, onGround: true, vx: 0, runT: 0, landT: 0, dashT: 0, wallDir: 0, throwAnim: 0, inv: 0, shadow: false, dead: false };
    c.save(); c.translate(x, y); c.scale(scale, scale);
    drawNinja(c, fake, { time: t }, cos);
    c.restore();
  };
  R.drawEnemyIcon = function (c, q, x, y, scale, t) {
    const def = NJ.QUAI[q];
    const e = { q, def, x: -def.w / 2, y: -def.h, w: def.w, h: def.h, dir: 1, alive: true, flash: 0, hx: 0, hy: 99 * O, st: 'idle', onGround: true, t: 0 };
    c.save(); c.translate(x, y); c.scale(scale, scale);
    drawEnemy(c, e, { time: t });
    c.restore();
  };
})();
