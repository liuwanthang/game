// Công cụ sinh màn chơi tự động + kiểm tra bằng bộ giải.
// Chạy: node tools/gen.mjs <từ màn> <đến màn>   -> ghi tools/out/L<n>.json
// Sau đó: node tools/pack.mjs  -> gộp thành js/levels.js
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const C = require('../js/core.js');
const SPEC = require('./spec.cjs');

const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), 'out');
fs.mkdirSync(OUT, { recursive: true });

function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const DX = [0, 1, 0, -1], DY = [-1, 0, 1, 0];

function makeGrid(W, H, ch) { return Array.from({ length: H }, (_, y) => Array.from({ length: W }, (_, x) => (x === 0 || y === 0 || x === W - 1 || y === H - 1) ? '#' : ch)); }
const inside = (g, x, y) => y > 0 && x > 0 && y < g.length - 1 && x < g[0].length - 1;
const walk = (ch) => ch !== '#' && ch !== '~' && ch !== '=';

function bsp(g, rng, x0, y0, x1, y1, depth) {
  const w = x1 - x0 + 1, h = y1 - y0 + 1;
  if (depth <= 0) return;
  const vert = w > h ? true : h > w ? false : rng() < 0.5;
  if (vert && w >= 7) {
    const x = x0 + 2 + Math.floor(rng() * (w - 4));
    for (let y = y0; y <= y1; y++) g[y][x] = '#';
    const gaps = h >= 6 ? 2 : 1;
    for (let k = 0; k < gaps; k++) g[y0 + Math.floor(rng() * h)][x] = '.';
    bsp(g, rng, x0, y0, x - 1, y1, depth - 1); bsp(g, rng, x + 1, y0, x1, y1, depth - 1);
  } else if (!vert && h >= 7) {
    const y = y0 + 2 + Math.floor(rng() * (h - 4));
    for (let x = x0; x <= x1; x++) g[y][x] = '#';
    const gaps = w >= 6 ? 2 : 1;
    for (let k = 0; k < gaps; k++) g[y][x0 + Math.floor(rng() * w)] = '.';
    bsp(g, rng, x0, y0, x1, y - 1, depth - 1); bsp(g, rng, x0, y + 1, x1, y1, depth - 1);
  }
}

function floorCells(g, pred) {
  const out = [];
  for (let y = 0; y < g.length; y++) for (let x = 0; x < g[0].length; x++) if (pred(g[y][x], x, y)) out.push([x, y]);
  return out;
}
function bfsDist(g, sx, sy) {
  const H = g.length, W = g[0].length; const d = Array.from({ length: H }, () => new Array(W).fill(-1));
  const q = [[sx, sy]]; d[sy][sx] = 0;
  while (q.length) { const [x, y] = q.shift(); for (let k = 0; k < 4; k++) { const nx = x + DX[k], ny = y + DY[k]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; if (d[ny][nx] >= 0 || !walk(g[ny][nx])) continue; d[ny][nx] = d[y][x] + 1; q.push([nx, ny]); } }
  return d;
}
const pick = (rng, arr) => arr[Math.floor(rng() * arr.length)];

