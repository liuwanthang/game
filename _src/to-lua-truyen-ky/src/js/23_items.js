// ===== Vật phẩm: tạo đồ, chỉ số, rơi đồ, túi, cửa hàng, cường hoá =====
G.makeGear = function (kind, ilvl, rarity, o = {}) {
  ilvl = G.clamp(Math.round(ilvl), 1, 60);
  if (kind === 'any') {
    const r = Math.random();
    kind = r < 0.25 ? 'weapon' : r < 0.33 ? 'shield' : r < 0.85 ? 'armor' : 'acc';
  }
  const it = { uid: G.uid(), kind, tier: G.TIER_OF(ilvl), ilvl, rarity, quality: o.quality != null ? o.quality : G.randi(0, 100), plus: 0, bonuses: [] };
  if (kind === 'weapon') { it.slot = 'weapon'; it.wtype = o.wtype || G.pick(['sword', 'spear', 'bow']); }
  else if (kind === 'shield') { it.slot = 'shield'; }
  else if (kind === 'armor') { it.slot = o.slot || G.pick(Object.keys(G.ARMOR_SLOTS)); it.mat = o.mat || G.pick(['cloth', 'leather', 'heavy']); }
  else { it.slot = o.slot || G.pick(['neck', 'ear', 'ring']); }
  const pool = G.BONUS_POOL[kind] || G.BONUS_POOL.armor;
  const [a, b] = G.RARITY[rarity].lines; const n = G.randi(a, b);
  const used = new Set();
  for (let i = 0; i < n; i++) {
    let k, tries = 0; do { k = G.pick(pool); tries++; } while (used.has(k) && tries < 10);
    used.add(k); it.bonuses.push([k, Math.max(1, Math.round(G.BONUS[k].f(ilvl) * G.rand(0.7, 1.15)))]);
  }
  return it;
};

G.itemName = function (it) {
  if (it.stack) return G.CONSUMABLES[it.id].name;
  let n;
  if (it.kind === 'weapon') n = G.WEAPONS[it.wtype].tiers[it.tier - 1];
  else if (it.kind === 'shield') n = G.SHIELD_TIERS[it.tier - 1];
  else if (it.kind === 'armor') n = `${G.SLOT_NAME[it.slot]} ${G.MATERIALS[it.mat].name} ${G.ARMOR_TIER_ADJ[it.tier - 1]}`;
  else n = `${it.slot === 'neck' ? 'Dây chuyền' : it.slot === 'ear' ? 'Bông tai' : 'Nhẫn'} ${G.ACC_TIER[it.tier - 1]}`;
  return n + (it.plus ? ` +${it.plus}` : '');
};
G.itemReq = (it) => (it.stack ? (G.CONSUMABLES[it.id].lvl || 1) : Math.max(1, it.ilvl - 2));

G.gearStats = function (it) {
  const q = 0.8 + 0.4 * (it.quality / 100), rm = G.RARITY[it.rarity].mult, pm = 1 + it.plus * 0.1;
  const L = it.ilvl, st = {};
  if (it.kind === 'weapon') {
    const W = G.WEAPONS[it.wtype];
    st.patk = Math.round((W.p[0] + W.p[1] * L) * q * rm * pm);
    st.matk = Math.round((W.m[0] + W.m[1] * L) * q * rm * pm);
  } else if (it.kind === 'shield') {
    st.pdef = Math.round((4 + 2.2 * L) * q * rm * pm);
    st.mdef = Math.round((3 + 1.6 * L) * q * rm * pm);
    st.block = 8 + it.tier;
  } else if (it.kind === 'armor') {
    const w = G.ARMOR_SLOTS[it.slot], M = G.MATERIALS[it.mat], base = (3 + 1.9 * L) * w;
    st.pdef = Math.round(base * M.p * q * rm * pm);
    st.mdef = Math.round(base * M.m * q * rm * pm);
    const mb = Math.max(1, Math.round((1 + L * 0.12) * w * 2));
    st[M.bonus] = (st[M.bonus] || 0) + mb;
    if (it.mat === 'heavy') st.slowPct = 2;
  } else {
    if (it.slot === 'neck') { st.pdef = Math.round((1 + 0.8 * L) * q * rm * pm); st.mdef = st.pdef; }
    else if (it.slot === 'ear') { st.mp = Math.round((6 + 4 * L) * q * rm * pm); st.mdef = Math.round(0.6 * L * q * rm * pm); }
    else st.hp = Math.round((8 + 5 * L) * q * rm * pm);
  }
  for (const [k, v] of it.bonuses) st[k] = (st[k] || 0) + v;
  return st;
};
G.STAT_LABEL = { patk: 'Công vật lý', matk: 'Công phép', pdef: 'Thủ vật lý', mdef: 'Thủ phép', block: 'Đỡ đòn %', hp: 'HP', mp: 'MP', str: 'Sức mạnh', int: 'Trí lực', crit: 'Chí mạng %', atkPct: 'Sát thương %', dodge: 'Né tránh', resist: 'Kháng trạng thái %', regen: 'Hồi HP/giây', slowPct: 'Giảm tốc chạy %' };

