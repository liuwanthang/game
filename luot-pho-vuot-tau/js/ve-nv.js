/* =====================================================================
   VẼ NHÂN VẬT, NGỖNG, TRÙM BẰNG CANVAS 2D (nhìn từ phía sau, có đổ bóng sáng tối)
   Mọi kích thước tính theo mét rồi nhân với s (số điểm ảnh / mét).
   ===================================================================== */
var LP = globalThis.LP = globalThis.LP || {};

(function () {
  function sangToi(hex, f) {
    var r = parseInt(hex.slice(1, 3), 16), g = parseInt(hex.slice(3, 5), 16), b = parseInt(hex.slice(5, 7), 16);
    if (f > 1) { r += (255 - r) * (f - 1); g += (255 - g) * (f - 1); b += (255 - b) * (f - 1); }
    else { r *= f; g *= f; b *= f; }
    return 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
  }
  LP.sangToi = sangToi;

  function tron(g, x, y, r, mau) { g.beginPath(); g.arc(x, y, Math.max(0.1, r), 0, 6.2832); g.fillStyle = mau; g.fill(); }
  function hinhTron(g, x, y, r, mau, sang) { // khối cầu có ánh sáng
    var gr = g.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    gr.addColorStop(0, sangToi(mau, sang || 1.35)); gr.addColorStop(1, sangToi(mau, 0.8));
    tron(g, x, y, r, gr);
  }
  function chuNhatTron(g, x, y, w, h, r, mau) {
    g.beginPath();
    if (g.roundRect) g.roundRect(x, y, w, h, Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2));
    else g.rect(x, y, w, h);
    g.fillStyle = mau; g.fill();
  }
  function khoiThan(g, x, y, w, h, r, mau) { // khối có sáng bên trái, tối bên phải
    var gr = g.createLinearGradient(x, 0, x + w, 0);
    gr.addColorStop(0, sangToi(mau, 1.18)); gr.addColorStop(0.55, mau); gr.addColorStop(1, sangToi(mau, 0.7));
    chuNhatTron(g, x, y, w, h, r, gr);
  }
  function duong(g, x1, y1, x2, y2, w, mau) {
    g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.lineWidth = Math.max(1, w); g.lineCap = 'round'; g.strokeStyle = mau; g.stroke();
  }

  /* ---------- Nhân vật chạy (nhìn từ phía sau) ----------
     tt: { kieu: 'chay'|'nhay'|'lan'|'bay'|'nga'|'dung', pha, nghieng, van: dữ liệu ván hoặc null, tg } */
  LP.veNguoi = function (g, x, y, s, h, tt) {
    var k = tt.kieu, ph = tt.pha || 0;
    g.save();
    g.translate(x, y);
    var goc = (tt.nghieng || 0) * 0.22;
    if (k === 'nga') goc = Math.min(1.4, (tt.tg || 0) * 3) * (tt.huong || 1);
    g.rotate(goc);
    if (tt.van) veVan(g, s, tt.van, tt.tg || 0);
    var nhun = (k === 'chay' || k === 'dung') ? Math.abs(Math.sin(ph)) * 0.06 * s : 0;
    if (k === 'lan') { veTruot(g, s, h, ph, tt.tg || 0); g.restore(); return; }
    // Nén người khi vừa tiếp đất, duỗi dài khi bật nhảy
    if (tt.nen) g.scale(1 + tt.nen * 0.5, 1 - tt.nen);
    g.translate(0, -nhun);

    // Chân
    var nhac1 = 0, nhac2 = 0;
    if (k === 'chay') { nhac1 = Math.max(0, Math.sin(ph)) * 0.32; nhac2 = Math.max(0, -Math.sin(ph)) * 0.32; }
    else if (k === 'nhay' || k === 'bay') { nhac1 = 0.22; nhac2 = 0.3; }
    else if (k === 'dung') { nhac1 = nhac2 = 0; }
    var hongY = -0.74 * s;
    [[-0.12, nhac1], [0.12, nhac2]].forEach(function (c) {
      var cx = c[0] * s, fy = -c[1] * s;
      duong(g, cx, hongY, cx, fy - 0.08 * s, 0.15 * s, h.da);
      // giày
      g.beginPath(); g.ellipse(cx, fy - 0.05 * s, 0.1 * s, 0.075 * s, 0, 0, 6.2832);
      g.fillStyle = h.giay; g.fill();
      g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(cx - 0.1 * s, fy - 0.03 * s, 0.2 * s, 0.03 * s);
    });
    // Quần
    khoiThan(g, -0.25 * s, -0.86 * s, 0.5 * s, 0.32 * s, 0.07 * s, h.quan);
    // Thân áo
    khoiThan(g, -0.27 * s, -1.28 * s, 0.54 * s, 0.5 * s, 0.12 * s, h.ao);
    g.fillStyle = h.soc; g.fillRect(-0.27 * s, -1.06 * s, 0.54 * s, 0.07 * s);
    // Tay (vung lên xuống)
    var vung1 = k === 'chay' ? Math.sin(ph) : 0, vung2 = -vung1;
    var tayLen = (k === 'nhay' || k === 'bay');
    [[-1, vung1], [1, vung2]].forEach(function (c) {
      var vx = c[0] * 0.3 * s, vy = -1.18 * s;
      var tx = c[0] * (tayLen ? 0.42 : 0.36) * s, ty = tayLen ? -1.75 * s : (-0.86 + c[1] * 0.16) * s;
      duong(g, vx, vy, tx, ty, 0.13 * s, h.ao);
      tron(g, tx, ty, 0.075 * s, h.da);
    });
    // Ba lô
    khoiThan(g, -0.18 * s, -1.22 * s, 0.36 * s, 0.36 * s, 0.08 * s, h.balo);
    g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(-0.18 * s, -1.12 * s, 0.36 * s, 0.03 * s);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-0.05 * s, -1.0 * s, 0.1 * s, 0.05 * s);
    // Đầu
    var dy = -1.5 * s, r = 0.27 * s;
    tron(g, -r * 0.95, dy + 0.02 * s, 0.07 * s, h.da);  // tai
    tron(g, r * 0.95, dy + 0.02 * s, 0.07 * s, h.da);
    hinhTron(g, 0, dy, r, h.toc, 1.25);
    veToc(g, s, h, dy, r, ph);
    veMu(g, s, h, dy, r, ph);
    if (k === 'nga') { // sao quay vòng khi ngã
      for (var i = 0; i < 3; i++) {
        var a = (tt.tg || 0) * 6 + i * 2.1;
        veSao(g, Math.cos(a) * 0.35 * s, dy - 0.35 * s + Math.sin(a) * 0.08 * s, 0.07 * s, '#ffe14d');
      }
    }
    g.restore();
  };

  function veToc(g, s, h, dy, r, ph) {
    var t = h.kieuToc;
    if (t === 'bim') { tron(g, -r * 1.05, dy + 0.12 * s, 0.1 * s, h.toc); tron(g, r * 1.05, dy + 0.12 * s, 0.1 * s, h.toc); }
    else if (t === 'duoi') { var lac = Math.sin(ph) * 0.05 * s; duong(g, 0, dy + 0.1 * s, lac, dy + 0.38 * s, 0.11 * s, h.toc); }
    else if (t === 'dai') { chuNhatTron(g, -r * 0.92, dy, r * 1.84, 0.42 * s, 0.1 * s, h.toc); }
    else if (t === 'xu') { for (var i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(i * 0.1 * s - 0.05 * s, dy - r * 0.7); g.lineTo(i * 0.12 * s, dy - r * 1.25); g.lineTo(i * 0.1 * s + 0.05 * s, dy - r * 0.7); g.fillStyle = h.toc; g.fill(); } }
  }

  function veMu(g, s, h, dy, r, ph) {
    var m = h.mu, c = h.mauMu;
    if (m === 'luoi' || m === 'nguoc') {
      g.beginPath(); g.arc(0, dy - r * 0.1, r * 1.02, Math.PI, 0); g.fillStyle = c; g.fill();
      g.fillStyle = sangToi(c, 0.7); g.fillRect(-r, dy - r * 0.12, r * 2, 0.05 * s);
      if (m === 'nguoc') { g.beginPath(); g.ellipse(0, dy + r * 0.05, r * 0.8, r * 0.25, 0, 0, Math.PI); g.fillStyle = sangToi(c, 0.8); g.fill(); }
      else { tron(g, 0, dy - r * 0.05, 0.04 * s, '#ffffff'); }
    } else if (m === 'no') {
      var nx = r * 0.3, ny = dy - r * 0.85;
      g.fillStyle = c;
      g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx - 0.16 * s, ny - 0.1 * s); g.lineTo(nx - 0.16 * s, ny + 0.1 * s); g.fill();
      g.beginPath(); g.moveTo(nx, ny); g.lineTo(nx + 0.16 * s, ny - 0.1 * s); g.lineTo(nx + 0.16 * s, ny + 0.1 * s); g.fill();
      tron(g, nx, ny, 0.045 * s, sangToi(c, 0.75));
    } else if (m === 'bang') {
      g.fillStyle = c; g.fillRect(-r, dy - r * 0.35, r * 2, 0.07 * s);
      duong(g, r * 0.6, dy - r * 0.3, r * 0.9, dy + r * 0.3 + Math.sin(ph) * 0.03 * s, 0.05 * s, c);
    } else if (m === 'nonla') {
      g.beginPath(); g.moveTo(0, dy - r * 1.6); g.lineTo(r * 1.9, dy - r * 0.1); g.lineTo(-r * 1.9, dy - r * 0.1); g.closePath();
      var gr = g.createLinearGradient(-r * 2, 0, r * 2, 0); gr.addColorStop(0, sangToi(c, 1.15)); gr.addColorStop(1, sangToi(c, 0.75));
      g.fillStyle = gr; g.fill();
      g.strokeStyle = 'rgba(120,90,40,.5)'; g.lineWidth = Math.max(1, 0.015 * s);
      for (var i = 1; i < 4; i++) { var u = i / 4; g.beginPath(); g.moveTo(-r * 1.9 * u, dy - r * 1.6 + r * 1.5 * u); g.lineTo(r * 1.9 * u, dy - r * 1.6 + r * 1.5 * u); g.stroke(); }
    } else if (m === 'phi') {
      g.beginPath(); g.arc(0, dy, r * 1.05, Math.PI * 0.95, Math.PI * 2.05); g.fillStyle = c; g.fill();
      g.fillStyle = '#333'; g.fillRect(-r * 1.05, dy - r * 0.15, r * 2.1, 0.06 * s);
    } else if (m === 'mu-bao') {
      g.beginPath(); g.arc(0, dy - r * 0.05, r * 1.12, Math.PI, 0); g.fillStyle = c; g.fill();
      g.fillStyle = '#ffffff'; g.fillRect(-0.03 * s, dy - r * 1.15, 0.06 * s, r * 1.1);
    } else if (m === 'tai-tho') {
      [-1, 1].forEach(function (d) {
        g.save(); g.translate(d * r * 0.45, dy - r * 0.8); g.rotate(d * 0.2 + Math.sin(ph) * 0.06);
        g.beginPath(); g.ellipse(0, -0.17 * s, 0.07 * s, 0.2 * s, 0, 0, 6.2832); g.fillStyle = c; g.fill();
        g.beginPath(); g.ellipse(0, -0.17 * s, 0.035 * s, 0.14 * s, 0, 0, 6.2832); g.fillStyle = '#ffb3d1'; g.fill();
        g.restore();
      });
    } else if (m === 'rong') {
      g.beginPath(); g.arc(0, dy, r * 1.12, Math.PI * 0.9, Math.PI * 2.1); g.fillStyle = c; g.fill();
      for (var j = 0; j < 4; j++) { var yy = dy - r * 0.9 + j * 0.13 * s; g.beginPath(); g.moveTo(-0.05 * s, yy); g.lineTo(0, yy - 0.1 * s); g.lineTo(0.05 * s, yy); g.fillStyle = '#ffd23f'; g.fill(); }
      [-1, 1].forEach(function (d) { g.beginPath(); g.moveTo(d * r * 0.5, dy - r * 0.8); g.lineTo(d * r * 0.85, dy - r * 1.35); g.lineTo(d * r * 0.75, dy - r * 0.7); g.fillStyle = '#fff3c4'; g.fill(); });
    }
  }

  /* Trượt người (nhìn từ phía sau): ngả người ra sau, chân duỗi về phía trước,
     một tay chống xuống đất toé tia lửa, tay kia giơ lên giữ thăng bằng. Cao khoảng 0,8 m. */
  function veTruot(g, s, h, ph, t) {
    var rung = Math.sin(t * 40) * 0.01 * s;
    g.translate(0, rung);
    // Hai chân duỗi về phía trước (xa máy quay) nên trông ngắn, giày ló ra phía trên hông
    [-0.13, 0.13].forEach(function (cx) {
      duong(g, cx * s, -0.22 * s, cx * 1.15 * s, -0.5 * s, 0.14 * s, h.quan);
      g.beginPath(); g.ellipse(cx * 1.2 * s, -0.54 * s, 0.085 * s, 0.06 * s, 0, 0, 6.2832); g.fillStyle = h.giay; g.fill();
    });
    // Mông và quần sát đất
    khoiThan(g, -0.26 * s, -0.3 * s, 0.52 * s, 0.26 * s, 0.1 * s, h.quan);
    // Tay chống đất bên trái, tay giơ bên phải
    duong(g, -0.24 * s, -0.55 * s, -0.5 * s, -0.04 * s, 0.12 * s, h.ao);
    tron(g, -0.52 * s, -0.04 * s, 0.07 * s, h.da);
    var gio = Math.sin(t * 9) * 0.04 * s;
    duong(g, 0.24 * s, -0.6 * s, 0.5 * s, -0.95 * s + gio, 0.12 * s, h.ao);
    tron(g, 0.52 * s, -0.98 * s + gio, 0.07 * s, h.da);
    // Thân ngả ra sau (thấp và rộng hơn khi chạy)
    khoiThan(g, -0.28 * s, -0.72 * s, 0.56 * s, 0.46 * s, 0.13 * s, h.ao);
    g.fillStyle = h.soc; g.fillRect(-0.28 * s, -0.5 * s, 0.56 * s, 0.06 * s);
    khoiThan(g, -0.19 * s, -0.68 * s, 0.38 * s, 0.3 * s, 0.08 * s, h.balo);
    // Đầu
    var dy = -0.88 * s, r = 0.25 * s;
    tron(g, -r * 0.95, dy + 0.02 * s, 0.065 * s, h.da);
    tron(g, r * 0.95, dy + 0.02 * s, 0.065 * s, h.da);
    hinhTron(g, 0, dy, r, h.toc, 1.25);
    veToc(g, s, h, dy, r, ph);
    veMu(g, s, h, dy, r, ph);
    // Tia lửa ở tay chống và vệt bụi sau lưng
    for (var i = 0; i < 4; i++) {
      var a = t * 30 + i * 1.7, dx = -0.52 * s - Math.abs(Math.cos(a)) * 0.25 * s, yy = -0.04 * s - Math.abs(Math.sin(a)) * 0.15 * s;
      tron(g, dx, yy, Math.max(1, 0.025 * s), i % 2 ? '#ffe14d' : '#ff9f1c');
    }
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = Math.max(1, 0.03 * s);
    for (var j = 0; j < 3; j++) {
      var yv = -(0.1 + j * 0.2) * s;
      g.beginPath(); g.moveTo(-0.35 * s - j * 0.05 * s, yv); g.lineTo(-0.35 * s - (0.25 + j * 0.1) * s, yv + 0.12 * s); g.stroke();
      g.beginPath(); g.moveTo(0.35 * s + j * 0.05 * s, yv); g.lineTo(0.35 * s + (0.25 + j * 0.1) * s, yv + 0.12 * s); g.stroke();
    }
  }

  function veVan(g, s, v, t) {
    var w = 0.72 * s, hh = 0.15 * s, y0 = -0.02 * s;
    var nay = Math.sin(t * 8) * 0.02 * s;
    if (LP.quangSang) { g.save(); g.scale(1, 0.35); LP.quangSang(g, 0, (y0 + 0.12 * s) / 0.35, w * 1.2, v.sang, 0.9); g.restore(); }
    g.beginPath(); g.ellipse(0, y0 + nay, w, hh, 0, 0, 6.2832);
    var gr = g.createLinearGradient(-w, 0, w, 0); gr.addColorStop(0, v.mau[0]); gr.addColorStop(0.5, v.mau[1]); gr.addColorStop(1, v.mau[0]);
    g.fillStyle = gr; g.fill();
    g.beginPath(); g.ellipse(0, y0 + nay + hh * 0.45, w * 0.95, hh * 0.55, 0, 0, Math.PI); g.fillStyle = 'rgba(0,0,0,.28)'; g.fill();
  }
  LP.veVanXem = function (g, x, y, s, v, t) { g.save(); g.translate(x, y); veVan(g, s, v, t); g.restore(); };

  function veSao(g, x, y, r, mau) {
    g.beginPath();
    for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
    g.closePath(); g.fillStyle = mau; g.fill();
  }
  LP.veSao = veSao;

  /* ---------- Diều (khi bay) ---------- */
  LP.veDieu = function (g, x, y, s, t, tayX, tayY) {
    var kx = x + Math.sin(t * 2) * 0.2 * s, ky = y - 1.6 * s;
    duong(g, tayX, tayY, kx, ky + 0.5 * s, Math.max(1, 0.015 * s), 'rgba(255,255,255,.8)');
    g.beginPath(); g.moveTo(kx, ky - 0.55 * s); g.lineTo(kx + 0.45 * s, ky); g.lineTo(kx, ky + 0.55 * s); g.lineTo(kx - 0.45 * s, ky); g.closePath();
    var gr = g.createLinearGradient(kx - 0.45 * s, ky, kx + 0.45 * s, ky); gr.addColorStop(0, '#ff4d5e'); gr.addColorStop(0.5, '#ffd23f'); gr.addColorStop(1, '#2fb5ff');
    g.fillStyle = gr; g.fill();
    duong(g, kx, ky - 0.55 * s, kx, ky + 0.55 * s, Math.max(1, 0.02 * s), 'rgba(0,0,0,.3)');
    duong(g, kx - 0.45 * s, ky, kx + 0.45 * s, ky, Math.max(1, 0.02 * s), 'rgba(0,0,0,.3)');
    for (var i = 0; i < 4; i++) {
      var tx = kx + Math.sin(t * 5 + i) * 0.12 * s, ty = ky + (0.6 + i * 0.22) * s;
      g.beginPath(); g.moveTo(tx, ty); g.lineTo(tx + 0.08 * s, ty + 0.08 * s); g.lineTo(tx - 0.08 * s, ty + 0.08 * s); g.fillStyle = i % 2 ? '#ff4d5e' : '#ffd23f'; g.fill();
    }
  };

  /* ---------- Ngỗng (kẻ rượt đuổi) và Ngỗng Chúa ---------- */
  LP.veNgong = function (g, x, y, s, t, vua) {
    g.save(); g.translate(x, y);
    var vo = Math.sin(t * 14);
    // chân
    [-0.12, 0.12].forEach(function (cx, i) {
      var nh = Math.max(0, (i ? -1 : 1) * Math.sin(t * 14)) * 0.12 * s;
      duong(g, cx * s, -0.35 * s, cx * s, -nh, 0.05 * s, '#ff8a1c');
      g.beginPath(); g.ellipse(cx * s, -nh, 0.09 * s, 0.04 * s, 0, 0, 6.2832); g.fillStyle = '#ff8a1c'; g.fill();
    });
    // cánh vỗ
    [-1, 1].forEach(function (d) {
      g.save(); g.translate(d * 0.3 * s, -0.62 * s); g.rotate(d * (0.5 + vo * 0.5));
      g.beginPath(); g.ellipse(d * 0.22 * s, 0, 0.3 * s, 0.13 * s, 0, 0, 6.2832);
      g.fillStyle = vua ? '#f6f0dc' : '#eeeeea'; g.fill();
      g.strokeStyle = 'rgba(0,0,0,.12)'; g.lineWidth = Math.max(1, 0.02 * s);
      for (var i = 0; i < 3; i++) { g.beginPath(); g.moveTo(d * (0.1 + i * 0.12) * s, -0.06 * s); g.lineTo(d * (0.18 + i * 0.12) * s, 0.1 * s); g.stroke(); }
      g.restore();
    });
    // thân
    hinhTron(g, 0, -0.58 * s, 0.36 * s, vua ? '#fff7df' : '#f3f3ef', 1.1);
    g.beginPath(); g.moveTo(-0.12 * s, -0.4 * s); g.lineTo(0, -0.2 * s); g.lineTo(0.12 * s, -0.4 * s); g.fillStyle = '#ddd8cc'; g.fill(); // đuôi
    // cổ + đầu (quay nghiêng để thấy mỏ)
    var dx = Math.sin(t * 3) * 0.06 * s;
    duong(g, 0, -0.8 * s, dx, -1.2 * s, 0.17 * s, vua ? '#fff7df' : '#f3f3ef');
    hinhTron(g, dx, -1.28 * s, 0.15 * s, vua ? '#fff7df' : '#f6f6f2', 1.08);
    g.beginPath(); g.moveTo(dx + 0.1 * s, -1.31 * s); g.lineTo(dx + 0.34 * s, -1.26 * s); g.lineTo(dx + 0.1 * s, -1.2 * s); g.fillStyle = '#ff8a1c'; g.fill();
    tron(g, dx + 0.06 * s, -1.33 * s, 0.03 * s, '#222');
    duong(g, dx + 0.01 * s, -1.4 * s, dx + 0.11 * s, -1.37 * s, 0.025 * s, '#222'); // lông mày giận
    if (vua) { // vương miện
      g.beginPath(); var cy = -1.42 * s;
      g.moveTo(dx - 0.13 * s, cy); g.lineTo(dx - 0.13 * s, cy - 0.14 * s); g.lineTo(dx - 0.06 * s, cy - 0.07 * s); g.lineTo(dx, cy - 0.17 * s);
      g.lineTo(dx + 0.06 * s, cy - 0.07 * s); g.lineTo(dx + 0.13 * s, cy - 0.14 * s); g.lineTo(dx + 0.13 * s, cy); g.closePath();
      g.fillStyle = '#ffd23f'; g.fill(); tron(g, dx, cy - 0.05 * s, 0.025 * s, '#e8473d');
    }
    g.restore();
  };

  /* ---------- Chó Mực Khổng Lồ ---------- */
  LP.veCho = function (g, x, y, s, t) {
    g.save(); g.translate(x, y);
    var ch = Math.sin(t * 12);
    [[-0.25, 1], [0.25, -1]].forEach(function (c) {
      var nh = Math.max(0, c[1] * ch) * 0.15 * s;
      khoiThan(g, (c[0] - 0.09) * s, -0.5 * s - nh, 0.18 * s, 0.5 * s, 0.08 * s, '#222226');
    });
    khoiThan(g, -0.45 * s, -1.15 * s, 0.9 * s, 0.75 * s, 0.35 * s, '#2a2a30');
    // đuôi vẫy
    g.save(); g.translate(0, -0.95 * s); g.rotate(Math.sin(t * 9) * 0.6);
    duong(g, 0, 0, 0, -0.45 * s, 0.1 * s, '#2a2a30'); g.restore();
    // vòng cổ
    g.fillStyle = '#e8473d'; g.fillRect(-0.3 * s, -1.22 * s, 0.6 * s, 0.08 * s);
    tron(g, 0, -1.12 * s, 0.05 * s, '#ffd23f');
    // đầu + tai
    hinhTron(g, 0, -1.45 * s, 0.32 * s, '#26262c', 1.6);
    [-1, 1].forEach(function (d) {
      g.beginPath(); g.moveTo(d * 0.12 * s, -1.68 * s); g.lineTo(d * 0.3 * s, -1.98 * s + Math.sin(t * 6 + d) * 0.03 * s); g.lineTo(d * 0.32 * s, -1.55 * s); g.fillStyle = '#1c1c20'; g.fill();
    });
    g.restore();
  };

  /* ---------- Lân Khổng Lồ ---------- */
  LP.veLanSu = function (g, x, y, s, t) {
    g.save(); g.translate(x, y);
    var nh = Math.sin(t * 10);
    // chân người múa
    [-0.3, -0.1, 0.1, 0.3].forEach(function (cx, i) {
      var l = Math.max(0, (i % 2 ? 1 : -1) * nh) * 0.12 * s;
      khoiThan(g, (cx - 0.06) * s, -0.55 * s - l, 0.12 * s, 0.55 * s, 0.05 * s, i % 2 ? '#e8473d' : '#ffd23f');
    });
    // thân vải có vảy
    khoiThan(g, -0.6 * s, -1.25 * s, 1.2 * s, 0.75 * s, 0.25 * s, '#ffb02e');
    g.save(); g.beginPath(); g.rect(-0.6 * s, -1.25 * s, 1.2 * s, 0.75 * s); g.clip();
    for (var r = 0; r < 4; r++) for (var c = 0; c < 7; c++) {
      g.beginPath(); g.arc((-0.6 + c * 0.2 + (r % 2) * 0.1) * s, (-1.2 + r * 0.2) * s, 0.1 * s, 0, Math.PI);
      g.strokeStyle = r % 2 ? '#e8473d' : '#d13f8a'; g.lineWidth = Math.max(1, 0.04 * s); g.stroke();
    }
    g.restore();
    // tua viền
    for (var i = 0; i < 12; i++) { var fx = (-0.6 + i * 0.11) * s; duong(g, fx, -0.52 * s, fx + Math.sin(t * 8 + i) * 0.03 * s, -0.38 * s, 0.04 * s, i % 2 ? '#ffffff' : '#2fae6a'); }
    // đầu lân (nhìn từ sau)
    var dy = -1.6 * s + Math.sin(t * 5) * 0.05 * s;
    hinhTron(g, 0, dy, 0.55 * s, '#e8473d', 1.3);
    for (var j = 0; j < 16; j++) {
      var a = j / 16 * 6.2832;
      duong(g, Math.cos(a) * 0.5 * s, dy + Math.sin(a) * 0.5 * s, Math.cos(a) * 0.68 * s, dy + Math.sin(a) * 0.68 * s, 0.07 * s, j % 2 ? '#ffffff' : '#ffd23f');
    }
    g.beginPath(); g.moveTo(-0.08 * s, dy - 0.5 * s); g.lineTo(0, dy - 0.85 * s); g.lineTo(0.08 * s, dy - 0.5 * s); g.fillStyle = '#ffd23f'; g.fill();
    tron(g, 0, dy, 0.18 * s, '#ffd23f'); tron(g, 0, dy, 0.1 * s, '#2fae6a');
    g.restore();
  };
})();
