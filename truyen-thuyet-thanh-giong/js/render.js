/* =====================================================================
   VẼ: cảnh vật, nhân vật, quái, trùm, hiệu ứng (Canvas 2D, không dùng ảnh)
   ---------------------------------------------------------------------
   Toạ độ vẽ là toạ độ logic (272x176). Canvas thật lớn gấp SCALE lần để
   hình mịn hơn; mọi hàm vẽ đều dùng đơn vị logic.
   ===================================================================== */
'use strict';
(function () {
  var TS = TG.TS, COLS = TG.COLS, ROWS = TG.ROWS, W = TG.W, H = TG.H;
  var SCALE = 3;
  TG.RSCALE = SCALE;

  /* ---------- Bảng màu theo cảnh vật ---------- */
  var PAL = {
    village:  { g: '#8cc152', g2: '#7db446', road: '#d8b878', road2: '#c9a865', wall: '#2e7d32', wall2: '#43a047', kind: 'tree' },
    bamboo:   { g: '#9ccc65', g2: '#8bbf55', road: '#d6c08a', road2: '#c4ad76', wall: '#558b2f', wall2: '#7cb342', kind: 'bamboo' },
    field:    { g: '#b8d66b', g2: '#a9c95e', road: '#dcc08a', road2: '#ccae75', wall: '#4e8f35', wall2: '#6aab45', kind: 'tree' },
    forest:   { g: '#5a8f3d', g2: '#4f8236', road: '#a98d62', road2: '#957b53', wall: '#1d4a29', wall2: '#2d6b3a', kind: 'tree' },
    rock:     { g: '#c4b79d', g2: '#b6a98f', road: '#d9cdb0', road2: '#c9bc9e', wall: '#7c7468', wall2: '#9a9185', kind: 'rock' },
    lake:     { g: '#9fd17a', g2: '#90c46c', road: '#dcc795', road2: '#cdb682', wall: '#2f8a4f', wall2: '#45a565', kind: 'tree' },
    mountain: { g: '#c9a27a', g2: '#bb956d', road: '#e0c193', road2: '#d0b082', wall: '#2c5a3a', wall2: '#3f7a50', kind: 'pine' },
    fort:     { g: '#a89c88', g2: '#9b8f7b', road: '#c8bba2', road2: '#b8ab92', wall: '#5e544c', wall2: '#776b61', kind: 'brick' },
  };
  TG.PAL = PAL;

  function hash(x, y, s) { var h = (x * 374761393 + y * 668265263 + (s || 0) * 1442695041) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }

  /* ---------- Hình cơ bản ---------- */
  function rect(c, x, y, w, h, col) { c.fillStyle = col; c.fillRect(x, y, w, h); }
  function circ(c, x, y, r, col) { c.fillStyle = col; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); }
  function ell(c, x, y, rx, ry, col) { c.fillStyle = col; c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill(); }
  function line(c, x1, y1, x2, y2, col, w) { c.strokeStyle = col; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function shadow(c, x, y, rx, ry) { ell(c, x, y, rx, ry || rx * 0.45, 'rgba(0,0,0,0.25)'); }
  TG.draw = { rect: rect, circ: circ, ell: ell, line: line, shadow: shadow };

  /* =================================================================
     NỀN MÀN HÌNH (vẽ 1 lần vào canvas phụ, vẽ lại khi ô thay đổi)
     ================================================================= */
  function roomPal(room) {
    if (room.map === 'ow') return PAL[room.biome];
    var D = TG.DUNGEONS[room.map];
    return { g: D.floor, g2: shade(D.floor, -12), road: D.floor, road2: D.floor, wall: D.wall, wall2: shade(D.wall, 18), kind: 'dwall', accent: D.accent };
  }
  function shade(hex, amt) {
    var n = parseInt(hex.slice(1), 16), r = (n >> 16) + amt, g = ((n >> 8) & 255) + amt, b = (n & 255) + amt;
    r = Math.max(0, Math.min(255, r)); g = Math.max(0, Math.min(255, g)); b = Math.max(0, Math.min(255, b));
    return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
  }
  TG.shade = shade;

  TG.renderRoomBg = function (room) {
    var cv = room.bg;
    if (!cv) {
      cv = room.bg = document.createElement('canvas');
      cv.width = W * SCALE; cv.height = H * SCALE;
    }
    var c = cv.getContext('2d');
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    var P = roomPal(room);
    var dung = room.map !== 'ow';
    // nền
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) drawGround(c, x * TS, y * TS, P, x, y, dung);
    // ô
    for (y = 0; y < ROWS; y++) for (x = 0; x < COLS; x++) drawTile(c, room, room.t[y][x], x, y, P, dung);
    // nhà
    (room.houses || []).forEach(function (h) { drawHouse(c, h); });
    // biển tên hang
    room.dirty = false;
  };

  function drawGround(c, x, y, P, tx, ty, dung) {
    if (dung) {
      rect(c, x, y, TS, TS, P.g);
      if ((tx + ty) % 2 === 0) rect(c, x, y, TS, TS, 'rgba(0,0,0,0.05)');
      rect(c, x, y, TS, 1, 'rgba(255,255,255,0.08)'); rect(c, x, y, 1, TS, 'rgba(255,255,255,0.06)');
      return;
    }
    rect(c, x, y, TS, TS, P.g);
    for (var i = 0; i < 3; i++) {
      var hx = hash(tx, ty, i), hy = hash(ty, tx, i + 7);
      rect(c, x + Math.floor(hx * 14), y + Math.floor(hy * 14), 2, 1, P.g2);
    }
  }

  function drawTile(c, room, ch, tx, ty, P, dung) {
    var x = tx * TS, y = ty * TS, h = hash(tx, ty, 3);
    var border = tx === 0 || ty === 0 || tx === COLS - 1 || ty === ROWS - 1;
    switch (ch) {
      case ',':
        rect(c, x, y, TS, TS, P.road);
        if (h < 0.5) rect(c, x + 3 + h * 8, y + 5, 2, 2, P.road2);
        rect(c, x + 9, y + 11 - h * 6, 2, 1, P.road2);
        break;
      case 'f':
        var fc = ['#ffffff', '#ffd54f', '#f48fb1', '#ce93d8'][Math.floor(h * 4)];
        for (var i = 0; i < 3; i++) {
          var fx = x + 3 + hash(tx, ty, i) * 10, fy = y + 3 + hash(ty, tx, i) * 10;
          circ(c, fx, fy, 1.4, fc); rect(c, fx - 0.5, fy - 0.5, 1, 1, '#f9a825');
        }
        break;
      case '#':
        if (dung) drawDWall(c, x, y, P, tx, ty, border);
        else drawWallObj(c, x, y, P, h, border);
        break;
      case 'X': break;
      case 'g': drawBush(c, x, y, h); break;
      case 'W': drawWater(c, room, tx, ty, x, y); break;
      case 'H': drawHole(c, room, tx, ty, x, y, P); break;
      case 'T':
        if (dung) { drawDoorFrame(c, room, tx, ty, P); drawWeb(c, x, y); }
        else drawThorn(c, x, y, h);
        break;
      case 'C':
        if (dung && isDoor(room, tx, ty)) { drawDWall(c, x, y, P, tx, ty, true); drawCracks(c, x, y); }
        else { drawRockTile(c, x, y, '#9e968a', h); drawCracks(c, x, y); }
        break;
      case 'B': drawBoulder(c, x, y); break;
      case 'G':
        if (dung) { drawDoorFrame(c, room, tx, ty, P); drawBars(c, x, y, '#555'); }
        else { drawWater(c, room, tx, ty, x, y); rect(c, x + 2, y, 3, TS, '#6d4c2f'); rect(c, x + 11, y, 3, TS, '#6d4c2f'); rect(c, x + 2, y + 2, 12, 2, '#8d6e4f'); }
        break;
      case '=': drawWater(c, room, tx, ty, x, y); drawBridge(c, room, tx, ty, x, y); break;
      case 'S': case 's':
        if (room.map === 'ow' || true) {
          if (dung) drawHole(c, room, tx, ty, x, y, P);
          drawSwitch(c, x, y, ch === 's');
        }
        break;
      case 'F': drawFortGate(c, x, y, room, tx, ty); break;
      case 'D': drawCave(c, room, x, y); break;
      case 'd': drawDoorFrame(c, room, tx, ty, P); break;
      case 'l': drawDoorFrame(c, room, tx, ty, P); drawLock(c, x, y, false); break;
      case 'b': drawDoorFrame(c, room, tx, ty, P); drawLock(c, x, y, true); break;
      case 'z': drawDoorFrame(c, room, tx, ty, P); drawBars(c, x, y, '#3d3d3d'); break;
      case 'P': case 'M': if (ch === 'M') drawPlate(c, x, y, true); drawBlock(c, x, y, P); break;
      case 'p': case 'Q': drawPlate(c, x, y, false); break;
      case 'R': break;
      case 'o': case 'O': drawTorchStand(c, x, y); break;
      case 'v': drawPot(c, x, y); break;
      case 'c': drawChest(c, x, y, false, false); break;
      case 'e': drawChest(c, x, y, true, false); break;
      case 'K': drawChest(c, x, y, false, true); break;
      case 'k': drawChest(c, x, y, true, true); break;
      case 'x': circ(c, x + 8, y + 8, 7, '#1a1030'); break;
    }
  }
  function isDoor(room, tx, ty) {
    if (!room.doors) return false;
    for (var d in room.doors) { var p = TG.DOOR_POS[d]; if (p[0] === tx && p[1] === ty) return true; }
    return false;
  }

  /* ---------- Cây, tre, đá, thông ---------- */
  function drawWallObj(c, x, y, P, h, border) {
    if (P.kind === 'bamboo') {
      for (var i = 0; i < 3; i++) {
        var bx = x + 2 + i * 5 + (h * 3 | 0) % 2, top = y - 2 + (hash(x, y, i) * 4 | 0);
        rect(c, bx, top, 3, TS - (top - y), i % 2 ? P.wall : P.wall2);
        rect(c, bx, top + 5, 3, 1, '#33691e'); rect(c, bx, top + 11, 3, 1, '#33691e');
        rect(c, bx + 3, top + 4, 3, 1, '#9ccc65');
      }
      return;
    }
    if (P.kind === 'rock') { drawRockTile(c, x, y, P.wall2, h); return; }
    if (P.kind === 'brick') {
      rect(c, x, y, TS, TS, P.wall);
      for (var r = 0; r < 4; r++) for (var k = 0; k < 2; k++) {
        rect(c, x + k * 8 + (r % 2) * 4 - 4, y + r * 4, 7, 3, P.wall2);
      }
      return;
    }
    if (P.kind === 'pine') {
      shadow(c, x + 8, y + 14, 6, 2);
      rect(c, x + 7, y + 11, 2, 4, '#5d4037');
      c.fillStyle = P.wall; c.beginPath(); c.moveTo(x + 8, y); c.lineTo(x + 15, y + 12); c.lineTo(x + 1, y + 12); c.fill();
      c.fillStyle = P.wall2; c.beginPath(); c.moveTo(x + 8, y + 1); c.lineTo(x + 12, y + 8); c.lineTo(x + 4, y + 8); c.fill();
      return;
    }
    // cây tròn
    shadow(c, x + 8, y + 14, 7, 2.5);
    rect(c, x + 7, y + 10, 3, 5, '#6d4c41');
    circ(c, x + 8, y + 7, 7.5, P.wall);
    circ(c, x + 6, y + 5, 4.5, P.wall2);
    circ(c, x + 10.5, y + 8, 3, shade(P.wall, 10));
    if (h > 0.8) { circ(c, x + 5, y + 8, 1, '#e53935'); circ(c, x + 11, y + 5, 1, '#e53935'); }
  }
  function drawRockTile(c, x, y, col, h) {
    shadow(c, x + 8, y + 14, 7, 2);
    c.fillStyle = shade(col, -25);
    c.beginPath(); c.moveTo(x + 1, y + 14); c.lineTo(x + 2, y + 5); c.lineTo(x + 7, y + 1); c.lineTo(x + 13, y + 3); c.lineTo(x + 15, y + 12); c.lineTo(x + 12, y + 15); c.closePath(); c.fill();
    c.fillStyle = col;
    c.beginPath(); c.moveTo(x + 3, y + 12); c.lineTo(x + 3, y + 6); c.lineTo(x + 7, y + 3); c.lineTo(x + 12, y + 4); c.lineTo(x + 13, y + 10); c.closePath(); c.fill();
    rect(c, x + 5, y + 5, 3, 1, shade(col, 30));
  }
  function drawCracks(c, x, y) {
    c.strokeStyle = '#3e3a36'; c.lineWidth = 1;
    c.beginPath(); c.moveTo(x + 4, y + 3); c.lineTo(x + 7, y + 8); c.lineTo(x + 5, y + 12); c.moveTo(x + 7, y + 8); c.lineTo(x + 12, y + 9); c.lineTo(x + 13, y + 13); c.stroke();
  }
  function drawBoulder(c, x, y) {
    shadow(c, x + 8, y + 14, 8, 2.5);
    circ(c, x + 8, y + 8, 7.5, '#6e5f52');
    circ(c, x + 7, y + 7, 6, '#8c7b6b');
    circ(c, x + 5.5, y + 5.5, 2, '#a8978a');
    line(c, x + 9, y + 10, x + 12, y + 12, '#5a4c40', 1);
  }
  function drawBush(c, x, y, h) {
    circ(c, x + 5, y + 10, 4.5, '#3f8f2f'); circ(c, x + 11, y + 10, 4.5, '#3f8f2f');
    circ(c, x + 8, y + 7, 5, '#55a83c');
    rect(c, x + 6, y + 5, 2, 1, '#8bd36a'); rect(c, x + 10, y + 8, 2, 1, '#8bd36a');
  }
  function drawThorn(c, x, y, h) {
    circ(c, x + 8, y + 9, 7, '#5d3a4a');
    circ(c, x + 6, y + 7, 4, '#7b4a5e');
    c.strokeStyle = '#2d1a22'; c.lineWidth = 1;
    for (var i = 0; i < 7; i++) {
      var a = i / 7 * Math.PI * 2 + h;
      c.beginPath(); c.moveTo(x + 8 + Math.cos(a) * 4, y + 9 + Math.sin(a) * 4); c.lineTo(x + 8 + Math.cos(a) * 8.5, y + 9 + Math.sin(a) * 8.5); c.stroke();
    }
    circ(c, x + 11, y + 6, 1, '#c2185b');
  }
  function drawWeb(c, x, y) {
    c.strokeStyle = 'rgba(240,240,240,0.9)'; c.lineWidth = 0.6;
    for (var i = 0; i < 8; i++) { var a = i / 8 * Math.PI * 2; c.beginPath(); c.moveTo(x + 8, y + 8); c.lineTo(x + 8 + Math.cos(a) * 9, y + 8 + Math.sin(a) * 9); c.stroke(); }
    for (var r = 2; r <= 7; r += 2.5) { c.beginPath(); c.arc(x + 8, y + 8, r, 0, Math.PI * 2); c.stroke(); }
  }
  function waterAt(room, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= COLS || ty >= ROWS) return true;
    var ch = room.t[ty][tx]; return ch === 'W' || ch === 'G' || ch === '=';
  }
  function drawWater(c, room, tx, ty, x, y) {
    rect(c, x, y, TS, TS, '#3d8fd6');
    rect(c, x, y, TS, TS, (tx + ty) % 2 ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.03)');
    var h = hash(tx, ty, 9);
    rect(c, x + 2 + h * 6, y + 5, 4, 1, '#8fd0ff'); rect(c, x + 8 - h * 4, y + 11, 4, 1, '#8fd0ff');
    // bờ
    if (!waterAt(room, tx, ty - 1)) rect(c, x, y, TS, 2, '#cfe9ff');
    if (!waterAt(room, tx - 1, ty)) rect(c, x, y, 1, TS, 'rgba(255,255,255,0.5)');
    if (!waterAt(room, tx + 1, ty)) rect(c, x + TS - 1, y, 1, TS, 'rgba(0,0,0,0.15)');
  }
  function drawBridge(c, room, tx, ty, x, y) {
    var horiz = waterAt(room, tx, ty - 1) && waterAt(room, tx, ty + 1) && !(room.t[ty][tx - 1] === '=' && room.t[ty][tx + 1] === '=') ? false : true;
    rect(c, x, y, TS, TS, '#8d6e4f');
    for (var i = 0; i < 4; i++) {
      if (horiz) rect(c, x + i * 4, y, 1, TS, '#6d4c2f'); else rect(c, x, y + i * 4, TS, 1, '#6d4c2f');
    }
  }
  function drawHole(c, room, tx, ty, x, y, P) {
    rect(c, x, y, TS, TS, '#120d0a');
    var up = ty > 0 ? room.t[ty - 1][tx] : '#';
    if (up !== 'H' && up !== 'S' && up !== 's') rect(c, x, y, TS, 3, room.map === 'ow' ? '#6b4f3a' : shade(P.g, -50));
  }
  function drawSwitch(c, x, y, on) {
    rect(c, x + 3, y + 11, 10, 4, '#5d5d6d');
    c.fillStyle = on ? '#ff9800' : '#4fc3f7';
    c.beginPath(); c.moveTo(x + 8, y + 1); c.lineTo(x + 13, y + 7); c.lineTo(x + 8, y + 13); c.lineTo(x + 3, y + 7); c.closePath(); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.6)';
    c.beginPath(); c.moveTo(x + 8, y + 2); c.lineTo(x + 10, y + 6); c.lineTo(x + 8, y + 7); c.closePath(); c.fill();
  }
  function drawFortGate(c, x, y, room, tx, ty) {
    rect(c, x, y, TS, TS, '#4e342e');
    rect(c, x + 1, y + 1, 6, 14, '#6d4c41'); rect(c, x + 9, y + 1, 6, 14, '#6d4c41');
    rect(c, x, y + 4, TS, 2, '#37474f'); rect(c, x, y + 11, TS, 2, '#37474f');
    circ(c, x + 3, y + 5, 0.8, '#b0bec5'); circ(c, x + 13, y + 12, 0.8, '#b0bec5');
  }
  function drawCave(c, room, x, y) {
    var dg = room.dungeon, D = TG.DUNGEONS[dg];
    rect(c, x - 16, y - 16, 48, 32, 'rgba(0,0,0,0)');
    // vòm đá
    c.fillStyle = '#5d554c'; c.beginPath(); c.arc(x + 8, y + 12, 13, Math.PI, 0); c.fill();
    c.fillStyle = '#7b7267'; c.beginPath(); c.arc(x + 8, y + 12, 11, Math.PI, 0); c.fill();
    c.fillStyle = '#0b0806'; c.beginPath(); c.arc(x + 8, y + 13, 7.5, Math.PI, 0); c.lineTo(x + 15.5, y + 16); c.lineTo(x + 0.5, y + 16); c.fill();
    if (D) { rect(c, x + 6, y - 6, 4, 3, D.accent); }
  }
  function drawDoorFrame(c, room, tx, ty, P) {
    var x = tx * TS, y = ty * TS;
    rect(c, x, y, TS, TS, P.g);
    rect(c, x, y, TS, TS, 'rgba(0,0,0,0.25)');
    var vert = tx === 0 || tx === COLS - 1;
    c.fillStyle = shade(P.wall, -20);
    if (vert) { rect(c, x, y - 2, TS, 3, shade(P.wall, -25)); rect(c, x, y + TS - 1, TS, 3, shade(P.wall, -25)); }
    else { rect(c, x - 2, y, 3, TS, shade(P.wall, -25)); rect(c, x + TS - 1, y, 3, TS, shade(P.wall, -25)); }
  }
  function drawLock(c, x, y, boss) {
    rect(c, x + 1, y + 1, 14, 14, boss ? '#7b1f1f' : '#6d4c2f');
    rect(c, x + 1, y + 7, 14, 2, boss ? '#c9a227' : '#4e342e');
    circ(c, x + 8, y + 7, boss ? 4 : 3, '#ffd54f');
    rect(c, x + 7.5, y + 7, 1, 4, '#3e2723');
    circ(c, x + 8, y + 6.5, 1, '#3e2723');
    if (boss) { circ(c, x + 3, y + 3, 1, '#ffd54f'); circ(c, x + 13, y + 3, 1, '#ffd54f'); circ(c, x + 3, y + 13, 1, '#ffd54f'); circ(c, x + 13, y + 13, 1, '#ffd54f'); }
  }
  function drawBars(c, x, y, col) {
    for (var i = 0; i < 4; i++) rect(c, x + 1 + i * 4, y, 2, TS, col);
    rect(c, x, y + 3, TS, 2, col); rect(c, x, y + 11, TS, 2, col);
  }
  function drawDWall(c, x, y, P, tx, ty, border) {
    rect(c, x, y, TS, TS, P.wall);
    if (border) {
      for (var r = 0; r < 4; r++) for (var k = -1; k < 2; k++) rect(c, x + k * 8 + (r % 2) * 4 + 1, y + r * 4 + 1, 6, 2, P.wall2);
      rect(c, x, y, TS, TS, 'rgba(0,0,0,0.12)');
    } else {
      // cột đá
      shadow(c, x + 8, y + 15, 8, 2);
      rect(c, x + 1, y + 2, 14, 13, P.wall2);
      rect(c, x + 1, y + 2, 14, 3, shade(P.wall2, 25));
      rect(c, x + 3, y + 6, 2, 8, 'rgba(0,0,0,0.15)');
      rect(c, x + 7, y + 6, 2, 8, 'rgba(0,0,0,0.15)');
      rect(c, x + 11, y + 6, 2, 8, 'rgba(0,0,0,0.15)');
    }
  }
  function drawBlock(c, x, y, P) {
    shadow(c, x + 8, y + 15, 8, 2);
    rect(c, x + 1, y + 1, 14, 14, '#7d7468');
    rect(c, x + 1, y + 1, 14, 3, '#a39a8d');
    rect(c, x + 3, y + 6, 10, 7, '#8d8478');
    rect(c, x + 5, y + 8, 6, 3, '#6d655a');
  }
  TG.drawBlock = drawBlock;
  function drawPlate(c, x, y, pressed) {
    rect(c, x + 2, y + 2, 12, 12, '#5d5145');
    rect(c, x + 3, y + 3, 10, 10, pressed ? '#c0a060' : '#e0c070');
    rect(c, x + 6, y + 6, 4, 4, pressed ? '#a08040' : '#c9a24a');
  }
  function drawTorchStand(c, x, y) {
    shadow(c, x + 8, y + 15, 5, 1.5);
    rect(c, x + 6, y + 6, 4, 9, '#5d4037');
    rect(c, x + 3, y + 4, 10, 3, '#8d6e63');
    rect(c, x + 4, y + 2, 8, 2, '#3e2723');
  }
  function drawPot(c, x, y) {
    shadow(c, x + 8, y + 15, 6, 2);
    circ(c, x + 8, y + 9, 6, '#a0522d');
    circ(c, x + 7, y + 8, 4.5, '#b8693c');
    rect(c, x + 5, y + 2, 6, 3, '#8b4513');
    rect(c, x + 5, y + 9, 6, 1, '#7a3b10');
  }
  function drawChest(c, x, y, open, big) {
    shadow(c, x + 8, y + 15, 8, 2);
    var bw = big ? 15 : 12, bh = big ? 11 : 9, bx = x + 8 - bw / 2, by = y + 15 - bh;
    rect(c, bx, by, bw, bh, big ? '#1e3a8a' : '#8d5a2b');
    rect(c, bx, by + bh - 2, bw, 2, 'rgba(0,0,0,0.25)');
    if (open) {
      rect(c, bx, by - 3, bw, 4, big ? '#152a66' : '#6d4220');
      rect(c, bx + 1, by + 1, bw - 2, 3, '#120c06');
    } else {
      rect(c, bx, by - 3, bw, 5, big ? '#2a4fb5' : '#a86d36');
      rect(c, bx, by + 1, bw, 1, '#ffd54f');
      rect(c, bx + bw / 2 - 1.5, by, 3, 4, '#ffd54f');
    }
    rect(c, bx, by - 3, 1, bh + 3, '#ffd54f'); rect(c, bx + bw - 1, by - 3, 1, bh + 3, '#ffd54f');
  }

  /* ---------- Nhà trong làng ---------- */
  function drawHouse(c, h) {
    var x = h.x * TS, y = h.y * TS, w = 4 * TS, hh = 3 * TS;
    shadow(c, x + w / 2, y + hh, w / 2 + 2, 4);
    // tường
    var wallCol = h.kind === 'smith' ? '#8d8478' : '#e8d3a0';
    rect(c, x + 3, y + 18, w - 6, hh - 18, wallCol);
    rect(c, x + 3, y + hh - 3, w - 6, 3, 'rgba(0,0,0,0.15)');
    // mái
    var roof = { home: '#c9a24a', smith: '#5d4037', shop: '#b23a2e', hall: '#8e2b20', tea: '#c9a24a' }[h.kind];
    c.fillStyle = roof;
    c.beginPath(); c.moveTo(x - 2, y + 22); c.lineTo(x + 10, y + 2); c.lineTo(x + w - 10, y + 2); c.lineTo(x + w + 2, y + 22); c.closePath(); c.fill();
    c.fillStyle = shade(roof, 25);
    c.beginPath(); c.moveTo(x + 4, y + 14); c.lineTo(x + 12, y + 4); c.lineTo(x + w - 12, y + 4); c.lineTo(x + w - 4, y + 14); c.closePath(); c.fill();
    if (h.kind === 'home' || h.kind === 'tea') { // mái rơm có sọc
      c.strokeStyle = shade(roof, -25); c.lineWidth = 0.7;
      for (var i = 0; i < 9; i++) { c.beginPath(); c.moveTo(x + 4 + i * 7, y + 21); c.lineTo(x + 12 + i * 5, y + 3); c.stroke(); }
    }
    if (h.kind === 'hall' || h.kind === 'shop') { // đầu đao cong
      c.strokeStyle = roof; c.lineWidth = 2;
      c.beginPath(); c.moveTo(x - 2, y + 22); c.quadraticCurveTo(x - 5, y + 18, x - 3, y + 14); c.stroke();
      c.beginPath(); c.moveTo(x + w + 2, y + 22); c.quadraticCurveTo(x + w + 5, y + 18, x + w + 3, y + 14); c.stroke();
    }
    // cửa
    rect(c, x + w / 2 - 6, y + 28, 12, hh - 28, '#5d4037');
    rect(c, x + w / 2 - 5, y + 29, 4, hh - 30, '#795548'); rect(c, x + w / 2 + 1, y + 29, 4, hh - 30, '#795548');
    // cửa sổ
    rect(c, x + 7, y + 29, 9, 8, '#4e342e'); rect(c, x + w - 16, y + 29, 9, 8, '#4e342e');
    line(c, x + 11.5, y + 29, x + 11.5, y + 37, '#a1887f'); line(c, x + w - 11.5, y + 29, x + w - 11.5, y + 37, '#a1887f');
    if (h.kind === 'smith') {
      rect(c, x + w - 14, y - 6, 6, 12, '#5d5d5d');
      rect(c, x - 6, y + 34, 10, 4, '#37474f'); rect(c, x - 4, y + 38, 6, 6, '#455a64'); // đe
    }
    if (h.kind === 'shop') {
      for (i = 0; i < 6; i++) rect(c, x + 4 + i * 10, y + 22, 10, 5, i % 2 ? '#fff3e0' : '#e53935');
    }
    if (h.kind === 'tea') {
      rect(c, x - 10, y + 36, 7, 5, '#8d6e63'); rect(c, x - 9, y + 41, 1, 4, '#5d4037'); rect(c, x - 5, y + 41, 1, 4, '#5d4037');
      circ(c, x - 6.5, y + 35, 2, '#efebe9');
    }
  }

  /* =================================================================
     NHÂN VẬT
     ================================================================= */
  // Gióng
  TG.drawPlayer = function (c, g) {
    var pl = g.player, s = g.save, t = g.time;
    if (pl.inv > 0 && Math.floor(t * 20) % 2 === 0 && g.state === 'play') return;
    var x = Math.round(pl.x), y = Math.round(pl.y), z = pl.z || 0;
    var dir = pl.dir, step = pl.moving ? Math.floor(pl.walkT * 8) % 2 : 0;
    var horse = !!s.items.ngua;
    if (pl.swim) {
      circ(c, x, y + 3, 9, 'rgba(255,255,255,0.35)');
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y + 4, 8 + Math.sin(t * 6), 3, 0, 0, Math.PI * 2); c.stroke();
      circ(c, x + 6, y + 2, 3, '#d4a017'); circ(c, x + 6, y - 1, 2, '#e6b92e'); // quả bầu
      drawHead(c, x, y - 4, dir, s);
      return;
    }
    shadow(c, x, y + 7, horse ? 9 : 6, horse ? 3 : 2.5);
    y -= z;
    if (horse) { drawHorse(c, x, y + 2, dir, step, t); y -= 7; }
    var tunic = s.items.giap ? '#8fa3b5' : '#d9822b', tunic2 = s.items.giap ? '#6b7f91' : '#b5651d';
    // chân
    if (!horse) {
      var l1 = step ? 1 : 0;
      rect(c, x - 4, y + 3, 3, 4 - l1, '#3e2723'); rect(c, x + 1, y + 3, 3, 3 + l1, '#3e2723');
    }
    // gậy khi vung
    var staffCol = s.items.roi ? '#607d8b' : '#7cb342', staffCol2 = s.items.roi ? '#90a4ae' : '#aed581';
    var swinging = pl.atk > 0;
    if (swinging && dir === 'n') drawStaff(c, x, y, pl, staffCol, staffCol2);
    // thân
    rect(c, x - 5, y - 3, 10, 7, tunic);
    rect(c, x - 5, y + 1, 10, 2, tunic2);
    rect(c, x - 5, y + 1, 10, 1, '#5d4037'); // thắt lưng
    if (s.items.giap) { rect(c, x - 3, y - 2, 6, 2, '#cfd8dc'); }
    // tay
    if (dir === 's' || dir === 'n') { rect(c, x - 7, y - 2, 2, 4, '#f2c79b'); rect(c, x + 5, y - 2, 2, 4, '#f2c79b'); }
    else rect(c, x + (dir === 'e' ? 2 : -4), y - 1, 2, 4, '#f2c79b');
    drawHead(c, x, y - 7, dir, s);
    if (swinging && dir !== 'n') drawStaff(c, x, y, pl, staffCol, staffCol2);
    else if (!swinging) {
      // gậy đeo sau lưng
      if (dir === 's') line(c, x + 4, y - 6, x - 5, y + 4, staffCol, 1.5);
      else if (dir === 'n') line(c, x - 4, y - 6, x + 5, y + 4, staffCol, 1.5);
      else line(c, x + (dir === 'e' ? -4 : 4), y - 8, x + (dir === 'e' ? -2 : 2), y + 4, staffCol, 1.5);
    }
  };
  function drawHead(c, x, y, dir, s) {
    circ(c, x, y, 5, '#f2c79b');
    // tóc: kiểu để chỏm
    c.fillStyle = '#1a1a1a';
    if (dir === 'n') { c.beginPath(); c.arc(x, y, 5, 0, Math.PI * 2); c.fill(); }
    else { c.beginPath(); c.arc(x, y - 1, 5, Math.PI * 1.05, Math.PI * 1.95); c.fill(); }
    circ(c, x, y - 6, 2, '#1a1a1a'); // chỏm
    rect(c, x - 0.5, y - 9, 1, 2, '#c62828'); // dây buộc
    if (dir === 's') { rect(c, x - 2.5, y, 1.5, 1.5, '#222'); rect(c, x + 1, y, 1.5, 1.5, '#222'); rect(c, x - 1, y + 2.5, 2, 0.8, '#c0675a'); }
    else if (dir === 'e') { rect(c, x + 2, y, 1.5, 1.5, '#222'); }
    else if (dir === 'w') { rect(c, x - 3.5, y, 1.5, 1.5, '#222'); }
  }
  function drawStaff(c, x, y, pl, col, col2) {
    var k = 1 - pl.atk / TG.BALANCE.ATTACK_TIME; // 0→1
    var base = { e: 0, s: Math.PI / 2, w: Math.PI, n: -Math.PI / 2 }[pl.dir];
    var a = base - 1.3 + k * 2.6;
    if (pl.dir === 'w' || pl.dir === 's') a = base + 1.3 - k * 2.6;
    var hx = x + Math.cos(a) * 3, hy = y - 1 + Math.sin(a) * 3;
    var ex = x + Math.cos(a) * 17, ey = y - 1 + Math.sin(a) * 17;
    line(c, hx, hy, ex, ey, col, 2.5);
    line(c, hx, hy, ex, ey, col2, 1);
    // vệt chém
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 2;
    c.beginPath(); c.arc(x, y - 1, 15, a - (pl.dir === 'w' || pl.dir === 's' ? -0.8 : 0.8), a, pl.dir === 'w' || pl.dir === 's'); c.stroke();
  }
  function drawHorse(c, x, y, dir, step, t) {
    var body = '#5c6f82', dark = '#3d4c5c', hi = '#9fb3c8';
    var side = dir === 'e' || dir === 'w';
    var fl = dir === 'w' ? -1 : 1;
    if (side) {
      rect(c, x - 9, y - 3, 18, 8, body);
      rect(c, x - 9, y - 3, 18, 2, hi);
      // chân
      var o = step ? 2 : 0;
      rect(c, x - 8 + o, y + 5, 2, 5, dark); rect(c, x - 4 - o, y + 5, 2, 5, dark);
      rect(c, x + 3 + o, y + 5, 2, 5, dark); rect(c, x + 7 - o, y + 5, 2, 5, dark);
      // cổ & đầu
      rect(c, x + fl * 7 - (fl < 0 ? 4 : 0), y - 10, 4, 8, body);
      rect(c, x + fl * 9 - (fl < 0 ? 6 : 0), y - 12, 6, 5, body);
      circ(c, x + fl * 12, y - 10, 0.9, '#ff7043');
      // bờm lửa
      for (var i = 0; i < 3; i++) circ(c, x + fl * (6 - i * 2), y - 9 + i * 2, 1.6, ['#ff7043', '#ffb300', '#ff5722'][(i + Math.floor(t * 8)) % 3]);
      // đuôi
      line(c, x - fl * 9, y - 2, x - fl * 13, y + 3, '#ff7043', 2);
    } else {
      rect(c, x - 6, y - 4, 12, 9, body);
      rect(c, x - 6, y - 4, 12, 2, hi);
      var o2 = step ? 1 : 0;
      rect(c, x - 6, y + 5, 2, 5 - o2, dark); rect(c, x + 4, y + 5, 2, 4 + o2, dark);
      if (dir === 's') { rect(c, x - 3, y - 2, 6, 9, body); circ(c, x - 1.5, y + 2, 0.8, '#ff7043'); circ(c, x + 1.5, y + 2, 0.8, '#ff7043'); }
      else { for (var j = 0; j < 3; j++) circ(c, x, y - 6 + j * 2, 1.6, ['#ff7043', '#ffb300', '#ff5722'][(j + Math.floor(t * 8)) % 3]); }
    }
  }

  // NPC
  TG.drawNpc = function (c, n, t) {
    var x = Math.round(n.x), y = Math.round(n.y), L = n.look, sm = L.small ? 0.8 : 1;
    shadow(c, x, y + 7, 6, 2.5);
    var bob = Math.sin(t * 2 + n.bob) > 0.9 ? 1 : 0;
    y -= bob;
    rect(c, x - 4, y + 3, 3, 4, '#3e2723'); rect(c, x + 1, y + 3, 3, 4, '#3e2723');
    rect(c, x - 5, y - 3 + (L.small ? 2 : 0), 10, 7 - (L.small ? 2 : 0), L.shirt);
    if (L.apron) rect(c, x - 3, y - 2, 6, 6, '#5d4037');
    rect(c, x - 7, y - 2, 2, 4, '#f2c79b'); rect(c, x + 5, y - 2, 2, 4, '#f2c79b');
    var hy = y - 7 + (L.small ? 2 : 0);
    circ(c, x, hy, 5 * sm, '#f2c79b');
    c.fillStyle = L.hair; c.beginPath(); c.arc(x, hy - 1, 5 * sm, Math.PI * 1.05, Math.PI * 1.95); c.fill();
    rect(c, x - 2.5, hy, 1.5, 1.5, '#222'); rect(c, x + 1, hy, 1.5, 1.5, '#222');
    if (L.beard) { c.fillStyle = '#eeeeee'; c.beginPath(); c.moveTo(x - 3, hy + 2); c.lineTo(x + 3, hy + 2); c.lineTo(x, hy + 7); c.fill(); }
    if (L.hat === 'non') {
      c.fillStyle = '#e8d49a'; c.beginPath(); c.moveTo(x - 9, hy - 1); c.lineTo(x, hy - 9); c.lineTo(x + 9, hy - 1); c.closePath(); c.fill();
      line(c, x - 9, hy - 1, x + 9, hy - 1, '#bfa66a', 1);
    } else if (L.hat === 'khan') {
      rect(c, x - 5.5, hy - 5, 11, 3.5, '#263238'); rect(c, x - 5.5, hy - 4, 11, 1, '#455a64');
    } else if (L.hat === 'mu') {
      c.fillStyle = '#6d4c41'; c.beginPath(); c.arc(x, hy - 2, 5.5, Math.PI, 0); c.fill(); rect(c, x - 1, hy - 10, 2, 3, '#c62828');
    }
  };

  /* ---------- Quái ---------- */
  TG.drawEnemy = function (c, e, t) {
    if (e.kind === 'blade') return drawBlade(c, e, t);
    var x = Math.round(e.x), y = Math.round(e.y - (e.z || 0)), ty = e.type;
    if (e.spawnT > 0) { c.globalAlpha = 1 - e.spawnT / 0.4; }
    var flash = e.hurt > 0 && Math.floor(t * 30) % 2 === 0;
    if (!(ty === 'ranuoc' && e.st === 'under')) shadow(c, x, Math.round(e.y) + e.r, e.r, e.r * 0.4);
    var f = DRAW_E[ty];
    if (f) f(c, x, y, e, t);
    if (flash) { c.globalCompositeOperation = 'source-atop'; }
    if (flash) { c.globalCompositeOperation = 'source-over'; circ(c, x, y, e.r + 1, 'rgba(255,255,255,0.55)'); }
    if (e.stun > 0) drawStars(c, x, y - e.r - 5, t);
    c.globalAlpha = 1;
  };
  function drawStars(c, x, y, t) {
    for (var i = 0; i < 3; i++) {
      var a = t * 5 + i * 2.1;
      circ(c, x + Math.cos(a) * 6, y + Math.sin(a) * 2, 1.3, '#ffeb3b');
    }
  }
  function eyes(c, x, y, dir, col, sp) {
    sp = sp || 2; col = col || '#111';
    if (dir === 'n') return;
    var ox = dir === 'e' ? 2 : dir === 'w' ? -2 : 0;
    rect(c, x - sp + ox - 0.5, y, 1.5, 1.5, col); rect(c, x + sp + ox - 1, y, 1.5, 1.5, col);
  }
  var DRAW_E = {
    chuot: function (c, x, y, e, t) {
      var fl = e.dir === 'w' ? -1 : 1;
      line(c, x - fl * 5, y + 2, x - fl * 9, y + Math.sin(t * 10) * 2, '#d7a0a0', 1);
      ell(c, x, y + 1, 6, 4, '#8d7b6e'); ell(c, x + fl * 4, y - 1, 3.5, 3, '#9e8b7d');
      circ(c, x + fl * 2, y - 4, 2, '#d7a0a0');
      rect(c, x + fl * 5, y - 2, 1.2, 1.2, '#111'); circ(c, x + fl * 7, y - 0.5, 0.9, '#f48fb1');
    },
    ran: function (c, x, y, e, t) {
      var dv = TG.DV[e.dir], wig = Math.sin(t * 10);
      for (var i = 3; i >= 0; i--) {
        var bx = x - dv[0] * i * 3 + (dv[1] ? wig * (i % 2 ? 2 : -2) : 0), by = y - dv[1] * i * 3 + (dv[0] ? wig * (i % 2 ? 2 : -2) : 0);
        circ(c, bx, by, 3.5 - i * 0.3, i % 2 ? '#43a047' : '#66bb6a');
      }
      circ(c, x + dv[0] * 2, y + dv[1] * 2 - 1, 3.8, '#2e7d32');
      eyes(c, x + dv[0] * 2, y + dv[1] * 2 - 2, e.dir, '#ffeb3b', 1.5);
      if (Math.sin(t * 7) > 0) line(c, x + dv[0] * 5, y + dv[1] * 5, x + dv[0] * 8, y + dv[1] * 8, '#e53935', 0.8);
    },
    ong: function (c, x, y, e, t) {
      var wf = Math.sin(t * 40) * 2;
      ell(c, x - 3, y - 4, 3, 2 + wf * 0.3, 'rgba(255,255,255,0.75)'); ell(c, x + 3, y - 4, 3, 2 - wf * 0.3, 'rgba(255,255,255,0.75)');
      ell(c, x, y, 5, 4, '#fdd835');
      rect(c, x - 2, y - 4, 1.5, 8, '#212121'); rect(c, x + 1.5, y - 4, 1.5, 8, '#212121');
      eyes(c, x, y - 1, e.dir, '#b71c1c', 2);
    },
    nhen: function (c, x, y, e, t) {
      var lg = e.st === 'hop' ? 2 : Math.sin(t * 6);
      c.strokeStyle = '#311b3a'; c.lineWidth = 1;
      for (var i = 0; i < 4; i++) {
        var oy = -3 + i * 2;
        c.beginPath(); c.moveTo(x - 3, y + oy); c.lineTo(x - 8, y + oy - 2 + lg); c.lineTo(x - 9, y + oy + 3); c.stroke();
        c.beginPath(); c.moveTo(x + 3, y + oy); c.lineTo(x + 8, y + oy - 2 - lg); c.lineTo(x + 9, y + oy + 3); c.stroke();
      }
      circ(c, x, y + 1, 5, '#4a2759'); circ(c, x, y - 3, 3.5, '#5e3370');
      rect(c, x - 2, y - 4, 1.5, 1.5, '#ff1744'); rect(c, x + 0.5, y - 4, 1.5, 1.5, '#ff1744');
      rect(c, x - 1, y + 2, 2, 2, '#e040fb');
    },
    matroi: function (c, x, y, e, t) {
      var fl = Math.sin(t * 9) * 1.5;
      c.globalAlpha *= 0.85;
      circ(c, x, y, 9, 'rgba(120,255,200,0.15)');
      c.fillStyle = '#4dd0e1';
      c.beginPath(); c.moveTo(x - 6, y + 3); c.quadraticCurveTo(x - 6, y - 6, x + fl, y - 11); c.quadraticCurveTo(x + 6, y - 6, x + 6, y + 3); c.arc(x, y + 3, 6, 0, Math.PI); c.fill();
      circ(c, x, y + 1, 4, '#b2ff59');
      rect(c, x - 2.5, y - 1, 1.5, 2, '#004d40'); rect(c, x + 1, y - 1, 1.5, 2, '#004d40');
      c.globalAlpha = 1;
    },
    doi: function (c, x, y, e, t) {
      var flap = e.st === 'fly' ? Math.sin(t * 25) * 4 : 1;
      c.fillStyle = '#4a148c';
      c.beginPath(); c.moveTo(x - 2, y); c.lineTo(x - 10, y - 3 - flap); c.lineTo(x - 7, y + 2); c.lineTo(x - 4, y + 1); c.fill();
      c.beginPath(); c.moveTo(x + 2, y); c.lineTo(x + 10, y - 3 - flap); c.lineTo(x + 7, y + 2); c.lineTo(x + 4, y + 1); c.fill();
      circ(c, x, y, 3.5, '#6a1b9a');
      rect(c, x - 3, y - 5, 1.5, 2.5, '#6a1b9a'); rect(c, x + 1.5, y - 5, 1.5, 2.5, '#6a1b9a');
      rect(c, x - 2, y - 1, 1.2, 1.2, '#ffeb3b'); rect(c, x + 0.8, y - 1, 1.2, 1.2, '#ffeb3b');
    },
    linh: function (c, x, y, e, t) { drawSoldier(c, x, y, e, t, '#8e2b20', true); },
    cungthu: function (c, x, y, e, t) { drawSoldier(c, x, y, e, t, '#4e6b2f', false); },
    cocda: function (c, x, y, e, t) {
      ell(c, x, y + 1, 8, 6, '#78716c'); ell(c, x, y - 1, 7, 5, '#a19a92');
      circ(c, x - 4, y - 5, 2.5, '#a19a92'); circ(c, x + 4, y - 5, 2.5, '#a19a92');
      circ(c, x - 4, y - 5.5, 1.2, '#ff6f00'); circ(c, x + 4, y - 5.5, 1.2, '#ff6f00');
      circ(c, x - 3, y, 1.2, '#57534e'); circ(c, x + 3, y + 1, 1.5, '#57534e'); circ(c, x, y + 3, 1, '#57534e');
    },
    cua: function (c, x, y, e, t) {
      var cl = Math.sin(t * 8) * 1.5;
      c.strokeStyle = '#bf360c'; c.lineWidth = 1;
      for (var i = 0; i < 3; i++) { line(c, x - 5, y + i * 2, x - 9, y + i * 2 + 2, '#bf360c', 1); line(c, x + 5, y + i * 2, x + 9, y + i * 2 + 2, '#bf360c', 1); }
      circ(c, x - 8, y - 5 + cl, 3, '#e64a19'); circ(c, x + 8, y - 5 - cl, 3, '#e64a19');
      ell(c, x, y, 7, 5, '#ff5722'); ell(c, x, y - 1, 5, 3, '#ff7043');
      rect(c, x - 3, y - 6, 1, 3, '#bf360c'); rect(c, x + 2, y - 6, 1, 3, '#bf360c');
      circ(c, x - 2.5, y - 6, 1, '#111'); circ(c, x + 2.5, y - 6, 1, '#111');
    },
    ranuoc: function (c, x, y, e, t) {
      c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 1;
      c.beginPath(); c.ellipse(x, y + 3, 7 + Math.sin(t * 5), 2.5, 0, 0, Math.PI * 2); c.stroke();
      if (e.st === 'under') return;
      rect(c, x - 2.5, y - 6, 5, 9, '#00897b');
      circ(c, x, y - 7, 4.5, '#26a69a');
      rect(c, x - 2.5, y - 8, 1.5, 1.5, '#ffeb3b'); rect(c, x + 1, y - 8, 1.5, 1.5, '#ffeb3b');
      c.fillStyle = '#80cbc4'; c.beginPath(); c.moveTo(x - 4, y - 10); c.lineTo(x, y - 14); c.lineTo(x + 4, y - 10); c.fill();
    },
    khi: function (c, x, y, e, t) {
      var fl = e.dir === 'w' ? -1 : 1;
      line(c, x - fl * 4, y + 3, x - fl * 9, y - 3 + Math.sin(t * 5) * 2, '#6d4c41', 1.5);
      ell(c, x, y + 1, 5, 5, '#8d6e63');
      circ(c, x, y - 5, 4.5, '#8d6e63'); ell(c, x, y - 4, 3, 2.5, '#d7b49e');
      circ(c, x - 4.5, y - 6, 1.5, '#d7b49e'); circ(c, x + 4.5, y - 6, 1.5, '#d7b49e');
      rect(c, x - 2, y - 6, 1.2, 1.2, '#111'); rect(c, x + 0.8, y - 6, 1.2, 1.2, '#111');
      if (e.shootT < 0.6) circ(c, x + fl * 6, y - 8, 2.2, '#9e9e9e');
    },
  };
  function drawSoldier(c, x, y, e, t, col, shield) {
    var dir = e.dir, step = Math.floor(t * 6) % 2;
    rect(c, x - 4, y + 2, 3, 4 - step, '#3e2723'); rect(c, x + 1, y + 2, 3, 3 + step, '#3e2723');
    rect(c, x - 5, y - 4, 10, 7, col);
    rect(c, x - 5, y - 1, 10, 1, '#d4a017');
    circ(c, x, y - 7, 4.5, '#e8b88a');
    c.fillStyle = '#5d4037'; c.beginPath(); c.arc(x, y - 8, 5, Math.PI, 0); c.fill(); rect(c, x - 1, y - 15, 2, 3, '#d32f2f');
    eyes(c, x, y - 7, dir, '#111', 1.8);
    var dv = TG.DV[dir];
    if (shield) {
      // giáo
      line(c, x + 6, y - 12, x + 6, y + 6, '#795548', 1);
      c.fillStyle = '#cfd8dc'; c.beginPath(); c.moveTo(x + 6, y - 15); c.lineTo(x + 7.5, y - 11); c.lineTo(x + 4.5, y - 11); c.fill();
      // khiên
      var sx = x + dv[0] * 6, sy = y + dv[1] * 5;
      if (dir === 'n') { /* khiên phía trước, bị che */ circ(c, sx, sy - 2, 5, '#8d6e63'); }
      else { circ(c, sx, sy, 5, '#a1887f'); circ(c, sx, sy, 3.5, '#d4a017'); circ(c, sx, sy, 1.5, '#8d6e63'); }
    } else {
      // cung
      c.strokeStyle = '#6d4c41'; c.lineWidth = 1.2;
      var bx = x + (dv[0] || 0.6) * 6, by = y + dv[1] * 4 - 2;
      c.beginPath(); c.arc(bx - (dv[0] || 0.6) * 4, by, 6, -0.9 + (dv[0] < 0 ? Math.PI : 0), 0.9 + (dv[0] < 0 ? Math.PI : 0)); c.stroke();
    }
  }
  function drawBlade(c, e, t) {
    var x = e.x, y = e.y;
    shadow(c, x, y + 6, 6, 2);
    c.save(); c.translate(x, y); c.rotate(t * 10);
    c.fillStyle = '#b0bec5';
    for (var i = 0; i < 4; i++) { c.rotate(Math.PI / 2); c.beginPath(); c.moveTo(0, 0); c.lineTo(7, -2); c.lineTo(5, 2); c.fill(); }
    c.restore();
    circ(c, x, y, 2.5, '#546e7a');
  }

  /* ---------- Trùm ---------- */
  TG.drawBoss = function (c, b, t) {
    var flash = b.hurt > 0 && Math.floor(t * 30) % 2 === 0;
    var f = DRAW_B[b.name];
    c.save();
    f(c, b, t);
    c.restore();
    if (flash) circ(c, b.x, b.y - (b.z || 0), b.r + 3, 'rgba(255,255,255,0.5)');
    if (b.stun > 0 || b.st === 'stunned') drawStars(c, b.x, b.y - b.r - 8 - (b.z || 0), t);
  };
  var DRAW_B = {
    retre: function (c, b, t) {
      for (var i = b.segs.length - 1; i >= 0; i--) {
        var s = b.segs[i];
        shadow(c, s.x, s.y + 6, 7, 2.5);
        var lg = Math.sin(t * 14 + i) * 2;
        line(c, s.x - 8, s.y + lg, s.x + 8, s.y - lg, '#5d4037', 1.2);
        circ(c, s.x, s.y, 7, i % 2 ? '#9e7d3a' : '#b8933f');
        rect(c, s.x - 6, s.y - 1, 12, 2, '#6d5320');
      }
      shadow(c, b.x, b.y + 7, 8, 3);
      circ(c, b.x, b.y, 9, '#c62828');
      circ(c, b.x, b.y - 1, 7, '#e53935');
      var a = Math.atan2(TG.DV[b.face][1], TG.DV[b.face][0]);
      var mx = b.x + Math.cos(a) * 8, my = b.y + Math.sin(a) * 8;
      var op = Math.sin(t * 10) * 0.4;
      line(c, mx, my, mx + Math.cos(a + 0.6 + op) * 6, my + Math.sin(a + 0.6 + op) * 6, '#212121', 2);
      line(c, mx, my, mx + Math.cos(a - 0.6 - op) * 6, my + Math.sin(a - 0.6 - op) * 6, '#212121', 2);
      circ(c, b.x + Math.cos(a + 0.7) * 4, b.y + Math.sin(a + 0.7) * 4 - 1, 1.6, '#ffeb3b');
      circ(c, b.x + Math.cos(a - 0.7) * 4, b.y + Math.sin(a - 0.7) * 4 - 1, 1.6, '#ffeb3b');
    },
    honden: function (c, b, t) {
      c.globalAlpha = Math.max(0, b.alpha);
      var x = b.x, y = b.y + Math.sin(t * 3) * 2;
      circ(c, x, y, 18, 'rgba(150,100,255,0.15)');
      c.fillStyle = '#7e57c2';
      c.beginPath(); c.moveTo(x - 12, y + 6);
      c.quadraticCurveTo(x - 13, y - 10, x + Math.sin(t * 6) * 3, y - 20);
      c.quadraticCurveTo(x + 13, y - 10, x + 12, y + 6);
      for (var i = 0; i < 4; i++) c.lineTo(x + 12 - i * 8 - 4, y + 10 + (i % 2) * 3);
      c.closePath(); c.fill();
      circ(c, x, y - 2, 8, '#b39ddb');
      circ(c, x - 3.5, y - 3, 2.2, '#fff'); circ(c, x + 3.5, y - 3, 2.2, '#fff');
      circ(c, x - 3.5, y - 3, 1, '#311b92'); circ(c, x + 3.5, y - 3, 1, '#311b92');
      ell(c, x, y + 2, 3, 1.5 + Math.sin(t * 4), '#311b92');
      // đèn lồng
      line(c, x + 12, y - 4, x + 15, y + 2, '#5d4037', 1);
      circ(c, x + 15, y + 5, 3.5, '#ff7043'); circ(c, x + 15, y + 5, 1.8, '#ffeb3b');
      c.globalAlpha = 1;
    },
    doichua: function (c, b, t) {
      var x = b.x, y = b.y - (b.z || 0);
      shadow(c, b.x, b.y + 8, 12, 3);
      var flap = Math.sin(t * (b.st === 'swoop' ? 30 : 14)) * 6;
      c.fillStyle = '#311b92';
      c.beginPath(); c.moveTo(x - 4, y); c.lineTo(x - 24, y - 8 - flap); c.lineTo(x - 20, y + 2); c.lineTo(x - 14, y - 1); c.lineTo(x - 10, y + 5); c.lineTo(x - 5, y + 3); c.fill();
      c.beginPath(); c.moveTo(x + 4, y); c.lineTo(x + 24, y - 8 - flap); c.lineTo(x + 20, y + 2); c.lineTo(x + 14, y - 1); c.lineTo(x + 10, y + 5); c.lineTo(x + 5, y + 3); c.fill();
      circ(c, x, y, 8, '#4527a0');
      c.fillStyle = '#4527a0'; c.beginPath(); c.moveTo(x - 6, y - 4); c.lineTo(x - 5, y - 12); c.lineTo(x - 2, y - 6); c.fill();
      c.beginPath(); c.moveTo(x + 6, y - 4); c.lineTo(x + 5, y - 12); c.lineTo(x + 2, y - 6); c.fill();
      circ(c, x - 3, y - 2, 1.8, b.st === 'aim' ? '#ff1744' : '#ffeb3b'); circ(c, x + 3, y - 2, 1.8, b.st === 'aim' ? '#ff1744' : '#ffeb3b');
      rect(c, x - 2, y + 3, 1, 2, '#fff'); rect(c, x + 1, y + 3, 1, 2, '#fff');
    },
    trauda: function (c, b, t) {
      var x = b.x + (b.shake ? Math.sin(t * 60) : 0), y = b.y;
      shadow(c, x, y + 10, 13, 4);
      var side = b.face === 'e' || b.face === 'w', fl = b.face === 'w' ? -1 : 1;
      if (side) {
        rect(c, x - 13, y - 6, 24, 14, '#78716c'); rect(c, x - 13, y - 6, 24, 4, '#a8a29e');
        rect(c, x - 11, y + 8, 4, 5, '#57534e'); rect(c, x + 5, y + 8, 4, 5, '#57534e');
        var hx = x + fl * 12;
        rect(c, hx - 6, y - 10, 12, 12, '#8a847e');
        c.strokeStyle = '#e7e5e4'; c.lineWidth = 2.5;
        c.beginPath(); c.moveTo(hx - 4, y - 9); c.quadraticCurveTo(hx - 10, y - 16, hx - 4, y - 18); c.stroke();
        c.beginPath(); c.moveTo(hx + 4, y - 9); c.quadraticCurveTo(hx + 10, y - 16, hx + 4, y - 18); c.stroke();
        circ(c, hx + fl * 2, y - 5, 1.6, b.st === 'charge' ? '#ff1744' : '#ffca28');
      } else {
        rect(c, x - 11, y - 9, 22, 18, '#78716c'); rect(c, x - 11, y - 9, 22, 5, '#a8a29e');
        if (b.face === 's') {
          rect(c, x - 6, y - 4, 12, 12, '#8a847e');
          c.strokeStyle = '#e7e5e4'; c.lineWidth = 2.5;
          c.beginPath(); c.moveTo(x - 5, y - 3); c.quadraticCurveTo(x - 14, y - 8, x - 10, y - 14); c.stroke();
          c.beginPath(); c.moveTo(x + 5, y - 3); c.quadraticCurveTo(x + 14, y - 8, x + 10, y - 14); c.stroke();
          circ(c, x - 3, y + 1, 1.6, b.st === 'charge' ? '#ff1744' : '#ffca28'); circ(c, x + 3, y + 1, 1.6, b.st === 'charge' ? '#ff1744' : '#ffca28');
          rect(c, x - 3, y + 5, 6, 2, '#44403c');
        }
      }
      // vết nứt phát sáng
      line(c, x - 4, y - 4, x, y, '#ff9800', 1); line(c, x, y, x + 5, y - 2, '#ff9800', 1);
    },
    thuongluong: function (c, b, t) {
      var x = b.x, y = b.y;
      c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.2;
      c.beginPath(); c.ellipse(x, y + 4, 12 + Math.sin(t * 4) * 2, 4, 0, 0, Math.PI * 2); c.stroke();
      if (b.under) {
        ell(c, x, y + 2, 14, 6, 'rgba(0,40,40,0.35)');
        return;
      }
      // cổ
      var hx = b.lunge ? b.headX : x, hy = b.lunge ? b.headY : y - 10;
      c.strokeStyle = '#00695c'; c.lineWidth = 8; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y + 3); c.quadraticCurveTo(x + Math.sin(t * 3) * 6, y - 4, hx, hy); c.stroke();
      c.strokeStyle = '#4db6ac'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, y + 3); c.quadraticCurveTo(x + Math.sin(t * 3) * 6, y - 4, hx, hy); c.stroke();
      c.lineCap = 'butt';
      // đầu
      circ(c, hx, hy, 8, '#00897b');
      ell(c, hx, hy + 3, 6, 3.5, '#80cbc4');
      circ(c, hx - 3.5, hy - 3, 1.8, '#ffeb3b'); circ(c, hx + 3.5, hy - 3, 1.8, '#ffeb3b');
      line(c, hx - 5, hy + 2, hx - 14, hy + 4 + Math.sin(t * 5) * 2, '#b2dfdb', 1);
      line(c, hx + 5, hy + 2, hx + 14, hy + 4 - Math.sin(t * 5) * 2, '#b2dfdb', 1);
      c.fillStyle = '#ffd54f'; c.beginPath(); c.moveTo(hx - 3, hy - 7); c.lineTo(hx - 5, hy - 13); c.lineTo(hx - 1, hy - 8); c.fill();
      c.beginPath(); c.moveTo(hx + 3, hy - 7); c.lineTo(hx + 5, hy - 13); c.lineTo(hx + 1, hy - 8); c.fill();
    },
    hotinh: function (c, b, t) {
      var x = b.x, y = b.y - (b.z || 0);
      shadow(c, b.x, b.y + 9, 13 - (b.z || 0) * 0.2, 4);
      var crouch = b.st === 'crouch' ? 3 : 0;
      y += crouch;
      var side = b.face === 'e' || b.face === 'w', fl = b.face === 'w' ? -1 : 1;
      var bw = side ? 24 : 18, bh = side ? 13 : 17;
      rect(c, x - bw / 2, y - bh / 2, bw, bh, '#ef6c00');
      for (var i = 0; i < 4; i++) rect(c, x - bw / 2 + 3 + i * (bw / 4), y - bh / 2, 2, bh - 3, '#212121');
      rect(c, x - bw / 2, y + bh / 2 - 4, bw, 4, '#ffe0b2');
      var hx = side ? x + fl * 12 : x, hy = side ? y - 6 : (b.face === 's' ? y + 2 : y - 10);
      if (b.face !== 'n') {
        circ(c, hx, hy, 8, '#f57c00');
        circ(c, hx - 5, hy - 6, 2.5, '#f57c00'); circ(c, hx + 5, hy - 6, 2.5, '#f57c00');
        ell(c, hx, hy + 3, 5, 3, '#fff3e0');
        circ(c, hx - 3, hy - 2, 1.5, b.st === 'roar' ? '#ff1744' : '#76ff03'); circ(c, hx + 3, hy - 2, 1.5, b.st === 'roar' ? '#ff1744' : '#76ff03');
        rect(c, hx - 1, hy - 6, 2, 3, '#212121');
        if (b.st === 'roar') ell(c, hx, hy + 4, 3, 2.5, '#b71c1c');
      }
      line(c, x - fl * bw / 2, y - 2, x - fl * (bw / 2 + 8), y - 8 + Math.sin(t * 6) * 3, '#ef6c00', 3);
    },
    giacan: function (c, b, t) {
      var x = b.x, y = b.y;
      shadow(c, x, y + 10, 12, 4);
      var dir = b.face, dv = TG.DV[dir];
      // áo choàng
      c.fillStyle = '#b71c1c'; c.beginPath(); c.moveTo(x - 9, y - 6); c.lineTo(x + 9, y - 6); c.lineTo(x + 12 + Math.sin(t * 4) * 2, y + 11); c.lineTo(x - 12 - Math.sin(t * 4) * 2, y + 11); c.fill();
      rect(c, x - 7, y - 7, 14, 13, '#37474f'); rect(c, x - 7, y - 7, 14, 3, '#78909c');
      rect(c, x - 7, y, 14, 2, '#ffb300');
      rect(c, x - 5, y + 6, 4, 5, '#263238'); rect(c, x + 1, y + 6, 4, 5, '#263238');
      circ(c, x, y - 12, 6, '#e8b88a');
      c.fillStyle = '#263238'; c.beginPath(); c.arc(x, y - 13, 6.5, Math.PI, 0); c.fill();
      rect(c, x - 1, y - 23, 2, 5, '#ffb300'); circ(c, x, y - 24, 2, '#d32f2f');
      eyes(c, x, y - 12, dir, '#b71c1c', 2.2);
      if (dir === 's') rect(c, x - 3, y - 8, 6, 1.5, '#4e342e');
      // kiếm
      var sw = b.st === 'windup' ? -1.2 : b.st === 'sweep' ? 1.2 : 0.3;
      var ba = Math.atan2(dv[1], dv[0]) + sw;
      line(c, x + dv[0] * 6, y - 2, x + dv[0] * 6 + Math.cos(ba) * 20, y - 2 + Math.sin(ba) * 20, '#eceff1', 2.5);
      line(c, x + dv[0] * 6, y - 2, x + dv[0] * 6 + Math.cos(ba) * 4, y - 2 + Math.sin(ba) * 4, '#5d4037', 3);
      if (b.st === 'sweep') { c.strokeStyle = 'rgba(255,255,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.arc(x, y, 20, ba - 1.8, ba); c.stroke(); }
      if (b.phase === 1 && b.st !== 'recover') {
        var sx = x + dv[0] * 9 - (dv[1] ? 6 : 0), sy = y + dv[1] * 7;
        circ(c, sx, sy, 7, '#5d4037'); circ(c, sx, sy, 5, '#8d6e63'); circ(c, sx, sy, 2, '#ffb300');
      }
    },
  };

  /* ---------- Đồ nhặt ---------- */
  TG.drawPickup = function (c, pk, t) {
    var x = pk.x, y = pk.y, bob = Math.sin(t * 4 + x) * 1.2;
    if (pk.life && pk.life < 2 && Math.floor(t * 12) % 2) return;
    if (pk.kind !== 'quest' || pk.quest !== 'q9') shadow(c, x, y + 6, 4, 1.5);
    y += bob - 1;
    switch (pk.kind) {
      case 'heart': drawHeart(c, x, y, 4, '#e53935'); break;
      case 'coin': circ(c, x, y, 3.5, '#f9a825'); circ(c, x, y, 2.5, '#ffd54f'); rect(c, x - 0.5, y - 1.5, 1, 3, '#f9a825'); break;
      case 'coin5': c.fillStyle = '#29b6f6'; c.beginPath(); c.moveTo(x, y - 5); c.lineTo(x + 4, y); c.lineTo(x, y + 5); c.lineTo(x - 4, y); c.fill(); rect(c, x - 1, y - 2, 1.5, 2, '#e1f5fe'); break;
      case 'hp': drawPiece(c, x, y, t); break;
      case 'hc': circ(c, x, y, 9 + Math.sin(t * 5), 'rgba(255,82,82,0.25)'); drawHeart(c, x, y, 7, '#ff1744'); break;
      case 'iron': drawIron(c, x, y, t); break;
      case 'quest': drawQuestItem(c, x, y, TG.QUESTS[pk.quest].icon, t); break;
    }
  };
  function drawHeart(c, x, y, s, col) {
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(x, y + s * 0.9);
    c.bezierCurveTo(x - s * 1.4, y - s * 0.1, x - s * 0.6, y - s * 1.2, x, y - s * 0.4);
    c.bezierCurveTo(x + s * 0.6, y - s * 1.2, x + s * 1.4, y - s * 0.1, x, y + s * 0.9);
    c.fill();
    circ(c, x - s * 0.45, y - s * 0.4, s * 0.22, 'rgba(255,255,255,0.6)');
  }
  TG.drawHeart = drawHeart;
  function drawPiece(c, x, y, t) {
    circ(c, x, y, 7 + Math.sin(t * 5) * 0.8, 'rgba(255,215,64,0.25)');
    c.save(); c.beginPath(); c.rect(x - 8, y - 8, 8, 8); c.clip(); drawHeart(c, x, y, 6, '#ff1744'); c.restore();
    c.save(); c.globalAlpha = 0.3; drawHeart(c, x, y, 6, '#ff8a80'); c.restore();
  }
  function drawIron(c, x, y, t) {
    circ(c, x, y, 9 + Math.sin(t * 5), 'rgba(144,202,249,0.3)');
    c.fillStyle = '#455a64'; c.beginPath(); c.moveTo(x - 6, y + 4); c.lineTo(x - 3, y - 4); c.lineTo(x + 6, y - 4); c.lineTo(x + 3, y + 4); c.fill();
    c.fillStyle = '#90a4ae'; c.beginPath(); c.moveTo(x - 3, y - 4); c.lineTo(x + 6, y - 4); c.lineTo(x + 4, y - 1); c.lineTo(x - 4, y - 1); c.fill();
    var sp = (t * 2) % 1; circ(c, x - 4 + sp * 10, y - 3, 1, '#fff');
  }
  function drawQuestItem(c, x, y, icon, t) {
    if (icon === 'rau') { for (var i = 0; i < 3; i++) circ(c, x - 3 + i * 3, y - 1 + (i % 2), 2.8, i % 2 ? '#7cb342' : '#558b2f'); rect(c, x - 1, y + 2, 2, 3, '#8d6e63'); }
    else if (icon === 'can') { line(c, x - 6, y + 5, x + 6, y - 6, '#8d6e63', 1.5); line(c, x + 6, y - 6, x + 6, y + 2, '#eee', 0.6); }
    else if (icon === 'trau') {
      ell(c, x, y, 8, 5, '#546e7a'); rect(c, x - 6, y + 3, 2, 4, '#37474f'); rect(c, x + 4, y + 3, 2, 4, '#37474f');
      circ(c, x + 8, y - 2, 3.5, '#607d8b'); line(c, x + 6, y - 5, x + 4, y - 8, '#eee', 1.2); line(c, x + 10, y - 5, x + 12, y - 8, '#eee', 1.2);
      circ(c, x + 9, y - 3, 0.8, '#111');
    }
    else if (icon === 'nam') { rect(c, x - 1, y, 2, 5, '#d7ccc8'); ell(c, x, y - 1, 6, 4, '#bf360c'); ell(c, x, y - 2, 4.5, 2.5, '#e64a19'); circ(c, x - 2, y - 2, 0.8, '#ffccbc'); }
    else if (icon === 'sen') {
      ell(c, x, y + 3, 7, 3, '#43a047');
      for (var k = 0; k < 5; k++) { var a = -Math.PI / 2 + (k - 2) * 0.5; ell(c, x + Math.cos(a) * 3, y - 1 + Math.sin(a) * 3, 2, 3.5, '#f48fb1'); }
      circ(c, x, y, 1.5, '#ffeb3b');
    }
    else if (icon === 'sach') { rect(c, x - 4, y - 5, 8, 10, '#fff8e1'); for (var j = 0; j < 4; j++) rect(c, x - 3, y - 3 + j * 2, 6, 0.7, '#5d4037'); rect(c, x - 4, y - 5, 8, 1, '#c62828'); }
  }

  /* ---------- Đạn ---------- */
  TG.drawProj = function (c, p, t) {
    var x = p.x, y = p.y;
    switch (p.kind) {
      case 'arrow': {
        var a = Math.atan2(p.vy, p.vx);
        line(c, x - Math.cos(a) * 6, y - Math.sin(a) * 6, x + Math.cos(a) * 4, y + Math.sin(a) * 4, '#6d4c41', 1.3);
        c.fillStyle = '#cfd8dc'; c.beginPath(); c.moveTo(x + Math.cos(a) * 6, y + Math.sin(a) * 6); c.lineTo(x + Math.cos(a + 2.5) * 2.5, y + Math.sin(a + 2.5) * 2.5); c.lineTo(x + Math.cos(a - 2.5) * 2.5, y + Math.sin(a - 2.5) * 2.5); c.fill();
        break;
      }
      case 'fire': circ(c, x, y, 5, 'rgba(255,140,0,0.35)'); circ(c, x, y, 3, '#ff7043'); circ(c, x, y, 1.6, '#ffeb3b'); break;
      case 'water': circ(c, x, y, 4.5, 'rgba(100,200,255,0.35)'); circ(c, x, y, 3, '#29b6f6'); circ(c, x - 1, y - 1, 1, '#e1f5fe'); break;
      case 'rock': {
        var k = p.total ? 1 - p.life / p.total : 0, z = Math.sin(k * Math.PI) * 18;
        shadow(c, x, y + 3, 3, 1.2);
        circ(c, x, y - z, 3, '#8d8478'); circ(c, x - 1, y - z - 1, 1.2, '#b0a79b');
        break;
      }
      case 'hat': {
        c.save(); c.translate(x, y); c.rotate(p.t * 18);
        circ(c, 0, 0, 6, '#e8d49a');
        c.strokeStyle = '#bfa66a'; c.lineWidth = 0.8;
        for (var i = 0; i < 6; i++) { var aa = i / 6 * Math.PI * 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(aa) * 6, Math.sin(aa) * 6); c.stroke(); }
        circ(c, 0, 0, 1.5, '#a68a4a');
        c.restore();
        break;
      }
      case 'flame': {
        var r = 4 + Math.sin(p.t * 40);
        circ(c, x, y, r + 3, 'rgba(255,120,0,0.3)');
        circ(c, x, y, r, '#ff7043'); circ(c, x, y, r * 0.55, '#ffeb3b');
        break;
      }
      case 'boulder': shadow(c, x, y + 6, 6, 2); circ(c, x, y - 4, 7, '#8c7b6b'); circ(c, x - 2, y - 6, 2, '#a8978a'); break;
      case 'fallrock': {
        var kk = Math.min(1, p.t / p.delay);
        ell(c, x, y + 2, 4 + kk * 6, 2 + kk * 2, 'rgba(0,0,0,' + (0.15 + kk * 0.3) + ')');
        if (kk > 0.6) { var zz = (1 - kk) * 120; circ(c, x, y - zz, 6, '#7a6e62'); circ(c, x - 2, y - zz - 2, 2, '#a39787'); }
        break;
      }
      case 'shock': c.strokeStyle = 'rgba(255,220,150,' + (1 - p.t / 0.45) + ')'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y + 4, p.rad || 8, (p.rad || 8) * 0.5, 0, 0, Math.PI * 2); c.stroke(); break;
    }
  };

  /* ---------- Hiệu ứng ---------- */
  TG.drawFx = function (c, f, t, room) {
    if (f.kind === 'p') {
      var a = 1 - f.t / f.life;
      c.globalAlpha = Math.max(0, a);
      if (f.shape === 'leaf') rect(c, f.x - 1.5, f.y - 1, 3, 2, f.color);
      else if (f.shape === 'spark') circ(c, f.x, f.y, 1.2, f.color);
      else if (f.shape === 'shard') rect(c, f.x - 1, f.y - 1, 2.5, 2.5, f.color);
      else circ(c, f.x, f.y, 2.5 * a + 1, f.color);
      c.globalAlpha = 1;
    } else if (f.kind === 'burn') {
      if (f.t < 0) return;
      var k = f.t / f.life;
      circ(c, f.x, f.y - k * 4, 7 * (1 - k * 0.5), 'rgba(255,120,0,0.7)');
      circ(c, f.x, f.y - k * 6, 4 * (1 - k * 0.5), '#ffeb3b');
    } else if (f.kind === 'block') {
      var kb = Math.min(1, f.t / f.life);
      var bx = (f.fx0 + (f.tx - f.fx0) * kb) * TS, by = (f.fy0 + (f.ty - f.fy0) * kb) * TS;
      drawBlock(c, bx, by);
    }
  };

  // Ngọn lửa đuốc, cổng xoáy (vẽ mỗi khung hình)
  TG.drawAnimTiles = function (c, room, t) {
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) {
      var ch = room.t[y][x], px = x * TS, py = y * TS;
      if (ch === 'O') {
        var fl = Math.sin(t * 15 + x) * 1;
        circ(c, px + 8, py + 1, 6, 'rgba(255,150,0,0.25)');
        c.fillStyle = '#ff7043'; c.beginPath(); c.moveTo(px + 4, py + 3); c.quadraticCurveTo(px + 8 + fl, py - 8, px + 12, py + 3); c.fill();
        circ(c, px + 8, py + 1, 2, '#ffeb3b');
      } else if (ch === 'x') {
        for (var i = 0; i < 3; i++) {
          c.strokeStyle = ['#b388ff', '#7c4dff', '#ea80fc'][i]; c.lineWidth = 1.2;
          c.beginPath(); c.arc(px + 8, py + 8, 2 + i * 2, t * (3 + i) + i, t * (3 + i) + i + 4); c.stroke();
        }
      } else if (ch === 'S') {
        circ(c, px + 8, py + 7, 4 + Math.sin(t * 5), 'rgba(79,195,247,0.25)');
      }
    }
  };

  /* ---------- Bóng tối trong hang ---------- */
  var darkCv = null;
  TG.drawDark = function (c, g) {
    if (!darkCv) { darkCv = document.createElement('canvas'); darkCv.width = W * SCALE; darkCv.height = H * SCALE; }
    var d = darkCv.getContext('2d');
    d.setTransform(1, 0, 0, 1, 0, 0);
    d.clearRect(0, 0, darkCv.width, darkCv.height);
    d.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    d.fillStyle = 'rgba(5,3,12,0.94)';
    d.fillRect(0, 0, W, H);
    d.globalCompositeOperation = 'destination-out';
    function hole(x, y, r) {
      var gr = d.createRadialGradient(x, y, r * 0.4, x, y, r);
      gr.addColorStop(0, 'rgba(0,0,0,1)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
      d.fillStyle = gr; d.beginPath(); d.arc(x, y, r, 0, Math.PI * 2); d.fill();
    }
    var pl = g.player, lamp = g.has('den');
    hole(pl.x, pl.y, lamp ? 78 + Math.sin(g.time * 7) * 2 : 30);
    var room = g.room;
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) if (room.t[y][x] === 'O') hole(x * TS + 8, y * TS + 6, 60);
    g.projs.forEach(function (p) { if (p.kind === 'flame' || p.kind === 'fire') hole(p.x, p.y, 26); });
    g.enemies.forEach(function (e) { if (e.type === 'matroi') hole(e.x, e.y, 18); });
    d.globalCompositeOperation = 'source-over';
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(darkCv, c._ox || 0, c._oy || 0);
    c.restore();
  };

  /* =================================================================
     VẼ CẢ KHUNG HÌNH
     ================================================================= */
  TG.renderFrame = function (c, g, shakeX, shakeY) {
    var room = g.room, t = g.time;
    c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    var tr = g.trans;
    var ox = shakeX || 0, oy = shakeY || 0;
    if (tr && tr.old && !tr.fade) {
      var k = Math.min(1, tr.t / tr.dur), e = k * k * (3 - 2 * k);
      var dv = TG.DV[tr.dir];
      if (tr.old.dirty || !tr.old.bg) TG.renderRoomBg(tr.old);
      if (room.dirty || !room.bg) TG.renderRoomBg(room);
      var dx = -dv[0] * W * e, dy = -dv[1] * H * e;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
      c.drawImage(tr.old.bg, dx * SCALE, dy * SCALE);
      c.drawImage(room.bg, (dx + dv[0] * W) * SCALE, (dy + dv[1] * H) * SCALE);
      c.restore();
      c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      // người chơi trượt theo màn mới
      c.save(); c.translate(dx + dv[0] * W, dy + dv[1] * H);
      TG.drawPlayer(c, g);
      c.restore();
      return;
    }
    if (room.dirty || !room.bg) TG.renderRoomBg(room);
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.drawImage(room.bg, ox * SCALE, oy * SCALE);
    c.restore();
    c.setTransform(SCALE, 0, 0, SCALE, ox * SCALE, oy * SCALE);
    TG.drawAnimTiles(c, room, t);
    // xếp theo chiều sâu
    var list = [];
    g.pickups.forEach(function (p) { list.push({ y: p.y - 4, f: function () { TG.drawPickup(c, p, t); } }); });
    g.npcs.forEach(function (n) { list.push({ y: n.y, f: function () { TG.drawNpc(c, n, t); } }); });
    g.enemies.forEach(function (e) { list.push({ y: e.y, f: function () { TG.drawEnemy(c, e, t); } }); });
    if (g.boss) list.push({ y: g.boss.y, f: function () { TG.drawBoss(c, g.boss, t); } });
    if (g.state !== 'dead' || Math.floor(t * 6) % 2) list.push({ y: g.player.y, f: function () { TG.drawPlayer(c, g); } });
    list.sort(function (a, b) { return a.y - b.y; });
    list.forEach(function (o) { o.f(); });
    g.fx.forEach(function (f) { TG.drawFx(c, f, t, room); });
    g.projs.forEach(function (p) { TG.drawProj(c, p, t); });
    if (room.dark) { c._ox = ox * SCALE; c._oy = oy * SCALE; TG.drawDark(c, g); }
    if (tr && tr.fade) {
      var a = 1 - Math.min(1, tr.t / tr.dur);
      c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      c.fillStyle = 'rgba(0,0,0,' + a + ')'; c.fillRect(0, 0, W, H);
    }
    if (g.state === 'dead') {
      c.setTransform(SCALE, 0, 0, SCALE, 0, 0);
      c.fillStyle = 'rgba(80,0,0,' + Math.min(0.6, (2.2 - g.deadT) * 0.4) + ')'; c.fillRect(0, 0, W, H);
    }
  };

  /* ---------- Biểu tượng bảo vật (dùng cho giao diện) ---------- */
  TG.drawIcon = function (c, id, s) {
    // vẽ trong ô 16x16 logic
    c.save(); c.scale(s / 16, s / 16);
    switch (id) {
      case 'non':
        c.fillStyle = '#e8d49a'; c.beginPath(); c.moveTo(1, 12); c.lineTo(8, 2); c.lineTo(15, 12); c.closePath(); c.fill();
        line(c, 1, 12, 15, 12, '#a68a4a', 1); line(c, 8, 2, 5, 12, '#bfa66a', 0.6); line(c, 8, 2, 11, 12, '#bfa66a', 0.6);
        line(c, 4, 12, 7, 15, '#c62828', 0.8); line(c, 12, 12, 9, 15, '#c62828', 0.8);
        break;
      case 'den':
        ell(c, 8, 11, 6, 3, '#8d6e63'); rect(c, 4, 10, 8, 2, '#a1887f'); line(c, 13, 10, 15, 8, '#8d6e63', 1.2);
        c.fillStyle = '#ff7043'; c.beginPath(); c.moveTo(5, 9); c.quadraticCurveTo(6, 2, 8, 1); c.quadraticCurveTo(10, 5, 9, 9); c.fill();
        circ(c, 7.5, 7, 1.5, '#ffeb3b');
        break;
      case 'giay':
        ell(c, 5, 9, 3, 6, '#c8a96a'); ell(c, 11, 9, 3, 6, '#c8a96a');
        line(c, 3, 7, 7, 7, '#795548', 1); line(c, 9, 7, 13, 7, '#795548', 1); line(c, 3, 11, 7, 11, '#795548', 1); line(c, 9, 11, 13, 11, '#795548', 1);
        break;
      case 'gang':
        rect(c, 4, 7, 9, 7, '#c77d32'); rect(c, 4, 3, 2, 5, '#c77d32'); rect(c, 7, 2, 2, 6, '#c77d32'); rect(c, 10, 3, 2, 5, '#c77d32'); rect(c, 12, 8, 3, 3, '#c77d32');
        rect(c, 4, 12, 9, 2, '#8d5524');
        break;
      case 'phao': circ(c, 8, 11, 4.5, '#d4a017'); circ(c, 8, 5, 3, '#e6b92e'); rect(c, 7.5, 1, 1.5, 2, '#5d4037'); circ(c, 6.5, 10, 1.2, '#fff3c4'); break;
      case 'roi': line(c, 3, 14, 13, 2, '#546e7a', 2.5); line(c, 3, 14, 13, 2, '#b0bec5', 1); circ(c, 13, 2, 1.5, '#90a4ae'); break;
      case 'giap': rect(c, 3, 3, 10, 11, '#78909c'); rect(c, 3, 3, 10, 3, '#b0bec5'); rect(c, 1, 3, 2, 5, '#90a4ae'); rect(c, 13, 3, 2, 5, '#90a4ae'); rect(c, 6, 1, 4, 2, '#cfd8dc'); rect(c, 4, 9, 8, 1, '#455a64'); break;
      case 'ngua':
        rect(c, 4, 5, 6, 10, '#5c6f82'); rect(c, 7, 2, 7, 6, '#5c6f82'); circ(c, 11, 4, 1, '#ff7043');
        circ(c, 5, 4, 1.8, '#ff7043'); circ(c, 4, 7, 1.8, '#ffb300'); circ(c, 4, 10, 1.6, '#ff5722');
        break;
      case 'key': circ(c, 5, 5, 3, '#ffd54f'); circ(c, 5, 5, 1.2, '#7a5a10'); rect(c, 7, 4.3, 7, 1.6, '#ffd54f'); rect(c, 12, 5, 1.5, 3, '#ffd54f'); rect(c, 10, 5, 1.5, 2, '#ffd54f'); break;
      case 'bosskey': circ(c, 5, 5, 4, '#ff7043'); circ(c, 5, 5, 1.6, '#5d1f0f'); rect(c, 8, 4, 7, 2.2, '#ff7043'); rect(c, 12, 5, 2, 4, '#ff7043'); rect(c, 9.5, 5, 2, 3, '#ff7043'); break;
      case 'heart': drawHeart(c, 8, 8, 6, '#e53935'); break;
      case 'piece': c.save(); c.beginPath(); c.rect(0, 0, 8, 8); c.clip(); drawHeart(c, 8, 8, 6, '#e53935'); c.restore(); c.globalAlpha = 0.3; drawHeart(c, 8, 8, 6, '#e57373'); c.globalAlpha = 1; break;
      case 'iron': drawIron(c, 8, 9, 0); break;
      case 'potion': rect(c, 6, 1, 4, 3, '#8d6e63'); circ(c, 8, 10, 5, '#e1f5fe'); circ(c, 8, 11, 4, '#ef5350'); circ(c, 6.5, 9, 1, '#fff'); break;
      case 'coin': circ(c, 8, 8, 6, '#f9a825'); circ(c, 8, 8, 4.5, '#ffd54f'); rect(c, 7, 5, 2, 6, '#f9a825'); break;
      case 'staff': line(c, 3, 14, 13, 2, '#7cb342', 2.2); line(c, 3, 14, 13, 2, '#aed581', 0.8); break;
    }
    c.restore();
  };
  TG.iconURL = {};
  TG.makeIcons = function () {
    ['non', 'den', 'giay', 'gang', 'phao', 'roi', 'giap', 'ngua', 'key', 'bosskey', 'heart', 'piece', 'iron', 'potion', 'coin', 'staff'].forEach(function (id) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 48;
      TG.drawIcon(cv.getContext('2d'), id, 48);
      TG.iconURL[id] = cv.toDataURL();
    });
  };
})();
