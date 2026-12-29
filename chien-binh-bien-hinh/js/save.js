/* =====================================================================
   LƯU TIẾN TRÌNH & CHỈ SỐ NGƯỜI CHƠI
   Mỗi phe có hồ sơ riêng: cbbh_hv, cbbh_hg. Cài đặt chung: cbbh_settings
   Mọi lệnh đọc/ghi localStorage đều bọc try/catch.
   ===================================================================== */
(function () {
  'use strict';
  var root = (typeof window !== 'undefined') ? window : globalThis;
  var CB = root.CB;
  var BAL = CB.BAL;

  /* ---------- Kho lưu an toàn ---------- */
  var mem = {}; // dự phòng khi localStorage không dùng được
  CB.store = {
    get: function (k, def) {
      var raw = null;
      try { raw = root.localStorage ? root.localStorage.getItem(CB.SAVE_PREFIX + k) : null; } catch (e) { raw = null; }
      if (raw == null && mem[k] != null) raw = mem[k];
      if (raw == null) return def;
      try { return JSON.parse(raw); } catch (e) { return def; }
    },
    set: function (k, v) {
      var raw = JSON.stringify(v);
      mem[k] = raw;
      try { if (root.localStorage) root.localStorage.setItem(CB.SAVE_PREFIX + k, raw); } catch (e) { /* bỏ qua */ }
    },
    del: function (k) {
      delete mem[k];
      try { if (root.localStorage) root.localStorage.removeItem(CB.SAVE_PREFIX + k); } catch (e) { /* bỏ qua */ }
    }
  };

  /* ---------- Hồ sơ của một phe ---------- */
  CB.newProfile = function (faction) {
    return {
      v: 1, faction: faction,
      unlocked: 0,                 // màn cao nhất được chơi
      stars: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      best: [],                    // thời gian tốt nhất (giây)
      bolts: 0,
      upg: {},                     // cấp nâng cấp: {armor: 2, ...}
      skills: [],                  // kỹ năng đã mở
      vehs: ['racer'],             // xe đã mở
      upgOpen: [],                 // nâng cấp khoá đã mở (triple, pierce)
      equip: { veh: 'racer', s: [null, null] },
      done: false,                 // đã phá đảo
      playTime: 0
    };
  };
  CB.loadProfile = function (faction) {
    var p = CB.store.get(faction, null);
    var base = CB.newProfile(faction);
    if (!p || typeof p !== 'object') return base;
    for (var k in base) if (p[k] === undefined) p[k] = base[k];
    if (!p.equip || !p.equip.s) p.equip = base.equip;
    while (p.stars.length < 11) p.stars.push(0);
    return p;
  };
  CB.saveProfile = function (p) { CB.store.set(p.faction, p); };

  CB.loadSettings = function () {
    var s = CB.store.get('settings', null) || {};
    if (!s.diff || !BAL.modes[s.diff]) s.diff = 'thuong';
    if (s.auto === undefined) s.auto = true;
    if (s.sound === undefined) s.sound = true;
    if (s.shake === undefined) s.shake = true;
    return s;
  };
  CB.saveSettings = function (s) { CB.store.set('settings', s); };

  /* ---------- Mở khoá khi thắng màn ---------- */
  CB.applyUnlocks = function (p, idx) {
    var out = [];
    var u = CB.UNLOCKS[idx];
    if (!u) return out;
    if (u.skill && p.skills.indexOf(u.skill) < 0) {
      p.skills.push(u.skill);
      out.push('Kỹ năng mới: ' + CB.SKILLS[u.skill].icon + ' ' + CB.SKILLS[u.skill].name);
      // tự gắn vào ô trống
      if (!p.equip.s[0]) p.equip.s[0] = u.skill;
      else if (!p.equip.s[1]) p.equip.s[1] = u.skill;
    }
    if (u.veh && p.vehs.indexOf(u.veh) < 0) {
      p.vehs.push(u.veh);
      out.push('Dạng xe mới: ' + CB.VEHICLES[u.veh].name);
    }
    if (u.upg && p.upgOpen.indexOf(u.upg) < 0) {
      p.upgOpen.push(u.upg);
      out.push('Nâng cấp mới ở Xưởng: ' + CB.UPGRADES[u.upg].name);
    }
    return out;
  };

  /* ---------- Mua nâng cấp ---------- */
  CB.upgLevel = function (p, key) { return p.upg[key] || 0; };
  CB.upgCost = function (p, key) {
    var u = CB.UPGRADES[key], l = CB.upgLevel(p, key);
    return l >= u.cost.length ? null : u.cost[l];
  };
  CB.upgAvailable = function (p, key) {
    var u = CB.UPGRADES[key];
    return !u.locked || p.upgOpen.indexOf(key) >= 0;
  };
  CB.buyUpgrade = function (p, key) {
    if (!CB.upgAvailable(p, key)) return false;
    var c = CB.upgCost(p, key);
    if (c == null || p.bolts < c) return false;
    p.bolts -= c;
    p.upg[key] = CB.upgLevel(p, key) + 1;
    return true;
  };

  /* ---------- Chỉ số thực tế của người chơi ---------- */
  CB.playerStats = function (p) {
    var L = function (k) { return CB.upgLevel(p, k); };
    var tri = L('triple');
    return {
      maxHp: BAL.playerHP + 20 * L('armor'),
      dmgMul: (1 + 0.15 * L('gun')) * (p.faction === 'hg' ? 1 + BAL.darkDmgBonus : 1),
      rate: BAL.shotRate * (1 + 0.10 * L('rate')),
      speed: BAL.playerSpeed * (1 + 0.06 * L('engine')),
      orangeMul: 1 + 0.10 * L('orange'),
      giantDur: BAL.giantDuration + 3 * L('giant'),
      giantDmg: BAL.giantDmgMul * (1 + 0.10 * L('giant')),
      ramMul: 1 + 0.35 * L('ram'),
      pickup: BAL.pickupRange * (1 + 0.4 * L('magnet')),
      triple: tri > 0 ? [0, 0.4, 0.55, 0.7][tri] : 0,
      pierce: L('pierce')
    };
  };
})();
