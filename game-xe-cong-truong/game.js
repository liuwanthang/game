/* Bé Lái Xe Công Trường — game lái xe công trường cho bé 2 tuổi.
   Không thư viện ngoài. Vẽ mọi thứ bằng Canvas 2D, âm thanh bằng Web Audio,
   giọng nói bằng Web Speech API (tiếng Việt). */
'use strict';
(function () {

// ---------- Cơ bản ----------
const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
let W = 800, H = 500, S = 1, DPR = 1, GY = 340;
let SAFE = { l: 0, r: 0, t: 0, b: 0 };
let WORLD_W = 3650;
const OUT = '#3b2b20';
const TAU = Math.PI * 2;
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const ease = t => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];
const dist = (x1, y1, x2, y2) => Math.hypot(x1 - x2, y1 - y2);
let T = 0;

const TYPES = ['xuc', 'cau', 'ben', 'tron', 'lu'];
const INFO = {
  xuc:  { name: 'Máy xúc', col: '#FFC21A', alt: '#FF7A1A', spot: 'mound', off: 125,
          hello: 'Máy xúc đây! Đi xúc đất nào!', go: 'Đi tới đống đất nào!' },
  cau:  { name: 'Máy cẩu', col: '#FF8A1F', alt: '#F0388F', spot: 'house', off: 65,
          hello: 'Máy cẩu đây! Đi xây nhà nào!', go: 'Đi tới ngôi nhà nào!' },
  ben:  { name: 'Xe ben', col: '#2F8CFF', alt: '#14B8A6', spot: 'pit', off: -80,
          hello: 'Xe ben đây! Đi đổ cát nào!', go: 'Đi tới cái hố nào!' },
  tron: { name: 'Xe trộn bê tông', col: '#34C759', alt: '#8B5CF6', spot: 'slab', off: -95,
          hello: 'Xe trộn bê tông đây! Đi đổ bê tông nào!', go: 'Đi tới khuôn bê tông nào!' },
  lu:   { name: 'Xe lu', col: '#FF4D4D', alt: '#FFB020', spot: 'bumps', off: 50,
          hello: 'Xe lu đây! Đi lu đường nào!', go: 'Lái qua đường gồ ghề nào!' },
};
const DONE_SAY = { mound: 'Xúc hết đất rồi!', house: 'Xây xong nhà rồi!', pit: 'Lấp đầy hố rồi!',
                   slab: 'Đổ bê tông xong rồi!', bumps: 'Đường phẳng lì rồi!' };
const PRAISE = ['Giỏi quá!', 'Tuyệt vời!', 'Hoan hô bé!', 'Đúng rồi!', 'Bé giỏi lắm!'];
const STARS_PER_LEVEL = 5;
const MAX_LV = 6; // cấp 0..6: mỗi cấp thêm một món đồ mới
const TOOL_NAME = { xuc: 'Gầu xúc', cau: 'Móc cẩu', ben: 'Thùng xe', tron: 'Bồn trộn', lu: 'Trống lu' };
function upgradeLabel(type, lvl) {
  const track = type === 'xuc';
  return [null,
    track ? 'Bánh xích mới!' : 'Bánh xe to!',
    TOOL_NAME[type] + ' mới!',
    'Màu sơn mới!',
    'Đèn nháy!',
    track ? 'Bánh xích vàng!' : 'Bánh xe vàng!',
    TOOL_NAME[type] + ' vàng!'][lvl];
}

// ---------- Lưu tiến trình ----------
const SAVE_KEY = 'be-lai-xe-cong-truong-v1';
function loadSave() {
  let s = null;
  try { s = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { s = null; }
  if (!s || typeof s !== 'object') s = {};
  s.p = s.p || {};
  TYPES.forEach(t => { if (!s.p[t]) s.p[t] = { lv: 0, st: 0 }; });
  s.set = Object.assign({ sound: true, voice: true, limit: 0 }, s.set || {});
  s.last = TYPES.includes(s.last) ? s.last : 'xuc';
  s.map = Number.isInteger(s.map) ? clamp(s.map, 0, 9) : 0;
  s.unlocked = Number.isInteger(s.unlocked) ? clamp(s.unlocked, 0, 9) : 0;
  s.cleared = Array.isArray(s.cleared) ? s.cleared : [];
  return s;
}
let save = loadSave();
function persist() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch (e) {} }

// ---------- Âm thanh ----------
let AC = null, master = null, engG = null, engO = null, engF = null, noiseBuf = null;
function audioInit() {
  if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return; }
  const C = window.AudioContext || window.webkitAudioContext;
  if (!C) return;
  try { AC = new C(); } catch (e) { AC = null; return; }
  master = AC.createGain();
  master.gain.value = save.set.sound ? 0.7 : 0;
  master.connect(AC.destination);
  noiseBuf = AC.createBuffer(1, AC.sampleRate, AC.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  engO = AC.createOscillator(); engO.type = 'sawtooth'; engO.frequency.value = 50;
  engF = AC.createBiquadFilter(); engF.type = 'lowpass'; engF.frequency.value = 260;
  engG = AC.createGain(); engG.gain.value = 0;
  engO.connect(engF); engF.connect(engG); engG.connect(master); engO.start();
}
function setMute() { if (master) master.gain.value = save.set.sound ? 0.7 : 0; }
function tone(f, dur, type, vol, delay, f2) {
  if (!AC) return;
  const t0 = AC.currentTime + (delay || 0);
  const o = AC.createOscillator(), g = AC.createGain();
  o.type = type || 'sine';
  o.frequency.setValueAtTime(f, t0);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(master); o.start(t0); o.stop(t0 + dur + 0.05);
}
function noise(dur, vol, freq, ftype, delay) {
  if (!AC) return;
  const t0 = AC.currentTime + (delay || 0);
  const s = AC.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = AC.createBiquadFilter(); f.type = ftype || 'lowpass'; f.frequency.value = freq || 800;
  const g = AC.createGain();
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.03);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t0); s.stop(t0 + dur + 0.05);
}
const SFX = {
  blip()   { tone(620, 0.12, 'sine', 0.12, 0, 900); },
  chime()  { [1047, 1319, 1568].forEach((f, i) => tone(f, 0.28, 'triangle', 0.16, i * 0.07)); },
  pop()    { tone(380, 0.12, 'sine', 0.18, 0, 900); },
  honk(lv) { const b = [330, 350, 370, 392, 415, 440, 466][clamp(lv || 0, 0, 6)];
             [0, 0.28].forEach(d => { tone(b, 0.22, 'square', 0.09, d); tone(b * 1.26, 0.22, 'square', 0.07, d); }); },
  dig()    { noise(0.35, 0.3, 500); tone(110, 0.25, 'sine', 0.3, 0, 45); },
  thud()   { tone(120, 0.2, 'sine', 0.3, 0, 40); noise(0.15, 0.15, 300); },
  clank()  { [0, 0.09, 0.18].forEach(d => tone(1400, 0.06, 'triangle', 0.07, d)); },
  sand()   { noise(0.8, 0.22, 1800, 'bandpass'); },
  pour()   { noise(0.9, 0.22, 350); tone(200, 0.8, 'sine', 0.06, 0, 120); },
  crunch() { noise(0.18, 0.25, 1200, 'bandpass'); tone(90, 0.15, 'sine', 0.22, 0, 50); },
  boing()  { tone(220, 0.35, 'sine', 0.22, 0, 660); },
  meow()   { tone(700, 0.15, 'triangle', 0.14, 0, 950); tone(950, 0.3, 'triangle', 0.14, 0.15, 600); },
  tweet()  { [0, 0.12, 0.24].forEach((d, i) => tone(2200 + i * 200, 0.09, 'sine', 0.1, d, 3000 + i * 200)); },
  woof()   { noise(0.12, 0.25, 600, 'bandpass'); tone(260, 0.12, 'square', 0.06, 0, 160);
             noise(0.12, 0.25, 600, 'bandpass', 0.22); tone(260, 0.12, 'square', 0.06, 0.22, 160); },
  giggle() { [0, 0.1, 0.2, 0.3].forEach((d, i) => tone(600 + i * 80, 0.08, 'sine', 0.14, d, 800 + i * 80)); },
  fanfare(){ [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.3, 'triangle', 0.18, i * 0.12)); tone(1047, 0.7, 'triangle', 0.18, 0.5); },
  poof()   { noise(0.3, 0.18, 1500, 'bandpass'); },
  hum()    { tone(440, 0.4, 'sine', 0.06); tone(554, 0.4, 'sine', 0.05, 0.4); tone(659, 0.6, 'sine', 0.05, 0.8); },
};

// ---------- Giọng nói tiếng Việt ----------
let viVoice = null, lastSay = -99;
const HAS_TTS = 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
function pickVoice() {
  if (!HAS_TTS) return;
  const vs = speechSynthesis.getVoices() || [];
  viVoice = vs.find(v => v.lang && v.lang.toLowerCase().replace('_', '-').startsWith('vi')) || null;
}
if (HAS_TTS) {
  pickVoice();
  if (speechSynthesis.addEventListener) speechSynthesis.addEventListener('voiceschanged', pickVoice);
}
function say(text, force) {
  if (!save.set.voice || !HAS_TTS) return;
  const ss = speechSynthesis;
  if (ss.speaking || ss.pending) { if (!force) return; ss.cancel(); }
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'vi-VN'; if (viVoice) u.voice = viVoice;
  u.rate = 0.95; u.pitch = 1.15; u.volume = 1;
  try { ss.speak(u); } catch (e) {}
  lastSay = T;
}

// ---------- Kích thước màn hình ----------
function resize() {
  DPR = Math.min(window.devicePixelRatio || 1, 2);
  const cw = window.innerWidth, ch = window.innerHeight;
  cv.width = Math.round(cw * DPR); cv.height = Math.round(ch * DPR);
  cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  S = Math.min(ch / 520, cw / 500);
  W = cw / S; H = ch / S;
  GY = Math.min(H - 160, Math.max(H * 0.66, 340));
  const el = document.getElementById('safe');
  if (el) {
    const cs = getComputedStyle(el);
    SAFE = { l: parseFloat(cs.paddingLeft) / S || 0, r: parseFloat(cs.paddingRight) / S || 0,
             t: parseFloat(cs.paddingTop) / S || 0, b: parseFloat(cs.paddingBottom) / S || 0 };
  }
}
window.addEventListener('resize', () => { resize(); if (location.hash === '#icon') drawIcon(); });
window.addEventListener('orientationchange', () => setTimeout(resize, 200));
resize();

// Vị trí nút giao diện (đơn vị ảo)
const UI = {
  act()  { return { x: W - 82 - SAFE.r, y: H - 80 - SAFE.b, r: 60 }; },
  sw()   { return { x: 76 + SAFE.l, y: H - 76 - SAFE.b, r: 50 }; },
  gear() { return { x: W - 34 - SAFE.r, y: 34 + SAFE.t, r: 20 }; },
  jar()  { return { x: 16 + SAFE.l, y: 14 + SAFE.t, w: 74, h: 94 }; },
  sun()  { return { x: W - 150 - SAFE.r, y: (W < H ? 170 : 92) + SAFE.t, r: 40 }; },
  map()  { return { x: 53 + SAFE.l, y: 182 + SAFE.t, r: 32 }; },
};

// ---------- Hình vẽ cơ bản ----------
function rr(x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
function fs(fill, lw, stroke) {
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  if (lw !== 0) { ctx.lineWidth = lw || 4; ctx.strokeStyle = stroke || OUT; ctx.stroke(); }
}
function circ(x, y, r) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, TAU); }
function starPath(x, y, r, rot) {
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = (rot || 0) - Math.PI / 2 + i * Math.PI / 5;
    const q = i % 2 ? r * 0.48 : r;
    ctx.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  ctx.closePath();
}
function drawStar(x, y, r, rot, fill) { starPath(x, y, r, rot); ctx.lineJoin = 'round'; fs(fill || '#FFD21F', r > 12 ? 3.5 : 2.5, '#C77C00'); }
function wheel(x, y, r, rot) {
  circ(x, y, r); fs('#333', 3.5);
  circ(x, y, r * 0.55); fs('#d7d7d7', 2.5);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  ctx.strokeStyle = '#888'; ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) { ctx.rotate(TAU / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.5, 0); ctx.stroke(); }
  ctx.restore();
  circ(x, y, r * 0.15); fs('#666', 0);
}
function eyes(cx, cy, r, o) {
  const closed = o.sleep || ((o.t * 1000 + (o.seed || 0)) % 3600) < 130;
  for (const dx of [-r * 1.15, r * 1.15]) {
    if (closed) {
      ctx.beginPath(); ctx.arc(cx + dx, cy, r * 0.8, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.stroke();
      continue;
    }
    ctx.beginPath(); ctx.ellipse(cx + dx, cy, r, r * 1.2, 0, 0, TAU); fs('#fff', 2.5);
    circ(cx + dx + r * 0.35, cy + r * 0.15, r * 0.52); fs('#222', 0);
    circ(cx + dx + r * 0.52, cy - r * 0.12, r * 0.18); fs('#fff', 0);
  }
}
function smile(cx, cy, w) {
  ctx.beginPath(); ctx.arc(cx, cy - w * 0.6, w, 0.2 * Math.PI, 0.8 * Math.PI);
  ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.lineCap = 'round'; ctx.stroke();
}
function beacon(x, y, t) {
  const on = Math.sin(t * 10) > 0;
  if (on) { ctx.globalAlpha = 0.35; circ(x, y - 8, 24); fs('#FFE14D', 0); ctx.globalAlpha = 1; }
  rr(x - 10, y - 5, 20, 7, 2); fs('#555', 2);
  ctx.beginPath(); ctx.arc(x, y - 5, 9, Math.PI, 0); ctx.closePath(); fs(on ? '#FFE14D' : '#FF9F1A', 2.5);
}
function rainbow(x, y, w) {
  ['#FF4D4D', '#FFC21A', '#34C759', '#2F8CFF'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(x, y + i * 3.5, w, 3.5); });
}
function headlight(x, y, glow) {
  if (glow) { ctx.globalAlpha = 0.3; circ(x + 8, y, 18); fs('#FFF6B0', 0); ctx.globalAlpha = 1; }
  circ(x, y, 6); fs('#FFF6B0', 2.5);
}
function thickLine(x1, y1, x2, y2, w, col) {
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
  ctx.lineWidth = w + 7; ctx.strokeStyle = OUT; ctx.stroke();
  ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke();
}

