// Gộp các màn đã sinh (tools/out/L*.json) thành js/levels.js
// Chạy: node tools/pack.mjs
import fs from 'fs';
import path from 'path';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const D = require('../js/data.js');
const dir = path.dirname(new URL(import.meta.url).pathname);
const levels = [];
for (let n = 1; n <= 60; n++) {
  const f = path.join(dir, 'out', 'L' + n + '.json');
  if (!fs.existsSync(f)) { if (process.argv[2] === '--partial') { const f1 = path.join(dir, 'out', 'L1.json'); const L = JSON.parse(fs.readFileSync(f1, 'utf8')); levels.push({ id: n, name: D.LEVEL_NAMES[n - 1], zone: Math.ceil(n / 12), map: L.map, guards: L.guards, skills: L.skills, par: L.par, opt: L.opt, optAll: L.optAll, sol: L.sol }); continue; } console.error('Thiếu màn', n); process.exit(1); }
  const L = JSON.parse(fs.readFileSync(f, 'utf8'));
  levels.push({
    id: n, name: D.LEVEL_NAMES[n - 1], zone: Math.ceil(n / 12),
    map: L.map, guards: L.guards, skills: L.skills,
    par: L.par, opt: L.opt, optAll: L.optAll, sol: L.sol,
  });
}
let out = '// Tự sinh bởi tools/pack.mjs từ tools/out/*.json. Mỗi màn đã được bộ giải kiểm tra là giải được.\n';
out += '// map: # tường, . sàn, * chỗ nấp, ~ nước, = quầy thấp, _ sàn trơn, B thùng, F cá lớn, o cá nhỏ, c vòng cổ, S ổ mèo, E lối ra, 1-4 ống chui\n';
out += '(function (root) {\n  const LEVELS = [\n';
for (const L of levels) {
  out += '    {\n';
  out += `      id: ${L.id}, name: ${JSON.stringify(L.name)}, zone: ${L.zone}, par: ${L.par}, opt: ${L.opt}, optAll: ${L.optAll},\n`;
  out += '      map: [\n' + L.map.map((r) => '        ' + JSON.stringify(r) + ',').join('\n') + '\n      ],\n';
  out += '      guards: ' + JSON.stringify(L.guards) + ',\n';
  out += '      skills: ' + JSON.stringify(L.skills) + ',\n';
  out += '      sol: ' + JSON.stringify(L.sol) + ',\n';
  out += '    },\n';
}
out += '  ];\n  root.MEO_LEVELS = LEVELS;\n  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS;\n})(typeof window !== \'undefined\' ? window : globalThis);\n';
fs.writeFileSync(path.join(dir, '..', 'js', 'levels.js'), out);
console.log('Đã ghi js/levels.js,', levels.length, 'màn,', (out.length / 1024).toFixed(1), 'KB');
