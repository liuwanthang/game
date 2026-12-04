/* ==========================================================================
   levels.js — Thông tin màn, đường cong độ khó, sinh đợt quái
   Không dùng canvas/DOM nên chạy được bằng node để thử.
   ========================================================================== */
var PD = globalThis.PD;

/* ---------- Bộ số ngẫu nhiên có hạt giống (màn giống nhau mỗi lần chơi) ---------- */
PD.rng = function (seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/* ---------- Thông tin màn (chỉ số 0..29) ---------- */
PD.levelInfo = function (i) {
  const r = Math.floor(i / PD.LEVELS_PER_REGION);
  const k = i % PD.LEVELS_PER_REGION;
  const reg = PD.REGIONS[r];
  const isMini = k === 2, isBoss = k === 5;
  let name = reg.name + ' ' + (k + 1);
  if (isMini) name = 'Trùm phụ: ' + PD.BOSSES[reg.mini].name;
  if (isBoss) name = 'TRÙM: ' + PD.BOSSES[reg.boss].name;
  return { i, r, k, reg, isMini, isBoss, name, code: (r + 1) + '-' + (k + 1),
           bossId: isBoss ? reg.boss : isMini ? reg.mini : null };
};

/* ---------- Độ khó D: dễ ở 4 màn đầu, nhảy vọt từ màn 5 ---------- */
PD.difficulty = function (i, hero) {
  const CB = PD.CB;
  let d = i < CB.EASY_LEVELS
    ? CB.D_EASY_START + CB.D_EASY_STEP * i
    : CB.D_HARD_START + CB.D_HARD_STEP * (i - CB.EASY_LEVELS);
  if (hero) d = d * CB.HERO_D_MULT + CB.HERO_D_ADD;
  return Math.min(CB.D_MAX, d);
};

/* ---------- Hệ số máu quái theo màn ---------- */
PD.hpScale = function (i, hero) {
  const s = 1 + PD.CB.ENEMY_HP_GROWTH * i;
  return hero ? s * PD.CB.HERO_HP_MULT : s;
};

/* ---------- Chọn ngẫu nhiên theo trọng số ---------- */
function pickWeighted(rng, pool) {
  let sum = 0;
  for (const k in pool) sum += pool[k];
  let x = rng() * sum;
  for (const k in pool) { x -= pool[k]; if (x <= 0) return k; }
  return Object.keys(pool)[0];
}

/* ---------- Sinh 1 đợt quái ----------
   Trả về danh sách {type, delay, x, y, vx, vy, mv, ...}
   W, H: kích thước vùng chơi; D: độ khó */
PD.genWave = function (rng, pool, D, W, H, forceType) {
  const type = forceType || pickWeighted(rng, pool);
  const E = PD.ENEMIES[type];
  const form = E.forms[Math.floor(rng() * E.forms.length)] || 'single';
  const [c0, c1] = E.count;
  // Độ khó cao → đông quái hơn một chút
  let n = Math.round(c0 + (c1 - c0) * rng() + (c1 > 2 ? Math.min(2, D * 1.2) : 0));
  n = Math.max(1, n);
  const sp = (E.speed || 40) * (0.85 + 0.2 * D);
  const out = [];
  const margin = 30;
  const randX = () => margin + rng() * (W - margin * 2);
  switch (form) {
    case 'column': {
      const x = randX();
      for (let j = 0; j < n; j++) out.push({ delay: j * 0.45, x, y: -20, vx: 0, vy: sp });
      break;
    }
    case 'row': {
      for (let j = 0; j < n; j++) out.push({ delay: 0, x: margin + (W - margin * 2) * (n === 1 ? 0.5 : j / (n - 1)), y: -20, vx: 0, vy: sp });
      break;
    }
    case 'V': {
      const cx = W / 2 + (rng() - 0.5) * 80;
      for (let j = 0; j < n; j++) {
        const side = j % 2 ? 1 : -1, step = Math.ceil(j / 2);
        out.push({ delay: step * 0.18, x: Math.max(20, Math.min(W - 20, cx + side * step * 34)), y: -20, vx: 0, vy: sp });
      }
      break;
    }
    case 'sideL': case 'sideR': {
      const dir = form === 'sideL' ? 1 : -1;
      const y = 60 + rng() * H * 0.25;
      for (let j = 0; j < n; j++) out.push({ delay: j * 0.4, x: dir > 0 ? -20 : W + 20, y, vx: dir * sp * 1.5, vy: sp * 0.35, mv: 'sweep' });
      break;
    }
    case 'scatter': {
      for (let j = 0; j < n; j++) out.push({ delay: rng() * 2.5, x: randX(), y: -20, vx: (rng() - 0.5) * 30, vy: sp * (0.8 + rng() * 0.4) });
      break;
    }
    case 'ground': {
      // Tàu pháo / xe tăng dưới mặt đất, trôi theo nền
      for (let j = 0; j < n; j++) out.push({ delay: j * 0.9, x: 40 + rng() * (W - 80), y: -30, vx: 0, vy: PD.CB.SCROLL_SPEED });
      break;
    }
    default: { // single
      for (let j = 0; j < n; j++) out.push({ delay: j * 1.6, x: n === 1 ? W * (0.3 + rng() * 0.4) : (j % 2 ? W * 0.72 : W * 0.28), y: -30, vx: 0, vy: sp });
    }
  }
  for (const s of out) { s.type = type; if (!s.mv) s.mv = E.mv; s.yStop = 70 + rng() * H * 0.22; }
  return out;
};

/* ---------- Dựng kịch bản cả màn (chế độ chiến dịch) ---------- */
PD.buildLevel = function (i, hero, W, H) {
  const CB = PD.CB;
  const info = PD.levelInfo(i);
  const D = PD.difficulty(i, hero);
  const rng = PD.rng(1000 + i * 77 + (hero ? 5000 : 0));
  const nWaves = CB.WAVES_BASE + info.k + info.r + (info.isBoss ? -3 : info.isMini ? -2 : 0);
  const gap = D < 0.6 ? CB.WAVE_GAP_EASY : CB.WAVE_GAP_HARD + (CB.WAVE_GAP_EASY - CB.WAVE_GAP_HARD) * Math.max(0, 1 - (D - 0.6));
  const waves = [];
  let t = 2.0;
  for (let w = 0; w < nWaves; w++) {
    let force = null;
    // Hộp tiếp tế (rơi P) ở đợt 2, 7, 12, 17 → người chơi luôn có thể lên sức mạnh
    if (w === 1 || w === 6 || w === 11 || w === 16) force = 'tiepte';
    const spawns = PD.genWave(rng, info.reg.pool, D, W, H, force);
    // Từ độ khó vừa trở lên, thỉnh thoảng có 2 đợt chồng nhau
    if (!force && D >= 0.8 && rng() < Math.min(0.55, 0.25 + (D - 0.8) * 0.35)) {
      for (const s of PD.genWave(rng, info.reg.pool, D, W, H)) { s.delay += 1.2; spawns.push(s); }
    }
    waves.push({ t, spawns });
    t += gap * (0.85 + rng() * 0.3);
  }
  return { info, D, waves, bossId: info.bossId, length: t };
};