// ---------- Vẽ 5 loại xe (gốc toạ độ: giữa, mặt đất; hướng phải) ----------
// o: { t, p (tiến độ hành động 0..1), wr (góc bánh), loaded, block, sleep, drum, seed }
// Cấp: 1 bánh to · 2 dụng cụ mới · 3 màu mới · 4 đèn nháy · 5 bánh vàng · 6 dụng cụ vàng + cầu vồng
const GOLD = '#FFC800';
function vehicleStyle(type, lv) {
  const I = INFO[type];
  const wt = lv >= 5 ? 2 : lv >= 1 ? 1 : 0;
  return { col: lv >= 3 ? I.alt : I.col, wt, ws: [1, 1.15, 1.28][wt], tool: lv >= 6 ? 2 : lv >= 2 ? 1 : 0,
           lights: lv >= 4, rainbow: lv >= 6 };
}
function twheel(x, y, r, rot, tier) {
  if (tier >= 2) { // gai lốp địa hình
    ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0); ctx.fillStyle = '#222';
    for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); ctx.fillRect(r - 3, -4, 7, 8); }
    ctx.restore();
  }
  circ(x, y, r); fs('#333', 3.5);
  const hub = ['#d7d7d7', '#FF8A1F', GOLD][tier || 0];
  circ(x, y, r * 0.58); fs(hub, 2.5);
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot || 0);
  if (tier >= 2) { drawStar(0, 0, r * 0.4, 0, '#fff7c2'); }
  else {
    ctx.strokeStyle = tier ? '#fff' : '#888'; ctx.lineWidth = 3;
    for (let i = 0; i < (tier ? 5 : 3); i++) { ctx.rotate(TAU / (tier ? 5 : 3)); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(r * 0.52, 0); ctx.stroke(); }
    circ(0, 0, r * 0.15); fs('#666', 0);
  }
  ctx.restore();
}

function drawXuc(st, o) {
  const ws = st.ws, wt = st.wt;
  // xích
  const th = 36 * ws;
  if (wt >= 2) { ctx.fillStyle = '#222'; for (let i = 0; i < 13; i++) { const x = -78 + ((i * 11 + o.wr * 10) % 132 + 132) % 132; ctx.fillRect(x, -5, 6, 7); } }
  rr(-80, -th, 132, th, 18 * ws); fs(['#4a4a4a', '#2f2f2f', '#2f2f2f'][wt]);
  for (let i = 0; i < 5; i++) twheel(-62 + i * 28, -th / 2, 10 * ws, o.wr, wt);
  // thân
  rr(-76, -th - 46, 116, 48, 10); fs(st.col);
  if (st.rainbow) rainbow(-70, -th - 24, 104);
  const by = -th - 46;
  // cabin
  rr(-72, by - 58, 62, 60, 10); fs(st.col);
  rr(-64, by - 50, 46, 38, 7); fs('#bfe9ff', 3);
  eyes(-41, by - 32, 7.5, o);
  rr(-2, by - 22, 9, 24, 3); fs('#666', 3);
  if (st.lights) beacon(-41, by - 58, o.t);
  headlight(36, by + 14, st.lights);
  // cần xúc
  const e = Math.sin(Math.PI * clamp(o.p, 0, 1));
  const a1 = lerp(-0.75, 0.3, e), a2 = lerp(1.2, 0.7, e);
  const px = 18, py = by + 8;
  const bx = px + Math.cos(a1) * 85, byy = py + Math.sin(a1) * 85;
  const sx = bx + Math.cos(a1 + a2) * 72, sy = byy + Math.sin(a1 + a2) * 72;
  thickLine(px, py, bx, byy, 15, st.col);
  thickLine(bx, byy, sx, sy, 11, st.col);
  circ(px, py, 6); fs('#777', 2.5); circ(bx, byy, 6); fs('#777', 2.5);
  // gầu (to dần theo cấp)
  const bs = [1, 1.25, 1.4][st.tool];
  ctx.save(); ctx.translate(sx, sy); ctx.rotate(a1 + a2 - 0.4 - e * 0.5); ctx.scale(bs, bs);
  ctx.beginPath(); ctx.moveTo(-6, -12); ctx.lineTo(28, -12); ctx.quadraticCurveTo(34, 24, 2, 24);
  ctx.quadraticCurveTo(-14, 12, -6, -12); ctx.closePath(); ctx.lineJoin = 'round';
  fs(['#8a8a8a', '#3b82f6', GOLD][st.tool], 3.5);
  if (st.tool === 1) { ctx.fillStyle = '#FFE14D'; ctx.fillRect(0, 0, 22, 4); }
  if (st.tool === 2) drawStar(10, 6, 6, 0, '#fff7c2');
  const nT = st.tool ? 4 : 3, tc = ['#ddd', '#ffffff', '#9ff3ff'][st.tool];
  ctx.fillStyle = tc;
  for (let i = 0; i < nT; i++) { const w = 24 / nT; ctx.beginPath(); ctx.moveTo(2 + i * w, 24); ctx.lineTo(2 + i * w + w / 2, 32); ctx.lineTo(2 + (i + 1) * w, 23); ctx.fill(); ctx.lineWidth = 1.5; ctx.strokeStyle = OUT; ctx.stroke(); }
  if (o.loaded) { ctx.beginPath(); ctx.ellipse(11, -12, 18, 9, 0, Math.PI, 0); ctx.closePath(); fs('#a8692f', 2.5); }
  ctx.restore();
}

function drawCau(st, o) {
  const ws = st.ws;
  rr(-92, -48 * ws + 4, 184, 22, 8); fs('#555');
  [-58, -12, 58].forEach(x => twheel(x, -21 * ws, 21 * ws, o.wr, st.wt));
  const top = -48 * ws + 4;
  rr(-86, top - 26, 118, 28, 8); fs(st.col);
  if (st.rainbow) rainbow(-80, top - 18, 106);
  rr(34, top - 62, 56, 64, 10); fs(st.col);
  rr(42, top - 54, 40, 30, 7); fs('#bfe9ff', 3);
  eyes(62, top - 39, 7, o);
  headlight(86, top - 8, st.lights);
  if (st.lights) beacon(62, top - 62, o.t);
  // cần cẩu
  const pvx = -40, pvy = top - 24, ang = -0.92, L = 178;
  const tx = pvx + Math.cos(ang) * L, ty = pvy + Math.sin(ang) * L;
  thickLine(pvx, pvy, tx, ty, 14, st.tool === 2 ? GOLD : st.col);
  ctx.strokeStyle = OUT; ctx.lineWidth = 2;
  for (let i = 1; i < 9; i++) {
    const k = i / 9, x = lerp(pvx, tx, k), y = lerp(pvy, ty, k);
    ctx.beginPath(); ctx.moveTo(x - 5, y - 4); ctx.lineTo(x + 5, y + 4); ctx.stroke();
  }
  rr(-58, pvy - 12, 34, 26, 6); fs('#777', 3);
  circ(pvx, pvy, 7); fs('#777', 2.5);
  const e = Math.sin(Math.PI * clamp(o.p, 0, 1));
  const maxL = -ty - 52;
  const cl = lerp(62, maxL, e);
  ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx, ty + cl); ctx.lineWidth = 3; ctx.strokeStyle = '#333'; ctx.stroke();
  circ(tx, ty, 6); fs('#777', 2.5);
  const hy = ty + cl;
  if (st.tool === 0) {
    ctx.beginPath(); ctx.arc(tx, hy + 6, 6, -0.2 * Math.PI, 1.0 * Math.PI); ctx.lineWidth = 3.5; ctx.strokeStyle = '#555'; ctx.stroke();
  } else {
    // nam châm chữ U (cấp 2: đỏ, cấp 6: vàng)
    ctx.beginPath(); ctx.arc(tx, hy + 4, 12, 0, Math.PI); ctx.lineWidth = 9; ctx.strokeStyle = OUT; ctx.stroke();
    ctx.lineWidth = 6; ctx.strokeStyle = st.tool === 2 ? GOLD : '#FF3B3B'; ctx.stroke();
    ctx.fillStyle = '#e0e0e0'; ctx.fillRect(tx - 15, hy - 2, 6, 7); ctx.fillRect(tx + 9, hy - 2, 6, 7);
    if (st.tool === 2) drawStar(tx, hy + 8, 5, 0, '#fff7c2');
  }
  if (o.block) {
    const by = hy + (st.tool ? 18 : 24);
    if (!st.tool) { ctx.beginPath(); ctx.moveTo(tx, hy + 12); ctx.lineTo(tx - 18, by); ctx.moveTo(tx, hy + 12); ctx.lineTo(tx + 18, by); ctx.lineWidth = 2; ctx.strokeStyle = '#333'; ctx.stroke(); }
    rr(tx - 26, by, 52, 30, 5); fs(o.block, 3);
    rr(tx - 16, by + 7, 12, 12, 2); fs('#d9f2ff', 2); rr(tx + 4, by + 7, 12, 12, 2); fs('#d9f2ff', 2);
  }
}

function drawBen(st, o) {
  const ws = st.ws;
  rr(-96, -40 * ws - 2, 192, 16, 6); fs('#555');
  twheel(-60, -20 * ws, 20 * ws, o.wr, st.wt); twheel(56, -20 * ws, 20 * ws, o.wr, st.wt);
  const top = -40 * ws - 2;
  rr(36, top - 64, 56, 68, 10); fs(st.col);
  rr(44, top - 56, 40, 30, 7); fs('#bfe9ff', 3);
  eyes(64, top - 41, 7, o);
  headlight(88, top - 10, st.lights);
  if (st.lights) beacon(64, top - 64, o.t);
  const p = clamp(o.p, 0, 1);
  const be = p < 0.55 ? ease(p / 0.35) : ease(1 - (p - 0.55) / 0.45);
  const bh = [52, 60, 64][st.tool];
  ctx.save(); ctx.translate(-94, top); ctx.rotate(-0.6 * be);
  if (o.loaded) { ctx.beginPath(); ctx.ellipse(62, -bh, 56, 18, 0, Math.PI, 0); ctx.closePath(); fs('#E8C170', 3); }
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-4, -bh); ctx.lineTo(128, -bh); ctx.lineTo(124, 0); ctx.closePath();
  fs(st.tool === 2 ? GOLD : st.col);
  if (st.tool === 1) { // sọc vàng đen
    ctx.save(); ctx.clip(); ctx.fillStyle = '#FFE14D';
    for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(i * 16 - 10, -10); ctx.lineTo(i * 16, -10); ctx.lineTo(i * 16 + 8, 0); ctx.lineTo(i * 16 - 2, 0); ctx.fill(); }
    ctx.fillStyle = '#FFE14D'; ctx.fillRect(-6, -bh, 140, 6); ctx.restore();
  }
  if (st.tool === 2) { for (let i = 0; i < 3; i++) drawStar(24 + i * 38, -bh / 2, 9, 0, '#fff7c2'); }
  else { ctx.strokeStyle = 'rgba(0,0,0,0.18)'; ctx.lineWidth = 4;
    for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(i * 31, -bh + 6); ctx.lineTo(i * 31, -14); ctx.stroke(); } }
  if (st.rainbow) rainbow(6, -bh + 10, 112);
  ctx.restore();
}