G.sellPrice = (it) => it.stack ? Math.floor((G.CONSUMABLES[it.id].price || 10) * 0.3) * it.n : Math.round((it.ilvl * 7 + 5) * (1 + it.rarity * 1.6) * (1 + it.plus * 0.3));
G.buyPrice = (it) => Math.round((it.ilvl * 28 + 20) * (it.kind === 'weapon' ? 1.3 : 1));

// ---- Túi đồ
G.addStack = function (inv, id, n) {
  for (const s of inv) if (s && s.stack && s.id === id && s.n < 99) { const add = Math.min(n, 99 - s.n); s.n += add; n -= add; if (!n) return 0; }
  for (let i = 0; i < inv.length && n > 0; i++) if (!inv[i]) { const add = Math.min(n, 99); inv[i] = { stack: true, id, n: add }; n -= add; }
  return n; // số lượng không bỏ vừa
};
G.countItem = (inv, id) => inv.reduce((a, s) => a + (s && s.stack && s.id === id ? s.n : 0), 0);
G.removeItem = function (inv, id, n) {
  for (let i = inv.length - 1; i >= 0 && n > 0; i--) { const s = inv[i]; if (s && s.stack && s.id === id) { const t = Math.min(n, s.n); s.n -= t; n -= t; if (!s.n) inv[i] = null; } }
  return n === 0;
};
G.addGear = function (inv, it) { const i = inv.indexOf(null); if (i < 0) return false; inv[i] = it; return true; };
G.freeSlots = (inv) => inv.filter((s) => !s).length;

G.equipItem = function (idx) {
  const S = G.S, it = S.inv[idx]; if (!it || it.stack) return;
  if (S.level < G.itemReq(it)) return G.toast(`Cần cấp ${G.itemReq(it)} để dùng`, 'bad');
  let slot = it.slot;
  if (slot === 'ring') slot = !S.equip.ring1 ? 'ring1' : !S.equip.ring2 ? 'ring2' : 'ring1';
  if (slot === 'shield' && S.equip.weapon && G.WEAPONS[S.equip.weapon.wtype].twoHand) return G.toast('Vũ khí hai tay không dùng được khiên', 'bad');
  const old = S.equip[slot];
  S.equip[slot] = it; S.inv[idx] = old || null;
  if (slot === 'weapon' && G.WEAPONS[it.wtype].twoHand && S.equip.shield) {
    const j = S.inv.indexOf(null); if (j >= 0) { S.inv[j] = S.equip.shield; delete S.equip.shield; } else { S.equip.weapon = old; S.inv[idx] = it; return G.toast('Túi đầy, không tháo khiên được', 'bad'); }
  }
  if (!S.equip[slot]) delete S.equip[slot];
  G.recalc(); G.ui.refresh(); G.sfx('equip');
};
G.unequip = function (slot) {
  const S = G.S; const it = S.equip[slot]; if (!it) return;
  const j = S.inv.indexOf(null); if (j < 0) return G.toast('Túi đã đầy', 'bad');
  S.inv[j] = it; delete S.equip[slot]; G.recalc(); G.ui.refresh();
};

