/* =====================================================================
   LÕI: tiện ích, chỉ số tướng, sát thương, lưu tiến trình, âm thanh
   (không dùng canvas → chạy được trong Node để kiểm thử)
   ===================================================================== */
var TQ = globalThis.TQ = globalThis.TQ || {};

/* ---------- Tiện ích ---------- */
TQ.TAU = Math.PI * 2;
TQ.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
TQ.rand = (a, b) => a + Math.random() * (b - a);
TQ.randi = (a, b) => Math.floor(TQ.rand(a, b + 1));
TQ.pick = arr => arr[Math.floor(Math.random() * arr.length)];
TQ.dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
TQ.lerp = (a, b, t) => a + (b - a) * t;
TQ.angDiff = (a, b) => { let d = (b - a) % TQ.TAU; if (d > Math.PI) d -= TQ.TAU; if (d < -Math.PI) d += TQ.TAU; return d; };
/* Bộ sinh số ngẫu nhiên có hạt giống (để bản đồ mỗi trận cố định) */
TQ.seeded = seed => { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; };
TQ.fmt = n => Math.round(n).toLocaleString('vi-VN');

/* ---------- Lưu tiến trình (khoá riêng tiền tố "tqsd_") ---------- */
TQ.SAVE_KEY = 'tqsd_save';
TQ.newSave = () => ({
  v: 1, gold: 0, armor: 0, horse: 0,
  heroes: {},          // id → { lv, xp, wpn, equip: [chỉ số 4 chiêu đang mang] }
  treasures: [],       // id bảo vật đã có
  loot: {},            // id tướng địch → cấp chiến lợi phẩm (1..3)
  lEquip: [],          // chiến lợi phẩm đang đeo
  tEquip: [],          // id bảo vật đang đeo
  camp: {},            // chỉ số trận → { won, stars, hard }
  arenaBest: 0,
  stats: { ko: 0, gens: 0, finishers: 0, playSec: 0 },
  set: { sound: true, music: true, shake: true },
  last: 'luubi',
});
TQ.store = {
  get(k) { try { return globalThis.localStorage ? localStorage.getItem(k) : null; } catch (e) { return null; } },
  set(k, v) { try { if (globalThis.localStorage) localStorage.setItem(k, v); } catch (e) { } },
};
TQ.load = () => {
  let s = null;
  try { s = JSON.parse(TQ.store.get(TQ.SAVE_KEY)); } catch (e) { s = null; }
  const base = TQ.newSave();
  if (!s || typeof s !== 'object') s = base;
  for (const k in base) if (s[k] === undefined) s[k] = base[k];
  for (const k in base.set) if (s.set[k] === undefined) s.set[k] = base.set[k];
  for (const k in base.stats) if (s.stats[k] === undefined) s.stats[k] = base.stats[k];
  TQ.S = s;
  TQ.ensureHeroes();
  return s;
};
TQ.save = () => TQ.store.set(TQ.SAVE_KEY, JSON.stringify(TQ.S));
TQ.clearedCount = () => { let n = 0; for (let i = 0; i < TQ.BATTLES.length; i++) if (TQ.S.camp[i] && TQ.S.camp[i].won) n++; return n; };
TQ.heroUnlocked = h => TQ.clearedCount() >= h.unlock;
TQ.ensureHeroes = () => {
  for (const h of TQ.HEROES) if (!TQ.S.heroes[h.id]) TQ.S.heroes[h.id] = { lv: 1, xp: 0, wpn: 0, equip: [0, 1, 2, 3] };
};