function drawTron(st, o) {
  const ws = st.ws;
  rr(-100, -40 * ws - 2, 196, 16, 6); fs('#555');
  [-70, -26, 58].forEach(x => twheel(x, -20 * ws, 20 * ws, o.wr, st.wt));
  const top = -40 * ws - 2;
  rr(38, top - 64, 56, 68, 10); fs(st.col);
  rr(46, top - 56, 40, 30, 7); fs('#bfe9ff', 3);
  eyes(66, top - 41, 7, o);
  headlight(90, top - 10, st.lights);
  if (st.lights) beacon(66, top - 64, o.t);
  rr(-70, top - 22, 100, 22, 5); fs('#777', 3);
  ctx.save(); ctx.translate(-30, top - 46); ctx.rotate(-0.16);
  ctx.beginPath(); ctx.ellipse(0, 0, 66, 40, 0, 0, TAU); ctx.fillStyle = '#f4f4f4'; ctx.fill();
  ctx.save(); ctx.clip();
  const ph = ((o.drum || 0) % 44 + 44) % 44;
  const RB = ['#FF4D4D', '#FFC21A', '#34C759', '#2F8CFF', '#8B5CF6'];
  for (let i = -4; i < 5; i++) {
    const x = i * 44 + ph;
    if (st.tool === 1) { // chấm bi + sao
      circ(x, -16, 9); fs(st.col, 0); drawStar(x + 22, 14, 9, 0, '#FFD21F');
    } else {
      ctx.fillStyle = st.tool === 2 ? RB[(i + 20) % 5] : st.col;
      ctx.beginPath(); ctx.moveTo(x - 10, -45); ctx.lineTo(x + (st.tool === 2 ? 26 : 8), -45); ctx.lineTo(x + (st.tool === 2 ? 48 : 30), 45); ctx.lineTo(x + 12, 45); ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  ctx.beginPath(); ctx.ellipse(0, 0, 66, 40, 0, 0, TAU); fs(null, 4);
  ctx.restore();
  thickLine(-92, top - 40, -110, top - 14, 6, st.tool === 2 ? GOLD : '#999');
}

function drawLu(st, o) {
  const ws = st.ws;
  const dr = 40 * ws;
  ctx.save(); ctx.translate(50, -dr);
  circ(0, 0, dr); fs(['#9a9a9a', '#4DABF7', GOLD][st.tool], 4);
  ctx.rotate(o.wr * 0.5);
  if (st.tool) { for (let i = 0; i < 5; i++) { ctx.rotate(TAU / 5); drawStar(dr * 0.62, 0, dr * 0.2, 0, st.tool === 2 ? '#fff7c2' : '#FFD21F'); } }
  else { ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 3;
    for (let i = 0; i < 4; i++) { ctx.rotate(TAU / 4); ctx.beginPath(); ctx.moveTo(dr * 0.3, 0); ctx.lineTo(dr * 0.85, 0); ctx.stroke(); } }
  ctx.restore();
  circ(50, -dr, 9); fs('#666', 3);
  ctx.beginPath(); ctx.moveTo(14, -dr - 30); ctx.lineTo(86, -dr - 30); ctx.lineTo(92, -dr - 8); ctx.lineTo(82, -dr - 8);
  ctx.lineTo(76, -dr - 20); ctx.lineTo(20, -dr - 20); ctx.closePath(); fs(st.col, 3.5);
  twheel(-56, -25 * ws, 25 * ws, o.wr, st.wt);
  const top = -dr - 34;
  rr(-88, top, 120, 46, 10); fs(st.col);
  if (st.rainbow) rainbow(-82, top + 20, 108);
  thickLine(-74, top, -74, top - 58, 4, '#555');
  thickLine(-14, top, -14, top - 58, 4, '#555');
  rr(-90, top - 70, 92, 14, 6); fs(st.col);
  ctx.globalAlpha = 0.85; rr(-66, top - 50, 46, 38, 6); fs('#bfe9ff', 3); ctx.globalAlpha = 1;
  eyes(-43, top - 32, 7, o);
  headlight(28, top + 10, st.lights);
  if (st.lights) beacon(-44, top - 70, o.t);
}

const DRAW = { xuc: drawXuc, cau: drawCau, ben: drawBen, tron: drawTron, lu: drawLu };
// khung bao (để vừa với thẻ chọn xe)
const VB = {
  xuc: { x0: -84, x1: 175, y0: -160 }, cau: { x0: -96, x1: 96, y0: -240 },
  ben: { x0: -100, x1: 96, y0: -125 }, tron: { x0: -114, x1: 98, y0: -122 }, lu: { x0: -94, x1: 96, y0: -200 },
};
function drawVehicleAt(type, lv, x, y, sc, dir, o) {
  ctx.save(); ctx.translate(x, y); ctx.scale(sc * (dir || 1), sc);
  ctx.lineJoin = 'round';
  DRAW[type](vehicleStyle(type, lv), o);
  ctx.restore();
}
function drawVehicleFit(type, lv, cx, bottom, maxW, maxH, o) {
  const b = VB[type];
  const sc = Math.min(maxW / (b.x1 - b.x0), maxH / -b.y0);
  drawVehicleAt(type, lv, cx - (b.x0 + b.x1) / 2 * sc, bottom, sc, 1, o);
}

// ---------- Thế giới: 10 bản đồ ----------
const BUMP_N = 5, BUMP_GAP = 56;
const MAPS = [
  { name: 'Công trường nhỏ', sky: ['#7cc8ff', '#dff4ff'], ground: '#c98b4f', grass: '#6cc24a', hill: '#a9dd8f', bg: 'city', goal: 3, n: 5 },
  { name: 'Đồng hoa', sky: ['#86d3ff', '#eafaff'], ground: '#b9824a', grass: '#5cc85a', hill: '#9be27a', bg: 'flowers', goal: 3, n: 5 },
  { name: 'Bãi biển', sky: ['#5cc8ff', '#e6fbff'], ground: '#eccb85', grass: '#f6e0a6', hill: '#38b6e0', bg: 'sea', goal: 4, n: 6 },
  { name: 'Rừng xanh', sky: ['#8fd6ff', '#e8fff0'], ground: '#9c6b3c', grass: '#3fa34d', hill: '#6cc06c', bg: 'forest', goal: 4, n: 6 },
  { name: 'Sa mạc', sky: ['#ffcf85', '#fff3dc'], ground: '#e0a96a', grass: '#d39a52', hill: '#f2c27e', bg: 'cactus', goal: 5, n: 7 },
  { name: 'Xứ tuyết', sky: ['#9fd2ff', '#f3f9ff'], ground: '#dfe9f3', grass: '#ffffff', hill: '#cfe0f2', bg: 'snow', goal: 5, n: 7 },
  { name: 'Thành phố lớn', sky: ['#78bff5', '#e2f2ff'], ground: '#b48a62', grass: '#6cc24a', hill: '#a9c9e8', bg: 'bigcity', goal: 6, n: 8 },
  { name: 'Núi đá', sky: ['#88c9f5', '#eef7ff'], ground: '#a08872', grass: '#7cb35a', hill: '#94a3b8', bg: 'mountain', goal: 6, n: 8 },
  { name: 'Hoàng hôn', sky: ['#ff9466', '#ffd9a8'], ground: '#b97b45', grass: '#6aa84f', hill: '#e8a07a', bg: 'city', goal: 7, n: 9 },
  { name: 'Lâu đài cầu vồng', sky: ['#b89cff', '#ffe3f6'], ground: '#c98b4f', grass: '#7fd17f', hill: '#d6b8ff', bg: 'castle', goal: 7, n: 9 },
];
const SPOT_KINDS = ['mound', 'pit', 'house', 'slab', 'bumps'];
const DECO_KINDS = ['cone', 'pipe', 'lamp', 'barrel', 'dog'];
let mapIdx = 0, mapDone = 0, theme = MAPS[0];
let spots = [], decos = [], fstars = [];
function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function makeSpot(k, x) {
  const s = { k, x, n: 0, d: 0, done: false, rt: 0, anim: 0, hx: x };
  if (k === 'mound') { s.max = 3; s.n = 3; s.d = 3; }
  if (k === 'pit') s.max = 3;
  if (k === 'slab') s.max = 3;
  if (k === 'house') s.max = 4;
  if (k === 'bumps') {
    s.b = []; for (let i = 0; i < BUMP_N; i++) s.b.push({ x: x + i * BUMP_GAP, d: 1, flat: false });
    s.hx = x + (BUMP_N - 1) * BUMP_GAP / 2; s.max = BUMP_N;
  }
  return s;
}
function loadMap(i) {
  mapIdx = clamp(i, 0, MAPS.length - 1); theme = MAPS[mapIdx]; mapDone = 0;
  save.map = mapIdx; persist();
  const rnd2 = mulberry(1234 + mapIdx * 97);
  // đủ 5 loại việc trong mỗi bản đồ, xếp ngẫu nhiên theo bản đồ, rồi thêm việc
  const kinds = SPOT_KINDS.slice().sort(() => rnd2() - 0.5);
  while (kinds.length < theme.n) kinds.push(SPOT_KINDS[Math.floor(rnd2() * 4)]); // thêm (trừ đường gồ ghề)
  spots = []; decos = []; fstars = [];
  let x = 450;
  kinds.forEach((k, idx) => {
    spots.push(makeSpot(k, x));
    const w = k === 'bumps' ? 280 : 0;
    const next = x + w + 350;
    if (idx < kinds.length - 1) decos.push({ k: DECO_KINDS[(idx + mapIdx) % DECO_KINDS.length], x: Math.round((x + w + next) / 2), a: 99 });
    x = next;
  });
  decos.push({ k: 'barrel', x: 250, a: 99 });
  WORLD_W = x + 150;
  for (let fx = 300; fx < WORLD_W - 150; fx += 330) fstars.push({ x: fx, ph: fx * 0.01, got: false, rt: 0 });
  parts = []; flyers = []; ripples = [];
  veh.x = 160; veh.tx = null; veh.dir = 1; veh.act = 0; camX = 0;
}
const FLOOR_C = ['#FF8FA3', '#7FD1FF', '#FFE066', '#9BE27A'];
const BLOCK_C = ['#FF6B6B', '#4DABF7', '#FFD43B', '#69DB7C'];

let parts = [], flyers = [], ripples = [];
let camX = 0;
let state = 'start'; // start | maps | pick | play | upgrade | win | sleep
let afterMaps = 'pick', winT = 0, upT = 0, upLabel = '', hudPop = 0, mapCards = [], winBtn = null;
let settingsOpen = false, resetArm = 0;
let playTime = 0, nightK = 0;
let lastInput = 0, lastIdleSay = -99, lastGoSay = -99, lastNearSay = -99, lastPraise = -99;
let gearPid = null, gearT = 0;
let sunA = 99, arrowPulse = 0, btnPulse = 0, jarPop = 0;
let arrowHit = null; // {x,y,s}
let pickerCards = [];
let blockIdx = 0;

const veh = {
  type: save.last, x: 160, dir: 1, tx: null, faceAfter: 0, spd: 0, wr: 0,
  act: 0, actDur: 0.9, res: false, hop: 0, by: 0, glow: 0, drum: 0, loaded: true, block: BLOCK_C[0],
  nearPrev: false,
};
loadMap(save.map);
const lv = () => save.p[veh.type].lv;

function spawn(x, y, n, opt) {
  for (let i = 0; i < n; i++) {
    parts.push({
      x: x + rnd(-(opt.sx || 0), opt.sx || 0), y: y + rnd(-(opt.sy || 0), opt.sy || 0),
      vx: rnd(opt.vx[0], opt.vx[1]), vy: rnd(opt.vy[0], opt.vy[1]), g: opt.g || 0,
      life: rnd(opt.life * 0.7, opt.life), max: opt.life, c: Array.isArray(opt.c) ? pick(opt.c) : opt.c,
      r: rnd(opt.r[0], opt.r[1]), k: opt.k || 'dot', rot: rnd(0, TAU), vr: rnd(-8, 8),
    });
  }
}
const CONF_C = ['#FF4D4D', '#FFC21A', '#34C759', '#2F8CFF', '#F0388F', '#8B5CF6'];
function confetti(x, y, n) { spawn(x, y, n || 40, { vx: [-260, 260], vy: [-520, -180], g: 600, life: 1.8, c: CONF_C, r: [4, 8], k: 'conf' }); }
function smoke(x, y, n) { spawn(x, y, n || 6, { sx: 20, sy: 10, vx: [-40, 40], vy: [-60, -20], g: 0, life: 0.9, c: '#ffffff', r: [10, 18], k: 'smoke' }); }
function sparkle(x, y, n) { spawn(x, y, n || 10, { sx: 30, sy: 30, vx: [-80, 80], vy: [-120, 20], g: 120, life: 0.9, c: ['#FFE14D', '#ffffff', '#FFB3D9'], r: [5, 9], k: 'spark' }); }

// Thưởng sao: sao bay về lọ
function award(wx, wy, delay) {
  SFX.pop();
  flyers.push({ x: wx - camX, y: wy, t: -(delay || 0), dur: 0.85 });
  if (T - lastPraise > 3 && Math.random() < 0.6) { lastPraise = T; setTimeout(() => say(pick(PRAISE)), 250); }
}
function addStar() {
  const P = save.p[veh.type];
  P.st++; jarPop = 1; SFX.chime();
  if (P.st >= STARS_PER_LEVEL) {
    P.st = 0;
    if (P.lv < MAX_LV) {
      P.lv++;
      veh.glow = 1.6;
      SFX.fanfare();
      upLabel = upgradeLabel(veh.type, P.lv);
      upT = 0;
      if (state === 'play') { state = 'upgrade'; veh.tx = null; }
      say('Oa! ' + upLabel, true);
    } else {
      SFX.fanfare();
      say(pick(PRAISE), true);
    }
    confetti(veh.x, GY - 90, 70);
    sparkle(veh.x, GY - 60, 24);
  }
  persist();
}

function spotMatch(type, wx, tol) {
  const k = INFO[type].spot;
  let best = null, bd = 1e9;
  for (const s of spots) {
    if (s.k !== k || s.done) continue;
    const d = Math.abs(s.x - wx);
    if (d < (tol || 130) && d < bd) { bd = d; best = s; }
  }
  return best;
}
function hintSpot() {
  const k = INFO[veh.type].spot;
  let best = null, bd = 1e9;
  for (const s of spots) {
    if (s.k !== k || s.done) continue;
    const d = Math.abs(s.hx - veh.x);
    if (d < bd) { bd = d; best = s; }
  }
  return best;
}
function workX() { return veh.x + veh.dir * INFO[veh.type].off; }

function driveTo(wx) {
  wx = clamp(wx, 90, WORLD_W - 90);
  const t = veh.type;
  veh.faceAfter = 0;
  if (t === 'lu') {
    const s = spots.find(s => s.k === 'bumps' && wx > s.x - 120 && wx < s.x + BUMP_N * BUMP_GAP + 80);
    if (s) wx = veh.x < s.hx ? s.x + BUMP_N * BUMP_GAP + 40 : s.x - 100;
  } else {
    const k = INFO[t].spot;
    const s = spots.find(s => s.k === k && Math.abs(s.x - wx) < 140);
    if (s) {
      const d = veh.x < s.x ? 1 : -1;
      wx = s.x - d * INFO[t].off;
      veh.faceAfter = d;
    }
  }
  veh.tx = clamp(wx, 90, WORLD_W - 90);
}
function driveToSpot(s) {
  if (veh.type === 'lu') driveTo(s.hx); else driveTo(s.x);
}

function doAction() {
  if (veh.act > 0) return;
  veh.act = veh.actDur = veh.type === 'lu' ? 0.6 : 0.95;
  veh.res = false;
  veh.tx = null; veh.spd = 0;
  btnPulse = 0;
  const t = veh.type;
  if (t === 'xuc') setTimeout(SFX.dig, 250);
  if (t === 'cau') SFX.clank();
  if (t === 'ben') setTimeout(SFX.sand, 200);
  if (t === 'tron') setTimeout(SFX.pour, 200);
  if (t === 'lu') { SFX.honk(lv()); veh.hop = 0.5; }
}
function resolveAction() {
  const t = veh.type, wx = workX();
  if (t === 'lu') { smoke(veh.x - veh.dir * 80, GY - 60, 4); return; }
  const s = spotMatch(t, wx, 135);
  if (t === 'xuc') {
    spawn(wx, GY - 10, 14, { sx: 20, vx: [-140, 140], vy: [-320, -140], g: 900, life: 0.9, c: ['#a8692f', '#8a5424', '#c98b4f'], r: [4, 8] });
    if (s) { s.n--; award(s.x, GY - 80); if (s.n <= 0) complete(s); }
  } else if (t === 'cau') {
    if (s) {
      s.n++; s.anim = 1; veh.block = null; SFX.thud();
      award(s.x, GY - 60 - s.n * 42);
      if (s.n >= s.max) complete(s);
    } else { SFX.thud(); spawn(wx, GY - 4, 8, { sx: 20, vx: [-90, 90], vy: [-120, -40], g: 300, life: 0.6, c: '#d9b38c', r: [5, 9] }); }
  } else if (t === 'ben') {
    if (s) { s.n++; s.anim = 1; award(s.x, GY - 50); if (s.n >= s.max) complete(s); }
  } else if (t === 'tron') {
    if (s) { s.n++; s.anim = 1; award(s.x, GY - 50); if (s.n >= s.max) complete(s); }
  }
  if (!s) goHint();
}
function goHint() {
  arrowPulse = 2.2;
  if (T - lastGoSay > 7) { lastGoSay = T; say(INFO[veh.type].go); }
}
function complete(s) {
  s.done = true; s.rt = s.k === 'bumps' ? 12 : 9;
  mapDone++; hudPop = 1;
  if (mapDone === theme.goal) setTimeout(startWin, 2200);
  confetti(s.hx, GY - 80, 50);
  setTimeout(SFX.fanfare, 350);
  setTimeout(() => say(DONE_SAY[s.k], true), 500);
  award(s.hx, GY - 120, 0.4);
}
function resetSpot(s) {
  s.done = false; s.anim = 1;
  if (s.k === 'mound') { s.n = 3; }
  else if (s.k === 'bumps') { s.b.forEach(b => { b.flat = false; }); }
  else { s.n = 0; if (s.k !== 'house') s.d = 0; }
  smoke(s.hx, GY - 30, 10); sparkle(s.hx, GY - 40, 8);
}

function tapDeco(d) {
  d.a = 0;
  if (d.k === 'cone') SFX.boing();
  if (d.k === 'pipe') SFX.meow();
  if (d.k === 'lamp') SFX.tweet();
  if (d.k === 'barrel') { SFX.boing(); }
  if (d.k === 'dog') SFX.woof();
  sparkle(d.x, GY - 60, 6);
}
function decoHit(d, wx, y) {
  if (d.k === 'lamp') return Math.abs(wx - (d.x + 20)) < 50 && y > GY - 240 && y < GY;
  return Math.abs(wx - d.x) < 52 && y > GY - 100 && y < GY + 10;
}

// ---------- Bắt đầu / chọn xe / ngủ ----------
function begin() {
  audioInit();
  const de = document.documentElement;
  try { if (de.requestFullscreen && !document.fullscreenElement) de.requestFullscreen({ navigationUI: 'hide' }).catch(() => {}); } catch (e) {}
  SFX.chime();
  state = 'maps'; afterMaps = 'pick';
  say('Chào bé! Bé chọn bản đồ nào?', true);
}
function openPicker() { state = 'pick'; SFX.blip(); say('Bé chọn xe nào?', true); }
function chooseVehicle(t) {
  veh.type = t; save.last = t; persist();
  veh.act = 0; veh.tx = null; veh.spd = 0; veh.loaded = true; veh.block = BLOCK_C[blockIdx % 4];
  veh.glow = 0.8; veh.hop = 0.5;
  state = 'play';
  SFX.honk(save.p[t].lv);
  smoke(veh.x, GY - 30, 8); sparkle(veh.x, GY - 60, 12);
  say(INFO[t].hello, true);
  lastInput = T;
}
function startWin() {
  if (state !== 'play' && state !== 'upgrade') { setTimeout(startWin, 800); return; }
  state = 'win'; winT = 0; veh.tx = null;
  save.cleared[mapIdx] = true;
  if (mapIdx < MAPS.length - 1) save.unlocked = Math.max(save.unlocked, mapIdx + 1);
  persist();
  SFX.fanfare(); setTimeout(SFX.fanfare, 700);
  say(mapIdx < MAPS.length - 1 ? 'Hoan hô! Bé qua cửa rồi! Đi bản đồ mới nào!' : 'Hoan hô! Bé đã qua hết mười cửa! Bé giỏi quá!', true);
}
function nextFromWin() {
  SFX.chime();
  if (mapIdx < MAPS.length - 1) { loadMap(mapIdx + 1); state = 'play'; say('Bản đồ ' + theme.name + '!', true); }
  else { openMaps('play'); }
  lastInput = T;
}
function openMaps(after) { afterMaps = after; state = 'maps'; SFX.blip(); say('Bé chọn bản đồ nào?', true); }
function chooseMap(i) {
  if (i !== mapIdx || afterMaps === 'pick') loadMap(i);
  SFX.chime();
  if (afterMaps === 'pick') { state = 'pick'; say('Bé chọn xe nào?', true); }
  else { state = 'play'; say('Bản đồ ' + theme.name + '!', true); }
}
function goSleep() {
  state = 'sleep'; nightK = 0; veh.tx = null;
  SFX.hum();
  say('Trời tối rồi. Các xe đi ngủ thôi. Chúc bé ngủ ngon!', true);
}

// ---------- Cài đặt cho bố mẹ ----------
const LIMITS = [0, 5, 10, 15, 20];
function settingsRows() {
  const pw = Math.min(W - 40, 440), rh = 48, gap = 8;
  const rows = [
    { id: 'sound', label: 'Âm thanh: ' + (save.set.sound ? 'Bật' : 'Tắt') },
    { id: 'voice', label: 'Giọng nói: ' + (save.set.voice ? 'Bật' : 'Tắt') },
    { id: 'limit', label: 'Giờ chơi: ' + (save.set.limit ? save.set.limit + ' phút rồi đi ngủ' : 'Không giới hạn') },
    { id: 'unlock', label: 'Mở khoá cả 10 bản đồ' },
    { id: 'reset', label: resetArm > T ? 'Chạm lần nữa để xoá' : 'Xoá tiến trình (xe và bản đồ)' },
    { id: 'close', label: state === 'sleep' ? 'Chơi tiếp' : 'Đóng' },
  ];
  const ph = 70 + rows.length * (rh + gap) + 40;
  const px = (W - pw) / 2, py = Math.max(10, (H - ph) / 2);
  rows.forEach((r, i) => { r.x = px + 20; r.y = py + 64 + i * (rh + gap); r.w = pw - 40; r.h = rh; });
  return { px, py, pw, ph, rows };
}
function settingsTap(x, y) {
  const L = settingsRows();
  for (const r of L.rows) {
    if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h) {
      SFX.blip();
      if (r.id === 'sound') { save.set.sound = !save.set.sound; setMute(); }
      if (r.id === 'voice') { save.set.voice = !save.set.voice; if (!save.set.voice && HAS_TTS) speechSynthesis.cancel(); }
      if (r.id === 'limit') { save.set.limit = LIMITS[(LIMITS.indexOf(save.set.limit) + 1) % LIMITS.length]; playTime = 0; }
      if (r.id === 'unlock') { save.unlocked = MAPS.length - 1; SFX.chime(); }
      if (r.id === 'reset') {
        if (resetArm > T) { TYPES.forEach(t => { save.p[t] = { lv: 0, st: 0 }; }); save.unlocked = 0; save.cleared = []; resetArm = 0; }
        else resetArm = T + 3;
      }
      if (r.id === 'close') {
        settingsOpen = false;
        if (state === 'sleep') { state = 'play'; playTime = 0; nightK = 0; say(INFO[veh.type].hello, true); }
      }
      persist();
      return;
    }
  }
}

// ---------- Điều khiển chạm ----------
cv.addEventListener('pointerdown', e => {
  e.preventDefault();
  const x = e.clientX / S, y = e.clientY / S;
  onDown(x, y, e.pointerId);
}, { passive: false });
const endPtr = e => { if (e.pointerId === gearPid) { gearPid = null; gearT = 0; } };
window.addEventListener('pointerup', endPtr);
window.addEventListener('pointercancel', endPtr);
cv.addEventListener('contextmenu', e => e.preventDefault());
document.addEventListener('gesturestart', e => e.preventDefault());

function onDown(x, y, pid) {
  lastInput = T;
  audioInit();
  if (settingsOpen) { settingsTap(x, y); return; }
  const g = UI.gear();
  if (dist(x, y, g.x, g.y) < g.r + 16 && state !== 'start') { gearPid = pid; gearT = 0; return; }
  if (state === 'start') { begin(); return; }
  if (state === 'sleep') { SFX.blip(); sparkle(x + camX, y, 5); return; }
  if (state === 'maps') {
    for (const c of mapCards) {
      if (dist(x, y, c.x, c.y) < c.r + 10) {
        if (c.i <= save.unlocked) chooseMap(c.i); else { SFX.thud(); }
        return;
      }
    }
    return;
  }
  if (state === 'upgrade') { if (upT > 1.2) { state = 'play'; } return; }
  if (state === 'win') {
    if (winT > 1.5) nextFromWin(); else sparkle(x + camX, y, 4);
    return;
  }
  if (state === 'pick') {
    for (const c of pickerCards) {
      if (x > c.x && x < c.x + c.w && y > c.y && y < c.y + c.h) { chooseVehicle(c.t); return; }
    }
    return;
  }
  // đang chơi
  const a = UI.act();
  if (dist(x, y, a.x, a.y) < a.r + 14) { doAction(); return; }
  const sw = UI.sw();
  if (dist(x, y, sw.x, sw.y) < sw.r + 12) { openPicker(); return; }
  const mb = UI.map();
  if (dist(x, y, mb.x, mb.y) < mb.r + 8) { openMaps('play'); return; }
  if (arrowHit && dist(x, y, arrowHit.x, arrowHit.y) < 60) { SFX.blip(); driveToSpot(arrowHit.s); return; }
  const wx = x + camX;
  if (Math.abs(wx - veh.x) < 85 && y > GY - 150 && y < GY + 10 && veh.act <= 0) {
    SFX.honk(lv()); veh.hop = 0.45; return;
  }
  for (const d of decos) { if (decoHit(d, wx, y)) { tapDeco(d); return; } }
  const su = UI.sun();
  if (dist(x, y, su.x, su.y) < su.r + 14) { sunA = 0; SFX.giggle(); return; }
  if (y < 70 && x < 120) return; // vùng lọ sao
  SFX.blip();
  ripples.push({ x, y, t: 0 });
  driveTo(wx);
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (AC) AC.suspend().catch(() => {}); if (HAS_TTS) speechSynthesis.cancel(); }
  else if (AC && state !== 'start') AC.resume().catch(() => {});
});