G.useItem = function (id, fromAuto) {
  const S = G.S, P = G.P, C = G.CONSUMABLES[id]; if (!C || !P || P.dead) return false;
  if (!G.countItem(S.inv, id)) { if (!fromAuto) G.toast(`Hết ${C.name}`, 'bad'); return false; }
  const now = G.time;
  if (C.heal || C.mana) {
    const key = C.heal ? 'potHP' : 'potMP';
    if ((P.cds[key] || 0) > now) return false;
    if (C.heal && P.hp >= P.maxHp) { if (!fromAuto) G.toast('HP đang đầy'); return false; }
    if (C.mana && P.mp >= P.maxMp) { if (!fromAuto) G.toast('MP đang đầy'); return false; }
    P.cds[key] = now + 1.0;
    if (C.heal) { P.hp = Math.min(P.maxHp, P.hp + C.heal); G.floatText(P.x, P.y - 50, '+' + C.heal, '#5f5'); }
    else { P.mp = Math.min(P.maxMp, P.mp + C.mana); G.floatText(P.x, P.y - 50, '+' + C.mana, '#6af'); }
    G.removeItem(S.inv, id, 1); G.sfx('potion'); G.ui.refreshSoon(); return true;
  }
  if (id === 'scroll') {
    if (G.trade.blocksTeleport()) { G.toast('Đang chở hàng, không dùng được Phù Hồi Thành', 'bad'); return false; }
    if (G.W.zone.Z.town) { G.toast('Bạn đang ở trong thành'); return false; }
    P.channel = { kind: 'scroll', until: now + 3, total: 3 };
    G.toast('Đang vận Phù Hồi Thành...');
    return true;
  }
  if (id === 'reset') {
    G.ui.confirm('Dùng Tẩy Tủy Đan để hoàn lại toàn bộ điểm tinh thông và chỉ số? Các skill đã học sẽ bị quên (hoàn lại SP).', () => { if (G.removeItem(S.inv, id, 1)) G.resetPoints(); });
    return true;
  }
  if (id.startsWith('stone')) { G.toast('Mang Đá Luyện đến Thợ rèn để cường hoá'); return false; }
  return false;
};

// ---- Rơi đồ
G.potionTier = (lv) => (lv < 20 ? 1 : lv < 40 ? 2 : 3);
G.rollRarity = function (mult) {
  const r = Math.random();
  if (r < 0.01 * mult) return 3;
  if (r < 0.08 * mult) return 2;
  if (r < 0.30 * mult) return 1;
  return 0;
};
G.rollLoot = function (m) {
  const d = m.def, lv = m.lv, out = [], st = m.stats;
  const evMul = G.eventActive() ? 1.5 : 1;
  out.push({ type: 'gold', n: Math.round(st.gold * G.rand(0.7, 1.3)) });
  if (d.thief || d.hunter) return out;
  const mult = d.boss ? 4 : d.elite ? 3 : 1;
  if (G.chance(0.25)) out.push({ type: 'stack', id: (G.chance(0.6) ? 'hp' : 'mp') + G.potionTier(lv), n: G.randi(1, 2) });
  if (G.chance(0.08 * mult)) out.push({ type: 'stack', id: 'stone' + G.TIER_OF(lv), n: 1 });
  if (G.chance(0.03)) out.push({ type: 'stack', id: 'scroll', n: 1 });
  const gearChance = (d.boss ? 1 : d.elite ? 0.6 : 0.12) * evMul;
  const nGear = d.boss ? G.randi(3, 4) : d.elite ? G.randi(1, 2) : 1;
  for (let i = 0; i < nGear; i++) {
    if (!G.chance(gearChance)) continue;
    let rar = G.rollRarity(mult);
    if (d.boss) rar = Math.max(rar, i === 0 ? 2 : 1), rar = G.chance(0.3) && i === 0 ? 3 : rar;
    const ilvl = G.clamp(lv + G.randi(-3, 2), 1, 60);
    out.push({ type: 'gear', item: G.makeGear('any', ilvl, rar) });
  }
  return out;
};

