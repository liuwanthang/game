/* =====================================================================
 * LOGIC BÀN CỜ GHÉP 3 (không dùng canvas — chạy được trong Node để thử)
 * ---------------------------------------------------------------------
 * Ô (cell):   { ex: có tồn tại, p: quân (piece) hoặc null, ice: 0..2 }
 * Quân (p):   { id, k: 'f' quả | 'seed' hạt dẻ | 'crate' | 'mud' | 'stone' | 'gift',
 *               c: màu (0..5) hoặc -1, sp: null|'rowS'|'colS'|'bomb'|'rainbow'|'bee',
 *               lock: 0/1 (dây leo), tm: số lượt còn lại của quả hẹn giờ (0 = không),
 *               hp: số lớp của vật cản }
 * Các thuộc tính x, y, ... trên quân là của phần vẽ, logic không đụng tới.
 * ===================================================================== */
(function (G) {
  'use strict';
  var CB = G.CB;

  // ---------- Bộ sinh số ngẫu nhiên có hạt giống (mulberry32) ----------
  function taoRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  var BLOCKER = { crate: 1, mud: 1, stone: 1, gift: 1 };
  var N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function Board(level, opt) {
    opt = opt || {};
    this.rng = taoRng(opt.seed != null ? opt.seed : (Date.now() % 1000000007));
    this.level = level;
    this.rows = level.rows;
    this.cols = level.cols;
    this.nColors = level.colors;
    this.moves = opt.moves != null ? opt.moves : level.moves;
    this.movesUsed = 0;
    this.score = 0;
    this.nextId = 1;
    this.cascade = 0;
    this.events = [];
    this.lost = null;            // lý do thua: 'moves' | 'timer'
    this.mudHitThisTurn = 0;
    this.seedsCollected = 0;
    this.seedsSpawned = 0;
    this.timersSpawned = 0;
    this.colorCollected = [0, 0, 0, 0, 0, 0];
    // thống kê cho nhiệm vụ hằng ngày
    this.stats = { soc: 0, bom: 0, cv: 0, ong: 0, bang: 0, mau: [0, 0, 0, 0, 0, 0] };
    this.lastSwap = null;
    if (!opt.noInit) this._build();
  }

  var B = Board.prototype;

  // ================= KHỞI TẠO =================
  B._build = function () {
    var L = this.level, r, c, ch, ich;
    this.cells = [];
    for (r = 0; r < this.rows; r++) {
      var row = [];
      for (c = 0; c < this.cols; c++) {
        ch = L.o[r].charAt(c) || '.';
        ich = L.ice ? (L.ice[r].charAt(c) || '0') : '0';
        var cell = { ex: ch !== 'x', p: null, ice: (ich >= '1' && ich <= '2') ? +ich : 0 };
        if (cell.ex) cell.p = this._pieceFromChar(ch);
        row.push(cell);
      }
      this.cells.push(row);
    }
    // tô màu ngẫu nhiên không tạo hàng sẵn
    for (r = 0; r < this.rows; r++) for (c = 0; c < this.cols; c++) {
      var p = this.cells[r][c].p;
      if (p && p.k === 'f' && p.c < 0) p.c = this._safeColor(r, c);
    }
    this._setupGoals();
    if (!this.hasValidMove()) this.shuffle(true);
  };

  B._pieceFromChar = function (ch) {
    switch (ch) {
      case 'c': return this._blk('crate', 1);
      case 'C': return this._blk('crate', 2);
      case 'K': return this._blk('crate', 3);
      case 'm': return this._blk('mud', 1);
      case 's': return this._blk('stone', 1);
      case 'S': return this._blk('stone', 2);
      case 'g': return this._blk('gift', 1);
      case 'n': this.seedsSpawned++; return { id: this.nextId++, k: 'seed', c: -1, sp: null, lock: 0, tm: 0, hp: 0 };
      case 'l': { var f = this._fruit(-1); f.lock = 1; return f; }
      case 't': { var t = this._fruit(-1); t.tm = this.level.timer || 15; this.timersSpawned++; return t; }
      default: return this._fruit(-1);
    }
  };
  B._blk = function (k, hp) { return { id: this.nextId++, k: k, c: -1, sp: null, lock: 0, tm: 0, hp: hp }; };
  B._fruit = function (c) { return { id: this.nextId++, k: 'f', c: c, sp: null, lock: 0, tm: 0, hp: 0 }; };

  B._colorAt = function (r, c) {
    if (r < 0 || c < 0 || r >= this.rows || c >= this.cols) return -1;
    var p = this.cells[r][c].p;
    if (!p || p.k !== 'f' || p.sp === 'rainbow') return -1;
    return p.c;
  };

  // màu an toàn: không tạo hàng 3 hay hình vuông 2x2 với các ô đã có
  B._safeColor = function (r, c) {
    var tries = 0, col;
    do {
      col = Math.floor(this.rng() * this.nColors);
      tries++;
      var bad = (this._colorAt(r, c - 1) === col && this._colorAt(r, c - 2) === col) ||
        (this._colorAt(r - 1, c) === col && this._colorAt(r - 2, c) === col) ||
        (this._colorAt(r, c + 1) === col && this._colorAt(r, c + 2) === col) ||
        (this._colorAt(r + 1, c) === col && this._colorAt(r + 2, c) === col) ||
        (this._colorAt(r - 1, c) === col && this._colorAt(r, c - 1) === col && this._colorAt(r - 1, c - 1) === col);
    } while (bad && tries < 30);
    return col;
  };

  B._setupGoals = function () {
    var self = this;
    this.goals = (this.level.goals || []).map(function (g) {
      var o = { t: g.t, c: g.c, n: g.n || 0 };
      if (g.t === 'ice') o.n = self.count(function (cell) { return cell.ice > 0; });
      if (BLOCKER[g.t]) o.n = self.count(function (cell) { return cell.p && cell.p.k === g.t; });
      if (g.t === 'lock') o.n = self.count(function (cell) { return cell.p && cell.p.lock; });
      return o;
    });
    this.seedsNeed = 0;
    this.goals.forEach(function (g) { if (g.t === 'seed') self.seedsNeed = g.n; });
  };

  B.count = function (fn) {
    var n = 0;
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var cell = this.cells[r][c];
      if (cell.ex && fn(cell, r, c)) n++;
    }
    return n;
  };

  // số còn lại của một mục tiêu
  B.goalLeft = function (g) {
    switch (g.t) {
      case 'color': return Math.max(0, g.n - this.colorCollected[g.c]);
      case 'seed': return Math.max(0, g.n - this.seedsCollected);
      case 'score': return Math.max(0, g.n - this.score);
      case 'ice': return this.count(function (cell) { return cell.ice > 0; });
      case 'lock': return this.count(function (cell) { return cell.p && cell.p.lock; });
      default: return this.count(function (cell) { return cell.p && cell.p.k === g.t; });
    }
  };
  B.isWon = function () {
    for (var i = 0; i < this.goals.length; i++) if (this.goalLeft(this.goals[i]) > 0) return false;
    return true;
  };

  // ================= TIỆN ÍCH Ô =================
  B.inside = function (r, c) { return r >= 0 && c >= 0 && r < this.rows && c < this.cols && this.cells[r][c].ex; };
  B.movable = function (p) { return !!p && (p.k === 'f' || p.k === 'seed') && !p.lock; };
  B.isBlocker = function (p) { return !!p && !!BLOCKER[p.k]; };
  B.canSwap = function (r1, c1, r2, c2) {
    if (!this.inside(r1, c1) || !this.inside(r2, c2)) return false;
    if (Math.abs(r1 - r2) + Math.abs(c1 - c2) !== 1) return false;
    var a = this.cells[r1][c1].p, b = this.cells[r2][c2].p;
    return this.movable(a) && this.movable(b);
  };
  B._ev = function (e) { this.events.push(e); };

  // ================= TÌM HÀNG GHÉP =================
  // Trả về các nhóm: { cells: [[r,c]...], color, sp: loại đặc biệt sẽ tạo, at: [r,c] }
  B.findGroups = function (prefer) {
    var R = this.rows, C = this.cols, r, c, items = [], self = this;
    var col = [];
    for (r = 0; r < R; r++) { col.push([]); for (c = 0; c < C; c++) col[r].push(this._colorAt(r, c)); }
    // hàng ngang
    for (r = 0; r < R; r++) {
      c = 0;
      while (c < C) {
        var k = col[r][c], e = c + 1;
        if (k < 0) { c++; continue; }
        while (e < C && col[r][e] === k) e++;
        if (e - c >= 3) { var cs = []; for (var x = c; x < e; x++) cs.push([r, x]); items.push({ kind: 'h', cells: cs, color: k }); }
        c = e;
      }
    }
    // hàng dọc
    for (c = 0; c < C; c++) {
      r = 0;
      while (r < R) {
        var k2 = col[r][c], e2 = r + 1;
        if (k2 < 0) { r++; continue; }
        while (e2 < R && col[e2][c] === k2) e2++;
        if (e2 - r >= 3) { var cs2 = []; for (var y = r; y < e2; y++) cs2.push([y, c]); items.push({ kind: 'v', cells: cs2, color: k2 }); }
        r = e2;
      }
    }
    // hình vuông 2x2
    for (r = 0; r < R - 1; r++) for (c = 0; c < C - 1; c++) {
      var k3 = col[r][c];
      if (k3 >= 0 && col[r][c + 1] === k3 && col[r + 1][c] === k3 && col[r + 1][c + 1] === k3)
        items.push({ kind: 's', cells: [[r, c], [r, c + 1], [r + 1, c], [r + 1, c + 1]], color: k3 });
    }
    if (!items.length) return [];
    // gộp các mục dùng chung ô (union-find)
    var parent = items.map(function (_, i) { return i; });
    function find(i) { while (parent[i] !== i) { parent[i] = parent[parent[i]]; i = parent[i]; } return i; }
    var owner = {};
    items.forEach(function (it, i) {
      it.cells.forEach(function (rc) {
        var key = rc[0] * 64 + rc[1];
        if (owner[key] != null) { var a = find(owner[key]), b = find(i); if (a !== b) parent[a] = b; }
        else owner[key] = i;
      });
    });
    var groupsMap = {};
    items.forEach(function (it, i) {
      var g = find(i);
      (groupsMap[g] = groupsMap[g] || []).push(it);
    });
    var groups = [];
    Object.keys(groupsMap).forEach(function (key) {
      var its = groupsMap[key], cellSet = {}, cells = [], maxH = 0, maxV = 0, hasS = false;
      its.forEach(function (it) {
        if (it.kind === 'h') maxH = Math.max(maxH, it.cells.length);
        if (it.kind === 'v') maxV = Math.max(maxV, it.cells.length);
        if (it.kind === 's') hasS = true;
        it.cells.forEach(function (rc) { var k = rc[0] * 64 + rc[1]; if (!cellSet[k]) { cellSet[k] = 1; cells.push(rc); } });
      });
      var sp = null;
      if (maxH >= 5 || maxV >= 5) sp = 'rainbow';
      else if (maxH >= 3 && maxV >= 3) sp = 'bomb';
      else if (maxH === 4) sp = 'colS';
      else if (maxV === 4) sp = 'rowS';
      else if (hasS) sp = 'bee';
      var grp = { cells: cells, color: its[0].color, sp: sp, at: null };
      if (sp) grp.at = self._pickCreateCell(grp, its, prefer);
      if (sp && !grp.at) grp.sp = null;
      groups.push(grp);
    });
    return groups;
  };

  // chọn ô đặt quả đặc biệt mới tạo
  B._pickCreateCell = function (grp, its, prefer) {
    var self = this;
    function ok(rc) { var p = self.cells[rc[0]][rc[1]].p; return p && !p.sp && !p.lock; }
    var inG = function (rc) { return grp.cells.some(function (x) { return x[0] === rc[0] && x[1] === rc[1]; }); };
    if (prefer) for (var i = 0; i < prefer.length; i++) if (inG(prefer[i]) && ok(prefer[i])) return prefer[i];
    // giao điểm của hàng ngang và dọc (cho bom)
    if (grp.sp === 'bomb') {
      var hs = {}, inter = null;
      its.forEach(function (it) { if (it.kind === 'h') it.cells.forEach(function (rc) { hs[rc[0] * 64 + rc[1]] = 1; }); });
      its.forEach(function (it) { if (it.kind === 'v') it.cells.forEach(function (rc) { if (hs[rc[0] * 64 + rc[1]] && ok(rc)) inter = rc; }); });
      if (inter) return inter;
    }
    var cand = grp.cells.filter(ok);
    if (!cand.length) return null;
    cand.sort(function (a, b) { return b[0] - a[0] || a[1] - b[1]; });
    return cand[Math.floor(cand.length / 2)];
  };

  // ================= PHÁ Ô =================
  // src: 'match' | 'special' | 'adj' (ghép sát bên) | 'tool' (trợ giúp)
  B.hitCell = function (r, c, src, queue) {
    if (!this.inside(r, c)) return;
    var cell = this.cells[r][c], p = cell.p;
    if (p && p.fresh) return; // quả đặc biệt vừa tạo trong bước này được bảo vệ
    if (p && BLOCKER[p.k]) {
      if (p.k === 'stone' && (src === 'adj' || src === 'match')) return;
      if (src === 'match') return;
      p.hp--;
      this.score += CB.DIEM_VAT_CAN;
      this._ev({ t: 'blk', k: p.k, r: r, c: c, hp: p.hp });
      if (p.hp <= 0) {
        if (p.k === 'mud') this.mudHitThisTurn++;
        if (p.k === 'gift') {
          var sps = ['rowS', 'colS', 'bomb', 'bee'];
          var np = this._fruit(Math.floor(this.rng() * this.nColors));
          np.sp = sps[Math.floor(this.rng() * sps.length)];
          np.fresh = true;
          cell.p = np;
          this._ev({ t: 'giftOpen', r: r, c: c, p: np });
        } else cell.p = null;
      }
      return;
    }
    if (p && p.k === 'seed') return;
    if (src === 'adj') return;
    if (cell.ice > 0) {
      cell.ice--;
      this.stats.bang++;
      this.score += CB.DIEM_VAT_CAN;
      this._ev({ t: 'ice', r: r, c: c, ice: cell.ice });
    }
    if (!p) return;
    if (p.lock) { p.lock = 0; this._ev({ t: 'unlock', r: r, c: c }); return; }
    // phá quả
    cell.p = null;
    this.colorCollected[p.c] = (this.colorCollected[p.c] || 0) + 1;
    this.stats.mau[p.c]++;
    var pts = Math.round(CB.DIEM_QUA * (1 + this.cascade * CB.HE_SO_DAY_CHUYEN));
    this.score += pts;
    this._ev({ t: 'pop', r: r, c: c, p: p, pts: pts });
    if (p.sp && queue) queue.push({ sp: p.sp, r: r, c: c, color: p.c, carry: null });
  };

  // làm hỏng vật cản sát bên các ô vừa ghép
  B._adjDamage = function (cells) {
    var self = this, done = {};
    cells.forEach(function (rc) {
      N4.forEach(function (d) {
        var r = rc[0] + d[0], c = rc[1] + d[1];
        if (!self.inside(r, c)) return;
        var p = self.cells[r][c].p, key = r * 64 + c;
        if (p && (p.k === 'crate' || p.k === 'mud' || p.k === 'gift') && !done[key]) {
          done[key] = 1;
          self.hitCell(r, c, 'special', null);
        }
      });
    });
  };

  // ================= KÍCH HOẠT QUẢ ĐẶC BIỆT =================
  B._runQueue = function (queue) {
    var guard = 0;
    while (queue.length && guard++ < 500) {
      var a = queue.shift();
      this._activate(a, queue);
    }
  };

  B._activate = function (a, queue) {
    var r = a.r, c = a.c, i, j, self = this;
    var R = this.rows, C = this.cols;
    switch (a.sp) {
      case 'rowS':
        this._ev({ t: 'line', dir: 'h', r: r, c: c, color: a.color });
        for (j = 0; j < C; j++) this.hitCell(r, j, 'special', queue);
        break;
      case 'colS':
        this._ev({ t: 'line', dir: 'v', r: r, c: c, color: a.color });
        for (i = 0; i < R; i++) this.hitCell(i, c, 'special', queue);
        break;
      case 'bomb':
        this._ev({ t: 'boom', r: r, c: c, rad: 2, color: a.color });
        for (i = -2; i <= 2; i++) for (j = -2; j <= 2; j++)
          if (Math.abs(i) + Math.abs(j) <= 2) this.hitCell(r + i, c + j, 'special', queue);
        break;
      case 'rainbow': {
        var col = this._commonColor();
        this._ev({ t: 'rainbow', r: r, c: c, color: col });
        this._hitColor(col, queue, r, c);
        break;
      }
      case 'bee': {
        for (i = 0; i < 4; i++) this.hitCell(r + N4[i][0], c + N4[i][1], 'special', queue);
        var tg = this.beeTarget(r, c);
        if (tg) {
          this._ev({ t: 'bee', r: r, c: c, tr: tg[0], tc: tg[1], carry: a.carry, color: a.color });
          if (a.carry) {
            queue.push({ sp: a.carry, r: tg[0], c: tg[1], color: a.color, carry: null });
            this.hitCell(tg[0], tg[1], 'special', queue);
          } else this.hitCell(tg[0], tg[1], 'special', queue);
        }
        break;
      }
      // tổ hợp
      case 'cross':
        this._ev({ t: 'line', dir: 'h', r: r, c: c, color: a.color });
        this._ev({ t: 'line', dir: 'v', r: r, c: c, color: a.color });
        for (j = 0; j < C; j++) this.hitCell(r, j, 'special', queue);
        for (i = 0; i < R; i++) this.hitCell(i, c, 'special', queue);
        break;
      case 'cross3':
        for (var d = -1; d <= 1; d++) {
          this._ev({ t: 'line', dir: 'h', r: r + d, c: c, color: a.color, wide: true });
          this._ev({ t: 'line', dir: 'v', r: r, c: c + d, color: a.color, wide: true });
          for (j = 0; j < C; j++) this.hitCell(r + d, j, 'special', queue);
          for (i = 0; i < R; i++) this.hitCell(i, c + d, 'special', queue);
        }
        break;
      case 'bigBoom':
        this._ev({ t: 'boom', r: r, c: c, rad: 3.5, color: a.color });
        for (i = -3; i <= 3; i++) for (j = -3; j <= 3; j++) this.hitCell(r + i, c + j, 'special', queue);
        break;
      case 'all':
        this._ev({ t: 'flash', r: r, c: c });
        for (i = 0; i < R; i++) for (j = 0; j < C; j++) this.hitCell(i, j, 'special', queue);
        break;
    }
  };

  B._commonColor = function () {
    var cnt = [0, 0, 0, 0, 0, 0], best = 0;
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var k = this._colorAt(r, c);
      if (k >= 0) cnt[k]++;
    }
    for (var i = 1; i < 6; i++) if (cnt[i] > cnt[best]) best = i;
    return best;
  };
  B._hitColor = function (col, queue) {
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++)
      if (this._colorAt(r, c) === col) this.hitCell(r, c, 'special', queue);
  };

  // Ong bay tới ô có lợi cho mục tiêu nhất
  B.beeTarget = function (fr, fc) {
    var self = this, best = -1, list = [];
    var goalT = {}, goalC = {};
    this.goals.forEach(function (g) {
      if (self.goalLeft(g) <= 0) return;
      if (g.t === 'color') goalC[g.c] = 1; else goalT[g.t] = 1;
    });
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var cell = this.cells[r][c];
      if (!cell.ex || (r === fr && c === fc)) continue;
      var p = cell.p, s = 0;
      if (!p && !cell.ice) continue;
      if (p && p.fresh) continue;
      if (p && p.tm) s = 10 + (20 - p.tm);
      else if (p && BLOCKER[p.k] && goalT[p.k]) s = 6;
      else if (p && p.k === 'stone') s = 3;
      else if (cell.ice && goalT.ice && !(p && BLOCKER[p.k])) s = 5 + cell.ice;
      else if (p && p.k === 'f' && p.lock) s = 4;
      else if (p && BLOCKER[p.k]) s = 2;
      else if (p && p.k === 'f' && goalC[p.c]) s = 3;
      else if (p && p.k === 'f') s = 1;
      // ô ngay dưới hạt dẻ
      if (goalT.seed && r > 0 && this.inside(r - 1, c)) {
        var up = this.cells[r - 1][c].p;
        if (up && up.k === 'seed' && p && p.k === 'f') s = Math.max(s, 5);
      }
      if (s <= 0) continue;
      if (s > best) { best = s; list = [[r, c]]; } else if (s === best) list.push([r, c]);
    }
    if (!list.length) return null;
    return list[Math.floor(this.rng() * list.length)];
  };

  // ================= ĐỔI CHỖ =================
  // Trả về true nếu nước đi hợp lệ (đã tiêu 1 lượt). Nếu không hợp lệ thì đổi lại.
  B.trySwap = function (r1, c1, r2, c2, free) {
    if (!this.canSwap(r1, c1, r2, c2)) return false;
    this.events = [];
    this.cascade = 0;
    this.mudHitThisTurn = 0;
    var A = this.cells[r1][c1], Bc = this.cells[r2][c2], a = A.p, b = Bc.p;
    var queue = [];
    // --- tổ hợp có cầu vồng ---
    if (a.sp === 'rainbow' || b.sp === 'rainbow') {
      var rb = a.sp === 'rainbow' ? a : b, other = rb === a ? b : a;
      if (other.k === 'seed') return false;
      this._swapPieces(A, Bc);
      // vị trí SAU khi đổi chỗ
      var rbCell = rb === a ? [r2, c2] : [r1, c1], oCell = rb === a ? [r1, c1] : [r2, c2];
      this._useMove(free);
      rb.sp = null;
      this.hitCell(rbCell[0], rbCell[1], 'special', null);
      if (other.sp === 'rainbow') {
        other.sp = null;
        this._activate({ sp: 'all', r: oCell[0], c: oCell[1] }, queue);
      } else if (other.sp) {
        // biến mọi quả cùng màu thành quả đặc biệt rồi kích hoạt
        var kind = other.sp, col = other.c, list = [];
        for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
          var p = this.cells[r][c].p;
          if (p && p.k === 'f' && p.c === col && !p.lock && (!p.sp || p === other)) {
            p.sp = (kind === 'rowS' || kind === 'colS') ? (this.rng() < 0.5 ? 'rowS' : 'colS') : kind;
            list.push([r, c]);
          }
        }
        this._ev({ t: 'rainbow', r: rbCell[0], c: rbCell[1], color: col, convert: kind });
        for (var i = 0; i < list.length; i++) this.hitCell(list[i][0], list[i][1], 'special', queue);
      } else {
        this._ev({ t: 'rainbow', r: rbCell[0], c: rbCell[1], color: other.c });
        this._hitColor(other.c, queue);
      }
      this._runQueue(queue);
      this.lastSwap = null;
      return true;
    }
    // --- tổ hợp hai quả đặc biệt ---
    if (a.sp && b.sp && a.k === 'f' && b.k === 'f') {
      this._swapPieces(A, Bc);
      this._useMove(free);
      var s1 = a.sp, s2 = b.sp, isS = function (s) { return s === 'rowS' || s === 'colS'; };
      var tr = r1, tc = c1; // b đã sang ô 1
      a.sp = null; b.sp = null;
      var kindC = null, carry = null;
      if (isS(s1) && isS(s2)) kindC = 'cross';
      else if ((isS(s1) && s2 === 'bomb') || (isS(s2) && s1 === 'bomb')) kindC = 'cross3';
      else if (s1 === 'bomb' && s2 === 'bomb') kindC = 'bigBoom';
      else if (s1 === 'bee' && s2 === 'bee') kindC = 'bees';
      else { kindC = 'beeCarry'; carry = s1 === 'bee' ? s2 : s1; }
      this.hitCell(r1, c1, 'special', null);
      this.hitCell(r2, c2, 'special', null);
      if (kindC === 'bees') {
        for (var k = 0; k < 3; k++) queue.push({ sp: 'bee', r: tr, c: tc, color: b.c, carry: null });
      } else if (kindC === 'beeCarry') {
        queue.push({ sp: 'bee', r: tr, c: tc, color: b.c, carry: carry });
      } else queue.push({ sp: kindC, r: tr, c: tc, color: b.c });
      this._runQueue(queue);
      this.lastSwap = null;
      return true;
    }
    // --- đổi chỗ thường ---
    this._swapPieces(A, Bc);
    var groups = this.findGroups([[r2, c2], [r1, c1]]);
    var touch = groups.some(function (g) {
      return g.cells.some(function (rc) { return (rc[0] === r1 && rc[1] === c1) || (rc[0] === r2 && rc[1] === c2); });
    });
    if (!touch && !free) { this._swapPieces(A, Bc); return false; }
    this._useMove(free);
    this.lastSwap = [[r2, c2], [r1, c1]];
    this._clearGroups(groups);
    return true;
  };

  B._swapPieces = function (A, Bc) { var t = A.p; A.p = Bc.p; Bc.p = t; };
  B._useMove = function (free) { if (!free) { this.moves--; this.movesUsed++; } };

  // Phá các nhóm ghép, tạo quả đặc biệt. Trả về số nhóm.
  B._clearGroups = function (groups) {
    var queue = [], self = this, allCells = [];
    var creates = [];
    groups.forEach(function (g) {
      if (g.sp && g.at) creates.push({ r: g.at[0], c: g.at[1], sp: g.sp, color: g.color });
    });
    groups.forEach(function (g) {
      g.cells.forEach(function (rc) {
        var isAt = g.sp && g.at && g.at[0] === rc[0] && g.at[1] === rc[1];
        if (isAt) {
          // quả ở vị trí tạo: tính là đã phá (cho mục tiêu) rồi thay bằng quả đặc biệt
          var cell = self.cells[rc[0]][rc[1]], p = cell.p;
          if (cell.ice > 0) { cell.ice--; self.stats.bang++; self._ev({ t: 'ice', r: rc[0], c: rc[1], ice: cell.ice }); }
          if (p) {
            self.colorCollected[p.c]++; self.stats.mau[p.c]++;
            self.score += CB.DIEM_QUA;
            self._ev({ t: 'merge', r: rc[0], c: rc[1], p: p, cells: g.cells });
            cell.p = null;
          }
        } else self.hitCell(rc[0], rc[1], 'match', queue);
        allCells.push(rc);
      });
    });
    // đặt quả đặc biệt mới
    creates.forEach(function (cr) {
      var cell = self.cells[cr.r][cr.c];
      if (cell.p) return;
      var np = self._fruit(cr.color);
      np.sp = cr.sp; np.fresh = true;
      cell.p = np;
      self.score += CB.DIEM_TAO_DAC_BIET;
      if (cr.sp === 'rowS' || cr.sp === 'colS') self.stats.soc++;
      else if (cr.sp === 'bomb') self.stats.bom++;
      else if (cr.sp === 'rainbow') self.stats.cv++;
      else if (cr.sp === 'bee') self.stats.ong++;
      self._ev({ t: 'create', r: cr.r, c: cr.c, p: np });
    });
    this._adjDamage(allCells);
    this._runQueue(queue);
    return groups.length;
  };

  // Gỡ cờ bảo vệ sau mỗi bước
  B._unfresh = function () {
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var p = this.cells[r][c].p; if (p && p.fresh) p.fresh = false;
    }
  };

  // ================= RƠI XUỐNG =================
  B._above = function (r, c) {
    for (var y = r - 1; y >= 0; y--) if (this.cells[y][c].ex) return y;
    return -1;
  };
  B._below = function (r, c) {
    for (var y = r + 1; y < this.rows; y++) if (this.cells[y][c].ex) return y;
    return -1;
  };

  // Cho quả rơi và sinh quả mới cho tới khi ổn định. Trả về true nếu có gì thay đổi.
  B.settle = function () {
    this._unfresh();
    var any = false, guard = 0, spawnCount;
    do {
      var changed = false;
      spawnCount = spawnCount || new Array(this.cols).fill(0);
      for (var r = this.rows - 1; r >= 0; r--) {
        for (var c = 0; c < this.cols; c++) {
          var cell = this.cells[r][c];
          if (!cell.ex || cell.p) continue;
          var ar = this._above(r, c);
          if (ar < 0) {
            spawnCount[c]++;
            cell.p = this._spawnPiece();
            cell.p.spawnOff = spawnCount[c];
            this._ev({ t: 'spawn', r: r, c: c, p: cell.p, off: spawnCount[c] });
            changed = true;
            continue;
          }
          var src = this.cells[ar][c];
          if (!src.p) continue;
          if (this.movable(src.p)) {
            cell.p = src.p; src.p = null; changed = true; continue;
          }
          // bị chặn: thử lấy chéo từ trên-trái / trên-phải
          var dirs = this.rng() < 0.5 ? [-1, 1] : [1, -1];
          for (var d = 0; d < 2; d++) {
            var nc = c + dirs[d], nr = r - 1;
            if (!this.inside(nr, nc)) continue;
            var np = this.cells[nr][nc].p;
            if (!this.movable(np)) continue;
            var belowN = this.inside(r, nc) ? this.cells[r][nc] : null;
            if (belowN && !belowN.p) continue; // nó sẽ tự rơi thẳng
            cell.p = np; this.cells[nr][nc].p = null; changed = true; break;
          }
        }
      }
      if (changed) any = true;
      if (!changed) {
        // thu hạt dẻ ở đáy
        if (this._collectSeeds()) { changed = true; any = true; }
      }
    } while (changed && guard++ < 200);
    return any;
  };

  B._spawnPiece = function () {
    // hạt dẻ
    if (this.seedsNeed > 0 && this.seedsSpawned < this.seedsNeed) {
      var onBoard = this.count(function (cell) { return cell.p && cell.p.k === 'seed'; });
      if (onBoard < CB.HAT_TOI_DA_TREN_BAN && (onBoard === 0 || this.rng() < CB.TI_LE_RA_HAT)) {
        this.seedsSpawned++;
        return { id: this.nextId++, k: 'seed', c: -1, sp: null, lock: 0, tm: 0, hp: 0 };
      }
    }
    var f = this._fruit(Math.floor(this.rng() * this.nColors));
    // quả hẹn giờ
    var tTotal = this.level.timers || 0;
    if (tTotal && this.timersSpawned < tTotal) {
      var tOn = this.count(function (cell) { return cell.p && cell.p.tm > 0; });
      if (tOn < 2 && this.rng() < 0.08) { f.tm = this.level.timer || 15; this.timersSpawned++; }
    }
    return f;
  };

  B._collectSeeds = function () {
    var got = false;
    for (var c = 0; c < this.cols; c++) {
      for (var r = this.rows - 1; r >= 0; r--) {
        if (!this.cells[r][c].ex) continue;
        var p = this.cells[r][c].p;
        if (p && p.k === 'seed' && this._below(r, c) < 0) {
          this.cells[r][c].p = null;
          this.seedsCollected++;
          this.score += CB.DIEM_HAT_VE_DICH;
          this._ev({ t: 'seed', r: r, c: c, p: p });
          got = true;
        }
        break; // chỉ xét ô thấp nhất
      }
    }
    return got;
  };

  // Một bước dây chuyền: tìm hàng ghép mới sau khi rơi. Trả về true nếu có.
  B.cascadeStep = function () {
    var groups = this.findGroups(null);
    if (!groups.length) return false;
    this.cascade++;
    this._clearGroups(groups);
    return true;
  };

  // ================= KẾT THÚC LƯỢT =================
  // Trả về 'win' | 'lose' | 'play'
  B.endTurn = function () {
    // bùn lan
    var self = this;
    if (this.mudHitThisTurn === 0) {
      var muds = [];
      for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
        var p = this.cells[r][c].p;
        if (p && p.k === 'mud') muds.push([r, c]);
      }
      for (var n = 0; n < CB.BUN_LAN_MOI_LUOT && muds.length; n++) {
        var opts = [];
        muds.forEach(function (m) {
          N4.forEach(function (d) {
            var rr = m[0] + d[0], cc = m[1] + d[1];
            if (!self.inside(rr, cc)) return;
            var q = self.cells[rr][cc].p;
            if (q && q.k === 'f' && !q.sp && !q.lock && !q.tm) opts.push([rr, cc, m[0], m[1]]);
          });
        });
        if (!opts.length) break;
        var o = opts[Math.floor(this.rng() * opts.length)];
        this.cells[o[0]][o[1]].p = this._blk('mud', 1);
        this._ev({ t: 'mudGrow', r: o[0], c: o[1], fr: o[2], fc: o[3] });
      }
    }
    this.mudHitThisTurn = 0;
    // đếm lùi quả hẹn giờ
    var boom = false;
    for (var r2 = 0; r2 < this.rows; r2++) for (var c2 = 0; c2 < this.cols; c2++) {
      var q2 = this.cells[r2][c2].p;
      if (q2 && q2.tm > 0) { q2.tm--; if (q2.tm <= 0) { boom = true; q2.tmOut = 1; this._ev({ t: 'timerOut', r: r2, c: c2 }); } }
    }
    if (this.isWon()) return 'win';
    if (boom) { this.lost = 'timer'; return 'lose'; }
    if (this.moves <= 0) { this.lost = 'moves'; return 'lose'; }
    if (!this.hasValidMove()) this.shuffle();
    return 'play';
  };

  // ================= NƯỚC ĐI HỢP LỆ =================
  B._matchAt = function (r, c) {
    var k = this._colorAt(r, c);
    if (k < 0) return false;
    var n = 1, x;
    for (x = c - 1; this._colorAt(r, x) === k; x--) n++;
    for (x = c + 1; this._colorAt(r, x) === k; x++) n++;
    if (n >= 3) return true;
    n = 1;
    for (x = r - 1; this._colorAt(x, c) === k; x--) n++;
    for (x = r + 1; this._colorAt(x, c) === k; x++) n++;
    if (n >= 3) return true;
    for (var dr = -1; dr <= 0; dr++) for (var dc = -1; dc <= 0; dc++) {
      if (this._colorAt(r + dr, c + dc) === k && this._colorAt(r + dr + 1, c + dc) === k &&
        this._colorAt(r + dr, c + dc + 1) === k && this._colorAt(r + dr + 1, c + dc + 1) === k) return true;
    }
    return false;
  };

  B.listMoves = function (limit) {
    var out = [];
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      for (var d = 0; d < 2; d++) {
        var r2 = r + (d === 1 ? 1 : 0), c2 = c + (d === 0 ? 1 : 0);
        if (!this.canSwap(r, c, r2, c2)) continue;
        var a = this.cells[r][c].p, b = this.cells[r2][c2].p;
        var ok = false;
        if ((a.sp === 'rainbow' && b.k === 'f') || (b.sp === 'rainbow' && a.k === 'f')) ok = true;
        else if (a.sp && b.sp) ok = true;
        else {
          this.cells[r][c].p = b; this.cells[r2][c2].p = a;
          ok = this._matchAt(r, c) || this._matchAt(r2, c2);
          this.cells[r][c].p = a; this.cells[r2][c2].p = b;
        }
        if (ok) { out.push([r, c, r2, c2]); if (limit && out.length >= limit) return out; }
      }
    }
    return out;
  };
  B.hasValidMove = function () { return this.listMoves(1).length > 0; };

  // Nước gợi ý: ưu tiên tạo quả đặc biệt / phá nhiều
  B.hintMove = function () {
    var moves = this.listMoves(0), best = null, bestS = -1, self = this;
    moves.forEach(function (m) {
      var s = self._quickScore(m);
      if (s > bestS) { bestS = s; best = m; }
    });
    return best;
  };
  B._quickScore = function (m) {
    var a = this.cells[m[0]][m[1]].p, b = this.cells[m[2]][m[3]].p;
    if (a.sp && b.sp) return 50;
    if (a.sp === 'rainbow' || b.sp === 'rainbow') return 40;
    this.cells[m[0]][m[1]].p = b; this.cells[m[2]][m[3]].p = a;
    var gs = this.findGroups([[m[2], m[3]], [m[0], m[1]]]), s = 0;
    this.cells[m[0]][m[1]].p = a; this.cells[m[2]][m[3]].p = b;
    gs.forEach(function (g) {
      s += g.cells.length;
      if (g.sp === 'rainbow') s += 30; else if (g.sp === 'bomb') s += 14; else if (g.sp) s += 9;
    });
    return s + (m[0] + m[2]) * 0.05;
  };

  // ================= XÁO TRỘN =================
  B.shuffle = function (silent) {
    var pos = [], pcs = [], r, c, tries = 0;
    for (r = 0; r < this.rows; r++) for (c = 0; c < this.cols; c++) {
      var p = this.cells[r][c].p;
      if (p && p.k === 'f' && !p.lock) { pos.push([r, c]); pcs.push(p); }
    }
    do {
      for (var i = pcs.length - 1; i > 0; i--) { var j = Math.floor(this.rng() * (i + 1)); var t = pcs[i]; pcs[i] = pcs[j]; pcs[j] = t; }
      for (i = 0; i < pos.length; i++) this.cells[pos[i][0]][pos[i][1]].p = pcs[i];
      tries++;
      if (tries > 60) {
        // đổi màu luôn nếu xáo mãi không được
        for (i = 0; i < pos.length; i++) {
          var q = this.cells[pos[i][0]][pos[i][1]].p;
          if (!q.sp) q.c = this._safeColor(pos[i][0], pos[i][1]);
        }
      }
    } while ((this.findGroups(null).length || !this.hasValidMove()) && tries < 120);
    if (!silent) this._ev({ t: 'shuffle' });
  };

  // ================= TRỢ GIÚP =================
  B.useTool = function (tool, r, c) {
    this.events = [];
    this.cascade = 0;
    var queue = [], i;
    if (tool === 'bua') {
      if (!this.inside(r, c)) return false;
      var p = this.cells[r][c].p;
      if (p && p.k === 'seed') return false;
      this._ev({ t: 'tool', tool: tool, r: r, c: c });
      this.hitCell(r, c, 'tool', queue);
    } else if (tool === 'caoHang') {
      this._ev({ t: 'tool', tool: tool, r: r, c: c });
      for (i = 0; i < this.cols; i++) this.hitCell(r, i, 'tool', queue);
    } else if (tool === 'xengCot') {
      this._ev({ t: 'tool', tool: tool, r: r, c: c });
      for (i = 0; i < this.rows; i++) this.hitCell(i, c, 'tool', queue);
    } else return false;
    this._runQueue(queue);
    return true;
  };

  // Biến 1 quả thường ngẫu nhiên thành quả đặc biệt (Khởi đầu hoa / thưởng cuối màn)
  B.makeRandomSpecial = function (sp) {
    var list = [];
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var p = this.cells[r][c].p;
      if (p && p.k === 'f' && !p.sp && !p.lock && !p.tm) list.push([r, c]);
    }
    if (!list.length) return null;
    var rc = list[Math.floor(this.rng() * list.length)];
    this.cells[rc[0]][rc[1]].p.sp = sp;
    return rc;
  };

  // Bước thưởng cuối màn: kích hoạt 1 quả đặc biệt còn trên bàn. Trả về true nếu có.
  B.bonusActivate = function () {
    this.events = [];
    for (var r = 0; r < this.rows; r++) for (var c = 0; c < this.cols; c++) {
      var p = this.cells[r][c].p;
      if (p && p.k === 'f' && p.sp) {
        var queue = [];
        this.hitCell(r, c, 'special', queue);
        this._runQueue(queue);
        return true;
      }
    }
    return false;
  };

  // ================= SAO CHÉP (cho bot) =================
  B.clone = function (seed) {
    var b = new Board(this.level, { seed: seed, moves: this.moves, noInit: true });
    b.cells = this.cells.map(function (row) {
      return row.map(function (cell) {
        var p = cell.p;
        return { ex: cell.ex, ice: cell.ice, p: p ? { id: p.id, k: p.k, c: p.c, sp: p.sp, lock: p.lock, tm: p.tm, hp: p.hp } : null };
      });
    });
    b.goals = this.goals;
    b.seedsNeed = this.seedsNeed;
    b.score = this.score; b.nextId = this.nextId;
    b.seedsCollected = this.seedsCollected; b.seedsSpawned = this.seedsSpawned;
    b.timersSpawned = this.timersSpawned;
    b.colorCollected = this.colorCollected.slice();
    b.movesUsed = this.movesUsed;
    return b;
  };

  // Chạy hết dây chuyền ngay (dùng cho bot / thử nghiệm)
  B.resolveAll = function () {
    var guard = 0;
    do { this.settle(); } while (this.cascadeStep() && guard++ < 100);
  };

  G.taoRng = taoRng;
  G.Board = Board;
})(typeof window !== 'undefined' ? (window.VTC = window.VTC || {}) : (global.VTC = global.VTC || {}));