// ---------------- dựng bản đồ theo phong cách từng vùng ----------------
function buildMap(sp, rng) {
  const { W, H } = sp;
  const g = makeGrid(W, H, '.');
  const z = sp.zone;
  if (z === 1 || z === 5) {
    bsp(g, rng, 1, 1, W - 2, H - 2, sp.bsp || 2);
    // đồ đạc: khối tường nhỏ
    const nf = sp.furn || 2;
    for (let i = 0; i < nf; i++) { const x = 2 + Math.floor(rng() * (W - 4)), y = 2 + Math.floor(rng() * (H - 4)); g[y][x] = '#'; if (rng() < 0.4 && inside(g, x + 1, y)) g[y][x + 1] = '#'; }
  } else if (z === 2) {
    // chợ: các dãy quầy hàng thấp (rào) xen kẽ sạp (tường)
    const rows = Math.max(2, Math.floor((H - 2) / 3));
    for (let r = 0; r < rows; r++) {
      const y = 2 + r * 3 + (rng() < 0.3 ? 1 : 0); if (y >= H - 2) continue;
      let x = 1 + Math.floor(rng() * 2);
      while (x < W - 2) {
        const len = 2 + Math.floor(rng() * 4);
        const ch = rng() < (sp.fence ?? 0.6) ? '=' : '#';
        for (let k = 0; k < len && x + k < W - 1; k++) g[y][x + k] = ch;
        x += len + 1 + Math.floor(rng() * 2);
      }
    }
  } else if (z === 3) {
    // bến cá: kênh nước chia đôi bản đồ
    const vert = rng() < 0.5;
    if (vert) {
      const x = 3 + Math.floor(rng() * (W - 6)); const wid = rng() < 0.4 ? 2 : 1;
      for (let y = 1; y < H - 1; y++) for (let k = 0; k < wid; k++) g[y][x + k] = '~';
      if (rng() < (sp.bridge ?? 0.5)) { const y = 2 + Math.floor(rng() * (H - 4)); for (let k = 0; k < wid; k++) g[y][x + k] = '.'; }
    } else {
      const y = 3 + Math.floor(rng() * (H - 6)); const wid = rng() < 0.4 ? 2 : 1;
      for (let x = 1; x < W - 1; x++) for (let k = 0; k < wid; k++) g[y + k][x] = '~';
      if (rng() < (sp.bridge ?? 0.5)) { const x = 2 + Math.floor(rng() * (W - 4)); for (let k = 0; k < wid; k++) g[y + k][x] = '.'; }
    }
    // nhà kho
    for (let i = 0; i < (sp.furn || 3); i++) { const x = 2 + Math.floor(rng() * (W - 4)), y = 2 + Math.floor(rng() * (H - 4)); if (g[y][x] === '.') { g[y][x] = '#'; if (rng() < 0.5 && g[y][x + 1] === '.') g[y][x + 1] = '#'; } }
  } else if (z === 4) {
    // tàu cá: thân tàu thon hai đầu, ngoài là nước
    for (let y = 1; y < H - 1; y++) {
      const t = Math.min(y - 1, H - 2 - y);
      const cut = t === 0 ? 2 : t === 1 ? 1 : 0;
      for (let k = 0; k < cut; k++) { g[y][1 + k] = '~'; g[y][W - 2 - k] = '~'; }
    }
    bsp(g, rng, 2, 2, W - 3, H - 3, 1);
    for (let i = 0; i < (sp.furn || 2); i++) { const x = 2 + Math.floor(rng() * (W - 4)), y = 2 + Math.floor(rng() * (H - 4)); if (g[y][x] === '.') g[y][x] = '#'; }
  }
  // các đặc điểm thêm
  if (sp.fenceBits) for (let i = 0; i < sp.fenceBits; i++) { const c = pick(rng, floorCells(g, (ch) => ch === '.')); g[c[1]][c[0]] = '='; if (rng() < 0.6 && g[c[1]][c[0] + 1] === '.') g[c[1]][c[0] + 1] = '='; }
  if (sp.water && z !== 3) for (let i = 0; i < sp.water; i++) { const c = pick(rng, floorCells(g, (ch) => ch === '.')); g[c[1]][c[0]] = '~'; }
  if (sp.slip) {
    for (let i = 0; i < sp.slip; i++) {
      const c = pick(rng, floorCells(g, (ch) => ch === '.'));
      const w = 2 + Math.floor(rng() * 3), h = 1 + Math.floor(rng() * 2);
      for (let y = c[1]; y < c[1] + h; y++) for (let x = c[0]; x < c[0] + w; x++) if (inside(g, x, y) && g[y][x] === '.') g[y][x] = '_';
    }
  }
  const nb = sp.bush ?? 4;
  for (let i = 0; i < nb; i++) { const c = pick(rng, floorCells(g, (ch) => ch === '.')); g[c[1]][c[0]] = '*'; }
  return g;
}