// ---------- Cập nhật ----------
function update(dt) {
  T += dt;
  if (gearPid !== null) { gearT += dt; if (gearT > 1.5) { settingsOpen = true; gearPid = null; gearT = 0; resetArm = 0; SFX.chime(); } }
  sunA += dt; arrowPulse = Math.max(0, arrowPulse - dt); jarPop = Math.max(0, jarPop - dt * 2.5);
  decos.forEach(d => { d.a += dt; });
  ripples.forEach(r => { r.t += dt; }); ripples = ripples.filter(r => r.t < 0.6);

  hudPop = Math.max(0, hudPop - dt * 2);
  if (state === 'upgrade' && !settingsOpen) { upT += dt; if (upT > 3.2) state = 'play'; if (Math.random() < dt * 8) sparkle(veh.x + rnd(-80, 80), GY - rnd(20, 160), 2); }
  if (state === 'win' && !settingsOpen) { winT += dt; if (Math.random() < dt * 3) confetti(camX + rnd(60, W - 60), rnd(60, GY - 150), 18); }
  const playing = state === 'play' && !settingsOpen;
  if (playing) {
    playTime += dt;
    if (save.set.limit && playTime > save.set.limit * 60) goSleep();
    updateVehicle(dt);
  }
  if (state === 'sleep') nightK = Math.min(1, nightK + dt / 3);

  // điểm làm việc
  for (const s of spots) {
    s.anim = Math.max(0, s.anim - dt * 3);
    s.d += (s.n - s.d) * Math.min(1, dt * 6);
    if (s.k === 'bumps') s.b.forEach(b => { b.d += ((b.flat ? 0 : 1) - b.d) * Math.min(1, dt * 8); });
    if (s.done && playing) {
      s.rt -= dt;
      const busy = s.k === 'bumps' ? Math.abs(veh.x - s.hx) < 320 : false;
      if (s.rt <= 0 && !busy) resetSpot(s);
    }
  }
  // sao bay lơ lửng
  for (const f of fstars) {
    if (f.got) { f.rt -= dt; if (f.rt <= 0) { f.got = false; sparkle(f.x, GY - 150, 6); } continue; }
    if (playing && Math.abs(f.x - veh.x) < 60) { f.got = true; f.rt = 25; award(f.x, GY - 150 + Math.sin(T * 2 + f.ph) * 10); }
  }
  // hạt
  for (const p of parts) {
    p.life -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt;
    if (p.k !== 'conf' && p.k !== 'smoke' && p.k !== 'spark' && p.y > GY + 4 && p.vy > 0) { p.y = GY + 4; p.vy = 0; p.vx *= 0.5; }
  }
  parts = parts.filter(p => p.life > 0);
  if (parts.length > 600) parts.splice(0, parts.length - 600);
  // sao bay về lọ
  for (const f of flyers) {
    f.t += dt;
    if (f.t >= f.dur && !f.doneF) { f.doneF = true; addStar(); }
  }
  flyers = flyers.filter(f => !f.doneF);

  // camera
  const want = clamp(veh.x - W / 2 + veh.dir * W * 0.1, 0, Math.max(0, WORLD_W - W));
  camX += (want - camX) * Math.min(1, dt * 3);

  // gợi ý khi bé không chạm một lúc
  if (playing && T - lastInput > 12 && T - lastIdleSay > 18) {
    lastIdleSay = T; arrowPulse = 3;
    say(veh.type === 'lu' ? 'Chạm vào mũi tên để lu đường nhé!' : 'Chạm vào mũi tên nhé!');
  }

  // tiếng động cơ
  if (engG && AC) {
    const moving = playing && veh.tx !== null && veh.act <= 0;
    const target = moving ? 0.045 + veh.spd / 8000 : 0;
    engG.gain.setTargetAtTime(save.set.sound ? target : 0, AC.currentTime, 0.08);
    engO.frequency.setTargetAtTime(45 + veh.spd * 0.12 + lv() * 6, AC.currentTime, 0.1);
  }
}

