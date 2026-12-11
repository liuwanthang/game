// Tạo ảnh chia sẻ (og.jpg, 1200×630) cho trang chủ và từng game.
// Ảnh này hiện khi dán link lên Facebook, Zalo, Messenger, Threads…
//
// Chạy trên máy Mac (cần Google Chrome):  node _tools/make-og.mjs
// Chỉ tạo cho vài game:                   node _tools/make-og.mjs quan-pho-pho-co doi-canh-huyen-thoai
//
// Kết quả: <thư-mục-game>/og.jpg và og.jpg ở thư mục gốc. Commit các file này lên git;
// build.mjs sẽ tự gắn thẻ og:image trỏ tới chúng.
// Tuỳ chỉnh trong game.json:  "ogBadge": "Cho bé 7–12 tuổi"  (dòng nhãn màu cam trên ảnh)
//                                "ogTitle": "Vô Địch\nBóng Đá Làng"  (chọn chỗ xuống dòng cho tên game)

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const W = 1200, H = 630;
const SKIP = new Set(['dist', 'node_modules', 'functions']);
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fontLink = '<link href="https://fonts.googleapis.com/css2?family=Oswald:wght@700&family=Be+Vietnam+Pro:wght@600;700&display=block" rel="stylesheet">';
const logo = fs.readFileSync(path.join(ROOT, 'favicon.svg'), 'utf8');

function readGame(slug) {
  const dir = path.join(ROOT, slug);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  let extra = {};
  try { extra = JSON.parse(fs.readFileSync(path.join(dir, 'game.json'), 'utf8')); } catch {}
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const cover = fs.readdirSync(dir).find((f) => /^(cover|thumb|thumbnail)\.(webp|png|jpe?g|avif)$/i.test(f));
  return {
    slug, dir,
    title: extra.title || (t ? t[1].trim() : slug),
    description: extra.description || '',
    tags: extra.tags || [],
    badge: extra.ogBadge,
    ogTitle: extra.ogTitle,
    color: extra.color || '#101316',
    hidden: extra.hidden === true,
    order: Number.isFinite(extra.order) ? extra.order : 1e9,
    cover: cover ? path.join(dir, cover) : '',
  };
}

// Nhãn màu cam: ưu tiên game.json → độ tuổi trong mô tả → "Cả gia đình" → thể loại
function badgeOf(g) {
  if (g.badge) return g.badge;
  if (g.tags.includes('Trẻ em')) {
    const m = g.description.match(/bé\s+(\d+\s*[–-]\s*\d+|\d+)\s*tuổi/i);
    if (m) return /[–-]/.test(m[1]) ? `Cho bé ${m[1].replace(/\s*[–-]\s*/, '–')} tuổi` : `Cho bé từ ${m[1]} tuổi`;
    return 'Cho bé';
  }
  if (g.tags.includes('Gia đình')) return 'Cho cả gia đình';
  return g.tags.slice(0, 2).join(' · ');
}

const baseCss = `
html,body{margin:0;width:${W}px;height:${H}px;overflow:hidden;background:#101316}
body{position:relative;font-family:'Be Vietnam Pro',sans-serif;color:#f3ece0}
.brand{position:absolute;left:64px;top:52px;display:flex;align-items:center;gap:14px;font:700 30px/1 'Be Vietnam Pro';color:#fff;letter-spacing:.01em}
.brand svg{width:46px;height:46px}
.badge{display:inline-block;background:#ff8a3d;color:#14181c;font:700 26px/1 'Be Vietnam Pro';padding:13px 22px;border-radius:999px}
.sub{margin:0;font:600 27px/1.35 'Be Vietnam Pro';color:#e3d8c8;text-wrap:balance}
h1{text-wrap:balance}
`;

