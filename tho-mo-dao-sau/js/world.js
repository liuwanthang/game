/* =========================================================
   THỢ MỎ ĐÀO SÂU — TẠO THẾ GIỚI (lòng đất 32 × 500 ô)
   Dùng hạt giống (seed) nên cùng seed luôn ra cùng bản đồ.
   ========================================================= */
(function (G) {
  'use strict';
  const TM = G.TM;
  const { BAL, T, MINERALS } = TM;

  // Bộ sinh số ngẫu nhiên có hạt giống (mulberry32)
  function makeRng(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  TM.makeRng = makeRng;

  function World(seed) {
    this.seed = seed;
    this.W = BAL.W;
    this.H = BAL.LAYER_ROWS * BAL.LAYERS;
    this.tiles = new Uint8Array(this.W * this.H);
    this.spawns = [];      // điểm sinh quái {type, x, y, layer}
    this.chests = [];      // vị trí rương
    this.decor = [];       // đồ trang trí trong hang {kind, x, y, layer}
    this.dirty = new Set(); // các "chunk" cần vẽ lại (render đọc)
    this.version = 0;
    this.generate();
  }
  TM.World = World;

  World.prototype.layerOf = function (y) {
    return Math.max(0, Math.min(BAL.LAYERS - 1, Math.floor(y / BAL.LAYER_ROWS)));
  };
  World.prototype.get = function (x, y) {
    if (x < 0 || x >= this.W || y >= this.H) return T.BEDROCK;
    if (y < 0) return (x <= 0 || x >= this.W - 1) ? T.BEDROCK : T.EMPTY;
    return this.tiles[y * this.W + x];
  };
  World.prototype.set = function (x, y, t) {
    if (x < 0 || x >= this.W || y < 0 || y >= this.H) return;
    this.tiles[y * this.W + x] = t;
    this.version++;
    // đánh dấu chunk (8 hàng) bẩn, cả chunk kề vì có bóng/viền
    const c = y >> 3;
    this.dirty.add(c);
    if ((y & 7) === 0) this.dirty.add(c - 1);
    if ((y & 7) === 7) this.dirty.add(c + 1);
  };

  // Ô có cản đường không
  World.isSolid = function (t) {
    return !(t === T.EMPTY || t === T.LAVA || (t >= T.NUG && t < T.NUG + 20));
  };
  World.prototype.solid = function (x, y) { return World.isSolid(this.get(x, y)); };

  // Độ cứng của ô (Infinity = không đào được)
  World.prototype.hardness = function (t, y) {
    if (t === T.BEDROCK || t === T.SEAL) return Infinity;
    if (t === T.GRASS || t === T.DIRT || t === T.CHEST) return 1;
    if (t === T.CLAY) return 2;
    if (t === T.STONE) return 3;
    if (t === T.CRYS) return 4;
    if (t === T.BASALT) return 5;
    if (t === T.CORE) return 6;
    // quặng, đá tảng, túi khí: theo đá nền của hàng đó
    const l = this.layerOf(y);
    if (l === 0) return (y < 50 ? 1 : 2);
    return TM.LAYER_HARD[l];
  };

  World.prototype.generate = function () {
    const rng = makeRng(this.seed);
    const W = this.W, H = this.H, LR = BAL.LAYER_ROWS;

    // 1) Đá nền + quặng + chướng ngại
    for (let y = 0; y < H; y++) {
      const l = this.layerOf(y);
      const ly = (y % LR) / LR; // 0..1 trong tầng
      for (let x = 0; x < W; x++) {
        let t;
        if (x === 0 || x === W - 1) t = T.BEDROCK;
        else if (y === 0) t = T.GRASS;
        else {
          if (l === 0) t = (y > 40 && rng() < Math.min(0.85, (y - 40) / 40)) ? T.CLAY : T.DIRT;
          else t = TM.LAYER_ROCK[l];
          const r = rng();
          let dens = BAL.ORE_DENSITY[l];
          if (y < 4) dens *= 0.6;
          if (r < dens) t = T.ORE + this.pickMineral(rng, l, ly, y);
          else if (y >= BAL.EASY_ROWS && r < dens + BAL.BOULDER_CHANCE[l]) t = T.BOULDER;
          else if (r < dens + BAL.BOULDER_CHANCE[l] + BAL.GAS_CHANCE[l] && y >= BAL.EASY_ROWS) t = T.GAS;
        }
        this.tiles[y * W + x] = t;
      }
    }

    // 2) Hang động + quái + rương
    for (let l = 0; l < BAL.LAYERS; l++) {
      const s = l * LR;
      const nCaves = BAL.CAVES[l];
      const caveCells = [];
      for (let c = 0; c < nCaves; c++) {
        const y0 = s + (l === 0 ? BAL.EASY_ROWS + 2 : 8);
        const y1 = s + 78;
        let cx = 3 + Math.floor(rng() * (W - 6));
        let cy = y0 + Math.floor(((c + rng()) / nCaves) * (y1 - y0));
        const cells = [];
        const steps = 18 + Math.floor(rng() * 16);
        for (let k = 0; k < steps; k++) {
          const rad = rng() < 0.4 ? 2 : 1;
          for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
            if (dx * dx + dy * dy > rad * rad + 1) continue;
            const x = cx + dx, y = cy + dy;
            if (x < 2 || x > W - 3 || y < s + 3 || y > s + 82) continue;
            this.tiles[y * W + x] = T.EMPTY;
            cells.push([x, y]);
          }
          cx += rng() < 0.5 ? -1 : 1;
          if (rng() < 0.3) cy += rng() < 0.5 ? -1 : 1;
          cx = Math.max(3, Math.min(W - 4, cx));
        }
        caveCells.push(cells);
      }
      // đá tảng không treo lơ lửng ngay trên hang (tránh rơi ngay khi vào)
      for (let y = s; y < s + LR; y++) for (let x = 1; x < W - 1; x++) {
        if (this.tiles[y * W + x] === T.BOULDER && y + 1 < H && this.tiles[(y + 1) * W + x] === T.EMPTY)
          this.tiles[y * W + x] = TM.LAYER_ROCK[l] === T.DIRT ? T.CLAY : TM.LAYER_ROCK[l];
      }
      // tìm ô nền (trống, dưới là đất) trong mỗi hang
      const types = TM.LAYERS[l].monsters;
      const [mn, mx] = BAL.CAVE_MONSTERS[l];
      let chestLeft = BAL.CHESTS_PER_LAYER;
      caveCells.forEach((cells, ci) => {
        const floor = [];
        const seen = new Set();
        for (const [x, y] of cells) {
          const k = y * W + x;
          if (seen.has(k)) continue; seen.add(k);
          if (this.tiles[k] === T.EMPTY && y + 1 < H && World.isSolid(this.tiles[k + W]) && this.tiles[k + W] !== T.EMPTY) floor.push([x, y]);
        }
        if (!floor.length) return;
        const n = mn + Math.floor(rng() * (mx - mn + 1));
        for (let i = 0; i < n; i++) {
          const [x, y] = floor[Math.floor(rng() * floor.length)];
          this.spawns.push({ type: types[Math.floor(rng() * types.length)], x: x + 0.5, y: y + 0.5, layer: l });
        }
        // rương: rải đều vào các hang
        if (chestLeft > 0 && (ci % Math.ceil(nCaves / BAL.CHESTS_PER_LAYER) === 0 || nCaves - ci <= chestLeft)) {
          const [x, y] = floor[Math.floor(rng() * floor.length)];
          this.tiles[y * W + x] = T.CHEST;
          this.chests.push({ x, y, layer: l });
          chestLeft--;
        }
        // trang trí
        for (let i = 0; i < Math.min(4, floor.length); i++) {
          const [x, y] = floor[Math.floor(rng() * floor.length)];
          if (this.tiles[y * W + x] === T.EMPTY) this.decor.push({ kind: rng() < 0.5 ? 'plant' : 'rock', x, y, layer: l, r: rng() });
        }
        // dung nham ở đáy một số hang tầng 4–5
        if (l >= 3 && rng() < 0.6) {
          for (const [x, y] of floor) {
            if (rng() < 0.35 && this.tiles[y * W + x] === T.EMPTY) this.tiles[y * W + x] = T.LAVA;
          }
        }
      });

      // 3) Phòng trùm ở đáy tầng + đá phong ấn
      for (let y = s + 87; y <= s + 96; y++) for (let x = 3; x <= W - 4; x++) this.tiles[y * W + x] = T.EMPTY;
      for (let y = s + 80; y <= s + 86; y++) for (let x = 1; x < W - 1; x++) {
        const t = this.tiles[y * W + x];
        if (t === T.BOULDER || t === T.GAS || t === T.LAVA) this.tiles[y * W + x] = TM.LAYER_ROCK[l] === T.DIRT ? T.CLAY : TM.LAYER_ROCK[l];
      }
      for (let y = s + 97; y <= s + 99; y++) for (let x = 1; x < W - 1; x++) this.tiles[y * W + x] = T.SEAL;
      // trạm thang máy ngay dưới phong ấn (tầng kế)
      if (l < BAL.LAYERS - 1) {
        for (let y = s + 100; y <= s + 101; y++) for (let x = 12; x <= 19; x++) this.tiles[y * W + x] = T.EMPTY;
        for (let x = 12; x <= 19; x++) if (this.tiles[(s + 102) * W + x] === T.EMPTY || this.tiles[(s + 102) * W + x] === T.LAVA) this.tiles[(s + 102) * W + x] = TM.LAYER_ROCK[l + 1];
      }
    }
    // quái không đứng trong dung nham/phòng trùm
    this.spawns = this.spawns.filter(sp => {
      const ly = sp.y % LR;
      return ly < 84 && this.get(Math.floor(sp.x), Math.floor(sp.y)) === T.EMPTY;
    });
  };

  // Chọn loại khoáng theo tầng: càng sâu trong tầng càng dễ gặp loại quý
  World.prototype.pickMineral = function (rng, l, ly, y) {
    const list = [];
    let total = 0;
    MINERALS.forEach((m, i) => {
      let w = 0;
      if (m.layer === l) {
        const rank = i % 4; // 0 rẻ … 3 quý
        w = m.w * (1 + ly * rank * 1.2);
        if (l === 0 && y < 12 && rank >= 2) w *= 0.25;
      } else if (m.layer === l - 1) w = m.w * 0.18;
      if (w > 0) { list.push([i, w]); total += w; }
    });
    let r = rng() * total;
    for (const [i, w] of list) { r -= w; if (r <= 0) return i; }
    return list[list.length - 1][0];
  };

  // Lưu/đọc ô đất dạng chuỗi ký tự (mỗi ô 1 ký tự)
  World.prototype.serialize = function () {
    let s = '';
    const CH = 4096;
    for (let i = 0; i < this.tiles.length; i += CH) {
      s += String.fromCharCode.apply(null, Array.from(this.tiles.subarray(i, i + CH), v => v + 48));
    }
    return s;
  };
  World.prototype.load = function (s) {
    if (!s || s.length !== this.tiles.length) return false;
    for (let i = 0; i < s.length; i++) this.tiles[i] = s.charCodeAt(i) - 48;
    this.version++;
    return true;
  };
})(typeof window !== 'undefined' ? window : globalThis);