function updateVehicle(dt) {
  const v = veh;
  const moving = v.tx !== null && v.act <= 0;
  if (moving) {
    const dx = v.tx - v.x;
    if (Math.abs(dx) < 2) {
      v.x = v.tx; v.tx = null; v.spd = 0;
      if (v.faceAfter) { v.dir = v.faceAfter; v.faceAfter = 0; }
      onArrive();
    } else {
      v.dir = dx > 0 ? 1 : -1;
      const maxs = 230 + lv() * 20;
      v.spd = Math.min(maxs, v.spd + 700 * dt);
      const step = Math.min(Math.abs(dx), v.spd * dt, Math.abs(dx) * 5 * dt + 2);
      v.x += v.dir * step;
      v.wr += step / 20;
      if (Math.random() < dt * 4) smoke(v.x - v.dir * 70, GY - 90, 1);
      if (lv() >= MAX_LV && Math.random() < dt * 14) sparkle(v.x - v.dir * 80, GY - 30, 1);
    }
  } else v.spd = 0;
  v.x = clamp(v.x, 90, WORLD_W - 90);
  v.drum += dt * (v.act > 0 && v.type === 'tron' ? 260 : 60);

  // hành động
  if (v.act > 0) {
    v.act -= dt;
    const p = 1 - v.act / v.actDur;
    if (!v.res && p >= 0.5) { v.res = true; resolveAction(); }
    if (v.type === 'ben' && p > 0.3 && p < 0.75) {
      spawn(v.x - v.dir * 96, GY - 46, 2, { sx: 6, vx: [-v.dir * 90, -v.dir * 20], vy: [-30, 30], g: 700, life: 0.9, c: ['#E8C170', '#d9ad55'], r: [4, 7] });
      v.loaded = false;
    }
    if (v.type === 'tron' && p > 0.3 && p < 0.8) {
      spawn(v.x - v.dir * 110, GY - 56, 2, { sx: 3, vx: [-v.dir * 50, -v.dir * 10], vy: [0, 40], g: 700, life: 0.8, c: ['#9a9a9a', '#b5b5b5'], r: [4, 7] });
    }
    if (v.act <= 0) {
      v.act = 0;
      if (v.type === 'ben') { v.loaded = true; sparkle(v.x + v.dir * 0, GY - 110, 6); }
      if (v.type === 'cau' && !v.block) { blockIdx++; v.block = BLOCK_C[blockIdx % 4]; sparkle(v.x + v.dir * 65, GY - 150, 5); }
    }
  }
  // xúc đất: gầu có đất trong nửa sau
  v.dirtInBucket = v.type === 'xuc' && v.act > 0 && (1 - v.act / v.actDur) > 0.5;

  // nảy
  v.hop = Math.max(0, v.hop - dt);
  let by = -Math.sin(Math.min(1, v.hop / 0.45) * Math.PI) * 14;
  const bumpsSpot = spots.find(s => s.k === 'bumps');
  if (bumpsSpot && moving) {
    for (const b of bumpsSpot.b) {
      if (b.flat) continue;
      if (v.type === 'lu') {
        if (Math.abs(b.x - (v.x + v.dir * 50)) < 26) {
          b.flat = true; bumpsSpot.n = bumpsSpot.b.filter(q => q.flat).length;
          SFX.crunch();
          spawn(b.x, GY - 8, 10, { sx: 16, vx: [-120, 120], vy: [-200, -60], g: 800, life: 0.7, c: ['#8d7b68', '#6f6153'], r: [3, 6] });
          award(b.x, GY - 40);
          if (bumpsSpot.b.every(q => q.flat)) complete(bumpsSpot);
        }
      } else if (Math.abs(b.x - v.x) < 80) {
        by -= Math.abs(Math.sin(v.x * 0.11)) * 7;
      }
    }
  }
  v.by = by;
  v.glow = Math.max(0, v.glow - dt);

  // gợi ý bấm nút khi đến gần
  const near = v.type !== 'lu' && !!spotMatch(v.type, workX(), 135);
  btnPulse = near && v.act <= 0 ? 1 : 0;
  if (near && !v.nearPrev && v.tx === null && T - lastNearSay > 6) { lastNearSay = T; say('Bấm nút to nhé!'); }
  if (v.tx === null) v.nearPrev = near;
}
function onArrive() {
  const near = veh.type !== 'lu' && !!spotMatch(veh.type, workX(), 135);
  if (near && T - lastNearSay > 6) { lastNearSay = T; say('Bấm nút to nhé!'); veh.nearPrev = true; }
}

// ---------- Vẽ ----------
function hash(i) { const s = Math.sin(i * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); }

function drawProps(bg) {
  const P = (k) => camX * k;
  if (bg === 'city' || bg === 'bigcity') {
    const off = P(0.45), big = bg === 'bigcity';
    for (let i = Math.floor(off / 90) - 1; i < (off + W) / 90 + 1; i++) {
      const h = (big ? 120 : 50) + hash(i + 7) * (big ? 170 : 90), w = 56 + hash(i + 3) * 26;
      const x = i * 90 - off;
      ctx.fillStyle = big ? ['#9fb8d6', '#b4c8e0', '#8eaacb'][((i % 3) + 3) % 3] : ['#c9dcef', '#d8e4f0', '#bfd3e8'][((i % 3) + 3) % 3];
      if (mapIdx === 8) ctx.fillStyle = ['#d99a8a', '#e6b0a0', '#c98a7f'][((i % 3) + 3) % 3];
      ctx.fillRect(x, GY - 20 - h, w, h + 20);
      ctx.fillStyle = mapIdx === 8 ? 'rgba(255,230,150,0.8)' : 'rgba(255,255,255,0.6)';
      for (let r = 0; r < Math.floor(h / 26); r++) for (let c = 0; c < 2; c++) ctx.fillRect(x + 10 + c * (w / 2), GY - h - 6 + r * 26, 12, 12);
    }
    const cx = 1400 - P(0.5);
    if (cx > -300 && cx < W + 300) {
      ctx.strokeStyle = '#f0a24a'; ctx.lineWidth = 6;
      ctx.beginPath(); ctx.moveTo(cx, GY - 10); ctx.lineTo(cx, GY - 260); ctx.moveTo(cx - 60, GY - 250); ctx.lineTo(cx + 200, GY - 250); ctx.stroke();
      ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx + 150, GY - 250); ctx.lineTo(cx + 150, GY - 190); ctx.stroke();
    }
  } else if (bg === 'flowers' || bg === 'forest') {
    const off = P(0.45), forest = bg === 'forest';
    for (let i = Math.floor(off / 70) - 1; i < (off + W) / 70 + 1; i++) {
      const x = i * 70 - off + hash(i) * 30, h = (forest ? 90 : 40) + hash(i + 4) * (forest ? 80 : 40);
      ctx.fillStyle = '#8a6a4a'; ctx.fillRect(x - 5, GY - 20 - h * 0.4, 10, h * 0.4 + 20);
      ctx.fillStyle = forest ? ['#3d9a4a', '#4cb05a', '#2f8a40'][((i % 3) + 3) % 3] : '#7cc96a';
      circ(x, GY - 20 - h * 0.55, h * 0.35); ctx.fill(); circ(x - h * 0.2, GY - 20 - h * 0.4, h * 0.25); ctx.fill(); circ(x + h * 0.2, GY - 20 - h * 0.4, h * 0.25); ctx.fill();
    }
    if (!forest) {
      const off2 = P(0.8), FC = ['#FF6B9A', '#FFD43B', '#ffffff', '#B197FC', '#FF8A3D'];
      for (let i = Math.floor(off2 / 24) - 1; i < (off2 + W) / 24 + 1; i++) {
        const x = i * 24 - off2 + hash(i + 2) * 12, y = GY - 12 - hash(i + 8) * 26;
        circ(x, y, 5); ctx.fillStyle = FC[((i % 5) + 5) % 5]; ctx.fill(); circ(x, y, 2); ctx.fillStyle = '#FFA94D'; ctx.fill();
      }
    }
  } else if (bg === 'sea') {
    ctx.fillStyle = '#5bc9ee'; ctx.fillRect(0, GY - 90, W, 90);
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = 3;
    for (let r = 0; r < 3; r++) { ctx.beginPath(); for (let x = -20; x <= W + 20; x += 10) ctx.lineTo(x, GY - 75 + r * 25 + Math.sin((x + P(0.3)) * 0.05 + T * 2 + r) * 3); ctx.stroke(); }
    const bx = ((600 - P(0.3) + T * 10) % (W + 300) + W + 300) % (W + 300) - 150;
    ctx.beginPath(); ctx.moveTo(bx - 40, GY - 95); ctx.lineTo(bx + 40, GY - 95); ctx.lineTo(bx + 28, GY - 80); ctx.lineTo(bx - 28, GY - 80); ctx.closePath(); fs('#FF6B6B', 3);
    ctx.beginPath(); ctx.moveTo(bx, GY - 95); ctx.lineTo(bx, GY - 150); ctx.lineTo(bx + 34, GY - 100); ctx.closePath(); fs('#ffffff', 3);
    const off = P(0.7);
    for (let i = Math.floor(off / 260) - 1; i < (off + W) / 260 + 1; i++) {
      const x = i * 260 - off + 80;
      ctx.strokeStyle = '#9c6b3c'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, GY); ctx.quadraticCurveTo(x + 10, GY - 60, x + 20, GY - 110); ctx.stroke();
      ctx.fillStyle = '#34a853';
      for (let k = 0; k < 5; k++) { ctx.save(); ctx.translate(x + 20, GY - 110); ctx.rotate(-Math.PI / 2 + (k - 2) * 0.6); ctx.beginPath(); ctx.ellipse(28, 0, 30, 9, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    }
  } else if (bg === 'cactus') {
    const off = P(0.5);
    for (let i = Math.floor(off / 200) - 1; i < (off + W) / 200 + 1; i++) {
      const x = i * 200 - off + hash(i) * 80, h = 50 + hash(i + 1) * 50;
      ctx.fillStyle = '#4caf50'; ctx.strokeStyle = '#2e7d32'; ctx.lineWidth = 3;
      rr(x - 9, GY - h - 10, 18, h + 10, 9); ctx.fill(); ctx.stroke();
      rr(x - 30, GY - h * 0.75, 12, h * 0.35, 6); ctx.fill(); ctx.stroke();
      rr(x + 18, GY - h * 0.85, 12, h * 0.35, 6); ctx.fill(); ctx.stroke();
    }
  } else if (bg === 'snow') {
    const off = P(0.5);
    for (let i = Math.floor(off / 110) - 1; i < (off + W) / 110 + 1; i++) {
      const x = i * 110 - off + hash(i) * 40, h = 70 + hash(i + 3) * 60;
      ctx.fillStyle = '#2f7d55';
      for (let k = 0; k < 3; k++) { ctx.beginPath(); ctx.moveTo(x, GY - 20 - h + k * h * 0.25); ctx.lineTo(x - 26 - k * 6, GY - 20 - h * 0.45 + k * h * 0.22); ctx.lineTo(x + 26 + k * 6, GY - 20 - h * 0.45 + k * h * 0.22); ctx.closePath(); ctx.fill(); }
      ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(x, GY - 20 - h); ctx.lineTo(x - 10, GY - 20 - h * 0.82); ctx.lineTo(x + 10, GY - 20 - h * 0.82); ctx.closePath(); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.9)';
    for (let i = 0; i < 40; i++) { const x = (hash(i) * W + T * 10 * (1 + hash(i + 3))) % W, y = (hash(i + 7) * H + T * 40 * (0.5 + hash(i + 1))) % GY; circ(x, y, 2 + hash(i + 2) * 2.5); ctx.fill(); }
  } else if (bg === 'mountain') {
    const off = P(0.3);
    for (let i = Math.floor(off / 260) - 1; i < (off + W) / 260 + 1; i++) {
      const x = i * 260 - off + hash(i) * 60, h = 150 + hash(i + 2) * 120;
      ctx.beginPath(); ctx.moveTo(x - 150, GY); ctx.lineTo(x, GY - h); ctx.lineTo(x + 150, GY); ctx.closePath(); ctx.fillStyle = '#8796ab'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(x, GY - h); ctx.lineTo(x - 38, GY - h + 50); ctx.lineTo(x - 12, GY - h + 40); ctx.lineTo(x + 8, GY - h + 55); ctx.lineTo(x + 38, GY - h + 50); ctx.closePath(); ctx.fillStyle = '#fff'; ctx.fill();
    }
  } else if (bg === 'castle') {
    // cầu vồng
    const rx = W * 0.5 - P(0.1) % 400;
    ['#FF4D4D', '#FF9F1A', '#FFE14D', '#34C759', '#2F8CFF', '#8B5CF6'].forEach((c, i) => {
      ctx.beginPath(); ctx.arc(rx, GY, 300 - i * 14, Math.PI, 0); ctx.lineWidth = 14; ctx.strokeStyle = c; ctx.globalAlpha = 0.7; ctx.stroke(); ctx.globalAlpha = 1;
    });
    const cx = 900 - P(0.4);
    for (const dx of [-90, 0, 90]) {
      const h = dx === 0 ? 200 : 140;
      ctx.fillStyle = '#f3d9ff'; ctx.fillRect(cx + dx - 30, GY - h, 60, h);
      ctx.beginPath(); ctx.moveTo(cx + dx - 38, GY - h); ctx.lineTo(cx + dx, GY - h - 60); ctx.lineTo(cx + dx + 38, GY - h); ctx.closePath(); ctx.fillStyle = '#FF8FC8'; ctx.fill();
      ctx.fillStyle = '#c9a8e8'; rr(cx + dx - 10, GY - h + 30, 20, 26, 10); ctx.fill();
    }
    ctx.fillStyle = '#ead0fb'; ctx.fillRect(cx - 70, GY - 90, 140, 90);
  }
}

