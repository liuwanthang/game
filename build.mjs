// Quét các thư mục game và tạo website vào thư mục dist/
// Chạy:  node build.mjs
// Cloudflare Pages: Build command = node build.mjs, Build output directory = dist
//
// Mỗi thư mục con có index.html được tính là một game.
// Thông tin game được lấy tự động từ index.html của game:
//   <title>                      → tên game
//   <meta name="description">    → mô tả
//   <meta name="theme-color">    → màu nền ảnh bìa tự tạo
// Ảnh bìa: đặt file cover.png / cover.jpg / cover.webp / cover.svg trong thư mục game.
// Tuỳ chọn: file game.json trong thư mục game để ghi đè thông tin, ví dụ:
//   { "title": "...", "description": "...", "tags": ["Hành động"], "icon": "⚔️",
//     "color": "#ff8a2a", "order": 1, "hidden": false }

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(ROOT, 'dist');
// Địa chỉ website, dùng cho thẻ chia sẻ (og:*) và sitemap.xml
const SITE = (process.env.SITE_URL || 'https://game.endfa.vn').replace(/\/+$/, '');
const SKIP = new Set(['dist', 'node_modules', 'functions']);
const COVER_NAMES = ['cover', 'thumb', 'thumbnail'];
const COVER_EXTS = ['.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.avif'];
// Không đưa lên web: file rác của hệ điều hành, file cấu hình và ghi chú của game
const JUNK = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini', 'game.json', '_headers', '_redirects', 'README.md']);

// Cloudflare chỉ đọc _headers ở thư mục gốc, nên gộp _headers của từng game vào đó
// và thêm tiền tố /<thư-mục-game> cho mỗi đường dẫn.
// Cloudflare chỉ cho tối đa 100 quy tắc trong _headers (quá là deploy lỗi 100324), nên bỏ các quy tắc
// chỉ ghi "Cache-Control: no-cache": mặc định Cloudflare đã trả "public, max-age=0, must-revalidate",
// trình duyệt cũng luôn hỏi lại server trước khi dùng bản cũ.
const MAX_HEADER_RULES = 100;
const isDefaultCache = (b) => b.headers.every((h) => /^\s*cache-control\s*:\s*no-cache\s*$/i.test(h));
function gameHeaders(slug) {
  const file = path.join(ROOT, slug, '_headers');
  if (!fs.existsSync(file)) return '';
  // Tách thành các khối: một dòng đường dẫn, theo sau là các dòng header thụt lề
  const blocks = [];
  for (const line of fs.readFileSync(file, 'utf8').split(/\r?\n/)) {
    if (line.startsWith('/')) blocks.push({ url: line.trim(), headers: [] });
    else if (/^\s+\S/.test(line) && blocks.length) blocks.at(-1).headers.push(line.trimEnd());
  }
  const kept = blocks.filter((b) => !isDefaultCache(b));
  if (!kept.length) return '';
  const out = [`# ${slug}/_headers`];
  for (const b of kept) {
    const urls = [`/${slug}${b.url}`];
    // index.html được phục vụ ở địa chỉ thư mục (/game/), nên áp dụng cho cả hai
    if (b.url.endsWith('/index.html')) urls.push(`/${slug}${b.url.slice(0, -'index.html'.length)}`);
    for (const u of urls) out.push(u, ...b.headers);
  }
  return out.join('\n') + '\n';
}

const decode = (s) =>
  s.replace(/&(#x?[0-9a-f]+|amp|lt|gt|quot|apos|nbsp);/gi, (m, e) => {
    const k = e.toLowerCase();
    if (k[0] === '#') return String.fromCodePoint(k[1] === 'x' ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10));
    return { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }[k];
  }).replace(/\s+/g, ' ').trim();

function readMeta(html) {
  const meta = {};
  for (const tag of html.match(/<meta\b[^>]*>/gi) || []) {
    const attrs = {};
    for (const [, k, , a, b, c] of tag.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attrs[k.toLowerCase()] = a ?? b ?? c;
    }
    const key = (attrs.name || attrs.property || '').toLowerCase();
    if (key && attrs.content != null && !(key in meta)) meta[key] = decode(attrs.content);
  }
  const t = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  return { title: t ? decode(t[1]) : '', meta };
}

