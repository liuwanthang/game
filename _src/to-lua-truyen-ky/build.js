// Gộp toàn bộ nguồn thành 1 file index.html (không cần thư viện ngoài)
//   node build.js        → tạo dist/index.html
//   node build.js --hub  → tạo xong chép luôn sang thư mục game của trang tổng hợp (../../to-lua-truyen-ky)
const fs = require('fs'), path = require('path');
const src = path.join(__dirname, 'src');
const js = fs.readdirSync(path.join(src, 'js')).filter((f) => f.endsWith('.js')).sort()
  .map((f) => `// ---- ${f}\n` + fs.readFileSync(path.join(src, 'js', f), 'utf8')).join('\n');
const css = fs.readFileSync(path.join(src, 'style.css'), 'utf8');
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8');
html = html.replace('/*STYLE*/', () => css).replace('/*SCRIPTS*/', () => js.replace(/<\/script/gi, '<\\/script'));
fs.mkdirSync(path.join(__dirname, 'dist'), { recursive: true });
fs.writeFileSync(path.join(__dirname, 'dist', 'index.html'), html);
console.log('dist/index.html', (html.length / 1024).toFixed(1) + ' KB');
if (process.argv.includes('--hub')) {
  const target = path.resolve(__dirname, '../../to-lua-truyen-ky');
  fs.mkdirSync(target, { recursive: true });
  fs.copyFileSync(path.join(__dirname, 'dist', 'index.html'), path.join(target, 'index.html'));
  console.log('Đã chép sang ' + target);
}
