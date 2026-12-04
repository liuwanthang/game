// Auto train: tìm quái -> đánh -> nhặt -> (hết bình / đầy túi) về thành -> quay lại điểm train.

function teleCost(def: MapDef): number { return def.safe ? 0 : def.min * 5; }

function setAuto(on: boolean) {
  const A = G.auto, p = G.player;
  if (on && G.map.def.safe) { toast('Hãy ra bãi train rồi mới bật Auto'); on = false; }
  A.on = on;
  if (on) {
    A.anchorX = p.x; A.anchorY = p.y; A.anchorMap = p.mapId; A.state = 'find'; A.targetId = 0; A.wait = 0;
    G.input.moveTo = null; G.input.targetId = 0; G.input.atkHeld = false;
    toast('Đã bật Auto tại vị trí hiện tại', 'good');
  }
  updateAutoButton();
}

function autoNeedsTown(): boolean {
  const p = G.player, a = p.auto;
  if (!a.returnTown) return false;
  if (G.map.def.id === 'rift') return false;
  return countStack('hp') === 0 || bagFull(p);
}

const ignoredDrops = new Set<number>();

function chooseSkill(t: Mon): string | null {
  const p = G.player, a = p.auto;
  const crowd = monsWithin(p.x, p.y, 160).length;
  const list = CLASSES[p.cls].skills.filter((id) => a.skills[id] !== false && skillReady(id));
  const attack = list.filter((id) => !['buff', 'heal'].includes(SKILLS[id].type));
  const inRange = (id: string) => {
    const s = SKILLS[id], d = dist(p.x, p.y, t.x, t.y) - t.size * 0.5;
    if (s.type === 'whirl') return d <= s.radius;
    return d <= (s.range || 80);
  };
  const usable = attack.filter(inRange);
  if (!usable.length) return null;
  if (crowd >= 3) {
    const aoe = usable.filter((id) => SKILLS[id].aoe);
    if (aoe.length) return aoe.sort((x, y) => (SKILLS[y].k || 0) - (SKILLS[x].k || 0))[0];
  }
  return usable.sort((x, y) => (SKILLS[y].k || 0) - (SKILLS[x].k || 0))[0];
}

