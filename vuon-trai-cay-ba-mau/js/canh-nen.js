/* =====================================================================
 * CẢNH NỀN theo 5 vùng: bầu trời, núi xa, cảnh giữa, tiền cảnh (thị sai),
 * hạt bay lơ lửng (cánh hoa, bọt nước, lá, phấn hoa, đom đóm) và ánh sáng.
 * Các lớp tĩnh được vẽ sẵn vào canvas phụ, mỗi khung hình chỉ dán lại.
 * ===================================================================== */
(function (G) {
  'use strict';

  var CHU_DE = [
    { // 0 Sân Trước Nhà — buổi sáng
      troi: ['#7ec8f2', '#bfe6fb', '#eaf8ff'], nui: ['#9fd3a8', '#74b97f'], co: ['#7cc36b', '#4f9a45'],
      hat: 'canhHoa', anh: 'rgba(255,250,220,0.25)', toi: 0.18,
    },
    { // 1 Ao Sen — trưa mát
      troi: ['#6ec6d8', '#b5e8ee', '#effcfb'], nui: ['#8cc9b5', '#5fa98f'], co: ['#69b38a', '#3d8a66'],
      hat: 'bot', anh: 'rgba(220,255,250,0.22)', toi: 0.18,
    },
    { // 2 Vườn Cây Ăn Trái — chiều vàng
      troi: ['#f6c56b', '#fbe2a6', '#fff6dc'], nui: ['#c9b46b', '#a68f45'], co: ['#9cbb4f', '#6c8f2e'],
      hat: 'la', anh: 'rgba(255,225,150,0.25)', toi: 0.2,
    },
    { // 3 Nhà Kính Hoa — hồng phấn
      troi: ['#f3a7c8', '#f9d1e2', '#fff0f6'], nui: ['#c7a0d8', '#a179b8'], co: ['#8fc77a', '#5c9a4a'],
      hat: 'buom', anh: 'rgba(255,230,245,0.25)', toi: 0.18,
    },
    { // 4 Chòi Đồi Hoàng Hôn — chiều tà
      troi: ['#3b2a5a', '#b8537a', '#f6a25a'], nui: ['#5a3a6a', '#3a2448'], co: ['#4a3a4a', '#2a1e2e'],
      hat: 'domDom', anh: 'rgba(255,170,90,0.2)', toi: 0.38,
    },
  ];

  function rngTu(seed) { return G.taoRng(seed); }

  function veMay(g, x, y, s, a) {
    g.save(); g.globalAlpha = a; g.fillStyle = '#fff';
    [[0, 0, 1], [0.9, 0.15, 0.8], [-0.85, 0.2, 0.7], [0.4, -0.35, 0.75], [-0.35, -0.25, 0.6]].forEach(function (c) {
      g.beginPath(); g.arc(x + c[0] * s, y + c[1] * s, c[2] * s, 0, Math.PI * 2); g.fill();
    });
    g.restore();
  }

  function veDoi(g, W, y0, amp, seed, mau1, mau2, H) {
    var r = rngTu(seed), ph = r() * 6, ph2 = r() * 6;
    g.beginPath(); g.moveTo(0, H);
    for (var x = 0; x <= W; x += W / 60) {
      var y = y0 - Math.sin(x / W * 3.1 + ph) * amp - Math.sin(x / W * 7.3 + ph2) * amp * 0.35;
      g.lineTo(x, y);
    }
    g.lineTo(W, H); g.closePath();
    var gr = g.createLinearGradient(0, y0 - amp, 0, H);
    gr.addColorStop(0, mau1); gr.addColorStop(1, mau2);
    g.fillStyle = gr; g.fill();
  }

  function veCay(g, x, y, s, la1, la2, qua) {
    g.fillStyle = '#6b4423';
    g.beginPath(); g.moveTo(x - s * 0.08, y); g.lineTo(x - s * 0.05, y - s * 0.6); g.lineTo(x + s * 0.05, y - s * 0.6); g.lineTo(x + s * 0.08, y); g.fill();
    var tan = [[0, -0.85, 0.42], [-0.3, -0.65, 0.3], [0.3, -0.65, 0.3], [0, -1.1, 0.3]];
    tan.forEach(function (c, i) {
      var gr = g.createRadialGradient(x + c[0] * s - c[2] * s * 0.3, y + c[1] * s - c[2] * s * 0.4, 0, x + c[0] * s, y + c[1] * s, c[2] * s);
      gr.addColorStop(0, la1); gr.addColorStop(1, la2);
      g.fillStyle = gr; g.beginPath(); g.arc(x + c[0] * s, y + c[1] * s, c[2] * s, 0, Math.PI * 2); g.fill();
    });
    if (qua) {
      g.fillStyle = qua;
      for (var i = 0; i < 7; i++) {
        var a = i * 2.4, d = s * (0.15 + (i % 3) * 0.1);
        g.beginPath(); g.arc(x + Math.cos(a) * d, y - s * 0.8 + Math.sin(a) * d * 0.8, s * 0.045, 0, Math.PI * 2); g.fill();
      }
    }
  }

  function veNha(g, x, y, s) {
    // ngôi nhà ngói đỏ nhỏ
    g.fillStyle = '#f3e3c3'; g.fillRect(x - s * 0.5, y - s * 0.5, s, s * 0.5);
    g.fillStyle = '#b5482e';
    g.beginPath(); g.moveTo(x - s * 0.62, y - s * 0.48); g.lineTo(x, y - s * 0.9); g.lineTo(x + s * 0.62, y - s * 0.48); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.15)'; g.lineWidth = s * 0.02;
    for (var i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x - s * 0.62 + i * s * 0.155, y - s * 0.48 - i * s * 0.105); g.lineTo(x + s * 0.62 - i * s * 0.155, y - s * 0.48 - i * s * 0.105); g.stroke(); }
    g.fillStyle = '#7b4a2a'; g.fillRect(x - s * 0.1, y - s * 0.3, s * 0.2, s * 0.3);
    g.fillStyle = '#ffe9a8'; g.fillRect(x - s * 0.4, y - s * 0.38, s * 0.18, s * 0.14); g.fillRect(x + s * 0.22, y - s * 0.38, s * 0.18, s * 0.14);
  }

  function veHangRao(g, W, y, s) {
    g.fillStyle = '#d9b77a'; g.strokeStyle = '#a07a3c'; g.lineWidth = Math.max(1, s * 0.08);
    for (var x = 0; x < W; x += s * 0.9) {
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y - s * 1.6); g.lineTo(x + s * 0.25, y - s * 1.9); g.lineTo(x + s * 0.5, y - s * 1.6); g.lineTo(x + s * 0.5, y); g.closePath(); g.fill(); g.stroke();
    }
    g.fillRect(0, y - s * 1.3, W, s * 0.22); g.fillRect(0, y - s * 0.6, W, s * 0.22);
  }

  function veBuiHoa(g, x, y, s, la, hoa, seed) {
    var r = rngTu(seed);
    for (var i = 0; i < 9; i++) {
      var bx = x + (r() - 0.5) * s * 1.6, by = y - r() * s * 0.6, br = s * (0.25 + r() * 0.25);
      var gr = g.createRadialGradient(bx - br * 0.3, by - br * 0.3, 0, bx, by, br);
      gr.addColorStop(0, la[0]); gr.addColorStop(1, la[1]);
      g.fillStyle = gr; g.beginPath(); g.arc(bx, by, br, 0, Math.PI * 2); g.fill();
    }
    if (hoa) for (var j = 0; j < 10; j++) {
      var hx = x + (r() - 0.5) * s * 1.5, hy = y - r() * s * 0.8;
      g.fillStyle = hoa[j % hoa.length];
      for (var k = 0; k < 5; k++) { var a = k * 1.2566; g.beginPath(); g.arc(hx + Math.cos(a) * s * 0.05, hy + Math.sin(a) * s * 0.05, s * 0.045, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = '#fff59d'; g.beginPath(); g.arc(hx, hy, s * 0.03, 0, Math.PI * 2); g.fill();
    }
  }

  // ---------- Tạo cảnh nền của một vùng ----------
  function taoNen(vung, W, H) {
    var cd = CHU_DE[vung] || CHU_DE[0];
    var u = Math.min(W, H) / 100; // đơn vị theo kích thước màn hình
    function lop(w, h, fn) { var c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); return c; }
    var PW = Math.round(W * 1.12); // rộng hơn để trượt thị sai

    // Lớp 0: bầu trời
    var troi = lop(W, H, function (g) {
      var gr = g.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, cd.troi[0]); gr.addColorStop(0.55, cd.troi[1]); gr.addColorStop(1, cd.troi[2]);
      g.fillStyle = gr; g.fillRect(0, 0, W, H);
      // mặt trời
      var sx = vung === 4 ? W * 0.5 : W * 0.82, sy = vung === 4 ? H * 0.5 : H * 0.14, sr = u * (vung === 4 ? 16 : 9);
      var sg = g.createRadialGradient(sx, sy, 0, sx, sy, sr * 4);
      sg.addColorStop(0, vung === 4 ? 'rgba(255,210,120,0.9)' : 'rgba(255,255,220,0.95)');
      sg.addColorStop(0.25, vung === 4 ? 'rgba(255,150,80,0.45)' : 'rgba(255,250,200,0.4)');
      sg.addColorStop(1, 'rgba(255,240,200,0)');
      g.fillStyle = sg; g.fillRect(0, 0, W, H);
      g.fillStyle = vung === 4 ? '#ffcf7a' : '#fffbe0';
      g.beginPath(); g.arc(sx, sy, sr, 0, Math.PI * 2); g.fill();
      if (vung === 4) { // sao
        var r = rngTu(77);
        g.fillStyle = '#fff';
        for (var i = 0; i < 60; i++) { g.globalAlpha = 0.3 + r() * 0.6; g.fillRect(r() * W, r() * H * 0.35, u * 0.35, u * 0.35); }
        g.globalAlpha = 1;
      }
    });
    // Lớp 1: đồi xa
    var xa = lop(PW, H, function (g) {
      veDoi(g, PW, H * 0.62, H * 0.07, vung * 11 + 1, cd.nui[0], cd.nui[1], H);
      g.globalAlpha = 0.5; g.fillStyle = cd.troi[2]; g.fillRect(0, 0, PW, H); g.globalAlpha = 1; // sương mờ
      veDoi(g, PW, H * 0.7, H * 0.05, vung * 11 + 2, cd.nui[0], cd.nui[1], H);
    });
    // Lớp 2: cảnh giữa theo chủ đề
    var giua = lop(PW, H, function (g) {
      var r = rngTu(vung * 31 + 5), i;
      veDoi(g, PW, H * 0.8, H * 0.03, vung * 11 + 3, cd.co[0], cd.co[1], H);
      var gy = H * 0.8;
      if (vung === 0) {
        veNha(g, PW * 0.2, gy, u * 22);
        for (i = 0; i < 5; i++) veCay(g, PW * (0.45 + i * 0.13), gy + u, u * (12 + r() * 6), '#8fd174', '#3f8a3a', null);
        veHangRao(g, PW, gy + u * 4, u * 1.6);
      } else if (vung === 1) {
        // mặt ao
        var ag = g.createLinearGradient(0, gy - u * 2, 0, H);
        ag.addColorStop(0, '#7fd0d8'); ag.addColorStop(1, '#3a8fa0');
        g.fillStyle = ag; g.beginPath(); g.ellipse(PW / 2, gy + u * 10, PW * 0.55, u * 16, 0, 0, Math.PI * 2); g.fill();
        g.strokeStyle = 'rgba(255,255,255,0.4)'; g.lineWidth = u * 0.4;
        for (i = 0; i < 12; i++) { var lx = r() * PW, ly = gy + r() * u * 14; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + u * 4, ly); g.stroke(); }
        for (i = 0; i < 4; i++) { // cây liễu
          var tx = PW * (0.05 + i * 0.3 + r() * 0.05);
          g.fillStyle = '#5b4a2e'; g.fillRect(tx - u, gy - u * 18, u * 2, u * 18);
          g.strokeStyle = '#6fb06a'; g.lineWidth = u * 0.6;
          for (var k = 0; k < 18; k++) { var lx2 = tx + (k - 9) * u * 1.1; g.beginPath(); g.moveTo(tx, gy - u * 18); g.quadraticCurveTo(lx2, gy - u * 20, lx2 * 1.0 + u, gy - u * (4 + r() * 6)); g.stroke(); }
        }
      } else if (vung === 2) {
        var mauQ = ['#e53935', '#fb8c00', '#fdd835', '#8e44ad'];
        for (i = 0; i < 7; i++) veCay(g, PW * (0.04 + i * 0.155), gy + u * 2, u * (14 + r() * 6), '#a5cf5a', '#4d7f22', mauQ[i % 4]);
      } else if (vung === 3) {
        // khung nhà kính
        var kx = PW * 0.3, kw = PW * 0.4, ky = gy - u * 26;
        g.fillStyle = 'rgba(220,245,255,0.45)'; g.fillRect(kx, ky, kw, u * 26);
        g.beginPath(); g.moveTo(kx - u, ky); g.lineTo(kx + kw / 2, ky - u * 12); g.lineTo(kx + kw + u, ky); g.closePath(); g.fill();
        g.strokeStyle = '#ffffff'; g.lineWidth = u * 0.8;
        g.strokeRect(kx, ky, kw, u * 26);
        for (i = 1; i < 6; i++) { g.beginPath(); g.moveTo(kx + kw * i / 6, ky); g.lineTo(kx + kw * i / 6, ky + u * 26); g.stroke(); }
        g.beginPath(); g.moveTo(kx - u, ky); g.lineTo(kx + kw / 2, ky - u * 12); g.lineTo(kx + kw + u, ky); g.stroke();
        for (i = 0; i < 8; i++) veBuiHoa(g, PW * (0.05 + i * 0.13), gy + u * 3, u * 6, ['#9bd27c', '#4f8f3a'], ['#ff6f91', '#ffd166', '#c084fc', '#ff9f68'], i + 3);
      } else {
        // đồi tối, chòi và đèn dây
        g.fillStyle = '#2a1d33';
        g.beginPath(); g.moveTo(PW * 0.55, gy - u * 4); g.lineTo(PW * 0.62, gy - u * 14); g.lineTo(PW * 0.69, gy - u * 4); g.fill();
        g.fillRect(PW * 0.565, gy - u * 4, u, u * 6); g.fillRect(PW * 0.67, gy - u * 4, u, u * 6);
        for (i = 0; i < 6; i++) veCay(g, PW * (0.05 + i * 0.18 + r() * 0.04), gy + u * 2, u * (10 + r() * 8), '#4a3355', '#24172c', null);
      }
    });
    // Lớp 3: tiền cảnh hai góc dưới
    var gan = lop(PW, H, function (g) {
      var la = vung === 4 ? ['#3a2a40', '#1d1222'] : ['#7fcf6a', '#2f7a33'];
      var hoa = vung === 4 ? ['#ffb74d'] : ['#ff7aa2', '#fff176', '#ffffff', '#ffab40'];
      veBuiHoa(g, u * 4, H + u * 2, u * 16, la, hoa, vung * 3 + 1);
      veBuiHoa(g, PW - u * 4, H + u * 2, u * 16, la, hoa, vung * 3 + 2);
      if (vung === 1) { // lá sen
        for (var i = 0; i < 6; i++) {
          var x = (i < 3 ? u * 6 + i * u * 9 : PW - u * 6 - (i - 3) * u * 9), y = H - u * (3 + (i % 3) * 3);
          g.fillStyle = '#4caf50'; g.beginPath(); g.ellipse(x, y, u * 5, u * 2, 0, 0.3, Math.PI * 2 - 0.1); g.lineTo(x, y); g.fill();
          if (i % 2 === 0) { g.fillStyle = '#f8a5c2'; g.beginPath(); g.ellipse(x, y - u * 1.5, u * 1.5, u * 2, 0, 0, Math.PI * 2); g.fill(); }
        }
      }
    });
    // Ánh sáng: lớp làm tối viền (vignette) và vệt nắng
    var anh = lop(W, H, function (g) {
      var vg = g.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.3, W / 2, H / 2, Math.max(W, H) * 0.75);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(10,5,20,' + cd.toi + ')');
      g.fillStyle = vg; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      g.fillStyle = cd.anh;
      for (var i = 0; i < 3; i++) {
        g.save(); g.translate(W * (0.7 + i * 0.08), -H * 0.05); g.rotate(0.45);
        g.globalAlpha = 0.35 - i * 0.08;
        g.fillRect(-u * 3, 0, u * (5 + i * 2), H * 1.3);
        g.restore();
      }
    });

    // mây
    var r0 = rngTu(vung * 99 + 3), may = [];
    for (var i = 0; i < 5; i++) may.push({ x: r0() * W, y: H * (0.06 + r0() * 0.25), s: u * (3 + r0() * 4), v: u * (0.4 + r0() * 0.8), a: vung === 4 ? 0.25 : 0.75 });

    // hạt bay
    var hat = [];
    var NH = vung === 4 ? 26 : 18;
    for (var j = 0; j < NH; j++) hat.push(moiHat(cd.hat, W, H, u, r0, true));

    return {
      W: W, H: H,
      ve: function (g, t, dt) {
        g.drawImage(troi, 0, 0);
        may.forEach(function (m) {
          m.x += m.v * dt; if (m.x - m.s * 2 > W) m.x = -m.s * 2;
          veMay(g, m.x, m.y, m.s, m.a);
        });
        var dx = PW - W;
        g.drawImage(xa, -dx * (0.5 + Math.sin(t * 0.05) * 0.2), 0);
        g.drawImage(giua, -dx * (0.5 + Math.sin(t * 0.05) * 0.35), 0);
        g.drawImage(gan, -dx * (0.5 + Math.sin(t * 0.05) * 0.5), 0);
      },
      veTruoc: function (g, t, dt) {
        // hạt bay + ánh sáng phía trước bàn cờ
        for (var k = 0; k < hat.length; k++) {
          var h = hat[k];
          capNhatHat(h, dt, t, W, H, u, cd.hat, r0);
          veHat(g, h, t, cd.hat);
        }
        g.drawImage(anh, 0, 0);
      },
    };
  }

  function moiHat(kieu, W, H, u, r, dau) {
    return {
      x: r() * W, y: dau ? r() * H : (kieu === 'bot' || kieu === 'domDom' ? H + u * 2 : -u * 2),
      s: u * (0.5 + r() * 0.8), ph: r() * 6.28, v: u * (2 + r() * 3), w: 0.5 + r() * 1.5,
    };
  }
  function capNhatHat(h, dt, t, W, H, u, kieu, r) {
    if (kieu === 'bot') { h.y -= h.v * dt; h.x += Math.sin(t * h.w + h.ph) * u * 0.3 * dt * 10; }
    else if (kieu === 'domDom') { h.y -= h.v * 0.3 * dt; h.x += Math.sin(t * h.w + h.ph) * u * 0.6 * dt * 5; }
    else if (kieu === 'buom') { h.x += Math.cos(t * 0.5 + h.ph) * h.v * dt; h.y += Math.sin(t * h.w + h.ph) * h.v * 0.6 * dt; }
    else { h.y += h.v * dt; h.x += Math.sin(t * h.w + h.ph) * u * 0.6 * dt * 6 + u * 0.4 * dt; }
    if (h.y > H + u * 3 || h.y < -u * 3 || h.x < -u * 5 || h.x > W + u * 5) {
      var n = moiHat(kieu, W, H, u, r, false);
      if (kieu === 'buom') { n.y = r() * H; n.x = r() < 0.5 ? -u * 2 : W + u * 2; }
      for (var k in n) h[k] = n[k];
    }
  }
  function veHat(g, h, t, kieu) {
    g.save();
    if (kieu === 'canhHoa') {
      g.translate(h.x, h.y); g.rotate(t * h.w + h.ph);
      g.fillStyle = 'rgba(255,170,200,0.85)';
      g.beginPath(); g.ellipse(0, 0, h.s, h.s * 0.55, 0, 0, Math.PI * 2); g.fill();
    } else if (kieu === 'la') {
      g.translate(h.x, h.y); g.rotate(Math.sin(t * h.w + h.ph) * 1.2);
      g.fillStyle = h.ph > 3 ? 'rgba(230,150,40,0.85)' : 'rgba(150,190,60,0.85)';
      g.beginPath(); g.ellipse(0, 0, h.s * 1.3, h.s * 0.6, 0, 0, Math.PI * 2); g.fill();
    } else if (kieu === 'bot') {
      g.strokeStyle = 'rgba(255,255,255,0.7)'; g.lineWidth = Math.max(1, h.s * 0.2);
      g.beginPath(); g.arc(h.x, h.y, h.s, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.5)'; g.beginPath(); g.arc(h.x - h.s * 0.35, h.y - h.s * 0.35, h.s * 0.25, 0, Math.PI * 2); g.fill();
    } else if (kieu === 'buom') {
      g.translate(h.x, h.y);
      var vo = Math.abs(Math.sin(t * 12 + h.ph));
      g.fillStyle = ['#ff8fb1', '#ffd166', '#9ad0ff', '#c79bff'][Math.floor(h.ph) % 4];
      g.beginPath(); g.ellipse(-h.s * vo, 0, h.s * vo, h.s * 0.8, 0, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.ellipse(h.s * vo, 0, h.s * vo, h.s * 0.8, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#4a3a2a'; g.fillRect(-h.s * 0.12, -h.s * 0.6, h.s * 0.24, h.s * 1.2);
    } else if (kieu === 'domDom') {
      g.globalCompositeOperation = 'lighter';
      var a = 0.4 + 0.6 * Math.abs(Math.sin(t * h.w * 2 + h.ph));
      var gr = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.s * 5);
      gr.addColorStop(0, 'rgba(255,240,150,' + a + ')'); gr.addColorStop(0.2, 'rgba(255,220,100,' + a * 0.5 + ')'); gr.addColorStop(1, 'rgba(255,200,80,0)');
      g.fillStyle = gr; g.fillRect(h.x - h.s * 5, h.y - h.s * 5, h.s * 10, h.s * 10);
    }
    g.restore();
  }

  G.taoNen = taoNen;
  G.CHU_DE_NEN = CHU_DE;
  G.veCay = veCay; G.veMay = veMay; G.veBuiHoa = veBuiHoa; G.veDoi = veDoi;
})(window.VTC = window.VTC || {});
