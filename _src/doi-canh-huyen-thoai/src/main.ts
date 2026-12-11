// Khởi động game và vòng lặp chính.

declare const BUILD_ID: string;

let lastTs = 0;
function step(dt: number) {
  G.time += dt;
  G.player.playTime += dt;
  updateAuto(dt);
  updatePlayer(dt);
  updateMons(dt);
  updateProjectiles(dt);
  updateMisc(dt);
  updateRift(dt);
}
function frame(ts: number) {
  const dt = Math.min(0.05, Math.max(0, (ts - lastTs) / 1000));
  lastTs = ts;
  if (G.running && G.player && G.map) {
    step(dt);
    updateHud(dt);
    renderMinimap(dt);
    tickSave();
  }
  render();
  requestAnimationFrame(frame);
}

function boot() {
  initRender();
  initUi();
  initInput();
  if ('serviceWorker' in navigator && location.protocol === 'https:' && !(window as any).__SINGLE__) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* không bắt buộc */ });
  }
  if (/[?&]debug\b/.test(location.search)) {
    (window as any).__dbg = { G, setAuto, gainExp, enterMap, D, castSkill, makeEquip, makeStack, addToBag, tryUpgrade, saveNow, loadSlot, startGame, createPlayer, writeSlot, upgradeRule, updateAuto, MAPS, step, computeStats, invalidateStats, enterRift, itemGain, sortBag, equipBest, autoShop, getRift: () => rift, RIFT_DIFFS };
  }
  showSelect();
  requestAnimationFrame((ts) => { lastTs = ts; frame(ts); });
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
else boot();