function findCover(dir, slug, meta) {
  const files = fs.readdirSync(dir);
  for (const name of COVER_NAMES) {
    for (const ext of COVER_EXTS) {
      const f = files.find((x) => x.toLowerCase() === name + ext);
      if (f) return `${encodeURIComponent(slug)}/${encodeURIComponent(f)}`;
    }
  }
  const og = meta['og:image'];
  if (og) return /^(https?:)?\/\//.test(og) ? og : `${encodeURIComponent(slug)}/${og.replace(/^\.?\//, '')}`;
  return '';
}

function readGame(slug) {
  const dir = path.join(ROOT, slug);
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  const { title, meta } = readMeta(html);
  let extra = {};
  const jsonPath = path.join(dir, 'game.json');
  if (fs.existsSync(jsonPath)) {
    try {
      extra = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
    } catch (e) {
      console.warn(`⚠️  ${slug}/game.json không hợp lệ, bỏ qua: ${e.message}`);
    }
  }
  return {
    slug,
    url: `${encodeURIComponent(slug)}/`,
    title: extra.title || title || slug,
    description: extra.description || meta.description || meta['og:description'] || '',
    tags: Array.isArray(extra.tags) ? extra.tags.map(String) : [],
    icon: extra.icon || '',
    color: extra.color || meta['theme-color'] || '',
    cover: extra.cover ? `${encodeURIComponent(slug)}/${extra.cover}` : findCover(dir, slug, meta),
    order: Number.isFinite(extra.order) ? extra.order : 1e9,
    hidden: extra.hidden === true,
  };
}

const slugs = fs
  .readdirSync(ROOT, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !/^[._]/.test(d.name) && !SKIP.has(d.name))
  .map((d) => d.name)
  .filter((name) => fs.existsSync(path.join(ROOT, name, 'index.html')));

const all = slugs.map(readGame);
const games = all
  .filter((g) => !g.hidden)
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'vi'))
  .map(({ order, hidden, ...g }) => g);

const js = `// Tự động tạo bởi build.mjs, đừng sửa tay. Chạy lại: node build.mjs\nwindow.GAMES = ${JSON.stringify(games, null, 2)};\n`;
fs.writeFileSync(path.join(ROOT, 'games.js'), js);

// Tạo thư mục dist/ để đưa lên Cloudflare
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of ['index.html', 'games.js', 'favicon.svg', '_redirects', 'og.jpg', 'robots.txt']) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
const headers = [];
if (fs.existsSync(path.join(ROOT, '_headers'))) headers.push(fs.readFileSync(path.join(ROOT, '_headers'), 'utf8').trimEnd() + '\n');
for (const slug of slugs) {
  fs.cpSync(path.join(ROOT, slug), path.join(OUT, slug), {
    recursive: true,
    filter: (src) => !JUNK.has(path.basename(src)),
  });
  const h = gameHeaders(slug);
  if (h) headers.push(h);
}
if (headers.length) {
  const text = headers.join('\n');
  const rules = text.split('\n').filter((l) => /^(\/|https?:\/\/)/.test(l)).length;
  if (rules > MAX_HEADER_RULES) {
    console.error(`❌ _headers có ${rules} quy tắc, Cloudflare chỉ cho tối đa ${MAX_HEADER_RULES}. Hãy gộp bớt bằng dấu *, ví dụ /js/*.`);
    process.exit(1);
  }
  fs.writeFileSync(path.join(OUT, '_headers'), text);
}

// ── Thẻ chia sẻ (Facebook, Zalo, Messenger, Threads…) + sitemap ──────────────
// Ảnh chia sẻ: og.jpg 1200×630 trong thư mục game (tạo bằng: node _tools/make-og.mjs),
// nếu chưa có thì dùng ảnh bìa. Thẻ nào game đã tự khai báo thì giữ nguyên.
const attr = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
const clip = (s, n) => {
  if (s.length <= n) return s;
  const cut = s.lastIndexOf(' ', n - 1);
  return s.slice(0, cut > 0 ? cut : n - 1) + '…';
};