function placeStuff(sp, g, rng) {
  const W = g[0].length, H = g.length;
  // Ổ mèo (xuất phát) ở sát mép
  const edge = floorCells(g, (ch, x, y) => ch === '.' && (x === 1 || y === 1 || x === W - 2 || y === H - 2));
  if (!edge.length) return null;
  const S = pick(rng, edge);
  g[S[1]][S[0]] = 'S';
  const d = bfsDist(g, S[0], S[1]);
  const reach = floorCells(g, (ch, x, y) => ch === '.' && d[y][x] > 0);
  if (reach.length < 8) return null;
  // nếu có nước/rào, cá có thể nằm bên kia (cần nhảy / đẩy thùng)
  const all = floorCells(g, (ch) => ch === '.');
  const maxd = Math.max(...reach.map(([x, y]) => d[y][x]));
  const pool = sp.farSide ? all.filter(([x, y]) => d[y][x] < 0) : [];
  const far = pool.length && rng() < 0.8 ? pool : reach.filter(([x, y]) => d[y][x] >= maxd * 0.65);
  for (let i = 0; i < (sp.nF || 1); i++) { const c = pick(rng, far); if (g[c[1]][c[0]] !== '.') return null; g[c[1]][c[0]] = 'F'; }
  if (!sp.exitSame) {
    const ex = edge.filter(([x, y]) => g[y][x] === '.' && Math.abs(x - S[0]) + Math.abs(y - S[1]) >= Math.max(W, H) * 0.6);
    if (ex.length) { const e = pick(rng, ex); g[e[1]][e[0]] = 'E'; }
  }
  const free = () => floorCells(g, (ch) => ch === '.');
  for (let i = 0; i < (sp.nO ?? 2); i++) { const c = pick(rng, free()); g[c[1]][c[0]] = 'o'; }
  if (sp.collar) { const c = pick(rng, free()); g[c[1]][c[0]] = 'c'; }
  if (sp.crates) {
    for (let i = 0; i < sp.crates; i++) {
      const cand = free().filter(([x, y]) => {
        // thùng đặt sao cho còn đẩy được (hai ô đối diện đều trống)
        const ok = (a, b) => a && b && walk(a) && (walk(b) || b === '~');
        return ok(g[y][x - 1], g[y][x + 1]) || ok(g[y - 1]?.[x], g[y + 1]?.[x]);
      });
      if (!cand.length) break;
      const c = pick(rng, cand); g[c[1]][c[0]] = 'B';
    }
  }
  if (sp.pipes) {
    for (let i = 0; i < sp.pipes; i++) {
      const fc = free(); const a = pick(rng, fc); const b = pick(rng, fc);
      if (Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]) < 4) continue;
      g[a[1]][a[0]] = String(i + 1); g[b[1]][b[0]] = String(i + 1);
    }
  }
  return { S };
}

const gWalk = (ch) => ch === '.' || ch === '*' || ch === '_' || ch === 'o' || ch === 'F' || ch === 'c';

