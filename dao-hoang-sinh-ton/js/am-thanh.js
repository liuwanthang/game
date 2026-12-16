// =====================================================================
//  ÂM THANH: tiếng động ngắn tạo bằng Web Audio (không cần file âm thanh)
// =====================================================================
const AM = { ctx: null, bat: true, tong: null, lanCuoi: {} };
function moAmThanh() {
  if (AM.ctx || !AM.bat) return;
  try {
    const A = window.AudioContext || window.webkitAudioContext;
    if (!A) return;
    AM.ctx = new A(); AM.tong = AM.ctx.createGain(); AM.tong.gain.value = 0.35; AM.tong.connect(AM.ctx.destination);
  } catch (e) { AM.ctx = null; }
}
function not(tan, dai, kieu, to, truot, tre) {
  const c = AM.ctx; if (!c) return;
  const t = c.currentTime + (tre || 0), o = c.createOscillator(), g = c.createGain();
  o.type = kieu || 'sine'; o.frequency.setValueAtTime(tan, t);
  if (truot) o.frequency.exponentialRampToValueAtTime(Math.max(30, truot), t + dai);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(to || 0.3, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dai);
  o.connect(g); g.connect(AM.tong); o.start(t); o.stop(t + dai + 0.02);
}
function tiengOn(dai, to, loc) {
  const c = AM.ctx; if (!c) return;
  const n = Math.floor(c.sampleRate * dai), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
  const s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter();
  f.type = 'lowpass'; f.frequency.value = loc || 1200; s.buffer = b; g.gain.value = to || 0.3;
  s.connect(f); f.connect(g); g.connect(AM.tong); s.start();
}
function phatAm(ten) {
  if (!AM.ctx || !AM.bat) return;
  const now = performance.now();
  if (AM.lanCuoi[ten] && now - AM.lanCuoi[ten] < 60) return;
  AM.lanCuoi[ten] = now;
  try {
    switch (ten) {
      case 'vung': tiengOn(0.08, 0.12, 2500); break;
      case 'chat': not(180, 0.1, 'square', 0.12, 90); tiengOn(0.06, 0.15, 900); break;
      case 'dap': not(120, 0.08, 'square', 0.15, 70); tiengOn(0.08, 0.2, 3000); break;
      case 'hai': not(700, 0.08, 'triangle', 0.15, 1000); break;
      case 'an': not(400, 0.07, 'triangle', 0.2, 300); not(500, 0.07, 'triangle', 0.15, 350, 0.09); break;
      case 'uong': not(300, 0.15, 'sine', 0.2, 700); break;
      case 'che': not(523, 0.1, 'triangle', 0.2); not(659, 0.1, 'triangle', 0.2, 0, 0.08); not(784, 0.15, 'triangle', 0.2, 0, 0.16); break;
      case 'trung': not(220, 0.08, 'square', 0.12, 110); break;
      case 'dau': not(160, 0.2, 'sawtooth', 0.15, 80); break;
      case 'ban': tiengOn(0.12, 0.15, 4000); not(900, 0.06, 'triangle', 0.08, 500); break;
      case 'quang': not(500, 0.2, 'sine', 0.12, 200); break;
      case 'ca': not(880, 0.06, 'square', 0.12); not(880, 0.06, 'square', 0.12, 0, 0.1); break;
      case 'duoc': not(660, 0.1, 'triangle', 0.2); not(990, 0.15, 'triangle', 0.2, 0, 0.1); break;
      case 'nhiemVu': [523, 659, 784, 1046].forEach((f, i) => not(f, 0.16, 'triangle', 0.18, 0, i * 0.1)); break;
      case 'trum': not(90, 0.8, 'sawtooth', 0.2, 60); not(70, 0.9, 'square', 0.12, 50, 0.1); break;
      case 'thang': [392, 523, 659, 784, 1046].forEach((f, i) => not(f, 0.25, 'triangle', 0.2, 0, i * 0.12)); break;
      case 'no': tiengOn(0.6, 0.5, 600); not(80, 0.5, 'sine', 0.3, 40); break;
    }
  } catch (e) { /* bỏ qua lỗi âm thanh */ }
}
