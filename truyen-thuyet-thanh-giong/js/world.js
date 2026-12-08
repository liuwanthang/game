/* =====================================================================
   TẠO BẢN ĐỒ: màn hình ngoài trời và phòng trong hang
   ---------------------------------------------------------------------
   Mỗi màn là lưới 17x11 ô. Ký hiệu ô:
     .  đất            ,  đường đất         f  hoa (đi được)
     #  tường/cây/đá   X  vật cản ẩn (dưới nhà)
     g  bụi cỏ (chém được)                  v  chum (đập được)
     W  nước sâu (cần Phao Bầu)             H  hố/vực (nhảy bằng Giày Cỏ)
     T  bụi gai/mạng nhện (đốt bằng Đèn)    C  đá nứt (đập bằng Roi Sắt)
     B  tảng đá (nhấc bằng Găng Đồng)       G  cầu/song sắt đang đóng
     =  cầu đã hạ                           S  công tắc  s  công tắc đã bật
     F  cổng thành (cần Ngựa Sắt)           D  cửa hang
     d  cửa mở  l  cửa khoá  b  cửa trùm    z  cửa sập (đóng khi đánh nhau)
     P  khối đá đẩy được    p  nút nhấn     o  đuốc tắt   O  đuốc cháy
     c  rương nhỏ  e  rương đã mở  K  rương lớn  k  rương lớn đã mở
     x  lối thoát (ra khỏi hang)
   ===================================================================== */