function drawBackground() {
  const th = theme;
  const g = ctx.createLinearGradient(0, 0, 0, GY);
  g.addColorStop(0, th.sky[0]); g.addColorStop(1, th.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, GY);
  // mặt trời
  const su = UI.sun();
  ctx.save(); ctx.translate(su.x, su.y);
  const spin = sunA < 1.2 ? ease(sunA / 1.2) * TAU : 0;
  ctx.rotate(spin + T * 0.1);
  ctx.strokeStyle = mapIdx === 8 ? '#FF8A3D' : '#FFC93C'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 10; i++) { ctx.rotate(TAU / 10); ctx.beginPath(); ctx.moveTo(su.r + 8, 0); ctx.lineTo(su.r + 22, 0); ctx.stroke(); }
  ctx.restore();
  circ(su.x, su.y, su.r); fs(mapIdx === 8 ? '#FFB347' : '#FFE14D', 4, '#E9A800');
  eyes(su.x, su.y - 4, 6, { t: T, seed: 900 });
  smile(su.x, su.y + 16, 12);
  // mây
  for (let i = 0; i < 6; i++) {
    const span = W + 360;
    const x = (((i * 430 + 80 - camX * 0.15 + T * 8) % span) + span) % span - 180;
    const y = 50 + hash(i) * Math.max(60, GY * 0.35);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    circ(x, y, 26); ctx.fill(); circ(x + 30, y - 12, 32); ctx.fill(); circ(x + 64, y, 26); ctx.fill();
    rr(x - 10, y, 92, 24, 12); ctx.fill();
  }
  // đồi xa
  if (th.bg !== 'sea') {
    ctx.fillStyle = th.hill;
    ctx.beginPath(); ctx.moveTo(0, GY);
    for (let x = 0; x <= W + 20; x += 20) ctx.lineTo(x, GY - 60 - Math.sin((x + camX * 0.25) * 0.006) * 30 - Math.sin((x + camX * 0.25) * 0.017) * 12);
    ctx.lineTo(W, GY); ctx.closePath(); ctx.fill();
  }
  drawProps(th.bg);
  // mặt đất
  ctx.fillStyle = th.ground; ctx.fillRect(0, GY, W, H - GY);
  ctx.fillStyle = th.grass; ctx.fillRect(0, GY - 6, W, 10);
  ctx.fillStyle = th.bg === 'snow' ? 'rgba(120,150,190,0.25)' : 'rgba(80,45,15,0.22)';
  const s0 = Math.floor(camX / 37);
  for (let i = s0; i < s0 + W / 37 + 2; i++) {
    const x = i * 37 - camX + hash(i) * 20, y = GY + 18 + hash(i + 50) * (H - GY - 30);
    circ(x, y, 2 + hash(i + 9) * 4); ctx.fill();
  }
}

function drawFence(x) {
  rr(x - 30, GY - 60, 60, 60, 4); fs('#ffffff', 3.5);
  ctx.save(); rr(x - 30, GY - 60, 60, 60, 4); ctx.clip();
  ctx.fillStyle = '#FF4D4D';
  for (let i = -3; i < 4; i++) { ctx.beginPath(); ctx.moveTo(x + i * 24, GY); ctx.lineTo(x + i * 24 + 12, GY); ctx.lineTo(x + i * 24 + 72, GY - 60); ctx.lineTo(x + i * 24 + 60, GY - 60); ctx.fill(); }
  ctx.restore();
  rr(x - 30, GY - 60, 60, 60, 4); fs(null, 3.5);
}

function spotTop(s) {
  if (s.k === 'mound') return GY - 20 - s.d * 30 * 1.0 - 10;
  if (s.k === 'house') return GY - 14 - s.n * 42 - (s.done ? 52 : 0);
  if (s.k === 'pit') return GY - 20;
  if (s.k === 'slab') return GY - 34;
  return GY - 26;
}

function drawSpot(s) {
  const x = s.x;
  if (s.k === 'mound') {
    const h = 18 + s.d * 30;
    ctx.beginPath(); ctx.moveTo(x - 100, GY + 2);
    ctx.bezierCurveTo(x - 62, GY - h * 1.35, x + 62, GY - h * 1.35, x + 100, GY + 2); ctx.closePath();
    fs('#a8692f', 4);
    ctx.fillStyle = '#8a5424';
    for (let i = 0; i < 6; i++) { circ(x - 50 + i * 20, GY - h * (0.2 + 0.5 * hash(i + x)), 4); ctx.fill(); }
    if (s.done) { ctx.globalAlpha = 0.5 + 0.5 * Math.sin(T * 6); drawStar(x, GY - h - 26, 14, T); ctx.globalAlpha = 1; }
  } else if (s.k === 'pit') {
    ctx.beginPath(); ctx.ellipse(x, GY + 10, 92, 24, 0, 0, TAU); fs('#5a3518', 4);
    const f = clamp(s.d / 3, 0, 1);
    if (f > 0.02) { ctx.beginPath(); ctx.ellipse(x, GY + 10, 88 * Math.sqrt(f), 21 * Math.sqrt(f), 0, 0, TAU); fs('#E8C170', 0); }
    if (s.done) {
      ctx.beginPath(); ctx.ellipse(x, GY + 4, 80, 30, 0, Math.PI, 0); ctx.closePath(); fs('#9BE27A', 4);
      const fc = ['#FF6B9A', '#FFD43B', '#ffffff', '#B197FC'];
      for (let i = 0; i < 5; i++) {
        const fx = x - 48 + i * 24, fy = GY - 14 - Math.sin(i * 1.1) * 6;
        for (let k = 0; k < 5; k++) { circ(fx + Math.cos(k * TAU / 5 + T) * 6, fy + Math.sin(k * TAU / 5 + T) * 6, 5); fs(fc[i % 4], 0); }
        circ(fx, fy, 4); fs('#FFA94D', 0);
      }
    }
  } else if (s.k === 'house') {
    rr(x - 82, GY - 14, 164, 16, 4); fs('#9e9e9e', 4);
    const n = s.n;
    for (let i = 0; i < n; i++) {
      const drop = i === n - 1 ? ease(s.anim) * 90 : 0;
      const y = GY - 14 - (i + 1) * 42 - drop;
      rr(x - 70, y, 140, 42, 4); fs(FLOOR_C[i % 4], 4);
      if (i === 0 && s.done) { rr(x - 14, y + 10, 28, 32, 4); fs('#9C6644', 3); }
      else { rr(x - 50, y + 10, 26, 20, 3); fs('#d9f2ff', 3); }
      rr(x + 24, y + 10, 26, 20, 3); fs('#d9f2ff', 3);
    }
    if (s.done) {
      const y = GY - 14 - n * 42;
      ctx.beginPath(); ctx.moveTo(x - 88, y); ctx.lineTo(x, y - 52); ctx.lineTo(x + 88, y); ctx.closePath(); fs('#E8590C', 4);
      thickLine(x, y - 52, x, y - 92, 3, '#555');
      ctx.beginPath(); ctx.moveTo(x, y - 92); ctx.lineTo(x + 30 + Math.sin(T * 6) * 4, y - 84); ctx.lineTo(x, y - 76); ctx.closePath(); fs('#FF4D4D', 2.5);
    } else if (n === 0) {
      ctx.setLineDash([8, 8]); rr(x - 70, GY - 56, 140, 42, 4); fs(null, 3, 'rgba(255,255,255,0.8)'); ctx.setLineDash([]);
    }
  } else if (s.k === 'slab') {
    rr(x - 92, GY - 30, 184, 34, 4); fs('#c58b4b', 4);
    rr(x - 82, GY - 24, 164, 22, 3); fs('#6b4a2b', 3);
    const f = clamp(s.d / 3, 0, 1);
    if (f > 0.02) {
      const h = 22 * f;
      rr(x - 82, GY - 2 - h, 164, h, 3); fs(s.done ? '#c7c7c7' : '#a6a6a6', 0);
    }
    if (s.done) {
      ctx.save(); ctx.translate(x, GY - 13); ctx.scale(0.5, 0.5);
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.bezierCurveTo(-30, -10, -15, -30, 0, -15); ctx.bezierCurveTo(15, -30, 30, -10, 0, 10);
      fs('#ff8fab', 4); ctx.restore();
      if (Math.random() < 0.05) sparkle(x + rnd(-70, 70), GY - 14, 1);
    }
  } else if (s.k === 'bumps') {
    const x0 = s.x - 40, x1 = s.x + (BUMP_N - 1) * BUMP_GAP + 40;
    rr(x0, GY - 6, x1 - x0, 14, 4); fs('#555', 3);
    if (s.done) {
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.setLineDash([16, 14]);
      ctx.beginPath(); ctx.moveTo(x0 + 10, GY + 1); ctx.lineTo(x1 - 10, GY + 1); ctx.stroke(); ctx.setLineDash([]);
    }
    for (const b of s.b) {
      if (b.d < 0.03) continue;
      const h = 24 * b.d;
      ctx.beginPath(); ctx.ellipse(b.x, GY - 4, 24, h, 0, Math.PI, 0); ctx.closePath(); fs('#8d7b68', 3.5);
      ctx.fillStyle = '#6f6153';
      circ(b.x - 8, GY - 4 - h * 0.4, 3.5); ctx.fill(); circ(b.x + 7, GY - 4 - h * 0.6, 3); ctx.fill();
    }
  }
}

function drawDeco(d) {
  const x = d.x, a = d.a;
  if (d.k === 'cone') {
    const w = a < 1 ? Math.sin(a * 18) * 0.35 * (1 - a) : 0;
    ctx.save(); ctx.translate(x, GY); ctx.rotate(w);
    rr(-24, -8, 48, 8, 3); fs('#FF7A1A', 3);
    ctx.beginPath(); ctx.moveTo(-17, -8); ctx.lineTo(-5, -58); ctx.lineTo(5, -58); ctx.lineTo(17, -8); ctx.closePath(); fs('#FF7A1A', 3.5);
    ctx.fillStyle = '#fff'; ctx.fillRect(-11, -34, 22, 8); ctx.fillRect(-7, -50, 14, 6);
    ctx.restore();
  } else if (d.k === 'pipe') {
    const jump = a < 0.9 ? Math.sin(a / 0.9 * Math.PI) * 70 : 0;
    // mèo
    const cy = GY - 40 - jump;
    if (a < 0.9 || true) {
      ctx.save(); ctx.translate(x + 2, cy);
      ctx.beginPath(); ctx.moveTo(-16, -12); ctx.lineTo(-12, -30); ctx.lineTo(-3, -16); ctx.moveTo(16, -12); ctx.lineTo(12, -30); ctx.lineTo(3, -16);
      ctx.fillStyle = '#FFA94D'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.stroke();
      circ(0, 0, 18); fs('#FFA94D', 3);
      eyes(0, -2, 4, { t: T, seed: 300 });
      ctx.fillStyle = '#ff8fab'; circ(0, 6, 2.5); ctx.fill();
      ctx.restore();
    }
    // ống cống
    ctx.beginPath(); ctx.ellipse(x, GY - 32, 34, 34, 0, 0, TAU); fs('#b5b5b5', 4);
    ctx.beginPath(); ctx.ellipse(x, GY - 32, 22, 22, 0, 0, TAU); fs('#5c5c5c', 3);
    if (jump < 30) { ctx.save(); ctx.beginPath(); ctx.ellipse(x, GY - 32, 21, 21, 0, 0, TAU); ctx.clip();
      ctx.translate(x + 2, GY - 34); circ(0, 0, 14); fs('#FFA94D', 0); eyes(0, -2, 3.5, { t: T, seed: 301 }); ctx.restore(); }
  } else if (d.k === 'lamp') {
    thickLine(x, GY, x, GY - 200, 6, '#6c757d');
    thickLine(x, GY - 200, x + 40, GY - 200, 5, '#6c757d');
    rr(x + 28, GY - 200, 26, 12, 4); fs('#FFE066', 3);
    // chim
    let bx = x + 14, byy = GY - 214;
    if (a < 2) { const k = a / 2; bx += Math.sin(k * TAU) * 90; byy -= Math.sin(k * Math.PI) * 110; }
    const flap = a < 2 ? Math.sin(T * 30) * 8 : 0;
    ctx.save(); ctx.translate(bx, byy);
    ctx.beginPath(); ctx.ellipse(0, 0, 14, 11, 0, 0, TAU); fs('#4DABF7', 3);
    ctx.beginPath(); ctx.moveTo(-4, -2); ctx.lineTo(-14, -10 - flap); ctx.lineTo(4, -4); ctx.closePath(); fs('#339AF0', 2.5);
    ctx.beginPath(); ctx.moveTo(13, -1); ctx.lineTo(21, 2); ctx.lineTo(13, 4); ctx.closePath(); fs('#FFA94D', 2);
    circ(6, -3, 2.5); fs('#222', 0);
    ctx.restore();
  } else if (d.k === 'barrel') {
    const hop = a < 0.6 ? Math.sin(a / 0.6 * Math.PI) * 30 : 0;
    const y = GY - hop;
    rr(x - 22, y - 56, 44, 56, 8); fs('#2F8CFF', 3.5);
    ctx.fillStyle = '#1c6fd1'; ctx.fillRect(x - 22, y - 42, 44, 5); ctx.fillRect(x - 22, y - 18, 44, 5);
  } else if (d.k === 'dog') {
    // chuồng chó
    ctx.beginPath(); ctx.moveTo(x - 46, GY); ctx.lineTo(x - 46, GY - 50); ctx.lineTo(x, GY - 84); ctx.lineTo(x + 46, GY - 50); ctx.lineTo(x + 46, GY); ctx.closePath(); fs('#d9480f', 4);
    ctx.beginPath(); ctx.arc(x, GY, 22, Math.PI, 0); ctx.closePath(); fs('#3b2b20', 0);
    const out = a < 1.2 ? Math.sin(a / 1.2 * Math.PI) : 0;
    ctx.save(); ctx.translate(x, GY - 14 - out * 18);
    circ(0, 0, 16); fs('#f1e3c8', 3);
    ctx.beginPath(); ctx.ellipse(-15, 2, 6, 12, 0.3, 0, TAU); fs('#a0785a', 2.5);
    ctx.beginPath(); ctx.ellipse(15, 2, 6, 12, -0.3, 0, TAU); fs('#a0785a', 2.5);
    eyes(0, -3, 3.5, { t: T, seed: 700 });
    circ(0, 6, 3); fs('#222', 0);
    ctx.restore();
  }
}

function drawFloatStars() {
  for (const f of fstars) {
    if (f.got) continue;
    const y = GY - 150 + Math.sin(T * 2 + f.ph) * 10;
    const x = f.x;
    ctx.globalAlpha = 0.35; circ(x, y, 24 + Math.sin(T * 4 + f.ph) * 3); fs('#FFF3B0', 0); ctx.globalAlpha = 1;
    drawStar(x, y, 17, Math.sin(T * 1.5 + f.ph) * 0.3);
  }
}

