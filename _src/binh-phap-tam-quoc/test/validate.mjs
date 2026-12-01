import { load } from './load.mjs';
const BP = load();
let bad = 0;
for (const b of BP.BATTLES) {
  const W = b.map[0].length;
  b.map.forEach((r, y) => { if (r.length !== W) { console.log(b.id, 'row', y, 'len', r.length); bad++; } });
  for (const r of b.map) for (const ch of r) if (!BP.TERRAIN[ch] && !'PNXiscamwkeGBR'.includes(ch)) { console.log(b.id, 'bad char', ch); bad++; }
  const pm = BP.Engine.parseMap(b);
  const P = pm.marks.filter(m => m.ch === 'P').length;
  const need = b.deploy;
  if (P < need) { console.log(b.id, 'P', P, '<', need); bad++; }
  const gens = pm.marks.filter(m => m.ch === 'G').length;
  if (gens !== (b.gens || []).length) { console.log(b.id, 'G count', gens, (b.gens||[]).length); bad++; }
  const B = pm.marks.filter(m => m.ch === 'B').length;
  if ((B > 0) !== !!b.boss) { console.log(b.id, 'boss mismatch'); bad++; }
  if ((b.win === 'escape' || b.win === 'stopFlee') && !pm.marks.some(m => m.ch === 'X')) { console.log(b.id, 'no X'); bad++; }
  if (b.rein && !pm.marks.some(m => m.ch === 'R')) { console.log(b.id, 'rein but no R'); bad++; }
  if (b.npc && !pm.marks.some(m => m.ch === 'N')) { console.log(b.id, 'npc no N'); bad++; }
  // connectivity (foot unit) from first P to every mark
  const start = pm.marks.find(m => m.ch === 'P');
  const seen = new Set([start.y * 100 + start.x]); const q = [[start.x, start.y]];
  while (q.length) { const [x, y] = q.shift(); for (const [dx, dy] of [[1,0],[-1,0],[0,1],[0,-1]]) { const nx=x+dx, ny=y+dy; if (nx<0||ny<0||nx>=pm.W||ny>=pm.H) continue; if (BP.TERRAIN[pm.tiles[ny][nx]].cost>=99) continue; const k=ny*100+nx; if (seen.has(k)) continue; seen.add(k); q.push([nx,ny]); } }
  for (const m of pm.marks) if (!seen.has(m.y*100+m.x)) { console.log(b.id, 'unreachable', m.ch, m.x, m.y); bad++; }
  const foes = pm.marks.filter(m => 'iscamwkeGB'.includes(m.ch)).length;
  console.log(b.id.padEnd(4), (b.name).padEnd(22), 'size', pm.W+'x'+pm.H, 'P', P, 'deploy', need, 'foes', foes, 'rein', (b.rein||[]).reduce((a,r)=>a+r.u.length,0), 'mult', BP.enemyMult(b.idx, b.challenge).toFixed(2));
}
// join schedule vs deploy
for (const b of BP.STORY_BATTLES) {
  const n = Object.values(BP.GENERALS).filter(g => g.join <= b.idx).length;
  if (n < b.deploy) { console.log(b.id, 'roster', n, '< deploy', b.deploy); bad++; }
}
console.log(bad ? `❌ ${bad} lỗi` : '✅ bản đồ hợp lệ');
