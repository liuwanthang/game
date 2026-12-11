// Sinh map (nền, vật trang trí, NPC) và quái.

const TILE = 32;

interface Theme { base: string; alt: string; detail: string; grid?: string; tall: string[]; flat: string[]; tallN: number; flatN: number; }
const THEMES: Record<string, Theme> = {
  town: { base: '#8c8270', alt: '#a39882', detail: '#6e6556', grid: 'rgba(0,0,0,.18)', tall: ['lamp'], flat: ['pebble'], tallN: 0, flatN: 120 },
  grass: { base: '#4c7c36', alt: '#5f9444', detail: '#3a6428', tall: ['tree', 'bush'], flat: ['flower', 'tuft', 'tuft'], tallN: 70, flatN: 900 },
  forest: { base: '#2e5226', alt: '#3a6630', detail: '#1f3a1a', tall: ['pine', 'pine', 'tree'], flat: ['tuft', 'mushroom'], tallN: 150, flatN: 700 },
  dungeon: { base: '#3b3742', alt: '#46424e', detail: '#2a2730', grid: 'rgba(0,0,0,.35)', tall: ['pillar', 'torch'], flat: ['bones', 'crack'], tallN: 60, flatN: 260 },
  desert: { base: '#b9743e', alt: '#c98a50', detail: '#9a5a2a', tall: ['cactus', 'rock'], flat: ['pebble', 'ripple'], tallN: 60, flatN: 500 },
  ice: { base: '#c6dbea', alt: '#dcebf5', detail: '#9dbcd2', tall: ['crystal', 'snowpine'], flat: ['snow', 'crack'], tallN: 70, flatN: 500 },
  swamp: { base: '#3d4a2c', alt: '#4a5634', detail: '#2a3420', tall: ['deadtree', 'bigshroom'], flat: ['pool', 'tuft'], tallN: 70, flatN: 380 },
  volcano: { base: '#3a2523', alt: '#47302c', detail: '#241616', tall: ['rock', 'vent'], flat: ['lava', 'crack', 'crack'], tallN: 60, flatN: 300 },
  rift: { base: '#241a34', alt: '#33264a', detail: '#160f22', grid: 'rgba(180,120,255,.12)', tall: ['crystal', 'pillar'], flat: ['star', 'crack'], tallN: 26, flatN: 260 },
  heaven: { base: '#e6dec4', alt: '#f2ecd8', detail: '#cfc4a0', grid: 'rgba(160,140,90,.18)', tall: ['pillar', 'cloud'], flat: ['star', 'pebble'], tallN: 50, flatN: 300 },
};

const groundCache: Record<string, { ground: HTMLCanvasElement; decos: Deco[] }> = {};

function buildGround(def: MapDef): { ground: HTMLCanvasElement; decos: Deco[] } {
  if (groundCache[def.id]) return groundCache[def.id];
  const th = THEMES[def.theme];
  const n = def.size, w = n * TILE;
  const rng = seededRng(hashStr(def.id));
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = w;
  const g = cv.getContext('2d');
  g.fillStyle = th.base;
  g.fillRect(0, 0, w, w);
  // biến thiên màu theo ô
  for (let ty = 0; ty < n; ty++) for (let tx = 0; tx < n; tx++) {
    const v = rng();
    if (v < 0.35) { g.fillStyle = th.alt; g.globalAlpha = 0.25 + rng() * 0.3; g.fillRect(tx * TILE, ty * TILE, TILE, TILE); }
    else if (v > 0.85) { g.fillStyle = th.detail; g.globalAlpha = 0.15 + rng() * 0.2; g.fillRect(tx * TILE, ty * TILE, TILE, TILE); }
  }
  g.globalAlpha = 1;
  // mảng màu lớn
  for (let i = 0; i < n * 1.2; i++) {
    const x = rng() * w, y = rng() * w, r = 40 + rng() * 140;
    g.fillStyle = rng() < 0.5 ? th.alt : th.detail;
    g.globalAlpha = 0.12;
    g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rng() * 0.5), rng() * 3, 0, TAU); g.fill();
  }
  g.globalAlpha = 1;
  if (th.grid) {
    g.strokeStyle = th.grid; g.lineWidth = 1;
    for (let i = 0; i <= n; i++) {
      g.beginPath(); g.moveTo(i * TILE, 0); g.lineTo(i * TILE, w); g.stroke();
      g.beginPath(); g.moveTo(0, i * TILE); g.lineTo(w, i * TILE); g.stroke();
    }
  }
  // trang trí phẳng
  for (let i = 0; i < th.flatN * (n / 64) * (n / 64); i++) {
    const x = rng() * w, y = rng() * w, k = th.flat[Math.floor(rng() * th.flat.length)];
    drawFlatDeco(g, k, x, y, rng);
  }
  if (def.id === 'town') drawTownGround(g, w);
  // viền map
  const grd = g.createLinearGradient(0, 0, 0, 60);
  g.fillStyle = 'rgba(0,0,0,.45)';
  g.fillRect(0, 0, w, 24); g.fillRect(0, w - 24, w, 24); g.fillRect(0, 0, 24, w); g.fillRect(w - 24, 0, 24, w);
  void grd;

  const decos: Deco[] = [];
  const entry = mapEntry(def);
  for (let i = 0; i < th.tallN; i++) {
    const x = 50 + rng() * (w - 100), y = 50 + rng() * (w - 100);
    if (dist(x, y, entry.x, entry.y) < 140) continue;
    if (def.id === 'rift' && dist(x, y, w / 2, w / 2) < 420) continue;
    decos.push({ x, y, kind: th.tall[Math.floor(rng() * th.tall.length)], s: 0.8 + rng() * 0.5 });
  }
  if (def.id === 'town') decos.push(...townDecos());
  const res = { ground: cv, decos };
  groundCache[def.id] = res;
  return res;
}

