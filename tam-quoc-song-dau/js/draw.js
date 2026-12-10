/* =====================================================================
   VẼ BẰNG CANVAS 2D: nhân vật (nhìn ngang & nhìn từ trên), vũ khí, chiến trường,
   sàn đấu, hiệu ứng chiêu, thanh máu. Không dùng ảnh có sẵn.
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

TQ.Draw = (function () {
  const TAU = Math.PI * 2, { clamp, rand } = TQ;
  const FONT = '"Be Vietnam Pro","Segoe UI",system-ui,sans-serif', HEAD = '"Oswald","Arial Narrow","Segoe UI",sans-serif';
  const shade = (hex, k) => { // làm sáng (k>0) / tối (k<0) màu hex
    const n = parseInt(hex.slice(1), 16); let r = n >> 16, g = n >> 8 & 255, b = n & 255;
    if (k > 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; } else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
    return `rgb(${r | 0},${g | 0},${b | 0})`;
  };
  const circle = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };

  /* =============================================================
     VŨ KHÍ (nhìn ngang). Vẽ dọc trục +x từ tay cầm, s = tỉ lệ.
     ============================================================= */
  function weapon(g, type, glow) {
    g.lineCap = 'round';
    const pole = (from, to, col, w) => { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(from, 0); g.lineTo(to, 0); g.stroke(); };
    if (glow) { g.shadowColor = glow; g.shadowBlur = 16; }
    switch (type) {
      case 'dao': // Thanh Long Yển Nguyệt Đao
        pole(-38, 78, '#6a2a14', 5);
        g.fillStyle = '#d8e8e0'; g.beginPath(); g.moveTo(70, -4); g.quadraticCurveTo(98, -14, 116, -40); g.quadraticCurveTo(112, -8, 92, 8); g.lineTo(70, 6); g.closePath(); g.fill();
        g.strokeStyle = '#2a6a4a'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#2f9a6a'; g.beginPath(); g.arc(74, 0, 6, 0, TAU); g.fill();
        g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(68, 4); g.lineTo(62, 18); g.lineTo(72, 14); g.fill();
        break;
      case 'mau': // Bát Xà Mâu
        pole(-40, 84, '#1e1e24', 5);
        g.strokeStyle = '#dfe6ee'; g.lineWidth = 4; g.beginPath(); g.moveTo(80, 0);
        for (let i = 1; i <= 6; i++) g.lineTo(80 + i * 6, i % 2 ? -5 : 5); g.lineTo(122, 0); g.stroke();
        g.fillStyle = '#c0392b'; g.beginPath(); g.arc(80, 0, 4, 0, TAU); g.fill();
        break;
      case 'thuong': // thương dài
        pole(-40, 86, '#e8e0d0', 4);
        g.fillStyle = '#e8f0f8'; g.beginPath(); g.moveTo(86, -6); g.lineTo(114, 0); g.lineTo(86, 6); g.closePath(); g.fill(); g.strokeStyle = '#7a8a9a'; g.lineWidth = 1.5; g.stroke();
        g.fillStyle = '#d8302a'; for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(84, 0); g.lineTo(76 - i * 2, 8 + i * 3); g.lineTo(80, 2); g.fill(); }
        break;
      case 'kich': // Phương Thiên Hoạ Kích
        pole(-40, 88, '#8a1a1a', 5);
        g.fillStyle = '#e0e8f0'; g.beginPath(); g.moveTo(88, -4); g.lineTo(118, 0); g.lineTo(88, 4); g.fill();
        g.beginPath(); g.moveTo(84, -2); g.quadraticCurveTo(96, -26, 80, -34); g.quadraticCurveTo(88, -20, 78, -4); g.fill();
        g.beginPath(); g.moveTo(84, 2); g.quadraticCurveTo(96, 26, 80, 34); g.quadraticCurveTo(88, 20, 78, 4); g.fill();
        g.strokeStyle = '#6a7a8a'; g.lineWidth = 1.2; g.stroke();
        break;
      case 'kiem': case 'kiem2':
        g.fillStyle = '#5a3a1a'; g.fillRect(-8, -3, 14, 6); g.fillStyle = '#d0a030'; g.fillRect(5, -8, 4, 16);
        g.fillStyle = '#e8f0f8'; g.beginPath(); g.moveTo(9, -3.5); g.lineTo(66, -2.5); g.lineTo(74, 0); g.lineTo(66, 2.5); g.lineTo(9, 3.5); g.fill();
        g.strokeStyle = '#8a9aaa'; g.lineWidth = 1; g.beginPath(); g.moveTo(12, 0); g.lineTo(66, 0); g.stroke();
        break;
      case 'quat': // quạt lông vũ
        g.fillStyle = '#6a4a2a'; g.fillRect(-6, -3, 26, 6);
        for (let i = -3; i <= 3; i++) { g.save(); g.translate(18, 0); g.rotate(i * 0.22); g.fillStyle = i % 2 ? '#f8f8f0' : '#e0e0d8'; g.beginPath(); g.ellipse(26, 0, 26, 7, 0, 0, TAU); g.fill(); g.strokeStyle = '#b0b0a0'; g.lineWidth = 1; g.beginPath(); g.moveTo(2, 0); g.lineTo(50, 0); g.stroke(); g.restore(); }
        break;
      case 'cung': // đại đao ngắn của lão tướng (cung đeo sau lưng)
        pole(-14, 34, '#5a3a1a', 5);
        g.fillStyle = '#e8d8b0'; g.beginPath(); g.moveTo(30, -6); g.quadraticCurveTo(70, -12, 84, -28); g.quadraticCurveTo(78, 2, 40, 7); g.closePath(); g.fill(); g.strokeStyle = '#8a6a2a'; g.lineWidth = 1.5; g.stroke();
        break;
      case 'riu':
        pole(-30, 70, '#5a3a1a', 6);
        g.fillStyle = '#c8ced6'; g.beginPath(); g.moveTo(56, -4); g.quadraticCurveTo(70, -34, 88, -30); g.quadraticCurveTo(80, -6, 86, 18); g.quadraticCurveTo(70, 14, 56, 6); g.closePath(); g.fill(); g.strokeStyle = '#6a7078'; g.lineWidth = 2; g.stroke();
        break;
      case 'chuy':
        pole(-24, 56, '#4a2a14', 7);
        g.fillStyle = '#5a5a62'; circle(g, 66, 0, 16); g.fill(); g.strokeStyle = '#2a2a30'; g.lineWidth = 2; g.stroke();
        g.fillStyle = '#c8c8d0'; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; g.beginPath(); g.moveTo(66 + Math.cos(a) * 14, Math.sin(a) * 14); g.lineTo(66 + Math.cos(a + 0.2) * 24, Math.sin(a + 0.2) * 24); g.lineTo(66 + Math.cos(a + 0.4) * 14, Math.sin(a + 0.4) * 14); g.fill(); }
        break;
      case 'truong': // gậy đạo sĩ
        pole(-30, 80, '#6a4a2a', 5);
        g.strokeStyle = '#d8b040'; g.lineWidth = 3; circle(g, 88, 0, 10); g.stroke();
        g.fillStyle = glow || '#ffe070'; circle(g, 88, 0, 5); g.fill();
        break;
      default:
        pole(-20, 60, '#6a4a2a', 4);
    }
    g.shadowBlur = 0;
  }

  /* =============================================================
     MŨ, RÂU, MẶT (nhìn ngang, đầu ở gốc toạ độ, mặt hướng +x)
     ============================================================= */
  function headSide(g, L, mood, t) {
    const R = 17;
    // tóc/mũ phía sau
    if (L.helm === 'wild') { g.fillStyle = '#16161a'; for (let i = 0; i < 7; i++) { const a = Math.PI * (0.75 + i * 0.13); g.beginPath(); g.moveTo(Math.cos(a) * 12, Math.sin(a) * 12); g.lineTo(Math.cos(a) * 27, Math.sin(a) * 27); g.lineTo(Math.cos(a + 0.18) * 13, Math.sin(a + 0.18) * 13); g.fill(); } }
    if (L.helm === 'lion') { g.fillStyle = '#f0c040'; circle(g, -6, -2, 21); g.fill(); }
    // mặt
    g.fillStyle = L.skin; circle(g, 0, 0, R); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 2; g.stroke();
    g.fillStyle = 'rgba(255,255,255,.18)'; circle(g, -4, -6, 7); g.fill();
    // mắt
    if (mood === 'hurt') { g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, -4); g.lineTo(11, 0); g.moveTo(5, 2); g.lineTo(11, -2); g.stroke(); }
    else if (mood === 'stun') { g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.arc(8, -1, 3.5, t * 8, t * 8 + 5); g.stroke(); }
    else if (mood === 'ko') { g.strokeStyle = '#111'; g.lineWidth = 2; g.beginPath(); g.moveTo(5, -4); g.lineTo(11, 2); g.moveTo(11, -4); g.lineTo(5, 2); g.stroke(); }
    else {
      g.fillStyle = '#fff'; g.beginPath(); g.ellipse(8, -1, 4.5, 4, 0, 0, TAU); g.fill();
      g.fillStyle = '#111'; circle(g, 10, -1, 2.2); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 2.4; g.beginPath(); g.moveTo(3, -8 + (mood === 'angry' ? 0 : 1)); g.lineTo(13, mood === 'angry' ? -5 : -7); g.stroke();
    }
    if (L.patch) { g.fillStyle = '#111'; g.beginPath(); g.ellipse(8, -1, 5.5, 5, 0, 0, TAU); g.fill(); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-14, -10); g.lineTo(14, 2); g.stroke(); }
    // râu
    switch (L.beard) {
      case 'long': g.fillStyle = '#121214'; g.beginPath(); g.moveTo(2, 6); g.quadraticCurveTo(16, 10, 14, 4); g.quadraticCurveTo(20, 30, 4, 46); g.quadraticCurveTo(6, 26, -6, 12); g.closePath(); g.fill(); break;
      case 'wild': g.fillStyle = '#121214'; for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(-4 + i * 3, 6); g.lineTo(-2 + i * 4, 20 + (i % 2) * 6); g.lineTo(2 + i * 3, 7); g.fill(); } break;
      case 'short': g.fillStyle = '#2a2018'; g.beginPath(); g.moveTo(0, 8); g.quadraticCurveTo(10, 18, 15, 6); g.lineTo(13, 4); g.quadraticCurveTo(8, 10, 2, 6); g.fill(); break;
      case 'thin': g.strokeStyle = '#2a2018'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(10, 6); g.quadraticCurveTo(14, 16, 10, 24); g.moveTo(14, 4); g.quadraticCurveTo(20, 6, 22, 12); g.stroke(); break;
      case 'white': g.fillStyle = '#f0f0f0'; g.beginPath(); g.moveTo(0, 6); g.quadraticCurveTo(16, 8, 14, 4); g.quadraticCurveTo(18, 26, 6, 36); g.quadraticCurveTo(4, 20, -6, 12); g.fill(); g.fillStyle = '#e8e8e8'; g.fillRect(2, -10, 11, 2.5); break;
    }
    // mũ
    switch (L.helm) {
      case 'crown': g.fillStyle = '#e8c040'; g.fillRect(-14, -18, 24, 6); g.beginPath(); g.moveTo(-10, -18); g.lineTo(-6, -28); g.lineTo(-2, -18); g.lineTo(2, -30); g.lineTo(6, -18); g.fill(); g.fillStyle = '#c0392b'; circle(g, 2, -22, 2); g.fill(); break;
      case 'greenhat': g.fillStyle = '#2f8a4a'; g.beginPath(); g.ellipse(-2, -12, 18, 10, -0.15, Math.PI, TAU); g.fill(); g.fillStyle = '#1f5a2a'; g.fillRect(-16, -14, 30, 5); g.fillStyle = '#e8c040'; circle(g, 8, -12, 2.5); g.fill(); break;
      case 'silver': case 'gold': case 'iron': {
        const c = L.helm === 'silver' ? '#dfe6ee' : L.helm === 'gold' ? '#e0b040' : '#7a828c';
        g.fillStyle = c; g.beginPath(); g.arc(0, -2, R + 2, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1.5; g.stroke();
        g.fillRect(-19, -4, 10, 14);
        g.fillStyle = L.helm === 'iron' ? '#5a6068' : '#c0392b'; g.beginPath(); g.moveTo(-2, -19); g.quadraticCurveTo(-8, -34, -22, -30); g.quadraticCurveTo(-10, -26, -6, -18); g.fill();
        break;
      }
      case 'scholar': g.fillStyle = '#1a1a22'; g.fillRect(-12, -30, 22, 16); g.fillRect(-15, -16, 28, 4); g.fillStyle = '#3a3a4a'; g.fillRect(-12, -30, 22, 3); break;
      case 'lion': g.fillStyle = '#e8ecf2'; g.beginPath(); g.arc(0, -2, R + 2, Math.PI * 1.0, Math.PI * 1.95); g.closePath(); g.fill(); g.fillStyle = '#f0c040'; g.beginPath(); g.moveTo(10, -14); g.lineTo(20, -10); g.lineTo(12, -6); g.fill(); g.fillStyle = '#c0392b'; circle(g, 2, -16, 3); g.fill(); break;
      case 'yellow': g.fillStyle = '#f0c820'; g.fillRect(-17, -10, 34, 6); g.beginPath(); g.moveTo(-16, -8); g.lineTo(-28, -2); g.lineTo(-24, 2); g.lineTo(-15, -4); g.fill(); break;
      case 'taoist': g.fillStyle = '#e8c020'; g.beginPath(); g.moveTo(-14, -12); g.lineTo(0, -34); g.lineTo(12, -12); g.closePath(); g.fill(); g.fillStyle = '#c0392b'; g.font = 'bold 10px serif'; g.fillText('黄', -5, -16); break;
      case 'pheasant': // mũ lông trĩ của Lữ Bố
        g.fillStyle = '#e0b040'; g.beginPath(); g.arc(0, -2, R + 2, Math.PI * 1.02, Math.PI * 1.98); g.closePath(); g.fill();
        g.strokeStyle = '#c0392b'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(-2, -18); g.bezierCurveTo(-10, -60, -50, -70, -64, -40 + Math.sin(t * 3) * 4); g.stroke();
        g.beginPath(); g.moveTo(4, -18); g.bezierCurveTo(4, -64, -36, -84, -56, -66 + Math.sin(t * 3 + 1) * 4); g.stroke();
        g.fillStyle = '#ffd25a'; circle(g, 2, -18, 3); g.fill(); break;
      case 'bald': g.fillStyle = 'rgba(255,255,255,.25)'; circle(g, -2, -9, 6); g.fill(); break;
      case 'pirate': g.fillStyle = '#c0392b'; g.beginPath(); g.arc(0, -3, R + 1, Math.PI * 1.05, Math.PI * 1.95); g.closePath(); g.fill(); g.fillStyle = '#ffd25a'; circle(g, -16, -2, 3); g.fill(); circle(g, -20, 4, 3); g.fill(); break;
      case 'emperor': g.fillStyle = '#1a1a1a'; g.fillRect(-14, -26, 26, 10); g.fillStyle = '#e8c040'; g.fillRect(-22, -30, 40, 4); g.fillStyle = '#e8c040'; for (let i = 0; i < 5; i++) g.fillRect(-20 + i * 9, -26, 1.5, 12 + (i % 2) * 4); break;
    }
  }

  /* =============================================================
     VÕ SĨ NHÌN NGANG (đối kháng + chân dung). Gốc ở chân, y hướng lên.
     f: { look, state, mk, mt, move, face, walk, vy, y, crouch, flash, armor, castT }
     ============================================================= */
  function fighterSide(g, f, t, opt) {
    opt = opt || {};
    const L = f.look, fat = L.fat ? 1.18 : 1;
    let lean = 0, crouch = 0, rot = 0, wAng = -1.1 + Math.sin(t * 2.2) * 0.05, bob = Math.sin(t * 3) * 1.5, mood = 'normal', legT = 0, arcFrom = null, glow = null;
    const st = f.state;
    if (st === 'walk') { legT = f.walk; bob = Math.abs(Math.sin(f.walk)) * 3; }
    else if (st === 'crouch') { crouch = 1; wAng = -0.5; }
    else if (st === 'block' || st === 'bstun') { crouch = f.crouch ? 1 : 0; wAng = -1.5; lean = -0.12; mood = 'angry'; }
    else if (st === 'atk' && f.move) {
      const m = f.move, k = f.mk, A = { L1: [-1.8, 0.5], L2: [0.9, -1.3], L3: [-2.5, 0.9], H: [-2.7, 1.1], LH: [1.1, -2.3], cL: [0.1, 0.9], cH: [-0.6, 1.3], jL: [-1.6, 1.0], jH: [-2.7, 1.5] }[k] || [-1.8, 0.5];
      const p = f.mt;
      if (p < m.s) wAng = -1.1 + (A[0] + 1.1) * (p / m.s);
      else if (p < m.s + m.a) { const q = (p - m.s) / m.a; wAng = A[0] + (A[1] - A[0]) * Math.min(1, q * 1.4); arcFrom = A[0]; }
      else wAng = A[1] + (-1.1 - A[1]) * ((p - m.s - m.a) / m.r);
      if (k === 'cL' || k === 'cH') crouch = 1;
      lean = k === 'H' || k === 'L3' ? 0.18 : 0.08; mood = 'angry';
    }
    else if (st === 'skill') { wAng = -2.2; mood = 'angry'; glow = TQ.EL[f.el] ? TQ.EL[f.el][0] : '#fff'; lean = 0.1; }
    else if (st === 'hit') { lean = -0.35; wAng = -0.5; mood = 'hurt'; }
    else if (st === 'stun') { lean = Math.sin(t * 6) * 0.2; wAng = 0.6; mood = 'stun'; }
    else if (st === 'air') { rot = -0.6 - clamp(-f.vy / 1200, -0.5, 0.8); mood = 'hurt'; wAng = 0.4; }
    else if (st === 'down') { rot = -1.5; mood = 'hurt'; wAng = 0.2; }
    else if (st === 'getup') { rot = -0.6; wAng = -0.6; }
    else if (st === 'ko') { rot = f.y > 5 ? -1.0 : -1.55; mood = 'ko'; wAng = 0.6; }
    else if (st === 'win') { wAng = -2.0 + Math.sin(t * 4) * 0.1; bob = Math.abs(Math.sin(t * 4)) * 6; mood = 'angry'; }
    else if (st === 'jump') { wAng = -0.8; crouch = 0.3; }
    if (f.dash) { lean = 0.35; wAng = 0.05; glow = TQ.EL[f.el] ? TQ.EL[f.el][0] : null; }
    if (f.armor > 0) glow = glow || '#ffd25a';

    const bodyY = -46 * (1 - crouch * 0.28) - bob * 0.5, R = 27 * fat;
    g.save();
    g.scale(f.face, 1);
    if (rot) { g.translate(0, -20); g.rotate(rot); g.translate(0, 20); }
    g.rotate(lean);
    // áo choàng
    g.fillStyle = L.cape; g.beginPath(); g.moveTo(-6, bodyY - 20); g.quadraticCurveTo(-40, bodyY + 4 + Math.sin(t * 4) * 4, -30 - Math.sin(t * 3) * 6, -6); g.lineTo(-6, bodyY + 10); g.closePath(); g.fill();
    // chân
    const lx = Math.sin(legT) * 9, legC = shade(L.body, -0.45);
    g.strokeStyle = legC; g.lineWidth = 10; g.lineCap = 'round';
    g.beginPath(); g.moveTo(-8, bodyY + 12); g.lineTo(-10 - lx, -6); g.moveTo(8, bodyY + 12); g.lineTo(10 + lx, -6); g.stroke();
    g.fillStyle = '#2a1a10'; g.beginPath(); g.ellipse(-8 - lx, -4, 10, 5, 0, 0, TAU); g.ellipse(13 + lx, -4, 10, 5, 0, 0, TAU); g.fill();
    // cung sau lưng (Hoàng Trung)
    if (L.wpn === 'cung') { g.strokeStyle = '#7a4a1a'; g.lineWidth = 3; g.beginPath(); g.arc(-12, bodyY - 4, 30, -2.2, 0.6); g.stroke(); }
    // thân
    const grd = g.createRadialGradient(-8, bodyY - 10, 4, 0, bodyY, R * 1.2);
    grd.addColorStop(0, shade(L.body, 0.3)); grd.addColorStop(1, L.body);
    g.fillStyle = f.flash > 0 ? '#fff' : grd; circle(g, 0, bodyY, R); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 2.5; g.stroke();
    // giáp vai, đai
    g.fillStyle = shade(L.body, -0.25); g.beginPath(); g.ellipse(-4, bodyY - R * 0.62, R * 0.7, 7, 0, 0, TAU); g.fill();
    g.fillStyle = '#d8a83a'; g.fillRect(-R * 0.85, bodyY + R * 0.3, R * 1.7, 5);
    if (L.shield) { g.fillStyle = '#8a6a3a'; g.beginPath(); g.ellipse(20, bodyY + 2, 9, 22, 0, 0, TAU); g.fill(); g.strokeStyle = '#d8a83a'; g.lineWidth = 2; g.stroke(); }
    // đầu
    g.save(); g.translate(5, bodyY - R - 8 + (crouch ? 4 : 0)); headSide(g, L, mood, t); g.restore();
    // vũ khí + tay
    const gx = 14, gy = bodyY + 2;
    // vệt chém
    if (arcFrom !== null) {
      const c = TQ.EL[f.el] ? TQ.EL[f.el][0] : '#fff', len = ['dao', 'mau', 'thuong', 'kich', 'truong'].includes(L.wpn) ? 112 : L.wpn === 'quat' ? 60 : 76;
      g.save(); g.translate(gx, gy);
      g.strokeStyle = c; g.globalAlpha = 0.55; g.lineWidth = 16; g.beginPath(); g.arc(0, 0, len * 0.85, Math.min(arcFrom, wAng), Math.max(arcFrom, wAng)); g.stroke();
      g.strokeStyle = '#fff'; g.globalAlpha = 0.8; g.lineWidth = 3; g.stroke(); g.restore(); g.globalAlpha = 1;
    }
    g.save(); g.translate(gx, gy); g.rotate(wAng);
    weapon(g, L.wpn, glow);
    if (L.wpn === 'kiem2') { g.rotate(0.5); g.translate(-4, 6); weapon(g, 'kiem', glow); }
    g.restore();
    g.fillStyle = L.skin; circle(g, gx, gy, 6); g.fill(); g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = 1.5; g.stroke();
    g.restore();
    // sao choáng
    if (st === 'stun') for (let i = 0; i < 3; i++) { const a = t * 5 + i * 2.1; star(g, Math.cos(a) * 22, bodyY - R - 34 + Math.sin(a) * 6, 5, '#ffe14a'); }
    // hào quang giáp cứng
    if (f.armor > 0 && st !== 'ko') { g.globalAlpha = 0.35 + Math.sin(t * 20) * 0.1; g.strokeStyle = glow || '#ffd25a'; g.lineWidth = 4; g.beginPath(); g.ellipse(0, bodyY - 6, R + 14, R + 34, 0, 0, TAU); g.stroke(); g.globalAlpha = 1; }
  }
  function star(g, x, y, r, c) { g.fillStyle = c; g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }

  /* Chân dung (thẻ chọn tướng, thanh máu) */
  function portrait(g, look, x, y, s, t, face) {
    g.save(); g.translate(x, y); g.scale(s, s);
    fighterSide(g, { look, state: 'idle', face: face || 1, walk: 0, y: 0, vy: 0, el: 'light', flash: 0, armor: 0 }, t || 0);
    g.restore();
  }

  /* =============================================================
     NHÂN VẬT NHÌN TỪ TRÊN (chiến trường) — phong cách Đấu Trường Sinh Tồn
     ============================================================= */
  function weaponTop(g, type, col) {
    g.lineCap = 'round';
    const line = (a, b, c, w) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(a, 0); g.lineTo(b, 0); g.stroke(); };
    switch (type) {
      case 'dao': line(4, 44, '#6a2a14', 4); g.fillStyle = '#d8e8e0'; g.beginPath(); g.moveTo(40, -2); g.quadraticCurveTo(56, -8, 62, -20); g.quadraticCurveTo(60, 0, 44, 5); g.fill(); break;
      case 'mau': line(4, 46, '#222', 4); g.strokeStyle = '#e0e8f0'; g.lineWidth = 3; g.beginPath(); g.moveTo(46, 0); for (let i = 1; i < 5; i++) g.lineTo(46 + i * 4, i % 2 ? -3 : 3); g.stroke(); break;
      case 'thuong': case 'giao': line(4, 50, type === 'giao' ? '#8a6a3a' : '#eee', 3); g.fillStyle = '#e8f0f8'; g.beginPath(); g.moveTo(50, -4); g.lineTo(62, 0); g.lineTo(50, 4); g.fill(); break;
      case 'kich': line(4, 50, '#8a1a1a', 4); g.fillStyle = '#e0e8f0'; g.beginPath(); g.moveTo(50, -3); g.lineTo(64, 0); g.lineTo(50, 3); g.fill(); g.beginPath(); g.arc(46, -8, 7, 0.5, 2.6); g.fill(); break;
      case 'kiem': case 'kiem2': g.fillStyle = '#d0a030'; g.fillRect(10, -5, 3, 10); g.fillStyle = col || '#e8f0f8'; g.beginPath(); g.moveTo(13, -2.5); g.lineTo(40, -2); g.lineTo(45, 0); g.lineTo(40, 2); g.lineTo(13, 2.5); g.fill(); if (type === 'kiem2') { g.save(); g.rotate(0.7); g.beginPath(); g.moveTo(13, -2.5); g.lineTo(38, 0); g.lineTo(13, 2.5); g.fill(); g.restore(); } break;
      case 'quat': for (let i = -2; i <= 2; i++) { g.save(); g.translate(14, 0); g.rotate(i * 0.25); g.fillStyle = '#f4f4ec'; g.beginPath(); g.ellipse(14, 0, 14, 4, 0, 0, TAU); g.fill(); g.restore(); } break;
      case 'cung': g.strokeStyle = '#8a5a2a'; g.lineWidth = 3; g.beginPath(); g.arc(10, 0, 14, -1.3, 1.3); g.stroke(); g.strokeStyle = '#eee'; g.lineWidth = 1; g.beginPath(); g.moveTo(10 + Math.cos(1.3) * 14, -13.5); g.lineTo(6, 0); g.lineTo(10 + Math.cos(1.3) * 14, 13.5); g.stroke(); break;
      case 'no': g.fillStyle = '#6a4a2a'; g.fillRect(8, -2, 20, 4); g.strokeStyle = '#8a6a3a'; g.lineWidth = 3; g.beginPath(); g.moveTo(24, -10); g.lineTo(24, 10); g.stroke(); break;
      case 'riu': line(4, 34, '#5a3a1a', 4); g.fillStyle = '#c8ced6'; g.beginPath(); g.moveTo(28, -2); g.quadraticCurveTo(36, -18, 44, -14); g.lineTo(42, 6); g.lineTo(28, 3); g.fill(); break;
      case 'chuy': line(4, 30, '#4a2a14', 5); g.fillStyle = '#5a5a62'; circle(g, 36, 0, 9); g.fill(); break;
      case 'truong': line(4, 42, '#6a4a2a', 3); g.fillStyle = '#ffe070'; circle(g, 44, 0, 5); g.fill(); break;
      case 'binh': g.fillStyle = '#8a4a2a'; circle(g, 18, 0, 7); g.fill(); g.fillStyle = '#ff7a1a'; circle(g, 18, -6, 3 + Math.random() * 2); g.fill(); break;
      case 'thuan': g.fillStyle = '#7a5a3a'; g.beginPath(); g.ellipse(16, 0, 6, 18, 0, 0, TAU); g.fill(); g.strokeStyle = '#d8a83a'; g.lineWidth = 2; g.stroke(); break;
    }
  }
  /* o: { look:{body,skin,helm,wpn}, face, r, swing, swingK, flash, walk, horse, captain, ring } */
  function unitTop(g, x, y, o, t) {
    const r = o.r, L = o.look;
    g.save(); g.translate(x, y);
    if (o.air > 0) { g.translate(0, -Math.sin(Math.min(1, o.air) * Math.PI) * 26); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(0, r * 0.75, r * 0.95, r * 0.38, 0, 0, TAU); g.fill();
    if (o.horse) { g.save(); g.rotate(o.face); g.fillStyle = '#6a4024'; g.beginPath(); g.ellipse(0, 0, r * 1.5, r * 0.75, 0, 0, TAU); g.fill(); g.fillStyle = '#4a2a14'; g.beginPath(); g.ellipse(r * 1.45, 0, r * 0.5, r * 0.32, 0, 0, TAU); g.fill(); g.restore(); }
    if (o.ring) { g.strokeStyle = o.ring; g.lineWidth = 3; circle(g, 0, 0, r + 5); g.stroke(); }
    // thân
    g.fillStyle = o.flash ? '#fff' : L.body; circle(g, 0, 0, r); g.fill();
    g.fillStyle = 'rgba(255,255,255,.2)'; circle(g, -r * 0.3, -r * 0.35, r * 0.45); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.5)'; g.lineWidth = 2; circle(g, 0, 0, r); g.stroke();
    // mũ (nửa trên)
    const hc = { crown: '#2f7a3a', greenhat: '#2f8a4a', silver: '#dfe6ee', gold: '#e0b040', iron: '#7a828c', scholar: '#1a1a22', lion: '#e8ecf2', yellow: '#f0c820', taoist: '#e8c020', pheasant: '#e0b040', pirate: '#c0392b', emperor: '#1a1a1a', wild: '#16161a', bald: null }[L.helm];
    if (hc) { g.fillStyle = hc; g.beginPath(); g.arc(0, -1, r + 1, Math.PI * 1.08, Math.PI * 1.92); g.closePath(); g.fill(); }
    if (L.helm === 'pheasant') { g.strokeStyle = '#c0392b'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(-3, -r); g.quadraticCurveTo(-10, -r - 26, -24, -r - 18); g.moveTo(3, -r); g.quadraticCurveTo(8, -r - 30, -10, -r - 30); g.stroke(); }
    if (L.helm === 'silver' || L.helm === 'gold' || L.helm === 'lion') { g.fillStyle = '#c0392b'; g.beginPath(); g.moveTo(-2, -r); g.lineTo(0, -r - 9); g.lineTo(2, -r); g.fill(); }
    // mặt hướng theo face
    const ex = Math.cos(o.face) * r * 0.32, ey = Math.sin(o.face) * r * 0.22 + r * 0.08;
    g.fillStyle = L.skin; g.beginPath(); g.ellipse(ex * 0.8, ey + 1, r * 0.62, r * 0.48, 0, 0, TAU); g.fill();
    g.fillStyle = '#fff'; circle(g, ex - r * 0.22, ey, r * 0.18); circle(g, ex + r * 0.22, ey, r * 0.18); g.fill();
    g.fillStyle = '#111'; circle(g, ex * 1.25 - r * 0.22, ey * 1.1, r * 0.09); circle(g, ex * 1.25 + r * 0.22, ey * 1.1, r * 0.09); g.fill();
    if (L.beard === 'long' || L.beard === 'white' || L.beard === 'wild') { g.fillStyle = L.beard === 'white' ? '#eee' : '#141414'; g.beginPath(); g.ellipse(ex * 0.8, ey + r * 0.42, r * 0.3, r * 0.22, 0, 0, TAU); g.fill(); }
    // vũ khí
    let a = o.face;
    if (o.swing > 0) {
      const k = o.swingK;
      if (k === 'spin') a += (1 - o.swing / 0.4) * TAU * 1.2;
      else if (k === 'a0') a += -1.3 + (1 - o.swing / 0.22) * 2.6;
      else if (k === 'a1') a += 1.3 - (1 - o.swing / 0.22) * 2.6;
      else if (k === 'a2') a += -1.8 + (1 - o.swing / 0.32) * 3.6;
      else if (k === 'up' || k === 'skill') a -= 0.6;
    }
    g.rotate(a); g.translate(r * 0.6, r * 0.3);
    weaponTop(g, L.wpn, o.wcol);
    g.restore();
  }

  /* =============================================================
     CHIẾN TRƯỜNG
     ============================================================= */
  function field(g, F, W, H, t) {
    const th = TQ.THEMES[F.theme], P = F.P;
    const z = F.zoomOverride || clamp(Math.min(W, H) / 520, 0.62, 1.25);
    F.zoom = z;
    const sh = F.shake > 0 && TQ.S.set.shake ? F.shake * 14 : 0;
    const cx = clamp(P.x, W / 2 / z, F.W - W / 2 / z) + rand(-sh, sh), cy = clamp(P.y, H / 2 / z, F.H - H / 2 / z) + rand(-sh, sh);
    F.cam = { x: cx, y: cy, z };
    g.fillStyle = th.g1; g.fillRect(0, 0, W, H);
    g.save(); g.translate(W / 2, H / 2); g.scale(z, z); g.translate(-cx, -cy);
    const vx0 = cx - W / 2 / z - 100, vx1 = cx + W / 2 / z + 100, vy0 = cy - H / 2 / z - 100, vy1 = cy + H / 2 / z + 100;
    // nền ô cỏ / đất
    const T = 120;
    for (let x = Math.floor(vx0 / T) * T; x < vx1; x += T) for (let y = Math.floor(vy0 / T) * T; y < vy1; y += T) {
      const h = ((x * 73856093) ^ (y * 19349663)) >>> 0;
      if (h % 3 === 0) { g.fillStyle = h % 2 ? th.g2 : th.g3; g.fillRect(x, y, T, T); }
    }
    // mép bản đồ
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 30; g.strokeRect(-15, -15, F.W + 30, F.H + 30);
    // trang trí
    for (const d of F.deco) {
      if (d.x < vx0 || d.x > vx1 || d.y < vy0 || d.y > vy1) continue;
      g.fillStyle = F.theme === 'snow' ? 'rgba(160,180,200,.5)' : F.theme === 'desert' ? 'rgba(140,100,50,.35)' : 'rgba(30,60,20,.35)';
      if (d.k === 0) { for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(d.x + i * 4, d.y); g.lineTo(d.x + i * 6, d.y - 10 * d.s); g.lineTo(d.x + i * 4 + 2, d.y); g.fill(); } }
      else if (d.k === 1) { g.fillStyle = F.theme === 'snow' ? '#fff' : '#f0e070'; circle(g, d.x, d.y, 2.5 * d.s); g.fill(); }
      else if (d.k === 2) { g.beginPath(); g.ellipse(d.x, d.y, 12 * d.s, 5 * d.s, 0, 0, TAU); g.fill(); }
    }
    // vật cản: nước trước (hồ + sông: bờ đất rồi mặt nước để dòng sông liền mạch)
    for (const o of F.obstacles) if (o.type === 'water' && near(o)) drawObstacle(g, o, t, th);
    g.fillStyle = F.theme === 'snow' ? '#b8c4cc' : '#8a7a52';
    for (const o of F.obstacles) if (o.type === 'river' && near(o)) { circle(g, o.x, o.y, o.r + 10); g.fill(); }
    g.fillStyle = F.theme === 'snow' ? '#7ab0d8' : '#2f75ad';
    for (const o of F.obstacles) if (o.type === 'river' && near(o)) { circle(g, o.x, o.y, o.r); g.fill(); }
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.lineWidth = 2;
    for (const o of F.obstacles) if (o.type === 'river' && near(o) && ((o.x * 7 + o.y * 3) | 0) % 3 === 0) { g.beginPath(); g.ellipse(o.x + Math.sin(t * 1.5 + o.x) * 12, o.y, 16, 3, 0, 0, Math.PI); g.stroke(); }
    // cầu & cổng trên các dải địa hình
    for (const gp of F.gaps || []) if (near(gp, 200)) drawGap(g, gp, t);
    // đồn
    for (const o of F.outposts) if (near(o, 300)) drawOutpost(g, F, o, t);
    // đồ rơi
    for (const d of F.drops) if (near(d)) drawDrop(g, d, t);
    // cảnh báo vùng
    for (const z2 of F.zones) {
      if ((z2.k === 'strike' || z2.k === 'erupt') && z2.t > 0) { g.strokeStyle = TQ.EL[z2.el][0]; g.globalAlpha = 0.5; g.lineWidth = 2; circle(g, z2.x, z2.y, z2.r * (1 - z2.t / (z2.delay + 0.001) * 0.5)); g.stroke(); g.globalAlpha = 1; }
      if (z2.k === 'firepot') {
        const k = 1 - z2.t / 0.9; g.fillStyle = 'rgba(255,60,20,.18)'; circle(g, z2.x, z2.y, z2.r); g.fill(); g.strokeStyle = 'rgba(255,80,30,.7)'; g.lineWidth = 2; circle(g, z2.x, z2.y, z2.r * k); g.stroke();
        const px = z2.sx + (z2.x - z2.sx) * k, py = z2.sy + (z2.y - z2.sy) * k - Math.sin(k * Math.PI) * 120;
        g.fillStyle = '#6a3a1a'; circle(g, px, py, 7); g.fill(); g.fillStyle = '#ff9a2a'; circle(g, px, py - 6, 4); g.fill();
      }
      if (z2.k === 'beam') drawBeamTop(g, z2, t);
      if (z2.k === 'spin') { g.globalAlpha = 0.25; g.fillStyle = TQ.EL[z2.el][0]; circle(g, z2.x, z2.y, z2.r); g.fill(); g.globalAlpha = 1; }
    }
    // vật cản đứng (đá, cây) + người, xếp theo y
    const list = [];
    for (const o of F.obstacles) if (o.type !== 'water' && o.type !== 'river' && near(o)) list.push({ y: o.y + o.r * 0.4, f: () => drawObstacle(g, o, t, th) });
    for (const u of F.enemies) if (near(u)) list.push({ y: u.y, f: () => drawSoldier(g, u, t) });
    for (const u of F.allies) if (near(u)) list.push({ y: u.y, f: () => drawSoldier(g, u, t) });
    for (const ge of F.gens) if (ge.alive && near(ge)) list.push({ y: ge.y, f: () => drawGenTop(g, F, ge, t) });
    list.push({ y: P.y, f: () => drawHeroTop(g, F, t) });
    list.sort((a, b) => a.y - b.y);
    for (const it of list) it.f();
    // đạn
    for (const s of F.shots) if (!(s.delay > 0) && near(s)) drawShotTop(g, s, t);
    // hiệu ứng
    for (const f of F.fx) if (near(f, 400)) drawFxTop(g, f, t);
    // chữ nổi
    g.textAlign = 'center';
    for (const tx of F.texts) { g.globalAlpha = clamp(tx.t * 2, 0, 1); g.font = `800 ${tx.big ? 18 : 13}px ${FONT}`; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(tx.s, tx.x, tx.y); g.fillStyle = tx.col; g.fillText(tx.s, tx.x, tx.y); }
    g.globalAlpha = 1;
    g.restore();
    // không khí theo địa hình (tuyết, tàn lửa, bụi, mưa, đêm…)
    ambient(g, th.amb, W, H, t, cx * z, cy * z);
    // mũi tên chỉ mục tiêu
    objectiveArrow(g, F, W, H, t);
    function near(o, pad) { pad = pad || 120; return o.x > vx0 - pad && o.x < vx1 + pad && o.y > vy0 - pad && o.y < vy1 + pad; }
  }
  function drawObstacle(g, o, t, th) {
    const x = o.x, y = o.y, r = o.r;
    switch (o.type) {
      case 'water': {
        const gr = g.createRadialGradient(x, y, r * 0.2, x, y, r * 1.1); gr.addColorStop(0, '#3a8ac8'); gr.addColorStop(1, '#2a6a9a');
        g.fillStyle = '#8a7a52'; g.beginPath(); g.ellipse(x, y, r * 1.08, r * 0.86, 0, 0, TAU); g.fill();
        g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.8, 0, 0, TAU); g.fill();
        g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(x + Math.sin(t + i) * 10, y + i * 12 - 12, r * 0.3, 3, 0, 0, Math.PI); g.stroke(); }
        break;
      }
      case 'tree': case 'pine': {
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 6, y + r * 0.6, r * 1.1, r * 0.45, 0, 0, TAU); g.fill();
        g.fillStyle = '#5a3a1a'; g.fillRect(x - 5, y - 4, 10, r * 0.7);
        if (o.type === 'pine') { g.fillStyle = '#2a5a3a'; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(x - r * (1 - i * 0.22), y - i * r * 0.5); g.lineTo(x, y - r * 1.2 - i * r * 0.5); g.lineTo(x + r * (1 - i * 0.22), y - i * r * 0.5); g.fill(); } g.fillStyle = '#f0f4f8'; g.beginPath(); g.moveTo(x - 8, y - r * 1.9); g.lineTo(x, y - r * 2.2); g.lineTo(x + 8, y - r * 1.9); g.fill(); }
        else { const c1 = th === TQ.THEMES.forest ? '#2a5a24' : '#3a7a2a'; g.fillStyle = c1; circle(g, x, y - r * 0.5, r); g.fill(); g.fillStyle = shade(c1, 0.15); circle(g, x - r * 0.35, y - r * 0.8, r * 0.6); g.fill(); g.fillStyle = 'rgba(0,0,0,.15)'; circle(g, x + r * 0.3, y - r * 0.2, r * 0.6); g.fill(); }
        break;
      }
      case 'rock': {
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 5, y + r * 0.4, r, r * 0.4, 0, 0, TAU); g.fill();
        g.fillStyle = '#7a7a80'; g.beginPath(); g.moveTo(x - r, y + r * 0.3); g.lineTo(x - r * 0.7, y - r * 0.6); g.lineTo(x, y - r * 0.9); g.lineTo(x + r * 0.8, y - r * 0.4); g.lineTo(x + r, y + r * 0.35); g.closePath(); g.fill();
        g.fillStyle = '#9a9aa0'; g.beginPath(); g.moveTo(x - r * 0.7, y - r * 0.6); g.lineTo(x, y - r * 0.9); g.lineTo(x + r * 0.1, y - r * 0.1); g.lineTo(x - r * 0.5, y); g.closePath(); g.fill();
        break;
      }
      case 'wall': {
        const s2 = r * 1.15;
        g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - s2 + 6, y - s2 * 0.3 + 6, s2 * 2, s2 * 1.4);
        g.fillStyle = '#7a746c'; g.fillRect(x - s2, y - s2 * 0.9, s2 * 2, s2 * 1.8);
        g.fillStyle = '#948d84'; g.fillRect(x - s2, y - s2 * 0.9, s2 * 2, s2 * 0.5);
        g.fillStyle = '#5a554e'; for (let i = 0; i < 3; i++) g.fillRect(x - s2 + i * s2 * 0.72, y - s2 * 1.15, s2 * 0.42, s2 * 0.3);
        g.strokeStyle = 'rgba(0,0,0,.25)'; g.lineWidth = 1.5; g.strokeRect(x - s2, y - s2 * 0.9, s2 * 2, s2 * 1.8);
        break;
      }
      case 'cliff': {
        g.fillStyle = 'rgba(0,0,0,.3)'; g.beginPath(); g.ellipse(x + 8, y + r * 0.5, r * 1.1, r * 0.45, 0, 0, TAU); g.fill();
        const c1 = th === TQ.THEMES.snow ? '#8a94a0' : th === TQ.THEMES.desert ? '#9a7a4a' : '#6a5a48';
        g.fillStyle = shade(c1, -0.2); g.beginPath(); g.moveTo(x - r * 1.1, y + r * 0.4); g.lineTo(x - r * 0.8, y - r * 0.9); g.lineTo(x - r * 0.1, y - r * 1.3); g.lineTo(x + r * 0.7, y - r * 0.8); g.lineTo(x + r * 1.1, y + r * 0.4); g.closePath(); g.fill();
        g.fillStyle = c1; g.beginPath(); g.moveTo(x - r * 0.8, y - r * 0.9); g.lineTo(x - r * 0.1, y - r * 1.3); g.lineTo(x + r * 0.05, y - r * 0.2); g.lineTo(x - r * 0.6, y + r * 0.1); g.closePath(); g.fill();
        if (th === TQ.THEMES.snow || th === TQ.THEMES.mountain) { g.fillStyle = '#f0f4f8'; g.beginPath(); g.moveTo(x - r * 0.45, y - r * 1.1); g.lineTo(x - r * 0.1, y - r * 1.3); g.lineTo(x + r * 0.3, y - r * 1.05); g.lineTo(x - r * 0.1, y - r * 0.95); g.fill(); }
        break;
      }
      case 'palisade': {
        g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x + 4, y + 6, r, r * 0.35, 0, 0, TAU); g.fill();
        for (let i = -1; i <= 1; i++) { g.fillStyle = '#6a4a2a'; g.fillRect(x + i * r * 0.55 - 4, y - r * 1.2, 8, r * 1.4); g.fillStyle = '#8a6a3a'; g.beginPath(); g.moveTo(x + i * r * 0.55 - 4, y - r * 1.2); g.lineTo(x + i * r * 0.55, y - r * 1.6); g.lineTo(x + i * r * 0.55 + 4, y - r * 1.2); g.fill(); }
        g.strokeStyle = '#4a3018'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r, y - r * 0.6); g.lineTo(x + r, y - r * 0.6); g.stroke();
        break;
      }
      case 'bush': g.fillStyle = '#3a6a2a'; for (let i = 0; i < 4; i++) { circle(g, x + Math.cos(i * 1.7) * r * 0.5, y + Math.sin(i * 1.7) * r * 0.3, r * 0.6); g.fill(); } break;
      case 'reed': g.strokeStyle = '#6a8a3a'; g.lineWidth = 2; for (let i = 0; i < 8; i++) { g.beginPath(); g.moveTo(x - r + i * r / 4, y + r * 0.4); g.lineTo(x - r + i * r / 4 + Math.sin(t * 2 + i) * 4, y - r * 0.8); g.stroke(); } g.fillStyle = '#6a4a2a'; for (let i = 0; i < 3; i++) { g.fillRect(x - r * 0.6 + i * r * 0.6, y - r * 0.9, 3, 9); } break;
      case 'lantern': g.fillStyle = '#5a3a1a'; g.fillRect(x - 3, y - r, 6, r * 1.3); g.fillStyle = '#e8402a'; g.beginPath(); g.ellipse(x, y - r, r * 0.45, r * 0.55, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,200,80,.25)'; circle(g, x, y - r, r * 1.2); g.fill(); break;
    }
  }
  /* Cầu qua sông / cổng qua tường */
  function drawGap(g, gp, t) {
    g.save(); g.translate(gp.x, gp.y); g.rotate(gp.a || 0);
    if (gp.k === 'bridge') {
      const L = 120, Wd = gp.r * 1.1;
      g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(-Wd / 2 + 6, -L + 6, Wd, L * 2);
      g.fillStyle = '#8a5a2a'; g.fillRect(-Wd / 2, -L, Wd, L * 2);
      g.strokeStyle = '#5a3a1a'; g.lineWidth = 2; for (let y = -L; y <= L; y += 14) { g.beginPath(); g.moveTo(-Wd / 2, y); g.lineTo(Wd / 2, y); g.stroke(); }
      g.fillStyle = '#c0392b'; g.fillRect(-Wd / 2 - 5, -L, 6, L * 2); g.fillRect(Wd / 2 - 1, -L, 6, L * 2);
    } else {
      // hai tháp canh hai bên cổng
      for (const sgn of [-1, 1]) {
        const x = sgn * (gp.r + 18);
        g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(x - 24 + 6, -20 + 6, 48, 48);
        g.fillStyle = gp.t === 'palisade' ? '#7a5a32' : '#6a645c'; g.fillRect(x - 24, -26, 48, 52);
        g.fillStyle = '#a0302a'; g.beginPath(); g.moveTo(x - 32, -26); g.lineTo(x, -50); g.lineTo(x + 32, -26); g.closePath(); g.fill();
      }
      g.strokeStyle = 'rgba(255,220,120,.5)'; g.lineWidth = 3; g.setLineDash([10, 10]); g.beginPath(); g.moveTo(-gp.r, 0); g.lineTo(gp.r, 0); g.stroke(); g.setLineDash([]);
    }
    g.restore();
  }
  /* Hạt không khí theo địa hình, vẽ theo toạ độ màn hình (lệch nhẹ theo camera) */
  function ambient(g, k, W, H, t, ox, oy) {
    if (!k) return;
    if (k === 'night') { const gr = g.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75); gr.addColorStop(0, 'rgba(10,10,40,0)'); gr.addColorStop(1, 'rgba(10,10,40,.55)'); g.fillStyle = gr; g.fillRect(0, 0, W, H); return; }
    const N = k === 'rain' ? 90 : k === 'cloud' ? 6 : 50;
    for (let i = 0; i < N; i++) {
      const a = (i * 9301 + 49297) % 233280 / 233280, b = (i * 4271 + 1123) % 7919 / 7919;
      let x, y;
      switch (k) {
        case 'snow': x = mod(a * W + Math.sin(t + i) * 30 - ox * 0.3, W); y = mod(b * H + t * (40 + i % 5 * 12) - oy * 0.3, H); g.fillStyle = 'rgba(255,255,255,.85)'; circle(g, x, y, 1.5 + i % 3); g.fill(); break;
        case 'ember': x = mod(a * W + Math.sin(t * 2 + i) * 20 - ox * 0.3, W); y = mod(b * H - t * (30 + i % 4 * 15) - oy * 0.3, H); g.fillStyle = i % 2 ? 'rgba(255,140,40,.8)' : 'rgba(255,220,90,.7)'; circle(g, x, y, 1.5 + i % 2); g.fill(); break;
        case 'dust': x = mod(a * W + t * (80 + i % 4 * 30) - ox * 0.3, W); y = mod(b * H + Math.sin(t + i) * 10 - oy * 0.3, H); g.strokeStyle = 'rgba(230,200,140,.35)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 18, y); g.stroke(); break;
        case 'leaf': x = mod(a * W + t * 30 + Math.sin(t * 2 + i) * 30 - ox * 0.3, W); y = mod(b * H + t * 25 - oy * 0.3, H); if (i % 2) break; g.fillStyle = i % 4 ? 'rgba(240,200,80,.7)' : 'rgba(220,120,60,.7)'; g.beginPath(); g.ellipse(x, y, 4, 2, t * 2 + i, 0, TAU); g.fill(); break;
        case 'rain': x = mod(a * W - t * 60 - ox * 0.2, W); y = mod(b * H + t * 700 - oy * 0.2, H); g.strokeStyle = 'rgba(200,220,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 4, y + 14); g.stroke(); break;
        case 'cloud': x = mod(a * W * 1.5 + t * 14 - ox * 0.5, W + 400) - 200; y = mod(b * H - oy * 0.5, H); g.fillStyle = 'rgba(255,255,255,.12)'; g.beginPath(); g.ellipse(x, y, 180, 50, 0, 0, TAU); g.fill(); break;
      }
    }
  }
  const mod = (v, m) => ((v % m) + m) % m;
  function drawOutpost(g, F, o, t) {
    const fac = o.side === 'a' ? TQ.FACTION.thuc : TQ.FACTION[F.B.fac];
    const R = o.r;
    g.fillStyle = o.side === 'a' ? 'rgba(80,200,110,.12)' : 'rgba(220,60,40,.10)'; circle(g, o.x, o.y, R); g.fill();
    // hàng rào cọc gỗ
    const n = Math.floor(R / 6);
    for (let i = 0; i < n; i++) {
      const a = i / n * TAU; if (!o.hq && Math.abs(Math.sin(a * 0.5 - 0.4)) < 0.12) continue;
      const x = o.x + Math.cos(a) * R, y = o.y + Math.sin(a) * R;
      g.fillStyle = '#6a4a2a'; g.fillRect(x - 3, y - 12, 6, 14); g.fillStyle = '#8a6a3a'; g.beginPath(); g.moveTo(x - 3, y - 12); g.lineTo(x, y - 17); g.lineTo(x + 3, y - 12); g.fill();
    }
    // lều
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(o.x + 6, o.y + 18, 34, 10, 0, 0, TAU); g.fill();
    g.fillStyle = o.side === 'a' ? '#e8e0c8' : '#d8c8a8'; g.beginPath(); g.moveTo(o.x - 32, o.y + 16); g.lineTo(o.x, o.y - 22); g.lineTo(o.x + 32, o.y + 16); g.closePath(); g.fill();
    g.fillStyle = fac.flag; g.beginPath(); g.moveTo(o.x - 10, o.y + 16); g.lineTo(o.x, o.y - 6); g.lineTo(o.x + 10, o.y + 16); g.fill();
    // cờ
    const fx = o.x + 40, fy = o.y - 20;
    g.fillStyle = '#4a3a2a'; g.fillRect(fx - 2, fy - 50, 4, 64);
    g.fillStyle = fac.flag; g.beginPath(); g.moveTo(fx + 2, fy - 50); g.quadraticCurveTo(fx + 20, fy - 44 + Math.sin(t * 4) * 4, fx + 36, fy - 46); g.lineTo(fx + 34, fy - 24); g.quadraticCurveTo(fx + 18, fy - 28 + Math.sin(t * 4 + 1) * 4, fx + 2, fy - 26); g.fill();
    g.fillStyle = '#fff'; g.font = `bold 13px serif`; g.textAlign = 'center'; g.fillText(o.side === 'a' ? '漢' : ({ khan: '黄', dong: '董', vien: '袁', nguy: '魏', ngo: '吳' })[F.B.fac], fx + 18, fy - 32);
    // bản doanh
    if (o.hq) {
      if (!F.gateOpen) {
        g.strokeStyle = `rgba(255,70,40,${0.5 + Math.sin(t * 4) * 0.2})`; g.lineWidth = 6; g.setLineDash([16, 10]); circle(g, o.x, o.y, R + 70); g.stroke(); g.setLineDash([]);
        g.fillStyle = '#ffd25a'; g.font = `800 16px ${FONT}`; g.fillText('🔒 Cổng bản doanh đóng', o.x, o.y - R - 84);
      }
      g.fillStyle = '#ffd25a'; g.font = `700 15px ${HEAD}`; g.fillText('BẢN DOANH', o.x, o.y + R + 30);
    }
    // tiến độ chiếm
    if (o.side === 'e' && !o.hq) {
      if (o.cap > 0) { g.strokeStyle = '#6eff8a'; g.lineWidth = 6; g.beginPath(); g.arc(o.x, o.y, R - 8, -Math.PI / 2, -Math.PI / 2 + o.cap / TQ.CB.CAPTURE_TIME * TAU); g.stroke(); }
      const msg = o.gen ? '' : o.captain ? 'Hạ Đội trưởng' : o.inside > 0 ? `Dẹp lính (${o.inside})` : 'Đứng vào để chiếm';
      if (msg) { g.font = `700 12px ${FONT}`; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(msg, o.x, o.y + R + 18); g.fillStyle = '#ffe9b0'; g.fillText(msg, o.x, o.y + R + 18); }
    }
  }
  function drawDrop(g, d, t) {
    const y = d.y + Math.sin(d.bob) * 3;
    if (d.t < 5 && Math.floor(d.t * 6) % 2) g.globalAlpha = 0.4;
    g.fillStyle = 'rgba(255,220,100,.2)'; circle(g, d.x, y, 16); g.fill();
    g.lineWidth = 2; g.strokeStyle = 'rgba(0,0,0,.5)';
    if (d.type === 'bun') { g.fillStyle = '#f8f0e0'; g.beginPath(); g.ellipse(d.x, y + 2, 11, 8, 0, 0, TAU); g.fill(); g.stroke(); g.strokeStyle = '#d8c8a8'; g.beginPath(); g.arc(d.x, y - 2, 5, 0.3, 2.8); g.stroke(); }
    else if (d.type === 'wine') { g.fillStyle = '#c8a070'; g.beginPath(); g.ellipse(d.x, y + 3, 8, 9, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#c0392b'; g.fillRect(d.x - 4, y - 11, 8, 6); }
    else if (d.type === 'gold') { g.fillStyle = '#ffd25a'; g.beginPath(); g.ellipse(d.x, y, 9, 6, 0, 0, TAU); g.fill(); g.stroke(); g.fillStyle = '#8a6a1a'; g.fillRect(d.x - 2, y - 2, 4, 4); }
    else { g.fillStyle = d.type === 'buffatk' ? '#ff5a3a' : '#5ad0ff'; star(g, d.x, y, 11, g.fillStyle); }
    g.globalAlpha = 1;
  }
  function drawSoldier(g, u, t) {
    const fac = TQ.FACTION[u.fac];
    const look = { body: fac.body, skin: '#e8c09a', helm: u.S.captain ? 'iron' : u.fac === 'khan' ? 'yellow' : 'iron', wpn: u.S.wpn, beard: u.S.captain ? 'short' : 'none' };
    if (u.S.captain) look.helm = 'gold';
    unitTop(g, u.x, u.y, { look, face: u.face, r: u.r, swing: u.swing, swingK: 'a0', flash: u.hitT > 0, horse: u.S.horse, air: u.airT, ring: u.S.captain ? '#ffd25a' : null }, t);
    if (u.wind > 0 && u.team === 'e' && u.S.kind !== 'charge') { g.fillStyle = '#ff3a3a'; g.font = `900 14px ${FONT}`; g.textAlign = 'center'; g.fillText('!', u.x, u.y - u.r - 10); }
    if (u.stunT > 0.3 && u.airT <= 0) for (let i = 0; i < 2; i++) { const a = t * 6 + i * 3; star(g, u.x + Math.cos(a) * 10, u.y - u.r - 6 + Math.sin(a) * 3, 3.5, '#ffe14a'); }
    if (u.hp < u.maxHp) { const w = u.r * 2; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(u.x - w / 2, u.y - u.r - 8, w, 4); g.fillStyle = u.team === 'e' ? '#e5484d' : '#5ad06a'; g.fillRect(u.x - w / 2, u.y - u.r - 8, w * Math.max(0, u.hp / u.maxHp), 4); }
    if (u.S.captain) { g.font = `700 11px ${FONT}`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText('Đội trưởng', u.x, u.y - u.r - 12); g.fillStyle = '#ffd25a'; g.fillText('Đội trưởng', u.x, u.y - u.r - 12); }
  }
  function drawGenTop(g, F, ge, t) {
    const L = ge.def.look;
    g.fillStyle = `rgba(255,${ge.boss ? 60 : 140},40,${0.18 + Math.sin(t * 3) * 0.08})`; circle(g, ge.x, ge.y, 46); g.fill();
    unitTop(g, ge.x, ge.y + Math.sin(ge.bob * 2) * 1.5, { look: L, face: ge.face, r: L.fat ? 26 : 22, swing: 0, horse: true, ring: ge.boss ? '#ff5a3a' : '#ffb03a' }, t);
    g.textAlign = 'center'; g.font = `800 15px ${HEAD}`; g.lineWidth = 4; g.strokeStyle = '#000';
    const s = (ge.boss ? '★ ' : '') + ge.def.name; g.strokeText(s, ge.x, ge.y - 44); g.fillStyle = ge.boss ? '#ff8a6a' : '#ffd25a'; g.fillText(s, ge.x, ge.y - 44);
    if (ge.boss && !F.gateOpen) { g.font = `600 11px ${FONT}`; g.strokeText('chưa thể khiêu chiến', ge.x, ge.y + 44); g.fillStyle = '#ddd'; g.fillText('chưa thể khiêu chiến', ge.x, ge.y + 44); }
  }
  function drawHeroTop(g, F, t) {
    const P = F.P;
    if (P.buffs.rage) { const gr = g.createRadialGradient(P.x, P.y, 8, P.x, P.y, 40); gr.addColorStop(0, 'rgba(255,60,30,.5)'); gr.addColorStop(1, 'rgba(255,60,30,0)'); g.fillStyle = gr; circle(g, P.x, P.y, 40); g.fill(); }
    if (P.buffs.iron) { g.strokeStyle = 'rgba(255,230,150,.7)'; g.lineWidth = 3; circle(g, P.x, P.y, 26 + Math.sin(t * 6) * 2); g.stroke(); }
    if (P.ultT > 0) { const gr = g.createRadialGradient(P.x, P.y, 10, P.x, P.y, 70); gr.addColorStop(0, TQ.EL[P.h.ult.el][0] + 'aa'); gr.addColorStop(1, TQ.EL[P.h.ult.el][0] + '00'); g.fillStyle = gr; circle(g, P.x, P.y, 70); g.fill(); }
    g.fillStyle = 'rgba(90,255,140,.25)'; g.beginPath(); g.ellipse(P.x, P.y + 14, 24, 9, 0, 0, TAU); g.fill();
    const blink = P.hurtT > 0 && Math.floor(t * 30) % 2;
    unitTop(g, P.x, P.y, { look: P.h.look, face: P.face, r: P.r + 2, swing: P.swing, swingK: P.swingK, flash: blink, horse: TQ.S.horse > 0, ring: '#5aff8a' }, t);
  }
  function drawShotTop(g, s, t) {
    const c = s.el ? TQ.EL[s.el] : null;
    g.save(); g.translate(s.x, s.y); g.rotate(s.a);
    switch (s.k) {
      case 'wave': { g.globalAlpha = 0.85; g.strokeStyle = c[0]; g.lineWidth = s.size * 0.28; g.beginPath(); g.arc(-s.size * 0.4, 0, s.size * 0.6, -1.1, 1.1); g.stroke(); g.strokeStyle = c[1]; g.lineWidth = 3; g.stroke(); break; }
      case 'blade': g.fillStyle = c[0]; g.beginPath(); g.moveTo(14, 0); g.lineTo(-8, -5); g.lineTo(-4, 0); g.lineTo(-8, 5); g.fill(); g.fillStyle = c[1]; g.fillRect(-2, -1, 12, 2); break;
      case 'tornado': g.rotate(-s.a); for (let i = 0; i < 5; i++) { g.strokeStyle = c[i % 2 ? 0 : 1]; g.globalAlpha = 0.6; g.lineWidth = 4; g.beginPath(); g.ellipse(0, -i * 10, 16 + i * 8, 7 + i * 2, 0, t * 10 + i, t * 10 + i + 4.5); g.stroke(); } break;
      case 'arrow': g.strokeStyle = '#d9c39a'; g.lineWidth = 2; g.beginPath(); g.moveTo(-12, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#ddd'; g.beginPath(); g.moveTo(10, 0); g.lineTo(4, -3); g.lineTo(4, 3); g.fill(); break;
      case 'orb': { const gr = g.createRadialGradient(0, 0, 1, 0, 0, 12); gr.addColorStop(0, '#fff'); gr.addColorStop(0.5, '#c060ff'); gr.addColorStop(1, 'rgba(160,60,255,0)'); g.fillStyle = gr; circle(g, 0, 0, 12); g.fill(); break; }
    }
    g.restore(); g.globalAlpha = 1;
  }
  function drawBeamTop(g, z, t) {
    const c = TQ.EL[z.el], k = z.t / z.T;
    g.save(); g.translate(z.x, z.y); g.rotate(z.a);
    g.globalAlpha = 0.35 + k * 0.4; g.fillStyle = c[0]; g.fillRect(10, -z.w / 2, z.len, z.w);
    g.globalAlpha = 0.9; g.fillStyle = c[1]; g.fillRect(10, -z.w / 6, z.len, z.w / 3);
    g.restore(); g.globalAlpha = 1;
  }
  function drawFxTop(g, f, t) {
    const k = f.t / f.T;
    g.globalAlpha = clamp(k * 1.5, 0, 1);
    switch (f.k) {
      case 'p': g.fillStyle = f.c; g.fillRect(f.x - f.r / 2, f.y - f.r / 2, f.r, f.r); break;
      case 'slash': g.strokeStyle = f.c; g.lineWidth = 12 * k + 2; g.beginPath(); if (f.arc >= TAU) g.arc(f.x, f.y, f.r * 0.85, 0, TAU); else g.arc(f.x, f.y, f.r * 0.85, f.a - f.arc / 2, f.a + f.arc / 2); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); break;
      case 'ring': g.strokeStyle = f.c; g.lineWidth = 4; circle(g, f.x, f.y, f.r + (1 - k) * 40); g.stroke(); break;
      case 'quake': g.strokeStyle = f.c; g.lineWidth = 10 * k; circle(g, f.x, f.y, f.r * (1 - k * 0.7)); g.stroke(); g.globalAlpha *= 0.3; g.fillStyle = f.c; circle(g, f.x, f.y, f.r * (1 - k * 0.7)); g.fill(); break;
      case 'roar': for (let i = 0; i < 3; i++) { g.strokeStyle = f.c; g.lineWidth = 5; circle(g, f.x, f.y, f.r * ((1 - k) + i * 0.2) % f.r + 10); g.stroke(); } break;
      case 'trail': { g.save(); g.translate(f.x, f.y); g.rotate(f.a); const gr = g.createLinearGradient(0, 0, f.len, 0); gr.addColorStop(0, f.c + '00'); gr.addColorStop(1, f.c); g.fillStyle = gr; g.fillRect(0, -10, f.len, 20); g.restore(); break; }
      case 'bolt': { g.strokeStyle = f.c; g.lineWidth = 4; g.beginPath(); let y = f.y - 300, x = f.x; g.moveTo(x, y); while (y < f.y) { y += 30; x = f.x + (y < f.y ? rand(-14, 14) : 0); g.lineTo(x, Math.min(y, f.y)); } g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 1.5; g.stroke(); g.fillStyle = f.c; g.globalAlpha *= 0.4; circle(g, f.x, f.y, f.r * (1.2 - k * 0.5)); g.fill(); break; }
      case 'meteor': { const gr = g.createRadialGradient(f.x, f.y, 2, f.x, f.y, f.r); gr.addColorStop(0, '#fff8d0'); gr.addColorStop(0.4, f.c); gr.addColorStop(1, f.c + '00'); g.fillStyle = gr; circle(g, f.x, f.y, f.r * (1.3 - k * 0.5)); g.fill(); break; }
      case 'pillar': { g.fillStyle = f.c; g.globalAlpha *= 0.7; g.beginPath(); g.ellipse(f.x, f.y, f.r * 0.6, f.r * 0.3, 0, 0, TAU); g.fill(); g.fillRect(f.x - f.r * 0.35, f.y - 90 * (1 - k * 0.3), f.r * 0.7, 90 * (1 - k * 0.3)); g.fillStyle = '#fff'; g.fillRect(f.x - f.r * 0.12, f.y - 90 * (1 - k * 0.3), f.r * 0.24, 90 * (1 - k * 0.3)); break; }
      case 'aura': g.strokeStyle = f.c; g.lineWidth = 3; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * 3; g.beginPath(); g.moveTo(f.x + Math.cos(a) * 20, f.y + Math.sin(a) * 20); g.lineTo(f.x + Math.cos(a) * (30 + (1 - k) * 30), f.y + Math.sin(a) * (30 + (1 - k) * 30) - 20); g.stroke(); } break;
      case 'warn': g.save(); g.translate(f.x, f.y); g.rotate(f.a); g.strokeStyle = 'rgba(255,60,60,.7)'; g.lineWidth = 3; g.setLineDash([8, 8]); g.beginPath(); g.moveTo(0, 0); g.lineTo(f.len, 0); g.stroke(); g.setLineDash([]); g.restore(); break;
      case 'name': g.textAlign = 'center'; g.font = `800 16px ${HEAD}`; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(f.s, f.x, f.y - (1 - k) * 20); g.fillStyle = f.c; g.fillText(f.s, f.x, f.y - (1 - k) * 20); break;
    }
    g.globalAlpha = 1;
  }
  function objectiveArrow(g, F, W, H, t) {
    const P = F.P, cam = F.cam; let tgt = null;
    const posts = F.outposts.filter(o => o.side === 'e' && !o.hq && !o.gen);
    if (posts.length) tgt = posts.sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0];
    else { const ge = F.gens.filter(x => x.alive && (!x.boss || F.gateOpen)).sort((a, b) => Math.hypot(a.x - P.x, a.y - P.y) - Math.hypot(b.x - P.x, b.y - P.y))[0]; tgt = ge; }
    if (!tgt) return;
    const sx = (tgt.x - cam.x) * cam.z + W / 2, sy = (tgt.y - cam.y) * cam.z + H / 2;
    if (sx > 40 && sx < W - 40 && sy > 120 && sy < H - 40) return;
    const a = Math.atan2(sy - H / 2, sx - W / 2), R = Math.min(W, H) / 2 - 50;
    const x = W / 2 + Math.cos(a) * R, y = H / 2 + Math.sin(a) * R;
    g.save(); g.translate(x, y); g.rotate(a); g.globalAlpha = 0.75 + Math.sin(t * 5) * 0.2;
    g.fillStyle = tgt.def ? '#ff8a5a' : '#ffd25a'; g.beginPath(); g.moveTo(18, 0); g.lineTo(-10, -12); g.lineTo(-4, 0); g.lineTo(-10, 12); g.closePath(); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
    g.restore(); g.globalAlpha = 1;
  }
  /* Bản đồ nhỏ góc màn hình */
  function minimap(g, F, x, y, w) {
    const h = w * F.H / F.W, k = w / F.W;
    g.fillStyle = 'rgba(10,12,14,.7)'; g.fillRect(x, y, w, h); g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.strokeRect(x, y, w, h);
    for (const o of F.obstacles) if (o.type === 'water') { g.fillStyle = '#2a6a9a'; circle(g, x + o.x * k, y + o.y * k, o.r * k); g.fill(); }
    g.fillStyle = 'rgba(229,72,77,.8)'; for (const u of F.enemies) g.fillRect(x + u.x * k - 0.8, y + u.y * k - 0.8, 1.6, 1.6);
    g.fillStyle = 'rgba(90,220,110,.9)'; for (const u of F.allies) g.fillRect(x + u.x * k - 0.8, y + u.y * k - 0.8, 1.6, 1.6);
    for (const o of F.outposts) { g.fillStyle = o.side === 'a' ? '#5ad06a' : o.hq ? '#ff5a3a' : '#e5a03a'; g.fillRect(x + o.x * k - 4, y + o.y * k - 4, 8, 8); g.strokeStyle = '#000'; g.strokeRect(x + o.x * k - 4, y + o.y * k - 4, 8, 8); }
    for (const ge of F.gens) if (ge.alive) star(g, x + ge.x * k, y + ge.y * k, ge.boss ? 7 : 5.5, ge.boss ? '#ff5a3a' : '#ffd25a');
    g.fillStyle = '#fff'; circle(g, x + F.P.x * k, y + F.P.y * k, 3.5); g.fill(); g.strokeStyle = '#2a8a3a'; g.lineWidth = 1.5; g.stroke();
  }

  /* =============================================================
     SÀN ĐẤU (đối kháng)
     ============================================================= */
  /* padR: phần mép phải bị nút cảm ứng che (điện thoại xoay ngang) → camera dồn sang trái */
  function duel(g, D, W, H, t, padR) {
    const th = TQ.THEMES[D.theme], [a, b] = D.f;
    const portraitMode = H > W;
    padR = portraitMode ? 0 : (padR || 0);
    const VW = W - padR;
    const gy = portraitMode ? H * 0.62 : H * 0.8;
    const span = Math.abs(a.x - b.x) + (portraitMode ? 240 : 380);
    const z = clamp(Math.min(VW / span, (gy - 60) / 250), 0.42, 1.6);
    let cx = (a.x + b.x) / 2; const half = VW / 2 / z; cx = clamp(cx, -TQ.Duel.ARENA - 60 + half, TQ.Duel.ARENA + 60 - half);
    if (half > TQ.Duel.ARENA + 60) cx = 0;
    const sh = D.shake > 0 && TQ.S.set.shake ? D.shake * 16 : 0, sx = rand(-sh, sh), sy = rand(-sh, sh);
    // trời
    const sky = g.createLinearGradient(0, 0, 0, gy); sky.addColorStop(0, th.sky[0]); sky.addColorStop(1, th.sky[1]);
    g.fillStyle = sky; g.fillRect(0, 0, W, H);
    // mặt trời / trăng
    g.fillStyle = 'rgba(255,240,200,.55)'; circle(g, W * 0.72 - cx * 0.05, gy * 0.32, Math.min(W, H) * 0.07); g.fill();
    // núi xa (thị sai)
    mountains(g, W, gy, cx * z * 0.15, th.hill, 0.55, 0.42, 3);
    mountains(g, W, gy, cx * z * 0.35, shade(th.hill, -0.25), 0.3, 0.6, 7);
    // cảnh nền riêng của từng địa hình
    stage(g, D.theme, W, gy, cx * z * 0.45, t, z);
    // quân lính đứng xem hai bên
    crowd(g, W, gy, cx * z * 0.6, t, D);
    // mặt đất
    const gr = g.createLinearGradient(0, gy - 10, 0, H); gr.addColorStop(0, th.g3); gr.addColorStop(1, shade(th.g1, -0.4));
    g.fillStyle = gr; g.fillRect(0, gy - 6, W, H - gy + 6);
    g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = 2;
    for (let i = -12; i <= 12; i++) { const x0 = W / 2 + (i * 120 - cx) * z; g.beginPath(); g.moveTo(x0, gy); g.lineTo(W / 2 + (i * 120 - cx) * z * 2.2, H); g.stroke(); }
    g.save(); g.translate(VW / 2 + sx, gy + sy); g.scale(z, z); g.translate(-cx, 0);
    // cọc biên
    for (const s of [-1, 1]) { const x = s * (TQ.Duel.ARENA + 40); g.fillStyle = '#5a3a1a'; g.fillRect(x - 6, -150, 12, 154); g.fillStyle = s < 0 ? '#2f9a4a' : TQ.FACTION[TQ.GENERALS[b.gid] ? TQ.GENERALS[b.gid].fac : 'nguy'].flag; g.beginPath(); g.moveTo(x + 6 * -s, -150); g.lineTo(x + 70 * -s, -136 + Math.sin(t * 3) * 5); g.lineTo(x + 6 * -s, -110); g.fill(); }
    // cảnh báo chiêu
    for (const ob of D.objs) if ((ob.k === 'strike' || ob.k === 'erupt') && ob.delay > 0) {
      const c = TQ.EL[ob.el][0], k = clamp(1 - ob.delay / 0.5, 0, 1);
      g.fillStyle = c; g.globalAlpha = 0.25 + k * 0.4; g.beginPath(); g.ellipse(ob.x, 0, ob.w * (0.5 + k * 0.5), 9, 0, 0, TAU); g.fill(); g.globalAlpha = 1;
      if (ob.k === 'strike') { g.strokeStyle = c; g.globalAlpha = 0.35; g.lineWidth = 2; g.setLineDash([6, 8]); g.beginPath(); g.moveTo(ob.x, 0); g.lineTo(ob.x, -600); g.stroke(); g.setLineDash([]); g.globalAlpha = 1; }
    }
    // bóng
    for (const f of D.f) { const s = clamp(1 - f.y / 400, 0.4, 1); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(f.x, 2, 34 * s, 8 * s, 0, 0, TAU); g.fill(); }
    // đạn/chiêu sau lưng
    for (const ob of D.objs) if (ob.k === 'beam' || ob.k === 'spin') drawObjSide(g, ob, t);
    // võ sĩ: người đang đánh vẽ sau cùng
    const order = (a.state === 'atk' || a.state === 'skill') ? [b, a] : [a, b];
    for (const f of order) { g.save(); g.translate(f.x, -f.y); fighterSide(g, f, t); g.restore(); }
    for (const ob of D.objs) if (ob.k !== 'beam' && ob.k !== 'spin' && !(ob.delay > 0)) drawObjSide(g, ob, t);
    // hiệu ứng
    for (const f of D.fx) drawFxSide(g, f, t);
    g.textAlign = 'center';
    for (const tx of D.texts) { g.globalAlpha = clamp(tx.t * 2, 0, 1); g.font = `900 ${tx.big ? 30 : 20}px ${FONT}`; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(tx.s, tx.x, -tx.y); g.fillStyle = tx.col; g.fillText(tx.s, tx.x, -tx.y); }
    g.globalAlpha = 1;
    // tên chiêu đang ra
    for (const f of D.f) if (f.castT > 0) { g.globalAlpha = clamp(f.castT * 2, 0, 1); g.font = `700 22px ${HEAD}`; g.lineWidth = 5; g.strokeStyle = '#000'; g.strokeText(f.castName, f.x, -f.y - 150); g.fillStyle = TQ.EL[f.el] ? TQ.EL[f.el][1] : '#fff'; g.fillText(f.castName, f.x, -f.y - 150); g.globalAlpha = 1; }
    g.restore();
    ambient(g, (TQ.THEMES[D.theme] || {}).amb === 'night' ? null : (TQ.THEMES[D.theme] || {}).amb, W, H, t, cx * z, 0);
    duelHud(g, D, W, H, t, portraitMode);
    // tuyệt kỹ: cảnh cắt
    if (D.cine) cine(g, D, W, H, t);
    if (D.flashT > 0) { g.fillStyle = `rgba(255,255,255,${D.flashT * 2})`; g.fillRect(0, 0, W, H); }
  }
  function mountains(g, W, gy, off, col, hK, amp, seed) {
    g.fillStyle = col; g.beginPath(); g.moveTo(0, gy);
    for (let x = -40; x <= W + 40; x += 20) { const X = x + off; const h = (Math.sin(X * 0.004 + seed) * 0.5 + Math.sin(X * 0.011 + seed * 2) * 0.3 + 1) * gy * amp * 0.5 + gy * hK * 0.2; g.lineTo(x, gy - h); }
    g.lineTo(W, gy); g.closePath(); g.fill();
  }
  /* Cảnh nền sàn đấu theo địa hình: cổng ải, thành đêm, sông có thuyền, đồi cát, rừng cháy, núi tuyết… */
  function stage(g, th, W, gy, off, t, z) {
    const X = x => mod(x - off, W + 600) - 300;
    switch (th) {
      case 'pass': { // tường ải và lầu cổng
        const wy = gy - 150; g.fillStyle = '#6a5a4a'; g.fillRect(0, wy, W, 150); g.fillStyle = '#5a4a3a'; for (let x = -off % 40 - 40; x < W; x += 40) g.fillRect(x, wy - 14, 24, 14);
        const gx = W / 2 - off * 0.6; g.fillStyle = '#3a2a1a'; g.beginPath(); g.moveTo(gx - 50, gy); g.lineTo(gx - 50, wy + 50); g.quadraticCurveTo(gx, wy + 10, gx + 50, wy + 50); g.lineTo(gx + 50, gy); g.fill();
        g.fillStyle = '#8a2a1a'; g.fillRect(gx - 90, wy - 70, 180, 56); g.fillStyle = '#2a1a10'; g.beginPath(); g.moveTo(gx - 120, wy - 70); g.lineTo(gx, wy - 120); g.lineTo(gx + 120, wy - 70); g.closePath(); g.fill();
        break;
      }
      case 'city': { // tường thành ban đêm, đèn lồng
        const wy = gy - 130; g.fillStyle = '#2a2430'; g.fillRect(0, wy, W, 130); g.fillStyle = '#221c28'; for (let x = -off % 36 - 36; x < W; x += 36) g.fillRect(x, wy - 12, 22, 12);
        for (let i = 0; i < 8; i++) { const x = X(i * 220 + 80), y = wy + 40; g.fillStyle = 'rgba(255,170,60,.25)'; circle(g, x, y, 30 + Math.sin(t * 3 + i) * 3); g.fill(); g.fillStyle = '#e8402a'; g.beginPath(); g.ellipse(x, y, 10, 13, 0, 0, TAU); g.fill(); }
        const px = W * 0.25 - off * 0.3; g.fillStyle = '#1a1420'; g.fillRect(px - 40, wy - 90, 80, 90); g.beginPath(); g.moveTo(px - 70, wy - 90); g.lineTo(px, wy - 130); g.lineTo(px + 70, wy - 90); g.fill(); g.beginPath(); g.moveTo(px - 60, wy - 40); g.lineTo(px, wy - 70); g.lineTo(px + 60, wy - 40); g.fill();
        break;
      }
      case 'river': { // dòng sông và thuyền buồm
        const ry = gy - 60; const gr = g.createLinearGradient(0, ry, 0, gy); gr.addColorStop(0, '#5a8ab0'); gr.addColorStop(1, '#3a6a90'); g.fillStyle = gr; g.fillRect(0, ry, W, 60);
        g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 2; for (let i = 0; i < 12; i++) { const x = X(i * 160 + t * 20); g.beginPath(); g.moveTo(x, ry + 20 + (i % 3) * 12); g.lineTo(x + 40, ry + 20 + (i % 3) * 12); g.stroke(); }
        for (let i = 0; i < 3; i++) { const x = X(i * 520 + t * 12), y = ry + 18; g.fillStyle = '#4a2a14'; g.beginPath(); g.moveTo(x - 50, y); g.lineTo(x + 50, y); g.lineTo(x + 36, y + 14); g.lineTo(x - 36, y + 14); g.fill(); g.fillStyle = '#e8dcc0'; g.beginPath(); g.moveTo(x, y - 70); g.lineTo(x + 34, y - 6); g.lineTo(x, y - 6); g.fill(); g.fillStyle = '#c0392b'; g.fillRect(x - 2, y - 74, 4, 70); }
        break;
      }
      case 'desert': { // cồn cát, cây khô
        g.fillStyle = '#d8b070'; g.beginPath(); g.moveTo(0, gy); for (let x = 0; x <= W; x += 20) g.lineTo(x, gy - 50 - Math.sin((x + off) * 0.006) * 30); g.lineTo(W, gy); g.fill();
        for (let i = 0; i < 4; i++) { const x = X(i * 400 + 100), y = gy - 40; g.strokeStyle = '#5a3a1a'; g.lineWidth = 5; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - 70); g.moveTo(x, y - 40); g.lineTo(x - 24, y - 64); g.moveTo(x, y - 55); g.lineTo(x + 20, y - 80); g.stroke(); }
        break;
      }
      case 'forest': { // thân cây và tàn lửa
        for (let i = 0; i < 10; i++) { const x = X(i * 150 + 30), w = 18 + (i % 3) * 8; g.fillStyle = i % 2 ? '#1a2a14' : '#22341a'; g.fillRect(x, 0, w, gy); g.fillStyle = '#2a4a20'; circle(g, x + w / 2, gy * 0.25 + (i % 4) * 20, 70); g.fill(); }
        const gr = g.createLinearGradient(0, gy - 120, 0, gy); gr.addColorStop(0, 'rgba(255,120,30,0)'); gr.addColorStop(1, 'rgba(255,120,30,.35)'); g.fillStyle = gr; g.fillRect(0, gy - 120, W, 120);
        break;
      }
      case 'mountain': { // đỉnh núi phủ tuyết, mây
        for (let i = 0; i < 4; i++) { const x = X(i * 420 + 60), h = gy * (0.55 + (i % 2) * 0.15); g.fillStyle = '#5a6272'; g.beginPath(); g.moveTo(x - 200, gy); g.lineTo(x, gy - h); g.lineTo(x + 200, gy); g.fill(); g.fillStyle = '#eef2f6'; g.beginPath(); g.moveTo(x - 50, gy - h * 0.76); g.lineTo(x, gy - h); g.lineTo(x + 50, gy - h * 0.76); g.lineTo(x + 15, gy - h * 0.8); g.lineTo(x - 15, gy - h * 0.72); g.fill(); }
        g.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 3; i++) { g.beginPath(); g.ellipse(X(i * 500 + t * 15), gy * 0.45 + i * 30, 160, 26, 0, 0, TAU); g.fill(); }
        break;
      }
      case 'snow': { // rừng thông tuyết
        for (let i = 0; i < 9; i++) { const x = X(i * 170 + 40), h = 120 + (i % 3) * 30; g.fillStyle = '#2a4a3a'; for (let k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x - 50 + k * 10, gy - 30 - k * h * 0.28); g.lineTo(x, gy - 30 - h + k * 10); g.lineTo(x + 50 - k * 10, gy - 30 - k * h * 0.28); g.fill(); } g.fillStyle = '#f4f8fc'; g.beginPath(); g.moveTo(x - 16, gy - 30 - h * 0.85); g.lineTo(x, gy - 30 - h + 10); g.lineTo(x + 16, gy - 30 - h * 0.85); g.fill(); }
        break;
      }
      default: { // bình nguyên: đụn rơm, hàng rào
        for (let i = 0; i < 5; i++) { const x = X(i * 330 + 120), y = gy - 26; g.fillStyle = '#d8b050'; g.beginPath(); g.moveTo(x - 34, y + 20); g.quadraticCurveTo(x, y - 50, x + 34, y + 20); g.fill(); g.strokeStyle = '#a07a30'; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 20, y); g.lineTo(x + 20, y); g.stroke(); }
        g.strokeStyle = '#6a4a2a'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, gy - 22); g.lineTo(W, gy - 22); g.stroke();
      }
    }
  }
  function crowd(g, W, gy, off, t, D) {
    const ef = TQ.GENERALS[D.f[1].gid] ? TQ.FACTION[TQ.GENERALS[D.f[1].gid].fac] : TQ.FACTION.nguy;
    for (let i = -30; i < 30; i++) {
      const x = W / 2 + i * 34 - off; if (x < -20 || x > W + 20) continue;
      const c = i < 0 ? TQ.FACTION.thuc : ef, h = gy - 18 - (i % 3) * 5;
      if (Math.abs(i) < 6) continue;
      g.fillStyle = shade(c.body, -0.35); circle(g, x, h, 12); g.fill();
      g.strokeStyle = '#3a2a1a'; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 8, h + 6); g.lineTo(x + 8, h - 40 - Math.sin(t * 2 + i) * 3); g.stroke();
      if (i % 4 === 0) { g.fillStyle = c.flag; g.fillRect(x + 8, h - 40, 16, 11); }
    }
  }
  function drawObjSide(g, ob, t) {
    const c = TQ.EL[ob.el] || TQ.EL.light;
    switch (ob.k) {
      case 'wave': { const d = Math.sign(ob.vx); g.save(); g.translate(ob.x, -ob.y); g.scale(d, 1); g.globalAlpha = 0.9; g.strokeStyle = c[0]; g.lineWidth = ob.size * 0.3; g.beginPath(); g.arc(-ob.size * 0.5, 0, ob.size * 0.7, -1.0, 1.0); g.stroke(); g.strokeStyle = c[1]; g.lineWidth = 4; g.stroke(); g.restore(); g.globalAlpha = 1; break; }
      case 'blade': { const a = Math.atan2(-ob.vy, ob.vx); g.save(); g.translate(ob.x, -ob.y); g.rotate(a); g.shadowColor = c[0]; g.shadowBlur = 10; g.fillStyle = c[0]; g.beginPath(); g.moveTo(20, 0); g.lineTo(-12, -6); g.lineTo(-6, 0); g.lineTo(-12, 6); g.fill(); g.fillStyle = c[1]; g.fillRect(-4, -1.5, 18, 3); g.restore(); break; }
      case 'qwave': g.fillStyle = c[0]; g.globalAlpha = 0.85; for (let i = 0; i < 4; i++) { const x = ob.x - Math.sign(ob.vx) * i * 16; g.beginPath(); g.moveTo(x - 12, 0); g.lineTo(x, -30 + i * 6 - Math.random() * 8); g.lineTo(x + 12, 0); g.fill(); } g.globalAlpha = 1; break;
      case 'tornado': for (let i = 0; i < 7; i++) { g.strokeStyle = c[i % 2]; g.globalAlpha = 0.65; g.lineWidth = 5; g.beginPath(); g.ellipse(ob.x + Math.sin(t * 8 + i) * 6, -i * 20 - 10, 14 + i * 7, 6 + i, 0, t * 12 + i, t * 12 + i + 4.5); g.stroke(); } g.globalAlpha = 1; break;
      case 'beam': { const k = ob.t / ob.T, x0 = ob.x, len = ob.len * ob.dir; g.globalAlpha = 0.4 + k * 0.4; const gr = g.createLinearGradient(0, -ob.y - ob.w / 2, 0, -ob.y + ob.w / 2); gr.addColorStop(0, c[0] + '00'); gr.addColorStop(0.5, c[0]); gr.addColorStop(1, c[0] + '00'); g.fillStyle = gr; g.fillRect(Math.min(x0, x0 + len), -ob.y - ob.w / 2, Math.abs(len), ob.w); g.globalAlpha = 0.95; g.fillStyle = c[1]; g.fillRect(Math.min(x0, x0 + len), -ob.y - ob.w / 8, Math.abs(len), ob.w / 4); g.globalAlpha = 1; break; }
      case 'spin': { const f = ob.own; g.globalAlpha = 0.5; g.strokeStyle = c[0]; g.lineWidth = 10; g.beginPath(); g.ellipse(f.x, -55 - f.y, ob.r + 10, 34, 0, t * 20, t * 20 + 4); g.stroke(); g.strokeStyle = c[1]; g.lineWidth = 3; g.stroke(); g.globalAlpha = 1; break; }
    }
  }
  function drawFxSide(g, f, t) {
    const k = f.t / f.T;
    g.globalAlpha = clamp(k * 1.6, 0, 1);
    switch (f.k) {
      case 'p': g.fillStyle = f.c; g.fillRect(f.x - f.r / 2, -f.y - f.r / 2, f.r, f.r); break;
      case 'flash': { const gr = g.createRadialGradient(f.x, -f.y, 1, f.x, -f.y, f.r); gr.addColorStop(0, '#fff'); gr.addColorStop(0.4, f.c); gr.addColorStop(1, f.c + '00'); g.fillStyle = gr; circle(g, f.x, -f.y, f.r); g.fill(); break; }
      case 'shield': g.strokeStyle = f.c; g.lineWidth = 4; g.beginPath(); g.arc(f.x, -f.y, 30, -1.2, 1.2); g.stroke(); break;
      case 'trail': { const gr = g.createLinearGradient(f.x, 0, f.x + f.dir * f.len, 0); gr.addColorStop(0, f.c + '00'); gr.addColorStop(1, f.c); g.fillStyle = gr; g.fillRect(Math.min(f.x, f.x + f.dir * f.len), -f.y - 30, f.len, 60); break; }
      case 'qring': g.strokeStyle = f.c; g.lineWidth = 8 * k; g.beginPath(); g.ellipse(f.x, -f.y, f.r * (1.2 - k), f.r * (1.2 - k) * 0.35, 0, 0, TAU); g.stroke(); break;
      case 'boltS': { g.strokeStyle = f.c; g.lineWidth = 6; g.beginPath(); let y = -700, x = f.x; g.moveTo(x, y); while (y < 0) { y += 50; x = f.x + (y < 0 ? rand(-20, 20) : 0); g.lineTo(x, Math.min(0, y)); } g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.globalAlpha *= 0.5; g.fillStyle = f.c; g.beginPath(); g.ellipse(f.x, 0, 60, 16, 0, 0, TAU); g.fill(); break; }
      case 'meteorS': { const y = -(1 - k) * 0 - k * 400; const gr = g.createRadialGradient(f.x, Math.min(0, -k * 300), 2, f.x, Math.min(0, -k * 300), 40); gr.addColorStop(0, '#fff8d0'); gr.addColorStop(0.5, f.c); gr.addColorStop(1, f.c + '00'); g.fillStyle = gr; circle(g, f.x, Math.min(0, -k * 300) - 10, 46); g.fill(); g.fillStyle = f.c; g.globalAlpha *= 0.5; g.beginPath(); g.ellipse(f.x, 0, 56, 14, 0, 0, TAU); g.fill(); void y; break; }
      case 'pillarfx': { const h = 220 * Math.sin((1 - k) * Math.PI * 0.5 + 0.3), w = f.w || 40; const gr = g.createLinearGradient(f.x - w, 0, f.x + w, 0); gr.addColorStop(0, f.c + '00'); gr.addColorStop(0.5, f.c); gr.addColorStop(1, f.c + '00'); g.fillStyle = gr; g.fillRect(f.x - w, -h, w * 2, h); g.fillStyle = '#fff'; g.globalAlpha *= 0.8; g.fillRect(f.x - w * 0.15, -h, w * 0.3, h); break; }
      case 'aura': g.strokeStyle = f.c; g.lineWidth = 3; for (let i = 0; i < 8; i++) { const x = f.x + Math.cos(i * 0.8) * 34, y0 = -f.y - 10 - (1 - k) * 120 - i * 6; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 - 24); g.stroke(); } break;
      case 'arc': g.strokeStyle = f.c; g.lineWidth = 12 * k; g.beginPath(); g.ellipse(f.x, -f.y, f.r, 40, 0, f.a0, f.a0 + 3); g.stroke(); break;
      case 'dust': g.fillStyle = 'rgba(220,200,160,.7)'; for (let i = -3; i <= 3; i++) { circle(g, f.x + i * 14 * (1.4 - k), -6 - (1 - k) * 10, 9 * k); g.fill(); } break;
      case 'bigslash': g.strokeStyle = f.c; g.lineWidth = 30 * k; g.beginPath(); g.moveTo(f.x - 220, -f.y - 160); g.lineTo(f.x + 220, -f.y + 60); g.stroke(); g.strokeStyle = '#fff'; g.lineWidth = 8 * k; g.stroke(); break;
    }
    g.globalAlpha = 1;
  }
  function bar(g, x, y, w, h, k, col, back, rtl) {
    g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - 2, y - 2, w + 4, h + 4);
    g.fillStyle = back || '#3a1a1a'; g.fillRect(x, y, w, h);
    g.fillStyle = col; const ww = w * clamp(k, 0, 1); g.fillRect(rtl ? x + w - ww : x, y, ww, h);
    g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(rtl ? x + w - ww : x, y, ww, h * 0.35);
  }
  function duelHud(g, D, W, H, t, pm) {
    const [a, b] = D.f, top = 10 + (pm ? 56 : 8), pad = 12, mid = 64;
    const bw = (W - pad * 2 - mid) / 2, bh = pm ? 16 : 20;
    for (const f of D.f) {
      const left = f.side === 0, x = left ? pad : W - pad - bw;
      f.hpShow = f.hpShow === undefined ? f.hp : f.hpShow + (f.hp - f.hpShow) * 0.06;
      g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(x - 2, top - 2, bw + 4, bh + 4);
      g.fillStyle = '#ffeb8a'; const ks = f.hpShow / f.maxHp, ww = bw * clamp(ks, 0, 1); g.fillRect(left ? x + bw - ww : x, top, ww, bh);
      bar(g, x, top, bw, bh, f.hp / f.maxHp, f.hp / f.maxHp < 0.25 ? '#ff4a3a' : '#e8c030', 'rgba(0,0,0,0)', left);
      g.font = `700 ${pm ? 13 : 16}px ${HEAD}`; g.textAlign = left ? 'left' : 'right'; g.lineWidth = 3; g.strokeStyle = '#000';
      const nm = f.name.toUpperCase(); g.strokeText(nm, left ? x : x + bw, top + bh + 18); g.fillStyle = '#fff'; g.fillText(nm, left ? x : x + bw, top + bh + 18);
      // thắng hiệp
      for (let i = 0; i < TQ.CB.DUEL_ROUNDS_TO_WIN; i++) { const px = left ? x + bw - 10 - i * 18 : x + 10 + i * 18; g.fillStyle = i < f.wins ? '#ffd25a' : 'rgba(0,0,0,.5)'; circle(g, px, top + bh + 13, 6); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.5; g.stroke(); }
      // nộ
      const rw = bw * 0.6, rx = left ? x : x + bw - rw, ry = top + bh + 28;
      bar(g, rx, ry, rw, 8, f.rage / 100, f.rage >= 100 ? `hsl(${(t * 300) % 360},90%,60%)` : '#ff8a2a', '#2a1a0a', !left);
      if (f.rage >= 100) { g.font = `800 11px ${FONT}`; g.fillStyle = '#ffd25a'; g.textAlign = left ? 'left' : 'right'; g.fillText('TUYỆT KỸ SẴN SÀNG', left ? rx : rx + rw, ry + 22); }
      // combo
      if (f.comboShow > 0 && f.combo >= 2) { g.font = `900 ${pm ? 26 : 34}px ${HEAD}`; g.textAlign = left ? 'left' : 'right'; g.lineWidth = 5; g.strokeStyle = '#000'; const s = f.combo + ' ĐÒN!'; const cx = left ? pad + 6 : W - pad - 6, cy = H * (pm ? 0.3 : 0.36); g.globalAlpha = clamp(f.comboShow * 2, 0, 1); g.strokeText(s, cx, cy); g.fillStyle = '#ffd25a'; g.fillText(s, cx, cy); g.globalAlpha = 1; }
    }
    // đồng hồ
    g.textAlign = 'center'; g.font = `700 ${pm ? 24 : 30}px ${HEAD}`; g.lineWidth = 4; g.strokeStyle = '#000';
    const tm = Math.ceil(D.timer), ty = Math.max(top + bh + 4, 80); g.strokeText(tm, W / 2, ty); g.fillStyle = tm <= 10 ? '#ff6a5a' : '#fff'; g.fillText(tm, W / 2, ty);
    // biểu ngữ
    if (D.banner) {
      const bn = D.banner, k = bn.t / bn.T, sc = bn.big ? 1 + Math.max(0, (k - 0.85) * 3) : 1;
      g.save(); g.translate(W / 2, H * 0.4); g.scale(sc, sc);
      g.globalAlpha = clamp(bn.t * 3, 0, 1);
      g.font = `700 ${bn.big ? Math.min(W / 6, 92) : Math.min(W / 9, 60)}px ${HEAD}`; g.lineWidth = 8; g.strokeStyle = '#2a0a00';
      g.strokeText(bn.s, 0, 0); const gr = g.createLinearGradient(0, -60, 0, 10); gr.addColorStop(0, '#fff3b0'); gr.addColorStop(1, '#ff8a2a'); g.fillStyle = gr; g.fillText(bn.s, 0, 0);
      if (bn.sub) { g.font = `700 ${Math.min(W / 22, 24)}px ${FONT}`; g.lineWidth = 5; g.strokeStyle = '#000'; g.strokeText(bn.sub, 0, 42); g.fillStyle = '#fff'; g.fillText(bn.sub, 0, 42); }
      g.restore(); g.globalAlpha = 1;
    }
    if (D.phase === 'finish') { const k = D.phT / TQ.CB.DUEL_FINISH_TIME; bar(g, W / 2 - 120, H * 0.48, 240, 8, k, '#ff4a3a', '#2a0a0a'); }
  }
  function cine(g, D, W, H, t) {
    const c = D.cine, k = 1 - c.t / c.T, el = TQ.EL[c.el] || TQ.EL.light, f = c.f;
    g.fillStyle = 'rgba(0,0,0,.55)'; g.fillRect(0, 0, W, H);
    // tia sáng toả
    g.save(); g.translate(W / 2, H / 2); g.rotate(t * 0.6);
    for (let i = 0; i < 16; i++) { g.rotate(TAU / 16); g.fillStyle = i % 2 ? el[0] + '55' : el[1] + '22'; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.max(W, H), -40); g.lineTo(Math.max(W, H), 40); g.fill(); }
    g.restore();
    // chân dung lớn trượt vào
    const s = Math.min(W, H) / 200, px = (f.side === 0 ? W * 0.3 : W * 0.7) + (f.side === 0 ? -1 : 1) * (1 - Math.min(1, k * 3)) * W * 0.5;
    portrait(g, f.look, px, H * 0.72, s, t, f.side === 0 ? 1 : -1);
    // dải chữ
    const bh = Math.min(110, H * 0.16); g.fillStyle = '#000'; g.fillRect(0, 0, W, bh * 0.6); g.fillRect(0, H - bh * 0.6, W, bh * 0.6);
    g.textAlign = 'center'; g.font = `700 ${Math.min(W / 12, 64)}px ${HEAD}`; g.lineWidth = 8; g.strokeStyle = '#000';
    g.globalAlpha = Math.min(1, k * 4); g.strokeText(c.name, W / 2, H * 0.3); g.fillStyle = el[1]; g.fillText(c.name, W / 2, H * 0.3);
    g.font = `700 ${Math.min(W / 30, 22)}px ${FONT}`; g.lineWidth = 4; g.strokeText(f.side === 0 ? 'TUYỆT KỸ' : 'TUYỆT KỸ CỦA ĐỊCH', W / 2, H * 0.3 - Math.min(W / 12, 64)); g.fillStyle = '#fff'; g.fillText(f.side === 0 ? 'TUYỆT KỸ' : 'TUYỆT KỸ CỦA ĐỊCH', W / 2, H * 0.3 - Math.min(W / 12, 64));
    g.globalAlpha = 1;
  }
  /* Cảnh cắt tuyệt kỹ ở chiến trường */
  function fieldCine(g, F, W, H, t) {
    const c = F.cine; if (!c) return;
    const k = 1 - c.t / c.T, el = TQ.EL[c.el];
    const a = Math.min(1, k * 4) * Math.min(1, c.t * 3);
    g.globalAlpha = a * 0.5; g.fillStyle = '#000'; g.fillRect(0, 0, W, H * 0.12); g.fillRect(0, H * 0.88, W, H * 0.12);
    g.globalAlpha = a; g.textAlign = 'center'; g.font = `700 ${Math.min(W / 12, 56)}px ${HEAD}`; g.lineWidth = 7; g.strokeStyle = '#000';
    g.strokeText(c.name, W / 2, H * 0.34); g.fillStyle = el[1]; g.fillText(c.name, W / 2, H * 0.34);
    g.font = `800 ${Math.min(W / 26, 20)}px ${FONT}`; g.lineWidth = 4; g.strokeText('VÔ SONG', W / 2, H * 0.34 - Math.min(W / 12, 56)); g.fillStyle = el[0]; g.fillText('VÔ SONG', W / 2, H * 0.34 - Math.min(W / 12, 56));
    g.globalAlpha = 1;
  }

  return { field, duel, minimap, portrait, fighterSide, unitTop, fieldCine, star, shade };
})();