function gameHtml(g) {
  const len = [...g.title].length;
  const size = len > 20 ? 58 : len > 13 ? 66 : 80;
  const img = `url("${pathToFileURL(g.cover).href}")`;
  // Ảnh bìa hiện nguyên vẹn bên phải (nhiều ảnh bìa có sẵn chữ, cắt ra sẽ xấu),
  // nền là chính ảnh bìa làm mờ để giữ màu sắc riêng của từng game.
  return `<!doctype html><html><head><meta charset="utf-8">${fontLink}<style>${baseCss}
.blur{position:absolute;inset:-80px;background:${esc(g.color)} ${img} center/cover no-repeat;filter:blur(42px) saturate(1.25) brightness(.36)}
.fade{position:absolute;inset:0;background:linear-gradient(90deg,#101316e6 0,#101316b3 420px,#10131600 760px)}
.shot{position:absolute;right:48px;top:115px;width:640px;height:400px;border-radius:22px;background:${img} center/cover no-repeat;box-shadow:0 30px 80px #000c,0 0 0 2px #ffffff1f}
.txt{position:absolute;left:56px;bottom:56px;width:430px}
.sub{font-size:24px}
h1{margin:20px 0 14px;font:700 ${size}px/1.05 Oswald,sans-serif;text-transform:uppercase;letter-spacing:.01em;text-shadow:0 4px 28px #000c}
</style></head><body>
<div class="blur"></div><div class="fade"></div><div class="shot"></div>
<div class="brand">${logo}<span>game.endfa.vn</span></div>
<div class="txt"><span class="badge">${esc(badgeOf(g))}</span><h1>${(g.ogTitle || g.title).split("\n").map(esc).join("<br>")}</h1>
<p class="sub">Chơi ngay trên trình duyệt<br>Không cần cài đặt</p></div>
</body></html>`;
}

function homeHtml(games) {
  const tiles = games.filter((g) => g.cover).slice(0, 12)
    .map((g) => `<div style="background-image:url('${pathToFileURL(g.cover).href}')"></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8">${fontLink}<style>${baseCss}
.wall{position:absolute;inset:-40px -60px;display:grid;grid-template-columns:repeat(4,1fr);gap:14px;transform:rotate(-4deg) scale(1.08);opacity:.55}
.wall div{aspect-ratio:16/10;background:center/cover no-repeat;border-radius:14px}
.fade{position:absolute;inset:0;background:radial-gradient(70% 85% at 50% 55%,#101316f2 0,#101316d9 45%,#10131666 100%)}
.txt{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:0}
.txt svg{width:84px;height:84px;margin-bottom:18px}
.txt .sub{max-width:860px}
h1{margin:18px 0 14px;font:700 112px/1 Oswald,sans-serif;text-transform:uppercase;letter-spacing:.02em}
.brand{left:50%;top:auto;bottom:44px;transform:translateX(-50%);font-size:26px;color:#ff8a3d}
.brand svg{display:none}
</style></head><body>
<div class="wall">${tiles}</div><div class="fade"></div>
<div class="txt">${logo}<span class="badge">${games.length} game miễn phí</span><h1>Trò Chơi</h1>
<p class="sub">Game cho bé, nhập vai, chiến thuật, đua xe… chơi ngay trên trình duyệt, không cần cài đặt</p></div>
<div class="brand">${logo}<span>game.endfa.vn</span></div>
</body></html>`;
}

function render(html, outJpg) {
  const htmlFile = path.join(TMP, path.basename(path.dirname(outJpg)) + '.html');
  const png = htmlFile.replace(/\.html$/, '.png');
  fs.writeFileSync(htmlFile, html);
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
    `--window-size=${W},${H}`, '--virtual-time-budget=5000', '--allow-file-access-from-files',
    `--screenshot=${png}`, pathToFileURL(htmlFile).href,
  ], { stdio: 'ignore' });
  execFileSync('sips', ['-s', 'format', 'jpeg', '-s', 'formatOptions', '82', png, '--out', outJpg], { stdio: 'ignore' });
}

const only = process.argv.slice(2);
const games = fs.readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !/^[._]/.test(d.name) && !SKIP.has(d.name))
  .map((d) => d.name)
  .filter((s) => fs.existsSync(path.join(ROOT, s, 'index.html')))
  .map(readGame)
  .filter((g) => !g.hidden)
  .sort((a, b) => a.order - b.order);

for (const g of games) {
  if (only.length && !only.includes(g.slug)) continue;
  if (!g.cover) { console.log(`   – ${g.slug}: chưa có cover, bỏ qua`); continue; }
  render(gameHtml(g), path.join(g.dir, 'og.jpg'));
  console.log(`   • ${g.slug}/og.jpg  [${badgeOf(g)}]`);
}
if (!only.length || only.includes('home')) {
  render(homeHtml(games), path.join(ROOT, 'og.jpg'));
  console.log('   • og.jpg (trang chủ)');
}
fs.rmSync(TMP, { recursive: true, force: true });