// ---- Cường hoá
G.enhance = function (where, idx) {
  const S = G.S; const it = where === 'equip' ? S.equip[idx] : S.inv[idx];
  if (!it || it.stack) return;
  if (it.plus >= 10) return G.toast('Đã đạt +10', 'bad');
  const stone = 'stone' + it.tier, cost = it.ilvl * 20 * (it.plus + 1);
  if (!G.countItem(S.inv, stone)) return G.toast(`Cần ${G.CONSUMABLES[stone].name}`, 'bad');
  if (S.gold < cost) return G.toast(`Cần ${G.fmt(cost)} vàng`, 'bad');
  S.gold -= cost; G.removeItem(S.inv, stone, 1);
  const rate = G.ENHANCE_RATE[it.plus + 1];
  if (Math.random() < rate) { it.plus++; G.toast(`Cường hoá thành công! ${G.itemName(it)}`, 'good'); G.sfx('levelup'); }
  else if (it.plus >= 5) { it.plus--; G.toast(`Thất bại, đồ tụt xuống +${it.plus}`, 'bad'); G.sfx('fail'); }
  else { G.toast('Cường hoá thất bại (không mất cấp)', 'bad'); G.sfx('fail'); }
  G.recalc(); G.ui.refresh(); G.requestSave();
};

// ---- Cửa hàng
G.shopStock = function (role) {
  const L = G.S.level, il = [Math.max(1, Math.floor(L / 5) * 5), Math.max(1, Math.floor(L / 5) * 5 - 5)].filter((v, i, a) => a.indexOf(v) === i);
  const items = [];
  if (role === 'smith') {
    for (const l of il) { for (const w of ['sword', 'spear', 'bow']) items.push(G.makeGear('weapon', l, 0, { wtype: w, quality: 50 })); items.push(G.makeGear('shield', l, 0, { quality: 50 })); }
    for (let t = 1; t <= G.TIER_OF(L); t++) items.push({ stack: true, id: 'stone' + t, n: 1 });
  } else if (role === 'tailor') {
    const l = il[0];
    for (const mat of ['cloth', 'leather', 'heavy']) for (const slot of Object.keys(G.ARMOR_SLOTS)) items.push(G.makeGear('armor', l, 0, { slot, mat, quality: 50 }));
    for (const slot of ['neck', 'ear', 'ring']) items.push(G.makeGear('acc', l, 0, { slot, quality: 50 }));
  } else if (role === 'grocer') {
    for (let t = 1; t <= G.potionTier(L); t++) { items.push({ stack: true, id: 'hp' + t, n: 1 }); items.push({ stack: true, id: 'mp' + t, n: 1 }); }
    items.push({ stack: true, id: 'scroll', n: 1 }, { stack: true, id: 'reset', n: 1 });
  }
  return items;
};
G.priceOf = (it) => {
  let p = it.stack ? G.CONSUMABLES[it.id].price : G.buyPrice(it);
  if (G.S.job.wanted >= 3) p = Math.round(p * 1.5);
  return p;
};
G.buy = function (it, qty = 1) {
  const S = G.S, price = G.priceOf(it) * qty;
  if (S.gold < price) return G.toast('Không đủ vàng', 'bad');
  if (it.stack) { const left = G.addStack(S.inv, it.id, qty); if (left) { G.removeItem(S.inv, it.id, qty - left); return G.toast('Túi đầy', 'bad'); } }
  else { const copy = JSON.parse(JSON.stringify(it)); copy.uid = G.uid(); if (!G.addGear(S.inv, copy)) return G.toast('Túi đầy', 'bad'); }
  S.gold -= price; G.sfx('coin'); G.ui.refresh();
};
G.sell = function (idx) {
  const S = G.S, it = S.inv[idx]; if (!it) return;
  const doSell = () => { if (S.inv[idx] !== it) return; S.gold += G.sellPrice(it); S.inv[idx] = null; G.sfx('coin'); G.ui.refresh(); };
  if (!it.stack && it.rarity >= 2) return G.ui.confirm(`Bán ${G.itemName(it)} (${G.RARITY[it.rarity].name})?`, doSell);
  doSell();
};