'use strict';
(function () {
  var COLS = TG.COLS, ROWS = TG.ROWS;
  var MX = 8, MY = 5; // ô giữa màn

  /* ---------- Số ngẫu nhiên có hạt giống (để bản đồ luôn giống nhau) ---------- */
  function rng(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  TG.rng = rng; TG.hashStr = hashStr;

  function grid(ch) {
    var t = [];
    for (var y = 0; y < ROWS; y++) { t.push([]); for (var x = 0; x < COLS; x++) t[y].push(ch); }
    return t;
  }
  function inb(x, y) { return x >= 0 && y >= 0 && x < COLS && y < ROWS; }
  function set(t, x, y, c) { if (inb(x, y)) t[y][x] = c; }
  function get(t, x, y) { return inb(x, y) ? t[y][x] : '#'; }

  /* ---------- Bảng thuộc tính ô ---------- */
  // Ô đi bộ được bình thường
  var WALK = { '.': 1, ',': 1, 'f': 1, '=': 1, 'D': 1, 'd': 1, 'p': 1, 'x': 1 };
  TG.WALK = WALK;
  TG.isWalk = function (c) { return !!WALK[c]; };
  // Ô cản đường nhưng quái bay qua được
  TG.isLow = function (c) { return c === 'W' || c === 'H' || c === 'g'; };

  /* ---------- Thế giới: kiểm tra màn & đường nối ---------- */
  function cellRegion(rx, ry) {
    if (rx < 0 || ry < 0 || rx >= TG.WORLD_W || ry >= TG.WORLD_H) return null;
    var c = TG.WORLD[ry][rx];
    return c === '.' ? null : +c;
  }
  TG.cellRegion = cellRegion;
  var DIRS = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
  TG.DIRS = DIRS;
  // Tìm đường nối đặc biệt giữa 2 màn
  function findLink(ax, ay, bx, by) {
    for (var i = 0; i < TG.LINKS.length; i++) {
      var L = TG.LINKS[i];
      if (L.a[0] === ax && L.a[1] === ay && L.b[0] === bx && L.b[1] === by) return { link: L, side: 'a' };
      if (L.b[0] === ax && L.b[1] === ay && L.a[0] === bx && L.a[1] === by) return { link: L, side: 'b' };
    }
    return null;
  }
  // Hai màn kề nhau có thông nhau không
  TG.owLinked = function (rx, ry, dir) {
    var d = DIRS[dir], nx = rx + d[0], ny = ry + d[1];
    var a = cellRegion(rx, ry), b = cellRegion(nx, ny);
    if (!a || !b) return false;
    if (a === b) return true;
    return !!findLink(rx, ry, nx, ny);
  };

  /* ---------- Tạo màn ngoài trời ---------- */
  function carveLine(t, x0, y0, x1, y1, road) {
    // đào đường chữ L từ (x0,y0) tới (x1,y1): đi ngang trước rồi dọc
    var x = x0, y = y0;
    function clear(px, py) {
      if (px <= 0 || py <= 0 || px >= COLS - 1 || py >= ROWS - 1) {
        // mép màn: chỉ mở nếu đang là lối ra
        if (t[py] && t[py][px] !== undefined && road) t[py][px] = road;
        return;
      }
      var c = t[py][px];
      if (road) t[py][px] = road;
      else if (!WALK[c]) t[py][px] = '.';
    }
    clear(x, y);
    while (x !== x1) { x += x1 > x ? 1 : -1; clear(x, y); }
    while (y !== y1) { y += y1 > y ? 1 : -1; clear(x, y); }
  }

  function genOverworld(rx, ry) {
    var key = rx + ',' + ry;
    var region = cellRegion(rx, ry);
    var biome = TG.biomeOf(rx, ry);
    var R = rng(hashStr('ow' + key));
    var t = grid('.');
    var feat = TG.FEATURES[key] || {};
    var room = { map: 'ow', rx: rx, ry: ry, key: key, region: region, biome: biome, tier: TG.REGIONS[region].tier,
      t: t, npcs: [], houses: [], chests: {}, items: [], spawns: [], exits: {}, lines: [], dark: false };

    // Viền
    for (var x = 0; x < COLS; x++) { t[0][x] = '#'; t[ROWS - 1][x] = '#'; }
    for (var y = 0; y < ROWS; y++) { t[y][0] = '#'; t[y][COLS - 1] = '#'; }

    // Cảnh vật ngẫu nhiên: cụm cây/đá, bụi cỏ, hoa
    var density = { village: 0.05, bamboo: 0.13, field: 0.06, forest: 0.15, rock: 0.12, lake: 0.06, mountain: 0.11, fort: 0.06 }[biome];
    for (y = 1; y < ROWS - 1; y++) for (x = 1; x < COLS - 1; x++) {
      var r = R();
      if (r < density) t[y][x] = '#';
      else if (r < density + 0.07) t[y][x] = 'g';
      else if (r < density + 0.13) t[y][x] = 'f';
    }
    // Ao nước tự nhiên cho vùng đồng & hồ
    if (biome === 'field' || biome === 'lake') {
      var np = biome === 'lake' ? 2 : 1;
      for (var i = 0; i < np; i++) {
        var px = 3 + Math.floor(R() * 10), py = 2 + Math.floor(R() * 6);
        for (var yy = 0; yy < 2; yy++) for (var xx = 0; xx < 3; xx++) set(t, px + xx, py + yy, 'W');
      }
    }

    // Lối ra & đường đất về giữa màn
    var exitsDef = {
      n: [[7, 0], [8, 0], [9, 0]], s: [[7, ROWS - 1], [8, ROWS - 1], [9, ROWS - 1]],
      w: [[0, 4], [0, 5], [0, 6]], e: [[COLS - 1, 4], [COLS - 1, 5], [COLS - 1, 6]],
    };
    for (var dir in DIRS) {
      if (!TG.owLinked(rx, ry, dir)) continue;
      room.exits[dir] = true;
      exitsDef[dir].forEach(function (p) { t[p[1]][p[0]] = '.'; });
      // làn rộng 3 ô, giữa là đường đất
      var ex = dir === 'w' ? 0 : dir === 'e' ? COLS - 1 : 8;
      var ey = dir === 'n' ? 0 : dir === 's' ? ROWS - 1 : 5;
      for (var off = -1; off <= 1; off++) {
        if (dir === 'n' || dir === 's') carveLine(t, ex + off, ey, ex + off, MY, null);
        else carveLine(t, ex, ey + off, MX, ey + off, null);
      }
      if (dir === 'n' || dir === 's') carveLine(t, ex, ey, MX, MY, ',');
      else carveLine(t, ex, ey, MX, MY, ',');
    }
    // ô giữa luôn trống
    for (y = MY - 1; y <= MY + 1; y++) for (x = MX - 1; x <= MX + 1; x++) if (!WALK[t[y][x]]) t[y][x] = '.';

    // Hàm phụ: dọn một vùng chữ nhật
    function clearRect(x0, y0, x1, y1, ch) {
      for (var yy = y0; yy <= y1; yy++) for (var xx = x0; xx <= x1; xx++)
        if (xx > 0 && yy > 0 && xx < COLS - 1 && yy < ROWS - 1 && t[yy][xx] !== 'X') t[yy][xx] = ch || '.';
    }
    // Hàm phụ: đảm bảo ô (x,y) nối được về giữa màn
    function connect(x, y) { carveLine(t, x, y, MX, MY, null); }

    // Nhà
    (feat.houses || []).forEach(function (h) {
      clearRect(h.x - 1, h.y - 1, h.x + 4, h.y + 3);
      for (var yy = 0; yy < 3; yy++) for (var xx = 0; xx < 4; xx++) set(t, h.x + xx, h.y + yy, 'X');
      room.houses.push(h);
    });
    // NPC
    for (var id in TG.NPCS) {
      var n = TG.NPCS[id];
      if (n.at !== key) continue;
      for (var yy0 = n.y; yy0 <= n.y + 1; yy0++) for (var xx0 = n.x - 1; xx0 <= n.x + 1; xx0++)
        if (xx0 > 0 && yy0 > 0 && xx0 < COLS - 1 && yy0 < ROWS - 1 && !WALK[t[yy0][xx0]] && t[yy0][xx0] !== 'X') t[yy0][xx0] = '.';
      if (!WALK[t[n.y][n.x]]) set(t, n.x, n.y, '.');
      connect(n.x, n.y + 1);
      room.npcs.push({ id: id, x: n.x, y: n.y });
    }
    // Đồ nhiệm vụ
    for (var qid in TG.QUESTS) {
      var q = TG.QUESTS[qid];
      (q.items || []).forEach(function (it, idx) {
        if (it[0] !== key) return;
        room.items.push({ quest: qid, idx: idx, x: it[1], y: it[2] });
      });
    }
    // Ao sen (3x3 nước, giữa có hoa sen)
    if (feat.pond) {
      var pdx = feat.pond[0], pdy = feat.pond[1];
      clearRect(pdx - 2, pdy - 2, pdx + 2, pdy + 2);
      for (yy = -1; yy <= 1; yy++) for (xx = -1; xx <= 1; xx++) set(t, pdx + xx, pdy + yy, 'W');
      connect(pdx, pdy + 2);
    }
    // Ô quest trên cạn: nối về giữa
    room.items.forEach(function (it) {
      if (feat.pond && it.x === feat.pond[0] && it.y === feat.pond[1]) return;
      set(t, it.x, it.y, '.');
      connect(it.x, it.y);
    });

    // Cửa hang
    if (feat.dungeon) {
      var dx = feat.at ? feat.at[0] : 8, dy = feat.at ? feat.at[1] : 2;
      clearRect(dx - 3, dy - 1, dx + 3, dy + 2);
      for (xx = dx - 2; xx <= dx + 2; xx++) { set(t, xx, dy - 1, '#'); }
      set(t, dx - 2, dy, '#'); set(t, dx - 1, dy, '#'); set(t, dx + 1, dy, '#'); set(t, dx + 2, dy, '#');
      set(t, dx, dy, 'D');
      carveLine(t, dx, dy + 1, MX, MY, ',');
      room.dungeon = feat.dungeon;
      room.dungeonAt = [dx, dy];
      if (feat.gate) {
        set(t, dx - 1, dy + 1, feat.gate === 'F' ? '#' : feat.gate);
        set(t, dx, dy + 1, feat.gate);
        set(t, dx + 1, dy + 1, feat.gate === 'F' ? '#' : feat.gate);
      }
    }

    // Ô bí mật có mảnh tim
    if (feat.heart) {
      var hx = feat.heart.x, hy = feat.heart.y, g = feat.heart.gate;
      clearRect(hx - 2, hy - 2, hx + 2, hy + 2);
      for (yy = -1; yy <= 1; yy++) for (xx = -1; xx <= 1; xx++) {
        if (xx === 0 && yy === 0) continue;
        var ring = g === 'J' ? 'H' : g;
        // vòng đá nứt/tảng đá/gai: góc là cây cho đẹp và chắc chắn
        if ((g === 'C' || g === 'B' || g === 'T') && xx !== 0 && yy !== 0) ring = '#';
        set(t, hx + xx, hy + yy, ring);
      }
      set(t, hx, hy, '.');
      // lối tiếp cận phía dưới hoặc trên
      var ay = hy + 2 <= ROWS - 2 ? hy + 2 : hy - 2;
      connect(hx, ay);
      room.items.push({ heart: feat.heart.id, x: hx, y: hy });
    }

    // Chướng ngại giữa 2 vùng (dải chắn ngang hết màn)
    for (dir in DIRS) {
      if (!room.exits[dir]) continue;
      var d = DIRS[dir];
      var L = findLink(rx, ry, rx + d[0], ry + d[1]);
      if (!L || L.side !== 'a') continue;
      placeLine(t, dir, L.link.gate, room);
    }
    return room;
  }

  // Đặt dải chắn sát lối ra 'dir'
  function placeLine(t, dir, gate, room) {
    var thick = (gate === 'W' || gate === 'O') ? 2 : 1;
    var vertical = dir === 'e' || dir === 'w';
    var len = vertical ? ROWS : COLS;
    // vị trí: cách mép 3 ô (vùng xa rộng 2 ô)
    var pos0 = dir === 'e' ? COLS - 1 - 2 - thick : dir === 'w' ? 3 : dir === 's' ? ROWS - 1 - 1 - thick : 2;
    if (dir === 'n' && thick === 2) pos0 = 2; // hàng 2,3 ; vùng xa = hàng 1
    // dọn dải phía xa và 2 dải phía gần
    var far0, far1, near0, near1;
    if (dir === 'e') { far0 = pos0 + thick; far1 = COLS - 2; near0 = pos0 - 2; near1 = pos0 - 1; }
    if (dir === 'w') { far0 = 1; far1 = pos0 - 1; near0 = pos0 + thick; near1 = pos0 + thick + 1; }
    if (dir === 's') { far0 = pos0 + thick; far1 = ROWS - 2; near0 = pos0 - 2; near1 = pos0 - 1; }
    if (dir === 'n') { far0 = 1; far1 = pos0 - 1; near0 = pos0 + thick; near1 = pos0 + thick + 1; }
    for (var i = 1; i < len - 1; i++) {
      for (var p = far0; p <= far1; p++) { if (vertical) t[i][p] = '.'; else t[p][i] = '.'; }
      for (p = near0; p <= near1; p++) {
        var c = vertical ? t[i][p] : t[p][i];
        if (!WALK[c]) { if (vertical) t[i][p] = '.'; else t[p][i] = '.'; }
      }
      for (p = pos0; p < pos0 + thick; p++) {
        var ch = gate === 'O' ? 'W' : gate === 'J' ? 'H' : gate;
        if (vertical) t[i][p] = ch; else t[p][i] = ch;
      }
    }
    // đường đất ở vùng xa
    for (p = far0; p <= far1; p++) { if (vertical) t[5][p] = ','; else t[p][8] = ','; }
    if (gate === 'O') {
      // cầu 3 ô ở giữa, công tắc ở vùng xa
      for (p = pos0; p < pos0 + thick; p++) for (var k = -1; k <= 1; k++) {
        if (vertical) t[5 + k][p] = 'G'; else t[p][8 + k] = 'G';
      }
      var sx = vertical ? (dir === 'e' ? COLS - 2 : 1) : 11, sy = vertical ? 2 : (dir === 's' ? ROWS - 2 : 1);
      t[sy][sx] = 'S';
      room.switchAt = [sx, sy];
    }
    room.lines.push({ dir: dir, gate: gate, pos: pos0, thick: thick });
  }

  /* ---------- Hang động ---------- */
  // Đọc sơ đồ hang → danh sách phòng & cửa nối
  function parseDungeon(id) {
    var D = TG.DUNGEONS[id];
    if (D._parsed) return D._parsed;
    var rooms = {}, conns = {};
    var m = D.map;
    for (var r = 0; r < m.length; r++) for (var c = 0; c < m[r].length; c++) {
      var ch = m[r][c];
      if (ch === ' ') continue;
      if (r % 2 === 0 && c % 2 === 0) {
        rooms[(c / 2) + ',' + (r / 2)] = { cx: c / 2, cy: r / 2, type: ch, doors: {} };
      }
    }
    for (r = 0; r < m.length; r++) for (c = 0; c < m[r].length; c++) {
      ch = m[r][c];
      if (ch === ' ') continue;
      var a, b, da, db;
      if (r % 2 === 0 && c % 2 === 1) { // nối ngang
        a = ((c - 1) / 2) + ',' + (r / 2); b = ((c + 1) / 2) + ',' + (r / 2); da = 'e'; db = 'w';
      } else if (r % 2 === 1 && c % 2 === 0) { // nối dọc
        a = (c / 2) + ',' + ((r - 1) / 2); b = (c / 2) + ',' + ((r + 1) / 2); da = 's'; db = 'n';
      } else continue;
      if (!rooms[a] || !rooms[b]) continue;
      var kind = (ch === '-' || ch === '|') ? 'open' : ch;
      var cid = a + '|' + b;
      conns[cid] = { id: cid, a: a, b: b, kind: kind };
      rooms[a].doors[da] = { to: b, kind: kind, conn: cid };
      rooms[b].doors[db] = { to: a, kind: kind, conn: cid };
    }
    var entrance = null;
    for (var k in rooms) if (rooms[k].type === 'e') entrance = k;
    rooms[entrance].doors.s = { to: 'out', kind: 'out' };
    D._parsed = { rooms: rooms, conns: conns, entrance: entrance };
    return D._parsed;
  }
  TG.parseDungeon = parseDungeon;

  var DOOR_POS = { n: [8, 0], s: [8, ROWS - 1], w: [0, 5], e: [COLS - 1, 5] };
  var DOOR_IN = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] };
  TG.DOOR_POS = DOOR_POS; TG.DOOR_IN = DOOR_IN;

  // Các ô phải để trống (lối đi giữa các cửa)
  function laneCells() {
    var s = {};
    for (var x = 1; x < COLS - 1; x++) for (var y = 4; y <= 6; y++) s[x + ',' + y] = 1;
    for (var y2 = 1; y2 < ROWS - 1; y2++) for (var x2 = 7; x2 <= 9; x2++) s[x2 + ',' + y2] = 1;
    return s;
  }

  function genDungeonRoom(did, key, save) {
    var D = TG.DUNGEONS[did];
    var P = parseDungeon(did);
    var spec = P.rooms[key];
    var R = rng(hashStr(did + ':' + key));
    var t = grid('.');
    var tier = D.tier;
    var room = { map: did, key: key, cx: spec.cx, cy: spec.cy, type: spec.type, tier: tier, t: t, dungeon: did,
      npcs: [], houses: [], chests: {}, items: [], spawns: [], blades: [], plates: [], torches: [], doors: spec.doors,
      shutter: false, reward: null, dark: false, boss: null, switches: [] };
    for (var x = 0; x < COLS; x++) { t[0][x] = '#'; t[ROWS - 1][x] = '#'; }
    for (var y = 0; y < ROWS; y++) { t[y][0] = '#'; t[y][COLS - 1] = '#'; }

    var lanes = laneCells();
    var type = spec.type;
    var isOpen = function (cid) { return save && save.conn && save.conn[did + ':' + cid]; };

    // Trang trí: cột đá đối xứng (không chắn lối đi)
    var pillarSets = [
      [[3, 2], [13, 2], [3, 8], [13, 8]],
      [[4, 3], [12, 3], [4, 7], [12, 7]],
      [[2, 2], [14, 2], [2, 8], [14, 8], [5, 2], [11, 2], [5, 8], [11, 8]],
      [],
    ];
    var decoChar = (did === 'd5' && type !== 'b') ? 'W' : '#';
    if (type !== 'b' && type !== 't') {
      var ps = pillarSets[Math.floor(R() * pillarSets.length)];
      ps.forEach(function (p) { if (!lanes[p[0] + ',' + p[1]]) t[p[1]][p[0]] = (R() < 0.5 ? decoChar : '#'); });
    }
    // Chum
    if (type !== 'b' && type !== 'e') {
      var pots = [[1, 1], [15, 1], [1, 9], [15, 9]];
      pots.forEach(function (p) { if (R() < 0.45) t[p[1]][p[0]] = 'v'; });
    }

    // Cửa
    for (var dir in spec.doors) {
      var dd = spec.doors[dir];
      var dp = DOOR_POS[dir], di = DOOR_IN[dir];
      var fx = dp[0] + di[0], fy = dp[1] + di[1]; // ô ngay trước cửa
      var side = [di[1] !== 0 ? [1, 0] : [0, 1]][0];
      var ch = 'd';
      var open = dd.conn && isOpen(dd.conn);
      if (dd.kind === 'L') ch = open ? 'd' : 'l';
      else if (dd.kind === 'X') ch = open ? 'd' : 'b';
      else if (dd.kind === 'C') ch = open ? 'd' : 'C';
      else if (dd.kind === 'T') ch = open ? 'd' : 'T';
      else if (dd.kind === 'O') ch = open ? 'd' : 'G';
      t[dp[1]][dp[0]] = ch;
      // dọn trước cửa
      for (var k = -1; k <= 1; k++) for (var dep = 1; dep <= 2; dep++) {
        var cx = dp[0] + di[0] * dep + side[0] * k, cy = dp[1] + di[1] * dep + side[1] * k;
        if (cx > 0 && cy > 0 && cx < COLS - 1 && cy < ROWS - 1) t[cy][cx] = '.';
      }
      if (dd.kind === 'J') {
        for (k = -1; k <= 1; k++) t[fy + side[1] * k][fx + side[0] * k] = 'H';
      } else if (dd.kind === 'W') {
        for (k = -1; k <= 1; k++) for (dep = 1; dep <= 2; dep++)
          t[dp[1] + di[1] * dep + side[1] * k][dp[0] + di[0] * dep + side[0] * k] = 'W';
      } else if (dd.kind === 'H') {
        t[fy][fx] = 'B';
      } else if (dd.kind === 'O') {
        room.switches.push(dd.conn);
      }
    }
    // Công tắc trên đảo hố (bấm bằng Nón Lá)
    if (room.switches.length) {
      // chọn góc không có cửa gần
      var corners = [[13, 2], [3, 2], [13, 8], [3, 8]];
      var sp = corners[0];
      for (var ci = 0; ci < corners.length; ci++) {
        var cc = corners[ci], bad = false;
        for (dir in spec.doors) {
          var p2 = DOOR_POS[dir];
          if (Math.abs(p2[0] - cc[0]) + Math.abs(p2[1] - cc[1]) < 5) bad = true;
        }
        if (!bad) { sp = cc; break; }
      }
      for (var yy = -1; yy <= 1; yy++) for (var xx = -1; xx <= 1; xx++) t[sp[1] + yy][sp[0] + xx] = 'H';
      t[sp[1]][sp[0]] = isOpen(room.switches[0]) ? 's' : 'S';
      room.switchAt = sp;
    }

    // Nội dung theo loại phòng
    var nEn = TG.BALANCE.ROOM_ENEMIES[tier];
    var spawnEnemies = function (n) {
      for (var i = 0; i < n; i++) room.spawns.push({ type: D.pool[Math.floor(R() * D.pool.length)] });
    };
    var center = [8, 5];
    var solvedKey = did + ':' + key;
    var solved = save && save.solved && save.solved[solvedKey];
    room.solved = !!solved;

    if (type === 'e') {
      t[2][3] = '#'; t[2][13] = '#'; // tượng đá
      room.sign = D.name;
    } else if (type === 'n') {
      spawnEnemies(Math.max(1, nEn - 2));
    } else if (type === 'c') {
      spawnEnemies(nEn); room.shutter = true;
    } else if (type === 'k' || type === 'd') {
      spawnEnemies(nEn); room.shutter = true; room.reward = { kind: 'key', at: center };
      if (type === 'd') room.dark = true;
    } else if (type === 'g') {
      spawnEnemies(Math.max(1, nEn - 3));
      // lưỡi dao chạy dọc/ngang
      room.blades.push({ x: 4, y: 2, axis: 'y', len: 6 }, { x: 12, y: 8, axis: 'y', len: 6 });
      if (tier >= 3) room.blades.push({ x: 2, y: 4, axis: 'x', len: 12 });
      if (tier >= 5) room.blades.push({ x: 14, y: 6, axis: 'x', len: 12 });
    } else if (type === 'p') {
      // đẩy khối đá lên nút nhấn
      var variants = [
        { blocks: [[5, 3]], plates: [[5, 7]] },
        { blocks: [[11, 3]], plates: [[13, 3]] },
        { blocks: [[4, 7]], plates: [[4, 2]] },
      ];
      if (tier >= 3) variants = [
        { blocks: [[5, 3], [11, 7]], plates: [[5, 7], [11, 3]] },
        { blocks: [[3, 3], [13, 7]], plates: [[3, 7], [13, 3]] },
      ];
      var v = variants[Math.floor(R() * variants.length)];
      // dọn vùng xếp đá
      for (y = 1; y < ROWS - 1; y++) for (x = 1; x < COLS - 1; x++) if (t[y][x] === '#' || t[y][x] === 'W') t[y][x] = '.';
      v.plates.forEach(function (p) { t[p[1]][p[0]] = solved ? 'M' : 'p'; room.plates.push(p); });
      if (!solved) v.blocks.forEach(function (b) { t[b[1]][b[0]] = 'P'; });
      room.reward = { kind: 'key', at: center };
      if (tier >= 2) spawnEnemies(Math.max(1, nEn - 3));
    } else if (type === 't') {
      var tp = tier >= 4 ? [[2, 2], [14, 2], [2, 8], [14, 8]] : [[4, 2], [12, 2], [4, 8], [12, 8]];
      if (tier <= 2) tp = [[4, 2], [12, 8]];
      tp.forEach(function (p) { t[p[1]][p[0]] = solved ? 'O' : 'o'; room.torches.push(p); });
      room.reward = { kind: 'key', at: center };
      spawnEnemies(Math.max(1, nEn - 2));
    } else if (type === 'i') {
      spawnEnemies(nEn + 1); room.shutter = true; room.reward = { kind: 'item', item: D.item, at: center, big: true };
    } else if (type === 'B') {
      spawnEnemies(nEn + 1); room.shutter = true; room.reward = { kind: 'bosskey', at: center, big: true };
    } else if (type === 'h') {
      spawnEnemies(Math.max(1, nEn - 1)); room.shutter = true; room.reward = { kind: 'heart', id: did, at: center };
    } else if (type === 'z') {
      spawnEnemies(Math.max(1, nEn - 1)); room.shutter = true; room.reward = { kind: 'coins', n: 30 * tier, at: center };
    } else if (type === 'b') {
      // phòng trùm: trống trải
      for (y = 1; y < ROWS - 1; y++) for (x = 1; x < COLS - 1; x++) if (!WALK[t[y][x]] && !isDoorCell(x, y)) t[y][x] = '.';
      room.shutter = true; room.boss = D.boss;
      if (D.boss === 'thuongluong') {
        for (y = 3; y <= 7; y++) for (x = 3; x <= 13; x++) t[y][x] = 'W';
      }
      if (D.boss === 'retre' || D.boss === 'trauda') { /* phòng trống */ }
    }
    if (type !== 'b' && type !== 'p' && type !== 't' && type !== 'e' && R() < 0.3 && tier >= 2) room.dark = room.dark || (did === 'd3' && R() < 0.5);

    // Rương thưởng (hiện khi giải xong)
    if (room.reward && solved) {
      var rc = room.reward.at;
      var opened = save && save.chest && save.chest[solvedKey];
      t[rc[1]][rc[0]] = room.reward.big ? (opened ? 'k' : 'K') : (opened ? 'e' : 'c');
    }
    if (type === 'b' && solved) t[5][8] = 'x';
    return room;
  }
  function isDoorCell(x, y) {
    return (x === 8 && (y === 0 || y === ROWS - 1)) || (y === 5 && (x === 0 || x === COLS - 1));
  }

  /* ---------- Áp các thay đổi đã lưu (đá đã vỡ, gai đã đốt…) ---------- */
  function applyMods(room, save) {
    if (!save) return;
    var mods = save.tmods && save.tmods[room.map + ':' + room.key];
    if (mods) for (var k in mods) {
      var p = k.split(','); room.t[+p[1]][+p[0]] = mods[k];
    }
    if (room.map === 'ow' && room.switchAt && save.flags && save.flags['sw:' + room.key]) {
      for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (room.t[y][x] === 'G') room.t[y][x] = '=';
      room.t[room.switchAt[1]][room.switchAt[0]] = 's';
    }
  }

  TG.genRoom = function (map, key, save) {
    var room;
    if (map === 'ow') { var p = key.split(','); room = genOverworld(+p[0], +p[1]); }
    else room = genDungeonRoom(map, key, save);
    applyMods(room, save);
    return room;
  };
  TG.tileAt = get;
})();
