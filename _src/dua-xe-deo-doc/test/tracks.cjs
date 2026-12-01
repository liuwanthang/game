// Sinh và kiểm tra 30 đường đua: chiều dài, cua gắt nhất, số vật thể
// Chạy: node _src/dua-xe-deo-doc/test/tracks.cjs
const DX = require('./load.cjs')();
for (let i = 0; i < 30; i++) {
  const T = DX.buildTrack(i);
  let minR = 1e9; for (const p of T.pts) minR = Math.min(minR, p.rad);
  const c = {}; for (const o of T.objects) c[o.type] = (c[o.type] || 0) + 1;
  console.log(String(i + 1).padStart(2), T.name.padEnd(20), 'dài', T.length, 'rộng', T.width.toFixed(0), 'cua gắt nhất R', minR.toFixed(0), JSON.stringify(c));
}