function makeGuards(sp, g, rng, S) {
  const W = g[0].length, H = g.length;
  const used = new Set();
  const guards = [];
  const near = (x, y) => Math.abs(x - S[0]) + Math.abs(y - S[1]) <= 2;
  const free = () => floorCells(g, (ch, x, y) => gWalk(ch) && !used.has(x + ',' + y) && !near(x, y));
  const order = [];
  for (const t in sp.g) for (let i = 0; i < sp.g[t]; i++) order.push(t);
  for (const t of order) {
    let made = null;
    for (let tries = 0; tries < 30 && !made; tries++) {
      const fc = free(); if (!fc.length) return null;
      const [x, y] = pick(rng, fc);
      if (t === 'bv' || t === 'ngong' || t === 'ti' || t === 'boss') {
        const loopP = t === 'boss' ? 0.7 : t === 'ti' ? 0.5 : 0.35;
        if (rng() < loopP) {
          const w = 2 + Math.floor(rng() * (t === 'boss' ? 5 : 4)), h = 2 + Math.floor(rng() * (t === 'boss' ? 4 : 3));
          if (x + w >= W - 1 || y + h >= H - 1) continue;
          let ok = true; const cells = [];
          for (let xx = x; xx <= x + w; xx++) { cells.push([xx, y], [xx, y + h]); }
          for (let yy = y; yy <= y + h; yy++) { cells.push([x, yy], [x + w, yy]); }
          for (const [cx, cy] of cells) if (!gWalk(g[cy][cx]) || near(cx, cy)) ok = false;
          if (!ok) continue;
          const pts = rng() < 0.5 ? [[x, y], [x + w, y], [x + w, y + h], [x, y + h]] : [[x, y], [x, y + h], [x + w, y + h], [x + w, y]];
          made = { t, p: pts, m: 'loop', i: Math.floor(rng() * (2 * (w + h))) };
        } else {
          const d = Math.floor(rng() * 4);
          let len = 0, cx = x, cy = y;
          const maxL = 2 + Math.floor(rng() * 5);
          while (len < maxL) { const nx = cx + DX[d], ny = cy + DY[d]; if (!gWalk(g[ny][nx]) || near(nx, ny)) break; cx = nx; cy = ny; len++; }
          if (len < 2) continue;
          const pts = [[x, y], [cx, cy]];
          // có thể rẽ thêm một đoạn (hình chữ L)
          if (rng() < 0.35) {
            const d2 = (d + (rng() < 0.5 ? 1 : 3)) % 4; let l2 = 0; let ex = cx, ey = cy;
            while (l2 < 4) { const nx = ex + DX[d2], ny = ey + DY[d2]; if (!gWalk(g[ny][nx]) || near(nx, ny)) break; ex = nx; ey = ny; l2++; }
            if (l2 >= 1) pts.push([ex, ey]);
          }
          made = { t, p: pts, m: 'pp', i: Math.floor(rng() * (2 * len)) };
        }
      } else if (t === 'quay') {
        const seqs = ['0123', '0321', '13', '02', '1133', '0022', '0213', '001122', '0011'];
        made = { t, x, y, s: pick(rng, seqs), k: Math.floor(rng() * 4) };
      } else if (t === 'den') {
        const dirs = [0, 1, 2, 3].filter((k) => walk(g[y + DY[k]][x + DX[k]]));
        if (dirs.length < 2) continue;
        const a = pick(rng, dirs); let b = pick(rng, dirs); if (b === a) b = dirs.find((q) => q !== a);
        const hold = 1 + Math.floor(rng() * 2);
        made = { t, x, y, s: String(a).repeat(hold) + String(b).repeat(hold), k: Math.floor(rng() * 2 * hold) };
      } else if (t === 'cho') {
        made = { t, x, y, s: 2 + Math.floor(rng() * 3), a: 1 + Math.floor(rng() * 3), ph: Math.floor(rng() * 4) };
        made.ph %= made.s + made.a;
      } else if (t === 'robot') {
        made = { t, x, y, d: Math.floor(rng() * 4) };
      }
    }
    if (!made) return null;
    if (made.p) for (const p of expandPts(made.p, made.m)) used.add(p);
    else used.add(made.x + ',' + made.y);
    guards.push(made);
  }
  return guards;
}
function expandPts(pts, mode) {
  const out = []; const pp = pts.slice(); if (mode === 'loop') pp.push(pts[0]);
  let [x, y] = pp[0]; out.push(x + ',' + y);
  for (let i = 1; i < pp.length; i++) { const [tx, ty] = pp[i]; while (x !== tx || y !== ty) { x += Math.sign(tx - x); y += Math.sign(ty - y); out.push(x + ',' + y); } }
  return out;
}

