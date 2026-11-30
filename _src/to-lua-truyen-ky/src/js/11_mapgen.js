// ===== Sinh bản đồ (có seed, luôn giống nhau mỗi lần vào) =====
G.buildZone = function (zi) {
  const Z = G.ZONES[zi];
  const B = G.BIOMES[Z.biome];
  const rng = G.seeded(Z.seed);
  const W = Z.w, H = Z.h;
  const m = { zi, Z, w: W, h: H, props: [], obstacles: [], portals: [], npcs: [], spawns: [], ponds: [] };
  const amp = Z.town ? 0 : 140, ph = rng() * 6.28, per = 380 + rng() * 200;
  m.roadY = (x) => H / 2 + amp * Math.sin(x / per + ph) * Math.min(1, Math.min(x, W - x) / 300);

  // Cổng
  const hasLeft = zi < G.ZONES.length - 1, hasRight = zi > 0;
  if (hasLeft) m.portals.push({ x: 36, y: m.roadY(36), to: zi + 1, side: 'L' });
  if (hasRight) m.portals.push({ x: W - 36, y: m.roadY(W - 36), to: zi - 1, side: 'R' });

  // Canvas nền
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
  const c = cv.getContext('2d');
  c.fillStyle = B.ground; c.fillRect(0, 0, W, H);
  // Mảng màu
  for (let i = 0; i < (W * H) / 9000; i++) {
    const x = rng() * W, y = rng() * H, r = 20 + rng() * 70;
    c.globalAlpha = 0.25 + rng() * 0.3; c.fillStyle = rng() < 0.6 ? B.ground2 : G.shade(B.ground, -0.08);
    c.beginPath(); c.ellipse(x, y, r, r * (0.5 + rng() * 0.5), rng() * 3, 0, 6.29); c.fill();
  }
  c.globalAlpha = 1;
  // Chi tiết nhỏ (cỏ, cát, tuyết)
  for (let i = 0; i < (W * H) / 900; i++) {
    const x = rng() * W, y = rng() * H;
    c.strokeStyle = G.shade(B.ground, rng() < 0.5 ? -0.18 : 0.15); c.lineWidth = 1;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + (rng() - 0.5) * 4, y - 3 - rng() * 4); c.stroke();
  }

  const nearRoad = (x, y, d) => Math.abs(y - m.roadY(x)) < d;
  const nearPortal = (x, y, d) => m.portals.some((p) => G.dist2(x, y, p.x, p.y) < d);

  if (Z.town) {
    G.buildTown(m, c, B, rng);
  } else {
    // Đường
    c.lineCap = 'round';
    c.strokeStyle = G.shade(B.road, -0.15); c.lineWidth = 78; G.strokeRoad(c, m, W);
    c.strokeStyle = B.road; c.lineWidth = 66; G.strokeRoad(c, m, W);
    for (let i = 0; i < W / 14; i++) { // vệt bánh xe
      const x = rng() * W, y = m.roadY(x) + (rng() < 0.5 ? -14 : 14);
      c.fillStyle = G.shade(B.road, -0.1); c.fillRect(x, y, 6 + rng() * 10, 2);
    }
    // Ao hồ (vùng sông)
    if (Z.biome === 'river') {
      for (let i = 0; i < 9; i++) {
        let x, y, tries = 0;
        do { x = 300 + rng() * (W - 600); y = 150 + rng() * (H - 300); tries++; } while ((nearRoad(x, y, 220)) && tries < 30);
        const r = 70 + rng() * 60;
        m.ponds.push({ x, y, r });
        c.fillStyle = '#2f7f9a'; c.beginPath(); c.ellipse(x, y, r * 1.3, r, 0, 0, 6.29); c.fill();
        c.fillStyle = '#4aa0bc'; c.beginPath(); c.ellipse(x - 8, y - 6, r * 1.05, r * 0.72, 0, 0, 6.29); c.fill();
        c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2;
        for (let k = 0; k < 4; k++) { c.beginPath(); c.ellipse(x + (rng() - 0.5) * r, y + (rng() - 0.5) * r * 0.6, 14, 4, 0, 0, 6.29); c.stroke(); }
        m.obstacles.push({ x, y, r: r * 1.05, rx: 1.25 });
      }
    }
    // Ruộng lúa (phẳng)
    if (Z.biome === 'field') {
      for (let i = 0; i < 14; i++) {
        const x = rng() * W, y = rng() * H;
        if (nearRoad(x, y, 170) || nearPortal(x, y, 250)) continue;
        const w = 120 + rng() * 120, h = 80 + rng() * 80;
        c.fillStyle = '#5c8a3a'; c.fillRect(x, y, w, h);
        c.strokeStyle = '#8ab858'; c.lineWidth = 2;
        for (let yy = y + 8; yy < y + h; yy += 10) { c.beginPath(); c.moveTo(x + 4, yy); c.lineTo(x + w - 4, yy); c.stroke(); }
        c.strokeStyle = '#6a5a3a'; c.lineWidth = 3; c.strokeRect(x, y, w, h);
      }
    }
    // Đồi cát (phẳng)
    if (Z.biome === 'desert' || Z.biome === 'dune') {
      for (let i = 0; i < 40; i++) {
        const x = rng() * W, y = rng() * H, r = 60 + rng() * 120;
        c.fillStyle = 'rgba(255,240,200,0.28)'; c.beginPath(); c.ellipse(x, y, r, r * 0.35, 0, Math.PI, 0); c.fill();
        c.fillStyle = 'rgba(120,80,30,0.12)'; c.beginPath(); c.ellipse(x, y, r, r * 0.35, 0, 0, Math.PI); c.fill();
      }
    }
    // Xương, vết (phẳng)
    for (let i = 0; i < 30; i++) {
      if (!B.deco.includes('bones')) break;
      const x = rng() * W, y = rng() * H;
      c.strokeStyle = 'rgba(240,235,220,0.8)'; c.lineWidth = 3;
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + 10, y + 3); c.moveTo(x + 4, y - 4); c.lineTo(x + 6, y + 7); c.stroke();
    }

    // Khu boss
    if (Z.boss) {
      m.bossSpot = { x: W * 0.16, y: m.roadY(W * 0.16) + (rng() < 0.5 ? -330 : 330) };
      m.bossSpot.y = G.clamp(m.bossSpot.y, 220, H - 220);
      c.fillStyle = 'rgba(90,20,20,0.18)'; c.beginPath(); c.arc(m.bossSpot.x, m.bossSpot.y, 200, 0, 6.29); c.fill();
      c.strokeStyle = 'rgba(160,30,30,0.5)'; c.lineWidth = 4; c.setLineDash([16, 12]);
      c.beginPath(); c.arc(m.bossSpot.x, m.bossSpot.y, 200, 0, 6.29); c.stroke(); c.setLineDash([]);
    }
    // Sào huyệt đạo tặc
    if (Z.hideout) {
      m.hideout = { x: W * 0.45, y: H - 170 };
      c.fillStyle = 'rgba(30,20,10,0.25)'; c.beginPath(); c.arc(m.hideout.x, m.hideout.y, 120, 0, 6.29); c.fill();
      m.props.push({ k: 'tent', x: m.hideout.x - 70, y: m.hideout.y - 30, s: 1.2, dark: true });
      m.props.push({ k: 'tent', x: m.hideout.x + 75, y: m.hideout.y - 20, s: 1.0, dark: true });
      m.props.push({ k: 'banner', x: m.hideout.x + 10, y: m.hideout.y - 70, s: 1.1, col: '#222' });
      m.obstacles.push({ x: m.hideout.x - 70, y: m.hideout.y - 30, r: 34 }, { x: m.hideout.x + 75, y: m.hideout.y - 20, r: 30 });
      m.npcs.push({ id: 'hideout', name: 'Sào huyệt Lục Lâm', role: 'hideout', x: m.hideout.x, y: m.hideout.y + 20, c: '#1a1a1a' });
    }

    // Cụm quái
    const clusters = Math.round((W * H) / 190000);
    for (let i = 0; i < clusters * 4 && m.spawns.length < clusters; i++) {
      const x = 180 + rng() * (W - 360), y = 120 + rng() * (H - 240);
      if (nearRoad(x, y, 110) || nearPortal(x, y, 380)) continue;
      if (m.bossSpot && G.dist2(x, y, m.bossSpot.x, m.bossSpot.y) < 320) continue;
      if (m.hideout && G.dist2(x, y, m.hideout.x, m.hideout.y) < 300) continue;
      if (m.ponds.some((p) => G.dist2(x, y, p.x, p.y) < p.r * 1.4 + 40)) continue;
      if (m.spawns.some((s) => G.dist2(x, y, s.x, s.y) < 190)) continue;
      const prog = 1 - x / W; // 0 = phía Đông (vào trước), 1 = phía Tây
      const ti = G.clamp(Math.floor(prog * 3 + (rng() - 0.5) * 0.6), 0, 2);
      m.spawns.push({ x, y, mon: Z.mobs[ti], prog, n: 3 + Math.floor(rng() * 3) });
    }

    // Đồ trang trí cao (có va chạm)
    const nProps = Math.round((W * H) / 26000);
    for (let i = 0; i < nProps; i++) {
      const x = rng() * W, y = rng() * H;
      if (nearRoad(x, y, 70) || nearPortal(x, y, 160)) continue;
      if (m.spawns.some((s) => G.dist2(x, y, s.x, s.y) < 85)) continue;
      if (m.bossSpot && G.dist2(x, y, m.bossSpot.x, m.bossSpot.y) < 230) continue;
      if (m.hideout && G.dist2(x, y, m.hideout.x, m.hideout.y) < 150) continue;
      if (m.ponds.some((p) => G.dist2(x, y, p.x, p.y) < p.r * 1.4 + 20)) continue;
      const k = B.deco[Math.floor(rng() * B.deco.length)];
      if (k === 'paddy' || k === 'bones' || k === 'dune' || k === 'pond') continue;
      const s = 0.8 + rng() * 0.5;
      const p = { k, x, y, s, v: rng() };
      m.props.push(p);
      const solid = { tree: 16, pine: 15, bamboo: 9, deadtree: 10, tent: 32, banner: 6, pillar: 16, wallruin: 30, cactus: 11, rock: 15, icerock: 16, jade: 14, bush: 0, shrub: 0, reed: 0, fence: 0 }[k];
      if (solid) m.obstacles.push({ x, y, r: solid * s });
    }
  }
  if (B.tint) { c.fillStyle = B.tint; c.fillRect(0, 0, W, H); }
  // Cổng dịch chuyển vẽ lên nền
  for (const p of m.portals) {
    const g = c.createRadialGradient(p.x, p.y, 4, p.x, p.y, 60);
    g.addColorStop(0, 'rgba(255,240,180,0.7)'); g.addColorStop(1, 'rgba(255,240,180,0)');
    c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, 60, 0, 6.29); c.fill();
  }
  m.canvas = cv;
  m.props.sort((a, b) => a.y - b.y);
  return m;
};