function injectMeta(file, { title, description, url, image }) {
  if (!fs.existsSync(file)) return;
  let html = fs.readFileSync(file, 'utf8');
  const { meta } = readMeta(html);
  const tags = [];
  if (!/<link\b[^>]*rel=["']?canonical/i.test(html)) tags.push(`<link rel="canonical" href="${attr(url)}">`);
  const add = (attrName, key, value) => {
    if (value && !(key in meta)) tags.push(`<meta ${attrName}="${key}" content="${attr(value)}">`);
  };
  add('property', 'og:type', 'website');
  add('property', 'og:site_name', 'Trò Chơi · game.endfa.vn');
  add('property', 'og:locale', 'vi_VN');
  add('property', 'og:title', title);
  add('property', 'og:description', description);
  add('property', 'og:url', url);
  if (image) {
    add('property', 'og:image', image.url);
    if (image.width) add('property', 'og:image:width', String(image.width));
    if (image.height) add('property', 'og:image:height', String(image.height));
    add('property', 'og:image:alt', title);
  }
  add('name', 'twitter:card', image ? 'summary_large_image' : 'summary');
  add('name', 'twitter:title', title);
  add('name', 'twitter:description', description);
  if (image) add('name', 'twitter:image', image.url);
  if (!tags.length) return;
  const block = `<!-- build.mjs: thẻ chia sẻ -->\n${tags.join('\n')}\n`;
  html = /<\/head>/i.test(html) ? html.replace(/<\/head>/i, `${block}</head>`) : block + html;
  fs.writeFileSync(file, html);
}

function shareImage(slug, cover) {
  const dir = slug ? path.join(ROOT, slug) : ROOT;
  const base = slug ? `${SITE}/${encodeURIComponent(slug)}` : SITE;
  if (fs.existsSync(path.join(dir, 'og.jpg'))) return { url: `${base}/og.jpg`, width: 1200, height: 630 };
  if (!cover) return null;
  return { url: /^(https?:)?\/\//.test(cover) ? cover : `${SITE}/${cover}` };
}

for (const g of all) {
  injectMeta(path.join(OUT, g.slug, 'index.html'), {
    title: `${g.title} – Chơi ngay trên trình duyệt`,
    description: clip(g.description || `${g.title}: chơi ngay trên trình duyệt, không cần cài đặt.`, 200),
    url: `${SITE}/${g.url}`,
    image: shareImage(g.slug, g.cover),
  });
}
{
  const { meta } = readMeta(fs.readFileSync(path.join(OUT, 'index.html'), 'utf8'));
  injectMeta(path.join(OUT, 'index.html'), {
    title: `Trò Chơi – ${games.length} game chơi ngay trên trình duyệt`,
    description: meta.description || 'Chơi ngay trên trình duyệt, không cần cài đặt.',
    url: `${SITE}/`,
    image: shareImage('', ''),
  });
}

// Cloudflare Web Analytics: đếm lượt xem ẩn danh, không cookie, không dữ liệu cá nhân.
// Token này công khai (vốn nằm trong HTML). Build với CF_BEACON_TOKEN= (rỗng) để tắt, ví dụ khi thử trên máy.
const CF_BEACON_TOKEN = process.env.CF_BEACON_TOKEN ?? 'b1d323bf81124bf592733a2863f2ca80';
function injectBeacon(file) {
  if (!CF_BEACON_TOKEN || !fs.existsSync(file)) return;
  let html = fs.readFileSync(file, 'utf8');
  if (html.includes('static.cloudflareinsights.com/beacon')) return;
  const tag = `<!-- Cloudflare Web Analytics --><script type='module' src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "${attr(CF_BEACON_TOKEN)}"}'></script><!-- End Cloudflare Web Analytics -->\n`;
  const end = html.toLowerCase().lastIndexOf('</body>');
  html = end >= 0 ? html.slice(0, end) + tag + html.slice(end) : html + '\n' + tag;
  fs.writeFileSync(file, html);
}
injectBeacon(path.join(OUT, 'index.html'));
for (const g of all) injectBeacon(path.join(OUT, g.slug, 'index.html'));

const sitemap = [`${SITE}/`, ...games.map((g) => `${SITE}/${g.url}`)];
fs.writeFileSync(
  path.join(OUT, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap
    .map((u) => `  <url><loc>${attr(u)}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
);
if (!fs.existsSync(path.join(OUT, 'robots.txt'))) {
  fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
}

console.log(`✅ ${games.length} game → dist/`);
for (const g of games) console.log(`   • ${g.title}  (/${g.slug}/)${g.cover ? '' : '  [chưa có ảnh bìa]'}`);