// ---------------- đánh giá một màn ----------------
const STAT = {};
const rej = (k) => { STAT[k] = (STAT[k] || 0) + 1; return null; };
function evaluate(L, sp) {
  let P;
  try { P = C.parse(L); } catch (e) { return null; }
  const S0 = C.initState(P);
  // Không bị thấy ngay từ đầu, và đứng chờ 1 lượt cũng an toàn
  if (C.detect(P, S0, false)) return rej('seen0');
  const cap = sp.cap || 60000;
  const r = C.solve(P, S0, { cap });
  if (!r.path) return rej(r.capped ? 'cap' : 'nosol');
  const Lopt = r.path.length;
  if (Lopt < (sp.minL || 6) || Lopt > (sp.maxL || 60)) return rej('len' + (Lopt < (sp.minL || 6) ? '<' : '>'));
  // bản không có kẻ canh
  const P0 = C.parse(Object.assign({}, L, { guards: [] }));
  const r0 = C.solve(P0, C.initState(P0), { cap });
  if (!r0.path) return null;
  const L0 = r0.path.length;
  const naive = C.run(P, r0.path);
  const trivial = naive.r === 'win';
  if (trivial && !sp.allowTrivial) return rej('trivial');
  // Người chơi "tham lam" chỉ nhìn trước 1 (hoặc 2) lượt mà vẫn qua được -> màn còn dễ
  if (sp.hard && greedy(P, 1)) return rej('greedy1');
  if (sp.hard && sp.n >= 31 && greedy(P, 2)) return rej('greedy2');
  // kỹ năng bắt buộc
  for (const need of (sp.need || [])) {
    const L2 = Object.assign({}, L, { skills: Object.assign({}, L.skills) });
    if (need === 'push') {
      // thùng bắt buộc: bỏ thùng đi (thay bằng tường) mà vẫn giải được -> không đạt
      L2.map = L.map.map((row) => row.replace(/B/g, '#'));
    } else if (need === 'slip') {
      L2.map = L.map.map((row) => row.replace(/_/g, '.'));
    } else if (need === 'pipe') {
      L2.map = L.map.map((row) => row.replace(/[1-4]/g, '#'));
    } else if (need === 'gam') L2.skills.gam = 0;
    else L2.skills[need] = 0;
    let P2; try { P2 = C.parse(L2); } catch (e) { return null; }
    const r2 = C.solve(P2, C.initState(P2), { cap: 40000 });
    if (need === 'slip') { if (r2.path && r2.path.length <= Lopt) return null; }
    else if (r2.path) return rej('need-' + need);
  }
  const skillUses = r.path.filter((a) => a.length === 2 || a === 'M' || a === 'P' || a === 'G').length;
  const waits = r.path.filter((a) => a === 'W').length;
  const delta = (Lopt - L0) + skillUses * 2;
  if (delta < (sp.minDelta || 0)) return rej('delta');
  const score = (Lopt - L0) * 2.5 + Lopt * 0.4 + skillUses * 2.5 + Math.log2(r.explored) * 0.5;
  return { P, path: r.path, Lopt, L0, trivial, score, explored: r.explored, skillUses };
}

