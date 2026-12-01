// Đường cong độ khó: cho máy lái xe người chơi với hiệu năng = AI × hệ số, xem về hạng mấy.
// Chạy: node _src/dua-xe-deo-doc/test/balance.cjs [danh sách chặng 0-29]
const DX = require('./load.cjs')();
const stages = process.argv[2] ? process.argv[2].split(',').map(Number) : [0, 2, 3, 6, 12, 18, 24, 29];
for (const s of stages) {
  const ai = DX.stageAI(s);
  const row = [];
  for (const m of [0.94, 1.0, 1.06, 1.12]) {
    const race = new DX.Race({ stage: s, mode: 'race', diff: 'thuong', bot: true,
      player: { def: DX.CARS[0], stats: DX.aiStats(ai.perf * m), color: '#fff' } });
    let g = 0; while (race.state !== 'done' && g++ < 60 * 60 * 8) race.step(1 / 60, null);
    row.push(`×${m}: hạng ${race.player.place} (${race.player.finishTime.toFixed(0)}s)`);
  }
  console.log('Chặng', String(s + 1).padStart(2), 'AI', ai.perf.toFixed(2), 'sức mạnh', DX.powerIndex(DX.aiStats(ai.perf)), '|', row.join(' | '));
}