/* ---------- Chỉ số tướng người chơi ---------- */
/* Tổng hiệu ứng từ bảo vật + chiến lợi phẩm đang đeo */
TQ.lootMult = lv => 1 + TQ.CB.LOOT_LV_BONUS * (lv - 1);
TQ.tfx = key => {
  let v = 0;
  for (const id of TQ.S.tEquip) { const t = TQ.TREASURES.find(x => x.id === id); if (t && t.fx[key]) v += t.fx[key]; }
  for (const gid of TQ.S.lEquip) { const L = TQ.LOOT[gid], lv = TQ.S.loot[gid]; if (L && lv && L.fx[key]) v += L.fx[key] * (key === 'regen' ? 1 : TQ.lootMult(lv)); }
  return v;
};
TQ.fxDesc = (fx, mult) => Object.entries(fx).map(([k, v]) => k === 'regen' ? TQ.FX_TEXT[k] : k === 'startRage' ? `+${Math.round(v * (mult || 1))} ${TQ.FX_TEXT[k]}` : `${v > 0 ? '+' : ''}${Math.round(v * (mult || 1) * 100)}% ${TQ.FX_TEXT[k]}`).join(', ');
/* Rơi đồ khi hạ tướng: lần đầu chắc chắn, sau đó có cơ hội nâng cấp */
TQ.awardLoot = (gid, chance) => {
  const L = TQ.LOOT[gid]; if (!L) return null;
  const S = TQ.S, lv = S.loot[gid] || 0;
  if (chance !== undefined && Math.random() >= chance) return null;
  if (!lv) { S.loot[gid] = 1; if (S.lEquip.length < TQ.CB.LOOT_SLOTS) S.lEquip.push(gid); return { gid, name: L.name, icon: L.icon, lv: 1, isNew: true }; }
  if (lv < 3 && Math.random() < TQ.CB.LOOT_UP_CHANCE) { S.loot[gid] = lv + 1; return { gid, name: L.name, icon: L.icon, lv: lv + 1, isNew: false }; }
  return null;
};
TQ.heroStats = id => {
  const C = TQ.CB, h = TQ.HERO_BY_ID[id], p = TQ.S.heroes[id], lv = p.lv - 1;
  const hp = h.hp * (1 + C.HERO_GROW_HP * lv) * (1 + C.ARM_HP * TQ.S.armor) * (1 + TQ.tfx('hp'));
  const atk = h.atk * (1 + C.HERO_GROW_ATK * lv) * (1 + C.WPN_ATK * p.wpn) * (1 + TQ.tfx('dmg'));
  const def = h.def * (1 + C.HERO_GROW_DEF * lv) + C.ARM_DEF * TQ.S.armor;
  return {
    hp: Math.round(hp), atk: Math.round(atk), def: Math.round(def), spd: h.spd,
    crit: C.CRIT_BASE + TQ.tfx('crit'), tough: TQ.tfx('tough'), cdr: TQ.tfx('cdr'),
    rage: 1 + TQ.tfx('rage'), regen: TQ.tfx('regen'), startRage: TQ.tfx('startRage'),
    horse: (1 + C.HORSE_SPD * TQ.S.horse) * (1 + TQ.tfx('spd')), ult: 1 + TQ.tfx('ultDmg'),
  };
};
/* Chiêu đã mở theo cấp */
TQ.skillOpen = (id, i) => TQ.S.heroes[id].lv >= TQ.CB.SKILL_UNLOCK_LV[i];
TQ.equipped = id => {
  const h = TQ.HERO_BY_ID[id], p = TQ.S.heroes[id];
  return p.equip.map(i => TQ.skillOpen(id, i) ? h.skills[i] : null);
};

/* ---------- "Tướng chuẩn" của trận bi: dùng để tính sức mạnh lính và tướng địch ---------- */
TQ.refStats = bi => {
  const C = TQ.CB, lv = TQ.BATTLES[bi].lv - 1, gear = C.REF_GEAR(bi);
  return {
    hp: 540 * (1 + C.HERO_GROW_HP * lv) * (1 + C.ARM_HP * gear),
    atk: 45 * (1 + C.HERO_GROW_ATK * lv) * (1 + C.WPN_ATK * gear),
    def: 22 * (1 + C.HERO_GROW_DEF * lv) + C.ARM_DEF * gear,
  };
};
/* ---------- Chỉ số tướng địch ---------- */
/* power: hệ số so với tướng chuẩn · ref: chỉ số tướng chuẩn (mặc định theo trận bi) */
TQ.genStats = (gid, bi, hard, ref, power) => {
  const C = TQ.CB, g = TQ.GENERALS[gid], m = hard ? C.HARD_MULT : 1;
  ref = ref || TQ.refStats(bi); power = (power || C.GENERAL_POWER[bi]) * m;
  const ai = Object.assign({}, C.AI_LEVEL[TQ.clamp(bi, 0, C.AI_LEVEL.length - 1)]);
  if (hard) { ai.react *= 0.85; ai.block = Math.min(0.85, ai.block + C.HARD_AI_BONUS); ai.skill = Math.min(0.9, ai.skill + C.HARD_AI_BONUS); }
  return {
    // hpM/atkM chỉ tạo "tính cách" (trâu hay mạnh tay); tổng sức mạnh do power quyết định
    hp: Math.round(ref.hp * g.hpM / Math.sqrt(g.hpM * g.atkM) * power), atk: Math.round(ref.atk * g.atkM / Math.sqrt(g.hpM * g.atkM) * power),
    def: Math.round(ref.def * g.defM), spd: g.spd, crit: 0.05, tough: 0, cdr: 0, rage: 1, ai,
  };
};