function greedy(P, depth) {
  const dE = P._dExit, dI = P._dItem, need = P.reqMask;
  const h = (s) => { let b = dE[s.cat]; for (let i = 0; i < dI.length; i++) { if (!(need & (1 << i)) || (s.items & (1 << i))) continue; const v = dI[i][s.cat] + dE[P.items[i].cell]; if (v > b) b = v; } return b; };
  const acts = ['U', 'R', 'D', 'L', 'W'];
  let s = C.initState(P);
  const visits = new Map();
  const maxT = 60;
  for (let t = 0; t < maxT; t++) {
    let best = null, bv = 1e9;
    for (const a of acts) {
      const r = C.step(P, s, a, false);
      if (r.r === 'bad' || r.r === 'caught') continue;
      if (r.r === 'win') return true;
      let v = h(r.s);
      if (depth >= 2) {
        let m = 1e9;
        for (const b of acts) { const r2 = C.step(P, r.s, b, false); if (r2.r === 'win') { m = -1; break; } if (r2.r === 'ok') m = Math.min(m, h(r2.s)); }
        if (m === 1e9) continue;
        v = Math.min(v, m + 0.5);
      }
      v += (visits.get(r.s.cat) || 0) * 0.6 + (a === 'W' ? 0.3 : 0);
      if (v < bv) { bv = v; best = r.s; }
    }
    if (!best) return false;
    s = best; visits.set(s.cat, (visits.get(s.cat) || 0) + 1);
  }
  return false;
}

function gridToMap(g) { return g.map((r) => r.join('')); }

// Dọn dẹp: bỏ cá nhỏ/vòng cổ không lấy được, siết số lần dùng kỹ năng, tính par
function finalize(L, sp, ev) {
  const cap = sp.cap || 220000;
  const tryNeed = (LL, need) => { const P = C.parse(LL); return C.solve(P, C.initState(P), { need, cap }); };
  let P = C.parse(L);
  // Bỏ dần vật phẩm phụ cho tới khi gom được hết trong một lượt chơi
  for (let guard = 0; guard < 6; guard++) {
    P = C.parse(L);
    const all = P.reqMask | P.optMask | P.collarMask;
    const r = tryNeed(L, all);
    if (r.path) break;
    // tìm vật phẩm phụ lấy không được
    let removed = false;
    for (let i = 0; i < P.items.length && !removed; i++) {
      const it = P.items[i]; if (it.kind === 'F') continue;
      const r1 = tryNeed(L, P.reqMask | (1 << i));
      if (!r1.path) { L = removeItem(L, P, it.cell); removed = true; }
    }
    if (!removed) { // xoá vật phẩm phụ cuối
      const opt = P.items.filter((it) => it.kind !== 'F');
      if (!opt.length) break;
      L = removeItem(L, P, opt[opt.length - 1].cell);
    }
  }
  P = C.parse(L);
  const all = P.reqMask | P.optMask | P.collarMask;
  // siết kỹ năng: giảm số lần dùng tối đa mà vẫn gom đủ mọi thứ
  const sk = Object.assign({}, L.skills);
  for (const k of ['meo', 'nhay', 'len', 'dung']) {
    while (sk[k] > 0) {
      const test = Object.assign({}, L, { skills: Object.assign({}, sk, { [k]: sk[k] - 1 }) });
      const r = tryNeed(test, all);
      const rq = tryNeed(test, P.reqMask);
      if (r.path && rq.path && rq.path.length <= ev.Lopt + (sp.hard ? 0 : 2)) sk[k]--; else break;
    }
    if (!sp.hard && L.skills[k] > 0) sk[k] = Math.min(L.skills[k], sk[k] + 1); // màn dễ: cho dư 1 lần
    if (sp.keep && sp.keep.includes(k) && sk[k] === 0) sk[k] = 1;
  }
  L.skills = sk;
  P = C.parse(L);
  const r = C.solve(P, C.initState(P), { cap });
  const rAll = C.solve(P, C.initState(P), { need: P.reqMask | P.optMask, cap });
  if (!r.path || !rAll.path) return null;
  L.sol = r.path.join(',');
  L.opt = r.path.length;
  L.par = r.path.length + (sp.hard ? 1 : 3);
  L.optAll = rAll.path.length;
  return L;
}
function removeItem(L, P, cell) {
  const x = cell % P.W, y = cell / P.W | 0;
  const map = L.map.slice(); map[y] = map[y].slice(0, x) + '.' + map[y].slice(x + 1);
  return Object.assign({}, L, { map });
}

