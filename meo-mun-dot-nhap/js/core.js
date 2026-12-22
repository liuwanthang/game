/*
 * MÈO MUN ĐỘT NHẬP - LÕI LUẬT CHƠI (không dùng canvas, chạy được cả trong trình duyệt lẫn node)
 * ------------------------------------------------------------------------------------------
 * File này gồm:
 *   1. CFG      : khối hằng số cân bằng (tầm nhìn, thời gian bị đánh lạc hướng, giá gợi ý...)
 *   2. parse    : đọc dữ liệu màn chơi (bản đồ chữ + danh sách kẻ canh)
 *   3. step     : xử lý 1 lượt (mèo hành động -> kẻ canh hành động -> kiểm tra bị phát hiện)
 *   4. vision   : tính các ô mà một kẻ canh đang nhìn thấy
 *   5. solve    : bộ giải BFS dùng cho nút Gợi ý và để kiểm tra mọi màn đều giải được
 *
 * LƯU Ý: các màn trong levels.js đã được kiểm tra bằng đúng các thông số dưới đây.
 * Nếu đổi tầm nhìn / số lượt bị lạc hướng, hãy chạy lại:  node tools/verify.mjs
 */
(function (root) {
  'use strict';

  // ======================= 1. KHỐI HẰNG SỐ CÂN BẰNG =======================
  const CFG = {
    // Tầm nhìn (số ô) của từng loại kẻ canh
    BV_RANGE: 4,        // Bác Bảo Vệ: nhìn thẳng phía trước
    QUAY_RANGE: 3,      // Chú Gác Cổng: đứng yên, quay đầu theo nhịp
    DEN_RANGE: 5,       // Đèn Rọi: chiếu xa, không bị đánh lạc hướng
    TI_RANGE: 2,        // Thằng Tí: chạy 2 ô mỗi lượt, nhìn gần
    TI_STEPS: 2,
    NGONG_SIDE: 2,      // Ngỗng Trắng: nhìn hai bên hông
    NGONG_FRONT: 1,
    BOSS_RANGE: 4,      // Trùm: chùm nhìn rộng 3 ô
    // Kỹ năng
    MEOW_RADIUS: 4,     // Kêu Meo: kẻ canh trong bán kính này (đếm ô ngang + dọc) quay về phía mèo
    MEOW_FREEZE: 2,     // ... và đứng im bấy nhiêu lượt
    BOSS_FREEZE: 1,     // Trùm chỉ đứng im 1 lượt
    TANGLE_TURNS: 3,    // Lăn Len: kẻ canh giẫm phải cuộn len bị rối, đứng im và không nhìn được
    // Gợi ý & sao
    HINT_STEPS: 3,      // số bước đi mà 1 lần gợi ý cho xem
    HINT_COST: 3,       // giá 1 lần gợi ý (cá nhỏ), sau khi dùng hết lượt miễn phí
    HINT_FREE_PER_LEVEL: 1,
    SOLVER_CAP: 260000, // số trạng thái tối đa bộ giải được thử (trình duyệt)
  };

  // Hướng: 0 = lên, 1 = phải, 2 = xuống, 3 = trái
  const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];
  const DIRC = { U: 0, R: 1, D: 2, L: 3 };
  const DIRS = 'URDL';

  // Loại ô
  const T = { FLOOR: 0, WALL: 1, BUSH: 2, WATER: 3, FENCE: 4, SLIP: 5, PIPE: 6 };

  // Loại kẻ canh dạng đi tuần theo đường cố định
  const PATROL = { bv: 1, ngong: 1, ti: 1, boss: 1 };
  const DISTRACT = { bv: 1, ngong: 1, ti: 1, boss: 1, quay: 1 };

  // ======================= 2. ĐỌC MÀN CHƠI =======================
  function parse(L) {
    const H = L.map.length, W = L.map[0].length, N = W * H;
    const tile = new Uint8Array(N);
    const itemAt = new Int16Array(N).fill(-1);
    const items = [];
    const crates = [];
    const pipes = {};
    const pipeId = new Int8Array(N);
    let start = -1, exit = -1;
    for (let y = 0; y < H; y++) {
      const row = L.map[y];
      if (row.length !== W) throw new Error('Hàng ' + y + ' sai độ dài ở màn ' + L.id);
      for (let x = 0; x < W; x++) {
        const ch = row[x], c = y * W + x;
        let t = T.FLOOR;
        switch (ch) {
          case '#': t = T.WALL; break;
          case '*': t = T.BUSH; break;
          case '~': t = T.WATER; break;
          case '=': t = T.FENCE; break;
          case '_': t = T.SLIP; break;
          case 'B': crates.push(c); break;
          case 'F': case 'o': case 'c':
            itemAt[c] = items.length; items.push({ cell: c, kind: ch }); break;
          case 'S': start = c; break;
          case 'E': exit = c; break;
          case '1': case '2': case '3': case '4':
            t = T.PIPE; (pipes[ch] = pipes[ch] || []).push(c); pipeId[c] = +ch; break;
        }
        tile[c] = t;
      }
    }
    if (exit < 0) exit = start;
    const partner = new Int16Array(N).fill(-1);
    for (const k in pipes) {
      const p = pipes[k];
      if (p.length === 2) { partner[p[0]] = p[1]; partner[p[1]] = p[0]; }
    }
    let reqMask = 0, optMask = 0, collarMask = 0;
    items.forEach((it, i) => {
      if (it.kind === 'F') reqMask |= 1 << i;
      else if (it.kind === 'o') optMask |= 1 << i;
      else collarMask |= 1 << i;
    });
    const P = {
      id: L.id, W, H, N, tile, itemAt, pipeId, items, start, exit, partner,
      reqMask, optMask, collarMask, crates0: crates.sort((a, b) => a - b),
      skills: Object.assign({ meo: 0, nhay: 0, len: 0, dung: 0, gam: 0 }, L.skills || {}),
      guards: [], gOff: [], gLen: 0, hasCam: false,
    };
    let off = 0;
    for (const g0 of (L.guards || [])) {
      const g = { t: g0.t, name: g0.name };
      if (PATROL[g.t]) {
        g.seq = expandPath(P, g0.p, g0.m || 'pp');
        g.d0 = g0.d != null ? g0.d : 2;
        g.i0 = g0.i || 0;
        g.size = 4;           // [i, fz, fd, tg]
      } else if (g.t === 'quay' || g.t === 'den') {
        g.cell = g0.x + g0.y * W;
        g.s = g0.s.split('').map(Number);
        g.k0 = g0.k || 0;
        g.size = 4;           // [k, fz, fd, dis]
        if (g.t === 'den') P.hasCam = true;
      } else if (g.t === 'cho') {
        g.cell = g0.x + g0.y * W;
        g.sl = g0.s; g.aw = g0.a; g.ph0 = g0.ph || 0;
        g.size = 1;           // [ph]
      } else if (g.t === 'robot') {
        g.c0 = g0.x + g0.y * W; g.d0 = g0.d || 0;
        g.size = 3;           // [cell, d, tg]
      } else throw new Error('Kẻ canh lạ: ' + g.t);
      P.guards.push(g); P.gOff.push(off); off += g.size;
    }
    P.gLen = off;
    return P;
  }

  // Biến danh sách điểm mốc thành chuỗi ô đi tuần (vòng lặp)
  function expandPath(P, pts, mode) {
    const W = P.W;
    const cells = [pts[0][0] + pts[0][1] * W];
    const pp = pts.slice();
    if (mode === 'loop') pp.push(pts[0]);
    for (let i = 1; i < pp.length; i++) {
      let [x, y] = pp[i - 1];
      const [tx, ty] = pp[i];
      if (x !== tx && y !== ty) throw new Error('Đường tuần không thẳng ở màn ' + P.id);
      while (x !== tx || y !== ty) {
        x += Math.sign(tx - x); y += Math.sign(ty - y);
        cells.push(x + y * W);
      }
    }
    if (mode === 'loop') { cells.pop(); return cells; }
    if (cells.length <= 1) return cells;
    // đi tới rồi đi lui
    return cells.concat(cells.slice(1, -1).reverse());
  }

  function initState(P) {
    const g = new Array(P.gLen).fill(0);
    P.guards.forEach((G, i) => {
      const o = P.gOff[i];
      if (PATROL[G.t]) { g[o] = G.i0 % G.seq.length; }
      else if (G.t === 'quay' || G.t === 'den') { g[o] = G.k0 % G.s.length; }
      else if (G.t === 'cho') { g[o] = G.ph0; }
      else if (G.t === 'robot') { g[o] = G.c0; g[o + 1] = G.d0; }
    });
    const sk = P.skills;
    return {
      cat: P.start, items: 0,
      ch: [sk.meo | 0, sk.nhay | 0, sk.len | 0, sk.dung | 0],
      g, crates: P.crates0.slice(), yarn: [], bridges: [], t: 0,
    };
  }

  function clone(s) {
    return {
      cat: s.cat, items: s.items, ch: s.ch.slice(), g: s.g.slice(),
      crates: s.crates.slice(), yarn: s.yarn.slice(), bridges: s.bridges.slice(), t: s.t,
    };
  }

  function key(s) {
    return s.cat + ',' + s.items + ',' + s.ch.join(',') + '|' + s.g.join(',') + '|' +
      s.crates.join(',') + '|' + s.yarn.join(',') + '|' + s.bridges.join(',');
  }

  // ======================= TIỆN ÍCH Ô =======================
  function nb(P, c, d) {
    const x = c % P.W + DX[d], y = (c / P.W | 0) + DY[d];
    if (x < 0 || y < 0 || x >= P.W || y >= P.H) return -1;
    return x + y * P.W;
  }
  const has = (arr, c) => arr.indexOf(c) >= 0;
  function sortedInsert(arr, c) { arr.push(c); arr.sort((a, b) => a - b); }
  function remove(arr, c) { const i = arr.indexOf(c); if (i >= 0) arr.splice(i, 1); }

  // Mèo đứng được (chưa xét kẻ canh, thùng)
  function catStatic(P, s, c) {
    const t = P.tile[c];
    if (t === T.WALL || t === T.FENCE) return false;
    if (t === T.WATER) return has(s.bridges, c);
    return true;
  }

  // Vị trí & hướng nhìn hiện tại của kẻ canh thứ i
  function gCell(P, s, i) {
    const G = P.guards[i], o = P.gOff[i];
    if (PATROL[G.t]) return G.seq[s.g[o]];
    if (G.t === 'robot') return s.g[o];
    return G.cell;
  }
  function gFace(P, s, i) {
    const G = P.guards[i], o = P.gOff[i];
    if (PATROL[G.t]) {
      if (s.g[o + 1] > 0) return s.g[o + 2];
      const n = G.seq.length;
      if (n <= 1) return G.d0;
      return dirOf(P, G.seq[s.g[o]], G.seq[(s.g[o] + 1) % n]);
    }
    if (G.t === 'quay' || G.t === 'den') {
      if (s.g[o + 1] > 0) return s.g[o + 2];
      return G.s[s.g[o]];
    }
    if (G.t === 'robot') return s.g[o + 1];
    return 2;
  }
  function dirOf(P, a, b) {
    const ax = a % P.W, ay = a / P.W | 0, bx = b % P.W, by = b / P.W | 0;
    if (bx > ax) return 1; if (bx < ax) return 3; if (by > ay) return 2; return 0;
  }
  function dogAwake(P, s, i) {
    const G = P.guards[i];
    return s.g[P.gOff[i]] >= G.sl;
  }
  function gActive(P, s, i) {
    const G = P.guards[i], o = P.gOff[i];
    if (PATROL[G.t]) return s.g[o + 3] === 0;
    if (G.t === 'den') return s.g[o + 3] === 0;
    if (G.t === 'quay') return true;
    if (G.t === 'cho') return dogAwake(P, s, i);
    if (G.t === 'robot') return s.g[o + 2] === 0;
    return true;
  }

  // Bảng ô có kẻ canh đứng (mèo không bước vào được)
  // (trả về đối tượng có hàm at(c): chỉ số kẻ canh đứng ở ô c, hoặc -1)
  function occupancy(P, s) {
    const n = P.guards.length, cells = new Array(n);
    for (let i = 0; i < n; i++) cells[i] = gCell(P, s, i);
    return { cells, at: (c) => cells.indexOf(c) };
  }

  // ======================= 4. TẦM NHÌN =======================
  function ray(P, s, c, d, range, out) {
    let cur = c;
    for (let k = 1; k <= range; k++) {
      cur = nb(P, cur, d);
      if (cur < 0) return;
      const t = P.tile[cur];
      if (t === T.WALL) return;
      if (has(s.crates, cur)) return;
      out.push(cur);
      if (t === T.BUSH) return;
    }
  }

  // Trả về mảng ô kẻ canh i đang nhìn thấy (chó: các ô quanh nó khi thức)
  function vision(P, s, i) {
    const G = P.guards[i], out = [];
    if (!gActive(P, s, i)) return out;
    const c = gCell(P, s, i), d = gFace(P, s, i);
    switch (G.t) {
      case 'bv': ray(P, s, c, d, CFG.BV_RANGE, out); break;
      case 'quay': ray(P, s, c, d, CFG.QUAY_RANGE, out); break;
      case 'den': ray(P, s, c, d, CFG.DEN_RANGE, out); break;
      case 'ti': ray(P, s, c, d, CFG.TI_RANGE, out); break;
      case 'ngong':
        ray(P, s, c, (d + 1) % 4, CFG.NGONG_SIDE, out);
        ray(P, s, c, (d + 3) % 4, CFG.NGONG_SIDE, out);
        ray(P, s, c, d, CFG.NGONG_FRONT, out);
        break;
      case 'boss': {
        ray(P, s, c, d, CFG.BOSS_RANGE, out);
        for (const side of [1, 3]) {
          const b = nb(P, c, (d + side) % 4);
          if (b < 0 || P.tile[b] === T.WALL || has(s.crates, b)) continue;
          ray(P, s, b, d, CFG.BOSS_RANGE - 1, out);
        }
        break;
      }
      case 'cho': {
        const x = c % P.W, y = c / P.W | 0;
        for (let yy = y - 1; yy <= y + 1; yy++) for (let xx = x - 1; xx <= x + 1; xx++) {
          if ((xx !== x || yy !== y) && xx >= 0 && yy >= 0 && xx < P.W && yy < P.H) {
            const q = xx + yy * P.W;
            if (P.tile[q] !== T.WALL) out.push(q);
          }
        }
        break;
      }
    }
    return out;
  }

  // Kiểm tra mèo có bị phát hiện không. Trả về chỉ số kẻ canh + 1, hoặc 0.
  function detect(P, s, hidden) {
    for (let i = 0; i < P.guards.length; i++) {
      const G = P.guards[i];
      if (G.t === 'robot') continue;
      if (G.t === 'cho') {
        if (!dogAwake(P, s, i)) continue;
        const c = G.cell, x = c % P.W, y = c / P.W | 0, cx = s.cat % P.W, cy = s.cat / P.W | 0;
        if (Math.abs(x - cx) <= 1 && Math.abs(y - cy) <= 1) return i + 1; // chó đánh hơi, nấp cũng không thoát
        continue;
      }
      if (hidden) continue;
      if (vision(P, s, i).indexOf(s.cat) >= 0) return i + 1;
    }
    return 0;
  }

  // ======================= 3. MỘT LƯỢT CHƠI =======================
  // a: 'U','R','D','L' đi; 'W' chờ; 'M' kêu meo; 'J?' nhảy xa; 'Y?' lăn len; 'P' đứng hình; 'G' gặm dây
  // Trả về { s, r: 'ok'|'caught'|'win'|'bad', by, how, ev }
  // ghost = true: chỉ để xem trước kẻ canh sẽ đi đâu (không xét thắng/thua)
  function step(P, S, a, wantEv, ghost) {
    const s = clone(S);
    const ev = wantEv ? { path: [S.cat], push: null, pick: [], meow: false, yarn: -1, gnaw: [], pose: false, tangle: [], sink: -1 } : null;
    const occ = occupancy(P, s);
    let hidden = false;
    const k = a[0];

    const crateFree = (c) => c >= 0 && P.tile[c] !== T.WALL && P.tile[c] !== T.FENCE && P.tile[c] !== T.BUSH &&
      P.tile[c] !== T.PIPE && P.itemAt[c] < 0 && c !== P.exit && c !== P.start && occ.at(c) < 0 &&
      !has(s.crates, c) && !has(s.yarn, c) && (P.tile[c] !== T.WATER || has(s.bridges, c));

    const slideAndPipe = (d) => {
      let guard = 0;
      while (P.tile[s.cat] === T.SLIP && guard++ < 50) {
        const n = nb(P, s.cat, d);
        if (n < 0 || !catStatic(P, s, n) || occ.at(n) >= 0 || has(s.crates, n)) break;
        s.cat = n; if (ev) ev.path.push(n);
      }
      if (P.tile[s.cat] === T.PIPE) {
        const q = P.partner[s.cat];
        if (q >= 0 && occ.at(q) < 0 && !has(s.crates, q)) { s.cat = q; if (ev) { ev.pipe = true; ev.path.push(q); } }
      }
    };

    if (k === 'U' || k === 'R' || k === 'D' || k === 'L') {
      const d = DIRC[k];
      const t = nb(P, s.cat, d);
      if (t < 0 || !catStatic(P, s, t) || occ.at(t) >= 0) return { s: S, r: 'bad' };
      if (has(s.crates, t)) {
        const t2 = nb(P, t, d);
        if (t2 < 0) return { s: S, r: 'bad' };
        if (P.tile[t2] === T.WATER && !has(s.bridges, t2) && occ.at(t2) < 0) {
          remove(s.crates, t); sortedInsert(s.bridges, t2);
          if (ev) { ev.push = [t, t2]; ev.sink = t2; }
        } else if (crateFree(t2)) {
          remove(s.crates, t); sortedInsert(s.crates, t2);
          if (ev) ev.push = [t, t2];
        } else return { s: S, r: 'bad' };
      }
      s.cat = t; if (ev) ev.path.push(t);
      slideAndPipe(d);
    } else if (k === 'W') {
      // chờ
    } else if (k === 'M') {
      if (s.ch[0] <= 0) return { s: S, r: 'bad' };
      s.ch[0]--;
      const cx = s.cat % P.W, cy = s.cat / P.W | 0;
      for (let i = 0; i < P.guards.length; i++) {
        const G = P.guards[i];
        if (!DISTRACT[G.t]) continue;
        const o = P.gOff[i];
        if (PATROL[G.t] && s.g[o + 3] > 0) continue; // đang rối len
        const c = gCell(P, s, i), gx = c % P.W, gy = c / P.W | 0;
        const dx = cx - gx, dy = cy - gy;
        if (Math.abs(dx) + Math.abs(dy) > CFG.MEOW_RADIUS) continue;
        const fd = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 1 : 3) : (dy > 0 ? 2 : 0);
        s.g[o + 1] = G.t === 'boss' ? CFG.BOSS_FREEZE : CFG.MEOW_FREEZE;
        s.g[o + 2] = fd;
      }
      if (ev) ev.meow = true;
    } else if (k === 'J') {
      if (s.ch[1] <= 0) return { s: S, r: 'bad' };
      const d = DIRC[a[1]];
      const m = nb(P, s.cat, d);
      if (m < 0 || P.tile[m] === T.WALL || occ.at(m) >= 0) return { s: S, r: 'bad' };
      const t = nb(P, m, d);
      if (t < 0 || !catStatic(P, s, t) || occ.at(t) >= 0 || has(s.crates, t)) return { s: S, r: 'bad' };
      s.ch[1]--;
      s.cat = t; if (ev) { ev.path.push(t); ev.jump = true; }
      slideAndPipe(d);
    } else if (k === 'Y') {
      if (s.ch[2] <= 0) return { s: S, r: 'bad' };
      const d = DIRC[a[1]];
      const t = nb(P, s.cat, d);
      if (t < 0 || (P.tile[t] !== T.FLOOR && P.tile[t] !== T.SLIP) || P.itemAt[t] >= 0 || t === P.exit || t === P.start ||
        occ.at(t) >= 0 || has(s.crates, t) || has(s.yarn, t)) return { s: S, r: 'bad' };
      s.ch[2]--;
      sortedInsert(s.yarn, t);
      if (ev) ev.yarn = t;
    } else if (k === 'P') {
      if (s.ch[3] <= 0) return { s: S, r: 'bad' };
      s.ch[3]--;
      hidden = true;
      if (ev) ev.pose = true;
    } else if (k === 'G') {
      if (!P.skills.gam) return { s: S, r: 'bad' };
      let any = false;
      for (let i = 0; i < P.guards.length; i++) {
        const G = P.guards[i];
        if (G.t !== 'den' || s.g[P.gOff[i] + 3]) continue;
        const c = G.cell;
        if (Math.abs(c % P.W - s.cat % P.W) + Math.abs((c / P.W | 0) - (s.cat / P.W | 0)) === 1) {
          s.g[P.gOff[i] + 3] = 1; any = true; if (ev) ev.gnaw.push(i);
        }
      }
      if (!any) return { s: S, r: 'bad' };
    } else return { s: S, r: 'bad' };

    s.t++;
    // nhặt đồ
    const ii = P.itemAt[s.cat];
    if (ii >= 0 && !(s.items & (1 << ii))) { s.items |= 1 << ii; if (ev) ev.pick.push(ii); }
    // về tới ổ với đủ cá lớn -> thắng
    if (!ghost && s.cat === P.exit && (s.items & P.reqMask) === P.reqMask) return { s, r: 'win', ev };

    if (P.tile[s.cat] === T.BUSH) hidden = true;
    let by = ghost ? 0 : detect(P, s, hidden);
    if (by) return { s, r: 'caught', by: by - 1, how: 'sight', ev, phase: 1 };

    // ---- kẻ canh hành động ----
    const occ2 = occupancy(P, s);
    for (let i = 0; i < P.guards.length; i++) {
      const G = P.guards[i], o = P.gOff[i], g = s.g;
      if (PATROL[G.t]) {
        if (g[o + 3] > 0) { g[o + 3]--; continue; }
        if (g[o + 1] > 0) { g[o + 1]--; continue; }
        const n = G.seq.length;
        if (n <= 1) continue;
        const steps = G.t === 'ti' ? CFG.TI_STEPS : 1;
        for (let st = 0; st < steps; st++) {
          const ni = (g[o] + 1) % n, nc = G.seq[ni];
          if (has(s.crates, nc)) break;
          if (has(s.yarn, nc)) {
            remove(s.yarn, nc); g[o + 3] = CFG.TANGLE_TURNS; if (ev) ev.tangle.push(i); break;
          }
          g[o] = ni;
          if (nc === s.cat && !ghost) return { s, r: 'caught', by: i, how: 'touch', ev, phase: 2 };
        }
      } else if (G.t === 'quay') {
        if (g[o + 1] > 0) { g[o + 1]--; continue; }
        g[o] = (g[o] + 1) % G.s.length;
      } else if (G.t === 'den') {
        if (g[o + 3]) continue;
        g[o] = (g[o] + 1) % G.s.length;
      } else if (G.t === 'cho') {
        g[o] = (g[o] + 1) % (G.sl + G.aw);
      } else if (G.t === 'robot') {
        if (g[o + 2] > 0) { g[o + 2]--; continue; }
        const c = g[o];
        for (let tr = 0; tr < 4; tr++) {
          const d = (g[o + 1] + tr) % 4;
          const nc = nb(P, c, d);
          if (nc < 0) continue;
          const t = P.tile[nc];
          if (t === T.WALL || t === T.BUSH || t === T.FENCE || (t === T.WATER && !has(s.bridges, nc))) continue;
          if (has(s.crates, nc)) continue;
          const oc = occ2.at(nc);
          if (oc >= 0 && !PATROL[P.guards[oc].t] && P.guards[oc].t !== 'robot') continue;
          g[o + 1] = d;
          if (has(s.yarn, nc)) { remove(s.yarn, nc); g[o + 2] = CFG.TANGLE_TURNS; if (ev) ev.tangle.push(i); break; }
          g[o] = nc;
          if (nc === s.cat && !ghost) return { s, r: 'caught', by: i, how: 'touch', ev, phase: 2 };
          break;
        }
      }
    }
    by = ghost ? 0 : detect(P, s, hidden);
    if (by) return { s, r: 'caught', by: by - 1, how: 'sight', ev, phase: 2 };
    return { s, r: 'ok', ev };
  }

  // Danh sách hành động có thể thử (cho bộ giải)
  function actionsFor(P, s) {
    const a = ['U', 'R', 'D', 'L', 'W'];
    if (s.ch[0] > 0) a.push('M');
    if (s.ch[1] > 0) a.push('JU', 'JR', 'JD', 'JL');
    if (s.ch[2] > 0) a.push('YU', 'YR', 'YD', 'YL');
    if (s.ch[3] > 0) a.push('P');
    if (P.skills.gam && P.hasCam) a.push('G');
    return a;
  }

  // ======================= 5. BỘ GIẢI (A*) =======================
  // Khoảng cách "lý tưởng" (bỏ qua kẻ canh) từ mọi ô tới ô đích, dùng làm hàm ước lượng cho A*
  function distMap(P, target) {
    const N = P.N, d = new Float32Array(N).fill(1e9);
    const leap = P.skills.nhay > 0, crates = P.crates0.length > 0;
    const pass = (c) => {
      const t = P.tile[c];
      if (t === T.WALL) return false;
      if (t === T.FENCE) return leap;
      if (t === T.WATER) return leap || crates;
      return true;
    };
    d[target] = 0;
    const q = [target];
    // Dijkstra đơn giản (bản đồ nhỏ)
    while (q.length) {
      let bi = 0;
      for (let i = 1; i < q.length; i++) if (d[q[i]] < d[q[bi]]) bi = i;
      const c = q.splice(bi, 1)[0];
      const nbrs = [];
      for (let k = 0; k < 4; k++) { const n = nb(P, c, k); if (n >= 0 && pass(n)) nbrs.push([n, P.tile[n] === T.SLIP || P.tile[c] === T.SLIP ? 0 : 1]); }
      if (P.partner[c] >= 0) nbrs.push([P.partner[c], 0]);
      for (const [n, w] of nbrs) {
        if (d[c] + w < d[n]) { d[n] = d[c] + w; q.push(n); }
      }
    }
    if (leap) for (let i = 0; i < N; i++) d[i] = Math.ceil(d[i] / 2);
    return d;
  }

  function heapPush(h, item) {
    h.push(item); let i = h.length - 1;
    while (i > 0) { const p = (i - 1) >> 1; if (less(h[i], h[p])) { const t = h[i]; h[i] = h[p]; h[p] = t; i = p; } else break; }
  }
  function heapPop(h) {
    const top = h[0], last = h.pop();
    if (h.length) {
      h[0] = last; let i = 0;
      for (;;) {
        const l = 2 * i + 1, r = l + 1; let m = i;
        if (l < h.length && less(h[l], h[m])) m = l;
        if (r < h.length && less(h[r], h[m])) m = r;
        if (m === i) break;
        const t = h[i]; h[i] = h[m]; h[m] = t; i = m;
      }
    }
    return top;
  }
  // so sánh: f nhỏ trước, cùng f thì g lớn trước
  function less(a, b) { return a[0] < b[0] || (a[0] === b[0] && a[1] > b[1]); }

  // need: các vật phẩm phải nhặt trước khi về ổ (mặc định: cá lớn)
  // Trả về { path: [hành động...], explored } hoặc { path: null, explored, capped }
  function solve(P, S0, opt) {
    opt = opt || {};
    const need = opt.need != null ? opt.need : P.reqMask;
    const cap = opt.cap || CFG.SOLVER_CAP;
    if (!P._dExit) {
      P._dExit = distMap(P, P.exit);
      P._dItem = P.items.map((it) => distMap(P, it.cell));
    }
    const dE = P._dExit, dI = P._dItem;
    const h = (s) => {
      let best = dE[s.cat];
      for (let i = 0; i < dI.length; i++) {
        if (!(need & (1 << i)) || (s.items & (1 << i))) continue;
        const v = dI[i][s.cat] + dE[P.items[i].cell];
        if (v > best) best = v;
      }
      return best;
    };
    const states = [S0], parent = [-1], act = [''], gs = [0];
    const seen = new Map();
    seen.set(key(S0), 0);
    const open = [];
    heapPush(open, [h(S0), 0, 0]);
    let expanded = 0;
    while (open.length) {
      const [, g, idx] = heapPop(open);
      if (g > gs[idx]) continue;
      const s = states[idx];
      if (++expanded > cap) return { path: null, explored: states.length, capped: true };
      const acts = opt.actions ? opt.actions(P, s) : actionsFor(P, s);
      for (const a of acts) {
        const r = step(P, s, a, false);
        if (r.r === 'bad' || r.r === 'caught') continue;
        if (r.r === 'win') {
          if ((r.s.items & need) !== need) continue;
          const path = [a];
          let p = idx;
          while (p > 0) { path.push(act[p]); p = parent[p]; }
          path.reverse();
          return { path, explored: states.length };
        }
        const kk = key(r.s);
        const ng = g + 1;
        const prev = seen.get(kk);
        if (prev !== undefined && gs[prev] <= ng) continue;
        let id;
        if (prev !== undefined) { id = prev; gs[id] = ng; parent[id] = idx; act[id] = a; states[id] = r.s; }
        else { id = states.length; seen.set(kk, id); states.push(r.s); parent.push(idx); act.push(a); gs.push(ng); }
        heapPush(open, [ng + h(r.s), ng, id]);
      }
    }
    return { path: null, explored: states.length };
  }

  // Chạy một chuỗi hành động, trả về kết quả cuối
  function run(P, actions, S0) {
    let s = S0 || initState(P);
    for (let i = 0; i < actions.length; i++) {
      const r = step(P, s, actions[i], false);
      if (r.r !== 'ok') return { r: r.r, at: i, s: r.s, by: r.by };
      s = r.s;
    }
    return { r: 'ok', s };
  }

  const API = {
    CFG, T, DX, DY, DIRC, DIRS, PATROL, DISTRACT,
    parse, initState, clone, key, step, vision, detect, solve, run, actionsFor,
    gCell, gFace, gActive, dogAwake, nb, occupancy, catStatic,
  };
  root.MeoCore = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : globalThis);