function updateAuto(dt: number) {
  const A = G.auto, p = G.player;
  if (!A.on || p.dead) return;
  const a = p.auto, d = D();
  A.wait = Math.max(0, A.wait - dt);

  // việc chạy song song
  if (p.hp < d.maxHp * a.hpPct / 100) usePotion('hp', true);
  if (p.mp < d.maxMp * a.mpPct / 100) usePotion('mp', true);
  if (!G.map.def.safe) {
    for (const id of CLASSES[p.cls].skills) {
      const s = SKILLS[id];
      if (a.skills[id] === false || !skillReady(id)) continue;
      if (s.type === 'buff' && !(p.buffs[s.buff] > G.time + 1)) castSkill(id, null, true);
      if (s.type === 'heal' && p.hp < d.maxHp * 0.6) castSkill(id, null, true);
    }
    if (p.hp < d.maxHp * 0.15 && countStack('hp') === 0 && A.state !== 'town') { A.state = 'town'; A.wait = 0; }
  }
  if (A.wait > 0) return;

  const radius = a.radius * TILE;
  switch (A.state) {
    case 'find': {
      if (G.map.def.safe) {
        if (A.anchorMap && !mapById(A.anchorMap).safe) { A.state = 'town'; return; }
        setAuto(false); return;
      }
      if (autoNeedsTown()) { A.state = 'town'; return; }
      // nhặt đồ trước
      let bestDrop: Drop = null, bd = 260;
      for (const dr of G.drops) {
        if (ignoredDrops.has(dr.id) || !shouldPick(dr)) continue;
        if (dist(dr.x, dr.y, A.anchorX, A.anchorY) > radius + 40) continue;
        const dd = dist(p.x, p.y, dr.x, dr.y);
        if (dd < bd) { bd = dd; bestDrop = dr; }
      }
      if (bestDrop) { A.dropId = bestDrop.id; A.state = 'loot'; A.stuck = 0; G.input.targetId = 0; return; }
      const t = nearestMon(p.x, p.y, radius * 2.5, { x: A.anchorX, y: A.anchorY, r: radius })
        || nearestMon(A.anchorX, A.anchorY, radius * 1.6);
      if (t) { A.targetId = t.id; A.state = 'fight'; A.stuck = 0; return; }
      G.input.targetId = 0;
      if (dist(p.x, p.y, A.anchorX, A.anchorY) > 30) G.input.moveTo = { x: A.anchorX, y: A.anchorY };
      break;
    }
    case 'fight': {
      const t = monById(A.targetId);
      if (!t || dist(t.x, t.y, A.anchorX, A.anchorY) > radius * 1.6 + 120) { A.state = 'find'; G.input.targetId = 0; return; }
      // ưu tiên quái đang đánh mình ở gần hơn
      const closer = nearestMon(p.x, p.y, 70);
      const target = closer && closer.state === 'chase' ? closer : t;
      A.targetId = target.id;
      const sk = chooseSkill(target);
      if (sk) castSkill(sk, target, true);
      G.input.moveTo = null;
      G.input.targetId = target.id;
      break;
    }
    case 'loot': {
      const dr = G.drops.find((x) => x.id === A.dropId);
      if (!dr) { A.state = 'find'; return; }
      A.stuck += dt;
      if (A.stuck > 4) { ignoredDrops.add(dr.id); A.state = 'find'; return; }
      // bị đánh thì đánh trả trước
      const att = nearestMon(p.x, p.y, 60);
      if (att && att.state === 'chase') { A.targetId = att.id; A.state = 'fight'; return; }
      G.input.targetId = 0;
      G.input.moveTo = { x: dr.x, y: dr.y };
      if (dist(p.x, p.y, dr.x, dr.y) < PICK_RADIUS && !pickDrop(dr)) { ignoredDrops.add(dr.id); A.state = 'find'; }
      break;
    }
    case 'town': {
      G.input.targetId = 0; G.input.moveTo = null;
      if (!G.map.def.safe) { toast('Auto: về thành tiếp tế'); enterMap('town'); A.wait = 1; return; }
      autoShop();
      A.state = 'return'; A.wait = 1.2;
      break;
    }
    case 'return': {
      const def = mapById(A.anchorMap);
      if (def.safe) { setAuto(false); return; }
      const cost = teleCost(def);
      if (p.gold < cost) { toast('Không đủ vàng để quay lại bãi train, Auto tắt', 'bad'); setAuto(false); return; }
      if (countStack('hp') === 0 && a.returnTown) { toast('Không mua được bình máu, Auto tắt', 'bad'); setAuto(false); return; }
      if (bagFull(p) && a.returnTown) { toast('Túi đầy đồ không bán được (đồ tốt hơn hoặc đồ hiếm), Auto tắt', 'bad'); setAuto(false); return; }
      p.gold -= cost;
      enterMap(A.anchorMap, A.anchorX, A.anchorY);
      A.state = 'find'; A.wait = 0.5;
      break;
    }
  }
}

/** Ở thành: bán đồ trắng, mua bình theo số lượng đã đặt. */
function autoShop() {
  const p = G.player, a = p.auto;
  let sold = 0, earned = 0;
  if (a.sellNormal) {
    const keep = keepUids();
    for (const it of [...p.bag]) {
      if (sellableNormal(it, keep)) { earned += sellPrice(it); removeFromBag(it); sold++; }
    }
    p.gold += earned;
  }
  const buy = (sid: string, target: number) => {
    const need = Math.max(0, target - countStack(sid));
    const n = Math.min(need, Math.floor(p.gold / STACKS[sid].price));
    if (n > 0 && addToBag(makeStack(sid, n))) { p.gold -= n * STACKS[sid].price; return n; }
    return 0;
  };
  const nh = buy('hp', a.buyHp), nm = buy('mp', a.buyMp);
  toast(`Auto: bán ${sold} món (+${fmt(earned)} vàng), mua ${nh} bình máu, ${nm} bình mana`, 'gold');
  saveSoon();
}