// ---- Biểu tượng vật phẩm (vẽ bằng canvas, lưu cache)
G._iconCache = {};
G.iconFor = function (it) {
  const key = it.stack ? 'c_' + it.id : `${it.kind}_${it.wtype || it.slot}_${it.mat || ''}_${it.tier}`;
  if (G._iconCache[key]) return G._iconCache[key];
  const cv = document.createElement('canvas'); cv.width = cv.height = 40; const c = cv.getContext('2d');
  const col = it.stack ? null : G.itemColor(it);
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (it.stack) {
    const C = G.CONSUMABLES[it.id];
    if (C.icon === 'hp' || C.icon === 'mp') {
      const t = Number(it.id.slice(2)); const liq = C.icon === 'hp' ? ['#e04040', '#ff3050', '#ff2080'][t - 1] : ['#4070e0', '#3090ff', '#6060ff'][t - 1];
      c.fillStyle = '#d8d0c0'; c.fillRect(16, 6, 8, 6);
      c.fillStyle = liq; c.beginPath(); c.arc(20, 24, 11 + t, 0, 6.29); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.5)'; c.beginPath(); c.arc(16, 20, 3, 0, 6.29); c.fill();
    } else if (C.icon === 'scroll') {
      c.fillStyle = '#e8d8a8'; c.fillRect(9, 10, 22, 20); c.fillStyle = '#a03020'; c.fillRect(7, 8, 26, 4); c.fillRect(7, 28, 26, 4);
      c.fillStyle = '#a03020'; c.font = 'bold 12px serif'; c.fillText('符', 14, 25);
    } else if (C.icon === 'stone') {
      const sc = G.WEAPON_COLORS[C.tier - 1];
      c.fillStyle = G.shade(sc, -0.3); c.beginPath(); c.moveTo(20, 6); c.lineTo(33, 18); c.lineTo(26, 34); c.lineTo(12, 34); c.lineTo(7, 18); c.fill();
      c.fillStyle = sc; c.beginPath(); c.moveTo(20, 6); c.lineTo(33, 18); c.lineTo(20, 20); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 11px sans-serif'; c.fillText(C.tier, 17, 30);
    } else if (C.icon === 'reset') {
      c.fillStyle = '#f0e0a0'; c.beginPath(); c.arc(20, 20, 12, 0, 6.29); c.fill(); c.fillStyle = '#c08020'; c.beginPath(); c.arc(20, 20, 7, 0, 6.29); c.fill();
    }
  } else if (it.kind === 'weapon') {
    if (it.wtype === 'sword') { c.strokeStyle = col; c.lineWidth = 4; c.beginPath(); c.moveTo(10, 30); c.lineTo(32, 8); c.stroke(); c.strokeStyle = '#d8b050'; c.lineWidth = 3; c.beginPath(); c.moveTo(8, 24); c.lineTo(16, 32); c.stroke(); c.strokeStyle = '#5a3a22'; c.beginPath(); c.moveTo(6, 34); c.lineTo(11, 29); c.stroke(); }
    else if (it.wtype === 'spear') { c.strokeStyle = '#7a5a3a'; c.lineWidth = 3; c.beginPath(); c.moveTo(6, 34); c.lineTo(30, 10); c.stroke(); c.fillStyle = col; c.beginPath(); c.moveTo(28, 6); c.lineTo(35, 5); c.lineTo(34, 12); c.lineTo(27, 14); c.fill(); c.fillStyle = '#c02020'; c.fillRect(24, 13, 4, 4); }
    else { c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.arc(14, 20, 16, -1.2, 1.2); c.stroke(); c.strokeStyle = '#eee'; c.lineWidth = 1; c.beginPath(); c.moveTo(19.8, 4.5); c.lineTo(19.8, 35.5); c.stroke(); }
  } else if (it.kind === 'shield') {
    c.fillStyle = G.shade(col, -0.3); c.beginPath(); c.moveTo(8, 8); c.lineTo(32, 8); c.lineTo(32, 22); c.lineTo(20, 34); c.lineTo(8, 22); c.fill();
    c.fillStyle = col; c.beginPath(); c.moveTo(11, 11); c.lineTo(29, 11); c.lineTo(29, 21); c.lineTo(20, 30); c.lineTo(11, 21); c.fill();
  } else if (it.kind === 'armor') {
    c.fillStyle = col; c.strokeStyle = G.shade(col, -0.4); c.lineWidth = 1.5;
    const s = it.slot;
    if (s === 'head') { c.beginPath(); c.arc(20, 22, 12, Math.PI, 0); c.lineTo(32, 26); c.lineTo(8, 26); c.fill(); c.stroke(); }
    else if (s === 'shoulder') { c.beginPath(); c.ellipse(11, 20, 8, 6, 0, 0, 6.29); c.ellipse(29, 20, 8, 6, 0, 0, 6.29); c.fill(); c.stroke(); }
    else if (s === 'chest') { c.beginPath(); c.moveTo(10, 8); c.lineTo(30, 8); c.lineTo(34, 16); c.lineTo(29, 18); c.lineTo(29, 34); c.lineTo(11, 34); c.lineTo(11, 18); c.lineTo(6, 16); c.closePath(); c.fill(); c.stroke(); }
    else if (s === 'hands') { c.beginPath(); c.roundRect(10, 12, 14, 18, 4); c.fill(); c.stroke(); c.beginPath(); c.roundRect(22, 16, 8, 8, 3); c.fill(); c.stroke(); }
    else if (s === 'legs') { c.beginPath(); c.moveTo(11, 6); c.lineTo(29, 6); c.lineTo(30, 34); c.lineTo(22, 34); c.lineTo(20, 16); c.lineTo(18, 34); c.lineTo(10, 34); c.closePath(); c.fill(); c.stroke(); }
    else { c.beginPath(); c.moveTo(10, 8); c.lineTo(20, 8); c.lineTo(20, 26); c.lineTo(32, 28); c.lineTo(32, 34); c.lineTo(10, 34); c.closePath(); c.fill(); c.stroke(); }
  } else {
    c.strokeStyle = col; c.fillStyle = col; c.lineWidth = 2.5;
    if (it.slot === 'neck') { c.beginPath(); c.arc(20, 14, 11, 0.2, Math.PI - 0.2); c.stroke(); c.beginPath(); c.arc(20, 28, 5, 0, 6.29); c.fill(); }
    else if (it.slot === 'ear') { c.beginPath(); c.arc(20, 12, 4, 0, 6.29); c.stroke(); c.beginPath(); c.moveTo(20, 16); c.lineTo(15, 30); c.lineTo(25, 30); c.fill(); }
    else { c.lineWidth = 4; c.beginPath(); c.arc(20, 22, 9, 0, 6.29); c.stroke(); c.fillStyle = '#e84040'; c.beginPath(); c.arc(20, 12, 4, 0, 6.29); c.fill(); }
  }
  return (G._iconCache[key] = cv.toDataURL());
};