function drawFlatDeco(g: CanvasRenderingContext2D, k: string, x: number, y: number, rng: () => number) {
  switch (k) {
    case 'flower': {
      const c = ['#ffd84a', '#ff7ab0', '#ffffff', '#a07aff'][Math.floor(rng() * 4)];
      g.fillStyle = c;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(x + Math.cos(i * 1.57) * 2.5, y + Math.sin(i * 1.57) * 2.5, 2, 0, TAU); g.fill(); }
      break;
    }
    case 'tuft':
      g.strokeStyle = 'rgba(20,40,10,.5)'; g.lineWidth = 1.5;
      for (let i = -1; i <= 1; i++) { g.beginPath(); g.moveTo(x + i * 3, y); g.lineTo(x + i * 5, y - 7); g.stroke(); }
      break;
    case 'mushroom':
      g.fillStyle = '#d8c8b0'; g.fillRect(x - 1, y - 3, 2, 4);
      g.fillStyle = '#c84a3a'; g.beginPath(); g.arc(x, y - 3, 4, Math.PI, 0); g.fill();
      break;
    case 'pebble':
      g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(x, y, 3 + rng() * 3, 2 + rng() * 2, 0, 0, TAU); g.fill();
      break;
    case 'ripple':
      g.strokeStyle = 'rgba(120,60,20,.35)'; g.lineWidth = 2;
      g.beginPath(); g.arc(x, y + 20, 22, -2.2, -0.9); g.stroke();
      break;
    case 'bones':
      g.strokeStyle = 'rgba(230,225,205,.6)'; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(x - 6, y - 3); g.lineTo(x + 6, y + 3); g.moveTo(x - 6, y + 3); g.lineTo(x + 6, y - 3); g.stroke();
      break;
    case 'crack':
      g.strokeStyle = 'rgba(0,0,0,.3)'; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + 8, y + 4); g.lineTo(x + 12, y - 3); g.lineTo(x + 20, y + 2); g.stroke();
      break;
    case 'snow':
      g.fillStyle = 'rgba(255,255,255,.7)'; g.beginPath(); g.ellipse(x, y, 8 + rng() * 10, 4 + rng() * 4, 0, 0, TAU); g.fill();
      break;
    case 'pool':
      g.fillStyle = 'rgba(40,60,30,.8)'; g.beginPath(); g.ellipse(x, y, 20 + rng() * 30, 10 + rng() * 14, 0, 0, TAU); g.fill();
      g.fillStyle = 'rgba(140,80,180,.25)'; g.beginPath(); g.ellipse(x, y, 12, 6, 0, 0, TAU); g.fill();
      break;
    case 'lava': {
      const r = 14 + rng() * 26;
      const rg = g.createRadialGradient(x, y, 2, x, y, r * 1.6);
      rg.addColorStop(0, 'rgba(255,200,60,.9)'); rg.addColorStop(0.5, 'rgba(255,80,20,.7)'); rg.addColorStop(1, 'rgba(255,60,0,0)');
      g.fillStyle = rg; g.beginPath(); g.ellipse(x, y, r * 1.6, r, 0, 0, TAU); g.fill();
      break;
    }
    case 'star':
      g.fillStyle = 'rgba(255,230,140,.6)'; g.beginPath(); g.arc(x, y, 1.6, 0, TAU); g.fill();
      break;
  }
}

function drawTownGround(g: CanvasRenderingContext2D, w: number) {
  // quảng trường và đường đi
  g.fillStyle = 'rgba(200,190,160,.35)';
  g.beginPath(); g.arc(w / 2, w / 2 + 60, 150, 0, TAU); g.fill();
  g.fillStyle = 'rgba(70,110,50,.6)';
  g.fillRect(0, 0, w, 90); g.fillRect(0, 0, 70, w); g.fillRect(w - 70, 0, 70, w); g.fillRect(0, w - 70, w, 70);
}
function townDecos(): Deco[] {
  return [
    { x: 300, y: 270, kind: 'house', s: 1, c: '#8a4a3a' },
    { x: 660, y: 270, kind: 'house', s: 1, c: '#3a5a8a' },
    { x: 480, y: 540, kind: 'fountain', s: 1 },
    { x: 380, y: 640, kind: 'lamp', s: 1 }, { x: 580, y: 640, kind: 'lamp', s: 1 },
    { x: 200, y: 520, kind: 'tree', s: 1.1 }, { x: 760, y: 520, kind: 'tree', s: 1.1 },
    { x: 150, y: 760, kind: 'tree', s: 1 }, { x: 810, y: 760, kind: 'tree', s: 1 },
  ];
}
function townNpcs(): Npc[] {
  return [
    { id: 'shop', name: 'Cửa hàng', x: 300, y: 345, color: '#e0a040', open: 'shop' },
    { id: 'smith', name: 'Thợ rèn', x: 660, y: 345, color: '#a0a0b8', open: 'smith' },
    { id: 'portal', name: 'Cổng dịch chuyển', x: 480, y: 800, color: '#8a5aff', open: 'maps' },
  ];
}