/* ---------- Kinh nghiệm ---------- */
/* Tướng mới mở có sẵn cấp gần bằng tướng mạnh nhất (đỡ phải luyện lại từ đầu) */
TQ.syncNewHeroes = () => {
  const best = Math.max(...TQ.HEROES.filter(h => TQ.heroUnlocked(h)).map(h => TQ.S.heroes[h.id].lv));
  const out = [];
  for (const h of TQ.HEROES) { const p = TQ.S.heroes[h.id]; if (TQ.heroUnlocked(h) && !p.met) { p.met = true; if (h.unlock > 0) { p.lv = Math.max(p.lv, best - 2); out.push(h); } } }
  return out;
};
/* Kinh nghiệm: tướng ra trận nhận đủ, các tướng khác đã mở nhận TQ.CB.XP_SHARE */
TQ.giveXPAll = (id, xp) => {
  const ups = TQ.giveXP(id, xp);
  for (const h of TQ.HEROES) if (h.id !== id && TQ.heroUnlocked(h)) TQ.giveXP(h.id, xp * TQ.CB.XP_SHARE);
  return ups;
};
TQ.giveXP = (id, xp) => {
  const p = TQ.S.heroes[id], C = TQ.CB; let ups = 0;
  if (p.lv >= C.HERO_LV_MAX) return 0;
  p.xp += Math.round(xp);
  while (p.lv < C.HERO_LV_MAX && p.xp >= C.XP_NEED(p.lv)) { p.xp -= C.XP_NEED(p.lv); p.lv++; ups++; }
  if (p.lv >= C.HERO_LV_MAX) p.xp = 0;
  return ups;
};

/* ---------- Sát thương ---------- */
/* atk: công kẻ đánh · mult: hệ số đòn · tgt: {def, tough} · src: {crit} · trả về {dmg, crit} */
TQ.calcDmg = (atk, mult, src, tgt) => {
  const C = TQ.CB;
  let d = atk * mult * C.DEF_K / (C.DEF_K + (tgt.def || 0)) * TQ.rand(0.9, 1.1);
  const crit = Math.random() < (src.crit || 0);
  if (crit) d *= C.CRIT_MULT;
  d *= 1 - (tgt.tough || 0);
  return { dmg: Math.max(1, Math.round(d)), crit };
};

