// ===== Lưu game: localStorage, 2 bản xoay vòng A/B + checksum, xuất/nhập file =====
G.SAVE_VERSION = 1;
G.store = (function () {
  let ok = false; const mem = {};
  try { const k = '__tlt_test'; localStorage.setItem(k, '1'); localStorage.removeItem(k); ok = true; } catch (e) { ok = false; }
  return {
    ok,
    get(k) { try { return ok ? localStorage.getItem(k) : (k in mem ? mem[k] : null); } catch (e) { return mem[k] || null; } },
    set(k, v) { try { if (ok) localStorage.setItem(k, v); else mem[k] = v; return true; } catch (e) { mem[k] = v; return false; } },
    del(k) { try { if (ok) localStorage.removeItem(k); delete mem[k]; } catch (e) { /* bỏ qua */ } },
  };
})();
try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* bỏ qua */ }

G.newSave = function (slot, name, wtype, force, look) {
  const S = {
    version: G.SAVE_VERSION, slot, name, look, created: Date.now(), savedAt: 0,
    level: 1, exp: 0, sp: 0, gold: 120,
    str: 10, int: 10, statPts: 0, masteryPts: 0,
    masteries: { sword: 0, spear: 0, bow: 0, ice: 0, light: 0, fire: 0 },
    skills: {}, hotbar: new Array(20).fill(null),
    equip: {}, inv: new Array(48).fill(null), storage: new Array(120).fill(null),
    quests: { active: {}, done: [] }, flags: {},
    zone: 0, x: 0, y: 0, lastTown: 0, visited: { changan: true },
    hp: -1, mp: -1,
    job: { cur: 'none', exp: { trader: 0, hunter: 0, thief: 0 }, wanted: 0, active: false, animal: null, cargo: {}, cargoFrom: null, contract: null, stolen: null, guards: 0 },
    market: {}, event: { next: 20 * 60, until: 0 },
    auto: { radius: 420, attack: [], buffs: true, hpAt: 55, mpAt: 35, healAt: 40, pick: { gold: true, potion: true, stone: true, gearRarity: 1 }, townWhenEmpty: true, avoidElite: true, stopOnLevel: false },
    playTime: 0, kills: 0, deaths: 0, qaChain: true,
  };
  S.masteries[wtype] = 1; S.masteries[force] = 1;
  const wSkill = { sword: 's_slash', spear: 'p_thrust', bow: 'b_shot' }[wtype];
  const fSkill = { ice: 'i_needle', light: 'l_bolt', fire: 'f_ball' }[force];
  S.skills[wSkill] = 1; S.skills[fSkill] = 1;
  S.hotbar[0] = { t: 'skill', id: wSkill }; S.hotbar[1] = { t: 'skill', id: fSkill };
  S.hotbar[8] = { t: 'item', id: 'hp1' }; S.hotbar[9] = { t: 'item', id: 'mp1' };
  S.auto.attack = [wSkill, fSkill];
  S.equip.weapon = G.makeGear('weapon', 1, 0, { wtype, quality: 60 });
  const mat = wtype === 'sword' ? 'heavy' : wtype === 'spear' ? 'leather' : 'cloth';
  S.equip.chest = G.makeGear('armor', 1, 0, { slot: 'chest', mat, quality: 60 });
  S.equip.legs = G.makeGear('armor', 1, 0, { slot: 'legs', mat, quality: 60 });
  S.equip.feet = G.makeGear('armor', 1, 0, { slot: 'feet', mat, quality: 60 });
  if (wtype === 'sword') S.equip.shield = G.makeGear('shield', 1, 0, { quality: 60 });
  G.addStack(S.inv, 'hp1', 15); G.addStack(S.inv, 'mp1', 10); G.addStack(S.inv, 'scroll', 2);
  for (const t of G.TOWNS) { S.market[t] = {}; for (const g in G.GOODS) S.market[t][g] = 1; }
  return S;
};

G.migrate = function (d) {
  if (!d.version) d.version = 1;
  // Khi thêm phiên bản mới: if (d.version < 2) { ... ; d.version = 2; }
  d.auto = Object.assign({ radius: 420, attack: [], buffs: true, hpAt: 55, mpAt: 35, healAt: 40, pick: { gold: true, potion: true, stone: true, gearRarity: 1 }, townWhenEmpty: true, avoidElite: true, stopOnLevel: false }, d.auto || {});
  d.event = d.event || { next: 20 * 60, until: 0 };
  if (d.qaChain === undefined) d.qaChain = true;
  return d;
};

G.packSave = function (S) {
  const data = JSON.stringify(S);
  return JSON.stringify({ data, sum: G.hashStr(data) });
};
G.unpackSave = function (txt) {
  try {
    const o = JSON.parse(txt); if (!o || typeof o.data !== 'string') return null;
    if (G.hashStr(o.data) !== o.sum) return null;
    return G.migrate(JSON.parse(o.data));
  } catch (e) { return null; }
};

G.writeSave = function (S) {
  if (!S) return;
  S.savedAt = Date.now();
  const flip = G.store.get(`tlt_s${S.slot}_last`) === 'a' ? 'b' : 'a';
  G.store.set(`tlt_s${S.slot}_${flip}`, G.packSave(S));
  G.store.set(`tlt_s${S.slot}_last`, flip);
  G.lastSaveAt = performance.now();
};
G.readSlot = function (slot) {
  const a = G.unpackSave(G.store.get(`tlt_s${slot}_a`) || ''), b = G.unpackSave(G.store.get(`tlt_s${slot}_b`) || '');
  if (a && b) return a.savedAt >= b.savedAt ? a : b;
  return a || b || null;
};
G.deleteSlot = function (slot) { for (const k of ['a', 'b', 'last']) G.store.del(`tlt_s${slot}_${k}`); };

G.exportSave = function (S) {
  const txt = btoa(unescape(encodeURIComponent(G.packSave(S))));
  const blob = new Blob([txt], { type: 'application/octet-stream' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `TLTK_${S.name}_cap${S.level}.srsave`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  S.lastExport = Date.now();
};
G.importSaveText = function (txt) {
  try { return G.unpackSave(decodeURIComponent(escape(atob(txt.trim())))); } catch (e) { return null; }
};