G.strokeRoad = function (c, m, W) {
  c.beginPath(); c.moveTo(0, m.roadY(0));
  for (let x = 0; x <= W; x += 20) c.lineTo(x, m.roadY(x));
  c.stroke();
};

G.buildTown = function (m, c, B, rng) {
  const W = m.w, H = m.h;
  // Đường chính và quảng trường
  c.fillStyle = B.road; c.fillRect(0, H / 2 - 40, W, 80);
  c.fillRect(W / 2 - 40, 120, 80, H - 240);
  c.beginPath(); c.ellipse(W / 2, H * 0.52, 300, 200, 0, 0, 6.29); c.fill();
  // Lát đá
  c.strokeStyle = G.shade(B.road, -0.12); c.lineWidth = 1;
  for (let x = 0; x < W; x += 24) for (let y = H / 2 - 40; y < H / 2 + 40; y += 24) c.strokeRect(x + ((y / 24) % 2) * 12, y, 24, 24);
  // Tường thành
  c.fillStyle = G.shade(B.wall, -0.25);
  c.fillRect(0, 0, W, 34); c.fillRect(0, H - 34, W, 34);
  for (let x = 0; x < W; x += 28) { c.fillStyle = G.shade(B.wall, -0.1); c.fillRect(x, 22, 18, 12); c.fillRect(x, H - 34, 18, 12); }
  m.obstacles.push({ rect: true, x: 0, y: 0, w: W, h: 40 }, { rect: true, x: 0, y: H - 40, w: W, h: 40 });
  // Nhà
  const houses = [
    [0.12, 0.16], [0.36, 0.14], [0.62, 0.14], [0.86, 0.16],
    [0.1, 0.84], [0.34, 0.86], [0.64, 0.86], [0.88, 0.84],
  ];
  for (const [hx, hy] of houses) {
    const w = 160 + rng() * 40, h = 90, x = hx * W - w / 2, y = hy * H - h / 2;
    m.props.push({ k: 'house', x: x + w / 2, y: y + h, w, h, roof: B.roof, wall: B.wall });
    m.obstacles.push({ rect: true, x, y, w, h });
  }
  // Cây và đèn lồng
  for (let i = 0; i < 10; i++) {
    const x = 80 + rng() * (W - 160), y = 160 + rng() * (H - 320);
    if (Math.abs(y - H / 2) < 110 || Math.abs(x - W / 2) < 340) continue;
    m.props.push({ k: m.Z.id === 'khotan' ? 'tree' : m.Z.id === 'dunhuang' ? 'cactus' : 'tree', x, y, s: 1, v: rng() });
    m.obstacles.push({ x, y, r: 14 });
  }
  m.props.push({ k: 'lantern', x: W / 2 - 330, y: H / 2 - 60, s: 1 }, { k: 'lantern', x: W / 2 + 330, y: H / 2 - 60, s: 1 });
  m.props.push({ k: 'well', x: W / 2, y: H * 0.55, s: 1 });
  m.obstacles.push({ x: W / 2, y: H * 0.55, r: 26 });
  // NPC
  for (const n of G.TOWN_NPCS[m.Z.id]) m.npcs.push(Object.assign({}, n, { x: n.x * W, y: n.y * H }));
};

