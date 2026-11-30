// Gộp các file JS đã biên dịch thành dist/game.js và chép thư mục public/ sang dist/.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const tsconfig = JSON.parse(fs.readFileSync(path.join(root, 'tsconfig.json'), 'utf8'));
const dist = path.join(root, 'dist');
fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist, { recursive: true });

const buildId = new Date().toISOString().replace(/[-:T.Z]/g, '').slice(0, 14);
const parts = tsconfig.files.map((f) => {
  const js = path.join(root, 'build/js', path.basename(f).replace(/\.ts$/, '.js'));
  return `// ---- ${path.basename(f)} ----\n` + fs.readFileSync(js, 'utf8');
});
const bundle = `(() => {\n"use strict";\nconst BUILD_ID = "${buildId}";\n${parts.join('\n')}\n})();\n`;
fs.writeFileSync(path.join(dist, 'game.js'), bundle);

fs.cpSync(path.join(root, 'public'), dist, { recursive: true });
for (const f of ['sw.js', 'index.html']) {
  const p = path.join(dist, f);
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').replaceAll('__BUILD__', buildId));
}
console.log(`Đã build vào dist/ (bản ${buildId}, game.js ${(bundle.length / 1024).toFixed(1)} KB)`);
