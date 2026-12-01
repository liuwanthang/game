// Mô phỏng kinh tế: người chơi "khá" cần sức mạnh xe ≥ AI × NEED để về nhất.
// Chạy: node _src/dua-xe-deo-doc/test/economy.cjs [NEED=1.06] [de|thuong|kho]
// Mô phỏng tiến trình kinh tế của một người chơi "khá": cần chỉ số xe ≥ AI × NEED để về nhất
const load = require('./load.cjs');
const DX = load();
const NEED = +(process.argv[2] || 1.06), DIFF = process.argv[3] || 'thuong';
const CB = DX.CB; Object.assign(CB, JSON.parse(process.argv[4] || '{}')); const diff = CB.DIFF[DIFF];
const PI = (s) => DX.powerIndex(s) / 100;
let money = 0, carI = 0, up = { dc: 0, hs: 0, lop: 0, nitro: 0, than: 0 };
const owned = [0];
const won = new Array(30).fill(false);
let races = 0, time = 0, log = [];
const playerPI = () => PI(DX.carStats(DX.CARS[carI], up));
const lens = [];
for (let i = 0; i < 30; i++) lens.push(DX.buildTrack(i).length);
function raceTime(i) { const ai = DX.stageAI(i); return DX.stageParams(i).laps * lens[i] / (400 * ai.perf * 0.78) + 20; }
function place(i) {
  const r = playerPI() / (DX.stageAI(i).perf * diff.ai);
  if (r >= NEED) return 1; if (r >= NEED - 0.03) return 2; if (r >= NEED - 0.06) return 3;
  if (r >= 0.97) return 4; if (r >= 0.93) return 6; return 8;
}
function play(i) {
  const p = place(i); races++; time += raceTime(i);
  const base = DX.stageReward(i);
  let m = base * CB.REWARD_POS[p - 1] * diff.reward + base * CB.COIN_VALUE * 15;
  if (p === 1 && !won[i]) { m += base * CB.FIRST_WIN_BONUS * diff.reward; won[i] = true; }
  money += m; return p;
}
function shop() {
  const cupOpen = Math.floor(cur / 6);
  const next = carI + 1;
  if (next < 8 && DX.CARS[next].cup <= cupOpen && money >= DX.CARS[next].price * 1.3) {
    money -= DX.CARS[next].price; carI = next; up = { dc: 0, hs: 0, lop: 0, nitro: 0, than: 0 };
    log.push(`  mua xe ${DX.CARS[next].name} (race ${races}, chặng ${cur+1})`);
  }
  // để dành tiền nếu sắp đủ mua xe mới
  const saving = next < 8 && DX.CARS[next].cup <= cupOpen && money >= DX.CARS[next].price * 0.7;
  for (;;) {
    let best = null;
    DX.PARTS.forEach((P, k) => {
      const l = up[P.id]; if (l >= CB.UP_MAX) return;
      const cost = DX.upgradeCost(carI, k, l);
      const u2 = { ...up, [P.id]: l + 1 };
      const gain = PI(DX.carStats(DX.CARS[carI], u2)) - playerPI() + (P.id === 'nitro' || P.id === 'than' ? 0.004 : 0);
      const eff = gain / cost;
      if (!best || eff > best.eff) best = { P, cost, eff };
    });
    if (saving && place(cur) > 1) return;
    if (best && money >= best.cost) { money -= best.cost; up[best.P.id]++; continue; }
    return;
  }
}
let cur = 0, grind = 0;
const stageLog = [];
while (cur < 30 && races < 2000) {
  shop();
  const p = play(cur);
  if (p <= 3 && !stageLog[cur]) stageLog[cur] = { races, time };
  if (p === 1) { stageLog[cur] = { races, time, pi: playerPI(), car: DX.CARS[carI].name }; cur++; }
  else {
    // cày lại chặng cao nhất đã thắng
    let g = cur - 1; while (g > 0 && place(g) > 1) g--;
    if (g >= 0) { play(g); grind++; }
  }
}
stageLog.forEach((s, i) => { if (s) console.log(String(i + 1).padStart(2), 'ai', (DX.stageAI(i).perf*diff.ai).toFixed(2), 'need', (DX.stageAI(i).perf*diff.ai*NEED).toFixed(2), '→ thắng ở race', s.races, 'giờ', (s.time / 3600).toFixed(2), 'PI', s.pi && s.pi.toFixed(2), s.car || ''); });
console.log(log.join('\n'));
console.log('Tổng race', races, 'cày', grind, 'giờ', (time / 3600).toFixed(2), 'tiền dư', Math.round(money), 'up', JSON.stringify(up));