// ---- Vẽ đồ trang trí cao
G.drawProp = function (c, p) {
  const s = p.s || 1, x = p.x, y = p.y;
  c.save();
  // bóng
  if (p.k !== 'house') { c.fillStyle = 'rgba(0,0,0,0.18)'; c.beginPath(); c.ellipse(x, y, 18 * s, 6 * s, 0, 0, 6.29); c.fill(); }
  switch (p.k) {
    case 'tree': {
      c.fillStyle = '#5a3a22'; c.fillRect(x - 4 * s, y - 26 * s, 8 * s, 26 * s);
      const g = p.v > 0.5 ? '#3e7a32' : '#4f8a38';
      c.fillStyle = G.shade(g, -0.2); c.beginPath(); c.arc(x, y - 40 * s, 24 * s, 0, 6.29); c.fill();
      c.fillStyle = g; c.beginPath(); c.arc(x - 6 * s, y - 46 * s, 18 * s, 0, 6.29); c.arc(x + 9 * s, y - 40 * s, 15 * s, 0, 6.29); c.fill();
      c.fillStyle = G.shade(g, 0.2); c.beginPath(); c.arc(x - 9 * s, y - 52 * s, 8 * s, 0, 6.29); c.fill();
      break;
    }
    case 'pine': {
      c.fillStyle = '#4a3020'; c.fillRect(x - 3 * s, y - 14 * s, 6 * s, 14 * s);
      for (let i = 0; i < 3; i++) {
        const yy = y - 14 * s - i * 16 * s, ww = (22 - i * 5) * s;
        c.fillStyle = i % 2 ? '#2d5a4a' : '#356a55';
        c.beginPath(); c.moveTo(x - ww, yy); c.lineTo(x + ww, yy); c.lineTo(x, yy - 26 * s); c.fill();
        c.fillStyle = '#f4f8fb'; c.beginPath(); c.moveTo(x - ww * 0.5, yy - 13 * s); c.lineTo(x + ww * 0.3, yy - 15 * s); c.lineTo(x, yy - 26 * s); c.fill();
      }
      break;
    }
    case 'bamboo': {
      for (let i = -1; i <= 1; i++) {
        const bx = x + i * 7 * s, h = (50 + ((p.v * 100 + i * 13) % 25)) * s;
        c.fillStyle = i ? '#6aa84a' : '#7cbc58'; c.fillRect(bx - 2.5 * s, y - h, 5 * s, h);
        c.fillStyle = '#4a7a32'; for (let k = 10; k < h; k += 12 * s) c.fillRect(bx - 3 * s, y - k, 6 * s, 2);
        c.fillStyle = '#8cc86a'; c.beginPath(); c.ellipse(bx + 6 * s, y - h + 4, 8 * s, 2.5 * s, -0.5, 0, 6.29); c.fill();
      }
      break;
    }
    case 'deadtree': {
      c.strokeStyle = '#5a4630'; c.lineWidth = 5 * s; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 40 * s); c.lineTo(x - 14 * s, y - 56 * s);
      c.moveTo(x, y - 30 * s); c.lineTo(x + 16 * s, y - 46 * s); c.moveTo(x, y - 40 * s); c.lineTo(x + 4 * s, y - 60 * s); c.stroke();
      break;
    }
    case 'tent': {
      const col = p.dark ? '#3a2a22' : '#8a6a4a';
      c.fillStyle = col; c.beginPath(); c.moveTo(x - 34 * s, y); c.lineTo(x, y - 44 * s); c.lineTo(x + 34 * s, y); c.fill();
      c.fillStyle = G.shade(col, -0.3); c.beginPath(); c.moveTo(x - 8 * s, y); c.lineTo(x, y - 24 * s); c.lineTo(x + 8 * s, y); c.fill();
      c.strokeStyle = G.shade(col, 0.2); c.lineWidth = 2; c.beginPath(); c.moveTo(x, y - 44 * s); c.lineTo(x, y - 52 * s); c.stroke();
      break;
    }
    case 'banner': {
      c.fillStyle = '#4a3a2a'; c.fillRect(x - 2, y - 60 * s, 4, 60 * s);
      c.fillStyle = p.col || '#7a1a1a'; c.beginPath(); c.moveTo(x + 2, y - 58 * s); c.lineTo(x + 24 * s, y - 52 * s); c.lineTo(x + 2, y - 36 * s); c.fill();
      break;
    }
    case 'pillar': {
      c.fillStyle = '#a89878'; c.fillRect(x - 12 * s, y - 52 * s, 24 * s, 52 * s);
      c.fillStyle = '#c4b490'; c.fillRect(x - 15 * s, y - 58 * s, 30 * s, 8 * s);
      c.fillStyle = '#8a7a5a'; c.fillRect(x + 4 * s, y - 50 * s, 3, 48 * s);
      if (p.v > 0.5) { c.fillStyle = '#b8a888'; c.fillRect(x - 18 * s, y - 6 * s, 10 * s, 6 * s); }
      break;
    }
    case 'wallruin': {
      c.fillStyle = '#a08a68'; c.fillRect(x - 36 * s, y - 30 * s, 72 * s, 30 * s);
      c.fillStyle = '#b8a07c'; c.fillRect(x - 36 * s, y - 34 * s, 50 * s, 6 * s);
      c.strokeStyle = '#8a7454'; c.lineWidth = 1;
      for (let i = 0; i < 4; i++) c.strokeRect(x - 36 * s + i * 18 * s, y - 30 * s + (i % 2) * 10 * s, 18 * s, 10 * s);
      break;
    }
    case 'cactus': {
      c.fillStyle = '#5a9a4a'; c.fillRect(x - 5 * s, y - 40 * s, 10 * s, 40 * s);
      c.fillRect(x - 15 * s, y - 28 * s, 6 * s, 14 * s); c.fillRect(x - 15 * s, y - 18 * s, 12 * s, 5 * s);
      c.fillRect(x + 9 * s, y - 34 * s, 6 * s, 16 * s); c.fillRect(x + 4 * s, y - 22 * s, 11 * s, 5 * s);
      c.fillStyle = '#7ab868'; c.fillRect(x - 2 * s, y - 38 * s, 3 * s, 36 * s);
      break;
    }
    case 'rock': case 'icerock': case 'jade': {
      const col = p.k === 'icerock' ? '#b8d4e8' : p.k === 'jade' ? '#58c89a' : '#8a8478';
      c.fillStyle = G.shade(col, -0.25); c.beginPath(); c.ellipse(x, y - 8 * s, 18 * s, 12 * s, 0, 0, 6.29); c.fill();
      c.fillStyle = col; c.beginPath(); c.ellipse(x - 3 * s, y - 11 * s, 14 * s, 9 * s, 0, 0, 6.29); c.fill();
      c.fillStyle = G.shade(col, 0.3); c.beginPath(); c.ellipse(x - 7 * s, y - 15 * s, 5 * s, 3 * s, 0, 0, 6.29); c.fill();
      break;
    }
    case 'bush': case 'shrub': {
      const col = p.k === 'shrub' ? '#8a8a48' : '#4a8a3a';
      c.fillStyle = G.shade(col, -0.15); c.beginPath(); c.arc(x - 8 * s, y - 8 * s, 10 * s, 0, 6.29); c.arc(x + 8 * s, y - 8 * s, 10 * s, 0, 6.29); c.fill();
      c.fillStyle = col; c.beginPath(); c.arc(x, y - 13 * s, 11 * s, 0, 6.29); c.fill();
      break;
    }
    case 'reed': {
      c.strokeStyle = '#7a9a4a'; c.lineWidth = 2;
      for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(x + i * 3, y); c.lineTo(x + i * 5, y - 26 * s); c.stroke(); }
      c.fillStyle = '#8a6a3a'; c.fillRect(x - 1, y - 30 * s, 3, 8);
      break;
    }
    case 'fence': {
      c.fillStyle = '#7a5a3a';
      for (let i = -2; i <= 2; i++) c.fillRect(x + i * 10 - 2, y - 20, 4, 20);
      c.fillRect(x - 24, y - 16, 48, 3); c.fillRect(x - 24, y - 8, 48, 3);
      break;
    }
    case 'house': {
      const w = p.w, h = p.h, x0 = x - w / 2, y0 = y - h;
      c.fillStyle = 'rgba(0,0,0,0.2)'; c.fillRect(x0 + 6, y - 6, w, 12);
      c.fillStyle = p.wall; c.fillRect(x0, y0 + 26, w, h - 26);
      c.fillStyle = '#5a3a22'; for (let i = 0; i < 4; i++) c.fillRect(x0 + 8 + i * (w - 20) / 3, y0 + 26, 5, h - 26);
      c.fillStyle = '#3a2618'; c.fillRect(x - 13, y - 34, 26, 34);
      c.fillStyle = p.roof; c.beginPath(); c.moveTo(x0 - 16, y0 + 32); c.quadraticCurveTo(x0, y0 + 10, x0 + 20, y0 - 2);
      c.lineTo(x0 + w - 20, y0 - 2); c.quadraticCurveTo(x0 + w, y0 + 10, x0 + w + 16, y0 + 32); c.closePath(); c.fill();
      c.fillStyle = G.shade(p.roof, -0.3); c.fillRect(x0 + 20, y0 - 6, w - 40, 6);
      c.strokeStyle = G.shade(p.roof, 0.15); c.lineWidth = 1;
      for (let i = x0 + 6; i < x0 + w; i += 10) { c.beginPath(); c.moveTo(i, y0 + 2); c.lineTo(i - 4, y0 + 28); c.stroke(); }
      break;
    }
    case 'lantern': {
      c.fillStyle = '#4a3020'; c.fillRect(x - 2, y - 56, 4, 56);
      c.fillStyle = '#e03a2a'; c.beginPath(); c.ellipse(x, y - 60, 10, 13, 0, 0, 6.29); c.fill();
      c.fillStyle = 'rgba(255,200,80,0.25)'; c.beginPath(); c.arc(x, y - 60, 26, 0, 6.29); c.fill();
      break;
    }
    case 'well': {
      c.fillStyle = '#7a7268'; c.beginPath(); c.ellipse(x, y - 8, 26, 14, 0, 0, 6.29); c.fill();
      c.fillStyle = '#2a4a6a'; c.beginPath(); c.ellipse(x, y - 10, 18, 9, 0, 0, 6.29); c.fill();
      c.fillStyle = '#5a3a22'; c.fillRect(x - 24, y - 46, 4, 38); c.fillRect(x + 20, y - 46, 4, 38);
      c.fillStyle = '#8a3020'; c.beginPath(); c.moveTo(x - 32, y - 42); c.lineTo(x, y - 58); c.lineTo(x + 32, y - 42); c.fill();
      break;
    }
  }
  c.restore();
};