G.tooltipHTML = function (it, extra) {
  if (!it) return '';
  if (it.stack) {
    const C = G.CONSUMABLES[it.id];
    return `<div class="tt-name">${G.esc(C.name)}</div><div class="tt-sub">${G.esc(C.desc)}</div>${it.n > 1 ? `<div class="tt-sub">Số lượng: ${it.n}</div>` : ''}${extra || ''}`;
  }
  const R = G.RARITY[it.rarity], st = G.gearStats(it);
  const kindName = it.kind === 'weapon' ? G.WEAPONS[it.wtype].name + (G.WEAPONS[it.wtype].twoHand ? ' (2 tay)' : ' (1 tay)') : it.kind === 'armor' ? `${G.SLOT_NAME[it.slot]} · ${G.MATERIALS[it.mat].name}` : it.kind === 'shield' ? 'Khiên' : G.SLOT_NAME[it.slot === 'ring' ? 'ring1' : it.slot];
  let h = `<div class="tt-name" style="color:${R.color}">${G.esc(G.itemName(it))}</div>`;
  h += `<div class="tt-sub">${kindName} · Bậc ${it.tier} · <span style="color:${R.color}">${R.name}</span></div>`;
  const req = G.itemReq(it);
  h += `<div class="tt-sub ${G.S && G.S.level < req ? 'bad' : ''}">Yêu cầu cấp ${req} · Chất lượng ${it.quality}%</div><div class="tt-stats">`;
  const main = ['patk', 'matk', 'pdef', 'mdef', 'block', 'hp', 'mp'];
  const bonusKeys = new Set(it.bonuses.map((b) => b[0]));
  for (const k of Object.keys(st)) {
    const isBonus = bonusKeys.has(k) && !main.includes(k);
    h += `<div class="${isBonus ? 'tt-bonus' : ''}">${G.STAT_LABEL[k] || k}: ${k === 'slowPct' ? '-' : '+'}${st[k]}</div>`;
  }
  h += `</div><div class="tt-sub">Giá bán: ${G.fmt(G.sellPrice(it))} vàng</div>${extra || ''}`;
  return h;
};