/* ---------- Âm thanh tự tổng hợp bằng WebAudio (không cần file) ---------- */
TQ.Audio = {
  ctx: null, master: null, musicGain: null, drumT: 0, beat: 0, musicOn: false,
  init() {
    if (this.ctx || typeof AudioContext === 'undefined') return;
    try {
      this.ctx = new AudioContext();
      this.master = this.ctx.createGain(); this.master.gain.value = 0.5; this.master.connect(this.ctx.destination);
      this.musicGain = this.ctx.createGain(); this.musicGain.gain.value = 0.32; this.musicGain.connect(this.master);
      const len = this.ctx.sampleRate * 0.5, b = this.ctx.createBuffer(1, len, this.ctx.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noise = b;
    } catch (e) { this.ctx = null; }
  },
  ok() { return this.ctx && TQ.S && TQ.S.set.sound; },
  tone(f, dur, type, vol, slide, dest) {
    const c = this.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, slide), t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(dest || this.master); o.start(t); o.stop(t + dur + 0.02);
  },
  hiss(dur, freq, vol, q, dest) {
    const c = this.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || this.master); s.start(t); s.stop(t + dur + 0.02);
  },
  play(name) {
    if (!this.ok()) return;
    try {
      switch (name) {
        case 'swing': this.hiss(0.14, 1800, 0.18, 0.8); break;
        case 'heavy': this.hiss(0.25, 900, 0.25, 0.7); break;
        case 'hit': this.tone(140, 0.12, 'square', 0.12, 60); this.hiss(0.08, 2500, 0.15, 1.5); break;
        case 'hitbig': this.tone(90, 0.25, 'sawtooth', 0.18, 40); this.hiss(0.18, 1200, 0.25, 0.8); break;
        case 'block': this.tone(900, 0.08, 'triangle', 0.15, 700); this.tone(1400, 0.06, 'square', 0.05); break;
        case 'skill': this.tone(500, 0.25, 'sawtooth', 0.08, 1200); this.hiss(0.3, 3000, 0.12, 0.6); break;
        case 'thunder': this.hiss(0.6, 400, 0.4, 0.5); this.tone(60, 0.5, 'sawtooth', 0.15, 30); break;
        case 'fire': this.hiss(0.5, 700, 0.3, 0.4); break;
        case 'ult': this.tone(110, 1.2, 'sawtooth', 0.18, 55); this.tone(220, 1.0, 'square', 0.06, 440); this.hiss(1.0, 600, 0.3, 0.4); break;
        case 'ko': this.tone(70, 1.0, 'sine', 0.4, 40); this.tone(140, 0.8, 'triangle', 0.15, 70); break;
        case 'gong': [196, 233, 294].forEach((f, i) => this.tone(f, 2.2, 'sine', 0.18 - i * 0.04, f * 0.98)); break;
        case 'coin': this.tone(1300, 0.08, 'square', 0.06); setTimeout(() => this.ok() && this.tone(1900, 0.1, 'square', 0.05), 60); break;
        case 'heal': this.tone(600, 0.3, 'sine', 0.12, 1200); break;
        case 'capture': [523, 659, 784].forEach((f, i) => setTimeout(() => this.ok() && this.tone(f, 0.25, 'triangle', 0.12), i * 90)); break;
        case 'lvup': [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => this.ok() && this.tone(f, 0.3, 'triangle', 0.13), i * 100)); break;
        case 'ui': this.tone(700, 0.05, 'triangle', 0.08); break;
        case 'roar': this.tone(120, 0.7, 'sawtooth', 0.2, 70); this.hiss(0.6, 500, 0.25, 0.5); break;
        case 'fight': this.tone(220, 0.15, 'square', 0.15); setTimeout(() => this.ok() && this.tone(330, 0.4, 'square', 0.15), 140); break;
      }
    } catch (e) { }
  },
  /* Nhạc nền trống trận đơn giản, gọi mỗi khung hình */
  tick(dt, intensity) {
    if (!this.ctx || !TQ.S || !TQ.S.set.music || !this.musicOn) return;
    this.drumT -= dt;
    if (this.drumT > 0) return;
    const bpm = intensity > 1 ? 150 : 120; this.drumT += 60 / bpm / 2; this.beat = (this.beat + 1) % 16;
    const pat = intensity > 1 ? [1, 0, 1, 0, 1, 0, 1, 1, 1, 0, 1, 0, 1, 1, 1, 1] : [1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 0, 1, 0, 1, 0];
    try {
      if (pat[this.beat]) this.tone(this.beat % 4 === 0 ? 70 : 95, 0.3, 'sine', this.beat % 4 === 0 ? 0.5 : 0.3, 45, this.musicGain);
      if (this.beat % 2 === 1) this.hiss(0.05, 6000, 0.05, 2, this.musicGain);
      if (this.beat % 8 === 0) { const sc = [220, 247, 294, 330, 392]; this.tone(TQ.pick(sc), 0.5, 'triangle', 0.06, null, this.musicGain); }
    } catch (e) { }
  },
};
