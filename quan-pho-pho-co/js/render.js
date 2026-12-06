/* =====================================================================
 * QUÁN PHỞ PHỐ CỔ — render.js
 * Bố cục màn chơi (ngang/dọc), vẽ cảnh, khách, bong bóng gọi món,
 * trạm nấu, hiệu ứng hạt (khói, xu bay, tim, pháo giấy), HUD, bàn tay gợi ý.
 * Toạ độ "ảo": ngang 1280×720, dọc 720×1280, tự co giãn theo màn hình.
 * ===================================================================== */
(function (G) {
  'use strict';
  const QP = G.QP;
  const A = QP.Art;
  const R = (QP.Render = {});
  const PI = Math.PI;
  const easeOutBack = (x) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2); };
  const easeInOut = (x) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
  R.easeOutBack = easeOutBack;

  /* =================== BỐ CỤC =================== */
  // VW, VH: kích thước ảo thực tế (cạnh nhỏ cố định, cạnh kia giãn theo màn hình)
  R.layout = function (S, portrait, VW, VH) {
    VW = VW || (portrait ? 720 : 1280);
    VH = VH || (portrait ? 1280 : 720);
    const L = { VW, VH, portrait };
    // k: hệ số phóng khi màn hình "dư" chiều cao/rộng so với khung chuẩn (vd: khung chat gần vuông)
    const k = Math.min(1.5, portrait ? Math.max(1, VW / 720) : Math.max(1, VH / 720));
    L.k = k;
    L.hudH = portrait ? 92 : 72;
    L.counterY = portrait ? 560 + Math.max(0, VH - 1280) * 0.25 : 360 + Math.max(0, VH - 720) * 0.33;
    L.barH = portrait ? 54 : 50;
    L.kitchenY = L.counterY + L.barH;
    // Chỗ đứng của khách
    const n = S.seats.length;
    L.pScale = (portrait ? (n >= 5 ? 0.86 : 0.98) : 1.05) * Math.sqrt(k);
    L.bubbleIcon = Math.round((portrait ? (n >= 5 ? 42 : 48) : 50) * Math.sqrt(k));
    const margin = portrait ? 8 : 90;
    L.spots = [];
    for (let i = 0; i < n; i++) L.spots.push({ x: margin + ((VW - margin * 2) * (i + 0.5)) / n, y: L.counterY + 22 });
    L.door = -110;
    L.exit = VW + 110;

    // Khu bếp
    const ky = L.kitchenY + 8, kb = VH - 8;
    const nSrc = S.sources.length;
    L.sources = [];
    let sx0 = 10, sx1 = VW - 10, sy1 = kb;
    if (!portrait) {
      const colW = 158;
      sx1 = VW - colW - 16;
      const colX = VW - colW - 8;
      const trashH = 92;
      const avail = kb - ky - trashH - 6;
      const each = nSrc ? Math.min(150, avail / nSrc) : 0;
      S.sources.forEach((id, i) => L.sources.push({ id, x: colX, y: ky + i * each, w: colW, h: each - 6 }));
      L.trash = { x: colX + colW / 2 - 46, y: kb - trashH, w: 92, h: trashH };
    } else {
      const rowH = 118;
      sy1 = kb - rowH - 6;
      const trashW = 110;
      const each = nSrc ? Math.min(220, (VW - 20 - trashW - 10) / nSrc) : 0;
      S.sources.forEach((id, i) => L.sources.push({ id, x: 10 + i * each, y: kb - rowH, w: each - 8, h: rowH }));
      L.trash = { x: VW - 10 - trashW, y: kb - rowH + 10, w: trashW, h: rowH - 10 };
    }
    // Trạm nấu: lưới
    const ns = S.stations.length;
    const cols = portrait ? Math.min(ns, 2) : ns;
    const rows = Math.ceil(ns / cols);
    let bw = (sx1 - sx0) / cols;
    let bh = (sy1 - ky) / rows;
    const maxW = (portrait ? 360 : 330) * k, maxH = (portrait ? 360 : 400) * k;
    const offX = Math.max(0, (sx1 - sx0 - Math.min(bw, maxW) * cols) / 2);
    const offY = Math.max(0, (sy1 - ky - Math.min(bh, maxH) * rows) / 2);
    bw = Math.min(bw, maxW);
    bh = Math.min(bh, maxH);
    L.stations = S.stations.map((st, i) => {
      const c = i % cols, r = Math.floor(i / cols);
      const x = sx0 + offX + c * bw + 5, y = ky + offY + r * bh, w = bw - 10, h = bh - 6;
      const B = { x, y, w, h };
      // khe đặt món
      const nSlot = st.slots.length;
      const ss = Math.min(h * 0.34, (w - 10) / 3 - 4, 104 * k);
      const gap = Math.min(12, (w - ss * nSlot) / (nSlot + 1));
      const totalW = nSlot * ss + (nSlot - 1) * gap;
      B.slots = st.slots.map((_, j) => ({ x: x + (w - totalW) / 2 + j * (ss + gap), y: y + h * 0.02, w: ss, h: ss }));
      // bếp
      const cw = Math.min(w * 0.86, 230 * k), ch = h * 0.3;
      B.cooker = { x: x + (w - cw) / 2, y: y + h * 0.37, w: cw, h: ch };
      // khay topping
      const nt = st.tops.length;
      const ts = nt ? Math.min((w - 8) / nt - 8, h * 0.27 * 1.2, 104 * k) : 0;
      const tg = nt ? Math.min(14, (w - ts * nt) / (nt + 1)) : 0;
      const tw = nt * ts + (nt - 1) * tg;
      B.tops = st.tops.map((top, j) => ({ top, x: x + (w - tw) / 2 + j * (ts + tg), y: y + h * 0.72, w: ts, h: h * 0.26 }));
      return B;
    });
    L.pause = { x: 12, y: 10, w: portrait ? 64 : 56, h: portrait ? 64 : 56 };
    return L;
  };

  /* =================== HIỆU ỨNG HẠT =================== */
  R.parts = [];
  R.addPart = (p) => { if (R.parts.length < 400) R.parts.push(Object.assign({ t: 0 }, p)); };
  R.burst = function (kind, x, y, n, opt) {
    opt = opt || {};
    for (let i = 0; i < n; i++) {
      const a = Math.random() * PI * 2, sp = (opt.speed || 200) * (0.4 + Math.random() * 0.8);
      R.addPart({ kind, x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (opt.up || 120), life: opt.life || 0.9, size: (opt.size || 10) * (0.6 + Math.random() * 0.7), color: opt.colors ? opt.colors[i % opt.colors.length] : opt.color, rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10, grav: opt.grav == null ? 500 : opt.grav });
    }
  };
  R.text = function (x, y, text, color, size, life) {
    R.addPart({ kind: 'text', x, y, vx: 0, vy: -60, life: life || 1.2, text, color: color || '#ffffff', size: size || 30, grav: 0 });
  };
  R.coinFly = function (x, y, n, tx, ty) {
    for (let i = 0; i < n; i++) R.addPart({ kind: 'coin', x: x + (Math.random() - 0.5) * 40, y: y + (Math.random() - 0.5) * 20, sx: x, sy: y, tx, ty, life: 0.75 + i * 0.06, size: 16, delay: i * 0.05 });
  };
  function updateParts(dt) {
    for (let i = R.parts.length - 1; i >= 0; i--) {
      const p = R.parts[i];
      if (p.delay > 0) { p.delay -= dt; continue; }
      p.t += dt;
      if (p.t >= p.life) { R.parts.splice(i, 1); continue; }
      if (p.kind !== 'coin') {
        p.vy += (p.grav || 0) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += (p.vr || 0) * dt;
      }
    }
  }
  function drawParts(ctx) {
    for (const p of R.parts) {
      if (p.delay > 0) continue;
      const k = p.t / p.life;
      ctx.save();
      ctx.globalAlpha = k > 0.75 ? (1 - k) / 0.25 : 1;
      switch (p.kind) {
        case 'text':
          ctx.font = `900 ${p.size}px "Baloo 2","Nunito",system-ui,sans-serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.lineWidth = p.size * 0.2;
          ctx.strokeStyle = 'rgba(60,30,10,0.85)';
          ctx.lineJoin = 'round';
          const sc = k < 0.2 ? easeOutBack(k / 0.2) : 1;
          ctx.translate(p.x, p.y);
          ctx.scale(sc, sc);
          ctx.strokeText(p.text, 0, 0);
          ctx.fillStyle = p.color;
          ctx.fillText(p.text, 0, 0);
          break;
        case 'coin': {
          const e = easeInOut(Math.min(1, k * 1.15));
          const x = p.sx + (p.tx - p.sx) * e, y = p.sy + (p.ty - p.sy) * e - Math.sin(e * PI) * 120;
          ctx.globalAlpha = 1;
          A.coin(ctx, x, y, p.size * (1 - e * 0.3));
          break;
        }
        case 'heart': A.heart(ctx, p.x, p.y, p.size, '#ff9fb0', '#ff3d6a'); break;
        case 'star': ctx.translate(p.x, p.y); ctx.rotate(p.rot); A.star(ctx, 0, 0, p.size, '#fff59d', '#ffb300'); break;
        case 'spark': A.sparkle(ctx, p.x, p.y, p.size * (1 - k), p.color || '#fff'); break;
        case 'confetti': ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.color; ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2); break;
        case 'puff': ctx.globalAlpha *= 0.7; A.ell(ctx, p.x, p.y, p.size * (1 + k), p.size * (1 + k)); ctx.fillStyle = p.color || '#9e9e9e'; ctx.fill(); break;
        case 'smoke': ctx.globalAlpha *= 0.5 * (1 - k); A.ell(ctx, p.x, p.y, p.size * (1 + k * 2), p.size * (1 + k * 2)); ctx.fillStyle = '#555'; ctx.fill(); break;
      }
      ctx.restore();
    }
  }
  R.updateParts = updateParts;
  R.drawParts = drawParts;

  /* =================== VẼ MÀN CHƠI =================== */
  function personState(c, t, S) {
    const frac = c.pat / c.patMax;
    let mood = c.mood;
    if (c.st === 'wait' && c.moodT <= 0) mood = frac < 0.3 ? 'worried' : 'ok';
    if (c.st === 'pay') mood = 'happy';
    const blink = (t * 1000 + c.seed * 97) % 3600 < 130;
    return { mood, blink };
  }

  function customerPos(c, L) {
    const spot = L.spots[c.seat] || L.spots[0];
    let x = spot.x, bob = 0, walking = false;
    if (c.st === 'in') {
      const e = easeInOut(Math.min(1, c.walk));
      x = L.door + (spot.x - L.door) * e;
      bob = -Math.abs(Math.sin(c.walk * PI * 6)) * 14;
      walking = true;
    } else if (c.st === 'out') {
      const e = easeInOut(Math.min(1, c.walk));
      x = spot.x + (L.exit - spot.x) * e;
      bob = -Math.abs(Math.sin(c.walk * PI * 6)) * 14;
      walking = true;
    } else if (c.st === 'pay') {
      bob = -Math.abs(Math.sin(c.walk * PI * 2)) * 26;
    }
    if (c.hop > 0) bob -= Math.sin((c.hop / 0.4) * PI) * 16;
    return { x, y: spot.y, bob, walking };
  }
  R.customerPos = customerPos;

  function drawBubble(ctx, c, x, y, L, t, dpr) {
    const ic = L.bubbleIcon;
    const n = c.order.length;
    const w = n * ic + 18, h = ic + 30;
    const bx = x - w / 2, by = y - h;
    const appear = c.st === 'in' ? 0 : Math.min(1, (t - (c.arriveT || 0)) * 5);
    if (appear <= 0) return;
    ctx.save();
    ctx.translate(x, y);
    const sc = easeOutBack(appear);
    ctx.scale(sc, sc);
    ctx.translate(-x, -y);
    // nền bong bóng
    ctx.fillStyle = 'rgba(0,0,0,0.15)';
    A.rr(ctx, bx + 3, by + 5, w, h, 16);
    ctx.fill();
    A.rr(ctx, bx, by, w, h, 16);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - 10, by + h - 1);
    ctx.lineTo(x, by + h + 12);
    ctx.lineTo(x + 10, by + h - 1);
    ctx.fill();
    c.order.forEach((o, i) => {
      const cx = bx + 9 + ic * (i + 0.5), cy = by + ic * 0.55 + 3;
      const d = QP.DISHES[o.dish];
      const img = A.itemImg(d.base, d.tops, ic, false, dpr);
      ctx.globalAlpha = o.done ? 0.35 : 1;
      if (img) ctx.drawImage(img, cx - ic * 0.7, cy - ic * 0.72, ic * 1.4, ic * 1.4);
      ctx.globalAlpha = 1;
      if (o.done) { const ci = A.iconImg('check', 26, dpr); if (ci) ctx.drawImage(ci, cx - 4, cy - 4, 26, 26); }
    });
    // tim kiên nhẫn
    const frac = Math.max(0, c.pat / c.patMax);
    const hearts = Math.ceil(frac * 5 - 0.001);
    const hs = 14;
    const hx0 = x - (5 * hs) / 2;
    for (let i = 0; i < 5; i++) {
      const on = i < hearts;
      const flash = on && hearts <= 2 && i === hearts - 1 && Math.sin(t * 14) > 0;
      const img = A.iconImg(on && !flash ? 'heart' : 'heartEmpty', hs, dpr);
      if (img) ctx.drawImage(img, hx0 + i * hs, by + h - hs - 4, hs, hs);
    }
    ctx.restore();
  }

  function drawProgressRing(ctx, x, y, r, k, color) {
    ctx.lineWidth = r * 0.22;
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    A.ell(ctx, x, y, r, r);
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(x, y, r, -PI / 2, -PI / 2 + PI * 2 * Math.min(1, k));
    ctx.stroke();
  }

  function slotPlate(ctx, r, theme) {
    const cx = r.x + r.w / 2, cy = r.y + r.h * 0.62;
    A.ell(ctx, cx, cy, r.w * 0.48, r.h * 0.22);
    ctx.fillStyle = 'rgba(0,0,0,0.1)';
    ctx.fill();
    A.ell(ctx, cx, cy - 2, r.w * 0.44, r.h * 0.18);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fill();
  }

  function drawStation(ctx, S, st, si, B, t, dpr, trashMode, theme) {
    // nền khối trạm
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    A.rr(ctx, B.x, B.y, B.w, B.h, 18);
    ctx.fill();
    // bếp
    const busy = st.slots.some((sl) => sl.st === 'cook');
    const cb = B.cooker;
    const press = st.anim > 0 ? Math.sin((st.anim / 0.4) * PI) * 0.06 : 0;
    ctx.save();
    ctx.translate(cb.x + cb.w / 2, cb.y + cb.h / 2);
    ctx.scale(1 + press, 1 - press);
    A.drawCooker(ctx, st.id, 0, 0, cb.w, cb.h, t, busy);
    ctx.restore();
    // nhãn tên trạm
    ctx.font = `800 ${Math.round(Math.min(18, cb.h * 0.2))}px "Nunito",system-ui,sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = st.def.name;
    const lw = ctx.measureText(label).width + 16;
    ctx.fillStyle = 'rgba(60,35,20,0.7)';
    A.rr(ctx, cb.x + cb.w / 2 - lw / 2, cb.y + cb.h - 6, lw, 22, 11);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.fillText(label, cb.x + cb.w / 2, cb.y + cb.h + 5);
    // khay topping
    B.tops.forEach((tb) => {
      const img = A.toppingImg(tb.top, tb.w, dpr);
      if (img) ctx.drawImage(img, tb.x + tb.w / 2 - tb.w * 0.55, tb.y + tb.h * 0.45 - tb.w * 0.4, tb.w * 1.1, tb.w * 0.9);
      ctx.font = `800 ${Math.round(Math.min(15, tb.w * 0.17))}px "Nunito",system-ui,sans-serif`;
      ctx.fillStyle = 'rgba(60,35,20,0.85)';
      ctx.fillText(QP.TOPPINGS[tb.top].name, tb.x + tb.w / 2, tb.y + tb.h * 0.45 + tb.w * 0.45);
    });
    // khe món
    st.slots.forEach((sl, j) => {
      const r = B.slots[j];
      slotPlate(ctx, r, theme);
      const cx = r.x + r.w / 2, cy = r.y + r.h / 2;
      const s = r.w * 0.86;
      if (sl.st === 'empty') {
        ctx.globalAlpha = 0.25 + 0.1 * Math.sin(t * 2 + j);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        A.ell(ctx, cx, cy + r.h * 0.12, r.w * 0.36, r.h * 0.15);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.globalAlpha = 1;
        return;
      }
      const pop = sl.pop > 0 ? 1 + Math.sin((sl.pop / 0.35) * PI) * 0.15 : 1;
      const img = A.itemImg(st.id, sl.tops, s, sl.st === 'burnt', dpr);
      ctx.save();
      ctx.translate(cx, cy + r.h * 0.08);
      ctx.scale(pop, pop);
      if (sl.st === 'cook') ctx.globalAlpha = 0.45;
      if (sl.st === 'ready' && st.burn && sl.t > st.burn * 0.6) ctx.translate(Math.sin(t * 40) * 1.5, 0);
      if (img) ctx.drawImage(img, -s * 0.7, -s * 0.72, s * 1.4, s * 1.4);
      ctx.restore();
      if (sl.st === 'cook') {
        drawProgressRing(ctx, cx, cy - r.h * 0.05, r.w * 0.2, sl.t / st.cook, '#2ecc71');
      } else if (sl.st === 'ready') {
        // lấp lánh khi chín
        if (Math.sin(t * 5 + j * 2) > 0.6) A.sparkle(ctx, cx + r.w * 0.3, cy - r.h * 0.3, 7, '#fff8c4');
        if (st.burn) {
          const k = sl.t / st.burn;
          const col = k < 0.5 ? '#f1c40f' : k < 0.8 ? '#ff9f1a' : '#ff3b30';
          drawProgressRing(ctx, r.x + r.w - 10, r.y + 12, 9, k, col);
          if (k > 0.75 && Math.random() < 0.15) R.addPart({ kind: 'smoke', x: cx, y: cy - 10, vx: 0, vy: -40, life: 0.8, size: 6 });
        }
        // chưa đủ topping cho món nào → gợi ý dấu "+"
        const key = QP.keyOf(st.id, sl.tops);
        if (!QP.DISH_BY_KEY[key]) {
          const pi = A.iconImg('plus', 24, dpr);
          if (pi) ctx.drawImage(pi, r.x + r.w - 24, r.y, 24, 24);
        }
      } else if (sl.st === 'burnt') {
        if (Math.random() < 0.2) R.addPart({ kind: 'smoke', x: cx + (Math.random() - 0.5) * 20, y: cy - 10, vx: 0, vy: -50, life: 1, size: 7 });
      }
      if (trashMode && (sl.st === 'ready' || sl.st === 'burnt')) {
        ctx.strokeStyle = `rgba(255,60,60,${0.6 + 0.4 * Math.sin(t * 10)})`;
        ctx.lineWidth = 4;
        A.rr(ctx, r.x + 2, r.y + 2, r.w - 4, r.h - 4, 14);
        ctx.stroke();
      }
    });
  }

  /* HUD trên cùng */
  function drawHud(ctx, S, L, t, dpr, view) {
    const P = L.portrait;
    // nút tạm dừng
    const pb = L.pause;
    const pi = A.iconImg('pause', pb.w, dpr);
    if (pi) ctx.drawImage(pi, pb.x, pb.y, pb.w, pb.h);
    // bảng tiền + thanh mục tiêu
    const x0 = pb.x + pb.w + 12, y0 = 12;
    const w = P ? 330 : 400, h = P ? 64 : 54;
    ctx.fillStyle = 'rgba(40,24,12,0.55)';
    A.rr(ctx, x0, y0, w, h, h / 2);
    ctx.fill();
    const ci = A.iconImg('coin', h - 8, dpr);
    if (ci) ctx.drawImage(ci, x0 + 4, y0 + 4, h - 8, h - 8);
    const shown = Math.round(view.coinShown);
    ctx.font = `900 ${P ? 28 : 26}px "Baloo 2","Nunito",system-ui,sans-serif`;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fff7d6';
    ctx.fillText(shown, x0 + h + 2, y0 + h * 0.36);
    if (S.mode === 'shift') {
      const T = S.P.targets;
      const bx = x0 + h + 2, bw = w - h - 18, by = y0 + h * 0.64, bh = 10;
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      A.rr(ctx, bx, by, bw, bh, 5);
      ctx.fill();
      const k = Math.min(1, shown / T[2]);
      ctx.fillStyle = A.lg(ctx, bx, 0, bx + bw, 0, ['#ffd54f', '#ff9f1a']);
      A.rr(ctx, bx, by, Math.max(bh, bw * k), bh, 5);
      ctx.fill();
      T.forEach((tg, i) => {
        const sx = bx + (bw * tg) / T[2];
        const got = shown >= tg;
        const si = A.iconImg(got ? 'star' : 'starEmpty', 26, dpr);
        const bounce = got && view.starPop[i] > 0 ? 1 + view.starPop[i] * 0.8 : 1;
        if (si) ctx.drawImage(si, sx - 13 * bounce, by + 5 - 13 * bounce, 26 * bounce, 26 * bounce);
      });
      ctx.font = `800 ${P ? 17 : 15}px "Nunito",system-ui,sans-serif`;
      ctx.fillStyle = 'rgba(255,247,214,0.85)';
      ctx.textAlign = 'right';
      ctx.fillText('Mục tiêu ' + T[0], x0 + w - 16, y0 + h * 0.36);
    } else {
      // Vô tận: số khách và mạng
      ctx.font = `800 ${P ? 17 : 15}px "Nunito",system-ui,sans-serif`;
      ctx.fillStyle = 'rgba(255,247,214,0.9)';
      ctx.fillText('Đã phục vụ ' + S.served + ' khách', x0 + h + 2, y0 + h * 0.75);
    }
    // đồng hồ / mạng
    const cx = P ? L.VW - 170 : x0 + w + 14, cw = P ? 158 : 170;
    ctx.fillStyle = 'rgba(40,24,12,0.55)';
    A.rr(ctx, cx, y0, cw, h, h / 2);
    ctx.fill();
    if (S.mode === 'shift') {
      const left = Math.max(0, S.P.duration - S.t);
      const ki = A.iconImg('clock', h - 12, dpr);
      if (ki) ctx.drawImage(ki, cx + 6, y0 + 6, h - 12, h - 12);
      ctx.textAlign = 'left';
      ctx.font = `900 ${P ? 28 : 26}px "Baloo 2","Nunito",system-ui,sans-serif`;
      const urgent = left <= 10 && left > 0;
      ctx.fillStyle = urgent && Math.sin(t * 10) > 0 ? '#ff6b6b' : '#fff7d6';
      const m = Math.floor(left / 60), s = Math.floor(left % 60);
      ctx.fillText(left > 0 ? m + ':' + String(s).padStart(2, '0') : 'Hết giờ', cx + h - 2, y0 + h / 2 + 1);
    } else {
      const lives = QP.BALANCE.ENDLESS_LIVES - S.lost;
      for (let i = 0; i < QP.BALANCE.ENDLESS_LIVES; i++) {
        const hi = A.iconImg(i < lives ? 'heart' : 'heartEmpty', 26, dpr);
        if (hi) ctx.drawImage(hi, cx + 12 + i * 29, y0 + h / 2 - 13, 26, 26);
      }
    }
    // combo
    if (S.combo >= 2 && S.t - S.lastPayT < QP.BALANCE.COMBO_WINDOW) {
      const k = 1 - (S.t - S.lastPayT) / QP.BALANCE.COMBO_WINDOW;
      const bx = P ? x0 : cx + cw + 14, by = P ? y0 + h + 10 : y0 + 4;
      ctx.save();
      ctx.translate(bx + 70, by + 20);
      const sc = 1 + Math.sin(t * 12) * 0.05;
      ctx.scale(sc, sc);
      ctx.font = '900 28px "Baloo 2","Nunito",system-ui,sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#7a2e00';
      ctx.strokeText('Combo x' + S.combo, 0, 0);
      ctx.fillStyle = '#ffd23f';
      ctx.fillText('Combo x' + S.combo, 0, 0);
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-60, 18, 120, 6);
      ctx.fillStyle = '#ffd23f';
      ctx.fillRect(-60, 18, 120 * k, 6);
      ctx.restore();
    }
    // phụ bếp đang làm
    const hs = Object.keys(S.helpers);
    hs.forEach((id, i) => {
      const hx = L.VW - 50 - i * 58, hy = P ? y0 + h + 40 : y0 + h / 2;
      const act = view.helperAct[id] > 0;
      ctx.save();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      A.ell(ctx, hx, hy, 25, 25);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(hx, hy, 25, 0, PI * 2);
      ctx.clip();
      const bob = act ? -Math.abs(Math.sin(t * 14)) * 5 : 0;
      if (id === 'cun') A.drawDog(ctx, hx, hy + 22 + bob, 0.55, t, act);
      else A.drawPerson(ctx, id, hx, hy + 52 + bob, 0.36, { t, mood: act ? 'happy' : 'ok', blink: (t % 3) < 0.1 });
      ctx.restore();
    });
  }

  /* Vẽ toàn bộ một khung hình của ca chơi */
  R.drawGame = function (ctx, S, L, t, dpr, view) {
    const theme = QP.LOCATIONS[S.loc].theme;
    const p = S.mode === 'shift' ? Math.min(1, S.t / S.P.duration) : Math.min(1, S.t / 300);
    // nền phía sau
    A.drawBackground(ctx, theme, L.VW, L.VH, L.counterY + 10, t, p, view.decos);
    // khách
    const order = S.customers.slice().sort((a, b) => (a.st === 'out') - (b.st === 'out'));
    for (const c of order) {
      const pos = customerPos(c, L);
      const ps = personState(c, t, S);
      const breathe = Math.sin(t * 3 + c.seed) * 0.015;
      const hopSq = c.hop > 0 ? -Math.sin((c.hop / 0.4) * PI) * 0.06 : 0;
      ctx.save();
      if (c.st === 'out' && c.mood === 'angry') ctx.globalAlpha = 1 - Math.max(0, c.walk - 0.6) / 0.4;
      A.drawPerson(ctx, c.type, pos.x, pos.y, L.pScale, { t: t + c.seed, mood: ps.mood, blink: ps.blink, bob: pos.bob, squash: breathe + hopSq, walking: pos.walking, wave: c.st === 'pay' });
      ctx.restore();
    }
    // quầy
    A.drawCounterBar(ctx, theme, L.VW, L.counterY, L.barH);
    // bong bóng gọi món
    for (const c of S.customers) {
      if (c.st !== 'wait') continue;
      const pos = customerPos(c, L);
      drawBubble(ctx, c, pos.x, pos.y + pos.bob - 150 * L.pScale - 8, L, t, dpr);
    }
    // bếp
    A.drawKitchen(ctx, theme, L.VW, L.kitchenY, L.VH);
    S.stations.forEach((st, si) => drawStation(ctx, S, st, si, L.stations[si], t, dpr, S.trashMode > 0, theme));
    // nguồn đồ uống
    L.sources.forEach((sr) => {
      ctx.fillStyle = 'rgba(255,255,255,0.18)';
      A.rr(ctx, sr.x, sr.y, sr.w, sr.h, 16);
      ctx.fill();
      const press = view.press[sr.id] > 0 ? Math.sin((view.press[sr.id] / 0.25) * PI) * 0.08 : 0;
      ctx.save();
      ctx.translate(sr.x + sr.w / 2, sr.y + sr.h * 0.44);
      ctx.scale(1 + press, 1 - press);
      A.drawSource(ctx, sr.id, 0, 0, sr.w * 0.9, sr.h * 0.78, t);
      ctx.restore();
      ctx.font = `800 ${Math.round(Math.min(17, sr.h * 0.13))}px "Nunito",system-ui,sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(60,35,20,0.85)';
      ctx.fillText(QP.SOURCES[sr.id].name, sr.x + sr.w / 2, sr.y + sr.h - 10);
    });
    // thùng rác + cún
    const tr = L.trash;
    A.drawTrash(ctx, tr.x + tr.w / 2, tr.y + tr.h * 0.46, Math.min(tr.w, tr.h) * 0.8, t, S.trashMode > 0);
    if (S.trashMode > 0) {
      ctx.strokeStyle = `rgba(255,60,60,${0.6 + 0.4 * Math.sin(t * 10)})`;
      ctx.lineWidth = 4;
      A.rr(ctx, tr.x, tr.y, tr.w, tr.h, 14);
      ctx.stroke();
    }
    if (S.helpers.cun) A.drawDog(ctx, tr.x - 4, tr.y + tr.h - 4, 0.55, t, view.helperAct.cun > 0);

    drawParts(ctx);
    drawHud(ctx, S, L, t, dpr, view);

    // bàn tay gợi ý
    if (view.hint) {
      const r = R.hintRect(S, L, view.hint);
      if (r) {
        const bob = Math.abs(Math.sin(t * 5)) * 14;
        const hi = A.iconImg('hand', 64, dpr);
        ctx.save();
        ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.4 * Math.sin(t * 6)})`;
        ctx.lineWidth = 5;
        A.rr(ctx, r.x - 4, r.y - 4, r.w + 8, r.h + 8, 16);
        ctx.stroke();
        if (hi) ctx.drawImage(hi, r.x + r.w * 0.55, r.y + r.h * 0.45 + bob, 64, 64);
        ctx.restore();
      }
    }
  };

  /* Vùng chạm tương ứng một hành động (cho gợi ý) */
  R.hintRect = function (S, L, a) {
    if (a.k === 'cook') return L.stations[a.s].cooker;
    if (a.k === 'slot') return L.stations[a.s].slots[a.i];
    if (a.k === 'top') return L.stations[a.s].tops.find((tb) => tb.top === a.top);
    if (a.k === 'src') return L.sources.find((s) => s.id === a.id);
    return null;
  };

  /* Chạm vào toạ độ ảo (x,y) → hành động */
  const inside = (r, x, y) => r && x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
  R.hitTest = function (S, L, x, y) {
    if (inside(L.pause, x, y)) return { k: 'pause' };
    for (let si = 0; si < L.stations.length; si++) {
      const B = L.stations[si];
      for (let j = 0; j < B.slots.length; j++) if (inside(B.slots[j], x, y)) return { k: 'slot', s: si, i: j };
      for (const tb of B.tops) if (inside(tb, x, y)) return { k: 'top', s: si, top: tb.top };
      if (inside(B.cooker, x, y)) return { k: 'cook', s: si };
    }
    for (const sr of L.sources) if (inside(sr, x, y)) return { k: 'src', id: sr.id };
    if (inside(L.trash, x, y)) return { k: 'trash' };
    // chạm vùng trống quanh khối trạm (không trúng khe/khay) → coi như nấu
    for (let si = 0; si < L.stations.length; si++) {
      const B = L.stations[si];
      const r = { x: B.x, y: B.cooker.y - 10, w: B.w, h: B.cooker.h + 20 };
      if (inside(r, x, y)) return { k: 'cook', s: si };
    }
    return null;
  };

  /* Toạ độ ảo của khe / nguồn (cho hiệu ứng) */
  R.slotCenter = (L, s, i) => { const r = L.stations[s].slots[i]; return { x: r.x + r.w / 2, y: r.y + r.h / 2 }; };
  R.srcCenter = (L, id) => { const r = L.sources.find((q) => q.id === id); return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2 } : { x: L.VW / 2, y: L.VH / 2 }; };

  /* Cảnh nền cho màn hình menu: quán + đầu bếp vẫy tay */
  R.drawMenuScene = function (ctx, W, H, t, theme) {
    theme = theme || 'phoco';
    const cy = H * 0.62;
    A.drawBackground(ctx, theme, W, H, cy, t, 0.15, []);
    const s = Math.min(W / 900, H / 700) * 1.3;
    A.drawPerson(ctx, 'chef', W < 700 ? W * 0.82 : W * 0.16, cy + 20, s, { t, mood: 'happy', wave: true, bob: -Math.abs(Math.sin(t * 3)) * 8 });
    A.drawCounterBar(ctx, theme, W, cy, 60);
    A.drawKitchen(ctx, theme, W, cy + 60, H);
    const dishes = ['pho_bh', 'bm_tc', 'che_tc', 'mi_quang', 'comtam_db', 'st_dau', 'banhbao'];
    const n = Math.max(3, Math.min(7, Math.floor(W / 150)));
    for (let i = 0; i < n; i++) {
      const x = (W * (i + 0.5)) / n, y = cy + 120 + Math.sin(t * 2 + i) * 8;
      A.drawDish(ctx, dishes[i % dishes.length], x, y, Math.min(110, W / n * 0.7));
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