function drawParticles() {
  for (const p of parts) {
    const k = clamp(p.life / p.max, 0, 1);
    if (p.k === 'smoke') {
      ctx.globalAlpha = 0.55 * k; circ(p.x, p.y, p.r * (1.6 - k * 0.6)); fs(p.c, 0);
    } else if (p.k === 'conf') {
      ctx.globalAlpha = Math.min(1, k * 2);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.fillStyle = p.c; ctx.fillRect(-p.r, -p.r / 2, p.r * 2, p.r); ctx.restore();
    } else if (p.k === 'spark') {
      ctx.globalAlpha = k; starPath(p.x, p.y, p.r, p.rot); fs(p.c, 0);
    } else {
      ctx.globalAlpha = Math.min(1, k * 2); circ(p.x, p.y, p.r); fs(p.c, 0);
    }
  }
  ctx.globalAlpha = 1;
}

function vehicleOpts(type, extra) {
  return Object.assign({ t: T, p: 0, wr: 0, loaded: true, block: BLOCK_C[0], drum: T * 60, seed: TYPES.indexOf(type) * 777 }, extra || {});
}

function drawVehicleInWorld() {
  const v = veh, L = lv();
  const p = v.act > 0 ? 1 - v.act / v.actDur : 0;
  if (v.glow > 0) {
    ctx.globalAlpha = Math.min(0.6, v.glow * 0.5);
    circ(v.x, GY - 70, 110 + (1.6 - v.glow) * 60); fs('#FFF6B0', 0); ctx.globalAlpha = 1;
  }
  // bóng
  ctx.globalAlpha = 0.18; ctx.beginPath(); ctx.ellipse(v.x, GY + 2, 100, 10, 0, 0, TAU); fs('#000', 0); ctx.globalAlpha = 1;
  const pop = v.glow > 0 ? 1 + Math.sin(v.glow * 12) * 0.04 : 1;
  const o = vehicleOpts(v.type, { p, wr: v.wr, loaded: v.type === 'xuc' ? v.dirtInBucket : v.loaded, block: v.block, drum: v.drum });
  drawVehicleAt(v.type, L, v.x, GY + v.by, pop, v.dir, o);
}

function drawArrow(x, y, rot, sc) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc);
  ctx.beginPath();
  ctx.moveTo(0, 30); ctx.lineTo(-30, -2); ctx.lineTo(-13, -2); ctx.lineTo(-13, -32); ctx.lineTo(13, -32); ctx.lineTo(13, -2); ctx.lineTo(30, -2); ctx.closePath();
  ctx.lineJoin = 'round'; fs('#FFE14D', 4.5);
  ctx.restore();
}
function drawHint() {
  arrowHit = null;
  if (state !== 'play') return;
  const s = hintSpot();
  if (!s) return;
  const sx = s.hx - camX;
  const bob = Math.sin(T * 5) * 8;
  const sc = 1 + (arrowPulse > 0 ? Math.abs(Math.sin(T * 8)) * 0.35 : 0);
  // ẩn mũi tên khi xe đã ở đúng chỗ
  if (veh.type !== 'lu' && spotMatch(veh.type, workX(), 135) === s) return;
  if (sx > 40 && sx < W - 40) {
    const y = spotTop(s) - 50 + bob;
    drawArrow(sx, y, 0, sc);
    arrowHit = { x: sx, y, s };
  } else {
    const left = sx < 0;
    const x = left ? 46 + SAFE.l + bob : W - 46 - SAFE.r - bob;
    const y = GY - 120;
    drawArrow(x, y, left ? Math.PI / 2 : -Math.PI / 2, sc);
    arrowHit = { x, y, s };
  }
}

function actionIcon(t, x, y) {
  ctx.save(); ctx.translate(x, y); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (t === 'xuc') {
    ctx.rotate(-0.3);
    ctx.beginPath(); ctx.moveTo(-22, -14); ctx.lineTo(22, -14); ctx.quadraticCurveTo(28, 26, -2, 26); ctx.quadraticCurveTo(-22, 14, -22, -14); ctx.closePath(); fs('#8a8a8a', 4);
    ctx.beginPath(); ctx.ellipse(0, -14, 20, 10, 0, Math.PI, 0); fs('#a8692f', 3);
  } else if (t === 'cau') {
    ctx.beginPath(); ctx.moveTo(0, -30); ctx.lineTo(0, -6); ctx.lineWidth = 4; ctx.strokeStyle = '#333'; ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 4, 10, -0.3 * Math.PI, 1.1 * Math.PI); ctx.lineWidth = 6; ctx.strokeStyle = '#555'; ctx.stroke();
    rr(-22, 16, 44, 18, 4); fs('#FF6B6B', 3.5);
  } else if (t === 'ben') {
    ctx.rotate(-0.4);
    rr(-26, -16, 52, 30, 4); fs('#2F8CFF', 4);
    ctx.beginPath(); ctx.ellipse(-2, -16, 22, 9, 0, Math.PI, 0); fs('#E8C170', 3);
    ctx.rotate(0.4); ctx.fillStyle = '#E8C170'; circ(-26, 18, 5); ctx.fill(); circ(-20, 28, 4); ctx.fill();
  } else if (t === 'tron') {
    ctx.rotate(T * 4);
    circ(0, 0, 26); fs('#f4f4f4', 4);
    ctx.strokeStyle = '#34C759'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(0, 0, 15, 0, Math.PI * 1.3); ctx.stroke();
  } else if (t === 'lu') {
    // cái còi
    ctx.beginPath(); ctx.moveTo(-24, -10); ctx.lineTo(-8, -10); ctx.lineTo(18, -26); ctx.lineTo(18, 26); ctx.lineTo(-8, 10); ctx.lineTo(-24, 10); ctx.closePath(); fs('#FFC21A', 4);
    ctx.lineWidth = 4; ctx.strokeStyle = OUT;
    ctx.beginPath(); ctx.arc(20, 0, 14, -0.8, 0.8); ctx.stroke();
  }
  ctx.restore();
}

function drawUI() {
  // lọ sao
  const j = UI.jar();
  const P = save.p[veh.type];
  const pop = 1 + jarPop * 0.15;
  ctx.save(); ctx.translate(j.x + j.w / 2, j.y + j.h / 2); ctx.scale(pop, pop); ctx.translate(-j.w / 2, -j.h / 2);
  rr(8, 0, j.w - 16, 14, 5); fs('#FF9D2E', 3.5);
  rr(0, 12, j.w, j.h - 12, 18); fs('rgba(255,255,255,0.55)', 4);
  const fh = (j.h - 20) * (P.st / STARS_PER_LEVEL);
  if (fh > 0) { ctx.save(); rr(0, 12, j.w, j.h - 12, 18); ctx.clip(); ctx.fillStyle = 'rgba(255,214,31,0.55)'; ctx.fillRect(0, j.h - fh - 4, j.w, fh + 4); ctx.restore(); }
  for (let i = 0; i < P.st; i++) drawStar(20 + (i % 2) * 34 + (i === 4 ? 17 : 0) - (i === 4 ? 17 : 0) * 0, j.h - 18 - Math.floor(i / 2) * 26, 13, i);
  ctx.restore();
  // cấp xe: các chấm nhỏ dưới lọ
  for (let i = 1; i <= MAX_LV; i++) {
    const x = j.x + 2 + i * 12, y = j.y + j.h + 14;
    drawStar(x, y, 6.5, 0, i <= P.lv ? '#FFD21F' : 'rgba(255,255,255,0.6)');
  }
  if (state === 'play') { drawMapHud(); drawMapButton(); }
  // nút làm việc
  if (state === 'play') {
    const a = UI.act();
    const pulse = btnPulse ? 1 + Math.abs(Math.sin(T * 6)) * 0.1 : 1;
    const press = veh.act > 0 ? 0.92 : 1;
    const r = a.r * pulse * press;
    if (btnPulse) { ctx.globalAlpha = 0.35; circ(a.x, a.y, r + 14 + Math.sin(T * 6) * 6); fs('#FFE14D', 0); ctx.globalAlpha = 1; }
    circ(a.x, a.y + 6, r); fs('rgba(0,0,0,0.25)', 0);
    circ(a.x, a.y, r); fs('#FFD21F', 5, '#C77C00');
    circ(a.x, a.y, r * 0.78); fs('#FFE780', 0);
    actionIcon(veh.type, a.x, a.y);
    // nút đổi xe
    const sw = UI.sw();
    circ(sw.x, sw.y + 5, sw.r); fs('rgba(0,0,0,0.25)', 0);
    circ(sw.x, sw.y, sw.r); fs('#ffffff', 5, '#6c8ead');
    // mini 3 xe xếp chồng
    ctx.save(); ctx.beginPath(); ctx.arc(sw.x, sw.y, sw.r - 4, 0, TAU); ctx.clip();
    drawVehicleFit('ben', save.p.ben.lv, sw.x - 14, sw.y + 4, 56, 30, vehicleOpts('ben'));
    drawVehicleFit('xuc', save.p.xuc.lv, sw.x + 10, sw.y + 26, 62, 34, vehicleOpts('xuc'));
    ctx.restore();
  }
  // bánh răng cho bố mẹ (giữ để mở)
  if (state !== 'start') {
    const g = UI.gear();
    ctx.globalAlpha = 0.55;
    ctx.save(); ctx.translate(g.x, g.y);
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 8; i++) { ctx.rotate(TAU / 8); ctx.fillRect(-4, -g.r - 5, 8, 10); }
    ctx.restore();
    circ(g.x, g.y, g.r); fs('#ffffff', 0); circ(g.x, g.y, 7); fs('#7c8a99', 0);
    ctx.globalAlpha = 1;
    if (gearPid !== null) {
      ctx.beginPath(); ctx.arc(g.x, g.y, g.r + 10, -Math.PI / 2, -Math.PI / 2 + TAU * (gearT / 1.5));
      ctx.lineWidth = 6; ctx.strokeStyle = '#2F8CFF'; ctx.lineCap = 'round'; ctx.stroke();
    }
  }
  // gợn chạm
  for (const r of ripples) {
    ctx.globalAlpha = 1 - r.t / 0.6; circ(r.x, r.y, 10 + r.t * 70);
    ctx.lineWidth = 5; ctx.strokeStyle = '#ffffff'; ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // sao bay
  const j2 = UI.jar();
  for (const f of flyers) {
    if (f.t < 0) continue;
    const k = ease(f.t / f.dur);
    const tx = j2.x + j2.w / 2, ty = j2.y + j2.h / 2;
    const cx = lerp(f.x, tx, 0.3), cy = Math.min(f.y, ty) - 120;
    const x = (1 - k) * (1 - k) * f.x + 2 * (1 - k) * k * cx + k * k * tx;
    const y = (1 - k) * (1 - k) * f.y + 2 * (1 - k) * k * cy + k * k * ty;
    drawStar(x, y, 20 - k * 6, f.t * 8);
  }
}

function text(str, x, y, size, col, align, weight) {
  ctx.font = (weight || 800) + ' ' + size + 'px ui-rounded, "SF Pro Rounded", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.textAlign = align || 'center'; ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';
  ctx.lineWidth = size * 0.22; ctx.strokeStyle = 'rgba(59,43,32,0.9)'; ctx.strokeText(str, x, y);
  ctx.fillStyle = col || '#fff'; ctx.fillText(str, x, y);
}

function drawPicker() {
  ctx.fillStyle = 'rgba(20,40,80,0.55)'; ctx.fillRect(0, 0, W, H);
  const portrait = W < H;
  const cols = portrait ? 2 : 5;
  const rows = Math.ceil(TYPES.length / cols);
  const top = 70 + SAFE.t;
  const availH = H - top - 20 - SAFE.b, availW = W - 30 - SAFE.l - SAFE.r;
  const gap = 14;
  const cw = Math.min(230, (availW - gap * (cols - 1)) / cols);
  const ch = Math.min(portrait ? 230 : 300, (availH - gap * (rows - 1)) / rows);
  text('Bé chọn xe nào?', W / 2, top - 32, 30, '#fff');
  pickerCards = [];
  TYPES.forEach((t, i) => {
    const r = Math.floor(i / cols), c = i % cols;
    const inRow = Math.min(cols, TYPES.length - r * cols);
    const rowW = inRow * cw + (inRow - 1) * gap;
    const x = (W - rowW) / 2 + c * (cw + gap);
    const y = top + r * (ch + gap) + (availH - (rows * ch + (rows - 1) * gap)) / 2;
    const bounce = Math.sin(T * 3 + i) * 3;
    const sel = t === veh.type;
    rr(x, y + bounce, cw, ch, 22); fs(sel ? '#FFF7D6' : '#ffffff', sel ? 6 : 4, sel ? '#FFB020' : '#6c8ead');
    const L = save.p[t].lv;
    drawVehicleFit(t, L, x + cw / 2, y + bounce + ch - 40, cw - 26, ch - 64, vehicleOpts(t, { wr: T * 2 }));
    const sp = Math.min(20, (cw - 20) / MAX_LV);
    for (let k = 1; k <= MAX_LV; k++) drawStar(x + cw / 2 + (k - 3.5) * sp, y + bounce + ch - 20, 7.5, 0, k <= L ? '#FFD21F' : '#e3e3e3');
    pickerCards.push({ t, x, y, w: cw, h: ch });
  });
}

function drawStart() {
  ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(0, 0, W, H);
  const portrait = W < H;
  const ty = portrait ? H * 0.2 : H * 0.17;
  text('Bé Lái Xe', W / 2, ty, portrait ? 46 : 50, '#FFD21F');
  text('Công Trường', W / 2, ty + (portrait ? 54 : 58), portrait ? 40 : 44, '#ffffff');
  const r = 66 + Math.sin(T * 4) * 5;
  const cx = W / 2, cy = portrait ? H * 0.43 : H * 0.5;
  circ(cx, cy + 7, r); fs('rgba(0,0,0,0.25)', 0);
  circ(cx, cy, r); fs('#34C759', 6, '#1f8a3b');
  ctx.beginPath(); ctx.moveTo(cx - 20, cy - 30); ctx.lineTo(cx + 34, cy); ctx.lineTo(cx - 20, cy + 30); ctx.closePath(); ctx.lineJoin = 'round'; fs('#ffffff', 4, '#1f8a3b');
}

