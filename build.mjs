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
const SKIP = new Set(['dist', 'node_modules', 'functions']);
const COVER_NAMES = ['cover', 'thumb', 'thumbnail'];
const COVER_EXTS = ['.webp', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.avif'];
const JUNK = new Set(['.DS_Store', 'Thumbs.db', 'desktop.ini', 'game.json']);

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

const games = slugs
  .map(readGame)
  .filter((g) => !g.hidden)
  .sort((a, b) => a.order - b.order || a.title.localeCompare(b.title, 'vi'))
  .map(({ order, hidden, ...g }) => g);

const js = `// Tự động tạo bởi build.mjs, đừng sửa tay. Chạy lại: node build.mjs\nwindow.GAMES = ${JSON.stringify(games, null, 2)};\n`;
fs.writeFileSync(path.join(ROOT, 'games.js'), js);

// Tạo thư mục dist/ để đưa lên Cloudflare
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT);
for (const f of ['index.html', 'games.js', 'favicon.svg', '_headers']) {
  if (fs.existsSync(path.join(ROOT, f))) fs.copyFileSync(path.join(ROOT, f), path.join(OUT, f));
}
for (const slug of slugs) {
  fs.cpSync(path.join(ROOT, slug), path.join(OUT, slug), {
    recursive: true,
    filter: (src) => !JUNK.has(path.basename(src)),
  });
}

console.log(`✅ ${games.length} game → dist/`);
for (const g of games) console.log(`   • ${g.title}  (/${g.slug}/)${g.cover ? '' : '  [chưa có ảnh bìa]'}`);
