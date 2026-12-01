/* =====================================================================
 * BINH PHÁP TAM QUỐC — render.js
 * Vẽ bằng Canvas 2D: địa hình, quân lính (vẽ tay bằng hình khối),
 * vùng di chuyển / tấn công, hiệu ứng (số sát thương, lửa, sét, tên bay).
 * ===================================================================== */
var BP = (globalThis.BP = globalThis.BP || {});

(function () {
  const Rd = (BP.Render = {});
  const E = BP.Engine;
  let cv, ctx, dpr = 1;
  let terrCv = null; // ảnh nền địa hình đã vẽ sẵn
  let terrKey = '';
  Rd.T = 40; // cỡ ô (px CSS)
  Rd.ox = 0;
  Rd.oy = 0;
  Rd.fx = []; // hiệu ứng đang chạy
  Rd.hl = null; // ô tô sáng: {move:Set, atk:Set, area:[], path:[], danger:Set, cursor:[x,y], sel:uid}

  /* ---------------- khởi tạo & kích thước ---------------- */
  Rd.init = function (canvas) {
    cv = canvas;
    ctx = cv.getContext('2d');
  };
  Rd.resize = function (s) {
    if (!cv || !s) return;
    const box = cv.parentElement.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    cv.width = Math.max(1, Math.round(box.width * dpr));
    cv.height = Math.max(1, Math.round(box.height * dpr));
    cv.style.width = box.width + 'px';
    cv.style.height = box.height + 'px';
    const T = Math.floor(Math.min(box.width / s.W, box.height / s.H));
    Rd.T = Math.max(14, T);
    Rd.ox = Math.floor((box.width - Rd.T * s.W) / 2);
    Rd.oy = Math.floor((box.height - Rd.T * s.H) / 2);
    terrKey = '';
  };
  // đổi toạ độ màn hình → ô
  Rd.pick = function (clientX, clientY) {
    const r = cv.getBoundingClientRect();
    const x = Math.floor((clientX - r.left - Rd.ox) / Rd.T);
    const y = Math.floor((clientY - r.top - Rd.oy) / Rd.T);
    return [x, y];
  };

  /* ---------------- tiện ích ---------------- */
  function hash(x, y, k) {
    let h = (x * 374761393 + y * 668265263 + (k || 0) * 2147483647) | 0;
    h = (h ^ (h >>> 13)) * 1274126177;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  }
  function shade(hex, f) {
    const n = parseInt(hex.slice(1), 16);
    let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
    if (f < 0) { r *= 1 + f; g *= 1 + f; b *= 1 + f; }
    else { r += (255 - r) * f; g += (255 - g) * f; b += (255 - b) * f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  function circle(c, x, y, r, fill) { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fillStyle = fill; c.fill(); }
  function tri(c, x1, y1, x2, y2, x3, y3, fill) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.lineTo(x3, y3); c.closePath(); c.fillStyle = fill; c.fill(); }

  /* ---------------- 1. ĐỊA HÌNH (vẽ sẵn 1 lần) ---------------- */
  function drawTile(c, s, x, y, T) {
    const ch = s.tiles[y][x];
    const px = x * T, py = y * T;
    const r = (k) => hash(x, y, k);
    const grass = () => {
      c.fillStyle = '#86b25b';
      c.fillRect(px, py, T, T);
      c.strokeStyle = 'rgba(60,100,30,0.45)';
      c.lineWidth = Math.max(1, T * 0.03);
      for (let i = 0; i < 3; i++) {
        const gx = px + r(i) * T * 0.8 + T * 0.1, gy = py + r(i + 5) * T * 0.8 + T * 0.15;
        c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx - T * 0.04, gy - T * 0.08); c.moveTo(gx, gy); c.lineTo(gx + T * 0.04, gy - T * 0.08); c.stroke();
      }
    };
    const water = () => {
      c.fillStyle = '#3d7fb8';
      c.fillRect(px, py, T, T);
      c.strokeStyle = 'rgba(200,230,255,0.45)';
      c.lineWidth = Math.max(1, T * 0.04);
      for (let i = 0; i < 2; i++) {
        const wx = px + T * (0.15 + r(i) * 0.4), wy = py + T * (0.3 + i * 0.4);
        c.beginPath(); c.arc(wx, wy, T * 0.12, Math.PI * 1.1, Math.PI * 1.9); c.arc(wx + T * 0.24, wy, T * 0.12, Math.PI * 1.1, Math.PI * 1.9); c.stroke();
      }
    };
    const pass = (xx, yy) => E.inside(s, xx, yy) && BP.TERRAIN[s.tiles[yy][xx]].cost < 99;
    switch (ch) {
      case '.': grass(); break;
      case '_': {
        // đường đất: tô cả ô, viền cỏ ở cạnh không nối với đường
        c.fillStyle = '#c9ae7c';
        c.fillRect(px, py, T, T);
        const road = (xx, yy) => !E.inside(s, xx, yy) || '_=+'.includes(s.tiles[yy][xx]) || !BP.TERRAIN[s.tiles[yy][xx]] || s.tiles[yy][xx] === '@';
        const e = T * 0.16;
        c.fillStyle = '#86b25b';
        if (!road(x - 1, y)) c.fillRect(px, py, e, T);
        if (!road(x + 1, y)) c.fillRect(px + T - e, py, e, T);
        if (!road(x, y - 1)) c.fillRect(px, py, T, e);
        if (!road(x, y + 1)) c.fillRect(px, py + T - e, T, e);
        c.fillStyle = 'rgba(120,90,50,0.25)';
        for (let i = 0; i < 4; i++) c.fillRect(px + T * 0.2 + r(i) * T * 0.55, py + T * 0.2 + r(i + 3) * T * 0.55, T * 0.05, T * 0.05);
        break;
      }
      case '*': {
        c.fillStyle = '#6e9a49'; c.fillRect(px, py, T, T);
        const trees = [[0.3, 0.42], [0.7, 0.38], [0.5, 0.78]];
        for (const [tx, ty] of trees) {
          const cx = px + T * (tx + (r(tx * 9) - 0.5) * 0.12), cy = py + T * ty;
          c.fillStyle = '#5a3a1e'; c.fillRect(cx - T * 0.03, cy, T * 0.06, T * 0.16);
          tri(c, cx, cy - T * 0.28, cx - T * 0.17, cy + T * 0.05, cx + T * 0.17, cy + T * 0.05, '#2f6b2f');
          tri(c, cx, cy - T * 0.36, cx - T * 0.12, cy - T * 0.1, cx + T * 0.12, cy - T * 0.1, '#3f8a3a');
        }
        break;
      }
      case '^': {
        grass();
        c.fillStyle = '#9b9a55';
        c.beginPath(); c.ellipse(px + T / 2, py + T * 0.78, T * 0.48, T * 0.42, 0, Math.PI, 0); c.fill();
        c.fillStyle = '#b7b46a';
        c.beginPath(); c.ellipse(px + T * 0.42, py + T * 0.7, T * 0.26, T * 0.22, 0, Math.PI, 0); c.fill();
        break;
      }
      case '#': {
        c.fillStyle = '#8a8574'; c.fillRect(px, py, T, T);
        tri(c, px + T * 0.05, py + T, px + T * 0.45, py + T * 0.12, px + T * 0.85, py + T, '#6f6a5c');
        tri(c, px + T * 0.4, py + T, px + T * 0.72, py + T * 0.3, px + T * 1.0, py + T, '#7c7768');
        tri(c, px + T * 0.45, py + T * 0.12, px + T * 0.36, py + T * 0.3, px + T * 0.54, py + T * 0.3, '#eeeeee');
        break;
      }
      case '~': water(); break;
      case '=': {
        water();
        const vert = pass(x, y - 1) || pass(x, y + 1);
        c.fillStyle = '#a77446';
        if (vert) c.fillRect(px + T * 0.15, py, T * 0.7, T); else c.fillRect(px, py + T * 0.15, T, T * 0.7);
        c.strokeStyle = '#6b4526'; c.lineWidth = Math.max(1, T * 0.03);
        for (let i = 1; i < 5; i++) {
          c.beginPath();
          if (vert) { c.moveTo(px + T * 0.15, py + (T * i) / 5); c.lineTo(px + T * 0.85, py + (T * i) / 5); }
          else { c.moveTo(px + (T * i) / 5, py + T * 0.15); c.lineTo(px + (T * i) / 5, py + T * 0.85); }
          c.stroke();
        }
        break;
      }
      case '@': {
        c.fillStyle = '#bfae90'; c.fillRect(px, py, T, T);
        c.strokeStyle = 'rgba(90,70,50,0.35)'; c.lineWidth = Math.max(1, T * 0.025);
        for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(px, py + (T * i) / 3); c.lineTo(px + T, py + (T * i) / 3); c.stroke(); }
        for (let i = 0; i < 3; i++) { const o = i % 2 ? T / 4 : 0; c.beginPath(); c.moveTo(px + o + T / 2, py + (T * i) / 3); c.lineTo(px + o + T / 2, py + (T * (i + 1)) / 3); c.stroke(); }
        break;
      }
      case '|': case '+': {
        c.fillStyle = '#6e6658'; c.fillRect(px, py, T, T);
        c.fillStyle = '#857c6b';
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) c.fillRect(px + j * T / 2 + (i % 2 ? T / 4 : 0) - T / 4 + 1, py + (i * T) / 4 + 1, T / 2 - 2, T / 4 - 2);
        c.fillStyle = '#5a5347';
        for (let i = 0; i < 3; i++) c.fillRect(px + T * (0.05 + i * 0.35), py, T * 0.2, T * 0.12);
        if (ch === '+') {
          c.fillStyle = '#7a4a22'; c.fillRect(px + T * 0.2, py + T * 0.25, T * 0.6, T * 0.75);
          c.strokeStyle = '#3a220e'; c.lineWidth = Math.max(1, T * 0.03); c.strokeRect(px + T * 0.2, py + T * 0.25, T * 0.6, T * 0.75);
          c.beginPath(); c.moveTo(px + T / 2, py + T * 0.25); c.lineTo(px + T / 2, py + T); c.stroke();
        }
        break;
      }
      case '&': {
        grass();
        const hx = px + T * 0.22, hy = py + T * 0.42;
        c.fillStyle = '#ead9b2'; c.fillRect(hx, hy, T * 0.56, T * 0.38);
        tri(c, hx - T * 0.08, hy, hx + T * 0.28, hy - T * 0.26, hx + T * 0.64, hy, '#b04a2a');
        c.fillStyle = '#6b4526'; c.fillRect(hx + T * 0.22, hy + T * 0.16, T * 0.12, T * 0.22);
        break;
      }
      case 'o': {
        water();
        c.fillStyle = '#9a6a3a'; c.fillRect(px, py, T, T);
        c.strokeStyle = 'rgba(60,35,15,0.5)'; c.lineWidth = Math.max(1, T * 0.025);
        for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(px, py + (T * i) / 4); c.lineTo(px + T, py + (T * i) / 4); c.stroke(); }
        c.fillStyle = '#5a3a1a';
        const ship = (xx, yy) => E.inside(s, xx, yy) && s.tiles[yy][xx] === 'o';
        const e = Math.max(2, T * 0.08);
        if (!ship(x - 1, y)) c.fillRect(px, py, e, T);
        if (!ship(x + 1, y)) c.fillRect(px + T - e, py, e, T);
        if (!ship(x, y - 1)) c.fillRect(px, py, T, e);
        if (!ship(x, y + 1)) c.fillRect(px, py + T - e, T, e);
        break;
      }
      default: grass();
    }
  }
  function buildTerrain(s) {
    const T = Rd.T;
    const k = s.bid + ':' + T + ':' + dpr;
    if (k === terrKey && terrCv) return;
    terrKey = k;
    terrCv = document.createElement('canvas');
    terrCv.width = Math.ceil(s.W * T * dpr);
    terrCv.height = Math.ceil(s.H * T * dpr);
    const c = terrCv.getContext('2d');
    c.scale(dpr, dpr);
    for (let y = 0; y < s.H; y++) for (let x = 0; x < s.W; x++) drawTile(c, s, x, y, T);
    // lưới mờ
    c.strokeStyle = 'rgba(0,0,0,0.10)';
    c.lineWidth = 1;
    for (let x = 0; x <= s.W; x++) { c.beginPath(); c.moveTo(x * T + 0.5, 0); c.lineTo(x * T + 0.5, s.H * T); c.stroke(); }
    for (let y = 0; y <= s.H; y++) { c.beginPath(); c.moveTo(0, y * T + 0.5); c.lineTo(s.W * T, y * T + 0.5); c.stroke(); }
  }

  /* ---------------- 2. NHÂN VẬT ---------------- */
  // Vẽ 1 quân tại (px,py) cỡ ô T. Dùng chung cho bản đồ và ảnh chân dung.
  Rd.drawUnit = function (c, u, px, py, T, time, opt) {
    opt = opt || {};
    const look = u.look || {};
    const fac = BP.FACTIONS[u.side === 'me' ? 'me' : u.fac] || BP.FACTIONS.me;
    const team = u.side === 'me' ? look.cape || fac.color : fac.color;
    const dark = u.side === 'me' ? shade(team, -0.45) : fac.dark;
    const cls = u.cls;
    const cx = px + T / 2;
    const foot = py + T * 0.9;
    const bob = opt.still ? 0 : Math.sin(time * 3 + u.uid) * T * 0.015;
    const face = u.side === 'me' ? 1 : -1; // hướng mặt
    c.save();
    if (opt.alpha != null) c.globalAlpha = opt.alpha;
    // bóng + hào quang chủ tướng
    if (u.boss) {
      c.strokeStyle = 'rgba(255,60,40,' + (0.5 + Math.sin(time * 4) * 0.3) + ')';
      c.lineWidth = Math.max(1.5, T * 0.05);
      c.beginPath(); c.ellipse(cx, foot - T * 0.02, T * 0.4, T * 0.13, 0, 0, Math.PI * 2); c.stroke();
    }
    c.fillStyle = 'rgba(0,0,0,0.25)';
    c.beginPath(); c.ellipse(cx, foot, T * 0.32, T * 0.09, 0, 0, Math.PI * 2); c.fill();

    if (cls === 'xe') { drawCatapult(c, cx, foot, T, team, dark, face); c.restore(); return; }
    if (cls === 'dan') { drawCart(c, cx, foot, T); c.restore(); return; }

    c.translate(cx, foot + bob);
    c.scale(face, 1);
    const S = T; // đơn vị
    let riderY = 0;
    const mounted = BP.CLASSES[cls].ky;
    if (mounted) {
      // ngựa
      const hc = look.horse || (u.gid === 'trieuvan' || u.gid === 'masieu' ? '#e8e4dc' : u.name === 'Lã Bố' ? '#a8281e' : '#7a5230');
      c.strokeStyle = shade(hc.startsWith('#') ? hc : '#7a5230', -0.4); c.lineWidth = Math.max(1, S * 0.05);
      for (const lx of [-0.22, -0.12, 0.12, 0.22]) { c.beginPath(); c.moveTo(S * lx, -S * 0.2); c.lineTo(S * lx, -S * 0.02); c.stroke(); }
      c.fillStyle = hc;
      c.beginPath(); c.ellipse(0, -S * 0.27, S * 0.3, S * 0.12, 0, 0, Math.PI * 2); c.fill();
      c.beginPath(); c.moveTo(S * 0.22, -S * 0.32); c.lineTo(S * 0.38, -S * 0.5); c.lineTo(S * 0.44, -S * 0.44); c.lineTo(S * 0.3, -S * 0.24); c.fill();
      c.fillStyle = shade(hc.startsWith('#') ? hc : '#7a5230', -0.5);
      c.fillRect(S * 0.28, -S * 0.52, S * 0.05, S * 0.12); // bờm
      c.fillRect(-S * 0.33, -S * 0.32, S * 0.06, S * 0.16); // đuôi
      riderY = -S * 0.22;
    }
    c.translate(0, riderY);
    const bodyH = mounted ? S * 0.28 : S * 0.34;
    // chân
    if (!mounted) {
      c.fillStyle = '#2a2218';
      c.fillRect(-S * 0.11, -S * 0.14, S * 0.08, S * 0.14);
      c.fillRect(S * 0.03, -S * 0.14, S * 0.08, S * 0.14);
    }
    // áo choàng sau lưng (tướng)
    if (u.gid || u.named || u.boss) {
      c.fillStyle = dark;
      c.beginPath(); c.moveTo(-S * 0.16, -S * 0.12 - bodyH); c.lineTo(-S * 0.24, -S * 0.1); c.lineTo(S * 0.04, -S * 0.12); c.closePath(); c.fill();
    }
    // thân
    const robe = cls === 'muu';
    c.fillStyle = team;
    c.beginPath();
    c.moveTo(-S * 0.15, -S * 0.12 - bodyH);
    c.lineTo(S * 0.15, -S * 0.12 - bodyH);
    c.lineTo(S * (robe ? 0.2 : 0.17), robe ? 0 : -S * 0.1);
    c.lineTo(-S * (robe ? 0.2 : 0.17), robe ? 0 : -S * 0.1);
    c.closePath(); c.fill();
    c.fillStyle = dark; // thắt lưng
    c.fillRect(-S * 0.16, -S * 0.2, S * 0.32, S * 0.04);
    if (!robe) { c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(-S * 0.12, -S * 0.1 - bodyH, S * 0.24, S * 0.06); }
    const headY = -S * 0.12 - bodyH - S * 0.11;
    // vũ khí (vẽ trước tay phải)
    drawWeapon(c, BP.CLASSES[cls].wpn, S, headY, u);
    // đầu
    circle(c, 0, headY, S * 0.11, look.skin || '#efc8a0');
    // mắt
    c.fillStyle = '#1a1208';
    c.fillRect(S * 0.03, headY - S * 0.02, S * 0.025, S * 0.03);
    if (look.eyepatch) { c.fillRect(S * 0.01, headY - S * 0.04, S * 0.07, S * 0.05); }
    // râu
    if (look.beard && look.beardLen) {
      c.fillStyle = look.beard;
      const L = look.beardLen;
      c.beginPath(); c.moveTo(-S * 0.04, headY + S * 0.05); c.lineTo(S * 0.1, headY + S * 0.04);
      c.lineTo(S * 0.05, headY + S * (0.08 + L * 0.06)); c.closePath(); c.fill();
    }
    // mũ
    const hc = look.helm || (u.side === 'me' ? '#d9b44a' : dark);
    if (look.hat || cls === 'muu') {
      c.fillStyle = look.helm || '#3a3a4a';
      c.fillRect(-S * 0.1, headY - S * 0.2, S * 0.2, S * 0.12);
      c.fillRect(-S * 0.13, headY - S * 0.1, S * 0.26, S * 0.03);
    } else if (look.hair) {
      c.fillStyle = '#1a1210';
      c.beginPath(); c.arc(0, headY - S * 0.02, S * 0.12, Math.PI, 0); c.fill();
      c.fillRect(-S * 0.13, headY - S * 0.02, S * 0.06, S * 0.16);
      c.fillStyle = '#d04070'; circle(c, S * 0.04, headY - S * 0.12, S * 0.03, '#d04070');
    } else {
      c.fillStyle = hc;
      c.beginPath(); c.arc(0, headY - S * 0.02, S * 0.125, Math.PI, 0); c.fill();
      c.fillRect(-S * 0.14, headY - S * 0.03, S * 0.28, S * 0.035);
      tri(c, -S * 0.03, headY - S * 0.13, S * 0.03, headY - S * 0.13, 0, headY - S * 0.21, hc);
    }
    if (look.plume || u.boss || cls === 'hb') {
      c.strokeStyle = cls === 'hb' && !u.boss ? '#1a1a1a' : '#d02a2a'; c.lineWidth = Math.max(1.5, S * 0.05);
      c.beginPath(); c.moveTo(0, headY - S * 0.18); c.quadraticCurveTo(-S * 0.18, headY - S * 0.36, -S * 0.3, headY - S * 0.2); c.stroke();
    }
    if (look.crown || u.lord) {
      c.fillStyle = '#f2cc40';
      c.fillRect(-S * 0.07, headY - S * 0.2, S * 0.14, S * 0.05);
    }
    // cờ nhỏ sau lưng của tướng phe ta
    if (u.gid) {
      c.strokeStyle = '#4a3418'; c.lineWidth = Math.max(1, S * 0.025);
      c.beginPath(); c.moveTo(-S * 0.18, -S * 0.1); c.lineTo(-S * 0.18, headY - S * 0.3); c.stroke();
      c.fillStyle = look.cape || '#2f7d4a';
      c.fillRect(-S * 0.38, headY - S * 0.3, S * 0.2, S * 0.15);
      c.fillStyle = '#f5e7b8';
      c.fillRect(-S * 0.33, headY - S * 0.26, S * 0.1, S * 0.07);
    }
    c.restore();
  };

  function drawWeapon(c, w, S, headY, u) {
    const lw = Math.max(1.2, S * 0.035);
    c.lineCap = 'round';
    switch (w) {
      case 'sword':
        c.strokeStyle = '#d8dde4'; c.lineWidth = lw * 1.3;
        c.beginPath(); c.moveTo(S * 0.18, -S * 0.25); c.lineTo(S * 0.34, -S * 0.55); c.stroke();
        c.fillStyle = '#7a5a2a'; c.fillRect(S * 0.14, -S * 0.27, S * 0.1, S * 0.03);
        // khiên
        circle(c, -S * 0.16, -S * 0.3, S * 0.1, '#8a5a2a');
        circle(c, -S * 0.16, -S * 0.3, S * 0.05, '#d9b44a');
        break;
      case 'spear':
        c.strokeStyle = '#6b4526'; c.lineWidth = lw;
        c.beginPath(); c.moveTo(S * 0.18, -S * 0.05); c.lineTo(S * 0.26, headY - S * 0.35); c.stroke();
        tri(c, S * 0.24, headY - S * 0.35, S * 0.3, headY - S * 0.33, S * 0.28, headY - S * 0.5, '#d8dde4');
        if (u.gid === 'truongphi') { c.strokeStyle = '#d8dde4'; c.beginPath(); c.moveTo(S * 0.28, headY - S * 0.45); c.lineTo(S * 0.34, headY - S * 0.4); c.stroke(); }
        break;
      case 'bow':
        c.strokeStyle = '#6b4526'; c.lineWidth = lw * 1.2;
        c.beginPath(); c.arc(S * 0.2, -S * 0.36, S * 0.2, -Math.PI / 2.2, Math.PI / 2.2); c.stroke();
        c.strokeStyle = '#eee'; c.lineWidth = 1;
        c.beginPath(); c.moveTo(S * 0.27, -S * 0.54); c.lineTo(S * 0.27, -S * 0.18); c.stroke();
        break;
      case 'fan':
        c.fillStyle = '#f4f1e6';
        c.beginPath(); c.moveTo(S * 0.18, -S * 0.3); c.arc(S * 0.18, -S * 0.3, S * 0.16, -Math.PI * 0.85, -Math.PI * 0.35); c.closePath(); c.fill();
        c.strokeStyle = '#bbb'; c.lineWidth = 1; c.stroke();
        break;
      case 'blade':
        c.strokeStyle = '#6b4526'; c.lineWidth = lw;
        c.beginPath(); c.moveTo(S * 0.2, -S * 0.02); c.lineTo(S * 0.24, headY - S * 0.25); c.stroke();
        c.fillStyle = u.gid === 'quanvu' ? '#9fe0b0' : '#d8dde4';
        c.beginPath(); c.moveTo(S * 0.22, headY - S * 0.2); c.quadraticCurveTo(S * 0.48, headY - S * 0.3, S * 0.3, headY - S * 0.55); c.lineTo(S * 0.25, headY - S * 0.3); c.closePath(); c.fill();
        break;
    }
  }
  function drawCatapult(c, cx, foot, T, team, dark, face) {
    c.save(); c.translate(cx, foot); c.scale(face, 1);
    c.fillStyle = '#7a5230'; c.fillRect(-T * 0.32, -T * 0.22, T * 0.64, T * 0.1);
    circle(c, -T * 0.2, -T * 0.08, T * 0.09, '#4a3018'); circle(c, T * 0.2, -T * 0.08, T * 0.09, '#4a3018');
    c.strokeStyle = '#5a3a1e'; c.lineWidth = Math.max(1.5, T * 0.05);
    c.beginPath(); c.moveTo(-T * 0.1, -T * 0.2); c.lineTo(T * 0.1, -T * 0.5); c.stroke();
    c.beginPath(); c.moveTo(T * 0.15, -T * 0.2); c.lineTo(T * 0.05, -T * 0.42); c.stroke();
    c.strokeStyle = '#6b4526'; c.beginPath(); c.moveTo(T * 0.28, -T * 0.25); c.lineTo(-T * 0.25, -T * 0.68); c.stroke();
    circle(c, -T * 0.25, -T * 0.68, T * 0.07, '#888');
    c.fillStyle = team; c.fillRect(T * 0.18, -T * 0.6, T * 0.12, T * 0.1);
    c.restore();
  }
  function drawCart(c, cx, foot, T) {
    c.fillStyle = '#8a5a2a'; c.fillRect(cx - T * 0.32, foot - T * 0.36, T * 0.64, T * 0.2);
    c.fillStyle = '#d8c08a'; c.beginPath(); c.ellipse(cx, foot - T * 0.38, T * 0.26, T * 0.14, 0, Math.PI, 0); c.fill();
    circle(c, cx - T * 0.2, foot - T * 0.12, T * 0.11, '#4a3018'); circle(c, cx + T * 0.2, foot - T * 0.12, T * 0.11, '#4a3018');
    circle(c, cx - T * 0.2, foot - T * 0.12, T * 0.04, '#b08850'); circle(c, cx + T * 0.2, foot - T * 0.12, T * 0.04, '#b08850');
    c.fillStyle = '#c0392b'; c.fillRect(cx + T * 0.18, foot - T * 0.72, T * 0.14, T * 0.1);
    c.strokeStyle = '#4a3018'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx + T * 0.18, foot - T * 0.36); c.lineTo(cx + T * 0.18, foot - T * 0.72); c.stroke();
  }

  /* ---------------- 3. HIỆU ỨNG ---------------- */
  const now = () => performance.now() / 1000;
  Rd.speed = 1;
  Rd.addFloat = function (x, y, text, color, big) {
    Rd.fx.push({ k: 'float', x, y, text, color, big, t0: now(), dur: 1.0 / Rd.speed });
  };
  Rd.addBurst = function (x, y, kind) {
    const colors = { fire: ['#ffb02e', '#ff6a1a', '#ffd86a'], thunder: ['#fffbe0', '#b8d8ff'], heal: ['#7fff9f', '#c8ffd0'], water: ['#9fd4ff', '#ffffff'], hit: ['#ffffff', '#ffd0a0'], poison: ['#8fdc5a', '#4a9a2a'], buff: ['#ffe680', '#ffffff'], rock: ['#9a8a70', '#6a5a40'], ambush: ['#e0c080', '#ffffff'], debuff: ['#b090ff', '#6040a0'] };
    const cs = colors[kind] || colors.hit;
    const n = kind === 'hit' ? 8 : 16;
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, sp = 0.6 + Math.random() * 1.6;
      Rd.fx.push({ k: 'part', x: x + 0.5, y: y + 0.5, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (kind === 'fire' || kind === 'heal' ? 1.2 : 0), color: cs[i % cs.length], t0: now(), dur: (0.45 + Math.random() * 0.35) / Rd.speed, size: 0.05 + Math.random() * 0.06 });
    }
    if (kind === 'thunder') Rd.fx.push({ k: 'bolt', x, y, t0: now(), dur: 0.35 / Rd.speed, seed: Math.random() });
  };
  Rd.addArrow = function (x0, y0, x1, y1, dur) {
    Rd.fx.push({ k: 'arrow', x0, y0, x1, y1, t0: now(), dur: dur || 0.25 / Rd.speed });
  };
  Rd.banner = null; // {text, sub, t0, dur}
  Rd.showBanner = function (text, sub, color) {
    Rd.banner = { text, sub, color, t0: now(), dur: 1.1 / Rd.speed };
  };

  function drawFx(t) {
    const T = Rd.T;
    Rd.fx = Rd.fx.filter((f) => t - f.t0 < f.dur);
    for (const f of Rd.fx) {
      const p = (t - f.t0) / f.dur;
      if (f.k === 'float') {
        const x = Rd.ox + (f.x + 0.5) * T, y = Rd.oy + (f.y + 0.2) * T - p * T * 0.6;
        ctx.globalAlpha = p < 0.7 ? 1 : 1 - (p - 0.7) / 0.3;
        ctx.font = 'bold ' + Math.round(T * (f.big ? 0.5 : 0.38)) + 'px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.75)';
        ctx.strokeText(f.text, x, y);
        ctx.fillStyle = f.color || '#fff';
        ctx.fillText(f.text, x, y);
        ctx.globalAlpha = 1;
      } else if (f.k === 'part') {
        const el = (t - f.t0);
        const x = Rd.ox + (f.x + f.vx * el * 0.6) * T, y = Rd.oy + (f.y + f.vy * el * 0.6 + el * el * 0.8) * T;
        ctx.globalAlpha = 1 - p;
        circle(ctx, x, y, f.size * T, f.color);
        ctx.globalAlpha = 1;
      } else if (f.k === 'bolt') {
        ctx.strokeStyle = 'rgba(255,255,220,' + (1 - p) + ')';
        ctx.lineWidth = Math.max(2, T * 0.08);
        ctx.beginPath();
        let x = Rd.ox + (f.x + 0.5) * T, y = Rd.oy + (f.y - 3) * T;
        ctx.moveTo(x, y);
        for (let i = 1; i <= 6; i++) { x = Rd.ox + (f.x + 0.5 + (hash(i, 3, f.seed * 1000) - 0.5) * 0.6) * T; y = Rd.oy + (f.y - 3 + (i * 3.5) / 6) * T; ctx.lineTo(x, y); }
        ctx.stroke();
      } else if (f.k === 'arrow') {
        const x = Rd.ox + (f.x0 + (f.x1 - f.x0) * p + 0.5) * T, y = Rd.oy + (f.y0 + (f.y1 - f.y0) * p + 0.5) * T - Math.sin(p * Math.PI) * T * 0.6;
        const ang = Math.atan2(f.y1 - f.y0 - Math.cos(p * Math.PI) * 0.6 * 2, f.x1 - f.x0);
        ctx.save(); ctx.translate(x, y); ctx.rotate(ang);
        ctx.strokeStyle = '#3a2a10'; ctx.lineWidth = Math.max(1.5, T * 0.04);
        ctx.beginPath(); ctx.moveTo(-T * 0.2, 0); ctx.lineTo(T * 0.2, 0); ctx.stroke();
        tri(ctx, T * 0.24, 0, T * 0.14, -T * 0.05, T * 0.14, T * 0.05, '#ddd');
        ctx.restore();
      }
    }
  }

  /* ---------------- 4. VẼ KHUNG HÌNH ---------------- */
  function fillTiles(set, color, stroke) {
    const T = Rd.T;
    if (!set) return;
    ctx.fillStyle = color;
    for (const k of set) {
      const x = k % 100, y = Math.floor(k / 100);
      ctx.fillRect(Rd.ox + x * T + 1, Rd.oy + y * T + 1, T - 2, T - 2);
      if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.5; ctx.strokeRect(Rd.ox + x * T + 2, Rd.oy + y * T + 2, T - 4, T - 4); }
    }
  }

  Rd.draw = function (s) {
    if (!ctx || !s) return;
    const t = now();
    const T = Rd.T;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#1b1410';
    ctx.fillRect(0, 0, cv.width, cv.height);
    buildTerrain(s);
    ctx.drawImage(terrCv, Rd.ox, Rd.oy, s.W * T, s.H * T);

    const hl = Rd.hl || {};
    // ô đích X và điểm viện binh
    if (s.xTile) {
      const [x, y] = s.xTile;
      const px = Rd.ox + x * T, py = Rd.oy + y * T;
      ctx.fillStyle = 'rgba(255,215,64,' + (0.3 + Math.sin(t * 3) * 0.15) + ')';
      ctx.fillRect(px + 2, py + 2, T - 4, T - 4);
      ctx.strokeStyle = '#5a3a10'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(px + T * 0.3, py + T * 0.9); ctx.lineTo(px + T * 0.3, py + T * 0.15); ctx.stroke();
      ctx.fillStyle = '#d0302a'; ctx.fillRect(px + T * 0.3, py + T * 0.15, T * 0.4, T * 0.25);
      ctx.fillStyle = '#fff'; ctx.font = 'bold ' + Math.round(T * 0.22) + 'px sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('X', px + T * 0.5, py + T * 0.35);
    }
    if (hl.danger) fillTiles(hl.danger, 'rgba(255,60,20,0.22)');
    if (hl.move) fillTiles(hl.move, 'rgba(70,150,255,0.38)');
    if (hl.atk) fillTiles(hl.atk, 'rgba(255,60,60,0.30)');
    if (hl.tac) fillTiles(hl.tac, hl.tacAlly ? 'rgba(80,220,120,0.30)' : 'rgba(170,90,255,0.30)');
    if (hl.area) fillTiles(hl.area, 'rgba(255,240,120,0.45)', '#fff4a0');
    if (hl.path && hl.path.length > 1) {
      ctx.strokeStyle = 'rgba(255,255,255,0.75)'; ctx.lineWidth = Math.max(2, T * 0.08); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.beginPath();
      hl.path.forEach(([x, y], i) => { const px = Rd.ox + (x + 0.5) * T, py = Rd.oy + (y + 0.5) * T; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); });
      ctx.stroke();
    }
    if (hl.target) {
      const [x, y] = hl.target;
      ctx.strokeStyle = '#ff4040'; ctx.lineWidth = 3;
      ctx.strokeRect(Rd.ox + x * T + 2, Rd.oy + y * T + 2, T - 4, T - 4);
    }

    // quân lính (sắp xếp theo hàng để vẽ đúng lớp)
    const list = s.units.filter((u) => u.hp > 0 || (u.fade && u.fade > 0)).sort((a, b) => a.dy - b.dy);
    for (const u of list) {
      // trượt vị trí hiển thị & thanh máu
      u.dhp += (u.hp - u.dhp) * 0.15;
      if (Math.abs(u.dhp - u.hp) < 0.5) u.dhp = u.hp;
      const px = Rd.ox + u.dx * T + (u.ox || 0) * T, py = Rd.oy + u.dy * T + (u.oy || 0) * T;
      if (hl.sel === u.uid) {
        ctx.fillStyle = 'rgba(255,255,255,0.25)';
        ctx.fillRect(px + 1, py + 1, T - 2, T - 2);
      }
      let alpha = u.acted && u.side === s.phase && s.phase === 'me' ? 0.55 : 1;
      if (u.hp <= 0) { u.fade -= 0.03 * Rd.speed; alpha = Math.max(0, u.fade); }
      if (u.flash && u.flash > 0) { u.flash -= 0.08; }
      Rd.drawUnit(ctx, u, px, py, T, t, { alpha });
      if (u.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + u.flash * 0.6 + ')'; ctx.fillRect(px + T * 0.2, py + T * 0.1, T * 0.6, T * 0.8); }
      // thanh binh
      if (u.hp > 0) {
        const bw = T * 0.78, bh = Math.max(3, T * 0.075), bx = px + (T - bw) / 2, by = py + T - bh - 1;
        ctx.fillStyle = 'rgba(0,0,0,0.6)'; ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
        ctx.fillStyle = u.side === 'me' ? (u.npc ? '#e0c050' : '#4cd46a') : u.boss ? '#ff5a3a' : '#e04848';
        ctx.fillRect(bx, by, bw * Math.max(0, u.dhp / u.mhp), bh);
        // biểu tượng trạng thái
        const icons = [];
        if (u.st.stun) icons.push('#ffe040');
        if (u.st.confuse) icons.push('#c080ff');
        if (u.st.root) icons.push('#a0a0a0');
        if (u.st.poison) icons.push('#70d040');
        if (u.st.atkUp || u.st.defUp || u.st.movUp) icons.push('#40a0ff');
        if (u.st.atkDown || u.st.defDown) icons.push('#ff6060');
        icons.forEach((col, i) => circle(ctx, px + T * 0.85 - i * T * 0.14, py + T * 0.12, Math.max(2, T * 0.06), col));
        if (u.side === 'foe' && (u.ai === 'hold' && !u.active) && !u.boss) {
          ctx.fillStyle = 'rgba(255,255,255,0.8)'; ctx.font = Math.round(T * 0.22) + 'px sans-serif'; ctx.textAlign = 'left';
          ctx.fillText('z', px + T * 0.08, py + T * 0.25);
        }
      }
    }
    if (hl.cursor) {
      const [x, y] = hl.cursor;
      ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2;
      const px = Rd.ox + x * T, py = Rd.oy + y * T, L = T * 0.25;
      ctx.beginPath();
      ctx.moveTo(px, py + L); ctx.lineTo(px, py); ctx.lineTo(px + L, py);
      ctx.moveTo(px + T - L, py); ctx.lineTo(px + T, py); ctx.lineTo(px + T, py + L);
      ctx.moveTo(px + T, py + T - L); ctx.lineTo(px + T, py + T); ctx.lineTo(px + T - L, py + T);
      ctx.moveTo(px + L, py + T); ctx.lineTo(px, py + T); ctx.lineTo(px, py + T - L);
      ctx.stroke();
    }
    drawFx(t);
    // băng-rôn chuyển lượt
    if (Rd.banner) {
      const b = Rd.banner, p = (t - b.t0) / b.dur;
      if (p >= 1) Rd.banner = null;
      else {
        const w = cv.width / dpr, h = cv.height / dpr;
        const a = p < 0.2 ? p / 0.2 : p > 0.8 ? (1 - p) / 0.2 : 1;
        ctx.globalAlpha = a;
        ctx.fillStyle = 'rgba(20,10,5,0.75)';
        ctx.fillRect(0, h / 2 - 40, w, 80);
        ctx.fillStyle = b.color || '#f2d27a';
        ctx.font = 'bold 30px "Noto Serif", Georgia, serif'; ctx.textAlign = 'center';
        ctx.fillText(b.text, w / 2, h / 2 + 4);
        if (b.sub) { ctx.font = '15px system-ui, sans-serif'; ctx.fillStyle = '#e8dcc0'; ctx.fillText(b.sub, w / 2, h / 2 + 28); }
        ctx.globalAlpha = 1;
      }
    }
  };

  // Vẽ chân dung nhỏ của một quân lên canvas riêng (dùng trong menu)
  Rd.portrait = function (canvas, u) {
    const c = canvas.getContext('2d');
    const d = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth || 48, h = canvas.clientHeight || 48;
    canvas.width = w * d; canvas.height = h * d;
    c.setTransform(d, 0, 0, d, 0, 0);
    c.clearRect(0, 0, w, h);
    const S = Math.min(w, h) * 1.05;
    Rd.drawUnit(c, Object.assign({ uid: 0, st: {} }, u), (w - S) / 2, (h - S) / 2 - S * 0.02, S, 0, { still: true });
  };
})();