function drawSleep() {
  ctx.fillStyle = 'rgba(15,25,70,' + (0.82 * nightK) + ')'; ctx.fillRect(0, 0, W, H);
  if (nightK < 0.3) return;
  ctx.globalAlpha = clamp((nightK - 0.3) / 0.7, 0, 1);
  for (let i = 0; i < 40; i++) {
    const x = hash(i) * W, y = hash(i + 99) * GY * 0.8;
    drawStar(x, y, 3 + hash(i + 5) * 4 * (0.7 + 0.3 * Math.sin(T * 2 + i)), 0, '#FFF3B0');
  }
  circ(W * 0.22, 90 + SAFE.t, 40); fs('#FFF3B0', 0);
  circ(W * 0.22 + 18, 80 + SAFE.t, 36); fs('rgba(15,25,70,1)', 0);
  // gara
  const gw = Math.min(W - 40, 820), gx = (W - gw) / 2, gtop = GY - 170;
  rr(gx, gtop, gw, 175, 14); fs('#4b5a8a', 4, '#202a4d');
  const n = TYPES.length, slot = gw / n;
  TYPES.forEach((t, i) => {
    drawVehicleFit(t, save.p[t].lv, gx + slot * (i + 0.5), GY, slot - 10, 140, vehicleOpts(t, { sleep: true }));
    const zt = (T * 0.6 + i * 0.3) % 1;
    text('z', gx + slot * (i + 0.5) + 20 + zt * 16, gtop + 10 - zt * 40, 16 + zt * 12, '#ffffff');
  });
  ctx.globalAlpha = 1;
}

function drawSettings() {
  ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, W, H);
  const L = settingsRows();
  rr(L.px, L.py, L.pw, L.ph, 22); fs('#ffffff', 4, '#6c8ead');
  ctx.font = '800 22px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#2b3a55'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('Dành cho bố mẹ', L.px + L.pw / 2, L.py + 34);
  for (const r of L.rows) {
    rr(r.x, r.y, r.w, r.h, 14); fs(r.id === 'close' ? '#34C759' : r.id === 'reset' && resetArm > T ? '#FF6B6B' : '#eef4fb', 3, '#9db3cc');
    ctx.font = '700 19px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
    ctx.fillStyle = r.id === 'close' ? '#ffffff' : '#2b3a55';
    ctx.fillText(r.label, r.x + r.w / 2, r.y + r.h / 2);
  }
  ctx.font = '500 14px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  ctx.fillStyle = '#5b6b80';
  const vtxt = !HAS_TTS ? 'Trình duyệt không hỗ trợ giọng nói' : viVoice ? 'Giọng tiếng Việt: ' + viVoice.name : 'Chưa thấy giọng tiếng Việt trên máy này';
  ctx.fillText(vtxt, L.px + L.pw / 2, L.py + L.ph - 22);
}

// Thanh tiến độ bản đồ (trên cùng, giữa): mỗi ô sáng lên khi xong một việc; cuối là cánh cửa
function drawMapHud() {
  const n = theme.goal, gap = 30, y = 36 + SAFE.t;
  const w = n * gap + 40;
  const x0 = W / 2 - w / 2 + 15;
  rr(x0 - 22, y - 20, w + 4, 40, 20); fs('rgba(255,255,255,0.55)', 3, 'rgba(59,43,32,0.5)');
  for (let i = 0; i < n; i++) {
    const on = i < mapDone;
    const sc = on && i === mapDone - 1 ? 1 + hudPop * 0.6 : 1;
    if (on) drawStar(x0 + i * gap, y, 11 * sc, 0); else { circ(x0 + i * gap, y, 6); fs('rgba(59,43,32,0.25)', 0); }
  }
  // cánh cửa
  const gx = x0 + n * gap + 4, open = mapDone >= n;
  rr(gx - 11, y - 14, 22, 28, 5); fs(open ? '#34C759' : '#9C6644', 3);
  if (!open) { circ(gx + 5, y + 2, 2.5); fs('#FFD21F', 0); }
}
function drawMapButton() {
  const m = UI.map();
  circ(m.x, m.y + 4, m.r); fs('rgba(0,0,0,0.2)', 0);
  circ(m.x, m.y, m.r); fs('#ffffff', 4, '#6c8ead');
  // bản đồ gấp nhỏ có đường đi và lá cờ
  ctx.save(); ctx.translate(m.x, m.y);
  ctx.beginPath(); ctx.moveTo(-18, -12); ctx.lineTo(-6, -16); ctx.lineTo(6, -12); ctx.lineTo(18, -16); ctx.lineTo(18, 12); ctx.lineTo(6, 16); ctx.lineTo(-6, 12); ctx.lineTo(-18, 16); ctx.closePath(); fs('#B7E4A0', 2.5);
  ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(-12, 8); ctx.quadraticCurveTo(0, -6, 10, 2); ctx.lineWidth = 2; ctx.strokeStyle = '#d9480f'; ctx.stroke(); ctx.setLineDash([]);
  ctx.beginPath(); ctx.moveTo(10, 2); ctx.lineTo(10, -12); ctx.lineTo(18, -8); ctx.lineTo(10, -5); ctx.lineWidth = 2; ctx.strokeStyle = OUT; ctx.fillStyle = '#FF4D4D'; ctx.fill(); ctx.stroke();
  ctx.restore();
}
function drawMaps() {
  ctx.fillStyle = 'rgba(20,40,80,0.6)'; ctx.fillRect(0, 0, W, H);
  text('Bé chọn bản đồ nào?', W / 2, 40 + SAFE.t, 28, '#fff');
  const portrait = W < H;
  const cols = portrait ? 2 : 5, rows = Math.ceil(MAPS.length / cols);
  const top = 80 + SAFE.t, bottom = H - 20 - SAFE.b;
  const cellW = (W - 40 - SAFE.l - SAFE.r) / cols, cellH = (bottom - top) / rows;
  const r = Math.min(cellW, cellH) * 0.36;
  mapCards = [];
  const pts = [];
  for (let i = 0; i < MAPS.length; i++) {
    const row = Math.floor(i / cols); let col = i % cols;
    if (row % 2 === 1) col = cols - 1 - col; // đường đi ngoằn ngoèo
    pts.push({ x: 20 + SAFE.l + cellW * (col + 0.5), y: top + cellH * (row + 0.5) });
  }
  ctx.setLineDash([12, 10]); ctx.lineWidth = 7; ctx.strokeStyle = 'rgba(255,255,255,0.7)'; ctx.lineCap = 'round';
  ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y))); ctx.stroke(); ctx.setLineDash([]);
  MAPS.forEach((m, i) => {
    const p = pts[i], locked = i > save.unlocked, cur = i === mapIdx;
    const bob = !locked && i === save.unlocked ? Math.sin(T * 4) * 4 : 0;
    const y = p.y + bob;
    if (cur) { ctx.globalAlpha = 0.4; circ(p.x, y, r + 12 + Math.sin(T * 5) * 3); fs('#FFE14D', 0); ctx.globalAlpha = 1; }
    ctx.save(); circ(p.x, y, r); ctx.clip();
    const g = ctx.createLinearGradient(0, y - r, 0, y + r); g.addColorStop(0, m.sky[0]); g.addColorStop(0.62, m.sky[1]); g.addColorStop(0.62, m.ground); g.addColorStop(1, m.ground);
    ctx.fillStyle = g; ctx.fillRect(p.x - r, y - r, r * 2, r * 2);
    ctx.fillStyle = m.hill; ctx.beginPath(); ctx.ellipse(p.x - r * 0.4, y + r * 0.25, r * 0.7, r * 0.35, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = m.grass; ctx.fillRect(p.x - r, y + r * 0.2, r * 2, r * 0.08);
    ctx.restore();
    circ(p.x, y, r); fs(null, 5, locked ? '#5b6b80' : '#ffffff');
    if (locked) {
      ctx.globalAlpha = 0.55; circ(p.x, y, r); fs('#1b2540', 0); ctx.globalAlpha = 1;
      rr(p.x - 14, y - 4, 28, 22, 5); fs('#FFC21A', 3);
      ctx.beginPath(); ctx.arc(p.x, y - 4, 9, Math.PI, 0); ctx.lineWidth = 5; ctx.strokeStyle = OUT; ctx.stroke();
    } else {
      text(String(i + 1), p.x, y - r * 0.15, Math.max(20, r * 0.7), '#ffffff');
      if (save.cleared[i]) drawStar(p.x + r * 0.7, y - r * 0.7, r * 0.3, 0.2);
    }
    mapCards.push({ i, x: p.x, y, r });
  });
}
function drawWin() {
  ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(0, 0, W, H);
  const k = ease(winT / 1.2);
  const land = W > H;
  const gh = Math.min(240, H * (land ? 0.55 : 0.4)), gw = Math.min(W * 0.6, gh * 1.1);
  const cx = land ? W / 2 - 60 : W / 2, gy = 100 + SAFE.t + gh;
  // cổng
  rr(cx - gw / 2 - 18, gy - gh - 18, gw + 36, gh + 18, 14); fs('#b5651d', 5);
  ctx.save(); rr(cx - gw / 2, gy - gh, gw, gh, 8); ctx.clip();
  const ng = MAPS[Math.min(mapIdx + 1, MAPS.length - 1)];
  const g = ctx.createLinearGradient(0, gy - gh, 0, gy); g.addColorStop(0, ng.sky[0]); g.addColorStop(1, ng.sky[1]);
  ctx.fillStyle = g; ctx.fillRect(cx - gw / 2, gy - gh, gw, gh);
  ctx.fillStyle = ng.ground; ctx.fillRect(cx - gw / 2, gy - gh * 0.25, gw, gh * 0.25);
  drawStar(cx, gy - gh * 0.6, gw * 0.14 * (1 + Math.sin(T * 4) * 0.08), T);
  // hai cánh cửa mở dần
  const dw = gw / 2 * (1 - k * 0.92);
  rr(cx - gw / 2, gy - gh, dw, gh, 4); fs('#9C6644', 4);
  rr(cx + gw / 2 - dw, gy - gh, dw, gh, 4); fs('#9C6644', 4);
  ctx.restore();
  text(mapIdx < MAPS.length - 1 ? 'Qua cửa!' : 'Bé giỏi quá!', cx, gy - gh - 48, 38, '#FFD21F');
  if (winT > 1.5) {
    const r = 46 + Math.sin(T * 5) * 4;
    const bx = land ? cx + gw / 2 + 110 : cx, by = land ? gy - gh / 2 : gy + 90;
    circ(bx, by + 6, r); fs('rgba(0,0,0,0.25)', 0);
    circ(bx, by, r); fs('#34C759', 5, '#1f8a3b');
    ctx.beginPath(); ctx.moveTo(bx - 20, by - 14); ctx.lineTo(bx + 4, by - 14); ctx.lineTo(bx + 4, by - 28); ctx.lineTo(bx + 28, by); ctx.lineTo(bx + 4, by + 28); ctx.lineTo(bx + 4, by + 14); ctx.lineTo(bx - 20, by + 14); ctx.closePath(); fs('#ffffff', 3.5, '#1f8a3b');
  }
}
function drawUpgrade() {
  const k = ease(upT / 0.5);
  ctx.fillStyle = 'rgba(20,30,70,' + 0.6 * k + ')'; ctx.fillRect(0, 0, W, H);
  const cx = W / 2, cy = H * 0.52;
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(T * 0.6);
  ctx.fillStyle = 'rgba(255,240,160,0.35)';
  for (let i = 0; i < 12; i++) { ctx.rotate(TAU / 12); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-30, -Math.max(W, H)); ctx.lineTo(30, -Math.max(W, H)); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  const sc = 0.6 + 0.4 * ease(upT / 0.6) + Math.sin(T * 6) * 0.02;
  const bw = Math.min(W * 0.8, 420) * sc, bh = Math.min(H * 0.45, 300) * sc;
  drawVehicleFit(veh.type, lv(), cx, cy + bh * 0.45, bw, bh, vehicleOpts(veh.type, { wr: T * 3, block: BLOCK_C[0] }));
  text(upLabel, cx, Math.max(60 + SAFE.t, cy - bh * 0.62 - 20), 36, '#FFD21F');
  for (let i = 1; i <= MAX_LV; i++) drawStar(cx + (i - 3.5) * 34, cy + bh * 0.45 + 40, 13, 0, i <= lv() ? '#FFD21F' : 'rgba(255,255,255,0.5)');
}

function draw() {
  ctx.setTransform(S * DPR, 0, 0, S * DPR, 0, 0);
  ctx.lineJoin = 'round';
  drawBackground();
  ctx.save(); ctx.translate(-camX, 0);
  drawFence(40); drawFence(WORLD_W - 40);
  spots.forEach(drawSpot);
  decos.forEach(drawDeco);
  drawFloatStars();
  if (state !== 'sleep') drawVehicleInWorld();
  drawParticles();
  ctx.restore();
  drawHint();
  if (state === 'play' || state === 'pick') drawUI();
  if (state === 'pick') drawPicker();
  if (state === 'start') drawStart();
  if (state === 'maps') drawMaps();
  if (state === 'win') drawWin();
  if (state === 'upgrade') drawUpgrade();
  if (state === 'sleep') { drawSleep(); drawUI(); }
  if (settingsOpen) drawSettings();
}

// ---------- Biểu tượng (chế độ #icon, dùng để tạo icon PNG) ----------
function drawIcon() {
  const size = Math.min(window.innerWidth, window.innerHeight);
  cv.width = size; cv.height = size; cv.style.width = size + 'px'; cv.style.height = size + 'px';
  const k = size / 512;
  ctx.setTransform(k, 0, 0, k, 0, 0);
  const g = ctx.createLinearGradient(0, 0, 0, 512); g.addColorStop(0, '#7cc8ff'); g.addColorStop(1, '#dff4ff');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 512, 512);
  ctx.fillStyle = '#c98b4f'; ctx.fillRect(0, 400, 512, 112);
  ctx.fillStyle = '#6cc24a'; ctx.fillRect(0, 394, 512, 12);
  drawStar(400, 100, 50, 0.2);
  drawVehicleFit('xuc', 0, 250, 404, 420, 300, { t: 1, p: 0, wr: 0, loaded: false, seed: 1000 });
}

// ---------- Vòng lặp ----------
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(0.05, Math.max(0, (now - lastT) / 1000));
  lastT = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
if (location.hash === '#icon') { drawIcon(); }
else {
  camX = 0;
  requestAnimationFrame(frame);
}

// Cho kiểm thử tự động
window.__game = { veh, get spots() { return spots; }, save, get state() { return state; }, set state(v) { state = v; },
  loadMap, chooseMap, startWin, get mapIdx() { return mapIdx; }, complete,
  chooseVehicle, doAction, driveTo, addStar, goSleep, openSettings() { settingsOpen = true; } };
})();
