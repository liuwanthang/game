/* =====================================================================
   ROBOT ĐẤU TRƯỜNG — VẼ (Canvas 2D)
   - RDT.veRobot: vẽ một robot từ chỉ số (khung, chân, đầu, vũ khí, màu sơn)
   - RDT.VeTran: vẽ cả trận (nền đấu trường, camera, đạn, hiệu ứng, HUD)
   Toạ độ thế giới: x từ 0..1000, y tính từ mặt sàn đi lên.
   ===================================================================== */
var RDT = globalThis.RDT || (globalThis.RDT = {});

(function () {
  /* ---------------- Tiện ích màu ---------------- */
  function hex2rgb(h) {
    h = h.replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  // Làm sáng (k>0) hoặc tối (k<0) màu
  function sac(h, k) {
    var c = hex2rgb(h);
    var f = function (v) { return Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k)); };
    return 'rgb(' + f(c[0]) + ',' + f(c[1]) + ',' + f(c[2]) + ')';
  }
  RDT.sac = sac;
  var KIM_LOAI = '#8a96a6';

  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y); ctx.closePath();
  }
  RDT.rr = rr;
  function to(ctx, mau, vien, rong) {
    ctx.fillStyle = mau; ctx.fill();
    if (vien) { ctx.strokeStyle = vien; ctx.lineWidth = rong || 2.5; ctx.stroke(); }
  }

  var CAO_CHAN = 38;
  var CAO_THAN = { hop: 56, tron: 64, cao: 72, nem: 58 };

  /* =====================================================================
     VẼ ROBOT
     cs: chỉ số (tinhChiSo), tt: trạng thái trận (robot trong TranDau) hoặc null
     x, y: vị trí chân trên màn hình; s: tỉ lệ; huong: 1 (phải) / -1 (trái)
     Ánh sáng chiếu từ trên xuống: mặt trên sáng, mặt dưới tối, viền đen kiểu hoạt hình.
     ===================================================================== */

  // Quầng sáng (cộng màu) — rẻ hơn shadowBlur, chạy mượt trên điện thoại
  function quang(ctx, x, y, r, mau, manh) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, mau); g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.globalAlpha *= manh === undefined ? 1 : manh;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    ctx.restore();
  }
  RDT.quang = quang;

  // Bảng màu theo màu gốc; khi vừa trúng đòn thì sáng loé lên
  function bangMau(goc, sang) {
    return function (k) { return sac(goc, sang ? Math.min(0.92, 0.55 + Math.max(0, k) * 0.6) : k); };
  }
  // Tô vùng đang có path bằng dải màu dọc (trên sáng, dưới tối)
  function toKim(ctx, L, tren, duoi, vien, rong) {
    var g = ctx.createLinearGradient(0, tren, 0, duoi);
    g.addColorStop(0, L(0.38)); g.addColorStop(0.18, L(0.12)); g.addColorStop(0.6, L(-0.05)); g.addColorStop(1, L(-0.38));
    ctx.fillStyle = g; ctx.fill();
    if (vien) { ctx.strokeStyle = vien; ctx.lineWidth = rong || 3; ctx.stroke(); }
  }
  var KL = function (k) { return sac('#8f9bab', k); };      // kim loại xám
  var KLV = function (k) { return sac('#d9b45a', k); };     // kim loại vàng (bậc cao)

  RDT.veRobot = function (ctx, cs, tt, x, y, s, huong, thoiGian) {
    var a = tt ? tt.anim : { di: thoiGian * 2, dangDi: 0, vung: [0, 0], giat: [0, 0], trung: 0, ne: 0, phun: [0, 0], nap: [0, 0] };
    var T = thoiGian || 0;
    var sang = a.trung > 0.05;
    var L = bangMau(cs.mau, sang);
    var vien = '#151a24';
    var heMau = RDT.HE[cs.he].mau;
    var nhun = Math.sin(T * 3) * 1.5;
    if (cs.kieuChan === 'bay') nhun = Math.sin(T * 4) * 4 - 6;
    var neY = a.ne > 0 ? Math.sin((a.ne / 0.35) * Math.PI) * 28 : 0;

    ctx.save();
    ctx.translate(x, y);
    // bóng đổ mềm
    var gb = ctx.createRadialGradient(0, 0, 4 * s, 0, 0, 52 * s);
    gb.addColorStop(0, 'rgba(0,0,0,0.38)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gb;
    ctx.save(); ctx.scale(1, 0.2); ctx.beginPath(); ctx.arc(0, 0, 52 * s, 0, 7); ctx.fill(); ctx.restore();
    ctx.scale(huong * s, s);
    ctx.translate(0, -neY);
    if (tt && tt.luot > 0) ctx.globalAlpha = 0.55;
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';

    var vk = cs.vuKhi;
    var vkTruoc = vk.find(function (v) { return v.tay === 0; });
    var vkSau = vk.find(function (v) { return v.tay === 1; });
    var thanDuoi = -CAO_CHAN + nhun;
    var caoThan = CAO_THAN[cs.dang] || 58;
    var thanTren = thanDuoi - caoThan;
    var vaiY = thanTren + 18;

    if (vkSau) veTay(ctx, vkSau, -8, vaiY + 4, a, 1, L, vien, T, true);
    veChan(ctx, cs.kieuChan, a, L, vien, T, nhun);
    veThan(ctx, cs.dang, thanDuoi, thanTren, L, vien, T);
    // Lõi năng lượng giữa ngực
    var nl = tt ? tt.nl / CB.NANG_LUONG_TOI_DA : 0.6;
    var lx = cs.dang === 'nem' ? 4 : 2, ly = (thanDuoi + thanTren) / 2 + 4;
    var nhip = 0.75 + Math.sin(T * (nl >= 1 ? 12 : 3)) * 0.25;
    ctx.beginPath(); ctx.arc(lx, ly, 11, 0, 7); ctx.fillStyle = '#10141c'; ctx.fill();
    ctx.strokeStyle = L(-0.5); ctx.lineWidth = 2; ctx.stroke();
    var gl = ctx.createRadialGradient(lx - 2, ly - 2, 0, lx, ly, 8);
    gl.addColorStop(0, '#ffffff'); gl.addColorStop(0.4, heMau); gl.addColorStop(1, sac(heMau, -0.5));
    ctx.beginPath(); ctx.arc(lx, ly, 8, 0, 7); ctx.fillStyle = gl; ctx.fill();
    quang(ctx, lx, ly, 18 + nl * 14 + (nl >= 1 ? 8 : 0), heMau, 0.55 * nhip);
    // 4) Đầu
    veDau(ctx, cs.kieuDau, thanTren, L, vien, T, tt);
    // 5) Tay trước
    if (vkTruoc) veTay(ctx, vkTruoc, 8, vaiY, a, 0, L, vien, T, false);
    if (tt) veTrangThai(ctx, tt, thanTren, thanDuoi, T);
    ctx.restore();
  };

  /* ---------------- Chân ---------------- */
  function banhXe(ctx, bx, by, r, di, dangDi) {
    // lốp
    ctx.beginPath(); ctx.arc(bx, by, r, 0, 7); ctx.fillStyle = '#1c2027'; ctx.fill();
    ctx.strokeStyle = '#0b0d11'; ctx.lineWidth = 2.5; ctx.stroke();
    // gai lốp
    ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 3;
    for (var k = 0; k < 10; k++) {
      var g = di * 1.4 + k * 0.628;
      ctx.beginPath(); ctx.moveTo(bx + Math.cos(g) * (r - 1), by + Math.sin(g) * (r - 1)); ctx.lineTo(bx + Math.cos(g) * (r - 4), by + Math.sin(g) * (r - 4)); ctx.stroke();
    }
    // mâm
    var gm = ctx.createRadialGradient(bx - 2, by - 3, 1, bx, by, r * 0.6);
    gm.addColorStop(0, '#f2f5f9'); gm.addColorStop(0.6, KL(0)); gm.addColorStop(1, KL(-0.4));
    ctx.beginPath(); ctx.arc(bx, by, r * 0.58, 0, 7); ctx.fillStyle = gm; ctx.fill();
    ctx.strokeStyle = '#2a2f38'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.strokeStyle = '#4a515c'; ctx.lineWidth = 2;
    for (var j = 0; j < 5; j++) {
      var g2 = di * 1.4 + j * 1.2566;
      ctx.beginPath(); ctx.moveTo(bx + Math.cos(g2) * 2.5, by + Math.sin(g2) * 2.5); ctx.lineTo(bx + Math.cos(g2) * r * 0.5, by + Math.sin(g2) * r * 0.5); ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(bx, by, 2.6, 0, 7); ctx.fillStyle = '#2a2f38'; ctx.fill();
    if (dangDi) { // vệt mờ chuyển động
      ctx.strokeStyle = 'rgba(255,255,255,0.25)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(bx, by, r - 3, di * 1.4, di * 1.4 + 1.2); ctx.stroke();
    }
  }

  function veChan(ctx, kieu, a, L, vien, T, nhun) {
    var di = a.di;
    if (kieu === 'banh') {
      rr(ctx, -32, -42 + nhun, 64, 15, 6); toKim(ctx, function (k) { return L(k - 0.3); }, -42, -27, vien, 2.5);
      // giảm xóc
      ctx.strokeStyle = KL(0.2); ctx.lineWidth = 4;
      [-20, 20].forEach(function (bx) { ctx.beginPath(); ctx.moveTo(bx, -30 + nhun); ctx.lineTo(bx, -16); ctx.stroke(); });
      banhXe(ctx, -20, -15, 15, di, a.dangDi);
      banhXe(ctx, 20, -15, 15, di, a.dangDi);
    } else if (kieu === 'xich') {
      rr(ctx, -44, -35, 88, 35, 17);
      var gx = ctx.createLinearGradient(0, -35, 0, 0); gx.addColorStop(0, '#454b55'); gx.addColorStop(1, '#1d2026');
      ctx.fillStyle = gx; ctx.fill(); ctx.strokeStyle = '#0b0d11'; ctx.lineWidth = 3; ctx.stroke();
      ctx.save(); rr(ctx, -44, -35, 88, 35, 17); ctx.clip();
      var lech = ((di * 14) % 12 + 12) % 12;
      ctx.fillStyle = '#5c6370';
      for (var xx = -56 + lech; xx < 50; xx += 12) { ctx.fillRect(xx, -35, 6, 5); ctx.fillRect(xx, -5, 6, 5); }
      ctx.restore();
      [-27, -9, 9, 27].forEach(function (bx) {
        var gw = ctx.createRadialGradient(bx - 2, -20, 1, bx, -17, 9);
        gw.addColorStop(0, '#e9edf2'); gw.addColorStop(1, KL(-0.35));
        ctx.beginPath(); ctx.arc(bx, -17, 8.5, 0, 7); ctx.fillStyle = gw; ctx.fill(); ctx.strokeStyle = '#20242b'; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(bx, -17, 2.5, 0, 7); ctx.fillStyle = '#20242b'; ctx.fill();
      });
      rr(ctx, -36, -46 + nhun, 72, 13, 5); toKim(ctx, function (k) { return L(k - 0.25); }, -46, -33, vien, 2.5);
    } else if (kieu === 'chan') {
      [0, Math.PI].forEach(function (lech, i) {
        var p = a.dangDi ? Math.sin(di * 1.2 + lech) : 0;
        var hx = i ? -10 : 10, hy = -36 + nhun;
        var fx = hx + p * 12, fy = -3 + (a.dangDi ? Math.max(0, -Math.cos(di * 1.2 + lech)) * -8 : 0);
        var kx = (hx + fx) / 2 + 7, ky = (hy + fy) / 2;
        ctx.strokeStyle = '#151a24'; ctx.lineWidth = 13;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
        ctx.strokeStyle = i ? KL(-0.25) : KL(0.05); ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(kx, ky); ctx.lineTo(fx, fy); ctx.stroke();
        ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(hx - 2, hy); ctx.lineTo(kx - 2, ky - 1); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx, ky, 5.5, 0, 7); toKim(ctx, L, ky - 5, ky + 5, vien, 2);
        rr(ctx, fx - 10, fy - 6, 24, 9, 3); toKim(ctx, function (k) { return L(k - 0.2); }, fy - 6, fy + 3, vien, 2);
      });
    } else if (kieu === 'nhen') {
      for (var k = 0; k < 4; k++) {
        var goc = a.dangDi ? Math.sin(di * 1.6 + k * 1.6) * 0.25 : Math.sin(T * 2 + k) * 0.04;
        var bx2 = -18 + k * 12, dx = (k < 2 ? -1 : 1);
        var kx2 = bx2 + dx * 20, ky2 = -48 + Math.sin(goc) * 6;
        var fx2 = bx2 + dx * 30 + goc * 14, fy2 = -2;
        ctx.strokeStyle = '#151a24'; ctx.lineWidth = 8;
        ctx.beginPath(); ctx.moveTo(bx2, -34); ctx.lineTo(kx2, ky2); ctx.lineTo(fx2, fy2); ctx.stroke();
        ctx.strokeStyle = k % 2 ? KL(-0.2) : KL(0.1); ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(bx2, -34); ctx.lineTo(kx2, ky2); ctx.lineTo(fx2, fy2); ctx.stroke();
        ctx.beginPath(); ctx.arc(kx2, ky2, 3.5, 0, 7); ctx.fillStyle = L(0); ctx.fill();
        quang(ctx, kx2, ky2, 7, '#7df9ff', 0.5);
      }
      ctx.beginPath(); ctx.ellipse(0, -36 + nhun, 27, 11, 0, 0, 7); toKim(ctx, function (k) { return L(k - 0.2); }, -47, -25, vien, 2.5);
    } else if (kieu === 'bay') {
      var h = -30 + nhun;
      // quầng phản lực trên sàn
      quang(ctx, 0, -2, 46, '#3fc7ff', 0.35 + Math.sin(T * 8) * 0.08);
      for (var j = -1; j <= 1; j += 2) {
        var len = 18 + Math.sin(T * 30 + j) * 6;
        var g2 = ctx.createLinearGradient(0, h + 6, 0, h + 6 + len);
        g2.addColorStop(0, '#ffffff'); g2.addColorStop(0.35, '#7fe9ff'); g2.addColorStop(1, 'rgba(60,180,255,0)');
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = g2;
        ctx.beginPath(); ctx.moveTo(j * 18 - 8, h + 6); ctx.lineTo(j * 18 + 8, h + 6); ctx.lineTo(j * 18, h + 6 + len); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
      ctx.beginPath(); ctx.ellipse(0, h, 40, 12, 0, 0, 7);
      var gh = ctx.createLinearGradient(0, h - 12, 0, h + 12); gh.addColorStop(0, '#6a7482'); gh.addColorStop(1, '#22272f');
      ctx.fillStyle = gh; ctx.fill(); ctx.strokeStyle = '#0b0d11'; ctx.lineWidth = 2.5; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(0, h - 4, 31, 6, 0, 0, 7); ctx.fillStyle = L(-0.1); ctx.fill();
      [-26, -9, 9, 26].forEach(function (lx2, q) {
        var bat = Math.sin(T * 6 + q) > 0;
        ctx.beginPath(); ctx.arc(lx2, h + 4, 2.6, 0, 7); ctx.fillStyle = bat ? '#c9fbff' : '#4fb4d6'; ctx.fill();
        if (bat) quang(ctx, lx2, h + 4, 7, '#7df9ff', 0.6);
      });
    }
  }

  /* ---------------- Thân ---------------- */
  function veThan(ctx, dang, duoi, tren, L, vien, T) {
    var cao = duoi - tren;
    // đường viền thân (dùng lại để cắt chi tiết)
    function duong() {
      if (dang === 'hop') rr(ctx, -36, tren, 72, cao, 10);
      else if (dang === 'tron') { ctx.beginPath(); ctx.arc(0, (tren + duoi) / 2, cao / 2, 0, 7); }
      else if (dang === 'cao') rr(ctx, -28, tren, 56, cao, 13);
      else {
        ctx.beginPath();
        ctx.moveTo(-40, duoi); ctx.lineTo(-37, tren + 5); ctx.quadraticCurveTo(-36, tren, -30, tren); ctx.lineTo(14, tren);
        ctx.lineTo(45, duoi - 18); ctx.lineTo(41, duoi); ctx.closePath();
      }
    }
    duong(); toKim(ctx, L, tren, duoi, null);
    // chi tiết bên trong thân
    ctx.save(); duong(); ctx.clip();
    // mặt dưới tối (bóng tự đổ)
    var gd = ctx.createLinearGradient(0, duoi - cao * 0.35, 0, duoi);
    gd.addColorStop(0, 'rgba(0,0,0,0)'); gd.addColorStop(1, 'rgba(0,0,0,0.28)');
    ctx.fillStyle = gd; ctx.fillRect(-50, tren, 100, cao);
    // mép sau tối, mép trước có ánh viền
    var gn = ctx.createLinearGradient(-40, 0, 46, 0);
    gn.addColorStop(0, 'rgba(0,0,0,0.25)'); gn.addColorStop(0.3, 'rgba(0,0,0,0)'); gn.addColorStop(0.85, 'rgba(255,255,255,0)'); gn.addColorStop(1, 'rgba(255,255,255,0.28)');
    ctx.fillStyle = gn; ctx.fillRect(-50, tren, 100, cao);
    // đường ghép tấm
    ctx.strokeStyle = L(-0.45); ctx.lineWidth = 1.5;
    if (dang === 'hop') {
      rr(ctx, -27, tren + 7, 54, 11, 4); ctx.fillStyle = L(-0.25); ctx.fill();
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; for (var v = 0; v < 5; v++) ctx.fillRect(-22 + v * 10, tren + 10, 5, 5); // khe tản nhiệt
      ctx.beginPath(); ctx.moveTo(-36, duoi - 14); ctx.lineTo(36, duoi - 14); ctx.stroke();
    } else if (dang === 'tron') {
      ctx.beginPath(); ctx.arc(0, (tren + duoi) / 2, cao / 2 - 7, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
    } else if (dang === 'cao') {
      rr(ctx, -20, tren + 9, 40, 9, 3); ctx.fillStyle = L(-0.25); ctx.fill();
      rr(ctx, -20, duoi - 17, 40, 9, 3); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-28, tren + 26); ctx.lineTo(28, tren + 26); ctx.stroke();
    } else {
      ctx.beginPath(); ctx.moveTo(-31, tren + 13); ctx.lineTo(11, tren + 10); ctx.lineTo(29, tren + 23); ctx.lineTo(-31, tren + 23); ctx.closePath();
      ctx.fillStyle = L(-0.28); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-40, duoi - 12); ctx.lineTo(40, duoi - 12); ctx.stroke();
    }
    // vệt bóng loáng
    ctx.globalAlpha = 0.45;
    var gs = ctx.createLinearGradient(0, tren, 0, tren + 14);
    gs.addColorStop(0, '#ffffff'); gs.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = gs;
    ctx.beginPath(); ctx.ellipse(-6, tren + 6, 26, 6, -0.05, 0, 7); ctx.fill();
    ctx.restore();
    // ốc vít
    if (dang !== 'tron') {
      [[-29, tren + 6], [29, tren + 6], [-29, duoi - 6], [29, duoi - 6]].forEach(function (p) {
        if (dang === 'cao') p[0] *= 0.75;
        ctx.beginPath(); ctx.arc(p[0], p[1], 2.4, 0, 7); ctx.fillStyle = L(-0.5); ctx.fill();
        ctx.beginPath(); ctx.arc(p[0] - 0.6, p[1] - 0.6, 1, 0, 7); ctx.fillStyle = 'rgba(255,255,255,0.6)'; ctx.fill();
      });
    }
    duong(); ctx.strokeStyle = vien; ctx.lineWidth = 3.2; ctx.stroke();
  }

  /* ---------------- Đầu ---------------- */
  function matSang(ctx, x, y, w, h, mau) {
    rr(ctx, x, y, w, h, Math.min(w, h) / 2); ctx.fillStyle = '#ffffff'; ctx.fill();
    quang(ctx, x + w / 2, y + h / 2, Math.max(w, h) * 1.3, mau, 0.9);
  }
  function veDau(ctx, kieu, tren, L, vien, T, tt) {
    var y = tren;
    var nhay = (Math.floor(T * 0.7) % 5 === 0 && (T * 0.7) % 1 < 0.12);
    var mat = tt && tt.choang > 0 ? '#ffd23f' : '#4ff3ff';
    // cổ
    rr(ctx, -9, y - 6, 18, 8, 3); ctx.fillStyle = '#2b313b'; ctx.fill();
    if (kieu === 'mu') {
      ctx.beginPath(); ctx.arc(0, y - 2, 23, Math.PI, 0); ctx.closePath(); toKim(ctx, L, y - 25, y, vien, 3);
      rr(ctx, -5, y - 17, 26, 10, 5); ctx.fillStyle = '#0f1620'; ctx.fill();
      if (!nhay) matSang(ctx, 5, y - 14.5, 13, 5, mat);
      ctx.strokeStyle = 'rgba(255,255,255,0.5)'; ctx.lineWidth = 2.5;
      ctx.beginPath(); ctx.arc(0, y - 2, 18, Math.PI * 1.2, Math.PI * 1.5); ctx.stroke();
    } else if (kieu === 'mot') {
      rr(ctx, -18, y - 31, 36, 30, 9); toKim(ctx, L, y - 31, y - 1, vien, 3);
      ctx.beginPath(); ctx.arc(6, y - 16, 10.5, 0, 7); ctx.fillStyle = '#0f1620'; ctx.fill(); ctx.strokeStyle = KL(0.1); ctx.lineWidth = 2.5; ctx.stroke();
      if (!nhay) {
        var gm = ctx.createRadialGradient(8, y - 17, 0, 8, y - 16, 6);
        gm.addColorStop(0, '#ffffff'); gm.addColorStop(0.5, mat); gm.addColorStop(1, sac(mat, -0.4));
        ctx.beginPath(); ctx.arc(8, y - 16, 6, 0, 7); ctx.fillStyle = gm; ctx.fill();
        quang(ctx, 8, y - 16, 18, mat, 0.7);
      }
    } else if (kieu === 'kinh') {
      rr(ctx, -20, y - 29, 40, 28, 8); toKim(ctx, L, y - 29, y - 1, vien, 3);
      ctx.fillStyle = '#2a303a'; ctx.fillRect(-21, y - 21, 42, 7);
      [-3, 12].forEach(function (ex) {
        ctx.beginPath(); ctx.arc(ex, y - 17.5, 7, 0, 7); ctx.fillStyle = '#0f1620'; ctx.fill(); ctx.strokeStyle = KL(0.2); ctx.lineWidth = 2.5; ctx.stroke();
        if (!nhay) { ctx.beginPath(); ctx.arc(ex + 1.5, y - 17.5, 3.2, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); quang(ctx, ex + 1.5, y - 17.5, 11, mat, 0.8); }
      });
    } else if (kieu === 'anten') {
      ctx.strokeStyle = '#3a404b'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-4, y - 22); ctx.lineTo(-10, y - 44); ctx.stroke();
      var den = Math.sin(T * 6) > 0;
      ctx.beginPath(); ctx.arc(-10, y - 46, 4.5, 0, 7); ctx.fillStyle = den ? '#ff6b6b' : '#7a1d1d'; ctx.fill();
      if (den) quang(ctx, -10, y - 46, 14, '#ff3b3b', 0.8);
      rr(ctx, -16, y - 25, 32, 24, 7); toKim(ctx, L, y - 25, y - 1, vien, 3);
      if (!nhay) matSang(ctx, 1, y - 17, 12, 6, mat);
      ctx.save(); ctx.translate(12, y - 29); ctx.scale(Math.cos(T * 3), 1);
      ctx.beginPath(); ctx.ellipse(0, 0, 11, 4.5, 0, 0, 7); toKim(ctx, KL, -5, 5, '#3a404b', 1.5); ctx.restore();
    } else {
      [-1, 1].forEach(function (d) {
        ctx.beginPath(); ctx.moveTo(d * 12, y - 22); ctx.quadraticCurveTo(d * 31, y - 30, d * 28, y - 50); ctx.quadraticCurveTo(d * 20, y - 33, d * 6, y - 27); ctx.closePath();
        var gs = ctx.createLinearGradient(0, y - 50, 0, y - 22); gs.addColorStop(0, '#ffffff'); gs.addColorStop(1, '#c9b88f');
        ctx.fillStyle = gs; ctx.fill(); ctx.strokeStyle = '#5a4a30'; ctx.lineWidth = 2; ctx.stroke();
      });
      rr(ctx, -18, y - 29, 36, 28, 9); toKim(ctx, L, y - 29, y - 1, vien, 3);
      ctx.fillStyle = '#0f1620'; ctx.beginPath(); ctx.moveTo(-6, y - 19); ctx.lineTo(19, y - 21); ctx.lineTo(19, y - 12); ctx.lineTo(-4, y - 12); ctx.fill();
      if (!nhay) { var mm = tt && tt.choang > 0 ? mat : '#ff5a3c'; matSang(ctx, 6, y - 18.5, 11, 4.5, mm); }
    }
  }

  /* ---------------- Tay + vũ khí ---------------- */
  function veTay(ctx, w, vx, vy, a, i, L, vien, T, sau) {
    var goc = 0;
    if (w.canChien) {
      var v = a.vung[i];
      if (v > 0.18) goc = -1.5;
      else if (v > 0) goc = -1.5 + (1 - v / 0.18) * 2;
      else goc = -0.35 + Math.sin(T * 2 + i) * 0.05;
    } else if (w.kieu === 'phao') goc = -0.35;
    else if (w.kieu === 'tenlua') goc = -0.5;
    var giat = a.giat[i] > 0 ? -a.giat[i] * 30 : 0;

    ctx.save();
    ctx.translate(vx, vy);
    ctx.rotate(goc);
    ctx.translate(giat, 0);
    // vệt chém khi bổ vũ khí đánh gần
    if (w.canChien && a.vung[i] > 0 && a.vung[i] <= 0.18) {
      var k = 1 - a.vung[i] / 0.18;
      ctx.save(); ctx.rotate(-goc);
      ctx.globalCompositeOperation = 'lighter';
      ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - k * 0.5)) + ')'; ctx.lineWidth = 10;
      ctx.beginPath(); ctx.arc(0, 0, 62, -1.5, goc); ctx.stroke();
      ctx.strokeStyle = RDT.HE[w.he].mau; ctx.globalAlpha = 0.5; ctx.lineWidth = 18;
      ctx.beginPath(); ctx.arc(0, 0, 56, Math.max(-1.5, goc - 0.9), goc); ctx.stroke();
      ctx.restore();
    }
    // cánh tay: ống thép có khớp
    ctx.strokeStyle = vien; ctx.lineWidth = 12;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(27, 4); ctx.stroke();
    ctx.strokeStyle = sau ? KL(-0.3) : KL(0); ctx.lineWidth = 7.5;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(27, 4); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(2, -2); ctx.lineTo(25, 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 8, 0, 7); toKim(ctx, sau ? function (k) { return L(k - 0.25); } : L, -8, 8, vien, 2.2);
    ctx.translate(28, 4);
    if (sau) ctx.globalAlpha *= 0.92;
    veVuKhi(ctx, w, a, i, T);
    ctx.restore();
  }

  function veVuKhi(ctx, w, a, i, T) {
    var heMau = RDT.HE[w.he].mau, bac = RDT.LK[w.id] ? RDT.LK[w.id].bac : 1;
    var M = bac >= 4 ? KLV : function (k) { return KL(k + (bac >= 3 ? 0.15 : 0)); };
    var den = '#151a24';
    switch (w.kieu) {
      case 'bua':
        ctx.strokeStyle = den; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(34, 0); ctx.stroke();
        ctx.strokeStyle = '#8a5a2e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-4, 0); ctx.lineTo(34, 0); ctx.stroke();
        rr(ctx, 27, -17, 22, 34, 5);
        if (w.he === 'giap') toKim(ctx, M, -17, 17, den, 2.5);
        else toKim(ctx, function (k) { return sac(heMau, k - 0.1); }, -17, 17, den, 2.5);
        ctx.fillStyle = 'rgba(0,0,0,0.25)'; ctx.fillRect(27, -4, 22, 8);
        if (w.he === 'dien') {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(32, -11); ctx.lineTo(42, -2); ctx.lineTo(34, 2); ctx.lineTo(44, 11); ctx.stroke();
          quang(ctx, 38, 0, 26, heMau, 0.5 + Math.sin(T * 20) * 0.2);
        }
        break;
      case 'cua':
        ctx.save(); ctx.translate(17, 0); ctx.rotate(T * 25);
        ctx.beginPath();
        for (var k = 0; k < 18; k++) { var g = k / 18 * Math.PI * 2, r = k % 2 ? 15 : 21; ctx.lineTo(Math.cos(g) * r, Math.sin(g) * r); }
        ctx.closePath();
        var gc = ctx.createRadialGradient(-4, -4, 2, 0, 0, 21); gc.addColorStop(0, '#ffffff'); gc.addColorStop(0.5, M(0.1)); gc.addColorStop(1, M(-0.35));
        ctx.fillStyle = gc; ctx.fill(); ctx.strokeStyle = den; ctx.lineWidth = 2; ctx.stroke();
        ctx.beginPath(); ctx.arc(0, 0, 5.5, 0, 7); ctx.fillStyle = den; ctx.fill();
        ctx.restore();
        ctx.save(); ctx.translate(17, 0); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 18, T * 25, T * 25 + 1.4); ctx.stroke(); ctx.restore();
        if (bac >= 4) { ctx.save(); ctx.translate(17, 0); ctx.rotate(-T * 25); ctx.beginPath(); ctx.arc(0, 0, 12, 0, 7); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.restore(); }
        break;
      case 'kiem':
        rr(ctx, -3, -6, 14, 12, 3); toKim(ctx, KL, -6, 6, den, 2);
        ctx.fillStyle = M(0.1); ctx.fillRect(9, -9, 4, 18);
        quang(ctx, 38, 0, 40, heMau, 0.45 + Math.sin(T * 15) * 0.1);
        ctx.beginPath(); ctx.moveTo(13, -5); ctx.lineTo(56, -3.5); ctx.lineTo(66, 0); ctx.lineTo(56, 3.5); ctx.lineTo(13, 5); ctx.closePath();
        var g2 = ctx.createLinearGradient(0, -5, 0, 5);
        g2.addColorStop(0, heMau); g2.addColorStop(0.5, '#ffffff'); g2.addColorStop(1, heMau);
        ctx.fillStyle = g2; ctx.fill();
        break;
      case 'sung':
        rr(ctx, -4, -9, 27, 18, 4); toKim(ctx, function (k) { return sac('#4a525e', k); }, -9, 9, den, 2);
        if (w.id === 'v_sung4') {
          ctx.save(); ctx.translate(22, 0);
          for (var b = -1; b <= 1; b++) { rr(ctx, 0, b * 4.5 - 2 + Math.sin(T * 30) * 0.8, 28, 4, 1.5); toKim(ctx, M, b * 4.5 - 2, b * 4.5 + 2, null); }
          rr(ctx, 20, -7.5, 4, 15, 1); ctx.fillStyle = M(-0.3); ctx.fill();
          ctx.restore();
        } else { rr(ctx, 20, -4, 26, 8, 2); toKim(ctx, M, -4, 4, den, 1.5); }
        if (w.id === 'v_na1') { ctx.strokeStyle = '#d24'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(8, -13); ctx.lineTo(14, -8); ctx.stroke(); }
        if (a.giat[i] > 0.06) {  // lửa đầu nòng
          quang(ctx, 52, 0, 22, '#ffd36b', 1);
          ctx.fillStyle = '#fff6c8'; ctx.beginPath(); ctx.moveTo(48, -5); ctx.lineTo(66, 0); ctx.lineTo(48, 5); ctx.fill();
        }
        break;
      case 'phao':
        rr(ctx, -6, -13, 25, 26, 6); toKim(ctx, function (k) { return sac('#4a525e', k); }, -13, 13, den, 2);
        rr(ctx, 14, -10, 37, 20, 6);
        if (w.he === 'lua') toKim(ctx, function (k) { return sac('#e08a2e', k); }, -10, 10, den, 2); else toKim(ctx, M, -10, 10, den, 2);
        ctx.fillStyle = 'rgba(0,0,0,0.3)'; ctx.fillRect(22, -10, 4, 20); ctx.fillRect(34, -10, 4, 20);
        rr(ctx, 47, -12, 8, 24, 2); toKim(ctx, function (k) { return sac('#353b45', k); }, -12, 12, den, 1.5);
        if (a.giat[i] > 0.12) quang(ctx, 60, 0, 34, '#ffb347', 1);
        break;
      case 'lua':
        ctx.beginPath(); ctx.arc(1, 7, 10, 0, 7); toKim(ctx, function (k) { return sac('#d6402f', k); }, -3, 17, '#4a120c', 2);
        ctx.fillStyle = '#fff'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('!', 1, 10);
        rr(ctx, 6, -5, 29, 10, 3); toKim(ctx, M, -5, 5, den, 2);
        ctx.beginPath(); ctx.moveTo(34, -7); ctx.lineTo(43, -10); ctx.lineTo(43, 10); ctx.lineTo(34, 7); ctx.closePath(); toKim(ctx, function (k) { return sac('#3a404b', k); }, -10, 10, den, 1.5);
        if (a.phun[i] > 0) veLuaPhun(ctx, 45, 0, w.tam * 0.92, T);
        else { quang(ctx, 45, 0, 9, '#4fb4ff', 0.9); }
        break;
      case 'tesla':
        rr(ctx, -2, -7, 19, 14, 3); toKim(ctx, function (k) { return sac('#4a525e', k); }, -7, 7, den, 2);
        for (var c = 0; c < 4; c++) { ctx.beginPath(); ctx.ellipse(21 + c * 6, 0, 3.2, 10, 0, 0, 7); toKim(ctx, function (k) { return sac('#c27a3a', k); }, -10, 10, '#5a3210', 1.5); }
        var gt = ctx.createRadialGradient(44, -3, 1, 46, 0, 9);
        gt.addColorStop(0, '#ffffff'); gt.addColorStop(0.5, '#bff3ff'); gt.addColorStop(1, '#1aa3d9');
        ctx.beginPath(); ctx.arc(46, 0, 9, 0, 7); ctx.fillStyle = gt; ctx.fill();
        quang(ctx, 46, 0, 28, heMau, 0.6 + Math.sin(T * 25) * 0.2);
        // tia điện nhỏ quanh cầu
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = '#dff9ff'; ctx.lineWidth = 1.5;
        for (var q = 0; q < 2; q++) {
          var gq = T * 9 + q * 3.1;
          ctx.beginPath(); ctx.moveTo(46 + Math.cos(gq) * 9, Math.sin(gq) * 9);
          ctx.lineTo(46 + Math.cos(gq + 0.3) * 15, Math.sin(gq + 0.3) * 15 + (q ? 3 : -3));
          ctx.lineTo(46 + Math.cos(gq + 0.5) * 20, Math.sin(gq + 0.5) * 20); ctx.stroke();
        }
        ctx.restore();
        break;
      case 'laser':
        rr(ctx, -4, -9, 23, 18, 4); toKim(ctx, function (k) { return sac('#353c49', k); }, -9, 9, den, 2);
        rr(ctx, 16, -5.5, 41, 11, 3); toKim(ctx, M, -5.5, 5.5, den, 2);
        ctx.fillStyle = heMau; ctx.fillRect(22, -1.5, 30, 3);
        var nap = a.nap[i] > 0 ? 1 : 0;
        ctx.beginPath(); ctx.arc(59, 0, 5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
        quang(ctx, 59, 0, 14 + nap * (22 + Math.sin(T * 40) * 6), heMau, 0.9);
        break;
      case 'tenlua':
        rr(ctx, -4, -15, 42, 30, 6); toKim(ctx, function (k) { return sac(w.he === 'dien' ? '#2f6fa3' : '#8c3322', k); }, -15, 15, den, 2.5);
        ctx.fillStyle = '#ffd23f'; ctx.fillRect(2, -15, 6, 30);
        ctx.fillStyle = '#151a24'; ctx.fillRect(4, -15, 2, 30);
        [[31, -7], [31, 7], [21, -7], [21, 7]].forEach(function (p) {
          ctx.beginPath(); ctx.arc(p[0], p[1], 4.2, 0, 7); ctx.fillStyle = '#0c0f14'; ctx.fill();
          ctx.beginPath(); ctx.arc(p[0] + 1, p[1], 2.2, 0, 7); ctx.fillStyle = '#e74c3c'; ctx.fill();
        });
        break;
    }
  }

  function veLuaPhun(ctx, x, y, dai, T) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (var k = 0; k < 18; k++) {
      var t = ((T * 3.2 + k / 18) % 1);
      var px = x + t * dai, rr2 = 4 + t * 20;
      var py = y + Math.sin(k * 7.3 + T * 20) * t * 12 - t * t * 10;
      ctx.globalAlpha = (1 - t) * 0.7;
      var g = ctx.createRadialGradient(px, py, 0, px, py, rr2);
      g.addColorStop(0, t < 0.25 ? '#ffffff' : '#ffe27a');
      g.addColorStop(0.5, t < 0.5 ? '#ffa020' : '#ff5a1c');
      g.addColorStop(1, 'rgba(255,60,10,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rr2, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  /* ---------------- Hiệu ứng trạng thái trên robot ---------------- */
  function veTrangThai(ctx, tt, tren, duoi, T) {
    var cy = (tren + duoi) / 2 - 6;
    if (tt.khien > 0) {
      ctx.beginPath(); ctx.ellipse(0, cy - 10, 64, 84, 0, 0, 7);
      ctx.fillStyle = 'rgba(90,200,255,0.18)'; ctx.fill();
      ctx.strokeStyle = 'rgba(140,230,255,' + (0.6 + Math.sin(T * 12) * 0.3) + ')'; ctx.lineWidth = 3; ctx.stroke();
    }
    if (tt.lachan > 0) {
      ctx.beginPath(); ctx.ellipse(0, cy - 10, 68, 88, 0, 0, 7);
      ctx.fillStyle = 'rgba(255,215,80,0.22)'; ctx.fill();
      ctx.strokeStyle = '#ffd54a'; ctx.lineWidth = 4; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -T * 40; ctx.stroke(); ctx.setLineDash([]);
    }
    if (tt.gai > 0) {
      ctx.strokeStyle = '#c8ced6'; ctx.lineWidth = 3;
      for (var k = 0; k < 10; k++) {
        var g = k / 10 * Math.PI * 2 + T;
        ctx.beginPath(); ctx.moveTo(Math.cos(g) * 50, cy + Math.sin(g) * 62); ctx.lineTo(Math.cos(g) * 64, cy + Math.sin(g) * 78); ctx.stroke();
      }
    }
    if (tt.quaTai > 0) {
      ctx.beginPath(); ctx.ellipse(0, cy, 56 + Math.sin(T * 20) * 4, 76, 0, 0, 7);
      ctx.strokeStyle = 'rgba(255,60,60,0.7)'; ctx.lineWidth = 5; ctx.stroke();
    }
    if (tt.tangToc > 0) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineWidth = 3;
      for (var j = 0; j < 4; j++) { var yy = cy - 40 + j * 22, o = ((T * 200 + j * 37) % 40); ctx.beginPath(); ctx.moveTo(-60 - o, yy); ctx.lineTo(-40 - o, yy); ctx.stroke(); }
    }
    if (tt.chay.t > 0) {
      for (var f = 0; f < 5; f++) {
        var fx = -24 + f * 12, ph = (T * 3 + f * 0.37) % 1;
        ctx.globalAlpha = 1 - ph;
        ctx.fillStyle = ph < 0.4 ? '#ffd23f' : '#ff5a1f';
        ctx.beginPath(); ctx.arc(fx, tren + 10 - ph * 34, 6 * (1 - ph) + 2, 0, 7); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (tt.choang > 0) {
      for (var s = 0; s < 3; s++) {
        var g3 = T * 5 + s * 2.09;
        veSao(ctx, Math.cos(g3) * 26, tren - 50 + Math.sin(g3) * 7, 7, '#ffe14a');
      }
    }
    if (tt.biKhoi > 0) {
      for (var m = 0; m < 6; m++) {
        var gm = T * 1.5 + m;
        ctx.fillStyle = 'rgba(160,165,175,0.55)';
        ctx.beginPath(); ctx.arc(Math.cos(gm) * 24, tren - 18 + Math.sin(gm * 1.3) * 10, 16, 0, 7); ctx.fill();
      }
    }
    if (tt.napPhao > 0) {
      var k2 = 1 - tt.napPhao / CB.ULT.sieupao.nap;
      var g4 = ctx.createRadialGradient(60, cy, 2, 60, cy, 14 + k2 * 30);
      g4.addColorStop(0, '#fff'); g4.addColorStop(0.4, '#ffb020'); g4.addColorStop(1, 'rgba(255,80,20,0)');
      ctx.fillStyle = g4; ctx.beginPath(); ctx.arc(60, cy, 14 + k2 * 30, 0, 7); ctx.fill();
    }
  }

  function veSao(ctx, x, y, r, mau) {
    ctx.beginPath();
    for (var k = 0; k < 10; k++) {
      var g = -Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? r * 0.45 : r;
      ctx.lineTo(x + Math.cos(g) * rr2, y + Math.sin(g) * rr2);
    }
    ctx.closePath(); ctx.fillStyle = mau; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  }
  RDT.veSao = veSao;

  /* Bệ xoay trưng bày robot trong menu (xưởng, màn chào, trước trận) */
  RDT.veBe = function (ctx, x, y, s, T, mau) {
    ctx.save(); ctx.translate(x, y);
    // cột đèn chiếu từ trên xuống
    var gc = ctx.createLinearGradient(0, -190 * s, 0, 0);
    gc.addColorStop(0, 'rgba(255,255,255,0)'); gc.addColorStop(1, 'rgba(180,220,255,0.22)');
    ctx.fillStyle = gc; ctx.beginPath(); ctx.moveTo(-30 * s, -190 * s); ctx.lineTo(30 * s, -190 * s); ctx.lineTo(72 * s, 0); ctx.lineTo(-72 * s, 0); ctx.closePath(); ctx.fill();
    // bệ
    ctx.scale(1, 0.26);
    var gb = ctx.createLinearGradient(0, -70 * s, 0, 70 * s); gb.addColorStop(0, '#5a6a9a'); gb.addColorStop(1, '#1b2340');
    ctx.beginPath(); ctx.arc(0, 26 * s, 70 * s, 0, 7); ctx.fillStyle = '#121830'; ctx.fill();
    ctx.beginPath(); ctx.arc(0, 0, 70 * s, 0, 7); ctx.fillStyle = gb; ctx.fill();
    ctx.lineWidth = 6 * s; ctx.strokeStyle = mau || '#3cc8ff';
    ctx.setLineDash([22 * s, 14 * s]); ctx.lineDashOffset = -T * 40 * s; ctx.stroke(); ctx.setLineDash([]);
    ctx.globalCompositeOperation = 'lighter';
    var gq = ctx.createRadialGradient(0, 0, 10 * s, 0, 0, 80 * s); gq.addColorStop(0, 'rgba(60,200,255,0.35)'); gq.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gq; ctx.beginPath(); ctx.arc(0, 0, 80 * s, 0, 7); ctx.fill();
    ctx.restore();
  };

  /* =====================================================================
     VẼ TRẬN ĐẤU
     ===================================================================== */
  RDT.VeTran = function (giai) {
    this.giai = giai;           // số thứ tự giải (0..4) để chọn nền; 5 = leo hạng
    this.hat = [];              // hạt hiệu ứng (toạ độ thế giới)
    this.chu = [];              // chữ bay
    this.tiaSet = [];           // tia sét / laser đang hiện
    this.bangUlt = null;        // băng rôn tuyệt chiêu
    this.rung = 0;              // rung màn hình
    this.camX = 500; this.camW = 700;
    this.T = 0;
    this.manhVo = [];           // mảnh vỡ khi robot nổ
    this.henGio = [];           // hiệu ứng hẹn giờ (chuỗi nổ)
    this.choang = 0; this.flash = 0; this.toiNen = 0; this.dungHinh = 0;
  };
  var V = RDT.VeTran.prototype;

  // Nhận sự kiện từ trận đấu → tạo hiệu ứng
  // Loại hạt: tia (vệt sáng), vong (vòng sóng), loe (chớp sáng), lua (cầu lửa), khoi (khói), bui (bụi), cong (dấu +)
  V.themHat = function (o) { if (this.hat.length < 420) this.hat.push(o); };
  V.tiaLua = function (x, y, n, mau, toc, nang) {
    for (var k = 0; k < n; k++) {
      var g = Math.random() * Math.PI * 2, v = toc * (0.4 + Math.random() * 0.8);
      this.themHat({ x: x, y: y, vx: Math.cos(g) * v, vy: Math.sin(g) * v + 80, t: 0.3 + Math.random() * 0.25, max: 0.55, mau: k % 3 ? mau : '#ffffff', r: 2 + Math.random() * 1.5, loai: 'tia', nang: nang === undefined ? 900 : nang });
    }
  };
  V.suKien = function (e, tran) {
    var rnd = Math.random;
    switch (e.loai) {
      case 'trung': {
        var heM = RDT.HE[e.he].mau;
        var mau = e.crit ? '#ffe14a' : e.ben === 0 ? '#ff7b7b' : '#ffffff';
        var nd = Math.max(1, Math.round(e.d));
        var hx = e.x + (rnd() - 0.5) * 24, hy = 70 + rnd() * 40;
        // đòn nhỏ liên tục (lửa, cưa) gộp thành một con số lớn dần
        var gop = !e.crit && !e.ult && this.chu.find(function (c) { return c.gop && c.ben === e.ben && c.max - c.t < 0.35; });
        if (gop) { gop.so += e.d; gop.txt = String(Math.round(gop.so)); gop.t = gop.max; gop.co = Math.min(30, 20 + gop.so / Math.max(1, e.d) * 0.4); gop.nayT = 0.12; }
        else this.chu.push({ x: e.x + (rnd() - 0.5) * 40, y: 150 + rnd() * 24, vx: (rnd() - 0.5) * 60, t: 1, max: 1, txt: String(nd), so: e.d, mau: mau, co: e.crit ? 34 : e.ult ? 32 : 22, crit: e.crit, gop: !e.crit && !e.ult, ben: e.ben, nayT: 0.15 });
        if (e.nhan > 1 && rnd() < 0.35) this.chu.push({ x: e.x, y: 200, vx: 0, t: 0.8, max: 0.8, txt: 'Khắc hệ!', mau: heM, co: 16 });
        this.themHat({ x: hx, y: hy, vx: 0, vy: 0, t: 0.12, max: 0.12, mau: heM, r: e.crit || e.ult ? 70 : 34, loai: 'loe' });
        this.tiaLua(hx, hy, e.ult ? 16 : e.crit ? 12 : 5, heM, e.crit || e.ult ? 420 : 260);
        if (e.crit || e.ult) {
          this.themHat({ x: hx, y: hy, vx: 0, vy: 0, t: 0.35, max: 0.35, mau: e.crit ? '#ffe14a' : heM, r: 90, loai: 'vong' });
          this.rung = Math.max(this.rung, e.ult ? 0.35 : 0.18);
          this.choang = Math.max(this.choang, e.ult ? 0.18 : 0.1);
          this.dungHinh = e.crit ? 0.06 : 0.04;
        }
        break;
      }
      case 'ne':
        this.chu.push({ x: e.x, y: 170, vx: 0, t: 0.7, max: 0.7, txt: 'Né!', mau: '#9be7ff', co: 22 });
        for (var b = 0; b < 3; b++) this.themHat({ x: e.x - 30 + b * 30, y: 8, vx: (rnd() - 0.5) * 40, vy: 30, t: 0.5, max: 0.5, mau: '#c9b79a', r: 10, loai: 'bui' });
        break;
      case 'chan':
        this.chu.push({ x: e.x, y: 170, vx: 0, t: 0.5, max: 0.5, txt: '🛡️', mau: '#ffd54a', co: 24 });
        this.themHat({ x: e.x, y: 90, vx: 0, vy: 0, t: 0.25, max: 0.25, mau: '#ffd54a', r: 70, loai: 'vong' });
        break;
      case 'choang':
        this.chu.push({ x: e.x, y: 200, vx: 0, t: 0.8, max: 0.8, txt: 'Choáng!', mau: '#ffe14a', co: 20 });
        break;
      case 'cham': {
        var cx = e.x + (e.ben === 0 ? 34 : -34), cy = 80 + rnd() * 20;
        this.themHat({ x: cx, y: cy, vx: 0, vy: 0, t: 0.1, max: 0.1, mau: '#fff2c0', r: 50, loai: 'loe' });
        this.themHat({ x: cx, y: cy, vx: 0, vy: 0, t: 0.22, max: 0.22, mau: '#ffffff', r: 55, loai: 'vong' });
        this.tiaLua(cx, cy, 10, '#ffd36b', 380);
        if (e.kieu === 'bua') { this.rung = Math.max(this.rung, 0.14); for (var d = 0; d < 4; d++) this.themHat({ x: cx + (rnd() - 0.5) * 60, y: 6, vx: (rnd() - 0.5) * 120, vy: 40 + rnd() * 40, t: 0.6, max: 0.6, mau: '#bfae90', r: 12, loai: 'bui' }); }
        break;
      }
      case 'no': {
        var lon = e.lon, nho = e.nho;
        if (nho) { this.themHat({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.08, max: 0.08, mau: '#ffe27a', r: 22, loai: 'loe' }); this.tiaLua(e.x, e.y, 3, '#ffd36b', 200); break; }
        this.themHat({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.16, max: 0.16, mau: '#fff4c8', r: lon ? 130 : 80, loai: 'loe' });
        this.themHat({ x: e.x, y: e.y, vx: 0, vy: 0, t: 0.4, max: 0.4, mau: '#ffb347', r: lon ? 150 : 90, loai: 'vong' });
        for (var j = 0; j < (lon ? 14 : 8); j++) {
          var g = rnd() * Math.PI * 2, v = 40 + rnd() * (lon ? 180 : 110);
          this.themHat({ x: e.x, y: e.y, vx: Math.cos(g) * v, vy: Math.sin(g) * v + 50, t: 0.5 + rnd() * 0.3, max: 0.8, mau: '#ff9a2a', r: (lon ? 18 : 12) + rnd() * 10, loai: 'lua' });
        }
        this.tiaLua(e.x, e.y, lon ? 14 : 7, '#ffcf5a', lon ? 520 : 360);
        for (var m = 0; m < (lon ? 7 : 4); m++) this.themHat({ x: e.x + (rnd() - 0.5) * 40, y: e.y + rnd() * 20, vx: (rnd() - 0.5) * 70, vy: 30 + rnd() * 50, t: 1.4, max: 1.4, mau: '#6d6d74', r: 14 + rnd() * 10, loai: 'khoi' });
        if (e.y < 40) for (var q = 0; q < 4; q++) this.themHat({ x: e.x + (rnd() - 0.5) * 50, y: 6, vx: (rnd() - 0.5) * 160, vy: 30, t: 0.7, max: 0.7, mau: '#bfae90', r: 14, loai: 'bui' });
        this.rung = Math.max(this.rung, lon ? 0.25 : 0.1);
        break;
      }
      case 'set':
        this.tiaSet.push({ x1: e.x1, x2: e.x2, y: 80, t: 0.2, max: 0.2, mau: '#bff3ff', rong: 3, kieu: 'set', hat: Math.random() * 1000 });
        this.themHat({ x: e.x2, y: 80, vx: 0, vy: 0, t: 0.12, max: 0.12, mau: '#3cc8ff', r: 50, loai: 'loe' });
        break;
      case 'tia':
        this.tiaSet.push({ x1: e.x1, x2: e.x2, y: e.y, t: e.lon ? 0.7 : 0.24, max: e.lon ? 0.7 : 0.24, mau: RDT.HE[e.he].mau, rong: e.lon ? 30 : 8, kieu: 'tia' });
        this.themHat({ x: e.x2, y: e.y, vx: 0, vy: 0, t: e.lon ? 0.5 : 0.15, max: e.lon ? 0.5 : 0.15, mau: RDT.HE[e.he].mau, r: e.lon ? 120 : 45, loai: 'loe' });
        if (e.lon) { this.rung = 0.55; this.choang = 0.25; this.tiaLua(e.x2, e.y, 24, '#ffcf5a', 600); }
        break;
      case 'emp':
        for (var r2 = 0; r2 < 3; r2++) this.themHat({ x: e.x, y: 80, vx: 0, vy: 0, t: 0.45 + r2 * 0.12, max: 0.45 + r2 * 0.12, mau: '#7fe7ff', r: 160 + r2 * 60, loai: 'vong' });
        this.themHat({ x: e.x, y: 80, vx: 0, vy: 0, t: 0.25, max: 0.25, mau: '#bff3ff', r: 160, loai: 'loe' });
        this.tiaLua(e.x, 80, 24, '#7fe7ff', 520, 200);
        this.rung = 0.35; this.choang = 0.2;
        break;
      case 'hoi':
        this.chu.push({ x: e.x, y: 180, vx: 0, t: 1, max: 1, txt: '+' + Math.round(e.d), mau: '#5dff8a', co: 26 });
        for (var h = 0; h < 14; h++) this.themHat({ x: e.x + (rnd() - 0.5) * 80, y: 10 + rnd() * 100, vx: 0, vy: 50 + rnd() * 70, t: 1, max: 1, mau: '#5dff8a', r: 5, loai: 'cong' });
        this.themHat({ x: e.x, y: 70, vx: 0, vy: 0, t: 0.5, max: 0.5, mau: '#5dff8a', r: 90, loai: 'vong' });
        break;
      case 'ult': {
        var r3 = tran.r[e.ben];
        this.bangUlt = { ten: RDT.ULT_TEN[e.ult][0], ben: e.ben, t: 1.5, max: 1.5, mau: r3.cs.mau, he: r3.cs.he, cs: r3.cs };
        this.toiNen = 0.9;
        this.zoomUlt = { ben: e.ben, t: 0.9, max: 0.9 };
        for (var u = 0; u < 3; u++) this.themHat({ x: e.x, y: 80, vx: 0, vy: 0, t: 0.4 + u * 0.15, max: 0.4 + u * 0.15, mau: RDT.HE[r3.cs.he].mau, r: 100 + u * 40, loai: 'vong' });
        break;
      }
      case 'pk': {
        var tenPK = RDT.PK_NGAN[e.kieu] + '!';
        this.chu.push({ x: e.x, y: 215, vx: 0, t: 0.9, max: 0.9, txt: tenPK, mau: '#ffffff', co: 18 });
        this.themHat({ x: e.x, y: 80, vx: 0, vy: 0, t: 0.3, max: 0.3, mau: '#ffffff', r: 80, loai: 'vong' });
        if (e.kieu === 'khoi') for (var k2 = 0; k2 < 10; k2++) this.themHat({ x: tran.r[1 - e.ben].x + (rnd() - 0.5) * 80, y: 60 + rnd() * 80, vx: (rnd() - 0.5) * 50, vy: 10, t: 2.5, max: 2.5, mau: '#9aa0aa', r: 22, loai: 'khoi' });
        if (e.kieu === 'phanluc') for (var k3 = 0; k3 < 8; k3++) this.themHat({ x: e.x, y: 20 + rnd() * 40, vx: (rnd() - 0.5) * 200, vy: 20, t: 0.6, max: 0.6, mau: '#ff9a2a', r: 12, loai: 'lua' });
        break;
      }
      case 'chet': {
        var rc = tran.r[e.ben];
        this.rung = 0.8; this.choang = 0.5; this.flash = 0.25;
        for (var dd = 0; dd < 30; dd++) {
          var gg = rnd() * Math.PI;
          this.manhVo.push({ x: e.x + (rnd() - 0.5) * 40, y: 40 + rnd() * 80, vx: Math.cos(gg) * (100 + rnd() * 340), vy: Math.sin(gg) * (220 + rnd() * 340), q: rnd() * 6, vq: (rnd() - 0.5) * 20, kieu: dd % 3, mau: dd % 2 ? rc.cs.mau : '#8a96a6', r: 4 + rnd() * 8 });
        }
        var self = this;
        [[0, 70, 0], [-30, 120, 0.12], [35, 40, 0.22], [0, 100, 0.35]].forEach(function (p) {
          self.henGio.push({ t: p[2], fn: function () { self.suKien({ loai: 'no', x: e.x + p[0], y: p[1], lon: true, he: 'lua' }, tran); } });
        });
        this.themHat({ x: e.x, y: 60, vx: 0, vy: 0, t: 0.7, max: 0.7, mau: '#ffffff', r: 320, loai: 'vong' });
        break;
      }
    }
  };

  V.capNhat = function (dt) {
    this.T += dt;
    this.rung = Math.max(0, this.rung - dt);
    this.choang = Math.max(0, (this.choang || 0) - dt);
    this.flash = Math.max(0, (this.flash || 0) - dt);
    this.toiNen = Math.max(0, (this.toiNen || 0) - dt);
    if (this.zoomUlt) { this.zoomUlt.t -= dt; if (this.zoomUlt.t <= 0) this.zoomUlt = null; }
    this.henGio = (this.henGio || []).filter(function (h) { h.t -= dt; if (h.t <= 0) { h.fn(); return false; } return true; });
    this.hat = this.hat.filter(function (p) {
      p.t -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.loai === 'tia') { p.vy -= (p.nang || 900) * dt; if (p.y < 0) p.t = 0; }
      if (p.loai === 'lua') { p.vx *= 0.9; p.vy = p.vy * 0.9 + 40 * dt; }
      if (p.loai === 'khoi') { p.r += 18 * dt; p.vx *= 0.97; }
      if (p.loai === 'bui') { p.r += 30 * dt; p.vx *= 0.92; p.vy *= 0.9; }
      return p.t > 0;
    });
    this.chu = this.chu.filter(function (c) { c.t -= dt; c.y += 50 * dt; c.x += (c.vx || 0) * dt; c.nayT = Math.max(0, (c.nayT || 0) - dt); return c.t > 0; });
    this.tiaSet = this.tiaSet.filter(function (s) { s.t -= dt; return s.t > 0; });
    if (this.bangUlt) { this.bangUlt.t -= dt; if (this.bangUlt.t <= 0) this.bangUlt = null; }
    this.manhVo.forEach(function (m) {
      if (m.y > 4 || m.vy > 0) { m.vy -= 900 * dt; m.x += m.vx * dt; m.y += m.vy * dt; m.q += m.vq * dt; }
      if (m.y < 4) { m.y = 4; m.vy = -m.vy * 0.3; m.vx *= 0.6; m.vq *= 0.6; if (Math.abs(m.vy) < 30) m.vy = 0; }
    });
  };

  /* Vẽ hạt hiệu ứng: khói & bụi vẽ thường, còn lại cộng sáng */
  V.veHat = function (ctx, sx, sy, s) {
    var ds = this.hat, i, p, k;
    for (i = 0; i < ds.length; i++) {
      p = ds[i]; if (p.loai !== 'khoi' && p.loai !== 'bui') continue;
      k = p.t / p.max;
      ctx.globalAlpha = (p.loai === 'khoi' ? 0.45 : 0.5) * Math.min(1, k * 1.5);
      var g = ctx.createRadialGradient(sx(p.x), sy(p.y), 0, sx(p.x), sy(p.y), p.r * s);
      g.addColorStop(0, p.mau); g.addColorStop(1, 'rgba(120,120,130,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(sx(p.x), sy(p.y), p.r * s, 0, 7); ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    for (i = 0; i < ds.length; i++) {
      p = ds[i]; k = p.t / p.max;
      var x = sx(p.x), y = sy(p.y);
      if (p.loai === 'tia') {
        ctx.globalAlpha = Math.min(1, k * 2);
        ctx.strokeStyle = p.mau; ctx.lineWidth = p.r * s;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - p.vx * 0.035 * s, y + p.vy * 0.035 * s); ctx.stroke();
      } else if (p.loai === 'vong') {
        ctx.globalAlpha = k * 0.8;
        ctx.strokeStyle = p.mau; ctx.lineWidth = Math.max(1, 10 * k * s);
        ctx.beginPath(); ctx.arc(x, y, Math.max(1, p.r * s * (1 - k * 0.85)), 0, 7); ctx.stroke();
      } else if (p.loai === 'loe') {
        ctx.globalAlpha = k;
        RDT.quang(ctx, x, y, p.r * s, p.mau, 1);
        RDT.quang(ctx, x, y, p.r * s * 0.4, '#ffffff', 1);
      } else if (p.loai === 'lua') {
        ctx.globalAlpha = Math.min(1, k * 1.4);
        var rr2 = p.r * s * (0.5 + k * 0.7);
        var g2 = ctx.createRadialGradient(x, y, 0, x, y, rr2);
        g2.addColorStop(0, k > 0.6 ? '#fff6d0' : '#ffcf5a'); g2.addColorStop(0.45, p.mau); g2.addColorStop(1, 'rgba(255,60,0,0)');
        ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(x, y, rr2, 0, 7); ctx.fill();
      } else if (p.loai === 'cong') {
        ctx.globalAlpha = k; ctx.fillStyle = p.mau;
        var c = p.r * s; ctx.fillRect(x - c, y - c * 0.3, c * 2, c * 0.6); ctx.fillRect(x - c * 0.3, y - c, c * 0.6, c * 2);
      }
    }
    ctx.restore();
    ctx.globalAlpha = 1;
  };

  /* ---------------- Nền đấu trường theo giải ----------------
     Phần tĩnh (trời, cảnh xa) vẽ một lần vào canvas đệm rồi dán lại mỗi khung hình;
     phần động (mây, khán giả, tuyết, sao lấp lánh) vẽ trực tiếp. */
  function sao5(ctx, x, y, r) { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); }
  function nui(ctx, W, day, cao, mau, hat, so) {
    ctx.fillStyle = mau; ctx.beginPath(); ctx.moveTo(0, day);
    for (var m = 0; m <= so; m++) {
      var x = m * W / so, h = cao * (0.55 + 0.45 * Math.abs(Math.sin(m * 2.3 + hat)));
      ctx.lineTo(x - W / so / 2, day - h * 0.6); ctx.lineTo(x, day - h);
    }
    ctx.lineTo(W, day); ctx.closePath(); ctx.fill();
  }

  V.veNenTinh = function (ctx, W, H, sanY) {
    var loai = this.giai;
    var gi = RDT.GIAI[Math.min(4, loai)];
    var tr = function (stops) {
      var g = ctx.createLinearGradient(0, 0, 0, sanY);
      stops.forEach(function (c, i) { g.addColorStop(i / (stops.length - 1), c); });
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, sanY + 2);
    };
    var mt = function (x, y, r, loi, ngoai) {   // mặt trời / đèn có quầng
      var g = ctx.createRadialGradient(x, y, 0, x, y, r * 5);
      g.addColorStop(0, ngoai); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(x - r * 5, y - r * 5, r * 10, r * 10);
      ctx.fillStyle = loi; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
    };
    if (loai === 0) {
      // Sân sau: trời xanh nắng, đồi, cây, nhà, hàng rào
      tr(['#3fa7f0', '#8fd3ff', '#dff3ff']);
      mt(W * 0.82, sanY * 0.22, 34, '#fffbe0', 'rgba(255,245,190,0.55)');
      nui(ctx, W, sanY - 60, 150, '#9fd08a', 1, 4);
      nui(ctx, W, sanY - 40, 100, '#7fbf63', 3, 6);
      for (var h = 0; h < 7; h++) {
        var hx = (h + 0.2) * W / 6 - 40, hw = 110, hh = 100 + (h % 3) * 14, ny = sanY - 34;
        // cây
        if (h % 2) {
          ctx.fillStyle = '#7a4d2a'; ctx.fillRect(hx - 36, ny - 60, 10, 60);
          [[-31, -78, 30], [-48, -62, 22], [-14, -60, 22]].forEach(function (c) { var g = ctx.createRadialGradient(hx + c[0] - 8, ny + c[1] - 10, 2, hx + c[0], ny + c[1], c[2]); g.addColorStop(0, '#8fdc5a'); g.addColorStop(1, '#3f8f2f'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(hx + c[0], ny + c[1], c[2], 0, 7); ctx.fill(); });
        }
        var mauNha = ['#f2c27b', '#ee9a6c', '#f6dd94', '#c9a3e6'][h % 4];
        var gn = ctx.createLinearGradient(hx, 0, hx + hw, 0); gn.addColorStop(0, mauNha); gn.addColorStop(1, sac(mauNha, -0.18));
        ctx.fillStyle = gn; ctx.fillRect(hx, ny - hh, hw, hh);
        ctx.fillStyle = '#b5452e'; ctx.beginPath(); ctx.moveTo(hx - 14, ny - hh); ctx.lineTo(hx + hw / 2, ny - hh - 52); ctx.lineTo(hx + hw + 14, ny - hh); ctx.fill();
        ctx.fillStyle = '#8f3020'; ctx.beginPath(); ctx.moveTo(hx + hw / 2, ny - hh - 52); ctx.lineTo(hx + hw + 14, ny - hh); ctx.lineTo(hx + hw / 2, ny - hh); ctx.fill();
        ctx.fillStyle = '#6e4630'; ctx.fillRect(hx + hw * 0.7, ny - hh - 46, 12, 22);
        ctx.fillStyle = '#5a3a26'; ctx.fillRect(hx + 14, ny - 44, 24, 44);
        [[52, -78], [80, -78]].forEach(function (w) {
          ctx.fillStyle = '#fff'; ctx.fillRect(hx + w[0] - 2, ny + w[1] - 2, 26, 26);
          var gw = ctx.createLinearGradient(0, ny + w[1], 0, ny + w[1] + 22); gw.addColorStop(0, '#bfe9ff'); gw.addColorStop(1, '#5fb0e8');
          ctx.fillStyle = gw; ctx.fillRect(hx + w[0], ny + w[1], 22, 22);
        });
      }
      // hàng rào gỗ có bóng
      for (var f = 0; f < W + 30; f += 28) {
        var gf = ctx.createLinearGradient(f, 0, f + 18, 0); gf.addColorStop(0, '#e2bd84'); gf.addColorStop(1, '#b88a52');
        ctx.fillStyle = gf; ctx.beginPath(); ctx.moveTo(f, sanY); ctx.lineTo(f, sanY - 50); ctx.lineTo(f + 9, sanY - 58); ctx.lineTo(f + 18, sanY - 50); ctx.lineTo(f + 18, sanY); ctx.fill();
      }
      ctx.fillStyle = '#a77a45'; ctx.fillRect(0, sanY - 42, W, 7); ctx.fillRect(0, sanY - 20, W, 7);
    } else if (loai === 1) {
      // Thành phố lúc hoàng hôn
      tr(['#2b2a5e', '#a8507a', '#ff9a5a', '#ffd49a']);
      mt(W * 0.5, sanY * 0.78, 60, '#fff2c0', 'rgba(255,190,120,0.5)');
      for (var lop = 0; lop < 2; lop++) {
        for (var b = -1; b < W / 90 + 1; b++) {
          var bw = 70 + ((b * 37 + lop * 13) % 5) * 12, bh = (lop ? 120 : 200) + ((b * 53 + lop * 7) % 7) * (lop ? 22 : 30);
          var bx = b * (lop ? 110 : 95) + (lop ? 40 : 0);
          var top = sanY - bh;
          ctx.fillStyle = lop ? '#3a2f55' : '#5a4775';
          ctx.fillRect(bx, top, bw, bh);
          if (!lop) { ctx.fillStyle = 'rgba(255,170,120,0.25)'; ctx.fillRect(bx + bw - 10, top, 10, bh); }
          for (var wy = top + 12; wy < sanY - 16; wy += 20) for (var wx = bx + 8; wx < bx + bw - 10; wx += 16) {
            var sangDen = ((wx * 13 + wy * 7 + lop) % 9) > 4;
            ctx.fillStyle = sangDen ? (lop ? '#ffd98a' : '#ffe9a8') : 'rgba(0,0,0,0.25)';
            ctx.fillRect(wx, wy, 8, 11);
          }
          if (b % 3 === 0 && !lop) { ctx.fillStyle = '#ff4f7a'; ctx.fillRect(bx + 10, top - 26, bw - 20, 18); ctx.fillStyle = '#fff'; ctx.font = '900 12px system-ui'; ctx.textAlign = 'center'; ctx.fillText('ROBOT', bx + bw / 2, top - 13); }
        }
      }
      // cột đèn đường
      for (var dl = 60; dl < W; dl += 260) {
        ctx.fillStyle = '#2b2f3a'; ctx.fillRect(dl, sanY - 150, 6, 150); ctx.fillRect(dl, sanY - 150, 34, 5);
        var g5 = ctx.createRadialGradient(dl + 32, sanY - 140, 0, dl + 32, sanY - 140, 60); g5.addColorStop(0, 'rgba(255,230,150,0.9)'); g5.addColorStop(1, 'rgba(255,200,100,0)');
        ctx.fillStyle = g5; ctx.fillRect(dl - 30, sanY - 200, 124, 124);
      }
    } else if (loai === 2) {
      // Sân vận động ban đêm
      tr(['#0b1230', '#1d2f66', '#35508f']);
      ctx.fillStyle = 'rgba(255,255,255,0.7)';
      for (var st = 0; st < 50; st++) sao5(ctx, (st * 137) % W, (st * 59) % (sanY * 0.4), 1.2);
      // khán đài nhiều tầng
      var kd = sanY - 190;
      var gk = ctx.createLinearGradient(0, kd, 0, sanY); gk.addColorStop(0, '#1b2236'); gk.addColorStop(1, '#2f3a56');
      ctx.fillStyle = gk; ctx.fillRect(0, kd, W, 190);
      ctx.fillStyle = '#111626'; ctx.fillRect(0, kd - 14, W, 14);
      // bảng LED
      var gl = ctx.createLinearGradient(0, sanY - 34, 0, sanY - 4); gl.addColorStop(0, '#1a1f2e'); gl.addColorStop(1, '#0d111c');
      ctx.fillStyle = gl; ctx.fillRect(0, sanY - 36, W, 32);
      // cột đèn pha
      [0.1, 0.9].forEach(function (k) {
        var cx = W * k;
        ctx.fillStyle = '#3a4258'; ctx.fillRect(cx - 4, kd - 150, 8, 150);
        ctx.fillStyle = '#4a5370'; ctx.fillRect(cx - 34, kd - 170, 68, 26);
        ctx.fillStyle = '#fffbe6'; for (var d = 0; d < 4; d++) for (var d2 = 0; d2 < 2; d2++) sao5(ctx, cx - 24 + d * 16, kd - 163 + d2 * 12, 5);
        var gp = ctx.createRadialGradient(cx, kd - 157, 0, cx, kd - 157, 140); gp.addColorStop(0, 'rgba(255,255,230,0.7)'); gp.addColorStop(1, 'rgba(255,255,230,0)');
        ctx.fillStyle = gp; ctx.fillRect(cx - 140, kd - 297, 280, 280);
      });
    } else if (loai === 3) {
      // Núi tuyết, cực quang
      tr(['#0d1a3a', '#2a4c8c', '#7fa6e0', '#d8e6ff']);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var c = 0; c < 3; c++) {
        var ga = ctx.createLinearGradient(0, 30 + c * 30, 0, 160 + c * 30);
        ga.addColorStop(0, 'rgba(80,255,180,0)'); ga.addColorStop(0.5, c === 1 ? 'rgba(140,120,255,0.25)' : 'rgba(80,255,180,0.25)'); ga.addColorStop(1, 'rgba(80,255,180,0)');
        ctx.fillStyle = ga; ctx.beginPath(); ctx.moveTo(0, 60 + c * 30);
        for (var ax = 0; ax <= W; ax += 40) ctx.lineTo(ax, 60 + c * 30 + Math.sin(ax * 0.01 + c * 2) * 30);
        for (var ax2 = W; ax2 >= 0; ax2 -= 40) ctx.lineTo(ax2, 150 + c * 30 + Math.sin(ax2 * 0.012 + c) * 30);
        ctx.fill();
      }
      ctx.restore();
      nui(ctx, W, sanY, 300, '#8fa8d6', 0.5, 5);
      ctx.fillStyle = '#ffffff';
      for (var m2 = 0; m2 <= 5; m2++) {
        var mx = m2 * W / 5, mh = 300 * (0.55 + 0.45 * Math.abs(Math.sin(m2 * 2.3 + 0.5)));
        ctx.beginPath(); ctx.moveTo(mx - 36, sanY - mh + 54); ctx.lineTo(mx, sanY - mh); ctx.lineTo(mx + 30, sanY - mh + 48); ctx.lineTo(mx + 10, sanY - mh + 40); ctx.lineTo(mx - 6, sanY - mh + 58); ctx.closePath(); ctx.fill();
      }
      nui(ctx, W, sanY, 150, '#c7d6f0', 2, 8);
      // rừng thông
      for (var p = 0; p < W; p += 34) {
        var ph = 50 + (p * 7 % 30);
        ctx.fillStyle = '#2b5a4f'; ctx.beginPath(); ctx.moveTo(p, sanY - ph); ctx.lineTo(p - 16, sanY); ctx.lineTo(p + 16, sanY); ctx.fill();
        ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(p, sanY - ph); ctx.lineTo(p - 6, sanY - ph + 16); ctx.lineTo(p + 6, sanY - ph + 16); ctx.fill();
      }
    } else if (loai === 4) {
      // Vũ trụ: tinh vân, hành tinh, trạm
      tr(['#05030f', '#140a33', '#2a1658']);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      [[0.25, 0.3, 220, 'rgba(200,60,255,0.35)'], [0.6, 0.2, 260, 'rgba(40,120,255,0.3)'], [0.45, 0.55, 200, 'rgba(255,80,160,0.22)']].forEach(function (n) {
        var g = ctx.createRadialGradient(W * n[0], sanY * n[1], 0, W * n[0], sanY * n[1], n[2]);
        g.addColorStop(0, n[3]); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, sanY);
      });
      ctx.restore();
      ctx.fillStyle = '#fff';
      for (var s2 = 0; s2 < 140; s2++) { ctx.globalAlpha = 0.3 + (s2 % 5) * 0.15; sao5(ctx, (s2 * 131.7) % W, (s2 * 71.3) % sanY, s2 % 9 === 0 ? 1.8 : 0.9); }
      ctx.globalAlpha = 1;
      var px = W * 0.8, py = sanY * 0.32, pr = 64;
      var gp2 = ctx.createRadialGradient(px - 22, py - 22, 6, px, py, pr);
      gp2.addColorStop(0, '#ffe0a8'); gp2.addColorStop(0.6, '#d9784a'); gp2.addColorStop(1, '#5a2318');
      ctx.fillStyle = gp2; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
      ctx.strokeStyle = 'rgba(255,233,192,0.6)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.ellipse(px, py, 104, 20, -0.3, 0, 7); ctx.stroke();
      ctx.fillStyle = '#2c3048'; ctx.fillRect(0, sanY - 80, W, 80);
      for (var pn = 0; pn < W; pn += 120) {
        ctx.fillStyle = '#3b405c'; ctx.fillRect(pn + 4, sanY - 76, 112, 70);
        ctx.fillStyle = '#5ee6ff'; ctx.fillRect(pn + 10, sanY - 70, 40, 4);
        ctx.fillStyle = '#1a1d2c'; ctx.fillRect(pn + 60, sanY - 64, 48, 30);
      }
    } else {
      // Leo hạng: đấu trường neon
      tr(['#0a0618', '#1e0f3d', '#3a1670']);
      ctx.strokeStyle = 'rgba(255,60,200,0.35)'; ctx.lineWidth = 2;
      for (var gx = 0; gx < W; gx += 40) { ctx.beginPath(); ctx.moveTo(gx, sanY - 220); ctx.lineTo(gx, sanY); ctx.stroke(); }
      for (var gy = sanY - 220; gy < sanY; gy += 40) { ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
      var gfade = ctx.createLinearGradient(0, sanY - 230, 0, sanY - 120); gfade.addColorStop(0, '#0a0618'); gfade.addColorStop(1, 'rgba(10,6,24,0)');
      ctx.fillStyle = gfade; ctx.fillRect(0, sanY - 230, W, 110);
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      var gh = ctx.createRadialGradient(W / 2, sanY, 0, W / 2, sanY, W * 0.5); gh.addColorStop(0, 'rgba(255,60,200,0.35)'); gh.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = gh; ctx.fillRect(0, 0, W, sanY); ctx.restore();
    }
  };

  V.veNen = function (ctx, W, H, sanY, kx, s) {
    // phần tĩnh: vẽ vào canvas đệm khi đổi kích thước
    var tl = ctx.getTransform ? ctx.getTransform().a : 1;
    var khoa = W + 'x' + H + 'x' + Math.round(sanY) + 'x' + tl;
    if (!this.dem || this.khoaDem !== khoa) {
      var c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(W * tl)); c.height = Math.max(1, Math.round((sanY + 4) * tl));
      var cx = c.getContext('2d'); cx.setTransform(tl, 0, 0, tl, 0, 0);
      this.veNenTinh(cx, W, H, sanY);
      this.dem = c; this.khoaDem = khoa;
    }
    ctx.drawImage(this.dem, 0, 0, W, sanY + 4);
    // phần động
    var T = this.T, loai = this.giai;
    if (loai === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      for (var c2 = 0; c2 < 4; c2++) {
        var cx2 = ((c2 * 340 + T * 14) % (W + 260)) - 130, cy = 50 + c2 * 22;
        ctx.beginPath(); ctx.arc(cx2, cy, 22, 0, 7); ctx.arc(cx2 + 26, cy - 8, 30, 0, 7); ctx.arc(cx2 + 56, cy, 22, 0, 7); ctx.rect(cx2, cy, 56, 20); ctx.fill();
      }
      // chim
      ctx.strokeStyle = '#33445a'; ctx.lineWidth = 2;
      for (var b = 0; b < 3; b++) { var bx = (T * 40 + b * 70) % (W + 100) - 50, by = 120 + b * 15 + Math.sin(T * 2 + b) * 6, v = Math.sin(T * 10 + b) * 5; ctx.beginPath(); ctx.moveTo(bx - 7, by - v); ctx.lineTo(bx, by); ctx.lineTo(bx + 7, by - v); ctx.stroke(); }
    } else if (loai === 2) {
      // khán giả nhảy, cờ vẫy, flash máy ảnh
      var kd = sanY - 190;
      for (var row = 0; row < 6; row++) for (var p = (row % 2) * 9; p < W; p += 18) {
        var nhay = Math.sin(T * 7 + p * 0.21 + row * 1.7) > 0.75 ? -5 : 0;
        ctx.fillStyle = ['#e74c3c', '#f1c40f', '#3498db', '#ecf0f1', '#2ecc71', '#ff7eb6'][((p / 9 | 0) + row * 2) % 6];
        ctx.beginPath(); ctx.arc(p, kd + 16 + row * 26 + nhay, 7, 0, 7); ctx.fill();
        ctx.fillRect(p - 6, kd + 22 + row * 26 + nhay, 12, 10);
      }
      for (var fl = 0; fl < 3; fl++) { var fx = ((fl * 977 + Math.floor(T * 3) * 431) % W); if (Math.sin(T * 13 + fl * 5) > 0.92) RDT.quang(ctx, fx, kd + 30 + fl * 40, 26, '#ffffff', 0.9); }
      // chữ chạy trên bảng LED
      ctx.save(); ctx.beginPath(); ctx.rect(0, sanY - 36, W, 32); ctx.clip();
      ctx.font = '900 20px system-ui, sans-serif'; ctx.fillStyle = '#ffb020'; ctx.textAlign = 'left';
      var chu = '★ GIẢI ĐẤU ROBOT QUỐC GIA ★ CỔ VŨ ĐI NÀO! ', rong = ctx.measureText(chu).width;
      for (var o = -((T * 80) % rong); o < W; o += rong) ctx.fillText(chu, o, sanY - 13);
      ctx.restore();
    } else if (loai === 3) {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (var sn = 0; sn < 70; sn++) { var sx2 = (sn * 97 + T * (20 + sn % 3 * 10) + Math.sin(T + sn) * 20) % W, sy2 = (sn * 53 + T * (40 + sn % 4 * 12)) % sanY; sao5(ctx, sx2, sy2, 1 + sn % 3 * 0.7); }
    } else if (loai === 4) {
      for (var st = 0; st < 30; st++) {
        var a = Math.abs(Math.sin(T * 2 + st * 1.3));
        if (a > 0.8) RDT.quang(ctx, (st * 211.3) % W, (st * 97.1) % (sanY - 90), 8, '#ffffff', (a - 0.8) * 4);
      }
      // sao băng
      var k = (T * 0.35) % 1;
      if (k < 0.25) { var x0 = W * (0.1 + k * 2), y0 = 40 + k * 300; var g = ctx.createLinearGradient(x0, y0, x0 - 80, y0 - 40); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0 - 80, y0 - 40); ctx.stroke(); }
    } else if (loai === 5) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (var nb = 0; nb < 2; nb++) { var nx = W * (0.2 + nb * 0.6) + Math.sin(T * 0.8 + nb) * 40; RDT.quang(ctx, nx, sanY - 150, 120, nb ? 'rgba(60,200,255,0.5)' : 'rgba(255,60,200,0.5)', 0.6); }
      ctx.restore();
    }
  };

  /* Sàn đấu: có phối cảnh, đường kẻ chạy theo camera */
  V.veSan = function (ctx, W, H, sanY, sx) {
    var loai = this.giai;
    var M = [
      ['#7cc85a', '#4f9a3a', '#93d46f'], ['#5d6170', '#3a3d48', '#ffffff'], ['#3f8f3f', '#24602a', '#ffffff'],
      ['#e6eefb', '#a9bad6', '#ffffff'], ['#4a4f6e', '#24273a', '#5ee6ff'], ['#2a1450', '#140a28', '#ff4fd8']
    ][loai] || ['#7cc85a', '#4f9a3a', '#93d46f'];
    var g = ctx.createLinearGradient(0, sanY, 0, H);
    g.addColorStop(0, M[0]); g.addColorStop(1, M[1]);
    ctx.fillStyle = g; ctx.fillRect(-40, sanY, W + 80, H - sanY + 40);
    // dải sọc (cỏ cắt / gạch lát) theo phối cảnh
    var tamX = W / 2, sau = H - sanY;
    ctx.save();
    ctx.beginPath(); ctx.rect(-40, sanY, W + 80, sau + 40); ctx.clip();
    for (var k = -2; k <= 12; k++) {
      var x1 = sx(k * 100), x2 = sx(k * 100 + 100);
      var b1 = tamX + (x1 - tamX) * 2.2, b2 = tamX + (x2 - tamX) * 2.2;
      if (k % 2 === 0 && (loai === 0 || loai === 2)) {
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.beginPath(); ctx.moveTo(x1, sanY); ctx.lineTo(x2, sanY); ctx.lineTo(b2, H + 40); ctx.lineTo(b1, H + 40); ctx.fill();
      }
      ctx.strokeStyle = loai >= 4 ? M[2] : 'rgba(0,0,0,0.12)';
      ctx.globalAlpha = loai >= 4 ? 0.35 : 1;
      ctx.lineWidth = loai >= 4 ? 1.5 : 2;
      ctx.beginPath(); ctx.moveTo(x1, sanY); ctx.lineTo(b1, H + 40); ctx.stroke();
      ctx.globalAlpha = 1;
    }
    // đường ngang phối cảnh
    ctx.strokeStyle = loai >= 4 ? M[2] : 'rgba(0,0,0,0.1)';
    for (var j = 1; j < 7; j++) {
      var yy = sanY + sau * Math.pow(j / 7, 1.8);
      ctx.globalAlpha = loai >= 4 ? 0.25 : 1; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-40, yy); ctx.lineTo(W + 40, yy); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // vạch giữa sân (sân bóng / đường phố)
    if (loai === 1 || loai === 2) {
      ctx.fillStyle = M[2]; ctx.globalAlpha = 0.7;
      var gx = sx(500);
      ctx.beginPath(); ctx.moveTo(gx - 3, sanY); ctx.lineTo(gx + 3, sanY); ctx.lineTo(tamX + (gx - tamX) * 2.2 + 8, H + 40); ctx.lineTo(tamX + (gx - tamX) * 2.2 - 8, H + 40); ctx.fill();
      ctx.globalAlpha = 1;
    }
    ctx.restore();
    // mép sàn sáng + bóng sau mép
    ctx.fillStyle = M[2]; ctx.globalAlpha = 0.55; ctx.fillRect(-40, sanY, W + 80, 3); ctx.globalAlpha = 1;
    var gb = ctx.createLinearGradient(0, sanY, 0, sanY + 26); gb.addColorStop(0, 'rgba(0,0,0,0.22)'); gb.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gb; ctx.fillRect(-40, sanY + 3, W + 80, 26);
    // làm tối mép màn hình (vignette)
    var khoa = W + 'x' + H;
    if (!this.demVig || this.khoaVig !== khoa) {   // vẽ sẵn một lần cho nhẹ máy
      var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(W / 2)); c.height = Math.max(1, Math.round(H / 2));
      var cx = c.getContext('2d'); cx.scale(0.5, 0.5);
      var gv = cx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.35, W / 2, H * 0.55, Math.max(W, H) * 0.8);
      gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(1, 'rgba(0,0,0,0.35)');
      cx.fillStyle = gv; cx.fillRect(0, 0, W, H);
      this.demVig = c; this.khoaVig = khoa;
    }
    ctx.drawImage(this.demVig, 0, 0, W, H);
  };

  /* ---------------- Vẽ tất cả ---------------- */
  V.ve = function (ctx, W, H, tran, uiDuoi) {
    var a = tran.r[0], b = tran.r[1];
    // Camera: giữ cả hai robot trong khung
    var doc = H > W;  // màn hình dọc: phóng to hơn
    var muon = Math.max(doc ? 330 : 560, Math.min(1000, Math.abs(a.x - b.x) + (doc ? 250 : 440)));
    var giua = (a.x + b.x) / 2;
    if (this.zoomUlt) {  // tung tuyệt chiêu: camera phóng về phía robot tung chiêu
      var rz = tran.r[this.zoomUlt.ben];
      muon = Math.max(Math.abs(a.x - b.x) + (doc ? 170 : 220), doc ? 290 : 460, muon * 0.72);  // vẫn giữ cả hai robot trong khung
      giua = giua * 0.7 + rz.x * 0.3;
    }
    this.camW += (muon - this.camW) * (this.zoomUlt ? 0.15 : 0.08);
    var tam = Math.max(this.camW / 2, Math.min(1000 - this.camW / 2, giua));
    this.camX += (tam - this.camX) * 0.1;
    var hudTren = 78;
    var s = Math.min(W / this.camW, (H - hudTren - uiDuoi - 20) / 290);
    var sGoc = s;
    s *= 1 + this.choang * 0.35;   // giật camera khi trúng đòn mạnh
    // mặt sàn cố định theo kích thước màn hình (không đổi theo camera) để nền vẽ sẵn dùng lại được
    var sMax = Math.min(W / (doc ? 290 : 460), (H - hudTren - uiDuoi - 20) / 290);
    var sanY = Math.round(Math.min(H - uiDuoi - 18, Math.max(hudTren + 270 * sMax, H * (doc ? 0.62 : 0.6))));
    var rx = (Math.random() - 0.5) * this.rung * 22, ry = (Math.random() - 0.5) * this.rung * 22;
    var kx = this.camX;
    var sx = function (x) { return W / 2 + (x - kx) * s; };
    var sy = function (y) { return sanY - y * s; };
    var T = this.T, self = this;

    ctx.save();
    ctx.translate(rx, ry);
    this.veNen(ctx, W, H, sanY, kx, s);
    // Sàn đấu
    this.veSan(ctx, W, H, sanY, sx);
    // tối nền khi tung tuyệt chiêu
    if (this.toiNen > 0) { ctx.fillStyle = 'rgba(6,6,22,' + Math.min(0.55, this.toiNen * 0.75) + ')'; ctx.fillRect(-40, -40, W + 80, H + 80); }
    // cột mốc giới hạn đấu trường
    [CB.DAU_TRUONG_TRAI, CB.DAU_TRUONG_PHAI].forEach(function (x) {
      var cx = sx(x);
      ctx.fillStyle = '#ffd23f'; ctx.fillRect(cx - 4, sy(60), 8, 60 * s);
      ctx.fillStyle = '#222'; for (var j = 0; j < 4; j++) ctx.fillRect(cx - 4, sy(60) + j * 15 * s, 8, 7 * s);
      ctx.beginPath(); ctx.arc(cx, sy(64), 6 * s, 0, 7); ctx.fillStyle = Math.sin(T * 4) > 0 ? '#ff4a3a' : '#7a1d1d'; ctx.fill();
      if (Math.sin(T * 4) > 0) RDT.quang(ctx, cx, sy(64), 18 * s, '#ff3b3b', 0.7);
    });

    // Mìn
    tran.min.forEach(function (m) {
      ctx.beginPath(); ctx.ellipse(sx(m.x), sanY - 3 * s, 15 * s, 6 * s, 0, 0, 7); to(ctx, '#3a3f48', '#111', 2);
      var bat = Math.sin(T * 12) > 0;
      ctx.beginPath(); ctx.arc(sx(m.x), sanY - 7 * s, 3.5 * s, 0, 7); ctx.fillStyle = bat ? '#ff3b3b' : '#5a1111'; ctx.fill();
      if (bat) RDT.quang(ctx, sx(m.x), sanY - 7 * s, 16 * s, '#ff3b3b', 0.8);
    });

    // Robot
    [a, b].forEach(function (r) {
      if (r.chet && tran.sauKetThuc > 0.1) {
        // đống sắt vụn: tấm thép, bánh răng, than hồng và cột khói
        var bx = sx(r.x), by = sanY;
        ctx.save(); ctx.translate(bx, by); ctx.scale(s, s);
        ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.beginPath(); ctx.ellipse(0, -2, 52, 9, 0, 0, 7); ctx.fill();
        [[-26, -10, 0.4, 34, 14], [8, -12, -0.3, 40, 16], [-4, -24, 0.15, 30, 12], [22, -6, 0.8, 22, 10]].forEach(function (m, i) {
          ctx.save(); ctx.translate(m[0], m[1]); ctx.rotate(m[2]);
          rr(ctx, -m[3] / 2, -m[4] / 2, m[3], m[4], 3);
          ctx.fillStyle = i % 2 ? sac(r.cs.mau, -0.45) : '#4a515c'; ctx.fill(); ctx.strokeStyle = '#151a24'; ctx.lineWidth = 2.5; ctx.stroke();
          ctx.restore();
        });
        ctx.beginPath(); ctx.arc(-6, -30, 9, 0, 7); ctx.fillStyle = '#2a2f38'; ctx.fill();
        for (var e2 = 0; e2 < 5; e2++) RDT.quang(ctx, -30 + e2 * 15, -8 - (e2 % 2) * 12, 9 + Math.sin(T * 6 + e2) * 3, '#ff6a1a', 0.7);
        ctx.restore();
        if (Math.random() < 0.35) self.themHat({ x: r.x + (Math.random() - 0.5) * 40, y: 25, vx: (Math.random() - 0.3) * 20, vy: 60 + Math.random() * 30, t: 2, max: 2, mau: '#55555c', r: 10, loai: 'khoi' });
        if (Math.random() < 0.1) self.themHat({ x: r.x + (Math.random() - 0.5) * 40, y: 15, vx: (Math.random() - 0.5) * 120, vy: 200, t: 0.6, max: 0.6, mau: '#ff9a2a', r: 2, loai: 'tia', nang: 500 });
        return;
      }
      if (r.chet) {  // vừa nổ: robot loé trắng, rung mạnh
        ctx.save(); ctx.translate((Math.random() - 0.5) * 10, 0);
        RDT.veRobot(ctx, r.cs, { anim: { di: 0, dangDi: 0, vung: [0, 0], giat: [0, 0], trung: 1, ne: 0, phun: [0, 0], nap: [0, 0] }, nl: 0, chay: { t: 0 }, khien: 0, lachan: 0, gai: 0, quaTai: 0, tangToc: 0, choang: 0, biKhoi: 0, napPhao: 0, luot: 0 }, sx(r.x), sanY, s, r.huong, T);
        ctx.restore();
        return;
      }
      // vòng sáng dưới chân: xanh là robot của bạn, đỏ là đối thủ
      var mauBen = r.ben === 0 ? '#3cc8ff' : '#ff4a5a';
      ctx.save(); ctx.translate(sx(r.x), sanY); ctx.scale(1, 0.22);
      ctx.globalCompositeOperation = 'lighter';
      var gv = ctx.createRadialGradient(0, 0, 30 * s, 0, 0, 62 * s);
      gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.75, mauBen); gv.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.45 + Math.sin(T * 3 + r.ben) * 0.1;
      ctx.fillStyle = gv; ctx.beginPath(); ctx.arc(0, 0, 62 * s, 0, 7); ctx.fill();
      ctx.restore();
      // bụi tung lên khi chạy (đệm bay thì toả hơi)
      if (r.anim.dangDi && Math.random() < 0.35) {
        var sau = -r.huong * (r.hw + 4);
        if (r.cs.kieuChan === 'bay') self.themHat({ x: r.x + sau * 0.3, y: 4, vx: -r.huong * 40, vy: 10, t: 0.4, max: 0.4, mau: '#7fe9ff', r: 3, loai: 'tia', nang: 0 });
        else self.themHat({ x: r.x + sau * 0.6 + (Math.random() - 0.5) * 20, y: 4, vx: -r.huong * (30 + Math.random() * 40), vy: 20 + Math.random() * 30, t: 0.6, max: 0.6, mau: self.giai === 3 ? '#ffffff' : self.giai >= 4 ? '#8a90b0' : '#c9b79a', r: 7 + Math.random() * 5, loai: 'bui' });
      }
      RDT.veRobot(ctx, r.cs, r, sx(r.x), sanY, s, r.huong, T + r.ben * 1.3);
    });

    // Mảnh vỡ
    this.manhVo.forEach(function (m) {
      ctx.save(); ctx.translate(sx(m.x), sy(m.y)); ctx.rotate(m.q);
      ctx.fillStyle = m.mau; ctx.strokeStyle = '#151a24'; ctx.lineWidth = 1.5;
      if (m.kieu === 0) {
        ctx.beginPath(); for (var q = 0; q < 12; q++) { var g = q / 12 * Math.PI * 2, rr2 = (q % 2 ? 0.7 : 1) * m.r * s; ctx.lineTo(Math.cos(g) * rr2, Math.sin(g) * rr2); } ctx.closePath(); ctx.fill(); ctx.stroke();
      } else if (m.kieu === 1) { ctx.fillRect(-m.r * s, -m.r * s * 0.6, m.r * 2 * s, m.r * 1.2 * s); ctx.strokeRect(-m.r * s, -m.r * s * 0.6, m.r * 2 * s, m.r * 1.2 * s); }
      else { ctx.beginPath(); ctx.arc(0, 0, m.r * s * 0.6, 0, 7); ctx.fill(); ctx.stroke(); }
      ctx.restore();
    });

    // Đạn
    tran.dan.forEach(function (d) {
      var x = sx(d.x), y = sy(d.y);
      var heM = RDT.HE[d.he].mau;
      if (d.kieu === 'dan') {
        // đạn vạch sáng
        var dir = d.vx > 0 ? 1 : -1, dai = 34 * s;
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var g = ctx.createLinearGradient(x, y, x - dir * dai, y);
        g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, d.he === 'lua' ? '#ffb020' : '#ffe9a6'); g.addColorStop(1, 'rgba(255,200,80,0)');
        ctx.strokeStyle = g; ctx.lineWidth = 5 * s; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - dir * dai, y); ctx.stroke();
        RDT.quang(ctx, x, y, 12 * s, '#ffd36b', 0.7);
        ctx.restore();
      } else if (d.kieu === 'phao') {
        RDT.quang(ctx, x, y, 26 * s, d.he === 'lua' ? '#ff9a2a' : '#c9d6ff', 0.5);
        var gq = ctx.createRadialGradient(x - 3 * s, y - 3 * s, 1, x, y, 10 * s);
        if (d.he === 'lua') { gq.addColorStop(0, '#fff6c8'); gq.addColorStop(0.5, '#ffb020'); gq.addColorStop(1, '#c0392b'); }
        else { gq.addColorStop(0, '#e9eef5'); gq.addColorStop(0.5, '#7d8796'); gq.addColorStop(1, '#2a2f38'); }
        ctx.beginPath(); ctx.arc(x, y, 10 * s, 0, 7); ctx.fillStyle = gq; ctx.fill();
        ctx.strokeStyle = '#151a24'; ctx.lineWidth = 2; ctx.stroke();
        if (Math.random() < 0.7) self.themHat({ x: d.x, y: d.y, vx: (Math.random() - 0.5) * 20, vy: 10, t: 0.6, max: 0.6, mau: d.he === 'lua' ? '#8a6a5a' : '#9aa0aa', r: 7, loai: 'khoi' });
      } else if (d.kieu === 'tenlua' && d.t >= 0) {
        var goc = Math.atan2(-d.vy, d.vx);
        ctx.save(); ctx.translate(x, y); ctx.rotate(goc);
        // lửa đuôi
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        var dl = (16 + Math.random() * 10) * s;
        var gf = ctx.createLinearGradient(-10 * s, 0, -10 * s - dl, 0);
        gf.addColorStop(0, '#ffffff'); gf.addColorStop(0.3, '#ffcf5a'); gf.addColorStop(1, 'rgba(255,80,0,0)');
        ctx.fillStyle = gf; ctx.beginPath(); ctx.moveTo(-10 * s, -4 * s); ctx.lineTo(-10 * s - dl, 0); ctx.lineTo(-10 * s, 4 * s); ctx.fill();
        RDT.quang(ctx, -12 * s, 0, 14 * s, '#ff9a2a', 0.8);
        ctx.restore();
        rr(ctx, -11 * s, -4 * s, 22 * s, 8 * s, 4 * s);
        var gm = ctx.createLinearGradient(0, -4 * s, 0, 4 * s);
        gm.addColorStop(0, '#ffffff'); gm.addColorStop(1, d.he === 'dien' ? '#3c8fd0' : '#aab4c0');
        ctx.fillStyle = gm; ctx.fill(); ctx.strokeStyle = '#151a24'; ctx.lineWidth = 1.5; ctx.stroke();
        ctx.fillStyle = d.he === 'dien' ? heM : '#e74c3c';
        ctx.beginPath(); ctx.moveTo(11 * s, -4 * s); ctx.quadraticCurveTo(19 * s, 0, 11 * s, 4 * s); ctx.fill();
        ctx.fillRect(-11 * s, -7 * s, 5 * s, 3 * s); ctx.fillRect(-11 * s, 4 * s, 5 * s, 3 * s);
        ctx.restore();
        if (Math.random() < 0.8) self.themHat({ x: d.x, y: d.y, vx: -d.vx * 0.05, vy: -d.vy * 0.05 + 15, t: 0.7, max: 0.7, mau: '#b8bcc6', r: 5 + Math.random() * 3, loai: 'khoi' });
      }
    });

    // Tia sét / laser
    this.tiaSet.forEach(function (t) {
      var k2 = t.t / t.max;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (t.kieu === 'set') {
        // tia sét có nhánh, nhảy hình mỗi khung
        var n = 10, diem = [];
        for (var q = 0; q <= n; q++) diem.push([sx(t.x1 + (t.x2 - t.x1) * q / n), sy(t.y + (q === 0 || q === n ? 0 : (Math.random() - 0.5) * 60))]);
        [[16, 'rgba(60,200,255,0.25)'], [7, 'rgba(120,220,255,0.6)'], [2.5, '#ffffff']].forEach(function (l) {
          ctx.strokeStyle = l[1]; ctx.lineWidth = l[0] * Math.max(0.6, s) * (0.5 + k2 * 0.5);
          ctx.beginPath(); diem.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.stroke();
        });
        ctx.strokeStyle = 'rgba(170,235,255,0.7)'; ctx.lineWidth = 1.5;
        for (var nh = 2; nh < n - 1; nh += 3) {
          var p0 = diem[nh];
          ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p0[0] + (Math.random() - 0.3) * 30, p0[1] + (Math.random() - 0.5) * 40); ctx.lineTo(p0[0] + (Math.random() - 0.3) * 50, p0[1] + (Math.random() - 0.5) * 60); ctx.stroke();
        }
      } else {
        var x1 = sx(t.x1), x2 = sx(t.x2), yy = sy(t.y);
        var w = t.rong * s * (0.55 + k2 * 0.45) * (1 + Math.sin(self.T * 60) * 0.08);
        [[3.2, 0.25, t.mau], [1.6, 0.6, t.mau], [0.55, 1, '#ffffff']].forEach(function (l) {
          ctx.globalAlpha = l[1] * Math.min(1, k2 * 2);
          ctx.strokeStyle = l[2]; ctx.lineWidth = w * l[0]; ctx.lineCap = 'round';
          ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x2, yy); ctx.stroke();
        });
        ctx.globalAlpha = Math.min(1, k2 * 2);
        RDT.quang(ctx, x1, yy, w * 2.5, t.mau, 0.9);
        if (t.rong > 20) { // siêu pháo: vệt loé ngang
          ctx.globalAlpha = k2 * 0.6; ctx.fillStyle = '#ffffff'; ctx.fillRect(Math.min(x1, x2) - 40, yy - 1.5, Math.abs(x2 - x1) + 80, 3);
        }
      }
      ctx.restore();
    });

    // Hạt
    this.veHat(ctx, sx, sy, s);

    // Chữ bay: bật to rồi thu lại, chí mạng có màu chuyển và viền dày
    this.chu.forEach(function (c) {
      var k4 = c.t / c.max;
      var nay = c.nayT > 0 ? 1 + c.nayT * 3 : 1;
      var co = Math.round(c.co * Math.max(0.75, s) * nay);
      var x = sx(c.x), y = sy(c.y);
      ctx.globalAlpha = Math.min(1, k4 * 2.5);
      ctx.font = '900 ' + co + 'px system-ui, sans-serif';
      ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.lineWidth = Math.max(4, co * 0.22); ctx.strokeStyle = 'rgba(10,12,24,0.85)';
      ctx.strokeText(c.txt, x, y);
      if (c.crit) {
        var g = ctx.createLinearGradient(0, y - co, 0, y);
        g.addColorStop(0, '#fff8c0'); g.addColorStop(0.5, '#ffd23f'); g.addColorStop(1, '#ff7a1a');
        ctx.fillStyle = g;
      } else ctx.fillStyle = c.mau;
      ctx.fillText(c.txt, x, y);
    });
    ctx.globalAlpha = 1;
    if (this.flash > 0) { ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.5, this.flash * 2) + ')'; ctx.fillRect(-40, -40, W + 80, H + 80); }
    ctx.restore();

    this.veHUD(ctx, W, H, tran);
  };

  /* ---------------- HUD: thanh máu, năng lượng, đồng hồ ---------------- */
  V.veHUD = function (ctx, W, H, tran) {
    var hep = W < 560;   // màn hình hẹp (điện thoại dọc): bỏ huy hiệu, thu nhỏ chữ
    var pad = hep ? 6 : 10, rong = hep ? (W - 64) / 2 - pad : Math.min(380, (W - 120) / 2), T = this.T;
    var self = this;
    this.hpTre = this.hpTre || [1, 1];
    tran.r.forEach(function (r, i) {
      var trai = i === 0;
      var x = trai ? pad : W - pad - rong, y = 8;
      var tl = Math.max(0, Math.min(1, r.hp / r.cs.mauToiDa));
      // thanh "máu vừa mất" chạy chậm theo sau
      if (self.hpTre[i] < tl) self.hpTre[i] = tl; else self.hpTre[i] = Math.max(tl, self.hpTre[i] - 0.25 / 60);
      var heM = RDT.HE[r.cs.he].mau;
      // huy hiệu hệ
      var hx = trai ? x + 20 : x + rong - 20, hy = y + 30;
      if (!hep) {
      ctx.beginPath(); ctx.arc(hx, hy, 20, 0, 7);
      var gh = ctx.createRadialGradient(hx - 5, hy - 6, 2, hx, hy, 20); gh.addColorStop(0, sac(heM, 0.4)); gh.addColorStop(1, sac(heM, -0.45));
      ctx.fillStyle = gh; ctx.fill(); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 3; ctx.stroke();
      ctx.font = '18px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#fff';
      ctx.fillText(RDT.HE[r.cs.he].icon, hx, hy + 6);
      }
      var lechB = hep ? 0 : 46;
      var bx = trai ? x + lechB : x, bw = rong - lechB;
      // tên
      ctx.font = '800 ' + (hep ? 12 : 14) + 'px system-ui, sans-serif'; ctx.textAlign = trai ? 'left' : 'right';
      ctx.lineWidth = 3.5; ctx.strokeStyle = 'rgba(0,0,0,0.7)'; ctx.lineJoin = 'round';
      var tx = trai ? bx : bx + bw;
      var ten = (hep ? RDT.HE[r.cs.he].icon + ' ' : '') + r.cs.ten;
      while (ten.length > 4 && ctx.measureText(ten).width > bw) ten = ten.slice(0, -2) + '…';  // cắt tên dài
      ctx.strokeText(ten, tx, y + 13); ctx.fillStyle = '#fff'; ctx.fillText(ten, tx, y + 13);
      // khung thanh máu xiên
      var by = y + 18, bh = 18, xien = 8;
      var khung = function (x0, w0) {
        ctx.beginPath();
        if (trai) { ctx.moveTo(x0, by); ctx.lineTo(x0 + w0, by); ctx.lineTo(x0 + w0 - xien, by + bh); ctx.lineTo(x0, by + bh); }
        else { ctx.moveTo(x0 + w0, by); ctx.lineTo(x0, by); ctx.lineTo(x0 + xien, by + bh); ctx.lineTo(x0 + w0, by + bh); }
        ctx.closePath();
      };
      khung(bx, bw); ctx.fillStyle = 'rgba(10,12,26,0.75)'; ctx.fill();
      ctx.save(); khung(bx, bw); ctx.clip();
      var wTre = bw * self.hpTre[i], wHp = bw * tl;
      ctx.fillStyle = '#fff3b0';
      if (trai) ctx.fillRect(bx, by, wTre, bh); else ctx.fillRect(bx + bw - wTre, by, wTre, bh);
      var mau = tl > 0.5 ? ['#7dff8a', '#22b04a'] : tl > 0.25 ? ['#ffe27a', '#e0a000'] : ['#ff8a7a', '#d8261c'];
      var gm = ctx.createLinearGradient(0, by, 0, by + bh); gm.addColorStop(0, mau[0]); gm.addColorStop(1, mau[1]);
      ctx.fillStyle = gm;
      if (trai) ctx.fillRect(bx, by, wHp, bh); else ctx.fillRect(bx + bw - wHp, by, wHp, bh);
      ctx.fillStyle = 'rgba(255,255,255,0.35)'; ctx.fillRect(bx, by, bw, 5);
      ctx.fillStyle = 'rgba(0,0,0,0.25)';
      for (var v = 1; v < 10; v++) ctx.fillRect(bx + bw * v / 10, by, 1.5, bh);
      if (tl < 0.25 && tl > 0) { ctx.fillStyle = 'rgba(255,0,0,' + (0.2 + Math.sin(T * 12) * 0.15) + ')'; ctx.fillRect(bx, by, bw, bh); }
      ctx.restore();
      khung(bx, bw); ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2; ctx.stroke();
      ctx.font = '800 11px system-ui, sans-serif'; ctx.textAlign = 'center';
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      var hpTxt = Math.round(Math.max(0, Math.min(r.hp, r.cs.mauToiDa))) + ' / ' + Math.round(r.cs.mauToiDa);
      ctx.strokeText(hpTxt, bx + bw / 2, by + 13); ctx.fillStyle = '#fff'; ctx.fillText(hpTxt, bx + bw / 2, by + 13);
      // năng lượng: 10 ô
      var nl = r.nl / CB.NANG_LUONG_TOI_DA, ny = by + bh + 5, nw = bw * 0.62, nx = trai ? bx : bx + bw - nw;
      var o = 10, ow = (nw - (o - 1) * 3) / o, day = nl >= 1;
      for (var q = 0; q < o; q++) {
        var oxq = trai ? nx + q * (ow + 3) : nx + nw - (q + 1) * (ow + 3) + 3;
        var phan = Math.max(0, Math.min(1, nl * o - q));
        ctx.fillStyle = 'rgba(10,12,26,0.7)'; ctx.fillRect(oxq, ny, ow, 8);
        if (phan > 0) { ctx.fillStyle = day ? (Math.sin(T * 10 + q * 0.6) > 0 ? '#fff3a0' : '#ffc61a') : '#ffd23f'; ctx.fillRect(trai ? oxq : oxq + ow * (1 - phan), ny, ow * phan, 8); }
      }
      if (day) RDT.quang(ctx, nx + nw / 2, ny + 4, nw * 0.6, '#ffd23f', 0.35 + Math.sin(T * 10) * 0.15);
      ctx.font = '800 10px system-ui, sans-serif'; ctx.textAlign = trai ? 'left' : 'right';
      var tenU = r.cs.loi ? RDT.ULT_TEN[r.cs.loi.ult][0] : '';
      var nTxt = day ? '⚡ SẴN SÀNG: ' + tenU : '⚡ ' + tenU;
      ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,0.6)';
      ctx.strokeText(nTxt, trai ? nx : nx + nw, ny + 20); ctx.fillStyle = day ? '#ffe14a' : '#e6ebff'; ctx.fillText(nTxt, trai ? nx : nx + nw, ny + 20);
    });
    // đồng hồ giữa: vòng đếm ngược
    var giay = Math.max(0, CB.GIAY_TOI_DA - tran.t), kt = tran.t > CB.GIAY_KICH_TINH;
    var cx = W / 2, cy = 30, bk = hep ? 20 : 24;
    ctx.beginPath(); ctx.arc(cx, cy, bk, 0, 7); ctx.fillStyle = 'rgba(10,12,26,0.8)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = kt ? '#ff5a5a' : '#ffd23f';
    ctx.beginPath(); ctx.arc(cx, cy, bk, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * giay / CB.GIAY_TOI_DA); ctx.stroke();
    ctx.textAlign = 'center'; ctx.font = '900 18px system-ui, sans-serif';
    ctx.fillStyle = kt ? '#ff8a8a' : '#fff';
    ctx.fillText(Math.ceil(giay), cx, cy + 6);
    if (kt && !tran.ketThuc) {
      ctx.font = '900 13px system-ui, sans-serif'; ctx.fillStyle = Math.sin(T * 8) > 0 ? '#ff5a5a' : '#ffd23f';
      ctx.lineWidth = 3; ctx.strokeStyle = '#000'; var kTxt = 'KỊCH TÍNH! x' + tran.kichTinh().toFixed(1);
      ctx.strokeText(kTxt, cx, cy + 42); ctx.fillText(kTxt, cx, cy + 42);
    }
    // băng rôn tuyệt chiêu: dải xiên màu hệ, ảnh robot cắt cảnh, vệt tốc độ
    if (this.bangUlt) {
      var u = this.bangUlt, k = u.t / u.max, troi = u.max - u.t;
      var vao = 1 - Math.pow(1 - Math.min(1, troi * 5), 3);       // trượt vào nhanh
      var ra = k < 0.2 ? k / 0.2 : 1;                               // mờ dần lúc cuối
      var heM = RDT.HE[u.he].mau, trai = u.ben === 0;
      var cao = Math.min(120, H * 0.2), y2 = H * 0.36;
      ctx.save();
      ctx.globalAlpha = ra;
      var lech = (trai ? -1 : 1) * (1 - vao) * W;
      ctx.translate(lech, 0);
      // dải xiên
      ctx.beginPath();
      ctx.moveTo(0, y2 - cao / 2 + 18); ctx.lineTo(W, y2 - cao / 2 - 18); ctx.lineTo(W, y2 + cao / 2 - 18); ctx.lineTo(0, y2 + cao / 2 + 18); ctx.closePath();
      var gb = ctx.createLinearGradient(0, 0, W, 0);
      gb.addColorStop(trai ? 0 : 1, sac(heM, -0.55)); gb.addColorStop(0.5, 'rgba(12,14,30,0.92)'); gb.addColorStop(trai ? 1 : 0, sac(heM, -0.55));
      ctx.fillStyle = gb; ctx.fill();
      ctx.save(); ctx.clip();
      // vệt tốc độ chạy ngang
      ctx.globalCompositeOperation = 'lighter';
      for (var v = 0; v < 14; v++) {
        var vy = y2 - cao / 2 + ((v * 37) % cao), vl = 80 + (v * 53) % 160;
        var vx = ((v * 211 + troi * 1400 * (trai ? 1 : -1)) % (W + 300) + W + 300) % (W + 300) - 150;
        ctx.fillStyle = 'rgba(255,255,255,' + (0.08 + (v % 3) * 0.05) + ')'; ctx.fillRect(vx, vy, vl, 2);
      }
      ctx.globalCompositeOperation = 'source-over';
      // ảnh robot cắt cảnh
      var px = trai ? W * 0.18 : W * 0.82, sc = cao / 120;
      RDT.quang(ctx, px, y2, cao * 0.9, heM, 0.6);
      RDT.veRobot(ctx, u.cs, null, px, y2 + cao * 0.95, sc * 1.25, trai ? 1 : -1, this.T * 3);
      ctx.restore();
      // viền sáng hai mép
      ctx.strokeStyle = heM; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, y2 - cao / 2 + 18); ctx.lineTo(W, y2 - cao / 2 - 18); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, y2 + cao / 2 + 18); ctx.lineTo(W, y2 + cao / 2 - 18); ctx.stroke();
      // chữ
      var co = Math.min(46, W / 13);
      var tx = trai ? W * 0.6 : W * 0.4;
      ctx.textAlign = 'center'; ctx.lineJoin = 'round';
      ctx.font = '800 ' + Math.round(co * 0.4) + 'px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff'; ctx.globalAlpha = ra * 0.85;
      ctx.fillText((trai ? 'TUYỆT CHIÊU' : 'ĐỐI THỦ TUNG CHIÊU'), tx, y2 - co * 0.55);
      ctx.globalAlpha = ra;
      ctx.font = 'italic 900 ' + Math.round(co * (1 + Math.max(0, 0.15 - troi) * 3)) + 'px system-ui, sans-serif';
      ctx.lineWidth = co * 0.2; ctx.strokeStyle = '#0a0c18';
      var txt = u.ten.toUpperCase() + '!';
      ctx.strokeText(txt, tx, y2 + co * 0.45);
      var gt = ctx.createLinearGradient(0, y2 - co * 0.4, 0, y2 + co * 0.5);
      gt.addColorStop(0, '#ffffff'); gt.addColorStop(0.45, '#ffe14a'); gt.addColorStop(1, '#ff8a1a');
      ctx.fillStyle = gt; ctx.fillText(txt, tx, y2 + co * 0.45);
      ctx.restore();
    }
  };
})();