// Gỡ kẻ canh không có tác dụng (bỏ đi mà màn vẫn khó như cũ)
function pruneGuards(L, sp, ev) {
  return L; // (tắt: giữ mọi kẻ canh để màn chơi phong phú)
  const cap = sp.cap || 220000;
  for (let i = L.guards.length - 1; i >= 0; i--) {
    if (L.guards[i].t === 'boss') continue;
    if (sp.mustType && L.guards[i].t === sp.mustType && L.guards.filter((g) => g.t === sp.mustType).length === 1) continue;
    const L2 = Object.assign({}, L, { guards: L.guards.filter((_, j) => j !== i) });
    const P2 = C.parse(L2);
    const r = C.solve(P2, C.initState(P2), { cap });
    if (r.path && r.path.length >= ev.Lopt) {
      const e2 = evaluate(L2, sp);
      if (e2 && e2.score >= ev.score - 0.5) { L = L2; ev = e2; }
    }
  }
  return L;
}

function genLevel(n) {
  const sp = SPEC.spec(n);
  if (sp.hand) {
    const ev = evaluate(sp.hand, sp);
    if (!ev) throw new Error('Màn thủ công ' + n + ' không giải được');
    const L = finalize(JSON.parse(JSON.stringify(sp.hand)), sp, ev);
    L.score = +ev.score.toFixed(1); L.L0 = ev.L0; L.explored = ev.explored;
    return L;
  }
  const want = sp.target;
  let best = null, bestD = 1e9, good = 0;
  const t0 = Date.now();
  for (let seed = 1; seed < (sp.tries || 4000); seed++) {
    if (Date.now() - t0 > (sp.timeMs || +process.env.TMS || 240000)) break;
    const rng = mulberry(n * 100003 + seed * 7919);
    const g = buildMap(sp, rng);
    const st = placeStuff(sp, g, rng);
    if (!st) { rej('place'); continue; }
    const guards = makeGuards(sp, g, rng, st.S);
    if (!guards) { rej('guards'); continue; }
    const L = { id: n, map: gridToMap(g), guards, skills: Object.assign({}, sp.skills) };
    const ev = evaluate(L, sp);
    if (!ev) continue;
    good++;
    if (process.env.DBG) console.log('  cand', seed, ev.score.toFixed(1), ev.Lopt, ev.L0, ev.explored);
    const dd = Math.abs(ev.score - want);
    if (dd < bestD) { best = { L, ev, seed }; bestD = dd; }
    if (good >= (sp.pool || 12) || dd < 1.0) break;
  }
  if (process.env.DBG) console.log('stat', n, JSON.stringify(STAT), 'good', good, 'best', best && best.ev.score.toFixed(1), 'time', Date.now() - t0);
  if (!best) throw new Error('Không sinh được màn ' + n);
  let L = pruneGuards(best.L, sp, best.ev);
  const ev = evaluate(L, sp) || best.ev;
  L = finalize(L, sp, ev);
  if (!L) throw new Error('Không hoàn thiện được màn ' + n);
  L.score = +ev.score.toFixed(1); L.L0 = ev.L0; L.explored = ev.explored;
  return L;
}

const from = +process.argv[2] || 1, to = +process.argv[3] || from;
for (let n = from; n <= to; n++) {
  const t = Date.now();
  if (!process.env.FORCE && fs.existsSync(path.join(OUT, 'L' + n + '.json'))) { console.log('L' + n, 'đã có, bỏ qua'); continue; }
  try {
    const L = genLevel(n);
    fs.writeFileSync(path.join(OUT, 'L' + n + '.json'), JSON.stringify(L));
    console.log('L' + n, 'opt', L.opt, 'L0', L.L0, 'score', L.score, 'guards', L.guards.map((g) => g.t).join(' '), 'skills', JSON.stringify(L.skills), ((Date.now() - t) / 1000).toFixed(1) + 's');
    console.log(L.map.join('\n'));
  } catch (e) { console.log('L' + n, 'LỖI', e.message); }
}
