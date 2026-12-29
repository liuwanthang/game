/* =====================================================================
   BẢN ĐỒ: TẠO MÀN, VA CHẠM, TÌM ĐƯỜNG (flow field)
   ===================================================================== */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var CB = root.CB;

  /* ---------- Số ngẫu nhiên có hạt giống (để bản đồ cố định mỗi màn) ---------- */
  CB.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };

  /* ---------- Hình học ---------- */
  CB.circleRect = function (x, y, r, R) {
    var nx = Math.max(R.x, Math.min(x, R.x + R.w));
    var ny = Math.max(R.y, Math.min(y, R.y + R.h));
    var dx = x - nx, dy = y - ny;
    return dx * dx + dy * dy < r * r;
  };
  CB.pointInRect = function (x, y, R, pad) {
    pad = pad || 0;
    return x > R.x - pad && x < R.x + R.w + pad && y > R.y - pad && y < R.y + R.h + pad;
  };
  /* Đẩy vòng tròn ra khỏi các hình chữ nhật. Trả về true nếu có va chạm */
  CB.pushOut = function (o, r, rects) {
    var hit = false;
    for (var i = 0; i < rects.length; i++) {
      var R = rects[i];
      if (o.x + r < R.x || o.x - r > R.x + R.w || o.y + r < R.y || o.y - r > R.y + R.h) continue;
      var nx = Math.max(R.x, Math.min(o.x, R.x + R.w));
      var ny = Math.max(R.y, Math.min(o.y, R.y + R.h));
      var dx = o.x - nx, dy = o.y - ny;
      var d2 = dx * dx + dy * dy;
      if (d2 >= r * r) continue;
      hit = true;
      if (d2 > 0.0001) {
        var d = Math.sqrt(d2);
        o.x = nx + dx / d * r;
        o.y = ny + dy / d * r;
      } else {
        // tâm nằm trong hình: đẩy theo trục gần nhất
        var l = o.x - R.x, rr = R.x + R.w - o.x, t = o.y - R.y, b = R.y + R.h - o.y;
        var m = Math.min(l, rr, t, b);
        if (m === l) o.x = R.x - r; else if (m === rr) o.x = R.x + R.w + r;
        else if (m === t) o.y = R.y - r; else o.y = R.y + R.h + r;
      }
    }
    return hit;
  };
  /* Đoạn thẳng có cắt hình chữ nhật không (dùng cho tia laser) */
  CB.rayLen = function (x, y, ang, maxLen, rects) {
    var dx = Math.cos(ang), dy = Math.sin(ang);
    for (var s = 0; s < maxLen; s += 16) {
      var px = x + dx * s, py = y + dy * s;
      for (var i = 0; i < rects.length; i++) if (CB.pointInRect(px, py, rects[i])) return s;
    }
    return maxLen;
  };
  CB.segDist = function (px, py, ax, ay, bx, by) {
    var vx = bx - ax, vy = by - ay;
    var l2 = vx * vx + vy * vy;
    var t = l2 > 0 ? ((px - ax) * vx + (py - ay) * vy) / l2 : 0;
    t = Math.max(0, Math.min(1, t));
    var cx = ax + vx * t - px, cy = ay + vy * t - py;
    return Math.sqrt(cx * cx + cy * cy);
  };

  /* ---------- Tạo màn ---------- */
  CB.buildMap = function (faction, idx) {
    var lv = CB.LEVELS[faction][idx];
    var zone = CB.ZONES[lv.zone];
    var rnd = CB.rng(1234 + idx * 977 + (faction === 'hg' ? 50021 : 0));
    var final = !!lv.final;
    var W = final ? 1800 : 2100 + idx * 20, H = final ? 1300 : 1500;
    var cx = W / 2, cy = H / 2;
    var walls = [], waters = [], hazards = [], decor = [];

    function freeRect(R, margin) {
      if (Math.abs(R.x + R.w / 2 - cx) < 240 + R.w / 2 && Math.abs(R.y + R.h / 2 - cy) < 200 + R.h / 2) return false;
      if (R.x < 80 || R.y < 80 || R.x + R.w > W - 80 || R.y + R.h > H - 80) return false;
      var all = walls.concat(waters);
      for (var i = 0; i < all.length; i++) {
        var o = all[i];
        if (R.x < o.x + o.w + margin && R.x + R.w + margin > o.x && R.y < o.y + o.h + margin && R.y + R.h + margin > o.y) return false;
      }
      return true;
    }

    /* Nước: dải kênh ở cảng (chỉ phi cơ bay qua được) */
    if (zone.hazard === 'water') {
      var nW = 1 + (idx >= 3 ? 1 : 0);
      for (var w = 0; w < nW; w++) {
        var horiz = w % 2 === 0;
        var R = horiz ? { x: 260 + rnd() * 200, y: (w === 0 ? 180 : H - 330), w: W - 900, h: 120 }
                      : { x: (W - 330), y: 260, w: 120, h: H - 700 };
        if (freeRect(R, 60)) waters.push(R);
      }
    }

    /* Chướng ngại vật theo vùng */
    var count = { building: 15, rock: 16, container: 18, basalt: 15, module: 13, pillar: 10 }[zone.obst] || 14;
    var tries = 0;
    while (walls.length < count && tries < 600) {
      tries++;
      var ww, hh;
      switch (zone.obst) {
        case 'building': ww = 120 + rnd() * 140; hh = 110 + rnd() * 120; break;
        case 'container': if (rnd() < 0.5) { ww = 170 + rnd() * 60; hh = 62; } else { ww = 62; hh = 170 + rnd() * 60; } break;
        case 'rock': case 'basalt': ww = 70 + rnd() * 90; hh = 60 + rnd() * 80; break;
        case 'module': ww = 110 + rnd() * 70; hh = 100 + rnd() * 60; break;
        default: ww = 80; hh = 80;
      }
      var R2 = { x: Math.round(rnd() * (W - ww)), y: Math.round(rnd() * (H - hh)), w: Math.round(ww), h: Math.round(hh), seed: rnd() };
      if (freeRect(R2, 120)) walls.push(R2);
    }
    if (final) {
      // pháo đài: 8 cột đối xứng quanh tâm
      walls.length = 0;
      for (var k = 0; k < 8; k++) {
        var a = k / 8 * Math.PI * 2 + Math.PI / 8;
        walls.push({ x: Math.round(cx + Math.cos(a) * 470 - 40), y: Math.round(cy + Math.sin(a) * 380 - 40), w: 80, h: 80, seed: rnd() });
      }
    }

    /* Vùng nguy hiểm (cát lún, dung nham, sàn điện) */
    var hz = zone.hazard;
    var nH = final ? 4 : Math.min(6, 2 + Math.floor(idx / 2));
    if (hz === 'sand' || hz === 'lava') {
      for (var h = 0, t2 = 0; h < nH && t2 < 300; t2++) {
        var r = 70 + rnd() * 70;
        var hx = r + 60 + rnd() * (W - 2 * r - 120), hy = r + 60 + rnd() * (H - 2 * r - 120);
        if (Math.hypot(hx - cx, hy - cy) < 260 + r) continue;
        var bad = false;
        for (var q = 0; q < walls.length; q++) if (CB.circleRect(hx, hy, r + 20, walls[q])) { bad = true; break; }
        for (q = 0; q < hazards.length && !bad; q++) if (Math.hypot(hx - hazards[q].x, hy - hazards[q].y) < r + hazards[q].r + 40) bad = true;
        if (bad) continue;
        hazards.push({ type: hz, x: hx, y: hy, r: r, seed: rnd() });
        h++;
      }
    } else if (hz === 'elec') {
      for (var e = 0, t3 = 0; e < nH && t3 < 300; t3++) {
        var R3 = { x: Math.round(100 + rnd() * (W - 340)), y: Math.round(100 + rnd() * (H - 300)), w: 140, h: 100 };
        if (!freeRect(R3, 40)) continue;
        var ok = true;
        for (q = 0; q < hazards.length; q++) {
          var o = hazards[q];
          if (R3.x < o.x + o.w + 40 && R3.x + R3.w + 40 > o.x && R3.y < o.y + o.h + 40 && R3.y + R3.h + 40 > o.y) ok = false;
        }
        if (!ok) continue;
        R3.type = 'elec'; R3.phase = rnd() * 4;
        hazards.push(R3); e++;
      }
    }

    /* Đồ trang trí (chỉ để vẽ) */
    for (var d = 0; d < 70; d++) decor.push({ x: rnd() * W, y: rnd() * H, s: rnd(), k: Math.floor(rnd() * 4) });

    var map = { W: W, H: H, walls: walls, waters: waters, hazards: hazards, decor: decor, zone: zone, zoneIdx: lv.zone, seed: Math.floor(rnd() * 1e9) };
    map.ground = walls.concat(waters); // chặn đi bộ
    CB.buildGrid(map);
    return map;
  };

  /* ---------- Lưới tìm đường ---------- */
  var CS = 50;
  CB.GRID_CS = CS;
  CB.buildGrid = function (map) {
    var gw = Math.ceil(map.W / CS), gh = Math.ceil(map.H / CS);
    var block = new Uint8Array(gw * gh);
    for (var gy = 0; gy < gh; gy++) for (var gx = 0; gx < gw; gx++) {
      var x = gx * CS + CS / 2, y = gy * CS + CS / 2;
      for (var i = 0; i < map.ground.length; i++) if (CB.pointInRect(x, y, map.ground[i], 18)) { block[gy * gw + gx] = 1; break; }
    }
    map.gw = gw; map.gh = gh; map.block = block;
    map.dist = new Int32Array(gw * gh);
    map.queue = new Int32Array(gw * gh);
  };
  /* BFS từ vị trí người chơi */
  CB.flowField = function (map, px, py) {
    var gw = map.gw, gh = map.gh, dist = map.dist, block = map.block, Q = map.queue;
    dist.fill(-1);
    var sx = Math.max(0, Math.min(gw - 1, Math.floor(px / CS)));
    var sy = Math.max(0, Math.min(gh - 1, Math.floor(py / CS)));
    var start = sy * gw + sx;
    if (block[start]) {
      // tìm ô trống gần nhất
      var best = -1, bd = 1e9;
      for (var j = 0; j < gw * gh; j++) if (!block[j]) {
        var dx = (j % gw) - sx, dy = Math.floor(j / gw) - sy, dd = dx * dx + dy * dy;
        if (dd < bd) { bd = dd; best = j; }
      }
      if (best < 0) return;
      start = best;
    }
    var h = 0, t = 0;
    dist[start] = 0; Q[t++] = start;
    while (h < t) {
      var c = Q[h++], cx = c % gw, cy = (c - cx) / gw, nd = dist[c] + 1;
      if (cx > 0 && dist[c - 1] < 0 && !block[c - 1]) { dist[c - 1] = nd; Q[t++] = c - 1; }
      if (cx < gw - 1 && dist[c + 1] < 0 && !block[c + 1]) { dist[c + 1] = nd; Q[t++] = c + 1; }
      if (cy > 0 && dist[c - gw] < 0 && !block[c - gw]) { dist[c - gw] = nd; Q[t++] = c - gw; }
      if (cy < gh - 1 && dist[c + gw] < 0 && !block[c + gw]) { dist[c + gw] = nd; Q[t++] = c + gw; }
    }
  };
  /* Hướng đi theo lưới. Trả về góc, hoặc null nếu nên đi thẳng */
  CB.flowDir = function (map, x, y) {
    var gw = map.gw, gh = map.gh, dist = map.dist;
    var gx = Math.floor(x / CS), gy = Math.floor(y / CS);
    if (gx < 0 || gy < 0 || gx >= gw || gy >= gh) return null;
    var c = gy * gw + gx, d0 = dist[c];
    if (d0 >= 0 && d0 <= 1) return null;
    var best = -1, bd = d0 < 0 ? 1e9 : d0;
    for (var oy = -1; oy <= 1; oy++) for (var ox = -1; ox <= 1; ox++) {
      if (!ox && !oy) continue;
      var nx = gx + ox, ny = gy + oy;
      if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
      var n = ny * gw + nx, v = dist[n];
      if (v < 0) continue;
      // không đi chéo qua góc tường
      if (ox && oy && (dist[gy * gw + nx] < 0 || dist[ny * gw + gx] < 0)) continue;
      if (v < bd) { bd = v; best = n; }
    }
    if (best < 0) return null;
    var tx = (best % gw) * CS + CS / 2, ty = Math.floor(best / gw) * CS + CS / 2;
    return Math.atan2(ty - y, tx - x);
  };
  CB.cellReachable = function (map, x, y) {
    var gx = Math.floor(x / CS), gy = Math.floor(y / CS);
    if (gx < 0 || gy < 0 || gx >= map.gw || gy >= map.gh) return false;
    return map.dist[gy * map.gw + gx] >= 0;
  };
})();