function mapEntry(def: MapDef): { x: number; y: number } {
  const w = def.size * TILE;
  if (def.id === 'town') return { x: 480, y: 660 };
  if (def.id === 'rift') return { x: w / 2, y: w / 2 + 120 };
  return { x: 170, y: w - 170 };
}

// ---------- Quái ----------
function newMon(def: MonDef, x: number, y: number, elite: boolean, boss: boolean): Mon {
  const L = def.lvl;
  const hp = Math.floor(monHp(L) * (elite ? 5 : 1) * (boss ? 20 : 1));
  return {
    id: G.nextId++, def, lvl: L, x, y, hp, maxHp: hp,
    atk: Math.floor(monAtk(L) * (elite ? 2 : 1) * (boss ? 1.8 : 1)), defn: monDef(L) * (boss ? 1.3 : 1),
    speed: (def.speed || 70) * (boss ? 0.9 : 1), sx: x, sy: y, tx: x, ty: y, state: 'idle', atkCd: rand(0.5, 1.5),
    elite, boss, respawnAt: 0, hit: 0, facing: 1, anim: Math.random() * 10, deadT: 0, aggro: false,
    skillCd: 5, size: def.size * (elite ? 1.3 : 1),
  };
}

function spawnMapMonsters(def: MapDef) {
  G.mons = [];
  if (!def.mons.length) return;
  const w = def.size * TILE;
  const rng = seededRng(hashStr(def.id + '-spawn'));
  const entry = mapEntry(def);
  const maxD = dist(entry.x, entry.y, w - 150, 150);
  // nhóm đầu tiên đặt gần điểm vào map để có quái đánh ngay
  const groups: { x: number; y: number }[] = [{ x: entry.x + 230, y: entry.y - 150 }];
  let guard = 0;
  while (groups.length < 16 && guard++ < 3000) {
    const x = 140 + rng() * (w - 280), y = 140 + rng() * (w - 280);
    if (dist(x, y, entry.x, entry.y) < 220) continue;
    if (groups.some((g) => dist(g.x, g.y, x, y) < 210)) continue;
    if (dist(x, y, w - 260, 260) < 240) continue;
    groups.push({ x, y });
  }
  const nT = def.mons.length;
  for (const gp of groups) {
    const d = dist(gp.x, gp.y, entry.x, entry.y) / maxD;
    const ti = clamp(Math.floor(d * nT * 1.05), 0, nT - 1);
    const md = def.mons[ti];
    const count = 3 + Math.floor(rng() * 3);
    for (let i = 0; i < count; i++) {
      const a = rng() * TAU, r = 20 + rng() * 70;
      G.mons.push(newMon(md, gp.x + Math.cos(a) * r, gp.y + Math.sin(a) * r, rng() < 0.06, false));
    }
  }
  if (def.boss) {
    const b = newMon(def.boss, w - 260, 260, false, true);
    const saved = G.player.bossTimers?.[def.id];
    if (saved && saved > Date.now()) { b.state = 'dead'; b.hp = 0; b.respawnAt = G.time + (saved - Date.now()) / 1000; b.deadT = 99; }
    G.mons.push(b);
  }
}

function respawnMon(m: Mon) {
  const fresh = newMon(m.def, m.sx, m.sy, m.boss ? false : chance(0.06), m.boss);
  Object.assign(m, fresh, { id: G.nextId++ });
}

function enterMap(id: string, x?: number, y?: number) {
  const def = mapById(id);
  if (id !== 'rift') onLeaveRift();
  const { ground, decos } = buildGround(def);
  const w = def.size * TILE;
  const entry = mapEntry(def);
  G.map = { def, w, h: w, ground, decos, npcs: def.id === 'town' ? townNpcs() : [], entryX: entry.x, entryY: entry.y, bossTimer: 0 };
  G.projs = []; G.fx = []; G.drops = []; G.teles = []; G.texts = [];
  const p = G.player;
  p.mapId = id;
  p.x = x ?? entry.x; p.y = y ?? entry.y;
  G.input.moveTo = null; G.input.targetId = 0;
  spawnMapMonsters(def);
  G.fx.push({ kind: 'teleport', x: p.x, y: p.y, t: 0, life: 0.8, color: '#b48aff' });
  onMapChanged();
  saveSoon();
}
