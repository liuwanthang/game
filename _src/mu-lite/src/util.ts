// Hàm tiện ích dùng chung.

const TAU = Math.PI * 2;

function clamp(v: number, a: number, b: number): number { return v < a ? a : v > b ? b : v; }
function rand(a: number, b: number): number { return a + Math.random() * (b - a); }
function randInt(a: number, b: number): number { return Math.floor(rand(a, b + 1)); }
function chance(p: number): boolean { return Math.random() < p; }
function pick<T>(arr: T[]): T { return arr[Math.floor(Math.random() * arr.length)]; }
function dist(ax: number, ay: number, bx: number, by: number): number { return Math.hypot(ax - bx, ay - by); }
function lerp(a: number, b: number, t: number): number { return a + (b - a) * t; }
function uid(): string { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }

/** Số có dấu chấm ngăn cách hàng nghìn: 12345 -> "12.345". */
function fmt(n: number): string {
  const s = Math.floor(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return n < 0 ? '-' + s : s;
}
/** Số rút gọn: 1250000 -> "1,25tr". */
function fmtShort(n: number): string {
  if (n >= 1e9) return (n / 1e9).toFixed(2).replace('.', ',') + 'tỷ';
  if (n >= 1e6) return (n / 1e6).toFixed(2).replace('.', ',') + 'tr';
  if (n >= 1e4) return (n / 1e3).toFixed(1).replace('.', ',') + 'k';
  return fmt(n);
}
function escapeHtml(s: string): string {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

/** Bộ sinh số ngẫu nhiên có hạt giống, để map luôn sinh giống nhau. */
function seededRng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashStr(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** Trộn màu hex với đen (k<0) hoặc trắng (k>0). */
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  if (k >= 0) { r += (255 - r) * k; g += (255 - g) * k; b += (255 - b) * k; }
  else { r *= 1 + k; g *= 1 + k; b *= 1 + k; }
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}
